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
let relogio = 0;          // o tempo que o relógio da parede vê (anda devagar na câmera lenta)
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
  texturas.quadros = [0, 1, 2, 3].map(pintarQuadro);
  texturas.quadrosNoEscuro = texturas.quadros.map(g => comLuz(g, LUZ_ARANDELA));
  texturas.lousa = criarTexturaLousa();
  texturas.lousaNoEscuro = comLuz(texturas.lousa, LUZ_ARANDELA);
  texturas.brilho = criarTexturaBrilho(0.55);
  texturas.brilhoFraco = criarTexturaBrilho(0.12);
  texturas.cabelos = CABELOS.map((cor, k) => texturaDeCabelo(cor, ESTILOS[k] === 'cacheado'));

  montarModelos();
  modelos.emPe = CLIENTES.map((c, k) => buildGeometry(() => pessoaEmPe(k)));
  // A perna de quem está em pé tem duas peças, coxa e canela (44 cm cada,
  // apontando para +y a partir da origem), e o sapato, para o joelho dobrar
  // quando ele se levanta e quando anda.
  // (nomes próprios, para não trocar com as pernas do garçom)
  modelos.coxaEmPe = buildGeometry(() => { noStroke(); fill(50, 54, 70); model(membro(44, 7, 5.6, 0.4)); });
  modelos.canelaEmPe = buildGeometry(() => { noStroke(); fill(50, 54, 70); model(membro(42, 5.6, 4.2, 0.5)); });
  modelos.sapato = buildGeometry(() => sapatoRedondo([28, 24, 22]));
  filtro = createFilterShader(FILTRO_CINEMA);

  criarTextos();
  comecarFilme();
}

