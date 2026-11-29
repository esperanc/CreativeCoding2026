// =================================================================
// PROJETO FINAL - ENTREGA FINAL (SEMANA 3)
// Título: Sintetizador Audiovisual Vetorial Modular 3D (WebGL + Web Audio API)
// Coleção: projeto final/DIEGO D ORSI DUARTE/3
// Tags: AI, Gemini, WebGL, WebAudio, Interativo, ArteGerativa, SinteseVetorial, PatchCables, Wavefolder, CRT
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

// Buffer de persistência de fósforo (CRT Phosphor Trail)
let historicoTrilhas = [];
const MAX_TRILHAS = 6;

// Transformações globais do rack (compartilhadas entre renderização e projeção 3D->2D)
let escalaAtual = 1;
let rotRackX = 0.15;
let rotRackY = 0;

// Controle preciso de clique vs. arraste orbital
let pressX = 0;
let pressY = 0;
let cliqueValido = false;

// -----------------------------------------------------------------
// MOTOR DE SÍNTESE SONORA EM TEMPO REAL (WEB AUDIO API NATIVA)
// -----------------------------------------------------------------
let audioCtx = null;
let audioAtivo = false;
let masterGain = null;
let analyserNode = null;
let filtroAudio = null;
let waveShaperNode = null;
let oscX = null, oscY = null, oscZ = null, oscFM = null;
let gainX = null, gainY = null, gainZ = null, gainFM = null;
let ringGain = null;
let freqFundamental = 110; // Lá2 (110 Hz)
let nivelAudioReativo = 0;
let waveformData = null;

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

// Helper compatível com p5.js v2.0.0 WebGL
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
// INICIALIZAÇÃO E ATUALIZAÇÃO DO SINTETIZADOR DE ÁUDIO
// -----------------------------------------------------------------

function criarCurvaWavefolder(ganho, modo) {
  let n = 1024;
  let curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let x = (i * 2) / n - 1;
    if (modo === 1) {
      // Wavefolder senoidal não-linear
      curve[i] = Math.sin(x * ganho * 1.8);
    } else if (modo === 3) {
      // Quantizador em degraus discretos
      let degraus = 5;
      curve[i] = Math.round(x * degraus) / degraus;
    } else {
      // Saturação analógica suave
      curve[i] = Math.tanh(x * 1.25);
    }
  }
  return curve;
}

function alternarAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0;

    analyserNode = audioCtx.createAnalyser();
    analyserNode.fftSize = 256;
    waveformData = new Uint8Array(analyserNode.frequencyBinCount);

    filtroAudio = audioCtx.createBiquadFilter();
    filtroAudio.type = "lowpass";
    filtroAudio.frequency.value = 1800;
    filtroAudio.Q.value = 3.2;

    waveShaperNode = audioCtx.createWaveShaper();
    waveShaperNode.oversample = "2x";
    waveShaperNode.curve = criarCurvaWavefolder(1.0, 0);

    // 4 Osciladores acoplados aos 4 módulos do rack
    oscX = audioCtx.createOscillator();
    oscY = audioCtx.createOscillator();
    oscZ = audioCtx.createOscillator();
    oscFM = audioCtx.createOscillator();

    oscX.type = "sine";
    oscY.type = "triangle";
    oscZ.type = "sine";
    oscFM.type = "sine";

    gainX = audioCtx.createGain();
    gainY = audioCtx.createGain();
    gainZ = audioCtx.createGain();
    gainFM = audioCtx.createGain();

    ringGain = audioCtx.createGain();
    ringGain.gain.value = 1.0;

    // Roteamento FM: oscFM -> gainFM -> frequências dos portadores X, Y, Z
    oscFM.connect(gainFM);
    gainFM.connect(oscX.frequency);
    gainFM.connect(oscY.frequency);
    gainFM.connect(oscZ.frequency);

    // Soma das portadoras -> WaveShaper -> Filtro -> Master -> Analyser -> Saída
    oscX.connect(gainX);
    oscY.connect(gainY);
    oscZ.connect(gainZ);

    gainX.connect(waveShaperNode);
    gainY.connect(waveShaperNode);
    gainZ.connect(waveShaperNode);

    waveShaperNode.connect(filtroAudio);
    filtroAudio.connect(masterGain);
    masterGain.connect(analyserNode);
    analyserNode.connect(audioCtx.destination);

    oscX.start();
    oscY.start();
    oscZ.start();
    oscFM.start();
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  audioAtivo = !audioAtivo;
  let agora = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(agora);
  masterGain.gain.setTargetAtTime(audioAtivo ? 0.16 : 0.0, agora, 0.06);
}

