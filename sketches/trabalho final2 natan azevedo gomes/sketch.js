// Garçom Novato: um curta
// p5.js 2, modo WEBGL.
//
// Sexta-feira à noite num restaurante. Um garçom confiante leva um pedido
// da cozinha até a mesa 7: duas taças de vinho e dois pratos de macarrão,
// e de quebra dois copos d'água de outra mesa. No caminho, um cliente se levanta na frente dele. E na
// chegada, ele resolve fazer uma reverência.
//
// O filme roda sozinho. Os copos não são animados à mão: eles escorregam,
// tombam, derramam e quebram pela física da bandeja (a gravidade e a
// aceleração que eles sentem). O roteiro só decide o caminho do garçom,
// para onde ele inclina a bandeja, onde fica a câmera e quando o tempo
// passa devagar.
//
//   espaço   pausa e continua
//   R        recomeça o filme
//
// As unidades são centímetros e segundos. No p5 o y cresce para baixo, então
// "altura" h vira y = -h na hora de desenhar.

// o quanto o tronco curva na reverência (rad)
const CURVA_REVERENCIA = 0.75;
// a física anda em passos fixos de tempo, para o filme sair igual sempre
const PASSO_FISICA = 1 / 120;

// -----------------------------------------------------------------------
// O cenário: as mesas, quem está sentado onde e o caminho do garçom.
// As cadeiras ficam nas diagonais de cada mesa, deixando os corredores
// livres. Cada pessoa é indicada pela mesa e pela cadeira (0 a 3).
// -----------------------------------------------------------------------

const MESAS = [[-260, 420], [260, 420], [0, 170], [-290, -80], [280, -60], [20, -300], [300, -420], [-290, -540]];
const MESA_DO_PEDIDO = 7;
const OCUPADAS = [[0, 1], [0, 2], [1, 0], [1, 3], [2, 2], [2, 3], [3, 0], [3, 2], [4, 1], [4, 2],
                  [5, 0], [5, 3], [6, 1], [6, 2], [7, 1], [7, 2]];
// o cliente que se levanta: mesa 3, cadeira 0 (a da frente, do lado do corredor)
const CLIENTE_APRESSADO = [3, 0];

// O caminho: pontos por onde o garçom passa, com a velocidade em cada
// trecho. O último é onde ele para, ao lado da mesa do pedido.
const CAMINHO = [
  { x: 0, z: 420, vel: 140 },
  { x: -30, z: 330, vel: 110 },
  { x: -110, z: 275, vel: 110 },
  { x: -150, z: 200, vel: 120 },
  { x: -150, z: 60, vel: 125 },
  { x: -145, z: -150, vel: 115 },
  { x: -150, z: -380, vel: 110 },
  { x: -175, z: -520, vel: 70 }
];

let tempo = 0;            // tempo do filme, em segundos de filme
let escala = 1;           // velocidade do tempo (menor que 1 é câmera lenta)
let acumulado = 0;
let pausado = false;
let comecou = false;
let quandoQuebrou = null;  // o tempo do filme em que a primeira coisa quebrou      // o filme espera um clique, que também libera o som
let inclinacaoAlvo = { x: 0, z: 0 };
let diretor;
let titulo, legenda, conta, dica, convite;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(1);
  // coordenadas de textura de 0 a 1 (e acima de 1 para repetir) nos
  // vertex() do chão e das paredes
  textureMode(NORMAL);

  texturas.piso = criarTexturaPiso();
  texturas.parede = criarTexturaParede();
  texturas.cortica = criarTexturaCortica();
  texturas.porta = criarTexturaPorta();

  montarModelos();
  modelos.emPe = [0, 1, 2].map(k => buildGeometry(() => pessoaEmPe(k)));
  // A perna de quem está em pé tem duas peças, coxa e canela (44 cm cada,
  // apontando para +y a partir da origem), e o sapato, para o joelho dobrar
  // quando ele se levanta e quando anda.
  modelos.coxa = buildGeometry(() => {
    noStroke(); fill(50, 54, 70);
    push(); translate(0, 22, 0); cylinder(6, 44, 8, 1); pop();
  });
  modelos.canela = buildGeometry(() => {
    noStroke(); fill(50, 54, 70);
    sphere(5.6, 8, 6);
    push(); translate(0, 21, 0); cylinder(5.2, 42, 8, 1); pop();
  });
  modelos.sapato = buildGeometry(() => {
    noStroke(); fill(28, 24, 22);
    push(); translate(0, -2, 4); box(9, 4, 16); pop();
  });
  filtro = createFilterShader(FILTRO_CINEMA);

  criarTextos();
  comecarFilme();
}

function comecarFilme() {
  // o mesmo sorteio toda vez, para os cacos voarem igual em cada sessão
  randomSeed(7);
  noiseSeed(7);
  tempo = 0;
  quandoQuebrou = null;
  escala = 1;
  acumulado = 0;
  caindo = [];
  cacos = [];
  gotas = [];
  pocas = [];
  restos = [];
  inclinacaoAlvo = { x: 0, z: 0 };
  montarSalao();

  garcom = {
    x: 0, z: 720, angulo: PI,
    vel: 0, giro: 0, passo: 0,
    modo: 'parado',       // parado, anda ou freia
    ponto: 0,             // o próximo ponto do caminho
    chegou: false,
    reverencia: 0,        // de 0 (em pé) a 1 (curvado)
    puxao: 0,             // o reflexo do braço no susto, de 0 a 1
    expressao: 'confiante'
  };
  bandeja = {
    inclX: 0, inclZ: 0,
    pos: null, posAnt: null, vel: createVector(0, 0, 0),
    acel: createVector(0, 0, 0)
  };
  atualizarBandeja(0);

  // O pedido: os dois pratos de macarrão atrás, perto do corpo, e uma
  // fileira de copos e taças na frente. As posições são (u, v): u para a
  // direita e v para a frente, em cm, a partir do meio da bandeja.
  itens = [
    novoItem('prato', -12, -7), novoItem('prato', 12, -7),
    novoItem('copo', -18.5, 15), novoItem('taca', -6.2, 15),
    novoItem('taca', 6.2, 15), novoItem('copo', 18.5, 15)
  ];

  diretor = { cena: 0, t: 0, corte: true };
  // limpa as anotações que as cenas guardaram numa sessão anterior (o R)
  for (const c of CENAS) {
    for (const k of ['avisado', 'parado', 'conta', 'lento', 'titulo', 'legenda']) delete c[k];
  }
  reiniciarSom();
  esconderTextos();
}

function montarSalao() {
  mesas = MESAS.map(([x, z]) => ({ x, z, raio: 50 }));
  cadeiras = [];
  pessoas = [];
  mesas.forEach((m, i) => {
    for (let k = 0; k < 4; k++) {
      const a = QUARTER_PI + k * HALF_PI;
      const c = { x: m.x + cos(a) * 76, z: m.z + sin(a) * 76, raio: 20 };
      c.angulo = atan2(m.x - c.x, m.z - c.z);
      cadeiras.push(c);
      if (OCUPADAS.some(([mi, ci]) => mi === i && ci === k)) {
        const p = {
          x: c.x, z: c.z, angulo: c.angulo, modelo: (i + k) % 3, emPe: false, fase: i * 1.7 + k,
          mesa: i, cadeira: c, olhar: 0, cara: 'neutro', recuo: 0
        };
        if (i === CLIENTE_APRESSADO[0] && k === CLIENTE_APRESSADO[1]) p.apressado = true;
        pessoas.push(p);
      }
    }
  });
}

function novoItem(tipo, u, v) {
  const T = TIPOS[tipo];
  return {
    tipo, T, u, v,
    du: 0, dv: 0,
    deslizando: false,
    tombado: false, tombo: 0, dirTombo: createVector(1, 0),
    cheio: T.liquido ? 1 : 0,
    onda: createVector(0, 0), ondaVel: createVector(0, 0)
  };
}

function draw() {
  const dtReal = min(deltaTime / 1000, 1 / 20);

  if (comecou && !pausado) {
    // O tempo do filme anda mais devagar na câmera lenta. A física roda em
    // passos fixos: quantos couberem no tempo de filme que passou.
    acumulado += dtReal * escala;
    let passos = 0;
    while (acumulado >= PASSO_FISICA && passos < 40) {
      passoDoFilme(PASSO_FISICA);
      acumulado -= PASSO_FISICA;
      passos++;
    }
  }

  atualizarSom(dtReal);
  filmar(dtReal);
  background(30, 22, 18);
  noStroke();
  luzes();
  desenharSala();
  desenharGarcom();
  desenharBandeja();
  desenharQuedas();

  filtro.setUniform('uTamanho', [width, height]);
  filtro.setUniform('uLento', constrain((1 - escala) / 0.75, 0, 1));
  filtro.setUniform('uEscuro', escurecer());
  filtro.setUniform('uT', millis() / 1000);
  filter(filtro);
}

function passoDoFilme(dt) {
  tempo += dt;
  dirigir(dt);
  conduzirGarcom(dt);
  moverPessoas(dt);
  atualizarBandeja(dt);
  atualizarItens(dt);
  atualizarQuedas(dt);
  ouvirPassos();
}

// O primeiro clique (ou a primeira tecla) começa o filme e liga o som: o
// navegador só deixa uma página tocar som depois de um gesto de quem está
// assistindo.
function comecar() {
  comecou = true;
  convite.style('opacity', '0');
  ligarSom();
}

function mousePressed() {
  if (!comecou) comecar();
}

function keyPressed() {
  if (!comecou) {
    comecar();
    return false;
  }
  if (key === ' ') {
    pausado = !pausado;
    pausarSom(pausado);
    dica.html(pausado ? 'pausado · espaço continua · R recomeça' : 'espaço pausa · R recomeça');
    return false;
  }
  if (key === 'r' || key === 'R') comecarFilme();
}

// -----------------------------------------------------------------------
// O roteiro
//
// Cada cena diz o que acontece quando ela começa (entrar), o que acontece a
// cada passo (agir, com o tempo t desde o começo da cena), qual câmera usa,
// e quando termina: depois de uma duração, ou quando uma condição vira
// verdadeira (acabou). Trocar de cena é um corte: a câmera pula para o
// lugar novo em vez de deslizar.
// -----------------------------------------------------------------------

const CENAS = [
  {
    // O filme abre no preto, e a imagem vai aparecendo (veja escurecer()).
    // Os textos seguem o tempo do filme, então nada aparece antes do clique
    // que começa o filme.
    nome: 'abertura', camera: 'geral', dura: 7.5,
    agir(t) {
      if (t > 1.5 && !this.titulo) {
        this.titulo = true;
        mostrar(titulo, 'Garçom Novato', 0);
      }
      if (t > 2.8 && !this.legenda) {
        this.legenda = true;
        mostrar(legenda, 'Sexta-feira, nove da noite.', 0);
      }
      if (t > 6) esconder(titulo);
    }
  },
  {
    nome: 'preparo', camera: 'frente', dura: 4.5,
    entrar() { esconder(legenda); },
    agir(t) {
      // ajeita a bandeja: uma balançadinha que vai diminuindo
      const k = constrain(1 - t / 2.2, 0, 1);
      inclinacaoAlvo = { x: 0.09 * sin(t * 7) * k, z: 0.06 * sin(t * 5 + 1) * k };
    }
  },
  {
    nome: 'saída', camera: 'ombro',
    entrar() { garcom.modo = 'anda'; },
    agir() { compensar(); },
    acabou() { return garcom.z < 300; }
  },
  {
    nome: 'travelling', camera: 'lateral',
    agir() {
      compensar();
      // o cliente se levanta um pouco antes da freada, ainda em tempo
      // normal: quando a cena do susto começa ele já está de pé
      if (garcom.z < 185 && !cliente().emPe) levantarCliente();
    },
    acabou() { return garcom.z < 112; }
  },
  {
    nome: 'susto', camera: 'bandeja', dura: 3.2,
    entrar() {
      if (!cliente().emPe) levantarCliente();
      garcom.modo = 'freia';
      garcom.expressao = 'susto';
      somSusto();
    },
    agir(t) {
      // O tempo desacelera logo depois da freada e volta ao normal assim que
      // o cliente passa pela bandeja (por volta de 1,4 s); o resto do
      // reequilíbrio já acontece no tempo normal.
      escala = t < 1.1 ? lerp(1, 0.25, constrain(t / 0.3, 0, 1)) : lerp(0.25, 1, suaveCurva((t - 1.1) / 0.5));
      // O puxão do braço: logo depois da freada ele traz a bandeja para perto
      // do corpo, segura, e depois solta devagar. Ele começa quando a freada
      // termina e é suave: os dois trancos juntos derrubariam as taças.
      garcom.puxao = t < 0.4 ? 0 : t < 1.1 ? suaveCurva((t - 0.4) / 0.7) : t < 1.7 ? 1 : 1 - suaveCurva((t - 1.7) / 1.2);
      // primeiro ele é pego de surpresa (bandeja reta, os copos escorregam
      // para a frente); depois inclina para trás e traz tudo de volta
      if (t < 0.45) inclinacaoAlvo = { x: 0, z: 0 };
      else if (t < 1.3) inclinacaoAlvo = { x: 0, z: -0.24 };
      else compensar();
    }
  },
  {
    nome: 'alívio', camera: 'frente',
    agir(t) {
      garcom.puxao = 0;
      garcom.expressao = t < 1.4 ? 'susto' : 'confiante';
      escala = 1;
      compensar();
      // espera o cliente sair do caminho
      if (t > 2.6 && cliente().x > -40 && garcom.modo !== 'anda') garcom.modo = 'anda';
    },
    acabou(t) { return garcom.modo === 'anda' && t > 3.4; }
  },
  {
    nome: 'chegada', camera: 'ombro',
    agir(t) {
      compensar();
      if (garcom.z < -230) trocarCamera('lateral');
    },
    acabou() { return garcom.chegou && this.esperou(); },
    esperou() {
      this.parado = (this.parado || 0) + PASSO_FISICA;
      return this.parado > 2.2;
    }
  },
  {
    nome: 'reverência', camera: 'mesa', dura: 4.6,
    entrar() { esconder(legenda); },
    agir(t) {
      // orgulhoso, de olhos fechados, até perceber o que está acontecendo
      garcom.expressao = t < 2.3 ? 'orgulho' : 'susto';
      // o corpo curva devagar e a bandeja vai junto; no meio do movimento
      // o tempo desacelera para ver tudo escorregar
      // começa e termina devagar: um início seco daria um tranco para trás
      // na bandeja e tombaria as taças na direção do garçom
      garcom.reverencia = suaveCurva(constrain((t - 0.3) / 1.4, 0, 1));
      inclinacaoAlvo = { x: 0, z: 0.62 * garcom.reverencia };
      escala = t < 0.9 ? 1 : lerp(1, 0.3, constrain((t - 0.9) / 0.4, 0, 1));
      if (t > 0.9 && !this.lento) {
        this.lento = true;
        somSusto();
      }
    }
  },
  {
    // a conta entra em 1,2 s e fica 6 s na tela
    nome: 'silêncio', camera: 'alto', dura: 7.2,
    entrar() { escala = 1; garcom.expressao = 'choque'; },
    agir(t) {
      if (t > 1.2 && !this.conta) {
        this.conta = true;
        mostrarConta();
      }
    }
  },
  {
    nome: 'fim', camera: 'geral',
    entrar() {
      tirarConta();
      mostrar(titulo, 'Garçom Novato', 0.8);
      mostrar(legenda, 'R para assistir de novo', 2.2);
    },
    agir() {},
    acabou() { return false; }
  }
];

function dirigir(dt) {
  const d = diretor;
  const cena = CENAS[d.cena];
  d.t += dt;
  cena.agir(d.t);
  const terminou = cena.dura !== undefined ? d.t >= cena.dura : cena.acabou(d.t);
  if (terminou && d.cena < CENAS.length - 1) {
    d.cena++;
    d.t = 0;
    d.corte = true;
    d.camera = null;
    const nova = CENAS[d.cena];
    if (nova.entrar) nova.entrar();
  }
}

// Um garçom experiente inclina a bandeja na direção em que está acelerando,
// para a gravidade puxar os copos para o lado contrário da inércia. A
// aceleração vem da própria bandeja, separada em "para a frente" e "para a
// direita" do garçom.
function compensar() {
  const a = bandeja.acel;
  const f = frenteDe(garcom.angulo), d = direitaDe(garcom.angulo);
  inclinacaoAlvo = {
    x: constrain(a.dot(d) / GRAVIDADE, -0.35, 0.35),
    z: constrain(a.dot(f) / GRAVIDADE, -0.35, 0.35)
  };
}

// -----------------------------------------------------------------------
// O garçom segue o caminho
// -----------------------------------------------------------------------

