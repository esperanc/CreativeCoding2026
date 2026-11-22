// =====================================================================
//  RISCA E ATRAVESSA — jogo de puzzles com desenho (p5.js, WEBGL)
//  Fluxo: DESENHE por 10 s -> os traços ganham física -> leve o
//  personagem até a bandeira.
//  Controles: A/D ou setas = andar | W/Espaço/↑ = pular | R = reiniciar fase
//  Na fase de desenho: arraste o mouse | Enter = terminar | Z = desfazer | C = limpar
// =====================================================================
 
const W = 960, H = 540;
const GRAV = 0.5;            // px/frame^2
const SUB = 4, DT = 1 / SUB; // subpassos de física por frame
const CIRC = [12, 30, 48];   // alturas (acima dos pés) dos 3 círculos de colisão
const CR = 12;               // raio de cada círculo do personagem
const MC = 4;                // massa do personagem
const THICK = 9, HT = THICK / 2; // espessura do traço
const SEG = 6;               // espaçamento entre pontos do traço
const DRAW_TIME = 10;        // segundos de desenho
const SPEED = 3.4, JUMP = 9.5, MU = 0.9;
 
// ---------------------------------------------------------------------------
// Cada fase:
//  plats    [x, y, largura, altura]
//  ink      tinta de cada rodada de desenho
//  holes    [início, fim] do buraco a atravessar em cada rodada. O tempo de vida da
//           ponte = distância até o fim do buraco / velocidade * slack (quanto menor
//           o slack, mais apertado). Buraco maior => ponte dura mais.
//  fire     bolas de fogo que saltam dos buracos (x, altura do topo, pausa, fase)
//  saws     serras pendulares (pivô, comprimento, amplitude em rad, período em s)
//  plates   botões no chão (g = grupo)
//  movers   plataformas verticais: 'surge' (sobe do fundo ao apertar o botão) ou kind 'lift' (sobe e desce
//           sempre; o botão congela/libera). triggers: {x, needOn (botão pressionado), maxY}
// ---------------------------------------------------------------------------
const LEVELS = [
  // 1 — fácil: uma ponte reta resolve
  { name: 'A ponte', hint: 'Há um abismo. Desenhe uma ponte que se apoie nas duas bordas.',
    plats: [[0, 440, 300, 120], [560, 440, 400, 120]],
    start: [60, 440], goal: [890, 440], ink: [420], holes: [[300, 560]], slack: 1.25, triggers: [] },
  // 2 — fácil/médio: precisa subir uma parede
  { name: 'A rampa', hint: 'A parede é alta demais. Desenhe uma rampa (ou um triângulo!).',
    plats: [[0, 470, 960, 80], [500, 330, 50, 140]],
    start: [60, 470], goal: [880, 470], ink: [330], holes: [[500, 550]], slack: 1.4, triggers: [] },
  // 3 — médio: ilha + bolas de fogo
  { name: 'Dois atos', hint: 'Suba até a ilha (lá terá outra rodada). Cuidado com as bolas de fogo!',
    plats: [[0, 450, 230, 110], [330, 375, 150, 185], [680, 450, 280, 110]],
    start: [60, 450], goal: [890, 450], ink: [320, 300], holes: [[230, 360], [480, 680]], slack: 1.5,
    triggers: [400],
    fire: [{ x: 280, top: 330, wait: 70, phase: 0 }, { x: 580, top: 280, wait: 60, phase: 55 }] },
  // 4 — difícil: serras pendulares
  { name: 'O pilar', hint: 'Serras pendulares! Ponte até o pilar, nova rodada no pilar. Tinta curta!',
    plats: [[0, 450, 200, 110], [430, 370, 70, 190], [760, 450, 200, 110]],
    start: [60, 450], goal: [890, 450], ink: [290, 290], holes: [[200, 430], [500, 760]], slack: 1.65,
    triggers: [440],
    fire: [{ x: 245, top: 300, wait: 60, phase: 20 }, { x: 575, top: 270, wait: 55, phase: 70 }],
    saws: [{ px: 335, py: 185, len: 200, amp: 0.5, per: 2.8, r: 22, phase: 0 },
           { px: 655, py: 185, len: 200, amp: 0.55, per: 2.4, r: 22, phase: 1.4 }] },
  // 5 — o botão faz SURGIR uma ilha no meio do abismo largo demais para a tinta
  { name: 'O botão', hint: 'O abismo é largo demais para a tinta. Pise no botão dourado: uma ilha surge no meio. Desenhe uma ponte até ela e outra depois dela.',
    plats: [[0, 450, 150, 110], [700, 450, 260, 110]],
    start: [60, 450], goal: [900, 450], noStartDraw: true, ink: [270, 270], holes: [[150, 380], [470, 700]], slack: 1.65,
    triggers: [{ x: 140, needOn: 0 }, { x: 400 }],
    plates: [{ x: 90, y: 450, g: 0, msgOn: 'Clique! Uma ilha surgiu no abismo.', msgOff: 'Clique! A ilha desceu.' }],
    movers: [{ x: 380, w: 90, y0: 700, y1: 451, h: 100, g: 0, inv: false }],
    fire: [{ x: 265, top: 300, wait: 55, phase: 10 }],
    saws: [{ px: 585, py: 185, len: 200, amp: 0.5, per: 2.6, r: 22, phase: 0.7 }] },
  // 6 — a plataforma sobe e desce sozinha; o botão lá em cima a congela. Fixe-a o mais alto possível.
  { name: 'O elevador', hint: 'Suba no elevador até a plataforma de cima. O botão dourado congela o elevador (e libera de novo). Congele-o o mais alto possível e desenhe a ponte até a bandeira.',
    plats: [[0, 450, 160, 110], [0, 230, 130, 60], [600, 120, 360, 60]],
    start: [60, 450], goal: [900, 120], noStartDraw: true, ink: [405], holes: [[240, 600]], slack: 1.65,
    triggers: [{ x: 235, needOn: 0, maxY: 220 }],
    plates: [{ x: 30, y: 230, g: 0, msgOn: 'Elevador congelado! Quanto mais alto, menos tinta a ponte gasta.', msgOff: 'Elevador liberado.' }],
    movers: [{ kind: 'lift', x: 160, w: 90, y0: 450, y1: 170, h: 100, g: 0, spd: 1.5, dwell: 60 }],
    fire: [{ x: 380, top: 100, wait: 40, phase: 0 }, { x: 500, top: 100, wait: 40, phase: 75 }] },
];
 
