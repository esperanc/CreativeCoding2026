const G = 980;
const RIM_Y = -305;
const RIM_R = 23;
const RIM_TUBE = 1.2;
const BALL_R = 12;
const BB_Z = -38;
const BB_W = 183, BB_H = 107, BB_BOTTOM = -290;
const E_TABELA = 0.65;
const BASELINE_Z = -160;
const SIDELINE_X = 750;
const MEIO_Z = 1270;
const CESTA_B = 2 * MEIO_Z;
const FUNDO_B = CESTA_B - BASELINE_Z;
const R3 = 675, X3 = 660;
const LANCE_Z = BASELINE_Z + 580;
const BRACO_BOLA = 65 + BALL_R * 0.8;

const ARQ_X = 1000, ARQ_Z = 520, PROF = 80, DEGRAU = 44, FILEIRAS = 11;
const PISO_X = 1000, PISO_Z0 = -ARQ_Z, PISO_Z1 = CESTA_B + ARQ_Z;

const GRENA = [122, 18, 46];
const VERDE = [0, 104, 71];
const BRANCO = [245, 245, 245];
const VERMELHO = [200, 16, 46];
const PRETO = [24, 24, 26];

const DURACAO_QUARTO = 120;
const DURACAO_PRORROGACAO = 60;

const TIMES = {
  flu: {
    sigla: 'FLU', nome: 'FLUMINENSE', css: '#7a122e', css2: '#006847',
    calcao: BRANCO, meiao: BRANCO, tenis: VERDE,
    mangaE: GRENA, mangaD: VERDE, borda: GRENA, acessorio: VERDE,
    elenco: [
      { nome: 'RIVELINO', hab: { tiro: 1.22, final: 1.0, lance: 1.08, defesa: 0.95 }, pele: [150, 100, 70], cabelo: [30, 20, 15], estilo: 'curto', escala: 1.0 },
      { nome: 'ASSIS', hab: { tiro: 1.14, final: 0.95, lance: 1.12, defesa: 0.95 }, pele: [236, 196, 160], cabelo: [205, 165, 85], estilo: 'curto', escala: 0.94 },
      { nome: 'ROMERITO', hab: { tiro: 1.1, final: 1.06, lance: 1.0, defesa: 1.0 }, pele: [92, 58, 38], cabelo: [18, 14, 10], estilo: 'black', escala: 1.07 },
      { nome: 'FRED', hab: { tiro: 1.02, final: 1.22, lance: 0.98, defesa: 1.05 }, pele: [205, 155, 115], cabelo: null, estilo: 'careca', escala: 0.98 },
      { nome: 'WASHINGTON', hab: { tiro: 0.94, final: 1.22, lance: 0.92, defesa: 1.18 }, pele: [125, 82, 55], cabelo: [25, 18, 12], estilo: 'moicano', escala: 1.12 },
    ],
  },
  fla: {
    sigla: 'FLA', nome: 'FLAMENGO', css: '#c8102e', css2: '#18181a',
    calcao: PRETO, meiao: PRETO, tenis: PRETO,
    mangaE: VERMELHO, mangaD: PRETO, borda: PRETO, acessorio: VERMELHO,
    elenco: [
      { nome: 'ZICO', hab: { tiro: 1.1, final: 1.0, lance: 1.06, defesa: 0.92 }, pele: [110, 72, 48], cabelo: [20, 15, 10], estilo: 'curto', escala: 1.02 },
      { nome: 'JÚNIOR', hab: { tiro: 0.98, final: 1.0, lance: 0.95, defesa: 1.05 }, pele: [228, 188, 150], cabelo: [70, 45, 25], estilo: 'curto', escala: 0.96 },
      { nome: 'LEANDRO', hab: { tiro: 0.92, final: 0.95, lance: 0.95, defesa: 1.0 }, pele: [80, 52, 35], cabelo: [15, 12, 10], estilo: 'black', escala: 1.09 },
      { nome: 'ADÍLIO', hab: { tiro: 1.0, final: 0.9, lance: 1.0, defesa: 0.95 }, pele: [190, 140, 100], cabelo: [30, 22, 15], estilo: 'moicano', escala: 0.99 },
      { nome: 'ROMÁRIO', hab: { tiro: 0.86, final: 1.12, lance: 0.88, defesa: 0.95 }, pele: [140, 95, 65], cabelo: null, estilo: 'careca', escala: 1.11 },
    ],
  },
};

const ARBITROS = [
  { nome: '', hab: { tiro: 1, final: 1, lance: 1, defesa: 1 }, pele: [205, 160, 125], cabelo: [110, 110, 110], estilo: 'curto', escala: 0.97 },
  { nome: '', hab: { tiro: 1, final: 1, lance: 1, defesa: 1 }, pele: [120, 80, 55], cabelo: null, estilo: 'careca', escala: 1.0 },
];

const JOGADAS = [
  { nome: 'Arremesso de média distância', montar: jogadaArremesso },
  { nome: 'Bola de três', montar: jogadaTres },
  { nome: 'Step back de três', montar: jogadaStepBack },
  { nome: 'Fade away', montar: jogadaFadeAway },
  { nome: 'Passe e arremesso', montar: jogadaPasseArremesso },
  { nome: 'Troca de passes', montar: jogadaTrocaPasses },
  { nome: 'Infiltração e bandeja', montar: jogadaBandeja },
  { nome: 'Bandeja de força', montar: jogadaBandejaForca },
  { nome: 'Euro step', montar: jogadaEuroStep },
  { nome: 'Enterrada', montar: jogadaEnterrada },
  { nome: 'Pick and roll', montar: jogadaPickAndRoll },
  { nome: 'Ponte aérea', montar: jogadaPonteAerea },
];

const JOGADAS_REPLAY = [jogadaTres, jogadaStepBack, jogadaFadeAway, jogadaBandejaForca, jogadaEuroStep, jogadaEnterrada, jogadaPonteAerea];

let equipes = { flu: [], fla: [] };
let todos = [], arbitros = [], pessoas = [];
let ball = {
  x: 0, y: -BALL_R, z: MEIO_Z,
  vx: 0, vy: 0, vz: 0,
  spin: 0, axis: [1, 0, 0], fase: 0,
  modo: 'parada', dono: null,
  passe: null, lance: null, ultimoPasse: null,
  bounces: 0, tocou: false, chao: false,
};
let ataque = 'flu';
let cestaDe = { flu: 'A', fla: 'B' };
let refB = false, refDesenho = false;
let relogio = 0;
let jogada = null;
let saco = [];
let ocupados = [];
let marcou = false;
let placar = { flu: 0, fla: 0 };
let quarto = 1, tempoQuarto = DURACAO_QUARTO, tempo24 = 24;
let relogioCorrendo = false, fimPendente = false, encerrarEm = null;
let faseJogo = 'jogo', tFase = 0, durIntervalo = 6, posseTip = 'flu', vencedor = null;
let rebote = null;
let destaque = null, replay = null, gravacao = [], ultimoReplay = -100;
let pausado = false;
let rede = { A: -100, B: -100 };
let euforia = { flu: 0, fla: 0 }, tristeza = { flu: 0, fla: 0 };

let camCorte = true, camAtual = null, camLivre = false, tremores = [];
let primeiraJogada = false, lanceGarantido = false;
let UNI = {}, chaoImg, ledImg, bandeiraImg = {}, telaoG, telaoImg, telaoCache = '';
let geoArquibancada, geoTorcida = {}, bandeiras = [], filaTorcida = [];
let el = {}, cacheHud = {}, msgAte = 0, avisoAte = 0;
let agendados = [];

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  ajustarPerspectiva();
  textureMode(NORMAL);
  criarTexturas();
  criarArena();
  criarTimes();
  criarHud();
  novoJogo();
}

function ajustarPerspectiva() {
  perspective(camAtual ? camAtual.fov : 0.6, width / height, 5, 30000);
}

function draw() {
  if (filaTorcida.length) filaTorcida.shift()();
  const dtReal = min(deltaTime / 1000, 0.05);
  if (!pausado) {
    if (replay) {
      atualizarReplay(dtReal);
    } else {
      relogio += dtReal;
      atualizarJogo(dtReal);
      gravar();
    }
  }
  atualizarCamera(dtReal);

  background(9, 11, 17);
  ambientLight(105);
  directionalLight(255, 248, 235, 0.25, 1, -0.35);
  pointLight(255, 235, 210, 0, -1700, MEIO_Z);

  desenharArena();
  desenharQuadra();
  desenharCesta(false);
  desenharCesta(true);
  push();
  if (refDesenho) {
    translate(0, 0, CESTA_B);
    rotateY(PI);
  }
  for (const p of pessoas) desenharJogador(p);
  desenharBola();
  pop();

  atualizarHud();
}

function tReal() { return millis() / 1000; }
function agora() { return relogio; }
function outro(t) { return t === 'flu' ? 'fla' : 'flu'; }
function sigla(t) { return TIMES[t].sigla; }
function distH(a, b) { return sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2); }
function maisPerto(lista, p) { return lista.reduce((m, j) => (distH(j, p) < distH(m, p) ? j : m)); }
function maisAlto(lista) { return lista.reduce((m, j) => (j.escala > m.escala ? j : m)); }
function mundo(x, y, z, flag = refDesenho) { return flag ? { x: -x, y, z: CESTA_B - z } : { x, y, z }; }
function easeInOut(x) { return x < 0.5 ? 2 * x * x : 1 - pow(-2 * x + 2, 2) / 2; }

function novasStats() { return { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0 }; }

function criarJogador(info, time, idx) {
  return {
    ...info, time, idx,
    x: 0, z: 400, angle: PI,
    alvo: null, destino: null, vel: 450, foco: null, manual: false,
    passada: 0, mov: 0,
    bracoE: 0.3, bracoD: 0.3, agacha: 0, salto: 0, incl: 0, abre: 0,
    recup: null, festa: null, festaPendente: false, pulo: null, acao: null, sinal: -10,
    marca: null, stats: novasStats(),
    ...(time === 'arb' ? {} : criarCamisas(info.nome, time)),
  };
}

function criarTimes() {
  equipes.flu = TIMES.flu.elenco.map((info, i) => criarJogador(info, 'flu', i));
  equipes.fla = TIMES.fla.elenco.map((info, i) => criarJogador(info, 'fla', i));
  for (let i = 0; i < 5; i++) {
    equipes.flu[i].marca = equipes.fla[i];
    equipes.fla[i].marca = equipes.flu[i];
  }
  todos = [...equipes.flu, ...equipes.fla];
  arbitros = ARBITROS.map((info, i) => criarJogador(info, 'arb', i));
  pessoas = [...todos, ...arbitros];
}

function novoJogo() {
  placar = { flu: 0, fla: 0 };
  quarto = 1;
  tempoQuarto = DURACAO_QUARTO;
  tempo24 = 24;
  relogioCorrendo = false;
  fimPendente = false;
  encerrarEm = null;
  agendados = [];
  cestaDe = { flu: 'A', fla: 'B' };
  ataque = 'flu';
  refB = refDesenho = false;
  rebote = null;
  jogada = null;
  destaque = null;
  replay = null;
  gravacao = [];
  saco = [];
  vencedor = null;
  primeiraJogada = true;
  lanceGarantido = false;
  tremores = [];
  ultimoReplay = -100;
  for (const p of pessoas) {
    p.stats = novasStats();
    p.recup = p.festa = p.pulo = p.acao = p.alvo = null;
    p.festaPendente = false;
  }
  posicionarBolaAoAlto();
  faseJogo = 'jogo';
  tFase = relogio;
  camCorte = true;
  document.body.classList.remove('replay');
  mostrarTela(
    `<div class="mini">PROJETO FINAL · BASQUETE 3D</div>` +
    `<div class="tit"><span class="cflu">FLUMINENSE</span> <span class="x">x</span> <span class="cfla">FLAMENGO</span></div>` +
    `<div class="sub">O CLÁSSICO · 4 QUARTOS DE 2 MINUTOS</div>`
  );
  setTimeoutJogo(esconderTela, 2.4);
  jogada = { time: null, nome: 'Bola ao alto', i: 0, semDefesa: true, etapas: [esperar(2.6), bolaAoAlto()] };
  banner(null, 'BOLA AO ALTO');
}

function posicionarBolaAoAlto() {
  const fl = equipes.flu, fa = equipes.fla;
  const sf = maisAlto(fl), sa = maisAlto(fa);
  const vagasFlu = [[-200, 210], [200, 210], [-440, 120], [440, 120]];
  const vagasFla = [[-200, -210], [200, -210], [-440, -120], [440, -120]];
  sf.x = 0; sf.z = MEIO_Z + 36; sf.angle = PI;
  sa.x = 0; sa.z = MEIO_Z - 36; sa.angle = 0;
  fl.filter((j) => j !== sf).forEach((j, i) => { j.x = vagasFlu[i][0]; j.z = MEIO_Z + vagasFlu[i][1]; j.angle = PI; });
  fa.filter((j) => j !== sa).forEach((j, i) => { j.x = vagasFla[i][0]; j.z = MEIO_Z + vagasFla[i][1]; j.angle = 0; });
  arbitros[0].x = 95; arbitros[0].z = MEIO_Z; arbitros[0].angle = -HALF_PI;
  arbitros[1].x = -SIDELINE_X + 40; arbitros[1].z = MEIO_Z - 500; arbitros[1].angle = HALF_PI;
  ball.modo = 'parada';
  ball.dono = null;
  ball.lance = null;
  ball.x = 70; ball.y = -120; ball.z = MEIO_Z;
}

function atualizarJogo(dt) {
  for (const p of pessoas) poseBase(p);
  if (faseJogo === 'jogo' && jogada) rodarJogada();
  if (faseJogo === 'jogo') {
    atualizarDefesa(dt);
    atualizarRebote(dt);
    atualizarArbitros(dt);
  }
  for (const p of pessoas) mover(p, dt);
  separar();
  atualizarBola(dt);
  if (faseJogo === 'jogo') atualizarRelogios(dt);
  for (let i = agendados.length - 1; i >= 0; i--) {
    if (relogio >= agendados[i].t) agendados.splice(i, 1)[0].fn();
  }
  if (encerrarEm !== null && relogio >= encerrarEm) encerrarPeriodo();
  atualizarFases();
}

function atualizarFases() {
  const t = relogio - tFase;
  if (faseJogo === 'intervalo' && t > durIntervalo) iniciarPeriodo();
  else if (faseJogo === 'fim') {
    if (t > 24) novoJogo();
    else for (const j of equipes[vencedor]) if (j.festa === null && !j.festaPendente) j.festaPendente = true;
  }
}

function atualizarRelogios(dt) {
  if (!relogioCorrendo) return;
  tempoQuarto = max(0, tempoQuarto - dt);
  tempo24 = max(0, tempo24 - dt);
  const noAr = ball.modo === 'livre' && ball.lance && !ball.lance.resultado;
  if (tempoQuarto <= 0) {
    relogioCorrendo = false;
    buzina();
    if (noAr) fimPendente = true;
    else encerrarPeriodo();
    return;
  }
  if (tempo24 <= 0 && !noAr && !rebote) {
    aviso('ESTOURO DOS 24 SEGUNDOS', null);
    const time = outro(ataque);
    novaPosse(time, 'posse', maisPerto(equipes[time], ball));
  }
}