function comecarFilme() {
  // o mesmo sorteio toda vez, para os cacos voarem igual em cada sessão
  randomSeed(7);
  noiseSeed(7);
  tempo = 0;
  relogio = 0;
  quandoQuebrou = null;
  epilogo = null;
  escala = 1;
  acumulado = 0;
  caindo = [];
  cacos = [];
  sujeira = [];
  velaCaindo = null;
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
    tremor: 0,            // a mão tremendo depois do susto, de 0 a 1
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
      c.x0 = c.x;   // a posição original, para o epílogo pôr de volta
      c.z0 = c.z;
      c.angulo = atan2(m.x - c.x, m.z - c.z);
      cadeiras.push(c);
      if (OCUPADAS.some(([mi, ci]) => mi === i && ci === k)) {
        const p = {
          x: c.x, z: c.z, angulo: c.angulo, modelo: pessoas.length, emPe: false, fase: i * 1.7 + k,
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
  filtro.setUniform('uHalo', epilogo ? 0 : 1);
  filtro.setUniform('uT', millis() / 1000);
  filter(filtro);
}

function passoDoFilme(dt) {
  tempo += dt;
  relogio += dt * escala;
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
      // A mão treme de nervoso: o tremor sobe logo depois da freada, segura
      // enquanto o cliente passa e vai sumindo quando ele se recupera.
      garcom.tremor = t < 0.3 ? 0 : t < 0.6 ? suaveCurva((t - 0.3) / 0.3) : t < 1.2 ? 1 : 1 - suaveCurva((t - 1.2) / 1.0);
      compensar();
    }
  },
  {
    nome: 'alívio', camera: 'frente',
    agir(t) {
      garcom.puxao = 0;
      garcom.tremor = 0;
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
    nome: 'reverência', camera: 'mesa', dura: 3.6,
    entrar() { esconder(legenda); },
    agir(t) {
      // orgulhoso, de olhos fechados, até perceber o que está acontecendo
      garcom.expressao = t < 2.0 ? 'orgulho' : 'susto';
      // o corpo curva devagar e a bandeja vai junto (em tempo normal: a
      // câmera lenta aqui deixava os sons das quebras graves e embolados);
      // começa e termina devagar: um início seco daria um tranco para trás
      // na bandeja e tombaria as taças na direção do garçom
      garcom.reverencia = suaveCurva(constrain((t - 0.3) / 1.4, 0, 1));
      inclinacaoAlvo = { x: 0, z: 0.62 * garcom.reverencia };
      escala = 1;
    }
  },
  {
    // a conta entra em 1,2 s e fica 6 s na tela
    // a conta fica uns 6 s na tela, e a cena escurece no fim (escurecer())
    nome: 'silêncio', camera: 'alto', dura: 8,
    entrar() { escala = 1; garcom.expressao = 'choque'; },
    agir(t) {
      if (t > 1.2 && !this.conta) {
        this.conta = true;
        mostrarConta();
      }
      if (t > 7.2 && conta) conta.style('opacity', '0');
    }
  },
  {
    nome: 'epílogo', camera: 'epilogo',
    entrar() {
      tirarConta();
      comecarEpilogo();
    },
    agir(t, dt) { atualizarEpilogo(t, dt); },
    // termina uns 5 s depois de a mesa cair
    acabou() { return epilogo.caiu !== null && tempo - epilogo.caiu > 5; }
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
  cena.agir(d.t, dt);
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
    x: constrain(COMPENSA * a.dot(d) / GRAVIDADE, -INCLINA_MAX, INCLINA_MAX),
    z: constrain(COMPENSA * a.dot(f) / GRAVIDADE, -INCLINA_MAX, INCLINA_MAX)
  };
}

// -----------------------------------------------------------------------
// O garçom segue o caminho
// -----------------------------------------------------------------------

function conduzirGarcom(dt) {
  const g = garcom;
  if (g.modo === 'epilogo') return;   // no epílogo quem o move é atualizarEpilogo()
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
    // Parado no fim, ele se vira para a mesa do pedido, com a bandeja cheia
    // na mão. A cabeça vira primeiro (ele olha para a mesa), e o corpo vai
    // atrás, num giro de 1,3 s que começa e termina devagar, com as pernas
    // dando passinhos no lugar (veja garcom.pisa em desenharGarcom()).
    if (!g.virada) {
      const m = mesas[MESA_DO_PEDIDO];
      g.virada = { t: 0, de: g.angulo, quanto: diferencaAngulo(g.angulo, atan2(m.x - g.x, m.z - g.z)) };
    }
    const v = g.virada;
    v.t += dt;
    const corpo = v.de + v.quanto * suaveCurva((v.t - 0.25) / 1.3);
    const cabeca = v.de + v.quanto * suaveCurva(v.t / 0.8);
    g.giro = (corpo - g.angulo) / dt;
    g.olhar = cabeca - corpo;
    g.pisa = 30 * abs(g.giro);
    g.passo += abs(g.giro) * dt * 0.2;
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
  // onde estava sentado.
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
// A pose dos braços de quem está sentado com as mãos na mesa (os ângulos de
// bracoDeCliente()). O ombro está a 93 cm do chão: com 1,27 rad o cotovelo
// fica a 85 cm, logo acima do tampo (79 cm). O antebraço, virado 0,5 rad
// para dentro, desce 0,11 rad abaixo da horizontal, o bastante para o
// punho (3,6 cm de raio) e a mão encostarem na toalha.
const BRACO_SENTADO = { ombro: 1.27, cotovelo: Math.PI / 2 - 1.27 - 0.11, dentro: 0.5 };

function desenharSentado(p) {
  const torcao = 0.3 * p.olhar;
  rotateY(p.angulo + 0.06 * sin(tempo * 0.6 + p.fase) + torcao);
  translate(0, -60, -6);
  rotateX(-0.3 * p.recuo);
  translate(0, 60, 6);
  push();
  scale(1, 1 + 0.008 * sin(tempo * 1.7 + p.fase), 1);
  model(modelos.pessoas[p.modelo]);
  pop();
  // Os braços têm duas peças (veja BRACO_SENTADO). Apoiados na mesa, o
  // braço vai para a frente até o cotovelo ficar um pouco acima do tampo, e
  // o antebraço desce um pouco até a mão, virado para dentro: o punho e a
  // mão encostam na toalha, com as mãos juntas na frente. No susto o braço
  // sobe para a frente e o antebraço fica de pé, as mãos erguidas, abrindo
  // um pouco.
  for (const lado of [-1, 1]) {
    push();
    translate(lado * 18.5, -93, -4.5);
    rotateZ(-lado * 0.3 * p.recuo);
    const b = BRACO_SENTADO;
    bracoDeCliente(p.modelo, lerp(b.ombro, 2.0, p.recuo), lerp(b.cotovelo, 0.9, p.recuo), lado * lerp(b.dentro, 0.15, p.recuo));
    pop();
  }
  const conversa = quandoQuebrou === null ? 0.06 * sin(tempo * 3.1 + p.fase) * max(0, sin(tempo * 0.7 + p.fase)) : 0;
  push();
  translate(0, -117, -4);
  rotateY(p.olhar - torcao);
  rotateX(conversa - 0.15 * p.recuo);
  model(modelos.cabecas[p.modelo][p.cara]);
  desenharCabelo(p.modelo);
  pop();
}

// Um cliente em pé, ou se levantando. Tudo sai do quadril: as pernas
// descem dele até os pés, e o tronco sobe dele. Sentado, o quadril fica a
// 52 cm do chão, 4 cm para trás, com os pés 26 cm à frente (a pose de
// pessoa()); em pé, a 88 cm, com os pés embaixo. Levantar é ir de uma pose
// para a outra (k de 0 a 1): o quadril sobe, os pés recuam, e no meio do
// caminho o tronco se inclina um pouco para a frente, como quem toma
// impulso.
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
  rotateX(-0.2 * sin(PI * k));
  model(modelos.emPe[p.modelo]);
  // Os braços. Em pé (e andando), caídos ao lado do corpo, balançando ao
  // contrário das pernas. Levantando, ele apoia as mãos na mesa e faz força
  // nela para subir: as mãos vão de onde estavam (sentado, juntas na frente)
  // para a beira do tampo, ficam paradas lá enquanto o corpo sobe, e no fim
  // saem da mesa e descem para o lado do corpo (veja maoAoLevantar()).
  if (p.subida >= 1) {
    for (const lado of [-1, 1]) {
      push();
      translate(lado * 18.5, -41, -0.5);
      rotateZ(-lado * 0.08);
      bracoDeCliente(p.modelo, 0.08 - lado * 0.35 * p.ritmo * sin(fase), 0.2);
      pop();
    }
  } else {
    // do referencial da pessoa (o chão embaixo dela, +z para a mesa) para o
    // do tronco, onde estamos desenhando
    const inclina = 0.2 * sin(PI * k);
    const noTronco = v => girarX(p5.Vector.sub(v, quadril), inclina);
    for (const lado of [-1, 1]) {
      const ombro = createVector(lado * 18.5, -41, -0.5);
      const { mao, polo } = maoAoLevantar(lado, p.subida);
      const m = noTronco(mao), pl = noTronco(polo);
      const cotovelo = cotoveloEntre(ombro, m, pl, 27, 24);
      ossoDeCliente(ombro, cotovelo, modelos.bracos[p.modelo], 27);
      ossoDeCliente(cotovelo, m, modelos.antebracos[p.modelo], 24);
    }
  }
  push();
  translate(0, -65, 0);
  rotateY(p.olhar);
  model(modelos.cabecas[p.modelo][p.cara]);
  desenharCabelo(p.modelo);
  pop();
}

// O braço de um cliente pelas rotações de bracoDeCliente(), em conta: o
// cotovelo e a ponta da mão, no referencial do tronco ('inclina' é a
// abertura do braço para o lado, de rotateZ).
function bracoPorAngulos(lado, ombro, cotovelo, dentro, inclina) {
  const o = createVector(lado * 18.5, -41, -0.5);
  const c = p5.Vector.add(o, girarZ(girarX(createVector(0, 27, 0), ombro), -lado * inclina));
  const m = p5.Vector.add(c, girarZ(girarX(girarX(girarZ(createVector(0, 24, 0), dentro), cotovelo), ombro), -lado * inclina));
  return { cotovelo: c, mao: m };
}

// Onde fica a mão de um cliente que está se levantando (s, de 0 a 1), no
// referencial dele: o chão embaixo dele, com +z na direção da mesa. Junto
// vai o 'polo', o ponto para onde o cotovelo aponta.
//   de 0 a 0,2: a mão sai da pose de sentado e vai para a beira do tampo,
//     15 cm para o lado e 33 cm à frente (3 cm para dentro da toalha), com
//     a palma encostada nela (o tampo está a 79 cm do chão);
//   de 0,2 a 0,62: fica apoiada lá, e o corpo sobe;
//   de 0,62 a 1: sai da mesa, um pouco para cima, e desce até o lado do
//     corpo, na pose de em pé.
// O cotovelo aponta para fora e para trás enquanto ele faz força; nas duas
// pontas, o polo é o próprio cotovelo da pose de sentado e da de em pé,
// para a passagem de uma pose para a outra não pular.
function maoAoLevantar(lado, s) {
  const b = BRACO_SENTADO;
  const sentado = bracoPorAngulos(lado, b.ombro, b.cotovelo, lado * b.dentro, 0);
  const emPe = bracoPorAngulos(lado, 0.08, 0.2, 0, 0.08);
  const quadrilSentado = createVector(0, -52, -4), quadrilEmPe = createVector(0, -88, 0);
  const maoSentado = p5.Vector.add(quadrilSentado, sentado.mao);
  const maoEmPe = p5.Vector.add(quadrilEmPe, emPe.mao);
  const apoio = createVector(lado * 15, -82, 33);
  const fora = createVector(lado * 45, -100, -10);
  const vai = suaveCurva(s / 0.2), volta = suaveCurva((s - 0.62) / 0.38);
  let mao, polo;
  if (volta <= 0) {
    mao = p5.Vector.lerp(maoSentado, apoio, vai);
    mao.y -= 3 * sin(PI * vai);
    polo = p5.Vector.lerp(p5.Vector.add(quadrilSentado, sentado.cotovelo), fora, vai);
  } else {
    mao = p5.Vector.lerp(apoio, maoEmPe, volta);
    mao.y -= 5 * sin(PI * volta);
    polo = p5.Vector.lerp(fora, p5.Vector.add(quadrilEmPe, emPe.cotovelo), volta);
  }
  return { mao, polo };
}

// uma peça do braço de cliente de 'a' até 'b' (o modelo tem 'comprimento'
// cm ao longo de +y), como osso() faz para o garçom
function ossoDeCliente(a, b, modelo, comprimento) {
  const d = p5.Vector.sub(b, a);
  push();
  translate(a.x, a.y, a.z);
  rotateY(atan2(d.x, d.z));
  rotateX(Math.acos(constrain(d.y / d.mag(), -1, 1)));
  scale(1, d.mag() / comprimento, 1);
  model(modelo);
  pop();
}

// Um braço de cliente, a partir do ombro (a origem): o braço gira 'ombro'
// radianos para a frente, e o antebraço mais 'cotovelo' radianos.
// 'paraDentro' gira o antebraço em volta do eixo do cotovelo que aponta
// para fora do braço: com o antebraço deitado, isso o leva para o meio do
// corpo, e as mãos se encontram na frente.
function bracoDeCliente(k, ombro, cotovelo, paraDentro = 0) {
  rotateX(ombro);
  model(modelos.bracos[k]);
  translate(0, 27, 0);
  rotateX(cotovelo);
  rotateZ(paraDentro);
  model(modelos.antebracos[k]);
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
  model(modelos.coxaEmPe);
  translate(0, L, 0);
  rotateX(canela - coxa);
  model(modelos.canelaEmPe);
  translate(0, L - 2, 0);
  rotateX(-canela);      // o sapato fica reto no chão
  model(modelos.sapato);
  pop();
}

// O tronco de um cliente em pé, com o quadril na origem e o rosto para +z,
// sem as pernas (perna()), os braços (modelos.bracos) e a cabeça
// (modelos.cabecas), que se mexem.
function pessoaEmPe(k) {
  troncoDeCliente(k);
}
// -----------------------------------------------------------------------
// O epílogo
//
// Mais tarde, o restaurante já fechou: o salão vazio, as luzes acesas e as
// velas apagadas, sem música e sem conversa. O garçom varre um montinho de
// cacos, se vira para ir embora, esbarra na mesa 7 e ela tomba. Ele olha e
// suspira.
//
// A mesa tomba de verdade, com física: ela gira em volta da beira da base
// (a 22 cm do pé), puxada pela gravidade no centro de massa dela. O centro
// de massa está 22 cm para dentro dessa beira e a uns 40 cm do chão, então
// a mesa só cai se for inclinada além de atan(22/40), uns 29 graus, o
// ponto de equilíbrio. Antes disso a gravidade a traz de volta; depois,
// ela acelera para o chão. O esbarrão dá a velocidade de giro inicial, que
// é só um pouco maior que a necessária: a mesa hesita no equilíbrio antes
// de cair. A aceleração angular é (g / L)·sen(ângulo - equilíbrio), a
// mesma de um pêndulo invertido, com L = 60 cm fazendo o papel do
// comprimento (já contando como a massa se espalha pela mesa). Ela para
// quando a borda do tampo, 26 cm além da beira da base e a 79 cm de altura,
// bate no chão: em atan(79/26), uns 72 graus. Só que a toalha cai até 49 cm
// do chão, e a barra dela, 26,5 cm além da beira da base, encosta antes,
// em atan(49/26,5), uns 62 graus: a mesa fica apoiada na barra da toalha.
// -----------------------------------------------------------------------

const EQUILIBRIO_MESA = Math.atan2(22, 40);
const MESA_DEITADA = Math.atan2(49, 48.5 - 22);
let epilogo = null;   // o estado do epílogo, enquanto ele acontece

// Prepara o salão para o epílogo.
function comecarEpilogo() {
  const m = mesas[MESA_DO_PEDIDO];
  // o garçom começa de costas para a mesa 7, a 85 cm dela, olhando para +x
  garcom = Object.assign(garcom, {
    x: m.x + 85, z: m.z, angulo: HALF_PI, vel: 0, giro: 0,
    modo: 'epilogo', reverencia: 0, puxao: 0, tremor: 0, expressao: 'cansado', olhar: 0
  });
  epilogo = {
    inicioX: m.x + 85,
    vassoura: null,       // a cabeça da vassoura (veja vassouraNoTempo())
    forca: 0,             // o quanto ele está varrendo, de 0 a 1
    meiaVolta: 0,         // de 0 (de costas para a mesa) a 1 (de frente)
    suspiro: 0,           // o peito: sobe (positivo) e afunda (negativo)
    relogio,              // a hora em que o epílogo começou (no relógio)
    esbarrou: null,       // o tempo do filme do esbarrão
    caiu: null,           // o tempo do filme em que a mesa bateu no chão
    mesa: { i: MESA_DO_PEDIDO, ang: 0, vel: 0, dir: createVector(-1, 0) },
    ultimaVarrida: -1
  };
  // ninguém mais no salão, e nada de bandeja
  pessoas = [];
  itens = [];
  caindo = [];
  gotas = [];
  pocas = [];
  restos = [];
  // as cadeiras de volta no lugar, menos três da mesa 7, que já foram
  // guardadas: as duas do outro lado (as do casal), porque é para lá que a
  // mesa vai cair e o tampo deitado ocupa o lugar delas, e a do lado da
  // câmera, que taparia a vassoura
  for (const c of cadeiras) {
    c.x = c.x0;
    c.z = c.z0;
  }
  cadeiras = cadeiras.filter(c => !(dist(c.x, c.z, m.x, m.z) < 80 && (c.x < m.x || c.z > m.z)));
  // Os cacos da quebra já foram recolhidos na hora (ninguém ia esperar o
  // restaurante fechar para isso). O que ele varre é a sujeira normal do
  // fim da noite: migalhas de pão, pedaços de guardanapo amassado e uma
  // rolha, espalhados no chão entre ele e o lugar do montinho, no leque que
  // as varridas cobrem (veja VARRIDAS).
  cacos = [];
  sujeira = [];
  for (let k = 0; k < 44; k++) {
    const tipo = k === 0 ? 'rolha' : k < 7 ? 'papel' : 'migalha';
    const modelo = random(modelos.sujeira[tipo]);
    const a = random(-0.85, 0.85), r = random(9, 40);
    sujeira.push({ modelo, p: noChaoDoGarcom(MONTE[0] - r * Math.sin(a), MONTE[1] - r * Math.cos(a)), giro: random(TWO_PI) });
  }
  // a vela da mesa 7: presa no tampo até a mesa inclinar demais, e aí cai
  // sozinha (veja atualizarVela())
  velaCaindo = { presa: true, p: null, vel: null, inclina: 0, gira: 0, noChao: false };
}

// Varrer. O montinho fica em MONTE, no chão, no referencial dele (x para a
// esquerda dele, z para a frente). São cinco varridas, cada uma começando
// de um lado do leque entre ele e o montinho (o ângulo em VARRIDAS, a
// ALCANCE cm do monte) e terminando no monte, alternando os lados. Cada
// uma dura VARRIDA s: o começo arrastando a vassoura no chão até o monte, e
// o resto levando-a de volta, um pouco erguida, até o começo da próxima.
const MONTE = [-4, 70];
const VARRIDAS = [-0.7, 0.7, -0.35, 0.35, 0];
const ALCANCE = 44;
const VARRIDA = 1.15, ARRASTA = 0.55;
const COMECO_DA_VARRIDA = 0.9;

// onde está a cabeça da vassoura no tempo t da cena: o ponto no chão (no
// referencial dele), a direção em que ela anda na varrida (u), o quanto
// está erguida, se está arrastando e em qual varrida
function vassouraNoTempo(t) {
  const n = VARRIDAS.length;
  const s = Math.max(0, t - COMECO_DA_VARRIDA);
  const i = Math.min(Math.floor(s / VARRIDA), n - 1);
  const q = s - i * VARRIDA;
  const direcao = a => ({ x: Math.sin(a), z: Math.cos(a) });
  const comeco = a => { const u = direcao(a); return { x: MONTE[0] - ALCANCE * u.x, z: MONTE[1] - ALCANCE * u.z }; };
  // a varrida para 5 cm antes do meio do monte (as cerdas têm 2,5 cm de
  // meia espessura, e os cacos ficam encostados na frente delas)
  const fim = a => { const u = direcao(a); return { x: MONTE[0] - 5 * u.x, z: MONTE[1] - 5 * u.z }; };
  const u = direcao(VARRIDAS[i]);
  if (q < ARRASTA || i === n - 1) {
    const p = suaveCurva(Math.min(1, q / ARRASTA));
    const c = comeco(VARRIDAS[i]), f = fim(VARRIDAS[i]);
    return { x: lerp(c.x, f.x, p), z: lerp(c.z, f.z, p), ergue: 0, u, arrasta: q < ARRASTA, i };
  }
  // a volta, erguida, até o começo da próxima
  const p = suaveCurva((q - ARRASTA) / (VARRIDA - ARRASTA));
  const f = fim(VARRIDAS[i]), c = comeco(VARRIDAS[i + 1]), u2 = direcao(VARRIDAS[i + 1]);
  return {
    x: lerp(f.x, c.x, p), z: lerp(f.z, c.z, p), ergue: 5 * Math.sin(PI * p),
    u: { x: lerp(u.x, u2.x, p), z: lerp(u.z, u2.z, p) }, arrasta: false, i
  };
}

// A vassoura empurra os cacos: enquanto ela arrasta, de 'antes' até
// 'agora', cada caco que está na frente das cerdas (31 cm de largura) vai
// junto, encostado na frente delas, e chega um pouco para o meio delas.
// Como todas as varridas terminam no monte, vindas de lados diferentes,
// os cacos vão se juntando lá.
function varrerCacos(antes, agora) {
  const g = garcom, u = agora.u;
  const anda = (agora.x - antes.x) * u.x + (agora.z - antes.z) * u.z;
  if (anda <= 0) return;
  for (const c of sujeira) {
    const l = girarY(createVector(c.p.x - g.x, 0, c.p.z - g.z), -g.angulo);
    const rx = l.x - antes.x, rz = l.z - antes.z;
    const frente = rx * u.x + rz * u.z;          // ao longo da varrida
    const lado = -rx * u.z + rz * u.x;           // de través
    if (Math.abs(lado) < 15.5 && frente > -2 && frente < anda + 3.5) {
      const f = 3.5 + Math.random() * 2, ld = lado * 0.6;
      l.x = agora.x + f * u.x - ld * u.z;
      l.z = agora.z + f * u.z + ld * u.x;
      c.giro += (Math.random() - 0.5) * 0.5;
      const w = girarY(l, g.angulo);
      c.p.x = g.x + w.x;
      c.p.z = g.z + w.z;
    }
  }
}

// um ponto no chão, no referencial do garçom (x para a esquerda dele, z
// para a frente), levado para o mundo
function noChaoDoGarcom(x, z, y = 0) {
  return girarY(createVector(x, y, z), garcom.angulo).add(createVector(garcom.x, 0, garcom.z));
}

// A pose da vassoura, no referencial dele: a cabeça no chão (x, z e o
// quanto ela está erguida), o topo do cabo, para onde as cerdas andam (u) e
// o quanto a mão esquerda já soltou o cabo (solta).
// Varrendo, a mão de cima fica na frente do peito, 28 cm à frente dele (o
// peito curvado chega a uns 17 cm), e acompanha um pouco a cabeça da
// vassoura para os lados: assim o cabo nunca entra no corpo.
function poseDeVarrer(v) {
  return {
    base: { x: v.x, z: v.z, ergue: v.ergue },
    topo: { x: -5 + 0.3 * v.x, z: 28 + 0.1 * (v.z - 40), y: -118 },
    u: v.u,
    solta: 0
  };
}
// a vassoura em pé, do lado direito dele, um pouco erguida, segura só pela
// mão direita
const VASSOURA_DO_LADO = {
  base: { x: -28, z: 11, ergue: 4 },
  topo: { x: -25, z: 14, y: -118 },
  u: { x: 1, z: 0 },
  solta: 1
};

// A cena do epílogo, a cada passo da física. t é o tempo da cena.
function atualizarEpilogo(t, dt) {
  const e = epilogo, g = garcom;
  // varre por uns 6 s (veja vassouraNoTempo()); 'forca' é o quanto ele
  // está curvado sobre a vassoura, que sobe no começo e some quando ele para
  const fimDaVarrida = COMECO_DA_VARRIDA + VARRIDAS.length * VARRIDA - (VARRIDA - ARRASTA);
  e.forca = t < fimDaVarrida ? min(1, t / 0.6) : max(0, 1 - (t - fimDaVarrida) / 0.4);
  // de perto enquanto ele varre; quando ele para, o plano geral, com a mesa
  trocarCamera(t < 6.2 ? 'varrendo' : 'epilogo');
  if (t < fimDaVarrida) {
    const v = vassouraNoTempo(t);
    if (e.vassoura && v.arrasta && e.vassoura.i === v.i) varrerCacos(e.vassoura, v);
    // um "shh" no começo de cada varrida
    if (v.arrasta && v.i !== e.ultimaVarrida) somVassoura(1);
    if (v.arrasta) e.ultimaVarrida = v.i;
    e.vassoura = v;
    e.pose = poseDeVarrer(v);
  } else {
    // Acabou de varrer: a mão esquerda solta o cabo, e a direita ergue a
    // vassoura e a traz para o lado dele, em pé, para ele poder virar e
    // andar sem a vassoura passar pela mesa.
    const k = suaveCurva((t - fimDaVarrida) / 0.45);
    const a = poseDeVarrer(e.vassoura), b = VASSOURA_DO_LADO;
    e.pose = {
      base: { x: lerp(a.base.x, b.base.x, k), z: lerp(a.base.z, b.base.z, k), ergue: lerp(a.base.ergue, b.base.ergue, k) + 6 * Math.sin(PI * k) },
      topo: { x: lerp(a.topo.x, b.topo.x, k), z: lerp(a.topo.z, b.topo.z, k), y: lerp(a.topo.y, b.topo.y, k) },
      u: { x: lerp(a.u.x, b.u.x, k), z: lerp(a.u.z, b.u.z, k) },
      solta: k
    };
  }
  g.reverencia = 0.2 * e.forca;   // curvado sobre a vassoura

  // Depois ele dá meia-volta, para ir embora, e anda na direção da mesa,
  // que estava atrás dele. Quem vira primeiro é a cabeça (ele olha por cima
  // do ombro), e o corpo vai atrás, um pouco depois, dando passinhos no
  // lugar; o primeiro passo para a frente começa antes de o corpo acabar
  // de virar.
  if (t > 6.4 && e.esbarrou === null) {
    const cabeca = suaveCurva((t - 6.4) / 0.7);
    const corpoAntes = e.meiaVolta;
    e.meiaVolta = suaveCurva((t - 6.6) / 0.95);
    // (vira pela frente, de rosto para a câmera, e não de costas para ela)
    g.angulo = HALF_PI - PI * e.meiaVolta;
    g.olhar = -PI * (cabeca - e.meiaVolta);
    const passo = suaveCurva((t - 7.15) / 0.8);
    const xAntes = g.x;
    g.x = e.inicioX - 30 * passo;
    // as pernas andam com o deslocamento e também com o giro do corpo
    // (meia-volta no lugar são uns dois passinhos)
    const gira = PI * abs(e.meiaVolta - corpoAntes);
    g.vel = max(abs(xAntes - g.x), 9 * gira) / dt;
    g.passo += abs(g.x - xAntes) / 140 + gira * 0.2;
    // o esbarrão: quando a frente dele (17 cm do centro) chega na borda do
    // tampo (48 cm do centro da mesa)
    const m = mesas[e.mesa.i];
    if (dist(g.x, g.z, m.x, m.z) < 48 + 17) {
      e.esbarrou = tempo;
      e.mesa.dir = createVector(m.x - g.x, m.z - g.z).normalize();
      e.mesa.vel = 2.3;
      g.vel = 0;
      g.olhar = 0;
      g.expressao = 'choque';
      somEsbarrao();
    }
  }
  if (e.esbarrou !== null) {
    const desde = tempo - e.esbarrou;
    // recua um pouco com o susto
    const recuo = 5 * suaveCurva(desde / 0.4);
    g.x = mesas[e.mesa.i].x + 48 + 17 + recuo;
    g.vel = 0;
    // o suspiro: enche o peito (0,9 s) e solta devagar (1,4 s), afundando
    if (desde > 1.8) {
      if (!e.suspirou) {
        e.suspirou = true;
        g.expressao = 'cansado';
        somSuspiro();
      }
      const s = desde - 1.8;
      e.suspiro = s < 0.9 ? suaveCurva(s / 0.9) : 1 - 1.6 * suaveCurva((s - 0.9) / 1.4);
      // afundar é curvar um pouco o tronco, pela mesma conta da reverência
      g.reverencia = max(0, -e.suspiro) * 0.25;
    }
  }

  // a mesa tombando
  const mc = e.mesa;
  if (mc.vel !== 0 || mc.ang > 0) {
    mc.vel += GRAVIDADE / 60 * sin(mc.ang - EQUILIBRIO_MESA) * dt;
    mc.ang += mc.vel * dt;
    if (mc.ang >= MESA_DEITADA) {
      mc.ang = MESA_DEITADA;
      if (e.caiu === null) {
        e.caiu = tempo;
        somMesaCaindo();
      }
      // quica um pouquinho e para
      mc.vel = abs(mc.vel) > 0.3 ? -0.2 * mc.vel : 0;
    }
    if (mc.ang <= 0) {
      mc.ang = 0;
      mc.vel = 0;
    }
  }
  atualizarVela(mesas[e.mesa.i], mc, dt);
}

// A mesa que tomba: gira em volta da beira da base, no lado para onde foi
// empurrada. As rotações (lidas de baixo para cima, que é a ordem em que
// agem no modelo) levam a direção do empurrão para o eixo +x, tombam em
// volta do eixo z (rotateZ positivo leva o topo, em -y, para +x) e
// desfazem a primeira.
function desenharMesaCaindo(m, mc) {
  const a = Math.atan2(-mc.dir.y, mc.dir.x);
  translate(m.x + mc.dir.x * 22, 0, m.z + mc.dir.y * 22);
  rotateY(a);
  rotateZ(mc.ang);
  rotateY(-a);
  translate(-mc.dir.x * 22, 0, -mc.dir.y * 22);
  model(modelos.mesaSemVela);
}

// A vela da mesa 7 no epílogo, separada da mesa: na posição dela, inclinada
// para o mesmo lado em que a mesa tomba (as mesmas rotações de
// desenharMesaCaindo()).
function desenharVelaCaindo(mc) {
  const v = velaCaindo;
  if (!v.p) {
    // antes de a mesa se mexer: em pé, no meio do tampo
    const m = mesas[mc.i];
    push(); translate(m.x, -79, m.z); model(modelos.vela); pop();
    return;
  }
  const a = Math.atan2(-mc.dir.y, mc.dir.x);
  push();
  translate(v.p.x, v.p.y, v.p.z);
  rotateY(a);
  rotateZ(v.inclina);
  rotateY(-a);
  model(modelos.vela);
  pop();
}

// A vela fica parada no meio do tampo até a mesa inclinar uns 17 graus
// (0,3 rad): aí o castiçal começa a escorregar pela toalha, morro abaixo,
// na direção em que a mesa tomba (a aceleração é a da gravidade ao longo do
// tampo, g·sen θ, menos o atrito, 0,4·g·cos θ). Quando passa da borda (48 cm
// do meio), ela sai voando com a velocidade que tinha e cai na frente do
// tampo, girando para chegar deitada no chão.
// No plano em que a mesa tomba (h ao longo da direção da queda, a partir do
// pé da mesa, e y para baixo), o ponto do tampo a 'rho' cm do meio, na
// direção da queda, fica, com a mesa inclinada de θ, em
//   h = (rho - 22)·cos θ + 79·sen θ,   y = -79·cos θ + (rho - 22)·sen θ.
function atualizarVela(m, mc, dt) {
  const v = velaCaindo;
  const th = mc.ang, w = mc.vel;
  const pe = createVector(m.x + mc.dir.x * 22, 0, m.z + mc.dir.y * 22);
  if (v.presa) {
    if (v.rho === undefined) { v.rho = 0; v.desliza = 0; }
    if (th > 0.3) {
      v.desliza += GRAVIDADE * (Math.sin(th) - 0.4 * Math.cos(th)) * dt;
      v.desliza = Math.max(0, v.desliza);
      v.rho += v.desliza * dt;
    }
    v.inclina = th;
    const r = v.rho - 22;
    const h = r * Math.cos(th) + 79 * Math.sin(th);
    const y = -79 * Math.cos(th) + r * Math.sin(th);
    v.p = createVector(pe.x + mc.dir.x * h, y, pe.z + mc.dir.y * h);
    if (v.rho > 48) {
      const vh = v.desliza * Math.cos(th) + w * (-r * Math.sin(th) + 79 * Math.cos(th));
      const vy = v.desliza * Math.sin(th) + w * (79 * Math.sin(th) + r * Math.cos(th));
      v.vel = createVector(mc.dir.x * vh, vy, mc.dir.y * vh);
      // gira o bastante para chegar deitada no chão
      const queda = Math.sqrt(2 * Math.max(1, -y) / GRAVIDADE);
      v.gira = (HALF_PI + 0.15 - th) / Math.max(0.12, queda);
      v.presa = false;
    }
    return;
  }
  if (v.noChao) {
    const freia = Math.max(0, 1 - 6 * dt);
    v.vel.x *= freia;
    v.vel.z *= freia;
    v.p.x += v.vel.x * dt;
    v.p.z += v.vel.z * dt;
    v.inclina = lerp(v.inclina, HALF_PI, Math.min(1, 12 * dt));
    return;
  }
  v.vel.y += GRAVIDADE * dt;
  v.p.add(p5.Vector.mult(v.vel, dt));
  v.inclina += v.gira * dt;
  // deitada, o ponto mais baixo é a borda do castiçal, 3,2 cm abaixo do eixo
  const chao = -3.2 * Math.abs(Math.sin(v.inclina)) - 0.2;
  if (v.p.y >= chao) {
    v.p.y = -3.2;
    v.noChao = true;
    v.vel.y = 0;
    v.vel.x *= 0.35;
    v.vel.z *= 0.35;
    somVela();
  }
}

// A vassoura e os dois braços segurando o cabo. A cabeça da vassoura vem
// de vassouraNoTempo(); a mão esquerda segura em cima e a direita mais
// embaixo no cabo.
function desenharVassoura() {
  const e = epilogo, g = garcom;
  const pose = e.pose || poseDeVarrer(vassouraNoTempo(0));
  const base = noChaoDoGarcom(pose.base.x, pose.base.z, -pose.base.ergue);
  const topo = noChaoDoGarcom(pose.topo.x, pose.topo.z, pose.topo.y);
  // O modelo tem a cabeça na origem e o cabo subindo (para -y). As mesmas
  // duas rotações de osso() apontam o +y do modelo do topo para a cabeça,
  // e com isso o cabo fica na direção da cabeça para o topo. Depois o
  // modelo gira em volta do próprio cabo (que está quase em pé), para as
  // cerdas ficarem de través na direção em que a vassoura anda.
  push();
  translate(base.x, base.y, base.z);
  const d = p5.Vector.sub(base, topo);
  rotateY(atan2(d.x, d.z));
  rotateX(Math.acos(constrain(d.y / d.mag(), -1, 1)));
  const anda = girarY(createVector(pose.u.x, 0, pose.u.z), g.angulo);
  rotateY(atan2(anda.x, anda.z) - atan2(d.x, d.z));
  model(modelos.vassoura);
  pop();

  const noCorpo = (x, y, z) => {
    const p = girarX(createVector(x, y + 90, z), -CURVA_REVERENCIA * g.reverencia);
    return girarY(createVector(p.x, p.y - 90 - 2 * max(0, e.suspiro), p.z), g.angulo).add(createVector(g.x, 0, g.z));
  };
  for (const [lado, onde] of [[1, 0.06], [-1, 0.3]]) {
    const ombro = noCorpo(lado * 21.5, -138, 0);
    let mao = p5.Vector.lerp(topo, base, onde);
    // a mão esquerda, quando solta o cabo, vai para o lado do corpo
    if (lado === 1 && pose.solta > 0) mao = p5.Vector.lerp(mao, noCorpo(23, -78, 3), pose.solta);
    // o cotovelo dobra para fora e para baixo (e, com o braço solto, para trás)
    const polo = lado === 1 && pose.solta > 0.5 ? noCorpo(30, -105, -20) : noCorpo(lado * 45, -95, -5);
    const cotovelo = cotoveloEntre(ombro, mao, polo, BRACO_SUP, BRACO_ANTE);
    osso(ombro, cotovelo);
    osso(cotovelo, mao, modelos.antebraco);
    maoNaPonta(cotovelo, mao);
  }
}

// Um braço de duas peças, de tamanhos L1 e L2, entre o ombro e a mão: o
// cotovelo fica no círculo em volta da reta ombro-mão (o mesmo raciocínio
// de bracoDireito()), do lado do ponto 'polo'.
function cotoveloEntre(ombro, mao, polo, L1, L2) {
  const reta = p5.Vector.sub(mao, ombro);
  const d = constrain(reta.mag(), abs(L1 - L2) + 0.01, L1 + L2 - 0.01);
  const eixo = reta.copy().normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const lado = p5.Vector.sub(polo, ombro);
  lado.sub(eixo.copy().mult(lado.dot(eixo))).normalize();
  return p5.Vector.add(ombro, eixo.mult(a)).add(lado.mult(sqrt(max(0, L1 * L1 - a * a))));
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
  // o epílogo: um plano parado, de lado, com o garçom e a mesa 7
  // no epílogo, enquanto ele varre: de perto, do lado, na altura da
  // vassoura, para ver os cacos indo para o montinho
  varrendo() {
    const g = garcom;
    return {
      olho: createVector(g.x + 100, -145, g.z + 225),
      alvo: createVector(g.x + 45, -80, g.z)
    };
  },
  epilogo() {
    const m = mesas[MESA_DO_PEDIDO];
    return {
      olho: createVector(m.x + 30, -235, m.z + 300),
      alvo: createVector(m.x + 15, -70, m.z - 10)
    };
  },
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
  const abertura = 1 - suaveCurva(constrain((tempo - 1) / 3, 0, 1));
  // e a passagem para o epílogo: o silêncio escurece no último 0,8 s, e o
  // epílogo fica preto por 0,4 s e clareia em 1,4 s
  const nome = CENAS[diretor.cena].nome, t = diretor.t;
  let passagem = 0;
  if (nome === 'silêncio') passagem = suaveCurva((t - 7.2) / 0.8);
  if (nome === 'epílogo') passagem = 1 - suaveCurva((t - 0.4) / 1.4);
  return max(abertura, passagem);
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
//
// Um lápis entra, risca a linha do serviço e escreve "acho que não". O
// risco cresce junto com a ponta do lápis (os dois andam com a mesma curva
// de tempo, ease-in, que começa devagar e acelera, como uma mão riscando),
// e a frase aparece da esquerda para a direita, revelada por um recorte
// (clip-path) que se abre no ritmo em que o lápis passa. Os movimentos são
// feitos com element.animate(), a animação do próprio navegador, e os
// tempos contam a partir de a conta aparecer:
//   1,0 s  o lápis chega        1,6 s  risca (0,7 s)
//   2,3 s  vai para baixo       2,7 s  escreve (1,1 s)
//   3,9 s  sai
function mostrarConta() {
  tirarConta();
  somCaneta();
  conta = createDiv(
    '<div style="text-align:center;font-weight:bold;margin-bottom:8px">MESA 7</div>' +
    linhaConta('2 taças de vinho', '58,00') +
    linhaConta('2 espaguetes', '84,00') +
    '<div style="border-top:1px dashed #555;margin:8px 0"></div>' +
    '<div style="position:relative">' + linhaConta('Serviço (10%)', '14,20') +
    '<div id="risco" style="position:absolute;left:-4px;top:52%;height:2.5px;width:0;background:#4a4a50;opacity:0.85;' +
    'border-radius:2px;transform:rotate(-3deg);transform-origin:0 50%"></div></div>' +
    '<div style="text-align:right;margin-top:4px"><span id="naoVou" style="display:inline-block;font-family:\'Comic Sans MS\',\'Segoe Print\',cursive;' +
    'color:#4a4a50;font-size:22px;transform:rotate(-6deg);clip-path:inset(0 100% 0 0)">acho que não</span></div>' +
    '<div id="lapis" style="position:absolute;left:0;top:0;width:100px;height:18px;opacity:0;transform-origin:0 9px">' + LAPIS_SVG + '</div>'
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
  animarLapis();
}

// Um lápis amarelo deitado, com a ponta à esquerda (em 0, 9): a ponta de
// grafite, a madeira apontada, o corpo sextavado (uma faixa mais escura no
// meio dá o volume), a virola de metal e a borracha.
const LAPIS_SVG = '<svg width="100" height="18" viewBox="0 0 100 18">' +
  '<polygon points="0,9 6,7 6,11" fill="#333"/>' +
  '<polygon points="6,7 18,2 18,16 6,11" fill="#e8c9a0"/>' +
  '<rect x="18" y="2" width="62" height="14" fill="#f2c230"/>' +
  '<rect x="18" y="7" width="62" height="4" fill="#d9a520"/>' +
  '<rect x="80" y="1.5" width="8" height="15" fill="#b8b8bc"/>' +
  '<rect x="88" y="2" width="11" height="14" rx="3" fill="#e88a8a"/></svg>';

// Os caminhos do lápis. A ponta tem de ir onde o risco e a frase estão,
// então as posições saem do lugar das linhas na conta (offsetTop e
// offsetLeft, em relação à conta). O lápis fica girado -35°, inclinado
// como numa mão direita.
function animarLapis() {
  const lapis = document.getElementById('lapis');
  const risco = document.getElementById('risco');
  const frase = document.getElementById('naoVou');
  const linha = risco.parentElement;
  const caixa = conta.elt;
  // onde a ponta tem de estar (os -9 põem a ponta, em y = 9, no ponto)
  const em = (x, y) => `translate(${x}px, ${y - 9}px) rotate(-35deg)`;
  const yRisco = linha.offsetTop + linha.offsetHeight * 0.52;
  const x0 = linha.offsetLeft - 4, x1 = x0 + linha.offsetWidth * 1.05;
  const fraseCaixa = frase.parentElement;
  const yFrase = fraseCaixa.offsetTop + frase.offsetHeight * 0.75;
  const f0 = fraseCaixa.offsetLeft + fraseCaixa.offsetWidth - frase.offsetWidth;
  const f1 = fraseCaixa.offsetLeft + fraseCaixa.offsetWidth;
  const fora = em(caixa.offsetWidth + 40, caixa.offsetHeight + 30);
  const s = 1000;
  // chega, risca (com a mesma curva do risco), vai para a frase, escreve
  // subindo e descendo como numa letra cursiva, e sai
  lapis.animate([
    { transform: fora, opacity: 0, offset: 0 },
    { transform: fora, opacity: 0, offset: 1.0 / 4.4 },
    { transform: em(x0, yRisco), opacity: 1, offset: 1.6 / 4.4, easing: 'ease-in' },
    { transform: em(x1, yRisco - Math.sin(3 * Math.PI / 180) * (x1 - x0)), opacity: 1, offset: 2.3 / 4.4 },
    { transform: em(f0, yFrase), opacity: 1, offset: 2.7 / 4.4 },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => ({
      transform: em(lerp(f0, f1, k / 10), yFrase - (k % 2 ? 6 : 0)), opacity: 1, offset: (2.7 + 1.1 * k / 10) / 4.4
    })),
    { transform: em(f1, yFrase), opacity: 1, offset: 3.9 / 4.4 },
    { transform: fora, opacity: 0, offset: 1 }
  ], { duration: 4.4 * s, fill: 'forwards' });
  // o risco cresce na mesma animação e com a mesma curva da ponta, então
  // os dois não se separam
  risco.animate([
    { width: '0%', offset: 0 },
    { width: '0%', offset: 1.6 / 2.3, easing: 'ease-in' },
    { width: '105%', offset: 1 }
  ], { duration: 2.3 * s, fill: 'forwards' });
  frase.animate([
    { clipPath: 'inset(0 100% 0 0)', offset: 0 },
    { clipPath: 'inset(0 100% 0 0)', offset: 2.7 / 3.8 },
    { clipPath: 'inset(0 0% 0 0)', offset: 1 }
  ], { duration: 3.8 * s, fill: 'forwards' });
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
// Quase tudo é sintetizado na hora com a Web Audio API do navegador; as
// exceções são o burburinho do salão (veja criarSalao()), o vidro quebrando
// (veja somQuebra()) e o suspiro do epílogo (veja somSuspiro()), que são
// gravações.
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

// Vidro batendo em vidro: três modos, em 1, 2,76 e 5,4 vezes a frequência
// (fora da série harmônica, o que faz soar como vidro e não como uma nota
// de instrumento), feitos uma vez em 2400 Hz (veja gerarTilintar()) e
// tocados mais rápido ou mais devagar para chegar na frequência pedida.
function somTilintar(volume, f = 2400, destino = saida) {
  if (!audio) return;
  const versoes = quebras.tilintares;
  const rapidez = f / 2400 * fatorSom() * (0.95 + Math.random() * 0.1);
  tocarBuffer(versoes[Math.floor(Math.random() * versoes.length)], 0.2 * volume, rapidez, audio.currentTime, destino);
}

// Os sons do epílogo. Eles são poucos e baixos: o salão está vazio e
// quieto, e é esse silêncio que deixa a queda da mesa engraçada.

// Ruído que entra devagar e sai devagar, passando por um filtro de faixa
// (as cerdas da vassoura, a respiração). Os tempos são em segundos.
function sopro(f, q, pico, sobe, cai, inicio = audio.currentTime) {
  const fonte = audio.createBufferSource();
  fonte.buffer = ruido;
  const filtro = audio.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = f;
  filtro.Q.value = q;
  const g = audio.createGain();
  g.gain.setValueAtTime(0, inicio);
  g.gain.linearRampToValueAtTime(pico, inicio + sobe);
  g.gain.setTargetAtTime(0, inicio + sobe, cai);
  fonte.connect(filtro).connect(g).connect(saida);
  fonte.start(inicio, Math.random() * 1.5);
  fonte.stop(inicio + sobe + cai * 7);
}

// a vassoura empurrando: as cerdas raspando no piso
function somVassoura(forca) {
  if (!audio) return;
  sopro(2600, 0.7, 0.3 * forca, 0.18, 0.1);
  sopro(700, 0.8, 0.15 * forca, 0.18, 0.1);
}

// o esbarrão (veja gerarEsbarrao())
function somEsbarrao() {
  if (!audio) return;
  tocarBuffer(quebras.esbarrao, 0.28);
}

// a mesa batendo no chão (veja gerarMesaCaindo())
function somMesaCaindo() {
  if (!audio) return;
  tocarBuffer(quebras.mesa, 0.6);
}

// O suspiro é uma gravação de um suspiro de verdade: 1,25 s, só a parte
// do ar saindo (o resto da gravação era o ruído da sala, que apareceria no
// salão em silêncio), com o ruído de fundo reduzido. No desenho, o peito
// sobe por 0,9 s antes de afundar; o som começa 0,8 s depois do começo do
// suspiro porque o ar da gravação começa 0,1 s depois do início do trecho.
function somSuspiro() {
  if (!audio || !quebras.suspiro) return;
  tocarBuffer(quebras.suspiro, 0.6, 1, audio.currentTime + 0.8);
}

// O momento em que o tempo para: uma batida muito grave e longa.
function somSusto() {
  if (!audio) return;
  const t = audio.currentTime;
  tom(48, 0.5, 0.7, t);
  tom(96, 0.15, 0.4, t, 'triangle');
}

// -----------------------------------------------------------------------
// Sons de impacto: vidro, louça, cacos e a mesa
//
// Um som de quebra tem coisa demais acontecendo ao mesmo tempo para ser
// montado com alguns osciladores. Então ele é calculado amostra por amostra
// num AudioBuffer, quando o som liga, e depois só é tocado.
//
// A peça básica é o ressoador (modo()), a ideia da síntese "modal": um
// objeto batido vibra em algumas frequências próprias (os modos), cada uma
// perdendo força no seu ritmo. O ressoador é um filtro que, cutucado por
// um estalo de ruído de um milissegundo, fica tocando na frequência f:
//   y[n] = 2·r·cos(w)·y[n-1] - r²·y[n-2] + x[n]
// em que w = 2π·f / (taxa de amostragem) é a frequência em radianos por
// amostra, e r, um pouco menor que 1, é o quanto sobra de uma amostra para
// a outra (r = e^(-1 / (decai · taxa)), então a vibração perde dois
// terços a cada 'decai' segundos). Como a entrada é ruído e não um pulso
// perfeito, cada batida soa um pouco diferente e áspera, como coisa de
// verdade. Um seno puro que some, no lugar disso, soa como bolha.
// -----------------------------------------------------------------------

// Soma em d (um Float32Array) um modo de frequência f que começa na
// amostra i0. 'estalo' é a duração do ruído que cutuca, em segundos.
function modo(d, sr, i0, f, decai, amp, estalo = 0.001) {
  const r = Math.exp(-1 / (decai * sr));
  const w = TWO_PI * f / sr;
  const a1 = 2 * r * Math.cos(w), a2 = -r * r;
  // o ganho de um ressoador na própria frequência é perto de
  // 1 / ((1 - r)·2·sen(w)); multiplicar por isso deixa os modos comparáveis
  const ganho = amp * (1 - r) * 2 * Math.sin(w);
  const nEstalo = Math.max(1, Math.floor(estalo * sr));
  const fim = Math.min(d.length, i0 + Math.floor(decai * 7 * sr) + nEstalo);
  let y1 = 0, y2 = 0;
  for (let i = i0; i < fim; i++) {
    const x = i - i0 < nEstalo ? Math.random() * 2 - 1 : 0;
    const y = a1 * y1 + a2 * y2 + x;
    d[i] += ganho * y;
    y2 = y1;
    y1 = y;
  }
}

// Ruído filtrado por um passa-baixas simples (cada amostra puxa um pouco a
// anterior: y = y + k·(x - y)), com um envelope que cai: uma batida surda
// (k pequeno) ou um estalo (k perto de 1).
function baque(d, sr, i0, amp, decai, k) {
  let y = 0;
  const fim = Math.min(d.length, i0 + Math.floor(decai * 7 * sr));
  for (let i = i0; i < fim; i++) {
    y += k * ((Math.random() * 2 - 1) - y);
    d[i] += amp * y * Math.exp(-(i - i0) / sr / decai);
  }
}

function normalizar(d, pico = 0.9) {
  let maior = 0;
  for (let i = 0; i < d.length; i++) maior = Math.max(maior, Math.abs(d[i]));
  if (maior > 0) for (let i = 0; i < d.length; i++) d[i] *= pico / maior;
}

let quebras = null;   // { vidro: [gravações], mesa, esbarrao, suspiro, ... }

// Um copo encostando no outro, em 2400 Hz (veja somTilintar())
function gerarTilintar() {
  const sr = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.floor(sr * 0.8), sr);
  const d = buffer.getChannelData(0);
  modo(d, sr, 0, 2400, 0.12, 1, 0.0005);
  modo(d, sr, 0, 2400 * 2.76, 0.07, 0.45, 0.0005);
  modo(d, sr, 0, 2400 * 5.4, 0.04, 0.2, 0.0005);
  normalizar(d);
  return buffer;
}

// A mesa de madeira caindo no piso. A borda do tampo bate primeiro: um
// estalo, a madeira vibrando nos seus modos graves (de 95 a 1100 Hz, que
// somem em menos de um décimo de segundo, porque madeira abafa rápido) e a
// batida surda no chão. Logo depois ela quica e bate de novo, mais fraco.
// (O castiçal, que cai antes, tem o seu som: gerarVela().)
const MODOS_DA_MADEIRA = [[95, 0.09, 1], [160, 0.08, 0.8], [240, 0.07, 0.7], [370, 0.06, 0.5], [520, 0.05, 0.4], [780, 0.04, 0.3], [1100, 0.03, 0.2]];
const MODOS_DO_METAL = [[1650, 0.4, 1], [2730, 0.3, 0.7], [4020, 0.2, 0.5], [5600, 0.15, 0.3]];

// O esbarrão: a perna batendo na borda do tampo, por baixo da toalha (uma
// batida surda, com a madeira soando pouco e curto, porque o pano abafa), e
// logo depois os pés da mesa arrastando no piso enquanto ela começa a
// inclinar: um ruído entre 300 e 1500 Hz (a diferença de dois filtros
// passa-baixa), áspero porque a força muda a cada 4 ms, como os pés
// pulando nas juntas do piso, e que vai sumindo.
function gerarEsbarrao() {
  const sr = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.floor(sr * 0.9), sr);
  const d = buffer.getChannelData(0);
  baque(d, sr, 0, 1, 0.025, 0.03);
  for (const [f, decai, a] of MODOS_DA_MADEIRA) modo(d, sr, 0, f * 1.1, decai * 0.5, a * 0.35, 0.006);
  const i0 = Math.floor(0.04 * sr), n = Math.floor(0.6 * sr), grao = Math.floor(0.004 * sr);
  let alto = 0, baixo = 0, aspero = 1;
  for (let i = 0; i < n && i0 + i < d.length; i++) {
    if (i % grao === 0) aspero = 0.3 + 0.7 * Math.random();
    const r = Math.random() * 2 - 1;
    alto += 0.2 * (r - alto);
    baixo += 0.04 * (r - baixo);
    const envelope = Math.min(1, i / (0.05 * sr)) * Math.exp(-i / sr / 0.16);
    d[i0 + i] += 0.9 * envelope * aspero * (alto - baixo);
  }
  normalizar(d);
  return buffer;
}

function gerarMesaCaindo() {
  const sr = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.floor(sr * 1.4), sr);
  const d = buffer.getChannelData(0);
  for (const [t, forca] of [[0, 1], [0.13, 0.35], [0.21, 0.15]]) {
    const i0 = Math.floor(t * sr);
    baque(d, sr, i0, 0.35 * forca, 0.004, 0.25);
    baque(d, sr, i0, 1.2 * forca, 0.05, 0.02);
    for (const [f, decai, a] of MODOS_DA_MADEIRA) modo(d, sr, i0, f * (0.97 + Math.random() * 0.06), decai, a * forca, 0.004);
  }
  normalizar(d);
  return buffer;
}