function conduzirGarcom(dt) {
  const g = garcom;
  let velAlvo = 0, acel = ACELERACAO;
  if (g.modo === 'anda') {
    const p = CAMINHO[g.ponto];
    const dx = p.x - g.x, dz = p.z - g.z;
    const d = sqrt(dx * dx + dz * dz);
    const ultimo = g.ponto === CAMINHO.length - 1;
    velAlvo = p.vel;
    if (ultimo) {
      // chega devagar: a velocidade que ainda dá para frear até o ponto
      velAlvo = min(p.vel, sqrt(2 * ACELERACAO * 0.8 * d));
      if (d < 2) {
        g.modo = 'parado';
        g.chegou = true;
      }
    } else if (d < 40) {
      g.ponto++;
    }
    // Vira na direção do ponto. O giro também muda aos poucos (como a
    // velocidade), e nas curvas ele anda mais devagar: uma curva brusca
    // empurra os copos para fora tanto quanto uma freada.
    const dif = diferencaAngulo(g.angulo, atan2(dx, dz));
    g.giro = lerp(g.giro, constrain(dif * 3, -1.1, 1.1), min(1, dt * 4));
    velAlvo *= map(min(abs(dif), 1), 0, 1, 1, 0.45);
  } else if (g.modo === 'freia') {
    acel = 330;
    g.giro = lerp(g.giro, 0, min(1, dt * 8));
  } else if (g.chegou) {
    // parado no fim, ele se vira para a mesa do pedido, num giro calmo,
    // com a bandeja cheia na mão
    const m = mesas[MESA_DO_PEDIDO];
    const dif = diferencaAngulo(g.angulo, atan2(m.x - g.x, m.z - g.z));
    g.giro = lerp(g.giro, constrain(dif * 1.5, -0.5, 0.5), min(1, dt * 2));
  } else {
    g.giro = lerp(g.giro, 0, min(1, dt * 8));
  }
  const passo = acel * dt;
  g.vel += constrain(velAlvo - g.vel, -passo, passo);
  g.angulo += g.giro * dt;
  g.x += sin(g.angulo) * g.vel * dt;
  g.z += cos(g.angulo) * g.vel * dt;
  g.passo += abs(g.vel) * dt / 140;
}

// suaviza o começo e o fim de um movimento que vai de 0 a 1
function suaveCurva(t) {
  t = constrain(t, 0, 1);
  return t * t * (3 - 2 * t);
}

function diferencaAngulo(a, b) {
  let d = (b - a) % TWO_PI;
  if (d > PI) d -= TWO_PI;
  if (d < -PI) d += TWO_PI;
  return d;
}

// -----------------------------------------------------------------------
// Os clientes
//
// Cada cliente sentado tem um estado que muda durante o filme: para onde a
// cabeça está virada (olhar, em radianos, em relação ao corpo), a
// expressão do rosto (cara), e o quanto ele se encolheu para trás com o
// susto (recuo, de 0 a 1). Quem se levanta passa a ter uma rota de pontos
// para andar.
// -----------------------------------------------------------------------

function cliente() {
  return pessoas.find(p => p.apressado);
}

// Levanta um cliente da cadeira e o põe para andar pelos pontos da rota,
// esperando em cada um o tempo de 'espera' antes de seguir.
function levantar(p, rota, espera, velocidades, duracao = 0.45) {
  p.emPe = true;
  // Para se levantar, ele empurra a cadeira 28 cm para trás e fica em pé
  // entre ela e a mesa, 14 cm à frente de onde estava sentado (em pé no
  // meio da cadeira, as pernas a atravessariam).
  const m = mesas[p.mesa];
  p.frente = createVector(m.x - p.x, m.z - p.z).normalize();
  p.inicio = createVector(p.x, p.z);
  p.cadeiraInicio = createVector(p.cadeira.x, p.cadeira.z);
  p.duracaoSubida = duracao;
  p.subida = 0;          // de 0 (ainda sentado) a 1 (em pé)
  p.passo = 0;
  p.rota = rota;
  p.espera = espera;
  p.velocidades = velocidades;
  p.ritmo = 0;           // o quanto as pernas estão andando, de 0 a 1
  p.passoRota = 0;
  p.parado = 0;
}

// O apressado se levanta, entra no corredor bem na frente do garçom e segue
// andando sem nem perceber, enquanto o garçom ainda está se reequilibrando.
// Ele só começa a andar depois de terminar de se levantar.
function levantarCliente() {
  levantar(cliente(), [{ x: -178, z: -12 }, { x: -60, z: -14 }, { x: 115, z: 10 }], [0.5, 0, 0], [100, 100, 100]);
}

// A cada passo da física: quem tem rota anda, e todos reagem.
function moverPessoas(dt) {
  for (const p of pessoas) {
    if (p.rota) andar(p, dt);
    reagir(p, dt);
  }
}

function andar(c, dt) {
  if (c.subida < 1) {
    c.subida = min(1, c.subida + dt / c.duracaoSubida);
    const k = suaveCurva(c.subida);
    c.x = c.inicio.x + c.frente.x * 14 * k;
    c.z = c.inicio.y + c.frente.y * 14 * k;
    c.cadeira.x = c.cadeiraInicio.x - c.frente.x * 28 * k;
    c.cadeira.z = c.cadeiraInicio.y - c.frente.y * 28 * k;
  }
  // As pernas só andam quando ele de fato se desloca; o ritmo sobe e desce
  // aos poucos, para o passo começar e terminar sem tranco.
  let andou = false;
  if (c.passoRota < c.rota.length) {
    if (c.parado < c.espera[c.passoRota]) {
      c.parado += dt;
    } else {
      // Num ponto do meio da rota em que não precisa esperar, ele não para:
      // a 20 cm dele já passa a mirar o próximo, no mesmo passo, cortando a
      // curva sem frear.
      let alvo = c.rota[c.passoRota];
      if (c.passoRota < c.rota.length - 1 && c.espera[c.passoRota + 1] === 0 &&
          dist(c.x, c.z, alvo.x, alvo.z) < 20) {
        c.passoRota++;
        alvo = c.rota[c.passoRota];
      }
      const dx = alvo.x - c.x, dz = alvo.z - c.z;
      const d = sqrt(dx * dx + dz * dz);
      const vel = c.velocidades[c.passoRota];
      c.angulo += diferencaAngulo(c.angulo, atan2(dx, dz)) * min(1, dt * 8);
      const ultimo = c.passoRota === c.rota.length - 1;
      if (d < 2) {
        c.passoRota++;
        c.parado = 0;
      } else {
        // o passo mede uns 75 cm: um ciclo (dois passos) a cada 150
        // Ele anda para onde o corpo está virado, e o corpo vira aos poucos
        // para o próximo ponto: assim a troca de direção vira uma curva. Só
        // no último ponto ele vai reto até lá, para não ficar rodeando.
        const anda = min(d, vel * dt) * c.ritmo;
        const dir = ultimo ? createVector(dx / d, dz / d) : createVector(sin(c.angulo), cos(c.angulo));
        c.x += dir.x * anda;
        c.z += dir.y * anda;
        c.passo += anda / 150;
        andou = true;
      }
    }
  } else if (c.encara) {
    // chegou: vira de frente para o que está olhando
    c.angulo += diferencaAngulo(c.angulo, c.encara) * min(1, dt * 4);
  }
  c.ritmo = constrain(c.ritmo + (andou ? dt / 0.25 : -dt / 0.25), andou ? 0.15 : 0, 1);
}

// A reação ao estrago. Cada cliente reage um pouco depois da primeira
// batida: quanto mais longe, mais tarde (0,12 s mais 1 s a cada 9 m), com
// uma diferença sorteada de cada um, para não virarem todos juntos.
// Antes disso, o casal da mesa 7 acompanha o garçom com os olhos quando ele
// chega perto.
function reagir(p, dt) {
  const m = mesas[MESA_DO_PEDIDO];
  let alvo = null;
  if (quandoQuebrou !== null) {
    const atraso = 0.12 + dist(p.x, p.z, m.x, m.z) / 900 + (p.fase * 0.37 % 1) * 0.3;
    const desde = tempo - quandoQuebrou - atraso;
    if (desde > 0) {
      alvo = createVector(m.x, m.z);
      if (p.mesa === MESA_DO_PEDIDO) {
        // o casal leva um susto, se encolhe, e logo levanta e se afasta
        p.cara = 'choque';
        // se encolhe, segura, relaxa e só então levanta, já sem o encolhimento
        p.recuoAlvo = desde < 0.6 ? 1 : 0;
        if (desde > 1.0 && !p.emPe) afastarDaMesa(p);
      } else {
        // os outros se assustam, e depois uns acham graça e outros não
        p.cara = desde < 2.2 ? 'susto' : p.fase % 2 < 1 ? 'orgulho' : 'neutro';
      }
    }
  } else if (p.mesa === MESA_DO_PEDIDO && dist(p.x, p.z, garcom.x, garcom.z) < 260) {
    alvo = createVector(garcom.x, garcom.z);
  }
  // o olhar: o ângulo até o alvo, em relação ao corpo, até 1,4 rad para cada lado
  const quer = alvo ? constrain(diferencaAngulo(p.angulo, atan2(alvo.x - p.x, alvo.y - p.z)), -1.4, 1.4) : 0;
  p.olhar += (quer - p.olhar) * min(1, dt * 5);
  p.recuo += constrain((p.recuoAlvo || 0) - p.recuo, -dt / 0.3, dt / 0.25);
}

// Levanta um cliente da mesa 7 e o leva 55 cm para o lado, para longe do
// vizinho de mesa (para trás está a própria cadeira), um pouco afastado
// da mesa; lá ele vira de frente para o estrago.
function afastarDaMesa(p) {
  const m = mesas[MESA_DO_PEDIDO];
  const vizinho = pessoas.find(o => o !== p && o.mesa === p.mesa);
  const fora = createVector(p.x - m.x, p.z - m.z).normalize();
  let lado = createVector(-fora.y, fora.x);
  if (vizinho && lado.x * (p.x - vizinho.x) + lado.y * (p.z - vizinho.z) < 0) lado.mult(-1);
  // (a partir de onde ele vai estar em pé: 14 cm mais perto da mesa)
  const alvo = { x: p.x + lado.x * 55 - fora.x * 4, z: p.z + lado.y * 55 - fora.y * 4 };
  // sentado, o corpo estava torcido 30% na direção do olhar; em pé a
  // torção passa para o ângulo do corpo, e a cabeça continua olhando para
  // o mesmo lugar
  p.angulo += 0.3 * p.olhar;
  p.olhar *= 0.7;
  levantar(p, [alvo], [0.85], [80], 0.75);
  p.encara = atan2(m.x - alvo.x, m.z - alvo.z);
}

// Um cliente sentado. Os sentados não ficam congelados: respiram e mexem um
// pouco o corpo, e enquanto conversam a cabeça acena de leve. O corpo
// acompanha um pouco a cabeça quando ela vira (30% do giro), e no susto o
// tronco vai para trás, girando no quadril, e os braços sobem.
function desenharSentado(p) {
  const torcao = 0.3 * p.olhar;
  rotateY(p.angulo + 0.06 * sin(tempo * 0.6 + p.fase) + torcao);
  scale(1, 1 + 0.008 * sin(tempo * 1.7 + p.fase), 1);
  translate(0, -60, -6);
  rotateX(-0.3 * p.recuo);
  translate(0, 60, 6);
  model(modelos.pessoas[p.modelo]);
  // os braços: apoiados na mesa (1,25 rad para a frente) ou erguidos
  // na frente do corpo, abrindo um pouco, quando ele se encolhe
  for (const lado of [-1, 1]) {
    push();
    translate(lado * 19, -95, -5);
    rotateX(lerp(1.25, 2.5, p.recuo));
    rotateZ(-lado * 0.3 * p.recuo);
    model(modelos.bracos[p.modelo]);
    pop();
  }
  const conversa = quandoQuebrou === null ? 0.06 * sin(tempo * 3.1 + p.fase) * max(0, sin(tempo * 0.7 + p.fase)) : 0;
  push();
  translate(0, -116, -4);
  rotateY(p.olhar - torcao);
  rotateX(conversa - 0.15 * p.recuo);
  model(modelos.cabecas[p.modelo][p.cara]);
  pop();
}

// Um cliente em pé, ou se levantando. Tudo sai do quadril: as pernas
// descem dele até os pés, e o tronco sobe dele. Sentado, o quadril fica a
// 52 cm do chão, 4 cm para trás, com os pés 26 cm à frente (a pose de
// pessoa()); em pé, a 88 cm, com os pés embaixo. Levantar é ir de uma pose
// para a outra (k de 0 a 1): o quadril sobe, os pés recuam, e no meio do
// caminho o tronco se inclina para a frente, como quem toma impulso.
// As proporções do tronco são as mesmas de sentado (ombros 43 cm acima do
// quadril, cabeça a 64 cm), para a troca de um modelo pelo outro não pular.
function desenharEmPe(p) {
  const k = suaveCurva(p.subida);
  const fase = p.passo * TWO_PI;
  const quadril = createVector(0, -lerp(52, 88, k), lerp(-4, 0, k));
  rotateY(p.angulo);
  // o corpo sobe e desce a cada passo
  translate(0, -1.5 * p.ritmo * abs(cos(fase)), 0);
  for (const [x, atraso] of [[-8, 0], [8, PI]]) {
    // andando, o pé vai e volta 28 cm e sobe quando passa para a frente
    const s = sin(fase + atraso);
    const pe = createVector(0,
      -7 * p.ritmo * max(0, cos(fase + atraso)),
      lerp(26, 0, k) + 28 * p.ritmo * s);
    perna(x, quadril, pe);
  }
  translate(0, quadril.y, quadril.z);
  // o tronco aponta para -y (para cima): rotateX negativo o leva para a frente
  rotateX(-0.5 * sin(PI * k));
  model(modelos.emPe[p.modelo]);
  // os braços: na pose de sentado (apoiados na mesa) até caídos ao lado do
  // corpo, balançando ao contrário das pernas quando anda
  for (const lado of [-1, 1]) {
    push();
    translate(lado * 19, -43, -1);
    rotateX(lerp(1.25, 0.12, k) - lado * 0.35 * p.ritmo * sin(fase));
    rotateZ(-lado * 0.08 * k);
    model(modelos.bracos[p.modelo]);
    pop();
  }
  push();
  translate(0, -64, 0);
  rotateY(p.olhar);
  model(modelos.cabecas[p.modelo][p.cara]);
  pop();
}

// Uma perna de duas peças, do quadril até o pé (vetores no plano yz). Com
// o tamanho das duas peças e a distância entre o quadril e o pé, a lei
// dos cossenos dá o quanto a coxa abre para a frente da reta entre os dois:
// cos(abre) = distância / (2 · 44). O joelho dobra sempre para a frente.
// Se o pé estiver longe demais, a perna fica esticada apontando para ele.
function perna(x, quadril, pe) {
  const L = 44;
  const dy = pe.y - quadril.y, dz = pe.z - quadril.z;
  const d = min(sqrt(dy * dy + dz * dz), 2 * L - 0.01);
  // o ângulo da reta quadril-pé, medido de +y (para baixo) para +z
  const reta = Math.atan2(dz, dy);
  const abre = Math.acos(d / (2 * L));
  const coxa = reta + abre, canela = reta - abre;
  push();
  translate(x, quadril.y, quadril.z);
  // rotateX(a) leva o eixo +y na direção de +z por um ângulo a
  rotateX(coxa);
  model(modelos.coxa);
  translate(0, L, 0);
  rotateX(canela - coxa);
  model(modelos.canela);
  translate(0, L - 2, 0);
  rotateX(-canela);      // o sapato fica reto no chão
  model(modelos.sapato);
  pop();
}

// O tronco de um cliente em pé, com o quadril na origem e o rosto para +z,
// sem as pernas (perna()), os braços (modelos.bracos) e a cabeça
// (modelos.cabecas), que se mexem.
function pessoaEmPe(k) {
  noStroke();
  fill(ROUPAS[k]);
  push(); translate(0, -26, -2); ellipsoid(17, 27, 11, 14, 10); pop();
  for (const x of [-19, 19]) {
    push(); translate(x, -43, -1); sphere(5.5, 10, 8); pop();
  }
  fill(50, 54, 70);
  push(); translate(0, -2, -1); ellipsoid(16, 9, 10, 12, 8); pop();
  fill(PELES[k]);
  push(); translate(0, -52, -2); cylinder(4.5, 10, 10, 1); pop();
}

// -----------------------------------------------------------------------
// A câmera
//
// Cada plano é uma função que diz onde fica o olho e para onde ele olha,
// quase sempre a partir da posição do garçom ou da bandeja. Dentro de um
// plano a câmera segue com um pouco de atraso; num corte ela pula direto.
// -----------------------------------------------------------------------

