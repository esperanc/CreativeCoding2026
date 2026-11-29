// =====================================================================
//  COLETIVA DESORGANIZADA: AS SALAS  —  projeto final, parte 3
//  Victor Hugo Figueiredo Pereira da Silva — Programação Criativa 2026
// ---------------------------------------------------------------------
//  Parte 1: a folha rasgada em territórios, um para cada artista.
//  Parte 2: a galeria sem paredes, com cavaletes de vidro como os do MASP
//           e uma visita guiada em que a câmera voa de obra em obra.
//  Parte 3: cada obra é uma porta. Clicando no quadro, a visita entra na
//           SALA do artista, uma sala de aula em forma de museu:
//             - na parede do fundo, a obra grande e a ficha do artista;
//             - à esquerda, A IDEIA: o conceito, em poucas palavras;
//             - à direita, NO CÓDIGO: o mecanismo animado ao vivo (o que a
//               obra esconde) e as características do código;
//             - na parede da porta, ONDE E QUANDO o artista ganhou
//               relevância e em que slides da disciplina o assunto aparece.
//
//  Só se desenha o que aparece: dentro da sala a galeria some (não é
//  desenhada nem pintada), as texturas da sala são feitas na hora em que
//  se entra e reaproveitadas na próxima, e o que está fora do campo de
//  visão da câmera (na galeria e na sala) é pulado (veja visivel()).
//
//  Galeria: clique no quadro = entra na sala | clique fora ou → = próxima
//           ← = anterior | 1 a 9 = ir à obra | E = entra na sala da obra
//           ESPAÇO = pausa | V = planta | mouse = olhar em volta
//           R = repintar | F = terminar pinturas | N = nova exposição
//           D = desordem | H = legendas | S = PNG
//  Sala:    clique numa parede = vai até ela | clique na porta ou ESC =
//           volta | → / ← = próxima / anterior parede | 1 a 5 = parede
// =====================================================================

// ------------------------------------------------------------- medidas
// O salão é medido em centímetros. No WEBGL do p5 o eixo y aponta para
// BAIXO, então uma altura de 160 cm é y = -160.
const LX = 2800, LZ = 2000;  // tamanho da folha no chão (x e z)
const SOBRA = 90;            // margem transparente em volta da folha
const PXCM = 0.9;            // pixels de textura por centímetro de folha
const DENS = 4.6;            // pixels de tela por centímetro de obra
const OLHO = 160;            // altura dos olhos e do centro das obras
const FOV = 0.87;            // abertura vertical da câmera (uns 50 graus)
const BASE = 42;             // altura do bloco de concreto do cavalete
const ENTRADA = { x: 0, y: -400, z: LZ / 2 + 1150, yaw: 0, pitch: -0.06 };
const T_ABERTURA = 9, T_PARADA = 11, T_FIM = 8; // segundos em cada parada

const URL_FONTE =
  "https://cdn.jsdelivr.net/fontsource/fonts/space-mono@latest/latin-700-normal.woff";
const MONO = "ui-monospace, Menlo, Consolas, monospace";

// Fotos do picsum.photos (servidor que libera CORS, senão não daria para
// ler os pixels). A semente escolhe uma; ela é o "modelo vivo" do Asendorf.
const FOTOS = [
  { id: 1069, autor: "Marat Gilyadzinov" }, { id: 152, autor: "Steven Spassov" },
  { id: 593, autor: "Paula Borowska" }, { id: 503, autor: "Ramiro Checchi" },
  { id: 360, autor: "Cas Cornelissen" }, { id: 1080, autor: "veeterzy" },
];

const PALETAS = [
  { nome: "Risografia", papel: "#f1e9d6", tinta: "#1d1d1b",
    cores: ["#e2452d", "#f2b233", "#2b5fd9", "#1f7a63", "#f08fa8", "#20242c"] },
  { nome: "Itacoatiara", papel: "#efe6d2", tinta: "#1c2a30",
    cores: ["#0f6e8c", "#f25c3b", "#f7c548", "#2a3d45", "#9fd3c7", "#d94f70"] },
  { nome: "Madrugada", papel: "#eae4d8", tinta: "#17172b",
    cores: ["#3d2c8d", "#e84a5f", "#ffb400", "#16a085", "#1b1b3a", "#ff8fb1"] },
  { nome: "Feira", papel: "#f3ead3", tinta: "#231a14",
    cores: ["#d7263d", "#f49d37", "#3f88c5", "#2e933c", "#140f2d", "#f2d0a4"] },
];

// Cada artista: nome, a marca dele, a parte da disciplina que eu uso para
// imitá-la (com o número da aula), o tamanho da obra (cm) e como ela é feita:
//   pinta  = função geradora que pinta aos poucos (passos = quantos yields;
//            semFim = recomeça sozinha quando termina)
//   anima  = função que redesenha a tela inteira a cada quadro
//   shader = pintada direto na placa de vídeo
// invade = o que o artista deixa vazar para o piso do salão.
const ARTISTAS = [
  { nome: "Tyler Hobbs", marca: "fitas no campo de fluxo",
    aula: "aula 4: noise() e campo de fluxo", w: 150, h: 190,
    pinta: hobbs, passos: 1500, invade: hobbsInvade },
  { nome: "Dmitri Cherniak", marca: "barbante em volta de pinos",
    aula: "aula 3: vetores, atan2 e tangentes", w: 160, h: 160,
    pinta: cherniak, passos: 190, invade: cherniakInvade },
  { nome: "Manolo Gamboa Naon", marca: "excesso de círculos",
    aula: "aula 4: acaso moldado com pow(random())", w: 170, h: 170,
    pinta: gamboa, passos: 171, invade: gamboaInvade },
  { nome: "Zach Lieberman", marca: "ondas de luz em degradê",
    aula: "aulas 3 e 7: seno e mistura aditiva", w: 230, h: 145,
    prepara: liebermanPrepara, anima: lieberman, invade: liebermanInvade },
  { nome: "Jared Tarbell", marca: "rachaduras com areia",
    aula: "aula 5: agente que lê o próprio rastro", w: 160, h: 160,
    pinta: tarbell, passos: 1500, invade: tarbellInvade },
  { nome: "Casey Reas", marca: "linhas do encontro",
    aula: "aula 5: emergência (regra local, forma global)", w: 200, h: 150,
    pinta: reas, passos: 421, invade: reasInvade },
  { nome: "Ryoji Ikeda", marca: "código de barras",
    aula: "aulas 6 e 7: dado que vira tipografia e imagem", w: 260, h: 120,
    prepara: ikedaPrepara, anima: ikeda, invade: ikedaInvade },
  { nome: "Refik Anadol", marca: "pigmento de dados",
    aula: "aula 10: shader (fbm com domain warping)", w: 300, h: 180,
    shader: true, invade: anadolInvade },
  { nome: "Kim Asendorf", marca: "pixel sorting",
    aula: "aula 7: imagem (ler e ordenar os pixels)", w: 140, h: 190,
    pinta: asendorf, passos: 560, semFim: true, invade: asendorfInvade },
];

// --------------------------------------------------------------- estado
let semente;            // número que define a exposição inteira
let nivel = 1;          // desordem: 0 = arrumado, 1 = desorganizado, 2 = caos
let pal, giro, fundo;   // paleta, rotação do campo de fluxo, cor do salão
let fonte = null;       // fonte baixada por URL (para o textToPoints)
let foto = null, fotoInfo = null, pedido = 0; // a foto do picsum
let leitor = null;      // canvas escondido, só para ler pixels
let celulas = [];       // os nove territórios da folha
let obras = [];         // as nove obras, uma por cavalete
let roteiro = [];       // ordem em que a visita passa pelas obras
let folha, piso;        // texturas do chão: a folha e o piso em volta
let nuvem = [];         // o título em confete suspenso (p5.Geometry por cor)
let pigmento;           // o shader do Anadol
let hudObra, hudInfo, hudLinks, hudLigado = true;
let sobre = null;       // obra (ou peça da sala) que está debaixo do mouse
let contagem = { obras: 0, pecas: 0 }; // o que foi desenhado no último quadro

// A "tela da vez": os pintores desenham sempre nestas variáveis globais.
// A função entra() troca todas de uma vez antes de cada artista trabalhar.
let ctx;                // contexto 2D da tela (ou do piso)
let u;                  // unidade de medida da tela
let rng;                // gerador de números aleatórios da tela
let ox = 0, oy = 0;     // posição da tela dentro do campo de ruído comum

// A visita: -1 = entrada, 0..8 = obra do roteiro, 9 = de volta à entrada.
let passo = -1, daVez = null;
let modo = "abertura";  // abertura, viagem, parada, aerea ou fim
let depois = "parada";  // modo em que a viagem termina
let tFase = 0, durViagem = 1, voo = 0;
let de = null, para = null;          // poses do começo e do fim da viagem
let base = { ...ENTRADA };           // pose da visita (sem o mouse)
let cam = { ...ENTRADA };            // pose final da câmera
let olhar = { yaw: 0, pitch: 0 }, mexeu = false;
let pausa = false, pressa = false;

// ---------------------------------------------------------------- setup

async function setup() {
  pixelDensity(min(2, displayDensity()));
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke();
  pigmento = createShader(VERTICES, FRAGMENTOS);
  criaLegendas();
  // A fonte vem por URL. Se não chegar em 4 segundos (sem rede, por
  // exemplo), o título é feito de outro jeito: veja pontosDoTitulo().
  try { fonte = await comPrazo(loadFont(URL_FONTE), 4000); }
  catch (erro) { fonte = null; }
  // ?semente=123 na URL repete uma exposição específica
  const pedida = new URLSearchParams(window.location.search).get("semente");
  semente = pedida !== null && !isNaN(parseInt(pedida))
    ? parseInt(pedida) : floor(Math.random() * 100000);
  montar();
}

// Espera uma promessa só até certo prazo (em milissegundos).
function comPrazo(promessa, ms) {
  const prazo = new Promise((ok, falha) => setTimeout(() => falha(new Error("prazo")), ms));
  return Promise.race([promessa, prazo]);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (pal) ajustaJanela(); // as obras continuam; só muda de onde a câmera as vê
}

// Monta a exposição do zero a partir da semente.
function montar() {
  const s = espalha(semente);
  randomSeed(s);
  noiseSeed(s);
  pal = random(PALETAS);
  pal = { ...pal, cores: shuffle(pal.cores.slice()) };
  giro = random(TWO_PI);
  fundo = corRGB(mescla(pal.tinta, "#000000", 0.45));
  plantaBaixa();   // onde fica cada cavalete e de quem é cada território
  roteiriza();     // em que ordem a visita passa por eles
  pintaPiso();
  pintaFolha(s);   // a folha rasgada, que é o piso do salão
  criaObras(s);    // as telas e os pintores
  ajustaJanela();  // distância de observação e o título suspenso
  passo = -1; daVez = null; modo = "abertura"; depois = "parada"; tFase = 0;
  pausa = false; pressa = false;
  base = { ...ENTRADA };
  pedeFoto(s);
}

// Sementes vizinhas (1, 2, 3...) dão sorteios quase iguais no gerador do
// p5. Este embaralhador de bits (o final do MurmurHash3) afasta umas das
// outras antes do randomSeed().
function espalha(n) {
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}

// --------------------------------------------------------- planta baixa

// Sorteia a posição dos nove cavaletes e dá a cada um o seu território.
// As coordenadas aqui são as da folha: x de 0 a LX, y de 0 a LZ.
function plantaBaixa() {
  const n = ARTISTAS.length, pontos = [];
  for (let i = 0; i < n; i++) {
    if (nivel === 0) {
      // arrumado: três fileiras, todos virados para a entrada, como no MASP
      pontos.push({ x: LX * (0.2 + 0.3 * (i % 3)), y: LZ * (0.2 + 0.3 * floor(i / 3)) });
      continue;
    }
    // "melhor candidato" de Mitchell: sorteio 40 candidatos e fico com o
    // que está mais longe dos pontos já colocados
    let melhor = null, melhorD = -1;
    for (let k = 0; k < 40; k++) {
      const c = { x: random(0.1, 0.9) * LX, y: random(0.13, 0.87) * LZ };
      let d = Infinity;
      for (const p of pontos) d = min(d, dist(c.x, c.y, p.x, p.y));
      if (pontos.length === 0) d = random();
      if (d > melhorD) { melhorD = d; melhor = c; }
    }
    pontos.push(melhor);
  }
  const ordem = shuffle(ARTISTAS.slice());
  celulas = pontos.map((p, i) => {
    const conv = territorio(p, pontos);
    const xs = conv.map(q => q.x), ys = conv.map(q => q.y);
    const x0 = min(...xs), y0 = min(...ys);
    return {
      p, conv, borda: rasgar(conv), artista: ordem[i],
      cx: x0, cy: y0, cw: max(...xs) - x0, ch: max(...ys) - y0,
      cor: pal.cores[i % pal.cores.length],
      x: p.x - LX / 2, z: p.y - LZ / 2, // posição no salão
    };
  });
  // Para que lado cada cavalete olha (ang = 0 é de frente para a entrada).
  // O mesmo campo de ruído que guia as fitas do Hobbs gira os cavaletes.
  celulas.forEach((c, i) => {
    const ruido = noise(c.p.x * 1.25 / LZ, c.p.y * 1.25 / LZ);
    let ang = 0;
    if (nivel === 1) ang = (ruido - 0.5) * 2.6;
    if (nivel === 2) ang = ruido * TWO_PI * 2 + giro;
    // curadoria: giro mais um pouco até ninguém tapar a vista de quem para
    // na frente desta obra
    for (let k = 0; nivel > 0 && k < 16 && !vistaLivre(i, ang); k++) ang += 0.4;
    c.ang = ang;
    c.tomba = nivel === 2 ? random(-0.06, 0.06) : 0; // no caos, cavalete torto
  });
}

// Quem para a 3,5 m da obra i enxerga a obra inteira?
function vistaLivre(i, ang) {
  const p = celulas[i].p;
  const sx = p.x + sin(ang) * 350, sy = p.y + cos(ang) * 350;
  if (sx < -150 || sx > LX + 150 || sy < -150 || sy > LZ + 380) return false;
  for (let j = 0; j < celulas.length; j++) {
    if (j === i) continue;
    const q = celulas[j].p;
    if (dist(sx, sy, q.x, q.y) < 240) return false;       // esbarra no vizinho
    // distância do vizinho até a linha de visão (do visitante à obra)
    const t = constrain(((q.x - p.x) * (sx - p.x) + (q.y - p.y) * (sy - p.y)) / (350 * 350), 0, 1);
    if (dist(q.x, q.y, lerp(p.x, sx, t), lerp(p.y, sy, t)) < 170) return false;
  }
  return true;
}

// Território de Voronoi do ponto p: começa com a folha inteira e corta
// fora, vizinho por vizinho, a metade que fica mais perto do vizinho.
function territorio(p, pontos) {
  let pol = [{ x: 0, y: 0 }, { x: LX, y: 0 }, { x: LX, y: LZ }, { x: 0, y: LZ }];
  for (const q of pontos) {
    if (q === p) continue;
    const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    const nx = q.x - p.x, ny = q.y - p.y;
    const lado = v => (v.x - mx) * nx + (v.y - my) * ny; // <= 0: lado de p
    const novo = [];
    for (let i = 0; i < pol.length; i++) {
      const a = pol[i], b = pol[(i + 1) % pol.length];
      const la = lado(a), lb = lado(b);
      if (la <= 0) novo.push(a);
      if ((la < 0 && lb > 0) || (la > 0 && lb < 0)) {
        const t = la / (la - lb);
        novo.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
      }
    }
    pol = novo;
  }
  return pol;
}

// Rasga a borda: divide cada lado em pedacinhos e empurra cada ponto por
// um ruído que só depende da POSIÇÃO. Como vizinhos compartilham o lado,
// os dois rasgam igual e as bordas continuam encaixando.
function rasgar(pol) {
  const amp = 28 * nivel, pedaco = 24, r = [];
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i], b = pol[(i + 1) % pol.length];
    const n = max(1, ceil(dist(a.x, a.y, b.x, b.y) / pedaco));
    for (let k = 0; k < n; k++) {
      const x = lerp(a.x, b.x, k / n), y = lerp(a.y, b.y, k / n);
      const dx = noise(x * 0.0024, y * 0.0024, 31.7) - 0.5 +
                 0.35 * (noise(x * 0.02, y * 0.02, 5.1) - 0.5);
      const dy = noise(x * 0.0024, y * 0.0024, 77.3) - 0.5 +
                 0.35 * (noise(x * 0.02, y * 0.02, 9.4) - 0.5);
      r.push({ x: x + 2 * amp * dx, y: y + 2 * amp * dy });
    }
  }
  return r;
}

// Ordem da visita: saindo da entrada, vou sempre ao cavalete mais próximo
// que ainda não visitei (heurística do "vizinho mais próximo").
function roteiriza() {
  roteiro = [];
  let x = LX / 2, y = LZ + 1150;
  const falta = celulas.map((c, i) => i);
  while (falta.length) {
    let m = 0;
    for (let k = 1; k < falta.length; k++) {
      const a = celulas[falta[k]].p, b = celulas[falta[m]].p;
      if (dist(x, y, a.x, a.y) < dist(x, y, b.x, b.y)) m = k;
    }
    const i = falta.splice(m, 1)[0];
    roteiro.push(i);
    celulas[i].num = roteiro.length; // o número pintado no chão
    x = celulas[i].p.x; y = celulas[i].p.y;
  }
}

// ----------------------------------------------------------------- piso

// O chão em volta da folha: um degradê redondo que some no escuro.
function pintaPiso() {
  if (!piso) piso = createImage(256, 256);
  const k = piso.drawingContext;
  const g = k.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, mescla(pal.tinta, "#ffffff", 0.1));
  g.addColorStop(0.3, mescla(pal.tinta, "#000000", 0.2));
  g.addColorStop(1, mescla(pal.tinta, "#000000", 0.45));
  k.fillStyle = g;
  k.fillRect(0, 0, 256, 256);
  piso.setModified(true); // avisa o WEBGL que a textura mudou
}

// A folha da parte 1, agora deitada no chão: os territórios coloridos, a
// borda rasgada, o número de cada obra e as INVASÕES dos artistas.
function pintaFolha(s) {
  const W = ceil((LX + 2 * SOBRA) * PXCM), H = ceil((LZ + 2 * SOBRA) * PXCM);
  if (!folha) folha = createImage(W, H);
  ctx = folha.drawingContext;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  // daqui em diante desenho em centímetros, com a origem no canto da folha
  ctx.setTransform(PXCM, 0, 0, PXCM, SOBRA * PXCM, SOBRA * PXCM);
  u = LZ; ox = 0; oy = 0; rng = criaRng(s + 5);

  ctx.save();
  ctx.beginPath(); // nada sai de dentro da silhueta rasgada da folha
  for (const c of celulas) {
    c.borda.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
    ctx.closePath();
  }
  ctx.clip();
  for (const c of celulas) {
    caminho(c.borda);
    ctx.fillStyle = mescla(c.cor, pal.tinta, 0.4);
    ctx.fill();
  }
  for (const c of celulas) {
    const nx = sin(c.ang), ny = cos(c.ang); // para onde o cavalete olha
    halo(c.p.x + nx * 160, c.p.y + ny * 160, 340, pal.papel, 0.2, "lighter"); // luz
    halo(c.p.x, c.p.y, 100, "#000000", 0.6, "source-over");                   // sombra
    // número e sobrenome, escritos para quem está de frente para a obra
    ctx.save();
    ctx.translate(c.p.x + nx * 105, c.p.y + ny * 105);
    ctx.rotate(-c.ang);
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillStyle = rgba(pal.papel, 0.92);
    ctx.font = `bold 80px ${MONO}`;
    ctx.fillText(String(c.num).padStart(2, "0"), 0, 0);
    ctx.font = `bold 24px ${MONO}`;
    ctx.fillText(c.artista.nome.split(" ").pop().toUpperCase(), 0, 82);
    ctx.restore();
  }
  ctx.lineJoin = "round";
  for (const c of celulas) { // o rasgo: a borda de papel entre os territórios
    caminho(c.borda);
    ctx.strokeStyle = rgba(pal.papel, 0.9); ctx.lineWidth = 6; ctx.stroke();
  }
  // as invasões: cada artista vaza para o território dos outros
  if (nivel > 0)
    for (const c of embaralha(celulas.slice()))
      for (const quadro of c.artista.invade(c)) { /* desenha tudo de uma vez */ }
  ctx.restore();
  ctx.textAlign = "left";
  folha.setModified(true);
}

function caminho(pol) {
  ctx.beginPath();
  pol.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
  ctx.closePath();
}

// ---------------------------------------------------------------- obras

