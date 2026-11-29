// Escola de gráficos — Enade das Licenciaturas 2025
// Gabriella S. Murta Pinheiro — Creative Coding 2026 — projeto final, etapa 3
//
// Um pátio de escola para explorar a presença de gráficos na prova do Enade das
// Licenciaturas 2025 (cursos presenciais):
//  - a abertura, com música, e um passeio da câmera pela escola;
//  - a piscina de bolinhas: cada bolinha é uma questão das 17 provas (questões 31 a 80)
//    ou da Formação Geral (1 a 30), 880 ao todo. As 22 em que o gráfico é necessário
//    para responder (essenciais ou de construção) têm a cor da sua licenciatura. Dá para
//    mexer, chacoalhar e pegar as bolinhas; as coloridas abrem a questão para resolver;
//  - três salas de aula com as luzes acesas, cada uma com uma visualização na lousa,
//    com legendas que funcionam como botões.
//
// Arquivos: este sketch.js (os dados estão no fim dele), style.css e a pasta "questoes",
// com as imagens das 22 questões (cada imagem só é baixada quando a questão é aberta).
// Funciona com o p5.js 1.x e 2.x.
//
// Para rodar leve:
//  - o cenário fixo (escola, parquinho, árvores, cidade, piscina) é montado uma vez só
//    numa geometria única (buildGeometry) e desenhado com uma chamada (model);
//  - as bolinhas paradas também viram uma geometria única; só se desenham uma a uma
//    enquanto se mexem;
//  - as texturas são imagens fixas, enviadas à placa de vídeo uma vez só;
//  - a cena só é redesenhada quando algo muda (noLoop/loop): parada, não gasta nada;
//  - se ficar lento, a resolução da tela cai sozinha para 1.
//
// Partes deste arquivo:
//  1. principal: dados, setup, draw
//  2. câmera, abertura e navegação
//  3. mouse e teclado
//  4. o cenário de fora (escola, parquinho, árvores, cidade)
//  5. as salas de aula
//  6. as lousas (as três visualizações)
//  7. a piscina (física, mexer, pegar)
//  8. a interface (painel, menu, cards, a questão para resolver)
//  9. a música
// 10. os dados

// ================================================================ AS IMAGENS DAS QUESTÕES
// As 22 questões com gráfico têm a imagem do enunciado num arquivo .jpg. O sketch procura
// primeiro na pasta "questoes" e, se não achar, solto ao lado do sketch.js. Cada caminho
// fica escrito por inteiro, numa linha só, porque o editor web do p5 só encontra os
// arquivos do projeto quando eles aparecem assim no código. (A lista dos arquivos soltos
// vem antes da lista da pasta de propósito: assim o editor não confunde uma com a outra.)
const IMAGENS_SOLTAS = {
  'Ciências Biológicas|47': 'ciencias-biologicas-47.jpg',
  'Ciências Biológicas|50': 'ciencias-biologicas-50.jpg',
  'Ciências Biológicas|52': 'ciencias-biologicas-52.jpg',
  'Ciências Biológicas|66': 'ciencias-biologicas-66.jpg',
  'Ciências Biológicas|67': 'ciencias-biologicas-67.jpg',
  'Física|68': 'fisica-68.jpg',
  'Física|70': 'fisica-70.jpg',
  'Física|76': 'fisica-76.jpg',
  'Geografia|48': 'geografia-48.jpg',
  'Geografia|64': 'geografia-64.jpg',
  'Geografia|65': 'geografia-65.jpg',
  'Letras – Inglês|70': 'letras-ingles-70.jpg',
  'Matemática|42': 'matematica-42.jpg',
  'Matemática|43': 'matematica-43.jpg',
  'Matemática|47': 'matematica-47.jpg',
  'Matemática|48': 'matematica-48.jpg',
  'Matemática|62': 'matematica-62.jpg',
  'Matemática|64': 'matematica-64.jpg',
  'Matemática|67': 'matematica-67.jpg',
  'Matemática|70': 'matematica-70.jpg',
  'Matemática|78': 'matematica-78.jpg',
  'Química|56': 'quimica-56.jpg',
};
const IMAGENS_NA_PASTA = {
  'Ciências Biológicas|47': 'questoes/ciencias-biologicas-47.jpg',
  'Ciências Biológicas|50': 'questoes/ciencias-biologicas-50.jpg',
  'Ciências Biológicas|52': 'questoes/ciencias-biologicas-52.jpg',
  'Ciências Biológicas|66': 'questoes/ciencias-biologicas-66.jpg',
  'Ciências Biológicas|67': 'questoes/ciencias-biologicas-67.jpg',
  'Física|68': 'questoes/fisica-68.jpg',
  'Física|70': 'questoes/fisica-70.jpg',
  'Física|76': 'questoes/fisica-76.jpg',
  'Geografia|48': 'questoes/geografia-48.jpg',
  'Geografia|64': 'questoes/geografia-64.jpg',
  'Geografia|65': 'questoes/geografia-65.jpg',
  'Letras – Inglês|70': 'questoes/letras-ingles-70.jpg',
  'Matemática|42': 'questoes/matematica-42.jpg',
  'Matemática|43': 'questoes/matematica-43.jpg',
  'Matemática|47': 'questoes/matematica-47.jpg',
  'Matemática|48': 'questoes/matematica-48.jpg',
  'Matemática|62': 'questoes/matematica-62.jpg',
  'Matemática|64': 'questoes/matematica-64.jpg',
  'Matemática|67': 'questoes/matematica-67.jpg',
  'Matemática|70': 'questoes/matematica-70.jpg',
  'Matemática|78': 'questoes/matematica-78.jpg',
  'Química|56': 'questoes/quimica-56.jpg',
};

// ================================================================ 1. PRINCIPAL

let D;                 // o conteúdo de questoes.json
let pronto = false;    // fica verdadeiro quando tudo está carregado
let ESTADO = 'carregando'; // 'abertura' | 'tour' | 'patio' | 'voo' | 'piscina' | 'sala'
let SALA = 0;          // 1, 2 ou 3 quando ESTADO é 'sala'
const GEO = { cenario: null, bolas: null, sala: [null, null, null, null] }; // geometrias montadas uma vez

const LARANJA = '#E08300';
const GIZ = '#F3F0E4';
// as categorias, com os nomes da página de visualização
const CATN = { S: 'Sem gráfico', E: 'Gráfico essencial', K: 'Gráfico de construção', X: 'Gráfico de contexto' };
const GQN = { 'conteúdo': 'Gráfico essencial', 'uso do gráfico': 'Gráfico de construção', 'contexto': 'Gráfico de contexto',
  'anulada pelo Inep': 'Gráfico (questão anulada pelo Inep)', 'desconsiderada pela TRI': 'Gráfico (desconsiderada pela TRI)' };

let ITEM = {};         // "licenciatura|questão" → dados da questão (acertos, dificuldade, categoria)
let LINHAS = [];       // as 17 licenciaturas, das que têm mais gráficos para as que têm menos
let QUESTOES = [];     // as 880 questões
let L9 = [], L6 = [];  // as licenciaturas com algum gráfico (9) e com gráficos essenciais (6)

async function setup() {
  try {
    createCanvas(windowWidth, windowHeight, WEBGL);
    pixelDensity(Math.min(displayDensity(), 1.5)); // telas de alta densidade: até 1,5 (cai para 1 se ficar lento)
    noStroke();
    criaInterface();
    preparaMusica();
    D = DADOS;
    preparaDados();
    await fontesProntas();
    preparaTexturas();
    preparaSalas();
    preparaLousas();
    enchePiscina();
    for (let i = 0; i < 450 && !dormindo; i++) passoFisica(); // as bolinhas assentam antes de abrir
    GEO.cenario = buildGeometry(estruturaExterior);           // o cenário fixo, montado uma vez
    posicionaCamera(TOUR[0]);
    ESTADO = 'abertura';
    pronto = true;
    atualizaInterface();
    pedeQuadros(500);
  } catch (erro) { // se algo falhar, a abertura mostra o erro em vez de ficar carregando
    console.error(erro);
    const bt = document.getElementById('bt-comecar');
    if (bt) bt.textContent = 'Erro ao carregar: ' + erro.message;
  }
}

function preparaDados() {
  D.gq['Formação Geral'] = D.gq['Formação Geral'] || { 28: 'contexto' };
  ITEM = {};
  for (const it of D.itens) ITEM[it.l + '|' + it.q] = it;
  L9 = Object.keys(D.cores);
  L6 = L9.slice(0, 6);
  const nGraficos = l => Object.keys(D.gq[l] || {}).length;
  LINHAS = D.licenciaturas.slice().sort((a, b) => nGraficos(b) - nGraficos(a) || a.localeCompare(b, 'pt'));
  QUESTOES = [];
  const nova = (l, q, fg) => {
    const chave = l + '|' + q, it = ITEM[chave] || null, gq = (D.gq[l] || {})[q] || null;
    QUESTOES.push({ l, q, fg, key: chave, it, gq, grafico: !!it && (it.cat === 'E' || it.cat === 'K') });
  };
  for (let q = 1; q <= 30; q++) nova('Formação Geral', q, true);
  for (const l of LINHAS) for (let q = 31; q <= 80; q++) nova(l, q, false);
}

// espera as fontes das lousas (no máximo 3 segundos)
async function fontesProntas() {
  if (!document.fonts) return;
  const espera = Promise.all(['64px Caveat', '24px "Atkinson Hyperlegible"', 'bold 24px "Atkinson Hyperlegible"', '24px Fredoka'].map(f => document.fonts.load(f)));
  await Promise.race([espera, new Promise(r => setTimeout(r, 3000))]).catch(() => {});
}

function draw() {
  if (!pronto) { background(196, 240, 236); return; }
  atualizaAnimacoes();
  atualizaCamera();
  passoFisica();
  aplicaCamera();
  if (SALA) desenhaSala(SALA); // dentro de uma sala (também durante a entrada)
  else desenhaExterior();
  // só continua desenhando enquanto algo se mexe; parada, a cena fica como está
  const ocupado = ANIM.length > 0 || !dormindo || MAO.ativa || ARRASTO !== null;
  vigiaDesempenho(ocupado);
  if (!ocupado && millis() > ativoAte) noLoop();
}

// pede para a cena ser redesenhada (por ms milissegundos, no mínimo um quadro)
let ativoAte = 0;
function pedeQuadros(ms = 100) {
  ativoAte = Math.max(ativoAte, millis() + ms);
  if (!isLooping()) loop();
}

// se os quadros ficarem lentos por uns segundos, desenha com menos pixels
let mediaQuadro = 16, quadrosLentos = 0;
function vigiaDesempenho(ocupado) {
  if (!ocupado || deltaTime > 250) return; // pausas (noLoop) não contam
  mediaQuadro = mediaQuadro * 0.94 + deltaTime * 0.06;
  if (mediaQuadro > 42 && pixelDensity() > 1) {
    if (++quadrosLentos > 60) { pixelDensity(1); quadrosLentos = 0; }
  } else quadrosLentos = 0;
}

function desenhaExterior() {
  background(COR.ceu);
  // luz: ambiente clara (visual de desenho) e um sol de cima, vindo da direita
  ambientLight(165);
  directionalLight(115, 110, 100, 0.35, 1, -0.45);
  specularMaterial(0);
  fill(255); model(GEO.cenario);   // todo o cenário fixo, numa chamada só
  texturasEscola();                // as paredes pintadas da escola
  desenhaBolasNoPatio();
  // as janelas das salas com visualização: luz acesa, desenhadas sem sombra para brilhar
  noLights();
  desenhaJanelasAcesas();
}

function liberaGeometria(g) { if (g && typeof freeGeometry === 'function') freeGeometry(g); }

function windowResized() { resizeCanvas(windowWidth, windowHeight); pedeQuadros(); }

