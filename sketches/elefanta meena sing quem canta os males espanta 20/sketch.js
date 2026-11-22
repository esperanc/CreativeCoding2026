// ============================================================
// ELEFANTINHA 3D - VERSÃO 6
// p5.js + WEBGL
//
// O QUE MUDOU EM RELAÇÃO À VERSÃO 5:
// - Cenário de palco de teatro: piso de tábuas com friso
//   dourado, cortinas de veludo presas com cordão e borla,
//   bambinela em arcos com franja, cortina de fundo, ribalta
//   e um canhão de luz com feixe visível.
// - A sombra dos pés agora é translúcida, sobre a madeira.
//
// O QUE MUDOU DA VERSÃO 4 PARA A 5:
// - Maria chiquinha: dois tufinhos de cabelo no alto da
//   cabeça, presos com elástico rosa e lacinho, balançando.
// - Olhos menores (tamanhoOlho) e íris azul.
// - Chave ANIMAR: com false a personagem fica parada.
// - Desempenho: partes fixas viram malhas guardadas na
//   placa de vídeo (buildGeometry), em vez de serem
//   refeitas vértice por vértice a cada quadro.
// - tubo() aceita um vetor de referência opcional, para
//   tubos que correm na horizontal (as mechas do cabelo).
//
// O QUE MUDOU DA VERSÃO 3 PARA A 4:
// - Materiais: cada parte usa fill() + brilho próprio
//   (antes o ambientMaterial deixava as cores "lavadas").
// - Iluminação de estúdio: luz principal quente, luz de
//   preenchimento fria e luz de recorte.
// - Tromba feita como um tubo contínuo seguindo uma curva,
//   com a ponta virando para frente e balançando de leve.
// - Olhos maiores com contorno, cílios e piscada.
// - Orelhas em leque, com leve movimento.
// - Laço no topo da cabeça, bochechas rosadas.
// - Moletom com punhos e barra canelados, bolso canguru,
//   cordões com ponteiras e um coração no peito.
// - Calça com barra dobrada e tênis mais arredondados.
// - Palco com sombra e animação de respiração.
//
// PARTES:
// 1. Cabeça       6. Cabelo (maria chiquinha)
// 2. Tromba       7. Braços
// 3. Olhos        8. Tronco
// 4. Sobrancelhas 9. Pernas
// 5. Orelhas     10. Palco (cenário de teatro)
// ============================================================

const TAMANHO_ESFERA = 50;

// ------------------------------------------------------------
// PALETA
// ------------------------------------------------------------

const PELE         = [176, 168, 172];
const PELE_CLARA   = [188, 180, 183];
const PELE_ESCURA  = [158, 149, 154];
const RUGA         = [138, 128, 134];
const ORELHA_DENTRO = [222, 172, 176];
const BLUSH        = [214, 162, 170];

const ROSA         = [232, 72, 128];
const ROSA_ESCURO  = [196, 50, 104];
const ROSA_CLARO   = [246, 140, 178];

const JEANS        = [62, 88, 138];
const JEANS_ESCURO = [48, 70, 114];
const JEANS_CLARO  = [104, 132, 182];

const CABELO        = [104, 76, 64];
const CABELO_CLARO  = [140, 104, 86];
const CABELO_ESCURO = [76, 54, 46];

const BRANCO       = [246, 244, 238];
const OLHO_IRIS    = [58, 128, 206];
const OLHO_PUPILA  = [26, 20, 18];
const CONTORNO     = [52, 40, 40];

// ------------------------------------------------------------
// PERFIS (silhuetas de revolução)
// ------------------------------------------------------------

// Moletom: gola -> ombros caídos -> barriga -> barra
const PERFIL_MOLETOM = [
  { y: -124, rx: 30,  rz: 28 },
  { y: -116, rx: 50,  rz: 41 },
  { y: -102, rx: 78,  rz: 51 },
  { y: -82,  rx: 100, rz: 58 },
  { y: -55,  rx: 112, rz: 63 },
  { y: -20,  rx: 118, rz: 66 },
  { y: 20,   rx: 120, rz: 67 },
  { y: 60,   rx: 116, rz: 65 },
  { y: 92,   rx: 107, rz: 61 },
  { y: 118,  rx: 102, rz: 58 },
  { y: 124,  rx: 99,  rz: 56 },
  { y: 127,  rx: 80,  rz: 45 },
  { y: 129,  rx: 0,   rz: 0 }
];

// Quadril da calça: mais estreito que o moletom
const PERFIL_QUADRIL = [
  { y: 100, rx: 90, rz: 51 },
  { y: 128, rx: 93, rz: 52 },
  { y: 148, rx: 90, rz: 50 },
  { y: 164, rx: 74, rz: 42 },
  { y: 172, rx: 40, rz: 24 },
  { y: 175, rx: 0,  rz: 0 }
];

let moletom;
let quadril;

// Liga/desliga a animação (respiração, piscada, balanços).
// Desligada, a personagem fica parada na pose neutra,
// mas ainda dá para girar a câmera com o mouse.
const ANIMAR = false;

// Estado da animação (atualizado a cada quadro)
let t = 0;
let piscada = 0;
let mov = 0;   // amplitude dos movimentos: 1 = animado, 0 = parado

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  setAttributes('antialias', true);
  pixelDensity(min(2, displayDensity()));

  moletom = amostrarPerfil(PERFIL_MOLETOM);
  quadril = amostrarPerfil(PERFIL_QUADRIL);
}

// ============================================================
// CENA
// ============================================================

function draw() {

  t = millis() / 1000;
  mov = ANIMAR ? 1 : 0;
  piscada = ANIMAR ? calcularPiscada(t) : 0;

  // Teatro escuro em volta do palco
  background(18, 14, 24);

  // Iluminação de estúdio
  ambientLight(72, 68, 78);

  // Luz principal: quente, vinda de cima/esquerda/frente
  directionalLight(205, 192, 178, 0.45, 0.55, -0.7);

  // Preenchimento: fria e suave, do lado direito
  directionalLight(70, 80, 110, -0.7, 0.15, -0.45);

  // Recorte: de trás, destaca a silhueta
  directionalLight(90, 85, 100, 0.1, 0.35, 0.9);

  // Brilho especular só vem da luz principal
  specularColor(120, 112, 104);
  pointLight(60, 56, 52, -300, -500, 600);

  orbitControl(1, 1, 0.2);

  // Enquadra o palco inteiro (a personagem fica no centro)
  let escala = min(width / 1220, height / 1080);

  push();
  scale(escala);
  translate(0, 30, 0);
  luzDoPalco();
  desenharPalco();
  desenharPersonagem();
  desenharFeixe();
  pop();
}

// ============================================================
// FUNÇÕES AUXILIARES
// ============================================================

