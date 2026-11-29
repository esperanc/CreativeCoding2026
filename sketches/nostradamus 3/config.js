const SEED = 7;
const RAIO = 200;

// 1 = renderiza no tamanho real da janela. Subir para 2 deixa mais nítido em Retina
// e custa 4x mais pixels — foi o que pesou na entrega anterior.
const DENSIDADE_PIXEL = 1;

// true = desliga antialias e preserveDrawingBuffer via setAttributes (o p5 recria o contexto
// WebGL). Ganha GPU, mas em 2026-11-27 o Chrome travou com isso ligado; fica false até
// entender o porquê.
const AJUSTAR_WEBGL = false;

// true = imprime fps e o custo de cada seção do draw() no console, a cada 2 s.
// Deixar false na entrega.
const MEDIR_FPS = false;

const SOL = [1, 0.2, 0.3];

const CORES = {
  oceano: [52, 120, 210],
  terra: [95, 190, 105],
  gelo: [235, 240, 245],
  lago: [80, 160, 220],
  seco: [150, 120, 80],
  madeira: [110, 80, 50],
  folha: [40, 130, 70],
  predio: [200, 200, 205],
  luzCidade: [255, 220, 120],
  nuvem: [255, 255, 255],
  lua: [200, 200, 195],
  turvo: [105, 110, 75],
  leitoso: [215, 222, 228],
  oceanoPalido: [95, 115, 135],
  zonaMorta: [45, 70, 40],
  folhaMorta: [125, 125, 118],
  detrito: [140, 140, 145],
};

const QTD = {
  estrelas: 1800,
  arvores: 700,
  predios: 160,
  animaisTerra: 60,
  animaisMar: 50,
  barcos: 14,
  ursos: 12,
  nuvens: 18,
  avioes: 3,
  satelites: 6,
  detritos: 60,
};

const NOISE = {
  escalaContinente: 0.9,
  escalaDetalhe: 4.0,
  escalaUmidade: 6.0,
  fracaoTerra: 0.3,
  fracaoLago: 0.06,
};
