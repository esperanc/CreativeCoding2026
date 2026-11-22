// =================================================================
// PROJETO FINAL - ENTREGA 2 (SEMANA 2)
// Título: Sintetizador Vetorial Modular & Câmara de Interferência 3D
// Coleção: projeto final/[Seu Nome no Classroom]/2
// Tags: AI, Gemini, WebGL, Interativo, ArteGerativa, SinteseVetorial, PatchCables
// =================================================================

let cam;
let modulos = [];
let cabos = [];
let portaOrigemSelecionada = null; // { modIdx, jackIdx }
let alvosInterativos = [];
let alvoSobMouse = null;

let faseGlobal = 0;
let congelado = false;
let modoDistorcao = 0; // 0: FM Puro, 1: Wavefolder, 2: Ring Modulator, 3: Quantizador
let presetAtual = 0;

// Transformações globais do rack (compartilhadas entre renderização e projeção 3D->2D)
let escalaAtual = 1;
let rotRackX = 0.16;
let rotRackY = 0;

// Controle preciso de clique vs. arraste orbital
let pressX = 0;
let pressY = 0;
let cliqueValido = false;

// Coordenadas locais das portas de entrada inferiores (8 destinos de modulação)
const PORTAS_DESTINO = [
  { x: -210, param: "FM_DEPTH",     cor: [0, 245, 212] },
  { x: -150, param: "WAVEFOLD",     cor: [247, 37, 133] },
  { x: -90,  param: "RING_MOD",     cor: [255, 183, 3] },
  { x: -30,  param: "Z_WARP",       cor: [131, 56, 236] },
  { x: 30,   param: "PHASE_SYNC",   cor: [0, 245, 212] },
  { x: 90,   param: "HARMONIC_MUL", cor: [247, 37, 133] },
  { x: 150,  param: "RADIAL_PULSE", cor: [255, 183, 3] },
  { x: 210,  param: "CHAMBER_SPIN", cor: [131, 56, 236] }
];

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  colorMode(RGB, 255);
  noStroke();

  cam = createCamera();
  setCamera(cam);

  carregarPreset(0);
}

// Helper compatível com p5.js v2.0.0 WebGL (define diffuse fill + ambient + specular + emissive)
function aplicarMaterial(r, g, b, emissivo = 0, especular = 90) {
  fill(r, g, b);
  ambientMaterial(r, g, b);
  if (especular > 0) {
    specularMaterial(especular, especular, especular);
  }
  if (emissivo > 0) {
    emissiveMaterial(r * emissivo, g * emissivo, b * emissivo);
  } else {
    emissiveMaterial(0, 0, 0);
  }
}

// -----------------------------------------------------------------
// PRESETS HARMÔNICOS & PATCHING MODULAR
// -----------------------------------------------------------------

