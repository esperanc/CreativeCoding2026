/*
  ================================================================
  PANORAMA · FASE 1: A PINTURA
  ================================================================
  Em 1888, Victor Meirelles e o belga Henri Langerock pintaram o
  "Panorama do Rio de Janeiro": uma tela circular de 360°, montada
  dentro de uma rotunda. O público subia a uma plataforma no centro
  e ficava cercado pela cidade, com um velário escondendo a borda de
  cima da tela e um parapeito escondendo a de baixo. O panorama foi
  exibido em Bruxelas, na Exposição Universal de Paris (1889) e no
  Rio. A tela não sobreviveu; restaram estudos.

  Este projeto reconstrói, à sua maneira, essa experiência. Na fase 1,
  a baía de Guanabara do fim do século XIX é pintada por código, aos
  poucos, diante de quem olha: o céu, as nuvens, a serra ao longe, a
  água, o Pão de Açúcar, o Corcovado ainda sem o Cristo (que só viria
  em 1931), o Morro do Castelo (arrasado em 1922), os telhados, as
  igrejas, os Arcos da Lapa, os navios a vela e a vapor. Cada
  execução pinta uma tarde diferente. A geografia é aproximada, como
  vista do centro da cidade.

  ----------------------------------------------------------------
  INTERAÇÃO
  ----------------------------------------------------------------
  - Arrastar (ou ← →) gira a vista; a roda do mouse aproxima e afasta.
  - Enquanto a tela é pintada, a vista acompanha o pincel. Clicar
    sem arrastar (ou a tecla P) apressa o pintor.
  - L mostra e esconde as legendas e a rosa dos ventos.
  - R pinta outra tarde. Espaço para o giro automático.

  ----------------------------------------------------------------
  TÉCNICAS
  ----------------------------------------------------------------
  - A tela inteira (360° × 73°, 15 pixels por grau) é um
    createGraphics de 5400 × 1100. A vista mostra só um pedaço dela,
    recortado e ampliado com o drawImage() do canvas; quando a janela
    passa do fim, o pedaço é desenhado em duas partes, e a faixa se
    fecha sem emenda.
  - Para fechar sem emenda também na pintura, todo noise() é lido num
    círculo: noise(cos(θ), sin(θ)) dá o mesmo valor em 0° e em 360°;
    e toda pincelada perto da borda é repetida do outro lado.
  - Montanhas como perfis de elevação por azimute (gaussianas,
    superelipses e ruído), em quatro planos. Quanto mais longe, mais
    a cor se mistura à bruma (perspectiva atmosférica). A luz da
    tarde vem do oeste: o que está do lado do sol fica em contraluz,
    o que está do outro lado fica dourado.
  - Pintura em camadas, do fundo para a frente, feita de milhares de
    pinceladas (elipses giradas, translúcidas, com cor variando),
    desenhadas direto no drawingContext do buffer, que é bem mais
    rápido. O trabalho, inclusive o cálculo das montanhas, é dividido
    em pequenas tarefas e cada quadro executa só as que cabem em
    alguns milissegundos: a tela vai aparecendo e nenhum laço demora.
  - Casario em fileiras com escala que cresce com a proximidade;
    igrejas e marcos da cidade desenhados com primitivas.
  - Grão de tela gerado com pixels e aplicado por cima; moldura da
    rotunda (velário, parapeito, placa) desenhada à parte na tela.
  ================================================================
*/

// ---------------------------------------------------------------
// A TELA
// ---------------------------------------------------------------
const PX = 15;                 // pixels por grau
const LARG = 360 * PX;         // 5400
const ALTURA = 1100;
const HORIZ = 640;             // linha do horizonte na tela
const EXAG = 1.8;              // exagero vertical, como faziam os pintores
const SOL = { az: 282, el: 13 };

const FONTE = "'IM Fell English', 'Georgia', 'Times New Roman', serif";
const URL_FONTE = "https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&display=swap";

// cores
const BRUMA = [236, 223, 198];
const ZENITE = [112, 146, 186];
const OURO = [255, 206, 140];
const PAREDES = [[240, 234, 218], [230, 210, 172], [218, 184, 160], [204, 200, 190], [238, 222, 192], [196, 174, 152], [226, 196, 140]];
const TELHAS = [[160, 82, 58], [176, 98, 66], [140, 72, 52], [190, 114, 76], [150, 90, 70]];

// os marcos, para as legendas (azimute em graus, a partir do norte)
const MARCOS = [
  { az: 22, nome: "Serra dos Órgãos · Dedo de Deus", camada: 0 },
  { az: 88, nome: "Niterói", camada: 1 },
  { az: 130, nome: "Entrada da baía", camada: 1 },
  { az: 157, nome: "Pão de Açúcar", camada: 1 },
  { az: 211, nome: "Corcovado, ainda sem o Cristo (1931)", camada: 1 },
  { az: 254, nome: "Maciço da Tijuca", camada: 1 },
  { az: 102, nome: "Morro do Castelo, arrasado em 1922", camada: 2 },
  { az: 4, nome: "Mosteiro de São Bento", camada: 2 },
  { az: 357, nome: "Candelária", camada: 3 },
  { az: 30, nome: "Ilha das Cobras", camada: 2 },
  { az: 170, nome: "Outeiro da Glória", camada: 2 },
  { az: 197, nome: "Arcos da Lapa", camada: 3 },
  { az: 222, nome: "Santa Teresa", camada: 2 }
];

// ---------------------------------------------------------------
// ESTADO
// ---------------------------------------------------------------
let pano;                       // a tela de 360°
let grao;                       // ladrilho de grão de tela
let tarefas = [], proxima = 0;
let pincelX = 0;                // onde o pintor está
let pressa = false;
let semente = 0;
let vista = { az: 150, fov: 62, vel: 0, centroY: HORIZ - 80 };
let girar = true, legendas = true;
let ultimoToque = -1e9, pressao = null;
let perfis = [];                // elevação (px acima da base) de cada plano, por coluna
let marcosY = {};

// ================================================================
// SETUP / DRAW
// ================================================================
function setup() {
  createElement("link").attribute("rel", "stylesheet").attribute("href", URL_FONTE);
  const lado = min(windowWidth, windowHeight);
  createCanvas(lado, lado);
  pano = createGraphics(LARG, ALTURA);
  pano.pixelDensity(1);
  grao = criarGrao(256);
  novaPintura();
}

function windowResized() {
  const lado = min(windowWidth, windowHeight);
  resizeCanvas(lado, lado);
}

function draw() {
  pintarUmPouco();
  atualizarVista();
  background(20, 17, 14);
  desenharVista();
  desenharMoldura();
  if (legendas) desenharLegendas();
}

// o elemento <canvas> de um p5.Graphics
function elementoDe(g) {
  return g.elt || g.canvas || (g._renderer && (g._renderer.canvas || g._renderer.elt));
}

