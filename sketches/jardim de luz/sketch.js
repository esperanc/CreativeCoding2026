// ─────────────────────────────────────────────────────────────
// JARDIM DE LUZ — Entrega 3: "Dissolução"
// O ciclo completo: a planta NASCE, FLORESCE e se DISSOLVE em pólen,
// que sobe arrastado por um campo de ruído curl. Depois nasce outra.
//
//   • ciclo contínuo, sem cortes: nascer → florescer → dissolver → semente de luz → nova planta
//   • a dissolução corrói tubos e pétalas de cima para baixo, com brilho na borda
//   • o pólen (milhares de partículas) é calculado inteiro na GPU; na reta final de
//     cada grão ele é puxado de volta para o pé da planta, onde forma uma SEMENTE de luz
//   • a próxima planta brota dessa semente enquanto o último pólen ainda está no ar
//   • pós-processamento: bloom, aberração cromática, grão e vinheta
//   • "energia": o movimento do mouse regula bloom, vento, respiração das
//     pétalas e brilho do pólen
//
// Controles (também aparecem num painel na tela):
//   mouse        arrastar: girar · roda: zoom · mover: energia
//   D            pula para a dissolução
//   R            reinicia o ciclo
//   N            nova planta
//   ↑ / ↓        mais / menos iterações (1 a 5)
//   ← / →        diminui / aumenta o ângulo dos ramos
//   B            liga/desliga o pós-processamento
//   H            mostra / oculta o painel
// ─────────────────────────────────────────────────────────────

// Parâmetros ajustáveis
const P = {
  iteracoes: 4,            // profundidade do L-system (1–5)
  angulo: 25,              // abertura dos ramos, em graus
  variacao: 8,             // irregularidade orgânica, em graus
  altura: 420,             // altura aproximada da planta
  rotacao: 0.00012,        // velocidade da rotação automática
  corInicial: 165,         // matiz de partida (165 = verde-água)
  velocidadeCor: 0.004,    // graus por milissegundo (≈ volta completa em 90 s)
  vento: 14,               // balanço do topo, em unidades
  espelho: 0.22,           // intensidade do reflexo no lago (0 desliga)
  espessura: 4.2,          // raio do tronco
  petalas: 7,              // pétalas por ponta de ramo
  contrastePetala: 0.42,   // quanto o matiz das pétalas se afasta do caule
  ondaCaule: 0.25,         // até este ponto da vida da onda ela tem a cor do caule
  ondaPetala: 0.5,         // a partir daqui, a cor das pétalas
  brilho: 1,               // multiplicador geral de brilho
  alcanceMotes: 750,       // raio horizontal máximo dos vaga-lumes
  densidadeMax: 1.5,       // limite de pixelDensity

  // ciclo (em segundos)
  duracao: 18,             // nascer
  duracaoFlor: 9,          // florescer (planta completa)
  duracaoDissolucao: 14,   // dissolver
  duracaoGerminacao: 3,    // semente de luz pulsando antes do broto (o pólen ainda está no ar)
  novaPlantaACadaCiclo: true,

  // pólen
  polen: 18000,            // partículas (máx. 21000: 3 vértices cada, limite de 65535)

  // pós-processamento
  posProcessamento: true,
  bloom: 1.1,              // intensidade do bloom
  limiarBloom: 0.3,        // brilho mínimo para brilhar
  aberracao: 0.004,        // separação RGB nas bordas
  grao: 0.04,              // grão de filme
  vinheta: 0.5,            // escurecimento das bordas
  inverterY: false,        // se a imagem final aparecer de cabeça para baixo, use true

  semente: 7               // define qual planta nasce
};
P.polen = Math.min(P.polen, 21000);

// Gramática estocástica (a mesma das entregas anteriores)
const AXIOMA = 'X';
const REGRAS = {
  X: [
    'F[+>X][->X][&<X][^<X]',
    'F[+>X][&<X][^<X]',
    'FF[->X][+<X][&>X]',
    'F[+>X]F[-<X][^>X]'
  ],
  F: 'FF'
};
const ROLAGEM_RAD = 137.5 * Math.PI / 180;
// Deslocamento médio do matiz das pétalas em relação à cor base (graus); segue o FRAG_PETALA
const MATIZ_PETALA = 360 * (P.contrastePetala + 0.9 * 0.22 + 0.5 * 0.08 + 0.5 * 0.12 + 0.5 * 0.1);
// Matiz médio do pólen (segue o FRAG_POLEN): contraste + 0.18 + metade da variação por grão
const MATIZ_POLEN = 360 * (P.contrastePetala + 0.18 + 0.5 * 0.14);
const LADOS = 6;           // lados de cada tubo

// 0 até `a`, 1 a partir de `b`, suave entre os dois
function smooth01(a, b, x) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
const LINHAS_PETALA = 6;   // divisões ao longo de cada pétala

// ── Estado da planta ────────────────────────────────────────
let frase = '';
let totalF = 0;
let comprimentoSeg = 10;
let inicio = 0;
let corBase = P.corInicial;
let petalasTotal = 0;
let faseTexto = '';

let profChar, jitChar;
let segDepth, segPonta;
let posSeg;                 // x0 y0 z0 x1 y1 z1 por segmento
let frame;                  // u(3) w(3) eixo(3) por segmento
const estado = new Float64Array(12);
const pilha = new Float64Array(12 * 24);

// ── Malhas e shaders ────────────────────────────────────────
let tubos, petalas, polen;
let shTubo, shPetala, shPolen, shBlur, shFinal;
let contadorGeom = 0;

// Valores que mudam a cada frame e vão para os shaders
const UNI = { n: 0, dis: 0, tDiss: -1, k: 1, energia: 0.15, fade: 1 };

// ── Energia (movimento do mouse) ────────────────────────────
let energia = 0.15;
let energiaMouse = 0;

// ── Transição entre plantas ─────────────────────────────────
let polenVelho = null;   // pólen da planta anterior, ainda no ar quando a próxima nasce
let inicioVelho = 0;     // quando o ciclo da planta anterior começou
let tCiclo = 0;          // segundos desde o início do ciclo atual

// ── Câmera manual (independe do framebuffer) ────────────────
let yaw = 0, pitch = 0, zoom = 0;

// ── Pós-processamento ───────────────────────────────────────
let fbScene, fbB, fbC;
let posOk = false;

// ── Shaders: pedaços comuns ─────────────────────────────────
const GLSL_UNIFORMES = `
uniform float uTime;
uniform float uAltura;
uniform float uVento;
uniform float uN;
uniform float uDissolve;
uniform float uEnergia;
`;

