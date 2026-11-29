// Laços — música para fitas que não terminam (entrega final)
// João Galetti, com o auxílio de Claude (Anthropic)
//
// Cada faixa do gravador lê um laço de fita magnética que dá a volta em
// pedestais espalhados pela sala. Numa fita, tempo é distância: o comprimento
// do laço é o seu período. As notas são marcas de lápis de cera coladas à
// fita; o comprimento da marca é a duração da nota.
//
//   · seis ferramentas (mão, lápis, borracha, tesoura, gancho e microfone)
//     para mover pedestais, escrever, apagar, emendar ao contrário, laçar a
//     fita (com nós) e gravar a própria voz;
//   · um painel por faixa: nome, timbre, oitava, volume e cada nota;
//   · uma mesa de tracks: grava o que os laços tocam, toca de volta e baixa
//     em .wav;
//   · sessões salvas no navegador e cinco peças escritas para laços
//     (Pachelbel, Beethoven, Gilberto Gil, Pink Floyd e Gravity Falls).
// O som é sintetizado com Web Audio (nativo do navegador).

"use strict";

// ===================== paleta, escalas e timbres =====================
const PISO = [233, 229, 221];
const FITA = [74, 46, 29];
const FITA_CLARA = [128, 88, 58];
const CARVAO = [31, 29, 27];
const GIZ = ["#f2c14e", "#f4efe4", "#ee6a4f", "#7cc6e8", "#96d48e", "#f29bb5", "#f5a35a", "#b9a3e3"];
const NOTAS_SUST = ["Dó", "Dó♯", "Ré", "Ré♯", "Mi", "Fá", "Fá♯", "Sol", "Sol♯", "Lá", "Lá♯", "Si"];
const NOTAS_BEM = ["Dó", "Ré♭", "Ré", "Mi♭", "Mi", "Fá", "Sol♭", "Sol", "Lá♭", "Lá", "Si♭", "Si"];
const ESCALAS = [
  { nome: "aeroporto", notas: [53, 56, 60, 61, 63, 65, 68, 72] },   // Fá, Láb, Dó, Réb, Mib…
  { nome: "lídio", notas: [50, 54, 57, 59, 62, 64, 66, 69, 71] },
  { nome: "pentatônica", notas: [48, 50, 52, 55, 57, 60, 62, 64, 67] },
  { nome: "dórico", notas: [50, 53, 55, 57, 60, 62, 64, 65, 69] },
  { nome: "mixolídio", notas: [52, 55, 57, 59, 62, 64, 66, 69, 71] },
  { nome: "ré maior", notas: [57, 59, 61, 62, 64, 66, 67, 69, 71, 73], acaso: false },
  { nome: "lá menor", notas: [57, 59, 60, 62, 64, 65, 68, 69, 71, 72], acaso: false },
  { nome: "sol mixolídio", notas: [55, 57, 59, 60, 62, 64, 65, 67, 69, 71], acaso: false },
  { nome: "mi dórico", notas: [52, 54, 55, 57, 59, 61, 62, 64, 66, 67], acaso: false },
  { nome: "ré menor", notas: [50, 52, 53, 55, 57, 58, 60, 61, 62, 64, 65], acaso: false, grafia: { 1: "Dó♯" } },   // a sensível
  { nome: "fá♯ menor", notas: [54, 56, 57, 59, 61, 62, 64, 66, 68, 69], acaso: false },
  { nome: "mi maior", notas: [52, 54, 56, 57, 59, 61, 62, 63, 64, 66, 68], acaso: false },
  { nome: "cromática", notas: [55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66], acaso: false },
];
const FORMANTES = {
  a: [[800, 9, 1], [1150, 11, 0.55], [2900, 22, 0.28], [3900, 26, 0.1]],
  e: [[400, 7, 1], [1700, 14, 0.42], [2600, 20, 0.25], [3500, 24, 0.1]],
  i: [[300, 6, 1], [2200, 16, 0.26], [3000, 22, 0.2], [3700, 26, 0.08]],
  o: [[450, 7, 1], [800, 10, 0.5], [2830, 22, 0.18], [3800, 26, 0.07]],
  u: [[325, 6, 1], [700, 9, 0.35], [2530, 20, 0.12], [3500, 24, 0.05]],
};
// "sust": a marca é a duração da nota; "ataque": a marca é só o ataque (um X)
const TIMBRES = {
  voz: { nome: "voz", fam: "sust", dica: "voz cantando uma vogal · notas longas" },
  sopro: { nome: "sopro", fam: "sust", dica: "flauta: senoides e ar · notas longas" },
  orgao: { nome: "órgão", fam: "sust", dica: "órgão de registros com tremolo · notas longas" },
  piano: { nome: "piano", fam: "ataque", dica: "piano: parciais que se apagam · as marcas viram ataques (X)" },
  sino: { nome: "sino", fam: "ataque", dica: "sino de parciais inarmônicas · as marcas viram ataques (X)" },
  corda: { nome: "corda", fam: "ataque", dica: "corda dedilhada (Karplus-Strong) · as marcas viram ataques (X)" },
};
const ORDEM_TIMBRES = ["voz", "sopro", "orgao", "piano", "sino", "corda"];
const PARC = {
  piano: { p: [[1, 1, 6], [2, 0.42, 3.6], [3, 0.2, 2.2], [4.02, 0.11, 1.4], [5.05, 0.06, 0.9], [6.1, 0.035, 0.6]], ganho: 0.42, martelo: true, ataque: 0.005 },
  sino: { p: [[0.56, 0.45, 10], [1, 1, 7], [1.19, 0.45, 5], [1.71, 0.35, 3.5], [2, 0.4, 3.2], [2.74, 0.28, 2.2], [3, 0.2, 1.8], [3.76, 0.15, 1.3], [4.07, 0.12, 1.1]], ganho: 0.2, martelo: false, ataque: 0.002 },
};
const FONTE = "IBM Plex Mono";
const FONTE_T = "IBM Plex Sans Condensed";
const FONTE_M = "Caveat";

const FERRAMENTAS = [
  { id: "mao", nome: "mão", tecla: "M", dica: "arraste os pedestais · clique numa fita: liga ou desliga a faixa · duplo clique: põe ou tira um pedestal" },
  { id: "lapis", nome: "lápis", tecla: "L", dica: "segure sobre uma fita: quanto mais tempo, mais longa a nota" },
  { id: "borracha", nome: "borracha", tecla: "B", dica: "esfregue sobre as marcas para apagá-las" },
  { id: "tesoura", nome: "tesoura", tecla: "T", dica: "arraste ao longo de uma fita: o trecho volta emendado ao contrário" },
  { id: "gancho", nome: "gancho", tecla: "G", dica: "puxe uma fita até um pedestal: engancha · de novo: dá um nó · de novo: solta" },
  { id: "voz", nome: "microfone", tecla: "V", dica: "segure sobre uma fita e cante: a voz fica gravada nela" },
];
const CAUDA = 2.6;          // segundos de "cauda" de um ataque tocado ao contrário
const DUR_MIN_VOZ = 1.2;    // menor nota sustentada escrita a lápis (s)
const MAX_FAIXAS = 8;

// ===================== aleatoriedade =====================
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = mulberry32(1);
const rr = (a, b) => a + (b - a) * R();
const ri = (a, b) => Math.floor(rr(a, b + 1));
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const modulo = (a, n) => ((a % n) + n) % n;
const difCircular = (d, n) => modulo(d + n / 2, n) - n / 2;
const fmtTempo = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");

// ===================== estado =====================
let semente = 1;
let sessao = null;          // { escala, transp, pinos, lacos, preset, nome }
let L = {};                 // layout
let vBase = 36;             // px por segundo de fita a 19 cm/s
let k = 0, semitons = 0, parado = false;
let tempoFita = 0;          // segundos de música
let relogioReal = 0;
let partitura = [];
let arrastando = -1, pinoHover = -1, guardouArraste = false;
let au = null;
let gChao = null;
let ferramenta = "mao";
let notaLapis = -1;         // índice na escala; -1 = acaso
let gesto = null;
let gravacao = null;        // gravação do microfone numa fita
let mic = null;
let historico = [];
let particulas = [];
let aviso = null;
let hoverLaco = -1;
let proxId = 1;
let ficha = null;           // { id, marca }: painel de edição de uma faixa
let menuSessoes = false;
let sessoesSalvas = [];
let confirmacao = null;
let ui = [];                // botões desenhados neste quadro
let dicaUI = { chave: "", t: 0 };
let banco = null;           // IndexedDB
const mesa = { tracks: [], gravando: false, fechando: false, rol: 0, ang: 0, blocosL: [], blocosR: [], n: 0, picos: [], frame0: 0, t0: 0 };

// ===================== p5 =====================
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(Math.min(2, displayDensity()));
  const qs = new URLSearchParams(window.location.search);
  if (PRESETS[qs.get("sessao")]) carregarPreset(qs.get("sessao"));
  else {
    const q = qs.get("seed");
    novaSessao(q !== null ? parseInt(q, 10) || 1 : Math.floor(Math.random() * 99999) + 1);
  }
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('400 22px "' + FONTE_M + '"'),
      document.fonts.load('700 22px "' + FONTE_T + '"'),
      document.fonts.load('400 12px "' + FONTE + '"'),
    ]).then(() => desenharChao()).catch(() => {});
  }
  abrirBanco().then((db) => { banco = db; carregarTracks(); carregarListaSessoes(); });
}

let esperaResize = null;
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  recalcular();
  desenharChao();
  // uma sessão especial intacta é remontada para a sala nova (quando a
  // janela para de mudar de tamanho)
  if (sessao.preset && !sessao.modificado) {
    clearTimeout(esperaResize);
    esperaResize = setTimeout(() => { if (sessao.preset && !sessao.modificado) { carregarPreset(sessao.preset); if (au) sincronizarPreset(); desenharChao(); } }, 250);
  }
}

function draw() {
  const dt = Math.min(0.1, deltaTime / 1000);
  relogioReal += dt;
  // a fita só corre com o gravador ligado (o primeiro clique liga o som)
  const solta = au && !parado;
  const alvo = solta ? Math.pow(2, semitons / 12) : 0;
  const tau = !solta ? 0.32 : (k < 0.3 ? 0.45 : 0.25);
  k += (alvo - k) * (1 - Math.exp(-dt / tau));
  if (!solta && k < 0.004) k = 0;
  tempoFita += dt * k;
  if (au) atualizarAudio();
  // entradas programadas (as vozes do cânone entram uma a uma)
  for (const l of sessao.lacos) {
    if (l.entraEm !== undefined && au && tempoFita >= l.entraEm) {
      l.entraEm = undefined;
      // (a saída programada continua valendo)
      if (l.mudo) { l.mudo = false; calarLaco(l); }
      if (l.nome) avisar("entra " + l.nome);
    }
    if (l.saiEm !== undefined && au && tempoFita >= l.saiEm) {
      l.saiEm = undefined;
      if (!l.mudo) { l.mudo = true; calarLaco(l); }
      if (l.nome) avisar("sai " + l.nome);
    }
  }
  for (const l of sessao.lacos) avancar(l, dt);
  if (gravacao) atualizarGravacao();
  if (gesto) atualizarGesto();

  if (editorNome && (!ficha || ficha.id !== editorNome.l.id)) fecharEditorNome(true);
  const sobUI = uiSob(mouseX, mouseY);
  ui = [];
  const livre = !gesto && !gravacao && !sobUI && arrastando < 0 && !(ferramenta === "mao" && pinoHover >= 0);
  hoverLaco = livre && naSala(mouseX, mouseY, 30) ? lacoSob(mouseX, mouseY, ferramenta === "mao" ? 7 : 12) : -1;

  image(gChao, 0, 0, width, height);
  desenharPartitura();
  desenharPinosBase();
  desenharGravador();
  for (const l of sessao.lacos) desenharSombra(l);
  for (const l of sessao.lacos) desenharFita(l);
  desenharTrama();
  for (const l of sessao.lacos) desenharRolos(l);
  desenharPinosTopo();
  desenharGesto();
  desenharParticulas(dt);
  desenharCabecalho();
  desenharAviso();
  desenharFicha();
  desenharMenuSessoes();
  desenharAjuda();
  if (!au) desenharConvite();
  desenharDicaUI(dt);
  desenharCursor();
}

// =====================================================================
//                         SESSÃO E GEOMETRIA
// =====================================================================
function nCanais() { return limitar(Math.floor((width - 480) / 140), 3, 7); }
function maxCanais() { return limitar(Math.floor((width - 40 - 244 - 8 - 48 - 152) / 92), 1, MAX_FAIXAS); }

function calcularLayout() {
  const W = width, H = height;
  // em telas baixas, a partitura e o gravador encolhem um pouco para a sala caber
  L.hs = limitar(H * 0.12 - Math.max(0, 720 - H) * 0.1, 56, 112);
  L.hd = limitar(H * 0.24, 166, 205);
  L.n = sessao ? sessao.lacos.length : nCanais();
  L.tw = 152;                                     // bandeja de ferramentas
  L.mw = 244;                                     // mesa de gravação
  L.addW = L.n < maxCanais() ? 48 : 0;            // espaço para "+ faixa"
  L.cw = Math.min(165, (W - 40 - L.mw - 8 - L.addW - L.tw) / L.n);
  const dw = L.mw + 8 + L.n * L.cw + L.addW + L.tw;
  L.deck = { x: (W - dw) / 2, y: H - L.hd, w: dw, h: L.hd };
  L.mesa = { x: L.deck.x + 14, y: L.deck.y + 12, w: L.mw - 22, h: L.hd - 22 };
  L.c0 = L.deck.x + L.mw + 8;
  L.add = { x: L.c0 + L.n * L.cw, y: L.deck.y + 30, w: L.addW, h: L.hd - 46 };
  L.bandeja = { x: L.c0 + L.n * L.cw + L.addW + 8, y: L.deck.y + 14, w: L.tw - 22, h: L.hd - 26 };
  L.sala = { x0: 50, y0: L.hs + 116, x1: W - 50, y1: H - L.hd - 36 };
  // a grade dos pedestais: as colunas caem sobre as cabeças de leitura e no
  // meio entre duas cabeças (a meia faixa); as linhas sobem a partir do chão
  // logo acima do gravador, com o passo mais perto de uma célula quadrada
  const S = L.sala;
  L.gx = L.cw / 2;
  L.passoC = L.gx >= 56 ? 1 : 2;
  L.gxBase = L.c0 + L.cw / 2;
  L.cMin = Math.ceil((S.x0 - L.gxBase) / L.gx);
  L.cMax = Math.floor((S.x1 - L.gxBase) / L.gx);
  L.nr = Math.max(3, Math.floor((S.y1 - S.y0) / limitar(L.gx * 0.95, 60, 96)) + 1);
  L.gy = (S.y1 - S.y0) / (L.nr - 1);
  // a fita corre a 19 cm/s; algumas sessões usam a velocidade de estúdio, 38 cm/s
  vBase = ((L.sala.y1 - L.sala.y0) + 0.3 * (L.sala.x1 - L.sala.x0)) / 26 * ((sessao && sessao.cms) || 19) / 19;
}

function recalcular() {
  sessao.lacos.forEach((l, i) => { l.i = i; });
  calcularLayout();
  sessao.lacos.forEach(regeometria);
  if (gChao && L.chaoChave !== L.gx + "," + L.gxBase + "," + L.nr + "," + sessao.lacos.length) desenharChao();
}

function novoLaco(i, cor, timbre) {
  return { id: proxId++, i, cor, timbre, vogal: "a", vol: 1, oitava: 0, pinos: [], voltas: [], segs: [], emendas: [0], o: 0, mudo: false, nivel: 0 };
}

// Uma sessão ao acaso: cada faixa ganha um caminho desenhado na grade a
// partir da própria cabeça (torre, oito, bandeira, trança ou zigue-zague),
// às vezes com uma volta num pedestal, escolhido entre muitos sorteados
// pelo período e por quanto ele se entrelaça com as fitas que já existem.
function novaSessao(sd) {
  semente = sd;
  R = mulberry32(sd * 9973 + 7);
  sessao = null;
  calcularLayout();
  const escala = pick(ESCALAS.filter((e) => e.acaso !== false));
  const transp = ri(-2, 3);
  sessao = { escala, transp, pinos: [], lacos: [], preset: null, nome: "acaso nº " + sd };
  const notas = notasEscala();
  const fams = [];
  for (let i = 0; i < L.n; i++) fams.push(i % 3 === 2 ? "ataque" : "sust");
  for (let i = fams.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [fams[i], fams[j]] = [fams[j], fams[i]]; }
  const periodos = [];
  for (let i = 0; i < L.n; i++) {
    const timbre = fams[i] === "ataque" ? (R() < 0.25 ? "sino" : "piano") : (R() < 0.2 ? "sopro" : "voz");
    const l = novoLaco(i, GIZ[i % GIZ.length], timbre);
    l.vogal = pick(["a", "a", "o", "u", "e"]);
    sessao.lacos.push(l);
    escolherCaminho(l, periodos);
    periodos.push(l.comp / vBase);
    const nSeg = fams[i] === "ataque" ? ri(2, 3) : ri(1, 2);
    const ocup = [];
    for (let s = 0; s < nSeg; s++) {
      const dur = fams[i] === "ataque" ? 0.45 : rr(2.6, 6.5);
      const len = dur * vBase;
      let m0 = 0, ok = false;
      for (let t = 0; t < 60 && !ok; t++) {
        m0 = rr(0, l.comp - len - 10);
        ok = ocup.every(([a, b]) => m0 + len + vBase * 1.5 < a || m0 > b + vBase * 1.5);
      }
      if (!ok) continue;
      ocup.push([m0, m0 + len]);
      let midi = pick(notas);
      if (fams[i] === "ataque") midi += 12;
      else if (R() < 0.25) midi -= 12;
      l.segs.push(novaMarca(fams[i], m0, len, midi));
    }
    l.o = rr(0, l.comp);
  }
  depoisDeCarregar();
  try { history.replaceState(null, "", "?seed=" + sd); } catch (e) { /* file:// */ }
}

// formas de caminho, em células relativas à coluna da própria cabeça
// (dc em meias faixas, r em linhas a partir do chão)
function caminhoAoAcaso() {
  const top = L.nr - 1, rA = () => ri(1, top);
  const v = () => R() < 0.22;
  const forma = pick(["torre", "torre", "oito", "oito", "bandeira", "tranca", "tranca", "zigue"]);
  if (forma === "torre") return [[0, rA(), v()]];
  if (forma === "oito") {
    const d = pick([1, 1, 2]), r1 = ri(1, Math.max(1, top - 1)), r2 = ri(r1, top);
    return [[-d, r1, false], [d, r2, v()]];
  }
  if (forma === "bandeira") { const r = rA(), d = pick([-2, 2, -4, 4]); return R() < 0.5 ? [[0, r, false], [d, r, v()]] : [[d, r, v()], [0, r, false]]; }
  if (forma === "tranca") return [[pick([-2, 2, -3, 3]), rA(), v()]];
  const r1 = ri(0, Math.max(0, top - 2));
  return [[1, r1, false], [-1, Math.min(top, r1 + 1), false], [1, Math.min(top, r1 + 2), v()]];
}

function escolherCaminho(l, periodos) {
  const ps = sessao.pinos, c0 = 2 * l.i;
  let melhor = null, melhorS = -1e9;
  for (let tent = 0; tent < 70; tent++) {
    const forma = caminhoAoAcaso();
    const n0 = ps.length, ids = [], voltas = [];
    let fora = false;
    for (const [dc, r, v] of forma) {
      let c = c0 + dc;
      if (L.passoC > 1 && c % 2) c += dc > 0 ? 1 : -1;
      if (c < L.cMin || c > L.cMax) { fora = true; break; }
      let j = ps.findIndex((p) => p.c === c && p.r === r);
      if (j < 0) { ps.push({ c, r, rot: rr(0, Math.PI * 2) }); j = ps.length - 1; }
      if (ids.includes(j)) { fora = true; break; }
      ids.push(j); if (v) voltas.push(j);
    }
    if (fora) { ps.length = n0; continue; }
    l.pinos = ids; l.voltas = voltas;
    geometria(l);
    const T = l.comp / vBase;
    let sc = R() * 2;
    if (T < 14 || T > 46) sc -= 20;
    for (let j = 0; j < ps.length; j++) {
      if (ids.includes(j)) continue;
      const [px, py] = posPino(ps[j]);
      for (let t = 0; t < l.pts.length; t += 3) if (Math.hypot(l.pts[t][0] - px, l.pts[t][1] - py) < 18) { sc -= 4; break; }
    }
    let cruz = 0;
    for (const o of sessao.lacos) if (o !== l && o.pts) cruz += cruzamentos(l, o).length;
    sc += Math.min(cruz, 4) * 0.9 + voltas.length * 0.4;
    for (const p of periodos) {
      if (Math.abs(T - p) < 1) sc -= 4;
      const q = T / p;
      for (const z of [1, 2, 0.5, 1.5, 2 / 3, 3, 1 / 3]) if (Math.abs(q - z) < 0.04) sc -= 3;
    }
    if (sc > melhorS) melhorS = sc, melhor = { ids, voltas, pinos: ps.slice(n0).map((p) => ({ ...p })) , n0 };
    ps.length = n0;
  }
  if (!melhor) {
    ps.push({ c: limitar(c0, L.cMin, L.cMax), r: Math.floor(L.nr / 2), rot: 0 });
    melhor = { ids: [ps.length - 1], voltas: [], pinos: [], n0: ps.length };
  }
  ps.push(...melhor.pinos);
  l.pinos = melhor.ids; l.voltas = melhor.voltas;
  geometria(l);
}

// ===================== cruzamentos e a trama =====================
function cortar(p, p2, q, q2) {
  const rx = p2[0] - p[0], ry = p2[1] - p[1], sx = q2[0] - q[0], sy = q2[1] - q[1];
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const qx = q[0] - p[0], qy = q[1] - p[1];
  const t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
  if (t < 0 || t >= 1 || u < 0 || u >= 1) return null;
  return [p[0] + t * rx, p[1] + t * ry, t];
}
function blocosDe(l) {
  if (l._blocosDe === l.pts) return l._blocos;
  const B = [], n = l.pts.length, T = 12;
  for (let i = 0; i < n; i += T) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let k = i; k <= Math.min(i + T, n); k++) {
      const p = l.pts[k % n];
      x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
    }
    B.push({ i, f: Math.min(i + T, n), x0, y0, x1, y1 });
  }
  l._blocos = B; l._blocosDe = l.pts;
  return B;
}
function cruzamentos(a, b) {
  const out = [], na = a.pts.length, nb = b.pts.length;
  const Bb = blocosDe(b);
  for (const p of blocosDe(a)) for (const q of Bb) {
    if (p.x1 < q.x0 || q.x1 < p.x0 || p.y1 < q.y0 || q.y1 < p.y0) continue;
    for (let i = p.i; i < p.f; i++) {
      const a0 = a.pts[i], a1 = a.pts[(i + 1) % na];
      for (let j = q.i; j < q.f; j++) {
        const h = cortar(a0, a1, b.pts[j], b.pts[(j + 1) % nb]);
        if (h && !out.some((o) => Math.abs(o.x - h[0]) + Math.abs(o.y - h[1]) < 14)) out.push({ x: h[0], y: h[1], ia: i + h[2] });
      }
    }
  }
  return out;
}

// fitas que passam por cima de um pedestal em que não estão presas
function colisoes() {
  const out = [];
  sessao.pinos.forEach((p, j) => {
    const [x, y] = posPino(p);
    for (const l of sessao.lacos) {
      if (l.pinos.includes(j)) continue;
      let d = 1e9;
      for (const q of l.pts) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y));
      if (d < 15) out.push([l.i, j, Math.round(d)]);
    }
  });
  // dois pedestais encostados também contam (as bases se sobrepõem)
  const xy = sessao.pinos.map(posPino);
  for (let a = 0; a < xy.length; a++) for (let b = a + 1; b < xy.length; b++) {
    const d = Math.hypot(xy[a][0] - xy[b][0], xy[a][1] - xy[b][1]);
    if (d < 40) { const l = sessao.lacos.find((q) => q.pinos.includes(b)) || sessao.lacos[0]; out.push([l.i, a, Math.round(d)]); }
  }
  return out;
}

// Onde duas fitas se cruzam, elas se alternam: uma passa por cima, a
// próxima por baixo, como num tecido. As fitas são desenhadas na ordem das
// faixas; nos cruzamentos em que a de baixo deve ficar por cima, um
// pedacinho dela é redesenhado ali, com sombra.
let trama = { v: -1, lista: [] };
function atualizarTrama() {
  if (trama.v === versaoGeo) return;
  trama.v = versaoGeo;
  const lista = [], ls = sessao.lacos;
  const pinosXY = sessao.pinos.map(posPino);
  for (let a = 0; a < ls.length; a++) for (let b = a + 1; b < ls.length; b++) {
    const cs = cruzamentos(ls[a], ls[b]).filter((c) => pinosXY.every(([x, y]) => Math.hypot(c.x - x, c.y - y) > 22));
    cs.sort((p, q) => p.ia - q.ia);
    cs.forEach((c, n) => { if (n % 2 === 0) lista.push({ l: ls[a], x: c.x, y: c.y, s: c.ia * ls[a].ds }); });
  }
  trama.lista = lista;
}

function desenharTrama() {
  atualizarTrama();
  const ctx = drawingContext;
  for (const c of trama.lista) {
    const l = c.l;
    if (!sessao.lacos.includes(l)) continue;
    const m = c.s - l.o;
    push();
    ctx.save();
    ctx.beginPath(); ctx.arc(c.x, c.y, 12, 0, Math.PI * 2); ctx.clip();
    noFill(); strokeJoin(ROUND);
    ctx.shadowColor = "rgba(20,12,6,0.5)"; ctx.shadowBlur = 5; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3;
    stroke(...FITA, l.mudo ? 140 : 255); strokeWeight(6.5);
    trilha(l, m - 28, 56, 3, () => 0);
    ctx.shadowColor = "rgba(0,0,0,0)";
    stroke(...FITA_CLARA, l.mudo ? 60 : 150); strokeWeight(1.3);
    trilha(l, m - 28, 56, 3, () => -1.8);
    for (const sg of l.segs) if (valido(l, sg) && modulo(m - 30 - sg.m0, l.comp) < sg.len + 60) desenharMarca(l, sg);
    ctx.restore();
    pop();
  }
}

function depoisDeCarregar() {
  partitura = [];
  historico = [];
  tempoFita = 0;
  ficha = null;
  desenharChao();
}

function notasEscala() { return sessao.escala.notas.map((n) => n + sessao.transp); }
function classesEscala() { return new Set(notasEscala().map((m) => modulo(m, 12))); }

function novaMarca(tipo, m0, len, midi) {
  const s = { tipo, m0, len, midi, rev: false, ativo: false, voz: null, ev: null, rabisco: Math.random() * 1000, desloc: 0 };
  if (tipo === "ataque") s.lenX = len;
  return s;
}

