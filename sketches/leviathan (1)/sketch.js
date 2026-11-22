/**
 * Projeto Final (Etapa 2/3) - Leviathan Abissal e Ecossistema Procedural
 * Autor: Thalisson Braga
 *
 * Ponto de entrada: monta o mundo, roda a simulação em passo fixo e
 * desenha em dois passes (com e sem iluminação).
 *
 * Organização (ordem de carregamento em index.html):
 *   src/config.js       parâmetros ajustáveis
 *   src/util.js         matemática, bases ortonormais, DynamicMesh
 *   src/meshes.js       malhas procedurais (buildGeometry)
 *   src/boids.js        cardume (Boids 3D + grade espacial)
 *   src/tentacle.js     tentáculos (Verlet 3D)
 *   src/leviathan.js    criatura (cinemática vertebral + FSM)
 *   src/environment.js  cenário e partículas
 *   src/camera.js       câmera orbital e projeção do cursor
 *   src/hud.js          painel HTML
 */

let world; // tudo que a simulação precisa, num único lugar

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(Math.min(2, window.devicePixelRatio || 1));

  const meshes = Meshes.build();
  world = {
    meshes,
    camera: new OrbitCamera(),
    env: new Environment(meshes),
    leviathan: new Leviathan(meshes),
    school: new School(CONFIG.boids.count),
    effects: new Effects(),
    hud: new Hud(),
    // Malhas dinâmicas do passe sem iluminação
    fishMesh: new DynamicMesh(CONFIG.boids.count * (FISH_TRIANGLES.length / 9)),
    fxMesh: new DynamicMesh(800), // tentáculos (~200 tri) + partículas
    frameScratch: createFrame(),
    // Relógio da simulação em passo fixo
    time: 0,
    accumulator: 0,
    paused: false
  };
}

function draw() {
  const W = world;
  W.camera.update();
  updateLure();

  if (!W.paused) advanceSimulation(Math.min(deltaTime / 1000, 0.25));

  background(2, 5, 10);
  renderLitPass(W.time);
  renderUnlitPass(W.time);
  W.hud.update(W.leviathan, W.paused);
}

/* -------------------------------- Simulação ------------------------------- */

/**
 * Passo fixo: a física sempre avança em incrementos de 1/stepHz segundos,
 * independentemente da taxa de quadros do monitor.
 */
function advanceSimulation(frameSeconds) {
  const W = world;
  const dt = 1 / CONFIG.sim.stepHz;
  W.accumulator += frameSeconds;
  let steps = 0;
  while (W.accumulator >= dt && steps < CONFIG.sim.maxSubSteps) {
    stepSimulation(dt);
    W.accumulator -= dt;
    steps++;
  }
  if (steps === CONFIG.sim.maxSubSteps) W.accumulator = 0; // descarta atraso acumulado
}

function stepSimulation(dt) {
  const W = world;
  W.time += dt;
  const lev = W.leviathan;

  W.school.step({ head: lev.head, spine: lev.spine });
  lev.step({
    time: W.time,
    dt,
    school: W.school,
    onCapture: (pos, color) => W.effects.burst(pos, color)
  });
  W.effects.step(dt);
}

/** No modo isca, a isca segue o cursor (suavizada) e fica dentro da fossa. */
function updateLure() {
  const lev = world.leviathan;
  if (lev.mode !== "lure") return;
  const Wc = CONFIG.world;
  const p = world.camera.screenToWorld(mouseX, mouseY, createVector());
  const r = Math.hypot(p.x, p.z);
  const maxR = Wc.swimRadius - 60;
  if (r > maxR) { p.x *= maxR / r; p.z *= maxR / r; }
  p.y = constrain(p.y, Wc.ceilingY + 60, Wc.floorY - 120);
  lev.lure.lerp(p, 0.15);
}

/* ------------------------------- Renderização ----------------------------- */

function renderLitPass(time) {
  const W = world;
  const lev = W.leviathan;

  ambientLight(38, 56, 74);
  directionalLight(90, 150, 190, -0.2, 1.0, -0.3);  // luz fria vinda de cima
  directionalLight(60, 40, 30, 0.3, -1.0, 0.2);     // rebatida quente do fundo

  // Pulso neural na espinha ilumina a carapaça
  const glow = lev.glowColor();
  const pulse = lev.pulseNode(time);
  pointLight(glow[0], glow[1], glow[2], pulse.x, pulse.y, pulse.z);

  // Brilho da chaminé mais próxima
  const vent = W.env.nearestVent(lev.head);
  const E = CONFIG.palette.ember;
  pointLight(E[0] * 0.6, E[1] * 0.45, E[2] * 0.5, vent.x, vent.y - 20, vent.z);

  if (lev.mode === "lure") {
    const L = CONFIG.palette.lure;
    pointLight(L[0], L[1], L[2], lev.lure.x, lev.lure.y, lev.lure.z);
  }

  W.env.renderLit();
  lev.renderBody(time);
}

/** Tudo que emite luz própria: desenhado sem iluminação, cor = brilho final. */
function renderUnlitPass(time) {
  const W = world;
  const lev = W.leviathan;
  noLights();

  W.env.renderUnlit(time);
  lev.renderGlow(time);
  if (lev.mode === "lure") drawLure(lev.lure, time);

  W.fishMesh.begin();
  W.school.render(W.fishMesh, W.frameScratch);
  W.fishMesh.draw();

  W.fxMesh.begin();
  lev.renderTentacles(W.fxMesh, W.camera.eye);
  W.effects.render(W.fxMesh);
  W.fxMesh.draw();
}

function drawLure(pos, time) {
  const L = CONFIG.palette.lure;
  push();
  translate(pos.x, pos.y, pos.z);
  rotateY(time * 6);
  rotateZ(time * 4);
  noStroke();
  fill(L[0], L[1], L[2]);
  sphere(9 + Math.sin(time * 20) * 2.5, 10, 8);
  pop();
}

/* --------------------------------- Entrada -------------------------------- */

function toggleMode() {
  const lev = world.leviathan;
  lev.setMode(lev.mode === "auto" ? "lure" : "auto");
  if (lev.mode === "lure") lev.lure.set(lev.head); // a isca nasce na frente do bicho
}

function doubleClicked() {
  toggleMode();
}

function keyPressed() {
  const k = key.toLowerCase();
  if (k === "s") saveCanvas("thumbnail", "png");
  else if (k === "m") toggleMode();
  else if (k === "h") world.hud.toggle();
  else if (k === "r") world.camera.reset();
  else if (k === "p" || key === " ") world.paused = !world.paused;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  world.camera.applyPerspective();
}
