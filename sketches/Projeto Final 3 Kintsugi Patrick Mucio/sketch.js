// =====================================================================
// Kintsugi Generativo — Projeto final (parte 3)
// Programação Criativa 2026
//
// Um prato de cerâmica é gerado proceduralmente. Cada clique é um
// impacto: fissuras nascem, se ramificam e param ao encontrar a borda
// ou outra fissura (o padrão de rachaduras emerge de regras locais).
//
// Parte 3 (final):
//   - T grava uma frase sua ao longo das linhas de ouro (tipografia);
//   - 3 mostra o prato restaurado em 3D (WebGL), para girar com o mouse;
//   - V liga o microfone: palmas ou gritos quebram o prato;
//   - G abre a galeria de pratos restaurados (salva no navegador);
//   - D liga o modo desafio: cacos chegam girados e é preciso girá-los
//     (roda do mouse ou setas) para encaixar; o tempo é cronometrado.
//
// Teclas: Q R T 3 V G D | N novo | ESPAÇO impacto | A auto | M som
//         S salvar PNG | H esconder instruções
// =====================================================================

// ---------- paletas de esmalte (glaze) ----------
const PALETTES = [
  { name: "celadon",         glaze: "#cfe0cf", ink: "#2f5d62", rim: "#a9c6b5", table: "#1c1a17" },
  { name: "porcelana azul",  glaze: "#eef0ec", ink: "#1f3f8f", rim: "#cfd8ea", table: "#131720" },
  { name: "tenmoku",         glaze: "#33231b", ink: "#c27a33", rim: "#523829", table: "#0e0c0b" },
  { name: "terracota",       glaze: "#c9774f", ink: "#f3e2c7", rim: "#a35a3d", table: "#1a1411" },
  { name: "shino",           glaze: "#ece2d2", ink: "#a24b2a", rim: "#d8c8b0", table: "#18140f" },
  { name: "índigo",          glaze: "#26355a", ink: "#e8e3d3", rim: "#3b4c74", table: "#0c0e13" },
];

const GOLD_A = [184, 134, 11];
const GOLD_B = [255, 222, 120];

// ---------- simulação (tudo em coordenadas normalizadas: raio do prato = 1) ----------
const STEP = 0.0065;   // tamanho do passo de cada fissura
const GRID = 320;      // grade de ocupação para detectar encontros entre fissuras
const STEPS_PER_FRAME = 3;

let D;                 // desenho do prato (gerado a cada novo prato)
let branches = [];     // fissuras (vivas e mortas)
let segs = [];         // segmentos de fissura
let goldList = [];     // índices de segmentos já dourados
let grid;              // Int32Array GRID*GRID com o id da fissura dona da célula
let nextId = 0;
let impacts = 0;

// camadas
let tableG, plateG, crackG, goldG;
let cx, cy, R;

// estados: "inteiro" (prato na mesa) | "estilhacado" (cacos espalhados)
let state = "inteiro";
let repaired = false;      // já recebeu o ouro depois da última quebra?
let frags = [];            // cacos
let labels = null;         // Int32Array GRID*GRID: id do caco de cada célula
let dragFrag = null;
let dragOffX = 0, dragOffY = 0;
let lastImpact = { x: 0, y: 0 };
let toast = null;

// interação / automação
let autoMode = false;   // desligado: o prato nunca reinicia sozinho
let nextAuto = 1200;
let resetAt = -1;
let ripples = [];
let glints = [];

// =====================================================================
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(Math.min(2, displayDensity()));
  newPlate();
  startIntro();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildLayers();
}

// ---------------------------------------------------------------------
// Novo prato: escolhe esmalte e decoração, zera as fissuras
// ---------------------------------------------------------------------
function newPlate(opts) {
  const seed = Math.floor(Math.random() * 1e9);
  randomSeed(seed);
  noiseSeed(seed);

  // a escolha do usuário (seletor de esmalte/decoração) tem prioridade
  const rp = Math.floor(random(PALETTES.length));
  const palIndex = opts && opts.pal !== undefined ? opts.pal : rp;
  const pal = PALETTES[palIndex];
  const speckles = [];
  for (let i = 0; i < 380; i++) {
    const a = random(TWO_PI), r = Math.sqrt(random()) * 0.97;
    speckles.push({ x: r * Math.cos(a), y: r * Math.sin(a), s: random(0.002, 0.007), dark: random() < 0.7 });
  }
  D = {
    seed,
    pal,
    palIndex,
    motif: opts && opts.motif !== undefined ? opts.motif : Math.floor(random(3)),
    petals: Math.floor(random(5, 13)),
    layers: Math.floor(random(2, 4)),
    dots: Math.floor(random(20, 48)),
    rot: random(TWO_PI),
    waves: Math.floor(random(6, 14)),
    speckles,
    words: "",      // frase gravada no ouro (parte 3)
    saved: false,   // já foi para a galeria?
    touched: false, // o usuário mexeu neste prato?
    marks: [],      // marcas de envelhecimento (chá, craquelê, desgaste)
    nextAge: millis() + 9000,
  };
  view3D = false;
  fall3D = null;
  reliefKey = "";
  if (typeof challengeStart !== "undefined") challengeStart = 0;

  branches = [];
  segs = [];
  goldList = [];
  glints = [];
  ripples = [];
  grid = new Int32Array(GRID * GRID).fill(-1);
  nextId = 0;
  impacts = 0;
  resetAt = -1;
  state = "inteiro";
  repaired = false;
  frags = [];
  labels = null;
  dragFrag = null;
  nextAuto = millis() + 1200;
  buildLayers();
}

function computeLayout() {
  // reserva uma coluna à direita para os botões
  const bw = showHelp ? buttonsWidth() : 0;
  cx = bw + (width - bw) / 2;
  cy = height * 0.47;   // um pouco acima do centro: espaço para o painel de instruções
  R = Math.min((width - bw) * 0.42, height * 0.37);
}

// coordenadas normalizadas -> pixels
function px(x) { return cx + x * R; }
function py(y) { return cy + y * R; }

// ---------------------------------------------------------------------
// Camadas: prato (estático), fissuras e ouro (desenhados incrementalmente)
// ---------------------------------------------------------------------
function buildLayers() {
  computeLayout();
  for (const g of [tableG, plateG, ageG, crackG, goldG, wordsG]) if (g) g.remove();
  tableG = createGraphics(width, height);
  plateG = createGraphics(width, height);
  ageG = createGraphics(width, height);
  crackG = createGraphics(width, height);
  goldG = createGraphics(width, height);
  wordsG = createGraphics(width, height);
  crackG.strokeCap(ROUND);
  goldG.strokeCap(ROUND);

  drawTable(tableG);
  drawPlate(plateG);
  for (const m of D.marks) drawAgeMark(m);

  // redesenha tudo que já existia (ex.: depois de redimensionar a janela)
  for (const s of segs) {
    drawCrackSeg(s);
    if (s.gold) drawGoldSeg(s);
  }
  drawWords();
  texDirty = true;
  // os cacos guardam uma "foto" recortada das camadas: refaz no novo tamanho
  if (frags.length) buildFragmentImages();
}

// mesas: 0 linho, 1 madeira, 2 pedra (tecla L)
const TABLES = ["linho", "madeira", "pedra"];
let tableMode = 0;

function drawTable(g) {
  const t = hexRGB(D.pal.table);
  const ctx = g.drawingContext;
  g.noStroke();
  if (tableMode === 1) {
    // madeira: tábuas com veios feitos de ruído
    const wood = [74, 46, 28];
    g.background(wood[0], wood[1], wood[2]);
    const plank = Math.max(60, height / 6);
    for (let y = 0; y < height; y += 2) {
      const k = Math.floor(y / plank);
      for (let x = 0; x < width; x += 6) {
        const n = noise(x * 0.004 + k * 7, y * 0.06 + k * 3);
        const v = Math.sin((y * 0.08 + n * 9 + k) * 1.3) * 0.5 + 0.5;
        g.fill(20 + 60 * v, 12 + 32 * v, 6 + 18 * v, 60);
        g.rect(x, y, 6, 2);
      }
      if (y % plank < 2) { g.fill(10, 6, 3, 200); g.rect(0, y, width, 2); }
    }
  } else if (tableMode === 2) {
    // pedra: cinza com pintas
    g.background(58, 58, 60);
    for (let i = 0; i < (width * height) / 140; i++) {
      const v = random(20, 120);
      g.fill(v, v, v + 4, random(30, 90));
      g.circle(random(width), random(height), random(1, 3.5));
    }
    for (let i = 0; i < 6; i++) {
      g.fill(255, 255, 255, 6);
      g.ellipse(random(width), random(height), random(200, 600), random(80, 260));
    }
  } else {
    // linho: cor da paleta + grão
    g.background(t[0], t[1], t[2]);
    for (let i = 0; i < (width * height) / 900; i++) {
      g.fill(255, 255, 255, random(2, 7));
      g.rect(random(width), random(height), random(1, 3), 1);
    }
  }
  // vinheta
  const grad = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, Math.max(width, height) * 0.75);
  grad.addColorStop(0, "rgba(255,255,255,0.05)");
  grad.addColorStop(1, "rgba(0,0,0,0.6)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

function drawPlate(g) {
  const ctx = g.drawingContext;
  const glaze = hexRGB(D.pal.glaze);
  const rim = hexRGB(D.pal.rim);
  const ink = hexRGB(D.pal.ink);

  // sombra do prato sobre a mesa
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = R * 0.12;
  ctx.shadowOffsetY = R * 0.05;
  g.noStroke();
  g.fill(rim[0], rim[1], rim[2]);
  g.circle(cx, cy, R * 2);
  ctx.restore();

  // aba (rim) com volume
  let gr = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R);
  gr.addColorStop(0, rgbaStr(mixRGB(rim, [255, 255, 255], 0.35), 1));
  gr.addColorStop(0.85, rgbaStr(rim, 1));
  gr.addColorStop(1, rgbaStr(mixRGB(rim, [0, 0, 0], 0.35), 1));
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

  // fundo do prato (poço) um pouco rebaixado
  gr = ctx.createRadialGradient(cx - R * 0.15, cy - R * 0.2, 0, cx, cy, R * 0.74);
  gr.addColorStop(0, rgbaStr(mixRGB(glaze, [255, 255, 255], 0.18), 1));
  gr.addColorStop(0.8, rgbaStr(glaze, 1));
  gr.addColorStop(1, rgbaStr(mixRGB(glaze, [0, 0, 0], 0.22), 1));
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.74, 0, Math.PI * 2); ctx.fill();

  // ---- decoração pintada à mão (com tremor de pincel via noise) ----
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.97, 0, Math.PI * 2); ctx.clip();
  g.noFill();

  // anéis da aba
  g.stroke(ink[0], ink[1], ink[2], 200);
  g.strokeWeight(Math.max(1, R * 0.008));
  wobblyCircle(g, 0.9, 0.004, 1);
  g.strokeWeight(Math.max(1, R * 0.004));
  wobblyCircle(g, 0.86, 0.003, 2);
  wobblyCircle(g, 0.76, 0.003, 3);

  // anel de pontos
  g.noStroke();
  g.fill(ink[0], ink[1], ink[2], 210);
  for (let i = 0; i < D.dots; i++) {
    const a = D.rot + (i / D.dots) * TWO_PI;
    g.circle(px(0.81 * Math.cos(a)), py(0.81 * Math.sin(a)), R * 0.018);
  }

  g.noFill();
  g.stroke(ink[0], ink[1], ink[2], 190);
  g.strokeWeight(Math.max(1, R * 0.006));
  if (D.motif === 0) drawPetals(g);
  else if (D.motif === 1) drawWaves(g);
  else drawSeigaiha(g, ink);
  ctx.restore();

  // pintas do esmalte
  g.noStroke();
  for (const s of D.speckles) {
    if (s.dark) g.fill(0, 0, 0, 35);
    else g.fill(255, 255, 255, 40);
    g.circle(px(s.x), py(s.y), s.s * R);
  }

  // brilho especular
  gr = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.5, 0, cx - R * 0.42, cy - R * 0.5, R * 0.55);
  gr.addColorStop(0, "rgba(255,255,255,0.28)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
}

