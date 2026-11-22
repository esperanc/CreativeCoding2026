/*
  PORTAS SEM ARQUITETURA
  Um inventário de passagens para lugar nenhum.

  p5.js 2.3.3 — WEBGL

  CONTROLES:
  - Arrastar o mouse: orbitar a câmera
  - Scroll: aproximar / afastar
  - Clique: abrir / fechar a porta selecionada
  - Setas esquerda/direita: selecionar outra porta
  - Teclas 1 a 9: selecionar uma porta
  - Espaço: abrir / fechar
  - F / Esc: inspecionar passagem / retornar à sala
  - A: alternar animação autônoma
  - R: reorganizar a instalação
*/

const CONFIG = {
  canvasWidth: 1200,
  canvasHeight: 800,
  doorCount: 8,
  orbitRadius: 390,
  floorY: 220,
  particleCount: 180
};

const ROOM_FOV = Math.PI / 3.2;
const INSPECTION_CLEARANCE = 155;

const PALETTE = {
  background: [10, 11, 14],
  floor: [27, 28, 31],
  ivory: [205, 197, 178],
  concrete: [105, 105, 99],
  darkWood: [74, 48, 37],
  brass: [155, 119, 67],
  rust: [126, 69, 48],
  blue: [77, 105, 119],
  light: [231, 194, 137]
};

const PASSAGES = {
  recursive: { name: "Recursiva", glow: [170, 240, 150] },
  light: { name: "Luminosa", glow: [255, 204, 112] },
  orphan: { name: "Órfã", glow: [255, 165, 99] },
  return: { name: "Retorno", glow: [83, 225, 208] },
  narrow: { name: "Estreita", glow: [242, 82, 147] },
  mirror: { name: "Espelhada", glow: [125, 210, 242] },
  endless: { name: "Interminável", glow: [181, 157, 255] },
  silent: { name: "Silenciosa", glow: [132, 152, 190] },
  eclipse: { name: "Eclipse", glow: [255, 130, 71] }
};

let doors = [];
let particles = [];

let selectedDoor = 8;
let autonomous = true;

let installationSeed = 0;
let elapsed = 0;
let roomCamera;
let cameraFov = ROOM_FOV;
let savedView = null;
let inspecting = false;
let returning = false;
let pointerStart = null;
let doorLabel;
let controls;
let previousLabel = "";


// ==================================================
// SETUP
// ==================================================

function setup() {
  const canvas = createCanvas(
    min(windowWidth, CONFIG.canvasWidth),
    min(windowHeight, CONFIG.canvasHeight),
    WEBGL
  );

  if (document.getElementById("sketch-container")) {
    canvas.parent("sketch-container");
  }
  canvas.elt.style.display = "block";
  canvas.elt.style.margin = "auto";

  pixelDensity(1);
  angleMode(RADIANS);
  roomCamera = createCamera();
  setCamera(roomCamera);
  resetRoomCamera();

  // O painel fica fora do WebGL para manter a tipografia legível.
  doorLabel = createP("").elt;
  doorLabel.setAttribute("aria-live", "polite");
  doorLabel.style.cssText =
    "position:fixed;top:18px;left:22px;margin:0;color:#f3debd;" +
    "font:15px/1.4 system-ui;pointer-events:none";

  controls = createP("").elt;
  controls.style.cssText =
    "position:fixed;bottom:18px;left:22px;right:22px;margin:0;" +
    "color:#d5c7b4;font:12px/1.5 system-ui;pointer-events:none";

  createInstallation();
  doors[selectedDoor].targetOpen = 1;
}

function resetRoomCamera() {
  const cameraDistance = max(830, 1120 / (width / height));
  roomCamera.camera(70, -190, cameraDistance, 0, 10, 0, 0, 1, 0);
  cameraFov = ROOM_FOV;
  roomCamera.perspective(cameraFov, width / height, 5, 3500);
}

function cameraPose() {
  return [
    roomCamera.eyeX, roomCamera.eyeY, roomCamera.eyeZ,
    roomCamera.centerX, roomCamera.centerY, roomCamera.centerZ
  ];
}

