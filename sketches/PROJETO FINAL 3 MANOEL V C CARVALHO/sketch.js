const DUR_ABERTURA = 5;     // s
const DUR_CENA     = 10;    // s
const DUR_TRANS    = 0.8;   // meia-duração do fade (s)
const N_CENAS      = 4;
const FIM = DUR_ABERTURA + N_CENAS * DUR_CENA;

const TITULO = 'ABNT NBR 9050/2020 - Acessibilidade a edificações, mobiliário, espaços\ne equipamentos urbanos';
const SUBTITULO = 'Largura para deslocamento em linha reta de pessoas em cadeira de rodas';

let FB = null;          // framebuffer 3D
let OV = null;          // camada 2D (textos e transições)
let LBL = {};           // texturas das cotas
let qW, qH;             // tamanho da área da cena
let inicio = null;      // instante de início do vídeo (ms)

const COR_PELE    = [212, 194, 174];
const COR_QUADRO  = [70, 84, 104];
const COR_PNEU    = [32, 32, 36];
const COR_ASSENTO = [40, 52, 70];

const LEGENDAS = [
  'Uma pessoa em cadeira de rodas – Vistas frontal e superior',
  'Um pedestre e uma pessoa em cadeira de rodas – Vistas frontal e superior',
  'Duas pessoas em cadeira de rodas – Vistas frontal e superior',
  'Transposição de obstáculos isolados'
];

// ------------------------------------------------------------------ setup
function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  LBL.c090 = makeLabel('0,90');
  LBL.c120 = makeLabel('1,20 a 1,50');
  LBL.c150 = makeLabel('1,50 a 1,80');
  LBL.c080 = makeLabel('0,80 mín.');
  LBL.c040 = makeLabel('0,40 máx');
  buildBuffers();
}

function buildBuffers() {
  qW = max(50, width);
  qH = max(50, height);
  if (FB) FB.remove();
  FB = createFramebuffer({ width: qW, height: qH });
  if (OV) OV.remove();
  OV = createGraphics(width, height);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildBuffers();
}

function mousePressed() { inicio = millis(); }
function keyPressed()   { inicio = millis(); }

// opacidade do branco nas transições (0 = sem véu, 255 = branco total)
function veuBranco(T) {
  if (T >= FIM) return 255;
  let a = 0;
  for (let k = 1; k <= N_CENAS + 1; k++) {
    const b = DUR_ABERTURA + (k - 1) * DUR_CENA;     // 5, 15, 25, 35, 45
    const d = abs(T - b);
    if (d < DUR_TRANS) a = max(a, 255 * (1 - d / DUR_TRANS));
  }
  if (T > FIM - DUR_TRANS) a = max(a, 255 * (1 - (FIM - T) / DUR_TRANS));
  // curva suave
  const u = a / 255;
  return 255 * u * u * (3 - 2 * u);
}

// ------------------------------------------------------------------ draw
let erroMsg = null;
function draw() {
  if (erroMsg) { mostraErro(); return; }
  try {
    if (inicio === null) inicio = millis();
    const T = (millis() - inicio) / 1000;      // tempo do vídeo (s)
    noLights();
    OV.clear();

    if (T < DUR_ABERTURA) {
      background(255);
      abertura();
    } else if (T < FIM) {
      background(211, 211, 211);
      const i = min(N_CENAS - 1, floor((T - DUR_ABERTURA) / DUR_CENA));
      const lt = T - DUR_ABERTURA - i * DUR_CENA;   // tempo local da cena (0–10 s)
      const cenas = [cena1, cena2, cena3, cena4];
      FB.begin();
      clear();
      push();
      const cam = cenas[i](window, lt);   // em modo global, as funções do p5 estão em window
      pop();
      FB.end();
      noLights();
      push();
      noStroke();
      image(FB, -width / 2, -height / 2, width, height);
      pop();
      overlay(i, cam);
    } else {
      background(255);
    }

    // véu branco das transições
    const v = veuBranco(T);
    if (v > 0) { OV.noStroke(); OV.fill(255, v); OV.rect(0, 0, width, height); }

    push();
    noStroke();
    translate(0, 0, 2);
    image(OV, -width / 2, -height / 2, width, height);
    pop();
  } catch (e) {
    erroMsg = String(e) + '\n' + String(e && e.stack ? e.stack : '');
    console.error(e);
    mostraErro();
  }
}

