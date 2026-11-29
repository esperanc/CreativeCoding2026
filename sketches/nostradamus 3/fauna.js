let animais = [];

const CORES_TERRA = [[150, 110, 70], [200, 180, 140], [120, 120, 120], [180, 90, 60]];
const CORES_MAR = [[60, 80, 130], [90, 100, 120], [70, 120, 150]];

let barcos = [];
const CORES_CASCO = [[200, 60, 50], [240, 240, 235], [50, 70, 110], [230, 180, 60]];

function criarBarcos() {
  barcos = [];
  for (const face of sortearFaces('oceano', QTD.barcos)) {
    const vizinhas = vizinhosDaFace(face.indice);
    if (!vizinhas.every((j) => superficie[j].tipo === 'oceano')) continue;
    const n = face.normal;
    barcos.push({
      normal: n,
      tamanho: RAIO * random(0.03, 0.045),
      corIdx: Math.floor(random(CORES_CASCO.length)), fase: random(TWO_PI), giro: random(TWO_PI),
    });
  }
  for (const b of barcos) b.base = baseDaNormal(b.normal);
  geoBarcos = CORES_CASCO.map(montarBarco);
}

// O casco inteiro vira uma geometria só, de tamanho 1, assada uma vez por cor. Desenhar
// um barco passa a ser 1 model() em vez de 5 primitivas; o balanço continua na matriz.
let geoBarcos = [];

function montarBarco(cor) {
  return buildGeometry(() => {
    fill(cor[0], cor[1], cor[2]);
    push(); translate(0, 0.12, 0); box(1, 0.22, 0.4); pop();
    push(); translate(0.55, 0.12, 0); rotateZ(-HALF_PI); scale(1, 1, 0.4); cone(0.2, 0.25, 4, 1); pop();
    fill(245);
    push(); translate(-0.1, 0.35, 0); box(0.35, 0.24, 0.3); pop();
    fill(90, 70, 50);
    push(); translate(0.15, 0.55, 0); cylinder(0.025, 0.7, 4, 1); pop();
  });
}

function desenharBarcos() {
  push();
  noStroke();
  const r = raioMar();
  for (const b of barcos) {
    const t = tempo * 0.04 + b.fase;
    push();
    posicionarComBase(b.base, [b.normal[0] * r, b.normal[1] * r, b.normal[2] * r]);
    rotateY(b.giro);
    rotateZ(Math.sin(t * 0.8) * 0.06);
    rotateX(Math.cos(t * 0.6) * 0.05);
    scale(b.tamanho);
    translate(0, Math.sin(t) * 0.04, 0);
    model(geoBarcos[b.corIdx]);
    pop();
  }
  pop();
}

// Cada bicho eram 3 a 6 primitivas por frame (~580 chamadas no total). Agora o corpo
// inteiro é assado numa geometria de tamanho 1 por cor, e desenhar um bicho é 1 model().
// A animação (balanço, giro) continua na matriz, então nada é reconstruído por frame.
let geoAnimaisTerra = [], geoAnimaisMar = [];
let geoDoenteTerra = null, geoDoenteMar = null;
const COR_URSO = [245, 245, 240];
// PFAS: o bicho perde a cor e para de se mexer. Geometria cinza, animação congelada.
const COR_DOENTE = [150, 150, 148];

function montarAnimalTerra(cor) {
  return buildGeometry(() => {
    fill(cor[0], cor[1], cor[2]);
    box(1, 0.6, 0.5);
    push(); translate(0.55, 0.3, 0); box(0.4, 0.4, 0.4); pop();
    fill(cor[0] * 0.7, cor[1] * 0.7, cor[2] * 0.7);
    for (const [x, z] of [[-0.35, -0.2], [0.35, -0.2], [-0.35, 0.2], [0.35, 0.2]]) {
      push(); translate(x, -0.45, z); box(0.14, 0.3, 0.14); pop();
    }
  });
}

