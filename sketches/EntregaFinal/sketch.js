/* Quilômetros Depois — Arthur Freitas Ramos
 * Entrega 3. Coordenadas: chão em y=0, céu em y negativo, caminho em z negativo.
 * A câmera fica próxima da origem; o mundo vem até ela. Cenas usam distância,
 * nunca frameCount. Parâmetros e poses ficam separados do desenho das formas.
 */
"use strict";

const CONFIG = Object.freeze({
  roadWidth: 300,
  segmentLength: 460,
  segmentCount: 16,
  speed: 185,
  sceneSpeed: 115,
  accidentSpeed: 95,
  finaleSpeed: 95,
  maxDelta: 0.05,
  far: 6500,
  sceneX: 258,
  endDistance: 18300,
  fogStart: 1000,
  fogEnd: 4600,
  sceneryTiles: 36,
  scenerySpacing: 210,
});

const PALETTE = Object.freeze({
  road: [43, 53, 59],
  line: [223, 206, 163],
  shoulder: [171, 151, 120],
  ground: [133, 151, 112],
  blue: [65, 139, 169],
  cream: [230, 198, 129],
  skin: [219, 174, 139],
  dark: [48, 63, 69],
  orange: [238, 111, 45],
});

const SCENE_DEFINITIONS = Object.freeze([
  { id: "encontro", distance: 1350, side: 1, stageAngle: -0.38, focus: [0, -53, 6] },
  { id: "investigacao", distance: 3350, side: -1, stageAngle: 0.17, focus: [-2, -48, 4] },
  { id: "brilho", distance: 5350, side: 1, focus: [8, -55, 0] },
  { id: "disputa", distance: 7550, side: -1, offsetX: 305, stageAngle: 0.63, focus: [0, -45, 0] },
  { id: "transporte", distance: 9750, side: 1, offsetX: 365, focus: [-22, -53, 0] },
  { id: "acidente", distance: 11950, side: -1, offsetX: 330, stageAngle: 0.72, focus: [108, -15, -25] },
  { id: "reconciliacao", distance: 14050, side: 1, offsetX: 290, stageAngle: -0.28, focus: [0, -84, 8] },
  { id: "abertura", distance: 16150, side: -1, offsetX: 310, stageAngle: 0.43, focus: [0, -65, 0] },
]);

const SKY_STOPS = Object.freeze([
  { at: 0, top: [108, 143, 164], horizon: [239, 192, 150], daylight: 0.65 },
  { at: 1600, top: [105, 157, 179], horizon: [222, 218, 181], daylight: 0.9 },
  { at: 3000, top: [103, 156, 180], horizon: [214, 222, 196], daylight: 1 },
  { at: 3950, top: [112, 112, 145], horizon: [218, 151, 121], daylight: 0.65 },
  { at: 4700, top: [42, 55, 84], horizon: [116, 107, 130], daylight: 0.24 },
  { at: 5400, top: [16, 28, 49], horizon: [65, 77, 99], daylight: 0.08 },
  { at: 5900, top: [23, 38, 58], horizon: [88, 100, 116], daylight: 0.15 },
  { at: 6500, top: [133, 146, 163], horizon: [242, 195, 145], daylight: 0.8 },
  { at: 7100, top: [119, 146, 164], horizon: [231, 185, 132], daylight: 0.85 },
  { at: 7700, top: [118, 111, 146], horizon: [233, 159, 113], daylight: 0.68 },
  { at: 9750, top: [124, 132, 160], horizon: [226, 177, 139], daylight: 0.62 },
  { at: 11000, top: [65, 83, 117], horizon: [153, 146, 159], daylight: 0.38 },
  { at: 11950, top: [38, 56, 84], horizon: [108, 124, 143], daylight: 0.28 },
  { at: 13200, top: [23, 39, 63], horizon: [67, 87, 111], daylight: 0.16 },
  { at: 14050, top: [15, 26, 47], horizon: [46, 61, 83], daylight: 0.09 },
  { at: 15600, top: [12, 22, 41], horizon: [40, 53, 76], daylight: 0.06 },
  { at: 16200, top: [29, 38, 62], horizon: [76, 76, 99], daylight: 0.11 },
  { at: 16550, top: [62, 58, 94], horizon: [190, 119, 117], daylight: 0.29 },
  { at: 16800, top: [93, 107, 146], horizon: [255, 177, 120], daylight: 0.56 },
  { at: 17200, top: [125, 148, 164], horizon: [250, 207, 143], daylight: 0.82 },
  { at: 18000, top: [105, 157, 179], horizon: [227, 222, 181], daylight: 0.94 },
]);

let journey;
let road;
let story;
let view;
let environment;
let cycle;
let ui;
let sound;

function setup() {
  try {
    pixelDensity(Math.min(window.devicePixelRatio || 1, 1.5));
    const canvas = createCanvas(windowWidth, windowHeight, WEBGL);
    canvas.parent("canvas-host");
    canvas.elt.setAttribute("aria-label", "Estrada em movimento, dois viajantes geométricos e uma caixa laranja. Mova o mouse para olhar.");
    noStroke();
    // Toda variação ambiental pertence a esta sessão, não à ordem da história.
    const seed = Math.floor(Math.random() * 1000000);
    randomSeed(seed);
    noiseSeed(seed);
    journey = { distance: 0, elapsed: 0, speed: CONFIG.speed, seed };
    cycle = new DayNightCycle();
    road = new RoadManager();
    story = new StoryManager();
    view = new CameraController();
    environment = new Environment();
    ui = new Interface();
    sound = new Soundscape(document.getElementById("sound-toggle"));
    document.documentElement.dataset.ready = "true";
    describe("Oito encontros por uma estrada geométrica. Dois viajantes descobrem e disputam uma caixa, aprendem a se ajudar e a abrem juntos. Uma esfera de luz sobe e se transforma no sol de uma nova manhã. Mova o mouse para olhar; o som é opcional.");
  } catch (error) {
    showFailure("Este navegador não conseguiu iniciar o WebGL. Experimente um navegador atualizado com aceleração gráfica habilitada.");
    throw error;
  }
}

function draw() {
  if (!journey) return;
  const dt = Math.min(Math.max(deltaTime / 1000, 0), CONFIG.maxDelta);
  journey.elapsed += dt;
  const targetSpeed = story.targetSpeed();
  journey.speed = dampValue(journey.speed, targetSpeed, 2.4, dt);
  journey.distance += journey.speed * dt;

  cycle.update(journey.distance);
  road.update();
  story.update(dt);
  view.update(dt);
  environment.update(dt);

  clear();
  perspective(PI / 3.05 - view.zoom, width / height, 8, CONFIG.far + 1800);
  view.apply();
  ambientLight(36 + cycle.daylight * 112, 44 + cycle.daylight * 108, 64 + cycle.daylight * 89);
  directionalLight(38 + cycle.daylight * 150, 42 + cycle.daylight * 132, 62 + cycle.daylight * 100, -0.4, 0.85, -0.35);
  story.addLight();

  environment.drawSky();
  road.draw();
  environment.draw();
  story.draw();
  story.drawSun();
  ui.update();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function showFailure(message) {
  document.documentElement.dataset.loadError = "true";
  const detail = document.getElementById("error-detail");
  if (detail) detail.textContent = message;
}

function smoothstepRange(a, b, value) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function dampValue(value, target, rate, dt) {
  return value + (target - value) * (1 - Math.exp(-rate * dt));
}

function mixRgb(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t);
}

// Névoa por distância: uma paleta interpolada basta para a estética de maquete,
// sem pós-processamento caro. Emissão residual mantém as silhuetas à noite.
function applySurface(rgb, z = 0, glow = 0, fogWeight = 1) {
  const fog = smoothstepRange(CONFIG.fogStart, CONFIG.fogEnd, -z) * fogWeight;
  const c = mixRgb(rgb, cycle.horizon, fog);
  const lit = c.map(v => v * (1 - fog * 0.95));
  fill(...lit);
  ambientMaterial(...lit);
  emissiveMaterial(...c.map(v => v * (0.07 + fog * 0.85 + glow)));
}

function drawBlock(x, y, z, w, h, depth, rgb, worldZ = z, glow = 0) {
  push();
  translate(x, y, z);
  applySurface(rgb, worldZ, glow);
  box(w, h, depth);
  pop();
}

function drawContactShadow(x, z, w, depth, strength = 0.14) {
  push();
  translate(x, -1.3, z);
  rotateX(HALF_PI);
  fill(19, 29, 37, 255 * strength);
  // Sem iluminação: uma elipse achatada funciona como sombra de contato.
  noLights();
  ellipse(0, 0, w, depth, 18);
  pop();
}

function drawUprightCone(radius, height, detail) {
  push();
  // A ponta do cone do p5 fica em +y; o céu desta maquete fica em -y.
  rotateZ(PI);
  cone(radius, height, detail, 1);
  pop();
}

function drawRoadSurface(x, y, z, w, depth, rgb) {
  push();
  noLights();
  beginShape(QUADS);
  // Cor por vértice: as extremidades vizinhas coincidem, sem faixas de névoa
  // entre segmentos. O chão é plano; só os objetos precisam de iluminação 3D.
  for (const [vx, vz] of [[-w / 2, -depth / 2], [w / 2, -depth / 2], [w / 2, depth / 2], [-w / 2, depth / 2]]) {
    const worldZ = z + vz;
    const fog = smoothstepRange(1100, 5400, -worldZ);
    const lit = rgb.map(v => v * (0.3 + cycle.daylight * 0.7));
    const morning = road.sunlight * smoothstepRange(250, 3000, -worldZ);
    const sunlit = morning > 0 ? mixRgb(lit, [238, 169, 108], morning * 0.38) : lit;
    fill(...mixRgb(sunlit, cycle.horizon, fog));
    vertex(x + vx, y, worldZ);
  }
  endShape();
  pop();
}

class DayNightCycle {
  constructor() {
    this.daylight = 0.65;
    this.horizon = SKY_STOPS[0].horizon;
    this.top = SKY_STOPS[0].top;
  }

  update(distance) {
    let a = SKY_STOPS[0];
    let b = SKY_STOPS[SKY_STOPS.length - 1];
    for (let i = 1; i < SKY_STOPS.length; i++) {
      if (distance < SKY_STOPS[i].at) {
        a = SKY_STOPS[i - 1];
        b = SKY_STOPS[i];
        break;
      }
      a = b;
    }
    const t = a === b ? 1 : smoothstepRange(a.at, b.at, distance);
    this.top = mixRgb(a.top, b.top, t);
    this.horizon = mixRgb(a.horizon, b.horizon, t);
    this.daylight = a.daylight + (b.daylight - a.daylight) * t;
  }
}