function carregarPreset(indice) {
  presetAtual = indice % 4;
  portaOrigemSelecionada = null;

  if (presetAtual === 0) {
    // Preset 0: Harmonia Áurea (Lissajous FM Equilibrado)
    modoDistorcao = 0;
    modulos = [
      { freq: 3, amp: 0.88, fase: 0.0,        cor: [0, 245, 212],   rotKnob: -0.6 },
      { freq: 4, amp: 0.85, fase: HALF_PI,    cor: [247, 37, 133],  rotKnob: -0.2 },
      { freq: 5, amp: 0.80, fase: QUARTER_PI, cor: [255, 183, 3],   rotKnob: 0.2 },
      { freq: 2, amp: 0.35, fase: 0.4,        cor: [131, 56, 236],  rotKnob: -0.9 }
    ];
    cabos = [
      { modIdx: 3, jackIdx: 0, destIdx: 0 }, // MOD_FM -> FM_DEPTH
      { modIdx: 0, jackIdx: 1, destIdx: 3 }, // OSC_X  -> Z_WARP
      { modIdx: 2, jackIdx: 0, destIdx: 6 }  // OSC_Z  -> RADIAL_PULSE
    ];
  } else if (presetAtual === 1) {
    // Preset 1: Cristal Wavefolder (Dobramentos Geométricos Simétricos)
    modoDistorcao = 1;
    modulos = [
      { freq: 2, amp: 0.92, fase: 0.2,        cor: [0, 245, 212],   rotKnob: -1.0 },
      { freq: 3, amp: 0.90, fase: 1.1,        cor: [247, 37, 133],  rotKnob: -0.6 },
      { freq: 6, amp: 0.75, fase: 0.5,        cor: [255, 183, 3],   rotKnob: 0.6 },
      { freq: 4, amp: 0.55, fase: 0.0,        cor: [131, 56, 236],  rotKnob: -0.2 }
    ];
    cabos = [
      { modIdx: 3, jackIdx: 0, destIdx: 1 }, // MOD_FM -> WAVEFOLD
      { modIdx: 1, jackIdx: 0, destIdx: 0 }, // OSC_Y  -> FM_DEPTH
      { modIdx: 2, jackIdx: 1, destIdx: 5 }, // OSC_Z  -> HARMONIC_MUL
      { modIdx: 0, jackIdx: 0, destIdx: 7 }  // OSC_X  -> CHAMBER_SPIN
    ];
  } else if (presetAtual === 2) {
    // Preset 2: Modulação em Anel (Tranças de Bandas Laterais)
    modoDistorcao = 2;
    modulos = [
      { freq: 5, amp: 0.85, fase: 0.0,        cor: [0, 245, 212],   rotKnob: 0.2 },
      { freq: 7, amp: 0.85, fase: HALF_PI,    cor: [247, 37, 133],  rotKnob: 1.0 },
      { freq: 2, amp: 0.90, fase: 0.8,        cor: [255, 183, 3],   rotKnob: -1.0 },
      { freq: 3, amp: 0.48, fase: 1.4,        cor: [131, 56, 236],  rotKnob: -0.6 }
    ];
    cabos = [
      { modIdx: 3, jackIdx: 1, destIdx: 2 }, // MOD_FM -> RING_MOD
      { modIdx: 0, jackIdx: 0, destIdx: 4 }, // OSC_X  -> PHASE_SYNC
      { modIdx: 1, jackIdx: 1, destIdx: 3 }  // OSC_Y  -> Z_WARP
    ];
  } else {
    // Preset 3: Arquitetura Quantizada (Degraus Vetoriais)
    modoDistorcao = 3;
    modulos = [
      { freq: 4, amp: 0.90, fase: 0.0,        cor: [0, 245, 212],   rotKnob: -0.2 },
      { freq: 6, amp: 0.86, fase: QUARTER_PI, cor: [247, 37, 133],  rotKnob: 0.6 },
      { freq: 3, amp: 0.85, fase: HALF_PI,    cor: [255, 183, 3],   rotKnob: -0.6 },
      { freq: 5, amp: 0.45, fase: 0.3,        cor: [131, 56, 236],  rotKnob: 0.2 }
    ];
    cabos = [
      { modIdx: 3, jackIdx: 0, destIdx: 1 }, // MOD_FM -> WAVEFOLD
      { modIdx: 2, jackIdx: 0, destIdx: 2 }, // OSC_Z  -> RING_MOD
      { modIdx: 0, jackIdx: 1, destIdx: 6 }, // OSC_X  -> RADIAL_PULSE
      { modIdx: 1, jackIdx: 0, destIdx: 0 }  // OSC_Y  -> FM_DEPTH
    ];
  }
}

function inicializarPatchAleatorio() {
  portaOrigemSelecionada = null;
  modoDistorcao = floor(random(4));
  let cores = [
    [0, 245, 212],
    [247, 37, 133],
    [255, 183, 3],
    [131, 56, 236]
  ];

  modulos = [];
  for (let i = 0; i < 4; i++) {
    let f = floor(random(1, 9));
    modulos.push({
      freq: f,
      amp: random(0.68, 0.96),
      fase: random(TWO_PI),
      cor: cores[i],
      rotKnob: map(f, 1, 8, -PI * 0.75, PI * 0.75)
    });
  }

  cabos = [];
  let destinosDisponiveis = [0, 1, 2, 3, 4, 5, 6, 7];
  let qtdCabos = floor(random(3, 6));
  for (let c = 0; c < qtdCabos; c++) {
    let idxSort = floor(random(destinosDisponiveis.length));
    let dest = destinosDisponiveis.splice(idxSort, 1)[0];
    cabos.push({
      modIdx: floor(random(4)),
      jackIdx: floor(random(2)),
      destIdx: dest
    });
  }
}

function obterIntensidadeDestino(destIdx) {
  let soma = 0;
  for (let c of cabos) {
    if (c.destIdx === destIdx) {
      let m = modulos[c.modIdx];
      let mult = c.jackIdx === 0 ? 1.0 : 0.55;
      soma += m.amp * mult;
    }
  }
  return constrain(soma, 0, 1.8);
}

// -----------------------------------------------------------------
// PROJEÇÃO 3D -> 2D COMPATÍVEL COM ORBITCONTROL E CÂMERA P5.CAMERA
// -----------------------------------------------------------------

