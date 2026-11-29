/* ============================================================================
 *  ECOSSISTEMA ENTRÓPICO EM MATRIZ 3D
 *  WebGL2 · Transform Feedback · p5.js (ciclo de vida, deltaTime, ruído na CPU)
 * ----------------------------------------------------------------------------
 *  Controles: arrastar = orbitar · scroll/pinça = zoom · C = câmera automática
 *             P = pausar ciclo · 1–4 = pular para fase · H = esconder HUD
 *  URL: ?n=600000 sobrescreve NUM_PARTICULAS.
 * ==========================================================================*/
'use strict';

/* ════════════════════════════════════════════════════════════════════════════
 * 1. PARÂMETROS GLOBAIS EDITÁVEIS
 * ════════════════════════════════════════════════════════════════════════════*/
const URL_PARAMS = new URLSearchParams(location.search);
const IS_MOBILE  = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);

/** Número total de partículas (800k–1.2M no desktop; reduzido no celular). */
const NUM_PARTICULAS = parseInt(URL_PARAMS.get('n'), 10) || (IS_MOBILE ? 350000 : 1000000);

/** Lado (X/Z) do bloco cúbico central, em unidades de mundo. */
const TERRAIN_SIZE = 40;
/** Altura do espelho d'água. Tudo abaixo vira leito do lago. */
const WATER_LEVEL = -0.6;
/** Densidade mínima/máxima dos sistemas de nuvens (rarefeitas ↔ encorpadas). */
const CLOUD_DENSITY_MIN = 0.12;
const CLOUD_DENSITY_MAX = 0.92;
/** Distância de afastamento dos 4 subblocos ao longo de ±X / ±Z (Fase 2). */
const MATRIX_SPLIT_DISTANCE = 16;
/** Multiplicador da velocidade das transições de câmera (1 = padrão). */
const CAMERA_TRANSITION_SPEED = 1.0;
/** Faixa (em unidades) que fica nítida em torno do plano focal em closes. */
const DOF_FOCUS_RANGE = 5.0;
/** Duração (s) das 4 fases: [Convergência, Separação, Recombinação, Entropia]. */
const PHASE_DURATIONS = [16, 9, 9, 26];

/* --- Parâmetros secundários (ajuste fino) --------------------------------- */
const SEED                = 20261127;  // semente da geração procedural
const SOIL_BOTTOM         = -7;        // base do bloco de solo (estratos visíveis)
const BLOCK_TOP           = 20;        // topo do volume delimitador (nuvens)
const CLOUD_SYSTEMS       = 8;         // nº de sistemas de nuvens
const MATRIX_GRID_CELL    = 0.3;       // tamanho da célula da grade 3D nos subblocos
const MATRIX_DENSITY_DROP = 0.4;       // fração ocultada nos subblocos afastados
const ENTROPY_HOLD        = 0.5;       // fração da Fase 4 usada como contemplação
const CURL_SCALE          = 0.055;     // frequência espacial do campo de fluxo
const CURL_STRENGTH       = 7.0;       // intensidade do campo de fluxo
const ENTROPY_BOUND_R     = 62;        // raio da "bolha" que contém a dispersão
const DOF_MAX_SCALE       = 1.8;       // aumento máximo do gl_PointSize por desfoque
const FOV_Y               = 50 * Math.PI / 180;
const PIXEL_RATIO_MAX     = IS_MOBILE ? 1.5 : 2.0;
const GEN_BUDGET_MS       = 14;        // orçamento de CPU por quadro na geração
const USER_IDLE_RESUME    = 6;         // s sem interação até a câmera auto voltar
const SUN_DIR             = normalize3([0.45, 0.62, 0.35]);
const SUN_COLOR           = [1.0, 0.95, 0.84];
const SKY_COLOR           = [0.34, 0.56, 0.86];
const HORIZON_COLOR       = [0.76, 0.84, 0.93];
const GROUND_COLOR        = [0.36, 0.40, 0.44];
const FOG_DENSITY         = 0.0055;

/* --- Materiais (ordem no buffer: opacos → translúcidos) ------------------- */
const MAT = { TERRAIN: 0, WATER: 1, TRUNK: 2, LEAF: 3, GRASS: 4, BUSH: 5,
              FLOWER: 6, BIRD: 7, CLOUD: 8, DUST: 9 };
/** Atraso-base de cada material na Fase 1 (montagem aditiva por camadas). */
const LAYER_DELAY = [0.00, 0.10, 0.30, 0.42, 0.52, 0.52, 0.60, 0.68, 0.76, 0.82];

const HALF = TERRAIN_SIZE / 2;
const N    = Math.max(20000, NUM_PARTICULAS | 0);

/* ════════════════════════════════════════════════════════════════════════════
 * 2. UTILITÁRIOS (PRNG, matemática, ruído)
 * ════════════════════════════════════════════════════════════════════════════*/
let _seed = SEED >>> 0;
function rng() {
  _seed = (_seed + 0x6D2B79F5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function hash1(n) { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mix(a, b, t) { return a + (b - a) * t; }
function mixC(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
function sstep(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
function easeInOutCubic(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function normalize3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function scale3(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function randUnit() {
  const z = rng() * 2 - 1, a = rng() * Math.PI * 2, r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), z, r * Math.sin(a)];
}
function pickCDF(cdf) {
  const r = rng() * cdf[cdf.length - 1];
  let lo = 0, hi = cdf.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < r) lo = m + 1; else hi = m; }
  return lo;
}
function buildCDF(weights) { const c = new Float64Array(weights.length); let s = 0; weights.forEach((w, i) => { s += w; c[i] = s; }); return c; }

const NOFF = 1000;
function fbm2(x, z, oct) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) { s += a * noise(x * f + NOFF + o * 31.7, z * f + NOFF + o * 17.3); n += a; a *= 0.5; f *= 2.02; }
  return s / n;
}
function fbm3(x, y, z, oct) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) { s += a * noise(x * f + NOFF + o * 31.7, y * f + NOFF + o * 11.1, z * f + NOFF + o * 17.3); n += a; a *= 0.5; f *= 2.02; }
  return s / n;
}

/* ════════════════════════════════════════════════════════════════════════════
 * 3. TERRENO — campo de alturas (Perlin fBm 2D) + bacia do lago + platô da árvore
 * ════════════════════════════════════════════════════════════════════════════*/
const LAKE_C = { x: 6.0, z: -4.0 };
const LAKE_R = 7.5;
const TREE_P = { x: -5.5, z: 4.5 };
const GRID_N = 256;
let hGrid, hBlur, waterCells = [];

function rawHeight(x, z) {
  const n = fbm2(x * 0.045, z * 0.045, 5);
  let h = (n - 0.5) * 6.0 + 0.6;
  h += 0.6 * Math.sin(x * 0.12) * Math.cos(z * 0.1);
  const dl = Math.hypot(x - LAKE_C.x, (z - LAKE_C.z) * 1.25);
  const hLake = WATER_LEVEL - 2.4 * Math.exp(-(dl * dl) / (LAKE_R * LAKE_R * 0.5)) + 0.25;
  const wl = Math.min(1, 1.6 * Math.exp(-(dl * dl) / (LAKE_R * LAKE_R)));
  h = mix(h, Math.min(h, hLake), wl);
  const dt = Math.hypot(x - TREE_P.x, z - TREE_P.z);
  const wt = Math.exp(-(dt * dt) / 12);
  h = mix(h, Math.max(h, WATER_LEVEL + 1.1), wt) + 0.6 * wt;
  return h;
}

function buildHeightGrid() {
  const S = GRID_N + 1;
  hGrid = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = -HALF + (i / GRID_N) * TERRAIN_SIZE, z = -HALF + (j / GRID_N) * TERRAIN_SIZE;
    hGrid[j * S + i] = rawHeight(x, z);
  }
  const R = 12, tmp = new Float32Array(S * S);
  hBlur = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let s = 0, c = 0; for (let k = -R; k <= R; k++) { const ii = clamp(i + k, 0, GRID_N); s += hGrid[j * S + ii]; c++; } tmp[j * S + i] = s / c;
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let s = 0, c = 0; for (let k = -R; k <= R; k++) { const jj = clamp(j + k, 0, GRID_N); s += tmp[jj * S + i]; c++; } hBlur[j * S + i] = s / c;
  }
  waterCells = [];
  for (let j = 0; j < GRID_N; j++) for (let i = 0; i < GRID_N; i++)
    if (hGrid[j * S + i] < WATER_LEVEL - 0.02) waterCells.push(j * GRID_N + i);
}
function sampleGrid(g, x, z) {
  const S = GRID_N + 1;
  const fx = clamp((x + HALF) / TERRAIN_SIZE * GRID_N, 0, GRID_N - 1e-4);
  const fz = clamp((z + HALF) / TERRAIN_SIZE * GRID_N, 0, GRID_N - 1e-4);
  const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j;
  const a = g[j * S + i], b = g[j * S + i + 1], c = g[(j + 1) * S + i], d = g[(j + 1) * S + i + 1];
  return mix(mix(a, b, tx), mix(c, d, tx), tz);
}
function heightAt(x, z) { return sampleGrid(hGrid, x, z); }
function normalAt(x, z) {
  const e = 0.15;
  const hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e);
  return normalize3([-hx, 2 * e, -hz]);
}

/* ════════════════════════════════════════════════════════════════════════════
 * 4. ESTRUTURAS PRÉ-CALCULADAS (árvore, tufos, arbustos, flores, pássaro, nuvens)
 * ════════════════════════════════════════════════════════════════════════════*/
const TREE = { base: null, segs: [], segCDF: null, clusters: [], clCDF: null, cc: null, cr: 1 };
let TUFTS = [], BUSH_LOBES = [], BUSH_CDF = null, FLOWERS = [], CLOUDS = [], CLOUD_CDF = null;
const BIRD = { center: null, yaw: 0.6, scale: 0.62 };