// Cria a tela de cada artista. Cada tela é uma p5.Image em que eu desenho
// direto pelo contexto 2D do canvas; no salão ela vira textura de um plano.
function criaObras(s) {
  obras = celulas.map((c, i) => {
    const a = c.artista;
    const o = { i, artista: a, num: c.num, w: a.w, h: a.h,
                x: c.x, z: c.z, ang: c.ang, tomba: c.tomba, credito: 0, extra: "",
                cor: c.cor, celula: c, ve: true };
    o.vw = a.w + 26;                       // largura do vidro
    o.vh = OLHO + a.h / 2 + 14 - 28;       // o vidro vai de 28 cm até acima da obra
    o.bw = max(50, o.vw * 0.32);           // largura do bloco de concreto
    if (!a.shader) {
      o.W = round(a.w * DENS); o.H = round(a.h * DENS);
      if (!a.tela) {                       // as telas são reaproveitadas
        a.tela = createImage(o.W, o.H);
        a.mini = createImage(ceil(o.W / 3), ceil(o.H / 3));
        a.mini.drawingContext.imageSmoothingQuality = "high";
      }
      o.tela = a.tela; o.mini = a.mini;
      o.ctx = o.tela.drawingContext;
      o.u = min(o.W, o.H) * 2.5;
      // cada tela é uma lupa sobre o MESMO campo de ruído, no lugar em que
      // o cavalete está: por isso obras vizinhas têm fluxos parecidos
      o.ox = c.p.x * 1.25 / LZ; o.oy = c.p.y * 1.25 / LZ;
      o.rng = criaRng(s + 101 * (i + 1));
      const cantos = [{ x: 0, y: 0 }, { x: o.W, y: 0 }, { x: o.W, y: o.H }, { x: 0, y: o.H }];
      o.area = { cx: 0, cy: 0, cw: o.W, ch: o.H, p: { x: o.W / 2, y: o.H / 2 },
                 conv: cantos, borda: cantos };
      entra(o);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      if (a.prepara) a.prepara(o);
      if (a.anima) a.anima(o, 0);
      if (a.pinta) { o.gen = a.pinta(o.area); o.gen.next(); } // só o fundo, por enquanto
      o.sujo = o.sujoMini = true;
    }
    o.verso = fazVerso(o);
    return o;
  });
}

// Troca a "tela da vez": a partir daqui os pintores desenham na obra o.
function entra(o) {
  ctx = o.ctx; u = o.u; rng = o.rng; ox = o.ox; oy = o.oy;
}

// O verso da tela, como no MASP: a etiqueta fica ATRÁS da obra. Primeiro
// a gente olha; depois dá a volta e descobre de quem é.
function fazVerso(o) {
  const a = o.artista, L = 3; // 3 pixels por centímetro
  if (!a.verso) a.verso = createImage(round(o.w * L), round(o.h * L));
  const k = a.verso.drawingContext, W = a.verso.width, H = a.verso.height;
  k.fillStyle = "#b9ab8e"; k.fillRect(0, 0, W, H);                // linho cru
  k.fillStyle = "#806343";                                        // chassi de madeira
  k.fillRect(0, 0, W, 8 * L); k.fillRect(0, H - 8 * L, W, 8 * L);
  k.fillRect(0, 0, 8 * L, H); k.fillRect(W - 8 * L, 0, 8 * L, H);
  k.fillRect(W / 2 - 3.5 * L, 0, 7 * L, H);                       // travessa
  const ew = min(W - 24 * L, 112 * L), eh = 50 * L;               // etiqueta de papel
  const ex = (W - ew) / 2, ey = (H - eh) / 2, t = 3.5 * L;
  k.fillStyle = "rgba(0,0,0,0.25)"; k.fillRect(ex + L, ey + L, ew, eh);
  k.fillStyle = "#f7f2e6"; k.fillRect(ex, ey, ew, eh);
  k.textBaseline = "top"; k.textAlign = "left";
  const linha = (txt, y, tam, cor, peso) => {
    k.font = `${peso} ${tam}px ${MONO}`; k.fillStyle = cor;
    k.fillText(txt, ex + 5 * L, ey + y * L);
  };
  linha(`COLETIVA DESORGANIZADA · obra ${o.num} de ${ARTISTAS.length}`, 5, t, "#777", "normal");
  linha("à maneira de", 12, t, "#1a1a1a", "normal");
  linha(a.nome.toUpperCase(), 17, t * 1.75, "#1a1a1a", "bold");
  linha(a.marca, 27, t, "#1a1a1a", "normal");
  linha(a.aula, 32.5, t, "#555", "normal");
  linha(`semente ${semente} · paleta ${pal.nome}`, 41, t, "#777", "normal");
  a.verso.setModified(true);
  return a.verso;
}

// Faz os artistas trabalharem um pouco a cada quadro. A obra que a visita
// está olhando pinta depressa; as outras continuam devagar, lá no fundo.
// Dentro de uma sala só o artista da sala trabalha: a galeria fica parada.
function pintar(dt) {
  let falta = false;
  for (const o of obras) {
    const a = o.artista, frente = sala ? o === sala.o : o === daVez;
    if (a.shader || (sala && !frente)) continue;
    entra(o);
    if (o.gen) {
      // em quantos segundos a pintura fica pronta, conforme a situação
      const dur = pressa ? 0.5 : frente ? 10 : 160;
      o.credito = min(o.credito + dt * a.passos / dur, 400);
      const t0 = performance.now(), prazo = pressa ? 22 : 7;
      while (o.credito >= 1 && performance.now() - t0 < prazo) {
        o.credito--;
        o.sujo = o.sujoMini = true;
        if (o.gen.next().done) { o.gen = null; break; }
      }
      if (o.gen && !a.semFim) falta = true; // o Asendorf recomeça sempre
    } else if (a.anima && frente) {
      a.anima(o, millis() / 1000);
      o.sujo = o.sujoMini = true;
    }
  }
  if (!falta) pressa = false;
}

// Manda para a placa de vídeo só o que mudou. De longe uso uma cópia
// pequena da tela (um mipmap feito à mão): sem ela as linhas finas cintilam.
// Obra fora do campo de visão não recebe textura nova: ela fica "suja" e
// só é mandada quando a câmera virar para ela.
function texturas() {
  const foco = (height / 2) / tan(FOV / 2) * pixelDensity();
  for (const o of obras) {
    if (sala) {                            // na sala só existe a obra da sala, de perto
      if (o === sala.o && o.tela && o.sujo) { o.tela.setModified(true); o.sujo = false; }
      continue;
    }
    o.d = dist(cam.x, cam.y, cam.z, o.x, -OLHO, o.z);
    // a esfera que envolve o cavalete e o reflexo dele no chão
    o.ve = visivel(o.x, 0, o.z, Math.hypot(o.vw / 2, OLHO + o.h / 2 + 30));
    if (!o.tela || !o.ve) continue;
    o.longe = (o.h / o.d) * foco < o.H * 0.45; // altura da obra na janela, em pixels
    if (o.longe) {
      if (o.sujoMini && (frameCount + o.i) % 3 === 0) {
        o.mini.drawingContext.drawImage(o.tela.canvas, 0, 0, o.mini.width, o.mini.height);
        o.mini.setModified(true);
        o.sujoMini = false;
      }
    } else if (o.sujo) {
      o.tela.setModified(true);
      o.sujo = false;
    }
  }
}

// ------------------------------------------------------------ utilidades

// Gerador de números aleatórios próprio (mulberry32). Cada tela tem o seu:
// assim a mesma semente repete a mesma obra, mesmo com os nove artistas
// pintando ao mesmo tempo e em ritmos diferentes.
function criaRng(s) {
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Como o random() do p5, mas usando o gerador da tela da vez.
function sorteia(a, b) {
  const r = rng();
  if (a === undefined) return r;
  if (Array.isArray(a)) return a[floor(r * a.length)];
  if (b === undefined) return r * a;
  return a + r * (b - a);
}

function embaralha(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = floor(sorteia(i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// O campo de fluxo que TODOS compartilham: um ângulo para cada ponto.
function campo(x, y) {
  return noise(ox + x * 1.25 / u, oy + y * 1.25 / u) * TWO_PI * 2 + giro;
}

// O ponto (x, y) está dentro do polígono? (regra do raio)
function dentro(pol, x, y) {
  let d = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const a = pol[i], b = pol[j];
    if ((a.y > y) !== (b.y > y) &&
        x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) d = !d;
  }
  return d;
}

// Sorteia um ponto dentro do território.
function pontoEm(c) {
  for (let k = 0; k < 60; k++) {
    const x = c.cx + sorteia(c.cw), y = c.cy + sorteia(c.ch);
    if (dentro(c.conv, x, y)) return { x, y };
  }
  return { x: c.p.x, y: c.p.y };
}

// Cor da paleta com peso: as primeiras aparecem mais (pow puxa para 0).
function corPeso() {
  return pal.cores[floor(pow(sorteia(), 1.8) * pal.cores.length)];
}

// "#rrggbb" -> [r, g, b]
function corRGB(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

// "#rrggbb" + transparência -> "rgba(...)"
function rgba(hex, a) {
  const c = corRGB(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

// Mistura duas cores: t = 0 dá a primeira, t = 1 dá a segunda.
function mescla(hexA, hexB, t) {
  const a = corRGB(hexA), b = corRGB(hexB);
  const n = a.map((v, i) => round(lerp(v, b[i], t)));
  return "#" + ((1 << 24) | (n[0] << 16) | (n[1] << 8) | n[2]).toString(16).slice(1);
}

function pintaFundo(c, cor) {
  ctx.fillStyle = cor;
  ctx.fillRect(c.cx - 2, c.cy - 2, c.cw + 4, c.ch + 4);
}

function halo(x, y, r, cor, forca, mistura) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(cor, forca)); g.addColorStop(1, rgba(cor, 0));
  ctx.globalCompositeOperation = mistura;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.globalCompositeOperation = "source-over";
}

// ============================================================ TYLER HOBBS
// Fitas que seguem o campo de fluxo e NUNCA se sobrepõem. Cada fita pronta
// registra seus pontos numa grade de ocupação; a próxima para ao encostar.

function* fitas(area, quantas, larguras, preso) {
  const g = u * 0.02, ocup = new Map();
  const chave = (x, y) => floor(x / g) + "," + floor(y / g);
  const livre = (x, y, r) => {
    const gx = floor(x / g), gy = floor(y / g), al = ceil((r + u * 0.03) / g);
    for (let i = -al; i <= al; i++) for (let j = -al; j <= al; j++) {
      const lista = ocup.get((gx + i) + "," + (gy + j));
      if (!lista) continue;
      for (const o of lista)
        if (dist(x, y, o.x, o.y) < r + o.r + u * 0.003) return false;
    }
    return true;
  };
  const andar = u * 0.006;
  for (let t = 0; t < quantas; t++) {
    yield;
    let x = area.cx + sorteia(area.cw), y = area.cy + sorteia(area.ch);
    if (preso && !dentro(area.conv, x, y)) continue;
    const larg = u * sorteia(larguras), r = larg / 2;
    const pts = [], maximo = floor(sorteia(25, 130));
    for (let k = 0; k < maximo; k++) {
      if (x < area.cx - larg || x > area.cx + area.cw + larg ||
          y < area.cy - larg || y > area.cy + area.ch + larg) break;
      if (!livre(x, y, r)) break;
      pts.push({ x, y });
      const a = campo(x, y);
      x += cos(a) * andar; y += sin(a) * andar;
    }
    if (pts.length < 8) continue;
    for (const q of pts) {
      const k = chave(q.x, q.y);
      if (!ocup.has(k)) ocup.set(k, []);
      ocup.get(k).push({ x: q.x, y: q.y, r });
    }
    // contorno escuro por baixo e, por cima, a fita em trechos coloridos
    const traco = (i0, i1, cor, w) => {
      ctx.strokeStyle = cor; ctx.lineWidth = w;
      ctx.lineCap = "butt"; ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = i0; i <= i1; i++)
        i === i0 ? ctx.moveTo(pts[i].x, pts[i].y) : ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    };
    traco(0, pts.length - 1, pal.tinta, larg + u * 0.0028);
    let i = 0;
    while (i < pts.length - 1) {
      const f = min(pts.length - 1, i + floor(sorteia(3, 26)));
      traco(i, f, corPeso(), larg);
      i = f;
    }
  }
}

function* hobbs(c) {
  pintaFundo(c, pal.papel);
  yield* fitas(c, 1500, [0.006, 0.006, 0.011, 0.011, 0.02, 0.034], true);
}

function* hobbsInvade(c) {
  // fitas finas atravessam a folha inteira e costuram os territórios
  const tudo = { cx: 0, cy: 0, cw: LX, ch: LZ };
  yield* fitas(tudo, 14 * nivel, [0.004, 0.006, 0.009], false);
}

// ======================================================== DMITRI CHERNIAK
// Um barbante fechado esticado em volta de pinos. Entre dois pinos o
// barbante é uma reta TANGENTE aos dois círculos; em cada pino, um arco.

// Ângulos de saída e de chegada do fio em cada pino. lado[i] = 1 ou -1
// diz por que lado do pino i o fio passa. (A sala do Cherniak usa esta
// mesma função para mostrar as tangentes.)
function tangentes(pinos, r, lado) {
  const k = pinos.length, sai = [], entra = [];
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k, a = pinos[i], b = pinos[j];
    const ang = atan2(b.y - a.y, b.x - a.x), d = dist(a.x, a.y, b.x, b.y);
    if (lado[i] === lado[j]) {            // tangente externa: mesmo lado
      sai[i] = ang + lado[i] * HALF_PI;
      entra[j] = sai[i];
    } else {                              // tangente interna: cruza
      sai[i] = ang + lado[i] * acos(min(1, (2 * r) / d));
      entra[j] = sai[i] + PI;
    }
  }
  return { sai, entra };
}

function* barbante(pinos, r, preencher) {
  const k = pinos.length;
  const lado = pinos.map(() => (sorteia() < 0.5 ? 1 : -1)); // por onde passa
  const { sai, entra } = tangentes(pinos, r, lado);
  const pt = (p, a) => ({ x: p.x + r * cos(a), y: p.y + r * sin(a) });
  ctx.strokeStyle = pal.tinta; ctx.lineWidth = u * 0.0042;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const cor = corPeso();
  // primeiro o barbante vai sendo esticado, trecho a trecho...
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k, p = pt(pinos[i], sai[i]), q = pt(pinos[j], entra[j]);
    for (let s = 0; s < 6; s++) {
      ctx.strokeStyle = pal.tinta; ctx.lineWidth = u * 0.0042;
      ctx.beginPath();
      ctx.moveTo(lerp(p.x, q.x, s / 6), lerp(p.y, q.y, s / 6));
      ctx.lineTo(lerp(p.x, q.x, (s + 1) / 6), lerp(p.y, q.y, (s + 1) / 6));
      ctx.stroke();
      yield;
    }
    ctx.beginPath();
    ctx.arc(pinos[j].x, pinos[j].y, r, entra[j], sai[j], lado[j] > 0);
    ctx.stroke();
    yield;
  }
  // ...depois a forma fechada ganha cor e o contorno é passado a limpo
  const p0 = pt(pinos[0], sai[0]);
  ctx.beginPath(); ctx.moveTo(p0.x, p0.y);
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k, q = pt(pinos[j], entra[j]);
    ctx.lineTo(q.x, q.y);
    ctx.arc(pinos[j].x, pinos[j].y, r, entra[j], sai[j], lado[j] > 0);
  }
  ctx.closePath();
  if (preencher) { ctx.fillStyle = cor; ctx.fill("evenodd"); }
  ctx.strokeStyle = pal.tinta; ctx.lineWidth = u * 0.0042;
  ctx.stroke();
  yield;
}

function desenhaPino(p, r, cor) {
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.62, 0, TWO_PI);
  ctx.fillStyle = cor; ctx.fill();
  ctx.strokeStyle = pal.tinta; ctx.lineWidth = u * 0.0022; ctx.stroke();
}

function* cherniak(c) {
  pintaFundo(c, "#f6f2e9");
  yield;
  // grade de pinos inclinada pelo campo de fluxo no centro da tela
  const n = floor(sorteia(5, 8)), s = min(c.cw, c.ch) / (n + 0.6), r = s * 0.2;
  const a = campo(c.p.x, c.p.y) * 0.15, grade = [];
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const x = c.p.x + (i * cos(a) - j * sin(a)) * s;
    const y = c.p.y + (i * sin(a) + j * cos(a)) * s;
    if (x > r * 2 && x < c.cw - r * 2 && y > r * 2 && y < c.ch - r * 2) grade.push({ x, y });
  }
  for (const p of grade) { desenhaPino(p, r, "#f6f2e9"); yield; }
  const usados = embaralha(grade.slice()).slice(0, min(grade.length, floor(sorteia(6, 13))));
  if (usados.length >= 3) {
    yield* barbante(usados, r, true);
    for (const p of usados) desenhaPino(p, r, "#fffdf6");
    desenhaPino(sorteia(usados), r, pal.cores[1]); // o pino colorido
  }
}

function* cherniakInvade(c) {
  // um barbante menor escapa: três ou quatro pinos espetados na vizinhança
  for (let v = 0; v < nivel; v++) {
    const a0 = sorteia(TWO_PI), d = max(c.cw, c.ch) * sorteia(0.35, 0.6);
    const cx = c.p.x + cos(a0) * d, cy = c.p.y + sin(a0) * d;
    const r = u * 0.018, pinos = [];
    const k = floor(sorteia(3, 5));
    for (let i = 0; i < k; i++) {
      const a = a0 + (i / k) * TWO_PI + sorteia(-0.3, 0.3);
      const raio = u * sorteia(0.07, 0.12);
      pinos.push({ x: cx + cos(a) * raio, y: cy + sin(a) * raio });
    }
    yield* barbante(pinos, r, false);
    for (const p of pinos) desenhaPino(p, r, "#fffdf6");
  }
}

// ===================================================== MANOLO GAMBOA NAON
// Excesso organizado: círculos concêntricos, raiados e pontilhados, muitos
// e saturados, dos maiores para os menores (o tamanho vem de pow(random)).

function circulo(x, y, r) {
  const tipo = sorteia();
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = r * 0.25;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TWO_PI);
  ctx.fillStyle = corPeso(); ctx.fill();
  ctx.restore();
  if (tipo < 0.5) {              // anéis concêntricos
    const aneis = floor(sorteia(3, 8));
    for (let i = 1; i < aneis; i++) {
      ctx.beginPath(); ctx.arc(x, y, r * (1 - i / aneis), 0, TWO_PI);
      ctx.fillStyle = corPeso(); ctx.fill();
    }
  } else if (tipo < 0.75) {      // raios, como uma roda
    const n = floor(sorteia(10, 40));
    ctx.strokeStyle = corPeso(); ctx.lineWidth = max(1, r * 0.035);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TWO_PI;
      ctx.beginPath();
      ctx.moveTo(x + cos(a) * r * 0.3, y + sin(a) * r * 0.3);
      ctx.lineTo(x + cos(a) * r * 0.92, y + sin(a) * r * 0.92);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, r * 0.24, 0, TWO_PI);
    ctx.fillStyle = corPeso(); ctx.fill();
  } else {                       // colar de pontos
    const n = floor(sorteia(8, 22));
    ctx.fillStyle = corPeso();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TWO_PI;
      ctx.beginPath();
      ctx.arc(x + cos(a) * r * 0.72, y + sin(a) * r * 0.72, r * 0.09, 0, TWO_PI);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, TWO_PI);
    ctx.fillStyle = corPeso(); ctx.fill();
  }
}

function* gamboa(c) {
  pintaFundo(c, pal.cores[pal.cores.length - 1]);
  yield;
  const n = 170, esc = min(c.cw, c.ch);
  for (let i = 0; i < n; i++) {
    const p = pontoEm(c), t = i / n;
    const r = esc * lerp(0.2, 0.012, pow(t, 0.45)) * sorteia(0.6, 1.1);
    circulo(p.x, p.y, r);
    yield;
  }
}

function* gamboaInvade(c) {
  // confete: círculos pequenos espirram para fora, seguindo o campo
  for (let i = 0; i < 14 * nivel; i++) {
    const a = campo(c.p.x, c.p.y) + sorteia(-1.2, 1.2);
    const d = max(c.cw, c.ch) * sorteia(0.4, 0.85);
    circulo(c.p.x + cos(a) * d, c.p.y + sin(a) * d, u * sorteia(0.008, 0.03));
    yield;
  }
}

// ========================================================= ZACH LIEBERMAN
// Luz sobre o escuro: faixas em onda (seno) com degradê, somadas em modo
// "screen" (mistura aditiva: luz + luz = mais luz), e alguns halos.
// No salão a onda ANDA: a tela é redesenhada inteira a cada quadro.

function liebermanPrepara(o) {
  // tudo o que é sorteio fica guardado; o tempo só mexe na fase da onda
  o.matiz = sorteia(360);
  o.freq = TWO_PI / (o.W * sorteia(0.5, 1.1));
  o.fase = sorteia(TWO_PI);
  o.halos = [];
  for (let i = 0; i < 5; i++) {
    const p = pontoEm(o.area);
    o.halos.push({ x: p.x, y: p.y, r: min(o.W, o.H) * sorteia(0.15, 0.35), cor: sorteia(pal.cores) });
  }
}