function encerrarPeriodo() {
  fimPendente = false;
  encerrarEm = null;
  agendados = [];
  rebote = null;
  jogada = null;
  destaque = null;
  relogioCorrendo = false;
  if (ball.modo !== 'livre') {
    ball.modo = 'livre';
    ball.dono = null;
    ball.vx = ball.vy = ball.vz = 0;
  }
  ball.lance = null;
  buzina();
  if (quarto >= 4 && placar.flu !== placar.fla) {
    fimDeJogo();
    return;
  }
  faseJogo = 'intervalo';
  tFase = relogio;
  durIntervalo = quarto === 2 ? 9 : 5;
  const empate = quarto >= 4;
  const titulo = empate ? 'EMPATE! VAI PARA A PRORROGAÇÃO' : quarto === 2 ? 'INTERVALO' : `FIM DO ${quarto}º QUARTO`;
  mostrarTela(
    `<div class="tit">${titulo}</div>` + placarTela() + cestinhasTela() +
    `<div class="dica">o jogo recomeça em instantes</div>`
  );
  banner(null, titulo);
  irParaRodinhas();
}

function irParaRodinhas() {
  for (const time of ['flu', 'fla']) {
    const cz = MEIO_Z + (time === 'flu' ? 330 : -330);
    equipes[time].forEach((j, i) => {
      const a = (i / 5) * TWO_PI;
      j.alvo = { x: SIDELINE_X - 170 + 70 * sin(a), z: cz + 70 * cos(a) };
      j.vel = 300;
    });
  }
}

function iniciarPeriodo() {
  quarto++;
  tempoQuarto = quarto <= 4 ? DURACAO_QUARTO : DURACAO_PRORROGACAO;
  if (quarto === 3) cestaDe = { flu: 'B', fla: 'A' };
  faseJogo = 'jogo';
  esconderTela();
  let time;
  if (quarto === 2 || quarto === 3) time = outro(posseTip);
  else if (quarto === 4) time = posseTip;
  else time = random() < 0.5 ? 'flu' : 'fla';
  mudarAtaque(time);
  ball.modo = 'livre';
  ball.dono = null;
  ball.x = 0; ball.y = -BALL_R; ball.z = MEIO_Z;
  ball.vx = ball.vy = ball.vz = 0;
  novaPosse(time, 'posse', equipes[time][0]);
}

function fimDeJogo() {
  faseJogo = 'fim';
  tFase = relogio;
  vencedor = placar.flu > placar.fla ? 'flu' : 'fla';
  euforia[vencedor] = tReal() + 24;
  tristeza[outro(vencedor)] = tReal() + 24;
  const frase = vencedor === 'flu' ? 'VITÓRIA TRICOLOR!' : 'VITÓRIA DO FLAMENGO';
  mostrarTela(
    `<div class="mini">FIM DE JOGO</div><div class="tit c${vencedor}">${frase}</div>` + placarTela() + cestinhasTela() +
    `<div class="dica">um novo jogo começa em instantes</div>`
  );
  banner(vencedor, frase);
  irParaRodinhas();
}

function placarTela() {
  return `<div class="placarTela"><span class="bflu">FLU ${placar.flu}</span><span class="x">x</span><span class="bfla">${placar.fla} FLA</span></div>`;
}

function cestinhasTela() {
  const linha = (time) => {
    const j = equipes[time].reduce((m, p) => (p.stats.pts > m.stats.pts ? p : m));
    const reb = equipes[time].reduce((m, p) => (p.stats.reb > m.stats.reb ? p : m));
    return `<div class="b${time}">${sigla(time)} · cestinha ${j.nome} (${j.stats.pts} PTS, ${j.stats.ast} AST) · rebotes ${reb.nome} (${reb.stats.reb})</div>`;
  };
  return `<div class="elencos">${linha('flu')}${linha('fla')}</div>`;
}

function mudarAtaque(time) {
  const novoRef = cestaDe[time] === 'B';
  if (novoRef !== refB) converterReferencial();
  refB = refDesenho = novoRef;
  ataque = time;
}

function converterReferencial() {
  for (const p of pessoas) {
    p.x = -p.x;
    p.z = CESTA_B - p.z;
    p.angle += PI;
    p.alvo = null;
    p.acao = null;
  }
  ball.x = -ball.x;
  ball.z = CESTA_B - ball.z;
  ball.vx = -ball.vx;
  ball.vz = -ball.vz;
  ball.axis = [-ball.axis[0], ball.axis[1], -ball.axis[2]];
  const ps = ball.passe;
  if (ps) {
    ps.x = -ps.x;
    ps.z = CESTA_B - ps.z;
    if (ps.fixo) ps.fixo = { x: -ps.fixo.x, y: ps.fixo.y, z: CESTA_B - ps.fixo.z };
  }
}

function sortearJogada() {
  if (!saco.length) saco = shuffle(JOGADAS.map((_, i) => i));
  return saco.shift();
}

function novaPosse(time, tipo, ref) {
  rebote = null;
  mudarAtaque(time);
  tempo24 = tipo === 'ofensivo' ? 14 : 24;
  relogioCorrendo = true;
  marcou = false;
  ball.lance = null;
  ball.ultimoPasse = null;
  for (const p of pessoas) p.acao = null;

  const att = equipes[time];
  ocupados = [];
  for (const j of att) j.destino = null;
  let nome, roteiro;
  if (tipo === 'roubo') {
    nome = 'Contra-ataque';
    roteiro = jogadaContraAtaque(ref);
  } else {
    const J = primeiraJogada ? random(JOGADAS.filter((x) => JOGADAS_REPLAY.includes(x.montar))) : JOGADAS[sortearJogada()];
    lanceGarantido = primeiraJogada;
    nome = J.nome;
    roteiro = J.montar(shuffle(att.slice()));
  }
  primeiraJogada = false;
  for (const j of att) if (!j.destino) j.destino = posicao(250, 740);

  const pre = prepararPosse(tipo, ref, roteiro.dono, att);
  jogada = { time, nome, i: 0, etapas: [...pre, ...roteiro.etapas, aguardarResultado()] };
  banner(time, nome);
}

function prepararPosse(tipo, ref, dono, att) {
  if (tipo === 'roubo') return [mandar(att.filter((j) => j !== ref), 650)];
  const e = [];
  if (tipo === 'reposicao') {
    const inb = random(att.filter((j) => j !== dono));
    const s = random() < 0.5 ? -1 : 1;
    const pInb = { x: s * random(110, 200), z: FUNDO_B + 45 };
    const pRec = { x: -s * random(150, 320), z: CESTA_B - random(220, 420) };
    e.push(
      mandar(att.filter((j) => j !== inb && j !== dono)),
      juntos(correr(inb, pInb.x, pInb.z, 650), correr(dono, pRec.x, pRec.z, 650)),
      pegarBola(inb),
      passar(inb, dono, { seguro: true }),
      mandar([inb])
    );
  } else {
    e.push(mandar(att.filter((j) => j !== dono && j !== ref)));
    if (ball.dono !== ref) e.push(pegarBola(ref));
    if (ref !== dono) e.push(passar(ref, dono, { seguro: true }), mandar([ref]));
  }
  e.push(correr(dono, dono.destino.x, dono.destino.z, 600, true), esperarTodos(att, 3));
  return e;
}

function rodarJogada() {
  const J = jogada;
  const e = J.etapas[J.i];
  if (!e) return;
  if (!e.iniciou) {
    e.iniciou = true;
    e.t0 = agora();
    if (e.inicio) e.inicio();
  }
  if (jogada !== J) return;
  if (e.passo(agora() - e.t0) && jogada === J) J.i++;
}

function posicao(minD, maxD, thMax = 1.2) {
  let p;
  for (let k = 0; k < 80; k++) {
    const d = random(minD, maxD), th = random(-thMax, thMax);
    p = {
      x: constrain(d * sin(th), -SIDELINE_X + 50, SIDELINE_X - 50),
      z: max(d * cos(th), BASELINE_Z + 60),
    };
    if (ocupados.every((o) => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > 150 * 150)) break;
  }
  ocupados.push(p);
  return p;
}

function marcar(p) {
  ocupados.push(p);
  return p;
}

function pontoNaLinha(p, d) {
  const th = atan2(p.x, p.z);
  return marcar({ x: d * sin(th), z: d * cos(th) });
}

function dirCesta(p) {
  const d = sqrt(p.x * p.x + p.z * p.z) || 1;
  return { fx: -p.x / d, fz: -p.z / d, lx: p.z / d, lz: -p.x / d, d };
}

function deslocar(p, v, frente, lado) {
  return { x: p.x + v.fx * frente + v.lx * lado, z: p.z + v.fz * frente + v.lz * lado };
}

function jogadaArremesso(el) {
  const a = el[0];
  a.destino = posicao(260, 600);
  return { dono: a, etapas: [arremessar(a)] };
}

function jogadaTres(el) {
  const a = el[0];
  a.destino = posicao(705, 770);
  return { dono: a, etapas: [arremessar(a)] };
}

function jogadaStepBack(el) {
  const a = el[0];
  a.destino = posicao(560, 620, 0.9);
  return { dono: a, etapas: [stepBack(a), arremessar(a, { prep: 0.3, titulo: 'STEP BACK DE TRÊS!' })] };
}

function jogadaFadeAway(el) {
  const a = el[0];
  a.destino = posicao(300, 540, 1.1);
  return { dono: a, etapas: [arremessar(a, { fade: true, titulo: 'FADE AWAY!' })] };
}

function jogadaPasseArremesso(el) {
  const [a, b] = el;
  a.destino = posicao(450, 750);
  b.destino = posicao(280, 720);
  return { dono: a, etapas: [passar(a, b), arremessar(b)] };
}

function jogadaTrocaPasses(el) {
  const [a, b, c] = el;
  a.destino = posicao(500, 750);
  b.destino = posicao(400, 750);
  c.destino = random() < 0.5 ? posicao(705, 770) : posicao(280, 620);
  return { dono: a, etapas: [passar(a, b), passar(b, c), arremessar(c)] };
}

function jogadaBandeja(el) {
  const a = el[0];
  a.destino = posicao(480, 720, 1.0);
  const p = pontoNaLinha(a.destino, 220);
  return { dono: a, etapas: [correr(a, p.x, p.z, 620, true), bandeja(a)] };
}

function jogadaBandejaForca(el) {
  const a = el[0];
  a.destino = posicao(480, 720, 1.0);
  const p = pontoNaLinha(a.destino, 240);
  return { dono: a, etapas: [correr(a, p.x, p.z, 640, true), bandejaForca(a)] };
}

function jogadaEuroStep(el) {
  const a = el[0];
  a.destino = posicao(520, 720, 0.8);
  const p = pontoNaLinha(a.destino, 290);
  return { dono: a, etapas: [correr(a, p.x, p.z, 640, true), euroStep(a)] };
}

function jogadaEnterrada(el) {
  const a = el[0];
  a.destino = posicao(480, 720, 1.0);
  const p = pontoNaLinha(a.destino, 240);
  return { dono: a, etapas: [correr(a, p.x, p.z, 680, true), enterrar(a)] };
}

function jogadaPickAndRoll(el) {
  const [a, b] = el;
  a.destino = posicao(610, 700, 0.45);
  const v = dirCesta(a.destino);
  const lado = random() < 0.5 ? -1 : 1;
  const tela = marcar(deslocar(a.destino, v, 40, lado * 45));
  const w = marcar(deslocar(a.destino, v, 30, lado * 115));
  const p = marcar(deslocar(a.destino, v, 230, lado * 70));
  const thR = atan2(a.destino.x, a.destino.z) - lado * 0.35;
  const r = marcar({ x: 240 * sin(thR), z: 240 * cos(thR) });
  b.destino = posicao(320, 600);
  return {
    dono: a,
    etapas: [
      correr(b, tela.x, tela.z, 600),
      juntos(
        sequencia(esperar(0.25), correr(a, w.x, w.z, 520, true), correr(a, p.x, p.z, 560, true)),
        sequencia(bloqueio(b, 0.75, a), correr(b, r.x, r.z, 600))
      ),
      passar(a, b, { quicado: true }),
      random() < 0.6 ? enterrar(b) : bandejaForca(b),
    ],
  };
}

function jogadaPonteAerea(el) {
  const [a, b] = el;
  a.destino = posicao(540, 720, 0.6);
  b.destino = posicao(380, 560, 1.25);
  pontoNaLinha(b.destino, 200);
  return { dono: a, etapas: [ponteAerea(a, b)] };
}

function jogadaContraAtaque(j) {
  j.destino = { x: j.x, z: j.z };
  const p = pontoNaLinha(j, 240);
  const fim = random() < 0.6 ? enterrar(j, { titulo: 'CONTRA-ATAQUE!' }) : bandeja(j, { titulo: 'CONTRA-ATAQUE!' });
  return { dono: j, etapas: [correr(j, p.x, p.z, 720, true), fim] };
}

function juntos(...lista) {
  return {
    inicio() {
      for (const e of lista) {
        e.t0 = agora();
        e.feita = false;
        if (e.inicio) e.inicio();
      }
    },
    passo() {
      let tudo = true;
      for (const e of lista) {
        if (!e.feita) e.feita = e.passo(agora() - e.t0);
        tudo = tudo && e.feita;
      }
      return tudo;
    },
  };
}

function sequencia(...lista) {
  return {
    inicio() { this.i = 0; },
    passo() {
      while (this.i < lista.length) {
        const e = lista[this.i];
        if (!e.iniciou) {
          e.iniciou = true;
          e.t0 = agora();
          if (e.inicio) e.inicio();
        }
        if (!e.passo(agora() - e.t0)) return false;
        this.i++;
      }
      return true;
    },
  };
}

function esperar(s) {
  return { passo: (t) => t >= s };
}

function mandar(lista, vel = 600) {
  return {
    passo() {
      for (const j of lista) {
        if (!j.destino) continue;
        j.alvo = { x: j.destino.x, z: j.destino.z };
        j.vel = vel;
      }
      return true;
    },
  };
}

function esperarTodos(lista, maximo) {
  return { passo: (t) => lista.every((j) => !j.alvo) || t > maximo };
}

function correr(j, x, z, vel, comBola = false) {
  return {
    inicio() {
      j.alvo = { x, z };
      j.vel = vel;
      if (comBola) {
        ball.dono = j;
        ball.modo = 'drible';
      }
    },
    passo: () => !j.alvo,
  };
}

function bloqueio(j, s, foco) {
  return {
    passo(t) {
      j.abre = 1;
      j.agacha = 14;
      j.bracoE = j.bracoD = 0.9;
      j.foco = foco;
      return t >= s;
    },
  };
}

function pegarBola(j, o = {}) {
  return {
    inicio() {
      this.ja = ball.dono === j && ball.modo !== 'passe';
      if (this.ja) return;
      const fim = bolaNasMaos(j);
      const d = distH(ball, fim);
      iniciarPasse(null, j, { dur: o.dur ?? constrain(d / 900, 0.3, 0.9), arco: min(60, d * 0.1) });
    },
    passo() {
      if (this.ja) return true;
      j.bracoE = j.bracoD = 1.3;
      return ball.dono === j && ball.modo === 'mao';
    },
  };
}