// Aplica cor + brilho. brilho = 0 deixa o material fosco.
function material(cor, brilho = 0, dureza = 20) {
  noStroke();
  fill(cor[0], cor[1], cor[2]);
  specularMaterial(brilho);
  shininess(dureza);
}

// Elipsoide com raios independentes.
function forma(x, y, z, rx, ry, rz, cor, brilho = 0, dureza = 20) {
  push();
  translate(x, y, z);
  material(cor, brilho, dureza);
  scale(rx / TAMANHO_ESFERA, ry / TAMANHO_ESFERA, rz / TAMANHO_ESFERA);
  sphere(TAMANHO_ESFERA, 40, 28);
  pop();
}

// Interpolação Catmull-Rom entre pontos {x, y, z, r}.
function catmullRom(p0, p1, p2, p3, u) {
  let u2 = u * u;
  let u3 = u2 * u;
  let f = (a, b, c, d) =>
    0.5 * ((2 * b) + (-a + c) * u +
    (2 * a - 5 * b + 4 * c - d) * u2 +
    (-a + 3 * b - 3 * c + d) * u3);
  return {
    x: f(p0.x, p1.x, p2.x, p3.x),
    y: f(p0.y, p1.y, p2.y, p3.y),
    z: f(p0.z, p1.z, p2.z, p3.z),
    r: f(p0.r, p1.r, p2.r, p3.r)
  };
}

// ------------------------------------------------------------
// CACHE DE MALHAS
// Partes que não mudam de forma são montadas UMA vez com
// buildGeometry() e guardadas na placa de vídeo; nos quadros
// seguintes só chamamos model(). Isso evita recriar milhares
// de vértices a cada quadro (era o que deixava tudo lento).
// Precisa do p5.js 1.8 ou mais novo; em versões antigas,
// desenha do jeito antigo (mais lento, mas funciona).
// ------------------------------------------------------------

const MALHAS = new Map();
const TUBOS = new Map();

// Desenha a malha guardada com essa chave (monta na 1ª vez).
// A cor/material deve ser aplicada ANTES de chamar.
function malha(chave, construir) {
  if (chave === null || typeof buildGeometry !== 'function') {
    construir();
    return;
  }
  let g = MALHAS.get(chave);
  if (!g) {
    g = buildGeometry(construir);
    MALHAS.set(chave, g);
  }
  model(g);
}

// Tubo contínuo que segue uma curva suave.
// ctrl: lista de pontos {x, y, z, r}. sx/sz achatam a seção.
// ref: vetor de referência do referencial (padrão: eixo X).
//      Precisa NÃO ser paralelo ao tubo; para tubos que
//      correm na horizontal, use createVector(0, 0, 1).
// fixo: true se a forma não muda entre quadros (usa o cache).
//       Use false para tubos que se deformam (tromba animada).
// Retorna os pontos amostrados e seus referenciais.
function tubo(ctrl, cor, brilho = 0, dureza = 20, sx = 1, sz = 1, sub = 10,
              ref = null, fixo = true) {

  let chave = fixo
    ? 'tubo' + JSON.stringify([ctrl, cor, sx, sz, sub, ref ? [ref.x, ref.y, ref.z] : 0])
    : null;

  let dados = chave !== null ? TUBOS.get(chave) : null;
  if (!dados) {
    dados = amostrarTubo(ctrl, sub, ref);
    if (chave !== null) TUBOS.set(chave, dados);
  }

  material(cor, brilho, dureza);
  malha(chave, () => malhaTubo(dados.pts, dados.quadros, sx, sz));

  return { pts: dados.pts, quadros: dados.quadros, sx, sz };
}

// Pontos ao longo da curva e o referencial em cada um.
function amostrarTubo(ctrl, sub, ref) {

  let pts = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    let p0 = ctrl[max(i - 1, 0)];
    let p1 = ctrl[i];
    let p2 = ctrl[i + 1];
    let p3 = ctrl[min(i + 2, ctrl.length - 1)];
    for (let k = 0; k < sub; k++) {
      pts.push(catmullRom(p0, p1, p2, p3, k / sub));
    }
  }
  pts.push(ctrl[ctrl.length - 1]);

  // Referencial (tangente, lado, frente) em cada ponto
  let quadros = pts.map((p, i) => {
    let a = pts[max(i - 1, 0)];
    let b = pts[min(i + 1, pts.length - 1)];
    let T = createVector(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
    let lado = ref ? ref.copy() : createVector(1, 0, 0);
    let frente = lado.copy().cross(T).normalize();
    lado = T.copy().cross(frente).normalize();
    return { T, lado, frente };
  });

  return { pts, quadros };
}

// Os triângulos do tubo (sem aplicar material).
function malhaTubo(pts, quadros, sx, sz) {

  let segmentos = 36;

  for (let i = 0; i < pts.length - 1; i++) {
    beginShape(TRIANGLE_STRIP);
    for (let j = 0; j <= segmentos; j++) {
      let ang = TWO_PI * j / segmentos;
      let c = cos(ang);
      let s = sin(ang);
      for (let k of [i, i + 1]) {
        let p = pts[k];
        let q = quadros[k];
        let rx = p.r * sx;
        let rz = p.r * sz;
        let n = p5.Vector.add(
          p5.Vector.mult(q.lado, c / rx),
          p5.Vector.mult(q.frente, s / rz)
        ).normalize();
        normal(n.x, n.y, n.z);
        vertex(
          p.x + q.lado.x * c * rx + q.frente.x * s * rz,
          p.y + q.lado.y * c * rx + q.frente.y * s * rz,
          p.z + q.lado.z * c * rx + q.frente.z * s * rz
        );
      }
    }
    endShape();
  }
}

// Desenha um traço em volta do tubo (rugas, costuras, canelados).
// i: índice do ponto; de/ate: trecho do ângulo (frente = PI/2).
function tracoNoTubo(t, i, cor, peso = 1.3, de = 0, ate = TWO_PI, folga = 1.03) {
  let p = t.pts[i];
  let q = t.quadros[i];
  let rx = p.r * t.sx * folga;
  let rz = p.r * t.sz * folga;
  noFill();
  stroke(cor[0], cor[1], cor[2]);
  strokeWeight(peso);
  beginShape();
  for (let a = de; a <= ate + 0.001; a += 0.1) {
    vertex(
      p.x + q.lado.x * cos(a) * rx + q.frente.x * sin(a) * rz,
      p.y + q.lado.y * cos(a) * rx + q.frente.y * sin(a) * rz,
      p.z + q.lado.z * cos(a) * rx + q.frente.z * sin(a) * rz
    );
  }
  endShape();
  noStroke();
}