function lieberman(o, t) {
  const c = o.area, m = 64, amp = c.ch * 0.07;
  pintaFundo(c, "#0a0a12");
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = (c.ch / m) * 1.7;
  for (let j = 0; j < m; j++) {
    const y0 = (c.ch * (j + 0.5)) / m;
    const grad = ctx.createLinearGradient(0, 0, c.cw, 0);
    for (let k = 0; k <= 6; k++) {
      const mat = o.matiz + 50 * sin(k * 0.9 + j * 0.13 + t * 0.2);
      const luz = 38 + 30 * sin(k * 1.7 + j * 0.31 - t * 0.5);
      grad.addColorStop(k / 6, `hsl(${mat},92%,${luz}%)`);
    }
    ctx.strokeStyle = grad;
    ctx.beginPath();
    for (let x = -8; x <= c.cw + 8; x += 8) {
      const onda = sin(x * o.freq + j * 0.16 + o.fase + t * 0.9) *
                   amp * (0.3 + noise(x * 0.004, j * 0.08, 3 + t * 0.12));
      x === -8 ? ctx.moveTo(x, y0 + onda) : ctx.lineTo(x, y0 + onda);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  for (const h of o.halos)
    halo(h.x, h.y, h.r * (1 + 0.12 * sin(t * 0.7 + h.x)), h.cor, 0.55, "lighter");
}

function* liebermanInvade(c) {
  // a luz vaza pela fresta: halos coloridos em cima da fronteira
  for (let i = 0; i < 3 * nivel; i++) {
    const q = sorteia(c.borda);
    halo(q.x, q.y, u * sorteia(0.08, 0.16), sorteia(pal.cores), 0.4, "source-over");
    yield;
  }
}

// ========================================================== JARED TARBELL
// "Substrate": rachaduras andam em linha reta e anotam, numa grade, o
// ângulo por onde passaram. Quem bate numa rachadura antiga para e renasce
// perpendicular a outra. Ao lado de cada uma, um pintor de areia.

function* tarbell(c) {
  pintaFundo(c, "#f7f1e3");
  yield;
  const e = u / 800; // engrossa os traços na proporção da tela
  const gw = ceil(c.cw) + 2, gh = ceil(c.ch) + 2, VAZIO = 9999;
  const grade = new Float32Array(gw * gh).fill(VAZIO);
  const le = (x, y) => {
    const i = floor(x - c.cx), j = floor(y - c.cy);
    return i < 0 || j < 0 || i >= gw || j >= gh ? null : j * gw + i;
  };
  const rach = [], maximo = floor(constrain((c.cw * c.ch) / (u * u) * 260, 25, 120));
  const nasce = (r) => {
    // procura um ponto já rachado e sai dele em ângulo reto
    for (let k = 0; k < 300; k++) {
      const p = pontoEm(c), id = le(p.x, p.y);
      if (id !== null && grade[id] !== VAZIO) {
        r.a = grade[id] + (sorteia() < 0.5 ? -1 : 1) * (HALF_PI + sorteia(-0.035, 0.035));
        r.x = p.x + 0.9 * cos(r.a); r.y = p.y + 0.9 * sin(r.a);
        return;
      }
    }
    r.morta = true;
  };
  for (let i = 0; i < 3; i++) {   // as três primeiras seguem o campo de fluxo
    const p = pontoEm(c);
    rach.push({ x: p.x, y: p.y, a: campo(p.x, p.y), cor: corPeso(), g: sorteia(0.05, 0.3) });
  }
  for (let s = 0; s < 60000; s++) {
    if (s % 40 === 0) yield;
    const r = rach[s % rach.length];
    if (r.morta) continue;
    r.x += 0.8 * cos(r.a); r.y += 0.8 * sin(r.a);
    const id = le(r.x, r.y);
    const ocupado = id !== null && grade[id] !== VAZIO && abs(grade[id] - r.a) > 0.09;
    if (id === null || ocupado || !dentro(c.conv, r.x, r.y)) {
      nasce(r);
      if (rach.length < maximo) {
        const novo = { cor: corPeso(), g: sorteia(0.05, 0.3) };
        nasce(novo); rach.push(novo);
      }
      continue;
    }
    grade[id] = r.a;
    // pintor de areia: um raio perpendicular até a próxima rachadura
    const pa = r.a + HALF_PI;
    let L = 0;
    for (; L < u * 0.16; L += 2) {
      const k = le(r.x + cos(pa) * (L + 2), r.y + sin(pa) * (L + 2));
      if (k === null || (grade[k] !== VAZIO && L > 2)) break;
    }
    r.g = constrain(r.g + sorteia(-0.04, 0.04), 0.05, 0.9);
    ctx.strokeStyle = rgba(r.cor, 0.09); ctx.lineWidth = 1.1 * e;
    ctx.beginPath(); ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x + cos(pa) * L * r.g, r.y + sin(pa) * L * r.g);
    ctx.stroke();
    ctx.fillStyle = rgba(pal.tinta, 0.85);
    ctx.fillRect(r.x - 0.6 * e, r.y - 0.6 * e, 1.2 * e, 1.2 * e);
  }
}

function* tarbellInvade(c) {
  // a rachadura não respeita a moldura: fendas retas cortam a folha
  const e = u / 800;
  for (let i = 0; i < 3 * nivel; i++) {
    const p = pontoEm(c), a = campo(p.x, p.y) + (i % 2) * HALF_PI;
    const L = u * sorteia(0.5, 1.1), cor = corPeso();
    for (let t = 0; t < L; t += e) {
      const x = p.x + cos(a) * t, y = p.y + sin(a) * t;
      ctx.fillStyle = rgba(pal.tinta, 0.8);
      ctx.fillRect(x - 0.6 * e, y - 0.6 * e, 1.2 * e, 1.2 * e);
      const pa = a + HALF_PI, g = u * 0.03 * noise(t * 0.01, i * 7);
      ctx.strokeStyle = rgba(cor, 0.07); ctx.lineWidth = 1.1 * e;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + cos(pa) * g, y + sin(pa) * g); ctx.stroke();
    }
    yield;
  }
}

// ============================================================= CASEY REAS
// "Process": ninguém desenha a forma. Círculos invisíveis andam; sempre que
// dois se tocam, uma linha liga os centros. O desenho é o rastro do encontro.

function* reas(c) {
  pintaFundo(c, "#ece8df");
  yield;
  const e = u / 800;
  const n = floor(constrain((c.cw * c.ch) / (u * u) * 260, 22, 60));
  const ag = [];
  for (let i = 0; i < n; i++) {
    const p = pontoEm(c);
    ag.push({ x: p.x, y: p.y, r: u * sorteia(0.02, 0.06), a: sorteia(TWO_PI) });
  }
  for (let it = 0; it < 420; it++) {
    for (const g of ag) {
      g.a += sorteia(-0.08, 0.08);
      g.x += cos(g.a) * 1.3 * e; g.y += sin(g.a) * 1.3 * e;
      if (!dentro(c.conv, g.x, g.y))   // saiu: volta-se para o centro
        g.a = atan2(c.p.y - g.y, c.p.x - g.x) + sorteia(-0.6, 0.6);
    }
    ctx.lineWidth = 0.7 * e;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = ag[i], b = ag[j], d = dist(a.x, a.y, b.x, b.y);
      if (d < a.r + b.r) {
        // quanto mais sobrepostos, mais escura a linha
        const t = 1 - d / (a.r + b.r);
        ctx.strokeStyle = t > 0.82 ? "rgba(255,255,255,0.12)"
                                   : rgba(pal.tinta, 0.03 + 0.07 * t);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    yield;
  }
}

function* reasInvade(c) {
  // os círculos que eram invisíveis aparecem do lado de fora
  for (let i = 0; i < 5 * nivel; i++) {
    const q = sorteia(c.borda);
    ctx.strokeStyle = rgba(pal.papel, 0.6); ctx.lineWidth = u * 0.0016;
    ctx.beginPath();
    ctx.arc(q.x + sorteia(-1, 1) * u * 0.03, q.y + sorteia(-1, 1) * u * 0.03,
            u * sorteia(0.015, 0.06), 0, TWO_PI);
    ctx.stroke();
    yield;
  }
}

// ============================================================ RYOJI IKEDA
// O dado sem enfeite: fileiras de barras pretas e brancas de larguras
// sorteadas, fileiras de números miúdos e uma única linha vermelha.
// No salão as fileiras CORREM para os lados e os números piscam.

// Sorteia larguras de barras até cobrir o comprimento pedido.
function barras(comprimento, fino) {
  const lista = [];
  let x = 0;
  while (x < comprimento) {
    const w = max(1, u * 0.03 * pow(sorteia(), fino));
    lista.push(w); x += w;
  }
  if (lista.length % 2) { lista.push(u * 0.004); x += u * 0.004; } // par: preto e branco alternam
  return { lista, total: x };
}

function ikedaPrepara(o) {
  o.filas = [];
  o.letra = max(6, o.u * 0.0095);
  let y = 0;
  while (y < o.H) {
    if (sorteia() < 0.22) {       // fileira de números
      o.filas.push({ y, numeros: true, s: sorteia(100) });
      y += o.letra * 1.5;
    } else {                      // fileira de barras
      const h = u * sorteia([0.006, 0.012, 0.012, 0.03, 0.06]);
      const vel = u * sorteia(0.01, 0.05) * (sorteia() < 0.5 ? -1 : 1) * (sorteia() < 0.2 ? 4 : 1);
      o.filas.push({ y, h: h * 0.86, vel, ...barras(o.W * 1.5, sorteia([2, 3, 5])) });
      y += h;
    }
  }
  o.vermelha = sorteia(TWO_PI);
}

function ikeda(o, t) {
  pintaFundo(o.area, "#060606");
  ctx.textBaseline = "top";
  ctx.font = `${o.letra}px ${MONO}`;
  for (const f of o.filas) {
    if (f.numeros) {
      // cada grupo de quatro dígitos troca de valor algumas vezes por segundo
      let s = "";
      for (let i = 0; i < 70; i++) {
        const v = sin(f.s + i * 12.9898 + floor(t * 5 + i * 0.37) * 78.233) * 43758.5453;
        s += String(floor((v - floor(v)) * 10000)).padStart(4, "0") + " ";
      }
      ctx.fillStyle = "#cfcfca";
      ctx.fillText(s, 0, f.y + 1);
      continue;
    }
    // a fileira é um padrão que se repete; o tempo só desloca o começo
    let x = -((((t * f.vel) % f.total) + f.total) % f.total);
    ctx.fillStyle = "#f4f4f0";
    for (let i = 0; x < o.W; i = (i + 1) % f.lista.length) {
      const w = f.lista[i];
      if (i % 2 === 0 && x + w > 0) ctx.fillRect(x, f.y, w, f.h);
      x += w;
    }
  }
  ctx.fillStyle = "#e0261c";
  ctx.fillRect(0, o.H * (0.5 + 0.32 * sin(o.vermelha + t * 0.35)), o.W, max(1.5, u * 0.002));
}

function* ikedaInvade(c) {
  // uma tira de código de barras atravessa a folha de lado a lado
  for (let i = 0; i < nivel; i++) {
    const h = u * sorteia(0.008, 0.016);
    const y = constrain(c.p.y + sorteia(-0.4, 0.4) * c.ch, h, LZ - 2 * h);
    ctx.fillStyle = "#060606"; ctx.fillRect(0, y, LX, h);
    ctx.fillStyle = "#f4f4f0";
    let x = 0;
    barras(LX, 4).lista.forEach((w, k) => { if (k % 2 === 0) ctx.fillRect(x, y, w, h); x += w; });
    yield;
  }
}

// =========================================================== REFIK ANADOL
// O "pigmento de dados": uma massa de tinta que nunca para de se mexer.
// Aqui não há tela: cada pixel é calculado na placa de vídeo por um
// FRAGMENT SHADER. O truque é o domain warping: em vez de olhar o ruído
// no ponto p, eu olho em p + ruído(p + ruído(p)). O ruído entorta o
// próprio ruído, e aparecem as dobras de tinta.

const VERTICES = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aTexCoord;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
varying vec2 vPos;
void main() {
  vPos = aTexCoord;
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}`;

const FRAGMENTOS = `
precision highp float;
varying vec2 vPos;
uniform float uTempo;      // segundos
uniform float uSemente;    // desloca o ruído: cada exposição tem a sua tinta
uniform float uProporcao;  // largura / altura da obra
uniform float uAlfa;       // 1 na obra; menos no reflexo do chão
uniform float uEtapa;      // 3 na obra; 0, 1 e 2 na sala, para mostrar o processo
uniform vec3 uFundo, uCor0, uCor1, uCor2;

float sorte(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// ruído de valor: sorteio nos cantos da grade, interpolado no meio
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 s = f * f * (3.0 - 2.0 * f);
  return mix(mix(sorte(i), sorte(i + vec2(1.0, 0.0)), s.x),
             mix(sorte(i + vec2(0.0, 1.0)), sorte(i + vec2(1.0, 1.0)), s.x), s.y);
}

// fbm: cinco camadas de ruído, cada uma com o dobro do detalhe e metade da força
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * ruido(p);
    p = p * 2.03 + vec2(17.3, 9.1);
    a *= 0.5;
  }
  return v;
}

// domain warping: q entorta p, r entorta de novo, e o resultado é a altura
float relevo(vec2 p, out vec2 q, out vec2 r) {
  q = vec2(fbm(p + uTempo * 0.05), fbm(p + vec2(5.2, 1.3) - uTempo * 0.04));
  r = vec2(fbm(p + 4.0 * q + vec2(1.7, 9.2) + uTempo * 0.07),
           fbm(p + 4.0 * q + vec2(8.3, 2.8) - uTempo * 0.05));
  return fbm(p + 4.0 * r);
}

void main() {
  vec2 p = vec2(vPos.x * uProporcao, vPos.y) * 1.35 + uSemente;
  // na sala do Anadol: as etapas do processo, em tons de cinza
  if (uEtapa < 0.5) {                           // 1) só o fbm
    gl_FragColor = vec4(vec3(fbm(p)) * uAlfa, uAlfa);
    return;
  }
  if (uEtapa < 1.5) {                           // 2) o fbm entortado uma vez
    vec2 q1 = vec2(fbm(p + uTempo * 0.05), fbm(p + vec2(5.2, 1.3) - uTempo * 0.04));
    gl_FragColor = vec4(vec3(fbm(p + 4.0 * q1)) * uAlfa, uAlfa);
    return;
  }
  vec2 q, r;
  float h = relevo(p, q, r);                    // 3) entortado duas vezes
  // a cor vem de quanto cada etapa entortou o ponto
  vec3 cor = mix(uFundo * 0.6, uCor0, smoothstep(0.3, 0.7, h));
  cor = mix(cor, uCor1, 0.85 * smoothstep(0.38, 0.62, q.x));
  cor = mix(cor, uCor2, 0.9 * smoothstep(0.42, 0.7, r.y));
  // luz falsa: comparo a altura com a de dois vizinhos para achar a
  // inclinação (reaproveito o r, para não refazer a conta toda)
  float d = 0.02;
  float hx = fbm(p + vec2(d, 0.0) + 4.0 * r);
  float hy = fbm(p + vec2(0.0, d) + 4.0 * r);
  vec3 normal = normalize(vec3(h - hx, h - hy, d * 2.4));
  float luz = clamp(dot(normal, normalize(vec3(0.5, 0.6, 0.65))), 0.0, 1.0);
  cor = cor * (0.5 + 0.8 * luz) + pow(luz, 20.0) * 0.22;
  gl_FragColor = vec4(cor * uAlfa, uAlfa);
}`;

// Um plano w x h pintado pelo shader. etapa 3 = a obra; 0, 1 e 2 = as
// etapas que a sala do Anadol mostra lado a lado.
function planoPigmento(w, h, alfa, etapa) {
  shader(pigmento);
  pigmento.setUniform("uTempo", millis() / 1000);
  pigmento.setUniform("uSemente", (semente % 97) * 1.37);
  pigmento.setUniform("uProporcao", w / h);
  pigmento.setUniform("uAlfa", alfa);
  pigmento.setUniform("uEtapa", etapa);
  pigmento.setUniform("uFundo", corRGB(pal.tinta).map(v => v / 255));
  for (let i = 0; i < 3; i++)
    pigmento.setUniform("uCor" + i, corRGB(pal.cores[i]).map(v => v / 255));
  plane(w, h);
  resetShader();
}

function* anadolInvade(c) {
  // o pigmento escorre: manchas de tinta seguindo o campo
  let x = c.p.x, y = c.p.y;
  for (let i = 0; i < 9 * nivel; i++) {
    const a = campo(x, y);
    x += cos(a) * u * 0.035; y += sin(a) * u * 0.035;
    halo(x, y, u * sorteia(0.03, 0.07), sorteia(pal.cores), 0.5, "source-over");
    yield;
  }
}

// =========================================================== KIM ASENDORF
// Pixel sorting: em cada coluna da imagem, os trechos CLAROS têm os seus
// pixels ordenados do mais escuro para o mais claro. A foto derrete.
// A foto vem do picsum.photos; se a rede falhar, o modelo é uma paisagem
// desenhada aqui mesmo.

function modeloVivo(c) {
  if (foto) {
    // recorta a foto no centro para preencher a tela inteira
    const k = max(c.cw / foto.naturalWidth, c.ch / foto.naturalHeight);
    const w = foto.naturalWidth * k, h = foto.naturalHeight * k;
    ctx.drawImage(foto, (c.cw - w) / 2, (c.ch - h) / 2, w, h);
    return;
  }
  const g = ctx.createLinearGradient(0, 0, 0, c.ch);
  g.addColorStop(0, pal.cores[0]); g.addColorStop(0.55, pal.cores[1]);
  g.addColorStop(1, pal.papel);
  ctx.fillStyle = g; ctx.fillRect(0, 0, c.cw, c.ch);
  ctx.fillStyle = pal.papel;                               // o sol
  ctx.beginPath(); ctx.arc(c.cw * 0.66, c.ch * 0.34, c.cw * 0.16, 0, TWO_PI); ctx.fill();
  for (let m = 0; m < 3; m++) {                            // três serras de noise
    ctx.fillStyle = mescla(pal.cores[2 + m], pal.tinta, 0.3 + 0.15 * m);
    ctx.beginPath(); ctx.moveTo(0, c.ch);
    for (let x = 0; x <= c.cw; x += 6)
      ctx.lineTo(x, c.ch * (0.52 + 0.14 * m) - c.ch * 0.22 * noise(x * 0.004, m * 9.7 + oy));
    ctx.lineTo(c.cw, c.ch); ctx.fill();
  }
}

function* asendorf(c) {
  for (let volta = 0; ; volta++) {
    modeloVivo(c);
    yield;
    for (let n = 0; n < 60; n++) yield; // um tempo para ver o modelo inteiro
    // Para LER pixels muitas vezes o navegador pede um canvas preparado
    // para isso (willReadFrequently). Copio a tela para ele e leio de lá.
    if (!leitor) {
      leitor = document.createElement("canvas");
      leitor.width = c.cw; leitor.height = c.ch;
    }
    const lc = leitor.getContext("2d", { willReadFrequently: true });
    lc.drawImage(ctx.canvas, 0, 0);
    const img = lc.getImageData(0, 0, c.cw, c.ch);
    const d = img.data, W = c.cw, H = c.ch;
    const brilho = (i) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    for (let x = 0; x < W; x++) {
      // o limiar de "claro" muda de coluna para coluna: por isso o
      // derretido fica irregular
      const limiar = 25 + 105 * noise(x * 0.012, volta * 3.1, 9.9);
      let y = 0;
      while (y < H) {
        while (y < H && brilho((y * W + x) * 4) < limiar) y++;   // pula os escuros
        const y0 = y;
        while (y < H && brilho((y * W + x) * 4) >= limiar) y++;  // trecho claro
        if (y - y0 < 2) continue;
        const trecho = [];
        for (let k = y0; k < y; k++) {
          const i = (k * W + x) * 4;
          trecho.push([brilho(i), d[i], d[i + 1], d[i + 2]]);
        }
        trecho.sort((a, b) => a[0] - b[0]);
        for (let k = y0; k < y; k++) {
          const i = (k * W + x) * 4, p = trecho[k - y0];
          d[i] = p[1]; d[i + 1] = p[2]; d[i + 2] = p[3];
        }
      }
      if (x % 2 === 1) {
        ctx.putImageData(img, 0, 0, x - 1, 0, 2, H);   // devolve só as duas colunas
        ctx.fillStyle = "rgba(255,255,255,0.85)";      // a linha do scanner
        ctx.fillRect(x + 1, 0, 2, H);
        yield;
      }
    }
    ctx.putImageData(img, 0, 0);
    for (let n = 0; n < 175; n++) yield; // pausa com a obra pronta; depois recomeça
  }
}

function* asendorfInvade(c) {
  // pixels ordenados escorrem pelo chão em tiras finas
  for (let i = 0; i < 28 * nivel; i++) {
    const x = c.p.x + sorteia(-1, 1) * u * 0.07, y = c.p.y + sorteia(-0.02, 0.06) * u;
    const L = u * sorteia(0.05, 0.3), g = ctx.createLinearGradient(0, y, 0, y + L);
    g.addColorStop(0, rgba(sorteia(pal.cores), 0.9)); g.addColorStop(1, rgba(pal.papel, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, u * 0.003, L);
    yield;
  }
}

// Pede a foto sem travar o programa: a visita começa e a foto entra quando
// chegar. Se não chegar (sem rede), o Asendorf fica com a paisagem desenhada.
// Uso um elemento de imagem do próprio navegador; o crossOrigin pede a foto
// com CORS, e é isso que depois me deixa ler os pixels dela.
function pedeFoto(s) {
  const f = FOTOS[s % FOTOS.length], meu = ++pedido;
  if (fotoInfo === f) { anotaFoto(); return; } // já tenho esta foto
  foto = null; fotoInfo = null;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    if (meu !== pedido) return; // chegou atrasada: a exposição já é outra
    foto = img; fotoInfo = f;
    anotaFoto();
    const o = obras.find(q => q.artista.pinta === asendorf);
    entra(o);
    o.gen = asendorf(o.area); // recomeça, agora com o modelo de verdade
    o.gen.next();
    o.sujo = o.sujoMini = true;
  };
  img.src = `https://picsum.photos/id/${f.id}/644/874`;
}