class CameraController {
  constructor() {
    this.yaw = 0;
    this.pitch = 0;
    this.offset = 0;
    this.zoom = 0;
    this.pointer = { x: 0, y: 0, active: false };
    const host = document.getElementById("canvas-host");
    host.addEventListener("pointermove", event => {
      this.pointer.x = event.clientX / window.innerWidth * 2 - 1;
      this.pointer.y = event.clientY / window.innerHeight * 2 - 1;
      this.pointer.active = true;
    });
    host.addEventListener("pointerleave", () => {
      this.pointer.x = 0;
      this.pointer.y = 0;
      this.pointer.active = false;
    });
  }

  update(dt) {
    const scene = story.current;
    let emphasis = 0;
    let autoYaw = 0;
    let autoPitch = 0;
    if (scene) {
      const [x, y, depth] = scene.cameraTarget();
      const dz = 380 - scene.z - depth;
      emphasis = smoothstepRange(-1080, -390, scene.z) * (1 - smoothstepRange(120, 490, scene.z));
      const dx = scene.x + x - this.offset;
      autoYaw = Math.atan2(dx, Math.max(85, dz)) * emphasis;
      autoPitch = Math.max(-0.55, Math.min(0.18, (y + 170) / Math.max(200, Math.hypot(dx, dz)) - 0.112)) * emphasis;
    }
    // Depois de passar pelos corpos, a câmera termina o arco com a esfera.
    const orb = story.orbState();
    if (orb.active) {
      const follow = smoothstepRange(0.18, 0.46, orb.t) * (1 - smoothstepRange(0.82, 1, orb.t));
      const dx = orb.x - this.offset, dz = 380 - orb.z;
      autoYaw = lerp(autoYaw, Math.atan2(dx, dz), follow);
      autoPitch = lerp(autoPitch, (orb.y + 170) / Math.hypot(dx, dz) - 0.112, follow);
    }
    const lens = scene && scene.id === "abertura" ? 0.055 : scene && ["brilho", "disputa", "transporte"].includes(scene.id) ? 0.11 : 0.19;
    this.zoom = dampValue(this.zoom, emphasis * lens, 2.5, dt);
    const lookRange = 0.2 - emphasis * 0.075;
    this.yaw = dampValue(this.yaw, autoYaw + this.pointer.x * lookRange, 3.6, dt);
    this.pitch = dampValue(this.pitch, autoPitch + this.pointer.y * 0.055, 3, dt);
    this.offset = dampValue(this.offset, (scene ? scene.side : 0) * emphasis * 25, 1.5, dt);
  }

  apply() {
    const y = -170 + Math.sin(journey.elapsed * 0.65) * 0.65;
    camera(this.offset, y, 380,
      this.offset + Math.sin(this.yaw) * 1000,
      y + 112 + this.pitch * 1000,
      380 - Math.cos(this.yaw) * 1000,
      0, 1, 0);
  }
}

class RoadManager {
  constructor() {
    this.segments = Array.from({ length: CONFIG.segmentCount }, (_, i) => ({
      start: (i - 2) * CONFIG.segmentLength,
    }));
  }

  update() {
    const cycleLength = CONFIG.segmentLength * CONFIG.segmentCount;
    for (const segment of this.segments) {
      while (segment.start - journey.distance < -CONFIG.segmentLength * 2) {
        segment.start += cycleLength;
      }
    }
  }

  draw() {
    this.sunlight = story.afterglow();
    // A mesma superfície distante esconde o término dos segmentos no horizonte.
    push();
    noLights();
    fill(...cycle.horizon);
    translate(0, 15, -3000);
    rotateX(HALF_PI);
    plane(24000, 16000);
    pop();
    for (const segment of this.segments) {
      const z = journey.distance - segment.start;
      if (z < -CONFIG.far || z > 1400) continue;
      drawRoadSurface(0, 0, z, 14000, CONFIG.segmentLength, PALETTE.ground);
      drawRoadSurface(0, -0.2, z, CONFIG.roadWidth + 92, CONFIG.segmentLength, [122, 142, 100]);
      drawRoadSurface(0, -0.4, z, CONFIG.roadWidth + 41, CONFIG.segmentLength, [159, 153, 126]);
      drawRoadSurface(0, -0.7, z, CONFIG.roadWidth + 28, CONFIG.segmentLength, PALETTE.shoulder);
      drawRoadSurface(0, -2, z, CONFIG.roadWidth, CONFIG.segmentLength, PALETTE.road);
      for (const side of [-1, 1]) {
        drawRoadSurface(side * (CONFIG.roadWidth / 2 - 10), -2.5, z, 2, CONFIG.segmentLength, PALETTE.line);
      }
      for (let i = 0; i < 4; i++) {
        drawRoadSurface(0, -2.5, z - CONFIG.segmentLength / 2 + i * 115 + 35, 3.6, 44, PALETTE.line);
      }
      // Balizadores baixos repetem o ritmo e dão escala ao caminho.
      for (const side of [-1, 1]) {
        drawBlock(side * 181, -17, z + 120, 5, 34, 5, [206, 204, 181], z);
        drawBlock(side * 181, -31, z + 120, 5.4, 6, 5.4, [70, 81, 75], z);
        drawBlock(side * 181, -28, z + 123, 5.3, 4, 1.3, [240, 170, 96], z, 0.15 + (1 - cycle.daylight) * 0.45);
      }
    }

  }
}

// Geometrias compostas são construídas uma vez. Cada bosque usa poucas chamadas
// model(), em vez de redesenhar todos os galhos e folhas a cada quadro.
function buildSceneryMesh(drawParts) {
  push();
  fill(255);
  const geometry = buildGeometry(drawParts);
  pop();
  geometry.clearColors();
  // As esferas primitivas repetem vértices nos polos. Remover faces de área zero
  // antes de recalcular as normais evita avisos e mantém o sombreado facetado.
  geometry.faces = geometry.faces.filter(([ia, ib, ic]) => {
    const a = geometry.vertices[ia];
    const b = geometry.vertices[ib];
    const c = geometry.vertices[ic];
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
    const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    return nx * nx + ny * ny + nz * nz > 1e-10;
  });
  geometry.computeNormals(FLAT);
  return geometry;
}

function sceneryBox(x, y, z, w, h, depth, tilt = 0) {
  push();
  translate(x, y, z);
  rotateZ(tilt);
  box(w, h, depth);
  pop();
}

class SceneryAssets {
  constructor() {
    this.trunk = buildSceneryMesh(() => {
      sceneryBox(0, -45, 0, 10, 90, 10);
      sceneryBox(-9, -67, 0, 6, 34, 6, -0.55);
      sceneryBox(10, -79, 0, 5, 31, 5, 0.65);
    });
    this.pine = buildSceneryMesh(() => {
      for (const [y, radius, height] of [[-89, 51, 88], [-128, 40, 83], [-161, 28, 73]]) {
        push();
        translate(0, y, 0);
        drawUprightCone(radius, height, 6);
        pop();
      }
    });
    this.round = buildSceneryMesh(() => {
      for (const [x, y, z, size] of [[0, -129, 0, 47], [-30, -104, 0, 35], [27, -109, 7, 39], [0, -107, -25, 32]]) {
        push();
        translate(x, y, z);
        scale(1, 0.92, 1);
        sphere(size, 6, 4);
        pop();
      }
    });
    this.cypress = buildSceneryMesh(() => {
      push();
      translate(0, -120, 0);
      scale(0.7, 2.3, 0.7);
      sphere(37, 6, 4);
      pop();
    });
    this.shrub = buildSceneryMesh(() => {
      for (const [x, y, z, size] of [[-13, -12, 0, 17], [9, -15, -3, 21], [23, -8, 4, 13]]) {
        push();
        translate(x, y, z);
        scale(1.15, 0.8, 1);
        sphere(size, 5, 3);
        pop();
      }
    });
    this.stone = buildSceneryMesh(() => {
      scale(1.35, 0.66, 1);
      sphere(18, 5, 3);
    });
    this.grass = buildSceneryMesh(() => {
      beginShape(TRIANGLES);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 4;
        vertex(x - 2, 0, i % 2 * 4);
        vertex(x + 2, 0, i % 2 * 4);
        vertex(x + Math.sin(i * 3) * 5, -13 - (i % 3) * 5, i % 2 * 4 + 3);
      }
      endShape();
    });
    this.flower = buildSceneryMesh(() => {
      for (const [x, y, z] of [[-8, -17, 0], [0, -25, 3], [9, -20, -4]]) {
        push();
        translate(x, y, z);
        sphere(3.8, 5, 3);
        pop();
      }
    });
    this.flowerStems = buildSceneryMesh(() => {
      sceneryBox(-8, -8, 0, 1.2, 17, 1.2);
      sceneryBox(0, -12, 3, 1.2, 25, 1.2);
      sceneryBox(9, -10, -4, 1.2, 20, 1.2);
    });
    this.fence = buildSceneryMesh(() => {
      for (const z of [-90, 0, 90]) sceneryBox(0, -24, z, 6, 48, 6);
      sceneryBox(0, -32, 0, 4, 5, 183);
      sceneryBox(0, -15, 0, 4, 5, 183);
    });
    this.cloud = buildSceneryMesh(() => {
      for (const [x, y, size] of [[-100, 8, 80], [0, -12, 115], [105, 10, 78]]) {
        push();
        translate(x, y, 0);
        scale(1.4, 0.47, 0.62);
        sphere(size, 7, 4);
        pop();
      }
    });
  }
}

class Terrain {
  constructor() {
    this.step = 130;
    this.length = this.step * 4;
    this.columns = [480, 740, 1080, 1600, 2350, 3400, 4800];
    this.colors = [[111, 140, 105], [125, 149, 108], [141, 160, 116]];
    this.chunks = Array.from({ length: 16 }, (_, i) => this.makeChunk((i - 1) * this.length));
  }

  gridHeight(x, distance) {
    const rise = smoothstepRange(480, 1800, x);
    const wave = noise(x * 0.0008, distance * 0.00055);
    return -rise * (75 + wave * 380 + Math.sin(distance * 0.0009 + x * 0.001) * 45);
  }