// pequenas contas com vetores [x, y, z]
const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mult3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const ponto3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const suave = x => { x = constrain(x, 0, 1); return x * x * (3 - 2 * x); };
const suave2 = x => { x = constrain(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const fmt = (v, d = 1) => v == null ? '—' : v.toFixed(d).replace('.', ',');
const sinal = (v, d = 1) => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v), d);
function embaralha(a) { for (let i = a.length - 1; i > 0; i--) { const j = floor(random(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ================================================================ 2. CÂMERA, ABERTURA E NAVEGAÇÃO
// A câmera é guardada em metros, com a altura para cima: olho, alvo e ângulo de visão.
// O p5 usa o y para baixo e unidades de cena (M por metro); aplicaCamera faz a conversão.

const CAM = { olho: [0, 2, 40], alvo: [0, 3, -15], fov: 60 };

function aplicaCamera() {
  perspective(CAM.fov * PI / 180, width / height, SALA ? 4 : 10, 90000);
  camera(CAM.olho[0] * M, -CAM.olho[1] * M, CAM.olho[2] * M, CAM.alvo[0] * M, -CAM.alvo[1] * M, CAM.alvo[2] * M, 0, 1, 0);
}
function posicionaCamera(v) { CAM.olho = v.olho.slice(); CAM.alvo = v.alvo.slice(); if (v.fov) CAM.fov = v.fov; }

// o raio que sai do olho e passa pelo ponto (mx, my) da tela: origem e direção, em metros
function raioDoMouse(mx, my) {
  const f = norma3(sub3(CAM.alvo, CAM.olho)), r = norma3(cruz3(f, [0, 1, 0])), u = cruz3(r, f);
  const t = Math.tan(CAM.fov * PI / 360), nx = (2 * mx / width - 1) * t * width / height, ny = (1 - 2 * my / height) * t;
  return { o: CAM.olho.slice(), d: norma3([f[0] + r[0] * nx + u[0] * ny, f[1] + r[1] * nx + u[1] * ny, f[2] + r[2] * nx + u[2] * ny]) };
}

// ---------------------------------------------------------------- animações
// Cada animação recebe u, de 0 a 1, e termina sozinha. anima() devolve uma promessa,
// e assim as etapas de um percurso se encadeiam com await.
let ANIM = [];
let NAV = 0; // cada navegação nova cancela a anterior
function anima(dur, passo) { pedeQuadros(); return new Promise(res => ANIM.push({ t0: millis(), dur, passo, res })); }
function atualizaAnimacoes() {
  const t = millis();
  for (const a of ANIM.slice()) {
    const u = Math.min(1, (t - a.t0) / a.dur);
    a.passo(u);
    if (u >= 1) { ANIM.splice(ANIM.indexOf(a), 1); a.res(); }
  }
}
function encerraAnimacoes() { const v = ANIM; ANIM = []; for (const a of v) a.res(); }
// leva a câmera até outra vista, num arco (arco: quantos metros ela sobe no meio do caminho)
function voo(para, dur = 1800, arco = 0) {
  const de = { olho: CAM.olho.slice(), alvo: CAM.alvo.slice(), fov: CAM.fov };
  return anima(dur, u => {
    const s = suave2(u);
    CAM.olho = lerp3(de.olho, para.olho, s); CAM.olho[1] += arco * Math.sin(PI * s);
    CAM.alvo = lerp3(de.alvo, para.alvo, s);
    CAM.fov = lerp(de.fov, para.fov || de.fov, s);
  });
}
// o véu claro que cobre a tela nas entradas e saídas das salas
function veu(alvo, dur = 450) {
  const el = document.getElementById('veu'), de = parseFloat(el.style.opacity) || 0;
  return anima(dur, u => { el.style.opacity = de + (alvo - de) * suave(u); });
}

// ---------------------------------------------------------------- o pátio: órbita
// No pátio a câmera gira em volta de um ponto (arrastar) e se aproxima ou afasta (rolar).
const ORB0 = { alvo: [1, 1.5, -4], giro: -0.45, inclina: 0.36, dist: 32 };
let ORB = Object.assign({}, ORB0);
function vistaOrbita(o = ORB) {
  const c = Math.cos(o.inclina);
  return { olho: [o.alvo[0] + o.dist * Math.sin(o.giro) * c, o.alvo[1] + o.dist * Math.sin(o.inclina), o.alvo[2] + o.dist * Math.cos(o.giro) * c], alvo: o.alvo.slice(), fov: 60 };
}

// ---------------------------------------------------------------- vistas fixas
const VISTA_PISCINA = { olho: [5, 3.3, 9.6], alvo: [5, 0.25, 5.9], fov: 55 };
// na sala: o olho anda só para a frente e para trás (z) e olha em volta (giro e inclinação)
const SALA_VISTA = { z: -0.7, giro: 0, inclina: 0 };
const SALA_LER = -1.85, SALA_FUNDO = 3.9; // perto da lousa, para ler; no fundo da sala

// fora das animações, a câmera segue o modo atual
function atualizaCamera() {
  if (ANIM.length) return;
  if (ESTADO === 'patio') posicionaCamera(vistaOrbita());
  else if (ESTADO === 'sala') {
    const v = SALA_VISTA, c = Math.cos(v.inclina);
    CAM.olho = [0, 1.62, v.z];
    CAM.alvo = [Math.sin(v.giro) * c * 4, 1.62 + Math.sin(v.inclina) * 4, v.z - Math.cos(v.giro) * c * 4];
    CAM.fov = 60;
  } // na abertura a vista fica parada (e turva), sem gastar quadros
}

// ---------------------------------------------------------------- o passeio de abertura
// Paradas da câmera: do caminho de entrada até a fachada (as janelas acesas), por cima
// do parquinho, ao lado da piscina, até a vista do pátio. A câmera passa por elas numa
// curva suave (Catmull-Rom).
const TOUR = [
  { olho: [-6, 2.2, 48], alvo: [0, 3.2, -15] },
  { olho: [-3.5, 2.0, 30], alvo: [0, 3.6, -15] },
  { olho: [1, 3.4, 8], alvo: [0, 4.6, -15] },
  { olho: [11, 5.5, 3], alvo: [2, 2, -10] },
  { olho: [12, 4.2, 15], alvo: [5, 0.4, 6] },
  vistaOrbita(ORB0),
];
function catmull(P, t) {
  const n = P.length - 1, s = Math.min(floor(t * n), n - 1), u = t * n - s;
  const p0 = P[Math.max(s - 1, 0)], p1 = P[s], p2 = P[s + 1], p3 = P[Math.min(s + 2, n)];
  return [0, 1, 2].map(i => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * u + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u * u + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * u * u * u));
}
async function comecaPasseio() {
  const tk = ++NAV;
  document.body.classList.remove('turvo');
  document.getElementById('abertura').classList.add('saindo');
  ESTADO = 'tour'; atualizaInterface();
  const olhos = TOUR.map(k => k.olho), alvos = TOUR.map(k => k.alvo);
  await anima(15000, u => { const s = suave(u); CAM.olho = catmull(olhos, s); CAM.alvo = catmull(alvos, s); CAM.fov = 60; });
  if (tk !== NAV) return;
  paraMusica(3); // a música some devagar quando o passeio termina
  ORB = Object.assign({}, ORB0); ESTADO = 'patio'; atualizaInterface();
}

// ---------------------------------------------------------------- navegação
// destino: 'patio', 'piscina' ou o número da sala (1, 2, 3)
async function irPara(destino) {
  const tk = ++NAV, vivo = () => tk === NAV;
  encerraAnimacoes(); fechaCard(); mostraDica(null);
  paraMusica(1.5);
  document.getElementById('abertura').classList.add('saindo');
  document.body.classList.remove('turvo');
  if (typeof destino === 'number') {
    if (SALA) { await veu(1, 350); if (!vivo()) return; }
    else { // voa até a janela acesa da sala e atravessa o vidro
      const j = janelaDaSala(destino), cx = (j.x0 + j.x1) / 2, ch = (j.h0 + j.h1) / 2;
      ESTADO = 'voo'; atualizaInterface();
      await voo({ olho: [cx, ch, ESC_Z + 4.5], alvo: [cx, ch, ESC_Z - 6], fov: 60 }, 1700, 1.5);
      if (!vivo()) return;
      await Promise.all([voo({ olho: [cx, ch, ESC_Z + 0.5], alvo: [cx, ch, ESC_Z - 6] }, 650), veu(1, 650)]);
      if (!vivo()) return;
    }
    ESTADO = 'sala'; SALA = destino;
    Object.assign(SALA_VISTA, { z: SALA_FUNDO, giro: 0, inclina: -0.04 });
    atualizaCamera(); atualizaInterface(); redesenhaLousa(destino);
    ESTADO = 'voo';
    await veu(0, 500); if (!vivo()) return;
    await voo({ olho: [0, 1.62, SALA_LER], alvo: [0, 1.62, SALA_LER - 4], fov: 60 }, 2200);
    if (!vivo()) return;
    ESTADO = 'sala'; Object.assign(SALA_VISTA, { z: SALA_LER, giro: 0, inclina: 0 });
    atualizaInterface();
    return;
  }
  if (SALA) { // sai pela janela da sala, de costas para a escola
    await veu(1, 350); if (!vivo()) return;
    const j = janelaDaSala(SALA), cx = (j.x0 + j.x1) / 2, ch = (j.h0 + j.h1) / 2;
    ESTADO = 'voo'; SALA = 0;
    posicionaCamera({ olho: [cx, ch + 0.3, ESC_Z + 2.5], alvo: [cx * 0.5, 1, ESC_Z + 14], fov: 60 });
    atualizaInterface();
    await veu(0, 450); if (!vivo()) return;
  }
  ESTADO = 'voo'; atualizaInterface();
  if (destino === 'piscina') {
    await voo(VISTA_PISCINA, 1900, 1.5); if (!vivo()) return;
    ESTADO = 'piscina';
  } else {
    ORB = Object.assign({}, ORB0);
    await voo(vistaOrbita(), 1900, 2); if (!vivo()) return;
    ESTADO = 'patio';
  }
  atualizaInterface();
}

// a sala só anda para a frente e para trás
function andaNaSala(z) {
  const de = SALA_VISTA.z, g0 = SALA_VISTA.giro, i0 = SALA_VISTA.inclina;
  const tk = ++NAV; encerraAnimacoes();
  return anima(900, u => { const s = suave2(u); SALA_VISTA.z = lerp(de, z, s); SALA_VISTA.giro = lerp(g0, 0, s); SALA_VISTA.inclina = lerp(i0, z > 0 ? -0.04 : 0, s); atualizaCameraSala(); })
    .then(() => { if (tk === NAV) atualizaInterface(); });
}
function atualizaCameraSala() { const e = ESTADO; ESTADO = 'sala'; const a = ANIM; ANIM = []; atualizaCamera(); ANIM = a; ESTADO = e; }

// ================================================================ 3. MOUSE E TECLADO

let ARRASTO = null; // { x0, y0, x, y, moveu, modo }

function naCena(e) { return !e || !e.target || e.target.tagName === 'CANVAS'; }

function mousePressed(e) {
  if (!pronto || !naCena(e)) return;
  pedeQuadros();
  ARRASTO = { x0: mouseX, y0: mouseY, x: mouseX, y: mouseY, moveu: false, modo: null };
  if (ESTADO === 'piscina' && pontoNaPiscina(mouseX, mouseY)) ARRASTO.modo = 'mexer';
}

function mouseDragged(e) {
  if (!ARRASTO) return;
  pedeQuadros();
  const dx = mouseX - ARRASTO.x, dy = mouseY - ARRASTO.y;
  ARRASTO.x = mouseX; ARRASTO.y = mouseY;
  if (!ARRASTO.moveu && dist(mouseX, mouseY, ARRASTO.x0, ARRASTO.y0) > 6) {
    ARRASTO.moveu = true;
    mostraDica(null);
    if (ARRASTO.modo === 'mexer') comecaMexer();
  }
  if (!ARRASTO.moveu) return;
  if (ESTADO === 'patio') {
    ORB.giro -= dx * 0.006;
    ORB.inclina = constrain(ORB.inclina + dy * 0.004, 0.08, 1.25);
  } else if (ESTADO === 'sala' && !ANIM.length) { // olha em volta: arrastar puxa a vista
    SALA_VISTA.giro = constrain(SALA_VISTA.giro - dx * 0.003, -1.1, 1.1);
    SALA_VISTA.inclina = constrain(SALA_VISTA.inclina + dy * 0.003, -0.55, 0.5);
  }
  return false;
}

function mouseReleased(e) {
  if (!ARRASTO) return;
  const a = ARRASTO; ARRASTO = null;
  pedeQuadros();
  if (a.modo === 'mexer' && a.moveu) paraMexer();
  if (!a.moveu && naCena(e)) clique(mouseX, mouseY);
}

function mouseMoved(e) {
  if (!pronto || ARRASTO) return;
  if (!naCena(e)) { mostraDica(null); return; }
  const h = coisaSobOMouse(mouseX, mouseY);
  cursor(h ? (h.tipo === 'piscina-area' ? 'grab' : HAND) : ARROW);
  mostraDica(h && h.dica ? h.dica : null, mouseX, mouseY);
  if (ESTADO === 'sala') destacaNaLousa(h && h.tipo === 'marca' ? h.marca : null);
}

function mouseWheel(e) {
  if (!pronto || !naCena(e)) return;
  const d = e.deltaY || e.delta || 0;
  pedeQuadros(150);
  if (ESTADO === 'patio') ORB.dist = constrain(ORB.dist * (1 + d * 0.001), 10, 55);
  else if (ESTADO === 'sala' && !ANIM.length) SALA_VISTA.z = constrain(SALA_VISTA.z + d * 0.004, -2.2, SALA_FUNDO);
  return false;
}

function keyPressed() {
  if (key === 'Escape') { if (!fechaQuestao()) fechaCard(); }
}

// o que está sob o mouse em cada modo: devolve { tipo, dica, ... } ou null
function coisaSobOMouse(mx, my) {
  if (ESTADO === 'patio') {
    const r = raioDoMouse(mx, my);
    const s = salaNaJanela(r);
    if (s) return { tipo: 'sala', sala: s, dica: `<strong>Sala ${s}: ${SALAS[s].nome}</strong><br>Clique para entrar` };
    if (raioNaPiscina(r)) return { tipo: 'piscina', dica: '<strong>Piscina de questões</strong><br>Clique para brincar com as bolinhas' };
    return null;
  }
  if (ESTADO === 'piscina') {
    const b = bolaSobOMouse(mx, my);
    if (b) return { tipo: 'bola', bola: b, dica: dicaDaBola(b) };
    if (pontoNaPiscina(mx, my)) return { tipo: 'piscina-area' };
    return null;
  }
  if (ESTADO === 'sala') {
    const p = pontoNaLousa(mx, my);
    if (!p) return null;
    const b = BOTOES[SALA].find(b => p[0] >= b.x0 && p[0] <= b.x1 && p[1] >= b.y0 && p[1] <= b.y1);
    if (b) return { tipo: 'botao', botao: b, dica: `<strong>${b.nome}</strong><br>Clique para ${b.ligado ? 'esconder' : 'mostrar'}` };
    const m = marcaEm(p);
    if (m) return { tipo: 'marca', marca: m, dica: dicaDaMarca(m) };
  }
  return null;
}

function clique(mx, my) {
  const h = coisaSobOMouse(mx, my);
  if (ESTADO === 'patio' && h) irPara(h.tipo === 'sala' ? h.sala : 'piscina');
  else if (ESTADO === 'piscina' && h && h.tipo === 'bola') pegaBola(h.bola);
  else if (ESTADO === 'sala' && h && h.tipo === 'botao') {
    alternaFiltro(h.botao.tipo, h.botao.valor);
    const h2 = coisaSobOMouse(mx, my); mostraDica(h2 && h2.dica, mx, my); // a dica passa a dizer o contrário
  }
  else if (ESTADO === 'sala' && h && h.marca && h.marca.it && (h.marca.it.cat === 'E' || h.marca.it.cat === 'K')) mostraCard(h.marca.it, null);
}

// ================================================================ 4. O CENÁRIO DE FORA
// A escola, o parquinho, as árvores e a cidade ao fundo.
// Medidas em metros. M converte metros para as unidades da cena (as mesmas da piscina:
// uma bolinha tem raio 10, a piscina tem uns 3 m de diâmetro).
// Convenção: x para a direita, h (altura) para cima, z para a frente (na direção de quem
// chega pelo caminho). No p5 o y cresce para baixo, por isso as funções usam -h.

const M = 140;

// onde fica cada coisa no pátio (em metros)
const LUGAR = {
  piscina: [5, 6],
  escola: [0, -19],      // centro do prédio
  torre: [10, -5],       // escorregadores
  balanco1: [-11, -2],
  balanco2: [3.5, -9.5],
  gangorra: [-6, 6.5],
  caixaAreia: [-4.5, -5],
  casinha: [-13, 8],
};

const COR = {
  grama: '#8DC63F', gramaEscura: '#78B53A', caminho: '#EAD29E', emborrachado: '#F4A259',
  creme: '#F3E9CF', laranja: '#F08A3C', verde: '#A6C83C', vidro: '#3FA6B3', amarelo: '#F6C343', amareloEscuro: '#E9A92B',
  tronco: '#6B4A2E', copa: ['#7DAA3A', '#5E9A35', '#9CC04A'],
  cidade: '#A9E6DD', morro: ['#9CD69A', '#86C98A'], ceu: '#C4F0EC',
};

const TEX = {}; // texturas desenhadas no começo (fachada, mural e laterais)

// Uma textura feita com createGraphics seria reenviada à placa de vídeo a cada quadro.
// Copiada para uma imagem fixa (get), ela vai uma vez só; o desenho original é descartado.
function paraImagem(g) { const img = g.get(); g.remove(); return img; }

// ---------------------------------------------------------------- formas básicas
// caixa com a base na altura h
function caixa(x, h, z, w, alt, d, cor) {
  push(); translate(x * M, -(h + alt / 2) * M, z * M); fill(cor); box(w * M, alt * M, d * M); pop();
}
// cilindro em pé, com a base na altura h
function tubo(x, h, z, r, alt, cor, det = 24) {
  push(); translate(x * M, -(h + alt / 2) * M, z * M); fill(cor); cylinder(r * M, alt * M, det, 1); pop();
}
function bola(x, h, z, r, cor, det = 12) {
  push(); translate(x * M, -h * M, z * M); fill(cor); sphere(r * M, det, det); pop();
}
// barra (cilindro fino) de um ponto a outro: a = [x, h, z], b = [x, h, z]
function barra(a, b, r, cor) {
  const ax = a[0] * M, ay = -a[1] * M, az = a[2] * M, bx = b[0] * M, by = -b[1] * M, bz = b[2] * M;
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = sqrt(dx * dx + dy * dy + dz * dz);
  push();
  translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  rotateY(atan2(dx, dz));                     // vira para o lado certo
  rotateX(acos(constrain(dy / L, -1, 1)));    // e inclina (o cilindro do p5 é vertical)
  fill(cor); cylinder(r * M, L, 8, 1);
  pop();
}
// telhado de duas águas: duas placas inclinadas com a cumeeira ao longo de z
function telhado(x, h, z, larg, comp, alt, cor) {
  const meia = larg / 2, inc = atan2(alt, meia), placa = sqrt(meia * meia + alt * alt) + 0.08;
  for (const s of [-1, 1]) {
    push();
    translate((x + s * meia / 2) * M, -(h + alt / 2) * M, z * M);
    rotateZ(s * inc);
    fill(cor); box(placa * M, 0.08 * M, comp * M);
    pop();
  }
}

// ---------------------------------------------------------------- texturas
function preparaTexturas() {
  // fachada (18 m × 7,6 m): moldura creme, dois andares de vidro, faixas laranja e verde e o letreiro
  let g = createGraphics(1080, 456); g.pixelDensity(1);
  g.background(COR.creme);
  const janelas = (y0, y1, porta) => {
    g.noStroke(); g.fill(COR.vidro); g.rect(48, y0, 984, y1 - y0);
    g.fill(255, 255, 255, 70); // reflexos
    for (let x = 60; x < 1020; x += 140) g.quad(x, y1, x + 40, y1, x + 120, y0, x + 80, y0);
    g.stroke(255); g.strokeWeight(7);
    for (let x = 48 + 984 / 6; x < 1030; x += 984 / 6) g.line(x, y0, x, y1);
    g.strokeWeight(5); g.line(48, y0 + (y1 - y0) * 0.3, 1032, y0 + (y1 - y0) * 0.3);
    g.noFill(); g.strokeWeight(10); g.stroke(COR.creme); g.rect(48, y0, 984, y1 - y0);
    if (porta) { g.noStroke(); g.fill('#2E9AA6'); g.rect(470, y0 + 20, 140, y1 - y0 - 20); g.stroke(255); g.strokeWeight(6); g.line(540, y0 + 20, 540, y1); g.noStroke(); g.fill(255); g.rect(520, y0 + 110, 6, 30); g.rect(554, y0 + 110, 6, 30); }
  };
  janelas(40, 196, false);
  g.noStroke(); g.fill(COR.laranja); g.rect(0, 206, 1080, 56); g.fill(COR.verde); g.rect(0, 262, 1080, 22);
  g.fill(255); g.textFont('sans-serif'); g.textStyle(BOLD); g.textAlign(CENTER, CENTER); g.textSize(38); g.text('E S C O L A', 540, 235);
  janelas(296, 456, true);
  TEX.fachada = paraImagem(g);

  // mural da lateral esquerda (9 m × 7,6 m): parede roxa com arco-íris e flores grandes
  g = createGraphics(540, 456); g.pixelDensity(1);
  g.background('#7A4A92');
  g.noFill(); g.strokeWeight(22);
  ['#E8433A', '#F39A2B', '#F6D03C', '#7CC24A', '#3FA9E0', '#5D5BC6'].forEach((c, i) => { g.stroke(c); g.arc(380, 300, 520 - i * 44, 520 - i * 44, PI, TWO_PI); });
  g.noStroke();
  const flor = (x, y, r, petala, miolo) => { g.fill(petala); for (let i = 0; i < 6; i++) { const a = i * TWO_PI / 6; g.circle(x + cos(a) * r * 0.62, y + sin(a) * r * 0.62, r * 0.9); } g.fill(miolo); g.circle(x, y, r * 0.7); };
  flor(120, 360, 110, '#3FA9E0', '#F6D03C'); flor(300, 400, 70, '#F08A3C', '#E8433A'); flor(440, 330, 55, '#E8433A', '#F6D03C'); flor(90, 150, 50, '#F6D03C', '#F08A3C');
  g.fill('#7CC24A'); g.ellipse(210, 440, 120, 40); g.ellipse(380, 450, 100, 30);
  TEX.mural = paraImagem(g);

  // laterais e fundos: parede laranja com janelas
  g = createGraphics(540, 456); g.pixelDensity(1);
  g.background(COR.laranja);
  g.noStroke(); g.fill(COR.creme); g.rect(0, 206, 540, 56);
  for (const y of [60, 310]) for (const x of [70, 300]) { g.fill(COR.creme); g.rect(x - 10, y - 10, 190, 120); g.fill(COR.vidro); g.rect(x, y, 170, 100); g.stroke(255); g.strokeWeight(5); g.line(x + 85, y, x + 85, y + 100); g.noStroke(); }
  TEX.lateral = paraImagem(g);
}

// placa com textura colada numa face do prédio
function paredeComTextura(x, h, z, w, alt, giroY, tex) {
  push(); translate(x * M, -(h + alt / 2) * M, z * M); rotateY(giroY); texture(tex); plane(w * M, alt * M); pop();
}

// ---------------------------------------------------------------- o cenário inteiro
// tudo o que não se mexe nem tem textura: vai para a geometria única do cenário
function estruturaExterior() {
  desenhaCenario();
  push(); translate(LUGAR.piscina[0] * M, -0.04 * M, LUGAR.piscina[1] * M); desenhaPiscina(); pop();
}

function desenhaCenario() {
  chao();
  fundo();
  escola();
  for (const a of ARVORES) arvore(...a);
  balanco(...LUGAR.balanco1, 0.25, '#F39A2B', '#D8432B');
  balanco(...LUGAR.balanco2, -0.2, '#F6C343', '#E8433A');
  gangorra(...LUGAR.gangorra, 0.5);
  torreEscorregador(...LUGAR.torre, -0.35);
  caixaDeAreia(...LUGAR.caixaAreia);
  casinha(...LUGAR.casinha, 0.6);
}

function chao() {
  tubo(0, -0.3, 0, 130, 0.3, COR.grama, 64);
  // canteiros de grama mais escura
  for (const [x, z, r] of [[-12, -8, 6], [14, 2, 5], [-8, 14, 4], [16, -16, 6]]) tubo(x, -0.29, z, r, 0.3, COR.gramaEscura, 32);
  // caminho de terra batida: da frente até a porta da escola, com um ramo até os escorregadores
  const trecho = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = ceil(dist(x0, z0, x1, z1) / 0.8); for (let k = 0; k <= n; k++) tubo(lerp(x0, x1, k / n), 0, lerp(z0, z1, k / n), r, 0.02, COR.caminho, 20); } };
  trecho([[-6, 40], [-3, 26], [0, 14], [0, -14]], 1.8);
  trecho([[0, 4], [5, 0], [9, -3]], 1.4);
  trecho([[0, 8], [-5, 3], [-10, 0]], 1.3);
  // piso emborrachado debaixo dos brinquedos
  tubo(LUGAR.piscina[0], 0, LUGAR.piscina[1], 2.6, 0.04, COR.emborrachado, 40);
  tubo(LUGAR.torre[0], 0, LUGAR.torre[1], 3.6, 0.04, COR.emborrachado, 40);
}

function fundo() {
  // morros
  for (const [x, z, r, c] of [[-70, -85, 34, 0], [-25, -95, 30, 1], [20, -90, 36, 0], [70, -85, 30, 1], [-100, -40, 30, 1], [100, -40, 32, 0]]) {
    push(); translate(x * M, 0, z * M); scale(1, 0.38, 1); fill(COR.morro[c]); sphere(r * M, 18, 10); pop();
  }
  // cidade ao fundo: prédios claros, quase da cor do céu
  randomSeed(3);
  for (let x = -110; x < 110; x += random(6, 11)) caixa(x, 0, -105 - random(10), random(6, 10), random(14, 40), 8, COR.cidade);
}

function escola() {
  const [x, z] = LUGAR.escola, w = 18, d = 9, alt = 7.6, f = z + d / 2, folga = 0.03;
  caixa(x, 0, z, w, alt, d, COR.creme); // as paredes pintadas vêm por cima, em texturasEscola
  // laje e platibanda amarelas (como na segunda imagem)
  caixa(x, alt, z, w - 0.4, 0.1, d - 0.4, COR.amareloEscuro);
  caixa(x, alt, f - 0.2, w, 0.6, 0.4, COR.amarelo); caixa(x, alt, z - d / 2 + 0.2, w, 0.6, 0.4, COR.amarelo);
  caixa(x - w / 2 + 0.2, alt, z, 0.4, 0.6, d, COR.amarelo); caixa(x + w / 2 - 0.2, alt, z, 0.4, 0.6, d, COR.amarelo);
  // aparelhos de ar-condicionado no telhado
  for (const [ax, az] of [[x + 3, z - 1], [x + 5, z + 1.2]]) {
    caixa(ax, alt + 0.1, az, 1.1, 0.8, 0.7, '#F2F2EE');
    push(); translate(ax * M, -(alt + 0.5) * M, (az + 0.36) * M); rotateX(HALF_PI); fill('#B9B4A8'); cylinder(0.28 * M, 0.02 * M, 20, 1); pop();
  }
  // degrau e mastro com bandeira
  caixa(x, 0, f + 0.6, 4, 0.15, 1.2, '#D9CBA8');
  tubo(x - 7, 0, f + 3, 0.05, 8, '#D8D8D8', 8);
  caixa(x - 6.4, 7, f + 3, 1.2, 0.8, 0.03, '#3FA9E0');
}

// as paredes pintadas da escola (texturas: ficam fora da geometria única)
function texturasEscola() {
  const [x, z] = LUGAR.escola, w = 18, d = 9, alt = 7.6, f = z + d / 2, folga = 0.03;
  paredeComTextura(x, 0, f + folga, w, alt, 0, TEX.fachada);                          // frente
  paredeComTextura(x - w / 2 - folga, 0, z, d, alt, -HALF_PI, TEX.mural);           // lado esquerdo
  paredeComTextura(x + w / 2 + folga, 0, z, d, alt, HALF_PI, TEX.lateral);          // lado direito
  paredeComTextura(x, 0, z - d / 2 - folga, w, alt, PI, TEX.lateral);               // fundos
}

// árvores: [x, z, altura do tronco, tamanho da copa, semente]
const ARVORES = [[-17, -12, 3, 2.4, 1], [16, -13, 3.2, 2.6, 2], [-21, 9, 2.8, 2.2, 3], [20, 8, 3, 2.5, 4], [-9, -27, 3.5, 3, 5], [8, -28, 3.5, 3, 6],
  [24, -24, 3, 2.6, 7], [-25, -22, 3, 2.6, 8], [13, 19, 2.6, 2, 9], [-16, 24, 4, 3.4, 10], [27, 20, 3, 2.6, 11], [-28, 30, 3.2, 2.8, 12]];
function arvore(x, z, alt, copa, semente) {
  randomSeed(semente * 97);
  tubo(x, 0, z, 0.22 + copa * 0.05, alt + copa * 0.4, COR.tronco, 10);
  for (let i = 0; i < 6; i++) {
    const a = random(TWO_PI), r = random(0.3, 0.8) * copa;
    bola(x + cos(a) * r, alt + copa * 0.55 + random(-0.4, 0.6) * copa, z + sin(a) * r, copa * random(0.55, 0.8), COR.copa[i % 3], 10);
  }
}

// ---------------------------------------------------------------- brinquedos
function balanco(x, z, giro, cor, corAssento) {
  push(); translate(x * M, 0, z * M); rotateY(giro);
  const H = 2.4, L = 1.4;
  for (const s of [-1, 1]) { barra([s * L, 0, -0.8], [s * L, H, 0], 0.05, cor); barra([s * L, 0, 0.8], [s * L, H, 0], 0.05, cor); }
  barra([-L - 0.1, H, 0], [L + 0.1, H, 0], 0.05, cor);
  for (const sx of [-0.55, 0.55]) {
    barra([sx - 0.2, H, 0], [sx - 0.2, 0.5, 0], 0.012, '#555');
    barra([sx + 0.2, H, 0], [sx + 0.2, 0.5, 0], 0.012, '#555');
    caixa(sx, 0.45, 0, 0.5, 0.06, 0.24, corAssento);
  }
  pop();
}

function gangorra(x, z, giro) {
  push(); translate(x * M, 0, z * M); rotateY(giro);
  caixa(0, 0, 0, 0.35, 0.5, 0.45, '#C8323C');
  push(); translate(0, -0.55 * M, 0); rotateZ(0.16); fill('#F08A3C'); box(3.2 * M, 0.07 * M, 0.3 * M);
  for (const s of [-1, 1]) { caixa(s * 1.35, 0.03, 0, 0.3, 0.08, 0.32, '#C8323C'); barra([s * 1.1, 0, -0.12], [s * 1.1, 0.35, -0.12], 0.02, '#C8323C'); barra([s * 1.1, 0, 0.12], [s * 1.1, 0.35, 0.12], 0.02, '#C8323C'); barra([s * 1.1, 0.35, -0.12], [s * 1.1, 0.35, 0.12], 0.02, '#C8323C'); }
  pop();
  pop();
}

function torreEscorregador(x, z, giro) {
  push(); translate(x * M, 0, z * M); rotateY(giro);
  const P = 1.6, hp = 1.5, H = 2.8; // plataforma (largura e altura) e altura dos postes
  for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tubo(px * P / 2, 0, pz * P / 2, 0.06, H, '#2F8FB0', 10);
  caixa(0, hp, 0, P, 0.1, P, '#F6C343');
  caixa(-P / 2, hp + 0.1, 0, 0.05, 0.6, P, '#4FB3D9'); // paredinha (atrás fica a saída do escorregador em espiral)
  telhado(0, H + 0.05, 0, P + 0.4, P + 0.3, 0.8, '#D9342B');
  // escada
  barra([-0.35, 0, P / 2 + 0.9], [-0.35, hp, P / 2], 0.04, '#F39A2B'); barra([0.35, 0, P / 2 + 0.9], [0.35, hp, P / 2], 0.04, '#F39A2B');
  for (let k = 1; k < 5; k++) { const t = k / 5; barra([-0.35, hp * t, P / 2 + 0.9 * (1 - t)], [0.35, hp * t, P / 2 + 0.9 * (1 - t)], 0.025, '#F39A2B'); }
  // escorregador reto, verde
  push(); translate((P / 2 + 1.1) * M, -(hp / 2 + 0.05) * M, 0); rotateZ(atan2(hp, 2.2)); fill('#5DBB63'); box(2.5 * M, 0.06 * M, 0.6 * M);
  for (const s of [-1, 1]) { translate(0, -0.08 * M, s * 0.3 * M); box(2.5 * M, 0.16 * M, 0.04 * M); translate(0, 0.08 * M, -s * 0.3 * M); }
  pop();
  // escorregador em espiral, vermelho: pedaços em hélice descendo da plataforma
  const cx = 0, cz = -P / 2 - 1.1, N = 30;
  for (let i = 0; i < N; i++) {
    const a = HALF_PI + i * 0.2, h = hp - 0.05 - i * (hp - 0.15) / N;
    push(); translate((cx + cos(a) * 0.75) * M, -h * M, (cz + sin(a) * 0.75) * M); rotateY(-a); // x local aponta para fora da espiral
    fill('#E8433A'); box(0.55 * M, 0.05 * M, 0.3 * M); translate(0.27 * M, -0.1 * M, 0); box(0.04 * M, 0.2 * M, 0.3 * M); // a calha e a borda de fora
    pop();
  }
  tubo(cx, 0, cz, 0.07, hp, '#2F8FB0', 10);
  pop();
}

function caixaDeAreia(x, z) {
  const L = 2.6;
  caixa(x, 0, z, L - 0.2, 0.18, L - 0.2, '#EBC98A');
  for (const s of [-1, 1]) { caixa(x, 0, z + s * L / 2, L, 0.3, 0.2, '#A86A3C'); caixa(x + s * L / 2, 0, z, 0.2, 0.3, L, '#A86A3C'); }
  tubo(x + 0.5, 0.18, z - 0.4, 0.14, 0.25, '#E8433A', 14);      // baldinho
  tubo(x - 0.6, 0.18, z + 0.5, 0.12, 0.2, '#3FA9E0', 14);
  barra([x - 0.2, 0.2, z + 0.1], [x + 0.25, 0.5, z + 0.4], 0.03, '#F6C343'); // pazinha
  bola(x - 0.2, 0.32, z - 0.5, 0.18, '#EBC98A', 10);             // montinho de areia
}

function casinha(x, z, giro) {
  push(); translate(x * M, 0, z * M); rotateY(giro);
  caixa(0, 0, 0, 1.8, 1.4, 1.5, '#EF6A7A');
  caixa(0, 0, 0.76, 0.6, 1.0, 0.02, '#8A2E3A');             // porta
  caixa(-0.65, 0.6, 0.76, 0.3, 0.3, 0.02, COR.vidro);       // janelinha
  telhado(0, 1.4, 0, 2.1, 1.8, 0.7, '#F6C343');
  pop();
}

// ---------------------------------------------------------------- as janelas das salas
// A fachada tem 18 m de largura e dois andares de vidro, cada um com 6 painéis. Cada sala
// ocupa 2 painéis. As salas com visualização ficam com a luz acesa:
//  sala 1 no térreo, à esquerda; salas 2 e 3 no primeiro andar, no meio e à direita.
const ESC_Z = LUGAR.escola[1] + 4.5; // a frente da escola (z, em metros)
const PAINEL = 984 / 6 / 60;         // largura de um painel de vidro (m)

// o retângulo de vidro da sala n na fachada: x0, x1, h0, h1 (metros)
function janelaDaSala(n) {
  const s = SALAS[n], x0 = LUGAR.escola[0] - 8.2 + s.coluna * 2 * PAINEL;
  return s.andar === 0 ? { x0, x1: x0 + 2 * PAINEL, h0: 0.05, h1: 2.62 } : { x0, x1: x0 + 2 * PAINEL, h0: 4.38, h1: 6.9 };
}

function desenhaJanelasAcesas() {
  for (let n = 1; n <= 3; n++) {
    const j = janelaDaSala(n);
    push();
    translate((j.x0 + j.x1) / 2 * M, -(j.h0 + j.h1) / 2 * M, (ESC_Z + 0.06) * M);
    texture(TEX.acesa[n]);
    plane((j.x1 - j.x0) * M, (j.h1 - j.h0) * M);
    pop();
  }
}

// o vidro de uma sala acesa visto de fora: luz amarela, lâmpadas no teto, carteiras e a lousa
function texturaJanelaAcesa(n) {
  const g = createGraphics(328, 156);
  g.pixelDensity(1);
  const ctx = g.drawingContext, grad = ctx.createLinearGradient(0, 0, 0, 156);
  grad.addColorStop(0, '#FFF6CF'); grad.addColorStop(0.55, '#FFD877'); grad.addColorStop(1, '#F3B24A');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 328, 156);
  g.noStroke();
  g.fill(255, 255, 240); g.rect(40, 10, 90, 7, 3); g.rect(198, 10, 90, 7, 3);       // lâmpadas
  g.fill(46, 75, 63); g.rect(110, 34, 108, 46, 2);                                // a lousa, lá no fundo
  g.fill(GIZ); for (let i = 0; i < 9; i++) g.circle(122 + i * 10, 50 + (i % 3) * 7, 4);
  g.fill(214, 140, 60, 170);                                                       // carteiras
  for (let i = 0; i < 4; i++) { g.rect(18 + i * 82, 112, 54, 9, 2); g.rect(30 + i * 82, 121, 5, 24); g.rect(56 + i * 82, 121, 5, 24); }
  g.fill(255, 255, 255, 60); g.quad(20, 156, 60, 156, 150, 0, 110, 0); g.quad(200, 156, 220, 156, 300, 0, 280, 0); // reflexos
  g.stroke(255); g.strokeWeight(6); g.line(164, 0, 164, 156); g.strokeWeight(4); g.line(0, 47, 328, 47);
  g.noFill(); g.strokeWeight(8); g.stroke(COR.creme); g.rect(0, 0, 328, 156);
  g.noStroke(); g.fill(40, 80, 70); g.rect(12, 128, 74, 22, 11);                    // a plaquinha com o número
  g.fill(255); g.textFont('Fredoka'); g.textStyle(BOLD); g.textSize(15); g.textAlign(CENTER, CENTER); g.text('SALA ' + n, 49, 139);
  return paraImagem(g);
}