function anotaFoto() {
  const o = obras.find(q => q.artista.pinta === asendorf);
  o.extra = ` · foto de ${fotoInfo.autor} (picsum.photos/id/${fotoInfo.id})`;
}

// ============================================================ TIPOGRAFIA
// O título é um confete suspenso no ar. Os pontos saem do contorno das
// letras (textToPoints) e cada um é empurrado para mais perto ou mais
// longe ao longo da linha que o liga ao olho de quem está na ENTRADA.
// Dali todos se alinham e o título aparece (anamorfose). De qualquer
// outro lugar do salão é só uma nuvem desorganizada.

function pontosDoTitulo() {
  const linhas = ["COLETIVA", "DESORGANIZADA"], pts = [];
  if (fonte) {
    textSize(100);
    linhas.forEach((s, k) => {
      for (const p of fonte.textToPoints(s, 0, k * 122, { sampleFactor: 0.16 }))
        pts.push({ x: p.x, y: p.y });
    });
  } else {
    // sem a fonte: escrevo num canvas escondido e leio onde ficou tinta
    const c = document.createElement("canvas");
    c.width = 900; c.height = 260;
    const k = c.getContext("2d");
    k.font = `bold 100px ${MONO}`;
    linhas.forEach((s, i) => k.fillText(s, 0, 100 + i * 122));
    const d = k.getImageData(0, 0, c.width, c.height).data;
    for (let y = 0; y < c.height; y += 5) for (let x = 0; x < c.width; x += 5)
      if (d[(y * c.width + x) * 4 + 3] > 128) pts.push({ x, y: y - 100 });
  }
  // centraliza o bloco de texto em (0, 0)
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys);
  for (const p of pts) { p.x -= (x0 + x1) / 2; p.y -= (y0 + y1) / 2; }
  return { pts, larg: x1 - x0 };
}

function fazNuvem() {
  for (const n of nuvem) freeGeometry(n.geo);
  nuvem = [];
  const { pts, larg } = pontosDoTitulo();
  const sorteioDaNuvem = criaRng(espalha(semente) + 77);
  const D = 950;                                     // distância de referência
  const meia = D * tan(FOV / 2);                     // meia altura da vista em D
  const esc = (1.5 * meia * min(width / height, 2)) / larg; // 75% da largura
  // o olho, e os três eixos de quem olha da entrada: frente, direita, cima
  const E = ENTRADA, cp = cos(E.pitch), sp = sin(E.pitch);
  const frente = [0, -sp, -cp], cima = [0, -cp, sp];
  const sobe = meia * 0.5;                           // o título fica no alto
  const cores = [pal.papel, pal.papel, pal.papel, ...pal.cores];
  const porCor = cores.map(() => []);
  for (const p of pts) {
    // ponto no plano de referência (à distância D do olho)...
    const rx = p.x * esc, ru = -p.y * esc + sobe;
    const alvo = [rx, ru * cima[1] + D * frente[1], ru * cima[2] + D * frente[2]];
    // ...e empurrado ao longo do raio que sai do olho
    const s = 0.6 + 1.15 * sorteioDaNuvem();
    const lado = 1.7 * esc * s; // mais longe = maior, para parecer igual da entrada
    porCor[floor(sorteioDaNuvem() * cores.length)]
      .push({ x: E.x + alvo[0] * s, y: E.y + alvo[1] * s, z: E.z + alvo[2] * s, lado });
  }
  // um p5.Geometry por cor: fica guardado na placa de vídeo e é desenhado
  // de uma vez só com model()
  porCor.forEach((lista, i) => {
    if (!lista.length) return;
    const geo = buildGeometry(() => {
      beginShape(TRIANGLES);
      for (const q of lista) {
        const a = [q.x - q.lado, q.y - q.lado * cima[1], q.z - q.lado * cima[2]];
        const b = [q.x + q.lado, q.y - q.lado * cima[1], q.z - q.lado * cima[2]];
        const c = [q.x + q.lado, q.y + q.lado * cima[1], q.z + q.lado * cima[2]];
        const d = [q.x - q.lado, q.y + q.lado * cima[1], q.z + q.lado * cima[2]];
        for (const v of [a, b, c, a, c, d]) vertex(v[0], v[1], v[2]);
      }
      endShape();
    });
    nuvem.push({ geo, cor: corRGB(cores[i]) });
  });
}

// --------------------------------------------------------------- visita

// O que depende do tamanho da janela: a que distância a câmera para de
// cada obra (para ela caber inteira) e o tamanho do título suspenso.
function ajustaJanela() {
  const meia = tan(FOV / 2), prop = width / height;
  for (const o of obras)
    o.dist = max(o.h / (0.6 * 2 * meia), o.w / (0.76 * 2 * meia * prop));
  fazNuvem();
}

// Pose da câmera parada em frente à obra. Com chega = 1 ela está 14% mais
// perto: é o passo à frente de quem quer ver um detalhe.
function poseObra(o, chega) {
  const d = o.dist * (1 - 0.14 * chega);
  return { x: o.x + sin(o.ang) * d, y: -OLHO, z: o.z + cos(o.ang) * d, yaw: -o.ang, pitch: 0 };
}

// Pose da vista aérea: do alto, olhando para a planta do salão.
function poseAerea() {
  const d = max(3050, 3500 / (2 * tan(FOV / 2) * (width / height)));
  return { x: 0, y: -d * sin(1.2), z: d * cos(1.2) + 110, yaw: 0, pitch: -1.2 };
}

// Começa uma viagem da pose atual até o destino.
function viaja(destino, modoFinal) {
  de = { ...base }; para = destino; depois = modoFinal;
  const d = dist(de.x, de.y, de.z, para.x, para.y, para.z);
  durViagem = constrain(d / 300, 2.4, 6.5);
  // entre duas obras a câmera sobe acima dos cavaletes, como um drone
  const noChao = de.y > -500 && para.y > -500;
  voo = noChao && d > 40 ? constrain(d * 0.3, 200, 280) : 0;
  modo = "viagem"; tFase = 0;
}

function irPara(k) {
  if (k >= roteiro.length) { // acabou: volta à entrada para ver o título
    passo = roteiro.length; daVez = null;
    viaja({ ...ENTRADA }, "fim");
    return;
  }
  k = max(0, k);
  if (k === passo && modo === "parada") return;
  passo = k;
  daVez = obras[roteiro[k]];
  viaja(poseObra(daVez, 0), "parada");
}

// Curva suave de 0 a 1 (começa e termina devagar).
function suave(k) { return k * k * k * (k * (6 * k - 15) + 10); }

// Menor giro de um ângulo até outro (para a câmera não dar a volta maior).
function menorGiro(a, b) {
  let d = (b - a) % TWO_PI;
  if (d > PI) d -= TWO_PI;
  if (d < -PI) d += TWO_PI;
  return d;
}

// Atualiza a pose da câmera conforme o momento da visita.
function visita(dt) {
  if (sala) { visitaSala(dt); olhaEmVolta(); return; }
  if (modo === "viagem") {
    tFase += dt;
    const k = constrain(tFase / durViagem, 0, 1), s = suave(k);
    const vira = suave(min(1, k * 1.35)); // a cabeça vira antes de o corpo chegar
    base.x = lerp(de.x, para.x, s);
    base.z = lerp(de.z, para.z, s);
    base.y = lerp(de.y, para.y, s) - voo * sin(PI * k);
    base.yaw = de.yaw + menorGiro(de.yaw, para.yaw) * vira;
    base.pitch = lerp(de.pitch, para.pitch, vira) - (voo ? 0.22 * sin(PI * k) : 0);
    if (k >= 1) { modo = depois; tFase = 0; base.yaw = para.yaw; }
  } else {
    if (!pausa) tFase += dt;
    if (modo === "abertura") {
      if (tFase > T_ABERTURA) irPara(0);
    } else if (modo === "parada") {
      // parada em frente à obra: chega mais perto bem devagar e balança
      // um pouco para os lados, como quem troca o peso de perna
      const p = poseObra(daVez, suave(min(1, tFase / T_PARADA)));
      const lado = 7 * sin(tFase * 0.4);
      base.x = p.x + cos(daVez.ang) * lado; base.z = p.z - sin(daVez.ang) * lado;
      base.y = p.y; base.yaw = p.yaw; base.pitch = p.pitch;
      if (tFase > T_PARADA) irPara(passo + 1);
    } else if (modo === "fim") {
      if (tFase > T_FIM) novaExposicao(); // a exposição é remontada
    }
  }
  olhaEmVolta();
}

// O mouse vira a cabeça (só depois de ter se mexido dentro da janela).
// cam = a pose da visita (base) mais o giro da cabeça.
function olhaEmVolta() {
  const mx = mexeu ? constrain(mouseX / width - 0.5, -0.5, 0.5) : 0;
  const my = mexeu ? constrain(mouseY / height - 0.5, -0.5, 0.5) : 0;
  const quanto = sala ? 0.45 : modo === "aerea" ? 0.3 : 1; // na sala, para ler, mexe menos
  olhar.yaw = lerp(olhar.yaw, mx * 0.9 * quanto, 0.07);
  olhar.pitch = lerp(olhar.pitch, -my * 0.5 * quanto, 0.07);
  cam = { ...base, yaw: base.yaw + olhar.yaw, pitch: base.pitch + olhar.pitch };
}

// ----------------------------------------------------------------- draw

function draw() {
  const dt = min(0.05, deltaTime / 1000);
  passagem(dt);   // a cortina preta entre a galeria e as salas
  visita(dt);
  pintar(dt);
  texturas();
  if (sala) cenaSala(); else cena(); // nunca as duas: só o que aparece
  legendas();
}

// Desenha o salão do ponto de vista da câmera.
function cena() {
  background(fundo[0], fundo[1], fundo[2]);
  perspective(FOV, width / height, 8, 16000);
  // direção do olhar: yaw = 0 olha para o fundo do salão (z negativo)
  const cp = cos(cam.pitch);
  camera(cam.x, cam.y, cam.z,
         cam.x + sin(cam.yaw) * cp, cam.y - sin(cam.pitch), cam.z - cos(cam.yaw) * cp,
         0, 1, 0);
  noStroke();
  noLights();

  // 1) o chão: o piso escuro e, um pouquinho acima, a folha
  push(); translate(0, 1.5, 0); rotateX(HALF_PI); texture(piso); plane(15000, 15000); pop();
  push(); rotateX(HALF_PI); texture(folha); plane(LX + 2 * SOBRA, LZ + 2 * SOBRA); pop();

  // 2) o reflexo: a mesma cena de cabeça para baixo e quase transparente.
  //    clearDepth() apaga a profundidade do chão para o reflexo aparecer
  //    "dentro" dele. Do mais perto para o mais longe, para um reflexo
  //    não aparecer através do outro.
  clearDepth();
  // só os cavaletes que a câmera enxerga (o.ve, calculado em texturas())
  const ordem = obras.filter(o => o.ve).sort((a, b) => a.d - b.d);
  contagem = { obras: ordem.length, pecas: 0 };
  push();
  scale(1, -1, 1);
  for (const o of ordem) cavalete(o, 0.17);
  pop();

  // 3) os cavaletes de verdade
  for (const o of ordem) cavalete(o, 1);

  // 4) o título em confete
  for (const n of nuvem) { fill(n.cor[0], n.cor[1], n.cor[2]); model(n.geo); }

  // 5) o vidro, por último e do mais longe para o mais perto: o que é
  //    transparente precisa ser desenhado por cima do que já está lá
  for (let i = ordem.length - 1; i >= 0; i--) vidro(ordem[i]);
}

// Um cavalete: bloco de concreto, tela (ou shader) na frente e, atrás, o
// verso com a etiqueta. alfa < 1 é usado para o reflexo no chão.
function cavalete(o, alfa) {
  push();
  translate(o.x, 0, o.z);
  rotateY(o.ang);
  rotateZ(o.tomba);
  // o bloco é o único objeto que recebe luz: por isso tem volume
  ambientLight(105);
  directionalLight(170, 165, 150, -0.5, 0.8, -0.6);
  fill(140, 137, 130, 255 * alfa);
  push(); translate(0, -BASE / 2, 0); box(o.bw, BASE, 46); pop();
  noLights();
  // o chassi: uma caixa fina e escura que dá espessura ao quadro
  translate(0, -OLHO, 0);
  fill(24, 22, 20, 255 * alfa);
  box(o.w + 3, o.h + 3, 3);
  // a obra, um pouco à frente do chassi
  push();
  translate(0, 0, 1.8);
  if (o.artista.shader) {
    planoPigmento(o.w, o.h, alfa, 3);
  } else {
    tint(255, 255 * alfa);
    texture(o.longe ? o.mini : o.tela);
    plane(o.w, o.h);
  }
  pop();
  // o verso, virado para trás
  translate(0, 0, -1.8);
  rotateY(PI);
  tint(255, 255 * alfa);
  texture(o.verso);
  plane(o.w, o.h);
  pop();
}

// A lâmina de vidro que segura a obra, fincada no bloco de concreto.
function vidro(o) {
  push();
  translate(o.x, 0, o.z);
  rotateY(o.ang);
  rotateZ(o.tomba);
  translate(0, -(28 + o.vh / 2), -4.5);
  fill(190, 230, 220, 13);
  stroke(225, 245, 240, 95);
  strokeWeight(1.2);
  box(o.vw, o.vh, 2);
  pop();
  noStroke();
}

// -------------------------------------------------------------- legendas

function criaLegendas() {
  const estilo = "position:fixed;bottom:16px;font:12px/1.55 " + MONO +
    ";color:#f3ecdc;text-shadow:0 1px 3px rgba(0,0,0,.9);pointer-events:none;" +
    "user-select:none;white-space:pre-line;";
  hudObra = createDiv("");
  hudObra.elt.style.cssText = estilo + "left:18px;";
  hudInfo = createDiv("");
  hudInfo.elt.style.cssText = estilo + "right:18px;text-align:right;opacity:.75;";
  // os links para os slides da disciplina (estes, sim, recebem o clique)
  hudLinks = createDiv("");
  hudLinks.elt.style.cssText = "position:fixed;top:14px;left:18px;font:12px/1.6 " + MONO +
    ";color:#f3ecdc;background:rgba(10,10,14,.62);padding:8px 12px;border-radius:6px;" +
    "max-width:min(420px,80vw);display:none;";
  // a cortina preta das passagens entre a galeria e as salas
  veu = createDiv("");
  veu.elt.style.cssText = "position:fixed;inset:0;background:#050507;opacity:0;pointer-events:none;";
}

// Mostra (ou esconde) um bloco de legenda; só mexe no HTML quando muda.
function escreve(bloco, visivel, texto) {
  if (bloco.texto !== texto) { bloco.texto = texto; bloco.elt.textContent = texto; }
  if (bloco.visivel !== visivel) { bloco.visivel = visivel; bloco.elt.style.display = visivel ? "" : "none"; }
}

// A legenda é texto comum do HTML, por cima do canvas.
function legendas() {
  if (sala) { legendasSala(); return; }
  const n = roteiro.length, niveis = ["arrumado", "desorganizado", "caos"];
  let t = "COLETIVA DESORGANIZADA · a galeria\n";
  if (sobre) {
    // o mouse está em cima de um quadro: o convite para entrar
    t += `${sobre.num}/${n} · ${sobre.artista.nome.toUpperCase()}\n` +
         "clique no quadro para entrar na sala do artista";
  } else if (modo === "aerea" || (modo === "viagem" && depois === "aerea")) {
    t += "planta do salão\na folha rasgada da parte 1 virou o piso";
  } else if (passo < 0) {
    t += "projeto final, parte 3 · nove obras, nove salas\n" +
         "clique num quadro para entrar na sala do artista (ou clique fora para ir à primeira obra)";
  } else if (passo >= n) {
    t += "fim da visita\nda entrada, o confete volta a formar o título";
  } else {
    const a = daVez.artista;
    t += `${passo + 1}/${n} · ${modo === "viagem" ? "a caminho de" : "à maneira de"} ` +
         `${a.nome.toUpperCase()}\n${a.marca} · ${a.aula}${daVez.extra}`;
    if (modo === "parada") t += "\nclique no quadro (ou E) para entrar na sala";
  }
  if (pausa) t += "  [pausa]";
  const resumo = `semente ${semente} · paleta ${pal.nome} · ${niveis[nivel]}`;
  // em janela estreita não cabem dois blocos: fica só o da esquerda
  const larga = width >= 900;
  if (!larga) t += "\n" + resumo;
  hudObra.elt.style.maxWidth = larga ? "58vw" : "92vw";
  escreve(hudObra, hudLigado, t);
  escreve(hudInfo, hudLigado && larga, resumo +
    "\nclique no quadro: sala · clique fora ou → próxima · ← anterior · 1 a 9 · E sala" +
    "\nespaço pausa · V planta · R repinta · F termina · N nova · D desordem · H legendas · S salva");
  escreve(hudLinks, false, "");
}

// --------------------------------------------------------------- controles

function novaExposicao() {
  semente = floor(Math.random() * 100000);
  montar();
}

// O mouse que passa por cima de um quadro (ou de uma parede da sala)
// muda o cursor para a mãozinha: dá para clicar ali.
function mouseMoved() { mexeu = true; apontar(); }
function mouseDragged() { mexeu = true; }

function apontar() {
  if (!pal || troca) return;
  sobre = sala ? naPeca(mouseX, mouseY) : noQuadro(mouseX, mouseY);
  cursor(sobre ? HAND : ARROW);
}

// Próxima obra; depois da última, de volta à entrada; e, da entrada, uma
// exposição nova.
function avanca() {
  if (modo === "fim") novaExposicao();
  else irPara(passo + 1);
}

function mousePressed(evento) {
  // clique num link da legenda é do navegador, não da galeria
  if (evento && evento.target && evento.target.tagName === "A") return;
  if (!pal || troca) return;
  if (sala) { cliqueNaSala(mouseX, mouseY); return; }
  const o = noQuadro(mouseX, mouseY);
  if (o) entraSala(o);
  else avanca();
}

function keyPressed() {
  const k = key.toLowerCase();
  if (sala) { teclaNaSala(k); return k === " " || k.startsWith("arrow") ? false : undefined; }
  if (k === "arrowright") avanca();
  else if (k === "arrowleft") irPara(passo - 1);
  else if (k.length === 1 && k >= "1" && k <= "9") irPara(parseInt(k) - 1);
  else if (k === " ") pausa = !pausa;
  else if (k === "e") {
    // entra na sala da obra da vez (ou da que está no meio da tela)
    const o = daVez || noQuadro(width / 2, height / 2);
    if (o) entraSala(o);
  }
  else if (k === "v") {
    // vista aérea: sobe para ver a planta; de novo, volta para onde estava
    if (modo === "aerea" || (modo === "viagem" && depois === "aerea")) {
      if (passo < 0) viaja({ ...ENTRADA }, "abertura");
      else if (passo >= roteiro.length) viaja({ ...ENTRADA }, "fim");
      else viaja(poseObra(daVez, 0), "parada");
    } else viaja(poseAerea(), "aerea");
  }
  else if (k === "r" && daVez && daVez.artista.pinta) repinta(daVez);
  else if (k === "f") pressa = true;
  else if (k === "n") novaExposicao();
  else if (k === "d") { nivel = (nivel + 1) % 3; montar(); }
  else if (k === "h") hudLigado = !hudLigado;
  else if (k === "s") saveCanvas(`coletiva-galeria-${semente}`, "png");
  if (k === " " || k.startsWith("arrow")) return false; // não deixa a página rolar
}

// Repinta uma obra do começo.
function repinta(o) {
  entra(o);
  o.gen = o.artista.pinta(o.area);
  o.gen.next();
  o.credito = 0;
  o.sujo = o.sujoMini = true;
}

// =====================================================================
//  AS SALAS (parte 3)
// =====================================================================
// Cada artista tem uma sala. Os textos ficam todos aqui, num lugar só:
//   quem, obra   = a ficha ao lado do quadro
//   frase, ideia = a parede "A IDEIA" (o conceito, para quem nunca viu)
//   codigo, trecho, demo = a parede "NO CÓDIGO" (o mecanismo animado, o
//                  que o código faz de especial e um trecho dele)
//   onde, quando = "ONDE E QUANDO" o artista ganhou relevância
//   slides       = [aula, título do slide, por que ler] nos slides da
//                  disciplina (esperanc.github.io/CreativeCoding2026)
// Nos textos, o que está entre crases sai em fonte de código.

