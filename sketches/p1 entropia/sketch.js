

// ----------------------------------------------------------------------------
// 1. CONFIGURAÇÕES
// ----------------------------------------------------------------------------
const NUM_PARTICULAS = 12000000;
const MEIO_CUBO = 500;          
const TAMANHO_PONTO = 1;      // diâmetro do ponto (px) na distância padrão da câmera

// --- Terreno (mundo com +Y para baixo, como no p5) ---
const TERRAIN_WIDTH     = 1000;    // extensão do bloco de terra em X (≤ 2*MEIO_CUBO)
const TERRAIN_DEPTH     = 1000;    // extensão do bloco de terra em Z (≤ 2*MEIO_CUBO)
const NOISE_SCALE       = 0.0038; // frequência base do fBm do relevo
const HEIGHT_MULTIPLIER = 140;    // amplitude do relevo (unidades de mundo)
const TERRAIN_BASE_Y    = 195;    // y do "zero" de altitude (fundo dos vales)
const WATER_LEVEL       = 30;     // altitude da superfície dos lagos acima de TERRAIN_BASE_Y
// O relevo muda muito de semente para semente (o vale mais baixo varia de ~13 a
// ~60 de altitude), então um nível fixo às vezes não gera lago nenhum.
// Com LAKE_AUTO_COVERAGE > 0, o nível é recalculado a cada paisagem para que essa
// fração do terreno fique submersa (ignora WATER_LEVEL). Use 0 para o nível fixo.
const LAKE_AUTO_COVERAGE = 0.07;
const JITTER_SUPERFICIE = 0.9;    // micro-ruído no alvo XYZ (terra arenosa, grama rugosa)

// --- Distribuição das partículas (frações de NUM_PARTICULAS) ---
const FRAC_TERRA = 0.27, FRAC_GRAMA = 0.22, FRAC_AGUA = 0.06;
const FRAC_ARBUSTO = 0.28, FRAC_NUVEM = 0.15;           // poeira = o que sobrar (~2%)

// --- Sol de fim de tarde (golden hour) ---
// Elevação baixa = sombras longas e contraluz forte. O azimute padrão coloca o
// sol ATRÁS da cena em relação à câmera inicial: a abertura já mostra aros de luz
// nas copas, o "forro prateado" das nuvens e o rastro de brilho no lago.
// Gire a câmera ~180° para ver a cena iluminada de frente.
const SOL_ELEVACAO_GRAUS = 20;
const SOL_AZIMUTE_GRAUS  = 206;   // ângulo no plano XZ (0° = +X, 90° = +Z)
const COR_SOL      = new Float32Array([2.70, 1.78, 1.02]); // radiância HDR, quente
const COR_AMBIENTE = new Float32Array([0.17, 0.23, 0.34]); // céu difuso, levemente azul
const EXPOSICAO    = 1.30;
const NEVOA        = 0.000022;    // densidade da perspectiva aérea
const ALPHA_NUVEM  = 0.10;       // opacidade por ponto no passe aditivo
const ALPHA_POEIRA = 0.55;

// u_lightDir: vetor unitário que aponta DO PONTO PARA O SOL (convenção "L" de
// Lambert/Blinn-Phong). Com +Y para baixo, "subir" é -Y, daí o sinal negativo.
const LUZ_DIR = (() => {
  const el = SOL_ELEVACAO_GRAUS * Math.PI / 180, az = SOL_AZIMUTE_GRAUS * Math.PI / 180;
  return new Float32Array([Math.cos(el) * Math.cos(az), -Math.sin(el), Math.cos(el) * Math.sin(az)]);
})();
const LX = LUZ_DIR[0], LY = LUZ_DIR[1], LZ = LUZ_DIR[2];

// --- Sombras assadas ---
const PENUMBRA    = 2.5;    // meia-largura da transição luz/sombra do relevo (unid.)
const SIGMA_COPA  = 0.045;  // coef. de extinção (Beer-Lambert) dentro das copas
const SIGMA_NUVEM = 0.012;  // idem dentro das nuvens (bem mais ralas)

// --- IDs de material (precisam bater com as constantes do GLSL) ---
const M_TERRA = 0, M_AGUA = 1, M_FOLHAGEM = 2, M_NUVEM = 3, M_GRAMA = 4, M_CAULE = 5, M_POEIRA = 6;

// Limites do bloco de terreno
const T_X1 = Math.min(TERRAIN_WIDTH, 2 * MEIO_CUBO) / 2, T_X0 = -T_X1;
const T_Z1 = Math.min(TERRAIN_DEPTH, 2 * MEIO_CUBO) / 2, T_Z0 = -T_Z1;
let nivelAgua = WATER_LEVEL;                    // altitude efetiva do lago nesta paisagem
let Y_AGUA = TERRAIN_BASE_Y - WATER_LEVEL;      // y (para baixo) da superfície dos lagos

// Heightmap e mapa de sombra pré-calculados (mesma grade)
const HM_RES = 513;
const HM_ESC = (HM_RES - 1) / (2 * MEIO_CUBO);
const HM = new Float32Array(HM_RES * HM_RES);   // y da superfície
const SM = new Float32Array(HM_RES * HM_RES);   // y-limite iluminado (ver 8.3)

const TWO_PI_ = Math.PI * 2;

// ----------------------------------------------------------------------------
// 2. ESTADO GLOBAL
// ----------------------------------------------------------------------------
let gl = null;
let gpu = null;
let progSim = null, progDesenho = null;
let uSim = {}, uDes = {};

let geracao = null;
let progressoGeracao = 0;
let tempoSim = 0;

let arbustos = [];
let centrosNuvens = [];

const cam = { yaw: 0.595, pitch: 0.31, dist: 790, alvo: [0, 20, 0] };

let hudTexto = '';
let hudUltimo = 0;

// ----------------------------------------------------------------------------
// 3. SHADERS (GLSL ES 3.00)
// ----------------------------------------------------------------------------

// 3.1 Física (INALTERADA): mola até o alvo na Ordem, flow field + vórtice no Caos.
const VS_SIM = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aVel;
layout(location = 2) in vec4 aAlvo;   // xyz = targetPos, w = rigidez da mola
layout(location = 3) in vec4 aMeta;   // rgb = albedo (não usado aqui), a = amortecimento codificado

uniform float uDt;
uniform float uOrdem;
uniform float uEntropia;
uniform float uTempo;
uniform float uMeio;

out vec3 vPos;
out vec3 vVel;