function addSeg(a, b, r0, r1) {
  const d = sub3(b, a), len = Math.hypot(d[0], d[1], d[2]) || 1e-3, u = scale3(d, 1 / len);
  const helper = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const p = normalize3(cross3(u, helper)), q = cross3(u, p);
  TREE.segs.push({ a, u, p, q, len, r0, r1 });
}

function buildTree() {
  const by = heightAt(TREE_P.x, TREE_P.z) - 0.15;
  const base = [TREE_P.x, by, TREE_P.z]; TREE.base = base;
  const H = 7.2;
  const trunkPt = (t) => [base[0] + Math.sin(t * 2.3) * 0.35 * t, base[1] + t * H, base[2] + Math.sin(t * 1.7 + 1) * 0.3 * t];
  const steps = 8; let prev = trunkPt(0);
  for (let s = 1; s <= steps; s++) {
    const p = trunkPt(s / steps);
    let r0 = mix(0.55, 0.18, (s - 1) / steps), r1 = mix(0.55, 0.18, s / steps);
    if (s === 1) r0 *= 1.4;
    addSeg(prev, p, r0, r1); prev = p;
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + rng() * 0.5, L = 1.3 + rng() * 0.6;
    const end = [base[0] + Math.cos(a) * L, 0, base[2] + Math.sin(a) * L];
    end[1] = heightAt(end[0], end[2]) - 0.12;
    addSeg([base[0], base[1] + 0.3, base[2]], end, 0.24, 0.05);
  }
  const nMain = 7;
  for (let i = 0; i < nMain; i++) {
    const f = i / nMain;
    const origin = trunkPt(0.42 + 0.5 * f + rng() * 0.04);
    const az = i * 2.39996 + rng() * 0.5, el = mix(0.35, 1.05, f) + rng() * 0.15;
    const len = mix(3.6, 2.0, f) * (0.85 + rng() * 0.3);
    const dir = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
    const mid = add3(origin, scale3(dir, len * 0.5));
    const end = add3(mid, scale3(normalize3(add3(dir, [0, 0.35, 0])), len * 0.5));
    const rb = mix(0.2, 0.11, f);
    addSeg(origin, mid, rb, rb * 0.7); addSeg(mid, end, rb * 0.7, rb * 0.35);
    for (let k = 0; k < 3; k++) {
      const tt = 0.45 + k * 0.22;
      const sp = add3(origin, scale3(sub3(end, origin), tt));
      const sdir = normalize3(add3(add3(dir, scale3(randUnit(), 0.9)), [0, 0.4, 0]));
      const se = add3(sp, scale3(sdir, len * 0.45 * (0.8 + rng() * 0.4)));
      addSeg(sp, se, rb * 0.45, rb * 0.15);
      TREE.clusters.push({ c: add3(se, [0, 0.25, 0]), R: 1.0 + rng() * 0.7 });
    }
    TREE.clusters.push({ c: add3(end, [0, 0.3, 0]), R: 1.4 + rng() * 0.8 });
  }
  TREE.clusters.push({ c: add3(trunkPt(1), [0, 0.6, 0]), R: 1.9 });
  TREE.segCDF = buildCDF(TREE.segs.map(s => s.len * (s.r0 + s.r1)));
  TREE.clCDF = buildCDF(TREE.clusters.map(c => c.R * c.R * c.R));
  let cc = [0, 0, 0]; TREE.clusters.forEach(c => { cc = add3(cc, c.c); }); cc = scale3(cc, 1 / TREE.clusters.length);
  let cr = 0; TREE.clusters.forEach(c => { cr = Math.max(cr, Math.hypot(...sub3(c.c, cc)) + c.R * 0.6); });
  TREE.cc = cc; TREE.cr = cr;
}

function landSample(minHw, tries = 60) {
  for (let t = 0; t < tries; t++) {
    const x = (rng() * 2 - 1) * (HALF - 0.5), z = (rng() * 2 - 1) * (HALF - 0.5), h = heightAt(x, z);
    if (h - WATER_LEVEL >= minHw) return { x, z, h, hw: h - WATER_LEVEL };
  }
  return { x: TREE_P.x + 2, z: TREE_P.z + 2, h: heightAt(TREE_P.x + 2, TREE_P.z + 2), hw: 1 };
}

function buildTufts(count) {
  const nT = Math.max(200, Math.floor(count / 45));
  for (let i = 0; i < nT; i++) {
    let s = null;
    for (let t = 0; t < 40; t++) {
      const c = landSample(0.03);
      const w = c.hw < 1.0 ? 1.0 : 0.3;
      if (Math.hypot(c.x - TREE_P.x, c.z - TREE_P.z) < 0.9) continue;
      if (rng() < w) { s = c; break; }
    }
    if (!s) s = landSample(0.03);
    TUFTS.push({ x: s.x, z: s.z, h: s.h, reed: s.hw < 0.5 && rng() < 0.55 });
  }
}

function buildBushes(count) {
  const nB = clamp(Math.floor(count / 3000), 10, 40);
  const w = [];
  for (let i = 0; i < nB; i++) {
    let c; for (let t = 0; t < 30; t++) { c = landSample(0.15); if (Math.hypot(c.x - TREE_P.x, c.z - TREE_P.z) > 2.5) break; }
    const sc = 0.7 + rng() * 0.6, lobes = 3 + Math.floor(rng() * 3), berry = rng() < 0.35;
    for (let k = 0; k < lobes; k++) {
      const a = rng() * Math.PI * 2, o = rng() * 0.5 * sc, R = (0.35 + rng() * 0.45) * sc;
      const lx = c.x + Math.cos(a) * o, lz = c.z + Math.sin(a) * o, gh = heightAt(lx, lz);
      BUSH_LOBES.push({ c: [lx, gh + R * 0.6, lz], R, g: gh, berry });
      w.push(R * R * R);
    }
  }
  BUSH_CDF = buildCDF(w);
}

const FLOWER_PALETTES = [
  [0.95, 0.20, 0.60], [1.00, 0.85, 0.10], [1.00, 0.50, 0.10], [0.62, 0.30, 0.95],
  [0.97, 0.97, 0.92], [0.92, 0.12, 0.15], [0.35, 0.60, 1.00], [1.00, 0.40, 0.70]];
function buildFlowers(count) {
  const nF = clamp(Math.floor(count / 400), 12, 60);
  for (let i = 0; i < nF; i++) {
    const kind = i % 4; let c = null;
    for (let t = 0; t < 60 && !c; t++) {
      const s = landSample(0.05);
      if (kind <= 1 && s.hw > 1.0) continue;
      const dT = Math.hypot(s.x - TREE_P.x, s.z - TREE_P.z);
      if (kind === 2 && (dT < 1.5 || dT > 4.5)) continue;
      if (dT < 1.0) continue;
      c = s;
    }
    if (!c) c = landSample(0.05);
    FLOWERS.push({ x: c.x, z: c.z, kind, nf: 8 + Math.floor(rng() * 11), spread: 0.5 + rng() * 0.5,
      col: FLOWER_PALETTES[Math.floor(rng() * FLOWER_PALETTES.length)], darkEye: rng() < 0.4 });
  }
}

function buildClouds() {
  const w = [];
  for (let i = 0; i < CLOUD_SYSTEMS; i++) {
    const dense = i % 2 === 0;
    const d = dense ? mix(0.55, 1, rng()) : mix(0, 0.35, rng());
    const dens = mix(CLOUD_DENSITY_MIN, CLOUD_DENSITY_MAX, d);
    const ext = dense ? [4 + rng() * 2.5, 1.6 + rng() * 0.9, 3 + rng() * 2] : [6 + rng() * 3, 0.7 + rng() * 0.6, 4 + rng() * 3];
    const c = [(rng() * 2 - 1) * (HALF - ext[0]), dense ? 12.5 + rng() * 1.5 : 15 + rng() * 2.5, (rng() * 2 - 1) * (HALF - ext[2])];
    CLOUDS.push({ c, ext, dense, dens, freq: dense ? 0.28 : 0.42 });
    w.push(ext[0] * ext[1] * ext[2] * (0.25 + dens));
  }
  CLOUD_CDF = buildCDF(w);
}

/* ════════════════════════════════════════════════════════════════════════════
 * 5. GERADORES POR PARTÍCULA (preenchem o objeto P)
 * ════════════════════════════════════════════════════════════════════════════*/
const P = { x: 0, y: 0, z: 0, r: 1, g: 1, b: 1, a: 1, nx: 0, ny: 1, nz: 0, size: 0.08, ao: 1 };
function setC(c, v = 1) { P.r = c[0] * v; P.g = c[1] * v; P.b = c[2] * v; }
function setN(n) { P.nx = n[0]; P.ny = n[1]; P.nz = n[2]; }
function vary() { return 0.94 + rng() * 0.12; }

const C_GRASS_A = [0.30, 0.50, 0.17], C_GRASS_B = [0.45, 0.60, 0.22], C_DRY = [0.62, 0.58, 0.32];
const C_DIRT = [0.42, 0.32, 0.20], C_ROCK = [0.46, 0.44, 0.41], C_SAND = [0.74, 0.67, 0.48], C_MUD = [0.26, 0.21, 0.15];

function terrainAO(x, z, h) {
  let ao = clamp(0.8 + (h - sampleGrid(hBlur, x, z)) * 0.45, 0.4, 1.0);
  const dC = Math.hypot(x - TREE.cc[0], z - TREE.cc[2]);
  ao *= 1 - 0.4 * Math.exp(-(dC * dC) / (TREE.cr * TREE.cr));
  const dT = Math.hypot(x - TREE_P.x, z - TREE_P.z);
  ao *= 1 - 0.3 * Math.exp(-(dT * dT) / 1.2);
  return ao;
}

