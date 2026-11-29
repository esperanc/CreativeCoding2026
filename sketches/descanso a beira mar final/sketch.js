
// ----------------------------------------------------------------------------
// PARÂMETROS ARTÍSTICOS E DE TEMPO
// ----------------------------------------------------------------------------
const STEP_Y = 5;                 // Resolução vertical da malha da orla
const BASE_TIDE_RANGE = 92;       // Amplitude média das ondas
const COAST_CURVATURE = 110;      // Curvatura orgânica da linha costeira

// Ritmo respiratório (~11,5 segundos por ciclo de onda)
const BREATH_PERIOD_SEC = 11.5;

// Ciclo Pomodoro (em minutos reais)
const FOCUS_MINUTES = 25;
const BREAK_MINUTES = 1;
const DEMO_TIME_SCALE = 1;        // 1 = tempo real | 30 = ciclo de 30min em 1min

// ----------------------------------------------------------------------------
// ESTADO GLOBAL DA OBRA
// ----------------------------------------------------------------------------
let beachSeed;
let rows = [];
let sandTextureGraphics;
let paperGrainGraphics;

let beachUmbrellas = [];
let palmTrees = [];
let seaSparkles = [];
let interactiveRipples = [];
let seagulls = [];

// Novos sistemas poéticos e pictóricos
let painterlyStrokes = [];        // Pinceladas impressionistas no mar
let sandStrokes = [];             // Pinceladas sutis na areia
let sandMarks = [];               // Desenhos efêmeros feitos pelo espectador
let footprints = [];              // Pegadas autônomas na areia
let invisibleWalker = null;       // Agente caminhante invisível
let beachTreasures = [];          // Conchas, estrelas-do-mar, pedras e algas
let lastTreasureTime = 0;

// Sistema de chuva contemplativa (fase de descanso)
let rainDrops = [];               // Gotas caindo em perspectiva aérea
let rainRipples = [];             // Anéis concêntricos da chuva no mar
let rainSplashes = [];            // Marcas úmidas das gotas na areia
let rainClouds = [];              // Sombras suaves de nuvens carregadas

// Estado dinâmico atualizado a cada frame
let elapsedSec = 0;
let seaMood = 0.5;                // 0 (mar espelhado) -> 1 (maré viva)
let tideCycleShift = 0;           // Deslocamento do ciclo Anti-Pomodoro
let breakWashGlow = 0;            // Pulso de transição durante os 5 min de pausa
let rainIntensity = 0;            // 0 (céu aberto) -> 1 (chuva de descanso)
let sandRainWetness = 0;          // Umidade acumulada na areia seca pela chuva
let sunShadowVec = { dx: 5, dy: 6, intensity: 0.7 };

// Paletas atmosféricas (interpoladas continuamente ao longo das 24h)
const palettes = {
  night: { // Noite / Luar Sereno
    deepWater: [8, 21, 42],
    midWater: [16, 44, 78],
    shallowWater: [36, 84, 118],
    foam: [215, 234, 250],
    wetSand: [104, 102, 108],
    drySand: [152, 150, 156],
    sparkle: [205, 232, 255],
    caustic: [160, 205, 240],
    shadowRgb: [10, 14, 28],
    shadowOpacity: 36,
    causticStrength: 0.35
  },
  dawn: { // Alvorada Suave
    deepWater: [28, 52, 86],
    midWater: [58, 96, 130],
    shallowWater: [114, 162, 174],
    foam: [255, 242, 234],
    wetSand: [182, 150, 128],
    drySand: [232, 204, 176],
    sparkle: [255, 230, 198],
    caustic: [255, 232, 210],
    shadowRgb: [38, 28, 42],
    shadowOpacity: 52,
    causticStrength: 0.55
  },
  day: { // Sol Tropical
    deepWater: [10, 58, 96],
    midWater: [18, 112, 154],
    shallowWater: [58, 182, 196],
    foam: [248, 252, 255],
    wetSand: [192, 166, 124],
    drySand: [238, 219, 180],
    sparkle: [255, 255, 255],
    caustic: [235, 252, 255],
    shadowRgb: [22, 30, 42],
    shadowOpacity: 58,
    causticStrength: 0.85
  },
  afternoon: { // Entardecer Dourado
    deepWater: [24, 38, 74],
    midWater: [60, 82, 120],
    shallowWater: [122, 148, 160],
    foam: [255, 236, 216],
    wetSand: [170, 132, 100],
    drySand: [228, 186, 142],
    sparkle: [255, 214, 146],
    caustic: [255, 220, 168],
    shadowRgb: [36, 24, 32],
    shadowOpacity: 72,
    causticStrength: 0.72
  }
};

// ----------------------------------------------------------------------------
// SETUP E LOOP PRINCIPAL
// ----------------------------------------------------------------------------
function setup() {
  createCanvas(max(100, windowWidth), max(100, windowHeight));
  pixelDensity(min(displayDensity(), 2));

  beachSeed = floor(random(1000, 9999));

  initSandTexture();
  initPaperGrainTexture();
  buildCoastline();
  initPainterlyStrokes();
  initSparkles();
  initSeagulls();
  initWalker();
  initInitialTreasures();
  initRainSystem();
}

function draw() {
  if (width <= 0 || height <= 0) return;

  // 1. Atualiza relógios naturais (respiração, Anti-Pomodoro, chuva, humor e sol)
  elapsedSec = millis() * 0.001;
  updateAntiPomodoroAndMood();

  const currentHour = getContinuousSystemHour();
  const pal = getContinuousPalette(currentHour);
  sunShadowVec = getSunShadowVector(currentHour);
  // Nuvens de chuva suavizam as sombras solares/lunares
  sunShadowVec.intensity *= (1 - rainIntensity * 0.78);

  // 2. Fundo de areia seca + textura de grãos + pinceladas sutis na areia
  background(pal.drySand[0], pal.drySand[1], pal.drySand[2]);
  drawSafeGraphics(sandTextureGraphics);
  drawSandPainterlyStrokes(pal);

  // Escurecimento gradual da areia umedecida pela chuva
  if (sandRainWetness > 0.005) {
    noStroke();
    fill(pal.wetSand[0] - 18, pal.wetSand[1] - 18, pal.wetSand[2] - 14, sandRainWetness * 85);
    rect(0, 0, width, height);
  }

  // 3. Física das ondas (respiração de ~11,5s + variação de humor + maré)
  updateWavePhysics();

  // 4. Faixa de areia molhada que seca gradualmente
  drawWetSandZone(pal);

  // 5. Memória na areia: pegadas autônomas, desenhos efêmeros, tesouros e pingos
  updateAndDrawWalkerFootprints(pal);
  updateAndDrawSandMarks(pal);
  updateAndDrawTreasures(pal);
  updateAndDrawRainSplashes(pal);

  // 6. Camadas de profundidade do oceano
  drawOceanLayers(pal);

  // 7. Pinceladas impressionistas guiadas por Flow Field sobre o mar
  updateAndDrawOceanStrokes(pal);

  // 8. Câusticas de luz refratada na água rasa
  drawWaterCaustics(pal);

  // 9. Espuma orgânica, rendilhado e linha d'água
  drawFoamAndWash(pal);

  // 10. Brilhos solares/lunares, ondulações do mouse e anéis da chuva na água
  drawWaterSparklesAndRipples(pal);
  updateAndDrawRainRipples(pal);

  // 11. Elementos costeiros (guarda-sóis recolhidos na chuva e coqueiros ao vento)
  drawBeachDecorations(pal);

  // 12. Gaivotas sobrevoando a orla (abrigam-se quando chove)
  drawSeagulls(pal);

  // 13. Atmosfera de chuva: nuvens, véu nublado e gotas caindo do alto
  updateAndDrawRainAtmosphere(pal);

  // 14. Granulação analógica (papel de aquarela) unificando toda a obra
  drawSafeGraphics(paperGrainGraphics);
}

// ----------------------------------------------------------------------------
// 1. RELÓGIO NATURAL, ANTI-POMODORO E RELÓGIO DE SOL
// ----------------------------------------------------------------------------
function getContinuousSystemHour() {
  return hour() + minute() / 60 + second() / 3600;
}

