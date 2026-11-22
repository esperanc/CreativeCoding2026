/**
 * Projeto Final - Parte 2: Automato Celular Organico (Ecossistema)
 * Evolucao da Parte 1: multiplas especies (Flora, Herbivoros, Predadores),
 * mapa de nutrientes com Perlin Noise e bioluminescencia residual.
 */

let cols;
let rows;
const resolution = 10;

let grid;
let nextGrid;
let nutrients;

// Especies: 0 = vazio, 1 = Flora, 2 = Herbivoro, 3 = Predador
let brushSpecies = 1;
let paused = false;
let noiseOffsetZ = 0;

function setup() {
  createCanvas(600, 600);
  colorMode(HSB, 360, 100, 100, 100);
  noStroke();
  frameRate(18);

  cols = floor(width / resolution);
  rows = floor(height / resolution);

  grid = create2DArray(cols, rows);
  nextGrid = create2DArray(cols, rows);
  nutrients = createNutrientMap(cols, rows);

  initEcosystem();
}

function draw() {
  background(235, 65, 6, 100);

  handleMouseBrush();

  // Evolui lentamente o mapa de nutrientes no fundo
  if (!paused && frameCount % 4 === 0) {
    noiseOffsetZ += 0.015;
    updateNutrientMap();
  }

  // Renderiza nutrientes do solo e celulas (vivas ou rastro energetico)
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let nut = nutrients[i][j];
      if (nut > 0.55) {
        fill(165, 55, map(nut, 0.55, 1.0, 7, 15), 100);
        rect(i * resolution, j * resolution, resolution, resolution);
      }

      let cell = grid[i][j];
      if (cell.species !== 0 || cell.trail > 0.05) {
        drawCell(i, j, cell);
      }
    }
  }

  if (!paused) {
    stepEcosystem();
  }

  drawHUD();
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
        trailHue: 175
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

function updateNutrientMap() {
  let scale = 0.09;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      nutrients[i][j] = noise(i * scale, j * scale, noiseOffsetZ);
    }
  }
}

