// Ateliê de Cobogós — projeto final, parte 2
// Evolução da Luminária Cobogó (artefato 10): você desenha o próprio cobogó (ou parte de
// um cobogó histórico do Nordeste), escolhe a trama dos módulos e a profundidade da parede,
// vê a luz dele na sala, confere se a peça pode ser impressa e baixa o STL.
// Leituras: Araújo e Engler (2025), cobogós do Nordeste; Wang e Zhou (2023), luminárias em PLA.
//
// Uma luminária paramétrica de cobogós para impressão 3D, numa sala à noite.
// - O corpo é uma malha montada com buildGeometry(): cada face do prisma é um
//   retângulo com uma grade de vazados (beginContour), ligado à face interna
//   pelas paredes de cada furo, com base (ou tampo) e furo para o bocal.
// - As sombras projetadas na sala são calculadas por um shader próprio: para cada
//   ponto da parede, o raio que vem da lâmpada é intersectado com a face da
//   luminária, e uma máscara do desenho diz se ali há furo (luz) ou cerâmica (sombra).
// - O painel troca formato, desenho, tamanho, escala, uso e acabamento, e estima
//   material, tempo de impressão e preço. A tecla S salva uma imagem.

// ---------------------------------------------------------------- desenhos

const M = 0.11; // espessura relativa do caixilho de cada cobogó (em frações do módulo)

function oval(cx, cy, rx, ry, n = 36) {
  const p = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TWO_PI; p.push([cx + cos(a) * rx, cy + sin(a) * ry]); }
  return p;
}
function lens(A, B, bw, n = 14) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, p = [];
  for (let i = 0; i <= n; i++) { const t = i / n, b = sin(PI * t) * bw; p.push([A[0] + dx * t + nx * b, A[1] + dy * t + ny * b]); }
  for (let i = n - 1; i > 0; i--) { const t = i / n, b = sin(PI * t) * bw; p.push([A[0] + dx * t - nx * b, A[1] + dy * t - ny * b]); }
  return p;
}
function wave(cy, half, amp, m, n = 24) {
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const u = m + ((1 - 2 * m) * i) / n, s = sin(((u - m) / (1 - 2 * m)) * TWO_PI) * amp;
    top.push([u, cy + half + s]); bot.push([u, cy - half + s]);
  }
  return bot.concat(top.reverse());
}
// Gira um vazado em múltiplos de 90° em torno do centro do módulo
const rotq = (poly, k) => poly.map(([x, y]) => { for (let i = 0; i < k; i++) [x, y] = [1 - y, x]; return [x, y]; });
// Gota com a ponta para cima (a ponta dispensa suporte na impressão)
function drop(cx, cy, r, tipY, n = 28) {
  const th = Math.acos(r / (tipY - cy)), p = [];
  for (let i = 0; i <= n; i++) { const a = HALF_PI + th + (i / n) * (TWO_PI - 2 * th); p.push([cx + cos(a) * r, cy + sin(a) * r]); }
  p.push([cx, tipY]);
  return p;
}
// Arco ogival: base reta, laterais retas e dois arcos de raio igual à largura
function ogive(x0, x1, y0, ys, n = 10) {
  const w = x1 - x0, p = [[x0, y0], [x1, y0], [x1, ys]];
  for (let i = 1; i < n; i++) { const a = (i / n) * (PI / 3); p.push([x0 + cos(a) * w, ys + sin(a) * w]); }
  p.push([x0 + w / 2, ys + w * sin(PI / 3)]);
  for (let i = n - 1; i > 0; i--) { const a = (i / n) * (PI / 3); p.push([x1 - cos(a) * w, ys + sin(a) * w]); }
  p.push([x0, ys]);
  return p;
}
function halfMoon(cx, cy, r, n = 24) {
  const p = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * PI; p.push([cx + cos(a) * r, cy + sin(a) * r]); }
  return p;
}
function crescent(cx, cy, rx, ryOut, ryIn, n = 24) {
  const p = [];
  for (let i = 0; i <= n; i++) { const a = PI + (i / n) * PI; p.push([cx + cos(a) * rx, cy + sin(a) * ryOut]); }
  for (let i = n - 1; i > 0; i--) { const a = PI + (i / n) * PI; p.push([cx + cos(a) * rx, cy + sin(a) * ryIn]); }
  return p;
}

// Cada desenho devolve os vazados de um módulo, em coordenadas de 0 a 1 (v para cima)
const PATTERNS = {
  petalas: { nome: "Pétalas", holes: (m) => { const g = 0.07, b = 0.12; return [lens([0.5, 0.5 + g], [0.5, 1 - m], b), lens([0.5, 0.5 - g], [0.5, m], b), lens([0.5 + g, 0.5], [1 - m, 0.5], b), lens([0.5 - g, 0.5], [m, 0.5], b)]; } },
  circulo: { nome: "Círculo", holes: (m) => [oval(0.5, 0.5, 0.5 - m, 0.5 - m)] },
  losango: { nome: "Losango", holes: (m) => [[[0.5, m], [1 - m, 0.5], [0.5, 1 - m], [m, 0.5]]] },
  ampulheta: { nome: "Ampulheta", holes: (m) => { const g = 0.06, s = 0.08; return [
    [[m + s, 1 - m], [1 - m - s, 1 - m], [0.5, 0.5 + g]], [[1 - m - s, m], [m + s, m], [0.5, 0.5 - g]],
    [[1 - m, 1 - m - s], [1 - m, m + s], [0.5 + g, 0.5]], [[m, m + s], [m, 1 - m - s], [0.5 - g, 0.5]]]; } },
  quadras: { nome: "Quadras", holes: (m) => { const g = 0.1, q = (1 - 2 * m - g) / 2, r = []; for (const x of [m, m + q + g]) for (const y of [m, m + q + g]) r.push([[x, y], [x + q, y], [x + q, y + q], [x, y + q]]); return r; } },
  ondas: { nome: "Ondas", holes: (m) => [wave(0.3, 0.09, 0.08, m), wave(0.7, 0.09, 0.08, m)] },
  arco: { nome: "Arco", holes: (m) => { const i = m + 0.08, r = 0.5 - i, p = [[i, m], [1 - i, m]]; for (let k = 0; k <= 20; k++) { const a = (k / 20) * PI; p.push([0.5 + cos(a) * r, 0.55 + sin(a) * r]); } return [p]; } },
  folha: { nome: "Folha", holes: (m) => [lens([m + 0.04, m + 0.04], [1 - m - 0.04, 1 - m - 0.04], 0.2, 18)] },
  catavento: { nome: "Cata-vento", holes: (m) => { const g = 0.045, b = [[0.5 + g, 0.5 + g], [1 - m, 0.5 + g], [1 - m, 1 - m - 0.02]]; return [0, 1, 2, 3].map((k) => rotq(b, k)); } },
  meialua: { nome: "Meia-lua", holes: (m) => [halfMoon(0.5, 0.51, 0.5 - m - 0.02), crescent(0.5, 0.43, 0.5 - m - 0.02, 0.43 - m - 0.01, 0.12)] },
  gota: { nome: "Gota", holes: (m) => [drop(0.5, m + 0.27, 0.25, 1 - m)] },
  ogivas: { nome: "Ogivas", holes: (m) => { const g = 0.05, w = (1 - 2 * m - 2 * g) / 3, ys = 1 - m - w * sin(PI / 3); return [0, 1, 2].map((i) => ogive(m + i * (w + g), m + i * (w + g) + w, m, ys)); } },
  meu: { nome: "✎ Meu desenho", holes: (m) => furosDoEditor(m) },
};

// ---------------------------------------------------------------- editor de cobogó
// O desenho do usuário: vazados desenhados num módulo de 0 a 1 (v para cima).
// Cada vazado tem cantos (p) e, para cada lado, uma curva opcional (c): o lado i
// vai do canto i ao i+1 e vira uma curva de Bézier quadrática que passa pelo ponto
// de controle arrastado pelo usuário. A simetria multiplica cada vazado; o que
// passa da moldura é trazido para dentro.

const SIMETRIAS = {
  nenhuma: { nome: "Nenhuma" },
  espelho: { nome: "Espelho" },
  rot2: { nome: "Giro de 180° (×2)" },
  rot4: { nome: "Giro de 90° (×4)" },
  cal8: { nome: "Caleidoscópio (×8)" },
};
const GRADE = 12; // divisões da grade de encaixe
const PASSOS_CURVA = 10; // segmentos de reta por lado curvo

let editor = {
  // Exemplo inicial: uma pétala de lados curvos e uma estrela de lados côncavos no centro;
  // a simetria de 90° transforma a pétala numa flor
  polys: [
    { p: [[0.5, 0.61], [0.58, 0.75], [0.5, 0.89], [0.42, 0.75]], c: [[0, 0.14], [0, 0.14], [0, 0.14], [0, 0.14]] },
    { p: [[0.5, 0.43], [0.57, 0.5], [0.5, 0.57], [0.43, 0.5]], c: [[0, -0.2], [0, -0.2], [0, -0.2], [0, -0.2]] },
  ],
  atual: [], // cantos do vazado em construção
  sim: "rot4",
  encaixe: true,
  sel: -1, // vazado selecionado
};
const historico = []; // cópias do desenho para o Desfazer

const espelhaX = (poly) => poly.map(([x, y]) => [1 - x, y]).reverse();

function copiasPorSimetria(poly) {
  switch (editor.sim) {
    case "espelho": return [poly, espelhaX(poly)];
    case "rot2": return [poly, rotq(poly, 2)];
    case "rot4": return [0, 1, 2, 3].map((k) => rotq(poly, k));
    case "cal8": return [0, 1, 2, 3].flatMap((k) => [rotq(poly, k), rotq(espelhaX(poly), k)]);
    default: return [poly];
  }
}

function areaPoly(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; }
  return a / 2;
}