function projetarPontoRackParaTela(lx, ly, lz) {
  // 1. Escala do rack
  let x0 = lx * escalaAtual;
  let y0 = ly * escalaAtual;
  let z0 = lz * escalaAtual;

  // 2. Rotação X do rack
  let x1 = x0;
  let y1 = y0 * cos(rotRackX) - z0 * sin(rotRackX);
  let z1 = y0 * sin(rotRackX) + z0 * cos(rotRackX);

  // 3. Rotação Y do rack
  let x2 = x1 * cos(rotRackY) + z1 * sin(rotRackY);
  let y2 = y1;
  let z2 = -x1 * sin(rotRackY) + z1 * cos(rotRackY);

  // 4. Posição e orientação da câmera ativa (atualizada pelo orbitControl)
  let focal = (height * 0.5) / tan(PI / 6.0);
  let eyeX = (cam && typeof cam.eyeX === 'number') ? cam.eyeX : 0;
  let eyeY = (cam && typeof cam.eyeY === 'number') ? cam.eyeY : 0;
  let eyeZ = (cam && typeof cam.eyeZ === 'number') ? cam.eyeZ : focal;
  let ctrX = (cam && typeof cam.centerX === 'number') ? cam.centerX : 0;
  let ctrY = (cam && typeof cam.centerY === 'number') ? cam.centerY : 0;
  let ctrZ = (cam && typeof cam.centerZ === 'number') ? cam.centerZ : 0;
  let upX  = (cam && typeof cam.upX === 'number') ? cam.upX : 0;
  let upY  = (cam && typeof cam.upY === 'number') ? cam.upY : 1;
  let upZ  = (cam && typeof cam.upZ === 'number') ? cam.upZ : 0;

  // Eixo Z da câmera (center -> eye)
  let fx = eyeX - ctrX;
  let fy = eyeY - ctrY;
  let fz = eyeZ - ctrZ;
  let fLen = Math.hypot(fx, fy, fz) || 1;
  fx /= fLen; fy /= fLen; fz /= fLen;

  // Eixo X da câmera (up x forward)
  let rx = upY * fz - upZ * fy;
  let ry = upZ * fx - upX * fz;
  let rz = upX * fy - upY * fx;
  let rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen; ry /= rLen; rz /= rLen;

  // Eixo Y da câmera (forward x right)
  let ux = fy * rz - fz * ry;
  let uy = fz * rx - fx * rz;
  let uz = fx * ry - fy * rx;

  // Coordenadas relativas ao olho da câmera
  let dx = x2 - eyeX;
  let dy = y2 - eyeY;
  let dz = z2 - eyeZ;

  let camX = dx * rx + dy * ry + dz * rz;
  let camY = dx * ux + dy * uy + dz * uz;
  let camZ = dx * fx + dy * fy + dz * fz;

  let distFrente = -camZ;
  if (distFrente <= 1) return { x: -9999, y: -9999 };

  return {
    x: width * 0.5 + (camX * focal) / distFrente,
    y: height * 0.5 + (camY * focal) / distFrente
  };
}

function atualizarAlvosInterativos() {
  alvosInterativos = [];

  // 1. Jacks de Saída Superiores (4 módulos x 2 jacks)
  let offsetsX = [-38, 38];
  for (let i = 0; i < 4; i++) {
    let modX = -210 + i * 140;
    for (let j = 0; j < 2; j++) {
      let pos = projetarPontoRackParaTela(modX + offsetsX[j], -155 + 64, 20 + 8);
      alvosInterativos.push({
        tipo: 'origem',
        modIdx: i,
        jackIdx: j,
        sx: pos.x,
        sy: pos.y,
        raio: max(22, 26 * escalaAtual)
      });
    }
  }

  // 2. Jacks de Destino Inferiores (8 portas)
  for (let d = 0; d < 8; d++) {
    let pos = projetarPontoRackParaTela(PORTAS_DESTINO[d].x, 225, 20 + 7);
    alvosInterativos.push({
      tipo: 'destino',
      destIdx: d,
      sx: pos.x,
      sy: pos.y,
      raio: max(22, 26 * escalaAtual)
    });
  }

  // 3. Knobs Rotativos dos 4 Módulos
  for (let i = 0; i < 4; i++) {
    let modX = -210 + i * 140;
    let pos = projetarPontoRackParaTela(modX, -155 - 10, 20 + 16);
    alvosInterativos.push({
      tipo: 'knob',
      modIdx: i,
      sx: pos.x,
      sy: pos.y,
      raio: max(28, 36 * escalaAtual)
    });
  }

  // 4. Botões de Motor de Síntese na base da câmara
  for (let m = 0; m < 4; m++) {
    let bx = -135 + m * 90;
    let pos = projetarPontoRackParaTela(bx, 52 + 108, 22 + 12);
    alvosInterativos.push({
      tipo: 'modo',
      modoIdx: m,
      sx: pos.x,
      sy: pos.y,
      raio: max(24, 32 * escalaAtual)
    });
  }

  // Detecta o alvo mais próximo sob o cursor
  alvoSobMouse = null;
  let menorDist = Infinity;
  for (let alvo of alvosInterativos) {
    let d = dist(mouseX, mouseY, alvo.sx, alvo.sy);
    if (d <= alvo.raio && d < menorDist) {
      menorDist = d;
      alvoSobMouse = alvo;
    }
  }

  if (alvoSobMouse !== null) {
    cursor(HAND);
  } else {
    cursor(ARROW);
  }
}