function abertura() {
  OV.background(255);
  OV.textFont('Arial');
  OV.noStroke();
  OV.textAlign(CENTER, CENTER);
  // tamanho que cabe na largura da tela
  OV.textStyle(BOLD); OV.textSize(40);
  const linhas = TITULO.split('\n');
  let maxW = 0;
  for (const l of linhas) maxW = max(maxW, OV.textWidth(l));
  const ts = min(40, 40 * width * 0.88 / maxW);
  OV.textSize(ts);
  OV.textLeading(ts * 1.3);
  OV.fill(20);
  OV.text(TITULO, width / 2, height / 2 - ts * 0.9);
  OV.textStyle(NORMAL);
  OV.textSize(20);
  const ss = min(ts * 0.7, 20 * width * 0.88 / OV.textWidth(SUBTITULO));
  OV.textSize(ss);
  OV.fill(70);
  OV.text(SUBTITULO, width / 2, height / 2 + ts * 1.2);
}

function mostraErro() {
  background(255);
  OV.clear();
  OV.fill(200, 0, 0); OV.noStroke(); OV.textSize(16); OV.textAlign(LEFT, TOP);
  OV.text('Erro: ' + erroMsg, 20, 20, width - 40, height - 40);
  push(); noStroke(); translate(0, 0, 2);
  image(OV, -width / 2, -height / 2, width, height);
  pop();
}

// ------------------------------------------------------------------ câmera / luz
// Em cada cena de 10 s a câmera parte da vista frontal, passa pela vista
// superior (metade da cena) e retorna à vista frontal.
function beginScene(g, t, d) {
  g.noLights();
  g.background(211, 211, 211);
  const asp = qW / qH;
  d *= max(1, 1.5 / asp);
  const u = t / DUR_CENA;
  const a = 0.38 * sin(TWO_PI * u);
  const phi = 0.10 + 1.15 * (0.5 - 0.5 * cos(TWO_PI * u));
  const tx = 0, ty = -75, tz = 0;
  g.camera(tx + d * cos(phi) * sin(a), ty - d * sin(phi), tz + d * cos(phi) * cos(a),
           tx, ty, tz, 0, 1, 0);
  g.perspective(PI / 3.2, asp, 10, 6000);
  g.ambientLight(150);
  g.directionalLight(255, 255, 255, 0.35, 0.8, -0.5);
  g.directionalLight(70, 70, 80, -0.5, 0.4, 0.6);
  g.noStroke();
  return { a, phi };
}

// posição ao longo do percurso: de z0 a z1 durante a cena
function percurso(t, z0, z1) { return lerp(z0, z1, constrain(t / DUR_CENA, 0, 1)); }

// ------------------------------------------------------------------ CENA 1
function cena1(g, t) {
  const cam = beginScene(g, t, 560);
  const W = 90, L = 500;
  corredorPiso(g, W, L);
  const z = percurso(t, -230, 170);
  g.push(); g.translate(0, 0, z); cadeiranteCompleto(g, -z / 30, t * 3.2); g.pop();
  g.noLights();
  dimX(g, -W / 2, W / 2, -205, 0, LBL.c090, cam);
  corredorParedes(g, W, L);
  return cam;
}

// ------------------------------------------------------------------ CENA 2
function cena2(g, t) {
  const cam = beginScene(g, t, 580);
  const W = 135 - 15 * cos(TWO_PI * t / DUR_CENA);   // 1,20 → 1,50 → 1,20 m
  const L = 500;
  corredorPiso(g, W, L);
  const z = percurso(t, -230, 170);
  g.push(); g.translate(-W / 2 + 40, 0, z); cadeiranteCompleto(g, -z / 30, t * 3.0); g.pop();
  g.push(); g.translate(W / 2 - 27, 0, z - 35); pessoaEmPe(g, z * 0.05); g.pop();
  g.noLights();
  dimX(g, -W / 2, W / 2, -210, 0, LBL.c120, cam);
  corredorParedes(g, W, L);
  return cam;
}

// ------------------------------------------------------------------ CENA 3
function cena3(g, t) {
  const cam = beginScene(g, t, 610);
  const W = 165 - 15 * cos(TWO_PI * t / DUR_CENA);   // 1,50 → 1,80 → 1,50 m
  const L = 500;
  corredorPiso(g, W, L);
  const zA = percurso(t, -240, 200);
  const zB = percurso(t, 200, -240);
  const dB = 200 - zB;
  g.push(); g.translate(-W / 2 + 38, 0, zA); cadeiranteCompleto(g, -zA / 30, t * 3.2); g.pop();
  g.push(); g.translate(W / 2 - 38, 0, zB); g.rotateY(PI); cadeiranteCompleto(g, -dB / 30, t * 3.2 + 1); g.pop();
  g.noLights();
  dimX(g, -W / 2, W / 2, -205, 0, LBL.c150, cam);
  corredorParedes(g, W, L);
  return cam;
}