const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const AULAS = ["Álgebra linear", "Introdução", "Desenhando por números",
  "Posição, Direção e Tamanho", "Imprevisibilidade e ruído", "Agentes",
  "Tipografia", "Imagem", "3D", "Modelagem 3D", "Shaders"];

// Endereço dos slides de uma aula no visualizador SlideDown do professor.
function linkAula(n) {
  return "https://esperanc.github.io/SlideDown/index.html?f=" +
    "https://esperanc.github.io/CreativeCoding2026&p=" + encodeURIComponent(`${n} - ${AULAS[n]}`);
}

const TEXTOS = {
  "Tyler Hobbs": {
    quem: "norte-americano, de Austin (Texas)",
    obra: "Fidenza (2021)",
    frase: "Um algoritmo só, 999 obras: fitas que seguem um vento invisível e nunca passam uma por cima da outra.",
    ideia: [
      "Hobbs era engenheiro de software antes de virar artista. Em Fidenza ele escreveu um único programa; cada execução, com uma semente diferente, gera uma obra diferente. O artista desenha o processo, não a imagem.",
      "O vento invisível é um campo de fluxo: cada ponto da tela tem um ângulo, e as fitas andam na direção dele. A beleza vem do contraste entre a ordem do campo (as fitas ficam paralelas, como cabelo penteado) e o acaso das cores, das larguras e de onde cada fita começa.",
    ],
    codigo: [
      "O ângulo de cada ponto vem de `noise(x, y)` vezes `TWO_PI * 2`: o campo dá duas voltas inteiras na faixa do ruído.",
      "Uma fita é uma lista de pontos: a cada passo ela anda um pouco na direção do campo, com `cos` e `sin` do ângulo.",
      "Para nunca sobrepor, os pontos de cada fita pronta vão para uma grade de ocupação; a próxima fita para assim que encosta em alguém.",
      "A mesma semente (`noiseSeed` e o gerador de cada tela) repete a mesma obra.",
    ],
    trecho: "const a = noise(x * esc, y * esc) * TWO_PI * 2;\nif (!livre(x, y, r)) break; // encostou\npts.push({ x, y });\nx += cos(a) * passo;\ny += sin(a) * passo;",
    demoTitulo: "ao vivo: o campo e a grade de ocupação",
    onde: "Na arte generativa vendida como NFT, em que a obra é o código e cada comprador recebe uma execução dele.",
    quando: [
      ["2020", "publica no site dele o ensaio \"Flow Fields\", que explica passo a passo a técnica do campo de fluxo"],
      ["jun. 2021", "Fidenza sai na plataforma Art Blocks: 999 obras, cada uma gerada na hora da compra"],
      ["2021", "a série vira um marco da arte generativa; algumas obras são vendidas por milhões de dólares"],
      ["2022", "lança QQL com Dandelion Wist: o público ajusta os parâmetros antes de gerar a obra"],
    ],
    slides: [
      [1, "A programação criativa hoje", "Fidenza é o exemplo de arte generativa contemporânea"],
      [1, "Experimento com AI:", "o professor pede a uma IA um sketch inspirado em Fidenza"],
      [4, "Campos de fluxo", "o noise() de cada ponto vira um ângulo"],
      [4, "`noiseSeed()`", "a mesma semente repete o mesmo ruído"],
    ],
    demo: demoHobbs,
  },
  "Dmitri Cherniak": {
    quem: "canadense, vive em Nova York",
    obra: "Ringers (2021)",
    frase: "Um barbante e alguns pinos: de quantos jeitos dá para enrolar um fio em volta de pregos?",
    ideia: [
      "Cherniak é engenheiro de software e trata a automação como material artístico: o interesse não está numa imagem, mas no sistema que gera todas as imagens possíveis a partir de uma regra.",
      "Em Ringers a regra é quase um brinquedo: uma grade de pinos e um barbante esticado em volta de alguns deles. Por que lado o fio passa em cada pino muda tudo. Só com essa regra a série tem mil variações, de formas geométricas sérias a figuras que lembram bichos.",
    ],
    codigo: [
      "Entre dois pinos o fio é uma reta tangente aos dois círculos; em cada pino, um arco.",
      "A direção de um pino ao outro vem de `atan2(b.y - a.y, b.x - a.x)` (o y vem primeiro).",
      "Mesmo lado nos dois pinos: tangente externa, o fio sai a 90° da direção (`HALF_PI`). Lados opostos: tangente interna, que cruza; o desvio é `acos(2r / d)`.",
      "Na obra o barbante é esticado trecho a trecho: cada `yield` da função geradora é um pedaço.",
    ],
    trecho: "const ang = atan2(b.y - a.y, b.x - a.x);\nif (lado[i] === lado[j])      // externa\n  sai[i] = ang + lado[i] * HALF_PI;\nelse                          // interna\n  sai[i] = ang + lado[i] * acos(2 * r / d);",
    demoTitulo: "ao vivo: as tangentes (um pino troca de lado a cada 3 s)",
    onde: "Na Art Blocks, a plataforma que transformou a arte generativa em coleção: quem compra aperta o botão e o código gera a obra.",
    quando: [
      ["2021", "Ringers é lançada na Art Blocks, com mil variações"],
      ["2021", "a variação #109 ganha o apelido de \"The Goose\": o barbante desenha um ganso"],
      ["2023", "\"The Goose\" é leiloada na Sotheby's por cerca de 6 milhões de dólares, recorde para a arte generativa"],
    ],
    nota: "Cherniak não aparece nos slides; a matemática dele está toda na aula 3.",
    slides: [
      [3, "Coordenadas polares", "um ponto em volta do pino é centro + r · (cos, sin)"],
      [3, "O caminho de volta: cartesiano → polar", "atan2 dá a direção de um pino ao outro"],
      [3, "Direção: `heading`, `rotate`, `fromAngle`", "a mesma conta de direção com p5.Vector"],
    ],
    demo: demoCherniak,
  },
  "Manolo Gamboa Naon": {
    quem: "argentino, de Buenos Aires",
    obra: "cllm (2020)",
    frase: "Excesso organizado: muitos círculos, muitas cores, e mesmo assim tudo parece estar no lugar.",
    ideia: [
      "Gamboa Naon, o Manoloide da internet, programa em Processing e ficou conhecido publicando estudos generativos quase todo dia. O trabalho dele se reconhece de longe: cor saturada, formas geométricas simples repetidas até encher a tela e um ar de cartaz.",
      "O segredo para o excesso não virar bagunça é controlar o acaso: poucos elementos grandes, muitos pequenos, e uma paleta curta em que algumas cores aparecem bem mais do que outras.",
    ],
    codigo: [
      "Os círculos saem do maior para o menor: o raio é `lerp(0.2, 0.012, pow(t, 0.45))`, então os grandes ocupam o espaço e os pequenos se espremem nos vãos.",
      "A cor vem de `pow(random(), 1.8)`: a potência puxa o sorteio para perto de 0, e as primeiras cores da paleta aparecem muito mais.",
      "Cada círculo sorteia um enfeite: anéis concêntricos, raios de roda ou um colar de pontos em volta (coordenadas polares).",
    ],
    trecho: "const t = i / n;       // 0 no primeiro, 1 no último\nconst r = lerp(0.2, 0.012, pow(t, 0.45));\nconst cor = cores[floor(pow(random(), 1.8)\n                        * cores.length)];",
    demoTitulo: "ao vivo: o sorteio moldado e o raio que diminui",
    onde: "Nas redes, onde publica os estudos, e nas plataformas de arte generativa; é uma das referências citadas logo na aula 1.",
    quando: [
      ["anos 2010", "publica estudos quase diários em Processing e vira referência na comunidade de código criativo"],
      ["2020", "cllm, a obra que aparece nos slides da aula 1"],
      ["hoje", "o jeito dele (cor saturada, geometria e excesso) é estudado por quem começa na arte generativa"],
    ],
    slides: [
      [1, "A programação criativa hoje", "cllm (2020) é uma das imagens da aula"],
      [4, "Moldando a distribuição", "pow(random(), k) entorta o sorteio: muitos pequenos, poucos grandes"],
      [3, "Distribuindo pontos num círculo", "o colar de pontos em volta de cada círculo"],
      [5, "Empacotamento: cresça até encostar", "para comparar: lá os círculos não se tocam; aqui se sobrepõem"],
    ],
    demo: demoGamboa,
  },
  "Zach Lieberman": {
    quem: "norte-americano, de Nova York",
    obra: "Chrome Waves (2023)",
    frase: "O código como instrumento poético: luz, movimento e cor que respondem ao tempo.",
    ideia: [
      "Lieberman é um dos criadores do openFrameworks, uma biblioteca em C++ que levou o código criativo para instalações e performances. Também fundou a School for Poetic Computation, uma escola de arte e código em Nova York.",
      "Há anos ele publica um esboço por dia nas redes. Os mais conhecidos são degradês de luz que ondulam e se misturam, como em Chrome Waves: formas simples (senos, círculos), muita repetição e cor que parece luz de verdade.",
    ],
    codigo: [
      "Cada faixa é uma onda: `y = y0 + amp * sin(x * freq + fase + t)`. Somar o tempo na fase faz a onda andar.",
      "O degradê é um `createLinearGradient` com cores `hsl()`: girar o matiz muda a cor sem mudar a luz.",
      "As faixas se somam no modo `screen`: onde duas luzes se cruzam, fica mais claro. É o `blendMode(SCREEN)` do p5.",
      "Na galeria a tela é redesenhada inteira a cada quadro, mas só enquanto alguém olha para ela.",
    ],
    trecho: "ctx.globalCompositeOperation = \"screen\";\nfor (let j = 0; j < 64; j++)        // 64 faixas\n  for (let x = 0; x <= w; x += 8)\n    lineTo(x, y0 + amp * sin(x * freq + j * 0.16 + t));",
    demoTitulo: "ao vivo: as mesmas três ondas, sem e com screen",
    onde: "Do festival Ars Electronica (Linz, Áustria), onde o openFrameworks foi apresentado em 2008, às redes sociais, onde mostra os esboços diários.",
    quando: [
      ["anos 2000", "cria o openFrameworks com Theo Watson e outros colaboradores"],
      ["2008", "o openFrameworks é apresentado no Ars Electronica"],
      ["2009", "EyeWriter: óculos baratos que deixam um grafiteiro paralisado desenhar com os olhos"],
      ["2013", "funda a School for Poetic Computation, em Nova York"],
      ["2023", "Chrome Waves, a obra dos slides da aula 1"],
    ],
    slides: [
      [1, "A era do software e das comunidades: Zach Lieberman", "openFrameworks e Chrome Waves (2023)"],
      [3, "Coordenadas polares", "seno e cosseno, a matemática das ondas"],
      [2, "Cores", "as cores escritas em hsl()"],
      [7, "`blendMode()`", "SCREEN soma luz com luz"],
    ],
    demo: demoLieberman,
  },
  "Jared Tarbell": {
    quem: "norte-americano",
    obra: "Substrate (2003)",
    frase: "Rachaduras que crescem como lama seca: cada uma anda reto até bater em outra.",
    ideia: [
      "Tarbell foi dos primeiros a mostrar arte feita com código na internet, no site complexification.net, publicando as obras junto com o código-fonte para qualquer um estudar. Em 2005 foi um dos fundadores da Etsy.",
      "Em Substrate, linhas retas crescem pela tela. Quando uma bate em outra, para, e uma nova nasce de um ponto já rachado, em ângulo reto. Ao lado de cada rachadura passa um pincel de areia que deixa a sombra. Ninguém desenha a cidade que aparece: ela vem de muitos agentes seguindo a mesma regra.",
    ],
    codigo: [
      "Cada rachadura é um agente com estado (posição, ângulo, cor) e uma regra: andar em linha reta.",
      "Uma grade invisível guarda, em cada célula, o ângulo de quem passou ali. É assim que o agente lê o próprio rastro (e o dos outros).",
      "Bateu numa célula com outro ângulo: o agente renasce num ponto já rachado, girado de `HALF_PI` (90°).",
      "O pincel de areia traça linhas perpendiculares quase transparentes; milhares delas viram a sombra.",
    ],
    trecho: "const ocupado = grade[id] !== VAZIO\n  && abs(grade[id] - r.a) > 0.09;\nif (ocupado)                     // bateu\n  r.a = grade[outro] + HALF_PI;  // renasce a 90°\nelse grade[id] = r.a;            // anota o ângulo",
    demoTitulo: "ao vivo: a grade que guarda os ângulos",
    onde: "No site complexification.net, que reunia as obras e os códigos dele e ajudou a formar a comunidade do Processing nos anos 2000.",
    quando: [
      ["2003", "Substrate, feita nas primeiras versões do Processing"],
      ["anos 2000", "complexification.net publica as obras com o código aberto"],
      ["2005", "funda a Etsy com sócios"],
    ],
    slides: [
      [1, "A programação criativa hoje", "Tarbell aparece como referência da arte generativa"],
      [5, "Ingredientes", "estado, regra e rastro: o agente da rachadura"],
      [5, "Ler o próprio rastro", "a tela (aqui, a grade) é a memória do agente"],
      [5, "Os ângulos possíveis", "restringir as direções; aqui, só 90°"],
    ],
    demo: demoTarbell,
  },
  "Casey Reas": {
    quem: "norte-americano, professor na UCLA (Los Angeles)",
    obra: "série Process (2004–2010)",
    frase: "A obra é uma instrução em texto; o programa é só uma das maneiras de executá-la.",
    ideia: [
      "Reas criou o Processing com Ben Fry em 2001, quando os dois estudavam no MIT Media Lab: um caderno de rascunhos para quem desenha com código. Dele nasceu o p5.js que usamos.",
      "Na série Process cada obra começa como um texto, quase uma partitura: elementos são formas simples (um círculo) com comportamentos (andar em linha reta, mudar de direção ao tocar outro). O desenho é o rastro: quando dois círculos se tocam, uma linha liga os centros, e a forma emerge de milhares de encontros.",
    ],
    codigo: [
      "Os círculos nunca aparecem: só existem a posição, o raio e a direção de cada agente.",
      "A regra é local: para cada par, se `dist(a, b) < a.r + b.r` (estão se tocando), desenha uma linha entre os centros.",
      "Cada linha é quase transparente; quanto mais sobrepostos, mais escura. A imagem aparece por acúmulo: emergência por deposição.",
      "Agente que sai da tela vira de volta para o centro, com um pouco de acaso.",
    ],
    trecho: "for (const a of ag) for (const b of ag) {\n  const d = dist(a.x, a.y, b.x, b.y);\n  if (a !== b && d < a.r + b.r)  // se tocam\n    line(a.x, a.y, b.x, b.y);   // o rastro\n}",
    demoTitulo: "ao vivo: o mecanismo e o rastro, lado a lado",
    onde: "No MIT Media Lab, no grupo de John Maeda, onde nasceu o Processing; depois em museus e na UCLA, onde ensina Design Media Arts.",
    quando: [
      ["2001", "cria o Processing com Ben Fry"],
      ["2004", "começa a série Process, reunida no livro Process Compendium (2004–2010)"],
      ["2012", "nasce a Processing Foundation, que hoje também cuida do p5.js"],
      ["2013", "Lauren McCarthy cria o p5.js, o Processing do navegador"],
    ],
    slides: [
      [1, "A era do software e das comunidades: Casey Reas e Ben Fry", "o Processing (2001) e a obra CSRNT-VAAI"],
      [2, "Processing e seus derivados", "do Processing ao p5.js"],
      [5, "Emergência por deposição", "você escreve o processo; o resultado é consequência"],
      [5, "Mostrar o mecanismo", "a parede ao lado mostra os círculos que a obra esconde"],
    ],
    demo: demoReas,
  },
  "Ryoji Ikeda": {
    quem: "japonês, vive em Paris",
    obra: "test pattern (2008–)",
    frase: "O dado sem enfeite: preto, branco, números e som em velocidade extrema.",
    ideia: [
      "Ikeda começou como músico eletrônico e trata imagem e som como a mesma coisa: dados. Em instalações como test pattern e datamatics, sinais de computador viram códigos de barras gigantes que piscam no ritmo do som, em salas escuras.",
      "A estética é mínima e matemática: só preto e branco, grades precisas, números em fonte monoespaçada e uma escala que vai do pixel ao infinito. A sensação é a de estar dentro do computador.",
    ],
    codigo: [
      "Cada fileira é uma lista de larguras sorteadas, alternando barra e vão (por isso a lista tem tamanho par).",
      "A fileira é um padrão que se repete; para andar basta deslocar o começo: `x0 = -(t * vel mod total)`. Nada é guardado de um quadro para o outro.",
      "Os números são pseudo-aleatórios: `fract(sin(s) * 43758.5453)` dá sempre o mesmo valor para o mesmo `s`; trocar `floor(t * 5)` faz os dígitos piscarem 5 vezes por segundo.",
      "Os dígitos ficam alinhados porque a fonte é monoespaçada e cada número leva `padStart(4, \"0\")`.",
    ],
    trecho: "let x = -(((t * vel) % total) + total) % total;\nfor (let i = 0; x < W; i = (i + 1) % n) {\n  if (i % 2 === 0) rect(x, y, larg[i], h);\n  x += larg[i];\n}",
    demoTitulo: "ao vivo: a fileira, o deslocamento e os dígitos",
    onde: "Em festivais de música eletrônica e arte digital, como o Ars Electronica, e em grandes instalações em museus da Europa e do Japão.",
    quando: [
      ["anos 1990", "trabalha com o coletivo Dumb Type, de Kyoto, e lança discos de música eletrônica"],
      ["2001", "ganha o Golden Nica do Ars Electronica, na categoria música digital"],
      ["2006", "começa o projeto datamatics"],
      ["2008", "começa test pattern: dados de computador viram código de barras e som"],
    ],
    nota: "Ikeda não aparece nos slides; a técnica dele cruza estas aulas.",
    slides: [
      [4, "Pseudo-aleatório: o acaso é reprodutível", "a mesma conta dá sempre os mesmos dígitos"],
      [5, "Módulo, em uma linha", "o % faz a fileira dar a volta"],
      [6, "O texto como material", "números como textura tipográfica"],
    ],
    demo: demoIkeda,
  },
  "Refik Anadol": {
    quem: "turco, de Istambul; estúdio em Los Angeles",
    obra: "Unsupervised (2022)",
    frase: "Pintar com dados: uma tinta que nunca para de se mexer.",
    ideia: [
      "Anadol junta milhões de imagens ou medições (fotos de uma cidade, o acervo de um museu, dados do vento) e treina uma inteligência artificial com elas. Depois mostra o sonho da máquina: uma massa de cor em movimento, que ele chama de pigmento de dados, projetada em paredes enormes.",
      "Em Unsupervised, no MoMA de Nova York, a máquina aprendeu com o acervo do museu e gerava ao vivo obras que nunca existiram. Aqui não há IA: a sensação de tinta viva vem de ruído entortando ruído, calculado pixel a pixel na placa de vídeo.",
    ],
    codigo: [
      "Não há laço sobre os pixels: o fragment shader responde \"dado este pixel, qual é a cor?\" e a placa de vídeo faz a pergunta para todos ao mesmo tempo.",
      "A base é o fbm: cinco oitavas de ruído, cada uma com o dobro do detalhe e metade da força (o que o `noiseDetail()` faz).",
      "O domain warping olha o ruído em `p + 4.0 * q`, sendo `q` também ruído: o ruído entorta o próprio ruído, duas vezes.",
      "O tempo entra como `uniform` (`uTempo`); a luz falsa compara a altura do ponto com a de dois vizinhos.",
    ],
    trecho: "q = vec2(fbm(p + uTempo * 0.05), fbm(p + d1));\nr = vec2(fbm(p + 4.0 * q + d2), fbm(p + 4.0 * q + d3));\nfloat h = fbm(p + 4.0 * r);   // a altura final\n// a cor vem de h, q e r",
    demoTitulo: "ao vivo: as três etapas do shader",
    etapas: ["1 · fbm(p): cinco oitavas de ruído",
             "2 · fbm(p + 4q): o ruído entortado uma vez",
             "3 · fbm(p + 4r), com cor e luz falsa: a obra"],
    onde: "Em fachadas, museus e grandes salas imersivas: do Walt Disney Concert Hall, em Los Angeles, ao MoMA, em Nova York.",
    quando: [
      ["2018", "WDCH Dreams: o arquivo da Filarmônica de Los Angeles projetado na fachada do Walt Disney Concert Hall"],
      ["2019", "começa a série Machine Hallucinations"],
      ["nov. 2022", "Unsupervised ocupa o saguão do MoMA, em Nova York, por quase um ano"],
    ],
    slides: [
      [1, "A programação criativa hoje", "Unsupervised é uma das imagens da aula"],
      [10, "O laço que não existe", "um programa por pixel, todos ao mesmo tempo"],
      [10, "O que pedir", "fbm e domain warping são nomes de técnicas"],
      [4, "Oitavas: `noiseDetail()`", "o fbm é uma soma de oitavas"],
    ],
    demo: null, // a sala do Anadol usa o próprio shader, em três etapas
  },
  "Kim Asendorf": {
    quem: "alemão",
    obra: "ASDFPixelSort (2010)",
    frase: "Ordenar os pixels de uma foto como quem ordena uma lista: a imagem derrete.",
    ideia: [
      "Asendorf é da glitch art, a arte que usa o erro e a falha do computador como material. Em 2010 publicou um programa curto em Processing, o ASDFPixelSort, com o código aberto. A técnica se espalhou e virou um dos efeitos mais reconhecíveis da estética digital.",
      "A ideia é tratar a imagem como dado: cada coluna é uma lista de cores, e listas podem ser ordenadas. Quando só os trechos claros são ordenados, a foto parece escorrer, metade reconhecível, metade máquina.",
    ],
    codigo: [
      "A foto vem por URL com `crossOrigin`: sem a permissão de CORS o navegador não deixa ler os pixels.",
      "`getImageData` dá o array r, g, b, a de todos os pixels; o pixel (x, y) começa em `4 * (y * w + x)`.",
      "O brilho reduz três canais a um número: `0.299 r + 0.587 g + 0.114 b`. O slide usa outros pesos; o importante é usar sempre os mesmos.",
      "Em cada coluna, os trechos acima do limiar são ordenados com `sort` e devolvidos com `putImageData`.",
    ],
    trecho: "const b = i => d[i]*0.299 + d[i+1]*0.587 + d[i+2]*0.114;\nwhile (y < H && b(4 * (y*W + x)) >= limiar) y++;\ntrecho.sort((p, q) => p[0] - q[0]); // escuro → claro\n// e o trecho ordenado volta para a coluna",
    demoTitulo: "ao vivo: uma coluna sendo ordenada",
    onde: "Na comunidade da glitch art, em blogs, fóruns e redes; o código aberto dele foi copiado e adaptado muitas vezes.",
    quando: [
      ["2010", "publica o ASDFPixelSort em Processing, com o código aberto"],
      ["anos 2010", "o pixel sorting vira efeito clássico, em capas de disco, videoclipes e filtros de aplicativo"],
      ["hoje", "segue fazendo obras generativas e de glitch"],
    ],
    slides: [
      [7, "`loadImage()` é assíncrono", "a foto chega depois; o programa não pode ficar parado esperando"],
      [7, "O array `pixels`", "o índice 4 · (y · w + x)"],
      [7, "De cor para brilho", "três canais viram um número"],
      [7, "Escrevendo em `pixels`", "ler, mudar e devolver: o filtro feito à mão"],
    ],
    demo: demoAsendorf,
  },
};