function genTerrain() {
  if (rng() < 0.74) {
    const x = (rng() * 2 - 1) * HALF, z = (rng() * 2 - 1) * HALF, h = heightAt(x, z);
    const micro = (noise(x * 2.7 + NOFF, z * 2.7 + NOFF) - 0.5) * 0.22 + (rng() - 0.5) * 0.04;
    P.x = x; P.y = h + micro; P.z = z;
    const n = normalAt(x, z); setN(n);
    const slope = 1 - n[1], hw = h - WATER_LEVEL;
    const n1 = noise(x * 0.35 + NOFF, z * 0.35 + NOFF), n2 = noise(x * 0.12 + 300, z * 0.12 + 300);
    const hf = noise(x * 6 + NOFF, z * 6 + NOFF);
    let c = mixC(C_GRASS_A, C_GRASS_B, n1);
    c = mixC(c, C_DRY, sstep(0.55, 0.8, n2) * 0.7);
    c = mixC(c, C_DIRT, sstep(0.25, 0.5, slope + (hf - 0.5) * 0.2));
    c = mixC(c, C_ROCK, sstep(0.5, 0.75, slope));
    if (hw < 0.35) c = mixC(c, C_SAND, sstep(0.35, 0.05, hw));
    if (hw < 0) c = mixC(C_SAND, C_MUD, sstep(0, -0.6, hw));
    setC(c, (0.82 + hf * 0.3) * vary());
    P.ao = terrainAO(x, z, h); P.size = 0.088; P.a = 1;
  } else {
    const W = [1, 1, 1, 1, 0.55, 0.55, 0.55, 0.55], f = pickCDF(buildCDF.cache || (buildCDF.cache = buildCDF(W)));
    const u = (rng() * 2 - 1) * HALF, E = 0.015;
    let x, z, n;
    switch (f) {
      case 0: x = HALF; z = u; n = [1, 0, 0]; break;
      case 1: x = -HALF; z = u; n = [-1, 0, 0]; break;
      case 2: x = u; z = HALF; n = [0, 0, 1]; break;
      case 3: x = u; z = -HALF; n = [0, 0, -1]; break;
      case 4: x = E; z = u; n = [-1, 0, 0]; break;
      case 5: x = -E; z = u; n = [1, 0, 0]; break;
      case 6: x = u; z = E; n = [0, 0, -1]; break;
      default: x = u; z = -E; n = [0, 0, 1];
    }
    const h = heightAt(x, z), y = SOIL_BOTTOM + rng() * (h - SOIL_BOTTOM), d = h - y;
    const band = noise(y * 1.6 + NOFF, (x + z) * 0.15 + NOFF);
    let c;
    if (d < 0.35) c = [0.24, 0.17, 0.10];
    else if (d < 2.5) c = mixC([0.55, 0.38, 0.24], [0.40, 0.29, 0.19], band);
    else c = mixC(C_ROCK, [0.33, 0.30, 0.27], 0.5 + 0.5 * Math.sin(y * 5 + band * 6));
    setC(c, vary()); setN(n);
    P.x = x; P.y = y; P.z = z; P.ao = 0.82 - 0.27 * sstep(0, 6, d); P.size = 0.085; P.a = 1;
  }
}

function genWater() {
  let x = LAKE_C.x, z = LAKE_C.z, h = heightAt(x, z);
  const cs = TERRAIN_SIZE / GRID_N;
  if (waterCells.length) {
    for (let t = 0; t < 8; t++) {
      const id = waterCells[(rng() * waterCells.length) | 0];
      x = -HALF + ((id % GRID_N) + rng()) * cs; z = -HALF + (((id / GRID_N) | 0) + rng()) * cs;
      h = heightAt(x, z); if (h < WATER_LEVEL - 0.01) break;
    }
  }
  const d = Math.max(0, WATER_LEVEL - h), t = clamp(d / 2.5, 0, 1);
  let c = mixC([0.18, 0.62, 0.66], [0.03, 0.14, 0.32], Math.pow(t, 0.7));
  let a = mix(0.45, 0.85, t);
  if (d < 0.07) { c = mixC(c, [0.85, 0.9, 0.9], 0.5); a = 0.6; }
  setC(c, vary()); setN([0, 1, 0]);
  P.x = x; P.y = WATER_LEVEL + (rng() - 0.5) * 0.01; P.z = z; P.a = a; P.ao = 1; P.size = 0.11;
}

function genTrunk() {
  const s = TREE.segs[pickCDF(TREE.segCDF)];
  const t = rng(), ang = rng() * Math.PI * 2, r = mix(s.r0, s.r1, t) * (1 + (rng() - 0.5) * 0.06);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const rad = [s.p[0] * ca + s.q[0] * sa, s.p[1] * ca + s.q[1] * sa, s.p[2] * ca + s.q[2] * sa];
  P.x = s.a[0] + s.u[0] * s.len * t + rad[0] * r;
  P.y = s.a[1] + s.u[1] * s.len * t + rad[1] * r;
  P.z = s.a[2] + s.u[2] * s.len * t + rad[2] * r;
  const n = noise(P.x * 6 + NOFF, P.y * 1.1 + NOFF, P.z * 6 + NOFF), fine = noise(P.x * 22 + NOFF, P.y * 4 + NOFF, P.z * 22 + NOFF);
  let c = scale3([0.36, 0.26, 0.18], 0.5 + 0.7 * n * (0.7 + 0.3 * fine));
  if (P.y - TREE.base[1] < 1.3 && rad[2] < -0.2) c = mixC(c, [0.25, 0.4, 0.15], 0.45);
  setC(c, vary()); setN(rad);
  let ao = 0.5 + 0.5 * sstep(TREE.base[1], TREE.base[1] + 2.5, P.y);
  const dC = Math.hypot(P.x - TREE.cc[0], P.y - TREE.cc[1], P.z - TREE.cc[2]) / TREE.cr;
  if (dC < 1) ao *= mix(0.6, 1, dC);
  P.ao = ao; P.size = 0.055; P.a = 1;
}

function genFoliage(lobe, R, groundY, isBush) {
  let x = lobe[0], y = lobe[1], z = lobe[2], u = 0, dir = [0, 1, 0];
  for (let t = 0; t < 40; t++) {
    dir = randUnit(); u = Math.pow(rng(), 0.6);
    const r = R * u;
    x = lobe[0] + dir[0] * r * 1.1; y = lobe[1] + dir[1] * r * 0.78; z = lobe[2] + dir[2] * r * 1.1;
    if (isBush && y < groundY - 0.03) continue;
    const n = fbm3(x * 0.75, y * 0.75, z * 0.75, 3);
    if ((1 - u * u) * 0.9 + (n - 0.5) * 1.8 + 0.2 > rng() * 0.9) break;
  }
  P.x = x; P.y = y; P.z = z;
  setN(normalize3(add3(dir, scale3(randUnit(), 0.5))));
  return u;
}

function genLeaf() {
  const cl = TREE.clusters[pickCDF(TREE.clCDF)];
  const u = genFoliage(cl.c, cl.R, -99, false);
  const hTop = sstep(TREE.cc[1] - TREE.cr * 0.5, TREE.cc[1] + TREE.cr * 0.8, P.y);
  const n2 = noise(P.x * 0.3 + NOFF, P.y * 0.3 + NOFF, P.z * 0.3 + NOFF);
  let c = mixC([0.14, 0.33, 0.09], [0.27, 0.50, 0.14], n2);
  c = mixC(c, [0.52, 0.66, 0.20], hTop * 0.55 * u);
  if (rng() < 0.03) c = [0.75, 0.55, 0.15];
  setC(c, vary());
  const dC = clamp(Math.hypot(P.x - TREE.cc[0], P.y - TREE.cc[1], P.z - TREE.cc[2]) / TREE.cr, 0, 1);
  P.ao = clamp((0.3 + 0.7 * Math.pow(u, 0.8)) * (0.65 + 0.35 * hTop) * mix(0.7, 1, dC), 0, 1);
  P.size = 0.065 + rng() * 0.03; P.a = 1;
}

function genGrass() {
  const ti = (rng() * TUFTS.length) | 0, T = TUFTS[ti], b = (rng() * 9) | 0;
  const h1 = hash1(ti * 13.1 + b * 7.7), h2 = hash1(ti * 3.3 + b * 19.1), h3 = hash1(ti * 5.9 + b * 2.3);
  const height = T.reed ? 0.7 + h1 * 0.6 : 0.22 + h1 * 0.5;
  const aB = h2 * Math.PI * 2, off = 0.1 * h3;
  const bx = T.x + Math.cos(aB) * off, bz = T.z + Math.sin(aB) * off;
  const aL = aB + (h1 - 0.5) * 1.2, lean = 0.25 + h3 * 0.35, t = rng();
  P.x = bx + Math.cos(aL) * lean * height * t * t;
  P.y = T.h - 0.02 + height * t * (1 - 0.15 * t * lean);
  P.z = bz + Math.sin(aL) * lean * height * t * t;
  const dry = noise(T.x * 0.2 + NOFF, T.z * 0.2 + NOFF);
  let c = mixC([0.13, 0.28, 0.07], T.reed ? [0.60, 0.60, 0.30] : mixC([0.50, 0.66, 0.24], [0.70, 0.65, 0.35], sstep(0.55, 0.8, dry)), t);
  P.size = 0.032;
  if (T.reed && t > 0.85 && b % 3 === 0) { c = [0.38, 0.22, 0.10]; P.size = 0.05; }
  setC(c, vary());
  setN(normalize3([Math.cos(aL) * 0.6, 1, Math.sin(aL) * 0.6]));
  P.ao = 0.4 + 0.6 * t; P.a = 1;
}

function genBush() {
  const L = BUSH_LOBES[pickCDF(BUSH_CDF)];
  const u = genFoliage(L.c, L.R, L.g, true);
  let c = mixC([0.10, 0.25, 0.08], [0.22, 0.40, 0.12], noise(P.x * 0.8 + NOFF, P.y * 0.8 + NOFF, P.z * 0.8 + NOFF));
  if (L.berry && u > 0.6 && rng() < 0.06) c = [0.85, 0.10, 0.15];
  setC(c, vary());
  P.ao = clamp((0.35 + 0.65 * u) * (0.5 + 0.5 * sstep(L.g, L.g + 2 * L.R, P.y)), 0, 1);
  P.size = 0.06 + rng() * 0.02; P.a = 1;
}