// ================================================================
// A VISTA
// ================================================================
function atualizarVista() {
  const dt = min(deltaTime, 50) / 1000;
  const pintandoAinda = proxima < tarefas.length;
  if (keyIsDown(LEFT_ARROW)) { vista.az -= 40 * dt; ultimoToque = millis(); }
  if (keyIsDown(RIGHT_ARROW)) { vista.az += 40 * dt; ultimoToque = millis(); }
  const parado = millis() - ultimoToque > 4000 && !pressao;
  if (parado && pintandoAinda) {
    // acompanha o pincel
    const alvo = pincelX / PX;
    vista.az += difAz(alvo, vista.az) * min(1, dt * 1.2);
  } else if (parado && girar) {
    vista.az += 2.2 * dt;
  }
  vista.az += vista.vel * dt;
  vista.vel *= Math.pow(0.08, dt);
  vista.az = ((vista.az % 360) + 360) % 360;
}

// Desenha o pedaço da tela que cabe na janela; se a janela passar do
// fim da tela, desenha em duas partes.
function desenharVista() {
  const sw = vista.fov * PX;
  const sh = min(ALTURA, sw);
  const sy = constrain(vista.centroY - sh / 2, 0, ALTURA - sh);
  let sx = (vista.az - vista.fov / 2) * PX;
  sx = ((sx % LARG) + LARG) % LARG;
  const escala = width / sw;
  const ctx = drawingContext, fonte = elementoDe(pano);
  if (sx + sw <= LARG) {
    ctx.drawImage(fonte, sx, sy, sw, sh, 0, 0, width, height);
  } else {
    const a = LARG - sx;
    ctx.drawImage(fonte, sx, sy, a, sh, 0, 0, a * escala, height);
    ctx.drawImage(fonte, 0, sy, sw - a, sh, a * escala, 0, (sw - a) * escala, height);
  }
  vista.sy = sy; vista.sh = sh; vista.sw = sw;
}

// coordenada da tela de 360° → posição na janela
function naJanela(az, y) {
  const x = (difAz(az, vista.az) / vista.fov + 0.5) * width;
  return { x, y: (y - vista.sy) / vista.sh * height };
}

// ================================================================
// A MOLDURA DA ROTUNDA: velário em cima, parapeito embaixo
// ================================================================
function desenharMoldura() {
  const w = width, h = height, s = w / 800;
  const ctx = drawingContext;

  // vinheta: a rotunda era escura, só a tela recebia luz
  const g = ctx.createRadialGradient(w / 2, h * 0.5, w * 0.25, w / 2, h * 0.5, w * 0.78);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,8,6,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // velário (o tecido que esconde a borda de cima e a claraboia)
  noStroke();
  fill(38, 31, 26);
  rect(0, 0, w, h * 0.085);
  const ondas = 9;
  for (let i = 0; i <= ondas; i++) {
    const cx = (i + 0.5) * w / ondas - ((vista.az * 6 * s) % (w / ondas));
    fill(38, 31, 26);
    ellipse(cx, h * 0.085, w / ondas * 1.04, h * 0.05);
    stroke(70, 58, 46, 120);
    strokeWeight(1 * s);
    line(cx - w / ondas * 0.35, h * 0.012, cx - w / ondas * 0.3, h * 0.095);
    noStroke();
  }
  // franja dourada
  stroke(150, 118, 60, 160);
  strokeWeight(1.2 * s);
  for (let x = 0; x < w; x += 4 * s) line(x, h * 0.088, x, h * 0.088 + 3 * s);
  noStroke();

  // parapeito da plataforma
  const yCor = h * 0.84;
  fill(26, 20, 16);
  rect(0, yCor, w, h - yCor);
  // balaústres
  const n = 13;
  const desl = -((vista.az * 9 * s) % (w / n));
  for (let i = -1; i <= n + 1; i++) {
    const x = desl + (i + 0.5) * w / n;
    desenharBalaustre(x, yCor + 10 * s, h - 22 * s, s);
  }
  // corrimão
  fill(70, 46, 30);
  rect(0, yCor - 4 * s, w, 16 * s);
  fill(110, 76, 48);
  rect(0, yCor - 4 * s, w, 4 * s);
  fill(40, 26, 18);
  rect(0, h - 22 * s, w, 22 * s);
  // placa de latão
  const pw = 230 * s, ph = 22 * s;
  fill(150, 120, 60);
  rect(w / 2 - pw / 2, h - 18 * s, pw, ph * 0.72, 2 * s);
  fill(60, 44, 20);
  textFont(FONTE);
  textAlign(CENTER, CENTER);
  textSize(9.5 * s);
  text("PANORAMA DO RIO DE JANEIRO", w / 2, h - 10.5 * s);

  // a pintura em andamento
  if (proxima < tarefas.length) {
    fill(220, 200, 160, 200);
    textSize(13 * s);
    textStyle(ITALIC);
    text(`o pintor trabalha · ${floor(proxima / tarefas.length * 100)}%`, w / 2, h * 0.04);
    textStyle(NORMAL);
  }
}

function desenharBalaustre(x, y0, y1, s) {
  const alt = y1 - y0;
  fill(58, 40, 28);
  rect(x - 6 * s, y0, 12 * s, alt);
  fill(72, 50, 34);
  ellipse(x, y0 + alt * 0.42, 22 * s, alt * 0.5);
  rect(x - 9 * s, y0, 18 * s, 6 * s);
  rect(x - 9 * s, y1 - 6 * s, 18 * s, 6 * s);
  fill(96, 68, 44, 140);
  ellipse(x - 4 * s, y0 + alt * 0.4, 5 * s, alt * 0.36);
}

// Legendas como na "chave" que se dava ao visitante: nome e um fio
// até o ponto. E a rosa dos ventos sob o velário.
function desenharLegendas() {
  const s = width / 800;
  textFont(FONTE);
  textAlign(CENTER, BOTTOM);
  for (const m of MARCOS) {
    const y = marcosY[m.az];
    if (y === undefined) continue;
    const p = naJanela(m.az, y);
    if (p.x < -50 || p.x > width + 50) continue;
    const topo = max(height * 0.14, p.y - 40 * s - (m.camada % 2) * 18 * s);
    stroke(250, 240, 220, 150);
    strokeWeight(0.8 * s);
    line(p.x, p.y - 4 * s, p.x, topo + 2 * s);
    noStroke();
    fill(255, 248, 232, 230);
    textStyle(ITALIC);
    textSize(12 * s);
    text(m.nome, p.x, topo);
  }
  textStyle(NORMAL);
  // rosa dos ventos
  const pontos = { 0: "N", 45: "NE", 90: "L", 135: "SE", 180: "S", 225: "SO", 270: "O", 315: "NO" };
  textAlign(CENTER, TOP);
  for (let a = 0; a < 360; a += 15) {
    const x = (difAz(a, vista.az) / vista.fov + 0.5) * width;
    if (x < 0 || x > width) continue;
    stroke(200, 170, 110, 160);
    strokeWeight(1 * s);
    const forte = a % 45 === 0;
    line(x, height * 0.1, x, height * 0.1 + (forte ? 7 : 3) * s);
    noStroke();
    if (forte) {
      fill(220, 196, 140);
      textSize(10 * s);
      text(pontos[a], x, height * 0.1 + 8 * s);
    }
  }
}

