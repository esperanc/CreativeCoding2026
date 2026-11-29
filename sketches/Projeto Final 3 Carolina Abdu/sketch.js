// Sistema em 60 Hz — simulação didática de um sistema elétrico em 2D.
// Modelo: o balanço geração-carga move a frequência; as usinas são agentes que reagem;
// o fluxo nas linhas vem de uma aproximação DC.
// 3ª entrega: eólica e bateria, cenários, relevo e nuvens que se movem, brilho por shader,
// persistência do osciloscópio, zumbido que acompanha a frequência e mensagens didáticas.

const CW = 1280, CH = 800;
const HEAD = { x: 20, y: 10, w: 1240, h: 46 };
const MAP = { x: 20, y: 66, w: 760, h: 570 };
const SCOPE = { x: 796, y: 66, w: 464, h: 300 };
const CHART = { x: 796, y: 378, w: 464, h: 258 };
const BOT = { x: 20, y: 648, w: 1240, h: 140 };
const COL = { hid: '#4aa3ff', sol: '#ffd23f', win: '#3fe0c5', bat: '#b48cff', ta: '#a89d8c', tb: '#ff9a3c', tc: '#ff4d4d' };

// ---------- rede ----------
const BUS = [
  { n: 'Norte', x: 110, y: 160 }, { n: 'Planalto', x: 400, y: 95 }, { n: 'Centro', x: 390, y: 320 },
  { n: 'Cidade', x: 650, y: 235 }, { n: 'Indústria', x: 210, y: 480 }, { n: 'Litoral', x: 620, y: 480 },
];
BUS.forEach((b) => { b.x += 15; b.y += MAP.y - 20; });
const LINES = [
  [0, 2, 450], [1, 2, 400], [2, 3, 550], [2, 4, 350], [2, 5, 350],
  [3, 5, 300], [4, 5, 300], [0, 4, 300], [1, 3, 300],
].map(([a, b, cap]) => ({ a, b, cap, flow: 0, load: 0, phase: Math.random(), heat: 0, out: false, outT: 0 }));
const LOADSHARE = { 3: 0.45, 4: 0.30, 5: 0.25 };

// ---------- usinas (agentes) ----------
const mk = (o) => Object.assign({ out: 0, set: 0, state: 'off', timer: 0, fault: 0, dx: 0, dy: 0 }, o);
const HID = mk({ id: 'hid', name: 'Hidrelétrica', bus: 0, cap: 600, ramp: 150, kd: 500, state: 'on', out: 300, col: COL.hid });
const SOL = mk({ id: 'sol', name: 'Solar', bus: 1, cap: 450, ramp: 400, kd: 0, state: 'on', col: COL.sol });
const WIN = mk({ id: 'win', name: 'Eólica', bus: 5, cap: 300, ramp: 200, kd: 0, state: 'on', dx: -125, dy: 55, col: COL.win });
const BAT = mk({ id: 'bat', name: 'Bateria', bus: 3, cap: 200, ramp: 2000, kd: 900, state: 'on', dx: 55, dy: 95, col: COL.bat, soc: 0.5 });
const TA = mk({ id: 'ta', name: 'Térmica A', bus: 2, cap: 400, pmin: 100, ramp: 30, kd: 200, dx: 70, dy: 10, startT: 8, onTh: 320, offTh: 260, col: COL.ta, state: 'on', out: 100 });
const TB = mk({ id: 'tb', name: 'Térmica B', bus: 4, cap: 300, pmin: 80, ramp: 50, kd: 150, dx: 120, dy: 44, startT: 5, onTh: 850, offTh: 700, col: COL.tb });
const TC = mk({ id: 'tc', name: 'Turbina de pico', bus: 5, cap: 250, pmin: 40, ramp: 90, kd: 100, dx: 75, dy: 44, startT: 3, onTh: 1050, offTh: 880, col: COL.tc });
const THERMALS = [TA, TB, TC];
const UNITS = [HID, SOL, WIN, BAT, TA, TB, TC];
const HYDRO_MIN = 60, RES_CAP = 12000, BAT_E = 5000;   // BAT_E: energia da bateria em MW·s simulados
let INFLOW = 300;

// ---------- cenários ----------
const SCN = {
  comum: { name: 'Dia comum', icon: '☀', extra: 0, res: 0.75, inflow: 300, windK: 1, heatK: 0 },
  calor: { name: 'Onda de calor', icon: '🔥', extra: 15, res: 0.6, inflow: 260, windK: 0.55, heatK: 1 },
  seca: { name: 'Seca', icon: '🏜', extra: 0, res: 0.06, inflow: 110, windK: 1, heatK: 0 },
};

// ---------- mensagens didáticas ----------
const TEACH = {
  freqLow: 'A frequência caiu: a carga ficou maior que a geração. As usinas sobem a potência sozinhas (controle primário) e a bateria responde quase na hora.',
  freqHigh: 'A frequência subiu: sobra geração. As usinas reduzem a potência até o equilíbrio voltar.',
  start: 'Uma térmica está partindo. Ela leva alguns segundos para sincronizar, por isso o operador a liga antes, olhando a previsão de demanda.',
  shed: 'Corte de carga: abaixo de 59,4 Hz, relés desligam parte dos consumidores para salvar o resto do sistema.',
  spill: 'Vertimento: falta demanda, e a hidrelétrica deixa a água passar pelo vertedouro sem gerar energia.',
  curtail: 'Geração limitada: há sol e vento sobrando, mas ninguém para consumir. A bateria aproveita parte dessa energia.',
  lineOut: 'Contingência: sem a linha, a potência busca outros caminhos (leis de Kirchhoff) e pode sobrecarregar as vizinhas.',
  cascade: 'Efeito cascata: uma linha sobrecarregada desarma e empurra ainda mais fluxo para as outras.',
  unitTrip: 'Falha de usina: a perda súbita de geração derruba a frequência. A reserva girante e a bateria seguram o tranco.',
  cloud: 'Nuvem sobre a solar: a geração cai em segundos e as outras fontes precisam compensar.',
  calm: 'Calmaria: o vento parou e a eólica perdeu quase toda a geração.',
  batCharge: 'A bateria carrega com a sobra de sol do meio-dia...',
  batDis: '...e descarrega no pico da noite: achata a rampa da curva do pato e evita ligar térmicas caras.',
  duck: 'Fim da tarde: a solar some justo quando a cidade volta para casa. É a rampa da curva do pato.',
  dry: 'Seca: com o reservatório quase vazio, a hidrelétrica só pode gerar o que chega de água. As térmicas assumem.',
};

// ---------- estado ----------
let t = 5.5, mode = 'dia', scn = 'comum';
let df = 0, shed = 0, bias = 0, Dm = 0, D = 0, G = 0;
let res = 0.75, spill = 0, curtail = 0, solAvail = 0, winAvail = 0, hMaxNow = 600;
let windNow = 0.5, calmF = 1, windK = 1, heatK = 0;
let extra = 0, spikeT = 0, spikeMag = 200, calmT = 0, speed = 1, diff = 2;
let hist = new Array(240).fill(null), fh = [];
let events = [], scopePhase = 0, shedOn = false, windAng = 0;
let clouds = [];
let stoch = false, prot = false, batOn = true;
let surv = 0, best = 0, cuts = 0, nFaultU = 0, nFaultL = 0;
let tip = null, tipCd = {};
let bg, scopeG, glowG, glowSh, glowMode = 'shader', audio = null, FONT = 'system-ui';
let sExtra, sTime, sSpeed, sDiff;
const UI = {};

function sunProfile(h) { return h < 6 || h > 18 ? 0 : pow(sin(PI * (h - 6) / 12), 1.3); }
function demandProfile(h) {
  const g = (m, w) => exp(-pow((h - m) / w, 2)) + exp(-pow((h + 24 - m) / w, 2)) + exp(-pow((h - 24 - m) / w, 2));
  return 240 + 260 * g(7.5, 1.6) + 260 * g(13, 3) + 760 * g(19.5, 1.8) + heatK * 320 * g(15.5, 3);
}
function windBase(h) { return constrain(windK * (0.42 + 0.28 * cos(TWO_PI * (h - 2) / 24)), 0, 1); }
function logEv(txt) { events.unshift({ txt, at: millis() }); events.length = min(events.length, 6); }
function teach(k) {
  const now = millis();
  if (tipCd[k] && now - tipCd[k] < 30000) return;
  tipCd[k] = now; tip = { txt: TEACH[k], at: now };
}

