const USE_FILTER = true;             // set to false if the screen ever turns black (disables the shader)

// ---------------------------------------------------------------- timeline and world
const T_FLASH = 14;                  // the camera crosses the mirror (hidden by a white flash)
const T_WALK0 = 14.2;                // she starts walking
const SPEED = 2.0;                   // metres per second along the path
const STRIDE = 1.9;                  // length of one full walking cycle (two steps), in metres
const S0 = 3.5;                      // she starts 3.5 m along the path
const APPLE = { x: 0, y: -2.0, z: -24 };
const FINAL_EYE = [0, -2.0, -19];    // the last, fixed shot (level, looking at -z)
const N_TREES = 180, N_FLAKES = 340, N_SPARKS = 36, SEE = 36;
const FOG = [44, 57, 88];            // distant trees fade to this colour

// the maze: a 7 x 7 grid of 3 m cells. ROUTE = the open cells (c, r), the rest is hedge
const ROUTE = [[2,0],[2,1],[3,1],[4,1],[5,1],[5,2],[5,3],[4,3],[3,3],[2,3],[2,4],[2,5],[3,5],[4,5],[5,5],[5,6]];
const cellX = c => 3 * c - 13.5;
const cellZ = r => 34.5 - 3 * r;

let T = 0, playing = true, lastMs = 0;
let T_F0, T_ARR, DURATION;           // set once the path is built
let path = [], S_FOREST = 0, S_STOP = 0;
let hedges = [], hedgeLights = [], trees = [], flakes = [], sparks = [];
let card, label, glowFilter, CS = null;