// ===================== a grade dos pedestais =====================
function gradeX(c) { return L.gxBase + c * L.gx; }
function gradeY(r) { return L.sala.y1 - r * L.gy; }
function posPino(p) {
  const s = L.sala;
  return [limitar(gradeX(p.c), s.x0 - 30, s.x1 + 30), limitar(gradeY(p.r), s.y0 - 12, s.y1 + 32)];
}
function celulaDe(x, y) {
  let c = Math.round((x - L.gxBase) / L.gx);
  if (L.passoC > 1) c = 2 * Math.round(c / 2);
  return { c: limitar(c, L.cMin, L.cMax), r: limitar(Math.round((L.sala.y1 - y) / L.gy), 0, L.nr - 1) };
}
// um pedestal (fora `ignorar`) já ocupa esta célula?
function ocupada(c, r, ignorar = -1) {
  const x = gradeX(c), y = gradeY(r);
  return sessao.pinos.some((p, j) => { if (j === ignorar) return false; const [px, py] = posPino(p); return Math.hypot(px - x, py - y) < Math.min(L.gx, L.gy) * 0.6; });
}
function celulaLivreAPerto(x, y, ignorar = -1) {
  const base = celulaDe(x, y);
  let melhor = null, bd = 1e9;
  for (let dc = -3; dc <= 3; dc++) for (let dr = -3; dr <= 3; dr++) {
    const c = base.c + dc * L.passoC, r = base.r + dr;
    if (c < L.cMin || c > L.cMax || r < 0 || r >= L.nr || ocupada(c, r, ignorar)) continue;
    const d = Math.hypot(gradeX(c) - x, gradeY(r) - y);
    if (d < bd) { bd = d; melhor = { c, r }; }
  }
  return melhor;
}
// um pedestal afinador corre num trilho ao longo de uma linha ou coluna da grade
function porNoTrilho(p, t) {
  const tr = p.trilho;
  if (tr.eixo === "v") p.r = tr.a + (tr.b - tr.a) * t;
  else p.c = tr.a + (tr.b - tr.a) * t;
}

function canalX(i) { return L.c0 + L.cw * (i + 0.5); }
function rolos(i) {
  const cx = canalX(i), y = L.deck.y + 12;
  return [{ x: cx - 24, y, r: 7 }, { x: cx + 24, y, r: 7 }];
}
function cabecaPos(i) { return [canalX(i), L.deck.y + 12 + 7]; }

// A fita é uma correia: segue os nós em ordem (roletes e pedestais) e dobra
// em cada um para o lado em que o caminho vira. Entre dois nós, a fita é a
// tangente comum (externa ou cruzada). Num pedestal com "volta" a fita
// dobra para o outro lado e dá uma volta inteira nele: um nó.
let versaoGeo = 0;
function geometria(l) {
  versaoGeo++;
  const [ra, rb] = rolos(l.i);
  const voltas = l.voltas || [];
  const nos = [ra, rb].concat(l.pinos.map((j) => { const [x, y] = posPino(sessao.pinos[j]); return { x, y, r: 10, volta: voltas.includes(j) }; }));
  const n = nos.length;
  const raio = nos.map((c) => c.r + (c.volta ? 3 : 2));
  const sg = nos.map((c, i) => {
    const a = nos[(i - 1 + n) % n], b = nos[(i + 1) % n];
    const cr = (c.x - a.x) * (b.y - c.y) - (c.y - a.y) * (b.x - c.x);
    const s = cr >= 0 ? 1 : -1;
    return c.volta ? -s : s;
  });
  const tg = [];
  for (let i = 0; i < n; i++) {
    const A = nos[i], B = nos[(i + 1) % n];
    const sa = sg[i] * raio[i], sb = sg[(i + 1) % n] * raio[(i + 1) % n];
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.max(1e-6, Math.hypot(dx, dy));
    const al = Math.atan2(dy, dx) - Math.acos(limitar((sa - sb) / d, -1, 1));
    tg.push([Math.cos(al), Math.sin(al)]);
  }
  const pol = [], inicioNo = [];
  for (let i = 0; i < n; i++) {
    const c = nos[i], s = sg[i], m0 = tg[(i - 1 + n) % n], m1 = tg[i];
    const t0 = Math.atan2(s * m0[1], s * m0[0]), t1 = Math.atan2(s * m1[1], s * m1[0]);
    let D = modulo(s * (t1 - t0), Math.PI * 2);
    if (c.volta) { if (D < 1.2) D += Math.PI * 2; }
    else if (D > Math.PI * 2 - 0.25) D = 0;
    const passos = Math.max(1, Math.ceil(D * raio[i] / 2));
    inicioNo.push(pol.length);
    for (let t = 0; t <= passos; t++) {
      const a = t0 + s * D * (t / passos);
      pol.push([c.x + Math.cos(a) * raio[i], c.y + Math.sin(a) * raio[i]]);
    }
  }
  let per = 0;
  const seg = [], acum = [];
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i], b = pol[(i + 1) % pol.length];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    acum.push(per); seg.push(d); per += d;
  }
  per = Math.max(per, 1);
  const N = Math.max(24, Math.round(per / 3));
  const ds = per / N;
  const out = [];
  let i = 0;
  for (let t = 0; t < N; t++) {
    const alvo = t * ds;
    while (i < pol.length - 1 && acum[i] + seg[i] < alvo) i++;
    const a = pol[i], b = pol[(i + 1) % pol.length];
    const f = seg[i] > 0 ? (alvo - acum[i]) / seg[i] : 0;
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  const nr = out.map((p, t) => {
    const a = out[(t - 1 + N) % N], b = out[(t + 1) % N];
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const m = Math.hypot(tx, ty) || 1;
    return [ty / m, -tx / m];
  });
  let cxm = 0, cym = 0;
  nos.forEach((p) => { cxm += p.x; cym += p.y; });
  cxm /= n; cym /= n;
  const sgn = (out[0][0] - cxm) * nr[0][0] + (out[0][1] - cym) * nr[0][1] > 0 ? 1 : -1;
  nr.forEach((v) => { v[0] *= sgn; v[1] *= sgn; });
  l.pts = out; l.nrm = nr; l.ds = ds; l.comp = per;
  l.nodeS = inicioNo.map((ix) => acum[ix]);
  const [hx, hy] = cabecaPos(l.i);
  let bi = 0, bd = 1e9;
  out.forEach((p, t) => { const d = (p[0] - hx) ** 2 + (p[1] - hy) ** 2; if (d < bd) { bd = d; bi = t; } });
  l.sH = bi * ds;
}

function regeometria(l) {
  const fr = l.comp ? l.o / l.comp : 0;
  geometria(l);
  l.o = fr * l.comp;
}

function pontoEm(l, s) {
  const n = l.pts.length;
  const f = modulo(s, l.comp) / l.ds;
  const i = Math.floor(f) % n, j = (i + 1) % n, t = f - Math.floor(f);
  const a = l.pts[i], b = l.pts[j], na = l.nrm[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, na[0], na[1]];
}

function projetar(l, x, y) {
  let bi = 0, bd = 1e18;
  for (let t = 0; t < l.pts.length; t++) {
    const d = (l.pts[t][0] - x) ** 2 + (l.pts[t][1] - y) ** 2;
    if (d < bd) { bd = d; bi = t; }
  }
  const s = bi * l.ds;
  return { d: Math.sqrt(bd), s, m: modulo(s - l.o, l.comp) };
}

const valido = (l, s) => s.m0 < l.comp - 1 && s.len < l.comp * 0.95;
const famDe = (l) => TIMBRES[l.timbre].fam;

// altura que soa de fato: oitava da faixa, ou deslocamento da voz gravada
function midiSom(l, s) {
  if (s.tipo === "rec") return s.midi === null ? null : s.midi + (s.desloc || 0);
  return s.midi + 12 * l.oitava;
}

// =====================================================================
//                      PERSONALIZAÇÃO DAS FAIXAS
// =====================================================================
function adicionarFaixa() {
  if (sessao.lacos.length >= maxCanais()) { avisar("não cabe mais nenhuma faixa nesta tela"); return; }
  guardar();
  const usadas = new Set(sessao.lacos.map((l) => l.cor));
  const cor = GIZ.find((c) => !usadas.has(c)) || GIZ[sessao.lacos.length % GIZ.length];
  const l = novoLaco(sessao.lacos.length, cor, "voz");
  sessao.lacos.push(l);
  calcularLayout();
  // uma torre: o pedestal na coluna da cabeça da faixa nova, no meio da altura
  const cx = canalX(l.i), cy = gradeY(Math.floor(L.nr / 2));
  let best = pinoSob(cx, cy, 8);
  if (best < 0) best = novoPino(cx, cy);
  if (best < 0) best = 0;
  l.pinos = [best];
  recalcular();
  ficha = { id: l.id, marca: null };
  avisar("faixa nova: escreva notas com o lápis ou grave a voz nela");
}

function removerFaixa(l) {
  if (sessao.lacos.length <= 1) { avisar("o gravador precisa de pelo menos uma faixa"); return; }
  if (gravacao && gravacao.l === l) cancelarGravacao();
  guardar();
  calarLaco(l);
  sessao.lacos.splice(sessao.lacos.indexOf(l), 1);
  ficha = null;
  recalcular();
  avisar("faixa removida (Z desfaz)");
}

// mudar de timbre entre famílias converte as marcas: nota longa ↔ ataque
function mudarTimbre(l, t) {
  if (l.timbre === t) return;
  guardar();
  calarLaco(l);
  const de = famDe(l), para = TIMBRES[t].fam;
  l.timbre = t;
  if (de === para) return;
  const lenX = 0.45 * vBase;
  for (const s of l.segs) {
    if (s.tipo === "rec") continue;
    if (para === "ataque") {
      if (!s.rev) s.m0 = modulo(s.m0 + s.len - lenX, l.comp);
      s.len = s.rev ? lenX + CAUDA * vBase : lenX;
      s.lenX = lenX; s.tipo = "ataque";
    } else {
      if (!s.rev) { const topo = s.m0 + s.lenX; s.len = 2.5 * vBase; s.m0 = modulo(topo - s.len, l.comp); }
      s.tipo = "sust";
    }
  }
}

function notaMaisPerto(m) {
  const cls = classesEscala();
  for (let d = 0; d <= 6; d++) {
    if (cls.has(modulo(m - d, 12))) return m - d;
    if (cls.has(modulo(m + d, 12))) return m + d;
  }
  return m;
}
function passoEscala(m, dir) {
  const cls = classesEscala();
  for (let d = 1; d <= 12; d++) if (cls.has(modulo(m + dir * d, 12))) return m + dir * d;
  return m + dir;
}

function mudarEscala(dir) {
  guardar();
  const i = ESCALAS.indexOf(sessao.escala);
  sessao.escala = ESCALAS[modulo(i + dir, ESCALAS.length)];
  for (const l of sessao.lacos) for (const s of l.segs) if (s.tipo !== "rec") s.midi = notaMaisPerto(s.midi);
  avisar("escala " + sessao.escala.nome + ": as marcas foram para a nota mais próxima");
}

function mudarTransp(dir) {
  if (Math.abs(sessao.transp + dir) > 7) return;
  guardar();
  sessao.transp += dir;
  for (const l of sessao.lacos) for (const s of l.segs) if (s.tipo !== "rec") s.midi += dir;
}

function midiAcaso(l) {
  const ns = notasEscala();
  let m = ns[Math.floor(Math.random() * ns.length)];
  if (famDe(l) === "ataque") m += 12;
  else if (Math.random() < 0.25) m -= 12;
  return m;
}

function mexerNaMarca(l, s, f) {
  guardar();
  f();
  if (s.ativo) soltarSeg(l, s);    // volta a soar já com a altura nova
}

function confirmar(chave, acao) {
  if (confirmacao && confirmacao.chave === chave && relogioReal - confirmacao.t < 3) { confirmacao = null; acao(); return; }
  confirmacao = { chave, t: relogioReal };
}
const pedindo = (chave) => confirmacao && confirmacao.chave === chave && relogioReal - confirmacao.t < 3;

// =====================================================================
//                         SESSÕES ESPECIAIS
// =====================================================================
// Cada sessão especial é uma peça escrita para laços. As notas vêm numa
// notação de texto: "E5 D#5/2 . C4+E4+G4/4 ~A5" = nome da nota e oitava,
// "/d" é a duração em unidades (1 se omitida), "." é pausa, "+" junta notas
// num acorde e "~" escreve a marca ao contrário. "|" separa compassos e é
// ignorado. Cada faixa tem um período ("tempos", na mesma unidade).
//
// O caminho de cada fita é escrito na grade, na ordem em que a fita passa,
// saindo do rolete da direita e voltando ao da esquerda:
//   [dc, f]        um pedestal a dc meias-faixas da própria cabeça, na
//                  altura f (0 = linha de baixo, 1 = linha de cima)
//   [dc, f, "v"]   o mesmo, mas a fita dá uma volta inteira nele (um nó)
//   "@nome"        um gancho ou trilho comum, de várias faixas ("!" = volta)
//   {afina: "v", dc, de, ate}  pedestal afinador num trilho vertical
//   {afina: "h", f, de, ate}   pedestal afinador num trilho horizontal
// Ao abrir, cada afinador corre no seu trilho até o perímetro dar o período
// exato, e assim os laços nunca saem de fase. Os ganchos sobem ou descem de
// linha até todos os laços caberem no andamento pedido.
const NOMES_NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function notaMidi(txt) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(txt);
  if (!m) throw new Error("nota inválida: " + txt);
  return 12 * (+m[3] + 1) + NOMES_NOTA[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
}
function lerNotas(txt) {
  const evs = [];
  let t = 0;
  for (const tok of txt.split(/\s+/)) {
    if (!tok || tok === "|") continue;
    let [corpo, d] = tok.split("/");
    d = d === undefined ? 1 : parseFloat(d);
    let rev = false;
    if (corpo[0] === "~") { rev = true; corpo = corpo.slice(1); }
    if (corpo !== ".") evs.push({ t, d, rev, midis: corpo.split("+").map(notaMidi) });
    t += d;
  }
  return { evs, total: t };
}
const vezes = (txt, n) => Array(n).fill(txt).join(" | ");

const FRASES_CANONE =
  "F#5 E5 D5 C#5 B4 A4 B4 C#5 | D5 C#5 B4 A4 G4 F#4 G4 E4 | " +
  "D5/.5 F#5/.5 A5/.5 G5/.5 F#5/.5 D5/.5 F#5/.5 E5/.5 D5/.5 B4/.5 D5/.5 A4/.5 G4/.5 B4/.5 A4/.5 G4/.5";

// Gravity Falls: o assobio em frases de 2 compassos (colcheias)
const GF_A = "F5/2 F5/2 F5/2 A5/3 A5/2 G5/2 F5/3";

const PRESETS = {
  // ---------------------------------------------------------------
  // Pachelbel: o baixo de 8 notas (escrito duas vezes) numa torre com um nó
  // no alto, e as três vozes do cânone presas num gancho comum, entrando a
  // cada 2 compassos. A 2ª voz tem variantes de caminho (o nó dela muda de
  // lugar conforme o tamanho da sala). Unidade: a semínima.
  canone: {
    nome: "Cânone em Ré · Pachelbel", menu: "Cânone em Ré · J. Pachelbel (c. 1680)",
    credito: "Cânone em Ré maior (c. 1680) · Johann Pachelbel · domínio público",
    dica: "um baixo de 8 notas e três vozes em cânone, presas num gancho que corre no trilho",
    aviso: "Cânone em Ré: o baixo começa sozinho e as vozes entram a cada 2 compassos",
    escala: "ré maior", unidade: 1.15, semente: 1680,
    trilhos: { vozes: { eixo: "v", c: 4, de: 0.4, ate: 1 } },
    faixas: [
      { nome: "o baixo", timbre: "corda", cor: 0, vol: 1.1, tempos: 16, notas: vezes("D3 A2 B2 F#2 G2 D2 G2 A2", 2),
        caminho: [{ afina: "v", dc: 0, de: -0.4, ate: 0.6, volta: true }] },
      { nome: "a 1ª voz", timbre: "sopro", cor: 3, tempos: 24, entra: 8, notas: FRASES_CANONE,
        caminho: ["@vozes", { afina: "h", f: 0.5, de: 1, ate: -2 }] },
      { nome: "a 2ª voz", timbre: "voz", vogal: "o", cor: 5, vol: 0.95, tempos: 24, entra: 16, notas: FRASES_CANONE,
        variantes: [[[1, 0, "v"], "@vozes!", [-1, 0, "v"]], [[1, 0, "v"], "@vozes!"], ["@vozes!", [1, 0, "v"]],
          ["@vozes!", [1, 0.2, "v"]], [[1, 0.2, "v"], "@vozes!"], ["@vozes!", [-1, 0.2, "v"]], [[0, 0.25, "v"], "@vozes!"]] },
      { nome: "a 3ª voz", timbre: "piano", cor: 4, vol: 0.85, tempos: 24, entra: 24, notas: FRASES_CANONE,
        caminho: [{ afina: "h", f: 0.5, de: -1, ate: 2 }, "@vozes"] },
    ],
  },
  // ---------------------------------------------------------------
  // Beethoven, Bagatela em Lá menor WoO 59: a parte A, que volta ao começo
  // pela anacruse Mi-Ré♯ e por isso já é um laço. As duas mãos são dois
  // oitos espelhados que dividem o mesmo afinador, no meio: como o desenho
  // é simétrico, os dois laços têm sempre o mesmo comprimento.
  // Unidade: a semicolcheia.
  elise: {
    nome: "Für Elise · Beethoven", menu: "Für Elise · L. van Beethoven (1810)",
    credito: "Für Elise, Bagatela em Lá menor WoO 59 (1810) · Ludwig van Beethoven · domínio público",
    dica: "a parte A; as duas mãos são dois oitos espelhados com um afinador comum",
    aviso: "Für Elise: a parte A, uma fita para cada mão",
    escala: "lá menor", unidade: 0.18, semente: 1810, cms: 76,
    trilhos: { meio: { eixo: "v", c: 1, de: 0, ate: 1 } },
    faixas: [
      { nome: "a mão direita", timbre: "piano", cor: 1, vol: 0.34, tempos: 48, fase: 2,
        caminho: [[-1, 0, "v"], "@meio"],
        notas: "E5 D#5 E5 B4 D5 C5 | A4/2 . C4 E4 A4 | B4/2 . E4 G#4 B4 | C5/2 . E4 E5 D#5 | " +
               "E5 D#5 E5 B4 D5 C5 | A4/2 . C4 E4 A4 | B4/2 . E4 C5 B4 | A4/2 . . E5 D#5" },
      { nome: "a mão esquerda", timbre: "piano", cor: 3, vol: 0.3, tempos: 48, fase: 2,
        caminho: ["@meio", [1, 0, "v"]],
        notas: ". . . . . . | A2 E3 A3 . . . | E2 E3 G#3 . . . | A2 E3 A3 . . . | " +
               ". . . . . . | A2 E3 A3 . . . | E2 E3 G#3 . . . | A2 E3 A3 . . ." },
    ],
  },
  // ---------------------------------------------------------------
  // Gilberto Gil, "Palco" (1981): a harmonia da introdução, em Mi
  // (E6 · E7sus4 E7 · A7M · Am7), num laço de 4 compassos de baixo, ganzá e
  // teclado, e a voz num laço de 8 compassos presa no gancho do palco. O
  // baixo e o ganzá formam uma trança; em salas baixas, viram torres.
  // A melodia foi escrita de memória: é uma aproximação. Unidade: a
  // semicolcheia.
  palco: {
    nome: "Palco · Gilberto Gil", menu: "Palco · Gilberto Gil (1981)",
    credito: "Palco (1981, álbum Luar) · Gilberto Gil · harmonia de cifra publicada, melodia aproximada de memória · uso educativo",
    dica: "baixo, ganzá e teclado em 4 compassos; a voz em 8, presa no gancho do palco",
    aviso: "Palco: o groove abre e a voz entra depois",
    escala: "mi maior", unidade: 0.13, semente: 1981, cms: 38,
    ganchos: { palco: { c: 6, f: 1 } },
    faixas: [
      { nome: "o baixo", timbre: "corda", cor: 6, vol: 1.0, tempos: 64,
        variantes: [[{ afina: "v", dc: 2, de: 0, ate: 0.8 }], [{ afina: "v", dc: 1, de: 0, ate: 0.8 }], [{ afina: "v", dc: 0, de: 0, ate: 0.8 }]],
        notas: "E2/3 E2/3 E3/2 . E2/3 B2/2 C#3/2 | E2/3 E2/3 A2/2 . E2/3 D3/2 B2/2 | " +
               "A1/3 A1/3 A2/2 . A1/3 E2/2 G#2/2 | A1/3 A1/3 A2/2 . A1/3 C3/2 G2/2" },
      { nome: "o ganzá", timbre: "corda", cor: 1, vol: 0.35, tempos: 64,
        variantes: [[{ afina: "v", dc: -2, de: 0, ate: 0.8 }], [{ afina: "v", dc: -1, de: 0, ate: 0.8 }], [{ afina: "v", dc: 0, de: 0, ate: 0.8 }]],
        notas: vezes("A6 . . A6 . . A6 . | A6 . . A6 . A6 A6 .", 3) + " | A6 . . A6 . . A6 . | A6 . . A6 . A6 A6 A6" },
      { nome: "o teclado", timbre: "orgao", cor: 2, vol: 0.5, tempos: 64, entra: 64,
        caminho: [{ afina: "v", dc: 0, de: 0, ate: 0.75, volta: true }],
        notas: "B3+C#4+E4+G#4/3 B3+C#4+E4+G#4/3 B3+C#4+E4+G#4/2 . . B3+C#4+E4+G#4/2 B3+C#4+E4+G#4/4 | " +
               "A3+B3+D4+E4/3 A3+B3+D4+E4/3 A3+B3+D4+E4/2 . . G#3+B3+D4+E4/2 G#3+B3+D4+E4/4 | " +
               "A3+C#4+E4+G#4/3 A3+C#4+E4+G#4/3 A3+C#4+E4+G#4/2 . . A3+C#4+E4+G#4/2 A3+C#4+E4+G#4/4 | " +
               "A3+C4+E4+G4/3 A3+C4+E4+G4/3 A3+C4+E4+G4/2 . . A3+C4+E4+G4/2 A3+C4+E4+G4/4" },
      { nome: "a voz", timbre: "voz", vogal: "a", cor: 5, vol: 0.9, tempos: 128, entra: 128,
        caminho: [{ afina: "h", f: 1, de: 1, ate: 3 }, "@palco!"],
        notas: ". . B4 B4 B4/2 C#5/2 B4/3 G#4/5 | . . B4 B4 B4 B4 C#5/2 B4/2 A4/2 G#4/4 | " +
               ". . C#5 C#5 C#5/2 E5/2 C#5/2 B4/6 | . . C5 C5 C5/2 B4/2 A4/8 | " +
               ". . B4 B4 B4/2 C#5/2 E5/3 C#5/5 | . . B4 B4 B4 B4 D5/2 C#5/2 B4/2 G#4/4 | " +
               ". . A4 B4 C#5/2 E5/2 F#5/2 E5/6 | . . E5 D5 C5/2 B4/2 A4/4 G#4/4" },
      { nome: "o coro", timbre: "voz", vogal: "o", cor: 3, vol: 0.55, tempos: 128, entra: 192,
        caminho: ["@palco", { afina: "h", f: 0.6, de: 1, ate: 3 }],
        notas: vezes("G#3+B3/16 | G#3+B3/8 G#3+D4/8 | G#3+C#4/16 | A3+C4/16", 2) },
    ],
  },
  // ---------------------------------------------------------------
  // Pink Floyd, "Time" (1973): a introdução de relógios (dois relógios que
  // batem a cada 4 e a cada 5 colcheias, em oitos que se cruzam), o
  // despertador, e depois a estrofe em Fá♯ menor (F♯m · E) e o refrão
  // (D7M · A7M) num laço de 16 compassos. A melodia da voz foi escrita de
  // memória: é uma aproximação. Unidade: a colcheia.
  time: {
    nome: "Time · Pink Floyd", menu: "Time · Pink Floyd (1973)",
    credito: "Time (1973, The Dark Side of the Moon) · Pink Floyd (Mason, Waters, Wright, Gilmour) · melodia aproximada de memória · uso educativo",
    dica: "relógios em 4 contra 5, o despertador, e a banda com estrofe e refrão",
    aviso: "Time: primeiro os relógios, depois o despertador, depois a banda",
    escala: "fá♯ menor", unidade: 0.234, semente: 1973,
    ganchos: { torre: { c: 8, f: 1 } },
    faixas: [
      { nome: "o relógio da sala", timbre: "corda", cor: 1, vol: 0.45, tempos: 96,
        variantes: [[[-1, 0.15], { afina: "v", dc: 1, de: 0, ate: 0.5 }], [[-1, 0.4], { afina: "v", dc: 1, de: 0, ate: 0.5 }], [[-2, 0.4], { afina: "v", dc: 1, de: 0, ate: 0.5 }]],
        notas: vezes("F#6/4 C#6/4", 12) },
      { nome: "o relógio do quarto", timbre: "piano", cor: 7, vol: 0.4, tempos: 120,
        caminho: [{ afina: "v", dc: -1, de: 0.55, ate: 1 }, [1, 0.15]],
        notas: vezes("A6/5 E6/5", 12) },
      { nome: "o despertador", timbre: "sino", cor: 0, vol: 0.45, tempos: 64, entra: 16, sai: 80,
        caminho: [{ afina: "v", dc: 0, de: 0, ate: 0.6, volta: true }],
        notas: "~F#5+C#6+F#6/16 C#7 C#7 C#7 C#7 C#7 C#7 C#7 C#7 ./40" },
      { nome: "o baixo", timbre: "corda", cor: 6, vol: 1.0, tempos: 128, entra: 80,
        caminho: ["@torre", { afina: "h", f: 1, de: 0, ate: -2 }],
        notas: vezes("F#2/3 F#2/3 F#2/2 F#2/3 C#3/3 E2/2 | E2/3 E2/3 E2/2 E2/3 B2/3 D3/2", 2) + " | " +
               vezes("D2/3 D2/3 D2/2 D2/3 A2/3 C#3/2 | A1/3 A1/3 A1/2 A1/3 E2/3 G#2/2", 2) },
      { nome: "o órgão", timbre: "orgao", cor: 4, vol: 0.45, tempos: 128, entra: 80,
        caminho: [{ afina: "h", f: 0.75, de: 1, ate: 4 }, "@torre!"],
        notas: "F#3+A3+C#4/16 E3+G#3+B3/16 F#3+A3+C#4/16 E3+G#3+B3/16 " +
               "D3+F#3+A3+C#4/16 A2+C#3+E3+G#3/16 D3+F#3+A3+C#4/16 A2+C#3+E3+G#3/16" },
      { nome: "a voz", timbre: "voz", vogal: "a", cor: 2, vol: 0.85, tempos: 128, entra: 80,
        caminho: [{ afina: "h", f: 1, de: 1, ate: 3 }, "@torre"],
        notas: ". . C#4 E4 F#4 F#4 F#4 E4 | F#4/3 E4 C#4/4 | . . C#4 E4 E4 E4 E4 C#4 | E4/4 C#4/4 | " +
               ". . C#4 E4 F#4 F#4 F#4 E4 | F#4/3 E4 C#4/4 | . . E4 E4 E4 E4 C#4 E4 | C#4/8 | " +
               ". A4 A4 A4 B4/2 A4 B4 | C#5/4 B4/2 A4/2 | . A4 A4 A4 B4 C#5 D5 C#5 | B4/4 A4/4 | " +
               ". A4 A4 A4 B4/2 A4 B4 | C#5/4 D5/2 C#5/2 | B4/2 A4/2 B4/2 C#5/2 | A4/8" },
    ],
  },
  // ---------------------------------------------------------------
  // Brad Breeck, tema de abertura de "Gravity Falls" (2012), em Ré menor:
  // a harmonia Dm · F · B♭ C · A num laço de 4 compassos (cravo e baixo),
  // a frase da introdução que sai quando entra o assobio, e o assobio num
  // laço de 12 compassos preso no gancho do pinheiro. Notas da melodia a
  // partir de uma transcrição publicada em letras; o ritmo é aproximado.
  // Unidade: a colcheia.
  gravity: {
    nome: "Gravity Falls · B. Breeck", menu: "Gravity Falls · tema de abertura (2012)",
    credito: "Gravity Falls, tema de abertura (2012) · Brad Breeck · notas de transcrição publicada, ritmo aproximado · uso educativo",
    dica: "cravo e baixo em 4 compassos, a introdução, o assobio em 12 e sinos ao contrário",
    aviso: "Gravity Falls: o cravo abre; o assobio entra quando a introdução sai",
    escala: "ré menor", unidade: 0.182, semente: 2012, cms: 38,
    ganchos: { pinheiro: { c: 8, f: 1 } },
    trilhos: { meio: { eixo: "v", c: 1, de: 0, ate: 1 } },
    faixas: [
      { nome: "o cravo", timbre: "corda", cor: 0, vol: 0.3, tempos: 64,
        variantes: [[[-1, 0.15, "v"], "@meio"], [[-1, 0.15], "@meio"]],
        notas: vezes("D4 F4 A4 F4 D4 F4 A4 F4 | F4 A4 C5 A4 F4 A4 C5 A4 | Bb3 D4 F4 D4 C4 E4 G4 E4 | A3 C#4 E4 C#4 A3 C#4 E4 C#4", 2) },
      { nome: "o baixo", timbre: "piano", cor: 6, vol: 0.5, tempos: 64, entra: 32,
        variantes: [["@meio", [1, 0.15, "v"]], ["@meio", [1, 0.15]]],
        notas: vezes("D2/4 A2/4 | F2/4 C3/4 | Bb1/4 C2/4 | A1/4 E2/4", 2) },
      { nome: "a introdução", timbre: "piano", cor: 1, vol: 0.3, tempos: 64, entra: 32, sai: 96,
        caminho: [{ afina: "v", dc: 0, de: 0, ate: 1, volta: true }],
        notas: vezes("F5 F5 F5 F5 E5 E5 E5 E5 | D5 E5 F5 A5 G5 A5 C6/2 | D5 E5 F5 E5 G5 A5 G5 F5 | E5 E5 E5 E5 C#5 C#5 C#5 C#5", 2) },
      { nome: "o assobio", timbre: "sopro", cor: 3, vol: 0.6, tempos: 96, entra: 96,
        variantes: [["@pinheiro", { afina: "h", f: 1, de: -1, ate: -3 }], ["@pinheiro", { afina: "h", f: 0.6, de: -1, ate: -3 }], ["@pinheiro", { afina: "v", dc: 1, de: 0, ate: 1 }]],
        notas: GF_A + " | A5/2 A5/2 A5/2 G5/3 A5/2 G5/2 F5/3 | " + GF_A + " | A5/2 A5/2 A5/2 C#6/3 C#6/3 C#6/4 | " +
               GF_A + " | Bb5/2 Bb5/2 Bb5/2 G5/2 C6/2 A5/2 C#6/2 D6/2" },
      { nome: "os sinos", timbre: "sino", cor: 5, vol: 0.25, tempos: 96, entra: 192,
        caminho: [{ afina: "h", f: 1, de: 1, ate: 3 }, "@pinheiro!"],
        notas: "~D6/32 ~A5/32 ~F5+D6/32" },
    ],
  },
};