// ------------------------------------------------------------
// TORNO: superfície de revolução com seção elíptica.
// perfil: lista {y, rx, rz} de cima para baixo.
// Usada no moletom e no quadril para formas contínuas.
// ------------------------------------------------------------

// Suaviza o perfil (Catmull-Rom) e devolve uma lista densa.
function amostrarPerfil(perfil, sub = 8) {
  let out = [];
  let P = perfil.map(p => ({ x: p.rx, y: p.y, z: p.rz, r: 0 }));
  for (let i = 0; i < P.length - 1; i++) {
    let p0 = P[max(i - 1, 0)];
    let p1 = P[i];
    let p2 = P[i + 1];
    let p3 = P[min(i + 2, P.length - 1)];
    for (let k = 0; k < sub; k++) {
      let q = catmullRom(p0, p1, p2, p3, k / sub);
      out.push({ y: q.y, rx: max(q.x, 0), rz: max(q.z, 0) });
    }
  }
  let u = perfil[perfil.length - 1];
  out.push({ y: u.y, rx: u.rx, rz: u.rz });
  return out;
}

// Raios do perfil numa altura y (interpolação linear).
function perfilEm(amostras, y) {
  if (y <= amostras[0].y) return amostras[0];
  for (let i = 0; i < amostras.length - 1; i++) {
    let a = amostras[i];
    let b = amostras[i + 1];
    if (y >= a.y && y <= b.y) {
      let k = (y - a.y) / max(b.y - a.y, 0.0001);
      return { y, rx: lerp(a.rx, b.rx, k), rz: lerp(a.rz, b.rz, k) };
    }
  }
  return amostras[amostras.length - 1];
}

// Profundidade da superfície (lado da frente) no ponto (x, y).
function frenteEm(amostras, x, y) {
  let p = perfilEm(amostras, y);
  return p.rz * sqrt(max(0, 1 - sq(x / max(p.rx, 0.001))));
}

// Desenha o torno entre as alturas yMin e yMax.
function torno(amostras, cor, brilho = 0, escala = 1, yMin = -1e9, yMax = 1e9) {

  let chave = 'torno' + JSON.stringify([amostras[0], amostras.length, cor, escala, yMin, yMax]);
  material(cor, brilho);
  malha(chave, () => malhaTorno(amostras, escala, yMin, yMax));
}

// Os triângulos do torno (sem aplicar material).
function malhaTorno(amostras, escala, yMin, yMax) {

  let A = amostras.filter(p => p.y >= yMin && p.y <= yMax);
  let segmentos = 64;

  for (let i = 0; i < A.length - 1; i++) {
    beginShape(TRIANGLE_STRIP);
    for (let j = 0; j <= segmentos; j++) {
      let ang = TWO_PI * j / segmentos;
      let c = cos(ang);
      let s = sin(ang);
      for (let k of [i, i + 1]) {
        let p = A[k];
        let a = A[max(k - 1, 0)];
        let b = A[min(k + 1, A.length - 1)];
        let dy = max(b.y - a.y, 0.0001);
        let drx = (b.rx - a.rx) / dy * escala;
        let drz = (b.rz - a.rz) / dy * escala;
        let rx = p.rx * escala;
        let rz = p.rz * escala;
        normal(rz * c, -(rz * drx * c * c + rx * drz * s * s), rx * s);
        vertex(rx * c, p.y, rz * s);
      }
    }
    endShape();
  }
}

// Desenha uma linha horizontal em volta do torno (canelados).
function anelTorno(amostras, y, cor, peso = 1.4, folga = 1.012) {
  let p = perfilEm(amostras, y);
  noFill();
  stroke(cor[0], cor[1], cor[2]);
  strokeWeight(peso);
  beginShape();
  for (let a = 0; a <= TWO_PI + 0.01; a += 0.05) {
    vertex(cos(a) * p.rx * folga, y, sin(a) * p.rz * folga);
  }
  endShape();
  noStroke();
}

// Piscada a cada ~4 segundos (0 = aberto, 1 = fechado).
function calcularPiscada(tempo) {
  let ciclo = 4.2;
  let fase = tempo % ciclo;
  let duracao = 0.18;
  if (fase < duracao) return sin((fase / duracao) * PI);
  // Piscada dupla de vez em quando
  if (floor(tempo / ciclo) % 3 === 0 && fase > 0.3 && fase < 0.3 + duracao) {
    return sin(((fase - 0.3) / duracao) * PI);
  }
  return 0;
}

// ============================================================
// PERSONAGEM COMPLETA
// ============================================================

function desenharPersonagem() {

  desenharSombra();

  desenharPernas();

  // Parte de cima "respira" suavemente
  let respira = mov * sin(t * 2.1) * 1.6;

  push();
  translate(0, respira, 0);

  desenharTronco();
  desenharBracos();

  // A cabeça inclina um pouco a partir do pescoço
  push();
  translate(0, -128, 0);
  rotateZ(mov * sin(t * 0.7) * 0.035);
  rotateX(mov * sin(t * 0.9 + 1) * 0.02);
  translate(0, 128, 0);

  desenharOrelhas();
  desenharCabeca();
  desenharMariaChiquinha();
  desenharOlhos();
  desenharSobrancelhas();
  desenharTromba();

  pop();
  pop();
}

// ============================================================
// 1. CABEÇA
// ============================================================

function desenharCabeca() {

  // Crânio
  forma(0, -215, 0, 82, 88, 72, PELE, 18, 12);

  // Testa arredondada
  forma(0, -246, 22, 64, 52, 52, PELE_CLARA, 18, 12);

  // Bochechas
  forma(-34, -190, 26, 38, 36, 38, PELE_CLARA, 15, 12);
  forma( 34, -190, 26, 38, 36, 38, PELE_CLARA, 15, 12);

  // Base da tromba (focinho)
  forma(0, -194, 52, 38, 40, 30, PELE_CLARA, 15, 12);

  // Bochechas rosadas
  forma(-44, -186, 59, 13, 8, 4, BLUSH, 0);
  forma( 44, -186, 59, 13, 8, 4, BLUSH, 0);

  // Queixo
  forma(0, -148, 34, 30, 16, 26, PELE_ESCURA, 10, 12);

  // Sorriso discreto ao lado da tromba
  push();
  noFill();
  stroke(CONTORNO[0], CONTORNO[1], CONTORNO[2]);
  strokeWeight(2);
  beginShape();
  for (let a = 0; a <= 1; a += 0.1) {
    let x = 24 + a * 14;
    let y = -160 + sin(a * PI) * 4;
    vertex(x, y, 58 - a * 6);
  }
  endShape();
  pop();

  // Pescoço curto, quase todo escondido pela gola
  forma(0, -126, 2, 38, 16, 34, PELE_ESCURA, 10, 12);
}

