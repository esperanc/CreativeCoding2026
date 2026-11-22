/*
  ================================================================
  PANORAMA · FASE 2: A VIDA
  ================================================================
  Em 1888, Victor Meirelles e o belga Henri Langerock pintaram o
  "Panorama do Rio de Janeiro": uma tela circular de 360°, vista do
  alto do Morro de Santo Antônio numa tarde de abril, montada dentro
  de uma rotunda. O público subia a uma plataforma no centro e ficava
  cercado pela cidade. O panorama foi exibido em Bruxelas (1888), em
  Paris (1889) e no Rio (a partir de 1891). A tela se perdeu.

  Na fase 1, a baía de Guanabara era pintada por código, aos poucos.
  Na fase 2, a pintura ganha vida e tempo:

  - O CÉU É CALCULADO. Sol, lua e estrelas estão nas posições reais
    para o Rio de Janeiro na tarde de 26 de abril de 1888, e o
    relógio anda: o sol se põe atrás da Tijuca, a lua quase cheia
    nasce sobre Niterói e risca a água de prata, o Cruzeiro do Sul e
    a Via Láctea giram em torno do polo sul celeste. As nuvens
    passam e mudam de cor com a hora.
  - A LUZ DA TELA MUDA com a hora: tarde dourada, poente, crepúsculo
    azul, noite. Com o escuro acendem-se as janelas, os lampiões a
    gás do cais (em onda, de uma ponta à outra) e as luzes de
    Niterói, refletidas na água.
  - A BAÍA SE MOVE: barcas a vapor de rodas cruzam para Niterói com
    fumaça e esteira, faluas bordejam, botes a remo, um vapor entra
    pela barra. Gaivotas em bando seguem os barcos; urubus sobem nas
    térmicas dos morros; tesourões planam alto; vaga-lumes nos morros.
  - O LARGO DA CARIOCA, ao pé do morro, com o chafariz de 35 bicas:
    gente que atravessa, aguadeiros em fila nas bicas, bondes puxados
    por burros que param no ponto (e às vezes empacam), tílburis,
    pombos que levantam voo quando o bonde passa, um cachorro que
    corre atrás dele e, ao anoitecer, o acendedor de lampiões.
  - O FOLHETO (tecla F): a "chave para o visitante", à maneira de
    1891, com a ortografia da época, a silhueta numerada do
    horizonte e um dedo que mostra para onde você olha.

  ----------------------------------------------------------------
  INTERAÇÃO
  ----------------------------------------------------------------
  - Arrastar (ou ← →) gira a vista; arrastar na vertical (ou ↑ ↓)
    olha para o céu ou debruça no parapeito; a roda aproxima.
  - B: binóculo (segue o mouse).   F: folheto.   L: legendas.
  - T: velocidade do tempo.   [ ]: uma hora para trás/frente.
  - S: som (mar, sinos das horas, gaivotas, sineta do bonde).
  - Clique sem arrastar (ou P) apressa o pintor.   R: outra pintura.
  - Espaço: giro automático.   H: ajuda.
  - No celular: arrastar gira e inclina, a pinça aproxima, e botões de
    latão no parapeito fazem o papel das teclas (folheto, binóculo,
    tempo, +1 hora, som, nomes, ajuda). Em pé, a janela fica mais alta.

  ----------------------------------------------------------------
  TÉCNICAS (novas nesta fase)
  ----------------------------------------------------------------
  - A pintura da terra fica num buffer com o céu transparente. A
    cada quadro, o pedaço visível é copiado para um canvas de palco,
    multiplicado pela cor da hora (globalCompositeOperation
    "multiply"), recortado de novo pela transparência da pintura
    ("destination-in") e coberto por uma névoa ("source-atop").
  - O céu é um pequeno canvas de 360 × 100 recalculado pixel a pixel
    (ImageData) quando a hora muda: gradiente que depende da altura
    do sol, brilho em volta dele, o arco rosado oposto ao poente e o
    clarão da lua.
  - Posições do sol e da lua pelas fórmulas de baixa precisão do
    Astronomical Almanac; estrelas por ascensão reta e declinação,
    convertidas para altura e azimute com o tempo sideral local.
  - Agentes com regras simples: bando (separação, alinhamento,
    coesão) nas gaivotas e pombos; busca de alvo com desvio nas
    pessoas; fila nas bicas; máquinas de estados nos bondes, barcas
    e no acendedor. Tudo é desenhado com o drawingContext nativo,
    com as cores já tingidas pela hora.
  - O binóculo é uma segunda câmera: a mesma função que desenha a
    cena é chamada de novo, com outro campo de visão, recortada em
    dois círculos.
  ================================================================
*/

// ---------------------------------------------------------------
// A TELA
// ---------------------------------------------------------------
const PX = 15;                 // pixels por grau
const LARG = 360 * PX;         // 5400
const ALTURA = 1100;
const HORIZ = 640;             // linha do horizonte na tela
const Y_CEU0 = -460;           // o zênite fica acima da tela pintada: o céu continua
const EXAG = 1.8;              // exagero vertical, como faziam os pintores
const SOL = { az: 282, el: 13 };   // a luz pintada: fim de tarde de abril

// o lugar e a data do céu
const LAT = -22.906;           // Morro de Santo Antônio
const LON = -43.178;
const DATA0 = { ano: 1888, mes: 4, dia: 26 };
const HORA0 = 16.5;
const RITMOS = [0, 1.5, 8, 40];          // minutos de relógio por segundo
const NOMES_RITMO = ["parado", "devagar", "depressa", "muito depressa"];

const FONTE = "'IM Fell English', Georgia, 'Times New Roman', serif";
const FONTE_SC = "'IM Fell English SC', 'IM Fell English', Georgia, serif";
const FONTE_TITULO = "'Abril Fatface', 'IM Fell English', Georgia, serif";
const FONTE_CORPO = "'Old Standard TT', 'IM Fell English', Georgia, serif";
const URL_FONTES = "https://fonts.googleapis.com/css2?family=Abril+Fatface&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&family=Old+Standard+TT:ital,wght@0,400;0,700;1,400&display=swap";

// cores
const BRUMA = [236, 223, 198];
const OURO = [255, 206, 140];
const PAREDES = [[240, 234, 218], [230, 210, 172], [218, 184, 160], [204, 200, 190], [238, 222, 192], [196, 174, 152], [226, 196, 140]];
const TELHAS = [[160, 82, 58], [176, 98, 66], [140, 72, 52], [190, 114, 76], [150, 90, 70]];

// os marcos: nome de hoje (legendas) e nome de 1891 (folheto)
const MARCOS = [
  { az: 4, nome: "Mosteiro de São Bento", antigo: "Mosteiro de S. Bento", nota: "", camada: 2 },
  { az: 22, nome: "Serra dos Órgãos · Dedo de Deus", antigo: "Serra dos Orgãos", nota: "e o Dedo de Deus, nos dias claros", camada: 0 },
  { az: 27, nome: "Largo da Carioca e o chafariz (demolido em 1926)", antigo: "Largo da Carioca", nota: "e o seu chafariz de 35 bicas", camada: 3 },
  { az: 31, nome: "Ilha das Cobras", antigo: "Ilha das Cobras", nota: "arsenal e fortaleza", camada: 3 },
  { az: 88, nome: "Niterói", antigo: "Nictheroy", nota: "ligada á Capital pelas barcas a vapor", camada: 1 },
  { az: 102, nome: "Morro do Castelo, arrasado em 1922", antigo: "Morro do Castello", nota: "berço da cidade", camada: 2 },
  { az: 110, nome: "Villegagnon", antigo: "Fortaleza de Villegaignon", nota: "", camada: 3 },
  { az: 130, nome: "Entrada da baía", antigo: "A Barra", nota: "entrada da bahia", camada: 1 },
  { az: 157, nome: "Pão de Açúcar", antigo: "Pão d'Assucar", nota: "", camada: 1 },
  { az: 170, nome: "Outeiro da Glória", antigo: "Outeiro da Gloria", nota: "", camada: 2 },
  { az: 197, nome: "Arcos da Lapa", antigo: "Arcos da Carioca", nota: "o aqueducto que traz as aguas ao chafariz", camada: 3 },
  { az: 211, nome: "Corcovado, ainda sem o Cristo (1931)", antigo: "Corcovado", nota: "com a sua estrada de ferro", camada: 1 },
  { az: 222, nome: "Santa Teresa", antigo: "Santa Thereza", nota: "", camada: 2 },
  { az: 254, nome: "Maciço da Tijuca", antigo: "Tijuca", nota: "", camada: 1 },
  { az: 330, nome: "Morro da Providência", antigo: "Morro da Providencia", nota: "", camada: 2 },
  { az: 357, nome: "Candelária", antigo: "Egreja da Candelaria", nota: "", camada: 3 }
];

// ---------------------------------------------------------------
// ESTADO
// ---------------------------------------------------------------
let pano;                       // a tela de 360° (a terra; o céu fica transparente)
let grao;                       // ladrilho de grão de tela
let tarefas = [], proxima = 0;
let pincelX = 0;                // onde o pintor está
let pressa = false;
let semente = 0;
let vista = { az: 150, fov: 62, vel: 0, centroY: HORIZ, incl: 0, inclAlvo: 0 };
let girar = true, legendas = false, folheto = false, binoculo = false, ajuda = false;
let ultimoToque = -1e9, arrastou = false;
let arrasto = null;             // o dedo (ou o mouse) que gira a vista
let pinca = null;               // distância entre dois dedos, na pinça
let toque = false;              // tela de toque: mostra os botões no parapeito
let botaoApertado = null;
let perfis = [];                // topo (y) de cada plano, por coluna de 3 px
let marcosY = {};
let costa = new Float32Array(360);   // onde a terra distante encontra a água, por grau
let pronto = false, prontoEm = 0;     // a pintura terminou: a vida começa
let PD = 1;                     // densidade de pixels do canvas principal
let relogio = { dia: 0, hora: HORA0, ritmo: 1, salto: false };
let tempo = 0;                  // segundos de vida (tempo real)
let camPrincipal = null;
let mx = 0, my = 0;             // mouse

// ================================================================
// SETUP / DRAW
// ================================================================
function setup() {
  createElement("link").attribute("rel", "stylesheet").attribute("href", URL_FONTES);
  toque = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  const [cw, ch] = tamanhoDaTela();
  createCanvas(cw, ch);
  PD = pixelDensity();
  pano = createGraphics(LARG, ALTURA);
  pano.pixelDensity(1);
  grao = criarGrao(270);
  criarRecursos();
  carregarFontes();
  novaPintura();
}

function windowResized() {
  const [cw, ch] = tamanhoDaTela();
  resizeCanvas(cw, ch);
  PD = pixelDensity();
  ajustarPalco();
  folhetoCanvas = null;
}

function draw() {
  const dt = Math.min(deltaTime, 60) / 1000;
  tempo += dt;
  // a lente do binóculo segue o mouse; no celular, só enquanto o dedo arrasta
  if (!toque || arrasto) { mx = mouseX; my = mouseY; }
  pintarUmPouco();
  avancarRelogio(dt);
  calcularAstros();
  calcularTinta();
  atualizarNuvens(dt);
  atualizarVista(dt);
  if (pronto) atualizarVida(dt);
  atualizarSom(dt);

  background(20, 17, 14);
  camPrincipal = cameraDe(vista.az, vista.fov, vista.centroY, 0, 0, width, height);
  desenharCena(drawingContext, camPrincipal, false);
  desenharMoldura();
  if (legendas) desenharLegendas(camPrincipal);
  if (binoculo && !folheto) desenharBinoculo();
  if (folheto) desenharFolheto();
  if (ajuda) desenharAjuda();
  if (toque) desenharBotoes();
  relogio.salto = false;       // um salto do relógio vale por um quadro
}

// a janela da rotunda: quadrada; num celular em pé, mais alta que larga
function tamanhoDaTela() {
  const w = windowWidth, h = windowHeight;
  if (h > w * 1.15) return [w, Math.round(Math.min(h, w * 1.75))];
  const lado = Math.min(w, h);
  return [lado, lado];
}

// o campo de visão mais largo que ainda cabe, do zênite ao pé da tela
function fovMaximo() {
  return Math.min(72, (ALTURA - Y_CEU0) * 0.8 * width / height / PX);
}

// o elemento <canvas> de um p5.Graphics
function elementoDe(g) {
  return g.elt || g.canvas || (g._renderer && (g._renderer.canvas || g._renderer.elt));
}

// ================================================================
// A CÂMERA: um pedaço da tela de 360° posto num retângulo da janela
// ================================================================
function cameraDe(az, fov, centroY, x, y, w, h) {
  const sw = fov * PX;
  const sh = Math.min(ALTURA - Y_CEU0, sw * h / w);
  const sy = Math.min(Math.max(centroY - sh / 2, Y_CEU0), ALTURA - sh);
  return { az, fov, sw, sh, sy, x, y, w, h, E: w / sw };
}

// coordenadas da tela de 360° → janela
function telaX(cam, xp) {
  return cam.x + (difAz(xp / PX, cam.az) * PX + cam.sw / 2) * cam.E;
}
function telaY(cam, yp) {
  return cam.y + (yp - cam.sy) * cam.E;
}
function noCampo(cam, xp, margem) {
  return Math.abs(difAz(xp / PX, cam.az) * PX) < cam.sw / 2 + margem;
}

// janela → tela de 360°
function azDaJanela(cam, x) {
  return ((cam.az + ((x - cam.x) / cam.E - cam.sw / 2) / PX) % 360 + 360) % 360;
}
function yDaJanela(cam, y) {
  return cam.sy + (y - cam.y) / cam.E;
}

// ================================================================
// A VISTA
// ================================================================
function atualizarVista(dt) {
  const pintandoAinda = proxima < tarefas.length;
  if (keyIsDown(LEFT_ARROW)) { vista.az -= 40 * dt; ultimoToque = millis(); }
  if (keyIsDown(RIGHT_ARROW)) { vista.az += 40 * dt; ultimoToque = millis(); }
  if (keyIsDown(UP_ARROW)) { vista.inclAlvo = Math.max(-1, vista.inclAlvo - 1.2 * dt); ultimoToque = millis(); }
  if (keyIsDown(DOWN_ARROW)) { vista.inclAlvo = Math.min(1, vista.inclAlvo + 1.2 * dt); ultimoToque = millis(); }
  const parado = millis() - ultimoToque > 4000 && !arrasto && !folheto;
  if (parado && pintandoAinda) {
    // acompanha o pincel
    const alvo = pincelX / PX;
    vista.az += difAz(alvo, vista.az) * Math.min(1, dt * 1.2);
  } else if (parado && girar) {
    vista.az += 2.2 * dt;
  }
  vista.az += vista.vel * dt;
  vista.vel *= Math.pow(0.08, dt);
  vista.az = ((vista.az % 360) + 360) % 360;

  // inclinação: -1 olha o céu, 0 o horizonte, 1 debruça sobre o parapeito
  vista.incl += (vista.inclAlvo - vista.incl) * Math.min(1, dt * 5);
  vista.fov = Math.min(vista.fov, fovMaximo());
  const sh = Math.min(ALTURA - Y_CEU0, vista.fov * PX * height / width);
  const meio = HORIZ + 10, alto = Y_CEU0 + sh / 2, baixo = ALTURA - sh / 2;
  vista.centroY = vista.incl < 0 ? meio + (alto - meio) * -vista.incl : meio + (baixo - meio) * vista.incl;
}

// ================================================================
// INTERAÇÃO
// ================================================================
// No p5.js 2, mouse e dedo chegam pelos mesmos eventos (pointer events).
// Cada evento traz o pointerId: só o primeiro dedo gira a vista; com dois
// dedos na tela, a distância entre eles aproxima e afasta (pinça).
function dedosNaTela() {
  return (typeof touches !== "undefined" && touches) ? touches : [];
}

function mousePressed(e) {
  if (e && e.pointerType === "touch" && !toque) { toque = true; folhetoCanvas = null; }
  const b = toque ? botaoEm(mouseX, mouseY) : null;
  if (b) { botaoApertado = b; return false; }
  if (folheto) { cliqueNoFolheto(mouseX, mouseY); return false; }
  if (!arrasto || dedosNaTela().length <= 1) {
    arrasto = { id: e ? e.pointerId : 0, x: mouseX, y: mouseY, x0: mouseX, y0: mouseY };
    arrastou = false;
  }
  ultimoToque = millis();
  return false;
}

function mouseDragged(e) {
  if (!arrasto || folheto) return false;
  const id = e ? e.pointerId : 0;
  const dedos = dedosNaTela();
  if (dedos.length >= 2) {
    const d = Math.hypot(dedos[0].x - dedos[1].x, dedos[0].y - dedos[1].y);
    if (pinca) vista.fov = limitar(vista.fov * pinca / Math.max(1, d), 26, fovMaximo());
    pinca = d;
    arrastou = true;
    if (id === arrasto.id) { arrasto.x = mouseX; arrasto.y = mouseY; }
    ultimoToque = millis();
    return false;
  }
  pinca = null;
  if (id !== arrasto.id) return false;
  const dx = mouseX - arrasto.x, dy = mouseY - arrasto.y;
  arrasto.x = mouseX;
  arrasto.y = mouseY;
  if (Math.hypot(mouseX - arrasto.x0, mouseY - arrasto.y0) > 6) arrastou = true;
  ultimoToque = millis();
  if (binoculo && toque) return false;         // com o binóculo, o dedo leva a lente
  const d = dx * vista.fov / width;
  vista.az -= d;
  vista.vel = limitar(-d / Math.max(0.016, deltaTime / 1000), -120, 120);
  vista.inclAlvo = limitar(vista.inclAlvo - dy * 2.2 / height, -1, 1);
  return false;
}

function mouseReleased(e) {
  const id = e ? e.pointerId : 0;
  if (botaoApertado) {
    // o botão age ao soltar: no celular, só aí o navegador libera o som
    if (botaoEm(mouseX, mouseY) === botaoApertado) botaoApertado.acao();
    botaoApertado = null;
    return false;
  }
  if (arrasto && id === arrasto.id) {
    if (!arrastou && proxima < tarefas.length) pressa = true;
    arrasto = null;
  }
  if (dedosNaTela().length < 2) pinca = null;
  ultimoToque = millis();
  return false;
}

function mouseWheel(e) {
  vista.fov = limitar(vista.fov * (1 + e.delta * 0.001), 26, fovMaximo());
  ultimoToque = millis();
  return false;
}

function keyPressed() {
  const k = String(key).toLowerCase();
  if (k === "l") legendas = !legendas;
  if (k === "f") { folheto = !folheto; ajuda = false; }
  if (k === "b") binoculo = !binoculo;
  if (k === "h") ajuda = !ajuda;
  if (k === "r") novaPintura();
  if (k === "p") pressa = true;
  if (k === " ") girar = !girar;
  if (k === "t") relogio.ritmo = (relogio.ritmo + 1) % RITMOS.length;
  if (k === "]") pularHora(1);
  if (k === "[") pularHora(-1);
  if (k === "s") alternarSom();
  if (keyCode === ESCAPE) { folheto = false; ajuda = false; binoculo = false; }
  if (k === " " || keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW || keyCode === UP_ARROW || keyCode === DOWN_ARROW) return false;
}

// ================================================================
// O RELÓGIO
// ================================================================
function avancarRelogio(dt) {
  if (!pronto) return;                       // o relógio espera o pintor
  const antes = relogio.hora;
  relogio.hora += RITMOS[relogio.ritmo] * dt / 60;
  normalizarRelogio();
  if (RITMOS[relogio.ritmo] <= 8 && Math.floor(antes) !== Math.floor(relogio.hora)) {
    tocarHoras(Math.floor(relogio.hora));
  }
}

function pularHora(d) {
  relogio.hora += d;
  normalizarRelogio();
  relogio.salto = true;
  ultimoToque = millis();
}