function estaSobMouse(tipo, a, b) {
  if (!alvoSobMouse || alvoSobMouse.tipo !== tipo) return false;
  if (tipo === 'origem') return alvoSobMouse.modIdx === a && alvoSobMouse.jackIdx === b;
  if (tipo === 'destino') return alvoSobMouse.destIdx === a;
  if (tipo === 'knob') return alvoSobMouse.modIdx === a;
  if (tipo === 'modo') return alvoSobMouse.modoIdx === a;
  return false;
}

// -----------------------------------------------------------------
// LOOP PRINCIPAL DE RENDERIZAÇÃO 3D
// -----------------------------------------------------------------

function draw() {
  background(9, 12, 18);

  // Controle de câmera orbital interativa
  orbitControl();

  // Iluminação cênica multicamada
  ambientLight(75, 85, 110);
  directionalLight(235, 240, 250, 0.55, 0.85, -0.75);

  let l1 = modulos[0].cor;
  let l2 = modulos[1].cor;
  let l3 = modulos[2].cor;
  pointLight(l1[0], l1[1], l1[2], -190, -130, 230);
  pointLight(l2[0], l2[1], l2[2], 190, 130, 230);
  pointLight(l3[0], l3[1], l3[2], 0, 10, 175);

  // Escala responsiva
  let menorDim = min(width, height);
  escalaAtual = menorDim / 760;
  scale(escalaAtual);

  if (!congelado) {
    faseGlobal += 0.018;
  }

  rotRackY = sin(frameCount * 0.004) * 0.08;

  // Atualiza projeções 2D dos controles interativos
  atualizarAlvosInterativos();

  push();
  rotateX(rotRackX);
  rotateY(rotRackY);

  // 1. CHASSIS DO RACK MODULAR
  desenharRackChassis();

  // 2. MÓDULOS DE CONTROLE SUPERIORES (4 UNIDADES)
  for (let i = 0; i < 4; i++) {
    let posX = -210 + i * 140;
    push();
    translate(posX, -155, 20);
    desenharModuloControle(modulos[i], i);
    pop();
  }

  // 3. CÂMARA CENTRAL DE INTERFERÊNCIA VETORIAL 3D + SELETORES DE MODO
  push();
  translate(0, 52, 22);
  desenharCamaraInterferencia();
  pop();

  // 4. BARRAMENTO INFERIOR DE ROTEAMENTO (PATCH MATRIX)
  push();
  translate(0, 225, 20);
  desenharBarramentoInferior();
  pop();

  // 5. SISTEMA DE CABOS FÍSICOS CATENÁRIOS 3D COM PULSOS DE SINAL
  desenharCabosCatenarios3D();

  pop();
}

// -----------------------------------------------------------------
// SUBSISTEMAS MODULARES 3D
// -----------------------------------------------------------------

function desenharRackChassis() {
  noStroke();
  aplicarMaterial(20, 25, 36, 0, 55);
  shininess(45);
  box(580, 500, 28);

  aplicarMaterial(46, 54, 70, 0, 110);
  shininess(90);

  // Trilhos laterais
  push();
  translate(-282, 0, 16);
  box(16, 500, 12);
  translate(564, 0, 0);
  box(16, 500, 12);
  pop();

  // Trilhos horizontais
  push();
  translate(0, -242, 16);
  box(580, 16, 12);
  translate(0, 174, 0);
  box(548, 8, 8);
  translate(0, 266, 0);
  box(548, 8, 8);
  translate(0, 44, 0);
  box(580, 16, 12);
  pop();

  // Parafusos sextavados nos cantos
  let cantos = [
    [-282, -242], [282, -242],
    [-282, 242], [282, 242]
  ];
  for (let c of cantos) {
    push();
    translate(c[0], c[1], 23);
    aplicarMaterial(190, 198, 212, 0, 140);
    shininess(120);
    rotateX(HALF_PI);
    cylinder(5, 3, 6);
    pop();
  }
}

