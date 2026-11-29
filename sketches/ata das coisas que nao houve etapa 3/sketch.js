// ATA DAS COISAS QUE NÃO HOUVE — Entrega 3: o direito de não apagar
// Paulo Vitor Couto Doederlein, 2026
// Um cartório algorítmico registra decisões e alternativas recusadas. O próprio
// sistema detecta seu hábito dominante, rasura atos e promove outros futuros.

const CELL = 34;
const INITIAL_WITNESSES = 32;
const MAX_WITNESSES = 120;
const MAX_RECORDS = 180;
const REVISION_INTERVAL = 540;
const DIRECTION_BINS = 8;
const FIRST_RESPONSE_STEPS = 42;
const HEADER_HEIGHT = 78;

let witnesses = [];
let records = [];
let annotations = [];
let fieldX = null;
let fieldY = null;
let nextFieldX = null;
let nextFieldY = null;
let fieldCols = 0;
let fieldRows = 0;
let archiveLayer = null;
let archiveSeed = 0;
let nextRecordId = 1;
let epoch = 1;
let revisionClock = 0;
let activeRevision = null;
let paused = false;
let bgColor = null;
let runtimeError = '';
let hiddenX = null;
let hiddenY = null;
let nextHiddenX = null;
let nextHiddenY = null;
let viewMode = 1;
let selectedId = 0;
let nextLineage = 1;
let totalRedactions = 0;
let simTick = 0;
let accumulator = 0;
// O histórico não é a janela de desenho: atos antigos continuam consultáveis.
const SESSION_LIMIT = 6000;
let ledger = new Map();
let audits = [];
let pendingReplies = 0;
let responseCase = null;
let controls = [];
let notice = '';
let sessionFull = false;
let focusTransform = null;
let chapter = 'PROTOCOLO';
let chapterReason = 'Amostra em formação';
let lastAuditTick = -1000;
let reducedMotion = false;
let showHelp = false;
let labelBoxes = [];
let audioContext = null;
let audioMaster = null;
let soundEnabled = false;
let soundLevel = 0.12;
let lastSoundTime = -1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  frameRate(60);
  bgColor = color(7, 14, 17);
  archiveSeed = floor(random(1000000));
  restartArchive();
  reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  describe('Cartório de caminhos e alternativas: clique para examinar um ato, C para contestar, 1 a 3 para revelar memórias.');
}

function restartArchive() {
  randomSeed(archiveSeed);
  witnesses = [];
  records = [];
  annotations = [];
  nextRecordId = 1;
  epoch = 1;
  revisionClock = 0;
  activeRevision = null;
  selectedId = 0;
  nextLineage = 1;
  totalRedactions = 0;
  simTick = 0;
  accumulator = 0;
  runtimeError = '';
  ledger = new Map();
  audits = [];
  pendingReplies = 0;
  viewMode = 1;
  responseCase = null;
  notice = '';
  sessionFull = false;
  chapter = 'PROTOCOLO';
  chapterReason = 'Amostra em formação';
  lastAuditTick = -1000;
  paused = false;
  initializeField();
  initializeArchiveLayer();

  for (let i = 0; i < INITIAL_WITNESSES; i += 1) {
    spawnEdgeWitness(false, i);
  }
  for (let i = 0; i < 7; i += 1) {
    spawnEdgeWitness(true, i + INITIAL_WITNESSES);
  }
}

function initializeField() {
  fieldCols = max(3, ceil(width / CELL));
  fieldRows = max(3, ceil(height / CELL));
  const count = fieldCols * fieldRows;
  fieldX = new Float32Array(count);
  fieldY = new Float32Array(count);
  nextFieldX = new Float32Array(count);
  nextFieldY = new Float32Array(count);
  hiddenX = new Float32Array(count);
  hiddenY = new Float32Array(count);
  nextHiddenX = new Float32Array(count);
  nextHiddenY = new Float32Array(count);

  // Tendência inicial determinística: complexidade sem recorrer a noise().
  for (let gy = 0; gy < fieldRows; gy += 1) {
    for (let gx = 0; gx < fieldCols; gx += 1) {
      const index = gx + gy * fieldCols;
      const phase = gx * 0.43 + gy * 0.67 + archiveSeed * 0.0007;
      fieldX[index] = cos(phase) * 0.018;
      fieldY[index] = sin(phase * 1.21) * 0.018;
    }
  }
}

function initializeArchiveLayer() {
  if (archiveLayer !== null) archiveLayer.remove();
  archiveLayer = createGraphics(width, height);
  archiveLayer.pixelDensity(1);
  archiveLayer.background(7, 14, 17);
  archiveLayer.strokeCap(SQUARE);
  archiveLayer.textFont('monospace');
}

function makeWitness(x, y, heading, rejected, originId, lineage = 0) {
  return {
    x: x,
    y: y,
    px: x,
    py: y,
    vx: cos(heading) * random(1.0, 1.5),
    vy: sin(heading) * random(1.0, 1.5),
    rejected: rejected,
    originId: originId,
    lineage: lineage || nextLineage++,
    parentX: x,
    parentY: y,
    age: 0,
    maxAge: rejected ? floor(random(850, 1450)) : floor(random(1000, 1800)),
    phase: random(TWO_PI),
    recordTimer: rejected ? floor(random(190, 320)) : floor(random(150, 270)),
    tickOffset: floor(random(18)),
    lineWidth: rejected ? random(0.65, 1.0) : random(0.8, 1.35)
  };
}

function spawnEdgeWitness(rejected, indexHint) {
  const side = indexHint % 4;
  let x = 0;
  let y = 0;
  const focusX = width * 0.5 + random(-width * 0.12, width * 0.12);
  const focusY = height * 0.5 + random(-height * 0.14, height * 0.14);

  if (side === 0) {
    x = -12;
    y = random(height * 0.08, height * 0.92);
  } else if (side === 1) {
    x = width + 12;
    y = random(height * 0.08, height * 0.92);
  } else if (side === 2) {
    x = random(width * 0.08, width * 0.92);
    y = -12;
  } else {
    x = random(width * 0.08, width * 0.92);
    y = height + 12;
  }

  let heading = atan2(focusY - y, focusX - x);
  if (rejected) {
    heading += random(-0.42, 0.42);
  }
  witnesses.push(makeWitness(x, y, heading, rejected, 0));
}