// ------------------------------------------------------------------ CENA 4
function cena4(g, t) {
  const cam = beginScene(g, t, 580);
  // piso
  g.push(); g.translate(0, 1, 0); g.rotateX(HALF_PI); g.fill(226, 226, 222); g.plane(900, 700); g.pop();
  g.stroke(195); g.strokeWeight(1);
  for (let z = -300; z <= 300; z += 50) g.line(-300, -0.4, z, 300, -0.4, z);
  g.noStroke();
  const z = percurso(t, -240, 210);
  g.push(); g.translate(0, 0, z); cadeiranteCompleto(g, -z / 30, t * 3.0); g.pop();
  g.noLights();
  dimX(g, -40, 40, -178, 20, LBL.c080, cam);
  dimZ(g, 60, -203, -20, 20, LBL.c040, cam);
  // pilares 40 x 40 cm, vão livre de 80 cm – mesmo acabamento das paredes dos corredores
  // (desenhados por último por serem translúcidos)
  for (const s of [-1, 1]) {
    g.push();
    g.translate(s * 60, -100, 0);
    g.stroke(90, 120, 170, 150); g.strokeWeight(1);
    g.fill(110, 145, 195, 38);
    g.box(40, 200, 40);
    g.pop();
  }
  g.noStroke();
  return cam;
}

// ------------------------------------------------------------------ corredor
function corredorPiso(g, W, L) {
  g.noStroke();
  g.push(); g.translate(0, 1, 0); g.rotateX(HALF_PI); g.fill(226, 226, 222); g.plane(W + 600, L + 250); g.pop();
  g.push(); g.rotateX(HALF_PI); g.fill(200, 208, 216); g.plane(W, L); g.pop();
  g.stroke(178); g.strokeWeight(1);
  for (let z = -L / 2; z <= L / 2; z += 50) g.line(-W / 2, -0.4, z, W / 2, -0.4, z);
  g.stroke(60); g.strokeWeight(1.5);
  tracejada(g, -W / 2, -0.6, -L / 2, -W / 2, -0.6, L / 2, 12);
  tracejada(g,  W / 2, -0.6, -L / 2,  W / 2, -0.6, L / 2, 12);
  g.noStroke();
}

function corredorParedes(g, W, L) {
  g.noStroke();
  g.fill(110, 145, 195, 38);
  for (const s of [-1, 1]) {
    g.push(); g.translate(s * W / 2, -110, 0); g.rotateY(HALF_PI); g.plane(L, 220); g.pop();
  }
  g.stroke(90, 120, 170, 150); g.strokeWeight(1);
  for (const s of [-1, 1]) {
    g.line(s * W / 2, -220, -L / 2, s * W / 2, -220, L / 2);
    g.line(s * W / 2, 0, -L / 2, s * W / 2, -220, -L / 2);
    g.line(s * W / 2, 0, L / 2, s * W / 2, -220, L / 2);
  }
  g.noStroke();
}

// ------------------------------------------------------------------ cotas
function dimX(g, x1, x2, y, z, lbl, cam) {
  g.stroke(25); g.strokeWeight(1.7);
  g.line(x1, y, z, x2, y, z);
  const k = 9;
  g.line(x1, y, z, x1 + k, y - 3.5, z); g.line(x1, y, z, x1 + k, y + 3.5, z);
  g.line(x2, y, z, x2 - k, y - 3.5, z); g.line(x2, y, z, x2 - k, y + 3.5, z);
  g.strokeWeight(1.2);
  tracejada(g, x1, 0, z, x1, y - 8, z, 8);
  tracejada(g, x2, 0, z, x2, y - 8, z, 8);
  g.noStroke();
  rotulo(g, lbl, (x1 + x2) / 2, y - 19, z, cam, 30);
}

function dimZ(g, x, y, z1, z2, lbl, cam) {
  g.stroke(25); g.strokeWeight(1.7);
  g.line(x, y, z1, x, y, z2);
  const k = 7;
  g.line(x, y, z1, x - 3, y, z1 + k); g.line(x, y, z1, x + 3, y, z1 + k);
  g.line(x, y, z2, x - 3, y, z2 - k); g.line(x, y, z2, x + 3, y, z2 - k);
  g.line(x - 6, y, z1, x + 6, y, z1); g.line(x - 6, y, z2, x + 6, y, z2);
  g.noStroke();
  rotulo(g, lbl, x, y - 20, (z1 + z2) / 2, cam, 26);
}