// O castiçal de latão batendo no piso: um toque curto (os modos do metal,
// mas abafados em poucos centésimos de segundo, porque ele cai deitado e
// para logo) e um quique mais fraco.
function gerarVela() {
  const sr = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.floor(sr * 0.5), sr);
  const d = buffer.getChannelData(0);
  for (const [t, forca] of [[0, 1], [0.09, 0.3]]) {
    const i0 = Math.floor(t * sr);
    baque(d, sr, i0, 0.5 * forca, 0.006, 0.08);
    for (const [f, decai, a] of MODOS_DO_METAL) modo(d, sr, i0, f * 1.2, decai * 0.12, a * forca, 0.002);
  }
  normalizar(d);
  return buffer;
}

function somVela() {
  if (!audio) return;
  tocarBuffer(quebras.vela, 0.12);
}

function prepararQuebras() {
  quebras = {};
  quebras.tilintares = [0, 1, 2].map(gerarTilintar);
  quebras.mesa = gerarMesaCaindo();
  quebras.esbarrao = gerarEsbarrao();
  quebras.vela = gerarVela();
  // o lápis são dois pedaços de uma gravação (no fim do arquivo): um traço
  // longo, para o risco, e um trecho de escrita
  decodificar(GRAVACAO_LAPIS_RISCO).then(g => { quebras.lapisRisco = g; });
  decodificar(GRAVACAO_LAPIS_ESCRITA).then(g => { quebras.lapisEscrita = g; });
  // o vidro são duas gravações (no fim do arquivo); cada uma com um ganho
  // que deixa as duas com o mesmo volume médio
  quebras.vidro = [];
  quebras.proximoVidro = 0;
  for (const [texto, ganho] of [[GRAVACAO_VIDRO_1, 1], [GRAVACAO_VIDRO_2, 1.25]]) {
    decodificar(texto).then(g => quebras.vidro.push({ buffer: g, ganho }));
  }
  // o suspiro é uma gravação (GRAVACAO_SUSPIRO, no fim do arquivo)
  decodificar(GRAVACAO_SUSPIRO).then(g => { quebras.suspiro = g; });
}

