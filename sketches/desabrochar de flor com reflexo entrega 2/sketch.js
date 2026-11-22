// ─────────────────────────────────────────────────────────────
// JARDIM DE LUZ — Entrega 2: "Floração"
// O mesmo esqueleto da Entrega 1, agora com corpo, cor e movimento:
//   • ramos viram TUBOS de vidro luminoso (malha estática + shader)
//   • as pontas florescem em milhares de PÉTALAS que respiram
//   • cores em gradiente tipo aquarela, deslizando devagar pelo círculo cromático
//   • o vento balança tudo dentro do vertex shader (zero custo na CPU)
//
// Controles (também aparecem num painel na tela):
//   mouse      → orbitControl (arrastar = girar, roda = zoom)
//   R          → reinicia o crescimento
//   N          → nova semente (outra planta)
//   ↑ / ↓      → mais / menos iterações (1 a 5)
//   ← / →      → diminui / aumenta o ângulo dos ramos
//   H          → mostra / oculta o painel
//
// Como funciona (resumo):
//   1. gerar() expande o L-system e calcula a pose final de cada segmento.
//   2. Com essa pose, construímos DUAS malhas fixas: tubos e pétalas.
//   3. A animação (crescer, florescer, respirar, balançar) acontece nos shaders.
// ─────────────────────────────────────────────────────────────

// Parâmetros ajustáveis
const P = {
  iteracoes: 4,         // profundidade do L-system (1–5)
  angulo: 25,           // abertura dos ramos, em graus
  variacao: 8,          // irregularidade orgânica, em graus
  altura: 420,          // altura aproximada da planta
  duracao: 20,          // segundos para crescer por completo
  rotacao: 0.00012,     // velocidade da rotação automática
  corInicial: 165,      // matiz de partida (165 = verde-água)
  velocidadeCor: 0.004, // graus por milissegundo (≈ volta completa em 90 s)
  vento: 14,            // balanço do topo, em unidades
  espelho: 0.22,        // intensidade do reflexo no lago (0 desliga)
  espessura: 4.2,       // raio do tronco (os ramos afinam a partir dele)
  petalas: 7,           // pétalas por ponta de ramo
  ondaCaule: 0.25,      // até este ponto da vida da onda (0–1) ela tem a cor do caule
  ondaPetala: 0.5,      // a partir deste ponto ela tem a cor das pétalas (entre os dois: transição)
  brilho: 1,            // multiplicador geral de brilho dos tubos e pétalas
  contrastePetala: 0.42,// quanto o matiz das pétalas se afasta do caule (fração do círculo cromático; 0.5 = complementar)
  alcanceMotes: 750,    // raio horizontal máximo dos vaga-lumes
  densidadeMax: 1.5,    // limite de pixelDensity
  semente: 7            // define qual planta nasce (tecla N sorteia outra)
};

// Gramática estocástica (a mesma da Entrega 1)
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
// Deslocamento médio do matiz das pétalas em relação à cor base, em graus.
// Segue a fórmula do FRAG_PETALA: contraste + altura (~0.9 × 0.22) + camada (~0.5 × 0.08)
// + posição na pétala (~0.5 × 0.12) + semente (~0.5 × 0.1). Se mudar o shader, ajuste aqui.
const MATIZ_PETALA = 360 * (P.contrastePetala + 0.9 * 0.22 + 0.5 * 0.08 + 0.5 * 0.12 + 0.5 * 0.1);
const LADOS = 6;        // lados de cada tubo
const LINHAS_PETALA = 6; // divisões ao longo de cada pétala

// ── Estado da planta ────────────────────────────────────────
let frase = '';
let totalF = 0;
let comprimentoSeg = 10;
let inicio = 0;
let corBase = P.corInicial;
let petalasTotal = 0;

let profChar, jitChar;          // profundidade e ruído por caractere
let segDepth, segPonta;         // profundidade e "é ponta?" por segmento
let posSeg;                     // x0 y0 z0 x1 y1 z1 por segmento (pose final)
let frame;                      // u(3) w(3) eixo(3) por segmento

const estado = new Float64Array(12); // [x y z | u | v | w]
const pilha = new Float64Array(12 * 24);

// ── Malhas e shaders ────────────────────────────────────────
let tubos, petalas, shTubo, shPetala;
let contadorGeom = 0;