// Vento no vertex shader: o topo balança mais que a base
const GLSL_VENTO = `
vec3 ventoT(vec3 p, float t) {
  float h = clamp(-p.y / uAltura, 0.0, 1.5);
  float w = h * h;
  float ph = t * 0.9;
  return vec3(sin(ph + p.y * 0.012) + 0.6 * sin(ph * 0.37 + p.z * 0.01),
              0.0,
              0.7 * cos(ph * 0.8 + p.y * 0.01)) * uVento * w;
}
vec3 vento(vec3 p) { return ventoT(p, uTime); }
`;

// Ordem da dissolução: de cima para baixo, com manchas suaves.
// (a mesma fórmula existe em JavaScript: tdJS, usada para liberar o pólen)
const GLSL_DISSOLVE = `
float ns(vec3 p) {
  return 0.5 + 0.5 * sin(p.x * 0.045 + 1.7) * sin(p.y * 0.037 + 0.3) * sin(p.z * 0.05 + 2.1);
}
float tdOf(vec3 p) {
  float h = clamp(-p.y / uAltura, 0.0, 1.0);
  return clamp((1.0 - h) * 0.7 + 0.3 * ns(p), 0.0, 1.0);
}
`;

const GLSL_COR = `
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
`;

// ── Tubos ───────────────────────────────────────────────────
const VERT_TUBO = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aTexCoord;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mat3 uNormalMatrix;
${GLSL_UNIFORMES}
${GLSL_VENTO}
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
varying float vIdx;
varying float vAlong;
varying float vDepth;
varying float vH;

void main() {
  float prof = aVertexColor.r;
  float pulso = sin(uTime * 1.6 + aTexCoord.x * 0.4);
  vec3 pos = aPosition + aNormal * 0.35 * pulso * (0.4 + prof);
  pos += vento(aPosition);

  vec4 vp = uModelViewMatrix * vec4(pos, 1.0);
  vView = -vp.xyz;
  vNormal = uNormalMatrix * aNormal;
  vPos = aPosition;
  vIdx = aTexCoord.x;
  vAlong = aTexCoord.y;
  vDepth = prof * 8.0;
  vH = clamp(-aPosition.y / uAltura, 0.0, 1.2);
  gl_Position = uProjectionMatrix * vp;
}
`;

const FRAG_TUBO = `
precision highp float;
uniform float uHue;
uniform float uContraste;
uniform float uLuz;
uniform float uBrilho;
${GLSL_UNIFORMES}
${GLSL_DISSOLVE}
${GLSL_COR}
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
varying float vIdx;
varying float vAlong;
varying float vDepth;
varying float vH;

void main() {
  // crescimento: segmentos além de uN não existem; o último é revelado aos poucos
  float g = uN - vIdx;
  if (g <= 0.0) discard;
  if (g < 1.0 && vAlong > g) discard;

  // dissolução: o que já passou da vez de se desfazer some; a borda brilha
  float k = uDissolve - tdOf(vPos);
  if (k > 0.0) discard;
  float borda = (1.0 - smoothstep(0.0, 0.07, -k)) * smoothstep(0.0, 0.03, uDissolve);

  float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);

  float mancha = sin(vPos.x * 0.021 + uTime * 0.15)
               * sin(vPos.y * 0.017 - uTime * 0.10)
               * sin(vPos.z * 0.023 + 1.3);
  float h = fract(uHue + vH * 0.22 + vDepth * 0.045 + mancha * 0.08);
  vec3 cor = hsv2rgb(vec3(h, 0.5 + 0.3 * fres, 1.0));

  // a borda que se desfaz ganha a cor do pólen
  vec3 corPolen = hsv2rgb(vec3(fract(uHue + uContraste + 0.20), 0.45, 1.0));
  cor = mix(cor, corPolen, borda);

  float novo = 1.0 - smoothstep(0.0, 14.0, g);
  float I = (0.07 + 0.5 * fres + 0.9 * novo * (0.4 + fres) + 1.4 * borda) * uBrilho * uLuz;
  gl_FragColor = vec4(cor * I, 1.0);
}
`;

// ── Pétalas ─────────────────────────────────────────────────
const VERT_PETALA = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aTexCoord;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform float uTotal;
${GLSL_UNIFORMES}
${GLSL_VENTO}
${GLSL_DISSOLVE}
varying vec2 vUv;
varying float vSeed;
varying float vCamada;
varying float vBloom;
varying float vBorda;
varying float vH;

void main() {
  float fase = aVertexColor.r;
  float seed = aVertexColor.g;
  float camada = aVertexColor.b;
  float tipIdx = aVertexColor.a * uTotal;

  // dissolução: a pétala encolhe e fecha pouco antes de virar pólen
  float dist = tdOf(aPosition) - uDissolve;
  float vivo = smoothstep(0.0, 0.10, dist);
  vBorda = (1.0 - smoothstep(0.0, 0.12, dist)) * smoothstep(0.0, 0.03, uDissolve);

  float bloom = smoothstep(0.0, 1.0, (uN - tipIdx - 1.0) / 28.0) * vivo;
  float resp = sin(uTime * 1.3 + seed * 6.2831853);

  vec3 A = normalize(aNormal);
  vec3 ref = abs(A.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 P1 = normalize(cross(A, ref));
  vec3 P2 = cross(A, P1);
  float phi = fase * 6.2831853 + uTime * 0.05 * (camada * 2.0 - 1.0);
  vec3 fora = P1 * cos(phi) + P2 * sin(phi);

  // a energia (mouse / música) aumenta a amplitude da respiração
  float abre = mix(0.45, 1.05, camada) + 0.35 * bloom + (0.10 + 0.12 * uEnergia) * resp;
  vec3 D = normalize(A * cos(abre) + fora * sin(abre));
  vec3 S = cross(A, fora);

  float L = mix(18.0, 36.0, camada) * (0.75 + 0.5 * seed) * bloom
          * (1.0 + (0.12 + 0.18 * uEnergia) * resp);
  float W = L * 0.33;
  float cy = aTexCoord.y;
  float perfil = pow(max(sin(3.14159265 * pow(cy, 0.75)), 0.0), 0.8);

  vec3 p = aPosition
         + D * (cy * L)
         + S * (aTexCoord.x * W * perfil)
         + fora * (cy * cy * L * 0.30);
  p += vento(aPosition);

  vUv = aTexCoord;
  vSeed = seed;
  vCamada = camada;
  vBloom = bloom;
  vH = clamp(-aPosition.y / uAltura, 0.0, 1.2);
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(p, 1.0);
}
`;