function atualizarMotorAudio() {
  if (!audioCtx || !audioAtivo || congelado) {
    if (audioCtx && masterGain && congelado && audioAtivo) {
      masterGain.gain.setTargetAtTime(0.03, audioCtx.currentTime, 0.08);
    } else if (audioCtx && masterGain && audioAtivo) {
      masterGain.gain.setTargetAtTime(0.16, audioCtx.currentTime, 0.08);
    }
    nivelAudioReativo = lerp(nivelAudioReativo, 0, 0.15);
    return;
  }

  let agora = audioCtx.currentTime;
  let profFM = 0.35 + obterIntensidadeDestino(0) * 0.95;
  let ganhoFold = 1.0 + obterIntensidadeDestino(1) * 2.4;
  let profRing = obterIntensidadeDestino(2);
  let warpZ = 1.0 + obterIntensidadeDestino(3) * 1.3;
  let multHarm = 1 + floor(obterIntensidadeDestino(5) * 2.2);

  // Frequências harmônicas proporcionais aos knobs do rack
  let fX = freqFundamental * modulos[0].freq;
  let fY = freqFundamental * modulos[1].freq * 0.5;
  let fZ = freqFundamental * modulos[2].freq * (0.5 + warpZ * 0.25);
  let fFM = freqFundamental * modulos[3].freq * multHarm;

  oscX.frequency.setTargetAtTime(fX, agora, 0.03);
  oscY.frequency.setTargetAtTime(fY, agora, 0.03);
  oscZ.frequency.setTargetAtTime(fZ, agora, 0.03);
  oscFM.frequency.setTargetAtTime(fFM, agora, 0.03);

  // Índice de modulação FM
  let indiceFM = profFM * 190 * modulos[3].amp;
  gainFM.gain.setTargetAtTime(indiceFM, agora, 0.03);

  // Níveis individuais dos osciladores
  gainX.gain.setTargetAtTime(0.32 * modulos[0].amp, agora, 0.03);
  gainY.gain.setTargetAtTime(0.28 * modulos[1].amp, agora, 0.03);
  gainZ.gain.setTargetAtTime(0.24 * modulos[2].amp, agora, 0.03);

  // Timbre do filtro ressonante vinculado ao motor selecionado
  let cutoff = 950 + profFM * 1100 + profRing * 1400;
  if (modoDistorcao === 1) cutoff += 1200;
  if (modoDistorcao === 2) cutoff += 800;
  filtroAudio.frequency.setTargetAtTime(constrain(cutoff, 300, 6500), agora, 0.05);

  waveShaperNode.curve = criarCurvaWavefolder(ganhoFold, modoDistorcao);

  // Leitura de amplitude RMS em tempo real para retroalimentar a escultura 3D
  if (analyserNode && waveformData) {
    analyserNode.getByteTimeDomainData(waveformData);
    let somaQuad = 0;
    for (let i = 0; i < waveformData.length; i++) {
      let v = (waveformData[i] - 128) / 128.0;
      somaQuad += v * v;
    }
    let rms = Math.sqrt(somaQuad / waveformData.length);
    nivelAudioReativo = lerp(nivelAudioReativo, constrain(rms * 3.2, 0, 1.0), 0.25);
  }
}

// -----------------------------------------------------------------
// PRESETS HARMÔNICOS & PATCHING MODULAR
// -----------------------------------------------------------------