let lvl, levelIdx = 0;
let visPlats = [], plats = [];
let bodies = [], pending = [], cur = null;
let ch, triggers = [], rodada = 0;
let anim = 0, gOn = {}, movers = [], plates = [];
let HAZ = true;                       // perigos ligados (desligado só nos testes)
const FG = 0.32, FBASE = H + 20, FR = 14, MOVE_SPD = 5;
let state = 'menu';          // menu | draw | play | win | end
let drawEnd = 0, inkLeft = 0, inkMax = 1, winAt = 0;
let msg = '', msgUntil = 0;
let hud, lastHud = '';
const keys = {};
 
// ---------------------------------------------------------------- setup
function setup() {
  createCanvas(W, H, WEBGL);
  frameRate(60);
  document.body.style.background = '#15161c';
  hud = createDiv('');
  hud.style('font-family', 'system-ui, sans-serif');
  hud.style('color', '#e6e6e6');
  hud.style('font-size', '15px');
  hud.style('line-height', '1.5');
  hud.style('width', W + 'px');
  hud.style('padding', '8px 0');
  level_setup(0);
  state = 'menu';
}
 
function level_setup(i) {
  levelIdx = i;
  lvl = LEVELS[i];
  visPlats = lvl.plats.map(p => ({ x: p[0], y: p[1], w: p[2], h: p[3] }));
  plats = visPlats.concat([
    { x: -80, y: -600, w: 80, h: 1800 },   // paredes invisíveis
    { x: W, y: -600, w: 80, h: 1800 },
  ]);
  bodies = []; pending = []; cur = null;
  triggers = lvl.triggers.map(t => Object.assign({ done: false }, typeof t === 'number' ? { x: t } : t));
  rodada = 0; anim = 0; gOn = {};
  plates = (lvl.plates || []).map(p => ({ x: p.x, y: p.y, w: 44, g: p.g, down: false, msgOn: p.msgOn, msgOff: p.msgOff }));
  movers = (lvl.movers || []).map(m => {
    const lift = m.kind === 'lift';
    const p = { x: m.x, y: lift ? m.y0 : moverTarget(m), w: m.w, h: m.h, y0: m.y0, y1: m.y1, g: m.g, inv: m.inv,
                lift, spd: m.spd || 1.5, dwell: m.dwell || 0, dir: -1, wait: m.dwell || 0 };
    plats.push(p);
    return p;
  });
  ch = { x: lvl.start[0], y: lvl.start[1], vx: 0, vy: 0, face: 1,
         grounded: false, coyote: 0, jumpBuf: 0, ph: 0, input: false };
}
 
function startLevel(i) {
  level_setup(i);
  if (lvl.noStartDraw) { state = 'play'; rodada = -1; }   // fase sem desenho inicial
  else beginDraw(lvl.ink[0]);
}
 
// plataforma móvel: posição (x) para onde ela deve ir agora
function isExtended(m) { return m.inv ? !gOn[m.g] : !!gOn[m.g]; }
function moverTarget(m) { return isExtended(m) ? m.y1 : m.y0; }
 
// tempo de vida da ponte: proporcional à distância até o fim do buraco
function roundSecs() {
  const h = lvl.holes[Math.min(Math.max(rodada, 0), lvl.holes.length - 1)];
  const falta = Math.max(0, h[1] - ch.x);
  return Math.max(1.4, falta / (SPEED * 60) * lvl.slack);
}
 
function beginDraw(ink) {
  state = 'draw';
  drawEnd = millis() + DRAW_TIME * 1000;
  inkLeft = ink; inkMax = ink;
  pending = []; cur = null;
  ch.vx = 0;
}
 
