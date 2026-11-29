function modulosFaltando() {
  const presentes = {
    'config.js': typeof SEED !== 'undefined' && typeof NOISE !== 'undefined',
    'geometria.js': typeof criarIcosfera === 'function',
    'camera.js': typeof iniciarCamera === 'function',
    'espaco.js': typeof criarEstrelas === 'function' && typeof criarFundo === 'function',
    'luz.js': typeof acenderSol === 'function',
    'planeta.js': typeof criarPlaneta === 'function',
    'mar.js': typeof criarMar === 'function' && typeof criarZonasMortas === 'function',
    'cidades.js': typeof criarCidades === 'function' && typeof criarLuzes === 'function',
    'polos.js': typeof criarPolos === 'function',
    'gelo.js': typeof criarGelo === 'function',
    'vegetacao.js': typeof criarVegetacao === 'function' && typeof criarMataAntiga === 'function',
    'fauna.js': typeof criarFauna === 'function',
    'atmosfera.js': typeof criarNuvens === 'function',
    'orbita.js': typeof criarOrbita === 'function' && typeof criarDetritos === 'function',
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
  // Atributos do contexto WebGL, antes de qualquer desenho (o p5 recria o contexto aqui):
  // - antialias: o p5 liga quando o userAgent contém "safari" — e o do Chrome contém. MSAA na
  //   janela inteira era mais um motivo de Chrome pesar onde o Firefox não. As scanlines do
  //   CRT escondem o serrilhado.
  // - preserveDrawingBuffer: true por padrão no p5 2.x (para saveCanvas); força copiar o frame
  //   em vez de trocar o buffer. Não usamos.
  // - perPixelLighting: TEM que ficar true. O shader de luz por vértice do p5 2.2.3 está
  //   quebrado (include com typo, chama totalLight() que não existe): com false, nada com luz
  //   renderiza e o console despeja o shader. Já aconteceu; não tentar de novo.
  if (AJUSTAR_WEBGL) setAttributes({ alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, perPixelLighting: true, version: 2 });
  // Em tela Retina o p5 renderiza em 2x por padrão: 4x os pixels da janela inteira.
  // É o maior custo isolado do sketch e o que faz o Chrome engasgar onde o Firefox aguenta.
  // O visual é low-poly pixelado de propósito, então 1x não tira nada da estética.
  pixelDensity(DENSIDADE_PIXEL);
  noStroke();
  randomSeed(SEED);
  noiseSeed(SEED);
  iniciarCamera();
  iniciarEstado();
  criarEstrelas();
  criarPlaneta();
  criarMar();
  criarZonasMortas();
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
  criarLuzes();
  criarDetritos();
  criarMataAntiga();
  iniciarInterface();
  iniciarTelas();
}

// Medidor de desempenho: ligado por MEDIR_FPS no config.js. Mostra quanto cada seção
// do draw() custa, que é como se descobre quem está pesando antes de otimizar no escuro.
let medidas = {}, framesMedidos = 0;

function medir(nome, desenhar) {
  if (!MEDIR_FPS) return desenhar();
  const t = performance.now();
  desenhar();
  medidas[nome] = (medidas[nome] || 0) + (performance.now() - t);
}

function relatarMedidas() {
  if (++framesMedidos < 120) return;
  const total = Object.values(medidas).reduce((a, b) => a + b, 0) / framesMedidos;
  const linhas = Object.entries(medidas)
    .map(([nome, ms]) => [nome, ms / framesMedidos])
    .sort((a, b) => b[1] - a[1])
    .filter(([, ms]) => ms >= 0.01)
    .map(([nome, ms]) => `  ${nome.padEnd(12)} ${ms.toFixed(2)} ms`);
  console.log(`fps ${frameRate().toFixed(1)} | draw ${total.toFixed(2)} ms\n` + linhas.join('\n'));
  medidas = {};
  framesMedidos = 0;
}

// Relógio do sketch. Toda animação usa `tempo` (em "frames de 60 fps") e `dt` (quantos
// desses frames passaram desde o último draw), nunca frameCount: senão a 120 Hz (MacBook
// ProMotion) tudo anda 2x mais rápido, e a 30 fps tudo arrasta. dt é limitado a 3 para uma
// aba que volta do fundo não dar um pulo.
let tempo = 0, dt = 1, ultimoMs = 0;

function atualizarTempo() {
  const agora = millis();
  dt = ultimoMs ? Math.min(3, Math.max(0.25, (agora - ultimoMs) / (1000 / 60))) : 1;
  ultimoMs = agora;
  tempo += dt;
}

function draw() {
  background(0);
  atualizarTempo();
  atualizarEstado();
  atualizarCamera();
  medir('estrelas', desenharEstrelas);
  medir('cometa', desenharCometa);
  medir('luz', acenderSol);
  medir('fundo', desenharFundo);
  medir('planeta', desenharPlaneta);
  medir('mar', desenharMar);
  medir('lagos', desenharLagos);
  medir('gelo', desenharGelo);
  medir('cidades', desenharCidades);
  medir('polos', desenharPolos);
  medir('vegetacao', desenharVegetacao);
  medir('mataAntiga', desenharMataAntiga);
  medir('fauna', desenharFauna);
  medir('barcos', desenharBarcos);
  medir('rios', desenharRios);
  medir('nuvens', desenharNuvens);
  medir('orbita', desenharOrbita);
  medir('nevoa', desenharNevoa);
  if (MEDIR_FPS) relatarMedidas();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  ajustarPerspectiva();
}