function updateCamera(dt) {
  if (!inspecting && !returning) {
    orbitControl(1, 1, 0.7);
    return;
  }

  const door = doors[selectedDoor];
  const viewDistance = max(315, door.w * 2.8 / (width / height));
  const originalOffset = viewDistance * (1 - door.openAmount * 0.16);

  // Mantém a câmera entre o batente e o centro da sala. Uma lente mais
  // aberta compensa a aproximação e conserva o tamanho da porta na tela.
  const eyeOffset = min(originalOffset, INSPECTION_CLEARANCE);
  const targetFov = inspecting
    ? 2 * Math.atan(Math.tan(ROOM_FOV / 2) * originalOffset / eyeOffset)
    : ROOM_FOV;
  const { x, y, z } = door.position;
  const lookAtY = y + door.hover + door.verticalOffset;
  const target = inspecting ? [
    x + sin(door.yaw) * eyeOffset,
    lookAtY - 20 * eyeOffset / originalOffset,
    z + cos(door.yaw) * eyeOffset,
    x, lookAtY, z
  ] : savedView;

  const current = cameraPose();
  const cameraEase = 1 - exp(-dt * 4.8);
  const next = current.map((value, index) => lerp(value, target[index], cameraEase));
  cameraFov = lerp(cameraFov, targetFov, cameraEase);

  if (returning && next.every((value, index) => abs(value - target[index]) < 0.5)) {
    roomCamera.camera(...target, 0, 1, 0);
    cameraFov = ROOM_FOV;
    roomCamera.perspective(cameraFov, width / height, 5, 3500);
    returning = false;
    return;
  }

  roomCamera.camera(...next, 0, 1, 0);
  roomCamera.perspective(cameraFov, width / height, 5, 3500);
}

function showPassage() {
  if (inspecting) {
    inspecting = false;
    returning = true;
    return;
  }

  if (!returning) savedView = cameraPose();
  inspecting = true;
  returning = false;
  doors[selectedDoor].holdOpen();
}

function selectPassage(index) {
  selectedDoor = (index + doors.length) % doors.length;
  if (inspecting) doors[selectedDoor].holdOpen();
}

function updateLabels() {
  const door = doors[selectedDoor];
  const mode = inspecting ? "Inspeção" : "Sala";
  const label = `${mode} · ${door.id + 1}/${doors.length} · ${PASSAGES[door.type].name}`;
  const status = autonomous ? "Ativa" : "Pausada";
  const labelKey = label + status;
  if (labelKey === previousLabel) return;
  previousLabel = labelKey;
  doorLabel.textContent = label;
  controls.textContent = inspecting
    ? "← → ou 1–9 Trocar porta · Espaço Abrir/fechar · F ou Esc Voltar"
    : `Arraste para orbitar · Scroll Zoom · ← → ou 1–9 Selecionar · Espaço Abrir/fechar · F Inspecionar · R Reorganizar · A Autonomia ${status.toLowerCase()}`;
}


// ==================================================
// CRIAÇÃO DA INSTALAÇÃO
// ==================================================

function createInstallation() {
  randomSeed(installationSeed);
  noiseSeed(installationSeed);

  doors = [];
  particles = [];

  const types = [
    "recursive",
    "light",
    "orphan",
    "return",
    "narrow",
    "mirror",
    "endless",
    "silent"
  ];

  // Distribuição circular das portas.
  for (let i = 0; i < CONFIG.doorCount; i++) {
    const angle = TWO_PI * i / CONFIG.doorCount;

    const radius =
    CONFIG.orbitRadius + random(-65, 65);

    const x = cos(angle) * radius;
    const z = sin(angle) * radius;

    const yaw = atan2(-x, -z);

    doors.push(
      new Door(
        i,
        createVector(x, random(-15, 20), z),
        yaw,
        types[i]
      )
    );
  }

  // Porta central.
  doors.push(
    new Door(
      8,
      createVector(0, -15, -45),
      0,
      "eclipse"
    )
  );

  // Partículas suspensas no espaço.
  for (let i = 0; i < CONFIG.particleCount; i++) {
    particles.push(new DustParticle());
  }

  selectedDoor = 8;
}


// ==================================================
// LOOP PRINCIPAL
// ==================================================