function initEcosystem() {
  noiseSeed(millis());
  noiseOffsetZ = 0;
  updateNutrientMap();

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let nut = nutrients[i][j];
      let r = random(1);

      grid[i][j].age = 0;
      grid[i][j].trail = 0;

      if (nut > 0.5 && r < 0.35) {
        // Flora nasce onde ha mais nutrientes
        setCell(grid[i][j], 1, random(0.6, 1.0), 175);
      } else if (r < 0.045) {
        // Herbivoros espalhados
        setCell(grid[i][j], 2, random(0.7, 1.0), 42);
      } else if (r < 0.058) {
        // Predadores em menor quantidade
        setCell(grid[i][j], 3, random(0.8, 1.0), 330);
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
  cell.trail = 1.0;
  cell.trailHue = hueVal;
}

function drawCell(i, j, cell) {
  let x = i * resolution;
  let y = j * resolution;

  let hueVal = cell.trailHue;
  let satVal = 85;
  let briVal = map(cell.trail, 0, 1, 10, 100);
  let sizeMod = map(cell.trail, 0, 1, resolution * 0.25, resolution * 0.92);

  if (cell.species === 1) {
    // Flora: ciano para verde-esmeralda conforme envelhece
    hueVal = map(constrain(cell.age, 1, 40), 1, 40, 180, 135);
    satVal = 80;
    briVal = map(cell.energy, 0, 1, 55, 95);
    sizeMod = resolution * 0.85;
  } else if (cell.species === 2) {
    // Herbivoro: dourado / laranja vibrante
    hueVal = map(constrain(cell.energy, 0, 1.5), 0, 1.5, 22, 50);
    satVal = 92;
    briVal = 100;
    sizeMod = resolution * 0.92;
  } else if (cell.species === 3) {
    // Predador: magenta / vermelho neon
    hueVal = map(constrain(cell.energy, 0, 1.5), 0, 1.5, 350, 315);
    satVal = 95;
    briVal = 100;
    sizeMod = resolution * 0.95;
  }

  fill(hueVal, satVal, briVal, 95);
  let offset = (resolution - sizeMod) * 0.5;

  if (cell.species === 3) {
    // Predadores tem formato circular mais marcado
    circle(x + resolution * 0.5, y + resolution * 0.5, sizeMod);
  } else {
    rect(x + offset, y + offset, sizeMod, sizeMod, cell.species === 2 ? 4 : 2);
  }
}

function stepEcosystem() {
  // Copia estado base e decai rastros
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let cur = grid[i][j];
      nextGrid[i][j].species = cur.species;
      nextGrid[i][j].energy = cur.energy;
      nextGrid[i][j].age = cur.age;
      nextGrid[i][j].trail = cur.species !== 0 ? 1.0 : cur.trail * 0.82;
      nextGrid[i][j].trailHue = cur.trailHue;
      if (nextGrid[i][j].trail < 0.05) {
        nextGrid[i][j].trail = 0;
      }
    }
  }

  // Ordem aleatoria de processamento para evitar vies direcional no movimento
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
    let nut = nutrients[i][j];

    if (cell.species === 0) {
      // Espaco vazio: chance de brotar Flora se houver vizinhos de Flora e nutrientes
      let floraNeighbors = countNeighborsOfType(nextGrid, i, j, 1);
      if (floraNeighbors >= 2 && floraNeighbors <= 4 && nut > 0.48 && random(1) < nut * 0.28) {
        setCell(cell, 1, 0.7, 175);
      } else if (nut > 0.74 && random(1) < 0.008) {
        // Germinacao espontanea em areas muito ferteis
        setCell(cell, 1, 0.6, 180);
      }
    } else if (cell.species === 1) {
      // FLORA: cresce com nutrientes e morre se superpopulacao ou velhice
      let floraNeighbors = countNeighborsOfType(nextGrid, i, j, 1);
      cell.age++;
      cell.energy = constrain(cell.energy + (nut - 0.45) * 0.08, 0.1, 1.0);
      cell.trailHue = 165;

      if (floraNeighbors > 6 || (cell.age > 80 && random(1) < 0.06)) {
        cell.species = 0;
        cell.energy = 0;
      }
    } else if (cell.species === 2) {
      // HERBIVORO: procura Flora para comer, gasta energia para viver e se reproduz
      cell.age++;
      cell.energy -= 0.065;
      cell.trailHue = 40;

      if (cell.energy <= 0 || cell.age > 95) {
        cell.species = 0;
        cell.energy = 0;
        continue;
      }

      let target = findNeighborOfType(nextGrid, i, j, 1);
      if (target !== null) {
        // Come a flora e ganha energia
        cell.energy = min(cell.energy + 0.42, 1.6);

        if (cell.energy > 1.15) {
          // Reproduz deixando filhote na celula comida
          cell.energy *= 0.55;
          setCell(nextGrid[target.x][target.y], 2, 0.65, 42);
        } else {
          // Move-se para onde estava a flora
          moveCell(nextGrid, i, j, target.x, target.y);
        }
      } else {
        // Caminha aleatoriamente para espaco vazio
        let emptySpot = findNeighborOfType(nextGrid, i, j, 0);
        if (emptySpot !== null && random(1) < 0.75) {
          moveCell(nextGrid, i, j, emptySpot.x, emptySpot.y);
        }
      }
    } else if (cell.species === 3) {
      // PREDADOR: caca Herbivoros, tem metabolismo rapido
      cell.age++;
      cell.energy -= 0.085;
      cell.trailHue = 328;

      if (cell.energy <= 0 || cell.age > 85) {
        cell.species = 0;
        cell.energy = 0;
        continue;
      }

      let prey = findNeighborOfType(nextGrid, i, j, 2);
      if (prey !== null) {
        cell.energy = min(cell.energy + 0.65, 1.8);

        if (cell.energy > 1.3) {
          // Divide-se apos cacar
          cell.energy *= 0.52;
          setCell(nextGrid[prey.x][prey.y], 3, 0.75, 330);
        } else {
          moveCell(nextGrid, i, j, prey.x, prey.y);
        }
      } else {
        // Procura espaco vazio ou passa por cima de flora sem destrui-la
        let emptySpot = findNeighborOfType(nextGrid, i, j, 0);
        if (emptySpot !== null && random(1) < 0.85) {
          moveCell(nextGrid, i, j, emptySpot.x, emptySpot.y);
        }
      }
    }
  }

  // Atualiza grade principal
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

  dst.species = src.species;
  dst.energy = src.energy;
  dst.age = src.age;
  dst.trail = 1.0;
  dst.trailHue = src.trailHue;

  src.species = 0;
  src.energy = 0;
  src.age = 0;
  src.trail = 0.9;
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

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    let j = floor(random(i + 1));
    let temp = array[i];
    array[i] = array[j];
    array[j] = temp;
  }
}

function handleMouseBrush() {
  if (mouseIsPressed && mouseX >= 0 && mouseX < width && mouseY >= 0 && mouseY < height) {
    let mx = floor(mouseX / resolution);
    let my = floor(mouseY / resolution);

    let hueMap = { 1: 175, 2: 42, 3: 330 };
    let energyMap = { 1: 0.9, 2: 1.0, 3: 1.1 };

    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        let col = (mx + i + cols) % cols;
        let row = (my + j + rows) % rows;
        if (random(1) < 0.7) {
          setCell(grid[col][row], brushSpecies, energyMap[brushSpecies], hueMap[brushSpecies]);
        }
      }
    }
  }
}

function drawHUD() {
  push();
  fill(235, 60, 5, 80);
  rect(0, height - 28, width, 28);

  let names = { 1: "1: Flora (Ciano)", 2: "2: Herbivoro (Laranja)", 3: "3: Predador (Magenta)" };
  fill(0, 0, 90, 90);
  textSize(11);
  textAlign(LEFT, CENTER);
  text(`Pincel: ${names[brushSpecies]}  |  [1-3] Especie  |  [R] Reset  |  [Espaco] Pausa`, 12, height - 14);
  pop();
}

function keyPressed() {
  if (key === '1') brushSpecies = 1;
  if (key === '2') brushSpecies = 2;
  if (key === '3') brushSpecies = 3;
  if (key === 'r' || key === 'R') {
    initEcosystem();
  }
  if (key === ' ') {
    paused = !paused;
  }
}