// Interpola suavemente entre 2 paletas RGB conforme a hora contínua do dia
function lerpPalette(pA, pB, amt) {
  const t = constrain(amt, 0, 1);
  const lerpArr = (a, b) => [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t)
  ];
  return {
    deepWater: lerpArr(pA.deepWater, pB.deepWater),
    midWater: lerpArr(pA.midWater, pB.midWater),
    shallowWater: lerpArr(pA.shallowWater, pB.shallowWater),
    foam: lerpArr(pA.foam, pB.foam),
    wetSand: lerpArr(pA.wetSand, pB.wetSand),
    drySand: lerpArr(pA.drySand, pB.drySand),
    sparkle: lerpArr(pA.sparkle, pB.sparkle),
    caustic: lerpArr(pA.caustic, pB.caustic),
    shadowRgb: lerpArr(pA.shadowRgb, pB.shadowRgb),
    shadowOpacity: lerp(pA.shadowOpacity, pB.shadowOpacity, t),
    causticStrength: lerp(pA.causticStrength, pB.causticStrength, t)
  };
}

function getContinuousPalette(h) {
  if (h >= 5 && h < 7.5) {
    return lerpPalette(palettes.night, palettes.dawn, (h - 5) / 2.5);
  } else if (h >= 7.5 && h < 10) {
    return lerpPalette(palettes.dawn, palettes.day, (h - 7.5) / 2.5);
  } else if (h >= 10 && h < 15.5) {
    return palettes.day;
  } else if (h >= 15.5 && h < 18.2) {
    return lerpPalette(palettes.day, palettes.afternoon, (h - 15.5) / 2.7);
  } else if (h >= 18.2 && h < 20) {
    return lerpPalette(palettes.afternoon, palettes.night, (h - 18.2) / 1.8);
  }
  return palettes.night;
}

// Calcula direção e comprimento da sombra como um Relógio de Sol vivo
function getSunShadowVector(h) {
  if (h >= 6 && h <= 19) {
    // Sol atravessa o arco de 6h até 19h (meio-dia solar ~12.5h)
    const dayProgress = (h - 6) / 13; // 0 (amanhecer) -> 0.5 (meio-dia) -> 1 (pôr do sol)
    const sunAngle = map(dayProgress, 0, 1, PI + 0.35, -0.35);
    // Sombra longa nas pontas do dia e bem curta ao meio-dia
    const zenithDist = abs(dayProgress - 0.5) * 2; // 0 ao meio-dia, 1 no nascer/pôr
    const shadowLength = lerp(2.2, 16.5, pow(zenithDist, 1.35));
    const shadowAngle = sunAngle + PI;
    return {
      dx: cos(shadowAngle) * shadowLength,
      dy: sin(shadowAngle) * shadowLength * 0.72,
      intensity: lerp(1.0, 0.58, zenithDist)
    };
  } else {
    // Luar suave à noite
    const nightHour = h < 6 ? h + 24 : h;
    const nightProgress = constrain((nightHour - 19) / 11, 0, 1);
    const moonAngle = map(nightProgress, 0, 1, PI + 0.5, -0.5);
    const shadowAngle = moonAngle + PI;
    return {
      dx: cos(shadowAngle) * 7.5,
      dy: sin(shadowAngle) * 5.2,
      intensity: 0.52
    };
  }
}

// Atualiza o ciclo poético Anti-Pomodoro (25 min foco / 5 min chuva e maré alta)
function updateAntiPomodoroAndMood() {
  const totalMinutes = (elapsedSec / 60) * DEMO_TIME_SCALE;
  const cycleDuration = FOCUS_MINUTES + BREAK_MINUTES;
  const posInCycle = totalMinutes % cycleDuration;

  if (posInCycle < FOCUS_MINUTES) {
    // FASE DE FOCO (25 min): céu limpo e maré recuando suavemente
    const focusRatio = posInCycle / FOCUS_MINUTES;
    tideCycleShift = lerp(12, -48, focusRatio);
    breakWashGlow = 0;
    rainIntensity = lerp(rainIntensity, 0, 0.03);
  } else {
    // FASE DE DESCANSO (5 min): começa a chover e a maré sobe lavando a orla
    const breakRatio = (posInCycle - FOCUS_MINUTES) / BREAK_MINUTES;
    const swellCurve = sin(breakRatio * PI);
    tideCycleShift = lerp(-48, 52, swellCurve);
    breakWashGlow = swellCurve;

    // Envelope suave de entrada e saída da chuva durante os 5 minutos de pausa
    let targetRain = 1.0;
    if (breakRatio < 0.14) {
      targetRain = sin((breakRatio / 0.14) * HALF_PI);
    } else if (breakRatio > 0.86) {
      targetRain = sin(((1 - breakRatio) / 0.14) * HALF_PI);
    }
    rainIntensity = lerp(rainIntensity, constrain(targetRain, 0, 1), 0.04);
  }

  // A areia absorve a umidade da chuva e seca lentamente após o sol voltar
  if (rainIntensity > 0.08) {
    sandRainWetness = min(1.0, sandRainWetness + 0.0025 * rainIntensity);
  } else {
    sandRainWetness = max(0.0, sandRainWetness - 0.0009);
  }

  // Variação de humor do mar em baixíssima frequência ao longo de minutos
  seaMood = noise(elapsedSec * 0.0045 + 17.3);
}

// ----------------------------------------------------------------------------
// 2. TEXTURAS ANALÓGICAS E CONSTRUÇÃO PROCEDURAL DA COSTA
// ----------------------------------------------------------------------------
function drawSafeGraphics(gfx) {
  if (
    gfx &&
    gfx.width > 0 &&
    gfx.height > 0 &&
    gfx.elt &&
    gfx.elt.width > 0 &&
    gfx.elt.height > 0
  ) {
    image(gfx, 0, 0, width, height);
  }
}

function initSandTexture() {
  const safeW = max(1, floor(width));
  const safeH = max(1, floor(height));

  if (sandTextureGraphics) sandTextureGraphics.remove();

  sandTextureGraphics = createGraphics(safeW, safeH);
  sandTextureGraphics.clear();
  sandTextureGraphics.noStroke();

  const grainCount = floor((safeW * safeH) / 130);
  for (let i = 0; i < grainCount; i++) {
    const x = random(safeW);
    const y = random(safeH);
    if (random() > 0.48) {
      sandTextureGraphics.fill(255, 250, 240, 16);
    } else {
      sandTextureGraphics.fill(90, 68, 45, 14);
    }
    sandTextureGraphics.rect(x, y, 2, 2);
  }
}

// Textura de papel de aquarela e granulação analógica aplicada sobre toda a tela
function initPaperGrainTexture() {
  const safeW = max(1, floor(width));
  const safeH = max(1, floor(height));

  if (paperGrainGraphics) paperGrainGraphics.remove();

  paperGrainGraphics = createGraphics(safeW, safeH);
  paperGrainGraphics.clear();

  // Fibras sutis de papel de algodão/aquarela
  const fiberCount = floor((safeW * safeH) / 2800);
  paperGrainGraphics.strokeWeight(1);
  for (let i = 0; i < fiberCount; i++) {
    const fx = random(safeW);
    const fy = random(safeH);
    const fLen = random(8, 28);
    const ang = random() > 0.5 ? random(-0.2, 0.2) : random(HALF_PI - 0.2, HALF_PI + 0.2);
    if (random() > 0.5) {
      paperGrainGraphics.stroke(255, 252, 245, 9);
    } else {
      paperGrainGraphics.stroke(30, 28, 26, 7);
    }
    paperGrainGraphics.line(fx, fy, fx + cos(ang) * fLen, fy + sin(ang) * fLen);
  }

  // Grão fino fotográfico/analógico
  paperGrainGraphics.noStroke();
  const speckCount = floor((safeW * safeH) / 180);
  for (let i = 0; i < speckCount; i++) {
    const gx = random(safeW);
    const gy = random(safeH);
    if (random() > 0.5) {
      paperGrainGraphics.fill(255, 255, 255, 8);
    } else {
      paperGrainGraphics.fill(18, 20, 24, 8);
    }
    paperGrainGraphics.rect(gx, gy, 1.5, 1.5);
  }
}