function endDraw() {
  cur = null;
  const secs = roundSecs();
  const first = bodies.length;
  for (const pts of pending) if (pts.length >= 2) makeBody(pts);
  for (let i = first; i < bodies.length; i++) { bodies[i].age = 0; bodies[i].life = Math.round(secs * 60); }
  pending = [];
  state = 'play';
}
 
// ------------------------------------------------- corpos rígidos (traços)
function makeBody(pts) {
  const n = pts.length;
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p.x; cy += p.y; }
  cx /= n; cy /= n;
  const local = pts.map(p => ({ x: p.x - cx, y: p.y - cy }));
  const len = strokeLen(pts);
  const m = Math.max(2, len * 0.06);
  let I = 0;
  for (const l of local) I += (m / n) * (l.x * l.x + l.y * l.y);
  I = Math.max(I, m * 30);
  const b = { x: cx, y: cy, a: 0, vx: 0, vy: 0, w: 0,
              m, im: 1 / m, I, iI: 1 / I, local,
              wx: new Array(n), wy: new Array(n), bb: null,
              still: 0, asleep: false, geom: null };
  try {
    b.geom = buildGeometry(() => {
      noStroke();
      for (let i = 0; i < n - 1; i++) {
        const a = local[i], c = local[i + 1];
        const dx = c.x - a.x, dy = c.y - a.y;
        push();
        translate((a.x + c.x) / 2, (a.y + c.y) / 2, 0);
        rotateZ(Math.atan2(dy, dx));
        box(Math.hypot(dx, dy) + THICK * 0.6, THICK, 14);
        pop();
      }
    });
  } catch (e) { b.geom = null; }
  updateWorld(b);
  bodies.push(b);
}
 
function strokeLen(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
  return l;
}
 
function updateWorld(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < b.local.length; i++) {
    const l = b.local[i];
    const x = b.x + c * l.x - s * l.y, y = b.y + s * l.x + c * l.y;
    b.wx[i] = x; b.wy[i] = y;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  b.bb = { x0: x0 - HT, y0: y0 - HT, x1: x1 + HT, y1: y1 + HT };
}
 
function wake(b) { b.asleep = false; b.still = 0; }
 
// ------------------------------------------------------------ colisões
// círculo (cx,cy,R) contra retângulo: devolve normal (do retângulo p/ círculo) e penetração
function circBox(cx, cy, R, b) {
  const qx = constrain(cx, b.x, b.x + b.w);
  const qy = constrain(cy, b.y, b.y + b.h);
  const dx = cx - qx, dy = cy - qy, d2 = dx * dx + dy * dy;
  if (d2 > 0) {
    if (d2 >= R * R) return null;
    const d = Math.sqrt(d2);
    return { nx: dx / d, ny: dy / d, pen: R - d };
  }
  const l = cx - b.x, r = b.x + b.w - cx, t = cy - b.y, bt = b.y + b.h - cy;
  const m = Math.min(l, r, t, bt);
  if (m === t) return { nx: 0, ny: -1, pen: t + R };
  if (m === l) return { nx: -1, ny: 0, pen: l + R };
  if (m === r) return { nx: 1, ny: 0, pen: r + R };
  return { nx: 0, ny: 1, pen: bt + R };
}
 
// vértice de um traço contra uma plataforma estática
function vertexVsBox(b, i, p) {
  const px = b.wx[i], py = b.wy[i];
  const hit = circBox(px, py, HT, p);
  if (!hit) return;
  const rx = px - b.x, ry = py - b.y;
  let vcx = b.vx - b.w * ry, vcy = b.vy + b.w * rx;
  const vn = vcx * hit.nx + vcy * hit.ny;
  if (vn < 0) {
    const rn = rx * hit.ny - ry * hit.nx;
    const e = vn < -2 ? 0.15 : 0;
    const j = -(1 + e) * vn / (b.im + rn * rn * b.iI);
    b.vx += j * hit.nx * b.im; b.vy += j * hit.ny * b.im; b.w += rn * j * b.iI;
    // atrito
    vcx = b.vx - b.w * ry; vcy = b.vy + b.w * rx;
    const tx = -hit.ny, ty = hit.nx;
    const vt = vcx * tx + vcy * ty;
    const rt = rx * ty - ry * tx;
    let jt = -vt / (b.im + rt * rt * b.iI);
    jt = constrain(jt, -MU * j, MU * j);
    b.vx += jt * tx * b.im; b.vy += jt * ty * b.im; b.w += rt * jt * b.iI;
  }
  b.x += hit.nx * hit.pen * 0.8;
  b.y += hit.ny * hit.pen * 0.8;
  updateWorld(b);
}
 
// personagem (3 círculos) contra as plataformas
function charVsPlats() {
  for (const off of CIRC) {
    for (const p of plats) {
      const hit = circBox(ch.x, ch.y - off, CR, p);
      if (!hit) continue;
      ch.x += hit.nx * hit.pen; ch.y += hit.ny * hit.pen;
      const vn = ch.vx * hit.nx + ch.vy * hit.ny;
      if (vn < 0) { ch.vx -= vn * hit.nx; ch.vy -= vn * hit.ny; }
      if (hit.ny < -0.5) ch.grounded = true;
    }
  }
}
 