function desenharModuloControle(mod, idx) {
  noStroke();
  aplicarMaterial(26, 32, 45, 0, 50);
  shininess(30);
  box(130, 156, 8);

  // Barra LED superior sincronizada com a frequência
  push();
  translate(0, -62, 5);
  let pulso = 0.25 + (sin(faseGlobal * mod.freq + mod.fase) + 1) * 0.375;
  aplicarMaterial(mod.cor[0], mod.cor[1], mod.cor[2], pulso, 20);
  box(96, 6, 3);
  pop();

  // Escala radial de pontos
  aplicarMaterial(145, 155, 178, 0.15, 40);
  for (let a = -PI * 0.75; a <= PI * 0.75; a += PI * 0.25) {
    push();
    translate(sin(a) * 38, -10 - cos(a) * 38, 5);
    sphere(1.8, 8, 8);
    pop();
  }

  // Potenciômetro Rotativo (Knob)
  let hoverKnob = estaSobMouse('knob', idx, 0);
  push();
  translate(0, -10, 12);
  rotateZ(mod.rotKnob);

  aplicarMaterial(hoverKnob ? 58 : 38, hoverKnob ? 66 : 44, hoverKnob ? 84 : 58, 0, 120);
  shininess(90);
  rotateX(HALF_PI);
  cylinder(26, 18);

  // Anel luminoso
  translate(0, 6, 0);
  aplicarMaterial(mod.cor[0], mod.cor[1], mod.cor[2], hoverKnob ? 0.95 : 0.65, 40);
  cylinder(hoverKnob ? 27.5 : 26.5, 3);

  // Ponteiro branco
  rotateX(-HALF_PI);
  translate(0, -14, 4);
  aplicarMaterial(255, 255, 255, 0.9, 20);
  box(3.5, 13, 2);
  pop();

  // Barras de LED do multiplicador de frequência (1 a 8)
  for (let b = 0; b < 8; b++) {
    push();
    translate(-42 + b * 12, 42, 5);
    if (b < mod.freq) {
      aplicarMaterial(mod.cor[0], mod.cor[1], mod.cor[2], 0.8, 20);
    } else {
      aplicarMaterial(14, 18, 26, 0, 10);
    }
    box(8, 12, 2);
    pop();
  }

  // Dois conectores Jack de saída por módulo (Sinal Direto e Sub-Harmônico)
  let offsetsX = [-38, 38];
  for (let j = 0; j < 2; j++) {
    let conectado = cabos.some(c => c.modIdx === idx && c.jackIdx === j);
    let selecionado = (
      portaOrigemSelecionada !== null &&
      portaOrigemSelecionada.modIdx === idx &&
      portaOrigemSelecionada.jackIdx === j
    );
    let hoverJack = estaSobMouse('origem', idx, j);
    desenharJack(offsetsX[j], 64, 6, mod.cor, conectado, selecionado, hoverJack);
  }
}

function desenharCamaraInterferencia() {
  noStroke();
  // Moldura da câmara central
  aplicarMaterial(18, 22, 32, 0, 65);
  shininess(50);
  box(540, 244, 16);

  // Fundo escuro antirreflexo
  push();
  translate(0, -6, 8.5);
  aplicarMaterial(6, 9, 14, 0, 0);
  plane(516, 206);
  pop();

  // Grade ortogonal sutil
  stroke(0, 245, 212, 35);
  strokeWeight(1);
  for (let gx = -240; gx <= 240; gx += 40) {
    line(gx, -104, 9.5, gx, 92, 9.5);
  }
  for (let gy = -96; gy <= 84; gy += 36) {
    line(-250, gy, 9.5, 250, gy, 9.5);
  }
  noStroke();

  // 4 Botões táteis iluminados na base da moldura da câmara (Motores de Síntese)
  let coresModos = [
    [0, 245, 212],   // 0: FM Puro
    [247, 37, 133],  // 1: Wavefolder
    [255, 183, 3],   // 2: Ring Modulator
    [131, 56, 236]   // 3: Quantizador
  ];
  for (let m = 0; m < 4; m++) {
    let bx = -135 + m * 90;
    let ativo = (modoDistorcao === m);
    let hoverBotao = estaSobMouse('modo', m, 0);
    push();
    translate(bx, 108, 10);
    aplicarMaterial(hoverBotao ? 52 : 32, hoverBotao ? 60 : 38, hoverBotao ? 78 : 50, 0, 60);
    box(64, 14, 5);

    translate(0, 0, 3);
    let cm = coresModos[m];
    if (ativo || hoverBotao) {
      let fator = ativo ? 0.92 : 0.6;
      aplicarMaterial(cm[0], cm[1], cm[2], fator, 20);
    } else {
      aplicarMaterial(cm[0] * 0.28, cm[1] * 0.28, cm[2] * 0.28, 0.15, 10);
    }
    box(54, 7, 2);
    pop();
  }

  // Parâmetros modulados dinamicamente pelos cabos conectados
  let profFM = 0.35 + obterIntensidadeDestino(0) * 0.95;
  let ganhoFold = 1.0 + obterIntensidadeDestino(1) * 2.4;
  let profRing = obterIntensidadeDestino(2);
  let warpZ = 1.0 + obterIntensidadeDestino(3) * 1.3;
  let syncFase = obterIntensidadeDestino(4) * PI;
  let multHarm = 1 + floor(obterIntensidadeDestino(5) * 2.2);
  let pulsoRad = 1.0 + sin(faseGlobal * 3) * 0.16 * obterIntensidadeDestino(6);
  let spinExtra = obterIntensidadeDestino(7) * 0.45;

  // NÚCLEO VETORIAL 3D
  push();
  translate(0, -6, 36);
  rotateY(faseGlobal * (0.32 + spinExtra));
  rotateX(sin(faseGlobal * 0.25) * 0.24);
  scale(pulsoRad);

  let mx = modulos[0];
  let my = modulos[1];
  let mz = modulos[2];
  let fm = modulos[3];

  let totalPontos = 280;

  // Trajetória Principal
  strokeWeight(2.5);
  noFill();
  beginShape();
  for (let i = 0; i <= totalPontos; i++) {
    let t = map(i, 0, totalPontos, 0, TWO_PI);
    let p = calcularPontoVetorial(
      t, mx, my, mz, fm,
      profFM, ganhoFold, profRing, warpZ, syncFase, multHarm, 1.0
    );

    let fator = (sin(t * 2 + faseGlobal) + 1) * 0.5;
    let r = lerp(mx.cor[0], my.cor[0], fator);
    let g = lerp(mx.cor[1], my.cor[1], fator);
    let b = lerp(mx.cor[2], my.cor[2], fator);

    stroke(r, g, b, 235);
    vertex(p.x, p.y, p.z);
  }
  endShape();

  // Segunda Camada Harmônica de Ressonância
  strokeWeight(1.2);
  beginShape();
  for (let i = 0; i <= totalPontos; i += 2) {
    let t = map(i, 0, totalPontos, 0, TWO_PI);
    let p2 = calcularPontoVetorial(
      t + 0.35, mx, my, mz, fm,
      profFM * 0.75, ganhoFold * 0.85, profRing * 0.8, warpZ * 0.8, syncFase, multHarm, 0.82
    );
    stroke(mz.cor[0], mz.cor[1], mz.cor[2], 150);
    vertex(p2.x, p2.y, p2.z);
  }
  endShape();
  noStroke();

  // Nós energizados percorrendo a escultura vetorial
  for (let n = 0; n < 4; n++) {
    let tNo = faseGlobal * 0.9 + n * HALF_PI;
    let pn = calcularPontoVetorial(
      tNo, mx, my, mz, fm,
      profFM, ganhoFold, profRing, warpZ, syncFase, multHarm, 1.0
    );

    push();
    translate(pn.x, pn.y, pn.z);
    let corNo = modulos[n].cor;
    aplicarMaterial(corNo[0], corNo[1], corNo[2], 1.0, 20);
    sphere(4.5, 12, 12);
    pop();
  }
  pop();
}

