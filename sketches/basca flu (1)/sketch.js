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
const FUNDO_Z = 1650;
const R3 = 675, X3 = 660;
const BRACO_BOLA = 65 + BALL_R * 0.8;

const GRENA = [122, 18, 46];
const VERDE = [0, 104, 71];
const BRANCO = [245, 245, 245];

const T_WAIT = 2.2;

const ELENCO = [
  { numero: 10, pele: [150, 100, 70], cabelo: [30, 20, 15], estilo: 'curto', escala: 1.0 },
  { numero: 7, pele: [236, 196, 160], cabelo: [205, 165, 85], estilo: 'curto', escala: 0.94 },
  { numero: 23, pele: [92, 58, 38], cabelo: [18, 14, 10], estilo: 'black', escala: 1.07 },
  { numero: 11, pele: [205, 155, 115], cabelo: null, estilo: 'careca', escala: 0.98 },
  { numero: 33, pele: [125, 82, 55], cabelo: [25, 18, 12], estilo: 'moicano', escala: 1.12 },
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

let jogadores = [];
let ball = {
  x: 0, y: -BALL_R, z: 150,
  vx: 0, vy: 0, vz: 0,
  spin: 0, axis: [1, 0, 0], fase: 0,
  modo: 'livre', dono: null,
  passe: null, lance: null, ultimoPasse: null,
  bounces: 0, tocou: false,
};
let jogada = null;
let indiceJogada = -1;
let saco = [];
let ocupados = [];
let marcou = false;
let resultadoMostrado = false;
let pontos = 0, cestas = 0, arremessos = 0;
let msgDiv, hudDiv, jogadaDiv;
let camisaTex, chaoTex;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  perspective(PI / 3, width / height, 1, 20000);
  camera(650, -780, 1450, 0, -120, 260, 0, 1, 0);
  criarTexturas();

  jogadores = ELENCO.map(criarJogador);
  jogadores.forEach((j, i) => { j.x = -400 + i * 200; j.z = 550; });

  msgDiv = criarTexto({
    top: '14%', left: '50%', transform: 'translate(-50%, -50%)',
    'text-align': 'center', 'white-space': 'nowrap',
    font: 'bold 96px Impact, "Arial Black", sans-serif',
  });
  msgDiv.hide();

  hudDiv = criarTexto({
    top: '12px', left: '16px',
    font: '16px monospace', color: '#fff', 'text-shadow': '1px 1px 2px #000',
  });

  jogadaDiv = criarTexto({
    bottom: '24px', left: '50%', transform: 'translateX(-50%)',
    font: 'bold 22px "Arial Black", sans-serif', color: '#fff',
    background: 'rgba(122,18,46,0.88)', 'border-left': '10px solid rgb(0,104,71)',
    'border-right': '10px solid rgb(0,104,71)',
    padding: '8px 20px', 'letter-spacing': '2px', 'white-space': 'nowrap',
  });

  novaJogada();
}

function criarTexto(estilos) {
  const d = createDiv('');
  d.style('position', 'absolute');
  d.style('pointer-events', 'none');
  for (const k in estilos) d.style(k, estilos[k]);
  return d;
}

function criarJogador(info) {
  return {
    ...info,
    x: 0, z: 400, angle: PI,
    alvo: null, vel: 450, foco: null, manual: false,
    passada: 0, mov: 0,
    bracoE: 0.3, bracoD: 0.3, agacha: 0, salto: 0, incl: 0, abre: 0,
    recup: null, festa: null, festaPendente: false,
    tex: criarNumeroTex(info.numero),
  };
}

function draw() {
  background(18, 26, 28);
  orbitControl(2, 2, 0.1);

  ambientLight(90);
  directionalLight(255, 250, 235, 0.4, 1, -0.6);
  pointLight(255, 220, 180, 0, -900, 300);

  atualizar(min(deltaTime / 1000, 0.05));

  desenharQuadra();
  desenharCesta();
  for (const j of jogadores) desenharJogador(j);
  desenharBola();

  const aprov = arremessos ? round((100 * cestas) / arremessos) : 0;
  hudDiv.html(
    `<b style="font-size:24px">${pontos} pontos</b><br>` +
    `Cestas: ${cestas} / ${arremessos} (${aprov}%)<br>` +
    `<span style="font-size:12px;opacity:.7">arraste o mouse: girar câmera</span>`
  );
}