// ============================================================
// 2. TROMBA (tubo contínuo ao longo de uma curva)
// ============================================================

function desenharTromba() {

  let balanco = mov * sin(t * 1.3) * 5;
  let balanco2 = mov * sin(t * 1.3 - 0.6) * 9;

  // Pontos de controle: começa dentro do rosto, desce
  // à frente do peito e a ponta vira para frente.
  let ctrl = [
    { x: 0,              y: -215, z: 45,  r: 31 },
    { x: 0,              y: -196, z: 66,  r: 29 },
    { x: 0,              y: -168, z: 86,  r: 26 },
    { x: balanco * 0.3,  y: -130, z: 97,  r: 22 },
    { x: balanco * 0.7,  y: -92,  z: 100, r: 19 },
    { x: balanco,        y: -58,  z: 104, r: 16 },
    { x: balanco2,       y: -32,  z: 114, r: 14.5 },
    { x: balanco2 * 1.1, y: -20,  z: 130, r: 14 },
    { x: balanco2 * 1.1, y: -18,  z: 136, r: 14 }
  ];

  let tr = tubo(ctrl, PELE_CLARA, 15, 12, 1.05, 0.92, 10, null, !ANIMAR);
  let pts = tr.pts;
  let quadros = tr.quadros;

  // Ponta arredondada
  let fim = pts[pts.length - 1];
  let qf = quadros[quadros.length - 1];
  push();
  translate(fim.x, fim.y, fim.z);
  material(PELE_CLARA, 15, 12);
  sphere(fim.r * 0.98, 28, 20);

  // Narinas na ponta, viradas para a direção da tromba
  let centro = p5.Vector.mult(qf.T, fim.r * 0.86);
  for (let lado of [-1, 1]) {
    let pos = p5.Vector.add(centro, p5.Vector.mult(qf.lado, lado * 5));
    forma(pos.x, pos.y, pos.z, 3.2, 3.2, 3.2, CONTORNO, 0);
  }
  pop();

  // Rugas: arcos finos na parte da frente
  for (let i = 18; i < pts.length - 8; i += 7) {
    tracoNoTubo(tr, i, RUGA, 1.3, 0.35, PI - 0.35, 1.04);
  }
}

// ============================================================
// 3. OLHOS
// ============================================================

function desenharOlhos() {
  desenharOlho(-1);
  desenharOlho(1);
}

function desenharOlho(lado) {

  let x = lado * 33;
  let y = -231;
  let z = 61;    // um pouco à frente, para o olho menor não afundar

  // Tamanho do olho (1 = tamanho da versão 4)
  let tamanhoOlho = 0.8;

  // Abertura (piscada achata o olho verticalmente)
  let abre = 1 - piscada * 0.92;

  push();
  translate(x, y, z);
  rotateY(lado * 0.28);
  rotateZ(lado * -0.08);
  scale(tamanhoOlho);

  push();
  scale(1, abre, 1);

  // Esclera
  forma(0, 0, 0, 15, 18, 9, BRANCO, 60, 30);

  // Íris
  forma(lado * -1, 2, 7.2, 9.5, 11, 3, OLHO_IRIS, 80, 40);

  // Pupila
  forma(lado * -1, 2.5, 9.4, 5, 6, 2, OLHO_PUPILA, 120, 60);

  // Brilhos
  forma(lado * -1 - 3, -2.5, 11.2, 2.6, 2.6, 1.2, [255, 255, 255], 0);
  forma(lado * -1 + 2.5, 5.5, 10.8, 1.2, 1.2, 0.8, [255, 255, 255], 0);

  pop();

  // Contorno superior + cílios
  noFill();
  stroke(CONTORNO[0], CONTORNO[1], CONTORNO[2]);
  strokeWeight(2.6);

  beginShape();
  for (let a = PI + 0.25; a <= TWO_PI - 0.25; a += 0.1) {
    vertex(cos(a) * 15.5, sin(a) * 18.5 * abre, 4.5 + abs(sin(a)) * 3);
  }
  endShape();

  strokeWeight(2);
  for (let i = 0; i < 3; i++) {
    let a = (lado > 0 ? -0.55 : PI + 0.55) + lado * -0.32 * i;
    let bx = cos(a) * 15;
    let by = sin(a) * 18 * abre;
    line(bx, by, 6, bx + cos(a) * 6 + lado * 2.5, by + sin(a) * 6 - 1, 7);
  }

  pop();
  noStroke();
}

// ============================================================
// 4. SOBRANCELHAS
// ============================================================

function desenharSobrancelhas() {

  noFill();
  stroke(110, 84, 74);
  strokeWeight(3.2);

  // Sobem um pouquinho junto com a piscada (expressão viva)
  let sobe = piscada * 2;

  for (let lado of [-1, 1]) {
    beginShape();
    for (let a = 0; a <= 1.0001; a += 0.125) {
      let x = lado * (22 + a * 22);
      let y = -260 - sobe - sin(a * PI) * 5 + a * 2;
      let z = 66 - a * 9;
      vertex(x, y, z);
    }
    endShape();
  }

  noStroke();
}

// ============================================================
// 5. ORELHAS (leque)
// ============================================================

function desenharOrelhas() {
  desenharOrelha(-1);
  desenharOrelha(1);
}

function desenharOrelha(lado) {

  let abana = mov * sin(t * 1.6 + (lado > 0 ? 0.5 : 0)) * 0.07;

  push();

  // Pivô na lateral da cabeça
  translate(lado * 72, -228, -8);
  rotateY(lado * (0.55 + abana));
  rotateZ(lado * -0.18);

  // Desloca a orelha para fora do pivô
  translate(lado * 44, 10, 0);

  // Orelha externa (parte de cima mais larga)
  forma(0, 0, 0, 52, 64, 9, PELE, 12, 10);
  forma(lado * 4, -22, 0, 50, 42, 9.5, PELE, 12, 10);

  // Borda levemente mais escura (atrás)
  forma(0, 2, -3, 54, 66, 6, PELE_ESCURA, 0);

  // Parte interna rosada
  forma(lado * 2, 0, 6, 40, 50, 4, ORELHA_DENTRO, 0);
  forma(lado * 5, -18, 6.3, 38, 32, 4, ORELHA_DENTRO, 0);

  pop();
}

// ============================================================
// 6. CABELO - MARIA CHIQUINHA
// ============================================================

function desenharMariaChiquinha() {
  desenharChiquinha(-1);
  desenharChiquinha(1);
}