// Transforma um MP3 guardado como texto em base64 num AudioBuffer: atob()
// volta o texto para bytes, e o navegador decodifica o MP3. O resultado
// chega depois (é uma Promise), quando a decodificação termina.
function decodificar(texto) {
  const bytes = Uint8Array.from(atob(texto.replace(/\s/g, '')), c => c.charCodeAt(0));
  return audio.decodeAudioData(bytes.buffer);
}

// Toca um buffer pronto, com o volume e a velocidade dados (a velocidade
// menor que 1 deixa o som mais grave e mais longo).
function tocarBuffer(buffer, volume, rapidez = 1, inicio = audio.currentTime, destino = saida) {
  const fonte = audio.createBufferSource();
  fonte.buffer = buffer;
  fonte.playbackRate.value = rapidez;
  const g = audio.createGain();
  g.gain.value = volume;
  fonte.connect(g).connect(destino);
  fonte.start(inicio);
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
  // Tudo usa as duas gravações de vidro, uma de cada vez. Com a rapidez
  // sorteada (de 0,92 a 1,08), cada quebra sai um pouco mais grave ou aguda
  // e mais longa ou curta, e elas não soam iguais. (Os cacos quicando já
  // estão nas gravações; um som a mais para cada caco virava uma chuva de
  // estalinhos.)
  const rapidez = fatorSom() * (0.92 + Math.random() * 0.16);
  if (quebras.vidro.length) {
    const v = quebras.vidro[quebras.proximoVidro++ % quebras.vidro.length];
    tocarBuffer(v.buffer, forca * v.ganho, rapidez, t0);
  }
  // o macarrão caindo junto com o prato: uma batida surda e abafada
  if (tipo === 'prato') {
    const k = fatorSom();
    chiado('lowpass', 450 * k, 1, 0.4 * forca, 0.1 / k, t0 + 0.01);
  }
}

// O lápis riscando a conta, 1,6 s depois de ela aparecer (junto com a
// linha), e escrevendo "acho que não" a partir de 2,7 s (veja
// animarLapis()).
function somCaneta() {
  if (!audio) return;
  const t = audio.currentTime;
  if (quebras.lapisRisco) tocarBuffer(quebras.lapisRisco, 0.3, 1, t + 1.6);
  if (quebras.lapisEscrita) tocarBuffer(quebras.lapisEscrita, 0.7, 1, t + 2.7);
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
  salao = { volume: audio.createGain(), abafa: audio.createBiquadFilter(), gravacao: null, proxima: 0 };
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
  decodificar(GRAVACAO_SALAO).then(g => { salao.gravacao = g; });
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
  if (estragou) return 0;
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
// Um garçom de verdade quase não inclina a bandeja: ela compensa só parte
// da aceleração (COMPENSA) e nunca passa de INCLINA_MAX radianos (4,6°).
// O que segura os copos é o atrito, que aguenta até um terço da gravidade.
const COMPENSA = 0.35;
const INCLINA_MAX = 0.08;
const GIRO = 1.9;               // rad/s

// a bandeja
const RAIO_BANDEJA = 32;
// O braço do garçom: do ombro ao cotovelo, e do cotovelo ao meio da palma
// (o antebraço vai até o pulso). Com esses tamanhos, de um braço de
// verdade, o cotovelo só consegue descer abaixo da bandeja, para o
// antebraço passar por baixo dela, se a bandeja estiver a uns 24 cm abaixo
// do ombro: por isso ALTURA_BANDEJA é 114.
const BRACO_SUP = 32;
const BRACO_ANTE = 30;
const MAO_ANTES_DO_CENTRO = 10;
const ALTURA_BANDEJA = 114;
const INCLINACAO_MAX = 0.42;    // rad, para cada eixo

let garcom, bandeja;
let itens = [];        // o que está em cima da bandeja
let caindo = [];       // o que caiu e ainda está no ar
let cacos = [];        // pedaços no chão (ou voando)
let gotas = [];        // líquido no ar
let pocas = [];        // líquido no chão
let restos = [];       // o macarrão que caiu junto com o prato
let mesas = [], cadeiras = [], pessoas = [];
let sujeira = [];        // a sujeira do chão no epílogo (veja comecarEpilogo())
let velaCaindo = null;   // a vela da mesa 7 no epílogo (veja atualizarVela())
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
  // O tremor do susto: a bandeja oscila rápido e pouco (até 0,6°) em volta
  // dos dois eixos, em frequências diferentes (9,3 e 11,7 vezes por
  // segundo), para não parecer um balanço regular. Ele entra direto na
  // rotação, sem a suavização acima, que o apagaria.
  if (garcom.tremor > 0) {
    const tr = 0.01 * garcom.tremor;
    b.rotZ += tr * sin(TWO_PI * 9.3 * tempo);
    b.rotX += tr * sin(TWO_PI * 11.7 * tempo + 1.3);
  }

  // a posição: na frente do garçom, um pouco à direita, na altura do peito,
  // subindo e descendo de leve a cada passo
  const g = garcom;
  const balanco = sin(g.passo * TWO_PI * 2) * 0.35 * min(1, abs(g.vel) / 60);
  // Na reverência, a bandeja desce e vai um pouco para a frente. No susto,
  // o braço dá um reflexo (g.puxao, de 0 a 1): traz a bandeja para perto do
  // corpo e um pouco para cima, protegendo o pedido.
  b.pos = createVector(g.x, -(ALTURA_BANDEJA + balanco - 8 * g.reverencia + 5 * g.puxao), g.z)
    .add(frenteDe(g.angulo).mult(44 + 25 * g.reverencia - 11 * g.puxao))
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
  // Os eixos da bandeja: 'lado' é a direção do tombo, e a normal aponta
  // para cima. (eDir é +u e eFrente é +v.)
  const lado = p5.Vector.add(bandeja.eDir.copy().mult(d.x), bandeja.eFrente.copy().mult(d.y));
  const cima = bandeja.normal;
  // A velocidade da borda: enquanto a taça gira, a borda varre o espaço a
  // (ângulo por segundo) × (o quanto a posição muda com o ângulo), que são
  // as derivadas das duas contas acima. Se a gota não tivesse essa
  // velocidade, a taça, ainda girando, passaria por cima dela.
  const giro = it.tombo < 1 ? 5 * HALF_PI : 0;
  const vBorda = p5.Vector.add(lado.copy().mult((-x * sin(a) + h * cos(a)) * giro),
    cima.copy().mult((-h * sin(a) - x * cos(a)) * giro));
  // a velocidade da própria taça escorregando na bandeja
  const vTaca = p5.Vector.add(bandeja.eDir.copy().mult(it.du), bandeja.eFrente.copy().mult(it.dv));
  // e o eixo da taça, de onde sai o jato: da base para a boca
  const eixo = p5.Vector.add(lado.copy().mult(sin(a)), cima.copy().mult(cos(a)));
  while (it.gotasPorSair >= 1) {
    it.gotasPorSair--;
    // a gota nasce 1,5 cm para fora da boca, na direção do eixo
    const p = pontoDaBandeja(it.u + d.x * fora, it.v + d.y * fora, altura).add(eixo.copy().mult(1.5));
    // (sorteios com Math.random, para não mexer na sequência do random() do
    // p5, que decide como os cacos voam)
    const sorteio = (a, b) => a + Math.random() * (b - a);
    const vel = p5.Vector.add(bandeja.vel, vBorda).add(vTaca).add(eixo.copy().mult(sorteio(40, 80)))
      .add(createVector(sorteio(-8, 8), sorteio(-8, 8), sorteio(-8, 8)));
    gotas.push({ p, vel, cor: L.cor });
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
  // O que ainda tinha de líquido espirra. As gotas nascem no meio do
  // líquido (entre o fundo e o nível, no eixo do copo, já girado do jeito
  // que ele caiu), e não na base: senão sairiam de dentro do vidro.
  if (it.T.liquido && it.cheio > 0) {
    const L = it.T.liquido;
    const meio = p5.Vector.add(c.p, orientar(c, createVector(0, -((L.fundo || 1) + nivelDe(it)) / 2, 0)));
    for (let k = 0; k < 12 * it.cheio; k++) {
      gotas.push({ p: meio.copy(), vel: createVector(random(-90, 90), -random(40, 160), random(-90, 90)), cor: L.cor });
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

// escolhe até n vértices espalhados de uma lista (sempre os mesmos)
function amostrar(vertices, n) {
  const passo = max(1, floor(vertices.length / n));
  const lista = [];
  for (let i = 0; i < vertices.length; i += passo) lista.push(vertices[i].copy());
  return lista;
}

// O WebGL desenha um modelo lendo, para cada vértice, uma linha de cada
// lista dele: posição, normal, cor e coordenada de textura. Se uma lista
// for mais curta que as outras, o resultado depende do computador: onde a
// placa de vídeo garante "acesso robusto" à memória, o que falta é lido
// como zero e o modelo sai normal; onde não garante (depende da placa, do
// driver e do navegador), o navegador recusa o desenho e o modelo some
// inteiro. As formas feitas à mão aqui não usam textura, mas o
// buildGeometry junta as listas delas com as das formas prontas do p5
// (sphere, cylinder...), que têm coordenadas de textura. Então toda forma
// feita à mão ganha coordenadas de textura também (zeradas, porque nada é
// pintado nelas), e as listas do modelo final ficam do mesmo tamanho.
function completarUVs(g) {
  while (g.uvs.length < 2 * g.vertices.length) g.uvs.push(0, 0);
  return g;
}

// Um sólido de revolução: um perfil (raio, altura) girado em volta do eixo
// y, como o vaso do slide. Um ponto do perfil com raio 0 vira um vértice só
// (o meio do fundo, por exemplo), ligado ao anel vizinho por um leque de
// triângulos, para não haver triângulos degenerados.
// A volta não repete o primeiro vértice: o último liga no primeiro pelo
// índice (i + 1) % n, e por isso não há emenda.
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
  completarUVs(g);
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
  modelos.mesaSemVela = buildGeometry(() => mesaRedonda(false));
  modelos.vela = buildGeometry(() => vela());
  // a sujeira do chão no fim da noite (veja comecarEpilogo()): cada peça
  // feita com o ponto mais baixo em y = 0, já deitada no chão
  modelos.sujeira = {
    migalha: [0, 1, 2].map(k => buildGeometry(() => {
      noStroke();
      fill(...[[214, 178, 118], [176, 120, 64], [196, 150, 92]][k]);
      push(); translate(0, -0.9, 0); ellipsoid(1.6 + 0.4 * k, 0.9, 1.2 + 0.3 * k, 5, 4); pop();
    })),
    papel: [0, 1].map(k => buildGeometry(() => {
      noStroke();
      fill(244, 242, 234);
      push(); translate(0, -1.6, 0); ellipsoid(2.6, 1.6, 2.1, 6, 4); pop();
      push(); translate(1.4 - 2.6 * k, -1.2, 1); rotateY(0.6); ellipsoid(1.8, 1.2, 1.4, 5, 4); pop();
    })),
    rolha: [buildGeometry(() => {
      noStroke();
      fill(196, 156, 104);
      push(); translate(0, -1.2, 0); rotateZ(HALF_PI); cylinder(1.2, 4.2, 10, 1); pop();
    })]
  };
  modelos.cadeira = buildGeometry(() => cadeira());
  // as peças dos personagens (veja torno() e membro())
  modelos.cabelos = { curto: cascaDeCabelo('curto'), comprido: cascaDeCabelo('comprido'), cacheado: cascaDeCabelo('cacheado') };
  modelos.cortina = cortinaDeCabelo();
  modelos.coxaCliente = membro(30, 7, 5.8, 0.4);
  modelos.canelaCliente = membro(46, 5.6, 4.2, 0.5);
  modelos.bracoSupCliente = membroComForma(27, FORMA_DO_BRACO);
  modelos.antebracoCliente = membroComForma(24, FORMA_DO_ANTEBRACO);
  modelos.pessoas = CLIENTES.map((c, k) => buildGeometry(() => pessoa(k)));
  modelos.bracos = CLIENTES.map((c, k) => buildGeometry(() => bracoSentado(k)));
  modelos.antebracos = CLIENTES.map((c, k) => buildGeometry(() => antebracoCliente(k)));
  // uma malha de cabeça para cada expressão, trocadas quando o cliente reage
  modelos.cabecas = CLIENTES.map((c, k) => {
    const caras = {};
    for (const e of ['neutro', 'susto', 'choque', 'orgulho']) caras[e] = buildGeometry(() => cabeca(k, e));
    return caras;
  });
  modelos.corpoGarcom = buildGeometry(() => corpoGarcom());
  modelos.cabecaGarcom = buildGeometry(() => cabecaDoGarcom());
  // A perna tem duas peças, coxa e canela, para o joelho dobrar no passo.
  // Cada peça é feita apontando para +y (para baixo), com o ponto de giro
  // (quadril ou joelho) na origem.
  modelos.coxa = buildGeometry(() => {
    noStroke();
    fill(30, 30, 34);
    model(membro(44, 7.2, 5.8, 0.4));
  });
  modelos.canela = buildGeometry(() => {
    noStroke();
    fill(30, 30, 34);
    model(membro(40, 5.8, 4.4, 0.5));
    push(); translate(0, 43, 0); sapatoRedondo([18, 18, 20]); pop();
  });
  // o braço esquerdo, solto do corpo para balançar ao andar
  // (do mesmo tamanho do braço direito: BRACO_SUP e BRACO_ANTE)
  modelos.bracoEsq = buildGeometry(() => {
    noStroke();
    fill(245, 245, 240);
    model(membroComForma(BRACO_SUP, FORMA_DO_BRACO));
    // o cotovelo levemente dobrado para a frente
    push();
    translate(0, BRACO_SUP, 0);
    rotateX(0.2);
    model(membroComForma(BRACO_ANTE, FORMA_DO_ANTEBRACO));
    translate(0, BRACO_ANTE, 0);
    luva([232, 190, 160]);
    pop();
  });
  // as expressões do garçom, uma malha para cada, desenhadas por cima da
  // cabeça (que está no corpo, centro em y = -166, z = 1, raio 11)
  modelos.rostos = {};
  for (const e of ['confiante', 'susto', 'orgulho', 'choque', 'cansado']) {
    modelos.rostos[e] = buildGeometry(() => rosto(0, -166, 1, 11, e, [232, 190, 160]));
  }
  // as duas peças do braço que é apontado (veja osso()), feitas com 30 cm
  // de comprimento: o braço, mais grosso, e o antebraço, que afina
  modelos.braco = buildGeometry(() => {
    noStroke();
    fill(245, 245, 240);
    model(membroComForma(30, FORMA_DO_BRACO));
  });
  modelos.antebraco = buildGeometry(() => {
    noStroke();
    fill(245, 245, 240);
    model(membroComForma(30, FORMA_DO_ANTEBRACO));
  });
  // a vassoura do epílogo: as cerdas encostando no chão (na origem), a base
  // de madeira e o cabo subindo, ao longo de -y
  modelos.vassoura = buildGeometry(() => {
    noStroke();
    fill(150, 110, 60);
    push(); translate(0, -67, 0); cylinder(1.3, 122, 8, 1); pop();
    fill(60, 45, 35);
    push(); translate(0, -8.5, 0); box(32, 5, 7); pop();
    fill(190, 160, 90);
    push(); translate(0, -3, 0); box(31, 6, 5); pop();
  });
  modelos.mao = buildGeometry(() => luva([232, 190, 160]));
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
    completarUVs(g);
    lista.push({ malha: g, centro, pontas: amostrar(g.vertices, 30) });
  }
  return lista;
}

function mesaRedonda(comVela = true) {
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
  if (comVela) {
    push(); translate(0, -79, 0); vela(); pop();
  }
}

// a vela no castiçal, com a base do castiçal na origem
function vela() {
  fill(170, 140, 80);
  push(); translate(0, -0.8, 0); cylinder(3.2, 1.6, 12, 1); pop();
  fill(240, 232, 210);
  push(); translate(0, -6, 0); cylinder(1.4, 10, 8, 1); pop();
  fill(30);
  push(); translate(0, -11.6, 0); cylinder(0.15, 1.2, 4, 1); pop();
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
// -----------------------------------------------------------------------
// Modelagem dos personagens
//
// Os corpos são feitos num "torno": anéis empilhados ao longo do eixo y,
// cada um com um raio, como o copo e a taça (revolucao()), mas com a seção
// oval (mais larga que funda, como um tronco de verdade) e com o perfil
// escrito de cima para baixo em y. Assim o tronco tem cintura, peito e
// ombros caindo, e os braços e as pernas afinam até o pulso e o tornozelo,
// em vez de serem cilindros retos com tampa chata.
// -----------------------------------------------------------------------

// perfil: [[y, r], ...]; r = 0 vira um ponto só (um polo, que fecha a
// ponta). A seção é uma elipse com raios r·largura (em x) e r·fundura (em
// z); o ângulo 0 aponta para +z, a frente.
function torno(perfil, n = 16, largura = 1, fundura = 1) {
  const g = new p5.Geometry();
  const aneis = perfil.map(([y, r]) => {
    if (r === 0) {
      g.vertices.push(createVector(0, y, 0));
      return [g.vertices.length - 1];
    }
    const anel = [];
    for (let i = 0; i < n; i++) {
      const a = TWO_PI * i / n;
      anel.push(g.vertices.length);
      g.vertices.push(createVector(r * largura * Math.sin(a), y, r * fundura * Math.cos(a)));
    }
    return anel;
  });
  costurar(g, aneis, n);
  return g;
}

// Liga anéis vizinhos com triângulos (dois por quadradinho, ou um leque
// quando um dos anéis é um polo) e acerta o lado de fora das faces.
function costurar(g, aneis, n) {
  for (let j = 0; j < aneis.length - 1; j++) {
    const A = aneis[j], B = aneis[j + 1];
    for (let i = 0; i < n; i++) {
      const i1 = (i + 1) % n;
      if (A.length === 1) g.faces.push([A[0], B[i], B[i1]]);
      else if (B.length === 1) g.faces.push([A[i], B[0], A[i1]]);
      else g.faces.push([A[i], B[i], B[i1]], [A[i], B[i1], A[i1]]);
    }
  }
  // A normal de uma face lateral, pelo produto vetorial, tem de apontar para
  // longe do eixo; se apontar para dentro, todas as faces estão do avesso.
  const meio = aneis.findIndex(a => a.length > 1);
  const [a, b, c] = g.faces[meio * n];
  // (o nome não pode ser nf nem normal: são funções do p5, e o FES reclama)
  const perpendicular = p5.Vector.sub(g.vertices[b], g.vertices[a]).cross(p5.Vector.sub(g.vertices[c], g.vertices[a]));
  const centro = p5.Vector.add(g.vertices[a], g.vertices[b]).add(g.vertices[c]).div(3);
  if (perpendicular.dot(createVector(centro.x, 0, centro.z)) < 0) g.faces = g.faces.map(([x, y, z]) => [x, z, y]);
  g.computeNormals();
  completarUVs(g);
}

// Um membro (braço, perna) de comprimento L ao longo de +y, com raio r0 em
// cima e r1 embaixo, um pouco mais grosso no primeiro terço (o músculo,
// 'bojo') e com as duas pontas arredondadas (meias esferas), para a junta
// com a peça seguinte ficar redonda.
function membro(L, r0, r1, bojo = 0) {
  const perfil = [];
  for (let k = 0; k <= 3; k++) {
    const b = HALF_PI * k / 3;
    perfil.push([-r0 * Math.cos(b), r0 * Math.sin(b)]);
  }
  for (let k = 1; k <= 6; k++) {
    const s = k / 6;
    perfil.push([L * s, lerp(r0, r1, s) + bojo * Math.sin(PI * min(1, s * 1.5))]);
  }
  for (let k = 1; k <= 3; k++) {
    const b = HALF_PI * k / 3;
    perfil.push([L + r1 * Math.sin(b), r1 * Math.cos(b)]);
  }
  perfil[perfil.length - 1][1] = 0;
  perfil[0][1] = 0;
  return torno(perfil, 12);
}

// Um braço com forma de braço. 'aneis' é a lista [s, r] ao longo do
// comprimento (s de 0 a 1), e as pontas são meias esferas com o raio do
// primeiro e do último anel. A seção é um pouco achatada (fundura 0,88),
// como um braço de verdade, que é mais largo de lado que de frente.
function membroComForma(L, aneis) {
  const r0 = aneis[0][1], r1 = aneis[aneis.length - 1][1];
  const perfil = [];
  for (let k = 0; k <= 3; k++) {
    const b = HALF_PI * k / 3;
    perfil.push([-r0 * Math.cos(b), k === 0 ? 0 : r0 * Math.sin(b)]);
  }
  for (const [sv, r] of aneis) perfil.push([L * sv, r]);
  for (let k = 1; k <= 3; k++) {
    const b = HALF_PI * k / 3;
    perfil.push([L + r1 * Math.sin(b), k === 3 ? 0 : r1 * Math.cos(b)]);
  }
  return torno(perfil, 14, 1, 0.88);
}

// O braço: o deltoide arredondado no ombro, o bíceps, e o cotovelo mais
// fino. O antebraço engrossa logo depois do cotovelo (os músculos do
// antebraço) e afina até o pulso, onde fica o punho da manga, um pouco
// mais largo.
const FORMA_DO_BRACO = [[0, 5.2], [0.12, 5.6], [0.3, 4.8], [0.5, 4.7], [0.75, 4.2], [0.92, 3.9], [1, 3.9]];
const FORMA_DO_ANTEBRACO = [[0, 3.9], [0.15, 4.3], [0.35, 4.1], [0.7, 3.4], [0.84, 3.05], [0.86, 3.6], [0.97, 3.6], [1, 3.0]];

// Uma mão em forma de luva, ao longo de +y a partir do pulso: a palma
// achatada e o polegar de um lado.
function luva(pele) {
  noStroke();
  fill(pele);
  push(); translate(0, 4.5, 0); ellipsoid(3.3, 5, 1.9, 10, 8); pop();
  push(); translate(2.8, 2.8, 0.6); rotateZ(-0.6); ellipsoid(1.1, 2.6, 1.2, 8, 6); pop();
}

// Um sapato arredondado, com o tornozelo na origem e a ponta para +z
function sapatoRedondo(cor) {
  noStroke();
  fill(cor);
  push(); translate(0, -2.6, 4); ellipsoid(4.8, 2.8, 11, 12, 8); pop();
  fill(cor[0] * 0.6, cor[1] * 0.6, cor[2] * 0.6);
  push(); translate(0, -0.6, 4); ellipsoid(5, 0.9, 11.5, 12, 6); pop();
}

// O cabelo é uma casca por cima da cabeça (uma esfera de raio 11), que vai
// do alto até a linha do cabelo. Cada coluna da casca tem um ângulo θ em
// volta da cabeça (0 é a testa) e desce do topo até o ângulo 'linha(θ)',
// medido a partir do alto: alta na testa, acima das orelhas nos lados e
// baixa na nuca. A linha não é lisa: ela desce um pouco em pontas, as
// mechas (|sen(k·θ)|, que faz k arcos de pontas para baixo). A espessura
// também ondula em tufos e muda com o estilo:
// - 'curto': mais volume em cima e na frente, e uma risca de lado;
// - 'comprido': fino em cima, com uma franja em mechas, e uma cortina de
//   cabelo que cai atrás até os ombros (cortinaDeCabelo());
// - 'cacheado': grosso e cheio de calombos, as ondas de dois senos.
// Na última linha a casca encosta no couro cabeludo, para não ficar uma
// borda solta. Por cima vai uma textura de fios (texturaDeCabelo()): as
// coordenadas de textura são u = θ / 2π e v = do topo (0) até a linha (1),
// então os fios descem do alto da cabeça para as pontas. A coluna θ = 2π
// repete a θ = 0 com u = 1, senão a textura voltaria de 1 para 0 numa
// faixa só, espremida.
function cascaDeCabelo(estilo) {
  const g = new p5.Geometry();
  const n = 32, m = 10;
  const testa = estilo === 'curto' ? 0.21 : 0.17;
  const mechas = { curto: [10, 0.025], comprido: [9, 0.05], cacheado: [12, 0.04] }[estilo];
  const linha = (t) => PI * (0.5 - testa * Math.cos(t) + 0.05 * Math.cos(2 * t)
    + mechas[1] * Math.abs(Math.sin(mechas[0] * t / 2)) + (estilo === 'cacheado' ? 0.06 : 0));
  const grade = [];
  for (let j = 0; j <= m; j++) {
    const linhaDaGrade = [];
    for (let i = 0; i <= n; i++) {
      const t = TWO_PI * i / n;
      // (a primeira linha é um círculo minúsculo em volta do topo, e não um
      // ponto só, para nenhum triângulo ter dois vértices no mesmo lugar)
      const f = linha(t) * Math.max(j, 0.15) / m;
      const r = j === m ? 11.05 : 11 + espessuraDoCabelo(estilo, t, f, j / m);
      linhaDaGrade.push(g.vertices.length);
      g.vertices.push(createVector(r * Math.sin(f) * Math.sin(t), -r * Math.cos(f), r * Math.sin(f) * Math.cos(t)));
      g.uvs.push(i / n, j / m);
    }
    grade.push(linhaDaGrade);
  }
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const A = grade[j], B = grade[j + 1];
      g.faces.push([A[i], B[i], B[i + 1]], [A[i], B[i + 1], A[i + 1]]);
    }
  }
  g.computeNormals();
  return g;
}

function espessuraDoCabelo(estilo, t, f, s) {
  const frente = Math.max(0, Math.cos(t));
  // os tufos: a espessura sobe e desce um pouco em volta da cabeça
  const tufos = 1 + 0.18 * Math.sin(9 * t + 4 * f) * Math.sin(5 * f);
  if (estilo === 'curto') {
    // a risca: um sulco estreito em θ = 0,45, só na parte de cima
    const risca = 0.6 * Math.exp(-Math.pow((t - 0.45) / 0.07, 2)) * (s < 0.7 ? 1 : 0);
    return (0.8 + 1.5 * Math.pow(1 - s, 0.7) + 0.9 * frente * (1 - s)) * tufos - risca;
  }
  if (estilo === 'comprido') return (0.6 + 0.8 * (1 - s) + 0.7 * frente * Math.max(0, s - 0.5)) * tufos;
  return 1.6 + 2.4 * Math.pow(1 - s, 0.5) + 0.8 * Math.sin(7 * t) * Math.sin(5 * f + t);
}

// O cabelo comprido caindo atrás: um pedaço de cilindro que dá a volta por
// trás da cabeça (de um lado do rosto ao outro), da altura das orelhas até
// os ombros, abrindo um pouco para fora embaixo, com as pontas em mechas de
// comprimentos diferentes.
function cortinaDeCabelo() {
  const g = new p5.Geometry();
  const n = 24, m = 6;
  const grade = [];
  for (let j = 0; j <= m; j++) {
    const s = j / m;
    const linhaDaGrade = [];
    for (let i = 0; i <= n; i++) {
      const t = PI * 0.4 + PI * 1.2 * i / n;
      const r = 11.6 + 2.2 * s - 0.6 * Math.pow(s, 4);
      const comprimento = 24 * (1 - 0.12 * Math.abs(Math.sin(4.5 * t)));
      linhaDaGrade.push(g.vertices.length);
      g.vertices.push(createVector(r * Math.sin(t), -2 + comprimento * s, r * 0.95 * Math.cos(t)));
      g.uvs.push(i / n, 0.3 + 0.7 * s);
    }
    grade.push(linhaDaGrade);
  }
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const A = grade[j], B = grade[j + 1];
      g.faces.push([A[i], A[i + 1], B[i + 1]], [A[i], B[i + 1], B[i]]);
    }
  }
  g.computeNormals();
  return g;
}