function buildCoastline() {
  noiseSeed(beachSeed);
  randomSeed(beachSeed);

  rows = [];
  const baseCoastX = width * 0.55;

  for (let y = -STEP_Y * 2; y <= height + STEP_Y * 2; y += STEP_Y) {
    const n1 = noise(y * 0.0022, 10.5) - 0.5;
    const n2 = noise(y * 0.0085, 25.2) - 0.5;
    const offset = n1 * COAST_CURVATURE * 2.2 + n2 * (COAST_CURVATURE * 0.45);
    const shoreX = baseCoastX + offset;

    rows.push({
      y: y,
      baseShoreX: shoreX,
      waveX: shoreX,
      prevWaveX: shoreX,
      secondaryWaveX: shoreX - 45,
      wetMaxX: shoreX + 20,
      foamIntensity: 0
    });
  }

  beachUmbrellas = [];
  palmTrees = [];

  const umbrellaColors = [
    [228, 88, 78],
    [68, 174, 214],
    [238, 196, 68],
    [234, 128, 62],
    [66, 186, 172],
    [224, 126, 162]
  ];

  // Guarda-sóis posicionados acima da zona de maré alta da pausa
  for (let y = 55; y < height - 55; y += random(65, 125)) {
    const rowIdx = constrain(floor(y / STEP_Y), 0, rows.length - 1);
    const safeSandStartX = rows[rowIdx].baseShoreX + BASE_TIDE_RANGE + 72;

    if (safeSandStartX < width - 48) {
      const ux = random(safeSandStartX, min(safeSandStartX + 135, width - 36));
      const uy = y + random(-15, 15);
      beachUmbrellas.push({
        x: ux,
        y: uy,
        radius: random(13, 18),
        col: random(umbrellaColors),
        striped: random() > 0.35,
        angle: random(TWO_PI),
        hasTowel: random() > 0.25,
        towelAngle: random(-0.4, 0.4),
        towelCol: random(umbrellaColors),
        packThreshold: random(0.14, 0.72), // Momento em que o banhista recolhe o guarda-sol na chuva
        presence: 1.0                      // 1 = aberto na praia | 0 = recolhido no descanso
      });
    }
  }

  // Coqueiros ao fundo na orla
  for (let y = 40; y < height - 40; y += random(70, 135)) {
    const rowIdx = constrain(floor(y / STEP_Y), 0, rows.length - 1);
    const deepSandStartX = rows[rowIdx].baseShoreX + BASE_TIDE_RANGE + 145;

    if (deepSandStartX < width - 32) {
      const px = random(deepSandStartX, width - 25);
      const py = y + random(-20, 20);
      palmTrees.push({
        x: px,
        y: py,
        rad: random(21, 31),
        leafCount: floor(random(6, 9)),
        rotOffset: random(TWO_PI),
        swayPhase: random(100)
      });
    }
  }
}

// Inicializa pinceladas impressionistas guiadas por Flow Field (mar e areia)
function initPainterlyStrokes() {
  painterlyStrokes = [];
  const oceanStrokeCount = constrain(floor((width * height) / 2300), 220, 560);

  for (let i = 0; i < oceanStrokeCount; i++) {
    painterlyStrokes.push({
      x: random(width * 0.68),
      y: random(height),
      len: random(16, 44),
      thickness: random(3.5, 9.5),
      shadeShift: random(-18, 22),
      opacityBase: random(18, 42),
      speedFactor: random(0.28, 0.72),
      phase: random(TWO_PI)
    });
  }

  sandStrokes = [];
  const sandStrokeCount = constrain(floor((width * height) / 5200), 90, 240);
  for (let i = 0; i < sandStrokeCount; i++) {
    sandStrokes.push({
      x: random(width * 0.45, width),
      y: random(height),
      len: random(18, 48),
      thickness: random(4, 11),
      angle: random(-0.22, 0.22) + HALF_PI,
      warmShift: random(-12, 12),
      opacityVal: random(14, 28)
    });
  }
}

function initSparkles() {
  seaSparkles = [];
  const count = floor((width * height) / 8500);
  for (let i = 0; i < count; i++) {
    seaSparkles.push({
      x: random(width * 0.65),
      y: random(height),
      phase: random(TWO_PI),
      speed: random(0.025, 0.065),
      maxDiam: random(1.8, 3.8)
    });
  }
}

function initSeagulls() {
  seagulls = [];
  for (let i = 0; i < 5; i++) {
    seagulls.push({
      x: random(width),
      y: random(height),
      vx: random(-0.42, 0.42),
      vy: random(-0.55, -0.22),
      wingPhase: random(TWO_PI),
      birdScale: random(0.75, 1.15)
    });
  }
}

// ----------------------------------------------------------------------------
// 3. FÍSICA DAS ONDAS (RESPIRAÇÃO + HUMOR DO MAR + ANTI-POMODORO)
// ----------------------------------------------------------------------------
function updateWavePhysics() {
  // O humor do mar modula suavemente a amplitude das ondas entre calmaria e maré viva
  const moodScale = map(seaMood, 0.15, 0.85, 0.72, 1.24);
  const currentTideRange = BASE_TIDE_RANGE * constrain(moodScale, 0.68, 1.28);

  // Fase principal calibrada no ritmo respiratório humano (~11,5s por ciclo)
  const breathBaseAngle = (elapsedSec / BREATH_PERIOD_SEC) * TWO_PI;

  for (let i = 0; i < rows.length; i++) {
    let r = rows[i];
    r.prevWaveX = r.waveX;

    const localNoise = noise(r.y * 0.0042, elapsedSec * 0.065);
    const wavePhase = breathBaseAngle + r.y * 0.0055 + localNoise * 3.1;

    // Assimetria respiratória: avança com leveza (~5s) e recua mais devagar (~6.5s)
    const rawSin = sin(wavePhase);
    const shapedWave = rawSin >= 0 ? pow(rawSin, 0.78) : -pow(-rawSin, 1.28);
    const microDetail = (noise(r.y * 0.028, elapsedSec * 0.25) - 0.5) * (20 + seaMood * 14);

    // Soma a linha costeira base + deslocamento do Anti-Pomodoro + onda respiratória
    r.waveX = r.baseShoreX + tideCycleShift + shapedWave * currentTideRange + microDetail;

    // Onda secundária intermediária defasada
    const secPhase = wavePhase - 1.75;
    const secSin = sin(secPhase);
    const secDetail = (noise(r.y * 0.024 + 50, elapsedSec * 0.22) - 0.5) * 20;
    r.secondaryWaveX =
      r.baseShoreX + tideCycleShift - currentTideRange * 0.62 +
      secSin * (currentTideRange * 0.44) + secDetail;

    // Memória da areia molhada: absorve imediatamente o avanço e seca gradualmente
    if (r.waveX > r.wetMaxX) {
      r.wetMaxX = r.waveX;
    } else {
      const dryTarget = max(r.waveX, r.baseShoreX + tideCycleShift - currentTideRange * 0.22);
      r.wetMaxX = lerp(r.wetMaxX, dryTarget, 0.0028);
    }

    const velocity = r.waveX - r.prevWaveX;
    r.foamIntensity = map(constrain(velocity, -1.4, 2.0), -1.4, 2.0, 0.35, 1.0);
  }
}

// ----------------------------------------------------------------------------
// 4. MEMÓRIA NA AREIA: PEGADAS, DESENHOS EFÊMEROS E TESOUROS DA MARÉ
// ----------------------------------------------------------------------------
function initWalker() {
  spawnNewWalker();
}

function spawnNewWalker() {
  const goingDown = random() > 0.5;
  const startY = goingDown ? -20 : height + 20;
  const rowIdx = constrain(floor(constrain(startY, 0, height - 1) / STEP_Y), 0, rows.length - 1);
  const startX = rows[rowIdx].baseShoreX + random(35, 105);

  invisibleWalker = {
    x: startX,
    y: startY,
    dirY: goingDown ? 1 : -1,
    speed: random(0.32, 0.48),
    stepDistance: 0,
    isLeftFoot: true,
    pauseTimer: 0,
    noiseOffset: random(100),
    waitBeforeRespawn: 0
  };
}