function desenharChiquinha(lado) {

  // Inclinação do tufo acima da horizontal (radianos)
  let elevacao = 0.85;

  // Tamanho do tufo (1 = tamanho original da versão 5)
  let tamanho = 0.68;

  // Gira o eixo local +Y para apontar "para fora e para cima"
  let giro = -lado * (HALF_PI + elevacao);

  // Balanço leve, fora de fase entre os dois lados
  let balanco = mov * sin(t * 1.8 + (lado > 0 ? 0.9 : 0)) * 0.07;

  push();

  // Ponto de saída no alto da cabeça (um pouco enterrado no crânio)
  translate(lado * 34, -298, 0);
  rotateZ(giro + balanco);
  rotateX(mov * sin(t * 1.3 + lado) * 0.04);
  scale(tamanho);

  // Raiz: o cabelo que vem da cabeça até o elástico
  forma(0, 4, 0, 15, 15, 14, CABELO, 10, 8);

  // Mechas do tufo
  desenharTufo(lado, elevacao);

  // Elástico
  push();
  translate(0, 15, 0);
  rotateX(HALF_PI);
  material(ROSA, 30, 15);
  torus(11.5, 4.6, 32, 12);
  pop();

  // Lacinho na frente do elástico (desfaz o giro para ficar reto)
  push();
  translate(0, 15, 17.5);
  rotateZ(-giro);
  rotateX(-0.35); // vira um pouco para cima, para não sumir atrás da testa
  forma(-8, 0, 0, 8.5, 6, 3, ROSA, 25, 15);
  forma( 8, 0, 0, 8.5, 6, 3, ROSA, 25, 15);
  forma(-3.5, 6, -0.5, 2.5, 6, 1.5, ROSA_ESCURO, 20, 15);
  forma( 3.5, 6, -0.5, 2.5, 6, 1.5, ROSA_ESCURO, 20, 15);
  forma(0, 0, 1.5, 3.6, 4.2, 3, ROSA_ESCURO, 30, 15);
  pop();

  pop();
}

// Leque de mechas afinando nas pontas e caindo com o peso.
// Tudo no referencial local: +Y = direção do tufo.
function desenharTufo(lado, elevacao) {

  // "Para baixo" do mundo, escrito no referencial local
  let g = createVector(-lado * cos(elevacao), -sin(elevacao), 0);
  let ref = createVector(0, 0, 1);
  let raios = [8.5, 11, 9.5, 6, 2];
  let n = 11;

  for (let i = 0; i < n; i++) {

    // Variações fixas por mecha (sem random para não tremer)
    let psi = TWO_PI * i / n + 0.3;
    let abertura = 0.42 + 0.12 * sin(i * 2.7);
    let comprimento = 62 + 10 * sin(i * 1.9 + 1);
    let caida = 26 + 6 * cos(i * 3.1);

    let dir = createVector(
      sin(abertura) * cos(psi),
      cos(abertura),
      sin(abertura) * sin(psi) * 0.8
    );

    let ctrl = [];
    for (let k = 0; k < raios.length; k++) {
      let u = k / (raios.length - 1);
      ctrl.push({
        x: cos(psi) * 5 + dir.x * comprimento * u + g.x * caida * u * u,
        y: 17           + dir.y * comprimento * u + g.y * caida * u * u,
        z: sin(psi) * 5 + dir.z * comprimento * u + g.z * caida * u * u,
        r: raios[k]
      });
    }

    let cor = i % 3 === 0 ? CABELO_CLARO : CABELO;
    tubo(ctrl, cor, 12, 8, 1, 1, 5, ref);
  }

  // Volume no meio do tufo (preenche os vãos entre as mechas)
  forma(0, 30, 0, 14, 18, 13, CABELO_ESCURO, 8, 8);
}

// ============================================================
// 7. BRAÇOS
// ============================================================

function desenharBracos() {
  desenharBraco(-1);
  desenharBraco(1);
}

function desenharBraco(lado) {

  let balanco = mov * sin(t * 1.4 + (lado > 0 ? PI : 0)) * 0.025;

  push();

  // Pivô no ombro (um pouco para dentro do tronco,
  // assim a manga "nasce" do moletom sem bola no ombro)
  translate(lado * 94, -70, 0);
  rotateZ(-lado * (0.24 + balanco));
  rotateX(-0.1);

  // Topo da manga: achatado para acompanhar o ombro caído
  forma(0, 4, 0, 30, 25, 32, ROSA, 0);

  // Manga contínua: afina em direção ao punho
  let manga = tubo([
    { x: 0, y: 2,   z: 0, r: 31 },
    { x: 0, y: 24,  z: 0, r: 33 },
    { x: 0, y: 64,  z: 2, r: 31 },
    { x: 0, y: 104, z: 4, r: 29 },
    { x: 0, y: 128, z: 5, r: 28 }
  ], ROSA, 0, 20, 1, 1.06, 8);

  // Dobrinhas do tecido na frente da manga
  tracoNoTubo(manga, 14, ROSA_ESCURO, 1.6, 1.0, 2.1, 1.01);
  tracoNoTubo(manga, 24, ROSA_ESCURO, 1.4, 1.1, 2.0, 1.01);

  // Punho canelado
  let punho = tubo([
    { x: 0, y: 124, z: 5, r: 27 },
    { x: 0, y: 134, z: 5, r: 27.5 },
    { x: 0, y: 144, z: 6, r: 26 }
  ], ROSA_ESCURO, 0, 20, 1, 1.06, 6);
  for (let i = 2; i <= 10; i += 4) {
    tracoNoTubo(punho, i, [170, 36, 86], 1.4, 0, TWO_PI, 1.02);
  }

  // Mão
  push();
  translate(0, 160, 9);

  forma(0, 0, 0, 22, 21, 21, PELE, 15, 12);

  // Dedos arredondados com unhas
  for (let i = -1; i <= 1; i++) {
    forma(i * 11, 14, 6, 8.5, 10, 9.5, PELE_CLARA, 15, 12);
    forma(i * 11, 21, 12, 4.5, 2.5, 2.5, BRANCO, 30, 20);
  }

  // Polegar virado para frente
  forma(-lado * 15, 0, 14, 8, 11, 8, PELE_CLARA, 15, 12);

  pop();
  pop();
}

// ============================================================
// 8. TRONCO - MOLETOM ROSA
// ============================================================

function desenharTronco() {

  // Corpo do moletom: uma única superfície contínua
  torno(moletom, ROSA, 0, 1, -200, 96);

  // Barra canelada: mesma silhueta, um pouco mais escura
  torno(moletom, ROSA_ESCURO, 0, 1.006, 94, 200);
  for (let y = 100; y <= 120; y += 6) {
    anelTorno(moletom, y, [176, 40, 90], 1.3, 1.012);
  }

  // Gola em anel ao redor do pescoço
  push();
  translate(0, -117, 1);
  rotateX(HALF_PI);
  scale(1, 0.84, 1);
  material(ROSA_ESCURO);
  torus(46, 8, 48, 16);
  pop();

  // Capuz deitado nas costas
  push();
  translate(0, -104, -50);
  rotateX(0.35);
  forma(0, 0, 0, 60, 32, 19, ROSA_ESCURO, 0);
  forma(0, -14, 6, 42, 12, 10, [150, 30, 76], 0);
  pop();

  desenharBolso();
  desenharCordoes();
  desenharCoracao();
}