// ------------------------------------------------- o que a câmera enxerga

// A câmera enxerga uma esfera (centro x, y, z e raio r)? É o teste do cone
// de visão: o ângulo entre a direção do olhar e a direção até o centro tem
// de ser menor que meia diagonal da tela mais o "tamanho" da esfera vista
// dali. O que reprova não é desenhado (nem recebe textura nova).
function visivel(x, y, z, r) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const d = Math.hypot(dx, dy, dz);
  if (d <= r) return true;                       // a câmera está dentro dela
  const f = frenteDaCamera();
  const cosA = (dx * f[0] + dy * f[1] + dz * f[2]) / d;
  const meia = atan(tan(FOV / 2) * Math.hypot(1, width / height));
  return acos(constrain(cosA, -1, 1)) < meia + asin(min(1, r / d)) + 0.05;
}

// Os três eixos de quem olha: para a frente, para a direita e para cima
// (na tela). No WEBGL do p5 o y aponta para baixo, então "cima" é -y.
function frenteDaCamera() {
  const cp = cos(cam.pitch);
  return [sin(cam.yaw) * cp, -sin(cam.pitch), -cos(cam.yaw) * cp];
}

// Onde um ponto do mundo aparece na janela (em pixels), ou null se estiver
// atrás da câmera. É a mesma conta da perspectiva que a placa de vídeo faz:
// divide pela profundidade.
function naTela(p) {
  const f = frenteDaCamera();
  const dr = [-f[2], 0, f[0]], n = Math.hypot(dr[0], dr[2]) || 1;
  dr[0] /= n; dr[2] /= n;                                  // direita
  const cima = [f[1] * dr[2] - f[2] * dr[1], f[2] * dr[0] - f[0] * dr[2], f[0] * dr[1] - f[1] * dr[0]];
  const v = [p[0] - cam.x, p[1] - cam.y, p[2] - cam.z];
  const z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
  if (z < 10) return null;
  const t = tan(FOV / 2);
  const nx = (v[0] * dr[0] + v[1] * dr[1] + v[2] * dr[2]) / (z * t * (width / height));
  const ny = (v[0] * cima[0] + v[1] * cima[1] + v[2] * cima[2]) / (z * t);
  return { x: (nx + 1) / 2 * width, y: (1 - ny) / 2 * height, z };
}

// Um ponto (px, py) do quadro da obra o, levado para o mundo: as mesmas
// transformações de cavalete(), na ordem inversa da escrita.
function mundoDoQuadro(o, px, py) {
  let x = px, y = py - OLHO, z = 1.8;
  const ct = cos(o.tomba), st = sin(o.tomba);              // rotateZ
  [x, y] = [x * ct - y * st, x * st + y * ct];
  const ca = cos(o.ang), sa = sin(o.ang);                  // rotateY
  [x, z] = [x * ca + z * sa, -x * sa + z * ca];
  return [o.x + x, y, o.z + z];                            // translate
}

// Em que quadro está o mouse? Projeto os quatro cantos de cada obra visível
// na janela e testo se o mouse cai dentro do quadrilátero (a regra do raio
// de dentro(), a mesma da parte 1). Se cair em dois, fica o mais perto.
function noQuadro(mx, my) {
  let melhor = null, perto = Infinity;
  for (const o of obras) {
    if (!o.ve) continue;
    const cantos = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      .map(([a, b]) => naTela(mundoDoQuadro(o, a * o.w / 2, b * o.h / 2)));
    if (cantos.some(q => !q)) continue;
    const z = cantos.reduce((s, q) => s + q.z, 0) / 4;
    if (dentro(cantos, mx, my) && z < perto) { perto = z; melhor = o; }
  }
  return melhor;
}

// -------------------------------------------------------- a sala em si

// Medidas da sala, em centímetros: largura (x), fundo (z) e pé-direito.
const SW = 900, SD = 1000, SH = 430;
let sala = null;        // a sala aberta (null = estamos na galeria)
let veu = null, troca = null; // a cortina preta e a passagem em andamento
let telasSala = null;   // as texturas da sala, reaproveitadas de uma sala para outra

// As quatro paredes: centro (x, z) e o giro a que faz o plano olhar para
// DENTRO da sala. "lx" é a posição ao longo da parede, da esquerda para a
// direita de quem está de frente para ela.
const PAREDES = {
  fundo:   { x: 0, z: -SD / 2, a: 0, longe: SD - 70 },
  esquerda:{ x: -SW / 2, z: 0, a: Math.PI / 2, longe: SW - 70 },
  direita: { x: SW / 2, z: 0, a: -Math.PI / 2, longe: SW - 70 },
  entrada: { x: 0, z: SD / 2, a: Math.PI, longe: SD - 70 },
};

const ESTACOES = ["a obra", "a ideia", "no código", "onde e quando", "nos slides"];

// Ponto da parede: lx ao longo dela, y na altura, "fora" cm para dentro da sala.
function naParede(par, lx, y, fora) {
  return [par.x + cos(par.a) * lx + sin(par.a) * fora, y, par.z - sin(par.a) * lx + cos(par.a) * fora];
}

// Passagem com cortina: escurece, troca de lugar e clareia de novo.
function passagem(dt) {
  if (!troca) return;
  troca.t += dt;
  const k = troca.t / 0.35;
  if (k >= 1 && !troca.feita) { troca.feita = true; troca.acao(); }
  veu.elt.style.opacity = k < 1 ? k : max(0, 2 - k);
  if (k >= 2) troca = null;
}

function entraSala(o) {
  if (troca || sala) return;
  sobre = null; cursor(ARROW);
  troca = { t: 0, acao: () => abreSala(o) };
}

function saiDaSala() {
  if (troca || !sala) return;
  troca = { t: 0, acao: () => {
    // de volta à galeria, parado em frente ao quadro de onde saiu
    const o = sala.o;
    sala = null; sobre = null; cursor(ARROW);
    passo = roteiro.indexOf(o.i); daVez = o;
    modo = "parada"; tFase = 0;
    base = poseObra(o, 0); cam = { ...base };
  } };
}

// Monta a sala do artista da obra o. Só agora as texturas da sala são
// pintadas: quem nunca entra numa sala não gasta nada com ela.
function abreSala(o) {
  if (!telasSala) telasSala = {
    titulo: createImage(2280, 168), ficha: createImage(520, 640),
    ideia: createImage(1860, 1020), codigo: createImage(1860, 1020),
    quando: createImage(1056, 960), slides: createImage(1056, 960),
    saida: createImage(680, 160), demo: createImage(840, 810), chao: createImage(450, 500),
  };
  const a = o.artista, t = TEXTOS[a.nome];
  sala = { o, t, est: 0, viagem: null, tempo: 0, dem: {},
           parede: corRGB(mescla(o.cor, pal.tinta, 0.5)) };
  const T = telasSala;
  pintaTitulo(T.titulo, o); pintaFicha(T.ficha, o, t);
  pintaIdeia(T.ideia, o, t); pintaCodigo(T.codigo, o, t);
  pintaQuando(T.quando, o, t); pintaSlides(T.slides, o, t);
  pintaSaida(T.saida); pintaChao(T.chao, o);

  // as peças: o que fica pendurado em cada parede
  const P = PAREDES, FW = 130, FH = 160, vao = 50, total = o.w + vao + FW;
  const pecas = [
    { par: P.fundo, lx: -total / 2 + o.w / 2, y: -OLHO, w: o.w, h: o.h, alvo: 0, desenha: pecaObra },
    { par: P.fundo, lx: total / 2 - FW / 2, y: -OLHO, w: FW, h: FH, alvo: 0, img: T.ficha },
    { par: P.fundo, lx: 0, y: -OLHO - o.h / 2 - 62, w: 760, h: 56, alvo: 0, img: T.titulo },
    { par: P.esquerda, lx: 0, y: -200, w: 620, h: 340, alvo: 1, img: T.ideia },
    { par: P.direita, lx: 0, y: -200, w: 620, h: 340, alvo: 2, img: T.codigo },
    { par: P.entrada, lx: -255, y: -190, w: 330, h: 300, alvo: 3, img: T.quando },
    { par: P.entrada, lx: 255, y: -190, w: 330, h: 300, alvo: 4, img: T.slides },
    { par: P.entrada, lx: 0, y: -130, w: 160, h: 260, alvo: "sair", desenha: pecaPorta },
    { par: P.entrada, lx: 0, y: -292, w: 170, h: 40, alvo: "sair", img: T.saida },
  ];
  // o mecanismo ao vivo, por cima da parede "no código" (lado esquerdo dela)
  if (t.demo) pecas.push({ par: P.direita, lx: -155, y: -180, w: 280, h: 270, alvo: 2,
                           fora: 1.6, desenha: pecaDemo });
  else for (let j = 0; j < 3; j++)   // Anadol: as três etapas do shader
    pecas.push({ par: P.direita, lx: -155, y: -370 + 55 + j * 90 + 35, w: 280, h: 70,
                 alvo: 2, fora: 1.6, etapa: j, desenha: pecaEtapa });
  for (const p of pecas) {
    p.c = naParede(p.par, p.lx, p.y, p.fora || 1);
    p.r = Math.hypot(p.w, p.h) / 2;
  }
  sala.pecas = pecas;
  // os alvos de cada estação: o retângulo que a câmera enquadra
  sala.alvos = [
    { par: P.fundo, lx: 0, y: (-OLHO - o.h / 2 - 90 + -OLHO + max(o.h, FH) / 2) / 2,
      w: total + 60, h: o.h / 2 + 90 + max(o.h, FH) / 2 + 30 },
    { par: P.esquerda, lx: 0, y: -200, w: 640, h: 360 },
    { par: P.direita, lx: 0, y: -200, w: 640, h: 360 },
    { par: P.entrada, lx: -255, y: -190, w: 350, h: 320 },
    { par: P.entrada, lx: 255, y: -190, w: 350, h: 320 },
  ];
  // começa na porta, de costas para ela, e anda até a obra
  base = { ...naParedePose(P.entrada, 0, -OLHO, 60), yaw: 0, pitch: 0 };
  cam = { ...base };
  olhar = { yaw: 0, pitch: 0 };
  vaiEstacao(0);
  mostraLinks(t);
}

// Pose da câmera a "fora" cm da parede, olhando para ela.
function naParedePose(par, lx, y, fora) {
  const p = naParede(par, lx, y, fora);
  return { x: p[0], y: p[1], z: p[2], yaw: -par.a, pitch: 0 };
}

// Pose de uma estação: a distância em que o retângulo do alvo cabe na
// janela (como o.dist na galeria), sem atravessar a parede de trás.
function poseEstacao(k) {
  const al = sala.alvos[k], meia = tan(FOV / 2), prop = width / height;
  const d = constrain(max(al.h / (0.84 * 2 * meia), al.w / (0.92 * 2 * meia * prop)), 150, al.par.longe);
  return naParedePose(al.par, al.lx, al.y, d);
}

// Vai até a estação k; depois da última, sai pela porta.
function vaiEstacao(k) {
  if (k >= ESTACOES.length) { saiDaSala(); return; }
  k = max(0, k);
  sala.est = k;
  const para = poseEstacao(k), de = { ...base };
  const d = dist(de.x, de.z, para.x, para.z), giro = abs(menorGiro(de.yaw, para.yaw));
  sala.viagem = { de, para, t: 0, dur: constrain(d / 260 + giro * 0.55, 0.9, 3.4) };
}

function visitaSala(dt) {
  sala.tempo += dt;
  const v = sala.viagem;
  if (v) {
    v.t += dt;
    const k = constrain(v.t / v.dur, 0, 1), s = suave(k), vira = suave(min(1, k * 1.25));
    base.x = lerp(v.de.x, v.para.x, s); base.z = lerp(v.de.z, v.para.z, s);
    base.y = lerp(v.de.y, v.para.y, s);
    base.yaw = v.de.yaw + menorGiro(v.de.yaw, v.para.yaw) * vira;
    base.pitch = lerp(v.de.pitch, v.para.pitch, vira);
    if (k >= 1) { sala.viagem = null; base = { ...v.para }; sala.parado = 0; }
  } else {
    // parado lendo: balança de leve, como quem troca o peso de perna
    sala.parado = (sala.parado || 0) + dt;
    const p = poseEstacao(sala.est), lado = 4 * sin(sala.parado * 0.4);
    const par = sala.alvos[sala.est].par;
    base = { ...p, x: p.x + cos(par.a) * lado, z: p.z - sin(par.a) * lado };
  }
}

// Desenha a sala. As paredes, o chão e o teto recebem luz; as peças (obra,
// painéis, mecanismo) não, como caixas de luz, para as cores não mudarem.
// Peça fora do campo de visão é pulada (e o mecanismo dela fica parado).
function cenaSala() {
  background(6, 6, 8);
  perspective(FOV, width / height, 5, 6000);
  const f = frenteDaCamera();
  camera(cam.x, cam.y, cam.z, cam.x + f[0], cam.y + f[1], cam.z + f[2], 0, 1, 0);
  noStroke();
  tint(255);
  contagem = { obras: 0, pecas: 0 };
  ambientLight(62);
  pointLight(255, 238, 214, 0, -SH + 40, -SD / 4);
  pointLight(150, 150, 170, 0, -SH + 60, SD / 3);
  const [r, g, b] = sala.parede;
  for (const nome in PAREDES) {
    const par = PAREDES[nome], larg = nome === "fundo" || nome === "entrada" ? SW : SD;
    const c = naParede(par, 0, -SH / 2, 0);
    if (!visivel(c[0], c[1], c[2], Math.hypot(larg, SH) / 2)) continue;
    push(); translate(c[0], c[1], c[2]); rotateY(par.a);
    fill(r, g, b); plane(larg, SH);
    // rodapé escuro
    translate(0, SH / 2 - 9, 0.5); fill(r * 0.45, g * 0.45, b * 0.45); plane(larg, 18);
    pop();
  }
  push(); translate(0, -SH, 0); rotateX(HALF_PI); fill(r * 0.35, g * 0.35, b * 0.35); plane(SW, SD); pop();
  noLights();
  push(); rotateX(HALF_PI); texture(telasSala.chao); plane(SW, SD); pop();
  for (const p of sala.pecas) {
    if (!visivel(p.c[0], p.c[1], p.c[2], p.r)) continue;
    contagem.pecas++;
    push(); translate(p.c[0], p.c[1], p.c[2]); rotateY(p.par.a);
    if (p.desenha) p.desenha(p);
    else { texture(p.img); plane(p.w, p.h); }
    pop();
  }
}

// A obra, grande, com o chassi escuro atrás.
function pecaObra(p) {
  const o = sala.o;
  contagem.obras = 1;
  push(); translate(0, 0, -1.6); fill(24, 22, 20); box(o.w + 4, o.h + 4, 3); pop();
  if (o.artista.shader) planoPigmento(o.w, o.h, 1, 3);
  else { texture(o.tela); plane(o.w, o.h); }
}

function pecaPorta(p) {
  push(); translate(0, 0, -0.3); fill(196, 188, 170); plane(p.w + 14, p.h + 7); pop(); // batente
  translate(0, 3.5, 0); fill(10, 10, 13); plane(p.w, p.h);
  // a luz da galeria vazando pela fresta de baixo
  translate(0, p.h / 2 - 3, 0.4); fill(90, 84, 70); plane(p.w - 16, 4);
}

// O mecanismo ao vivo: redesenhado a cada quadro, mas só enquanto aparece.
function pecaDemo(p) {
  const img = telasSala.demo, k = img.drawingContext;
  k.save();
  sala.t.demo(k, img.width, img.height, sala.tempo, sala.dem, sala.o);
  k.restore();
  img.setModified(true);
  texture(img); plane(p.w, p.h);
}

function pecaEtapa(p) { planoPigmento(p.w, p.h, 1, p.etapa); }

// Em que peça da sala está o mouse? (mesma ideia de noQuadro)
function naPeca(mx, my) {
  let melhor = null, perto = Infinity;
  for (const p of sala.pecas) {
    if (!visivel(p.c[0], p.c[1], p.c[2], p.r)) continue;
    const cantos = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      .map(([a, b]) => naTela(naParede(p.par, p.lx + a * p.w / 2, p.y + b * p.h / 2, p.fora || 1)));
    if (cantos.some(q => !q)) continue;
    const z = cantos.reduce((s, q) => s + q.z, 0) / 4;
    if (dentro(cantos, mx, my) && z < perto) { perto = z; melhor = p; }
  }
  return melhor;
}

// Clique na sala: numa parede, vai até ela; na porta, sai; parado em
// frente ao que clicou (ou em lugar nenhum), segue para a próxima parede.
function cliqueNaSala(mx, my) {
  const p = naPeca(mx, my);
  if (p && p.alvo === "sair") saiDaSala();
  else if (p && p.alvo !== sala.est) vaiEstacao(p.alvo);
  else vaiEstacao(sala.est + 1);
}

function teclaNaSala(k) {
  if (troca) return;
  if (k === "arrowright") vaiEstacao(sala.est + 1);
  else if (k === "arrowleft") vaiEstacao(sala.est - 1);
  else if (k.length === 1 && k >= "1" && k <= "5") vaiEstacao(parseInt(k) - 1);
  else if (k === "escape" || k === "backspace" || k === "g") saiDaSala();
  else if (k === "r" && sala.o.artista.pinta) repinta(sala.o);
  else if (k === "f") pressa = true;
  else if (k === "h") hudLigado = !hudLigado;
  else if (k === "s") saveCanvas(`coletiva-sala-${sala.o.artista.nome.split(" ").pop().toLowerCase()}-${semente}`, "png");
}

function legendasSala() {
  const o = sala.o, e = sala.est, n = ESTACOES.length;
  let t = `COLETIVA DESORGANIZADA · sala ${o.num} de ${roteiro.length}\n` +
          `${o.artista.nome.toUpperCase()} · ${e + 1}/${n} ${sala.viagem ? "indo para" : "·"} ${ESTACOES[e]}`;
  if (sobre && sobre.alvo === "sair") t += "\nclique na porta para voltar à galeria";
  else if (sobre && sobre.alvo !== e) t += `\nclique para ir até: ${ESTACOES[sobre.alvo]}`;
  else t += `\n${e + 1 < n ? "próxima: " + ESTACOES[e + 1] : "próxima: a porta, de volta à galeria"}`;
  const larga = width >= 900;
  hudObra.elt.style.maxWidth = larga ? "58vw" : "92vw";
  escreve(hudObra, hudLigado, t);
  escreve(hudInfo, hudLigado && larga,
    "clique numa parede: vai até ela · clique ou → próxima · ← anterior · 1 a 5\n" +
    "clique na porta ou ESC: volta à galeria · mouse: olhar · R repinta · H legendas · S salva");
  // os links só aparecem na parede dos slides, para não cobrir os painéis
  const links = hudLigado && e === 4;
  if (hudLinks.visivel !== links) {
    hudLinks.visivel = links;
    hudLinks.elt.style.display = links ? "" : "none";
  }
}