function genFlower() {
  const ci = (rng() * FLOWERS.length) | 0, C = FLOWERS[ci], fi = (rng() * C.nf) | 0;
  const h1 = hash1(ci * 7.3 + fi * 3.1), h2 = hash1(ci * 1.7 + fi * 9.9), h3 = hash1(ci * 4.1 + fi * 6.3), h4 = hash1(ci * 8.8 + fi * 2.2);
  const fx = C.x + Math.cos(h1 * 6.283) * C.spread * Math.sqrt(h2), fz = C.z + Math.sin(h1 * 6.283) * C.spread * Math.sqrt(h2);
  const fh = heightAt(fx, fz), stemH = 0.18 + h3 * 0.32, headR = 0.055 + h4 * 0.05;
  const tx = (h2 - 0.5) * 0.3, tz = (h4 - 0.5) * 0.3;
  if (rng() < 0.28) {
    const t = rng();
    P.x = fx + tx * t * stemH; P.y = fh + t * stemH; P.z = fz + tz * t * stemH;
    setC([0.20, 0.42, 0.12], vary()); setN([0, 1, 0]); P.ao = 0.5 + 0.4 * t; P.size = 0.02;
  } else {
    const petals = 5 + Math.floor(h1 * 3), th = rng() * Math.PI * 2;
    let rad = headR * Math.sqrt(rng());
    if (rad > headR * (0.55 + 0.45 * Math.abs(Math.cos(petals * th / 2)))) rad *= 0.6;
    const k = rad / headR;
    P.x = fx + tx * stemH + Math.cos(th) * rad;
    P.y = fh + stemH + k * k * 0.025;
    P.z = fz + tz * stemH + Math.sin(th) * rad;
    if (k < 0.28) setC(C.darkEye ? [0.25, 0.15, 0.05] : [0.98, 0.78, 0.12], vary());
    else setC(C.col, (0.85 + 0.3 * k) * vary());
    setN(normalize3([tx, 1, tz])); P.ao = 0.95; P.size = 0.03;
  }
  P.a = 1;
}

function genBird() {
  let lx = 0, ly = 0, lz = 0, n = [0, 1, 0], c, ao = 0.95;
  const r = rng();
  if (r < 0.28) {
    const d = randUnit(), sh = 0.85 + 0.15 * rng();
    lx = d[0] * 0.14 * sh; ly = d[1] * 0.13 * sh; lz = d[2] * 0.4 * sh; n = d;
    if (ly > 0.02) c = mixC([0.08, 0.33, 0.85], [0.2, 0.6, 1.0], rng() * 0.3); else { c = [0.96, 0.52, 0.14]; ao = 0.78; }
  } else if (r < 0.38) {
    const d = randUnit(); n = d;
    lx = d[0] * 0.12; ly = 0.07 + d[1] * 0.12; lz = 0.38 + d[2] * 0.12;
    c = d[1] > -0.2 ? [0.10, 0.40, 0.90] : [0.95, 0.93, 0.85];
    if (Math.abs(d[0]) > 0.8 && d[1] > 0.05 && d[1] < 0.4 && d[2] > 0.15) c = [0.02, 0.02, 0.02];
  } else if (r < 0.42) {
    const t = rng(), a = rng() * Math.PI * 2, rr = 0.035 * (1 - t);
    lx = Math.cos(a) * rr; ly = 0.06 + Math.sin(a) * rr; lz = 0.47 + t * 0.26; n = [Math.cos(a), Math.sin(a), 0];
    c = [0.12, 0.09, 0.08];
  } else if (r < 0.5) {
    const t = rng(), w = 0.04 + t * 0.13;
    lx = (rng() * 2 - 1) * w; ly = 0.02 + t * 0.03 + (rng() - 0.5) * 0.01; lz = -0.36 - t * 0.32;
    c = [0.06, 0.20, 0.55];
  } else {
    const side = rng() < 0.5 ? -1 : 1; let s = 0, chord = 0.5;
    for (let t = 0; t < 20; t++) { s = rng(); chord = 0.46 * Math.sqrt(Math.max(0.02, 1 - s * s)) + 0.04; if (rng() < chord / 0.5) break; }
    const span = 0.12 + s * 1.15, lead = 0.16 - 0.22 * s * s;
    lz = lead - rng() * chord; ly = 0.03 + s * 0.1 + (rng() - 0.5) * 0.012 + 0.03 * Math.sin(s * Math.PI); lx = side * span;
    c = mixC([0.10, 0.60, 0.78], [0.04, 0.12, 0.32], s);
    const fth = (span * 10 + lz * 3) % 1;
    if (fth < 0.18) c = scale3(c, 0.6);
    if (lead - lz > chord * 0.75) c = scale3(c, 0.7);
  }
  const cy = Math.cos(BIRD.yaw), sy = Math.sin(BIRD.yaw), S = BIRD.scale;
  P.x = BIRD.center[0] + (lx * cy + lz * sy) * S; P.y = BIRD.center[1] + ly * S; P.z = BIRD.center[2] + (-lx * sy + lz * cy) * S;
  setN([n[0] * cy + n[2] * sy, n[1], -n[0] * sy + n[2] * cy]);
  setC(c, vary()); P.ao = ao; P.size = 0.028; P.a = 1;
}

function genCloud() {
  const cl = CLOUDS[pickCDF(CLOUD_CDF)];
  let qx = 0, qy = 0, qz = 0, field = 0.3;
  for (let t = 0; t < 30; t++) {
    qx = rng() * 2 - 1; qy = rng() * 2 - 1; qz = rng() * 2 - 1;
    const e2 = qx * qx + qy * qy + qz * qz; if (e2 > 1) continue;
    if (cl.dense && qy < -0.55) continue;
    const x = cl.c[0] + qx * cl.ext[0], y = cl.c[1] + qy * cl.ext[1], z = cl.c[2] + qz * cl.ext[2];
    const f = cl.freq;
    const n = fbm3(x * f * (cl.dense ? 1 : 0.5), y * f * 1.6, z * f, 4);
    field = (1 - e2) * 1.1 + (n - 0.5) * 2.4 - (1 - cl.dens) * 0.8;
    if (field > rng() * 0.7 + 0.1) break;
  }
  P.x = cl.c[0] + qx * cl.ext[0]; P.y = cl.c[1] + qy * cl.ext[1]; P.z = cl.c[2] + qz * cl.ext[2];
  const k = (qy + 1) / 2;
  setC(mixC([0.60, 0.64, 0.72], [1.0, 0.99, 0.97], Math.pow(k, 0.8)));
  setN(normalize3([qx, qy * 1.5, qz]));
  P.ao = mix(0.55, 1, k);
  P.a = cl.dense ? clamp((0.16 + 0.22 * field) * (0.4 + cl.dens), 0.05, 0.45) : clamp(0.04 + 0.1 * field * (0.5 + cl.dens), 0.03, 0.14);
  P.size = cl.dense ? 0.55 + rng() * 0.4 : 0.6 + rng() * 0.38;
}

function genDust() {
  const x = (rng() * 2 - 1) * HALF * 0.95, z = (rng() * 2 - 1) * HALF * 0.95, h = Math.max(heightAt(x, z), WATER_LEVEL);
  P.x = x; P.z = z; P.y = h + 0.15 + Math.pow(rng(), 1.8) * (19 - h);
  setC(rng() < 0.7 ? [1.0, 0.93, 0.72] : [0.75, 0.95, 0.6]); setN([0, 1, 0]);
  P.a = 0.35 + rng() * 0.35; P.ao = 1; P.size = 0.02 + rng() * 0.03;
}

/* ════════════════════════════════════════════════════════════════════════════
 * 6. GERAÇÃO FATIADA NA CPU
 * ════════════════════════════════════════════════════════════════════════════*/
const GROUPS = [
  { name: 'Terreno e estratos', mat: MAT.TERRAIN, frac: 0.33,  gen: genTerrain },
  { name: 'Tronco e galhos',    mat: MAT.TRUNK,   frac: 0.05,  gen: genTrunk },
  { name: 'Copa da árvore',     mat: MAT.LEAF,    frac: 0.16,  gen: genLeaf },
  { name: 'Mato e juncos',      mat: MAT.GRASS,   frac: 0.09,  gen: genGrass },
  { name: 'Arbustos',           mat: MAT.BUSH,    frac: 0.05,  gen: genBush },
  { name: 'Flores',             mat: MAT.FLOWER,  frac: 0.03,  gen: genFlower },
  { name: 'Pássaro',            mat: MAT.BIRD,    frac: 0.012, gen: genBird },
  { name: 'Lago',               mat: MAT.WATER,   frac: 0.13,  gen: genWater },
  { name: 'Nuvens',             mat: MAT.CLOUD,   frac: 0.13,  gen: genCloud },
  { name: 'Poeira e esporos',   mat: MAT.DUST,    frac: 0.018, gen: genDust },
];
const TRANSLUCENT = new Set([MAT.WATER, MAT.CLOUD, MAT.DUST]);

const gen = { gi: 0, local: 0, i: 0, targets: null, bytes: null, u8: null, i8: null, opaqueCount: 0 };

function prepareGeneration() {
  buildHeightGrid();
  let acc = 0;
  GROUPS.forEach((g, k) => { g.count = k === GROUPS.length - 1 ? N - acc : Math.round(N * g.frac); acc += g.count; });
  gen.opaqueCount = GROUPS.filter(g => !TRANSLUCENT.has(g.mat)).reduce((s, g) => s + g.count, 0);
  buildTree();
  buildTufts(GROUPS[3].count);
  buildBushes(GROUPS[4].count);
  buildFlowers(GROUPS[5].count);
  buildClouds();
  BIRD.center = [LAKE_C.x - 1.0, WATER_LEVEL + 2.0, LAKE_C.z + 1.0];
  gen.targets = new Float32Array(N * 3);
  gen.bytes = new ArrayBuffer(N * 12);
  gen.u8 = new Uint8Array(gen.bytes); gen.i8 = new Int8Array(gen.bytes);
}