// Vento calculado no vertex shader: o topo balança mais que a base
const GLSL_VENTO = `
uniform float uTime;
uniform float uAltura;
uniform float uVento;
uniform float uN;
vec3 vento(vec3 p) {
  float h = clamp(-p.y / uAltura, 0.0, 1.5);
  float w = h * h;
  float ph = uTime * 0.9;
  return vec3(sin(ph + p.y * 0.012) + 0.6 * sin(ph * 0.37 + p.z * 0.01),
              0.0,
              0.7 * cos(ph * 0.8 + p.y * 0.01)) * uVento * w;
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
// uv.x = índice do segmento, uv.y = posição ao longo dele (0..1)
// cor.r = profundidade/8, cor.g = ruído do segmento
const VERT_TUBO = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aTexCoord;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mat3 uNormalMatrix;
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
  vec3 pos = aPosition + aNormal * 0.35 * pulso * (0.4 + prof);  // os tubos "respiram"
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
uniform float uTime;
uniform float uN;
uniform float uHue;
uniform float uLuz;
uniform float uBrilho;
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

  float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);

  // "manchas" de aquarela: ruído lento que desloca o matiz
  float mancha = sin(vPos.x * 0.021 + uTime * 0.15)
               * sin(vPos.y * 0.017 - uTime * 0.10)
               * sin(vPos.z * 0.023 + 1.3);
  float h = fract(uHue + vH * 0.22 + vDepth * 0.045 + mancha * 0.08);
  vec3 cor = hsv2rgb(vec3(h, 0.5 + 0.3 * fres, 1.0));

  float novo = 1.0 - smoothstep(0.0, 14.0, g);   // ponta que acabou de nascer brilha
  float I = (0.07 + 0.5 * fres + 0.9 * novo * (0.4 + fres)) * uBrilho * uLuz;
  gl_FragColor = vec4(cor * I, 1.0);
}
`;

// ── Pétalas ─────────────────────────────────────────────────
// Cada vértice carrega: posição = ponta do ramo, normal = eixo do ramo,
// uv = (lado -1..1, comprimento 0..1), cor = (fase, semente, camada, ponta/total).
// O vertex shader abre, curva e faz respirar cada pétala.
const VERT_PETALA = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aTexCoord;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform float uTotal;
${GLSL_VENTO}
varying vec2 vUv;
varying float vSeed;
varying float vCamada;
varying float vBloom;
varying float vH;

