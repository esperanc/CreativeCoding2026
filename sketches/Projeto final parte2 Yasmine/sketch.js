// timeline and world
const T_FLASH = 14;                  // the camera crosses the mirror (hidden by a white flash)
const T_WALK0 = 14.2;                // she starts walking
const SPEED = 3.2;                   // metres per second along the path
const S0 = 3.5;                      // she starts 3.5 m along the path
const APPLE = { x: 0, y: -2.0, z: -36 };
const FINAL_EYE = [0, -2.0, -31];    // the last, fixed shot (level, looking at -z)
const N_TREES = 220, N_FLAKES = 320, N_SPARKS = 36, SEE = 40;
const FOG = [44, 57, 88];            // distant trees fade to this colour

// the maze: a 7 x 7 grid of 3 m cells. ROUTE = the open cells (c, r), the rest is hedge
const ROUTE = [[2,0],[2,1],[3,1],[4,1],[5,1],[5,2],[5,3],[4,3],[3,3],[2,3],[2,4],[2,5],[3,5],[4,5],[5,5],[5,6]];
const cellX = c => 3 * c - 13.5;
const cellZ = r => 34.5 - 3 * r;

let T = 0, playing = true, lastMs = 0;
let T_F0, T_ARR, DURATION;           // set once the path is built
let path = [], S_FOREST = 0, S_STOP = 0;
let hedges = [], hedgeLights = [], trees = [], flakes = [], sparks = [];
let card;