function normalizarRelogio() {
  while (relogio.hora >= 24) { relogio.hora -= 24; relogio.dia++; }
  while (relogio.hora < 0) { relogio.hora += 24; relogio.dia--; }
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// data e hora por extenso, como no relógio de bolso
function dataDoRelogio() {
  const d = new Date(Date.UTC(DATA0.ano, DATA0.mes - 1, DATA0.dia + relogio.dia));
  return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

function horaPorExtenso() {
  const h = Math.floor(relogio.hora), m = Math.floor((relogio.hora - h) * 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const parte = h < 5 ? "da madrugada" : h < 12 ? "da manhã" : h < 18 ? "da tarde" : "da noite";
  return `${h12}h${String(m).padStart(2, "0")} ${parte}`;
}

// ================================================================
// UTILIDADES
// ================================================================
function difAz(a, b) {
  return ((a - b + 540) % 360) - 180;
}

// ruído lido num círculo: fecha sem emenda em 0° = 360°
function rc(az, escala, k) {
  const t = az * Math.PI / 180;
  return noise(semente + k * 17 + escala * Math.cos(t), semente + k * 31 + escala * Math.sin(t));
}

function gauss(d, w) {
  return Math.exp(-(d * d) / (2 * w * w));
}

function suave(x, a, b) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function limitar(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function interp(a, b, t) {
  return a + (b - a) * t;
}

function misturar(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function rnd(a, b) {
  return a + Math.random() * (b - a);
}

function rndG() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

function escolha(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function rgba(c, a) {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
}

function rad(g) {
  return g * Math.PI / 180;
}

// ================================================================
// O PINTOR: tarefas pequenas, executadas um pouco a cada quadro
// ================================================================
function pintarUmPouco() {
  const limite = pressa ? 40 : 9;
  const t0 = performance.now();
  while (proxima < tarefas.length && performance.now() - t0 < limite) {
    tarefas[proxima]();
    proxima++;
  }
  if (proxima >= tarefas.length) {
    pressa = false;
    if (!pronto && tarefas.length > 0) {
      pronto = true;
      prontoEm = tempo;
      organizarLuzes();
      criarVida();
    }
  }
}

function novaPintura() {
  semente = random(1000);
  noiseSeed(floor(random(1e6)));
  tarefas = [];
  proxima = 0;
  pressa = false;
  pronto = false;
  luzes = [];
  lampioesLargo = [];
  relogio.hora = HORA0;
  relogio.dia = 0;
  limparVida();
  planejarPerfis();
  const g = pano;

  tarefas.push(() => g.clear());
  planejarMontanhas(g, 0);
  planejarAgua(g);
  planejarMontanhas(g, 1);
  planejarIlhas(g);
  planejarNavios(g, 0, 0.55);
  planejarMontanhas(g, 2);
  planejarCidade(g);
  planejarMarcos(g);
  planejarNavios(g, 0.55, 1);
  planejarLuzesDistantes();
  planejarAcabamento(g);
}

// ================================================================
// GEOGRAFIA: elevação (em graus) de cada plano, por azimute
// ================================================================
// uma superelipse: lados íngremes e topo arredondado (o Pão de Açúcar)
function domo(d, meia, alt, expoente) {
  const t = Math.abs(d) / meia;
  return t >= 1 ? 0 : alt * Math.pow(1 - Math.pow(t, expoente), 0.55);
}

// 1 dentro do arco [centro − meia, centro + meia], com bordas suaves
function banda(az, centro, meia, borda) {
  const d = Math.abs(difAz(az, centro));
  return 1 - suave(d, meia - borda, meia + borda);
}

function elevacao(plano, az) {
  if (plano === 0) {
    // a Serra dos Órgãos, ao fundo, com o Dedo de Deus
    return banda(az, 15, 46, 9) * (0.9 + 1.4 * rc(az, 2.5, 1) + 0.5 * rc(az, 9, 2))
      + 1.5 * gauss(difAz(az, 22), 0.3) + 0.7 * gauss(difAz(az, 23.5), 1.1);
  }
  if (plano === 1) {
    const niteroi = banda(az, 88, 37, 6) * (0.7 + 1.6 * rc(az, 3.5, 3) + 0.4 * rc(az, 12, 4));
    const entrada = 1.4 * gauss(difAz(az, 131), 2.6) + 0.9 * gauss(difAz(az, 124), 2);
    const pao = domo(difAz(az, 157.5), 3.3, 4.7, 2.8);
    const urca = domo(difAz(az, 153), 3.4, 2.2, 2);
    const dc = difAz(az, 211);
    const corcovado = 6.8 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(dc) / (dc < 0 ? 4.6 : 3.2), 1.5)), 0.85) + 3 * gauss(dc, 7);
    const tijuca = banda(az, 252, 36, 8) * (3 + 1.7 * rc(az, 4, 5)) + 1.6 * gauss(difAz(az, 254), 2.4);
    const oeste = banda(az, 300, 25, 8) * (1.4 + 1.2 * rc(az, 4, 6));
    return Math.max(niteroi, entrada, pao, urca, corcovado, tijuca, oeste);
  }
  if (plano === 2) {
    // morros próximos, que saem do meio do casario
    const santaTeresa = banda(az, 224, 30, 7) * (1.9 + 1.7 * rc(az, 3, 7)) * (0.7 + 0.3 * suave(az, 195, 230));
    const castelo = domo(difAz(az, 102), 8, 2.5, 2);
    const saoBento = domo(difAz(az, 4), 4.5, 1.15, 2);
    const providencia = banda(az, 330, 14, 5) * (1.3 + 0.8 * rc(az, 5, 8));
    const gloria = domo(difAz(az, 170), 3, 1.1, 2);
    return Math.max(santaTeresa, castelo, saoBento, providencia, gloria);
  }
  return 0;
}

// onde há baía na frente (leste e sudeste)
function agua(az) {
  return banda(az, 92, 78, 8);
}

// linha onde começa o casario, abaixo do horizonte
function yCidade(az) {
  return HORIZ + EXAG * PX * (0.9 + 2.4 * agua(az)) + 6 * (rc(az, 8, 9) - 0.5);
}

function yBase(plano, az) {
  if (plano === 0) return HORIZ + 2;
  if (plano === 1) return HORIZ + EXAG * PX * 0.7;
  return yCidade(az) + 4;
}

// topo de cada plano em cada coluna da tela (para as pinceladas),
// calculado em pedaços, como tarefas do pintor
function planejarPerfis() {
  const n = LARG / 3;
  perfis = [0, 1, 2].map(() => new Float32Array(n).fill(-1));
  for (let i0 = 0; i0 < n; i0 += 120) {
    tarefas.push(() => {
      for (let i = i0; i < Math.min(n, i0 + 120); i++) {
        const az = i * 3 / PX;
        for (let p = 0; p < 3; p++) {
          const e = elevacao(p, az);
          perfis[p][i] = e > 0.02 ? yBase(p, az) - e * PX * EXAG : -1;
        }
      }
    });
  }
  tarefas.push(calcularMarcos);
  tarefas.push(() => {
    // a linha da costa distante: onde os morros de Niterói e da barra
    // tocam a água (os barcos não podem passar daí)
    for (let a = 0; a < 360; a++) {
      const i = Math.floor(a * PX / 3);
      costa[a] = perfis[1][i] > 0 ? yBase(1, a) + 26 : HORIZ + 3;
    }
    YC_LARGO = yCidade(29);
  });
  // tabela da linha do casario, para consultas rápidas durante a animação
  for (let i0 = 0; i0 < 3600; i0 += 600) {
    tarefas.push(() => {
      for (let i = i0; i < i0 + 600; i++) ycTab[i] = yCidade(i / 10);
    });
  }
}

function calcularMarcos() {
  marcosY = {};
  for (const m of MARCOS) {
    if (m.camada === 3) continue;          // marcos do casario: a posição vem quando são pintados
    const p = Math.min(2, m.camada);
    const yTopo = perfis[p][Math.floor(m.az * PX / 3) % perfis[p].length];
    marcosY[m.az] = yTopo > 0 ? yTopo : yCidade(m.az) - 10;
  }
}

function topo(plano, x) {
  const i = Math.floor((((x % LARG) + LARG) % LARG) / 3);
  return perfis[plano][i];
}

// luz da tarde pintada: 0 em contraluz (do lado do sol), 1 do lado oposto
function luz(az) {
  return 0.5 - 0.5 * Math.cos(difAz(az, SOL.az) * Math.PI / 180);
}

// ================================================================
// PINCELADAS
// ================================================================
// uma pincelada: elipse girada; perto da borda, repete do outro lado
function pincel(g, x, y, comp, larg, ang, cor, alfa) {
  const ctx = g.drawingContext;
  ctx.fillStyle = `rgba(${Math.round(cor[0])},${Math.round(cor[1])},${Math.round(cor[2])},${alfa / 255})`;
  const desenha = xx => {
    ctx.beginPath();
    ctx.ellipse(xx, y, Math.max(0.1, comp / 2), Math.max(0.1, larg / 2), ang, 0, Math.PI * 2);
    ctx.fill();
  };
  desenha(x);
  if (x < comp) desenha(x + LARG);
  if (x > LARG - comp) desenha(x - LARG);
}

// polígono que pode atravessar a borda: desenha em x e em x ± LARG
function poligono(g, pts, cor, alfa = 255) {
  g.fill(cor[0], cor[1], cor[2], alfa);
  for (const off of [-LARG, 0, LARG]) {
    let minX = Infinity, maxX = -Infinity;
    for (const p of pts) { minX = Math.min(minX, p[0] + off); maxX = Math.max(maxX, p[0] + off); }
    if (maxX < 0 || minX > LARG) continue;
    g.beginShape();
    for (const p of pts) { g.vertex(p[0] + off, p[1]); }
    g.endShape(CLOSE);
  }
}

// ================================================================
// MONTANHAS
// ================================================================
function planejarMontanhas(g, plano) {
  const passo = 3;
  // silhueta em blocos de 300 px
  for (let x0 = 0; x0 < LARG; x0 += 300) {
    tarefas.push(() => {
      pincelX = x0;
      g.noStroke();
      let pts = [];
      const fechar = () => {
        if (pts.length > 1) {
          const az0 = pts[0][0] / PX, az1 = pts[pts.length - 1][0] / PX;
          pts.push([pts[pts.length - 1][0], yBase(plano, az1) + 30], [pts[0][0], yBase(plano, az0) + 30]);
          poligono(g, pts, corDoPlano(plano, (az0 + az1) / 2, 0.5));
        }
        pts = [];
      };
      for (let x = x0; x <= x0 + 300; x += passo) {
        const y = topo(plano, x);
        if (y < 0) { fechar(); continue; }
        pts.push([x, y]);
      }
      fechar();
    });
  }
  // pinceladas de mata, pedra e luz
  const total = [2200, 7000, 7000][plano];
  const lote = 350;
  for (let k = 0; k < total; k += lote) {
    tarefas.push(() => {
      g.noStroke();
      for (let j = 0; j < lote; j++) {
        const x = Math.random() * LARG;
        const yt = topo(plano, x);
        if (yt < 0) continue;
        const az = x / PX;
        const yb = yBase(plano, az);
        if (yt >= yb) continue;
        const y = rnd(yt, yb + 4);
        const prof = (y - yt) / Math.max(1, yb - yt);          // 0 no cume, 1 na base
        pincelX = x;
        const pedra = plano === 1 && (Math.abs(difAz(az, 157.5)) < 2.6 && prof < 0.75 || Math.abs(difAz(az, 211)) < 1.4 && prof < 0.35);
        let cor = corDoPlano(plano, az, prof);
        if (pedra) cor = misturar([176, 158, 146], OURO, 0.35 * luz(az));
        cor = misturar(cor, [rnd(-1, 1) * 30 + cor[0], rnd(-1, 1) * 30 + cor[1], rnd(-1, 1) * 24 + cor[2]], 0.5);
        const tam = [5, 9, 14][plano] * rnd(0.6, 1.4);
        if (pedra) pincel(g, x, y, tam * 0.4, tam * 1.6, rnd(-0.15, 0.15), cor, 150);   // estrias verticais na rocha
        else pincel(g, x, y, tam, tam * rnd(0.35, 0.7), rnd(-0.6, 0.6), cor, plano === 0 ? 70 : 120);
      }
      // a crista recebe luz
      if (plano > 0) {
        for (let j = 0; j < 60; j++) {
          const x = Math.random() * LARG;
          const yt = topo(plano, x);
          if (yt < 0) continue;
          const az = x / PX;
          const c = misturar(corDoPlano(plano, az, 0), OURO, 0.5 * luz(az));
          pincel(g, x, yt + rnd(1, 4), rnd(6, 16), rnd(2, 4), rnd(-0.3, 0.3), c, 110);
        }
      }
    });
  }
}

// cor de um ponto da montanha: plano (distância), luz da tarde, bruma
function corDoPlano(plano, az, prof) {
  const l = luz(az);
  let c;
  if (plano === 0) c = misturar([126, 140, 176], [200, 170, 170], 0.3 * l);
  else if (plano === 1) c = misturar(misturar([58, 84, 92], [110, 112, 70], l), [34, 52, 58], 0.35 * (1 - l));
  else c = misturar(misturar([50, 76, 46], [120, 120, 60], 0.8 * l), [30, 44, 30], 0.25 * (1 - l));
  // perspectiva atmosférica: o fundo e a base se perdem na bruma
  const nevoa = [0.62, 0.32, 0.1][plano] + 0.12 * prof;
  return misturar(c, BRUMA, nevoa);
}

// ================================================================
// ÁGUA E ILHAS
// ================================================================
function planejarAgua(g) {
  for (let x0 = 0; x0 < LARG; x0 += 360) {
    tarefas.push(() => {
      pincelX = x0;
      const ctx = g.drawingContext;
      for (let x = x0; x < Math.min(LARG, x0 + 360); x += 12) {
        const az = (x + 6) / PX;
        const a = agua(az);
        if (a < 0.02) continue;
        const yc = yCidade(az) + 20;
        const gr = ctx.createLinearGradient(0, HORIZ, 0, yc);
        const longe = misturar([198, 204, 198], OURO, 0.15 * gauss(difAz(az, SOL.az), 50));
        const perto = misturar([72, 102, 106], [100, 124, 110], luz(az) * 0.4);
        gr.addColorStop(0, rgba(longe, a));
        gr.addColorStop(1, rgba(perto, a));
        ctx.fillStyle = gr;
        ctx.fillRect(x, HORIZ - 1, 12, yc - HORIZ + 1);
      }
    });
  }
  // marolas: traços horizontais, menores e mais claros ao longe
  for (let k = 0; k < 9000; k += 450) {
    tarefas.push(() => {
      g.noStroke();
      for (let j = 0; j < 450; j++) {
        const x = Math.random() * LARG;
        const az = x / PX;
        if (agua(az) < 0.5) continue;
        const yc = yCidade(az);
        const t = Math.pow(Math.random(), 1.6);
        const y = HORIZ + 1 + t * (yc - HORIZ);
        pincelX = x;
        const cor = Math.random() < 0.5 ? misturar([222, 226, 216], OURO, 0.2 * luz(az)) : [62, 90, 96];
        pincel(g, x, y, (4 + 26 * t) * rnd(0.6, 1.4), 0.8 + 1.6 * t, rnd(-0.02, 0.02), cor, 50 + 60 * t);
      }
    });
  }
  // a faixa clara do horizonte sobre a água
  tarefas.push(() => {
    g.noStroke();
    for (let x = 0; x < LARG; x += 8) {
      const az = x / PX;
      if (agua(az) < 0.3) continue;
      pincel(g, x, HORIZ + 2, 20, 3, 0, [246, 240, 226], 90);
    }
  });
}

function planejarIlhas(g) {
  const ilhas = [
    { az: 31, t: 0.55, larg: 2.6, alt: 0.6, nome: "cobras" },
    { az: 41, t: 0.35, larg: 0.5, alt: 0.25, nome: "fiscal" },
    { az: 110, t: 0.45, larg: 0.9, alt: 0.3, nome: "villegagnon" },
    { az: 64, t: 0.1, larg: 4, alt: 0.4, nome: "longe" }
  ];
  for (const il of ilhas) {
    tarefas.push(() => {
      const yc = yCidade(il.az);
      const y = HORIZ + il.t * (yc - HORIZ);
      const s = 0.4 + 1.6 * il.t;
      const x = il.az * PX;
      pincelX = x;
      const w = il.larg * PX * s * 1.6, h = il.alt * PX * EXAG * s;
      const cor = misturar([70, 96, 64], BRUMA, 0.35 * (1 - il.t));
      const pts = [];
      for (let k = 0; k <= 20; k++) {
        const u = k / 20 * 2 - 1;
        pts.push([x + u * w / 2, y - h * Math.pow(1 - u * u, 0.6) * (0.8 + 0.4 * noise(k * 0.4, il.az))]);
      }
      pts.push([x + w / 2, y + 2], [x - w / 2, y + 2]);
      g.noStroke();
      poligono(g, pts, cor);
      for (let j = 0; j < 60; j++) {
        pincel(g, x + rnd(-w / 2, w / 2) * 0.9, y - Math.random() * h, 4 * s, 2 * s, rnd(-0.5, 0.5), misturar(cor, [130, 140, 80], Math.random() * 0.4), 120);
      }
      // fortificações e casas brancas nas ilhas, com as suas luzes
      if (il.nome === "cobras" || il.nome === "villegagnon") {
        const nCasas = il.nome === "cobras" ? 14 : 5;
        for (let j = 0; j < nCasas; j++) {
          const hx = x + rnd(-w / 2.4, w / 2.4), hw = rnd(4, 10) * s, hh = rnd(3, 6) * s;
          const hy = y - hh - Math.random() * h * 0.4;
          g.fill(...misturar([236, 228, 212], BRUMA, 0.2));
          g.rect(hx, hy, hw, hh);
          if (Math.random() < 0.5) novaLuz({ x: hx + hw / 2, y: hy + hh * 0.5, tam: 1.2 * s, tipo: "ponto", cor: 0, agua: false, liga: rnd(0, 1), apaga: rnd(0.7, 1.4) });
        }
        marcosY[il.az] = y - h;
      }
      // reflexo
      pincel(g, x, y + 3 * s, w * 0.9, 3 * s, 0, misturar(cor, [60, 96, 108], 0.5), 90);
    });
  }
}

// ================================================================
// NAVIOS PINTADOS: veleiros, vapores e faluas fundeados
// ================================================================
function planejarNavios(g, t0, t1) {
  const n = floor(random(14, 22) * (t1 - t0) * 1.6);
  for (let i = 0; i < n; i++) {
    let az = rnd(16, 168);
    for (let tentativa = 0; tentativa < 30 && agua(az) < 0.85; tentativa++) { az = rnd(16, 168); }
    const t = Math.pow(rnd(t0, t1), 1.1);
    const tipo = Math.random() < 0.42 ? "veleiro" : Math.random() < 0.55 ? "vapor" : "falua";
    const lado = Math.random() < 0.5 ? -1 : 1;
    tarefas.push(() => {
      const yc = yCidade(az);
      const y = Math.max(costa[Math.floor(az) % 360] + 2, HORIZ + 2 + t * (yc - HORIZ - 6));
      const tt = (y - HORIZ - 2) / (yc - HORIZ - 6);
      const s = 0.12 + 0.75 * tt;
      const x = az * PX;
      pincelX = x;
      desenharNavio(g, x, y, s, tipo, lado, az);
      // a luz de fundeio no alto do mastro
      if (tipo !== "falua") {
        novaLuz({ x, y: y - (tipo === "veleiro" ? 44 : 30) * s, tam: Math.max(1, 2.2 * s), tipo: "lanterna", cor: 2, agua: true, liga: rnd(0, 0.3), apaga: 2 });
      }
    });
  }
}

function desenharNavio(g, x, y, s, tipo, lado, az) {
  const nevoa = limitar(0.5 - s * 0.5, 0, 0.5);
  const casco = misturar([42, 36, 34], BRUMA, nevoa);
  const vela = misturar([246, 240, 226], OURO, 0.25 * luz(az));
  g.noStroke();
  g.push();
  g.translate(x, y);
  g.scale(lado, 1);
  if (tipo === "falua") {
    g.fill(...casco);
    g.quad(-9 * s, 0, 9 * s, 0, 7 * s, 2.5 * s, -7 * s, 2.5 * s);
    g.fill(...misturar(vela, BRUMA, nevoa));
    g.triangle(-1 * s, -1 * s, -1 * s, -18 * s, 8 * s, -2 * s);
  } else if (tipo === "veleiro") {
    g.fill(...casco);
    g.quad(-26 * s, -2 * s, 28 * s, -3 * s, 22 * s, 4 * s, -22 * s, 4 * s);
    g.stroke(...misturar([60, 50, 44], BRUMA, nevoa));
    g.strokeWeight(Math.max(0.6, 0.8 * s));
    for (const mx of [-13, 0, 13]) { g.line(mx * s, -2 * s, mx * s, -44 * s); }
    g.line(28 * s, -3 * s, 40 * s, -18 * s);
    g.noStroke();
    g.fill(...misturar(vela, BRUMA, nevoa));
    for (const mx of [-13, 0, 13]) {
      for (let k = 0; k < 3; k++) {
        const yv = (-40 + k * 12) * s, wv = (14 - k * 1.5) * s;
        g.quad(mx * s - wv / 2, yv, mx * s + wv / 2, yv, mx * s + wv / 2 + 1.5 * s, yv + 10 * s, mx * s - wv / 2 - 1.5 * s, yv + 10 * s);
      }
    }
    g.triangle(28 * s, -6 * s, 38 * s, -17 * s, 18 * s, -14 * s);
  } else {
    // vapor: casco escuro, chaminé e dois mastros (a fumaça é dos vivos)
    g.fill(...casco);
    g.quad(-30 * s, -4 * s, 32 * s, -5 * s, 26 * s, 4 * s, -26 * s, 4 * s);
    g.fill(...misturar([236, 230, 216], BRUMA, nevoa));
    g.rect(-14 * s, -10 * s, 26 * s, 6 * s);
    g.fill(...misturar([150, 50, 36], BRUMA, nevoa));
    g.rect(-3 * s, -22 * s, 6 * s, 13 * s);
    g.stroke(...misturar([60, 50, 44], BRUMA, nevoa));
    g.strokeWeight(Math.max(0.6, 0.7 * s));
    g.line(-20 * s, -5 * s, -20 * s, -32 * s);
    g.line(18 * s, -5 * s, 18 * s, -28 * s);
    g.noStroke();
  }
  g.pop();
  if (tipo === "vapor") {
    // um fio de fumaça parada de quem está fundeado com a caldeira baixa
    for (let k = 0; k < 8; k++) {
      const u = k / 8;
      pincel(g, x + (u * 30 + rnd(-3, 3)) * s, y - (24 + u * 12) * s, (6 + 12 * u) * s, (4 + 6 * u) * s, rnd(-0.3, 0.3), misturar([140, 136, 130], BRUMA, 0.4 + 0.4 * u), 50 * (1 - u));
    }
  }
  // reflexo na água
  pincel(g, x, y + 5 * s, 34 * s, 2.5 * s, 0, misturar(casco, [60, 96, 108], 0.6), 70);
}

// ================================================================
// A CIDADE
// ================================================================
const FILEIRAS = 15;
const LARGO = { az0: 12, az1: 46, r0: 7.4, r1: 12.4 };
let YC_LARGO = 729;

function planejarCidade(g) {
  // o chão sob o casario: terra, mato e sombra, mais quente perto
  for (let x0 = 0; x0 < LARG; x0 += 450) {
    tarefas.push(() => {
      pincelX = x0;
      const ctx = g.drawingContext;
      for (let x = x0; x < x0 + 450; x += 10) {
        const az = (x + 5) / PX;
        const yc = yCidade(az);
        const gr = ctx.createLinearGradient(0, yc - 4, 0, ALTURA);
        gr.addColorStop(0, rgba(misturar([96, 116, 80], BRUMA, 0.3), 1));
        gr.addColorStop(0.35, "rgb(104,108,72)");
        gr.addColorStop(1, "rgb(74,62,46)");
        ctx.fillStyle = gr;
        ctx.fillRect(x, yc - 4, 11, ALTURA - yc + 4);
      }
      g.noStroke();
      for (let k = 0; k < 420; k++) {
        const x = x0 + Math.random() * 450, az = x / PX, yc = yCidade(az);
        const y = yc + Math.pow(Math.random(), 1.8) * (ALTURA - yc);
        const t = (y - yc) / (ALTURA - yc);
        pincel(g, x, y, (4 + 20 * t), (2 + 9 * t), rnd(-0.4, 0.4), misturar([70, 96, 52], [150, 128, 90], Math.random()), 140);
      }
      // o cais de pedra onde a cidade encontra a baía
      for (let x = x0; x < x0 + 450; x += 6) {
        const az = x / PX;
        if (agua(az) < 0.4) continue;
        const yc = yCidade(az);
        pincel(g, x, yc - 1, 10, 3, 0, misturar([214, 204, 182], OURO, 0.2 * luz(az)), 200);
        pincel(g, x, yc + 2, 10, 2, 0, [80, 76, 70], 120);
      }
    });
  }
  for (let r = 0; r < FILEIRAS; r++) {
    // o largo entra antes das fileiras da frente: as casas dos lados o encostam
    if (r === 8) planejarLargo(g);
    for (let x0 = 0; x0 < LARG; x0 += 450) {
      tarefas.push(() => fileiraDeCasas(g, r, x0, x0 + 450));
    }
  }
}

function yFileira(r, az) {
  const yc = yCidade(az);
  const t = Math.pow(r / (FILEIRAS - 1), 1.7);
  return yc + 4 + t * (ALTURA - 10 - yc);
}

function escalaFileira(r) {
  return 0.35 + 3.4 * Math.pow(Math.max(0, r) / (FILEIRAS - 1), 1.7);
}

function dentroDoLargo(az, r) {
  return r > LARGO.r0 + 0.3 && r < LARGO.r1 + 0.6 && az > LARGO.az0 - 0.3 && az < LARGO.az1 + 0.3;
}

function fileiraDeCasas(g, r, x0, x1) {
  const s = escalaFileira(r);
  let x = x0 + Math.random() * 6 * s;
  g.noStroke();
  while (x < x1) {
    const az = x / PX;
    pincelX = x;
    const y = yFileira(r, az) + rnd(-2, 2) * s;
    const w = rnd(7, 16) * s;
    // o largo fica livre
    if (dentroDoLargo(az, r) || dentroDoLargo(az + w / PX, r)) {
      x += w;
      continue;
    }
    // ruas e praças: o ruído decide onde o casario rareia
    if (rc(az, 7, 20 + r) < 0.36 && Math.random() < 0.75) {
      x += w * rnd(0.8, 2);
      continue;
    }
    // quintais e árvores entre as casas
    if (Math.random() < 0.16) {
      const c = misturar([56, 84, 50], BRUMA, Math.max(0, 0.3 - r * 0.03));
      for (let k = 0; k < 6; k++) {
        pincel(g, x + Math.random() * w, y - rnd(4, 12) * s, rnd(5, 9) * s, rnd(4, 7) * s, Math.random() * 6.28, misturar(c, [110, 130, 60], Math.random() * 0.4), 170);
      }
      x += w;
      continue;
    }
    if (Math.random() < 0.06 && r > 3 && r < FILEIRAS - 2) igreja(g, x, y, s * 0.9, az);
    else casa(g, x, y, w, rnd(5, 12) * s * (Math.random() < 0.15 ? 1.6 : 1), s, az, r);
    x += w + rnd(-1, 1.5) * s;
  }
}

function casa(g, x, y, w, h, s, az, r) {
  const nevoa = Math.max(0, 0.38 - r * 0.035);
  const l = luz(az);
  const parede = misturar(misturar(escolha(PAREDES), OURO, 0.18 * l), BRUMA, nevoa);
  const telha = misturar(misturar(escolha(TELHAS), OURO, 0.12 * l), BRUMA, nevoa);
  const rh = h * rnd(0.25, 0.45);
  const andares = Math.max(1, Math.floor(h / (6 * s)));
  const colunas = Math.floor(w / (5 * s));
  // quem mora aqui acende a luz a que horas? (0 cedo, 1 tarde; apaga entre 0.3 e 1.8)
  const liga = Math.random(), apaga = rnd(0.25, 1.9), madruga = Math.random() < 0.07;
  const desenha = xx => {
    g.fill(...parede);
    g.rect(xx, y - h, w, h);
    // lado na sombra
    g.fill(...misturar(parede, [70, 60, 70], 0.25));
    g.rect(xx + w * 0.82, y - h, w * 0.18, h);
    // telhado de quatro águas
    g.fill(...telha);
    g.quad(xx - 0.06 * w, y - h, xx + w * 1.06, y - h, xx + w * 0.8, y - h - rh, xx + w * 0.2, y - h - rh);
    // janelas
    if (s > 1.1) {
      g.fill(...misturar([60, 50, 46], BRUMA, nevoa * 0.5), 170);
      for (let a = 0; a < andares; a++) {
        for (let j = 0; j < colunas; j++) {
          g.rect(xx + 1.5 * s + j * 5 * s, y - h + 2 * s + a * 6 * s, 1.6 * s, 2.6 * s);
        }
      }
    }
  };
  desenha(x);
  if (x < w) desenha(x + LARG);
  if (x > LARG - w) desenha(x - LARG);

  // as luzes desta casa, para a noite
  if (s > 1.1) {
    for (let a = 0; a < andares; a++) {
      for (let j = 0; j < colunas; j++) {
        if (Math.random() < 0.34) {
          novaLuz({ x: x + 1.5 * s + j * 5 * s + 0.8 * s, y: y - h + 2 * s + a * 6 * s + 1.3 * s, tam: s, tipo: "janela", cor: Math.random() < 0.8 ? 0 : 1, agua: false, liga: liga + rnd(-0.1, 0.1), apaga: madruga ? 9 : apaga + rnd(-0.1, 0.1), madruga });
        }
      }
    }
  } else if (Math.random() < 0.4) {
    novaLuz({ x: x + w * rnd(0.2, 0.7), y: y - h * rnd(0.3, 0.6), tam: Math.max(0.7, s * 1.2), tipo: "ponto", cor: 0, agua: false, liga, apaga: madruga ? 9 : apaga, madruga });
  }
}

// igreja colonial: frontão, duas torres e cruz
function igreja(g, x, y, s, az) {
  const branco = misturar([244, 238, 224], OURO, 0.2 * luz(az));
  g.fill(...branco);
  g.rect(x, y - 16 * s, 16 * s, 16 * s);
  g.triangle(x - 1 * s, y - 16 * s, x + 17 * s, y - 16 * s, x + 8 * s, y - 22 * s);
  for (const tx of [x - 3 * s, x + 16 * s]) {
    g.rect(tx, y - 26 * s, 4 * s, 26 * s);
    g.fill(130, 90, 70);
    g.triangle(tx - 0.5 * s, y - 26 * s, tx + 4.5 * s, y - 26 * s, tx + 2 * s, y - 31 * s);
    g.fill(...branco);
  }
  g.fill(70, 56, 50);
  g.rect(x + 6.5 * s, y - 8 * s, 3 * s, 8 * s);
}

// marcos: São Bento, Candelária, Castelo, Glória, Arcos da Lapa, palmeiras
function planejarMarcos(g) {
  tarefas.push(() => {
    // Mosteiro de São Bento, no alto do seu morro
    const az = 4, x = az * PX, y = topo(2, x) + 6, s = 1.3;
    pincelX = x;
    g.noStroke();
    g.fill(240, 232, 214);
    g.rect(x - 30 * s, y - 14 * s, 50 * s, 14 * s);
    g.fill(170, 96, 66);
    g.quad(x - 32 * s, y - 14 * s, x + 22 * s, y - 14 * s, x + 18 * s, y - 20 * s, x - 28 * s, y - 20 * s);
    g.fill(244, 238, 222);
    for (const tx of [x - 38 * s, x - 31 * s]) { g.rect(tx, y - 30 * s, 6 * s, 30 * s); }
    g.fill(120, 80, 60);
    for (const tx of [x - 38 * s, x - 31 * s]) { g.triangle(tx - 1 * s, y - 30 * s, tx + 7 * s, y - 30 * s, tx + 3 * s, y - 37 * s); }
  });
  tarefas.push(() => {
    // Candelária: nave, duas torres e a cúpula
    const az = 357, r = 7, s = escalaFileira(r) * 1.25, x = az * PX, y = yFileira(r, az);
    pincelX = x;
    g.noStroke();
    const b = [238, 232, 218];
    g.fill(...b);
    g.rect(x - 20 * s, y - 26 * s, 40 * s, 26 * s);
    for (const tx of [x - 24 * s, x + 16 * s]) {
      g.rect(tx, y - 44 * s, 8 * s, 44 * s);
      g.fill(150, 160, 160);
      g.ellipse(tx + 4 * s, y - 45 * s, 8 * s, 8 * s);
      g.fill(...b);
    }
    g.rect(x - 6 * s, y - 40 * s, 12 * s, 14 * s);
    g.fill(130, 150, 150);
    g.arc(x, y - 40 * s, 22 * s, 26 * s, PI, TWO_PI);
    g.fill(...b);
    g.rect(x - 1 * s, y - 60 * s, 2 * s, 8 * s);
    marcosY[357] = y - 60 * s;
  });
  tarefas.push(() => {
    // Morro do Castelo: igreja, casario e o observatório no alto
    const x0 = 102 * PX;
    pincelX = x0;
    for (let k = 0; k < 26; k++) {
      const x = x0 + rnd(-6, 6) * PX;
      const y = topo(2, x) + rnd(3, 18);
      if (y < 0) continue;
      casa(g, x, y + 4, rnd(8, 14) * 1.2, rnd(6, 10) * 1.2, 1.2, 102, 6);
    }
    igreja(g, x0 - 20, topo(2, x0 - 20) + 8, 1.2, 102);
    g.fill(236, 230, 216);
    g.rect(x0 + 30, topo(2, x0 + 30) - 6, 18, 14);
    g.fill(120, 130, 136);
    g.arc(x0 + 39, topo(2, x0 + 30) - 6, 16, 16, PI, TWO_PI);
  });
  tarefas.push(() => {
    // Outeiro da Glória: a igrejinha branca sobre o morro
    const x = 170 * PX, y = topo(2, x) + 4;
    pincelX = x;
    igreja(g, x - 8, y, 1.1, 170);
  });
  tarefas.push(() => {
    // Arcos da Lapa: arcada dupla, branca, bem perto
    const r = 10, s = escalaFileira(r), az = 197, x0 = az * PX - 70 * s, y = yFileira(r, az);
    pincelX = x0;
    const vaos = 14, vw = 10 * s;
    marcosY[197] = y - 48 * s;
    g.noStroke();
    for (const [nivel, alt] of [[0, 24], [1, 22]]) {
      const yb = y - nivel * 24 * s;
      g.fill(240, 234, 220);
      g.rect(x0, yb - alt * s, vaos * vw, alt * s);
      g.fill(150, 120, 100);
      for (let i = 0; i < vaos; i++) {
        const cx = x0 + (i + 0.5) * vw;
        g.rect(cx - vw * 0.3, yb - alt * s * 0.62, vw * 0.6, alt * s * 0.62);
        g.arc(cx, yb - alt * s * 0.62, vw * 0.6, vw * 0.6, PI, TWO_PI);
      }
    }
  });
  // palmeiras imperiais espalhadas pelo casario (fora do largo)
  for (let i = 0; i < 26; i++) {
    tarefas.push(() => {
      const r = floor(random(4, FILEIRAS - 1));
      const s = escalaFileira(r);
      let x = Math.random() * LARG;
      if (dentroDoLargo(x / PX, r)) x = (x + 60 * PX) % LARG;
      const y = yFileira(r, x / PX);
      pincelX = x;
      palmeira(g, x, y, s);
    });
  }
}

function palmeira(g, x, y, s) {
  const alt = rnd(40, 60) * s;
  g.stroke(150, 140, 120);
  g.strokeWeight(1.6 * s);
  g.line(x, y, x + rnd(-2, 2) * s, y - alt);
  g.noStroke();
  for (let k = 0; k < 9; k++) {
    const a = -HALF_PI + (k - 4) * 0.38 + rnd(-0.1, 0.1);
    const len = rnd(12, 18) * s;
    pincel(g, x + Math.cos(a) * len * 0.5, y - alt + Math.sin(a) * len * 0.5 + 2 * s, len, 2.4 * s, a, misturar([50, 80, 44], [110, 120, 60], Math.random() * 0.5), 210);
  }
}

// ================================================================
// O LARGO DA CARIOCA, ao pé do morro
// ================================================================
// Coordenadas do largo: azimute e "fileira" contínua r (7.4 no fundo,
// 12.4 na frente). Um metro mede METRO × s pixels de largura e
// METRO × s × FZ de profundidade (o chão visto de cima, encurtado).
const FZ = 0.45;
const METRO = 1.45;

function yLargo(r) {
  const t = Math.pow(Math.max(0, r) / (FILEIRAS - 1), 1.7);
  return YC_LARGO + 4 + t * (ALTURA - 10 - YC_LARGO);
}

function rLargo(y) {
  const t = Math.max(0, (y - YC_LARGO - 4) / (ALTURA - 10 - YC_LARGO));
  return (FILEIRAS - 1) * Math.pow(t, 1 / 1.7);
}

// pixels por metro numa fileira do largo
function escalaLargo(r) {
  return escalaFileira(r) * METRO;
}

function sLargo(y) {
  return escalaLargo(rLargo(y));
}

// os trilhos dos bondes: duas linhas que atravessam o largo
function rTrilho(az, linha) {
  return 9.35 + 0.2 * Math.sin((az - LARGO.az0) / (LARGO.az1 - LARGO.az0) * Math.PI) + linha * 0.3;
}

const CHAFARIZ = { az: 22.5, larg: 6.4, r: 8.45 };
const QUIOSQUES = [{ az: 39.5, r: 10.95 }, { az: 16.2, r: 11.25 }];
const QUIOSQUE = QUIOSQUES[0];
const PONTO = { az: 31, r: 10.15 };
const LAMPIOES = [[13.4, 8.2], [18.5, 10.45], [25.5, 11.35], [29.8, 8.25], [34.5, 11.45], [40.6, 9.05], [44.6, 10.6], [24.4, 9.75], [15.2, 11.9], [37.6, 12.0]];
const ARVORES = [[13.1, 9.25], [44.9, 8.75], [45.2, 11.7], [12.9, 11.5], [35.6, 8.15], [16.6, 8.15], [27.6, 8.1], [21, 11.95]];
const RUA_TILBURI = 11.85;

function planejarLargo(g) {
  // o chão de terra batida e o calçamento de pé-de-moleque
  for (let a0 = LARGO.az0 - 1; a0 < LARGO.az1 + 1; a0 += 6) {
    tarefas.push(() => {
      pincelX = a0 * PX;
      const ctx = g.drawingContext;
      for (let a = a0; a < Math.min(LARGO.az1 + 1, a0 + 6); a += 0.5) {
        const borda = suave(a, LARGO.az0 - 0.8, LARGO.az0 + 1.2) * (1 - suave(a, LARGO.az1 - 1.2, LARGO.az1 + 0.8));
        if (borda < 0.02) continue;
        const y0 = yLargo(LARGO.r0) + 2 * Math.sin(a * 1.7), y1 = yLargo(LARGO.r1 + 0.35);
        const gr = ctx.createLinearGradient(0, y0, 0, y1);
        gr.addColorStop(0, rgba([118, 110, 94], borda));
        gr.addColorStop(0.35, rgba([146, 134, 110], borda));
        gr.addColorStop(1, rgba([128, 114, 92], borda));
        ctx.fillStyle = gr;
        ctx.fillRect(a * PX, y0, PX * 0.5, y1 - y0);
      }
      g.noStroke();
      // as pedras, uma a uma
      for (let k = 0; k < 1500; k++) {
        const a = rnd(Math.max(LARGO.az0, a0), Math.min(LARGO.az1, a0 + 6));
        const r = rnd(LARGO.r0, LARGO.r1 + 0.3);
        const y = yLargo(r), s = escalaFileira(r);
        const c = misturar([104, 96, 82], [178, 166, 140], Math.pow(Math.random(), 0.8));
        pincel(g, a * PX, y, rnd(0.8, 1.6) * s, rnd(0.35, 0.7) * s, rnd(-0.3, 0.3), c, 150);
      }
      // manchas de terra, poças e o desgaste dos caminhos
      for (let k = 0; k < 60; k++) {
        const a = rnd(Math.max(LARGO.az0, a0), Math.min(LARGO.az1, a0 + 6)), r = rnd(LARGO.r0 + 0.3, LARGO.r1);
        const s = escalaFileira(r);
        const poca = Math.random() < 0.12;
        pincel(g, a * PX, yLargo(r), rnd(3, 9) * s, rnd(0.8, 2) * s, rnd(-0.1, 0.1), poca ? [96, 116, 120] : misturar([120, 100, 74], [160, 146, 118], Math.random()), poca ? 110 : 60);
      }
    });
  }
  // a sarjeta e a sombra das casas na borda de trás
  tarefas.push(() => {
    for (let a = LARGO.az0; a < LARGO.az1; a += 0.25) {
      const y = yLargo(LARGO.r0 + 0.12);
      pincel(g, a * PX, y, 7, 4, 0, [70, 62, 54], 90);
      pincel(g, a * PX, yLargo(LARGO.r1 + 0.25), 7, 3, 0, [80, 70, 58], 80);
    }
  });
  // os trilhos
  tarefas.push(() => {
    g.noStroke();
    for (const linha of [0, 1]) {
      for (let a = LARGO.az0 - 1; a < LARGO.az1 + 1; a += 0.06) {
        const r = rTrilho(a, linha), y = yLargo(r), s = escalaLargo(r);
        pincel(g, a * PX, y, 2, 0.32 * s, 0, [58, 52, 48], 220);
        pincel(g, a * PX, y + 0.62 * s * FZ * 2, 2, 0.32 * s, 0, [58, 52, 48], 220);
        pincel(g, a * PX, y - 0.1 * s, 2, 0.16 * s, 0, [226, 220, 206], 130);
      }
    }
    // marcas de rodas na rua dos tílburis
    for (let a = LARGO.az0; a < LARGO.az1; a += 0.12) {
      const y = yLargo(RUA_TILBURI), s = escalaLargo(RUA_TILBURI);
      pincel(g, a * PX, y + rnd(-0.6, 0.6) * s * FZ, 4, 0.35 * s, 0, [96, 82, 66], 90);
    }
  });
  // o chafariz da Carioca: granito, frontão, tanque e as 35 bicas
  tarefas.push(() => {
    const c = CHAFARIZ, y = yLargo(c.r), s = escalaLargo(c.r);
    const x0 = (c.az - c.larg / 2) * PX, x1 = (c.az + c.larg / 2) * PX, w = x1 - x0;
    pincelX = x0;
    g.noStroke();
    const pedra = misturar([182, 176, 160], OURO, 0.12), sombra = [112, 106, 96], luzPedra = misturar([226, 218, 196], OURO, 0.25);
    // sombra no chão, para o leste
    pincel(g, x0 + w * 0.6, y + 0.4 * s, w * 1.1, 2.4 * s, 0.02, [80, 72, 60], 90);
    // corpo e embasamento
    g.fill(...sombra);
    g.rect(x0 - 0.6 * s, y - 1.2 * s, w + 1.2 * s, 1.2 * s);
    g.fill(...pedra);
    g.rect(x0, y - 5.5 * s, w, 4.3 * s);
    // pilastras e arcos cegos
    g.fill(...sombra);
    for (let i = 0; i <= 10; i++) { g.rect(x0 + i * w / 10 - 0.35 * s, y - 5.8 * s, 0.7 * s, 4.6 * s); }
    for (let i = 0; i < 10; i++) {
      if (i === 4 || i === 5) continue;
      const cx = x0 + (i + 0.5) * w / 10;
      g.fill(...misturar(pedra, sombra, 0.45));
      g.rect(cx - w / 40, y - 4.2 * s, w / 20, 2.6 * s);
      g.arc(cx, y - 4.2 * s, w / 20, w / 20, PI, TWO_PI);
    }
    // corpo central mais alto, com frontão e as armas
    g.fill(...luzPedra);
    g.rect(x0 + w * 0.38, y - 9.5 * s, w * 0.24, 8.3 * s);
    g.triangle(x0 + w * 0.36, y - 9.5 * s, x0 + w * 0.64, y - 9.5 * s, x0 + w * 0.5, y - 12 * s);
    g.fill(...sombra);
    g.rect(x0 + w * 0.47, y - 7.5 * s, w * 0.06, 2.4 * s);
    g.ellipse(x0 + w * 0.5, y - 10.3 * s, 1.1 * s, 1.1 * s);
    // cornija
    g.fill(...luzPedra);
    g.rect(x0 - 0.4 * s, y - 6 * s, w + 0.8 * s, 0.6 * s);
    g.rect(x0 + w * 0.36, y - 9.8 * s, w * 0.28, 0.5 * s);
    // o tanque na frente, com a água
    g.fill(...sombra);
    g.rect(x0 + 1.2 * s, y - 0.2 * s, w - 2.4 * s, 1.1 * s);
    g.fill(110, 140, 146);
    g.rect(x0 + 1.5 * s, y - 0.05 * s, w - 3 * s, 0.55 * s);
    // 35 bicas
    g.fill(46, 42, 40);
    for (let i = 0; i < 35; i++) { g.rect(x0 + 2 * s + i * (w - 4 * s) / 34 - 0.15 * s, y - 2.2 * s, 0.3 * s, 0.5 * s); }
    marcosY[27] = y - 12 * s;
  });
  // árvores, quiosques, ponto do bonde e lampiões, de trás para a frente
  const objetos = [];
  for (const [a, r] of ARVORES) objetos.push({ tipo: "arvore", a, r });
  for (let i = 0; i < LAMPIOES.length; i++) objetos.push({ tipo: "lampiao", a: LAMPIOES[i][0], r: LAMPIOES[i][1], i });
  for (const q of QUIOSQUES) objetos.push({ tipo: "quiosque", a: q.az, r: q.r });
  objetos.push({ tipo: "ponto", a: PONTO.az, r: PONTO.r });
  objetos.sort((p, q) => p.r - q.r);
  for (const o of objetos) {
    tarefas.push(() => {
      const x = o.a * PX, y = yLargo(o.r), s = escalaLargo(o.r);
      pincelX = x;
      g.noStroke();
      // sombra no chão (a luz da tarde vem do oeste-noroeste)
      if (o.tipo === "arvore") pincel(g, x + 3.5 * s, y + 0.5 * s, 7 * s, 1.8 * s, 0.08, [70, 62, 50], 110);
      else pincel(g, x + 2.2 * s, y + 0.3 * s, 4.5 * s, 0.7 * s, 0.1, [80, 72, 60], 90);
      if (o.tipo === "arvore") {
        g.fill(78, 60, 42);
        g.rect(x - 0.35 * s, y - 4.5 * s, 0.7 * s, 4.5 * s);
        for (let k = 0; k < 55; k++) {
          const u = rndG() * 2.2 * s, v = -rnd(4, 9.5) * s - Math.abs(rndG()) * s;
          const lado = u < 0 ? 0.65 : 0.2;
          pincel(g, x + u, y + v, rnd(1.4, 2.8) * s, rnd(1, 2) * s, Math.random() * 6.28, misturar([40, 66, 36], [130, 142, 66], lado + Math.random() * 0.3), 200);
        }
      } else if (o.tipo === "lampiao") {
        g.fill(36, 40, 36);
        g.rect(x - 0.12 * s, y - 3.6 * s, 0.24 * s, 3.6 * s);
        g.rect(x - 0.35 * s, y - 0.3 * s, 0.7 * s, 0.3 * s);
        g.fill(78, 88, 80);
        g.quad(x - 0.4 * s, y - 4.4 * s, x + 0.4 * s, y - 4.4 * s, x + 0.26 * s, y - 3.6 * s, x - 0.26 * s, y - 3.6 * s);
        g.fill(36, 40, 36);
        g.triangle(x - 0.5 * s, y - 4.4 * s, x + 0.5 * s, y - 4.4 * s, x, y - 4.9 * s);
        const l = novaLuz({ x, y: y - 4 * s, tam: s * 0.7, tipo: "lampiao", cor: 1, agua: false, liga: 0, apaga: 2, largo: o.i });
        lampioesLargo[o.i] = { luz: l, x, y, s, aceso: 0, alvo: 0 };
      } else if (o.tipo === "quiosque") {
        // quiosque de ferro, com telhado de zinco pintado e balcão
        g.fill(124, 54, 40);
        g.rect(x - 1.6 * s, y - 2.4 * s, 3.2 * s, 2.4 * s);
        g.fill(226, 214, 190);
        g.rect(x - 1.35 * s, y - 2.15 * s, 2.7 * s, 0.9 * s);
        g.fill(70, 52, 40);
        g.rect(x - 1.7 * s, y - 1.25 * s, 3.4 * s, 0.25 * s);
        g.fill(46, 74, 58);
        g.triangle(x - 2.2 * s, y - 2.4 * s, x + 2.2 * s, y - 2.4 * s, x, y - 5 * s);
        g.fill(210, 176, 92);
        g.rect(x - 0.1 * s, y - 5.8 * s, 0.2 * s, 0.9 * s);
        novaLuz({ x, y: y - 1.7 * s, tam: s * 0.7, tipo: "lampiao", cor: 0, agua: false, liga: 0.1, apaga: 1.7 });
      } else {
        // o ponto do bonde: poste com placa
        g.fill(56, 56, 52);
        g.rect(x - 0.08 * s, y - 2.9 * s, 0.16 * s, 2.9 * s);
        g.fill(236, 226, 196);
        g.rect(x - 0.6 * s, y - 3.1 * s, 1.2 * s, 0.6 * s);
      }
    });
  }
}

// ================================================================
// LUZES DISTANTES: o cais da cidade e a costa de Niterói
// ================================================================
let luzes = [];
let luzesPorGrau = [];
let lampioesLargo = [];

function novaLuz(l) {
  l.x = ((l.x % LARG) + LARG) % LARG;
  l.fase = Math.random() * 100;
  luzes.push(l);
  return l;
}

function planejarLuzesDistantes() {
  tarefas.push(() => {
    // lampiões do cais: acendem em onda, de uma ponta à outra
    for (let a = 20; a < 172; a += 0.55) {
      if (agua(a) < 0.85) continue;
      const y = yCidade(a) - 2;
      novaLuz({ x: a * PX, y, tam: 1.3, tipo: "lampiao", cor: 1, agua: true, liga: (a - 20) / 152, apaga: 2, onda: true });
    }
    // Nictheroy: a cidade do outro lado da baía
    for (let k = 0; k < 260; k++) {
      const a = 86 + rndG() * 12;
      if (a < 55 || a > 124) continue;
      const i = Math.floor(a) % 360;
      if (costa[i] < HORIZ + 10) continue;
      const y = costa[i] - Math.abs(rndG()) * 7 - 1;
      const naBeira = y > costa[i] - 3;
      novaLuz({ x: a * PX, y, tam: rnd(0.8, 1.4), tipo: naBeira ? "lampiao" : "ponto", cor: naBeira ? 1 : 0, agua: naBeira, liga: Math.random(), apaga: rnd(0.4, 1.8), onda: naBeira });
    }
  });
}

// distribui as luzes por grau, para desenhar só as que estão à vista
function organizarLuzes() {
  luzesPorGrau = [];
  for (let a = 0; a < 360; a++) luzesPorGrau.push([]);
  for (const l of luzes) {
    luzesPorGrau[Math.floor(l.x / PX) % 360].push(l);
  }
}

// ================================================================
// ACABAMENTO: a mão do pintor
// ================================================================
function criarGrao(n) {
  const t = createGraphics(n, n);
  t.pixelDensity(1);
  t.loadPixels();
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = Math.floor(i / n);
    // trama: fios horizontais e verticais + ruído (n = 270 divide 5400: o ladrilho fecha a volta)
    const trama = 0.5 + 0.25 * Math.sin(x * 2 * Math.PI / 3.375) * Math.sin(y * 2 * Math.PI / 3.6);
    const v = trama * 60 + rnd(-30, 30);
    const claro = v > 30;
    t.pixels[4 * i] = claro ? 255 : 40;
    t.pixels[4 * i + 1] = claro ? 246 : 30;
    t.pixels[4 * i + 2] = claro ? 226 : 24;
    t.pixels[4 * i + 3] = Math.abs(v - 30) * 0.6;
  }
  t.updatePixels();
  return t;
}

function planejarAcabamento(g) {
  // A tela pronta é lida pixel a pixel e repintada com pinceladas
  // curtas na cor de cada ponto. O céu (transparente) fica de fora.
  let copia = null;
  tarefas.push(() => {
    g.loadPixels();
    copia = g.pixels.slice ? g.pixels.slice() : Uint8ClampedArray.from(g.pixels);
  });
  const total = 80000, lote = 1500;
  for (let k = 0; k < total; k += lote) {
    tarefas.push(() => {
      for (let j = 0; j < lote; j++) {
        const x = Math.floor(Math.random() * LARG), y = Math.floor(370 + Math.random() * (ALTURA - 370));
        const i = 4 * (y * LARG + x);
        if (copia[i + 3] < 200) continue;
        const az = x / PX;
        const mar = y > HORIZ && y < yCidade(az) - 3 && agua(az) > 0.5;
        let comp, larg, ang;
        if (mar) { comp = rnd(8, 18); larg = rnd(1.5, 3); ang = rnd(-0.03, 0.03); }
        else { comp = rnd(4, 10); larg = rnd(2, 4); ang = (noise(x * 0.01, y * 0.01, semente) - 0.5) * 2.4; }
        pincelX = x;
        pincel(g, x, y, comp, larg, ang, [copia[i], copia[i + 1], copia[i + 2]], 90);
      }
    });
  }
  tarefas.push(() => { copia = null; });
}

// ================================================================
// RECURSOS: canvases de apoio, sprites, estrelas, nuvens
// ================================================================
let palco, palcoCtx;            // onde a terra recebe a cor da hora
let mascara, mascaraCtx;        // o recorte da terra, para devolver a transparência
let ceuCanvas, ceuCtx, ceuImg, ceuUltimo = null;
const CEU_W = 440, CEU_H = 130, CEU_Y1 = HORIZ + 80;   // 360° + 80° repetidos, para nunca partir em dois
let brilho = {};                // sprites de luz (gradientes radiais) por cor
let padraoGrao = null, padraoTextura = null, texturaCeu = null;
let estrelas = [], viaLactea = [];
let nuvens = [];

function novoCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function criarRecursos() {
  ajustarPalco();
  ceuCanvas = novoCanvas(CEU_W, CEU_H);
  ceuCtx = ceuCanvas.getContext("2d");
  ceuImg = ceuCtx.createImageData(CEU_W, CEU_H);

  // sprites de brilho: quente (janela), gás, branco, vermelho, verde, prata
  const cores = { quente: [255, 186, 96], gas: [255, 214, 140], branco: [255, 246, 220], vermelho: [255, 70, 50], verde: [90, 255, 140], prata: [220, 230, 255], vagalume: [200, 255, 120] };
  for (const nome in cores) {
    const c = novoCanvas(64, 64), x = c.getContext("2d"), k = cores[nome];
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(k, 1));
    gr.addColorStop(0.18, rgba(k, 0.55));
    gr.addColorStop(0.5, rgba(k, 0.14));
    gr.addColorStop(1, rgba(k, 0));
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    brilho[nome] = c;
  }

  // textura de pinceladas para o céu (aplicada em "soft-light": cinza 128 não muda nada)
  texturaCeu = novoCanvas(540, 270);
  const tx = texturaCeu.getContext("2d");
  tx.fillStyle = "rgb(128,128,128)";
  tx.fillRect(0, 0, 540, 270);
  for (let i = 0; i < 1600; i++) {
    const claro = Math.random() < 0.5;
    tx.fillStyle = claro ? `rgba(200,200,200,${rnd(0.05, 0.13)})` : `rgba(60,60,60,${rnd(0.05, 0.12)})`;
    const x = Math.random() * 540, y = Math.random() * 270, c = rnd(14, 40), l = rnd(3, 8), a = rnd(-0.08, 0.08);
    for (const dx of [-540, 0, 540]) {
      for (const dy of [-270, 0, 270]) {
        tx.beginPath();
        tx.ellipse(x + dx, y + dy, c / 2, l / 2, a, 0, Math.PI * 2);
        tx.fill();
      }
    }
  }
  criarEstrelas();
  criarNuvens();
}

function ajustarPalco() {
  if (!palco) {
    palco = novoCanvas(width * PD, height * PD);
    palcoCtx = palco.getContext("2d");
    mascara = novoCanvas(width * PD, height * PD);
    mascaraCtx = mascara.getContext("2d");
  } else {
    palco.width = mascara.width = Math.round(width * PD);
    palco.height = mascara.height = Math.round(height * PD);
  }
}

function carregarFontes() {
  if (!document.fonts || !document.fonts.load) return;
  const pedidos = ["16px 'IM Fell English'", "italic 16px 'IM Fell English'", "16px 'IM Fell English SC'", "40px 'Abril Fatface'", "16px 'Old Standard TT'", "italic 16px 'Old Standard TT'", "bold 16px 'Old Standard TT'"];
  for (const p of pedidos) {
    document.fonts.load(p).then(() => { folhetoCanvas = null; }).catch(() => {});
  }
}

// ================================================================
// ASTRONOMIA (fórmulas de baixa precisão do Astronomical Almanac)
// ================================================================
let astro = { sol: { el: 20, az: 290 }, lua: { el: -20, az: 110, fase: 180, ilum: 1 }, lst: 0, ev: 0, amanhecer: 0, escuro: 0, estrelas: 0, luar: 0 };

function diaJuliano(ano, mes, dia) {
  if (mes <= 2) { ano -= 1; mes += 12; }
  const A = Math.floor(ano / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (ano + 4716)) + Math.floor(30.6001 * (mes + 1)) + dia + B - 1524.5;
}
const JD0 = diaJuliano(DATA0.ano, DATA0.mes, DATA0.dia);

function eclipticaParaEquador(lam, beta, n) {
  const e = rad(23.439 - 0.0000004 * n), l = rad(lam), b = rad(beta);
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return { ra: ra * 180 / Math.PI, dec: dec * 180 / Math.PI };
}

// altura e azimute (do norte, no sentido horário), com refração
function horizontais(ra, dec, lst) {
  const H = rad(lst - ra), d = rad(dec), f = rad(LAT);
  const sEl = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  let el = Math.asin(sEl) * 180 / Math.PI;
  const az = (Math.atan2(-Math.sin(H), Math.tan(d) * Math.cos(f) - Math.sin(f) * Math.cos(H)) * 180 / Math.PI + 360) % 360;
  if (el > -1.5) el += 1.02 / Math.tan(rad(el + 10.3 / (el + 5.11))) / 60;
  return { el, az };
}

function calcularAstros() {
  const ut = relogio.hora - LON / 15;
  const n = JD0 + relogio.dia + ut / 24 - 2451545.0;
  const L = 280.460 + 0.9856474 * n, g = rad(357.528 + 0.9856003 * n);
  const lamS = L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
  const s = eclipticaParaEquador(lamS, 0, n);
  const Lp = 218.316 + 13.176396 * n, Mp = rad(134.963 + 13.064993 * n), F = rad(93.272 + 13.229350 * n);
  const lamL = Lp + 6.289 * Math.sin(Mp), betaL = 5.128 * Math.sin(F);
  const m = eclipticaParaEquador(lamL, betaL, n);
  astro.lst = (((280.46061837 + 360.98564736629 * n + LON) % 360) + 360) % 360;
  astro.sol = horizontais(s.ra, s.dec, astro.lst);
  const lua = horizontais(m.ra, m.dec, astro.lst);
  lua.fase = (((lamL - lamS) % 360) + 360) % 360;          // 0 nova, 180 cheia
  lua.ilum = 0.5 * (1 - Math.cos(rad(lua.fase)));
  astro.lua = lua;
  const el = astro.sol.el;
  const tarde = relogio.hora >= 12;
  astro.ev = tarde ? limitar((-el - 1) / 10, 0, 1) : 1;          // quanto já escureceu na tarde
  astro.amanhecer = tarde ? 0 : limitar((el + 9) / 9, 0, 1);       // quanto já clareou de manhã
  astro.escuro = 1 - suave(el, -9, 1);
  astro.estrelas = 1 - suave(el, -15, -5);
  astro.luar = lua.el > -1 ? lua.ilum * suave(lua.el, -1, 14) : 0;
  astro.dia = suave(el, -4, 8);
}

// altura no céu → y na tela de 360°: perto do horizonte, a mesma escala
// das montanhas; mais alto, o céu se comprime até o zênite (Y_CEU0)
const K_CEU = 2.2;
function yCeu(e) {
  if (e < 0) return HORIZ - e * PX * EXAG;
  const u = 1 - Math.min(90, e) / 90;
  return HORIZ - (HORIZ - Y_CEU0) * (1 - Math.pow(u, K_CEU));
}

function elDeY(y) {
  if (y > HORIZ) return -(y - HORIZ) / (PX * EXAG);
  const h = Math.min(1, Math.max(0, HORIZ - y) / (HORIZ - Y_CEU0));
  return 90 * (1 - Math.pow(1 - h, 1 / K_CEU));
}

// ================================================================
// A COR DA HORA
// ================================================================
// céu: zênite, horizonte, cor do brilho do sol e força do brilho
const CEUS = [
  { el: -90, Z: [7, 11, 28], H: [16, 21, 40], G: [0, 0, 0], g: 0 },
  { el: -18, Z: [8, 12, 30], H: [18, 23, 42], G: [30, 30, 50], g: 0 },
  { el: -12, Z: [10, 15, 38], H: [30, 34, 62], G: [80, 56, 76], g: 0.3 },
  { el: -8, Z: [22, 30, 68], H: [80, 66, 96], G: [176, 92, 82], g: 0.5 },
  { el: -4, Z: [44, 56, 104], H: [176, 116, 106], G: [244, 124, 72], g: 0.8 },
  { el: -1, Z: [66, 82, 132], H: [232, 152, 110], G: [255, 150, 80], g: 0.95 },
  { el: 2, Z: [86, 108, 156], H: [246, 182, 132], G: [255, 176, 100], g: 1 },
  { el: 6, Z: [100, 128, 172], H: [244, 206, 160], G: [255, 206, 140], g: 0.85 },
  { el: 13, Z: [112, 146, 186], H: [236, 223, 198], G: [255, 232, 190], g: 0.6 },
  { el: 30, Z: [96, 140, 196], H: [214, 222, 224], G: [255, 246, 226], g: 0.35 },
  { el: 90, Z: [84, 132, 200], H: [204, 218, 228], G: [255, 250, 240], g: 0.25 }
];

// terra: multiplicação, névoa (cor e força) e brilho rosado do poente
const TINTAS = [
  { el: -90, M: [0.13, 0.16, 0.28], N: [18, 26, 56], a: 0.05 },
  { el: -12, M: [0.15, 0.18, 0.31], N: [18, 26, 56], a: 0.06 },
  { el: -8, M: [0.28, 0.29, 0.43], N: [48, 42, 78], a: 0.08 },
  { el: -4, M: [0.5, 0.45, 0.56], N: [120, 80, 100], a: 0.1 },
  { el: -1, M: [0.72, 0.6, 0.62], N: [200, 110, 90], a: 0.1 },
  { el: 2, M: [0.93, 0.79, 0.68], N: [255, 160, 90], a: 0.1 },
  { el: 6, M: [1, 0.91, 0.79], N: [255, 190, 120], a: 0.07 },
  { el: 13, M: [1, 1, 1], N: [255, 230, 190], a: 0 },
  { el: 30, M: [0.97, 1, 1], N: [222, 232, 240], a: 0.08 },
  { el: 90, M: [0.95, 0.99, 1], N: [226, 236, 246], a: 0.1 }
];

function quadroDaHora(lista, el) {
  let i = 0;
  while (i < lista.length - 2 && lista[i + 1].el < el) { i++; }
  const a = lista[i], b = lista[i + 1];
  const t = limitar((el - a.el) / (b.el - a.el), 0, 1);
  const r = {};
  for (const k in a) {
    if (Array.isArray(a[k])) r[k] = misturar(a[k], b[k], t);
    else r[k] = interp(a[k], b[k], t);
  }
  return r;
}

let tinta = { M: [1, 1, 1], N: [0, 0, 0], a: 0, mult: "rgb(255,255,255)", neutra: true, alpen: 0 };
let coresDoQuadro = new Map();

function calcularTinta() {
  const q = quadroDaHora(TINTAS, astro.sol.el);
  // a lua clareia a noite
  const l = astro.luar * astro.escuro;
  q.M = [q.M[0] + 0.05 * l, q.M[1] + 0.07 * l, q.M[2] + 0.11 * l];
  tinta.M = q.M;
  tinta.N = q.N;
  tinta.a = q.a;
  tinta.mult = `rgb(${Math.round(q.M[0] * 255)},${Math.round(q.M[1] * 255)},${Math.round(q.M[2] * 255)})`;
  tinta.neutra = Math.abs(q.M[0] - 1) + Math.abs(q.M[1] - 1) + Math.abs(q.M[2] - 1) < 0.01 && q.a < 0.005;
  // o lado oposto ao sol fica rosado logo antes e logo depois do poente
  const el = astro.sol.el;
  tinta.alpen = 0.15 * suave(el, -5, -0.5) * (1 - suave(el, 3, 9)) * (relogio.hora > 12 ? 1 : 0.7);
  coresDoQuadro.clear();
}

// uma cor de agente, já tingida pela hora (com cache por quadro)
function cor(r, g, b, a) {
  const chave = ((r | 0) << 16) | ((g | 0) << 8) | (b | 0);
  let c = coresDoQuadro.get(chave);
  if (c === undefined) {
    const M = tinta.M, N = tinta.N, k = tinta.a;
    c = [r * M[0] * (1 - k) + N[0] * k, g * M[1] * (1 - k) + N[1] * k, b * M[2] * (1 - k) + N[2] * k];
    c = `${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])}`;
    coresDoQuadro.set(chave, c);
  }
  return a === undefined ? `rgb(${c})` : `rgba(${c},${a})`;
}

// ================================================================
// O CÉU: um pequeno canvas recalculado quando a hora muda
// ================================================================
function atualizarCeu() {
  const S = astro.sol, Lu = astro.lua;
  if (ceuUltimo && Math.abs(ceuUltimo.se - S.el) < 0.15 && Math.abs(difAz(ceuUltimo.sa, S.az)) < 0.4 &&
    Math.abs(ceuUltimo.le - Lu.el) < 0.4 && Math.abs(difAz(ceuUltimo.la, Lu.az)) < 0.6) return;
  ceuUltimo = { se: S.el, sa: S.az, le: Lu.el, la: Lu.az };

  const q = quadroDaHora(CEUS, S.el);
  const vet = (el, az) => [Math.cos(rad(el)) * Math.sin(rad(az)), Math.cos(rad(el)) * Math.cos(rad(az)), Math.sin(rad(el))];
  const vs = vet(S.el, S.az), vl = vet(Lu.el, Lu.az);
  const belt = suave(S.el, -9, -3.5) * (1 - suave(S.el, 1, 6));
  const luar = astro.luar * astro.escuro;
  const d = ceuImg.data;
  const sinA = new Float32Array(CEU_W), cosA = new Float32Array(CEU_W);
  const cA_sol = new Float32Array(CEU_W);
  for (let i = 0; i < CEU_W; i++) {
    const az = rad(i + 0.5);
    sinA[i] = Math.sin(az);
    cosA[i] = Math.cos(az);
    cA_sol[i] = Math.cos(rad(difAz(i + 0.5, S.az)));
  }
  // horizonte do lado oposto ao sol: entre o horizonte e o zênite, um pouco rosado
  q.Hop = misturar(misturar(q.H, q.Z, 0.45), [200, 150, 170], 0.25 * suave(S.el, -8, -2) * (1 - suave(S.el, 4, 12)));
  for (let j = 0; j < CEU_H; j++) {
    const y = Y_CEU0 + (j + 0.5) * (CEU_Y1 - Y_CEU0) / CEU_H;
    const e = elDeY(y), ep = Math.max(0, e);
    const sE = Math.sin(rad(e)), cE = Math.cos(rad(e));
    const t = Math.pow(ep / 90, 0.38);
    const faixa = Math.exp(-((e - 7) * (e - 7)) / 30), chao = Math.exp(-(e * e) / 8);
    const forcaBrilho = q.g * (1 - 0.5 * t);
    for (let i = 0; i < CEU_W; i++) {
      const px = cE * sinA[i], py = cE * cosA[i];
      const cs = px * vs[0] + py * vs[1] + sE * vs[2];
      // o horizonte é mais quente do lado do sol e mais frio do lado oposto
      const lado = 0.5 + 0.5 * (cA_sol[i]);
      const hr = q.H[0] + (q.Hop[0] - q.H[0]) * (1 - lado), hg = q.H[1] + (q.Hop[1] - q.H[1]) * (1 - lado), hb = q.H[2] + (q.Hop[2] - q.H[2]) * (1 - lado);
      const b0 = hr + (q.Z[0] - hr) * t, b1 = hg + (q.Z[1] - hg) * t, b2 = hb + (q.Z[2] - hb) * t;
      const gl = Math.min(1, forcaBrilho * (0.65 * Math.exp(-(1 - cs) / 0.04) + 0.35 * Math.exp(-(1 - cs) / 0.36)));
      let r = b0 + (q.G[0] - b0) * gl, g = b1 + (q.G[1] - b1) * gl, b = b2 + (q.G[2] - b2) * gl;
      if (belt > 0.01) {
        // o arco rosado oposto ao sol e, abaixo dele, a sombra da Terra
        const anti = Math.exp(-(1 + cs) / 0.5) * belt;
        const k1 = anti * faixa * 0.45, k2 = anti * chao * 0.5;
        r += (236 - r) * k1; g += (168 - g) * k1; b += (176 - b) * k1;
        r += (64 - r) * k2; g += (74 - g) * k2; b += (118 - b) * k2;
      }
      if (luar > 0.01) {
        const cl = px * vl[0] + py * vl[1] + sE * vl[2];
        const lg = luar * (0.5 * Math.exp(-(1 - cl) / 0.006) + 0.5 * Math.exp(-(1 - cl) / 0.2));
        r += 60 * lg + 9 * luar; g += 70 * lg + 14 * luar; b += 86 * lg + 26 * luar;
      }
      const k = 4 * (j * CEU_W + i);
      d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
    }
  }
  ceuCtx.putImageData(ceuImg, 0, 0);
}

// ================================================================
// A CENA: céu, terra tingida, vida, luzes e grão
// ================================================================
function desenharCena(ctx, cam, lente) {
  atualizarCeu();
  ctx.save();
  ctx.beginPath();
  ctx.rect(cam.x, cam.y, cam.w, cam.h);
  ctx.clip();
  desenharCeu(ctx, cam);
  if (astro.estrelas > 0.01) desenharEstrelas(ctx, cam);
  desenharLua(ctx, cam);
  desenharSol(ctx, cam);
  desenharNuvens(ctx, cam);
  desenharTexturaCeu(ctx, cam);
  desenharTerra(ctx, cam);
  desenharBrilhoNaAgua(ctx, cam);
  if (pronto) desenharVida(ctx, cam, lente);
  if (astro.escuro > 0.02 && pronto) desenharLuzes(ctx, cam);
  if (pronto) desenharLuzesDaVida(ctx, cam);
  desenharGrao(ctx, cam);
  ctx.restore();
}

function desenharCeu(ctx, cam) {
  const k = CEU_H / (CEU_Y1 - Y_CEU0);
  const y1 = Math.min(cam.sy + cam.sh, CEU_Y1);
  if (y1 <= cam.sy) return;
  const az0 = ((cam.az - cam.fov / 2) % 360 + 360) % 360;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ceuCanvas, az0, (cam.sy - Y_CEU0) * k, cam.fov, (y1 - cam.sy) * k, cam.x, cam.y, cam.w, (y1 - cam.sy) * cam.E);
}