vec3 hash33(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

vec3 ruido3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  i += 7.0;
  vec3 a = mix(mix(hash33(i),                    hash33(i + vec3(1.0, 0.0, 0.0)), f.x),
               mix(hash33(i + vec3(0.0, 1.0, 0.0)), hash33(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
  vec3 b = mix(mix(hash33(i + vec3(0.0, 0.0, 1.0)), hash33(i + vec3(1.0, 0.0, 1.0)), f.x),
               mix(hash33(i + vec3(0.0, 1.0, 1.0)), hash33(i + vec3(1.0, 1.0, 1.0)), f.x), f.y);
  return mix(a, b, f.z);
}

void main() {
  vec3 p = aPos;
  vec3 v = aVel;

  if (uOrdem > 0.001) {
    v += (aAlvo.xyz - p) * (aAlvo.w * uOrdem) * uDt;
  }

  if (uEntropia > 0.001) {
    vec3 q = p * 0.0042 + vec3(uTempo, uTempo * 0.8, uTempo * 0.6);
    vec3 n = 0.67 * ruido3(q)
           + 0.33 * ruido3(q * 2.03 + vec3(17.1, 3.7, 9.4) - uTempo * vec3(1.3, 0.2, 0.9));
    vec3 fluxo = (n - 0.5) * vec3(2.2, 2.0, 2.2);
    vec3 vortice = vec3(-p.z, 0.0, p.x) * 0.0018;
    v += (fluxo + vortice) * (1.15 * uEntropia) * uDt;
  }

  float amortCaos = 0.8 + 0.2 * aMeta.a;
  v *= pow(mix(0.78, amortCaos, uEntropia), uDt);

  p += v * uDt;

  vec3 bateu = vec3(greaterThan(abs(p), vec3(uMeio)));
  p = clamp(p, vec3(-uMeio), vec3(uMeio));
  v *= mix(vec3(1.0), vec3(-0.72), bateu);

  vPos = p;
  vVel = v;
  gl_Position = vec4(0.0);
}`;

const FS_SIM = `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(0.0); }`;

// 3.2 Desenho com iluminação física aproximada por material.
const VS_DESENHO = `#version 300 es
precision highp float;

// ---------------------------------------------------------------------------
// ATRIBUTOS POR PARTÍCULA
// ---------------------------------------------------------------------------
layout(location = 0) in vec3 aPos;     // posição atual (saída da física)
layout(location = 3) in vec4 aMeta;    // rgb = ALBEDO em sRGB (sem luz embutida); a = amortecimento
layout(location = 4) in vec4 aNormal;  // xyz = PSEUDO-NORMAL (int8 normalizado), w = livre
layout(location = 5) in vec4 aMat;     // x = id do material (0..6, inteiro)
                                       // y = sombra solar assada   (0 = sombra, 255 = sol pleno)
                                       // z = oclusão ambiente      (0 = ocluído, 255 = céu aberto)
                                       // w = parâmetro do material (borda p/ folhas e nuvens,
                                       //     semente de cintilação p/ água e poeira)

// ---------------------------------------------------------------------------
// SOL E CÂMERA
// ---------------------------------------------------------------------------
uniform vec3  u_lightDir;      // unitário, do ponto PARA o sol
uniform vec3  u_lightColor;    // radiância do sol (HDR, linear)
uniform vec3  u_ambientColor;  // irradiância do céu no zênite (linear, azulada)
uniform vec3  u_camPos;        // olho da câmera: muda todo frame com a órbita

uniform mat4  uVP;
uniform float uTamanho;
uniform float uDistRef;
uniform float uOrdem;          // 1 = ordem (luz assada vale 100%), 0 = caos
uniform float uTempo;          // segundos reais (ondas, cintilação)
uniform float uExposicao;
uniform float uNevoa;
uniform float uAlphaNuvem;
uniform float uAlphaPoeira;

out vec4 vCor;

const float PI = 3.14159265;
const vec3  CIMA = vec3(0.0, -1.0, 0.0);   // +Y é para baixo

const int M_TERRA = 0, M_AGUA = 1, M_FOLHAGEM = 2, M_NUVEM = 3;
const int M_GRAMA = 4, M_CAULE = 5, M_POEIRA = 6;

// Tone mapping filmico ACES (ajuste de Narkowicz): comprime o HDR do sol e
// dos brilhos especulares sem estourar para branco chapado.
vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Função de fase de Henyey-Greenstein. cosT = cosseno entre a direção de
// propagação da luz (-L) e a direção do ponto para a câmera (V).
// g > 0 espalha para frente: fica muito brilhante quando olhamos PARA o sol
// através do meio (forro prateado das nuvens, poeira em feixes de luz).
float hg(float cosT, float g) {
  float g2 = g * g;
  return (1.0 - g2) / (4.0 * PI * pow(max(1.0 + g2 - 2.0 * g * cosT, 1e-4), 1.5));
}

// Luz ambiente HEMISFÉRICA: normal para cima recebe o azul do céu; normal para
// baixo recebe um rebatimento quente e fraco do chão. Faz o papel de uma
// "normal-aware ambient" sem precisar de mapas de ambiente.
vec3 ambienteHemisferico(vec3 N) {
  float t = 0.5 + 0.5 * dot(N, CIMA);
  vec3 chao = u_ambientColor * 0.22 + u_lightColor * 0.035;
  return mix(chao, u_ambientColor, t);
}

// Ondas da água: soma de 3 senoides direcionais h = A·sin(k·(d·p) - ω·t).
// Só precisamos do GRADIENTE (para a normal): ∇h = A·k·cos(...)·d.
// As velocidades seguem a relação de dispersão de águas profundas (ω ∝ √k):
// ondas curtas se movem mais rápido que as longas.
vec2 gradienteOndas(vec2 p, float t) {
  vec2 g = vec2(0.0);
  vec2 d1 = vec2( 0.800,  0.600); g += d1 * (0.35 * 0.21) * cos(dot(d1, p) * 0.21 - t * 1.6);
  vec2 d2 = vec2(-0.550,  0.835); g += d2 * (0.18 * 0.47) * cos(dot(d2, p) * 0.47 - t * 2.4);
  vec2 d3 = vec2( 0.150, -0.989); g += d3 * (0.07 * 1.13) * cos(dot(d3, p) * 1.13 - t * 3.7);
  return g;
}

void main() {
  vec4 clip = uVP * vec4(aPos, 1.0);
  gl_Position = clip;

  int   mat   = int(aMat.x + 0.5);
  // No caos as partículas saem do lugar onde a sombra/AO foram assadas; os
  // termos assados relaxam para um valor neutro para não carregar "manchas".
  float sombra = mix(0.8, aMat.y / 255.0, uOrdem);
  float ao     = mix(0.8, aMat.z / 255.0, uOrdem);
  float param  = aMat.w / 255.0;

  // Albedo sRGB -> linear: toda a iluminação acontece em espaço linear.
  vec3 albedo = pow(aMeta.rgb, vec3(2.2));

  vec3 N = aNormal.xyz;
  N = dot(N, N) > 1e-4 ? normalize(N) : CIMA;
  vec3 L = u_lightDir;
  vec3 V = normalize(u_camPos - aPos);   // ponto -> câmera: É ISTO que faz o brilho seguir a órbita
  float NdL = dot(N, L);
  // contraLuz = 1 quando a câmera olha para o sol através do ponto (V ≈ -L)
  float cosFase = -dot(V, L);
  float contraLuz = clamp(cosFase, 0.0, 1.0);

  vec3  cor;
  float alpha  = 1.0;
  float escala = 1.0;   // multiplica o tamanho do ponto (brilhos crescem = "bloom" barato)

  if (mat == M_AGUA) {
    // =======================================================================
    // ÁGUA — Blinn-Phong normalizado + Fresnel de Schlick + reflexo do céu
    // -----------------------------------------------------------------------
    // Normal = ondas animadas (gradiente analítico) + MICROFACETA assada
    // (aNormal.xz traz uma inclinação aleatória por partícula). Cada ponto vira
    // um espelhinho levemente torto: só os que estão quase perfeitamente
    // alinhados com H = normalize(L + V) acendem, e como as ondas andam, o
    // conjunto aceso muda o tempo todo -> CINTILAÇÃO.
    // =======================================================================
    vec2 g  = gradienteOndas(aPos.xz, uTempo);
    // superfície y = y0 - h(x,z) (altitude para cima = -Y): n ∝ (-∂h/∂x, -1, -∂h/∂z)
    vec3 Nw = normalize(vec3(-g.x + N.x, -1.0, -g.y + N.z));

    // Fresnel de Schlick (F0 = 0.02 para água): rasante = espelho, de cima = transparente
    float NdV = max(dot(Nw, V), 1e-3);
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);

    // Reflexo do céu: degradê horizonte (quente, perto do sol) -> zênite (azul)
    vec3  R = reflect(-V, Nw);
    float elevR = clamp(-R.y, 0.0, 1.0);
    vec3  ceu = mix(u_ambientColor * 0.7 + u_lightColor * 0.22, u_ambientColor * 1.35, sqrt(elevR));
    ceu += u_lightColor * 0.8 * pow(max(dot(R, L), 0.0), 12.0);   // halo do disco solar refletido

    // Corpo d'água: espalhamento dentro do volume (cor do albedo, pouca luz direta)
    vec3 corpo = albedo * (ambienteHemisferico(CIMA) * 0.8 + u_lightColor * max(NdL, 0.0) * 0.35 * sombra);

    // Especular Blinn-Phong NORMALIZADO: pow(N·H, n) * (n+8)/(8π) conserva energia,
    // então um expoente alto gera um lóbulo estreito e MUITO intenso (HDR).
    const float BRILHO = 320.0;
    vec3  H   = normalize(L + V);
    float NdH = max(dot(Nw, H), 0.0);
    float fH  = 0.02 + 0.98 * pow(1.0 - max(dot(H, V), 0.0), 5.0);
    float spec = pow(NdH, BRILHO) * (BRILHO + 8.0) / (8.0 * PI) * fH * max(dot(Nw, L), 0.0);
    float cintila = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTempo * 7.0 + param * 62.83), 3.0);
    vec3  especular = u_lightColor * spec * 4.0 * cintila * sombra;

    cor = mix(corpo, ceu, fresnel) + especular;
    escala = 1.0 + clamp(dot(especular, vec3(0.2126, 0.7152, 0.0722)) * 0.6, 0.0, 3.0);

  } else if (mat == M_FOLHAGEM) {
    // =======================================================================
    // FOLHAGEM — wrap lighting + SSS falso + rim light
    // -----------------------------------------------------------------------
    // Pseudo-normal = direção radial a partir do centro da copa (+ ruído).
    // (1) WRAP: (N·L + w)/(1 + w) deixa a luz "vazar" além do terminador,
    //     como acontece em folhagem, que não é uma superfície sólida.
    // (2) SSS (Barré-Brisebois, GDC 2011): a luz que atravessa a folha chega
    //     ao olho quando V ≈ -(L + N·δ). Elevada a uma potência, vira um
    //     brilho verde-amarelado (clorofila) nas copas vistas contra o sol.
    // (3) RIM: (1 - N·V)^3 é máximo na SILHUETA (normal perpendicular à visão),
    //     ponderado pela contraluz: o contorno da árvore acende contra o sol.
    // param = distância normalizada ao centro (1 = borda): bordas são mais
    //     "finas", deixam passar mais luz.
    // =======================================================================
    const float WRAP = 0.5;
    float difusa    = max((NdL + WRAP) / (1.0 + WRAP), 0.0);
    float fina      = mix(0.3, 1.0, param);
    float sombraSSS = mix(0.25, 1.0, sombra);   // luz transmitida ainda "vaza" pela copa

    vec3  Lt     = normalize(L + N * 0.4);
    float transm = pow(clamp(dot(V, -Lt), 0.0, 1.0), 4.0) * 1.8;
    vec3  corTransm = albedo * 2.6 + vec3(0.04, 0.07, 0.0);

    float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
    vec3  aro = u_lightColor * rim * (0.08 + 1.4 * contraLuz * contraLuz) * fina * sombraSSS;

    cor = albedo * (u_lightColor * difusa * sombra + ambienteHemisferico(N) * ao)
        + u_lightColor * corTransm * transm * fina * sombraSSS
        + aro * (albedo * 1.8 + vec3(0.05, 0.04, 0.01));

  } else if (mat == M_NUVEM) {
    // =======================================================================
    // NUVEM — Henyey-Greenstein duplo + Beer-Powder + forro prateado
    // -----------------------------------------------------------------------
    // Pseudo-normal = gradiente do elipsoide (só usada no ambiente e no wrap).
    // Fase: mistura de um lóbulo para frente (g = 0.6) com um leve para trás
    //   (g = -0.2), normalizada para que o espalhamento isotrópico valha 1.
    // Sombra assada = transmitância de Beer-Lambert até o sol (exp(-σ·corda)).
    // POWDER (Horizon Zero Dawn): Beer sozinho deixa bordas claras demais; o
    //   termo 1 - e^(-k·profundidade) escurece as bordas de frente para o sol
    //   e cria aquele contraste "algodão". Some na contraluz.
    // FORRO PRATEADO: bordas finas (param ~ 1) vistas contra o sol acendem.
    // =======================================================================
    float fase = mix(hg(cosFase, 0.6), hg(cosFase, -0.2), 0.35) * 4.0 * PI;
    float interior = 1.0 - param;
    float powder   = 1.0 - 0.65 * exp(-interior * 4.0);
    float powderEf = mix(powder, 1.0, contraLuz);

    vec3 direta = u_lightColor * sombra * (fase * powderEf * 0.85 + max((NdL + 0.6) / 1.6, 0.0) * 0.25);
    vec3 amb    = ambienteHemisferico(N) * ao * 1.2;
    vec3 forro  = u_lightColor * pow(contraLuz, 8.0) * param * 2.2 * sqrt(sombra);

    cor    = albedo * (direta + amb) + forro;
    alpha  = uAlphaNuvem * (1.0 - 0.6 * param);   // bordas mais transparentes
    escala = 1.9;                                 // sprites maiores e suaves = volume

  } else if (mat == M_POEIRA) {
    // =======================================================================
    // POEIRA — espalhamento de Mie aproximado (HG com g = 0.75)
    // -----------------------------------------------------------------------
    // Partículas de poeira quase não aparecem de lado e explodem de brilho
    // perto da direção do sol. Como a sombra assada também vale para elas,
    // os grãos dentro da sombra de uma árvore apagam e os que estão no sol
    // acendem: surgem FEIXES DE LUZ VOLUMÉTRICOS (god rays) sem raymarching.
    // =======================================================================
    float fase = hg(cosFase, 0.75) * 4.0 * PI;
    float cint = 0.4 + 0.6 * (0.5 + 0.5 * sin(uTempo * 2.3 + param * 80.0));
    cor    = albedo * (u_lightColor * sombra * fase * 0.18 * cint + u_ambientColor * 0.25);
    alpha  = uAlphaPoeira;
    escala = 1.0 + clamp(fase * sombra * 0.05, 0.0, 1.5);

  } else {
    // =======================================================================
    // FOSCOS (terra, grama, caule) — Lambert + ambiente hemisférico
    // -----------------------------------------------------------------------
    // Pseudo-normal da terra/grama = normalize(∂h/∂x, -1, ∂h/∂z), derivada do
    // heightmap por diferenças finitas na CPU: encostas viradas para o sol
    // brilham, encostas de costas ficam só com o azul do céu.
    // Lambert puro: E = L_sol · max(N·L, 0) · sombra. Com o sol a 20°, chão
    // plano recebe só sin(20°) ≈ 0.34 da luz: é o que dá o relevo dramático.
    // =======================================================================
    float lambert = max(NdL, 0.0);
    cor = albedo * (u_lightColor * lambert * sombra + ambienteHemisferico(N) * ao);

    if (mat == M_GRAMA) {
      // Lâminas de grama são finas: um pouco de transmissão na contraluz
      // e um brilho ceroso fraco (sheen) com Blinn-Phong de expoente baixo.
      float trans = pow(contraLuz, 3.0) * 0.45 * sombra;
      cor += u_lightColor * trans * (albedo * 2.2 + vec3(0.015, 0.03, 0.0));
      vec3 H = normalize(L + V);
      cor += u_lightColor * pow(max(dot(N, H), 0.0), 24.0) * 0.05 * sombra;
    }
  }

  // ---------------------------------------------------------------------------
  // PERSPECTIVA AÉREA: in-scattering atmosférico cresce com a distância.
  // A cor da névoa esquenta na direção do sol (espalhamento para frente).
  // Para os pontos aditivos, a névoa reduz o alpha em vez de somar cor.
  // ---------------------------------------------------------------------------
  float dist  = length(u_camPos - aPos);
  float nevoa = 1.0 - exp(-dist * uNevoa);
  vec3  corNevoa = u_ambientColor * 0.9 + u_lightColor * 0.25 * pow(contraLuz, 6.0);
  if (mat == M_NUVEM || mat == M_POEIRA) alpha *= 1.0 - nevoa;
  else cor = mix(cor, corNevoa, nevoa);

  // HDR linear -> exposição -> ACES -> sRGB
  cor  = aces(cor * uExposicao);
  cor  = pow(cor, vec3(1.0 / 2.2));
  vCor = vec4(cor, alpha);

  gl_PointSize = clamp(uTamanho * uDistRef / clip.w * escala, 1.0, 9.0);
}`;

// Fragment: sólidos = quadrado opaco (sem discard, preserva o early-z);
// aditivos = disco com perfil gaussiano, miolo denso e borda que se dissolve.
const FS_DESENHO = `#version 300 es
precision mediump float;
in vec4 vCor;
uniform int uPasse;   // 0 = sólidos, 1 = aditivo (nuvens + poeira)
out vec4 o;
void main() {
  if (uPasse == 0) { o = vec4(vCor.rgb, 1.0); return; }
  vec2  d  = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(d, d);
  if (r2 > 1.0) discard;
  o = vec4(vCor.rgb, vCor.a * exp(-r2 * 2.5));
}`;

// ----------------------------------------------------------------------------
// 4. SETUP E LOOP
// ----------------------------------------------------------------------------
function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  setAttributes({
    version: 2, antialias: false, alpha: false, depth: true,
    stencil: false, preserveDrawingBuffer: false
  });
  pixelDensity(1);

  gl = drawingContext;
  if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) {
    mostrarHud('Este sketch precisa de WebGL2.');
    gl = null;
    noLoop();
    return;
  }

  progSim = criarPrograma(VS_SIM, FS_SIM, ['vPos', 'vVel']);
  progDesenho = criarPrograma(VS_DESENHO, FS_DESENHO);
  for (const n of ['uDt', 'uOrdem', 'uEntropia', 'uTempo', 'uMeio']) uSim[n] = gl.getUniformLocation(progSim, n);
  for (const n of ['uVP', 'uTamanho', 'uDistRef', 'u_lightDir', 'u_lightColor', 'u_ambientColor',
                   'u_camPos', 'uOrdem', 'uTempo', 'uExposicao', 'uNevoa', 'uAlphaNuvem',
                   'uAlphaPoeira', 'uPasse']) {
    uDes[n] = gl.getUniformLocation(progDesenho, n);
  }

  ligarControles(gl.canvas);
  iniciarGeracao(12345);
}

function draw() {
  if (!gl) return;

  avancarGeracao();
  atualizarHud();

  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.disable(gl.BLEND);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.SCISSOR_TEST);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.depthMask(true);
  gl.colorMask(true, true, true, true);
  gl.clearColor(6 / 255, 7 / 255, 10 / 255, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (!gpu) return;

  const dtSeg = Math.min(deltaTime, 100) * 0.001;
  tempoSim += dtSeg;
  const onda = -Math.cos(tempoSim * 0.35);
  const entropia = smoothstep(-0.35, 0.45, onda);

  simular(dtSeg * 60, 1 - entropia, entropia, tempoSim * 0.28);
  desenhar(1 - entropia);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function doubleClicked() {
  if (gl && !geracao) iniciarGeracao((Date.now() & 0x7fffffff) || 1);
}

// Hermite com platôs (aceita a > b para rampas invertidas)
function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// ----------------------------------------------------------------------------
// 5. GPU: PROGRAMAS, BUFFERS E PASSES
// ----------------------------------------------------------------------------
function compilar(tipo, fonte) {
  const s = gl.createShader(tipo);
  gl.shaderSource(s, fonte);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error('Erro de shader:\n' + gl.getShaderInfoLog(s));
  }
  return s;
}

function criarPrograma(vs, fs, varyingsTF) {
  const p = gl.createProgram();
  gl.attachShader(p, compilar(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compilar(gl.FRAGMENT_SHADER, fs));
  if (varyingsTF) gl.transformFeedbackVaryings(p, varyingsTF, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('Erro de link:\n' + gl.getProgramInfoLog(p));
  }
  return p;
}

function criarBuffer(dados, uso) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, dados, uso);
  return b;
}

function atributo(loc, buf, tam, tipo, normalizado, stride, offset) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, tam, tipo, normalizado, stride, offset);
}

function destruirGPU() {
  if (!gpu) return;
  gl.deleteBuffer(gpu.bufAlvo);
  gl.deleteBuffer(gpu.bufMeta);
  gl.deleteBuffer(gpu.bufNormal);
  gl.deleteBuffer(gpu.bufMat);
  for (let i = 0; i < 2; i++) {
    gl.deleteBuffer(gpu.estado[i]);
    gl.deleteVertexArray(gpu.vaoSim[i]);
    gl.deleteVertexArray(gpu.vaoDesenho[i]);
    gl.deleteTransformFeedback(gpu.tf[i]);
  }
  gpu = null;
}

// Memória por partícula: 16 (alvo) + 4 (albedo) + 4 (normal) + 4 (material)
// + 2×24 (estado ping-pong) = 76 bytes -> ~91 MB para 1,2 mi.
function criarGPU(d) {
  destruirGPU();
  const N = NUM_PARTICULAS;

  const inicial = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) {
    inicial[i * 6]     = d.alvo[i * 4];
    inicial[i * 6 + 1] = d.alvo[i * 4 + 1];
    inicial[i * 6 + 2] = d.alvo[i * 4 + 2];
  }

  const bufAlvo   = criarBuffer(d.alvo, gl.STATIC_DRAW);
  const bufMeta   = criarBuffer(d.meta, gl.STATIC_DRAW);
  const bufNormal = criarBuffer(d.normal, gl.STATIC_DRAW);
  const bufMat    = criarBuffer(d.mat, gl.STATIC_DRAW);
  const estado = [criarBuffer(inicial, gl.DYNAMIC_COPY), criarBuffer(inicial, gl.DYNAMIC_COPY)];

  const vaoSim = [], vaoDesenho = [], tf = [];
  for (let i = 0; i < 2; i++) {
    let vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    atributo(0, estado[i], 3, gl.FLOAT, false, 24, 0);
    atributo(1, estado[i], 3, gl.FLOAT, false, 24, 12);
    atributo(2, bufAlvo, 4, gl.FLOAT, false, 16, 0);
    atributo(3, bufMeta, 4, gl.UNSIGNED_BYTE, true, 4, 0);
    vaoSim.push(vao);

    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    atributo(0, estado[i], 3, gl.FLOAT, false, 24, 0);
    atributo(3, bufMeta, 4, gl.UNSIGNED_BYTE, true, 4, 0);  // albedo [0,1]
    atributo(4, bufNormal, 4, gl.BYTE, true, 4, 0);         // normal [-1,1]
    atributo(5, bufMat, 4, gl.UNSIGNED_BYTE, false, 4, 0);  // inteiros 0..255 como float
    vaoDesenho.push(vao);
  }
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  for (let i = 0; i < 2; i++) {
    const t = gl.createTransformFeedback();
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, t);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, estado[i]);
    tf.push(t);
  }
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);

  gpu = { bufAlvo, bufMeta, bufNormal, bufMat, estado, vaoSim, vaoDesenho, tf,
          atual: 0, nSolidos: d.nSolidos };
}

// Passe de física (inalterado): lê estado[atual], escreve em estado[1 - atual]
function simular(dt, ordem, entropia, tempo) {
  const src = gpu.atual, dst = 1 - src;

  gl.useProgram(progSim);
  gl.uniform1f(uSim.uDt, Math.min(dt, 2.5));
  gl.uniform1f(uSim.uOrdem, ordem);
  gl.uniform1f(uSim.uEntropia, entropia);
  gl.uniform1f(uSim.uTempo, tempo);
  gl.uniform1f(uSim.uMeio, MEIO_CUBO);

  gl.bindVertexArray(gpu.vaoSim[src]);
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, gpu.tf[dst]);
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.beginTransformFeedback(gl.POINTS);
  gl.drawArrays(gl.POINTS, 0, NUM_PARTICULAS);
  gl.endTransformFeedback();
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);

  gpu.atual = dst;
}

// Desenho em DOIS passes sobre o MESMO buffer. A geração grava os sólidos em
// [0, nSolidos) e os translúcidos em [nSolidos, N), então cada passe é uma
// única drawArrays num intervalo contíguo, sem ordenar nada.
function desenhar(ordem) {
  const { vp, olho } = matrizVP();

  gl.useProgram(progDesenho);
  gl.uniformMatrix4fv(uDes.uVP, false, vp);
  gl.uniform1f(uDes.uTamanho, TAMANHO_PONTO);
  gl.uniform1f(uDes.uDistRef, 790);
  gl.uniform3fv(uDes.u_lightDir, LUZ_DIR);
  gl.uniform3fv(uDes.u_lightColor, COR_SOL);
  gl.uniform3fv(uDes.u_ambientColor, COR_AMBIENTE);
  gl.uniform3fv(uDes.u_camPos, olho);
  gl.uniform1f(uDes.uOrdem, ordem);
  gl.uniform1f(uDes.uTempo, millis() * 0.001);
  gl.uniform1f(uDes.uExposicao, EXPOSICAO);
  gl.uniform1f(uDes.uNevoa, NEVOA);
  gl.uniform1f(uDes.uAlphaNuvem, ALPHA_NUVEM);
  gl.uniform1f(uDes.uAlphaPoeira, ALPHA_POEIRA);
  gl.bindVertexArray(gpu.vaoDesenho[gpu.atual]);

  // PASSE 1 — sólidos: opacos, escrevem depth.
  gl.uniform1i(uDes.uPasse, 0);
  gl.disable(gl.BLEND);
  gl.depthMask(true);
  gl.drawArrays(gl.POINTS, 0, gpu.nSolidos);

  // PASSE 2 — nuvens e poeira: blending ADITIVO (src·α + dst).
  //   depth TEST ligado  -> o que está atrás de um sólido continua escondido;
  //   depth WRITE desligado -> um ponto translúcido nunca "fura" o depth e
  //   nunca anula pontos sólidos ou translúcidos que estejam atrás dele.
  // A soma é comutativa, então dispensa ordenação de trás para frente.
  gl.uniform1i(uDes.uPasse, 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.depthMask(false);
  gl.drawArrays(gl.POINTS, gpu.nSolidos, NUM_PARTICULAS - gpu.nSolidos);

  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(null);
  gl.useProgram(null);
}

// ----------------------------------------------------------------------------
// 6. CÂMERA ORBITAL E MATRIZES
// ----------------------------------------------------------------------------
function ligarControles(canvas) {
  let arrastando = false, ux = 0, uy = 0;
  canvas.addEventListener('pointerdown', (e) => {
    arrastando = true; ux = e.clientX; uy = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    cam.yaw += (e.clientX - ux) * 0.005;
    cam.pitch = Math.min(1.45, Math.max(-1.45, cam.pitch + (e.clientY - uy) * 0.005));
    ux = e.clientX; uy = e.clientY;
  });
  const soltar = () => { arrastando = false; };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.dist = Math.min(2000, Math.max(250, cam.dist * Math.exp(e.deltaY * 0.001)));
  }, { passive: false });
}

// Devolve a matriz VP e a posição do olho (vai para u_camPos).
function matrizVP() {
  const aspecto = gl.drawingBufferWidth / gl.drawingBufferHeight;
  const cp = Math.cos(cam.pitch);
  const olho = new Float32Array([
    cam.alvo[0] + cam.dist * Math.sin(cam.yaw) * cp,
    cam.alvo[1] - cam.dist * Math.sin(cam.pitch),
    cam.alvo[2] + cam.dist * Math.cos(cam.yaw) * cp
  ]);
  const vp = multiplicar(perspectiva(Math.PI / 3, aspecto, 10, 4000), olharPara(olho, cam.alvo, [0, -1, 0]));
  return { vp, olho };
}

function perspectiva(fovy, aspecto, n, f) {
  const t = 1 / Math.tan(fovy / 2);
  return new Float32Array([
    t / aspecto, 0, 0, 0,
    0, t, 0, 0,
    0, 0, (f + n) / (n - f), -1,
    0, 0, (2 * f * n) / (n - f), 0
  ]);
}

function olharPara(e, c, up) {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
  let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
  l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]),
    -(yx * e[0] + yy * e[1] + yz * e[2]),
    -(zx * e[0] + zy * e[1] + zz * e[2]),
    1
  ]);
}

function multiplicar(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

// ----------------------------------------------------------------------------
// 7. HUD
// ----------------------------------------------------------------------------
function mostrarHud(t) {
  const el = document.getElementById('hud');
  if (el) el.textContent = t;
}

function atualizarHud() {
  const agora = millis();
  if (agora - hudUltimo < 400) return;
  hudUltimo = agora;
  if (geracao) {
    mostrarHud('Gerando paisagem e assando luz… ' + Math.round(progressoGeracao * 100) + '%');
  } else {
    mostrarHud(NUM_PARTICULAS.toLocaleString('pt-BR') + ' partículas · ' + Math.round(frameRate()) +
      ' fps · arraste para girar em relação ao sol · duplo clique = nova paisagem');
  }
}

// ----------------------------------------------------------------------------
// 8. GERAÇÃO DA PAISAGEM NA CPU (fatiada em generator)
// ----------------------------------------------------------------------------

// 8.1 PRNG e ruído ------------------------------------------------------------
let _rng = 1;
function semearAleatorio(s) { _rng = (s >>> 0) || 1; }
function aleatorio() {                                  // mulberry32, [0,1)
  _rng = (_rng + 0x6D2B79F5) >>> 0;
  let t = _rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const entre = (a, b) => a + (b - a) * aleatorio();
const interpolar = (a, b, t) => a + (b - a) * t;
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
const mapear = (v, a1, b1, a2, b2) => a2 + ((v - a1) / (b1 - a1)) * (b2 - a2);
const gauss = () => (aleatorio() + aleatorio() + aleatorio() - 1.5) * 2; // ~N(0, 1), barato

const PERM = new Uint8Array(512);
const VAL = new Float32Array(256);
function semearRuido() {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (aleatorio() * (i + 1)) | 0;
    const t = p[i]; p[i] = p[j]; p[j] = t;
  }
  for (let i = 0; i < 256; i++) { PERM[i] = PERM[i + 256] = p[i]; VAL[i] = aleatorio(); }
}

function ruido3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let xf = x - xi, yf = y - yi, zf = z - zi;
  xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf); zf = zf * zf * (3 - 2 * zf);
  const X = xi & 255, Y = yi & 255, Z = zi & 255;
  const a = PERM[X] + Y, b = PERM[X + 1] + Y;
  const aa = PERM[a] + Z, ab = PERM[a + 1] + Z, ba = PERM[b] + Z, bb = PERM[b + 1] + Z;
  const c000 = VAL[PERM[aa]], c001 = VAL[PERM[aa + 1]];
  const c010 = VAL[PERM[ab]], c011 = VAL[PERM[ab + 1]];
  const c100 = VAL[PERM[ba]], c101 = VAL[PERM[ba + 1]];
  const c110 = VAL[PERM[bb]], c111 = VAL[PERM[bb + 1]];
  const c00 = c000 + (c100 - c000) * xf, c10 = c010 + (c110 - c010) * xf;
  const c01 = c001 + (c101 - c001) * xf, c11 = c011 + (c111 - c011) * xf;
  const c0 = c00 + (c10 - c00) * yf, c1 = c01 + (c11 - c01) * yf;
  return c0 + (c1 - c0) * zf;
}

function ruidoFractal(x, y, z) {
  return 0.5 * ruido3(x, y, z)
       + 0.25 * ruido3(x * 2 + 31.7, y * 2 + 17.3, z * 2 + 53.1)
       + 0.125 * ruido3(x * 4 + 11.9, y * 4 + 71.3, z * 4 + 29.7);
}
const ruidoFractal2 = (x, y) => ruidoFractal(x, y, 0);

// 8.2 Terreno ------------------------------------------------------------------

// fBm 2D de 3 oitavas. Com os valores padrão é idêntico à fórmula da Etapa 1.
function alturaTerrenoExata(x, z) {
  const nx = (x + MEIO_CUBO) * NOISE_SCALE, nz = (z + MEIO_CUBO) * NOISE_SCALE;
  const o1 = ruidoFractal2(nx, nz);
  const o2 = ruidoFractal2(nx * 2.1 + 31.4, nz * 2.1 + 17.8) * 0.45;
  const o3 = ruidoFractal2(nx * 4.5 + 83.2, nz * 4.5 + 64.1) * 0.18;
  const altitude = ((o1 + o2 + o3) / 1.63 - 0.18) / 0.64 * HEIGHT_MULTIPLIER;
  return TERRAIN_BASE_Y - altitude;                    // +Y é para baixo
}

// Amostragem bilinear de uma grade HM_RES² que cobre o cubo inteiro
function amostrarGrade(G, x, z) {
  let u = (x + MEIO_CUBO) * HM_ESC, v = (z + MEIO_CUBO) * HM_ESC;
  u = u < 0 ? 0 : u > HM_RES - 1.001 ? HM_RES - 1.001 : u;
  v = v < 0 ? 0 : v > HM_RES - 1.001 ? HM_RES - 1.001 : v;
  const iu = u | 0, iv = v | 0, fu = u - iu, fv = v - iv;
  const o = iv * HM_RES + iu;
  const a = G[o] + (G[o + 1] - G[o]) * fu;
  const b = G[o + HM_RES] + (G[o + HM_RES + 1] - G[o + HM_RES]) * fu;
  return a + (b - a) * fv;
}
const obterAlturaTerreno = (x, z) => amostrarGrade(HM, x, z);
const dentroDoTerreno = (x, z) => x >= T_X0 && x <= T_X1 && z >= T_Z0 && z <= T_Z1;

// PSEUDO-NORMAL DO RELEVO por diferenças centrais.
// A superfície é y = h(x,z) com +Y para baixo; a normal que aponta para o céu é
// n ∝ (∂h/∂x, -1, ∂h/∂z). Ex.: se o chão desce em direção a +X (h cresce com x),
// a normal inclina para +X, ou seja, a encosta "olha" para +X. Correto.
const _n = [0, 0, 0];
function normalTerreno(x, z) {
  const e = 2.0;
  const hx = (obterAlturaTerreno(x + e, z) - obterAlturaTerreno(x - e, z)) / (2 * e);
  const hz = (obterAlturaTerreno(x, z + e) - obterAlturaTerreno(x, z - e)) / (2 * e);
  const l = Math.hypot(hx, 1, hz);
  _n[0] = hx / l; _n[1] = -1 / l; _n[2] = hz / l;
  return _n;
}

// AO sob as copas: o céu fica parcialmente bloqueado pela folhagem acima.
function oclusaoSobArbustos(x, z) {
  let oclusao = 1.0;
  for (let i = 0; i < arbustos.length; i++) {
    const arb = arbustos[i];
    const dx = x - arb.x, dz = z - arb.z;
    const distSq = dx * dx + dz * dz;
    if (distSq < arb.sombraSq) oclusao *= 0.38 + 0.62 * (distSq / arb.sombraSq);
  }
  return oclusao;
}

// 8.3 SOMBRAS SOLARES ASSADAS ----------------------------------------------------
//
// (a) SOMBRA DO RELEVO: MAPA DE HORIZONTE POR RECORRÊNCIA
//   Um ponto p está à sombra do terreno se o raio p + t·L entra no chão para
//   algum t > 0. Com +Y para baixo e L.y < 0 (sol acima), o raio sobe
//   t·|L.y| e está "dentro do chão" quando  p.y - t·|L.y| > h(q_t).
//   Logo p é iluminado se e somente se
//         p.y ≤ S(x,z) = min_t [ h(q_t) + t·|L.y| ].
//   S depende só da coluna (x,z), não de p.y. E vale a recorrência exata
//         S(p) = min( h(p),  S(p + d·û) + d·tan(elevação) ),
//   onde û é a direção horizontal do sol. Percorrendo a grade a partir do lado
//   do sol, cada célula reaproveita a vizinha já resolvida: O(1) por célula, o
//   que dá sombras exatas de montanhas inteiras em poucos milissegundos.
//   (Usamos d = 2 células: assim os 4 cantos da interpolação bilinear de
//   S(p + d·û) já estão sempre prontos quando p é visitado.)
function* calcularMapaSombra() {
  SM.set(HM);
  const lh = Math.hypot(LX, LZ);
  if (lh < 1e-4) return;                                // sol a pino: sem sombras de relevo
  const ux = LX / lh, uz = LZ / lh;
  const PASSO = 2;                                      // em células
  const subida = (PASSO / HM_ESC) * (-LY / lh);         // quanto o raio sobe a cada passo

  const R = HM_RES;
  const iMin = Math.ceil((T_X0 + MEIO_CUBO) * HM_ESC), iMax = Math.floor((T_X1 + MEIO_CUBO) * HM_ESC);
  const jMin = Math.ceil((T_Z0 + MEIO_CUBO) * HM_ESC), jMax = Math.floor((T_Z1 + MEIO_CUBO) * HM_ESC);

  // Laço interno no eixo dominante do sol, externo no outro; ambos começam do lado do sol.
  const majX = Math.abs(ux) >= Math.abs(uz);
  const [aMin, aMax, aDir] = majX ? [iMin, iMax, ux < 0 ? 1 : -1] : [jMin, jMax, uz < 0 ? 1 : -1];
  const [bMin, bMax, bDir] = majX ? [jMin, jMax, uz < 0 ? 1 : -1] : [iMin, iMax, ux < 0 ? 1 : -1];
  const na = aMax - aMin, nb = bMax - bMin;

  for (let kb = 0; kb <= nb; kb++) {
    const b = bDir > 0 ? bMin + kb : bMax - kb;
    for (let ka = 0; ka <= na; ka++) {
      const a = aDir > 0 ? aMin + ka : aMax - ka;
      const i = majX ? a : b, j = majX ? b : a;
      const qi = i + PASSO * ux, qj = j + PASSO * uz;
      if (qi < iMin || qi > iMax || qj < jMin || qj > jMax) continue; // raio sai do bloco
      const ii = Math.floor(qi), jj = Math.floor(qj), fi = qi - ii, fj = qj - jj;
      const ii1 = Math.min(ii + 1, iMax), jj1 = Math.min(jj + 1, jMax);
      const s0 = SM[jj * R + ii] + (SM[jj * R + ii1] - SM[jj * R + ii]) * fi;
      const s1 = SM[jj1 * R + ii] + (SM[jj1 * R + ii1] - SM[jj1 * R + ii]) * fi;
      const cand = s0 + (s1 - s0) * fj + subida;
      const o = j * R + i;
      if (cand < SM[o]) SM[o] = cand;
    }
    if ((kb & 31) === 0) yield 0.02 + 0.02 * (kb / nb);
  }
}

// Fator de luz do relevo em [0,1] com penumbra suave. "bias" compensa pontos
// que moram NA superfície (crosta, grama) para não se auto-sombrearem.
function sombraRelevo(x, y, z, bias) {
  if (!dentroDoTerreno(x, z)) return 1;
  return smoothstep(-PENUMBRA, PENUMBRA, amostrarGrade(SM, x, z) - y + bias);
}

// Paredes laterais do bloco de terra: o corte do solo nas faces do cubo recebe
// sol se, andando na direção horizontal do sol, o ponto sai do bloco quase
// imediatamente (a face está virada para o sol).
function exposicaoParede(x, z) {
  const lh = Math.hypot(LX, LZ);
  if (lh < 1e-4) return 0;
  const ux = LX / lh, uz = LZ / lh;
  let t = Infinity;
  if (ux > 1e-4) t = Math.min(t, (T_X1 - x) / ux); else if (ux < -1e-4) t = Math.min(t, (x - T_X0) / -ux);
  if (uz > 1e-4) t = Math.min(t, (T_Z1 - z) / uz); else if (uz < -1e-4) t = Math.min(t, (z - T_Z0) / -uz);
  return smoothstep(5, 0.5, t);
}

// (b) SOMBRA DAS COPAS E NUVENS: raio analítico + Beer-Lambert
//   Para cada copa (esfera) e nuvem (elipsoide) resolvemos a interseção do raio
//   p + t·L e medimos a CORDA (comprimento percorrido dentro do volume).
//   Transmitância = exp(-σ · corda). Isso dá, de graça:
//     - sombra projetada das árvores no chão (longa, com o sol baixo);
//     - AUTO-SOMBRA: o lado da copa oposto ao sol tem corda longa e escurece;
//     - nuvens com topo iluminado e base cinza.
function cordaEsfera(px, py, pz, cx, cy, cz, r) {
  const ox = cx - px, oy = cy - py, oz = cz - pz;
  const tca = ox * LX + oy * LY + oz * LZ;
  const d2 = ox * ox + oy * oy + oz * oz - tca * tca;
  const r2 = r * r;
  if (d2 >= r2) return 0;
  const thc = Math.sqrt(r2 - d2);
  const t1 = tca + thc;
  if (t1 <= 0) return 0;
  return t1 - Math.max(tca - thc, 0);
}

// Elipsoide: escala o espaço para que vire uma esfera unitária. Resolvendo
// |p' + t·L'|² = 1 com L' = L/raios (não normalizado), t continua em unidades
// de mundo, então a corda já sai em comprimento real.
function cordaElipsoide(px, py, pz, e) {
  const rx = e.rx * 0.9, ry = e.ry * 0.9, rz = e.rz * 0.9;
  const ox = (px - e.x) / rx, oy = (py - e.y) / ry, oz = (pz - e.z) / rz;
  const dx = LX / rx, dy = LY / ry, dz = LZ / rz;
  const a = dx * dx + dy * dy + dz * dz;
  const b = ox * dx + oy * dy + oz * dz;
  const c = ox * ox + oy * oy + oz * oz - 1;
  const disc = b * b - a * c;
  if (disc <= 0) return 0;
  const sq = Math.sqrt(disc);
  const t1 = (-b + sq) / a;
  if (t1 <= 0) return 0;
  return t1 - Math.max((-b - sq) / a, 0);
}

// Transmitância total até o sol: relevo × copas × nuvens
function sombraSol(x, y, z, bias, parede) {
  let s = Math.max(sombraRelevo(x, y, z, bias), parede);
  if (s < 0.003) return 0;
  for (let i = 0; i < arbustos.length; i++) {
    const a = arbustos[i];
    const c = cordaEsfera(x, y, z, a.x, a.yCentro, a.z, a.raio * 0.92);
    if (c > 0) s *= Math.exp(-SIGMA_COPA * c);
  }
  for (let i = 0; i < centrosNuvens.length; i++) {
    const c = cordaElipsoide(x, y, z, centrosNuvens[i]);
    if (c > 0) s *= Math.exp(-SIGMA_NUVEM * c);
  }
  return s;
}

// (c) AO POR DENSIDADE (passe final)
//   Conta as partículas numa grade 3D de 96³, borra com uma caixa 3×3×3
//   separável e compara a densidade local com a média DO MESMO MATERIAL.
//   Só quem está acima da média escurece:  ao *= clamp((média/d)^0.35, 0.5, 1).
//   Resultado: miolo das copas, raízes, fundo da terra e núcleo das nuvens
//   ficam mais escuros, como sujeira acumulada onde a luz do céu não chega.
function* aoPorDensidade(alvo, mat, N) {
  const G = 96, esc = G / (2 * MEIO_CUBO), G2 = G * G;
  let a = new Float32Array(G2 * G), b = new Float32Array(G2 * G);
  const celula = new Int32Array(N);
  const cel = (v) => { const c = ((v + MEIO_CUBO) * esc) | 0; return c < 0 ? 0 : c >= G ? G - 1 : c; };

  for (let i = 0; i < N; i++) {
    const m = mat[i * 4];
    if (m === M_AGUA || m === M_POEIRA) { celula[i] = -1; continue; }
    const c = (cel(alvo[i * 4 + 2]) * G + cel(alvo[i * 4 + 1])) * G + cel(alvo[i * 4]);
    celula[i] = c; a[c] += 1;
    if ((i & 262143) === 0) yield 0.95 + 0.02 * (i / N);
  }

  // Caixa 3×3×3 separável: X (passo 1), Y (passo G), Z (passo G²)
  const borrar = (src, dst, passo) => {
    for (let c = 0; c < src.length; c++) {
      const k = ((c / passo) | 0) % G;
      let s = src[c];
      if (k > 0) s += src[c - passo];
      if (k < G - 1) s += src[c + passo];
      dst[c] = s;
    }
  };
  borrar(a, b, 1); borrar(b, a, G); borrar(a, b, G2);
  yield 0.98;

  const soma = new Float64Array(8), cont = new Float64Array(8);
  for (let i = 0; i < N; i++) {
    const c = celula[i]; if (c < 0) continue;
    const m = mat[i * 4]; soma[m] += b[c]; cont[m]++;
  }
  for (let i = 0; i < N; i++) {
    const c = celula[i]; if (c < 0) continue;
    const m = mat[i * 4];
    const media = soma[m] / cont[m];
    const f = limitar(Math.pow(media / b[c], 0.35), 0.5, 1.0);
    mat[i * 4 + 2] = mat[i * 4 + 2] * f;
  }
}

// 8.4 Driver da geração fatiada ----------------------------------------------------
function iniciarGeracao(semente) {
  if (geracao) return;
  geracao = gerarEcossistema(semente);
  progressoGeracao = 0;
}

function avancarGeracao() {
  if (!geracao) return;
  const fim = performance.now() + 24;
  let r;
  do {
    r = geracao.next();
    if (r.done) break;
    progressoGeracao = r.value;
  } while (performance.now() < fim);

  if (r.done) {
    geracao = null;
    criarGPU(r.value);
    tempoSim = 0;
  }
}

// 8.5 O generator ----------------------------------------------------------------
// Saída (arrays tipados, nada de objetos por partícula):
//   alvo  [i*4..] Float32 : x, y, z, rigidez da mola
//   meta  [i*4..] Uint8   : ALBEDO r, g, b (sem luz direta!), amortecimento
//   normal[i*4..] Int8    : pseudo-normal nx, ny, nz (·127), 0
//   mat   [i*4..] Uint8   : material, sombra solar, AO, parâmetro
// Ordem no buffer: terra, grama, água, caules, folhagem | nuvens, poeira
//                  └──────────── sólidos ────────────┘ └ aditivos ┘
function* gerarEcossistema(semente) {
  semearAleatorio(semente);
  semearRuido();

  const N = NUM_PARTICULAS;
  const alvo = new Float32Array(N * 4);
  const meta = new Uint8ClampedArray(N * 4);
  const normal = new Int8Array(N * 4);
  const mat = new Uint8ClampedArray(N * 4);
  let idx = 0, it = 0;
  const J = JITTER_SUPERFICIE;

  const registrar = (x, y, z, r, g, b, kMola, amort, nx, ny, nz, material, sombra, ao, param) => {
    const o = idx * 4;
    alvo[o] = limitar(x, -MEIO_CUBO, MEIO_CUBO);
    alvo[o + 1] = limitar(y, -MEIO_CUBO, MEIO_CUBO);
    alvo[o + 2] = limitar(z, -MEIO_CUBO, MEIO_CUBO);
    alvo[o + 3] = kMola;
    meta[o] = r; meta[o + 1] = g; meta[o + 2] = b;
    meta[o + 3] = (amort - 0.8) * 1275;                 // [0.80, 1.00] -> [0, 255]
    const inv = 127 / (Math.hypot(nx, ny, nz) || 1);
    normal[o] = Math.round(nx * inv); normal[o + 1] = Math.round(ny * inv); normal[o + 2] = Math.round(nz * inv);
    mat[o] = material; mat[o + 1] = sombra * 255; mat[o + 2] = ao * 255; mat[o + 3] = param * 255;
    idx++;
  };

  // ---- Heightmap ----
  for (let j = 0; j < HM_RES; j++) {
    const z = -MEIO_CUBO + (j / (HM_RES - 1)) * 2 * MEIO_CUBO;
    for (let i = 0; i < HM_RES; i++) {
      HM[j * HM_RES + i] = alturaTerrenoExata(-MEIO_CUBO + (i / (HM_RES - 1)) * 2 * MEIO_CUBO, z);
    }
    if ((j & 15) === 0) yield 0.02 * (j / HM_RES);
  }

  // Nível d'água: fixo (WATER_LEVEL) ou pelo percentil de altitude do terreno
  nivelAgua = WATER_LEVEL;
  if (LAKE_AUTO_COVERAGE > 0) {
    const alts = [];
    for (let z = T_Z0; z <= T_Z1; z += 4) {
      for (let x = T_X0; x <= T_X1; x += 4) alts.push(TERRAIN_BASE_Y - obterAlturaTerreno(x, z));
    }
    alts.sort((a, b) => a - b);
    nivelAgua = alts[Math.min(alts.length - 1, Math.floor(alts.length * LAKE_AUTO_COVERAGE))];
  }
  Y_AGUA = TERRAIN_BASE_Y - nivelAgua;

  // Quanto do bloco fica submerso? (decide se o lago existe nesta semente)
  let nLago = 0, nTot = 0;
  for (let z = T_Z0; z <= T_Z1; z += 4) {
    for (let x = T_X0; x <= T_X1; x += 4) { nTot++; if (obterAlturaTerreno(x, z) > Y_AGUA + 0.5) nLago++; }
  }
  const fracLago = nLago / nTot;

  // ---- Mapa de sombra do relevo ----
  yield* calcularMapaSombra();

  // ---- Arbustos: posições escaladas ao tamanho do terreno, nunca dentro d'água ----
  arbustos = [];
  const escX = (T_X1 - T_X0) / 520, escZ = (T_Z1 - T_Z0) / 520;
  const seco = (x, z) => TERRAIN_BASE_Y - obterAlturaTerreno(x, z) > nivelAgua + 6;
  const dadosArbustos = [
    { x: -110, z: -85,  raio: 78 }, { x: -65, z: -115, raio: 54 },
    { x:   95, z:  65,  raio: 85 }, { x: 135, z:   15, raio: 58 },
    { x:  -20, z: 110,  raio: 64 }, { x:  40, z: -105, raio: 62 },
    { x: -145, z:  45,  raio: 52 }
  ];
  for (const d of dadosArbustos) {
    let bx = d.x * escX, bz = d.z * escZ, ok = seco(bx, bz);
    for (let k = 0; !ok && k < 32; k++) {               // procura chão seco por perto
      const ang = aleatorio() * TWO_PI_, r = entre(15, 80);
      const tx = limitar(bx + Math.cos(ang) * r, T_X0 + 20, T_X1 - 20);
      const tz = limitar(bz + Math.sin(ang) * r, T_Z0 + 20, T_Z1 - 20);
      if (seco(tx, tz)) { bx = tx; bz = tz; ok = true; }
    }
    if (!ok) continue;
    const ySolo = obterAlturaTerreno(bx, bz);
    const rs = d.raio * 1.15;
    arbustos.push({
      x: bx, z: bz, raio: d.raio,
      yBase: ySolo,
      yCentro: ySolo - d.raio * 0.72,
      semente: entre(100, 900),
      sombraSq: rs * rs,
      // ~30% das árvores com folhagem amarelada (variedade de espécie/estação)
      tinta: aleatorio() < 0.3 ? entre(0.5, 1.0) : entre(-0.3, 0.2)
    });
  }

  centrosNuvens = [
    { x: -85, y: -MEIO_CUBO + 65, z: -55, rx: 135, ry: 36, rz: 95 },
    { x:  80, y: -MEIO_CUBO + 80, z:  50, rx: 145, ry: 40, rz: 105 },
    { x:  10, y: -MEIO_CUBO + 55, z: -15, rx: 110, ry: 30, rz: 85 }
  ];

  // ---- Cotas (realocadas se esta semente não tiver lago ou árvores) ----
  let cotaTerra = Math.floor(N * FRAC_TERRA);
  let cotaGrama = Math.floor(N * FRAC_GRAMA);
  let cotaAgua = Math.floor(N * FRAC_AGUA);
  let cotaArbusto = Math.floor(N * FRAC_ARBUSTO);
  const cotaNuvem = Math.floor(N * FRAC_NUVEM);
  const cotaPoeira = N - (cotaTerra + cotaGrama + cotaAgua + cotaArbusto + cotaNuvem);
  if (fracLago < 0.004) { cotaGrama += cotaAgua; cotaAgua = 0; }
  if (arbustos.length === 0) { cotaGrama += cotaArbusto; cotaArbusto = 0; }
  if (fracLago > 0.95) { cotaTerra += cotaGrama; cotaGrama = 0; } // tudo alagado: sem grama

  // ==========================================================================
  // CAMADA A: TERRA (heightmap + cavidades 3D + estratos + margem arenosa)
  // ==========================================================================
  let n = 0;
  while (n < cotaTerra) {
    if ((++it & 8191) === 0) yield 0.04 + 0.9 * idx / N;
    const x = entre(T_X0, T_X1), z = entre(T_Z0, T_Z1);

    const mascara = ruidoFractal2(x * 0.012 + 50, z * 0.012 + 50);
    if (aleatorio() > mascara * 1.35) continue;

    const ySup = obterAlturaTerreno(x, z);
    const fracProf = Math.pow(aleatorio(), 1.35);
    const y = interpolar(ySup + 2, MEIO_CUBO, fracProf);

    const nCav = ruidoFractal(x * 0.025, y * 0.04, z * 0.025);
    if (nCav < 0.28) continue;

    const prof = y - ySup;
    const altSup = TERRAIN_BASE_Y - ySup;

    // Pseudo-normal: crosta -> normal do relevo; perto das faces do bloco ->
    // normal da face (o corte lateral do solo); miolo -> aleatória com viés
    // para cima (só aparece através das cavidades).
    const nt = normalTerreno(x, z);
    const wTopo = Math.exp(-prof / 5);
    const dXp = T_X1 - x, dXm = x - T_X0, dZp = T_Z1 - z, dZm = z - T_Z0;
    const wX = Math.exp(-Math.min(dXp, dXm) / 3), sX = dXp < dXm ? 1 : -1;
    const wZ = Math.exp(-Math.min(dZp, dZm) / 3), sZ = dZp < dZm ? 1 : -1;
    const wFundo = Math.exp(-(MEIO_CUBO - y) / 3);
    let nx, ny, nz;
    if (wTopo + wX + wZ + wFundo < 0.05) {
      nx = aleatorio() - 0.5; ny = -0.6 + (aleatorio() - 0.5); nz = aleatorio() - 0.5;
    } else {
      nx = nt[0] * wTopo + sX * wX + (aleatorio() - 0.5) * 0.15;
      ny = nt[1] * wTopo + wFundo + (aleatorio() - 0.5) * 0.15;
      nz = nt[2] * wTopo + sZ * wZ + (aleatorio() - 0.5) * 0.15;
    }

    // Albedo: variação de grão + ESTRATOS (bandas por profundidade) + argila no fundo
    const varia = mapear(ruidoFractal(x * 0.08, y * 0.08, z * 0.08), 0, 1, 0.75, 1.25);
    const estrato = 1 + 0.10 * Math.sin(y * 0.21 + nCav * 5.0);
    const argila = limitar(prof / 120, 0, 1);
    let r = (108 + (nCav - 0.5) * 35) * varia * estrato * (1 + 0.12 * argila);
    let g = (72 + (nCav - 0.5) * 22) * varia * estrato * (1 - 0.05 * argila);
    let b = (46 + (nCav - 0.5) * 15) * varia * estrato * (1 - 0.10 * argila);
    if (prof < 10) {
      if (altSup < nivelAgua) { r *= 0.55; g *= 0.62; b *= 0.60; }      // lodo do leito
      else if (altSup < nivelAgua + 6) {                                  // areia da margem
        const t = (1 - (altSup - nivelAgua) / 6) * 0.8;
        r = interpolar(r, 168, t); g = interpolar(g, 148, t); b = interpolar(b, 108, t);
      }
    }

    // AO: profundidade (as faces laterais enxergam o céu de lado), copas, coluna d'água
    let ao = interpolar(1.0, 0.25, fracProf);
    ao = interpolar(ao, 0.9, Math.max(wX, wZ, wFundo));
    ao *= interpolar(1, oclusaoSobArbustos(x, z), wTopo);

    // Sombra solar: crosta com bias 4.5 (fica acesa), quem está abaixo dela escurece
    let sombra = sombraSol(x, y, z, 4.5, exposicaoParede(x, z));
    if (altSup < nivelAgua) {                     // a água absorve luz com a profundidade
      const coluna = ySup - Y_AGUA;
      ao *= Math.exp(-coluna * 0.045);
      sombra *= Math.exp(-coluna * 0.03);
    }

    registrar(x + entre(-J, J), y + entre(-J, J) * 0.6, z + entre(-J, J), r, g, b,
      entre(0.055, 0.085), entre(0.82, 0.88), nx, ny, nz, M_TERRA, sombra, ao, 0);
    n++;
  }

  // ==========================================================================
  // CAMADA B: GRAMA (clareiras, longe d'água, lâminas com pontas mais secas)
  // ==========================================================================
  n = 0;
  while (n < cotaGrama) {
    if ((++it & 8191) === 0) yield 0.04 + 0.9 * idx / N;
    const x = entre(T_X0, T_X1), z = entre(T_Z0, T_Z1);

    const fert = ruidoFractal2(x * 0.015 + 200, z * 0.015 + 200);
    if (fert < 0.36 || aleatorio() > mapear(fert, 0.36, 0.85, 0.15, 1.0)) continue;

    const ySup = obterAlturaTerreno(x, z);
    if (ySup > Y_AGUA - 3) continue;                   // sem grama submersa nem na areia

    const hFrac = aleatorio();                         // 0 = base da lâmina, 1 = ponta
    const y = ySup - hFrac * 7 * fert;

    // Normal: mistura a do relevo com uma direção horizontal aleatória
    // (lâminas quase verticais, cada uma virada para um lado).
    const nt = normalTerreno(x, z);
    const ang = aleatorio() * TWO_PI_;
    const nx = nt[0] * 0.7 + Math.cos(ang) * 0.55;
    const ny = nt[1] * 0.7 - 0.25;
    const nz = nt[2] * 0.7 + Math.sin(ang) * 0.55;

    // AO: concavidade do relevo (vales recebem menos céu) × base da lâmina × copas
    const e = 6;
    const conc = 4 * ySup - obterAlturaTerreno(x + e, z) - obterAlturaTerreno(x - e, z)
                          - obterAlturaTerreno(x, z + e) - obterAlturaTerreno(x, z - e);
    const ao = limitar(1 - conc * 0.035, 0.55, 1.0) * interpolar(0.5, 1.0, hFrac) * oclusaoSobArbustos(x, z);

    const sombra = sombraSol(x, y, z, 2.5, 0);

    const tom = ruidoFractal2(x * 0.03 + 310, z * 0.03 + 310);
    registrar(x + entre(-J, J) * 0.5, y, z + entre(-J, J) * 0.5,
      interpolar(38, 125, tom) + hFrac * 18, interpolar(88, 168, tom) + hFrac * 6, interpolar(32, 52, tom),
      entre(0.048, 0.075), entre(0.84, 0.90), nx, ny, nz, M_GRAMA, sombra, ao, 0);
    n++;
  }

  // ==========================================================================
  // CAMADA C: ÁGUA (onde o relevo fica abaixo do nível d'água)
  // ==========================================================================
  n = 0;
  while (n < cotaAgua) {
    if ((++it & 8191) === 0) yield 0.04 + 0.9 * idx / N;
    const x = entre(T_X0, T_X1), z = entre(T_Z0, T_Z1);
    const ySup = obterAlturaTerreno(x, z);
    if (ySup <= Y_AGUA + 0.4) continue;                // terreno acima d'água

    const prof = ySup - Y_AGUA;
    const y = Y_AGUA + entre(-0.2, 0.2);
    const raso = Math.exp(-prof * 0.12);               // raso = turquesa-areia; fundo = azul escuro

    // Microfaceta: inclinação aleatória pequena (desvio ~0.1) em torno da vertical
    const nx = gauss() * 0.1, nz = gauss() * 0.1;
    const sombra = sombraSol(x, y, z, 2.0, 0);

    registrar(x, y, z,
      interpolar(8, 70, raso), interpolar(38, 120, raso), interpolar(52, 105, raso),
      entre(0.05, 0.07), entre(0.86, 0.90), nx, -1, nz, M_AGUA, sombra, 1.0, aleatorio());
    n++;
  }

  // ==========================================================================
  // CAMADA D: ARBUSTOS
  // ==========================================================================
  n = 0;
  const cotaCaules = Math.floor(cotaArbusto * 0.10);

  // D.1 Caules: normal radial horizontal (cilindro)
  while (n < cotaCaules) {
    if ((++it & 8191) === 0) yield 0.04 + 0.9 * idx / N;
    const arb = arbustos[(aleatorio() * arbustos.length) | 0];
    const t = entre(0, 0.85);
    const ang = aleatorio() * TWO_PI_;
    const abertura = Math.pow(t, 1.4) * arb.raio * 0.45;

    const x = arb.x + Math.cos(ang) * abertura + (ruidoFractal2(t * 4, arb.semente) - 0.5) * 14;
    const z = arb.z + Math.sin(ang) * abertura + (ruidoFractal2(t * 4, arb.semente + 50) - 0.5) * 14;
    const y = interpolar(arb.yBase, arb.yCentro, t);
    const casca = entre(0.8, 1.15);

    registrar(x, y, z, 75 * casca, 48 * casca, 30 * casca, 0.065, 0.86,
      Math.cos(ang), -0.15, Math.sin(ang), M_CAULE, sombraSol(x, y, z, 1.0, 0), interpolar(0.85, 0.35, t), 0);
    n++;
  }

  // D.2 Folhagem: SDF esférico distorcido por ruído; normal radial
  while (n < cotaArbusto) {
    if ((++it & 8191) === 0) yield 0.04 + 0.9 * idx / N;
    const arb = arbustos[(aleatorio() * arbustos.length) | 0];

    const lim = arb.raio * 1.25;
    const lx = entre(-lim, lim), ly = entre(-lim * 0.95, lim * 0.85), lz = entre(-lim, lim);

    const ly2 = ly * 1.12;
    const dist2 = lx * lx + ly2 * ly2 + lz * lz;
    const rMax = arb.raio * 1.15;
    if (dist2 > rMax * rMax) continue;

    const px = arb.x + lx, py = arb.yCentro + ly, pz = arb.z + lz;
    if (Math.abs(px) > MEIO_CUBO || Math.abs(pz) > MEIO_CUBO) continue;
    if (py > obterAlturaTerreno(px, pz) - 2) continue;

    const distCentro = Math.sqrt(dist2);
    const ruidoMacro = ruidoFractal(px * 0.032 + arb.semente, py * 0.032, pz * 0.032);
    const ruidoMicro = ruidoFractal(px * 0.095, py * 0.095 + arb.semente, pz * 0.095);
    const raioEfetivo = arb.raio * (0.55 + ruidoMacro * 0.55 + (ruidoMicro - 0.5) * 0.25);
    if (distCentro > raioEfetivo) continue;

    const distNorm = distCentro / raioEfetivo;
    const probAceite = Math.pow(1.0 - distNorm * 0.72, 1.6) * mapear(ruidoMicro, 0, 1, 0.3, 1.2);
    if (aleatorio() > probAceite) continue;

    // Normal radial (gradiente da esfera achatada) + jitter: cada "folha"
    // fica levemente virada para um lado, o que quebra o brilho em pontinhos.
    const inv = 1 / (distCentro + 1e-4);
    const nx = lx * inv + (aleatorio() - 0.5) * 0.7;
    const ny = ly2 * inv + (aleatorio() - 0.5) * 0.7;
    const nz = lz * inv + (aleatorio() - 0.5) * 0.7;

    // AO: base da copa e miolo escuros (só céu bloqueado; o sol vem da sombra assada)
    const aoAltura = limitar(mapear(ly, arb.raio * 0.8, -arb.raio * 0.9, 0.45, 1.05), 0.4, 1.05);
    const aoInterior = interpolar(0.45, 1.0, distNorm);

    const matiz = ruidoFractal(px * 0.06, py * 0.06, pz * 0.06);
    registrar(px, py, pz,
      interpolar(30, 92, matiz) + arb.tinta * 55 * (0.5 + matiz),
      interpolar(78, 150, matiz) + arb.tinta * 10,
      interpolar(26, 52, matiz),
      entre(0.038, 0.062), entre(0.87, 0.92), nx, ny, nz,
      M_FOLHAGEM, sombraSol(px, py, pz, 2.0, 0), limitar(aoAltura * aoInterior, 0, 1), distNorm);
    n++;
  }

  const nSolidos = idx;   // a partir daqui, tudo vai para o passe aditivo

  // ==========================================================================
  // CAMADA E: NUVENS (elipsoides + fBm 3D)
  // ==========================================================================
  n = 0;
  while (n < cotaNuvem) {
    if ((++it & 8191) === 0) yield 0.04 + 0.9 * idx / N;
    const nuv = centrosNuvens[(aleatorio() * centrosNuvens.length) | 0];

    const lx = entre(-nuv.rx, nuv.rx), ly = entre(-nuv.ry, nuv.ry), lz = entre(-nuv.rz, nuv.rz);
    const fy = ly > 0 ? ly * 1.45 : ly * 0.95;
    const distEl = Math.sqrt((lx / nuv.rx) ** 2 + (fy / nuv.ry) ** 2 + (lz / nuv.rz) ** 2);
    if (distEl > 1.15) continue;

    const lo = -MEIO_CUBO + 8, hi = MEIO_CUBO - 8;
    const px = limitar(nuv.x + lx, lo, hi), py = limitar(nuv.y + ly, lo, hi), pz = limitar(nuv.z + lz, lo, hi);

    const fbm = 0.65 * ruidoFractal(px * 0.018, py * 0.025, pz * 0.018)
              + 0.35 * ruidoFractal(px * 0.048 + 77, py * 0.055, pz * 0.048);
    const densidade = fbm - distEl * 0.52;
    if (densidade < 0.14 || aleatorio() > mapear(densidade, 0.14, 0.55, 0.1, 0.95)) continue;

    // Normal = gradiente do elipsoide ∇(x²/rx² + y²/ry² + z²/rz²) + perturbação do fBm
    const nx = lx / (nuv.rx * nuv.rx) + (fbm - 0.45) * 0.01 * gauss();
    const ny = fy / (nuv.ry * nuv.ry) + (fbm - 0.45) * 0.01 * gauss();
    const nz = lz / (nuv.rz * nuv.rz) + (fbm - 0.45) * 0.01 * gauss();
    const ao = limitar(mapear(ly, nuv.ry * 0.8, -nuv.ry * 0.9, 0.6, 1.0), 0.6, 1.0);
    const brilho = entre(0.94, 1.0);

    registrar(px, py, pz, 245 * brilho, 247 * brilho, 255 * brilho,
      entre(0.025, 0.045), entre(0.90, 0.94), nx, ny, nz,
      M_NUVEM, sombraSol(px, py, pz, 0, 0), ao, limitar(distEl, 0, 1));
    n++;
  }

  // ==========================================================================
  // CAMADA F: POEIRA (grãos espaçados no ar; acendem em feixes de luz)
  // ==========================================================================
  n = 0;
  while (n < cotaPoeira && idx < N) {
    if ((++it & 8191) === 0) yield 0.04 + 0.9 * idx / N;
    const x = entre(-MEIO_CUBO + 12, MEIO_CUBO - 12), z = entre(-MEIO_CUBO + 12, MEIO_CUBO - 12);
    const yChao = dentroDoTerreno(x, z) ? Math.min(obterAlturaTerreno(x, z), Y_AGUA) : MEIO_CUBO - 10;
    const y = interpolar(yChao - 3, -MEIO_CUBO + 90, Math.pow(aleatorio(), 1.6)); // mais densa perto do chão

    const aglom = ruidoFractal(x * 0.011 + 5, y * 0.011, z * 0.011 + 9);
    if (aleatorio() > (aglom - 0.25) * 2.2) continue;  // nuvens de poeira, não uma névoa uniforme

    registrar(x, y, z, 255, 232, 196, entre(0.008, 0.016), entre(0.92, 0.95),
      aleatorio() - 0.5, aleatorio() - 0.5, aleatorio() - 0.5,
      M_POEIRA, sombraSol(x, y, z, 0, 0), 1.0, aleatorio());
    n++;
  }

  // ---- AO por densidade (passe final) ----
  yield* aoPorDensidade(alvo, mat, N);

  return { alvo, meta, normal, mat, nSolidos };
}