function updateAndDrawWalkerFootprints(pal) {
  // Atualiza o caminhante invisível
  if (invisibleWalker) {
    if (invisibleWalker.waitBeforeRespawn > 0) {
      // Não inicia novo passeio enquanto estiver chovendo na praia
      if (rainIntensity < 0.12) {
        invisibleWalker.waitBeforeRespawn -= 1;
        if (invisibleWalker.waitBeforeRespawn <= 0) {
          spawnNewWalker();
        }
      }
    } else if (invisibleWalker.pauseTimer > 0 && rainIntensity < 0.15) {
      // Pausa contemplativa olhando o mar (interrompida se começar a chover)
      invisibleWalker.pauseTimer -= 1;
    } else {
      const rowIdx = constrain(floor(constrain(invisibleWalker.y, 0, height - 1) / STEP_Y), 0, rows.length - 1);
      const targetShoreOffset = 42 + noise(invisibleWalker.y * 0.006, invisibleWalker.noiseOffset) * 85;
      const desiredX = constrain(rows[rowIdx].baseShoreX + targetShoreOffset, rows[rowIdx].waveX + 14, width - 25);

      const prevX = invisibleWalker.x;
      const prevY = invisibleWalker.y;

      // Apressa o passo para sair da praia quando começa a chover
      const rainHurry = 1 + rainIntensity * 1.45;
      invisibleWalker.x = lerp(invisibleWalker.x, desiredX, 0.035);
      invisibleWalker.y += invisibleWalker.dirY * invisibleWalker.speed * rainHurry;

      const moved = sqrt(
        (invisibleWalker.x - prevX) * (invisibleWalker.x - prevX) +
        (invisibleWalker.y - prevY) * (invisibleWalker.y - prevY)
      );
      invisibleWalker.stepDistance += moved;

      // A cada passo (~13px), imprime uma pegada alternada na areia
      if (invisibleWalker.stepDistance >= 13) {
        invisibleWalker.stepDistance = 0;
        const walkAngle = atan2(invisibleWalker.y - prevY, invisibleWalker.x - prevX);
        const sideOffset = invisibleWalker.isLeftFoot ? -3.2 : 3.2;
        const fx = invisibleWalker.x + cos(walkAngle + HALF_PI) * sideOffset;
        const fy = invisibleWalker.y + sin(walkAngle + HALF_PI) * sideOffset;

        // Só deixa pegada se não estiver dentro da água
        if (fx > rows[rowIdx].waveX + 3) {
          footprints.push({
            x: fx,
            y: fy,
            angle: walkAngle,
            isLeft: invisibleWalker.isLeftFoot,
            opacity: 1.0
          });
          if (footprints.length > 140) {
            footprints.shift();
          }
        }

        invisibleWalker.isLeftFoot = !invisibleWalker.isLeftFoot;

        // Pequena chance de parar por alguns segundos para contemplar o mar (só sem chuva)
        if (rainIntensity < 0.12 && random() < 0.045) {
          invisibleWalker.pauseTimer = floor(random(140, 320));
        }
      }

      // Saiu da tela? Aguarda um intervalo sereno antes de outro passeio
      if (invisibleWalker.y < -40 || invisibleWalker.y > height + 40) {
        invisibleWalker.waitBeforeRespawn = floor(random(240, 520));
      }
    }
  }

  // Desenha e dissolve as pegadas conforme o mar, a chuva e o vento passam
  noStroke();
  for (let i = footprints.length - 1; i >= 0; i--) {
    let fp = footprints[i];
    const rowIdx = constrain(floor(constrain(fp.y, 0, height - 1) / STEP_Y), 0, rows.length - 1);

    // Onda passando por cima apaga rapidamente a pegada; a chuva também dissolve o rastro
    if (rows[rowIdx].waveX >= fp.x - 4) {
      fp.opacity -= 0.024;
    } else {
      fp.opacity -= 0.00032 + rainIntensity * 0.0055;
    }

    if (fp.opacity <= 0.01) {
      footprints.splice(i, 1);
      continue;
    }

    const fadeOp = fp.opacity;
    push();
    translate(fp.x, fp.y);
    rotate(fp.angle);

    // Sombra sutil da depressão na areia
    fill(pal.wetSand[0] - 32, pal.wetSand[1] - 32, pal.wetSand[2] - 28, 125 * fadeOp);
    ellipse(-2.5, 0, 4.2, 3.0); // Calcanhar
    ellipse(2.2, 0, 5.2, 3.6);  // Planta do pé

    // Borda iluminada pelo sol na areia deslocada
    fill(pal.drySand[0] + 14, pal.drySand[1] + 12, pal.drySand[2] + 8, 65 * fadeOp);
    ellipse(2.2 + sunShadowVec.dx * 0.06, sunShadowVec.dy * 0.06, 2.5, 1.8);
    pop();
  }
}

// Desenhos efêmeros riscados pelo usuário na areia
function updateAndDrawSandMarks(pal) {
  if (sandMarks.length === 0) return;

  strokeCap(ROUND);
  for (let i = sandMarks.length - 1; i >= 0; i--) {
    let m = sandMarks[i];
    const midX = (m.x1 + m.x2) * 0.5;
    const midY = (m.y1 + m.y2) * 0.5;
    const rowIdx = constrain(floor(constrain(midY, 0, height - 1) / STEP_Y), 0, rows.length - 1);

    // Quando a onda alcança o risco, dissolve-o poeticamente na água; a chuva também lava a areia
    if (rows[rowIdx].waveX >= midX - 5) {
      m.opacity -= 0.018;
      m.weight = min(m.weight + 0.06, 10);
    } else {
      m.opacity -= 0.00018 + rainIntensity * 0.0045;
    }

    if (m.opacity <= 0.01) {
      sandMarks.splice(i, 1);
      continue;
    }

    // Realce de areia deslocada (borda de luz)
    const rimDx = constrain(sunShadowVec.dx * 0.14, -2.5, 2.5);
    const rimDy = constrain(sunShadowVec.dy * 0.14, -2.5, 2.5);
    stroke(pal.drySand[0] + 16, pal.drySand[1] + 14, pal.drySand[2] + 10, 75 * m.opacity);
    strokeWeight(m.weight + 1.6);
    line(m.x1 - rimDx, m.y1 - rimDy, m.x2 - rimDx, m.y2 - rimDy);

    // Sulco cavado na areia (sombra interna)
    stroke(pal.wetSand[0] - 28, pal.wetSand[1] - 28, pal.wetSand[2] - 24, 155 * m.opacity);
    strokeWeight(m.weight);
    line(m.x1, m.y1, m.x2, m.y2);
  }
}

// Conchas, estrelas-do-mar, pedrinhas e algas trazidos e levados pela maré
function initInitialTreasures() {
  beachTreasures = [];
  for (let i = 0; i < 10; i++) {
    spawnTreasureOnShore(true);
  }
  lastTreasureTime = elapsedSec;
}

function spawnTreasureOnShore(initialPlacement) {
  if (rows.length === 0 || beachTreasures.length >= 26) return;

  const ty = random(45, height - 45);
  const rowIdx = constrain(floor(ty / STEP_Y), 0, rows.length - 1);
  const r = rows[rowIdx];

  const tx = initialPlacement
    ? r.baseShoreX + random(-10, 85)
    : r.waveX - random(2, 10);

  const roll = random();
  let kind = 'shell';
  if (roll > 0.78) kind = 'starfish';
  else if (roll > 0.52) kind = 'pebble';
  else if (roll > 0.34) kind = 'seaweed';

  beachTreasures.push({
    x: tx,
    y: ty,
    kind: kind,
    angle: random(TWO_PI),
    itemScale: random(0.75, 1.25),
    opacity: initialPlacement ? 1.0 : 0.05,
    submergedBefore: false,
    wavesSurvived: 0,
    maxWaves: floor(random(3, 8)),
    washingAway: false,
    tintSeed: random()
  });
}