function agora() { return millis() / 1000; }

function atualizar(dt) {
  for (const j of jogadores) poseBase(j);
  rodarJogada();
  for (const j of jogadores) mover(j, dt);
  atualizarBola(dt);
}

function sortearJogada() {
  if (!saco.length) {
    saco = shuffle(JOGADAS.map((_, i) => i));
    if (saco[0] === indiceJogada) saco.push(saco.shift());
  }
  return saco.shift();
}

function novaJogada() {
  indiceJogada = sortearJogada();
  const J = JOGADAS[indiceJogada];

  ocupados = [];
  for (const j of jogadores) j.destino = null;
  const roteiro = J.montar(shuffle(jogadores.slice()));
  for (const j of jogadores) if (!j.destino) j.destino = posicao(250, 740);

  ball.ultimoPasse = null;
  jogada = {
    i: 0,
    etapas: [
      juntos(...jogadores.map((j) => correr(j, j.destino.x, j.destino.z, 520))),
      reposicao(roteiro.dono),
      ...roteiro.etapas,
      aguardarResultado(),
      esperar(T_WAIT),
    ],
  };
  jogadaDiv.html('▶ ' + J.nome.toUpperCase());
  msgDiv.hide();
}

function rodarJogada() {
  const e = jogada.etapas[jogada.i];
  if (!e) { novaJogada(); return; }
  if (!e.iniciou) {
    e.iniciou = true;
    e.t0 = agora();
    if (e.inicio) e.inicio();
  }
  if (e.passo(agora() - e.t0)) jogada.i++;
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
      passar(a, b, true),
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

function aguardarResultado() {
  return { passo: (t) => (resultadoMostrado && (ball.bounces >= 2 || t > 3)) || t > 6 };
}

function correr(j, x, z, vel, comBola = false) {
  return {
    inicio() {
      j.alvo = { x, z };
      j.vel = vel;
      if (comBola) { ball.dono = j; ball.modo = 'drible'; }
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

function reposicao(j) {
  return {
    inicio() { iniciarPasse(null, j); },
    passo() {
      if (ball.modo === 'passe') {
        j.bracoE = j.bracoD = 1.3;
        return false;
      }
      ball.modo = 'drible';
      return true;
    },
  };
}

function passar(de, para, quicado = false) {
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
        const k = easeInOut(constrain(t / 0.35, 0, 1));
        de.bracoE = de.bracoD = lerp(1.0, quicado ? 1.2 : 1.65, k);
        de.agacha = quicado ? 6 + 10 * k : 6;
        if (t >= 0.35) {
          this.solto = true;
          iniciarPasse(de, para, { quicado });
          de.recup = { t0: agora(), salto0: 0, bracoE: 1.65, bracoD: 1.65, segurar: 0 };
        }
        return false;
      }
      return ball.dono === para;
    },
  };
}

function arremessar(j, o = {}) {
  const tp = o.prep ?? 0.7, ts = 0.35;
  const altura = o.fade ? -36 : -28;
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
      }
      const k = constrain((t - tp) / ts, 0, 1);
      j.bracoE = j.bracoD = lerp(1.7, 2.7, easeInOut(k));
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

      const D = sqrt(j.x * j.x + j.z * j.z);
      const dif = constrain((D - 250) / 500, 0, 1);
      const m = o.fade ? 1.35 : 1;
      lancar(j, {
        alfa: lerp(56, 50, dif) + (o.fade ? 4 : 0),
        ev: lerp(0.006, 0.012, dif) * m,
        ea: lerp(0.4, 0.7, dif) * m,
        ey: lerp(0.01, 0.015, dif) * m,
        fraco: random() < 0.08,
        tipo: 'arremesso',
        pontos: valorDoArremesso(j),
        titulo: o.titulo,
      });
      j.recup = { t0: agora(), salto0: altura, bracoE: 2.7, bracoD: 2.7, segurar: 0, incl: j.incl };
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

function bandeja(j) {
  return {
    inicio() {
      const v = dirCesta(j);
      this.ini = { x: j.x, z: j.z };
      this.fim = deslocar(j, v, v.d - 95, 0);
      this.ang = atan2(-j.x, -j.z);
      ball.dono = j;
      ball.modo = 'mao';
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
      return finalizarComUmaMao(j, (t - T1) / T2, 'bandeja', 'BANDEJA!');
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
      this.s = s;
      ball.dono = j;
      ball.modo = 'mao';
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
      return finalizarComUmaMao(j, k, 'bandeja', 'EURO STEP!');
    },
  };
}

function finalizarComUmaMao(j, k, tipo, titulo) {
  k = constrain(k, 0, 1);
  j.mov = 0.7;
  j.agacha = 0;
  j.salto = -55 * sin(k * HALF_PI);
  j.bracoD = lerp(1.0, 2.95, easeInOut(k));
  j.bracoE = lerp(1.0, 1.9, k);
  ball.modo = 'maoD';
  if (k < 1) return false;
  lancar(j, { alfa: 62, ev: 0.035, ea: 2.0, ey: 0.07, tipo, pontos: 2, titulo });
  j.recup = { t0: agora(), salto0: -55, bracoE: 1.9, bracoD: 2.95, segurar: 0.05 };
  return true;
}

function bandejaForca(j) {
  return {
    inicio() {
      const v = dirCesta(j);
      this.ini = { x: j.x, z: j.z };
      this.meio = deslocar(j, v, v.d - 125, 0);
      this.fim = deslocar(j, v, v.d - 80, 0);
      this.ang = atan2(-j.x, -j.z);
      ball.dono = j;
      ball.modo = 'mao';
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
      lancarTabela(j, { T: 0.72, ex: 14, ey: 22, ew: 0.07, tipo: 'bandeja', pontos: 2, titulo: 'BANDEJA DE FORÇA!' });
      j.recup = { t0: agora(), salto0: -60, bracoE: 2.9, bracoD: 2.9, segurar: 0.05 };
      return true;
    },
  };
}

function picoEnterrada(j) {
  return -345 / j.escala + 150 - BRACO_BOLA * cos(3.05);
}

function enterrar(j) {
  return {
    inicio() {
      const v = dirCesta(j);
      this.ini = { x: j.x, z: j.z };
      this.meio = deslocar(j, v, v.d - 100, 0);
      this.fim = deslocar(j, v, v.d - 30, 0);
      this.ang = atan2(-j.x, -j.z);
      this.pico = picoEnterrada(j);
      this.solto = false;
      ball.dono = j;
      ball.modo = 'mao';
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
        cravar(j, 'ENTERRADA!');
      }
      if (t < T1 + T2 + T3) return false;
      j.recup = { t0: agora(), salto0: this.pico, bracoE: 2.75, bracoD: 2.75, segurar: 0.35 };
      return true;
    },
  };
}