function tracejada(g, x1, y1, z1, x2, y2, z2, seg) {
  const d = dist(x1, y1, z1, x2, y2, z2);
  const n = max(1, floor(d / seg));
  for (let i = 0; i < n; i += 2) {
    const a = i / n, b = min(1, (i + 1) / n);
    g.line(lerp(x1, x2, a), lerp(y1, y2, a), lerp(z1, z2, a),
           lerp(x1, x2, b), lerp(y1, y2, b), lerp(z1, z2, b));
  }
}

// rótulo sempre voltado para a câmera
function rotulo(g, L, x, y, z, cam, h) {
  g.push();
  g.noStroke();
  g.translate(x, y, z);
  g.rotateY(cam.a);
  g.rotateX(cam.phi);
  g.texture(L.img);
  g.plane(h * L.r, h);
  g.pop();
}

function makeLabel(str) {
  const ts = 46, H = 70;
  const m = createGraphics(10, 10);
  m.textSize(ts); m.textStyle(BOLD);
  const w = ceil(m.textWidth(str)) + 36;
  m.remove();
  const p = createGraphics(w, H);
  p.clear();
  p.noStroke();
  p.fill(255, 255, 255, 235);
  p.rect(0, 0, w, H, 14);
  p.fill(15);
  p.textSize(ts); p.textStyle(BOLD);
  p.textAlign(CENTER, CENTER);
  p.text(str, w / 2, H / 2 + 2);
  return { img: p, r: w / H };
}


// ------------------------------------------------------------------ figura humana genérica
function limb(g, len, r) {
  g.push(); g.translate(0, len / 2, 0); g.cylinder(r, len, 10, 1); g.pop();
  g.push(); g.translate(0, len, 0); g.sphere(r, 10, 6); g.pop();
}

function braco(g, s, sh, el, ab) {
  g.rotateZ(-s * ab);
  g.rotateX(sh);
  limb(g, 29, 4.6);
  g.translate(0, 29, 0);
  g.rotateX(el);
  limb(g, 26, 3.9);
  g.translate(0, 27, 0);
  g.sphere(4.6, 8, 6);
}

function perna(g, hip, knee) {
  g.rotateX(hip);
  limb(g, 44, 7);
  g.translate(0, 44, 0);
  g.rotateX(knee);
  limb(g, 43, 5.5);
  g.translate(0, 43, 0);
  g.rotateX(-(hip + knee));
  g.translate(0, 1, 6);
  g.box(9.5, 6, 24);
}

// tronco, cabeça e braços – origem no centro do quadril
function troncoSuperior(g, bE, bD, lean) {
  g.push();
  g.rotateX(lean);
  g.push(); g.translate(0, -5, 0); g.box(31, 16, 19); g.pop();
  g.push(); g.translate(0, -33, 0); g.ellipsoid(17.5, 24, 10.5, 12, 8); g.pop();
  g.push(); g.translate(0, -62, 0); g.cylinder(5, 12, 8, 1); g.pop();
  g.push(); g.translate(0, -75, 0); g.sphere(11, 14, 10); g.pop();
  for (const s of [-1, 1]) {
    const b = s < 0 ? bE : bD;
    g.push(); g.translate(s * 19, -51, 0); g.sphere(6, 8, 6); braco(g, s, b.sh, b.el, b.ab); g.pop();
  }
  g.pop();
}

// pessoa em pé (≈1,75 m) caminhando
function pessoaEmPe(g, ph) {
  g.fill(...COR_PELE);
  const sw = 0.42 * sin(ph);
  g.push();
  g.translate(0, -92 - 1.5 * abs(cos(ph)), 0);
  for (const s of [-1, 1]) {
    g.push();
    g.translate(s * 9.5, 0, 0);
    perna(g, s * sw, -0.6 * max(0, s * cos(ph)));
    g.pop();
  }
  troncoSuperior(g,
    { sh:  sw * 0.8, el: 0.2, ab: 0.08 },
    { sh: -sw * 0.8, el: 0.2, ab: 0.08 }, 0);
  g.pop();
}