function calcularPontoVetorial(
  t, mx, my, mz, fm,
  profFM, ganhoFold, profRing, warpZ, syncFase, multHarm, escalaLocal
) {
  let modSinal = sin(fm.freq * multHarm * t + faseGlobal * 1.5 + fm.fase + syncFase) * fm.amp * profFM;

  let vx = sin(mx.freq * t + faseGlobal + mx.fase + modSinal);
  let vy = sin(my.freq * t + faseGlobal * 0.85 + my.fase + modSinal * 0.6);
  let vz = cos(mz.freq * t + faseGlobal * 1.1 + mz.fase - modSinal);

  if (modoDistorcao === 1) {
    vx = sin(vx * ganhoFold * 1.65);
    vy = sin(vy * ganhoFold * 1.65);
    vz = sin(vz * ganhoFold * 1.4);
  } else if (modoDistorcao === 2) {
    let ring = cos(fm.freq * 2 * t - faseGlobal * 1.3);
    let mix = constrain(0.45 + profRing * 0.55, 0.45, 1.0);
    vx = lerp(vx, vx * ring, mix);
    vy = lerp(vy, vy * ring, mix);
    vz = lerp(vz, vz * sin(fm.freq * t + faseGlobal), mix);
  } else if (modoDistorcao === 3) {
    let degraus = 5;
    vx = round(vx * degraus) / degraus;
    vy = round(vy * degraus) / degraus;
    vz = round(vz * (degraus - 1)) / (degraus - 1);
  }

  return {
    x: vx * 190 * mx.amp * escalaLocal,
    y: vy * 76 * my.amp * escalaLocal,
    z: vz * 40 * mz.amp * warpZ * escalaLocal
  };
}

function desenharBarramentoInferior() {
  noStroke();
  aplicarMaterial(22, 27, 38, 0, 60);
  box(540, 34, 8);

  for (let i = 0; i < 8; i++) {
    let port = PORTAS_DESTINO[i];
    let conectado = cabos.some(c => c.destIdx === i);
    let hoverDest = estaSobMouse('destino', i, 0);
    desenharJack(port.x, 0, 5, port.cor, conectado, false, hoverDest);
  }
}