void main() {
  float fase = aVertexColor.r;
  float seed = aVertexColor.g;
  float camada = aVertexColor.b;
  float tipIdx = aVertexColor.a * uTotal;

  // a flor só abre depois que o segmento da ponta terminou de crescer
  float bloom = smoothstep(0.0, 1.0, (uN - tipIdx - 1.0) / 28.0);
  float resp = sin(uTime * 1.3 + seed * 6.2831853);          // respiração

  // base ortogonal ao eixo do ramo
  vec3 A = normalize(aNormal);
  vec3 ref = abs(A.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 P1 = normalize(cross(A, ref));
  vec3 P2 = cross(A, P1);
  float phi = fase * 6.2831853 + uTime * 0.05 * (camada * 2.0 - 1.0);
  vec3 fora = P1 * cos(phi) + P2 * sin(phi);

  float abre = mix(0.45, 1.05, camada) + 0.35 * bloom + 0.10 * resp;
  vec3 D = normalize(A * cos(abre) + fora * sin(abre));       // direção da pétala
  vec3 S = cross(A, fora);                                    // lado da pétala

  float L = mix(18.0, 36.0, camada) * (0.75 + 0.5 * seed) * bloom * (1.0 + 0.12 * resp);
  float W = L * 0.33;
  float cy = aTexCoord.y;
  float perfil = pow(max(sin(3.14159265 * pow(cy, 0.75)), 0.0), 0.8); // formato de gota

  vec3 p = aPosition
         + D * (cy * L)
         + S * (aTexCoord.x * W * perfil)
         + fora * (cy * cy * L * 0.30);                       // curva para fora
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
uniform float uTime;
uniform float uHue;
uniform float uContraste;
uniform float uLuz;
uniform float uBrilho;
${GLSL_COR}
varying vec2 vUv;
varying float vSeed;
varying float vCamada;
varying float vBloom;
varying float vH;

void main() {
  float borda = 1.0 - vUv.x * vUv.x;      // 1 no miolo, 0 nas bordas
  float base = 1.0 - vUv.y;               // mais claro perto do centro da flor
  // uContraste afasta o matiz das pétalas do matiz do caule
  float h = fract(uHue + uContraste + vH * 0.22 + 0.08 * vCamada + vUv.y * 0.12 + vSeed * 0.1);
  vec3 cor = hsv2rgb(vec3(h, mix(0.30, 0.85, vUv.y), 1.0));
  float I = (0.05 + 0.30 * borda * (0.4 + 0.6 * base)) * vBloom * uBrilho * uLuz;
  gl_FragColor = vec4(cor * I, 1.0);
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

// ── Geração (roda só quando muda iteração, ângulo ou semente) ──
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

  segDepth = new Uint8Array(nF);
  segPonta = new Uint8Array(nF);
  // Uma ponta é um segmento SEM descendentes: ao procurar o próximo F, o colchete
  // que contém este segmento fecha antes de aparecer outro F. (Olhar só o caractere
  // seguinte não funciona, porque depois da última iteração vêm colchetes com X.)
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
        frame[o9] = s[3];      frame[o9 + 1] = s[4];  frame[o9 + 2] = s[5];   // u
        frame[o9 + 3] = s[9];  frame[o9 + 4] = s[10]; frame[o9 + 5] = s[11];  // w
        frame[o9 + 6] = -s[6]; frame[o9 + 7] = -s[7]; frame[o9 + 8] = -s[8];  // eixo de crescimento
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

// Constrói as duas malhas estáticas (tubos e pétalas)
function construirMalhas() {
  liberar(tubos);
  liberar(petalas);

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
  tubos.gid = 'jdl-tubos-' + (++contadorGeom);

  // Pétalas: cada uma é uma faixa de LINHAS_PETALA x 2 vértices ancorada na ponta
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
  petalas.gid = 'jdl-petalas-' + (++contadorGeom);
  petalasTotal = contagem;
}

function liberar(g) {
  if (g && typeof freeGeometry === 'function') freeGeometry(g);
}

function draw() {
  const agora = millis();
  corBase = (P.corInicial + agora * P.velocidadeCor) % 360;
  background((corBase + 75) % 360, 55, 5);

  // Brilho aditivo: sem teste de profundidade, as luzes se somam
  const gl = drawingContext;
  gl.disable(gl.DEPTH_TEST);
  blendMode(ADD);

  orbitControl();
  rotateX(-0.25);                 // vemos o lago levemente de cima
  desenharEstrelas();
  translate(0, P.altura * 0.4, 0);

  const p = constrain((agora - inicio) / 1000 / P.duracao, 0, 1);
  const suave = p * p * (3 - 2 * p); // smoothstep
  const n = (totalF + 30) * suave; // +30: tempo extra para as últimas pontas florescerem

  push();
  rotateY(agora * P.rotacao);
  desenharOndas();
  desenharFloracao(n, 1);
  if (P.espelho > 0) {            // reflexo no lago: mesmas malhas, espelhadas
    push();
    scale(1, -1, 1);
    desenharFloracao(n, P.espelho);
    pop();
  }
  resetShader();
  desenharMotes(suave);
  pop();

  if (hudVisivel && agora - ultimoHud > 300) {
    ultimoHud = agora;
    atualizarStatus();
  }
}

// Desenha tubos e pétalas: duas chamadas, toda a animação está nos shaders
function desenharFloracao(n, luz) {
  push();
  noStroke();
  fill(255);
  usarShader(shTubo, n, luz);
  model(tubos);
  usarShader(shPetala, n, luz);
  model(petalas);
  pop();
}

function usarShader(sh, n, luz) {
  shader(sh);
  sh.setUniform('uTime', millis() / 1000);
  sh.setUniform('uAltura', P.altura);
  sh.setUniform('uVento', P.vento);
  sh.setUniform('uN', n);
  sh.setUniform('uTotal', totalF);
  sh.setUniform('uHue', corBase / 360);
  sh.setUniform('uContraste', P.contrastePetala);
  sh.setUniform('uLuz', luz);
  sh.setUniform('uBrilho', P.brilho);
}

// Mistura dois matizes (0–360) pelo caminho mais curto do círculo cromático,
// sem passar pelo lado errado do 360 → 0
function misturarMatiz(a, b, t) {
  const diff = ((b - a + 540) % 360) - 180;
  return (a + diff * t + 360) % 360;
}

// Anéis de luz que se expandem do pé da planta, como gotas no lago
function desenharOndas() {
  const t = millis() * 0.001;
  push();
  rotateX(HALF_PI);
  noFill();
  strokeWeight(1.5);
  for (let k = 0; k < 5; k++) {
    const fase = (t * 0.12 + k / 5) % 1;
    const raio = Math.max(1, fase * 390);
    // cor ao longo da vida da onda (fase 0→1):
    //   até ondaCaule  → cor do caule
    //   até ondaPetala → transição suave
    //   depois         → cor das pétalas (com a leve variação de tom entre anéis)
    const hCaule = corBase;                                             // matiz do tronco ao nível da água
    const hPetala = (corBase + MATIZ_PETALA + (k - 2) * 7 + 360) % 360;
    let mix = constrain((fase - P.ondaCaule) / (P.ondaPetala - P.ondaCaule), 0, 1);
    mix = mix * mix * (3 - 2 * mix);                                    // suaviza o início e o fim da transição
    const h = misturarMatiz(hCaule, hPetala, mix);
    stroke(h, lerp(55, 58, mix), 100, (1 - fase) * (1 - fase) * 28);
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
    <div style="font-weight:600;letter-spacing:.12em;margin-bottom:8px">JARDIM DE LUZ · FLORAÇÃO</div>
    <div><b>Mouse</b>&nbsp; arrastar: girar · roda: zoom</div>
    <div><b>R</b>&nbsp; reiniciar o crescimento</div>
    <div><b>N</b>&nbsp; nova planta</div>
    <div><b>↑ ↓</b>&nbsp; mais / menos iterações</div>
    <div><b>← →</b>&nbsp; ângulo dos ramos</div>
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
  hudStatus.textContent =
    `iterações ${P.iteracoes} · ângulo ${P.angulo}° · semente ${P.semente} · ` +
    `${petalasTotal} pétalas · ${round(frameRate())} fps`;
  hudEl.elt.style.borderLeftColor = `hsl(${floor(corBase)} 80% 65%)`;
}

function keyPressed() {
  let tratada = true;
  if (key === 'r' || key === 'R') inicio = millis();
  else if (key === 'n' || key === 'N') { P.semente = floor(random(1e6)); gerar(); }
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

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}