function montarAnimalMar(cor) {
  return buildGeometry(() => {
    fill(cor[0], cor[1], cor[2]);
    push(); scale(1, 0.35, 0.5); sphere(0.55, 6, 4); pop();
    push(); translate(-0.6, 0, 0); rotateZ(HALF_PI); scale(1, 1, 0.2); cone(0.3, 0.35, 4, 1); pop();
    push(); translate(0, 0.2, 0); scale(0.3, 1, 0.1); cone(0.3, 0.3, 4, 1); pop();
  });
}

function criarFauna() {
  animais = [];
  for (const face of sortearFaces('terra', QTD.animaisTerra)) {
    ocuparFaceEVizinhas(face);
    animais.push({
      tipo: 'terra', pos: face.centro, normal: face.normal, altura: face.altura,
      tamanho: RAIO * random(0.02, 0.03),
      corIdx: Math.floor(random(CORES_TERRA.length)), fase: random(TWO_PI), giro: random(TWO_PI),
    });
  }
  for (const face of sortearFaces('gelo', QTD.ursos)) {
    ocuparFaceEVizinhas(face);
    animais.push({
      tipo: 'terra', pos: face.centro, normal: face.normal,
      tamanho: RAIO * random(0.024, 0.032),
      corIdx: CORES_TERRA.length, fase: random(TWO_PI), giro: random(TWO_PI),
      fatia: fatiaDoGelo(face.normal[1], GELO.latMin, GELO.fatias),
    });
  }
  for (const face of sortearFaces('oceano', QTD.animaisMar)) {
    animais.push({
      tipo: 'mar', normal: face.normal, anel: face.anel,
      tamanho: RAIO * random(0.024, 0.036),
      corIdx: Math.floor(random(CORES_MAR.length)), fase: random(TWO_PI), giro: random(TWO_PI),
    });
  }
  for (const a of animais) a.base = baseDaNormal(a.normal);
  geoAnimaisTerra = [...CORES_TERRA, COR_URSO].map(montarAnimalTerra);
  geoAnimaisMar = CORES_MAR.map(montarAnimalMar);
  geoDoenteTerra = montarAnimalTerra(COR_DOENTE);
  geoDoenteMar = montarAnimalMar(COR_DOENTE);
}

function desenharFauna() {
  push();
  noStroke();
  const r = raioMar();
  for (let i = 0; i < animais.length; i++) {
    const a = animais[i];
    if (efeitos.fauna > ((i + 1) * 0.6180339887) % 1) continue;
    if (a.fatia !== undefined && alfaDaFatia(a.fatia, efeitos.gelo, GELO.fatias) < 0.5) continue;
    if (a.altura !== undefined && a.altura < r) continue;
    if (a.tipo === 'mar' && alfaDaZona(a.anel) >= 0.5) continue;
    // Limiar deslocado em relação ao de sumir, para não adoecerem na mesma ordem em que somem.
    const doente = efeitos.pfas > ((i + 1) * 0.6180339887 + 0.5) % 1;
    const t = doente ? a.fase : tempo * 0.05 + a.fase;
    push();
    const rm = r * 0.997;
    posicionarComBase(a.base, a.tipo === 'mar' ? [a.normal[0] * rm, a.normal[1] * rm, a.normal[2] * rm] : a.pos);
    rotateY(a.giro);
    if (a.tipo === 'terra') {
      scale(a.tamanho);
      translate(0, 0.55 + Math.abs(Math.sin(t)) * 0.08, 0);
      model(doente ? geoDoenteTerra : geoAnimaisTerra[a.corIdx]);
    } else {
      scale(a.tamanho * 0.8);
      translate(0, Math.sin(t) * 0.06, 0);
      rotateY(Math.sin(t * 0.5) * 0.2);
      model(doente ? geoDoenteMar : geoAnimaisMar[a.corIdx]);
    }
    pop();
  }
  pop();
}
