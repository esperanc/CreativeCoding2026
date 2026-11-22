// =====================================================================
// Kintsugi Generativo — Projeto final (parte 2)
// Programação Criativa 2026
//
// Um prato de cerâmica é gerado proceduralmente. Cada clique é um
// impacto: fissuras nascem do ponto de impacto, se ramificam e param
// quando encontram a borda ou outra fissura (o padrão de rachaduras
// emerge dessas regras locais).
//
// NOVO NA PARTE 2:
//  - Q estilhaça o prato: as regiões fechadas pelas fissuras viram
//    cacos de verdade (flood fill na grade), que se espalham pela mesa.
//  - Arraste os cacos de volta ao lugar (a roda do mouse gira o caco);
//    perto do lugar certo eles se encaixam sozinhos.
//  - R remonta tudo automaticamente. Com o prato inteiro de novo,
//    o ouro do kintsugi escorre pelas emendas.
//  - Som sintetizado com Web Audio (estalo, estilhaço, encaixe, sinos).
//
// Teclas: Q estilhaçar | R restaurar com ouro | N novo prato
//         ESPAÇO impacto aleatório | A automático | M som | S salvar PNG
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
let autoMode = true;
let nextAuto = 1200;
let resetAt = -1;
let ripples = [];
let glints = [];

// =====================================================================
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(Math.min(2, displayDensity()));
  newPlate();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildLayers();
}

// ---------------------------------------------------------------------
// Novo prato: escolhe esmalte e decoração, zera as fissuras
// ---------------------------------------------------------------------
function newPlate() {
  const seed = Math.floor(Math.random() * 1e9);
  randomSeed(seed);
  noiseSeed(seed);

  const pal = random(PALETTES);
  const speckles = [];
  for (let i = 0; i < 380; i++) {
    const a = random(TWO_PI), r = Math.sqrt(random()) * 0.97;
    speckles.push({ x: r * Math.cos(a), y: r * Math.sin(a), s: random(0.002, 0.007), dark: random() < 0.7 });
  }
  D = {
    seed,
    pal,
    motif: Math.floor(random(3)),
    petals: Math.floor(random(5, 13)),
    layers: Math.floor(random(2, 4)),
    dots: Math.floor(random(20, 48)),
    rot: random(TWO_PI),
    waves: Math.floor(random(6, 14)),
    speckles,
  };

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
  cx = width / 2;
  cy = height * 0.46;   // um pouco acima do centro: espaço para o painel de instruções
  R = Math.min(width * 0.4, height * 0.37);
}

// coordenadas normalizadas -> pixels
function px(x) { return cx + x * R; }
function py(y) { return cy + y * R; }

// ---------------------------------------------------------------------
// Camadas: prato (estático), fissuras e ouro (desenhados incrementalmente)
// ---------------------------------------------------------------------
function buildLayers() {
  computeLayout();
  for (const g of [tableG, plateG, crackG, goldG]) if (g) g.remove();
  tableG = createGraphics(width, height);
  plateG = createGraphics(width, height);
  crackG = createGraphics(width, height);
  goldG = createGraphics(width, height);
  crackG.strokeCap(ROUND);
  goldG.strokeCap(ROUND);

  drawTable(tableG);
  drawPlate(plateG);

  // redesenha tudo que já existia (ex.: depois de redimensionar a janela)
  for (const s of segs) {
    drawCrackSeg(s);
    if (s.gold) drawGoldSeg(s);
  }
  // os cacos guardam uma "foto" recortada das camadas: refaz no novo tamanho
  if (frags.length) buildFragmentImages();
}