function draw() {
  background(bgColor);
  try {
    // Passo fixo: mesma dinâmica em telas com taxas de atualização diferentes.
    // Ao voltar de uma aba suspensa, não executamos minutos de uma só vez.
    if (!paused && !sessionFull && !showHelp) accumulator += Math.min(deltaTime, 100) * (reducedMotion ? 0.3 : 1);
    while (!paused && !sessionFull && accumulator >= 1000 / 60) {
      accumulator -= 1000 / 60;
      simTick += 1;
      updateChapter();
      fadeArchiveLayer();
      diffuseField();
      updateWitnesses();
      updateRecords();
      updateAnnotations();
      revisionClock += 1;
      if (revisionClock >= REVISION_INTERVAL) {
        reviseDominantHabit();
        revisionClock = 0;
      }
    }

    image(archiveLayer, 0, 0);
    drawDocumentGrid();
    if (viewMode !== 1) drawMemoryMap();
    if (selectedId) {
      noStroke(); fill(7, 14, 17, 235); rect(0, HEADER_HEIGHT, width, height - HEADER_HEIGHT);
    }
    focusTransform = investigationTransform();
    labelBoxes = [];
    drawGenealogy();
    drawRecords();
    drawResponse();
    drawAnnotations();
    controls = [];
    drawInterface();
    drawDossier();
    if (showHelp) drawWelcome();
  } catch (error) {
    if (!runtimeError) console.error('Falha interna do arquivo:', error);
    runtimeError = String(error && error.message ? error.message : error);
    paused = true;
  }

  if (runtimeError !== '') {
    noStroke();
    fill(255, 91, 76);
    textFont('monospace');
    textSize(12);
    textAlign(LEFT, TOP);
    text('ERRO INTERNO: ' + runtimeError, 18, HEADER_HEIGHT + 12, width - 36);
  }
}

function fadeArchiveLayer() {
  // Alpha inteiro a cada quatro passos evita resíduos de arredondamento
  // acumularem fios indefinidamente no canvas de 8 bits por canal.
  if (simTick % 4 !== 0) return;
  archiveLayer.noStroke();
  archiveLayer.fill(7, 14, 17, 5);
  archiveLayer.rect(0, 0, width, height);
}

function diffuseField() {
  for (let gy = 0; gy < fieldRows; gy += 1) {
    for (let gx = 0; gx < fieldCols; gx += 1) {
      const index = gx + gy * fieldCols;
      let totalX = fieldX[index] * 2;
      let totalY = fieldY[index] * 2;
      let weight = 2;
      if (gx > 0) {
        totalX += fieldX[index - 1];
        totalY += fieldY[index - 1];
        weight += 1;
      }
      if (gx < fieldCols - 1) {
        totalX += fieldX[index + 1];
        totalY += fieldY[index + 1];
        weight += 1;
      }
      if (gy > 0) {
        totalX += fieldX[index - fieldCols];
        totalY += fieldY[index - fieldCols];
        weight += 1;
      }
      if (gy < fieldRows - 1) {
        totalX += fieldX[index + fieldCols];
        totalY += fieldY[index + fieldCols];
        weight += 1;
      }
      nextFieldX[index] = totalX / weight * 0.994;
      nextFieldY[index] = totalY / weight * 0.994;
      let hx = hiddenX[index] * 2;
      let hy = hiddenY[index] * 2;
      for (const neighbor of [gx > 0 ? index - 1 : -1, gx < fieldCols - 1 ? index + 1 : -1, gy > 0 ? index - fieldCols : -1, gy < fieldRows - 1 ? index + fieldCols : -1]) {
        if (neighbor >= 0) { hx += hiddenX[neighbor]; hy += hiddenY[neighbor]; }
      }
      // A memória clandestina esquece mais devagar que a oficial.
      nextHiddenX[index] = hx / weight * 0.998;
      nextHiddenY[index] = hy / weight * 0.998;
    }
  }
  const swapX = fieldX;
  const swapY = fieldY;
  fieldX = nextFieldX;
  fieldY = nextFieldY;
  nextFieldX = swapX;
  nextFieldY = swapY;
  const swapHX = hiddenX;
  const swapHY = hiddenY;
  hiddenX = nextHiddenX;
  hiddenY = nextHiddenY;
  nextHiddenX = swapHX;
  nextHiddenY = swapHY;
}

function updateWitnesses() {
  const newborns = [];
  for (let i = witnesses.length - 1; i >= 0; i -= 1) {
    const witness = witnesses[i];
    witness.px = witness.x;
    witness.py = witness.y;
    const memory = sampleField(witness.x, witness.y);
    witness.vx += memory.x * (witness.rejected ? 0.048 : 0.072);
    witness.vy += memory.y * (witness.rejected ? 0.048 : 0.072);

    const speed = sqrt(witness.vx * witness.vx + witness.vy * witness.vy) + 0.0001;
    const normalX = -witness.vy / speed;
    const normalY = witness.vx / speed;
    const hesitation = sin(witness.age * 0.031 + witness.phase) * 0.009;
    witness.vx += normalX * hesitation;
    witness.vy += normalY * hesitation;
    limitWitnessSpeed(witness, witness.rejected ? 1.75 : 2.05);

    witness.x += witness.vx;
    witness.y += witness.vy;
    witness.age += 1;
    witness.recordTimer -= 1;
    drawWitnessTrace(witness);
    depositWitnessMemory(witness);

    if (responseCase && responseCase.agent === witness && !responseCase.childId && responseCase.path.length < 400) {
      responseCase.path.push({x:witness.x, y:witness.y});
    }
    const canRegister = witness.replyTo || ledger.size + pendingReplies < SESSION_LIMIT;
    if (!witness.rejected && witness.recordTimer <= 0 && !sessionFull && canRegister) {
      const record = registerDecision(witness);
      if (countRejectedWitnesses() + newborns.length < 28 && witnesses.length + newborns.length < MAX_WITNESSES && random() < 0.48) {
        newborns.push(makeWitness(record.x, record.y, record.rejectedAngle, true, record.id, record.lineage));
      }
      witness.recordTimer = floor(random(220, 380));
    }
    if (witnessFinished(witness)) {
      witnesses.splice(i, 1);
    }
  }

  for (let i = 0; i < newborns.length; i += 1) {
    witnesses.push(newborns[i]);
  }
  maintainArchivePopulation();
}