// ================================================================
// INTERAÇÃO
// ================================================================
function mousePressed() {
  pressao = { x: mouseX, y: mouseY };
  ultimoToque = millis();
}

function mouseDragged() {
  if (!pressao) return;
  const d = movedX * vista.fov / width;
  vista.az -= d;
  vista.vel = -d / max(0.016, deltaTime / 1000);
  vista.vel = constrain(vista.vel, -120, 120);
  ultimoToque = millis();
}

function mouseReleased() {
  if (pressao && Math.hypot(mouseX - pressao.x, mouseY - pressao.y) < 5) pressa = true;
  pressao = null;
  ultimoToque = millis();
}

function mouseWheel(e) {
  vista.fov = constrain(vista.fov * (1 + e.delta * 0.001), 32, 72);
  ultimoToque = millis();
  return false;
}

function keyPressed() {
  const k = String(key).toLowerCase();
  if (k === "l") legendas = !legendas;
  if (k === "r") novaPintura();
  if (k === "p") pressa = true;
  if (k === " ") girar = !girar;
  if (k === " " || keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) return false;
}

// ================================================================
// O PINTOR: tarefas pequenas, executadas um pouco a cada quadro
// ================================================================
function pintarUmPouco() {
  const limite = pressa ? 40 : 9;
  const t0 = performance.now();
  while (proxima < tarefas.length && performance.now() - t0 < limite) {
    tarefas[proxima]();
    proxima++;
  }
  if (proxima >= tarefas.length) pressa = false;
}

function novaPintura() {
  semente = random(1000);
  noiseSeed(floor(random(1e6)));
  tarefas = [];
  proxima = 0;
  pressa = false;
  planejarPerfis();
  const g = pano;

  tarefas.push(() => g.clear());
  planejarCeu(g);
  planejarNuvens(g);
  planejarMontanhas(g, 0);
  planejarAgua(g);
  planejarMontanhas(g, 1);
  planejarIlhas(g);
  planejarNavios(g, 0, 0.55);
  planejarMontanhas(g, 2);
  planejarCidade(g);
  planejarMarcos(g);
  planejarNavios(g, 0.55, 1);
  planejarPassaros(g);
  planejarAcabamento(g);
}

// ================================================================
// GEOGRAFIA: elevação (em graus) de cada plano, por azimute
// ================================================================
function difAz(a, b) {
  return ((a - b + 540) % 360) - 180;
}

// ruído lido num círculo: fecha sem emenda em 0° = 360°
function rc(az, escala, k) {
  const t = az * Math.PI / 180;
  return noise(semente + k * 17 + escala * Math.cos(t), semente + k * 31 + escala * Math.sin(t));
}

function gauss(d, w) {
  return Math.exp(-(d * d) / (2 * w * w));
}

function suave(x, a, b) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// 1 dentro do arco [centro − meia, centro + meia], com bordas suaves
function banda(az, centro, meia, borda) {
  const d = Math.abs(difAz(az, centro));
  return 1 - suave(d, meia - borda, meia + borda);
}

// uma superelipse: lados íngremes e topo arredondado (o Pão de Açúcar)
function domo(d, meia, alt, expoente) {
  const t = Math.abs(d) / meia;
  return t >= 1 ? 0 : alt * Math.pow(1 - Math.pow(t, expoente), 0.55);
}

function elevacao(plano, az) {
  if (plano === 0) {
    // a Serra dos Órgãos, ao fundo, com o Dedo de Deus
    return banda(az, 15, 46, 9) * (0.9 + 1.4 * rc(az, 2.5, 1) + 0.5 * rc(az, 9, 2))
      + 1.5 * gauss(difAz(az, 22), 0.3) + 0.7 * gauss(difAz(az, 23.5), 1.1);
  }
  if (plano === 1) {
    const niteroi = banda(az, 88, 37, 6) * (0.7 + 1.6 * rc(az, 3.5, 3) + 0.4 * rc(az, 12, 4));
    const entrada = 1.4 * gauss(difAz(az, 131), 2.6) + 0.9 * gauss(difAz(az, 124), 2);
    const pao = domo(difAz(az, 157.5), 3.3, 4.7, 2.8);
    const urca = domo(difAz(az, 153), 3.4, 2.2, 2);
    const dc = difAz(az, 211);
    const corcovado = 6.8 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(dc) / (dc < 0 ? 4.6 : 3.2), 1.5)), 0.85) + 3 * gauss(dc, 7);
    const tijuca = banda(az, 252, 36, 8) * (3 + 1.7 * rc(az, 4, 5)) + 1.6 * gauss(difAz(az, 254), 2.4);
    const oeste = banda(az, 300, 25, 8) * (1.4 + 1.2 * rc(az, 4, 6));
    return Math.max(niteroi, entrada, pao, urca, corcovado, tijuca, oeste);
  }
  if (plano === 2) {
    // morros próximos, que saem do meio do casario
    const santaTeresa = banda(az, 224, 30, 7) * (1.9 + 1.7 * rc(az, 3, 7)) * (0.7 + 0.3 * suave(az, 195, 230));
    const castelo = domo(difAz(az, 102), 8, 2.5, 2);
    const saoBento = domo(difAz(az, 4), 4.5, 1.15, 2);
    const providencia = banda(az, 330, 14, 5) * (1.3 + 0.8 * rc(az, 5, 8));
    const gloria = domo(difAz(az, 170), 3, 1.1, 2);
    return Math.max(santaTeresa, castelo, saoBento, providencia, gloria);
  }
  return 0;
}

// onde há baía na frente (leste e sudeste)
function agua(az) {
  return banda(az, 92, 78, 8);
}

// linha onde começa o casario, abaixo do horizonte
function yCidade(az) {
  return HORIZ + EXAG * PX * (0.9 + 2.4 * agua(az)) + 6 * (rc(az, 8, 9) - 0.5);
}

function yBase(plano, az) {
  if (plano === 0) return HORIZ + 2;
  if (plano === 1) return HORIZ + EXAG * PX * 0.7;
  return yCidade(az) + 4;
}

// topo de cada plano em cada coluna da tela (para as pinceladas),
// calculado em pedaços, como tarefas do pintor
function planejarPerfis() {
  const n = LARG / 3;
  perfis = [0, 1, 2].map(() => new Float32Array(n).fill(-1));
  for (let i0 = 0; i0 < n; i0 += 120) {
    tarefas.push(() => {
      for (let i = i0; i < Math.min(n, i0 + 120); i++) {
        const az = i * 3 / PX;
        for (let p = 0; p < 3; p++) {
          const e = elevacao(p, az);
          perfis[p][i] = e > 0.02 ? yBase(p, az) - e * PX * EXAG : -1;
        }
      }
    });
  }
  tarefas.push(calcularMarcos);
}

