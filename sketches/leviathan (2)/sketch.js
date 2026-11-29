/**
 * Projeto Final (Etapa 3/3) - Leviathan Abissal e Ecossistema Procedural
 * Autor: Thalisson Braga
 *
 * Ponto de entrada: monta o mundo, roda a simulação em passo fixo e
 * desenha em dois passes (com e sem iluminação), ambos com os shaders de
 * água abissal (neblina espectral, cáusticas e luz volumétrica).
 *
 * Organização (ordem de carregamento em index.html):
 *   config.js       parâmetros ajustáveis
 *   util.js         matemática, bases ortonormais, DynamicMesh
 *   meshes.js       malhas procedurais (buildGeometry)
 *   boids.js        cardume (Boids 3D + grade espacial)
 *   tentacle.js     tentáculos (Verlet 3D)
 *   leviathan.js    criatura (cinemática vertebral + FSM)
 *   environment.js  cenário e partículas
 *   shaders.js      shaders da água (hooks do p5 v2)          [Etapa 3]
 *   camera.js       câmeras: livre, dorsal e ROV + holofote   [Etapa 3]
 *   audio.js        áudio procedural (Web Audio API)          [Etapa 3]
 *   hud.js          painel HTML
 */

let world; // tudo que a simulação precisa, num único lugar

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(Math.min(2, window.devicePixelRatio || 1));

  const meshes = Meshes.build();
  world = {
    meshes,
    camera: new CameraRig(),
    shaders: new AbyssShaders(),
    audio: new AbyssAudio(),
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
  const frameSeconds = Math.min(deltaTime / 1000, 0.25);
  if (!W.paused) advanceSimulation(frameSeconds);

  W.camera.update(Math.min(frameSeconds, 0.1), W.leviathan);
  updateLure();
  W.shaders.update({ time: W.time, camPos: W.camera.eye, spot: W.camera.spot });
  W.audio.update({ leviathan: W.leviathan, camera: W.camera, paused: W.paused });

  background(2, 5, 10);
  renderLitPass(W.time);
  renderUnlitPass(W.time);
  W.hud.update(W.leviathan, W.paused, W.camera, W.audio);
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
    onCapture: (pos, color) => {
      W.effects.burst(pos, color);
      W.audio.bite();
    }
  });
  W.effects.step(dt);
}

/** No modo isca, a isca segue o cursor (suavizada) e fica dentro da fossa. */
function updateLure() {
  const lev = world.leviathan;
  if (lev.mode !== "lure") return;
  const Wc = CONFIG.world;
  // No ROV o centro da câmera fica colado nela: a isca vai a uma distância fixa
  const depth = world.camera.mode === "rov" ? 320 : null;
  const p = world.camera.screenToWorld(mouseX, mouseY, newVec(), depth);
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
  const spot = W.camera.spot;
  W.shaders.useLit();

  // No ROV com holofote a fossa fica mais escura: a luz do jogador importa
  const k = spot.active ? CONFIG.rov.ambientScale : 1;
  ambientLight(38 * k, 56 * k, 74 * k);
  directionalLight(90 * k, 150 * k, 190 * k, -0.2, 1.0, -0.3);  // luz fria vinda de cima
  directionalLight(60 * k, 40 * k, 30 * k, 0.3, -1.0, 0.2);     // rebatida quente do fundo

  if (spot.active) {
    const [r, g, b] = spot.color;
    spotLight(r, g, b, spot.pos.x, spot.pos.y, spot.pos.z,
      spot.dir.x, spot.dir.y, spot.dir.z, spot.angle, CONFIG.rov.spotConcentration);
  }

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

  // Cenário com neblina normal; bioluminescência atravessa melhor a água
  W.shaders.useUnlit(1);
  W.env.renderUnlit(time);
  W.shaders.useUnlit(CONFIG.water.glowFogScale);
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

function mousePressed() {
  world.audio.start(); // navegadores só liberam áudio após um gesto do usuário
}

function keyPressed() {
  const k = key.toLowerCase();
  if (k !== "n") world.audio.start();
  if (k === "t") saveCanvas("thumbnail", "png");
  else if (k === "m") toggleMode();
  else if (k === "c") world.camera.cycleMode();
  else if (k === "l") world.camera.toggleSpot();
  else if (k === "n") world.audio.toggleMute();
  else if (k === "h") world.hud.toggle();
  else if (k === "r") world.camera.reset();
  else if (k === "p" || key === " ") world.paused = !world.paused;
  // Evita que espaço/setas rolem a página dentro de iframes (p5Front, editor)
  if (key === " " || key.startsWith("Arrow")) return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  world.camera.applyPerspective();
}
