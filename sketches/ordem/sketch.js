// ============================================================================
// PLANETA TERRA ENTRÓPICO <-> FERROFLUIDO MAGNÉTICO (WebGL2 + Transform Feedback)
// ============================================================================

// ----------------------------------------------------------------------------
// 1. CONFIGURAÇÕES GERAIS E CUSTOMIZAÇÃO
// ----------------------------------------------------------------------------
// Ajuste conforme sua GPU (1.2M usa ~91 MB de VRAM; 3M+ funciona em GPUs dedicadas)
const NUM_PARTICULAS = 1200000;
const TAMANHO_PONTO  = 1.25;

// --- Geometria do Planeta (Estado de Ordem - INTACTO) ---
const RAIO_PLANETA        = 240;    // raio base do nível do mar
const ALTURA_RELEVO       = 22;     // deslocamento radial máximo das montanhas
const RAIO_NUVENS         = 255;    // raio médio da camada de nuvens
const RAIO_ATMOSFERA_MIN  = 256;    // início do halo atmosférico
const RAIO_ATMOSFERA_MAX  = 292;    // borda externa do halo atmosférico
const WATER_LEVEL         = 0.04;   // limiar de elevação [-1..1] entre oceano e continente
const INCLINACAO_EIXO_DEG = 23.4;   // inclinação axial da Terra (graus)
const VELOCIDADE_ROTACAO  = 0.14;   // rad/s de rotação contínua do planeta

// --- Frações das camadas (a soma deve ser <= 1.0; o restante vai para atmosfera) ---
const FRAC_SUPERFICIE = 0.62;       // oceanos + continentes (Fibonacci Sphere)
const FRAC_VEGETACAO  = 0.14;       // densidade extra de florestas em altitudes médias
const FRAC_NUVENS     = 0.15;       // aglomerados difusos de nuvens 3D
// Atmosfera = restante (~9%)

// --- Ruído Vivo / Instabilidade no Estado de Ordem (GPU - INTACTO) ---
const FRAC_PARTICULAS_INSTAVEIS = 0.22; // 22% das partículas apresentam tremor/cintilação
const AMPLITUDE_TREMOR_ORDEM    = 1.35; // micro-oscilação posicional contida
const INTENSIDADE_CINTILACAO    = 0.28; // intensidade da instabilidade de brilho/matiz

// --- Física do Ferrofluido Magnético (Lenta, pesada e viscosa) ---
const VELOCIDADE_TEMPO_CURL      = 0.16; // avanço lento do campo Curl Noise
const FORCA_CURL_NOISE           = 0.72; // força rotacional contida p/ correntes viscosas
const VELOCIDADE_MAX_FERROFLUIDO = 1.45; // teto de velocidade das partículas no fluido
const FORCA_RESTAURACAO          = 0.022;// mola radial mantendo o confinamento esférico
const AMPLITUDE_PICOS_MAG        = 38.0; // altura das cristas e vales magnéticos

// ============================================================================
// PALETA E ILUMINAÇÃO DE ESTÚDIO DO FERROFLUIDO (Fácil customização)
// ============================================================================
// Base quase preta (óleo/obsidiana), núcleo interno luminoso e reflexos frios
// metálicos nas cristas + contorno Fresnel recortando a silhueta no fundo preto.
const COR_FERROFLUIDO_EXTERNA       = [6, 9, 15];      // superfície/cristas (quase preto oleoso)
const COR_FERROFLUIDO_INTERMEDIARIA = [20, 46, 86];    // vales e textura das linhas de campo
const COR_FERROFLUIDO_NUCLEO        = [120, 215, 255]; // brilho emanando do núcleo interno

// --- Controles de Iluminação Metálica e Contorno (enviados como uniforms) ---
const FERROFLUIDO_ESPECULAR = 1.85; // intensidade dos reflexos especulares Blinn-Phong (0.0 .. 4.0)
const FERROFLUIDO_RIM_LIGHT = 1.15; // força da luz de contorno Fresnel nas bordas (0.0 .. 3.0)
const FERROFLUIDO_SHININESS = 92.0; // nitidez/foco do brilho líquido (32 = largo, 140 = agulha)

const INTENSIDADE_BRILHO_NUCLEO = 2.35; // força emissiva HDR concentrada no núcleo
const CONTRASTE_SILHUETA_FERRO  = 3.0;  // decaimento radial do brilho (maior = núcleo mais fechado)
const EXPOSICAO_FERROFLUIDO     = 0.94; // exposição controlada sem estourar branco
const ALPHA_FERRO_EXTERNA       = 0.88; // opacidade alta nas partículas escuras p/ ocluir o núcleo

const rgbParaUniform = (c) => new Float32Array([c[0] / 255, c[1] / 255, c[2] / 255]);
const U_FERRO_EXTERNA       = rgbParaUniform(COR_FERROFLUIDO_EXTERNA);
const U_FERRO_INTERMEDIARIA = rgbParaUniform(COR_FERROFLUIDO_INTERMEDIARIA);
const U_FERRO_NUCLEO        = rgbParaUniform(COR_FERROFLUIDO_NUCLEO);

// --- Iluminação Espacial (Sol - INTACTO) ---
const SOL_ELEVACAO_GRAUS = 18;
const SOL_AZIMUTE_GRAUS  = 38;
const COR_SOL            = new Float32Array([2.65, 2.45, 2.15]);
const COR_AMBIENTE       = new Float32Array([0.05, 0.08, 0.14]);
const EXPOSICAO          = 1.25;
const ALPHA_NUVEM        = 0.24;
const ALPHA_ATMOSFERA    = 0.065;

const LUZ_DIR = (() => {
  const el = SOL_ELEVACAO_GRAUS * Math.PI / 180;
  const az = SOL_AZIMUTE_GRAUS  * Math.PI / 180;
  return new Float32Array([
    Math.cos(el) * Math.cos(az),
    -Math.sin(el),
    Math.cos(el) * Math.sin(az)
  ]);
})();

// --- IDs de Material (sincronizados com o GLSL) ---
const M_OCEANO     = 0;
const M_CONTINENTE = 1;
const M_VEGETACAO  = 2;
const M_NUVEM      = 3;
const M_ATMOSFERA  = 4;

const TWO_PI_      = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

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
let rotacaoPlaneta = 0;

let modoTransicao = 'auto';
let uTransition = 0.0;

const cam = { yaw: 0.45, pitch: 0.22, dist: 720, alvo: [0, 0, 0] };

let hudUltimo = 0;

// ----------------------------------------------------------------------------
// 3. SHADERS (GLSL ES 3.00)
// ----------------------------------------------------------------------------

// 3.1 SHADER DE SIMULAÇÃO (Transform Feedback: Ordem Esférica <-> Ferrofluido Viscoso)
const VS_SIM = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aVel;
layout(location = 2) in vec4 aAlvo;
layout(location = 3) in vec4 aMeta;

uniform float uDt;
uniform float uTransition;
uniform float uTempo;
uniform float uRaioPlaneta;
uniform float uAmpPicos;
uniform float uForcaCurl;
uniform float uForcaRadial;
uniform float uVelMaxFerro;

out vec3 vPos;
out vec3 vVel;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