// em que sala acesa o raio bate (pela janela), ou 0
function salaNaJanela(r) {
  if (r.d[2] >= 0 || r.o[2] <= ESC_Z) return 0;
  const t = (ESC_Z - r.o[2]) / r.d[2], x = r.o[0] + r.d[0] * t, h = r.o[1] + r.d[1] * t;
  for (let n = 1; n <= 3; n++) { const j = janelaDaSala(n); if (x >= j.x0 && x <= j.x1 && h >= j.h0 && h <= j.h1) return n; }
  return 0;
}
// se o raio passa pela piscina (uma esfera em volta dela)
function raioNaPiscina(r) {
  const c = [LUGAR.piscina[0], 0.4, LUGAR.piscina[1]], oc = sub3(r.o, c), b = ponto3(oc, r.d), q = ponto3(oc, oc) - 1.6 * 1.6;
  return b * b - q > 0 && -b > 0;
}

// ================================================================ 5. AS SALAS DE AULA
// As três salas são o mesmo cenário (9 m × 9 m, 3,4 m de pé-direito), cada uma com a sua
// lousa. A sala é desenhada sozinha, em volta da origem: x para a direita, z para o fundo
// da sala (a lousa fica na parede da frente, em z = -4,5), altura para cima.

const SALAS = [
  null,
  { nome: 'Questões com gráficos', andar: 0, coluna: 0, parede: '#F3E6C8', barrado: '#8CC7B3',
    texto: 'Cada bolinha é uma questão das 17 provas. As laranjas trazem algum gráfico.' },
  { nome: 'Onde há gráficos', andar: 1, coluna: 1, parede: '#EFE3D0', barrado: '#E9A86B',
    texto: 'O percentual de acerto das questões com e sem gráficos, nas nove licenciaturas que têm algum gráfico.' },
  { nome: 'Gráficos essenciais', andar: 1, coluna: 2, parede: '#E8EEF0', barrado: '#9CB7E0',
    texto: 'Acerto nas questões em que o gráfico é necessário para responder (essenciais e de construção), comparado com as questões sem gráficos.' },
];
const LOUSA = { cx: 0, h: 1.72, z: -4.45, w: 4.4, alt: 1.8, px: 2200, py: 900 }; // a lousa: centro, tamanho (m) e textura (px)
const CARTEIRAS = [];
for (const z of [-0.2, 1.2, 2.6]) for (const x of [-3, -1, 1, 3]) CARTEIRAS.push([x, z]);

function preparaSalas() {
  TEX.acesa = [null, texturaJanelaAcesa(1), texturaJanelaAcesa(2), texturaJanelaAcesa(3)];
  // o piso de tacos
  let g = createGraphics(256, 256); g.pixelDensity(1);
  g.background('#C8955E'); g.noStroke();
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 64) {
    const k = ((x / 64 + y / 32) % 3);
    g.fill(k === 0 ? '#BF8A53' : k === 1 ? '#D09F69' : '#C48F59'); g.rect(x + ((y / 32) % 2) * 32, y, 62, 30);
  }
  TEX.piso = paraImagem(g);
  // a paisagem que se vê pelas janelas: céu, morros, árvores e o escorregador
  g = createGraphics(512, 256); g.pixelDensity(1);
  const ctx = g.drawingContext, grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#9FE3DC'); grad.addColorStop(1, '#E2F7F1'); ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 256);
  g.noStroke(); g.fill(169, 230, 221); for (let x = 0; x < 512; x += 46) g.rect(x, 90 - (x * 37 % 60), 34, 200);
  g.fill('#86C98A'); g.ellipse(120, 250, 420, 170); g.fill('#9CD69A'); g.ellipse(400, 260, 460, 160);
  g.fill('#8DC63F'); g.rect(0, 210, 512, 60);
  for (const [x, s] of [[60, 1], [250, 1.3], [430, 0.9]]) { g.fill('#6B4A2E'); g.rect(x - 5 * s, 150, 10 * s, 70); g.fill('#5E9A35'); g.circle(x, 140, 80 * s); g.fill('#7DAA3A'); g.circle(x + 20 * s, 125, 60 * s); }
  g.fill('#D9342B'); g.triangle(330, 110, 360, 80, 390, 110); g.fill('#2F8FB0'); g.rect(338, 110, 6, 100); g.rect(376, 110, 6, 100); g.fill('#5DBB63'); g.quad(382, 150, 392, 150, 460, 210, 445, 212);
  TEX.paisagem = paraImagem(g);
}

function desenhaSala(n) {
  background(40, 52, 60);
  ambientLight(150, 146, 138);
  directionalLight(85, 82, 72, 0.7, 0.55, 0.2);  // a luz que entra pelas janelas (parede esquerda)
  pointLight(120, 112, 95, 0, -3.0 * M, -1.5 * M); // as lâmpadas do teto
  specularMaterial(0);
  const L = 4.5;
  // piso de tacos
  push(); rotateX(HALF_PI); texture(TEX.piso); plane(2 * L * M, 2 * L * M); pop();
  // paredes, móveis e objetos: uma geometria só, montada na primeira visita
  if (!GEO.sala[n]) GEO.sala[n] = buildGeometry(() => estruturaSala(n));
  fill(255); model(GEO.sala[n]);
  // as partes que brilham, sem sombra: a lousa, a paisagem nas janelas e as lâmpadas
  noLights();
  const B = LOUSA, H = 3.4, jan = [-2.7, 0, 2.7], lj = 2.0, hj0 = 1.0, hj1 = 2.6;
  push(); translate(B.cx * M, -B.h * M, B.z * M); texture(TEX.lousa[n]); plane(B.w * M, B.alt * M); pop();
  for (const z of jan) { push(); translate((-L - 0.05) * M, -(hj0 + hj1) / 2 * M, z * M); rotateY(HALF_PI); texture(TEX.paisagem); plane(lj * M, (hj1 - hj0) * M); pop(); }
  for (const [x, z] of [[-2, -2.2], [2, -2.2], [-2, 1.6], [2, 1.6]]) caixa(x, H - 0.06, z, 1.3, 0.05, 0.22, '#FFFBE8');
  // letreiro da sala, em cima da porta
  push(); translate((L - 0.04) * M, -2.4 * M, 3.0 * M); rotateY(-HALF_PI); texture(TEX.placaSala[n]); plane(0.9 * M, 0.25 * M); pop();
  // o anel de giz em volta da questão sob o mouse (desenhado por cima da lousa)
  const m = LS.destaque;
  if (m && MARCAS[n].includes(m)) {
    const [x, h] = lousaParaMundo(m.x, m.y);
    push(); translate(x * M, -h * M, (B.z + 0.012) * M); fill(255); torus((m.r + 9) / B.px * B.w * M, 0.008 * M, 28, 4); pop();
  }
}

// paredes, janelas, porta, lousa (moldura), móveis: tudo o que não muda na sala
function estruturaSala(n) {
  const S = SALAS[n], L = 4.5, H = 3.4;
  // teto
  caixa(0, H, 0, 2 * L, 0.1, 2 * L, '#F7F4EC');
  // paredes: a da frente (com a lousa), a do fundo e a da direita (com a porta)
  caixa(0, 0, -L - 0.1, 2 * L, H, 0.2, S.parede);
  caixa(0, 0, L + 0.1, 2 * L, H, 0.2, S.parede);
  caixa(L + 0.1, 0, 0, 0.2, H, 2 * L, S.parede);
  // barrado pintado embaixo
  caixa(0, 0, -L + 0.005, 2 * L, 1.0, 0.02, S.barrado);
  caixa(0, 0, L - 0.005, 2 * L, 1.0, 0.02, S.barrado);
  caixa(L - 0.005, 0, 0, 0.02, 1.0, 2 * L, S.barrado);
  // parede esquerda, com três janelas
  const jan = [-2.7, 0, 2.7], lj = 2.0, hj0 = 1.0, hj1 = 2.6;
  caixa(-L - 0.1, 0, 0, 0.2, hj0, 2 * L, S.parede);
  caixa(-L + 0.005, 0, 0, 0.02, 1.0, 2 * L, S.barrado);
  caixa(-L - 0.1, hj1, 0, 0.2, H - hj1, 2 * L, S.parede);
  const bordas = [-L, ...jan.flatMap(z => [z - lj / 2, z + lj / 2]), L];
  for (let i = 0; i < bordas.length; i += 2) { const a = bordas[i], b = bordas[i + 1]; if (b - a > 0.01) caixa(-L - 0.1, hj0, (a + b) / 2, 0.2, hj1 - hj0, b - a, S.parede); }
  for (const z of jan) { // caixilhos brancos
    caixa(-L + 0.02, hj0 - 0.05, z, 0.12, 0.05, lj, '#FFFFFF'); caixa(-L + 0.02, hj1, z, 0.12, 0.05, lj, '#FFFFFF');
    caixa(-L + 0.02, hj0, z, 0.06, hj1 - hj0, 0.05, '#FFFFFF');
  }
  // porta, na parede da direita, perto do fundo
  caixa(L - 0.02, 0, 3.0, 0.06, 2.1, 1.0, '#9C6B3E');
  push(); translate((L - 0.07) * M, -1.0 * M, 2.65 * M); fill('#E0C070'); sphere(0.04 * M, 8, 6); pop();
  // rodapé
  caixa(0, 0, -L + 0.03, 2 * L, 0.1, 0.04, '#7A5634'); caixa(0, 0, L - 0.03, 2 * L, 0.1, 0.04, '#7A5634');
  // moldura da lousa e o apoio do giz
  const B = LOUSA, xL = B.cx - B.w / 2, xR = B.cx + B.w / 2, hB = B.h - B.alt / 2, hT = B.h + B.alt / 2, zf = -L + 0.05;
  caixa(B.cx, hB - 0.08, zf, B.w + 0.24, 0.08, 0.1, '#8A5A34');
  caixa(B.cx, hT, zf, B.w + 0.24, 0.08, 0.1, '#8A5A34');
  caixa(xL - 0.06, hB - 0.08, zf, 0.12, B.alt + 0.16, 0.1, '#8A5A34');
  caixa(xR + 0.06, hB - 0.08, zf, 0.12, B.alt + 0.16, 0.1, '#8A5A34');
  caixa(B.cx, hB - 0.12, zf + 0.08, B.w * 0.9, 0.04, 0.12, '#9C6B3E');
  caixa(xL + 0.4, hB - 0.08, zf + 0.09, 0.1, 0.025, 0.025, '#FFFFFF');    // giz
  caixa(xL + 0.6, hB - 0.08, zf + 0.1, 0.08, 0.025, 0.025, '#F6C343');
  caixa(xR - 0.5, hB - 0.08, zf + 0.09, 0.16, 0.05, 0.07, '#5B4636');     // apagador
  // mesa da professora
  mesa(3.0, -3.1, 1.5, 0.75, 0.75, '#B07A48');
  caixa(2.6, 0.75, -3.15, 0.35, 0.07, 0.26, '#2878C8');   // livros
  caixa(2.62, 0.82, -3.12, 0.3, 0.06, 0.24, '#E8433A');
  push(); translate(3.4 * M, -0.84 * M, -3.1 * M); fill('#E8433A'); sphere(0.08 * M, 10, 8); pop(); // a maçã
  // carteiras e cadeiras dos alunos
  for (const [x, z] of CARTEIRAS) { mesa(x, z, 0.7, 0.5, 0.72, '#D9A066'); cadeira(x, z + 0.55, S.barrado); }
  // relógio
  push(); translate(0, -3.0 * M, (-L + 0.03) * M); rotateX(HALF_PI); fill('#FFFFFF'); cylinder(0.2 * M, 0.04 * M, 24, 1); pop();
  push(); translate(0, -3.0 * M, (-L + 0.06) * M); fill('#333'); rotateZ(0.6); translate(0, -0.06 * M, 0); box(0.015 * M, 0.12 * M, 0.01 * M); pop();
  push(); translate(0, -3.0 * M, (-L + 0.065) * M); fill('#333'); rotateZ(2.1); translate(0, -0.08 * M, 0); box(0.01 * M, 0.16 * M, 0.01 * M); pop();
  // cartazes na parede do fundo e mural de cortiça
  caixa(-2.6, 1.3, L - 0.04, 1.6, 1.0, 0.03, '#C79A6A');
  for (const [x, h, c] of [[-3.0, 1.65, '#F6C343'], [-2.3, 1.75, '#E8433A'], [-2.7, 1.45, '#3FA9E0'], [-2.1, 1.45, '#7CC24A']]) caixa(x, h, L - 0.06, 0.4, 0.3, 0.02, c);
  caixa(1.5, 1.3, L - 0.04, 1.2, 0.9, 0.03, '#FFFFFF');
  caixa(3.2, 1.3, L - 0.04, 0.9, 0.9, 0.03, '#FFFFFF');
}

function mesa(x, z, w, d, alt, cor) {
  caixa(x, alt - 0.04, z, w, 0.04, d, cor);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) caixa(x + sx * (w / 2 - 0.05), 0, z + sz * (d / 2 - 0.05), 0.04, alt - 0.04, 0.04, '#6E6E6E');
}
function cadeira(x, z, cor) {
  caixa(x, 0.44, z, 0.42, 0.04, 0.4, cor);
  caixa(x, 0.48, z + 0.19, 0.42, 0.4, 0.03, cor);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) caixa(x + sx * 0.18, 0, z + sz * 0.17, 0.03, 0.44, 0.03, '#6E6E6E');
}

// ================================================================ 6. AS LOUSAS
// As três visualizações da página "Literacia de dados na licenciatura", desenhadas a giz
// numa folha de 2200 × 900 px e copiadas para a imagem que vai na lousa de cada sala.
// Cada lousa guarda as suas marcas (posição na folha e a questão), para a dica e o card,
// e os seus botões: nas salas 2 e 3, as legendas mostram ou escondem as questões.

const LS = {
  soGraficos: false, recorte: 'br', metodo: 'acerto', destaque: null,
  lics: null, cats2: null,   // sala 2: licenciaturas e tipos de questão à mostra
  lics3: null, cats3: null,  // sala 3: licenciaturas e tipos de questão à mostra
};
const MARCAS = [null, [], [], []];
const BOTOES = [null, [], [], []]; // áreas clicáveis das legendas: x0, y0, x1, y1 (na folha), tipo, valor
let FUNDO_LOUSA, FOLHA;            // o quadro-negro vazio e a folha onde cada lousa é desenhada

// os filtros das salas 2 e 3: qual conjunto cada tipo de botão liga e desliga, e o que existe nele
const FILTROS = { lic: () => LS.lics, cat: () => LS.cats2, lic3: () => LS.lics3, cat3: () => LS.cats3 };
const TODOS = { lic: () => L9, cat: () => ['S', 'E', 'K', 'X'], lic3: () => L6, cat3: () => ['E', 'K', 'S', 'media'] };
const SALA_DO_FILTRO = { lic: 2, cat: 2, lic3: 3, cat3: 3 };
const NOME_TIPO = { S: 'sem gráfico', E: 'essencial', K: 'de construção', X: 'de contexto', media: 'média' };

function preparaLousas() {
  LS.lics = new Set(L9); LS.cats2 = new Set(TODOS.cat());
  LS.lics3 = new Set(L6); LS.cats3 = new Set(TODOS.cat3());
  // o quadro-negro (verde), com as manchas do giz apagado
  const g = createGraphics(LOUSA.px, LOUSA.py); g.pixelDensity(1);
  g.background('#2E4A3E'); g.noStroke();
  randomSeed(12);
  for (let i = 0; i < 160; i++) { g.fill(255, 255, 255, random(2, 7)); g.ellipse(random(LOUSA.px), random(LOUSA.py), random(120, 520), random(40, 180)); }
  g.stroke(255, 255, 255, 10); g.strokeWeight(3);
  for (let i = 0; i < 40; i++) { const x = random(LOUSA.px), y = random(LOUSA.py); g.line(x, y, x + random(-160, 160), y + random(-12, 12)); }
  FUNDO_LOUSA = g;
  FOLHA = createGraphics(LOUSA.px, LOUSA.py); FOLHA.pixelDensity(1);
  TEX.lousa = [null];
  TEX.placaSala = [null];
  for (let n = 1; n <= 3; n++) {
    TEX.lousa.push(createImage(LOUSA.px, LOUSA.py)); redesenhaLousa(n);
    const p = createGraphics(360, 100); p.pixelDensity(1); p.background('#2F6B5A'); p.fill(255); p.noStroke();
    p.textFont('Fredoka'); p.textStyle(BOLD); p.textAlign(CENTER, CENTER); p.textSize(40); p.text('SALA ' + n, 180, 52);
    TEX.placaSala.push(paraImagem(p));
  }
}

// desenha a lousa n na folha e copia para a imagem da lousa (a mesma imagem sempre, para a
// placa de vídeo só atualizar a textura que já tem)
function redesenhaLousa(n) {
  const g = FOLHA;
  g.image(FUNDO_LOUSA, 0, 0);
  BOTOES[n] = [];
  MARCAS[n] = n === 1 ? lousa1(g) : n === 2 ? lousa2(g) : lousa3(g);
  if (LS.destaque && !MARCAS[n].includes(LS.destaque)) LS.destaque = null;
  const img = TEX.lousa[n];
  img.drawingContext.clearRect(0, 0, LOUSA.px, LOUSA.py);
  img.drawingContext.drawImage(g.elt, 0, 0);
  if (img.setModified) img.setModified(true);
  pedeQuadros();
}
function destacaNaLousa(m) {
  if (m === LS.destaque) return;
  LS.destaque = m; pedeQuadros(); // o anel é desenhado por cima, em 3D: a lousa não precisa ser redesenhada
}

// liga ou desliga um item de filtro (uma licenciatura ou um tipo de questão)
function alternaFiltro(tipo, valor) {
  const c = FILTROS[tipo]();
  if (c.has(valor)) c.delete(valor); else c.add(valor);
  redesenhaLousa(SALA_DO_FILTRO[tipo]); atualizaInterface();
}
function marcaTudo(sala, marcar) {
  for (const t of sala === 2 ? ['lic', 'cat'] : ['lic3', 'cat3']) {
    const c = FILTROS[t](); c.clear();
    if (marcar) for (const v of TODOS[t]()) c.add(v);
  }
  redesenhaLousa(sala); atualizaInterface();
}

// texto na lousa: o = { t: tamanho, f: fonte, n: negrito, c: cor, a: alinhamento, it: itálico }
function giz(g, s, x, y, o = {}) {
  g.noStroke(); g.fill(o.c || GIZ);
  g.textFont(o.f || 'Atkinson Hyperlegible'); g.textSize(o.t || 24);
  g.textStyle(o.n ? BOLD : o.it ? ITALIC : NORMAL);
  g.textAlign(o.a === 'd' ? RIGHT : o.a === 'c' ? CENTER : LEFT, BASELINE);
  g.text(s, x, y);
}
function tituloLousa(g, n) {
  giz(g, SALAS[n].nome, 70, 92, { f: 'Caveat', t: 80, n: true });
  giz(g, SALAS[n].texto, 72, 136, { t: 25, c: 'rgba(243,240,228,0.75)' });
}

// um item de legenda que é também um botão: contorno de giz, símbolo e nome.
// Desligado, fica apagado e riscado. Devolve a largura e registra a área clicável.
function legendaBotao(g, n, x, y, ligado, simbolo, nome, tipo, valor, t = 22) {
  g.textSize(t); g.textFont('Atkinson Hyperlegible'); g.textStyle(ITALIC);
  const w = 34 + g.textWidth(nome);
  g.noFill(); g.stroke(243, 240, 228, ligado ? 110 : 45); g.strokeWeight(2);
  g.rect(x - 14, y - 24, w + 26, 48, 24);
  simbolo(x + 6, y, ligado ? 1 : 0.3);
  giz(g, nome, x + 28, y + 8, { t, it: true, c: ligado ? GIZ : 'rgba(243,240,228,0.35)' });
  if (!ligado) { g.stroke(243, 240, 228, 150); g.strokeWeight(2.5); g.line(x + 26, y, x + 30 + w - 34, y); }
  BOTOES[n].push({ x0: x - 14, y0: y - 24, x1: x + w + 12, y1: y + 24, tipo, valor, nome: nome[0].toUpperCase() + nome.slice(1), ligado });
  return w + 26;
}
function avisoVazio(g, y) {
  giz(g, 'Nada marcado. Clique nas legendas para mostrar as questões.', LOUSA.px / 2, y, { f: 'Caveat', t: 54, a: 'c', c: 'rgba(243,240,228,0.7)' });
}

// as bolinhas das visualizações (cat: S sem gráfico, E essencial, K de construção, X de contexto)
function marcaBolinha(g, x, y, r, cor, cat, alfa = 1) {
  const c = color(cor); c.setAlpha(255 * alfa);
  const branco = color(255); branco.setAlpha(255 * alfa);
  g.strokeWeight(cat === 'X' ? 3.5 : 2);
  if (cat === 'X') { const gz = color(GIZ); gz.setAlpha(255 * alfa); g.fill(gz); g.stroke(c); }
  else if (cat === 'oco') { g.noFill(); g.stroke(c); g.strokeWeight(3); }
  else { g.fill(c); g.stroke(branco); }
  g.circle(x, y, 2 * r);
  if (cat === 'S') { const k = r * 0.42; g.stroke(branco); g.strokeWeight(2.4); g.line(x - k, y - k, x + k, y + k); g.line(x - k, y + k, x + k, y - k); }
  if (cat === 'K') { g.noStroke(); g.fill(branco); g.circle(x, y, r * 0.7); }
}

// enxame (beeswarm): cada ponto fica o mais perto possível da linha do meio sem encostar nos outros
function enxame(pts, cy, lo, hi, folga = 2) {
  pts.sort((a, b) => a.x - b.x);
  const feitos = [];
  for (const p of pts) {
    const proib = [];
    for (const q of feitos) {
      const d = p.r + q.r + folga, dx = Math.abs(q.x - p.x);
      if (dx < d) { const h = Math.sqrt(d * d - dx * dx); proib.push([q.y - h, q.y + h]); }
    }
    const cands = [cy, ...proib.flat()].sort((a, b) => Math.abs(a - cy) - Math.abs(b - cy));
    let y = cy;
    for (const c of cands) if (proib.every(([a, b]) => c <= a + 0.01 || c >= b - 0.01)) { y = c; break; }
    p.y = constrain(y, lo, hi);
    feitos.push(p);
  }
}

// ---------------------------------------------------------------- lousa 1: a grade de questões
function lousa1(g) {
  tituloLousa(g, 1);
  const W = LOUSA.px, LW = 470, RW = 90, x0 = LW + 30, dx = (W - x0 - RW - 40) / 50;
  const fgY = 214, eixoY = 270, topo = 300, rh = (832 - topo) / LINHAS.length, r = Math.min(dx, rh) * 0.38, marcas = [];
  giz(g, '1', x0 + dx / 2, fgY - 28, { t: 19, a: 'c', c: 'rgba(243,240,228,0.7)' });
  giz(g, '30', x0 + 29.5 * dx, fgY - 28, { t: 19, a: 'c', c: 'rgba(243,240,228,0.7)' });
  giz(g, 'Formação Geral', LW, fgY + 8, { t: 24, n: true, a: 'd' });
  giz(g, 'questões comuns a todas as licenciaturas', x0 + 31 * dx, fgY + 8, { t: 21, it: true, c: 'rgba(243,240,228,0.7)' });
  giz(g, 'com gráfico', W - 40, eixoY - 4, { t: 18, a: 'd', c: 'rgba(243,240,228,0.7)' });
  giz(g, String(Object.keys(D.gq['Formação Geral']).length), W - 40, fgY + 8, { t: 24, n: true, a: 'd' });
  for (const q of [31, 40, 50, 60, 70, 80]) giz(g, String(q), x0 + (q - 31 + 0.5) * dx, eixoY, { t: 19, a: 'c', c: 'rgba(243,240,228,0.7)' });
  LINHAS.forEach((l, i) => {
    const n = Object.keys(D.gq[l] || {}).length, y = topo + i * rh + rh / 2 + 8;
    giz(g, l, LW, y, { t: 23, n: n > 0, a: 'd', c: n ? GIZ : 'rgba(243,240,228,0.7)' });
    giz(g, String(n), W - 40, y, { t: 23, n: n > 0, a: 'd', c: n ? GIZ : 'rgba(243,240,228,0.7)' });
  });
  for (const Q of QUESTOES) {
    const x = Q.fg ? x0 + (Q.q - 1 + 0.5) * dx : x0 + (Q.q - 31 + 0.5) * dx;
    const y = Q.fg ? fgY : topo + LINHAS.indexOf(Q.l) * rh + rh / 2;
    const tem = !!Q.gq, alfa = LS.soGraficos && !tem ? 0.15 : 1;
    g.noStroke();
    const c = color(tem ? LARANJA : GIZ); c.setAlpha(255 * alfa); g.fill(c);
    g.circle(x, y, 2 * r);
    marcas.push({ x, y, r: r + 3, key: Q.key, l: Q.l, q: Q.q, fg: Q.fg, gq: Q.gq, it: Q.it, apagada: alfa < 1 });
  }
  // legenda
  g.noStroke(); g.fill(GIZ); g.circle(x0 + 10, 870, 24); giz(g, 'questões sem gráficos', x0 + 34, 878, { t: 23, it: true });
  g.fill(LARANJA); g.circle(x0 + 360, 870, 24); giz(g, 'questões com gráficos', x0 + 384, 878, { t: 23, it: true });
  giz(g, 'Passe o mouse sobre as bolinhas para ver as questões', W - 40, 878, { t: 21, a: 'd', c: 'rgba(243,240,228,0.6)' });
  return marcas;
}

