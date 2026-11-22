function modulosFaltando() {
  const presentes = {
    'config.js': typeof SEED !== 'undefined' && typeof NOISE !== 'undefined',
    'geometria.js': typeof criarIcosfera === 'function',
    'camera.js': typeof iniciarCamera === 'function',
    'espaco.js': typeof criarEstrelas === 'function' && typeof criarFundo === 'function',
    'luz.js': typeof acenderSol === 'function',
    'planeta.js': typeof criarPlaneta === 'function',
    'mar.js': typeof criarMar === 'function',
    'cidades.js': typeof criarCidades === 'function',
    'polos.js': typeof criarPolos === 'function',
    'gelo.js': typeof criarGelo === 'function',
    'vegetacao.js': typeof criarVegetacao === 'function',
    'fauna.js': typeof criarFauna === 'function',
    'atmosfera.js': typeof criarNuvens === 'function',
    'orbita.js': typeof criarOrbita === 'function',
    'interface.js': typeof iniciarInterface === 'function',
    'dados.js': typeof COMPOSTOS !== 'undefined',
    'icones.js': typeof ICONE_APP !== 'undefined',
    'telas.js': typeof iniciarTelas === 'function',
    'estado.js': typeof iniciarEstado === 'function',
    'matrix.js': typeof iniciarMatrix === 'function',
  };
  return Object.keys(presentes).filter((k) => !presentes[k]);
}

function esperarModulos(limiteMs = 10000) {
  return new Promise((resolve, reject) => {
    const inicio = Date.now();
    (function checar() {
      const faltando = modulosFaltando();
      if (faltando.length === 0) return resolve();
      if (Date.now() - inicio > limiteMs) {
        return reject(new Error(`Arquivos não carregados: ${faltando.join(', ')}`));
      }
      setTimeout(checar, 50);
    })();
  });
}

async function setup() {
  await esperarModulos();

  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke();
  randomSeed(SEED);
  noiseSeed(SEED);
  iniciarCamera();
  iniciarEstado();
  criarEstrelas();
  criarPlaneta();
  criarMar();
  criarCidades();
  criarPolos();
  criarGelo();
  criarFauna();
  criarBarcos();
  criarVegetacao();
  criarRios();
  criarNuvens();
  criarOrbita();
  criarFundo();
  criarExpansao();
  iniciarInterface();
  iniciarTelas();
}

function draw() {
  background(0);
  atualizarEstado();
  atualizarCamera();
  desenharEstrelas();
  desenharCometa();
  acenderSol();
  desenharFundo();
  desenharPlaneta();
  desenharMar();
  desenharLagos();
  desenharGelo();
  desenharCidades();
  desenharPolos();
  desenharVegetacao();
  desenharFauna();
  desenharBarcos();
  desenharRios();
  desenharNuvens();
  desenharOrbita();
  desenharNevoa();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  ajustarPerspectiva();
}