// o afinador corre no trilho (t de 0 a 1) até o laço ter `alvoPx`
function afinarPino(l, j, alvoPx) {
  const p = sessao.pinos[j];
  const comp = (t) => { porNoTrilho(p, t); geometria(l); return l.comp; };
  const c0 = comp(0), c1 = comp(1);
  const sobe = c1 >= c0;
  if (alvoPx <= Math.min(c0, c1)) { comp(sobe ? 0 : 1); return l.comp; }
  if (alvoPx >= Math.max(c0, c1)) { comp(sobe ? 1 : 0); return l.comp; }
  let lo = 0, hi = 1;
  for (let it = 0; it < 34; it++) { const m = (lo + hi) / 2; if ((comp(m) < alvoPx) === sobe) lo = m; else hi = m; }
  comp((lo + hi) / 2);
  return l.comp;
}

function carregarPreset(id) {
  const P = PRESETS[id];
  if (!P) return;
  limparSessaoAtual();
  semente = P.semente || 1;
  sessao = { escala: ESCALAS.find((e) => e.nome === P.escala) || ESCALAS[0], transp: 0, pinos: [], lacos: [], preset: id, nome: P.nome, cms: P.cms || 19, credito: P.credito };
  P.faixas.forEach((d, i) => {
    const l = novoLaco(i, GIZ[(d.cor !== undefined ? d.cor : i) % GIZ.length], d.timbre);
    l.nome = d.nome; l.vogal = d.vogal || "a"; l.vol = d.vol !== undefined ? d.vol : 1; l.oitava = d.oitava || 0;
    sessao.lacos.push(l);
  });
  calcularLayout();
  const top = L.nr - 1, pxPedido = P.unidade * vBase;
  const gids = Object.keys(P.ganchos || {});
  const colOk = (c) => limitar(Math.round(c), L.cMin, L.cMax);
  let afinador = [], comum = [];
  // monta pedestais e caminhos para um estado: a escala de altura de cada
  // faixa (esc) e a linha de cada gancho (lin)
  const montar = (est) => {
    const rnd = mulberry32(semente);
    const ps = sessao.pinos = [];
    const celulas = new Map();
    const pinoEm = (c, r) => {
      c = colOk(c); r = limitar(Math.round(r), 0, top);
      const ch = c + "," + r;
      if (!celulas.has(ch)) { ps.push({ c, r, rot: rnd() * 6.28 }); celulas.set(ch, ps.length - 1); }
      return celulas.get(ch);
    };
    const novoTrilho = (eixo, fixo, a, b) => {
      if (eixo === "v") { fixo = colOk(fixo); a = limitar(a, -0.4, top); b = limitar(b, -0.4, top); }
      else { fixo = limitar(Math.round(fixo), 0, top); a = limitar(a, L.cMin, L.cMax); b = limitar(b, L.cMin, L.cMax); }
      const p = { c: 0, r: 0, rot: rnd() * 6.28, trilho: { eixo, a, b } };
      if (eixo === "v") p.c = fixo; else p.r = fixo;
      porNoTrilho(p, 0);
      ps.push(p);
      return ps.length - 1;
    };
    const comuns = {}, ganchos = {};
    gids.forEach((gid, n) => {
      const g = P.ganchos[gid];
      ps.push({ c: colOk(g.c), r: est.lin[n], rot: rnd() * 6.28 });
      comuns[gid] = ganchos[gid] = ps.length - 1;
      celulas.set(colOk(g.c) + "," + est.lin[n], ps.length - 1);
    });
    for (const [tid, t] of Object.entries(P.trilhos || {})) {
      comuns[tid] = t.eixo === "v" ? novoTrilho("v", t.c, t.de * top, t.ate * top) : novoTrilho("h", t.f * top, t.de, t.ate);
    }
    afinador = []; comum = [];
    P.faixas.forEach((d, i) => {
      const l = sessao.lacos[i], c0 = 2 * i, rDe = (f) => Math.min(1, f * est.esc[i]) * top;
      l.pinos = []; l.voltas = [];
      for (const no of caminhoDe(i)) {
        let j, volta = false;
        if (typeof no === "string") {
          volta = no.endsWith("!");
          j = comuns[no.replace(/[@!]/g, "")];
          if (ps[j].trilho && afinador[i] === undefined) { afinador[i] = j; comum[i] = true; }
        } else if (Array.isArray(no)) {
          j = pinoEm(c0 + no[0], rDe(no[1]));
          volta = no[2] === "v";
        } else {
          j = no.afina === "v" ? novoTrilho("v", c0 + no.dc, no.de * top, no.ate * top) : novoTrilho("h", rDe(no.f), c0 + no.de, c0 + no.ate);
          volta = !!no.volta;
          afinador[i] = j; comum[i] = false;
        }
        if (j === undefined || l.pinos.includes(j)) continue;
        l.pinos.push(j);
        if (volta) l.voltas.push(j);
      }
    });
  };
  // o intervalo de andamentos (px por unidade) em que todos os laços cabem
  // (um trilho comum, como um gancho que corre, é afinado antes: as faixas
  // com trilho próprio medem o seu intervalo com ele já no lugar)
  const afinarComuns = (px) => {
    const feitos = new Set();
    P.faixas.forEach((d, i) => {
      const j = afinador[i];
      if (comum[i] && !feitos.has(j)) { afinarPino(sessao.lacos[i], j, d.tempos * px); feitos.add(j); }
    });
  };
  const avaliar = () => {
    let lo = 0, hi = 1e9, iLo = 0, iHi = 0;
    for (const fase of [true, false]) {
      if (!fase) afinarComuns(pxPedido);
      P.faixas.forEach((d, i) => {
        const l = sessao.lacos[i], j = afinador[i], p = sessao.pinos[j];
        if (j === undefined || comum[i] !== fase) return;
        const guarda = { c: p.c, r: p.r };
        porNoTrilho(p, 0); geometria(l); const c0 = l.comp;
        porNoTrilho(p, 1); geometria(l); const c1 = l.comp;
        p.c = guarda.c; p.r = guarda.r;
        const a = Math.min(c0, c1) / d.tempos, b = Math.max(c0, c1) / d.tempos;
        if (a > lo) { lo = a; iLo = i; }
        if (b < hi) { hi = b; iHi = i; }
      });
    }
    return { lo, hi, iLo, iHi };
  };
  const custo = ({ lo, hi }) => (lo > hi ? 10 + Math.log(lo / hi) : 0) + Math.abs(Math.log(limitar(pxPedido, Math.min(lo, hi), Math.max(lo, hi)) / pxPedido));
  // ajuste passo a passo: baixar ou subir os pedestais de uma faixa, ou
  // um gancho de linha, até o andamento pedido caber
  // fecha um estado: monta, escolhe o andamento e afina todos os laços
  const fechar = (e) => {
    montar(e);
    const rr = avaliar();
    let px = limitar(pxPedido, rr.lo * 1.003, rr.hi * 0.997);
    if (rr.lo > rr.hi) px = Math.sqrt(rr.lo * rr.hi);
    afinarComuns(px);
    P.faixas.forEach((d, i) => { if (!comum[i] && afinador[i] !== undefined) afinarPino(sessao.lacos[i], afinador[i], d.tempos * px); });
    sessao.lacos.forEach(geometria);
    const erro = Math.max(...P.faixas.map((d, i) => Math.abs(sessao.lacos[i].comp / (d.tempos * px) - 1)));
    return { e, px, c: custo(rr) + (erro > 0.0005 ? 10 + erro : 0), erro, col: colisoes() };
  };
  // uma faixa pode ter variantes de caminho: o montador tenta cada uma
  let vars = P.faixas.map(() => 0);
  const caminhoDe = (i) => (P.faixas[i].variantes ? P.faixas[i].variantes[vars[i]] : P.faixas[i].caminho);
  const ajustar = () => {
  const escalavel = P.faixas.map((d, i) => caminhoDe(i).some((no) => (Array.isArray(no) && no[1] > 0) || (no.afina === "h" && no.f > 0)));
  const usa = P.faixas.map((d, i) => gids.filter((g) => caminhoDe(i).some((no) => typeof no === "string" && no.replace(/[@!]/g, "") === g)));
  const movimentos = (est, i) => {
    const out = [];
    if (escalavel[i]) for (const dz of [-0.25, 0.25]) {
      const z = limitar(est.esc[i] + dz, 0, 1.75);
      if (z !== est.esc[i]) { const e = { esc: est.esc.slice(), lin: est.lin.slice() }; e.esc[i] = z; out.push(e); }
    }
    for (const g of usa[i]) {
      const n = gids.indexOf(g);
      for (const dr of [-1, 1]) {
        const r = est.lin[n] + dr;
        if (r < 0 || r > top) continue;
        const e = { esc: est.esc.slice(), lin: est.lin.slice() }; e.lin[n] = r; out.push(e);
      }
    }
    return out;
  };
  // começo: uma busca ampla pela linha dos ganchos e pela altura comum das
  // faixas penduradas neles; depois, o ajuste fino passo a passo
  let est = null, r = null, c = 1e9;
  const pendurada = P.faixas.map((d, i) => usa[i].length > 0);
  const linhas = [...Array(L.nr).keys()];
  const combos = gids.length === 0 ? [[]] : gids.length === 1 ? linhas.map((x) => [x]) : linhas.flatMap((x) => linhas.map((y) => [x, y]));
  for (const lin of combos) for (const z of [0.25, 0.5, 0.75, 1]) {
    if (!gids.length && z !== 1) continue;
    const e = { esc: P.faixas.map((d, i) => (pendurada[i] ? z : 1)), lin };
    montar(e);
    const rr = avaliar(), cc = custo(rr) + lin.reduce((s, x, n) => s + Math.abs(x - P.ganchos[gids[n]].f * top) * 0.002, 0);
    if (cc < c) { c = cc; est = e; r = rr; }
  }
  montar(est);
  r = avaliar(); c = custo(r);
  for (let it = 0; it < 60 && c > 1e-9; it++) {
    const foco = r.lo > pxPedido || r.lo > r.hi ? r.iLo : r.iHi;
    let melhor = null, mc = c - 1e-6;
    const tentar = (lista) => { for (const e of lista) { montar(e); const rr = avaliar(), cc = custo(rr); if (cc < mc) { mc = cc; melhor = { e, rr }; } } };
    tentar(movimentos(est, foco));
    if (!melhor) for (let i = 0; i < P.faixas.length; i++) if (i !== foco) tentar(movimentos(est, i));
    // todas as faixas com pedestais escaláveis juntas (laços espelhados travam juntos)
    if (!melhor) for (const dz of [-0.25, 0.25]) tentar([{ esc: est.esc.map((z, i) => (escalavel[i] ? limitar(z + dz, 0, 1.75) : z)), lin: est.lin.slice() }]);
    if (!melhor) break;
    est = melhor.e; r = melhor.rr; c = mc;
  }
  // por fim, nenhuma fita deve passar por cima de um pedestal alheio
  let fim = fechar(est);
  const c0 = fim.c;
  for (let it = 0; it < 10 && fim.col.length; it++) {
    const envolvidas = new Set();
    for (const [li, j] of fim.col) {
      envolvidas.add(li);
      sessao.lacos.forEach((l, i) => { if (l.pinos.includes(j)) envolvidas.add(i); });
    }
    let melhor = null;
    for (const i of envolvidas) for (const e of movimentos(fim.e, i)) {
      const t = fechar(e);
      if (t.c > c0 + 0.04) continue;
      if (!melhor || t.col.length < melhor.col.length || (t.col.length === melhor.col.length && t.c < melhor.c)) melhor = t;
    }
    if (!melhor || melhor.col.length >= fim.col.length) break;
    fim = melhor;
  }
  return fim;
  };
  // todas as combinações de variantes; fica a sem colisões e mais perto do andamento
  let combosV = [[]];
  P.faixas.forEach((d) => { const n = d.variantes ? d.variantes.length : 1; combosV = combosV.flatMap((cb) => [...Array(n).keys()].map((k) => cb.concat([k]))); });
  let fim = null, vFim = null;
  for (const cb of combosV) {
    vars = cb;
    const t = ajustar();
    // primeiro o período exato (custo < 10), depois sem colisões, depois o andamento
    const nota = (x) => (x.erro > 0.0005 ? 2 : 0) + (x.col.length ? 1 : 0);
    if (!fim || nota(t) < nota(fim) || (nota(t) === nota(fim) && t.c < fim.c - 1e-6)) { fim = t; vFim = cb; }
    // as variantes vêm em ordem de preferência: a primeira perfeita encerra a busca
    if (nota(fim) === 0 && fim.c < 1e-6) break;
  }
  vars = vFim;
  fim = fechar(fim.e);
  sessao.ajuste = { ...fim.e, var: vFim };
  const px = fim.px;
  sessao.tempo = px / vBase;
  // as marcas: o instante 0 está na cabeça de todos os laços
  P.faixas.forEach((d, i) => {
    const l = sessao.lacos[i];
    const { evs, total } = lerNotas(d.notas);
    if (Math.abs(total - d.tempos) > 1e-6) console.warn(P.nome + " / " + d.nome + ": as notas somam " + total + " e o laço tem " + d.tempos);
    const fase = d.fase !== undefined ? d.fase : (d.entra || 0);
    for (const ev of evs) {
      const ent = -modulo(ev.t + fase, d.tempos) * px;
      for (const m of ev.midis) {
        if (famDe(l) === "ataque") {
          const lenX = Math.min(0.45 * vBase, Math.max(3, ev.d * px * 0.85));
          const s = novaMarca("ataque", 0, lenX, m);
          if (ev.rev) { s.rev = true; s.m0 = modulo(ent - lenX / 2, l.comp); s.len = lenX + CAUDA * vBase; }
          else s.m0 = modulo(ent - lenX, l.comp);
          l.segs.push(s);
        } else {
          const len = ev.d * px * 0.92;
          const s = novaMarca("sust", modulo(ent - len, l.comp), len, m);
          s.rev = ev.rev;
          l.segs.push(s);
        }
      }
    }
    if (d.entra) l.entra = d.entra * sessao.tempo;      // em segundos de fita
    if (d.sai) l.sai = d.sai * sessao.tempo;
  });
  for (const l of sessao.lacos) l.o = l.sH;
  depoisDeCarregar();
  sincronizarPreset();
  try { history.replaceState(null, "", "?sessao=" + id); } catch (e) { /* file:// */ }
}

// a peça começa do início, com as faixas entrando (e saindo) na ordem escrita
function sincronizarPreset() {
  if (!sessao.preset) return;
  for (const l of sessao.lacos) {
    calarLaco(l);
    l.o = l.sH;
    l.mudo = false;
    if (l.entra !== undefined) { l.mudo = true; l.entraEm = l.entra; }
    if (l.sai !== undefined) l.saiEm = l.sai;
  }
  tempoFita = 0;
  partitura = [];
}