// plataformas verticais. Rodam sempre (inclusive enquanto o jogador desenha) e levam o boneco junto.
function updateMovers() {
  for (const m of movers) {
    let ny = m.y;
    if (m.lift) {
      if (gOn[m.g]) continue;                      // congelada pelo botão (a direção fica guardada em m.dir)
      if (m.wait > 0) { m.wait--; continue; }
      ny = m.y + m.dir * m.spd;
      if (ny <= m.y1) { ny = m.y1; m.dir = 1; m.wait = m.dwell; }
      else if (ny >= m.y0) { ny = m.y0; m.dir = -1; m.wait = m.dwell; }
    } else {
      ny = m.y + constrain(moverTarget(m) - m.y, -MOVE_SPD, MOVE_SPD);
    }
    const stand = ch.grounded && ch.x > m.x && ch.x < m.x + m.w && Math.abs(ch.y - m.y) < 4;
    if (stand) ch.y += ny - m.y;
    m.y = ny;
  }
}
 
// teste sem resolver: o boneco, nessa posição, estaria enterrado em algo?
function hitsAny(x, y) {
  for (const off of CIRC) {
    const cy = y - off;
    for (const p of plats) if (circBox(x, cy, CR - 0.8, p)) return true;
    for (const b of bodies) {
      const bb = b.bb;
      if (x + CR + HT < bb.x0 || x - CR - HT > bb.x1 || cy + CR < bb.y0 || cy - CR > bb.y1) continue;
      for (let i = 0; i < b.local.length - 1; i++) {
        const ax = b.wx[i], ay = b.wy[i];
        const dx = b.wx[i + 1] - ax, dy = b.wy[i + 1] - ay;
        const l2 = dx * dx + dy * dy || 1e-6;
        const t = constrain(((x - ax) * dx + (cy - ay) * dy) / l2, 0, 1);
        const ex = x - (ax + t * dx), ey = cy - (ay + t * dy);
        const R = CR + HT - 0.8;
        if (ex * ex + ey * ey < R * R) return true;
      }
    }
  }
  return false;
}
 
// perigos: serras pendulares e bolas de fogo (posição depende só de `anim`)
function sawPos(sw) {
  const th = sw.amp * Math.sin(TAU * (anim / 60) / sw.per + sw.phase);
  return { th, x: sw.px + sw.len * Math.sin(th), y: sw.py + sw.len * Math.cos(th) };
}
function fireInfo(f) {
  const v = Math.sqrt(2 * FG * (FBASE - f.top));
  const flight = 2 * v / FG;
  const t = (anim + f.phase) % (flight + f.wait);
  if (t >= flight) return null;
  return { x: f.x, y: FBASE - v * t + 0.5 * FG * t * t };
}
function hazardHit() {
  for (const sw of (lvl.saws || [])) {
    const p = sawPos(sw);
    for (const off of CIRC) if (Math.hypot(ch.x - p.x, ch.y - off - p.y) < sw.r + CR - 4) return 'Serra!';
  }
  for (const f of (lvl.fire || [])) {
    const p = fireInfo(f);
    if (!p || p.y > H - 8) continue;
    for (const off of CIRC) if (Math.hypot(ch.x - p.x, ch.y - off - p.y) < FR + CR - 4) return 'Queimou!';
  }
  return null;
}
 
// personagem contra cada SEGMENTO de cada traço (qualquer direção)
function charVsBodies() {
  for (const b of bodies) {
    const bb = b.bb;
    if (ch.x + CR + HT < bb.x0 || ch.x - CR - HT > bb.x1 ||
        ch.y + 2 < bb.y0 || ch.y - 60 > bb.y1) continue;
    for (let i = 0; i < b.local.length - 1; i++) {
      for (const off of CIRC) {
        const cx = ch.x, cy = ch.y - off;
        const ax = b.wx[i], ay = b.wy[i];
        const dx = b.wx[i + 1] - ax, dy = b.wy[i + 1] - ay;
        const l2 = dx * dx + dy * dy || 1e-6;
        const t = constrain(((cx - ax) * dx + (cy - ay) * dy) / l2, 0, 1);
        const qx = ax + t * dx, qy = ay + t * dy;
        const ex = cx - qx, ey = cy - qy, d2 = ex * ex + ey * ey;
        const R = CR + HT;
        if (d2 >= R * R) continue;
        const d = Math.sqrt(d2);
        const nx = d > 1e-6 ? ex / d : 0, ny = d > 1e-6 ? ey / d : -1;
        const pen = R - d;
        resolveCharBody(b, qx, qy, nx, ny, pen);
      }
    }
  }
}
 