function draw() {
  background(...PALETTE.background);

  const dt = min(deltaTime * 0.001, 0.08);
  elapsed += dt;
  for (const door of doors) door.update(dt);
  updateCamera(dt);
  updateLabels();

  // Iluminação geral.
  ambientLight(48, 47, 43);

  directionalLight(
    115, 110, 98,
    -0.4, -1, -0.5
  );

  pointLight(
    120, 103, 81,
    0, -300, 0
  );

  // Luzes laterais.
  pointLight(
    80, 104, 117,
    -350, -80, 250
  );

  pointLight(
    142, 95, 69,
    350, -120, -250
  );

  // A abertura da porta selecionada ilumina o chão e as molduras próximas.
  const activeDoor = doors[selectedDoor];
  const intensity = activeDoor.openAmount * 0.85;
  if (intensity > 0.01) {
    pointLight(
      ...PASSAGES[activeDoor.type].glow.map(channel => channel * intensity),
      activeDoor.position.x + sin(activeDoor.yaw) * 105,
      CONFIG.floorY - 85,
      activeDoor.position.z + cos(activeDoor.yaw) * 105
    );
  }

  drawEnvironment();
  for (const door of doors) door.drawLightSpill();

  // Partículas.
  for (const particle of particles) {
    particle.update();
    particle.draw();
  }

  // Portas.
  for (const door of doors) {
    door.draw();
  }

  // Marcador tridimensional da porta selecionada.
  drawSelectionMarker();
}


// ==================================================
// AMBIENTE
// ==================================================

function drawEnvironment() {
  push();

  // Plano inferior.
  translate(0, CONFIG.floorY, 0);
  rotateX(HALF_PI);

  noStroke();
  ambientMaterial(...PALETTE.floor);

  plane(2200, 2200);

  // Grade arquitetônica discreta.
  stroke(65, 63, 58, 65);
  strokeWeight(0.65);

  const gridSize = 100;
  const extent = 1000;

  for (
    let i = -extent;
    i <= extent;
    i += gridSize
  ) {
    line(i, -extent, 0.7, i, extent, 0.7);
    line(-extent, i, 0.7, extent, i, 0.7);
  }

  pop();

  // Eixos verticais distantes.
  push();

  stroke(90, 85, 76, 35);
  strokeWeight(1);

  for (let i = 0; i < 24; i++) {
    const angle = TWO_PI * i / 24;
    const radius = 750;

    const x = cos(angle) * radius;
    const z = sin(angle) * radius;

    line(x, -500, z, x, 220, z);
  }

  pop();

  // Pontos luminosos no espaço.
  push();

  noStroke();

  for (let i = 0; i < 35; i++) {
    const x = sin(i * 17.3) * 850;
    const y = cos(i * 8.7) * 400 - 100;
    const z = sin(i * 4.2) * 850;

    push();

    translate(x, y, z);

    ambientMaterial(115, 104, 85);
    sphere(1.8, 5, 4);

    pop();
  }

  pop();
}


// ==================================================
// CLASSE DO OBJETO PORTA
// ==================================================

class Door {
  constructor(id, position, yaw, type) {
    this.id = id;
    this.position = position.copy();
    this.yaw = yaw;
    this.type = type;

    this.w = random(105, 145);
    this.h = random(225, 285);
    this.depth = random(13, 23);

    this.openAmount = 0;
    this.targetOpen = 0;
    this.manualUntil = 0;

    this.openSpeed = random(0.018, 0.035);

    this.autonomousOffset = random(TWO_PI);
    this.autonomousTimer = random(0, 10);

    this.hover = 0;
    this.material = this.chooseMaterial();

    this.detailSeed = random(1000);
    this.rotationOffset = 0;
    this.verticalOffset = random(-8, 8);
  }

  chooseMaterial() {
    const materials = [
      PALETTE.ivory,
      PALETTE.concrete,
      PALETTE.darkWood,
      PALETTE.brass,
      PALETTE.rust,
      PALETTE.blue
    ];

    return random(materials);
  }

  update(dt) {
    // Movimento vertical sutil.
    this.hover =
    sin(elapsed * 0.65 + this.autonomousOffset) * 3;

    const heldForInspection = inspecting && this.id === selectedDoor;
    if (autonomous && !heldForInspection && elapsed >= this.manualUntil) {
      this.autonomousTimer += dt;

      // Comportamentos particulares de cada porta.
      if (this.type === "silent") {
        this.targetOpen = 0;
      }

      if (this.type === "light") {
        this.targetOpen =
        0.12 + sin(elapsed * 0.5 + this.id) * 0.12;
      }

      if (this.type === "return") {
        this.targetOpen =
        0.35 + sin(elapsed * 0.25) * 0.25;
      }

      if (
        this.type === "endless" &&
        this.autonomousTimer > 8
      ) {
        this.targetOpen =
        this.targetOpen > 0.5 ? 0 : 1;

        this.autonomousTimer = 0;
      }
    }

    this.openAmount = lerp(
      this.openAmount,
      this.targetOpen,
      1 - pow(1 - this.openSpeed, dt * 60)
    );

    this.rotationOffset =
    sin(elapsed * 0.3 + this.id) * 0.012;
  }