const PLANOS = {
  // o salão visto de cima, girando devagar
  geral() {
    const a = 0.55 + tempo * 0.05;
    return {
      olho: createVector(sin(a) * 430, -540, 150 + cos(a) * 600),
      alvo: createVector(0, -40, -40)
    };
  },
  // de frente para o garçom
  frente() {
    const { g, f, d } = eixos();
    return {
      olho: createVector(g.x, -150, g.z).add(f.copy().mult(175)).add(d.copy().mult(40)),
      alvo: createVector(g.x, -112, g.z).add(f.copy().mult(20))
    };
  },
  // por cima do ombro direito, como no jogo
  ombro() {
    const { g, f, d } = eixos();
    return {
      olho: createVector(g.x, -262, g.z).sub(f.copy().mult(175)).add(d.copy().mult(48)),
      alvo: createVector(g.x, -60, g.z).add(f.copy().mult(150)).add(d.copy().mult(22))
    };
  },
  // acompanhando de lado
  lateral() {
    const { g, f, d } = eixos();
    return {
      olho: createVector(g.x, -150, g.z).add(d.copy().mult(240)).add(f.copy().mult(70)),
      alvo: createVector(g.x, -100, g.z).add(f.copy().mult(35))
    };
  },
  // baixo, atrás do ombro direito: a bandeja e o braço em primeiro plano,
  // e o caminho à frente (com quem atravessar) ao fundo
  bandeja() {
    const { f, d } = eixos();
    const b = bandeja.pos;
    return {
      olho: p5.Vector.sub(b, f.copy().mult(62)).add(d.copy().mult(72)).add(createVector(0, -36, 0)),
      alvo: p5.Vector.add(b, f.copy().mult(70)).add(createVector(0, 4, 0))
    };
  },
  // baixo, de lado, na linha entre o garçom e a mesa: a bandeja aparece de
  // perfil e dá para ver tudo escorregar para cima da toalha
  mesa() {
    const m = mesas[MESA_DO_PEDIDO];
    return {
      olho: createVector(-240, -128, -398),
      alvo: createVector((m.x + bandeja.pos.x) / 2 + 8, -96, (m.z + bandeja.pos.z) / 2)
    };
  },
  // do alto, parado, olhando o estrago
  alto() {
    const m = mesas[MESA_DO_PEDIDO];
    return {
      olho: createVector(-60, -330, -330),
      alvo: createVector(m.x + 50, -70, m.z + 5)
    };
  }
};

function eixos() {
  const g = garcom;
  return { g, f: frenteDe(g.angulo), d: direitaDe(g.angulo) };
}

function trocarCamera(nome) {
  if (diretor.camera !== nome) {
    diretor.camera = nome;
    diretor.corte = true;
  }
}

function filmar(dtReal) {
  const nome = diretor.camera || CENAS[diretor.cena].camera;
  const plano = PLANOS[nome]();
  // a câmera nunca sai da sala (as paredes taparia a vista)
  plano.olho.x = constrain(plano.olho.x, -SALA_X + 20, SALA_X - 20);
  plano.olho.z = constrain(plano.olho.z, -SALA_Z + 20, SALA_Z - 20);
  if (diretor.corte || !cam.olho) {
    cam.olho = plano.olho;
    cam.alvo = plano.alvo;
    diretor.corte = false;
  } else {
    const k = min(1, dtReal * 5);
    cam.olho.lerp(plano.olho, k);
    cam.alvo.lerp(plano.alvo, k);
  }
  perspective(PI / 3, width / height, 5, 5000);
  camera(cam.olho.x, cam.olho.y, cam.olho.z, cam.alvo.x, cam.alvo.y, cam.alvo.z, 0, 1, 0);
}

// o filme começa saindo do preto
function escurecer() {
  // um segundo de tela preta, e a imagem vai aparecendo em 3 s
  return 1 - suaveCurva(constrain((tempo - 1) / 3, 0, 1));
}

// -----------------------------------------------------------------------
// Títulos, legendas e a conta
//
// Os textos são elementos da página por cima do canvas. Eles aparecem e
// somem trocando a opacidade, com uma transição de CSS.
// -----------------------------------------------------------------------

function criarTextos() {
  titulo = createDiv('');
  titulo.style('position', 'fixed');
  titulo.style('left', '0');
  titulo.style('width', '100%');
  titulo.style('top', '38%');
  titulo.style('text-align', 'center');
  titulo.style('font-family', 'Georgia, serif');
  titulo.style('font-size', 'min(9vw, 64px)');
  titulo.style('letter-spacing', '0.08em');
  estiloTexto(titulo);

  legenda = createDiv('');
  legenda.style('position', 'fixed');
  legenda.style('left', '0');
  legenda.style('width', '100%');
  legenda.style('bottom', '13%');
  legenda.style('text-align', 'center');
  legenda.style('font-family', 'Georgia, serif');
  legenda.style('font-size', 'min(4.5vw, 24px)');
  legenda.style('font-style', 'italic');
  estiloTexto(legenda);

  convite = createDiv('clique para assistir<br><span style="font-size:15px;opacity:0.7">com som</span>');
  convite.style('position', 'fixed');
  convite.style('left', '0');
  convite.style('width', '100%');
  convite.style('text-align', 'center');
  convite.style('font-family', 'Georgia, serif');
  estiloTexto(convite);
  convite.style('top', '42%');
  convite.style('font-size', '30px');
  convite.style('opacity', '1');
  convite.style('transition', 'opacity 0.6s');

  dica = createDiv('espaço pausa · R recomeça');
  dica.style('position', 'fixed');
  dica.style('left', '14px');
  dica.style('bottom', '10px');
  dica.style('font-family', 'sans-serif');
  dica.style('font-size', '12px');
  dica.style('color', 'rgba(255,255,255,0.45)');
  dica.style('pointer-events', 'none');
}

function linhaConta(nome, valor) {
  return '<div style="display:flex;justify-content:space-between"><span>' + nome +
    '</span><span>R$ ' + valor + '</span></div>';
}

function estiloTexto(div) {
  div.style('color', '#f6ecd8');
  div.style('text-shadow', '0 2px 8px #000');
  div.style('pointer-events', 'none');
  div.style('opacity', '0');
  div.style('transition', 'opacity 1s');
}

function mostrar(div, texto, atraso) {
  div.html(texto);
  div.style('transition-delay', atraso + 's');
  div.style('opacity', '1');
}

function esconder(div) {
  div.style('transition-delay', '0s');
  div.style('opacity', '0');
}

function esconderTextos() {
  for (const d of [titulo, legenda]) esconder(d);
  tirarConta();
}

// A conta só existe na página enquanto está na tela: ela é criada na cena
// do silêncio e removida depois. Os copos d'água não estão nela, porque
// eram de outra mesa. Primeiro ela entra transparente; a leitura de
// offsetWidth faz o navegador desenhá-la assim antes de a opacidade subir,
// senão a transição não acontece.
function mostrarConta() {
  tirarConta();
  somCaneta();
  conta = createDiv(
    '<div style="text-align:center;font-weight:bold;margin-bottom:8px">MESA 7</div>' +
    linhaConta('2 taças de vinho', '58,00') +
    linhaConta('2 espaguetes', '84,00') +
    '<div style="border-top:1px dashed #555;margin:8px 0"></div>' +
    '<div style="position:relative">' + linhaConta('Serviço (10%)', '14,20') +
    '<div id="risco" style="position:absolute;left:-4px;top:52%;height:3px;width:0;background:#1d3fa8;' +
    'border-radius:2px;transform:rotate(-3deg);transition:width 0.7s ease-in 1.6s"></div></div>' +
    '<div id="naoVou" style="font-family:\'Comic Sans MS\',\'Segoe Print\',cursive;color:#1d3fa8;font-size:22px;' +
    'text-align:right;margin-top:4px;opacity:0;transform:rotate(-6deg);transition:opacity 0.5s 2.6s">acho que não</div>'
  );
  conta.style('position', 'fixed');
  conta.style('right', '8%');
  conta.style('top', '18%');
  conta.style('width', 'min(70vw, 260px)');
  conta.style('padding', '16px 18px');
  conta.style('background', '#fbf8ef');
  conta.style('color', '#222');
  conta.style('font-family', '\'Courier New\', monospace');
  conta.style('font-size', '15px');
  conta.style('box-shadow', '0 6px 24px rgba(0,0,0,0.5)');
  conta.style('transform', 'rotate(2deg)');
  conta.style('pointer-events', 'none');
  conta.style('opacity', '0');
  conta.style('transition', 'opacity 0.8s');
  conta.elt.offsetWidth;
  conta.style('opacity', '1');
  document.getElementById('risco').style.width = '105%';
  document.getElementById('naoVou').style.opacity = '1';
}

function tirarConta() {
  if (conta) conta.remove();
  conta = null;
}

// -----------------------------------------------------------------------
// Daqui para baixo: a física da bandeja, os modelos e o desenho, que vêm
// da versão em jogo do Garçom equilibrista.
// -----------------------------------------------------------------------


// -----------------------------------------------------------------------
// O som
//
// Quase tudo é sintetizado na hora com a Web Audio API do navegador; a
// exceção é o burburinho do salão, que é uma gravação (veja criarSalao()).
// Um som é uma pequena cadeia de nós: uma fonte (um
// oscilador, que dá um tom, ou um buffer de ruído, que dá um chiado), um
// filtro que escolhe que parte do som passa, e um ganho que faz o volume
// subir e cair (o envelope). Tudo termina no nó 'saida'.
//
// O navegador só deixa tocar som depois de um clique ou de uma tecla, por
// isso o filme começa esperando um clique (veja comecou, em draw()).
//
// O som segue o tempo do filme: na câmera lenta, cada som novo sai mais
// grave e mais longo (fatorSom), a música desacelera junto, e na pausa o
// áudio inteiro é suspenso.
//
// Os sorteios daqui usam Math.random(), e não o random() do p5. O random()
// do p5 está com semente fixa para os cacos voarem sempre igual; se o som
// também tirasse números dele, a sequência mudaria e o filme também.
// -----------------------------------------------------------------------

let audio = null;          // o AudioContext, criado no primeiro clique
let saida;                 // o volume geral
let ruido;                 // 2 s de ruído branco, reaproveitados por vários sons
let salao = null;          // o burburinho das mesas
let musica = null;         // a trilha
let estragou = false;      // a primeira coisa já quebrou?
let sonsNesteQuadro = 0;   // limite de sons curtos por quadro (os cacos)
let ultimoPasso = { garcom: 0 };

function ligarSom() {
  if (audio) return;
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return;
  audio = new Contexto();
  // um compressor antes da saída segura os picos quando tudo quebra junto
  const compressor = audio.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.ratio.value = 16;
  compressor.connect(audio.destination);
  saida = audio.createGain();
  saida.gain.value = 0.9;
  saida.connect(compressor);

  ruido = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const dados = ruido.getChannelData(0);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;

  criarSalao();
  prepararQuebras();
  criarMusica();
}

// Na câmera lenta (escala 0,25) o fator fica em 0,6: os sons novos saem
// 0,6 vez mais agudos (mais graves) e duram 1/0,6 vez mais.
function fatorSom() {
  return 0.45 + 0.55 * escala;
}

// Liga e desliga o áudio com a pausa do filme.
function pausarSom(pausa) {
  if (!audio) return;
  if (pausa) audio.suspend();
  else audio.resume();
}

// Volta ao começo: a música recomeça e o salão volta a conversar.
function reiniciarSom() {
  estragou = false;
  ultimoPasso = { garcom: 0 };
  if (!audio) return;
  musica.tempo = 0;
  musica.proxima = 0;
  musica.volume.gain.cancelScheduledValues(audio.currentTime);
  musica.volume.gain.setTargetAtTime(0.8, audio.currentTime, 0.05);
}

// -----------------------------------------------------------------------
// Peças dos sons
// -----------------------------------------------------------------------

// Um envelope: o volume sobe até 'pico' em 'ataque' segundos e depois cai
// exponencialmente, perdendo dois terços a cada 'queda' segundos.
function envelope(pico, ataque, queda, inicio) {
  const g = audio.createGain();
  g.gain.setValueAtTime(0, inicio);
  g.gain.linearRampToValueAtTime(pico, inicio + ataque);
  g.gain.setTargetAtTime(0, inicio + ataque, queda);
  return g;
}

// Um tom puro de frequência f que bate e some (como um sino ou um vidro).
function tom(f, pico, queda, inicio = audio.currentTime, forma = 'sine', destino = saida) {
  const o = audio.createOscillator();
  o.type = forma;
  // acima de 16 kHz quase ninguém ouve, e acima da metade da taxa de
  // amostragem o navegador nem consegue tocar
  o.frequency.value = Math.min(f, 16000);
  const g = envelope(pico, 0.004, queda, inicio);
  o.connect(g).connect(destino);
  o.start(inicio);
  o.stop(inicio + queda * 7);
  return o;
}

// Um estalo de ruído passando por um filtro: 'lowpass' deixa só o grave
// (uma batida surda), 'highpass' só o agudo (um chiado), e 'bandpass' uma
// faixa em volta de f (um ruído com "cor").
function chiado(tipo, f, q, pico, queda, inicio = audio.currentTime, destino = saida) {
  const fonte = audio.createBufferSource();
  fonte.buffer = ruido;
  const filtro = audio.createBiquadFilter();
  filtro.type = tipo;
  filtro.frequency.value = f;
  filtro.Q.value = q;
  const g = envelope(pico, 0.003, queda, inicio);
  fonte.connect(filtro).connect(g).connect(destino);
  fonte.start(inicio, Math.random() * 1.5);
  fonte.stop(inicio + queda * 7);
  return filtro;
}

// -----------------------------------------------------------------------
// Os sons do filme
// -----------------------------------------------------------------------

// Um passo: uma batida grave de sola no piso.
function somPasso(volume) {
  if (!audio) return;
  const k = fatorSom();
  chiado('lowpass', 260 * k, 1, 0.5 * volume, 0.035 / k);
  tom(75 * k, 0.25 * volume, 0.04 / k);
}

// Vidro batendo em vidro: um tom agudo com dois harmônicos fora da série
// (2,76 e 5,4 vezes a frequência), que é o que faz soar como vidro e não
// como uma nota de instrumento.
function somTilintar(volume, f = 2400, destino = saida) {
  if (!audio) return;
  const k = fatorSom();
  const base = f * k * (0.95 + Math.random() * 0.1);
  const t = audio.currentTime;
  tom(base, 0.18 * volume, 0.12 / k, t, 'sine', destino);
  tom(base * 2.76, 0.08 * volume, 0.07 / k, t, 'sine', destino);
  tom(base * 5.4, 0.04 * volume, 0.04 / k, t, 'sine', destino);
}

// O momento em que o tempo para: uma batida muito grave e longa.
function somSusto() {
  if (!audio) return;
  const t = audio.currentTime;
  tom(48, 0.5, 0.7, t);
  tom(96, 0.15, 0.4, t, 'triangle');
}

// -----------------------------------------------------------------------
// Vidro e louça quebrando
//
// Um som de quebra tem coisa demais acontecendo ao mesmo tempo para ser
// montado com alguns osciladores. Então ele é calculado amostra por amostra
// num AudioBuffer, quando o som liga (três versões de cada, sorteadas a
// cada quebra), e depois só é tocado. Cada um tem quatro partes:
// 1. o estalo: alguns milissegundos de ruído, o instante em que o vidro
//    cede;
// 2. a batida surda do objeto contra a mesa, um tom grave que some rápido;
// 3. o chiado da rachadura: ruído só com o agudo (dois filtros passa-altas
//    simples), que cai em menos de um décimo de segundo;
// 4. os cacos: dezenas de tilintares curtíssimos, cada um uma senoide aguda
//    (com dois harmônicos fora da série, como num pedaço de vidro) que some
//    em milissegundos. Os momentos em que eles começam seguem uma
//    distribuição exponencial: a maioria logo na batida, e alguns cada vez
//    mais espaçados e mais baixos, os cacos que ainda quicam depois.
// O vidro é agudo (2,5 a 11 kHz) e tilinta mais tempo; a louça do prato é
// mais grave (1,2 a 6 kHz), mais seca, com um estalo e uma batida mais
// fortes.
// -----------------------------------------------------------------------

const RECEITAS_DE_QUEBRA = {
  vidro: { estalo: 0.7, batida: [170, 0.25, 0.015], chiado: [0.55, 0.06], cacos: 110, faixa: [2500, 11000], soar: [0.01, 0.09], espalha: 0.22 },
  louca: { estalo: 1, batida: [120, 0.6, 0.03], chiado: [0.35, 0.035], cacos: 55, faixa: [1200, 6000], soar: [0.005, 0.03], espalha: 0.18 }
};
let quebras = null;   // { vidro: [3 AudioBuffers], louca: [...] }

