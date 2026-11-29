/**
 * Parâmetros ajustáveis da simulação.
 *
 * Convenções:
 *  - Coordenadas do p5 WEBGL: +Y aponta para BAIXO (o leito oceânico tem Y positivo).
 *  - Velocidades, forças e distâncias estão em "unidades por passo" de uma
 *    simulação de passo fixo a 60 Hz (ver CONFIG.sim). Assim o comportamento é o
 *    mesmo em monitores de 30, 60 ou 144 Hz.
 *  - Frequências de animação estão em radianos por segundo.
 */
const CONFIG = {
  sim: {
    stepHz: 60,        // frequência da física (passo fixo)
    maxSubSteps: 4     // evita "espiral da morte" quando a aba fica lenta
  },

  world: {
    floorY: 460,        // leito oceânico (base das chaminés)
    ceilingY: -360,     // teto da área nadável
    swimRadius: 520,    // raio horizontal da área nadável
    domeRadius: 2400,
    seabedRadius: 1500,
    ventRing: 760,
    ventCount: 14,
    snowCount: 260,
    snowFallSpeed: 14   // unidades/s (a neve marinha afunda)
  },

  camera: {
    eye: [0, -120, 940],
    center: [0, 60, 0],
    fovDeg: 60,
    near: 2,
    far: 9000,
    orbitSensitivity: [1.2, 1.2, 0.15],
    transitionSeconds: 0.8   // duração da transição suave entre modos de câmera
  },

  // Câmera dorsal (perseguição)
  chase: {
    anchorSeg: 4,      // vértebra que a câmera acompanha
    back: 230,         // distância para trás
    up: 120,           // altura acima da quilha
    lookAhead: 140,    // olha este tanto à frente da cabeça
    stiffness: 3.2     // 1/s: quanto maior, mais "colada" na criatura
  },

  // Submarino/ROV pilotado + holofote
  rov: {
    start: [0, -60, 700],
    maxRadius: 1100,
    thrust: 900,           // aceleração (unidades/s²)
    drag: 2.2,             // arrasto da água (1/s)
    lookSensitivity: 0.004,
    spotAngleDeg: 17,
    spotConcentration: 18,
    spotColor: [255, 236, 200],
    ambientScale: 0.35     // no ROV a fossa fica mais escura: o holofote importa
  },

  // Meio aquático (shaders)
  water: {
    absorb: [0.00125, 0.00058, 0.00040], // absorção por canal (vermelho some primeiro)
    top: [10, 40, 70],                   // cor da água olhando para cima
    deep: [1, 4, 9],                     // cor da água olhando para baixo
    caustics: 0.55,
    glowFogScale: 0.55,                  // bioluminescência atravessa melhor a água
    vignette: 1.1
  },

  // Áudio procedural (Web Audio API)
  audio: {
    master: 0.7,
    reverbMix: 0.55,
    distanceFalloff: 650,  // distância em que o som cai pela metade
    soundSpeed: 1500,      // "velocidade do som" em unidades/s (eco do sonar)
    pingVolume: 0.16,
    pingIntervalCalm: 7,
    pingIntervalHunt: 3.2
  },

  leviathan: {
    segments: 32,
    spacing: 24,
    floorClearance: 40,       // distância mínima cabeça <-> leito
    containStrength: 0.9,
    swimWave: { amp: 0.24, freqCalm: 7.6, freqLunge: 13 },
    bodyWave: { speedCalm: 10.4, speedLunge: 16.4, phasePerSeg: 0.38, ampHead: 0.4, ampTail: 3.4 },

    // Parâmetros de cada estado da FSM
    states: {
      PATROL:  { speed: 4.6, turn: 0.08 },
      HUNT:    { speed: 6.4, turn: 0.10, lungeDist: 165, giveUpAfter: 4.5 },
      LUNGE:   { speed: 9.2, turn: 0.13, biteDist: 42, giveUpAfter: 1.6 },
      RECOVER: { speed: 3.4, turn: 0.06, duration: 0.9 }
    },
    preySearchRadius: 380,
    preySearchCooldown: 1.5,   // segundos patrulhando antes de procurar presa

    jaw: { stiffness: 0.22, damping: 0.72, closedAngle: 0.08, maxAngle: 0.95 }
  },

  tentacles: {
    drag: 0.92,
    constraintIterations: 4,
    floorClearance: 12,
    // seg = índice da vértebra de ancoragem; offset = (direita, cima, frente) no espaço local
    specs: [
      { nodes: 14, segLen: 15, seg: 0, offset: [-26, -18, -20], width: 4.5 },
      { nodes: 14, segLen: 15, seg: 0, offset: [ 26, -18, -20], width: 4.5 },
      { nodes: 11, segLen: 13, seg: 0, offset: [-20,   4, -12], width: 3.2 },
      { nodes: 11, segLen: 13, seg: 0, offset: [ 20,   4, -12], width: 3.2 },
      { nodes: 16, segLen: 16, seg: 3, offset: [-42,   6, -15], width: 5.0 },
      { nodes: 16, segLen: 16, seg: 3, offset: [ 42,   6, -15], width: 5.0 }
    ]
  },

  boids: {
    count: 90,
    maxSpeed: 4.6,
    maxForce: 0.14,
    perception: 85,
    separationDist: 34,
    weights: { separation: 1.5, alignment: 1.0, cohesion: 0.85 },
    swimRadius: 470,
    floorClearance: 90,
    flee: { radiusHead: 210, radiusBody: 90, speedMul: 1.9, forceMul: 4.5, panicBoost: 2.8 }
  },

  // Cores [r, g, b] em 0..255
  palette: {
    calmGlow:   [0, 245, 255],
    attackGlow: [255, 70, 40],
    lure:       [255, 70, 175],
    fishCalm:   [60, 215, 255],
    fishPanic:  [255, 110, 220],
    tentacleBase: [20, 45, 65],
    ember:      [255, 120, 40]
  }
};