const FRAG_PETALA = `
precision highp float;
uniform float uHue;
uniform float uContraste;
uniform float uLuz;
uniform float uBrilho;
${GLSL_UNIFORMES}
${GLSL_COR}
varying vec2 vUv;
varying float vSeed;
varying float vCamada;
varying float vBloom;
varying float vBorda;
varying float vH;

void main() {
  float borda = 1.0 - vUv.x * vUv.x;
  float base = 1.0 - vUv.y;
  float h = fract(uHue + uContraste + vH * 0.22 + 0.08 * vCamada + vUv.y * 0.12 + vSeed * 0.1);
  vec3 cor = hsv2rgb(vec3(h, mix(0.30, 0.85, vUv.y), 1.0));
  float I = (0.05 + 0.30 * borda * (0.4 + 0.6 * base)) * vBloom * uBrilho * uLuz;
  I *= 1.0 + 1.6 * vBorda;   // a pétala acende antes de virar pólen
  gl_FragColor = vec4(cor * I, 1.0);
}
`;

// ── Pólen: partículas 100% na GPU ───────────────────────────
// Sem estado: cada partícula guarda onde nasce na planta e quando é liberada.
// O vertex shader recalcula a trajetória desde o nascimento, integrando um
// campo de ruído curl em 10 passos, e desenha um sprite voltado para a câmera.
//   posição = origem na planta · uv = canto do triângulo
//   cor = (semente1, semente2, instante de liberação, semente3)
const VERT_POLEN = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aTexCoord;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform float uTD;
uniform float uK;
uniform float uFade;
${GLSL_UNIFORMES}
${GLSL_VENTO}

float nz(vec3 p) {
  return sin(p.x + sin(p.y * 1.3 + sin(p.z * 1.1))) * 0.6
       + sin(p.y * 1.9 + sin(p.z * 0.7 + p.x * 0.8)) * 0.4;
}
vec3 pot(vec3 p, float t) {
  return vec3(nz(p + vec3(0.0, t, 5.2)),
              nz(p + vec3(7.3, 0.0, t)),
              nz(p + vec3(t, 3.1, 0.0)));
}
// rotacional do potencial: campo sem divergência (fluxo de fumaça)
vec3 curl(vec3 p, float t) {
  const float e = 0.12;
  vec3 dx = pot(p + vec3(e, 0.0, 0.0), t) - pot(p - vec3(e, 0.0, 0.0), t);
  vec3 dy = pot(p + vec3(0.0, e, 0.0), t) - pot(p - vec3(0.0, e, 0.0), t);
  vec3 dz = pot(p + vec3(0.0, 0.0, e), t) - pot(p - vec3(0.0, 0.0, e), t);
  return vec3(dy.z - dz.y, dz.x - dx.z, dx.y - dy.x) / (2.0 * e);
}

varying vec2 vUv;
varying float vA;
varying float vS;