function drawWitnessTrace(witness) {
  const dx = witness.x - witness.px;
  const dy = witness.y - witness.py;
  const length = sqrt(dx * dx + dy * dy) + 0.0001;
  const nx = -dy / length;
  const ny = dx / length;
  if (witness.rejected) {
    if ((witness.age + witness.tickOffset) % 9 < 4) {
      archiveLayer.stroke(86, 220, 211, 220);
      archiveLayer.strokeWeight(witness.lineWidth);
      archiveLayer.line(witness.px, witness.py, witness.x, witness.y);
    }
    if ((witness.age + witness.tickOffset) % 23 === 0) {
      archiveLayer.noStroke();
      archiveLayer.fill(86, 220, 211, 175);
      archiveLayer.rect(witness.x - 1.5, witness.y - 1.5, 3, 3);
    }
  } else {
    const offset = 1.65;
    archiveLayer.stroke(245, 174, 93, 210);
    archiveLayer.strokeWeight(witness.lineWidth);
    archiveLayer.line(witness.px + nx * offset, witness.py + ny * offset, witness.x + nx * offset, witness.y + ny * offset);
    archiveLayer.stroke(255, 91, 76, 180);
    archiveLayer.line(witness.px - nx * offset, witness.py - ny * offset, witness.x - nx * offset, witness.y - ny * offset);
    if ((witness.age + witness.tickOffset) % 19 === 0) {
      archiveLayer.stroke(244, 235, 215, 135);
      archiveLayer.strokeWeight(0.7);
      archiveLayer.line(witness.x - nx * 4, witness.y - ny * 4, witness.x + nx * 4, witness.y + ny * 4);
    }
  }
}

function registerDecision(witness) {
  const livedAngle = atan2(witness.vy, witness.vx);
  const turn = random(0.48, 1.12) * (random() < 0.5 ? -1 : 1);
  const rejectedAngle = livedAngle + turn;
  const record = {
    id: nextRecordId,
    parentId: witness.originId,
    replyTo: witness.replyTo || null,
    registeredAt: simTick,
    parentX: witness.parentX,
    parentY: witness.parentY,
    lineage: witness.lineage,
    x: witness.x,
    y: witness.y,
    livedAngle: livedAngle,
    rejectedAngle: rejectedAngle,
    direction: angleToBin(livedAngle),
    status: 'vigente',
    epoch: epoch,
    age: 0,
    pulse: 78,
    revisedBy: '',
    labelSide: random() < 0.5 ? -1 : 1
  };
  ledger.set(record.id, record);
  if (record.replyTo) {
    ledger.get(record.replyTo).replyId = record.id;
    witness.replyTo = null;
    pendingReplies -= 1;
  }
  playDocumentSound('record', record.lineage);
  if (responseCase && responseCase.agent === witness && !responseCase.childId) {
    responseCase.childId = record.id;
    notice = 'Resposta #' + record.id + ' registrada. F abre o ato.';
  }
  records.push(record);
  nextRecordId += 1;
  if (ledger.size >= SESSION_LIMIT) {
    sessionFull = true;
    notice = 'Sessão preservada: limite de 6000 atos. X exporta; R inicia outra.';
  }
  witness.originId = record.id;
  witness.parentX = record.x;
  witness.parentY = record.y;
  witness.vx = cos(livedAngle - turn * 0.16) * 1.35;
  witness.vy = sin(livedAngle - turn * 0.16) * 1.35;
  depositDecision(record, 0.18);
  if (record.id % 5 === 0) {
    addAnnotation(record.x, record.y, 'ATO ' + formatRecordId(record.id) + ' REGISTRADO', 'warm', 85);
  }
  return record;
}

function angleToBin(angle) {
  let normalized = angle;
  while (normalized < 0) {
    normalized += TWO_PI;
  }
  while (normalized >= TWO_PI) {
    normalized -= TWO_PI;
  }
  return floor(normalized / TWO_PI * DIRECTION_BINS) % DIRECTION_BINS;
}

function sampleField(x, y) {
  const gx = constrain(floor(x / CELL), 0, fieldCols - 1);
  const gy = constrain(floor(y / CELL), 0, fieldRows - 1);
  const index = gx + gy * fieldCols;
  // As duas memórias participam da decisão, mesmo quando uma está invisível.
  return { x: fieldX[index] + hiddenX[index] * 0.7, y: fieldY[index] + hiddenY[index] * 0.7 };
}

function depositWitnessMemory(witness) {
  const gx = constrain(floor(witness.x / CELL), 0, fieldCols - 1);
  const gy = constrain(floor(witness.y / CELL), 0, fieldRows - 1);
  const index = gx + gy * fieldCols;
  const speed = sqrt(witness.vx * witness.vx + witness.vy * witness.vy) + 0.0001;
  const amount = witness.rejected ? 0.038 : 0.023;
  if (witness.rejected) {
    hiddenX[index] += witness.vx / speed * amount;
    hiddenY[index] += witness.vy / speed * amount;
  } else {
    fieldX[index] += witness.vx / speed * amount;
    fieldY[index] += witness.vy / speed * amount;
  }
}

function depositDecision(record, amount) {
  const gx = constrain(floor(record.x / CELL), 0, fieldCols - 1);
  const gy = constrain(floor(record.y / CELL), 0, fieldRows - 1);
  const index = gx + gy * fieldCols;
  fieldX[index] += cos(record.livedAngle) * amount;
  fieldY[index] += sin(record.livedAngle) * amount;
}

