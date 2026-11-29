// sala.js — a casa onde a luminária é vista, e o shader da luz (usa p5)
//
// Uma sala brutalista e modernista, com urban jungle: teto de concreto em grelha, parede de
// concreto com marcas de fôrma, piso de tábuas, aparador de madeira, sofá de veludo, plantas.
// A parede da esquerda é de cobogó, com o MESMO desenho e a mesma trama da luminária, em escala
// de arquitetura (módulos de 24 cm). Atrás dela, um jardim.
//
// O p5 não projeta sombras: a luz é calculada por um shader próprio, em cada ponto da sala.
//  - Luminária: o raio que vem da lâmpada é testado contra a máscara do desenho, nas faces de
//    fora e de dentro (o vazado é um túnel); com PLA translúcido, parte da luz atravessa a parede.
//  - Sol (de dia) e luar (à noite): o raio que vai do ponto até o sol cruza o plano da parede de
//    cobogó; uma máscara de 2 × 2 módulos diz se ali há furo, nas duas faces da parede.
// Assim o mesmo cobogó desenha a luz duas vezes: a da luminária à noite e a do sol de dia.

const LAMP_Z = Malha.LAMP_Z;
const PISO_Y = 75, TETO_Y = -170; // cm, y para baixo (o aparador tem 75 cm)
const FUNDO_Z = -45, FRENTE_Z = 260, DIREITA_X = 230;
const APARADOR_MIN = [-55, 0, -45], APARADOR_MAX = [55, 75, 11];
// Parede de cobogó: face de dentro em x = PAREDE_X, de PAREDE_Z0 até PAREDE_Z0 + colunas × módulo
const PAREDE = { x: -80, z0: FUNDO_Z, modulo: 24, e: 7, linhas: 10, colunas: 12 };
// Direção até o sol: quase de frente para a parede de cobogó (de fora para dentro), alto e um
// pouco de lado. Muito inclinado, o raio bate na parede do túnel e quase nada passa.
const SOL = (() => { const v = [-0.86, -0.42, 0.28], L = Math.hypot(...v); return v.map((x) => x / L); })();

// ------------------------------------------------------------ construtor de geometria