// Ponto por onde passa a curva do lado A→B. cv = [a, b]: deslocamento do meio do lado,
// em frações do comprimento, ao longo do lado (a) e para fora do vazado (b).
function pontoDaCurva(A, B, cv, sentido) {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const nx = sentido > 0 ? dy : -dy, ny = sentido > 0 ? -dx : dx; // normal para fora
  const [a, b] = cv || [0, 0];
  return [(A[0] + B[0]) / 2 + a * dx + b * nx, (A[1] + B[1]) / 2 + a * dy + b * ny];
}
function curvaDoPonto(A, B, K, sentido) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1e-9;
  const nx = sentido > 0 ? dy : -dy, ny = sentido > 0 ? -dx : dx;
  const rx = K[0] - (A[0] + B[0]) / 2, ry = K[1] - (A[1] + B[1]) / 2;
  return [(rx * dx + ry * dy) / L2, (rx * nx + ry * ny) / L2];
}
const lado = (cv) => !cv || (Math.abs(cv[0]) < 1e-3 && Math.abs(cv[1]) < 1e-3) ? null : cv;

// Contorno de um vazado com os lados curvos transformados em segmentos de reta
function contornoDoVazado(v) {
  const P = v.p, out = [], s = Math.sign(areaPoly(P)) || 1;
  for (let i = 0; i < P.length; i++) {
    const A = P[i], B = P[(i + 1) % P.length];
    out.push(A);
    const cv = lado(v.c[i]);
    if (!cv) continue;
    const K = pontoDaCurva(A, B, cv, s);
    const C = [2 * K[0] - (A[0] + B[0]) / 2, 2 * K[1] - (A[1] + B[1]) / 2]; // controle da Bézier
    for (let k = 1; k < PASSOS_CURVA; k++) {
      const t = k / PASSOS_CURVA, u = 1 - t;
      out.push([u * u * A[0] + 2 * u * t * C[0] + t * t * B[0], u * u * A[1] + 2 * u * t * C[1] + t * t * B[1]]);
    }
  }
  return out;
}

function furosDoEditor(m) {
  const lim = (v) => constrain(v, m, 1 - m);
  const furos = [], centros = [];
  for (const v of editor.polys) {
    if (v.p.length < 3) continue;
    for (const c of copiasPorSimetria(contornoDoVazado(v))) {
      let p = c.map(([x, y]) => [lim(x), lim(y)]);
      const ar = areaPoly(p);
      if (Math.abs(ar) < 1e-4) continue;
      if (ar > 0) p = p.reverse(); // o p5 só recorta o vazado em sentido horário, como nos desenhos prontos
      // Um vazado no centro coincide com a própria cópia girada: fica só um
      const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
      if (centros.some(([x, y]) => Math.hypot(x - cx, y - cy) < 0.01)) continue;
      centros.push([cx, cy]);
      furos.push(p);
    }
  }
  return furos;
}

const SHAPES = {
  hex: { nome: "Hexagonal", n: 6, code: "H6" },
  quad: { nome: "Quadrada", n: 4, code: "Q4" },
  oct: { nome: "Octogonal", n: 8, code: "O8" },
  cil: { nome: "Cilíndrica", n: 0, code: "C" },
};
const SIZES = { p: { nome: "P · 12 × 18 cm", d: 12, h: 18 }, m: { nome: "M · 16 × 24 cm", d: 16, h: 24 }, g: { nome: "G · 22 × 32 cm", d: 22, h: 32 } };
const SCALES = { grande: { nome: "Grande (≈ 6 cm)", t: 6 }, media: { nome: "Média (≈ 4,5 cm)", t: 4.5 }, fina: { nome: "Fina (≈ 3,4 cm)", t: 3.4 } };
const USES = { mesa: { nome: "Mesa", kit: 79 }, pendente: { nome: "Pendente", kit: 94 } };
const FINISHES = {
  terracota: { nome: "Terracota", hex: "#b65a3a" },
  barro: { nome: "Barro cru", hex: "#c08458" },
  branco: { nome: "Branco cal", hex: "#efece5" },
  concreto: { nome: "Concreto", hex: "#9c9e99" },
  musgo: { nome: "Verde musgo", hex: "#5d6b47" },
  azul: { nome: "Azul azulejo", hex: "#2d4f8c" },
  ocre: { nome: "Ocre", hex: "#c9922f" },
  grafite: { nome: "Grafite", hex: "#35373b" },
};
const TEXTURES = { fosca: { nome: "Fosca", extra: 0 }, acetinada: { nome: "Acetinada (+R$ 25)", extra: 25 } };
// Profundidade da parede: o cobogó de barro tem corpo (o de Olinda tem 7 cm para 50 cm de lado;
// o da UFCG, 5 cm para 12 cm). Parede grossa faz de cada vazado um pequeno túnel.
const DEPTHS = {
  fina: { nome: "Fina (3,5 mm)", d: 0.35 },
  media: { nome: "Média (6 mm)", d: 0.6 },
  barro: { nome: "Cobogó de barro (10 mm)", d: 1.0 },
};

let cfg = { shape: "hex", pattern: "meu", size: "m", scale: "media", trama: "igual", depth: "barro", use: "mesa", finish: "terracota", texture: "fosca", night: true };

// ---------------------------------------------------------------- sala (cm, y para baixo)

const LAMP_Z = -10;
const FLOOR_Y = 75, CEIL_Y = -170, BACK_Z = -45, SIDE_X = -80;
const BOX_MIN = [-55, 0, -45], BOX_MAX = [55, 75, 11]; // aparador

// ---------------------------------------------------------------- impressão e custo

const PLATE = 0.4, SOCKET_R = 2.1; // cm (a parede vem de DEPTHS)
const PRINT = { casca: 0.09, preenchimento: 0.15, densidade: 1.24 }; // cm, fração, g/cm³
// Custos lidos do ERPNext da Bralma em 26/10/2026; os marcados "estimativa" não estão no ERP.
const COSTS = {
  plaPorGrama: 0.082, // PLA Voolt3D, caixa 10 kg
  gramasPorHora: 29, // Bambu Lab A1
  maquinaHora: 2.2, // depreciação + energia + internet
  maoDeObraHora: 50,
  maoDeObraHoras: 0.5, // estimativa
  embalagem: 15, // estimativa
  margem: 0.4, // estimativa
};

// ---------------------------------------------------------------- estado

let lamp = null; // dimensões e números da peça atual
let lampGeo = null, roomGeo = null, mask = null, roomShader = null;
let ui = {};
let sobrePainel = false;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(min(2, displayDensity()));
  roomShader = createShader(VERT, FRAG);
  roomGeo = buildGeometry(buildRoom);
  criarPainel();
  rebuild();
  enquadrar();
}

function draw() {
  background(cfg.night ? 13 : 228, cfg.night ? 15 : 222, cfg.night ? 18 : 211);
  if (!sobrePainel && !toqueNoPainel) orbitControl(1, 1, 0.2);
  const bulb = [0, lamp.bulbY, LAMP_Z];

  // Sala, com as sombras dos cobogós
  noStroke();
  shader(roomShader);
  roomShader.setUniform("uMask", mask);
  roomShader.setUniform("uBulb", bulb);
  roomShader.setUniform("uBulbH", lamp.bulbH);
  roomShader.setUniform("uN", lamp.n);
  roomShader.setUniform("uA", lamp.a);
  roomShader.setUniform("uW", lamp.w);
  roomShader.setUniform("uH", lamp.H);
  roomShader.setUniform("uAin", lamp.a - lamp.d);
  roomShader.setUniform("uSc", lamp.Rin / lamp.R);
  roomShader.setUniform("uPendant", lamp.pendant ? 1 : 0);
  roomShader.setUniform("uBoxMin", BOX_MIN);
  roomShader.setUniform("uBoxMax", BOX_MAX);
  roomShader.setUniform("uAmb", cfg.night ? 0.05 : 0.9);
  roomShader.setUniform("uLamp", cfg.night ? 1.0 : 0.25);
  model(roomGeo);
  resetShader();

  // Luminária
  ambientLight(cfg.night ? 30 : 150);
  pointLight(255, 196, 130, bulb[0], bulb[1], bulb[2]);
  if (cfg.night) {
    // Perto da lâmpada, o interior fica muito mais claro que a sala: uma segunda luz no
    // mesmo ponto reforça o brilho de dentro, que é o que se vê pelos vazados
    pointLight(255, 170, 100, bulb[0], bulb[1], bulb[2]);
    // Luz rebatida pelas paredes iluminadas: deixa o lado de fora levemente visível,
    // para os vazados se destacarem contra a peça
    directionalLight(70, 52, 38, -0.45, 0.25, -0.85);
  } else {
    directionalLight(255, 244, 228, -0.5, 0.7, -0.6);
  }
  fill(FINISHES[cfg.finish].hex);
  if (cfg.texture === "acetinada") { specularMaterial(70); shininess(25); }
  model(lampGeo);

  // Bocal, lâmpada e fio
  push();
  fill(26); ambientMaterial(26);
  translate(0, -(lamp.baseY + (lamp.pendant ? lamp.H - 2 : 1.8)), LAMP_Z);
  cylinder(1.7, 3.2, 20, 1);
  pop();
  if (lamp.pendant) {
    const top = -(lamp.baseY + lamp.H), len = top - CEIL_Y;
    push(); fill(26); translate(0, CEIL_Y + len / 2, LAMP_Z); cylinder(0.3, len, 8, 1); pop();
    push(); fill(26); translate(0, CEIL_Y + 0.75, LAMP_Z); cylinder(5, 1.5, 24, 1); pop();
  }
  push();
  noLights(); fill(255, 240, 210);
  translate(...bulb);
  sphere(lamp.br, 20, 14);
  pop();
}

// ---------------------------------------------------------------- luminária