function updateAndDrawTreasures(pal) {
  // Deposita um novo pequeno elemento da maré a cada ~14 segundos
  if (elapsedSec - lastTreasureTime > 14 && beachTreasures.length < 24) {
    spawnTreasureOnShore(false);
    lastTreasureTime = elapsedSec;
  }

  for (let i = beachTreasures.length - 1; i >= 0; i--) {
    let tr = beachTreasures[i];
    const rowIdx = constrain(floor(constrain(tr.y, 0, height - 1) / STEP_Y), 0, rows.length - 1);
    const r = rows[rowIdx];
    const isCovered = r.waveX >= tr.x + 2;

    // Detecta ciclos de onda passando sobre o elemento
    if (isCovered && !tr.submergedBefore) {
      tr.submergedBefore = true;
      tr.wavesSurvived += 1;
      if (tr.wavesSurvived >= tr.maxWaves || breakWashGlow > 0.55) {
        tr.washingAway = true;
      }
    } else if (!isCovered && tr.submergedBefore) {
      tr.submergedBefore = false;
    }

    if (tr.washingAway && isCovered) {
      // Arrastado suavemente de volta para o mar
      tr.x -= 0.45;
      tr.opacity -= 0.022;
    } else if (!tr.washingAway && tr.opacity < 1.0) {
      tr.opacity = min(1.0, tr.opacity + 0.02);
    }

    if (tr.opacity <= 0.01) {
      beachTreasures.splice(i, 1);
      continue;
    }

    const op = tr.opacity * (isCovered ? 0.55 : 0.95);
    push();
    translate(tr.x, tr.y);

    // Sombra suave orientada pelo Relógio de Sol
    const shX = constrain(sunShadowVec.dx * 0.22, -4, 4);
    const shY = constrain(sunShadowVec.dy * 0.22, -4, 4);

    if (tr.kind === 'shell') {
      // Sombra
      noStroke();
      fill(pal.shadowRgb[0], pal.shadowRgb[1], pal.shadowRgb[2], pal.shadowOpacity * 0.7 * op);
      ellipse(shX, shY, 8 * tr.itemScale, 7 * tr.itemScale);

      rotate(tr.angle);
      // Concha perolada/rosada em leque
      const sR = lerp(242, 232, tr.tintSeed);
      const sG = lerp(228, 198, tr.tintSeed);
      const sB = lerp(212, 188, tr.tintSeed);
      fill(sR, sG, sB, 235 * op);
      arc(0, 0, 9.5 * tr.itemScale, 9.5 * tr.itemScale, -PI * 0.85, -PI * 0.15, PIE);
      // Ranhuras delicadas
      stroke(175, 148, 132, 130 * op);
      strokeWeight(0.6);
      for (let a = -PI * 0.75; a <= -PI * 0.25; a += 0.22) {
        line(0, 0, cos(a) * 4.5 * tr.itemScale, sin(a) * 4.5 * tr.itemScale);
      }
    } else if (tr.kind === 'starfish') {
      // Estrela-do-mar desenhada apenas com vertex()
      noStroke();
      fill(pal.shadowRgb[0], pal.shadowRgb[1], pal.shadowRgb[2], pal.shadowOpacity * 0.75 * op);
      push();
      translate(shX, shY);
      rotate(tr.angle);
      drawStarfishShape(7.2 * tr.itemScale);
      pop();

      rotate(tr.angle);
      fill(218, 108, 76, 230 * op);
      drawStarfishShape(7.0 * tr.itemScale);
      fill(242, 152, 114, 170 * op);
      ellipse(0, 0, 3.2 * tr.itemScale, 3.2 * tr.itemScale);
    } else if (tr.kind === 'pebble') {
      noStroke();
      fill(pal.shadowRgb[0], pal.shadowRgb[1], pal.shadowRgb[2], pal.shadowOpacity * 0.65 * op);
      ellipse(shX, shY, 7.5 * tr.itemScale, 5.8 * tr.itemScale);

      rotate(tr.angle);
      const shade = lerp(112, 168, tr.tintSeed);
      fill(shade, shade - 4, shade - 10, 225 * op);
      ellipse(0, 0, 7.2 * tr.itemScale, 5.5 * tr.itemScale);
      fill(255, 252, 245, 55 * op);
      ellipse(-1.2, -0.8, 2.8 * tr.itemScale, 1.8 * tr.itemScale);
    } else {
      // Alga delicada ondulada (apenas vertex)
      rotate(tr.angle);
      noFill();
      stroke(72, 108, 74, 155 * op);
      strokeWeight(1.6 * tr.itemScale);
      beginShape();
      for (let s = -7; s <= 7; s += 2) {
        vertex(s * tr.itemScale, sin(s * 0.55 + tr.tintSeed * 6) * 2.8 * tr.itemScale);
      }
      endShape();
    }
    pop();
  }
}

function drawStarfishShape(outerRad) {
  const innerRad = outerRad * 0.36;
  beginShape();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerRad : innerRad;
    const ang = (TWO_PI / 10) * i - HALF_PI;
    vertex(cos(ang) * rad, sin(ang) * rad);
  }
  endShape(CLOSE);
}

// ----------------------------------------------------------------------------
// 5. CAMADAS DO OCEANO, PINCELADAS IMPRESSIONISTAS E CÂUSTICAS
// ----------------------------------------------------------------------------
function drawSandPainterlyStrokes(pal) {
  strokeCap(ROUND);
  for (let s of sandStrokes) {
    stroke(
      pal.drySand[0] + s.warmShift,
      pal.drySand[1] + s.warmShift * 0.85,
      pal.drySand[2] + s.warmShift * 0.65,
      s.opacityVal
    );
    strokeWeight(s.thickness);
    const dx = cos(s.angle) * s.len * 0.5;
    const dy = sin(s.angle) * s.len * 0.5;
    line(s.x - dx, s.y - dy, s.x + dx, s.y + dy);
  }
}

function drawWetSandZone(pal) {
  noStroke();
  fill(pal.wetSand[0], pal.wetSand[1], pal.wetSand[2], 145);
  beginShape();
  vertex(0, 0);
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].wetMaxX + 9, rows[i].y);
  }
  vertex(0, height);
  endShape(CLOSE);

  fill(pal.wetSand[0] - 12, pal.wetSand[1] - 12, pal.wetSand[2] - 10, 212);
  beginShape();
  vertex(0, 0);
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].wetMaxX, rows[i].y);
  }
  vertex(0, height);
  endShape(CLOSE);
}

function drawOceanLayers(pal) {
  noStroke();
  const moodRange = BASE_TIDE_RANGE * map(seaMood, 0.15, 0.85, 0.72, 1.24);
  const pauseBoost = breakWashGlow * 18; // Brilho poético durante os 5 min de pausa

  // 1. Mar profundo
  fill(pal.deepWater[0], pal.deepWater[1], pal.deepWater[2]);
  beginShape();
  vertex(0, 0);
  for (let i = 0; i < rows.length; i++) {
    const deepEdge =
      rows[i].baseShoreX + tideCycleShift - moodRange * 1.65 +
      (noise(rows[i].y * 0.006, elapsedSec * 0.08) - 0.5) * 45;
    vertex(max(0, deepEdge), rows[i].y);
  }
  vertex(0, height);
  endShape(CLOSE);

  // 2. Profundidade intermediária
  fill(pal.midWater[0] + pauseBoost * 0.4, pal.midWater[1] + pauseBoost * 0.6, pal.midWater[2] + pauseBoost * 0.6, 222);
  beginShape();
  vertex(0, 0);
  for (let i = 0; i < rows.length; i++) {
    const midEdge =
      rows[i].baseShoreX + tideCycleShift - moodRange * 0.75 +
      (noise(rows[i].y * 0.008, elapsedSec * 0.11) - 0.5) * 35;
    vertex(max(0, midEdge), rows[i].y);
  }
  vertex(0, height);
  endShape(CLOSE);

  // 3. Zona rasa (onda secundária)
  fill(pal.shallowWater[0] + pauseBoost * 0.5, pal.shallowWater[1] + pauseBoost * 0.7, pal.shallowWater[2] + pauseBoost * 0.6, 185);
  beginShape();
  vertex(0, 0);
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].secondaryWaveX, rows[i].y);
  }
  vertex(0, height);
  endShape(CLOSE);

  // 4. Lâmina translúcida na areia (Swash)
  fill(
    pal.shallowWater[0] + 18 + pauseBoost * 0.6,
    pal.shallowWater[1] + 22 + pauseBoost * 0.6,
    pal.shallowWater[2] + 16 + pauseBoost * 0.5,
    142
  );
  beginShape();
  vertex(0, 0);
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].waveX, rows[i].y);
  }
  vertex(0, height);
  endShape(CLOSE);

  // 5. Ondulações suaves em alto-mar
  noFill();
  for (let band = 1; band <= 4; band++) {
    const bandDrift = (elapsedSec * 14 + band * 85) % 340;
    const waveOpacity = map(bandDrift, 0, 340, 8, 56 + seaMood * 18);
    stroke(pal.foam[0], pal.foam[1], pal.foam[2], waveOpacity);
    strokeWeight(2.0);

    beginShape();
    for (let i = 0; i < rows.length; i += 2) {
      const r = rows[i];
      const n = (noise(r.y * 0.009, band * 10 + elapsedSec * 0.09) - 0.5) * 38;
      const wx = r.baseShoreX + tideCycleShift - 380 + bandDrift + n;
      if (wx < r.secondaryWaveX - 15) {
        vertex(wx, r.y);
      }
    }
    endShape();
  }
}