  // Plantas e malha consultam os mesmos triângulos. Assim, os troncos se apoiam
  // no relevo efetivamente desenhado, sem flutuar sobre uma função aproximada.
  heightAt(x, distance) {
    x = Math.abs(x);
    if (x <= this.columns[0]) return 0;
    let col = this.columns.length - 2;
    for (let i = 0; i < this.columns.length - 1; i++) {
      if (x < this.columns[i + 1]) { col = i; break; }
    }
    const x0 = this.columns[col];
    const x1 = this.columns[col + 1];
    const d0 = Math.floor(distance / this.step) * this.step;
    const d1 = d0 + this.step;
    const tx = Math.min(1, (x - x0) / (x1 - x0));
    const td = (distance - d0) / this.step;
    const a = this.gridHeight(x0, d0);
    const b = this.gridHeight(x1, d0);
    const c = this.gridHeight(x0, d1);
    const d = this.gridHeight(x1, d1);
    return tx + td <= 1
      ? a + (b - a) * tx + (c - a) * td
      : d + (c - d) * (1 - tx) + (b - d) * (1 - td);
  }

  makeChunk(distance) {
    const faces = [[], [], []];
    for (const side of [-1, 1]) {
      for (let col = 0; col < this.columns.length - 1; col++) {
        for (let row = 0; row < 4; row++) {
          const x0 = this.columns[col];
          const x1 = this.columns[col + 1];
          const d0 = distance - this.length / 2 + row * this.step;
          const d1 = d0 + this.step;
          const a = [side * x0, this.gridHeight(x0, d0), distance - d0];
          const b = [side * x1, this.gridHeight(x1, d0), distance - d0];
          const c = [side * x0, this.gridHeight(x0, d1), distance - d1];
          const d = [side * x1, this.gridHeight(x1, d1), distance - d1];
          const band = Math.floor(noise(x0 * 0.003, d0 * 0.002) * 6) % 3;
          // A ordem se inverte na outra margem para que as duas encostas tenham
          // normais voltadas para o céu (y negativo).
          faces[band].push(...(side === 1 ? [a, c, b] : [a, b, c]));
          faces[(band + (col % 2)) % 3].push(...(side === 1 ? [b, c, d] : [b, d, c]));
        }
      }
    }
    return {
      distance,
      meshes: faces.map(points => buildSceneryMesh(() => {
        beginShape(TRIANGLES);
        for (const point of points) vertex(...point);
        endShape();
      })),
    };
  }

  draw() {
    for (let i = 0; i < this.chunks.length; i++) {
      let chunk = this.chunks[i];
      if (chunk.distance - journey.distance < -1200) {
        for (const mesh of chunk.meshes) freeGeometry(mesh);
        chunk = this.makeChunk(chunk.distance + this.chunks.length * this.length);
        this.chunks[i] = chunk;
      }
      const z = journey.distance - chunk.distance;
      if (z < -5700 || z > 1200) continue;
      push();
      translate(0, 0, z);
      for (let band = 0; band < chunk.meshes.length; band++) {
        applySurface(this.colors[band], z, 0.015);
        model(chunk.meshes[band]);
      }
      pop();
    }
  }
}

class Environment {
  constructor() {
    this.assets = new SceneryAssets();
    this.terrain = new Terrain();
    this.tiles = Array.from({ length: CONFIG.sceneryTiles }, (_, i) => this.makeTile(i * CONFIG.scenerySpacing - 420));
    this.stars = Array.from({ length: 100 }, () => ({
      x: random(-6500, 6500), y: random(-3800, -700), z: random(-5300, -4400),
      size: random(2, 5), phase: random(TWO_PI),
    }));
    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: (i - 4) * 1000 + random(-200, 200), y: random(-1550, -870),
      z: random(-5200, -3600), size: random(1.1, 2.4), phase: random(TWO_PI),
    }));
    this.birds = Array.from({ length: 7 }, (_, i) => ({
      x: -430 + i * 42, y: -650 + random(-35, 35), z: -2600 + random(-90, 90),
      vx: random(9, 16), vy: 0, vz: 0, phase: random(TWO_PI),
    }));
    this.ridges = [0, 1, 2].map(layer => {
      const peaks = Array.from({ length: 20 }, (_, i) => {
        const x = (i - 9.5) * 900 + layer * 170;
        return { x, height: random(350, 1050) * (Math.abs(x) < 1300 ? 0.35 : 1),
          radius: random(650, 1100), offset: random(-150, 150), turn: random(TWO_PI) };
      });
      return {
        z: -6000 + layer * 750,
        color: [[119, 151, 156], [102, 135, 137], [90, 121, 112]][layer],
        fog: [0.82, 0.67, 0.52][layer],
        geometry: buildSceneryMesh(() => {
          for (const peak of peaks) {
            push();
            translate(peak.x, -peak.height / 2 + 80, peak.offset);
            rotateY(peak.turn);
            drawUprightCone(peak.radius, peak.height, 5);
            pop();
          }
        }),
      };
    });
  }

  makeTile(distance) {
    const side = random() > 0.5 ? 1 : -1;
    const phase = random(TWO_PI);
    const trees = Array.from({ length: 3 }, (_, i) => {
      const style = random();
      return {
        x: random(390, 1400) + i * 95, offset: random(-80, 80),
        size: random(0.75, 1.45), turn: random(TWO_PI),
        kind: style < 0.42 ? "pine" : style < 0.86 ? "round" : "cypress",
        color: style < 0.42 ? [64, 105, 89] : style < 0.74 ? [119, 151, 94] : [174, 155, 90],
      };
    });
    return {
      distance, side, phase, trees,
      fence: random() > 0.7,
      stones: Array.from({ length: 2 }, () => ({ x: random(240, 700), offset: random(-95, 95), size: random(0.45, 1.2) })),
      shrubs: Array.from({ length: 2 }, () => ({ x: random(300, 950), offset: random(-90, 90), size: random(0.9, 1.6) })),
      verge: Array.from({ length: 6 }, () => ({ x: random(207, 460), offset: random(-100, 100), size: random(0.55, 1.1) })),
    };
  }

  update(dt) {
    // Separação, alinhamento e coesão: o desenho do bando emerge de regras locais.
    // As velocidades são calculadas antes das posições, sem privilegiar a ordem.
    for (const bird of this.birds) {
      let x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0, count = 0;
      let sx = 0, sy = 0, sz = 0;
      for (const other of this.birds) {
        if (other === bird) continue;
        const dx = bird.x - other.x, dy = bird.y - other.y, dz = bird.z - other.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 280 * 280) {
          x += other.x; y += other.y; z += other.z;
          vx += other.vx; vy += other.vy; vz += other.vz; count++;
        }
        if (d2 < 65 * 65 && d2 > 0.01) {
          sx += dx / d2; sy += dy / d2; sz += dz / d2;
        }
      }
      const heading = Math.sin(journey.elapsed * 0.028) * 18;
      bird.ax = (heading - bird.vx) * 0.3 + sx * 360;
      bird.ay = (-650 - bird.y) * 0.08 + sy * 360;
      bird.az = (-2600 - bird.z) * 0.06 + sz * 360;
      if (count) {
        bird.ax += (x / count - bird.x) * 0.02 + (vx / count - bird.vx) * 0.4;
        bird.ay += (y / count - bird.y) * 0.02 + (vy / count - bird.vy) * 0.4;
        bird.az += (z / count - bird.z) * 0.02 + (vz / count - bird.vz) * 0.4;
      }
      if (Math.abs(bird.x) > 1000) bird.ax -= bird.x * 0.02;
    }
    for (const bird of this.birds) {
      bird.vx = Math.max(-28, Math.min(28, bird.vx + bird.ax * dt));
      bird.vy = Math.max(-16, Math.min(16, bird.vy + bird.ay * dt));
      bird.vz = Math.max(-16, Math.min(16, bird.vz + bird.az * dt));
      bird.x += bird.vx * dt; bird.y += bird.vy * dt; bird.z += bird.vz * dt;
    }
  }

  drawSky() {
    const night = 1 - smoothstepRange(0.12, 0.55, cycle.daylight);
    if (night > 0) {
      push();
      noLights();
      for (const star of this.stars) {
        push();
        translate(star.x, star.y, star.z);
        emissiveMaterial(211 * night, 221 * night, 228 * night);
        sphere(star.size * (0.85 + 0.15 * Math.sin(journey.elapsed + star.phase)), 4, 3);
        pop();
      }
      pop();
    }
    const daylight = cycle.daylight;
    if (!story.orbState().active) {
      push();
      translate(-1350, -870 + (1 - daylight) * 1100, -5700);
      push();
      noLights();
      for (let i = 7; i >= 1; i--) {
        fill(255, 218, 151, daylight * (4.2 - i * 0.32));
        ellipse(0, 0, 290 + i * 55, 290 + i * 55, 36);
      }
      pop();
      noLights();
      emissiveMaterial(255, 226, 169);
      sphere(137, 24, 16);
      pop();
    }
    if (night > 0.01) {
      push();
      translate(1600, -1560, -5800);
      noLights();
      fill(192, 210, 222, 222 * night);
      sphere(68, 16, 9);
      pop();
    }
    const morning = story.afterglow();
    const cloudColor = mixRgb(mixRgb([45, 64, 87], [239, 234, 211], daylight), [255, 193, 151], morning);
    for (const cloud of this.clouds) {
      push();
      translate(cloud.x + Math.sin(journey.elapsed * 0.018 + cloud.phase) * 170, cloud.y, cloud.z);
      scale(cloud.size);
      noLights();
      fill(...cloudColor);
      model(this.assets.cloud);
      pop();
    }
    for (const ridge of this.ridges) {
      push();
      translate(0, 0, ridge.z);
      applySurface(ridge.color, ridge.z, 0.035, ridge.fog);
      model(ridge.geometry);
      pop();
    }
    this.drawBirds();
  }

  drawBirds() {
    if (cycle.daylight < 0.25) return;
    push();
    noLights();
    noFill();
    stroke(64, 86, 91, cycle.daylight * 180);
    strokeWeight(1.5);
    beginShape(LINES);
    for (const bird of this.birds) {
      const flap = Math.sin(journey.elapsed * 3.2 + bird.phase) * 10;
      vertex(bird.x - 14, bird.y - flap, bird.z);
      vertex(bird.x, bird.y, bird.z);
      vertex(bird.x, bird.y, bird.z);
      vertex(bird.x + 14, bird.y - flap, bird.z);
    }
    endShape();
    pop();
  }

  draw() {
    this.terrain.draw();
    for (let i = 0; i < this.tiles.length; i++) {
      let tile = this.tiles[i];
      if (tile.distance - journey.distance < -1000) {
        tile = this.makeTile(tile.distance + this.tiles.length * CONFIG.scenerySpacing);
        this.tiles[i] = tile;
      }
      const z = journey.distance - tile.distance;
      if (z < -4600 || z > 1000) continue;
      const nearScene = SCENE_DEFINITIONS.some(s => s.side === tile.side && Math.abs(s.distance - tile.distance) < 440);
      const margin = nearScene ? 500 : 0;
      const treeCount = z < -2500 ? 1 : tile.trees.length;
      for (let j = 0; j < treeCount; j++) {
        const tree = tile.trees[j];
        const x = tile.side * (tree.x + margin);
        const treeZ = z + tree.offset;
        const y = this.terrain.heightAt(x, tile.distance - tree.offset);
        this.drawTree(x, y, treeZ, tree, nearScene);
      }
      if (z < -2400) continue;
      for (const shrub of tile.shrubs) {
        const x = tile.side * (shrub.x + margin);
        const shrubZ = z + shrub.offset;
        push();
        translate(x, this.terrain.heightAt(x, tile.distance - shrub.offset), shrubZ);
        scale(shrub.size);
        applySurface([91, 124, 83], shrubZ);
        model(this.assets.shrub);
        pop();
      }
      for (const stone of tile.stones) {
        const x = tile.side * (stone.x + margin);
        const stoneZ = z + stone.offset;
        push();
        translate(x, this.terrain.heightAt(x, tile.distance - stone.offset) - 7 * stone.size, stoneZ);
        rotateY(tile.phase);
        scale(stone.size);
        applySurface([157, 158, 136], stoneZ);
        model(this.assets.stone);
        pop();
      }
      if (tile.fence && !nearScene) {
        push();
        translate(tile.side * 380, 0, z);
        applySurface([140, 112, 77], z);
        model(this.assets.fence);
        pop();
      }
      if (z > -1450 && !nearScene) this.drawVerge(tile, z);
    }
  }

  drawTree(x, y, z, tree, nearScene) {
    push();
    translate(x, y, z);
    if (z > -1600) drawContactShadow(0, 0, 100 * tree.size, 70 * tree.size, 0.11);
    rotateY(tree.turn);
    scale(tree.size);
    applySurface([111, 91, 64], z);
    model(this.assets.trunk);
    // Apenas a copa balança; a base do tronco permanece presa ao terreno.
    rotateZ(Math.sin(journey.elapsed * 0.65 + tree.turn) * 0.012);
    applySurface(nearScene ? mixRgb(tree.color, cycle.horizon, 0.22) : tree.color, z);
    model(this.assets[tree.kind]);
    pop();
  }

  drawVerge(tile, z) {
    for (let i = 0; i < tile.verge.length; i++) {
      const tuft = tile.verge[i];
      const x = tile.side * tuft.x;
      const tuftZ = z + tuft.offset;
      push();
      translate(x, 0, tuftZ);
      rotateY(tile.phase + i);
      scale(tuft.size);
      rotateZ(Math.sin(journey.elapsed * 0.85 + tile.phase) * 0.08);
      applySurface(i % 2 ? [164, 161, 102] : [102, 132, 77], tuftZ);
      model(this.assets.grass);
      if (i % 3 === 0) {
        applySurface([99, 128, 78], tuftZ);
        model(this.assets.flowerStems);
        applySurface(i === 0 ? [232, 205, 122] : [219, 220, 185], tuftZ, 0.05);
        model(this.assets.flower);
      }
      // Um ponto discreto junto da vegetação: noite viva, sem competir com a caixa.
      if (i === 2 && cycle.daylight < 0.4) {
        const pulse = (0.5 + 0.5 * Math.sin(journey.elapsed * 1.4 + tile.phase));
        const intensity = (1 - cycle.daylight / 0.4) * pulse;
        translate(Math.sin(journey.elapsed * 0.45 + tile.phase) * 12, -28 + Math.sin(journey.elapsed + tile.phase) * 7, 0);
        noLights();
        emissiveMaterial(190 * intensity, 211 * intensity, 112 * intensity);
        sphere(1.5, 4, 3);
      }
      pop();
    }
  }
}