function rebuild() {
  const sz = SIZES[cfg.size], t = SCALES[cfg.scale].t, pendant = cfg.use === "pendente";
  const a = sz.d / 2, H = sz.h, d = DEPTHS[cfg.depth].d, pt = PLATE;
  const n = SHAPES[cfg.shape].n || max(10, round((PI * sz.d) / t));
  const R = a / cos(PI / n), w = 2 * R * sin(PI / n), Rin = (a - d) / cos(PI / n);
  const bandB = pendant ? 1.2 : 1.8, bandT = pendant ? 1.8 : 1.2;
  const cols = max(1, round(w / t)), tw = w / cols;
  const innerH = H - bandB - bandT, rows = max(1, round(innerH / tw)), th = innerH / rows;
  // O p5 2 só recorta um furo com beginContour() quando ele está no sentido horário (área
  // negativa, com v para cima). Vários desenhos prontos vêm no sentido contrário: sem isto,
  // o corpo da luminária sai liso, embora a sombra na sala mostre o desenho.
  const unit = PATTERNS[cfg.pattern].holes(M).map((h) => (areaPoly(h) > 0 ? [...h].reverse() : h));

  // Vazados de uma face, em cm: x de -w/2 a w/2, y (altura) de 0 a H
  const holes = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x0 = -w / 2 + c * tw, y0 = bandB + r * th;
    for (const h of moduloNaTrama(unit, r, c)) holes.push(h.map(([u, v]) => [x0 + u * tw, y0 + v * th]));
  }
  const baseY = pendant ? 34 : 0;
  const br = min(3, a * 0.32);
  const bulbH = pendant ? H - 3.6 - br : 3.4 + br;
  const anterior = lamp;
  lamp = {
    n, a, w, H, R, Rin, d, pt, rows, cols, holes, pendant, baseY, br, bulbH, bulbY: -(baseY + bulbH),
    vazado: taxaDeVazado(unit), impressao: checarImpressao(unit, tw, th, pendant), modulo: [tw * 10, th * 10],
  };

  // Se a montagem falhar no meio, o p5 fica "construindo" para sempre: fecha a geometria
  // e mantém a peça anterior na tela
  let nova;
  try {
    nova = buildGeometry(buildLamp);
  } catch (e) {
    // O p5 2 não tem endGeometry() global: fecha direto no renderizador
    const rend = p5.instance && p5.instance._renderer;
    try { if (rend && rend.geometryBuilder) rend.endGeometry(); } catch (_) { /* já estava fechada */ }
    console.warn("Não foi possível montar esta peça:", e);
    if (anterior) { lamp = anterior; return; }
    throw e;
  }
  if (lampGeo) freeGeometry(lampGeo);
  lampGeo = nova;
  desenharMascara();
  calcularNumeros();
  atualizarPainel();
}

// Monta o sólido: faces externa e interna com os vazados, paredes dos furos,
// base (mesa) ou tampo (pendente) com furo do bocal e a borda da ponta aberta.
function buildLamp() {
  const { n, a, w, H, R, Rin, d, pt, holes, pendant, baseY } = lamp;
  // A face de dentro é mais estreita (escala s no sentido do lado), mas os furos ficam na
  // mesma altura dos de fora: cada vazado vira um túnel reto, como num cobogó de barro.
  // Só o contorno da face interna para na base (mesa) ou no tampo (pendente).
  const s = Rin / R;
  const y0In = pendant ? 0 : pt, y1In = pendant ? H - pt : H;
  // A matriz da face externa espelha o plano (determinante −1). A da interna precisa espelhar
  // também, senão os triângulos dela ficam "de costas", o p5 2 inverte a normal ao iluminar e o
  // interior da luminária nunca recebe a luz da lâmpada. Por isso a face interna é desenhada com
  // o eixo x invertido e os furos espelhados (e com a ordem invertida, para seguirem no sentido horário).
  const holesIn = holes.map((h) => h.map(([x, y]) => [-x, y]).reverse());
  noStroke();

  for (let f = 0; f < n; f++) {
    const th0 = ((f + 0.5) * TWO_PI) / n;
    const ex = cos(th0), ez = -sin(th0), nx = sin(th0), nz = cos(th0);
    const out = (x, y) => [a * nx + ex * x, -(baseY + y), LAMP_Z + a * nz + ez * x];
    const inn = (x, y) => [(a - d) * nx + ex * x * s, -(baseY + y), LAMP_Z + (a - d) * nz + ez * x * s];

    // Face externa: o plano local XY vira a face, e o eixo Z local a normal para fora
    push();
    applyMatrix(ex, 0, ez, 0, 0, -1, 0, 0, nx, 0, nz, 0, a * nx, -baseY, LAMP_Z + a * nz, 1);
    faceComFuros(w, H, holes);
    pop();
    // Face interna: um pouco mais estreita, do topo da base até a ponta aberta (ou do tampo para baixo)
    push();
    applyMatrix(-ex * s, 0, -ez * s, 0, 0, -1, 0, 0, -nx, 0, -nz, 0, (a - d) * nx, -baseY, LAMP_Z + (a - d) * nz, 1);
    faceComFuros(w, H, holesIn, y0In, y1In);
    pop();

    // Paredes de cada furo
    beginShape(TRIANGLES);
    for (const h of holes) {
      let ar = 0;
      for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; ar += p[0] * q[1] - q[0] * p[1]; }
      for (let i = 0; i < h.length; i++) {
        const p = h[i], q = h[(i + 1) % h.length], tx = q[0] - p[0], ty = q[1] - p[1];
        const dx = ar > 0 ? -ty : ty, dy = ar > 0 ? tx : -tx; // aponta para dentro do vazado
        const L = Math.hypot(dx, dy) || 1;
        normal((ex * dx) / L, -dy / L, (ez * dx) / L);
        const P0 = out(...p), P1 = out(...q), Q0 = inn(...p), Q1 = inn(...q);
        vertex(...P0); vertex(...P1); vertex(...Q1);
        vertex(...P0); vertex(...Q1); vertex(...Q0);
      }
    }
    endShape();
  }

  // Base ou tampo
  const outerV = [], innerV = [];
  for (let i = 0; i < n; i++) {
    const phi = (i * TWO_PI) / n;
    outerV.push([R * sin(phi), R * cos(phi)]);
    innerV.push([Rin * sin(phi), Rin * cos(phi)]);
  }
  const ring = [];
  for (let i = 0; i < 40; i++) { const t2 = (i / 40) * TWO_PI; ring.push([SOCKET_R * sin(t2), SOCKET_R * cos(t2)]); }
  const yOut = pendant ? H : 0, yInner = pendant ? H - pt : pt, yOpen = pendant ? 0 : H;
  const plate = (poly, hgt, down) => {
    push();
    applyMatrix(1, 0, 0, 0, 0, 0, 1, 0, 0, down ? 1 : -1, 0, 0, 0, -(baseY + hgt), LAMP_Z, 1);
    beginShape();
    normal(0, 0, 1);
    for (const p of poly) vertex(p[0], p[1], 0);
    beginContour();
    for (const p of ring) vertex(p[0], p[1], 0);
    endContour(CLOSE);
    endShape(CLOSE);
    pop();
  };
  plate(outerV, yOut, !pendant);
  plate(innerV, yInner, pendant);

  beginShape(TRIANGLES);
  for (let i = 0; i < ring.length; i++) { // parede do furo do bocal
    const p = ring[i], q = ring[(i + 1) % ring.length], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, L = Math.hypot(mx, mz);
    normal(-mx / L, 0, -mz / L);
    const A = [p[0], -(baseY + yOut), LAMP_Z + p[1]], B = [q[0], -(baseY + yOut), LAMP_Z + q[1]];
    const C = [p[0], -(baseY + yInner), LAMP_Z + p[1]], D = [q[0], -(baseY + yInner), LAMP_Z + q[1]];
    vertex(...A); vertex(...B); vertex(...D); vertex(...A); vertex(...D); vertex(...C);
  }
  normal(0, pendant ? 1 : -1, 0); // borda da ponta aberta
  for (let i = 0; i < n; i++) {
    const o0 = outerV[i], o1 = outerV[(i + 1) % n], i0 = innerV[i], i1 = innerV[(i + 1) % n], y = -(baseY + yOpen);
    const A = [o0[0], y, LAMP_Z + o0[1]], B = [o1[0], y, LAMP_Z + o1[1]], C = [i0[0], y, LAMP_Z + i0[1]], D = [i1[0], y, LAMP_Z + i1[1]];
    vertex(...A); vertex(...B); vertex(...D); vertex(...A); vertex(...D); vertex(...C);
  }
  endShape();
}

function faceComFuros(w, H, holes, y0 = 0, y1 = H) {
  beginShape();
  normal(0, 0, 1);
  vertex(-w / 2, y0, 0); vertex(w / 2, y0, 0); vertex(w / 2, y1, 0); vertex(-w / 2, y1, 0);
  for (const h of holes) {
    beginContour();
    for (const p of h) vertex(p[0], p[1], 0);
    endContour(CLOSE);
  }
  endShape(CLOSE);
}

// Máscara de uma face: branco onde há furo. O shader da sala usa para as sombras.
function desenharMascara() {
  const { w, H, holes } = lamp;
  const mw = 512, mh = min(2048, round((512 * H) / w));
  if (mask) mask.remove();
  mask = createGraphics(mw, mh);
  mask.pixelDensity(1);
  mask.background(0);
  mask.noStroke();
  mask.fill(255);
  for (const h of holes) {
    mask.beginShape();
    for (const p of h) mask.vertex(((p[0] + w / 2) / w) * mw, (1 - p[1] / H) * mh);
    mask.endShape(CLOSE);
  }
}