// --------------------------------------------------------------
// estrelas: catálogo das mais brilhantes + campo de fracas + Via Láctea
// --------------------------------------------------------------
// [ascensão reta (h), declinação (°), magnitude, cor]
const ESTRELAS = [
  [6.752, -16.716, -1.46, 0], [6.399, -52.696, -0.74, 0], [14.660, -60.834, -0.27, 1], [14.261, 19.182, -0.05, 2],
  [18.616, 38.784, 0.03, 0], [5.278, 45.998, 0.08, 1], [5.242, -8.202, 0.13, 0], [7.655, 5.225, 0.34, 0],
  [1.629, -57.237, 0.46, 0], [5.919, 7.407, 0.5, 3], [14.064, -60.373, 0.61, 0], [19.846, 8.868, 0.76, 0],
  [12.443, -63.099, 0.77, 0], [4.599, 16.509, 0.86, 2], [16.490, -26.432, 1.06, 3], [13.420, -11.161, 0.97, 0],
  [7.755, 28.026, 1.14, 1], [22.961, -29.622, 1.16, 0], [20.690, 45.280, 1.25, 0], [12.795, -59.689, 1.25, 0],
  [10.140, 11.967, 1.35, 0], [6.977, -28.972, 1.5, 0], [12.519, -57.113, 1.63, 3], [17.560, -37.104, 1.62, 0],
  [5.419, 6.350, 1.64, 0], [5.604, -1.202, 1.69, 0], [5.679, -1.943, 1.77, 0], [5.533, -0.299, 2.23, 0],
  [5.796, -9.670, 2.09, 0], [12.252, -58.749, 2.79, 0], [12.356, -60.401, 3.59, 2], [18.403, -34.385, 1.85, 0],
  [18.921, -26.297, 2.05, 0], [17.622, -42.998, 1.86, 1], [17.708, -39.03, 2.39, 0], [16.836, -34.293, 2.29, 2],
  [16.006, -22.622, 2.29, 0], [16.090, -19.806, 2.56, 0], [16.353, -25.593, 2.89, 0], [16.598, -28.216, 2.82, 0],
  [16.864, -38.047, 3.0, 0], [17.202, -43.239, 3.33, 0], [17.793, -40.127, 3.0, 0], [20.427, -56.735, 1.94, 0],
  [22.137, -46.961, 1.74, 0], [9.220, -69.717, 1.67, 0], [8.375, -59.510, 1.86, 2], [16.811, -69.028, 1.91, 2],
  [9.460, -8.659, 1.98, 2], [8.159, -47.337, 1.78, 0], [9.133, -43.433, 2.21, 2], [8.745, -54.708, 1.96, 0],
  [13.665, -53.466, 2.3, 0], [14.592, -42.158, 2.35, 0], [13.925, -47.288, 2.55, 0], [7.401, -29.303, 2.45, 0],
  [7.140, -26.393, 1.83, 1], [2.120, 23.46, 2.0, 2], [0.727, -17.99, 2.04, 2], [11.818, 14.572, 2.14, 0],
  [3.405, 49.861, 1.79, 1], [13.792, 49.313, 1.86, 0], [11.062, 61.751, 1.79, 2]
];
const CORES_ESTRELA = [[226, 234, 255], [255, 244, 222], [255, 214, 170], [255, 176, 130]];