function writeParticle(i, mat) {
  const T = gen.targets, u8 = gen.u8, i8 = gen.i8, o = i * 12;
  T[i * 3] = P.x; T[i * 3 + 1] = P.y; T[i * 3 + 2] = P.z;
  u8[o] = clamp(P.r, 0, 1) * 255; u8[o + 1] = clamp(P.g, 0, 1) * 255; u8[o + 2] = clamp(P.b, 0, 1) * 255; u8[o + 3] = clamp(P.a, 0, 1) * 255;
  const l = Math.hypot(P.nx, P.ny, P.nz) || 1;
  i8[o + 4] = Math.round(P.nx / l * 127); i8[o + 5] = Math.round(P.ny / l * 127); i8[o + 6] = Math.round(P.nz / l * 127);
  i8[o + 7] = Math.round(clamp(P.size, 0, 0.99) * 127);
  const delay = clamp(LAYER_DELAY[mat] + clamp((P.y - SOIL_BOTTOM) / (BLOCK_TOP - SOIL_BOTTOM), 0, 1) * 0.08 + rng() * 0.06, 0, 0.9);
  u8[o + 8] = mat; u8[o + 9] = clamp(P.ao, 0, 1) * 255; u8[o + 10] = delay * 255; u8[o + 11] = rng() * 255;
}

function stepGeneration(budgetMs) {
  const t0 = performance.now();
  while (gen.gi < GROUPS.length) {
    const g = GROUPS[gen.gi], end = Math.min(g.count, gen.local + 2048);
    for (; gen.local < end; gen.local++, gen.i++) { P.a = 1; g.gen(); writeParticle(gen.i, g.mat); }
    if (gen.local >= g.count) { gen.gi++; gen.local = 0; }
    if (performance.now() - t0 > budgetMs) return false;
  }
  return true;
}

/* ════════════════════════════════════════════════════════════════════════════
 * 7. SHADERS (GLSL ES 3.00)
 * ════════════════════════════════════════════════════════════════════════════*/
const GLSL_NOISE = /* glsl */`
vec3 mod289(vec3 x){ return x - floor(x*(1.0/289.0))*289.0; }
vec4 mod289(vec4 x){ return x - floor(x*(1.0/289.0))*289.0; }
vec4 permute(vec4 x){ return mod289(((x*34.0)+10.0)*x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314*r; }
float snoise(vec3 v, out vec3 gradient){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g  = step(x0.yzx, x0.xyz);
  vec3 l  = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0))
                                + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                                + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j  = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x  = x_ * ns.x + ns.yyyy;
  vec4 y  = y_ * ns.x + ns.yyyy;
  vec4 h  = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 nrm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= nrm.x; p1 *= nrm.y; p2 *= nrm.z; p3 *= nrm.w;
  vec4 m  = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  vec4 m2 = m*m;
  vec4 m4 = m2*m2;
  vec4 pdotx = vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3));
  vec4 temp = m2*m*pdotx;
  gradient  = -8.0*(temp.x*x0 + temp.y*x1 + temp.z*x2 + temp.w*x3);
  gradient += m4.x*p0 + m4.y*p1 + m4.z*p2 + m4.w*p3;
  gradient *= 105.0;
  return 105.0*dot(m4, pdotx);
}
vec3 curlNoise(vec3 p){
  vec3 g1, g2, g3;
  snoise(p, g1);
  snoise(p + vec3(31.416, -47.853, 12.793), g2);
  snoise(p + vec3(-233.145, -113.408, -185.31), g3);
  return vec3(g3.y - g2.z, g1.z - g3.x, g2.x - g1.y);
}`;

/* ---- 7.1 Transform Feedback: física + máquina de estados ----------------- */
const VS_UPDATE = /* glsl */`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aVel;
layout(location=2) in vec3 aTarget;
layout(location=3) in vec4 aInfo;
uniform float uDt, uTime, uPhaseT;
uniform int   uPhase;
uniform float uSplit, uGrid, uGridCell, uSplitDist;
uniform float uCurlScale, uCurlStrength, uEntropyHold, uBoundR, uHalf;
uniform vec3  uBirdCenter;
uniform float uBirdYaw, uBirdScale;
out vec3 vPos;
out vec3 vVel;
${GLSL_NOISE}

vec3 quadDir(vec3 t){
  bool px = t.x >= 0.0, pz = t.z >= 0.0;
  if ( px &&  pz) return vec3( 1.0, 0.0,  0.0);
  if ( px && !pz) return vec3( 0.0, 0.0, -1.0);
  if (!px && !pz) return vec3(-1.0, 0.0,  0.0);
  return vec3(0.0, 0.0, 1.0);
}

vec3 birdAnim(vec3 p){
  vec3 d = p - uBirdCenter;
  float c = cos(uBirdYaw), s = sin(uBirdYaw);
  vec3 l = vec3(d.x*c - d.z*s, d.y, d.x*s + d.z*c) / uBirdScale;
  float glide = 0.55 + 0.45*sin(uTime*0.37);
  float ang = (sin(uTime*7.5)*0.75 + 0.12)*glide;
  const float hinge = 0.135;
  float ax = abs(l.x);
  if (ax > hinge && l.z > -0.3){
    float dx = ax - hinge, dy = l.y - 0.03;
    float ca = cos(ang), sa = sin(ang);
    l.x = sign(l.x)*(hinge + dx*ca - dy*sa);
    l.y = 0.03 + dx*sa + dy*ca;
  }
  l.y += sin(uTime*7.5 + 1.4)*0.035*glide;
  l *= uBirdScale;
  vec3 w = vec3(l.x*c + l.z*s, l.y, -l.x*s + l.z*c);
  vec3 sway = vec3(sin(uTime*0.4)*0.5, sin(uTime*0.9)*0.12, cos(uTime*0.33)*0.3);
  return uBirdCenter + w + sway;
}

vec3 animatedTarget(float mat, float seed){
  vec3 b = aTarget;
  if (mat == 7.0) return birdAnim(b);
  if (mat == 9.0) return b + vec3(sin(uTime*0.30 + seed*40.0), sin(uTime*0.20 + seed*17.0)*0.6, cos(uTime*0.25 + seed*29.0))*0.6;
  if (mat == 8.0) return b + vec3(sin(uTime*0.07 + b.z*0.15)*0.6, sin(uTime*0.11 + b.x*0.2)*0.15, 0.0);
  if (mat == 3.0 || mat == 4.0 || mat == 6.0){
    float w = sin(uTime*1.7 + b.x*0.6 + b.z*0.4) + 0.5*sin(uTime*3.1 + b.x*1.3);
    float amp = (mat == 3.0) ? 0.03 : 0.02;
    return b + vec3(w*amp, 0.0, w*amp*0.6);
  }
  return b;
}

void main(){
  float mat   = floor(aInfo.x*255.0 + 0.5);
  float delay = aInfo.z;
  float seed  = aInfo.w;
  float dt    = clamp(uDt, 0.0, 0.05);

  vec3 base    = animatedTarget(mat, seed);
  vec3 cell    = (floor(base/uGridCell) + 0.5)*uGridCell;
  vec3 desired = mix(base, cell, uGrid) + quadDir(aTarget)*uSplitDist*uSplit;

  vec3 pos = aPos, vel = aVel;

  if (uPhase == 0){
    float a = smoothstep(delay*0.75, delay*0.75 + 0.2, uPhaseT);
    if (a < 0.999){
      vec3 c = curlNoise(pos*uCurlScale + vec3(0.0, uTime*0.05, 0.0));
      vel += c*uCurlStrength*0.6*(1.0 - a)*dt;
    }
    float k = mix(2.0, 22.0, a*a);
    vec3 acc = (desired - pos)*k*a - vel*(2.0*sqrt(k)*a + 0.8*(1.0 - a));
    vel += acc*dt;
    pos += vel*dt;
    float lock = smoothstep(0.9, 1.0, uPhaseT);
    pos = mix(pos, desired, lock*(1.0 - exp(-10.0*dt)));
    vel *= 1.0 - lock*0.5;
  }
  else if (uPhase == 1 || uPhase == 2){
    vec3 np = mix(pos, desired, 1.0 - exp(-12.0*dt));
    vel = (np - pos)/max(dt, 1e-4);
    pos = np;
  }
  else {
    float order = fract(seed*7.31 + delay*3.7)*0.75 + 0.25*clamp(length(aTarget.xz)/uHalf, 0.0, 1.0);
    float start = uEntropyHold + order*(1.0 - uEntropyHold)*0.35;
    float rel   = smoothstep(start, start + 0.08, uPhaseT);
    if (rel <= 0.0){
      vec3 np = mix(pos, desired, 1.0 - exp(-12.0*dt));
      vel = (np - pos)/max(dt, 1e-4);
      pos = np;
    } else {
      vec3 c = curlNoise(pos*uCurlScale + vec3(0.0, uTime*0.05, 0.0));
      vec3 acc = c*uCurlStrength*rel + vec3(0.0, 0.4, 0.0)*rel;
      vec3 d = pos - vec3(0.0, 5.0, 0.0);
      float L = length(d);
      if (L > uBoundR) acc -= d/L*(L - uBoundR)*1.5;
      acc += (desired - pos)*2.0*(1.0 - rel);
      vel += acc*dt;
      vel *= exp(-1.1*dt);
      pos += vel*dt;
    }
  }
  if (any(isnan(pos)) || any(isnan(vel))) { pos = desired; vel = vec3(0.0); }
  vPos = pos;
  vVel = vel;
}`;
const FS_NULL = `#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(0.0); }`;