function wobblyCircle(g, r, amp, k) {
  g.beginShape();
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * TWO_PI;
    const rr = r + (noise(Math.cos(a) + k * 10, Math.sin(a) + k * 10) - 0.5) * amp * 6;
    g.vertex(px(rr * Math.cos(a)), py(rr * Math.sin(a)));
  }
  g.endShape();
}

// motivo 0: flor de pétalas concêntricas
function drawPetals(g) {
  for (let l = 0; l < D.layers; l++) {
    const n = D.petals + l * 3;
    const r0 = 0.08 + l * 0.17, r1 = r0 + 0.22;
    for (let i = 0; i < n; i++) {
      const a = D.rot + (i + l * 0.5) * (TWO_PI / n);
      const w = (PI / n) * 0.9;
      g.beginShape();
      for (let t = 0; t <= 24; t++) {
        const u = t / 24;
        const rr = lerp(r0, r1, Math.sin(u * PI) ** 0.6 * (u < 0.5 ? 1 : 1)) ;
        const aa = a + w * Math.sin(u * TWO_PI) * 0.5 * (1 - Math.abs(u - 0.5));
        g.vertex(px(rr * Math.cos(aa + (u - 0.5) * w)), py(rr * Math.sin(aa + (u - 0.5) * w)));
      }
      g.endShape();
    }
  }
  g.circle(cx, cy, R * 0.1);
}

// motivo 1: ondas concêntricas
function drawWaves(g) {
  for (let k = 0; k < 5; k++) {
    const r = 0.14 + k * 0.12;
    g.beginShape();
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * TWO_PI;
      const rr = r + 0.025 * Math.sin(a * D.waves + k * 1.3 + D.rot);
      g.vertex(px(rr * Math.cos(a)), py(rr * Math.sin(a)));
    }
    g.endShape();
  }
}

// motivo 2: seigaiha (escamas de ondas) recortado no centro
function drawSeigaiha(g, ink) {
  const ctx = g.drawingContext;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.7, 0, Math.PI * 2); ctx.clip();
  const s = 0.16;
  for (let row = -8; row <= 8; row++) {
    for (let col = -8; col <= 8; col++) {
      const x = col * s + (row % 2 ? s / 2 : 0);
      const y = row * s * 0.5;
      for (let k = 3; k >= 1; k--) {
        g.arc(px(x), py(y), (s * k / 3) * R, (s * k / 3) * R, PI, TWO_PI);
      }
    }
  }
  ctx.restore();
}

// =====================================================================
// Fissuras
// =====================================================================
function impact(nx, ny, forceMul) {
  if (state !== "inteiro") return;
  impacts++;
  repaired = false;
  resetAt = -1;
  lastImpact = { x: nx, y: ny };
  ripples.push({ x: nx, y: ny, t0: millis() });
  const n = Math.floor(random(4, 8));
  const base = random(TWO_PI);
  const force = random(0.7, 1.3) * (forceMul || 1);
  sndCrack(Math.min(force, 1.4));
  for (let i = 0; i < n; i++) {
    const a = base + (i * TWO_PI) / n + random(-0.35, 0.35);
    spawn(nx, ny, a, random(0.45, 1.5) * force, random(2.2, 3.2), 0);
  }
  // micro-fissuras em volta do ponto de impacto
  for (let i = 0; i < 7; i++) {
    spawn(nx, ny, random(TWO_PI), random(0.02, 0.06), 1.2, 3);
  }
}

function spawn(x, y, a, maxLen, w, depth) {
  branches.push({
    id: nextId++, x, y, a, maxLen, w, depth,
    len: 0, steps: 0, alive: true,
    segIdx: [], goldStart: 0, goldI: 0,
  });
}

function cellOf(x, y) {
  const gx = Math.floor(((x + 1) / 2) * GRID);
  const gy = Math.floor(((y + 1) / 2) * GRID);
  if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) return -1;
  return gy * GRID + gx;
}

function kill(b) {
  b.alive = false;
  // na parte 2 o ouro só vem depois do reparo (tecla R / cacos remontados)
  b.goldStart = Infinity;
}

function stepBranch(b) {
  // andar aleatório com leve tendência a seguir para fora (como trincas reais)
  const radial = Math.atan2(b.y, b.x);
  let da = radial - b.a;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  b.a += randomGaussian(0, 0.11) + da * 0.015;

  const nx = b.x + Math.cos(b.a) * STEP;
  const ny = b.y + Math.sin(b.a) * STEP;
  const rr = Math.hypot(nx, ny);

  // chegou na borda do prato
  if (rr > 0.995) {
    const k = 0.995 / rr;
    addSeg(b, nx * k, ny * k);
    // fecha a fissura até fora do prato na grade, para os cacos se separarem
    for (let t = 0.995; t < 1.03; t += 0.002) {
      const c = cellOf((nx / rr) * t, (ny / rr) * t);
      if (c >= 0 && grid[c] === -1) grid[c] = b.id;
    }
    kill(b);
    return;
  }

  // encontrou outra fissura -> junta e para
  const c = cellOf(nx, ny);
  if (c >= 0 && grid[c] !== -1 && grid[c] !== b.id && b.steps > 4) {
    addSeg(b, nx, ny);
    kill(b);
    return;
  }

  addSeg(b, nx, ny);
  b.len += STEP;
  b.steps++;
  b.w *= 0.996;

  // ramificação
  const pBranch = b.depth < 3 ? 0.02 : 0.006;
  if (b.len > 0.05 && random() < pBranch) {
    const side = random() < 0.5 ? -1 : 1;
    spawn(b.x, b.y, b.a + side * random(0.35, 0.95), (b.maxLen - b.len) * random(0.3, 0.8), b.w * 0.7, b.depth + 1);
  }

  if (b.len >= b.maxLen || b.w < 0.45) kill(b);
}

function addSeg(b, nx, ny) {
  const s = { x1: b.x, y1: b.y, x2: nx, y2: ny, w: b.w, gold: false };
  segs.push(s);
  b.segIdx.push(segs.length - 1);
  // marca a grade (ponto médio e ponto final)
  const c1 = cellOf((b.x + nx) / 2, (b.y + ny) / 2);
  const c2 = cellOf(nx, ny);
  if (c1 >= 0 && grid[c1] === -1) grid[c1] = b.id;
  if (c2 >= 0 && grid[c2] === -1) grid[c2] = b.id;
  b.x = nx;
  b.y = ny;
  drawCrackSeg(s);
}

function scaleW(w) { return Math.max(0.6, (w * R) / 320); }

function drawCrackSeg(s) {
  const glaze = hexRGB(D.pal.glaze);
  const dark = mixRGB(glaze, [0, 0, 0], 0.78);
  const w = scaleW(s.w);
  // borda lascada (reflexo claro deslocado)
  crackG.stroke(255, 255, 255, 70);
  crackG.strokeWeight(Math.max(0.5, w * 0.5));
  crackG.line(px(s.x1) + 0.8, py(s.y1) + 0.8, px(s.x2) + 0.8, py(s.y2) + 0.8);
  // fenda escura
  crackG.stroke(dark[0], dark[1], dark[2], 235);
  crackG.strokeWeight(w);
  crackG.line(px(s.x1), py(s.y1), px(s.x2), py(s.y2));
}

function drawGoldSeg(s) {
  const t = noise(s.x1 * 4 + 10, s.y1 * 4 + 10);
  const c = mixRGB(GOLD_A, GOLD_B, constrain(t * 1.4 - 0.15, 0, 1));
  const ctx = goldG.drawingContext;
  ctx.save();
  ctx.shadowColor = "rgba(255,190,70,0.55)";
  ctx.shadowBlur = Math.max(4, R * 0.02);
  goldG.stroke(c[0], c[1], c[2]);
  goldG.strokeWeight(scaleW(s.w) * 1.15 + 0.6);
  goldG.line(px(s.x1), py(s.y1), px(s.x2), py(s.y2));
  ctx.restore();
}

// =====================================================================
// Laço principal
// =====================================================================
function draw() {
  const now = millis();

  // 1) fissuras crescem
  let alive = 0;
  for (let k = 0; k < STEPS_PER_FRAME; k++) {
    // cópia do tamanho: novos ramos só andam a partir do próximo passo
    const n = branches.length;
    for (let i = 0; i < n; i++) {
      const b = branches[i];
      if (b.alive) stepBranch(b);
    }
  }

  // 2) o ouro escorre pelas fissuras já terminadas
  let pending = 0;
  for (const b of branches) {
    if (b.alive) { alive++; continue; }
    if (b.goldI < b.segIdx.length && b.goldStart !== Infinity) {
      pending++;
      if (now > b.goldStart) {
        if (b.goldI === 0 && b.depth < 2) sndBell();
        for (let k = 0; k < 2 && b.goldI < b.segIdx.length; k++) {
          const si = b.segIdx[b.goldI++];
          segs[si].gold = true;
          goldList.push(si);
          drawGoldSeg(segs[si]);
        }
      }
    }
  }

  // 3) compõe as camadas
  updateIntro(now);
  image(tableG, 0, 0, width, height);
  if (state === "inteiro" && view3D) {
    draw3D();
  } else if (state === "inteiro") {
    image(plateG, 0, 0, width, height);
    image(ageG, 0, 0, width, height);
    image(crackG, 0, 0, width, height);
    image(goldG, 0, 0, width, height);
    image(wordsG, 0, 0, width, height);
    if (night) nightOverlay(true);
    drawGlints();
  } else if (state === "caindo3d") {
    draw3D();
  } else {
    updateFragments(now);
    drawFragments();
    if (night) nightOverlay(false);
  }
  updateAging(now);

  updateMic(now);
  if (!view3D) drawRipples(now);
  drawHud(alive, pending);
  if (typing) drawTyping();
  if (showGallery) drawGallery();
  drawToast(now);

  // 4) modo automático: quebra -> estilhaça -> remonta -> ouro -> novo prato
  // o automático só age em pratos que o usuário NÃO tocou (nunca apaga o seu trabalho)
  if (autoMode && !D.touched && now > nextAuto && !dragFrag && !view3D && !typing && !showGallery && !introActive && state !== "caindo3d") {
    if (state === "inteiro" && alive === 0 && pending === 0) {
      if (repaired) {
        // num prato que ninguém tocou, o automático também escreve no ouro
        if (!D.words && !D.touched) commitWords(random(POEMS));
        if (resetAt < 0) resetAt = now + 5000;
        else if (now > resetAt) newPlate();
      } else if (impacts < 4) {
        randomImpact();
        nextAuto = now + random(2500, 4000);
      } else if (shatter(false)) {
        nextAuto = now + 3000;
      } else if (impacts < 9) {
        randomImpact();
        nextAuto = now + 2500;
      } else {
        startGold();
      }
    } else if (state === "estilhacado" && !frags.some((f) => f.tw)) {
      reassembleAll();
    }
  }

  // 5) prato restaurado e com o ouro seco: guarda na galeria
  if (state === "inteiro" && repaired && !D.saved && goldList.length > 0 &&
      !branches.some((b) => b.alive || (b.goldStart !== Infinity && b.goldI < b.segIdx.length))) {
    if (!D.words && !D.touched && autoMode) commitWords(random(POEMS));
    D.saved = true;
    saveToGallery();
  }
}

function randomImpact(forceMul) {
  const a = random(TWO_PI), r = Math.sqrt(random()) * 0.8;
  impact(r * Math.cos(a), r * Math.sin(a), forceMul);
}

// o ouro começa a escorrer por todas as fissuras (prato reparado)
function startGold() {
  const now = millis();
  for (const b of branches) {
    if (!b.alive && b.goldStart === Infinity) b.goldStart = now + 300 + random(1800);
  }
  repaired = true;
  resetAt = -1;
}

function showToast(msg) {
  toast = { msg, t0: millis() };
}