// A textura dos fios, numa cor de cabelo: o fundo na cor, e centenas de
// fios, cada um uma linha que desce de cima para baixo ondulando um pouco,
// em tons um pouco mais claros ou mais escuros. No cacheado, os fios são
// arcos curtos, os cachos.
function texturaDeCabelo(cor, cacheado) {
  const g = tela();   // a tela compartilhada (veja tela()); usa só 128 x 128
  g.fill(cor[0], cor[1], cor[2]);
  g.rect(0, 0, 128, 128);
  g.noFill();
  for (let k = 0; k < (cacheado ? 260 : 420); k++) {
    const tom = 0.65 + 0.7 * Math.random();
    g.stroke(Math.min(255, cor[0] * tom + 12), Math.min(255, cor[1] * tom + 10), Math.min(255, cor[2] * tom + 8), 170);
    g.strokeWeight(0.7 + Math.random() * 0.9);
    const x = Math.random() * 128;
    if (cacheado) {
      const y = Math.random() * 128, r = 3 + Math.random() * 4, a = Math.random() * TWO_PI;
      g.arc(x, y, r * 2, r * 2, a, a + 2.5);
    } else {
      g.beginShape();
      for (let y = -4; y <= 132; y += 8) g.vertex(x + 2.5 * Math.sin(y * 0.05 + x), y);
      g.endShape();
    }
  }
  return g.get(0, 0, 128, 128);
}

// Desenha o cabelo (com a cabeça já no lugar, centro na origem)
function desenharCabelo(k) {
  const estilo = ESTILOS[k];
  noStroke();
  texture(texturas.cabelos[k]);
  model(modelos.cabelos[estilo]);
  if (estilo === 'comprido') model(modelos.cortina);
  fill(255);
}

// As orelhas, dos dois lados da cabeça (centro na origem)
function orelhas(pele) {
  fill(pele[0] * 0.95, pele[1] * 0.9, pele[2] * 0.9);
  for (const lado of [-1, 1]) {
    push(); translate(lado * 10.7, 1.2, -0.8); rotateY(lado * 0.3); ellipsoid(1.4, 3.1, 2.3, 8, 6); pop();
  }
}

// O tronco de um cliente, com o quadril na origem e a frente para +z: um
// torno da cintura até o pescoço, com o peito mais largo e os ombros
// caindo, a calça embaixo, os ombros arredondados e a gola.
function troncoDeCliente(k) {
  noStroke();
  fill(ROUPAS[k]);
  model(torno([[-50, 0], [-48.5, 5.5], [-46, 10], [-43, 15.6], [-38, 17.4], [-30, 17], [-20, 15.4],
    [-10, 14.4], [-2, 15], [0, 0]], 18, 1, 0.66));
  for (const x of [-17.5, 17.5]) {
    push(); translate(x, -40.5, -0.5); sphere(4.3, 10, 8); pop();
  }
  // a calça: o quadril, um pouco mais largo que a cintura
  fill(50, 54, 70);
  model(torno([[-4, 0], [-3, 14.6], [2, 15.6], [6, 13], [8, 0]], 18, 1, 0.7));
  // a gola: uma faixa em volta do pescoço, num tom mais escuro da roupa
  fill(ROUPAS[k][0] * 0.75, ROUPAS[k][1] * 0.75, ROUPAS[k][2] * 0.75);
  model(torno([[-51.5, 5.4], [-49.5, 6.6], [-47.5, 7]], 14, 1, 0.9));
  // o pescoço
  fill(PELES[k]);
  model(torno([[-58, 4.4], [-48, 4.6]], 10));
}

// A aparência de cada cliente, na ordem de OCUPADAS: a cor da roupa, o tom
// da pele e o cabelo (o corte e a cor). Quem divide a mesa é diferente,
// e as cores que se repetem ficam em mesas longe uma da outra.
const PELE = [[238, 200, 172], [222, 172, 136], [186, 130, 92], [140, 92, 62], [98, 62, 42], [74, 46, 33]];
const COR_DE_CABELO = { preto: [22, 18, 18], castanho: [52, 34, 26], claro: [108, 64, 36], loiro: [192, 152, 92], grisalho: [150, 148, 144], ruivo: [132, 62, 32] };
const ROUPA = {
  azul: [60, 92, 150], vinho: [150, 60, 74], verde: [80, 125, 90], mostarda: [196, 160, 70],
  roxo: [112, 82, 140], creme: [226, 216, 196], grafite: [64, 66, 76], terracota: [186, 104, 70],
  petroleo: [64, 124, 136], rosa: [206, 132, 150], celeste: [130, 170, 204]
};
const CLIENTES = [
  ['mostarda', 4, 'cacheado', 'preto'], ['azul', 1, 'comprido', 'claro'],
  ['terracota', 2, 'curto', 'preto'], ['creme', 5, 'comprido', 'preto'],
  ['grafite', 0, 'curto', 'grisalho'], ['rosa', 3, 'cacheado', 'castanho'],
  ['petroleo', 4, 'curto', 'preto'], ['roxo', 1, 'comprido', 'ruivo'],
  ['celeste', 2, 'cacheado', 'preto'], ['vinho', 0, 'comprido', 'loiro'],
  ['verde', 5, 'curto', 'preto'], ['terracota', 2, 'comprido', 'castanho'],
  ['azul', 3, 'curto', 'castanho'], ['petroleo', 1, 'cacheado', 'claro'],
  ['roxo', 4, 'comprido', 'preto'], ['celeste', 0, 'curto', 'claro']
];
// o garçom entra no fim da lista, só por causa do cabelo
const GARCOM_CABELO = CLIENTES.length;
const ROUPAS = CLIENTES.map(c => ROUPA[c[0]]);
const PELES = CLIENTES.map(c => PELE[c[1]]);
const ESTILOS = CLIENTES.map(c => c[2]).concat(['curto']);
const CABELOS = CLIENTES.map(c => COR_DE_CABELO[c[3]]).concat([COR_DE_CABELO.castanho]);

// Um cliente sentado, olhando para +z, sem a cabeça e sem os braços: eles
// são peças à parte (cabeca() e bracoSentado()), porque se mexem quando
// ele reage.
function pessoa(k) {
  noStroke();
  // o tronco, com o quadril a 52 cm do chão e 4 cm para trás
  push(); translate(0, -52, -4); troncoDeCliente(k); pop();
  // as pernas dobradas: a coxa para a frente (rotateX(HALF_PI) leva o +y do
  // membro para +z), a canela para baixo, e o sapato
  for (const x of [-8, 8]) {
    fill(50, 54, 70);
    push(); translate(x, -52, -2); rotateX(HALF_PI); model(modelos.coxaCliente); pop();
    push(); translate(x, -52, 26); model(modelos.canelaCliente); pop();
    push(); translate(x, -5, 26); sapatoRedondo([28, 24, 22]); pop();
  }
}
// Um braço de quem está sentado, pendurado do ombro (a origem) para +y: a
// manga e a mão. Quem desenha gira o braço no ombro.
function bracoSentado(k) {
  noStroke();
  fill(ROUPAS[k]);
  model(modelos.bracoSupCliente);
}

// O antebraço do cliente, do cotovelo para +y, com a mão no fim
function antebracoCliente(k) {
  noStroke();
  fill(ROUPAS[k]);
  model(modelos.antebracoCliente);
  // a mão fica um pouco para o lado da palma (-z), como a mão de verdade
  // fica abaixo do meio do punho: com o antebraço deitado, ela encosta na
  // mesa junto com ele
  push(); translate(0, 24, -1.2); luva(PELES[k]); pop();
}
// A cabeça, com o centro na origem e o rosto para +z: o cabelo muda de um
// tipo de cliente para outro (o segundo tem um coque atrás).
function cabeca(k, expressao) {
  noStroke();
  fill(PELES[k]);
  sphere(11, 16, 12);
  orelhas(PELES[k]);
  rosto(0, 0, 0, 11, expressao, PELES[k]);
}// Um rosto sobre uma cabeça esférica de centro (cx, cy, cz) e raio r,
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
    // cansado: os olhos meio fechados, uma fenda baixa
    else if (expressao === 'cansado') { translate(0, 0.5, 0); box(2.6, 0.9, 0.9); }
    else sphere(arregalado ? 1.75 : 1.25, 8, 6);
    pop();
    // sobrancelhas: sobem no susto, tortas para dentro no choque
    push();
    translate(ponto(lado * 3.8, arregalado ? -7.4 : -5.8, 0.2));
    // (no cansado as pontas de fora caem, como em quem está desanimado)
    rotateZ(lado * (expressao === 'choque' ? -0.35 : expressao === 'confiante' ? 0.12 : expressao === 'cansado' ? 0.3 : 0));
    box(3.4, 0.7, 0.8);
    pop();
  }
  if (arregalado) {
    // boca aberta em "o"
    push(); translate(ponto(0, 6, 0.3)); ellipsoid(1.8, expressao === 'choque' ? 2.6 : 2, 0.8, 8, 6); pop();
  } else {
    // sorriso: uma curva que sobe nas pontas
    // (no cansado a boca é reta, caindo um pouco nas pontas)
    const curva = expressao === 'orgulho' ? 0.22 : expressao === 'confiante' ? 0.13 : expressao === 'cansado' ? -0.05 : 0.04;
    const largura = expressao === 'orgulho' ? 4 : 3;
    // (pontinhos bem juntos, que se encostam e formam uma linha)
    for (let i = -8; i <= 8; i++) {
      const x = i / 8 * largura;
      push(); translate(ponto(x, 5.6 - curva * x * x, 0.2)); sphere(0.42, 6, 4); pop();
    }
  }
}