function ponteAerea(a, b) {
  return {
    inicio() {
      const v = dirCesta(b);
      this.ini = { x: b.x, z: b.z };
      this.meio = deslocar(b, v, v.d - 100, 0);
      this.fim = deslocar(b, v, v.d - 30, 0);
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
          a.recup = { t0: agora(), salto0: 0, bracoE: 2.4, bracoD: 2.4, segurar: 0 };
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
        cravar(b, 'PONTE AÉREA!');
      }
      if ((this.solto && t > this.tSolto + 0.12) || t > this.tPega + 1.5) {
        b.recup = { t0: agora(), salto0: this.pico, bracoE: 2.75, bracoD: 2.75, segurar: 0.35 };
        return true;
      }
      return false;
    },
  };
}

function cravar(j, titulo) {
  ball.vx = -ball.x / 0.09;
  ball.vz = -ball.z / 0.09;
  ball.vy = 450;
  soltarBola(j, { tipo: 'enterrada', pontos: 2, titulo }, atan2(-ball.x, -ball.z));
}

function poseBase(j) {
  const t = agora();
  j.foco = null;
  j.manual = false;
  j.bracoE = j.bracoD = 0.3 + 0.03 * sin(t * 2 + j.numero);
  j.agacha = 6;
  j.salto = 0;
  j.incl = 0;
  j.abre = 0;

  if (ball.dono === j && ball.modo === 'mao') j.bracoE = j.bracoD = 1.0;
  if (ball.dono === j && ball.modo === 'drible') {
    j.bracoD = 0.45 + 0.2 * abs(sin(ball.fase));
    j.agacha = 10;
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
    t0: agora(),
    dur: o.dur ?? constrain(d / 850, 0.35, 1.1) * (o.quicado ? 1.15 : 1),
    arco: o.arco ?? constrain(d * 0.12, 15, 120),
    quicado: !!o.quicado,
    fixo: o.fixo || null,
  };
  ball.modo = 'passe';
  ball.dono = null;
  ball.axis = [dz / d, 0, -dx / d];
}

