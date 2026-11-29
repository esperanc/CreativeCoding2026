/**
 * Projeto Final - Parte 3 (Final): Automato Celular Organico (Ecossistema Interativo)
 * Evolucao final: painel de controle com sliders e botoes em tempo real,
 * novos modos de pincel (Barreiras/Rochas e Pulso de Nutrientes) e
 * grafico historico da populacao.
 */

const SIM_SIZE = 600;
const PANEL_W = 220;
const resolution = 10;

let cols;
let rows;

let grid;
let nextGrid;
let nutrients;

// Especies: 0 = vazio, 1 = Flora, 2 = Herbivoro, 3 = Predador, 4 = Rocha/Barreira
// Pincel 5 = Pulso de Nutrientes no solo
let brushMode = 1;
let paused = false;
let noiseOffsetZ = 0;

let countFlora = 0;
let countHerb = 0;
let countPred = 0;

// Historico para o grafico populacional
let popHistory = [];
const MAX_HISTORY = 160;

// Controle de tempo para spawn a cada 5 segundos
let spawnTimerMs = 0;
const SPAWN_INTERVAL = 5000;

// Controles UI (Sliders e Botoes)
let sliderSpeed;
let sliderFertility;
let sliderMetabolism;
let btnPause;
let btnReset;
let btnClearWalls;
let brushButtons = [];

function setup() {
  let cnv = createCanvas(SIM_SIZE + PANEL_W, SIM_SIZE);
  cnv.parent(document.querySelector('main'));

  colorMode(HSB, 360, 100, 100, 100);
  noStroke();
  textFont('monospace');

  cols = floor(SIM_SIZE / resolution);
  rows = floor(SIM_SIZE / resolution);

  grid = create2DArray(cols, rows);
  nextGrid = create2DArray(cols, rows);
  nutrients = createNutrientMap(cols, rows);

  setupUI();
  initEcosystem();
}

function setupUI() {
  let baseX = SIM_SIZE + 16;
  let w = PANEL_W - 32;

  // Sliders
  sliderSpeed = createSlider(4, 30, 18, 1);
  sliderSpeed.position(baseX, 54);
  sliderSpeed.style('width', w + 'px');

  sliderFertility = createSlider(0.5, 1.6, 1.0, 0.05);
  sliderFertility.position(baseX, 104);
  sliderFertility.style('width', w + 'px');

  sliderMetabolism = createSlider(0.01, 0.05, 0.022, 0.002);
  sliderMetabolism.position(baseX, 154);
  sliderMetabolism.style('width', w + 'px');

  // Botoes de selecao de pincel
  let modes = [
    { id: 1, label: "1: Flora" },
    { id: 2, label: "2: Herbivoro" },
    { id: 3, label: "3: Predador" },
    { id: 4, label: "4: Rocha" },
    { id: 5, label: "5: Nutriente" }
  ];

  for (let idx = 0; idx < modes.length; idx++) {
    let m = modes[idx];
    let colIdx = idx % 2;
    let rowIdx = floor(idx / 2);
    let btnW = (w - 6) / 2;

    let btn = createButton(m.label);
    btn.position(baseX + colIdx * (btnW + 6), 212 + rowIdx * 28);
    btn.style('width', btnW + 'px');
    btn.mousePressed(() => {
      brushMode = m.id;
    });
    brushButtons.push({ id: m.id, el: btn });
  }

  // Botoes de acao
  btnPause = createButton("Pausar");
  btnPause.position(baseX, 314);
  btnPause.style('width', ((w - 6) / 2) + 'px');
  btnPause.mousePressed(() => {
    paused = !paused;
    btnPause.html(paused ? "Retomar" : "Pausar");
  });

  btnReset = createButton("Resetar");
  btnReset.position(baseX + (w - 6) / 2 + 6, 314);
  btnReset.style('width', ((w - 6) / 2) + 'px');
  btnReset.mousePressed(() => {
    initEcosystem();
  });

  btnClearWalls = createButton("Limpar Rochas");
  btnClearWalls.position(baseX, 344);
  btnClearWalls.style('width', w + 'px');
  btnClearWalls.mousePressed(() => {
    clearWalls();
  });
}