// =====================================================================
//                      SESSÕES SALVAS (IndexedDB)
// =====================================================================
function abrirBanco() {
  return new Promise((res) => {
    try {
      const r = indexedDB.open("lacos-estudio", 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore("tracks", { keyPath: "id" });
        r.result.createObjectStore("sessoes", { keyPath: "id" });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
function bancoOp(loja, modo, f) {
  return new Promise((res) => {
    if (!banco) { res(null); return; }
    try {
      const tx = banco.transaction(loja, modo);
      const req = f(tx.objectStore(loja));
      tx.oncomplete = () => res(req ? req.result : true);
      tx.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}

function serializarSessao(nome) {
  return {
    id: Date.now() + Math.floor(Math.random() * 1000), nome, criado: Date.now(),
    escala: ESCALAS.indexOf(sessao.escala), transp: sessao.transp, semente, cms: sessao.cms || 19, credito: sessao.credito || null,
    pinos: sessao.pinos.map((p) => ({ c: p.c, r: p.r, rot: p.rot, trilho: p.trilho || null })),
    lacos: sessao.lacos.map((l) => ({
      cor: l.cor, timbre: l.timbre, vogal: l.vogal, vol: l.vol, oitava: l.oitava, mudo: l.mudo, nome: l.nome || null,
      pinos: l.pinos.slice(), voltas: (l.voltas || []).slice(), emendas: l.emendas.map((e) => e / vBase), o: l.o / vBase,
      segs: l.segs.filter((s) => !s.provisorio).map((s) => {
        const d = { tipo: s.tipo, m0: s.m0 / vBase, len: s.len / vBase, midi: s.midi, rev: s.rev, desloc: s.desloc || 0 };
        if (s.tipo === "ataque") d.lenX = s.lenX / vBase;
        if (s.tipo === "rec") Object.assign(d, { a0: s.a0, a1: s.a1, dados: s.amostra.dados, sr: s.amostra.sr, env: s.amostra.env, taxa: s.amostra.taxa });
        return d;
      }),
    })),
  };
}

function salvarSessao() {
  if (!banco) { avisar("este navegador não deixa salvar (IndexedDB indisponível)"); return; }
  const agora = new Date();
  const base = sessao.preset ? "minha versão de " + sessao.nome.split(" · ")[0] : "sessão " + (sessoesSalvas.length + 1);
  const nome = base + " · " + agora.getDate() + "/" + (agora.getMonth() + 1) + " " + agora.getHours() + ":" + String(agora.getMinutes()).padStart(2, "0");
  const d = serializarSessao(nome);
  bancoOp("sessoes", "readwrite", (st) => st.put(d)).then((ok) => {
    if (ok === null) { avisar("não consegui salvar a sessão"); return; }
    sessao.naoSalva = false;
    avisar("sessão salva: " + nome);
    carregarListaSessoes();
  });
}

function carregarListaSessoes() {
  bancoOp("sessoes", "readonly", (st) => st.getAll()).then((lista) => {
    sessoesSalvas = (lista || []).sort((a, b) => b.criado - a.criado);
  });
}

function apagarSessao(id) {
  bancoOp("sessoes", "readwrite", (st) => st.delete(id)).then(() => carregarListaSessoes());
}

function abrirSessao(d) {
  limparSessaoAtual();
  semente = d.semente || 1;
  sessao = {
    escala: ESCALAS[d.escala] || ESCALAS[0], transp: d.transp, lacos: [], preset: null, nome: d.nome, cms: d.cms || 19, credito: d.credito || undefined,
    pinos: d.pinos.map((p) => { const q = { ...p }; if (!q.trilho) delete q.trilho; else q.trilho = { ...q.trilho }; return q; }),
  };
  d.lacos.forEach((e, i) => {
    const l = novoLaco(i, e.cor, e.timbre);
    Object.assign(l, { vogal: e.vogal, vol: e.vol, oitava: e.oitava, mudo: e.mudo, nome: e.nome || undefined, pinos: e.pinos.slice(), voltas: (e.voltas || []).slice() });
    sessao.lacos.push(l);
  });
  calcularLayout();
  d.lacos.forEach((e, i) => {
    const l = sessao.lacos[i];
    geometria(l);
    l.emendas = e.emendas.map((x) => x * vBase);
    l.o = modulo(e.o * vBase, l.comp);
    l.segs = e.segs.map((g) => {
      const s = novaMarca(g.tipo, g.m0 * vBase, g.len * vBase, g.midi);
      s.rev = g.rev; s.desloc = g.desloc || 0;
      if (g.tipo === "ataque") s.lenX = g.lenX * vBase;
      if (g.tipo === "rec") { s.a0 = g.a0; s.a1 = g.a1; s.amostra = { dados: g.dados, sr: g.sr, env: g.env, taxa: g.taxa, dur: g.dados.length / g.sr }; }
      return s;
    });
  });
  depoisDeCarregar();
  try { history.replaceState(null, "", "?seed=" + semente); } catch (e) { /* file:// */ }
  avisar("sessão aberta: " + d.nome);
}

function limparSessaoAtual() {
  fecharEditorNome(false);
  if (gravacao) cancelarGravacao();
  gesto = null;
  if (sessao) calarTudo();
  menuSessoes = false;
}

// =====================================================================
//                          FITA EM MOVIMENTO
// =====================================================================
function avancar(l, dt) {
  l.o = modulo(l.o + vBase * k * dt, l.comp);
  const mh = modulo(l.sH - l.o, l.comp);
  for (const s of l.segs) {
    if (!valido(l, s) || s.provisorio) { if (s.ativo) soltarSeg(l, s); continue; }
    const dentro = modulo(mh - s.m0, l.comp) < s.len && k > 0.02;
    if (dentro && !s.ativo) {
      s.ativo = true;
      if (!l.mudo) {
        s.ev = { cor: l.cor, midi: midiSom(l, s), t0: relogioReal, t1: null, tipo: s.tipo, rev: s.rev };
        partitura.push(s.ev);
      }
      const p = 1 - modulo(mh - s.m0, l.comp) / s.len;
      if (au && !l.mudo) {
        try { s.voz = tocar(l, s, p, modulo(mh - s.m0, l.comp)); } catch (e) { s.voz = null; console.warn("nota não tocou:", e.message); }
      }
    } else if (!dentro && s.ativo) soltarSeg(l, s);
  }
  let alvo = 0;
  for (const s of l.segs) if (s.ativo && !l.mudo && s.tipo !== "ataque") alvo = Math.max(alvo, s.tipo === "rec" ? 0.7 + 0.3 * Math.random() : 0.8);
  if (l.picoPiano) { alvo = Math.max(alvo, l.picoPiano); l.picoPiano *= Math.exp(-dt / 0.9); if (l.picoPiano < 0.01) l.picoPiano = 0; }
  alvo *= limitar(k * 1.4, 0, 1) * limitar(l.vol, 0, 1.2);
  if (gravacao && gravacao.l === l && mic) alvo = limitar(mic.nivel * 5, 0, 1.05);
  l.nivel += (alvo - l.nivel) * (1 - Math.exp(-dt / (alvo > l.nivel ? 0.08 : 0.6)));
}

function soltarSeg(l, s) {
  s.ativo = false;
  if (s.ev) { s.ev.t1 = relogioReal; s.ev = null; }
  if (s.voz) { s.voz.soltar(); s.voz = null; }
}
function calarLaco(l) { for (const s of l.segs) if (s.ativo) soltarSeg(l, s); }
function calarTudo() { sessao.lacos.forEach(calarLaco); }

// =====================================================================
//                               SOM
// =====================================================================
const CODIGO_WORKLET = `
class GravadorLacos extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1024); this.n = 0; }
  process(entradas) {
    const c = entradas[0] && entradas[0][0];
    if (c) for (let i = 0; i < c.length; i++) {
      this.b[this.n++] = c[i];
      if (this.n === this.b.length) { this.port.postMessage(this.b); this.b = new Float32Array(1024); this.n = 0; }
    }
    return true;
  }
}
registerProcessor("gravador-lacos", GravadorLacos);
class GravadorMestre extends AudioWorkletProcessor {
  constructor() {
    super(); this.on = false; this.n = 0; this.f0 = 0;
    this.L = new Float32Array(4096); this.R = new Float32Array(4096);
    this.port.onmessage = (e) => {
      if (e.data.gravar) { this.on = true; this.n = 0; }
      else { this.port.postMessage({ f: this.f0, l: this.L.slice(0, this.n), r: this.R.slice(0, this.n), fim: true }); this.on = false; this.n = 0; }
    };
  }
  process(entradas) {
    if (!this.on) return true;
    const e = entradas[0] || [];
    const l = e[0], r = e[1] || e[0];
    if (this.n === 0) this.f0 = currentFrame;
    for (let i = 0; i < 128; i++) {
      this.L[this.n] = l ? l[i] : 0; this.R[this.n] = r ? r[i] : 0; this.n++;
      if (this.n === 4096) {
        this.port.postMessage({ f: this.f0, l: this.L, r: this.R });
        this.L = new Float32Array(4096); this.R = new Float32Array(4096); this.n = 0; this.f0 = currentFrame + i + 1;
      }
    }
    return true;
  }
}
registerProcessor("gravador-mestre", GravadorMestre);`;

function iniciarAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const A = { ctx, canais: new Map() };
  A.bus = ctx.createGain();
  A.fita = ctx.createGain();
  A.seco = ctx.createGain(); A.seco.gain.value = 0.8;
  A.rev = ctx.createConvolver(); A.rev.buffer = respostaSala(ctx, 5.5);
  A.revG = ctx.createGain(); A.revG.gain.value = 0.55;
  A.master = ctx.createGain(); A.master.gain.value = 0;
  A.master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.8);
  A.comp = ctx.createDynamicsCompressor();
  A.comp.threshold.value = -18; A.comp.ratio.value = 3; A.comp.attack.value = 0.02; A.comp.release.value = 0.4;
  A.analisador = ctx.createAnalyser(); A.analisador.fftSize = 1024;
  A.bus.connect(A.fita);
  A.fita.connect(A.seco).connect(A.master);
  A.fita.connect(A.rev).connect(A.revG).connect(A.master);
  // equalização da mesa: graves um pouco abaixo, brilho um pouco acima
  A.grave = ctx.createBiquadFilter(); A.grave.type = "lowshelf"; A.grave.frequency.value = 170; A.grave.gain.value = -5;
  A.corte = ctx.createBiquadFilter(); A.corte.type = "highpass"; A.corte.frequency.value = 38; A.corte.Q.value = 0.6;
  A.brilho = ctx.createBiquadFilter(); A.brilho.type = "highshelf"; A.brilho.frequency.value = 2800; A.brilho.gain.value = 2.5;
  A.master.connect(A.corte).connect(A.grave).connect(A.brilho).connect(A.comp).connect(A.analisador).connect(ctx.destination);
  // as tracks gravadas tocam por fora do que é gravado na mesa
  A.tracksG = ctx.createGain(); A.tracksG.gain.value = 1; A.tracksG.connect(ctx.destination);
  A.vs = ctx.createConstantSource(); A.vs.offset.value = 0; A.vs.start();
  A.wow = ctx.createOscillator(); A.wow.frequency.value = 0.42;
  A.wowG = ctx.createGain(); A.wowG.gain.value = 5;
  A.wow.connect(A.wowG); A.wow.start();
  A.flut = ctx.createOscillator(); A.flut.frequency.value = 6.3;
  A.flutG = ctx.createGain(); A.flutG.gain.value = 1.2;
  A.flut.connect(A.flutG); A.flut.start();
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  A.ruido = nb;
  const ch = ctx.createBufferSource(); ch.buffer = nb; ch.loop = true;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3500;
  const chG = ctx.createGain(); chG.gain.value = 0.006;
  ch.connect(hp).connect(chG).connect(A.fita); ch.start();
  A.pico = 0; A.vozes = 0;
  A.buf = new Float32Array(A.analisador.fftSize);
  // processadores de gravação (microfone e mesa), sem arquivo extra
  if (ctx.audioWorklet && window.AudioWorkletNode) {
    const url = URL.createObjectURL(new Blob([CODIGO_WORKLET], { type: "application/javascript" }));
    A.moduloPronto = ctx.audioWorklet.addModule(url).then(() => {
      const no = new AudioWorkletNode(ctx, "gravador-mestre", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: "explicit", channelInterpretation: "speakers" });
      const zero = ctx.createGain(); zero.gain.value = 0;
      A.comp.connect(no).connect(zero).connect(ctx.destination);
      no.port.onmessage = (e) => receberMestre(e.data);
      A.mestre = no;
      return true;
    }).catch((e) => { A.erroWorklet = e; return false; });
  } else { A.erroWorklet = "sem AudioWorklet"; A.moduloPronto = Promise.resolve(false); }
  au = A;
  window.__audio = A;
  sincronizarPreset();
}

function respostaSala(ctx, dur) {
  const n = Math.floor(ctx.sampleRate * dur);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const x = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * (i < 400 ? i / 400 : 1);
      const a = 0.55 - 0.45 * t;
      y += a * (x - y);
      d[i] = y;
    }
  }
  return b;
}

function entradaCanal(l) {
  let c = au.canais.get(l.id);
  if (!c) {
    const g = au.ctx.createGain(); g.gain.value = l.vol;
    const pn = au.ctx.createStereoPanner(); pn.pan.value = panDe(l);
    g.connect(pn).connect(au.bus);
    c = { g, pn };
    au.canais.set(l.id, c);
  }
  return c.g;
}
const panDe = (l) => limitar((canalX(l.i) / width) * 1.6 - 0.8, -0.8, 0.8);

function atualizarAudio() {
  const A = au, t = A.ctx.currentTime;
  const cents = 1200 * Math.log2(Math.max(k, 0.03));
  A.vs.offset.setTargetAtTime(cents, t, 0.02);
  A.fita.gain.setTargetAtTime(limitar(k * 1.6, 0, 1), t, 0.04);
  for (const l of sessao.lacos) {
    entradaCanal(l);
    const c = A.canais.get(l.id);
    c.g.gain.setTargetAtTime(l.vol, t, 0.05);
    c.pn.pan.setTargetAtTime(panDe(l), t, 0.1);
  }
  A.analisador.getFloatTimeDomainData(A.buf);
  let p = 0;
  for (let i = 0; i < A.buf.length; i++) p = Math.max(p, Math.abs(A.buf[i]));
  A.pico = p;
}

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// compensação de altura: as notas graves soam mais baixo, para não
// encobrirem as agudas (o ouvido já as acha cheias; a sala as reforça)
const pesoAltura = (m) => limitar(0.36 + (m - 38) * 0.026, 0.36, 1);

function ligarAfinacao(param) { au.vs.connect(param); au.wowG.connect(param); au.flutG.connect(param); }
function desligarAfinacao(param) {
  try { au.vs.disconnect(param); au.wowG.disconnect(param); au.flutG.disconnect(param); } catch (e) { /* já desligado */ }
}

function tocar(l, s, p, resta) {
  const vel = vBase * Math.max(k, 0.05);
  const durResta = resta / vel;
  if (s.tipo === "rec") return tocarGravacao(l, s, p);
  const m = midiSom(l, s), f = mtof(m), peso = pesoAltura(m);
  if (s.tipo === "ataque") {
    l.picoPiano = 1;
    const tb = famDe(l) === "ataque" ? l.timbre : "piano";
    return tocarAtaque(l, tb, f, s.rev ? Math.max(0.15, durResta - (s.lenX / 2) / vel) : 0, peso);
  }
  const tb = famDe(l) === "sust" ? l.timbre : "voz";
  return tocarSust(l, tb, f, s.rev ? Math.max(0.3, durResta) : 0, peso);
}

// notas sustentadas: voz, sopro, órgão. Ao contrário (durRev > 0), crescem
// até o fim da marca e cortam seco.
function tocarSust(l, tb, f, durRev, peso = 1) {
  const ctx = au.ctx, t = ctx.currentTime;
  const out = ctx.createGain(); out.gain.value = 0;
  out.connect(entradaCanal(l));
  const oscs = [], fontes = [];
  const osc = (tipo, fr, det, ganho, destino) => {
    const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = fr; o.detune.value = det;
    const g = ctx.createGain(); g.gain.value = ganho;
    o.connect(g).connect(destino); ligarAfinacao(o.detune); o.start(t); oscs.push(o);
  };
  const ruido = (fq, q, ganho, destino) => {
    const ar = ctx.createBufferSource(); ar.buffer = au.ruido; ar.loop = true;
    const bf = ctx.createBiquadFilter(); bf.type = "bandpass"; bf.frequency.value = fq; bf.Q.value = q;
    const g = ctx.createGain(); g.gain.value = ganho;
    ar.connect(bf).connect(g).connect(destino); ar.start(t, Math.random()); fontes.push(ar);
  };
  const vibrato = (prof, freq, atraso) => {
    const v = ctx.createOscillator(); v.frequency.value = freq;
    const vg = ctx.createGain();
    if (durRev > 0) { vg.gain.setValueAtTime(prof, t); vg.gain.linearRampToValueAtTime(0, t + durRev); }
    else { vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(prof, t + atraso); }
    v.connect(vg); oscs.forEach((o) => vg.connect(o.detune)); v.start(t); fontes.push(v);
  };
  let nivel, ataque, solta;
  if (tb === "sopro") {
    const mix = ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4200;
    mix.connect(lp).connect(out);
    osc("sine", f, 0, 0.75, mix); osc("triangle", f * 2, 2, 0.07, mix); osc("sine", f * 3, -3, 0.035, mix);
    ruido(f * 1.5, 1.4, 0.07, mix);
    vibrato(9, 5.1, 1.6);
    nivel = 0.26; ataque = 0.06; solta = 0.25;
  } else if (tb === "orgao") {
    const mix = ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
    const trem = ctx.createGain(); trem.gain.value = 1;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.8;
    const lg = ctx.createGain(); lg.gain.value = 0.12;
    lfo.connect(lg).connect(trem.gain); lfo.start(t); fontes.push(lfo);
    mix.connect(lp).connect(trem).connect(out);
    [[1, 1], [2, 0.7], [3, 0.45], [4, 0.3], [6, 0.15], [8, 0.1]].forEach(([h, a], i) => osc("sine", f * h, i * 1.5, a * 0.3, mix));
    nivel = 0.24; ataque = 0.025; solta = 0.12;
  } else {
    const vogal = FORMANTES[l.vogal] ? l.vogal : "a";
    const entrada = ctx.createGain();
    for (const [fq, q, g] of FORMANTES[vogal]) {
      const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = fq; b.Q.value = q;
      const gg = ctx.createGain(); gg.gain.value = g * 3.2;
      entrada.connect(b).connect(gg).connect(out);
    }
    const corpo = ctx.createBiquadFilter(); corpo.type = "lowpass"; corpo.frequency.value = 900; corpo.Q.value = 0.5;
    const cg = ctx.createGain(); cg.gain.value = 0.22;
    entrada.connect(corpo).connect(cg).connect(out);
    for (const [tipo, det] of [["sawtooth", 0], ["sawtooth", 9], ["sawtooth", -7], ["triangle", 3]]) osc(tipo, f, det, tipo === "triangle" ? 0.5 : 0.33, entrada);
    vibrato(11, 4.4 + Math.random() * 0.8, 2.2);
    ruido(FORMANTES[vogal][1][0], 2, 0.015, out);
    nivel = 0.3; ataque = l.nome ? 0.12 : 0.45; solta = l.nome ? 0.35 : 0.8;
  }
  nivel *= peso;
  if (durRev > 0) {
    out.gain.setValueAtTime(0.0008, t);
    out.gain.exponentialRampToValueAtTime(nivel * 1.1, t + durRev);
  } else out.gain.setTargetAtTime(nivel, t, ataque);
  au.vozes++;
  let solto = false;
  return {
    soltar() {
      if (solto) return; solto = true;
      const t2 = au.ctx.currentTime;
      const atual = out.gain.value;
      out.gain.cancelScheduledValues(t2);
      out.gain.setValueAtTime(atual, t2);
      const tauS = durRev > 0 ? 0.035 : solta;
      out.gain.setTargetAtTime(0, t2, tauS);
      const fim = t2 + tauS * 7 + 0.1;
      oscs.forEach((o) => { o.stop(fim); o.onended = () => desligarAfinacao(o.detune); });
      fontes.forEach((x) => x.stop(fim));
      setTimeout(() => { au.vozes--; try { out.disconnect(); } catch (e) { /* ok */ } }, (fim - t2) * 1000 + 300);
    },
  };
}

// ataques: piano e sino (parciais) ou corda (Karplus-Strong). Ao contrário,
// cada parcial cresce pela curva do próprio decaimento e tudo corta junto.
function tocarAtaque(l, tb, f, durRev, peso = 1) {
  if (tb === "corda") return tocarCorda(l, f, durRev, peso);
  const spec = PARC[tb] || PARC.piano;
  const ctx = au.ctx, t = ctx.currentTime + (durRev > 0 ? 0.02 : 0);
  const out = ctx.createGain(); out.gain.value = spec.ganho * peso;
  out.connect(entradaCanal(l));
  const brilho = Math.pow(220 / f, 0.35);
  let fim = t;
  for (const [n, a, dec] of spec.p) {
    const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f * n;
    const g = ctx.createGain();
    const D = dec * brilho;
    let ate;
    if (durRev > 0) {
      const curva = new Float32Array(64);
      for (let i = 0; i < 64; i++) curva[i] = a * Math.exp(-((1 - i / 63) * durRev) / (D / 4));
      curva[0] = 0;
      g.gain.setValueAtTime(0, t - 0.01);
      g.gain.setValueCurveAtTime(curva, t, durRev);
      g.gain.setTargetAtTime(0, t + durRev + 0.03, 0.008);
      ate = t + durRev + 0.2;
    } else {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a, t + spec.ataque);
      g.gain.setTargetAtTime(0, t + spec.ataque, D / 4);
      ate = t + D + 0.5;
    }
    fim = Math.max(fim, ate);
    o.connect(g).connect(out);
    ligarAfinacao(o.detune);
    o.start(t); o.stop(ate);
    o.onended = () => desligarAfinacao(o.detune);
  }
  if (spec.martelo) {
    const m = ctx.createBufferSource(); m.buffer = au.ruido;
    const mf = ctx.createBiquadFilter(); mf.type = "lowpass"; mf.frequency.value = 1800;
    const mg = ctx.createGain();
    if (durRev > 0) {
      const fm = t + durRev;
      mg.gain.setValueAtTime(0, t); mg.gain.setValueAtTime(0.0001, fm - 0.06);
      mg.gain.exponentialRampToValueAtTime(0.07, fm); mg.gain.setTargetAtTime(0, fm + 0.005, 0.004);
      m.start(t, Math.random()); m.stop(fm + 0.1);
    } else {
      mg.gain.setValueAtTime(0.08, t); mg.gain.setTargetAtTime(0, t, 0.012);
      m.start(t, Math.random()); m.stop(t + 0.1);
    }
    m.connect(mf).connect(mg).connect(out);
  }
  au.vozes++;
  setTimeout(() => { au.vozes--; try { out.disconnect(); } catch (e) { /* ok */ } }, (fim - ctx.currentTime) * 1000 + 300);
  return { soltar() { /* decai sozinho */ } };
}

// corda dedilhada: um buffer Karplus-Strong por altura, guardado em cache
const cacheCorda = new Map();
function bufCorda(f) {
  const sr = au.ctx.sampleRate;
  const N = Math.max(2, Math.round(sr / f - 0.5));
  if (cacheCorda.has(N)) return cacheCorda.get(N);
  const n = Math.floor(sr * 3.4);
  const d = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < N; i++) { const x = Math.random() * 2 - 1; prev += 0.55 * (x - prev); d[i] = prev; }
  const rho = 0.9965;
  for (let i = N; i < n; i++) d[i] = rho * 0.5 * (d[i - N] + (i - N - 1 >= 0 ? d[i - N - 1] : 0));
  let pico = 0;
  for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(d[i]));
  const fade = Math.floor(sr * 0.3);
  for (let i = 0; i < n; i++) { d[i] *= 0.5 / Math.max(pico, 1e-4); if (i > n - fade) d[i] *= (n - i) / fade; }
  const buf = au.ctx.createBuffer(1, n, sr); buf.copyToChannel(d, 0);
  const inv = au.ctx.createBuffer(1, n, sr);
  const di = new Float32Array(n); for (let i = 0; i < n; i++) di[i] = d[n - 1 - i];
  inv.copyToChannel(di, 0);
  const r = { buf, inv, fReal: sr / (N + 0.5) };
  cacheCorda.set(N, r);
  return r;
}

function tocarCorda(l, f, durRev, peso = 1) {
  const c = bufCorda(f);
  const ctx = au.ctx, t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = durRev > 0 ? c.inv : c.buf;
  src.detune.value = 1200 * Math.log2(f / c.fReal);      // corrige a afinação da linha de atraso inteira
  ligarAfinacao(src.detune);
  const g = ctx.createGain();
  src.connect(g).connect(entradaCanal(l));
  if (durRev > 0) {
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.8 * peso, t + 0.05);
    src.start(t, Math.max(0, c.buf.duration - durRev));
  } else { g.gain.value = 0.8 * peso; src.start(t); }
  src.onended = () => desligarAfinacao(src.detune);
  return { soltar() { /* decai sozinha */ } };
}

// voz gravada: um trecho do buffer, para a frente ou ao contrário
function prepararAmostra(A) {
  if (A.buf || !A.dados) return;
  const n = A.dados.length;
  A.buf = au.ctx.createBuffer(1, n, A.sr); A.buf.copyToChannel(A.dados, 0);
  const di = new Float32Array(n); for (let i = 0; i < n; i++) di[i] = A.dados[n - 1 - i];
  A.inv = au.ctx.createBuffer(1, n, A.sr); A.inv.copyToChannel(di, 0);
}

function tocarGravacao(l, s, p) {
  const A = s.amostra;
  if (!A || !A.dados) return null;
  prepararAmostra(A);
  const ctx = au.ctx, t = ctx.currentTime;
  const D = s.a1 - s.a0;
  const f = s.rev ? s.a1 - p * D : s.a0 + p * D;
  const offset = s.rev ? (1 - f) * A.dur : f * A.dur;
  if (offset > A.dur - 0.03) return null;
  const src = ctx.createBufferSource();
  src.buffer = s.rev ? A.inv : A.buf;
  src.playbackRate.value = A.taxa;
  src.detune.value = (s.desloc || 0) * 100;
  ligarAfinacao(src.detune);
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.62, t + 0.015);
  src.connect(lp).connect(g).connect(entradaCanal(l));
  src.start(t, offset);
  src.onended = () => { desligarAfinacao(src.detune); try { g.disconnect(); } catch (e) { /* ok */ } };
  let solto = false;
  return {
    soltar() {
      if (solto) return; solto = true;
      const t2 = au.ctx.currentTime;
      g.gain.cancelScheduledValues(t2);
      g.gain.setValueAtTime(g.gain.value, t2);
      g.gain.setTargetAtTime(0, t2, 0.02);
      try { src.stop(t2 + 0.15); } catch (e) { /* já parou */ }
    },
  };
}

// ===================== microfone (gravar na fita) =====================
function abrirMicrofone() {
  if (mic) return;
  mic = { pronto: false, erro: null, nivel: 0 };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    mic.erro = "sem suporte";
    avisar("este navegador não deixa gravar (precisa de https ou localhost)");
    return;
  }
  avisar("permita o uso do microfone no navegador…");
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    .then((stream) => { mic.stream = stream; return au.moduloPronto; })
    .then((ok) => {
      if (!ok) throw new Error("sem AudioWorklet");
      const ctx = au.ctx;
      const src = ctx.createMediaStreamSource(mic.stream);
      const node = new AudioWorkletNode(ctx, "gravador-lacos", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
      const zero = ctx.createGain(); zero.gain.value = 0;
      src.connect(node).connect(zero).connect(ctx.destination);
      node.port.onmessage = (e) => receberAmostras(e.data);
      mic.node = node; mic.pronto = true;
      avisar("microfone pronto: segure sobre uma fita e cante");
      if (gesto && gesto.tipo === "espera-mic" && mouseIsPressed) comecarGravacao(gesto.l);
      if (gesto && gesto.tipo === "espera-mic") gesto = null;
    })
    .catch((err) => {
      mic.erro = err;
      avisar("microfone indisponível (" + (err && (err.name || err.message) ? (err.name || err.message) : "erro") + ")");
      gesto = null;
    });
}

function receberAmostras(bloco) {
  let e = 0;
  for (let i = 0; i < bloco.length; i++) e += bloco[i] * bloco[i];
  const rms = Math.sqrt(e / bloco.length);
  mic.nivel = Math.max(rms, mic.nivel * 0.85);
  if (!gravacao) return;
  const A = gravacao.s.amostra;
  A.blocos.push(bloco);
  A.n += bloco.length;
  A.env.push(rms);
  A.dur = A.n / au.ctx.sampleRate;
}

function comecarGravacao(l) {
  if (k < 0.25) { avisar("a fita está parada: solte-a (espaço) para gravar"); return; }
  guardar();
  const mh = modulo(l.sH - l.o, l.comp);
  const s = novaMarca("rec", mh, 0.5, null);
  s.provisorio = true; s.a0 = 0; s.a1 = 1;
  s.amostra = { blocos: [], n: 0, env: [], dur: 0, buf: null, inv: null, dados: null, sr: au.ctx.sampleRate };
  l.segs.push(s);
  gravacao = { l, s, mIni: mh, mPrev: mh, acc: 0 };
}

function atualizarGravacao() {
  const g = gravacao, l = g.l;
  const mh = modulo(l.sH - l.o, l.comp);
  g.acc += Math.max(0, -difCircular(mh - g.mPrev, l.comp));
  g.mPrev = mh;
  g.s.len = Math.max(0.5, g.acc);
  g.s.m0 = modulo(g.mIni - g.s.len, l.comp);
  if (g.acc > Math.min(l.comp * 0.8, 14 * vBase)) { terminarGravacao(); avisar("a gravação ocupou a fita livre e parou sozinha"); }
  else if (!mouseIsPressed) terminarGravacao();
}

function cancelarGravacao() {
  const g = gravacao; gravacao = null;
  const i = g.l.segs.indexOf(g.s);
  if (i >= 0) g.l.segs.splice(i, 1);
}

function terminarGravacao() {
  const g = gravacao; gravacao = null;
  const l = g.l, s = g.s, A = s.amostra;
  const sr = au.ctx.sampleRate;
  if (A.n < sr * 0.3 || s.len < vBase * 0.3) {
    l.segs.splice(l.segs.indexOf(s), 1);
    historico.pop();
    avisar("gravação curta demais: segure por mais tempo");
    return;
  }
  const dados = new Float32Array(A.n);
  let o = 0;
  for (const b of A.blocos) { dados.set(b, o); o += b.length; }
  let media = 0;
  for (let i = 0; i < dados.length; i++) media += dados[i];
  media /= dados.length;
  let pico = 0;
  for (let i = 0; i < dados.length; i++) { dados[i] -= media; pico = Math.max(pico, Math.abs(dados[i])); }
  const ganho = Math.min(10, 0.6 / Math.max(pico, 1e-4));
  const fade = Math.floor(sr * 0.02);
  for (let i = 0; i < dados.length; i++) {
    let w = 1;
    if (i < fade) w = i / fade;
    else if (i > dados.length - fade) w = (dados.length - i) / fade;
    dados[i] *= ganho * w;
  }
  const em = Math.max(...A.env, 1e-4);
  A.env = A.env.map((v) => Math.min(1, v / em));
  A.dados = dados; A.dur = dados.length / sr; A.blocos = null;
  prepararAmostra(A);
  A.taxa = (A.dur * vBase) / s.len;
  s.midi = detectarAltura(dados, sr);
  s.provisorio = false;
  avisar(nomeFaixa(l) + ": voz gravada, " + A.dur.toFixed(1).replace(".", ",") + " s" + (s.midi !== null ? " · perto de " + nomeNota(s.midi) : ""));
}