// Bolso canguru: um retalho que acompanha a barriga
function desenharBolso() {

  let yTopo = 30;
  let yBase = 84;
  let larguraTopo = 44;
  let larguraBase = 68;
  let colunas = 16;
  let linhas = 8;

  // Ponto do bolso a partir de (u, v) em [0, 1]
  let ponto = (u, v, folga) => {
    let y = lerp(yTopo, yBase, v);
    let meia = lerp(larguraTopo, larguraBase, v);
    let x = lerp(-meia, meia, u);
    let z = frenteEm(moletom, x, y) + folga;
    return createVector(x, y, z);
  };

  material(ROSA, 0);
  malha('bolso', () => {
  for (let i = 0; i < linhas; i++) {
    beginShape(TRIANGLE_STRIP);
    for (let j = 0; j <= colunas; j++) {
      for (let v of [i / linhas, (i + 1) / linhas]) {
        let p = ponto(j / colunas, v, 1.8);
        let pr = perfilEm(moletom, p.y);
        let n = createVector(p.x / sq(pr.rx), 0, p.z / sq(pr.rz)).normalize();
        normal(n.x, n.y, n.z);
        vertex(p.x, p.y, p.z);
      }
    }
    endShape();
  }
  });

  // Aberturas laterais (onde entram as mãos)
  noFill();
  stroke(166, 32, 82);
  strokeWeight(2.4);
  for (let u of [0, 1]) {
    beginShape();
    for (let v = 0; v <= 0.72; v += 0.08) {
      let p = ponto(u, v, 2.4);
      vertex(p.x, p.y, p.z);
    }
    endShape();
  }

  // Pesponto na base e no topo
  stroke(246, 132, 172);
  strokeWeight(1.2);
  for (let v of [0.06, 0.94]) {
    beginShape();
    for (let u = 0.02; u <= 0.981; u += 0.04) {
      let p = ponto(u, v, 2.4);
      vertex(p.x, p.y, p.z);
    }
    endShape();
  }
  noStroke();
}

// Cordões que descem acompanhando o peito
function desenharCordoes() {

  for (let lado of [-1, 1]) {
    let ctrl = [];
    for (let k = 0; k <= 4; k++) {
      let y = lerp(-110, -68, k / 4);
      let x = lado * (14 + k * 0.8);
      ctrl.push({ x, y, z: frenteEm(moletom, x, y) + 2.2, r: 2 });
    }
    tubo(ctrl, [244, 236, 238], 0, 20, 1, 1, 4);

    // Ponteira
    let fim = ctrl[ctrl.length - 1];
    forma(fim.x, fim.y + 4, fim.z + 0.5, 3, 5.5, 3, [206, 200, 206], 60, 30);
  }
}

// Coração bordado, encostado na superfície do peito
function desenharCoracao() {

  let x = -58;
  let y = -36;
  let pr = perfilEm(moletom, y);
  let z = frenteEm(moletom, x, y) + 1.2;
  let giro = atan2(x / sq(pr.rx), z / sq(pr.rz));

  push();
  translate(x, y, z);
  rotateY(giro);
  rotateX(-0.12);
  material(BRANCO, 0);
  beginShape(TRIANGLE_FAN);
  normal(0, 0, 1);
  vertex(0, 0, 0);
  for (let a = 0; a <= TWO_PI + 0.01; a += 0.1) {
    let hx = 16 * pow(sin(a), 3);
    let hy = -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a));
    vertex(hx * 0.6, hy * 0.6, 0);
  }
  endShape();
  pop();
}

// ============================================================
// 9. PERNAS - CALÇA JEANS E TÊNIS
// ============================================================

function desenharPernas() {

  // Quadril contínuo, mais estreito que o moletom
  torno(quadril, JEANS, 0);

  desenharPerna(-1);
  desenharPerna(1);
}

function desenharPerna(lado) {

  push();
  translate(lado * 46, 0, 0);

  // Perna contínua: coxa, joelho e canela
  let perna = tubo([
    { x: 0, y: 132, z: -1, r: 44 },
    { x: 0, y: 168, z: 0,  r: 46 },
    { x: 0, y: 220, z: 1,  r: 43 },
    { x: 0, y: 262, z: 0,  r: 40 },
    { x: 0, y: 284, z: 0,  r: 40 }
  ], JEANS, 0, 20, 1, 0.96, 8);

  // Dobras do jeans atrás do joelho e no tornozelo
  tracoNoTubo(perna, 17, JEANS_ESCURO, 1.6, 1.2, 1.95, 1.01);
  tracoNoTubo(perna, 21, JEANS_ESCURO, 1.4, 1.15, 2.0, 1.01);
  tracoNoTubo(perna, 28, JEANS_ESCURO, 1.3, 1.25, 1.9, 1.01);

  // Barra dobrada (avesso mais claro)
  let barra = tubo([
    { x: 0, y: 278, z: 0, r: 42 },
    { x: 0, y: 288, z: 0, r: 43.5 },
    { x: 0, y: 298, z: 0, r: 42.5 }
  ], JEANS_CLARO, 0, 20, 1, 0.98, 6);
  tracoNoTubo(barra, 1, JEANS_ESCURO, 1.6, 0, TWO_PI, 1.01);
  tracoNoTubo(barra, 9, [228, 226, 224], 1.2, 0, TWO_PI, 1.01);

  // ==========================================================
  // TÊNIS
  // ==========================================================

  push();
  translate(0, 314, 14);

  // Sola
  forma(0, 8, 2, 40, 9, 58, BRANCO, 20, 15);
  forma(0, 11, 2, 39, 5, 57, [220, 214, 212], 0);

  // Corpo
  forma(0, -4, -2, 37, 20, 52, BRANCO, 25, 15);

  // Biqueira
  forma(0, -2, 30, 31, 15, 24, [252, 250, 246], 30, 15);

  // Calcanhar rosa
  forma(0, -10, -30, 33, 16, 20, ROSA, 25, 15);

  // Lingueta
  forma(0, -16, 8, 18, 10, 20, ROSA_CLARO, 20, 15);

  // Faixas laterais
  forma(lado * 35, -2, 2, 3, 6, 30, ROSA, 25, 15);

  // Cadarços
  stroke(255);
  strokeWeight(2.6);
  line(-9, -22, 10, 9, -22, 14);
  line(-9, -22, 14, 9, -22, 10);
  line(-9, -19, 19, 9, -19, 22);
  line(-9, -19, 22, 9, -19, 19);
  noStroke();

  pop();
  pop();
}