/* ---- 7.2 Render: iluminação, especular, AO, neblina, DOF ----------------- */
const VS_RENDER = /* glsl */`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aVel;
layout(location=3) in vec4 aInfo;
layout(location=4) in vec4 aColor;
layout(location=5) in vec4 aNormal;
uniform mat4  uView, uProj;
uniform vec3  uCamPos, uSunDir, uSunColor, uSkyColor, uHorizonColor, uGroundColor;
uniform float uTime, uFocus, uDofRange, uDofMaxScale, uPointScale, uSizeComp, uHide, uMaxPoint, uFogDensity;
out vec4 vColor;
out float vBlur;
flat out int vMat;

void main(){
  int   m    = int(floor(aInfo.x*255.0 + 0.5));
  float ao   = aInfo.y;
  float seed = aInfo.w;
  vMat = m;
  if (seed < uHide){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec4(0.0); vBlur = 0.0; return; }

  vec3 pos = aPos;
  vec3 N = normalize(aNormal.xyz + vec3(0.0, 1e-4, 0.0));
  vec3 albedo = aColor.rgb;
  float alpha = aColor.a;
  float shin = 8.0, specK = 0.03, wrap = 0.0;

  if (m == 1){
    vec2 q = pos.xz; float t = uTime;
    vec2 g = vec2(0.8,0.3)*cos(dot(q, vec2(0.8,0.3))*2.1 + t*1.3)*0.06
           + vec2(-0.4,0.9)*cos(dot(q, vec2(-0.4,0.9))*3.3 + t*1.9)*0.04
           + vec2(0.6,-0.7)*cos(dot(q, vec2(0.6,-0.7))*5.7 + t*2.7)*0.025;
    N = normalize(vec3(-g.x, 1.0, -g.y));
    pos.y += (sin(dot(q, vec2(0.8,0.3))*2.1 + t*1.3)*0.012 + sin(dot(q, vec2(-0.4,0.9))*3.3 + t*1.9)*0.008);
    shin = 160.0; specK = 2.2;
  }
  else if (m == 3){ wrap = 0.45; shin = 22.0; specK = 0.22*smoothstep(0.15, 0.9, N.y); }
  else if (m == 4 || m == 5){ wrap = 0.35; shin = 14.0; specK = 0.06; }
  else if (m == 6){ wrap = 0.3; shin = 18.0; specK = 0.1; }
  else if (m == 7){ shin = 48.0; specK = 0.45; }
  else if (m == 8){ wrap = 0.7; specK = 0.0; }

  vec3 V = normalize(uCamPos - pos);
  vec3 L = uSunDir;
  float ndl  = dot(N, L);
  float diff = clamp((ndl + wrap)/(1.0 + wrap), 0.0, 1.0);
  vec3  amb  = mix(uGroundColor, uSkyColor, N.y*0.5 + 0.5);
  vec3  H    = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), shin)*specK*step(0.0, ndl);
  vec3 col = albedo*(amb*(0.25 + 0.6*ao) + uSunColor*diff*(0.35 + 0.65*ao));
  col += uSunColor*spec*(0.4 + 0.6*ao);

  if (m == 1){
    float F = 0.02 + 0.98*pow(1.0 - max(dot(N, V), 0.0), 5.0);
    col = mix(col, uHorizonColor*1.05, F*0.85);
    alpha = mix(alpha, 1.0, F*0.6);
  }
  if (m == 8){
    col = albedo*(amb*0.55*ao + uSunColor*diff*0.75);
    col += uSunColor*pow(max(dot(-V, L), 0.0), 6.0)*0.35;
  }
  if (m == 9){ col = albedo*1.4; alpha *= 0.55 + 0.45*sin(uTime*2.3 + seed*61.0); }

  col += vec3(0.25, 0.45, 0.9)*clamp(length(aVel)*0.012, 0.0, 0.3);

  vec4 vp = uView*vec4(pos, 1.0);
  float depth = -vp.z;
  if (depth < 0.06){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vColor = vec4(0.0); vBlur = 0.0; return; }

  float fog = 1.0 - exp(-length(vp.xyz)*uFogDensity);
  col = mix(col, uHorizonColor, fog*0.7);

  float coc  = clamp((abs(depth - uFocus) - 0.5*uDofRange)/(2.0*uDofRange), 0.0, 1.0);
  float size = aNormal.w*uSizeComp*uPointScale/depth;
  size  *= 1.0 + coc*uDofMaxScale;
  alpha *= mix(1.0, 0.32, coc);
  if (size < 1.0){ alpha *= max(size, 0.2); size = 1.0; }
  gl_PointSize = min(size, uMaxPoint);
  gl_Position  = uProj*vp;
  vColor = vec4(col, alpha);
  vBlur  = coc;
}`;

const FS_RENDER = /* glsl */`#version 300 es
precision highp float;
precision highp int;
in vec4 vColor;
in float vBlur;
flat in int vMat;
uniform int uPass;
out vec4 outColor;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec2 c = gl_PointCoord*2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float mask;
  if (vMat == 8) mask = exp(-3.0*r2)*(1.0 - r2);
  else { float soft = mix(0.15, 1.0, vBlur); mask = 1.0 - smoothstep(1.0 - soft, 1.0, r); }
  vec3 col = vColor.rgb*(1.0 - 0.18*r2*(1.0 - vBlur));
  float a = vColor.a*mask;
  if (uPass == 0){
    if (a < ign(gl_FragCoord.xy)*0.98 + 0.01) discard;
    outColor = vec4(col, 1.0);
  } else {
    float cover = (vMat == 9) ? 0.0 : 1.0;
    outColor = vec4(col*a, a*cover);
  }
}`;

/* ---- 7.3 Céu (triângulo de tela cheia) ----------------------------------- */
const VS_SKY = `#version 300 es
out vec2 vUv;
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p*2.0 - 1.0; gl_Position = vec4(vUv, 0.0, 1.0); }`;
const FS_SKY = `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec3 uRight, uUp, uFwd, uSunDir, uSky, uHorizon, uGround, uSunColor;
uniform float uTanHalf, uAspect;
out vec4 o;
void main(){
  vec3 rd = normalize(uFwd + vUv.x*uTanHalf*uAspect*uRight + vUv.y*uTanHalf*uUp);
  float y = rd.y;
  vec3 below = mix(uHorizon, uGround, 0.35)*0.85;
  vec3 col = y > 0.0 ? mix(uHorizon, uSky, pow(y, 0.55)) : mix(uHorizon, below, pow(min(-y*2.5, 1.0), 0.7));
  float sd = max(dot(rd, uSunDir), 0.0);
  col += uSunColor*(pow(sd, 900.0)*6.0 + pow(sd, 18.0)*0.25 + pow(sd, 4.0)*0.08);
  o = vec4(col, 1.0);
}`;