function detectarAltura(d, sr) {
  const N = 2048, cand = [];
  for (let i = 0; i + N < d.length; i += N / 2) {
    let e = 0;
    for (let j = 0; j < N; j += 2) e += d[i + j] * d[i + j];
    cand.push([e, i]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  const fs = [];
  const lmin = Math.floor(sr / 900), lmax = Math.floor(sr / 70);
  for (const [e, i] of cand.slice(0, 6)) {
    if (e / (N / 2) < 1e-4) continue;
    const r = new Float32Array(lmax + 2);
    let best = 0;
    for (let lag = lmin; lag <= lmax + 1; lag++) {
      let c = 0, e1 = 0, e2 = 0;
      for (let j = 0; j < N - lag; j += 2) { const a = d[i + j], b = d[i + j + lag]; c += a * b; e1 += a * a; e2 += b * b; }
      r[lag] = c / Math.sqrt(e1 * e2 + 1e-12);
      if (r[lag] > best) best = r[lag];
    }
    if (best < 0.75) continue;
    for (let lag = lmin + 1; lag <= lmax; lag++) {
      if (r[lag] >= 0.9 * best && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) { fs.push(sr / lag); break; }
    }
  }
  if (fs.length < 2) return null;
  fs.sort((a, b) => a - b);
  return Math.round(69 + 12 * Math.log2(fs[Math.floor(fs.length / 2)] / 440));
}

// =====================================================================
//              MESA DE GRAVAÇÃO: TRACKS (multitrack simples)
// =====================================================================
// A mesa grava a saída dos laços (depois do compressor). As tracks marcadas
// com ♪ tocam junto enquanto se grava uma nova, mas não entram nela: cada
// track guarda só o que foi tocado ao vivo. O ⬇ da mesa baixa a mix das ♪.
function alternarMesa() {
  if (!au) return;
  if (mesa.fechando) return;
  if (mesa.gravando) { pararMesa(); return; }
  if (!au.mestre) { avisar(au.erroWorklet ? "a gravação de tracks não funciona neste navegador" : "preparando a gravação… tente de novo"); return; }
  const q = au.ctx.currentTime + 0.12;
  mesa.frame0 = Math.round(q * au.ctx.sampleRate);
  mesa.t0 = q; mesa.blocosL = []; mesa.blocosR = []; mesa.n = 0; mesa.picos = [];
  mesa.gravando = true;
  for (const tr of mesa.tracks) { pararTrack(tr); if (tr.junto) tocarTrack(tr, q); }
  au.mestre.port.postMessage({ gravar: true });
  const juntas = mesa.tracks.filter((tr) => tr.junto).length;
  avisar("gravando a track " + proximoNumeroTrack() + (juntas ? " · tocando junto " + juntas + " track" + (juntas > 1 ? "s" : "") : ""));
}

function pararMesa() {
  mesa.gravando = false; mesa.fechando = true;
  au.mestre.port.postMessage({ gravar: false });
  for (const tr of mesa.tracks) pararTrack(tr);
}

function receberMestre(d) {
  if (!mesa.gravando && !mesa.fechando) return;
  let l = d.l, r = d.r;
  const f = d.f;
  if (f + l.length > mesa.frame0 && l.length) {
    if (f < mesa.frame0) { const c = mesa.frame0 - f; l = l.subarray(c); r = r.subarray(c); }
    mesa.blocosL.push(l); mesa.blocosR.push(r); mesa.n += l.length;
    let p = 0;
    for (let i = 0; i < l.length; i += 4) p = Math.max(p, Math.abs(l[i]), Math.abs(r[i]));
    mesa.picos.push(p);
    if (mesa.n > au.ctx.sampleRate * 600 && mesa.gravando) { pararMesa(); avisar("limite de 10 minutos por track"); }
  }
  if (d.fim) concluirMesa();
}

function concluirMesa() {
  mesa.fechando = false;
  const sr = au.ctx.sampleRate;
  if (mesa.n < sr * 0.5) { avisar("track curta demais: descartada"); return; }
  const Lc = new Float32Array(mesa.n), Rc = new Float32Array(mesa.n);
  let o = 0;
  for (let i = 0; i < mesa.blocosL.length; i++) { Lc.set(mesa.blocosL[i], o); Rc.set(mesa.blocosR[i], o); o += mesa.blocosL[i].length; }
  mesa.blocosL = []; mesa.blocosR = [];
  const tr = novaTrack(Lc, Rc, sr, "track " + proximoNumeroTrack());
  avisar(tr.nome + " gravada (" + fmtTempo(Math.max(1, Math.round(tr.dur))) + "): ▶ ouve · ♪ toca junto da próxima · ⬇ baixa o .wav");
}

function proximoNumeroTrack() {
  let n = 0;
  for (const tr of mesa.tracks) { const m = /^track (\d+)$/.exec(tr.nome); if (m) n = Math.max(n, +m[1]); }
  return n + 1;
}

function picosDe(Lc, Rc, bins) {
  const out = [];
  const passo = Math.max(1, Math.floor(Lc.length / bins));
  for (let b = 0; b < bins; b++) {
    let p = 0;
    for (let i = b * passo; i < Math.min(Lc.length, (b + 1) * passo); i += 8) p = Math.max(p, Math.abs(Lc[i]), Math.abs(Rc[i]));
    out.push(p);
  }
  return out;
}

function novaTrack(Lc, Rc, sr, nome) {
  const tr = { id: Date.now() + Math.floor(Math.random() * 1000), nome, sr, L: Lc, R: Rc, dur: Lc.length / sr, junto: true, criado: Date.now() };
  tr.picos = picosDe(Lc, Rc, 40);
  mesa.tracks.push(tr);
  mesa.rol = 0;
  salvarTrackDB(tr);
  return tr;
}

function salvarTrackDB(tr) {
  bancoOp("tracks", "readwrite", (st) => st.put({ id: tr.id, nome: tr.nome, sr: tr.sr, L: tr.L, R: tr.R, junto: tr.junto, criado: tr.criado }));
}

function carregarTracks() {
  bancoOp("tracks", "readonly", (st) => st.getAll()).then((lista) => {
    if (!lista) return;
    for (const d of lista.sort((a, b) => a.criado - b.criado)) {
      if (mesa.tracks.some((t) => t.id === d.id)) continue;
      const tr = { ...d, dur: d.L.length / d.sr };
      tr.picos = picosDe(tr.L, tr.R, 40);
      mesa.tracks.push(tr);
    }
  });
}

function bufTrack(tr) {
  if (!tr.buf) {
    tr.buf = au.ctx.createBuffer(2, tr.L.length, tr.sr);
    tr.buf.copyToChannel(tr.L, 0); tr.buf.copyToChannel(tr.R, 1);
  }
  return tr.buf;
}

function tocarTrack(tr, quando) {
  if (!au) return;
  pararTrack(tr);
  const src = au.ctx.createBufferSource();
  src.buffer = bufTrack(tr);
  src.connect(au.tracksG);
  const q = quando || au.ctx.currentTime + 0.03;
  src.start(q);
  tr.src = src; tr.inicio = q;
  src.onended = () => { if (tr.src === src) tr.src = null; };
}

function pararTrack(tr) {
  if (tr.src) { const s = tr.src; tr.src = null; try { s.stop(); } catch (e) { /* ok */ } }
}

function tocarTudo() {
  if (!au) return;
  if (mesa.gravando) { avisar("pare a gravação primeiro (R)"); return; }
  if (mesa.tracks.some((tr) => tr.src)) { mesa.tracks.forEach(pararTrack); return; }
  const juntas = mesa.tracks.filter((tr) => tr.junto);
  if (!juntas.length) { avisar(mesa.tracks.length ? "marque com ♪ as tracks que devem tocar juntas" : "nenhuma track gravada ainda: aperte ● (R)"); return; }
  const q = au.ctx.currentTime + 0.05;
  juntas.forEach((tr) => tocarTrack(tr, q));
}

function apagarTrack(tr) {
  pararTrack(tr);
  mesa.tracks.splice(mesa.tracks.indexOf(tr), 1);
  bancoOp("tracks", "readwrite", (st) => st.delete(tr.id));
  avisar(tr.nome + " apagada");
}

function wavDe(Lc, Rc, sr) {
  const n = Lc.length;
  const buf = new ArrayBuffer(44 + n * 4);
  const v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, n * 4, true);
  let o = 44;
  for (let i = 0; i < n; i++) {
    const a = limitar(Lc[i], -1, 1), b = limitar(Rc[i], -1, 1);
    v.setInt16(o, a < 0 ? a * 0x8000 : a * 0x7fff, true);
    v.setInt16(o + 2, b < 0 ? b * 0x8000 : b * 0x7fff, true);
    o += 4;
  }
  return new Blob([buf], { type: "audio/wav" });
}

function baixar(blob, nome) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function baixarTrack(tr) {
  baixar(wavDe(tr.L, tr.R, tr.sr), "lacos-" + tr.nome.replace(/\s+/g, "-") + ".wav");
  avisar("baixando " + tr.nome + " (.wav)");
}

function baixarMix() {
  const juntas = mesa.tracks.filter((tr) => tr.junto);
  if (!juntas.length) { avisar("marque com ♪ as tracks da mix"); return; }
  const sr = juntas[0].sr;
  const usadas = juntas.filter((tr) => tr.sr === sr);
  const n = Math.max(...usadas.map((tr) => tr.L.length));
  const Lm = new Float32Array(n), Rm = new Float32Array(n);
  for (const tr of usadas) for (let i = 0; i < tr.L.length; i++) { Lm[i] += tr.L[i]; Rm[i] += tr.R[i]; }
  let p = 0;
  for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(Lm[i]), Math.abs(Rm[i]));
  if (p > 0.98) { const g = 0.98 / p; for (let i = 0; i < n; i++) { Lm[i] *= g; Rm[i] *= g; } }
  baixar(wavDe(Lm, Rm, sr), "lacos-mix-" + usadas.length + "-tracks.wav");
  avisar("baixando a mix de " + usadas.length + " track" + (usadas.length > 1 ? "s" : "") + " (.wav)");
}

// =====================================================================
//                         EDIÇÃO DA FITA
// =====================================================================
function copiaLaco(l) {
  return {
    id: l.id, cor: l.cor, timbre: l.timbre, vogal: l.vogal, vol: l.vol, oitava: l.oitava, mudo: l.mudo, nome: l.nome,
    pinos: l.pinos.slice(), voltas: (l.voltas || []).slice(), emendas: l.emendas.slice(), o: l.o, comp: l.comp,
    segs: l.segs.filter((s) => !s.provisorio).map((s) => ({ ...s, ativo: false, voz: null, ev: null })),
  };
}

function guardar() {
  sessao.modificado = true;
  sessao.naoSalva = true;
  historico.push({
    pinos: sessao.pinos.map((p) => ({ ...p, trilho: p.trilho ? { ...p.trilho } : undefined })),
    lacos: sessao.lacos.map(copiaLaco),
    escala: sessao.escala, transp: sessao.transp,
  });
  if (historico.length > 60) historico.shift();
}

function desfazer() {
  if (gesto || gravacao) return;
  const h = historico.pop();
  if (!h) { avisar("nada a desfazer"); return; }
  calarTudo();
  sessao.pinos = h.pinos;
  sessao.escala = h.escala; sessao.transp = h.transp;
  sessao.lacos = h.lacos.map((e, i) => ({ ...e, i, nivel: 0, segs: e.segs.map((s) => ({ ...s })) }));
  if (ficha && !sessao.lacos.some((l) => l.id === ficha.id)) ficha = null;
  if (ficha) ficha.marca = null;
  recalcular();
  avisar("desfeito");
}

function midiDoLapis(l) {
  const ns = notasEscala();
  let m = notaLapis >= 0 && notaLapis < ns.length ? ns[notaLapis] : ns[Math.floor(Math.random() * ns.length)];
  if (famDe(l) === "ataque") m += 12;
  return m;
}

function largarAtaque(l, m) {
  const lenX = 0.45 * vBase;
  const s = novaMarca("ataque", modulo(m - lenX / 2, l.comp), lenX, midiDoLapis(l));
  l.segs.push(s);
  return s;
}

function cortarEm(l, c) {
  const novas = [];
  for (const s of l.segs) {
    if (s.tipo === "ataque" || s.provisorio || !valido(l, s)) continue;
    const rel = modulo(c - s.m0, l.comp);
    if (rel < 1.5 || rel > s.len - 1.5) continue;
    soltarSeg(l, s);
    const q = (s.len - rel) / s.len;
    const cima = { ...s, m0: modulo(s.m0 + rel, l.comp), len: s.len - rel, rabisco: s.rabisco + 37 };
    s.len = rel;
    if (s.tipo === "rec") {
      const D = s.a1 - s.a0;
      if (!s.rev) { cima.a0 = s.a0; cima.a1 = s.a0 + q * D; s.a0 = s.a0 + q * D; }
      else { cima.a0 = s.a1 - q * D; cima.a1 = s.a1; s.a1 = s.a1 - q * D; }
    }
    novas.push(cima);
  }
  l.segs.push(...novas);
}

function inverterTrecho(l, A, W) {
  guardar();
  cortarEm(l, A); cortarEm(l, A + W);
  for (const s of l.segs) {
    if (s.provisorio || !valido(l, s)) continue;
    if (s.tipo === "ataque") {
      const rel = modulo(s.m0 + s.lenX / 2 - A, l.comp);
      if (rel > W) continue;
      soltarSeg(l, s);
      s.rev = !s.rev;
      s.len = s.rev ? s.lenX + CAUDA * vBase : s.lenX;
      s.m0 = modulo(A + (W - rel) - s.lenX / 2, l.comp);
    } else {
      const rel = modulo(s.m0 - A, l.comp);
      if (rel + s.len > W + 0.5) continue;
      soltarSeg(l, s);
      s.m0 = modulo(A + W - (rel + s.len), l.comp);
      s.rev = !s.rev;
    }
  }
  for (const e of [modulo(A, l.comp), modulo(A + W, l.comp)]) {
    if (l.emendas.every((x) => Math.abs(difCircular(x - e, l.comp)) > 4)) l.emendas.push(e);
  }
  l.flash = { A, W, t: relogioReal };
}

function apagarMarca(l, s) {
  soltarSeg(l, s);
  const c = color(l.cor);
  for (let t = 0; t <= s.len; t += 4) {
    const [x, y] = pontoEm(l, s.m0 + t + l.o);
    if (Math.random() < 0.6) particulas.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 30, vida: 1, c: [red(c), green(c), blue(c)], r: 1.5 + Math.random() * 2 });
  }
  l.segs.splice(l.segs.indexOf(s), 1);
  if (ficha && ficha.marca === s) ficha.marca = null;
}

function apagarEm(l, m) {
  for (let i = l.segs.length - 1; i >= 0; i--) {
    const s = l.segs[i];
    if (s.provisorio || !valido(l, s)) continue;
    if (modulo(m - s.m0 + 4, l.comp) <= s.len + 8) {
      if (!gesto.guardou) { guardar(); gesto.guardou = true; }
      apagarMarca(l, s);
    }
  }
}

// puxar a fita até um pedestal: engancha; se ela já passa por ele, dá uma
// volta inteira (um nó); se já dá a volta, solta
function acaoGancho(l, j) {
  if (!l.pinos.includes(j)) return "enganchar";
  if (!(l.voltas || []).includes(j)) return "volta";
  return l.pinos.length > 1 ? "soltar" : "desatar";
}
const nomeFaixa = (l) => (l.nome ? l.nome.replace(/^(o|a|os|as) /, "") : "faixa " + (l.i + 1));
// o período de um laço na velocidade escolhida
const segundos = (l) => (l.comp / (vBase * Math.pow(2, semitons / 12))).toFixed(1).replace(".", ",") + " s";
function enganchar(l, j, sGrab, jaGuardou = false) {
  const idx = l.pinos.indexOf(j);
  if (!l.voltas) l.voltas = [];
  if (idx >= 0) {
    const acao = acaoGancho(l, j);
    if (!jaGuardou) guardar();
    if (acao === "volta") {
      l.voltas.push(j);
      calarLaco(l); regeometria(l);
      avisar(nomeFaixa(l) + ": um nó no pedestal · laço de " + segundos(l));
      return true;
    }
    l.voltas = l.voltas.filter((x) => x !== j);
    if (acao === "soltar") l.pinos.splice(idx, 1);
    calarLaco(l); regeometria(l);
    avisar(nomeFaixa(l) + (acao === "soltar" ? ": solta do pedestal" : ": nó desfeito") + " · laço de " + segundos(l));
    return true;
  }
  let jn = 0;
  for (let i = 0; i < l.nodeS.length; i++) if (l.nodeS[i] <= sGrab) jn = i;
  if (jn === 0) { avisar("entre os roletes passa a cabeça: puxe a fita por outro trecho"); return false; }
  if (!jaGuardou) guardar();
  l.pinos.splice(jn - 1, 0, j);
  calarLaco(l); regeometria(l);
  avisar(nomeFaixa(l) + ": enganchada · laço de " + segundos(l));
  return true;
}

// pedestal novo: na célula livre da grade mais perto do ponto
function novoPino(x, y) {
  const c = celulaLivreAPerto(x, y);
  if (!c) return -1;
  sessao.pinos.push({ c: c.c, r: c.r, rot: Math.random() * Math.PI * 2 });
  return sessao.pinos.length - 1;
}

function tirarPino(j) {
  sessao.pinos.splice(j, 1);
  const f = (x) => (x > j ? x - 1 : x);
  for (const l of sessao.lacos) { l.pinos = l.pinos.map(f); l.voltas = (l.voltas || []).filter((x) => x !== j).map(f); }
}

function avisar(txt) { aviso = { txt, t: relogioReal }; }

// =====================================================================
//                         ELEMENTOS DE INTERFACE
// =====================================================================
function botao(x, y, w, h, acao, dica, extra) {
  ui.push({ x, y, w, h, acao, dica, ...extra });
  return mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
}
function uiSob(mx, my) {
  for (let i = ui.length - 1; i >= 0; i--) {
    const b = ui[i];
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return b;
  }
  return null;
}

function chip(x, y, w, h, txt, sel, acao, dica, op = {}) {
  const sobre = botao(x, y, w, h, acao, dica, op.extra);
  push();
  noStroke(); fill(0, 0, 0, 22); rect(x + 1.2, y + 1.6, w, h, 3);
  fill(sel ? color(242, 193, 78) : (sobre ? color(246, 238, 214) : color(232, 222, 194))); rect(x, y, w, h, 3);
  if (sel) { stroke(...CARVAO); strokeWeight(1.1); noFill(); rect(x, y, w, h, 3); }
  noStroke(); fill(op.cor || color(40, 34, 30));
  textFont(op.fonte || FONTE); textSize(op.tam || 10); textAlign(CENTER, CENTER);
  text(txt, x + w / 2, y + h / 2 - (op.fonte === FONTE_M ? 2 : 0.5));
  pop();
}

// ícones simples; "claro" = sobre papel, senão sobre o painel escuro da mesa
function iconeBotao(x, y, s, ic, acao, dica, op = {}) {
  const sobre = botao(x, y, s, s, acao, dica, op.extra);
  push();
  noStroke();
  if (op.claro) { fill(0, 0, 0, 20); rect(x + 1, y + 1.5, s, s, 3); fill(sobre ? color(246, 238, 214) : color(232, 222, 194)); }
  else fill(sobre ? color(82, 78, 72) : color(58, 55, 51));
  rect(x, y, s, s, 3);
  const cx = x + s / 2, cy = y + s / 2, r = s * 0.28;
  const c = op.cor || (op.claro ? color(...CARVAO) : color(236, 228, 206));
  stroke(c); fill(c); strokeWeight(1.5); strokeCap(ROUND); strokeJoin(ROUND);
  if (ic === "play") { noStroke(); triangle(cx - r * 0.7, cy - r, cx - r * 0.7, cy + r, cx + r, cy); }
  else if (ic === "stop") { noStroke(); rect(cx - r * 0.8, cy - r * 0.8, r * 1.6, r * 1.6, 1); }
  else if (ic === "pausa") { noStroke(); rect(cx - r * 0.8, cy - r * 0.85, r * 0.55, r * 1.7, 0.5); rect(cx + r * 0.25, cy - r * 0.85, r * 0.55, r * 1.7, 0.5); }
  else if (ic === "rec") { noStroke(); fill(220, 64, 48); circle(cx, cy, r * 2.2); }
  else if (ic === "baixar") {
    noFill(); line(cx, cy - r, cx, cy + r * 0.5); line(cx - r * 0.6, cy - r * 0.1, cx, cy + r * 0.5); line(cx + r * 0.6, cy - r * 0.1, cx, cy + r * 0.5); line(cx - r, cy + r, cx + r, cy + r);
  } else if (ic === "x") { line(cx - r * 0.75, cy - r * 0.75, cx + r * 0.75, cy + r * 0.75); line(cx + r * 0.75, cy - r * 0.75, cx - r * 0.75, cy + r * 0.75); }
  else if (ic === "nota") {
    const cn = op.ativo ? color(242, 193, 78) : color(130, 125, 116);
    noStroke(); fill(cn);
    ellipse(cx - r * 0.45, cy + r * 0.55, r * 1.1, r * 0.85);
    stroke(cn); strokeWeight(1.4);
    line(cx + 0.1, cy + r * 0.5, cx + 0.1, cy - r); line(cx + 0.1, cy - r, cx + r * 0.8, cy - r * 0.35);
  } else if (ic === "mais") { line(cx - r, cy, cx + r, cy); line(cx, cy - r, cx, cy + r); }
  else if (ic === "menos") { line(cx - r, cy, cx + r, cy); }
  else if (ic === "cima") { noStroke(); triangle(cx - r, cy + r * 0.5, cx + r, cy + r * 0.5, cx, cy - r * 0.7); }
  else if (ic === "baixo") { noStroke(); triangle(cx - r, cy - r * 0.5, cx + r, cy - r * 0.5, cx, cy + r * 0.7); }
  pop();
}

// "◂ valor ▸": duas metades clicáveis
function setas(x, y, valor, ant, prox, dica, minW = 0) {
  push();
  textFont(FONTE); textSize(10.5);
  const w = Math.max(textWidth(valor), minW) + 30, h = 17;
  const sA = botao(x, y - 2, w / 2, h, ant, dica), sP = botao(x + w / 2, y - 2, w / 2, h, prox, dica);
  noStroke(); fill(0, 0, 0, 20); rect(x + 1, y - 0.5, w, h, 3);
  fill(sA || sP ? color(246, 238, 214) : color(232, 222, 194)); rect(x, y - 2, w, h, 3);
  fill(...CARVAO, sA ? 255 : 130); textAlign(LEFT, TOP); text("◂", x + 4, y);
  fill(...CARVAO, sP ? 255 : 130); textAlign(RIGHT, TOP); text("▸", x + w - 4, y);
  fill(...CARVAO); textAlign(CENTER, TOP); text(valor, x + w / 2, y);
  pop();
  return w;
}

function rotuloPequeno(txt, x, y) {
  push(); noStroke(); fill(...CARVAO, 140); textFont(FONTE); textSize(9); textAlign(LEFT, TOP);
  text(txt.toUpperCase(), x, y); pop();
}

function desenharDicaUI(dt) {
  const b = uiSob(mouseX, mouseY);
  const chave = b && b.dica ? b.dica + b.x + "," + b.y : "";
  if (chave !== dicaUI.chave) { dicaUI = { chave, t: 0 }; return; }
  dicaUI.t += dt;
  if (!chave || dicaUI.t < 0.4 || mouseIsPressed) return;
  push();
  textFont(FONTE); textSize(10);
  const w = textWidth(b.dica) + 14;
  const x = limitar(mouseX + 12, 4, width - w - 4), y = mouseY - 30 < 4 ? mouseY + 22 : mouseY - 30;
  noStroke(); fill(31, 29, 27, 235); rect(x, y, w, 19, 3);
  fill(244, 239, 228); textAlign(LEFT, CENTER); text(b.dica, x + 7, y + 9);
  pop();
}

// =====================================================================
//                               DESENHO
// =====================================================================
function desenharChao() {
  if (!gChao || gChao.width !== width || gChao.height !== height) {
    if (gChao) gChao.remove();
    gChao = createGraphics(width, height);
    gChao.pixelDensity(pixelDensity());
  }
  const g = gChao, rnd = mulberry32(semente * 5 + 1);
  g.background(...PISO);
  g.noStroke();
  for (let i = 0; i < 70; i++) {
    const x = rnd() * width, y = rnd() * height, r = 60 + rnd() * 240;
    g.fill(rnd() < 0.5 ? 210 : 245, rnd() < 0.5 ? 205 : 240, 196, 10);
    g.ellipse(x, y, r, r * (0.6 + rnd() * 0.8));
  }
  const n = Math.floor(width * height / 60);
  for (let i = 0; i < n; i++) {
    const v = rnd();
    g.fill(v < 0.5 ? 120 : 255, v < 0.5 ? 112 : 255, v < 0.5 ? 100 : 250, 12 + rnd() * 18);
    g.rect(rnd() * width, rnd() * height, 1, 1);
  }
  // a grade: um furo no chão para cada pedestal possível; as colunas que
  // caem sobre uma cabeça de leitura ganham uma linha de giz até ela
  const S = L.sala, nC = sessao ? sessao.lacos.length : L.n;
  g.strokeCap(ROUND);
  for (let c = L.cMin; c <= L.cMax; c++) {
    const x = gradeX(c);
    if (c % 2 === 0 && c >= 0 && c / 2 < nC) {
      g.stroke(255, 255, 255, 70); g.strokeWeight(1.4);
      g.drawingContext.setLineDash([2, 7]);
      g.line(x, gradeY(L.nr - 1) - 14, x, L.deck.y - 4);
      g.drawingContext.setLineDash([]);
    }
  }
  for (let c = L.cMin; c <= L.cMax; c++) {
    if (L.passoC > 1 && c % 2) continue;
    for (let r = 0; r < L.nr; r++) {
      const x = gradeX(c), y = gradeY(r);
      g.noStroke();
      g.fill(255, 255, 255, 60); g.circle(x + 0.8, y + 1, 7);
      g.fill(70, 64, 56, c % 2 ? 36 : 56); g.circle(x, y, 5.5);
    }
  }
  L.chaoChave = L.gx + "," + L.gxBase + "," + L.nr + "," + nC;
}

function desenharPartitura() {
  const h = L.hs, W = width;
  push();
  noStroke();
  fill(...CARVAO);
  rect(0, 0, W, h);
  const usadas = new Set();
  sessao.lacos.forEach((l) => l.segs.forEach((s) => { const m = midiSom(l, s); if (m !== null && !s.provisorio) usadas.add(m); }));
  for (const e of partitura) if (e.midi !== null) usadas.add(e.midi);
  if (usadas.size === 0) notasEscala().forEach((m) => usadas.add(m));
  const lo = Math.min(...usadas) - 2, hi = Math.max(...usadas) + 2;
  const yDe = (m) => (m === null ? 12 : h - 12 - ((m - lo) / (hi - lo)) * (h - 30));
  const x0 = 58, x1 = W - 16;
  textFont(FONTE); textSize(9); textAlign(RIGHT, CENTER);
  let ultimoY = 1e9;
  for (const m of [...usadas].sort((a, b) => a - b)) {
    stroke(255, 255, 255, 11); strokeWeight(1);
    line(x0, yDe(m), x1, yDe(m));
    if (ultimoY - yDe(m) >= 10) {
      noStroke(); fill(255, 255, 255, 80);
      text(nomeNota(m), x0 - 8, yDe(m));
      ultimoY = yDe(m);
    }
  }
  const pxs = (x1 - x0) / 96;
  const agora = relogioReal;
  stroke(255, 255, 255, 14);
  for (let t = Math.floor(agora / 10) * 10; agora - t < 96; t -= 10) {
    const x = x1 - (agora - t) * pxs;
    if (x > x0) line(x, 6, x, h - 6);
  }
  drawingContext.save();
  drawingContext.beginPath(); drawingContext.rect(x0, 0, x1 - x0, h); drawingContext.clip();
  noStroke();
  partitura = partitura.filter((e) => e.t1 === null || agora - e.t1 < 100);
  for (const e of partitura) {
    const xa = x1 - (agora - e.t0) * pxs;
    const xb = e.t1 === null ? x1 : x1 - (agora - e.t1) * pxs;
    const y = yDe(e.midi);
    const c = color(e.cor);
    if (e.tipo === "ataque") {
      if (e.rev) {
        c.setAlpha(140); fill(c);
        triangle(xa, y, xb, y - 3, xb, y + 3);
        c.setAlpha(230); fill(c);
        circle(xb, y, 6);
      } else {
        c.setAlpha(230); fill(c);
        circle(xa, y, 6);
        c.setAlpha(60); fill(c);
        const dec = Math.min(xb, xa + 3.5 * pxs);
        rect(xa, y - 1, Math.max(0, Math.min(dec, x1) - xa), 2);
      }
    } else if (e.tipo === "rec") {
      c.setAlpha(e.t1 === null ? 255 : 200); stroke(c); strokeWeight(1.2);
      for (let x = xa; x < xb; x += 2.5) {
        const a = 1 + 3.2 * noise(e.t0 * 3 + x * 0.09);
        line(x, y - a, x, y + a);
      }
      noStroke();
    } else if (e.rev) {
      c.setAlpha(e.t1 === null ? 255 : 200); fill(c);
      triangle(xa, y, xb, y - 3.2, xb, y + 3.2);
    } else {
      c.setAlpha(e.t1 === null ? 255 : 200); fill(c);
      rect(xa, y - 2.5, Math.max(2, xb - xa), 5, 2.5);
    }
  }
  drawingContext.restore();
  stroke(255, 255, 255, 120); strokeWeight(1);
  line(x1, 6, x1, h - 6);
  noStroke(); fill(255, 255, 255, 160);
  triangle(x1, h - 6, x1 - 4, h, x1 + 4, h);
  const soando = partitura.filter((e) => e.t1 === null).length;
  fill(255, 255, 255, 110); textAlign(LEFT, TOP); textSize(9.5);
  text("PARTITURA · os últimos 90 s", x0, 6);
  if (mesa.gravando && au) {
    fill(240, 90, 70, 200 + 55 * Math.sin(relogioReal * 7));
    text("● gravando a track " + proximoNumeroTrack() + " · " + fmtTempo(Math.max(0, au.ctx.currentTime - mesa.t0)), x0 + 190, 6);
  }
  fill(255, 255, 255, 110); textAlign(RIGHT, TOP);
  text(soando === 0 ? "silêncio" : soando === 1 ? "1 nota" : soando + " notas juntas", x1 - 8, 6);
  pop();
}