function gerarQuebra(receita) {
  const sr = audio.sampleRate;
  const n = Math.floor(sr * 1.4);
  const buffer = audio.createBuffer(1, n, sr);
  const d = buffer.getChannelData(0);
  // 1. o estalo, com o ruído "derivado" (cada amostra menos a anterior),
  //    o que deixa só o agudo
  let antes = 0;
  for (let i = 0; i < sr * 0.005; i++) {
    const r = Math.random() * 2 - 1;
    d[i] += receita.estalo * (r - antes) * (1 - i / (sr * 0.005));
    antes = r;
  }
  // 2. a batida surda
  const [fb, ab, tb] = receita.batida;
  for (let i = 0; i < sr * tb * 6; i++) d[i] += ab * Math.sin(TWO_PI * fb * i / sr) * Math.exp(-i / sr / tb);
  // 3. o chiado da rachadura
  const [ac, tc] = receita.chiado;
  // (um passa-altas de primeira ordem é y = 0,85·(y_anterior + x - x_anterior),
  // e o segundo filtra a saída do primeiro do mesmo jeito)
  let x1 = 0, y1 = 0, y1antes = 0, y2 = 0;
  for (let i = 0; i < sr * tc * 7; i++) {
    const x = Math.random() * 2 - 1;
    y1 = 0.85 * (y1 + x - x1);
    y2 = 0.85 * (y2 + y1 - y1antes);
    x1 = x;
    y1antes = y1;
    d[i] += ac * y2 * Math.exp(-i / sr / tc);
  }
  // 4. os cacos
  const [f0, f1] = receita.faixa;
  for (let k = 0; k < receita.cacos; k++) {
    // o começo: exponencial, com um terço dos cacos nos primeiros 30 ms
    const t0 = k < receita.cacos / 3 ? Math.random() * 0.03 : -receita.espalha * Math.log(1 - Math.random() * 0.995);
    if (t0 > 1.25) continue;
    const f = f0 * Math.pow(f1 / f0, Math.random());     // sorteio uniforme na escala de oitavas
    const soar = receita.soar[0] + Math.random() * (receita.soar[1] - receita.soar[0]);
    const a = 0.22 * Math.pow(Math.random(), 1.5) * Math.exp(-t0 / 0.45);
    const i0 = Math.floor(t0 * sr);
    const fim = Math.min(n, i0 + Math.floor(soar * 6 * sr));
    for (let i = i0; i < fim; i++) {
      const t = (i - i0) / sr;
      const e = Math.exp(-t / soar);
      d[i] += a * e * (Math.sin(TWO_PI * f * t) + 0.35 * Math.sin(TWO_PI * f * 2.32 * t) * e + 0.15 * Math.sin(TWO_PI * f * 4.25 * t) * e);
    }
  }
  // normaliza o pico em 0,9
  let pico = 0;
  for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(d[i]));
  for (let i = 0; i < n; i++) d[i] *= 0.9 / pico;
  return buffer;
}

function prepararQuebras() {
  quebras = {};
  for (const nome in RECEITAS_DE_QUEBRA) {
    quebras[nome] = [0, 1, 2].map(() => gerarQuebra(RECEITAS_DE_QUEBRA[nome]));
  }
}

// Uma coisa quebrando. A força é a velocidade da batida em cm/s. Na câmera
// lenta o som toca mais devagar (playbackRate), e por isso mais grave e
// mais longo, como os outros sons.
function somQuebra(tipo, velocidade) {
  if (!audio) return;
  if (!estragou) pararMusica();
  estragou = true;
  const t0 = audio.currentTime;
  // até seis coisas quebram quase juntas: cada uma fica num volume baixo
  // para a soma não estourar
  const forca = 0.45 * constrain(velocidade / 350, 0.4, 1.2);
  const versoes = quebras[tipo === 'prato' ? 'louca' : 'vidro'];
  const fonte = audio.createBufferSource();
  fonte.buffer = versoes[Math.floor(Math.random() * versoes.length)];
  fonte.playbackRate.value = fatorSom() * (0.93 + Math.random() * 0.14);
  const g = audio.createGain();
  g.gain.value = forca;
  fonte.connect(g).connect(saida);
  fonte.start(t0);
  // o macarrão caindo junto com o prato: uma batida surda e abafada
  if (tipo === 'prato') {
    const k = fatorSom();
    chiado('lowpass', 450 * k, 1, 0.4 * forca, 0.1 / k, t0 + 0.01);
  }
}

// Um caco quicando: um tique agudo bem curto. São muitos ao mesmo tempo,
// então no máximo três por quadro.
function somCaco(velocidade) {
  if (!audio || sonsNesteQuadro >= 3) return;
  sonsNesteQuadro++;
  const k = fatorSom();
  tom((3500 + Math.random() * 4500) * k, constrain(velocidade / 900, 0.02, 0.12), 0.025 / k);
}

// A caneta riscando a conta: ruído agudo que treme depressa, ligado
// 1,6 s depois de a conta aparecer (o mesmo atraso da linha no CSS), e
// depois as três palavrinhas do "acho que não".
function somCaneta() {
  if (!audio) return;
  const t = audio.currentTime + 1.6;
  for (let i = 0; i < 9; i++) chiado('bandpass', 3800 + (i % 2) * 600, 3, 0.4, 0.03, t + i * 0.075);
  for (let p = 0; p < 3; p++) {
    for (let i = 0; i < 4; i++) chiado('bandpass', 3000 + Math.random() * 1500, 3, 0.25, 0.02, t + 1 + p * 0.22 + i * 0.04);
  }
}

// -----------------------------------------------------------------------
// O burburinho do salão
//
// É uma gravação de verdade de um restaurante cheio: 16 s de "crowded
// restaurant 2", de brentanamo, no Freesound (freesound.org), em domínio
// público (Creative Commons 0). Vozes sintetizadas não convenceram: por
// mais que o espectro batesse com o da gravação, soavam como um coral de
// fantasmas. Do arquivo original foi escolhido o trecho mais constante, sem
// uma voz ou risada se destacando, e ele foi comprimido em MP3 (mono,
// 24 kbit/s, 48 KB). Para o filme continuar sendo um arquivo só, o MP3
// está guardado no fim deste arquivo como texto, em base64
// (GRAVACAO_SALAO), e é decodificado quando o som liga.
//
// Para tocar sem fim, cada cópia nova começa 2 s antes de a anterior
// acabar, de um ponto sorteado do trecho, e as duas se cruzam: uma sobe
// enquanto a outra desce. As curvas são um seno e um cosseno, de potência
// igual (sen² + cos² = 1), porque duas gravações diferentes somadas pela
// metade cada perderiam volume no meio da troca. A emenda não aparece, e o
// pequeno silêncio que o MP3 põe no começo e no fim do arquivo fica de fora.
// -----------------------------------------------------------------------

const CRUZAMENTO = 2;   // segundos em que duas cópias tocam juntas

function criarSalao() {
  salao = { volume: audio.createGain(), abafa: audio.createBiquadFilter(), talher: 8, gravacao: null, proxima: 0 };
  salao.abafa.type = 'lowpass';
  salao.abafa.frequency.value = 5000;
  salao.volume.gain.value = 0;
  salao.abafa.connect(salao.volume).connect(saida);
  // as curvas de subida e descida
  salao.sobe = new Float32Array(64);
  salao.desce = new Float32Array(64);
  for (let i = 0; i < 64; i++) {
    salao.sobe[i] = Math.sin(HALF_PI * i / 63);
    salao.desce[i] = Math.cos(HALF_PI * i / 63);
  }
  const bytes = Uint8Array.from(atob(GRAVACAO_SALAO.replace(/\s/g, '')), c => c.charCodeAt(0));
  audio.decodeAudioData(bytes.buffer).then(g => { salao.gravacao = g; });
}

// Agenda a próxima cópia da gravação quando a atual estiver perto do fim.
function tocarSalao() {
  if (!salao.gravacao) return;
  const agora = audio.currentTime;
  if (salao.proxima > agora + 0.5) return;
  const inicio = Math.max(salao.proxima, agora);
  const de = 0.1 + Math.random() * 3.5;                  // de onde começa
  const dura = salao.gravacao.duration - 0.1 - de;       // até perto do fim
  const fonte = audio.createBufferSource();
  fonte.buffer = salao.gravacao;
  const g = audio.createGain();
  g.gain.setValueAtTime(0, inicio);
  g.gain.setValueCurveAtTime(salao.sobe, inicio, CRUZAMENTO);
  g.gain.setValueCurveAtTime(salao.desce, inicio + dura - CRUZAMENTO, CRUZAMENTO);
  fonte.connect(g).connect(salao.abafa);
  fonte.start(inicio, de, dura);
  salao.proxima = inicio + dura - CRUZAMENTO;
}

// O volume do salão em cada cena: cheio no começo, quase sumindo no susto
// e calado depois do estrago, até voltar aos poucos no fim.
function volumeDoSalao() {
  const nome = CENAS[diretor.cena].nome;
  if (estragou) return nome === 'fim' ? 0.1 : 0;
  if (nome === 'susto') return 0.06;
  return 0.16;
}

// -----------------------------------------------------------------------
// A trilha
//
// Uma bossa-nova curtinha em quatro acordes (Dm9, G13, Cmaj9, A7), num
// piano elétrico simples: cada nota é um tom triangular com um seno uma
// oitava acima, que batem e somem. O baixo toca a nota do acorde no
// primeiro tempo e a quinta no terceiro, e o piano toca no ritmo da bossa
// (as colcheias 0, 3, 6 e 10 de um ciclo de dois compassos de 8).
//
// A música tem o próprio relógio (musica.tempo), que anda com o tempo do
// filme: na câmera lenta ela fica lenta e mais grave, como um disco
// perdendo a rotação. Quando a primeira coisa quebra, ela para de uma vez.
// -----------------------------------------------------------------------

const ACORDES = [
  [38, [53, 57, 60, 64]],   // Dm9: ré no baixo; fá, lá, dó, mi
  [43, [53, 59, 64, 69]],   // G13: sol; fá, si, mi, lá
  [36, [52, 55, 59, 62]],   // Cmaj9: dó; mi, sol, si, ré
  [45, [55, 61, 64, 67]]    // A7: lá; sol, dó#, mi, sol
];
const COLCHEIA = 60 / 112 / 2;            // 112 batidas por minuto
const RITMO_BOSSA = [0, 3, 6, 10, 13];    // em colcheias, num ciclo de 16

function criarMusica() {
  musica = { tempo: 0, proxima: 0, volume: audio.createGain(), brilho: audio.createBiquadFilter() };
  musica.brilho.type = 'lowpass';
  musica.brilho.frequency.value = 2600;
  musica.volume.gain.value = 0.8;
  musica.brilho.connect(musica.volume).connect(saida);
}

function midiParaHz(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}

function notaDePiano(n, volume, k) {
  const f = midiParaHz(n) * k;
  tom(f, 0.045 * volume, 0.35 / k, audio.currentTime, 'triangle', musica.brilho);
  tom(f * 2, 0.015 * volume, 0.2 / k, audio.currentTime, 'sine', musica.brilho);
}

// A cada quadro: se o relógio da música passou da próxima colcheia, ela
// toca o que estiver marcado ali.
function tocarMusica(dt) {
  if (estragou && CENAS[diretor.cena].nome !== 'fim') return;
  musica.tempo += dt * escala;
  while (musica.tempo >= musica.proxima * COLCHEIA) {
    const c = musica.proxima;
    const [baixo, notas] = ACORDES[floor(c / 16) % 4];
    const noCiclo = c % 16;
    // a câmera lenta deixa a música mais grave, mas menos que os outros sons
    const k = 0.7 + 0.3 * escala;
    if (noCiclo % 8 === 0) tom(midiParaHz(baixo) * k, 0.16, 0.5 / k, audio.currentTime, 'sine', musica.brilho);
    if (noCiclo % 8 === 4) tom(midiParaHz(baixo + 7) * k, 0.12, 0.4 / k, audio.currentTime, 'sine', musica.brilho);
    if (RITMO_BOSSA.includes(noCiclo)) {
      for (const n of notas) notaDePiano(n, noCiclo === 0 ? 1 : 0.75, k);
    }
    musica.proxima++;
  }
}

// O disco para: um "risco" rápido de agulha e o volume cai a zero.
function pararMusica() {
  if (!audio) return;
  const t = audio.currentTime;
  const filtro = chiado('bandpass', 1800, 2, 0.25, 0.08, t);
  filtro.frequency.setValueAtTime(2600, t);
  filtro.frequency.exponentialRampToValueAtTime(500, t + 0.18);
  musica.volume.gain.cancelScheduledValues(t);
  musica.volume.gain.setTargetAtTime(0, t, 0.03);
}

// -----------------------------------------------------------------------
// A cada quadro
// -----------------------------------------------------------------------

function atualizarSom(dtReal) {
  sonsNesteQuadro = 0;
  if (!audio || pausado) return;
  const agora = audio.currentTime;

  // o salão: o volume e o abafado seguem a cena e a câmera lenta
  salao.volume.gain.setTargetAtTime(volumeDoSalao(), agora, 0.25);
  salao.abafa.frequency.setTargetAtTime(600 + 4400 * escala, agora, 0.1);
  tocarSalao();
  // de vez em quando um talher bate num prato em alguma mesa
  salao.talher -= dtReal * escala;
  if (salao.talher < 0 && volumeDoSalao() > 0.1) {
    somTilintar(0.08, 3000 + Math.random() * 1500);
    salao.talher = 6 + Math.random() * 10;
  }

  // na volta, depois do fim, a música recomeça baixinho
  if (CENAS[diretor.cena].nome === 'fim' && musica.volume.gain.value < 0.01 && estragou) {
    musica.volume.gain.setTargetAtTime(0.45, agora, 1.5);
  }
  tocarMusica(dtReal);
}

// Os passos, chamados a cada passo da física: o garçom (ou um cliente) pisa
// sempre que a fase da perna passa de um múltiplo de meio ciclo.
function ouvirPassos() {
  const g = floor(garcom.passo * 2);
  if (g !== ultimoPasso.garcom) {
    ultimoPasso.garcom = g;
    somPasso(constrain(abs(garcom.vel) / 120, 0.3, 1));
  }
  for (const p of pessoas) {
    if (!p.emPe) continue;
    const n = floor(p.passo * 2);
    if (n !== (p.ultimoPasso || 0)) {
      p.ultimoPasso = n;
      somPasso(0.45);
    }
  }
}
const GRAVIDADE = 981;          // cm/s²

// a sala
const SALA_X = 500;             // a sala vai de -SALA_X a SALA_X
const SALA_Z = 800;
const PE_DIREITO = 320;

// o garçom
const RAIO_GARCOM = 26;
const VEL_MAX = 170;            // cm/s
const ACELERACAO = 220;         // cm/s²
const GIRO = 1.9;               // rad/s

// a bandeja
const RAIO_BANDEJA = 32;
const BRACO = 44;                 // braço e antebraço do garçom, cm cada
const ALTURA_BANDEJA = 108;
const INCLINACAO_MAX = 0.42;    // rad, para cada eixo

let garcom, bandeja;
let itens = [];        // o que está em cima da bandeja
let caindo = [];       // o que caiu e ainda está no ar
let cacos = [];        // pedaços no chão (ou voando)
let gotas = [];        // líquido no ar
let pocas = [];        // líquido no chão
let restos = [];       // o macarrão que caiu junto com o prato
let mesas = [], cadeiras = [], pessoas = [];
let modelos = {}, texturas = {}, pedacos = {}, amostras = {};
let filtro, perigo = 0;
let cam = { olho: null, alvo: null };

// O que cada item é: tamanho da base (para colisão), altura do centro de
// massa (para saber quando tomba), atrito com a bandeja e o líquido.
const TIPOS = {
  copo:  { raio: 5.2, altura: 13, centro: 5.5, base: 4.6, atritoEst: 0.3, atritoDin: 0.27,
           liquido: { cor: [175, 214, 235, 170], nivel: 9.5, borda: 13, raioTopo: 5.2 }, gorjeta: 4 },
  taca:  { raio: 5.0, altura: 19, centro: 10.5, base: 4.2, atritoEst: 0.34, atritoDin: 0.3,
           liquido: { cor: [120, 14, 36, 235], nivel: 14.5, borda: 19, raioTopo: 5.0, fundo: 10 }, gorjeta: 7 },
  prato: { raio: 11.5, altura: 6, centro: 1.5, base: 11, atritoEst: 0.26, atritoDin: 0.23,
           liquido: null, gorjeta: 6 }
};

// direções do garçom no chão: para a frente e para a direita da tela
function frenteDe(a) { return createVector(sin(a), 0, cos(a)); }
function direitaDe(a) { return createVector(-cos(a), 0, sin(a)); }

// -----------------------------------------------------------------------
// A bandeja
//
// A bandeja é um referencial que se move: ela anda com o garçom, balança
// com os passos e inclina com o mouse. O que está em cima dela sente duas
// coisas: a gravidade, puxando para o lado que está mais baixo, e a
// aceleração da bandeja, ao contrário (quando o garçom acelera para a
// frente, o copo "vai" para trás). A soma é a gravidade efetiva.
// -----------------------------------------------------------------------