function drawTable(g) {
  const t = hexRGB(D.pal.table);
  g.background(t[0], t[1], t[2]);
  // vinheta + grão de linho
  const ctx = g.drawingContext;
  const grad = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, Math.max(width, height) * 0.75);
  grad.addColorStop(0, "rgba(255,255,255,0.05)");
  grad.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  g.noStroke();
  for (let i = 0; i < (width * height) / 900; i++) {
    g.fill(255, 255, 255, random(2, 7));
    g.rect(random(width), random(height), random(1, 3), 1);
  }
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
function impact(nx, ny) {
  if (state !== "inteiro") return;
  impacts++;
  repaired = false;
  resetAt = -1;
  lastImpact = { x: nx, y: ny };
  ripples.push({ x: nx, y: ny, t0: millis() });
  const n = Math.floor(random(4, 8));
  const base = random(TWO_PI);
  const force = random(0.7, 1.3);
  sndCrack(force);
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
  image(tableG, 0, 0, width, height);
  if (state === "inteiro") {
    image(plateG, 0, 0, width, height);
    image(crackG, 0, 0, width, height);
    image(goldG, 0, 0, width, height);
    drawGlints();
  } else {
    updateFragments(now);
    drawFragments();
  }

  drawRipples(now);
  drawHud(alive, pending);
  drawToast(now);

  // 4) modo automático: quebra -> estilhaça -> remonta -> ouro -> novo prato
  if (autoMode && now > nextAuto && !dragFrag) {
    if (state === "inteiro" && alive === 0 && pending === 0) {
      if (repaired) {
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
}

function randomImpact() {
  const a = random(TWO_PI), r = Math.sqrt(random()) * 0.8;
  impact(r * Math.cos(a), r * Math.sin(a));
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
  const layers = [plateG, crackG, goldG].map((g) => g.drawingContext.canvas);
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
    f.placed = false;
  }
  state = "estilhacado";
  ripples.push({ x: lastImpact.x, y: lastImpact.y, t0: millis() });
  sndShatter();
  showToast(frags.length + " cacos — arraste de volta ou aperte R");
  return true;
}

// R com o prato estilhaçado: cada caco volta para casa, um de cada vez
function reassembleAll() {
  const now = millis();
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
  const minX = -cx / R + 0.05, maxX = (width - cx) / R - 0.05;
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
    showToast("remontado! agora o ouro…");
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

  drawHelp(alive, pending);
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

  // próximo passo sugerido
  let hint = "CLIQUE";
  if (state === "estilhacado") hint = "ARRASTE";
  else if (!repaired && impacts >= 2 && alive === 0 && pending === 0) hint = "Q";

  const main = state === "inteiro"
    ? [["CLIQUE", "no prato para trincar"], ["Q", "estilhaçar em cacos"], ["R", "restaurar com ouro"]]
    : [["ARRASTE", "cada caco de volta ao lugar"], ["RODA", "do mouse gira o caco"], ["R", "remontar tudo sozinho"]];
  const extra = [["N", "novo prato"], ["ESPAÇO", "impacto"], ["A", "auto " + (autoMode ? "ligado" : "desligado")],
    ["M", "som " + (muted ? "mudo" : "ligado")], ["S", "salvar"], ["H", "esconder"]];

  // mede o painel
  const rowH = fs * 1.9;
  const sfs = fs * 0.72;
  const extraLines = splitRow(extra, sfs, Math.min(width * 0.9, fs * 19));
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
  nextAuto = millis() + 10000; // o usuário assumiu: o automático espera
}

function mousePressed() {
  userActed();
  if (state === "estilhacado") {
    // pega o caco solto mais de cima que está sob o mouse
    const loose = frags.filter((f) => !f.placed && !f.tw);
    for (let i = loose.length - 1; i >= 0; i--) {
      const f = loose[i];
      if (hitFragment(f, mouseX, mouseY)) {
        dragFrag = f;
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
  if (!dragFrag) return;
  nextAuto = millis() + 10000;
  dragFrag.x = (mouseX - cx) / R + dragOffX;
  dragFrag.y = (mouseY - cy) / R + dragOffY;
}

function mouseReleased() {
  if (!dragFrag) return;
  const f = dragFrag;
  dragFrag = null;
  // perto de casa? encaixa (o ângulo é corrigido na animação)
  if (Math.hypot(f.x - f.hx, f.y - f.hy) < 0.1) startTween(f, millis(), 220);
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
    return false;
  }
}

function keyPressed() {
  userActed();
  if (key === "n" || key === "N") newPlate();
  else if (key === "s" || key === "S") saveCanvas("kintsugi-" + D.seed, "png");
  else if (key === "a" || key === "A") autoMode = !autoMode;
  else if (key === "m" || key === "M") muted = !muted;
  else if (key === "h" || key === "H") showHelp = !showHelp;
  else if (key === "q" || key === "Q") shatter(true);
  else if (key === "r" || key === "R") {
    if (state === "estilhacado") reassembleAll();
    else if (branches.some((b) => !b.alive && b.goldStart === Infinity)) startGold();
    else showToast("nada para restaurar — quebre o prato primeiro");
  } else if (key === " ") {
    if (state === "inteiro") randomImpact();
    return false;
  }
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
  const t = AC.currentTime;
  noiseHit(t, 0.18, 2600, 0.8, 0.9 * force, "bandpass");
  noiseHit(t, 0.06, 180, 1, 0.6 * force, "lowpass");
  for (let i = 0; i < 4; i++) ping(t + Math.random() * 0.12, 2500 + Math.random() * 3500, 0.05, 0.25);
}

function sndShatter() {
  if (!canPlay()) return;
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