  drawLightSpill() {
    if (this.openAmount < 0.04 || this.type === "silent") return;

    const [red, green, blue] = PASSAGES[this.type].glow;
    const spread = this.w * (0.24 + this.openAmount * 0.48);
    const reach = 65 + 185 * this.openAmount;

    push();
    translate(this.position.x, CONFIG.floorY - 1.2, this.position.z);
    rotateY(this.yaw);
    noStroke();

    // Faixas translúcidas convertem a abertura em um feixe sobre o piso.
    const strips = 16;
    for (let i = 0; i < strips; i++) {
      const near = i / strips;
      const far = (i + 1) / strips;
      const left = lerp(this.w * 0.38, spread, near);
      const right = lerp(this.w * 0.38, spread, far);
      fill(red, green, blue, 105 * this.openAmount * pow(1 - near, 1.7));

      beginShape();
      vertex(-left, 0, near * reach);
      vertex(-right, 0, far * reach);
      vertex(right, 0, far * reach);
      vertex(left, 0, near * reach);
      endShape(CLOSE);
    }

    pop();
  }

  draw() {
    push();

    translate(
      this.position.x,
      this.position.y + this.hover + this.verticalOffset,
      this.position.z
    );

    rotateY(this.yaw + this.rotationOffset);

    if (this.id === selectedDoor) {
      this.drawSelectionGlow();
    }

    this.drawPortalInterior();
    this.drawFrame();
    this.drawDoorLeaf();
    this.drawHandle();
    this.drawThreshold();
    this.drawDetails();

    pop();
  }

  // ----------------------------------------------
  // INTERIOR DA PASSAGEM
  // ----------------------------------------------

  drawPortalInterior() {
    push();

    translate(0, 0, -this.depth * 0.35);

    switch (this.type) {
      case "light":
        this.drawLightInterior();
        break;

      case "recursive":
        this.drawRecursiveInterior();
        break;

      case "return":
        this.drawReturnInterior();
        break;

      case "mirror":
        this.drawMirrorInterior();
        break;

      case "endless":
        this.drawEndlessInterior();
        break;

      case "silent":
        this.drawSilentInterior();
        break;

      case "orphan":
        this.drawOrphanInterior();
        break;

      case "eclipse":
        this.drawEclipseInterior();
        break;

      case "narrow":
        this.drawNarrowInterior();
        break;
    }

    pop();
  }

  // Um fundo opaco separa cada cenário da sala principal.
  drawPortalBackdrop(rgb) {
    push();
    noStroke();
    emissiveMaterial(...rgb);
    plane(this.w * 0.98, this.h * 0.95);
    pop();
  }

  // Um sol baixo ilumina uma paisagem de dunas.
  drawLightInterior() {
    this.drawPortalBackdrop([89, 28, 25]);

    noStroke();
    const sunHeight = -this.h * (0.14 + sin(elapsed * 0.28) * 0.04);
    for (let ring = 4; ring >= 0; ring--) {
      push();
      translate(0, sunHeight, 1 + (4 - ring) * 0.2);
      const diameter = this.w * (0.56 + ring * 0.09);
      fill(255, 184 + ring * 7, 94, ring === 0 ? 255 : 55);
      ellipse(0, 0, diameter, diameter);
      pop();
    }

    for (let dune = 0; dune < 3; dune++) {
      fill(102 - dune * 27, 42 - dune * 9, 40 - dune * 8);
      beginShape();
      for (let sample = 0; sample <= 16; sample++) {
        const fraction = sample / 16;
        const duneY = 0.13 + dune * 0.09 +
          sin(fraction * TWO_PI + dune * 1.8 + elapsed * 0.22) * 0.075;
        vertex(this.w * (fraction - 0.5) * 0.96, this.h * duneY, 3 + dune);
      }
      vertex(this.w * 0.48, this.h * 0.47, 3 + dune);
      vertex(-this.w * 0.48, this.h * 0.47, 3 + dune);
      endShape(CLOSE);
    }
  }

  // Uma porta contém duas versões menores de si mesma.
  drawRecursiveInterior() {
    this.drawPortalBackdrop([16, 43, 30]);
    push();
    translate(0, 0, 1);
    this.drawRecursiveFrames(this.h * 0.88, 0);
    pop();
  }