function resolveCharBody(b, qx, qy, nx, ny, pen) {
  const rx = qx - b.x, ry = qy - b.y;
  const ib = b.asleep ? 0 : b.im, iI = b.asleep ? 0 : b.iI;
  let vbx = b.asleep ? 0 : b.vx - b.w * ry;
  let vby = b.asleep ? 0 : b.vy + b.w * rx;
  const vn = (ch.vx - vbx) * nx + (ch.vy - vby) * ny;
  if (vn < 0) {
    const rn = rx * ny - ry * nx;
    const j = -vn / (1 / MC + ib + rn * rn * iI);
    ch.vx += j * nx / MC; ch.vy += j * ny / MC;
    if (b.asleep) {
      if (Math.abs(nx) > 0.5 || vn < -2.5) wake(b);   // empurrão lateral ou pancada acorda
    }
    if (!b.asleep) {
      b.vx -= j * nx * b.im; b.vy -= j * ny * b.im; b.w -= rn * j * b.iI;
    }
    // atrito só quando o jogador está parado (senão ele "não anda")
    if (!ch.input) {
      const ib2 = b.asleep ? 0 : b.im, iI2 = b.asleep ? 0 : b.iI;
      vbx = b.asleep ? 0 : b.vx - b.w * ry; vby = b.asleep ? 0 : b.vy + b.w * rx;
      const tx = -ny, ty = nx;
      const vt = (ch.vx - vbx) * tx + (ch.vy - vby) * ty;
      const rt = rx * ty - ry * tx;
      let jt = -vt / (1 / MC + ib2 + rt * rt * iI2);
      jt = constrain(jt, -MU * j, MU * j);
      ch.vx += jt * tx / MC; ch.vy += jt * ty / MC;
      if (!b.asleep) { b.vx -= jt * tx * b.im; b.vy -= jt * ty * b.im; b.w -= rt * jt * b.iI; }
    }
  }
  // correção de posição dividida pelas massas inversas
  const tot = 1 / MC + ib;
  const shareC = (1 / MC) / tot, shareB = ib / tot;
  ch.x += nx * pen * shareC; ch.y += ny * pen * shareC;
  if (!b.asleep) { b.x -= nx * pen * shareB; b.y -= ny * pen * shareB; updateWorld(b); }
  if (ny < -0.5) ch.grounded = true;
}
 
// ------------------------------------------------------------- física
function stepPhysics() {
  // controle
  const wasG = ch.grounded;
  ch.grounded = false;
  const L = keys['KeyA'] || keys['ArrowLeft'], R = keys['KeyD'] || keys['ArrowRight'];
  const dir = (R ? 1 : 0) - (L ? 1 : 0);
  ch.input = dir !== 0;
  if (dir) ch.face = dir;
  ch.vx += (dir * SPEED - ch.vx) * (wasG ? 0.35 : 0.12);
  ch.coyote = wasG ? 6 : ch.coyote - 1;
  ch.jumpBuf = Math.max(0, ch.jumpBuf - 1);
  if (ch.jumpBuf > 0 && ch.coyote > 0) { ch.vy = -JUMP; ch.coyote = 0; ch.jumpBuf = 0; }
 
  // degrau pequeno (até 11 px, ex.: a espessura do traço): o boneco sobe sozinho
  if (dir && wasG) {
    const nx = ch.x + dir * 4;
    if (hitsAny(nx, ch.y)) {
      for (let h = 2; h <= 11; h++) if (!hitsAny(nx, ch.y - h)) { ch.y -= h; break; }
    }
  }
  for (let s = 0; s < SUB; s++) {
    ch.vy += GRAV * DT; ch.x += ch.vx * DT; ch.y += ch.vy * DT;
    for (const b of bodies) {
      if (!b.asleep) {
        b.vy += GRAV * DT;
        b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT;
        b.w *= 0.998;
      }
      updateWorld(b);
    }
    for (let it = 0; it < 6; it++) {   // várias iterações: o traço fica apoiado nas duas pontas ao mesmo tempo
      for (const b of bodies) {
        if (b.asleep) continue;
        for (const p of plats) {
          const bb = b.bb;
          if (bb.x1 < p.x || bb.x0 > p.x + p.w || bb.y1 < p.y || bb.y0 > p.y + p.h) continue;
          for (let i = 0; i < b.local.length; i++) vertexVsBox(b, i, p);
        }
      }
      charVsPlats();
      charVsBodies();
    }
  }
  // dormir traços que pararam
  for (const b of bodies) {
    if (b.asleep) continue;
    const sp = b.vx * b.vx + b.vy * b.vy;
    if (sp < 0.0009 && Math.abs(b.w) < 0.004) b.still++; else b.still = 0;
    if (b.still > 45) { b.asleep = true; b.vx = b.vy = b.w = 0; }
  }
  bodies = bodies.filter(b => b.y < H + 400);
  // botões no chão: cada vez que o boneco pisa, o grupo alterna (plataformas azuis abrem, roxas fecham)
  for (const p of plates) {
    const on = ch.grounded && ch.x > p.x && ch.x < p.x + p.w && Math.abs(ch.y - p.y) < 4;
    if (on && !p.down) {
      gOn[p.g] = !gOn[p.g];
      flash((gOn[p.g] ? p.msgOn : p.msgOff) || 'Clique!', 1500);
    }
    p.down = on;
  }
  if (ch.grounded && Math.abs(ch.vx) > 0.3) ch.ph += Math.abs(ch.vx) * 0.08;
  else if (!ch.grounded) ch.ph += 0.05;
}
 