// Curl Noise 3D analítico (divergência zero)
vec3 curlNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 w = fract(p);

  vec3 u  = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  vec3 du = 30.0 * w * w * (w * (w - 2.0) + 1.0);

  vec3 a = hash33(i + vec3(0.0, 0.0, 0.0));
  vec3 b = hash33(i + vec3(1.0, 0.0, 0.0));
  vec3 c = hash33(i + vec3(0.0, 1.0, 0.0));
  vec3 d = hash33(i + vec3(1.0, 1.0, 0.0));
  vec3 e = hash33(i + vec3(0.0, 0.0, 1.0));
  vec3 f = hash33(i + vec3(1.0, 0.0, 1.0));
  vec3 g = hash33(i + vec3(0.0, 1.0, 1.0));
  vec3 h = hash33(i + vec3(1.0, 1.0, 1.0));

  vec3 k1 = b - a;
  vec3 k2 = c - a;
  vec3 k3 = e - a;
  vec3 k4 = a - b - c + d;
  vec3 k5 = a - c - e + g;
  vec3 k6 = a - b - e + f;
  vec3 k7 = -a + b + c - d + e - f - g + h;

  vec3 gx = du.x * (k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z);
  vec3 gy = du.y * (k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x);
  vec3 gz = du.z * (k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y);

  return vec3(gy.z - gz.y, gz.x - gx.z, gx.y - gy.x) * 2.0;
}

// Ondas e cristas magnéticas (mesma fórmula usada no VS_DESENHO p/ gradiente da normal)
float picosMagneticos(vec3 dir, float t) {
  float w1 = sin(dir.x * 6.5 + t * 0.55) * cos(dir.y * 6.5 - t * 0.42) * sin(dir.z * 6.5 + t * 0.36);
  float w2 = sin(dir.x * 11.5 - dir.z * 9.5 + t * 0.72) * cos(dir.y * 10.5 + t * 0.58);
  float crista = clamp(0.5 + 0.5 * (w1 * 0.65 + w2 * 0.35), 0.0, 1.0);
  return pow(crista, 2.2) * 1.9 - 0.50;
}