function passar(de, para, o = {}) {
  return {
    inicio() {
      ball.dono = de;
      ball.modo = 'mao';
      this.solto = false;
    },
    passo(t) {
      de.foco = para;
      para.foco = de;
      para.bracoE = para.bracoD = 1.3;
      if (!this.solto) {
        const k = easeInOut(constrain(t / 0.32, 0, 1));
        de.bracoE = de.bracoD = lerp(1.0, o.quicado ? 1.2 : 1.65, k);
        de.agacha = o.quicado ? 6 + 10 * k : 6;
        if (t >= 0.32) {
          this.solto = true;
          const roubo = o.seguro ? null : tentarRoubo(de, para);
          if (roubo) iniciarRoubo(de, para, roubo);
          else iniciarPasse(de, para, { quicado: o.quicado });
          de.recup = { t0: relogio, salto0: 0, bracoE: 1.65, bracoD: 1.65, segurar: 0 };
        }
        return false;
      }
      return ball.dono === para && ball.modo === 'mao';
    },
  };
}

function arremessar(j, o = {}) {
  const ft = !!o.ft;
  const tp = o.prep ?? (ft ? 0.55 : 0.7);
  const ts = ft ? 0.3 : 0.35;
  const altura = ft ? 0 : o.fade ? -36 : -28;
  const topo = ft ? 2.55 : 2.7;
  return {
    inicio() {
      ball.dono = j;
      ball.modo = 'mao';
    },
    passo(t) {
      j.foco = 'cesta';
      if (t < tp) {
        const k = easeInOut(t / tp);
        j.bracoE = j.bracoD = lerp(1.0, 1.7, k);
        j.agacha = 6 + 10 * k;
        return false;
      }
      if (!this.ini) {
        this.ini = { x: j.x, z: j.z };
        this.tras = deslocar(j, dirCesta(j), -50, 0);
        this.ang = atan2(-j.x, -j.z);
        if (!ft) contestar(j, ts);
      }
      const k = constrain((t - tp) / ts, 0, 1);
      j.bracoE = j.bracoD = lerp(1.7, topo, easeInOut(k));
      j.agacha = 16 * (1 - k);
      j.salto = altura * sin(k * HALF_PI);
      if (o.fade) {
        const kk = sin(k * HALF_PI);
        j.manual = true;
        j.angle = this.ang;
        j.x = lerp(this.ini.x, this.tras.x, kk);
        j.z = lerp(this.ini.z, this.tras.z, kk);
        j.incl = 0.38 * kk;
      }
      if (t < tp + ts) return false;

      if (ft) {
        lancar(j, {
          hab: habil(j, 'lance'), alfa: 58, ev: 0.0085, ea: 0.5, ey: 0.013,
          tipo: 'lance', pontos: 1, ft: true, morto: o.morto, num: o.num, total: o.total,
        });
      } else {
        const D = sqrt(j.x * j.x + j.z * j.z);
        const dif = constrain((D - 250) / 500, 0, 1);
        const m = o.fade ? 1.35 : 1;
        lancar(j, {
          alfa: lerp(56, 50, dif) + (o.fade ? 4 : 0),
          ev: lerp(0.006, 0.0095, dif) * m,
          ea: lerp(0.4, 0.55, dif) * m,
          ey: lerp(0.01, 0.012, dif) * m,
          fraco: random() < 0.05 / habil(j, 'tiro'),
          tipo: 'arremesso',
          pontos: valorDoArremesso(j),
          titulo: o.titulo,
          hab: habil(j, 'tiro'), def: avaliarDefesa(j, 'arremesso'),
        });
      }
      j.recup = { t0: relogio, salto0: altura, bracoE: topo, bracoD: topo, segurar: 0, incl: j.incl };
      return true;
    },
  };
}

function stepBack(j) {
  return {
    inicio() {
      const v = dirCesta(j);
      this.ini = { x: j.x, z: j.z };
      this.jab = deslocar(j, v, 35, 0);
      this.fim = deslocar(j, v, v.d - 725, 0);
      this.ang = atan2(-j.x, -j.z);
      ball.dono = j;
      ball.modo = 'drible';
    },
    passo(t) {
      const dtl = t - (this.ta ?? t);
      this.ta = t;
      j.manual = true;
      j.angle = this.ang;
      if (t < 0.3) {
        const k = easeInOut(t / 0.3);
        j.x = lerp(this.ini.x, this.jab.x, k);
        j.z = lerp(this.ini.z, this.jab.z, k);
        j.mov = 1;
        j.passada += dtl * 10;
        return false;
      }
      const k = constrain((t - 0.3) / 0.32, 0, 1);
      j.x = lerp(this.jab.x, this.fim.x, easeInOut(k));
      j.z = lerp(this.jab.z, this.fim.z, easeInOut(k));
      j.salto = -14 * sin(PI * k);
      j.mov = 0.3 * (1 - k);
      j.agacha = 12 * k;
      j.incl = 0.15 * sin(PI * k);
      j.bracoE = j.bracoD = 1.0;
      ball.modo = 'mao';
      return t >= 0.62;
    },
  };
}

function bandeja(j, o = {}) {
  return {
    inicio() {
      const v = dirCesta(j);
      this.ini = { x: j.x, z: j.z };
      this.fim = deslocar(j, v, v.d - 95, 0);
      this.ang = atan2(-j.x, -j.z);
      ball.dono = j;
      ball.modo = 'mao';
      contestar(j, 0.57);
    },
    passo(t) {
      const T1 = 0.22, T2 = 0.35;
      const dtl = t - (this.ta ?? t);
      this.ta = t;
      j.manual = true;
      j.angle = this.ang;
      const k = constrain(t / (T1 + T2), 0, 1);
      j.x = lerp(this.ini.x, this.fim.x, k);
      j.z = lerp(this.ini.z, this.fim.z, k);
      if (t < T1) {
        j.mov = 1;
        j.passada += dtl * 13;
        j.bracoE = j.bracoD = 1.0;
        return false;
      }
      return finalizarComUmaMao(j, (t - T1) / T2, o.titulo || 'BANDEJA!');
    },
  };
}

function euroStep(j) {
  return {
    inicio() {
      const v = dirCesta(j);
      const s = random() < 0.5 ? -1 : 1;
      this.p = [
        { x: j.x, z: j.z },
        deslocar(j, v, 90, s * 55),
        deslocar(j, v, 170, -s * 45),
        deslocar(j, v, 205, -s * 40),
      ];
      ball.dono = j;
      ball.modo = 'mao';
      contestar(j, 0.89);
    },
    passo(t) {
      const T = 0.27;
      const dtl = t - (this.ta ?? t);
      this.ta = t;
      j.manual = true;
      j.angle = atan2(-j.x, -j.z);
      if (t < 2 * T) {
        const seg = t < T ? 0 : 1;
        const k = (t - seg * T) / T;
        const e = easeInOut(k);
        j.x = lerp(this.p[seg].x, this.p[seg + 1].x, e);
        j.z = lerp(this.p[seg].z, this.p[seg + 1].z, e);
        j.salto = -8 * sin(PI * k);
        j.mov = 1;
        j.passada += dtl * 11;
        j.agacha = 12;
        j.bracoE = j.bracoD = 1.0;
        return false;
      }
      const k = (t - 2 * T) / 0.35;
      j.x = lerp(this.p[2].x, this.p[3].x, constrain(k, 0, 1));
      j.z = lerp(this.p[2].z, this.p[3].z, constrain(k, 0, 1));
      return finalizarComUmaMao(j, k, 'EURO STEP!');
    },
  };
}

function finalizarComUmaMao(j, k, titulo) {
  k = constrain(k, 0, 1);
  j.mov = 0.7;
  j.agacha = 0;
  j.salto = -55 * sin(k * HALF_PI);
  j.bracoD = lerp(1.0, 2.95, easeInOut(k));
  j.bracoE = lerp(1.0, 1.9, k);
  ball.modo = 'maoD';
  if (k < 1) return false;
  lancar(j, {
    alfa: 62, ev: 0.035, ea: 2.0, ey: 0.07,
    hab: habil(j, 'final'), tipo: 'bandeja', pontos: 2, titulo, def: avaliarDefesa(j, 'bandeja'),
  });
  j.recup = { t0: relogio, salto0: -55, bracoE: 1.9, bracoD: 2.95, segurar: 0.05 };
  return true;
}

function bandejaForca(j) {
  return {
    inicio() {
      const v = dirCesta(j);
      this.ini = { x: j.x, z: j.z };
      this.meio = deslocar(j, v, max(0, v.d - 125), 0);
      this.fim = deslocar(j, v, max(0, v.d - 80), 0);
      this.ang = atan2(-j.x, -j.z);
      ball.dono = j;
      ball.modo = 'mao';
      contestar(j, 0.72);
    },
    passo(t) {
      const T1 = 0.32, T2 = 0.4;
      const dtl = t - (this.ta ?? t);
      this.ta = t;
      j.manual = true;
      j.angle = this.ang;
      if (t < T1) {
        const k = t / T1;
        j.x = lerp(this.ini.x, this.meio.x, k);
        j.z = lerp(this.ini.z, this.meio.z, k);
        j.mov = 1 - k;
        j.passada += dtl * 12;
        j.agacha = 26 * easeInOut(k);
        j.salto = -10 * sin(PI * k);
        j.bracoE = j.bracoD = lerp(1.0, 0.8, k);
        return false;
      }
      const k = constrain((t - T1) / T2, 0, 1);
      j.x = lerp(this.meio.x, this.fim.x, k);
      j.z = lerp(this.meio.z, this.fim.z, k);
      j.mov = 0;
      j.agacha = 26 * (1 - k);
      j.salto = -60 * sin(k * HALF_PI);
      j.bracoE = j.bracoD = lerp(0.8, 2.9, easeInOut(k));
      if (k < 1) return false;
      lancarTabela(j, {
        T: 0.72, ex: 14, ey: 22, ew: 0.07,
        hab: habil(j, 'final'), tipo: 'bandeja', pontos: 2, titulo: 'BANDEJA DE FORÇA!', def: avaliarDefesa(j, 'bandeja'),
      });
      j.recup = { t0: relogio, salto0: -60, bracoE: 2.9, bracoD: 2.9, segurar: 0.05 };
      return true;
    },
  };
}

function arremessoCurto(j) {
  return {
    inicio() {
      ball.dono = j;
      ball.modo = 'mao';
      this.ang = atan2(-j.x, -j.z);
      contestar(j, 0.45);
    },
    passo(t) {
      j.manual = true;
      j.angle = this.ang;
      if (t < 0.12) {
        j.agacha = 20;
        j.bracoE = j.bracoD = 1.2;
        return false;
      }
      const k = constrain((t - 0.12) / 0.33, 0, 1);
      j.agacha = 20 * (1 - k);
      j.salto = -50 * sin(k * HALF_PI);
      j.bracoE = j.bracoD = lerp(1.2, 2.9, k);
      if (k < 1) return false;
      lancar(j, {
        alfa: 62, ev: 0.03, ea: 2.0, ey: 0.06,
        hab: habil(j, 'final'), tipo: 'bandeja', pontos: 2, titulo: 'REBOTE E CESTA!', def: avaliarDefesa(j, 'bandeja'),
      });
      j.recup = { t0: relogio, salto0: -50, bracoE: 2.9, bracoD: 2.9, segurar: 0.05 };
      return true;
    },
  };
}

function picoEnterrada(j) {
  return -345 / j.escala + 150 - BRACO_BOLA * cos(3.05);
}

function enterrar(j, o = {}) {
  return {
    inicio() {
      const v = dirCesta(j);
      this.ini = { x: j.x, z: j.z };
      this.meio = deslocar(j, v, max(0, v.d - 100), 0);
      this.fim = deslocar(j, v, max(0, v.d - 30), 0);
      this.ang = atan2(-j.x, -j.z);
      this.pico = picoEnterrada(j);
      this.solto = false;
      ball.dono = j;
      ball.modo = 'mao';
      contestar(j, 0.8);
    },
    passo(t) {
      const T1 = 0.35, T2 = 0.45, T3 = 0.12;
      const dtl = t - (this.ta ?? t);
      this.ta = t;
      j.manual = true;
      j.angle = this.ang;
      if (t < T1) {
        const k = t / T1;
        j.x = lerp(this.ini.x, this.meio.x, k);
        j.z = lerp(this.ini.z, this.meio.z, k);
        j.mov = 1;
        j.passada += dtl * 13;
        j.bracoE = j.bracoD = 1.0;
        j.agacha = 18 * k;
        return false;
      }
      if (t < T1 + T2) {
        const k = (t - T1) / T2;
        j.x = lerp(this.meio.x, this.fim.x, k);
        j.z = lerp(this.meio.z, this.fim.z, k);
        j.mov = 0.6;
        j.salto = this.pico * sin(k * HALF_PI);
        j.agacha = 18 * (1 - k);
        j.bracoE = j.bracoD = lerp(1.0, 3.05, easeInOut(k));
        return false;
      }
      j.x = this.fim.x;
      j.z = this.fim.z;
      j.mov = 0.6;
      j.agacha = 0;
      j.salto = this.pico;
      j.bracoE = j.bracoD = lerp(3.05, 2.5, constrain((t - T1 - T2) / T3, 0, 1));
      if (!this.solto) {
        this.solto = true;
        cravar(j, o.titulo || 'ENTERRADA!', 'enterrada');
      }
      if (t < T1 + T2 + T3) return false;
      j.recup = { t0: relogio, salto0: this.pico, bracoE: 2.75, bracoD: 2.75, segurar: 0.35 };
      return true;
    },
  };
}

function ponteAerea(a, b) {
  return {
    inicio() {
      const v = dirCesta(b);
      this.ini = { x: b.x, z: b.z };
      this.meio = deslocar(b, v, max(0, v.d - 100), 0);
      this.fim = deslocar(b, v, max(0, v.d - 30), 0);
      this.ang = atan2(-b.x, -b.z);
      this.pico = picoEnterrada(b);
      this.tRun = max(0.45, (v.d - 100) / 640);
      this.atraso = max(0, 1.3 - this.tRun - 0.45);
      this.tPega = this.atraso + this.tRun + 0.45;
      this.tLanca = this.tPega - 0.9;
      this.alvo = maoEm(b, this.fim, this.ang, this.pico, 3.05);
      this.lancou = false;
      this.solto = false;
      ball.dono = a;
      ball.modo = 'mao';
    },
    passo(t) {
      const dtl = t - (this.ta ?? t);
      this.ta = t;
      b.manual = true;
      b.angle = this.ang;
      a.foco = this.fim;

      if (!this.lancou) {
        const k = easeInOut(constrain((t - this.tLanca + 0.35) / 0.35, 0, 1));
        a.bracoE = a.bracoD = lerp(1.0, 2.4, k);
        if (t >= this.tLanca) {
          this.lancou = true;
          iniciarPasse(a, b, { fixo: this.alvo, dur: max(0.5, this.tPega - t), arco: 140 });
          a.recup = { t0: relogio, salto0: 0, bracoE: 2.4, bracoD: 2.4, segurar: 0 };
          contestar(b, this.tPega - t);
        }
      }

      if (t < this.atraso) return false;
      if (t < this.atraso + this.tRun) {
        const k = (t - this.atraso) / this.tRun;
        b.x = lerp(this.ini.x, this.meio.x, k);
        b.z = lerp(this.ini.z, this.meio.z, k);
        b.mov = 1;
        b.passada += dtl * 13;
        b.agacha = 18 * max(0, (k - 0.7) / 0.3);
        return false;
      }
      if (t < this.tPega) {
        const k = (t - this.atraso - this.tRun) / 0.45;
        b.x = lerp(this.meio.x, this.fim.x, k);
        b.z = lerp(this.meio.z, this.fim.z, k);
        b.mov = 0.6;
        b.salto = this.pico * sin(k * HALF_PI);
        b.agacha = 18 * (1 - k);
        b.bracoE = b.bracoD = lerp(0.6, 3.05, easeInOut(k));
        return false;
      }
      b.x = this.fim.x;
      b.z = this.fim.z;
      b.mov = 0.6;
      b.agacha = 0;
      b.salto = this.pico;
      b.bracoE = b.bracoD = this.solto ? lerp(3.05, 2.5, constrain((t - this.tSolto) / 0.12, 0, 1)) : 3.05;
      if (!this.solto && ball.dono === b && t >= this.tPega + 0.04) {
        this.solto = true;
        this.tSolto = t;
        cravar(b, 'PONTE AÉREA!', 'ponte');
      }
      if ((this.solto && t > this.tSolto + 0.12) || t > this.tPega + 1.5) {
        b.recup = { t0: relogio, salto0: this.pico, bracoE: 2.75, bracoD: 2.75, segurar: 0.35 };
        return true;
      }
      return false;
    },
  };
}

