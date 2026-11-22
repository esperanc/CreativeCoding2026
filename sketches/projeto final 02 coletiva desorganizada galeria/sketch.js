// =====================================================================
//  COLETIVA DESORGANIZADA: A GALERIA  —  projeto final, parte 2
//  Victor Hugo Figueiredo Pereira da Silva — Programação Criativa 2026
// ---------------------------------------------------------------------
//  Na parte 1 a exposição não coube nas paredes. Na parte 2 eu tirei as
//  paredes: as obras ficam em CAVALETES DE VIDRO espalhados por um salão,
//  como os da Lina Bo Bardi no MASP, e a câmera VIAJA de obra em obra.
//
//  O que veio da parte 1:
//    - a folha rasgada em territórios (Mitchell + Voronoi + noise) virou
//      o PISO do salão: cada cavalete fica em pé no seu território;
//    - os sete artistas continuam pintando ao vivo, agora cada um na sua
//      tela (que vira textura de um plano 3D).
//  O que é novo:
//    - o salão em WEBGL: câmera, perspectiva, textura, luz, transparência
//      e reflexo no chão;
//    - Refik Anadol, pintado por um SHADER (fbm com domain warping);
//    - Kim Asendorf, que ordena os PIXELS de uma foto vinda por URL;
//    - o título em TIPOGRAFIA: os pontos do textToPoints viram confete
//      suspenso que só forma as letras para quem olha da entrada;
//    - a visita guiada: a câmera para em cada obra e mostra de quem é.
//
//  Cada obra explora uma parte da disciplina (veja ARTISTAS, logo abaixo).
//
//  Teclas: clique ou → = próxima obra | ← = anterior | 1 a 9 = ir à obra
//          ESPAÇO = pausa | V = planta do salão | mouse = olhar em volta
//          R = repintar a obra | F = terminar as pinturas | N = nova
//          exposição | D = nível de desordem | H = legendas | S = PNG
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
    aula: "aulas 2 e 3: seno, cor e mistura aditiva", w: 230, h: 145,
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
let hudObra, hudInfo, hudLigado = true;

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
                x: c.x, z: c.z, ang: c.ang, tomba: c.tomba, credito: 0, extra: "" };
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
function pintar(dt) {
  let falta = false;
  for (const o of obras) {
    const a = o.artista, frente = o === daVez;
    if (a.shader) continue;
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
function texturas() {
  const foco = (height / 2) / tan(FOV / 2) * pixelDensity();
  for (const o of obras) {
    o.d = dist(cam.x, cam.y, cam.z, o.x, -OLHO, o.z);
    if (!o.tela) continue;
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

function* barbante(pinos, r, preencher) {
  const k = pinos.length;
  const lado = pinos.map(() => (sorteia() < 0.5 ? 1 : -1)); // por onde passa
  const sai = [], entra = []; // ângulos de saída e de chegada em cada pino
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
  vec2 q, r;
  float h = relevo(p, q, r);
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
  // o mouse vira a cabeça (só depois de ter se mexido dentro da janela)
  const mx = mexeu ? constrain(mouseX / width - 0.5, -0.5, 0.5) : 0;
  const my = mexeu ? constrain(mouseY / height - 0.5, -0.5, 0.5) : 0;
  const quanto = modo === "aerea" ? 0.3 : 1;
  olhar.yaw = lerp(olhar.yaw, mx * 0.9 * quanto, 0.07);
  olhar.pitch = lerp(olhar.pitch, -my * 0.5 * quanto, 0.07);
  cam = { ...base, yaw: base.yaw + olhar.yaw, pitch: base.pitch + olhar.pitch };
}

// ----------------------------------------------------------------- draw

function draw() {
  const dt = min(0.05, deltaTime / 1000);
  visita(dt);
  pintar(dt);
  texturas();
  cena();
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
  const ordem = obras.slice().sort((a, b) => a.d - b.d);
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
    shader(pigmento);
    pigmento.setUniform("uTempo", millis() / 1000);
    pigmento.setUniform("uSemente", (semente % 97) * 1.37);
    pigmento.setUniform("uProporcao", o.w / o.h);
    pigmento.setUniform("uAlfa", alfa);
    pigmento.setUniform("uFundo", corRGB(pal.tinta).map(v => v / 255));
    for (let i = 0; i < 3; i++)
      pigmento.setUniform("uCor" + i, corRGB(pal.cores[i]).map(v => v / 255));
    plane(o.w, o.h);
    resetShader();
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
}

// Mostra (ou esconde) um bloco de legenda; só mexe no HTML quando muda.
function escreve(bloco, visivel, texto) {
  if (bloco.texto !== texto) { bloco.texto = texto; bloco.elt.textContent = texto; }
  if (bloco.visivel !== visivel) { bloco.visivel = visivel; bloco.elt.style.display = visivel ? "" : "none"; }
}

// A legenda é texto comum do HTML, por cima do canvas.
function legendas() {
  const n = roteiro.length, niveis = ["arrumado", "desorganizado", "caos"];
  let t = "COLETIVA DESORGANIZADA · a galeria\n";
  if (modo === "aerea" || (modo === "viagem" && depois === "aerea")) {
    t += "planta do salão\na folha rasgada da parte 1 virou o piso";
  } else if (passo < 0) {
    t += "projeto final, parte 2 · nove obras, cada uma com uma parte da disciplina\n" +
         "a visita já vai começar (clique para ir à primeira obra)";
  } else if (passo >= n) {
    t += "fim da visita\nda entrada, o confete volta a formar o título";
  } else {
    const a = daVez.artista;
    t += `${passo + 1}/${n} · ${modo === "viagem" ? "a caminho de" : "à maneira de"} ` +
         `${a.nome.toUpperCase()}\n${a.marca} · ${a.aula}${daVez.extra}`;
  }
  if (pausa) t += "  [pausa]";
  const resumo = `semente ${semente} · paleta ${pal.nome} · ${niveis[nivel]}`;
  // em janela estreita não cabem dois blocos: fica só o da esquerda
  const larga = width >= 900;
  if (!larga) t += "\n" + resumo;
  hudObra.elt.style.maxWidth = larga ? "58vw" : "92vw";
  escreve(hudObra, hudLigado, t);
  escreve(hudInfo, hudLigado && larga, resumo +
    "\nclique ou → próxima · ← anterior · 1 a 9 · espaço pausa · V planta" +
    "\nR repinta · F termina · N nova · D desordem · H legendas · S salva");
}

// --------------------------------------------------------------- controles

function novaExposicao() {
  semente = floor(Math.random() * 100000);
  montar();
}

function mouseMoved() { mexeu = true; }
function mouseDragged() { mexeu = true; }

// Próxima obra; depois da última, de volta à entrada; e, da entrada, uma
// exposição nova.
function avanca() {
  if (modo === "fim") novaExposicao();
  else irPara(passo + 1);
}

function mousePressed() { avanca(); }

function keyPressed() {
  const k = key.toLowerCase();
  if (k === "arrowright") avanca();
  else if (k === "arrowleft") irPara(passo - 1);
  else if (k.length === 1 && k >= "1" && k <= "9") irPara(parseInt(k) - 1);
  else if (k === " ") pausa = !pausa;
  else if (k === "v") {
    // vista aérea: sobe para ver a planta; de novo, volta para onde estava
    if (modo === "aerea" || (modo === "viagem" && depois === "aerea")) {
      if (passo < 0) viaja({ ...ENTRADA }, "abertura");
      else if (passo >= roteiro.length) viaja({ ...ENTRADA }, "fim");
      else viaja(poseObra(daVez, 0), "parada");
    } else viaja(poseAerea(), "aerea");
  }
  else if (k === "r" && daVez && daVez.artista.pinta) {
    entra(daVez);                       // repinta a obra da vez, do começo
    daVez.gen = daVez.artista.pinta(daVez.area);
    daVez.gen.next();
    daVez.credito = 0;
    daVez.sujo = daVez.sujoMini = true;
  }
  else if (k === "f") pressa = true;
  else if (k === "n") novaExposicao();
  else if (k === "d") { nivel = (nivel + 1) % 3; montar(); }
  else if (k === "h") hudLigado = !hudLigado;
  else if (k === "s") saveCanvas(`coletiva-galeria-${semente}`, "png");
  if (k === " " || k.startsWith("arrow")) return false; // não deixa a página rolar
}