void main() {
  vec3 p = aPos;
  vec3 v = aVel;

  float ordem    = 1.0 - uTransition;
  float entropia = uTransition;

  // 1. ESTADO DE ORDEM (Planeta Terra - INTACTO)
  if (ordem > 0.001) {
    v += (aAlvo.xyz - p) * (aAlvo.w * ordem) * uDt;
  }

  // 2. ESTADO DE ENTROPIA (Ferrofluido Viscoso com Núcleo + Linhas de Campo)
  if (entropia > 0.001) {
    float r = length(p);
    vec3 rHat = r > 1e-4 ? (p / r) : normalize(aAlvo.xyz + vec3(1e-4));

    float camadaSeed = hash11(float(gl_VertexID) * 0.317 + 0.53);
    float ehExterna  = smoothstep(0.22, 0.40, camadaSeed);

    vec3 q1 = p * 0.0056 + vec3(uTempo * 0.24, -uTempo * 0.16, uTempo * 0.19);
    vec3 q2 = p * 0.0132 - vec3(uTempo * 0.42,  uTempo * 0.29, -uTempo * 0.34);
    vec3 curl = 0.78 * curlNoise(q1) + 0.22 * curlNoise(q2);

    vec3 dipolo = cross(vec3(0.0, 1.0, 0.0), rHat) * (0.20 + 0.22 * sin(rHat.y * 3.5 + uTempo * 0.6));

    float escalaFluxo = mix(0.45, 1.0, ehExterna);
    v += (curl * uForcaCurl + dipolo) * (escalaFluxo * entropia) * uDt;

    float rNucleo  = uRaioPlaneta * mix(0.66, 0.79, camadaSeed / 0.32);
    float picos    = picosMagneticos(rHat, uTempo) * uAmpPicos;
    float rExterna = uRaioPlaneta * mix(0.86, 1.03, (camadaSeed - 0.28) / 0.72) + picos;
    float rAlvo    = mix(rNucleo, rExterna, ehExterna);

    float errR = rAlvo - r;
    float rigidezExtra = 1.0 + smoothstep(32.0, 95.0, abs(errR)) * 2.4;
    v += rHat * (errR * uForcaRadial * rigidezExtra * entropia) * uDt;

    float vRad = dot(v, rHat);
    v -= rHat * (vRad * 0.065 * entropia) * uDt;
  }

  float amortFerro = 0.84 + 0.06 * aMeta.a;
  float amort = mix(0.76, amortFerro, entropia);
  v *= pow(amort, uDt);

  if (entropia > 0.001) {
    float velMag = length(v);
    float velMax = mix(18.0, uVelMaxFerro, entropia);
    if (velMag > velMax) {
      v *= velMax / velMag;
    }
  }

  p += v * uDt;

  float rNovo = length(p);
  float rMax  = uRaioPlaneta * 1.55;
  float rMin  = uRaioPlaneta * 0.45;
  if (rNovo > rMax) {
    vec3 n = p / rNovo;
    p = n * rMax;
    v -= n * max(dot(v, n), 0.0) * 1.3;
  } else if (rNovo < rMin && rNovo > 1e-4) {
    vec3 n = p / rNovo;
    p = n * rMin;
    v -= n * min(dot(v, n), 0.0) * 1.3;
  }

  vPos = p;
  vVel = v;
  gl_Position = vec4(0.0);
}`;

const FS_SIM = `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(0.0); }`;

// 3.2 SHADER DE RENDERIZAÇÃO (Planeta Terra INTACTO + Ferrofluido Óleo/Metal de Estúdio)
const VS_DESENHO = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aVel;
layout(location = 3) in vec4 aMeta;
layout(location = 4) in vec4 aNormal;
layout(location = 5) in vec4 aMat;

uniform mat4  uVP;
uniform vec3  u_lightDir;
uniform vec3  u_lightColor;
uniform vec3  u_ambientColor;
uniform vec3  u_camPos;

uniform float uTamanho;
uniform float uDistRef;
uniform float uTransition;
uniform float uTempo;
uniform float uTempoCurl;              // tempo sincronizado com VS_SIM p/ gradiente das cristas
uniform float uRotPlaneta;
uniform float uInclinacaoEixo;
uniform float uRaioPlaneta;
uniform float uExposicao;
uniform float uExposicaoFerro;
uniform float uAlphaNuvem;
uniform float uAlphaAtmosfera;
uniform float uAlphaFerroExterna;

// Ruído Vivo no Estado de Ordem (INTACTO)
uniform float uFracInstavel;
uniform float uAmpTremor;

// Paleta e Iluminação de Estúdio do Ferrofluido (configurável no topo do sketch.js)
uniform vec3  uCorFerroExterna;
uniform vec3  uCorFerroIntermediaria;
uniform vec3  uCorFerroNucleo;
uniform float uIntensidadeNucleo;
uniform float uContrasteSilhueta;
uniform float uFerroEspecular;
uniform float uFerroRimLight;
uniform float uFerroShininess;

out vec4  vCor;
out float vInstavel;
out float vSeed;
out float vTransition;
out float vFatorNucleo;

const float PI = 3.14159265;
const int M_OCEANO = 0, M_CONTINENTE = 1, M_VEGETACAO = 2, M_NUVEM = 3, M_ATMOSFERA = 4;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

vec3 rotacionarPlaneta(vec3 v, float angY, float tiltZ) {
  float cy = cos(angY), sy = sin(angY);
  vec3 r1 = vec3(v.x * cy + v.z * sy, v.y, -v.x * sy + v.z * cy);
  float cz = cos(tiltZ), sz = sin(tiltZ);
  return vec3(r1.x * cz - r1.y * sz, r1.x * sz + r1.y * cz, r1.z);
}

vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Mesma função de cristas do VS_SIM para extrair a inclinação 3D exata dos picos
float picosMagneticos(vec3 dir, float t) {
  float w1 = sin(dir.x * 6.5 + t * 0.55) * cos(dir.y * 6.5 - t * 0.42) * sin(dir.z * 6.5 + t * 0.36);
  float w2 = sin(dir.x * 11.5 - dir.z * 9.5 + t * 0.72) * cos(dir.y * 10.5 + t * 0.58);
  float crista = clamp(0.5 + 0.5 * (w1 * 0.65 + w2 * 0.35), 0.0, 1.0);
  return pow(crista, 2.2) * 1.9 - 0.50;
}

// Pseudo-normal 3D do ferrofluido: radial + gradiente das cristas + curvatura do fluxo
vec3 calcularNormalFerrofluido(vec3 pos, vec3 vel, float tCurl) {
  vec3 rHat = normalize(pos + vec3(1e-4));

  // Base tangente ortonormal (T, B) na esfera
  vec3 refAxis = abs(rHat.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 T = normalize(cross(refAxis, rHat));
  vec3 B = cross(rHat, T);

  // Gradiente tangencial da superfície das cristas magnéticas
  const float eps = 0.025;
  float h0 = picosMagneticos(rHat, tCurl);
  float hT = picosMagneticos(normalize(rHat + T * eps), tCurl);
  float hB = picosMagneticos(normalize(rHat + B * eps), tCurl);
  vec3 gradCrista = (T * (hT - h0) + B * (hB - h0)) / eps;

  // Curvatura transversal das linhas de campo (faz cada filamento refletir luz como tubo líquido)
  vec3 vTan = vel - rHat * dot(vel, rHat);
  float vLen = length(vTan);
  vec3 normalFluxo = vec3(0.0);
  if (vLen > 0.02) {
    vec3 dirFluxo = vTan / vLen;
    vec3 ladoFluxo = cross(rHat, dirFluxo);
    float nervura = sin(dot(pos, ladoFluxo) * 0.22 + dot(pos, dirFluxo) * 0.06);
    normalFluxo = ladoFluxo * (nervura * 0.42) + dirFluxo * 0.22;
  }

  return normalize(rHat - gradCrista * 0.28 + normalFluxo);
}

void main() {
  int   mat   = int(aMat.x + 0.5);
  float ao    = mix(aMat.y / 255.0, 1.0, uTransition);
  float extra = aMat.z / 255.0;
  float ordem = 1.0 - uTransition;

  // --------------------------------------------------------------------------
  // 1. INSTABILIDADE / RUÍDO VIVO (Estado de Ordem - INTACTO)
  // --------------------------------------------------------------------------
  float idHash = hash11(float(gl_VertexID) * 0.1731 + 1.19);
  float instavel = step(1.0 - uFracInstavel, idHash);

  vec3 posLocal = aPos;
  if (instavel > 0.5 && ordem > 0.001) {
    float fase = idHash * 628.3185;
    float freq = 14.0 + fract(idHash * 47.3) * 18.0;
    vec3 tremor = vec3(
      sin(uTempo * freq + fase),
      cos(uTempo * (freq * 1.17) + fase * 1.63),
      sin(uTempo * (freq * 0.87) + fase * 2.41)
    );
    posLocal += tremor * (uAmpTremor * ordem);
  }

  float driftNuvem = (mat == M_NUVEM) ? (uTempo * 0.035 * ordem) : 0.0;
  float angRot = uRotPlaneta + driftNuvem;

  vec3 posMundo = rotacionarPlaneta(posLocal, angRot, uInclinacaoEixo);
  vec4 clip = uVP * vec4(posMundo, 1.0);
  gl_Position = clip;

  vec3 Nterra = aNormal.xyz;
  Nterra = dot(Nterra, Nterra) > 1e-4 ? normalize(Nterra) : normalize(posLocal + vec3(1e-4));
  Nterra = normalize(rotacionarPlaneta(Nterra, angRot, uInclinacaoEixo));

  vec3 L = u_lightDir;
  vec3 V = normalize(u_camPos - posMundo);
  vec3 H = normalize(L + V);

  float NdL = dot(Nterra, L);
  float NdV = max(dot(Nterra, V), 0.0);

  // --------------------------------------------------------------------------
  // 2. SHADING DO PLANETA TERRA (Estado de Ordem - INTACTO)
  // --------------------------------------------------------------------------
  vec3 albedoTerra = pow(aMeta.rgb, vec3(2.2));
  vec3 corTerra;
  float alphaTerra  = 1.0;
  float escalaTerra = 1.0;

  float luzDia = smoothstep(-0.18, 0.22, NdL);
  float difusa = max(NdL, 0.0);

  if (mat == M_OCEANO) {
    float fresnel = 0.03 + 0.97 * pow(1.0 - NdV, 4.5);
    vec3 ceuRef = vec3(0.08, 0.22, 0.45) * luzDia;
    float spec = pow(max(dot(Nterra, H), 0.0), 110.0) * luzDia;

    corTerra = albedoTerra * (u_lightColor * difusa * 0.95 + u_ambientColor * ao)
             + ceuRef * fresnel * 0.55
             + u_lightColor * spec * 1.45;
    escalaTerra = 1.0 + clamp(spec * 1.6, 0.0, 1.8);

  } else if (mat == M_VEGETACAO) {
    float wrap = max((NdL + 0.35) / 1.35, 0.0);
    corTerra = albedoTerra * (u_lightColor * wrap * 0.92 + u_ambientColor * ao * 1.15);
    escalaTerra = 1.08;

  } else if (mat == M_NUVEM) {
    float wrapNuvem = max((NdL + 0.45) / 1.45, 0.0);
    float contraLuz = pow(clamp(-dot(V, L), 0.0, 1.0), 4.0);
    corTerra = albedoTerra * (u_lightColor * (wrapNuvem * 0.95 + contraLuz * 0.35 * luzDia)
             + u_ambientColor * 0.95);
    alphaTerra  = uAlphaNuvem * (0.45 + 0.55 * extra);
    escalaTerra = 2.0;

  } else if (mat == M_ATMOSFERA) {
    float limb = pow(1.0 - NdV, 2.4);
    float diaAtm = smoothstep(-0.35, 0.35, NdL);
    float crepusculo = exp(-pow(NdL * 4.5, 2.0)) * limb;
    vec3 corCrepusculo = vec3(0.95, 0.42, 0.16) * crepusculo * 0.45;

    corTerra = albedoTerra * u_lightColor * (0.28 + 1.35 * limb) * (0.12 + 0.88 * diaAtm)
             + corCrepusculo;
    alphaTerra  = uAlphaAtmosfera * (0.25 + 0.95 * limb) * (1.0 - 0.55 * extra);
    escalaTerra = 2.6;

  } else {
    float neveSpec = extra * pow(max(dot(Nterra, H), 0.0), 28.0) * 0.35 * luzDia;
    corTerra = albedoTerra * (u_lightColor * difusa + u_ambientColor * ao)
             + u_lightColor * neveSpec;
  }

  // --------------------------------------------------------------------------
  // 3. SHADING DO FERROFLUIDO (Óleo/Metal Líquido de Estúdio + Fresnel + Núcleo)
  // --------------------------------------------------------------------------
  vec3 cExt    = pow(uCorFerroExterna,       vec3(2.2));
  vec3 cInterm = pow(uCorFerroIntermediaria, vec3(2.2));
  vec3 cNucleo = pow(uCorFerroNucleo,        vec3(2.2));

  // Distância radial ao centro do globo: 0 = núcleo interno, 1 = cristas externas
  float rAtual = length(posLocal);
  float distNorm = clamp((rAtual - uRaioPlaneta * 0.68) / (uRaioPlaneta * 0.38), 0.0, 1.0);
  float fatorNucleo = pow(1.0 - distNorm, uContrasteSilhueta);
  float mascaraExterna = smoothstep(0.18, 0.68, distNorm);

  // Pseudo-normal 3D das ondas/filamentos rotacionada para o espaço do mundo
  vec3 NferroLocal = calcularNormalFerrofluido(posLocal, aVel, uTempoCurl);
  vec3 Nferro      = normalize(rotacionarPlaneta(NferroLocal, angRot, uInclinacaoEixo));
  vec3 rHatMundo   = normalize(posMundo + vec3(1e-4));

  // Duas luzes direcionais frias de estúdio (branco-prata principal + azul-gelo de recorte)
  vec3 Lstudio1 = normalize(vec3( 0.58, -0.66,  0.48));
  vec3 Lstudio2 = normalize(vec3(-0.72,  0.22, -0.65));
  vec3 corLuz1  = vec3(0.90, 0.95, 1.00); // branco-prata frio
  vec3 corLuz2  = vec3(0.42, 0.68, 0.98); // azul metálico sutil

  vec3 H1 = normalize(Lstudio1 + V);
  vec3 H2 = normalize(Lstudio2 + V);

  float NdL1 = max(dot(Nferro, Lstudio1), 0.0);
  float NdL2 = max(dot(Nferro, Lstudio2), 0.0);

  // Blinn-Phong afiado (brilho líquido pontual + leve lustro metálico nas curvas)
  float specAgudo1 = pow(max(dot(Nferro, H1), 0.0), uFerroShininess);
  float specLustro1 = pow(max(dot(Nferro, H1), 0.0), uFerroShininess * 0.22) * 0.14;
  float specAgudo2 = pow(max(dot(Nferro, H2), 0.0), uFerroShininess * 0.65) * 0.62;

  vec3 reflexoMetalico = (corLuz1 * (specAgudo1 + specLustro1) + corLuz2 * specAgudo2)
                       * uFerroEspecular * (0.25 + 0.75 * mascaraExterna);

  // Luz de Contorno (Fresnel / Rim Light) recortando o ferrofluido escuro no fundo preto:
  //   - fresnelOnda: acende a borda de perfil das ondas e cristas individuais
  //   - fresnelEsfera: desenha um aro fino e contínuo ao redor da silhueta do globo
  float NdVf = max(dot(Nferro, V), 0.0);
  float RdVf = max(dot(rHatMundo, V), 0.0);
  float fresnelOnda   = pow(1.0 - NdVf, 3.8);
  float fresnelEsfera = pow(1.0 - RdVf, 3.4);
  vec3 corRim = mix(vec3(0.45, 0.72, 1.00), vec3(0.86, 0.93, 1.00), fresnelEsfera);
  vec3 rimLight = corRim * (fresnelOnda * 0.42 + fresnelEsfera * 0.78)
                * uFerroRimLight * mascaraExterna;

  // Base escura e densa na superfície externa (nunca fica chapada, preserva o preto oleoso)
  float velNorm = clamp(length(aVel) / 1.45, 0.0, 1.0);
  vec3 baseFluido = mix(cInterm, cExt, smoothstep(0.20, 0.78, distNorm));
  baseFluido      = mix(baseFluido, cNucleo, smoothstep(0.60, 1.0, fatorNucleo));

  // Difusa muito contida para manter o aspecto preto/escuro; volume vem do especular + rim
  float difusaFluido = 0.14 + 0.36 * NdL1 + 0.18 * NdL2 + 0.12 * velNorm * (1.0 - distNorm);

  // Brilho intenso emanando exclusivamente do núcleo interno
  vec3 emissaoNucleo = cNucleo * (fatorNucleo * uIntensidadeNucleo * (0.88 + 0.22 * velNorm));

  vec3 corFerro = baseFluido * difusaFluido + reflexoMetalico + rimLight + emissaoNucleo;

  // Opacidade e tamanho no Ferrofluido:
  // Partículas escuras externas têm alpha alto para OCLUIR o brilho do núcleo via alpha blending
  float alphaFerro = 1.0;
  float escalaFerro = 0.96 + 0.25 * clamp(specAgudo1 + fresnelEsfera * 0.5, 0.0, 1.0);

  if (mat == M_NUVEM || mat == M_ATMOSFERA) {
    // Partículas externas bloqueiam o núcleo (alpha alto); partículas do núcleo ficam sutis
    alphaFerro  = mix(0.18, uAlphaFerroExterna, mascaraExterna);
    escalaFerro = 1.05;
  }

  // --------------------------------------------------------------------------
  // 4. INTERPOLAÇÃO SUAVE (mix() + crossfade limpo no Passe 2 p/ troca de blend)
  // --------------------------------------------------------------------------
  vec3  corFinal  = mix(corTerra, corFerro, uTransition);
  float escala    = mix(escalaTerra, escalaFerro, uTransition);
  float exposicao = mix(uExposicao, uExposicaoFerro, uTransition);

  float alpha;
  if (mat == M_ATMOSFERA) {
    // Troca de Additive (Terra) -> Standard Alpha (Ferrofluido) em uTransition = 0.50 sem pop
    float fadeTerra = 1.0 - smoothstep(0.12, 0.48, uTransition);
    float fadeFerro = smoothstep(0.50, 0.85, uTransition);
    alpha = (uTransition < 0.5) ? (alphaTerra * fadeTerra) : (alphaFerro * fadeFerro);
  } else {
    alpha = mix(alphaTerra, alphaFerro, uTransition);
  }

  // HDR linear -> Exposição -> ACES -> sRGB
  corFinal = aces(corFinal * exposicao);
  corFinal = pow(corFinal, vec3(1.0 / 2.2));

  vCor         = vec4(corFinal, alpha);
  vInstavel    = instavel;
  vSeed        = idHash;
  vTransition  = uTransition;
  vFatorNucleo = fatorNucleo;

  float tamMax = mix(8.5, 4.0, uTransition);
  gl_PointSize = clamp(uTamanho * uDistRef / max(clip.w, 1.0) * escala, 1.0, tamMax);
}`;