// o garçom, olhando para +z, com os pés em y = 0; as pernas e o braço
// direito são desenhados à parte, porque se mexem
function corpoGarcom() {
  noStroke();
  // a calça, do quadril até a cintura
  fill(30, 30, 34);
  model(torno([[-80, 0], [-82, 13], [-86, 16], [-94, 16.4], [-99, 15.6], [-100, 0]], 18, 1, 0.7));
  // A camisa: o tronco no torno, com cintura, peito e ombros caindo.
  const camisa = [[-97, 0], [-98, 15.2], [-106, 15.2], [-118, 16.8], [-130, 18.4], [-138, 18.2],
    [-143, 16.5], [-147, 12], [-149, 7], [-151, 5.2]];
  fill(245, 245, 240);
  model(torno(camisa, 20, 1, 0.66));
  // O colete por cima, um pouco maior, com a abertura em V na frente: cada
  // coluna sobe até uma altura diferente, mais baixa quanto mais perto do
  // meio da frente (o ângulo 0).
  fill(25, 25, 30);
  model(colete(camisa));
  // três botões no meio do colete
  fill(70, 70, 76);
  for (const y of [-101, -108, -115]) {
    push(); translate(0, y, raioNoPerfil(camisa, y) * 0.66 * 1.05 + 0.4); sphere(0.9, 6, 4); pop();
  }
  // os ombros, arredondados
  fill(245, 245, 240);
  for (const x of [-19.5, 19.5]) {
    push(); translate(x, -139, 0); sphere(4.6, 12, 10); pop();
  }
  // a gola da camisa: duas pontas brancas na frente do pescoço
  for (const lado of [-1, 1]) {
    push(); translate(lado * 3.2, -147.5, 7.4); rotateZ(lado * 0.5); rotateX(-0.5); ellipsoid(3.2, 1.6, 0.8, 8, 6); pop();
  }
  // a gravata borboleta: duas asas e o nó, logo abaixo da gola
  fill(150, 20, 30);
  for (const lado of [-1, 1]) {
    push(); translate(lado * 3.1, -145.6, 8.4); rotateZ(lado * 0.15); ellipsoid(3, 1.7, 0.9, 10, 6); pop();
  }
  push(); translate(0, -145.6, 9); sphere(1.2, 8, 6); pop();
  // pescoço, cabeça, orelhas e cabelo
  fill(232, 190, 160);
  model(torno([[-160, 5], [-148, 5.4]], 12));
}

// a cabeça do garçom (no mesmo lugar do corpo: centro em y = -166, z = 1),
// à parte do corpo para poder virar (garcom.olhar)
function cabecaDoGarcom() {
  noStroke();
  fill(232, 190, 160);
  push(); translate(0, -166, 1);
  sphere(11, 18, 14);
  orelhas([232, 190, 160]);
  pop();
}

// o raio do perfil de um torno numa altura y (interpolando entre anéis)
function raioNoPerfil(perfil, y) {
  for (let i = 0; i < perfil.length - 1; i++) {
    const [y0, r0] = perfil[i], [y1, r1] = perfil[i + 1];
    if ((y - y0) * (y - y1) <= 0) return y0 === y1 ? r0 : lerp(r0, r1, (y - y0) / (y1 - y0));
  }
  return 0;
}

// O colete: uma grade de colunas (ângulo em volta do corpo) e linhas (da
// cintura até o alto do colete naquela coluna), 5% maior que a camisa (e
// que a calça, na altura da cintura).
function colete(camisa) {
  const g = new p5.Geometry();
  const n = 24, m = 8;
  const aneis = [];
  for (let j = 0; j <= m; j++) {
    const anel = [];
    for (let i = 0; i < n; i++) {
      const a = TWO_PI * i / n;
      // o alto do colete: -139 nas costas e nos lados, descendo até -121 no
      // meio da frente (o V)
      const topo = -139 + 18 * Math.pow(Math.max(0, Math.cos(a)), 6);
      // (de -91, já por cima da calça, para a camisa não aparecer embaixo)
      const y = lerp(-91, topo, j / m);
      const r = Math.max(raioNoPerfil(camisa, y), y > -99 ? 16.4 : 0) * 1.05 + 0.3;
      anel.push(g.vertices.length);
      g.vertices.push(createVector(r * Math.sin(a), y, r * 0.66 * Math.cos(a)));
    }
    aneis.push(anel);
  }
  costurar(g, aneis, n);
  return g;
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
  if (epilogo) {
    // as luzes do salão acesas: muito mais luz geral, e duas lâmpadas no
    // teto, de luz branca e um pouco quente
    ambientLight(118, 110, 102);
    directionalLight(120, 118, 115, 0.3, 1, -0.4);
    lightFalloff(1, 0.002, 0);
    pointLight(150, 140, 125, -250, -280, -420);
    pointLight(150, 140, 125, 0, -280, -100);
    return;
  }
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
  // Só o piso e as paredes repetem a textura. O modo de repetir vale para
  // tudo o que vem depois, inclusive para a cópia da tela que o filter()
  // usa no fim do quadro; e, onde o WebGL 2 não existe (o WebGL 1 só
  // repete texturas com lados em potência de 2), essa cópia ficaria
  // inválida e o filme inteiro sairia preto. Então ele volta ao normal.
  textureWrap(CLAMP);
  desenharDecoracao();

  mesas.forEach((m, i) => {
    push();
    if (epilogo && i === epilogo.mesa.i) {
      desenharMesaCaindo(m, epilogo.mesa);
      pop();
      push();
      desenharVelaCaindo(epilogo.mesa);
    } else {
      translate(m.x, 0, m.z);
      model(modelos.mesa);
    }
    pop();
  });
  // no epílogo as velas estão apagadas
  if (!epilogo) desenharChamas();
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
  // (pisa: os passinhos de quem gira parado, como se andasse a essa velocidade)
  const tam = min(1, max(abs(g.vel), g.pisa || 0) / 60);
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
  // no suspiro o peito sobe um pouco antes de afundar
  if (epilogo) translate(0, -2 * max(0, epilogo.suspiro), 0);
  translate(0, -90, 0);
  rotateX(-CURVA_REVERENCIA * g.reverencia);
  rotateZ(ginga);
  translate(0, 90, 0);
  model(modelos.corpoGarcom);
  // a cabeça gira em volta do pescoço (garcom.olhar)
  push();
  translate(0, -158, 1);
  rotateY(g.olhar || 0);
  translate(0, 158, -1);
  model(modelos.cabecaGarcom);
  model(modelos.rostos[g.expressao]);
  translate(0, -166, 1);
  desenharCabelo(GARCOM_CABELO);   // o garçom tem o cabelo curto e castanho
  pop();
  if (epilogo) {
    // no epílogo os dois braços seguram a vassoura (desenharVassoura())
    pop();
    pop();
    desenharVassoura();
    return;
  }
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

  const { ombro, cotovelo, mao, palma } = bracoDireito(sobe);
  osso(ombro, cotovelo);
  osso(cotovelo, mao, modelos.antebraco);
  maoEntre(mao, palma);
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
  // O meio da palma fica embaixo da bandeja, encostando nela (a palma tem
  // 1,9 cm de meia espessura e a bandeja 1,2 cm), um pouco antes do centro,
  // na direção do corpo: assim o braço tem um tamanho normal.
  const palma = p5.Vector.sub(b.pos, b.normal.copy().mult(3.3)).sub(b.eFrente.copy().mult(MAO_ANTES_DO_CENTRO));
  // O pulso fica embaixo e atrás da palma: a mão dobra para cima no pulso
  // para apoiar a bandeja. O antebraço vai do cotovelo até o pulso.
  const mao = p5.Vector.sub(palma, b.normal.copy().mult(2.6)).sub(b.eFrente.copy().mult(4));
  const polo = p5.Vector.sub(b.pos, b.eFrente.copy().mult(RAIO_BANDEJA + 6 + 22 * g.reverencia + 16 * g.puxao))
    .sub(b.normal.copy().mult(16 + 12 * g.puxao))
    .add(b.eDir.copy().mult(5));
  // Esse ponto diz para que lado o cotovelo dobra, mas não onde ele fica:
  // o braço e o antebraço têm tamanho fixo (BRACO_SUP e BRACO_ANTE), senão
  // eles esticariam e encolheriam conforme a bandeja anda. Com os dois
  // tamanhos fixos, o cotovelo só pode estar num círculo em volta da reta
  // ombro-mão, de distância d. Pelo teorema de Pitágoras nos dois
  // triângulos retângulos que o cotovelo forma com essa reta, o centro do
  // círculo fica a a = (L1² - L2² + d²) / (2d) do ombro, e o raio é
  // raiz(L1² - a²).
  const L1 = BRACO_SUP, L2 = BRACO_ANTE;
  const reta = p5.Vector.sub(mao, ombro);
  const d = constrain(reta.mag(), abs(L1 - L2) + 0.01, L1 + L2 - 0.01);
  const eixo = reta.copy().normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const centro = p5.Vector.add(ombro, eixo.copy().mult(a));
  const raio = sqrt(max(0, L1 * L1 - a * a));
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
  // (mao é o pulso, a ponta do antebraço; palma é o meio da mão)
  return { ombro, cotovelo, mao, palma };
}

// O quanto falta para o braço encostar na bandeja, um disco de raio
// RAIO_BANDEJA e 1,2 cm de espessura. O braço afina do ombro até o pulso
// (os raios de RAIOS_DO_BRACO, nas pontas de cada osso). Para alguns pontos
// de cada osso: h é a altura em relação à face de cima, ao longo da
// normal, e 'radial' a distância ao eixo da bandeja; só os pontos que estão
// sobre o disco contam.
const RAIOS_DO_BRACO = [[5.6, 3.9], [4.3, 3.6]];
function folgaDoBraco(ombro, cotovelo, mao) {
  const b = bandeja;
  let pior = 1e9;
  [[ombro, cotovelo], [cotovelo, mao]].forEach(([p, q], k) => {
    for (let i = 0; i <= 10; i++) {
      const raio = lerp(RAIOS_DO_BRACO[k][0], RAIOS_DO_BRACO[k][1], i / 10);
      const rel = p5.Vector.lerp(p, q, i / 10).sub(b.pos);
      const h = rel.dot(b.normal);
      const radial = sqrt(max(0, rel.magSq() - h * h));
      if (radial < RAIO_BANDEJA + raio) pior = min(pior, h > 0 ? h - raio : -h - 1.2 - raio);
    }
  });
  return pior;
}

function osso(a, b, modelo = modelos.braco) {
  const d = p5.Vector.sub(b, a);
  const comp = d.mag();
  push();
  translate(a.x, a.y, a.z);
  // gira +y até a direção d: primeiro em volta de y, depois inclina
  rotateY(atan2(d.x, d.z));
  rotateX(Math.acos(constrain(d.y / comp, -1, 1)));
  scale(1, comp / 30, 1);
  model(modelo);
  pop();
}

// A mão no pulso, apontando na direção do antebraço (do cotovelo para o
// pulso)
function maoNaPonta(cotovelo, pulso) {
  maoEntre(pulso, p5.Vector.add(pulso, p5.Vector.sub(pulso, cotovelo)));
}

// A mão saindo do pulso na direção de um ponto, com as mesmas duas
// rotações de osso()
function maoEntre(pulso, direcao) {
  const d = p5.Vector.sub(direcao, pulso);
  push();
  translate(pulso.x, pulso.y, pulso.z);
  rotateY(atan2(d.x, d.z));
  rotateX(Math.acos(constrain(d.y / d.mag(), -1, 1)));
  model(modelos.mao);
  pop();
}