function draw() {
  frameRate(sliderSpeed.value());
  background(235, 65, 6, 100);

  handleMouseBrush();

  let fertilityMult = sliderFertility.value();

  if (!paused) {
    spawnTimerMs += deltaTime;
    if (spawnTimerMs >= SPAWN_INTERVAL) {
      spawnTimerMs = 0;
      spawnPair();
    }

    if (frameCount % 4 === 0) {
      noiseOffsetZ += 0.012;
      updateNutrientMap(fertilityMult);
    }
  }

  countFlora = 0;
  countHerb = 0;
  countPred = 0;

  // Renderiza nutrientes do solo e celulas na area de simulacao (600x600)
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let nut = nutrients[i][j];
      if (nut > 0.50) {
        fill(165, 55, map(constrain(nut, 0.50, 1.2), 0.50, 1.2, 7, 18), 100);
        rect(i * resolution, j * resolution, resolution, resolution);
      }

      let cell = grid[i][j];
      if (cell.species === 1) countFlora++;
      else if (cell.species === 2) countHerb++;
      else if (cell.species === 3) countPred++;

      if (cell.species !== 0 || cell.trail > 0.05) {
        drawCell(i, j, cell);
      }
    }
  }

  if (!paused) {
    stepEcosystem(fertilityMult, sliderMetabolism.value());
    recordHistory();
  }

  drawSidePanel();
}

function recordHistory() {
  popHistory.push({
    f: countFlora,
    h: countHerb,
    p: countPred
  });
  if (popHistory.length > MAX_HISTORY) {
    popHistory.shift();
  }
}

function spawnPair() {
  let validSpots = [];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (grid[i][j].species === 0 || grid[i][j].species === 1) {
        validSpots.push({ x: i, y: j });
      }
    }
  }

  if (validSpots.length >= 2) {
    shuffleArray(validSpots);
    setCell(grid[validSpots[0].x][validSpots[0].y], 2, 1.15, 42);
    setCell(grid[validSpots[1].x][validSpots[1].y], 3, 1.30, 330);
  }
}

function clearWalls() {
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (grid[i][j].species === 4) {
        grid[i][j].species = 0;
        grid[i][j].energy = 0;
        grid[i][j].trail = 0;
      }
    }
  }
}

function create2DArray(c, r) {
  let arr = new Array(c);
  for (let i = 0; i < c; i++) {
    arr[i] = new Array(r);
    for (let j = 0; j < r; j++) {
      arr[i][j] = {
        species: 0,
        energy: 0,
        age: 0,
        trail: 0,
        trailHue: 175,
        moved: false
      };
    }
  }
  return arr;
}

function createNutrientMap(c, r) {
  let arr = new Array(c);
  for (let i = 0; i < c; i++) {
    arr[i] = new Array(r);
    for (let j = 0; j < r; j++) {
      arr[i][j] = 0;
    }
  }
  return arr;
}

function updateNutrientMap(fertilityMult = 1.0) {
  let scale = 0.09;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let baseN = noise(i * scale, j * scale, noiseOffsetZ) * fertilityMult;
      // Mantem eventuais pulsos manuais de nutrientes decaindo suavemente
      if (nutrients[i][j] > baseN) {
        nutrients[i][j] = lerp(nutrients[i][j], baseN, 0.08);
      } else {
        nutrients[i][j] = baseN;
      }
    }
  }
}

function initEcosystem() {
  noiseSeed(millis());
  noiseOffsetZ = 0;
  spawnTimerMs = 0;
  popHistory = [];
  updateNutrientMap(sliderFertility ? sliderFertility.value() : 1.0);

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let nut = nutrients[i][j];
      let r = random(1);

      grid[i][j].age = 0;
      grid[i][j].trail = 0;
      grid[i][j].moved = false;

      if (nut > 0.48 && r < 0.38) {
        setCell(grid[i][j], 1, random(0.6, 1.0), 175);
      } else if (r < 0.075) {
        setCell(grid[i][j], 2, random(0.85, 1.15), 42);
      } else if (r < 0.098) {
        setCell(grid[i][j], 3, random(1.0, 1.35), 330);
      } else {
        grid[i][j].species = 0;
        grid[i][j].energy = 0;
      }
    }
  }
}

function setCell(cell, species, energy, hueVal) {
  cell.species = species;
  cell.energy = energy;
  cell.age = 1;
  cell.trail = species === 4 ? 0 : 1.0;
  cell.trailHue = hueVal;
  cell.moved = true;
}