// A tampa, as alças e as mãos em contato são referências no espaço da cena.
const CRATE = Object.freeze({ lidX: 24, lidY: -52.5, lidZ: 16, handleX: 26, handleY: -25, handleZ: 15 });
const HELP = Object.freeze({ focus: [-43, -53, 44], x: -43, z: 61 });

const POSES = Object.freeze({
  push: { lean: 0.3, nod: 0.12, left: [1.0, 0.12, 0.1], right: [1.0, 0.12, 0.1] },
  fallen: { crouch: 24, roll: -0.34, lean: -0.46, nod: 0.25, left: [0.18, 0.4, 0.35], right: [0.35, 0.25, 0.4], leftLeg: [1.59, -0.12], rightLeg: [1.43, -0.27] },
  reaching: { crouch: 21, roll: -0.12, lean: 0.06, nod: -0.12, left: [0.2, 0.3, 0.2], right: [1.15, 0.25, 0.05], leftLeg: [1.48, -0.38], rightLeg: [1.36, -0.47] },
  rising: { crouch: 8, roll: 0, lean: 0.2, nod: 0.08, left: [0.3, 0.3, 0.12], right: [1.0, 0.15, 0.05], leftLeg: [0.6, -0.6], rightLeg: [0.4, -0.45] },
  help: { crouch: 0, lean: 0.4, nod: 0.3, left: [1.4, 0.15, 0.12], right: [1.4, 0.15, 0.12], leftLeg: [0, 0], rightLeg: [0, 0] },
});

function interpolatePose(a, b, t) {
  const result = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const start = a[key] ?? (Array.isArray(b[key]) ? b[key].map(() => 0) : 0);
    const end = b[key] ?? start;
    result[key] = Array.isArray(start)
      ? start.map((v, i) => v + (end[i] - v) * t)
      : start + (end - start) * t;
  }
  return result;
}

function rotatePair(a, b, angle) {
  return [a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)];
}

// Anéis de seção oval desenham o perfil de cada peça. O deslocamento em z
// permite dar volume ao queixo, ao peito do pé e à aba do boné.
function ringForm(rings, sides = 10) {
  const loops = rings.map(([y, rx, rz, z = 0]) => Array.from({ length: sides }, (_, i) => {
    const a = TWO_PI * (i + 0.5) / sides;
    return [rx * Math.sin(a), y, z + rz * Math.cos(a)];
  }));
  beginShape(TRIANGLES);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    for (let row = 1; row < loops.length; row++) {
      const top = loops[row - 1], bottom = loops[row];
      for (const v of [top[i], top[j], bottom[j], top[i], bottom[j], bottom[i]]) vertex(...v);
    }
    const first = loops[0], last = loops[loops.length - 1];
    vertex(0, rings[0][0], rings[0][3] || 0); vertex(...first[j]); vertex(...first[i]);
    vertex(0, rings.at(-1)[0], rings.at(-1)[3] || 0); vertex(...last[i]); vertex(...last[j]);
  }
  endShape();
}

function clothBand(path, width) {
  beginShape(TRIANGLE_STRIP);
  for (const [x, y, z] of path) {
    vertex(x - width / 2, y, z);
    vertex(x + width / 2, y, z);
  }
  endShape();
}

function oval(x, y, z, rx, ry, rz, tilt = 0) {
  push();
  translate(x, y, z);
  rotateZ(tilt);
  scale(rx, ry, rz);
  sphere(1, 9, 6);
  pop();
}

// Cada grupo de uma cor é uma malha estática. As articulações movem as peças
// já construídas, inclusive quando os dois viajantes mudam de cena.
function travelerPart(color, build) {
  return { color, mesh: buildSceneryMesh(build) };
}

function drawTravelerParts(parts, z) {
  for (const { color, mesh } of parts) {
    applySurface(color, z);
    model(mesh);
  }
}