// a grafia segue a escala: sustenidos ou bemóis, o que der uma letra por nota
let grafia = { chave: "", nomes: NOTAS_SUST };
function nomesDaEscala() {
  const chave = sessao.escala.nome + "," + sessao.transp;
  if (grafia.chave !== chave) {
    const cls = [...classesEscala()];
    const repetidas = (tab) => cls.length - new Set(cls.map((c) => tab[c].slice(0, 2))).size;
    const rs = repetidas(NOTAS_SUST), rb = repetidas(NOTAS_BEM);
    // no empate, Si♭ e Mi♭ puxam para os bemóis; Fá♯ e Dó♯, para os sustenidos
    const tem = (c) => cls.includes(c);
    const bem = rb < rs || (rb === rs && (tem(10) || tem(3)) && !tem(6) && !tem(1));
    const nomes = (bem ? NOTAS_BEM : NOTAS_SUST).slice();
    if (sessao.escala.grafia && sessao.transp === 0) for (const [c, n] of Object.entries(sessao.escala.grafia)) nomes[c] = n;
    grafia = { chave, nomes };
  }
  return grafia.nomes;
}
function nomeNota(m) { return nomesDaEscala()[modulo(m, 12)] + (Math.floor(m / 12) - 1); }

function desenharPinosBase() {
  push();
  // os trilhos dos afinadores: um rasgo no chão ao longo da grade
  for (const p of sessao.pinos) {
    if (!p.trilho) continue;
    const tr = p.trilho;
    const A = tr.eixo === "v" ? [gradeX(p.c), gradeY(tr.a)] : [gradeX(tr.a), gradeY(p.r)];
    const B = tr.eixo === "v" ? [gradeX(p.c), gradeY(tr.b)] : [gradeX(tr.b), gradeY(p.r)];
    strokeCap(ROUND);
    stroke(255, 255, 255, 150); strokeWeight(9); line(A[0] + 1, A[1] + 1.4, B[0] + 1, B[1] + 1.4);
    stroke(150, 138, 118, 150); strokeWeight(8); line(A[0], A[1], B[0], B[1]);
    stroke(70, 62, 50, 150); strokeWeight(3.4); line(A[0], A[1], B[0], B[1]);
    const lo = Math.ceil(Math.min(tr.a, tr.b)), hi = Math.floor(Math.max(tr.a, tr.b));
    stroke(255, 255, 255, 110); strokeWeight(1.2);
    for (let v = lo; v <= hi; v++) {
      if (tr.eixo === "v") { const y = gradeY(v), x = gradeX(p.c); line(x - 9, y, x - 6, y); line(x + 6, y, x + 9, y); }
      else { const x = gradeX(v), y = gradeY(p.r); line(x, y - 9, x, y - 6); line(x, y + 6, x, y + 9); }
    }
  }
  for (const p of sessao.pinos) {
    const [x, y] = posPino(p);
    noStroke(); fill(0, 0, 0, 12);
    ellipse(x + 4, y + 6, 58, 54);
    stroke(52, 50, 47); strokeWeight(3.2); strokeCap(ROUND);
    for (let t = 0; t < 3; t++) {
      const a = p.rot + t * (Math.PI * 2 / 3);
      line(x, y, x + Math.cos(a) * 32, y + Math.sin(a) * 32);
    }
    noStroke(); fill(30, 29, 27);
    for (let t = 0; t < 3; t++) {
      const a = p.rot + t * (Math.PI * 2 / 3);
      circle(x + Math.cos(a) * 32, y + Math.sin(a) * 32, 7);
    }
  }
  pop();
}

function desenharPinosTopo() {
  push();
  sessao.pinos.forEach((p, idx) => {
    const [x, y] = posPino(p);
    const ctx = drawingContext;
    const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 11);
    if (p.trilho) { g.addColorStop(0, "#fff6d8"); g.addColorStop(0.45, "#d8b25a"); g.addColorStop(1, "#7a5a20"); }
    else { g.addColorStop(0, "#f7f7f5"); g.addColorStop(0.45, "#b9bbbd"); g.addColorStop(1, "#5b5d60"); }
    ctx.fillStyle = g;
    noStroke();
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    stroke(40, 40, 40, 120); strokeWeight(0.8); noFill(); circle(x, y, 20);
    if (ferramenta === "mao" && (idx === pinoHover || idx === arrastando)) {
      stroke(...CARVAO, 140); strokeWeight(1);
      drawingContext.setLineDash([3, 4]);
      circle(x, y, 44);
      drawingContext.setLineDash([]);
    }
  });
  pop();
}

function desenharSombra(l) {
  push();
  noFill();
  strokeJoin(ROUND);
  stroke(0, 0, 0, 20); strokeWeight(11);
  polilinha(l, 4, 6);
  stroke(0, 0, 0, 26); strokeWeight(7);
  polilinha(l, 3, 4);
  pop();
}

function polilinha(l, dx, dy) {
  beginShape();
  for (const p of l.pts) vertex(p[0] + dx, p[1] + dy);
  endShape(CLOSE);
}

function trilha(l, m0, len, passo, desloc) {
  beginShape();
  for (let m = 0; m <= len + 0.01; m += passo) {
    const [x, y, nx, ny] = pontoEm(l, m0 + Math.min(m, len) + l.o);
    const w = desloc(Math.min(m, len));
    vertex(x + nx * w, y + ny * w);
  }
  endShape();
}

function desenharFita(l) {
  push();
  noFill();
  strokeJoin(ROUND);
  if (l.nivel > 0.02) {
    const c = color(l.cor); c.setAlpha(70 * Math.min(1, l.nivel));
    stroke(c); strokeWeight(16);
    polilinha(l, 0, 0);
  }
  const foco = hoverLaco === l.i || (gesto && gesto.l === l) || (gravacao && gravacao.l === l) || (ficha && ficha.id === l.id);
  if (foco) {
    stroke(255, 255, 255, 95); strokeWeight(12);
    polilinha(l, 0, 0);
  }
  stroke(...FITA, l.mudo ? 120 : 255); strokeWeight(6.5);
  polilinha(l, 0, 0);
  stroke(...FITA_CLARA, l.mudo ? 60 : 150); strokeWeight(1.3);
  beginShape();
  for (let t = 0; t < l.pts.length; t++) { const p = l.pts[t], n = l.nrm[t]; vertex(p[0] - n[0] * 1.8, p[1] - n[1] * 1.8); }
  endShape(CLOSE);
  stroke(20, 12, 8, 90); strokeWeight(1);
  const passo = 26;
  for (let m = 0; m < l.comp - passo / 2; m += passo) {
    const [x, y, nx, ny] = pontoEm(l, m + l.o);
    line(x - nx * 2.4, y - ny * 2.4, x - nx * 0.6, y - ny * 0.6);
  }
  for (const e of l.emendas) {
    if (e >= l.comp) continue;
    const [x, y, nx, ny] = pontoEm(l, e + l.o);
    const tx = -ny, ty = nx;
    stroke(214, 218, 222); strokeWeight(5); strokeCap(SQUARE);
    line(x - nx * 3.6, y - ny * 3.6, x + nx * 3.6, y + ny * 3.6);
    stroke(255, 255, 255, 180); strokeWeight(1);
    line(x - nx * 3.6 + tx * 1.5, y - ny * 3.6 + ty * 1.5, x + nx * 3.6 + tx * 1.5, y + ny * 3.6 + ty * 1.5);
    strokeCap(ROUND);
  }
  if (l.flash && relogioReal - l.flash.t < 1.6) {
    const a = 1 - (relogioReal - l.flash.t) / 1.6;
    stroke(255, 250, 230, 200 * a); strokeWeight(10);
    trilha(l, l.flash.A, l.flash.W, 3, () => 0);
  }
  // a marca escolhida no painel da faixa pulsa
  if (ficha && ficha.id === l.id && ficha.marca && valido(l, ficha.marca)) {
    const s = ficha.marca;
    stroke(31, 29, 27, 150 + 100 * Math.sin(relogioReal * 6)); strokeWeight(14);
    trilha(l, s.m0, s.len, 3, () => 0);
    stroke(255, 246, 220); strokeWeight(10);
    trilha(l, s.m0, s.len, 3, () => 0);
  }
  for (const s of l.segs) if (valido(l, s)) desenharMarca(l, s);
  pop();
}

function desenharMarca(l, s) {
  const c = color(l.cor);
  const alfa = l.mudo ? 90 : (s.ativo ? 255 : 215);
  if (s.tipo === "rec") {
    const A = s.amostra, env = A.env, ne = env.length;
    if (!ne) return;
    c.setAlpha(l.mudo ? 80 : (s.ativo ? 255 : 200));
    stroke(c); strokeWeight(1.2);
    const D = s.a1 - s.a0;
    for (let m = 0; m <= s.len; m += 2.2) {
      const p = (s.len - m) / s.len;
      const f = s.rev ? s.a1 - p * D : s.a0 + p * D;
      let v = env[limitar(Math.floor(f * ne), 0, ne - 1)];
      if (s.provisorio) v = Math.min(1, v * 6);
      const a = 0.8 + v * 4.6;
      const [x, y, nx, ny] = pontoEm(l, s.m0 + m + l.o);
      line(x - nx * a, y - ny * a, x + nx * a, y + ny * a);
    }
    c.setAlpha(l.mudo ? 90 : 240); stroke(c); strokeWeight(1.6);
    for (const off of [0, s.len]) {
      const [x, y, nx, ny] = pontoEm(l, s.m0 + off + l.o);
      line(x - nx * 5.5, y - ny * 5.5, x + nx * 5.5, y + ny * 5.5);
    }
    return;
  }
  if (s.tipo === "ataque") {
    c.setAlpha(alfa); stroke(c); strokeWeight(2.6);
    const xc = s.m0 + s.lenX / 2;
    for (const off of [-s.lenX / 2, s.lenX / 2]) {
      const [x, y, nx, ny] = pontoEm(l, xc + off + l.o);
      line(x - nx * 3.2, y - ny * 3.2, x + nx * 3.2, y + ny * 3.2);
    }
    const [x, y, nx, ny] = pontoEm(l, xc + l.o);
    const tx = -ny, ty = nx;
    line(x - nx * 4.5 - tx * 4.5, y - ny * 4.5 - ty * 4.5, x + nx * 4.5 + tx * 4.5, y + ny * 4.5 + ty * 4.5);
    line(x - nx * 4.5 + tx * 4.5, y - ny * 4.5 + ty * 4.5, x + nx * 4.5 - tx * 4.5, y + ny * 4.5 - ty * 4.5);
    if (s.rev) {
      const ini = s.lenX, comp = s.len - s.lenX;
      c.setAlpha(l.mudo ? 60 : 170); stroke(c); strokeWeight(1.4);
      for (const sg of [1, -1]) trilha(l, s.m0 + ini, comp, 3, (m) => sg * 3.6 * (1 - m / comp));
    }
    return;
  }
  c.setAlpha(alfa); stroke(c);
  if (s.rev) {
    strokeWeight(2.2);
    for (const sg of [1, -1]) trilha(l, s.m0, s.len, 3, (m) => sg * (0.4 + 3.4 * (1 - m / s.len)) + (noise(s.rabisco + sg * 40 + m * 0.05) - 0.5) * 1.2);
    strokeWeight(2.4);
    const [x, y, nx, ny] = pontoEm(l, s.m0 + l.o);
    line(x - nx * 4.6, y - ny * 4.6, x + nx * 4.6, y + ny * 4.6);
    return;
  }
  strokeWeight(2.8);
  trilha(l, s.m0, s.len, 3, (m) => (noise(s.rabisco + m * 0.04) - 0.5) * 3.4);
  c.setAlpha(l.mudo ? 40 : 110); stroke(c); strokeWeight(1);
  if (s.len > 6) trilha(l, s.m0 + 2, s.len - 4, 3, (m) => (noise(s.rabisco + 50 + m * 0.07) - 0.5) * 4.6);
  c.setAlpha(l.mudo ? 90 : 230); stroke(c); strokeWeight(1.6);
  for (const off of [0, s.len]) {
    const [x, y, nx, ny] = pontoEm(l, s.m0 + off + l.o);
    line(x - nx * 3.4, y - ny * 3.4, x + nx * 3.4, y + ny * 3.4);
  }
}

function desenharGravador() {
  const d = L.deck;
  push();
  noStroke(); fill(0, 0, 0, 30);
  rect(d.x + 6, d.y + 8, d.w, d.h + 20, 8);
  const ctx = drawingContext;
  const gr = ctx.createLinearGradient(0, d.y, 0, d.y + d.h);
  gr.addColorStop(0, "#d9d6cf"); gr.addColorStop(1, "#b8b4ab");
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(d.x, d.y, d.w, d.h + 20, 8) : ctx.rect(d.x, d.y, d.w, d.h + 20); ctx.fill();
  stroke(255, 255, 255, 22); strokeWeight(1);
  for (let y = d.y + 3; y < d.y + d.h; y += 3) line(d.x + 4, y, d.x + d.w - 4, y);
  stroke(60, 56, 50, 150); noFill();
  rect(d.x + 0.5, d.y + 0.5, d.w - 1, d.h + 19, 8);
  for (const [sx, sy] of [[d.x + 7, d.y + 7], [d.x + d.w - 7, d.y + 7], [d.x + 7, d.y + d.h - 7], [d.x + d.w - 7, d.y + d.h - 7]]) {
    noStroke(); fill(150, 146, 138); circle(sx, sy, 7);
    stroke(80, 76, 70); strokeWeight(1); line(sx - 2, sy - 2, sx + 2, sy + 2);
  }
  desenharMesa();
  for (const l of sessao.lacos) canal(l);
  if (L.addW) desenharMaisFaixa();
  desenharBandeja();
  pop();
}

function desenharMaisFaixa() {
  const a = L.add;
  const sobre = botao(a.x + 4, a.y, a.w - 8, a.h, () => adicionarFaixa(), "adicionar uma faixa");
  push();
  stroke(70, 66, 60, 90); strokeWeight(1); line(a.x, L.deck.y + 30, a.x, L.deck.y + L.deck.h - 8);
  noStroke(); fill(255, 255, 255, sobre ? 60 : 0); rect(a.x + 7, a.y + 6, a.w - 14, a.h - 12, 5);
  noFill(); stroke(70, 66, 60, sobre ? 200 : 110); strokeWeight(1.2);
  drawingContext.setLineDash([4, 4]); rect(a.x + 7, a.y + 6, a.w - 14, a.h - 12, 5); drawingContext.setLineDash([]);
  stroke(60, 56, 50, sobre ? 255 : 160); strokeWeight(2);
  const cx = a.x + a.w / 2, cy = a.y + a.h / 2 - 8;
  line(cx - 7, cy, cx + 7, cy); line(cx, cy - 7, cx, cy + 7);
  noStroke(); fill(60, 56, 50, sobre ? 255 : 160); textFont(FONTE); textSize(8.5); textAlign(CENTER, TOP);
  text("faixa", cx, cy + 14);
  pop();
}

function rotuloCanal(l) {
  if (l.nome) return l.nome.replace(/^(o|a|os|as) /, "");
  const nomes = [];
  for (const s of l.segs) {
    if (!valido(l, s) || s.provisorio) continue;
    const nm = s.tipo === "rec" ? "mic" : nomeNota(s.midi).replace(/-?\d+$/, "");
    if (!nomes.includes(nm)) nomes.push(nm);
  }
  if (nomes.length > 4) return nomes.slice(0, 3).join(" · ") + " …";
  return nomes.join(" · ") || "—";
}

function canal(l) {
  const d = L.deck, cx = canalX(l.i), cw = L.cw;
  const x0 = cx - cw / 2;
  const gravando = gravacao && gravacao.l === l;
  const aberta = ficha && ficha.id === l.id;
  push();
  stroke(70, 66, 60, 90); strokeWeight(1); line(x0, d.y + 30, x0, d.y + d.h - 8);
  const ctx = drawingContext;
  // rótulo de fita crepe: clicar abre o painel da faixa
  const ly = d.y + 40;
  const sobre = botao(cx - cw * 0.42, ly - 13, cw * 0.84, 26, () => alternarFicha(l), "editar a faixa " + (l.i + 1) + ": timbre, notas, oitava, volume");
  push();
  translate(cx, ly + (aberta ? -2 : 0));
  rotate(((l.id * 7919) % 11 - 5) * 0.006);
  noStroke(); fill(0, 0, 0, aberta ? 40 : 25); rect(-cw * 0.4 + 2, -11 + (aberta ? 4 : 2), cw * 0.8, 22);
  fill(aberta ? color(250, 238, 200) : (sobre ? color(244, 235, 208) : color(236, 226, 196))); rect(-cw * 0.4, -11, cw * 0.8, 22);
  stroke(0, 0, 0, 20); line(-cw * 0.4, -11, -cw * 0.4 + 3, 11);
  noStroke();
  fill(l.cor); stroke(0, 0, 0, 70); strokeWeight(0.8); rect(-cw * 0.4 + 3, -7, 5, 14, 1); noStroke();
  fill(40, 34, 30);
  // o texto encolhe (e depois se abrevia) para caber na fita crepe
  textFont(FONTE_M); textAlign(CENTER, CENTER);
  const cabe = cw * 0.8 - 14;
  let rot = rotuloCanal(l), tam = Math.min(19, cw * 0.15);
  textSize(tam);
  if (textWidth(rot) > cabe) { tam = Math.max(12, tam * cabe / textWidth(rot)); textSize(tam); }
  while (textWidth(rot) > cabe && rot.includes(" · ")) rot = rot.slice(0, rot.lastIndexOf(" · ")) + " …";
  while (textWidth(rot) > cabe && rot.length > 3) rot = rot.slice(0, -2).trimEnd() + "…";
  text(rot, 4, -1);
  pop();
  // VU
  const vw = Math.min(70, cw * 0.62), vh = vw * 0.56, vx = cx - vw / 2, vy = d.y + 60;
  noStroke(); fill(30, 28, 26); rect(vx - 3, vy - 3, vw + 6, vh + 6, 3);
  fill(240, 226, 186); rect(vx, vy, vw, vh, 2);
  const pcx = cx, pcy = vy + vh * 1.05, rad = vh * 0.82;
  noFill(); stroke(60, 50, 40, 160); strokeWeight(0.8);
  arc(pcx, pcy, rad * 2, rad * 2, -Math.PI / 2 - 0.85, -Math.PI / 2 + 0.85);
  stroke(190, 50, 40, 200); strokeWeight(2);
  arc(pcx, pcy, rad * 2, rad * 2, -Math.PI / 2 + 0.45, -Math.PI / 2 + 0.85);
  stroke(60, 50, 40, 160); strokeWeight(0.8);
  for (let t = 0; t <= 8; t++) {
    const a = -Math.PI / 2 - 0.85 + (t / 8) * 1.7;
    line(pcx + Math.cos(a) * rad, pcy + Math.sin(a) * rad, pcx + Math.cos(a) * (rad - 4), pcy + Math.sin(a) * (rad - 4));
  }
  noStroke(); fill(gravando ? color(190, 40, 30) : color(60, 50, 40, 170)); textFont(FONTE); textSize(7); textAlign(CENTER, CENTER);
  text(gravando ? "REC" : "VU", pcx, vy + vh * 0.62);
  const tremor = l.nivel > 0.05 ? (noise(l.i * 9, relogioReal * 6) - 0.5) * 0.08 : 0;
  const ang = -Math.PI / 2 - 0.85 + limitar(l.nivel + tremor, 0, 1.05) * 1.7;
  stroke(30); strokeWeight(1.1);
  line(pcx, pcy, pcx + Math.cos(ang) * (rad + 2), pcy + Math.sin(ang) * (rad + 2));
  // período e timbre (também abrem o painel)
  noStroke(); fill(40, 36, 32, 210); textFont(FONTE); textSize(Math.min(10.5, cw * 0.08)); textAlign(CENTER, TOP);
  const oit = l.oitava ? " " + (l.oitava > 0 ? "+" : "−") + Math.abs(l.oitava) + "8ª" : "";
  const txt = segundos(l) + " · " + TIMBRES[l.timbre].nome + oit;
  botao(cx - textWidth(txt) / 2, vy + vh + 8, textWidth(txt), 14, () => alternarFicha(l), "editar a faixa " + (l.i + 1));
  text(txt, cx, vy + vh + 10);
  // botão liga/desliga (vermelho enquanto grava)
  const by = vy + vh + 34;
  botao(cx - 12, by - 12, 24, 24, () => ligarDesligar(l), (l.mudo ? "ligar" : "desligar") + " a faixa (" + (l.i + 1) + ")");
  noStroke(); fill(40, 38, 35); circle(cx, by, 18);
  if (gravando) {
    const a = 0.6 + 0.4 * Math.sin(relogioReal * 9);
    const g3 = ctx.createRadialGradient(cx, by, 1, cx, by, 14);
    g3.addColorStop(0, "rgba(255,170,150," + a + ")"); g3.addColorStop(0.5, "rgba(230,50,35," + a + ")"); g3.addColorStop(1, "rgba(230,50,35,0)");
    ctx.fillStyle = g3; ctx.beginPath(); ctx.arc(cx, by, 14, 0, Math.PI * 2); ctx.fill();
    fill(255, 120, 100); circle(cx, by, 9);
  } else {
    const aceso = !l.mudo;
    if (aceso) {
      const g3 = ctx.createRadialGradient(cx, by, 1, cx, by, 12);
      g3.addColorStop(0, "#ffe7a3"); g3.addColorStop(0.5, "#f2b23c"); g3.addColorStop(1, "rgba(242,178,60,0)");
      ctx.fillStyle = g3; ctx.beginPath(); ctx.arc(cx, by, 12, 0, Math.PI * 2); ctx.fill();
    }
    fill(aceso ? color(255, 220, 140) : color(90, 86, 80)); circle(cx, by, 9);
  }
  // nas peças, as faixas entram (e saem) na ordem escrita
  const prox = l.entraEm !== undefined ? ["entra em ", l.entraEm] : l.saiEm !== undefined ? ["sai em ", l.saiEm] : null;
  if (au && prox) {
    noStroke(); fill(60, 56, 50, 170); textFont(FONTE); textSize(Math.min(8.5, cw * 0.11)); textAlign(CENTER, TOP);
    text(prox[0] + Math.max(0, Math.ceil(prox[1] - tempoFita)) + " s", cx, by + 15);
  }
  pop();
}

// ===================== mesa de gravação =====================
function desenharCarretel(x, y, r, ang) {
  push();
  translate(x, y);
  noStroke(); fill(26, 25, 24); circle(0, 0, r * 2 + 2);
  fill(74, 46, 29); circle(0, 0, r * 1.5);
  fill(180, 182, 186); circle(0, 0, r * 0.7);
  rotate(ang);
  fill(26, 25, 24);
  for (let i = 0; i < 3; i++) { rotate(Math.PI * 2 / 3); ellipse(r * 0.55, 0, r * 0.42, r * 0.32); }
  fill(60); circle(0, 0, r * 0.22);
  pop();
}

function desenharMesa() {
  const M = L.mesa;
  push();
  noStroke(); fill(0, 0, 0, 45); rect(M.x - 2, M.y - 2, M.w + 4, M.h + 4, 6);
  fill(43, 41, 38); rect(M.x, M.y, M.w, M.h, 5);
  const tocando = mesa.tracks.filter((tr) => tr.src);
  if (mesa.gravando || tocando.length) mesa.ang += (deltaTime / 1000) * 2.2;
  desenharCarretel(M.x + 19, M.y + 21, 14, mesa.ang);
  desenharCarretel(M.x + 54, M.y + 21, 14, mesa.ang * 1.3);
  stroke(...FITA); strokeWeight(2); line(M.x + 19, M.y + 36, M.x + 54, M.y + 36);
  let tempo = 0;
  if (mesa.gravando && au) tempo = au.ctx.currentTime - mesa.t0;
  else if (tocando.length && au) tempo = Math.max(...tocando.map((tr) => au.ctx.currentTime - tr.inicio));
  noStroke(); textFont(FONTE); textAlign(LEFT, CENTER);
  textSize(15); fill(mesa.gravando ? color(245, 95, 75) : color(240, 226, 186));
  text(fmtTempo(Math.max(0, tempo)), M.x + 76, M.y + 15);
  textSize(8); fill(200, 190, 170, 160);
  text(mesa.gravando ? "GRAVANDO" : mesa.fechando ? "guardando…" : "TRACKS", M.x + 76, M.y + 31);
  const bx = M.x + M.w - 82;
  iconeBotao(bx, M.y + 9, 24, mesa.gravando ? "stop" : "rec", () => alternarMesa(),
    mesa.gravando ? "parar e guardar a track (R)" : "gravar uma track com o que está tocando (R)", { cor: mesa.gravando ? color(245, 95, 75) : null });
  iconeBotao(bx + 28, M.y + 9, 24, tocando.length ? "stop" : "play", () => tocarTudo(), tocando.length ? "parar as tracks (P)" : "tocar juntas as tracks marcadas com ♪ (P)");
  iconeBotao(bx + 56, M.y + 9, 24, "baixar", () => baixarMix(), "baixar a mix das tracks com ♪ (.wav)");
  stroke(255, 255, 255, 25); strokeWeight(1); line(M.x + 6, M.y + 45, M.x + M.w - 6, M.y + 45);
  // lista de tracks, a mais nova em cima
  const lista = mesa.tracks.slice().reverse();
  const topo = M.y + 50, alt = 21;
  const linhasLivres = (M.y + M.h - 4 - topo) / alt - (mesa.gravando ? 1 : 0);
  const vis = Math.max(1, Math.floor(lista.length > Math.floor(linhasLivres) ? linhasLivres - 0.6 : linhasLivres));
  mesa.rol = limitar(mesa.rol, 0, Math.max(0, lista.length - vis));
  let y = topo;
  if (mesa.gravando) {
    noStroke(); fill(245, 95, 75, 200 + 55 * Math.sin(relogioReal * 7)); circle(M.x + 13, y + alt / 2, 8);
    fill(245, 200, 190); textSize(9.5); textAlign(LEFT, CENTER);
    text("track " + proximoNumeroTrack(), M.x + 26, y + alt / 2);
    stroke(245, 95, 75, 200); strokeWeight(1);
    mesa.picos.slice(-70).forEach((p, i) => { const a = 1 + Math.min(1, p * 1.6) * 7; line(M.x + 92 + i * 1.6, y + alt / 2 - a, M.x + 92 + i * 1.6, y + alt / 2 + a); });
    y += alt;
  }
  if (!lista.length && !mesa.gravando) {
    noStroke(); fill(200, 190, 170, 150); textSize(9); textAlign(LEFT, TOP);
    text("nenhuma track gravada.\n\naperte ● (ou R) para gravar\no que os laços estão tocando;\naperte de novo para parar.", M.x + 10, y + 4);
  }
  lista.slice(mesa.rol, mesa.rol + vis).forEach((tr) => {
    const cy = y + alt / 2;
    iconeBotao(M.x + 4, y + 2, 17, tr.src ? "stop" : "play", () => (tr.src ? pararTrack(tr) : tocarTrack(tr)), tr.src ? "parar " + tr.nome : "ouvir " + tr.nome);
    noStroke(); fill(236, 228, 206); textSize(9.5); textAlign(LEFT, CENTER);
    let nome = tr.nome; while (textWidth(nome) > 52 && nome.length > 3) nome = nome.slice(0, -2) + "…";
    text(nome, M.x + 25, cy);
    fill(200, 190, 170, 150); textSize(8.5);
    text(fmtTempo(Math.max(1, Math.round(tr.dur))), M.x + 79, cy);
    const wx = M.x + 104, ww = 44;
    const prog = tr.src && au ? limitar((au.ctx.currentTime - tr.inicio) / tr.dur, 0, 1) : -1;
    strokeWeight(1);
    tr.picos.forEach((p, i) => {
      const x = wx + (i / tr.picos.length) * ww, a = 0.8 + Math.min(1, p * 1.6) * 7;
      stroke(prog >= 0 && i / tr.picos.length <= prog ? color(242, 193, 78) : color(170, 162, 148, tr.junto ? 200 : 90));
      line(x, cy - a, x, cy + a);
    });
    if (prog >= 0) { stroke(255); line(wx + prog * ww, cy - 8, wx + prog * ww, cy + 8); }
    iconeBotao(M.x + 152, y + 2, 17, "nota", () => { tr.junto = !tr.junto; salvarTrackDB(tr); },
      tr.junto ? "♪ ligado: toca junto ao gravar, no ▶ e na mix" : "♪ desligado: fica de fora", { ativo: tr.junto });
    iconeBotao(M.x + 172, y + 2, 17, "baixar", () => baixarTrack(tr), "baixar " + tr.nome + " (.wav)");
    const chave = "track" + tr.id;
    iconeBotao(M.x + 192, y + 2, 17, "x", () => confirmar(chave, () => apagarTrack(tr)),
      pedindo(chave) ? "clique de novo para apagar" : "apagar " + tr.nome, { cor: pedindo(chave) ? color(245, 95, 75) : null });
    y += alt;
  });
  if (lista.length > vis) {
    noStroke(); fill(200, 190, 170, 150); textSize(8); textAlign(RIGHT, BOTTOM);
    text((mesa.rol + 1) + "–" + Math.min(lista.length, mesa.rol + vis) + " de " + lista.length + " · role para ver as outras", M.x + M.w - 6, M.y + M.h - 3);
  }
  pop();
}