// As rotações do p5, aplicadas à mão num vetor. A ordem é a mesma do
// desenho: rotateY(angulo), depois rotateZ, depois rotateX. Aplicar a um
// vetor do referencial da bandeja dá a direção dele no mundo.
function girarX(v, t) { return createVector(v.x, v.y * cos(t) - v.z * sin(t), v.y * sin(t) + v.z * cos(t)); }
function girarY(v, t) { return createVector(v.x * cos(t) + v.z * sin(t), v.y, -v.x * sin(t) + v.z * cos(t)); }
function girarZ(v, t) { return createVector(v.x * cos(t) - v.y * sin(t), v.x * sin(t) + v.y * cos(t), v.z); }
function daBandeja(v) {
  return girarY(girarZ(girarX(v, bandeja.rotX), bandeja.rotZ), garcom.angulo);
}

function atualizarBandeja(dt) {
  const b = bandeja;
  // A inclinação que o roteiro pede (inclinacaoAlvo, definida pela cena)
  // é perseguida aos poucos, como a mão de alguém: lado direito mais baixo
  // com x positivo, frente mais baixa com z positivo.
  b.inclX = lerp(b.inclX, inclinacaoAlvo.x, min(1, dt * 7));
  b.inclZ = lerp(b.inclZ, inclinacaoAlvo.z, min(1, dt * 7));
  b.rotZ = -b.inclX;
  b.rotX = -b.inclZ;

  // a posição: na frente do garçom, um pouco à direita, na altura do peito,
  // subindo e descendo de leve a cada passo
  const g = garcom;
  const balanco = sin(g.passo * TWO_PI * 2) * 0.35 * min(1, abs(g.vel) / 60);
  // Na reverência, a bandeja desce e vai um pouco para a frente. No susto,
  // o braço dá um reflexo (g.puxao, de 0 a 1): traz a bandeja para perto do
  // corpo e um pouco para cima, protegendo o pedido.
  b.pos = createVector(g.x, -(ALTURA_BANDEJA + balanco - 8 * g.reverencia + 5 * g.puxao), g.z)
    .add(frenteDe(g.angulo).mult(44 + 22 * g.reverencia - 11 * g.puxao))
    .add(direitaDe(g.angulo).mult(17 + 3 * g.puxao));

  // os eixos da bandeja no mundo
  b.normal = daBandeja(createVector(0, -1, 0));     // para cima
  b.eDir = daBandeja(createVector(-1, 0, 0));       // para a direita
  b.eFrente = daBandeja(createVector(0, 0, 1));     // para a frente

  // velocidade e aceleração por diferença entre quadros, suavizadas para o
  // ruído do tempo entre quadros não virar tremedeira
  if (b.posAnt && dt > 0) {
    const vel = p5.Vector.sub(b.pos, b.posAnt).div(dt);
    const acel = p5.Vector.sub(vel, b.vel).div(dt);
    b.acel.lerp(acel, 0.35);
    b.vel = vel;
  }
  b.posAnt = b.pos.copy();
}

// A gravidade efetiva, separada em duas partes: a que aperta o item contra
// a bandeja (normal) e a que empurra ao longo dela (u para a direita,
// v para a frente).
function gravidadeEfetiva() {
  const b = bandeja;
  const gEf = createVector(0, GRAVIDADE, 0).sub(b.acel);
  const aperto = -gEf.dot(b.normal);
  return {
    normal: max(aperto, 1),
    u: gEf.dot(b.eDir),
    v: gEf.dot(b.eFrente)
  };
}

// -----------------------------------------------------------------------
// Os itens em cima da bandeja
// -----------------------------------------------------------------------

function atualizarItens(dt) {
  const G = gravidadeEfetiva();
  perigo = 0;

  for (const it of itens) {
    const T = it.T;
    const lado = createVector(G.u, G.v);
    const forca = lado.mag();

    // Tombar: um objeto alto e de base estreita tomba antes de escorregar.
    // Ele vira quando a força lateral passa da normal vezes a razão entre
    // o raio da base e a altura do centro de massa (é o mesmo motivo pelo
    // qual uma taça vira mais fácil que um copo baixo).
    const limiteTombo = G.normal * T.base / T.centro;
    if (!it.tombado && T.tipo !== 'prato' && forca > limiteTombo && it.tipo !== 'prato') {
      it.tombado = true;
      it.dirTombo = lado.copy().normalize();
    }
    if (it.tombado) {
      it.tombo = min(1, it.tombo + dt * 5);
      derramarDaBorda(it, dt);
    }

    // Escorregar: atrito estático segura até um limite; passou dele, o item
    // anda, freado pelo atrito dinâmico. Tombado, ele rola, quase sem atrito.
    const atritoEst = it.tombado ? 0.02 : T.atritoEst;
    const atritoDin = it.tombado ? 0.015 : T.atritoDin;
    const vel = createVector(it.du, it.dv);
    if (!it.deslizando) {
      if (forca > atritoEst * G.normal) it.deslizando = true;
    }
    if (it.deslizando) {
      const freio = vel.mag() > 0.01 ? vel.copy().normalize().mult(-atritoDin * G.normal) : createVector(0, 0);
      vel.add(p5.Vector.add(lado, freio).mult(dt));
      // A cortiça da bandeja segura um pouco mais quanto mais rápido o item
      // anda (um amortecimento): assim ele escorrega devagar e dá tempo de
      // corrigir a inclinação antes de chegar na borda.
      vel.mult(Math.exp(-(it.tombado ? 1.2 : 3.5) * dt));
      // parou de vez se a velocidade é pequena e a força não vence o atrito
      if (vel.mag() < 1.5 && forca <= atritoEst * G.normal) {
        vel.set(0, 0);
        it.deslizando = false;
      }
    }
    it.du = vel.x;
    it.dv = vel.y;
    it.u += it.du * dt;
    it.v += it.dv * dt;

    // o líquido balança como uma mola amortecida, perseguindo a inclinação
    // que a gravidade efetiva pede para a superfície
    if (T.liquido && it.cheio > 0 && !it.tombado) atualizarLiquido(it, G, dt);

    // o perigo (para o filtro): perto da borda, perto de tombar, derramando
    const borda = sqrt(it.u * it.u + it.v * it.v) / RAIO_BANDEJA;
    perigo = max(perigo, constrain((borda - 0.6) / 0.4, 0, 1));
    if (!it.tombado && it.tipo !== 'prato') perigo = max(perigo, constrain((forca / limiteTombo - 0.55) / 0.45, 0, 1));
  }

  separarItens();

  // quem passou da borda cai
  for (let k = itens.length - 1; k >= 0; k--) {
    const it = itens[k];
    const r = sqrt(it.u * it.u + it.v * it.v);
    if (r > RAIO_BANDEJA) {
      itens.splice(k, 1);
      soltar(it);
    }
  }
}

// Os itens não se atravessam: se dois círculos se sobrepõem, cada um é
// empurrado metade da distância para fora, e a velocidade que um tinha
// em direção ao outro é dividida entre os dois.
function separarItens() {
  for (let i = 0; i < itens.length; i++) {
    for (let j = i + 1; j < itens.length; j++) {
      const a = itens[i], b = itens[j];
      const ra = raioNaBandeja(a), rb = raioNaBandeja(b);
      const dx = b.u - a.u, dv = b.v - a.v;
      const d = sqrt(dx * dx + dv * dv);
      const minimo = ra + rb;
      if (d < minimo && d > 0.0001) {
        const nx = dx / d, nv = dv / d;
        const empurra = (minimo - d) / 2;
        a.u -= nx * empurra; a.v -= nv * empurra;
        b.u += nx * empurra; b.v += nv * empurra;
        const relativa = (b.du - a.du) * nx + (b.dv - a.dv) * nv;
        if (relativa < 0) {
          // uma batida de verdade (não só encostar) faz os dois tilintarem
          if (relativa < -6 && sonsNesteQuadro < 3) {
            sonsNesteQuadro++;
            somTilintar(min(1, -relativa / 40));
          }
          const troca = relativa / 2;
          a.du += nx * troca; a.dv += nv * troca;
          b.du -= nx * troca; b.dv -= nv * troca;
          a.deslizando = b.deslizando = true;
        }
      }
    }
  }
}

function raioNaBandeja(it) {
  // deitado, o copo ocupa mais espaço: metade da altura
  return it.tombado ? max(it.T.raio, it.T.altura * 0.45) : it.T.raio;
}

function atualizarLiquido(it, G, dt) {
  const L = it.T.liquido;
  // a superfície quer ficar perpendicular à gravidade efetiva: a tangente
  // da inclinação dela é a força lateral dividida pela normal
  const alvo = createVector(G.u / G.normal, G.v / G.normal);
  const K = 90, C = 4;   // mola (frequência de ~1,5 Hz) e amortecimento
  const acel = p5.Vector.sub(alvo, it.onda).mult(K).sub(it.ondaVel.copy().mult(C));
  it.ondaVel.add(acel.mult(dt));
  it.onda.add(it.ondaVel.copy().mult(dt));

  // Derrama quando a superfície inclinada encosta na borda do copo:
  // a tangente máxima é a folga entre o nível e a borda dividida pelo raio.
  const nivel = nivelDe(it);
  const maximo = (L.borda - nivel) / L.raioTopo;
  const excesso = it.onda.mag() - maximo;
  if (excesso > 0) {
    const perde = min(it.cheio, excesso * dt * 0.9);
    it.cheio -= perde;
    if (random() < 0.7) pingar(it, it.onda.copy().normalize(), 1);
    if (it.cheio < 0.02) it.cheio = 0;
  }
  perigo = max(perigo, constrain((it.onda.mag() / max(maximo, 0.01) - 0.6) / 0.4, 0, 1));
}

// O raio de dentro do bojo da taça numa altura h: o perfil de fora do
// modelo (veja modelos.taca) menos a espessura do vidro.
const BOJO = [[10, 2.5], [13, 4.6], [16.5, 5.0], [19, 4.7]];
function raioDoBojo(h) {
  if (h <= BOJO[0][0]) return BOJO[0][1] - 0.4;
  for (let k = 1; k < BOJO.length; k++) {
    const [h0, r0] = BOJO[k - 1], [h1, r1] = BOJO[k];
    if (h <= h1) return lerp(r0, r1, (h - h0) / (h1 - h0)) - 0.4;
  }
  return BOJO[BOJO.length - 1][1] - 0.4;
}

// O vinho tem a forma do bojo, que afina embaixo: um cilindro reto
// sairia pelo fundo da taça. Como o nível muda quando derrama, há uma malha
// pronta para cada nível, de 0,25 em 0,25 cm a partir de 10,5 cm, montada pelo mesmo
// revolucao() dos copos, com o perfil de dentro do bojo até aquele nível.
function prepararVinho() {
  const malhas = [];
  for (let n = 0; n <= 34; n++) {
    const topo = 10.5 + n * 0.25;
    const perfil = [[0, 10.2]];
    for (let h = 10.4; h < topo; h += 0.6) perfil.push([raioDoBojo(h), h]);
    perfil.push([raioDoBojo(topo), topo]);
    malhas.push(revolucao(perfil, 24));
  }
  return malhas;
}

function nivelDe(it) {
  const L = it.T.liquido;
  const fundo = L.fundo || 1;
  return fundo + (L.nivel - fundo) * it.cheio;
}

// Uma taça tombando derrama pela borda. O líquido só começa a sair quando
// ela já inclinou uns 20 graus, e sai pelo ponto mais baixo da borda, que
// vai mudando de lugar enquanto ela deita: a taça gira em volta da beira
// da base (a uma distância 'base' do eixo), então um ponto a uma distância
// x dessa beira, na horizontal, e a uma altura h, vai para
//   x·cos(a) + h·sen(a) na horizontal e  h·cos(a) - x·sen(a) na altura.
// (Se as gotas saíssem da borda da taça em pé, cairiam por dentro dela.)
function derramarDaBorda(it, dt) {
  const L = it.T.liquido;
  if (!L || it.cheio <= 0) return;
  const a = it.tombo * HALF_PI;
  if (a < 0.35) return;
  const vazao = min(it.cheio, dt * 3);       // esvazia em uns 0,3 s
  it.cheio -= vazao;
  it.gotasPorSair = (it.gotasPorSair || 0) + 14 * vazao;
  const x = L.raioTopo - it.T.base, h = L.borda;
  const fora = it.T.base + x * cos(a) + h * sin(a);
  const altura = max(0.5, h * cos(a) - x * sin(a));
  const d = it.dirTombo;
  while (it.gotasPorSair >= 1) {
    it.gotasPorSair--;
    const p = pontoDaBandeja(it.u + d.x * fora, it.v + d.y * fora, altura);
    // (sorteios com Math.random, para não mexer na sequência do random() do
    // p5, que decide como os cacos voam)
    const sorteio = (a, b) => a + Math.random() * (b - a);
    const jato = p5.Vector.add(bandeja.eDir.copy().mult(d.x), bandeja.eFrente.copy().mult(d.y)).mult(sorteio(20, 50));
    gotas.push({ p, vel: p5.Vector.add(bandeja.vel, jato).add(createVector(sorteio(-8, 8), -sorteio(0, 15), sorteio(-8, 8))), cor: L.cor });
  }
}

function nomeDe(it) {
  return { copo: 'O copo', taca: 'A taça', prato: 'O prato' }[it.tipo];
}

// a posição no mundo de um ponto da bandeja (u, v), a uma altura acima dela
function pontoDaBandeja(u, v, altura) {
  return p5.Vector.add(bandeja.pos, daBandeja(createVector(-u, -altura - 1.2, v)));
}

// uma gota sai pela borda do copo, para o lado em que o líquido subiu
function pingar(it, lado, n) {
  const L = it.T.liquido;
  for (let k = 0; k < n; k++) {
    const u = it.u + lado.x * L.raioTopo, v = it.v + lado.y * L.raioTopo;
    const p = pontoDaBandeja(u, v, L.borda);
    const espirro = p5.Vector.add(
      bandeja.eDir.copy().mult(lado.x * random(20, 60)),
      bandeja.eFrente.copy().mult(lado.y * random(20, 60)));
    gotas.push({ p, vel: p5.Vector.add(bandeja.vel, espirro).add(createVector(random(-10, 10), -random(0, 40), random(-10, 10))), cor: L.cor });
  }
}

// -----------------------------------------------------------------------
// O que caiu: queda livre, quebra e cacos
// -----------------------------------------------------------------------

// A altura do que está embaixo de um ponto: em cima de uma mesa é o tampo,
// no resto é o chão. É ela que faz uma taça caída sobre uma mesa quebrar
// em cima da mesa, e não atravessá-la. Os números são os da toalha em
// mesaRedonda(): raio 48 e o topo a 79 cm do chão.
function alturaDoChao(x, z) {
  for (const m of mesas) {
    if (dist(x, z, m.x, m.z) < 47.5) return 79;
  }
  return 0;
}

// Soltar: o item sai da bandeja continuando exatamente na posição em que
// estava, com as mesmas rotações do desenho (o ângulo do garçom, a
// inclinação da bandeja e, se ele tinha tombado, o tombo). A partir daí ele
// vai virando para o lado em que escorregou, como quem cai pela borda.
function soltar(it) {
  const p = pontoDaBandeja(it.u, it.v, 0);
  const vel = p5.Vector.add(bandeja.vel,
    bandeja.eDir.copy().mult(it.du)).add(bandeja.eFrente.copy().mult(it.dv));
  // a direção em que ele saiu, na bandeja (se estava parado, a do raio)
  const saida = createVector(it.du, it.dv);
  if (saida.mag() < 0.5) saida.set(it.u, it.v);
  caindo.push({
    it, p, vel,
    angulo: garcom.angulo, rotZ: bandeja.rotZ, rotX: bandeja.rotX,
    anguloSaida: atan2(-saida.x, saida.y),
    virada: 0,
    giro: it.tombado ? 2.5 : 5
  });
}

// As rotações de um item caindo, na mesma ordem do desenho, aplicadas a um
// ponto do item: serve para saber onde fica o topo dele (para ver se já
// bateu) e onde nasce cada caco.
function orientar(c, v) {
  let r = v.copy();
  const it = c.it;
  if (it.tombado) {
    r = girarX(r, -it.tombo * HALF_PI);
    r = girarY(r, atan2(-it.dirTombo.x, it.dirTombo.y));
  }
  r = girarY(r, -c.anguloSaida);
  r = girarX(r, -c.virada);
  r = girarY(r, c.anguloSaida);
  r = girarX(r, c.rotX);
  r = girarZ(r, c.rotZ);
  return girarY(r, c.angulo);
}