function desenharJack(x, y, z, corAnel, conectado, selecionado, hover) {
  noStroke();
  push();
  translate(x, y, z);
  rotateX(HALF_PI);

  // Porca sextavada
  aplicarMaterial(hover ? 235 : 175, hover ? 240 : 182, hover ? 255 : 194, 0, 140);
  shininess(100);
  cylinder(7.5, 3, 6);

  // Anel isolante colorido
  translate(0, 1.5, 0);
  let brilhoAnel = selecionado ? 0.95 : (hover ? 0.85 : 0.45);
  aplicarMaterial(corAnel[0], corAnel[1], corAnel[2], brilhoAnel, 40);
  cylinder(hover ? 6.2 : 5.4, 2);

  if (selecionado || hover) {
    // Halo luminoso indicando porta selecionada ou pronta para conexão
    translate(0, 1.5, 0);
    let corHalo = selecionado ? [255, 255, 255] : corAnel;
    aplicarMaterial(corHalo[0], corHalo[1], corHalo[2], 1.0, 20);
    cylinder(selecionado ? 10.5 : 8.5, 1.5);
  } else if (conectado) {
    // Pino metálico P2 inserido no conector
    translate(0, 4.5, 0);
    aplicarMaterial(55, 62, 76, 0, 140);
    shininess(110);
    cylinder(4.2, 8);

    translate(0, 4.5, 0);
    aplicarMaterial(corAnel[0], corAnel[1], corAnel[2], 0.65, 30);
    cylinder(4.4, 2.5);
  } else {
    // Orifício aberto
    translate(0, 0.8, 0);
    aplicarMaterial(5, 7, 10, 0, 0);
    cylinder(2.8, 1);
  }
  pop();
}

// -----------------------------------------------------------------
// CABOS FÍSICOS CATENÁRIOS 3D COM PULSOS LUMINOSOS
// -----------------------------------------------------------------

function obterPosicaoJackOrigem(modIdx, jackIdx) {
  let modX = -210 + modIdx * 140;
  let offsetJack = jackIdx === 0 ? -38 : 38;
  return {
    x: modX + offsetJack,
    y: -155 + 64,
    z: 20 + 13
  };
}

function obterPosicaoJackDestino(destIdx) {
  return {
    x: PORTAS_DESTINO[destIdx].x,
    y: 225,
    z: 20 + 12
  };
}

function desenharCabosCatenarios3D() {
  for (let idx = 0; idx < cabos.length; idx++) {
    let cabo = cabos[idx];
    let p1 = obterPosicaoJackOrigem(cabo.modIdx, cabo.jackIdx);
    let p2 = obterPosicaoJackDestino(cabo.destIdx);
    let mod = modulos[cabo.modIdx];
    let cor = mod.cor;

    let balancoX = sin(faseGlobal * 0.8 + idx * 1.7) * 8;
    let flechaY = 55 + abs(p2.x - p1.x) * 0.14;
    let projecaoZ = 52 + (idx % 3) * 14;

    let ctrlX = (p1.x + p2.x) * 0.5 + balancoX;
    let ctrlY = max(p1.y, p2.y) * 0.45 + flechaY;
    let ctrlZ = max(p1.z, p2.z) + projecaoZ;

    let segmentos = 32;
    strokeWeight(3.2);
    noFill();
    beginShape();
    for (let s = 0; s <= segmentos; s++) {
      let u = s / segmentos;
      let invU = 1 - u;
      let cx = invU * invU * p1.x + 2 * invU * u * ctrlX + u * u * p2.x;
      let cy = invU * invU * p1.y + 2 * invU * u * ctrlY + u * u * p2.y;
      let cz = invU * invU * p1.z + 2 * invU * u * ctrlZ + u * u * p2.z;

      stroke(cor[0], cor[1], cor[2], 215);
      vertex(cx, cy, cz);
    }
    endShape();
    noStroke();

    // Pulso de sinal viajando pelo cabo da origem ao destino
    let uPulso = (faseGlobal * 0.35 * (1 + mod.freq * 0.12) + idx * 0.33) % 1.0;
    let invP = 1 - uPulso;
    let px = invP * invP * p1.x + 2 * invP * uPulso * ctrlX + uPulso * uPulso * p2.x;
    let py = invP * invP * p1.y + 2 * invP * uPulso * ctrlY + uPulso * uPulso * p2.y;
    let pz = invP * invP * p1.z + 2 * invP * uPulso * ctrlZ + uPulso * uPulso * p2.z;

    push();
    translate(px, py, pz);
    aplicarMaterial(cor[0], cor[1], cor[2], 1.0, 20);
    sphere(3.6, 10, 10);
    pop();
  }

  // Pré-visualização de cabo flutuante quando uma porta de origem está selecionada
  if (portaOrigemSelecionada !== null) {
    let p1 = obterPosicaoJackOrigem(
      portaOrigemSelecionada.modIdx,
      portaOrigemSelecionada.jackIdx
    );
    let mod = modulos[portaOrigemSelecionada.modIdx];
    let p2;

    if (alvoSobMouse && alvoSobMouse.tipo === 'destino') {
      p2 = obterPosicaoJackDestino(alvoSobMouse.destIdx);
    } else {
      p2 = {
        x: constrain((mouseX - width * 0.5) / max(0.2, escalaAtual), -240, 240),
        y: constrain((mouseY - height * 0.5) / max(0.2, escalaAtual), -210, 240),
        z: 48
      };
    }

    let ctrlX = (p1.x + p2.x) * 0.5;
    let ctrlY = max(p1.y, p2.y) * 0.5 + 45;
    let ctrlZ = max(p1.z, p2.z) + 55;

    strokeWeight(2.6);
    noFill();
    beginShape();
    for (let s = 0; s <= 24; s++) {
      let u = s / 24;
      let invU = 1 - u;
      let cx = invU * invU * p1.x + 2 * invU * u * ctrlX + u * u * p2.x;
      let cy = invU * invU * p1.y + 2 * invU * u * ctrlY + u * u * p2.y;
      let cz = invU * invU * p1.z + 2 * invU * u * ctrlZ + u * u * p2.z;
      stroke(255, 255, 255, 200);
      vertex(cx, cy, cz);
    }
    endShape();
    noStroke();

    push();
    translate(p2.x, p2.y, p2.z);
    aplicarMaterial(mod.cor[0], mod.cor[1], mod.cor[2], 1.0, 20);
    sphere(5, 10, 10);
    pop();
  }
}