// ---------------------------------------------------------------- small helpers
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const ss = (a, b, x) => { const k = constrain((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const pathX = z => 2.5 * sin(z * 0.07) * (1 - ss(-2, -18, z));      // the forest path wiggles, then straightens

function frameSize() {
  const w = min(windowWidth, windowHeight * 16 / 9);               // horizontal 16:9
  return [w, w * 9 / 16];
}

// Chaikin corner cutting: rounds the sharp turns of the maze route
function chaikin(p, n) {
  for (let k = 0; k < n; k++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}

// one long path: the maze, then the forest. She walks along it at constant speed
function buildPath() {
  let pts = [[cellX(2), 43.5]];
  for (const [c, r] of ROUTE) pts.push([cellX(c), cellZ(r)]);
  pts.push([cellX(5), 13.5]);
  pts = chaikin(pts, 2);
  const mazePts = pts.length;
  for (let z = 11; z >= -18; z -= 1) pts.push([lerp(cellX(5), pathX(z), ss(14, 6, z)), z]);
  let s = 0;
  path = pts.map((q, i) => {
    if (i > 0) s += dist(q[0], q[1], pts[i - 1][0], pts[i - 1][1]);
    if (i === mazePts) S_FOREST = s;
    return { x: q[0], z: q[1], s };
  });
  S_STOP = s;
  T_F0 = T_WALK0 + (S_FOREST - S0) / SPEED;       // she enters the forest
  T_ARR = T_WALK0 + (S_STOP - S0) / SPEED;        // she reaches the clearing
  DURATION = T_ARR + 19;
}

// position and direction at distance s along the path
function pathAt(s) {
  s = constrain(s, 0, S_STOP);
  let i = 1;
  while (i < path.length - 1 && path[i].s < s) i++;
  const a = path[i - 1], b = path[i], k = (s - a.s) / max(1e-6, b.s - a.s);
  const dx = b.x - a.x, dz = b.z - a.z, d = max(1e-6, Math.hypot(dx, dz));
  return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), dx: dx / d, dz: dz / d };
}

function distToPath(x, z) {
  let m = 1e9;
  for (const p of path) m = min(m, Math.hypot(p.x - x, p.z - z));
  return m;
}

// smooth heading: looks around her instead of at 1 point, so turns are not abrupt
function headingAt(s) {
  const a = pathAt(s - 1), b = pathAt(s + 1.5);
  return atan2(-(b.x - a.x), -(b.z - a.z));
}

function setup() {
  const [w, h] = frameSize();
  createCanvas(w, h, WEBGL);
  pixelDensity(1);
  perspective(PI / 3.4, w / h, 0.05, 400);
  buildPath();

  // hedges: every cell that is not part of the route
  const open = new Set(ROUTE.map(([c, r]) => c + ',' + r));
  for (let c = 0; c < 7; c++) for (let r = 0; r < 7; r++) {
    if (open.has(c + ',' + r)) continue;
    hedges.push({ x: cellX(c), z: cellZ(r) });
    if (hash(c * 7 + r) > 0.55) hedgeLights.push({ x: cellX(c) + (hash(c + r * 3) - 0.5) * 2.4, z: cellZ(r) + (hash(c * 5 + r) - 0.5) * 2.4 });
  }

  // trees: never close to the path, the maze or the clearing, so they do not hide the action
  for (let i = 0; i < 2600 && trees.length < N_TREES; i++) {
    const x = -45 + hash(i * 3) * 90, z = -50 + hash(i * 5 + 1) * 105;
    if (distToPath(x, z) < 5.5) continue;
    if (x > -16 && x < 7 && z > 14 && z < 40) continue;
    if (z < -8 && abs(x) < 13) continue;
    trees.push({ x, z, s: 0.9 + hash(i * 11) });
  }
  // snow: many tiny flakes (only the ones near the camera are drawn)
  for (let i = 0; i < N_FLAKES; i++) flakes.push({ x: hash(i) * 24, y: hash(i + 500) * 6, z: hash(i + 900) * 24, v: 0.25 + hash(i + 77) * 0.3, r: 0.009 + hash(i + 41) * 0.011 });
  for (let i = 0; i < N_SPARKS; i++) sparks.push({ a: hash(i + 3) * TWO_PI, r: 0.9 + hash(i + 8) * 0.9, h: (hash(i + 13) - 0.5) * 1.8, v: 0.3 + hash(i + 21) * 0.5 });

  // the end title: drawn once in 2D, used as a texture
  card = createGraphics(1200, 340);
  card.fill(255, 238, 215);
  card.textFont('Georgia');
  card.textAlign(CENTER, CENTER);
  try { card.drawingContext.shadowColor = 'rgba(255,110,90,0.9)'; card.drawingContext.shadowBlur = 22; } catch (e) {}
  try { card.drawingContext.letterSpacing = '10px'; } catch (e) {}
  card.textSize(60);
  card.text('THROUGH THE', 600, 85);
  card.textSize(96);
  card.text('LOOKING GLASS', 600, 175);
  try { card.drawingContext.letterSpacing = '6px'; } catch (e) {}
  card.textSize(34);
  card.text('eau de parfum', 600, 285);

  // the label on the bottle
  label = createGraphics(512, 300);
  label.background(244, 230, 200);
  label.noFill(); label.stroke(180, 140, 60); label.strokeWeight(6); label.rect(14, 14, 484, 272, 18);
  label.strokeWeight(2); label.rect(30, 30, 452, 240, 12);
  label.noStroke(); label.fill(120, 25, 35);
  label.textFont('Georgia'); label.textAlign(CENTER, CENTER);
  label.textSize(40); label.text('THROUGH THE', 256, 95);
  label.textSize(52); label.text('LOOKING GLASS', 256, 150);
  label.fill(160, 110, 40); label.textSize(26); label.text('eau de parfum', 256, 210);
  label.textSize(20); label.text('50 ml', 256, 246);

  if (USE_FILTER) glowFilter = createFilterShader(FILTER_SRC);
  initHint();
}

// the post-processing shader: soft glow on bright areas, a touch of colour, vignette and film grain
const FILTER_SRC = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D tex0;
uniform float uT;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = vTexCoord;
  vec4 c = texture2D(tex0, uv);
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398;
    vec2 o = vec2(cos(a), sin(a)) * 0.006;
    glow += max(texture2D(tex0, uv + o).rgb - 0.7, 0.0);
    glow += max(texture2D(tex0, uv + o * 2.0).rgb - 0.7, 0.0);
  }
  vec3 col = c.rgb + glow * 0.2;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, 0.7);                                   // muted colours
  col = col / (col + 0.22) * 1.22;                                // soft filmic curve (no flat, saturated look)
  col += vec3(-0.012, 0.008, 0.03) * (1.0 - l);                   // cold, slightly teal shadows
  col *= mix(vec3(0.97, 1.0, 1.04), vec3(1.05, 1.0, 0.93), smoothstep(0.35, 0.9, l));   // warm highlights
  vec2 d = uv - 0.5;
  float v = smoothstep(0.9, 0.2, length(d * vec2(1.0, 0.85)));
  col *= mix(0.42, 1.0, v);
  col += (hash(uv * 800.0 + vec2(uT)) - 0.5) * 0.055;
  gl_FragColor = vec4(col, 1.0);
}`;

function windowResized() {
  const [w, h] = frameSize();
  resizeCanvas(w, h);
  perspective(PI / 3.4, w / h, 0.05, 400);
}

function keyPressed() {
  if (key === ' ') { toggle(); return false; }
  if (hintEl && key !== 'r' && key !== 'R') { toggle(); return; }              // any key turns the sound on
  if (key === 'r' || key === 'R') { T = 0; playing = true; CS = null; resumeAudio(); resyncMusic(); }
}
function mousePressed() { toggle(); }

// the first tap only turns the sound on; the next ones pause / play
let lastToggle = 0;
function toggle() {
  const n = millis(); if (n - lastToggle < 350) return; lastToggle = n;      // a phone tap can fire twice: ignore the second one
  if (hintEl) { hintEl.remove(); hintEl = null; }                              // the hint always goes away on the first tap
  if (!audioReady()) { startAudio(); return; }
  playing = !playing;
  if (playing) resumeAudio(); else suspendAudio();
}

// the camera follows its target with a little delay: slower, calmer movements (a big jump = a cut, no smoothing)
function smoothCam(cam, dt, cut) {
  if (!CS || cut || Math.hypot(cam.e[0] - CS.e[0], cam.e[1] - CS.e[1], cam.e[2] - CS.e[2]) > 2.5) CS = { e: cam.e.slice(), t: cam.t.slice() };
  else {
    const k = 1 - Math.exp(-dt * 3.5);
    for (let i = 0; i < 3; i++) { CS.e[i] += (cam.e[i] - CS.e[i]) * k; CS.t[i] += (cam.t[i] - CS.t[i]) * k; }
  }
  return { e: CS.e.slice(), t: CS.t.slice() };
}

// ---------------------------------------------------------------- the film
function draw() {
  const now = millis();
  const dt = min(0.1, (now - lastMs) / 1000);
  lastMs = now;
  if (playing) T = min(DURATION, T + dt);

  const dark = 1 - ss(0, 1.6, T);                                    // fade in from black
  const flash = constrain(ss(12.3, T_FLASH, T) - ss(T_FLASH + 0.1, 16.2, T), 0, 1);
  const m = 1 - dark;
  const inHouse = T < T_FLASH + 0.05;
  const G = inHouse ? null : girlState();
  const O = inHouse ? null : owlState();
  const cam = inHouse ? smoothCam(houseCamera(), dt, true) : smoothCam(worldCamera(G, O), playing ? dt : 0, false);

  const bg = inHouse ? [14, 10, 14] : [40, 52, 82];
  background(lerp(bg[0], 255, flash) * m, lerp(bg[1], 255, flash) * m, lerp(bg[2], 255, flash) * m);
  camera(cam.e[0], cam.e[1], cam.e[2], cam.t[0], cam.t[1], cam.t[2], 0, 1, 0);
  noStroke();

  if (inHouse) {
    const glow = ss(8, 13.8, T);
    houseLights(m, flash, glow);
    drawHouse(glow);
    girl(0.9, -2.3, 0.51, 0.1 + 0.9 * ss(4, 9, T), 0, 0, 0, false);  // she raises her hand to the mirror
    drawMirrorMagic(glow);
  } else {
    worldLights(m, flash, G, O);
    drawGround();
    drawTrees(cam);
    drawMaze(cam);
    girl(G.x, G.z, G.yaw, G.arm, G.bob, G.phase, G.move, G.lantern);
    owl(O.x, O.y, O.z, O.yaw, O.flap, O.sc);
    drawHero(m);
    drawSnow(cam);
    drawHalo(m);
  }

  playMusic();
  updateTitle();
  if (USE_FILTER && glowFilter) {
    glowFilter.setUniform('uT', T);
    filter(glowFilter);
  }
}

// ---------------------------------------------------------------- characters' movement
function girlState() {
  const sg = constrain(S0 + SPEED * (T - T_WALK0), S0, S_STOP);
  const p = pathAt(sg);
  let yaw = headingAt(sg);
  let x = p.x, z = p.z, arm = 0.55, travelled = sg, move = 1;
  const tA = T - T_ARR;
  if (tA > 0) {                                                      // in the clearing she steps aside and looks at the apple
    const k = ss(0, 5, tA);
    x = lerp(p.x, -2.3, k); z = lerp(p.z, APPLE.z + 0.5, k);
    const face = atan2(-(APPLE.x - x), -(APPLE.z - z));
    yaw = lerp(yaw, face, ss(2, 5, tA));
    travelled = S_STOP + 6 * k;
    move = 1 - ss(2.5, 5, tA);                                       // she slows down and stops
    arm = lerp(0.55, 0.35, k);
  }
  const phase = TWO_PI * travelled / STRIDE;                         // the walking cycle follows the distance walked
  const bob = -0.03 * (0.5 + 0.5 * cos(2 * phase)) * move;           // body rises mid-step, dips between steps
  return { x, z, yaw, arm, bob, phase, move, lantern: true, s: sg };
}

// the owl flies ahead of her (above the hedges in the maze, lower in the forest), then circles the apple
function owlState() {
  const sg = constrain(S0 + SPEED * (T - T_WALK0), S0, S_STOP);
  const p = pathAt(min(S_STOP, sg + 9)), q = pathAt(min(S_STOP, sg + 11));
  const nx = -p.dz, nz = p.dx;
  const y = lerp(-3.2, -2.4, ss(T_F0 - 2, T_F0 + 1, T)) + 0.25 * sin(T * 1.6);
  const sway = 0.7 * sin(T * 0.7);
  let o = { x: p.x + nx * sway, y, z: p.z + nz * sway, yaw: atan2(-(q.x - p.x), -(q.z - p.z)), flap: 0.25 + 0.55 * sin(T * 6), sc: 1.15 };
  const tA = T - T_ARR;
  if (tA > 0) {
    const ang = tA * 0.6, k = ss(0, 3, tA);
    const bx = APPLE.x + cos(ang) * 3.2, bz = APPLE.z + sin(ang) * 3.2;
    o.x = lerp(o.x, bx, k); o.z = lerp(o.z, bz, k); o.y = lerp(o.y, -2.7 + 0.25 * sin(T * 1.6), k);
    o.yaw = lerp(o.yaw, atan2(cos(ang), sin(ang)), k);
  }
  return o;
}

function lanternPos(G) {                                             // where the lantern is in the world
  const a = -G.arm * HALF_PI;
  const lx = 0.2, ly = -1.28 + 0.68 * cos(a), lz = 0.68 * sin(a);
  return { x: G.x + lx * cos(G.yaw) + lz * sin(G.yaw), y: ly + G.bob, z: G.z - lx * sin(G.yaw) + lz * cos(G.yaw) };
}

function applePos() { return { x: APPLE.x, y: APPLE.y + 0.1 * sin(T * 1.1), z: APPLE.z }; }

// ---------------------------------------------------------------- cameras (slow and steady)
function houseCamera() {
  const u = pow(constrain(T / T_FLASH, 0, 1), 1.2);                  // gentle approach to the mirror
  return { e: [lerp(0.3, 0.02, u), -1.55 + 0.02 * sin(T * 0.5), lerp(3.4, -3.3, u)],
           t: [lerp(0.2, 0, u), -1.55, lerp(-3.9, -7, u)] };
}

function worldCamera(G, O) {
  const tA = T - T_ARR;
  // shot: close-up of the owl, flying by on the forest path (the camera rides beside it)
  const c0 = T_F0 + 4, c1 = T_F0 + 11;
  if (T >= c0 && T < c1) {
    const u = (T - c0) / (c1 - c0);
    const p = pathAt(G.s + 9), n = [-p.dz, p.dx], a = lerp(0.1, 1.1, ss(0, 1, u));
    const d = 3.4;
    return { e: [O.x + n[0] * d * cos(a) + p.dx * d * sin(a), O.y + 0.1, O.z + n[1] * d * cos(a) + p.dz * d * sin(a)],
             t: [O.x + p.dx * 0.4, O.y, O.z + p.dz * 0.4] };
  }
  // shot: following her, a little behind, looking between her and the path ahead
  const pe = pathAt(max(0.2, G.s - 3.6));
  const pa = pathAt(G.s + 1), pb = pathAt(G.s + 5);
  let e = [pe.x, -1.65 + 0.015 * sin(T * 1.5), pe.z];
  let t = [lerp(pa.x, pb.x, 0.6), -1.75, lerp(pa.z, pb.z, 0.6)];
  if (tA > 0) {                                                      // last shot: sweep round to face the apple
    const k = ss(0, 8, tA), kt = ss(0, 6, tA);
    e = [lerp(e[0], FINAL_EYE[0], k) + 1.5 * sin(PI * k), lerp(e[1], FINAL_EYE[1], k), lerp(e[2], FINAL_EYE[2], k)];
    t = [lerp(t[0], APPLE.x, kt), lerp(t[1], -2.0, kt), lerp(t[2], APPLE.z, kt)];
  }
  return { e, t };
}

// ---------------------------------------------------------------- lights
function houseLights(m, flash, glow) {
  ambientLight(58 * m + 255 * flash, 46 * m + 255 * flash, 52 * m + 255 * flash);
  directionalLight(80 * m, 100 * m, 150 * m, -1, 0.15, 0.1);                   // moonlight from the window
  lightFalloff(1, 0.2, 0.1);
  pointLight(255 * m, 190 * m, 110 * m, -2.2, -1.6, -1.8);                       // the lamp
  const g = (0.15 + 0.85 * glow) * m;
  pointLight(150 * g, 190 * g, 255 * g, 0, -1.5, -3.3);                          // the mirror glows
}

function worldLights(m, flash, G, O) {
  ambientLight(62 * m + 255 * flash, 76 * m + 255 * flash, 112 * m + 255 * flash);
  directionalLight(110 * m, 130 * m, 190 * m, 0.2, 1, -0.4);                      // moonlight
  lightFalloff(1, 0.05, 0.004);
  const L = lanternPos(G);
  pointLight(255 * m, 175 * m, 95 * m, L.x, L.y, L.z);                             // her lantern
  pointLight(110 * m, 130 * m, 190 * m, O.x, O.y, O.z);                            // a cold glow around the owl
  const a = applePos();
  pointLight(255 * m, 70 * m, 50 * m, a.x, a.y, a.z);                              // the apple
  const kk = ss(2, 9, T - T_ARR) * m;
  if (kk > 0.01) pointLight(255 * kk, 235 * kk, 210 * kk, -2.5, -3.4, FINAL_EYE[2]);   // key light on the bottle
}

// ---------------------------------------------------------------- scene 1: the house
function drawHouse(glow) {
  fill(78, 50, 34); push(); rotateX(HALF_PI); plane(6, 9); pop();                // floor
  fill(34, 26, 30); push(); translate(0, -3, 0); rotateX(-HALF_PI); plane(6, 9); pop();   // ceiling
  fill(92, 36, 46);
  push(); translate(0, -1.5, -4); plane(6, 3); pop();                            // back wall
  push(); translate(-3, -1.5, 0); rotateY(HALF_PI); plane(9, 3); pop();          // left wall
  push(); translate(3, -1.5, 0); rotateY(-HALF_PI); plane(9, 3); pop();          // right wall
  fill(50, 30, 22);
  push(); translate(0, -0.08, -3.97); box(6, 0.16, 0.06); pop();                 // skirting board
  fill(120, 30, 38); push(); translate(0, -0.012, 0); box(3.2, 0.024, 2.4); pop();   // rug
  fill(190, 150, 90); push(); translate(0, -0.016, 0); box(2.8, 0.032, 2.0); pop();
  fill(120, 30, 38); push(); translate(0, -0.019, 0); box(2.6, 0.038, 1.8); pop();

  // window with a pale blue pane (it glows by itself)
  push(); translate(2.97, -1.7, -1.0); rotateY(-HALF_PI);
  fill(46, 30, 24); box(1.5, 1.9, 0.08);
  translate(0, 0, 0.05); fill(150, 175, 235); emissiveMaterial(110, 140, 200); plane(1.25, 1.65);
  emissiveMaterial(0, 0, 0); pop();

  // bookshelf on the left wall
  fill(60, 38, 26); push(); translate(-2.75, -1.1, 1.2); box(0.45, 2.2, 1.7); pop();
  fill(150, 60, 60); push(); translate(-2.5, -1.6, 1.2); box(0.05, 0.3, 1.5); pop();
  fill(70, 100, 130); push(); translate(-2.5, -1.15, 1.2); box(0.05, 0.3, 1.5); pop();
  fill(200, 170, 90); push(); translate(-2.5, -0.7, 1.2); box(0.05, 0.3, 1.5); pop();

  // armchair
  fill(110, 30, 44);
  push(); translate(-1.9, -0.25, 0.9); box(1, 0.5, 1); pop();
  push(); translate(-1.9, -0.75, 0.45); box(1, 0.9, 0.2); pop();
  push(); translate(-2.38, -0.5, 0.9); box(0.2, 0.5, 1); pop();
  push(); translate(-1.42, -0.5, 0.9); box(0.2, 0.5, 1); pop();

  // lamp
  fill(40, 30, 28); push(); translate(-2.2, -0.8, -1.8); cylinder(0.04, 1.6, 8, 1); pop();
  fill(255, 230, 170); emissiveMaterial(160, 120, 60);
  push(); translate(-2.2, -1.65, -1.8); sphere(0.22, 12, 8); pop();
  emissiveMaterial(0, 0, 0);

  mirror(glow);
}

function mirror(glow) {
  fill(196, 154, 66); specularMaterial(255); shininess(40);
  push(); translate(0, -2.7, -3.94); box(1.7, 0.16, 0.12); pop();               // gold frame
  push(); translate(0, -0.3, -3.94); box(1.7, 0.16, 0.12); pop();
  push(); translate(-0.77, -1.5, -3.94); box(0.16, 2.4, 0.12); pop();
  push(); translate(0.77, -1.5, -3.94); box(0.16, 2.4, 0.12); pop();
  push(); translate(0, -2.95, -3.94); sphere(0.1, 10, 8); pop();
  specularMaterial(0);
  fill(60, 80, 110);                                                            // the glass
  emissiveMaterial(20 + 120 * glow, 40 + 150 * glow, 70 + 170 * glow);
  push(); translate(0, -1.5, -3.9); plane(1.38, 2.1); pop();
  emissiveMaterial(0, 0, 0);
}

// the mirror comes alive: ripples spread over the glass and sparkles stream out towards us
function drawMirrorMagic(glow) {
  const gl = drawingContext;
  gl.depthMask(false);
  for (let i = 0; i < 3; i++) {
    const ph = (T * 0.4 + i / 3) % 1;
    const r = 0.1 + ph * 0.7;
    push(); translate(0, -1.5, -3.86);
    fill(190, 225, 255, (1 - ph) * 90 * glow);
    ellipsoid(r, r * 1.5, 0.004, 24, 2);
    pop();
  }
  gl.depthMask(true);
  const a = ss(9.5, 11.5, T);
  if (a < 0.01) return;
  for (let i = 0; i < 50; i++) {
    const p = ((T - 9.5) * 0.3 + hash(i + 30)) % 1;
    const x = (hash(i) * 2 - 1) * 0.55 + sin(i + T * 1.5) * 0.12 * p;
    const y = -1.5 + (hash(i + 9) * 2 - 1) * 0.95;
    const k = (1 - p) * a;
    push(); translate(x, y, -3.85 + p * 4.2);
    fill(200, 230, 255); emissiveMaterial(180 * k, 220 * k, 255 * k);
    sphere(0.022, 6, 4);
    pop();
  }
  emissiveMaterial(0, 0, 0);
}

// ---------------------------------------------------------------- the girl and the owl
// She faces -z at yaw 0. arm: 0 hanging, 1 raised in front.
// phase: walking cycle (one full turn = two steps). k: how much she is walking (0 = standing)
function girl(x, z, yaw, arm, bob, phase, k, lantern) {
  push();
  translate(x, bob, z); rotateY(yaw);

  // legs: thigh swings, knee bends while the leg moves forward, boot stays roughly flat
  for (const s of [-1, 1]) {
    const psi = phase + (s > 0 ? PI : 0);
    const thigh = 0.42 * k * sin(psi);
    const knee = k * (0.1 + 0.85 * max(0, -cos(psi)));
    push(); translate(s * 0.09, -0.72, 0); rotateX(thigh);
    fill(52, 34, 44);
    translate(0, 0.18, 0); cylinder(0.05, 0.36, 8, 1);
    translate(0, 0.18, 0); rotateX(knee);
    translate(0, 0.18, 0); cylinder(0.042, 0.36, 8, 1);
    translate(0, 0.14, -0.04); rotateX(-(thigh + knee) * 0.6);
    fill(30, 24, 28); ellipsoid(0.055, 0.04, 0.1, 8, 5);
    pop();
  }

  rotateZ(0.035 * k * sin(phase));                                                // the hips sway a little
  rotateY(0.06 * k * sin(phase));                                                 // the shoulders turn against the hips
  fill(142, 24, 36);                                                              // red cloak
  push(); translate(0, -1.0, 0); ellipsoid(0.31, 0.34, 0.27, 14, 10); pop();
  push(); translate(0, -0.72, 0); ellipsoid(0.36, 0.14, 0.32, 14, 8); pop();      // flared hem
  push(); translate(0, -1.5, 0.0); ellipsoid(0.17, 0.19, 0.17, 12, 8); pop();     // hood
  fill(230, 192, 170);
  push(); translate(0, -1.45, -0.06); sphere(0.1, 10, 8); pop();                  // face
  fill(60, 36, 30);
  push(); translate(0, -1.5, 0.05); ellipsoid(0.12, 0.13, 0.1, 8, 6); pop();      // hair under the hood
  fill(142, 24, 36);
  push(); translate(-0.2, -1.28, 0); rotateX(-0.35 * k * sin(phase)); translate(0, 0.25, 0); cylinder(0.04, 0.5, 8, 1); pop();   // left arm swings
  push(); translate(0.2, -1.28, 0); rotateX(-arm * HALF_PI + 0.03 * k * sin(2 * phase)); translate(0, 0.27, 0); cylinder(0.04, 0.54, 8, 1);   // right arm
  if (lantern) {                                                                  // the lantern in her hand
    translate(0, 0.38, 0);
    fill(60, 45, 30); box(0.12, 0.02, 0.12);
    translate(0, 0.08, 0);
    fill(255, 215, 130); emissiveMaterial(220, 160, 70); box(0.09, 0.14, 0.09);
    emissiveMaterial(0, 0, 0);
  }
  pop();
  pop();
}

// the owl: round, soft face with big dark eyes (a gentle look)
function owl(x, y, z, yaw, flap, sc) {
  push();
  translate(x, y, z); rotateY(yaw); scale(sc);
  fill(240, 240, 250);
  push(); ellipsoid(0.22, 0.19, 0.34, 14, 10); pop();                             // body
  fill(222, 224, 238);
  for (let i = 0; i < 3; i++) { push(); translate(0, 0.02 + i * 0.03, -0.1 - i * 0.06); ellipsoid(0.15 - i * 0.02, 0.05, 0.05, 8, 4); pop(); }
  fill(244, 244, 252);
  push(); translate(0, -0.15, -0.3); sphere(0.18, 14, 10); pop();                 // round head
  fill(252, 248, 244);
  for (const s of [-1, 1]) {
    push(); translate(s * 0.08, -0.15, -0.46); ellipsoid(0.09, 0.09, 0.025, 12, 8); pop();    // soft facial disc
    push(); translate(s * 0.1, -0.31, -0.3); ellipsoid(0.04, 0.05, 0.04, 6, 4); pop();        // small rounded ear tufts
  }
  for (const s of [-1, 1]) {
    fill(40, 32, 44); push(); translate(s * 0.08, -0.15, -0.485); sphere(0.05, 10, 8); pop();   // big dark eyes
    fill(255); push(); translate(s * 0.08 + 0.015, -0.17, -0.527); sphere(0.014, 6, 4); pop();  // a little sparkle
  }
  fill(238, 190, 150);
  push(); translate(0, -0.1, -0.5); ellipsoid(0.018, 0.026, 0.03, 6, 4); pop();   // tiny, soft beak
  fill(236, 236, 248);
  for (let i = -1; i <= 1; i++) { push(); translate(i * 0.05, 0, 0.42); rotateY(i * 0.25); ellipsoid(0.04, 0.02, 0.24, 6, 4); pop(); }
  fill(250, 250, 255);
  for (const s of [-1, 1]) {                                                       // wings: two segments, feathered tip
    push(); translate(s * 0.18, -0.02, 0); rotateZ(s * flap);
    translate(s * 0.5, 0, 0); ellipsoid(0.55, 0.04, 0.28, 10, 4);
    translate(s * 0.5, 0, 0); rotateZ(s * flap * 0.6);
    translate(s * 0.35, 0, 0); ellipsoid(0.38, 0.03, 0.2, 10, 4);
    fill(228, 230, 244);
    for (let k = -2; k <= 2; k++) { push(); translate(s * 0.34, 0, k * 0.055); rotateY(-s * k * 0.1); ellipsoid(0.2, 0.012, 0.045, 6, 3); pop(); }
    pop();
  }
  pop();
}

// ---------------------------------------------------------------- the world
function drawGround() {
  fill(205, 218, 238);
  push(); translate(0, 0, 10); rotateX(HALF_PI); plane(160, 200); pop();          // snowy ground
  fill(240, 245, 255); emissiveMaterial(150, 160, 190);                           // the moon
  push(); translate(-30, -32, -120); sphere(5, 12, 8); pop();
  emissiveMaterial(0, 0, 0);
}

function drawTrees(cam) {
  const e = cam.e;
  let fx = cam.t[0] - e[0], fz = cam.t[2] - e[2];
  const fl = max(1e-6, Math.hypot(fx, fz)); fx /= fl; fz /= fl;
  const tiers = [[-1.7, 1.15, 0.7], [-2.6, 0.9, 0.62], [-3.4, 0.62, 0.55]];
  const see = T < T_F0 ? 24 : SEE;                                                // in the maze the hedges hide most trees
  for (const t of trees) {
    const dx = t.x - e[0], dz = t.z - e[2], d = Math.hypot(dx, dz);
    if (d > see || dx * fx + dz * fz < -5) continue;
    const f = ss(8, see, d);                                                       // "mist": far trees fade into the fog colour
    push(); translate(t.x, 0, t.z); scale(t.s);
    fill(...mixc([58, 40, 30], FOG, f));
    push(); translate(0, -0.7, 0); cylinder(0.16, 1.4, 8, 1); pop();
    for (const [y, r, h] of tiers) {
      fill(...mixc([22, 58, 50], FOG, f));
      push(); translate(0, y, 0); ellipsoid(r, h, r, 8, 5); pop();
      if (f < 0.6) {
        fill(...mixc([236, 242, 252], FOG, f));
        push(); translate(0, y - h * 0.55, 0); ellipsoid(r * 0.78, h * 0.35, r * 0.78, 8, 4); pop();
      }
    }
    pop();
  }
}

function drawMaze(cam) {
  const e = cam.e;
  for (const h of hedges) {
    if (Math.hypot(h.x - e[0], h.z - e[2]) > 34) continue;
    fill(22, 66, 46); push(); translate(h.x, -1.1, h.z); box(2.9, 2.2, 2.9); pop();       // hedge
    fill(236, 242, 252); push(); translate(h.x, -2.3, h.z); box(3.0, 0.28, 3.0); pop();  // snow on top
  }
  for (const l of hedgeLights) {                                                  // tiny fairy lights on the hedges
    if (Math.hypot(l.x - e[0], l.z - e[2]) > 30) continue;
    fill(255, 225, 160); emissiveMaterial(255, 200, 110);
    push(); translate(l.x, -2.5, l.z); sphere(0.05, 6, 4); pop();
  }
  emissiveMaterial(0, 0, 0);
}

// ---------------------------------------------------------------- the hero: the apple becomes the perfume
function drawHero(m) {
  const tA = T - T_ARR;
  const p = applePos();
  const pulse = 0.75 + 0.25 * sin(T * 2.2);
  push();
  translate(p.x, p.y, p.z); rotateY(T * 0.25); scale(lerp(1, 0.62, ss(2, 7, tA)));   // the apple shrinks as it goes into the flask
  fill(200, 20, 30); specularMaterial(255); shininess(60);
  emissiveMaterial(120 * pulse * m, 10 * m, 15 * m);
  ellipsoid(0.52, 0.46, 0.52, 20, 14);
  specularMaterial(0);
  emissiveMaterial(0, 0, 0);
  fill(70, 45, 25); push(); translate(0, -0.52, 0); cylinder(0.025, 0.25, 6, 1); pop();     // stem
  fill(50, 130, 60); push(); translate(0.14, -0.6, 0); rotateZ(-0.4); ellipsoid(0.16, 0.035, 0.08, 8, 4); pop();   // leaf
  pop();

  const a = ss(T_F0 + 6, T_F0 + 11, T) * m, burst = 1 + 1.2 * ss(4, 9, tA) * (1 - ss(9, 12, tA));
  if (a > 0.01) {
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i], ang = s.a + T * s.v * 0.8;
      push();
      translate(p.x + cos(ang) * s.r * burst, p.y + s.h + 0.2 * sin(T * 0.7 + i), p.z + sin(ang) * s.r * burst);
      fill(255, 220, 160);
      emissiveMaterial(255 * a, 190 * a, 130 * a);
      sphere(0.025, 6, 4);
      pop();
    }
    emissiveMaterial(0, 0, 0);
  }
  const b = ss(3, 10, tA);
  if (b > 0.01) bottle(p, b, m);
}

// the flask: red liquid, glass, a gold collar and cap with a little leaf, and a label on the front
function bottle(p, b, m) {
  const sc = 0.75 * lerp(0.2, 1, ss(0, 0.5, b));
  const capY = -2.2 * (1 - ss(0.5, 1, b));                                         // the cap comes down from above
  const gl = drawingContext;
  push(); translate(p.x, p.y, p.z); scale(sc);
  gl.depthMask(false);
  fill(190, 20, 45, 110 * b); emissiveMaterial(60 * b * m, 4 * b * m, 10 * b * m);
  push(); translate(0, 0.22, 0); ellipsoid(0.52, 0.5, 0.38, 20, 14); pop();        // liquid
  emissiveMaterial(0, 0, 0);
  fill(200, 230, 255, 46 * b); specularMaterial(255); shininess(90);
  ellipsoid(0.64, 0.8, 0.48, 24, 16);                                              // glass body
  push(); translate(0, -0.86, 0); cylinder(0.15, 0.3, 12, 1); pop();               // glass neck
  specularMaterial(0);
  gl.depthMask(true);
  fill(214, 170, 70); specularMaterial(255); shininess(60);
  push(); translate(0, -1.04, 0); cylinder(0.2, 0.1, 16, 1); pop();                // gold collar
  push(); translate(0, -1.2 + capY, 0); ellipsoid(0.22, 0.17, 0.22, 16, 10); pop();   // gold cap
  specularMaterial(0);
  fill(60, 140, 70); push(); translate(0.12, -1.38 + capY, 0); rotateZ(-0.5); ellipsoid(0.12, 0.025, 0.06, 8, 4); pop();
  if (b > 0.5) {                                                                   // the label, fading in
    push(); translate(0, 0.1, 0.5); tint(255, 255 * ss(0.5, 0.9, b)); texture(label); plane(0.5, 0.29); noTint(); pop();
  }
  pop();
}

// soft glow: translucent spheres and a ring of light on the snow, drawn last without writing depth
function drawHalo(m) {
  const p = applePos(), b = ss(3, 10, T - T_ARR);
  const gl = drawingContext;
  gl.depthMask(false);
  for (const [r, a] of [[0.9, 34], [1.5, 20], [2.4, 11]]) {
    push(); translate(p.x, p.y, p.z);
    fill(255, 60, 50, a * m * (1 - 0.5 * b));
    emissiveMaterial(255 * m, 50 * m, 40 * m);
    sphere(r, 16, 12);
    pop();
  }
  if (b > 0.01) {
    push(); translate(p.x, -0.04, p.z);
    fill(255, 80, 70, 70 * b * m); emissiveMaterial(255 * b * m, 60 * b * m, 50 * b * m);
    ellipsoid(1.7, 0.01, 1.7, 24, 2);
    pop();
  }
  emissiveMaterial(0, 0, 0);
  gl.depthMask(true);
}

// ---------------------------------------------------------------- snow and the title
// Snow: tiny self-lit flakes (no shading, so no dark shadow over the screen), falling slowly and drifting.
// Only the flakes 1.6-11 m in front of the camera are drawn, so nothing can ever cover the screen.
function drawSnow(cam) {
  const e = cam.e;
  let fx = cam.t[0] - e[0], fy = cam.t[1] - e[1], fz = cam.t[2] - e[2];
  const fl = max(1e-6, Math.hypot(fx, fy, fz)); fx /= fl; fy /= fl; fz /= fl;
  fill(255); emissiveMaterial(255, 255, 255);
  for (let i = 0; i < flakes.length; i++) {
    const f = flakes[i];
    const dx = ((f.x + sin(T * 0.4 + i) * 0.25 - e[0]) % 24 + 24) % 24 - 12;
    const dz = ((f.z + cos(T * 0.35 + i) * 0.25 - e[2]) % 24 + 24) % 24 - 12;
    const y = -6 + ((f.y + T * f.v) % 6);
    const dy = y - e[1], d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < 2.5 || d2 > 121) continue;
    if (dx * fx + dy * fy + dz * fz < 0) continue;
    push(); translate(e[0] + dx, y, e[2] + dz); sphere(f.r, 4, 3); pop();
  }
  emissiveMaterial(0, 0, 0);
}

// the title floats in front of the (now fixed) final camera, in the lower part of the frame
function drawCard() {
  const a = ss(T_ARR + 11, T_ARR + 15, T);
  if (a < 0.01) return;
  ambientLight(255, 255, 255);
  push();
  translate(FINAL_EYE[0], FINAL_EYE[1] + 0.72, FINAL_EYE[2] - 2.4);
  tint(255, 255 * a);
  texture(card);
  plane(2.5, 2.5 * 340 / 1200);
  noTint();
  pop();
}

// ---------------------------------------------------------------- the big title (HTML text over the canvas)
let titleEl = null;
function updateTitle() {
  if (!titleEl) return;
  const a = ss(T_ARR + 9, T_ARR + 13, T);
  titleEl.style.opacity = a;
  titleEl.style.transform = 'translateX(-50%) translateY(' + (1 - a) * 14 + 'px)';
}

// ---------------------------------------------------------------- music: a slow, mysterious music box in D minor
// Generated with the Web Audio API (no sound files): glassy bells with a long reverb, a low drone and a cold pad.
// Notes are listed once, then scheduled a little ahead of the film clock T, so pause / restart stay in sync.
const BEAT = 0.95, BAR = BEAT * 3;                                               // slow waltz
const CHORDS = [                                                                  // Dm Bb Gm A Dm Bb Edim A
  { arp: [293.66, 349.23, 440], root: 73.42 },
  { arp: [233.08, 293.66, 349.23], root: 58.27 },
  { arp: [196, 233.08, 293.66], root: 49 },
  { arp: [220, 277.18, 329.63], root: 55 },
  { arp: [293.66, 349.23, 440], root: 73.42 },
  { arp: [233.08, 293.66, 349.23], root: 58.27 },
  { arp: [164.81, 196, 233.08], root: 41.2 },
  { arp: [220, 277.18, 329.63], root: 55 }
];
const TUNE = [                                                                    // [beat in bar, frequency, length in beats]
  [[0, 587.33, 2], [2, 698.46, 1]],
  [[0, 783.99, 2], [2, 698.46, 1]],
  [[0, 932.33, 1.5], [1.5, 783.99, 1.5]],
  [[0, 880, 2], [2, 554.37, 1]],
  [[0, 587.33, 2], [2, 880, 1]],
  [[0, 783.99, 1.5], [1.5, 698.46, 1.5]],
  [[0, 659.25, 2], [2, 698.46, 1]],
  [[0, 554.37, 1], [1, 659.25, 1], [2, 587.33, 1]]
];

let actx = null, master = null, notes = [], nextNote = 0, hintEl = null, lastMusicT = 0;

function audioReady() { return actx !== null; }

function makeNotes() {
  notes = [];
  const start = 0.5;
  for (let b = 0; start + b * BAR < DURATION - 3; b++) {
    const t0 = start + b * BAR, ch = CHORDS[b % 8];
    if (b % 2 === 0) notes.push({ t: t0, f: ch.root, d: BAR * 2 + 1.5, v: 0.07, type: 'drone' });      // low drone
    for (const f of ch.arp) notes.push({ t: t0, f, d: BAR * 1.15, v: 0.022, type: 'pad' });          // cold pad
    for (let i = 0; i < 3; i++) notes.push({ t: t0 + i * BEAT, f: ch.arp[(i * 2) % 3] * 2, d: 3.2, v: 0.06, type: 'bell' });   // sparse arpeggio
    if (t0 >= T_FLASH - 1.5) for (const [beat, f, len] of TUNE[b % 8]) notes.push({ t: t0 + beat * BEAT, f, d: len * BEAT * 2.5, v: 0.1, type: 'bell' });   // melody enters with the mirror
  }
  const endT = DURATION - 8;                                                      // the last long Dm chord
  for (const f of [73.42, 146.83, 174.61, 220, 293.66]) notes.push({ t: endT, f, d: 8, v: 0.05, type: 'pad' });
  notes.push({ t: endT + 0.8, f: 587.33, d: 5, v: 0.1, type: 'bell' });
  notes.sort((a, b) => a.t - b.t);
}

function startAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = 0;
    master.connect(actx.destination);                                             // dry sound
    try {
    const conv = actx.createConvolver(), len = Math.floor(actx.sampleRate * 4), buf = actx.createBuffer(2, len, actx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    conv.buffer = buf;                                                            // a long, cold reverb (an empty hall)
    const wet = actx.createGain(); wet.gain.value = 1.1;
    master.connect(conv); conv.connect(wet); wet.connect(actx.destination);
    } catch (e2) {}                                                               // without the reverb, the sound still plays
    if (actx.state === 'suspended') actx.resume();
    if (hintEl) { hintEl.remove(); hintEl = null; }
    resyncMusic();
  } catch (e) { actx = null; }
}
function resumeAudio() { if (actx) actx.resume(); }
function suspendAudio() { if (actx) actx.suspend(); }
function resyncMusic() { nextNote = notes.findIndex(n => n.t >= T); if (nextNote < 0) nextNote = notes.length; lastMusicT = T; }

function playNote(n, when) {
  const g = actx.createGain(), end = when + n.d;
  const attack = n.type === 'drone' ? 2 : n.type === 'pad' ? 1.2 : 0.008;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(n.v, when + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  g.connect(master);
  const voices = n.type === 'bell' ? [[1, 1, 'sine'], [2.76, 0.22, 'sine'], [5.4, 0.06, 'sine']]      // inharmonic partials = glassy bell
    : n.type === 'pad' ? [[1, 1, 'triangle'], [1.004, 0.7, 'triangle']] : [[1, 1, 'sine'], [2, 0.25, 'sine']];
  for (const [r, a, type] of voices) {
    const o = actx.createOscillator(), vg = actx.createGain();
    o.type = type; o.frequency.value = n.f * r; vg.gain.value = a;
    o.connect(vg); vg.connect(g);
    o.start(when); o.stop(end + 0.05);
  }
}

function playMusic() {
  if (!actx || !playing || actx.state !== 'running') return;
  if (T < lastMusicT - 0.3 || T > lastMusicT + 1) resyncMusic();                  // the film jumped (restart): find the right note again
  lastMusicT = T;
  master.gain.setTargetAtTime(0.9 * ss(0, 3, T) * (1 - ss(DURATION - 4, DURATION - 0.5, T)), actx.currentTime, 0.2);
  while (nextNote < notes.length && notes[nextNote].t < T + 0.25) {
    const n = notes[nextNote++];
    if (n.t >= T - 0.05) playNote(n, actx.currentTime + max(0, n.t - T));
  }
}

// a small hint (removed after the first tap) and the title overlay
function initHint() {
  makeNotes();
  if (typeof document === 'undefined') return;
  hintEl = document.createElement('div');
  hintEl.textContent = '\u266A tap or press space to turn the sound on';
  hintEl.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);color:#fff;font:14px Georgia,serif;background:rgba(0,0,0,0.45);padding:6px 14px;border-radius:14px;pointer-events:none;z-index:10';
  document.body.appendChild(hintEl);
  titleEl = document.createElement('div');
  titleEl.innerHTML = '<div style="font-size:clamp(16px,2.6vw,42px);letter-spacing:0.35em">THROUGH THE</div>' +
    '<div style="font-size:clamp(30px,6.2vw,100px);letter-spacing:0.14em;line-height:1.05">LOOKING GLASS</div>' +
    '<div style="font-size:clamp(12px,1.8vw,28px);letter-spacing:0.3em;font-style:italic;margin-top:0.5em">eau de parfum</div>';
  titleEl.style.cssText = 'position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);opacity:0;color:#ffeede;font-family:Georgia,serif;text-align:center;white-space:nowrap;text-shadow:0 0 22px rgba(255,110,90,0.9),0 0 4px rgba(0,0,0,0.8);pointer-events:none;z-index:9';
  document.body.appendChild(titleEl);
}