// ============================================================
// 10. PALCO (cenário de teatro)
// ============================================================
//
// O chão do palco fica em y = CHAO_Y (altura da sola do tênis).
// Quase tudo aqui é fixo, então vira malha guardada (malha()):
// é montado uma vez e depois só redesenhado.

const CHAO_Y = 331;

const VELUDO         = [150, 24, 46];
const FUNDO_PALCO    = [48, 38, 86];
const DOURADO        = [214, 168, 72];
const MADEIRA        = [[156, 102, 62], [142, 92, 56], [170, 114, 72]];
const MADEIRA_ESCURA = [62, 36, 24];
const LUZ_QUENTE     = [255, 226, 180];
const LUZ_FOCO       = [200, 172, 136];   // intensidade do canhão

// Canhão de luz: de onde vem e para onde aponta
const FOCO = { x: 0, y: -780, z: 70 };
const ALVO = { x: 0, y: CHAO_Y, z: 10 };

function desenharPalco() {
  desenharPiso();
  desenharCortinaFundo();
  desenharCortinaLateral(-1);
  desenharCortinaLateral(1);
  desenharBambinela();
  desenharRibalta();
}

// Número "aleatório" fixo a partir de n (não muda entre quadros)
function acaso(n) {
  let x = sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - floor(x);
}

// Superfície paramétrica: f(u, v) devolve {x, y, z}, com u e v
// em [0, 1]. Normais por diferenças finitas, viradas para a
// plateia (+z). Fica guardada no cache com a chave dada.
function superficie(chave, f, nu, nv) {
  malha(chave, () => {
    let e = 0.0005;
    for (let j = 0; j < nv; j++) {
      beginShape(TRIANGLE_STRIP);
      for (let i = 0; i <= nu; i++) {
        let u = i / nu;
        for (let v of [j / nv, (j + 1) / nv]) {
          let p = f(u, v);
          let a = f(min(u + e, 1), v);
          let b = f(max(u - e, 0), v);
          let c = f(u, min(v + e, 1));
          let d = f(u, max(v - e, 0));
          let du = createVector(a.x - b.x, a.y - b.y, a.z - b.z);
          let dv = createVector(c.x - d.x, c.y - d.y, c.z - d.z);
          let n = du.cross(dv).normalize();
          if (n.z < 0) n.mult(-1);
          normal(n.x, n.y, n.z);
          vertex(p.x, p.y, p.z);
        }
      }
      endShape();
    }
  });
}

// ------------------------------------------------------------
// Luz do palco (canhão vindo de cima)
// ------------------------------------------------------------

function luzDoPalco() {
  spotLight(
    LUZ_FOCO[0], LUZ_FOCO[1], LUZ_FOCO[2],
    FOCO.x, FOCO.y, FOCO.z,
    ALVO.x - FOCO.x, ALVO.y - FOCO.y, ALVO.z - FOCO.z,
    0.4, 60   // ângulo largo + concentração alta = borda suave
  );
}

// Feixe de luz visível: cones translúcidos somados à cena.
// Começa logo abaixo da bambinela (a ponta fica escondida
// atrás dela) e vai clareando menos perto do chão.
function desenharFeixe() {

  let d = createVector(ALVO.x - FOCO.x, ALVO.y - FOCO.y, ALVO.z - FOCO.z);
  let L = d.mag();
  let inicio = (-380 - FOCO.y) / (ALVO.y - FOCO.y);  // fração onde aparece

  push();
  noLights();
  noStroke();
  blendMode(ADD);

  translate(FOCO.x, FOCO.y, FOCO.z);
  let eixo = createVector(0, 1, 0).cross(d);
  if (eixo.mag() > 0.000001) rotate(acos(d.y / L), eixo);

  let camadas = [
    { r: 200, forca: 0.06 },
    { r: 150, forca: 0.06 },
    { r: 100, forca: 0.07 }
  ];
  let aneis = 8;
  let seg = 40;

  // Ponto (anel k, fatia j) de uma camada, já com a cor
  let ponto = (cam, k, j) => {
    let s = lerp(inicio, 1, k / aneis);
    let ang = TWO_PI * j / seg;
    let f = cam.forca * (1 - 0.5 * s) * min(1, (k / aneis) * 6);
    fill(LUZ_QUENTE[0] * f, LUZ_QUENTE[1] * f, LUZ_QUENTE[2] * f);
    vertex(cos(ang) * cam.r * s, L * s, sin(ang) * cam.r * s);
  };

  // Cores por vértice ficam guardadas junto com a malha
  malha('feixe', () => {
    for (let cam of camadas) {
      beginShape(TRIANGLES);
      for (let k = 0; k < aneis; k++) {
        for (let j = 0; j < seg; j++) {
          ponto(cam, k, j);     ponto(cam, k + 1, j); ponto(cam, k, j + 1);
          ponto(cam, k, j + 1); ponto(cam, k + 1, j); ponto(cam, k + 1, j + 1);
        }
      }
      endShape();
    }
  });

  blendMode(BLEND);
  pop();
}

// ------------------------------------------------------------
// Piso de tábuas
// ------------------------------------------------------------

function desenharPiso() {

  // Estrutura escura: aparece nas frestas e é a frente do palco
  push();
  translate(0, CHAO_Y + 101, -80);
  material(MADEIRA_ESCURA, 5, 8);
  box(1720, 200, 740);
  pop();

  // Tábuas, separadas por tom (uma malha por tom)
  for (let tom = 0; tom < MADEIRA.length; tom++) {
    material(MADEIRA[tom], 22, 10);
    malha('piso' + tom, () => tabuas(tom));
  }

  // Friso dourado na borda da frente
  push();
  translate(0, CHAO_Y + 4, 290);
  material(DOURADO, 90, 30);
  box(1720, 8, 4);
  pop();
}

function tabuas(tom) {
  let largura = 30;
  let fresta = 1.4;
  let zIni = -450;
  let zFim = 288;
  let fila = 0;

  for (let z = zIni; z < zFim; z += largura, fila++) {
    let x = -860 - acaso(fila) * 300;
    let peca = 0;
    while (x < 860) {
      let comp = 240 + acaso(fila * 31 + peca * 7) * 280;
      if (floor(acaso(fila * 13 + peca * 3 + 0.5) * 3) === tom) {
        let x1 = max(x, -860) + fresta / 2;
        let x2 = min(x + comp, 860) - fresta / 2;
        let z1 = z + fresta / 2;
        let z2 = min(z + largura, zFim) - fresta / 2;
        beginShape(TRIANGLE_STRIP);
        normal(0, -1, 0);
        vertex(x1, CHAO_Y, z1);
        vertex(x2, CHAO_Y, z1);
        vertex(x1, CHAO_Y, z2);
        vertex(x2, CHAO_Y, z2);
        endShape();
      }
      x += comp;
      peca++;
    }
  }
}