// Pinceladas impressionistas que fluem conforme o Flow Field do oceano
function updateAndDrawOceanStrokes(pal) {
  strokeCap(ROUND);

  for (let s of painterlyStrokes) {
    const rowIdx = constrain(floor(constrain(s.y, 0, height - 1) / STEP_Y), 0, rows.length - 1);
    const r = rows[rowIdx];

    // Direção do campo de fluxo (Perlin Noise) acompanhando a corrente costeira
    const flowNoise = noise(s.x * 0.0045, s.y * 0.0045, elapsedSec * 0.08);
    const flowAngle = HALF_PI + (flowNoise - 0.5) * 1.15;

    // Movimento lento e orgânico das pinceladas na água
    const wavePush = (r.waveX - r.prevWaveX) * 0.35;
    s.x += cos(flowAngle) * s.speedFactor * 0.4 + wavePush;
    s.y += sin(flowAngle) * s.speedFactor * 0.45;

    // Mantém a pincelada dentro da área oceânica
    if (s.y > height + 30) s.y = -25;
    if (s.y < -30) s.y = height + 25;
    if (s.x > r.waveX - 10) {
      s.x = random(0, max(20, r.baseShoreX - 120));
      s.y = random(height);
    }
    if (s.x < -30) {
      s.x = max(10, r.secondaryWaveX - random(30, 220));
    }

    // Escolhe a cor da pincelada conforme a profundidade relativa à linha d'água
    const distFromShore = r.waveX - s.x;
    let baseCol;
    if (distFromShore < 95) {
      baseCol = pal.shallowWater;
    } else if (distFromShore < 210) {
      baseCol = pal.midWater;
    } else {
      baseCol = pal.deepWater;
    }

    const pulse = 0.7 + 0.3 * sin(elapsedSec * 0.8 + s.phase);
    const strokeOp = s.opacityBase * pulse;

    stroke(
      constrain(baseCol[0] + s.shadeShift, 0, 255),
      constrain(baseCol[1] + s.shadeShift * 1.05, 0, 255),
      constrain(baseCol[2] + s.shadeShift * 0.9, 0, 255),
      strokeOp
    );
    strokeWeight(s.thickness);

    const dx = cos(flowAngle) * s.len * 0.5;
    const dy = sin(flowAngle) * s.len * 0.5;
    line(s.x - dx, s.y - dy, s.x + dx, s.y + dy);
  }
}

// Redes de luz refratada (Câusticas) dançando na água rasa
function drawWaterCaustics(pal) {
  // Câusticas suavizam sob céu nublado de chuva e brilham em mar calmo
  const calmBonus = map(seaMood, 0.2, 0.8, 1.25, 0.72);
  const skyClarity = 1 - rainIntensity * 0.82;
  const strength = pal.causticStrength * calmBonus * skyClarity;
  const baseOp = constrain(42 * strength, 4, 75);
  if (baseOp < 5) return;

  noFill();
  const ribbons = 10;

  for (let b = 0; b < ribbons; b++) {
    const depthOffset = 22 + b * 24;
    const ribbonOp = baseOp * map(b, 0, ribbons - 1, 1.0, 0.25);

    stroke(pal.caustic[0], pal.caustic[1], pal.caustic[2], ribbonOp);
    strokeWeight(1.3 + (b % 2) * 0.5);

    beginShape();
    for (let i = 0; i < rows.length; i += 2) {
      const r = rows[i];
      const cellWaveA = sin(r.y * 0.045 + elapsedSec * 1.35 + b * 1.9);
      const cellWaveB = cos(r.y * 0.028 - elapsedSec * 0.95 + b * 2.7);
      const nWarp = (noise(r.y * 0.015, b * 3.1 + elapsedSec * 0.22) - 0.5) * 32;
      const cx = r.waveX - depthOffset + (cellWaveA * 10 + cellWaveB * 8) + nWarp;

      if (cx > 0 && cx < r.waveX - 8) {
        vertex(cx, r.y);
      }
    }
    endShape();
  }
}

function drawFoamAndWash(pal) {
  noFill();
  const pauseFoamBoost = breakWashGlow * 35;

  // Espuma da onda secundária
  stroke(pal.foam[0], pal.foam[1], pal.foam[2], 112 + pauseFoamBoost * 0.5);
  strokeWeight(3.4);
  beginShape();
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].secondaryWaveX, rows[i].y);
  }
  endShape();

  // Base difusa da espuma principal
  stroke(pal.foam[0], pal.foam[1], pal.foam[2], 108 + pauseFoamBoost * 0.6);
  strokeWeight(9.5);
  beginShape();
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].waveX - 3, rows[i].y);
  }
  endShape();

  // Crista brilhante da espuma principal
  stroke(pal.foam[0], pal.foam[1], pal.foam[2], min(255, 232 + pauseFoamBoost));
  strokeWeight(3.2);
  beginShape();
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].waveX, rows[i].y);
  }
  endShape();

  // Rendilhado de espuma orgânica (bolhas)
  noStroke();
  const foamThreshold = map(seaMood, 0.2, 0.8, 0.48, 0.36);
  for (let i = 0; i < rows.length; i += 2) {
    const r = rows[i];
    const foamPatchNoise = noise(r.y * 0.04, elapsedSec * 0.35);
    if (foamPatchNoise > foamThreshold) {
      const bubbleOpacity = map(foamPatchNoise, foamThreshold, 1, 38, 195) * r.foamIntensity;
      fill(pal.foam[0], pal.foam[1], pal.foam[2], bubbleOpacity);
      const offsetInside = noise(r.y * 0.1, elapsedSec * 0.2) * 19 + 3;
      const diameter = map(foamPatchNoise, foamThreshold, 1, 3, 9.5);
      ellipse(r.waveX - offsetInside, r.y, diameter * 1.4, diameter * 0.9);
    }
  }

  // Brilho sutil na borda da areia molhada
  noFill();
  stroke(pal.foam[0], pal.foam[1], pal.foam[2], 46);
  strokeWeight(1.2);
  beginShape();
  for (let i = 0; i < rows.length; i++) {
    vertex(rows[i].wetMaxX, rows[i].y);
  }
  endShape();
}