function drawCell(i, j, cell) {
  let x = i * resolution;
  let y = j * resolution;

  if (cell.species === 4) {
    // Rocha / Barreira fisica
    fill(225, 22, 34, 100);
    rect(x + 0.5, y + 0.5, resolution - 1, resolution - 1, 2);
    fill(225, 15, 48, 80);
    rect(x + 2, y + 2, resolution - 5, resolution - 5, 1);
    return;
  }

  let hueVal = cell.trailHue;
  let satVal = 85;
  let briVal = map(cell.trail, 0, 1, 10, 100);
  let sizeMod = map(cell.trail, 0, 1, resolution * 0.25, resolution * 0.92);

  if (cell.species === 1) {
    hueVal = map(constrain(cell.age, 1, 40), 1, 40, 180, 135);
    satVal = 80;
    briVal = map(cell.energy, 0, 1, 55, 95);
    sizeMod = resolution * 0.85;
  } else if (cell.species === 2) {
    hueVal = map(constrain(cell.energy, 0, 1.5), 0, 1.5, 22, 50);
    satVal = 92;
    briVal = 100;
    sizeMod = resolution * 0.92;
  } else if (cell.species === 3) {
    hueVal = map(constrain(cell.energy, 0, 1.8), 0, 1.8, 350, 315);
    satVal = 95;
    briVal = 100;
    sizeMod = resolution * 0.95;
  }

  fill(hueVal, satVal, briVal, 95);
  let offset = (resolution - sizeMod) * 0.5;

  if (cell.species === 3) {
    circle(x + resolution * 0.5, y + resolution * 0.5, sizeMod);
  } else {
    rect(x + offset, y + offset, sizeMod, sizeMod, cell.species === 2 ? 4 : 2);
  }
}

function stepEcosystem(fertilityMult, baseMetabolism) {
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let cur = grid[i][j];
      nextGrid[i][j].species = cur.species;
      nextGrid[i][j].energy = cur.energy;
      nextGrid[i][j].age = cur.age;
      nextGrid[i][j].trail = (cur.species !== 0 && cur.species !== 4) ? 1.0 : cur.trail * 0.82;
      nextGrid[i][j].trailHue = cur.trailHue;
      nextGrid[i][j].moved = false;
      if (nextGrid[i][j].trail < 0.05) {
        nextGrid[i][j].trail = 0;
      }
    }
  }

  let indices = [];
  for (let i = 0; i < cols * rows; i++) {
    indices.push(i);
  }
  shuffleArray(indices);

  for (let k = 0; k < indices.length; k++) {
    let idx = indices[k];
    let i = idx % cols;
    let j = floor(idx / cols);

    let cell = nextGrid[i][j];
    if (cell.moved || cell.species === 4) continue;

    let nut = nutrients[i][j];

    if (cell.species === 0) {
      let floraNeighbors = countNeighborsOfType(nextGrid, i, j, 1);
      if (floraNeighbors >= 1 && floraNeighbors <= 5 && nut > 0.44 && random(1) < nut * 0.30 * fertilityMult) {
        setCell(cell, 1, 0.75, 175);
      } else if (nut > 0.72 && random(1) < 0.015 * fertilityMult) {
        setCell(cell, 1, 0.65, 180);
      }
    } else if (cell.species === 1) {
      let floraNeighbors = countNeighborsOfType(nextGrid, i, j, 1);
      cell.age++;
      cell.energy = constrain(cell.energy + (nut - 0.42) * 0.08, 0.15, 1.0);
      cell.trailHue = 165;
      cell.moved = true;

      if (floraNeighbors > 6 || (cell.age > 90 && random(1) < 0.05)) {
        cell.species = 0;
        cell.energy = 0;
      }
    } else if (cell.species === 2) {
      cell.age++;
      cell.energy -= baseMetabolism;
      cell.trailHue = 40;
      cell.moved = true;

      if (cell.energy <= 0 || cell.age > 140) {
        cell.species = 0;
        cell.energy = 0;
        continue;
      }

      let target = findNeighborOfType(nextGrid, i, j, 1);
      if (target !== null) {
        cell.energy = min(cell.energy + 0.36, 1.7);

        if (cell.energy > 1.25) {
          cell.energy *= 0.52;
          setCell(nextGrid[target.x][target.y], 2, 0.65, 42);
        } else {
          moveCell(nextGrid, i, j, target.x, target.y);
        }
      } else {
        let step = findStepTowardType(nextGrid, i, j, 1, 2);
        if (step === null) {
          step = findNeighborOfType(nextGrid, i, j, 0);
        }
        if (step !== null && random(1) < 0.8) {
          moveCell(nextGrid, i, j, step.x, step.y);
        }
      }
    } else if (cell.species === 3) {
      cell.age++;
      cell.energy -= baseMetabolism * 0.92;
      cell.trailHue = 328;
      cell.moved = true;

      if (cell.energy <= 0 || cell.age > 130) {
        cell.species = 0;
        cell.energy = 0;
        continue;
      }

      let prey = findNeighborOfType(nextGrid, i, j, 2);
      if (prey !== null) {
        cell.energy = min(cell.energy + 0.72, 2.0);

        if (cell.energy > 1.45) {
          cell.energy *= 0.50;
          setCell(nextGrid[prey.x][prey.y], 3, 0.72, 330);
        } else {
          moveCell(nextGrid, i, j, prey.x, prey.y);
        }
      } else {
        let step = findStepTowardType(nextGrid, i, j, 2, 3);
        if (step === null) {
          step = findNeighborOfType(nextGrid, i, j, 0);
        }
        if (step !== null && random(1) < 0.85) {
          moveCell(nextGrid, i, j, step.x, step.y);
        }
      }
    }
  }

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      grid[i][j].species = nextGrid[i][j].species;
      grid[i][j].energy = nextGrid[i][j].energy;
      grid[i][j].age = nextGrid[i][j].age;
      grid[i][j].trail = nextGrid[i][j].trail;
      grid[i][j].trailHue = nextGrid[i][j].trailHue;
    }
  }
}