// ---------- contingência e eventos aleatórios ----------
function lineName(l) { return BUS[l.a].n + '–' + BUS[l.b].n; }
// a rede continua conexa sem a linha `skip`? (evita ilhamento, que tornaria o fluxo DC singular)
function connectedWithout(skip) {
  const seen = new Set([0]), q = [0];
  while (q.length) {
    const b = q.pop();
    for (const l of LINES) {
      if (l === skip || l.out) continue;
      const o = l.a === b ? l.b : l.b === b ? l.a : -1;
      if (o >= 0 && !seen.has(o)) { seen.add(o); q.push(o); }
    }
  }
  return seen.size === BUS.length;
}
function tripLine(l, secs, why) {
  if (l.out || !connectedWithout(l)) return false;
  l.out = true; l.outT = secs; l.heat = 0;
  logEv(why + ': linha ' + lineName(l)); nFaultL++;
  teach(why.startsWith('Sobrecarga') ? 'cascade' : 'lineOut');
  return true;
}
function restoreLine(l) { l.out = false; l.outT = 0; l.heat = 0; logEv('Linha ' + lineName(l) + ' religada'); }
function tripUnit(u, secs) {
  u.fault = secs; u.out = 0; u.set = 0;
  if (u.id !== 'hid') u.state = 'off';
  logEv('Falha: ' + u.name + ' desligou'); nFaultU++; teach('unitTrip');
}
function randomEvents(dt) {
  if (!stoch) return;
  const k = [0, 0.6, 1, 1.7][diff];                       // dificuldade multiplica a taxa de eventos
  const r = (mean) => Math.random() < dt * k / mean;      // evento de Poisson, intervalo médio em segundos
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (r(45)) {
    const c = [HID, ...THERMALS].filter((u) => u.out > 20 && !u.fault);
    if (c.length) tripUnit(pick(c), 20 + Math.random() * 20);
  }
  if (r(40) && !LINES.some((l) => l.out)) tripLine(pick(LINES), 20 + Math.random() * 20, 'Falha');
  if (r(30) && spikeT <= 0) { spikeMag = 100 + Math.random() * 250; spikeT = 9; logEv('Pico de demanda +' + round(spikeMag) + ' MW'); }
  if (r(35) && !clouds.some((c) => c.tgt)) { spawnCloud(0.4 + Math.random() * 0.5, true); logEv('Nuvem se aproximando da solar'); }
  if (r(50) && calmT <= 0) { calmT = 12 + Math.random() * 10; logEv('Calmaria: o vento parou'); teach('calm'); }
}
function firePeak() { spikeMag = 200; spikeT = 9; logEv('Pico de demanda +200 MW'); }
function fireCloud() { spawnCloud(0.75, true); logEv('Nuvem se aproximando da solar'); }
function fireLine() {
  const l = LINES.filter((x) => !x.out).sort((a, b) => b.load - a.load).find((x) => connectedWithout(x));
  if (l) tripLine(l, Infinity, 'Contingência N-1');
}
function toggleStoch() {
  stoch = !stoch;
  if (stoch) { prot = true; surv = best = cuts = nFaultU = nFaultL = 0; logEv('Caso estocástico: o imprevisto começa'); }
}
function toggleMode() { mode = mode === 'dia' ? 'livre' : 'dia'; }

// ---------- nuvens (movem-se com o vento e sombreiam de fato a solar) ----------
function spawnCloud(k, tgt, x0) {
  const S = BUS[SOL.bus], r = tgt ? 95 + Math.random() * 30 : 45 + Math.random() * 45;
  const c = {
    x: x0 ?? (tgt ? S.x - 225 : MAP.x - r * 1.4),
    y: tgt ? S.y - 45 + (Math.random() - 0.5) * 30 : MAP.y + 30 + Math.random() * (MAP.h - 80),
    r, k, tgt, fade: x0 === undefined ? 0 : 1, v: tgt ? 0.75 : 1, blobs: [],
  };
  for (let i = 0; i < 8; i++) c.blobs.push([(Math.random() - 0.5) * r * 1.3, (Math.random() - 0.5) * r * 0.4, r * (0.32 + Math.random() * 0.3)]);
  clouds.push(c);
}
function updateClouds(dt) {
  const vx = 16 + 50 * windNow;
  for (const c of clouds) { c.x += vx * c.v * dt; c.fade = min(1, c.fade + dt / 1.5); }
  clouds = clouds.filter((c) => c.x - c.r * 1.6 < MAP.x + MAP.w);
  if (clouds.filter((c) => !c.tgt).length < 3 && Math.random() < dt / 5) spawnCloud(0.1 + Math.random() * 0.08, false);
}

// ---------- reinício e cenários ----------
function resetSim() {
  const S = SCN[scn];
  t = 5.5; mode = 'dia'; df = shed = bias = spill = curtail = 0;
  res = S.res; INFLOW = S.inflow; windK = S.windK; heatK = S.heatK;
  spikeT = calmT = 0; calmF = 1; shedOn = false;
  Object.assign(HID, { state: 'on', out: 300, set: 0, fault: 0 });
  Object.assign(SOL, { out: 0, set: 0, fault: 0 });
  Object.assign(WIN, { out: 0, set: 0, fault: 0 });
  Object.assign(BAT, { out: 0, set: 0, fault: 0, soc: 0.5 });
  Object.assign(TA, { state: 'on', out: 100, set: 0, timer: 0, fault: 0 });
  for (const u of [TB, TC]) Object.assign(u, { state: 'off', out: 0, set: 0, timer: 0, fault: 0 });
  for (const l of LINES) Object.assign(l, { out: false, outT: 0, heat: 0, flow: 0, load: 0 });
  hist.fill(null); fh = []; events = []; tip = null; tipCd = {};
  clouds = clouds.filter((c) => !c.tgt);
  surv = best = cuts = nFaultU = nFaultL = 0;
  Dm = D = demandProfile(t);
  if (sTime) sTime.value(t);
  logEv('Cenário: ' + S.name);
}
function applyScenario(k) { scn = k; sExtra.value(SCN[k].extra); resetSim(); }

// ---------- som: zumbido de 120 Hz (2 × 60 Hz) cujo tom segue a frequência ----------
function toggleSound() {
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g1 = ctx.createGain(), g2 = ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'sine'; g1.gain.value = 0.3; g2.gain.value = 0.7;
    o1.connect(g1); g1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(out); out.connect(ctx.destination);
    o1.start(); o2.start();
    audio = { ctx, out, o1, o2, lp, on: false };
  }
  audio.on = !audio.on;
  audio.ctx.resume();
}
function updateSound() {
  if (!audio) return;
  const now = audio.ctx.currentTime, f = 120 * (1 + df * 0.3);   // desvio exagerado para ficar audível
  audio.o1.frequency.setTargetAtTime(f, now, 0.05);
  audio.o2.frequency.setTargetAtTime(f, now, 0.05);
  audio.lp.frequency.setTargetAtTime(500 + 1500 * min(1, abs(df)), now, 0.1);
  audio.out.gain.setTargetAtTime(audio.on ? 0.05 + (shedOn ? 0.04 : 0) : 0, now, 0.08);
}