  drawRecursiveFrames(frameHeight, generation) {
    const frameWidth = frameHeight * this.w / this.h * 0.82;

    noFill();
    stroke(175, 249, 160, 220 - generation * 44);
    strokeWeight(2.3 - generation * 0.45);
    rectMode(CENTER);
    rect(0, 0, frameWidth, frameHeight);

    if (generation === 3) return;

    for (const side of [-1, 1]) {
      push();
      const sway = sin(elapsed * 0.85 + generation) * 0.035;
      translate(frameWidth * side * (0.25 + sway), frameHeight * 0.12, 0.6);
      this.drawRecursiveFrames(frameHeight * 0.45, generation + 1);
      pop();
    }
  }

  // Faixas de água curvam-se ao redor de uma corrente ascendente.
  drawReturnInterior() {
    this.drawPortalBackdrop([8, 36, 53]);

    noFill();
    for (let currentIndex = 0; currentIndex < 18; currentIndex++) {
      const phase = (currentIndex / 18 + elapsed * 0.16) % 1;
      const streamY = this.h * (0.44 - phase * 0.88);
      stroke(83, 225, 208, sin(phase * PI) * 200);
      strokeWeight(1.1 + currentIndex % 3);
      beginShape();
      for (let sample = 0; sample <= 20; sample++) {
        const fraction = sample / 20;
        const bend = sin(fraction * TWO_PI + phase * 8 - elapsed * 2);
        const edgeFade = sin(fraction * PI);
        vertex(this.w * (fraction - 0.5) * 0.91,
          streamY + bend * edgeFade * this.h * 0.035, 2);
      }
      endShape();
    }
  }

  // Facetas triangulares mudam de cor em lados simétricos.
  drawMirrorInterior() {
    this.drawPortalBackdrop([11, 17, 39]);

    noStroke();
    const halfPanel = this.w * 0.45;
    const rowHeight = this.h * 0.112;
    for (const side of [-1, 1]) {
      for (let row = 0; row < 8; row++) {
        const rowTop = -rowHeight * 4 + row * rowHeight;
        const seam = halfPanel * (0.45 + sin(elapsed * 0.72 + row * 1.8) * 0.28);
        const flash = (1 + cos(elapsed * 1.3 + row * 2.3)) / 2;
        fill(46 + flash * 113, 96 + flash * 133, 169 + flash * 83);
        beginShape();
        vertex(0, rowTop, 2);
        vertex(side * halfPanel, rowTop, 2);
        vertex(side * seam, rowTop + rowHeight, 2);
        endShape(CLOSE);

        fill(24 + flash * 51, 48 + flash * 74, 93 + flash * 89);
        beginShape();
        vertex(0, rowTop, 2);
        vertex(side * seam, rowTop + rowHeight, 2);
        vertex(0, rowTop + rowHeight, 2);
        endShape(CLOSE);
      }
    }
  }

  // Trilhos e pórticos avançam continuamente a partir do ponto de fuga.
  drawEndlessInterior() {
    this.drawPortalBackdrop([27, 12, 49]);

    const vanishingY = -this.h * 0.06;
    for (const side of [-1, 1]) {
      stroke(112, 75, 187, 145);
      strokeWeight(1.5);
      line(0, vanishingY, 1, side * this.w * 0.46, this.h * 0.45, 1);
      line(0, vanishingY, 1, side * this.w * 0.46, -this.h * 0.45, 1);
    }

    noFill();
    strokeWeight(2.1);
    rectMode(CENTER);
    for (let gate = 0; gate < 11; gate++) {
      const advance = (gate / 11 + elapsed * 0.26) % 1;
      const gateScale = pow(advance, 2.4);
      const gateY = lerp(vanishingY, 0, gateScale);
      stroke(195, 144, 255, sin(advance * PI) * 245);
      push();
      translate(0, gateY, 1 + gateScale * 3);
      rect(0, 0, this.w * 0.92 * gateScale, this.h * 0.9 * gateScale);
      pop();
    }
  }

  // Uma lua imóvel paira sobre um horizonte quase vazio.
  drawSilentInterior() {
    this.drawPortalBackdrop([9, 16, 26]);

    push();
    translate(0, -this.h * 0.16, 1);
    noStroke();
    fill(188, 208, 229);
    ellipse(0, 0, this.w * 0.30, this.w * 0.30);

    translate(0, this.h * 0.40, 0.4);
    stroke(108, 143, 178, 145);
    strokeWeight(1);
    line(-this.w * 0.42, 0, this.w * 0.42, 0);
    pop();
  }