function atualizarQuedas(dt) {
  for (let k = caindo.length - 1; k >= 0; k--) {
    const c = caindo[k];
    c.vel.y += GRAVIDADE * dt;
    c.p.add(p5.Vector.mult(c.vel, dt));
    // vira até ficar deitado (um quarto de volta além do que já estava)
    c.virada = min(c.virada + c.giro * dt, HALF_PI);
    // bate quando a parte mais baixa (a base ou o topo) chega na superfície
    let maisBaixo = -Infinity;
    for (const v of amostras[c.it.tipo]) {
      const y = c.p.y + orientar(c, v).y;
      if (y > maisBaixo) maisBaixo = y;
    }
    const chao = alturaDoChao(c.p.x, c.p.z);
    if (-maisBaixo <= chao) {
      c.p.y -= maisBaixo + chao;
      caindo.splice(k, 1);
      quebrar(c);
    }
  }

  for (const s of cacos) {
    if (s.parado) continue;
    s.vel.y += GRAVIDADE * dt;
    s.p.add(p5.Vector.mult(s.vel, dt));
    s.ang.add(p5.Vector.mult(s.giro, dt));
    // O ponto mais baixo do caco, já girado (no p5 o y cresce para baixo,
    // então o mais baixo é o de y maior). É ele que não pode passar da
    // superfície, e não o centro: um caco largo e inclinado atravessaria.
    let maisBaixo = -Infinity;
    for (const v of s.pontas) {
      const y = girarX(girarY(girarZ(v, s.ang.z), s.ang.y), s.ang.x).y;
      if (y > maisBaixo) maisBaixo = y;
    }
    const chao = alturaDoChao(s.p.x, s.p.z);
    if (-(s.p.y + maisBaixo) <= chao + 0.6) {
      s.p.y = -(chao + 0.6) - maisBaixo;
      if (s.vel.y > 40) somCaco(s.vel.y);
      if (chao > 0) {
        // Na toalha quase não quica: escorrega, freado por um atrito
        // constante (perde 300 cm/s a cada segundo), e para de girar.
        s.vel.y *= -0.1;
        const deLado = createVector(s.vel.x, 0, s.vel.z);
        const v = deLado.mag();
        if (v > 0) deLado.setMag(max(0, v - 300 * dt));
        s.vel.x = deLado.x;
        s.vel.z = deLado.z;
        s.giro.mult(0.8);
        if (abs(s.vel.y) < 15 && deLado.mag() < 2) s.parado = true;
      } else {
        // no piso quica perdendo energia e é freado pelo atrito
        s.vel.y *= -0.25;
        s.vel.x *= 0.6;
        s.vel.z *= 0.6;
        s.giro.mult(0.5);
        if (abs(s.vel.y) < 20 && s.vel.mag() < 15) s.parado = true;
      }
    }
  }
  // limita a quantidade de cacos, tirando os mais antigos
  if (cacos.length > 400) cacos.splice(0, cacos.length - 400);

  for (let k = gotas.length - 1; k >= 0; k--) {
    const g = gotas[k];
    g.vel.y += GRAVIDADE * dt;
    g.p.add(p5.Vector.mult(g.vel, dt));
    // A gota que cai em cima da bandeja não a atravessa: ela escorre pela
    // superfície para o lado mais baixo (o da gravidade efetiva) e só cai
    // de novo quando passa da borda. Parada por muito tempo, a cortiça
    // absorve.
    const rel = p5.Vector.sub(g.p, bandeja.pos);
    const h = rel.dot(bandeja.normal);
    if (!g.naBandeja && h < 1.2 && h > -6) {
      const u = rel.dot(bandeja.eDir), v = rel.dot(bandeja.eFrente);
      if (u * u + v * v < RAIO_BANDEJA * RAIO_BANDEJA) {
        g.naBandeja = true;
        g.u = u; g.v = v; g.vida = 0;
      }
    }
    if (g.naBandeja) {
      const G = gravidadeEfetiva();
      g.u += G.u * 0.1 * dt;
      g.v += G.v * 0.1 * dt;
      g.vida += dt;
      g.p = pontoDaBandeja(g.u, g.v, 0.3);
      if (g.u * g.u + g.v * g.v > RAIO_BANDEJA * RAIO_BANDEJA) {
        // passou da borda: cai, com a velocidade da bandeja e um pouco
        // para fora
        g.naBandeja = false;
        const fora = p5.Vector.add(bandeja.eDir.copy().mult(g.u), bandeja.eFrente.copy().mult(g.v)).setMag(25);
        g.vel = p5.Vector.add(bandeja.vel, fora);
        g.p.add(fora.copy().setMag(1.5));
      } else if (g.vida > 4) {
        gotas.splice(k, 1);
      }
      continue;
    }
    const chao = alturaDoChao(g.p.x, g.p.z);
    if (-g.p.y <= chao) {
      gotas.splice(k, 1);
      adicionarPoca(g.p.x, g.p.z, chao, g.cor);
    }
  }
}

function adicionarPoca(x, z, h, cor) {
  for (const p of pocas) {
    if (p.h === h && dist(p.x, p.z, x, z) < p.r) {
      p.r = min(p.r + 0.6, 28);
      return;
    }
  }
  if (pocas.length > 60) pocas.shift();
  pocas.push({ x, z, h, r: 3, cor });
}

// Quebrar: o item vira os pedaços que foram preparados no setup a partir
// da própria malha dele (veja prepararPedacos). Cada pedaço sai com a
// velocidade da queda, mais um empurrão para fora e para cima.
function quebrar(c) {
  const it = c.it;
  if (quandoQuebrou === null) quandoQuebrou = tempo;
  somQuebra(it.tipo, c.vel.mag());
  // o prato quebra, mas o macarrão fica onde caiu, espalhado
  if (it.tipo === 'prato') {
    restos.push({ x: c.p.x, z: c.p.z, h: alturaDoChao(c.p.x, c.p.z), ang: c.angulo + c.anguloSaida });
  }
  if (it.T.liquido && it.cheio > 0) {
    for (let k = 0; k < 12 * it.cheio; k++) {
      gotas.push({ p: c.p.copy().add(createVector(0, -2, 0)), vel: createVector(random(-90, 90), -random(40, 160), random(-90, 90)), cor: it.T.liquido.cor });
    }
  }
  // Em cima da mesa a toalha amortece a batida: os cacos saem rentes,
  // espalhando-se de lado e escorregando pela toalha em vez de voar. Como
  // as coisas caem perto da borda, os cacos também são empurrados um pouco
  // para o meio da mesa (uma escolha de direção, para o estrago ficar em
  // cima dela e não no chão).
  const naToalha = alturaDoChao(c.p.x, c.p.z) > 0;
  const forca = naToalha ? 0.3 : 1;
  const mesa = mesas.find(m => dist(m.x, m.z, c.p.x, c.p.z) < 47.5);
  for (const pedaco of pedacos[it.tipo]) {
    let fora = createVector(pedaco.centro.x, 0, pedaco.centro.z);
    if (fora.mag() < 0.01) fora.set(random(-1, 1), 0, random(-1, 1));
    // um desvio no ângulo, para os pedaços não saírem todos em raios
    fora = girarY(fora.normalize(), random(-1, 1));
    if (naToalha) {
      const paraDentro = createVector(mesa.x - c.p.x, 0, mesa.z - c.p.z).normalize();
      fora.add(paraDentro.mult(0.8)).normalize();
    }
    fora.mult(naToalha ? random(50, 150) : random(60, 180));
    cacos.push({
      malha: pedaco.malha,
      pontas: pedaco.pontas,
      tipo: it.tipo,
      // cada caco nasce onde aquele pedaço estava no item, já virado
      p: p5.Vector.add(c.p, orientar(c, pedaco.centro)),
      vel: p5.Vector.mult(c.vel, naToalha ? 0.1 : 0.25).add(fora).add(createVector(0, -random(80, 220) * forca, 0)),
      ang: createVector(random(TWO_PI), random(TWO_PI), random(TWO_PI)),
      giro: createVector(random(-12, 12), random(-12, 12), random(-12, 12)),
      parado: false
    });
  }
}

// -----------------------------------------------------------------------
// Modelos
// -----------------------------------------------------------------------

// Um sólido de revolução: um perfil (raio, altura) girado em volta do eixo
// y, como o vaso do slide. Um ponto do perfil com raio 0 vira um vértice só
// (o meio do fundo, por exemplo), ligado ao anel vizinho por um leque de
// triângulos, para não haver triângulos degenerados.
// A volta não repete o primeiro vértice: o último liga no primeiro pelo
// índice (i + 1) % n, e por isso não há emenda.
// escolhe até n vértices espalhados de uma lista (sempre os mesmos)
function amostrar(vertices, n) {
  const passo = max(1, floor(vertices.length / n));
  const lista = [];
  for (let i = 0; i < vertices.length; i += passo) lista.push(vertices[i].copy());
  return lista;
}

function revolucao(perfil, n) {
  const g = new p5.Geometry();
  const aneis = [];
  for (const [r, h] of perfil) {
    const anel = [];
    if (r === 0) {
      anel.push(g.vertices.length);
      g.vertices.push(createVector(0, -h, 0));
    } else {
      for (let i = 0; i < n; i++) {
        const a = TWO_PI * i / n;
        anel.push(g.vertices.length);
        g.vertices.push(createVector(r * cos(a), -h, r * sin(a)));
      }
    }
    aneis.push(anel);
  }
  for (let j = 0; j < aneis.length - 1; j++) {
    const A = aneis[j], B = aneis[j + 1];
    for (let i = 0; i < n; i++) {
      const i1 = (i + 1) % n;
      if (A.length === 1) g.faces.push([A[0], B[i1], B[i]]);
      else if (B.length === 1) g.faces.push([A[i], A[i1], B[0]]);
      else g.faces.push([A[i], A[i1], B[i1]], [A[i], B[i1], B[i]]);
    }
  }
  // Como o perfil pode ir para fora ou para dentro, a ordem das faces pode
  // sair do avesso. Conferimos com a normal da primeira face lateral: ela
  // deve apontar para longe do eixo; se não apontar, invertemos todas.
  const [a, b, c] = g.faces[n > 0 && aneis[0].length > 1 ? 0 : n];
  const nf_ = p5.Vector.sub(g.vertices[b], g.vertices[a]).cross(p5.Vector.sub(g.vertices[c], g.vertices[a]));
  const meio = p5.Vector.add(g.vertices[a], g.vertices[b]).add(g.vertices[c]).div(3);
  if (nf_.dot(createVector(meio.x, 0, meio.z)) < 0) {
    g.faces = g.faces.map(([x, y, z]) => [x, z, y]);
  }
  g.computeNormals();
  return g;
}

function montarModelos() {
  // copo: fundo grosso, paredes levemente abertas, sem tampa
  modelos.copo = revolucao([[0, 0], [4.5, 0], [4.6, 1.2], [5.2, 13]], 24);
  // taça: pé, haste fina e bojo
  modelos.taca = revolucao([[0, 0], [4.2, 0], [4.0, 0.5], [0.6, 1.2], [0.5, 8.5], [2.5, 10], [4.6, 13], [5.0, 16.5], [4.7, 19]], 24);
  // prato raso
  modelos.prato = revolucao([[0, 0], [8.5, 0], [11, 1.3], [11.5, 2.0], [10.8, 1.9], [8.2, 0.8], [0, 0.8]], 32);
  // o espaguete em cima do prato, montado com buildGeometry: um monte
  // achatado, fios enrolados por cima (toros deitados em ângulos
  // diferentes), o molho e duas folhas de manjericão. Os ângulos vêm de
  // contas fixas, e não de random(), para o prato ser sempre igual.
  modelos.macarrao = buildGeometry(() => {
    noStroke();
    fill(232, 200, 128);
    push(); translate(0, -1.2, 0); scale(1, 0.4, 1); sphere(6.4, 14, 8); pop();
    fill(240, 212, 140);
    for (let k = 0; k < 12; k++) {
      const a = k * 2.4;
      const d = 0.6 + (k % 4) * 1.25;
      push();
      translate(d * cos(a), -(3.3 - d * 0.42), d * sin(a));
      rotateY(a);
      rotateX(HALF_PI + 0.35 * sin(k * 1.7));
      rotateY(0.3 * cos(k * 2.3));
      torus(1.8 + (k % 3) * 0.55, 0.3, 14, 5);
      pop();
    }
    fill(172, 36, 22);
    push(); translate(0.4, -3.6, -0.3); scale(1, 0.38, 1); sphere(2.8, 12, 6); pop();
    push(); translate(-1.6, -3.2, 1.4); scale(1, 0.5, 1); sphere(1.1, 8, 5); pop();
    fill(58, 122, 42);
    push(); translate(0.9, -4.6, 0.6); rotateY(0.6); scale(1.4, 0.15, 0.7); sphere(1, 8, 5); pop();
    push(); translate(-0.4, -4.5, 1.1); rotateY(-0.9); scale(1.2, 0.15, 0.6); sphere(1, 8, 5); pop();
  });
  modelos.vinho = prepararVinho();
  // o líquido: um cilindro de altura 1, esticado com scale até o nível
  modelos.liquido = buildGeometry(() => {
    noStroke();
    push(); translate(0, -0.5, 0); cylinder(1, 1, 24, 1, true, false); pop();
  });
  // a superfície do líquido, um disco de raio 1 que inclina com a onda
  modelos.superficie = buildGeometry(() => {
    noStroke();
    cylinder(1, 0.05, 24, 1, true, true);
  });

  modelos.bandeja = buildGeometry(() => {
    noStroke();
    push(); translate(0, -0.6, 0); cylinder(RAIO_BANDEJA, 1.2, 40, 1); pop();
  });

  for (const tipo of ['copo', 'taca', 'prato']) pedacos[tipo] = prepararPedacos(modelos[tipo], tipo === 'prato' ? 6 : 7, 2);
  // alguns vértices de cada item, para saber qual é a parte mais baixa dele
  // quando estiver caindo girado (um prato inclinado encosta a borda antes
  // de encostar o meio)
  for (const tipo of ['copo', 'taca', 'prato']) amostras[tipo] = amostrar(modelos[tipo].vertices, 24);

  modelos.mesa = buildGeometry(() => mesaRedonda());
  modelos.cadeira = buildGeometry(() => cadeira());
  modelos.pessoas = [0, 1, 2].map(k => buildGeometry(() => pessoa(k)));
  modelos.bracos = [0, 1, 2].map(k => buildGeometry(() => bracoSentado(k)));
  // uma malha de cabeça para cada expressão, trocadas quando o cliente reage
  modelos.cabecas = [0, 1, 2].map(k => {
    const caras = {};
    for (const e of ['neutro', 'susto', 'choque', 'orgulho']) caras[e] = buildGeometry(() => cabeca(k, e));
    return caras;
  });
  modelos.corpoGarcom = buildGeometry(() => corpoGarcom());
  // A perna tem duas peças, coxa e canela, para o joelho dobrar no passo.
  // Cada peça é feita apontando para +y (para baixo), com o ponto de giro
  // (quadril ou joelho) na origem.
  modelos.coxa = buildGeometry(() => {
    noStroke();
    fill(30, 30, 34);
    push(); translate(0, 22, 0); cylinder(6.5, 44, 10, 1); pop();
    push(); translate(0, 44, 0); sphere(5.8, 10, 8); pop();
  });
  modelos.canela = buildGeometry(() => {
    noStroke();
    fill(30, 30, 34);
    push(); translate(0, 20, 0); cylinder(5.6, 40, 10, 1); pop();
    fill(15);
    push(); translate(0, 41, 4); box(10, 5, 22); pop();
  });
  // o braço esquerdo, solto do corpo para balançar ao andar
  modelos.bracoEsq = buildGeometry(() => {
    noStroke();
    fill(245, 245, 240);
    push(); translate(0, 13, 0); cylinder(4.6, 26, 10, 1); pop();
    push(); translate(0, 26, 0); sphere(4.4, 10, 8); pop();
    push(); translate(0, 37, 1); cylinder(4.2, 22, 10, 1); pop();
    fill(232, 190, 160);
    push(); translate(0, 51, 1.5); sphere(5, 10, 8); pop();
  });
  // as expressões do garçom, uma malha para cada, desenhadas por cima da
  // cabeça (que está no corpo, centro em y = -166, z = 1, raio 11)
  modelos.rostos = {};
  for (const e of ['confiante', 'susto', 'orgulho', 'choque']) {
    modelos.rostos[e] = buildGeometry(() => rosto(0, -166, 1, 11, e, [232, 190, 160]));
  }
  modelos.braco = buildGeometry(() => {
    noStroke();
    fill(245, 245, 240);
    push(); translate(0, 15, 0); cylinder(4.6, 30, 10, 1); pop();
  });
  modelos.mao = buildGeometry(() => {
    noStroke();
    fill(232, 190, 160);
    sphere(5, 10, 8);
  });
}