function atualizarBola(dt) {
  if (ball.modo === 'livre') {
    for (let i = 0; i < 10; i++) fisica(dt / 10);
    ball.spin += dt * 10;
    return;
  }
  let p;
  if (ball.modo === 'passe') {
    const ps = ball.passe;
    const u = constrain((agora() - ps.t0) / ps.dur, 0, 1);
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
  let alfa = max(radians(o.alfa), atan2(h, D) + radians(12));
  let v = sqrt((G * D * D) / (2 * cos(alfa) ** 2 * (D * tan(alfa) - h)));

  v *= 1 + randomGaussian() * o.ev;
  alfa += randomGaussian() * radians(o.ea);
  const yaw = atan2(dx, dz) + randomGaussian() * o.ey;
  if (o.fraco) v *= random(0.85, 0.92);

  ball.vx = v * cos(alfa) * sin(yaw);
  ball.vz = v * cos(alfa) * cos(yaw);
  ball.vy = -v * sin(alfa);
  soltarBola(j, o, yaw);
}

function lancarTabela(j, o) {
  const zc = BB_Z + BALL_R;
  const w = (ball.z - zc - zc / E_TABELA) / o.T;
  ball.vx = -ball.x / o.T + randomGaussian() * o.ex;
  ball.vy = (RIM_Y - ball.y - 0.5 * G * o.T * o.T) / o.T + randomGaussian() * o.ey;
  ball.vz = -w * (1 + randomGaussian() * o.ew);
  soltarBola(j, o, atan2(ball.vx, ball.vz));
}

function soltarBola(j, o, yaw) {
  ball.modo = 'livre';
  ball.dono = null;
  ball.axis = [cos(yaw), 0, -sin(yaw)];
  ball.lance = { j, tipo: o.tipo, pontos: o.pontos, titulo: o.titulo, assist: ball.ultimoPasse };
  ball.tocou = false;
  ball.bounces = 0;
  marcou = false;
  resultadoMostrado = false;
  arremessos++;
}

function fisica(dt) {
  const yAntes = ball.y;

  ball.vy += G * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  if (ball.lance && !marcou && yAntes < RIM_Y && ball.y >= RIM_Y && ball.vy > 0) {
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
    if (ball.lance && !resultadoMostrado) registrarErro();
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

function registrarCesta() {
  marcou = true;
  resultadoMostrado = true;
  const l = ball.lance;
  cestas++;
  pontos += l.pontos;
  let titulo = l.titulo;
  if (!titulo) {
    if (l.tipo === 'enterrada') titulo = 'ENTERRADA!';
    else if (l.tipo === 'bandeja') titulo = 'BANDEJA!';
    else if (l.pontos === 3) titulo = 'BOLA DE TRÊS!';
    else titulo = 'CESTA!';
  }
  let sub = `#${l.j.numero} · +${l.pontos} pontos`;
  if (l.assist) sub += ` · assistência do #${l.assist.numero}`;
  mostrarMensagem(titulo, sub, '#ffffff', 'rgb(0,104,71)', 'rgb(122,18,46)');
  l.j.festaPendente = true;
}

function registrarErro() {
  resultadoMostrado = true;
  const n = `#${ball.lance.j.numero}`;
  if (ball.tocou) mostrarMensagem('ERROU!', n, '#ff5050', '#5a0000', '#000000');
  else mostrarMensagem('AIRBALL!', n, '#ff9a1f', '#6b2a00', '#000000');
}

function mostrarMensagem(texto, sub, cor, sombra1, sombra2) {
  msgDiv.html(
    `${texto}<div style="font:bold 26px 'Arial Black',sans-serif;letter-spacing:2px;` +
    `text-shadow:2px 2px 0 #000">${sub}</div>`
  );
  msgDiv.style('color', cor);
  msgDiv.style('text-shadow', `4px 4px 0 ${sombra1}, 8px 8px 0 ${sombra2}, 0 0 30px rgba(0,0,0,0.6)`);
  msgDiv.show();
}

function easeInOut(x) { return x < 0.5 ? 2 * x * x : 1 - pow(-2 * x + 2, 2) / 2; }

function desenharQuadra() {
  push();
  noStroke();
  texture(chaoTex);
  rotateX(HALF_PI);
  translate(0, (FUNDO_Z - 350) / 2, 0);
  plane(1800, FUNDO_Z + 350);
  pop();

  push();
  stroke(255);
  strokeWeight(3);
  noFill();
  const y = -0.8;

  line(-SIDELINE_X, y, BASELINE_Z, SIDELINE_X, y, BASELINE_Z);
  line(-SIDELINE_X, y, BASELINE_Z, -SIDELINE_X, y, FUNDO_Z);
  line(SIDELINE_X, y, BASELINE_Z, SIDELINE_X, y, FUNDO_Z);
  line(-SIDELINE_X, y, MEIO_Z, SIDELINE_X, y, MEIO_Z);
  beginShape();
  for (let a = 0; a <= TWO_PI + 0.01; a += 0.1) {
    vertex(180 * cos(a), y, MEIO_Z + 180 * sin(a));
  }
  endShape();
  beginShape();
  vertex(-245, y, BASELINE_Z); vertex(-245, y, BASELINE_Z + 580);
  vertex(245, y, BASELINE_Z + 580); vertex(245, y, BASELINE_Z);
  endShape();
  beginShape();
  for (let a = 0; a <= TWO_PI + 0.01; a += 0.1) {
    vertex(180 * cos(a), y, BASELINE_Z + 580 + 180 * sin(a));
  }
  endShape();
  const zc = sqrt(R3 * R3 - X3 * X3);
  line(-X3, y, BASELINE_Z, -X3, y, zc);
  line(X3, y, BASELINE_Z, X3, y, zc);
  beginShape();
  const aMax = asin(X3 / R3);
  for (let a = -aMax; a <= aMax + 0.001; a += 0.04) {
    vertex(R3 * sin(a), y, R3 * cos(a));
  }
  endShape();
  pop();
}

function desenharCesta() {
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

  push();
  stroke(255, 255, 255, 200);
  strokeWeight(1.5);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * TWO_PI;
    const a2 = ((i + 0.5) / n) * TWO_PI;
    const a3 = ((i + 1) / n) * TWO_PI;
    line(RIM_R * cos(a1), RIM_Y, RIM_R * sin(a1), 18 * cos(a2), RIM_Y + 20, 18 * sin(a2));
    line(RIM_R * cos(a3), RIM_Y, RIM_R * sin(a3), 18 * cos(a2), RIM_Y + 20, 18 * sin(a2));
    line(18 * cos(a2), RIM_Y + 20, 18 * sin(a2), 14 * cos(a1), RIM_Y + 42, 14 * sin(a1));
    line(18 * cos(a2), RIM_Y + 20, 18 * sin(a2), 14 * cos(a3), RIM_Y + 42, 14 * sin(a3));
  }
  pop();
}

function desenharJogador(j) {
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
    cylinder(6.5, comp);
    translate(0, comp / 2 - 22, 0);
    fill(BRANCO);
    cylinder(7, 26);
    translate(0, -10, 0);
    fill(GRENA);
    cylinder(7.3, 4);
    translate(0, 27, 5);
    fill(VERDE);
    box(13, 10, 26);
    pop();
  }

  push();
  translate(0, -90 + off, 0);
  rotateX(j.incl);
  translate(0, 90 - off, 0);

  push();
  translate(0, -95 + off, 0);
  fill(BRANCO);
  box(36, 28, 22);
  translate(0, 0, 11.1);
  fill(GRENA);
  plane(36, 3);
  pop();

  push();
  translate(0, -127 + off, 0);
  texture(camisaTex);
  box(40, 52, 20);
  push();
  translate(0, -6, 10.3);
  texture(j.tex);
  plane(14, 14);
  pop();
  translate(0, -2, -10.3);
  rotateY(PI);
  texture(j.tex);
  plane(24, 24);
  pop();

  push();
  translate(0, -158 + off, 0);
  fill(pele);
  cylinder(5, 10);
  translate(0, -14, 0);
  sphere(13, 16, 12);
  desenharCabelo(j);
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
    cylinder(5, 65);
    translate(0, -24, 0);
    fill(lado < 0 ? GRENA : VERDE);
    cylinder(7, 18);
    pop();
  }
  pop();
  pop();
}