function cravar(j, titulo, tipoDef) {
  ball.vx = -ball.x / 0.09;
  ball.vz = -ball.z / 0.09;
  ball.vy = 450;
  const def = avaliarDefesa(j, tipoDef);
  soltarBola(j, { tipo: 'enterrada', pontos: 2, titulo }, atan2(-ball.x, -ball.z));
  aplicarDefesa(def);
}

function aguardarResultado() {
  return {
    passo(t) {
      const l = ball.lance;
      if (marcou && l && l.resultado === 'cesta') {
        const d = relogio - l.tResultado;
        if (d > (destaque ? 2.0 : 1.6)) {
          aposCesta();
          return true;
        }
      }
      if (t > 14 && !rebote && !replay) {
        const time = outro(ataque);
        novaPosse(time, 'posse', maisPerto(equipes[time], ball));
        return true;
      }
      return false;
    },
  };
}

function aposCesta() {
  const l = ball.lance;
  seguirComReplay(() => {
    if (fimPendente) return encerrarPeriodo();
    if (l.falta && !l.ft) return iniciarLances(l.j, 1);
    novaPosse(outro(l.time), 'reposicao', null);
  });
}

function seguirComReplay(fn) {
  const d = destaque;
  destaque = null;
  const espera = d ? [0, 60, 30, 0][d.nivel] : 0;
  if (d && tReal() - ultimoReplay > espera && gravacao.length > 30) iniciarReplay(d, fn);
  else fn();
}

function iniciarLances(j, n) {
  rebote = null;
  relogioCorrendo = false;
  marcou = false;
  const et = [posicionarLances(j)];
  for (let i = 1; i <= n; i++) {
    et.push(pegarBola(j, { dur: 0.5 }), prepararLance(j));
    et.push(arremessar(j, { ft: true, morto: i < n, num: i, total: n }));
    et.push(i < n ? aguardarLance() : aguardarResultado());
  }
  const nome = n === 1 ? 'Lance livre' : `${n} lances livres`;
  jogada = { time: j.time, nome, i: 0, semDefesa: true, etapas: et };
  banner(j.time, `${nome} · ${j.nome}`);
}

function posicionarLances(j) {
  return {
    inicio() {
      const att = equipes[j.time].filter((p) => p !== j);
      const def = equipes[outro(j.time)];
      const vAtt = [[-265, 180], [265, 180], [-470, 690], [470, 690]];
      const vDef = [[-265, 80], [265, 80], [-265, 280], [265, 280], [0, 770]];
      this.lista = [[j, [0, LANCE_Z + 18]], ...att.map((p, i) => [p, vAtt[i]]), ...def.map((p, i) => [p, vDef[i]])];
      for (const [p, v] of this.lista) {
        p.alvo = { x: v[0], z: v[1] };
        p.vel = 560;
        p.acao = null;
      }
    },
    passo(t) {
      for (const p of todos) p.foco = 'cesta';
      if (todos.every((p) => !p.alvo)) return true;
      if (t > 3.2) {
        for (const [p, v] of this.lista) {
          p.x = v[0];
          p.z = v[1];
          p.alvo = null;
        }
        return true;
      }
      return false;
    },
  };
}

function prepararLance(j) {
  return {
    passo(t) {
      for (const p of todos) p.foco = 'cesta';
      ball.dono = j;
      ball.modo = t < 0.8 ? 'drible' : 'mao';
      return t >= 1.1;
    },
  };
}

function aguardarLance() {
  return {
    passo(t) {
      for (const p of todos) p.foco = 'cesta';
      const l = ball.lance;
      return (l && l.resultado && relogio - l.tResultado > 0.9) || t > 6;
    },
  };
}

function bolaAoAlto() {
  return {
    inicio() {
      this.s = [maisAlto(equipes.flu), maisAlto(equipes.fla)];
      this.venc = this.s[random() < 0.5 ? 0 : 1];
      this.tocou = false;
      ball.modo = 'livre';
      ball.dono = null;
      ball.lance = null;
      ball.x = 0; ball.y = -170; ball.z = MEIO_Z;
      ball.vx = 0; ball.vz = 0; ball.vy = -560;
      arbitros[0].sinal = relogio;
    },
    passo(t) {
      for (const s of this.s) {
        s.manual = true;
        const k = (t - 0.43) / 0.6;
        if (k > 0 && k < 1) {
          s.salto = -50 * sin(PI * k);
          s.agacha = 0;
          s.bracoD = 3.0;
          s.bracoE = 1.2;
        } else if (k <= 0) {
          s.agacha = 18 * constrain(t / 0.43, 0, 1);
          s.bracoD = 0.8;
        }
      }
      if (!this.tocou && t >= 0.73) {
        this.tocou = true;
        const comp = equipes[this.venc.time].filter((j) => j !== this.venc);
        this.rec = random(comp);
        iniciarPasse(this.venc, this.rec, { dur: 0.75, arco: 40 });
        relogioCorrendo = true;
      }
      if (this.tocou && ball.dono === this.rec && ball.modo === 'mao') {
        posseTip = this.venc.time;
        aviso(`BOLA AO ALTO: ${sigla(posseTip)}`, posseTip);
        novaPosse(posseTip, 'posse', this.rec);
        return true;
      }
      return false;
    },
  };
}

function contestar(a, tempoAte) {
  const def = equipes[outro(a.time)];
  let melhor = null, dm = 260;
  for (const d of def) {
    const dd = distH(d, a);
    if (dd < dm) { dm = dd; melhor = d; }
  }
  if (!melhor && a.marca && distH(a.marca, a) < 450) melhor = a.marca;
  if (melhor) melhor.acao = { tipo: 'contest', alvo: a, tSalto: relogio + max(0, tempoAte - 0.18) };
}

function avaliarDefesa(j, tipo) {
  const def = equipes[outro(j.time)];
  let dm = 1e9, quem = null;
  for (const d of def) {
    const dd = distH(d, j);
    if (dd < dm) { dm = dd; quem = d; }
  }
  const r = { mult: 1, toco: false, falta: false, quem };
  if (lanceGarantido) return r;
  const arremesso = tipo === 'arremesso';
  if (dm < 75) r.mult = arremesso ? 1.2 : 1.12;
  else if (dm < 130) r.mult = arremesso ? 1.08 : 1.05;
  const pToco = { arremesso: 0.06, bandeja: 0.11, enterrada: 0.06, ponte: 0.03 }[tipo] ?? 0.05;
  if (dm < 90 && random() < pToco * (quem ? quem.hab.defesa : 1)) r.toco = true;
  const pFalta = dm < 120 ? (tipo === 'arremesso' ? 0.07 : 0.14) : 0.01;
  if (!r.toco && random() < pFalta) r.falta = true;
  return r;
}

function aplicarDefesa(def) {
  if (!def || !ball.lance) return;
  if (def.toco) bloquear(def.quem);
  else if (def.falta) {
    ball.lance.falta = def.quem;
    aviso(`FALTA DE ${def.quem.nome} · ${sigla(def.quem.time)}`, def.quem.time);
  }
}

function bloquear(d) {
  const l = ball.lance;
  l.bloqueado = true;
  let dx = ball.x - d.x, dz = ball.z - d.z;
  const n = sqrt(dx * dx + dz * dz);
  if (n < 1) { dx = random(-1, 1); dz = 1; } else { dx /= n; dz /= n; }
  const s = random(260, 400);
  ball.vx = dx * s;
  ball.vz = dz * s;
  ball.vy = random(-260, -80);
  ball.tocou = true;
  d.stats.blk++;
  d.pulo = { t0: relogio - 0.22 };
  d.acao = null;
  d.festaPendente = true;
  mensagem('TOCO!', `${d.nome} · ${sigla(d.time)} · ${d.stats.blk} ${d.stats.blk > 1 ? 'TOCOS' : 'TOCO'}`, d.time);
  torcidaFesta(d.time, 1);
  tremer(0.8);
  destaque = { t0: l.tSolta - 1.8, t1: relogio + 1.3, l, foco: { x: ball.x, z: ball.z }, nivel: 2 };
}

function tentarRoubo(de, para) {
  const def = equipes[outro(de.time)];
  for (const d of def) {
    const s = segmento(d, de, para);
    if (s.u > 0.25 && s.u < 0.85 && s.d < 60 && random() < 0.45 * d.hab.defesa) return { d, u: s.u };
  }
  const m = para.marca;
  if (m && random() < 0.035) {
    const s = segmento(m, de, para);
    if (s.d < 170) return { d: m, u: constrain(s.u, 0.35, 0.85) };
  }
  return null;
}

function segmento(p, a, b) {
  const abx = b.x - a.x, abz = b.z - a.z;
  const L2 = abx * abx + abz * abz || 1;
  const u = constrain(((p.x - a.x) * abx + (p.z - a.z) * abz) / L2, 0, 1);
  const qx = a.x + abx * u, qz = a.z + abz * u;
  return { u, d: sqrt((p.x - qx) ** 2 + (p.z - qz) ** 2) };
}

function iniciarRoubo(de, para, r) {
  const d = r.d;
  const fim = bolaNasMaos(para);
  const ponto = { x: lerp(ball.x, fim.x, r.u), z: lerp(ball.z, fim.z, r.u) };
  d.acao = { tipo: 'roubo', ponto };
  const dur = constrain(distH(ball, fim) / 850, 0.35, 1.1);
  iniciarPasse(de, d, { fixo: { x: ponto.x, y: -115 * d.escala, z: ponto.z }, dur: max(0.25, dur * r.u), arco: 10, roubo: true });
}

function eventoRoubo(d) {
  d.acao = null;
  d.stats.stl++;
  mensagem('ROUBO DE BOLA!', `${d.nome} · ${sigla(d.time)}`, d.time);
  torcidaFesta(d.time, 0.6);
  destaque = null;
  novaPosse(d.time, 'roubo', d);
}

function atualizarDefesa(dt) {
  if (!jogada || jogada.semDefesa || rebote) return;
  const def = equipes[outro(ataque)];
  for (const d of def) {
    const m = d.marca;
    const livre = !d.pulo && !d.recup && d.festa === null;
    let alvo, vel = 560, olhar = m;
    const ac = d.acao;
    if (ac && ac.tipo === 'roubo') {
      alvo = ac.ponto;
      vel = 900;
      olhar = ball;
      if (livre) d.bracoE = d.bracoD = 1.4;
    } else if (ac && ac.tipo === 'contest') {
      const a = ac.alvo;
      alvo = deslocar(a, dirCesta(a), 55, 0);
      vel = 680;
      olhar = a;
      if (relogio >= ac.tSalto) {
        const k = (relogio - ac.tSalto) / 0.6;
        if (k < 1) {
          d.salto = -42 * sin(PI * k);
          d.bracoE = d.bracoD = 2.95;
          d.agacha = 0;
        } else d.acao = null;
      } else if (livre) {
        d.bracoE = d.bracoD = 2.0;
        d.agacha = 14;
      }
    } else if (ball.dono === m || (ball.modo === 'passe' && ball.passe && ball.passe.para === m)) {
      const v = dirCesta(m);
      alvo = deslocar(m, v, min(75, v.d * 0.5), 0);
      vel = 600;
      if (livre) {
        d.agacha = 16;
        d.abre = 0.6;
        d.bracoE = 1.9;
        d.bracoD = 0.8;
      }
    } else {
      alvo = { x: m.x * 0.55 + ball.x * 0.12, z: m.z * 0.55 + ball.z * 0.12 };
      olhar = ball;
      if (livre) {
        d.agacha = 12;
        d.abre = 0.25;
        d.bracoE = d.bracoD = 0.6;
      }
    }
    alvo = { x: alvo.x, z: max(alvo.z, BASELINE_Z + 40) };
    perseguir(d, alvo, vel, dt, olhar);
  }
}

function iniciarRebote() {
  rebote = { t0: relogio };
  if (faseJogo === 'jogo' && tempoQuarto > 0) relogioCorrendo = true;
}

function atualizarRebote(dt) {
  if (!rebote) return;
  if (ball.modo !== 'livre') { rebote = null; return; }
  if (abs(ball.x) > SIDELINE_X + 25 || ball.z < BASELINE_Z - 25 || ball.z > FUNDO_B + 25) {
    bolaFora();
    return;
  }
  const alvo = { x: ball.x + ball.vx * 0.25, z: ball.z + ball.vz * 0.25 };
  let melhor = null, nota = 1e9;
  for (const j of todos) {
    if (distH(j, alvo) < 900) perseguir(j, alvo, j.time === ataque ? 560 : 590, dt, ball);
    const hd = distH(j, ball);
    if (!j.pulo && !j.recup && hd < 80 && ball.y < -200 && ball.y > -370) j.pulo = { t0: relogio };
    const alcance = j.escala * (225 - j.salto) + 15;
    if (hd < 45 && -ball.y < alcance) {
      const n = hd * (j.time === ataque ? 1 : 0.93);
      if (n < nota) { nota = n; melhor = j; }
    }
  }
  if (melhor && relogio - rebote.t0 > 0.05) {
    pegarRebote(melhor);
    return;
  }
  if (relogio - rebote.t0 > 7) {
    const time = outro(ataque);
    pegarRebote(maisPerto(equipes[time], ball));
  }
}

function pegarRebote(j) {
  rebote = null;
  ball.modo = 'mao';
  ball.dono = j;
  ball.vx = ball.vy = ball.vz = 0;
  j.stats.reb++;
  const of = j.time === ataque;
  aviso(`REBOTE ${of ? 'OFENSIVO ' : ''}· ${j.nome} · ${sigla(j.time)}`, j.time);
  seguirComReplay(() => {
    if (fimPendente) return encerrarPeriodo();
    if (of) {
      const d = sqrt(j.x * j.x + j.z * j.z);
      if (d < 170 && random() < 0.55) {
        tempo24 = 14;
        relogioCorrendo = true;
        ball.lance = null;
        jogada = { time: ataque, nome: 'Rebote ofensivo', i: 0, etapas: [arremessoCurto(j), aguardarResultado()] };
        banner(ataque, 'Rebote ofensivo');
      } else novaPosse(ataque, 'ofensivo', j);
    } else novaPosse(j.time, 'posse', j);
  });
}

function bolaFora() {
  rebote = null;
  const l = ball.lance;
  const time = l && l.bloqueado ? l.time : outro(l ? l.time : ataque);
  aviso('BOLA FORA', null);
  ball.lance = null;
  const j = maisPerto(equipes[time], ball);
  seguirComReplay(() => {
    if (fimPendente) return encerrarPeriodo();
    novaPosse(time, time === ataque ? 'ofensivo' : 'posse', j);
  });
}