function moveCell(targetGrid, fromX, fromY, toX, toY) {
  let src = targetGrid[fromX][fromY];
  let dst = targetGrid[toX][toY];

  // Nunca sobrescreve rocha (especie 4)
  if (dst.species === 4) return;

  dst.species = src.species;
  dst.energy = src.energy;
  dst.age = src.age;
  dst.trail = 1.0;
  dst.trailHue = src.trailHue;
  dst.moved = true;

  src.species = 0;
  src.energy = 0;
  src.age = 0;
  src.trail = 0.9;
  src.moved = true;
}

function countNeighborsOfType(targetGrid, x, y, type) {
  let count = 0;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      if (i === 0 && j === 0) continue;
      let col = (x + i + cols) % cols;
      let row = (y + j + rows) % rows;
      if (targetGrid[col][row].species === type) {
        count++;
      }
    }
  }
  return count;
}

function findNeighborOfType(targetGrid, x, y, type) {
  let candidates = [];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      if (i === 0 && j === 0) continue;
      let col = (x + i + cols) % cols;
      let row = (y + j + rows) % rows;
      if (targetGrid[col][row].species === type) {
        candidates.push({ x: col, y: row });
      }
    }
  }
  if (candidates.length === 0) return null;
  return candidates[floor(random(candidates.length))];
}

function findStepTowardType(targetGrid, x, y, targetType, radius) {
  for (let r = 2; r <= radius; r++) {
    let found = [];
    for (let i = -r; i <= r; i++) {
      for (let j = -r; j <= r; j++) {
        if (abs(i) < r && abs(j) < r) continue;
        let col = (x + i + cols) % cols;
        let row = (y + j + rows) % rows;
        if (targetGrid[col][row].species === targetType) {
          let stepX = (x + constrain(i, -1, 1) + cols) % cols;
          let stepY = (y + constrain(j, -1, 1) + rows) % rows;
          if (targetGrid[stepX][stepY].species === 0) {
            found.push({ x: stepX, y: stepY });
          }
        }
      }
    }
    if (found.length > 0) {
      return found[floor(random(found.length))];
    }
  }
  return null;
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    let j = floor(random(i + 1));
    let temp = array[i];
    array[i] = array[j];
    array[j] = temp;
  }
}

function handleMouseBrush() {
  if (mouseIsPressed && mouseX >= 0 && mouseX < SIM_SIZE && mouseY >= 0 && mouseY < SIM_SIZE) {
    let mx = floor(mouseX / resolution);
    let my = floor(mouseY / resolution);

    if (brushMode === 5) {
      // Pulso de nutrientes numa area 5x5
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          let col = (mx + i + cols) % cols;
          let row = (my + j + rows) % rows;
          nutrients[col][row] = min(nutrients[col][row] + 0.35, 1.35);
        }
      }
      return;
    }

    let hueMap = { 1: 175, 2: 42, 3: 330, 4: 225 };
    let energyMap = { 1: 0.9, 2: 1.0, 3: 1.2, 4: 0 };

    let radius = brushMode === 4 ? 0 : 1;
    for (let i = -radius; i <= radius; i++) {
      for (let j = -radius; j <= radius; j++) {
        let col = (mx + i + cols) % cols;
        let row = (my + j + rows) % rows;
        if (brushMode === 4 || random(1) < 0.75) {
          setCell(grid[col][row], brushMode, energyMap[brushMode], hueMap[brushMode]);
        }
      }
    }
  }
}