// ---------------------------------------------------------------- lousa 2: o enxame de acertos
function lousa2(g) {
  tituloLousa(g, 2);
  const W = LOUSA.px, xa = 140, xb = W - 140, x = v => xa + (xb - xa) * v / 100, eixo = 735, cy = 455, marcas = [];
  // a legenda das licenciaturas: cada uma é um botão
  let lx = 86;
  for (const l of L9) {
    const ligado = LS.lics.has(l);
    lx += legendaBotao(g, 2, lx, 184, ligado, (sx, sy, a) => { const c = color(D.cores[l]); c.setAlpha(255 * a); g.noStroke(); g.fill(c); g.circle(sx, sy, 22); }, l, 'lic', l, 21) + 10;
  }
  // eixo
  g.stroke(GIZ); g.strokeWeight(3); g.line(xa, eixo, xb, eixo);
  for (let v = 0; v <= 100; v += 10) { g.strokeWeight(2.5); g.line(x(v), eixo, x(v), eixo + 12); giz(g, v + '%', x(v), eixo + 42, { t: 21, a: 'c' }); }
  giz(g, 'Percentual de acerto da questão (Brasil, cursos presenciais)', xa, eixo + 88, { t: 24 });
  // o enxame, só com as licenciaturas e os tipos marcados
  const pts = D.itens.filter(it => LS.lics.has(it.l) && LS.cats2.has(it.cat) && it.br != null).map(it => ({ it, x: x(it.br), r: 11 }));
  enxame(pts, cy, 225, eixo - 18);
  for (const p of pts) {
    marcaBolinha(g, p.x, p.y, p.r, D.cores[p.it.l], p.it.cat);
    marcas.push({ x: p.x, y: p.y, r: p.r + 2, key: p.it.l + '|' + p.it.q, l: p.it.l, q: p.it.q, it: p.it });
  }
  if (!pts.length) avisoVazio(g, cy + 10);
  // a legenda dos tipos de questão: também são botões
  let fx = W - 1150;
  for (const cat of TODOS.cat()) {
    fx += legendaBotao(g, 2, fx, eixo + 82, LS.cats2.has(cat), (sx, sy, a) => marcaBolinha(g, sx, sy, 12, '#9AA3A0', cat, a), NOME_TIPO[cat], 'cat', cat) + 14;
  }
  return marcas;
}