function drawToast(now) {
  if (!toast) return;
  const t = (now - toast.t0) / 2600;
  if (t > 1) { toast = null; return; }
  const fs = constrain(Math.min(width, height) * 0.026, 12, 18);
  const a = 255 * Math.min(1, (1 - t) * 4);
  textAlign(CENTER, CENTER);
  textSize(fs);
  noStroke();
  fill(0, 0, 0, a * 0.55);
  rectMode(CENTER);
  rect(width / 2, height * 0.12, textWidth(toast.msg) + fs * 2, fs * 2.2, fs);
  rectMode(CORNER);
  fill(255, 230, 170, a);
  text(toast.msg, width / 2, height * 0.12);
}

// =====================================================================
// Cacos (parte 2)
// =====================================================================

// Separa o prato em regiões fechadas pelas fissuras (flood fill 4-vizinhos)
function computeFragments() {
  const N = GRID;
  const lab = new Int32Array(N * N);
  // -2 fora do prato | -3 fissura (parede) | -1 livre ainda sem rótulo
  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N; gx++) {
      const x = ((gx + 0.5) / N) * 2 - 1, y = ((gy + 0.5) / N) * 2 - 1;
      const i = gy * N + gx;
      if (x * x + y * y >= 1.0) lab[i] = -2;
      else lab[i] = grid[i] !== -1 ? -3 : -1;
    }
  }

  const sizes = [];
  const stack = new Int32Array(N * N);
  let n = 0;
  for (let i = 0; i < N * N; i++) {
    if (lab[i] !== -1) continue;
    let sp = 0, count = 0;
    stack[sp++] = i;
    lab[i] = n;
    while (sp > 0) {
      const c = stack[--sp];
      count++;
      const gx = c % N, gy = (c - gx) / N;
      if (gx > 0 && lab[c - 1] === -1) { lab[c - 1] = n; stack[sp++] = c - 1; }
      if (gx < N - 1 && lab[c + 1] === -1) { lab[c + 1] = n; stack[sp++] = c + 1; }
      if (gy > 0 && lab[c - N] === -1) { lab[c - N] = n; stack[sp++] = c - N; }
      if (gy < N - 1 && lab[c + N] === -1) { lab[c + N] = n; stack[sp++] = c + N; }
    }
    sizes[n++] = count;
  }

  // lascas minúsculas viram parede e são absorvidas pelos vizinhos
  for (let i = 0; i < N * N; i++) if (lab[i] >= 0 && sizes[lab[i]] < 14) lab[i] = -3;

  // as paredes (fissuras) são divididas entre os cacos vizinhos
  for (let pass = 0; pass < 8; pass++) {
    let left = 0;
    const copy = lab.slice();
    for (let i = 0; i < N * N; i++) {
      if (copy[i] !== -3) continue;
      const gx = i % N;
      let v = -1;
      if (gx > 0 && copy[i - 1] >= 0) v = copy[i - 1];
      else if (gx < N - 1 && copy[i + 1] >= 0) v = copy[i + 1];
      else if (i >= N && copy[i - N] >= 0) v = copy[i - N];
      else if (i < N * N - N && copy[i + N] >= 0) v = copy[i + N];
      if (v >= 0) lab[i] = v; else left++;
    }
    if (!left) break;
  }

  // renumera e mede cada caco
  const map = new Map();
  frags = [];
  for (let i = 0; i < N * N; i++) {
    const L = lab[i];
    if (L < 0) { lab[i] = -2; continue; }
    let f = map.get(L);
    if (!f) {
      f = { id: frags.length, cells: 0, sx: 0, sy: 0, gx0: N, gy0: N, gx1: 0, gy1: 0 };
      map.set(L, f);
      frags.push(f);
    }
    lab[i] = f.id;
    const gx = i % N, gy = (i - gx) / N;
    f.cells++;
    f.sx += gx; f.sy += gy;
    if (gx < f.gx0) f.gx0 = gx;
    if (gx > f.gx1) f.gx1 = gx;
    if (gy < f.gy0) f.gy0 = gy;
    if (gy > f.gy1) f.gy1 = gy;
  }
  for (const f of frags) {
    f.hx = ((f.sx / f.cells + 0.5) / N) * 2 - 1;   // posição "de casa" (centroide)
    f.hy = ((f.sy / f.cells + 0.5) / N) * 2 - 1;
    f.x = f.hx; f.y = f.hy; f.a = 0;
    f.vx = 0; f.vy = 0; f.va = 0;
    f.placed = true; f.tw = null;
  }
  labels = lab;
}

// Recorta cada caco das camadas do prato (máscara = células do caco)
function buildFragmentImages() {
  const pd = pixelDensity();
  const layers = [plateG, ageG, crackG, goldG, wordsG].map((g) => g.drawingContext.canvas);
  for (const f of frags) {
    const x0 = (f.gx0 / GRID) * 2 - 1, y0 = (f.gy0 / GRID) * 2 - 1;
    const x1 = ((f.gx1 + 1) / GRID) * 2 - 1, y1 = ((f.gy1 + 1) / GRID) * 2 - 1;
    const pad = 3;
    const X0 = Math.floor(px(x0)) - pad, Y0 = Math.floor(py(y0)) - pad;
    const W = Math.ceil(px(x1)) + pad - X0, H = Math.ceil(py(y1)) + pad - Y0;

    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(W * pd));
    cv.height = Math.max(1, Math.round(H * pd));
    const c = cv.getContext("2d");
    for (const L of layers) c.drawImage(L, X0 * pd, Y0 * pd, W * pd, H * pd, 0, 0, W * pd, H * pd);

    // máscara na resolução da grade, ampliada com suavização
    const mw = f.gx1 - f.gx0 + 1, mh = f.gy1 - f.gy0 + 1;
    const m = document.createElement("canvas");
    m.width = mw; m.height = mh;
    const mc = m.getContext("2d");
    const img = mc.createImageData(mw, mh);
    for (let gy = f.gy0; gy <= f.gy1; gy++) {
      for (let gx = f.gx0; gx <= f.gx1; gx++) {
        if (labels[gy * GRID + gx] === f.id) img.data[((gy - f.gy0) * mw + (gx - f.gx0)) * 4 + 3] = 255;
      }
    }
    mc.putImageData(img, 0, 0);
    c.globalCompositeOperation = "destination-in";
    c.imageSmoothingEnabled = true;
    c.drawImage(m, (px(x0) - X0) * pd, (py(y0) - Y0) * pd, (px(x1) - px(x0)) * pd, (py(y1) - py(y0)) * pd);

    f.cv = cv;
    f.ox = X0 - px(f.hx);   // deslocamento da imagem em relação ao centroide
    f.oy = Y0 - py(f.hy);
    f.w = W; f.h = H;
  }
}

// Q: estilhaça o prato. Retorna false se as fissuras ainda não fecharam cacos.
function shatter(fromUser) {
  if (state !== "inteiro") return false;
  if (branches.some((b) => b.alive)) {
    if (fromUser) showToast("espere as fissuras pararem…");
    return false;
  }
  if (branches.some((b) => !b.alive && b.goldStart !== Infinity && b.goldI < b.segIdx.length)) {
    if (fromUser) showToast("espere o ouro secar…");
    return false;
  }
  computeFragments();
  if (frags.length < 2) {
    frags = [];
    labels = null;
    if (fromUser) showToast("as trincas ainda não separaram o prato — quebre mais");
    return false;
  }
  buildFragmentImages();
  for (const f of frags) {
    let dx = f.hx - lastImpact.x, dy = f.hy - lastImpact.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    // cacos grandes (pesados) deslizam pouco; lascas pequenas voam longe
    const sp = random(0.02, 0.05) * constrain(Math.sqrt(1500 / f.cells), 0.12, 1.6);
    f.vx = dx * sp + random(-0.01, 0.01);
    f.vy = dy * sp + random(-0.01, 0.01);
    f.va = random(-0.12, 0.12);
    if (challenge) f.a = random(-PI, PI);   // no desafio os cacos chegam girados
    f.placed = false;
  }
  lastFragCount = frags.length;
  challengeStart = millis();
  usedAuto = false;
  view3D = false;
  state = "estilhacado";
  ripples.push({ x: lastImpact.x, y: lastImpact.y, t0: millis() });
  sndShatter();
  showToast(frags.length + " cacos — arraste de volta ou aperte R");
  return true;
}

// R com o prato estilhaçado: cada caco volta para casa, um de cada vez
function reassembleAll() {
  const now = millis();
  usedAuto = true;
  let k = 0;
  const order = frags.filter((f) => !f.placed && !f.tw).sort((a, b) => b.cells - a.cells);
  for (const f of order) startTween(f, now + k++ * 140, 750);
}

function startTween(f, t0, dur) {
  f.tw = { t0, dur, x: f.x, y: f.y, a: Math.atan2(Math.sin(f.a), Math.cos(f.a)) };
}

function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function updateFragments(now) {
  const minX = leftBound(), maxX = (width - cx) / R - 0.05;
  const minY = -cy / R + 0.05, maxY = (height - cy) / R - 0.05;
  for (const f of frags) {
    if (f.placed || f === dragFrag) continue;
    if (f.tw) {
      if (now < f.tw.t0) continue;
      const t = Math.min(1, (now - f.tw.t0) / f.tw.dur);
      const e = easeInOut(t);
      f.x = lerp(f.tw.x, f.hx, e);
      f.y = lerp(f.tw.y, f.hy, e);
      f.a = lerp(f.tw.a, 0, e);
      if (t >= 1) placeFragment(f);
      continue;
    }
    // deslizando pela mesa com atrito
    f.x += f.vx; f.y += f.vy; f.a += f.va;
    f.vx *= 0.9; f.vy *= 0.9; f.va *= 0.9;
    if (f.x < minX || f.x > maxX) { f.vx *= -0.5; f.x = constrain(f.x, minX, maxX); }
    if (f.y < minY || f.y > maxY) { f.vy *= -0.5; f.y = constrain(f.y, minY, maxY); }
  }
}

function placeFragment(f) {
  f.x = f.hx; f.y = f.hy; f.a = 0;
  f.placed = true;
  f.tw = null;
  sndClick();
  if (frags.every((g) => g.placed)) {
    // prato remontado: volta a ser uma peça só e recebe o ouro
    state = "inteiro";
    frags = [];
    labels = null;
    startGold();
    if (challenge && !usedAuto && challengeStart > 0) {
      const secs = (millis() - challengeStart) / 1000;
      const best = loadBest();
      const record = !best || secs < best;
      if (record) storeSet("kintsugi-recorde", String(secs));
      showToast("remontado em " + secs.toFixed(1) + " s" + (record ? " — novo recorde!" : " (recorde " + best.toFixed(1) + " s)"));
    } else {
      showToast("remontado! agora o ouro…");
    }
    nextAuto = millis() + 1500;
  }
}

function drawFragments() {
  const ctx = drawingContext;
  // contorno fantasma do lugar do prato
  noFill();
  stroke(255, 255, 255, 25);
  strokeWeight(1.5);
  drawingContext.setLineDash([6, 8]);
  circle(cx, cy, R * 2);
  drawingContext.setLineDash([]);

  // primeiro os encaixados, depois os soltos, por último o que está na mão
  const order = frags.filter((f) => f.placed)
    .concat(frags.filter((f) => !f.placed && f !== dragFrag));
  if (dragFrag) order.push(dragFrag);
  for (const f of order) {
    const lift = f.placed ? 0 : f === dragFrag ? 1 : 0.45;
    ctx.save();
    ctx.translate(px(f.x), py(f.y));
    ctx.rotate(f.a);
    if (lift > 0) {
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = R * (0.015 + 0.05 * lift);
      ctx.shadowOffsetY = R * (0.006 + 0.03 * lift);
    }
    const sc = 1 + 0.03 * lift;
    ctx.scale(sc, sc);
    ctx.drawImage(f.cv, f.ox, f.oy, f.w, f.h);
    ctx.restore();
  }
}

// o ponto (em pixels) está dentro do caco f?
function hitFragment(f, mx, my) {
  const dx = (mx - px(f.x)) / R, dy = (my - py(f.y)) / R;
  const c = Math.cos(-f.a), s = Math.sin(-f.a);
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const cell = cellOf(f.hx + lx, f.hy + ly);
  return cell >= 0 && labels && labels[cell] === f.id;
}