function reviseDominantHabit() {
  lastAuditTick = simTick;
  // Direção e família alternam como critérios: uma linhagem também pode
  // monopolizar o arquivo. Isto é uma regra explícita, não aprendizado de IA.
  const families = new Map();
  for (const record of records) {
    if (record.status === 'vigente') families.set(record.lineage, (families.get(record.lineage) || 0) + 1);
  }
  let dominantFamily = 0;
  let familyCount = 0;
  for (const [family, count] of families) {
    if (count > familyCount) { dominantFamily = family; familyCount = count; }
  }
  const byFamily = epoch % 2 === 0;
  const histogram = new Array(DIRECTION_BINS).fill(0);
  for (let i = 0; i < records.length; i += 1) {
    if (records[i].status === 'vigente') {
      histogram[records[i].direction] += 1;
    }
  }
  let dominantBin = 0;
  for (let i = 1; i < histogram.length; i += 1) {
    if (histogram[i] > histogram[dominantBin]) {
      dominantBin = i;
    }
  }
  const candidates = [];
  for (let i = 0; i < records.length; i += 1) {
    if (records[i].status === 'vigente' && (byFamily ? records[i].lineage === dominantFamily : records[i].direction === dominantBin)) {
      candidates.push(records[i]);
    }
  }
  const total = histogram.reduce((sum, count) => sum + count, 0);
  const share = total ? candidates.length / total : 0;
  const threshold = byFamily ? 0.22 : 0.30;
  // Maior não significa excessivo. Amostra mínima e limiar explícito
  // permitem decidir NÃO intervir; esses parâmetros são escolhas artísticas.
  const intervene = total >= 24 && share >= threshold;
  const affected = min(6, max(2, ceil(candidates.length * 0.36)));
  const redactedIds = [];
  for (let i = candidates.length - 1; intervene && i >= 0 && redactedIds.length < affected; i -= 2) {
    if (contestRecord(candidates[i], 'SISTEMA')) redactedIds.push(candidates[i].id);
  }
  const revisedCount = redactedIds.length;
  activeRevision = {
    tick: simTick, reviewedEpoch: epoch, criterion: byFamily ? 'FAMÍLIA ' + dominantFamily : directionName(dominantBin),
    total, share, threshold, affected: revisedCount, redactedIds,
    verdict: total < 24 ? 'AMOSTRA INSUFICIENTE' : revisedCount ? 'RASURA AUTORIZADA' :
      intervene ? 'HISTÓRICO NO LIMITE' : 'SEM MOTIVO PARA RASURAR'
  };
  audits.push(activeRevision);
  playDocumentSound(revisedCount ? 'redact' : 'abstain', dominantBin);
  epoch += 1;
}

function contestRecord(record, author) {
  if (record.status !== 'vigente' || ledger.size + pendingReplies >= SESSION_LIMIT) return false;
  if (witnesses.length >= MAX_WITNESSES) {
    const expendable = witnesses.findIndex(w => !w.replyTo);
    if (expendable < 0) return false;
    witnesses.splice(expendable, 1);
  }
  record.status = 'rasurada';
  record.revisedBy = author;
  record.revisedAt = simTick;
  record.pulse = 150;
  totalRedactions += 1;
  if (author === 'OBSERVADOR') playDocumentSound('redact', record.lineage);
  drawPermanentRedaction(record);
  // Direito de resposta: a alternativa recebe estatuto oficial e pode gerar
  // atos descendentes. A rasura do pai permanece no histórico visível.
  const reply = makeWitness(record.x, record.y, record.rejectedAngle, false, record.id, record.lineage);
  reply.recordTimer = FIRST_RESPONSE_STEPS;
  reply.replyTo = record.id;
  pendingReplies += 1;
  witnesses.push(reply);
  if (author === 'OBSERVADOR') {
    responseCase = { parentId: record.id, childId: 0, agent: reply, path: [{x:record.x,y:record.y}] };
    selectedId = record.id;
    notice = paused ? 'Contestação aceita. Espaço retoma e acompanha a resposta.' : 'Alternativa em curso: aguarde seu primeiro registro.';
  }

  const gx = constrain(floor(record.x / CELL), 0, fieldCols - 1);
  const gy = constrain(floor(record.y / CELL), 0, fieldRows - 1);
  const radius = 3;
  for (let oy = -radius; oy <= radius; oy += 1) {
    for (let ox = -radius; ox <= radius; ox += 1) {
      const cellX = gx + ox;
      const cellY = gy + oy;
      const distance = sqrt(ox * ox + oy * oy) + 0.6;
      if (cellX >= 0 && cellX < fieldCols && cellY >= 0 && cellY < fieldRows && distance <= radius) {
        const index = cellX + cellY * fieldCols;
        hiddenX[index] += cos(record.rejectedAngle) * 0.2 / distance;
        hiddenY[index] += sin(record.rejectedAngle) * 0.2 / distance;
      }
    }
  }
  const label = author === 'OBSERVADOR' ? 'CONTESTAÇÃO ACEITA' : 'HÁBITO RASURADO';
  addAnnotation(record.x, record.y, label + ' · ATO ' + formatRecordId(record.id), 'violet', 150);
  return true;
}

function drawPermanentRedaction(record) {
  const slashAngle = record.livedAngle + HALF_PI * 0.65;
  const length = 23;
  archiveLayer.stroke(7, 14, 17, 230);
  archiveLayer.strokeWeight(8);
  archiveLayer.line(record.x - cos(slashAngle) * length, record.y - sin(slashAngle) * length, record.x + cos(slashAngle) * length, record.y + sin(slashAngle) * length);
  archiveLayer.stroke(144, 118, 255, 185);
  archiveLayer.strokeWeight(1.3);
  archiveLayer.line(record.x - cos(slashAngle) * length, record.y - sin(slashAngle) * length, record.x + cos(slashAngle) * length, record.y + sin(slashAngle) * length);
}

function updateRecords() {
  for (let i = 0; i < records.length; i += 1) {
    records[i].age += 1;
    records[i].pulse = max(0, records[i].pulse - 1);
  }
  if (records.length > MAX_RECORDS) {
    records.splice(0, records.length - MAX_RECORDS);
  }
}

function addAnnotation(x, y, textValue, tone, life) {
  annotations.push({ x: x, y: y, text: textValue, tone: tone, age: 0, maxAge: life, drift: random(-0.12, 0.12) });
}

function updateAnnotations() {
  for (let i = annotations.length - 1; i >= 0; i -= 1) {
    annotations[i].age += 1;
    annotations[i].y -= 0.04;
    annotations[i].x += annotations[i].drift;
    if (annotations[i].age > annotations[i].maxAge) {
      annotations.splice(i, 1);
    }
  }
}

function maintainArchivePopulation() {
  let officialCount = 0;
  let rejectedCount = 0;
  for (let i = 0; i < witnesses.length; i += 1) {
    if (witnesses[i].rejected) {
      rejectedCount += 1;
    } else {
      officialCount += 1;
    }
  }
  const targetPopulation = chapter === 'AUDITORIA' || chapter === 'RASURA' ? 12 : chapter === 'REABERTURA' ? 20 : 25;
  if (officialCount < targetPopulation && simTick % 12 === 0) {
    spawnEdgeWitness(false, floor(simTick / 12));
  }
  if (rejectedCount < 7 && simTick % 40 === 0) {
    const available = [];
    for (let i = 0; i < records.length; i += 1) {
      if (records[i].status === 'vigente') {
        available.push(records[i]);
      }
    }
    if (available.length > 0) {
      const source = available[floor(random(available.length))];
      witnesses.push(makeWitness(source.x, source.y, source.rejectedAngle, true, source.id, source.lineage));
    }
  }
}