// ---------------------------------------------------------------- lousa 3: as faixas por licenciatura
function lousa3(g) {
  tituloLousa(g, 3);
  const W = LOUSA.px, xa = 500, xb = 1760, tri = LS.metodo === 'tri', RC = LS.recorte, marcas = [];
  const x = tri ? v => xa + (xb - xa) * (v + 3.5) / 7 : v => xa + (xb - xa) * v / 100;
  const val = it => tri ? it.b : it[RC];
  giz(g, 'Licenciaturas', 60, 196, { t: 24, n: true });
  giz(g, tri ? 'Diferença na TRI e valor-p' : 'Diferença (p.p.) e IC 95%', W - 50, 196, { t: 22, n: true, a: 'd' });
  const y0 = 215, bh = 88, eixo = 760;
  let algum = false;
  L6.forEach((l, i) => {
    const yb = y0 + i * bh, cor = D.cores[l], ligado = LS.lics3.has(l);
    if (i % 2 === 0) { g.noStroke(); g.fill(255, 255, 255, 12); g.rect(30, yb, W - 60, bh, 10); }
    // o nome da licenciatura é um botão que mostra ou esconde a faixa
    const c = color(cor); c.setAlpha(ligado ? 255 : 80);
    g.noStroke(); g.fill(c); g.circle(70, yb + bh / 2, 22);
    giz(g, l, 92, yb + bh / 2 + 9, { t: 25, n: true, c: ligado ? GIZ : 'rgba(243,240,228,0.35)' });
    g.textSize(25); g.textStyle(BOLD); const wl = g.textWidth(l);
    if (!ligado) { g.stroke(243, 240, 228, 150); g.strokeWeight(2.5); g.line(90, yb + bh / 2, 96 + wl, yb + bh / 2); }
    g.noFill(); g.stroke(243, 240, 228, ligado ? 90 : 40); g.strokeWeight(2); g.rect(46, yb + 20, wl + 70, bh - 40, 24);
    BOTOES[3].push({ x0: 46, y0: yb + 20, x1: 116 + wl, y1: yb + bh - 20, tipo: 'lic3', valor: l, nome: l, ligado });
    for (const [k, grupo] of [[0, 'G'], [1, 'S']]) {
      const ly = yb + 26 + k * 38;
      giz(g, grupo === 'G' ? 'com gráfico' : 'sem gráfico', xa - 24, ly + 7, { t: 19, a: 'd', c: 'rgba(243,240,228,0.65)' });
      g.stroke(255, 255, 255, 50); g.strokeWeight(2); g.line(xa, ly, xb, ly);
      if (!ligado) continue;
      const todos = D.itens.filter(it => it.l === l && (grupo === 'G' ? (it.cat === 'E' || it.cat === 'K') : it.cat === 'S') && val(it) != null);
      if (!todos.length) continue;
      if (LS.cats3.has('media')) { // a média do grupo inteiro, mesmo com algum tipo escondido
        const media = todos.reduce((s, it) => s + val(it), 0) / todos.length;
        g.stroke(255); g.strokeWeight(4); g.line(x(media), ly - 17, x(media), ly + 17); algum = true;
      }
      const its = todos.filter(it => LS.cats3.has(it.cat));
      const pts = its.map(it => ({ it, x: x(val(it)), r: grupo === 'G' ? 11 : 7.5 }));
      enxame(pts, ly, ly - 15, ly + 15, 1);
      for (const p of pts) {
        marcaBolinha(g, p.x, p.y, p.r, cor, grupo === 'G' ? p.it.cat : 'oco');
        marcas.push({ x: p.x, y: p.y, r: p.r + 2, key: l + '|' + p.it.q, l, q: p.it.q, it: p.it });
      }
      if (pts.length) algum = true;
    }
    const s = D.stats[l];
    const st = !ligado ? ['—', 'escondida'] : tri ? [sinal(s.tri.dif, 2), `p = ${fmt(s.tri.p, 2)}${s.br.nG < 2 ? ' (1 questão)' : ''}`]
      : s[RC] ? [`${sinal(s[RC].dif)} p.p.`, `IC ${sinal(s[RC].lo)} a ${sinal(s[RC].hi)}${s[RC].nG < 2 ? ' (1 questão)' : ''}`] : ['sem estudantes', 'neste recorte'];
    giz(g, st[0], W - 50, yb + bh / 2 + 2, { t: 30, n: true, a: 'd', c: ligado ? GIZ : 'rgba(243,240,228,0.35)' });
    giz(g, st[1], W - 50, yb + bh / 2 + 30, { t: 19, a: 'd', c: 'rgba(243,240,228,0.7)' });
  });
  if (!algum) avisoVazio(g, y0 + 3 * bh + 14);
  // eixo
  g.stroke(GIZ); g.strokeWeight(3); g.line(xa, eixo, xb, eixo);
  const marcasEixo = tri ? [-3, -2, -1, 0, 1, 2, 3] : [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  for (const v of marcasEixo) { g.strokeWeight(2.5); g.line(x(v), eixo, x(v), eixo + 12); giz(g, tri ? String(v).replace('-', '−') : v + '%', x(v), eixo + 40, { t: 20, a: 'c' }); }
  const recorte = { br: 'Brasil', rj: 'Rio de Janeiro', uf: 'UFRJ' }[RC];
  giz(g, tri ? 'Dificuldade da questão na TRI (mais difícil à direita)' : `Percentual de acerto da questão (${recorte})`, 60, eixo + 92, { t: 23 });
  // a legenda dos tipos: botões
  const simb = {
    E: (sx, sy, a) => marcaBolinha(g, sx, sy, 11, '#9AA3A0', 'E', a),
    K: (sx, sy, a) => marcaBolinha(g, sx, sy, 11, '#9AA3A0', 'K', a),
    S: (sx, sy, a) => marcaBolinha(g, sx, sy, 8, '#9AA3A0', 'oco', a),
    media: (sx, sy, a) => { g.stroke(255, 255, 255, 255 * a); g.strokeWeight(4); g.line(sx, sy - 16, sx, sy + 16); },
  };
  let fx = 1180;
  for (const cat of TODOS.cat3()) fx += legendaBotao(g, 3, fx, eixo + 92 - 8, LS.cats3.has(cat), simb[cat], NOME_TIPO[cat], 'cat3', cat, 21) + 12;
  return marcas;
}

// ---------------------------------------------------------------- o mouse na lousa
// o ponto da folha (em px) sob o mouse, ou null
function pontoNaLousa(mx, my) {
  const r = raioDoMouse(mx, my);
  if (r.d[2] >= 0) return null;
  const t = (LOUSA.z - r.o[2]) / r.d[2], xm = r.o[0] + r.d[0] * t, hm = r.o[1] + r.d[1] * t;
  const px = (xm - (LOUSA.cx - LOUSA.w / 2)) / LOUSA.w * LOUSA.px, py = (LOUSA.h + LOUSA.alt / 2 - hm) / LOUSA.alt * LOUSA.py;
  return px < 0 || px > LOUSA.px || py < 0 || py > LOUSA.py ? null : [px, py];
}
// o contrário: um ponto da folha em metros na sala (x e altura)
function lousaParaMundo(px, py) { return [LOUSA.cx - LOUSA.w / 2 + px / LOUSA.px * LOUSA.w, LOUSA.h + LOUSA.alt / 2 - py / LOUSA.py * LOUSA.alt]; }
function marcaEm(p) {
  let melhor = null, dm = Infinity;
  for (const m of MARCAS[SALA]) { const d = Math.hypot(m.x - p[0], m.y - p[1]); if (d < m.r + 5 && d < dm && !m.apagada) { melhor = m; dm = d; } }
  return melhor;
}
function dicaDaMarca(m) {
  if (m.fg) return `<strong>Formação Geral, questão ${m.q}</strong><br>${m.gq ? 'Gráfico de contexto (comum a todas as provas)' : 'Sem gráfico'}`;
  let s = `<strong>${m.l}, questão ${m.q}</strong><br>`;
  s += m.it ? CATN[m.it.cat] : m.gq ? GQN[m.gq] : D.mapas.includes(m.key) ? 'Mapa (fora da análise)' : 'Sem gráfico';
  if (m.it) {
    if (m.it.t) s += `<br>${m.it.t}${m.it.r ? ': ' + m.it.r : ''}`;
    s += `<br>Acerto: Brasil ${fmt(m.it.br)}%, RJ ${fmt(m.it.rj)}%, UFRJ ${m.it.uf == null ? '—' : fmt(m.it.uf) + '%'}`;
    if (m.it.cat === 'E' || m.it.cat === 'K') s += '<br><em>Clique para abrir o card e resolver a questão</em>';
  }
  return s;
}

// ================================================================ 7. A PISCINA
// Medidas nas unidades da cena (uma bolinha tem raio 10; M = 140 unidades por metro).
// Dentro da piscina a altura (y) cresce para cima, e a origem é o centro do fundo.
//
// Física simples, quadro a quadro (integração de Verlet): cada bolinha guarda a posição
// atual e a anterior; a diferença entre as duas é a velocidade. A cada quadro: gravidade,
// e depois, algumas vezes, "desencosta as bolinhas umas das outras", "tira as bolinhas de
// dentro do bastão", "mantém no chão e dentro da parede". Quando tudo para, a física
// dorme, para não gastar o computador à toa, e as bolinhas viram uma geometria única.

const R_BOLA = 10;          // raio de cada bolinha
const R_PISCINA = 160;      // raio de dentro da piscina (até onde as bolinhas vão)
const R_TUBO = 22;          // raio do tubo de cada anel inflável
const ANEIS = 3;            // anéis empilhados que formam a parede
const SEMENTE = 7;          // mude para sortear outra arrumação das bolinhas
const GRAVIDADE = 0.35;     // quanto a velocidade aumenta para baixo a cada quadro
const ATRITO = 0.99;        // quanto da velocidade sobra a cada quadro

let bolas = [];             // { x, y, z, px, py, pz, cor, questao, presa }
let dormindo = false, calma = 0, passosAcordada = 0;
let escolhida = null;       // a bolinha que a pessoa pegou
const MAO = { ativa: false, x: 0, y: 0, z: 0, r: 30, alvoX: 0, alvoZ: 0 }; // o bastão que mexe a piscina

function enchePiscina() {
  randomSeed(SEMENTE);
  bolas = [];
  for (const q of embaralha(QUESTOES.slice())) {
    const b = jogaBola();
    b.px = b.x; b.py = b.y; b.pz = b.z;
    b.cor = q.grafico ? color(D.cores[q.l]) : color(246, 244, 238);
    b.questao = q;
    b.id = bolas.length;
    bolas.push(b);
  }
  acorda();
}

// Joga uma bolinha na piscina, como quem despeja um saco delas: sorteia alguns lugares,
// vê em cada um até onde ela cai e fica com o mais baixo.
function jogaBola(tentativas = 10) {
  let melhor = null;
  for (let t = 0; t < tentativas; t++) {
    const a = random(TWO_PI), d = sqrt(random()) * (R_PISCINA - R_BOLA);
    const x = cos(a) * d, z = sin(a) * d, y = alturaDeQueda(x, z);
    if (!melhor || y < melhor.y) melhor = { x, y, z };
  }
  return melhor;
}
// A altura em que uma bolinha solta em (x, z) para: no chão, ou em cima da mais alta embaixo dela.
function alturaDeQueda(x, z, raio = 0) {
  const dMin = 2 * R_BOLA + raio;
  let y = R_BOLA;
  for (const b of bolas) {
    if (b.presa) continue;
    const dx = b.x - x, dz = b.z - z, h2 = dx * dx + dz * dz;
    if (h2 < dMin * dMin) y = max(y, b.y + sqrt(dMin * dMin - h2));
  }
  return y;
}

function acorda() {
  dormindo = false; calma = 0; passosAcordada = 0;
  if (GEO.bolas) { liberaGeometria(GEO.bolas); GEO.bolas = null; } // vão se mexer: a geometria parada não vale mais
  pedeQuadros();
}

// ---------------------------------------------------------------- a física
function passoFisica() {
  if (dormindo) return;
  if (MAO.ativa) moveMao();
  passosAcordada++;
  // depois de uns 2 segundos sem ninguém mexendo, o atrito aumenta para as bolinhas assentarem logo
  const atrito = passosAcordada > 150 && !MAO.ativa ? 0.85 : ATRITO;
  // movimento: velocidade (com atrito) + gravidade
  for (const b of bolas) {
    if (b.presa) continue;
    const vx = (b.x - b.px) * atrito, vy = (b.y - b.py) * atrito, vz = (b.z - b.pz) * atrito;
    b.px = b.x; b.py = b.y; b.pz = b.z;
    b.x += vx; b.y += vy - GRAVIDADE; b.z += vz;
  }
  // restrições, algumas vezes por quadro
  const lim = R_PISCINA - R_BOLA, d2 = 2 * R_BOLA, cel = d2;
  for (let it = 0; it < 4; it++) {
    // grade espacial: cada bolinha só testa as vizinhas das 27 casas em volta dela
    const grade = new Map(), chave = (i, j, k) => (i + 64) * 16384 + (k + 64) * 128 + j;
    for (const b of bolas) {
      if (b.presa) continue;
      b.ci = floor(b.x / cel); b.cj = constrain(floor(b.y / cel), 0, 127); b.ck = floor(b.z / cel);
      const c = chave(b.ci, b.cj, b.ck);
      let lista = grade.get(c); if (!lista) grade.set(c, lista = []); lista.push(b);
    }
    for (const a of bolas) {
      if (a.presa) continue;
      for (let i = a.ci - 1; i <= a.ci + 1; i++) for (let j = a.cj - 1; j <= a.cj + 1; j++) for (let k = a.ck - 1; k <= a.ck + 1; k++) {
        const lista = grade.get(chave(i, j, k)); if (!lista) continue;
        for (const b of lista) {
          if (b.id <= a.id) continue; // cada par uma vez só
          const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, dd = dx * dx + dy * dy + dz * dz;
          if (dd >= d2 * d2 || dd < 1e-6) continue;
          const d = sqrt(dd), em = (d2 - d) / 2 / d;
          a.x -= dx * em; a.y -= dy * em; a.z -= dz * em;
          b.x += dx * em; b.y += dy * em; b.z += dz * em;
        }
      }
    }
    for (const b of bolas) {
      if (b.presa) continue;
      if (MAO.ativa) { // o bastão empurra para fora
        const dx = b.x - MAO.x, dy = b.y - MAO.y, dz = b.z - MAO.z, d = sqrt(dx * dx + dy * dy + dz * dz), m = MAO.r + R_BOLA;
        if (d < m && d > 1e-4) { b.x = MAO.x + dx / d * m; b.y = MAO.y + dy / d * m; b.z = MAO.z + dz / d * m; }
      }
      if (b.y < R_BOLA) { b.y = R_BOLA; b.px += (b.x - b.px) * 0.15; b.pz += (b.z - b.pz) * 0.15; } // o chão, com atrito
      const r = sqrt(b.x * b.x + b.z * b.z);
      if (r > lim) { b.x *= lim / r; b.z *= lim / r; }                                              // a parede
    }
  }
  // dorme quando nada mais se mexe
  let mov = 0; // o movimento médio (uma ou outra bolinha presa entre vizinhas treme para sempre)
  for (const b of bolas) if (!b.presa) mov += abs(b.x - b.px) + abs(b.y - b.py) + abs(b.z - b.pz);
  calma = mov / bolas.length < 0.04 && !MAO.ativa ? calma + 1 : 0;
  if (calma > 30 || (passosAcordada > 420 && !MAO.ativa)) dormindo = true; // o que ainda treme é imperceptível
}

// ---------------------------------------------------------------- mexer e chacoalhar
// o raio do mouse no referencial da piscina (unidades da cena, y para cima)
function raioLocal(mx, my) {
  const r = raioDoMouse(mx, my), c = [LUGAR.piscina[0], 0.04, LUGAR.piscina[1]];
  return { o: mult3(sub3(r.o, c), M), d: r.d };
}
// onde o raio corta o plano horizontal y = h (ou null)
function noPlano(r, h) {
  if (abs(r.d[1]) < 1e-6) return null;
  const t = (h - r.o[1]) / r.d[1];
  return t > 0 ? [r.o[0] + r.d[0] * t, h, r.o[2] + r.d[2] * t] : null;
}
function topoDaPilha() { let t = R_BOLA; for (const b of bolas) if (!b.presa) t = max(t, b.y); return t; }
// o ponto da superfície das bolinhas sob o mouse, se estiver dentro da piscina
function pontoNaPiscina(mx, my) {
  const p = noPlano(raioLocal(mx, my), topoDaPilha() * 0.8);
  return p && Math.hypot(p[0], p[2]) < R_PISCINA ? p : null;
}

function comecaMexer() {
  const p = pontoNaPiscina(mouseX, mouseY) || [0, 0, 0];
  MAO.ativa = true;
  MAO.y = alturaDeQueda(p[0], p[2], MAO.r - R_BOLA) + 4;
  MAO.x = MAO.alvoX = p[0]; MAO.z = MAO.alvoZ = p[2];
  acorda();
  cursor('grabbing');
}
function paraMexer() { MAO.ativa = false; cursor('grab'); }
// o bastão segue o mouse no plano da sua altura e vai afundando enquanto a pessoa arrasta
function moveMao() {
  const p = noPlano(raioLocal(mouseX, mouseY), MAO.y);
  if (p) { MAO.alvoX = p[0]; MAO.alvoZ = p[2]; }
  const lim = R_PISCINA - MAO.r * 0.6, r = Math.hypot(MAO.alvoX, MAO.alvoZ);
  if (r > lim) { MAO.alvoX *= lim / r; MAO.alvoZ *= lim / r; }
  const dx = MAO.alvoX - MAO.x, dz = MAO.alvoZ - MAO.z, d = Math.hypot(dx, dz), passo = min(d, 12); // no máximo 12 unidades por quadro
  if (d > 0) { MAO.x += dx / d * passo; MAO.z += dz / d * passo; }
  MAO.y = max(MAO.r * 0.7, MAO.y - 1.4);
}
// chacoalhar: cada bolinha ganha um empurrão para cima e para os lados, e todas caem de novo misturadas
function chacoalha() {
  for (const b of bolas) {
    if (b.presa) continue;
    b.px = b.x - random(-3, 3); b.pz = b.z - random(-3, 3); b.py = b.y - random(4, 13);
  }
  acorda();
}

// ---------------------------------------------------------------- pegar uma bolinha
function bolaSobOMouse(mx, my) {
  const r = raioLocal(mx, my);
  let melhor = null, tm = Infinity;
  for (const b of bolas) {
    const c = b === escolhida ? posEscolhida() : [b.x, b.y, b.z];
    const raio = b === escolhida ? R_BOLA * 1.6 : R_BOLA;
    const oc = sub3(r.o, c), k = ponto3(oc, r.d), q = ponto3(oc, oc) - raio * raio, disc = k * k - q;
    if (disc < 0) continue;
    const t = -k - sqrt(disc);
    if (t > 0 && t < tm) { tm = t; melhor = b; }
  }
  return melhor;
}
function posEscolhida() { return [0, topoDaPilha() + 4 * R_BOLA, 0]; }

function pegaBola(b) {
  if (b === escolhida) return;
  soltaEscolhida();
  escolhida = b; b.presa = true;
  acorda(); // as outras caem no buraco que ela deixou
  mostraCard(b.questao.it, b.questao);
  if (D.quiz[b.questao.key]) mostraQuestao(b.questao); else fechaQuestao();
}
// devolve a bolinha à piscina, solta lá de cima
function soltaEscolhida() {
  if (!escolhida) return;
  const b = escolhida, p = posEscolhida();
  b.x = b.px = p[0] + random(-20, 20); b.y = b.py = p[1]; b.z = b.pz = p[2] + random(-20, 20);
  b.presa = false; escolhida = null; acorda();
}

function dicaDaBola(b) {
  const q = b.questao;
  if (q.grafico) return `<strong>${q.l}, questão ${q.q}</strong><br>${CATN[q.it.cat]} · clique para pegar`;
  return `<strong>${q.fg ? 'Formação Geral' : q.l}, questão ${q.q}</strong><br>${q.it ? CATN[q.it.cat] : q.gq ? GQN[q.gq] : 'Sem gráfico'}`;
}

// ---------------------------------------------------------------- desenho
function desenhaBolasNoPatio() { // a piscina em si já está na geometria do cenário
  push();
  translate(LUGAR.piscina[0] * M, -0.04 * M, LUGAR.piscina[1] * M); // em cima do piso emborrachado
  desenhaBolas();
  pop();
}

function desenhaPiscina() {
  push(); translate(0, 1, 0); fill(70, 150, 215); specularMaterial(60); cylinder(R_PISCINA + R_TUBO, 2, 48, 1); pop(); // fundo
  for (let k = 0; k < ANEIS; k++) { // anéis infláveis empilhados, alternando azul e branco
    push();
    translate(0, -(R_TUBO + k * 2 * R_TUBO), 0);
    rotateX(HALF_PI); // o toro do p5 fica em pé; assim ele deita
    fill(k % 2 === 0 ? color(40, 130, 210) : color(240, 246, 250));
    specularMaterial(255); shininess(30);
    torus(R_PISCINA + R_TUBO, R_TUBO, 48, 16);
    pop();
  }
}

function desenhaBolas() {
  specularMaterial(255); shininess(60);
  if (dormindo && !MAO.ativa) {
    // paradas: todas numa geometria só, montada uma vez a cada vez que elas assentam
    if (!GEO.bolas) GEO.bolas = buildGeometry(() => {
      for (const b of bolas) if (b !== escolhida) { push(); translate(b.x, -b.y, b.z); fill(b.cor); sphere(R_BOLA, 12, 9); pop(); }
    });
    fill(255); model(GEO.bolas);
  } else {
    for (const b of bolas) { // em movimento: uma a uma, com menos detalhe
      if (b === escolhida) continue;
      push(); translate(b.x, -b.y, b.z); fill(b.cor); sphere(R_BOLA, 10, 7); pop();
    }
  }
  if (escolhida) { // a bolinha pega fica acima da pilha, maior, com um anel em volta
    const p = posEscolhida();
    push(); translate(p[0], -p[1], p[2]);
    fill(escolhida.cor); sphere(R_BOLA * 1.6, 24, 18);
    rotateX(HALF_PI); rotateZ(0.4); fill(255); torus(R_BOLA * 2.4, 1.2, 36, 6);
    pop();
  }
  if (MAO.ativa) { // o bastão de madeira, com uma bola na ponta
    specularMaterial(0);
    push(); translate(MAO.x, -(MAO.y + 160), MAO.z); fill('#B07A48'); cylinder(4, 320, 10, 1); pop();
    push(); translate(MAO.x, -MAO.y, MAO.z); fill('#F6C343'); sphere(MAO.r * 0.95, 16, 12); pop();
  }
}

// ================================================================ 8. A INTERFACE
// Os textos, botões e cards ficam em HTML por cima da cena (o visual está em style.css).

function criaInterface() {
  document.body.classList.add('turvo');
  document.body.insertAdjacentHTML('beforeend', `
<div id="abertura" class="abertura">
  <div class="abertura-caixa">
    <p class="selo">ENADE 2025 · Licenciaturas presenciais</p>
    <h1>Literacia de dados<br>na licenciatura</h1>
    <p class="subtitulo">A leitura de gráficos na prova do ENADE 2025 de Licenciatura presencial</p>
    <p class="convite">Explore o ambiente escolar e descubra mais sobre a presença de gráficos no ENADE 2025.</p>
    <button id="bt-comecar" type="button" disabled>carregando…</button>
  </div>
</div>
<div id="veu" class="veu" style="opacity:0"></div>
<button id="bt-musica" class="musica" type="button" aria-pressed="false">
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 17.5a2.5 2.5 0 1 1-2.5-2.5c.5 0 1 .1 1.4.4V5l10-2v11.5a2.5 2.5 0 1 1-2.5-2.5c.5 0 1 .1 1.4.4V7.3L9.9 8.6v8.9z" fill="currentColor"/></svg>
  <span>Ligar a música</span>
</button>
<button id="bt-pular" class="pular" type="button" hidden>Pular a apresentação</button>
<div id="painel" class="placa" hidden></div>
<nav id="nav" class="nav" aria-label="Lugares da escola" hidden>
  <button type="button" data-ir="patio">Pátio</button>
  <button type="button" data-ir="piscina">Piscina</button>
  <button type="button" data-ir="1" title="Questões com gráficos">Sala 1</button>
  <button type="button" data-ir="2" title="Onde há gráficos">Sala 2</button>
  <button type="button" data-ir="3" title="Gráficos essenciais">Sala 3</button>
</nav>
<section id="questao" class="questao" hidden aria-label="Questão"></section>
<aside id="card" class="card" hidden></aside>
<div id="dica" class="dica" role="status" hidden></div>
`);
  document.getElementById('bt-comecar').onclick = comecaPasseio;
  document.getElementById('bt-pular').onclick = () => irPara('patio');
  document.getElementById('bt-musica').onclick = alternaMusica;
  document.querySelectorAll('#nav [data-ir]').forEach(b => b.onclick = () => { const v = b.dataset.ir; irPara(isNaN(v) ? v : Number(v)); });
}

function atualizaInterface() {
  const bt = document.getElementById('bt-comecar');
  if (pronto && bt.disabled) { bt.disabled = false; bt.textContent = 'Vamos estudar gráficos'; }
  if (ESTADO !== 'abertura') setTimeout(() => document.getElementById('abertura').hidden = true, 900);
  document.getElementById('bt-pular').hidden = ESTADO !== 'tour';
  document.getElementById('bt-musica').hidden = !['carregando', 'abertura', 'tour'].includes(ESTADO);
  const livre = ['patio', 'piscina', 'sala'].includes(ESTADO);
  document.getElementById('nav').hidden = !(livre || ESTADO === 'voo');
  document.querySelectorAll('#nav [data-ir]').forEach(b => {
    const v = b.dataset.ir, aqui = (ESTADO === 'sala' && String(SALA) === v) || ESTADO === v;
    b.setAttribute('aria-current', aqui ? 'true' : 'false');
  });
  const p = document.getElementById('painel');
  p.hidden = !livre;
  if (!livre) return;
  const lugar = ESTADO === 'sala' ? 'sala' + SALA : ESTADO;
  if (lugar !== PAINEL_UI.lugar) { PAINEL_UI.lugar = lugar; PAINEL_UI.aberto = ESTADO !== 'sala'; } // nas salas, o painel começa recolhido para a lousa aparecer inteira
  const html = ESTADO === 'patio' ? painelPatio() : ESTADO === 'piscina' ? painelPiscina() : painelSala(SALA);
  const i = html.indexOf('</h2>') + 5; // o título fica sempre à vista; o resto recolhe
  p.innerHTML = `<button type="button" class="recolher" data-acao="recolher" aria-expanded="${PAINEL_UI.aberto}">${PAINEL_UI.aberto ? 'Esconder' : 'Mostrar'}</button>` + html.slice(0, i) + `<div class="corpo">${html.slice(i)}</div>`;
  p.classList.toggle('recolhido', !PAINEL_UI.aberto);
  ligaPainel();
}

const PAINEL_UI = { lugar: '', aberto: true };

function painelPatio() {
  return `<h2>O pátio da escola</h2>
  <p class="texto">Arraste para girar e role para aproximar. As janelas com a luz acesa são as salas com visualizações: clique numa delas para entrar.</p>
  <p class="texto">A piscina de bolinhas guarda todas as questões da prova. Clique nela para brincar.</p>`;
}

function painelPiscina() {
  const n = {}; for (const q of QUESTOES) if (q.grafico) n[q.l] = (n[q.l] || 0) + 1;
  const feitas = Object.keys(RESPOSTAS).length, certas = Object.entries(RESPOSTAS).filter(([k, v]) => D.quiz[k] && D.quiz[k].gab === v).length;
  const itens = L6.map(l => `<li><span class="bola" style="background:${D.cores[l]}"></span>${l} (${n[l] || 0})</li>`).join('');
  return `<h2>Piscina de questões</h2>
  <p class="texto">Cada bolinha é uma questão do Enade das Licenciaturas 2025: as 50 de cada uma das 17 provas e as 30 de Formação Geral. As 22 coloridas são as que só se respondem lendo o gráfico, na cor da sua licenciatura.</p>
  <ul class="legenda">${itens}<li><span class="bola" style="background:#F6F4EE"></span>Sem gráfico necessário</li></ul>
  <p class="instrucao">Arraste dentro da piscina para mexer e trazer à tona as bolinhas do fundo. Pegue uma bolinha colorida para ver a questão e tentar resolvê-la.</p>
  ${feitas ? `<p class="placar">Você resolveu ${feitas} de 22 questões e acertou ${certas}.</p>` : ''}
  <button type="button" class="bt-principal" data-acao="chacoalhar">Chacoalhar a piscina</button>`;
}

// o símbolo de cada tipo de questão, igual ao da lousa
function iconeTipo(cat, sala) {
  const c = '#8E9895';
  if (cat === 'media') return '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="7" y="1" width="2.4" height="14" rx="1" fill="currentColor"/></svg>';
  if (cat === 'S' && sala === 3) return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="${c}" stroke-width="2.2"/></svg>`;
  if (cat === 'X') return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="#F3F0E4" stroke="${c}" stroke-width="2.4"/></svg>`;
  return `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="${c}"/>${cat === 'S' ? '<path d="M5 5l6 6M5 11l6-6" stroke="#fff" stroke-width="1.6"/>' : ''}${cat === 'K' ? '<circle cx="8" cy="8" r="2.5" fill="#fff"/>' : ''}</svg>`;
}

function painelSala(n) {
  const S = SALAS[n];
  let ctrl = '', instrucao = 'Passe o mouse sobre a lousa para ver as questões. Arraste para olhar em volta e role para andar pela sala.';
  if (n === 1) ctrl = `<button type="button" class="bt-alternar" data-acao="so-graficos" aria-pressed="${LS.soGraficos}">${LS.soGraficos ? 'Mostrar todas as questões' : 'Mostrar só as questões com gráficos'}</button>`;
  if (n === 2 || n === 3) {
    const [tl, tc] = n === 2 ? ['lic', 'cat'] : ['lic3', 'cat3'];
    const nMarcados = FILTROS[tl]().size + FILTROS[tc]().size, nTotal = TODOS[tl]().length + TODOS[tc]().length;
    ctrl = `<p class="rotulo">Licenciaturas</p><div class="fichas">${TODOS[tl]().map(l => `<button type="button" data-fil="${tl}" data-valor="${l}" aria-pressed="${FILTROS[tl]().has(l)}"><i style="background:${D.cores[l]}"></i>${l}</button>`).join('')}</div>
    <p class="rotulo">Tipos de questão</p><div class="fichas">${TODOS[tc]().map(c => `<button type="button" data-fil="${tc}" data-valor="${c}" aria-pressed="${FILTROS[tc]().has(c)}">${iconeTipo(c, n)}${NOME_TIPO[c]}</button>`).join('')}</div>
    <div class="dupla"><button type="button" data-acao="marcar" ${nMarcados === nTotal ? 'disabled' : ''}>Marcar tudo</button><button type="button" data-acao="desmarcar" ${nMarcados === 0 ? 'disabled' : ''}>Desmarcar tudo</button></div>`;
    instrucao = 'As legendas da lousa também são botões: clique numa licenciatura ou num tipo de questão para esconder ou mostrar. ' + instrucao;
  }
  if (n === 3) {
    const tri = LS.metodo === 'tri';
    ctrl += `<p class="rotulo">Recorte</p><div class="segmentos">${[['br', 'Brasil'], ['rj', 'Rio de Janeiro'], ['uf', 'UFRJ']].map(([k, t]) => `<button type="button" data-recorte="${k}" aria-pressed="${LS.recorte === k}" ${tri ? 'disabled' : ''}>${t}</button>`).join('')}</div>
    <p class="rotulo">Ferramenta estatística</p><div class="segmentos">${[['acerto', 'Acerto, com bootstrap'], ['tri', 'Dificuldade na TRI, com permutação']].map(([k, t]) => `<button type="button" data-metodo="${k}" aria-pressed="${LS.metodo === k}">${t}</button>`).join('')}</div>
    <p class="nota">${tri ? 'Posição: dificuldade da questão na escala da TRI (valores maiores = mais difícil), calculada pelo Inep para o Brasil. À direita, a diferença de dificuldade média (com gráfico − sem gráfico) e o valor-p do teste de permutação. Compare só dentro de cada licenciatura.' : 'Posição: percentual de acerto de cada questão no recorte escolhido. À direita, a diferença média por estudante (com gráfico − sem gráfico) e o intervalo de 95% do bootstrap.'}</p>`;
  }
  const perto = SALA_VISTA.z < 0.5;
  return `<h2><span class="num">Sala ${n}</span>${S.nome}</h2>
  <p class="texto">${S.texto}</p>
  ${ctrl}
  <p class="instrucao">${instrucao}</p>
  <button type="button" class="bt-principal" data-acao="${perto ? 'fundo' : 'ler'}">${perto ? 'Ver a sala toda' : 'Ler a lousa de perto'}</button>`;
}

function ligaPainel() {
  const p = document.getElementById('painel');
  p.querySelectorAll('[data-acao]').forEach(b => b.onclick = () => {
    const a = b.dataset.acao;
    if (a === 'recolher') { PAINEL_UI.aberto = !PAINEL_UI.aberto; atualizaInterface(); }
    if (a === 'chacoalhar') { fechaCard(); chacoalha(); }
    if (a === 'so-graficos') { LS.soGraficos = !LS.soGraficos; redesenhaLousa(1); atualizaInterface(); }
    if (a === 'marcar') marcaTudo(SALA, true);
    if (a === 'desmarcar') marcaTudo(SALA, false);
    if (a === 'ler') andaNaSala(SALA_LER);
    if (a === 'fundo') andaNaSala(SALA_FUNDO);
  });
  p.querySelectorAll('[data-fil]').forEach(b => b.onclick = () => alternaFiltro(b.dataset.fil, b.dataset.valor));
  p.querySelectorAll('[data-recorte]').forEach(b => b.onclick = () => { LS.recorte = b.dataset.recorte; redesenhaLousa(3); atualizaInterface(); });
  p.querySelectorAll('[data-metodo]').forEach(b => b.onclick = () => { LS.metodo = b.dataset.metodo; redesenhaLousa(3); atualizaInterface(); });
}

// ---------------------------------------------------------------- a dica que segue o mouse
function mostraDica(html, x, y) {
  const el = document.getElementById('dica');
  if (!el) return;
  if (!html) { el.hidden = true; return; }
  el.innerHTML = html; el.hidden = false;
  const w = el.offsetWidth, h = el.offsetHeight;
  let px = x + 16, py = y + 16;
  if (px + w > width - 8) px = x - w - 16;
  if (py + h > height - 8) py = y - h - 16;
  el.style.left = Math.max(8, px) + 'px'; el.style.top = Math.max(8, py) + 'px';
}

// ---------------------------------------------------------------- o card com os dados da questão
// it: os dados da questão (ou null, para as que não estão na análise); questao: a bolinha
// da piscina (ou null, quando o card abre pela lousa)
function mostraCard(it, questao) {
  const q = questao || QUESTOES.find(k => k.key === it.l + '|' + it.q);
  const cor = q.grafico ? D.cores[q.l] : '#F6F4EE', nome = q.fg ? 'Formação Geral' : q.l;
  const barra = (rotulo, v) => `<div class="linha"><span>${rotulo}</span><span class="trilho"><span class="nivel" style="width:${v ?? 0}%;background:${q.grafico ? cor : '#AEB6B3'}"></span></span><b>${v == null ? '—' : fmt(v) + '%'}</b></div>`;
  let corpo = '';
  if (q.grafico) {
    const explica = it.cat === 'E' ? 'Gráfico essencial: é preciso interpretar os dados do gráfico para responder.' : 'Gráfico de construção: é preciso saber sobre a criação de gráficos para responder.';
    corpo = `<p class="grafico"><b>${it.t || ''}</b><br>${it.r || ''}</p><p class="classe">${explica}</p>`;
    if (D.quiz[q.key]) corpo += `<div class="dupla"><button type="button" data-ver>Ver a questão</button><button type="button" class="forte" data-fazer>${RESPOSTAS[q.key] ? 'Ver a resposta' : 'Fazer a questão'}</button></div>`;
    corpo += `<h3>Percentual de acerto no Enade</h3>${barra('Brasil', it.br)}${barra('RJ', it.rj)}${barra('UFRJ', it.uf)}
      <p class="tri">Dificuldade na TRI: <b>${sinal(it.b, 2)}</b>. Quanto maior, mais difícil. A escala é de cada licenciatura e não serve para comparar provas.</p>`;
  } else {
    const cat = it ? CATN[it.cat] : q.gq ? GQN[q.gq] : D.mapas.includes(q.key) ? 'Mapa (fora da análise)' : 'Sem gráfico';
    corpo = `<p class="classe"><b>${cat}.</b> ${q.fg ? 'Questão de Formação Geral, comum a todas as licenciaturas.' : 'Para responder, não é preciso ler um gráfico.'}</p>`;
    if (it) corpo += `<h3>Percentual de acerto</h3>${barra('Brasil', it.br)}${barra('RJ', it.rj)}${barra('UFRJ', it.uf)}`;
    if (ESTADO === 'piscina') corpo += '<p class="nota">Procure as bolinhas coloridas: são as questões em que o gráfico é necessário para responder, e dá para resolvê-las aqui.</p>';
  }
  const card = document.getElementById('card');
  card.classList.remove('modo-quiz');
  card.innerHTML = `<div class="topo"><span class="bola grande" style="background:${cor}"></span><div><h2>${nome}</h2><p class="sub">Questão ${q.q}</p></div>
    <button class="fechar" type="button" aria-label="Fechar o card">×</button></div>${corpo}${navegacaoQuestoes()}`;
  card.hidden = false;
  card.scrollTop = 0;
  card.querySelector('.fechar').onclick = fechaCard;
  const ver = card.querySelector('[data-ver]'), fazer = card.querySelector('[data-fazer]');
  if (ver) ver.onclick = () => mostraQuestao(q);
  if (fazer) fazer.onclick = () => { mostraQuestao(q); mostraAlternativas(q); };
  ligaNavegacao(card);
}

// na piscina: Anterior e Próxima passam pelas 22 coloridas, em ordem de licenciatura e número
function ordemColoridas() { return bolas.filter(b => b.questao.grafico).sort((a, c) => a.questao.l.localeCompare(c.questao.l, 'pt') || a.questao.q - c.questao.q); }
function navegacaoQuestoes() {
  const ordem = ordemColoridas(), i = escolhida ? ordem.indexOf(escolhida) : -1;
  return ESTADO === 'piscina' && i >= 0 ? `<div class="passos"><button type="button" data-passo="-1">Anterior</button><span>${i + 1} de ${ordem.length}</span><button type="button" data-passo="1">Próxima</button></div>` : '';
}
function ligaNavegacao(el) {
  el.querySelectorAll('[data-passo]').forEach(b => b.onclick = () => {
    const ordem = ordemColoridas(), i = ordem.indexOf(escolhida);
    pegaBola(ordem[(i + Number(b.dataset.passo) + ordem.length) % ordem.length]);
  });
}

function fechaCard() {
  const card = document.getElementById('card');
  if (card) { card.hidden = true; card.classList.remove('modo-quiz'); }
  fechaQuestao();
  soltaEscolhida();
}

// ---------------------------------------------------------------- a questão para resolver
// As 22 questões com gráfico podem ser resolvidas: o enunciado (uma imagem do caderno de
// prova) abre num card à esquerda, e as alternativas num card à direita. A imagem só é
// baixada quando a questão é aberta, e o resto funciona mesmo se ela faltar.
const RESPOSTAS = {}; // "licenciatura|questão" → a letra que a pessoa marcou
let QUESTAO_ABERTA = null;

function mostraQuestao(q) {
  const z = D.quiz[q.key];
  if (!z) return;
  QUESTAO_ABERTA = q;
  const el = document.getElementById('questao');
  el.innerHTML = `<div class="topo"><span class="bola grande" style="background:${D.cores[q.l]}"></span><div><h2>${q.l}, questão ${q.q}</h2><p class="sub">${CATN[q.it.cat]} · ${q.it.t || ''}</p></div>
    <button class="ampliar" type="button" aria-pressed="false">Ampliar</button>
    <button class="fechar" type="button" aria-label="Fechar a questão">×</button></div>
    <div class="folha"><img src="${IMAGENS_NA_PASTA[q.key]}" width="${z.w}" height="${z.h}" decoding="async" alt="Enunciado e gráfico da questão ${q.q} da prova de ${q.l}"></div>
    <p class="fonte-q">Caderno de prova Tipo 1 do Enade das Licenciaturas 2025, Inep.</p>
    <div class="rodape-q"><button type="button" class="bt-principal" data-fazer>${RESPOSTAS[q.key] ? 'Ver a resposta' : 'Fazer a questão'}</button></div>`;
  el.hidden = false;
  el.scrollTop = 0;
  document.body.classList.add('com-questao');
  el.querySelector('img').onerror = function () {
    if (!this.dataset.segunda) { this.dataset.segunda = '1'; this.src = IMAGENS_SOLTAS[q.key]; return; } // tenta o arquivo solto
    const p = document.createElement('p'); p.className = 'aviso';
    p.textContent = 'A imagem desta questão não foi encontrada (' + IMAGENS_SOLTAS[q.key] + '). Ela precisa estar numa pasta chamada "questoes", ou solta ao lado do sketch.js. As alternativas funcionam mesmo assim.';
    this.replaceWith(p);
  };
  el.querySelector('.fechar').onclick = fechaQuestao;
  const amp = el.querySelector('.ampliar');
  amp.onclick = () => { const on = el.classList.toggle('ampliada'); amp.setAttribute('aria-pressed', on); amp.textContent = on ? 'Reduzir' : 'Ampliar'; };
  el.querySelector('[data-fazer]').onclick = () => mostraAlternativas(q);
}

// fecha o card da questão; devolve true se ele estava aberto
function fechaQuestao() {
  const el = document.getElementById('questao');
  if (!el || el.hidden) return false;
  el.hidden = true; el.classList.remove('ampliada'); QUESTAO_ABERTA = null;
  document.body.classList.remove('com-questao');
  return true;
}

// o card das alternativas (ocupa o lugar do card de dados)
function mostraAlternativas(q) {
  const z = D.quiz[q.key], card = document.getElementById('card');
  card.classList.add('modo-quiz');
  card.innerHTML = `<div class="topo"><span class="bola grande" style="background:${D.cores[q.l]}"></span><div><h2>Sua resposta</h2><p class="sub">${q.l}, questão ${q.q}</p></div>
    <button class="fechar" type="button" aria-label="Fechar">×</button></div>
    <p class="pergunta">Leia a questão ao lado e escolha uma alternativa.</p>
    <div class="alternativas" role="group" aria-label="Alternativas">${z.alts.map((t, i) => {
      const L = 'ABCD'[i];
      return `<button type="button" class="alt" data-letra="${L}"><span class="letra">${L}</span><span class="txt">${t}</span><span class="estado"></span></button>`;
    }).join('')}</div>
    <div class="resultado" aria-live="polite"></div>`;
  card.hidden = false;
  card.scrollTop = 0;
  card.querySelector('.fechar').onclick = fechaCard;
  card.querySelectorAll('.alt').forEach(b => b.onclick = () => {
    RESPOSTAS[q.key] = b.dataset.letra; mostraResultado(q);
    card.querySelector('.resultado').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (ESTADO === 'piscina') atualizaInterface();
  });
  if (RESPOSTAS[q.key]) mostraResultado(q);
}

// verde para o gabarito, vermelho para a resposta errada, e o gabarito sempre escrito no fim
function mostraResultado(q) {
  const z = D.quiz[q.key], letra = RESPOSTAS[q.key], certa = letra === z.gab, it = q.it;
  const card = document.getElementById('card');
  card.querySelectorAll('.alt').forEach(b => {
    const L = b.dataset.letra, estado = b.querySelector('.estado');
    b.disabled = true;
    if (L === z.gab) { b.classList.add('certa'); estado.textContent = L === letra ? 'Sua resposta · certa' : 'Gabarito'; }
    else if (L === letra) { b.classList.add('errada'); estado.textContent = 'Sua resposta'; }
    else b.classList.add('outra');
  });
  const uf = it.uf != null ? ` e ${fmt(it.uf)}% na UFRJ` : '';
  card.querySelector('.resultado').innerHTML = `
    <p class="veredito ${certa ? 'ok' : 'nao'}">${certa ? 'Você acertou!' : 'Não foi dessa vez.'}</p>
    <p class="gabarito">Gabarito: <b>${z.gab}</b>${certa ? '' : ` · você marcou ${letra}`}</p>
    <p class="nota">No Enade 2025, acertaram esta questão ${fmt(it.br)}% dos licenciandos de ${q.l} do Brasil, ${fmt(it.rj)}% no Rio de Janeiro${uf}.</p>
    <div class="dupla"><button type="button" data-refazer>Responder de novo</button><button type="button" data-dados>Ver os dados</button></div>
    ${navegacaoQuestoes()}`;
  card.querySelector('[data-refazer]').onclick = () => { delete RESPOSTAS[q.key]; mostraAlternativas(q); };
  card.querySelector('[data-dados]').onclick = () => mostraCard(it, q);
  ligaNavegacao(card);
  const fazer = document.querySelector('#questao [data-fazer]'); if (fazer) fazer.textContent = 'Ver a resposta';
}

// ================================================================ 9. A MÚSICA
// Uma música curta e alegre, tocada pelo próprio navegador (Web Audio), sem arquivo de som:
// marimba na melodia, arpejo, baixo e uma percussão leve, em Dó maior (Dó, Lá menor, Fá, Sol).
// Toca na tela de abertura e durante o passeio, e some devagar quando o passeio termina.
// Os navegadores só deixam tocar som depois de um clique ou de uma tecla: ela começa no
// primeiro clique da pessoa na página (ou no botão "Ligar a música").

const MUSICA = { ctx: null, mestre: null, eco: null, ruido: null, querida: true, tocando: false, passo: 0, proxima: 0, timer: null };
const COLCHEIA = 60 / 100 / 2; // 100 batidas por minuto
const ACORDES = [[48, 4], [45, 3], [41, 4], [43, 4], [48, 4], [45, 3], [41, 4], [43, 4]]; // nota grave (MIDI) e terça de cada compasso
// a melodia: [compasso, colcheia, nota MIDI, duração em colcheias]
const MELODIA = [
  [0, 0, 76, 2], [0, 2, 79, 2], [0, 4, 81, 1], [0, 5, 79, 1], [0, 6, 76, 2],
  [1, 0, 72, 2], [1, 2, 76, 1], [1, 3, 74, 1], [1, 4, 72, 2], [1, 6, 69, 2],
  [2, 0, 72, 3], [2, 3, 74, 1], [2, 4, 76, 2], [2, 6, 77, 2],
  [3, 0, 79, 2], [3, 2, 74, 2], [3, 4, 76, 1], [3, 5, 74, 1], [3, 6, 71, 2],
  [4, 0, 76, 1], [4, 1, 79, 1], [4, 2, 84, 2], [4, 4, 81, 2], [4, 6, 79, 2],
  [5, 0, 81, 2], [5, 2, 79, 1], [5, 3, 76, 1], [5, 4, 72, 2], [5, 6, 76, 2],
  [6, 0, 77, 2], [6, 2, 76, 2], [6, 4, 74, 2], [6, 6, 72, 2],
  [7, 0, 74, 2], [7, 2, 71, 2], [7, 4, 72, 4],
];
const MELODIA_NO_PASSO = {};
for (const [c, t, nota, dur] of MELODIA) MELODIA_NO_PASSO[c * 8 + t] = [nota, dur];

function preparaMusica() {
  const comeca = e => {
    if (e.target && e.target.closest && e.target.closest('#bt-musica')) return; // o botão cuida de si
    if (MUSICA.querida && ['carregando', 'abertura', 'tour'].includes(ESTADO)) tocaMusica();
  };
  document.addEventListener('pointerdown', comeca, true);
  document.addEventListener('keydown', comeca, true);
}

function alternaMusica() {
  if (MUSICA.tocando) { MUSICA.querida = false; paraMusica(0.6); }
  else { MUSICA.querida = true; tocaMusica(); }
}

function tocaMusica() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || MUSICA.tocando) return;
  try {
    if (!MUSICA.ctx) {
      const c = MUSICA.ctx = new AC();
      const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
      const filtro = c.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 6000; filtro.connect(comp);
      MUSICA.mestre = c.createGain(); MUSICA.mestre.gain.value = 0.0001; MUSICA.mestre.connect(filtro);
      // eco suave na melodia
      const atraso = c.createDelay(); atraso.delayTime.value = COLCHEIA * 3;
      const volta = c.createGain(); volta.gain.value = 0.3;
      const molhado = c.createGain(); molhado.gain.value = 0.22;
      MUSICA.eco = c.createGain(); MUSICA.eco.connect(atraso); atraso.connect(volta); volta.connect(atraso); atraso.connect(molhado); molhado.connect(MUSICA.mestre);
      // um segundo de ruído, para a percussão
      const n = c.sampleRate, buf = c.createBuffer(1, n, n), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      MUSICA.ruido = buf;
    }
    const c = MUSICA.ctx, t = c.currentTime;
    c.resume();
    MUSICA.mestre.gain.cancelScheduledValues(t);
    MUSICA.mestre.gain.setValueAtTime(0.0001, t);
    MUSICA.mestre.gain.exponentialRampToValueAtTime(0.65, t + 1.5);
    MUSICA.passo = 0; MUSICA.proxima = t + 0.12; MUSICA.tocando = true;
    clearInterval(MUSICA.timer);
    MUSICA.timer = setInterval(agendaMusica, 50);
  } catch (e) { console.warn('Sem música:', e); }
  atualizaBotaoMusica();
}