function drawRipples(now) {
  noFill();
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    const t = (now - r.t0) / 700;
    if (t > 1) { ripples.splice(i, 1); continue; }
    stroke(255, 255, 255, 180 * (1 - t));
    strokeWeight(2 * (1 - t) + 0.5);
    circle(px(r.x), py(r.y), R * 0.35 * t);
  }
}

// brilhos que percorrem o ouro
function drawGlints() {
  if (goldList.length > 0 && glints.length < 18 && random() < 0.25) {
    glints.push({ si: goldList[Math.floor(random(goldList.length))], life: 0, max: random(30, 70) });
  }
  noStroke();
  for (let i = glints.length - 1; i >= 0; i--) {
    const gl = glints[i];
    gl.life++;
    if (gl.life > gl.max) { glints.splice(i, 1); continue; }
    const s = segs[gl.si];
    if (!s) { glints.splice(i, 1); continue; }
    const a = Math.sin((gl.life / gl.max) * PI);
    const x = px(s.x1), y = py(s.y1);
    const r = scaleW(s.w) * 2.2 + 2;
    fill(255, 245, 200, 200 * a);
    // estrela de 4 pontas
    beginShape();
    for (let k = 0; k < 8; k++) {
      const ang = (k * PI) / 4;
      const rr = k % 2 === 0 ? r * 2.2 * a : r * 0.35;
      vertex(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
    }
    endShape(CLOSE);
  }
}

function drawHud(alive, pending) {
  uiHits = [];
  if (introActive) { drawIntroTitle(); return; }
  const total = segs.length;
  const pct = total ? Math.round((goldList.length / total) * 100) : 0;
  const fs = constrain(Math.min(width, height) * 0.022, 11, 16);
  noStroke();
  textFont("Georgia");

  fill(255, 255, 255, 210);
  textAlign(LEFT, TOP);
  textSize(fs * 1.5);
  text("金継ぎ  Kintsugi Generativo", fs, fs);
  textSize(fs * 0.85);
  fill(255, 255, 255, 140);
  text("prato " + D.pal.name + " · semente " + D.seed, fs, fs * 3.1);

  // placar no canto superior direito
  textAlign(RIGHT, TOP);
  textSize(fs * 1.05);
  fill(255, 214, 120, 230);
  let status = "impactos " + impacts + "   fissuras " + branches.length + "   ouro " + pct + "%";
  if (state === "estilhacado") {
    status = "cacos no lugar " + frags.filter((f) => f.placed).length + " / " + frags.length;
  }
  text(status, width - fs, fs * 1.2);

  if (!showGallery) drawSidebar(alive, pending);
}

// ---------------------------------------------------------------------
// Painel "como jogar": teclas desenhadas como botões, com o próximo
// passo sugerido piscando em dourado
// ---------------------------------------------------------------------
let showHelp = true;

function drawHelp(alive, pending) {
  const fs = constrain(Math.min(width, height) * 0.028, 13, 20);
  const pad = fs * 0.9;
  textFont("Georgia");

  if (!showHelp) {
    drawKeyRow([["H", "mostrar instruções"]], pad, height - pad - fs * 1.8, fs * 0.9, null);
    return;
  }

  // linhas principais e próximo passo sugerido, conforme a fase
  const done = state === "inteiro" && repaired && alive === 0 && pending === 0;
  let main, hint;
  if (typing) {
    main = [["ENTER", "gravar a frase no ouro"], ["ESC", "cancelar"]];
    hint = "ENTER";
  } else if (showGallery) {
    main = [["G", "fechar a galeria"]];
    hint = "G";
  } else if (state === "caindo3d") {
    main = [["…", "os cacos estão caindo na mesa"]];
    hint = null;
  } else if (view3D) {
    main = [["ARRASTE", "girar o prato em 3D"], ["Q", "quebrar em 3D"], ["3", "voltar para a mesa"]];
    hint = "ARRASTE";
  } else if (state === "estilhacado") {
    main = [["ARRASTE", "cada caco de volta ao lugar"],
      challenge ? ["← →", "ou roda do mouse: girar o caco"] : ["RODA", "do mouse gira o caco"],
      ["R", "remontar tudo sozinho"]];
    hint = "ARRASTE";
  } else if (done) {
    main = [["T", "escrever no ouro"], ["3", "ver o prato em 3D"], ["CLIQUE", "trincar de novo"]];
    hint = D.words ? "3" : "T";
  } else {
    main = [["CLIQUE", "no prato para trincar"], ["Q", "estilhaçar em cacos"], ["R", "restaurar com ouro"]];
    hint = !repaired && impacts >= 2 && alive === 0 && pending === 0 ? "Q" : "CLIQUE";
  }
  // as outras ações estão nos botões à direita
  const extra = [["ESPAÇO", "impacto"], ["A", "auto " + (autoMode ? "ligado" : "desligado")],
    ["M", "som " + (muted ? "mudo" : "ligado")], ["S", "salvar"], ["H", "esconder"]];

  // mede o painel
  const rowH = fs * 1.9;
  const sfs = fs * 0.72;
  const extraLines = splitRow(extra, sfs, Math.min(width * 0.9, fs * 21));
  textSize(fs);
  let w = textWidth("COMO JOGAR");
  for (const [k, d] of main) w = Math.max(w, keyW(k, fs) + fs * 0.6 + textWidth(d));
  for (const line of extraLines) w = Math.max(w, rowWidth(line, sfs));
  const h = fs * 1.6 + main.length * rowH + extraLines.length * sfs * 2 + pad * 0.6;
  const x0 = pad, y0 = height - pad - h - pad;

  noStroke();
  fill(0, 0, 0, 165);
  rect(x0, y0, w + pad * 2, h + pad, fs * 0.6);

  // título
  textAlign(LEFT, TOP);
  textSize(fs * 0.8);
  fill(255, 214, 120, 230);
  text("COMO JOGAR", x0 + pad, y0 + pad * 0.7);

  // linhas principais (grandes)
  let y = y0 + pad * 0.7 + fs * 1.5;
  for (const [k, d] of main) {
    drawKeyRow([[k, d]], x0 + pad, y, fs, k === hint ? k : null);
    y += rowH;
  }
  // linha de teclas extras (menores)
  y += fs * 0.2;
  for (const line of extraLines) {
    drawKeyRow(line, x0 + pad, y, sfs, null);
    y += sfs * 2;
  }
}

function keyW(k, s) {
  textSize(s * 0.82);
  return textWidth(k) + s * 0.9;
}

function rowWidth(items, s) {
  let w = 0;
  for (const [k, d] of items) {
    const kw = keyW(k, s);
    textSize(s);
    w += kw + s * 0.45 + textWidth(d) + s * 1.3;
  }
  return w - s * 1.3;
}

// quebra a lista de teclas extras em linhas que cabem na largura
function splitRow(items, s, maxW) {
  const lines = [[]];
  for (const it of items) {
    const cur = lines[lines.length - 1];
    if (cur.length && rowWidth(cur.concat([it]), s) > maxW) lines.push([it]);
    else cur.push(it);
  }
  return lines;
}

// desenha [tecla, descrição] lado a lado; a tecla sugerida pulsa em dourado
function drawKeyRow(items, x, y, s, hint) {
  let cx0 = x;
  for (const [k, d] of items) {
    const kw = keyW(k, s);
    const kh = s * 1.45;
    const on = hint === k;
    const pulse = on ? 0.5 + 0.5 * Math.sin(millis() / 220) : 0;
    // "tecla" com relevo
    noStroke();
    fill(0, 0, 0, 120);
    rect(cx0, y + 2, kw, kh, s * 0.3);
    if (on) fill(255, 200 + 30 * pulse, 90, 235);
    else fill(245, 240, 228, 235);
    rect(cx0, y, kw, kh, s * 0.3);
    if (on) {
      noFill();
      stroke(255, 214, 120, 120 + 135 * pulse);
      strokeWeight(2);
      rect(cx0 - 3, y - 3, kw + 6, kh + 6, s * 0.4);
      noStroke();
    }
    fill(30, 24, 18);
    textAlign(CENTER, CENTER);
    textSize(s * 0.82);
    text(k, cx0 + kw / 2, y + kh / 2);
    // descrição
    textAlign(LEFT, CENTER);
    textSize(s);
    fill(on ? 255 : 240, on ? 225 : 236, on ? 150 : 228, on ? 255 : 225);
    text(d, cx0 + kw + s * 0.45, y + kh / 2);
    cx0 += kw + s * 0.45 + textWidth(d) + s * 1.3;
  }
}

// =====================================================================
// Interação
// =====================================================================
function userActed() {
  audioInit();
  if (D) D.touched = true;
  nextAuto = millis() + 10000; // o usuário assumiu: o automático espera
}

let lastGrab = null;

function mousePressed() {
  userActed();
  if (introActive) { endIntro(); return; }
  if (showGallery) { showGallery = false; return; }
  if (!typing && hitUI(mouseX, mouseY)) return;
  if (state === "caindo3d") return;
  if (typing) return;
  if (view3D) { drag3D = true; lastMX = mouseX; lastMY = mouseY; return; }
  if (state === "estilhacado") {
    // pega o caco solto mais de cima que está sob o mouse
    const loose = frags.filter((f) => !f.placed && !f.tw);
    for (let i = loose.length - 1; i >= 0; i--) {
      const f = loose[i];
      if (hitFragment(f, mouseX, mouseY)) {
        dragFrag = f;
        lastGrab = f;
        dragOffX = f.x - (mouseX - cx) / R;
        dragOffY = f.y - (mouseY - cy) / R;
        f.vx = f.vy = f.va = 0;
        frags.splice(frags.indexOf(f), 1);
        frags.push(f);
        sndClick(0.4);
        return;
      }
    }
    return;
  }
  const nx = (mouseX - cx) / R, ny = (mouseY - cy) / R;
  if (Math.hypot(nx, ny) < 0.96) impact(nx, ny);
}

function mouseDragged() {
  if (view3D && drag3D) {
    spin += (mouseX - lastMX) * 0.01;
    tilt = constrain(tilt + (mouseY - lastMY) * 0.006, 0.25, 1.5);
    lastMX = mouseX; lastMY = mouseY;
    return;
  }
  if (!dragFrag) return;
  nextAuto = millis() + 10000;
  dragFrag.x = (mouseX - cx) / R + dragOffX;
  dragFrag.y = (mouseY - cy) / R + dragOffY;
}

function mouseReleased() {
  drag3D = false;
  if (!dragFrag) return;
  const f = dragFrag;
  dragFrag = null;
  trySnap(f);
}

// perto de casa? encaixa. No desafio, o ângulo também precisa estar certo.
function trySnap(f) {
  if (Math.hypot(f.x - f.hx, f.y - f.hy) >= 0.1) return;
  const ang = Math.atan2(Math.sin(f.a), Math.cos(f.a));
  if (challenge && Math.abs(ang) > 0.3) {
    showToast("quase! gire o caco (roda do mouse ou ← →) para encaixar");
    return;
  }
  startTween(f, millis(), 220);
}

function mouseWheel(event) {
  if (state !== "estilhacado") return;
  let f = dragFrag;
  if (!f) {
    const loose = frags.filter((g) => !g.placed && !g.tw);
    for (let i = loose.length - 1; i >= 0 && !f; i--) if (hitFragment(loose[i], mouseX, mouseY)) f = loose[i];
  }
  if (f) {
    const d = event.deltaY !== undefined ? event.deltaY : event.delta || 0;
    f.a += constrain(d, -100, 100) * 0.004;
    lastGrab = f;
    if (!dragFrag) trySnap(f);
    return false;
  }
}

function keyPressed() {
  userActed();
  if (introActive) { endIntro(); return false; }
  if (typing) return typeKey();
  if (showGallery && (key === "g" || key === "G" || key === "Escape")) { showGallery = false; return false; }
  if (key === "ArrowLeft" || key === "ArrowRight") {
    const f = dragFrag || lastGrab;
    if (state === "estilhacado" && f && !f.placed) {
      f.a += key === "ArrowLeft" ? -0.12 : 0.12;
      if (!dragFrag) trySnap(f);
    }
    return false;
  }
  if (key === " ") {
    if (state === "inteiro" && !view3D) randomImpact();
    return false;
  }
  if (key === "s" || key === "S") { saveCanvas("kintsugi-" + D.seed, "png"); return; }
  if (key === "a" || key === "A") {
    autoMode = !autoMode;
    // ao ligar, o usuário "entrega" o prato atual para o modo automático
    if (autoMode) { D.touched = false; nextAuto = millis() + 800; }
    showToast(autoMode ? "modo automático ligado (aperte A para desligar)" : "modo automático desligado");
    return;
  }
  if (key === "m" || key === "M") { muted = !muted; return; }
  if (key === "h" || key === "H") { showHelp = !showHelp; buildLayers(); return; }
  if (key && key.length === 1) doAction(key.toUpperCase());
}

// ações compartilhadas pelas teclas e pelos botões da tela
function doAction(k) {
  if (state === "caindo3d") return;
  if (k === "N") { newPlate({ pal: D.palIndex, motif: D.motif }); }
  else if (k === "V") toggleMic();
  else if (k === "G") showGallery = true;
  else if (k === "E") ageNow(4);
  else if (k === "L") { tableMode = (tableMode + 1) % TABLES.length; buildLayers(); showToast("mesa de " + TABLES[tableMode]); }
  else if (k === "X") { night = !night; showToast(night ? "modo noite: o ouro brilha no escuro" : "modo dia"); }
  else if (k === "D") {
    challenge = !challenge;
    showToast(challenge ? "desafio ligado: os cacos chegam girados — quebre com Q" : "desafio desligado");
  } else if (k === "3") {
    if (state !== "inteiro") showToast("remonte o prato antes de ver em 3D");
    else { view3D = !view3D; texDirty = true; }
  } else if (k === "T") {
    if (canWrite()) { typing = true; typed = ""; }
    else showToast("primeiro conserte o prato com ouro (Q e depois R)");
  } else if (k === "Q") {
    if (view3D) startFall3D();
    else shatter(true);
  } else if (k === "R") {
    if (state === "estilhacado") reassembleAll();
    else if (branches.some((b) => !b.alive && b.goldStart === Infinity)) startGold();
    else showToast("nada para restaurar — quebre o prato primeiro");
  }
}

function canWrite() {
  return state === "inteiro" && repaired && !branches.some((b) => b.alive);
}

// =====================================================================
// Som (Web Audio puro, sem biblioteca): tudo é sintetizado na hora
// =====================================================================
let AC = null, master = null, noiseBuf = null, muted = false, lastBell = 0;

function audioInit() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return; }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  AC = new Ctx();
  master = AC.createGain();
  master.gain.value = 0.55;
  master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function canPlay() { return AC && !muted && AC.state === "running"; }