function drawWaterSparklesAndRipples(pal) {
  noStroke();
  const skyClarity = 1 - rainIntensity * 0.88;
  const calmSparkleBoost = map(seaMood, 0.2, 0.8, 1.25, 0.8) * skyClarity;

  if (calmSparkleBoost > 0.08) {
    for (let s of seaSparkles) {
      s.phase += s.speed;
      const rowIdx = constrain(floor(constrain(s.y, 0, height - 1) / STEP_Y), 0, rows.length - 1);
      if (s.x < rows[rowIdx].waveX - 12) {
        const twinkle = sin(s.phase);
        if (twinkle > 0.2) {
          const sparkleOpacity = constrain(map(twinkle, 0.2, 1, 0, 210) * calmSparkleBoost, 0, 245);
          const sz = map(twinkle, 0.2, 1, 1, s.maxDiam);
          fill(pal.sparkle[0], pal.sparkle[1], pal.sparkle[2], sparkleOpacity);
          ellipse(s.x, s.y, sz, sz);
        }
      } else {
        s.x = random(max(10, rows[rowIdx].waveX * 0.85));
      }
    }
  }

  // Ondulações concêntricas interativas ao mover/arrastar sobre a água
  noFill();
  for (let i = interactiveRipples.length - 1; i >= 0; i--) {
    let rp = interactiveRipples[i];
    rp.radius += rp.speed;
    rp.opacity -= 3.2;

    if (rp.opacity <= 0) {
      interactiveRipples.splice(i, 1);
    } else {
      stroke(pal.foam[0], pal.foam[1], pal.foam[2], rp.opacity);
      strokeWeight(1.6);
      ellipse(rp.x, rp.y, rp.radius * 2, rp.radius * 2);

      if (rp.radius > 10) {
        stroke(pal.foam[0], pal.foam[1], pal.foam[2], rp.opacity * 0.5);
        strokeWeight(1);
        ellipse(rp.x, rp.y, rp.radius * 1.35, rp.radius * 1.35);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 6. ELEMENTOS COSTEIROS (COM SOMBRAS DE RELÓGIO DE SOL) E GAIVOTAS
// ----------------------------------------------------------------------------
function drawBeachDecorations(pal) {
  const shOp = pal.shadowOpacity * sunShadowVec.intensity;

  // 1. Guarda-sóis e esteiras (recolhem-se suavemente um a um quando começa a chover)
  for (let u of beachUmbrellas) {
    const shouldLeave = rainIntensity > u.packThreshold;
    const targetPresence = shouldLeave ? 0.0 : 1.0;
    u.presence = lerp(u.presence, targetPresence, shouldLeave ? 0.032 : 0.018);

    if (u.presence < 0.02) continue;

    const pScale = u.presence;
    const curRadius = u.radius * (0.35 + 0.65 * pScale);

    push();
    translate(u.x, u.y);

    if (u.hasTowel) {
      push();
      rotate(u.towelAngle);
      noStroke();
      fill(pal.shadowRgb[0], pal.shadowRgb[1], pal.shadowRgb[2], shOp * 0.45 * pScale);
      rect(-14 + sunShadowVec.dx * 0.14, 4 + sunShadowVec.dy * 0.14, 18, 10, 2);
      fill(u.towelCol[0], u.towelCol[1], u.towelCol[2], 228 * pScale);
      rect(-15, 3, 18, 10, 2);
      fill(255, 255, 255, 155 * pScale);
      rect(-13, 3, 3, 10);
      rect(-3, 3, 3, 10);
      pop();
    }

    // Sombra do guarda-sol guiada pelo Relógio de Sol
    noStroke();
    fill(pal.shadowRgb[0], pal.shadowRgb[1], pal.shadowRgb[2], shOp * pScale);
    ellipse(sunShadowVec.dx * 0.72, sunShadowVec.dy * 0.72, curRadius * 2.08, curRadius * 2.08);

    // Guarda-sol balança levemente mais com o vento antes de ser fechado
    const rainWindSway = (0.025 + rainIntensity * 0.06) * sin(elapsedSec * (0.7 + rainIntensity * 1.4) + u.x);
    rotate(u.angle + rainWindSway);
    const segments = 8;
    const stepAngle = TWO_PI / segments;

    for (let s = 0; s < segments; s++) {
      if (u.striped && s % 2 === 1) {
        fill(248, 248, 244, 255 * pScale);
      } else {
        fill(u.col[0], u.col[1], u.col[2], 255 * pScale);
      }
      arc(0, 0, curRadius * 2, curRadius * 2, s * stepAngle, (s + 1) * stepAngle, PIE);
    }

    fill(255, 255, 255, 215 * pScale);
    ellipse(0, 0, 3.5 * pScale, 3.5 * pScale);
    pop();
  }

  // 2. Coqueiros com sombras móveis e vento intensificado na chuva
  for (let p of palmTrees) {
    const windStrength = 1 + rainIntensity * 1.85;
    const breeze = sin(elapsedSec * (1.15 + rainIntensity * 1.1) + p.swayPhase) * 0.075 * windStrength;

    // Sombra do coqueiro projetada conforme o Relógio de Sol
    push();
    translate(p.x + sunShadowVec.dx * 1.15, p.y + sunShadowVec.dy * 1.15);
    rotate(p.rotOffset + breeze);
    noStroke();
    fill(pal.shadowRgb[0], pal.shadowRgb[1], pal.shadowRgb[2], shOp * 0.78);
    for (let i = 0; i < p.leafCount; i++) {
      push();
      rotate((TWO_PI / p.leafCount) * i);
      ellipse(p.rad * 0.5, 0, p.rad, 7.5);
      pop();
    }
    pop();

    // Copa do coqueiro
    push();
    translate(p.x, p.y);
    rotate(p.rotOffset + breeze);
    noStroke();

    for (let i = 0; i < p.leafCount; i++) {
      push();
      rotate((TWO_PI / p.leafCount) * i);
      if (i % 2 === 0) {
        fill(36, 118, 74);
      } else {
        fill(50, 142, 86);
      }
      ellipse(p.rad * 0.5, 0, p.rad, 8);

      stroke(78, 168, 112, 145);
      strokeWeight(0.9);
      line(0, 0, p.rad * 0.88, 0);
      noStroke();
      pop();
    }

    fill(92, 64, 40);
    ellipse(0, 0, 5.5, 5.5);
    pop();
  }
}

function drawSeagulls(pal) {
  // Gaivotas buscam abrigo quando a chuva se intensifica
  const birdVisibility = constrain(1 - rainIntensity * 1.15, 0, 1);
  if (birdVisibility <= 0.02) return;

  noFill();
  for (let b of seagulls) {
    b.x += b.vx + sin(elapsedSec * 0.9 + b.wingPhase) * 0.14;
    b.y += b.vy * (1 + rainIntensity * 0.9);
    b.wingPhase += 0.11;

    if (b.y < -30) {
      b.y = height + 25;
      b.x = random(width * 0.2, width * 0.85);
    }
    if (b.x < -30) b.x = width + 25;
    if (b.x > width + 30) b.x = -25;

    const flap = sin(b.wingPhase) * 2.5;
    const birdAngle = atan2(b.vy, b.vx) + HALF_PI;

    // Sombra distante no chão acompanhando o Relógio de Sol
    push();
    translate(b.x + sunShadowVec.dx * 1.4, b.y + sunShadowVec.dy * 1.4 + 10);
    rotate(birdAngle);
    scale(b.birdScale);
    stroke(pal.shadowRgb[0], pal.shadowRgb[1], pal.shadowRgb[2], 32 * birdVisibility * sunShadowVec.intensity);
    strokeWeight(1.5);
    beginShape();
    vertex(-6, flap * 0.3);
    vertex(-3, -1.2);
    vertex(0, 0);
    vertex(3, -1.2);
    vertex(6, flap * 0.3);
    endShape();
    pop();

    // Corpo e asas da gaivota
    push();
    translate(b.x, b.y);
    rotate(birdAngle);
    scale(b.birdScale);
    stroke(250, 252, 255, 225 * birdVisibility);
    strokeWeight(1.8);
    beginShape();
    vertex(-6, flap * 0.4);
    vertex(-3, -1.6);
    vertex(0, 0);
    vertex(3, -1.6);
    vertex(6, flap * 0.4);
    endShape();
    pop();
  }
}

// ----------------------------------------------------------------------------
// 6B. SISTEMA DE CHUVA CONTEMPLATIVA (DESCANSO ANTI-POMODORO)
// ----------------------------------------------------------------------------
function initRainSystem() {
  rainDrops = [];
  rainRipples = [];
  rainSplashes = [];
  rainClouds = [];

  const dropCount = constrain(floor((width * height) / 6200), 95, 230);
  for (let i = 0; i < dropCount; i++) {
    const depth = random(0.35, 1.0);
    rainDrops.push({
      x: random(width),
      y: random(height),
      z: depth,
      len: lerp(9, 22, depth),
      vx: -lerp(1.4, 3.2, depth),
      vy: lerp(8.5, 17.5, depth)
    });
  }

  for (let i = 0; i < 6; i++) {
    rainClouds.push({
      x: random(width),
      y: random(height),
      radX: random(width * 0.28, width * 0.52),
      radY: random(height * 0.24, height * 0.48),
      vx: random(-0.45, -0.18),
      vy: random(0.12, 0.32),
      op: random(16, 32)
    });
  }
}

// Pingos da chuva atingindo a areia (pequenas marcas úmidas efêmeras)
function updateAndDrawRainSplashes(pal) {
  if (rainIntensity > 0.04 && rows.length > 0) {
    const spawns = floor(rainIntensity * 5) + (random() < rainIntensity ? 1 : 0);
    for (let s = 0; s < spawns; s++) {
      const sy = random(height);
      const rowIdx = constrain(floor(constrain(sy, 0, height - 1) / STEP_Y), 0, rows.length - 1);
      const minSandX = rows[rowIdx].waveX + 4;
      if (minSandX < width - 4) {
        rainSplashes.push({
          x: random(minSandX, width),
          y: sy,
          diam: random(2.2, 4.8),
          opacity: random(0.55, 0.95) * rainIntensity
        });
      }
    }
    if (rainSplashes.length > 180) {
      rainSplashes.splice(0, rainSplashes.length - 180);
    }
  }

  noStroke();
  for (let i = rainSplashes.length - 1; i >= 0; i--) {
    let sp = rainSplashes[i];
    sp.opacity -= 0.022;
    if (sp.opacity <= 0.01) {
      rainSplashes.splice(i, 1);
    } else {
      fill(pal.wetSand[0] - 28, pal.wetSand[1] - 28, pal.wetSand[2] - 24, 140 * sp.opacity);
      ellipse(sp.x, sp.y, sp.diam, sp.diam);
      fill(pal.foam[0], pal.foam[1], pal.foam[2], 70 * sp.opacity);
      ellipse(sp.x, sp.y, sp.diam * 0.45, sp.diam * 0.45);
    }
  }
}

// Anéis concêntricos dos pingos de chuva caindo sobre a superfície do mar
function updateAndDrawRainRipples(pal) {
  if (rainIntensity > 0.04 && rows.length > 0) {
    const spawns = floor(rainIntensity * 4) + (random() < rainIntensity * 0.8 ? 1 : 0);
    for (let s = 0; s < spawns; s++) {
      const ry = random(height);
      const rowIdx = constrain(floor(constrain(ry, 0, height - 1) / STEP_Y), 0, rows.length - 1);
      const maxWaterX = rows[rowIdx].waveX - 6;
      if (maxWaterX > 8) {
        rainRipples.push({
          x: random(4, maxWaterX),
          y: ry,
          radius: 1.2,
          maxRadius: random(9, 20),
          speed: random(0.45, 0.82),
          opacity: random(115, 185) * rainIntensity
        });
      }
    }
    if (rainRipples.length > 150) {
      rainRipples.splice(0, rainRipples.length - 150);
    }
  }

  noFill();
  for (let i = rainRipples.length - 1; i >= 0; i--) {
    let rr = rainRipples[i];
    rr.radius += rr.speed;
    rr.opacity -= 4.2;

    if (rr.opacity <= 0 || rr.radius >= rr.maxRadius) {
      rainRipples.splice(i, 1);
    } else {
      stroke(pal.foam[0], pal.foam[1], pal.foam[2], rr.opacity);
      strokeWeight(1.1);
      ellipse(rr.x, rr.y, rr.radius * 2, rr.radius * 2);

      if (rr.radius > 5) {
        stroke(pal.foam[0], pal.foam[1], pal.foam[2], rr.opacity * 0.45);
        strokeWeight(0.8);
        ellipse(rr.x, rr.y, rr.radius * 1.15, rr.radius * 1.15);
      }
    }
  }
}

// Nuvens sombreadas, véu nublado e traços diagonais das gotas caindo do alto
function updateAndDrawRainAtmosphere(pal) {
  if (rainIntensity <= 0.01) return;

  // 1. Sombras suaves de nuvens carregadas deslizando sobre a costa
  noStroke();
  for (let c of rainClouds) {
    c.x += c.vx * (1 + rainIntensity * 1.2);
    c.y += c.vy * (1 + rainIntensity * 1.2);

    if (c.x < -c.radX) c.x = width + c.radX * 0.8;
    if (c.y > height + c.radY) c.y = -c.radY * 0.8;

    fill(18, 28, 44, c.op * rainIntensity);
    ellipse(c.x, c.y, c.radX, c.radY);
    fill(18, 28, 44, c.op * 0.55 * rainIntensity);
    ellipse(c.x + c.radX * 0.14, c.y - c.radY * 0.08, c.radX * 0.75, c.radY * 0.72);
  }

  // 2. Véu atmosférico frio/acinzentado típico de chuva na praia
  fill(26, 40, 58, rainIntensity * 54);
  rect(0, 0, width, height);

  // 3. Traços finos de chuva caindo com leve inclinação do vento costeiro
  const activeDrops = floor(rainDrops.length * rainIntensity);
  strokeCap(ROUND);
  for (let i = 0; i < activeDrops; i++) {
    let d = rainDrops[i];
    d.x += d.vx;
    d.y += d.vy;

    if (d.y > height + 30) {
      d.y = random(-40, -5);
      d.x = random(width + 80);
    }
    if (d.x < -30) {
      d.x = width + random(10, 60);
    }

    const dropOp = (32 + d.z * 78) * rainIntensity;
    stroke(pal.foam[0], pal.foam[1], pal.foam[2], dropOp);
    strokeWeight(0.8 + d.z * 0.7);
    line(d.x, d.y, d.x + d.vx * 1.25, d.y + d.vy * 1.25);
  }
}

// ----------------------------------------------------------------------------
// 7. INTERAÇÕES SUTIS (ÁGUA E AREIA) & REDIMENSIONAMENTO
// ----------------------------------------------------------------------------
function mouseMoved() {
  if (frameCount % 5 === 0) {
    spawnRippleAt(mouseX, mouseY);
  }
}

function mouseDragged() {
  if (rows.length === 0) return;

  const rowIdx = constrain(floor(constrain(mouseY, 0, height - 1) / STEP_Y), 0, rows.length - 1);
  if (mouseX <= rows[rowIdx].waveX) {
    // Arrastar na ÁGUA cria ondulações concêntricas
    if (frameCount % 3 === 0) {
      spawnRippleAt(mouseX, mouseY);
    }
  } else {
    // Arrastar na AREIA risca desenhos efêmeros que o mar apaga
    const movedDist = sqrt(
      (mouseX - pmouseX) * (mouseX - pmouseX) +
      (mouseY - pmouseY) * (mouseY - pmouseY)
    );
    if (movedDist > 1.5 && movedDist < 85) {
      sandMarks.push({
        x1: pmouseX,
        y1: pmouseY,
        x2: mouseX,
        y2: mouseY,
        opacity: 1.0,
        weight: random(3.2, 4.8)
      });
      if (sandMarks.length > 480) {
        sandMarks.shift();
      }
    }
  }
}

function doubleClicked() {
  beachSeed = floor(random(1000, 9999));
  sandMarks = [];
  footprints = [];
  buildCoastline();
  initPainterlyStrokes();
  initWalker();
  initInitialTreasures();
}

function spawnRippleAt(x, y) {
  if (rows.length === 0) return;
  const rowIdx = constrain(floor(constrain(y, 0, height - 1) / STEP_Y), 0, rows.length - 1);
  if (x <= rows[rowIdx].waveX) {
    interactiveRipples.push({
      x: x,
      y: y,
      radius: 2,
      speed: random(0.8, 1.35),
      opacity: 185
    });
  }
}

function windowResized() {
  if (windowWidth <= 0 || windowHeight <= 0) return;
  resizeCanvas(max(1, windowWidth), max(1, windowHeight), true);
  initSandTexture();
  initPaperGrainTexture();
  buildCoastline();
  initPainterlyStrokes();
  initSparkles();
  initRainSystem();
}