// Os links de verdade para os slides citados na sala (abrem em outra aba).
function mostraLinks(t) {
  const el = hudLinks.elt;
  el.replaceChildren();
  const tit = document.createElement("div");
  tit.textContent = "slides da disciplina citados nesta sala:";
  tit.style.opacity = ".7";
  el.appendChild(tit);
  for (const n of [...new Set(t.slides.map(s => s[0]))].sort((a, b) => a - b)) {
    const a = document.createElement("a");
    a.href = linkAula(n); a.target = "_blank"; a.rel = "noopener";
    a.textContent = `aula ${n} · ${AULAS[n]}`;
    a.style.cssText = "display:block;color:#f3ecdc;";
    el.appendChild(a);
  }
  hudLinks.texto = null; // para escreve() limpar quando voltar à galeria
  hudLinks.visivel = null;
}

// ------------------------------------------------- os painéis da sala
// Todos são p5.Image pintadas pelo contexto 2D, como as telas da galeria.
// setTransform(L, ...) faz uma unidade do desenho valer 1 cm da parede,
// então os tamanhos de letra abaixo estão em centímetros.

// Começa a pintar um painel: limpa e põe a escala de centímetros.
function painel(img, L, fundo) {
  const k = img.drawingContext;
  k.setTransform(1, 0, 0, 1, 0, 0);
  k.clearRect(0, 0, img.width, img.height);
  k.setTransform(L, 0, 0, L, 0, 0);
  if (fundo) { k.fillStyle = fundo; k.fillRect(0, 0, img.width / L, img.height / L); }
  k.textBaseline = "alphabetic"; k.textAlign = "left";
  return k;
}