/* ---- 7.4 Arestas dos 4 subblocos (wireframe sutil) ----------------------- */
const VS_LINES = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in float aQuad;
uniform mat4 uView, uProj;
uniform vec3 uOff[4];
void main(){ int q = int(aQuad + 0.5); gl_Position = uProj*uView*vec4(aPos + uOff[q], 1.0); }`;
const FS_LINES = `#version 300 es
precision mediump float;
uniform vec4 uColor; out vec4 o;
void main(){ o = vec4(uColor.rgb*uColor.a, uColor.a); }`;

/* ════════════════════════════════════════════════════════════════════════════
 * 8. WEBGL2 — programas, buffers, VAOs, Transform Feedback
 * ════════════════════════════════════════════════════════════════════════════*/
let gl, cvs, progUpdate, progRender, progSky, progLines, U = {};
let vaos = [], tfs = [], dyn = [], cur = 0, emptyVao, lineVao, lineCount = 0, maxPointSize = 64;

function compile(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n'));
  return s;
}
function program(vs, fs, varyings) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  if (varyings) gl.transformFeedbackVaryings(p, varyings, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}
function uniforms(p, names) { const o = {}; names.forEach(n => { o[n] = gl.getUniformLocation(p, n); }); return o; }

function initGL() {
  cvs = document.getElementById('glcanvas');
  if (!cvs) {
    cvs = document.createElement('canvas');
    cvs.id = 'glcanvas';
    cvs.style.cssText = 'position:fixed;inset:0;display:block;touch-action:none;cursor:grab;';
    document.body.appendChild(cvs);
  }
  gl = cvs.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance' });
  if (!gl) { showError('Seu navegador não suporta WebGL2.'); return false; }
  try {
    progUpdate = program(VS_UPDATE, FS_NULL, ['vPos', 'vVel']);
    progRender = program(VS_RENDER, FS_RENDER);
    progSky    = program(VS_SKY, FS_SKY);
    progLines  = program(VS_LINES, FS_LINES);
  } catch (e) { console.error(e); showError('Erro de shader:<br><pre>' + String(e.message).slice(0, 1500) + '</pre>'); return false; }
  U.up = uniforms(progUpdate, ['uDt', 'uTime', 'uPhaseT', 'uPhase', 'uSplit', 'uGrid', 'uGridCell', 'uSplitDist', 'uCurlScale',
    'uCurlStrength', 'uEntropyHold', 'uBoundR', 'uHalf', 'uBirdCenter', 'uBirdYaw', 'uBirdScale']);
  U.r = uniforms(progRender, ['uView', 'uProj', 'uCamPos', 'uSunDir', 'uSunColor', 'uSkyColor', 'uHorizonColor', 'uGroundColor',
    'uTime', 'uFocus', 'uDofRange', 'uDofMaxScale', 'uPointScale', 'uSizeComp', 'uHide', 'uMaxPoint', 'uFogDensity', 'uPass']);
  U.s = uniforms(progSky, ['uRight', 'uUp', 'uFwd', 'uSunDir', 'uSky', 'uHorizon', 'uGround', 'uSunColor', 'uTanHalf', 'uAspect']);
  U.l = uniforms(progLines, ['uView', 'uProj', 'uOff', 'uColor']);
  maxPointSize = Math.min(64, gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]);
  emptyVao = gl.createVertexArray();
  buildLineGeometry();
  return true;
}

function buildLineGeometry() {
  const Q = [[0, HALF, 0, HALF], [0, HALF, -HALF, 0], [-HALF, 0, -HALF, 0], [-HALF, 0, 0, HALF]], v = [];
  Q.forEach(([x0, x1, z0, z1], q) => {
    const y0 = SOIL_BOTTOM, y1 = BLOCK_TOP;
    const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
      .forEach(([a, b]) => { v.push(...c[a], q, ...c[b], q); });
  });
  lineCount = v.length / 4;
  lineVao = gl.createVertexArray(); gl.bindVertexArray(lineVao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  gl.bindVertexArray(null);
}

function uploadBuffers() {
  const targetBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf); gl.bufferData(gl.ARRAY_BUFFER, gen.targets, gl.STATIC_DRAW);
  const attrBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, attrBuf); gl.bufferData(gl.ARRAY_BUFFER, gen.u8, gl.STATIC_DRAW);

  const init = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) {
    const d = randUnit(), r = 18 + Math.pow(rng(), 0.5) * 40;
    init[i * 6] = d[0] * r; init[i * 6 + 1] = 5 + d[1] * r * 0.6; init[i * 6 + 2] = d[2] * r;
    init[i * 6 + 3] = (rng() - 0.5) * 2; init[i * 6 + 4] = (rng() - 0.5) * 2; init[i * 6 + 5] = (rng() - 0.5) * 2;
  }
  for (let k = 0; k < 2; k++) {
    dyn[k] = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dyn[k]); gl.bufferData(gl.ARRAY_BUFFER, init, gl.DYNAMIC_COPY);
  }
  for (let k = 0; k < 2; k++) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, dyn[k]);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 12, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, attrBuf);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 12, 0);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.BYTE, true, 12, 4);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 12, 8);
    vaos[k] = vao;
    const tf = gl.createTransformFeedback();
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, dyn[k]);
    tfs[k] = tf;
  }
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gen.targets = null; gen.u8 = null; gen.i8 = null; gen.bytes = null;
}

/* ════════════════════════════════════════════════════════════════════════════
 * 9. MÁQUINA DE ESTADOS DO CICLO (CPU → uniforms)
 * ════════════════════════════════════════════════════════════════════════════*/
const PHASE_NAMES = ['Fase 1 — Convergência aditiva', 'Fase 2 — Separação matricial', 'Fase 3 — Recombinação precisa', 'Fase 4 — Entropia (Curl Noise)'];
const S = { ready: false, time: 0, phase: 0, phaseTime: 0, paused: false, split: 0, grid: 0, hide: 0, hudOn: true };

function phaseT() { return clamp(S.phaseTime / PHASE_DURATIONS[S.phase], 0, 1); }
function advancePhase(dt) {
  S.phaseTime += dt;
  if (S.phaseTime >= PHASE_DURATIONS[S.phase]) { S.phaseTime = 0; S.phase = (S.phase + 1) % 4; }
}
function computePhaseUniforms() {
  const t = phaseT();
  if (S.phase === 1) {
    S.grid = sstep(0, 0.25, t);
    S.split = easeInOutCubic((t - 0.15) / 0.75);
  } else if (S.phase === 2) {
    S.split = 1 - easeInOutCubic(t / 0.75);
    S.grid = 1 - sstep(0.75, 0.95, t);
  } else { S.split = 0; S.grid = 0; }
  S.hide = MATRIX_DENSITY_DROP * S.split;
}

/* ════════════════════════════════════════════════════════════════════════════
 * 10. CÂMERA — órbita interativa + coreografia Macro ↔ Micro + foco (DOF)
 * ════════════════════════════════════════════════════════════════════════════*/
const cam = { yaw: 0.7, pitch: 0.4, logDist: Math.log(TERRAIN_SIZE * 1.75), t: [0, 3, 0], auto: true, lastUser: -1e9, focus: 60, eye: [0, 0, 0] };
const SHOTS = {};
const view = new Float32Array(16), proj = new Float32Array(16);

function yawFrom(dx, dz) { return Math.atan2(dx, dz); }
function buildShots() {
  const tb = TREE.base;
  const dTL = normalize3([tb[0] - LAKE_C.x, 0, tb[2] - LAKE_C.z]);
  const fl = FLOWERS.find(f => f.kind === 2) || FLOWERS[0];
  const flY = heightAt(fl.x, fl.z) + 0.3;
  const dFT = normalize3([fl.x - tb[0], 0, fl.z - tb[2]]);
  SHOTS.MACRO   = { t: [0, 3, 0], dist: TERRAIN_SIZE * 1.75, pitch: 0.38, yaw: 0.7, drift: 0.05 };
  SHOTS.SPLIT   = { t: [0, 4, 0], dist: TERRAIN_SIZE * 1.9 + MATRIX_SPLIT_DISTANCE * 1.4, pitch: 0.6, yaw: 0.7, drift: 0.05 };
  SHOTS.WIDE    = { t: [0, 5, 0], dist: TERRAIN_SIZE * 2.3, pitch: 0.3, yaw: 0.7, drift: 0.06 };
  SHOTS.TREE    = { t: [tb[0], tb[1] + 3.2, tb[2]], dist: 10.5, pitch: 0.1, yaw: yawFrom(dTL[0], dTL[2]), drift: 0 };
  SHOTS.FLOWERS = { t: [fl.x, flY, fl.z], dist: 2.6, pitch: 0.22, yaw: yawFrom(dFT[0], dFT[2]), drift: 0 };
  SHOTS.LAKE    = { t: [LAKE_C.x, WATER_LEVEL + 0.5, LAKE_C.z], dist: 11, pitch: 0.14, yaw: yawFrom(-dTL[0], -dTL[2]) + 0.5, drift: 0 };
  SHOTS.BIRD    = { t: BIRD.center, follow: true, dist: 3.0, pitch: 0.06, yaw: BIRD.yaw + Math.PI / 2 + 0.5, drift: 0 };
}
function shotFor(phase, t) {
  if (phase === 0) return t < 0.6 ? 'MACRO' : 'TREE';
  if (phase === 1) return 'SPLIT';
  if (phase === 2) return t < 0.85 ? 'SPLIT' : 'MACRO';
  if (t < ENTROPY_HOLD) { const k = t / ENTROPY_HOLD; return k < 0.34 ? 'FLOWERS' : k < 0.67 ? 'LAKE' : 'BIRD'; }
  return 'WIDE';
}
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

function updateCamera(dt) {
  const idle = S.time - cam.lastUser;
  if (cam.auto && idle > USER_IDLE_RESUME) {
    const sh = SHOTS[shotFor(S.phase, phaseT())];
    const k = 1 - Math.exp(-dt * 0.8 * CAMERA_TRANSITION_SPEED);
    const wobble = sh.drift === 0 ? Math.sin(S.time * 0.15) * 0.18 : 0;
    const yawT = sh.yaw + S.time * sh.drift + wobble;
    cam.yaw += angDiff(cam.yaw, yawT) * k;
    cam.pitch += (sh.pitch - cam.pitch) * k;
    cam.logDist += (Math.log(sh.dist) - cam.logDist) * k;
    const tgt = sh.follow ? add3(sh.t, [Math.sin(S.time * 0.4) * 0.5, Math.sin(S.time * 0.9) * 0.12, Math.cos(S.time * 0.33) * 0.3]) : sh.t;
    for (let i = 0; i < 3; i++) cam.t[i] += (tgt[i] - cam.t[i]) * k;
  }
  const d = Math.exp(cam.logDist), cp = Math.cos(cam.pitch);
  const eye = [cam.t[0] + d * cp * Math.sin(cam.yaw), cam.t[1] + d * Math.sin(cam.pitch), cam.t[2] + d * cp * Math.cos(cam.yaw)];
  if (Math.abs(eye[0]) < HALF && Math.abs(eye[2]) < HALF) eye[1] = Math.max(eye[1], Math.max(heightAt(eye[0], eye[2]), WATER_LEVEL) + 0.35);
  cam.eye = eye;
  cam.focus = Math.hypot(...sub3(cam.t, eye));
  matrizLookAt(view, eye, cam.t, [0, 1, 0]);
}

function matrizPerspectiva(out, fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far); out.fill(0);
  out[0] = f / aspect; out[5] = f; out[10] = (far + near) * nf; out[11] = -1; out[14] = 2 * far * near * nf;
}
function matrizLookAt(out, e, c, up) {
  const z = normalize3(sub3(e, c)), x = normalize3(cross3(up, z)), y = cross3(z, x);
  out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
  out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
  out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
  out[12] = -dot3(x, e); out[13] = -dot3(y, e); out[14] = -dot3(z, e); out[15] = 1;
}

/* --- Interação: arrastar/orbitar, scroll e pinça ------------------------- */
const pointers = new Map(); let pinchD = 0;
function markUser() { cam.lastUser = S.time; }
function initInput() {
  cvs.addEventListener('pointerdown', e => { cvs.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinchD = 0; markUser(); });
  cvs.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const p = pointers.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 1) { cam.yaw -= dx * 0.005; cam.pitch = clamp(cam.pitch + dy * 0.005, -0.05, 1.45); }
    else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchD > 0) cam.logDist = clamp(cam.logDist - Math.log(d / pinchD), Math.log(1.5), Math.log(260));
      pinchD = d;
    }
    markUser();
  });
  const up = e => { pointers.delete(e.pointerId); pinchD = 0; };
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('wheel', e => { e.preventDefault(); cam.logDist = clamp(cam.logDist + e.deltaY * 0.0012, Math.log(1.5), Math.log(260)); markUser(); }, { passive: false });
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === 'c') toggleAuto();
    else if (k === 'p') togglePause();
    else if (k === 'h') { S.hudOn = !S.hudOn; const h = document.getElementById('hud'); if (h) h.style.display = S.hudOn ? '' : 'none'; }
    else if ('1234'.includes(k)) jumpPhase(parseInt(k, 10) - 1);
  });
  const btnAuto = document.getElementById('btnAuto');
  const btnPause = document.getElementById('btnPause');
  const btnNext = document.getElementById('btnNext');
  if (btnAuto) btnAuto.onclick = toggleAuto;
  if (btnPause) btnPause.onclick = togglePause;
  if (btnNext) btnNext.onclick = () => jumpPhase((S.phase + 1) % 4);
}
function toggleAuto() { cam.auto = !cam.auto; if (cam.auto) cam.lastUser = -1e9; const b = document.getElementById('btnAuto'); if (b) b.textContent = 'Câmera auto: ' + (cam.auto ? 'ON' : 'OFF'); }
function togglePause() { S.paused = !S.paused; const b = document.getElementById('btnPause'); if (b) b.textContent = S.paused ? 'Retomar ciclo' : 'Pausar ciclo'; }
function jumpPhase(p) { S.phase = p; S.phaseTime = 0; }

/* ════════════════════════════════════════════════════════════════════════════
 * 11. SIMULAÇÃO (Transform Feedback) E RENDERIZAÇÃO
 * ════════════════════════════════════════════════════════════════════════════*/
function simulate(dt) {
  const u = U.up, next = 1 - cur;
  gl.useProgram(progUpdate);
  gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uTime, S.time); gl.uniform1f(u.uPhaseT, phaseT()); gl.uniform1i(u.uPhase, S.phase);
  gl.uniform1f(u.uSplit, S.split); gl.uniform1f(u.uGrid, S.grid); gl.uniform1f(u.uGridCell, MATRIX_GRID_CELL);
  gl.uniform1f(u.uSplitDist, MATRIX_SPLIT_DISTANCE); gl.uniform1f(u.uCurlScale, CURL_SCALE); gl.uniform1f(u.uCurlStrength, CURL_STRENGTH);
  gl.uniform1f(u.uEntropyHold, ENTROPY_HOLD); gl.uniform1f(u.uBoundR, ENTROPY_BOUND_R); gl.uniform1f(u.uHalf, HALF);
  gl.uniform3fv(u.uBirdCenter, BIRD.center); gl.uniform1f(u.uBirdYaw, BIRD.yaw); gl.uniform1f(u.uBirdScale, BIRD.scale);
  gl.bindVertexArray(vaos[cur]);
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tfs[next]);
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.beginTransformFeedback(gl.POINTS);
  gl.drawArrays(gl.POINTS, 0, N);
  gl.endTransformFeedback();
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
  cur = next;
}

function render() {
  const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, aspect = W / H;
  matrizPerspectiva(proj, FOV_Y, aspect, 0.05, 500);
  gl.viewport(0, 0, W, H);
  gl.clearColor(HORIZON_COLOR[0], HORIZON_COLOR[1], HORIZON_COLOR[2], 1);
  gl.depthMask(true);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  gl.useProgram(progSky);
  const s = U.s;
  gl.uniform3f(s.uRight, view[0], view[4], view[8]); gl.uniform3f(s.uUp, view[1], view[5], view[9]); gl.uniform3f(s.uFwd, -view[2], -view[6], -view[10]);
  gl.uniform3fv(s.uSunDir, SUN_DIR); gl.uniform3fv(s.uSky, SKY_COLOR); gl.uniform3fv(s.uHorizon, HORIZON_COLOR);
  gl.uniform3fv(s.uGround, GROUND_COLOR); gl.uniform3fv(s.uSunColor, SUN_COLOR);
  gl.uniform1f(s.uTanHalf, Math.tan(FOV_Y / 2)); gl.uniform1f(s.uAspect, aspect);
  gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);

  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.useProgram(progRender);
  const r = U.r;
  gl.uniformMatrix4fv(r.uView, false, view); gl.uniformMatrix4fv(r.uProj, false, proj);
  gl.uniform3fv(r.uCamPos, cam.eye); gl.uniform3fv(r.uSunDir, SUN_DIR); gl.uniform3fv(r.uSunColor, SUN_COLOR);
  gl.uniform3fv(r.uSkyColor, SKY_COLOR); gl.uniform3fv(r.uHorizonColor, HORIZON_COLOR); gl.uniform3fv(r.uGroundColor, GROUND_COLOR);
  gl.uniform1f(r.uTime, S.time); gl.uniform1f(r.uFocus, cam.focus);
  gl.uniform1f(r.uDofRange, DOF_FOCUS_RANGE * Math.max(1, cam.focus / 10));
  gl.uniform1f(r.uDofMaxScale, DOF_MAX_SCALE);
  gl.uniform1f(r.uPointScale, H * proj[5] / 2);
  gl.uniform1f(r.uSizeComp, clamp(Math.sqrt(1e6 / N), 1, 2.2));
  gl.uniform1f(r.uHide, S.hide); gl.uniform1f(r.uMaxPoint, maxPointSize); gl.uniform1f(r.uFogDensity, FOG_DENSITY);
  gl.bindVertexArray(vaos[cur]);

  gl.depthMask(true); gl.disable(gl.BLEND);
  gl.uniform1i(r.uPass, 0);
  gl.drawArrays(gl.POINTS, 0, gen.opaqueCount);

  gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(progLines);
  gl.uniformMatrix4fv(U.l.uView, false, view); gl.uniformMatrix4fv(U.l.uProj, false, proj);
  const dirs = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]], off = new Float32Array(12);
  dirs.forEach((d, i) => { off[i * 3] = d[0] * MATRIX_SPLIT_DISTANCE * S.split; off[i * 3 + 2] = d[2] * MATRIX_SPLIT_DISTANCE * S.split; });
  gl.uniform3fv(U.l.uOff, off);
  gl.uniform4f(U.l.uColor, 0.92, 0.96, 1.0, (0.05 + 0.3 * S.split) * (S.phase === 3 && phaseT() > ENTROPY_HOLD ? 0.3 : 1));
  gl.bindVertexArray(lineVao); gl.drawArrays(gl.LINES, 0, lineCount);

  gl.useProgram(progRender);
  gl.uniform1i(r.uPass, 1);
  gl.bindVertexArray(vaos[cur]);
  gl.drawArrays(gl.POINTS, gen.opaqueCount, N - gen.opaqueCount);

  gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}

/* ════════════════════════════════════════════════════════════════════════════
 * 12. HUD, CARREGAMENTO E CICLO DE VIDA p5
 * ════════════════════════════════════════════════════════════════════════════*/
let hudTick = 0, fpsAvg = 60;
function showError(msg) {
  let l = document.getElementById('loading');
  if (!l) {
    l = document.createElement('div');
    l.id = 'loading';
    l.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#070b10;color:#ffb4b4;z-index:20;padding:20px;';
    document.body.appendChild(l);
  }
  l.style.display = 'flex';
  l.innerHTML = '<div class="err">' + msg + '</div>';
}
function updateLoading() {
  const pct = (gen.i / N) * 100, g = GROUPS[Math.min(gen.gi, GROUPS.length - 1)];
  const bar = document.getElementById('loadBar');
  const txt = document.getElementById('loadText');
  if (bar) bar.style.width = pct.toFixed(1) + '%';
  if (txt) txt.textContent = `Gerando ${g.name}… ${pct.toFixed(0)}%  (${gen.i.toLocaleString('pt-BR')} / ${N.toLocaleString('pt-BR')})`;
}
function updateHUD(dt) {
  fpsAvg = mix(fpsAvg, 1 / Math.max(dt, 1e-3), 0.05);
  if (++hudTick % 10) return;
  const t = phaseT();
  let name = PHASE_NAMES[S.phase];
  if (S.phase === 3) name += t < ENTROPY_HOLD ? ' · contemplação' : ' · dispersão';
  const hp = document.getElementById('hudPhase');
  const hb = document.getElementById('hudBar');
  const hi = document.getElementById('hudInfo');
  if (hp) hp.textContent = name;
  if (hb) hb.style.width = (t * 100).toFixed(1) + '%';
  if (hi) hi.textContent = `${fpsAvg.toFixed(0)} FPS · ${N.toLocaleString('pt-BR')} partículas · ${cam.auto ? shotFor(S.phase, t).toLowerCase() : 'manual'}`;
}
function resize() {
  if (!cvs) return;
  const dpr = Math.min(window.devicePixelRatio || 1, PIXEL_RATIO_MAX);
  cvs.width = Math.floor(window.innerWidth * dpr); cvs.height = Math.floor(window.innerHeight * dpr);
  cvs.style.width = window.innerWidth + 'px'; cvs.style.height = window.innerHeight + 'px';
}

function setup() {
  try {
    noCanvas();
    noiseSeed(SEED); noiseDetail(1, 0.5);
    if (!initGL()) { noLoop(); return; }
    cvs.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      showError('Contexto WebGL2 perdido (memória de vídeo insuficiente para ' + N.toLocaleString('pt-BR') + ' partículas).');
      noLoop();
    });
    resize(); initInput();
    prepareGeneration();
  } catch (err) {
    showError('Erro no setup():<br><pre>' + (err.stack || err) + '</pre>');
    noLoop();
  }
}

function draw() {
  try {
    if (!gl || !progUpdate) return;
    const dt = Math.min(deltaTime / 1000, 0.1);
    if (!S.ready) {
      const done = stepGeneration(GEN_BUDGET_MS);
      updateLoading();
      if (done) {
        uploadBuffers(); buildShots();
        S.ready = true; S.time = 0; cam.lastUser = -1e9;
        const l = document.getElementById('loading');
        if (l) l.style.display = 'none';
      }
      return;
    }
    S.time += dt;
    if (!S.paused) advancePhase(dt);
    computePhaseUniforms();
    updateCamera(dt);
    simulate(dt);
    render();
    updateHUD(dt);
  } catch (err) {
    showError('Erro no draw():<br><pre>' + (err.stack || err) + '</pre>');
    noLoop();
  }
}

function windowResized() { resize(); }