// small helpers
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const ss = (a, b, x) => { const k = constrain((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const pathX = z => 2.5 * sin(z * 0.07) * (1 - ss(-6, -26, z));      // the forest path wiggles, then straightens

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
  for (let z = 11; z >= -30; z -= 1) pts.push([lerp(cellX(5), pathX(z), ss(14, 6, z)), z]);
  let s = 0;
  path = pts.map((q, i) => {
    if (i > 0) s += dist(q[0], q[1], pts[i - 1][0], pts[i - 1][1]);
    if (i === mazePts) S_FOREST = s;
    return { x: q[0], z: q[1], s };
  });
  S_STOP = s;
  T_F0 = T_WALK0 + (S_FOREST - S0) / SPEED;       // she enters the forest
  T_ARR = T_WALK0 + (S_STOP - S0) / SPEED;        // she reaches the clearing
  DURATION = T_ARR + 17;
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

function setup() {
  const [w, h] = frameSize();
  createCanvas(w, h, WEBGL);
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
  for (let i = 0; i < 2400 && trees.length < N_TREES; i++) {
    const x = -45 + hash(i * 3) * 90, z = -52 + hash(i * 5 + 1) * 107;
    if (distToPath(x, z) < 5.5) continue;
    if (x > -16 && x < 7 && z > 14 && z < 40) continue;
    if (z < -22 && abs(x) < 13) continue;
    trees.push({ x, z, s: 0.9 + hash(i * 11) });
  }
  for (let i = 0; i < N_FLAKES; i++) flakes.push({ x: hash(i) * 28, y: hash(i + 500) * 6, z: hash(i + 900) * 28, v: 0.5 + hash(i + 77) * 0.8 });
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
}

function windowResized() {
  const [w, h] = frameSize();
  resizeCanvas(w, h);
  perspective(PI / 3.4, w / h, 0.05, 400);
}

function keyPressed() {
  if (key === ' ') { playing = !playing; return false; }
  if (key === 'r' || key === 'R') { T = 0; playing = true; }
}
function mousePressed() { playing = !playing; }

// the film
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
  const cam = inHouse ? houseCamera() : worldCamera(G, O);

  const bg = inHouse ? [14, 10, 14] : [40, 52, 82];
  background(lerp(bg[0], 255, flash) * m, lerp(bg[1], 255, flash) * m, lerp(bg[2], 255, flash) * m);
  camera(cam.e[0], cam.e[1], cam.e[2], cam.t[0], cam.t[1], cam.t[2], 0, 1, 0);
  noStroke();

  if (inHouse) {
    const glow = ss(8, 13.8, T);
    houseLights(m, flash, glow);
    drawHouse(glow);
    girl(0.9, -2.3, 0.51, 0.1 + 0.9 * ss(4, 9, T), 0, 0, false);     // she raises her hand to the mirror
    drawMirrorMagic(glow);
  } else {
    worldLights(m, flash, G, O);
    drawGround();
    drawTrees(cam);
    drawMaze(cam);
    girl(G.x, G.z, G.yaw, G.arm, G.bob, G.walk, G.lantern);
    owl(O.x, O.y, O.z, O.yaw, O.flap, O.sc);
    drawHero(m);
    drawSnow(cam.e);
    drawHalo(m);
    drawCard();
  }
}

// characters' movement
function girlState() {
  const sg = constrain(S0 + SPEED * (T - T_WALK0), S0, S_STOP);
  const p = pathAt(sg), q = pathAt(sg + 1.5);
  let yaw = atan2(-(q.x - p.x), -(q.z - p.z));
  let x = p.x, z = p.z, arm = 0.55, bob = -0.03 * abs(sin(T * 4)), walk = sin(T * 4);
  const tA = T - T_ARR;
  if (tA > 0) {                                                      // in the clearing she steps aside and looks at the apple
    const k = ss(0, 5, tA);
    x = lerp(p.x, -2.3, k); z = lerp(p.z, -35.5, k);
    const face = atan2(-(APPLE.x - x), -(APPLE.z - z));
    yaw = lerp(yaw, face, ss(2, 5, tA));
    bob *= 1 - k; walk *= 1 - k;
    arm = lerp(0.55, 0.35, k);
  }
  return { x, z, yaw, arm, bob, walk, lantern: true, s: sg };
}

// the owl flies ahead of her (above the hedges in the maze, lower in the forest), then circles the apple
function owlState() {
  const sg = constrain(S0 + SPEED * (T - T_WALK0), S0, S_STOP);
  const p = pathAt(min(S_STOP, sg + 9)), q = pathAt(min(S_STOP, sg + 11));
  const nx = -p.dz, nz = p.dx;
  const y = lerp(-3.2, -2.4, ss(T_F0 - 2, T_F0 + 1, T)) + 0.3 * sin(T * 2);
  const sway = 0.7 * sin(T * 0.9);
  let o = { x: p.x + nx * sway, y, z: p.z + nz * sway, yaw: atan2(-(q.x - p.x), -(q.z - p.z)), flap: 0.25 + 0.6 * sin(T * 9), sc: 1.15 };
  const tA = T - T_ARR;
  if (tA > 0) {
    const ang = tA * 0.8, k = ss(0, 2.5, tA);
    const bx = APPLE.x + cos(ang) * 3.2, bz = APPLE.z + sin(ang) * 3.2;
    o.x = lerp(o.x, bx, k); o.z = lerp(o.z, bz, k); o.y = lerp(o.y, -2.7 + 0.3 * sin(T * 2), k);
    o.yaw = lerp(o.yaw, atan2(cos(ang), sin(ang)), k);
  }
  return o;
}

function lanternPos(G) {                                             // where the lantern is in the world
  const a = -G.arm * HALF_PI;
  const lx = 0.2, ly = -1.15 + 0.66 * cos(a), lz = 0.66 * sin(a);
  return { x: G.x + lx * cos(G.yaw) + lz * sin(G.yaw), y: ly + G.bob, z: G.z - lx * sin(G.yaw) + lz * cos(G.yaw) };
}

function applePos() { return { x: APPLE.x, y: APPLE.y + 0.1 * sin(T * 1.3), z: APPLE.z }; }

// cameras
function houseCamera() {
  const u = pow(constrain(T / T_FLASH, 0, 1), 1.5);                  // speeds up towards the mirror
  return { e: [lerp(0.3, 0.02, u), -1.55 + 0.04 * sin(T * 0.6), lerp(3.4, -3.3, u)],
           t: [lerp(0.2, 0, u), -1.55, lerp(-3.9, -7, u)] };
}

function worldCamera(G, O) {
  const tA = T - T_ARR;
  // shot: close-up of the owl, flying by on the forest path (the camera rides beside it)
  const c0 = T_F0 + 4, c1 = T_F0 + 10;
  if (T >= c0 && T < c1) {
    const u = (T - c0) / (c1 - c0);
    const p = pathAt(G.s + 9), n = [-p.dz, p.dx], a = lerp(0.1, 1.15, ss(0, 1, u));
    const d = 3.1;
    return { e: [O.x + n[0] * d * cos(a) + p.dx * d * sin(a), O.y + 0.1, O.z + n[1] * d * cos(a) + p.dz * d * sin(a)],
             t: [O.x + p.dx * 0.4, O.y, O.z + p.dz * 0.4] };
  }
  // shot: following her, a little behind
  const pe = pathAt(max(0.2, G.s - 3.4)), pt = pathAt(G.s + 5);
  let e = [pe.x, -1.65 + 0.04 * sin(T * 3.2), pe.z];
  let t = [pt.x, -1.9, pt.z];
  if (tA > 0) {                                                      // last shot: sweep round to face the apple
    const k = ss(0, 6, tA), kt = ss(0, 4, tA);
    e = [lerp(e[0], FINAL_EYE[0], k) + 1.5 * sin(PI * k), lerp(e[1], FINAL_EYE[1], k), lerp(e[2], FINAL_EYE[2], k)];
    t = [lerp(t[0], APPLE.x, kt), lerp(t[1], -2.0, kt), lerp(t[2], APPLE.z, kt)];
  }
  return { e, t };
}

// lights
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
  if (kk > 0.01) pointLight(255 * kk, 235 * kk, 210 * kk, -2.5, -3.4, -31);        // key light on the bottle
}

// scene 1: the house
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
    const ph = (T * 0.5 + i / 3) % 1;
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
    const p = ((T - 9.5) * 0.35 + hash(i + 30)) % 1;
    const x = (hash(i) * 2 - 1) * 0.55 + sin(i + T * 2) * 0.12 * p;
    const y = -1.5 + (hash(i + 9) * 2 - 1) * 0.95;
    const k = (1 - p) * a;
    push(); translate(x, y, -3.85 + p * 4.2);
    fill(200, 230, 255); emissiveMaterial(180 * k, 220 * k, 255 * k);
    sphere(0.022, 6, 4);
    pop();
  }
  emissiveMaterial(0, 0, 0);
}