// ---------- brilho por shader (desfoque gaussiano numa camada só com o que deve brilhar) ----------
const GLOW_FS = `precision highp float;
varying vec2 vTexCoord;
uniform sampler2D tex0;
uniform vec2 texelSize;
void main() {
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (int i = -4; i <= 4; i++) {
    for (int j = -4; j <= 4; j++) {
      float w = exp(-float(i * i + j * j) / 9.0);
      acc += texture2D(tex0, vTexCoord + vec2(float(i), float(j)) * texelSize * 1.7) * w;
      wsum += w;
    }
  }
  gl_FragColor = acc / wsum * 1.3;
}`;
const GS = 0.5;   // a camada de brilho tem metade da resolução (mais leve e mais difusa)
function setupGlow() {
  try {
    glowG = createGraphics(CW * GS, CH * GS, WEBGL); glowG.pixelDensity(1);
    glowSh = glowG.createFilterShader(GLOW_FS);
  } catch (e) { glowFallback(e); }
}
function glowFallback(e) {
  console.warn('Shader de brilho indisponível; usando o desfoque do canvas.', e);
  glowMode = 'css'; glowG = createGraphics(CW * GS, CH * GS); glowG.pixelDensity(1);
}
function glowBegin() { glowG.clear(); glowG.push(); if (glowMode === 'shader') glowG.translate(-glowG.width / 2, -glowG.height / 2); }
function glowEnd() {
  glowG.pop();
  if (glowMode === 'shader') { try { glowG.filter(glowSh); } catch (e) { glowFallback(e); return; } }
  push(); blendMode(ADD);
  if (glowMode === 'css') drawingContext.filter = 'blur(5px)';
  image(glowG, 0, 0, CW, CH);
  drawingContext.filter = 'none'; blendMode(BLEND); pop();
}
function gLine(x1, y1, x2, y2, w, c, a) { glowG.stroke(c[0], c[1], c[2], a); glowG.strokeWeight(w * GS); glowG.line(x1 * GS, y1 * GS, x2 * GS, y2 * GS); }
function gCircle(x, y, d, c, a) { glowG.noStroke(); glowG.fill(c[0], c[1], c[2], a); glowG.circle(x * GS, y * GS, d * GS); }

// ---------- setup ----------
function setup() {
  injectStyle();
  const c = createCanvas(CW, CH);
  if (select('#cv')) c.parent('cv');
  if (document.fonts) document.fonts.load('600 12px Inter').then((f) => { if (f.length) FONT = 'Inter'; }).catch(() => {});
  buildTerrain();
  scopeG = createGraphics(SCOPE.w - 28, 124); scopeG.pixelDensity(1); scopeG.background(5, 11, 9);
  setupGlow();
  buildControls();
  for (let i = 0; i < 3; i++) spawnCloud(0.1 + Math.random() * 0.08, false, MAP.x + 80 + i * 240 + Math.random() * 80);
  applyScenario('comum');
}

// relevo com ruído (aula 4): curvas de nível, sombreamento e um pedaço de mar a sudeste
function buildTerrain() {
  const W = MAP.w, H = MAP.h, E = new Float32Array(W * H), SEA = new Float32Array(W * H);
  noiseSeed(7); noiseDetail(4, 0.5);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    E[y * W + x] = noise(x * 0.006, y * 0.006) * 0.75 + (1 - v) * 0.22 + (1 - u) * 0.08;
    SEA[y * W + x] = u + v + (noise(x * 0.01 + 50, y * 0.01) - 0.5) * 0.25 - 1.84;
  }
  bg = createGraphics(W, H); bg.pixelDensity(1); bg.loadPixels();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, e = E[i], sea = SEA[i];
    let r, g, b;
    if (sea > 0) {
      const d = constrain(sea * 4, 0, 1);
      r = 16 - 8 * d; g = 38 - 14 * d; b = 64 - 12 * d;
      if (sea < 0.015) { r += 40; g += 52; b += 50; }
    } else {
      const k = constrain((e - 0.25) / 0.65, 0, 1);
      r = lerp(20, 56, k); g = lerp(38, 60, k); b = lerp(36, 54, k);
      const e2 = E[min(H - 1, y + 2) * W + min(W - 1, x + 2)];
      const sh = constrain((e - e2) * 900, -14, 14);              // luz vinda do noroeste
      r += sh; g += sh; b += sh;
      if ((e * 16) % 1 < 0.07) { r += 14; g += 18; b += 16; }     // curvas de nível
      if (sea > -0.03) { r += 22; g += 18; b += 6; }              // faixa de areia
    }
    const p = 4 * i;
    bg.pixels[p] = r; bg.pixels[p + 1] = g; bg.pixels[p + 2] = b; bg.pixels[p + 3] = 255;
  }
  bg.updatePixels();
  bg.noStroke(); bg.fill(120, 160, 200, 90); bg.textSize(11); bg.textAlign(CENTER, CENTER); bg.textStyle(ITALIC);
  bg.text('o c e a n o', W - 52, H - 16);
  bg.fill(170, 180, 160, 60); bg.text('s e r r a', 240, 40);
}

function injectStyle() {
  const ln = document.createElement('link');
  ln.rel = 'stylesheet'; ln.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap';
  document.head.appendChild(ln);
  const st = document.createElement('style');
  st.textContent = `html,body{margin:0;background:#0a0d13;color:#cfd8e3;font:14px Inter,system-ui,sans-serif}
  canvas{display:block;margin:10px auto 0;max-width:100%;max-height:calc(100vh - 150px);width:auto!important;height:auto!important;border-radius:14px}
  #ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch;justify-content:center;padding:10px 12px 4px;max-width:1280px;margin:0 auto}
  .grp{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;background:#121826;border:1px solid #232e45;border-radius:12px}
  .grp .t{font-size:10px;font-weight:700;letter-spacing:.1em;color:#7b88a1;text-transform:uppercase;margin-right:2px}
  #ctl button{background:#1a2334;color:#d7e0ec;border:1px solid #2e3b55;border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;font-size:13px;transition:background .15s,border-color .15s}
  #ctl button:hover{background:#22304a;border-color:#4a6390}
  #ctl button.on{background:#183656;border-color:#4aa3ff;color:#fff}
  #ctl label{display:flex;align-items:center;gap:6px;font-size:13px;color:#aab6c8}
  #ctl input[type=range]{accent-color:#4aa3ff;width:100px}
  #keys{text-align:center;font-size:12px;color:#66738b;padding:4px 12px 12px}
  #keys b{color:#9aa8c0;font-weight:600;background:#161e2d;border:1px solid #283450;border-radius:4px;padding:0 5px}`;
  document.head.appendChild(st);
}

function buildControls() {
  let ctl = select('#ctl');
  if (!ctl) { ctl = createDiv(); ctl.id('ctl'); }
  const grp = (title) => { const g = createDiv(); g.parent(ctl); g.elt.className = 'grp'; const s = createSpan(title); s.parent(g); s.elt.className = 't'; return g; };
  const btn = (g, txt, fn, k) => { const b = createButton(txt); b.parent(g); b.mousePressed(fn); if (k) b.elt.title = 'Atalho: ' + k; return b; };
  const sld = (g, txt, a, b, v, s) => { const l = createElement('label', txt); l.parent(g); const x = createSlider(a, b, v, s); x.parent(l); return x; };

  const g1 = grp('Dia');
  UI.mode = btn(g1, '', toggleMode, 'espaço');
  btn(g1, '↺ Reiniciar', resetSim, 'R');
  sTime = sld(g1, 'Hora', 0, 24, t, 0.05);
  sTime.input(() => { mode = 'livre'; t = sTime.value(); });
  sSpeed = sld(g1, 'Velocidade', 0.5, 4, 1, 0.1);

  const g2 = grp('Cenários');
  UI.scn = {};
  Object.entries(SCN).forEach(([k, s], i) => { UI.scn[k] = btn(g2, s.icon + ' ' + s.name, () => applyScenario(k), String(i + 1)); });

  const g3 = grp('Eventos');
  btn(g3, '⚡ Pico +200 MW', firePeak, 'P');
  btn(g3, '☁ Nuvem', fireCloud, 'N');
  btn(g3, '✂ Derrubar linha', fireLine, 'L');
  sExtra = sld(g3, 'Demanda extra %', -30, 60, 0, 1);

  const g4 = grp('Sistema');
  UI.bat = btn(g4, '', () => { batOn = !batOn; }, 'B');
  UI.prot = btn(g4, '', () => { prot = !prot; }, 'F');
  UI.stoch = btn(g4, '', toggleStoch, 'E');
  sDiff = sld(g4, 'Dificuldade', 1, 3, 2, 1);
  UI.sound = btn(g4, '', toggleSound, 'S');

  const k = createDiv('Atalhos: <b>espaço</b> rodar/parar o dia · <b>1</b> <b>2</b> <b>3</b> cenários · <b>P</b> pico · <b>N</b> nuvem · <b>L</b> derrubar linha · ' +
    '<b>E</b> estocástico · <b>B</b> bateria · <b>F</b> proteção · <b>S</b> som · <b>R</b> reiniciar · clique numa linha do mapa para derrubá-la ou religá-la');
  k.id('keys');
}
function setBtn(b, txt, on) {
  if (b._t !== txt) { b.html(txt); b._t = txt; }
  b.elt.classList.toggle('on', !!on);
}