// Junta triângulos com cor e normal por vértice e entrega um p5.Geometry montado direto
// (buildGeometry é lento e estoura a pilha com muitos triângulos). A cor tem alfa: 1 para o
// interior e 0,5 para o jardim lá fora, que o shader trata como paisagem.
class Obra {
  constructor() { this.v = []; this.n = []; this.c = []; }
  tri(a, b, c, cor, n, alfa = 1) {
    const k = [cor[0] / 255, cor[1] / 255, cor[2] / 255, alfa];
    this.v.push(a, b, c);
    this.n.push(n, n, n);
    this.c.push(...k, ...k, ...k);
  }
  quad(a, b, c, d, cor, n, alfa = 1) { this.tri(a, b, c, cor, n, alfa); this.tri(a, c, d, cor, n, alfa); }
  // Caixa alinhada aos eixos (y para baixo: a face de cima tem normal −y)
  caixa(x0, y0, z0, x1, y1, z1, cor, alfa = 1) {
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cor, [0, -1, 0], alfa);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cor, [0, 1, 0], alfa);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cor, [0, 0, 1], alfa);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cor, [0, 0, -1], alfa);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cor, [-1, 0, 0], alfa);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cor, [1, 0, 0], alfa);
  }
  // Tronco de cone vertical (vaso), com tampo; raios diferentes em x e z para a mesa oval
  cilindro(cx, cz, yTopo, yBase, rTopo, rBase, seg, cor, elipse = 1, tampa = cor) {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * 2 * Math.PI, a1 = ((i + 1) / seg) * 2 * Math.PI, am = (a0 + a1) / 2;
      const p = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * elipse];
      this.quad(p(a0, rTopo, yTopo), p(a1, rTopo, yTopo), p(a1, rBase, yBase), p(a0, rBase, yBase), cor, [Math.cos(am), 0, Math.sin(am)]);
      this.tri([cx, yTopo, cz], p(a1, rTopo, yTopo), p(a0, rTopo, yTopo), tampa, [0, -1, 0]);
    }
  }
  // Folha: contorno 2D (comprimento ao longo de "eixo"), curvada para baixo, com as duas faces
  folha(base, eixo, largura, comprimento, cor, recortada, cai = 0.25, alfa = 1) {
    const L = Math.hypot(...eixo), D = eixo.map((x) => x / L);
    let W = [D[2], 0, -D[0]]; const lw = Math.hypot(...W) || 1; W = W.map((x) => x / lw);
    let N = [W[1] * D[2] - W[2] * D[1], W[2] * D[0] - W[0] * D[2], W[0] * D[1] - W[1] * D[0]];
    if (N[1] > 0) N = N.map((x) => -x); // a face de cima olha para cima (y negativo)
    const n = 14, lado = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.8) * (1 - 0.35 * t) * largura / 2;
      if (recortada && i > 1 && i < n - 1 && i % 2 === 0) w *= 0.45; // fendas da costela-de-adão
      lado.push([t, w]);
    }
    const contorno = [...lado.map(([t, w]) => [t, w]), ...lado.slice(1, -1).reverse().map(([t, w]) => [t, -w])];
    const para3d = ([t, w], desloc) => [0, 1, 2].map((k) => base[k] + D[k] * t * comprimento + W[k] * w + N[k] * (desloc - cai * comprimento * t * t));
    const idx = earcut(contorno.flat(), null, 2);
    const menos = N.map((x) => -x);
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [contorno[idx[i]], contorno[idx[i + 1]], contorno[idx[i + 2]]];
      this.tri(para3d(a, 0.05), para3d(b, 0.05), para3d(c, 0.05), cor, N, alfa);
      this.tri(para3d(a, -0.05), para3d(c, -0.05), para3d(b, -0.05), cor, menos, alfa);
    }
  }
  // Haste fina entre dois pontos (duas faces)
  haste(a, b, cor, larg = 0.8) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1;
    let w = [d[2], 0, -d[0]]; const lw = Math.hypot(...w) || 1; w = w.map((x) => (x / lw) * larg);
    const n = [0, -1, 0];
    this.quad([a[0] - w[0], a[1], a[2] - w[2]], [a[0] + w[0], a[1], a[2] + w[2]], [b[0] + w[0], b[1], b[2] + w[2]], [b[0] - w[0], b[1], b[2] - w[2]], cor, n);
  }
  // Os triângulos de uma malha pronta ({ a, b, c, n }), com uma cor só
  malha(tris, cor) { for (const t of tris) this.tri(t.a, t.b, t.c, cor, t.n); }
  geometria(nome) {
    const g = new p5.Geometry(1, 1);
    g.gid = `${nome}-${++Obra.contador}`;
    for (let i = 0; i < this.v.length; i++) {
      const p = this.v[i], n = this.n[i];
      g.vertices.push(new p5.Vector(p[0], p[1], p[2]));
      g.vertexNormals.push(new p5.Vector(n[0], n[1], n[2]));
    }
    for (let i = 0; i < this.v.length; i += 3) g.faces.push([i, i + 1, i + 2]);
    g.vertexColors = this.c;
    return g;
  }
}
Obra.contador = 0;