function criarEstrelas() {
  estrelas = [];
  const f = rad(LAT);
  const add = (raG, dec, mag, c) => {
    estrelas.push({ ra: raG, sd: Math.sin(rad(dec)), cd: Math.cos(rad(dec)), mag, c, fase: Math.random() * 100 });
  };
  for (const s of ESTRELAS) add(s[0] * 15, s[1], s[2], s[3]);
  // campo de estrelas fracas, fixo na esfera celeste
  for (let i = 0; i < 2400; i++) {
    const ra = Math.random() * 360, dec = Math.asin(rnd(-1, 1)) * 180 / Math.PI;
    add(ra, dec, 3.2 + Math.pow(Math.random(), 0.6) * 2.8, Math.random() < 0.15 ? 2 : Math.random() < 0.3 ? 1 : 0);
  }
  // a Via Láctea: pontos ao longo do equador galáctico, convertidos para equatoriais
  viaLactea = [];
  const dG = rad(27.12825), aG = 192.85948, lN = 122.93192;
  for (let i = 0; i < 950; i++) {
    let l = Math.random() * 360;
    if (Math.random() < 0.45) l = rndG() * 32;            // mais denso perto do centro (Sagitário)
    const larg = 4 + 7 * Math.exp(-(l * l) / 900);
    const b = rndG() * larg;
    const lr = rad(lN - l), br = rad(b);
    const sd = Math.sin(dG) * Math.sin(br) + Math.cos(dG) * Math.cos(br) * Math.cos(lr);
    const ra = aG + Math.atan2(Math.cos(br) * Math.sin(lr), Math.cos(dG) * Math.sin(br) - Math.sin(dG) * Math.cos(br) * Math.cos(lr)) * 180 / Math.PI;
    const ll = ((l % 360) + 540) % 360 - 180;
    let w = 0.35 + 1.1 * Math.exp(-(ll * ll) / 1400) + 0.35 * Math.exp(-((ll - 80) * (ll - 80)) / 600) + 0.3 * Math.exp(-((ll + 75) * (ll + 75)) / 500);
    if (ll > -10 && ll < 60) w *= 1 - 0.65 * Math.exp(-((b - 1.5) * (b - 1.5)) / 5);   // a fenda escura
    viaLactea.push({ ra, sd, cd: Math.sqrt(1 - sd * sd), w, tam: rnd(10, 22) });
  }
}

function posicaoNoCeu(o, lst, sf, cf) {
  const H = rad(lst - o.ra);
  const cH = Math.cos(H);
  const sEl = sf * o.sd + cf * o.cd * cH;
  const el = Math.asin(sEl) * 180 / Math.PI;
  const az = (Math.atan2(-Math.sin(H) * o.cd, o.sd * cf - sf * o.cd * cH) * 180 / Math.PI + 360) % 360;
  return { el, az };
}

function desenharEstrelas(ctx, cam) {
  const sf = Math.sin(rad(LAT)), cf = Math.cos(rad(LAT));
  const visivel = astro.estrelas * (1 - 0.2 * astro.luar);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Via Láctea
  const forcaVia = visivel * (1 - suave(astro.luar, 0.1, 0.9) * 0.8);
  if (forcaVia > 0.02) {
    for (const v of viaLactea) {
      const p = posicaoNoCeu(v, astro.lst, sf, cf);
      if (p.el < 1) continue;
      const xp = p.az * PX;
      if (!noCampo(cam, xp, 30)) continue;
      const x = telaX(cam, xp), y = telaY(cam, yCeu(p.el));
      const tam = v.tam * cam.E * (0.6 + 0.4 * p.el / 90) * 2.1;
      ctx.globalAlpha = Math.min(1, 0.1 * v.w * forcaVia * suave(p.el, 1, 18));
      ctx.drawImage(brilho.prata, x - tam / 2, y - tam / 2, tam, tam);
    }
  }
  // estrelas
  for (const s of estrelas) {
    const p = posicaoNoCeu(s, astro.lst, sf, cf);
    if (p.el < 0.5) continue;
    const xp = p.az * PX;
    if (!noCampo(cam, xp, 4)) continue;
    const x = telaX(cam, xp), y = telaY(cam, yCeu(p.el));
    const extincao = suave(p.el, 0.5, 12);
    const cintila = 0.75 + 0.25 * Math.sin(tempo * (3 + (s.fase % 5)) + s.fase) * (1 - p.el / 90);
    const a = visivel * extincao * cintila * (0.18 + 0.82 * Math.min(1, Math.pow(10, -0.4 * (s.mag - 3.0))));
    if (a < 0.02) continue;
    const c = CORES_ESTRELA[s.c];
    if (s.mag < 2) {
      const tam = (14 - s.mag * 3) * Math.max(1, cam.E);
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(s.c === 0 ? brilho.prata : brilho.branco, x - tam / 2, y - tam / 2, tam, tam);
    }
    ctx.globalAlpha = Math.min(1, a * 1.9);
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    const r = (s.mag < 1 ? 2.4 : s.mag < 2.5 ? 1.8 : s.mag < 4 ? 1.45 : 1.2) * Math.max(1, Math.sqrt(cam.E));
    ctx.fillRect(x - r / 2, y - r / 2, r, r);
  }
  ctx.restore();
}