function keyPressed() {
  const k = (key || '').toLowerCase();
  if (k === ' ') { toggleMode(); return false; }
  const acts = {
    p: firePeak, n: fireCloud, l: fireLine, e: toggleStoch, s: toggleSound, r: resetSim,
    b: () => { batOn = !batOn; }, f: () => { prot = !prot; },
    1: () => applyScenario('comum'), 2: () => applyScenario('calor'), 3: () => applyScenario('seca'),
  };
  if (acts[k]) { acts[k](); return false; }
}

function mousePressed() {
  if (mouseX < MAP.x || mouseX > MAP.x + MAP.w || mouseY < MAP.y || mouseY > MAP.y + MAP.h) return;
  let hit = null, dmin = 10;
  for (const l of LINES) {
    const A = BUS[l.a], B = BUS[l.b], dx = B.x - A.x, dy = B.y - A.y;
    const u = constrain(((mouseX - A.x) * dx + (mouseY - A.y) * dy) / (dx * dx + dy * dy), 0, 1);
    const d = dist(mouseX, mouseY, A.x + u * dx, A.y + u * dy);
    if (d < dmin) { dmin = d; hit = l; }
  }
  if (!hit) return;
  if (hit.out) restoreLine(hit);
  else if (!tripLine(hit, Infinity, 'Contingência')) logEv('Linha ' + lineName(hit) + ' é essencial (ilharia a rede)');
}

// ---------- simulação ----------
function dcFlows(P) {
  const n = BUS.length, slack = 2, ix = [0, 1, 3, 4, 5];
  const B = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const l of LINES) {
    if (l.out) { l.flow = 0; l.load = 0; continue; }
    const b = 300 / dist(BUS[l.a].x, BUS[l.a].y, BUS[l.b].x, BUS[l.b].y);
    B[l.a][l.a] += b; B[l.b][l.b] += b; B[l.a][l.b] -= b; B[l.b][l.a] -= b;
    l.b_ = b;
  }
  const A = ix.map((i) => [...ix.map((j) => B[i][j]), P[i]]);
  const m = ix.length;
  for (let c = 0; c < m; c++) {
    let p = c;
    for (let r = c + 1; r < m; r++) if (abs(A[r][c]) > abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = c + 1; r < m; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k <= m; k++) A[r][k] -= f * A[c][k];
    }
  }
  const th = new Array(n).fill(0);
  for (let r = m - 1; r >= 0; r--) {
    let s = A[r][m];
    for (let k = r + 1; k < m; k++) s -= A[r][k] * th[ix[k]];
    th[ix[r]] = s / A[r][r];
  }
  for (const l of LINES) { if (l.out) continue; l.flow = l.b_ * (th[l.a] - th[l.b]); l.load = abs(l.flow) / l.cap; }
}

function simStep(dt) {
  if (mode === 'dia') { t = (t + 0.2 * speed * dt) % 24; sTime.value(t); }
  extra = sExtra.value(); speed = sSpeed.value(); diff = sDiff.value();
  randomEvents(dt);
  for (const u of UNITS) if (u.fault > 0) { u.fault -= dt; if (u.fault <= 0) { u.fault = 0; logEv(u.name + ' reparada'); } }
  spikeT = max(0, spikeT - dt); calmT = max(0, calmT - dt);
  const spike = spikeMag * constrain(min(9 - spikeT, spikeT) / 0.6, 0, 1) * (spikeT > 0 ? 1 : 0);

  // vento e nuvens: a sombra de cada nuvem sobre a usina define quanto a solar perde
  calmF += ((calmT > 0 ? 0.08 : 1) - calmF) * min(1, dt / 2.5);
  windNow = constrain(windBase(t) + 0.3 * (noise(millis() * 0.00012, 9) - 0.5), 0, 1) * calmF;
  updateClouds(dt);
  const S = BUS[SOL.bus];
  let cover = 0;
  for (const c of clouds) cover = max(cover, c.k * c.fade * constrain((c.r * 0.95 - dist(c.x + 25, c.y + 45, S.x, S.y)) / (c.r * 0.5), 0, 1));
  const cloud = 1 - cover;
  if (cover > 0.3 && sunProfile(t) > 0.1) teach('cloud');

  // demanda e medição (com atraso: é isso que gera erro de previsão)
  D = demandProfile(t) * (1 + extra / 100) + spike + (noise(millis() * 0.002) - 0.5) * 24;
  Dm += (D - Dm) * dt / 1.5;

  // despacho: renováveis primeiro; a bateria guarda a sobra e devolve no pico da carga líquida
  solAvail = SOL.cap * sunProfile(t) * cloud;
  winAvail = WIN.cap * windNow;
  const sumPmin = THERMALS.reduce((s, u) => s + (u.state === 'on' ? u.pmin : 0), 0);
  const floor0 = HYDRO_MIN + sumPmin;
  const surplus = solAvail + winAvail - (Dm - floor0), net = Dm - solAvail - winAvail;
  let batSet = 0;
  if (batOn && !BAT.fault) {
    if (surplus > 0 && BAT.soc < 0.98) batSet = -min(BAT.cap, surplus);
    else if (net > 700 && BAT.soc > 0.05) batSet = min(BAT.cap, net - 700);
  }
  WIN.set = min(winAvail, max(0, Dm - floor0 - batSet));
  SOL.set = min(solAvail, max(0, Dm - floor0 - batSet - WIN.set));
  curtail = solAvail - SOL.set + winAvail - WIN.set;

  // programação com antecedência (previsão de ~2 h simuladas) para partir usinas a tempo
  const hF = (t + 1.8) % 24;
  const batF = batOn && !BAT.fault ? BAT.cap * min(1, BAT.soc * 2.5) : 0;
  const needF = max(0, demandProfile(hF) * (1 + extra / 100) + spike - SOL.cap * sunProfile(hF) * cloud - WIN.cap * windBase(hF) * calmF - batF);
  const need = max(0, Dm + bias - SOL.out - WIN.out - BAT.out);
  const lostCap = UNITS.reduce((s, u) => s + (u.fault > 0 ? u.cap : 0), 0);   // reserva para o imprevisto
  const commitNeed = max(need, needF) + lostCap;
  for (const u of THERMALS) {
    if (u.state === 'off' && !u.fault && commitNeed > u.onTh) { u.state = 'start'; u.timer = u.startT; logEv(u.name + ' partindo (' + u.startT + ' s)'); teach('start'); }
    else if (u.state === 'on' && commitNeed < u.offTh) { u.state = 'stop'; logEv(u.name + ' desligando'); }
  }
  let base = 0;
  for (const u of THERMALS) {
    if (u.state === 'on') { u.set = u.pmin; base += u.pmin; }
    else if (u.state === 'stop') { u.set = 0; base += u.out; }
    else u.set = 0;
  }
  const hMax = HID.fault > 0 ? 0 : res < 0.03 ? INFLOW : HID.cap;
  hMaxNow = hMax;
  HID.set = constrain(need - base, HYDRO_MIN, hMax);
  let left = need - base - HID.set;
  for (const u of THERMALS) if (u.state === 'on' && left > 0) { const a = min(left, u.cap - u.pmin); u.set += a; left -= a; }

  // controle primário (droop) e rampas
  const move = (u, tgt) => { u.out += constrain(tgt - u.out, -u.ramp * dt, u.ramp * dt); };
  move(SOL, SOL.set); move(WIN, WIN.set);
  move(HID, constrain(HID.set - HID.kd * df, 0, hMax));
  for (const u of THERMALS) {
    if (u.state === 'start') { u.out = 0; u.timer -= dt; if (u.timer <= 0) { u.state = 'on'; logEv(u.name + ' em operação'); } }
    else if (u.state === 'on') move(u, constrain(u.set - u.kd * df, 0, u.cap));
    else if (u.state === 'stop') { move(u, 0); if (u.out < 0.5) { u.out = 0; u.state = 'off'; } }
  }
  let bt = batOn && !BAT.fault ? constrain(batSet - BAT.kd * df, -BAT.cap, BAT.cap) : 0;
  if (BAT.soc <= 0.01) bt = min(bt, 0);
  if (BAT.soc >= 0.995) bt = max(bt, 0);
  move(BAT, bt);
  BAT.soc = constrain(BAT.soc - BAT.out * dt / BAT_E, 0, 1);
  if (BAT.out < -60) teach('batCharge');
  if (BAT.out > 60 && sunProfile(t) < 0.2) teach('batDis');

  // reservatório e vertimento
  const prevSpill = spill;
  res += (INFLOW - HID.out) / RES_CAP * dt;
  spill = 0;
  if (res >= 1) { res = 1; spill = max(0, INFLOW - HID.out); }
  res = max(0, res);
  if (spill > 20 && prevSpill <= 20) { logEv('Hidrelétrica vertendo água: demanda baixa'); teach('spill'); }
  if (curtail > 30 && SOL.out > 0 && frameCount % 120 === 0) { logEv('Geração renovável limitada: sobra energia'); teach('curtail'); }
  if (scn === 'seca' && res < 0.04) teach('dry');
  if (mode === 'dia' && t > 16.3 && t < 17.6) teach('duck');

  // frequência (equação de oscilação simplificada)
  if (df < -0.6) shed = min(0.25, shed + 0.3 * dt);
  else if (60 + df > 59.8) shed = max(0, shed - 0.05 * dt);
  if (shed > 0.01 && !shedOn) { logEv('Corte de carga: frequência abaixo de 59,4 Hz'); cuts++; teach('shed'); }
  shedOn = shed > 0.01;
  if (stoch) { surv = shedOn ? 0 : surv + dt; best = max(best, surv); }
  const Deff = D * (1 - shed);
  G = UNITS.reduce((s, u) => s + u.out, 0);
  const imb = G - Deff - 80 * df;
  df = constrain(df + imb / 500 * dt, -3, 3);
  if (df < -0.25) teach('freqLow'); else if (df > 0.25) teach('freqHigh');

  // fluxo nas linhas
  const P = new Array(BUS.length).fill(0);
  for (const u of UNITS) P[u.bus] += u.out;
  for (const k in LOADSHARE) P[k] -= Deff * LOADSHARE[k];
  P[2] -= P.reduce((s, v) => s + v, 0);
  dcFlows(P);

  // religamento automático e proteção: sobrecarga sustentada desarma a linha (efeito cascata)
  for (const l of LINES) {
    if (l.out) { l.outT -= dt; if (l.outT <= 0) restoreLine(l); continue; }
    if (prot && l.load > 1) { l.heat += dt * (1 + (l.load - 1) * 8); if (l.heat >= 5) tripLine(l, 30, 'Sobrecarga desarmou'); }
    else l.heat = max(0, l.heat - dt * 0.5);
  }

  scopePhase += TWO_PI * df * 20 * dt;
  fh.push(df); if (fh.length > 700) fh.shift();
  hist[floor(t / 24 * 240) % 240] = { h: HID.out, a: TA.out, b: TB.out, c: TC.out, w: WIN.out, bt: max(0, BAT.out), ch: max(0, -BAT.out), s: SOL.out, d: Deff };
}