// ===================== bandeja de ferramentas =====================
function celulaFerramenta(i) {
  const b = L.bandeja;
  const cw = b.w / 2, ch = b.h / 3;
  return { x: b.x + (i % 2) * cw, y: b.y + Math.floor(i / 2) * ch, w: cw, h: ch };
}

function desenharBandeja() {
  const b = L.bandeja;
  push();
  noStroke(); fill(0, 0, 0, 40); rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4, 6);
  fill(46, 58, 50); rect(b.x, b.y, b.w, b.h, 5);
  stroke(0, 0, 0, 60); strokeWeight(2); noFill(); line(b.x + 3, b.y + 1.5, b.x + b.w - 3, b.y + 1.5);
  FERRAMENTAS.forEach((f, i) => {
    const c = celulaFerramenta(i);
    const ativo = ferramenta === f.id;
    const sobre = botao(c.x, c.y, c.w, c.h, () => escolherFerramenta(f.id), f.nome + " (" + f.tecla + ")");
    if (ativo) {
      noStroke(); fill(242, 193, 78, 46); rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6, 4);
      stroke(242, 193, 78, 220); strokeWeight(1.4); noFill(); rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6, 4);
    } else if (sobre) {
      noStroke(); fill(255, 255, 255, 18); rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6, 4);
    }
    const ix = c.x + c.w / 2, iy = c.y + c.h * 0.42;
    push(); translate(ix + (ativo ? 3 : 1.5), iy + (ativo ? 4 : 2)); desenharIcone(f.id, 0.9, true); pop();
    push(); translate(ix, iy); desenharIcone(f.id, 0.9, false); pop();
    noStroke(); fill(ativo ? color(250, 225, 160) : color(205, 212, 200, 200));
    textFont(FONTE); textSize(9); textAlign(CENTER, CENTER);
    text(f.nome, ix, c.y + c.h - 10);
    fill(ativo ? color(242, 193, 78, 230) : color(255, 255, 255, 30)); rect(c.x + c.w - 17, c.y + 6, 11, 11, 2);
    fill(ativo ? color(40, 34, 30) : color(205, 212, 200, 170)); textSize(7.5);
    text(f.tecla, c.x + c.w - 11.5, c.y + 11);
  });
  pop();
}

function desenharIcone(id, esc, sombra) {
  push();
  scale(esc);
  strokeJoin(ROUND); strokeCap(ROUND);
  const sb = (cor) => { if (sombra) { noStroke(); fill(0, 0, 0, 70); } else fill(...cor); };
  const tr = (cor, w) => { if (sombra) { stroke(0, 0, 0, 70); } else stroke(...cor); strokeWeight(w); };
  if (id === "mao") {
    if (!sombra) { stroke(60, 45, 35); strokeWeight(1.1); } else noStroke();
    sb([236, 214, 184]);
    rect(-8, -2, 16, 14, 4, 4, 6, 6);
    for (const [x, y] of [[-7.5, -13], [-3.2, -16], [1.2, -15], [5.4, -11]]) rect(x, y, 3.8, 15, 2);
    push(); translate(-8, 4); rotate(-0.9); rect(-2, -10, 4, 11, 2); pop();
  } else if (id === "lapis") {
    rotate(Math.PI / 4);
    if (!sombra) { stroke(60, 40, 20); strokeWeight(1); } else noStroke();
    sb([242, 193, 78]); rect(-4.5, -9, 9, 22, 1.5);
    sb([200, 150, 50]); triangle(-4.5, -9, 4.5, -9, 0, -17);
    sb([70, 60, 50]); rect(-4.5, 1, 9, 3); rect(-4.5, 7, 9, 2);
  } else if (id === "borracha") {
    rotate(-0.45);
    if (!sombra) { stroke(90, 50, 60); strokeWeight(1); } else noStroke();
    sb([242, 160, 180]); rect(-13, -6.5, 26, 13, 3);
    sb([124, 168, 220]); rect(-13, -6.5, 9, 13, 3, 0, 0, 3);
  } else if (id === "tesoura") {
    tr([222, 226, 230], 2.6);
    line(-5, 6, 5, -15); line(5, 6, -5, -15);
    tr([217, 85, 63], 2.6); noFill();
    circle(-6.5, 10, 9); circle(6.5, 10, 9);
    if (!sombra) { noStroke(); fill(60); circle(0, -3.5, 2.6); }
  } else if (id === "gancho") {
    tr([206, 210, 216], 2.8); noFill();
    line(3, -13, 3, 4);
    arc(-2, 4, 10, 12, 0, Math.PI);
    line(-7, 4, -7, 0);
    tr([242, 193, 78], 2); circle(3, -16, 5);
  } else if (id === "voz") {
    tr([190, 194, 200], 2); noFill();
    arc(0, -5, 18, 18, 0, Math.PI);
    line(0, 4, 0, 11); line(-6, 11, 6, 11);
    if (!sombra) { stroke(30); strokeWeight(1); } else noStroke();
    sb([196, 199, 204]); rect(-5, -17, 10, 17, 5);
    if (!sombra) {
      stroke(80, 82, 86, 200); strokeWeight(0.8);
      for (let y = -13; y < -3; y += 2.5) line(-3.5, y, 3.5, y);
    }
  }
  pop();
}

function escolherFerramenta(id) {
  if (gesto || gravacao) return;
  ferramenta = id;
  arrastando = -1;
}

function desenharRolos(l) {
  push();
  const [hx, hy] = cabecaPos(l.i);
  const gravando = gravacao && gravacao.l === l;
  if (gravando) { noStroke(); fill(230, 60, 40, 60 + 40 * Math.sin(relogioReal * 9)); circle(hx, hy + 4, 30); }
  noStroke(); fill(70, 70, 72);
  rect(hx - 10, hy + 2, 20, 11, 2);
  const ctx = drawingContext;
  const g = ctx.createLinearGradient(hx - 9, 0, hx + 9, 0);
  if (gravando) { g.addColorStop(0, "#9a4a40"); g.addColorStop(0.5, "#ffd2c4"); g.addColorStop(1, "#9a4a40"); }
  else { g.addColorStop(0, "#8d9094"); g.addColorStop(0.5, "#eef0f2"); g.addColorStop(1, "#8d9094"); }
  ctx.fillStyle = g; ctx.fillRect(hx - 9, hy + 1, 18, 7);
  stroke(30); strokeWeight(1); line(hx, hy + 1, hx, hy + 8);
  const [ra, rb] = rolos(l.i);
  noStroke(); fill(28, 27, 26); circle(ra.x, ra.y, ra.r * 2 + 1);
  fill(150); circle(ra.x, ra.y, 4);
  const g2 = ctx.createRadialGradient(rb.x - 2, rb.y - 2, 1, rb.x, rb.y, rb.r + 1);
  g2.addColorStop(0, "#f2f2f0"); g2.addColorStop(1, "#7d7f82");
  ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(rb.x, rb.y, rb.r + 0.5, 0, Math.PI * 2); ctx.fill();
  pop();
}

// ===================== cabeçalho =====================
function desenharCabecalho() {
  push();
  const x = L.sala.x0 - 20, xr = L.sala.x1 + 20, y = L.hs + 16;
  noStroke(); fill(...CARVAO);
  textFont(FONTE_T); textStyle(BOLD); textSize(26); textAlign(LEFT, TOP);
  text("LAÇOS", x, y);
  const x2 = x + textWidth("LAÇOS") + 14;
  textStyle(NORMAL); textFont(FONTE); textSize(10.5);
  const escrever = (t, cx, yy, a = 150) => { noStroke(); fill(...CARVAO, a); textFont(FONTE); textSize(10.5); textAlign(LEFT, TOP); text(t, cx, yy); return cx + textWidth(t); };

  // linha 1: subtítulo, botão das sessões, atalhos (?) e o crédito da peça
  const sub = "música para fitas que não terminam";
  let nomeS = (sessao.preset ? "♪ " : "") + sessao.nome;
  if (nomeS.length > 34) nomeS = nomeS.slice(0, 33) + "…";
  nomeS += (sessao.modificado && sessao.preset ? " (alterada)" : "") + "  ▾";
  const ws = textWidth(nomeS) + 14;
  const comSub = x2 + textWidth(sub) + 14 + textWidth("sessão") + 6 + ws + 260 < xr;
  let cx = x2;
  if (comSub) cx = escrever(sub, cx, y + 3, 150) + 14;
  cx = escrever("sessão", cx, y + 3, 150) + 6;
  const sobreS = botao(cx, y, ws, 18, () => { menuSessoes = !menuSessoes; ajuda = false; }, "sessões: as peças especiais, uma nova ao acaso, salvar e abrir", { menu: true });
  noStroke(); fill(0, 0, 0, 20); rect(cx + 1, y + 1.5, ws, 18, 3);
  fill(menuSessoes ? color(242, 193, 78) : (sobreS ? color(246, 238, 214) : color(232, 222, 194))); rect(cx, y, ws, 18, 3);
  fill(...CARVAO); textAlign(LEFT, TOP); text(nomeS, cx + 7, y + 3);
  L.menuX = cx; L.menuY = y + 22;
  const fim1 = cx + ws;
  chip(xr - 20, y, 20, 18, "?", ajuda, () => { ajuda = !ajuda; menuSessoes = false; }, "atalhos do teclado (?)", { tam: 11, extra: { menu: true } });
  L.ajudaX = xr; L.ajudaY = y + 22;
  if (sessao.credito) {
    textSize(9.5);
    const fimC = xr - 30, maxW = fimC - fim1 - 24;
    let txt = "♪ " + sessao.credito;
    const cheio = txt;
    if (textWidth(txt) > maxW) { while (textWidth(txt + "…") > maxW && txt.length > 12) txt = txt.slice(0, -1); txt = txt.trimEnd() + "…"; }
    if (maxW > 80) {
      const w = textWidth(txt) + 14;
      botao(fimC - w, y + 1, w, 16, null, cheio !== txt ? cheio : "a música original desta sessão especial");
      noStroke(); fill(244, 239, 228, 235); rect(fimC - w, y + 1, w, 16, 2);
      fill(150, 90, 20); rect(fimC - w, y + 1, 3, 16, 1);
      fill(...CARVAO, 200); textAlign(LEFT, CENTER); text(txt, fimC - w + 8, y + 9);
    }
    textSize(10.5);
  }

  // linha 2: o transporte (parar/soltar, tempo, velocidade) e a afinação
  const y2 = y + 22;
  cx = x2;
  const parada = parado;
  iconeBotao(cx, y2 - 1, 18, parada ? "play" : "pausa", () => { parado = !parado; }, parada ? "soltar a fita (espaço)" : "parar a fita (espaço)", { claro: true });
  cx += 24;
  botao(cx, y2, textWidth("00:00"), 16, null, "tempo de fita desde o começo da sessão");
  cx = escrever(fmtTempo(tempoFita).padStart(5, " "), cx, y2 + 2, 200) + 16;
  cx = escrever("velocidade", cx, y2 + 2) + 5;
  const cms = ((sessao.cms || 19) * Math.pow(2, semitons / 12)).toFixed(1).replace(".", ",");
  cx += setas(cx, y2 + 2, cms + " cm/s", () => mudarVelocidade(-1), () => mudarVelocidade(1), "mais devagar soa mais grave (↑ ↓, um semitom; 0 volta ao normal)", textWidth("00,0 cm/s")) + 6;
  if (semitons !== 0) cx = escrever((semitons > 0 ? "+" : "−") + Math.abs(semitons) + (Math.abs(semitons) === 1 ? " semitom" : " semitons"), cx, y2 + 2, 200) + 6;
  cx = escrever("· escala", cx + 6, y2 + 2) + 5;
  cx += setas(cx, y2 + 2, sessao.escala.nome, () => mudarEscala(-1), () => mudarEscala(1), "mudar a escala (as marcas vão para a nota mais próxima)") + 6;
  cx = escrever("· transpor", cx + 6, y2 + 2) + 5;
  cx += setas(cx, y2 + 2, (sessao.transp > 0 ? "+" : sessao.transp < 0 ? "−" : "") + Math.abs(sessao.transp), () => mudarTransp(-1), () => mudarTransp(1), "transpor todas as notas, de semitom em semitom", textWidth("+0"));

  // linha 3: a ferramenta e o que ela faz; com o lápis, as notas dele
  const y3 = y + 46;
  const f = FERRAMENTAS.find((q) => q.id === ferramenta);
  noStroke(); fill(...CARVAO); textStyle(BOLD); textAlign(LEFT, TOP);
  text(f.nome.toUpperCase(), x, y3);
  const fw = textWidth(f.nome.toUpperCase());
  textStyle(NORMAL);
  let limiteDica = xr;
  if (ferramenta === "lapis") limiteDica = desenharNotasLapis(xr, y3 - 5, x + fw + 220) - 16;
  let dica = f.dica + "  ·  Z desfaz";
  if (textWidth(dica) > limiteDica - (x + fw + 10)) dica = f.dica;
  while (textWidth(dica) > limiteDica - (x + fw + 10) && dica.length > 8) dica = dica.slice(0, -2).trimEnd() + "…";
  escrever(dica, x + fw + 10, y3, 170);
  pop();
}

// as fichas de nota do lápis, alinhadas à direita; devolve onde começam
function desenharNotasLapis(xr, y, xMin) {
  const ns = notasEscala();
  const rot = ns.map((m) => nomeNota(m)).concat(["acaso"]);
  push();
  textFont(FONTE_M); textSize(18);
  const larg = (esc) => rot.reduce((a, r) => a + textWidth(r) * esc + 14 * esc + 4, 0) + 92;
  const esc = limitar((xr - xMin) / larg(1), 0.6, 1);
  const fs = 18 * esc, ch = Math.max(20, 24 * esc);
  textSize(fs);
  const wsC = rot.map((r) => textWidth(r) + 14 * esc);
  let px = xr - wsC.reduce((a, b) => a + b + 4, 0) + 4;
  const inicio = px - 92;
  textFont(FONTE); textSize(9.5); fill(...CARVAO, 150); noStroke(); textAlign(RIGHT, CENTER);
  text("nota do lápis", px - 10, y + ch / 2);
  rot.forEach((r, i) => {
    const idx = i < ns.length ? i : -1;
    chip(px, y, wsC[i], ch, r, idx === notaLapis, () => { notaLapis = idx; }, idx < 0 ? "uma nota da escala sorteada a cada marca" : "o lápis escreve " + nomeNota(ns[i]), { fonte: FONTE_M, tam: fs });
    px += wsC[i] + 4;
  });
  pop();
  return inicio;
}

function mudarVelocidade(d) { semitons = limitar(semitons + d, -12, 12); }

// cartão com os atalhos do teclado
let ajuda = false;
function desenharAjuda() {
  if (!ajuda) return;
  const linhas = [
    ["M L B T G V", "escolhem a ferramenta"],
    ["espaço", "para ou solta a fita"],
    ["↑ ↓", "velocidade da fita, de semitom em semitom"],
    ["0", "volta à velocidade normal"],
    ["1 – 8", "liga ou desliga uma faixa"],
    ["Z", "desfaz a última edição"],
    ["R  ·  P", "grava uma track na mesa · toca as tracks"],
    ["N", "nova sessão ao acaso"],
    ["S", "salva a imagem da tela"],
    ["Esc", "fecha os painéis · volta para a mão"],
  ];
  const W = 380, H = 66 + linhas.length * 19 + 12;
  const x = limitar(L.ajudaX - W, 8, width - W - 8), y0 = L.ajudaY;
  push();
  noStroke(); fill(0, 0, 0, 45); rect(x + 4, y0 + 6, W, H, 8);
  fill(244, 239, 228); rect(x, y0, W, H, 8);
  stroke(...CARVAO, 60); noFill(); rect(x + 0.5, y0 + 0.5, W - 1, H - 1, 8);
  botao(x, y0, W, H, null, undefined, { menu: true });
  noStroke(); fill(...CARVAO, 200); textFont(FONTE); textSize(10); textAlign(LEFT, TOP);
  text("Cada faixa do gravador lê um laço de fita: o comprimento\ndo laço é o seu período. Clique no rótulo de uma faixa\npara mudar o timbre, as notas e o volume dela.", x + 14, y0 + 12);
  let y = y0 + 66;
  for (const [k, d] of linhas) {
    fill(232, 222, 194); textSize(9.5);
    const kw = textWidth(k) + 10;
    rect(x + 14, y - 2, kw, 15, 2);
    fill(...CARVAO); textAlign(LEFT, TOP); text(k, x + 19, y);
    fill(...CARVAO, 170); text(d, x + 104, y);
    y += 19;
  }
  pop();
}

function desenharMenuSessoes() {
  if (!menuSessoes) return;
  const W = 380, x = limitar(L.menuX, 8, width - W - 8), y0 = L.menuY;
  const nP = Object.keys(PRESETS).length;
  // as sessões salvas que cabem na tela
  const cabem = Math.max(1, Math.floor((height - 12 - y0 - (40 + (nP + 1) * 24 + 50 + 24)) / 24));
  const salvas = sessoesSalvas.slice(0, cabem);
  const H = 40 + (nP + 1) * 24 + 50 + 24 + Math.max(1, salvas.length) * 24 + (sessoesSalvas.length > salvas.length ? 14 : 0) + 6;
  push();
  noStroke(); fill(0, 0, 0, 45); rect(x + 4, y0 + 6, W, H, 8);
  fill(244, 239, 228); rect(x, y0, W, H, 8);
  stroke(...CARVAO, 60); noFill(); rect(x + 0.5, y0 + 0.5, W - 1, H - 1, 8);
  botao(x, y0, W, H, null, undefined, { menu: true });
  let y = y0 + 12;
  const item = (txt, acao, dica, op = {}) => {
    const s = botao(x + 6, y, W - 12 - (op.margem || 0), 22, acao, dica, { menu: true });
    noStroke(); if (s) { fill(232, 222, 194); rect(x + 6, y, W - 12 - (op.margem || 0), 22, 3); }
    fill(op.cor || color(...CARVAO)); textFont(FONTE); textSize(op.tam || 10.5); textAlign(LEFT, CENTER);
    text(txt, x + 14, y + 11);
    y += 24;
  };
  const deNovo = (ch) => (pedindo(ch) ? "  · clique de novo" : "");
  rotuloPequeno("peças escritas para laços", x + 14, y); y += 16;
  for (const [id, P] of Object.entries(PRESETS)) {
    const ch = "abrir" + id;
    item("♪ " + P.menu + deNovo(ch), () => trocarSessaoPor(ch, () => { carregarPreset(id); avisar(P.aviso); }), P.dica, { cor: color(150, 90, 20) });
  }
  item("◇ nova sessão ao acaso  (N)" + deNovo("novaN"), () => trocarSessaoPor("novaN", trocarSessao), "pedestais, laços e notas sorteados");
  stroke(...CARVAO, 40); line(x + 12, y + 5, x + W - 12, y + 5); y += 14;
  rotuloPequeno("salvas neste navegador", x + 14, y); y += 16;
  item("↓ salvar a sessão atual", () => { salvarSessao(); menuSessoes = false; }, "guarda pedestais, faixas, timbres, notas e vozes gravadas");
  if (!salvas.length) {
    noStroke(); fill(...CARVAO, 120); textFont(FONTE); textSize(9.5); textAlign(LEFT, CENTER);
    text("nenhuma sessão salva ainda", x + 14, y + 11); y += 24;
  }
  for (const d of salvas) {
    const chave = "sessao" + d.id;
    const yy = y;
    const chA = "abrirS" + d.id;
    item(d.nome + deNovo(chA), () => trocarSessaoPor(chA, () => abrirSessao(d)), "abrir " + d.nome, { margem: 30, tam: 10 });
    iconeBotao(x + W - 32, yy + 2, 18, "x", () => confirmar(chave, () => { apagarSessao(d.id); avisar("sessão apagada"); }),
      pedindo(chave) ? "clique de novo para apagar" : "apagar esta sessão", { claro: true, cor: pedindo(chave) ? color(200, 60, 45) : null, extra: { menu: true } });
  }
  if (sessoesSalvas.length > salvas.length) {
    noStroke(); fill(...CARVAO, 120); textFont(FONTE); textSize(9); textAlign(LEFT, TOP);
    text("+ " + (sessoesSalvas.length - salvas.length) + " mais antigas (apague algumas para vê-las)", x + 14, y);
  }
  pop();
}

// ===================== painel de uma faixa =====================
function alternarFicha(l) {
  if (ficha && ficha.id === l.id) ficha = null;
  else ficha = { id: l.id, marca: null };
  menuSessoes = false;
}

function nomeMarca(l, s) {
  let t;
  if (s.tipo === "rec") t = "mic" + (s.desloc ? (s.desloc > 0 ? " +" : " −") + Math.abs(s.desloc) : "");
  else t = nomeNota(midiSom(l, s));
  return (s.rev ? "‹" : "") + t;
}