// ------------------------------------------------------------- lógica
function update() {
  anim++;
  updateMovers();
  if (state === 'draw') {
    if (millis() >= drawEnd) { endDraw(); return; }
    if (cur && mouseIsPressed) addPoint(constrain(mouseX, 0, W), constrain(mouseY, 0, H));
  } else if (state === 'play') {
    // o tempo das pontes só corre enquanto se joga (pausa durante o desenho)
    for (const b of bodies) b.age++;
    bodies = bodies.filter(b => b.age < b.life);
    stepPhysics();
    for (const t of triggers) {
      if (!t.done && ch.x >= t.x && ch.grounded && (t.maxY === undefined || ch.y < t.maxY) &&
          (t.needOn === undefined || gOn[t.needOn])) {
        t.done = true;
        flash('Nova chance de desenhar!', 1500);
        rodada++;
        beginDraw(lvl.ink[Math.min(rodada, lvl.ink.length - 1)]);
        return;
      }
    }
    for (const t of triggers) {         // dica: elevador congelado baixo demais para a tinta
      if (!t.done && t.maxY !== undefined && gOn[t.needOn] && ch.x >= t.x && ch.grounded && ch.y >= t.maxY)
        flash('Elevador baixo demais para a tinta! Volte ao botão, libere-o e congele mais alto.', 400);
    }
    const hz = HAZ && hazardHit();
    if (hz) { flash(hz + ' Recomeçando a fase…', 1500); startLevel(levelIdx); return; }
    if (ch.y > H + 80) { flash('Caiu! Recomeçando a fase…', 1500); startLevel(levelIdx); return; }
    const g = lvl.goal;
    if (Math.abs(ch.x - g[0]) < 26 && ch.y > g[1] - 70 && ch.y < g[1] + 20) {
      state = 'win'; winAt = millis();
    }
  } else if (state === 'win') {
    if (millis() - winAt > 1600) {
      if (levelIdx + 1 < LEVELS.length) startLevel(levelIdx + 1);
      else state = 'end';
    }
  }
}
 
function addPoint(x, y) {
  const last = cur[cur.length - 1];
  const lx = last.x, ly = last.y;
  let d = dist(lx, ly, x, y);
  if (d < 3) return;
  if (d > inkLeft) {
    const t = inkLeft / d;
    x = lx + (x - lx) * t; y = ly + (y - ly) * t; d = inkLeft;
    if (d < 1) return;
  }
  const steps = Math.ceil(d / SEG);
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    cur.push({ x: lerp(lx, x, t), y: lerp(ly, y, t) });
  }
  inkLeft -= d;
}
 
function flash(t, ms) { msg = t; msgUntil = millis() + ms; }
 
// -------------------------------------------------------------- entrada
function inCanvas() { return mouseX >= 0 && mouseX <= W && mouseY >= 0 && mouseY <= H; }
 
function mousePressed() {
  if (state === 'menu' || state === 'end') { startLevel(0); return false; }
  if (state === 'draw' && inCanvas() && inkLeft > 1) {
    cur = [{ x: mouseX, y: mouseY }];
    pending.push(cur);
  }
}
 
function mouseReleased() {
  if (cur && cur.length < 2) pending = pending.filter(p => p !== cur);
  cur = null;
}
 
function keyPressed() {
  const k = (key || '').toLowerCase();
  if (k === 'r' && state !== 'menu') { startLevel(levelIdx); return false; }
  if (state === 'draw') {
    if (key === 'Enter') endDraw();
    if (k === 'z' && pending.length) { inkLeft += strokeLen(pending.pop()); cur = null; }
    if (k === 'c') { for (const p of pending) inkLeft += strokeLen(p); pending = []; cur = null; }
  }
  if (state === 'play' && (k === ' ' || k === 'arrowup' || k === 'w')) ch.jumpBuf = 6;
  if (k === ' ' || k.startsWith('arrow')) return false;
}
 
// teclas lidas direto do navegador (event.code) e zeradas ao perder o foco,
// para uma tecla nunca ficar "presa" e o boneco andar sozinho
window.addEventListener('keydown', e => { keys[e.code] = true; });
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
 
// ------------------------------------------------------------- desenho
function draw() {
  update();
  render();
  updateHud();
}
 