// --------------------------------------------------------------
// a lua (com a sua fase) e o sol
// --------------------------------------------------------------
function desenharLua(ctx, cam) {
  const L = astro.lua;
  if (L.el < -2) return;
  const xp = L.az * PX;
  if (!noCampo(cam, xp, 200)) return;
  const x = telaX(cam, xp), y = telaY(cam, yCeu(L.el));
  const baixa = 1 - suave(L.el, 2, 16);
  const r = (8 + 2.5 * baixa) * cam.E;
  const noite = 0.25 + 0.75 * astro.escuro;
  const corLua = misturar([248, 246, 232], [255, 196, 130], baixa);
  ctx.save();
  // halo
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.35 * noite * L.ilum;
  const h = r * 14;
  ctx.drawImage(brilho.prata, x - h / 2, y - h / 2, h, h);
  ctx.globalCompositeOperation = "source-over";
  // a direção do sol na janela, para orientar a parte iluminada
  const sx = difAz(astro.sol.az, L.az) * PX, sy = yCeu(astro.sol.el) - yCeu(L.el);
  const ang = Math.atan2(sy, sx);
  ctx.translate(x, y);
  ctx.rotate(ang);
  // disco escuro (luz cinzenta) e a parte iluminada
  ctx.globalAlpha = 0.25 * noite;
  ctx.fillStyle = "rgb(60,66,84)";
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = Math.min(1, 0.45 + 0.6 * noite);
  ctx.fillStyle = rgba(corLua, 1);
  const k = Math.cos(rad(L.fase));          // +1 nova, -1 cheia
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);          // metade voltada para o sol (+x)
  ctx.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0);
  ctx.fill();
  // mares escuros
  ctx.globalAlpha = 0.12 * noite;
  ctx.fillStyle = "rgb(90,90,100)";
  for (const m of [[-0.3, -0.25, 0.32], [0.2, -0.35, 0.22], [0.1, 0.15, 0.28], [-0.35, 0.3, 0.18]]) {
    ctx.beginPath(); ctx.arc(m[0] * r, m[1] * r, m[2] * r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function desenharSol(ctx, cam) {
  const S = astro.sol;
  if (S.el < -3) return;
  const xp = S.az * PX;
  if (!noCampo(cam, xp, 600)) return;
  const x = telaX(cam, xp), y = telaY(cam, yCeu(S.el));
  const baixo = 1 - suave(S.el, 0, 14);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.5 + 0.3 * baixo;
  const h = 420 * cam.E;
  ctx.drawImage(baixo > 0.5 ? brilho.gas : brilho.branco, x - h / 2, y - h / 2, h, h);
  ctx.globalAlpha = 0.9;
  const h2 = 90 * cam.E;
  ctx.drawImage(brilho.branco, x - h2 / 2, y - h2 / 2, h2, h2);
  ctx.globalCompositeOperation = "source-over";
  if (S.el < 16) {
    // o disco, achatado perto do horizonte
    const r = 7.5 * cam.E;
    const c = misturar([255, 250, 230], [255, 150, 80], baixo);
    ctx.globalAlpha = 0.6 + 0.4 * baixo;
    ctx.fillStyle = rgba(c, 1);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (1 - 0.18 * baixo * baixo), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --------------------------------------------------------------
// nuvens: sprites pintados em três paletas (dia, poente, noite)
// --------------------------------------------------------------
function criarNuvens() {
  const formas = [];
  const tipos = ["cumulo", "cumulo", "cumulo", "cumulo", "banco", "banco", "banco", "cirro", "cirro", "cirro"];
  for (const t of tipos) formas.push(formaDeNuvem(t));
  nuvens = [];
  for (let i = 0; i < 32; i++) {
    const f = formas[i % formas.length];
    const el = f.tipo === "cirro" ? rnd(13, 32) : f.tipo === "banco" ? rnd(0.8, 5) : rnd(2.5, 12);
    nuvens.push({ f, az: Math.random() * 360, el, esc: rnd(0.75, 1.3), vel: rnd(0.06, 0.16) * (f.tipo === "cirro" ? 0.5 : 1), flip: Math.random() < 0.5 });
  }
}

// uma nuvem pintada com pinceladas translúcidas; o mesmo desenho em três paletas
function formaDeNuvem(tipo) {
  const traco = [];
  let W, H;
  if (tipo === "cumulo") {
    W = 440; H = 160;
    const yb = H * 0.8;
    for (let j = 0; j < 95; j++) {
      const u = limitar(rndG() * 0.19, -0.34, 0.34);
      const alt = Math.min(60, Math.abs(rndG()) * 30 * (1 - Math.abs(u) * 2.1));
      traco.push({ x: W / 2 + u * W, y: yb - alt - Math.random() * 6, c: rnd(24, 70), l: rnd(14, 34), a: rnd(-0.2, 0.2), t: limitar(0.35 + alt / 45 + rndG() * 0.15, 0, 1), alfa: 0.15 });
    }
    for (let j = 0; j < 9; j++) {
      traco.push({ x: W / 2 + limitar(rndG() * 0.2, -0.3, 0.3) * W, y: yb + rnd(0, 3), c: rnd(40, 100), l: rnd(4, 7), a: 0, t: 0.05, alfa: 0.12 });
    }
  } else if (tipo === "banco") {
    W = 700; H = 90;
    for (let j = 0; j < 55; j++) {
      const u = limitar(rndG() * 0.22, -0.36, 0.36);
      traco.push({ x: W / 2 + u * W, y: H * 0.62 + rndG() * 7 * (1 - Math.abs(u)), c: rnd(60, 160), l: rnd(6, 15), a: rnd(-0.03, 0.03), t: limitar(0.5 + rndG() * 0.25, 0, 1), alfa: 0.13 });
    }
  } else {
    W = 700; H = 70;
    for (let j = 0; j < 42; j++) {
      const u = limitar(rndG() * 0.2, -0.35, 0.35);
      traco.push({ x: W / 2 + u * W, y: H / 2 + rndG() * 6, c: rnd(60, 170), l: rnd(2, 5), a: rnd(-0.06, 0.06), t: Math.random(), alfa: 0.16 });
    }
  }
  // paleta: [base (sombra), topo (luz)] para dia, poente, noite
  const paletas = {
    dia: [[198, 198, 208], [252, 250, 244]],
    poente: [[172, 110, 128], [255, 192, 140]],
    noite: [[40, 46, 66], [112, 120, 144]]
  };
  const sprites = {};
  for (const nome in paletas) {
    const c = novoCanvas(W, H), x = c.getContext("2d"), p = paletas[nome];
    for (const s of traco) {
      x.fillStyle = rgba(misturar(p[0], p[1], s.t), s.alfa);
      x.beginPath();
      x.ellipse(s.x, s.y, s.c / 2, s.l / 2, s.a, 0, Math.PI * 2);
      x.fill();
    }
    sprites[nome] = c;
  }
  return { tipo, W, H, sprites };
}

function desenharNuvens(ctx, cam) {
  const el = astro.sol.el;
  const wN = 1 - suave(el, -10, -2);
  const wP = (1 - wN) * Math.max(0, 1 - Math.abs(el - 1.5) / 9);
  const wD = Math.max(0, 1 - wN - wP);
  for (const n of nuvens) {
    const fator = 0.5 + 0.04 * n.el;
    const w = n.f.W * n.esc * fator, h = n.f.H * n.esc * fator * (0.55 + 0.025 * n.el);
    const xp = n.az * PX;
    if (!noCampo(cam, xp, w / 2 + 10)) continue;
    const x = telaX(cam, xp), y = telaY(cam, yCeu(n.el));
    const W = w * cam.E, H = h * cam.E;
    // perto do sol, o poente acende mais a nuvem
    const perto = 0.6 + 0.4 * Math.cos(rad(difAz(n.az, astro.sol.az)));
    const a = n.f.tipo === "cirro" ? 0.85 : 1;
    if (y + H * 0.1 < cam.y || y - H > cam.y + cam.h) continue;
    ctx.save();
    ctx.translate(x, y);
    if (n.flip) ctx.scale(-1, 1);
    const desenha = (img, alfa) => {
      if (alfa < 0.01) return;
      ctx.globalAlpha = alfa * a;
      ctx.drawImage(img, -W / 2, -H, W, H);
    };
    desenha(n.f.sprites.dia, wD + wP * (1 - perto));
    desenha(n.f.sprites.poente, wP * perto);
    desenha(n.f.sprites.noite, wN * (0.55 + 0.45 * astro.luar));
    ctx.restore();
  }
}

// o vento leva as nuvens devagar
function atualizarNuvens(dt) {
  for (const n of nuvens) {
    n.az = (n.az + n.vel * dt) % 360;
  }
}

function desenharTexturaCeu(ctx, cam) {
  if (!padraoTextura) padraoTextura = ctx.createPattern(texturaCeu, "repeat");
  const yHoriz = Math.min(cam.y + cam.h, telaY(cam, HORIZ + 40));
  if (yHoriz <= cam.y) return;
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  ctx.globalAlpha = 0.55;
  const x0 = ((((cam.az - cam.fov / 2) * PX) % 540) + 540) % 540;
  const y0t = ((cam.sy % 270) + 270) % 270;
  ctx.translate(cam.x - x0 * cam.E, cam.y - y0t * cam.E);
  ctx.scale(cam.E, cam.E);
  ctx.fillStyle = padraoTextura;
  ctx.fillRect(x0 - 2, y0t - 2, cam.sw + 4, (yHoriz - cam.y) / cam.E + 4);
  ctx.restore();
}

// --------------------------------------------------------------
// a terra: recortada, multiplicada pela cor da hora, recortada de novo
// --------------------------------------------------------------
function recortarPano(p, cam) {
  const fonte = elementoDe(pano);
  let sx = (cam.az - cam.fov / 2) * PX;
  sx = ((sx % LARG) + LARG) % LARG;
  // acima da tela pintada só há céu
  const sy = Math.max(0, cam.sy), sh = cam.sh - (sy - cam.sy);
  if (sh <= 1) return;
  const dy = (sy - cam.sy) * cam.E, dh = sh * cam.E;
  if (sx + cam.sw <= LARG) {
    p.drawImage(fonte, sx, sy, cam.sw, sh, 0, dy, cam.w, dh);
  } else {
    const a = LARG - sx;
    p.drawImage(fonte, sx, sy, a, sh, 0, dy, a * cam.E, dh);
    p.drawImage(fonte, 0, sy, cam.sw - a, sh, a * cam.E, dy, (cam.sw - a) * cam.E, dh);
  }
}

function desenharTerra(ctx, cam) {
  const p = palcoCtx, W = cam.w, H = cam.h;
  const lw = Math.round(W * PD), lh = Math.round(H * PD);
  p.setTransform(PD, 0, 0, PD, 0, 0);
  p.globalCompositeOperation = "source-over";
  p.globalAlpha = 1;
  p.clearRect(0, 0, W + 2, H + 2);
  if (tinta.neutra) {
    recortarPano(p, cam);
  } else {
    // o recorte vai primeiro para a máscara (pode vir em dois pedaços, na emenda dos 360°)
    const m = mascaraCtx;
    m.setTransform(PD, 0, 0, PD, 0, 0);
    m.clearRect(0, 0, W + 2, H + 2);
    recortarPano(m, cam);
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.drawImage(mascara, 0, 0, lw, lh, 0, 0, lw, lh);
    p.setTransform(PD, 0, 0, PD, 0, 0);
    p.globalCompositeOperation = "multiply";
    p.fillStyle = tinta.mult;
    p.fillRect(0, 0, W, H);
    p.globalCompositeOperation = "destination-in";
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.drawImage(mascara, 0, 0, lw, lh, 0, 0, lw, lh);
    p.setTransform(PD, 0, 0, PD, 0, 0);
    p.globalCompositeOperation = "source-atop";
    if (tinta.a > 0.005) {
      p.globalAlpha = tinta.a;
      p.fillStyle = rgba(tinta.N, 1);
      p.fillRect(0, 0, W, H);
      p.globalAlpha = 1;
    }
    if (tinta.alpen > 0.005) {
      // rosado do lado oposto ao sol, dourado do lado do sol
      const gr = p.createLinearGradient(0, 0, W, 0);
      for (let i = 0; i <= 6; i++) {
        const az = azDaJanela({ ...cam, x: 0 }, i / 6 * W);
        const oposto = 0.5 - 0.5 * Math.cos(rad(difAz(az, astro.sol.az)));
        const c = misturar([255, 196, 120], [255, 150, 150], oposto);
        gr.addColorStop(i / 6, rgba(c, tinta.alpen * (0.35 + 0.65 * oposto)));
      }
      p.fillStyle = gr;
      p.fillRect(0, 0, W, H);
    }
  }
  p.globalCompositeOperation = "source-over";
  ctx.drawImage(palco, 0, 0, lw, lh, cam.x, cam.y, W, H);
}

// --------------------------------------------------------------
// o caminho de luz na água, sob a lua (ou sob o sol nascente)
// --------------------------------------------------------------
let cintilas = [];

function desenharBrilhoNaAgua(ctx, cam) {
  if (!pronto) return;
  if (cintilas.length === 0) {
    for (let i = 0; i < 320; i++) cintilas.push({ t: Math.pow(Math.random(), 0.8), v: rndG(), f: Math.random() * 100, vel: rnd(2, 6), ciclo: -1 });
  }
  const fontes = [];
  const L = astro.lua, S = astro.sol;
  if (L.el > -0.5 && L.el < 50 && astro.escuro > 0.3) fontes.push({ az: L.az, el: L.el, k: astro.luar * astro.escuro, c: [200, 214, 240] });
  if (S.el > -0.5 && S.el < 25 && relogio.hora < 12) fontes.push({ az: S.az, el: S.el, k: 1 - suave(S.el, 8, 25), c: [255, 206, 150] });
  if (fontes.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const fo of fontes) {
    if (agua(fo.az) < 0.6 || fo.k < 0.02) continue;
    if (!noCampo(cam, fo.az * PX, 300)) continue;
    const abertura = 0.5 + fo.el / 20;
    for (const c of cintilas) {
      const fase = tempo * c.vel + c.f, ciclo = Math.floor(fase / (2 * Math.PI));
      if (ciclo !== c.ciclo) { c.ciclo = ciclo; c.t = Math.pow(Math.random(), 0.8); c.v = rndG(); }
      const az = fo.az + c.v * (0.25 + 2.4 * c.t) * abertura;
      if (agua(az) < 0.7) continue;
      const yc = ycRapido(az);
      const y = HORIZ + 2 + c.t * (yc - HORIZ - 8);
      if (y < costa[Math.floor(((az % 360) + 360) % 360)]) continue;
      const t2 = topo(2, az * PX);
      if (t2 > 0 && y > t2 - 2) continue;
      if (Math.abs(difAz(az, 31)) < 2.4 || Math.abs(difAz(az, 110)) < 1 || Math.abs(difAz(az, 41)) < 0.5) continue;
      const pisca = Math.max(0, Math.sin(fase));
      const a = fo.k * pisca * Math.exp(-c.v * c.v / 2) * (0.5 + 0.5 * c.t);
      if (a < 0.03) continue;
      const x = telaX(cam, az * PX), yy = telaY(cam, y);
      const len = (2 + 14 * c.t) * cam.E;
      ctx.fillStyle = rgba(fo.c, Math.min(1, a));
      ctx.fillRect(x - len / 2, yy, len, Math.max(0.8, (0.6 + 1.2 * c.t) * cam.E));
    }
  }
  ctx.restore();
}

// --------------------------------------------------------------
// as luzes da noite: janelas, lampiões, lanternas, com reflexo na água
// --------------------------------------------------------------
function intensidadeDaLuz(l) {
  if (l.largo !== undefined) return lampioesLargo[l.largo] ? lampioesLargo[l.largo].aceso : 0;
  const tarde = relogio.hora >= 12;
  if (l.tipo === "lampiao" || l.tipo === "lanterna") {
    return tarde ? (astro.ev > l.liga ? 1 : 0) : (astro.amanhecer < 0.25 + 0.6 * l.liga ? 1 : 0);
  }
  const hn = tarde ? relogio.hora - 12 : relogio.hora + 12;      // horas desde o meio-dia
  if (tarde) {
    if (astro.ev <= l.liga) return 0;
    return hn < 8 + l.apaga * 2.4 ? 1 : 0;
  }
  if (l.madruga && relogio.hora > 4.4 && astro.amanhecer < 0.85) return 1;
  return hn < 8 + l.apaga * 2.4 ? 1 : 0;
}

function desenharLuzes(ctx, cam) {
  const escuro = astro.escuro;
  const a0 = Math.floor(cam.az - cam.fov / 2 - 1), a1 = Math.ceil(cam.az + cam.fov / 2 + 1);
  const yMin = cam.sy - 20, yMax = cam.sy + cam.sh + 20;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let a = a0; a <= a1; a++) {
    const lista = luzesPorGrau[((a % 360) + 360) % 360];
    if (!lista) continue;
    for (const l of lista) {
      if (l.y < yMin || l.y > yMax) continue;
      const i = intensidadeDaLuz(l);
      if (i <= 0) continue;
      const x = telaX(cam, l.x), y = telaY(cam, l.y);
      const gas = l.tipo === "lampiao" || l.tipo === "lanterna";
      const pisca = gas ? 0.85 + 0.15 * Math.sin(tempo * 9 + l.fase) * Math.sin(tempo * 5.3 + l.fase * 2) : 1;
      const k = i * escuro * pisca;
      const t = l.tam * cam.E;
      if (l.tipo === "janela") {
        ctx.globalAlpha = 0.85 * k;
        ctx.fillStyle = l.cor === 0 ? "rgb(255,176,80)" : "rgb(255,214,140)";
        ctx.fillRect(x - 0.8 * t, y - 1.3 * t, 1.6 * t, 2.6 * t);
        ctx.globalAlpha = 0.28 * k;
        const g = 7 * t;
        ctx.drawImage(brilho.quente, x - g / 2, y - g / 2, g, g);
      } else {
        const spr = l.tipo === "lanterna" ? brilho.branco : l.cor === 1 ? brilho.gas : brilho.quente;
        const g = (gas ? 9 : 6) * Math.max(1, t);
        ctx.globalAlpha = Math.min(1, (gas ? 0.9 : 0.7) * k);
        ctx.drawImage(spr, x - g / 2, y - g / 2, g, g);
        ctx.globalAlpha = Math.min(1, k);
        ctx.fillStyle = l.tipo === "lanterna" ? "rgb(255,250,230)" : "rgb(255,230,170)";
        const n = Math.max(0.9, 0.6 * t);
        ctx.fillRect(x - n / 2, y - n / 2, n, n);
        if (l.agua) {
          // reflexo: uma coluna trêmula de luz na água
          const ondula = 0.6 + 0.4 * Math.sin(tempo * 2.2 + l.fase);
          ctx.globalAlpha = 0.35 * k * ondula;
          const rw = 2.2 * Math.max(1, t), rh = 26 * Math.max(0.6, t) * cam.E;
          ctx.drawImage(spr, x - rw / 2 + Math.sin(tempo * 3 + l.fase) * 0.6, y + 2 * cam.E, rw, rh);
        }
      }
    }
  }
  ctx.restore();
}

// --------------------------------------------------------------
// grão de tela e verniz, presos à pintura (andam com a vista)
// --------------------------------------------------------------
function desenharGrao(ctx, cam) {
  if (!padraoGrao) padraoGrao = ctx.createPattern(elementoDe(grao), "repeat");
  ctx.save();
  const x0 = ((((cam.az - cam.fov / 2) * PX) % 270) + 270) % 270;
  const y0g = ((cam.sy % 270) + 270) % 270;
  ctx.translate(cam.x - x0 * cam.E, cam.y - y0g * cam.E);
  ctx.scale(cam.E, cam.E);
  ctx.fillStyle = padraoGrao;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(x0 - 2, y0g - 2, cam.sw + 4, cam.sh + 4);
  ctx.restore();
  // verniz amarelado, mais forte nas bordas de cima e de baixo
  ctx.save();
  const y0 = telaY(cam, 0), y1 = telaY(cam, ALTURA);
  const gr = ctx.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, "rgba(120,90,40,0.16)");
  gr.addColorStop(0.3, "rgba(255,230,180,0.04)");
  gr.addColorStop(0.75, "rgba(255,230,180,0.04)");
  gr.addColorStop(1, "rgba(80,60,30,0.2)");
  ctx.fillStyle = gr;
  ctx.fillRect(cam.x, cam.y, cam.w, cam.h);
  ctx.restore();
}

// ================================================================
// A VIDA: barcos, aves, gente, bondes
// ================================================================
let barcos = [], fumaca = [], esteiras = [];
let gaivotas = [], urubus = [], tesouroes = [], morcegos = [], vagalumes = [];
let pessoas = [], bondes = [], tilburis = [], pombos = [];
let cao = null, acendedor = null;
let filas = [];
let proximaPessoa = 0, proximoTilburi = 8;
const VENTO = 7;                // a fumaça vai para leste (px/s na tela de 360°)

// tabela da linha do casario (yCidade usa noise(); aqui só se consulta)
let ycTab = new Float32Array(3600);
function ycRapido(az) {
  const a = (((az % 360) + 360) % 360) * 10;
  const i = Math.floor(a), f = a - i;
  return ycTab[i % 3600] * (1 - f) + ycTab[(i + 1) % 3600] * f;
}
function costaEm(az) {
  return costa[Math.floor(((az % 360) + 360) % 360)];
}

function limparVida() {
  barcos = []; fumaca = []; esteiras = [];
  gaivotas = []; urubus = []; tesouroes = []; morcegos = []; vagalumes = [];
  pessoas = []; bondes = []; tilburis = []; pombos = []; filas = [];
  cao = null; acendedor = null; cintilas = [];
}

function criarVida() {
  limparVida();
  // --- na água ---
  barcos.push(novoBarco("barca", { lado: 0, espera: 4 }));
  barcos.push(novoBarco("barca", { lado: 1, espera: 22 }));
  for (let i = 0; i < 6; i++) barcos.push(novoBarco("falua", {}));
  for (let i = 0; i < 5; i++) barcos.push(novoBarco("bote", {}));
  barcos.push(novoBarco("vapor", { espera: 6 }));

  // --- no ar ---
  for (let i = 0; i < 26; i++) {
    gaivotas.push({ x: rnd(40, 110) * PX, y: HORIZ - rnd(20, 160), vx: rnd(-30, 30), vy: rnd(-5, 5), s: rnd(0.5, 1.1), fase: Math.random() * 6, plana: 0 });
  }
  const termicas = [{ az: 205, y: HORIZ - 70 }, { az: 236, y: HORIZ - 110 }, { az: 334, y: HORIZ - 50 }];
  for (let i = 0; i < 11; i++) {
    const t = termicas[i % termicas.length];
    urubus.push({ t, th: Math.random() * 6.28, w: rnd(0.35, 0.6) * (Math.random() < 0.5 ? -1 : 1), r: rnd(30, 80), alt: rnd(0, 60), s: rnd(0.7, 1.1) });
  }
  for (let i = 0; i < 3; i++) {
    tesouroes.push({ az: rnd(60, 160), y: HORIZ - rnd(300, 380), th: Math.random() * 6.28, w: rnd(0.08, 0.14), r: rnd(80, 160), s: rnd(0.9, 1.2) });
  }
  for (let i = 0; i < 90; i++) {
    let az = rnd(196, 252), y = 0;
    if (i % 3 === 0) az = rnd(318, 342);
    const yt = topo(2, az * PX);
    if (yt < 0) continue;
    y = rnd(yt + 4, ycRapido(az) - 2);
    vagalumes.push({ x: az * PX, y, per: rnd(1.6, 4.5), fase: Math.random() * 5 });
  }

  // --- no largo ---
  const c = CHAFARIZ, yb = yLargo(c.r), sb = escalaLargo(c.r);
  const x0 = (c.az - c.larg / 2) * PX, w = c.larg * PX;
  for (const i of [2, 6, 10, 14, 20, 24, 28, 32]) {
    filas.push({ x: x0 + 2 * sb + i * (w - 4 * sb) / 34, y: yb + 1.4 * sb * FZ, gente: [] });
  }
  for (let i = 0; i < 26; i++) {
    const p = pontoNoLargo(rnd(22, 40), rnd(9.0, 11.6));
    pombos.push({ x: p.x, y: p.y, z: 0, estado: "chao", fase: Math.random() * 6, alvo: null, prog: 0, dur: 1, vx: 0, ox: 0, oy: 0 });
  }
  cao = { x: pontoNoLargo(35, 11.2).x, y: pontoNoLargo(35, 11.2).y, estado: "deitado", espera: 8, fase: 0, dir: 1, alvo: null, tempoCorrida: 0 };
  bondes.push(novoBonde(0, 3));
  bondes.push(novoBonde(1, 30));
  for (let i = 0; i < 6; i++) morcegos.push({ lamp: i % LAMPIOES.length, fase: Math.random() * 20, s: rnd(0.8, 1.2) });
  // gente já presente
  for (let i = 0; i < 44; i++) {
    const p = novaPessoa(true);
    if (p) pessoas.push(p);
  }
  pessoas.push(novaVendedora());
}

function atualizarVida(dt) {
  dt = Math.min(dt, 0.05);
  for (const b of barcos) atualizarBarco(b, dt);
  atualizarFumacaEsteiras(dt);
  atualizarGaivotas(dt);
  for (const u of urubus) {
    u.th += u.w * dt;
    u.alt = 30 + 30 * Math.sin(tempo * 0.05 + u.r);
  }
  for (const t of tesouroes) {
    t.th += t.w * dt;
    t.az += 0.05 * dt;
  }
  atualizarLargo(dt);
}

// ================================================================
// BARCOS
// ================================================================
// a água vista como (azimute, t): t = 0 no horizonte, 1 no cais
function yNaAgua(az, t) {
  const yc = ycRapido(az);
  return Math.max(costaEm(az) + 2, HORIZ + 2 + t * (yc - HORIZ - 6));
}
function escalaNaAgua(az, y) {
  const yc = ycRapido(az);
  return 0.12 + 0.75 * limitar((y - HORIZ - 2) / (yc - HORIZ - 6), 0, 1);
}
function tMinimo(az) {
  const yc = ycRapido(az);
  return limitar((costaEm(az) + 4 - HORIZ - 2) / (yc - HORIZ - 6), 0, 0.95);
}
function aguaLivre(az, t) {
  return agua(az) > 0.92 && t >= tMinimo(az) && t <= 0.985;
}

const CAIS_BARCAS = { az: 52, t: 0.965 };
const CAIS_NITEROI = { az: 79, t: 0 };

function novoBarco(tipo, op) {
  const b = { tipo, az: 0, t: 0, dir: 1, v: 0, estado: "andando", espera: op.espera || 0, fase: Math.random() * 10, alvo: null, rastro: 0, fumo: 0, vela: escolha([[246, 240, 226], [232, 214, 170], [214, 170, 120], [240, 228, 206]]), luz: Math.random() < 0.7 };
  if (tipo === "barca") {
    b.lado = op.lado;
    const cais = b.lado === 0 ? CAIS_BARCAS : CAIS_NITEROI;
    b.az = cais.az; b.t = cais.t || tMinimo(cais.az) + 0.02;
    b.estado = "atracada";
    b.v = 13;
  } else if (tipo === "vapor") {
    b.az = 141; b.t = 0.06; b.estado = "fora"; b.v = 5; b.dir = -1;
  } else {
    const t0 = tipo === "bote" ? rnd(0.8, 0.97) : rnd(0.35, 0.92);
    let az = rnd(28, 150);
    for (let k = 0; k < 40 && !aguaLivre(az, t0); k++) { az = rnd(28, 150); }
    b.az = az; b.t = Math.max(t0, tMinimo(az) + 0.02);
    b.v = tipo === "bote" ? rnd(2.5, 3.5) : rnd(6, 9);
  }
  return b;
}

function escolherDestino(b) {
  for (let k = 0; k < 40; k++) {
    const t = b.tipo === "bote" ? rnd(0.78, 0.97) : rnd(0.3, 0.93);
    const az = b.tipo === "bote" ? b.az + rnd(-12, 12) : rnd(28, 152);
    if (aguaLivre(az, t)) return { az, t };
  }
  return { az: b.az, t: b.t };
}

function moverAte(b, alvo, dt) {
  const s = escalaNaAgua(b.az, yNaAgua(b.az, b.t));
  const dx = difAz(alvo.az, b.az) * PX, dy = (alvo.t - b.t) * 600;
  const d = Math.hypot(dx, dy);
  if (d < 2) return true;
  let passo = b.v * s * dt * (b.tipo === "falua" ? 0.75 + 0.25 * Math.sin(tempo * 0.3 + b.fase) : 1);
  passo = Math.min(passo, d);
  let ux = dx / d, uy = dy / d;
  // a falua bordeja: vai em zigue-zague contra o vento
  if (b.tipo === "falua") {
    const bordo = Math.sin(tempo * 0.07 + b.fase) > 0 ? 1 : -1;
    const ang = 0.5 * bordo;
    const nx = ux * Math.cos(ang) - uy * Math.sin(ang), ny = ux * Math.sin(ang) + uy * Math.cos(ang);
    ux = nx; uy = ny;
  }
  const naz = b.az + ux * passo / PX, nt = b.t + uy * passo / 600;
  if (aguaLivre(naz, nt) || b.tipo === "barca" || b.tipo === "vapor") {
    b.az = naz; b.t = limitar(nt, tMinimo(naz), 0.985);
  } else {
    b.alvo = escolherDestino(b);
  }
  if (Math.abs(ux) > 0.15) b.dir = ux > 0 ? 1 : -1;
  b.andou = passo / Math.max(dt, 1e-3);
  return false;
}

function atualizarBarco(b, dt) {
  b.fase += dt;
  b.andou = 0;
  if (b.tipo === "barca") {
    if (b.estado === "atracada") {
      b.espera -= dt;
      if (b.espera <= 0) {
        b.estado = "andando";
        b.alvo = b.lado === 0 ? { az: CAIS_NITEROI.az, t: tMinimo(CAIS_NITEROI.az) + 0.015 } : { az: CAIS_BARCAS.az, t: CAIS_BARCAS.t };
      }
    } else if (moverAte(b, b.alvo, dt)) {
      b.estado = "atracada";
      b.lado = 1 - b.lado;
      b.espera = rnd(18, 30);
      if (somLigado && camPrincipal && noCampo(camPrincipal, b.az * PX, 100)) apito(b.t);
    }
  } else if (b.tipo === "vapor") {
    if (b.estado === "fora") {
      b.espera -= dt;
      if (b.espera <= 0) { b.estado = "entrando"; b.az = 141; b.t = 0.06; b.alvo = { az: rnd(55, 70), t: rnd(0.45, 0.6) }; }
    } else if (b.estado === "entrando") {
      if (moverAte(b, b.alvo, dt)) { b.estado = "fundeado"; b.espera = rnd(70, 120); }
    } else if (b.estado === "fundeado") {
      b.espera -= dt;
      if (b.espera <= 0) { b.estado = "saindo"; b.alvo = { az: 141, t: 0.05 }; }
    } else if (moverAte(b, b.alvo, dt)) {
      b.estado = "fora"; b.espera = rnd(40, 90);
    }
  } else {
    if (b.espera > 0) { b.espera -= dt; }
    else {
      if (!b.alvo) b.alvo = escolherDestino(b);
      if (moverAte(b, b.alvo, dt)) {
        b.alvo = null;
        b.espera = b.tipo === "bote" ? rnd(3, 15) : rnd(0, 6);
      }
    }
  }
  // esteira e fumaça
  if (b.andou > 0.5 && b.estado !== "fora") {
    b.rastro -= dt;
    if (b.rastro <= 0 && esteiras.length < 300) {
      b.rastro = 0.18;
      const y = yNaAgua(b.az, b.t), s = escalaNaAgua(b.az, y);
      const popa = b.tipo === "barca" ? 0 : -b.dir * (b.tipo === "bote" ? 5 : 10) * s;
      esteiras.push({ x: b.az * PX + popa, y: y + 2 * s, s, idade: 0, rodas: b.tipo === "barca" });
    }
  }
  if ((b.tipo === "barca" || b.tipo === "vapor") && b.estado !== "fora") {
    b.fumo -= dt;
    const forte = b.estado === "andando" || b.estado === "entrando" || b.estado === "saindo";
    if (b.fumo <= 0 && fumaca.length < 320) {
      b.fumo = forte ? 0.09 : 0.45;
      const y = yNaAgua(b.az, b.t), s = escalaNaAgua(b.az, y);
      const ch = b.tipo === "barca" ? { x: 0, y: -30 } : { x: -2 * b.dir, y: -36 };
      fumaca.push({ x: b.az * PX + ch.x * s, y: y + ch.y * s, r: 2.2 * s, s, idade: 0, vida: rnd(5, 8) * (forte ? 1 : 0.6), cinza: rnd(60, 110) });
    }
  }
}

function atualizarFumacaEsteiras(dt) {
  for (const f of fumaca) {
    f.idade += dt;
    f.x += (VENTO * (0.4 + f.idade * 0.25)) * f.s * dt;
    f.y -= (5 - f.idade * 0.5) * f.s * dt;
    f.r += 2.6 * f.s * dt;
  }
  fumaca = fumaca.filter(f => f.idade < f.vida);
  for (const e of esteiras) e.idade += dt;
  esteiras = esteiras.filter(e => e.idade < 5);
}

// ---------------------------------------------------------------
// desenho dos barcos, em unidades de barco (1 unidade = s px na tela de 360°)
// ---------------------------------------------------------------
function corLonge(c, t) {
  const k = (1 - limitar(t, 0, 1)) * 0.45;
  return cor(c[0] + (BRUMA[0] - c[0]) * k, c[1] + (BRUMA[1] - c[1]) * k, c[2] + (BRUMA[2] - c[2]) * k);
}

function desenharBarco(ctx, cam, b) {
  if (b.tipo === "vapor" && b.estado === "fora") return;
  const y = yNaAgua(b.az, b.t), s = escalaNaAgua(b.az, y), xp = b.az * PX;
  if (!noCampo(cam, xp, 60 * s)) return;
  const X = telaX(cam, xp), Y = telaY(cam, y), k = s * cam.E;
  if (k < 0.05) return;
  const tt = (s - 0.12) / 0.75;
  const balanco = Math.sin(b.fase * 1.3) * 0.03;
  ctx.save();
  ctx.translate(X, Y + Math.sin(b.fase * 1.7) * 0.4 * k);
  ctx.rotate(balanco * (b.tipo === "bote" ? 1.5 : 0.5));
  ctx.scale(b.dir * k, k);
  ctx.lineCap = "round";
  if (b.tipo === "barca") desenharBarca(ctx, b, tt);
  else if (b.tipo === "falua") desenharFalua(ctx, b, tt);
  else if (b.tipo === "bote") desenharBote(ctx, b, tt);
  else desenharVapor(ctx, b, tt);
  ctx.restore();
  // reflexo
  ctx.fillStyle = corLonge([40, 60, 70], tt).replace("rgb", "rgba").replace(")", ",0.35)");
  ctx.fillRect(X - 20 * k, Y + 4 * k, 40 * k, 1.6 * k);
}

// barca de Niterói: ferry de rodas, duas proas, balancim no alto
function desenharBarca(ctx, b, t) {
  const casco = corLonge([36, 32, 30], t), branco = corLonge([238, 232, 216], t), escuro = corLonge([70, 64, 60], t);
  ctx.fillStyle = casco;
  ctx.beginPath();
  ctx.moveTo(-34, -3); ctx.quadraticCurveTo(0, -1, 34, -3); ctx.lineTo(30, 4); ctx.lineTo(-30, 4); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = branco;
  ctx.fillRect(-27, -10, 54, 7);
  ctx.fillRect(-15, -14, 30, 4);
  ctx.fillRect(-27, -15, 6, 5);
  ctx.fillRect(21, -15, 6, 5);
  // janelas (acesas à noite: ver luzes da vida)
  ctx.fillStyle = escuro;
  for (let i = -24; i <= 22; i += 4) ctx.fillRect(i, -8.5, 2, 2.6);
  // caixa da roda
  ctx.fillStyle = branco;
  ctx.beginPath(); ctx.arc(0, -3, 9, Math.PI, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = escuro;
  ctx.lineWidth = 0.6;
  for (let a = 0; a < 5; a++) {
    const ang = Math.PI + (a + 0.5) * Math.PI / 5;
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(Math.cos(ang) * 8, -3 + Math.sin(ang) * 8); ctx.stroke();
  }
  // chaminé
  ctx.fillStyle = corLonge([30, 28, 28], t);
  ctx.fillRect(-2.2, -30, 4.4, 16);
  ctx.fillStyle = corLonge([180, 60, 40], t);
  ctx.fillRect(-2.2, -27, 4.4, 2);
  // balancim (walking beam) que sobe e desce
  const mov = b.estado === "andando" ? Math.sin(b.fase * 4) * 3 : 0;
  ctx.strokeStyle = escuro;
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(5, -14); ctx.lineTo(8, -24); ctx.lineTo(11, -14); ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(1, -24 + mov); ctx.lineTo(8, -25); ctx.lineTo(15, -24 - mov); ctx.lineTo(8, -21); ctx.closePath(); ctx.stroke();
  // mastros e bandeiras
  ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-30, -15); ctx.lineTo(-30, -26); ctx.moveTo(30, -15); ctx.lineTo(30, -26); ctx.stroke();
  ctx.fillStyle = corLonge([60, 110, 70], t);
  const ond = Math.sin(b.fase * 6) * 0.8;
  ctx.fillRect(-30, -26, 4, 2.4 + ond * 0.3);
  ctx.fillRect(30, -26, 4, 2.4 - ond * 0.3);
  // espuma das rodas
  if (b.estado === "andando") {
    ctx.fillStyle = corLonge([240, 244, 240], t);
    for (let i = 0; i < 4; i++) ctx.fillRect(-10 + i * 5 + Math.sin(b.fase * 9 + i) * 1.5, 2.5, 3, 1.2);
  }
}

function desenharFalua(ctx, b, t) {
  ctx.fillStyle = corLonge([60, 44, 34], t);
  ctx.beginPath();
  ctx.moveTo(-10, -1); ctx.lineTo(11, -2); ctx.lineTo(8, 2.5); ctx.lineTo(-8, 2.5); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = corLonge([70, 56, 44], t);
  ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(1, -1); ctx.lineTo(1, -16); ctx.stroke();
  // vela latina: verga inclinada e o pano enfunado
  const enf = 1 + 0.12 * Math.sin(b.fase * 0.9);
  ctx.fillStyle = corLonge(b.vela, t);
  ctx.beginPath();
  ctx.moveTo(-9, -1.5);
  ctx.lineTo(9, -21);
  ctx.quadraticCurveTo(10 * enf, -8, 4, -1.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = corLonge([90, 70, 50], t);
  ctx.beginPath(); ctx.moveTo(-10, -0.5); ctx.lineTo(10, -22); ctx.stroke();
  // o barqueiro
  ctx.fillStyle = corLonge([200, 190, 170], t);
  ctx.fillRect(-7, -4.5, 1.6, 3.5);
}

function desenharBote(ctx, b, t) {
  ctx.fillStyle = corLonge([90, 60, 40], t);
  ctx.beginPath();
  ctx.moveTo(-6, -1); ctx.lineTo(6, -1.5); ctx.lineTo(4.5, 1.5); ctx.lineTo(-4.5, 1.5); ctx.closePath();
  ctx.fill();
  const remando = b.andou > 0.5;
  const a = remando ? Math.sin(b.fase * 3.2) : 0;
  ctx.fillStyle = corLonge([230, 224, 210], t);
  ctx.fillRect(-1.5, -4.5, 1.8, 3.6);
  ctx.fillStyle = corLonge([60, 40, 34], t);
  ctx.beginPath(); ctx.arc(-0.6, -5.3, 0.9, 0, 6.3); ctx.fill();
  ctx.strokeStyle = corLonge([120, 96, 70], t);
  ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(-0.6, -2.5); ctx.lineTo(-0.6 - 5 * Math.cos(a * 0.7), 1.5 + 0.8 * a); ctx.stroke();
  ctx.fillStyle = corLonge([40, 36, 34], t);
  ctx.fillRect(3, -3.5, 1.6, 2.6);
}

function desenharVapor(ctx, b, t) {
  const casco = corLonge([30, 28, 30], t);
  ctx.fillStyle = casco;
  ctx.beginPath();
  ctx.moveTo(-44, -5); ctx.lineTo(46, -6); ctx.lineTo(38, 5); ctx.lineTo(-38, 5); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = corLonge([170, 60, 44], t);
  ctx.fillRect(-38, 3, 76, 1.6);
  ctx.fillStyle = corLonge([236, 230, 214], t);
  ctx.fillRect(-16, -12, 30, 7);
  ctx.fillStyle = corLonge([40, 36, 36], t);
  for (let i = -30; i <= 34; i += 5) ctx.fillRect(i, -3, 1.2, 1.2);
  ctx.fillStyle = corLonge([200, 150, 60], t);
  ctx.fillRect(-4, -30, 8, 18);
  ctx.fillStyle = corLonge([30, 28, 28], t);
  ctx.fillRect(-4, -31, 8, 4);
  ctx.strokeStyle = corLonge([60, 50, 44], t);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-26, -5); ctx.lineTo(-26, -46); ctx.moveTo(24, -6); ctx.lineTo(24, -42);
  ctx.moveTo(-26, -40); ctx.lineTo(24, -38); ctx.moveTo(46, -6); ctx.lineTo(24, -40);
  ctx.stroke();
}

function desenharFumacaEsteiras(ctx, cam) {
  ctx.save();
  for (const e of esteiras) {
    if (!noCampo(cam, e.x, 40)) continue;
    const X = telaX(cam, e.x), Y = telaY(cam, e.y), k = e.s * cam.E;
    const a = 0.35 * (1 - e.idade / 5);
    ctx.fillStyle = cor(236, 240, 236, a);
    const w = (5 + e.idade * 5) * k;
    ctx.fillRect(X - w / 2, Y + e.idade * 0.8 * k, w, Math.max(0.6, 0.9 * k));
    if (e.rodas) ctx.fillRect(X - w / 2, Y - e.idade * 0.6 * k, w * 0.8, Math.max(0.5, 0.6 * k));
  }
  for (const f of fumaca) {
    if (!noCampo(cam, f.x, 60)) continue;
    const X = telaX(cam, f.x), Y = telaY(cam, f.y), r = f.r * cam.E;
    const a = 0.42 * (1 - f.idade / f.vida) * Math.min(1, f.idade * 4);
    ctx.fillStyle = cor(f.cinza + 40, f.cinza + 36, f.cinza + 30, a);
    ctx.beginPath(); ctx.arc(X, Y, Math.max(0.5, r), 0, 6.3); ctx.fill();
  }
  ctx.restore();
}

// ================================================================
// AVES
// ================================================================
function atualizarGaivotas(dt) {
  // alvo: o barco em movimento mais próximo do centro do bando
  let cx = 0, cy = 0;
  for (const g of gaivotas) { cx += g.x; cy += g.y; }
  cx /= gaivotas.length || 1; cy /= gaivotas.length || 1;
  let alvo = null, melhor = 1e9;
  for (const b of barcos) {
    if (b.andou < 0.5 || b.tipo === "bote") continue;
    const y = yNaAgua(b.az, b.t), x = b.az * PX;
    const d = Math.abs(x - cx) + Math.abs(y - cy);
    if (d < melhor) { melhor = d; alvo = { x, y: y - 40 * escalaNaAgua(b.az, y) - 20 }; }
  }
  for (const g of gaivotas) {
    let sx = 0, sy = 0, ax = 0, ay = 0, mx2 = 0, my2 = 0, n = 0;
    for (const o of gaivotas) {
      if (o === g) continue;
      const dx = o.x - g.x, dy = o.y - g.y, d2 = dx * dx + dy * dy;
      if (d2 > 3600) continue;
      n++;
      ax += o.vx; ay += o.vy; mx2 += o.x; my2 += o.y;
      if (d2 < 196) { sx -= dx / (d2 + 1) * 14; sy -= dy / (d2 + 1) * 14; }
    }
    let fx = 0, fy = 0;
    if (n > 0) {
      fx += (ax / n - g.vx) * 0.6 + (mx2 / n - g.x) * 0.25;
      fy += (ay / n - g.vy) * 0.6 + (my2 / n - g.y) * 0.25;
    }
    fx += sx * 20; fy += sy * 20;
    if (alvo) { fx += (alvo.x - g.x) * 0.12; fy += (alvo.y - g.y) * 0.12; }
    // limites: sobre a baía, abaixo das nuvens
    const az = g.x / PX;
    if (az < 32) fx += 40; if (az > 130) fx -= 40;
    if (g.y < HORIZ - 240) fy += 30;
    const piso = ycRapido(az) - 18;
    if (g.y > piso) fy -= 60;
    // um pouco de acaso
    fx += Math.sin(tempo * 0.7 + g.fase * 3) * 12;
    fy += Math.cos(tempo * 0.9 + g.fase * 2) * 8;
    g.vx += fx * dt; g.vy += fy * dt;
    const v = Math.hypot(g.vx, g.vy), vmax = 55 * g.s, vmin = 22 * g.s;
    if (v > vmax) { g.vx *= vmax / v; g.vy *= vmax / v; }
    if (v < vmin && v > 0) { g.vx *= vmin / v; g.vy *= vmin / v; }
    g.x += g.vx * dt; g.y += g.vy * dt;
    g.plana -= dt;
    if (g.plana < -2 && Math.random() < dt * 0.4) g.plana = rnd(1, 3);
    g.fase += dt * (g.plana > 0 ? 0 : 11);
  }
}

function desenharAves(ctx, cam) {
  const dia = astro.dia;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // tesourões, muito alto, asas finas e cauda em tesoura
  if (dia > 0.05) {
    ctx.strokeStyle = cor(40, 36, 40, 0.8 * dia);
    for (const t of tesouroes) {
      const xp = t.az * PX + Math.cos(t.th) * t.r, yp = t.y + Math.sin(t.th) * t.r * 0.25;
      if (!noCampo(cam, xp, 30)) continue;
      const X = telaX(cam, xp), Y = telaY(cam, yp), k = t.s * cam.E;
      ctx.lineWidth = Math.max(0.7, 1.1 * k);
      ctx.beginPath();
      ctx.moveTo(X - 11 * k, Y - 1 * k); ctx.lineTo(X - 5 * k, Y + 1.5 * k); ctx.lineTo(X - 1 * k, Y - 1.5 * k);
      ctx.lineTo(X, Y); ctx.lineTo(X + 1 * k, Y - 1.5 * k); ctx.lineTo(X + 5 * k, Y + 1.5 * k); ctx.lineTo(X + 11 * k, Y - 1 * k);
      ctx.moveTo(X, Y); ctx.lineTo(X - 1.5 * k, Y + 4 * k); ctx.moveTo(X, Y); ctx.lineTo(X + 1.5 * k, Y + 4 * k);
      ctx.stroke();
    }
    // urubus nas térmicas
    const termico = suave(astro.sol.el, 6, 20);
    if (termico > 0.02) {
      ctx.fillStyle = cor(30, 26, 26, 0.9 * termico);
      for (const u of urubus) {
        const xp = u.t.az * PX + Math.cos(u.th) * u.r, yp = u.t.y - u.alt + Math.sin(u.th) * u.r * 0.28;
        if (!noCampo(cam, xp, 30)) continue;
        const X = telaX(cam, xp), Y = telaY(cam, yp), k = u.s * cam.E;
        const inclina = Math.cos(u.th) * 0.35;
        ctx.save();
        ctx.translate(X, Y);
        ctx.rotate(inclina);
        ctx.beginPath();
        ctx.moveTo(-9 * k, -0.6 * k); ctx.quadraticCurveTo(-4 * k, -1.8 * k, 0, -0.4 * k);
        ctx.quadraticCurveTo(4 * k, -1.8 * k, 9 * k, -0.6 * k);
        ctx.lineTo(8 * k, 0.3 * k); ctx.lineTo(0, 0.9 * k); ctx.lineTo(-8 * k, 0.3 * k);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }
  // gaivotas
  const gv = suave(astro.sol.el, -6, 2);
  if (gv > 0.02) {
    for (const g of gaivotas) {
      if (!noCampo(cam, g.x, 20)) continue;
      const X = telaX(cam, g.x), Y = telaY(cam, g.y), k = g.s * cam.E * 0.8;
      const bate = g.plana > 0 ? 0.25 : Math.sin(g.fase);
      ctx.strokeStyle = cor(232, 232, 228, gv);
      ctx.lineWidth = Math.max(0.6, 1.2 * k);
      ctx.beginPath();
      ctx.moveTo(X - 6 * k, Y - bate * 3 * k);
      ctx.quadraticCurveTo(X - 2.5 * k, Y - (1 + bate * 2) * k, X, Y);
      ctx.quadraticCurveTo(X + 2.5 * k, Y - (1 + bate * 2) * k, X + 6 * k, Y - bate * 3 * k);
      ctx.stroke();
      ctx.strokeStyle = cor(40, 40, 44, gv);
      ctx.lineWidth = Math.max(0.5, 0.8 * k);
      ctx.beginPath();
      ctx.moveTo(X - 6 * k, Y - bate * 3 * k); ctx.lineTo(X - 4.8 * k, Y - (bate * 2.6 + 0.4) * k);
      ctx.moveTo(X + 6 * k, Y - bate * 3 * k); ctx.lineTo(X + 4.8 * k, Y - (bate * 2.6 + 0.4) * k);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ================================================================
// O LARGO
// ================================================================
function pontoNoLargo(az, r) {
  return { x: az * PX, y: yLargo(r) };
}

const ENTRADAS = [[11.3, 8.8], [11.3, 10.6], [11.3, 11.9], [46.7, 9.0], [46.7, 10.6], [46.7, 11.9], [14.8, 7.45], [28.2, 7.45], [33, 7.45], [39.5, 7.45], [43.6, 7.45]];

const ROUPAS = [[40, 38, 44], [60, 52, 46], [236, 232, 220], [228, 222, 206], [90, 80, 64], [50, 60, 80], [120, 40, 40], [70, 90, 70], [200, 180, 140], [150, 130, 110]];
const VESTIDOS = [[110, 40, 50], [60, 70, 100], [230, 220, 200], [90, 100, 70], [160, 120, 90], [40, 36, 40], [200, 170, 160]];
const PELES = [[236, 200, 170], [214, 170, 130], [180, 130, 96], [140, 96, 66], [100, 68, 48], [76, 52, 40]];

function gentePorHora(h) {
  if (h < 5) return 3;
  if (h < 6.5) return 10;
  if (h < 8) return 30;
  if (h < 18.3) return 64;
  if (h < 20) return 40;
  if (h < 22.5) return 18;
  return 6;
}

function novaPessoa(noMeio, soPassante) {
  const h = relogio.hora;
  const e = escolha(ENTRADAS);
  let p0 = pontoNoLargo(e[0], e[1]);
  if (noMeio) p0 = pontoNoLargo(rnd(15, 44), rnd(8.9, 11.9));
  const r = Math.random();
  let tipo = "passante";
  const noite = h >= 20 || h < 5;
  if (soPassante) tipo = "passante";
  else if (!noite && r < 0.22) tipo = "aguadeiro";
  else if (!noite && r < 0.3 && h > 7 && h < 18) tipo = "crianca";
  else if (noite && r < 0.35) tipo = "boemio";
  const mulher = tipo !== "aguadeiro" && tipo !== "boemio" && Math.random() < 0.4;
  const p = {
    tipo, x: p0.x, y: p0.y, vx: 0, vy: 0, fase: Math.random() * 6, estado: "andando", espera: 0,
    vel: tipo === "crianca" ? rnd(1.6, 2.4) : rnd(1.05, 1.45), alt: tipo === "crianca" ? rnd(1.05, 1.25) : rnd(1.6, 1.8),
    mulher, pele: escolha(PELES), roupa: mulher ? escolha(VESTIDOS) : escolha(ROUPAS), calca: escolha([[40, 38, 40], [70, 64, 56], [220, 214, 200], [110, 96, 80]]),
    chapeu: mulher ? escolha(["touca", "nenhum", "sombrinha", "turbante"]) : escolha(["cartola", "coco", "palha", "palha", "bone", "nenhum"]),
    carga: 0, plano: [], alvo: null, dir: 1, fila: null
  };
  if (tipo === "aguadeiro") { p.chapeu = escolha(["palha", "nenhum", "bone"]); p.roupa = escolha([[230, 226, 214], [200, 190, 170], [150, 140, 120]]); p.vel = rnd(0.9, 1.2); p.plano = ["fila"]; }
  else if (tipo === "boemio") { p.plano = ["quiosque", "sair"]; p.chapeu = escolha(["cartola", "coco", "palha"]); }
  else if (tipo === "crianca") { p.plano = ["brincar", "brincar", "sair"]; p.chapeu = escolha(["nenhum", "bone", "palha"]); }
  else if (soPassante) p.plano = ["sair"];
  else {
    const q = Math.random();
    if (q < 0.25) p.plano = ["bonde"];
    else if (q < 0.45) p.plano = ["quiosque", "sair"];
    else if (q < 0.55) p.plano = ["passear", "sair"];
    else p.plano = ["sair"];
  }
  proximoPasso(p);
  return p;
}

function novaVendedora(chegando) {
  const q = pontoNoLargo(PONTO.az - 1.6, PONTO.r + 0.5);
  const v = { tipo: "vendedora", x: q.x, y: q.y, vx: 0, vy: 0, fase: 0, estado: "sentada", espera: 0, vel: 1, alt: 1.6, mulher: true, pele: escolha(PELES.slice(2)), roupa: [236, 230, 214], calca: [200, 60, 50], chapeu: "turbante", carga: 0, plano: [], alvo: q, dir: 1, passo: "vender" };
  if (chegando) {
    const e = pontoNoLargo(50.6, 11.2);
    v.x = e.x; v.y = e.y; v.estado = "andando";
  }
  return v;
}

function proximoPasso(p) {
  const passo = p.plano.shift() || "sair";
  p.passo = passo;
  p.estado = "andando";
  if (passo === "sair") {
    const e = escolha(ENTRADAS);
    p.alvo = pontoNoLargo(e[0], e[1]);
  } else if (passo === "quiosque") {
    const a = rnd(0, 6.28);
    p.q = escolha(QUIOSQUES);
    p.alvo = pontoNoLargo(p.q.az + Math.cos(a) * 1.3, p.q.r + 0.4 + Math.abs(Math.sin(a)) * 0.4);
  } else if (passo === "bonde") {
    p.alvo = pontoNoLargo(PONTO.az + rnd(-1.4, 1.4), PONTO.r + rnd(0.15, 0.6));
  } else if (passo === "brincar") {
    // as crianças correm atrás dos pombos
    const noChao = pombos.filter(pb => pb.estado === "chao");
    if (noChao.length) { const pb = escolha(noChao); p.alvo = { x: pb.x, y: pb.y }; }
    else p.alvo = pontoNoLargo(rnd(15, 44), rnd(9.0, 11.9));
  } else if (passo === "passear") {
    p.alvo = pontoNoLargo(rnd(15, 44), rnd(9.0, 11.9));
  } else if (passo === "fila") {
    let melhor = filas[0];
    for (const f of filas) if (f.gente.length < melhor.gente.length) melhor = f;
    p.fila = melhor;
    melhor.gente.push(p);
    p.alvo = lugarNaFila(melhor, melhor.gente.length - 1);
  }
}

function lugarNaFila(f, i) {
  const s = sLargo(f.y);
  return { x: f.x + (i % 2 ? 0.25 : -0.25) * s, y: f.y + i * 0.95 * s * FZ };
}

function atualizarLargo(dt) {
  const h = relogio.hora;
  // gente que chega
  proximaPessoa -= dt;
  const alvoGente = gentePorHora(h);
  if (proximaPessoa <= 0 && pessoas.length < alvoGente + 2) {
    pessoas.push(novaPessoa(false));
    proximaPessoa = rnd(0.5, 2.2) * (pessoas.length < alvoGente ? 1 : 3);
  }
  // a vendedora vai embora ao anoitecer e volta de manhã
  const temVendedora = pessoas.some(p => p.tipo === "vendedora");
  if (!temVendedora && h > 7 && h < 17) pessoas.push(novaVendedora(true));
  // um guarda-noturno, com a sua lanterna
  const temGuarda = pessoas.some(p => p.tipo === "guarda");
  if (!temGuarda && (h > 19.5 || h < 5)) {
    const e = pontoNoLargo(7.4, 11.6);
    pessoas.push({ tipo: "guarda", x: e.x, y: e.y, vx: 0, vy: 0, fase: 0, estado: "andando", espera: 0, vel: 0.8, alt: 1.75, mulher: false, pele: escolha(PELES), roupa: [40, 44, 54], calca: [30, 30, 36], chapeu: "bone", carga: 0, plano: ["ronda", "ronda", "ronda", "ronda", "sair"], alvo: null, dir: 1 });
    proximoPassoGuarda(pessoas[pessoas.length - 1]);
  }

  for (const p of pessoas) atualizarPessoa(p, dt);
  pessoas = pessoas.filter(p => !p.fim);
  // as filas andam
  for (const f of filas) {
    f.gente = f.gente.filter(p => !p.fim && p.fila === f);
    for (let i = 0; i < f.gente.length; i++) {
      const p = f.gente[i];
      if (p.estado === "andando" || p.estado === "fila") {
        p.alvo = lugarNaFila(f, i);
        if (i === 0 && p.estado === "fila") { p.estado = "enchendo"; p.espera = rnd(6, 10); }
      }
    }
  }
  for (const b of bondes) atualizarBonde(b, dt);
  atualizarTilburis(dt);
  atualizarPombos(dt);
  atualizarCao(dt);
  atualizarAcendedor(dt);
  for (const l of lampioesLargo) {
    if (!l) continue;
    l.aceso += ((l.alvo || 0) - l.aceso) * Math.min(1, dt * 2.5);
  }
}

function proximoPassoGuarda(p) {
  const passo = p.plano.shift() || "sair";
  p.passo = passo;
  p.estado = "andando";
  if (passo === "sair") { const e = escolha(ENTRADAS); p.alvo = pontoNoLargo(e[0], e[1]); }
  else { const l = escolha(LAMPIOES); p.alvo = pontoNoLargo(l[0] + 0.5, l[1] + 0.3); }
}

function atualizarPessoa(p, dt) {
  if (p.tipo === "vendedora" && p.estado === "sentada") {
    p.fase += dt;
    if (relogio.hora > 17.3 || relogio.hora < 7) { p.estado = "andando"; p.plano = []; p.passo = "sair"; const e = escolha(ENTRADAS); p.alvo = pontoNoLargo(e[0], e[1]); }
    else return;
  }
  if (p.estado === "esperando" || p.estado === "enchendo" || p.estado === "parado") {
    p.espera -= dt;
    p.vx *= 0.8; p.vy *= 0.8;
    if (p.estado === "enchendo" && p.espera <= 0) {
      p.carga = 1;
      p.fila = null;
      p.vel *= 0.8;
      p.plano = ["sair"];
      proximoPasso(p);
    } else if (p.estado === "parado" && p.espera <= 0) {
      if (p.tipo === "guarda") proximoPassoGuarda(p); else proximoPasso(p);
    }
    if (p.estado === "esperando") {
      // esperando o bonde: se um parar, embarca
      for (const b of bondes) {
        if (b.estado === "parado") {
          const bp = posicaoBonde(b);
          if (Math.abs(bp.x - p.x) < 40) { p.estado = "embarcando"; p.alvo = { x: bp.x - b.dir * 1.2 * sLargo(bp.y), y: bp.y + 0.2 }; p.bonde = b; }
        }
      }
    }
    if (p.estado !== "embarcando") return;
  }
  const s = sLargo(p.y);
  const dxm = (p.alvo.x - p.x) / s, dym = (p.alvo.y - p.y) / (s * FZ);
  const d = Math.hypot(dxm, dym);
  if (p.estado === "embarcando") {
    if (!p.bonde || p.bonde.estado !== "parado") { p.estado = "andando"; p.plano = ["sair"]; proximoPasso(p); return; }
    if (d < 0.6) { p.fim = true; p.bonde.passageiros = Math.min(12, p.bonde.passageiros + 1); return; }
  }
  if (d < 0.35 && p.estado === "andando") {
    if (p.passo === "sair") { p.fim = true; return; }
    if (p.passo === "vender") { p.estado = "sentada"; p.vx = 0; p.vy = 0; return; }
    if (p.passo === "fila") { p.estado = "fila"; return; }
    if (p.passo === "bonde") { p.estado = "esperando"; p.espera = 999; return; }
    if (p.passo === "quiosque") { p.estado = "parado"; p.espera = p.tipo === "boemio" ? rnd(30, 90) : rnd(4, 14); p.dir = p.x < (p.q || QUIOSQUE).az * PX ? 1 : -1; return; }
    if (p.passo === "ronda") { p.estado = "parado"; p.espera = rnd(3, 8); return; }
    p.estado = "parado"; p.espera = p.tipo === "crianca" ? rnd(0.5, 2) : rnd(1, 4);
    return;
  }
  if (p.estado === "fila") {
    if (d < 0.2) { p.vx *= 0.7; p.vy *= 0.7; p.fase = 0; return; }
  }
  // velocidade desejada (m/s), mais devagar ao chegar
  const vel = p.vel * (p.carga ? 0.8 : 1) * Math.min(1, d / 1.2 + 0.3);
  let ux = dxm / (d || 1) * vel, uy = dym / (d || 1) * vel;
  // separação das outras pessoas
  for (const o of pessoas) {
    if (o === p) continue;
    const ox = (p.x - o.x) / s, oy = (p.y - o.y) / (s * FZ);
    const d2 = ox * ox + oy * oy;
    if (d2 < 0.8 && d2 > 0.0001) { ux += ox / d2 * 0.25; uy += oy / d2 * 0.25; }
  }
  // obstáculos: chafariz, quiosque, árvores
  const c = CHAFARIZ;
  const azp = p.x / PX, rp = rLargo(p.y);
  if (azp > c.az - c.larg / 2 - 0.6 && azp < c.az + c.larg / 2 + 0.6 && rp < c.r + 0.35 && p.passo !== "fila") uy += 1.6;
  for (const q of QUIOSQUES) {
    const qx = (p.x - q.az * PX) / s, qy = (p.y - yLargo(q.r)) / (s * FZ), dq = Math.hypot(qx, qy);
    if (dq < 2.6) { ux += qx / (dq * dq + 0.2) * 1.2; uy += qy / (dq * dq + 0.2) * 1.2; }
  }
  // o bonde vem aí: sai da frente
  for (const b of bondes) {
    if (b.estado === "fora") continue;
    const bp = posicaoBonde(b);
    const lx = (p.x - bp.x) / s, ly = (p.y - bp.y) / (s * FZ);
    if (Math.abs(ly) < 1.6 && lx * b.dir > -6 && lx * b.dir < 12) uy += (ly >= 0 ? 1 : -1) * 2.2;
  }
  p.vx += (ux - p.vx) * Math.min(1, dt * 5);
  p.vy += (uy - p.vy) * Math.min(1, dt * 5);
  p.x += p.vx * s * dt;
  p.y += p.vy * s * FZ * dt;
  p.y = limitar(p.y, yLargo(LARGO.r0) - 2, yLargo(LARGO.r1 + 0.1));
  if (Math.abs(p.vx) > 0.1) p.dir = p.vx > 0 ? 1 : -1;
  p.fase += Math.hypot(p.vx, p.vy) * dt * 5.5;
}

// ---------------------------------------------------------------
// bondes de burro
// ---------------------------------------------------------------
function novoBonde(linha, espera) {
  return { linha, dir: linha === 0 ? 1 : -1, az: 0, estado: "fora", espera, vel: 0, fase: 0, passageiros: 4 + Math.floor(Math.random() * 6), parou: false, empacou: false, sineta: 0 };
}

function posicaoBonde(b) {
  const r = rTrilho(b.az, b.linha);
  return { x: b.az * PX, y: yLargo(r) + 0.3 * escalaLargo(r) * FZ, r };
}

function atualizarBonde(b, dt) {
  const h = relogio.hora;
  if (b.estado === "fora") {
    b.espera -= dt;
    const servico = h > 5.5 && h < 23.6;
    if (b.espera <= 0 && servico) {
      b.estado = "andando";
      b.az = b.dir > 0 ? LARGO.az0 - 4 : LARGO.az1 + 4;
      b.parou = false;
      b.empacou = Math.random() < 0.3;
      b.lugarEmpaca = rnd(14, 46);
      b.passageiros = 3 + Math.floor(Math.random() * 7);
    }
    return;
  }
  const s = escalaLargo(rTrilho(b.az, b.linha));
  const alvoVel = b.estado === "andando" ? 3.1 : 0;
  b.vel += (alvoVel - b.vel) * Math.min(1, dt * (alvoVel > b.vel ? 0.6 : 1.8));
  b.az += b.dir * b.vel * s * dt / PX;
  b.fase += b.vel * dt * 2.2;
  b.sineta -= dt;
  if (b.estado === "andando") {
    // o ponto
    const pontoAz = PONTO.az + (b.dir > 0 ? -1.2 : 1.2);
    if (!b.parou && (b.az - pontoAz) * b.dir > -0.4 && (b.az - pontoAz) * b.dir < 0.6) {
      b.estado = "parado"; b.espera = rnd(8, 12); b.parou = true;
      tocarSineta(b);
      // desce gente
      const n = Math.floor(Math.random() * 3);
      const bp = posicaoBonde(b);
      for (let i = 0; i < n && b.passageiros > 0; i++) {
        b.passageiros--;
        const p = novaPessoa(false, true);
        p.x = bp.x - b.dir * (1 + i) * s; p.y = bp.y + 1.2 * s * FZ;
        pessoas.push(p);
      }
    }
    // a mula empaca
    if (b.empacou && (b.az - b.lugarEmpaca) * b.dir > 0 && Math.abs(b.az - pontoAz) > 3) {
      b.empacou = false;
      b.estado = "empacado"; b.espera = rnd(5, 9);
      tocarSineta(b);
    }
    if (b.az < LARGO.az0 - 5 || b.az > LARGO.az1 + 5) {
      b.estado = "fora";
      b.espera = h > 20 || h < 6.5 ? rnd(40, 90) : rnd(10, 30);
    }
  } else {
    b.espera -= dt;
    if (b.estado === "empacado" && b.sineta <= 0 && Math.random() < dt * 0.7) tocarSineta(b);
    if (b.espera <= 0) { b.estado = "andando"; tocarSineta(b); }
  }
}

// ---------------------------------------------------------------
// tílburis
// ---------------------------------------------------------------
function atualizarTilburis(dt) {
  proximoTilburi -= dt;
  const h = relogio.hora;
  if (proximoTilburi <= 0 && tilburis.length < 2 && h > 6 && h < 23) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    tilburis.push({ az: dir > 0 ? LARGO.az0 - 3 : LARGO.az1 + 3, dir, fase: 0, vel: rnd(3.5, 4.5), r: RUA_TILBURI + rnd(-0.2, 0.2), cor: escolha([[30, 30, 34], [50, 36, 30], [36, 44, 40]]), cavalo: escolha([[90, 60, 40], [60, 44, 34], [140, 120, 100], [40, 34, 30]]) });
    proximoTilburi = rnd(12, 40);
  }
  for (const t of tilburis) {
    const s = escalaLargo(t.r);
    t.az += t.dir * t.vel * s * dt / PX;
    t.fase += t.vel * dt * 2.6;
  }
  tilburis = tilburis.filter(t => t.az > LARGO.az0 - 4 && t.az < LARGO.az1 + 4);
}

// ---------------------------------------------------------------
// pombos: bicam o chão e levantam voo juntos quando algo se aproxima
// ---------------------------------------------------------------
function ameacasNoLargo() {
  const lista = [];
  for (const b of bondes) { if (b.estado !== "fora") { const p = posicaoBonde(b); lista.push({ x: p.x + b.dir * 4 * escalaLargo(p.r), y: p.y, raio: 6 }); } }
  for (const t of tilburis) lista.push({ x: t.az * PX + t.dir * 2 * escalaLargo(t.r), y: yLargo(t.r), raio: 5 });
  for (const p of pessoas) { if (p.tipo === "crianca") lista.push({ x: p.x, y: p.y, raio: 3.5 }); }
  if (cao && cao.estado === "correndo") lista.push({ x: cao.x, y: cao.y, raio: 4 });
  return lista;
}

function atualizarPombos(dt) {
  const dia = relogio.hora > 6 && relogio.hora < 18.2;
  const perigos = ameacasNoLargo();
  for (const pb of pombos) {
    pb.fase += dt;
    if (pb.estado === "chao") {
      if (!dia) { voar(pb, true); continue; }
      const s = sLargo(pb.y);
      for (const q of perigos) {
        const d = Math.hypot((q.x - pb.x) / s, (q.y - pb.y) / (s * FZ));
        if (d < q.raio) {
          voar(pb, false);
          // os vizinhos vão junto
          for (const o of pombos) {
            if (o.estado === "chao" && Math.hypot((o.x - pb.x) / s, (o.y - pb.y) / (s * FZ)) < 5) voar(o, false, pb.alvo);
          }
          break;
        }
      }
      if (pb.estado === "chao" && Math.random() < dt * 0.3) {
        pb.x += rnd(-0.4, 0.4) * s;
        pb.y += rnd(-0.4, 0.4) * s * FZ;
      }
    } else if (pb.estado === "voando") {
      pb.prog += dt / pb.dur;
      if (pb.prog >= 1) {
        if (pb.embora || !dia) { pb.estado = "longe"; pb.espera = rnd(5, 20); continue; }
        pb.estado = "chao"; pb.x = pb.alvo.x; pb.y = pb.alvo.y; pb.z = 0;
      } else {
        const u = pb.prog;
        pb.x = interp(pb.de.x, pb.alvo.x, u) + pb.ox * Math.sin(u * Math.PI);
        pb.y = interp(pb.de.y, pb.alvo.y, u) + pb.oy * Math.sin(u * Math.PI);
        pb.z = Math.sin(u * Math.PI) * pb.altura;
      }
    } else {
      pb.espera -= dt;
      if (pb.espera <= 0 && dia) {
        // volta voando de cima
        const p = pontoNoLargo(rnd(20, 40), rnd(9.0, 11.5));
        pb.de = { x: p.x + rnd(-80, 80), y: p.y - 60 }; pb.alvo = p; pb.prog = 0; pb.dur = rnd(2, 4); pb.altura = 0; pb.ox = 0; pb.oy = 0; pb.estado = "voando"; pb.embora = false;
      }
    }
  }
}

function voar(pb, embora, alvoComum) {
  pb.estado = "voando";
  pb.de = { x: pb.x, y: pb.y };
  pb.embora = embora;
  if (embora) pb.alvo = { x: pb.x + rnd(-200, 200), y: pb.y - rnd(150, 260) };
  else if (alvoComum) pb.alvo = { x: alvoComum.x + rnd(-12, 12), y: alvoComum.y + rnd(-6, 6) };
  else pb.alvo = pontoNoLargo(rnd(16, 42), rnd(9.0, 11.6));
  pb.prog = 0;
  pb.dur = rnd(2.2, 4);
  pb.altura = rnd(4, 9);
  pb.ox = rnd(-15, 15); pb.oy = rnd(-20, -5);
}

// ---------------------------------------------------------------
// o cachorro, que corre atrás do bonde
// ---------------------------------------------------------------
function atualizarCao(dt) {
  const c = cao;
  if (!c) return;
  c.fase += dt;
  const s = sLargo(c.y);
  if (c.estado === "deitado" || c.estado === "parado") {
    c.espera -= dt;
    for (const b of bondes) {
      if (b.estado !== "andando") continue;
      const bp = posicaoBonde(b);
      if (Math.abs(bp.x - c.x) / s < 14 && Math.abs(bp.y - c.y) / (s * FZ) < 8 && Math.random() < dt * 1.5) {
        c.estado = "correndo"; c.bonde = b; c.tempoCorrida = rnd(5, 9);
        latir();
      }
    }
    if (c.espera <= 0 && c.estado !== "correndo") {
      c.estado = "andando";
      c.alvo = pontoNoLargo(rnd(18, 42), rnd(10.4, 11.8));
    }
    return;
  }
  let alvo = c.alvo, vel = 1.2;
  if (c.estado === "correndo") {
    const b = c.bonde, bp = posicaoBonde(b);
    alvo = { x: bp.x + b.dir * 5 * s, y: bp.y + 1.4 * s * FZ };
    vel = 4.6;
    c.tempoCorrida -= dt;
    if (Math.random() < dt * 1.2) latir();
    if (c.tempoCorrida <= 0 || b.estado === "fora") { c.estado = "andando"; c.alvo = pontoNoLargo(rnd(26, 38), rnd(10.6, 11.8)); }
  }
  const dx = (alvo.x - c.x) / s, dy = (alvo.y - c.y) / (s * FZ), d = Math.hypot(dx, dy);
  if (d < 0.4 && c.estado === "andando") { c.estado = Math.random() < 0.5 ? "deitado" : "parado"; c.espera = rnd(6, 20); return; }
  const v = Math.min(vel, d * 2);
  c.x += dx / (d || 1) * v * s * dt;
  c.y += dy / (d || 1) * v * s * FZ * dt;
  if (Math.abs(dx) > 0.05) c.dir = dx > 0 ? 1 : -1;
  c.passo = (c.passo || 0) + v * dt * 6;
}

// ---------------------------------------------------------------
// o acendedor de lampiões
// ---------------------------------------------------------------
function estadoEsperadoDosLampioes() {
  return relogio.hora >= 12 ? astro.ev > 0.01 : astro.amanhecer < 0.55;
}

function atualizarAcendedor(dt) {
  const querAceso = estadoEsperadoDosLampioes();
  const pendentes = [];
  for (let i = 0; i < lampioesLargo.length; i++) {
    const l = lampioesLargo[i];
    if (l && (l.alvo || 0) !== (querAceso ? 1 : 0)) pendentes.push(i);
  }
  // com o tempo correndo depressa (ou num salto do relógio), não há acendedor que dê conta
  if (relogio.salto || RITMOS[relogio.ritmo] > 8) {
    for (const l of lampioesLargo) { if (l) { l.alvo = querAceso ? 1 : 0; l.aceso = l.alvo; } }
    acendedor = null;
    return;
  }
  if (!acendedor) {
    if (pendentes.length === 0) return;
    const e = pontoNoLargo(11.3, 8.8);
    acendedor = { tipo: "acendedor", x: e.x, y: e.y, vx: 0, vy: 0, fase: 0, estado: "andando", espera: 0, vel: 1.7, alt: 1.72, mulher: false, pele: escolha(PELES), roupa: [70, 64, 56], calca: [50, 46, 42], chapeu: "bone", carga: 0, dir: 1, vara: 0, acender: querAceso };
  }
  const a = acendedor;
  a.fase += dt;
  a.acender = querAceso;
  if (a.estado === "acendendo") {
    a.espera -= dt;
    a.vara = Math.min(1, a.vara + dt * 1.8);
    if (a.espera <= 0) {
      const l = lampioesLargo[a.lamp];
      l.alvo = querAceso ? 1 : 0;
      a.estado = "andando";
      a.lamp = undefined;
    }
    return;
  }
  a.vara = Math.max(0, a.vara - dt * 2);
  if (a.lamp === undefined) {
    // o lampião pendente mais perto
    let melhor = -1, dm = 1e9;
    for (const i of pendentes) {
      const l = lampioesLargo[i];
      const d = Math.abs(l.x - a.x) + Math.abs(l.y - a.y) * 2;
      if (d < dm) { dm = d; melhor = i; }
    }
    if (melhor < 0) {
      a.lamp = -1;
      const e = escolha(ENTRADAS);
      a.saida = pontoNoLargo(e[0], e[1]);
    } else a.lamp = melhor;
  }
  let alvo;
  if (a.lamp === -1) alvo = a.saida;
  else { const l = lampioesLargo[a.lamp]; alvo = { x: l.x - 0.7 * l.s, y: l.y + 0.25 * l.s * FZ }; }
  const s = sLargo(a.y);
  const dx = (alvo.x - a.x) / s, dy = (alvo.y - a.y) / (s * FZ), d = Math.hypot(dx, dy);
  // atrasado? corre
  const atraso = a.acender ? limitar((astro.escuro - 0.6) * 4, 0, 1) : 0;
  const vel = a.vel + 1.9 * atraso;
  if (d < 0.3) {
    if (a.lamp === -1) { acendedor = null; return; }
    a.estado = "acendendo"; a.espera = 1.3; a.dir = 1;
    return;
  }
  const v = Math.min(vel, d * 2);
  a.vx = dx / d * v; a.vy = dy / d * v;
  a.x += a.vx * s * dt;
  a.y += a.vy * s * FZ * dt;
  if (Math.abs(dx) > 0.05) a.dir = dx > 0 ? 1 : -1;
  a.fase += v * dt * 5;
}

// ================================================================
// DESENHO DA VIDA
// ================================================================
function desenharVida(ctx, cam, lente) {
  // água
  desenharFumacaEsteiras(ctx, cam);
  const visiveis = barcos.slice().sort((p, q) => p.t - q.t);
  for (const b of visiveis) desenharBarco(ctx, cam, b);
  desenharAves(ctx, cam);
  // o largo
  if (noCampo(cam, 29 * PX, 20 * PX) && cam.sy + cam.sh > yLargo(LARGO.r0) - 40) desenharLargo(ctx, cam);
}

// luz local dos lampiões do largo (0..1) num ponto
function luzDosLampioes(x, y) {
  if (astro.escuro < 0.3) return 0;
  let m = 0;
  for (const l of lampioesLargo) {
    if (!l || l.aceso < 0.05) continue;
    const dx = (x - l.x) / l.s, dy = (y - l.y) / (l.s * FZ);
    const k = l.aceso * Math.exp(-(dx * dx + dy * dy) / 40);
    if (k > m) m = k;
  }
  return m * astro.escuro;
}

// cor de alguém no largo: a cor da hora, aquecida pela luz do lampião
function corPerto(c, ll, a) {
  if (ll < 0.03) return cor(c[0], c[1], c[2], a);
  const base = cor(c[0], c[1], c[2]).slice(4, -1).split(",").map(Number);
  const q = [c[0] * 1.0, c[1] * 0.82, c[2] * 0.55];
  const r = Math.round(base[0] + (q[0] - base[0]) * ll * 0.85), g = Math.round(base[1] + (q[1] - base[1]) * ll * 0.85), b = Math.round(base[2] + (q[2] - base[2]) * ll * 0.85);
  return a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
}

function desenharLargo(ctx, cam) {
  const itens = [];
  for (const p of pessoas) itens.push({ y: p.y, k: 0, o: p });
  if (acendedor) itens.push({ y: acendedor.y, k: 0, o: acendedor });
  for (const b of bondes) { if (b.estado !== "fora") { const bp = posicaoBonde(b); itens.push({ y: bp.y, k: 1, o: b, p: bp }); } }
  for (const t of tilburis) itens.push({ y: yLargo(t.r), k: 2, o: t });
  for (const pb of pombos) { if (pb.estado === "chao") itens.push({ y: pb.y, k: 3, o: pb }); }
  if (cao) itens.push({ y: cao.y, k: 4, o: cao });
  itens.sort((p, q) => p.y - q.y);
  // poças de luz dos lampiões no chão (antes das figuras)
  if (astro.escuro > 0.2) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const l of lampioesLargo) {
      if (!l || l.aceso < 0.05 || !noCampo(cam, l.x, 60)) continue;
      const X = telaX(cam, l.x), Y = telaY(cam, l.y + 0.2 * l.s), k = l.s * cam.E;
      ctx.globalAlpha = 0.22 * l.aceso * astro.escuro;
      ctx.drawImage(brilho.gas, X - 9 * k, Y - 9 * k * FZ, 18 * k, 18 * k * FZ);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.lineCap = "round";
  for (const it of itens) {
    if (it.k === 0) desenharPessoa(ctx, cam, it.o);
    else if (it.k === 1) desenharBonde(ctx, cam, it.o, it.p);
    else if (it.k === 2) desenharTilburi(ctx, cam, it.o);
    else if (it.k === 3) desenharPombo(ctx, cam, it.o);
    else desenharCao(ctx, cam, it.o);
  }
  // pombos no ar e morcegos por cima de tudo
  for (const pb of pombos) { if (pb.estado === "voando") desenharPombo(ctx, cam, pb); }
  if (astro.escuro > 0.6) desenharMorcegos(ctx, cam);
  ctx.restore();
}

function sombraNoChao(ctx, X, Y, k, alt, ll) {
  // sombra curta embaixo; de dia, uma sombra comprida que foge do sol
  ctx.fillStyle = `rgba(20,16,12,${0.25 + 0.15 * astro.dia})`;
  ctx.beginPath(); ctx.ellipse(X, Y, 0.35 * k, 0.12 * k, 0, 0, 6.3); ctx.fill();
  const S = astro.sol;
  if (S.el > 1 && astro.dia > 0.1) {
    const comp = Math.min(9, alt / Math.tan(rad(S.el)));
    const ang = rad(S.az + 180 - 29);
    const dx = Math.sin(ang) * comp * k, dy = -Math.cos(ang) * comp * k * FZ;
    ctx.globalAlpha = 0.18 * astro.dia;
    ctx.strokeStyle = "rgb(30,24,20)";
    ctx.lineWidth = Math.max(0.6, 0.3 * k);
    ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + dx, Y + dy); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function desenharPessoa(ctx, cam, p) {
  if (!noCampo(cam, p.x, 30)) return;
  const s = sLargo(p.y), k = s * cam.E;
  const X = telaX(cam, p.x), Y = telaY(cam, p.y);
  if (Y < cam.y - 40 || Y > cam.y + cam.h + 60) return;
  const H = p.alt * k;
  const ll = luzDosLampioes(p.x, p.y);
  if (H < 2.4) {
    ctx.fillStyle = corPerto(p.roupa, ll);
    ctx.fillRect(X - 0.3 * k, Y - H, 0.6 * k, H);
    return;
  }
  sombraNoChao(ctx, X, Y, k, p.alt, ll);
  const andando = Math.hypot(p.vx, p.vy) > 0.15;
  const passo = andando ? Math.sin(p.fase) : 0;
  const bob = andando ? Math.abs(Math.cos(p.fase)) * 0.025 * H : 0;
  const quadril = Y - 0.47 * H - bob;
  const lw = Math.max(0.6, 0.09 * H);
  ctx.lineWidth = lw;
  // pernas ou saia
  if (p.tipo === "vendedora" && p.estado === "sentada") {
    // sentada sobre um caixote (desenhada abaixo)
  } else if (p.mulher) {
    ctx.fillStyle = corPerto(p.roupa, ll);
    ctx.beginPath();
    ctx.moveTo(X - 0.1 * H, Y - 0.56 * H - bob); ctx.lineTo(X + 0.1 * H, Y - 0.56 * H - bob);
    ctx.lineTo(X + 0.17 * H + passo * 0.02 * H, Y); ctx.lineTo(X - 0.17 * H + passo * 0.02 * H, Y);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = corPerto(p.calca, ll);
    ctx.beginPath();
    ctx.moveTo(X, quadril); ctx.lineTo(X + passo * 0.13 * H, Y);
    ctx.moveTo(X, quadril); ctx.lineTo(X - passo * 0.13 * H, Y);
    ctx.stroke();
  }
  // tronco
  ctx.fillStyle = corPerto(p.roupa, ll);
  const sentada = p.tipo === "vendedora" && p.estado === "sentada";
  if (sentada) {
    ctx.fillStyle = corPerto([120, 90, 60], ll);
    ctx.fillRect(X - 0.18 * H, Y - 0.25 * H, 0.36 * H, 0.25 * H);
    ctx.fillStyle = corPerto(p.roupa, ll);
    ctx.fillRect(X - 0.13 * H, Y - 0.6 * H, 0.26 * H, 0.36 * H);
    ctx.fillStyle = corPerto(p.calca, ll);
    ctx.beginPath(); ctx.moveTo(X - 0.2 * H, Y - 0.28 * H); ctx.lineTo(X + 0.22 * H, Y - 0.28 * H); ctx.lineTo(X + 0.26 * H, Y); ctx.lineTo(X - 0.24 * H, Y); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillRect(X - 0.12 * H, Y - 0.83 * H - bob, 0.24 * H, 0.38 * H);
  }
  const yOmbro = (sentada ? Y - 0.58 * H : Y - 0.8 * H - bob);
  const yCabeca = yOmbro - 0.1 * H;
  // braços
  ctx.strokeStyle = corPerto(p.roupa, ll);
  ctx.lineWidth = lw * 0.8;
  ctx.beginPath();
  if (p.tipo === "acendedor" && p.vara > 0) {
    ctx.moveTo(X, yOmbro); ctx.lineTo(X + 0.12 * H, yOmbro - 0.15 * H * p.vara);
  } else if (p.carga || p.tipo === "aguadeiro" || p.tipo === "vendedora") {
    ctx.moveTo(X - 0.1 * H, yOmbro); ctx.lineTo(X - 0.14 * H, yCabeca - 0.05 * H);
  } else {
    ctx.moveTo(X - 0.1 * H, yOmbro); ctx.lineTo(X - 0.11 * H - passo * 0.08 * H, yOmbro + 0.3 * H);
    ctx.moveTo(X + 0.1 * H, yOmbro); ctx.lineTo(X + 0.11 * H + passo * 0.08 * H, yOmbro + 0.3 * H);
  }
  ctx.stroke();
  // cabeça
  ctx.fillStyle = corPerto(p.pele, ll);
  ctx.beginPath(); ctx.arc(X, yCabeca, 0.075 * H, 0, 6.3); ctx.fill();
  // chapéus
  const ch = p.chapeu, yt = yCabeca - 0.06 * H;
  if (ch === "cartola") { ctx.fillStyle = corPerto([24, 22, 24], ll); ctx.fillRect(X - 0.1 * H, yt, 0.2 * H, 0.025 * H); ctx.fillRect(X - 0.065 * H, yt - 0.13 * H, 0.13 * H, 0.13 * H); }
  else if (ch === "coco") { ctx.fillStyle = corPerto([34, 30, 30], ll); ctx.beginPath(); ctx.arc(X, yt + 0.01 * H, 0.075 * H, Math.PI, 0); ctx.fill(); ctx.fillRect(X - 0.1 * H, yt, 0.2 * H, 0.02 * H); }
  else if (ch === "palha") { ctx.fillStyle = corPerto([222, 200, 140], ll); ctx.fillRect(X - 0.13 * H, yt, 0.26 * H, 0.025 * H); ctx.fillRect(X - 0.07 * H, yt - 0.045 * H, 0.14 * H, 0.05 * H); }
  else if (ch === "bone") { ctx.fillStyle = corPerto([44, 46, 56], ll); ctx.fillRect(X - 0.075 * H, yt - 0.03 * H, 0.15 * H, 0.05 * H); ctx.fillRect(X, yt + 0.005 * H, p.dir * 0.11 * H, 0.015 * H); }
  else if (ch === "touca") { ctx.fillStyle = corPerto([240, 236, 226], ll); ctx.beginPath(); ctx.arc(X, yt + 0.03 * H, 0.08 * H, Math.PI, 0); ctx.fill(); }
  else if (ch === "turbante") { ctx.fillStyle = corPerto(p.tipo === "vendedora" ? [236, 236, 230] : [200, 70, 60], ll); ctx.beginPath(); ctx.ellipse(X, yt + 0.01 * H, 0.09 * H, 0.055 * H, 0, 0, 6.3); ctx.fill(); }
  else if (ch === "sombrinha") {
    ctx.strokeStyle = corPerto([60, 50, 40], ll); ctx.lineWidth = Math.max(0.4, lw * 0.4);
    ctx.beginPath(); ctx.moveTo(X + 0.08 * H, yOmbro + 0.1 * H); ctx.lineTo(X + 0.1 * H, yt - 0.18 * H); ctx.stroke();
    ctx.fillStyle = corPerto(p.roupa[0] > 180 ? [120, 40, 60] : [240, 236, 228], ll);
    ctx.beginPath(); ctx.arc(X + 0.1 * H, yt - 0.14 * H, 0.22 * H, Math.PI, 0); ctx.fill();
  }
  // o que se carrega
  if (p.tipo === "aguadeiro") {
    ctx.fillStyle = corPerto([120, 84, 50], ll);
    ctx.fillRect(X - 0.13 * H, yt - 0.2 * H, 0.26 * H, 0.2 * H);
    ctx.fillStyle = corPerto([70, 50, 34], ll);
    ctx.fillRect(X - 0.13 * H, yt - 0.14 * H, 0.26 * H, 0.025 * H);
    if (p.estado === "enchendo") {
      // o fio d'água da bica
      ctx.strokeStyle = cor(210, 226, 236, 0.85);
      ctx.lineWidth = Math.max(0.5, 0.03 * H);
      const f = p.fila || filas[0];
      const xb = telaX(cam, f ? f.x : p.x);
      ctx.beginPath(); ctx.moveTo(xb, Y - 0.95 * H); ctx.lineTo(X, yt - 0.2 * H + Math.sin(tempo * 30) * 0.01 * H); ctx.stroke();
    }
  } else if (p.tipo === "vendedora") {
    ctx.fillStyle = corPerto([150, 110, 70], ll);
    ctx.beginPath(); ctx.ellipse(X, yt - 0.06 * H, 0.2 * H, 0.04 * H, 0, 0, 6.3); ctx.fill();
    for (const [dx, c] of [[-0.1, [230, 160, 40]], [0, [200, 60, 40]], [0.1, [120, 160, 60]]]) {
      ctx.fillStyle = corPerto(c, ll);
      ctx.beginPath(); ctx.arc(X + dx * H, yt - 0.1 * H, 0.035 * H, 0, 6.3); ctx.fill();
    }
  } else if (p.tipo === "acendedor") {
    // a vara comprida, com a chama na ponta
    const ang = interp(-0.9, -0.08, p.vara) * p.dir;
    const comp = 2.6 * k;
    ctx.strokeStyle = corPerto([90, 70, 50], ll);
    ctx.lineWidth = Math.max(0.5, 0.025 * H);
    ctx.beginPath(); ctx.moveTo(X + 0.08 * H * p.dir, yOmbro + 0.05 * H); ctx.lineTo(X + 0.08 * H * p.dir + Math.sin(ang) * comp, yOmbro + 0.05 * H - Math.cos(ang) * comp); ctx.stroke();
    p.ponta = { x: X + 0.08 * H * p.dir + Math.sin(ang) * comp, y: yOmbro + 0.05 * H - Math.cos(ang) * comp, k, cam };
  } else if (p.tipo === "guarda") {
    p.ponta = { x: X + 0.14 * H * p.dir, y: Y - 0.42 * H, k, cam };
    ctx.fillStyle = corPerto([60, 50, 40], ll);
    ctx.fillRect(p.ponta.x - 0.03 * H, p.ponta.y - 0.04 * H, 0.06 * H, 0.08 * H);
  }
}

function desenharBonde(ctx, cam, b, bp) {
  if (!noCampo(cam, bp.x, 80)) return;
  const s = escalaLargo(bp.r), k = s * cam.E;
  const X = telaX(cam, bp.x), Y = telaY(cam, bp.y);
  const fade = suave(b.az, LARGO.az0 - 2.5, LARGO.az0 + 0.5) * (1 - suave(b.az, LARGO.az1 - 0.5, LARGO.az1 + 2.5));
  if (fade < 0.02) return;
  const ll = luzDosLampioes(bp.x, bp.y);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(X, Y);
  ctx.scale(b.dir * k, k);
  ctx.lineCap = "round";
  // sombra
  ctx.fillStyle = "rgba(20,16,12,0.3)";
  ctx.fillRect(-3.6, -0.15, 9.2, 0.35);
  // rodas
  ctx.fillStyle = corPerto([40, 36, 34], ll);
  for (const wx of [-2, 1.8]) { ctx.beginPath(); ctx.arc(wx, -0.38, 0.38, 0, 6.3); ctx.fill(); }
  // estrado, bancos e passageiros
  ctx.fillStyle = corPerto([60, 84, 60], ll);
  ctx.fillRect(-3.2, -1.05, 6.4, 0.38);
  ctx.fillStyle = corPerto([230, 218, 184], ll);
  ctx.fillRect(-3.2, -1.4, 6.4, 0.35);
  for (let i = 0; i < b.passageiros; i++) {
    const px = -2.7 + (i % 6) * 1.05 + (i >= 6 ? 0.5 : 0);
    ctx.fillStyle = corPerto(ROUPAS[(i * 7 + b.linha) % ROUPAS.length], ll);
    ctx.fillRect(px - 0.2, -2.1, 0.4, 0.7);
    ctx.fillStyle = corPerto(PELES[(i * 3 + b.linha) % PELES.length], ll);
    ctx.beginPath(); ctx.arc(px, -2.25, 0.15, 0, 6.3); ctx.fill();
  }
  // colunas e teto com toldo listrado
  ctx.strokeStyle = corPerto([60, 84, 60], ll);
  ctx.lineWidth = 0.09;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) { ctx.moveTo(-3.1 + i * 1.03, -1.05); ctx.lineTo(-3.1 + i * 1.03, -2.65); }
  ctx.stroke();
  ctx.fillStyle = corPerto([140, 60, 44], ll);
  ctx.beginPath(); ctx.moveTo(-3.5, -2.6); ctx.quadraticCurveTo(0, -3.0, 3.5, -2.6); ctx.lineTo(3.5, -2.45); ctx.lineTo(-3.5, -2.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = corPerto([236, 226, 200], ll);
  for (let i = 0; i < 7; i++) ctx.fillRect(-3.4 + i, -2.47, 0.5, 0.22);
  // cocheiro na frente, com as rédeas
  ctx.fillStyle = corPerto([40, 40, 46], ll);
  ctx.fillRect(3.15, -2.3, 0.4, 1.1);
  ctx.fillStyle = corPerto(PELES[2], ll);
  ctx.beginPath(); ctx.arc(3.35, -2.45, 0.16, 0, 6.3); ctx.fill();
  ctx.fillStyle = corPerto([222, 200, 140], ll);
  ctx.fillRect(3.1, -2.62, 0.5, 0.08);
  // chicote, mais nervoso quando a mula empaca
  const nervo = b.estado === "empacado" ? Math.sin(tempo * 9) * 0.6 : 0.1;
  ctx.strokeStyle = corPerto([60, 50, 40], ll);
  ctx.lineWidth = 0.05;
  ctx.beginPath(); ctx.moveTo(3.4, -2.2); ctx.quadraticCurveTo(4.2, -3.2 + nervo, 5.2, -2.6 - nervo); ctx.stroke();
  // as duas mulas
  const andando = b.vel > 0.3;
  for (const [mx0, tom] of [[5.2, [96, 74, 58]], [5.5, [120, 100, 80]]]) {
    desenharMula(ctx, mx0, tom, andando ? b.fase : 0, b.estado === "empacado", ll);
  }
  ctx.strokeStyle = corPerto([50, 40, 30], ll);
  ctx.lineWidth = 0.05;
  ctx.beginPath(); ctx.moveTo(3.5, -1.9); ctx.lineTo(5.9, -1.45); ctx.moveTo(3.2, -0.9); ctx.lineTo(4.4, -1.0); ctx.stroke();
  ctx.restore();
}

function desenharMula(ctx, x0, tom, fase, teimosa, ll) {
  ctx.fillStyle = corPerto(tom, ll);
  // pernas a trote
  ctx.strokeStyle = corPerto(tom.map(v => v * 0.7), ll);
  ctx.lineWidth = 0.13;
  ctx.beginPath();
  for (const [lx, d] of [[-0.55, 0], [-0.35, Math.PI], [0.45, Math.PI], [0.65, 0]]) {
    const sw = Math.sin(fase * 3 + d) * 0.25;
    ctx.moveTo(x0 + lx, -1.0); ctx.lineTo(x0 + lx + sw, 0);
  }
  ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x0, -1.15, 0.85, 0.32, 0, 0, 6.3); ctx.fill();
  // pescoço e cabeça (baixa quando empaca)
  const cab = teimosa ? 0.5 + Math.sin(tempo * 3) * 0.1 : 0;
  ctx.beginPath();
  ctx.moveTo(x0 + 0.6, -1.3); ctx.lineTo(x0 + 1.05, -1.75 + cab); ctx.lineTo(x0 + 1.3, -1.6 + cab); ctx.lineTo(x0 + 0.85, -1.05); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x0 + 1.32, -1.6 + cab, 0.3, 0.13, 0.5 + cab, 0, 6.3); ctx.fill();
  // orelhas compridas
  ctx.lineWidth = 0.07;
  ctx.beginPath(); ctx.moveTo(x0 + 1.1, -1.8 + cab); ctx.lineTo(x0 + 1.0, -2.15 + cab); ctx.moveTo(x0 + 1.15, -1.8 + cab); ctx.lineTo(x0 + 1.2, -2.15 + cab); ctx.stroke();
  // rabo
  ctx.beginPath(); ctx.moveTo(x0 - 0.82, -1.2); ctx.lineTo(x0 - 1.0 + Math.sin(tempo * 2) * 0.08, -0.7); ctx.stroke();
}

function desenharTilburi(ctx, cam, t) {
  const xp = t.az * PX, yp = yLargo(t.r);
  if (!noCampo(cam, xp, 60)) return;
  const s = escalaLargo(t.r), k = s * cam.E, X = telaX(cam, xp), Y = telaY(cam, yp);
  const fade = suave(t.az, LARGO.az0 - 2, LARGO.az0 + 0.5) * (1 - suave(t.az, LARGO.az1 - 0.5, LARGO.az1 + 2));
  const ll = luzDosLampioes(xp, yp);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(X, Y);
  ctx.scale(t.dir * k, k);
  ctx.fillStyle = "rgba(20,16,12,0.3)";
  ctx.fillRect(-1.2, -0.12, 5, 0.3);
  // roda grande com raios
  ctx.strokeStyle = corPerto([40, 36, 32], ll);
  ctx.lineWidth = 0.08;
  ctx.beginPath(); ctx.arc(0, -0.75, 0.75, 0, 6.3); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + t.fase * 0.6; ctx.moveTo(0, -0.75); ctx.lineTo(Math.cos(a) * 0.75, -0.75 + Math.sin(a) * 0.75); }
  ctx.stroke();
  // caixa, capota e as duas pessoas
  ctx.fillStyle = corPerto(t.cor, ll);
  ctx.fillRect(-0.7, -1.6, 1.4, 0.6);
  ctx.beginPath(); ctx.moveTo(-0.8, -1.6); ctx.quadraticCurveTo(-0.9, -2.6, 0.3, -2.5); ctx.lineTo(0.3, -2.35); ctx.quadraticCurveTo(-0.6, -2.3, -0.55, -1.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = corPerto(PELES[1], ll);
  ctx.beginPath(); ctx.arc(0.1, -2.05, 0.15, 0, 6.3); ctx.fill();
  ctx.beginPath(); ctx.arc(0.5, -2.0, 0.15, 0, 6.3); ctx.fill();
  ctx.fillStyle = corPerto([30, 28, 30], ll);
  ctx.fillRect(0.38, -2.3, 0.25, 0.18);
  // varais e o cavalo
  ctx.strokeStyle = corPerto([70, 56, 40], ll);
  ctx.lineWidth = 0.07;
  ctx.beginPath(); ctx.moveTo(0.6, -1.2); ctx.lineTo(2.4, -1.25); ctx.stroke();
  desenharMula(ctx, 2.9, t.cavalo, t.fase, false, ll);
  ctx.restore();
}

function desenharPombo(ctx, cam, pb) {
  if (!noCampo(cam, pb.x, 20)) return;
  const s = sLargo(pb.y), k = s * cam.E;
  const X = telaX(cam, pb.x), Y = telaY(cam, pb.y - pb.z * s);
  if (k < 0.6) return;
  ctx.fillStyle = cor(120, 120, 128);
  if (pb.estado === "chao") {
    const bica = Math.max(0, Math.sin(pb.fase * 5 + pb.x)) * 0.06;
    ctx.beginPath(); ctx.ellipse(X, Y - 0.12 * k, 0.16 * k, 0.09 * k, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(X + 0.13 * k, Y - (0.2 - bica * 2) * k, 0.055 * k, 0, 6.3); ctx.fill();
  } else {
    const a = Math.sin(pb.fase * 22) * 0.18 * k;
    ctx.strokeStyle = cor(130, 130, 138);
    ctx.lineWidth = Math.max(0.5, 0.06 * k);
    ctx.beginPath(); ctx.moveTo(X - 0.3 * k, Y - a); ctx.lineTo(X, Y); ctx.lineTo(X + 0.3 * k, Y - a); ctx.stroke();
    ctx.fillRect(X - 0.08 * k, Y - 0.04 * k, 0.16 * k, 0.08 * k);
  }
}

function desenharCao(ctx, cam, c) {
  if (!noCampo(cam, c.x, 20)) return;
  const s = sLargo(c.y), k = s * cam.E, X = telaX(cam, c.x), Y = telaY(cam, c.y);
  const ll = luzDosLampioes(c.x, c.y);
  ctx.save();
  ctx.translate(X, Y);
  ctx.scale(c.dir * k, k);
  ctx.fillStyle = corPerto([150, 110, 70], ll);
  if (c.estado === "deitado") {
    ctx.beginPath(); ctx.ellipse(0, -0.12, 0.38, 0.13, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(0.36, -0.18, 0.1, 0, 6.3); ctx.fill();
  } else {
    const f = c.passo || 0;
    ctx.strokeStyle = corPerto([120, 86, 54], ll);
    ctx.lineWidth = 0.07;
    ctx.beginPath();
    for (const [lx, d] of [[-0.22, 0], [-0.15, 2], [0.18, 2], [0.25, 0]]) { ctx.moveTo(lx, -0.32); ctx.lineTo(lx + Math.sin(f + d) * 0.12, 0); }
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -0.38, 0.32, 0.12, 0, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.arc(0.36, -0.5, 0.1, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-0.3, -0.42); ctx.lineTo(-0.45, -0.6 + Math.sin(tempo * 12) * 0.06); ctx.stroke();
  }
  ctx.restore();
}

function desenharMorcegos(ctx, cam) {
  ctx.fillStyle = "rgb(16,12,14)";
  for (const m of morcegos) {
    const l = lampioesLargo[m.lamp];
    if (!l || l.aceso < 0.5) continue;
    const t = tempo + m.fase;
    const xp = l.x + (Math.sin(t * 1.3) * 4 + Math.sin(t * 3.7) * 1.5) * l.s;
    const yp = l.y - (2.5 + Math.sin(t * 2.1) * 2 + Math.cos(t * 4.3) * 0.8) * l.s * 0.8;
    if (!noCampo(cam, xp, 10)) continue;
    const X = telaX(cam, xp), Y = telaY(cam, yp), k = l.s * cam.E * 0.35 * m.s;
    const bate = Math.sin(t * 25);
    ctx.beginPath();
    ctx.moveTo(X - 1 * k, Y - bate * 0.6 * k); ctx.lineTo(X - 0.3 * k, Y + 0.2 * k); ctx.lineTo(X, Y - 0.1 * k);
    ctx.lineTo(X + 0.3 * k, Y + 0.2 * k); ctx.lineTo(X + 1 * k, Y - bate * 0.6 * k); ctx.lineTo(X, Y + 0.3 * k);
    ctx.closePath(); ctx.fill();
  }
}

// ================================================================
// LUZES DA VIDA: barcos, bondes, lanternas, vaga-lumes
// ================================================================
function desenharLuzesDaVida(ctx, cam) {
  const escuro = astro.escuro;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  if (escuro > 0.05) {
    for (const b of barcos) {
      if (b.tipo === "vapor" && b.estado === "fora") continue;
      if ((b.tipo === "falua" || b.tipo === "bote") && !b.luz) continue;
      const y = yNaAgua(b.az, b.t), s = escalaNaAgua(b.az, y), xp = b.az * PX;
      if (!noCampo(cam, xp, 60 * s)) continue;
      const X = telaX(cam, xp), Y = telaY(cam, y), k = s * cam.E;
      const pts = [];
      if (b.tipo === "barca") {
        for (let i = -24; i <= 22; i += 4) pts.push([i + 1, -7.2, "quente", 1.2]);
        pts.push([-30, -26, "branco", 2], [30, -26, "branco", 2], [8, -12, b.dir > 0 ? "verde" : "vermelho", 1.6]);
      } else if (b.tipo === "vapor") {
        pts.push([-26, -46, "branco", 2.4], [24, -42, "branco", 2]);
        for (let i = -30; i <= 34; i += 5) pts.push([i + 0.6, -2.4, "quente", 0.9]);
      } else {
        pts.push([1, -16, "gas", 1.6]);
      }
      for (const [ux, uy, spr, tam] of pts) {
        const x = X + ux * b.dir * k, yy = Y + uy * k;
        const g = Math.max(2, tam * 3 * k);
        ctx.globalAlpha = Math.min(1, 0.9 * escuro);
        ctx.drawImage(brilho[spr], x - g / 2, yy - g / 2, g, g);
        if (spr !== "quente") {
          ctx.globalAlpha = 0.3 * escuro;
          ctx.drawImage(brilho[spr], x - g * 0.15, Y + 3 * k, g * 0.3, g * 2.5);
        }
      }
    }
    // o lampião da frente do bonde
    for (const b of bondes) {
      if (b.estado === "fora") continue;
      const bp = posicaoBonde(b);
      if (!noCampo(cam, bp.x, 40)) continue;
      const s = escalaLargo(bp.r), k = s * cam.E;
      const x = telaX(cam, bp.x) + b.dir * 3.5 * k, y = telaY(cam, bp.y) - 1.5 * k;
      const fade = suave(b.az, LARGO.az0 - 2.5, LARGO.az0 + 0.5) * (1 - suave(b.az, LARGO.az1 - 0.5, LARGO.az1 + 2.5));
      ctx.globalAlpha = escuro * fade;
      ctx.drawImage(brilho.gas, x - 3 * k, y - 3 * k, 6 * k, 6 * k);
    }
    // lanternas do guarda e a chama do acendedor
    for (const p of pessoas.concat(acendedor ? [acendedor] : [])) {
      if (!p.ponta || p.ponta.cam !== cam || (p.tipo !== "guarda" && p.tipo !== "acendedor")) continue;
      if (p.tipo === "acendedor" && p.vara < 0.3) continue;
      const g = 3.2 * p.ponta.k;
      ctx.globalAlpha = escuro * (0.85 + 0.15 * Math.sin(tempo * 13));
      ctx.drawImage(brilho.gas, p.ponta.x - g / 2, p.ponta.y - g / 2, g, g);
    }
  }
  // vaga-lumes nos morros
  if (escuro > 0.6) {
    for (const v of vagalumes) {
      if (!noCampo(cam, v.x, 4)) continue;
      const f = ((tempo + v.fase) % v.per) / v.per;
      if (f > 0.12) continue;
      const a = Math.sin(f / 0.12 * Math.PI) * (escuro - 0.6) * 2.5;
      const X = telaX(cam, v.x + Math.sin(tempo * 0.5 + v.fase) * 3), Y = telaY(cam, v.y + Math.cos(tempo * 0.4 + v.fase) * 2);
      const g = 6 * Math.max(0.8, cam.E);
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(brilho.vagalume, X - g / 2, Y - g / 2, g, g);
    }
  }
  ctx.restore();
}

// ================================================================
// A MOLDURA DA ROTUNDA: velário, relógio, parapeito
// ================================================================
// tamanho mínimo das letras em telas pequenas (celular)
function escalaTexto() {
  return Math.max(width / 800, 0.62);
}

function desenharMoldura() {
  const w = width, h = height, s = w / 800, sT = escalaTexto();
  const ctx = drawingContext;
  ctx.save();

  // vinheta: a rotunda era escura, só a tela recebia luz
  const g = ctx.createRadialGradient(w / 2, h * 0.5, w * 0.25, w / 2, h * 0.5, w * 0.78);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,8,6,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // velário (o tecido que esconde a borda de cima); recua quando se olha para cima
  const hv = h * (0.085 - 0.03 * Math.max(0, -vista.incl));
  ctx.fillStyle = "rgb(38,31,26)";
  ctx.fillRect(0, 0, w, hv);
  const ondas = 9;
  ctx.strokeStyle = "rgba(70,58,46,0.47)";
  ctx.lineWidth = 1 * s;
  for (let i = -1; i <= ondas; i++) {
    const cx = (i + 0.5) * w / ondas - ((vista.az * 6 * s) % (w / ondas));
    ctx.fillStyle = "rgb(38,31,26)";
    ctx.beginPath();
    ctx.ellipse(cx, hv, w / ondas * 0.52, h * 0.025, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - w / ondas * 0.35, h * 0.012);
    ctx.lineTo(cx - w / ondas * 0.3, hv + h * 0.01);
    ctx.stroke();
  }
  // franja dourada
  ctx.strokeStyle = "rgba(150,118,60,0.63)";
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  for (let x = 0; x < w; x += 4 * s) {
    ctx.moveTo(x, hv + h * 0.003);
    ctx.lineTo(x, hv + h * 0.003 + 3 * s);
  }
  ctx.stroke();

  // parapeito da plataforma; desce quando o visitante se debruça
  const yCor = h * (0.84 + 0.2 * Math.max(0, vista.incl));
  if (yCor < h + 20 * s) {
    ctx.fillStyle = "rgb(26,20,16)";
    ctx.fillRect(0, yCor, w, h - yCor + 40 * s);
    const n = 13;
    const desl = -((vista.az * 9 * s) % (w / n));
    for (let i = -1; i <= n + 1; i++) {
      const x = desl + (i + 0.5) * w / n;
      desenharBalaustre(ctx, x, yCor + 10 * s, yCor + (h * 0.84 - 22 * s - h * 0.84) + h * 0.16, s);
    }
    ctx.fillStyle = "rgb(70,46,30)";
    ctx.fillRect(0, yCor - 4 * s, w, 16 * s);
    ctx.fillStyle = "rgb(110,76,48)";
    ctx.fillRect(0, yCor - 4 * s, w, 4 * s);
    const yPe = yCor + h * 0.16 - 22 * s;
    ctx.fillStyle = "rgb(40,26,18)";
    ctx.fillRect(0, yPe, w, 60 * s);
    // placa de latão (no celular, o parapeito leva os botões)
    if (!toque) {
      const pw = 230 * s, ph = 16 * s;
      ctx.fillStyle = "rgb(150,120,60)";
      ctx.fillRect(w / 2 - pw / 2, yPe + 4 * s, pw, ph);
      ctx.fillStyle = "rgb(60,44,20)";
      ctx.font = `${9.5 * s}px ${FONTE}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PANORAMA DO RIO DE JANEIRO", w / 2, yPe + 4 * s + ph / 2);
    }
  }

  // o relógio de bolso e a data
  desenharRelogio(ctx, 36 * s, hv * 0.5 + 2 * s, Math.min(22 * s, hv * 0.4), s);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(226,204,150,0.95)";
  ctx.font = `italic ${12 * sT}px ${FONTE}`;
  ctx.fillText(dataDoRelogio(), 66 * s, hv * 0.5 - 1 * sT);
  ctx.font = `${13 * sT}px ${FONTE}`;
  const ritmo = RITMOS[relogio.ritmo] === 0 ? "  ‖" : "  " + "›".repeat(relogio.ritmo);
  ctx.fillText(horaPorExtenso() + ritmo, 66 * s, hv * 0.5 + 14 * sT);

  // a pintura em andamento, ou as dicas
  ctx.textAlign = "center";
  if (proxima < tarefas.length) {
    ctx.fillStyle = "rgba(220,200,160,0.8)";
    ctx.font = `italic ${13 * sT}px ${FONTE}`;
    ctx.fillText(`o pintor trabalha · ${Math.floor(proxima / tarefas.length * 100)}%`, w / 2 + (w < 620 ? 30 * sT : 0), hv * 0.55);
  } else if (tempo - prontoEm < 16 && !folheto) {
    const a = Math.min(1, (16 - (tempo - prontoEm)) / 2) * Math.min(1, (tempo - prontoEm) / 1.5);
    const dica = toque ? "arraste para girar e olhar  ·  pinça para aproximar  ·  botões no parapeito"
      : "F folheto  ·  B binóculo  ·  ↑ ↓ céu e parapeito  ·  T tempo  ·  S som  ·  H ajuda";
    ctx.font = `italic ${12 * sT}px ${FONTE}`;
    // numa tela estreita, a dica desce para baixo do velário
    const estreita = ctx.measureText(dica).width > w * 0.62;
    const xd = estreita ? w / 2 : w / 2 + 40 * s, yd = estreita ? hv + 20 * sT : hv * 0.55;
    if (estreita) {
      ctx.fillStyle = `rgba(20,14,10,${0.45 * a})`;
      ctx.fillText(dica, xd + 1, yd + 1);
    }
    ctx.fillStyle = `rgba(226,204,150,${0.9 * a})`;
    ctx.fillText(dica, xd, yd);
  }
  ctx.restore();
}

function desenharBalaustre(ctx, x, y0, y1, s) {
  const alt = y1 - y0;
  ctx.fillStyle = "rgb(58,40,28)";
  ctx.fillRect(x - 6 * s, y0, 12 * s, alt);
  ctx.fillStyle = "rgb(72,50,34)";
  ctx.beginPath(); ctx.ellipse(x, y0 + alt * 0.42, 11 * s, alt * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 9 * s, y0, 18 * s, 6 * s);
  ctx.fillRect(x - 9 * s, y1 - 6 * s, 18 * s, 6 * s);
  ctx.fillStyle = "rgba(96,68,44,0.55)";
  ctx.beginPath(); ctx.ellipse(x - 4 * s, y0 + alt * 0.4, 2.5 * s, alt * 0.18, 0, 0, Math.PI * 2); ctx.fill();
}

// relógio de bolso: caixa de ouro, mostrador branco, algarismos romanos em traços
function desenharRelogio(ctx, x, y, r, s) {
  ctx.save();
  ctx.fillStyle = "rgb(150,116,54)";
  ctx.beginPath(); ctx.arc(x, y - r - 2.5 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 1.1);
  g.addColorStop(0, "rgb(236,200,120)");
  g.addColorStop(1, "rgb(120,86,36)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgb(244,236,214)";
  ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgb(60,44,30)";
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.lineWidth = i % 3 === 0 ? 1.2 * s : 0.6 * s;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(a) * r * 0.62, y - Math.cos(a) * r * 0.62);
    ctx.lineTo(x + Math.sin(a) * r * 0.74, y - Math.cos(a) * r * 0.74);
    ctx.stroke();
  }
  const hh = relogio.hora % 12, mm = (relogio.hora * 60) % 60;
  const ah = hh / 12 * Math.PI * 2, am = mm / 60 * Math.PI * 2;
  ctx.lineCap = "round";
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ah) * r * 0.42, y - Math.cos(ah) * r * 0.42); ctx.stroke();
  ctx.lineWidth = 0.9 * s;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(am) * r * 0.66, y - Math.cos(am) * r * 0.66); ctx.stroke();
  ctx.fillStyle = "rgb(60,44,30)";
  ctx.beginPath(); ctx.arc(x, y, 1.4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ================================================================
// LEGENDAS (L): os nomes de hoje e a rosa dos ventos
// ================================================================
function desenharLegendas(cam) {
  const ctx = drawingContext, s = width / 800, sT = escalaTexto();
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  for (const m of MARCOS) {
    const y = marcosY[m.az];
    if (y === undefined) continue;
    if (!noCampo(cam, m.az * PX, 40)) continue;
    const px = telaX(cam, m.az * PX), py = telaY(cam, y);
    if (py < height * 0.1 || py > height * 0.95) continue;
    const t = Math.max(height * 0.14, py - 40 * s - (m.camada % 2) * 18 * s);
    ctx.strokeStyle = "rgba(250,240,220,0.6)";
    ctx.lineWidth = 0.8 * s;
    ctx.beginPath(); ctx.moveTo(px, py - 4 * s); ctx.lineTo(px, t + 2 * s); ctx.stroke();
    ctx.font = `italic ${12 * sT}px ${FONTE}`;
    ctx.fillStyle = "rgba(20,14,10,0.5)";
    ctx.fillText(m.nome, px + 1, t + 1);
    ctx.fillStyle = "rgba(255,248,232,0.92)";
    ctx.fillText(m.nome, px, t);
  }
  // rosa dos ventos
  const pontos = { 0: "N", 45: "NE", 90: "L", 135: "SE", 180: "S", 225: "SO", 270: "O", 315: "NO" };
  ctx.textBaseline = "top";
  const y0 = height * (0.1 - 0.03 * Math.max(0, -vista.incl));
  for (let a = 0; a < 360; a += 15) {
    const x = telaX(cam, a * PX);
    if (x < 0 || x > width) continue;
    const forte = a % 45 === 0;
    ctx.strokeStyle = "rgba(200,170,110,0.63)";
    ctx.lineWidth = 1 * s;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + (forte ? 7 : 3) * s); ctx.stroke();
    if (forte) {
      ctx.fillStyle = "rgb(220,196,140)";
      ctx.font = `${10 * sT}px ${FONTE}`;
      ctx.fillText(pontos[a], x, y0 + 8 * s);
    }
  }
  ctx.restore();
}

// ================================================================
// O BINÓCULO (B): uma segunda câmera, recortada em dois círculos
// ================================================================
function desenharBinoculo() {
  const ctx = drawingContext;
  const R = width * 0.16;
  const cx = limitar(mx, R * 1.8, width - R * 1.8), cy = limitar(my, R * 1.1, height - R * 1.1);
  const az = azDaJanela(camPrincipal, cx), yc = yDaJanela(camPrincipal, cy);
  const cam = cameraDe(az, vista.fov / 3.2, yc, cx - 1.8 * R, cy - R, 3.6 * R, 2 * R);
  // o resto escurece um pouco
  ctx.save();
  ctx.fillStyle = "rgba(8,6,4,0.35)";
  ctx.fillRect(0, 0, width, height);
  ctx.beginPath();
  ctx.arc(cx - 0.8 * R, cy, R, 0, Math.PI * 2);
  ctx.arc(cx + 0.8 * R, cy, R, 0, Math.PI * 2);
  ctx.clip();
  desenharCena(ctx, cam, true);
  // vinheta das lentes
  for (const dx of [-0.8, 0.8]) {
    const g = ctx.createRadialGradient(cx + dx * R, cy, R * 0.7, cx + dx * R, cy, R);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(cx + dx * R - R, cy - R, 2 * R, 2 * R);
  }
  ctx.restore();
  // os aros de latão e esmalte preto
  ctx.save();
  for (const dx of [-0.8, 0.8]) {
    ctx.strokeStyle = "rgb(24,20,18)";
    ctx.lineWidth = R * 0.09;
    ctx.beginPath(); ctx.arc(cx + dx * R, cy, R * 1.04, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(196,156,80,0.9)";
    ctx.lineWidth = R * 0.025;
    ctx.beginPath(); ctx.arc(cx + dx * R, cy, R * 0.99, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// ================================================================
// AJUDA (H)
// ================================================================
function desenharAjuda() {
  const ctx = drawingContext, s = escalaTexto();
  const linhas = toque ? [
    ["arrastar", "girar a vista"],
    ["arrastar na vertical", "olhar o céu · debruçar-se no parapeito"],
    ["pinça (dois dedos)", "aproximar e afastar"],
    ["folheto", "folheto do visitante (1891)"],
    ["binóculo", "arraste o dedo para mover a lente"],
    ["tempo", "parado · devagar · depressa · muito depressa"],
    ["+1 hora", "adiantar o relógio"],
    ["som", "mar, sinos, gaivotas, bondes"],
    ["nomes", "legendas com os nomes de hoje"],
    ["tocar a tela", "apressar o pintor"]
  ] : [
    ["arrastar  ou  ← →", "girar a vista"],
    ["arrastar na vertical  ou  ↑ ↓", "olhar o céu · debruçar-se no parapeito"],
    ["roda do mouse", "aproximar e afastar"],
    ["B", "binóculo (segue o mouse)"],
    ["F", "folheto do visitante (1891)"],
    ["L", "legendas com os nomes de hoje"],
    ["T", "velocidade do tempo"],
    ["[  ]", "uma hora para trás · para a frente"],
    ["S", "som"],
    ["P  ou clique", "apressar o pintor"],
    ["R", "pintar outra tarde"],
    ["espaço", "giro automático"]
  ];
  const w = 420 * s, h = (54 + linhas.length * 21) * s, x = width / 2 - w / 2, y = height / 2 - h / 2;
  ctx.save();
  ctx.fillStyle = "rgba(24,18,14,0.9)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(196,156,80,0.8)";
  ctx.lineWidth = 1 * s;
  ctx.strokeRect(x + 5 * s, y + 5 * s, w - 10 * s, h - 10 * s);
  ctx.fillStyle = "rgb(230,206,150)";
  ctx.textAlign = "center";
  ctx.font = `${16 * s}px ${FONTE_SC}`;
  ctx.fillText("Como ver o panorama", width / 2, y + 30 * s);
  ctx.font = `${12.5 * s}px ${FONTE}`;
  for (let i = 0; i < linhas.length; i++) {
    const yy = y + (56 + i * 21) * s;
    ctx.textAlign = "right";
    ctx.fillStyle = "rgb(236,214,160)";
    ctx.fillText(linhas[i][0], x + w * 0.42, yy);
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(236,226,206,0.9)";
    ctx.fillText(linhas[i][1], x + w * 0.46, yy);
  }
  ctx.restore();
}

// ================================================================
// BOTÕES DE LATÃO NO PARAPEITO (telas de toque, onde não há teclado)
// ================================================================
const BOTOES = [
  { id: "folheto", rotulo: () => "folheto", acao: () => { folheto = !folheto; ajuda = false; }, ligado: () => folheto },
  { id: "binoculo", rotulo: () => "binóculo", acao: () => { binoculo = !binoculo; if (binoculo) { mx = width / 2; my = height * 0.55; } }, ligado: () => binoculo },
  { id: "tempo", rotulo: () => NOMES_RITMO[relogio.ritmo], acao: () => { relogio.ritmo = (relogio.ritmo + 1) % RITMOS.length; }, ligado: () => relogio.ritmo !== 1 },
  { id: "hora", rotulo: () => "+1 hora", acao: () => pularHora(1), ligado: () => false },
  { id: "som", rotulo: () => "som", acao: () => alternarSom(), ligado: () => somLigado },
  { id: "nomes", rotulo: () => "nomes", acao: () => { legendas = !legendas; }, ligado: () => legendas },
  { id: "ajuda", rotulo: () => "ajuda", acao: () => { ajuda = !ajuda; folheto = false; }, ligado: () => ajuda }
];

function geometriaBotoes() {
  const n = BOTOES.length, w = width, h = height, sT = escalaTexto();
  const R = limitar(w * 0.04, 15, 28);
  const passo = Math.min(w / n, R * 3.3);
  const y = h - R - 12 * sT - 6;
  const x0 = w / 2 - passo * (n - 1) / 2;
  return BOTOES.map((b, i) => ({ b, x: x0 + i * passo, y, R }));
}

function botaoEm(x, y) {
  for (const g of geometriaBotoes()) {
    if (Math.hypot(x - g.x, y - g.y) < g.R * 1.3) return g.b;
  }
  return null;
}

function desenharBotoes() {
  const ctx = drawingContext, sT = escalaTexto();
  const geo = geometriaBotoes();
  ctx.save();
  // uma faixa escura atrás, para quando o parapeito desce
  const R = geo[0].R, y0 = geo[0].y - R - 6;
  const g0 = ctx.createLinearGradient(0, y0 - 10, 0, height);
  g0.addColorStop(0, "rgba(20,14,10,0)");
  g0.addColorStop(0.35, "rgba(20,14,10,0.55)");
  g0.addColorStop(1, "rgba(20,14,10,0.75)");
  ctx.fillStyle = g0;
  ctx.fillRect(0, y0 - 10, width, height - y0 + 10);
  for (const { b, x, y } of geo) {
    const ligado = b.ligado(), apertado = botaoApertado === b;
    const yy = y + (apertado ? 1.5 : 0);
    // sombra e medalhão de latão
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath(); ctx.arc(x + 1.5, yy + 2, R, 0, Math.PI * 2); ctx.fill();
    const gr = ctx.createRadialGradient(x - R * 0.35, yy - R * 0.4, R * 0.1, x, yy, R);
    gr.addColorStop(0, ligado ? "rgb(255,226,150)" : "rgb(222,186,112)");
    gr.addColorStop(1, ligado ? "rgb(170,120,40)" : "rgb(112,80,36)");
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, yy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(60,40,16,0.9)";
    ctx.lineWidth = Math.max(1, R * 0.08);
    ctx.beginPath(); ctx.arc(x, yy, R * 0.86, 0, Math.PI * 2); ctx.stroke();
    if (ligado) {
      ctx.strokeStyle = "rgba(255,230,160,0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, yy, R + 3, 0, Math.PI * 2); ctx.stroke();
    }
    desenharIcone(ctx, b.id, x, yy, R);
    // o rótulo, embaixo
    ctx.font = `italic ${Math.max(8.5, 11 * sT)}px ${FONTE}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = ligado ? "rgb(250,226,160)" : "rgba(226,204,150,0.85)";
    ctx.fillText(b.rotulo(), x, y + R + 3);
  }
  ctx.restore();
}

// ícones gravados no latão
function desenharIcone(ctx, id, x, y, R) {
  const k = R / 20;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "rgb(56,36,14)";
  ctx.fillStyle = "rgb(56,36,14)";
  ctx.lineWidth = 1.6 * k;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (id === "folheto") {
    ctx.strokeRect(-7 * k, -9 * k, 14 * k, 18 * k);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) { ctx.moveTo(-4 * k, (-5 + i * 3.6) * k); ctx.lineTo(4 * k, (-5 + i * 3.6) * k); }
    ctx.stroke();
  } else if (id === "binoculo") {
    ctx.beginPath(); ctx.arc(-5 * k, 2 * k, 5 * k, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(5 * k, 2 * k, 5 * k, 0, Math.PI * 2); ctx.stroke();
    ctx.fillRect(-2 * k, -6 * k, 4 * k, 4 * k);
  } else if (id === "tempo") {
    ctx.beginPath(); ctx.arc(0, 0, 9 * k, 0, Math.PI * 2); ctx.stroke();
    const a = (relogio.hora % 12) / 12 * Math.PI * 2, m = ((relogio.hora * 60) % 60) / 60 * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * 5 * k, -Math.cos(a) * 5 * k);
    ctx.moveTo(0, 0); ctx.lineTo(Math.sin(m) * 7.5 * k, -Math.cos(m) * 7.5 * k);
    ctx.stroke();
  } else if (id === "som") {
    // um sino
    ctx.beginPath();
    ctx.moveTo(-7 * k, 5 * k); ctx.quadraticCurveTo(-6 * k, -8 * k, 0, -8 * k); ctx.quadraticCurveTo(6 * k, -8 * k, 7 * k, 5 * k);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 7 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
    if (!somLigado) { ctx.beginPath(); ctx.moveTo(-9 * k, 9 * k); ctx.lineTo(9 * k, -9 * k); ctx.stroke(); }
  } else {
    const t = id === "hora" ? "+1h" : id === "nomes" ? "Aa" : "?";
    ctx.font = `${(id === "ajuda" ? 18 : 12) * k}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t, 0, 1 * k);
  }
  ctx.restore();
}

// ================================================================
// O FOLHETO (F): a chave para o visitante, à maneira de 1891
// ================================================================
let folhetoCanvas = null, folhetoGeo = null;

function geometriaFolheto() {
  // no celular, o folheto deixa livres os botões do parapeito
  const livre = toque ? geometriaBotoes()[0].y - geometriaBotoes()[0].R - 8 : height;
  const w = Math.min(width * 0.94, livre * 0.96 * 0.78), h = w / 0.78;
  const x = (width - w) / 2, y = (livre - h) / 2;
  const u = w / 600;
  const fx = 34 * u, fw = w - 68 * u;
  return { x, y, w, h, u, faixas: [{ x: fx, y: 196 * u, w: fw, h: 84 * u, a0: 0 }, { x: fx, y: 306 * u, w: fw, h: 84 * u, a0: 180 }] };
}

function desenharFolheto() {
  const ctx = drawingContext;
  if (!folhetoCanvas) criarFolheto();
  const G = folhetoGeo;
  ctx.save();
  ctx.fillStyle = "rgba(10,8,6,0.55)";
  ctx.fillRect(0, 0, width, height);
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 24 * G.u;
  ctx.shadowOffsetY = 8 * G.u;
  ctx.drawImage(folhetoCanvas, G.x, G.y, G.w, G.h);
  ctx.restore();
  // o dedo (☞) mostra para onde o visitante olha
  ctx.save();
  ctx.translate(G.x, G.y);
  const u = G.u;
  for (const f of G.faixas) {
    const d = ((vista.az - f.a0) % 360 + 360) % 360;
    // o campo de visão: um colchete sobre a faixa
    const a0 = vista.az - vista.fov / 2, a1 = vista.az + vista.fov / 2;
    for (const [p, q] of [[a0, a1], [a0 - 360, a1 - 360], [a0 + 360, a1 + 360]]) {
      const x0 = f.x + limitar((p - f.a0) / 180, 0, 1) * f.w, x1 = f.x + limitar((q - f.a0) / 180, 0, 1) * f.w;
      if (x1 - x0 < 1) continue;
      ctx.fillStyle = "rgba(150,40,30,0.08)";
      ctx.fillRect(x0, f.y, x1 - x0, f.h);
      ctx.strokeStyle = "rgba(150,40,30,0.7)";
      ctx.lineWidth = 1 * u;
      ctx.beginPath(); ctx.moveTo(x0, f.y - 3 * u); ctx.lineTo(x1, f.y - 3 * u); ctx.stroke();
    }
    if (d <= 180) {
      const x = f.x + d / 180 * f.w;
      ctx.fillStyle = "rgb(120,30,24)";
      ctx.font = `${20 * u}px ${FONTE}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.save();
      ctx.translate(x, f.y - 4 * u);
      ctx.rotate(Math.PI / 2);
      ctx.fillText("☞", 0, 0);
      ctx.restore();
    }
  }
  // a hora presente, escrita à mão no canto
  ctx.fillStyle = "rgba(60,40,90,0.85)";
  ctx.font = `italic ${13 * u}px ${FONTE}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(`visitado ás ${horaPorExtenso()}`, G.w - 34 * u, (G.ya || 640 * u) + 12 * u);
  ctx.restore();
}

function cliqueNoFolheto(x, y) {
  const G = folhetoGeo;
  if (!G) { folheto = false; return; }
  const lx = x - G.x, ly = y - G.y;
  for (const f of G.faixas) {
    if (lx >= f.x && lx <= f.x + f.w && ly >= f.y - 10 * G.u && ly <= f.y + f.h) {
      vista.az = (f.a0 + (lx - f.x) / f.w * 180) % 360;
      vista.vel = 0;
      ultimoToque = millis();
      folheto = false;
      return;
    }
  }
  if (lx < 0 || ly < 0 || lx > G.w || ly > G.h) folheto = false;
}

function criarFolheto() {
  const G = geometriaFolheto();
  folhetoGeo = G;
  const k = PD;
  const c = novoCanvas(G.w * k, G.h * k);
  const p = c.getContext("2d");
  p.scale(k, k);
  const W = G.w, H = G.h, u = G.u;
  // o papel: creme, manchado pelo tempo
  const papel = p.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.8);
  papel.addColorStop(0, "rgb(240,228,200)");
  papel.addColorStop(1, "rgb(214,192,150)");
  p.fillStyle = papel;
  p.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * W, y = Math.random() * H, r = rnd(6, 40) * u;
    const g = p.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(160,110,60,${rnd(0.04, 0.12)})`);
    g.addColorStop(1, "rgba(160,110,60,0)");
    p.fillStyle = g;
    p.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 2500; i++) {
    p.fillStyle = Math.random() < 0.5 ? "rgba(120,90,50,0.08)" : "rgba(255,250,236,0.12)";
    p.fillRect(Math.random() * W, Math.random() * H, rnd(0.5, 1.6) * u, rnd(0.5, 1.6) * u);
  }
  const tinta = "rgb(46,32,22)", vermelho = "rgb(140,36,28)";
  // molduras
  p.strokeStyle = tinta;
  p.lineWidth = 2.4 * u;
  p.strokeRect(14 * u, 14 * u, W - 28 * u, H - 28 * u);
  p.lineWidth = 0.7 * u;
  p.strokeRect(19 * u, 19 * u, W - 38 * u, H - 38 * u);
  for (const [cx, cy] of [[19, 19], [W / u - 19, 19], [19, H / u - 19], [W / u - 19, H / u - 19]]) {
    p.fillStyle = tinta;
    p.beginPath();
    p.moveTo(cx * u, (cy - 5) * u); p.lineTo((cx + 5) * u, cy * u); p.lineTo(cx * u, (cy + 5) * u); p.lineTo((cx - 5) * u, cy * u);
    p.closePath(); p.fill();
  }
  p.textAlign = "center";
  p.textBaseline = "alphabetic";
  // cabeçalho
  p.fillStyle = tinta;
  p.font = `${10 * u}px ${FONTE_SC}`;
  espacado(p, "RIO DE JANEIRO  ·  1891", W / 2, 44 * u, 2.2 * u);
  p.font = `${50 * u}px ${FONTE_TITULO}`;
  espacado(p, "PANORAMA", W / 2, 96 * u, 4 * u);
  p.font = `${19 * u}px ${FONTE_SC}`;
  espacado(p, "do Rio de Janeiro", W / 2, 122 * u, 2.5 * u);
  p.font = `italic ${12.5 * u}px ${FONTE_CORPO}`;
  p.fillText("pintado por VICTOR MEIRELLES e HENRIQUE LANGEROCK", W / 2, 142 * u);
  p.fillText("vista tomada do alto do Morro de Santo Antonio", W / 2, 157 * u);
  fio(p, W / 2, 168 * u, 150 * u, u, tinta);
  p.fillStyle = vermelho;
  p.font = `${13 * u}px ${FONTE_SC}`;
  espacado(p, "Chave para o visitante", W / 2, 185 * u, 1.6 * u);

  // as duas faixas do horizonte
  const numeros = MARCOS.slice().sort((a, b) => a.az - b.az);
  for (const f of G.faixas) desenharFaixa(p, f, numeros, u, tinta);
  p.fillStyle = tinta;
  p.font = `italic ${9.5 * u}px ${FONTE_CORPO}`;
  p.textAlign = "left";
  p.fillText("do Norte ao Sul, pelo Oriente", G.faixas[0].x, G.faixas[0].y - 4 * u);
  p.fillText("do Sul ao Norte, pelo Occidente", G.faixas[1].x, G.faixas[1].y - 4 * u);

  // a lista numerada, em duas colunas
  const y0 = 425 * u, col = (W - 68 * u) / 2;
  fio(p, W / 2, y0 - 14 * u, 120 * u, u, tinta);
  for (let i = 0; i < numeros.length; i++) {
    const m = numeros[i];
    const c2 = i >= Math.ceil(numeros.length / 2) ? 1 : 0;
    const linha = c2 ? i - Math.ceil(numeros.length / 2) : i;
    const x = 34 * u + c2 * (col + 12 * u), y = y0 + linha * 24 * u;
    p.textAlign = "right";
    p.fillStyle = vermelho;
    p.font = `bold ${11 * u}px ${FONTE_CORPO}`;
    p.fillText(`${i + 1}.`, x + 16 * u, y);
    p.textAlign = "left";
    p.fillStyle = tinta;
    p.font = `${12 * u}px ${FONTE_CORPO}`;
    p.fillText(m.antigo, x + 20 * u, y);
    if (m.nota) {
      p.font = `italic ${9.5 * u}px ${FONTE_CORPO}`;
      p.fillStyle = "rgb(90,70,50)";
      p.fillText(m.nota, x + 20 * u, y + 10.5 * u);
    }
  }
  // advertências, no tom da época
  const ya = y0 + Math.ceil(numeros.length / 2) * 24 * u + 10 * u;
  G.ya = ya;
  fio(p, W / 2, ya - 6 * u, 120 * u, u, tinta);
  p.textAlign = "center";
  p.fillStyle = tinta;
  p.font = `${12 * u}px ${FONTE_SC}`;
  espacado(p, "Advertencias", W / 2, ya + 12 * u, 1.5 * u);
  p.font = `italic ${11.2 * u}px ${FONTE_CORPO}`;
  const avisos = [
    "A cidade é abundantemente servida d'agua potavel.",
    "Os bonds, tirados por muares, partem com toda a pontualidade.",
    "Todas as ruas são illuminadas a gaz desde o cahir da tarde.",
    "Pede-se ao visitante não se debruçar sobre o parapeito.",
    "Recommenda-se o uso do binoculo."
  ];
  for (let i = 0; i < avisos.length; i++) p.fillText(avisos[i], W / 2, ya + (30 + i * 15) * u);
  // rodapé, já fora da época: as teclas
  p.font = `${9 * u}px ${FONTE}`;
  p.fillStyle = "rgba(70,50,36,0.85)";
  p.fillText(toque ? "toque numa faixa para olhar · o botão folheto fecha"
    : "teclas: ← → ↑ ↓ ou arrastar · B binóculo · T tempo · [ ] horas · S som · L legendas · clique numa faixa para olhar · F fecha", W / 2, H - 30 * u);
  folhetoCanvas = c;
}

function espacado(p, txt, x, y, esp) {
  const larguras = [...txt].map(ch => p.measureText(ch).width);
  const total = larguras.reduce((a, b) => a + b, 0) + esp * (txt.length - 1);
  let cx = x - total / 2;
  const al = p.textAlign;
  p.textAlign = "left";
  [...txt].forEach((ch, i) => { p.fillText(ch, cx, y); cx += larguras[i] + esp; });
  p.textAlign = al;
}

function fio(p, x, y, meia, u, tinta) {
  p.strokeStyle = tinta;
  p.lineWidth = 0.7 * u;
  p.beginPath(); p.moveTo(x - meia, y); p.lineTo(x - 6 * u, y); p.moveTo(x + 6 * u, y); p.lineTo(x + meia, y); p.stroke();
  p.fillStyle = tinta;
  p.beginPath(); p.moveTo(x, y - 3 * u); p.lineTo(x + 4 * u, y); p.lineTo(x, y + 3 * u); p.lineTo(x - 4 * u, y); p.closePath(); p.fill();
}

// uma faixa de 180° do horizonte, gravada a traço
function desenharFaixa(p, f, numeros, u, tinta) {
  const yTopo = HORIZ - 290, yBaixo = HORIZ + 120;
  const fy = y => f.y + (y - yTopo) / (yBaixo - yTopo) * f.h;
  const fxA = az => f.x + (az - f.a0) / 180 * f.w;
  p.save();
  p.beginPath(); p.rect(f.x, f.y, f.w, f.h); p.clip();
  const n = Math.floor(f.w / (1.6 * u));
  // água: traços horizontais
  p.strokeStyle = "rgba(46,32,22,0.5)";
  p.lineWidth = 0.4 * u;
  for (let yy = HORIZ + 4; yy < yBaixo; yy += 7) {
    p.beginPath();
    let dentro = false;
    for (let i = 0; i <= n; i++) {
      const az = f.a0 + i / n * 180;
      const ok = agua(az) > 0.5 && yy < (ycTab[Math.floor(az * 10) % 3600] || HORIZ + 80);
      const x = f.x + i / n * f.w;
      if (ok && !dentro) { p.moveTo(x, fy(yy)); dentro = true; }
      else if (ok) p.lineTo(x, fy(yy));
      else dentro = false;
    }
    p.stroke();
  }
  // planos: hachura vertical, mais densa quanto mais perto
  const planos = [{ pl: 0, passo: 4, a: 0.35 }, { pl: 1, passo: 2.6, a: 0.6 }, { pl: 2, passo: 1.8, a: 0.8 }];
  for (const q of planos) {
    p.strokeStyle = `rgba(46,32,22,${q.a})`;
    p.lineWidth = 0.45 * u;
    p.beginPath();
    for (let x = 0; x < f.w; x += q.passo * u) {
      const az = f.a0 + x / f.w * 180;
      const t = perfis[q.pl] ? perfis[q.pl][Math.floor(az * PX / 3) % perfis[q.pl].length] : -1;
      if (!(t > 0)) continue;
      const base = q.pl === 2 ? (ycTab[Math.floor(az * 10) % 3600] || HORIZ + 60) : yBase(q.pl, az) + (q.pl === 1 ? 26 : 2);
      p.moveTo(f.x + x, fy(t)); p.lineTo(f.x + x, fy(base));
    }
    p.stroke();
    // o contorno
    p.lineWidth = (0.6 + q.pl * 0.3) * u;
    p.strokeStyle = tinta;
    p.beginPath();
    let dentro = false;
    for (let i = 0; i <= n; i++) {
      const az = f.a0 + i / n * 180;
      const t = perfis[q.pl] ? perfis[q.pl][Math.floor(az * PX / 3) % perfis[q.pl].length] : -1;
      const x = f.x + i / n * f.w;
      if (t > 0) { if (dentro) p.lineTo(x, fy(t)); else { p.moveTo(x, fy(t)); dentro = true; } }
      else dentro = false;
    }
    p.stroke();
  }
  // o casario: telhadinhos em zigue-zague
  p.strokeStyle = tinta;
  p.lineWidth = 0.6 * u;
  p.beginPath();
  for (let x = 0; x < f.w; x += 3 * u) {
    const az = f.a0 + x / f.w * 180;
    const yc = fy(ycTab[Math.floor(az * 10) % 3600] || HORIZ + 60);
    p.moveTo(f.x + x, yc + 2 * u); p.lineTo(f.x + x + 1.5 * u, yc - 0.5 * u); p.lineTo(f.x + x + 3 * u, yc + 2 * u);
  }
  p.stroke();
  p.restore();
  // moldura e graduação
  p.strokeStyle = tinta;
  p.lineWidth = 0.9 * u;
  p.strokeRect(f.x, f.y, f.w, f.h);
  p.fillStyle = tinta;
  p.font = `${9 * u}px ${FONTE_CORPO}`;
  p.textAlign = "center";
  const nomes = { 0: "N", 45: "NE", 90: "L", 135: "SE", 180: "S", 225: "SO", 270: "O", 315: "NO", 360: "N" };
  for (let a = 0; a <= 180; a += 15) {
    const x = fxA(f.a0 + a);
    p.beginPath(); p.moveTo(x, f.y + f.h); p.lineTo(x, f.y + f.h + (a % 45 === 0 ? 4 : 2) * u); p.stroke();
    const nome = nomes[f.a0 + a];
    if (nome) p.fillText(nome, x, f.y + f.h + 13 * u);
  }
  // os números
  for (let i = 0; i < numeros.length; i++) {
    const m = numeros[i];
    const d = m.az - f.a0;
    if (d < 0 || d > 180) continue;
    const x = fxA(m.az);
    const yM = marcosY[m.az] !== undefined ? marcosY[m.az] : (ycTab[Math.floor(m.az * 10) % 3600] || HORIZ + 40);
    const y = fy(Math.max(yTopo + 30, yM));
    const yr = f.y + 9 * u + (i % 2) * 11 * u;
    p.strokeStyle = "rgba(140,36,28,0.8)";
    p.lineWidth = 0.5 * u;
    p.beginPath(); p.moveTo(x, yr + 4 * u); p.lineTo(x, Math.max(yr + 5 * u, y - 1 * u)); p.stroke();
    p.fillStyle = "rgb(246,236,212)";
    p.beginPath(); p.arc(x, yr, 5.2 * u, 0, Math.PI * 2); p.fill();
    p.strokeStyle = "rgb(140,36,28)";
    p.beginPath(); p.arc(x, yr, 5.2 * u, 0, Math.PI * 2); p.stroke();
    p.fillStyle = "rgb(140,36,28)";
    p.font = `bold ${7.5 * u}px ${FONTE_CORPO}`;
    p.textBaseline = "middle";
    p.fillText(String(i + 1), x, yr + 0.3 * u);
    p.textBaseline = "alphabetic";
  }
}

// ================================================================
// O SOM (S): mar, sinos das horas, gaivotas, grilos, sineta, latidos
// Tudo sintetizado com a Web Audio API, sem arquivos.
// ================================================================
let som = null, somLigado = false;

function alternarSom() {
  if (!som) criarSom();
  if (!som) return;
  somLigado = !somLigado;
  if (som.ctx.state === "suspended") som.ctx.resume();
  som.mestre.gain.setTargetAtTime(somLigado ? 0.8 : 0, som.ctx.currentTime, 0.3);
}

function criarSom() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  const mestre = ctx.createGain();
  mestre.gain.value = 0;
  mestre.connect(ctx.destination);
  // o mar: ruído marrom num laço, filtrado, com o volume das ondas
  const n = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++) {
    v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = v * 3.5;
  }
  const mar = ctx.createBufferSource();
  mar.buffer = buf;
  mar.loop = true;
  const filtro = ctx.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 700;
  const ondas = ctx.createGain();
  ondas.gain.value = 0.2;
  mar.connect(filtro);
  filtro.connect(ondas);
  ondas.connect(mestre);
  mar.start();
  // grilos: um tom agudo picotado por dois osciladores lentos
  const grilo = ctx.createOscillator();
  grilo.frequency.value = 4300;
  const picote = ctx.createGain();
  picote.gain.value = 0.5;
  const lfo = ctx.createOscillator();
  lfo.type = "square";
  lfo.frequency.value = 26;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 0.5;
  lfo.connect(lfoG);
  lfoG.connect(picote.gain);
  const grilosGanho = ctx.createGain();
  grilosGanho.gain.value = 0;
  const pausa = ctx.createOscillator();
  pausa.type = "square";
  pausa.frequency.value = 0.8;
  const pausaG = ctx.createGain();
  pausaG.gain.value = 0.5;
  const grupos = ctx.createGain();
  grupos.gain.value = 0.5;
  pausa.connect(pausaG);
  pausaG.connect(grupos.gain);
  grilo.connect(picote);
  picote.connect(grupos);
  grupos.connect(grilosGanho);
  grilosGanho.connect(mestre);
  grilo.start(); lfo.start(); pausa.start();
  som = { ctx, mestre, ondas, filtro, grilosGanho, proximaGaivota: 3 };
}

function atualizarSom(dt) {
  if (!som || !somLigado) return;
  const t = som.ctx.currentTime;
  const amp = 0.16 + 0.08 * Math.sin(tempo * 0.45) + 0.05 * Math.sin(tempo * 1.27);
  som.ondas.gain.setTargetAtTime(amp, t, 0.25);
  som.filtro.frequency.setTargetAtTime(500 + 300 * Math.sin(tempo * 0.45), t, 0.3);
  som.grilosGanho.gain.setTargetAtTime(0.012 * astro.escuro, t, 0.8);
  som.proximaGaivota -= dt;
  if (som.proximaGaivota <= 0) {
    som.proximaGaivota = rnd(2.5, 8);
    if (pronto && astro.dia > 0.4 && camPrincipal && gaivotas.some(g => noCampo(camPrincipal, g.x, 0))) grito();
  }
}

function envelope(g, t0, ataque, pico, queda) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(pico, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + ataque + queda);
}

// grito de gaivota: um tom que cai, com vibrato
function grito() {
  const c = som.ctx, t0 = c.currentTime + 0.02;
  const vezes = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < vezes; i++) {
    const t = t0 + i * 0.28;
    const o = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(rnd(1500, 1800), t);
    o.frequency.exponentialRampToValueAtTime(rnd(800, 1000), t + 0.22);
    vib.frequency.value = 28;
    vg.gain.value = 40;
    vib.connect(vg); vg.connect(o.frequency);
    envelope(g, t, 0.02, 0.05, 0.22);
    o.connect(g); g.connect(som.mestre);
    o.start(t); vib.start(t); o.stop(t + 0.3); vib.stop(t + 0.3);
  }
}