// ---------- desenho ----------
function draw() {
  const dt = min(deltaTime / 1000, 0.05);
  simStep(dt);
  windAng += (0.4 + 7 * WIN.out / WIN.cap) * dt;
  updateSound();
  textFont(FONT);
  background(10, 13, 19);
  glowBegin();
  drawHeader(); drawMap(); drawScope(); drawChart(); drawBottom();
  glowEnd();
  setBtn(UI.mode, mode === 'dia' ? '⏸ Parar o dia' : '▶ Rodar o dia', mode === 'dia');
  for (const k in UI.scn) setBtn(UI.scn[k], SCN[k].icon + ' ' + SCN[k].name, scn === k);
  setBtn(UI.bat, '🔋 Bateria', batOn);
  setBtn(UI.prot, '🛡 Proteção', prot);
  setBtn(UI.stoch, '🎲 Estocástico', stoch);
  setBtn(UI.sound, audio && audio.on ? '🔊 Som' : '🔈 Som', audio && audio.on);
}

const rgb = (hex) => { const c = color(hex); return [red(c), green(c), blue(c)]; };
function freqCol() { return abs(df) > 0.5 ? [255, 70, 60] : abs(df) > 0.2 ? [255, 190, 60] : [70, 255, 140]; }

function panel(r, title, dot) {
  noStroke(); fill(15, 20, 30); rect(r.x, r.y, r.w, r.h, 12);
  noFill(); stroke(36, 46, 66); strokeWeight(1); rect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 12);
  if (title) titleChip(r.x + 12, r.y + 8, title, dot);
}
function titleChip(x, y, title, dot) {
  textSize(11); textStyle(BOLD);
  const w = textWidth(title) + 30;
  noStroke(); fill(10, 14, 22, 190); rect(x, y, w, 20, 10);
  fill(dot || '#4aa3ff'); circle(x + 11, y + 10, 6);
  fill(150, 166, 194); textAlign(LEFT, CENTER); text(title, x + 20, y + 10.5);
  textStyle(NORMAL);
}
function chip(xr, y, txt, c) {
  textSize(12); textStyle(BOLD);
  const w = textWidth(txt) + 24;
  noStroke(); fill(c[0], c[1], c[2], 34); rect(xr - w, y, w, 24, 12);
  noFill(); stroke(c[0], c[1], c[2], 120); strokeWeight(1); rect(xr - w, y, w, 24, 12);
  noStroke(); fill(c[0], c[1], c[2]); textAlign(LEFT, CENTER); text(txt, xr - w + 12, y + 12.5);
  textStyle(NORMAL);
  return xr - w - 8;
}

function drawHeader() {
  const cy = HEAD.y + HEAD.h / 2;
  noStroke(); fill(240, 245, 252); textStyle(BOLD); textSize(24); textAlign(LEFT, CENTER);
  text('Sistema em 60 Hz', HEAD.x + 2, cy);
  const w = textWidth('Sistema em 60 Hz');
  textStyle(NORMAL); fill(120, 136, 162); textSize(13);
  text('simulação didática de um sistema elétrico', HEAD.x + w + 18, cy + 2);
  let xr = HEAD.x + HEAD.w;
  const fc = freqCol();
  xr = chip(xr, cy - 12, '● ' + (60 + df).toFixed(2).replace('.', ',') + ' Hz', fc);
  xr = chip(xr, cy - 12, SCN[scn].icon + ' ' + SCN[scn].name, [120, 170, 255]);
  if (stoch) xr = chip(xr, cy - 12, '🎲 estocástico', [255, 150, 60]);
  if (LINES.some((l) => l.out)) xr = chip(xr, cy - 12, '✂ contingência', [255, 110, 100]);
  if (shedOn) xr = chip(xr, cy - 12, '⚠ corte de carga', [255, 80, 70]);
}

function loadColor(l) {
  return l < 0.6 ? lerpColor(color('#3fd18a'), color('#ffd23f'), l / 0.6)
    : lerpColor(color('#ffd23f'), color('#ff3b30'), constrain((l - 0.6) / 0.4, 0, 1));
}

function clipRound(r) {
  drawingContext.save(); drawingContext.beginPath();
  if (drawingContext.roundRect) drawingContext.roundRect(r.x, r.y, r.w, r.h, 12); else drawingContext.rect(r.x, r.y, r.w, r.h);
  drawingContext.clip();
}