  // Fragmentos de arquitetura flutuam num céu ferrugem.
  drawOrphanInterior() {
    this.drawPortalBackdrop([56, 23, 28]);

    noStroke();
    for (let fragment = 0; fragment < 12; fragment++) {
      const phase = elapsed * (0.58 + fragment * 0.023) + fragment * 1.9;
      const driftX = sin(phase) * this.w * 0.31;
      const driftY = cos(phase * 0.72 + fragment * 1.3) * this.h * 0.35;
      const terra = 105 + fragment * 11;

      push();
      translate(driftX, driftY, 1 + fragment * 0.62);
      rotateZ(phase * 0.83);
      fill(terra, 60 + fragment * 5, 44 + fragment * 3);
      rectMode(CENTER);
      rect(0, 0, 7 + fragment, 12 + fragment * 2);
      pop();
    }
  }

  // Duas paredes escuras deixam passar apenas uma lâmina de luz.
  drawNarrowInterior() {
    this.drawPortalBackdrop([26, 8, 17]);

    const slit = this.w * (0.07 + 0.037 * (1 + sin(elapsed * 1.45)));
    noStroke();
    rectMode(CENTER);
    for (let band = 0; band < 7; band++) {
      push();
      translate(0, 0, 1 + band * 0.4);
      fill(255, 38 + band * 27, 86 + band * 12, 52 + band * 24);
      rect(0, 0, slit * (2.8 - band * 0.33), this.h * (0.89 - band * 0.025));
      pop();
    }

    stroke(146, 49, 80, 185);
    strokeWeight(1.3);
    for (const side of [-1, 1]) {
      for (let rib = 0; rib < 11; rib++) {
        const ribY = this.h * (rib / 10 - 0.5) * 0.87;
        line(side * this.w * 0.46, ribY, 3,
          side * slit * 1.1, ribY * 0.74, 3);
      }
    }
  }

  // Na porta central, um eclipse oculta o centro do disco luminoso.
  drawEclipseInterior() {
    this.drawPortalBackdrop([18, 8, 16]);

    const rimDiameter = this.w * 0.64;
    const brightY = -this.h * 0.055;
    noStroke();
    for (let shell = 5; shell >= 0; shell--) {
      push();
      translate(0, brightY, 1 + (5 - shell) * 0.2);
      fill(255, 103 + shell * 14, 56, shell === 0 ? 255 : 45);
      const shellDiameter = rimDiameter * (1 + shell * 0.09);
      ellipse(0, 0, shellDiameter, shellDiameter);
      pop();
    }

    push();
    translate(sin(elapsed * 0.62) * rimDiameter * 0.14, brightY, 3);
    fill(13, 7, 15);
    ellipse(0, 0, rimDiameter * 0.91, rimDiameter * 0.91);
    pop();

    noFill();
    stroke(255, 157, 100, 115);
    strokeWeight(1.3);
    beginShape();
    for (let sample = 0; sample <= 40; sample++) {
      const orbitAngle = TWO_PI * sample / 40;
      vertex(cos(orbitAngle) * this.w * 0.42,
        brightY + sin(orbitAngle) * this.h * 0.26, 4);
    }
    endShape(CLOSE);

    noStroke();
    fill(255, 206, 143);
    for (let ember = 0; ember < 3; ember++) {
      const driftAngle = elapsed * 0.55 + ember * 0.7;
      push();
      translate(cos(driftAngle) * this.w * 0.42,
        brightY + sin(driftAngle) * this.h * 0.26, 4.5);
      ellipse(0, 0, 5 - ember, 5 - ember);
      pop();
    }
  }

  // ----------------------------------------------
  // BATENTE
  // ----------------------------------------------

  drawFrame() {
    const w = this.w;
    const h = this.h;
    const d = this.depth;

    push();

    // Laterais.
    this.materialBox(
      -w / 2 - 8,
      0,
      0,
      16,
      h,
      d
    );

    this.materialBox(
      w / 2 + 8,
      0,
      0,
      16,
      h,
      d
    );

    // Travessa superior.
    this.materialBox(
      0,
      -h / 2 - 8,
      0,
      w + 32,
      16,
      d
    );

    // Travessa inferior.
    this.materialBox(
      0,
      h / 2 + 5,
      0,
      w + 32,
      10,
      d
    );

    // Relevos.
    this.materialBox(
      -w / 2 + 2,
      0,
      d / 2 + 1,
      3,
      h - 15,
      3
    );

    this.materialBox(
      w / 2 - 2,
      0,
      d / 2 + 1,
      3,
      h - 15,
      3
    );

    pop();
  }