function makeTravelerModel(kind) {
  const blue = kind === "blue";
  const skin = blue ? [208, 153, 112] : [235, 182, 138];
  const hair = blue ? [68, 50, 42] : [110, 65, 43];
  const cloth = PALETTE[kind];
  const trim = blue ? [44, 92, 115] : [171, 143, 94];
  const trousers = blue ? [57, 72, 78] : [74, 87, 80];
  const leather = blue ? [105, 78, 58] : [124, 86, 54];
  const scarf = [179, 83, 56];
  const profile = (color, rings) => travelerPart(color, () => ringForm(rings));

  const head = [
    travelerPart(skin, () => {
      ringForm([[-14, 8, 8, -1], [-9, 13.4, 11.6], [-2, 14, 13], [4, 12.9, 12.8, 0.6],
        [10, blue ? 11 : 9.6, 10.4, 1.1], [13.5, 6.8, 7.4, 1.6]]);
      for (const s of [-1, 1]) oval(s * 13.3, 0.5, -0.6, 2.7, 4, 2.8);
      oval(0, 2.1, 12.8, 3, 4.3, 4.6);
    }),
    travelerPart(hair, () => {
      oval(0, -8.5, -2.5, 14.7, 10.2, 13.8);
      oval(0, -3, -7.2, 13.1, 9.5, 8.8);
      for (const s of [-1, 1]) oval(s * 12.2, -3.7, 0.8, 2.5, 5.4, 4.2, s * 0.13);
      if (!blue) {
        oval(-5.6, -11.7, 6.3, 10.2, 7.2, 7.1, -0.32);
        oval(4.7, -13.7, 3.8, 10.8, 6.9, 8.8, 0.45);
        oval(10.7, -8.6, 5.5, 4.5, 7, 6.8, -0.48);
      }
      for (const s of [-1, 1]) sceneryBox(s * 5.5, -4.6, 11.6, 5.3, 1.5, 1.7, s * 0.10);
    }),
    travelerPart([49, 44, 42], () => {
      for (const s of [-1, 1]) oval(s * 5.5, -1.6, 12.3, 1.6, 1.9, 1.3);
    }),
    travelerPart([153, 99, 78], () => oval(0, 7.6, 12.6, 3.3, 0.7, 0.9)),
  ];
  if (blue) {
    head.push(travelerPart([42, 84, 109], () => {
      ringForm([[-21, 4, 4, -2], [-20, 10.7, 10, -2], [-16, 15.3, 14, -1], [-10.8, 15.1, 14.7]]);
    }), travelerPart([31, 62, 79], () => {
      ringForm([[-12.3, 15.1, 14.8], [-9.5, 15.1, 14.7]]);
      ringForm([[-11.4, 10.8, 6, 13], [-10.6, 13.5, 9, 13], [-9.2, 12.7, 8.3, 13]]);
    }));
  }

  const torso = [
    profile(cloth, [[-30, 12, 8.7], [-25, blue ? 22 : 20, 12.3], [-18, 20.4, 13.2, 0.5],
      [0, 16.8, 11.3], [9.5, blue ? 19 : 18, 12.2], [12, 17.1, 10.9]]),
    travelerPart(trim, () => {
      ringForm([[8, 18.8, 12.4], [11.3, 17.9, 12]]);
      for (const s of [-1, 1]) sceneryBox(s * 8.1, -10, 11.3, 7.8, 6.6, 1.8, s * 0.08);
      clothBand([[0, -25, 12.2], [0, -18, 13.4], [0, 0, 11.3], [0, 8, 12.1]], 1.7);
    }),
    profile(skin, [[-36, 6.6, 6.5], [-24, 7.3, 7.2]]),
    travelerPart(blue ? [90, 152, 169] : scarf, () => {
      ringForm([[-30, 9.4, 8.2], [-27, 13.6, 10.8], [-23.3, 13, 10.4]]);
      if (blue) {
        for (const s of [-1, 1]) sceneryBox(s * 5.6, -23.8, 9.8, 7.4, 7.1, 2.3, s * 0.57);
      } else {
        oval(5.5, -25, 10.2, 5.2, 3.8, 3.7);
        sceneryBox(5.2, -15.8, 13.5, 6.6, 17.2, 2.5, -0.22);
        sceneryBox(9.9, -19.8, 12.4, 5.1, 11, 2.1, 0.30);
      }
    }),
  ];
  if (blue) {
    torso.push(travelerPart([153, 106, 67], () => {
      clothBand([[14, 8, 8.5], [8, 0, 10.8], [-1, -17, 13.5], [-7, -25, 12.3],
        [-9, -28.7, 7.9], [-10, -30, 0], [-9, -28.7, -7.9], [-7, -25, -12],
        [-1, -17, -13.1], [8, 0, -10.8], [14, 8, -8.5]], 3.9);
      push();
      translate(15.4, 3.8, -4.3);
      rotateY(-0.35);
      ringForm([[-5.3, 5.4, 8.5], [-3.8, 6.6, 10], [5.5, 6.2, 9.7], [7, 4.5, 8]]);
      pop();
    }), travelerPart([191, 141, 86], () => {
      oval(17, 0.2, -5.1, 5.8, 2.7, 8.9, -0.16);
      sceneryBox(-3.6, -20, 13.7, 4.7, 2, 1, -0.53);
    }));
  } else {
    torso.push(travelerPart([208, 135, 83], () => {
      sceneryBox(5.8, -12.2, 15, 6.5, 2, 0.9, -0.22);
      sceneryBox(6.6, -9.3, 15, 6.5, 1.1, 0.9, -0.22);
    }));
  }
  const pelvis = [profile(trousers, [[-13, 14.8, 9], [-7, 17.1, 10.8], [2.5, 15, 9.3]])];
  const thigh = [profile(trousers, [[-3.2, 6.5, 7.1], [1, 8.3, 8.5], [11.7, 7.4, 7.6], [20, 6.3, 6.4]])];
  const shin = [
    profile(trousers, [[-2, 6.5, 6.8], [4, 7.1, 7.1], [12.7, 5.8, 5.9]]),
    travelerPart(leather, () => {
      ringForm([[7.3, 6.8, 6.9], [11.7, 6.6, 7.2], [14, 6.8, 8.5, 0.9]]);
      ringForm([[11.7, 5.5, 6.8, 0.5], [14, 7.1, 10.9, 3.8], [17, 7.4, 11.8, 4]]);
    }),
    profile([51, 48, 44], [[16.1, 7.5, 12, 4], [18.5, 7.5, 12, 4]]),
  ];
  const upper = [profile(cloth, [[-5.1, 4.2, 4.5], [-1.8, 6.8, 7.2], [4, 7.4, 7.5], [14, 6, 6.2], [22.8, 5.3, 5.7]])];
  const lower = [
    profile(blue ? cloth : skin, [[-2.1, 4.9, 5.1], [3, 5.6, 5.9], [12.5, 4.8, 5], [19.7, 3.8, 4]]),
    blue ? profile(trim, [[14.5, 5, 5.1], [19.4, 4.5, 4.8]])
      : profile([237, 210, 157], [[-1.7, 5.6, 5.9], [0.8, 6.3, 6.3], [5.8, 5.8, 6]]),
  ];
  const palm = [travelerPart(skin, () => {
    oval(0, 0, 0, 4.2, 5, 4.7);
    oval(-3, -0.2, 2.3, 2.2, 3.3, 2.3, -0.4);
  })];
  return { skin, head, torso, pelvis, thigh, shin, upper, lower, palm };
}

// Ombros, cotovelos, quadris e joelhos usam a mesma hierarquia nas seis cenas.
class Character {
  constructor(kind) {
    this.kind = kind;
    this.heightScale = kind === "blue" ? 1.13 : 0.94;
    this.parts = makeTravelerModel(kind);
  }

  draw(x, z, facing, pose, worldZ, grips = {}) {
    // A sombra alongada dá direção à luz baixa. A menor ancora as botas.
    const lowSun = 1 - smoothstepRange(0.63, 0.97, cycle.daylight);
    if (lowSun > 0.01) drawContactShadow(x + 9, z + 10, 57 + lowSun * 22, 31, lowSun * 0.11);
    drawContactShadow(x, z, 48, 31);
    push();
    translate(x, -1.6 + (pose.bob || 0), z);
    rotateY(facing);
    scale(this.heightScale);
    // Ajusta a altura pelo ponto mais baixo das botas articuladas. Agachar,
    // inclinar e dobrar joelhos não faz os pés atravessarem o plano do chão.
    const roll = pose.roll || 0;
    let grounding = 0;
    for (const side of [-1, 1]) {
      const stride = side * (pose.stride || 0);
      const leg = (side === -1 ? pose.leftLeg : pose.rightLeg) || [stride, Math.max(0, -stride) * 0.65];
      const angle = leg[0] + leg[1];
      const center = 19 * Math.cos(leg[0]) + 15 * Math.cos(angle) - 4 * Math.sin(angle);
      const bottom = -36 + (pose.crouch || 0) + center * Math.cos(roll) + side * 10 * Math.sin(roll)
        + 3.5 * Math.abs(Math.cos(angle) * Math.cos(roll)) + 12 * Math.abs(Math.sin(angle) * Math.cos(roll)) + 7.5 * Math.abs(Math.sin(roll));
      grounding = Math.max(grounding, bottom);
    }
    const hipY = pose.seatHeight === undefined ? -36 + (pose.crouch || 0) - grounding : -pose.seatHeight / this.heightScale;
    translate(0, hipY, 0);
    rotateZ(roll);
    drawTravelerParts(this.parts.pelvis, worldZ);
    for (const side of [-1, 1]) {
      const stride = side * (pose.stride || 0);
      const leg = (side === -1 ? pose.leftLeg : pose.rightLeg) || [stride, Math.max(0, -stride) * 0.65];
      push();
      translate(side * 10, 0, 0);
      rotateX(leg[0]);
      drawTravelerParts(this.parts.thigh, worldZ);
      translate(0, 19, 0);
      rotateX(leg[1]);
      drawTravelerParts(this.parts.shin, worldZ);
      pop();
    }
    translate(0, -17, 0);
    rotateX(-(pose.lean || 0));
    rotateZ(pose.tilt || 0);
    drawTravelerParts(this.parts.torso, worldZ);

    for (const side of [-1, 1]) {
      const angles = side === -1 ? pose.left : pose.right;
      const target = grips[side];
      if (target && target[3] !== 0) {
        // Desfaz as transformações do tronco para expressar a pega no ombro.
        let [dx, dy, dz] = target;
        [dz, dx] = rotatePair(dz - z, dx - x, -facing);
        dx /= this.heightScale;
        dz /= this.heightScale;
        dy = (dy + 1.6 - (pose.bob || 0)) / this.heightScale - hipY;
        [dx, dy] = rotatePair(dx, dy, -roll);
        [dy, dz] = rotatePair(dy + 17, dz, pose.lean || 0);
        [dx, dy] = rotatePair(dx, dy, -(pose.tilt || 0));
        const hand = createVector(dx - side * 22, dy + 24, dz);
        const weight = target[3] ?? 1;
        if (weight < 1) {
          const [upper, bend, spread] = angles || [0.05, 0.05, 0];
          const freeY = 22 * Math.cos(upper) + 21 * Math.cos(upper + bend);
          const free = createVector(-Math.sin(side * spread) * freeY, Math.cos(spread) * freeY,
            22 * Math.sin(upper) + 21 * Math.sin(upper + bend));
          hand.set(p5.Vector.lerp(free, hand, weight));
        }
        this.reach(side, hand, worldZ, angles, weight);
      } else {
        this.arm(side, angles || [0.05, 0.05, 0], worldZ, side === -1 ? pose.point : 0);
      }
    }
    push();
    translate(0, -44, 0);
    rotateY(pose.head || 0);
    rotateX(-(pose.nod || 0));
    drawTravelerParts(this.parts.head, worldZ);
    pop();
    pop();
  }

  reach(side, target, z, angles, weight) {
    // Dois ossos com o mesmo comprimento do braço livre. O cotovelo dobra
    // para baixo e para fora da silhueta quando a mão se aproxima do corpo.
    const direction = target.copy().normalize();
    const distance = constrain(target.mag(), 1.01, 42.99);
    const hand = direction.copy().mult(distance);
    const along = (22 * 22 - 21 * 21 + distance * distance) / (2 * distance);
    const pole = createVector(side * 0.75, 1, -0.45);
    pole.sub(direction.copy().mult(pole.dot(direction))).normalize();
    const elbow = direction.copy().mult(along).add(pole.mult(Math.sqrt(Math.max(0, 22 * 22 - along * along))));
    if (weight < 1) {
      const [upper, , spread] = angles || [0.05, 0.05, 0];
      const armY = 22 * Math.cos(upper);
      const freeElbow = createVector(-Math.sin(side * spread) * armY, Math.cos(spread) * armY, 22 * Math.sin(upper));
      elbow.set(p5.Vector.lerp(freeElbow, elbow, weight));
    }
    push();
    translate(side * 22, -24, 0);
    this.armSegment(elbow, this.parts.upper, 22, z);
    translate(elbow.x, elbow.y, elbow.z);
    this.armSegment(p5.Vector.sub(hand, elbow), this.parts.lower, 21, z, side);
    pop();
  }