function render() {
  background(20, 22, 30);
  ambientLight(115);
  directionalLight(255, 238, 215, 0.4, 0.7, -1);
  push();
  translate(-W / 2, -H / 2, 0);   // a partir daqui: coordenadas em pixels, origem no canto
  drawBackWall();
  drawPlats();
  drawMovers();
  drawGoal();
  noStroke();
  for (const b of bodies) {
    push();
    translate(b.x, b.y, 0);
    rotateZ(b.a);
    const f = 1 - b.age / b.life;                     // fração de vida restante
    if (f < 0.3 && Math.floor(b.age / 6) % 2 === 0) fill(255, 235, 200);   // pisca no fim
    else fill(lerp(235, 226, f), lerp(40, 99, f), lerp(40, 42, f));        // laranja -> vermelho
    if (b.geom) model(b.geom); else strokeBoxes(b.local);
    pop();
    // barrinha de tempo flutuando acima da ponte
    push();
    translate(b.bb.x0 / 2 + b.bb.x1 / 2, b.bb.y0 - 14, 60);
    fill(60); box(44, 6, 2);
    translate(-22 * (1 - f), 0, 2);
    fill(f < 0.3 ? color(240, 70, 60) : color(250, 210, 80)); box(44 * f, 4, 2);
    pop();
  }
  fill(255, 176, 96);
  for (const pts of pending) strokeBoxes(pts);
  drawCharacter();
  drawHazards();
  drawBars();
  if (state === 'draw') {
    // no plano z = 0 a câmera padrão mapeia 1 unidade = 1 pixel, então o círculo
    // fica exatamente na ponta do mouse (com z > 0 a perspectiva o desloca).
    // O teste de profundidade é desligado para ele não sumir atrás das plataformas.
    const gl = drawingContext;
    gl.disable(gl.DEPTH_TEST);
    push();
    translate(mouseX, mouseY, 0);
    noFill(); stroke(255); strokeWeight(2);
    circle(0, 0, 16);
    pop();
    gl.enable(gl.DEPTH_TEST);
  }
  pop();
}
 
function strokeBoxes(pts) {
  if (pts.length === 1) { push(); translate(pts[0].x, pts[0].y, 0); sphere(HT); pop(); return; }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1];
    const dx = c.x - a.x, dy = c.y - a.y;
    push();
    translate((a.x + c.x) / 2, (a.y + c.y) / 2, 0);
    rotateZ(Math.atan2(dy, dx));
    box(Math.hypot(dx, dy) + THICK * 0.6, THICK, 14);
    pop();
  }
}
 
// plataformas móveis (azul = abre ao pisar no botão, roxa = fecha) e botões
function drawMovers() {
  noStroke();
  for (const m of movers) {
    const c = m.lift ? (gOn[m.g] ? [110, 180, 235] : [235, 150, 50]) : (m.inv ? [150, 80, 200] : [50, 150, 210]);
    push();
    translate(m.x + m.w / 2, m.y + m.h / 2, 0);
    fill(c[0], c[1], c[2]); box(m.w, m.h, 44);
    translate(0, -m.h / 2 + 3, 0);
    fill(c[0] + 60, c[1] + 60, c[2] + 40); box(m.w, 6, 46);
    pop();
  }
  for (const p of plates) {
    push();
    translate(p.x + p.w / 2, p.y - (p.down ? 1 : 3), 0);
    fill(235, 190, 60); box(p.w, p.down ? 2 : 6, 36);
    translate(0, -10, 0);
    const on = !!gOn[p.g];
    fill(on ? color(90, 220, 140) : color(150, 60, 60)); sphere(4);
    pop();
  }
}
 
// serras pendulares e bolas de fogo
function drawHazards() {
  noStroke();
  for (const sw of (lvl.saws || [])) {
    const p = sawPos(sw);
    push();
    translate(sw.px, sw.py, 0);
    fill(90, 96, 110); sphere(6);
    push(); translate(0, -sw.py / 2, 0); fill(60, 64, 76); box(6, sw.py, 6); pop();
    rotateZ(-p.th);
    translate(0, sw.len / 2, 0);
    fill(130, 136, 150); box(4, sw.len, 4);
    translate(0, sw.len / 2, 0);
    rotateZ(anim * 0.3);
    fill(200, 205, 215);
    push(); rotateX(HALF_PI); cylinder(sw.r - 4, 8); pop();
    for (let i = 0; i < 10; i++) {
      push();
      rotateZ(i * TAU / 10);
      translate(0, sw.r - 3, 0);
      rotateZ(QUARTER_PI);
      fill(225, 70, 60); box(8, 8, 8);
      pop();
    }
    pop();
  }
  for (const f of (lvl.fire || [])) {
    const p = fireInfo(f);
    if (!p) continue;
    push();
    translate(p.x, p.y, 0);
    emissiveMaterial(255, 120, 20);
    fill(255, 130, 30); sphere(FR, 14, 10);
    translate(0, 8, 0);
    emissiveMaterial(255, 220, 90);
    fill(255, 220, 90); sphere(FR * 0.55, 10, 8);
    pop();
  }
}
 
function drawBackWall() {
  push();
  translate(W / 2, H / 2, -70);
  noStroke(); fill(30, 34, 46);
  plane(W * 1.5, H * 1.5);
  stroke(48, 54, 74); strokeWeight(1);
  for (let x = -720; x <= 720; x += 60) line(x, -405, x, 405);
  for (let y = -405; y <= 405; y += 60) line(-720, y, 720, y);
  pop();
  // lava no fundo dos abismos
  push();
  translate(W / 2, H - 6, 10);
  noStroke(); fill(226, 99, 42);
  box(W, 12, 40);
  pop();
}
 