// Quebrar em pedaços usando as faces da própria malha: cada triângulo vai
// para um pedaço conforme o ângulo em volta do eixo e a altura em que está.
// Cada pedaço vira um p5.Geometry novo, com os vértices renumerados a
// partir de 0 (os índices das faces mudam, por isso o mapa "novo") e
// medidos a partir do centro do pedaço, para ele girar em torno de si.
// Isso é feito uma vez só, no setup; na quebra, só se copiam as posições.
function prepararPedacos(malha, setores, faixas) {
  let hMin = Infinity, hMax = -Infinity;
  for (const v of malha.vertices) {
    if (-v.y < hMin) hMin = -v.y;
    if (-v.y > hMax) hMax = -v.y;
  }
  const grupos = [];
  for (const f of malha.faces) {
    const c = p5.Vector.add(malha.vertices[f[0]], malha.vertices[f[1]]).add(malha.vertices[f[2]]).div(3);
    const s = floor(((atan2(c.z, c.x) + TWO_PI) % TWO_PI) / TWO_PI * setores) % setores;
    const t = constrain(floor((-c.y - hMin) / max(hMax - hMin, 0.001) * faixas), 0, faixas - 1);
    const k = s * faixas + t;
    if (!grupos[k]) grupos[k] = [];
    grupos[k].push(f);
  }
  const lista = [];
  for (const faces of grupos) {
    if (!faces) continue;
    const g = new p5.Geometry();
    const novo = new Map();
    const centro = createVector(0, 0, 0);
    let qtd = 0;
    for (const f of faces) for (const i of f) {
      if (!novo.has(i)) {
        novo.set(i, g.vertices.length);
        g.vertices.push(malha.vertices[i].copy());
        g.vertexNormals.push(malha.vertexNormals[i].copy());
        centro.add(malha.vertices[i]);
        qtd++;
      }
    }
    centro.div(qtd);
    for (const v of g.vertices) v.sub(centro);
    for (const f of faces) g.faces.push(f.map(i => novo.get(i)));
    lista.push({ malha: g, centro, pontas: amostrar(g.vertices, 30) });
  }
  return lista;
}

function mesaRedonda() {
  noStroke();
  // toalha branca caindo até a metade, por cima do tampo
  fill(246, 242, 232);
  push(); translate(0, -77.5, 0); cylinder(48, 3, 32, 1); pop();
  push(); translate(0, -63, 0); cylinder(48.5, 28, 32, 1, false, false); pop();
  fill(60, 44, 34);
  push(); translate(0, -38, 0); cylinder(4.5, 50, 10, 1); pop();
  push(); translate(0, -1.5, 0); cylinder(22, 3, 20, 1); pop();
  // uma vela no meio, num castiçal baixo (a chama é desenhada à parte,
  // porque tremula)
  fill(170, 140, 80);
  push(); translate(0, -79.8, 0); cylinder(3.2, 1.6, 12, 1); pop();
  fill(240, 232, 210);
  push(); translate(0, -85, 0); cylinder(1.4, 10, 8, 1); pop();
  fill(30);
  push(); translate(0, -90.6, 0); cylinder(0.15, 1.2, 4, 1); pop();
}

function cadeira() {
  noStroke();
  fill(96, 62, 40);
  push(); translate(0, -45, 0); box(36, 4, 36); pop();
  push(); translate(0, -70, -16); box(36, 46, 4); pop();
  for (const [x, z] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
    push(); translate(x, -22, z); box(3, 44, 3); pop();
  }
}

// um cliente sentado, olhando para +z (para a mesa)
// As cores de cada um dos três tipos de cliente
const ROUPAS = [[70, 110, 160], [160, 70, 80], [90, 130, 90]];
const PELES = [[232, 190, 160], [190, 140, 105], [120, 80, 60]];
const CABELOS = [[40, 30, 25], [150, 100, 50], [20, 20, 20]];

// Um cliente sentado, olhando para +z, sem a cabeça e sem os braços: eles
// são peças à parte (cabeca() e bracoSentado()), porque se mexem quando
// ele reage.
function pessoa(k) {
  noStroke();
  fill(ROUPAS[k]);
  push(); translate(0, -78, -6); ellipsoid(17, 26, 11, 14, 10); pop();
  // ombros
  for (const x of [-19, 19]) {
    push(); translate(x, -95, -5); sphere(5.5, 10, 8); pop();
  }
  // pernas dobradas, coxas para a frente, e os sapatos
  fill(50, 54, 70);
  for (const x of [-8, 8]) {
    push(); translate(x, -52, 10); rotateX(HALF_PI); cylinder(6, 30, 8, 1); pop();
    push(); translate(x, -26, 24); cylinder(5, 48, 8, 1); pop();
  }
  fill(28, 24, 22);
  for (const x of [-8, 8]) {
    push(); translate(x, -2, 28); box(9, 4, 16); pop();
  }
  // pescoço
  fill(PELES[k]);
  push(); translate(0, -104, -4); cylinder(4.5, 10, 10, 1); pop();
}

// Um braço de quem está sentado, pendurado do ombro (a origem) para +y: a
// manga e a mão. Quem desenha gira o braço no ombro.
function bracoSentado(k) {
  noStroke();
  fill(ROUPAS[k]);
  push(); translate(0, 16, 0); cylinder(4.5, 32, 8, 1); pop();
  fill(PELES[k]);
  push(); translate(0, 35, 0); sphere(4, 8, 6); pop();
}

// A cabeça, com o centro na origem e o rosto para +z: o cabelo muda de um
// tipo de cliente para outro (o segundo tem um coque atrás).
function cabeca(k, expressao) {
  noStroke();
  fill(PELES[k]);
  sphere(11, 14, 10);
  fill(CABELOS[k]);
  push(); translate(0, -5, -4.5); ellipsoid(11.5, 8, 11, 12, 8); pop();
  if (k === 1) {
    push(); translate(0, -4, -12); sphere(5, 10, 8); pop();
  }
  rosto(0, 0, 0, 11, expressao, PELES[k]);
}

// Um rosto sobre uma cabeça esférica de centro (cx, cy, cz) e raio r,
// olhando para +z. Cada traço é posto na superfície da esfera: dado o x e
// o y do traço, a profundidade z sai da equação da esfera,
// z = cz + raiz(r² - x² - y²).
function naCabeca(cx, cy, cz, r, x, y, afunda = 0.3) {
  return createVector(cx + x, cy + y, cz + sqrt(max(0, r * r - x * x - y * y)) - afunda);
}

function rosto(cx, cy, cz, r, expressao, pele) {
  noStroke();
  const ponto = (x, y, afunda) => naCabeca(cx, cy, cz, r, x, y, afunda);
  const arregalado = expressao === 'susto' || expressao === 'choque';
  // nariz
  fill(pele[0] * 0.9, pele[1] * 0.85, pele[2] * 0.85);
  push(); translate(ponto(0, 1, 1.4)); sphere(1.7, 8, 6); pop();
  fill(28, 20, 18);
  for (const lado of [-1, 1]) {
    // olhos: fechados (um risco) no orgulho, maiores no susto
    push();
    translate(ponto(lado * 3.8, -2, 0.4));
    if (expressao === 'orgulho') box(2.8, 0.6, 0.8);
    else sphere(arregalado ? 1.75 : 1.25, 8, 6);
    pop();
    // sobrancelhas: sobem no susto, tortas para dentro no choque
    push();
    translate(ponto(lado * 3.8, arregalado ? -7.4 : -5.8, 0.2));
    rotateZ(lado * (expressao === 'choque' ? -0.35 : expressao === 'confiante' ? 0.12 : 0));
    box(3.4, 0.7, 0.8);
    pop();
  }
  if (arregalado) {
    // boca aberta em "o"
    push(); translate(ponto(0, 6, 0.3)); ellipsoid(1.8, expressao === 'choque' ? 2.6 : 2, 0.8, 8, 6); pop();
  } else {
    // sorriso: pontinhos numa curva que sobe nas pontas
    const curva = expressao === 'orgulho' ? 0.22 : expressao === 'confiante' ? 0.13 : 0.04;
    const largura = expressao === 'orgulho' ? 4 : 3;
    for (let i = -3; i <= 3; i++) {
      const x = i / 3 * largura;
      push(); translate(ponto(x, 5.6 - curva * x * x, 0.2)); sphere(0.55, 6, 4); pop();
    }
  }
}

// o garçom, olhando para +z, com os pés em y = 0; as pernas e o braço
// direito são desenhados à parte, porque se mexem
function corpoGarcom() {
  noStroke();
  fill(245, 245, 240);            // camisa
  push(); translate(0, -122, 0); ellipsoid(19, 30, 12, 16, 12); pop();
  fill(25, 25, 30);               // colete
  push(); translate(0, -116, 1); ellipsoid(19.5, 24, 12.5, 16, 12); pop();
  fill(30, 30, 34);               // quadril
  push(); translate(0, -90, 0); ellipsoid(17, 10, 11, 14, 8); pop();
  // braço esquerdo, caído. Visto de trás, a esquerda do garçom fica em +x
  // no referencial dele (no p5, olhando para +z, o +x fica à esquerda).
  // (ele é desenhado à parte, para balançar: modelos.bracoEsq)
  fill(245, 245, 240);
  push(); translate(22, -138, 0); sphere(5, 10, 8); pop();
  fill(232, 190, 160);            // pescoço e cabeça
  push(); translate(0, -152, 0); cylinder(5, 10, 10, 1); pop();
  push(); translate(0, -166, 1); sphere(11, 16, 12); pop();
  fill(40, 30, 25);               // cabelo
  // o cabelo fica um pouco para trás, para não cobrir a testa
  push(); translate(0, -171, -3.5); ellipsoid(11.6, 8.5, 11.4, 14, 10); pop();
  // A gravata borboleta encostada na gola: a camisa é um elipsoide de
  // centro y = -122 e raios 19, 30, 12; na altura y = -146 a frente dele
  // fica em z = 12 * raiz(1 - (24/30)²), que dá 7,2. A gravata vai logo ali.
  fill(150, 20, 30);
  push(); translate(0, -146, 7.6); box(8, 3, 1.4); pop();
  push(); translate(0, -146, 8.1); sphere(1.3, 6, 4); pop();
}

// -----------------------------------------------------------------------
// Luz
// -----------------------------------------------------------------------

// O salão é iluminado pelas velas. A luz geral é baixa: um ambiente fraco
// e uma luz direcional azulada, como a da rua entrando pelas janelas.
// Cada vela é uma luz pontual quente que tremula.
//
// O p5 aceita no máximo 5 luzes pontuais ao mesmo tempo, e são 8 mesas.
// Então acendem as velas mais perto de onde a câmera está olhando. Para
// uma vela não acender ou apagar de repente quando a câmera anda, cada uma
// tem um peso que cai a zero quando ela chega na distância da sexta mais
// perto: a quinta, quando está quase saindo, já está quase apagada.
//
// O lightFalloff faz a luz enfraquecer com a distância d, dividindo-a por
// 1 + 0,006·d + 0,00004·d²: a 15 cm (a toalha) a vela chega com 91% da
// força, a 60 cm (o rosto de quem está sentado) com 70%, e a 2 m com 38%.
function luzes() {
  ambientLight(36, 30, 28);
  directionalLight(44, 48, 66, 0.3, 1, -0.4);
  lightFalloff(1, 0.006, 0.00004);
  const alvo = cam.alvo || createVector(0, 0, 0);
  const perto = mesas
    .map((m, i) => ({ m, i, d: dist(m.x, m.z, alvo.x, alvo.z) }))
    .sort((a, b) => a.d - b.d);
  const limite = perto[5].d;
  for (const { m, i, d } of perto.slice(0, 5)) {
    const f = chama(i) * constrain((limite - d) / 80, 0, 1);
    pointLight(255 * f, 150 * f, 70 * f, m.x, -96, m.z);
  }
}

// O tremor de cada chama: dois ruídos somados, um lento (a chama que
// cresce e diminui) e um rápido (a cintilação). O ruído anda com o tempo
// do filme, então a chama tremula devagar na câmera lenta e para na pausa.
function chama(i) {
  return 0.8 + 0.14 * noise(tempo * 2.2, i * 10) + 0.08 * noise(tempo * 9, i * 10 + 5);
}

// As chamas: uma gota de luz (emissiva, não depende de luz nenhuma) que
// estica e encolhe com o tremor e balança um pouco para os lados.
function desenharChamas() {
  for (let i = 0; i < mesas.length; i++) {
    const m = mesas[i];
    const f = chama(i);
    push();
    translate(m.x, -92.2, m.z);
    rotateZ(0.12 * (noise(tempo * 3, i * 10 + 2) - 0.5));
    fill(255, 200, 120);
    emissiveMaterial(255, 170 * f, 70 * f);
    ellipsoid(0.95, 2.2 * f, 0.95, 8, 6);
    // o miolo mais claro, quase branco
    fill(255, 250, 230);
    emissiveMaterial(255, 245, 220);
    translate(0, 0.5, 0);
    ellipsoid(0.5, 1.1 * f, 0.5, 6, 4);
    pop();
  }
  emissiveMaterial(0, 0, 0);
}

// -----------------------------------------------------------------------
// Desenho
// -----------------------------------------------------------------------

function desenharSala() {
  // chão e paredes: retângulos com textura que se repete (uv acima de 1)
  textureWrap(REPEAT);
  push();
  texture(texturas.piso);
  translate(0, 0, 0);
  rotateX(HALF_PI);
  plano(SALA_X * 2, SALA_Z * 2, SALA_X * 2 / 80, SALA_Z * 2 / 80);
  pop();
  const paredes = [
    [0, -SALA_Z, 0, SALA_X * 2], [0, SALA_Z, PI, SALA_X * 2],
    [-SALA_X, 0, HALF_PI, SALA_Z * 2], [SALA_X, 0, -HALF_PI, SALA_Z * 2]
  ];
  for (const [x, z, a, larg] of paredes) {
    push();
    translate(x, -PE_DIREITO / 2, z);
    rotateY(a);
    texture(texturas.parede);
    plano(larg, PE_DIREITO, larg / 160, 1);
    pop();
  }
  // a porta da cozinha, de onde o garçom sai
  push();
  translate(0, -110, SALA_Z - 1);
  rotateY(PI);
  texture(texturas.porta);
  emissiveMaterial(40, 30, 20);
  plane(120, 220);
  emissiveMaterial(0, 0, 0);
  pop();

  for (const m of mesas) {
    push();
    translate(m.x, 0, m.z);
    model(modelos.mesa);
    pop();
  }
  desenharChamas();
  for (const c of cadeiras) {
    push();
    translate(c.x, 0, c.z);
    rotateY(c.angulo);
    model(modelos.cadeira);
    pop();
  }
  for (const p of pessoas) {
    push();
    translate(p.x, 0, p.z);
    if (p.emPe) desenharEmPe(p);
    else desenharSentado(p);
    pop();
  }
  for (const r of restos) {
    push();
    translate(r.x, -r.h, r.z);
    rotateY(r.ang);
    scale(1.25, 0.55, 1.25);
    model(modelos.macarrao);
    pop();
  }
  for (const p of pocas) {
    push();
    translate(p.x, -p.h - 0.4, p.z);
    rotateX(HALF_PI);
    fill(p.cor[0], p.cor[1], p.cor[2], 170);
    specularMaterial(200);
    shininess(60);
    ellipse(0, 0, p.r * 2, p.r * 1.6, 16);
    pop();
  }
}

// um plano com coordenadas de textura que vão de 0 a ru e 0 a rv, para a
// textura se repetir em vez de esticar
function plano(w, h, ru, rv) {
  beginShape(TRIANGLES);
  const pts = [[-1, -1, 0, 0], [1, -1, ru, 0], [1, 1, ru, rv], [-1, -1, 0, 0], [1, 1, ru, rv], [-1, 1, 0, rv]];
  normal(0, 0, 1);
  for (const [x, y, u, v] of pts) vertex(x * w / 2, y * h / 2, 0, u, v);
  endShape();
}

// a mesa do pedido tem um anel dourado pulsando no chão em volta
function desenharMarcador(m) {
  const pulso = 0.5 + 0.5 * sin(millis() / 300);
  push();
  translate(m.x, -1, m.z);
  rotateX(HALF_PI);
  fill(255, 200, 80);
  emissiveMaterial(180 * pulso + 60, 130 * pulso + 40, 20);
  torus(110, 2.5, 48, 6);
  emissiveMaterial(0, 0, 0);
  pop();
}

function desenharGarcom() {
  const g = garcom;
  // O passo: a fase vai de 0 a 2π a cada ciclo de dois passos, e o tamanho
  // do movimento cresce com a velocidade (parado, nada balança).
  const fase = g.passo * TWO_PI;
  const tam = min(1, abs(g.vel) / 60);
  // o corpo sobe quando a perna está esticada embaixo dele e desce entre um
  // passo e outro, e gira um pouco para os lados
  const sobe = -1.6 * tam * abs(cos(fase));
  const ginga = 0.035 * tam * sin(fase);

  push();
  translate(g.x, 0, g.z);
  rotateY(g.angulo);

  // pernas: a coxa vai para a frente e para trás, e o joelho dobra quando a
  // perna está voltando para a frente (no ar)
  for (const [x, atraso] of [[-8, 0], [8, PI]]) {
    const f = fase + atraso;
    push();
    translate(x, -86, 0);
    rotateX(0.38 * tam * sin(f));
    model(modelos.coxa);
    translate(0, 44, 0);
    rotateX(-0.8 * tam * max(0, sin(f + 1.4)));
    model(modelos.canela);
    pop();
  }

  // O tronco: sobe e desce com o passo, ginga, e na reverência curva em
  // volta do quadril (y = -90): leva o quadril para a origem, gira, e traz
  // de volta.
  push();
  translate(0, sobe, 0);
  translate(0, -90, 0);
  rotateX(-CURVA_REVERENCIA * g.reverencia);
  rotateZ(ginga);
  translate(0, 90, 0);
  model(modelos.corpoGarcom);
  model(modelos.rostos[g.expressao]);
  // o braço esquerdo balança ao contrário da perna esquerda
  push();
  translate(22, -138, 0);
  // no susto ele também sobe e abre, num reflexo de equilíbrio
  rotateZ(0.08 + 0.7 * g.puxao);
  // na reverência o tronco vai para a frente e o braço continua pendurado,
  // então ele gira para trás quase o mesmo tanto que o tronco girou
  rotateX(-0.3 * tam * sin(fase + PI) + 0.85 * CURVA_REVERENCIA * g.reverencia - 0.9 * g.puxao);
  model(modelos.bracoEsq);
  pop();
  pop();
  pop();

  const { ombro, cotovelo, mao } = bracoDireito(sobe);
  osso(ombro, cotovelo);
  osso(cotovelo, mao);
  push();
  translate(mao.x, mao.y, mao.z);
  model(modelos.mao);
  pop();
}