function atualizarArbitros(dt) {
  if (!jogada || jogada.nome === 'Bola ao alto') return;
  const [a, b] = arbitros;
  const alvoA = { x: SIDELINE_X - 30, z: constrain(ball.z + 260, 150, CESTA_B - 150) };
  const alvoB = { x: constrain(ball.x * 0.4, -280, 280) - 240, z: BASELINE_Z - 40 };
  perseguir(a, alvoA, 470, dt, ball);
  perseguir(b, alvoB, 470, dt, ball);
}

function perseguir(j, alvo, vel, dt, olhar) {
  const dx = alvo.x - j.x, dz = alvo.z - j.z;
  const d = sqrt(dx * dx + dz * dz);
  const passo = min(d, vel * dt);
  if (d > 1) {
    j.x += (dx / d) * passo;
    j.z += (dz / d) * passo;
  }
  const rapidez = passo / max(dt, 1e-4);
  j.mov = lerp(j.mov, constrain(rapidez / 350, 0, 1), min(1, dt * 8));
  j.passada += passo * 0.045;
  const f = olhar || (d > 5 ? alvo : null);
  if (f) {
    const ox = f.x - j.x, oz = f.z - j.z;
    if (ox * ox + oz * oz > 25) virar(j, atan2(ox, oz), dt);
  }
  j.manual = true;
}

function separar() {
  const R = 46;
  for (let i = 0; i < pessoas.length; i++) {
    for (let k = i + 1; k < pessoas.length; k++) {
      const a = pessoas[i], b = pessoas[k];
      if (a.salto < -25 || b.salto < -25) continue;
      let dx = b.x - a.x, dz = b.z - a.z;
      const d = sqrt(dx * dx + dz * dz);
      if (d >= R || d < 0.001) continue;
      const pa = prioridade(a), pb = prioridade(b);
      const em = R - d;
      dx /= d;
      dz /= d;
      let fa = 0.5, fb = 0.5;
      if (pa > pb) { fa = 0; fb = 1; } else if (pb > pa) { fa = 1; fb = 0; }
      a.x -= dx * em * fa;
      a.z -= dz * em * fa;
      b.x += dx * em * fb;
      b.z += dz * em * fb;
    }
  }
}

function prioridade(p) {
  if (p.time === 'arb') return 0;
  if (ball.dono === p) return 4;
  if (p.time === ataque && p.manual) return 3;
  if (p.time === ataque) return 2;
  return 1;
}

function poseBase(j) {
  const t = relogio;
  j.foco = null;
  j.manual = false;
  j.bracoE = j.bracoD = 0.3 + 0.03 * sin(t * 2 + j.nome.length + j.idx);
  j.agacha = j.time === 'arb' ? 0 : 6;
  j.salto = 0;
  j.incl = 0;
  j.abre = 0;

  if (ball.dono === j && ball.modo === 'mao') j.bracoE = j.bracoD = 1.0;
  if (ball.dono === j && ball.modo === 'drible') {
    j.bracoD = 0.45 + 0.2 * abs(sin(ball.fase));
    j.agacha = 10;
  }

  if (j.pulo) {
    const k = (t - j.pulo.t0) / 0.6;
    if (k >= 1 || k < 0) j.pulo = null;
    else {
      j.salto = -46 * sin(PI * k);
      j.bracoE = j.bracoD = 2.95;
      j.agacha = 0;
    }
  }

  if (j.recup) {
    const r = j.recup;
    const tq = t - r.t0 - r.segurar;
    j.salto = tq < 0 ? r.salto0 : min(0, r.salto0 + 0.5 * G * tq * tq);
    j.agacha = 0;
    j.incl = (r.incl || 0) * (1 - constrain(tq / 0.35, 0, 1));
    const kb = easeInOut(constrain((tq - 0.4) / 0.8, 0, 1));
    j.bracoE = lerp(r.bracoE, 0.3, kb);
    j.bracoD = lerp(r.bracoD, 0.3, kb);
    const tQueda = sqrt((2 * abs(r.salto0)) / G);
    if (tq > 1.3 || (j.festaPendente && tq > tQueda)) j.recup = null;
  }

  if (j.festaPendente && !j.recup) {
    j.festaPendente = false;
    j.festa = t;
  }

  if (j.festa !== null && !j.recup) {
    const k = t - j.festa;
    if (k < 2) {
      j.bracoE = j.bracoD = 2.9 + 0.15 * sin(k * 12);
      j.salto = -14 * abs(sin(k * 7));
      j.agacha = 0;
    } else {
      j.festa = null;
    }
  }

  if (t - j.sinal < 1.3) j.bracoE = j.bracoD = 2.85;
}

function mover(j, dt) {
  if (j.manual) return;
  if (j.alvo) {
    const dx = j.alvo.x - j.x, dz = j.alvo.z - j.z;
    const d = sqrt(dx * dx + dz * dz);
    const passo = j.vel * dt;
    if (d <= passo) {
      j.x = j.alvo.x;
      j.z = j.alvo.z;
      j.alvo = null;
    } else {
      j.x += (dx / d) * passo;
      j.z += (dz / d) * passo;
      virar(j, atan2(dx, dz), dt);
      j.passada += passo * 0.045;
      j.mov = min(1, j.mov + dt * 6);
      return;
    }
  }
  j.mov = max(0, j.mov - dt * 6);
  const f = alvoOlhar(j);
  const dx = f.x - j.x, dz = f.z - j.z;
  if (dx * dx + dz * dz > 25) virar(j, atan2(dx, dz), dt);
}

function alvoOlhar(j) {
  if (j.foco === 'cesta' || (!j.foco && ball.dono === j)) return { x: 0, z: 0 };
  if (j.foco) return j.foco;
  return ball;
}

function virar(j, ang, dt) {
  let d = ang - j.angle;
  d = atan2(sin(d), cos(d));
  j.angle += d * min(1, dt * 10);
}

function paraMundo(j, lx, ly, lz) {
  const c = cos(j.angle), s = sin(j.angle), e = j.escala;
  return {
    x: j.x + e * (lx * c + lz * s),
    y: e * ly,
    z: j.z + e * (-lx * s + lz * c),
  };
}

function pontoDoCorpo(j, lx, ly, lz) {
  if (j.incl) {
    const yq = -90 + j.agacha + j.salto, dy = ly - yq;
    const c = cos(j.incl), s = sin(j.incl);
    ly = yq + dy * c - lz * s;
    lz = dy * s + lz * c;
  }
  return paraMundo(j, lx, ly, lz);
}

function bolaNasMaos(j) {
  const b = (j.bracoE + j.bracoD) / 2;
  return pontoDoCorpo(j, 0, -150 + j.agacha + j.salto + BRACO_BOLA * cos(b), BRACO_BOLA * sin(b));
}

function bolaNaMaoDireita(j) {
  const b = j.bracoD;
  return pontoDoCorpo(j, 16, -150 + j.agacha + j.salto + BRACO_BOLA * cos(b), BRACO_BOLA * sin(b));
}

function bolaDriblando(j) {
  const u = abs(sin(ball.fase));
  return paraMundo(j, 20, lerp(-BALL_R / j.escala, -92 + j.salto, u), 30);
}

function maoEm(j, pos, ang, salto, braco) {
  const fantasma = { x: pos.x, z: pos.z, angle: ang, escala: j.escala };
  return paraMundo(fantasma, 0, -150 + salto + BRACO_BOLA * cos(braco), BRACO_BOLA * sin(braco));
}

function iniciarPasse(de, para, o = {}) {
  const fim = o.fixo || bolaNasMaos(para);
  const dx = fim.x - ball.x, dz = fim.z - ball.z;
  const d = sqrt(dx * dx + dz * dz) || 1;
  ball.passe = {
    de, para,
    x: ball.x, y: ball.y, z: ball.z,
    t0: relogio,
    dur: o.dur ?? constrain(d / 850, 0.35, 1.1) * (o.quicado ? 1.15 : 1),
    arco: o.arco ?? constrain(d * 0.12, 15, 120),
    quicado: !!o.quicado,
    fixo: o.fixo || null,
    roubo: !!o.roubo,
  };
  ball.modo = 'passe';
  ball.dono = null;
  ball.axis = [dz / d, 0, -dx / d];
}

function atualizarBola(dt) {
  if (ball.modo === 'parada') return;
  if (ball.modo === 'livre') {
    for (let i = 0; i < 10; i++) fisica(dt / 10);
    ball.spin += dt * 10;
    verificarErro();
    return;
  }
  let p;
  if (ball.modo === 'passe') {
    const ps = ball.passe;
    const u = constrain((relogio - ps.t0) / ps.dur, 0, 1);
    const fim = ps.fixo || bolaNasMaos(ps.para);
    let y;
    if (ps.quicado) y = u < 0.5 ? lerp(ps.y, -BALL_R, u * 2) : lerp(-BALL_R, fim.y, (u - 0.5) * 2);
    else y = lerp(ps.y, fim.y, u) - ps.arco * 4 * u * (1 - u);
    p = { x: lerp(ps.x, fim.x, u), y, z: lerp(ps.z, fim.z, u) };
    ball.spin += dt * 8;
    if (u >= 1) {
      ball.dono = ps.para;
      ball.modo = 'mao';
      ball.ultimoPasse = ps.de;
      ball.x = p.x; ball.y = p.y; ball.z = p.z;
      if (ps.roubo) eventoRoubo(ps.para);
      return;
    }
  } else if (ball.modo === 'drible') {
    ball.fase += dt * 9;
    p = bolaDriblando(ball.dono);
  } else if (ball.modo === 'maoD') {
    p = bolaNaMaoDireita(ball.dono);
  } else {
    p = bolaNasMaos(ball.dono);
  }
  ball.x = p.x;
  ball.y = p.y;
  ball.z = p.z;
}

function valorDoArremesso(j) {
  return abs(j.x) >= X3 || sqrt(j.x * j.x + j.z * j.z) >= R3 ? 3 : 2;
}

function lancar(j, o) {
  const dx = -ball.x, dz = -ball.z;
  const D = sqrt(dx * dx + dz * dz);
  const h = ball.y - RIM_Y;
  const m = lanceGarantido ? 0 : (o.def ? o.def.mult : 1) / (o.hab ?? 1);
  let alfa = max(radians(o.alfa), atan2(h, D) + radians(12));
  let v = sqrt((G * D * D) / (2 * cos(alfa) ** 2 * (D * tan(alfa) - h)));

  v *= 1 + randomGaussian() * o.ev * m;
  alfa += randomGaussian() * radians(o.ea) * m;
  const yaw = atan2(dx, dz) + randomGaussian() * o.ey * m;
  if (o.fraco && !lanceGarantido) v *= random(0.85, 0.92);

  ball.vx = v * cos(alfa) * sin(yaw);
  ball.vz = v * cos(alfa) * cos(yaw);
  ball.vy = -v * sin(alfa);
  soltarBola(j, o, yaw);
  aplicarDefesa(o.def);
}

function lancarTabela(j, o) {
  const zc = BB_Z + BALL_R;
  const m = lanceGarantido ? 0 : (o.def ? o.def.mult : 1) / (o.hab ?? 1);
  const w = (ball.z - zc - zc / E_TABELA) / o.T;
  ball.vx = -ball.x / o.T + randomGaussian() * o.ex * m;
  ball.vy = (RIM_Y - ball.y - 0.5 * G * o.T * o.T) / o.T + randomGaussian() * o.ey * m;
  ball.vz = -w * (1 + randomGaussian() * o.ew * m);
  soltarBola(j, o, atan2(ball.vx, ball.vz));
  aplicarDefesa(o.def);
}

function soltarBola(j, o, yaw) {
  ball.modo = 'livre';
  ball.dono = null;
  ball.axis = [cos(yaw), 0, -sin(yaw)];
  ball.lance = {
    j, time: j.time, tipo: o.tipo, pontos: o.pontos, titulo: o.titulo,
    assist: ball.ultimoPasse, tSolta: relogio, x0: j.x, z0: j.z,
    ft: !!o.ft, morto: !!o.morto, num: o.num, total: o.total,
    falta: null, bloqueado: false, resultado: null, tResultado: 0,
  };
  ball.tocou = false;
  ball.chao = false;
  ball.bounces = 0;
  marcou = false;
  lanceGarantido = false;
}

function fisica(dt) {
  const yAntes = ball.y;

  ball.vy += G * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  const l = ball.lance;
  if (l && !l.resultado && !l.bloqueado && yAntes < RIM_Y && ball.y >= RIM_Y && ball.vy > 0) {
    if (sqrt(ball.x * ball.x + ball.z * ball.z) < RIM_R - 2) registrarCesta();
  }

  const rh = sqrt(ball.x * ball.x + ball.z * ball.z) || 0.0001;
  const px = (ball.x / rh) * RIM_R, pz = (ball.z / rh) * RIM_R;
  let nx = ball.x - px, ny = ball.y - RIM_Y, nz = ball.z - pz;
  const distAoAro = sqrt(nx * nx + ny * ny + nz * nz);
  if (distAoAro < BALL_R + RIM_TUBE) {
    nx /= distAoAro; ny /= distAoAro; nz /= distAoAro;
    const pen = BALL_R + RIM_TUBE - distAoAro;
    ball.x += nx * pen; ball.y += ny * pen; ball.z += nz * pen;
    refletir(nx, ny, nz, 0.55);
    ball.tocou = true;
  }

  if (ball.vz < 0 && ball.z - BALL_R < BB_Z && ball.z > BB_Z - 15 &&
      abs(ball.x) < BB_W / 2 && ball.y < BB_BOTTOM && ball.y > BB_BOTTOM - BB_H) {
    ball.z = BB_Z + BALL_R;
    ball.vz = -ball.vz * E_TABELA;
    ball.tocou = true;
  }

  if (ball.y + BALL_R > 0) {
    ball.y = -BALL_R;
    ball.chao = true;
    if (ball.vy > 60) ball.bounces++;
    if (ball.vy > 40) {
      ball.vy = -ball.vy * 0.72;
      ball.vx *= 0.9;
      ball.vz *= 0.9;
    } else {
      ball.vy = 0;
      ball.vx *= 1 - 1.2 * dt;
      ball.vz *= 1 - 1.2 * dt;
    }
  }
}

function refletir(nx, ny, nz, e) {
  const vn = ball.vx * nx + ball.vy * ny + ball.vz * nz;
  if (vn < 0) {
    ball.vx -= (1 + e) * vn * nx;
    ball.vy -= (1 + e) * vn * ny;
    ball.vz -= (1 + e) * vn * nz;
  }
}

function verificarErro() {
  const l = ball.lance;
  if (!l || l.resultado) return;
  const h = sqrt(ball.x * ball.x + ball.z * ball.z);
  const abaixo = ball.y > RIM_Y + 25 && ball.vy > 0;
  if (!(l.bloqueado || ball.chao || (abaixo && (ball.tocou || h > RIM_R + 30)))) return;
  l.resultado = 'erro';
  l.tResultado = relogio;
  if (l.ft) mensagem('ERROU O LANCE LIVRE', `${l.j.nome} · ${sigla(l.time)} · ${l.num}/${l.total}`, 'erro', true, 1.6);
  else if (!l.bloqueado) {
    if (ball.tocou) mensagem('ERROU!', `${l.j.nome} · ${sigla(l.time)}`, 'erro', false, 1.6);
    else mensagem('AIRBALL!', `${l.j.nome} · ${sigla(l.time)}`, 'airball', false, 1.8);
    tristeza[l.time] = tReal() + 1.5;
  }
  if (fimPendente) {
    encerrarEm = relogio + 1.4;
    return;
  }
  if (l.falta && !l.ft) {
    const n = l.pontos;
    relogioCorrendo = false;
    setTimeoutJogo(() => iniciarLances(l.j, n), 0.9);
    return;
  }
  if (!l.morto) iniciarRebote();
}