// Sorteio com semente: a casa sai sempre igual
function sorteador(semente) {
  let s = semente >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const variar = (cor, R, q) => cor.map((x) => Math.max(0, Math.min(255, x + (R() - 0.5) * q)));

// ------------------------------------------------------------ plantas

const VERDES = [[52, 92, 48], [64, 108, 56], [43, 78, 42], [74, 118, 60], [38, 70, 40]];

function vaso(o, x, z, r, h, cor) {
  o.cilindro(x, z, PISO_Y - h, PISO_Y, r, r * 0.78, 20, cor, 1, [58, 44, 32]);
  return PISO_Y - h + 2; // altura da terra
}
function costelaDeAdao(o, x, z, R, escala = 1) {
  const terra = vaso(o, x, z, 12, 30, [178, 172, 162]);
  for (let i = 0; i < 11; i++) {
    const az = R() * 2 * Math.PI, alt = (40 + R() * 70) * escala, longe = (14 + R() * 26) * escala;
    const ponta = [x + Math.cos(az) * longe, terra - alt, z + Math.sin(az) * longe];
    o.haste([x, terra, z], ponta, [70, 96, 52]);
    const dir = [Math.cos(az) * 0.9, -0.15 + R() * 0.3, Math.sin(az) * 0.9];
    o.folha(ponta, dir, (20 + R() * 10) * escala, (26 + R() * 12) * escala, variar(VERDES[i % VERDES.length], R, 18), true, 0.3);
  }
}
function aveDoParaiso(o, x, z, R) {
  const terra = vaso(o, x, z, 13, 34, [96, 92, 88]);
  for (let i = 0; i < 9; i++) {
    const az = R() * 2 * Math.PI, alt = 70 + R() * 70, longe = 4 + R() * 16;
    const ponta = [x + Math.cos(az) * longe, terra - alt, z + Math.sin(az) * longe];
    o.haste([x, terra, z], ponta, [80, 104, 60], 0.6);
    o.folha(ponta, [Math.cos(az) * 0.35, -1, Math.sin(az) * 0.35], 13 + R() * 5, 42 + R() * 14, variar(VERDES[(i + 2) % VERDES.length], R, 16), false, 0.12);
  }
}
// Jiboia pendente: ramos que caem de um vaso suspenso
function jiboia(o, x, y, z, R, ramos = 5, comprimento = 90) {
  o.cilindro(x, z, y - 12, y, 9, 7, 16, [196, 186, 170], 1, [58, 44, 32]);
  for (let k = 0; k < ramos; k++) {
    const az = (k / ramos) * 2 * Math.PI + R();
    let p = [x + Math.cos(az) * 7, y - 10, z + Math.sin(az) * 7];
    const passos = Math.floor((comprimento * (0.6 + R() * 0.5)) / 7);
    for (let i = 0; i < passos; i++) {
      const q = [p[0] + Math.cos(az) * (i < 3 ? 2.5 : 0.4) + (R() - 0.5) * 1.5, p[1] + 7, p[2] + Math.sin(az) * (i < 3 ? 2.5 : 0.4) + (R() - 0.5) * 1.5];
      o.haste(p, q, [76, 104, 54], 0.35);
      const lado = i % 2 ? 1 : -1;
      o.folha(q, [Math.cos(az + lado * 1.2), -0.2, Math.sin(az + lado * 1.2)], 5.5, 7, variar([70, 120, 58], R, 30), false, 0.15);
      p = q;
    }
  }
}
function plantinha(o, x, y, z, R) {
  o.cilindro(x, z, y - 9, y, 5, 4, 14, [186, 92, 64], 1, [58, 44, 32]);
  for (let i = 0; i < 7; i++) {
    const az = R() * 2 * Math.PI;
    o.folha([x, y - 8, z], [Math.cos(az), -0.6 - R() * 0.6, Math.sin(az)], 4 + R() * 2, 8 + R() * 4, variar(VERDES[i % VERDES.length], R, 20), false, 0.2);
  }
}

// ------------------------------------------------------------ a casa

function construirCenario() {
  const o = new Obra(), R = sorteador(1929);

  // Piso de tábuas (ao longo de x), cada fiada com emendas desencontradas
  for (let z = FUNDO_Z, f = 0; z < FRENTE_Z; z += 14, f++) {
    let x = PAREDE.x - 1 - R() * 60;
    while (x < DIREITA_X) {
      const x1 = Math.min(DIREITA_X, x + 70 + R() * 90), z1 = Math.min(FRENTE_Z, z + 13.7);
      o.quad([Math.max(x, PAREDE.x), PISO_Y, z], [x1, PISO_Y, z], [x1, PISO_Y, z1], [Math.max(x, PAREDE.x), PISO_Y, z1], variar([146, 96, 58], R, 34), [0, -1, 0]);
      x = x1;
    }
  }
  // Teto de concreto em grelha (caixotões), com vigas de 14 cm
  o.quad([PAREDE.x, TETO_Y, FRENTE_Z], [DIREITA_X, TETO_Y, FRENTE_Z], [DIREITA_X, TETO_Y, FUNDO_Z], [PAREDE.x, TETO_Y, FUNDO_Z], [168, 164, 156], [0, 1, 0]);
  for (let x = PAREDE.x + 30; x < DIREITA_X; x += 61) o.caixa(x - 4, TETO_Y, FUNDO_Z, x + 4, TETO_Y + 14, FRENTE_Z, variar([176, 172, 164], R, 10));
  for (let z = FUNDO_Z + 30; z < FRENTE_Z; z += 61) o.caixa(PAREDE.x, TETO_Y, z - 4, DIREITA_X, TETO_Y + 14, z + 4, variar([176, 172, 164], R, 10));
  // Viga sobre a parede de cobogó e pilar na ponta dela
  const topoCobogo = PISO_Y - PAREDE.linhas * PAREDE.modulo, fimCobogo = PAREDE.z0 + PAREDE.colunas * PAREDE.modulo;
  o.caixa(PAREDE.x - PAREDE.e, TETO_Y, FUNDO_Z, PAREDE.x + 2, topoCobogo, FRENTE_Z, [182, 177, 168]);
  o.caixa(PAREDE.x - PAREDE.e, topoCobogo, fimCobogo, PAREDE.x + 2, PISO_Y, FRENTE_Z, [176, 171, 162]);
  // Paredes de concreto com marcas de fôrma (tábuas horizontais de 15 cm)
  for (let y = PISO_Y; y > TETO_Y; y -= 15) {
    const y1 = Math.max(TETO_Y, y - 15);
    o.quad([PAREDE.x, y, FUNDO_Z], [DIREITA_X, y, FUNDO_Z], [DIREITA_X, y1, FUNDO_Z], [PAREDE.x, y1, FUNDO_Z], variar([170, 166, 158], R, 14), [0, 0, 1]);
    o.quad([DIREITA_X, y, FUNDO_Z], [DIREITA_X, y, FRENTE_Z], [DIREITA_X, y1, FRENTE_Z], [DIREITA_X, y1, FUNDO_Z], variar([166, 162, 154], R, 14), [-1, 0, 0]);
    o.quad([DIREITA_X, y, FRENTE_Z], [PAREDE.x, y, FRENTE_Z], [PAREDE.x, y1, FRENTE_Z], [DIREITA_X, y1, FRENTE_Z], variar([166, 162, 154], R, 14), [0, 0, -1]);
  }

  // Aparador de madeira (meados do século): corpo, gavetas e pés
  const teca = [138, 84, 46];
  o.caixa(-55, 0, -44, 55, 54, 10, teca);
  for (const xg of [-18.5, 18.5]) o.quad([xg - 0.4, 3, 10.05], [xg + 0.4, 3, 10.05], [xg + 0.4, 51, 10.05], [xg - 0.4, 51, 10.05], [70, 40, 22], [0, 0, 1]);
  for (const [xp, zp] of [[-50, -39], [50, -39], [-50, 5], [50, 5]]) o.caixa(xp - 1.6, 54, zp - 1.6, xp + 1.6, PISO_Y, zp + 1.6, [96, 58, 32]);
  // Livros e uma plantinha sobre o aparador (longe da luminária)
  let xl = 30;
  while (xl < 52) { const w = 1.8 + R() * 2.2, h = 17 + R() * 9; o.caixa(xl, -h, -30, xl + w, 0, -12, variar([[150, 60, 46], [40, 70, 110], [200, 180, 140], [60, 90, 70]][Math.floor(R() * 4)], R, 30)); xl += w + 0.2; }
  plantinha(o, -42, 0, -26, R);

  // Prateleira na parede do fundo, com livros e uma jiboia caindo
  o.caixa(-74, -80, -44, -14, -77, -24, teca);
  let xp = -72;
  while (xp < -36) { const w = 1.6 + R() * 2.4, h = 16 + R() * 8; o.caixa(xp, -80 - h, -40, xp + w, -80, -26, variar([[180, 70, 50], [50, 80, 120], [210, 190, 150], [80, 110, 80], [30, 30, 34]][Math.floor(R() * 5)], R, 30)); xp += w + 0.25; }
  jiboia(o, -25, -80, -34, R, 4, 60);

  // Sofá de veludo verde encostado na parede de cobogó, com manta xadrez e almofadas
  const veludo = [74, 104, 78];
  o.caixa(-79, 50, 45, -21, 73, 172, [58, 84, 62]);
  o.caixa(-66, 33, 47, -22, 50, 108, veludo);
  o.caixa(-66, 33, 110, -22, 50, 170, variar(veludo, R, 8));
  o.caixa(-79, -6, 45, -64, 40, 172, [68, 96, 72]);
  o.caixa(-79, 18, 45, -21, 50, 57, [66, 94, 70]);
  o.caixa(-79, 18, 160, -21, 50, 172, [66, 94, 70]);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { // manta xadrez sobre o assento
    const z0 = 118 + i * 5, x0 = -60 + j * 6, cor = (i + j) % 2 ? [236, 226, 206] : [184, 78, 56];
    o.quad([x0, 32.8, z0], [x0 + 6, 32.8, z0], [x0 + 6, 32.8, z0 + 5], [x0, 32.8, z0 + 5], cor, [0, -1, 0]);
  }
  for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { // e caindo na frente
    const z0 = 118 + i * 5, y0 = 32.8 + k * 6, cor = (i + k) % 2 ? [236, 226, 206] : [184, 78, 56];
    o.quad([-21.8, y0, z0], [-21.8, y0, z0 + 5], [-21.8, y0 + 6, z0 + 5], [-21.8, y0 + 6, z0], cor, [1, 0, 0]);
  }
  o.caixa(-63, 8, 60, -50, 33, 84, [204, 160, 70]); // almofada mostarda
  o.caixa(-63, 10, 140, -51, 33, 160, [190, 96, 70]); // almofada terracota

  // Tapete de juta e mesa de centro oval
  o.quad([-18, PISO_Y - 0.4, 22], [150, PISO_Y - 0.4, 22], [150, PISO_Y - 0.4, 175], [-18, PISO_Y - 0.4, 175], [176, 150, 108], [0, -1, 0]);
  o.quad([-12, PISO_Y - 0.5, 28], [144, PISO_Y - 0.5, 28], [144, PISO_Y - 0.5, 169], [-12, PISO_Y - 0.5, 169], [190, 166, 124], [0, -1, 0]);
  o.cilindro(50, 105, 37, 40, 34, 34, 36, [120, 74, 40], 0.62, [150, 98, 58]);
  o.caixa(26, 40, 103, 74, PISO_Y, 107, [104, 62, 34]);
  o.caixa(48, 40, 88, 52, PISO_Y, 122, [104, 62, 34]);
  plantinha(o, 40, 37, 100, R);

  // Plantas: costela-de-adão entre o aparador e o sofá, ave-do-paraíso à direita, jiboias do teto
  costelaDeAdao(o, -64, 24, R, 1);
  aveDoParaiso(o, 80, -24, R);
  costelaDeAdao(o, 170, 30, R, 1.1);
  jiboia(o, -60, TETO_Y + 14, -26, R, 6, 95);
  jiboia(o, 120, TETO_Y + 14, -20, R, 5, 80);

  // Jardim lá fora (alfa 0,5: o shader trata como paisagem, sem a luz da luminária)
  const X = PAREDE.x - PAREDE.e - 160;
  for (let y = PISO_Y; y > TETO_Y - 120; y -= 20) { // fundo verde, mais claro em cima
    const t = (PISO_Y - y) / (PISO_Y - TETO_Y + 120), cor = [60 + t * 120, 96 + t * 110, 54 + t * 130];
    o.quad([X, y, -260], [X, y, 520], [X, y - 20, 520], [X, y - 20, -260], cor, [1, 0, 0], 0.5);
  }
  o.quad([X, PISO_Y + 1, -260], [PAREDE.x - PAREDE.e, PISO_Y + 1, -260], [PAREDE.x - PAREDE.e, PISO_Y + 1, 520], [X, PISO_Y + 1, 520], [70, 96, 50], [0, -1, 0], 0.5);
  for (let i = 0; i < 26; i++) { // folhas de bananeira e palmeira contra a luz
    const z = -200 + R() * 680, xb = X + 20 + R() * 110, y = PISO_Y - 20 - R() * 160;
    o.folha([xb, y, z], [0.2, -0.3 + R() * 0.6, R() - 0.5], 30 + R() * 30, 70 + R() * 60, variar([38, 74, 40], R, 24), R() < 0.4, 0.2, 0.5);
  }
  return o.geometria("casa");
}

// A parede de cobogó com o desenho e a trama da luminária
// Toda trama se repete a cada 2 × 2 casas: um bloco de 2 × 2 módulos é triangulado uma vez e
// copiado pela parede (triangular as 120 casas uma a uma levava mais de um segundo)
function construirParede(unidades, trama) {
  const o = new Obra(), cor = [214, 208, 196], m = PAREDE.modulo;
  const eixos = { s: [0, 0, 1], h: [0, -1, 0], p: [1, 0, 0] };
  const bloco = Malha.placaDeCobogo(unidades, trama, { linhas: 2, colunas: 2, modulo: m, e: PAREDE.e, origem: [0, 0, 0], eixos, bordas: false });
  for (let br = 0; br < PAREDE.linhas / 2; br++) for (let bc = 0; bc < PAREDE.colunas / 2; bc++) {
    const d = [PAREDE.x, PISO_Y - br * 2 * m, PAREDE.z0 + bc * 2 * m];
    const mover = (p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
    for (const t of bloco) o.tri(mover(t.a), mover(t.b), mover(t.c), cor, t.n);
  }
  o.malha(Malha.placaDeCobogo(unidades, trama, {
    linhas: PAREDE.linhas, colunas: PAREDE.colunas, modulo: m, e: PAREDE.e,
    origem: [PAREDE.x, PISO_Y, PAREDE.z0], eixos, casas: false,
  }), cor);
  return o.geometria("parede");
}

// Máscara de 2 × 2 módulos da parede (branco onde há furo), para o sol no shader.
// Com 2 × 2 casas, ela cobre todas as tramas (todas se repetem a cada duas casas).
function desenharMascaraParede(g, unidades, trama) {
  const N = g.width / 2;
  g.background(0);
  g.noStroke();
  g.fill(255);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    for (const h of Peca.furosNaCasa(unidades, r, c, trama)) {
      g.beginShape();
      for (const [u, v] of h) g.vertex((c + u) * N, g.height - (r + v) * N);
      g.endShape(CLOSE);
    }
  }
}

// ------------------------------------------------------------ shader

function aplicarSala(sh, lamp, mascara, mascaraParede, noite) {
  sh.setUniform("uMask", mascara);
  sh.setUniform("uModulo", mascaraParede);
  sh.setUniform("uBulb", [0, lamp.bulbY, LAMP_Z]);
  sh.setUniform("uBulbH", lamp.bulbH);
  sh.setUniform("uN", lamp.n);
  sh.setUniform("uA", lamp.a);
  sh.setUniform("uW", lamp.w);
  sh.setUniform("uH", lamp.H);
  sh.setUniform("uAin", lamp.a - lamp.d);
  sh.setUniform("uSc", lamp.Rin / lamp.R);
  sh.setUniform("uPendant", lamp.pendant ? 1 : 0);
  sh.setUniform("uTrans", lamp.transmitancia);
  sh.setUniform("uBoxMin", APARADOR_MIN);
  sh.setUniform("uBoxMax", APARADOR_MAX);
  sh.setUniform("uSol", SOL);
  sh.setUniform("uParede", [PAREDE.x, PAREDE.e, PAREDE.z0, PAREDE.z0 + PAREDE.colunas * PAREDE.modulo]);
  sh.setUniform("uParedeAltura", PAREDE.linhas * PAREDE.modulo);
  sh.setUniform("uModTam", PAREDE.modulo);
  sh.setUniform("uPiso", PISO_Y);
  sh.setUniform("uNoite", noite ? 1 : 0);
}

const SALA_VERT = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
void main() {
  vPos = aPosition;      // a casa é desenhada sem transformações: posição = mundo
  vNormal = aNormal;
  vColor = aVertexColor;
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}`;

const SALA_FRAG = `
precision highp float;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
uniform sampler2D uMask;     // uma face da luminária: branco onde há furo
uniform sampler2D uModulo;   // 2 × 2 módulos da parede de cobogó
uniform vec3 uBulb;
uniform float uBulbH, uN, uA, uW, uH, uPendant;
uniform float uAin, uSc;     // face interna: distância ao eixo e escala no sentido do lado
uniform float uTrans;        // fração da luz que atravessa a parede da luminária (PLA translúcido)
uniform vec3 uBoxMin, uBoxMax;
uniform vec3 uSol;           // direção até o sol (y para baixo)
uniform vec4 uParede;        // x da face de dentro, espessura, z inicial, z final
uniform float uParedeAltura, uModTam, uPiso, uNoite;
const float TAU = 6.28318530718;

// Luz da luminária neste ponto (0 a 1), com a sombra do aparador
float luzDaLuminaria(vec3 d) {
  float phi = atan(d.x, d.z);
  if (phi < 0.0) phi += TAU;
  float seg = TAU / uN;
  float th = (floor(phi / seg) + 0.5) * seg;
  float s = dot(d.xz, vec2(sin(th), cos(th)));
  float lit = 0.0;
  if (s > 1e-4) {
    vec2 lado = vec2(cos(th), -sin(th));
    vec3 hit = d * (uA / s);
    float h = uBulbH - hit.y;
    float fora = (h >= 0.0 && h <= uH)
      ? texture2D(uMask, vec2(0.5 + dot(hit.xz, lado) / uW, 1.0 - h / uH)).r
      : (h > uH ? 1.0 - uPendant : uPendant);
    vec3 hit2 = d * (uAin / s);
    float h2 = uBulbH - hit2.y;
    float dentro = (h2 >= 0.0 && h2 <= uH)
      ? texture2D(uMask, vec2(0.5 + dot(hit2.xz, lado) / (uW * uSc), 1.0 - h2 / uH)).r
      : (h2 > uH ? 1.0 - uPendant : uPendant);
    lit = fora * dentro;
    lit += (1.0 - lit) * uTrans * 0.75; // PLA translúcido: luz difusa atravessando a parede
  }
  vec3 inv = 1.0 / (d + vec3(1e-5));
  vec3 t0 = (uBoxMin - uBulb) * inv, t1 = (uBoxMax - uBulb) * inv;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  float tn = max(max(tmin.x, tmin.y), tmin.z), tf = min(min(tmax.x, tmax.y), tmax.z);
  if (tn < tf && tn > 0.0 && tn < 0.995) lit = 0.0;
  return lit;
}

// Sol (ou luar) atravessando a parede de cobogó: o raio do ponto até o sol cruza as duas
// faces da parede; só passa se as duas estiverem num furo
float luzPelaParede() {
  if (uSol.x >= 0.0 || vPos.x <= uParede.x + 0.5) return 0.0;
  float t1 = (uParede.x - vPos.x) / uSol.x, t2 = (uParede.x - uParede.y - vPos.x) / uSol.x;
  vec3 a = vPos + uSol * t1, b = vPos + uSol * t2;
  float alt = uPiso - a.y;
  if (a.z < uParede.z || a.z > uParede.w || alt < 0.0 || alt > uParedeAltura) return 0.0;
  vec2 ma = vec2(a.z - uParede.z, alt) / (2.0 * uModTam);
  vec2 mb = vec2(b.z - uParede.z, uPiso - b.y) / (2.0 * uModTam);
  return texture2D(uModulo, vec2(fract(ma.x), 1.0 - fract(ma.y))).r * texture2D(uModulo, vec2(fract(mb.x), 1.0 - fract(mb.y))).r;
}

void main() {
  vec3 base = vColor.rgb;
  // O jardim lá fora: paisagem, sem a luz da luminária
  if (vColor.a < 0.75) {
    vec3 c = uNoite > 0.5 ? base * vec3(0.08, 0.1, 0.16) : base * 1.05;
    gl_FragColor = vec4(c, 1.0);
    return;
  }
  vec3 N = normalize(vNormal);
  vec3 d = vPos - uBulb;
  float dist = length(d);
  float lambert = max(dot(N, -d / dist), 0.0);
  float fall = 1.0 / (1.0 + pow(dist / 85.0, 2.0));
  float lampada = luzDaLuminaria(d) * lambert * fall;
  float sol = luzPelaParede() * max(dot(N, uSol), 0.0);

  vec3 quente = vec3(1.0, 0.76, 0.48);
  vec3 c;
  if (uNoite > 0.5) {
    // Noite: quase escuro, a luminária desenha a sala e um luar fraco entra pela parede
    c = base * (0.065 + 2.4 * lampada * quente + 0.3 * sol * vec3(0.55, 0.65, 1.0));
  } else {
    // Dia: luz do céu (ambiente) e o sol desenhando o cobogó no piso, no sofá e nas plantas
    c = base * (vec3(0.6, 0.62, 0.64) + 1.5 * sol * vec3(1.0, 0.93, 0.8) + 0.5 * lampada * quente);
  }
  c = c / (1.0 + c * 0.35); // compressão suave dos claros
  gl_FragColor = vec4(pow(c, vec3(0.9)), 1.0);
}`;