function calcularMarcos() {
  marcosY = {};
  for (const m of MARCOS) {
    if (m.camada === 3) continue;          // marcos do casario: a posição vem quando são pintados
    const p = min(2, m.camada);
    const yTopo = perfis[p][floor(m.az * PX / 3) % perfis[p].length];
    marcosY[m.az] = yTopo > 0 ? yTopo : yCidade(m.az) - 10;
  }
}

function topo(plano, x) {
  const i = floor((((x % LARG) + LARG) % LARG) / 3);
  return perfis[plano][i];
}

// luz da tarde: 0 em contraluz (do lado do sol), 1 do lado oposto
function luz(az) {
  return 0.5 - 0.5 * Math.cos(difAz(az, SOL.az) * PI / 180);
}

function misturar(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// ================================================================
// PINCELADAS
// ================================================================
// uma pincelada: elipse girada; perto da borda, repete do outro lado
function pincel(g, x, y, comp, larg, ang, cor, alfa) {
  const ctx = g.drawingContext;
  ctx.fillStyle = `rgba(${Math.round(cor[0])},${Math.round(cor[1])},${Math.round(cor[2])},${alfa / 255})`;
  const desenha = xx => {
    ctx.beginPath();
    ctx.ellipse(xx, y, Math.max(0.1, comp / 2), Math.max(0.1, larg / 2), ang, 0, Math.PI * 2);
    ctx.fill();
  };
  desenha(x);
  if (x < comp) desenha(x + LARG);
  if (x > LARG - comp) desenha(x - LARG);
}

// polígono que pode atravessar a borda: desenha em x e em x ± LARG
function poligono(g, pts, cor, alfa = 255) {
  g.fill(cor[0], cor[1], cor[2], alfa);
  for (const off of [-LARG, 0, LARG]) {
    const minX = Math.min(...pts.map(p => p[0])) + off, maxX = Math.max(...pts.map(p => p[0])) + off;
    if (maxX < 0 || minX > LARG) continue;
    g.beginShape();
    for (const p of pts) g.vertex(p[0] + off, p[1]);
    g.endShape(CLOSE);
  }
}

// ================================================================
// CÉU E NUVENS
// ================================================================
function planejarCeu(g) {
  const faixa = 30;
  for (let x0 = 0; x0 < LARG; x0 += faixa * 12) {
    tarefas.push(() => {
      const ctx = g.drawingContext;
      for (let x = x0; x < min(LARG, x0 + faixa * 12); x += faixa) {
        const az = (x + faixa / 2) / PX;
        const brilho = gauss(difAz(az, SOL.az), 38);
        const zen = misturar(ZENITE, [150, 160, 196], 0.3 * brilho);
        const hor = misturar(BRUMA, OURO, 0.75 * brilho);
        const meio = misturar(zen, hor, 0.55);
        const gr = ctx.createLinearGradient(0, 0, 0, HORIZ + 30);
        gr.addColorStop(0, `rgb(${zen.map(v => Math.round(v))})`);
        gr.addColorStop(0.55, `rgb(${meio.map(v => Math.round(v))})`);
        gr.addColorStop(1, `rgb(${hor.map(v => Math.round(v))})`);
        ctx.fillStyle = gr;
        ctx.fillRect(x, 0, faixa + 1, HORIZ + 30);
      }
    });
  }
  // o brilho do sol, baixo, a oeste (sem disco: escondido na bruma)
  tarefas.push(() => {
    const ctx = g.drawingContext;
    const sx = SOL.az * PX, sy = HORIZ - SOL.el * PX * EXAG * 0.8;
    for (const off of [-LARG, 0, LARG]) {
      const gr = ctx.createRadialGradient(sx + off, sy, 0, sx + off, sy, 520);
      gr.addColorStop(0, "rgba(255,242,206,0.85)");
      gr.addColorStop(0.18, "rgba(255,226,170,0.45)");
      gr.addColorStop(1, "rgba(255,210,150,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(sx + off - 520, sy - 520, 1040, 1040);
    }
  });
}

function planejarNuvens(g) {
  g.noStroke();
  const n = floor(random(40, 60));
  for (let i = 0; i < n; i++) {
    const az = random(360);
    const alturaCeu = random() < 0.7 ? random(2, 10) : random(14, 28);    // cúmulos baixos, cirros altos
    const y = HORIZ - alturaCeu * PX * EXAG * 0.5;
    const larg = random(160, 520) * (alturaCeu > 12 ? 1.6 : 1);
    const alto = alturaCeu > 12;
    tarefas.push(() => {
      const x = az * PX;
      const brilho = gauss(difAz(az, SOL.az), 45);
      const lado = Math.sign(difAz(SOL.az, az)) || 1;     // de que lado o sol bate
      const base = misturar([214, 210, 214], [240, 200, 170], brilho);
      const claro = misturar([252, 248, 240], [255, 236, 200], brilho);
      const k = alto ? 30 : 46;
      for (let j = 0; j < k; j++) {
        const u = randomGaussian(0, 0.33);
        const px = x + u * larg;
        const py = y + (alto ? randomGaussian(0, 4) : -abs(randomGaussian(0, 18)) * (1 - abs(u)) - random(6));
        const t = constrain(0.5 + lado * u * 1.2 + (py < y - 10 ? 0.3 : 0), 0, 1);
        const cor = misturar(base, claro, t);
        if (alto) pincel(g, px, py, random(60, 160), random(3, 7), random(-0.05, 0.05), cor, 60);
        else pincel(g, px, py, random(30, 90), random(18, 40), random(-0.2, 0.2), cor, 70);
      }
      // base achatada e mais escura dos cúmulos
      if (!alto) {
        for (let j = 0; j < 8; j++) pincel(g, x + randomGaussian(0, 0.25) * larg, y + random(2, 6), random(60, 140), random(5, 10), 0, misturar(base, [150, 150, 170], 0.3), 60);
      }
    });
  }
}

// ================================================================
// MONTANHAS
// ================================================================
function planejarMontanhas(g, plano) {
  const passo = 3;
  // silhueta em blocos de 300 px
  for (let x0 = 0; x0 < LARG; x0 += 300) {
    tarefas.push(() => {
      pincelX = x0;
      g.noStroke();
      let pts = [];
      const fechar = () => {
        if (pts.length > 1) {
          const az0 = pts[0][0] / PX, az1 = pts[pts.length - 1][0] / PX;
          pts.push([pts[pts.length - 1][0], yBase(plano, az1) + 30], [pts[0][0], yBase(plano, az0) + 30]);
          poligono(g, pts, corDoPlano(plano, (az0 + az1) / 2, 0.5));
        }
        pts = [];
      };
      for (let x = x0; x <= x0 + 300; x += passo) {
        const y = topo(plano, x);
        if (y < 0) { fechar(); continue; }
        pts.push([x, y]);
      }
      fechar();
    });
  }
  // pinceladas de mata, pedra e luz
  const total = [2200, 7000, 7000][plano];
  const lote = 350;
  for (let k = 0; k < total; k += lote) {
    tarefas.push(() => {
      g.noStroke();
      for (let j = 0; j < lote; j++) {
        const x = random(LARG);
        const yt = topo(plano, x);
        if (yt < 0) continue;
        const az = x / PX;
        const yb = yBase(plano, az);
        if (yt >= yb) continue;
        const y = random(yt, yb + 4);
        const prof = (y - yt) / max(1, yb - yt);          // 0 no cume, 1 na base
        pincelX = x;
        const pedra = plano === 1 && (abs(difAz(az, 157.5)) < 2.6 && prof < 0.75 || abs(difAz(az, 211)) < 1.4 && prof < 0.35);
        let cor = corDoPlano(plano, az, prof);
        if (pedra) cor = misturar([176, 158, 146], OURO, 0.35 * luz(az));
        cor = misturar(cor, [random(-1, 1) * 30 + cor[0], random(-1, 1) * 30 + cor[1], random(-1, 1) * 24 + cor[2]], 0.5);
        const tam = [5, 9, 14][plano] * random(0.6, 1.4);
        if (pedra) pincel(g, x, y, tam * 0.4, tam * 1.6, random(-0.15, 0.15), cor, 150);   // estrias verticais na rocha
        else pincel(g, x, y, tam, tam * random(0.35, 0.7), random(-0.6, 0.6), cor, plano === 0 ? 70 : 120);
      }
      // a crista recebe luz
      if (plano > 0) {
        for (let j = 0; j < 60; j++) {
          const x = random(LARG);
          const yt = topo(plano, x);
          if (yt < 0) continue;
          const az = x / PX;
          const c = misturar(corDoPlano(plano, az, 0), OURO, 0.5 * luz(az));
          pincel(g, x, yt + random(1, 4), random(6, 16), random(2, 4), random(-0.3, 0.3), c, 110);
        }
      }
    });
  }
}

// cor de um ponto da montanha: plano (distância), luz da tarde, bruma
function corDoPlano(plano, az, prof) {
  const l = luz(az);
  let c;
  if (plano === 0) c = misturar([126, 140, 176], [200, 170, 170], 0.3 * l);
  else if (plano === 1) c = misturar(misturar([58, 84, 92], [110, 112, 70], l), [34, 52, 58], 0.35 * (1 - l));
  else c = misturar(misturar([50, 76, 46], [120, 120, 60], 0.8 * l), [30, 44, 30], 0.25 * (1 - l));
  // perspectiva atmosférica: o fundo e a base se perdem na bruma
  const nevoa = [0.62, 0.32, 0.1][plano] + 0.12 * prof;
  return misturar(c, BRUMA, nevoa);
}

// ================================================================
// ÁGUA E ILHAS
// ================================================================
function planejarAgua(g) {
  for (let x0 = 0; x0 < LARG; x0 += 360) {
    tarefas.push(() => {
      pincelX = x0;
      const ctx = g.drawingContext;
      for (let x = x0; x < min(LARG, x0 + 360); x += 12) {
        const az = (x + 6) / PX;
        const a = agua(az);
        if (a < 0.02) continue;
        const yc = yCidade(az) + 20;
        const gr = ctx.createLinearGradient(0, HORIZ, 0, yc);
        const longe = misturar([198, 204, 198], OURO, 0.15 * gauss(difAz(az, SOL.az), 50));
        const perto = misturar([72, 102, 106], [100, 124, 110], luz(az) * 0.4);
        gr.addColorStop(0, `rgba(${longe.map(v => Math.round(v))},${a})`);
        gr.addColorStop(1, `rgba(${perto.map(v => Math.round(v))},${a})`);
        ctx.fillStyle = gr;
        ctx.fillRect(x, HORIZ, 13, yc - HORIZ);
      }
    });
  }
  // marolas: traços horizontais, menores e mais claros ao longe
  for (let k = 0; k < 9000; k += 450) {
    tarefas.push(() => {
      g.noStroke();
      for (let j = 0; j < 450; j++) {
        const x = random(LARG);
        const az = x / PX;
        if (agua(az) < 0.5) continue;
        const yc = yCidade(az);
        const t = pow(random(), 1.6);
        const y = HORIZ + 1 + t * (yc - HORIZ);
        pincelX = x;
        const cor = random() < 0.5 ? misturar([222, 226, 216], OURO, 0.2 * luz(az)) : [62, 90, 96];
        pincel(g, x, y, (4 + 26 * t) * random(0.6, 1.4), 0.8 + 1.6 * t, random(-0.02, 0.02), cor, 50 + 60 * t);
      }
    });
  }
  // a faixa clara do horizonte sobre a água
  tarefas.push(() => {
    g.noStroke();
    for (let x = 0; x < LARG; x += 8) {
      const az = x / PX;
      if (agua(az) < 0.3) continue;
      pincel(g, x, HORIZ + 2, 20, 3, 0, [246, 240, 226], 90);
    }
  });
}

function planejarIlhas(g) {
  const ilhas = [
    { az: 30, t: 0.55, larg: 2.6, alt: 0.6, nome: "cobras" },
    { az: 41, t: 0.35, larg: 0.5, alt: 0.25, nome: "fiscal" },
    { az: 110, t: 0.45, larg: 0.9, alt: 0.3, nome: "villegagnon" },
    { az: 64, t: 0.1, larg: 4, alt: 0.4, nome: "longe" }
  ];
  for (const il of ilhas) {
    tarefas.push(() => {
      const yc = yCidade(il.az);
      const y = HORIZ + il.t * (yc - HORIZ);
      const s = 0.4 + 1.6 * il.t;
      const x = il.az * PX;
      pincelX = x;
      const w = il.larg * PX * s * 1.6, h = il.alt * PX * EXAG * s;
      const cor = misturar([70, 96, 64], BRUMA, 0.35 * (1 - il.t));
      const pts = [];
      for (let k = 0; k <= 20; k++) {
        const u = k / 20 * 2 - 1;
        pts.push([x + u * w / 2, y - h * Math.pow(1 - u * u, 0.6) * (0.8 + 0.4 * noise(k * 0.4, il.az))]);
      }
      pts.push([x + w / 2, y + 2], [x - w / 2, y + 2]);
      g.noStroke();
      poligono(g, pts, cor);
      for (let j = 0; j < 60; j++) pincel(g, x + random(-w / 2, w / 2) * 0.9, y - random(h), 4 * s, 2 * s, random(-0.5, 0.5), misturar(cor, [130, 140, 80], random(0.4)), 120);
      // fortificações e casas brancas nas ilhas
      if (il.nome === "cobras" || il.nome === "villegagnon") {
        for (let j = 0; j < (il.nome === "cobras" ? 14 : 5); j++) {
          const hx = x + random(-w / 2.4, w / 2.4), hw = random(4, 10) * s, hh = random(3, 6) * s;
          g.fill(...misturar([236, 228, 212], BRUMA, 0.2));
          g.rect(hx, y - hh - random(h * 0.4), hw, hh);
        }
      }
      // reflexo
      pincel(g, x, y + 3 * s, w * 0.9, 3 * s, 0, misturar(cor, [60, 96, 108], 0.5), 90);
    });
  }
}

// ================================================================
// NAVIOS: veleiros, vapores e faluas
// ================================================================
function planejarNavios(g, t0, t1) {
  const n = floor(random(14, 22) * (t1 - t0) * 1.6);
  for (let i = 0; i < n; i++) {
    let az;
    do { az = random(16, 168); } while (agua(az) < 0.85);
    const t = pow(random(t0, t1), 1.1);
    const tipo = random() < 0.42 ? "veleiro" : random() < 0.55 ? "vapor" : "falua";
    const lado = random() < 0.5 ? -1 : 1;
    tarefas.push(() => {
      const yc = yCidade(az);
      const y = HORIZ + 2 + t * (yc - HORIZ - 6);
      const s = 0.12 + 0.75 * t;
      const x = az * PX;
      pincelX = x;
      desenharNavio(g, x, y, s, tipo, lado, az);
    });
  }
}

function desenharNavio(g, x, y, s, tipo, lado, az) {
  const nevoa = constrain(0.5 - s * 0.5, 0, 0.5);
  const casco = misturar([42, 36, 34], BRUMA, nevoa);
  const vela = misturar([246, 240, 226], OURO, 0.25 * luz(az));
  g.noStroke();
  g.push();
  g.translate(x, y);
  g.scale(lado, 1);
  if (tipo === "falua") {
    g.fill(...casco);
    g.quad(-9 * s, 0, 9 * s, 0, 7 * s, 2.5 * s, -7 * s, 2.5 * s);
    g.fill(...misturar(vela, BRUMA, nevoa));
    g.triangle(-1 * s, -1 * s, -1 * s, -18 * s, 8 * s, -2 * s);
  } else if (tipo === "veleiro") {
    g.fill(...casco);
    g.quad(-26 * s, -2 * s, 28 * s, -3 * s, 22 * s, 4 * s, -22 * s, 4 * s);
    g.stroke(...misturar([60, 50, 44], BRUMA, nevoa));
    g.strokeWeight(max(0.6, 0.8 * s));
    for (const mx of [-13, 0, 13]) g.line(mx * s, -2 * s, mx * s, -44 * s);
    g.line(28 * s, -3 * s, 40 * s, -18 * s);
    g.noStroke();
    g.fill(...misturar(vela, BRUMA, nevoa));
    for (const mx of [-13, 0, 13]) {
      for (let k = 0; k < 3; k++) {
        const yv = (-40 + k * 12) * s, wv = (14 - k * 1.5) * s;
        g.quad(mx * s - wv / 2, yv, mx * s + wv / 2, yv, mx * s + wv / 2 + 1.5 * s, yv + 10 * s, mx * s - wv / 2 - 1.5 * s, yv + 10 * s);
      }
    }
    g.triangle(28 * s, -6 * s, 38 * s, -17 * s, 18 * s, -14 * s);
  } else {
    // vapor: casco escuro, chaminé, fumaça e um mastro
    g.fill(...casco);
    g.quad(-30 * s, -4 * s, 32 * s, -5 * s, 26 * s, 4 * s, -26 * s, 4 * s);
    g.fill(...misturar([236, 230, 216], BRUMA, nevoa));
    g.rect(-14 * s, -10 * s, 26 * s, 6 * s);
    g.fill(...misturar([150, 50, 36], BRUMA, nevoa));
    g.rect(-3 * s, -22 * s, 6 * s, 13 * s);
    g.stroke(...misturar([60, 50, 44], BRUMA, nevoa));
    g.strokeWeight(max(0.6, 0.7 * s));
    g.line(-20 * s, -5 * s, -20 * s, -32 * s);
    g.line(18 * s, -5 * s, 18 * s, -28 * s);
    g.noStroke();
    g.pop();
    // a fumaça vai com o vento (sempre para o mesmo lado da tela)
    for (let k = 0; k < 14; k++) {
      const u = k / 14;
      pincel(g, x + (u * 70 + random(-4, 4)) * s, y - (24 + u * 14 + random(-3, 3)) * s, (8 + 22 * u) * s, (5 + 10 * u) * s, random(-0.3, 0.3), misturar([120, 116, 112], BRUMA, 0.3 + 0.5 * u), 70 * (1 - u));
    }
    g.push();
    g.translate(x, y);
  }
  g.pop();
  // reflexo na água
  pincel(g, x, y + 5 * s, 34 * s, 2.5 * s, 0, misturar(casco, [60, 96, 108], 0.6), 70);
}

// ================================================================
// A CIDADE
// ================================================================
const FILEIRAS = 15;

function planejarCidade(g) {
  // o chão sob o casario: terra, mato e sombra, mais quente perto
  for (let x0 = 0; x0 < LARG; x0 += 450) {
    tarefas.push(() => {
      pincelX = x0;
      const ctx = g.drawingContext;
      for (let x = x0; x < x0 + 450; x += 10) {
        const az = (x + 5) / PX;
        const yc = yCidade(az);
        const gr = ctx.createLinearGradient(0, yc - 4, 0, ALTURA);
        gr.addColorStop(0, `rgb(${misturar([96, 116, 80], BRUMA, 0.3).map(v => Math.round(v))})`);
        gr.addColorStop(0.35, "rgb(104,108,72)");
        gr.addColorStop(1, "rgb(74,62,46)");
        ctx.fillStyle = gr;
        ctx.fillRect(x, yc - 4, 11, ALTURA - yc + 4);
      }
      g.noStroke();
      for (let k = 0; k < 420; k++) {
        const x = x0 + random(450), az = x / PX, yc = yCidade(az);
        const y = yc + Math.pow(random(), 1.8) * (ALTURA - yc);
        const t = (y - yc) / (ALTURA - yc);
        pincel(g, x, y, (4 + 20 * t), (2 + 9 * t), random(-0.4, 0.4), misturar([70, 96, 52], [150, 128, 90], random()), 140);
      }
      // o cais de pedra onde a cidade encontra a baía
      for (let x = x0; x < x0 + 450; x += 6) {
        const az = x / PX;
        if (agua(az) < 0.4) continue;
        const yc = yCidade(az);
        pincel(g, x, yc - 1, 10, 3, 0, misturar([214, 204, 182], OURO, 0.2 * luz(az)), 200);
        pincel(g, x, yc + 2, 10, 2, 0, [80, 76, 70], 120);
      }
    });
  }
  for (let r = 0; r < FILEIRAS; r++) {
    for (let x0 = 0; x0 < LARG; x0 += 450) {
      tarefas.push(() => fileiraDeCasas(g, r, x0, x0 + 450));
    }
  }
}

function yFileira(r, az) {
  const yc = yCidade(az);
  const t = Math.pow(r / (FILEIRAS - 1), 1.7);
  return yc + 4 + t * (ALTURA - 10 - yc);
}

function escalaFileira(r) {
  return 0.35 + 3.4 * Math.pow(r / (FILEIRAS - 1), 1.7);
}

function fileiraDeCasas(g, r, x0, x1) {
  const s = escalaFileira(r);
  let x = x0 + random(0, 6 * s);
  g.noStroke();
  while (x < x1) {
    const az = x / PX;
    pincelX = x;
    const y = yFileira(r, az) + random(-2, 2) * s;
    const w = random(7, 16) * s;
    // ruas e praças: o ruído decide onde o casario rareia
    if (rc(az, 7, 20 + r) < 0.36 && random() < 0.75) {
      x += w * random(0.8, 2);
      continue;
    }
    // quintais e árvores entre as casas
    if (random() < 0.16) {
      const c = misturar([56, 84, 50], BRUMA, max(0, 0.3 - r * 0.03));
      for (let k = 0; k < 6; k++) pincel(g, x + random(w), y - random(4, 12) * s, random(5, 9) * s, random(4, 7) * s, random(TWO_PI), misturar(c, [110, 130, 60], random(0.4)), 170);
      x += w;
      continue;
    }
    if (random() < 0.06 && r > 3 && r < FILEIRAS - 2) igreja(g, x, y, s * 0.9, az);
    else casa(g, x, y, w, random(5, 12) * s * (random() < 0.15 ? 1.6 : 1), s, az, r);
    x += w + random(-1, 1.5) * s;
  }
}

function casa(g, x, y, w, h, s, az, r) {
  const nevoa = max(0, 0.38 - r * 0.035);
  const l = luz(az);
  const parede = misturar(misturar(random(PAREDES), OURO, 0.18 * l), BRUMA, nevoa);
  const telha = misturar(misturar(random(TELHAS), OURO, 0.12 * l), BRUMA, nevoa);
  const desenha = xx => {
    g.fill(...parede);
    g.rect(xx, y - h, w, h);
    // lado na sombra
    g.fill(...misturar(parede, [70, 60, 70], 0.25));
    g.rect(xx + w * 0.82, y - h, w * 0.18, h);
    // telhado de quatro águas
    const rh = h * random(0.25, 0.45);
    g.fill(...telha);
    g.quad(xx - 0.06 * w, y - h, xx + w * 1.06, y - h, xx + w * 0.8, y - h - rh, xx + w * 0.2, y - h - rh);
    // janelas
    if (s > 1.1) {
      g.fill(...misturar([60, 50, 46], BRUMA, nevoa * 0.5), 170);
      const andares = max(1, floor(h / (6 * s)));
      for (let a = 0; a < andares; a++) {
        for (let j = 0; j < floor(w / (5 * s)); j++) {
          g.rect(xx + 1.5 * s + j * 5 * s, y - h + 2 * s + a * 6 * s, 1.6 * s, 2.6 * s);
        }
      }
    }
  };
  desenha(x);
  if (x < w) desenha(x + LARG);
  if (x > LARG - w) desenha(x - LARG);
}

// igreja colonial: frontão, duas torres e cruz
function igreja(g, x, y, s, az) {
  const branco = misturar([244, 238, 224], OURO, 0.2 * luz(az));
  g.fill(...branco);
  g.rect(x, y - 16 * s, 16 * s, 16 * s);
  g.triangle(x - 1 * s, y - 16 * s, x + 17 * s, y - 16 * s, x + 8 * s, y - 22 * s);
  for (const tx of [x - 3 * s, x + 16 * s]) {
    g.rect(tx, y - 26 * s, 4 * s, 26 * s);
    g.fill(130, 90, 70);
    g.triangle(tx - 0.5 * s, y - 26 * s, tx + 4.5 * s, y - 26 * s, tx + 2 * s, y - 31 * s);
    g.fill(...branco);
  }
  g.fill(70, 56, 50);
  g.rect(x + 6.5 * s, y - 8 * s, 3 * s, 8 * s);
}

// marcos: São Bento, Candelária, Castelo, Glória, Arcos da Lapa, palmeiras
function planejarMarcos(g) {
  tarefas.push(() => {
    // Mosteiro de São Bento, no alto do seu morro
    const az = 4, x = az * PX, y = topo(2, x) + 6, s = 1.3;
    pincelX = x;
    g.noStroke();
    g.fill(240, 232, 214);
    g.rect(x - 30 * s, y - 14 * s, 50 * s, 14 * s);
    g.fill(170, 96, 66);
    g.quad(x - 32 * s, y - 14 * s, x + 22 * s, y - 14 * s, x + 18 * s, y - 20 * s, x - 28 * s, y - 20 * s);
    g.fill(244, 238, 222);
    for (const tx of [x - 38 * s, x - 31 * s]) { g.rect(tx, y - 30 * s, 6 * s, 30 * s); }
    g.fill(120, 80, 60);
    for (const tx of [x - 38 * s, x - 31 * s]) g.triangle(tx - 1 * s, y - 30 * s, tx + 7 * s, y - 30 * s, tx + 3 * s, y - 37 * s);
  });
  tarefas.push(() => {
    // Candelária: nave, duas torres e a cúpula
    const az = 357, r = 7, s = escalaFileira(r) * 1.25, x = az * PX, y = yFileira(r, az);
    pincelX = x;
    g.noStroke();
    const b = [238, 232, 218];
    g.fill(...b);
    g.rect(x - 20 * s, y - 26 * s, 40 * s, 26 * s);
    for (const tx of [x - 24 * s, x + 16 * s]) {
      g.rect(tx, y - 44 * s, 8 * s, 44 * s);
      g.fill(150, 160, 160);
      g.ellipse(tx + 4 * s, y - 45 * s, 8 * s, 8 * s);
      g.fill(...b);
    }
    g.rect(x - 6 * s, y - 40 * s, 12 * s, 14 * s);
    g.fill(130, 150, 150);
    g.arc(x, y - 40 * s, 22 * s, 26 * s, PI, TWO_PI);
    g.fill(...b);
    g.rect(x - 1 * s, y - 60 * s, 2 * s, 8 * s);
    marcosY[357] = y - 60 * s;
  });
  tarefas.push(() => {
    // Morro do Castelo: igreja, casario e o observatório no alto
    const x0 = 102 * PX;
    pincelX = x0;
    for (let k = 0; k < 26; k++) {
      const x = x0 + random(-6, 6) * PX;
      const y = topo(2, x) + random(3, 18);
      if (y < 0) continue;
      casa(g, x, y + 4, random(8, 14) * 1.2, random(6, 10) * 1.2, 1.2, 102, 6);
    }
    igreja(g, x0 - 20, topo(2, x0 - 20) + 8, 1.2, 102);
    g.fill(236, 230, 216);
    g.rect(x0 + 30, topo(2, x0 + 30) - 6, 18, 14);
    g.fill(120, 130, 136);
    g.arc(x0 + 39, topo(2, x0 + 30) - 6, 16, 16, PI, TWO_PI);
  });
  tarefas.push(() => {
    // Outeiro da Glória: a igrejinha branca sobre o morro
    const x = 170 * PX, y = topo(2, x) + 4;
    pincelX = x;
    igreja(g, x - 8, y, 1.1, 170);
  });
  tarefas.push(() => {
    // Arcos da Lapa: arcada dupla, branca, bem perto
    const r = 10, s = escalaFileira(r), az = 197, x0 = az * PX - 70 * s, y = yFileira(r, az);
    pincelX = x0;
    const vaos = 14, vw = 10 * s;
    marcosY[197] = y - 48 * s;
    g.noStroke();
    for (const [nivel, alt] of [[0, 24], [1, 22]]) {
      const yb = y - nivel * 24 * s;
      g.fill(240, 234, 220);
      g.rect(x0, yb - alt * s, vaos * vw, alt * s);
      g.fill(150, 120, 100);
      for (let i = 0; i < vaos; i++) {
        const cx = x0 + (i + 0.5) * vw;
        g.rect(cx - vw * 0.3, yb - alt * s * 0.62, vw * 0.6, alt * s * 0.62);
        g.arc(cx, yb - alt * s * 0.62, vw * 0.6, vw * 0.6, PI, TWO_PI);
      }
    }
  });
  // palmeiras imperiais espalhadas pelo casario
  for (let i = 0; i < 26; i++) {
    tarefas.push(() => {
      const r = floor(random(4, FILEIRAS - 1));
      const s = escalaFileira(r);
      const x = random(LARG);
      const y = yFileira(r, x / PX);
      pincelX = x;
      palmeira(g, x, y, s);
    });
  }
}

function palmeira(g, x, y, s) {
  const alt = random(40, 60) * s;
  g.stroke(150, 140, 120);
  g.strokeWeight(1.6 * s);
  g.line(x, y, x + random(-2, 2) * s, y - alt);
  g.noStroke();
  for (let k = 0; k < 9; k++) {
    const a = -HALF_PI + (k - 4) * 0.38 + random(-0.1, 0.1);
    const len = random(12, 18) * s;
    pincel(g, x + Math.cos(a) * len * 0.5, y - alt + Math.sin(a) * len * 0.5 + 2 * s, len, 2.4 * s, a, misturar([50, 80, 44], [110, 120, 60], random(0.5)), 210);
  }
}

// urubus planando, como em tanta pintura do Rio
function planejarPassaros(g) {
  tarefas.push(() => {
    g.noFill();
    for (let i = 0; i < 18; i++) {
      const x = random(LARG), y = HORIZ - random(60, 420);
      const s = random(0.6, 1.4);
      g.stroke(50, 44, 42, 160);
      g.strokeWeight(1.2 * s);
      g.line(x - 6 * s, y - 2 * s, x, y);
      g.line(x, y, x + 6 * s, y - 2 * s);
    }
    g.noStroke();
  });
}

// ================================================================
// ACABAMENTO: grão de tela e verniz
// ================================================================
function criarGrao(n) {
  const t = createGraphics(n, n);
  t.pixelDensity(1);
  t.loadPixels();
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = floor(i / n);
    // trama: fios horizontais e verticais + ruído
    const trama = 0.5 + 0.25 * Math.sin(x * 1.9) * Math.sin(y * 1.7);
    const v = trama * 60 + random(-30, 30);
    const claro = v > 30;
    t.pixels[4 * i] = claro ? 255 : 40;
    t.pixels[4 * i + 1] = claro ? 246 : 30;
    t.pixels[4 * i + 2] = claro ? 226 : 24;
    t.pixels[4 * i + 3] = abs(v - 30) * 0.7;
  }
  t.updatePixels();
  return t;
}

function planejarAcabamento(g) {
  // A mão do pintor: a tela pronta é lida pixel a pixel e repintada
  // com pinceladas curtas na cor de cada ponto. No céu e na água, as
  // pinceladas deitam; na terra, seguem um campo de noise.
  let copia = null;
  tarefas.push(() => {
    g.loadPixels();
    copia = g.pixels.slice ? g.pixels.slice() : Uint8ClampedArray.from(g.pixels);
  });
  const total = 90000, lote = 1500;
  for (let k = 0; k < total; k += lote) {
    tarefas.push(() => {
      g.noStroke();
      for (let j = 0; j < lote; j++) {
        const x = floor(random(LARG)), y = floor(random(ALTURA));
        const i = 4 * (y * LARG + x);
        const az = x / PX;
        const ceu = y < HORIZ - 2 && (topo(0, x) < 0 || y < topo(0, x)) && (topo(1, x) < 0 || y < topo(1, x)) && (topo(2, x) < 0 || y < topo(2, x));
        const mar = !ceu && y > HORIZ && y < yCidade(az) - 3 && agua(az) > 0.5;
        let comp, larg, ang;
        if (ceu) { comp = random(14, 30); larg = random(4, 8); ang = random(-0.08, 0.08); }
        else if (mar) { comp = random(8, 18); larg = random(1.5, 3); ang = random(-0.03, 0.03); }
        else { comp = random(4, 10); larg = random(2, 4); ang = (noise(x * 0.01, y * 0.01, semente) - 0.5) * 2.4; }
        pincelX = x;
        pincel(g, x, y, comp, larg, ang, [copia[i], copia[i + 1], copia[i + 2]], ceu ? 70 : 90);
      }
    });
  }
  tarefas.push(() => { copia = null; });

  for (let x = 0; x < LARG; x += grao.width * 4) {
    tarefas.push(() => {
      pincelX = x;
      for (let xx = x; xx < min(LARG, x + grao.width * 4); xx += grao.width) {
        for (let y = 0; y < ALTURA; y += grao.height) {
          g.drawingContext.drawImage(elementoDe(grao), xx, y);
        }
      }
    });
  }
  tarefas.push(() => {
    // verniz amarelado, mais forte nas bordas de cima e de baixo
    const ctx = g.drawingContext;
    const gr = ctx.createLinearGradient(0, 0, 0, ALTURA);
    gr.addColorStop(0, "rgba(120,90,40,0.18)");
    gr.addColorStop(0.3, "rgba(255,230,180,0.05)");
    gr.addColorStop(0.75, "rgba(255,230,180,0.05)");
    gr.addColorStop(1, "rgba(80,60,30,0.22)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, LARG, ALTURA);
  });
}