function setTimeoutJogo(fn, s) {
  agendados.push({ t: relogio + s, fn });
}

function registrarCesta() {
  const l = ball.lance;
  marcou = true;
  relogioCorrendo = false;
  l.resultado = 'cesta';
  l.tResultado = relogio;
  placar[l.time] += l.pontos;
  l.j.stats.pts += l.pontos;
  if (l.assist && l.assist.time === l.time && !l.ft) l.assist.stats.ast++;
  rede[refB ? 'B' : 'A'] = relogio;
  if (l.ft) {
    mensagem('LANCE LIVRE', `${l.j.nome} · ${sigla(l.time)} · ${l.num}/${l.total} ✓`, l.time, true, 1.6);
    torcidaFesta(l.time, -1);
    return;
  }
  const buzzer = fimPendente;
  let titulo = l.titulo;
  if (!titulo) {
    if (l.tipo === 'enterrada') titulo = 'ENTERRADA!';
    else if (l.tipo === 'bandeja') titulo = 'BANDEJA!';
    else if (l.pontos === 3) titulo = 'BOLA DE TRÊS!';
    else titulo = 'CESTA!';
  }
  if (buzzer) titulo = 'NO ESTOURO DO CRONÔMETRO!';
  let sub = `${l.j.nome} · ${sigla(l.time)} · +${l.pontos} · ${l.j.stats.pts} PTS`;
  if (l.assist && l.assist.time === l.time) sub += ` · assistência ${l.assist.nome}`;
  if (l.falta) sub = 'E FALTA! · ' + sub;
  mensagem(titulo, sub, l.time);
  l.j.festaPendente = true;
  const grande = l.tipo === 'enterrada' || l.pontos === 3 || buzzer;
  torcidaFesta(l.time, grande ? 1.5 : 0.5);
  if (l.pontos === 3) arbitros[0].sinal = relogio;
  const especial = ['EURO STEP!', 'FADE AWAY!', 'STEP BACK DE TRÊS!', 'BANDEJA DE FORÇA!', 'REBOTE E CESTA!'].includes(l.titulo);
  if (buzzer) tremer(1.3);
  else if (l.tipo === 'enterrada') tremer(1);
  else if (l.pontos === 3) tremer(0.55);
  else if (especial) tremer(0.4);
  if (grande || especial || l.falta) {
    destaque = {
      t0: l.tSolta - (l.tipo === 'arremesso' ? 1.5 : 2.0),
      t1: relogio + 1.1,
      l,
      foco: null,
      nivel: buzzer ? 3 : l.tipo === 'enterrada' ? 2 : 1,
    };
  }
}

function torcidaFesta(time, intensidade) {
  if (intensidade < 0) {
    euforia[time] = max(euforia[time], tReal() + 0.9);
    return;
  }
  euforia[time] = tReal() + 2 + intensidade * 1.5;
  tristeza[outro(time)] = tReal() + 2.5;
}

function gravar() {
  if (faseJogo !== 'jogo') return;
  if (gravacao.length && relogio - gravacao[gravacao.length - 1].t < 1 / 70) return;
  gravacao.push({ t: relogio, d: fotografar() });
  if (gravacao.length > 900) gravacao.shift();
}

const CAMPOS = ['x', 'z', 'angle', 'bracoE', 'bracoD', 'agacha', 'salto', 'incl', 'abre', 'passada', 'mov'];

function fotografar() {
  const d = new Float32Array(pessoas.length * CAMPOS.length + 8);
  let k = 0;
  for (const p of pessoas) for (const c of CAMPOS) d[k++] = p[c];
  d[k++] = ball.x; d[k++] = ball.y; d[k++] = ball.z; d[k++] = ball.spin;
  d[k++] = ball.axis[0]; d[k++] = ball.axis[1]; d[k++] = ball.axis[2];
  d[k++] = refB ? 1 : 0;
  return d;
}

function aplicarFoto(d) {
  let k = 0;
  for (const p of pessoas) for (const c of CAMPOS) p[c] = d[k++];
  ball.x = d[k++]; ball.y = d[k++]; ball.z = d[k++]; ball.spin = d[k++];
  ball.axis = [d[k++], d[k++], d[k++]];
  refDesenho = d[k++] > 0.5;
}