function desenharFicha() {
  if (!ficha) return;
  const l = sessao.lacos.find((q) => q.id === ficha.id);
  if (!l) { ficha = null; return; }
  const marcas = l.segs.filter((s) => !s.provisorio && valido(l, s)).sort((a, b) => a.m0 - b.m0);
  if (ficha.marca && !marcas.includes(ficha.marca)) ficha.marca = null;
  const W = 330, pad = 12, chipW = 58;
  const porLinha = Math.floor((W - 2 * pad + 4) / (chipW + 4));
  const mostradas = marcas.slice(0, porLinha * 4);
  const nLin = Math.max(1, Math.ceil(mostradas.length / porLinha));
  const H = 44 + 66 + (l.timbre === "voz" ? 30 : 0) + 32 + 18 + nLin * 27 + 36 + 38;
  const x = limitar(canalX(l.i) - W / 2, 8, width - W - 8);
  const y = Math.max(L.hs + 6, L.deck.y - 12 - H);
  push();
  noStroke(); fill(0, 0, 0, 45); rect(x + 4, y + 6, W, H, 8);
  fill(244, 239, 228); rect(x, y, W, H, 8);
  stroke(...CARVAO, 60); noFill(); rect(x + 0.5, y + 0.5, W - 1, H - 1, 8);
  noStroke(); fill(244, 239, 228);
  const bx = limitar(canalX(l.i), x + 20, x + W - 20);
  if (y + H < L.deck.y - 2) triangle(bx - 8, y + H - 1, bx + 8, y + H - 1, bx, y + H + 9);
  botao(x, y, W, H, null);
  let cy = y + pad;
  fill(l.cor); stroke(0, 0, 0, 70); strokeWeight(0.8); rect(x + pad, cy + 1, 8, 17, 2); noStroke();
  fill(...CARVAO); textFont(FONTE_T); textStyle(BOLD); textSize(15); textAlign(LEFT, CENTER);
  const maxT = W - 2 * pad - 70;
  let titulo = "FAIXA " + (l.i + 1) + (l.nome ? " · " + l.nome.replace(/^(o|a|os|as) /, "").toUpperCase() : "");
  if (textWidth(titulo) > maxT) { while (textWidth(titulo + "…") > maxT && titulo.length > 10) titulo = titulo.slice(0, -1); titulo = titulo.trimEnd() + "…"; }
  const editando = editorNome && editorNome.l === l;
  if (!editando) text(titulo, x + pad + 14, cy + 9);
  const tW = editando ? maxT : textWidth(titulo);
  // o nome: clicar no título (ou no lápis) para renomear
  const yNome = cy - 3;
  const sobreN = botao(x + pad + 12, yNome, tW + 24, 24, () => renomearFaixa(l, x + pad + 12, yNome, maxT), "renomear a faixa");
  noStroke(); fill(...CARVAO, sobreN ? 230 : 120); textStyle(NORMAL); textSize(14);
  text("✎", x + pad + 18 + tW, cy + 9);
  textFont(FONTE); textSize(9.5); fill(...CARVAO, 140);
  text("laço de " + segundos(l) + " · " + marcas.length + (marcas.length === 1 ? " marca" : " marcas") + (l.mudo ? " · desligada" : ""), x + pad + 14, cy + 27);
  iconeBotao(x + W - pad - 20, cy - 1, 20, "x", () => { ficha = null; }, "fechar (Esc)", { claro: true });
  cy += 44;
  rotuloPequeno("timbre", x + pad, cy); cy += 14;
  const tw = (W - 2 * pad - 8) / 3;
  ORDEM_TIMBRES.forEach((id, i) => {
    chip(x + pad + (i % 3) * (tw + 4), cy + Math.floor(i / 3) * 25, tw, 21, TIMBRES[id].nome, l.timbre === id, () => mudarTimbre(l, id), TIMBRES[id].dica);
  });
  cy += 52;
  if (l.timbre === "voz") {
    rotuloPequeno("vogal", x + pad, cy + 6);
    ["a", "e", "i", "o", "u"].forEach((v, i) => chip(x + pad + 54 + i * 34, cy, 30, 20, v, l.vogal === v, () => { guardar(); l.vogal = v; calarLaco(l); }, "cantar em \"" + v + "\""));
    cy += 30;
  }
  rotuloPequeno("oitava", x + pad, cy + 6);
  iconeBotao(x + pad + 54, cy, 20, "menos", () => { if (l.oitava > -2) { guardar(); l.oitava--; calarLaco(l); } }, "uma oitava abaixo", { claro: true });
  noStroke(); fill(...CARVAO); textFont(FONTE); textSize(11); textAlign(CENTER, CENTER);
  text((l.oitava > 0 ? "+" : l.oitava < 0 ? "−" : "") + Math.abs(l.oitava), x + pad + 88, cy + 10);
  iconeBotao(x + pad + 102, cy, 20, "mais", () => { if (l.oitava < 2) { guardar(); l.oitava++; calarLaco(l); } }, "uma oitava acima", { claro: true });
  rotuloPequeno("volume", x + pad + 146, cy + 6);
  const sx = x + pad + 200, sw = W - 2 * pad - 200;
  botao(sx - 6, cy, sw + 12, 20, null, "volume da faixa: " + Math.round(l.vol * 100) + "%", { arrasto: (mx) => { l.vol = limitar((mx - sx) / sw, 0, 1) * 1.5; } });
  stroke(...CARVAO, 70); strokeWeight(3); line(sx, cy + 10, sx + sw, cy + 10);
  stroke(l.cor); line(sx, cy + 10, sx + (l.vol / 1.5) * sw, cy + 10);
  stroke(...CARVAO); strokeWeight(1); line(sx + sw / 1.5, cy + 5, sx + sw / 1.5, cy + 15);
  noStroke(); fill(...CARVAO); circle(sx + (l.vol / 1.5) * sw, cy + 10, 11);
  cy += 32;
  rotuloPequeno("notas na fita · clique numa para mudá-la", x + pad, cy); cy += 16;
  if (!marcas.length) {
    noStroke(); fill(...CARVAO, 130); textFont(FONTE); textSize(9.5); textAlign(LEFT, CENTER);
    text("fita vazia: escreva com o lápis (L) ou grave a voz (V)", x + pad, cy + 11);
  }
  mostradas.forEach((s, i) => {
    chip(x + pad + (i % porLinha) * (chipW + 4), cy + Math.floor(i / porLinha) * 27, chipW, 23, nomeMarca(l, s), ficha.marca === s,
      () => { ficha.marca = ficha.marca === s ? null : s; }, s.rev ? "esta marca toca ao contrário" : (s.tipo === "rec" ? "voz gravada" : "a " + (i + 1) + "ª marca da fita"), { fonte: FONTE_M, tam: 17 });
  });
  if (marcas.length > mostradas.length) { noStroke(); fill(...CARVAO, 130); textFont(FONTE); textSize(9); textAlign(RIGHT, TOP); text("+" + (marcas.length - mostradas.length) + " marcas", x + W - pad, cy - 16); }
  cy += nLin * 27 + 6;
  const s = ficha.marca;
  if (s) {
    const sem = s.tipo === "rec";
    iconeBotao(x + pad, cy, 22, "baixo", () => mexerNaMarca(l, s, () => { if (sem) s.desloc = Math.max(-12, (s.desloc || 0) - 1); else s.midi = passoEscala(s.midi, -1); }), sem ? "um semitom abaixo" : "um grau da escala abaixo", { claro: true });
    noStroke(); fill(...CARVAO); textFont(FONTE_M); textSize(20); textAlign(CENTER, CENTER);
    text(nomeMarca(l, s), x + pad + 58, cy + 9);
    iconeBotao(x + pad + 94, cy, 22, "cima", () => mexerNaMarca(l, s, () => { if (sem) s.desloc = Math.min(12, (s.desloc || 0) + 1); else s.midi = passoEscala(s.midi, 1); }), sem ? "um semitom acima" : "um grau da escala acima", { claro: true });
    if (!sem) chip(x + pad + 124, cy, 58, 22, "acaso", false, () => mexerNaMarca(l, s, () => { s.midi = midiAcaso(l); }), "sortear outra nota da escala");
    chip(x + pad + 186, cy, 54, 22, "apagar", false, () => { guardar(); apagarMarca(l, s); }, "apagar esta marca da fita");
    chip(x + pad + 244, cy, W - 2 * pad - 244, 22, "virar", false, () => {
      inverterTrecho(l, s.m0, s.tipo === "ataque" ? s.lenX : s.len);
      ficha.marca = null;
    }, "cortar e emendar esta marca ao contrário");
  } else {
    noStroke(); fill(...CARVAO, 120); textFont(FONTE); textSize(9.5); textAlign(LEFT, CENTER);
    text(marcas.length ? "escolha uma nota para mudar, apagar ou virar" : "", x + pad, cy + 11);
  }
  cy += 36;
  const bw = (W - 2 * pad - 8) / 3;
  chip(x + pad, cy, bw, 24, "sortear notas", false, () => {
    guardar();
    for (const q of l.segs) if (q.tipo !== "rec") { soltarSeg(l, q); q.midi = midiAcaso(l); }
  }, "uma nota nova da escala para cada marca");
  const ch1 = "limpar" + l.id, ch2 = "remover" + l.id;
  chip(x + pad + bw + 4, cy, bw, 24, pedindo(ch1) ? "certeza?" : "limpar a fita", pedindo(ch1), () => confirmar(ch1, () => {
    guardar(); calarLaco(l); l.segs = []; ficha.marca = null; avisar("fita limpa (Z desfaz)");
  }), "apagar todas as marcas desta faixa");
  chip(x + pad + 2 * (bw + 4), cy, bw, 24, pedindo(ch2) ? "certeza?" : "remover faixa", pedindo(ch2), () => confirmar(ch2, () => removerFaixa(l)),
    sessao.lacos.length > 1 ? "tirar esta faixa do gravador" : "é a única faixa", { cor: color(170, 50, 35) });
  pop();
}

// ===================== renomear uma faixa =====================
let editorNome = null;
function renomearFaixa(l, x, y, w) {
  fecharEditorNome(true);
  const el = document.createElement("input");
  el.type = "text"; el.value = l.nome || ""; el.placeholder = "nome da faixa " + (l.i + 1); el.maxLength = 28;
  el.setAttribute("aria-label", "nome da faixa " + (l.i + 1));
  Object.assign(el.style, {
    position: "fixed", left: x + "px", top: y + "px", width: w + "px", height: "24px", boxSizing: "border-box",
    font: '700 14px "IBM Plex Sans Condensed", sans-serif', color: "#1f1d1b", background: "#fffaf0",
    border: "1.5px solid #1f1d1b", borderRadius: "3px", padding: "0 6px", outline: "none", zIndex: 20,
  });
  const parar = (e) => e.stopPropagation();
  for (const ev of ["mousedown", "mouseup", "pointerdown", "pointerup", "click", "dblclick", "keyup", "keypress", "wheel"]) el.addEventListener(ev, parar);
  el.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") fecharEditorNome(true);
    else if (e.key === "Escape") fecharEditorNome(false);
  });
  document.body.appendChild(el);
  editorNome = { el, l };
  // o foco vem depois do clique que abriu a caixa (senão o próprio clique a fecha)
  setTimeout(() => {
    if (!editorNome || editorNome.el !== el) return;
    el.focus(); el.select();
    el.addEventListener("blur", () => fecharEditorNome(true));
  }, 30);
}
function fecharEditorNome(salvar) {
  if (!editorNome) return;
  const { el, l } = editorNome;
  editorNome = null;
  if (salvar) {
    const v = el.value.trim().slice(0, 28);
    if (v !== (l.nome || "")) {
      guardar();
      l.nome = v || undefined;
      avisar(v ? "faixa " + (l.i + 1) + " agora se chama " + v : "faixa " + (l.i + 1) + " sem nome");
    }
  }
  el.remove();
}

function desenharAviso() {
  if (!aviso) return;
  const idade = relogioReal - aviso.t;
  if (idade > 4.5) { aviso = null; return; }
  const a = idade < 3.7 ? 1 : 1 - (idade - 3.7) / 0.8;
  push();
  textFont(FONTE); textSize(11.5);
  const w = textWidth(aviso.txt) + 34;
  const cx = (L.sala.x0 + L.sala.x1) / 2, cy = L.hs + 94;
  rectMode(CENTER); noStroke();
  fill(31, 29, 27, 220 * a); rect(cx, cy, w, 26, 13);
  fill(244, 239, 228, 255 * a); textAlign(CENTER, CENTER);
  text(aviso.txt, cx, cy - 1);
  pop();
}

function desenharConvite() {
  push();
  const cx = (L.sala.x0 + L.sala.x1) / 2, cy = (L.sala.y0 + L.sala.y1) / 2;
  const a = 0.75 + 0.25 * Math.sin(relogioReal * 2.2);
  noStroke(); fill(31, 29, 27, 215);
  rectMode(CENTER);
  rect(cx, cy, 300, 64, 32);
  fill(242, 193, 78, 255 * a);
  circle(cx - 112, cy, 14);
  fill(244, 239, 228);
  textFont(FONTE); textSize(13); textAlign(LEFT, CENTER);
  text("clique para ligar o gravador", cx - 92, cy - 7);
  fill(244, 239, 228, 140); textSize(10);
  text("(use fones ou caixas de som)", cx - 92, cy + 11);
  pop();
}

function etiqueta(txt, x, y) {
  push();
  textFont(FONTE); textSize(10);
  const w = textWidth(txt) + 12;
  noStroke(); fill(0, 0, 0, 30); rect(x + 1.5, y + 2, w, 17, 2);
  fill(244, 239, 228, 240); rect(x, y, w, 17, 2);
  fill(...CARVAO); textAlign(LEFT, CENTER);
  text(txt, x + 6, y + 8);
  pop();
}

function desenharGesto() {
  // arrastar um pedestal muda o comprimento (o período) dos laços que passam nele
  if (ferramenta === "mao" && !gesto) {
    const j = arrastando >= 0 ? arrastando : pinoHover;
    if (j >= 0 && sessao.pinos[j] && !uiSob(mouseX, mouseY)) {
      const [px, py] = posPino(sessao.pinos[j]);
      const ls = sessao.lacos.filter((l) => l.pinos.includes(j));
      let txt = ls.map((l) => nomeFaixa(l) + ": " + segundos(l)).join(" · ");
      if (!txt) txt = "nenhuma fita passa aqui";
      if (sessao.pinos[j].trilho && arrastando < 0) txt = "afinador: corre no trilho · " + txt;
      etiqueta(txt, px + 26, py - 34);
    }
  }
  if (gravacao) {
    const g = gravacao;
    etiqueta("● gravando na faixa " + (g.l.i + 1) + " · " + (g.acc / vBase).toFixed(1).replace(".", ",") + " s · solte para parar", mouseX + 22, mouseY - 34);
  }
  if (!gesto) return;
  push();
  if (gesto.tipo === "lapis") {
    const l = gesto.l;
    const txt = gesto.s ? nomeNota(midiSom(l, gesto.s)) + " · " + (Math.max(gesto.s.len, DUR_MIN_VOZ * vBase) / vBase).toFixed(1).replace(".", ",") + " s"
      : gesto.ult ? nomeNota(midiSom(l, gesto.ult)) + " · segure para repetir" : "";
    if (txt) etiqueta(txt, mouseX + 22, mouseY - 34);
  } else if (gesto.tipo === "tesoura") {
    const l = gesto.l, a = Math.min(0, gesto.acc), w = Math.abs(gesto.acc);
    if (w > 1) {
      noFill(); stroke(...CARVAO, 200); strokeWeight(13);
      trilha(l, gesto.mIni + a, w, 3, () => 0);
      stroke(255, 246, 220); strokeWeight(10);
      drawingContext.setLineDash([6, 4]);
      trilha(l, gesto.mIni + a, w, 3, () => 0);
      drawingContext.setLineDash([]);
      stroke(...CARVAO); strokeWeight(1.6);
      for (const off of [a, a + w]) {
        const [x, y, nx, ny] = pontoEm(l, gesto.mIni + off + l.o);
        line(x - nx * 9, y - ny * 9, x + nx * 9, y + ny * 9);
      }
      etiqueta((w / vBase).toFixed(1).replace(".", ",") + " s ao contrário", mouseX + 30, mouseY - 30);
    }
  } else if (gesto.tipo === "gancho") {
    const alvo = alvoGancho();
    stroke(...FITA); strokeWeight(5);
    line(gesto.x, gesto.y, mouseX, mouseY);
    stroke(...FITA_CLARA, 160); strokeWeight(1.2);
    line(gesto.x, gesto.y - 1.5, mouseX, mouseY - 1.5);
    noStroke(); fill(...CARVAO); circle(gesto.x, gesto.y, 6);
    let txt = "", px = mouseX, py = mouseY;
    if (alvo.tipo === "pino") {
      [px, py] = posPino(sessao.pinos[alvo.j]);
      const acao = acaoGancho(gesto.l, alvo.j);
      txt = { enganchar: "enganchar", volta: "dar uma volta (nó)", soltar: "soltar deste pedestal", desatar: "desfazer o nó" }[acao];
      stroke(acao === "soltar" ? color(200, 60, 45) : acao === "enganchar" ? color(60, 140, 70) : color(70, 110, 190)); strokeWeight(2); noFill();
      drawingContext.setLineDash([4, 4]); circle(px, py, 46); drawingContext.setLineDash([]);
    } else if (alvo.tipo === "novo") {
      txt = "pedestal novo";
      px = gradeX(alvo.c.c); py = gradeY(alvo.c.r);
      stroke(...CARVAO, 150); strokeWeight(1.4); noFill();
      drawingContext.setLineDash([4, 4]); circle(px, py, 22); circle(px, py, 66); drawingContext.setLineDash([]);
    } else txt = "solte sobre um pedestal ou no chão";
    etiqueta(txt, px + 28, py - 26);
  }
  pop();
}

function desenharParticulas(dt) {
  push(); noStroke();
  for (const p of particulas) {
    p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vida -= dt * 0.8;
    fill(p.c[0], p.c[1], p.c[2], 255 * Math.max(0, p.vida));
    rect(p.x, p.y, p.r, p.r * 0.8);
  }
  particulas = particulas.filter((p) => p.vida > 0);
  pop();
}

function naSala(x, y, folga) {
  const s = L.sala;
  return x > s.x0 - folga && x < s.x1 + folga && y > s.y0 - folga && y < L.deck.y + 30;
}

function desenharCursor() {
  const b = uiSob(mouseX, mouseY);
  const sobreUI = b || mouseY > L.deck.y + 28 || mouseY < L.hs;
  if (ferramenta === "mao" || sobreUI || !au) {
    if (arrastando >= 0 || (gesto && gesto.tipo === "slider")) cursor("grabbing");
    else if (!au || (b && (b.acao || b.arrasto))) cursor(HAND);
    else if (ferramenta === "mao" && pinoHover >= 0) cursor("grab");
    else if (ferramenta === "mao" && hoverLaco >= 0) cursor(HAND);
    else cursor(ARROW);
    return;
  }
  noCursor();
  push();
  stroke(...CARVAO, 200); strokeWeight(1.2); noFill();
  circle(mouseX, mouseY, 7);
  if (ferramenta === "voz" && gravacao) { noStroke(); fill(230, 50, 35, 160 + 90 * Math.sin(relogioReal * 9)); circle(mouseX, mouseY, 6); }
  translate(mouseX + 15, mouseY - 15);
  push(); translate(1.5, 2); desenharIcone(ferramenta, 0.62, true); pop();
  desenharIcone(ferramenta, 0.62, false);
  pop();
}

// =====================================================================
//                              INTERAÇÃO
// =====================================================================
function pinoSob(mx, my, raio = 26) {
  let best = -1, bd = raio;
  sessao.pinos.forEach((p, i) => { const [x, y] = posPino(p); const d = Math.hypot(mx - x, my - y); if (d < bd) { bd = d; best = i; } });
  return best;
}
function lacoSob(mx, my, tol = 7) {
  let best = -1, bd = tol;
  for (const l of sessao.lacos) {
    for (let t = 0; t < l.pts.length; t++) {
      const d = Math.hypot(l.pts[t][0] - mx, l.pts[t][1] - my);
      if (d < bd) { bd = d; best = l.i; }
    }
  }
  return best;
}
function canalSob(mx, my) {
  const d = L.deck;
  if (my < d.y || my > d.y + d.h) return -1;
  const i = Math.floor((mx - L.c0) / L.cw);
  return i >= 0 && i < sessao.lacos.length ? i : -1;
}

function alvoGancho() {
  const j = pinoSob(mouseX, mouseY, 30);
  if (j >= 0) return { tipo: "pino", j };
  const s = L.sala;
  if (mouseX > s.x0 - 20 && mouseX < s.x1 + 20 && mouseY > s.y0 - 20 && mouseY < s.y1 + 20) {
    const c = celulaDe(mouseX, mouseY);
    if (!ocupada(c.c, c.r)) return { tipo: "novo", c };
  }
  return { tipo: "nada" };
}

function mouseMoved() { pinoHover = pinoSob(mouseX, mouseY); }

function mousePressed() {
  if (!au) { iniciarAudio(); return; }
  if (au.ctx.state === "suspended") au.ctx.resume();
  const b = uiSob(mouseX, mouseY);
  // com o menu de sessões (ou os atalhos) aberto, um clique fora só fecha
  if ((menuSessoes || ajuda) && !(b && b.menu)) { menuSessoes = false; ajuda = false; return; }
  if (b) {
    if (b.arrasto) { guardar(); gesto = { tipo: "slider", fn: b.arrasto }; b.arrasto(mouseX); }
    else if (b.acao) b.acao();
    return;
  }

  if (ferramenta === "mao") {
    const p = pinoSob(mouseX, mouseY);
    if (p >= 0) { arrastando = p; guardouArraste = false; return; }
    const li = lacoSob(mouseX, mouseY);
    if (li >= 0) ligarDesligar(sessao.lacos[li]);
    return;
  }
  if (ferramenta === "voz") {
    let li = lacoSob(mouseX, mouseY, 14);
    if (li < 0) li = canalSob(mouseX, mouseY);
    if (li < 0) return;
    const l = sessao.lacos[li];
    if (!mic) { abrirMicrofone(); gesto = { tipo: "espera-mic", l }; return; }
    if (!mic.pronto) { if (mic.erro) avisar("microfone indisponível"); return; }
    comecarGravacao(l);
    return;
  }
  const li = lacoSob(mouseX, mouseY, 14);
  if (ferramenta === "borracha") {
    gesto = { tipo: "borracha", guardou: false };
    atualizarGesto();
    return;
  }
  if (li < 0) return;
  const l = sessao.lacos[li];
  const pr = projetar(l, mouseX, mouseY);
  if (ferramenta === "lapis") {
    guardar();
    gesto = { tipo: "lapis", l, mIni: pr.m, mPrev: pr.m, acc: 0, lo: 0, hi: 0, ultimo: 0 };
    if (famDe(l) === "ataque") gesto.ult = largarAtaque(l, pr.m);
    else {
      gesto.s = novaMarca("sust", pr.m, 2, midiDoLapis(l));
      gesto.s.provisorio = true;
      l.segs.push(gesto.s);
    }
  } else if (ferramenta === "tesoura") {
    gesto = { tipo: "tesoura", l, mIni: pr.m, mPrev: pr.m, acc: 0 };
  } else if (ferramenta === "gancho") {
    const [x, y] = pontoEm(l, pr.s);
    gesto = { tipo: "gancho", l, s: pr.s, x, y };
  }
}

function atualizarGesto() {
  const g = gesto;
  if (g.tipo === "borracha") {
    const li = lacoSob(mouseX, mouseY, 12);
    if (li >= 0) { const l = sessao.lacos[li]; apagarEm(l, projetar(l, mouseX, mouseY).m); }
    return;
  }
  if (g.tipo !== "lapis" && g.tipo !== "tesoura") return;
  const l = g.l;
  const m = projetar(l, mouseX, mouseY).m;
  g.acc += difCircular(m - g.mPrev, l.comp);
  g.mPrev = m;
  if (g.tipo === "tesoura") { g.acc = limitar(g.acc, -l.comp * 0.9, l.comp * 0.9); return; }
  const lim = Math.min(l.comp * 0.8, 9 * vBase);
  g.lo = Math.max(Math.min(g.lo, g.acc), g.hi - lim);
  g.hi = Math.min(Math.max(g.hi, g.acc), g.lo + lim);
  if (g.s) {
    g.s.m0 = modulo(g.mIni + g.lo, l.comp);
    g.s.len = Math.max(2, g.hi - g.lo);
  } else if (Math.abs(g.acc - g.ultimo) >= 0.8 * vBase) {
    g.ult = largarAtaque(l, modulo(g.mIni + g.acc, l.comp));
    g.ultimo = g.acc;
  }
}

function mouseDragged() {
  if (gesto && gesto.tipo === "slider") { gesto.fn(mouseX); return; }
  if (arrastando < 0 || ferramenta !== "mao") return;
  const p = sessao.pinos[arrastando];
  let mudou = false;
  if (p.trilho) {
    // o afinador só corre no trilho, com um ímã nas células da grade
    const tr = p.trilho;
    let v = tr.eixo === "v" ? (L.sala.y1 - mouseY) / L.gy : (mouseX - L.gxBase) / L.gx;
    v = limitar(v, Math.min(tr.a, tr.b), Math.max(tr.a, tr.b));
    if (Math.abs(v - Math.round(v)) < 0.08) v = Math.round(v);
    const atual = tr.eixo === "v" ? p.r : p.c;
    if (Math.abs(v - atual) > 1e-4) {
      if (!guardouArraste) { guardar(); guardouArraste = true; }
      if (tr.eixo === "v") p.r = v; else p.c = v;
      mudou = true;
    }
  } else {
    const c = celulaDe(mouseX, mouseY);
    if ((c.c !== p.c || c.r !== p.r) && !ocupada(c.c, c.r, arrastando)) {
      if (!guardouArraste) { guardar(); guardouArraste = true; }
      p.c = c.c; p.r = c.r;
      mudou = true;
    }
  }
  if (mudou) for (const l of sessao.lacos) if (l.pinos.includes(arrastando)) regeometria(l);
}

function mouseReleased() {
  arrastando = -1;
  if (gravacao) terminarGravacao();
  const g = gesto;
  gesto = null;
  if (!g) return;
  if (g.tipo === "lapis" && g.s) {
    const l = g.l, s = g.s;
    const min = DUR_MIN_VOZ * vBase;
    if (s.len < min) { s.m0 = modulo(s.m0 - (min - s.len), l.comp); s.len = min; }
    s.provisorio = false;
  } else if (g.tipo === "tesoura") {
    const w = Math.abs(g.acc);
    if (w >= 6) inverterTrecho(g.l, g.mIni + Math.min(0, g.acc), w);
    else avisar("arraste ao longo da fita para escolher o trecho");
  } else if (g.tipo === "gancho") {
    const alvo = alvoGancho();
    if (alvo.tipo === "pino") enganchar(g.l, alvo.j, g.s);
    else if (alvo.tipo === "novo") {
      guardar();
      const j = novoPino(gradeX(alvo.c.c), gradeY(alvo.c.r));
      if (j < 0 || !enganchar(g.l, j, g.s, true)) { if (j >= 0) tirarPino(j); historico.pop(); }
    }
  }
}

function doubleClicked() {
  if (!au || ferramenta !== "mao" || uiSob(mouseX, mouseY)) return;
  const j = pinoSob(mouseX, mouseY);
  if (j >= 0) {
    const usado = sessao.lacos.some((l) => l.pinos.includes(j));
    if (usado) { avisar("solte as fitas deste pedestal antes (ferramenta gancho)"); return; }
    guardar(); tirarPino(j); pinoHover = -1;
    avisar("pedestal retirado");
    return;
  }
  const s = L.sala;
  if (mouseX > s.x0 - 20 && mouseX < s.x1 + 20 && mouseY > s.y0 - 20 && mouseY < s.y1 + 20 && lacoSob(mouseX, mouseY, 10) < 0) {
    const c = celulaDe(mouseX, mouseY);
    if (ocupada(c.c, c.r)) return;
    guardar(); novoPino(gradeX(c.c), gradeY(c.r));
    avisar("pedestal novo: use o gancho para passar uma fita por ele");
  }
}

function ligarDesligar(l) {
  alternarMudo(l);
  avisar(nomeFaixa(l) + (l.mudo ? ": desligada" : ": ligada"));
}

function alternarMudo(l) {
  l.mudo = !l.mudo;
  l.entraEm = undefined;
  l.saiEm = undefined;
  // ao ligar, a nota que está passando pela cabeça já soa
  for (const s of l.segs) if (s.ativo || s.voz) soltarSeg(l, s);
}

// a rolagem só serve para a lista de tracks da mesa
function mouseWheel(e) {
  const M = L.mesa;
  if (mouseX > M.x && mouseX < M.x + M.w && mouseY > M.y && mouseY < M.y + M.h) {
    mesa.rolAcc = (mesa.rolAcc || 0) + e.delta;
    while (Math.abs(mesa.rolAcc) >= 40) { mesa.rol += Math.sign(mesa.rolAcc); mesa.rolAcc -= Math.sign(mesa.rolAcc) * 40; }
    return false;
  }
}

function keyPressed() {
  if (editorNome) return;
  if (key === " ") { parado = !parado; return false; }
  if (key === "ArrowUp" || keyCode === 38) { semitons = limitar(semitons + 1, -12, 12); return false; }
  if (key === "ArrowDown" || keyCode === 40) { semitons = limitar(semitons - 1, -12, 12); return false; }
  if (key === "?") { ajuda = !ajuda; menuSessoes = false; return false; }
  if (key === "Escape") {
    if (ajuda) ajuda = false;
    else if (menuSessoes) menuSessoes = false;
    else if (ficha) ficha = null;
    else escolherFerramenta("mao");
    return false;
  }
  const kk = typeof key === "string" ? key.toLowerCase() : "";
  if (kk === "0") semitons = 0;
  if (kk === "n") trocarSessaoPor("novaN", trocarSessao);
  if (kk === "s") saveCanvas("lacos-" + semente, "png");
  if (kk === "z") desfazer();
  if (kk === "r") alternarMesa();
  if (kk === "p") tocarTudo();
  const f = FERRAMENTAS.find((q) => q.tecla.toLowerCase() === kk);
  if (f) escolherFerramenta(f.id);
  if (kk >= "1" && kk <= "8" && kk.length === 1) { const l = sessao.lacos[parseInt(kk, 10) - 1]; if (l) ligarDesligar(l); }
}

// trocar de sessão descarta as mudanças não salvas: aí pede uma confirmação
function trocarSessaoPor(chave, acao) {
  if (!sessao.naoSalva || pedindo(chave)) { confirmacao = null; acao(); return; }
  confirmar(chave, acao);
  avisar("há mudanças não salvas nesta sessão · repita para trocar mesmo assim");
}

function trocarSessao() {
  limparSessaoAtual();
  novaSessao(Math.floor(Math.random() * 99999) + 1);
}