// some devagar (fade segundos) e depois desliga o som de vez
function paraMusica(fade = 2.5) {
  if (!MUSICA.tocando) return;
  MUSICA.tocando = false;
  const c = MUSICA.ctx, t = c.currentTime, g = MUSICA.mestre.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(Math.max(g.value, 0.0001), t); g.linearRampToValueAtTime(0, t + fade);
  setTimeout(() => { if (!MUSICA.tocando) { clearInterval(MUSICA.timer); c.suspend(); } }, fade * 1000 + 150);
  atualizaBotaoMusica();
}

function atualizaBotaoMusica() {
  const b = document.getElementById('bt-musica');
  if (!b) return;
  b.setAttribute('aria-pressed', MUSICA.tocando);
  b.querySelector('span').textContent = MUSICA.tocando ? 'Desligar a música' : 'Ligar a música';
}

// agenda as notas dos próximos 0,2 s (o relógio do áudio é mais preciso que o do desenho)
function agendaMusica() {
  const c = MUSICA.ctx;
  while (MUSICA.proxima < c.currentTime + 0.2) {
    tocaPasso(MUSICA.passo % 64, MUSICA.proxima);
    MUSICA.passo++; MUSICA.proxima += COLCHEIA;
  }
}

function tocaPasso(s, t) {
  const col = s % 8, [raiz, terca] = ACORDES[s >> 3];
  const m = MELODIA_NO_PASSO[s];
  if (m) nota(m[0], t, m[1] * COLCHEIA * 1.8, 'marimba');
  nota([raiz + 12, raiz + 12 + terca, raiz + 19, raiz + 24][[0, 2, 1, 2, 3, 2, 1, 2][col]], t, 0.3, 'arpejo');
  if (col === 0 || col === 4) { nota(raiz, t, 0.55, 'baixo'); bumbo(t); }
  if (col === 2 || col === 6) ruido(t, 0.12, 'bandpass', 1600, 0.07);
  if (col % 2 === 1) ruido(t, 0.05, 'highpass', 7000, 0.035);
}