function desenharBandeja() {
  if (epilogo) return;   // no epílogo ele está com a vassoura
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
  specularMaterial(0);
  for (const s of sujeira) {
    push();
    translate(s.p.x, -0.2, s.p.z);
    rotateY(s.giro);
    model(s.modelo);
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
uniform float uHalo;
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
  cor += halo / 12.0 * 1.6 * vec3(1.0, 0.72, 0.42) * uHalo;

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
// A decoração das paredes
//
// Quadros (pintados aqui mesmo, pincelada por pincelada), arandelas de
// latão com globos acesos, um relógio e a lousa com o prato do dia.
//
// No filme o salão está à luz de velas, e a luz delas não chega lá em
// cima: quem ilumina as paredes são as arandelas. Só que o p5 aceita 5
// luzes pontuais, e as 5 já são das velas. Então a luz das arandelas é
// pintada: a decoração é desenhada sem luz (noLights), com as cores já
// escurecidas e aquecidas (LUZ_ARANDELA), e cada arandela deixa na parede
// uma mancha de luz que é somada à cor da parede (blendMode(ADD)). No
// epílogo as luzes do salão estão acesas, e a decoração recebe a luz
// normal da cena.
// -----------------------------------------------------------------------

// a cor da luz das arandelas: amarelada e fraca
const LUZ_ARANDELA = [0.66, 0.52, 0.36];
const OURO = [196, 152, 72];
const MADEIRA_ESCURA = [70, 44, 28];

// paredes: 0 a do fundo (z = -SALA_Z), 1 a da esquerda (x = -SALA_X),
// 2 a da direita (x = SALA_X) e 3 a da porta da cozinha (z = SALA_Z).
// Cada coisa fica numa parede, a uma distância do meio dela e a uma altura
// (o lambri vai até y = -125, então tudo fica acima disso).
// quadros: [parede, posição, altura, largura, altura do quadro, pintura]
const QUADROS = [
  [0, 10, -210, 100, 72, 0], [0, 340, -205, 64, 82, 3],
  [1, 300, -208, 92, 66, 1], [1, -180, -205, 64, 82, 2],
  [2, -240, -208, 92, 66, 0], [2, 230, -205, 64, 82, 3]
];
// arandelas: [parede, posição]
const ARANDELAS = [
  [0, -165], [0, 185],
  [1, 560], [1, 60], [1, -420],
  [2, -480], [2, 0], [2, 460],
  [3, 115], [3, -115]
];
const RELOGIO = [0, -330, -190];
const LOUSA = [3, 250, -190];

// leva a origem para um ponto da parede, com x ao longo dela, y para baixo
// e z saindo da parede para dentro do salão
function naParede(p, s, y) {
  const [x, z, a] = [[0, -SALA_Z, 0], [-SALA_X, 0, HALF_PI], [SALA_X, 0, -HALF_PI], [0, SALA_Z, PI]][p];
  translate(x, 0, z);
  rotateY(a);
  translate(s, y, 0);
}

// a cor de uma peça: no escuro já vem com a luz da arandela aplicada (e um
// fator de sombra, para as faces de uma moldura não ficarem todas iguais)
function tinta(c, sombra, escuro) {
  if (escuro) fill(c[0] * LUZ_ARANDELA[0] * sombra, c[1] * LUZ_ARANDELA[1] * sombra, c[2] * LUZ_ARANDELA[2] * sombra);
  else fill(c[0], c[1], c[2]);
}

function desenharDecoracao() {
  const escuro = !epilogo;
  push();
  if (escuro) noLights();
  for (const [p, s, y, w, h, k] of QUADROS) {
    push();
    naParede(p, s, y);
    quadro(escuro ? texturas.quadrosNoEscuro[k] : texturas.quadros[k], w, h, escuro);
    pop();
  }
  for (const [p, s] of ARANDELAS) {
    push();
    naParede(p, s, -192);
    arandela(escuro);
    pop();
  }
  push();
  naParede(RELOGIO[0], RELOGIO[1], RELOGIO[2]);
  relogioDeParede(escuro);
  pop();
  push();
  naParede(LOUSA[0], LOUSA[1], LOUSA[2]);
  lousa(escuro);
  pop();
  // por último, as manchas de luz das arandelas na parede (somadas)
  noLights();
  blendMode(ADD);
  texture(escuro ? texturas.brilho : texturas.brilhoFraco);
  for (const [p, s] of ARANDELAS) {
    push();
    naParede(p, s, -200);
    translate(0, 0, 0.4);
    plane(170, 210);
    pop();
  }
  blendMode(BLEND);
  pop();
}

function quadro(tex, w, h, escuro) {
  push();
  translate(0, 0, 1.5);
  texture(tex);
  plane(w, h);
  pop();
  // a moldura dourada: quatro réguas, a de cima mais clara e a de baixo
  // mais escura, como se a luz viesse de cima
  const e = 7, d = 3.5;
  const reguas = [
    [0, -(h + e) / 2, w + 2 * e, e, 1.15], [0, (h + e) / 2, w + 2 * e, e, 0.62],
    [-(w + e) / 2, 0, e, h, 0.92], [(w + e) / 2, 0, e, h, 0.8]
  ];
  for (const [x, y, bw, bh, s] of reguas) {
    push();
    translate(x, y, d / 2);
    tinta(OURO, s, escuro);
    box(bw, bh, d);
    pop();
  }
}

// a arandela: o espelho de latão na parede, um braço que sai dela, o
// copinho e o globo de vidro fosco aceso
function arandela(escuro) {
  const latao = [176, 136, 64];
  push();
  translate(0, 6, 0.8);
  tinta(latao, 0.9, escuro);
  ellipsoid(4.2, 7.5, 1.4, 12, 8);
  translate(0, 2, 5.5);
  tinta(latao, 0.75, escuro);
  box(1.8, 1.8, 11);
  translate(0, -3, 5.5);
  box(1.8, 6, 1.8);
  translate(0, -4, 0);
  tinta(latao, 1.1, escuro);
  cylinder(3.4, 3, 12, 1);
  pop();
  push();
  translate(0, -8, 12.8);
  if (escuro) {
    fill(255, 228, 176);
  } else {
    fill(255, 244, 224);
    emissiveMaterial(210, 190, 150);
  }
  sphere(6.5, 14, 10);
  emissiveMaterial(0, 0, 0);
  pop();
}

// As horas do relógio. O filme começa às nove da noite e o relógio anda
// com o tempo do filme (inclusive devagar, na câmera lenta); o epílogo é
// quase meia-noite.
function horaDoRelogio() {
  if (epilogo) return 23 * 3600 + 51 * 60 + 20 + (relogio - epilogo.relogio);
  return 21 * 3600 + 2 * 60 + relogio;
}

function relogioDeParede(escuro) {
  // a caixa de madeira e o mostrador
  push();
  translate(0, 0, 2);
  rotateX(HALF_PI);
  tinta(MADEIRA_ESCURA, 1, escuro);
  cylinder(25, 4, 28, 1);
  translate(0, 2.2, 0);
  tinta([236, 226, 200], 1, escuro);
  cylinder(21.5, 0.6, 28, 1);
  pop();
  // os doze tracinhos
  tinta([40, 34, 30], 1, escuro);
  for (let i = 0; i < 12; i++) {
    push();
    translate(0, 0, 4.7);
    rotateZ(i * TWO_PI / 12);
    translate(0, -17.5, 0);
    box(i % 3 === 0 ? 1.6 : 0.9, i % 3 === 0 ? 4.5 : 3, 0.4);
    pop();
  }
  // os ponteiros (rotateZ positivo gira no sentido horário, visto de frente)
  const h = horaDoRelogio();
  const ponteiros = [
    [(h / 3600) % 12 / 12, 10, 2.0, 4.9, [30, 26, 24]],
    [(h / 60) % 60 / 60, 15.5, 1.3, 5.1, [30, 26, 24]],
    [Math.floor(h % 60) / 60, 17, 0.5, 5.3, [170, 40, 34]]
  ];
  for (const [volta, comp, larg, z, cor] of ponteiros) {
    push();
    translate(0, 0, z);
    rotateZ(volta * TWO_PI);
    translate(0, -comp / 2 + 2, 0);
    tinta(cor, 1, escuro);
    box(larg, comp, 0.3);
    pop();
  }
  push();
  translate(0, 0, 5.4);
  tinta(OURO, 1, escuro);
  rotateX(HALF_PI);
  cylinder(1.4, 0.8, 10, 1);
  pop();
}

// a lousa do prato do dia, numa moldura de madeira
function lousa(escuro) {
  const w = 86, h = 64;
  push();
  translate(0, 0, 1.5);
  texture(escuro ? texturas.lousaNoEscuro : texturas.lousa);
  plane(w, h);
  pop();
  const e = 5, d = 3;
  const reguas = [
    [0, -(h + e) / 2, w + 2 * e, e, 1.1], [0, (h + e) / 2, w + 2 * e, e, 0.65],
    [-(w + e) / 2, 0, e, h, 0.9], [(w + e) / 2, 0, e, h, 0.8]
  ];
  for (const [x, y, bw, bh, s] of reguas) {
    push();
    translate(x, y, d / 2);
    tinta([120, 80, 48], s, escuro);
    box(bw, bh, d);
    pop();
  }
}

// --- as texturas da decoração -------------------------------------------

// A pintura de um quadro. Primeiro as formas lisas (céu, morros, mar,
// garrafa...), depois uma passada de pinceladas: em pontos sorteados, um
// traço curto com a cor que já estava ali, um pouco mais clara ou mais
// escura, o que dá a cara de tinta a óleo.
// Cada createGraphics pode abrir um contexto WebGL (no p5 2.0 abre), e o
// navegador só deixa uns 16 abertos: passando disso, o mais antigo, que é
// o da tela do filme, se perde. Então as pinturas são todas feitas numa
// tela só, e cada uma é guardada como imagem (get()).
let telaDePintura = null;
function tela() {
  if (!telaDePintura) {
    // a tela é lida muitas vezes (loadPixels e get), e o navegador pede que
    // isso seja avisado na hora de criar o contexto (willReadFrequently)
    const canvas = document.createElement('canvas');
    canvas.getContext('2d', { willReadFrequently: true });
    telaDePintura = createGraphics(256, 192, P2D, canvas);
    telaDePintura.pixelDensity(1);
  }
  const g = telaDePintura;
  g.clear();
  g.noStroke();
  g.noFill();
  return g;
}

function pintarQuadro(tema) {
  const L = 256, A = 192;
  const g = tela();
  randomSeed(40 + tema);
  const faixa = (de, ate, y0, y1) => {
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / (y1 - y0);
      g.fill(lerp(de[0], ate[0], t), lerp(de[1], ate[1], t), lerp(de[2], ate[2], t));
      g.rect(0, y, L, 1);
    }
  };
  const morro = (cor, base, amp, f, fase) => {
    g.fill(cor[0], cor[1], cor[2]);
    g.beginShape();
    g.vertex(0, A);
    for (let x = 0; x <= L; x += 4) {
      g.vertex(x, base - amp * (Math.sin(x * f + fase) * 0.7 + Math.sin(x * f * 2.7 + fase * 2) * 0.3));
    }
    g.vertex(L, A);
    g.endShape(CLOSE);
  };
  if (tema === 0) {
    // morros no fim de tarde, com ciprestes e uma casinha
    faixa([84, 104, 150], [244, 178, 112], 0, 120);
    g.fill(255, 226, 160);
    g.circle(184, 100, 34);
    morro([112, 122, 96], 112, 12, 0.02, 1);
    morro([88, 112, 62], 132, 14, 0.028, 4);
    g.fill(200, 150, 110);
    g.rect(70, 112, 22, 16);
    g.fill(170, 80, 54);
    g.triangle(66, 113, 81, 102, 96, 113);
    morro([62, 88, 44], 160, 16, 0.018, 2);
    g.fill(34, 54, 32);
    for (const [x, y, s] of [[40, 150, 1], [52, 154, 0.8], [210, 146, 1.1], [224, 150, 0.85], [110, 124, 0.6]]) {
      g.ellipse(x, y - 22 * s, 10 * s, 48 * s);
    }
  } else if (tema === 1) {
    // um barquinho no mar, com um rochedo ao longe
    faixa([120, 160, 196], [232, 220, 196], 0, 104);
    g.fill(130, 140, 150);
    g.beginShape();
    g.vertex(0, 104);
    g.vertex(0, 74);
    g.vertex(26, 70);
    g.vertex(50, 84);
    g.vertex(70, 104);
    g.endShape(CLOSE);
    faixa([70, 112, 140], [26, 60, 90], 104, A);
    g.fill(230, 236, 236, 160);
    for (let i = 0; i < 40; i++) g.rect(random(L), random(108, A), random(6, 18), 1.5);
    g.fill(92, 56, 38);
    g.quad(120, 140, 176, 140, 168, 150, 128, 150);
    g.fill(244, 238, 222);
    g.triangle(148, 138, 148, 92, 176, 136);
    g.triangle(146, 138, 146, 100, 126, 136);
    g.fill(70, 50, 40);
    g.rect(146.5, 90, 2, 50);
  } else if (tema === 2) {
    // natureza-morta: garrafa de vinho, uma tigela com frutas, limões
    faixa([66, 46, 34], [36, 24, 18], 0, 132);
    faixa([120, 78, 46], [84, 52, 30], 132, A);
    g.fill(150, 104, 64);
    g.rect(0, 132, L, 3);
    g.fill(34, 58, 40);
    g.rect(56, 62, 38, 80, 10);
    g.rect(68, 26, 14, 44, 3);
    g.fill(120, 30, 40);
    g.rect(67, 22, 16, 12, 2);
    g.fill(90, 130, 100, 150);
    g.rect(62, 70, 5, 60, 3);
    g.fill(200, 190, 170);
    g.arc(170, 124, 96, 50, 0, PI, CHORD);
    g.fill(110, 40, 70);
    for (let i = 0; i < 14; i++) g.circle(146 + random(26), 112 + random(12), 11);
    g.fill(200, 60, 40);
    g.circle(178, 112, 26);
    g.fill(236, 200, 60);
    g.ellipse(200, 116, 28, 20);
    g.ellipse(122, 150, 30, 20);
    g.ellipse(146, 156, 26, 18);
    g.fill(255, 250, 220, 140);
    g.circle(172, 106, 6);
  } else {
    // flores num vaso
    faixa([86, 100, 94], [48, 58, 54], 0, 150);
    faixa([96, 70, 52], [70, 50, 38], 150, A);
    g.fill(60, 104, 60);
    for (let i = 0; i < 16; i++) {
      g.push();
      g.translate(128 + random(-40, 40), 100 + random(-30, 30));
      g.rotate(random(TWO_PI));
      g.ellipse(0, 0, 8, 26);
      g.pop();
    }
    const cores = [[200, 50, 50], [240, 236, 224], [236, 190, 60], [210, 110, 140]];
    for (let i = 0; i < 13; i++) {
      const x = 128 + random(-46, 46), y = 76 + random(-34, 28);
      const c = random(cores);
      g.fill(c[0], c[1], c[2]);
      for (let k = 0; k < 6; k++) g.circle(x + 7 * Math.cos(k * TWO_PI / 6), y + 7 * Math.sin(k * TWO_PI / 6), 10);
      g.fill(120, 80, 30);
      g.circle(x, y, 6);
    }
    g.fill(70, 96, 130);
    g.beginShape();
    g.vertex(108, 118);
    g.vertex(148, 118);
    g.vertex(160, 150);
    g.vertex(150, 172);
    g.vertex(106, 172);
    g.vertex(96, 150);
    g.endShape(CLOSE);
    g.fill(130, 160, 190, 150);
    g.rect(108, 126, 5, 40, 2);
  }
  // as pinceladas
  g.loadPixels();
  const px = g.pixels.slice();
  for (let i = 0; i < 4200; i++) {
    const x = random(L), y = random(A);
    const k = 4 * (Math.floor(y) * L + Math.floor(x));
    const v = random(-16, 16);
    g.stroke(px[k] + v, px[k + 1] + v, px[k + 2] + v, 210);
    g.strokeWeight(random(1.5, 3.2));
    const ang = random(-0.7, 0.7), l = random(3, 8);
    g.line(x - l * Math.cos(ang) / 2, y - l * Math.sin(ang) / 2, x + l * Math.cos(ang) / 2, y + l * Math.sin(ang) / 2);
  }
  // o verniz velho escurece as bordas
  g.noFill();
  for (let i = 0; i < 18; i++) {
    g.stroke(20, 12, 6, 14);
    g.strokeWeight(2);
    g.rect(i, i, L - 2 * i, A - 2 * i);
  }
  return g.get();
}

// a mesma imagem, com as cores multiplicadas por uma luz
function comLuz(img, luz) {
  const e = createImage(img.width, img.height);
  img.loadPixels();
  e.loadPixels();
  for (let i = 0; i < e.pixels.length; i += 4) {
    e.pixels[i] = img.pixels[i] * luz[0];
    e.pixels[i + 1] = img.pixels[i + 1] * luz[1];
    e.pixels[i + 2] = img.pixels[i + 2] * luz[2];
    e.pixels[i + 3] = img.pixels[i + 3];
  }
  e.updatePixels();
  return e;
}

// a lousa: o texto em giz é escrito três vezes, um pouco deslocado e meio
// transparente, e depois salpicado de pontinhos da cor da lousa, que
// quebram o traço como o giz quebra
function criarTexturaLousa() {
  const g = tela();
  g.background(36, 44, 40);
  g.noStroke();
  randomSeed(77);
  for (let i = 0; i < 30; i++) {
    g.fill(255, 255, 255, 6);
    g.ellipse(random(256), random(192), random(30, 90), random(10, 30));
  }
  g.textAlign(CENTER, CENTER);
  g.textFont('Georgia');
  const giz = (texto, x, y, tam, cor, estilo) => {
    g.textSize(tam);
    g.textStyle(estilo);
    for (let k = 0; k < 3; k++) {
      g.fill(cor[0], cor[1], cor[2], 110);
      g.text(texto, x + random(-0.8, 0.8), y + random(-0.8, 0.8));
    }
  };
  giz('Prato do dia', 128, 36, 26, [236, 236, 226], ITALIC);
  g.stroke(236, 236, 226, 120);
  g.strokeWeight(1.5);
  g.line(70, 56, 186, 56);
  g.noStroke();
  giz('Espaguete', 128, 88, 32, [244, 244, 236], NORMAL);
  giz('ao sugo', 128, 120, 26, [244, 244, 236], ITALIC);
  giz('R$ 42', 128, 160, 30, [244, 222, 140], NORMAL);
  for (let i = 0; i < 2600; i++) {
    g.fill(36, 44, 40, 150);
    g.rect(random(256), random(192), 1, 1);
  }
  return g.get();
}

// a mancha de luz de uma arandela: forte em volta do globo, sumindo para
// as bordas (e um pouco mais alta que larga, porque o globo joga luz para
// cima e para baixo)
function criarTexturaBrilho(forca) {
  const g = createImage(128, 128);
  g.loadPixels();
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const dx = (x - 63.5) / 64, dy = (y - 63.5) / 64;
      const d = Math.sqrt(dx * dx + dy * dy);
      const f = forca * Math.pow(Math.max(0, 1 - d), 2.2);
      const k = 4 * (y * 128 + x);
      g.pixels[k] = 255 * f;
      g.pixels[k + 1] = 168 * f;
      g.pixels[k + 2] = 84 * f;
      g.pixels[k + 3] = 255;
    }
  }
  g.updatePixels();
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

// -----------------------------------------------------------------------
// A gravação do suspiro (veja somSuspiro()): 1,25 s, MP3 mono de 40 kbit/s,
// escrito em base64. As quebras de linha são ignoradas.
// -----------------------------------------------------------------------