  armSegment(end, parts, restLength, z, handSide = 0) {
    push();
    rotateY(Math.atan2(end.x, end.z));
    rotateX(Math.atan2(Math.hypot(end.x, end.z), end.y));
    const length = end.mag();
    push();
    scale(1, length / restLength, 1);
    drawTravelerParts(parts, z);
    pop();
    if (handSide) {
      translate(0, length, 0);
      this.hand(handSide, z);
    }
    pop();
  }

  hand(side, z, point = 0) {
    push();
    scale(side, 1, 1);
    drawTravelerParts(this.parts.palm, z);
    if (point > 0) drawBlock(-1.5, 3 + point * 3, 1, 2.7, 8 * point, 3, this.parts.skin, z);
    pop();
  }

  arm(side, angles, z, point = 0) {
    push();
    translate(side * 22, -24, 0);
    rotateZ(side * (angles[2] || 0));
    rotateX(angles[0]);
    drawTravelerParts(this.parts.upper, z);
    translate(0, 22, 0);
    rotateX(angles[1]);
    drawTravelerParts(this.parts.lower, z);
    translate(0, 21, 0);
    this.hand(side, z, point);
    pop();
  }
}

// Pontos de pega no mesmo referencial da plataforma e das rodas.
const CART = Object.freeze({ pullX: -110, pushX: 42, pullY: -59, pushY: -56, gripZ: 22, wheelRadius: 14 });

class Handcart {
  draw(worldZ, phase, broken = false) {
    drawContactShadow(0, 0, 150, 115, 0.17);
    push();
    if (broken) { translate(0, -6, 0); rotateZ(0.22); }
    for (const x of [-25, 25]) {
      drawBlock(x, -15, 0, 5, 5, 88, [77, 79, 70], worldZ);
      for (const z of [-43, 43]) {
        if (broken && x === 25 && z === 43) continue;
        this.wheel(x, -14, z, phase, worldZ);
      }
    }
    for (let i = 0; i < 4; i++) {
      drawBlock((i - 1.5) * 19, -28, 0, 17, 8, 80, [154 + i * 6, 116 + i * 5, 73], worldZ);
    }
    for (const z of [-CART.gripZ, CART.gripZ]) {
      const snapped = broken && z > 0;
      const endX = snapped ? -57 : CART.pullX;
      const endY = broken ? (snapped ? -23 : 6) : CART.pullY;
      const dx = endX + 32, dy = endY + 31;
      push();
      translate(-32 + dx / 2, -31 + dy / 2, z);
      rotateZ(Math.atan2(dy, dx));
      drawBlock(0, 0, 0, Math.hypot(dx, dy), 5, 5, [113, 89, 61], worldZ);
      pop();
      if (!snapped) drawBlock(endX, endY, z, 14, 7, 8, PALETTE.dark, worldZ);
      drawBlock(CART.pushX, -42, z, 6, 32, 6, [136, 103, 67], worldZ);
    }
    drawBlock(CART.pushX, CART.pushY, 0, 8, 7, CART.gripZ * 2 + 8, [97, 77, 55], worldZ);
    pop();
    if (broken) {
      push();
      translate(72, -6, 36); rotateX(HALF_PI);
      this.wheel(0, 0, 0, 0.4, worldZ);
      pop();
      push();
      translate(54, -6, 11); rotateY(0.7); rotateZ(-0.12);
      drawBlock(0, 0, 0, 40, 6, 9, [163, 123, 75], worldZ);
      pop();
    }
  }

  wheel(x, y, z, phase, worldZ) {
    push();
    translate(x, y, z);
    rotateZ(phase);
    rotateX(HALF_PI);
    applySurface([48, 55, 52], worldZ);
    cylinder(CART.wheelRadius, 6, 12, 1);
    drawBlock(0, 0, 0, 20, 6.6, 3, [127, 112, 85], worldZ);
    applySurface([164, 154, 124], worldZ);
    cylinder(4, 7, 8, 1);
    pop();
  }
}

class StoryScene {
  constructor(definition, blue, cream) {
    Object.assign(this, definition);
    this.blue = blue;
    this.cream = cream;
    this.attention = 0;
    this.stageAngle = definition.stageAngle || 0;
    this.verge = Array.from({ length: 4 }, (_, i) => {
      const angle = (i + 0.35) * TWO_PI / 4 + this.distance * 0.016;
      return [Math.cos(angle) * 0.89, Math.sin(angle) * 1.04, 0.48 + i * 0.065];
    });
    this.cart = ["transporte", "acidente"].includes(this.id) ? new Handcart() : null;
  }

  get x() { return this.side * (this.offsetX || CONFIG.sceneX); }
  get z() { return journey.distance - this.distance; }
  get visible() { return this.z > -1800 && this.z < 650; }
  cameraTarget() {
    if (this.id === "abertura") {
      const orb = story.orbState();
      const follow = smoothstepRange(this.distance - 220, this.distance + 220, journey.distance);
      return [lerp(0, orb.x - this.x, follow), lerp(this.focus[1], orb.y, follow),
        lerp(this.focus[2], orb.z - this.z, follow)];
    }
    const follow = this.id === "acidente" ? smoothstepRange(-470, -120, this.z) : 0;
    const [x, y, z] = follow ? this.focus.map((v, i) => lerp(v, HELP.focus[i], follow)) : this.focus;
    const [dz, dx] = rotatePair(z, x, this.stageAngle);
    return [dx, y, dz];
  }

  get glow() {
    if (this.id === "encontro") return this.attention * 0.015;
    if (this.id === "investigacao") return 0.07 + this.attention * 0.04;
    if (this.id === "disputa") return 0.12 + this.attention * 0.06;
    if (this.id === "transporte") return 0.08 + this.attention * 0.05;
    if (this.id === "acidente") return 0.1 + this.attention * 0.05;
    if (this.id === "reconciliacao") return 0.055 + this.attention * 0.045;
    if (this.id === "abertura") {
      const seam = smoothstepRange(-610, -310, this.z);
      return 0.08 + 0.82 * seam * (1 - smoothstepRange(-60, 275, this.z));
    }
    const flare = smoothstepRange(-435, -230, this.z) * (1 - smoothstepRange(-195, 120, this.z));
    return 0.12 + flare * 0.87 + this.attention * 0.035;
  }

  update(dt) {
    const gaze = view ? Math.atan2(this.x - view.offset, 380 - this.z) : 0;
    const looking = view && view.pointer.active && this.z > -900 && this.z < 250 && Math.abs(view.yaw - gaze) < 0.2;
    this.attention = dampValue(this.attention, looking ? 1 : 0, 1.3, dt);
  }

  draw() {
    if (!this.visible) return;
    const z = this.z;
    const x = this.x;
    push();
    translate(x, 0, z);
    this.drawClearing(z);
    rotateY(this.stageAngle);
    if (this.id === "encontro") {
      this.box(this.glow, z);
      const notice = smoothstepRange(-595, -375, z);
      const point = smoothstepRange(-345, -115, z);
      const watch = smoothstepRange(-180, 45, z);
      this.blue.draw(-91, 20, 1.45, {
        point, lean: 0.03 + point * 0.17, head: -0.98 + notice * 1.13 - this.attention * 0.1,
        nod: 0.06 + notice * 0.22, right: [0.16, 0.18, 0.1],
        left: [0.08 + point * 1.04, 0.17 + point * 0.15, 0.13],
      }, z);
      this.cream.draw(91, -56, -0.92, {
        lean: -0.09 + watch * 0.14, head: -0.45 + watch * 0.53, nod: 0.04 + watch * 0.27,
        left: [0.25, 0.55, 0.1], right: [0.12, 0.18, 0.16],
      }, z);
    } else if (this.id === "investigacao") {
      this.box(this.glow, z);
      const grip = smoothstepRange(-570, -350, z);
      const strain = smoothstepRange(-330, -175, z) * (1 - smoothstepRange(-125, 35, z));
      const inspect = smoothstepRange(-230, 5, z);
      this.blue.draw(-49, -5, HALF_PI, {
        lean: 0.25 + grip * 0.13 - strain * 0.27, nod: 0.26 - strain * 0.17,
        leftLeg: [0.42, -0.72], rightLeg: [-0.16, 0.43],
      }, z, this.boxGrips(-1, CRATE.lidX, CRATE.lidY, CRATE.lidZ, grip));
      this.cream.draw(53, 9, -HALF_PI, {
        lean: 0.13 + inspect * 0.46, nod: 0.2 + inspect * 0.3, head: 0.15,
        left: [0.24, 0.35, 0.12],
      }, z, { 1: [CRATE.lidX, CRATE.lidY, CRATE.lidZ, grip] });
    } else if (this.id === "brilho") {
      this.box(this.glow, z);
      const blueRecoil = smoothstepRange(-345, -185, z);
      const creamRecoil = smoothstepRange(-205, -40, z);
      this.blue.draw(-64 - blueRecoil * 30, 18 + blueRecoil * 12, 1.28, {
        lean: 0.21 - blueRecoil * 0.46, nod: 0.25 - blueRecoil * 0.42,
        left: [0.4 + blueRecoil * 1.1, 0.64, 0.22], right: [0.5 + blueRecoil, 0.89, 0.28],
        leftLeg: [blueRecoil * 0.42, -blueRecoil * 0.6],
      }, z);
      this.cream.draw(62 + creamRecoil * 27, -25, -1.23, {
        lean: 0.1 - creamRecoil * 0.37, tilt: -creamRecoil * 0.13, head: -0.17,
        left: [0.22 + creamRecoil * 1.05, 0.91, 0.17], right: [0.2 + creamRecoil * 0.55, 0.44, 0.16],
      }, z);
      this.sign(162, 1, z);
    } else if (this.id === "disputa") {
      this.drawDispute(z);
    } else if (this.id === "transporte") {
      this.drawTransport(z);
    } else if (this.id === "acidente") {
      this.drawAccident(z);
    } else if (this.id === "reconciliacao") {
      this.drawReconciliation(z);
    } else if (this.id === "abertura") {
      this.drawOpening(z);
    }
    pop();
  }