// ------------------------------------------------------------
// Cortina do fundo (veludo azul-violeta)
// ------------------------------------------------------------

function desenharCortinaFundo() {
  material(FUNDO_PALCO, 8, 6);
  superficie('fundo', (u, v) => ({
    x: lerp(-880, 880, u),
    y: lerp(-760, CHAO_Y + 2, v),
    z: -440 + (9 + 4 * sin(u * 11)) * sin(u * 28 * TWO_PI)
  }), 336, 2);
}

// ------------------------------------------------------------
// Cortinas laterais (veludo vinho, presas com cordão)
// ------------------------------------------------------------

const CORTINA_Z = 120;
const CORTINA_FORA = 900;   // borda de fora (|x|)
const AMARRA_V = 0.6;       // altura do cordão (0 = topo, 1 = chão)
const CORTINA_TOPO = -760;

// Distância da borda de dentro ao centro, de cima a baixo
function bordaCortina(v) {
  if (v < AMARRA_V) {
    let k = v / AMARRA_V;
    return lerp(330, 570, 1 - cos(k * HALF_PI));
  }
  let k = (v - AMARRA_V) / (1 - AMARRA_V);
  return 570 - 95 * sin(k * HALF_PI);
}

// Profundidade das pregas: mais fundas onde o pano está franzido
function pregaCortina(v) {
  return 13 * (CORTINA_FORA - 330) / (CORTINA_FORA - bordaCortina(v));
}

function pontoCortina(lado, u, v) {
  let xi = bordaCortina(v);
  let franzido = exp(-sq((v - AMARRA_V) / 0.08));
  return {
    x: lado * lerp(xi, CORTINA_FORA, u),
    y: lerp(CORTINA_TOPO, CHAO_Y, v),
    z: CORTINA_Z + pregaCortina(v) * sin(u * 8 * TWO_PI + 0.6)
       + 14 * franzido * (1 - u)
  };
}

function desenharCortinaLateral(lado) {

  material(VELUDO, 14, 6);
  superficie('cortina' + lado, (u, v) => pontoCortina(lado, u, v), 112, 64);

  // Cordão dourado passando na frente das pregas
  let y = lerp(CORTINA_TOPO, CHAO_Y, AMARRA_V);
  let xi = bordaCortina(AMARRA_V);
  let zf = CORTINA_Z + pregaCortina(AMARRA_V) + 18;
  let ctrl = [];
  for (let k = 0; k <= 6; k++) {
    let u = k / 6;
    ctrl.push({
      x: lado * lerp(xi - 6, CORTINA_FORA, u),
      y: y + sin(u * PI) * 10,
      z: zf - u * 14,
      r: 4.5
    });
  }
  tubo(ctrl, DOURADO, 90, 30, 1, 1, 6, createVector(0, 0, 1));

  // Borla pendurada na ponta do cordão
  let bx = lado * (xi - 4);
  forma(bx, y + 6, zf, 8, 8, 8, DOURADO, 90, 30);
  forma(bx, y + 18, zf, 5, 9, 5, DOURADO, 90, 30);
  forma(bx, y + 36, zf, 10, 16, 9, [196, 148, 58], 40, 20);
}

// ------------------------------------------------------------
// Bambinela: faixa de veludo no alto, em arcos, com franja
// ------------------------------------------------------------

const BAMBINELA_Z = 175;
const ARCOS = 5;

function fracao(x) {
  return x - floor(x);
}

// Altura da barra da bambinela em cada ponto (u em [0, 1])
function barraBambinela(u) {
  return -440 + 64 * sin(PI * fracao(u * ARCOS));
}

function pontoBambinela(u, v) {
  let caimento = sin(PI * fracao(u * ARCOS));
  return {
    x: lerp(-920, 920, u),
    y: lerp(-800, barraBambinela(u), v),
    z: BAMBINELA_Z + caimento * v * 16 + 7 * sin(v * 4 * TWO_PI) * caimento
  };
}

function desenharBambinela() {

  material(VELUDO, 14, 6);
  superficie('bambinela', pontoBambinela, 150, 48);

  // Galão dourado acompanhando a barra
  let ctrl = [];
  for (let k = 0; k <= ARCOS * 12; k++) {
    let p = pontoBambinela(k / (ARCOS * 12), 1);
    ctrl.push({ x: p.x, y: p.y, z: p.z + 2, r: 3.5 });
  }
  tubo(ctrl, DOURADO, 90, 30, 1, 1, 3, createVector(0, 0, 1));

  // Franja: tirinhas verticais douradas logo abaixo do galão
  material([200, 152, 60], 60, 20);
  superficie('franja', (u, v) => {
    let p = pontoBambinela(u, 1);
    return {
      x: p.x,
      y: p.y + 2 + v * 15,
      z: p.z + 1.5 + 1.4 * sin(u * 900 * TWO_PI)
    };
  }, 3600, 1);

  // Borlas onde os arcos se encontram
  for (let k = 1; k < ARCOS; k++) {
    let p = pontoBambinela(k / ARCOS, 1);
    forma(p.x, p.y + 4, p.z + 4, 7, 7, 7, DOURADO, 90, 30);
    forma(p.x, p.y + 24, p.z + 4, 9, 16, 8, [196, 148, 58], 40, 20);
  }
}

// ------------------------------------------------------------
// Ribalta: lampadinhas na beira do palco
// ------------------------------------------------------------

function desenharRibalta() {
  for (let i = 0; i < 9; i++) {
    let x = lerp(-520, 520, i / 8);

    // Capinha de metal (atrás da lâmpada)
    forma(x, CHAO_Y - 4, 278, 15, 9, 8, [58, 50, 56], 60, 30);

    // Lâmpada acesa
    push();
    emissiveMaterial(255, 214, 150);
    forma(x, CHAO_Y - 6, 283, 8, 7, 6, [255, 236, 200], 0);
    pop();
  }
}

// ------------------------------------------------------------
// Sombra de contato sob os pés (faz parte da personagem)
// ------------------------------------------------------------

function desenharSombra() {
  push();
  translate(0, CHAO_Y - 0.6, 16);
  rotateX(HALF_PI);
  noStroke();
  fill(30, 16, 10, 70);
  ellipse(0, 0, 230, 130, 48);
  fill(30, 16, 10, 90);
  ellipse(0, 0, 170, 80, 48);
  pop();
}

// ============================================================
// REDIMENSIONAMENTO
// ============================================================

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}