// 3.3 FRAGMENT SHADER (Disco nítido para oclusão no Ferrofluido + cintilação na Terra)
const FS_DESENHO = `#version 300 es
precision highp float;

in vec4  vCor;
in float vInstavel;
in float vSeed;
in float vTransition;
in float vFatorNucleo;

uniform int   uPasse;          // 0 = sólidos, 1 = nuvens, 2 = atmosfera/filamentos
uniform float uTempo;
uniform float uIntCintilacao;

out vec4 o;

void main() {
  vec3 rgb = vCor.rgb;

  // Cintilação sutil de brilho e matiz nas partículas instáveis (somente Estado de Ordem)
  float ordem = 1.0 - vTransition;
  if (vInstavel > 0.5 && ordem > 0.001) {
    float fase = vSeed * 314.159 + uTempo * (9.0 + fract(vSeed * 19.7) * 14.0);
    float pulsoBrilho = 1.0 + sin(fase) * (uIntCintilacao * ordem);
    vec3 desvioMatiz = vec3(
      sin(fase * 1.13),
      sin(fase * 1.13 + 2.094),
      sin(fase * 1.13 + 4.188)
    ) * (0.045 * uIntCintilacao * ordem);
    rgb = clamp(rgb * pulsoBrilho + desvioMatiz, 0.0, 1.0);
  }

  // PASSE 0: Sólidos opacos (early-Z; silhuetas escuras bloqueiam o núcleo interno)
  if (uPasse == 0) {
    o = vec4(rgb, 1.0);
    return;
  }

  // PASSES 1 e 2:
  vec2  d  = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(d, d);
  if (r2 > 1.0) discard;

  // Terra = gaussiana macia (nuvens e halo); Ferrofluido = disco nítido que oclui sem borrar
  float perfilTerra = (uPasse == 1) ? exp(-r2 * 2.8) : exp(-r2 * 3.4);
  float perfilFerro = smoothstep(1.0, 0.25, r2);
  float perfil = mix(perfilTerra, perfilFerro, vTransition);

  o = vec4(rgb, vCor.a * perfil);
}`;