  drawClearing(z) {
    // A borda desmancha em facetas da cor da relva, como terra gasta no vale.
    const width = this.cart ? 205 : this.id === "brilho" ? 176 : 140;
    const depth = this.cart ? 114 : 90;
    const earth = mixRgb([155, 147, 115], [181, 156, 113], cycle.daylight)
      .map(v => v * (0.38 + cycle.daylight * 0.54));
    const field = PALETTE.ground.map(v => v * (0.3 + cycle.daylight * 0.7));
    push();
    noLights();
    beginShape(TRIANGLE_FAN);
    const centerX = this.cart ? -24 : 0;
    fill(...earth);
    vertex(centerX, -1.1, 0);
    for (let i = 0; i <= 12; i++) {
      const angle = i % 12 * TWO_PI / 12;
      const edge = 0.94 + 0.08 * Math.sin(angle * 3 + this.distance);
      fill(...mixRgb(field, earth, 0.12 + 0.12 * Math.cos(angle * 2)));
      vertex(Math.cos(angle) * width * edge, -1.1, Math.sin(angle) * depth * edge);
    }
    endShape();
    pop();
    for (const [a, b, size] of this.verge) {
      push();
      translate(a * width, -1, b * depth);
      rotateY(a * 3);
      scale(size);
      applySurface([119, 139, 84], z);
      model(environment.assets.grass);
      translate(13, -1, -5);
      scale(0.51, 0.32, 0.48);
      applySurface([164, 151, 124], z);
      model(environment.assets.stone);
      pop();
    }
  }

  boxGrips(side, x, y, depth, weight = 1, shift = 0) {
    return {
      [-1]: [shift + side * x, y, -side * depth, weight],
      1: [shift + side * x, y, side * depth, weight],
    };
  }

  drawDispute(z) {
    const pull = smoothstepRange(-470, -265, z);
    const reply = smoothstepRange(-173, 38, z);
    const shift = -12 * pull + 22 * reply;
    const lift = 27 + pull * 3 - reply * 2;
    push();
    translate(shift, 0, 0);
    this.box(this.glow, z, lift);
    pop();
    for (const side of [-1, 1]) {
      const blue = side === -1;
      const effort = blue ? pull * (1 - reply) : reply;
      const step = blue ? reply : pull;
      const stance = {
        lean: -0.08 - effort * 0.28, nod: 0.25 - effort * 0.17,
        leftLeg: [0.4 + effort * 0.2, -0.66], rightLeg: [-0.36 + Math.sin(step * PI) * 0.5, 0.36],
      };
      const x = side * 46 + (blue ? reply * 8 : -pull * 8);
      const grips = this.boxGrips(side, CRATE.handleX, CRATE.handleY - lift, CRATE.handleZ, 1, shift);
      (blue ? this.blue : this.cream).draw(x, 0, -side * HALF_PI, stance, z, grips);
    }
  }

  drawTransport(z) {
    const travel = 100 * smoothstepRange(-640, 160, z);
    const shift = 50 - travel;
    const gait = travel * TWO_PI / 38;
    push();
    rotateY(-0.36);
    translate(shift, 0, 0);
    this.cart.draw(z, -travel / CART.wheelRadius);
    this.box(this.glow, z, 31);
    const grips = (x, y) => ({ [-1]: [x, y, -CART.gripZ], 1: [x, y, CART.gripZ] });
    this.blue.draw(-134, 0, -HALF_PI, {
      lean: 0.18, nod: 0.04, head: -0.18, stride: Math.sin(gait) * 0.33,
    }, z, grips(CART.pullX, CART.pullY));
    this.cream.draw(77, 0, -HALF_PI, {
      ...POSES.push, stride: Math.sin(gait + 1.15) * 0.27,
    }, z, grips(CART.pushX, CART.pushY));
    pop();
  }

  drawAccident(z) {
    // O espectador vê a queda primeiro. A aproximação do ajudante e a mão
    // estendida acontecem uma vez, pela distância, sem reiniciar em loop.
    const fall = smoothstepRange(-585, -395, z);
    const approach = smoothstepRange(-390, -145, z);
    const reach = smoothstepRange(-200, -95, z);
    const rise = smoothstepRange(-45, 83, z);
    push();
    translate(43, 0, -65);
    this.cart.draw(z, 0, true);
    push();
    translate(0, -6, 0);
    rotateZ(0.22);
    this.box(this.glow, z, 31);
    pop();
    pop();

    const stumble = { roll: -0.55, lean: -0.28, left: [1.2, 0.1, 0.45], right: [0.9, 0.3, 0.4], leftLeg: [0.55, -0.65], rightLeg: [-0.3, 0.5] };
    let bluePose = interpolatePose(stumble, POSES.fallen, fall);
    bluePose = interpolatePose(bluePose, POSES.reaching, reach);
    bluePose = interpolatePose(bluePose, POSES.rising, rise);
    const hand = [HELP.x + rise * 3, -43 - rise * 16, HELP.z, reach];
    this.blue.draw(-58 - fall * 16 + rise * 3, 34 + fall * 7, HALF_PI, bluePose, z, { [-1]: hand });

    const walk = Math.sin(approach * TWO_PI * 1.5) * 0.4 * Math.sin(approach * PI);
    const turn = smoothstepRange(-420, -300, z);
    const creamPose = interpolatePose({
      lean: 0.13, nod: 0.16, stride: walk,
      left: [0.15 - walk, 0.22, 0.12], right: [0.19 + walk, 0.18, 0.11],
    }, { ...POSES.help, lean: 0.5 - rise * 0.45, left: [0.22, 0.36, 0.22] }, reach);
    this.cream.draw(56 - approach * 67, -17 + approach * 60,
      lerp(PI, PI * 1.5, turn), creamPose, z, {
        [-1]: [72, -62, -43, 1 - turn], 1: hand,
      });
  }

  drawReconciliation(z) {
    push(); scale(1.65, 1, 1); this.box(this.glow, z); pop();
    const glance = smoothstepRange(-490, -290, z);
    const answer = smoothstepRange(-335, -155, z);
    const horizon = smoothstepRange(-100, 120, z);
    const shoulder = smoothstepRange(-290, -105, z);
    const seated = {
      seatHeight: 55, leftLeg: [1.33, -1.14], rightLeg: [1.44, -1.05],
      left: [0.22, 0.33, 0.12], right: [0.23, 0.39, 0.10],
    };
    this.blue.draw(-22, 7, 0.36, {
      ...seated, lean: 0.13 - answer * 0.16, tilt: answer * 0.045,
      head: 0.52 * answer - 0.95 * horizon, nod: 0.28 - 0.22 * answer - 0.17 * horizon,
    }, z, { [-1]: [-34, -74, 29], 1: [-9, -72, 29] });
    this.cream.draw(22, 5, -0.47, {
      ...seated, lean: 0.05, tilt: -0.07 * shoulder,
      head: -0.62 * glance + 0.33 * horizon, nod: 0.13 - 0.18 * glance - 0.12 * horizon,
    }, z, { [-1]: [0, -100, 4, shoulder], 1: [33, -71, 28] });
  }

  drawOpening(z) {
    const open = smoothstepRange(-570, -170, z);
    this.box(this.glow, z, 0, open);
    const angle = open * 1.85;
    const gaze = smoothstepRange(-225, 135, z);
    for (const side of [-1, 1]) {
      const blue = side === -1;
      const release = smoothstepRange(blue ? 0.62 : 0.72, blue ? 0.89 : 0.97, open);
      const pose = {
        lean: 0.27 * (1 - release) - gaze * (blue ? 0.17 : 0.09),
        nod: 0.28 * (1 - gaze) - gaze * 0.42,
        head: -side * gaze * 0.22,
        left: blue ? [1.05 + gaze * 0.94, 0.74, 0.22] : [0.85 - gaze * 0.55, 0.3, 0.10],
        right: blue ? [0.85 - gaze * 0.65, 0.22, 0.10] : [0.95 + gaze * 0.45, 0.38, 0.16],
      };
      const weight = smoothstepRange(-750, -565, z) * (1 - release);
      const grips = {};
      for (const arm of [-1, 1]) {
        // Dois pontos na lateral da tampa acompanham a dobradiça; cada mão
        // conserva seu lado do corpo, sem cruzar o braço pelo peito.
        const depth = 23 + side * arm * 12;
        grips[arm] = [side * 24, -46 - 3 * Math.cos(angle) - depth * Math.sin(angle),
          -23 - 3 * Math.sin(angle) + depth * Math.cos(angle), weight];
      }
      (side < 0 ? this.blue : this.cream).draw(side * 52, 5, -side * HALF_PI, pose, z, grips);
    }
  }

  box(glow, worldZ, lift = 0, open = 0) {
    drawContactShadow(0, 0, 90, 74, 0.19);
    if (glow > 0.02) {
      push();
      noLights();
      for (let i = 5; i >= 0; i--) {
        push();
        translate(0, -1.8 - i * 0.05, 0);
        rotateX(HALF_PI);
        fill(249, 153, 61, glow * (25 - i * 2));
        ellipse(0, 0, 95 + i * 36, 90 + i * 32, 24);
        pop();
      }
      pop();
    }
    push();
    translate(0, -lift, 0);
    if (open <= 0) {
      drawBlock(0, -25, 0, 49, 46, 43, PALETTE.orange, worldZ, 0.12 + glow * 0.30);
    } else {
      drawBlock(0, -4, 0, 49, 5, 43, [159, 79, 39], worldZ);
      for (const side of [-1, 1]) {
        drawBlock(side * 23, -25, 0, 4, 46, 43, PALETTE.orange, worldZ, glow * 0.25);
        drawBlock(0, -25, side * 20, 49, 46, 4, PALETTE.orange, worldZ, glow * 0.25);
      }
      drawBlock(0, -12, 0, 39, 2, 34, [255, 216, 132], worldZ, glow * 1.6);
    }
    push();
    translate(0, -46, -23);
    rotateX(open * 1.85);
    drawBlock(0, -3, 23, 53, 7, 47, [243, 137, 67], worldZ, 0.15 + glow * 0.40);
    for (const side of [-1, 1]) drawBlock(side * 15, -7, 23, 4, 1, 45, [174, 89, 42], worldZ);
    if (open > 0) {
      // O sol gravado fica no forro da tampa, visível quando a dobradiça gira.
      drawBlock(0, 1, 23, 48, 1.5, 42, [102, 56, 38], worldZ);
      drawBlock(0, 2, 23, 43, 1.2, 37, [131, 78, 48], worldZ);
      push();
      translate(0, 3.2, 23);
      rotateX(HALF_PI);
      applySurface([206, 150, 82], worldZ, 0.08);
      ellipse(0, 0, 12, 12, 12);
      for (let i = 0; i < 8; i++) {
        rotateZ(PI / 4);
        triangle(-1, 8, 1, 8, 0, 13);
      }
      pop();
    }
    pop();
    if (open < 0.3) drawBlock(0, -44, 0, 50, 1.8, 44, [255, 185, 87], worldZ, glow * 2.8);
    for (const side of [-1, 1]) {
      drawBlock(side * 15, -25, 22, 4, 40, 1.2, [155, 75, 36], worldZ);
    }
    drawBlock(0, -40, 23, 10, 14, 3, [99, 69, 47], worldZ);
    drawBlock(0, -38, 25, 6, 7, 2, [243, 202, 128], worldZ, glow * 0.5);
    for (const side of [-1, 1]) {
      drawBlock(side * 19, -5, 20, 10, 5, 4, [137, 84, 48], worldZ);
      drawBlock(side * 18, -49, -23, 8, 5, 4, [131, 87, 53], worldZ);
    }
    for (const side of [-1, 1]) drawBlock(side * CRATE.handleX, CRATE.handleY, 0, 4, 6, 2 * CRATE.handleZ + 5, [98, 66, 46], worldZ);
    pop();
  }