// um sino de bronze: parciais inarmônicas que decaem
function sino(t, f0, vol) {
  const c = som.ctx;
  const parciais = [[0.5, 1, 4], [1, 0.8, 2.6], [1.19, 0.5, 2], [1.5, 0.4, 1.6], [2, 0.35, 1.2], [2.52, 0.2, 0.9], [3, 0.15, 0.7]];
  for (const [r, a, dur] of parciais) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f0 * r;
    envelope(g, t, 0.005, Math.max(0.0002, 0.05 * a * vol), dur);
    o.connect(g); g.connect(som.mestre);
    o.start(t); o.stop(t + dur + 0.1);
  }
}

// as horas no sino da igreja; às seis da tarde, as Ave-Marias
function tocarHoras(h) {
  if (!som || !somLigado) return;
  const t0 = som.ctx.currentTime + 0.1;
  if (h === 18) {
    let t = t0;
    for (let g = 0; g < 3; g++) {
      for (let i = 0; i < 3; i++) { sino(t, 330, 1); t += 1.6; }
      t += 2.4;
    }
    for (let i = 0; i < 8; i++) { sino(t, 330 * (i % 2 ? 1.19 : 1), 0.8); t += 0.7; }
    return;
  }
  const n = h % 12 === 0 ? 12 : h % 12;
  for (let i = 0; i < n; i++) sino(t0 + i * 2.1, 330, 1);
}