void main() {
  float s1 = aVertexColor.r;
  float s2 = aVertexColor.g;
  float td = aVertexColor.b;
  float s3 = aVertexColor.a;

  float age = uTD - td * uK;          // segundos desde que foi liberada
  float vida = mix(4.0, 8.0, s2);
  vUv = aTexCoord;
  vS = s1;
  vA = 0.0;
  if (age < 0.0 || age > vida) {      // ainda presa à planta, ou já apagada
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float tRel = uTime - age;
  vec3 p = aPosition + ventoT(aPosition, tRel);   // parte de onde a planta estava balançando
  float dt = age / 10.0;
  float v0 = 14.0 + 22.0 * s1;
  float subida = 8.0 + 10.0 * s3;
  for (int i = 0; i < 10; i++) {
    float tt = tRel + float(i) * dt;
    float prog = (float(i) * dt) / vida;              // 0..1 ao longo da vida do grão
    float puxa = smoothstep(0.55, 1.0, prog);         // na reta final, a semente chama o grão de volta
    vec3 f = curl(p * 0.0065, tt * 0.10);
    p += (f * v0 + vec3(0.0, -subida * (1.0 - puxa), 0.0)) * dt;
    p = mix(p, vec3(0.0), 1.0 - exp(-puxa * 1.8 * dt)); // atração estável em direção ao pé da planta
  }

  float entra = smoothstep(0.0, 0.4, age);
  float sai = 1.0 - smoothstep(vida - 1.5, vida, age);
  float pisca = 0.65 + (0.25 + 0.20 * uEnergia) * sin(uTime * (3.0 + 4.0 * s1) + s3 * 40.0);
  vA = entra * sai * pisca * uFade;

  float tam = (1.1 + 2.2 * s1) * (0.55 + 0.45 * entra) * (1.0 + 0.35 * uEnergia);
  vec4 vp = uModelViewMatrix * vec4(p, 1.0);
  vp.xy += aTexCoord * tam;
  gl_Position = uProjectionMatrix * vp;
}
`;

const FRAG_POLEN = `
precision highp float;
uniform float uHue;
uniform float uContraste;
uniform float uLuz;
uniform float uBrilho;
${GLSL_COR}
varying vec2 vUv;
varying float vA;
varying float vS;

void main() {
  float d = length(vUv);
  if (d > 1.0 || vA <= 0.0) discard;
  float a = pow(1.0 - d, 2.0);
  float h = fract(uHue + uContraste + 0.18 + vS * 0.14);
  vec3 cor = mix(hsv2rgb(vec3(h, 0.6, 1.0)), vec3(1.0), 0.4);
  gl_FragColor = vec4(cor * a * vA * 1.3 * uBrilho * uLuz, 1.0);
}
`;

// ── Pós-processamento: passes em tela cheia ─────────────────
// Os passes ignoram câmera e matrizes: escrevem direto em coordenadas de tela.
const VERT_TELA = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aTexCoord;
uniform float uFlip;
varying vec2 vUv;
void main() {
  vUv = aTexCoord;
  gl_Position = vec4(aPosition.x * 2.0, aPosition.y * 2.0 * uFlip, 0.0, 1.0);
}
`;

// Extrai o que brilha (opcional) e desfoca em uma direção (gaussiana de 9 pontos)
const FRAG_BLUR = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uPasso;
uniform float uLimiar;
uniform float uExtrai;
varying vec2 vUv;

vec3 amostra(vec2 uv) {
  vec3 c = texture2D(uTex, uv).rgb;
  if (uExtrai > 0.5) {
    float l = max(c.r, max(c.g, c.b));
    c *= max(l - uLimiar, 0.0) / max(l, 0.0001);
  }
  return c;
}

void main() {
  vec3 s = amostra(vUv) * 0.227027;
  s += (amostra(vUv + uPasso)       + amostra(vUv - uPasso))       * 0.1945946;
  s += (amostra(vUv + uPasso * 2.0) + amostra(vUv - uPasso * 2.0)) * 0.1216216;
  s += (amostra(vUv + uPasso * 3.0) + amostra(vUv - uPasso * 3.0)) * 0.054054;
  s += (amostra(vUv + uPasso * 4.0) + amostra(vUv - uPasso * 4.0)) * 0.016216;
  gl_FragColor = vec4(s, 1.0);
}
`;

// Composição final: cena + bloom, com aberração cromática, grão e vinheta
const FRAG_FINAL = `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uTime;
uniform float uBloomInt;
uniform float uAberracao;
uniform float uGrao;
uniform float uVinheta;
uniform vec2 uResolucao;
varying vec2 vUv;

void main() {
  vec2 c = vUv - 0.5;
  float r2 = dot(c, c);
  vec2 off = c * uAberracao * (0.4 + r2 * 4.0);   // mais forte nas bordas

  vec3 cena = vec3(texture2D(uScene, vUv + off).r,
                   texture2D(uScene, vUv).g,
                   texture2D(uScene, vUv - off).b);
  vec3 bl = vec3(texture2D(uBloom, vUv + off * 0.5).r,
                 texture2D(uBloom, vUv).g,
                 texture2D(uBloom, vUv - off * 0.5).b);

  vec3 col = cena + bl * uBloomInt;
  col = col / (1.0 + 0.35 * col);                 // comprime os realces

  float g = fract(sin(dot(vUv * uResolucao + uTime * 60.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += g * uGrao;

  col *= 1.0 - uVinheta * smoothstep(0.35, 0.95, length(c) * 1.4);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

// ── Vaga-lumes e estrelas ───────────────────────────────────
const N_MOTES = 320;
const N_ESTRELAS = 280;
const BANDAS = 5;
const HUES_MOTES = [-30, 10, 50];
const TAMS_MOTES = [1.8, 3.2];
const motes = [];
const lotesMotes = Array.from({ length: BANDAS * 6 }, () => []);
const motePos = new Float32Array(N_MOTES * 3);
const gruposEstrelas = [];
let faseOndas = 0;

// ── Painel de comandos ──────────────────────────────────────
let hudEl, hudStatus;
let hudVisivel = true;
let ultimoHud = 0;

function setup() {
  pixelDensity(Math.min(window.devicePixelRatio || 1, P.densidadeMax));
  createCanvas(windowWidth, windowHeight, WEBGL);
  colorMode(HSB, 360, 100, 100, 100);

  shTubo = createShader(VERT_TUBO, FRAG_TUBO);
  shPetala = createShader(VERT_PETALA, FRAG_PETALA);
  shPolen = createShader(VERT_POLEN, FRAG_POLEN);

  // pós-processamento (precisa de createFramebuffer, p5 1.7+)
  posOk = typeof createFramebuffer === 'function';
  if (posOk) {
    shBlur = createShader(VERT_TELA, FRAG_BLUR);
    shFinal = createShader(VERT_TELA, FRAG_FINAL);
    fbScene = createFramebuffer({ antialias: true });
    const meio = { width: Math.floor(width / 2), height: Math.floor(height / 2), density: 1, depth: false, antialias: false };
    fbB = createFramebuffer(meio);
    fbC = createFramebuffer(meio);
  }

  for (let i = 0; i < N_MOTES; i++) {
    motes.push({
      a: random(TWO_PI), r: random(40, P.alcanceMotes), y: random(1),
      v: random(0.05, 0.25), vy: random(0.015, 0.05), s: random(1),
      hc: floor(random(3)), sc: floor(random(2))
    });
  }

  const tmp = [[], [], [], []];
  for (let i = 0; i < N_ESTRELAS; i++) {
    const phi = random(TWO_PI);
    const theta = acos(random(-1, 1));
    const R = random(1000, 1900);
    tmp[i % 4].push(R * sin(theta) * cos(phi), R * cos(theta), R * sin(theta) * sin(phi));
  }
  for (const g of tmp) gruposEstrelas.push(new Float32Array(g));

  criarHud();
  gerar();
}

// ── Geração (roda ao mudar iteração, ângulo ou semente, e a cada ciclo) ──
function gerar(reiniciar = true) {
  randomSeed(P.semente);
  let f = AXIOMA;
  for (let k = 0; k < P.iteracoes; k++) {
    let nova = '';
    for (const c of f) {
      const r = REGRAS[c];
      if (r === undefined) nova += c;
      else if (Array.isArray(r)) nova += r[floor(random(r.length))];
      else nova += r;
    }
    f = nova;
  }
  frase = f;

  const L = frase.length;
  profChar = new Uint8Array(L);
  jitChar = new Float32Array(L);
  let prof = 0;
  let nF = 0;
  for (let j = 0; j < L; j++) {
    const c = frase[j];
    if (c === '[') prof++;
    else if (c === ']') prof--;
    profChar[j] = prof;
    jitChar[j] = (ruido(j) - 0.5) * 2;
    if (c === 'F') nF++;
  }
  totalF = nF;

  // Uma ponta é um segmento SEM descendentes: o colchete que o contém fecha
  // antes de aparecer outro F.
  segDepth = new Uint8Array(nF);
  segPonta = new Uint8Array(nF);
  let i = 0;
  for (let j = 0; j < L; j++) {
    if (frase[j] !== 'F') continue;
    const d = profChar[j];
    let nivel = d;
    let ponta = 1;
    for (let q = j + 1; q < L; q++) {
      const c = frase[q];
      if (c === '[') nivel++;
      else if (c === ']') { nivel--; if (nivel < d) break; }
      else if (c === 'F') { ponta = 0; break; }
    }
    segDepth[i] = d;
    segPonta[i] = ponta;
    i++;
  }

  comprimentoSeg = P.altura / pow(2, P.iteracoes);
  calcularPose();
  construirMalhas();
  if (reiniciar) inicio = millis();
  atualizarStatus();
}

// ── Rotações no referencial local da tartaruga ──────────────
function rotZ(s, th) {
  const c = Math.cos(th), sn = Math.sin(th);
  for (let k = 0; k < 3; k++) {
    const u = s[3 + k], v = s[6 + k];
    s[3 + k] = c * u + sn * v;
    s[6 + k] = -sn * u + c * v;
  }
}
function rotX(s, th) {
  const c = Math.cos(th), sn = Math.sin(th);
  for (let k = 0; k < 3; k++) {
    const v = s[6 + k], w = s[9 + k];
    s[6 + k] = c * v + sn * w;
    s[9 + k] = -sn * v + c * w;
  }
}
function rotY(s, th) {
  const c = Math.cos(th), sn = Math.sin(th);
  for (let k = 0; k < 3; k++) {
    const u = s[3 + k], w = s[9 + k];
    s[3 + k] = c * u - sn * w;
    s[9 + k] = sn * u + c * w;
  }
}

// Percorre a frase UMA vez e guarda a pose final de cada segmento
function calcularPose() {
  posSeg = new Float32Array(totalF * 6);
  frame = new Float32Array(totalF * 9);
  const ang = radians(P.angulo);
  const jit = radians(P.variacao);
  const s = estado;
  s.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]);

  let sp = 0;
  let i = 0;
  for (let j = 0; j < frase.length; j++) {
    const c = frase[j];
    switch (c) {
      case 'F': {
        const o6 = i * 6, o9 = i * 9;
        posSeg[o6] = s[0]; posSeg[o6 + 1] = s[1]; posSeg[o6 + 2] = s[2];
        frame[o9] = s[3];      frame[o9 + 1] = s[4];  frame[o9 + 2] = s[5];
        frame[o9 + 3] = s[9];  frame[o9 + 4] = s[10]; frame[o9 + 5] = s[11];
        frame[o9 + 6] = -s[6]; frame[o9 + 7] = -s[7]; frame[o9 + 8] = -s[8];
        s[0] -= s[6] * comprimentoSeg;
        s[1] -= s[7] * comprimentoSeg;
        s[2] -= s[8] * comprimentoSeg;
        posSeg[o6 + 3] = s[0]; posSeg[o6 + 4] = s[1]; posSeg[o6 + 5] = s[2];
        i++;
        break;
      }
      case '+': rotZ(s, ang + jitChar[j] * jit); break;
      case '-': rotZ(s, -ang + jitChar[j] * jit); break;
      case '&': rotX(s, ang + jitChar[j] * jit); break;
      case '^': rotX(s, -ang + jitChar[j] * jit); break;
      case '>': rotY(s, ROLAGEM_RAD); break;
      case '<': rotY(s, -ROLAGEM_RAD); break;
      case '[': {
        const b = sp * 12;
        for (let k = 0; k < 12; k++) pilha[b + k] = s[k];
        sp++;
        break;
      }
      case ']': {
        sp--;
        const b = sp * 12;
        for (let k = 0; k < 12; k++) s[k] = pilha[b + k];
        break;
      }
    }
  }
}

function raioTubo(d) {
  return Math.max(0.55, P.espessura * Math.pow(0.6, d));
}

// Mesma fórmula de ns()/tdOf() do GLSL: quando cada ponto da planta se dissolve
function tdJS(x, y, z) {
  const h = constrain(-y / P.altura, 0, 1);
  const ns = 0.5 + 0.5 * Math.sin(x * 0.045 + 1.7) * Math.sin(y * 0.037 + 0.3) * Math.sin(z * 0.05 + 2.1);
  return constrain((1 - h) * 0.7 + 0.3 * ns, 0, 1);
}

// Constrói as três malhas estáticas: tubos, pétalas e pólen
function construirMalhas() {
  liberar(tubos);
  liberar(petalas);
  liberar(polen);

  // Tubos: um prisma de LADOS faces por segmento, levemente afunilado
  tubos = new p5.Geometry(1, 1, function () {
    for (let i = 0; i < totalF; i++) {
      const o6 = i * 6, o9 = i * 9;
      const d = segDepth[i];
      const r0 = raioTubo(d);
      const r1 = r0 * 0.9;
      const hash = ruido(i * 3.7);
      const base = this.vertices.length;

      for (let anel = 0; anel < 2; anel++) {
        const cx = posSeg[o6 + 3 * anel];
        const cy = posSeg[o6 + 3 * anel + 1];
        const cz = posSeg[o6 + 3 * anel + 2];
        const r = anel ? r1 : r0;
        for (let k = 0; k < LADOS; k++) {
          const a = (k / LADOS) * TWO_PI;
          const ca = Math.cos(a), sa = Math.sin(a);
          const dx = frame[o9] * ca + frame[o9 + 3] * sa;
          const dy = frame[o9 + 1] * ca + frame[o9 + 4] * sa;
          const dz = frame[o9 + 2] * ca + frame[o9 + 5] * sa;
          this.vertices.push(createVector(cx + dx * r, cy + dy * r, cz + dz * r));
          this.vertexNormals.push(createVector(dx, dy, dz));
          this.uvs.push(i, anel);
          this.vertexColors.push(d / 8, hash, k / LADOS, 1);
        }
      }
      for (let k = 0; k < LADOS; k++) {
        const k1 = (k + 1) % LADOS;
        this.faces.push([base + k, base + k1, base + LADOS + k]);
        this.faces.push([base + k1, base + LADOS + k1, base + LADOS + k]);
      }
    }
  });
  tubos.gid = 'jdl3-tubos-' + (++contadorGeom);

  // Pétalas: faixa de LINHAS_PETALA x 2 vértices ancorada em cada ponta
  randomSeed(P.semente + 1);
  let contagem = 0;
  petalas = new p5.Geometry(1, 1, function () {
    for (let s = 0; s < totalF; s++) {
      if (!segPonta[s]) continue;
      const tx = posSeg[s * 6 + 3], ty = posSeg[s * 6 + 4], tz = posSeg[s * 6 + 5];
      const ax = frame[s * 9 + 6], ay = frame[s * 9 + 7], az = frame[s * 9 + 8];

      for (let k = 0; k < P.petalas; k++) {
        const fase = (k + random(-0.25, 0.25)) / P.petalas;
        const semente = random();
        const camada = k % 2;
        const base = this.vertices.length;
        contagem++;

        for (let r = 0; r < LINHAS_PETALA; r++) {
          const cy = r / (LINHAS_PETALA - 1);
          for (let lado = -1; lado <= 1; lado += 2) {
            this.vertices.push(createVector(tx, ty, tz));
            this.vertexNormals.push(createVector(ax, ay, az));
            this.uvs.push(lado, cy);
            this.vertexColors.push(fase, semente, camada, s / totalF);
          }
        }
        for (let r = 0; r < LINHAS_PETALA - 1; r++) {
          const a = base + r * 2;
          this.faces.push([a, a + 1, a + 2]);
          this.faces.push([a + 1, a + 3, a + 2]);
        }
      }
    }
  });
  petalas.gid = 'jdl3-petalas-' + (++contadorGeom);
  petalasTotal = contagem;

  // Pólen: um triângulo (sprite) por partícula, nascendo na planta.
  // ~55% vem da região das pétalas, o resto dos tubos.
  randomSeed(P.semente + 2);
  const pontas = [];
  for (let s = 0; s < totalF; s++) if (segPonta[s]) pontas.push(s);
  const CANTOS = [[0, 2], [-1.7320508, -1], [1.7320508, -1]]; // triângulo que envolve um círculo de raio 1

  polen = new p5.Geometry(1, 1, function () {
    for (let q = 0; q < P.polen; q++) {
      let hx, hy, hz, td;
      if (pontas.length > 0 && random() < 0.55) {
        const s = pontas[floor(random(pontas.length))];
        const tx = posSeg[s * 6 + 3], ty = posSeg[s * 6 + 4], tz = posSeg[s * 6 + 5];
        let dx = frame[s * 9 + 6] * 0.7 + random(-0.8, 0.8);
        let dy = frame[s * 9 + 7] * 0.7 + random(-0.8, 0.8);
        let dz = frame[s * 9 + 8] * 0.7 + random(-0.8, 0.8);
        const m = Math.hypot(dx, dy, dz) || 1;
        const dist = random(4, 34);
        hx = tx + dx / m * dist; hy = ty + dy / m * dist; hz = tz + dz / m * dist;
        td = tdJS(tx, ty, tz);           // solta junto com a pétala
      } else {
        const s = floor(random(totalF));
        const t = random();
        const o = s * 6;
        const r = raioTubo(segDepth[s]);
        hx = posSeg[o] + (posSeg[o + 3] - posSeg[o]) * t + random(-r, r);
        hy = posSeg[o + 1] + (posSeg[o + 4] - posSeg[o + 1]) * t + random(-r, r);
        hz = posSeg[o + 2] + (posSeg[o + 5] - posSeg[o + 2]) * t + random(-r, r);
        td = tdJS(hx, hy, hz);
      }
      const s1 = random(), s2 = random(), s3 = random();
      const base = this.vertices.length;
      for (let v = 0; v < 3; v++) {
        this.vertices.push(createVector(hx, hy, hz));
        this.uvs.push(CANTOS[v][0], CANTOS[v][1]);
        this.vertexColors.push(s1, s2, td, s3);
      }
      this.faces.push([base, base + 1, base + 2]);
    }
  });
  polen.gid = 'jdl3-polen-' + (++contadorGeom);
}

function liberar(g) {
  if (g && typeof freeGeometry === 'function') freeGeometry(g);
}

// Passagem orgânica de uma planta para a próxima: o ciclo novo começa exatamente
// onde o anterior acabou, e o pólen que ainda está no ar não é cortado.
function proximoCiclo(total, agora) {
  const novoInicio = inicio + total * 1000;      // emenda exata: nenhum tempo se perde
  liberar(polenVelho);
  polenVelho = polen;                            // o pólen da planta que acabou segue vivo
  inicioVelho = inicio;
  polen = null;                                  // (para o gerar() não liberar a malha)
  if (P.novaPlantaACadaCiclo) P.semente = Math.floor(Math.random() * 1e6);
  gerar(false);
  inicio = (agora - novoInicio) > total * 1000 ? agora : novoInicio; // aba parada: recomeça de agora
}

// A semente de luz no pé da planta: acende conforme a planta se dissolve (o pólen é
// puxado de volta para ela) e se apaga enquanto a nova planta cresce a partir dela.
function desenharSemente() {
  const tFim = P.duracao + P.duracaoFlor;
  const sobe = smooth01(0.25, 1.0, constrain((tCiclo - tFim) / P.duracaoDissolucao, 0, 1));
  const some = 1 - smooth01(0, 6, tCiclo);
  const brilho = Math.max(sobe, some);          // contínuo na virada do ciclo (1 → 1)
  if (brilho < 0.01) return;

  const pulso = 1 + 0.18 * Math.sin(millis() * 0.004) + 0.2 * energia;
  const b = brilho * pulso;
  // cor do pólen até o broto; ao crescer, vai assumindo a cor do caule
  const mixCor = tCiclo < tFim ? smooth01(0, 6, tCiclo) : 0;
  const h = misturarMatiz((corBase + MATIZ_POLEN) % 360, corBase, mixCor);

  push();
  const camadas = [[8, 10, 95], [22, 40, 45], [50, 65, 18], [100, 75, 7]]; // [diâmetro, saturação, opacidade]
  for (const [d, s, a] of camadas) {
    strokeWeight(d * (0.6 + 0.4 * b));
    stroke(h, s, 100, a * b);
    point(0, 0, 0);
  }
  pop();
}

// ── Quadro ──────────────────────────────────────────────────
function draw() {
  const agora = millis();
  corBase = (P.corInicial + agora * P.velocidadeCor) % 360;

  // linha do tempo do ciclo: nascer → florescer → dissolver → germinar (semente de luz)
  const total = P.duracao + P.duracaoFlor + P.duracaoDissolucao + P.duracaoGerminacao;
  let t = (agora - inicio) / 1000;
  if (t >= total) {                       // a semente brota: a próxima planta começa AGORA
    proximoCiclo(total, agora);
    t = (agora - inicio) / 1000;
  }
  tCiclo = t;
  const tFim = P.duracao + P.duracaoFlor;
  const tDiss = t - tFim;                 // negativo antes da dissolução
  const p = constrain(t / P.duracao, 0, 1);
  const suave = p * p * (3 - 2 * p);

  faseTexto = t < P.duracao ? 'nascendo'
            : t < tFim ? 'florescendo'
            : tDiss < P.duracaoDissolucao ? 'dissolvendo'
            : 'germinando';

  atualizarEnergia();

  UNI.n = (totalF + 30) * suave;          // +30: tempo para as últimas pontas florescerem
  UNI.dis = constrain(tDiss / P.duracaoDissolucao, 0, 1) * 1.08;
  UNI.tDiss = tDiss;
  UNI.k = P.duracaoDissolucao / 1.08;     // segundos por unidade de "vez de dissolver"
  UNI.energia = energia;
  UNI.fade = 1;                           // o pólen some sozinho, ao fim da própria vida

  // o pólen da planta anterior segue vivo até apagar; depois liberamos a malha
  if (polenVelho && (agora - inicioVelho) / 1000 - tFim > P.duracaoDissolucao + 9) {
    liberar(polenVelho);
    polenVelho = null;
  }

  faseOndas += (deltaTime / 1000) * 0.12 * (1 + 1.5 * energia);

  if (posOk && P.posProcessamento) {
    fbScene.begin();
    desenharCena(suave);
    fbScene.end();
    posProcessar(agora);
  } else {
    desenharCena(suave);
  }

  if (hudVisivel && agora - ultimoHud > 300) {
    ultimoHud = agora;
    atualizarStatus();
  }
}

// Tudo o que aparece na cena (vai para o framebuffer quando há pós-processamento)
function desenharCena(suave) {
  const agora = millis();
  background((corBase + 75) % 360, 55, 5);

  // Brilho aditivo: sem teste de profundidade, as luzes se somam
  const gl = drawingContext;
  gl.disable(gl.DEPTH_TEST);
  blendMode(ADD);

  translate(0, 0, zoom);
  rotateX(-0.25 + pitch);                 // vemos o lago levemente de cima
  rotateY(yaw);
  desenharEstrelas();
  translate(0, P.altura * 0.4, 0);

  push();
  rotateY(agora * P.rotacao);
  desenharOndas();
  desenharFloracao(1);
  desenharPolen(1);
  if (P.espelho > 0) {                    // reflexo no lago
    push();
    scale(1, -1, 1);
    desenharFloracao(P.espelho);
    desenharPolen(P.espelho);
    pop();
  }
  resetShader();
  desenharSemente();
  // os vaga-lumes surgem só na abertura do sketch e depois ficam: não dependem do ciclo,
  // então não reiniciam quando uma nova planta nasce
  desenharMotes(Math.min(1, millis() / 1000 / P.duracao));
  pop();
}

function desenharFloracao(luz) {
  push();
  noStroke();
  fill(255);
  usarShader(shTubo, luz);
  model(tubos);
  usarShader(shPetala, luz);
  model(petalas);
  pop();
}

function desenharPolen(luz) {
  const tFim = P.duracao + P.duracaoFlor;
  push();
  noStroke();
  fill(255);
  if (polen && UNI.tDiss >= 0) {          // nada a soltar antes da dissolução
    usarShader(shPolen, luz, UNI.tDiss);
    model(polen);
  }
  if (polenVelho) {                       // pólen da planta anterior, ainda no ar
    usarShader(shPolen, luz, (millis() - inicioVelho) / 1000 - tFim);
    model(polenVelho);
  }
  pop();
}

function usarShader(sh, luz, tD = UNI.tDiss) {
  shader(sh);
  sh.setUniform('uTime', millis() / 1000);
  sh.setUniform('uAltura', P.altura);
  sh.setUniform('uVento', P.vento * (0.7 + 1.2 * UNI.energia));
  sh.setUniform('uN', UNI.n);
  sh.setUniform('uTotal', totalF);
  sh.setUniform('uDissolve', UNI.dis);
  sh.setUniform('uEnergia', UNI.energia);
  sh.setUniform('uTD', tD);
  sh.setUniform('uK', UNI.k);
  sh.setUniform('uFade', UNI.fade);
  sh.setUniform('uHue', corBase / 360);
  sh.setUniform('uContraste', P.contrastePetala);
  sh.setUniform('uLuz', luz);
  sh.setUniform('uBrilho', P.brilho * (0.9 + 0.4 * UNI.energia));
}

// ── Pós-processamento ───────────────────────────────────────
// Desenha um plano de tela cheia com o shader dado, em `destino` (ou no canvas se null)
function passe(destino, sh, uniformes, flip) {
  if (destino) destino.begin();
  noStroke();
  fill(255);
  shader(sh);
  sh.setUniform('uFlip', flip);
  for (const k in uniformes) sh.setUniform(k, uniformes[k]);
  plane(1, 1);
  if (destino) destino.end();
}

function posProcessar(agora) {
  const gl = drawingContext;
  gl.disable(gl.DEPTH_TEST);
  blendMode(BLEND);

  const w = fbScene.width, h = fbScene.height;

  // bloom: extrai o brilho e desfoca (horizontal → vertical, duas vezes)
  passe(fbB, shBlur, { uTex: fbScene, uPasso: [2 / w, 0], uLimiar: P.limiarBloom, uExtrai: 1 }, 1);
  passe(fbC, shBlur, { uTex: fbB, uPasso: [0, 2 / h], uLimiar: 0, uExtrai: 0 }, 1);
  passe(fbB, shBlur, { uTex: fbC, uPasso: [3 / w, 0], uLimiar: 0, uExtrai: 0 }, 1);
  passe(fbC, shBlur, { uTex: fbB, uPasso: [0, 3 / h], uLimiar: 0, uExtrai: 0 }, 1);

  // composição final no canvas
  passe(null, shFinal, {
    uScene: fbScene,
    uBloom: fbC,
    uTime: agora / 1000,
    uBloomInt: P.bloom * (0.8 + 0.8 * energia),
    uAberracao: P.aberracao * (0.5 + 1.5 * energia),
    uGrao: P.grao,
    uVinheta: P.vinheta,
    uResolucao: [width, height]
  }, P.inverterY ? 1 : -1);
}

// ── Energia: quanto mais o mouse se mexe, mais a cena "respira" ──
function atualizarEnergia() {
  const mov = dist(mouseX, mouseY, pmouseX, pmouseY);
  energiaMouse = Math.max(energiaMouse * 0.94, Math.min(1, mov / 40));

  const base = 0.15;
  const alvo = base + energiaMouse * (1 - base);
  energia = lerp(energia, alvo, 0.12);
}

// ── Elementos de ambiente ───────────────────────────────────
function misturarMatiz(a, b, t) {
  const diff = ((b - a + 540) % 360) - 180;
  return (a + diff * t + 360) % 360;
}

// Anéis de luz que se expandem do pé da planta: nascem na cor do caule
// e terminam na cor das pétalas
function desenharOndas() {
  push();
  rotateX(HALF_PI);
  noFill();
  strokeWeight(1.5);
  for (let k = 0; k < 5; k++) {
    const fase = (faseOndas + k / 5) % 1;
    const raio = Math.max(1, fase * 390);
    const hCaule = corBase;
    const hPetala = (corBase + MATIZ_PETALA + (k - 2) * 7 + 360) % 360;
    let mix = constrain((fase - P.ondaCaule) / (P.ondaPetala - P.ondaCaule), 0, 1);
    mix = mix * mix * (3 - 2 * mix);
    const h = misturarMatiz(hCaule, hPetala, mix);
    const nascer = 1 + 1.4 * Math.exp(-tCiclo * 0.7);   // pulso de luz quando a semente brota
    stroke(h, lerp(55, 58, mix), 100, (1 - fase) * (1 - fase) * 28 * (0.8 + 0.6 * energia) * nascer);
    ellipse(0, 0, raio * 2, raio * 2, 48); // p5 limita o contorno a 50 de detalhe
  }
  pop();
}

// Vaga-lumes que sobem em espiral, agrupados por brilho / cor / tamanho
function desenharMotes(p) {
  const n = Math.floor(N_MOTES * constrain(p * 1.5, 0, 1));
  if (n === 0) return;
  const t = millis() * 0.001;

  for (let k = 0; k < lotesMotes.length; k++) lotesMotes[k].length = 0;

  for (let i = 0; i < n; i++) {
    const m = motes[i];
    const sobe = (m.y + t * m.vy) % 1;
    const ang = m.a + t * m.v;
    const r = m.r * (1 - 0.2 * sobe) + 14 * Math.sin(t * 0.8 + m.s * 20);
    motePos[i * 3] = Math.cos(ang) * r;
    motePos[i * 3 + 1] = -sobe * P.altura * 1.15 + 8 * Math.sin(t + m.s * 9);
    motePos[i * 3 + 2] = Math.sin(ang) * r;

    const brilho = Math.sin(sobe * Math.PI) * (0.6 + 0.4 * Math.sin(t * 3 + m.s * 40));
    const banda = Math.min(BANDAS - 1, Math.floor(brilho * BANDAS));
    lotesMotes[banda * 6 + m.hc * 2 + m.sc].push(i);
  }

  for (let k = 0; k < lotesMotes.length; k++) {
    const lista = lotesMotes[k];
    if (lista.length === 0) continue;
    const banda = Math.floor(k / 6);
    const hc = Math.floor((k % 6) / 2);
    const sc = k % 2;
    strokeWeight(TAMS_MOTES[sc]);
    stroke((corBase + HUES_MOTES[hc] + 360) % 360, 45, 100, 75 * (banda + 0.5) / BANDAS);
    beginShape(POINTS);
    for (let q = 0; q < lista.length; q++) {
      const i = lista[q] * 3;
      vertex(motePos[i], motePos[i + 1], motePos[i + 2]);
    }
    endShape();
  }
}

// Céu de estrelas: 4 grupos piscando em fases diferentes
function desenharEstrelas() {
  const t = millis() * 0.001;
  strokeWeight(1.6);
  for (let g = 0; g < gruposEstrelas.length; g++) {
    const pts = gruposEstrelas[g];
    stroke((corBase + 40) % 360, 20, 100, 14 + 18 * Math.sin(t * 1.3 + g * 1.6));
    beginShape(POINTS);
    for (let i = 0; i < pts.length; i += 3) vertex(pts[i], pts[i + 1], pts[i + 2]);
    endShape();
  }
}

// Número pseudo-aleatório estável (0–1) a partir de um índice e da semente
function ruido(x) {
  const s = Math.sin((x + P.semente * 17) * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ── Painel de comandos na tela (HTML, não pesa na GPU) ──────
function criarHud() {
  hudEl = createDiv(`
    <div style="font-weight:600;letter-spacing:.12em;margin-bottom:8px">JARDIM DE LUZ · DISSOLUÇÃO</div>
    <div><b>Mouse</b>&nbsp; arrastar: girar · roda: zoom · mover: energia</div>
    <div><b>D</b>&nbsp; pular para a dissolução</div>
    <div><b>R</b>&nbsp; reiniciar o ciclo</div>
    <div><b>N</b>&nbsp; nova planta</div>
    <div><b>↑ ↓</b>&nbsp; mais / menos iterações</div>
    <div><b>← →</b>&nbsp; ângulo dos ramos</div>
    <div><b>B</b>&nbsp; liga / desliga o pós-processamento</div>
    <div><b>H</b>&nbsp; mostrar / ocultar este painel</div>
    <div id="hud-status" style="margin-top:8px;opacity:.65"></div>
  `);
  const e = hudEl.elt.style;
  e.position = 'fixed';
  e.left = '16px';
  e.bottom = '16px';
  e.padding = '10px 14px';
  e.font = '12px/1.6 ui-monospace, Menlo, Consolas, monospace';
  e.color = 'rgba(255,255,255,0.85)';
  e.background = 'rgba(0,0,0,0.38)';
  e.borderLeft = '3px solid hsl(165 80% 65%)';
  e.borderRadius = '6px';
  e.pointerEvents = 'none';
  e.userSelect = 'none';
  e.zIndex = '10';
  hudStatus = hudEl.elt.querySelector('#hud-status');
}

function atualizarStatus() {
  if (!hudStatus) return;
  const pos = (posOk && P.posProcessamento) ? 'bloom' : (posOk ? 'sem bloom' : 'sem framebuffer');
  hudStatus.textContent =
    `${faseTexto} · energia ${energia.toFixed(2)}\n` +
    `iter ${P.iteracoes} · ângulo ${P.angulo}° · ${petalasTotal} pétalas · ${P.polen} grãos · ${pos} · ${round(frameRate())} fps`;
  hudStatus.style.whiteSpace = 'pre-line';
  hudEl.elt.style.borderLeftColor = `hsl(${floor(corBase)} 80% 65%)`;
}

// ── Entrada ─────────────────────────────────────────────────
function keyPressed() {
  let tratada = true;
  if (key === 'r' || key === 'R') inicio = millis();
  else if (key === 'n' || key === 'N') { P.semente = Math.floor(Math.random() * 1e6); gerar(); }
  else if (key === 'd' || key === 'D') inicio = millis() - (P.duracao + P.duracaoFlor) * 1000;
  else if (key === 'b' || key === 'B') { if (posOk) P.posProcessamento = !P.posProcessamento; }
  else if (key === 'h' || key === 'H') {
    hudVisivel = !hudVisivel;
    hudEl.elt.style.display = hudVisivel ? 'block' : 'none';
  }
  else if (keyCode === UP_ARROW)    { P.iteracoes = min(5, P.iteracoes + 1); gerar(); }
  else if (keyCode === DOWN_ARROW)  { P.iteracoes = max(1, P.iteracoes - 1); gerar(); }
  else if (keyCode === RIGHT_ARROW) { P.angulo = min(80, P.angulo + 3); gerar(false); }
  else if (keyCode === LEFT_ARROW)  { P.angulo = max(5, P.angulo - 3); gerar(false); }
  else tratada = false;

  if (tratada) {
    atualizarStatus();
    return false; // evita que as setas rolem a página
  }
}

function mouseDragged() {
  yaw += (mouseX - pmouseX) * 0.006;
  pitch = constrain(pitch + (mouseY - pmouseY) * 0.004, -0.9, 0.7);
  return false;
}

function mouseWheel(event) {
  zoom = constrain(zoom - event.delta * 0.4, -600, 700);
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (posOk) {
    fbB.resize(Math.floor(width / 2), Math.floor(height / 2));
    fbC.resize(Math.floor(width / 2), Math.floor(height / 2));
  }
}