// -----------------------------------------------------------------
// EVENTOS DE JANELA, MOUSE E TECLADO
// -----------------------------------------------------------------

function windowResized() {
  resizeCanvas(windowWidth, windowHeight, WEBGL);
}

function mousePressed(event) {
  if (!event || event.button === 0 || event.button === undefined) {
    cliqueValido = true;
    pressX = mouseX;
    pressY = mouseY;
  }
}

function mouseReleased() {
  if (cliqueValido && dist(mouseX, mouseY, pressX, pressY) < 8) {
    if (alvoSobMouse !== null) {
      if (alvoSobMouse.tipo === 'origem') {
        if (
          portaOrigemSelecionada &&
          portaOrigemSelecionada.modIdx === alvoSobMouse.modIdx &&
          portaOrigemSelecionada.jackIdx === alvoSobMouse.jackIdx
        ) {
          portaOrigemSelecionada = null;
        } else {
          portaOrigemSelecionada = {
            modIdx: alvoSobMouse.modIdx,
            jackIdx: alvoSobMouse.jackIdx
          };
        }
      } else if (alvoSobMouse.tipo === 'destino') {
        let d = alvoSobMouse.destIdx;
        if (portaOrigemSelecionada !== null) {
          cabos = cabos.filter(c => c.destIdx !== d);
          cabos.push({
            modIdx: portaOrigemSelecionada.modIdx,
            jackIdx: portaOrigemSelecionada.jackIdx,
            destIdx: d
          });
          portaOrigemSelecionada = null;
        } else {
          let existente = cabos.findIndex(c => c.destIdx === d);
          if (existente !== -1) {
            cabos.splice(existente, 1);
          } else {
            cabos.push({
              modIdx: d % 4,
              jackIdx: 0,
              destIdx: d
            });
          }
        }
      } else if (alvoSobMouse.tipo === 'knob') {
        let idx = alvoSobMouse.modIdx;
        modulos[idx].freq = (modulos[idx].freq % 8) + 1;
        modulos[idx].rotKnob = map(modulos[idx].freq, 1, 8, -PI * 0.75, PI * 0.75);
      } else if (alvoSobMouse.tipo === 'modo') {
        modoDistorcao = alvoSobMouse.modoIdx;
      }
    } else if (portaOrigemSelecionada !== null) {
      portaOrigemSelecionada = null;
    }
  }
  cliqueValido = false;
}

function keyPressed() {
  if (key === 'r' || key === 'R') {
    inicializarPatchAleatorio();
  } else if (key === 'p' || key === 'P') {
    carregarPreset(presetAtual + 1);
  } else if (key === 'm' || key === 'M') {
    modoDistorcao = (modoDistorcao + 1) % 4;
  } else if (key === 'c' || key === 'C') {
    let dest = floor(random(8));
    cabos = cabos.filter(c => c.destIdx !== dest);
    cabos.push({
      modIdx: floor(random(4)),
      jackIdx: floor(random(2)),
      destIdx: dest
    });
  } else if (key === 'x' || key === 'X') {
    if (cabos.length > 0) cabos.pop();
  } else if (key === ' ') {
    congelado = !congelado;
  } else if (key >= '1' && key <= '4') {
    let idx = int(key) - 1;
    modulos[idx].freq = (modulos[idx].freq % 8) + 1;
    modulos[idx].rotKnob = map(modulos[idx].freq, 1, 8, -PI * 0.75, PI * 0.75);
  }
}