// pessoa sentada (mesmo modelo) impulsionando os aros
function pessoaSentada(g, ph) {
  g.fill(...COR_PELE);
  g.push();
  g.translate(0, -52, 2);
  for (const s of [-1, 1]) {
    g.push(); g.translate(s * 9.5, 0, 0); perna(g, HALF_PI, -(HALF_PI - 0.18)); g.pop();
  }
  const b = { sh: -0.05 + 0.3 * sin(ph), el: 0.45 + 0.25 * sin(ph - 0.8), ab: 0.2 };
  troncoSuperior(g, b, b, -0.08);
  g.pop();
}

// ------------------------------------------------------------------ cadeira de rodas (≈0,70 x 1,00 m)
function cadeiraDeRodas(g, rot) {
  g.noStroke();
  // rodas traseiras
  for (const s of [-1, 1]) {
    g.push();
    g.translate(s * 32, -30, -8);
    g.rotateX(rot);
    g.fill(...COR_PNEU);
    g.push(); g.rotateY(HALF_PI); g.torus(28.5, 2.4, 22, 6); g.pop();
    g.fill(150, 155, 165);
    g.push(); g.translate(s * 3, 0, 0); g.rotateY(HALF_PI); g.torus(24.5, 1, 18, 4); g.pop();
    for (let k = 0; k < 6; k++) {
      g.push(); g.rotateX(k * PI / 6); g.cylinder(0.6, 54, 4, 1); g.pop();
    }
    g.push(); g.rotateZ(HALF_PI); g.cylinder(3.5, 7, 8, 1); g.pop();
    g.pop();
  }
  g.fill(...COR_QUADRO);
  g.push(); g.translate(0, -30, -8); g.rotateZ(HALF_PI); g.cylinder(1.4, 64, 6, 1); g.pop();
  for (const s of [-1, 1]) {
    // rodízios dianteiros
    g.push();
    g.translate(s * 22, -8, 38);
    g.fill(...COR_PNEU);
    g.push(); g.rotateY(HALF_PI); g.torus(6.5, 2, 12, 5); g.pop();
    g.fill(...COR_QUADRO);
    g.push(); g.translate(0, -12, 0); g.box(2, 16, 2); g.pop();
    g.pop();
    g.fill(...COR_QUADRO);
    g.push(); g.translate(s * 23, -44, 12); g.box(3, 3, 52); g.pop();           // longarina
    g.push(); g.translate(s * 23, -31, 37); g.box(3, 28, 3); g.pop();           // tubo dianteiro
    g.push(); g.translate(s * 23, -71, -14); g.box(3, 56, 3); g.pop();          // encosto
    g.push(); g.translate(s * 23, -98, -19); g.box(3, 3, 11); g.pop();          // manopla
    g.push(); g.translate(s * 25, -68, 6); g.box(5, 3, 28); g.pop();            // apoio de braço
    g.push(); g.translate(s * 25, -57, 16); g.box(2.5, 20, 2.5); g.pop();
    g.push(); g.translate(s * 15, -25, 44); g.rotateX(-0.4); g.box(2.5, 38, 2.5); g.pop();
    g.fill(55);
    g.push(); g.translate(s * 9, -7, 51); g.box(15, 2, 12); g.pop();            // apoio de pés
  }
  g.fill(...COR_ASSENTO);
  g.push(); g.translate(0, -47, 12); g.box(44, 5, 44); g.pop();
  g.push(); g.translate(0, -73, -14); g.box(44, 38, 3); g.pop();
}

function cadeiranteCompleto(g, rot, ph) {
  cadeiraDeRodas(g, rot);
  pessoaSentada(g, ph);
}

// ------------------------------------------------------------------ legendas 2D
function overlay(i, cam) {
  OV.textFont('Arial');
  OV.noStroke();

  // tipo de vista atual
  const vista = cam.phi < 0.4 ? 'vista frontal' : cam.phi > 0.95 ? 'vista superior' : 'perspectiva';
  OV.fill(60); OV.textStyle(NORMAL); OV.textSize(constrain(height * 0.022, 11, 18));
  OV.textAlign(LEFT, TOP);
  OV.text(vista + '   ·   cotas em metros', 20, 20);

  // legenda – mesma fonte e mesmo tamanho em todas as cenas
  OV.textStyle(BOLD);
  OV.textSize(20);
  let maxW = 0;
  for (const s of LEGENDAS) maxW = max(maxW, OV.textWidth(s));
  const cs = min(28, 20 * width * 0.9 / maxW);
  const bh = cs * 2.4;
  OV.fill(255, 255, 255, 220);
  OV.rect(0, height - bh, width, bh);
  OV.fill(15);
  OV.textSize(cs);
  OV.textAlign(CENTER, CENTER);
  OV.text(LEGENDAS[i], width / 2, height - bh / 2);
}