function drawPlats() {
  noStroke();
  for (const p of visPlats) {
    push();
    translate(p.x + p.w / 2, p.y + p.h / 2, 0);
    fill(74, 84, 112);
    box(p.w, p.h, 70);
    pop();
    push();
    translate(p.x + p.w / 2, p.y + 3, 0);
    fill(120, 134, 172);
    box(p.w, 6, 72);
    pop();
  }
}
 
function drawGoal() {
  const g = lvl.goal;
  const wave = Math.sin(millis() * 0.004) * 0.25;
  noStroke();
  push();
  translate(g[0], g[1] - 30, 0);
  fill(235); cylinder(2, 60);
  pop();
  push();
  translate(g[0] + 13, g[1] - 52, 0);
  rotateY(wave);
  fill(60, 190, 130); box(26, 16, 2);
  pop();
}
 
function drawCharacter() {
  const moving = ch.grounded ? Math.abs(ch.vx) > 0.3 : true;
  const sw = moving ? Math.sin(ch.ph * 3) * 0.7 : 0;
  noStroke();
  push();
  translate(ch.x, ch.y, 0);
  rotateY(ch.face * 0.55);
  fill(40, 50, 80);
  for (const s of [-1, 1]) {
    push(); translate(s * 5, -18, 0); rotateX(s * sw); translate(0, 9, 0); box(7, 18, 8); pop();
  }
  fill(43, 95, 217);
  push(); translate(0, -32, 0); box(20, 26, 12); pop();
  fill(240, 225, 200);
  for (const s of [-1, 1]) {
    push(); translate(s * 13, -40, 0); rotateX(-s * sw); translate(0, 8, 0); box(5, 18, 5); pop();
  }
  push();
  translate(0, -54, 0);
  fill(245, 225, 195); sphere(10);
  fill(30); translate(-3.5, -1, 8.5); sphere(1.6); translate(7, 0, 0); sphere(1.6);
  pop();
  pop();
}
 
// a ponte que vai sumir primeiro
function soonest() {
  let best = bodies[0];
  for (const b of bodies) if (b.life - b.age < best.life - best.age) best = b;
  return best;
}
 
// barras de tempo e tinta dentro do canvas
function drawBars() {
  if (state === 'play' && bodies.length) {
    const b = soonest(), f = 1 - b.age / b.life;
    noStroke();
    push(); translate(W / 2, 14, 60); fill(60); box(404, 10, 2); pop();
    push(); translate(W / 2 - 200 * (1 - f), 14, 62);
    fill(f < 0.3 ? color(240, 70, 60) : color(250, 210, 80)); box(400 * f, 6, 2); pop();
    return;
  }
  if (state !== 'draw') return;
  const left = Math.max(0, (drawEnd - millis()) / (DRAW_TIME * 1000));
  noStroke();
  push(); translate(W / 2, 14, 60); fill(60); box(404, 10, 2); pop();
  push(); translate(W / 2 - 200 * (1 - left), 14, 62);
  fill(left < 0.3 ? color(240, 70, 60) : color(250, 210, 80));
  box(400 * left, 6, 2); pop();
  const ink = inkLeft / inkMax;
  push(); translate(W / 2, 30, 60); fill(60); box(404, 10, 2); pop();
  push(); translate(W / 2 - 200 * (1 - ink), 30, 62); fill(43, 95, 217); box(400 * ink, 6, 2); pop();
}
 
// ------------------------------------------------------------------ HUD
function updateHud() {
  let s = '';
  if (millis() < msgUntil) s += `<b style="color:#ffb060">${msg}</b><br>`;
  if (state === 'menu') {
    s = '<b>RISCA E ATRAVESSA</b> — clique no jogo para começar.<br>Desenhe com o mouse (10 s), depois leve o boneco até a bandeira.';
  } else if (state === 'end') {
    s = '<b>Você completou todas as fases! 🎉</b> Clique para jogar de novo.';
  } else if (state === 'win') {
    s += '<b style="color:#6ce0a8">Fase completa!</b>';
  } else if (state === 'draw') {
    const secs = Math.ceil(Math.max(0, (drawEnd - millis()) / 1000));
    s += `<b>Fase ${levelIdx + 1}/${LEVELS.length} · ${lvl.name}</b> — ${lvl.hint}<br>` +
         `✏️ <b>DESENHE!</b> ⏱ ${secs}s · tinta ${Math.round(inkLeft / inkMax * 100)}% · ` +
         `Enter: terminar · Z: desfazer · C: limpar`;
  } else {
    s += `<b>Fase ${levelIdx + 1}/${LEVELS.length} · ${lvl.name}</b> — A/D ou ←/→: andar · W/Espaço/↑: pular · R: reiniciar`;
    if (bodies.length) {
      const b = soonest(), t = (b.life - b.age) / 60;
      s += `<br>⏳ <b style="color:${t < 2 ? '#ff6050' : '#ffd250'}">A ponte some em ${t.toFixed(1)} s — corra!</b>`;
    }
  }
  if (s !== lastHud) { hud.html(s); lastHud = s; }
}
 