function carregarPreset(indice) {
  presetAtual = indice % 4;
  portaOrigemSelecionada = null;
  historicoTrilhas = [];

  if (presetAtual === 0) {
    // Preset 0: Harmonia Áurea (Lissajous FM Equilibrado)
    modoDistorcao = 0;
    freqFundamental = 110; // A2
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
    freqFundamental = 130.81; // C3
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
    freqFundamental = 98.0; // G2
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
    freqFundamental = 146.83; // D3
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
  historicoTrilhas = [];
  modoDistorcao = floor(random(4));
  let notasBase = [82.41, 98.0, 110.0, 130.81, 146.83, 164.81];
  freqFundamental = random(notasBase);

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
  let x0 = lx * escalaAtual;
  let y0 = ly * escalaAtual;
  let z0 = lz * escalaAtual;

  let x1 = x0;
  let y1 = y0 * cos(rotRackX) - z0 * sin(rotRackX);
  let z1 = y0 * sin(rotRackX) + z0 * cos(rotRackX);

  let x2 = x1 * cos(rotRackY) + z1 * sin(rotRackY);
  let y2 = y1;
  let z2 = -x1 * sin(rotRackY) + z1 * cos(rotRackY);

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

  let fx = eyeX - ctrX;
  let fy = eyeY - ctrY;
  let fz = eyeZ - ctrZ;
  let fLen = Math.hypot(fx, fy, fz) || 1;
  fx /= fLen; fy /= fLen; fz /= fLen;

  let rx = upY * fz - upZ * fy;
  let ry = upZ * fx - upX * fz;
  let rz = upX * fy - upY * fx;
  let rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen; ry /= rLen; rz /= rLen;

  let ux = fy * rz - fz * ry;
  let uy = fz * rx - fx * rz;
  let uz = fx * ry - fy * rx;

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

  // 5. Chave Física de Áudio no topo central do chassi (Toggle Web Audio)
  let posAudio = projetarPontoRackParaTela(0, -242, 24);
  alvosInterativos.push({
    tipo: 'audio',
    sx: posAudio.x,
    sy: posAudio.y,
    raio: max(28, 36 * escalaAtual)
  });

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
  if (tipo === 'audio') return true;
  return false;
}

// -----------------------------------------------------------------
// LOOP PRINCIPAL DE RENDERIZAÇÃO 3D
// -----------------------------------------------------------------

function draw() {
  background(9, 12, 18);

  orbitControl();

  // Atualiza sintetizador Web Audio em tempo real
  atualizarMotorAudio();

  // Iluminação cênica multicamada modulada pelo áudio
  ambientLight(75 + nivelAudioReativo * 20, 85 + nivelAudioReativo * 20, 110 + nivelAudioReativo * 25);
  directionalLight(235, 240, 250, 0.55, 0.85, -0.75);

  let l1 = modulos[0].cor;
  let l2 = modulos[1].cor;
  let l3 = modulos[2].cor;
  pointLight(l1[0], l1[1], l1[2], -190, -130, 230);
  pointLight(l2[0], l2[1], l2[2], 190, 130, 230);
  pointLight(l3[0], l3[1], l3[2], 0, 10, 175 + nivelAudioReativo * 45);

  let menorDim = min(width, height);
  escalaAtual = menorDim / 760;
  scale(escalaAtual);

  if (!congelado) {
    faseGlobal += 0.018;
  }

  rotRackY = sin(frameCount * 0.004) * 0.08;

  atualizarAlvosInterativos();

  push();
  rotateX(rotRackX);
  rotateY(rotRackY);

  // 1. CHASSIS DO RACK MODULAR + CHAVE MASTER DE ÁUDIO 3D
  desenharRackChassis();

  // 2. MÓDULOS DE CONTROLE SUPERIORES (4 UNIDADES)
  for (let i = 0; i < 4; i++) {
    let posX = -210 + i * 140;
    push();
    translate(posX, -155, 20);
    desenharModuloControle(modulos[i], i);
    pop();
  }

  // 3. CÂMARA CENTRAL DE INTERFERÊNCIA VETORIAL 3D COM PERSISTÊNCIA CRT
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

  // CHAVE FÍSICA CENTRAL DE ÁUDIO NO TRILHO SUPERIOR (MUTE / LIVE AUDIO)
  let hoverAudio = estaSobMouse('audio', 0, 0);
  push();
  translate(0, -242, 23);

  // Base metálica da chave
  aplicarMaterial(hoverAudio ? 62 : 34, hoverAudio ? 70 : 40, hoverAudio ? 88 : 54, 0, 110);
  box(56, 14, 5);

  // Alavanca basculante 3D (inclina para a direita quando áudio está ligado)
  push();
  translate(-10, 0, 5);
  rotateZ(audioAtivo ? 0.38 : -0.38);
  aplicarMaterial(215, 222, 235, 0, 150);
  cylinder(2.4, 12);
  pop();

  // LED piloto de áudio em tempo real (verde-ciano pulsante quando ativo)
  translate(14, 0, 3.5);
  if (audioAtivo) {
    let brilho = 0.72 + nivelAudioReativo * 0.28;
    aplicarMaterial(0, 245, 212, brilho, 20);
  } else {
    aplicarMaterial(hoverAudio ? 130 : 75, 42, 54, hoverAudio ? 0.45 : 0.15, 20);
  }
  sphere(4.2, 12, 12);
  pop();
}

function desenharModuloControle(mod, idx) {
  noStroke();
  aplicarMaterial(26, 32, 45, 0, 50);
  shininess(30);
  box(130, 156, 8);

  // Barra LED superior sincronizada com a frequência e nível de áudio
  push();
  translate(0, -62, 5);
  let pulso = 0.25 + (sin(faseGlobal * mod.freq + mod.fase) + 1) * 0.375 + nivelAudioReativo * 0.2;
  aplicarMaterial(mod.cor[0], mod.cor[1], mod.cor[2], constrain(pulso, 0, 1), 20);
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

  translate(0, 6, 0);
  aplicarMaterial(mod.cor[0], mod.cor[1], mod.cor[2], hoverKnob ? 0.95 : 0.65, 40);
  cylinder(hoverKnob ? 27.5 : 26.5, 3);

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

  // Dois conectores Jack de saída por módulo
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

  // Parâmetros modulados dinamicamente pelos cabos conectados e áudio
  let profFM = 0.35 + obterIntensidadeDestino(0) * 0.95;
  let ganhoFold = 1.0 + obterIntensidadeDestino(1) * 2.4;
  let profRing = obterIntensidadeDestino(2);
  let warpZ = 1.0 + obterIntensidadeDestino(3) * 1.3;
  let syncFase = obterIntensidadeDestino(4) * PI;
  let multHarm = 1 + floor(obterIntensidadeDestino(5) * 2.2);
  let pulsoRad = 1.0 + sin(faseGlobal * 3) * 0.16 * obterIntensidadeDestino(6) + nivelAudioReativo * 0.14;
  let spinExtra = obterIntensidadeDestino(7) * 0.45;

  // NÚCLEO VETORIAL 3D COM PERSISTÊNCIA DE FÓSFORO (CRT PHOSPHOR TRAIL)
  push();
  translate(0, -6, 36);
  rotateY(faseGlobal * (0.32 + spinExtra));
  rotateX(sin(faseGlobal * 0.25) * 0.24);
  scale(pulsoRad);

  let mx = modulos[0];
  let my = modulos[1];
  let mz = modulos[2];
  let fm = modulos[3];

  let totalPontos = 260;
  let frameAtualPts = [];

  for (let i = 0; i <= totalPontos; i++) {
    let t = map(i, 0, totalPontos, 0, TWO_PI);
    let p = calcularPontoVetorial(
      t, mx, my, mz, fm,
      profFM, ganhoFold, profRing, warpZ, syncFase, multHarm, 1.0
    );
    frameAtualPts.push(p);
  }

  if (!congelado && frameCount % 2 === 0) {
    historicoTrilhas.push(frameAtualPts);
    if (historicoTrilhas.length > MAX_TRILHAS) {
      historicoTrilhas.shift();
    }
  }

  // Renderiza trilhas fantasma anteriores com decaimento exponencial de fósforo
  noFill();
  for (let h = 0; h < historicoTrilhas.length; h++) {
    let trilha = historicoTrilhas[h];
    let idade = (h + 1) / (historicoTrilhas.length + 1);
    strokeWeight(1.1);
    stroke(mx.cor[0], mx.cor[1], mx.cor[2], idade * 55);
    beginShape();
    for (let i = 0; i < trilha.length; i += 3) {
      vertex(trilha[i].x, trilha[i].y, trilha[i].z);
    }
    endShape();
  }

  // Trajetória Principal Luminosa
  strokeWeight(2.6 + nivelAudioReativo * 1.4);
  noFill();
  beginShape();
  for (let i = 0; i <= totalPontos; i++) {
    let t = map(i, 0, totalPontos, 0, TWO_PI);
    let p = frameAtualPts[i];

    let fator = (sin(t * 2 + faseGlobal) + 1) * 0.5;
    let r = lerp(mx.cor[0], my.cor[0], fator);
    let g = lerp(mx.cor[1], my.cor[1], fator);
    let b = lerp(mx.cor[2], my.cor[2], fator);

    stroke(r, g, b, 240);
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
    stroke(mz.cor[0], mz.cor[1], mz.cor[2], 155);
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
    sphere(4.5 + nivelAudioReativo * 2.2, 12, 12);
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

  aplicarMaterial(hover ? 235 : 175, hover ? 240 : 182, hover ? 255 : 194, 0, 140);
  shininess(100);
  cylinder(7.5, 3, 6);

  translate(0, 1.5, 0);
  let brilhoAnel = selecionado ? 0.95 : (hover ? 0.85 : 0.45);
  aplicarMaterial(corAnel[0], corAnel[1], corAnel[2], brilhoAnel, 40);
  cylinder(hover ? 6.2 : 5.4, 2);

  if (selecionado || hover) {
    translate(0, 1.5, 0);
    let corHalo = selecionado ? [255, 255, 255] : corAnel;
    aplicarMaterial(corHalo[0], corHalo[1], corHalo[2], 1.0, 20);
    cylinder(selecionado ? 10.5 : 8.5, 1.5);
  } else if (conectado) {
    translate(0, 4.5, 0);
    aplicarMaterial(55, 62, 76, 0, 140);
    shininess(110);
    cylinder(4.2, 8);

    translate(0, 4.5, 0);
    aplicarMaterial(corAnel[0], corAnel[1], corAnel[2], 0.65, 30);
    cylinder(4.4, 2.5);
  } else {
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
      if (alvoSobMouse.tipo === 'audio') {
        alternarAudio();
      } else if (alvoSobMouse.tipo === 'origem') {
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
  if (key === 's' || key === 'S' || key === 'a' || key === 'A') {
    alternarAudio();
  } else if (key === 'r' || key === 'R') {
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