const frequencia = m => 440 * Math.pow(2, (m - 69) / 12);
function envelope(g, t, vol, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function nota(m, t, dur, tipo) {
  const c = MUSICA.ctx, f = frequencia(m), vol = { marimba: 0.2, arpejo: 0.05, baixo: 0.15 }[tipo];
  const o = c.createOscillator(), g = c.createGain();
  o.type = tipo === 'marimba' ? 'sine' : 'triangle'; o.frequency.value = f;
  envelope(g, t, vol, dur);
  o.connect(g); g.connect(MUSICA.mestre);
  if (tipo === 'marimba') {
    g.connect(MUSICA.eco);
    const o2 = c.createOscillator(), g2 = c.createGain(); // o "toque" da marimba: um harmônico agudo e curto
    o2.frequency.value = f * 4; envelope(g2, t, vol * 0.22, 0.12);
    o2.connect(g2); g2.connect(MUSICA.mestre); o2.start(t); o2.stop(t + 0.15);
  }
  o.start(t); o.stop(t + dur + 0.05);
}
function bumbo(t) {
  const c = MUSICA.ctx, o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
  envelope(g, t, 0.22, 0.2);
  o.connect(g); g.connect(MUSICA.mestre); o.start(t); o.stop(t + 0.25);
}
function ruido(t, dur, tipo, freq, vol) {
  const c = MUSICA.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = MUSICA.ruido; f.type = tipo; f.frequency.value = freq;
  envelope(g, t, vol, dur);
  src.connect(f); f.connect(g); g.connect(MUSICA.mestre);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}

// ================================================================ 10. OS DADOS
// Inep, microdados do Enade das Licenciaturas 2025 (versão de 09/09/2026) e cadernos de prova e gabaritos do Tipo 1. Cursos presenciais; estudantes presentes com resultado válido na aplicação de 26/10/2025. Classificação das questões com gráfico pela pesquisadora.
const DADOS = {"fonte":"Inep, microdados do Enade das Licenciaturas 2025 (versão de 09/09/2026) e cadernos de prova e gabaritos do Tipo 1. Cursos presenciais; estudantes presentes com resultado válido na aplicação de 26/10/2025. Classificação das questões com gráfico pela pesquisadora.","cores":{"Ciências Biológicas":"#4FC43D","Matemática":"#DE513E","Geografia":"#3DA9DB","Física":"#F0C846","Letras – Inglês":"#A451DB","Química":"#44C4B8","Ciências Sociais":"#EE7AB4","Computação":"#8E9BFF","Educação Física":"#C8925A"},"licenciaturas":["Artes Visuais","Ciências Biológicas","Ciências Sociais","Computação","Educação Física","Filosofia","Física","Geografia","História","Letras – Inglês","Letras – Português","Letras – Português e Espanhol","Letras – Português e Inglês","Matemática","Música","Pedagogia","Química"],"gq":{"Ciências Biológicas":{"47":"conteúdo","48":"contexto","49":"contexto","50":"conteúdo","52":"conteúdo","66":"conteúdo","67":"conteúdo"},"Matemática":{"42":"uso do gráfico","43":"uso do gráfico","47":"uso do gráfico","48":"uso do gráfico","62":"conteúdo","64":"uso do gráfico","67":"conteúdo","70":"conteúdo","78":"conteúdo"},"Geografia":{"48":"conteúdo","49":"contexto","50":"desconsiderada pela TRI","64":"conteúdo","65":"conteúdo"},"Física":{"37":"contexto","38":"contexto","39":"contexto","56":"contexto","57":"contexto","68":"uso do gráfico","69":"contexto","70":"conteúdo","76":"uso do gráfico"},"Letras – Inglês":{"70":"conteúdo"},"Química":{"56":"conteúdo"},"Ciências Sociais":{"36":"contexto","37":"contexto","38":"contexto","70":"contexto"},"Computação":{"67":"anulada pelo Inep","68":"contexto"},"Educação Física":{"52":"contexto","53":"contexto"}},"mapas":["Geografia|51","Geografia|58","Geografia|59"],"stats":{"Ciências Biológicas":{"br":{"n":8150,"dif":9,"lo":-13.6,"hi":25.9,"nG":5},"rj":{"n":474,"dif":7.3,"lo":-16.2,"hi":25,"nG":5},"uf":{"n":125,"dif":6.5,"lo":-17.6,"hi":24.8,"nG":5},"tri":{"dif":-0.43,"p":0.28}},"Matemática":{"br":{"n":5461,"dif":-0.5,"lo":-9.4,"hi":9.1,"nG":9},"rj":{"n":433,"dif":2.5,"lo":-7.6,"hi":12.6,"nG":9},"uf":{"n":80,"dif":7.2,"lo":-4.2,"hi":18.4,"nG":9},"tri":{"dif":0.18,"p":0.58}},"Geografia":{"br":{"n":5044,"dif":9.2,"lo":3.7,"hi":14.7,"nG":3},"rj":{"n":569,"dif":6.3,"lo":0.4,"hi":12.4,"nG":3},"uf":{"n":73,"dif":10,"lo":2.8,"hi":17.5,"nG":3},"tri":{"dif":-0.47,"p":0.3}},"Física":{"br":{"n":2388,"dif":-3.7,"lo":-21.4,"hi":13,"nG":3},"rj":{"n":164,"dif":2.5,"lo":-14.9,"hi":18.2,"nG":3},"uf":{"n":38,"dif":8.4,"lo":-7,"hi":22.9,"nG":3},"tri":{"dif":0.28,"p":0.59}},"Letras – Inglês":{"br":{"n":1968,"dif":-15,"lo":-19.6,"hi":-10,"nG":1},"rj":{"n":59,"dif":-10.4,"lo":-23.5,"hi":2.3,"nG":1},"tri":{"dif":0.54,"p":0.39}},"Química":{"br":{"n":3227,"dif":-5.8,"lo":-10.4,"hi":-1.6,"nG":1},"rj":{"n":177,"dif":1.4,"lo":-6.3,"hi":9.7,"nG":1},"uf":{"n":27,"dif":-6.4,"lo":-22.9,"hi":9.5,"nG":1},"tri":{"dif":0.35,"p":0.6}}},"itens":[{"l":"Ciências Biológicas","q":47,"b":-1.531,"br":82.3,"rj":86.5,"uf":87.2,"cat":"E","t":"Gráfico de linhas","r":"Casos de toxoplasmose 2016–2022"},{"l":"Ciências Biológicas","q":50,"b":-0.736,"br":68.4,"rj":73.6,"uf":77.6,"cat":"E","t":"Gráfico linha e coluna","r":"Temperatura × desastres climáticos"},{"l":"Ciências Biológicas","q":52,"b":1.275,"br":19.4,"rj":19.6,"uf":20.8,"cat":"E","t":"Gráfico de linhas","r":"Malária por área especial"},{"l":"Ciências Biológicas","q":66,"b":-0.445,"br":59,"rj":63.3,"uf":67.2,"cat":"E","t":"Gráfico de dispersão","r":"Dispersão com regressão e intervalo de confiança"},{"l":"Ciências Biológicas","q":67,"b":-1.396,"br":75.5,"rj":78.9,"uf":80.8,"cat":"E","t":"Gráfico linha e coluna","r":"Casos graves × óbitos por faixa etária"},{"l":"Ciências Biológicas","q":31,"b":0.229,"br":45.3,"rj":48.9,"uf":55.2,"cat":"S"},{"l":"Ciências Biológicas","q":32,"b":0.949,"br":30.5,"rj":27.8,"uf":24.8,"cat":"S"},{"l":"Ciências Biológicas","q":33,"b":-2.244,"br":88,"rj":89.2,"uf":90.4,"cat":"S"},{"l":"Ciências Biológicas","q":34,"b":-0.726,"br":67.5,"rj":69,"uf":72,"cat":"S"},{"l":"Ciências Biológicas","q":35,"b":1.207,"br":26.5,"rj":35,"uf":37.6,"cat":"S"},{"l":"Ciências Biológicas","q":36,"b":-0.735,"br":62.3,"rj":73,"uf":76,"cat":"S"},{"l":"Ciências Biológicas","q":37,"b":0.242,"br":40.2,"rj":49.6,"uf":57.6,"cat":"S"},{"l":"Ciências Biológicas","q":38,"b":-1.888,"br":86.5,"rj":89.5,"uf":88,"cat":"S"},{"l":"Ciências Biológicas","q":39,"b":-0.852,"br":64.5,"rj":73.6,"uf":81.6,"cat":"S"},{"l":"Ciências Biológicas","q":40,"b":-1.33,"br":78.1,"rj":84.4,"uf":90.4,"cat":"S"},{"l":"Ciências Biológicas","q":41,"b":0.434,"br":40.1,"rj":42,"uf":45.6,"cat":"S"},{"l":"Ciências Biológicas","q":42,"b":-0.626,"br":61.3,"rj":63.5,"uf":64.8,"cat":"S"},{"l":"Ciências Biológicas","q":43,"b":-0.065,"br":51.5,"rj":54.2,"uf":52.8,"cat":"S"},{"l":"Ciências Biológicas","q":44,"b":-0.84,"br":66.6,"rj":72.6,"uf":82.4,"cat":"S"},{"l":"Ciências Biológicas","q":51,"b":-0.812,"br":64.8,"rj":69.8,"uf":76.8,"cat":"S"},{"l":"Ciências Biológicas","q":53,"b":-0.097,"br":53.5,"rj":52.3,"uf":53.6,"cat":"S"},{"l":"Ciências Biológicas","q":54,"b":0.386,"br":39,"rj":45.4,"uf":51.2,"cat":"S"},{"l":"Ciências Biológicas","q":55,"b":0.364,"br":44.5,"rj":51.7,"uf":63.2,"cat":"S"},{"l":"Ciências Biológicas","q":56,"b":-1.225,"br":74.8,"rj":76.2,"uf":78.4,"cat":"S"},{"l":"Ciências Biológicas","q":57,"b":0.739,"br":39.7,"rj":57.2,"uf":56,"cat":"S"},{"l":"Ciências Biológicas","q":58,"b":-0.254,"br":48,"rj":51.9,"uf":52,"cat":"S"},{"l":"Ciências Biológicas","q":59,"b":0.368,"br":40.9,"rj":52.1,"uf":55.2,"cat":"S"},{"l":"Ciências Biológicas","q":60,"b":0.445,"br":41.5,"rj":50.4,"uf":57.6,"cat":"S"},{"l":"Ciências Biológicas","q":61,"b":-0.584,"br":58,"rj":62.9,"uf":67.2,"cat":"S"},{"l":"Ciências Biológicas","q":62,"b":0.139,"br":48,"rj":51.1,"uf":51.2,"cat":"S"},{"l":"Ciências Biológicas","q":64,"b":-0.361,"br":58.8,"rj":69.4,"uf":72,"cat":"S"},{"l":"Ciências Biológicas","q":65,"b":0.862,"br":32.1,"rj":34.6,"uf":35.2,"cat":"S"},{"l":"Ciências Biológicas","q":68,"b":0.723,"br":33,"rj":32.9,"uf":32,"cat":"S"},{"l":"Ciências Biológicas","q":69,"b":1.094,"br":26.2,"rj":27.8,"uf":28.8,"cat":"S"},{"l":"Ciências Biológicas","q":70,"b":0.19,"br":45.9,"rj":47.9,"uf":48.8,"cat":"S"},{"l":"Ciências Biológicas","q":71,"b":-0.396,"br":54.6,"rj":58.4,"uf":60.8,"cat":"S"},{"l":"Ciências Biológicas","q":72,"b":-0.202,"br":54.5,"rj":66,"uf":68,"cat":"S"},{"l":"Ciências Biológicas","q":73,"b":0.244,"br":46.1,"rj":48.7,"uf":52,"cat":"S"},{"l":"Ciências Biológicas","q":74,"b":-0.937,"br":68.2,"rj":73,"uf":69.6,"cat":"S"},{"l":"Ciências Biológicas","q":75,"b":0.04,"br":44.6,"rj":52.7,"uf":52.8,"cat":"S"},{"l":"Ciências Biológicas","q":76,"b":0.448,"br":43.3,"rj":48.1,"uf":58.4,"cat":"S"},{"l":"Ciências Biológicas","q":77,"b":-0.919,"br":69.3,"rj":75.9,"uf":80,"cat":"S"},{"l":"Ciências Biológicas","q":78,"b":0.42,"br":35,"rj":39.7,"uf":41.6,"cat":"S"},{"l":"Ciências Biológicas","q":79,"b":0.67,"br":40.3,"rj":51.3,"uf":60,"cat":"S"},{"l":"Ciências Biológicas","q":80,"b":-0.605,"br":62.2,"rj":65.6,"uf":68.8,"cat":"S"},{"l":"Matemática","q":42,"b":-0.139,"br":57.4,"rj":65.4,"uf":75,"cat":"K","t":"Gráfico de dispersão","r":"Dispersão e ajuste de curva"},{"l":"Matemática","q":43,"b":0.835,"br":41.5,"rj":47.3,"uf":52.5,"cat":"K","t":"Gráfico linha e coluna","r":"Função com retângulos sob a curva"},{"l":"Matemática","q":47,"b":0.835,"br":37.3,"rj":45.5,"uf":66.2,"cat":"K","t":"Gráfico de dispersão","r":"Planos em 3D"},{"l":"Matemática","q":48,"b":0.556,"br":48.1,"rj":58.4,"uf":78.8,"cat":"K","t":"Gráfico de linhas","r":"Função trigonométrica"},{"l":"Matemática","q":62,"b":0.601,"br":42.9,"rj":60.3,"uf":81.2,"cat":"E","t":"Gráfico de dispersão","r":"Plano cartesiano com circunferências"},{"l":"Matemática","q":64,"b":1.351,"br":29.4,"rj":37.6,"uf":52.5,"cat":"K","t":"Gráfico de linhas","r":"Gráficos de funções"},{"l":"Matemática","q":67,"b":0.204,"br":49.4,"rj":57.5,"uf":68.8,"cat":"E","t":"Gráfico de dispersão","r":"Plano cartesiano com locais do bairro"},{"l":"Matemática","q":70,"b":-0.141,"br":63.9,"rj":73.9,"uf":80,"cat":"E","t":"Gráfico de dispersão","r":"Coordenadas em 3D"},{"l":"Matemática","q":78,"b":0.622,"br":41.5,"rj":46,"uf":57.5,"cat":"E","t":"Gráfico de linhas","r":"Modelo de lixo acumulado"},{"l":"Matemática","q":34,"b":1.778,"br":20,"rj":27.5,"uf":52.5,"cat":"S"},{"l":"Matemática","q":35,"b":-0.449,"br":61.9,"rj":71.8,"uf":75,"cat":"S"},{"l":"Matemática","q":36,"b":-0.877,"br":69.1,"rj":81.1,"uf":82.5,"cat":"S"},{"l":"Matemática","q":37,"b":1.083,"br":30.2,"rj":33.9,"uf":35,"cat":"S"},{"l":"Matemática","q":38,"b":0.736,"br":36.9,"rj":45.3,"uf":65,"cat":"S"},{"l":"Matemática","q":39,"b":-1.178,"br":78.8,"rj":84.8,"uf":83.8,"cat":"S"},{"l":"Matemática","q":40,"b":1.638,"br":20.7,"rj":21.5,"uf":26.2,"cat":"S"},{"l":"Matemática","q":41,"b":0.827,"br":33.9,"rj":32.6,"uf":26.2,"cat":"S"},{"l":"Matemática","q":46,"b":0.176,"br":50.6,"rj":52.9,"uf":66.2,"cat":"S"},{"l":"Matemática","q":49,"b":0.615,"br":37.6,"rj":45,"uf":53.8,"cat":"S"},{"l":"Matemática","q":50,"b":0.82,"br":33.1,"rj":37.9,"uf":46.2,"cat":"S"},{"l":"Matemática","q":51,"b":1.048,"br":34.9,"rj":46.2,"uf":58.8,"cat":"S"},{"l":"Matemática","q":52,"b":0.472,"br":44.2,"rj":51.3,"uf":63.7,"cat":"S"},{"l":"Matemática","q":53,"b":-0.196,"br":62.1,"rj":70,"uf":78.8,"cat":"S"},{"l":"Matemática","q":54,"b":0.486,"br":42.6,"rj":56.6,"uf":70,"cat":"S"},{"l":"Matemática","q":55,"b":-0.433,"br":69.3,"rj":79,"uf":87.5,"cat":"S"},{"l":"Matemática","q":56,"b":-0.667,"br":70.8,"rj":76,"uf":81.2,"cat":"S"},{"l":"Matemática","q":57,"b":1.019,"br":29.3,"rj":33.3,"uf":50,"cat":"S"},{"l":"Matemática","q":58,"b":-0.853,"br":69.4,"rj":79.2,"uf":88.8,"cat":"S"},{"l":"Matemática","q":60,"b":-0.068,"br":59,"rj":67.9,"uf":77.5,"cat":"S"},{"l":"Matemática","q":61,"b":-1.13,"br":74.2,"rj":76.2,"uf":75,"cat":"S"},{"l":"Matemática","q":63,"b":0.232,"br":49.3,"rj":53.6,"uf":67.5,"cat":"S"},{"l":"Matemática","q":65,"b":0.491,"br":46.3,"rj":54.3,"uf":63.7,"cat":"S"},{"l":"Matemática","q":66,"b":0.868,"br":31.1,"rj":32.6,"uf":47.5,"cat":"S"},{"l":"Matemática","q":68,"b":1.936,"br":16.4,"rj":20.1,"uf":32.5,"cat":"S"},{"l":"Matemática","q":69,"b":1.329,"br":21.9,"rj":24,"uf":20,"cat":"S"},{"l":"Matemática","q":73,"b":-1.173,"br":78.8,"rj":82,"uf":90,"cat":"S"},{"l":"Matemática","q":74,"b":0.305,"br":38.2,"rj":38.1,"uf":38.8,"cat":"S"},{"l":"Matemática","q":77,"b":1.163,"br":27.9,"rj":31.4,"uf":53.8,"cat":"S"},{"l":"Matemática","q":79,"b":0.447,"br":47.1,"rj":58.9,"uf":68.8,"cat":"S"},{"l":"Geografia","q":48,"b":-1.305,"br":74.8,"rj":79.6,"uf":89,"cat":"E","t":"Barras agrupadas","r":"Homicídios de mulheres negras por UF"},{"l":"Geografia","q":64,"b":-1.391,"br":74.9,"rj":76.8,"uf":91.8,"cat":"E","t":"Gráfico de setores e barras","r":"Conservação por bioma; área queimada"},{"l":"Geografia","q":65,"b":-1.53,"br":78.5,"rj":78.4,"uf":87.7,"cat":"E","t":"Gráfico de setores","r":"Conservação por bioma"},{"l":"Geografia","q":31,"b":-1.177,"br":76.1,"rj":85.4,"uf":91.8,"cat":"S"},{"l":"Geografia","q":32,"b":0.143,"br":44.7,"rj":47.3,"uf":54.8,"cat":"S"},{"l":"Geografia","q":33,"b":-0.928,"br":71.6,"rj":77.3,"uf":74,"cat":"S"},{"l":"Geografia","q":34,"b":-0.544,"br":61.5,"rj":67,"uf":78.1,"cat":"S"},{"l":"Geografia","q":35,"b":-1.936,"br":82.8,"rj":90.5,"uf":95.9,"cat":"S"},{"l":"Geografia","q":36,"b":-1.161,"br":70.1,"rj":81.2,"uf":93.2,"cat":"S"},{"l":"Geografia","q":37,"b":-1.511,"br":79.9,"rj":81.9,"uf":86.3,"cat":"S"},{"l":"Geografia","q":38,"b":-1.168,"br":72,"rj":74.3,"uf":89,"cat":"S"},{"l":"Geografia","q":39,"b":0.805,"br":30.2,"rj":34.3,"uf":41.1,"cat":"S"},{"l":"Geografia","q":40,"b":-0.735,"br":63.9,"rj":69.6,"uf":82.2,"cat":"S"},{"l":"Geografia","q":41,"b":-0.577,"br":61.2,"rj":68.9,"uf":80.8,"cat":"S"},{"l":"Geografia","q":42,"b":-0.398,"br":56.9,"rj":61.2,"uf":61.6,"cat":"S"},{"l":"Geografia","q":43,"b":-1.187,"br":71.2,"rj":77.9,"uf":79.5,"cat":"S"},{"l":"Geografia","q":44,"b":0.046,"br":50.7,"rj":56.2,"uf":65.8,"cat":"S"},{"l":"Geografia","q":45,"b":-2.381,"br":88.9,"rj":92.3,"uf":94.5,"cat":"S"},{"l":"Geografia","q":52,"b":-2.001,"br":85.7,"rj":90.5,"uf":94.5,"cat":"S"},{"l":"Geografia","q":53,"b":-1.883,"br":85.2,"rj":88.2,"uf":95.9,"cat":"S"},{"l":"Geografia","q":54,"b":-1.196,"br":74,"rj":77,"uf":89,"cat":"S"},{"l":"Geografia","q":55,"b":0.017,"br":48.6,"rj":58.9,"uf":74,"cat":"S"},{"l":"Geografia","q":56,"b":-1.287,"br":72.7,"rj":79.6,"uf":82.2,"cat":"S"},{"l":"Geografia","q":57,"b":-0.077,"br":52.1,"rj":58.7,"uf":69.9,"cat":"S"},{"l":"Geografia","q":63,"b":-0.892,"br":64.6,"rj":66.1,"uf":71.2,"cat":"S"},{"l":"Geografia","q":66,"b":-1.938,"br":88.4,"rj":92.4,"uf":93.2,"cat":"S"},{"l":"Geografia","q":68,"b":-1.407,"br":76.5,"rj":77.7,"uf":82.2,"cat":"S"},{"l":"Geografia","q":69,"b":-0.963,"br":72.3,"rj":82.6,"uf":89,"cat":"S"},{"l":"Geografia","q":71,"b":-1.082,"br":72.2,"rj":77.9,"uf":87.7,"cat":"S"},{"l":"Geografia","q":74,"b":-1.193,"br":70,"rj":77,"uf":89,"cat":"S"},{"l":"Geografia","q":75,"b":-0.21,"br":50.8,"rj":56.2,"uf":74,"cat":"S"},{"l":"Geografia","q":77,"b":-1.694,"br":78.8,"rj":83.8,"uf":86.3,"cat":"S"},{"l":"Geografia","q":78,"b":0.357,"br":41.8,"rj":41.3,"uf":47.9,"cat":"S"},{"l":"Geografia","q":79,"b":-0.398,"br":48.2,"rj":50.1,"uf":63,"cat":"S"},{"l":"Geografia","q":80,"b":-1.366,"br":75.5,"rj":80.3,"uf":87.7,"cat":"S"},{"l":"Física","q":68,"b":-1.082,"br":71.5,"rj":79.9,"uf":84.2,"cat":"K","t":"Dispersão e linhas","r":"Tracker: posição e velocidade"},{"l":"Física","q":70,"b":0.604,"br":35.9,"rj":48.2,"uf":68.4,"cat":"E","t":"Dispersão e linhas","r":"Tracker: posição e velocidade"},{"l":"Física","q":76,"b":-0.083,"br":53.3,"rj":74.4,"uf":86.8,"cat":"K","t":"Gráfico de linhas","r":"Reta de ajuste"},{"l":"Física","q":31,"b":-1.4,"br":76.8,"rj":86,"uf":94.7,"cat":"S"},{"l":"Física","q":32,"b":0.453,"br":42.2,"rj":51.2,"uf":50,"cat":"S"},{"l":"Física","q":33,"b":-0.156,"br":56.2,"rj":68.3,"uf":81.6,"cat":"S"},{"l":"Física","q":34,"b":0.455,"br":41.2,"rj":62.8,"uf":73.7,"cat":"S"},{"l":"Física","q":35,"b":-0.38,"br":53.1,"rj":57.3,"uf":68.4,"cat":"S"},{"l":"Física","q":36,"b":0.689,"br":34.4,"rj":31.7,"uf":18.4,"cat":"S"},{"l":"Física","q":40,"b":-1.911,"br":81.9,"rj":89,"uf":89.5,"cat":"S"},{"l":"Física","q":41,"b":-0.447,"br":55.8,"rj":64,"uf":63.2,"cat":"S"},{"l":"Física","q":42,"b":-0.772,"br":63,"rj":72,"uf":84.2,"cat":"S"},{"l":"Física","q":43,"b":-0.107,"br":50.7,"rj":64,"uf":68.4,"cat":"S"},{"l":"Física","q":44,"b":-0.004,"br":55.2,"rj":65.9,"uf":68.4,"cat":"S"},{"l":"Física","q":45,"b":-0.232,"br":54,"rj":61.6,"uf":71.1,"cat":"S"},{"l":"Física","q":46,"b":-0.48,"br":58.7,"rj":73.2,"uf":78.9,"cat":"S"},{"l":"Física","q":47,"b":-1.441,"br":73.7,"rj":83.5,"uf":92.1,"cat":"S"},{"l":"Física","q":48,"b":-0.592,"br":64.3,"rj":74.4,"uf":84.2,"cat":"S"},{"l":"Física","q":49,"b":-1.182,"br":70,"rj":69.5,"uf":76.3,"cat":"S"},{"l":"Física","q":50,"b":0.764,"br":32.9,"rj":27.4,"uf":31.6,"cat":"S"},{"l":"Física","q":51,"b":-1.265,"br":74.8,"rj":77.4,"uf":81.6,"cat":"S"},{"l":"Física","q":52,"b":-0.001,"br":44.7,"rj":57.9,"uf":63.2,"cat":"S"},{"l":"Física","q":60,"b":-1.48,"br":72.9,"rj":82.3,"uf":78.9,"cat":"S"},{"l":"Física","q":61,"b":-1.629,"br":80,"rj":88.4,"uf":89.5,"cat":"S"},{"l":"Física","q":62,"b":-1.288,"br":74.5,"rj":75,"uf":78.9,"cat":"S"},{"l":"Física","q":63,"b":-0.987,"br":67.9,"rj":72.6,"uf":76.3,"cat":"S"},{"l":"Física","q":64,"b":-0.055,"br":50.5,"rj":51.2,"uf":60.5,"cat":"S"},{"l":"Física","q":65,"b":-0.316,"br":55.3,"rj":65.2,"uf":68.4,"cat":"S"},{"l":"Física","q":66,"b":-1.472,"br":77,"rj":82.3,"uf":94.7,"cat":"S"},{"l":"Física","q":67,"b":-1.259,"br":72.8,"rj":84.8,"uf":89.5,"cat":"S"},{"l":"Física","q":71,"b":0.452,"br":34.2,"rj":38.4,"uf":47.4,"cat":"S"},{"l":"Física","q":72,"b":0.537,"br":38.7,"rj":45.7,"uf":60.5,"cat":"S"},{"l":"Física","q":73,"b":1.416,"br":20.6,"rj":21.3,"uf":18.4,"cat":"S"},{"l":"Física","q":74,"b":-0.701,"br":60.4,"rj":78.7,"uf":89.5,"cat":"S"},{"l":"Física","q":75,"b":0.677,"br":37.9,"rj":47,"uf":60.5,"cat":"S"},{"l":"Física","q":77,"b":-1.513,"br":73.2,"rj":84.8,"uf":89.5,"cat":"S"},{"l":"Física","q":78,"b":-0.249,"br":50.9,"rj":57.3,"uf":68.4,"cat":"S"},{"l":"Física","q":79,"b":-0.419,"br":53.7,"rj":63.4,"uf":76.3,"cat":"S"},{"l":"Física","q":80,"b":-0.416,"br":57.5,"rj":64.6,"uf":84.2,"cat":"S"},{"l":"Letras – Inglês","q":70,"b":0.459,"br":42.1,"rj":54.2,"cat":"E","t":"Gráfico de barras e setores","r":"Falantes por língua; línguas dos sites"},{"l":"Letras – Inglês","q":31,"b":-0.594,"br":64.6,"rj":78,"cat":"S"},{"l":"Letras – Inglês","q":32,"b":0.632,"br":38.5,"rj":40.7,"cat":"S"},{"l":"Letras – Inglês","q":33,"b":-0.478,"br":73.4,"rj":79.7,"cat":"S"},{"l":"Letras – Inglês","q":37,"b":0.266,"br":54,"rj":61,"cat":"S"},{"l":"Letras – Inglês","q":38,"b":0.129,"br":57.5,"rj":69.5,"cat":"S"},{"l":"Letras – Inglês","q":39,"b":-0.905,"br":72.8,"rj":76.3,"cat":"S"},{"l":"Letras – Inglês","q":40,"b":-1.153,"br":77.4,"rj":84.7,"cat":"S"},{"l":"Letras – Inglês","q":41,"b":-0.745,"br":69,"rj":67.8,"cat":"S"},{"l":"Letras – Inglês","q":42,"b":-0.467,"br":69.4,"rj":78,"cat":"S"},{"l":"Letras – Inglês","q":43,"b":-0.096,"br":56.1,"rj":62.7,"cat":"S"},{"l":"Letras – Inglês","q":44,"b":0.058,"br":55.8,"rj":62.7,"cat":"S"},{"l":"Letras – Inglês","q":45,"b":1.627,"br":23.9,"rj":40.7,"cat":"S"},{"l":"Letras – Inglês","q":46,"b":-0.465,"br":64.8,"rj":67.8,"cat":"S"},{"l":"Letras – Inglês","q":47,"b":-0.255,"br":64.5,"rj":72.9,"cat":"S"},{"l":"Letras – Inglês","q":48,"b":0.247,"br":51.4,"rj":57.6,"cat":"S"},{"l":"Letras – Inglês","q":49,"b":0.243,"br":50.6,"rj":67.8,"cat":"S"},{"l":"Letras – Inglês","q":50,"b":0.904,"br":34.5,"rj":32.2,"cat":"S"},{"l":"Letras – Inglês","q":51,"b":0.357,"br":47.2,"rj":52.5,"cat":"S"},{"l":"Letras – Inglês","q":52,"b":-0.737,"br":75.2,"rj":84.7,"cat":"S"},{"l":"Letras – Inglês","q":53,"b":0.127,"br":51.4,"rj":62.7,"cat":"S"},{"l":"Letras – Inglês","q":54,"b":-0.394,"br":65,"rj":74.6,"cat":"S"},{"l":"Letras – Inglês","q":55,"b":-0.188,"br":57.5,"rj":64.4,"cat":"S"},{"l":"Letras – Inglês","q":56,"b":-0.395,"br":62.1,"rj":69.5,"cat":"S"},{"l":"Letras – Inglês","q":57,"b":-0.368,"br":64.7,"rj":78,"cat":"S"},{"l":"Letras – Inglês","q":58,"b":-0.258,"br":59.8,"rj":66.1,"cat":"S"},{"l":"Letras – Inglês","q":59,"b":-0.019,"br":51.4,"rj":57.6,"cat":"S"},{"l":"Letras – Inglês","q":60,"b":-0.443,"br":64.3,"rj":71.2,"cat":"S"},{"l":"Letras – Inglês","q":61,"b":0.429,"br":48.8,"rj":55.9,"cat":"S"},{"l":"Letras – Inglês","q":62,"b":-0.702,"br":70.1,"rj":81.4,"cat":"S"},{"l":"Letras – Inglês","q":63,"b":-0.661,"br":66.8,"rj":72.9,"cat":"S"},{"l":"Letras – Inglês","q":64,"b":0.955,"br":39.9,"rj":44.1,"cat":"S"},{"l":"Letras – Inglês","q":65,"b":0.821,"br":35.2,"rj":40.7,"cat":"S"},{"l":"Letras – Inglês","q":66,"b":0.324,"br":47.7,"rj":55.9,"cat":"S"},{"l":"Letras – Inglês","q":67,"b":1.721,"br":18.8,"rj":25.4,"cat":"S"},{"l":"Letras – Inglês","q":68,"b":1.225,"br":26.4,"rj":33.9,"cat":"S"},{"l":"Letras – Inglês","q":69,"b":-0.295,"br":60.6,"rj":62.7,"cat":"S"},{"l":"Letras – Inglês","q":71,"b":-0.73,"br":72.4,"rj":79.7,"cat":"S"},{"l":"Letras – Inglês","q":72,"b":-0.735,"br":71.2,"rj":83.1,"cat":"S"},{"l":"Letras – Inglês","q":73,"b":-0.128,"br":51.1,"rj":54.2,"cat":"S"},{"l":"Letras – Inglês","q":74,"b":-0.113,"br":51.8,"rj":57.6,"cat":"S"},{"l":"Letras – Inglês","q":75,"b":0.378,"br":47,"rj":61,"cat":"S"},{"l":"Letras – Inglês","q":76,"b":-0.368,"br":67.4,"rj":74.6,"cat":"S"},{"l":"Letras – Inglês","q":77,"b":-0.822,"br":74.7,"rj":79.7,"cat":"S"},{"l":"Letras – Inglês","q":79,"b":0.016,"br":55.7,"rj":71.2,"cat":"S"},{"l":"Letras – Inglês","q":80,"b":-1.791,"br":86.8,"rj":91.5,"cat":"S"},{"l":"Química","q":56,"b":-0.186,"br":51.5,"rj":71.2,"uf":70.4,"cat":"E","t":"Gráfico de bolhas","r":"Gráfico de Ragone"},{"l":"Química","q":32,"b":-1.579,"br":74.6,"rj":83.1,"uf":77.8,"cat":"S"},{"l":"Química","q":33,"b":-1.129,"br":70.8,"rj":88.1,"uf":92.6,"cat":"S"},{"l":"Química","q":34,"b":0.202,"br":36.4,"rj":60.5,"uf":77.8,"cat":"S"},{"l":"Química","q":35,"b":-1.437,"br":74.8,"rj":84.7,"uf":88.9,"cat":"S"},{"l":"Química","q":36,"b":-1.866,"br":79.4,"rj":81.9,"uf":81.5,"cat":"S"},{"l":"Química","q":37,"b":-0.024,"br":47.4,"rj":65,"uf":77.8,"cat":"S"},{"l":"Química","q":38,"b":1.013,"br":28.1,"rj":24.9,"uf":48.1,"cat":"S"},{"l":"Química","q":39,"b":-1.537,"br":77,"rj":84.7,"uf":77.8,"cat":"S"},{"l":"Química","q":40,"b":-0.548,"br":56.3,"rj":65.5,"uf":74.1,"cat":"S"},{"l":"Química","q":41,"b":-0.827,"br":61.3,"rj":82.5,"uf":85.2,"cat":"S"},{"l":"Química","q":42,"b":-1.772,"br":81.1,"rj":87,"uf":85.2,"cat":"S"},{"l":"Química","q":43,"b":0.197,"br":42,"rj":51.4,"uf":51.9,"cat":"S"},{"l":"Química","q":44,"b":-0.365,"br":54.9,"rj":63.3,"uf":85.2,"cat":"S"},{"l":"Química","q":45,"b":-0.021,"br":48.4,"rj":64.4,"uf":59.3,"cat":"S"},{"l":"Química","q":46,"b":-1.746,"br":79,"rj":89.8,"uf":92.6,"cat":"S"},{"l":"Química","q":47,"b":0.213,"br":41.3,"rj":65.5,"uf":85.2,"cat":"S"},{"l":"Química","q":48,"b":-0.523,"br":58.4,"rj":74,"uf":70.4,"cat":"S"},{"l":"Química","q":49,"b":-0.491,"br":57.6,"rj":76.8,"uf":81.5,"cat":"S"},{"l":"Química","q":50,"b":-0.337,"br":52.6,"rj":63.3,"uf":74.1,"cat":"S"},{"l":"Química","q":51,"b":-0.329,"br":54.8,"rj":69.5,"uf":77.8,"cat":"S"},{"l":"Química","q":52,"b":-0.802,"br":63.4,"rj":75.7,"uf":92.6,"cat":"S"},{"l":"Química","q":53,"b":-0.109,"br":51.9,"rj":58.8,"uf":59.3,"cat":"S"},{"l":"Química","q":54,"b":-0.851,"br":64.7,"rj":68.4,"uf":74.1,"cat":"S"},{"l":"Química","q":55,"b":-0.465,"br":56.4,"rj":74.6,"uf":88.9,"cat":"S"},{"l":"Química","q":57,"b":-0.745,"br":64.5,"rj":80.2,"uf":85.2,"cat":"S"},{"l":"Química","q":59,"b":-0.493,"br":58.7,"rj":83.6,"uf":81.5,"cat":"S"},{"l":"Química","q":60,"b":-1.498,"br":76.4,"rj":88.1,"uf":100,"cat":"S"},{"l":"Química","q":61,"b":-0.807,"br":58.4,"rj":69.5,"uf":81.5,"cat":"S"},{"l":"Química","q":63,"b":-0.504,"br":55.3,"rj":70.6,"uf":81.5,"cat":"S"},{"l":"Química","q":64,"b":-0.518,"br":56.9,"rj":79.7,"uf":88.9,"cat":"S"},{"l":"Química","q":68,"b":-0.407,"br":57.6,"rj":66.1,"uf":59.3,"cat":"S"},{"l":"Química","q":71,"b":-1.621,"br":80.8,"rj":85.3,"uf":85.2,"cat":"S"},{"l":"Química","q":72,"b":-0.316,"br":53.5,"rj":68.4,"uf":77.8,"cat":"S"},{"l":"Química","q":73,"b":0.499,"br":38.9,"rj":44.1,"uf":59.3,"cat":"S"},{"l":"Química","q":74,"b":0.444,"br":37.6,"rj":50.3,"uf":51.9,"cat":"S"},{"l":"Química","q":75,"b":0.492,"br":43.1,"rj":39,"uf":33.3,"cat":"S"},{"l":"Química","q":76,"b":-0.115,"br":49.9,"rj":64.4,"uf":92.6,"cat":"S"},{"l":"Química","q":77,"b":-0.055,"br":49.6,"rj":61.6,"uf":81.5,"cat":"S"},{"l":"Química","q":78,"b":-1.541,"br":72.6,"rj":87.6,"uf":88.9,"cat":"S"},{"l":"Química","q":79,"b":0.404,"br":38.1,"rj":50.3,"uf":51.9,"cat":"S"},{"l":"Química","q":80,"b":0.028,"br":46.2,"rj":69.5,"uf":88.9,"cat":"S"},{"l":"Ciências Biológicas","q":48,"b":0.377,"br":44.0,"rj":43.9,"uf":48.0,"cat":"X","t":"Gráfico de linhas","r":"casos de toxoplasmose (texto-base das questões 47 a 49)"},{"l":"Ciências Biológicas","q":49,"b":-0.15,"br":49.5,"rj":45.6,"uf":43.2,"cat":"X","t":"Gráfico de linhas","r":"casos de toxoplasmose (texto-base das questões 47 a 49)"},{"l":"Física","q":37,"b":-0.683,"br":62.8,"rj":63.4,"uf":65.8,"cat":"X","t":"Mapa de calor","r":"faixas de temperatura, Show Your Stripes"},{"l":"Física","q":38,"b":0.222,"br":44.2,"rj":54.3,"uf":52.6,"cat":"X","t":"Mapa de calor","r":"faixas de temperatura, Show Your Stripes"},{"l":"Física","q":39,"b":-1.047,"br":69.3,"rj":76.2,"uf":81.6,"cat":"X","t":"Mapa de calor","r":"faixas de temperatura, Show Your Stripes"},{"l":"Física","q":56,"b":-1.465,"br":81.0,"rj":89.6,"uf":94.7,"cat":"X","t":"Gráfico de dispersão","r":"pontos medidos por videoanálise"},{"l":"Física","q":57,"b":-1.88,"br":81.8,"rj":89.0,"uf":92.1,"cat":"X","t":"Gráfico de dispersão","r":"pontos medidos por videoanálise"},{"l":"Física","q":69,"b":-0.689,"br":61.4,"rj":64.0,"uf":68.4,"cat":"X","t":"Gráficos de dispersão e de linhas","r":"Tracker: posição e velocidade"},{"l":"Ciências Sociais","q":31,"cat":"S","b":-1.421,"br":80.2,"rj":83.2,"uf":88.5},{"l":"Ciências Sociais","q":32,"cat":"S","b":-1.788,"br":81.3,"rj":85.8,"uf":100.0},{"l":"Ciências Sociais","q":33,"cat":"S","b":-1.081,"br":73.3,"rj":79.3,"uf":88.5},{"l":"Ciências Sociais","q":34,"cat":"S","b":-1.459,"br":78.6,"rj":84.9,"uf":84.6},{"l":"Ciências Sociais","q":35,"cat":"S","b":-1.457,"br":78.6,"rj":86.6,"uf":92.3},{"l":"Ciências Sociais","q":40,"cat":"S","b":-1.247,"br":78.7,"rj":80.6,"uf":92.3},{"l":"Ciências Sociais","q":41,"cat":"S","b":-1.374,"br":73.8,"rj":77.2,"uf":69.2},{"l":"Ciências Sociais","q":42,"cat":"S","b":-0.487,"br":59.2,"rj":65.1,"uf":76.9},{"l":"Ciências Sociais","q":43,"cat":"S","b":0.297,"br":45.6,"rj":41.8,"uf":61.5},{"l":"Ciências Sociais","q":44,"cat":"S","b":-1.347,"br":76.1,"rj":79.7,"uf":76.9},{"l":"Ciências Sociais","q":46,"cat":"S","b":-0.224,"br":61.8,"rj":67.2,"uf":61.5},{"l":"Ciências Sociais","q":47,"cat":"S","b":0.025,"br":47.1,"rj":54.7,"uf":50.0},{"l":"Ciências Sociais","q":48,"cat":"S","b":0.063,"br":45.8,"rj":41.4,"uf":50.0},{"l":"Ciências Sociais","q":49,"cat":"S","b":-0.414,"br":61.0,"rj":64.2,"uf":73.1},{"l":"Ciências Sociais","q":50,"cat":"S","b":-1.865,"br":81.8,"rj":81.0,"uf":84.6},{"l":"Ciências Sociais","q":51,"cat":"S","b":0.688,"br":33.3,"rj":37.1,"uf":50.0},{"l":"Ciências Sociais","q":52,"cat":"S","b":-0.171,"br":48.9,"rj":45.7,"uf":50.0},{"l":"Ciências Sociais","q":53,"cat":"S","b":-1.252,"br":77.9,"rj":84.1,"uf":88.5},{"l":"Ciências Sociais","q":54,"cat":"S","b":-2.148,"br":87.9,"rj":90.9,"uf":100.0},{"l":"Ciências Sociais","q":55,"cat":"S","b":-1.023,"br":68.4,"rj":71.1,"uf":69.2},{"l":"Ciências Sociais","q":56,"cat":"S","b":-1.899,"br":82.2,"rj":83.6,"uf":92.3},{"l":"Ciências Sociais","q":57,"cat":"S","b":-0.546,"br":62.5,"rj":65.5,"uf":69.2},{"l":"Ciências Sociais","q":58,"cat":"S","b":-2.613,"br":91.8,"rj":94.8,"uf":96.2},{"l":"Ciências Sociais","q":59,"cat":"S","b":0.647,"br":38.1,"rj":39.2,"uf":30.8},{"l":"Ciências Sociais","q":60,"cat":"S","b":-2.054,"br":89.9,"rj":92.2,"uf":92.3},{"l":"Ciências Sociais","q":61,"cat":"S","b":-1.121,"br":73.5,"rj":75.9,"uf":88.5},{"l":"Ciências Sociais","q":62,"cat":"S","b":-0.979,"br":70.1,"rj":78.9,"uf":84.6},{"l":"Ciências Sociais","q":63,"cat":"S","b":-1.599,"br":81.8,"rj":84.5,"uf":88.5},{"l":"Ciências Sociais","q":64,"cat":"S","b":-2.015,"br":88.7,"rj":89.2,"uf":88.5},{"l":"Ciências Sociais","q":65,"cat":"S","b":-1.744,"br":86.3,"rj":92.7,"uf":92.3},{"l":"Ciências Sociais","q":66,"cat":"S","b":0.123,"br":48.7,"rj":57.3,"uf":61.5},{"l":"Ciências Sociais","q":67,"cat":"S","b":-0.363,"br":61.0,"rj":61.6,"uf":53.8},{"l":"Ciências Sociais","q":68,"cat":"S","b":-1.722,"br":85.9,"rj":91.8,"uf":96.2},{"l":"Ciências Sociais","q":69,"cat":"S","b":-2.139,"br":89.1,"rj":92.7,"uf":92.3},{"l":"Ciências Sociais","q":71,"cat":"S","b":-0.669,"br":62.9,"rj":72.0,"uf":65.4},{"l":"Ciências Sociais","q":72,"cat":"S","b":-0.44,"br":60.5,"rj":65.1,"uf":57.7},{"l":"Ciências Sociais","q":74,"cat":"S","b":0.349,"br":43.3,"rj":40.1,"uf":53.8},{"l":"Ciências Sociais","q":75,"cat":"S","b":-0.734,"br":65.3,"rj":66.8,"uf":69.2},{"l":"Ciências Sociais","q":76,"cat":"S","b":-1.201,"br":80.1,"rj":85.8,"uf":88.5},{"l":"Ciências Sociais","q":77,"cat":"S","b":-1.753,"br":81.3,"rj":81.5,"uf":88.5},{"l":"Ciências Sociais","q":78,"cat":"S","b":-1.062,"br":63.4,"rj":70.7,"uf":76.9},{"l":"Ciências Sociais","q":79,"cat":"S","b":-1.365,"br":72.2,"rj":76.7,"uf":80.8},{"l":"Ciências Sociais","q":80,"cat":"S","b":-1.468,"br":77.3,"rj":81.0,"uf":80.8},{"l":"Ciências Sociais","q":36,"cat":"X","b":-1.991,"br":82.7,"rj":87.5,"uf":96.2,"t":"Gráficos de setores e de barras empilhadas","r":"proporção de mulheres por área; nível de instrução por cor/raça e sexo"},{"l":"Ciências Sociais","q":37,"cat":"X","b":-0.798,"br":69.5,"rj":76.3,"uf":80.8,"t":"Gráficos de setores e de barras empilhadas","r":"proporção de mulheres por área; nível de instrução por cor/raça e sexo"},{"l":"Ciências Sociais","q":38,"cat":"X","b":-0.229,"br":59.6,"rj":65.5,"uf":61.5,"t":"Gráficos de setores e de barras empilhadas","r":"proporção de mulheres por área; nível de instrução por cor/raça e sexo"},{"l":"Ciências Sociais","q":70,"cat":"X","b":1.097,"br":25.3,"rj":25.4,"uf":23.1,"t":"Gráfico de linhas","r":"dispositivos usados para acessar a internet (2015–2024)"},{"l":"Computação","q":31,"cat":"S","b":0.056,"br":46.1,"rj":40.9},{"l":"Computação","q":32,"cat":"S","b":-0.274,"br":51.4,"rj":40.9},{"l":"Computação","q":33,"cat":"S","b":-0.715,"br":62.7,"rj":72.7},{"l":"Computação","q":34,"cat":"S","b":-0.794,"br":74.0,"rj":65.9},{"l":"Computação","q":35,"cat":"S","b":0.766,"br":36.9,"rj":40.9},{"l":"Computação","q":36,"cat":"S","b":0.409,"br":45.3,"rj":40.9},{"l":"Computação","q":37,"cat":"S","b":0.138,"br":50.0,"rj":54.5},{"l":"Computação","q":38,"cat":"S","b":0.364,"br":47.8,"rj":54.5},{"l":"Computação","q":39,"cat":"S","b":0.284,"br":46.1,"rj":34.1},{"l":"Computação","q":40,"cat":"S","b":0.453,"br":36.8,"rj":29.5},{"l":"Computação","q":41,"cat":"S","b":-0.377,"br":55.9,"rj":50.0},{"l":"Computação","q":42,"cat":"S","b":-0.59,"br":66.4,"rj":59.1},{"l":"Computação","q":43,"cat":"S","b":1.324,"br":22.9,"rj":31.8},{"l":"Computação","q":45,"cat":"S","b":0.172,"br":48.8,"rj":52.3},{"l":"Computação","q":46,"cat":"S","b":0.233,"br":41.5,"rj":29.5},{"l":"Computação","q":47,"cat":"S","b":0.725,"br":32.1,"rj":31.8},{"l":"Computação","q":48,"cat":"S","b":-0.364,"br":56.9,"rj":50.0},{"l":"Computação","q":50,"cat":"S","b":0.329,"br":39.7,"rj":43.2},{"l":"Computação","q":51,"cat":"S","b":1.049,"br":28.2,"rj":34.1},{"l":"Computação","q":52,"cat":"S","b":0.725,"br":35.5,"rj":40.9},{"l":"Computação","q":53,"cat":"S","b":-1.334,"br":76.6,"rj":77.3},{"l":"Computação","q":54,"cat":"S","b":0.188,"br":44.9,"rj":45.5},{"l":"Computação","q":55,"cat":"S","b":2.178,"br":11.4,"rj":11.4},{"l":"Computação","q":56,"cat":"S","b":-0.349,"br":59.6,"rj":61.4},{"l":"Computação","q":57,"cat":"S","b":-0.636,"br":59.8,"rj":70.5},{"l":"Computação","q":58,"cat":"S","b":0.444,"br":39.7,"rj":45.5},{"l":"Computação","q":59,"cat":"S","b":-0.506,"br":55.1,"rj":56.8},{"l":"Computação","q":60,"cat":"S","b":-0.483,"br":57.7,"rj":56.8},{"l":"Computação","q":61,"cat":"S","b":0.475,"br":38.0,"rj":31.8},{"l":"Computação","q":63,"cat":"S","b":-1.609,"br":80.3,"rj":79.5},{"l":"Computação","q":64,"cat":"S","b":0.87,"br":29.1,"rj":29.5},{"l":"Computação","q":65,"cat":"S","b":1.083,"br":28.2,"rj":25.0},{"l":"Computação","q":66,"cat":"S","b":-0.102,"br":54.7,"rj":63.6},{"l":"Computação","q":69,"cat":"S","b":-1.338,"br":78.8,"rj":75.0},{"l":"Computação","q":70,"cat":"S","b":0.051,"br":49.9,"rj":40.9},{"l":"Computação","q":71,"cat":"S","b":0.986,"br":28.4,"rj":36.4},{"l":"Computação","q":72,"cat":"S","b":0.183,"br":49.9,"rj":72.7},{"l":"Computação","q":73,"cat":"S","b":0.422,"br":39.5,"rj":52.3},{"l":"Computação","q":74,"cat":"S","b":0.041,"br":44.4,"rj":52.3},{"l":"Computação","q":75,"cat":"S","b":-0.159,"br":47.2,"rj":61.4},{"l":"Computação","q":76,"cat":"S","b":-1.251,"br":72.0,"rj":84.1},{"l":"Computação","q":77,"cat":"S","b":-0.468,"br":56.2,"rj":43.2},{"l":"Computação","q":78,"cat":"S","b":0.305,"br":38.3,"rj":38.6},{"l":"Computação","q":79,"cat":"S","b":-0.879,"br":64.3,"rj":61.4},{"l":"Computação","q":80,"cat":"S","b":-1.087,"br":68.9,"rj":63.6},{"l":"Computação","q":68,"cat":"X","b":-0.799,"br":65.2,"rj":70.5,"t":"Barras empilhadas","r":"licenciados por modalidade (presencial × EaD)"},{"l":"Educação Física","q":31,"cat":"S","b":-0.878,"br":74.0,"rj":75.5,"uf":78.4},{"l":"Educação Física","q":32,"cat":"S","b":-1.55,"br":79.3,"rj":81.1,"uf":83.0},{"l":"Educação Física","q":33,"cat":"S","b":0.792,"br":35.3,"rj":37.2,"uf":37.9},{"l":"Educação Física","q":34,"cat":"S","b":0.829,"br":37.1,"rj":44.2,"uf":55.6},{"l":"Educação Física","q":35,"cat":"S","b":0.417,"br":41.2,"rj":39.1,"uf":33.3},{"l":"Educação Física","q":36,"cat":"S","b":1.292,"br":26.9,"rj":30.3,"uf":38.6},{"l":"Educação Física","q":37,"cat":"S","b":0.037,"br":47.8,"rj":46.4,"uf":53.6},{"l":"Educação Física","q":38,"cat":"S","b":0.104,"br":46.9,"rj":51.4,"uf":50.3},{"l":"Educação Física","q":39,"cat":"S","b":-0.032,"br":58.1,"rj":65.1,"uf":72.5},{"l":"Educação Física","q":43,"cat":"S","b":-0.967,"br":80.3,"rj":80.3,"uf":88.2},{"l":"Educação Física","q":44,"cat":"S","b":-0.476,"br":61.0,"rj":60.4,"uf":63.4},{"l":"Educação Física","q":45,"cat":"S","b":-0.313,"br":64.8,"rj":65.8,"uf":79.1},{"l":"Educação Física","q":46,"cat":"S","b":0.943,"br":34.2,"rj":34.5,"uf":41.8},{"l":"Educação Física","q":47,"cat":"S","b":-1.005,"br":74.8,"rj":75.9,"uf":80.4},{"l":"Educação Física","q":48,"cat":"S","b":-0.079,"br":57.5,"rj":59.7,"uf":68.6},{"l":"Educação Física","q":49,"cat":"S","b":0.834,"br":38.0,"rj":43.5,"uf":62.7},{"l":"Educação Física","q":51,"cat":"S","b":2.619,"br":9.9,"rj":10.7,"uf":15.0},{"l":"Educação Física","q":54,"cat":"S","b":-0.622,"br":66.5,"rj":67.2,"uf":71.2},{"l":"Educação Física","q":56,"cat":"S","b":-0.047,"br":56.0,"rj":54.9,"uf":68.0},{"l":"Educação Física","q":57,"cat":"S","b":-0.289,"br":62.7,"rj":63.4,"uf":73.9},{"l":"Educação Física","q":58,"cat":"S","b":-1.201,"br":73.6,"rj":72.6,"uf":75.8},{"l":"Educação Física","q":59,"cat":"S","b":-0.501,"br":70.4,"rj":70.1,"uf":85.6},{"l":"Educação Física","q":60,"cat":"S","b":-0.203,"br":65.6,"rj":69.9,"uf":80.4},{"l":"Educação Física","q":61,"cat":"S","b":-1.519,"br":83.1,"rj":81.6,"uf":86.3},{"l":"Educação Física","q":62,"cat":"S","b":1.583,"br":22.3,"rj":24.3,"uf":25.5},{"l":"Educação Física","q":63,"cat":"S","b":0.805,"br":37.0,"rj":41.2,"uf":51.0},{"l":"Educação Física","q":64,"cat":"S","b":-0.67,"br":64.2,"rj":67.5,"uf":69.9},{"l":"Educação Física","q":66,"cat":"S","b":0.955,"br":31.9,"rj":31.3,"uf":32.7},{"l":"Educação Física","q":67,"cat":"S","b":1.687,"br":19.8,"rj":19.6,"uf":24.2},{"l":"Educação Física","q":69,"cat":"S","b":1.725,"br":21.0,"rj":19.0,"uf":19.0},{"l":"Educação Física","q":70,"cat":"S","b":1.16,"br":30.3,"rj":29.1,"uf":35.9},{"l":"Educação Física","q":71,"cat":"S","b":0.621,"br":34.0,"rj":32.3,"uf":33.3},{"l":"Educação Física","q":72,"cat":"S","b":-0.35,"br":66.1,"rj":70.6,"uf":81.0},{"l":"Educação Física","q":73,"cat":"S","b":-0.32,"br":60.4,"rj":60.5,"uf":63.4},{"l":"Educação Física","q":74,"cat":"S","b":-2.21,"br":89.7,"rj":91.0,"uf":93.5},{"l":"Educação Física","q":75,"cat":"S","b":0.66,"br":38.3,"rj":43.0,"uf":42.5},{"l":"Educação Física","q":76,"cat":"S","b":-0.549,"br":63.6,"rj":65.3,"uf":77.8},{"l":"Educação Física","q":78,"cat":"S","b":0.465,"br":43.0,"rj":45.6,"uf":49.0},{"l":"Educação Física","q":52,"cat":"X","b":0.373,"br":32.4,"rj":32.5,"uf":34.0,"t":"Barras agrupadas","r":"nível de atividade física de estudantes e adultos"},{"l":"Educação Física","q":53,"cat":"X","b":-0.716,"br":69.7,"rj":70.7,"uf":66.0,"t":"Barras agrupadas","r":"nível de atividade física de estudantes e adultos"}]};

// As 22 questões com gráfico para resolver: a imagem do enunciado (na pasta "questoes"),
// as alternativas (transcritas do caderno de prova Tipo 1) e o gabarito (dos microdados do
// Inep, caderno 1).
DADOS.quiz = {"Ciências Biológicas|47":{"w":880,"h":1174,"alts":["sofreu baixo risco de contágio porque os casos notificados de toxoplasmose diminuíram a partir de 2021, ficando abaixo da média de casos/ano em 2022.","teve de se atentar para a higienização dos alimentos consumidos, uma vez que mais de 90% dos casos notificados ocorreram a partir de 2019.","sofreu baixo risco de contágio por se tratar de doença endêmica que vem apresentando diminuição de casos no norte do país.","teve de se atentar ao período vacinal de doenças similares à toxoplasmose, considerando que não há vacina específica para essa doença."],"gab":"B"},"Ciências Biológicas|50":{"w":880,"h":1625,"alts":["há uma tendência de crescimento dos indicadores do desenvolvimento científico-tecnológico, aquecimento global, degradação ambiental, riscos sociais e desastres climáticos.","os alertas mundiais da Eco-92 sobre o aquecimento global surtiram efeitos nos dados, diminuindo a temperatura e o número de desastres climáticos no ano de 1994.","o desenvolvimento científico-tecnológico se associa ao crescente uso de recursos naturais, como o madeireiro e o mineral, mas gera menor risco social por melhorar a qualidade de vida.","com base nos avanços científico-tecnológicos, as informações se globalizaram, gerando melhor qualidade no monitoramento dos dados sobre desastres climáticos, que é a causa principal no aumento dos indicadores."],"gab":"A"},"Ciências Biológicas|52":{"w":880,"h":661,"alts":["rurais, com distribuição de medicamento que inative o flagelo do protozoário.","indígenas, com distribuição de medicamento que inative o flagelo do protozoário.","rurais, com distribuição de medicamento que neutralize a produção de esporos do protozoário.","indígenas, com distribuição de medicamento que neutralize a produção de esporos do protozoário."],"gab":"D"},"Ciências Biológicas|66":{"w":880,"h":1358,"alts":["distribuição linear dos casos e a proposição de ações de sensibilização dos turistas nos primeiros quinze dias de janeiro.","aumento exponencial dos casos nos primeiros quinze dias de janeiro e a indicação de medidas profiláticas para esse período.","intervalo de confiança condizente com o ciclo reprodutivo dos vírus e a proposição para os estudantes da produção de modelos com a estrutura viral.","comportamento acentuado da curva a partir do décimo primeiro dia e a promoção de palestras de especialistas para conversar com a comunidade escolar."],"gab":"B"},"Ciências Biológicas|67":{"w":880,"h":657,"alts":["Observar criticamente os grupos de pessoas inclusas no perfil de risco.","Realizar o rastreamento da doença em áreas específicas com base em critérios socioeconômicos.","Investigar a relação entre a faixa etária dos pacientes, a ocorrência de casos graves e os óbitos por dengue.","Explorar o perfil da doença a fim de divulgar a menor gravidade para idades abaixo de 30 anos."],"gab":"C"},"Física|68":{"w":880,"h":1120,"alts":["A aceleração registrada apenas na direção vertical, evidenciada pelos gráficos, indica que o deslocamento da bolinha resulta da ação conjunta das forças nas duas direções do movimento.","A separação dos gráficos das componentes das velocidades sugere que os movimentos possuem causas distintas, mas se influenciam mutuamente ao longo da trajetória no modelo ideal.","A análise dos gráficos de posição e velocidade em função do tempo sugere que a trajetória curva resulta de dois movimentos: uniforme na direção horizontal e uniformemente variado na direção vertical.","A decomposição da velocidade inicial nas direções horizontal e vertical, feita por funções trigonométricas, mostra que a orientação do vetor inicial é a causa da variação das duas componentes."],"gab":"C"},"Física|70":{"w":880,"h":1112,"alts":["A velocidade no ponto mais alto da trajetória é nula.","O alcance é ampliado com o aumento do ângulo.","O tempo de voo é determinado pela componente vertical da velocidade.","A trajetória de voo é determinado pela componente horizontal da velocidade."],"gab":"C"},"Física|76":{"w":880,"h":9,"alts":["frequência de vibração, cujo valor é 10 Hz.","tensão, cujo valor é 2,0 N.","comprimento de onda, cujo valor é 4 m.","densidade linear, cujo valor é 0,01 kg/m."],"gab":"D"},"Geografia|48":{"w":880,"h":1174,"alts":["da identidade cultural e da vulnerabilidade das minorias.","do apagamento histórico e da inserção profissional feminina.","do racismo estrutural e da fragilidade de políticas públicas.","da violação de direitos e da demarcação de terras originárias."],"gab":"C"},"Geografia|64":{"w":880,"h":1089,"alts":["Caatinga: agricultura familiar, implantação de brigadas de fogo, demarcação de territórios indígenas, seleção do desmatamento e coleta de materiais inflamáveis.","Mata Atlântica: agricultura de sequeiro, combate ao fogo, controle ambiental, diagnóstico do desmatamento e reciclagem de materiais inflamáveis.","Amazônia: agricultura hidropônica, alerta sobre fogo, intervenção ambiental, informação sobre desmatamento, classificação de materiais inflamáveis.","Cerrado: agricultura sustentável, manejo integrado do fogo, educação ambiental, controle do desmatamento e controle de materiais inflamáveis."],"gab":"D"},"Geografia|65":{"w":880,"h":1149,"alts":["Pantanal e Amazônia: exploração pela pecuária intensiva e grandes áreas de exploração mineral.","Pampas e Cerrado: expropriação de terras indígenas e produção em lavouras intensivas.","Caatinga e Pampas: plantação de cana-de-açúcar e pecuária intensivas.","Mata Atlântica e Cerrado: exploração econômica secular e número elevado de queimadas."],"gab":"D"},"Letras – Inglês|70":{"w":880,"h":998,"alts":["Learning about different cultural heritages, both material and immaterial, disseminated in the English language aiming to exercise enjoyment and expand perspectives.","Using new technologies, with new languages and modes of interaction, to research, select, share, position oneself and produce meanings in literacy practices in the English language.","Identifying one's own place and that of others in a multilingual and multicultural world, reflecting critically on how learning the English language contributes to the insertion of individuals in the globalized world.","Communicating in English, through the varied uses of languages in printed or digital media, recognizing it as a tool for accessing knowledge, expanding perspectives and possibilities for understanding the values and interests of other cultures."],"gab":"C"},"Matemática|42":{"w":880,"h":1494,"alts":["Uma função exponencial, da forma <i>y</i> = <i>ae</i><sup><i>bt</i></sup>, em que <i>a</i> &gt; 0 e <i>b</i> &lt; 0.","Uma função exponencial, da forma <i>y</i> = <i>ae</i><sup><i>bt</i></sup>, em que <i>a</i> &gt; 0 e <i>b</i> &gt; 0.","Uma função de 2º grau da forma <i>y</i> = <i>at</i><sup>2</sup>, em que <i>a</i> &gt; 0.","Uma função de 2º grau da forma <i>y</i> = <i>at</i><sup>2</sup>, em que <i>a</i> &lt; 0."],"gab":"B"},"Matemática|43":{"w":880,"h":811,"alts":["A soma truncada ∑<sub><i>i</i>=1</sub><sup><i>n</i></sup> [sen(2<i>i</i>/<i>n</i>) ÷ (2<i>i</i>/<i>n</i>)] · 2/<i>n</i> fica tão próxima de 1,6054 quanto for prescrito, desde que, para isso, o módulo de <i>x</i> fique tão próximo de 0 quanto necessário.","A soma truncada ∑<sub><i>i</i>=1</sub><sup><i>n</i></sup> [sen(2<i>i</i>/<i>n</i>) ÷ (2<i>i</i>/<i>n</i>)] · 2/<i>n</i> fica tão próxima de 1,6054 quanto for prescrito, desde que, para isso, <i>n</i> fique suficientemente grande.","O valor da função <i>f</i>(<i>x</i>) = sen <i>x</i> / <i>x</i> fica tão próximo de 1 quanto for prescrito, desde que, para isso, <i>x</i> fique tão próximo de 0 quanto necessário.","Para todo <i>r</i> &gt; 0, existe N ∈ ℕ tal que o valor 1,6054 pertence ao intervalo de centro ∑<sub><i>i</i>=1</sub><sup><i>n</i></sup> [sen(2<i>i</i>/<i>n</i>) ÷ (2<i>i</i>/<i>n</i>)] · 2/<i>n</i> e raio <i>r</i>, para todo <i>n</i> &gt; N."],"gab":"B"},"Matemática|47":{"w":880,"h":1584,"alts":["Não é possível, pois geometricamente existe a reta de interseção dos dois planos indicando que o sistema de equações é possível, porém indeterminado.","É possível, pois geometricamente existe a reta de interseção dos dois planos indicando que o sistema de equações é possível e determinado.","É possível, pois geometricamente existe a reta de interseção dos dois planos indicando que o sistema de equações é possível, porém indeterminado.","Não é possível, pois geometricamente existe a reta de interseção dos dois planos indicando que o sistema de equações é possível e determinado."],"gab":"A"},"Matemática|48":{"w":880,"h":390,"alts":["<i>f</i> : ℝ → ℝ dada por <i>f</i>(<i>x</i>) = cos(<i>x</i>) − sen(<i>x</i>)","<i>f</i> : ℝ → ℝ dada por <i>f</i>(<i>x</i>) = sen(<i>x</i>) / cos(<i>x</i>)","<i>f</i> : ℝ → ℝ dada por <i>f</i>(<i>x</i>) = cos(<i>x</i>) · sen(<i>x</i>)","<i>f</i> : ℝ → ℝ dada por <i>f</i>(<i>x</i>) = sen(<i>x</i>) + cos(<i>x</i>)"],"gab":"D"},"Matemática|62":{"w":880,"h":778,"alts":["<span class=\"sistema\">(<i>x</i> + 300)<sup>2</sup> + (<i>y</i> − 300)<sup>2</sup> = (447,2)<sup>2</sup><br>(<i>x</i> − 300)<sup>2</sup> + (<i>y</i> − 300)<sup>2</sup> = (282,8)<sup>2</sup><br>(<i>x</i> − 500)<sup>2</sup> + (<i>y</i> + 200)<sup>2</sup> = (500)<sup>2</sup></span>","<span class=\"sistema\">(<i>x</i> − 300)<sup>2</sup> + (<i>y</i> − 300)<sup>2</sup> = (447,2)<sup>2</sup><br>(<i>x</i> − 300)<sup>2</sup> + (<i>y</i> − 300)<sup>2</sup> = (282,8)<sup>2</sup><br>(<i>x</i> − 500)<sup>2</sup> + (<i>y</i> − 200)<sup>2</sup> = (500)<sup>2</sup></span>","<span class=\"sistema\">(<i>x</i> + 300)<sup>2</sup> − (<i>y</i> − 300)<sup>2</sup> = (447,2)<sup>2</sup><br>(<i>x</i> − 300)<sup>2</sup> − (<i>y</i> − 300)<sup>2</sup> = (282,8)<sup>2</sup><br>(<i>x</i> − 500)<sup>2</sup> − (<i>y</i> + 200)<sup>2</sup> = (500)<sup>2</sup></span>","<span class=\"sistema\">(<i>x</i> + 300)<sup>2</sup> + (<i>y</i> − 300)<sup>2</sup> = 447,2<br>(<i>x</i> − 300)<sup>2</sup> + (<i>y</i> − 300)<sup>2</sup> = 282,8<br>(<i>x</i> − 500)<sup>2</sup> + (<i>y</i> + 200)<sup>2</sup> = 500</span>"],"gab":"A"},"Matemática|64":{"w":880,"h":559,"alts":["uma função contínua em [<i>a</i>, <i>b</i>] com <i>f</i>(<i>a</i>) · <i>f</i>(<i>b</i>) &gt; 0 tem pelo menos uma raiz real no intervalo [<i>a</i>, <i>b</i>].","uma função contínua em [<i>a</i>, <i>b</i>] com <i>f</i>(<i>a</i>) · <i>f</i>(<i>b</i>) &lt; 0 tem mais de uma raiz real no intervalo [<i>a</i>, <i>b</i>].","uma função contínua em [<i>a</i>, <i>b</i>] com <i>f</i>(<i>a</i>) · <i>f</i>(<i>b</i>) &gt; 0 tem mais de uma raiz real no intervalo [<i>a</i>, <i>b</i>].","uma função contínua em [<i>a</i>, <i>b</i>] com <i>f</i>(<i>a</i>) · <i>f</i>(<i>b</i>) &lt; 0 tem pelo menos uma raiz real no intervalo [<i>a</i>, <i>b</i>]."],"gab":"D"},"Matemática|67":{"w":880,"h":649,"alts":["Distância Casa-Tia, mais distância Tia-Escola, mais distância Escola-Tia, mais distância Tia-Casa.","Distância Casa-Mercadinho, mais distância Mercadinho-Escola, mais distância Escola-Mercadinho, mais distância Mercadinho-Casa.","Distância Casa-Padaria, mais distância Padaria-Escola, mais distância Escola-Padaria, mais distância Padaria-Casa.","Distância Casa-Vovó, mais distância Vovó-Escola, mais distância Escola-Vovó, mais distância Vovó-Casa."],"gab":"D"},"Matemática|70":{"w":880,"h":754,"alts":["A e B.","C e D.","A e C.","B e D."],"gab":"B"},"Matemática|78":{"w":880,"h":710,"alts":["Aproximadamente 60% do consumo diário.","Aproximadamente 40% do consumo diário.","No máximo 25% do consumo diário.","No máximo 20% do consumo diário."],"gab":"B"},"Química|56":{"w":880,"h":681,"alts":["baterias de Li-íon, uma vez que têm uma relação de energia específica e potência específica apreciável, considerando a baixa densidade do elemento lítio. Para chegar a essa conclusão, a professora deve explicar o gráfico para os estudantes.","células a combustível, uma vez que utilizam materiais com alta energia específica, como gás H<sub>2</sub>, em sistemas capazes de produzir energia por longos períodos. Para chegar a essa conclusão, a professora explica o gráfico para os estudantes.","baterias de Li-íon, que têm uma relação de energia específica e potência específica apreciável, considerando a baixa densidade do elemento lítio. Para chegar a essa conclusão, a professora solicita que os estudantes analisem o gráfico em grupo.","baterias de Pb, que têm uma energia específica alta e baixa potência específica, o que pode ser superada com o uso de várias unidades de baterias no veículo. Para chegar a essa conclusão, a professora solicita que os estudantes analisem o gráfico em grupo."],"gab":"C"}};