// Área, volume, massa impressa, tempo e preço
function calcularNumeros() {
  const { n, w, H, R, d, pt, holes } = lamp;
  let furos = 0, perim = 0;
  for (const h of holes) {
    let ar = 0;
    for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; ar += p[0] * q[1] - q[0] * p[1]; perim += Math.hypot(q[0] - p[0], q[1] - p[1]); }
    furos += Math.abs(ar) / 2;
  }
  const face = w * H - furos;
  const placa = (n * R * R * sin(TWO_PI / n)) / 2 - PI * SOCKET_R * SOCKET_R;
  const volume = n * face * d + placa * pt;
  const area = 2 * n * face + n * perim * d + 2 * placa + n * w * d;
  const casca = min(volume, area * PRINT.casca);
  const gramas = (casca + (volume - casca) * PRINT.preenchimento) * PRINT.densidade;
  const horas = gramas / COSTS.gramasPorHora;
  const custo = gramas * COSTS.plaPorGrama + horas * COSTS.maquinaHora + COSTS.maoDeObraHoras * COSTS.maoDeObraHora + USES[cfg.use].kit + COSTS.embalagem;
  const preco = round((custo / (1 - COSTS.margem) + TEXTURES[cfg.texture].extra) / 10) * 10 - 0.1;
  const sh = SHAPES[cfg.shape];
  const codigo = `BRL-${sh.code}${sh.n ? "" : n}-${cfg.pattern.slice(0, 3).toUpperCase()}-${cfg.size.toUpperCase()}${cfg.scale[0].toUpperCase()}`;
  Object.assign(lamp, { gramas, horas, preco, codigo, cobogos: n * lamp.rows * lamp.cols, volume });
}

// ---------------------------------------------------------------- sala

function buildRoom() {
  noStroke();
  const quadW = (A, B, C, D, nrm, col) => {
    fill(col);
    beginShape(TRIANGLES);
    normal(...nrm);
    vertex(...A); vertex(...B); vertex(...C);
    vertex(...A); vertex(...C); vertex(...D);
    endShape();
  };
  const piso = color(122, 92, 67), parede = color(228, 222, 211), lateral = color(221, 214, 202), teto = color(232, 227, 218), movel = color(90, 62, 44);
  quadW([-250, FLOOR_Y, -250], [250, FLOOR_Y, -250], [250, FLOOR_Y, 250], [-250, FLOOR_Y, 250], [0, -1, 0], piso);
  quadW([-250, CEIL_Y, -250], [250, CEIL_Y, -250], [250, CEIL_Y, 250], [-250, CEIL_Y, 250], [0, 1, 0], teto);
  quadW([-250, FLOOR_Y, BACK_Z], [250, FLOOR_Y, BACK_Z], [250, CEIL_Y, BACK_Z], [-250, CEIL_Y, BACK_Z], [0, 0, 1], parede);
  quadW([SIDE_X, FLOOR_Y, -250], [SIDE_X, FLOOR_Y, 250], [SIDE_X, CEIL_Y, 250], [SIDE_X, CEIL_Y, -250], [1, 0, 0], lateral);
  const [x0, y0, z0] = BOX_MIN, [x1, y1, z1] = BOX_MAX;
  quadW([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], movel); // tampo
  quadW([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], movel); // frente
  quadW([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], movel);
  quadW([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], movel);
}