  sign(x, z, worldZ) {
    drawBlock(x, -40, z, 5, 80, 5, [119, 116, 102], worldZ);
    push();
    translate(x, -89, z);
    rotateY(-0.25);
    drawBlock(0, 0, 0, 49, 39, 4, [191, 180, 144], worldZ);
    drawBlock(0, 0, 2.5, 39, 29, 1, [86, 103, 104], worldZ);
    // Seta sem palavras: a estrada segue, os viajantes ficam.
    drawBlock(0, 0, 3.2, 22, 3, 1, [215, 207, 169], worldZ);
    push();
    translate(9, 0, 4);
    rotateZ(-PI / 4);
    drawBlock(0, -4, 0, 3, 12, 1, [215, 207, 169], worldZ);
    pop();
    pop();
  }
}

class StoryManager {
  constructor() {
    const blue = new Character("blue");
    const cream = new Character("cream");
    this.scenes = SCENE_DEFINITIONS.map(definition => new StoryScene(definition, blue, cream));
    this.current = null;
    this.attentionMemory = 0;
    this.corona = this.makeCorona();
    const rest = this.scenes.find(scene => scene.id === "reconciliacao").distance;
    const opening = this.scenes.find(scene => scene.id === "abertura").distance;
    this.soundCues = [
      [rest - 220, 493.88, 0.045, 0.28], [opening - 330, 659.25, 0.06, -0.36],
      [opening - 120, 783.99, 0.055, -0.20], [opening + 870, 1046.5, 0.035, -0.05],
    ];
    this.particles = Array.from({ length: 48 }, (_, i) => ({
      angle: i * 2.399963, phase: (i * 0.618034) % 1, size: 0.7 + (i % 4) * 0.4,
    }));
  }

  update(dt) {
    this.current = null;
    for (const scene of this.scenes) {
      scene.update(dt);
      if (scene.z > -1600 && scene.z < 600) {
        if (!this.current || Math.abs(scene.z + 250) < Math.abs(this.current.z + 250)) this.current = scene;
      }
    }
    if (this.current) this.attentionMemory = Math.min(1, this.attentionMemory + this.current.attention * dt * 0.035);
  }

  targetSpeed() {
    let attention = 0;
    for (const scene of this.scenes) {
      // Passagem breve pelos quadros; só o gesto de ajuda recebe um pouco mais
      // de tempo. Os intervalos vazios voltam à velocidade de viagem cedo.
      const approach = smoothstepRange(-780, -350, scene.z);
      const departure = 1 - smoothstepRange(0, 300, scene.z);
      const speed = scene.id === "acidente" ? CONFIG.accidentSpeed : scene.id === "abertura" ? CONFIG.finaleSpeed : CONFIG.sceneSpeed;
      attention = Math.max(attention, approach * departure * (CONFIG.speed - speed));
    }
    return CONFIG.speed - attention;
  }

  addLight() {
    const scene = this.current;
    if (!scene) return;
    if (scene.glow > 0.01) {
      const lift = scene.id === "brilho" ? smoothstepRange(-295, -115, scene.z) : 0;
      const [dz, dx] = scene.id === "acidente" ? rotatePair(-65, 43, scene.stageAngle) : [0, 0];
      lightFalloff(1, 0.003, 0.00006);
      pointLight(255 * scene.glow, 157 * scene.glow, 68 * scene.glow,
        scene.x + dx, -47 - lift * 35, scene.z + dz + 12);
    }
    const weight = smoothstepRange(-900, -420, scene.z) * (1 - smoothstepRange(150, 520, scene.z));
    if (scene.id === "acidente" || scene.id === "reconciliacao") {
      const [x, , depth] = scene.cameraTarget();
      lightFalloff(1, 0.001, 0.000025);
      pointLight(123 * weight, 149 * weight, 180 * weight, scene.x + x, -108, scene.z + depth + 60);
    } else if (scene.id === "disputa" || scene.id === "transporte") {
      lightFalloff(1, 0.001, 0.000018);
      pointLight(208 * weight, 139 * weight, 78 * weight, scene.x - 90, -147, scene.z - 83);
    } else if (scene.id === "abertura") {
      const orb = this.orbState();
      const intensity = smoothstepRange(0, 0.06, orb.t) * (1 - smoothstepRange(0.24, 0.52, orb.t));
      lightFalloff(1, 0.001, 0.000045);
      pointLight(250 * intensity, 183 * intensity, 90 * intensity, orb.x, orb.y, orb.z + 14);
    }
  }

  afterglow() {
    const d = journey.distance;
    return smoothstepRange(15800, 16200, d) * (1 - smoothstepRange(17000, 17900, d)) * 0.6;
  }

  makeCorona() {
    // Uma única textura radial, compartilhada pelo halo próximo e pelo sol distante.
    const img = createImage(256, 256);
    img.loadPixels();
    const half = img.width / 2;
    for (let y = 0; y < img.height; y++) {
      for (let x = 0; x < img.width; x++) {
        const r = Math.hypot(x + 0.5 - half, y + 0.5 - half) / half;
        const at = (y * img.width + x) * 4;
        const core = 1 - smoothstepRange(0.18, 0.207, r);
        const warmth = Math.exp(-3.8 * r);
        img.pixels[at] = 255;
        img.pixels[at + 1] = 146 + 53 * warmth + core * 65;
        img.pixels[at + 2] = 61 + 72 * warmth + core * 83;
        img.pixels[at + 3] = 255 * (core + (1 - core) * Math.exp(-4.7 * r)) * (1 - smoothstepRange(0.72, 1, r));
      }
    }
    img.updatePixels();
    return img;
  }

  orbState(progress) {
    const scene = this.scenes[this.scenes.length - 1];
    const t = progress ?? constrain((scene.z + 345) / 1430, 0, 1);
    const emerge = smoothstepRange(0, 0.135, t);
    const sail = smoothstepRange(0.19, 1, t);
    const lift = smoothstepRange(0.19, 0.88, t);
    return {
      active: scene.z >= -345, t,
      x: lerp(scene.x, -700, sail) + 26 * Math.sin(PI * lift),
      y: -43 - 66 * emerge - 1041 * lift,
      z: lerp(scene.z, -5700, sail), radius: 3 + 10 * emerge + 124 * sail,
    };
  }

  drawSun() {
    const orb = this.orbState();
    if (!orb.active) return;
    push();
    noLights();
    if (orb.t > 0 && orb.t < 1) this.drawTrail(orb);
    translate(orb.x, orb.y, orb.z);
    // A coroa olha para a câmera. O teste de profundidade preserva árvores,
    // viajantes e a borda da caixa quando ficam na frente da luz.
    rotateY(Math.atan2(view.offset - orb.x, 380 - orb.z));
    rotateX(Math.atan2(170 + orb.y, Math.hypot(orb.x - view.offset, orb.z - 380)));
    texture(this.corona);
    plane(orb.radius * 10, orb.radius * 10);
    pop();
  }

  drawTrail(orb) {
    const strength = smoothstepRange(0.02, 0.18, orb.t) * (1 - smoothstepRange(0.73, 1, orb.t));
    if (!strength) return;
    const count = 30 + Math.floor(this.attentionMemory * 18);
    for (let i = 0; i < count; i++) {
      const p = this.particles[i];
      const age = (journey.elapsed * 0.30 + p.phase) % 1;
      const tail = this.orbState(Math.max(0, orb.t - age * 0.13));
      const angle = p.angle + age * 3.5;
      const spread = tail.radius * (0.65 + age) + 16 * age;
      const size = p.size * (0.55 + tail.radius * 0.06) * Math.sin(PI * age) * strength;
      push();
      translate(tail.x + Math.cos(angle) * spread, tail.y + age * 13,
        tail.z + Math.sin(angle) * spread);
      emissiveMaterial(255, 173 + 58 * (1 - age), 102);
      scale(0.66, 1.5, 0.66);
      sphere(size, 5, 3);
      pop();
    }
  }

  draw() {
    // Distância entre os quadros evita duas versões dos viajantes na mesma vista.
    // Apenas o quadro mais próximo é renderizado na faixa de encontro.
    if (this.current) this.current.draw();
  }
}

class Interface {
  constructor() {
    this.root = document.documentElement;
    this.intro = document.getElementById("intro");
    this.credits = document.getElementById("credits");
    this.progress = document.getElementById("journey-progress");
    this.glow = document.getElementById("afterglow");
    this.lastUpdate = -1;
    document.getElementById("replay").addEventListener("click", event => {
      event.currentTarget.disabled = true;
      this.root.dataset.restarting = "true";
      if (sound && sound.context) sound.master.gain.setTargetAtTime(0, sound.context.currentTime, 0.1);
      window.setTimeout(() => window.location.reload(), 750);
    });
  }

  update() {
    // O DOM não precisa acompanhar a frequência de renderização da geometria.
    if (journey.elapsed - this.lastUpdate < 0.08) return;
    this.lastUpdate = journey.elapsed;
    this.root.style.setProperty("--sky-top", `rgb(${cycle.top.join(",")})`);
    this.root.style.setProperty("--sky-bottom", `rgb(${cycle.horizon.join(",")})`);
    this.intro.classList.toggle("departed", journey.elapsed > 3.8);
    this.intro.setAttribute("aria-hidden", String(journey.elapsed > 5.2));
    this.progress.style.transform = `scaleX(${Math.min(1, journey.distance / CONFIG.endDistance)})`;
    this.glow.style.opacity = String(story.afterglow() * 0.5);
    if (sound) sound.update({
      distance: journey.distance, elapsed: journey.elapsed, speed: journey.speed,
      daylight: cycle.daylight, orb: story.orbState(), cues: story.soundCues,
      scene: story.current ? { id: story.current.id, side: story.current.side, index: story.scenes.indexOf(story.current), z: story.current.z } : null,
    });
    if (journey.distance > CONFIG.endDistance && this.credits.hidden) {
      this.root.dataset.finished = "true";
      this.credits.hidden = false;
      this.credits.classList.add("visible");
    }
  }
}