const GRAVACAO_SUSPIRO = `
SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAANwAAGogA
CxAQFBQZGR0dIiYmKysvLzQ0OD09QkJGRktLT09UWFhdXWFhZmZqb29zc3h4fHyBgYWKio6Ok5OXl5yhoaWlqqqurrOzt7y8wMDF
xcnJztLS19fb2+Dg5OTp7e3y8vb2+/v/AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEUAAAAAAAABqI207ufQAAAAAAAAAAAAAA
AAAAAAAAAAAAAAAA//NUxAAAoAQAAVsAADrJBf+UR0xKiPOSP911Tmkkp8VR/us0wwCXP9lePBA3Awz8Dy3QN+J9EvvA0wIAk2Bo
QYFif/gCAg+gNqAYAAG+f/juAQACxwMZhkAMYf/4XDifyCBc+GWxph8f//4avGmRAY8UuKUNIYk///NUxGgrbCIAAZugAP//xwGg
yghQZAsCEgyBEywTglP/////HGoTuOeT5FxzyJkQKZExmComLIGY///////yoLIJxhxlgiAuM+gLLIObi5xzyJpAUDAUKqSuyySS
FQJDFvjfUICw5M7kjPNIyXqA6qywBaS1OkXR//NUxCUgeaZyWZnAAVWjy4hOqdqT6p8w0RFSpEmSxCCAmATjQZmWiR27uC6MfldN
y7LaRw4LjU9CpValda1N1Ka9L8qfsvzilW5ST+PK3bf388st5W+/zmW71ua/uO8Lvcf5e6XAuJ43twXUjttg7iTAMgScfxrl//NU
xA4baeaEX88YAsk4P9VNykVCtUicZ5pLxG+kOmXxwMIKFCqZcCCE2AdnOEIFORWCRbaQdRwO7n7FYzfXczTTz+ChOAtWY52Q23/H
wYQtFK7ZBB1Sx7AkQGShfqY1L1IawaaJE93AutjfWhBw3/QXJUnOLeAp//NUxAsaOd5wPsMEcJElQICDnDOIM0raFwPrUFOa+GiG
WiAStvRqCvp4jhneIAM50PR2zgbJY7J5SK5z5VRmWRyNn7fmw2U7nYivJY5GDoGick9io4PAnosAhsCVAALCyJ8mLO8mkB/++p0D
lbbaAJTpwIjsTxOr//NUxA0akcKUXmBfYEHceyWqHC2ahWOCy0SD9uz80WTjg4CIHi5ynU1OT4DszfscOHZLXGcckbPqS/9/SV/O
rF2dZfxwH4fSkXLOdghA/Gl5DjYzeBVWV3DY2dqZM4eVfn0YgSXd//nNZtX4oqjwZoLa7YjEPMnx//NUxA0ZqbaoAHnTZGCiHtTw
9ESW8DYEoUq5NPGmZWKlR5VaVw0uDZrR/lvWnqw7hxsPWNjW3kTDf/+aUGhQRS4QggVk0ZA2RLx3UDF/lDD88INqRFCwI5SoBv+5
P///////0yhzUk7nWjCv+0sTNmCIdiwW17t3//NUxBEZacbICmFTZB8UFs4NCotc51YcQsry3Y4lTZQcJxzpGt7W0OO8twK///jB
w2Dhc0l2AHiToCSUFGI5kIQXfbIobIGaSTewfEAWBJoQAaG/UGezP////b/zkuze3LWuaxgBckn7pS7H7pRzYGDT3as3M/yI//NU
xBYWu2b9fjBFPx6K0L2ox2wAdtZDORAEBQmD//8xn5fn2ebuU+UQARf+BTM2jCNuyN/nML9/6fp7/Sq+r6o7Ubw4U/4HJm4CAT9v
oajLqrEQxQA407Ngy2qtVQsmOQEsAD1fshodSysjrrk0TEYWT3MQMbxk//NUxCYXwWbl/kmEuE/74phnieVU5b/2kqhjiABwMWTQ
gKslD4OFHSwoHQD3zi7Q2eHgIx0o//+7R/Sh+PqIBF8jE4FIE7KjNngu+SvJxhyBOBE0oohAUPnZZAtNT7febcZclZ634FZN5rdn
+n5SD5sj021//pYg//NUxDIWqdryHjFFhGjWcr/7nud9WYqu69hdrkuEtMemGANaepr/6/Vv4vzkVUjGL4u9+1Nl4MDxukmaaSXf
iRaZOLIgczYMPx81Gt3F2pBshXjDWFcIiYcOkmubQ4ejA9K+qy3//jqsMzFByRyiJlvTPl9v5rX7//NUxEIXEerctEjNSHaJ7a//
aSvY5BatmlmR////kvpZRI75IzT6VY7AWUUAe7c7QzaPoFFy6FW0kZaH3ZJQQ2o2iUJRgojHryTAx+Luu5GDwzkoEnTL/0pdXRZS
zo/xRaO/RgrGPdLKQ1vUEEwCeSJQOta3Q3////NUxFAXegLqPkjE8H/5zhl3aZeXb51Z4PPW9ZAcC9qc/TtJolVzFeWTEjKRCuQZ
KlMQu3fDN9xFb4fIxSgVTEp9u9dWRwrtE8s7P/91UQgsSFdDHOLyq/SLVrJtZpPOLpQHQyxHv//ds6J79KNT+YCpUMyMcUqs//NU
xF0W4W7h9npEXIAMCYFcTog2CDi00pYiKBwPmROnJoSFUBVlqqtdRCFVE26nmsKnyx4xKbwMfNCptUpT//s3Zw4cIBGhJigid5G6
aItAyTladRULkjS3ff1//W/cj+g6C/4xX6r1RhLaebnJKES+M3XY1Fcy//NUxGwW8W7V9khHQL+wycolgpv+ZvKfNytLxi6d/juU
qX3Pa5fiMze3+uZQEQFEoRzEVwq4hMRobFTBBCb+ymtxMGgWSpthXt/U07lz2ZZ9gaeTSrc3X/uqjJAAhwk3SdlirNbwsWyYgG1J
2K5VkbK+d708GQNH//NUxHsXEXbxlkmEnh1HH4zAUrqGYs4pmqhgaJgG//0guQY3KMKJuU3FSwnSc3+8VoeOQBP///Q5nbFvMD3u
3dYjOJd6auEImj3ijRE7k1LEZKpIjDUydiZYnIUlEUIX5WQnZnsuDmoIxAJmiDb5RkTzFkLf/7sv//NUxIkVkWrePjBHZAQcBCk9
KRUPpd3/6gCGDt5JPUcvOoSIzr7t3++NejvJA5ldlmp5V9/Ez5R1VWAHADdJedIDAM+hEh+mE4CpeUTDfLnIYSYm5xNaoXZbBJYe
UbCKjo8kTqOKRD7lL/+0d0BAnUEm6J/3SY70//NUxJ0XmbrMzkiHSDHVMzV/VzjKJP3Xod+93UMUp3dEjOxd0FU9u6SDCiGBnl/t
FTfekB8iYzQBRgUkJ615Pykcner+IZKoIw1PI2sPkzamJpXmbWKGcszdf/UQcgIcwMr+/+l6PBBsO/iiIAdweW9n7Ws/RU/T//NU
xKkW2grNXjIFKNoaPBesGlnarvIuJJqytZkaVt6aS9GiJPsx9CXWyj+kVol4nE8CJVree2smdeM/IAo/I6Lcx3tqVx/b/+5AOYOh
8zMNUYdm/WRHMYcwn1fFQOSTIiYDBMpU+jSP/s9YqS+8lodfp0oPOUxs//NUxLgW2bbItkpEfHqiqpHEVdbrSLGyBLxiqxERgMZt
o+2jlroqs0PWFvSRCI7mCFHrBgFBUPtKGeDMEZX/73URRrov//VKixS/K/vfmdVarbmFzkKqGItE//+tD//XPqt/2nfnZS5E1qWc
CgZ5kdYEpVSdtQAr//NUxMcXKbrhlkmKlgbrPsXmR/sMKQeDUmhyVRSRTrKFwycTH33iZZpFiiYnHn10RrQpkyAgqq3Jpp++zQs1
G/L4rv7/YhmYA2CSh2jOvM/+cIjYo/o36naQ7Je17qrI53OQUP/+9jCTQ68c8tsUdWJh6skbKIcd//NUxNUZ24bhnkjK8n0vSCz3
MB5qAVWpsutJW5tbqsOqV2Iaw9I9UbMUIDCelyy/U0Bx7rlD9LU7hE/jtEHFdi5IdBRitOBgjuI/Jmv///tFQ48OR4+I+0v/yN3J
AZnsOQ5ZWgKyeVSKRWGMe0hSm4wsGJhfWr/7//NUxNgdolq1VmGLRB+4ZMLNw/bLNhN4lUNNVgUS2oQ5nVlT27ZbUU5klLiO8izE
TkmPyagrGiYY5jF+BxZRNUjwWwyG2EfPJBcru42xvP/+tTnOLCs53b3Sdwwumuj+zvQS6lczlYGgt9WuSmVAQs7UL9rf//f8//NU
xMwdMlLePmIHFsrM99nfdXK2ZXotKvCiYAQLbbzfdrW8VaobkUKcslzxILVFSEfHCQwvh64auOJSmMpFXZhuBWMOhtba1bO5OojO
Raqlncf6JH59rf/9ihgIikZokxD+01g+6sgcW9NwvaqE9UOXGwuuz//U//NUxMIbk3LRlkoE06sMiQGtc9Vthk2YH+XJMDSl4pW6
rZB6EBY6iYX3GYJIVzzLhCPHDYnREUZS+XBU4xPfKWnS7ANHWL0s+v63iqqw9HmIvfsyCoQSLI1UbRKfMQlKIN9IiU/9kD1x8IBy
OBYsQNuYv2u/hF8c//NUxL4Y4b7NnmGE1saCjnHmSNrdFIsqlRWS2pZKpgJAkhIzL23NV3bcywFMIn48ZRKGFkdqBRWZHlyabir7
3dImG44+l4Tu85IqLjvT/+qsEQEt0ft+QVK4kfJoqdjjpl704soCoCoC9H2/jProXddmLnHD3Q6I//NUxMUZChbI9kiHbmogrpdK
zSpUg+cOXHmISybCdYTEEBZQPyiyrSBlR+BbVNi7NQq1iWZ06tqZg1N0R68incyUtcrEp//IUrgx3E//1IcU95ogL1F5AKMHA1Da
abLaf//1Ht1/olysImzR86nbqqqqnA4z0ZMk//NUxMsYEa7JlnpKfkKZ7StjWFilgmdFGFhJjMGWk2r12equifqQnHU2UInRvw74
FG0mo7K0GH//+CAxNzmaRSoxz/d6KZimK7i9sTQi9Slh5+JqiB9rr2f//uLbB0t3yXuHHGXkkTfUULTslXIVqNIsXy5Q568R//NU
xNUYoZ6sFsMEXI4OL53WC2vYkja3QYLXNabjFGOxppQIIGY1h2u2hhQYMZq0//lkBkozRaxqq8f8XK8RJW/5ZRyRFeJEH+Vi0aQ/
+vGlrWEN9yRtk05ZdioGfUlDtZntz4pJAUQ5WC30PUUelQ+p4g5CwzqE//NUxN0YOb60FsJEfgqpCdI7iSntR+H5YamVWzO2YiA6
Qfi5J80+KB0JOPo8t9+zlEniTH3Z2aRVP+thATBwa1HwGOWaFAWO7mDWh1LxGnIIsrf9opWxCK6r6x4uIxhgiSMiiUvWTQlSILIr
9uuQIK+arO3PZl3Z//NUxOcYwb68/niQ9kTE2qtXYcgZdZR1Ngmrk9LHpv/RiwAOMjSp/OYWcidv+zTYIG6Paiau302QCU9pQllx
MEhjcUbqWzAjf/b9z7LN6aVngOyT721x9QFmUUjc1lkHgICAtnkjyvDouvHL58ps/A7Zql18fOHS//NUxO8dKbagPssKXCiZiPSr
gDO1DmdOyiAK75JXt5XNQVbR3NVjsyq5X7OY5lAQerfhNXM0SGxkdpVzOGIPfFbuTIDmlMNMZY2/l3fb8PZ8aRIu/3fznpuSERq5
PPpelY7mF0BijadjkEvDiCpO5bhZljys9T1b//NUxOUWWbaoPnmElBIEYplxwPNS2zPSii//2YYkjYMThEFyL9by7rY9Gbu+ttkV
yqGBgFJEJCgYA6nDxCQCL+gewVAZAcRFHNFwq0aEg6ZCLRKSIWW/xG8OjC+1nXlVkzzmSaL1kSIUUZG55NcHGslVqlcQZPyw//NU
xPYd+mq1nmFG/wAEhoAyo0GkKr9vKUzku5dsSb8I1a+9gjEtC5aCJjSIDVxxKiJwTDwMJwRHjazYDuYSBpYQAg84aULDHSqNIFTy
8rY6//2//3rjmVatW/VVLh6tT65jHeWYPwfyc2iSeoJYqr3NWEKOjN4n//NUxOkbwVaoPnmEnnhxKyM9iQoM8SbMqlc/u0idbj8K
N+wxtKqBNuUSEIGhmRU5/M1wo1TNJn9OGRXL+UYLAoIitPnsWtIynFhIO6gk5CiTCwaModRrPUO3mmoQK+65Oogl4434dkUBo840
s4kr7ce7KQpyVKhh//NUxOUXiMKcPsJYPEZ7OhMAsAR5sQAdheHWbH5p6tioKrM3sHS8cgFFpd20ZCrYusJCkO9VjCBNTlZ8VJra
oQnGXG1HDiiJ88DGxgmlkYuLq/+nZ7f5ooeN2NYL540yyitH+tsl2ub1GzD5c5YA54TYpb7QmhiR//NUxPEeehaUXnvGXLwOeZKd
JBX7pWUOhoaekhGpG+AgrcwCTrdyyNYvHmUJnDwgjBZJleE55T1X3VVVArnKIvIxMNcODZ50VkZ5xui/qH6lGb7hmzu9fIjzlijI
8wHECNRR1UanG3dbd/sfJ/J8f0b2lWjQqXeG//NUxOIX4MqUPnmYkEUB+X6rtm3RdPpR2M23+8upxODqZ/e7EKrEX0FoWt5KT6v5
/z7Py9tYt/uFM37fxmv6q7yoIDRc4TExkyAXC4IBpZ0SpOirHndPzLm8o65Gu+u66qwagsZrfT2UKhAlIlLJb9gXTBDRCSsy//NU
xO0bWbq1nnmGmmJHixe7UOYt//bMPqhPJK5bVA7Tyw4dwmfiwtlJl6MGMmJjN//P3X6HGpH7Hrw/VCd2DAdCCQqpWlisk27NzsTX
uwcWSIAKNOw87FGfdR7Fv2sTf2tlzBkZpdTsgRJGz0cEQb6pgD1lewCl//NUxOocCbK9vnpMXqMhqkuZx8LQEISzWcN3snRpGH13
5oUj8311Ib7Kw3LoMll/nOtm71Y4E5nV19WVNmdrgjARlcqferokmyTOdjM+olDYxE/DRVbq3e1CdGAtbkxkuxdoxCQQFw0qcnG7
tBQp6L3RbELWiMSc//NUxOQZujaxvmDFGgIkyOLOVVFptTLMBNsDgwB5wUttwUpysMViwzJKgQ9HrJqokq/dBxZkuUPZy9mj4cZ4
xFnf/LnYSeSh2gU+Z/zg7BFW1jWzLm//Qp2x1SV2Xf+bfmKDwN1L4H1WegZsIGgkVIzRSDiZiIgi//NUxOgbSkqINnmEugJVDjId
HBCYoYVQ68mjNNZFEkyGWIFo0OZNzc07CQcUv4XpqJduQ0wVz2aVprUmzrpUrByDs21++7SHz7cf8KnPNos3jIbWZmbEOxxJwzot
LbBYKqqaG7oQoAA+wBKBhY3KsLmBJ45RBLFl//NUxOUY8eZ0PsJGkKTQUWzFkgQ1OAqLLgZ0mapkqVwqleeZPUqcpymUW164k6L0
/tmAw1rc4huiEo13GwcUODfkbZs06XZnNSraEqxzCf5XLzMzdkCsMTFsTwzJAxoUNS2/o02FhYC0wOYG7DiDS4NywEiBDRlK//NU
xOwbcbpUAs6MXg0iBQVF0Eh3kI/CwkBLPfN0HcWCYe6TV3nj6wHikrTjEtnkNzpYSDg4Pjy2GHUlMsScXEzJ1C4sOQaAQWGLINEq
LSrBVAhEwRF9T/RHqh382QKhwSfOKYSrKgE2JcCjDKykMSICXaY8YUAl//NUxOka6hpUFtPGseIVAgWm687CEAsGsWiyxJqHwwFp
pI8EIraxEKZnKNPFJNcCMW53Q+o0NKdCIOWtLY1lwcI5xqjnAQNT4TYgpY9+z+t3///7P9Km7v+Zf84+jatBahwhGQWSEoBg4o35
DgBFRiVE2ICMgt0y//NUxOgXyR5MAssG6jaw87BWzI8F2k61oqaF+BhokyDJGSa4rileIWoz8LsdTEe600VeoaJQUgLS6Wzm9mZN
l60FF8el93Ydy+Z9IuxmzqFPU7qwAGzkw7oqbbn/2lK7GhCEAXlASw4vPrpDJVCtRRTNE5nVWB0P//NUxPMagYJMDNJG6G1hGJD6
zay2UMgybNmfWpUHGFXIUMLGc9W9+fFVh/BmVNC5oOA6kYbBuKPETy4kJQ41FXTe6nYj///03p297P/9FUxBTUUzLjEwMFUdXSSS
SJCqGhlSS8BKBQeXllzew67SVqeiA0FiW1lh//NUxPQakZo4AMvM6MSfsdIzWJwGyiJmU2tSZO9lhokr9KMtvvh8+tnc3ddPrMtv
N4i+72cNpzuY8lkhT6rNrtn/Ur/5XWncnZT/Z/Z1qnGmpUcOQZDYc/AakmFixjmBozSIQHWh8iGjgYanC7JICTWL+s1bWlYy//NU
xPQX2SZYHspGrN0V6uf46sLROm6L+uwz+NWZ/CNwFJ4gedHSzBCvBHUrpqeeut446MxCdeEAVGvNjGpBUAlQj4GCfoIyNFTKe/Kd
//7rLfX/X9rvOzVMQU1FMy4xMDBVVVVVVVVVVVVVVVVVnJIkRKE/LAGm//NUxPUYCYZYNsJMkhqUUV4bYDyXh08QYKY6DnOpaWOQ
jrGs5ZFIqzwJJ4jSos8CPXO99JGSFBZ6s9/T/u/6cV///1az3et2db/uO21PUkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqgK3
+uD1RQKkXOpuuQuM//NUxP8dOSIoBtYSWISlepGt4pk1JhqnSa1gqIS2iJYVNjTEkSqSwHzKyhRMEK5UkrqUBSz8j3uOqeVX/+h/
//jK1+e9t+GvR/hpyP/lqjABUsgYiIGVsxxbQMppqRWYgC3DV+PcxVVujAyzKCUykzKDLxDA5mBo//NUxOAS6JJEFnpMpgVDVMpD
ashkyXKSNe9NJZywryxmap4d1EYdvOFSRaqidRJxRGK2VEr5xIlsyzgtkcdGZYlBIls+q75Rx6dI1BW/+V//Z///K/9T6irt5Yqi
qkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqq//NUxOQT0LIoFsJGqKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NU
xP8eYXnMAN5MXKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//NUxJQAAANIAAAAAKqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqq
`;

// -----------------------------------------------------------------------
// A primeira gravação de vidro (veja somQuebra()): "glass breaking", de
// 21100306, Freesound (freesound.org/s/595440), Creative Commons 0 (domínio
// público). Trecho de 2 s a partir da batida, em mono, com o fim suavizado,
// em MP3 de 64 kbit/s, escrito em base64.
// -----------------------------------------------------------------------

const GRAVACAO_VIDRO_1 = `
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
Gpn5ZP8dHmxcskkqioew8DeQhux0tO9JRTZg41rjjqQ9s0yWxOVFJhZ09y7Yj9+1v//7WMTsgFEd8xhGvR4J9D2jaKGi2C6YvO8b
a3nfuHS7pzLWtjnzfxUxXTr5c+Oqq+9zXJ/HHU1xyfc5lpUxApHekfQzZ6LiQXOpQzmgsjP3IC40b29tFQ0fFxW9dxHxK2k3VpaV
zS11zzVVFrXw3zXxU3vesHVtxw0tQrRDKJIcpgXhAIx4hKMNupoajVXOkH1zNVfEsywpZFKOq2uTtve4b/j6i5Z157TvaueI+F0d
VniNuYuo7nuOIji+WOvzk5tD5yFywL4cIVJpj7W+5RKzm7iABAFSiTok2SoYY8DLIWKZ5FmDQ4akt1PfJFiopYJvnNSWZE9mxU1O
N83zaGm1qGAiQeWSaWJDzDUv2epRu+admvHGRW0q2t0WJnD1tP/7WMTvAVB5+RQihQvaH79h1PCtuKq7rHlTCXBRds7fNJDVxDLF
NdqmvBVJyl5NS1N16x8/TfrUe0SmzNv8WgtIwOA7DRyrLJM6fxDTZc3h73USAUc/bfMU7VXY3DktVjKQZuHSqqpMeesMKgqzayrD
wokv/6qxv4pfrt5exr+aEnBSWmo+rlngluTJs80ijj+qee81WsAgEFWRSr/vlP803K7bpqMy1kc/nP/8fK3/zn8/4z4bLUS375iv
/9NSnHmtma+eUWqdmTUf5kkJAJEAo/9tfvNbPec/ZKfIKRoMDIcjt////6r8sthkZMsllllkqGX//////y2fxQwMHLLLLY5GrBQQ
IGhl///yyWf///rLZYrBQwMGEdDJlksv///7WMTugFCd7wykIVfKJkKgFIGh+f/8qWZ2dpo0oouLh2dmvNyjTgMsq4dnYsuLzf//
/s07O8XmzRpRRcWzs5RViVWP0EpMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqv/7WMTsg5F6GvYDDNGJy8HWSCGa8aqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqTEFNRTMuMTAwqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qv/7WMR6A8AAAaQAAAAgAAA0gAAABKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==
`;

// -----------------------------------------------------------------------
// A segunda gravação de vidro: "Hard Glass Break 3", de elevatorfan2020,
// Freesound (freesound.org/s/861044), licença Creative Commons Atribuição-
// NãoComercial 4.0 (creativecommons.org/licenses/by-nc/4.0). Alterações:
// convertida para mono, com o fim suavizado, em MP3 de 64 kbit/s, escrita
// em base64.
// -----------------------------------------------------------------------

const GRAVACAO_VIDRO_2 = `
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
QBkQp1tUY5feak0o7HKpqKjm7m1ZFv/1T/9ev/1T80wfDrmp6wUAgKzLexbHS2+tts30RPqy/kRqK/0qvc5HQv3TWbfpdi5563rS
XRuVLXZL//tYxKgADX29JUGlXgFFIGS0Ea7gIYQLliHsEyvvyhVg4lfDef8BPMiWAqlRVDhj75YGxjiyLrmCUrH3so2LDJ1aA7mZ
U0kqkltY09ksWUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVCAATOAoYUBEz2qqv1fUj2VVL/il3/6uwEKCkBFs3/qTHVLAbDJrFVlWD
X8lc6rNbarkSpVibMvoVGkCNgmKukinOKo4WO5MBSKCerXa5pmZm9dmZmUqr2v/5puxpsbN7axTXF01x6r68/98TtwUc//tYxM6A
TMG9FyElXEGXIGGUVL+IFHDSTR3f6xGK5PNlG/lP/+K+UFsDLQlMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tYxL0D0Lmm8qGlHEgAADSA
AAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
`;

// -----------------------------------------------------------------------
// O lápis riscando a conta (veja somCaneta()): 0,73 s, MP3 mono de 64 kbit/s,
// em base64, recortado de "pencil write words", de trtlet (Freesound).
// -----------------------------------------------------------------------

const GRAVACAO_LAPIS_RISCO = `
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
Muek2klbFBeGmThRLSFzCwELuEVanmwKOAz9bgKCgs01PiIOlCqgaHZIqm1l2RMqu6fdTMrv/16lNaSTbfX1Bo8owoIeLRCCYESg
HQz/+1LErQAKEGF55iRqwTyZ7rTBifidQllwzsZMrNuSfJZdzWqJKiNYFBZpoGoqoLNGR55AiDlrAoxoUDSQ0meZNqTzor4U4s//
9R6s79f7ldmrpE7a20xQSDIei2CQ8lVwGokpAbLzRBK9WzkszQElCsxkzN/tIrjKQo7qUiqFXXjEZ5L8Lm35NDDMHVER4CHUCVJX
GezPTu5eVaIt6agLHH0qAAJFONEAFCBI3U1lOcUeAUcOCiyLkc3o/vwrhWVnCsFAaDs6VW4SigVCQ86REf/7UsS7AAoweWOmGG5B
UA0qdPSJWGsadlnLLLbfLeV/JewY6/+R+MDvK210XJlllpeTKGCg0cjLKTI1llv+ahgYNA8aBkKA4a4qRMtpAQLCMyZtMi3oAoUE
hp/FfSEmTILC4ZdFRYWFhZuBRUl/+L0gIWpMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//tSxMYACchJR4YkbMFMlad0Zgw4qqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+1LE0wIIjFkfRhhDgRyOG4AQDFCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq
qqqqqqqqqqqqqqqqqg==
`;

// -----------------------------------------------------------------------
// O lápis escrevendo "acho que não": 1,17 s, do mesmo jeito e da mesma
// gravação.
// -----------------------------------------------------------------------

const GRAVACAO_LAPIS_ESCRITA = `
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
n+Kw8QyopkjbxcAeFA3FAjF9DCq4/uDgg0WD0vRu//tSxKkAEm1Xazj3gAFKGXC/nlAC8sVRQPWFoex6nD2jTjGDJorLYssNDrjZ
65ciCWlmeALBxMrAirP//+DLqBoeWRBUQoAqmjTpbVV1eERTQiSMSQCQhWB0spCsZE0EU2Rg0SCIRAVSz4E2JP0xe94ZnMqW7qrL
N/Cl5V+pSGsz1X6tfyzSo/dr/y///////o+rLR5Zh2WYK7XfsRpY0QQABJBE4TjExYaHM0IhcUmD4iInkKKUlUKTXBY8Ih4KqEpl
oMjAoHUzwacC1SCpVLL/+1LElAAKDM1thhhNAUwQ7TzBDgAhBUq4RO8S7lgr/5b/4lUDQiHHiwGNN0waX+GlAF5FhRAOJGwS84cR
IhKYvgdiaJTsLpWHcltTlVXqyNkZglodOxKoKoCRIO5IRAaFQEWfDTxEWKyQUHnRKNPBJ8geyr2r//1ALPCYkst1pAkCxGmhBEZk
NNCMiMqf////87TCRmRqmZF/3///yNWsjkZMoYGDBB0dLLY5GrKCBUDV//WCaalMQU1FMy4xMDBVVVVVVVVVVVVVVVVVVVVVVf/7
UsSgAAn5X1vmJEdBPwao+GekSFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxK4ACdhVIyMwyoDcL9gI
EA/RVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV
VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=
`;