const VERT = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vColor;
void main() {
  vPos = aPosition;      // a sala é desenhada sem transformações: posição = mundo
  vNormal = aNormal;
  vColor = aVertexColor.rgb;
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vColor;
uniform sampler2D uMask;
uniform vec3 uBulb;
uniform float uBulbH, uN, uA, uW, uH, uPendant, uAmb, uLamp;
uniform float uAin, uSc; // face interna: distância ao eixo e escala no sentido do lado
uniform vec3 uBoxMin, uBoxMax;
const float TAU = 6.28318530718;

void main() {
  vec3 d = vPos - uBulb;              // raio da lâmpada até o ponto
  float dist = length(d);
  float lambert = max(dot(normalize(vNormal), -d / dist), 0.0);

  // Por qual face da luminária o raio sai, e em que ponto dela
  float phi = atan(d.x, d.z);
  if (phi < 0.0) phi += TAU;
  float seg = TAU / uN;
  float th = (floor(phi / seg) + 0.5) * seg;
  float s = dot(d.xz, vec2(sin(th), cos(th)));
  float lit = 0.0;
  if (s > 1e-4) {
    vec2 lado = vec2(cos(th), -sin(th));
    // Face de fora
    vec3 hit = d * (uA / s);
    float h = uBulbH - hit.y;         // altura na luminária (y do mundo cresce para baixo)
    float fora = (h >= 0.0 && h <= uH)
      ? texture2D(uMask, vec2(0.5 + dot(hit.xz, lado) / uW, 1.0 - h / uH)).r
      : (h > uH ? 1.0 - uPendant : uPendant); // ponta aberta deixa a luz sair
    // Face de dentro: com a parede grossa, cada vazado é um túnel, e o raio só passa se
    // atravessar o furo nas duas faces (raios muito inclinados batem na parede do túnel)
    vec3 hit2 = d * (uAin / s);
    float h2 = uBulbH - hit2.y;
    float dentro = (h2 >= 0.0 && h2 <= uH)
      ? texture2D(uMask, vec2(0.5 + dot(hit2.xz, lado) / (uW * uSc), 1.0 - h2 / uH)).r
      : (h2 > uH ? 1.0 - uPendant : uPendant);
    lit = fora * dentro;
  }

  // O aparador também faz sombra
  vec3 inv = 1.0 / (d + vec3(1e-5));
  vec3 t0 = (uBoxMin - uBulb) * inv, t1 = (uBoxMax - uBulb) * inv;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  float tn = max(max(tmin.x, tmin.y), tmin.z), tf = min(min(tmax.x, tmax.y), tmax.z);
  if (tn < tf && tn > 0.0 && tn < 0.995) lit = 0.0;

  float fall = 1.0 / (1.0 + pow(dist / 85.0, 2.0));
  vec3 warm = vec3(1.0, 0.76, 0.48);
  vec3 c = vColor * (uAmb + uLamp * 2.4 * lit * lambert * fall * warm);
  c = c / (1.0 + c * 0.35);             // compressão suave dos claros
  gl_FragColor = vec4(pow(c, vec3(0.9)), 1.0);
}`;

// ---------------------------------------------------------------- câmera

function enquadrar() {
  // Com a janela ainda sem altura (aba escondida, por exemplo) a proporção seria infinita
  perspective(PI / 4.2, max(1, width) / max(1, height), 1, 4000);
  const cy = -(lamp.baseY + lamp.H / 2);
  camera(48, cy - 30, LAMP_Z + 82, 0, cy, LAMP_Z, 0, 1, 0);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  enquadrar();
}

// ---------------------------------------------------------------- painel

const ESTILO = `
  body { margin: 0; overflow: hidden; font-family: system-ui, sans-serif; background: #0d0f12; }
  canvas { display: block; }
  #painel {
    position: absolute; top: 12px; left: 12px; width: 280px; max-height: calc(100vh - 24px);
    overflow-y: auto; padding: 14px 16px 16px; border-radius: 12px; box-sizing: border-box;
    background: rgba(246, 247, 245, 0.94); color: #1b2120; font-size: 12px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35); overscroll-behavior: contain;
  }
  #painel .topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  #painel .marca { font-weight: 800; letter-spacing: .3em; font-size: 11px; color: #2346a8; }
  #painel h1 { margin: 2px 0 4px; font-size: 20px; line-height: 1.1; }
  #painel .sub { margin: 0 0 6px; color: #5d6764; font-size: 12px; line-height: 1.4; }
  #painel h2 { margin: 16px 0 2px; padding-top: 10px; border-top: 1px solid #cfd4d0; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #2346a8; }
  #painel label { display: block; margin: 9px 0 3px; font-weight: 600; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: #5d6764; }
  #painel select { width: 100%; padding: 5px 6px; border-radius: 6px; border: 1px solid #cfd4d0; background: #fff; font: inherit; font-size: 13px; color: inherit; }
  #painel .botoes { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 12px; }
  #painel button { flex: 1 1 auto; padding: 7px 8px; border-radius: 8px; border: 1px solid #cfd4d0; background: #fff; font: inherit; color: inherit; cursor: pointer; }
  #painel button:hover:not(:disabled) { border-color: #2346a8; }
  #painel button:disabled { opacity: .45; cursor: default; }
  #painel button:focus-visible, #painel select:focus-visible, #painel input:focus-visible { outline: 2px solid #2346a8; outline-offset: 1px; }
  #painel button.forte { background: #2346a8; color: #fff; border-color: #2346a8; flex-basis: 100%; }
  #painel button.recolher { flex: none; padding: 2px 9px; font-size: 16px; line-height: 1.2; }
  #painel .resumo { margin-top: 12px; padding-top: 10px; border-top: 1px solid #cfd4d0; line-height: 1.55; }
  #painel .codigo { font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
  #painel .preco { font-size: 24px; font-weight: 700; margin-top: 4px; }
  #painel .nota { color: #5d6764; font-size: 11px; margin-top: 8px; line-height: 1.45; }
  #painel .editor { margin-top: 8px; padding: 10px; border-radius: 10px; background: #e9ece8; }
  #painel .editor canvas { display: block; width: 100%; aspect-ratio: 1; border-radius: 6px; cursor: crosshair; touch-action: none; }
  #painel .editor > label { margin-top: 8px; }
  #painel .editor .linha { display: flex; gap: 8px; align-items: center; }
  #painel .editor .linha select { flex: 1; min-width: 0; }
  #painel .editor .marcar { display: flex; align-items: center; gap: 5px; margin: 0; text-transform: none; letter-spacing: 0; font-size: 12px; color: #1b2120; font-weight: 400; white-space: nowrap; }
  #painel .editor .botoes { margin-top: 8px; }
  #painel .editor .botoes button { flex: 1 1 40%; }
  #painel .editor .nota { margin-top: 6px; }
  #painel .editor .aviso { color: #1b2120; }
  #painel .editor .aviso.alerta { color: #9a3412; font-weight: 600; }
  #painel .editor .ficha { margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: #fff; border-left: 3px solid #b65a3a; line-height: 1.45; }
  #painel .resumo h3 { margin: 12px 0 4px; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #2346a8; }
  #painel .resumo ul { margin: 0; padding-left: 0; list-style: none; line-height: 1.45; }
  #painel .resumo li { margin: 3px 0; }
  #painel .checagem .ok { color: #1f5e3a; }
  #painel .checagem .atencao { color: #8a5a00; }
  #painel .checagem .alerta { color: #9a3412; font-weight: 600; }
  #painel details { margin-top: 8px; }
  #painel summary { cursor: pointer; font-weight: 600; }
  #painel details ul { margin-top: 4px; padding-left: 14px; list-style: disc; color: #5d6764; }
  #painel.recolhido > :not(.topo) { display: none; }
  #painel.recolhido h1 { margin-bottom: 0; }
  @media (max-width: 600px) {
    #painel { width: calc(100vw - 24px); max-height: 52vh; top: auto; bottom: 12px; }
    #painel .editor canvas { max-width: 240px; margin: 0 auto; }
  }
`;

let toqueNoPainel = false;

function criarPainel() {
  createElement("style", ESTILO);
  const painel = createDiv().id("painel");
  painel.mouseOver(() => (sobrePainel = true));
  painel.mouseOut(() => (sobrePainel = false));
  // No celular não há "mouse em cima": um toque no painel não pode girar a câmera
  painel.elt.addEventListener("pointerdown", () => (toqueNoPainel = true));
  window.addEventListener("pointerup", () => (toqueNoPainel = false));
  window.addEventListener("pointercancel", () => (toqueNoPainel = false));

  const topo = createDiv().addClass("topo").parent(painel);
  const titulo = createDiv().parent(topo);
  createDiv("BRALMA").addClass("marca").parent(titulo);
  createElement("h1", "Ateliê de Cobogós").parent(titulo);
  const recolher = createButton("–").addClass("recolher").parent(topo);
  recolher.attribute("aria-label", "Recolher o painel");
  recolher.mousePressed(() => {
    const r = painel.elt.classList.toggle("recolhido");
    recolher.html(r ? "+" : "–");
    recolher.attribute("aria-label", r ? "Abrir o painel" : "Recolher o painel");
  });
  createP("Desenhe um cobogó, veja a luz dele na sala e baixe a luminária para imprimir.").addClass("sub").parent(painel);

  createElement("h2", "O cobogó").parent(painel);
  createElement("label", "Acervo do Nordeste").parent(painel);
  ui.acervo = createSelect().parent(painel);
  ui.acervo.option("Começar de um cobogó histórico…", "");
  for (const [k, v] of Object.entries(ACERVO)) ui.acervo.option(`${v.nome} · ${v.onde.split(", ")[1]}`, k);
  ui.acervo.changed(() => { const k = ui.acervo.value(); if (k) carregarDoAcervo(k); ui.acervo.selected(""); });
  ui.pattern = seletor(painel, "Desenho", PATTERNS, "pattern");
  criarEditor(painel);
  ui.trama = seletor(painel, "Trama dos módulos", TRAMAS, "trama");
  ui.scale = seletor(painel, "Escala do desenho", SCALES, "scale");

  createElement("h2", "A peça").parent(painel);
  ui.shape = seletor(painel, "Formato", SHAPES, "shape");
  ui.size = seletor(painel, "Tamanho", SIZES, "size");
  ui.depth = seletor(painel, "Profundidade da parede", DEPTHS, "depth");
  ui.use = seletor(painel, "Uso", USES, "use", true);
  ui.finish = seletor(painel, "Cor", FINISHES, "finish");
  ui.texture = seletor(painel, "Acabamento", TEXTURES, "texture");

  const b = createDiv().addClass("botoes").parent(painel);
  ui.noite = createButton("Ver de dia").parent(b);
  ui.noite.mousePressed(() => { cfg.night = !cfg.night; ui.noite.html(cfg.night ? "Ver de dia" : "Ver à noite"); });
  createButton("Surpreenda-me").parent(b).mousePressed(sortear);
  createButton("Salvar imagem").parent(b).mousePressed(salvarImagem);
  createButton("Baixar STL para imprimir").addClass("forte").parent(b).mousePressed(baixarSTL);

  ui.resumo = createDiv().addClass("resumo").parent(painel);
  createDiv("Arraste a sala para girar, role para aproximar. A tecla S salva uma imagem.").addClass("nota").parent(painel);
  mostrarEditor();
}

function seletor(painel, rotulo, dict, chave, reenquadrar = false) {
  createElement("label", rotulo).parent(painel);
  const s = createSelect().parent(painel);
  for (const [k, v] of Object.entries(dict)) s.option(v.nome, k);
  s.selected(cfg[chave]);
  s.changed(() => {
    cfg[chave] = s.value();
    rebuild();
    mostrarEditor();
    if (reenquadrar || chave === "size") enquadrar();
  });
  return s;
}

function atualizarPainel() {
  if (!ui.resumo) return;
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const mm = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mm";
  const { ponte, teto } = lamp.impressao;
  const okPonte = ponte >= PONTE_BOA, okTeto = teto <= TETO_SEM_PONTE;
  const linhaPonte = !isFinite(ponte) ? `<li class="ok">Sem vazados: nada a checar.</li>`
    : ponte < PONTE_MIN ? `<li class="alerta">⚠ Ponte mais fina: ${mm(ponte)}. Menos de 2 linhas do bico de ${mm(BICO)}: vai quebrar ou nem sair. Afaste os vazados ou aumente a escala.</li>`
    : ponte < PONTE_BOA ? `<li class="atencao">Ponte mais fina: ${mm(ponte)}. Imprime, mas fica frágil (2 linhas do bico).</li>`
    : `<li class="ok">✓ Ponte mais fina: ${mm(ponte)}${ponte < 3 ? ` (${Math.floor(ponte / BICO)} linhas do bico)` : ""}.</li>`;
  const linhaTeto = teto <= TETO_SEM_PONTE ? `<li class="ok">✓ Maior teto de vazado: ${mm(teto)}. Fecha sem suporte.</li>`
    : teto <= TETO_MAX ? `<li class="atencao">Maior teto de vazado: ${mm(teto)}. Sai como ponte; precisa de boa ventilação.</li>`
    : `<li class="alerta">⚠ Maior teto de vazado: ${mm(teto)}. Pode precisar de suporte. Pontas para cima (gota, ogiva, triângulo) evitam isso.</li>`;
  ui.resumo.html(
    `<div class="codigo">${lamp.codigo}</div>` +
      `${lamp.n} faces · ${lamp.cobogos} cobogós · módulo de ${mm(lamp.modulo[0])}<br>` +
      `Vazado: <b>${round(lamp.vazado * 100)}%</b> do módulo, ${leituraDoVazado(lamp.vazado)}<br>` +
      `≈ ${round(lamp.gramas)} g de PLA · ≈ ${round(lamp.horas)} h de impressão<br>` +
      `<div class="preco">${brl(lamp.preco)}</div>` +
      `<div class="nota">Com kit elétrico (bocal E27). Custos de produção da Bralma; parte deles é estimativa.</div>` +
      `<h3>Impressão</h3><ul class="checagem">${linhaPonte}${linhaTeto}</ul>` +
      `<details><summary>Ficha de impressão</summary><ul>` +
      `<li>PLA, bico de ${mm(BICO)}, camada de 0,2 mm, 210 °C</li>` +
      `<li>3 paredes, 15% de preenchimento</li>` +
      `<li>${lamp.pendant ? "De cabeça para baixo, com o tampo na mesa (o STL já sai assim)" : "Em pé, com a base na mesa"}</li>` +
      `<li>${okPonte && okTeto ? "Sem suporte" : "Suporte só se o fatiador apontar tetos soltos"}</li>` +
      `<li>Para luz difusa na parede, PLA branco leitoso e paredes finas (Wang e Zhou, 2023)</li>` +
      `</ul></details>`
  );
}

function sortear() {
  const pick = (o) => random(Object.keys(o));
  Object.assign(cfg, { shape: pick(SHAPES), pattern: pick(PATTERNS), size: pick(SIZES), scale: pick(SCALES), trama: pick(TRAMAS), depth: pick(DEPTHS), use: pick(USES), finish: pick(FINISHES), texture: pick(TEXTURES) });
  for (const k of ["shape", "pattern", "size", "scale", "trama", "depth", "use", "finish", "texture"]) ui[k].selected(cfg[k]);
  rebuild();
  enquadrar();
  mostrarEditor();
}

// ---------------------------------------------------------------- imagem

function keyPressed() {
  if (document.activeElement && ["SELECT", "INPUT"].includes(document.activeElement.tagName)) return;
  if (key === "s" || key === "S") salvarImagem();
}

function salvarImagem() {
  saveCanvas(`luminaria-cobogo-${lamp.codigo.toLowerCase()}`, "png");
}

// ---------------------------------------------------------------- acervo do Nordeste
// Módulos redesenhados a partir dos estudos de caso de Araújo e Engler (2025),
// "Design e modernidade de cobogós na arquitetura do Nordeste" (Revista Arquitetura
// e Lugar, v. 3, n. 11). São redesenhos livres: os módulos reais medem de 12 a 50 cm,
// e aqui viram módulos de 3,4 a 6 cm numa luminária. Cada um entra no editor como
// ponto de partida e pode ser modificado.

const quadrado = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const reto = (p) => ({ p, c: p.map(() => null) });
const triPraCima = (cx, cy, s) => [[cx - s, cy - s * 0.8], [cx + s, cy - s * 0.8], [cx, cy + s]];

const ACERVO = {
  olinda: {
    nome: "Caixa d'Água de Olinda",
    onde: "Olinda (PE), 1936", autor: "Luiz Nunes",
    material: "Cimento, cascalho e areia, pintado de cal", funcao: "Proteção solar e ventilação",
    nota: "Um dos primeiros cobogós da arquitetura moderna, base da fachada da Caixa d'Água, tombada pelo IPHAN. Módulo de 50 × 50 × 7 cm com furos quadriculares de 3 × 3 cm. Aqui, com menos furos, para caber na escala da luminária.",
    // Um quadrante de 2 × 2 quadradinhos; o giro de 90° completa a grade 4 × 4
    polys: [quadrado(0.525, 0.525, 0.6825, 0.6825), quadrado(0.7325, 0.525, 0.89, 0.6825), quadrado(0.525, 0.7325, 0.6825, 0.89), quadrado(0.7325, 0.7325, 0.89, 0.89)].map(reto),
    sim: "rot4", trama: "igual",
  },
  ufrn: {
    nome: "Faculdade de Odontologia da UFRN",
    onde: "Natal (RN), 1965", autor: "Moacyr Gomes",
    material: "Concreto moldado no local", funcao: "Segunda pele e proteção solar (fachadas oeste e sul)",
    nota: "Trama que imita tijolinhos alternados, em faixas de cerca de 60 cm que ocupam o pé-direito inteiro e reforçam a verticalidade.",
    polys: [0, 1, 2, 3].flatMap((k) => {
      const y0 = 0.11 + 0.21 * k, y1 = y0 + 0.15;
      return k % 2 ? [quadrado(0.11, y0, 0.26, y1), quadrado(0.32, y0, 0.68, y1), quadrado(0.74, y0, 0.89, y1)] : [quadrado(0.11, y0, 0.47, y1), quadrado(0.53, y0, 0.89, y1)];
    }).map(reto),
    sim: "nenhuma", trama: "igual",
  },
  caicara: {
    nome: "Edifício Caiçara",
    onde: "São Luís (MA), 1967", autor: "Construtora Caiçara",
    material: "Concreto", funcao: "Privacidade, luz e ventilação na circulação interna",
    nota: "Primeiro edifício residencial moderno de São Luís. O cobogó tem um furo circular de cerca de 20 cm. Repare no aviso de impressão: o alto de um círculo grande é um teto quase plano.",
    // Losango de lados curvos: com o ponto da curva a 0,207 do lado, vira quase um círculo
    polys: [{ p: [[0.5, 0.16], [0.84, 0.5], [0.5, 0.84], [0.16, 0.5]], c: [[0, 0.207], [0, 0.207], [0, 0.207], [0, 0.207]] }],
    sim: "nenhuma", trama: "igual",
  },
  osorio: {
    nome: "Edifício Osório de Carvalho",
    onde: "Salvador (BA), 1968", autor: "Paulo Ormindo David de Azevedo",
    material: "Concreto", funcao: "Proteção solar e privacidade (fachada poente)",
    nota: "Faixa vertical de cobogós triangulares de abertura pequena no eixo da fachada. Com a ponta para cima, o triângulo se sustenta sozinho na impressão.",
    polys: [triPraCima(0.32, 0.31, 0.13), triPraCima(0.68, 0.31, 0.13), triPraCima(0.32, 0.67, 0.13), triPraCima(0.68, 0.67, 0.13)].map(reto),
    sim: "nenhuma", trama: "igual",
  },
  ufcg: {
    nome: "Bloco administrativo CM da UFCG",
    onde: "Campina Grande (PB), 1977", autor: "Tertuliano Dionísio",
    material: "Concreto aparente", funcao: "Peitoril ventilado (fachadas norte e sul)",
    nota: "Módulo em H de 12 × 12 × 5 cm, assentado alternadamente na horizontal e na vertical: é a trama em xadrez girado 90°. Quatro módulos formam a trama que se repete no painel.",
    polys: [quadrado(0.36, 0.6, 0.64, 0.89)].map(reto),
    sim: "rot2", trama: "xadrez",
  },
  fiep: {
    nome: "Sede da FIEP (cobogós de Athos Bulcão)",
    onde: "Campina Grande (PB), 1978", autor: "Athos Bulcão, com Cydno da Silveira, Amélia Gama e Mônica Vertes",
    material: "Cerâmica natural", funcao: "Segunda pele com ventilação cruzada",
    nota: "Quatro módulos de 30 × 30 × 10 cm com linhas retas paralelas e perpendiculares, articulados num efeito rendado. Aqui, um módulo de frisos girado em 2 × 2 recria a articulação.",
    polys: [
      quadrado(0.14, 0.56, 0.44, 0.62), quadrado(0.14, 0.68, 0.44, 0.74), quadrado(0.14, 0.8, 0.44, 0.86),
      quadrado(0.56, 0.14, 0.62, 0.44), quadrado(0.68, 0.14, 0.74, 0.44), quadrado(0.8, 0.14, 0.86, 0.44),
    ].map(reto),
    sim: "nenhuma", trama: "giro4",
  },
};

function carregarDoAcervo(chave) {
  const a = ACERVO[chave];
  if (!a) return;
  guardar();
  editor.polys = JSON.parse(JSON.stringify(a.polys));
  editor.sim = a.sim;
  editor.atual = [];
  editor.sel = -1;
  editor.origem = chave;
  ui.simetria.selected(a.sim);
  cfg.trama = a.trama;
  ui.trama.selected(a.trama);
  cfg.pattern = "meu";
  ui.pattern.selected("meu");
  rebuild();
  mostrarEditor();
}

function mostrarFicha() {
  if (!ui.ficha) return;
  const a = ACERVO[editor.origem];
  ui.ficha.style("display", a && cfg.pattern === "meu" ? "block" : "none");
  if (!a) return;
  ui.ficha.html(
    `<b>${a.nome}</b><br>${a.onde} · ${a.autor}<br>${a.material}. ${a.funcao}.` +
      `<div class="nota">${a.nota}</div>` +
      `<div class="nota">Redesenho livre a partir de Araújo e Engler (2025).</div>`
  );
}

// ---------------------------------------------------------------- trama e cheios/vazios

// Como o módulo se repete na face: igual, girado em xadrez, espelhado ou girado em 2 × 2
const TRAMAS = {
  igual: { nome: "Repetir o módulo" },
  xadrez: { nome: "Xadrez girado 90°" },
  espelho: { nome: "Espelho alternado" },
  giro4: { nome: "Giro em 2 × 2" },
};
const GIRO4 = [0, 1, 3, 2]; // giro de cada casa do bloco 2 × 2, em quartos de volta

function moduloNaTrama(unidade, r, c) {
  switch (cfg.trama) {
    case "xadrez": return (r + c) % 2 ? unidade.map((h) => rotq(h, 1)) : unidade;
    case "espelho": return c % 2 ? unidade.map(espelhaX) : unidade;
    case "giro4": { const k = GIRO4[(r % 2) * 2 + (c % 2)]; return k ? unidade.map((h) => rotq(h, k)) : unidade; }
    default: return unidade;
  }
}
const variantesDaTrama = (unidade) => cfg.trama === "igual" ? [unidade] : cfg.trama === "espelho" ? [unidade, unidade.map(espelhaX)] : cfg.trama === "xadrez" ? [unidade, unidade.map((h) => rotq(h, 1))] : [0, 1, 2, 3].map((k) => unidade.map((h) => rotq(h, k)));

// Relação de cheios e vazios (Armando de Holanda): fração do módulo que é vazado
function taxaDeVazado(unidade) {
  return constrain(unidade.reduce((s, h) => s + Math.abs(areaPoly(h)), 0), 0, 1);
}
function leituraDoVazado(taxa) {
  if (taxa < 0.15) return "fechado: mais privacidade, sombras pequenas";
  if (taxa < 0.35) return "equilibrado entre luz e privacidade";
  return "aberto: muita luz, sombras grandes";
}

// ---------------------------------------------------------------- checagem de impressão
// Bico de 0,4 mm: uma ponte de cerâmica precisa de pelo menos 2 linhas (0,8 mm), e
// 3 linhas (1,2 mm) é mais segura. Na parede vertical, o alto de cada vazado é impresso
// "no ar": trechos com menos de 45° de inclinação viram pontes (tetos).

// Aqui as contas usam Math.min/Math.max, e não o min()/max() do p5: as distâncias começam em
// Infinity (módulo sem vazados ou com um só), e a validação do p5 recusa Infinity e mais de 2 números.
const BICO = 0.4; // mm
const PONTE_MIN = 2 * BICO, PONTE_BOA = 3 * BICO; // mm
const TETO_SEM_PONTE = 8, TETO_MAX = 20; // mm

function distPontoSegmento(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  const t = L2 ? constrain(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function distanciaEntre(A, B) {
  if (dentro(A[0], B) || dentro(B[0], A)) return 0;
  let m = Infinity;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
    const a0 = A[i], a1 = A[(i + 1) % A.length], b0 = B[j], b1 = B[(j + 1) % B.length];
    if (segmentosCruzam(a0, a1, b0, b1)) return 0;
    m = Math.min(m, distPontoSegmento(a0, b0, b1), distPontoSegmento(b0, a0, a1)); // o min() do p5 aceita só 2 números
  }
  return m;
}

// Maior teto de um vazado (mm), com y para cima na posição de impressão
function tetoDoVazado(poly) {
  const s = Math.sign(areaPoly(poly)) || 1, n = poly.length;
  let maior = 0, corrida = 0;
  for (let i = 0; i < 2 * n; i++) { // duas voltas: um teto pode atravessar o começo do contorno
    const a = poly[i % n], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1];
    const normalY = s > 0 ? -dx : dx; // componente vertical da normal para fora do vazado
    if (normalY > 0 && Math.abs(dy) < Math.abs(dx)) { corrida += Math.abs(dx); maior = Math.max(maior, corrida); }
    else corrida = 0;
  }
  return maior;
}

function checarImpressao(unidade, tw, th, pendant) {
  const W = tw * 10, Hm = th * 10; // módulo em mm
  const emMM = (h) => h.map(([u, v]) => [u * W, v * Hm]);
  const furos = unidade.map(emMM);
  let ponte = Infinity;
  for (let i = 0; i < furos.length; i++) for (let j = i + 1; j < furos.length; j++) ponte = Math.min(ponte, distanciaEntre(furos[i], furos[j]));
  // Entre módulos vizinhos, a ponte é a soma das bordas dos dois lados
  let borda = Infinity;
  for (const f of furos) for (const [x, y] of f) borda = Math.min(borda, x, W - x, y, Hm - y);
  ponte = Math.min(ponte, 2 * borda);
  // O pendente é impresso de cabeça para baixo: o que era teto vira chão e vice-versa
  let teto = 0;
  for (const variante of variantesDaTrama(unidade)) for (const h of variante) {
    const p = emMM(h).map(([x, y]) => [x, pendant ? Hm - y : y]);
    teto = Math.max(teto, tetoDoVazado(p));
  }
  return { ponte: furos.length ? ponte : Infinity, teto };
}

// ---------------------------------------------------------------- editor (interface)
// Clicar fora dos vazados começa um vazado novo; clicar num vazado o seleciona.
// No vazado selecionado: os pontos brancos são os cantos (arrastar move; dois cliques
// apagam) e os pontos azuis ficam no meio de cada lado (arrastar curva; dois cliques
// endireitam).

const RAIO_ALVO = 9; // px: distância para pegar um ponto com o mouse ou o dedo

function criarEditor(painel) {
  const caixa = createDiv().addClass("editor").parent(painel);
  ui.editor = caixa;
  const tela = createElement("canvas").parent(caixa);
  ui.tela = tela.elt;
  ui.tela.setAttribute("aria-label", "Editor do módulo do cobogó");
  ui.ficha = createDiv("").addClass("ficha").parent(caixa);

  createElement("label", "Simetria").parent(caixa);
  const linha = createDiv().addClass("linha").parent(caixa);
  const sim = createSelect().parent(linha);
  sim.attribute("aria-label", "Simetria");
  for (const [k, v] of Object.entries(SIMETRIAS)) sim.option(v.nome, k);
  sim.selected(editor.sim);
  sim.changed(() => { guardar(); editor.sim = sim.value(); desenhoMudou(); });
  ui.simetria = sim;

  const marcar = createElement("label").addClass("marcar").parent(linha);
  const enc = createElement("input").attribute("type", "checkbox").parent(marcar);
  enc.elt.checked = editor.encaixe;
  marcar.child(createSpan("Grade"));
  enc.elt.addEventListener("change", () => { editor.encaixe = enc.elt.checked; desenharEditor(); });

  const b = createDiv().addClass("botoes").parent(caixa);
  ui.btFechar = createButton("Fechar vazado").parent(b).mousePressed(fecharVazado);
  ui.btApagar = createButton("Apagar vazado").parent(b).mousePressed(apagarVazado);
  ui.btDesfazer = createButton("Desfazer").parent(b).mousePressed(desfazer);
  createButton("Limpar").parent(b).mousePressed(() => {
    if (!editor.polys.length && !editor.atual.length) return;
    guardar(); editor.polys = []; editor.atual = []; editor.sel = -1; editor.origem = null; desenhoMudou();
  });
  ui.aviso = createDiv("").addClass("nota aviso").parent(caixa);
  ui.ajuda = createDiv("").addClass("nota").parent(caixa);

  ui.tela.addEventListener("pointerdown", aoApertar);
  ui.tela.addEventListener("pointermove", aoMover);
  ui.tela.addEventListener("pointerup", aoSoltar);
  ui.tela.addEventListener("pointercancel", aoSoltar);
  ui.tela.addEventListener("pointerleave", () => { if (!editor.arraste) { ui.mouseEditor = null; ui.alvo = null; desenharEditor(); } });
  ui.tela.addEventListener("dblclick", aoDuploClique);
  ui.tela.addEventListener("contextmenu", (ev) => ev.preventDefault());
  new ResizeObserver(() => desenharEditor()).observe(ui.tela);
}

// ---- coordenadas e alvos

function coordenadas(ev) {
  const r = ui.tela.getBoundingClientRect();
  if (!r.width || !r.height) return null; // editor escondido
  return [(ev.clientX - r.left) / r.width, 1 - (ev.clientY - r.top) / r.height];
}
const encaixar = ([u, v]) => editor.encaixe ? [round(u * GRADE) / GRADE, round(v * GRADE) / GRADE] : [u, v];
const limitar01 = ([u, v]) => [constrain(u, 0, 1), constrain(v, 0, 1)];

// O que está sob o mouse: um canto, o ponto de curva de um lado, ou o interior de um vazado
function alvoEm(pt) {
  if (editor.sel >= editor.polys.length) editor.sel = -1; // seleção de um vazado que já não existe
  const tol = RAIO_ALVO / (ui.tela.clientWidth || 200);
  const perto = (q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < tol;
  const ordem = editor.sel >= 0 ? [editor.sel, ...editor.polys.keys()].filter((i, k, a) => a.indexOf(i) === k) : [...editor.polys.keys()];
  // Os pontos de curva só aparecem (e só se pegam) no vazado selecionado
  if (editor.sel >= 0) {
    const v = editor.polys[editor.sel], s = Math.sign(areaPoly(v.p)) || 1;
    for (let k = 0; k < v.p.length; k++)
      if (perto(pontoDaCurva(v.p[k], v.p[(k + 1) % v.p.length], v.c[k], s))) return { tipo: "curva", i: editor.sel, k };
  }
  for (const i of ordem) {
    const v = editor.polys[i];
    for (let k = 0; k < v.p.length; k++) if (perto(v.p[k])) return { tipo: "canto", i, k };
  }
  for (const i of ordem) if (dentro(pt, contornoDoVazado(editor.polys[i]))) return { tipo: "vazado", i };
  return null;
}

// ---- mouse e toque

function aoApertar(ev) {
  ev.preventDefault();
  const c = coordenadas(ev);
  if (ev.button === 2 || !c) return; // botão direito: nada
  const pt = limitar01(c);
  const a = editor.atual;

  // Desenhando um vazado: cada clique é um canto; clicar no primeiro fecha
  if (a.length) {
    const q = encaixar(pt), tol = RAIO_ALVO / ui.tela.clientWidth;
    if (a.length >= 3 && Math.hypot(pt[0] - a[0][0], pt[1] - a[0][1]) < tol * 1.4) return fecharVazado();
    const u = a[a.length - 1];
    if (Math.hypot(q[0] - u[0], q[1] - u[1]) > 1e-3) a.push(q);
    return desenharEditor();
  }

  const alvo = alvoEm(pt);
  if (alvo && (alvo.tipo === "canto" || alvo.tipo === "curva")) {
    editor.sel = alvo.i;
    editor.arraste = { ...alvo, inicio: pt, moveu: false };
    ui.tela.setPointerCapture(ev.pointerId);
  } else if (alvo) {
    editor.sel = alvo.i; // só seleciona
  } else {
    editor.sel = -1; // fora de tudo: começa um vazado novo
    a.push(encaixar(pt));
  }
  atualizarBotoes();
  desenharEditor();
}

function aoMover(ev) {
  const c = coordenadas(ev);
  if (!c) return;
  const pt = limitar01(c);
  ui.mouseEditor = encaixar(pt);
  const d = editor.arraste;
  if (d) {
    if (!d.moveu) {
      if (Math.hypot(pt[0] - d.inicio[0], pt[1] - d.inicio[1]) < 0.01) return;
      guardar(); // só entra no histórico se o ponto de fato saiu do lugar
      d.moveu = true;
    }
    const v = editor.polys[d.i];
    if (d.tipo === "canto") {
      // Mover um canto não deve mexer na curva dos lados vizinhos: ela acompanha o lado
      v.p[d.k] = encaixar(pt);
    } else {
      const s = Math.sign(areaPoly(v.p)) || 1;
      v.c[d.k] = lado(curvaDoPonto(v.p[d.k], v.p[(d.k + 1) % v.p.length], pt, s));
    }
    reconstruirAosPoucos();
  } else {
    ui.alvo = editor.atual.length ? null : alvoEm(pt);
    ui.tela.style.cursor = ui.alvo && ui.alvo.tipo !== "vazado" ? "grab" : ui.alvo ? "pointer" : "crosshair";
  }
  desenharEditor();
}

function aoSoltar() {
  const d = editor.arraste;
  editor.arraste = null;
  if (d && d.moveu) desenhoMudou();
}

function aoDuploClique(ev) {
  ev.preventDefault();
  if (editor.atual.length) return fecharVazado();
  const c = coordenadas(ev);
  if (!c) return;
  const alvo = alvoEm(limitar01(c));
  if (!alvo) return;
  const v = editor.polys[alvo.i];
  if (alvo.tipo === "curva" && lado(v.c[alvo.k])) {
    guardar(); v.c[alvo.k] = null; desenhoMudou(); // endireita o lado
  } else if (alvo.tipo === "canto") {
    if (v.p.length <= 3) return mostrarAviso("Um vazado precisa de pelo menos 3 cantos. Para tirá-lo, use Apagar vazado.");
    guardar();
    v.p.splice(alvo.k, 1);
    v.c.splice(alvo.k, 1); // o lado que saía do canto apagado some
    v.c[(alvo.k - 1 + v.c.length) % v.c.length] = null; // e o lado novo começa reto
    desenhoMudou();
  }
}

// Durante o arraste, refaz a luminária no máximo a cada 120 ms
function reconstruirAosPoucos() {
  const agora = performance.now();
  if (cfg.pattern !== "meu" || agora - (ui.ultimaReconstrucao || 0) < 120) return;
  ui.ultimaReconstrucao = agora;
  rebuild();
}

// ---- comandos

function guardar() {
  historico.push(JSON.stringify({ polys: editor.polys, sim: editor.sim }));
  if (historico.length > 60) historico.shift();
}

function fecharVazado() {
  const a = editor.atual;
  editor.atual = [];
  if (a.length >= 3 && Math.abs(areaPoly(a)) > 1e-4) {
    guardar();
    editor.polys.push({ p: a, c: a.map(() => null) });
    editor.sel = editor.polys.length - 1;
  } else if (a.length) {
    mostrarAviso("Vazado descartado: precisa de pelo menos 3 cantos que não estejam em linha.");
  }
  desenhoMudou();
}

function apagarVazado() {
  if (editor.sel < 0) return;
  guardar();
  editor.polys.splice(editor.sel, 1);
  editor.sel = -1;
  desenhoMudou();
}

function desfazer() {
  if (editor.atual.length) { editor.atual.pop(); return desenharEditor(); }
  const ultimo = historico.pop();
  if (!ultimo) return;
  const h = JSON.parse(ultimo);
  editor.polys = h.polys;
  editor.sim = h.sim;
  ui.simetria.selected(h.sim);
  editor.sel = Math.min(editor.sel, editor.polys.length - 1);
  desenhoMudou();
}

function desenhoMudou() {
  if (cfg.pattern === "meu") rebuild();
  desenharEditor();
}

function mostrarEditor() {
  if (!ui.editor) return;
  ui.editor.style("display", cfg.pattern === "meu" ? "block" : "none");
  mostrarFicha();
  desenharEditor();
}

function mostrarAviso(texto) {
  ui.avisoTemporario = texto;
  clearTimeout(ui.avisoTimer);
  ui.avisoTimer = setTimeout(() => { ui.avisoTemporario = null; desenharEditor(); }, 3500);
  desenharEditor();
}

function atualizarBotoes() {
  if (!ui.btFechar) return;
  ui.btFechar.elt.disabled = editor.atual.length < 3;
  ui.btApagar.elt.disabled = editor.sel < 0 || !!editor.atual.length;
  ui.btDesfazer.elt.disabled = !editor.atual.length && !historico.length;
}

// ---- verificação: dois vazados que se cruzam deixam a malha com falhas

function segmentosCruzam(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
function dentro(pt, poly) {
  let d = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
function furosSeCruzam(furos) {
  for (let i = 0; i < furos.length; i++) for (let j = i + 1; j < furos.length; j++) {
    const A = furos[i], B = furos[j];
    if (dentro(A[0], B) || dentro(B[0], A)) return true;
    for (let a = 0; a < A.length; a++) for (let b = 0; b < B.length; b++)
      if (segmentosCruzam(A[a], A[(a + 1) % A.length], B[b], B[(b + 1) % B.length])) return true;
  }
  for (const P of furos) for (let a = 0; a < P.length; a++) for (let b = a + 2; b < P.length; b++) {
    if (a === 0 && b === P.length - 1) continue;
    if (segmentosCruzam(P[a], P[(a + 1) % P.length], P[b], P[(b + 1) % P.length])) return true; // vazado torto
  }
  return false;
}

// ---- desenho do editor

function desenharEditor() {
  const tela = ui.tela;
  if (!tela || cfg.pattern !== "meu") return;
  if (editor.sel >= editor.polys.length) editor.sel = -1;
  atualizarBotoes();
  const dpr = window.devicePixelRatio || 1, S = tela.clientWidth;
  if (!S) return;
  if (tela.width !== round(S * dpr)) { tela.width = round(S * dpr); tela.height = round(S * dpr); }
  const g = tela.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const X = (u) => u * S, Y = (v) => (1 - v) * S;
  const caminho = (poly) => { g.beginPath(); poly.forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v)))); g.closePath(); };
  const bolinha = ([u, v], r, preenche, contorno) => {
    g.beginPath(); g.arc(X(u), Y(v), r, 0, TWO_PI);
    g.fillStyle = preenche; g.fill();
    if (contorno) { g.strokeStyle = contorno; g.lineWidth = 1.5; g.stroke(); }
  };
  const alvo = ui.alvo, d = editor.arraste;
  const ehAlvo = (tipo, i, k) => (d && d.tipo === tipo && d.i === i && d.k === k) || (alvo && alvo.tipo === tipo && alvo.i === i && alvo.k === k);

  // Cerâmica, moldura e grade
  g.fillStyle = FINISHES[cfg.finish].hex;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = "rgba(0,0,0,.35)"; g.setLineDash([4, 4]); g.lineWidth = 1;
  g.strokeRect(X(M), Y(1 - M), X(1 - 2 * M), X(1 - 2 * M));
  g.setLineDash([]);
  if (editor.encaixe) {
    g.fillStyle = "rgba(0,0,0,.28)";
    for (let i = 0; i <= GRADE; i++) for (let j = 0; j <= GRADE; j++) g.fillRect(X(i / GRADE) - 1, Y(j / GRADE) - 1, 2, 2);
  }

  // Vazados (com as cópias da simetria)
  const furos = furosDoEditor(M);
  g.fillStyle = "#16181b";
  for (const f of furos) { caminho(f); g.fill(); }

  // Contorno dos vazados desenhados; o selecionado em azul, com cantos e pontos de curva
  editor.polys.forEach((v, i) => {
    const sel = i === editor.sel, cont = contornoDoVazado(v);
    caminho(cont);
    g.strokeStyle = sel ? "#5b84f0" : alvo && alvo.i === i ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.7)";
    g.lineWidth = sel ? 2.5 : 1.5;
    g.stroke();
    if (!sel) { v.p.forEach((q, k) => bolinha(q, ehAlvo("canto", i, k) ? 4.5 : 2.5, "#fff")); return; }
    const s = Math.sign(areaPoly(v.p)) || 1;
    v.p.forEach((q, k) => {
      const K = pontoDaCurva(q, v.p[(k + 1) % v.p.length], v.c[k], s);
      const curvo = !!lado(v.c[k]);
      bolinha(K, ehAlvo("curva", i, k) ? 6.5 : 4.5, curvo ? "#5b84f0" : "rgba(91,132,240,.55)", "#fff");
    });
    v.p.forEach((q, k) => bolinha(q, ehAlvo("canto", i, k) ? 7 : 5, "#fff", "#2346a8"));
  });

  // Vazado em construção
  const a = editor.atual;
  if (a.length) {
    g.strokeStyle = "#5b84f0"; g.lineWidth = 2;
    g.beginPath();
    a.forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))));
    if (ui.mouseEditor) g.lineTo(X(ui.mouseEditor[0]), Y(ui.mouseEditor[1]));
    g.stroke();
    for (const q of a) bolinha(q, 4, "#5b84f0", "#fff");
    if (a.length >= 3) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(X(a[0][0]), Y(a[0][1]), 9, 0, TWO_PI); g.stroke(); }
  }

  // Avisos e ajuda conforme o momento
  const cruzam = furos.length && furosSeCruzam(furos);
  ui.aviso.html(
    ui.avisoTemporario ||
      (!furos.length ? "Ainda não há vazados: a luminária sai fechada."
        : cruzam ? "⚠ Há vazados que se cruzam ou se tocam. A peça pode sair com falhas: afaste-os, mude a simetria ou endireite um lado."
        : `${furos.length} ${furos.length === 1 ? "vazado" : "vazados"} por módulo · ${round(taxaDeVazado(furos) * 100)}% vazado.`)
  );
  ui.aviso.elt.classList.toggle("alerta", !!cruzam || !!ui.avisoTemporario);
  ui.ajuda.html(
    a.length ? "Clique para marcar os cantos. Clique no primeiro ponto (ou dê dois cliques) para fechar o vazado."
      : editor.sel >= 0 ? "Arraste os <b>pontos brancos</b> para mover os cantos e os <b>azuis</b> para curvar os lados. Dois cliques num ponto: apaga o canto ou endireita o lado."
      : "Clique fora dos vazados para começar um novo. Clique num vazado para editá-lo."
  );
}

// ---------------------------------------------------------------- STL para impressão
// Converte a malha da luminária em STL binário, em milímetros, com Z para cima e a
// placa (base ou tampo) apoiada na mesa da impressora.

function baixarSTL() {
  const g = lampGeo, V = g.vertices, N = g.vertexNormals || [];
  let F = g.faces && g.faces.length ? g.faces : null;
  if (!F) { F = []; for (let i = 0; i + 2 < V.length; i += 3) F.push([i, i + 1, i + 2]); }

  // Cena: cm, y para baixo, luminária em z = LAMP_Z. Impressão: mm, z para cima.
  // As duas trocas de eixo são rotações (não espelham a peça).
  const { pendant, baseY, H } = lamp;
  const pos = (v) => {
    let x = v.x, y = v.z - LAMP_Z, z = -v.y - baseY;
    if (pendant) { y = -y; z = H - z; } // pendente de cabeça para baixo: o tampo vai para a mesa
    return [x * 10, y * 10, z * 10];
  };
  const dir = (n) => { let x = n.x, y = n.z, z = -n.y; if (pendant) { y = -y; z = -z; } return [x, y, z]; };

  const buf = new ArrayBuffer(84 + F.length * 50), dv = new DataView(buf);
  const titulo = `Atelie de Cobogos ${lamp.codigo} mm`;
  for (let i = 0; i < Math.min(80, titulo.length); i++) dv.setUint8(i, titulo.charCodeAt(i) & 0x7f);
  let o = 84, n = 0;
  for (const [ia, ib, ic] of F) {
    let A = pos(V[ia]), B = pos(V[ib]), Cc = pos(V[ic]);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]];
    let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0];
    const L = Math.hypot(nx, ny, nz);
    if (L < 1e-9) continue; // triângulo degenerado
    nx /= L; ny /= L; nz /= L;
    // A ordem dos vértices define o lado de fora: confere com as normais da malha
    if (N[ia] && N[ib] && N[ic]) {
      const r = [dir(N[ia]), dir(N[ib]), dir(N[ic])].reduce((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]], [0, 0, 0]);
      if (r[0] * nx + r[1] * ny + r[2] * nz < 0) { [B, Cc] = [Cc, B]; nx = -nx; ny = -ny; nz = -nz; }
    }
    for (const f of [nx, ny, nz, ...A, ...B, ...Cc]) { dv.setFloat32(o, f, true); o += 4; }
    dv.setUint16(o, 0, true); o += 2;
    n++;
  }
  dv.setUint32(80, n, true);
  const blob = new Blob([buf.slice(0, 84 + n * 50)], { type: "model/stl" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `cobogo-${lamp.codigo.toLowerCase()}.stl`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return n;
}