  // ----------------------------------------------
  // FOLHA DA PORTA
  // ----------------------------------------------

  drawDoorLeaf() {
    push();

    const hingeAngle =
    -this.openAmount * HALF_PI * 0.95;

    // Rotação ao redor da dobradiça esquerda.
    translate(
      -this.w / 2,
      0,
      this.depth * 0.55
    );

    rotateY(hingeAngle);
    translate(this.w / 2, 0, 0);

    // Corpo principal.
    this.materialBox(
      0,
      0,
      0,
      this.w,
      this.h - 12,
      8
    );

    // Painéis decorativos.
    const panelColor =
    this.material.map(v => v * 0.78);

    push();

    translate(0, 0, 4.5);

    ambientMaterial(...panelColor);
    noStroke();

    box(
      this.w * 0.68,
      this.h * 0.31,
      2
    );

    translate(0, this.h * 0.29, 0);

    box(
      this.w * 0.68,
      this.h * 0.27,
      2
    );

    pop();

    // Frisos.
    push();

    translate(0, 0, 5.5);

    noFill();
    stroke(35, 32, 28, 170);
    strokeWeight(1.2);

    rectMode(CENTER);

    rect(
      0,
      -this.h * 0.18,
      this.w * 0.68,
      this.h * 0.31
    );

    rect(
      0,
      this.h * 0.18,
      this.w * 0.68,
      this.h * 0.27
    );

    pop();

    // Dobradiças metálicas.
    for (let y of [
      -this.h * 0.34,
      this.h * 0.34
    ]) {
      push();

      translate(
        -this.w / 2 + 4,
        y,
        6
      );

      ambientMaterial(...PALETTE.brass);
      box(8, 16, 5);

      pop();
    }

    pop();
  }

  // ----------------------------------------------
  // MAÇANETA
  // ----------------------------------------------

  drawHandle() {
    push();

    const angle =
    -this.openAmount * HALF_PI * 0.95;

    translate(
      -this.w / 2,
      0,
      this.depth * 0.55
    );

    rotateY(angle);

    translate(
      this.w * 0.34,
      0,
      8
    );

    ambientMaterial(...PALETTE.brass);
    noStroke();

    // Base.
    cylinder(5, 4, 12, 8);

    // Haste.
    translate(0, 0, 6);
    cylinder(2.5, 12, 8, 6);

    // Puxador.
    translate(0, 0, 9);
    sphere(6, 10, 8);

    pop();
  }

  // ----------------------------------------------
  // DETALHES
  // ----------------------------------------------

  drawThreshold() {
    push();

    translate(
      0,
      this.h / 2 + 12,
      0
    );

    ambientMaterial(75, 70, 61);
    noStroke();

    box(
      this.w + 42,
      7,
      this.depth + 15
    );

    pop();
  }

  drawDetails() {
    push();

    // Placa de identificação sem texto.
    translate(
      0,
      -this.h / 2 - 25,
      this.depth * 0.6
    );

    ambientMaterial(70, 67, 58);
    noStroke();

    box(35, 12, 2);

    // Pequenos pontos metálicos.
    translate(-12, 0, 2);

    ambientMaterial(...PALETTE.brass);
    sphere(1.5, 6, 5);

    translate(24, 0, 0);
    sphere(1.5, 6, 5);

    pop();

    // Pequeno detalhe circular na porta selecionada.
    if (this.id === selectedDoor) {
      push();

      translate(
        0,
        this.h / 2 + 35,
        0
      );

      noFill();
      stroke(190, 159, 115, 120);
      strokeWeight(1.2);

      ellipse(0, 0, 24, 24);

      pop();
    }
  }

  // ----------------------------------------------
  // DESTAQUE DE SELEÇÃO
  // ----------------------------------------------

  drawSelectionGlow() {
    push();

    noFill();

    stroke(
      180,
      153,
      112,
      75 + sin(elapsed * 2) * 35
    );

    strokeWeight(2);

    rectMode(CENTER);

    translate(
      0,
      0,
      this.depth * 0.7
    );

    rect(
      0,
      0,
      this.w + 38,
      this.h + 38
    );

    pop();
  }

  // ----------------------------------------------
  // GEOMETRIA AUXILIAR
  // ----------------------------------------------