function drawMap() {
  panel(MAP);
  clipRound(MAP);
  image(bg, MAP.x, MAP.y);
  // dia e noite: escurece à noite e tinge de laranja no nascer e no pôr do sol
  const night = 1 - constrain(sunProfile(t) * 3, 0, 1);
  const dusk = exp(-pow((t - 6.3) / 0.7, 2)) + exp(-pow((t - 17.7) / 0.7, 2));
  noStroke(); fill(6, 10, 40, 175 * night); rect(MAP.x, MAP.y, MAP.w, MAP.h);
  fill(255, 120, 60, 45 * dusk); rect(MAP.x, MAP.y, MAP.w, MAP.h);
  // sombras das nuvens no chão
  for (const c of clouds) { fill(0, 0, 0, 70 * c.k * c.fade); for (const [ox, oy, rr] of c.blobs) ellipse(c.x + 25 + ox, c.y + 45 + oy, rr * 2, rr * 1.4); }

  for (const l of LINES) {
    const A = BUS[l.a], B = BUS[l.b], dx = B.x - A.x, dy = B.y - A.y, len = hypot(dx, dy), nx = -dy / len, ny = dx / len;
    if (l.out) {
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      stroke(110, 120, 140, 170); strokeWeight(2); drawingContext.setLineDash([6, 6]); line(A.x, A.y, B.x, B.y); drawingContext.setLineDash([]);
      stroke(255, 80, 70); strokeWeight(3); line(mx - 7, my - 7, mx + 7, my + 7); line(mx - 7, my + 7, mx + 7, my - 7);
      gCircle(mx, my, 30, [255, 80, 70], 160);
      continue;
    }
    const over = max(0, l.load - 1);
    const jit = over > 0 ? sin(millis() * 0.08 + l.a) * min(3, over * 20 + 1) : 0;
    const ox = nx * jit, oy = ny * jit, c = loadColor(l.load), cc = [red(c), green(c), blue(c)];
    stroke(cc[0], cc[1], cc[2], 60); strokeWeight(4 + l.load * 8); line(A.x + ox, A.y + oy, B.x + ox, B.y + oy);
    stroke(cc[0], cc[1], cc[2]); strokeWeight(1.6 + l.load * 2.5); line(A.x + ox, A.y + oy, B.x + ox, B.y + oy);
    gLine(A.x + ox, A.y + oy, B.x + ox, B.y + oy, 5 + l.load * 12, cc, 40 + 160 * min(l.load, 1.2));
    // partículas de fluxo
    if (abs(l.flow) > 3) {
      l.phase += sign(l.flow) * (0.12 + 0.9 * min(l.load, 1.3)) * deltaTime / 1000 / (len / 200);
      const n = floor(len / 26);
      noStroke(); fill(255, 255, 255, 210);
      for (let k = 0; k < n; k++) {
        const u = ((k / n + l.phase) % 1 + 1) % 1;
        circle(A.x + dx * u + ox, A.y + dy * u + oy, 3.5);
      }
    }
    if (l.load > 0.7) {
      noStroke(); fill(cc[0], cc[1], cc[2]); textSize(12); textStyle(BOLD); textAlign(CENTER, CENTER);
      text(round(l.load * 100) + '%' + (l.heat > 0.3 ? ' ⚠' : ''), A.x + dx / 2 + nx * 14, A.y + dy / 2 + ny * 14);
      textStyle(NORMAL);
    }
  }
  // barras (subestações)
  for (const b of BUS) { noStroke(); fill(10, 14, 22); circle(b.x, b.y, 11); fill(200, 214, 235); circle(b.x, b.y, 6); }

  drawHydro(); drawSolar(); drawWind(); drawBattery();
  for (const u of THERMALS) drawThermal(u);
  drawLoad(3, 'Cidade', 8); drawLoad(4, 'Indústria', 5); drawLoad(5, 'Litoral', 6);

  // nuvens por cima de tudo
  const v = lerp(240, 110, night);
  noStroke();
  for (const c of clouds) {
    const a = (50 + 150 * c.k) * c.fade, gr = c.k > 0.3 ? 40 : 0;
    fill(v - gr, v + 4 - gr, v + 12 - gr, a * 0.38); for (const [ox, oy, rr] of c.blobs) circle(c.x + ox, c.y + oy, rr * 2);
    fill(v + 10 - gr, v + 12 - gr, v + 16 - gr, a * 0.3); for (const [ox, oy, rr] of c.blobs) circle(c.x + ox * 0.8, c.y + oy * 0.8 - rr * 0.2, rr * 1.3);
  }
  drawingContext.restore();

  titleChip(MAP.x + 12, MAP.y + 10, 'MAPA DO SISTEMA', '#3fd18a');
  if (stoch) drawScore();
  else if (LINES.some((l) => l.out)) { noStroke(); fill(255, 120, 110); textAlign(LEFT, TOP); textSize(12); text('Clique na linha cortada para religá-la', MAP.x + 14, MAP.y + 36); }

  // log de eventos
  textAlign(RIGHT, CENTER); textSize(12);
  events.forEach((e, i) => {
    const a = constrain(255 - (millis() - e.at) / 1000 * 10 - i * 28, 0, 255);
    if (a <= 0) return;
    const s = e.txt, w = textWidth(s) + 20, y = MAP.y + 10 + i * 22;
    noStroke(); fill(10, 14, 22, a * 0.7); rect(MAP.x + MAP.w - 12 - w, y, w, 19, 10);
    fill(220, 230, 245, a); text(s, MAP.x + MAP.w - 22, y + 10);
  });
}

function drawScore() {
  const x = MAP.x + 12, y = MAP.y + 34, mmss = (s) => nf(floor(s / 60), 2) + ':' + nf(floor(s % 60), 2);
  noStroke(); fill(10, 14, 22, 215); rect(x, y, 214, 56, 10);
  stroke(255, 150, 60, 140); noFill(); rect(x, y, 214, 56, 10);
  noStroke(); fill(255, 150, 60); textAlign(LEFT, TOP); textSize(10); textStyle(BOLD); text('PLACAR · SEM CORTE DE CARGA', x + 10, y + 7);
  textStyle(NORMAL); fill(240); textSize(22); text(mmss(surv), x + 10, y + 21);
  fill(150, 165, 190); textSize(11);
  text('recorde ' + mmss(best) + '   cortes ' + cuts, x + 84, y + 22);
  text('falhas: ' + nFaultU + ' usinas, ' + nFaultL + ' linhas', x + 84, y + 38);
}

function label(x, y, a, b, col) {
  noStroke(); textAlign(CENTER, TOP);
  textSize(13); textStyle(BOLD); const w = max(textWidth(a), (textSize(11), textWidth(b))) + 14;
  fill(10, 14, 22, 150); rect(x - w / 2, y - 2, w, 33, 8);
  textSize(13); textStyle(BOLD); fill(col || '#cfd8e3'); text(a, x, y);
  textStyle(NORMAL); fill(160, 175, 200); textSize(11); text(b, x, y + 16);
}
function feeder(u) { const b = BUS[u.bus]; stroke(110, 125, 150, 130); strokeWeight(1.5); line(b.x, b.y, b.x + u.dx, b.y + u.dy); }

function drawHydro() {
  const { x, y } = BUS[0];
  push(); translate(x, y);
  noStroke(); fill(15, 40, 75); rect(-78, -45, 62, 90, 6);
  fill(70, 150, 230); const h = 86 * res; rect(-76, 43 - h, 58, h, 4);
  fill(255, 255, 255, 40); rect(-76, 43 - h, 58, 3, 2);
  fill(128, 134, 145); quad(-14, -48, 8, -48, 24, 48, -14, 48);
  if (spill > 5) {
    stroke(140, 200, 255, 200); strokeWeight(2);
    for (let k = 0; k < 7; k++) { const yy = (frameCount * 3 + k * 11) % 56; line(26 + k * 3, 30 + yy * 0.3, 26 + k * 3, 40 + yy); }
  }
  noFill(); stroke(COL.hid); strokeWeight(3); arc(0, 0, 40, 40, -HALF_PI, -HALF_PI + TWO_PI * max(0.001, HID.out / HID.cap));
  pop();
  gCircle(x, y, 30, rgb(COL.hid), 40 * HID.out / HID.cap);
  label(x - 20, y + 54, HID.name, HID.fault > 0 ? 'em falha ' + ceil(HID.fault) + 's' : round(HID.out) + ' MW' + (spill > 5 ? ' · vertendo ' + round(spill) : ''), HID.fault > 0 ? '#ff6b5b' : COL.hid);
}