// ----------------------------------------------------------------------------
// 4. SETUP E LOOP PRINCIPAL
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
    mostrarHud('Este sketch precisa de suporte a WebGL2.');
    gl = null;
    noLoop();
    return;
  }

  progSim     = criarPrograma(VS_SIM, FS_SIM, ['vPos', 'vVel']);
  progDesenho = criarPrograma(VS_DESENHO, FS_DESENHO);

  for (const n of [
    'uDt', 'uTransition', 'uTempo', 'uRaioPlaneta',
    'uAmpPicos', 'uForcaCurl', 'uForcaRadial', 'uVelMaxFerro'
  ]) {
    uSim[n] = gl.getUniformLocation(progSim, n);
  }
  for (const n of [
    'uVP', 'uTamanho', 'uDistRef', 'u_lightDir', 'u_lightColor', 'u_ambientColor',
    'u_camPos', 'uTransition', 'uTempo', 'uTempoCurl', 'uRotPlaneta', 'uInclinacaoEixo',
    'uRaioPlaneta', 'uExposicao', 'uExposicaoFerro', 'uAlphaNuvem', 'uAlphaAtmosfera',
    'uAlphaFerroExterna', 'uFracInstavel', 'uAmpTremor', 'uCorFerroExterna',
    'uCorFerroIntermediaria', 'uCorFerroNucleo', 'uIntensidadeNucleo', 'uContrasteSilhueta',
    'uFerroEspecular', 'uFerroRimLight', 'uFerroShininess', 'uPasse', 'uIntCintilacao'
  ]) {
    uDes[n] = gl.getUniformLocation(progDesenho, n);
  }

  ligarControles(gl.canvas);
  iniciarGeracao(4207);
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
  // Canvas preto puro
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (!gpu) return;

  const dtSeg = Math.min(deltaTime, 100) * 0.001;
  tempoSim += dtSeg;
  rotacaoPlaneta += VELOCIDADE_ROTACAO * dtSeg;

  if (modoTransicao === 'auto') {
    const onda = -Math.cos(tempoSim * 0.26);
    uTransition = smoothstep(-0.35, 0.45, onda);
  } else {
    const alvoTrans = modoTransicao === 'ferro' ? 1.0 : 0.0;
    uTransition += (alvoTrans - uTransition) * (1 - Math.exp(-dtSeg * 2.0));
  }

  const tempoCurl = tempoSim * VELOCIDADE_TEMPO_CURL;
  simular(dtSeg * 60.0, uTransition, tempoCurl);
  desenhar(uTransition, tempoCurl);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function doubleClicked() {
  if (gl && !geracao) iniciarGeracao((Date.now() & 0x7fffffff) || 1);
}