// O braço direito vai do ombro até a mão embaixo da bandeja. Em vez de
// ângulos fixos, ele é apontado: o cilindro, feito ao longo de +y, é
// girado para ficar na direção que liga os dois pontos (veja osso()).
// 'sobe' é o quanto o corpo subiu no passo.
function bracoDireito(sobe) {
  const g = garcom;
  // O ombro está no tronco, então acompanha a reverência: o ponto é girado
  // em volta do quadril pela mesma conta do desenho, e depois pelo ângulo
  // do garçom. (No referencial do garçom, a direita dele é -x.)
  const noCorpo = (x, y, z) => {
    const p = girarX(createVector(x, y + 90, z), -CURVA_REVERENCIA * g.reverencia);
    return girarY(createVector(p.x, p.y - 90 + sobe, p.z), g.angulo).add(createVector(g.x, 0, g.z));
  };
  const ombro = noCorpo(-21, -138, 0);
  // A mão fica presa embaixo do meio da bandeja, seguindo a inclinação dela
  // (6 cm abaixo, na direção contrária à normal). O cotovelo fica atrás da
  // borda da bandeja, do lado do garçom, e abaixo dela: como a mão e o
  // cotovelo estão os dois abaixo do plano da bandeja, o antebraço inteiro
  // fica embaixo dela; e como o cotovelo está fora da borda, o braço que vem
  // do ombro também não atravessa a bandeja, nem inclinada, nem na reverência.
  const b = bandeja;
  const mao = p5.Vector.sub(b.pos, b.normal.copy().mult(6));
  const polo = p5.Vector.sub(b.pos, b.eFrente.copy().mult(RAIO_BANDEJA + 6 + 22 * g.reverencia + 16 * g.puxao))
    .sub(b.normal.copy().mult(16 + 12 * g.puxao))
    .add(b.eDir.copy().mult(5));
  // Esse ponto diz para que lado o cotovelo dobra, mas não onde ele fica:
  // o braço e o antebraço têm tamanho fixo (BRACO cm cada), senão eles
  // esticariam e encolheriam conforme a bandeja anda. Com os dois tamanhos
  // fixos, o cotovelo só pode estar num círculo em volta da reta ombro-mão:
  // o centro fica no meio da reta (os dois ossos são iguais) e o raio sai do
  // teorema de Pitágoras, raiz(BRACO² - (d/2)²).
  const reta = p5.Vector.sub(mao, ombro);
  const d = min(reta.mag(), 2 * BRACO - 0.01);
  const eixo = reta.copy().normalize();
  const centro = p5.Vector.add(ombro, eixo.copy().mult(d / 2));
  const raio = sqrt(BRACO * BRACO - d * d / 4);
  // dois eixos do plano do círculo: u aponta para o lado do ponto de
  // referência, e w é perpendicular a ele (o produto vetorial)
  const u = p5.Vector.sub(polo, ombro);
  u.sub(eixo.copy().mult(u.dot(eixo))).normalize();
  const w = eixo.copy().cross(u);
  const noCirculo = (fi) => p5.Vector.add(centro, p5.Vector.add(u.copy().mult(cos(fi)), w.copy().mult(sin(fi))).mult(raio));
  // Escolhe o ponto do círculo mais perto de u (fi = 0) em que o braço não
  // encosta na bandeja: procura de 0,1 em 0,1 rad para os dois lados e,
  // achando, refina a fronteira dividindo o intervalo ao meio. Como a
  // fronteira anda aos poucos com a bandeja, o cotovelo também.
  const livre = (fi) => folgaDoBraco(ombro, noCirculo(fi), mao) >= 0.15;
  let fi = 0;
  if (!livre(0)) {
    let melhor = 0, maior = -1e9;
    for (let k = 1; k <= 16 && fi === 0; k++) {
      for (const sinal of [1, -1]) {
        if (livre(sinal * k * 0.1)) {
          let dentro = sinal * k * 0.1, fora = sinal * (k - 1) * 0.1;
          for (let i = 0; i < 6; i++) {
            const meio = (dentro + fora) / 2;
            if (livre(meio)) dentro = meio; else fora = meio;
          }
          fi = dentro;
          break;
        }
        const f = folgaDoBraco(ombro, noCirculo(sinal * k * 0.1), mao);
        if (f > maior) { maior = f; melhor = sinal * k * 0.1; }
      }
    }
    if (fi === 0) fi = melhor;
  }
  const cotovelo = noCirculo(fi);
  return { ombro, cotovelo, mao };
}

// O quanto falta para o braço (dois cilindros de raio 4,6: ombro-cotovelo
// e cotovelo-mão) encostar na bandeja, um disco de raio RAIO_BANDEJA e
// 1,2 cm de espessura. Para alguns pontos de cada osso: h é a altura em
// relação à face de cima, ao longo da normal, e 'radial' a distância ao
// eixo da bandeja; só os pontos que estão sobre o disco contam.
function folgaDoBraco(ombro, cotovelo, mao) {
  const b = bandeja;
  let pior = 1e9;
  for (const [p, q] of [[ombro, cotovelo], [cotovelo, mao]]) {
    for (let i = 0; i <= 10; i++) {
      const rel = p5.Vector.lerp(p, q, i / 10).sub(b.pos);
      const h = rel.dot(b.normal);
      const radial = sqrt(max(0, rel.magSq() - h * h));
      if (radial < RAIO_BANDEJA + 4.6) pior = min(pior, h > 0 ? h - 4.6 : -h - 1.2 - 4.6);
    }
  }
  return pior;
}

function osso(a, b) {
  const d = p5.Vector.sub(b, a);
  const comp = d.mag();
  push();
  translate(a.x, a.y, a.z);
  // gira +y até a direção d: primeiro em volta de y, depois inclina
  rotateY(atan2(d.x, d.z));
  rotateX(Math.acos(constrain(d.y / comp, -1, 1)));
  scale(1, comp / 30, 1);
  model(modelos.braco);
  pop();
}

function desenharBandeja() {
  const b = bandeja;
  push();
  translate(b.pos.x, b.pos.y, b.pos.z);
  rotateY(garcom.angulo);
  rotateZ(b.rotZ);
  rotateX(b.rotX);
  texture(texturas.cortica);
  model(modelos.bandeja);
  // primeiro o que não é transparente, depois os vidros, para a mistura
  // de cores do vidro enxergar o que está atrás
  for (const it of itens) if (it.tipo === 'prato') desenharItem(it);
  for (const it of itens) if (it.tipo !== 'prato') desenharItem(it);
  pop();
}

// um item no referencial da bandeja: u para a direita é -x
function desenharItem(it) {
  push();
  translate(-it.u, -1.2, it.v);
  if (it.tombado) {
    // tomba em volta da borda da base, para o lado da força
    const d = it.dirTombo;
    const a = it.tombo * HALF_PI;
    translate(-d.x * it.T.base, 0, d.y * it.T.base);
    rotateY(atan2(-d.x, d.y));
    rotateX(-a);
    translate(0, 0, -it.T.base);
  }
  desenharObjeto(it.tipo, it);
  pop();
}

function desenharObjeto(tipo, it) {
  if (tipo === 'prato') {
    fill(250, 250, 246);
    specularMaterial(120);
    shininess(40);
    model(modelos.prato);
    model(modelos.macarrao);
    return;
  }
  const L = TIPOS[tipo].liquido;
  if (it && it.cheio > 0.01 && !it.tombado) {
    const nivel = nivelDe(it);
    const fundo = L.fundo || 1;
    const raio = tipo === 'taca' ? raioDoBojo(nivel) : L.raioTopo * 0.94;
    fill(L.cor);
    if (tipo === 'taca') {
      // abaixo de 10,5 cm sobra só um fundinho, que nem aparece
      if (nivel >= 10.5) model(modelos.vinho[constrain(round((nivel - 10.5) / 0.25), 0, 34)]);
    } else {
      push();
      translate(0, -fundo, 0);
      scale(raio * 0.92, nivel - fundo, raio * 0.92);
      model(modelos.liquido);
      pop();
    }
    // a superfície, inclinada pela onda
    push();
    translate(0, -nivel, 0);
    // Math.atan, e não o atan do p5: em algumas versões do p5 2 o atan
    // está reservado para os shaders escritos em JavaScript (p5.strands)
    rotateZ(Math.atan(it.onda.x));
    rotateX(-Math.atan(it.onda.y));
    scale(raio);
    model(modelos.superficie);
    pop();
  }
  fill(215, 236, 245, 95);
  specularMaterial(255);
  shininess(90);
  model(modelos[tipo]);
}

function desenharQuedas() {
  for (const c of caindo) {
    push();
    translate(c.p.x, c.p.y, c.p.z);
    // as mesmas rotações da bandeja, e depois a virada pela borda
    rotateY(c.angulo);
    rotateZ(c.rotZ);
    rotateX(c.rotX);
    rotateY(c.anguloSaida);
    rotateX(-c.virada);
    rotateY(-c.anguloSaida);
    if (c.it.tombado) {
      // o mesmo tombo do desenho na bandeja, em volta da borda da base
      const d = c.it.dirTombo, base = c.it.T.base;
      translate(-d.x * base, 0, d.y * base);
      rotateY(atan2(-d.x, d.y));
      rotateX(-c.it.tombo * HALF_PI);
      translate(0, 0, -base);
    }
    desenharObjeto(c.it.tipo, null);
    pop();
  }
  for (const s of cacos) {
    push();
    translate(s.p.x, s.p.y, s.p.z);
    rotateX(s.ang.x);
    rotateY(s.ang.y);
    rotateZ(s.ang.z);
    if (s.tipo === 'prato') {
      fill(250, 250, 246);
    } else {
      fill(215, 236, 245, 140);
    }
    specularMaterial(255);
    shininess(80);
    model(s.malha);
    pop();
  }
  if (gotas.length > 0) {
    push();
    strokeWeight(4);
    beginShape(POINTS);
    for (const g of gotas) {
      stroke(g.cor[0], g.cor[1], g.cor[2]);
      vertex(g.p.x, g.p.y, g.p.z);
    }
    endShape();
    pop();
  }
}

// -----------------------------------------------------------------------
// Interface
// -----------------------------------------------------------------------

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// -----------------------------------------------------------------------
// O filtro de cinema
//
// A porta mais barata da aula: um fragment shader que recebe a imagem
// pronta (tex0) e devolve a cor final de cada pixel. Ele faz o "jeito de
// filme" do curta:
//
// 1. Faixas pretas em cima e embaixo, deixando a imagem larga como no cinema.
// 2. Na câmera lenta (uLento), a cor perde saturação e esfria, e as bordas
//    escurecem mais: o momento fica suspenso.
// 3. Um halo em volta do que é muito claro, como as chamas das velas. Um
//    pixel não enxerga os vizinhos, então ele lê a imagem em 24 pontos em
//    volta de si (dois anéis de 12) e soma o que encontrar acima de um
//    limite de brilho.
// 4. Vinheta, um tom quente de restaurante e um grão leve de película.
// 5. A entrada saindo do preto (uEscuro).
//
// GLSL ES 1.00, vTexCoord de 0 a 1, saída em gl_FragColor.
// -----------------------------------------------------------------------

const FILTRO_CINEMA = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D tex0;
uniform vec2 uTamanho;
uniform float uLento;
uniform float uEscuro;
uniform float uT;

const float FAIXA = 0.1;                 // altura de cada faixa preta
const float VINHETA = 0.45;
const vec3 QUENTE = vec3(1.06, 1.0, 0.9);
const vec3 FRIO = vec3(0.85, 0.95, 1.12);
const float GRAO = 0.035;

// a parte de uma cor que passa do limite de brilho (o resto vira zero)
vec3 claro(vec2 uv) {
  vec3 c = texture2D(tex0, uv).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return c * smoothstep(0.8, 1.0, l);
}

float aleatorio(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = vTexCoord;
  vec3 cor = texture2D(tex0, uv).rgb;

  // halo: os anéis têm raio de 1,2% e 3% da altura da tela, com o x
  // corrigido pela proporção para serem redondos
  vec3 halo = vec3(0.0);
  vec2 aspecto = vec2(uTamanho.y / uTamanho.x, 1.0);
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 0.5236;
    vec2 d = vec2(cos(a), sin(a)) * aspecto;
    halo += claro(uv + d * 0.012) * 0.6 + claro(uv + d * 0.03) * 0.3;
  }
  cor += halo / 12.0 * 1.6 * vec3(1.0, 0.72, 0.42);

  // tom: quente normalmente, frio e menos saturado na câmera lenta
  float cinza = dot(cor, vec3(0.299, 0.587, 0.114));
  cor = mix(cor * QUENTE, mix(cor, vec3(cinza), 0.55) * FRIO, uLento);

  // vinheta, com a proporção corrigida para ser redonda
  vec2 p = uv - 0.5;
  p.x *= uTamanho.x / uTamanho.y;
  float borda = smoothstep(0.3, 0.95, length(p));
  cor *= 1.0 - borda * (VINHETA + 0.3 * uLento);

  // grão de película, que muda a cada quadro
  float r = aleatorio(uv * uTamanho + fract(uT * 3.0) * 100.0) - 0.5;
  cor += r * GRAO;

  // saindo do preto
  cor *= 1.0 - uEscuro;

  // as faixas: step dá 1 dentro da faixa e 0 fora
  float faixa = step(uv.y, FAIXA) + step(1.0 - FAIXA, uv.y);
  cor *= 1.0 - faixa;

  gl_FragColor = vec4(cor, 1.0);
}`;

// -----------------------------------------------------------------------
// Texturas desenhadas no próprio código
// -----------------------------------------------------------------------

function criarTexturaPiso() {
  // ladrilho preto e branco, dois por dois, que se repete pelo salão
  const g = createGraphics(128, 128, P2D);
  g.noStroke();
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      g.fill((i + j) % 2 ? color(30, 28, 28) : color(232, 226, 214));
      g.rect(i * 64, j * 64, 64, 64);
    }
  }
  return g;
}

function criarTexturaParede() {
  const g = createGraphics(256, 256, P2D);
  g.noStroke();
  // papel de parede vinho em cima, lambri de madeira embaixo
  g.background(110, 36, 40);
  g.fill(126, 46, 48);
  for (let x = 0; x < 256; x += 32) g.rect(x, 0, 12, 160);
  g.fill(92, 60, 38);
  g.rect(0, 160, 256, 96);
  g.fill(70, 44, 28);
  for (let x = 0; x < 256; x += 64) g.rect(x + 6, 172, 52, 74);
  g.fill(200, 160, 90);
  g.rect(0, 156, 256, 5);
  return g;
}

function criarTexturaCortica() {
  const g = createGraphics(128, 128, P2D);
  g.background(170, 124, 80);
  g.noStroke();
  randomSeed(9);
  for (let i = 0; i < 900; i++) {
    g.fill(random([[140, 98, 60], [196, 150, 104], [120, 84, 52]]));
    g.circle(random(128), random(128), random(1, 3));
  }
  return g;
}

function criarTexturaPorta() {
  const g = createGraphics(120, 220, P2D);
  g.background(80, 52, 34);
  g.noStroke();
  g.fill(60, 38, 24);
  g.rect(8, 8, 50, 204);
  g.rect(62, 8, 50, 204);
  // janelinhas redondas com a luz da cozinha
  g.fill(255, 230, 170);
  g.circle(33, 60, 26);
  g.circle(87, 60, 26);
  return g;
}

// -----------------------------------------------------------------------
// A gravação do salão (veja criarSalao()): 16 s de "crowded restaurant 2",
// de brentanamo, Freesound, Creative Commons 0 (domínio público), em MP3
// mono de 24 kbit/s, escrito em base64. As quebras de linha são ignoradas.
// -----------------------------------------------------------------------

const GRAVACAO_SALAO = `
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
`;