// the girl and the owl
// she faces -z at yaw 0. arm: 0 hanging, 1 raised in front. walk: leg swing (-1..1)
function girl(x, z, yaw, arm, bob, walk, lantern) {
  push();
  translate(x, bob, z); rotateY(yaw);
  fill(34, 26, 30);
  for (const s of [-1, 1]) {                                                      // legs and boots
    push(); translate(s * 0.08, -0.3, 0); rotateX(s * 0.5 * walk); translate(0, 0.15, 0); cylinder(0.045, 0.32, 8, 1); pop();
  }
  fill(142, 24, 36);                                                              // red cloak
  push(); translate(0, -0.78, 0); ellipsoid(0.33, 0.5, 0.29, 14, 10); pop();
  push(); translate(0, -0.42, 0); ellipsoid(0.38, 0.22, 0.34, 14, 8); pop();      // flared hem
  push(); translate(0, -1.4, 0.0); ellipsoid(0.18, 0.2, 0.18, 12, 8); pop();      // hood
  fill(230, 192, 170);
  push(); translate(0, -1.36, -0.06); sphere(0.1, 10, 8); pop();                  // face
  fill(60, 36, 30);
  push(); translate(0, -1.4, 0.05); ellipsoid(0.12, 0.13, 0.1, 8, 6); pop();      // hair under the hood
  fill(142, 24, 36);
  push(); translate(-0.2, -1.1, 0); rotateX(0.45 * walk); translate(0, 0.25, 0); cylinder(0.04, 0.5, 8, 1); pop();   // left arm
  push(); translate(0.2, -1.15, 0); rotateX(-arm * HALF_PI); translate(0, 0.27, 0); cylinder(0.04, 0.54, 8, 1);       // right arm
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

function owl(x, y, z, yaw, flap, sc) {
  push();
  translate(x, y, z); rotateY(yaw); scale(sc);
  fill(240, 240, 250);
  push(); ellipsoid(0.22, 0.19, 0.34, 14, 10); pop();                             // body
  fill(222, 224, 238);
  for (let i = 0; i < 3; i++) { push(); translate(0, 0.02 + i * 0.03, -0.1 - i * 0.06); ellipsoid(0.15 - i * 0.02, 0.05, 0.05, 8, 4); pop(); }   // chest feathers
  fill(242, 242, 252);
  push(); translate(0, -0.15, -0.3); sphere(0.16, 14, 10); pop();                 // head
  fill(226, 228, 240);
  for (const s of [-1, 1]) {
    push(); translate(s * 0.075, -0.15, -0.43); rotateY(-s * 0.35); ellipsoid(0.085, 0.09, 0.02, 10, 6); pop();       // facial disc
    push(); translate(s * 0.09, -0.3, -0.3); ellipsoid(0.03, 0.06, 0.03, 6, 4); pop();                               // ear tufts
  }
  for (const s of [-1, 1]) {
    fill(245, 195, 40); push(); translate(s * 0.075, -0.15, -0.455); sphere(0.04, 8, 6); pop();                       // eyes
    fill(15, 15, 25); push(); translate(s * 0.075, -0.15, -0.49); sphere(0.022, 6, 4); pop();
  }
  fill(230, 160, 60);
  push(); translate(0, -0.1, -0.47); ellipsoid(0.03, 0.045, 0.05, 6, 4); pop();   // beak
  fill(236, 236, 248);
  for (let i = -1; i <= 1; i++) { push(); translate(i * 0.05, 0, 0.42); rotateY(i * 0.25); ellipsoid(0.04, 0.02, 0.24, 6, 4); pop(); }   // tail feathers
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

// the world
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
    if (d > see || dx * fx + dz * fz < -5) continue;                              // only trees we can see
    const f = ss(8, see, d);                                                       // "mist": far trees fade into the fog colour
    push(); translate(t.x, 0, t.z); scale(t.s);
    fill(...mixc([58, 40, 30], FOG, f));
    push(); translate(0, -0.7, 0); cylinder(0.16, 1.4, 8, 1); pop();
    for (const [y, r, h] of tiers) {
      fill(...mixc([22, 58, 50], FOG, f));
      push(); translate(0, y, 0); ellipsoid(r, h, r, 8, 5); pop();
      if (f < 0.6) {                                                               // snow on each tier (skipped far away)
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

// the hero: the apple becomes the perfume
function drawHero(m) {
  const tA = T - T_ARR;
  const p = applePos();
  const pulse = 0.75 + 0.25 * sin(T * 2.2);
  push();
  translate(p.x, p.y, p.z); rotateY(T * 0.3); scale(lerp(1, 0.62, ss(2, 7, tA)));   // the apple shrinks as it goes into the flask
  fill(200, 20, 30); specularMaterial(255); shininess(60);
  emissiveMaterial(120 * pulse * m, 10 * m, 15 * m);
  ellipsoid(0.52, 0.46, 0.52, 20, 14);
  specularMaterial(0);
  emissiveMaterial(0, 0, 0);
  fill(70, 45, 25); push(); translate(0, -0.52, 0); cylinder(0.025, 0.25, 6, 1); pop();     // stem
  fill(50, 130, 60); push(); translate(0.14, -0.6, 0); rotateZ(-0.4); ellipsoid(0.16, 0.035, 0.08, 8, 4); pop();   // leaf
  pop();

  // sparkles floating around it
  const a = ss(T_F0 + 6, T_F0 + 11, T) * m, burst = 1 + 1.2 * ss(4, 9, tA) * (1 - ss(9, 12, tA));
  if (a > 0.01) {
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i], ang = s.a + T * s.v;
      push();
      translate(p.x + cos(ang) * s.r * burst, p.y + s.h + 0.2 * sin(T * 0.8 + i), p.z + sin(ang) * s.r * burst);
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

// the flask: red liquid, glass, a gold collar and a gold cap with a little leaf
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

// snow and the title
function drawSnow(e) {
  stroke(255, 255, 255, 210);
  strokeWeight(3);
  beginShape(POINTS);
  for (let i = 0; i < flakes.length; i++) {
    const f = flakes[i];
    const dx = ((f.x + sin(T * 0.5 + i) * 0.3 - e[0]) % 28 + 28) % 28 - 14;      // world-anchored, wrapped around us
    const dz = ((f.z - e[2]) % 28 + 28) % 28 - 14;
    const y = -6 + ((f.y + T * f.v) % 6);                                         // falling
    vertex(e[0] + dx, y, e[2] + dz);
  }
  endShape();
  noStroke();
}

// the title floats in front of the (now fixed) final camera, in the lower part of the frame
function drawCard() {
  const a = ss(T_ARR + 9, T_ARR + 13, T);
  if (a < 0.01) return;
  ambientLight(255, 255, 255);                                                    // so the title is not shaded dark
  push();
  translate(FINAL_EYE[0], FINAL_EYE[1] + 0.72, FINAL_EYE[2] - 2.4);
  tint(255, 255 * a);
  texture(card);
  plane(2.5, 2.5 * 340 / 1200);
  noTint();
  pop();
}