function drawSolar() {
  const { x, y } = BUS[1], k = SOL.out / SOL.cap;
  push(); translate(x, y);
  noStroke();
  fill(255, 210, 60, 20 + 50 * k); circle(0, -34, 40 + 50 * k);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    fill(20 + 60 * k, 50 + 90 * k, 90 + 110 * k); stroke(10, 20, 40); strokeWeight(1);
    quad(-36 + i * 26 + j * 6, 6 + j * 16, -14 + i * 26 + j * 6, 6 + j * 16, -20 + i * 26 + j * 3, 20 + j * 16, -42 + i * 26 + j * 3, 20 + j * 16);
  }
  pop();
  gCircle(x, y - 34, 50 + 60 * k, [255, 200, 60], 160 * k);
  label(x, y + 46, SOL.name, round(SOL.out) + ' MW' + (curtail > 30 && SOL.out < solAvail - 5 ? ' · limitada' : ''), COL.sol);
}

function drawWind() {
  const b = BUS[WIN.bus], x0 = b.x + WIN.dx, y0 = b.y + WIN.dy;
  feeder(WIN);
  for (const [ox, oy, s] of [[-34, 6, 0.8], [0, -4, 1], [34, 6, 0.8]]) {
    push(); translate(x0 + ox, y0 + oy); scale(s);
    stroke(200, 212, 228); strokeWeight(2.5); line(0, -30, 0, 12);
    for (let i = 0; i < 3; i++) {
      const a = windAng + i * TWO_PI / 3 + ox;
      strokeWeight(2.2); line(0, -30, cos(a) * 22, -30 + sin(a) * 22);
    }
    noStroke(); fill(COL.win); circle(0, -30, 6);
    pop();
  }
  label(x0, y0 + 18, WIN.name, round(WIN.out) + ' MW' + (calmT > 0 ? ' · calmaria' : ''), COL.win);
}

function drawBattery() {
  const b = BUS[BAT.bus], x = b.x + BAT.dx, y = b.y + BAT.dy, on = batOn && !BAT.fault;
  feeder(BAT);
  push(); translate(x, y);
  noStroke(); fill(26, 30, 48); rect(-26, -14, 52, 28, 5); rect(26, -6, 4, 12, 2);
  const cells = 5, lit = round(BAT.soc * cells);
  for (let i = 0; i < cells; i++) { fill(i < lit && on ? color(COL.bat) : color(50, 54, 78)); rect(-22 + i * 9.6, -10, 7.6, 20, 2); }
  if (on && abs(BAT.out) > 5) {
    const up = BAT.out > 0, ph = (millis() * 0.002) % 1;
    fill(up ? color(COL.bat) : color(90, 230, 150)); noStroke();
    const ay = up ? -24 - ph * 8 : -32 + ph * 8;
    triangle(-6, ay + (up ? 4 : -4), 6, ay + (up ? 4 : -4), 0, ay + (up ? -4 : 4));
  }
  pop();
  if (on) gCircle(x, y, 60, rgb(COL.bat), 90 * abs(BAT.out) / BAT.cap);
  const st = !on ? 'desligada' : (BAT.out > 3 ? '▲ ' + round(BAT.out) + ' MW' : BAT.out < -3 ? '▼ ' + round(-BAT.out) + ' MW' : 'parada') + ' · ' + round(BAT.soc * 100) + '%';
  label(x, y + 20, BAT.name, st, on ? COL.bat : '#6b778c');
}

function drawThermal(u) {
  const { x, y } = BUS[u.bus];
  const ox = u.dx, oy = u.dy;
  feeder(u);
  push(); translate(x + ox, y + oy);
  const on = u.state === 'on' || u.state === 'stop';
  noStroke(); fill(on ? 70 : 40, on ? 74 : 44, on ? 86 : 52); rect(-24, -10, 48, 34, 3); rect(-16, -34, 10, 26); rect(2, -26, 10, 18);
  if (u.state === 'start') { fill(255, 190, 60, 120 + 120 * sin(millis() * 0.02)); circle(0, 7, 14); }
  if (on) for (let i = 0; i < 4; i++) {
    const p = ((frameCount * 0.8 + i * 14) % 56);
    fill(190, 195, 205, 130 - p * 2); circle(-11 + sin(p * 0.2 + i) * 4, -36 - p, 8 + p * 0.3);
  }
  noFill(); stroke(u.col); strokeWeight(3); arc(0, 7, 18, 18, -HALF_PI, -HALF_PI + TWO_PI * max(0.001, u.out / u.cap));
  pop();
  if (on) gCircle(x + ox, y + oy + 7, 30, rgb(u.col), 120 * u.out / u.cap);
  const st = u.fault > 0 ? 'em falha ' + ceil(u.fault) + 's' : { off: 'desligada', start: 'partindo ' + ceil(u.timer) + 's', on: round(u.out) + ' MW', stop: 'desligando' }[u.state];
  label(x + ox, y + oy + 30, u.name, st, u.fault > 0 ? '#ff6b5b' : u.state === 'off' ? '#6b778c' : u.col);
}

function drawLoad(b, name, n) {
  const { x, y } = BUS[b], share = LOADSHARE[b] * D * (1 - shed);
  const lit = constrain(0.15 + share / 600, 0, 1), night = 1 - constrain(sunProfile(t) * 3, 0, 1);
  push(); translate(x, y);
  randomSeed(b * 100);
  for (let i = 0; i < n; i++) {
    const w = 14 + random(8), h = 16 + random(34), bx = -n * 9 + i * 18;
    noStroke(); fill(26, 32, 46); rect(bx, 12 - h, w, h);
    for (let wy = 14 - h; wy < 10; wy += 7) for (let wx = bx + 3; wx < bx + w - 3; wx += 6) {
      fill(random() < lit ? color(255, 220, 130) : color(40, 48, 66)); rect(wx, wy, 3, 4);
    }
  }
  randomSeed(frameCount);
  pop();
  gCircle(x, y - 10, n * 14, [255, 210, 120], 40 * lit * night);
  label(x, y + 18, name, round(share) + ' MW', shed > 0.01 ? '#ff6b5b' : '#cfd8e3');
}

function drawScope() {
  panel(SCOPE, 'OSCILOSCÓPIO · FREQUÊNCIA', '#46ff8c');
  const col = freqCol(), f = 60 + df;
  const sx = SCOPE.x + 14, sy = SCOPE.y + 36, sw = SCOPE.w - 28, sh = 124;
  // persistência de fósforo: cada quadro apaga só um pouco do anterior
  scopeG.noStroke(); scopeG.fill(5, 11, 9, 60); scopeG.rect(0, 0, sw, sh);
  scopeG.noFill(); scopeG.stroke(col[0], col[1], col[2], 235); scopeG.strokeWeight(2);
  const pts = [];
  for (let i = 0; i <= 120; i++) pts.push([sw * i / 120, sh / 2 + sin(scopePhase + i / 120 * TWO_PI * 4) * sh * 0.36]);
  scopeG.beginShape(); for (const [x, y] of pts) scopeG.vertex(x, y); scopeG.endShape();
  image(scopeG, sx, sy);
  stroke(40, 90, 64, 110); strokeWeight(1);
  for (let i = 1; i < 8; i++) line(sx + sw * i / 8, sy, sx + sw * i / 8, sy + sh);
  for (let j = 1; j < 4; j++) line(sx, sy + sh * j / 4, sx + sw, sy + sh * j / 4);
  noFill(); stroke(30, 60, 46); rect(sx, sy, sw, sh, 6);
  glowG.noFill(); glowG.stroke(col[0], col[1], col[2], 190); glowG.strokeWeight(5 * GS);
  glowG.beginShape(); for (const [x, y] of pts) glowG.vertex((sx + x) * GS, (sy + y) * GS); glowG.endShape();
  noStroke(); fill(col[0], col[1], col[2]); textAlign(RIGHT, TOP); textSize(28); textStyle(BOLD);
  text(f.toFixed(2).replace('.', ',') + ' Hz', sx + sw - 10, sy + 6); textStyle(NORMAL);

  // histórico da frequência
  const hy = sy + sh + 12, hh = 96;
  noStroke(); fill(6, 12, 10); rect(sx, hy, sw, hh, 6);
  const Y = (d) => hy + hh / 2 - constrain(d, -0.8, 0.8) / 0.8 * hh / 2;
  fill(40, 120, 70, 60); rect(sx, Y(0.1), sw, Y(-0.1) - Y(0.1));
  stroke(200, 60, 60, 120); strokeWeight(1); line(sx, Y(0.5), sx + sw, Y(0.5)); line(sx, Y(-0.5), sx + sw, Y(-0.5));
  noStroke(); fill(150, 165, 190); textSize(10); textAlign(LEFT, TOP); text('60,5', sx + 4, Y(0.5) + 2); text('59,5', sx + 4, Y(-0.5) - 12);
  noFill(); stroke(col[0], col[1], col[2]); strokeWeight(1.6);
  beginShape(); fh.forEach((d, i) => vertex(sx + sw * i / 700, Y(d))); endShape();
  noStroke(); fill(130, 146, 172); textSize(11); textAlign(LEFT, TOP);
  text('Geração − carga move a frequência; as usinas respondem.', sx, hy + hh + 7);
}