function desenharCabelo(j) {
  push();
  if (j.estilo === 'curto') {
    translate(0, -4, -1);
    fill(...j.cabelo);
    sphere(12.5, 16, 12);
  } else if (j.estilo === 'black') {
    translate(0, -7, -2);
    fill(...j.cabelo);
    sphere(17, 16, 12);
  } else if (j.estilo === 'moicano') {
    translate(0, -12, -1);
    fill(...j.cabelo);
    box(4, 9, 24);
  } else {
    translate(0, -4, 0);
    rotateX(HALF_PI);
    fill(VERDE);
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

function criarNumeroTex(n) {
  const g = createGraphics(128, 128);
  g.clear();
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textFont('Impact, "Arial Black", sans-serif');
  g.textSize(n >= 10 ? 96 : 110);
  g.stroke(GRENA);
  g.strokeWeight(10);
  g.fill(255);
  g.text(String(n), 64, 70);
  return g;
}

function criarTexturas() {
  camisaTex = createGraphics(200, 200);
  camisaTex.noStroke();
  const listras = [[GRENA, 32], [BRANCO, 9], [VERDE, 32], [BRANCO, 9]];
  for (let x = 0, i = 0; x < 200; i++) {
    const [cor, w] = listras[i % listras.length];
    camisaTex.fill(cor);
    camisaTex.rect(x, 0, w, 200);
    x += w;
  }

  chaoTex = createGraphics(900, (FUNDO_Z + 350) / 2);
  chaoTex.pixelDensity(1);
  const g = chaoTex;
  g.push();
  g.scale(0.5);
  g.translate(900, 350);

  g.stroke(140, 92, 50);
  g.strokeWeight(1.5);
  for (let x = -900; x < 900; x += 16) {
    let z = -350 - random(0, 250);
    while (z < FUNDO_Z) {
      const len = random(160, 320);
      const t = random(-14, 10);
      g.fill(214 + t, 160 + t, 100 + t * 0.8);
      g.rect(x, z, 16, len);
      z += len;
    }
  }

  g.noStroke();
  g.fill(110, 50, 20, 28);
  g.beginShape();
  g.vertex(-X3, BASELINE_Z);
  for (let a = -asin(X3 / R3); a <= asin(X3 / R3); a += 0.03) {
    g.vertex(R3 * sin(a), R3 * cos(a));
  }
  g.vertex(X3, BASELINE_Z);
  g.endShape(CLOSE);

  g.fill(GRENA);
  g.rect(-245, BASELINE_Z, 490, 580);
  g.fill(GRENA[0], GRENA[1], GRENA[2], 90);
  g.arc(0, BASELINE_Z + 580, 360, 360, 0, PI);

  g.fill(VERDE);
  g.rect(-900, -350, 1800, BASELINE_Z + 350);
  g.rect(-900, BASELINE_Z, 900 - SIDELINE_X, FUNDO_Z - BASELINE_Z);
  g.rect(SIDELINE_X, BASELINE_Z, 900 - SIDELINE_X, FUNDO_Z - BASELINE_Z);
  g.fill(GRENA);
  g.rect(-SIDELINE_X - 12, BASELINE_Z - 12, 2 * SIDELINE_X + 24, 8);
  g.rect(-SIDELINE_X - 12, BASELINE_Z - 12, 8, FUNDO_Z - BASELINE_Z);
  g.rect(SIDELINE_X + 4, BASELINE_Z - 12, 8, FUNDO_Z - BASELINE_Z);

  g.fill(255);
  g.textAlign(CENTER, CENTER);
  g.textStyle(BOLD);
  g.textFont('Impact, "Arial Black", sans-serif');
  g.textSize(80);
  g.text('F L U M I N E N S E', 0, (BASELINE_Z - 350) / 2);
  g.textSize(60);
  for (const lado of [-1, 1]) {
    for (const zt of [450, 1250]) {
      g.push();
      g.translate(lado * (SIDELINE_X + 75), zt);
      g.rotate(lado * HALF_PI);
      g.text('T R I C O L O R', 0, 0);
      g.pop();
    }
  }

  g.fill(GRENA);  g.circle(0, MEIO_Z, 340);
  g.fill(BRANCO); g.circle(0, MEIO_Z, 300);
  g.fill(VERDE);  g.circle(0, MEIO_Z, 270);
  g.fill(BRANCO); g.circle(0, MEIO_Z, 215);
  g.fill(GRENA);
  g.textSize(90);
  g.text('FLU', 0, MEIO_Z + 6);
  g.pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  perspective(PI / 3, width / height, 1, 20000);
}