function countRejectedWitnesses() {
  let total = 0;
  for (let i = 0; i < witnesses.length; i += 1) {
    if (witnesses[i].rejected) {
      total += 1;
    }
  }
  return total;
}

function limitWitnessSpeed(witness, maximum) {
  const speed = sqrt(witness.vx * witness.vx + witness.vy * witness.vy);
  if (speed > maximum) {
    witness.vx = witness.vx / speed * maximum;
    witness.vy = witness.vy / speed * maximum;
  }
}

function witnessFinished(witness) {
  if (witness.replyTo) return false;
  const margin = 65;
  return witness.x < -margin || witness.x > width + margin || witness.y < -margin || witness.y > height + margin || witness.age > witness.maxAge;
}

function drawDocumentGrid() {
  strokeWeight(0.65);
  for (let x = 30; x < width; x += 72) {
    stroke(244, 235, 215, x % 144 === 30 ? 14 : 8);
    line(x, 0, x, height);
  }
  for (let y = 42; y < height; y += 42) {
    stroke(244, 235, 215, 7);
    line(0, y, width, y);
  }
  stroke(255, 91, 76, 26);
  line(104, 0, 104, height);
  line(width - 54, 0, width - 54, height);
}

function drawRecords() {
  textFont('monospace');
  const start = 0;
  for (let i = start; i < records.length; i += 1) {
    const record = records[i];
    if (selectedId) continue; // A investigação tem sua própria hierarquia visual.
    const livedLength = record.pulse > 0 ? 17 : 10;
    const rejectedLength = record.pulse > 0 ? 15 : 8;
    if (record.status === 'vigente') {
      noFill();
      stroke(244, 235, 215, record.pulse > 0 ? 220 : 135);
      strokeWeight(0.8);
      rect(record.x - 3.5, record.y - 3.5, 7, 7);
      stroke(245, 174, 93, record.pulse > 0 ? 190 : 80);
      line(record.x, record.y, record.x + cos(record.livedAngle) * livedLength, record.y + sin(record.livedAngle) * livedLength);
      stroke(86, 220, 211, record.pulse > 0 ? 180 : 70);
      drawingContext.setLineDash([2, 3]);
      line(record.x, record.y, record.x + cos(record.rejectedAngle) * rejectedLength, record.y + sin(record.rejectedAngle) * rejectedLength);
      drawingContext.setLineDash([]);
    } else {
      noFill();
      stroke(144, 118, 255, record.pulse > 0 ? 240 : 150);
      strokeWeight(1);
      rect(record.x - 5, record.y - 5, 10, 10);
      line(record.x - 6, record.y + 6, record.x + 6, record.y - 6);
    }
    if (record.pulse > 45 && record.id % 3 === 0) {
      noStroke();
      const alpha = map(record.pulse, 45, 150, 0, 165, true);
      if (record.status === 'vigente') {
        fill(244, 235, 215, alpha);
      } else {
        fill(144, 118, 255, alpha);
      }
      textSize(8);
      textAlign(record.labelSide < 0 ? RIGHT : LEFT, CENTER);
      text('ATO ' + formatRecordId(record.id), record.x + record.labelSide * 10, record.y - 10);
    }
  }
}

function drawAnnotations() {
  if (selectedId) return;
  textFont('monospace');
  textSize(9);
  textAlign(CENTER, BOTTOM);
  noStroke();
  for (let i = 0; i < annotations.length; i += 1) {
    const item = annotations[i];
    const alpha = map(item.age, 0, item.maxAge, 190, 0, true);
    if (item.tone === 'violet') {
      fill(144, 118, 255, alpha);
    } else {
      fill(244, 235, 215, alpha);
    }
    text(item.text, item.x, item.y - 11);
  }
}


function directionName(index) {
  const names = ['LESTE', 'SUDESTE', 'SUL', 'SUDOESTE', 'OESTE', 'NOROESTE', 'NORTE', 'NORDESTE'];
  return names[index % names.length];
}

function formatRecordId(value) {
  return String(value).padStart(3, '0');
}


function keyPressed() {
  if (key === 'h' || key === 'H' || (showHelp && (key === 'Enter' || key === 'Escape'))) { toggleHelp(); return false; }
  if (key === 'm' || key === 'M') { toggleDocumentSound(); return false; }
  if (key === 'v' || key === 'V') { reducedMotion = !reducedMotion; return false; }
  if (key === '+' || key === '=') { changeVolume(0.04); return false; }
  if (key === '-') { changeVolume(-0.04); return false; }
  if (showHelp) return false;
  if (key === 's' || key === 'S') {
    saveCanvas('thumbnail', 'png');
  } else if (key === 'r' || key === 'R') {
    archiveSeed = floor(random(1000000));
    restartArchive();
  } else if (key === ' ') {
    paused = !paused;
    accumulator = 0;
    return false;
  } else if (key === '1' || key === '2' || key === '3') {
    setView(Number(key));
  } else if (key === 'c' || key === 'C') {
    const selected = ledger.get(selectedId);
    if (selected) contestRecord(selected, 'OBSERVADOR');
  } else if (key === 'p' || key === 'P') {
    navigateProcess('parent');
  } else if (key === 'f' || key === 'F') {
    navigateProcess('child');
  } else if (key === 'n' || key === 'N') {
    navigateProcess('sibling');
  } else if (key === 'e' || key === 'E' || key === 'Escape') {
    selectedId = 0;
  } else if (key === 'a' || key === 'A') {
    openCase();
  } else if (key === 'x' || key === 'X') {
    exportArchive();
  }
  return true;
}

// Nesta edição a interação não curva linhas arbitrariamente: o visitante
// precisa escolher um documento antes de exercer seu direito de contestação.
function mousePressed() {
  for (const control of controls) {
    if (mouseX >= control.x && mouseX <= control.x + control.w && mouseY >= control.y && mouseY <= control.y + control.h) {
      control.action(); return;
    }
  }
  if (showHelp) return;
  if (mouseX < 0 || mouseY < HEADER_HEIGHT || mouseX > width || mouseY > height - dossierHeight()) return;
  let distance = 35;
  let chosen = 0;
  const visible = selectedId ? [...ledger.values()].filter(r => r.lineage === ledger.get(selectedId)?.lineage) : records;
  for (const record of visible) {
    const point = projectPoint(record);
    const d = Math.hypot(point.x - mouseX, point.y - mouseY);
    if (d < distance) { chosen = record.id; distance = d; }
  }
  selectedId = chosen;
}