function keyPressed() {
  if (key === ' ') modoTransicao = (modoTransicao === 'auto') ? (uTransition > 0.5 ? 'ferro' : 'terra') : 'auto';
  if (key === '1') modoTransicao = 'terra';
  if (key === '2') modoTransicao = 'ferro';
  if (key === '0') modoTransicao = 'auto';
}

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// ----------------------------------------------------------------------------
// 5. GPU: PROGRAMAS, BUFFERS E PASSES DE RENDERIZAÇÃO
// ----------------------------------------------------------------------------
function compilar(tipo, fonte) {
  const s = gl.createShader(tipo);
  gl.shaderSource(s, fonte);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error('Erro de compilação do shader:\n' + gl.getShaderInfoLog(s));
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
    throw new Error('Erro de link do programa:\n' + gl.getProgramInfoLog(p));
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

function criarGPU(d) {
  destruirGPU();
  const N = NUM_PARTICULAS;

  const inicial = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) {
    inicial[i * 6]     = d.alvo[i * 4];
    inicial[i * 6 + 1] = d.alvo[i * 4 + 1];
    inicial[i * 6 + 2] = d.alvo[i * 4 + 2];
  }

  const bufAlvo   = criarBuffer(d.alvo,   gl.STATIC_DRAW);
  const bufMeta   = criarBuffer(d.meta,   gl.STATIC_DRAW);
  const bufNormal = criarBuffer(d.normal, gl.STATIC_DRAW);
  const bufMat    = criarBuffer(d.mat,    gl.STATIC_DRAW);
  const estado    = [
    criarBuffer(inicial, gl.DYNAMIC_COPY),
    criarBuffer(inicial, gl.DYNAMIC_COPY)
  ];

  const vaoSim = [], vaoDesenho = [], tf = [];
  for (let i = 0; i < 2; i++) {
    let vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    atributo(0, estado[i], 3, gl.FLOAT, false, 24, 0);
    atributo(1, estado[i], 3, gl.FLOAT, false, 24, 12);
    atributo(2, bufAlvo,   4, gl.FLOAT, false, 16, 0);
    atributo(3, bufMeta,   4, gl.UNSIGNED_BYTE, true, 4, 0);
    vaoSim.push(vao);

    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    atributo(0, estado[i], 3, gl.FLOAT, false, 24, 0);
    atributo(1, estado[i], 3, gl.FLOAT, false, 24, 12);
    atributo(3, bufMeta,   4, gl.UNSIGNED_BYTE, true, 4, 0);
    atributo(4, bufNormal, 4, gl.BYTE, true, 4, 0);
    atributo(5, bufMat,    4, gl.UNSIGNED_BYTE, false, 4, 0);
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

  gpu = {
    bufAlvo, bufMeta, bufNormal, bufMat, estado, vaoSim, vaoDesenho, tf,
    atual: 0,
    nSolidos: d.nSolidos,
    nNuvens: d.nNuvens,
    nAtmosfera: d.nAtmosfera
  };
}

function simular(dt, transicao, tempoCurl) {
  const src = gpu.atual, dst = 1 - src;

  gl.useProgram(progSim);
  gl.uniform1f(uSim.uDt, Math.min(dt, 2.5));
  gl.uniform1f(uSim.uTransition, transicao);
  gl.uniform1f(uSim.uTempo, tempoCurl);
  gl.uniform1f(uSim.uRaioPlaneta, RAIO_PLANETA);
  gl.uniform1f(uSim.uAmpPicos, AMPLITUDE_PICOS_MAG);
  gl.uniform1f(uSim.uForcaCurl, FORCA_CURL_NOISE);
  gl.uniform1f(uSim.uForcaRadial, FORCA_RESTAURACAO);
  gl.uniform1f(uSim.uVelMaxFerro, VELOCIDADE_MAX_FERROFLUIDO);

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

function desenhar(transicao, tempoCurl) {
  const { vp, olho } = matrizVP();

  gl.useProgram(progDesenho);
  gl.uniformMatrix4fv(uDes.uVP, false, vp);
  gl.uniform1f(uDes.uTamanho, TAMANHO_PONTO);
  gl.uniform1f(uDes.uDistRef, 720);
  gl.uniform3fv(uDes.u_lightDir, LUZ_DIR);
  gl.uniform3fv(uDes.u_lightColor, COR_SOL);
  gl.uniform3fv(uDes.u_ambientColor, COR_AMBIENTE);
  gl.uniform3fv(uDes.u_camPos, olho);

  gl.uniform1f(uDes.uTransition, transicao);
  gl.uniform1f(uDes.uTempo, tempoSim);
  gl.uniform1f(uDes.uTempoCurl, tempoCurl);
  gl.uniform1f(uDes.uRotPlaneta, rotacaoPlaneta);
  gl.uniform1f(uDes.uInclinacaoEixo, INCLINACAO_EIXO_DEG * Math.PI / 180);
  gl.uniform1f(uDes.uRaioPlaneta, RAIO_PLANETA);
  gl.uniform1f(uDes.uExposicao, EXPOSICAO);
  gl.uniform1f(uDes.uExposicaoFerro, EXPOSICAO_FERROFLUIDO);
  gl.uniform1f(uDes.uAlphaNuvem, ALPHA_NUVEM);
  gl.uniform1f(uDes.uAlphaAtmosfera, ALPHA_ATMOSFERA);
  gl.uniform1f(uDes.uAlphaFerroExterna, ALPHA_FERRO_EXTERNA);

  gl.uniform1f(uDes.uFracInstavel, FRAC_PARTICULAS_INSTAVEIS);
  gl.uniform1f(uDes.uAmpTremor, AMPLITUDE_TREMOR_ORDEM);
  gl.uniform1f(uDes.uIntCintilacao, INTENSIDADE_CINTILACAO);

  gl.uniform3fv(uDes.uCorFerroExterna, U_FERRO_EXTERNA);
  gl.uniform3fv(uDes.uCorFerroIntermediaria, U_FERRO_INTERMEDIARIA);
  gl.uniform3fv(uDes.uCorFerroNucleo, U_FERRO_NUCLEO);
  gl.uniform1f(uDes.uIntensidadeNucleo, INTENSIDADE_BRILHO_NUCLEO);
  gl.uniform1f(uDes.uContrasteSilhueta, CONTRASTE_SILHUETA_FERRO);
  gl.uniform1f(uDes.uFerroEspecular, FERROFLUIDO_ESPECULAR);
  gl.uniform1f(uDes.uFerroRimLight, FERROFLUIDO_RIM_LIGHT);
  gl.uniform1f(uDes.uFerroShininess, FERROFLUIDO_SHININESS);

  gl.bindVertexArray(gpu.vaoDesenho[gpu.atual]);

  // PASSE 0 — Sólidos (DEPTH_TEST + depthMask ON):
  // As partículas escuras da superfície bloqueiam fisicamente o brilho do núcleo interno.
  gl.uniform1i(uDes.uPasse, 0);
  gl.disable(gl.BLEND);
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.drawArrays(gl.POINTS, 0, gpu.nSolidos);

  // PASSE 1 — Nuvens (Terra) / Filamentos escuros (Ferrofluido):
  // Blending padrão (SRC_ALPHA, ONE_MINUS_SRC_ALPHA) preserva silhuetas escuras sobre o núcleo.
  gl.uniform1i(uDes.uPasse, 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.drawArrays(gl.POINTS, gpu.nSolidos, gpu.nNuvens);

  // PASSE 2 — Atmosfera (Terra: Additive) -> Filamentos (Ferrofluido: Standard Alpha):
  // Elimina o Additive Blending no ferrofluido para que o preto nunca fique invisível.
  gl.uniform1i(uDes.uPasse, 2);
  if (transicao < 0.5) {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  } else {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  gl.drawArrays(gl.POINTS, gpu.nSolidos + gpu.nNuvens, gpu.nAtmosfera);

  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(null);
  gl.useProgram(null);
}

// ----------------------------------------------------------------------------
// 6. CÂMERA ORBITAL INTERATIVA (Arrastar = girar, Scroll = zoom)
// ----------------------------------------------------------------------------
function ligarControles(canvas) {
  let arrastando = false, ux = 0, uy = 0;
  canvas.addEventListener('pointerdown', (e) => {
    arrastando = true; ux = e.clientX; uy = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    cam.yaw   += (e.clientX - ux) * 0.005;
    cam.pitch  = Math.min(1.48, Math.max(-1.48, cam.pitch + (e.clientY - uy) * 0.005));
    ux = e.clientX; uy = e.clientY;
  });
  const soltar = () => { arrastando = false; };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.dist = Math.min(2200, Math.max(320, cam.dist * Math.exp(e.deltaY * 0.001)));
  }, { passive: false });
}

function matrizVP() {
  const aspecto = gl.drawingBufferWidth / gl.drawingBufferHeight;
  const cp = Math.cos(cam.pitch);
  const olho = new Float32Array([
    cam.alvo[0] + cam.dist * Math.sin(cam.yaw) * cp,
    cam.alvo[1] - cam.dist * Math.sin(cam.pitch),
    cam.alvo[2] + cam.dist * Math.cos(cam.yaw) * cp
  ]);
  const vp = multiplicar(
    perspectiva(Math.PI / 3, aspecto, 10, 5000),
    olharPara(olho, cam.alvo, [0, -1, 0])
  );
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
      o[c * 4 + r] = a[r] * b[c * 4]
                   + a[4 + r] * b[c * 4 + 1]
                   + a[8 + r] * b[c * 4 + 2]
                   + a[12 + r] * b[c * 4 + 3];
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
  if (agora - hudUltimo < 250) return;
  hudUltimo = agora;
  if (geracao) {
    mostrarHud('Gerando Planeta Terra Esférico… ' + Math.round(progressoGeracao * 100) + '%');
  } else {
    const pctFerro = Math.round(uTransition * 100);
    const estado = pctFerro < 10 ? 'Planeta Terra' : pctFerro > 90 ? 'Ferrofluido Magnético' : `Transição ${pctFerro}%`;
    mostrarHud(
      `${NUM_PARTICULAS.toLocaleString('pt-BR')} partículas · ${Math.round(frameRate())} fps · ${estado} ` +
      `· [1] Terra [2] Ferrofluido [0/Espaço] Auto · duplo clique = novo planeta`
    );
  }
}

// ----------------------------------------------------------------------------
// 8. GERAÇÃO ESFÉRICA DO PLANETA TERRA NA CPU (INTACTA)
// ----------------------------------------------------------------------------
let _rng = 1;
function semearAleatorio(s) { _rng = (s >>> 0) || 1; }
function aleatorio() {
  _rng = (_rng + 0x6D2B79F5) >>> 0;
  let t = _rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const entre      = (a, b) => a + (b - a) * aleatorio();
const interpolar = (a, b, t) => a + (b - a) * t;
const limitar    = (v, a, b) => (v < a ? a : v > b ? b : v);

const GRAD3 = new Int8Array([
   1, 1, 0,  -1, 1, 0,   1,-1, 0,  -1,-1, 0,
   1, 0, 1,  -1, 0, 1,   1, 0,-1,  -1, 0,-1,
   0, 1, 1,   0,-1, 1,   0, 1,-1,   0,-1,-1
]);
const PERM   = new Uint8Array(512);
const PERM12 = new Uint8Array(512);

function semearSimplex() {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (aleatorio() * (i + 1)) | 0;
    const tmp = p[i]; p[i] = p[j]; p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) {
    PERM[i]   = p[i & 255];
    PERM12[i] = PERM[i] % 12;
  }
}

const F3 = 1 / 3;
const G3 = 1 / 6;

function simplex3(xin, yin, zin) {
  let n0 = 0, n1 = 0, n2 = 0, n3 = 0;
  const s = (xin + yin + zin) * F3;
  const i = Math.floor(xin + s);
  const j = Math.floor(yin + s);
  const k = Math.floor(zin + s);
  const t = (i + j + k) * G3;
  const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);

  let i1, j1, k1, i2, j2, k2;
  if (x0 >= y0) {
    if (y0 >= z0)      { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
    else               { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
  } else {
    if (y0 < z0)       { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
    else if (x0 < z0)  { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
    else               { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
  }

  const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
  const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
  const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;

  const ii = i & 255, jj = j & 255, kk = k & 255;

  let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
  if (t0 > 0) {
    const g = PERM12[ii + PERM[jj + PERM[kk]]] * 3;
    t0 *= t0;
    n0 = t0 * t0 * (GRAD3[g] * x0 + GRAD3[g + 1] * y0 + GRAD3[g + 2] * z0);
  }
  let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
  if (t1 > 0) {
    const g = PERM12[ii + i1 + PERM[jj + j1 + PERM[kk + k1]]] * 3;
    t1 *= t1;
    n1 = t1 * t1 * (GRAD3[g] * x1 + GRAD3[g + 1] * y1 + GRAD3[g + 2] * z1);
  }
  let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
  if (t2 > 0) {
    const g = PERM12[ii + i2 + PERM[jj + j2 + PERM[kk + k2]]] * 3;
    t2 *= t2;
    n2 = t2 * t2 * (GRAD3[g] * x2 + GRAD3[g + 1] * y2 + GRAD3[g + 2] * z2);
  }
  let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
  if (t3 > 0) {
    const g = PERM12[ii + 1 + PERM[jj + 1 + PERM[kk + 1]]] * 3;
    t3 *= t3;
    n3 = t3 * t3 * (GRAD3[g] * x3 + GRAD3[g + 1] * y3 + GRAD3[g + 2] * z3);
  }
  return 32.0 * (n0 + n1 + n2 + n3);
}

function fbm3(x, y, z) {
  let v = 0, amp = 0.52, freq = 1.0;
  for (let o = 0; o < 4; o++) {
    v += amp * simplex3(x * freq, y * freq, z * freq);
    freq *= 2.08;
    amp  *= 0.48;
  }
  return v;
}

function ridged3(x, y, z) {
  let s1 = 1.0 - Math.abs(simplex3(x, y, z));
  let s2 = 1.0 - Math.abs(simplex3(x * 2.15 + 13.7, y * 2.15 - 8.2, z * 2.15 + 5.4));
  return s1 * s1 * 0.68 + s2 * s2 * 0.32;
}

function elevacaoPlaneta(ux, uy, uz) {
  const macro = fbm3(ux * 1.45 + 3.1, uy * 1.45 - 1.7, uz * 1.45 + 2.3);
  const detalhe = simplex3(ux * 6.2, uy * 6.2, uz * 6.2) * 0.08;
  let elev = macro + detalhe;
  if (elev > WATER_LEVEL) {
    const fatorTerra = limitar((elev - WATER_LEVEL) * 2.4, 0, 1);
    const montanha = ridged3(ux * 3.2 - 4.5, uy * 3.2 + 2.1, uz * 3.2 - 6.3);
    elev += Math.pow(montanha, 2.2) * fatorTerra * 0.55;
  }
  return elev;
}

function umidadePlaneta(ux, uy, uz) {
  return 0.5 + 0.5 * fbm3(ux * 2.1 + 19.4, uy * 2.1 + 7.2, uz * 2.1 - 11.8);
}

const _normTmp = [0, 0, 0];
function normalRelevoEsfera(ux, uy, uz, elevCentro) {
  const e = 0.012;
  let tx, ty, tz;
  if (Math.abs(uy) < 0.92) {
    const inv = 1 / Math.hypot(uz, ux);
    tx = -uz * inv; ty = 0; tz = ux * inv;
  } else {
    const inv = 1 / Math.hypot(uy, ux);
    tx = -uy * inv; ty = ux * inv; tz = 0;
  }
  const bx = uy * tz - uz * ty;
  const by = uz * tx - ux * tz;
  const bz = ux * ty - uy * tx;

  const dT = (elevacaoPlaneta(ux + tx * e, uy + ty * e, uz + tz * e) - elevCentro) / e;
  const dB = (elevacaoPlaneta(ux + bx * e, uy + by * e, uz + bz * e) - elevCentro) / e;
  const forca = 0.14;

  let nx = ux - (tx * dT + bx * dB) * forca;
  let ny = uy - (ty * dT + by * dB) * forca;
  let nz = uz - (tz * dT + bz * dB) * forca;
  const invL = 1 / (Math.hypot(nx, ny, nz) || 1);
  _normTmp[0] = nx * invL;
  _normTmp[1] = ny * invL;
  _normTmp[2] = nz * invL;
  return _normTmp;
}

function iniciarGeracao(semente) {
  if (geracao) return;
  geracao = gerarPlanetaTerra(semente);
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

function* gerarPlanetaTerra(semente) {
  semearAleatorio(semente);
  semearSimplex();

  const N = NUM_PARTICULAS;
  const alvo   = new Float32Array(N * 4);
  const meta   = new Uint8ClampedArray(N * 4);
  const normal = new Int8Array(N * 4);
  const mat    = new Uint8ClampedArray(N * 4);

  let idx = 0, it = 0;

  const registrar = (x, y, z, r, g, b, kMola, amort, nx, ny, nz, material, ao, extra, seed) => {
    const o = idx * 4;
    alvo[o]     = x;
    alvo[o + 1] = y;
    alvo[o + 2] = z;
    alvo[o + 3] = kMola;

    meta[o]     = r;
    meta[o + 1] = g;
    meta[o + 2] = b;
    meta[o + 3] = limitar(amort, 0, 1) * 255;

    const inv = 127 / (Math.hypot(nx, ny, nz) || 1);
    normal[o]     = Math.round(nx * inv);
    normal[o + 1] = Math.round(ny * inv);
    normal[o + 2] = Math.round(nz * inv);
    normal[o + 3] = 0;

    mat[o]     = material;
    mat[o + 1] = limitar(ao, 0, 1) * 255;
    mat[o + 2] = limitar(extra, 0, 1) * 255;
    mat[o + 3] = limitar(seed, 0, 1) * 255;
    idx++;
  };

  const cotaSuperficie = Math.floor(N * FRAC_SUPERFICIE);
  const cotaVegetacao  = Math.floor(N * FRAC_VEGETACAO);
  const cotaNuvens     = Math.floor(N * FRAC_NUVENS);
  const cotaAtmosfera  = N - (cotaSuperficie + cotaVegetacao + cotaNuvens);

  // CAMADA 1: OCEANOS E CONTINENTES (Fibonacci Sphere)
  for (let i = 0; i < cotaSuperficie; i++) {
    if ((i & 8191) === 0) yield (idx / N) * 0.98;

    const uy = 1.0 - ((i + aleatorio()) / cotaSuperficie) * 2.0;
    const rAnel = Math.sqrt(Math.max(0.0, 1.0 - uy * uy));
    const theta = i * GOLDEN_ANGLE + (aleatorio() - 0.5) * 0.012;
    const ux = Math.cos(theta) * rAnel;
    const uz = Math.sin(theta) * rAnel;

    const elev = elevacaoPlaneta(ux, uy, uz);
    const lat  = Math.abs(uy);

    if (elev < WATER_LEVEL) {
      const prof = WATER_LEVEL - elev;
      const raso = Math.exp(-prof * 9.5);
      const fundo = limitar(prof * 2.4, 0, 1);

      let r = interpolar(8, 22, raso)  + raso * 18;
      let g = interpolar(26, 138, raso) - fundo * 12;
      let b = interpolar(68, 168, raso) - fundo * 22;

      const geloPolar = smoothstep(0.84, 0.93, lat + simplex3(ux * 5, uy * 5, uz * 5) * 0.045);
      if (geloPolar > 0.01) {
        r = interpolar(r, 225, geloPolar);
        g = interpolar(g, 238, geloPolar);
        b = interpolar(b, 248, geloPolar);
      }

      const raio = RAIO_PLANETA + geloPolar * 0.9;
      registrar(
        ux * raio, uy * raio, uz * raio,
        r, g, b,
        entre(0.055, 0.085), entre(0.35, 0.75),
        ux, uy, uz,
        geloPolar > 0.6 ? M_CONTINENTE : M_OCEANO,
        0.95, geloPolar, aleatorio()
      );
    } else {
      const h = limitar((elev - WATER_LEVEL) / 0.85, 0, 1);
      const umid = umidadePlaneta(ux, uy, uz);
      const micro = 0.88 + 0.24 * (0.5 + 0.5 * simplex3(ux * 18, uy * 18, uz * 18));

      let r, g, b, neve = 0;

      if (h < 0.055) {
        const t = h / 0.055;
        r = interpolar(212, 182, t);
        g = interpolar(194, 165, t);
        b = interpolar(142, 112, t);
      } else if (h < 0.42) {
        const t = (h - 0.055) / 0.365;
        const aridez = smoothstep(0.58, 0.28, umid) * (1.0 - smoothstep(0.45, 0.72, lat));
        let rg = interpolar(76, 108, t), gg = interpolar(118, 104, t), bg = interpolar(52, 68, t);
        r = interpolar(rg, 198, aridez);
        g = interpolar(gg, 162, aridez);
        b = interpolar(bg, 108, aridez);
      } else if (h < 0.72) {
        const t = (h - 0.42) / 0.30;
        r = interpolar(118, 92, t);
        g = interpolar(106, 90, t);
        b = interpolar(92,  94, t);
      } else {
        const t = limitar((h - 0.72) / 0.16, 0, 1);
        r = interpolar(108, 242, t);
        g = interpolar(108, 246, t);
        b = interpolar(115, 252, t);
        neve = t;
      }

      const nevePolar = smoothstep(0.74, 0.88, lat + h * 0.22 + simplex3(ux * 6, uy * 6, uz * 6) * 0.05);
      if (nevePolar > neve) {
        r = interpolar(r, 236, nevePolar);
        g = interpolar(g, 243, nevePolar);
        b = interpolar(b, 252, nevePolar);
        neve = nevePolar;
      }

      const raio = RAIO_PLANETA + Math.pow(h, 1.15) * ALTURA_RELEVO;
      const nSup = normalRelevoEsfera(ux, uy, uz, elev);
      const ao = interpolar(0.80, 1.0, h);

      registrar(
        ux * raio, uy * raio, uz * raio,
        r * micro, g * micro, b * micro,
        entre(0.055, 0.088), entre(0.30, 0.80),
        nSup[0], nSup[1], nSup[2],
        M_CONTINENTE, ao, neve, aleatorio()
      );
    }
  }

  // CAMADA 2: VEGETAÇÃO
  let n = 0;
  let tentativas = 0;
  const maxTentVeg = cotaVegetacao * 14;
  while (n < cotaVegetacao && tentativas < maxTentVeg) {
    tentativas++;
    if ((++it & 8191) === 0) yield (idx / N) * 0.98;

    const uy = entre(-1, 1);
    const rAnel = Math.sqrt(Math.max(0.0, 1.0 - uy * uy));
    const theta = aleatorio() * TWO_PI_;
    const ux = Math.cos(theta) * rAnel;
    const uz = Math.sin(theta) * rAnel;

    const lat = Math.abs(uy);
    if (lat > 0.78) continue;

    const elev = elevacaoPlaneta(ux, uy, uz);
    const h = (elev - WATER_LEVEL) / 0.85;
    if (h < 0.05 || h > 0.48) continue;

    const umid = umidadePlaneta(ux, uy, uz);
    const densFloresta = smoothstep(0.32, 0.72, umid) * (1.0 - smoothstep(0.34, 0.48, h));
    if (aleatorio() > densFloresta) continue;

    const copa = 0.5 + 0.5 * simplex3(ux * 22, uy * 22, uz * 22);
    const altCopa = entre(0.7, 2.8);
    const raio = RAIO_PLANETA + Math.pow(h, 1.15) * ALTURA_RELEVO + altCopa;

    const tropical = 1.0 - smoothstep(0.18, 0.55, lat);
    const r = interpolar(24, 72, copa)  - tropical * 10;
    const g = interpolar(76, 148, copa) + tropical * 12;
    const b = interpolar(26, 52, copa);

    const nx = ux + (aleatorio() - 0.5) * 0.45;
    const ny = uy + (aleatorio() - 0.5) * 0.45;
    const nz = uz + (aleatorio() - 0.5) * 0.45;

    registrar(
      ux * raio, uy * raio, uz * raio,
      r, g, b,
      entre(0.048, 0.078), entre(0.40, 0.85),
      nx, ny, nz,
      M_VEGETACAO, interpolar(0.68, 1.0, copa), umid, aleatorio()
    );
    n++;
  }

  const nSolidos = idx;

  // CAMADA 3: NUVENS
  const alvoNuvens = cotaNuvens + (cotaVegetacao - n);
  let nNuv = 0;
  while (nNuv < alvoNuvens && idx < N - cotaAtmosfera) {
    if ((++it & 8191) === 0) yield (idx / N) * 0.98;

    const uy = entre(-1, 1);
    const rAnel = Math.sqrt(Math.max(0.0, 1.0 - uy * uy));
    const theta = aleatorio() * TWO_PI_;
    const ux = Math.cos(theta) * rAnel;
    const uz = Math.sin(theta) * rAnel;

    const wx = simplex3(ux * 2.2 + 7.1, uy * 2.2 - 3.4, uz * 2.2 + 1.9) * 0.45;
    const wy = simplex3(ux * 2.2 - 5.3, uy * 2.2 + 8.2, uz * 2.2 - 2.7) * 0.25;
    const wz = simplex3(ux * 2.2 + 2.8, uy * 2.2 + 4.1, uz * 2.2 + 9.3) * 0.45;

    const nuv = 0.5 + 0.5 * fbm3((ux + wx) * 2.6, (uy + wy) * 3.6, (uz + wz) * 2.6);
    if (nuv < 0.54) continue;

    const dens = limitar((nuv - 0.54) / 0.36, 0, 1);
    if (aleatorio() > dens * 0.92) continue;

    const raio = RAIO_NUVENS + (aleatorio() - 0.5) * 6.5 * (0.4 + 0.6 * dens);
    const tom  = interpolar(205, 252, dens) * entre(0.94, 1.0);

    registrar(
      ux * raio, uy * raio, uz * raio,
      tom, tom * 1.01, Math.min(255, tom * 1.03),
      entre(0.032, 0.055), entre(0.55, 0.92),
      ux, uy, uz,
      M_NUVEM, 0.92, dens, aleatorio()
    );
    nNuv++;
  }

  // CAMADA 4: ATMOSFERA
  let nAtm = 0;
  while (idx < N) {
    if ((++it & 8191) === 0) yield (idx / N) * 0.98;

    const uy = entre(-1, 1);
    const rAnel = Math.sqrt(Math.max(0.0, 1.0 - uy * uy));
    const theta = aleatorio() * TWO_PI_;
    const ux = Math.cos(theta) * rAnel;
    const uz = Math.sin(theta) * rAnel;

    const fracAltura = Math.pow(aleatorio(), 2.2);
    const raio = interpolar(RAIO_ATMOSFERA_MIN, RAIO_ATMOSFERA_MAX, fracAltura);

    const r = interpolar(62,  110, fracAltura);
    const g = interpolar(162, 224, fracAltura);
    const b = interpolar(255, 255, fracAltura);

    registrar(
      ux * raio, uy * raio, uz * raio,
      r, g, b,
      entre(0.022, 0.042), entre(0.60, 0.96),
      ux, uy, uz,
      M_ATMOSFERA, 1.0, fracAltura, aleatorio()
    );
    nAtm++;
  }

  yield 1.0;
  return { alvo, meta, normal, mat, nSolidos, nNuvens: nNuv, nAtmosfera: nAtm };
}