function buscarFoto(t) {
  let lo = 0, hi = gravacao.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (gravacao[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  return gravacao[lo].d;
}

function iniciarReplay(d, depois) {
  const t0 = max(d.t0, gravacao[0].t);
  const t1 = min(d.t1, gravacao[gravacao.length - 1].t);
  if (t1 - t0 < 0.8) {
    depois();
    return;
  }
  const l = d.l;
  const s = random() < 0.5 ? -1 : 1;
  let camR;
  if (l && l.tipo === 'arremesso' && l.pontos === 3) {
    const D = sqrt(l.x0 * l.x0 + l.z0 * l.z0);
    camR = { cx: l.x0 * 0.45, cy: -220, cz: l.z0 * 0.45, raio: D * 0.5 + 320, alt: 170, a0: atan2(l.x0, l.z0) + s * 1.1, giro: -s * 0.6 };
  } else if (d.foco) {
    camR = { cx: d.foco.x * 0.6, cy: -200, cz: max(60, d.foco.z * 0.6), raio: 520, alt: 170, a0: s * 1.3, giro: -s * 0.7 };
  } else {
    camR = { cx: 0, cy: -210, cz: 80, raio: 520, alt: 170, a0: s * 1.3, giro: -s * 0.7 };
  }
  replay = { t0, t1, rt: t0, depois, salvo: fotografar(), cam: camR, ref: gravacao[gravacao.length - 1].d[pessoas.length * CAMPOS.length + 7] > 0.5 };
  ultimoReplay = tReal();
  camCorte = true;
  msgDiv(false);
  document.body.classList.add('replay');
  el.selo.html(`<span class="rp">▶ REPLAY</span> ${l ? (l.bloqueado ? 'TOCO!' : tituloDoLance(l)) : ''}`);
  limpar();
}

function tituloDoLance(l) {
  if (l.titulo) return l.titulo;
  if (l.tipo === 'enterrada') return 'ENTERRADA!';
  if (l.pontos === 3) return 'BOLA DE TRÊS!';
  return 'CESTA!';
}

function atualizarReplay(dt) {
  replay.rt += dt * 0.5;
  if (replay.rt >= replay.t1) {
    terminarReplay();
    return;
  }
  aplicarFoto(buscarFoto(replay.rt));
}

function terminarReplay() {
  if (!replay) return;
  aplicarFoto(replay.salvo);
  refDesenho = refB;
  const f = replay.depois;
  replay = null;
  document.body.classList.remove('replay');
  limpar();
  camCorte = true;
  f();
}

function atualizarCamera(dt) {
  if (camLivre) {
    orbitControl(2, 2, 0.1);
    return;
  }
  const c = replay ? cameraReplay() : cameraTv();
  if (camCorte || !camAtual) {
    camAtual = { o: { ...c.o }, a: { ...c.a }, fov: c.fov };
    camCorte = false;
  } else {
    const k = 1 - exp(-dt * (replay ? 5 : 2.4));
    for (const e of ['o', 'a']) for (const ax of ['x', 'y', 'z']) camAtual[e][ax] = lerp(camAtual[e][ax], c[e][ax], k);
    camAtual.fov = lerp(camAtual.fov, c.fov, 1 - exp(-dt * 1.5));
  }
  const { o, a } = camAtual;
  const s = tremorCamera(sqrt((a.x - o.x) ** 2 + (a.y - o.y) ** 2 + (a.z - o.z) ** 2));
  perspective(camAtual.fov, width / height, 5, 30000);
  camera(o.x + s.ox, o.y + s.oy, o.z + s.oz, a.x + s.ax, a.y + s.ay, a.z + s.az, 0, 1, 0);
}

function tremer(forca) {
  tremores = tremores.filter((e) => relogio - e.t < 20);
  tremores.push({ t: relogio, forca });
}

function tremorCamera(distancia) {
  const T = replay ? replay.rt : relogio;
  let f = 0;
  for (const e of tremores) {
    const d = T - e.t;
    if (d >= 0 && d < 1.2) f += e.forca * exp(-d * 4.5);
  }
  const k = f * distancia * 0.006;
  return {
    ox: k * (sin(T * 61) + 0.5 * sin(T * 37 + 1)),
    oy: k * (sin(T * 53 + 2) + 0.5 * sin(T * 29 + 3)),
    oz: k * (sin(T * 47 + 4) + 0.5 * sin(T * 41 + 5)),
    ax: 1.6 * k * sin(T * 57 + 6),
    ay: 1.6 * k * sin(T * 43 + 7),
    az: 1.6 * k * sin(T * 51 + 8),
  };
}

function cameraReplay() {
  const r = replay.cam;
  const p = (replay.rt - replay.t0) / (replay.t1 - replay.t0);
  const a = constrain(r.a0 + p * r.giro, -1.35, 1.35);
  return {
    o: mundo(r.cx + r.raio * sin(a), r.cy - r.alt, r.cz + r.raio * cos(a), replay.ref),
    a: mundo(r.cx, r.cy, r.cz, replay.ref),
    fov: 0.95,
  };
}

const CAM_TV = { x: 2000, y: -1050, z: MEIO_Z };

function fovPorLargura(t) {
  return constrain(2 * atan(t / (width / height)), 0.42, 1.15);
}

function cameraTv() {
  if (faseJogo !== 'jogo') {
    return { o: CAM_TV, a: { x: 0, y: -60, z: MEIO_Z }, fov: fovPorLargura(0.62) };
  }
  const w = constrain((ball.z - 500) / 700, 0, 1);
  const f = mundo(0, 0, lerp(ball.z * 0.55 + 150, ball.z, w));
  return {
    o: CAM_TV,
    a: { x: -40, y: -90, z: constrain(f.z, 250, CESTA_B - 250) },
    fov: fovPorLargura(lerp(0.42, 0.52, w)),
  };
}

function desenharQuadra() {
  push();
  noStroke();
  texture(chaoImg);
  rotateX(HALF_PI);
  translate(0, (PISO_Z0 + PISO_Z1) / 2, 0);
  plane(2 * PISO_X, PISO_Z1 - PISO_Z0);
  pop();
}

function tempoRede() { return replay ? replay.rt : relogio; }

function desenharCesta(flip) {
  push();
  if (flip) {
    translate(0, 0, CESTA_B);
    rotateY(PI);
  }
  noStroke();
  push();
  fill(VERDE);
  translate(0, -40, BB_Z - 120);
  box(70, 80, 70);
  pop();
  push();
  fill(GRENA);
  translate(0, -170, BB_Z - 120);
  cylinder(8, 340);
  pop();
  push();
  fill(GRENA);
  translate(0, -335, BB_Z - 65);
  box(10, 10, 110);
  pop();

  push();
  translate(0, BB_BOTTOM - BB_H / 2, BB_Z - 1.5);
  push();
  translate(0, 0, -2.5);
  fill(GRENA);
  box(BB_W + 8, BB_H + 8, 2);
  translate(0, BB_H / 2 + 6, 1.5);
  fill(VERDE);
  box(BB_W + 8, 8, 6);
  pop();
  fill(240, 240, 245);
  box(BB_W, BB_H, 3);
  translate(0, BB_H / 2 - 30, 2);
  stroke(220, 30, 30);
  strokeWeight(3);
  noFill();
  rect(-30, -22, 60, 45);
  pop();

  push();
  noStroke();
  fill(220, 70, 20);
  translate(0, RIM_Y, BB_Z + 7);
  box(10, 3, 14);
  pop();

  push();
  translate(0, RIM_Y, 0);
  rotateX(HALF_PI);
  fill(230, 80, 20);
  torus(RIM_R + RIM_TUBE, RIM_TUBE, 32, 8);
  pop();

  const p = tempoRede() - rede[flip ? 'B' : 'A'];
  const b = p >= 0 && p < 1.4 ? sin(p * 16) * exp(-p * 3.2) : 0;
  const r1 = 18 + 4 * b, r2 = 14 + 7 * b, y1 = RIM_Y + 20 + 4 * abs(b), y2 = RIM_Y + 42 + 12 * abs(b);
  push();
  stroke(255, 255, 255, 210);
  strokeWeight(1.5);
  noFill();
  beginShape(LINES);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * TWO_PI, a2 = ((i + 0.5) / n) * TWO_PI, a3 = ((i + 1) / n) * TWO_PI;
    vertex(RIM_R * cos(a1), RIM_Y, RIM_R * sin(a1)); vertex(r1 * cos(a2), y1, r1 * sin(a2));
    vertex(RIM_R * cos(a3), RIM_Y, RIM_R * sin(a3)); vertex(r1 * cos(a2), y1, r1 * sin(a2));
    vertex(r1 * cos(a2), y1, r1 * sin(a2)); vertex(r2 * cos(a1), y2, r2 * sin(a1));
    vertex(r1 * cos(a2), y1, r1 * sin(a2)); vertex(r2 * cos(a3), y2, r2 * sin(a3));
  }
  endShape();
  pop();
  pop();
}

function desenharJogador(j) {
  const U = UNI[j.time];
  const off = j.agacha + j.salto;
  const sw = sin(j.passada) * 0.6 * j.mov;
  const pele = color(...j.pele);

  push();
  translate(j.x, 0, j.z);
  rotateY(j.angle);
  noStroke();

  push();
  translate(0, -0.5, 0);
  rotateX(HALF_PI);
  fill(0, 0, 0, 70);
  const ss = j.escala * map(constrain(-j.salto * j.escala, 0, 150), 0, 150, 1, 0.5);
  ellipse(0, 0, 60 * ss, 40 * ss);
  pop();

  scale(j.escala);

  const comp = 90 - j.agacha;
  for (const lado of [-1, 1]) {
    push();
    translate(lado * (10 + 6 * j.abre), -90 + off, 0);
    rotateZ(-lado * 0.15 * j.abre);
    rotateX(sw * lado);
    translate(0, comp / 2, 0);
    fill(pele);
    cylinder(6.5, comp, 10, 1);
    translate(0, comp / 2 - 22, 0);
    fill(...U.meiao);
    cylinder(7, 26, 10, 1);
    translate(0, 17, 5);
    fill(...U.tenis);
    box(13, 10, 26);
    pop();
  }

  push();
  translate(0, -90 + off, 0);
  rotateX(j.incl);
  translate(0, 90 - off, 0);

  push();
  translate(0, -95 + off, 0);
  fill(...U.calcao);
  box(36, 28, 22);
  pop();

  push();
  translate(0, -127 + off, 0);
  fill(...U.base);
  box(40, 52, 20);
  translate(0, 0, 10.2);
  texture(j.frente || U.camisa);
  plane(40, 52);
  translate(0, 0, -20.4);
  rotateY(PI);
  texture(j.costas || U.camisa);
  plane(40, 52);
  pop();

  push();
  translate(0, -158 + off, 0);
  fill(pele);
  cylinder(5, 10, 8, 1);
  translate(0, -14, 0);
  sphere(13, 12, 8);
  desenharCabelo(j, U);
  pop();

  for (const lado of [-1, 1]) {
    let b = lado < 0 ? j.bracoE : j.bracoD;
    if (b < 0.7) b -= sw * lado * 0.8;
    push();
    translate(lado * 22, -150 + off, 0);
    rotateZ(lado * 0.45 * j.abre);
    rotateX(b);
    translate(0, 32, 0);
    fill(pele);
    cylinder(5, 65, 10, 1);
    translate(0, -24, 0);
    fill(...(lado < 0 ? U.mangaE : U.mangaD));
    cylinder(7, 18, 10, 1);
    pop();
  }
  pop();
  pop();
}

function desenharCabelo(j, U) {
  push();
  if (j.estilo === 'curto') {
    translate(0, -4, -1);
    fill(...j.cabelo);
    sphere(12.5, 12, 8);
  } else if (j.estilo === 'black') {
    translate(0, -7, -2);
    fill(...j.cabelo);
    sphere(17, 12, 8);
  } else if (j.estilo === 'moicano') {
    translate(0, -12, -1);
    fill(...j.cabelo);
    box(4, 9, 24);
  } else if (U.acessorio) {
    translate(0, -4, 0);
    rotateX(HALF_PI);
    fill(...U.acessorio);
    torus(13, 1.8, 24, 6);
  }
  pop();
}

function desenharBola() {
  push();
  noStroke();
  translate(ball.x, -0.6, ball.z);
  rotateX(HALF_PI);
  const s = map(constrain(-ball.y, 0, 500), 0, 500, 24, 8);
  fill(0, 0, 0, 80);
  ellipse(0, 0, s, s);
  pop();

  push();
  translate(ball.x, ball.y, ball.z);
  rotate(ball.spin, ball.axis);
  noStroke();
  fill(230, 110, 30);
  sphere(BALL_R, 20, 16);
  fill(30);
  torus(BALL_R + 0.1, 0.45, 32, 4);
  rotateY(HALF_PI);
  torus(BALL_R + 0.1, 0.45, 32, 4);
  rotateX(HALF_PI);
  torus(BALL_R + 0.1, 0.45, 32, 4);
  pop();
}

function criarArena() {
  const torcedores = [];
  const peles = [[236, 196, 160], [205, 155, 115], [150, 100, 70], [110, 72, 48], [80, 52, 35]];
  const camisaDe = (tor) => {
    const r = random();
    if (tor === 'fla') return r < 0.55 ? VERMELHO : r < 0.95 ? PRETO : BRANCO;
    if (r < 0.34) return GRENA;
    if (r < 0.64) return VERDE;
    if (r < 0.9) return BRANCO;
    return random([[60, 60, 70], [30, 60, 120], [20, 20, 20]]);
  };
  const adicionar = (x, y, z, rot, tor) => {
    if (random() < 0.07) return;
    torcedores.push({
      x: x + random(-8, 8), y, z: z + random(-6, 6), rot: rot + random(-0.25, 0.25), s: random(0.88, 1.08),
      tor, g: floor(random(4)), camisa: camisaDe(tor), pele: random(peles),
    });
  };

  geoArquibancada = buildGeometry(() => {
    noStroke();
    for (let r = 0; r < FILEIRAS; r++) {
      const h = 32 + r * DEGRAU;
      const cimento = 46 + r * 3;
      for (const s of [-1, 1]) {
        const x = s * (ARQ_X + r * PROF + PROF / 2);
        fill(cimento, cimento + 2, cimento + 10);
        push();
        translate(x, -h / 2, MEIO_Z);
        box(PROF, h, CESTA_B + 2 * ARQ_Z);
        pop();
        for (let z = -ARQ_Z; z < CESTA_B + ARQ_Z - 1; z += 400) {
          fill(...[GRENA, BRANCO, VERDE][floor((z + ARQ_Z) / 400) % 3]);
          push();
          translate(x + s * 18, -h - 5, z + 200);
          box(PROF * 0.45, 10, 396);
          pop();
        }
        for (let z = -ARQ_Z + 30; z < CESTA_B + ARQ_Z; z += 58) adicionar(x - s * 8, -h, z, s > 0 ? -HALF_PI : HALF_PI, 'flu');
      }
      for (const e of [-1, 1]) {
        const z = e < 0 ? -(ARQ_Z + r * PROF + PROF / 2) : CESTA_B + ARQ_Z + r * PROF + PROF / 2;
        fill(cimento, cimento + 2, cimento + 10);
        push();
        translate(0, -h / 2, z);
        box(2 * ARQ_X, h, PROF);
        pop();
        for (let x = -ARQ_X; x < ARQ_X; x += 400) {
          const fla = e > 0 && x < 0;
          fill(...(fla ? (floor(x / 400) % 2 ? VERMELHO : PRETO) : [GRENA, BRANCO, VERDE][floor((x + ARQ_X) / 400) % 3]));
          push();
          translate(x + 200, -h - 5, z - e * 18);
          box(396, 10, PROF * 0.45);
          pop();
        }
        for (let x = -ARQ_X + 30; x < ARQ_X; x += 58) {
          const tor = e > 0 && x < -60 ? 'fla' : 'flu';
          adicionar(x, -h, z + e * 8, e < 0 ? 0 : PI, tor);
        }
      }
    }
    fill(28, 30, 38);
    push();
    translate(0, 2, MEIO_Z);
    box(2 * (ARQ_X + FILEIRAS * PROF) + 400, 2, CESTA_B + 2 * (ARQ_Z + FILEIRAS * PROF) + 400);
    pop();
  });

  for (const pose of [0, 1]) {
    for (const tor of ['flu', 'fla']) {
      geoTorcida[tor] = geoTorcida[tor] || [[null, null], [null, null], [null, null], [null, null]];
      for (let g = 0; g < 4; g++) {
        const lista = torcedores.filter((f) => f.tor === tor && f.g === g);
        if (!lista.length) continue;
        filaTorcida.push(() => {
          geoTorcida[tor][g][pose] = buildGeometry(() => {
            noStroke();
            for (const f of lista) desenharTorcedor(f, pose);
          });
        });
      }
    }
  }

  const fileira = (r) => ({ x: ARQ_X + r * PROF + PROF / 2, h: 32 + r * DEGRAU });
  for (const [z, r] of [[150, 3], [700, 7], [1270, 5], [1850, 8], [2400, 4]]) {
    const f = fileira(r);
    bandeiras.push({ x: -f.x, y: -f.h, z, tor: 'flu', fase: random(TWO_PI) });
  }
  for (const [x, r] of [[-500, 4], [400, 6]]) {
    const f = fileira(r);
    bandeiras.push({ x, y: -f.h, z: -(ARQ_Z + r * PROF + PROF / 2), tor: 'flu', fase: random(TWO_PI) });
  }
  for (const [x, r] of [[-600, 3], [-300, 6]]) {
    const f = fileira(r);
    bandeiras.push({ x, y: -f.h, z: CESTA_B + ARQ_Z + r * PROF + PROF / 2, tor: 'fla', fase: random(TWO_PI) });
  }

  telaoG = createGraphics(512, 256);
  telaoG.pixelDensity(1);
  telaoImg = createImage(512, 256);
}

function desenharTorcedor(f, pose) {
  push();
  translate(f.x, f.y, f.z);
  rotateY(f.rot);
  scale(f.s);
  fill(...f.camisa);
  push(); translate(0, -34, 0); box(24, 68, 16); pop();
  fill(...f.pele);
  push(); translate(0, -77, 1); sphere(9, 5, 3); pop();
  fill(...f.camisa);
  for (const s of [-1, 1]) {
    push();
    if (pose) {
      translate(s * 13, -66, 0);
      rotateZ(s * 0.35);
      translate(0, -15, 0);
    } else {
      translate(s * 16, -50, 2);
    }
    box(7, 30, 7);
    pop();
  }
  pop();
}

function desenharArena() {
  noStroke();
  model(geoArquibancada);
  const t = tReal();
  const final = faseJogo === 'jogo' && quarto >= 4 && tempoQuarto < 15;
  for (const tor of ['flu', 'fla']) {
    const eu = euforia[tor] > t, tr = tristeza[tor] > t && !eu;
    for (let g = 0; g < 4; g++) {
      const ph = t * (eu ? 9 : final ? 5 : 2.2) + g * 1.7;
      const amp = eu ? 16 : tr ? 0 : final ? 6 : 2.5;
      const pose = eu && sin(ph * 0.5 + g) > -0.4 ? 1 : 0;
      const geo = geoTorcida[tor][g][pose] || geoTorcida[tor][g][0];
      if (!geo) continue;
      push();
      translate(0, -abs(sin(ph)) * amp, 0);
      model(geo);
      pop();
    }
  }
  for (const b of bandeiras) desenharBandeira(b, t);
  desenharLeds(t);
  desenharTelao();
}

function desenharBandeira(b, t) {
  const eu = euforia[b.tor] > t;
  push();
  translate(b.x, b.y, b.z);
  fill(200);
  push();
  translate(0, -150, 0);
  cylinder(2, 300);
  pop();
  translate(0, -255 - (eu ? 30 * abs(sin(t * 6)) : 0), 0);
  rotateY(sin(t * (eu ? 6 : 2.4) + b.fase) * 0.6 + (b.x < -500 ? HALF_PI : 0));
  translate(65, 0, 0);
  rotateZ(sin(t * 3 + b.fase) * 0.08);
  texture(bandeiraImg[b.tor]);
  plane(130, 85);
  pop();
}

function desenharLeds(t) {
  const u0 = (t * 0.035) % 0.5;
  const x = SIDELINE_X + 170, h = 85;
  const placa = (ax, az, bx, bz) => {
    push();
    texture(ledImg);
    beginShape();
    vertex(ax, -h, az, u0, 0);
    vertex(bx, -h, bz, u0 + 0.5, 0);
    vertex(bx, 0, bz, u0 + 0.5, 1);
    vertex(ax, 0, az, u0, 1);
    endShape(CLOSE);
    pop();
  };
  const dupla = (ax, az, bx, bz, nx, nz) => {
    placa(ax, az, bx, bz);
    placa(bx + nx * 3, bz + nz * 3, ax + nx * 3, az + nz * 3);
  };
  dupla(-x, CESTA_B, -x, 0, -1, 0);
  dupla(x, CESTA_B, x, 0, -1, 0);
  dupla(-650, BASELINE_Z - 230, 650, BASELINE_Z - 230, 0, -1);
  dupla(650, FUNDO_B + 230, -650, FUNDO_B + 230, 0, 1);
}

function desenharTelao() {
  atualizarTelao();
  push();
  translate(0, -1020, MEIO_Z);
  fill(25, 25, 30);
  box(330, 190, 330);
  for (let i = 0; i < 4; i++) {
    push();
    rotateY((i * PI) / 2);
    translate(0, 0, 166);
    texture(telaoImg);
    plane(300, 165);
    pop();
  }
  fill(...GRENA);
  push(); translate(0, 108, 0); box(340, 22, 340); pop();
  fill(...VERDE);
  push(); translate(0, -105, 0); box(340, 18, 340); pop();
  stroke(70);
  strokeWeight(2);
  for (const s of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line(s[0] * 150, -110, s[1] * 150, s[0] * 150, -1800, s[1] * 150);
  pop();
}

function atualizarTelao() {
  const chave = `${placar.flu}|${placar.fla}|${quarto}|${ceil(tempoQuarto)}|${replay ? 1 : 0}|${faseJogo}|${jogada && jogada.nome === 'Bola ao alto'}`;
  if (chave === telaoCache) return;
  telaoCache = chave;
  const g = telaoG;
  g.background(8, 10, 14);
  g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textFont('Impact');
  if (replay) {
    g.fill(...GRENA); g.rect(0, 0, 512, 256);
    g.fill(...VERDE); g.rect(0, 200, 512, 56);
    g.fill(255); g.textSize(96); g.text('REPLAY', 256, 112);
  } else {
    g.fill(...GRENA); g.rect(0, 0, 256, 150);
    g.fill(...VERMELHO); g.rect(256, 0, 256, 150);
    g.fill(...VERDE); g.rect(0, 0, 18, 150);
    g.fill(...PRETO); g.rect(494, 0, 18, 150);
    g.fill(255);
    g.textSize(40); g.text('FLU', 128, 34); g.text('FLA', 384, 34);
    g.textSize(92); g.text(placar.flu, 128, 98); g.text(placar.fla, 384, 98);
    g.fill(245, 200, 40);
    g.textSize(64);
    const rot = jogada && jogada.nome === 'Bola ao alto' ? 'FLU x FLA' : faseJogo === 'fim' ? 'FINAL' : `${nomeQuartoCurto()}  ${formatarTempo(tempoQuarto)}`;
    g.text(rot, 256, 204);
  }
  telaoImg.copy(g, 0, 0, 512, 256, 0, 0, 512, 256);
  telaoImg.setModified(true);
}

const LISTRAS = {
  flu: { cores: [GRENA, BRANCO, VERDE, BRANCO], larguras: [32, 9, 32, 9], vertical: true },
  fla: { cores: [VERMELHO, PRETO], larguras: [26, 26], vertical: false },
  arb: { cores: [[235, 235, 235], PRETO], larguras: [16, 9], vertical: true },
  bandeiraFlu: { cores: [GRENA, BRANCO, VERDE], larguras: [67, 66, 67], vertical: true },
  bandeiraFla: { cores: [VERMELHO, PRETO], larguras: [34, 33], vertical: false },
};

function pintarListras(g, L) {
  g.noStroke();
  const tam = L.vertical ? g.width : g.height;
  for (let p = 0, i = 0; p < tam; i++) {
    const w = L.larguras[i % L.larguras.length];
    g.fill(...L.cores[i % L.cores.length]);
    if (L.vertical) g.rect(p, 0, w, g.height);
    else g.rect(0, p, g.width, w);
    p += w;
  }
}

function paraImagem(g) {
  const img = g.get();
  g.remove();
  return img;
}

function listras(L) {
  const g = createGraphics(200, 200);
  g.pixelDensity(1);
  pintarListras(g, L);
  return paraImagem(g);
}

function camisaLisa(time) {
  const g = createGraphics(200, 260);
  g.pixelDensity(1);
  pintarListras(g, LISTRAS[time]);
  return paraImagem(g);
}

function criarCamisas(nome, time) {
  const g = createGraphics(200, 260);
  g.pixelDensity(1);
  pintarListras(g, LISTRAS[time]);
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textFont('Impact');
  let tam = 64;
  g.textSize(tam);
  while (g.textWidth(nome) > 176 && tam > 20) {
    tam -= 2;
    g.textSize(tam);
  }
  g.stroke(...TIMES[time].borda);
  g.strokeWeight(tam * 0.1);
  g.fill(255);
  g.text(nome, 100, 80);
  return { costas: paraImagem(g) };
}

function criarTexturas() {
  UNI.flu = { ...TIMES.flu, base: GRENA, camisa: camisaLisa('flu') };
  UNI.fla = { ...TIMES.fla, base: VERMELHO, camisa: camisaLisa('fla') };
  UNI.arb = {
    calcao: PRETO, meiao: PRETO, tenis: PRETO,
    mangaE: PRETO, mangaD: PRETO, acessorio: null, base: PRETO,
    camisa: listras(LISTRAS.arb),
  };

  bandeiraImg.flu = listras(LISTRAS.bandeiraFlu);
  bandeiraImg.fla = listras(LISTRAS.bandeiraFla);

  const led = createGraphics(2048, 64);
  led.pixelDensity(1);
  led.background(10, 10, 14);
  led.textFont('Impact');
  led.textSize(44);
  led.textAlign(LEFT, CENTER);
  const frases = [['FLUMINENSE', GRENA], ['◆', VERDE], ['TRICOLOR', [255, 255, 255]], ['◆', GRENA], ['BASQUETE 3D', VERDE], ['◆', [255, 255, 255]]];
  for (let k = 0, x = 20; k < 2; k++) {
    x = 20 + k * 1024;
    for (const [txt, cor] of frases) {
      led.fill(...cor.map((c) => min(255, c + 60)));
      led.text(txt, x, 34);
      x += led.textWidth(txt) + 28;
    }
  }
  ledImg = led.get();
  led.remove();

  const L = 2 * PISO_X, C = PISO_Z1 - PISO_Z0;
  const g = createGraphics(L / 2, C / 2);
  g.pixelDensity(1);
  g.push();
  g.scale(0.5);
  g.translate(PISO_X, -PISO_Z0);

  g.noStroke();
  g.fill(...VERDE);
  g.rect(-PISO_X, PISO_Z0, L, C);
  g.fill(...GRENA);
  g.rect(-SIDELINE_X - 16, BASELINE_Z - 16, 2 * SIDELINE_X + 32, FUNDO_B - BASELINE_Z + 32);

  g.stroke(140, 92, 50);
  g.strokeWeight(1.5);
  for (let x = -SIDELINE_X; x < SIDELINE_X; x += 16) {
    let z = BASELINE_Z - random(0, 250);
    while (z < FUNDO_B) {
      const len = random(160, 320);
      const t = random(-14, 10);
      g.fill(214 + t, 160 + t, 100 + t * 0.8);
      const z0 = max(z, BASELINE_Z), z1 = min(z + len, FUNDO_B);
      if (z1 > z0) g.rect(x, z0, 16, z1 - z0);
      z += len;
    }
  }

  for (const flip of [false, true]) {
    g.push();
    if (flip) {
      g.translate(0, CESTA_B);
      g.scale(1, -1);
    }
    g.noStroke();
    g.fill(110, 50, 20, 28);
    g.beginShape();
    g.vertex(-X3, BASELINE_Z);
    for (let a = -asin(X3 / R3); a <= asin(X3 / R3); a += 0.03) g.vertex(R3 * sin(a), R3 * cos(a));
    g.vertex(X3, BASELINE_Z);
    g.endShape(CLOSE);
    g.fill(...GRENA);
    g.rect(-245, BASELINE_Z, 490, 580);
    g.fill(GRENA[0], GRENA[1], GRENA[2], 90);
    g.arc(0, LANCE_Z, 360, 360, 0, PI);

    g.noFill();
    g.stroke(255);
    g.strokeWeight(5);
    g.rect(-245, BASELINE_Z, 490, 580);
    g.circle(0, LANCE_Z, 360);
    g.arc(0, 0, 250, 250, 0, PI);
    const zc = sqrt(R3 * R3 - X3 * X3);
    g.line(-X3, BASELINE_Z, -X3, zc);
    g.line(X3, BASELINE_Z, X3, zc);
    g.beginShape();
    for (let a = -asin(X3 / R3); a <= asin(X3 / R3) + 0.001; a += 0.02) g.vertex(R3 * sin(a), R3 * cos(a));
    g.endShape();
    g.pop();
  }

  g.noFill();
  g.stroke(255);
  g.strokeWeight(5);
  g.rect(-SIDELINE_X, BASELINE_Z, 2 * SIDELINE_X, FUNDO_B - BASELINE_Z);
  g.line(-SIDELINE_X, MEIO_Z, SIDELINE_X, MEIO_Z);

  g.noStroke();
  g.fill(...GRENA); g.circle(0, MEIO_Z, 360);
  g.fill(...BRANCO); g.circle(0, MEIO_Z, 320);
  g.fill(...VERDE); g.circle(0, MEIO_Z, 290);
  g.fill(...BRANCO); g.circle(0, MEIO_Z, 230);
  g.fill(...GRENA);
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textFont('Impact');
  g.textSize(96);
  g.text('FLU', 0, MEIO_Z + 6);

  g.fill(255);
  g.textSize(84);
  g.text('F L U M I N E N S E', 0, (BASELINE_Z + PISO_Z0) / 2);
  g.push();
  g.translate(0, (FUNDO_B + PISO_Z1) / 2);
  g.rotate(PI);
  g.text('F L U M I N E N S E', 0, 0);
  g.pop();
  g.textSize(64);
  for (const lado of [-1, 1]) {
    for (const zt of [500, MEIO_Z, CESTA_B - 500]) {
      g.push();
      g.translate(lado * (SIDELINE_X + 125), zt);
      g.rotate(lado * HALF_PI);
      g.text('T R I C O L O R', 0, 0);
      g.pop();
    }
  }
  g.pop();
  chaoImg = g.get();
  g.remove();
}

const CSS = `
.hud{position:absolute;pointer-events:none;font-family:Oswald,Impact,'Arial Narrow',sans-serif;color:#fff;letter-spacing:1px;z-index:5}
#placar{top:14px;left:50%;transform:translateX(-50%);display:flex;align-items:stretch;border-radius:6px;overflow:hidden;box-shadow:0 6px 22px rgba(0,0,0,.55);font-weight:700}
#placar .t{display:flex;align-items:center;gap:12px;padding:4px 16px;font-size:24px;position:relative}
#placar .flu{background:#7a122e;border-left:9px solid #006847}
#placar .fla{background:#c8102e;border-right:9px solid #18181a}
#placar .t.posse::after{content:'';position:absolute;left:12px;right:12px;bottom:3px;height:4px;background:#f5c828;border-radius:2px}
#placar .pts{font-size:34px;min-width:46px;text-align:center}
#placar .rel{background:#101014;padding:3px 18px;text-align:center;line-height:1.05;min-width:96px}
#placar .q{font-size:13px;opacity:.75}
#placar .tm{font-size:28px}
#placar .tm.urgente{color:#ff4d4d}
#placar .s24{background:#f5c828;color:#111;padding:0 12px;display:flex;align-items:center;font-size:22px;min-width:30px;justify-content:center}
#placar .s24:empty{display:none}
#msg{top:24%;left:50%;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;font-weight:700;font-size:88px;line-height:1}
#msg .sub{font-size:24px;letter-spacing:2px;margin-top:8px;text-shadow:2px 2px 0 #000}
#aviso{bottom:86px;left:50%;transform:translateX(-50%);padding:6px 18px;font-size:20px;border-radius:4px;background:rgba(0,0,0,.7);white-space:nowrap}
#jogada{bottom:24px;left:50%;transform:translateX(-50%);font-size:22px;padding:8px 22px;letter-spacing:2px;white-space:nowrap;font-weight:700}
#tela{inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;background:radial-gradient(ellipse at center,rgba(0,0,0,.25),rgba(0,0,0,.7));z-index:6;transition:opacity .7s}
#tela .tit{font-size:76px;font-weight:700;text-shadow:4px 4px 0 #000}
#tela .mini{font-size:20px;letter-spacing:6px;opacity:.85}
#tela .sub{font-size:24px;letter-spacing:4px}
#tela .x{opacity:.7;margin:0 10px}
#tela .cflu{color:#fff;text-shadow:4px 4px 0 #006847,8px 8px 0 #7a122e}
#tela .cfla{color:#fff;text-shadow:4px 4px 0 #18181a,8px 8px 0 #c8102e}
#tela .elencos{display:flex;flex-direction:column;gap:8px;font-size:20px}
#tela .bflu,#tela .bfla{padding:6px 16px;border-radius:4px}
#tela .bflu{background:#7a122e;border-left:8px solid #006847}
#tela .bfla{background:#c8102e;border-left:8px solid #18181a}
#tela .placarTela{font-size:64px;font-weight:700;display:flex;gap:6px;align-items:center}
#tela .dica{font-size:16px;opacity:.7;margin-top:10px;letter-spacing:3px}
.barra{left:0;right:0;height:0;background:#000;transition:height .35s;z-index:4}
#barraC{top:0}#barraB{bottom:0}
body.replay .barra{height:9vh}
#selo{top:calc(9vh + 16px);right:26px;display:none;font-size:26px;font-weight:700;background:rgba(0,0,0,.6);padding:6px 16px;border-left:8px solid #006847;border-right:8px solid #7a122e}
#selo .rp{color:#f5c828;margin-right:8px}
body.replay #selo{display:block}
body.replay #msg,body.replay #aviso,body.replay #jogada{opacity:0}
#wipe{inset:0;transform:translateX(-130%);background:repeating-linear-gradient(115deg,#7a122e 0 110px,#fff 110px 130px,#006847 130px 240px,#fff 240px 260px);z-index:7}
#wipe.on{animation:wipe .75s ease-in-out}
@keyframes wipe{0%{transform:translateX(-130%)}100%{transform:translateX(130%)}}
#flash{inset:0;background:rgba(255,40,40,0);z-index:3}
#flash.on{animation:flash 1.1s}
@keyframes flash{0%{background:rgba(255,40,40,.45)}100%{background:rgba(255,40,40,0)}}
#ajuda{bottom:10px;left:14px;font-size:13px;opacity:.65;font-family:monospace;letter-spacing:0}
#pausa{inset:0;display:none;align-items:center;justify-content:center;font-size:80px;font-weight:700;background:rgba(0,0,0,.45);z-index:8}
body.pausado #pausa{display:flex}
`;

function criarHud() {
  createElement('style', CSS);
  const div = (id, html = '', cls = 'hud') => {
    const d = createDiv(html);
    d.id(id);
    d.elt.className = cls;
    el[id] = d;
    return d;
  };
  div('placar',
    `<div class="t flu" id="tFlu"><span>FLU</span><span class="pts" id="ptsFlu">0</span></div>` +
    `<div class="rel"><div class="q" id="quarto">1º QUARTO</div><div class="tm" id="tempo">2:00</div></div>` +
    `<div class="t fla" id="tFla"><span class="pts" id="ptsFla">0</span><span>FLA</span></div>` +
    `<div class="s24" id="t24">24</div>`);
  for (const id of ['tFlu', 'tFla', 'ptsFlu', 'ptsFla', 'quarto', 'tempo', 't24']) el[id] = select('#' + id);
  div('msg');
  div('aviso');
  div('jogada');
  div('tela');
  div('barraC', '', 'hud barra');
  div('barraB', '', 'hud barra');
  div('selo');
  div('wipe');
  div('flash');
  div('pausa', 'PAUSADO');
  div('ajuda', 'C: câmera livre/TV · P: pausa · ESPAÇO: pular replay');
  el.msg.hide();
  el.aviso.hide();
  el.jogada.hide();
}

function setTxt(id, v) {
  v = String(v);
  if (cacheHud[id] === v) return;
  cacheHud[id] = v;
  el[id].html(v);
}

function nomeQuartoCurto() { return quarto <= 4 ? `${quarto}º Q` : 'PRORR.'; }

function formatarTempo(s) {
  if (s >= 10) return `${floor(s / 60)}:${nf(floor(s % 60), 2)}`;
  return s.toFixed(1);
}

function atualizarHud() {
  setTxt('ptsFlu', placar.flu);
  setTxt('ptsFla', placar.fla);
  setTxt('quarto', quarto <= 4 ? `${quarto}º QUARTO` : 'PRORROGAÇÃO');
  setTxt('tempo', formatarTempo(tempoQuarto));
  setTxt('t24', faseJogo === 'jogo' && tempo24 < tempoQuarto ? ceil(tempo24) : '');
  const posse = faseJogo === 'jogo' && jogada && jogada.time ? jogada.time : null;
  if (cacheHud.posse !== posse) {
    cacheHud.posse = posse;
    el.tFlu.elt.classList.toggle('posse', posse === 'flu');
    el.tFla.elt.classList.toggle('posse', posse === 'fla');
  }
  const urg = tempoQuarto < 10 && faseJogo === 'jogo';
  if (cacheHud.urg !== urg) {
    cacheHud.urg = urg;
    el.tempo.elt.classList.toggle('urgente', urg);
  }
  const t = tReal();
  if (msgAte && t > msgAte) { msgAte = 0; el.msg.hide(); }
  if (avisoAte && t > avisoAte) { avisoAte = 0; el.aviso.hide(); }
}

function mensagem(titulo, sub, estilo, pequeno = false, dur = 2.4) {
  const sombras = {
    flu: ['#fff', '#006847', '#7a122e'],
    fla: ['#fff', '#18181a', '#c8102e'],
    erro: ['#ff5050', '#5a0000', '#000'],
    airball: ['#ff9a1f', '#6b2a00', '#000'],
  }[estilo] || ['#fff', '#000', '#333'];
  el.msg.html(`${titulo}<div class="sub">${sub}</div>`);
  el.msg.style('color', sombras[0]);
  el.msg.style('text-shadow', `4px 4px 0 ${sombras[1]}, 8px 8px 0 ${sombras[2]}, 0 0 30px rgba(0,0,0,.6)`);
  el.msg.style('font-size', pequeno ? '52px' : '88px');
  el.msg.show();
  msgAte = tReal() + dur;
}

function msgDiv(mostrar) {
  if (!mostrar) { el.msg.hide(); msgAte = 0; }
}

function aviso(txt, time) {
  el.aviso.html(txt);
  el.aviso.style('background', time ? TIMES[time].css : 'rgba(0,0,0,.7)');
  el.aviso.style('border-left', time ? `8px solid ${TIMES[time].css2}` : 'none');
  el.aviso.show();
  avisoAte = tReal() + 2;
}

function banner(time, nome) {
  el.jogada.html(time ? `${sigla(time)} · ${nome.toUpperCase()}` : nome.toUpperCase());
  el.jogada.style('background', time ? TIMES[time].css : 'rgba(10,10,14,.85)');
  el.jogada.style('border-left', `10px solid ${time ? TIMES[time].css2 : '#444'}`);
  el.jogada.style('border-right', `10px solid ${time ? TIMES[time].css2 : '#444'}`);
  el.jogada.show();
}

function mostrarTela(html) {
  el.tela.html(html);
  el.tela.style('opacity', '1');
}

function esconderTela() {
  el.tela.style('opacity', '0');
}

function limpar() {
  const w = el.wipe.elt;
  w.classList.remove('on');
  void w.offsetWidth;
  w.classList.add('on');
}

function buzina() {
  const f = el.flash.elt;
  f.classList.remove('on');
  void f.offsetWidth;
  f.classList.add('on');
}

function keyPressed() {
  if (key === 'c' || key === 'C') {
    camLivre = !camLivre;
    camCorte = true;
    aviso(camLivre ? 'CÂMERA LIVRE · arraste o mouse' : 'CÂMERA AUTOMÁTICA', null);
  } else if (key === 'p' || key === 'P') {
    pausado = !pausado;
    document.body.classList.toggle('pausado', pausado);
  } else if (key === ' ') {
    if (replay) terminarReplay();
    else if (faseJogo === 'intervalo') iniciarPeriodo();
    else if (faseJogo === 'fim') novoJogo();
    return false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  ajustarPerspectiva();
}

function habil(j, tipo) {
  return j.hab[tipo] * (j.time === 'flu' ? 1.03 : 1);
}