function drawChart() {
  panel(CHART, 'DIA: GERAÇÃO × DEMANDA (MW)', '#ffd23f');
  const series = [['h', COL.hid, 'Hidro'], ['a', COL.ta, 'Térm. A'], ['b', COL.tb, 'Térm. B'], ['c', COL.tc, 'Pico'], ['w', COL.win, 'Eólica'], ['bt', COL.bat, 'Bateria'], ['s', COL.sol, 'Solar']];
  // legenda das fontes
  let lx = CHART.x + 14;
  textSize(10); textAlign(LEFT, CENTER); noStroke();
  for (const [, c, n] of series) { fill(c); rect(lx, CHART.y + 36, 9, 9, 2); fill(150, 165, 190); text(n, lx + 13, CHART.y + 40.5); lx += textWidth(n) + 26; }
  const x0 = CHART.x + 44, y0 = CHART.y + 54, w = CHART.w - 60, h = CHART.h - 90, ymax = 2000;
  const X = (i) => x0 + w * i / 239, Y = (v) => y0 + h - h * min(v, ymax) / ymax;
  stroke(40, 50, 70); strokeWeight(1);
  for (let v = 0; v <= ymax; v += 500) line(x0, Y(v), x0 + w, Y(v));
  noStroke();
  for (let s = series.length - 1; s >= 0; s--) {
    const c = color(series[s][1]); c.setAlpha(215); fill(c);
    beginShape();
    for (let i = 0; i < 240; i++) { const e = hist[i]; if (!e) continue; vertex(X(i), Y(series.slice(0, s + 1).reduce((a, k) => a + e[k[0]], 0))); }
    for (let i = 239; i >= 0; i--) { const e = hist[i]; if (!e) continue; vertex(X(i), Y(series.slice(0, s).reduce((a, k) => a + e[k[0]], 0))); }
    endShape(CLOSE);
  }
  noFill(); stroke(255); strokeWeight(2); beginShape();
  hist.forEach((e, i) => { if (e) vertex(X(i), Y(e.d)); }); endShape();
  stroke(255, 140, 60); strokeWeight(1.5); drawingContext.setLineDash([5, 4]); beginShape();
  hist.forEach((e, i) => { if (e) vertex(X(i), Y(max(0, e.d - e.s - e.w))); }); endShape();
  stroke(COL.bat); drawingContext.setLineDash([2, 3]); beginShape();
  hist.forEach((e, i) => { if (e) vertex(X(i), Y(e.d + e.ch)); }); endShape(); drawingContext.setLineDash([]);
  stroke(255, 255, 255, 120); strokeWeight(1); const cx = X(t / 24 * 239); line(cx, y0, cx, y0 + h);
  noStroke(); fill(150, 165, 190); textSize(10); textAlign(CENTER, TOP);
  for (let hh = 0; hh <= 24; hh += 6) text(hh + 'h', x0 + w * hh / 24, y0 + h + 4);
  textAlign(RIGHT, CENTER); for (let v = 0; v <= ymax; v += 500) text(v, x0 - 6, Y(v));
  textAlign(LEFT, CENTER); textSize(10);
  const ly = CHART.y + CHART.h - 14;
  fill(255); text('— demanda', CHART.x + 14, ly);
  fill(255, 140, 60); text('- - carga líquida (− solar − eólica)', CHART.x + 84, ly);
  fill(COL.bat); text('··· demanda + recarga da bateria', CHART.x + 262, ly);
}

function drawBottom() {
  panel(BOT);
  const hh = floor(t), mm = floor((t - hh) * 60), sun = sunProfile(t) > 0;
  const ix = BOT.x + 30, iy = BOT.y + 40;
  noStroke();
  if (sun) { fill(255, 210, 60); circle(ix, iy, 18); gCircle(ix, iy, 40, [255, 200, 60], 150); }
  else { fill(220, 228, 245); circle(ix, iy, 18); fill(15, 20, 30); circle(ix + 6, iy - 4, 16); }
  fill(240); textAlign(LEFT, CENTER); textSize(40); textStyle(BOLD); text(nf(hh, 2) + ':' + nf(mm, 2), BOT.x + 50, iy + 1); textStyle(NORMAL);
  fill(120, 140, 170); textSize(12); textAlign(LEFT, TOP);
  text(mode === 'dia' ? 'dia típico em andamento' : 'modo livre', BOT.x + 52, BOT.y + 64);

  const cap = hMaxNow + THERMALS.reduce((s, u) => s + (u.state === 'on' || u.state === 'stop' ? u.cap : 0), 0) + solAvail + winAvail + (batOn && BAT.soc > 0.05 && !BAT.fault ? BAT.cap : 0);
  const reserve = max(0, round(cap - G - max(0, -BAT.out)));
  const over = LINES.filter((l) => l.load > 0.9).length;
  const red_ = [255, 110, 100], ok = [236, 240, 246];
  const items = [
    ['Demanda', round(D * (1 - shed)) + ' MW', shedOn ? red_ : ok],
    ['Geração', round(G) + ' MW', ok],
    ['Reserva girante', reserve + ' MW', reserve < 100 ? red_ : ok],
    ['Reservatório', round(res * 100) + '%', res < 0.1 ? red_ : ok],
    ['Bateria', batOn ? round(BAT.soc * 100) + '%' : '—', ok],
    ['Linhas > 90%', over + ' de ' + LINES.length, over ? red_ : ok],
  ];
  items.forEach(([a, b, c], i) => {
    const x = BOT.x + 230 + i * 168;
    fill(120, 140, 170); textSize(12); textAlign(LEFT, TOP); text(a, x, BOT.y + 16);
    fill(c[0], c[1], c[2]); textSize(24); textStyle(BOLD); text(b, x, BOT.y + 34); textStyle(NORMAL);
  });
  stroke(36, 46, 66); strokeWeight(1); line(BOT.x + 220, BOT.y + 80, BOT.x + BOT.w - 20, BOT.y + 80);
  noStroke(); textAlign(LEFT, TOP); textSize(13);
  const age = tip ? (millis() - tip.at) / 1000 : 99;
  if (age < 10) {
    const a = 255 * constrain(min(age / 0.4, (10 - age) / 1.2), 0, 1);
    fill(255, 210, 90, a); text('💡', BOT.x + 230, BOT.y + 92);
    fill(225, 232, 244, a); text(tip.txt, BOT.x + 256, BOT.y + 92, BOT.w - 280, 40);
  } else {
    fill(130, 146, 172);
    text('Escolha um cenário, aperte "Pico" ou "Nuvem", derrube uma linha clicando nela, ou ligue o caso estocástico e veja quanto tempo o sistema aguenta.', BOT.x + 230, BOT.y + 92, BOT.w - 260, 40);
  }
}

function sign(v) { return v < 0 ? -1 : 1; }
function hypot(a, b) { return Math.sqrt(a * a + b * b); }

// teste sem renderizar: simulate(segundos)
function simulate(sec) {
  const out = { dfMin: 0, dfMax: 0, maxLoad: 0, events: 0 };
  for (let s = 0; s < sec; s += 0.02) {
    simStep(0.02);
    out.dfMin = min(out.dfMin, df); out.dfMax = max(out.dfMax, df);
    out.maxLoad = max(out.maxLoad, ...LINES.map((l) => l.load));
  }
  return out;
}