// Escreve um texto com quebra de linha automática, em (x, y) e com largura
// larg. Trechos entre crases saem em fonte de código, na cor "realce".
// Devolve a altura ocupada. Com desenha = false só mede: é assim que os
// painéis descobrem o maior tamanho de letra que cabe.
function bloco(k, texto, x, y, larg, tam, cor, op = {}) {
  const { realce = cor, peso = "normal", fonte = SANS, entre = 1.36, desenha = true } = op;
  const normal = `${peso} ${tam}px ${fonte}`, codigo = `${tam * 0.9}px ${MONO}`;
  // as palavras; cada uma é uma lista de pedaços (normal ou código)
  const palavras = [];
  let atual = [];
  const fecha = () => { if (atual.length) palavras.push(atual); atual = []; };
  texto.split(/(`[^`]*`)/).forEach(parte => {
    if (parte.length > 1 && parte[0] === "`" && parte.endsWith("`")) {
      atual.push({ t: parte.slice(1, -1), cod: true });
      return;
    }
    parte.split(" ").forEach((w, j) => { if (j > 0) fecha(); if (w) atual.push({ t: w, cod: false }); });
  });
  fecha();
  const mede = (w) => w.reduce((s, q) => { k.font = q.cod ? codigo : normal; return s + k.measureText(q.t).width; }, 0);
  k.font = normal;
  const espaco = k.measureText(" ").width;
  // monta as linhas: cabe mais uma palavra? senão, linha nova
  const linhas = [[]];
  let usado = 0;
  for (const w of palavras) {
    const lw = mede(w), linha = linhas[linhas.length - 1];
    if (linha.length && usado + espaco + lw > larg) { linhas.push([w]); usado = lw; }
    else { usado += (linha.length ? espaco : 0) + lw; linha.push(w); }
  }
  if (desenha) linhas.forEach((linha, i) => {
    let cx = x;
    const by = y + tam + i * tam * entre;
    for (const w of linha) {
      for (const q of w) {
        k.font = q.cod ? codigo : normal;
        k.fillStyle = q.cod ? realce : cor;
        k.fillText(q.t, cx, by);
        cx += k.measureText(q.t).width;
      }
      k.font = normal;
      cx += espaco;
    }
  });
  return tam + (linhas.length - 1) * tam * entre + tam * 0.3;
}

// Procura o maior tamanho de letra (a partir de tam0) com que a função
// monta(tam, desenha) cabe na altura dada, e então desenha de verdade.
function cabe(altura, tam0, monta) {
  let tam = tam0;
  while (tam > 3 && monta(tam, false) > altura) tam *= 0.94;
  monta(tam, true);
  return tam;
}

// O rótulo de cada painel: uma tarja colorida e o nome em maiúsculas.
function rotuloPainel(k, txt, cor, x, y) {
  k.fillStyle = cor; k.fillRect(x, y, 5, 12);
  k.font = `bold 8.5px ${MONO}`; k.fillStyle = cor;
  k.fillText(txt, x + 10, y + 10);
}

const corTexto = () => mescla(pal.tinta, "#000000", 0.15);
// A cor de destaque vem da cor do território, escurecida até dar para ler
// sobre o papel (luminância abaixo de 0.4).
function corRealce(o) {
  for (let t = 0.3; t < 1; t += 0.1) {
    const c = mescla(o.cor, pal.tinta, t), [r, g, b] = corRGB(c);
    if ((0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.4) return c;
  }
  return pal.tinta;
}

// O nome do artista pintado na parede, acima da obra (fundo transparente).
function pintaTitulo(img, o) {
  const k = painel(img, 3, null), a = o.artista;
  k.textAlign = "center";
  k.font = `bold 30px ${SANS}`; k.fillStyle = rgba(pal.papel, 0.95);
  k.fillText(a.nome.toUpperCase(), 380, 34);
  k.font = `13px ${MONO}`; k.fillStyle = rgba(pal.papel, 0.7);
  k.fillText(`sala ${o.num} · ${a.marca}`, 380, 52);
  img.setModified(true);
}

// A ficha ao lado do quadro, como nos museus.
function pintaFicha(img, o, t) {
  const k = painel(img, 4, "#f7f2e6"), a = o.artista, c = corTexto();
  k.fillStyle = o.cor; k.fillRect(0, 0, 130, 4);
  cabe(140, 11, (tam, desenha) => {
    const op = (extra) => ({ desenha, ...extra });
    let y = 12;
    y += bloco(k, `SALA ${o.num} DE ${roteiro.length}`, 9, y, 112, tam * 0.62, "#777", op({ fonte: MONO })) + tam * 0.4;
    y += bloco(k, a.nome.toUpperCase(), 9, y, 112, tam * 1.15, c, op({ peso: "bold", entre: 1.1 }));
    y += bloco(k, t.quem, 9, y, 112, tam * 0.72, "#555", op()) + tam * 0.7;
    y += bloco(k, `obra de referência: ${t.obra}`, 9, y, 112, tam * 0.74, c, op()) + tam * 0.4;
    y += bloco(k, `à maneira de: ${a.marca}`, 9, y, 112, tam * 0.74, c, op()) + tam * 0.4;
    y += bloco(k, `na disciplina: ${a.aula}`, 9, y, 112, tam * 0.74, c, op()) + tam * 0.7;
    y += bloco(k, `semente ${semente} · paleta ${pal.nome}`, 9, y, 112, tam * 0.6, "#888", op({ fonte: MONO }));
    return y;
  });
  img.setModified(true);
}

// A IDEIA: uma frase grande e dois parágrafos em duas colunas.
function pintaIdeia(img, o, t) {
  const k = painel(img, 3, pal.papel), c = corTexto();
  rotuloPainel(k, "A IDEIA", corRealce(o), 22, 18);
  k.font = `9px ${MONO}`; k.fillStyle = "#777";
  k.textAlign = "right"; k.fillText(`${o.artista.nome} · ${t.obra}`, 598, 28); k.textAlign = "left";
  const yf = 42;
  const hf = cabe(110, 20, (tam, desenha) =>
    bloco(k, t.frase, 22, yf, 576, tam, c, { peso: "bold", entre: 1.18, desenha }));
  const yp = yf + bloco(k, t.frase, 22, yf, 576, hf, c, { peso: "bold", entre: 1.18, desenha: false }) + 16;
  k.fillStyle = rgba(pal.tinta, 0.25); k.fillRect(22, yp - 8, 576, 0.8);
  cabe(340 - yp - 16, 15, (tam, desenha) => max(
    bloco(k, t.ideia[0], 22, yp, 278, tam, c, { desenha, realce: corRealce(o) }),
    bloco(k, t.ideia[1] || "", 320, yp, 278, tam, c, { desenha, realce: corRealce(o) })));
  img.setModified(true);
}

// NO CÓDIGO: à esquerda fica o mecanismo ao vivo (uma peça por cima deste
// painel); à direita, o que o código faz de especial e um trecho dele.
function pintaCodigo(img, o, t) {
  const k = painel(img, 3, pal.papel), c = corTexto(), re = corRealce(o);
  rotuloPainel(k, "NO CÓDIGO", re, 15, 18);
  k.font = `italic 8.5px ${SANS}`; k.fillStyle = "#666";
  k.fillText(t.demoTitulo, 15, 46);
  // moldura do mecanismo
  k.fillStyle = rgba(pal.tinta, 0.85); k.fillRect(13, 53, 284, 274);
  if (t.etapas) t.etapas.forEach((e, j) => {   // os rótulos das etapas do Anadol
    k.fillStyle = pal.papel; k.fillRect(15, 55 + j * 90 + 70, 280, 18);
    k.font = `8px ${MONO}`; k.fillStyle = c; k.fillText(e, 18, 55 + j * 90 + 82);
  });
  // o trecho de código, numa caixa escura, no pé da coluna da direita
  const linhas = t.trecho.split("\n");
  let tc = 7.4;
  k.font = `${tc}px ${MONO}`;
  const maior = max(...linhas.map(l => k.measureText(l).width));
  if (maior > 270) tc *= 270 / maior;
  const hT = linhas.length * tc * 1.42 + 12, yT = 327 - hT;
  k.fillStyle = mescla(pal.tinta, "#000000", 0.25); k.fillRect(315, yT, 290, hT);
  k.font = `${tc}px ${MONO}`; k.fillStyle = mescla(pal.papel, "#ffffff", 0.3);
  linhas.forEach((l, i) => k.fillText(l, 325, yT + 6 + tc + i * tc * 1.42));
  // as características, em tópicos
  cabe(yT - 18 - 55, 12, (tam, desenha) => {
    let y = 55;
    for (const item of t.codigo) {
      if (desenha) { k.fillStyle = re; k.fillRect(315, y + tam * 0.45, tam * 0.45, tam * 0.45); }
      y += bloco(k, item, 315 + tam * 0.9, y, 290 - tam * 0.9, tam, c, { desenha, realce: re }) + tam * 0.55;
    }
    return y - 55;
  });
  img.setModified(true);
}

// ONDE E QUANDO: onde o artista ganhou relevância e uma linha do tempo.
function pintaQuando(img, o, t) {
  const k = painel(img, 3.2, pal.papel), c = corTexto(), re = corRealce(o);
  rotuloPainel(k, "ONDE E QUANDO", re, 18, 18);
  cabe(300 - 44 - 14, 14, (tam, desenha) => {
    let y = 44;
    y += bloco(k, t.onde, 18, y, 294, tam, c, { desenha, realce: re }) + tam * 1.1;
    const y0 = y;
    // a coluna do texto começa depois do ano mais largo
    k.font = `bold ${tam * 0.92}px ${MONO}`;
    const xt = 34 + max(...t.quando.map(q => k.measureText(q[0]).width)) + tam * 0.8;
    for (const [ano, txt] of t.quando) {
      if (desenha) {
        k.fillStyle = re; k.beginPath(); k.arc(24, y + tam * 0.55, tam * 0.32, 0, TWO_PI); k.fill();
      }
      const hAno = bloco(k, ano, 34, y, xt - 34, tam * 0.92, re, { desenha, peso: "bold", fonte: MONO });
      y += max(hAno, bloco(k, txt, xt, y, 312 - xt, tam * 0.9, c, { desenha })) + tam * 0.6;
    }
    if (desenha) { k.fillStyle = rgba(re, 0.5); k.fillRect(23.4, y0 + tam * 0.6, 1.2, y - y0 - tam * 1.6); }
    return y - 44;
  });
  img.setModified(true);
}

// NOS SLIDES: onde o assunto aparece nos slides da disciplina.
function pintaSlides(img, o, t) {
  const k = painel(img, 3.2, pal.papel), c = corTexto(), re = corRealce(o);
  rotuloPainel(k, "NOS SLIDES DA DISCIPLINA", re, 18, 18);
  cabe(300 - 44 - 26, 14, (tam, desenha) => {
    let y = 44;
    if (t.nota) y += bloco(k, t.nota, 18, y, 294, tam * 0.82, "#666", { desenha, peso: "italic" }) + tam * 0.8;
    for (const [n, titulo, porque] of t.slides) {
      y += bloco(k, `AULA ${n} · ${AULAS[n].toUpperCase()}`, 18, y, 294, tam * 0.66, re, { desenha, fonte: MONO, peso: "bold" });
      y += bloco(k, `«${titulo}»`, 18, y, 294, tam * 1.02, c, { desenha, peso: "bold", realce: c });
      y += bloco(k, porque, 18, y, 294, tam * 0.82, "#555", { desenha }) + tam * 0.75;
    }
    return y - 44;
  });
  k.font = `7px ${MONO}`; k.fillStyle = "#888";
  k.fillText("esperanc.github.io/CreativeCoding2026 · links no canto da tela", 18, 290);
  img.setModified(true);
}

function pintaSaida(img) {
  const k = painel(img, 4, "#141418");
  k.textAlign = "center"; k.font = `bold 17px ${MONO}`; k.fillStyle = "#e8e2d0";
  k.fillText("SAÍDA → GALERIA", 85, 26);
  img.setModified(true);
}

// O chão da sala é o território do artista na folha da parte 1, ampliado.
function pintaChao(img, o) {
  const k = img.drawingContext, c = o.celula;
  k.setTransform(1, 0, 0, 1, 0, 0);
  const lado = max(c.cw, c.ch) * 0.8, sw = lado * PXCM, sh = lado / (SW / SD) * PXCM;
  k.drawImage(folha.canvas, (SOBRA + c.p.x) * PXCM - sw / 2, (SOBRA + c.p.y) * PXCM - sh / 2, sw, sh,
              0, 0, img.width, img.height);
  k.fillStyle = "rgba(0,0,0,0.42)"; k.fillRect(0, 0, img.width, img.height);
  img.setModified(true);
}

// --------------------------------------------- os mecanismos, ao vivo
// Cada função desenha, num canvas W x H (em pixels), o que a obra esconde:
// a regra por trás da imagem. t = segundos desde que se entrou na sala;
// d = um objeto vazio no começo, para a função guardar o que quiser.
// (É o slide "Mostrar o mecanismo" da aula 5 levado a sério.)

function legenda(k, linhas, W, H, cor = "#333", fundo = "rgba(255,255,255,0.82)") {
  const fs = W / 40;
  k.fillStyle = fundo; k.fillRect(0, H - linhas.length * fs * 1.45 - fs * 0.6, W, H);
  k.font = `${fs}px ${MONO}`; k.fillStyle = cor; k.textBaseline = "alphabetic"; k.textAlign = "left";
  linhas.forEach((l, i) => k.fillText(l, fs * 0.7, H - (linhas.length - 1 - i) * fs * 1.45 - fs * 0.55));
}

// HOBBS: as setas do campo, as fitas crescendo e a grade de ocupação.
function demoHobbs(k, W, H, t, d) {
  const esc = 2.2 / W, passo = W * 0.012, folga = W * 0.004, Hu = H * 0.84;
  const ang = (x, y) => noise(17 + x * esc, 23 + y * esc) * TWO_PI * 2 + giro;
  if (!d.fitas || d.fitas.length > 18) { d.fitas = []; d.atual = null; d.rng = d.rng || criaRng(semente + 11); }
  const livre = (x, y, r) => d.fitas.every(f => f === d.atual ||
    f.pts.every(q => (x - q.x) ** 2 + (y - q.y) ** 2 > (r + f.r + folga) ** 2));
  for (let s = 0; s < 2; s++) {
    if (!d.atual) {
      const r = W * [0.008, 0.013, 0.022, 0.034][floor(d.rng() * 4)];
      let x, y, n = 0;
      do { x = W * (0.04 + 0.92 * d.rng()); y = Hu * (0.05 + 0.9 * d.rng()); } while (!livre(x, y, r) && ++n < 30);
      d.atual = { pts: [{ x, y }], r, cor: pal.cores[floor(pow(d.rng(), 1.8) * pal.cores.length)] };
      d.fitas.push(d.atual);
    }
    const f = d.atual, p = f.pts[f.pts.length - 1], a = ang(p.x, p.y);
    const nx = p.x + cos(a) * passo, ny = p.y + sin(a) * passo;
    const fora = nx < 0 || nx > W || ny < 0 || ny > Hu;
    if (fora || f.pts.length > 80 || !livre(nx, ny, f.r)) {
      if (!fora && f.pts.length <= 80) d.bateu = { x: nx, y: ny, t };
      if (f.pts.length < 4) d.fitas.pop();
      d.atual = null;
    } else f.pts.push({ x: nx, y: ny });
  }
  k.fillStyle = pal.papel; k.fillRect(0, 0, W, H);
  // a grade de ocupação: as células por onde já passou alguma fita pronta
  const g = W / 34;
  k.fillStyle = rgba(pal.cores[2], 0.16);
  const marcadas = new Set();
  for (const f of d.fitas) if (f !== d.atual) for (const q of f.pts) {
    const ch = floor(q.x / g) + "," + floor(q.y / g);
    if (!marcadas.has(ch)) { marcadas.add(ch); k.fillRect(floor(q.x / g) * g, floor(q.y / g) * g, g - 1, g - 1); }
  }
  // o campo de fluxo: uma seta por célula de uma grade mais larga
  const n = 15, cel = W / n;
  k.strokeStyle = rgba(pal.tinta, 0.32); k.lineWidth = 1.6;
  for (let i = 0; i < n; i++) for (let j = 0; j * cel < Hu; j++) {
    const x = (i + 0.5) * cel, y = (j + 0.5) * cel, a = ang(x, y), L = cel * 0.36;
    k.beginPath();
    k.moveTo(x - cos(a) * L, y - sin(a) * L); k.lineTo(x + cos(a) * L, y + sin(a) * L);
    k.lineTo(x + cos(a + 2.6) * L * 0.4 + cos(a) * L, y + sin(a + 2.6) * L * 0.4 + sin(a) * L);
    k.stroke();
  }
  // as fitas: contorno escuro e a cor por cima
  k.lineCap = "round"; k.lineJoin = "round";
  for (const f of d.fitas) {
    if (f.pts.length < 2) continue;
    for (const [cor, w] of [[pal.tinta, f.r * 2 + 3], [f.cor, f.r * 2]]) {
      k.strokeStyle = cor; k.lineWidth = w; k.beginPath();
      f.pts.forEach((q, i) => i ? k.lineTo(q.x, q.y) : k.moveTo(q.x, q.y));
      k.stroke();
    }
  }
  if (d.atual) {
    const q = d.atual.pts[d.atual.pts.length - 1];
    k.strokeStyle = "#e0261c"; k.lineWidth = 3;
    k.beginPath(); k.arc(q.x, q.y, d.atual.r + 7, 0, TWO_PI); k.stroke();
  }
  if (d.bateu && t - d.bateu.t < 0.9) {
    k.strokeStyle = "#e0261c"; k.lineWidth = 3;
    k.beginPath(); k.arc(d.bateu.x, d.bateu.y, 16, 0, TWO_PI); k.stroke();
    k.font = `bold ${W / 34}px ${MONO}`; k.fillStyle = "#e0261c";
    k.fillText("encostou: para", min(d.bateu.x + 20, W * 0.62), max(d.bateu.y - 14, 24));
  }
  legenda(k, ["setas: o ângulo de noise() em cada ponto",
              "azul: a grade de ocupação · vermelho: a fita crescendo"], W, H);
}

// CHERNIAK: pinos, lados e tangentes, com o trecho da vez destacado.
function demoCherniak(k, W, H, t) {
  const cx = W / 2, cy = H * 0.42, R = W * 0.3, r = W * 0.06, n = 5, pinos = [];
  for (let i = 0; i < n; i++) {
    const a = -HALF_PI + i * TWO_PI / n + 0.22 * sin(t * 0.3 + i * 1.7);
    const raio = R * (0.78 + 0.32 * noise(i * 3.1, t * 0.12));
    pinos.push({ x: cx + cos(a) * raio, y: cy + sin(a) * raio });
  }
  const base = [1, 1, -1, 1, -1], vira = floor(t / 3) % n;      // um pino troca de lado
  const lado = base.map((v, i) => (i === vira ? -v : v));
  const { sai, entra } = tangentes(pinos, r, lado);
  const pt = (p, a) => ({ x: p.x + r * cos(a), y: p.y + r * sin(a) });
  k.fillStyle = "#f6f2e9"; k.fillRect(0, 0, W, H);
  // o barbante inteiro (o mesmo desenho de barbante() na obra)
  k.beginPath();
  const p0 = pt(pinos[0], sai[0]); k.moveTo(p0.x, p0.y);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, q = pt(pinos[j], entra[j]);
    k.lineTo(q.x, q.y);
    k.arc(pinos[j].x, pinos[j].y, r, entra[j], sai[j], lado[j] > 0);
  }
  k.closePath();
  k.fillStyle = rgba(pal.cores[0], 0.28); k.fill("evenodd");
  k.strokeStyle = pal.tinta; k.lineWidth = 4; k.lineJoin = "round"; k.stroke();
  // o trecho da vez: a linha entre os centros e a tangente
  const s = floor(t / 1.4) % n, j = (s + 1) % n, A = pinos[s], B = pinos[j];
  k.setLineDash([8, 7]); k.strokeStyle = pal.cores[2]; k.lineWidth = 2.5;
  k.beginPath(); k.moveTo(A.x, A.y); k.lineTo(B.x, B.y); k.stroke();
  k.setLineDash([]);
  const p = pt(A, sai[s]), q = pt(B, entra[j]);
  k.strokeStyle = "#e0261c"; k.lineWidth = 7;
  k.beginPath(); k.moveTo(p.x, p.y); k.lineTo(q.x, q.y); k.stroke();
  // os pinos, o círculo de raio r e o lado por onde o fio passa
  const fs = W / 30;
  pinos.forEach((c, i) => {
    k.setLineDash([5, 5]); k.strokeStyle = rgba(pal.tinta, 0.45); k.lineWidth = 1.5;
    k.beginPath(); k.arc(c.x, c.y, r, 0, TWO_PI); k.stroke(); k.setLineDash([]);
    k.fillStyle = i === vira ? "#e0261c" : "#fffdf6"; k.strokeStyle = pal.tinta; k.lineWidth = 2;
    k.beginPath(); k.arc(c.x, c.y, r * 0.5, 0, TWO_PI); k.fill(); k.stroke();
    k.font = `bold ${fs}px ${MONO}`; k.fillStyle = pal.tinta; k.textAlign = "center";
    k.fillText(lado[i] > 0 ? "+" : "−", c.x, c.y + fs * 0.35);
  });
  k.textAlign = "left";
  const mesmo = lado[s] === lado[j];
  legenda(k, [`pinos ${s + 1} e ${j + 1}: ${mesmo ? "mesmo lado → tangente externa" : "lados opostos → tangente interna"}`,
              mesmo ? "sai = atan2(...) + lado · HALF_PI" : "sai = atan2(...) + lado · acos(2r / d)",
              "pino vermelho: acabou de trocar de lado"], W, H);
}

// GAMBOA NAON: o sorteio moldado (histogramas) e o raio que diminui.
function demoGamboa(k, W, H, t, d) {
  if (!d.n || d.n > 1200) { d.n = 0; d.uni = [0, 0, 0, 0, 0, 0]; d.pot = [0, 0, 0, 0, 0, 0]; d.rng = criaRng(semente + 5); }
  for (let s = 0; s < 4; s++) {
    d.uni[floor(d.rng() * 6)]++;
    d.pot[floor(pow(d.rng(), 1.8) * 6)]++;
    d.n++;
  }
  k.fillStyle = pal.papel; k.fillRect(0, 0, W, H);
  const fs = W / 36;
  k.font = `${fs}px ${MONO}`; k.fillStyle = pal.tinta;
  const histo = (lista, x0, titulo) => {
    const larg = W * 0.42, alto = H * 0.3, y0 = H * 0.08 + alto, m = max(...lista, 1);
    k.fillText(titulo, x0, H * 0.06);
    lista.forEach((v, i) => {
      const h = (v / m) * alto, bw = larg / 6;
      k.fillStyle = pal.cores[i]; k.fillRect(x0 + i * bw + 2, y0 - h, bw - 4, h);
    });
    k.fillStyle = pal.tinta; k.fillRect(x0, y0, larg, 2);
    k.fillText("cor 1 ··· cor 6", x0, y0 + fs * 1.3);
  };
  histo(d.uni, W * 0.05, "random()");
  histo(d.pot, W * 0.53, "pow(random(), 1.8)");
  // o raio de cada círculo, do primeiro (t = 0) ao último (t = 1)
  const x0 = W * 0.07, x1 = W * 0.6, yb = H * 0.76, ya = H * 0.48;
  const raio = (u) => lerp(0.2, 0.012, pow(u, 0.45));
  k.strokeStyle = pal.tinta; k.lineWidth = 3; k.beginPath();
  for (let i = 0; i <= 60; i++) {
    const u = i / 60, x = lerp(x0, x1, u), y = yb - (raio(u) / 0.2) * (yb - ya);
    i ? k.lineTo(x, y) : k.moveTo(x, y);
  }
  k.stroke();
  k.fillStyle = pal.tinta; k.fillRect(x0, yb, x1 - x0, 2);
  k.fillText("raio", x0, ya - fs * 0.5);
  k.fillText("t: 0 → 1 (ordem de pintura)", x0, yb + fs * 1.3);
  const u = (t * 0.1) % 1, rr = raio(u) / 0.2 * (W * 0.16);
  k.fillStyle = "#e0261c";
  k.beginPath(); k.arc(lerp(x0, x1, u), yb - (raio(u) / 0.2) * (yb - ya), 6, 0, TWO_PI); k.fill();
  k.fillStyle = pal.cores[floor(u * 6) % 6];
  k.beginPath(); k.arc(W * 0.8, (ya + yb) / 2, max(3, rr), 0, TWO_PI); k.fill();
  k.strokeStyle = pal.tinta; k.lineWidth = 2; k.stroke();
  legenda(k, ["a potência puxa o sorteio para o 0: as primeiras cores ganham",
              "raio = lerp(0.2, 0.012, pow(t, 0.45)): grandes primeiro"], W, H);
}

// LIEBERMAN: três ondas desenhadas do jeito normal e no modo screen.
function demoLieberman(k, W, H, t, d, o) {
  k.globalCompositeOperation = "source-over";
  k.fillStyle = "#0a0a12"; k.fillRect(0, 0, W, H);
  const fs = W / 36;
  const ondas = (y0, modo) => {
    k.globalCompositeOperation = modo;
    for (let j = 0; j < 3; j++) {
      const g = k.createLinearGradient(0, 0, W, 0);
      for (let s = 0; s <= 4; s++)
        g.addColorStop(s / 4, `hsl(${(o.matiz || 200) + j * 55 + 30 * sin(s + t * 0.3)},92%,${44 + 14 * sin(s * 1.7 - t * 0.5 + j)}%)`);
      k.strokeStyle = g; k.lineWidth = H * 0.085; k.lineCap = "round";
      k.beginPath();
      for (let x = -10; x <= W + 10; x += 6) {
        const y = y0 + H * 0.07 * sin(x * 0.011 + j * 1.3 + t * 0.9);
        x === -10 ? k.moveTo(x, y) : k.lineTo(x, y);
      }
      k.stroke();
    }
    k.globalCompositeOperation = "source-over";
  };
  ondas(H * 0.26, "source-over");
  ondas(H * 0.62, "screen");
  k.font = `${fs}px ${MONO}`; k.fillStyle = "#d8d4ea";
  k.fillText("source-over: a última onda tapa as outras", fs * 0.7, H * 0.08);
  k.fillText("screen: onde as luzes se cruzam, clareia", fs * 0.7, H * 0.44);
  legenda(k, ["y = y0 + amp · sin(x · freq + fase + t)",
              "o + t na fase faz a onda andar"], W, H, "#e8e4f4", "rgba(10,10,18,0.85)");
}

// TARBELL: a grade que guarda o ângulo de cada rachadura.
function demoTarbell(k, W, H, t, d) {
  const G = 64, cel = W / G, linhas = floor(H * 0.84 / cel);
  if (!d.grade || d.cheio > G * linhas * 0.42) {
    d.grade = new Float32Array(G * linhas).fill(NaN); d.rach = []; d.cheio = 0; d.flash = [];
    d.rng = criaRng(semente + 3 + floor(t));
    d.rach.push({ x: G / 2, y: linhas / 2, a: d.rng() * TWO_PI });
  }
  // renasce: sorteia uma célula já rachada e sai dela a 90 graus
  const nasce = (r) => {
    for (let n = 0; n < 300; n++) {
      const i = floor(d.rng() * G * linhas);
      if (!isNaN(d.grade[i])) {
        r.a = d.grade[i] + (d.rng() < 0.5 ? -1 : 1) * HALF_PI;
        r.x = (i % G) + 0.5 + cos(r.a) * 1.5; r.y = floor(i / G) + 0.5 + sin(r.a) * 1.5;
        r.vida = 0; // nos primeiros passos ainda está saindo da rachadura-mãe
        return true;
      }
    }
    return false;
  };
  for (let s = 0; s < 5; s++) for (const r of d.rach.slice()) {
    r.x += cos(r.a) * 0.3; r.y += sin(r.a) * 0.3;
    r.vida = (r.vida || 0) + 1;
    const gx = floor(r.x), gy = floor(r.y);
    const fora = gx < 0 || gy < 0 || gx >= G || gy >= linhas, id = gy * G + gx;
    const v = fora ? NaN : d.grade[id];
    if (fora || (!isNaN(v) && abs(v - r.a) > 0.09 && r.vida > 6)) {
      if (!fora) d.flash.push({ x: gx, y: gy, t });
      nasce(r);
      if (d.rach.length < 6) { const novo = {}; if (nasce(novo)) d.rach.push(novo); }
      continue;
    }
    if (isNaN(v)) { d.grade[id] = r.a; d.cheio++; }
  }
  k.fillStyle = "#f7f1e3"; k.fillRect(0, 0, W, H);
  k.strokeStyle = "rgba(0,0,0,0.06)"; k.lineWidth = 1;
  for (let i = 0; i <= G; i++) { k.beginPath(); k.moveTo(i * cel, 0); k.lineTo(i * cel, linhas * cel); k.stroke(); }
  for (let j = 0; j <= linhas; j++) { k.beginPath(); k.moveTo(0, j * cel); k.lineTo(W, j * cel); k.stroke(); }
  for (let i = 0; i < d.grade.length; i++) {
    const v = d.grade[i];
    if (isNaN(v)) continue;
    const mat = ((((v % PI) + PI) % PI) / PI) * 360; // a cor é a direção
    k.fillStyle = `hsl(${mat},60%,52%)`;
    k.fillRect((i % G) * cel, floor(i / G) * cel, cel, cel);
  }
  for (const r of d.rach) {
    k.fillStyle = pal.tinta;
    k.beginPath(); k.arc(r.x * cel, r.y * cel, cel * 0.55, 0, TWO_PI); k.fill();
  }
  d.flash = d.flash.filter(f => t - f.t < 0.45).slice(-6);
  k.strokeStyle = "#e0261c"; k.lineWidth = 3;
  for (const f of d.flash) { k.beginPath(); k.arc((f.x + 0.5) * cel, (f.y + 0.5) * cel, cel * 2.2, 0, TWO_PI); k.stroke(); }
  legenda(k, ["cada célula guarda o ângulo de quem passou (cor = direção)",
              "vermelho: bateu em outro ângulo → renasce a 90°"], W, H);
}

// REAS: à esquerda o mecanismo (os círculos), à direita o rastro.
function demoReas(k, W, H, t, d) {
  const Hu = H * 0.84, L = W / 2;
  if (!d.ag || d.quadros > 2400) {
    d.rng = criaRng(semente + 7); d.ag = []; d.quadros = 0;
    for (let i = 0; i < 13; i++)
      d.ag.push({ x: 0.15 + 0.7 * d.rng(), y: 0.15 + 0.7 * d.rng(), r: 0.07 + 0.09 * d.rng(), a: d.rng() * TWO_PI });
    d.rastro = document.createElement("canvas");
    d.rastro.width = L; d.rastro.height = Hu;
    const rc = d.rastro.getContext("2d");
    rc.fillStyle = "#ece8df"; rc.fillRect(0, 0, L, Hu);
  }
  d.quadros++;
  for (const g of d.ag) {
    g.a += (d.rng() - 0.5) * 0.16;
    g.x += cos(g.a) * 0.0035; g.y += sin(g.a) * 0.0035;
    if (g.x < 0.04 || g.x > 0.96 || g.y < 0.04 || g.y > 0.96)   // saiu: volta para o centro
      g.a = atan2(0.5 - g.y, 0.5 - g.x) + (d.rng() - 0.5) * 1.2;
  }
  const rc = d.rastro.getContext("2d");
  k.fillStyle = "#f7f4ec"; k.fillRect(0, 0, L, Hu);
  // os círculos que a obra esconde
  k.strokeStyle = rgba(pal.tinta, 0.4); k.lineWidth = 1.5;
  for (const g of d.ag) { k.beginPath(); k.arc(g.x * L, g.y * Hu, g.r * L, 0, TWO_PI); k.stroke(); }
  k.strokeStyle = "#e0261c"; k.lineWidth = 2.5;
  rc.lineWidth = 0.8;
  for (let i = 0; i < d.ag.length; i++) for (let j = i + 1; j < d.ag.length; j++) {
    const a = d.ag[i], b = d.ag[j];
    if (dist(a.x, a.y, b.x, b.y) < a.r + b.r) {
      k.beginPath(); k.moveTo(a.x * L, a.y * Hu); k.lineTo(b.x * L, b.y * Hu); k.stroke();
      rc.strokeStyle = rgba(pal.tinta, 0.07);
      rc.beginPath(); rc.moveTo(a.x * L, a.y * Hu); rc.lineTo(b.x * L, b.y * Hu); rc.stroke();
    }
  }
  k.fillStyle = pal.tinta;
  for (const g of d.ag) { k.beginPath(); k.arc(g.x * L, g.y * Hu, 3.5, 0, TWO_PI); k.fill(); }
  k.drawImage(d.rastro, L, 0);
  k.fillStyle = pal.tinta; k.fillRect(L - 1.5, 0, 3, Hu);
  legenda(k, ["esquerda: os círculos (invisíveis na obra); vermelho = se tocam",
              "direita: o rastro das linhas acumuladas"], W, H);
}

// IKEDA: a fileira que se repete, o deslocamento e os dígitos.
function demoIkeda(k, W, H, t, d) {
  if (!d.lista) {
    d.rng = criaRng(semente + 9); d.lista = [];
    let tot = 0;
    while (tot < W * 1.2) { const w = max(4, round(W * 0.06 * pow(d.rng(), 2))); d.lista.push(w); tot += w; }
    if (d.lista.length % 2) d.lista.push(4);
    d.total = d.lista.reduce((a, b) => a + b, 0); d.vel = W * 0.05;
  }
  k.fillStyle = "#060606"; k.fillRect(0, 0, W, H);
  const fs = W / 38, y0 = H * 0.13, h = H * 0.2;
  k.font = `${fs}px ${MONO}`;
  const x0 = -((((t * d.vel) % d.total) + d.total) % d.total);
  let x = x0;
  for (let i = 0; x < W; i = (i + 1) % d.lista.length) {
    const w = d.lista[i];
    if (i % 2 === 0 && x + w > 0) {
      k.fillStyle = "#f4f4f0"; k.fillRect(x, y0, w, h);
      if (w >= fs * 1.2 && x > 0) { k.fillStyle = "#8a8a86"; k.fillText(String(w), x, y0 - fs * 0.4); }
    }
    x += w;
  }
  k.fillStyle = "#cfcfca";
  k.fillText(`x0 = −(t · vel mod total) = ${x0.toFixed(0).padStart(5, " ")} px`, fs * 0.7, y0 + h + fs * 1.6);
  k.fillText(`total = ${d.total} px · vel = ${round(d.vel)} px/s`, fs * 0.7, y0 + h + fs * 3);
  // os dígitos: a mesma conta da obra, 5 trocas por segundo
  let s = "";
  for (let i = 0; i < 4; i++) {
    const v = sin(42 + i * 12.9898 + floor(t * 5 + i * 0.37) * 78.233) * 43758.5453;
    s += String(floor((v - floor(v)) * 10000)).padStart(4, "0") + "  ";
  }
  k.font = `bold ${fs * 2.1}px ${MONO}`; k.fillStyle = "#f4f4f0";
  k.fillText(s, fs * 0.7, H * 0.6);
  k.font = `${fs * 0.85}px ${MONO}`; k.fillStyle = "#8a8a86";
  k.fillText("fract(sin(s + i·12.9898 + floor(t·5)·78.233) · 43758.5453)", fs * 0.7, H * 0.66);
  k.fillStyle = "#e0261c"; k.fillRect(0, H * (0.73 + 0.03 * sin(t * 0.8)), W, 3);
  legenda(k, ["a fileira é um padrão que se repete:",
              "o tempo só desloca o começo (nada é guardado)"], W, H, "#e8e8e4", "rgba(6,6,6,0.9)");
}

// ASENDORF: uma coluna da foto, o limiar e o trecho claro sendo ordenado.
function demoAsendorf(k, W, H, t, d) {
  const N = 40, MW = 120, MH = 163;
  if (!d.px || d.comFoto !== !!foto) {
    // o modelo vivo, pequeno, num canvas só para ler os pixels
    const c = document.createElement("canvas");
    c.width = MW; c.height = MH;
    const lc = c.getContext("2d", { willReadFrequently: true });
    const antes = ctx; ctx = lc;
    modeloVivo({ cw: MW, ch: MH });
    ctx = antes;
    d.modelo = c; d.px = lc.getImageData(0, 0, MW, MH).data;
    d.comFoto = !!foto; d.col = 14; d.fase = null;
  }
  const brilho = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
  if (!d.fase) {                                  // prepara uma coluna nova
    d.celulas = [];
    for (let i = 0; i < N; i++) {
      const y = floor((i + 0.5) / N * MH), j = (y * MW + d.col) * 4;
      d.celulas.push([brilho(d.px[j], d.px[j + 1], d.px[j + 2]), d.px[j], d.px[j + 1], d.px[j + 2]]);
    }
    d.limiar = 25 + 105 * noise(d.col * 0.012, 0, 9.9);
    d.trechos = [];
    for (let i = 0; i < N;) {
      while (i < N && d.celulas[i][0] < d.limiar) i++;
      const i0 = i;
      while (i < N && d.celulas[i][0] >= d.limiar) i++;
      if (i - i0 >= 2) d.trechos.push([i0, i]);
    }
    d.fase = "mostra"; d.tf = t;
  }
  if (d.fase === "mostra" && t - d.tf > 1.4) d.fase = "ordena";
  if (d.fase === "ordena") {
    // uma troca de vizinhos fora de ordem por vez: dá para ver o sort andando
    let trocou = 0;
    for (const [a, b] of d.trechos) for (let i = a; i < b - 1 && trocou < 2; i++)
      if (d.celulas[i][0] > d.celulas[i + 1][0]) {
        [d.celulas[i], d.celulas[i + 1]] = [d.celulas[i + 1], d.celulas[i]]; trocou++;
      }
    if (!trocou) { d.fase = "pronto"; d.tf = t; }
  }
  if (d.fase === "pronto" && t - d.tf > 2) { d.col = (d.col + 23) % MW; d.fase = null; }
  k.fillStyle = "#16161a"; k.fillRect(0, 0, W, H);
  const fs = W / 38, Hu = H * 0.8, ch = Hu / N, top = H * 0.04;
  // a foto inteira, pequena, com a coluna marcada
  const tw = W * 0.3, th = tw * MH / MW;
  k.drawImage(d.modelo, W * 0.03, top, tw, th);
  k.fillStyle = "#e0261c"; k.fillRect(W * 0.03 + (d.col + 0.5) / MW * tw - 1.5, top, 3, th);
  k.font = `${fs}px ${MONO}`; k.fillStyle = "#cfcfca";
  k.fillText(`coluna x = ${d.col}`, W * 0.03, top + th + fs * 1.5);
  k.fillText(d.fase === "mostra" ? "lendo..." : d.fase === "ordena" ? "ordenando..." : "pronta", W * 0.03, top + th + fs * 3);
  // a coluna ampliada e o brilho de cada pixel
  const xc = W * 0.38, cw = W * 0.12, xb = W * 0.53, bw = W * 0.42;
  d.celulas.forEach((c, i) => {
    k.fillStyle = `rgb(${c[1]},${c[2]},${c[3]})`; k.fillRect(xc, top + i * ch, cw, ch - 1);
    k.fillStyle = c[0] >= d.limiar ? "#d9d4c4" : "#55534e";
    k.fillRect(xb, top + i * ch + ch * 0.2, (c[0] / 255) * bw, ch * 0.6);
  });
  k.strokeStyle = pal.cores[0]; k.lineWidth = 3;
  for (const [a, b] of d.trechos) k.strokeRect(xc - 4, top + a * ch, cw + 8, (b - a) * ch);
  const xl = xb + (d.limiar / 255) * bw;
  k.setLineDash([6, 5]); k.strokeStyle = "#e0261c"; k.lineWidth = 2;
  k.beginPath(); k.moveTo(xl, top); k.lineTo(xl, top + Hu); k.stroke(); k.setLineDash([]);
  k.fillStyle = "#e0261c"; k.fillText(`limiar ${round(d.limiar)}`, min(xl + 6, W - fs * 7), top + fs);
  legenda(k, ["moldura: trechos acima do limiar de brilho",
              "cada trecho é ordenado do escuro para o claro"], W, H, "#e8e8e4", "rgba(22,22,26,0.92)");
}