  materialBox(x, y, z, w, h, d) {
    push();

    translate(x, y, z);

    noStroke();
    ambientMaterial(...this.material);

    box(w, h, d);

    pop();
  }

  // Alternar abertura.
  holdOpen() {
    this.targetOpen = 1;
    this.manualUntil = elapsed + 12;
  }

  toggle() {
    this.targetOpen = this.targetOpen > 0.5 ? 0 : 1;
    this.manualUntil = elapsed + 12;
  }
}


// ==================================================
// PARTÍCULAS
// ==================================================

class DustParticle {
  constructor() {
    this.position = createVector(
      random(-650, 650),
      random(-400, 300),
      random(-650, 650)
    );

    this.velocity = createVector(
      random(-0.25, 0.25),
      random(-0.3, 0.1),
      random(-0.25, 0.25)
    );

    this.size = random(1, 3);
    this.alpha = random(35, 110);
    this.phase = random(TWO_PI);
  }

  update() {
    // Campo de movimento baseado em noise.
    const n = noise(
      this.position.x * 0.002,
      this.position.y * 0.002,
      elapsed * 0.12 + this.phase
    );

    this.velocity.x += (n - 0.5) * 0.008;
    this.velocity.z += (0.5 - n) * 0.008;

    this.position.add(this.velocity);

    this.velocity.mult(0.995);

    // Reposicionamento das partículas.
    if (this.position.y < -450) {
      this.position.y = 280;
    }

    if (this.position.y > 300) {
      this.position.y = -400;
    }

    if (abs(this.position.x) > 700) {
      this.position.x *= -0.9;
    }

    if (abs(this.position.z) > 700) {
      this.position.z *= -0.9;
    }
  }

  draw() {
    push();

    translate(
      this.position.x,
      this.position.y,
      this.position.z
    );

    noStroke();

    fill(155, 142, 119, this.alpha);

    sphere(
      this.size,
      5,
      4
    );

    pop();
  }
}


// ==================================================
// MARCADOR TRIDIMENSIONAL
// ==================================================

function drawSelectionMarker() {
  const door = doors[selectedDoor];

  if (!door) return;

  push();

  translate(
    door.position.x,
    CONFIG.floorY - 2.1,
    door.position.z
  );

  rotateX(HALF_PI);

  noFill();
  stroke(176, 143, 100, 120);
  strokeWeight(1.5);

  const pulse =
  1 + sin(elapsed * 2) * 0.08;

  ellipse(
    0,
    0,
    100 * pulse,
    100 * pulse
  );

  pop();
}


// ==================================================
// INTERAÇÃO
// ==================================================

function mousePressed(event) {
  if (
    event?.button === 0 &&
    mouseX >= 0 && mouseX <= width &&
    mouseY >= 0 && mouseY <= height
  ) {
    pointerStart = { x: mouseX, y: mouseY, dragged: false };
  }
}

function mouseDragged() {
  if (pointerStart && dist(mouseX, mouseY, pointerStart.x, pointerStart.y) > 6) {
    pointerStart.dragged = true;
  }
}

function mouseReleased(event) {
  if (event?.button !== 0 || !pointerStart) return;

  if (
    !pointerStart.dragged &&
    dist(mouseX, mouseY, pointerStart.x, pointerStart.y) <= 6 &&
    mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height
  ) {
    doors[selectedDoor].toggle();
  }
  pointerStart = null;
}

function keyPressed(event) {
  if (event?.repeat) return false;

  if (/^[1-9]$/.test(key)) {
    selectPassage(Number(key) - 1);
    return false;
  }

  switch (key.toLowerCase()) {
    case "arrowleft":
      selectPassage(selectedDoor - 1);
      return false;
    case "arrowright":
      selectPassage(selectedDoor + 1);
      return false;
    case " ":
      doors[selectedDoor].toggle();
      return false;
    case "f":
      showPassage();
      return false;
    case "escape":
      if (inspecting) showPassage();
      return false;
    case "a":
      autonomous = !autonomous;
      return false;
    case "r":
      installationSeed++;
      inspecting = false;
      returning = false;
      elapsed = 0;
      createInstallation();
      resetRoomCamera();
      doors[selectedDoor].holdOpen();
      return false;
  }
}

function windowResized() {
  resizeCanvas(
    min(windowWidth, CONFIG.canvasWidth),
    min(windowHeight, CONFIG.canvasHeight)
  );
  roomCamera.perspective(cameraFov, width / height, 5, 3500);
  if (!inspecting && !returning) resetRoomCamera();
}