function drawMemoryMap() {
  noStroke();
  fill(7, 14, 17, 215);
  rect(0, 0, width, height);
  const xs = viewMode === 2 ? fieldX : hiddenX;
  const ys = viewMode === 2 ? fieldY : hiddenY;
  for (let gy = 0; gy < fieldRows; gy += 1) {
    for (let gx = 0; gx < fieldCols; gx += 1) {
      const i = gx + gy * fieldCols;
      const magnitude = Math.hypot(xs[i], ys[i]);
      const length = Math.min(27, magnitude * 45);
      const angle = Math.atan2(ys[i], xs[i]);
      const x = (gx + 0.5) * CELL;
      const y = (gy + 0.5) * CELL;
      if (viewMode === 2) stroke(245, 174, 93, Math.min(200, 35 + magnitude * 250));
      else stroke(86, 220, 211, Math.min(230, 35 + magnitude * 250));
      strokeWeight(1);
      line(x, y, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      point(x, y);
    }
  }
}


function drawInterface() {
  noStroke(); fill(7, 14, 17, 242); rect(0, 0, width, HEADER_HEIGHT);
  textFont('monospace'); textAlign(LEFT, TOP); fill('#f4ebd7');
  textSize(width < 540 ? 13 : 18);
  text('ATA DAS COISAS QUE NÃO HOUVE', 14, 12);
  textSize(10); fill('#aa96ff');
  text(chapter + (paused ? ' / PAUSADO' : ''), 14, 37);
  if (width >= 670) {
    textAlign(RIGHT, TOP); fill('#b8c9c5');
    text(ledger.size + ' ATOS / ' + totalRedactions + ' RASURAS', width - 14, 14);
    text(chapterReason, width - 14, 37);
  }
  const labels = ['1 Arquivo', '2 Oficial', '3 Clandestina'];
  let x = 14;
  labels.forEach((label, i) => {
    const w = i === 2 ? 94 : 70;
    textSize(10); textAlign(LEFT, TOP); fill(viewMode === i + 1 ? '#f4ebd7' : '#82c7c0');
    text(label, x, 54);
    const mode = i + 1;
    controls.push({ x, y: 50, w, h: 21, action: () => setView(mode) });
    x += w;
  });
  const helpX = width - 63;
  text('H Ajuda', helpX, 54);
  controls.push({ x: helpX, y: 50, w: 56, h: 21, action: toggleHelp });
  stroke(144, 118, 255, 120); line(14, 73, width - 14, 73);
  stroke(86, 220, 211); line(14, 73, 14 + (width - 28) * revisionClock / REVISION_INTERVAL, 73);
}

function toggleHelp() {
  showHelp = !showHelp;
  accumulator = 0;
}

function setView(mode) {
  viewMode = mode;
  selectedId = 0;
}

function exportArchive() {
  saveJSON({
    title: 'Ata das Coisas que Não Houve', seed: archiveSeed, tick: simTick,
    acts: [...ledger.values()], audits
  }, 'ata-historico.json');
}

function windowResized() {
  // Reposiciona o arquivo, sem apagar a genealogia ao redimensionar.
  const sx = windowWidth / width;
  const sy = windowHeight / height;
  for (const record of ledger.values()) {
    record.x *= sx; record.y *= sy; record.parentX *= sx; record.parentY *= sy;
  }
  for (const witness of witnesses) {
    witness.x *= sx; witness.y *= sy; witness.px *= sx; witness.py *= sy;
    witness.parentX *= sx; witness.parentY *= sy;
  }
  if (responseCase) for (const point of responseCase.path) { point.x *= sx; point.y *= sy; }
  for (const annotation of annotations) { annotation.x *= sx; annotation.y *= sy; }
  resizeCanvas(windowWidth, windowHeight, true);
  initializeField();
  initializeArchiveLayer();
  notice = 'Tela reajustada; documentos preservados. Campos e rastros recompostos.';
}

function dossierHeight() { return width < 700 ? 146 : 152; }

function childrenOf(id) {
  return [...ledger.values()].filter(record => record.parentId === id);
}

function openCase() {
  const visible = records.filter(r => r.status === 'vigente' && r.x > 14 && r.x < width - 14 &&
    r.y > HEADER_HEIGHT + 8 && r.y < height - dossierHeight() - 8);
  const candidate = visible.find(r => r.parentId) || visible[0] ||
    records.findLast(r => r.status === 'vigente');
  if (!candidate) { notice = 'O arquivo ainda está recebendo os primeiros atos.'; return; }
  selectedId = candidate.id;
  notice = '';
}

function navigateProcess(direction) {
  const selected = ledger.get(selectedId);
  if (!selected) return;
  let target = null;
  if (direction === 'parent') target = ledger.get(selected.parentId);
  if (direction === 'child') {
    const children = childrenOf(selected.id);
    target = selected.status === 'rasurada' ? ledger.get(selected.replyId) : children[0];
  }
  if (direction === 'sibling') {
    const siblings = childrenOf(selected.parentId);
    const index = siblings.findIndex(r => r.id === selected.id);
    if (siblings.length > 1) target = siblings[(index + 1) % siblings.length];
  }
  if (target) { selectedId = target.id; notice = 'Consultando ato ' + target.id + '.'; }
  else notice = direction === 'parent' ? 'Este ato é uma entrada: não possui pai.' : 'Ainda não há outro documento nessa relação.';
}

function drawGenealogy() {
  const selected = ledger.get(selectedId);
  if (!selected) return;
  const family = [...ledger.values()].filter(r => r.lineage === selected.lineage);
  const related = new Set([selected.id, selected.parentId, ...childrenOf(selected.id).map(r => r.id)]);
  // O fundo some, não a responsabilidade: toda a família continua consultável.
  for (const record of family) {
    if (!record.parentId) continue;
    const position = projectPoint(record);
    const origin = projectPoint({x:record.parentX,y:record.parentY});
    if (record.replyTo) stroke(86, 220, 211, related.has(record.id) ? 205 : 75);
    else stroke(144, 118, 255, related.has(record.id) ? 190 : 45);
    strokeWeight(related.has(record.id) ? 1.5 : 0.65);
    line(origin.x, origin.y, position.x, position.y);
  }
  for (const record of family) {
    const position = projectPoint(record);
    const focused = related.has(record.id);
    stroke(record.status === 'rasurada' ? '#aa96ff' : '#e9c79a');
    strokeWeight(record.id === selectedId ? 2 : 1);
    fill(7, 14, 17);
    const side = focused ? 10 : 4;
    rect(position.x - side / 2, position.y - side / 2, side, side);
    if (record.status === 'rasurada' && focused) line(position.x-7,position.y+7,position.x+7,position.y-7);
    if (focused) {
      noStroke(); fill(244,235,215); textFont('monospace'); textSize(11); textAlign(LEFT, BOTTOM);
      placeDocumentLabel('#' + record.id, position.x, position.y);
    }
  }
  const selectedPoint = projectPoint(selected);
  noFill(); stroke(244,235,215); circle(selectedPoint.x, selectedPoint.y, 32);
}

function drawResponse() {
  if (!responseCase || !selectedId) return;
  const parent = ledger.get(responseCase.parentId);
  if (!parent || ledger.get(selectedId)?.lineage !== parent.lineage) return;
  stroke(86,220,211); strokeWeight(2.5);
  for (let i=1; i<responseCase.path.length; i++) {
    const a=projectPoint(responseCase.path[i-1]), b=projectPoint(responseCase.path[i]); line(a.x,a.y,b.x,b.y);
  }
  const target = projectPoint(responseCase.childId ? ledger.get(responseCase.childId) : responseCase.agent);
  noFill(); stroke(86,220,211); circle(target.x,target.y,22);
  noStroke(); fill(86,220,211); textAlign(LEFT, TOP); textSize(11);
  placeDocumentLabel(responseCase.childId ? 'RESPOSTA #' + responseCase.childId : 'ALTERNATIVA',target.x,target.y);
}

// A inspeção encaixa a família na folha sem alterar as coordenadas simuladas.
// A tipografia não é escalada: continua legível mesmo em famílias extensas.
function investigationTransform() {
  const selected = ledger.get(selectedId);
  if (!selected) return null;
  const points = [...ledger.values()].filter(r=>r.lineage===selected.lineage);
  if (responseCase && ledger.get(responseCase.parentId)?.lineage === selected.lineage) points.push(...responseCase.path);
  let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity;
  for (const point of points) {
    left=Math.min(left,point.x); right=Math.max(right,point.x);
    top=Math.min(top,point.y); bottom=Math.max(bottom,point.y);
  }
  const availableWidth = Math.max(1, width - (width < 600 ? 66 : 150));
  const availableHeight = Math.max(1, height - dossierHeight() - HEADER_HEIGHT - 48);
  const scale=Math.min(1.5,availableWidth/Math.max(1,right-left),availableHeight/Math.max(1,bottom-top));
  return {scale, x:(width-(right-left)*scale)/2-left*scale, y:HEADER_HEIGHT+24+(availableHeight-(bottom-top)*scale)/2-top*scale};
}

function projectPoint(point) {
  if (!focusTransform || !selectedId) return point;
  return {x:point.x*focusTransform.scale+focusTransform.x,y:point.y*focusTransform.scale+focusTransform.y};
}

function addControl(label, x, y, w, action, enabled = true) {
  fill(enabled ? '#16272b' : '#101a1e'); stroke(enabled ? '#52716f' : '#283539'); strokeWeight(1);
  rect(x,y,w,26,3); noStroke(); fill(enabled ? '#f4ebd7' : '#64716f');
  textAlign(LEFT, CENTER); textSize(10); text(label,x+8,y+13);
  if (enabled) controls.push({x,y,w,h:26,action});
}

function drawDossier() {
  const y = height - dossierHeight();
  const selected = ledger.get(selectedId);
  noStroke(); fill('#09151a'); rect(0, y, width, dossierHeight());
  stroke('#aa96ff'); strokeWeight(1); line(14, y, width - 14, y);
  noStroke(); textFont('monospace'); textAlign(LEFT, TOP);
  textSize(12); fill('#f4ebd7');
  if (selected) {
    const children = childrenOf(selected.id);
    const state = selected.status === 'rasurada' ? 'RASURADO · ' + selected.revisedBy : 'VIGENTE';
    text('ATO #' + selected.id + ' / ' + state, 14, y + 9);
    textSize(10); fill('#b8c9c5');
    text('Família ' + selected.lineage + ' · Origem ' + (selected.parentId ? '#' + selected.parentId : 'inicial') +
      ' · ' + children.length + ' descendente(s) direto(s)', 14, y + 27, width - 28);
    fill('#56dcd3');
    const response = selected.replyId ? 'RESPOSTA REGISTRADA / ATO #' + selected.replyId :
      selected.status === 'rasurada' ? 'RESPOSTA EM CURSO' + (paused ? ' · ESPAÇO RETOMA' : '') :
      selected.replyTo ? 'RESPOSTA À RASURA DO ATO #' + selected.replyTo : 'C reabre a alternativa desse ato.';
    text(response, 14, y + 53, width - 28);
    const cw = Math.min(74, (width - 46) / 4);
    addControl('P Origem', 14, y + 74, cw, () => navigateProcess('parent'), !!selected.parentId);
    addControl('F Filho', 20 + cw, y + 74, cw, () => navigateProcess('child'),
      selected.status === 'rasurada' ? !!selected.replyId : children.length > 0);
    addControl('N Irmão', 26 + 2 * cw, y + 74, cw, () => navigateProcess('sibling'), childrenOf(selected.parentId).length > 1);
    addControl('E Voltar', 32 + 3 * cw, y + 74, cw, () => { selectedId = 0; notice = ''; });
    addControl('C Contestar', 14, y + 106, 114, () => contestRecord(selected, 'OBSERVADOR'),
      selected.status === 'vigente' && ledger.size + pendingReplies < SESSION_LIMIT);
    textAlign(LEFT, CENTER); textSize(10); fill('#b8c9c5');
    if (notice && width >= 520) text(notice, 142, y + 119);
  } else {
    const audit = activeRevision;
    text(audit ? audit.verdict : 'O DIREITO DE NÃO APAGAR', 14, y + 10);
    fill('#b8c9c5'); textSize(10);
    text(audit ? audit.criterion + ' · ' + Math.round(audit.share * 100) + '% / limiar ' +
      Math.round(audit.threshold * 100) + '% · ' + audit.total + ' atos (mín. 24)' :
      'Escolha um ato e acompanhe a resposta à sua rasura.', 14, y + 31, width - 28);
    if (audit) {
      const w = Math.min(380, width - 28);
      fill('#26363a'); rect(14, y + 62, w, 4);
      fill(audit.affected ? '#aa96ff' : '#56dcd3'); rect(14, y + 62, w * audit.share, 4);
      stroke('#f4ebd7'); line(14 + w * audit.threshold, y + 58, 14 + w * audit.threshold, y + 70);
    }
    const half = Math.min(142, (width - 34) / 2);
    addControl('A Investigar', 14, y + 77, half, openCase);
    addControl('X Exportar', 20 + half, y + 77, half, exportArchive);
    textAlign(LEFT, TOP); textSize(10); fill('#b8c9c5');
    const status = notice || (audit ? audit.affected + ' rasura(s) na última auditoria · ' : '') + 'Espaço pausa · H ajuda';
    text(status, 14, y + 113, width - 28);
  }
}

// Os capítulos respondem aos documentos, com duração mínima de leitura.
// Na auditoria a admissão de novos agentes é reduzida, abrindo espaço visual.
function updateChapter() {
  const alive = records.filter(r=>r.status==='vigente');
  const sinceAudit = simTick-lastAuditTick;
  if (sinceAudit < 150 && activeRevision) {
    chapter=activeRevision.affected ? 'RASURA' : 'AUDITORIA';
    chapterReason=activeRevision.affected ? activeRevision.affected+' decisões reabertas' : 'Nenhuma rasura justificada';
  } else if (sinceAudit < 330 && activeRevision) {
    chapter='REABERTURA'; chapterReason=activeRevision.affected ? 'As alternativas voltam a escrever' : 'Continuar também é uma decisão';
  } else if (alive.length < 24) {
    chapter = 'PROTOCOLO'; chapterReason = alive.length + '/24 atos para deliberar';
  } else {
    const bins=new Array(8).fill(0); for(const r of alive) bins[r.direction]++;
    const share=Math.max(...bins)/Math.max(1,alive.length);
    chapter=share>=0.30 ? 'CONCENTRAÇÃO' : 'PROTOCOLO';
    chapterReason='Direção dominante: '+Math.round(share*100)+'%';
  }
}

function placeDocumentLabel(value,x,y) {
  textFont('monospace'); textSize(11); textAlign(LEFT,TOP);
  const w=value.length*7+8, h=18;
  for(const offset of [-24,16,-46,38,-68,60]) {
    const lx=Math.max(12,Math.min(width-w-12,x+12));
    const ly=Math.max(HEADER_HEIGHT+4,Math.min(height-dossierHeight()-h-5,y+offset));
    if(labelBoxes.some(b=>lx<b.x+b.w && lx+w>b.x && ly<b.y+b.h && ly+h>b.y)) continue;
    labelBoxes.push({x:lx,y:ly,w,h});
    noStroke(); fill(7,14,17,235); rect(lx-3,ly-2,w,h);
    fill('#e6e4d8'); text(value,lx,ly); return;
  }
  // Omitir um rótulo é melhor que produzir texto ilegível. O painel mantém o ID.
}

function drawWelcome() {
  controls = [];
  noStroke(); fill(7, 14, 17, 248); rect(0, 0, width, height);
  const x = Math.max(14, (width - 510) / 2);
  const w = Math.min(510, width - 28);
  const y = Math.max(10, (height - 300) / 2);
  textFont('monospace'); textAlign(LEFT, TOP);
  fill('#f4ebd7'); textSize(width < 500 ? 17 : 24);
  text('O direito de não apagar', x, y, w);
  textSize(11); fill('#b8c9c5');
  text('A ou clique: abra um ato. C: conteste.\nF: siga a resposta. P: retorne à origem.\nN: próximo irmão. E: volte ao arquivo.', x, y + 40, w);
  text('1 a 3: mude a camada de memória.\nEspaço: pause. V: reduza o movimento.\nS: salve imagem. X: exporte. R: reinicie.', x, y + 101, w);
  const buttonWidth = Math.min(146, (w - 8) / 2);
  addControl('H Fechar ajuda', x, y + 163, buttonWidth, toggleHelp);
  addControl(soundEnabled ? 'M Desligar som' : 'M Ativar som', x + buttonWidth + 8,
    y + 163, buttonWidth, toggleDocumentSound);
  textSize(10); fill('#b8c9c5'); textAlign(LEFT, TOP);
  text('Som opcional · +/− volume · Movimento reduzido ' + (reducedMotion ? 'ativo' : 'inativo'), x, y + 202, w);
}

async function toggleDocumentSound() {
  try {
    if(soundEnabled) { soundEnabled=false; if(audioMaster) audioMaster.gain.setValueAtTime(0,audioContext.currentTime); return; }
    const Context=window.AudioContext || window.webkitAudioContext;
    if(!Context) {notice='Áudio indisponível; a obra funciona em silêncio.';return;}
    if(!audioContext) { audioContext=new Context(); audioMaster=audioContext.createGain(); audioMaster.connect(audioContext.destination); }
    await audioContext.resume(); soundEnabled=true;
    audioMaster.gain.setValueAtTime(soundLevel,audioContext.currentTime);
    playDocumentSound('abstain',0);
  } catch(error) {soundEnabled=false; notice='Não foi possível ativar o áudio. Continue em silêncio.';}
}

function changeVolume(amount) {
  soundLevel=Math.max(0,Math.min(0.3,soundLevel+amount));
  if(audioMaster && soundEnabled) audioMaster.gain.setValueAtTime(soundLevel,audioContext.currentTime);
  notice='Volume: '+Math.round(soundLevel/0.3*100)+'%';
}

function playDocumentSound(kind,family) {
  if(!soundEnabled || !audioContext || audioContext.state!=='running') return;
  const t=audioContext.currentTime;
  if(t-lastSoundTime<0.07) return; // limita polifonia e rajadas de registros
  lastSoundTime=t;
  const oscillator=audioContext.createOscillator(), envelope=audioContext.createGain();
  const duration=kind==='record'?0.045:0.18;
  oscillator.type=kind==='record'?'triangle':'sine';
  const pitch=kind==='redact'?110:kind==='abstain'?330:540+(family%8)*45;
  oscillator.frequency.setValueAtTime(pitch,t);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(40,pitch*0.55),t+duration);
  envelope.gain.setValueAtTime(0.001,t);
  envelope.gain.linearRampToValueAtTime(kind==='record'?0.3:0.5,t+0.005);
  envelope.gain.exponentialRampToValueAtTime(0.001,t+duration);
  oscillator.connect(envelope); envelope.connect(audioMaster);
  oscillator.start(t); oscillator.stop(t+duration+0.02);
  oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();};
}