// a sineta do bonde, se ele estiver à vista
function tocarSineta(b) {
  if (b) b.sineta = 2;
  if (!som || !somLigado || !camPrincipal) return;
  if (b && !noCampo(camPrincipal, b.az * PX, 200)) return;
  const c = som.ctx, t0 = c.currentTime + 0.02;
  for (let i = 0; i < 2; i++) {
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
    o.frequency.value = 1760; o2.frequency.value = 2640;
    envelope(g, t0 + i * 0.22, 0.003, 0.05, 0.5);
    o.connect(g); o2.connect(g); g.connect(som.mestre);
    o.start(t0 + i * 0.22); o2.start(t0 + i * 0.22); o.stop(t0 + i * 0.22 + 0.6); o2.stop(t0 + i * 0.22 + 0.6);
  }
}

// latido: dois golpes de ruído filtrado
function latir() {
  if (!som || !somLigado || !camPrincipal || !cao || !noCampo(camPrincipal, cao.x, 200)) return;
  const c = som.ctx, t0 = c.currentTime + 0.02;
  const n = c.sampleRate * 0.15, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 4);
  for (let i = 0; i < 2; i++) {
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf;
    f.type = "bandpass"; f.frequency.value = rnd(500, 800); f.Q.value = 3;
    g.gain.value = 0.25;
    src.connect(f); f.connect(g); g.connect(som.mestre);
    src.start(t0 + i * 0.22);
  }
}

// apito da barca a vapor ao atracar
function apito(t) {
  if (!som || !somLigado) return;
  const c = som.ctx, t0 = c.currentTime + 0.05;
  const vol = 0.012 + 0.03 * t;
  const f = c.createBiquadFilter();
  f.type = "lowpass"; f.frequency.value = 1400;
  f.connect(som.mestre);
  for (const fr of [349, 440, 523]) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sawtooth";
    o.frequency.value = fr;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.08);
    g.gain.setValueAtTime(vol, t0 + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
    o.connect(g); g.connect(f);
    o.start(t0); o.stop(t0 + 1.6);
  }
}