function drawSidePanel() {
  push();
  // Fundo do painel lateral
  fill(235, 55, 9, 100);
  rect(SIM_SIZE, 0, PANEL_W, SIM_SIZE);

  // Linha divisoria
  stroke(230, 40, 22, 100);
  strokeWeight(1);
  line(SIM_SIZE, 0, SIM_SIZE, SIM_SIZE);
  noStroke();

  let x0 = SIM_SIZE + 16;

  // Titulo do painel
  fill(0, 0, 95, 100);
  textSize(12);
  textAlign(LEFT, TOP);
  text("CONTROLES DO SISTEMA", x0, 14);

  // Labels dos sliders
  fill(0, 0, 78, 100);
  textSize(10);
  text(`Velocidade: ${sliderSpeed.value()} fps`, x0, 38);
  text(`Fertilidade Solo: ${sliderFertility.value().toFixed(2)}x`, x0, 88);
  text(`Gasto Energia: ${sliderMetabolism.value().toFixed(3)}`, x0, 138);

  // Secao do Pincel
  fill(0, 0, 95, 100);
  textSize(11);
  text("FERRAMENTA DO MOUSE:", x0, 192);

  // Destaca botao ativo
  for (let b of brushButtons) {
    if (b.id === brushMode) {
      b.el.style('border', '1px solid #2dd4bf');
      b.el.style('background-color', '#1b2b38');
    } else {
      b.el.style('border', '1px solid #2e3750');
      b.el.style('background-color', '#161b29');
    }
  }

  // Status do Timer e Contadores
  let nextIn = ceil((SPAWN_INTERVAL - spawnTimerMs) / 1000);
  fill(0, 0, 75, 100);
  textSize(10);
  text(`Proximo par (+1H/+1P): ${nextIn}s`, x0, 380);

  fill(170, 80, 95, 100);
  text(`Flora: ${countFlora}`, x0, 400);
  fill(42, 90, 100, 100);
  text(`Herbivoros: ${countHerb}`, x0, 415);
  fill(330, 90, 100, 100);
  text(`Predadores: ${countPred}`, x0, 430);

  // Grafico Populacional em Tempo Real
  drawPopulationGraph(x0, 452, PANEL_W - 32, 110);

  // Atalhos no rodape do painel
  fill(0, 0, 60, 100);
  textSize(9);
  text("[1-5] Pincel | [R] Reset | [Espaco]", x0, SIM_SIZE - 22);
  pop();
}

function drawPopulationGraph(gx, gy, gw, gh) {
  push();
  fill(235, 65, 5, 100);
  stroke(230, 40, 22, 100);
  strokeWeight(1);
  rect(gx, gy, gw, gh, 4);

  if (popHistory.length < 2) {
    pop();
    return;
  }

  // Escala dinamica baseada no pico recente
  let maxVal = 50;
  for (let pt of popHistory) {
    if (pt.f > maxVal) maxVal = pt.f;
    if (pt.h > maxVal) maxVal = pt.h;
    if (pt.p > maxVal) maxVal = pt.p;
  }

  noFill();
  strokeWeight(1.5);

  // Linha Flora (Ciano)
  stroke(170, 80, 95, 95);
  beginShape();
  for (let i = 0; i < popHistory.length; i++) {
    let px = map(i, 0, MAX_HISTORY - 1, gx + 4, gx + gw - 4);
    let py = map(popHistory[i].f, 0, maxVal, gy + gh - 4, gy + 6);
    vertex(px, py);
  }
  endShape();

  // Linha Herbivoros (Laranja)
  stroke(42, 92, 100, 95);
  beginShape();
  for (let i = 0; i < popHistory.length; i++) {
    let px = map(i, 0, MAX_HISTORY - 1, gx + 4, gx + gw - 4);
    let py = map(popHistory[i].h, 0, maxVal, gy + gh - 4, gy + 6);
    vertex(px, py);
  }
  endShape();

  // Linha Predadores (Magenta)
  stroke(330, 92, 100, 95);
  beginShape();
  for (let i = 0; i < popHistory.length; i++) {
    let px = map(i, 0, MAX_HISTORY - 1, gx + 4, gx + gw - 4);
    let py = map(popHistory[i].p, 0, maxVal, gy + gh - 4, gy + 6);
    vertex(px, py);
  }
  endShape();

  pop();
}

function keyPressed() {
  if (key === '1') brushMode = 1;
  if (key === '2') brushMode = 2;
  if (key === '3') brushMode = 3;
  if (key === '4') brushMode = 4;
  if (key === '5') brushMode = 5;
  if (key === 'r' || key === 'R') {
    initEcosystem();
  }
  if (key === ' ') {
    paused = !paused;
    if (btnPause) btnPause.html(paused ? "Retomar" : "Pausar");
  }
}