// ruído filtrado com envelope curto
function noiseHit(t, dur, freq, q, vol, type) {
  const src = AC.createBufferSource();
  src.buffer = noiseBuf;
  const f = AC.createBiquadFilter();
  f.type = type || "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  const g = AC.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

// tilintar de porcelana
function ping(t, freq, vol, dur) {
  const o = AC.createOscillator();
  o.type = "sine";
  o.frequency.value = freq;
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function sndCrack(force) {
  if (!canPlay()) return;
  lastSoundAt = millis();
  const t = AC.currentTime;
  noiseHit(t, 0.18, 2600, 0.8, 0.9 * force, "bandpass");
  noiseHit(t, 0.06, 180, 1, 0.6 * force, "lowpass");
  for (let i = 0; i < 4; i++) ping(t + Math.random() * 0.12, 2500 + Math.random() * 3500, 0.05, 0.25);
}

function sndShatter() {
  if (!canPlay()) return;
  lastSoundAt = millis();
  const t = AC.currentTime;
  noiseHit(t, 0.7, 1800, 0.5, 1.0, "bandpass");
  noiseHit(t, 0.12, 120, 1, 0.8, "lowpass");
  for (let i = 0; i < 26; i++) {
    ping(t + Math.pow(Math.random(), 1.6) * 0.9, 1800 + Math.random() * 5000, 0.03 + Math.random() * 0.05, 0.2 + Math.random() * 0.4);
  }
}

function sndClick(vol) {
  if (!canPlay()) return;
  const t = AC.currentTime;
  const v = vol || 1;
  noiseHit(t, 0.05, 3200, 2, 0.5 * v, "bandpass");
  ping(t, 1400 + Math.random() * 600, 0.08 * v, 0.12);
}

// sino suave quando o ouro começa a correr (escala pentatônica)
function sndBell() {
  if (!canPlay()) return;
  const now = millis();
  if (now - lastBell < 220) return;
  lastBell = now;
  const t = AC.currentTime;
  const base = random([523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]);
  ping(t, base, 0.06, 2.2);
  ping(t, base * 2.76, 0.02, 1.2);
  ping(t, base * 5.4, 0.008, 0.6);
}

// =====================================================================
// utilitários de cor
// =====================================================================
function hexRGB(h) {
  const v = parseInt(h.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function mixRGB(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function rgbaStr(c, a) {
  return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + a + ")";
}

// =====================================================================
// PARTE 3 — tipografia no ouro, vista 3D, microfone, galeria, desafio
// =====================================================================

// ---------- armazenamento seguro (o p5front pode bloquear localStorage) ----------
function storeGet(k) {
  try { return window.localStorage.getItem(k); } catch (e) { return null; }
}
function storeSet(k, v) {
  try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; }
}
function loadBest() {
  const v = parseFloat(storeGet("kintsugi-recorde"));
  return isFinite(v) ? v : 0;
}

let challenge = false;     // modo desafio
let challengeStart = 0;
let usedAuto = false;
let lastFragCount = 0;

// ---------------------------------------------------------------------
// Tipografia: a frase é escrita ao longo das emendas de ouro mais longas
// ---------------------------------------------------------------------
let wordsG = null;
let typing = false;
let typed = "";
const POEMS = [
  "o que quebra, brilha",
  "cicatriz de ouro",
  "nada se perde, tudo se emenda",
  "a falha também é forma",
  "inteiro de outro jeito",
  "remendo é memória",
  "beleza na imperfeição",
];

function commitWords(txt) {
  D.words = (txt || "").trim().slice(0, 80);
  D.saved = false;          // atualiza a galeria com a frase
  drawWords();
  texDirty = true;
}

// emendas douradas como polilinhas em pixels, orientadas da esquerda p/ direita
function goldPaths() {
  const out = [];
  for (const b of branches) {
    if (b.alive || b.segIdx.length < 12 || b.goldI < b.segIdx.length) continue;
    const pts = [[px(segs[b.segIdx[0]].x1), py(segs[b.segIdx[0]].y1)]];
    for (const si of b.segIdx) pts.push([px(segs[si].x2), py(segs[si].y2)]);
    if (pts[pts.length - 1][0] < pts[0][0]) pts.reverse();
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    out.push({ pts, len });
  }
  return out.sort((a, b) => b.len - a.len);
}

function drawWords() {
  if (!wordsG) return;
  wordsG.clear();
  if (!D || !D.words) return;
  const g = wordsG;
  const ctx = g.drawingContext;
  const size = Math.max(11, R * 0.052);
  g.textFont("Georgia");
  g.textStyle(ITALIC);
  g.textSize(size);
  g.textAlign(CENTER, CENTER);
  const chars = Array.from(D.words);
  let ci = 0;
  for (const path of goldPaths()) {
    if (ci >= chars.length) break;
    const pts = path.pts;
    // comprimentos acumulados ao longo da emenda
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = acc[acc.length - 1];
    let d = size * 0.6;
    while (ci < chars.length) {
      const ch = chars[ci];
      const w = g.textWidth(ch) + size * 0.06;
      const mid = d + w / 2;
      if (mid > total - size * 0.6) break;
      // ponto e tangente suavizada no comprimento "mid"
      let k = 1;
      while (k < acc.length - 1 && acc[k] < mid) k++;
      const t = (mid - acc[k - 1]) / Math.max(1e-6, acc[k] - acc[k - 1]);
      const x = lerp(pts[k - 1][0], pts[k][0], t), y = lerp(pts[k - 1][1], pts[k][1], t);
      const a0 = pts[Math.max(0, k - 7)], a1 = pts[Math.min(pts.length - 1, k + 7)];
      let tx = a1[0] - a0[0], ty = a1[1] - a0[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      // a letra fica "em cima" da emenda, ao lado do ouro
      const ox = x + ty * size * 0.72, oy = y - tx * size * 0.72;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(Math.atan2(ty, tx));
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = size * 0.25;
      g.noStroke();
      g.fill(255, 220, 130);
      g.text(ch, 0, 0);
      ctx.shadowColor = "rgba(255,200,90,0.8)";
      ctx.shadowBlur = size * 0.5;
      g.fill(255, 236, 180, 140);
      g.text(ch, 0, 0);
      ctx.restore();
      d += w;
      ci++;
    }
    // a frase continua na próxima emenda (pula o espaço da quebra)
    if (ci < chars.length && chars[ci] === " ") ci++;
  }
}

function typeKey() {
  if (key === "Enter") {
    typing = false;
    commitWords(typed);
    if (D.words) showToast("gravado no ouro ✦");
  } else if (key === "Escape") {
    typing = false;
  } else if (key === "Backspace") {
    typed = typed.slice(0, -1);
  } else if (key.length === 1 && typed.length < 80) {
    typed += key;
  }
  return false;
}

function drawTyping() {
  const fs = constrain(Math.min(width, height) * 0.03, 14, 22);
  const w = Math.min(width * 0.9, fs * 30), h = fs * 4.6;
  const x = (width - w) / 2, y = height * 0.08;
  noStroke();
  fill(0, 0, 0, 200);
  rect(x, y, w, h, fs * 0.6);
  stroke(255, 214, 120, 180);
  strokeWeight(1.5);
  noFill();
  rect(x + 4, y + 4, w - 8, h - 8, fs * 0.5);
  noStroke();
  textFont("Georgia");
  textAlign(CENTER, TOP);
  textSize(fs * 0.78);
  fill(255, 214, 120);
  text("ESCREVA ALGO QUE SE QUEBROU (E SE CONSERTOU)", width / 2, y + fs * 0.7);
  textSize(fs * 1.15);
  textStyle(ITALIC);
  fill(255, 240, 210);
  const caret = Math.floor(millis() / 450) % 2 ? "|" : " ";
  text((typed || "") + caret, width / 2, y + fs * 2.1);
  textStyle(NORMAL);
}

// ---------------------------------------------------------------------
// Vista 3D (WebGL): o prato restaurado vira uma peça de verdade
// ---------------------------------------------------------------------
let view3D = false, drag3D = false;
let g3d = null, texG = null, texDirty = true;
let tilt = 1.0, spin = 0, lastMX = 0, lastMY = 0;

// perfil do prato: fundo quase plano e aba que sobe
function plateH(r) {
  if (r < 0.72) return 0.02 * (r / 0.72) * (r / 0.72);
  const t = (r - 0.72) / 0.28;
  return 0.02 + 0.17 * Math.pow(t, 1.6);
}

function ensure3D() {
  if (!g3d || g3d.width !== width || g3d.height !== height) {
    if (g3d) g3d.remove();
    g3d = createGraphics(width, height, WEBGL);
  }
  if (!texG) {
    texG = createGraphics(1024, 1024);
    texG.pixelDensity(1);
    texDirty = true;
  }
}

// a textura é a vista de cima do prato (esmalte + fissuras + ouro + frase)
function updateTexture() {
  const ctx = texG.drawingContext;
  const pd = pixelDensity();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const L of [plateG, ageG, crackG, goldG, wordsG]) {
    ctx.drawImage(L.drawingContext.canvas, (cx - R) * pd, (cy - R) * pd, 2 * R * pd, 2 * R * pd,
      0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  ctx.restore();
}

function draw3D() {
  ensure3D();
  if (texDirty || frameCount % 5 === 0) { updateTexture(); texDirty = false; }
  if (!drag3D && !introActive && state !== "caindo3d") spin += 0.004;
  const falling = state === "caindo3d";
  if (falling) updateFall3D();

  // sombra suave na mesa
  noStroke();
  for (let i = 0; i < (falling ? 0 : 8); i++) {
    fill(0, 0, 0, 14);
    ellipse(cx, cy + R * 0.2, R * (2.3 - i * 0.07), R * (2.3 - i * 0.07) * Math.cos(tilt) * 0.9 + R * 0.1);
  }

  const g = g3d;
  const S = R * 0.95;
  g.clear();
  g.push();
  g.translate(cx - width / 2, cy - height / 2);
  if (night) {
    g.ambientLight(30, 34, 55);
    g.directionalLight(90, 100, 140, -0.35, 0.75, -0.55);
    g.pointLight(255, 190, 100, 0, -S * 0.9, S * 0.3);
  } else {
    g.ambientLight(75);
    g.directionalLight(200, 192, 178, -0.35, 0.75, -0.55);
    g.pointLight(150, 120, 80, -S * 1.4, -S * 1.6, S * 1.2);
  }
  g.rotateX(-tilt);
  g.rotateY(spin);
  g.noStroke();
  if (falling) {
    drawFall3D(g, S);
    g.pop();
    image(g3d, 0, 0, width, height);
    return;
  }

  // face de cima, com a textura
  g.textureMode(NORMAL);
  g.texture(texG);
  const NR = 28, NT = 72;
  for (let i = 0; i < NR; i++) {
    const r0 = i / NR, r1 = (i + 1) / NR;
    g.beginShape(TRIANGLE_STRIP);
    for (let j = 0; j <= NT; j++) {
      const t = (j / NT) * TWO_PI, c = Math.cos(t), s = Math.sin(t);
      for (const r of [r0, r1]) {
        const h = plateH(r), dh = (plateH(r + 0.01) - plateH(Math.max(0, r - 0.01))) / 0.02;
        const nl = Math.hypot(dh, 1);
        g.normal(-dh * c / nl, -1 / nl, -dh * s / nl);
        g.vertex(r * c * S, -h * S, r * s * S, 0.5 + 0.5 * r * c, 0.5 + 0.5 * r * s);
      }
    }
    g.endShape();
  }

  // borda e fundo (cerâmica sem esmalte)
  const rim = mixRGB(hexRGB(D.pal.rim), [0, 0, 0], 0.25);
  g.fill(rim[0], rim[1], rim[2]);
  const h1 = plateH(1);
  g.beginShape(TRIANGLE_STRIP);
  for (let j = 0; j <= NT; j++) {
    const t = (j / NT) * TWO_PI, c = Math.cos(t), s = Math.sin(t);
    g.normal(c, 0.3, s);
    g.vertex(c * S, -h1 * S, s * S);
    g.vertex(c * S * 0.96, 0.035 * S, s * S * 0.96);
  }
  g.endShape();
  g.beginShape(TRIANGLE_FAN);
  g.normal(0, 1, 0);
  g.vertex(0, 0.035 * S, 0);
  for (let j = 0; j <= NT; j++) {
    const t = (j / NT) * TWO_PI;
    g.vertex(Math.cos(t) * S * 0.96, 0.035 * S, Math.sin(t) * S * 0.96);
  }
  g.endShape();
  drawRelief(g, S);
  g.pop();

  image(g3d, 0, 0, width, height);
}

// ---------------------------------------------------------------------
// Microfone: um som alto (palma, grito) vira um impacto
// ---------------------------------------------------------------------
let mic = null;
let lastSoundAt = 0;

async function toggleMic() {
  if (mic) {
    mic.stream.getTracks().forEach((t) => t.stop());
    mic = null;
    showToast("microfone desligado");
    return;
  }
  audioInit();
  if (!AC || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast("microfone indisponível neste navegador");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });
    const src = AC.createMediaStreamSource(stream);
    const an = AC.createAnalyser();
    an.fftSize = 1024;
    src.connect(an); // só analisa: não vai para os alto-falantes
    mic = { stream, an, buf: new Float32Array(an.fftSize), level: 0, lastHit: 0 };
    showToast("microfone ligado — bata uma palma ou grite!");
  } catch (e) {
    showToast("não consegui acessar o microfone");
  }
}

function updateMic(now) {
  if (!mic) return;
  mic.an.getFloatTimeDomainData(mic.buf);
  let sum = 0;
  for (let i = 0; i < mic.buf.length; i++) sum += mic.buf[i] * mic.buf[i];
  const rms = Math.sqrt(sum / mic.buf.length);
  mic.level = Math.max(rms, mic.level * 0.92);
  // ignora o próprio som do sketch logo depois de um estalo
  if (rms > 0.16 && now - mic.lastHit > 1200 && now - lastSoundAt > 900) {
    mic.lastHit = now;
    if (state === "inteiro" && !view3D && !typing) {
      randomImpact(constrain(rms * 4, 0.7, 1.6));
      nextAuto = now + 10000;
    }
  }
  // medidor no canto superior direito
  const fs = constrain(Math.min(width, height) * 0.022, 11, 16);
  const w = fs * 8, x = width - fs - w, y = fs * 2.9;
  noStroke();
  fill(255, 255, 255, 40);
  rect(x, y, w, fs * 0.5, fs * 0.25);
  fill(255, 214, 120, 220);
  rect(x, y, w * constrain(mic.level / 0.25, 0, 1), fs * 0.5, fs * 0.25);
  stroke(255, 120, 90, 200);
  strokeWeight(1.5);
  line(x + w * 0.64, y - 2, x + w * 0.64, y + fs * 0.5 + 2);
  noStroke();
  fill(255, 255, 255, 170);
  textAlign(RIGHT, TOP);
  textSize(fs * 0.75);
  text("microfone", x - fs * 0.4, y - fs * 0.15);
}

// ---------------------------------------------------------------------
// Galeria de reparos (guardada no navegador)
// ---------------------------------------------------------------------
const GALLERY_KEY = "kintsugi-galeria";
let gallery = loadGallery();
let showGallery = false;

function loadGallery() {
  try { return JSON.parse(storeGet(GALLERY_KEY) || "[]") || []; } catch (e) { return []; }
}

function saveToGallery() {
  const c = document.createElement("canvas");
  c.width = c.height = 240;
  const ctx = c.getContext("2d");
  const pd = pixelDensity();
  const t = hexRGB(D.pal.table);
  ctx.fillStyle = rgbaStr(t, 1);
  ctx.fillRect(0, 0, 240, 240);
  for (const L of [plateG, ageG, crackG, goldG, wordsG]) {
    ctx.drawImage(L.drawingContext.canvas, (cx - R * 1.05) * pd, (cy - R * 1.05) * pd, 2.1 * R * pd, 2.1 * R * pd, 0, 0, 240, 240);
  }
  const entry = {
    seed: D.seed,
    pal: D.pal.name,
    impacts,
    cacos: lastFragCount,
    words: D.words,
    date: new Date().toLocaleDateString("pt-BR"),
    img: c.toDataURL("image/jpeg", 0.8),
  };
  gallery = gallery.filter((e) => e.seed !== entry.seed);
  gallery.unshift(entry);
  gallery = gallery.slice(0, 12);
  storeSet(GALLERY_KEY, JSON.stringify(gallery.map((e) => {
    const { _img, ...rest } = e;
    return rest;
  })));
  showToast("prato guardado na galeria (G)");
}

function drawGallery() {
  fill(8, 8, 10, 235);
  noStroke();
  rect(0, 0, width, height);
  const fs = constrain(Math.min(width, height) * 0.026, 12, 20);
  textFont("Georgia");
  textAlign(CENTER, TOP);
  textSize(fs * 1.4);
  fill(255, 214, 120);
  text("Galeria de reparos", width / 2, fs * 1.2);
  textSize(fs * 0.8);
  fill(255, 255, 255, 160);
  const best = loadBest();
  text(gallery.length + " pratos restaurados" + (best ? " · recorde do desafio: " + best.toFixed(1) + " s" : "") +
    " · clique ou G para fechar", width / 2, fs * 3.1);

  if (!gallery.length) {
    textSize(fs);
    fill(255, 255, 255, 190);
    text("ainda vazia — quebre um prato (Q), remonte (R) e espere o ouro secar", width / 2, height / 2);
    return;
  }
  const cols = Math.max(2, Math.min(6, Math.floor(width / (fs * 11))));
  const rows = Math.ceil(gallery.length / cols);
  const top = fs * 5;
  const cell = Math.min((width - fs * 2) / cols, (height - top - fs * 9) / rows);
  const s = cell * 0.74;
  const x0 = (width - cell * cols) / 2;
  gallery.forEach((e, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = x0 + col * cell + (cell - s) / 2, y = top + row * cell;
    if (!e._img) { e._img = new Image(); e._img.src = e.img; }
    if (e._img.complete) drawingContext.drawImage(e._img, x, y, s, s);
    noFill();
    stroke(255, 214, 120, 120);
    strokeWeight(1);
    rect(x, y, s, s, 4);
    noStroke();
    textAlign(CENTER, TOP);
    textSize(Math.max(9, s * 0.065));
    fill(255, 255, 255, 190);
    text(e.pal + " · " + e.impacts + " impactos · " + e.date, x + s / 2, y + s + 4);
    if (e.words) {
      fill(255, 214, 120);
      textStyle(ITALIC);
      text("“" + (e.words.length > 34 ? e.words.slice(0, 33) + "…" : e.words) + "”", x + s / 2, y + s + 4 + s * 0.09);
      textStyle(NORMAL);
    }
  });
}

// =====================================================================
// PARTE 3 (extras) — abertura, botões, seletor de prato, envelhecimento,
// mesas e modo noite, ouro em relevo e cacos caindo em 3D
// =====================================================================

// gerador pseudoaleatório próprio (não mexe no random() do p5)
function prng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------
// Modo noite: a sala escurece e o ouro brilha sozinho
// ---------------------------------------------------------------------
let night = false;

function nightOverlay(withGold) {
  noStroke();
  fill(6, 10, 28, 170);
  rect(0, 0, width, height);
  if (withGold) {
    blendMode(ADD);
    image(goldG, 0, 0, width, height);
    image(goldG, 0, 0, width, height);
    image(wordsG, 0, 0, width, height);
    blendMode(BLEND);
  }
}

// ---------------------------------------------------------------------
// Envelhecimento: com o tempo o prato ganha manchas de chá, craquelê e
// desgaste do esmalte (tecla E acelera o tempo)
// ---------------------------------------------------------------------
let ageG = null;

function updateAging(now) {
  if (introActive || state !== "inteiro" || view3D) return;
  if (now > D.nextAge && D.marks.length < 40) {
    addAgeMark();
    D.nextAge = now + random(8000, 14000);
  }
}

function ageNow(n) {
  if (state !== "inteiro") { showToast("o tempo só passa com o prato inteiro"); return; }
  for (let i = 0; i < n; i++) addAgeMark();
  showToast("o tempo passou… (" + D.marks.length + " marcas de uso)");
}

function addAgeMark() {
  const type = random(["cha", "cha", "craquele", "desgaste"]);
  const a = random(TWO_PI);
  const r = type === "desgaste" ? random(0.78, 0.95) : Math.sqrt(random()) * 0.78;
  const m = { type, x: r * Math.cos(a), y: r * Math.sin(a), s: random(0.06, 0.14), seed: Math.floor(random(1e9)) };
  D.marks.push(m);
  drawAgeMark(m);
  texDirty = true;
}

function drawAgeMark(m) {
  if (!ageG) return;
  const g = ageG;
  const rnd = prng(m.seed);
  const ctx = g.drawingContext;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.995, 0, Math.PI * 2); ctx.clip();
  // o ctx.restore() do final desfaz as cores no canvas, mas o p5 guarda a
  // última cor usada e não a reaplica se ela se repetir: força a reaplicação
  g.fill(1, 2, 3, 0);
  g.stroke(1, 2, 3, 0);
  g.strokeWeight(0.123);
  const X = px(m.x), Y = py(m.y), S = m.s * R;
  if (m.type === "cha") {
    // anel de chá: vários contornos irregulares e um véu marrom
    g.noStroke();
    g.fill(130, 80, 30, 14);
    g.circle(X, Y, S * 1.9);
    g.noFill();
    const ph1 = rnd() * 6, ph2 = rnd() * 6;
    for (let k = 0; k < 5; k++) {
      g.stroke(115, 65, 22, 16 + rnd() * 22);
      g.strokeWeight(Math.max(0.6, S * (0.025 + rnd() * 0.05)));
      g.beginShape();
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const rr = S * (0.9 + k * 0.03) * (1 + 0.06 * Math.sin(a * 3 + ph1) + 0.04 * Math.sin(a * 7 + ph2));
        g.vertex(X + Math.cos(a) * rr, Y + Math.sin(a) * rr);
      }
      g.endShape(CLOSE);
    }
  } else if (m.type === "craquele") {
    // craquelê: rede fininha de trincas superficiais (não separa cacos)
    g.stroke(35, 28, 20, 55);
    g.strokeWeight(0.7);
    g.noFill();
    for (let l = 0; l < 22; l++) {
      let x = X + (rnd() - 0.5) * S * 2, y = Y + (rnd() - 0.5) * S * 2;
      let a = rnd() * Math.PI * 2;
      g.beginShape();
      g.vertex(x, y);
      for (let k = 0; k < 6; k++) {
        a += (rnd() - 0.5) * 1.4;
        x += Math.cos(a) * S * 0.14;
        y += Math.sin(a) * S * 0.14;
        g.vertex(x, y);
      }
      g.endShape();
    }
  } else {
    // desgaste: o esmalte fica fosco e mais claro (manchas suaves sobrepostas)
    for (let i = 0; i < 4; i++) {
      const mx = X + (rnd() - 0.5) * S, my = Y + (rnd() - 0.5) * S;
      const rr = S * (0.5 + rnd() * 0.6);
      const gr = ctx.createRadialGradient(mx, my, 0, mx, my, rr);
      gr.addColorStop(0, "rgba(255,255,255,0.10)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(mx, my, rr, 0, Math.PI * 2); ctx.fill();
    }
    g.noStroke();
    for (let i = 0; i < 60; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * S;
      g.fill(255, 255, 255, 25);
      g.rect(X + Math.cos(a) * rr, Y + Math.sin(a) * rr, 1, 1);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------
// Botões na tela (as mesmas ações das teclas) e seletor de prato
// ---------------------------------------------------------------------
let uiHits = [];

function uiFs() { return constrain(Math.min(width, height) * 0.022, 11, 16); }
function buttonsWidth() { return uiFs() * 13.4; }

function buttonDefs() {
  const busy = branches.some((b) => b.alive);
  return [
    { k: "Q", label: view3D ? "Quebrar em 3D" : "Estilhaçar", en: state === "inteiro" && !busy },
    { k: "R", label: state === "estilhacado" ? "Remontar" : "Restaurar",
      en: state === "estilhacado" || branches.some((b) => !b.alive && b.goldStart === Infinity) },
    { k: "T", label: "Escrever no ouro", en: canWrite() },
    { k: "3", label: "Ver em 3D", en: state === "inteiro", on: view3D },
    { k: "E", label: "Envelhecer", en: state === "inteiro" },
    { k: "G", label: "Galeria (" + gallery.length + ")", en: true },
    { k: "D", label: "Desafio", en: true, on: challenge },
    { k: "V", label: "Microfone", en: true, on: !!mic },
    { k: "L", label: "Mesa: " + TABLES[tableMode], en: true },
    { k: "X", label: "Modo noite", en: true, on: night },
    { k: "N", label: "Novo prato", en: true },
  ];
}

// ---------------------------------------------------------------------
// Coluna única à esquerda: seletor de prato, COMO JOGAR (instruções da
// fase + botões de ação) e teclas extras
// ---------------------------------------------------------------------
function drawSidebar(alive, pending) {
  const fs = uiFs();
  const x = fs * 0.8;
  const w = buttonsWidth() - fs * 1.4;
  textFont("Georgia");

  if (!showHelp) {
    drawKeyRow([["H", "mostrar o menu"]], x, height - fs * 2.6, fs * 0.9, null);
    return;
  }

  let y = fs * 4.8;
  y = drawPickerAt(x, y);

  // instruções da fase (o que não é botão)
  let tips;
  if (typing) tips = [["ENTER", "gravar no ouro"], ["ESC", "cancelar"]];
  else if (state === "caindo3d") tips = [["...", "os cacos estão caindo"]];
  else if (view3D) tips = [["ARRASTE", "girar o prato"]];
  else if (state === "estilhacado") tips = [["ARRASTE", "o caco de volta"], [challenge ? "← →" : "RODA", "girar o caco"]];
  else tips = [["CLIQUE", "no prato: trincar"]];

  // próximo passo sugerido (pisca em dourado)
  const done = state === "inteiro" && repaired && alive === 0 && pending === 0;
  let hint = null;
  if (state === "estilhacado" || view3D) hint = "ARRASTE";
  else if (state === "inteiro" && !repaired && impacts >= 2 && alive === 0) hint = "Q";
  else if (done) hint = D.words ? "3" : "T";
  else if (state === "inteiro" && impacts < 2) hint = "CLIQUE";

  const defs = buttonDefs();
  const extra = [["ESPAÇO", "impacto"], ["A", "auto " + (autoMode ? "lig." : "desl.")],
    ["M", "som " + (muted ? "mudo" : "lig.")], ["S", "salvar"], ["H", "esconder"]];
  const sfs = fs * 0.72;
  const extraLines = splitRow(extra, sfs, w - fs * 0.6);

  // mede para caber na altura da tela
  const tipH = fs * 1.75;
  const head = fs * 1.95;
  const extraH = extraLines.length * sfs * 2 + fs * 0.4;
  const avail = height - y - fs * 1.2 - head - tips.length * tipH - extraH - fs * 1.4;
  let bh = fs * 1.85, gap = fs * 0.32;
  if (defs.length * (bh + gap) > avail) {
    const k = Math.max(0.55, avail / (defs.length * (bh + gap)));
    bh *= k; gap *= k;
  }
  const panelH = head + tips.length * tipH + fs * 0.5 + defs.length * (bh + gap) + extraH + fs * 0.6;

  noStroke();
  fill(0, 0, 0, 165);
  rect(x - fs * 0.4, y, w + fs * 0.8, panelH, fs * 0.6);

  // título
  textAlign(LEFT, TOP);
  textSize(fs * 0.8);
  fill(255, 214, 120, 230);
  text("COMO JOGAR", x + fs * 0.2, y + fs * 0.55);
  y += head;

  for (const [k, d] of tips) {
    drawKeyRow([[k, d]], x + fs * 0.2, y, fs * 0.85, k === hint ? k : null);
    y += tipH;
  }
  y += fs * 0.5;
  y = drawActionButtons(defs, x, y, w, bh, gap, hint);
  y += fs * 0.4;
  for (const line of extraLines) {
    drawKeyRow(line, x + fs * 0.2, y, sfs, null);
    y += sfs * 2;
  }
}

function drawActionButtons(defs, x, y, w, h, gap, hint) {
  const fs = uiFs();
  const tf = Math.min(fs, h / 2.05);
  for (const d of defs) {
    const hover = mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
    const isHint = d.en && !d.on && hint === d.k;
    const pulse = isHint ? 0.5 + 0.5 * Math.sin(millis() / 220) : 0;
    noStroke();
    if (d.on) fill(255, 205, 100, 235);
    else if (!d.en) fill(255, 255, 255, 10);
    else if (hover) fill(255, 255, 255, 55);
    else fill(255, 255, 255, 18);
    rect(x, y, w, h, tf * 0.45);
    if (isHint || (d.en && !d.on)) {
      noFill();
      stroke(255, 214, 120, isHint ? 120 + 135 * pulse : hover ? 200 : 60);
      strokeWeight(isHint ? 2 : 1);
      rect(x, y, w, h, tf * 0.45);
      noStroke();
    }
    // "tecla"
    const kw = tf * 1.6, kh = h * 0.68;
    fill(d.on ? 60 : 245, d.on ? 40 : 240, d.on ? 10 : 228, d.en ? 235 : 70);
    rect(x + tf * 0.35, y + (h - kh) / 2, kw, kh, tf * 0.3);
    fill(d.on ? 255 : 30, d.on ? 230 : 24, d.on ? 170 : 18, d.en ? 255 : 110);
    textAlign(CENTER, CENTER);
    textSize(tf * 0.8);
    text(d.k, x + tf * 0.35 + kw / 2, y + h / 2);
    // rótulo
    textAlign(LEFT, CENTER);
    textSize(tf * 0.9);
    if (d.on) fill(40, 26, 8);
    else if (isHint) fill(255, 225, 150);
    else if (d.en) fill(245, 240, 228);
    else fill(255, 255, 255, 80);
    text(d.label, x + tf * 2.35, y + h / 2);
    const k = d.k;
    uiHits.push({ x, y, w, h, act: () => doAction(k) });
    y += h + gap;
  }
  return y;
}

// seletor de esmalte e decoração; devolve o y logo abaixo dele
function drawPickerAt(x, y) {
  if (state !== "inteiro" || view3D) return y;
  const fs = uiFs();
  noStroke();
  textFont("Georgia");
  textAlign(LEFT, CENTER);
  textSize(fs * 0.78);
  fill(255, 255, 255, 160);
  text("escolha o prato:", x, y);
  y += fs * 1.4;
  const r = fs * 0.72;
  PALETTES.forEach((p, i) => {
    const X = x + r + i * (r * 2 + fs * 0.42);
    const rim = hexRGB(p.rim), gl = hexRGB(p.glaze), ink = hexRGB(p.ink);
    if (D.palIndex === i) {
      noFill();
      stroke(255, 214, 120);
      strokeWeight(2);
      circle(X, y, r * 2 + 7);
      noStroke();
    }
    fill(rim[0], rim[1], rim[2]);
    circle(X, y, r * 2);
    fill(gl[0], gl[1], gl[2]);
    circle(X, y, r * 1.35);
    fill(ink[0], ink[1], ink[2]);
    circle(X, y, r * 0.35);
    uiHits.push({ x: X - r, y: y - r, w: r * 2, h: r * 2, act: () => { newPlate({ pal: i, motif: D.motif }); showToast("prato " + p.name); } });
  });
  y += r + fs * 1.1;
  let mx = x;
  ["pétalas", "ondas", "escamas"].forEach((m, j) => {
    textSize(fs * 0.8);
    const w = textWidth(m) + fs * 1.2, h = fs * 1.45;
    const on = D.motif === j;
    fill(on ? 255 : 0, on ? 205 : 0, on ? 100 : 0, on ? 235 : 150);
    rect(mx, y - h / 2, w, h, h / 2);
    fill(on ? 40 : 240, on ? 26 : 236, on ? 8 : 228);
    textAlign(CENTER, CENTER);
    text(m, mx + w / 2, y);
    uiHits.push({ x: mx, y: y - h / 2, w, h, act: () => { newPlate({ pal: D.palIndex, motif: j }); } });
    mx += w + fs * 0.4;
  });
  return y + fs * 1.3;
}

function hitUI(mx, my) {
  for (const h of uiHits) {
    if (mx >= h.x && mx <= h.x + h.w && my >= h.y && my <= h.y + h.h) {
      sndClick(0.3);
      h.act();
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------
// Ouro em relevo no 3D: cada emenda vira um filete dourado elevado,
// com reflexo metálico próprio
// ---------------------------------------------------------------------
let reliefGeom = null, reliefKey = "", reliefAt = 0;

function drawRelief(g, S) {
  if (!goldList.length) return;
  const key = goldList.length + "|" + S.toFixed(1);
  if (key !== reliefKey && (!reliefGeom || millis() - reliefAt > 400)) {
    reliefGeom = buildReliefStrips(S);
    reliefKey = key;
    reliefAt = millis();
  }
  if (!reliefGeom) return;
  g.push();
  g.noStroke();
  if (night) {
    g.fill(255, 205, 95);
    g.emissiveMaterial(120, 80, 15);
  } else {
    g.fill(214, 164, 52);
  }
  g.specularMaterial(255, 236, 170);
  g.shininess(night ? 30 : 70);
  for (const strip of reliefGeom) {
    g.beginShape(TRIANGLE_STRIP);
    for (let i = 0; i < strip.length; i += 9) {
      g.normal(strip[i], strip[i + 1], strip[i + 2]);
      g.vertex(strip[i + 3], strip[i + 4], strip[i + 5]);
      g.vertex(strip[i + 6], strip[i + 7], strip[i + 8]);
    }
    g.endShape();
  }
  g.pop();
}

// calcula (uma vez) as faixas do filete: normal + borda + crista para cada ponto
function buildReliefStrips(S) {
  const strips = [];
  for (const b of branches) {
    const n = b.goldI;
    if (n < 3) continue;
    const P = [[segs[b.segIdx[0]].x1, segs[b.segIdx[0]].y1, segs[b.segIdx[0]].w]];
    for (let i = 1; i < n; i += 2) {
      const sg = segs[b.segIdx[i]];
      P.push([sg.x2, sg.y2, sg.w]);
    }
    if (P.length < 2) continue;
    for (const side of [1, -1]) {
      const arr = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)];
        let tx = c[0] - a[0], ty = c[1] - a[1];
        const tl = Math.hypot(tx, ty) || 1;
        tx /= tl; ty /= tl;
        const nx = -ty * side, ny = tx * side;
        const hw = (scaleW(P[i][2]) * 0.75 + 0.6) / R;
        const raise = hw * 0.8 + 0.004;
        const r = Math.min(1, Math.hypot(P[i][0], P[i][1]));
        const h = plateH(r) + 0.002;
        const nl = Math.hypot(raise, hw);
        arr.push((nx * raise) / nl, -hw / nl, (ny * raise) / nl,
          (P[i][0] + nx * hw) * S, -h * S, (P[i][1] + ny * hw) * S,
          P[i][0] * S, -(h + raise) * S, P[i][1] * S);
      }
      strips.push(arr);
    }
  }
  return strips;
}

// ---------------------------------------------------------------------
// Cacos caindo em 3D: Q na vista 3D faz os cacos saltarem e caírem na
// mesa com gravidade e giro; depois a câmera desce e o jogo continua em 2D
// ---------------------------------------------------------------------
let fall3D = null, atlasG = null;
const FLOOR3D = -0.035;

function startFall3D() {
  if (state !== "inteiro") return;
  if (branches.some((b) => b.alive)) { showToast("espere as fissuras pararem…"); return; }
  if (branches.some((b) => !b.alive && b.goldStart !== Infinity && b.goldI < b.segIdx.length)) { showToast("espere o ouro secar…"); return; }
  computeFragments();
  if (frags.length < 2) {
    frags = [];
    labels = null;
    showToast("sem trincas não há cacos — volte (3) e clique no prato para trincar");
    return;
  }
  buildFragmentImages();
  buildAtlas();
  for (const f of frags) {
    const r = Math.min(1, Math.hypot(f.hx, f.hy));
    const out = Math.atan2(f.hy - lastImpact.y, f.hx - lastImpact.x);
    const sz = constrain(Math.sqrt(1500 / f.cells), 0.15, 1.6);
    f.p3 = {
      x: f.hx, z: f.hy, y: plateH(r) + 0.01,
      vx: Math.cos(out) * random(0.004, 0.012) * sz,
      vz: Math.sin(out) * random(0.004, 0.012) * sz,
      vy: random(0.012, 0.03) * (0.6 + 0.4 * sz),
      yaw: 0, pitch: 0, roll: 0,
      wy: random(-0.06, 0.06) * sz + (challenge ? random(-0.12, 0.12) : 0),
      wp: random(-0.1, 0.1) * sz, wr: random(-0.1, 0.1) * sz,
    };
    f.placed = false;
    f.tw = null;
  }
  state = "caindo3d";
  fall3D = { t0: millis(), settle: -1 };
  lastFragCount = frags.length;
  usedAuto = false;
  sndShatter();
}

function updateFall3D() {
  if (!fall3D) return;
  const now = millis();
  const minX = leftBound(), maxX = (width - cx) / R - 0.05;
  const minZ = -cy / R + 0.05, maxZ = (height - cy) / R - 0.05;
  let moving = 0;
  for (const f of frags) {
    const p = f.p3;
    p.vy -= 0.0016;
    p.x += p.vx; p.y += p.vy; p.z += p.vz;
    p.yaw += p.wy; p.pitch += p.wp; p.roll += p.wr;
    if (p.y <= FLOOR3D) {
      p.y = FLOOR3D;
      if (Math.abs(p.vy) > 0.004) p.vy = -p.vy * 0.35;
      else p.vy = 0;
      p.vx *= 0.8; p.vz *= 0.8; p.wy *= 0.8;
      p.wp *= 0.6; p.wr *= 0.6; p.pitch *= 0.7; p.roll *= 0.7;
    }
    if (p.x < minX || p.x > maxX) { p.vx *= -0.5; p.x = constrain(p.x, minX, maxX); }
    if (p.z < minZ || p.z > maxZ) { p.vz *= -0.5; p.z = constrain(p.z, minZ, maxZ); }
    if (p.y > FLOOR3D + 0.001 || Math.abs(p.vx) + Math.abs(p.vz) > 0.0008) moving++;
  }
  if (fall3D.settle < 0 && (moving === 0 || now - fall3D.t0 > 3200)) {
    fall3D.settle = now;
    fall3D.spin0 = spin;
    fall3D.tilt0 = tilt;
    fall3D.spinT = Math.round(spin / TWO_PI) * TWO_PI;
  }
  if (fall3D.settle >= 0) {
    // a câmera desce até a vista de cima, igual à mesa 2D
    const t = Math.min(1, (now - fall3D.settle) / 900);
    const e = easeInOut(t);
    spin = lerp(fall3D.spin0, fall3D.spinT, e);
    tilt = lerp(fall3D.tilt0, HALF_PI, e);
    for (const f of frags) {
      f.p3.pitch *= 0.8;
      f.p3.roll *= 0.8;
      f.p3.y = lerp(f.p3.y, FLOOR3D, 0.2);
    }
    if (t >= 1) finishFall3D();
  }
}

function finishFall3D() {
  const minX = leftBound(), maxX = (width - cx) / R - 0.05;
  const minY = -cy / R + 0.05, maxY = (height - cy) / R - 0.05;
  for (const f of frags) {
    f.x = constrain(f.p3.x, minX, maxX);
    f.y = constrain(f.p3.z, minY, maxY);
    f.a = -f.p3.yaw;
    f.vx = f.vy = f.va = 0;
    f.tw = null;
  }
  state = "estilhacado";
  view3D = false;
  fall3D = null;
  tilt = 1.0;
  challengeStart = millis();
  nextAuto = millis() + 3000;
  showToast(frags.length + " cacos — arraste de volta ou aperte R");
}

function drawFall3D(g, S) {
  if (!atlasG) return;
  const gl = g.drawingContext;
  g.textureMode(NORMAL);
  const order = frags.slice().sort((a, b) => a.p3.y - b.p3.y);
  if (gl && gl.depthMask) gl.depthMask(false);
  for (const f of order) {
    const p = f.p3;
    g.push();
    g.translate(p.x * S, -p.y * S, p.z * S);
    g.rotateY(p.yaw);
    g.rotateX(p.pitch);
    g.rotateZ(p.roll);
    g.texture(atlasG);
    const x0 = (f.ox / R) * S, z0 = (f.oy / R) * S;
    const x1 = ((f.ox + f.w) / R) * S, z1 = ((f.oy + f.h) / R) * S;
    const [u0, v0, u1, v1] = f.uv;
    g.beginShape(TRIANGLE_STRIP);
    g.normal(0, -1, 0);
    g.vertex(x0, 0, z0, u0, v0);
    g.vertex(x1, 0, z0, u1, v0);
    g.vertex(x0, 0, z1, u0, v1);
    g.vertex(x1, 0, z1, u1, v1);
    g.endShape();
    g.pop();
  }
  if (gl && gl.depthMask) gl.depthMask(true);
}

// todas as imagens dos cacos numa única textura (atlas)
function buildAtlas() {
  const A = 2048;
  if (!atlasG) {
    atlasG = createGraphics(A, A);
    atlasG.pixelDensity(1);
  }
  const ctx = atlasG.drawingContext;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const CA = ctx.canvas.width;
  let sum = 0;
  for (const f of frags) sum += f.cv.width * f.cv.height;
  let k = Math.min(1, Math.sqrt((0.75 * CA * CA) / sum));
  for (let tries = 0; tries < 10; tries++) {
    const order = frags.slice().sort((a, b) => b.cv.height - a.cv.height);
    let x = 0, y = 0, rowH = 0, ok = true;
    const pos = [];
    for (const f of order) {
      const w = Math.ceil(f.cv.width * k) + 2, h = Math.ceil(f.cv.height * k) + 2;
      if (x + w > CA) { x = 0; y += rowH; rowH = 0; }
      if (y + h > CA) { ok = false; break; }
      pos.push([f, x, y, w - 2, h - 2]);
      x += w;
      rowH = Math.max(rowH, h);
    }
    if (ok) {
      for (const [f, ax, ay, w, h] of pos) {
        ctx.drawImage(f.cv, ax, ay, w, h);
        f.uv = [ax / CA, ay / CA, (ax + w) / CA, (ay + h) / CA];
      }
      return;
    }
    k *= 0.85;
  }
}

// ---------------------------------------------------------------------
// Abertura: o prato já restaurado gira em 3D com o título e depois pousa
// na mesa (a câmera desce até a vista de cima)
// ---------------------------------------------------------------------
let introActive = false, introStart = 0;
const INTRO_MS = 6500;

function startIntro() {
  instantRepairPlate();
  introActive = true;
  introStart = millis();
  view3D = true;
  tilt = 0.55;
  spin = -1.4;
  texDirty = true;
}

// quebra e restaura o prato instantaneamente (para a abertura)
function instantRepairPlate() {
  for (let i = 0; i < 4; i++) randomImpact();
  ripples = [];
  let guard = 0;
  while (branches.some((b) => b.alive) && guard++ < 5000) {
    const n = branches.length;
    for (let i = 0; i < n; i++) if (branches[i].alive) stepBranch(branches[i]);
  }
  for (const b of branches) {
    b.goldStart = 0;
    for (let i = b.goldI; i < b.segIdx.length; i++) {
      const si = b.segIdx[i];
      segs[si].gold = true;
      goldList.push(si);
      drawGoldSeg(segs[si]);
    }
    b.goldI = b.segIdx.length;
  }
  repaired = true;
  commitWords(random(POEMS));
  D.saved = true;
}

function updateIntro(now) {
  if (!introActive) return;
  const t = constrain((now - introStart) / INTRO_MS, 0, 1);
  tilt = lerp(0.55, HALF_PI, easeInOut(constrain((t - 0.45) / 0.55, 0, 1)));
  spin = -1.4 * (1 - easeInOut(t));
  if (t >= 1) endIntro();
}

function endIntro() {
  introActive = false;
  view3D = false;
  tilt = 1.0;
  spin = 0;
  resetAt = -1;
  nextAuto = millis() + 2500;
}

function drawIntroTitle() {
  const t = constrain((millis() - introStart) / INTRO_MS, 0, 1);
  const a = 255 * Math.min(1, t * 4, (1 - t) * 3);
  const fs = constrain(Math.min(width, height) * 0.05, 22, 52);
  noStroke();
  textFont("Georgia");
  textAlign(CENTER, TOP);
  fill(255, 214, 120, a);
  textSize(fs * 1.3);
  text("金継ぎ", width / 2, fs * 0.6);
  fill(255, 255, 255, a);
  textSize(fs);
  text("Kintsugi Generativo", width / 2, fs * 2.3);
  textStyle(ITALIC);
  fill(255, 236, 190, a * 0.9);
  textSize(fs * 0.55);
  text("o que quebra, brilha", width / 2, fs * 3.6);
  textStyle(NORMAL);
  textAlign(CENTER, BOTTOM);
  textSize(fs * 0.38);
  fill(255, 255, 255, a * 0.75);
  text("clique ou aperte qualquer tecla para começar", width / 2, height - fs * 0.6);
}

// limite esquerdo da mesa para os cacos (a coluna de menu funciona como parede)
function leftBound() {
  return ((showHelp ? buttonsWidth() : 0) - cx) / R + 0.12;
}
