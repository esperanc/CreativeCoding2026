// som.js: toda a trilha é sintetizada no navegador com Web Audio, sem arquivo de áudio.
// A valsa é tocada num timbre de caixinha de música e é cortada pelo relógio,
// junto com os bonecos. O tema da morte é o Dies irae, um canto medieval.
// O que acontece no palco (a música, o relógio, os bonecos caindo) passa pelo "piso": quando a
// câmera desce ao porão, ouve-se tudo abafado, através do assoalho. O porão soa limpo.

let ac = null, mestre, musica, efeitos, acima, piso, pisoVol, abafado, reverb, ruidoBuf;
let eventos = [], iEv = 0, cortes = [];

const SEMITOM = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
function nota(n) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(n);
  const s = SEMITOM[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * Math.pow(2, s / 12);
}

// Valsa em ré menor, 16 compassos: baixo no primeiro tempo, acorde nos outros dois.
const VALSA = [
  ['D2', ['F3', 'A3'], [['A4', 1], ['D5', 1], ['F5', 1]]],
  ['D2', ['F3', 'A3'], [['A5', 2], ['G5', 1]]],
  ['G2', ['G3', 'Bb3'], [['Bb5', 2], ['A5', 1]]],
  ['G2', ['G3', 'Bb3'], [['G5', 3]]],
  ['A2', ['G3', 'C#4'], [['C#5', 1], ['E5', 1], ['G5', 1]]],
  ['A2', ['G3', 'C#4'], [['Bb5', 2], ['A5', 1]]],
  ['D2', ['F3', 'A3'], [['F5', 1], ['E5', 1], ['D5', 1]]],
  ['D2', ['F3', 'A3'], [['D5', 3]]],
  ['D2', ['F3', 'A3'], [['F5', 1], ['A5', 1], ['D6', 1]]],
  ['C2', ['E3', 'G3'], [['C6', 2], ['G5', 1]]],
  ['Bb1', ['F3', 'Bb3'], [['Bb5', 1], ['D6', 1], ['Bb5', 1]]],
  ['A1', ['E3', 'A3'], [['A5', 2], ['E5', 1]]],
  ['G2', ['G3', 'Bb3'], [['G5', 1], ['Bb5', 1], ['D6', 1]]],
  ['A2', ['F3', 'A3'], [['F5', 2], ['D5', 1]]],
  ['A2', ['G3', 'C#4'], [['E5', 1], ['C#5', 1], ['E5', 1]]],
  ['D2', ['F3', 'A3'], [['D5', 3]]],
];
const DIES_IRAE = ['F', 'E', 'F', 'D', 'E', 'C', 'D', 'D'];
// A dança macabra do fim: o Dies irae virado valsa, em ré menor.
const VALSA_MACABRA = [
  ['D2', ['F3', 'A3'], [['F5', 2], ['E5', 1]]],
  ['D2', ['F3', 'A3'], [['F5', 2], ['D5', 1]]],
  ['C2', ['E3', 'G3'], [['E5', 2], ['C5', 1]]],
  ['D2', ['F3', 'A3'], [['D5', 3]]],
  ['Bb1', ['F3', 'Bb3'], [['F5', 2], ['E5', 1]]],
  ['A1', ['E3', 'A3'], [['D5', 1], ['C#5', 1], ['D5', 1]]],
];

function tom(tipo, f, q, vol, dur, dest, ataque = 0.004) {
  const o = ac.createOscillator(), gn = ac.createGain();
  o.type = tipo; o.frequency.value = f;
  gn.gain.setValueAtTime(0.0001, q);
  gn.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), q + ataque);
  gn.gain.exponentialRampToValueAtTime(0.0001, q + dur);
  o.connect(gn); gn.connect(dest);
  o.start(q); o.stop(q + dur + 0.05);
}
function caixinha(f, q, vol, dest = musica, dur = 1.7) {
  tom('sine', f, q, vol, dur, dest);
  tom('sine', f * 2.003, q, vol * 0.32, dur * 0.7, dest);
  tom('sine', f * 5.4, q, vol * 0.12, 0.16, dest, 0.002);
}
function sopro(q, dur, freq, Q, vol, dest, ataque = 0.01, tipo = 'bandpass') {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gn = ac.createGain();
  s.buffer = ruidoBuf; s.loop = true;
  fl.type = tipo; fl.frequency.value = freq; fl.Q.value = Q;
  gn.gain.setValueAtTime(0, q);
  gn.gain.linearRampToValueAtTime(vol, q + ataque);
  gn.gain.linearRampToValueAtTime(0, q + dur);
  s.connect(fl); fl.connect(gn); gn.connect(dest);
  s.start(q, Math.random() * 1.5); s.stop(q + dur + 0.05);
  return fl;
}
function sino(q, vol, dest = acima) {
  const base = 104;
  for (const [ra, ga, de] of [[0.5, 0.5, 6], [1, 1, 5], [1.19, 0.6, 4], [1.5, 0.4, 3], [2, 0.7, 3.2], [2.51, 0.3, 2], [2.66, 0.25, 1.8], [3.01, 0.2, 1.4], [4.1, 0.12, 1]]) {
    tom('sine', base * ra, q, vol * ga * 0.5, de, dest, 0.006);
  }
  sopro(q, 0.05, 1500, 1.2, vol * 0.25, dest, 0.002);
}
function tique(q, vol, dest = acima) { sopro(q, 0.035, 3000, 5, vol, dest, 0.002); tom('sine', 1900, q, vol * 0.3, 0.03, dest, 0.001); }
function baque(q, vol, dest = efeitos) {
  const o = ac.createOscillator(), gn = ac.createGain();
  o.frequency.setValueAtTime(95, q); o.frequency.exponentialRampToValueAtTime(36, q + 0.28);
  gn.gain.setValueAtTime(vol, q); gn.gain.exponentialRampToValueAtTime(0.0001, q + 0.4);
  o.connect(gn); gn.connect(dest); o.start(q); o.stop(q + 0.45);
  sopro(q, 0.14, 240, 0.7, vol * 0.5, dest, 0.003, 'lowpass');
}
function vento(q, dur, vol) {
  const fl = sopro(q, dur, 430, 0.9, vol, efeitos, 2.5);
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = 0.13; lg.gain.value = 190;
  lfo.connect(lg); lg.connect(fl.frequency); lfo.start(q); lfo.stop(q + dur + 0.1);
  sopro(q, dur, 900, 2.2, vol * 0.3, efeitos, 4);
}
function bordao(q, dur, f, vol) {
  const fl = ac.createBiquadFilter(), gn = ac.createGain();
  fl.type = 'lowpass'; fl.frequency.value = 230;
  gn.gain.setValueAtTime(0, q);
  gn.gain.linearRampToValueAtTime(vol, q + Math.min(3, dur * 0.4));
  gn.gain.setValueAtTime(vol, q + dur - Math.min(3, dur * 0.4));
  gn.gain.linearRampToValueAtTime(0, q + dur);
  for (const d of [1, 1.007, 0.5]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * d; o.connect(fl); o.start(q); o.stop(q + dur + 0.1); }
  fl.connect(gn); gn.connect(efeitos);
}

// ---- o porão: a tosse, os ossos, o tempo parado, a terra ----

// Ruído filtrado cuja frequência anda de f0 a f1; o volume chega ao máximo em "pico" (fração da duração).
function varre(q, dur, f0, f1, Q, vol, pico = 0.5, dest = efeitos, tipo = 'bandpass') {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gn = ac.createGain();
  s.buffer = ruidoBuf; s.loop = true;
  fl.type = tipo; fl.Q.value = Q;
  fl.frequency.setValueAtTime(f0, q); fl.frequency.exponentialRampToValueAtTime(f1, q + dur);
  gn.gain.setValueAtTime(0.0001, q);
  gn.gain.exponentialRampToValueAtTime(vol, q + Math.max(0.004, dur * pico));
  gn.gain.exponentialRampToValueAtTime(0.0001, q + dur);
  s.connect(fl); fl.connect(gn); gn.connect(dest);
  s.start(q, Math.random() * 1.5); s.stop(q + dur + 0.05);
}
// Um oscilador com a frequência caindo ou subindo de f0 a f1 e um envelope de ataque curto.
function desliza(tipo, f0, f1, q, dur, vol, dest = efeitos, corteGrave = 0, ataque = 0.008) {
  const o = ac.createOscillator(), gn = ac.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f0, q); o.frequency.exponentialRampToValueAtTime(f1, q + dur * 0.85);
  gn.gain.setValueAtTime(0.0001, q); gn.gain.exponentialRampToValueAtTime(vol, q + ataque); gn.gain.exponentialRampToValueAtTime(0.0001, q + dur);
  let saida = o;
  if (corteGrave) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(corteGrave, q); fl.frequency.exponentialRampToValueAtTime(180, q + dur); o.connect(fl); saida = fl; }
  saida.connect(gn); gn.connect(dest); o.start(q); o.stop(q + dur + 0.05);
}

// A tosse de um camponês doente. Cada golpe: o ar sai de uma vez pela garganta (ruído passando
// pelo peito e por três formantes de voz, com um chocalho de catarro) e as pregas vocais vibram
// roucas e graves, tremidas. "golpes": [atraso, força, duração].
function tosseSom(q, vol, golpes = [[0, 1, 0.3], [0.3, 0.6, 0.26]], dest = efeitos) {
  for (const [dt, k, dur] of golpes) {
    const a = q + dt, v = vol * k;
    const sai = ac.createBiquadFilter(), entra = ac.createGain();
    sai.type = 'lowpass'; sai.frequency.value = 1900; sai.connect(dest);
    for (const [f, Q, gf] of [[150, 0.8, 0.6], [650, 2, 1], [1150, 3, 0.75], [2500, 4, 0.25]]) {
      const bp = ac.createBiquadFilter(), gb = ac.createGain();
      bp.type = 'bandpass'; bp.Q.value = Q; gb.gain.value = gf * 2.4;
      bp.frequency.setValueAtTime(f * 1.08, a); bp.frequency.exponentialRampToValueAtTime(f * 0.86, a + dur);
      entra.connect(bp); bp.connect(gb); gb.connect(sai);
    }
    // o ar, com o chocalho
    const s = ac.createBufferSource(), gr = ac.createGain(), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    s.buffer = ruidoBuf; s.loop = true;
    gr.gain.setValueAtTime(0.0001, a); gr.gain.linearRampToValueAtTime(v, a + 0.008);
    gr.gain.linearRampToValueAtTime(v * 0.7, a + 0.16); gr.gain.exponentialRampToValueAtTime(0.0001, a + dur);
    am.gain.value = 0.45; lfo.frequency.value = 40; lg.gain.value = 0.55; lfo.connect(lg); lg.connect(am.gain);
    s.connect(gr); gr.connect(am); am.connect(entra);
    s.start(a, Math.random() * 1.5); s.stop(a + dur + 0.02); lfo.start(a); lfo.stop(a + dur + 0.02);
    // a voz rouca, tremida
    const o = ac.createOscillator(), gv = ac.createGain(), jit = ac.createOscillator(), jg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(100, a); o.frequency.exponentialRampToValueAtTime(72, a + dur * 0.7);
    jit.type = 'square'; jit.frequency.value = 13; jg.gain.value = 16; jit.connect(jg); jg.connect(o.frequency);
    gv.gain.setValueAtTime(0.0001, a); gv.gain.linearRampToValueAtTime(v * 1.5, a + 0.025); gv.gain.exponentialRampToValueAtTime(0.0001, a + dur * 0.7);
    o.connect(gv); gv.connect(entra); o.start(a); o.stop(a + dur + 0.02); jit.start(a); jit.stop(a + dur + 0.02);
  }
}
// Um fôlego que não vem: o ar entrando com chiado, fraco.
function chiado(q, dur, vol) { varre(q, dur, 1300, 2100, 2.2, vol, 0.7); varre(q, dur * 0.9, 600, 900, 1.5, vol * 0.5, 0.7); }

// Poeira e areia caindo pelas frestas do assoalho: grãozinhos de chiado agudo, espalhados em "dur".
function areia(q, dur, vol, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = q + dur * Math.pow(Math.random(), 1.6), v = vol * (0.35 + Math.random() * 0.65);
    sopro(a, 0.025 + Math.random() * 0.05, 3200 + Math.random() * 4200, 1.6, v, efeitos, 0.003);
  }
  sopro(q, dur * 0.8, 5200, 0.7, vol * 0.25, efeitos, dur * 0.15);
}
// Um passo forte em cima do palco, ouvido de baixo (vai para "acima", que o piso abafa).
function passoEmCima(q, vol) {
  tom('sine', 62, q, vol, 0.16, acima, 0.004);
  sopro(q, 0.07, 240, 1.2, vol * 0.5, acima, 0.003);
}
// A chama da vela tremendo (sopros graves e curtos) e o sopro de quando ela apaga.
function chamaTreme(q, dur, vol) {
  for (let x = 0; x < dur; x += 0.05 + Math.random() * 0.05) sopro(q + x, 0.05, 150 + Math.random() * 120, 1.2, vol * (0.5 + 0.5 * x / dur), efeitos, 0.01);
}
function velaApaga(q, vol) {
  sopro(q, 0.16, 650, 0.8, vol, efeitos, 0.008);
  sopro(q, 0.22, 230, 0.7, vol * 0.8, efeitos, 0.01);
}

// Ossos batendo uns nos outros: estalinhos secos e ocos, espalhados em "dur".
function ossosSom(q, dur, vol, n = 12, dest = efeitos) {
  for (let i = 0; i < n; i++) {
    const a = q + dur * Math.pow(Math.random(), 1.3), f = 900 + Math.random() * 1500, v = vol * (0.45 + Math.random() * 0.55);
    tom('triangle', f, a, v, 0.04, dest, 0.0008);
    tom('sine', f * 2.63, a, v * 0.3, 0.025, dest, 0.0008);
    sopro(a, 0.012, f * 1.8, 3, v * 0.45, dest, 0.0008);
  }
}

// Madeira batendo: a vareta caindo no chão.
function toc(q, vol, f = 720, dest = efeitos) {
  tom('triangle', f, q, vol, 0.07, dest, 0.001);
  tom('sine', f * 2.31, q, vol * 0.4, 0.04, dest, 0.001);
  sopro(q, 0.025, f * 2.6, 2, vol * 0.7, dest, 0.001);
}
// Uma vareta caindo e quicando.
function varetaCai(q, vol, f, dest = efeitos) {
  toc(q, vol, f, dest); toc(q + 0.085, vol * 0.55, f * 1.27, dest); toc(q + 0.15, vol * 0.3, f * 0.9, dest); toc(q + 0.2, vol * 0.15, f * 1.1, dest);
}
// Papel dobrando: estalinhos agudos espalhados.
function papel(q, dur, vol, dest = efeitos) {
  for (let i = 0; i < 7; i++) {
    const a = q + dur * i / 7 + Math.random() * 0.02;
    sopro(a, 0.025 + Math.random() * 0.04, 2800 + Math.random() * 3500, 1.4, vol * (0.4 + Math.random() * 0.6), dest, 0.002);
  }
}
// Algo atravessa o ar: um sopro que sobe e desce com a passagem.
function passa(q, dur, vol = 0.13, pico = 0.55) {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gn = ac.createGain(), p = q + dur * pico;
  s.buffer = ruidoBuf; s.loop = true;
  fl.type = 'bandpass'; fl.Q.value = 1.3;
  fl.frequency.setValueAtTime(280, q); fl.frequency.exponentialRampToValueAtTime(1900, p); fl.frequency.exponentialRampToValueAtTime(420, q + dur);
  gn.gain.setValueAtTime(0.0001, q); gn.gain.exponentialRampToValueAtTime(vol, p); gn.gain.exponentialRampToValueAtTime(0.0001, q + dur);
  s.connect(fl); fl.connect(gn); gn.connect(efeitos);
  s.start(q, Math.random() * 1.5); s.stop(q + dur + 0.05);
}

// O tempo para devagar, sem estalo: a última batida do relógio fica soando no ar, e o som do
// mundo escorre para o grave e some, junto com a cor.
function drena(q) {
  tom('sine', 1900, q, 0.03, 3.4, efeitos, 0.001);
  tom('sine', 3807, q, 0.008, 2.2, efeitos, 0.001);
  desliza('sine', 196, 49, q, 2.6, 0.045, efeitos, 0, 0.3);
  varre(q, 2.6, 2400, 120, 0.7, 0.06, 0.06, efeitos, 'lowpass');
}
// O silêncio do tempo parado: um apito fino (dois tons quase iguais, batendo devagar) e um grave
// quase no limite do que se ouve. "desde" começa no meio, para quando o filme é avançado.
function zumbido(q, dur, desde = 0) {
  const sobe = 1.2, desce = 0.6, resta = dur - desde;
  if (resta <= 0.05) return;
  const gn = ac.createGain(), nivel = x => Math.max(0, Math.min(1, x / sobe, (dur - x) / desce));
  gn.gain.setValueAtTime(nivel(desde), q);
  if (desde < sobe) gn.gain.linearRampToValueAtTime(1, q + sobe - desde);
  if (resta > desce) gn.gain.setValueAtTime(1, q + resta - desce);
  gn.gain.linearRampToValueAtTime(0, q + resta);
  gn.connect(efeitos);
  const fim = q + resta + 0.05, agudo = ac.createGain(), fl = ac.createBiquadFilter();
  agudo.gain.value = 0.004; agudo.connect(gn);
  for (const f of [3136, 3141.5]) { const o = ac.createOscillator(); o.frequency.value = f; o.connect(agudo); o.start(q); o.stop(fim); }
  fl.type = 'lowpass'; fl.frequency.value = 180; fl.connect(gn);
  for (const [f, v, tipo] of [[41.2, 0.07, 'sine'], [61.7, 0.015, 'sine'], [82.4, 0.025, 'sine']]) {
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = tipo; o.frequency.value = f; og.gain.value = v;
    o.connect(og); og.connect(fl); o.start(q); o.stop(fim);
  }
}
// A barra do manto passando entre eles: pano pesado no ar, da direita para a esquerda,
// ondulando devagar, com estalinhos de papel.
function arrasto(q, dur, vol, desde = 0) {
  const resta = dur - desde;
  if (resta <= 0.1) return;
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), gn = ac.createGain(), pan = ac.createStereoPanner();
  s.buffer = ruidoBuf; s.loop = true;
  fl.type = 'bandpass'; fl.frequency.value = 430; fl.Q.value = 0.8;
  const env = x => vol * Math.max(0.002, Math.sin(Math.PI * Math.min(1, Math.max(0, x / dur))) ** 1.5);
  gn.gain.setValueAtTime(env(desde), q);
  for (let x = desde + 0.1; x < dur; x += 0.1) gn.gain.linearRampToValueAtTime(env(x), q + x - desde);
  gn.gain.linearRampToValueAtTime(0, q + resta);
  pan.pan.setValueAtTime(0.75 - 1.5 * desde / dur, q); pan.pan.linearRampToValueAtTime(-0.75, q + resta);
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = 0.85; lg.gain.value = 170; lfo.connect(lg); lg.connect(fl.frequency);
  s.connect(fl); fl.connect(gn); gn.connect(pan); pan.connect(efeitos);
  s.start(q, Math.random() * 1.5); s.stop(q + resta + 0.05); lfo.start(q); lfo.stop(q + resta + 0.05);
  if (desde < dur * 0.3) papel(q + dur * 0.3 - desde, dur * 0.35, vol * 0.22);
}
// O tempo volta: um sopro ao contrário, do grave ao agudo, que acaba num baque abafado.
function voltaOTempo(q, dur) {
  varre(q, dur, 170, 3200, 0.8, 0.2, 0.97);
  desliza('sine', 41, 98, q, dur, 0.12, efeitos, 0, dur * 0.9);
  baque(q + dur, 0.45);
}
// A terra puxando as mãos de osso: um grave que acelera e torrões caindo.
function terra(q, dur, vol) {
  varre(q, dur, 150, 55, 0.7, vol, 0.8, efeitos, 'lowpass');
  desliza('sine', 62, 31, q + dur * 0.25, dur * 0.85, vol * 0.7, efeitos, 0, dur * 0.5);
  for (let i = 0; i < 22; i++) {
    const a = q + dur * (0.2 + 0.8 * Math.pow(Math.random(), 0.7));
    sopro(a, 0.04 + Math.random() * 0.06, 180 + Math.random() * 520, 1.2, vol * 0.3 * (0.3 + Math.random() * 0.7), efeitos, 0.002);
  }
}

// ---- a abertura: a menina, a pilha de corpos e os ratos (abertura.js) ----

// A roda de madeira do carrinho rangendo no eixo: um chiado curto, áspero, que desafina.
function rangido(q, vol) {
  const o = ac.createOscillator(), fl = ac.createBiquadFilter(), gn = ac.createGain(), jit = ac.createOscillator(), jg = ac.createGain();
  const f = 300 + Math.random() * 90, dur = 0.2 + Math.random() * 0.12;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f, q); o.frequency.linearRampToValueAtTime(f * 0.86, q + dur);
  jit.type = 'square'; jit.frequency.value = 23 + Math.random() * 9; jg.gain.value = f * 0.06;
  jit.connect(jg); jg.connect(o.frequency);
  fl.type = 'bandpass'; fl.frequency.value = 1150; fl.Q.value = 2.2;
  gn.gain.setValueAtTime(0.0001, q); gn.gain.exponentialRampToValueAtTime(vol, q + 0.04); gn.gain.exponentialRampToValueAtTime(0.0001, q + dur);
  o.connect(fl); fl.connect(gn); gn.connect(efeitos);
  o.start(q); o.stop(q + dur + 0.05); jit.start(q); jit.stop(q + dur + 0.05);
  sopro(q, 0.08, 2400, 1.5, vol * 0.25, efeitos, 0.01);
}
// Pano pesado e terra: um corpo enrolado escorregando pela caixa do carrinho.
function escorregaSom(q, dur, vol) {
  varre(q, dur, 700, 260, 0.9, vol, 0.45, efeitos, 'bandpass');
  for (let i = 0; i < 9; i++) sopro(q + dur * Math.random(), 0.03, 1800 + Math.random() * 1600, 1.4, vol * 0.25, efeitos, 0.004);
}
// Um soluço de menina: o ar entra aos trancos e sai num gemido curto, quase sem voz.
function solucoSom(q, vol) {
  // o ar entrando, em três trancos
  for (let k = 0; k < 3; k++) sopro(q + k * 0.055, 0.05, 1500 + 260 * k, 1.8, vol * (0.55 + 0.2 * k), efeitos, 0.006);
  // o ar saindo, com a voz rouca por trás
  const a = q + 0.2, dur = 0.42;
  const fl = sopro(a, dur, 900, 1.1, vol * 0.65, efeitos, 0.03);
  fl.frequency.setValueAtTime(1100, a); fl.frequency.exponentialRampToValueAtTime(620, a + dur);
  const o = ac.createOscillator(), gv = ac.createGain(), bp = ac.createBiquadFilter(), trem = ac.createOscillator(), tg = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(352, a); o.frequency.exponentialRampToValueAtTime(285, a + dur);
  trem.frequency.value = 7.5; tg.gain.value = 9; trem.connect(tg); tg.connect(o.frequency);
  bp.type = 'bandpass'; bp.frequency.value = 760; bp.Q.value = 1.4;
  gv.gain.setValueAtTime(0.0001, a); gv.gain.exponentialRampToValueAtTime(vol * 0.32, a + 0.05); gv.gain.exponentialRampToValueAtTime(0.0001, a + dur);
  o.connect(bp); bp.connect(gv); gv.connect(efeitos);
  o.start(a); o.stop(a + dur + 0.05); trem.start(a); trem.stop(a + dur + 0.05);
}
// O cordão arrebentando no pescoço: um estalo seco e o fio chicoteando.
function cordaoSom(q, vol) {
  sopro(q, 0.018, 3600, 2.5, vol, efeitos, 0.001);
  tom('triangle', 1400, q, vol * 0.25, 0.03, efeitos, 0.001);
  varre(q + 0.012, 0.16, 5200, 1700, 2, vol * 0.3, 0.1);
}
// A cruz de madeira partindo: as fibras rangendo sob força e o estalo, com as farpas.
function cruzQuebra(q, vol) {
  for (let x = 0; x < 0.34; x += 0.028 + Math.random() * 0.03) {
    toc(q + x, vol * 0.08 * (0.4 + x * 2), 520 + Math.random() * 380);
  }
  const a = q + 0.36;
  toc(a, vol * 0.7, 410); toc(a + 0.012, vol * 0.5, 690); toc(a + 0.03, vol * 0.3, 1020);
  sopro(a, 0.05, 2300, 1, vol * 0.5, efeitos, 0.001);
  tom('sine', 140, a, vol * 0.3, 0.18, efeitos, 0.002);
  for (let i = 0; i < 6; i++) toc(a + 0.05 + 0.025 * i + Math.random() * 0.02, vol * 0.12, 1500 + Math.random() * 1200);
}
// Madeira batendo em pano e terra: um pedaço da cruz caindo na pilha.
function pedacoCai(q, vol) {
  toc(q, vol, 380);
  sopro(q, 0.09, 420, 0.8, vol * 0.6, efeitos, 0.003);
  toc(q + 0.08, vol * 0.3, 470);
}
// As manchas pulsando, como um coração que não é de ninguém: dois baques surdos e fundos.
function pulsaSom(q, vol) {
  for (const [dt, k] of [[0, 1], [0.2, 0.6]]) {
    const o = ac.createOscillator(), gn = ac.createGain(), a = q + dt;
    o.frequency.setValueAtTime(62, a); o.frequency.exponentialRampToValueAtTime(36, a + 0.22);
    gn.gain.setValueAtTime(0.0001, a); gn.gain.exponentialRampToValueAtTime(vol * k, a + 0.025); gn.gain.exponentialRampToValueAtTime(0.0001, a + 0.3);
    o.connect(gn); gn.connect(efeitos); o.start(a); o.stop(a + 0.35);
    sopro(a, 0.1, 160, 0.8, vol * k * 0.3, efeitos, 0.01, 'lowpass');
  }
}
// Um sino tocado ao contrário: as parciais do sino da vila, mais graves, crescendo devagar até
// cortar seco, com um sopro que sobe junto.
function sinoAoContrario(q, dur, vol, dest = efeitos) {
  const base = 78;
  for (const [ra, ga] of [[0.5, 0.5], [1, 1], [1.19, 0.6], [1.5, 0.4], [2, 0.7], [2.51, 0.3], [2.66, 0.25], [3.01, 0.2]]) {
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = 'sine'; o.frequency.value = base * ra;
    gn.gain.setValueAtTime(0.0001, q);
    gn.gain.exponentialRampToValueAtTime(vol * ga * 0.5, q + dur);
    gn.gain.linearRampToValueAtTime(0.0001, q + dur + 0.025);
    o.connect(gn); gn.connect(dest); o.start(q); o.stop(q + dur + 0.05);
  }
  varre(q, dur, 500, 3000, 1.1, vol * 0.35, 0.97, dest);
}
// Um guincho de rato: agudo, curto, trêmulo, caindo ou subindo um pouco.
function guincho(q, vol, dest = efeitos) {
  const o = ac.createOscillator(), gn = ac.createGain(), fm = ac.createOscillator(), fg = ac.createGain();
  const f = 2600 + Math.random() * 1700, dur = 0.06 + Math.random() * 0.1, cai = Math.random() < 0.7;
  o.type = 'triangle';
  o.frequency.setValueAtTime(f, q); o.frequency.exponentialRampToValueAtTime(f * (cai ? 0.78 : 1.18), q + dur);
  fm.frequency.value = 55 + Math.random() * 40; fg.gain.value = f * 0.07; fm.connect(fg); fg.connect(o.frequency);
  gn.gain.setValueAtTime(0.0001, q); gn.gain.exponentialRampToValueAtTime(vol, q + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, q + dur);
  o.connect(gn); gn.connect(dest);
  o.start(q); o.stop(q + dur + 0.03); fm.start(q); fm.stop(q + dur + 0.03);
}
// O pano encharcado rasgando por dentro: as fibras estalando, um chiado que desce e o baque mole.
function rasgaPano(q, vol) {
  for (let i = 0; i < 7; i++) sopro(q + i * 0.016 + Math.random() * 0.008, 0.022, 1800 + Math.random() * 2400, 2.2, vol * 0.55, efeitos, 0.002);
  varre(q, 0.2, 2800, 600, 1.0, vol * 0.75, 0.12);
  desliza('sine', 140, 55, q + 0.02, 0.2, vol * 0.7);
  sopro(q + 0.05, 0.16, 420, 1.0, vol * 0.45, efeitos, 0.004);
}
// As unhas de muitos ratos correndo na pedra e no pano: estalinhos miúdos e um farfalhar.
function patas(q, dur, vol, n = 40) {
  for (let i = 0; i < n; i++) {
    const a = q + dur * Math.random(), v = vol * (0.3 + 0.7 * Math.random());
    sopro(a, 0.006 + Math.random() * 0.01, 2200 + Math.random() * 4500, 2.4, v, efeitos, 0.001);
  }
  const fl = sopro(q, dur, 2600, 0.9, vol * 0.18, efeitos, Math.min(0.4, dur * 0.3));
  const lfo = ac.createOscillator(), lg = ac.createGain();
  lfo.frequency.value = 11; lg.gain.value = 700; lfo.connect(lg); lg.connect(fl.frequency);
  lfo.start(q); lfo.stop(q + dur + 0.05);
}

// Quanto o piso abafa o palco com a câmera "cy" pixels abaixo dele: o corte do filtro e o volume.
function corteDoPiso(cy) { return Math.max(240, 20000 * Math.exp(-cy / 75)); }
function volDoPiso(cy) { return 1 - 0.5 * Math.min(1, cy / 330); }
// A cada descida da câmera, o piso acompanha a curva da grua (amostrada a cada 0,1 s).
function abafaNoPorao() {
  for (const [a, , , d] of DESCIDAS) {
    const fim = Math.min(d, DUR + 1);
    evF(a, (q, desde = 0) => {
      for (const [prm, fn] of [[piso.frequency, corteDoPiso], [pisoVol.gain, volDoPiso]]) {
        prm.cancelScheduledValues(q);
        prm.setValueAtTime(fn(descidaEm(a + desde)), q);
        for (let x = desde + 0.1; a + x < fim; x += 0.1) prm.linearRampToValueAtTime(fn(descidaEm(a + x)), q + x - desde);
        prm.linearRampToValueAtTime(fn(descidaEm(fim)), q + fim - a - desde);
      }
    }, fim);
  }
}

// Os eventos são marcados em tempo do mundo (como o roteiro) e guardados em tempo do filme;
// evF marca direto em tempo do filme, para o tempo parado e as descidas. "ate" é para os sons
// longos que, ao avançar o filme, devem voltar a soar do meio.
// A trilha toca no tempo de reprodução (r = t + DA, em sketch.js): ev e evF somam DA, e evR marca
// direto em r, para a cena de fora.
function ev(t, fn) { eventos.push({ t: filme(t) + DA, fn }); }
function evF(t, fn, ate) { eventos.push({ t: t + DA, fn, ate: ate === undefined ? undefined : ate + DA }); }
function evR(r, fn, ate) { eventos.push({ t: r, fn, ate }); }

// opc.partitura troca a música; opc.afina(dt) desafina com o tempo, como caixinha perdendo a corda.
// opc.em troca o marcador (evR para a cena de fora) e opc.dest, a saída (abafado: atrás das paredes).
function valsa(a, b, comp, barra0, opc = {}) {
  const v = opc.vol ?? 1, tempo = comp / 3, pt = opc.partitura ?? VALSA;
  const marca = opc.em ?? ev, saida = () => opc.dest ?? musica;   // os nós só existem depois de ligaSom
  const f = (n, tn) => nota(n) * (opc.afina ? opc.afina(tn - a) : 1);
  for (let k = 0; ; k++) {
    const tb = a + k * comp;
    if (tb >= b) break;
    const [baixo, acorde, mel] = pt[(barra0 + k) % pt.length];
    marca(tb, q => { tom('triangle', f(baixo, tb), q, 0.3 * v, 0.8, saida(), 0.01); tom('sine', f(baixo, tb) * 2, q, 0.1 * v, 0.6, saida(), 0.01); });
    for (const bt of [1, 2]) { const ta = tb + bt * tempo; if (ta < b) marca(ta, q => { for (const n of acorde) caixinha(f(n, ta), q, 0.055 * v, saida(), 0.9); }); }
    let pos = 0;
    for (const [n, dur] of mel) {
      const tn = tb + pos * tempo;
      if (tn < b) marca(tn, q => { caixinha(f(n, tn), q, 0.2 * v, saida(), 1.2 + dur * 0.5); if (opc.dobra) caixinha(f(n, tn) / 2, q, 0.12 * v, saida(), 1.4); });
      pos += dur;
    }
  }
}
function corte(t, alvo) { cortes.push([filme(t) + DA, alvo]); ev(t, q => musica.gain.setTargetAtTime(alvo, q, 0.03)); }
function corteR(r, alvo) { cortes.push([r, alvo]); evR(r, q => musica.gain.setTargetAtTime(alvo, q, 0.03)); }

function volDoTique(t) {
  if (t < T_DENTRO + 1 || t > T_APAGA) return 0;
  for (const [a, b] of PARADAS) if (t >= a && t < b && t < T_CORTE) return 0.1;
  if (t < PARADAS[0][0]) return 0.012 + 0.04 * suave(PARADAS[0][0] - 15, PARADAS[0][0] - 1, t);
  if (t < MEIA_NOITE) return 0.05;
  if (t < T_MORTE) return 0.02;
  if (t < T_PRETA) return 0.02 + 0.05 * suave(126, T_PRETA, t);
  if (t > T_VALSA && t < T_FIM_DANCA) return 0.06;   // embaixo das valsas do fim
  return 0.11;
}

function montaPartitura() {
  eventos = []; cortes = [];
  // 0. a cortina abrindo: o pano arrastando para os lados (a cena de fora é marcada em r, com evR)
  evR(0.25, q => { sopro(q, 2.8, 520, 0.7, 0.07, efeitos, 0.6); sopro(q + 0.1, 2.2, 1600, 1.1, 0.022, efeitos, 0.5); });
  // 1. fora da abadia: vento, o sino da igreja da vila dobrando pelos mortos e o Dies irae grave.
  // O sino para de dobrar quando a menina chora; depois que ela quebra a cruz, ele não volta.
  evR(0.2, q => vento(q, FORA + 0.4, 0.17));
  for (const r of [1.6, 6.2, 10.8, 15.4, 20, 24.6, 29.2]) evR(r, q => sino(q, 0.09, efeitos));
  DIES_IRAE.forEach((n, i) => evR(4 + i * 1.9, q => { tom('triangle', nota(n + '2'), q, 0.26, 1.9, efeitos, 0.08); tom('sine', nota(n + '3'), q, 0.1, 1.9, efeitos, 0.1); }));
  for (const tq of QUEDAS_FORA) evR(tq + 1.1, q => baque(q, 0.12));
  montaAbertura();
  montaRatosDeDentro();
  // as descidas ao porão abafam o palco
  abafaNoPorao();
  // a subida dos ratos pelo rochedo: um bordão grave
  evR(SUBIDA[0][0] + 0.3, q => bordao(q, 12, nota('D2'), 0.08));
  // lá em cima a valsa já toca: de longe, abafada pelas paredes, enquanto a menina chora; mais
  // perto quando a câmera chega ao portão, e a grade a corta
  const V0 = AB.chora[0] - 0.2, BARRAS = Math.round((T_CORTEJO + 0.7 - V0) / 1.1), V1 = V0 + BARRAS * 1.1;
  valsa(V0, V1, 1.1, 0, { vol: 0.16, em: evR, dest: abafado });
  valsa(V1, GRADE[1], 1.1, BARRAS, { vol: 0.3, em: evR });
  corteR(GRADE[1], 0); corte(T_DENTRO + 0.5, 1);
  for (let r = GRADE[0]; r < GRADE[1] - 0.1; r += 0.085) evR(r, q => tique(q, 0.09, efeitos));
  evR(GRADE[1], q => baque(q, 0.8));

  // 2 e 3. o baile, cortado pelo relógio às dez e à meia-noite
  valsa(T_DENTRO + 0.8, PARADAS[0][0], 1.1, 0);
  corte(PARADAS[0][0], 0); corte(PARADAS[0][1], 1);
  valsa(PARADAS[0][1] + 0.2, MEIA_NOITE, 1.1, 8);
  corte(MEIA_NOITE, 0);
  for (const t of GOLPES) ev(t, q => sino(q, 0.55));
  for (let t = T_DENTRO + 1; t < T_VAZIO; t += 1) ev(t, q => tique(q, volDoTique(t)));

  // embaixo do palco: a tosse dos camponeses (as mesmas de tosses(), em porao.js)
  for (const [tt, forca, sala] of tosses()) {
    if (sala !== undefined) ev(tt + 0.01, q => tosseSom(q, 0.1 * forca));
  }
  // a troca: o camponês tosse duas vezes, perde o fôlego e fica pendurado nas varetas; o de trás
  // sobe, pega as varetas e puxa o boneco de volta; o primeiro solta e cai lá embaixo, fora do quadro
  ev(T_TROCA + 0.01, q => tosseSom(q, 0.18, [[0, 1, 0.38], [0.38, 0.85, 0.34], [0.7, 0.5, 0.3]]));
  ev(T_TROCA + 0.95, q => chiado(q, 0.75, 0.025));
  ev(T_TROCA + 1.2, q => sopro(q, 0.9, 520, 0.8, 0.035, efeitos, 0.4));          // o outro subindo do escuro
  ev(T_TROCA + 2.08, q => toc(q, 0.07, 470));                                     // a mão dele fecha na vareta
  ev(T_TROCA + 2.2, q => { toc(q, 0.06, 620, acima); papel(q, 0.08, 0.04, acima); });   // o boneco volta de estalo
  ev(T_TROCA + 2.9, q => { baque(q, 0.3); sopro(q, 0.3, 300, 0.7, 0.05, efeitos, 0.005); });   // o corpo no chão de terra

  // 4. meia-noite: depois da última badalada, um bordão e o Dies irae devagar
  ev(104.4, q => bordao(q, 35.5, nota('D2'), 0.1));
  DIES_IRAE.forEach((n, i) => ev(105.6 + i * 0.95, q => caixinha(nota(n + '4'), q, 0.16, efeitos, 2.4)));

  // 5. a perseguição: a mesma valsa, mais rápida e dobrada uma oitava abaixo; o mascarado dança nela
  corte(T_MORTE - 0.2, 1);
  valsa(T_MORTE, T_PRETA - 0.4, COMPASSO_P, 0, { dobra: true, vol: 1.1 });
  corte(T_PRETA - 0.4, 0);

  // 6. o punhal a um palmo do rosto dele, e o tempo para (em tempo do filme)
  montaTempoParado();
  // a sala preta: ele segura o golpe, o punhal cai tilintando
  ev(T_PEGA, q => { sopro(q, 0.22, 380, 0.8, 0.22, efeitos, 0.004); tom('sine', 70, q, 0.35, 0.3, efeitos, 0.005); });
  ev(T_PEGA + 0.75, q => { caixinha(nota('A6'), q, 0.12, efeitos, 0.5); caixinha(nota('E7'), q + 0.07, 0.09, efeitos, 0.4); });
  ev(T_PEGA + 1.5, q => caixinha(nota('D7'), q, 0.06, efeitos, 0.3));
  // embaixo, quem segura agora são mãos de osso: um grave fundo e os ossos estalando
  ev(142.3, q => { tom('sine', 49, q, 0.16, 2.6, efeitos, 0.7); tom('sine', 73.4, q + 0.2, 0.05, 2.2, efeitos, 0.8); });
  ev(142.75, q => ossosSom(q, 0.5, 0.06, 9));
  ev(147.8, q => ossosSom(q, 0.6, 0.035, 6));   // na valsa, as mãos dele lá embaixo
  // a última valsa de Próspero: a caixinha do começo, lenta, perdendo a corda; para quando ele é solto
  corte(T_VALSA - 0.1, 1);
  valsa(T_VALSA, T_SOLTA, COMPASSO_V, 0, { vol: 0.85, afina: dt => 1 - 0.04 * Math.pow(dt / (T_SOLTA - T_VALSA), 1.6) });
  corte(T_SOLTA + 0.05, 0);
  ev(T_SOLTA + 1.2, q => baque(q, 0.6, acima));
  // os bravos correm e o agarram
  ev(T_CORRE - 0.3, q => bordao(q, 4.3, nota('A1'), 0.13));
  ev(T_AGARRAM, q => sopro(q, 1.0, 800, 0.6, 0.13, efeitos, 0.3));
  // ele abre os braços: o relógio bate uma vez, e a corte dança o Dies irae virado valsa
  ev(T_DOMINA, q => { sino(q, 0.4); baque(q, 0.5, acima); });
  // e as mãos de osso embaixo dão um puxão nas varetas deles, uma depois da outra
  [520, 610, 560, 690, 640, 740].forEach((f, k) => ev(T_DOMINA + 0.035 * k, q => toc(q, 0.05, f, acima)));
  ev(T_DOMINA + 0.02, q => ossosSom(q, 0.22, 0.07, 10));
  corte(T_DANCA_M - 0.1, 1);
  valsa(T_DANCA_M, T_FIM_DANCA, COMPASSO_M, 0, { partitura: VALSA_MACABRA, dobra: true, vol: 1.05 });
  // as mãos de osso se abrem todas juntas: os ossos estalam, as varetas escapam e todos caem,
  // ali e nas outras salas, mais longe
  ev(T_LARGAM, q => { ossosSom(q, 0.32, 0.1, 18); varre(q, 0.8, 2200, 280, 0.8, 0.06, 0.15); });
  for (const f of figuras) {
    const aqui = f.sala === 5, perto = f.sala === 3 || f.sala === 0;   // estas aparecem caindo nos cortes
    ev(quandoCai(f) + 0.95, q => {
      if (aqui) { baque(q, 0.17, acima); papel(q, 0.12, 0.05, acima); }
      else baque(q, perto ? 0.2 : 0.07, abafado);
    });
  }
  // sozinho, a reverência; depois o manto cai vazio e o relógio para
  ev(T_REVERENCIA + 0.5, q => caixinha(nota('D4'), q, 0.12, efeitos, 2.5));
  ev(T_VAZIO, q => sopro(q, 1.9, 800, 0.6, 0.13, efeitos, 0.6));
  ev(T_VAZIO + 1.6, q => baque(q, 0.3, acima));
  [T_VAZIO + 0.5, T_VAZIO + 1.7, T_VAZIO + 3.1].forEach(t => ev(t, q => tique(q, 0.11)));
  ev(T_VAZIO + 0.5, q => bordao(q, 11, nota('D2'), 0.08));
  // no porão vazio: a terra puxa as mãos de osso, os dedos se fecham; depois as varetas dele caem
  // pelo vão, batem no chão de terra, tombam e quicam
  ev(170.95, q => terra(q, 1.7, 0.22));
  ev(171.05, q => ossosSom(q, 0.9, 0.045, 14));
  ev(T_CAEM, q => passa(q, 0.75, 0.06, 0.8));
  // (a ponta já está apoiada no chão: ela só range ao começar a tombar e bate quando deita)
  for (let k = 0; k < 3; k++) {
    const p = pousoDaVareta(k);
    ev(p, q => { toc(q, 0.035, 300 + 45 * k); sopro(q, 0.08, 260, 0.8, 0.03, efeitos, 0.002); });
    ev(p + DEITA, q => { varetaCai(q, 0.12, 250 + 35 * k); sopro(q, 0.25, 420, 0.6, 0.035, efeitos, 0.004); });
  }
  DIES_IRAE.slice(0, 4).forEach((n, i) => ev(174.6 + i * 1.45, q => caixinha(nota(n + '5'), q, 0.11, efeitos, 3)));
  montaPoeiraEVela();
  montaFim();
  eventos.sort((a, b) => a.t - b.t);
}

// A abertura (abertura.js, tempos AB em r): a roda do carrinho, o corpo caindo na pilha, o choro,
// o cordão e a cruz, as manchas pulsando e os ratos nascendo, correndo e subindo o rochedo.
function montaAbertura() {
  // a roda range a cada meia volta (raio de 30 px), mais alto quando a câmera chega perto dela
  let giro0 = carrinhoEm(0).giro;
  for (let r = 0.05; r < AB.para; r += 0.05) {
    const giro = carrinhoEm(r).giro;
    if (Math.floor(giro / Math.PI) > Math.floor(giro0 / Math.PI)) {
      const perto = 0.012 + 0.05 * suave(9, 21, r);
      evR(r, q => rangido(q, perto * (0.7 + 0.3 * Math.random())));
    }
    giro0 = giro;
  }
  evR(AB.para - 0.1, q => rangido(q, 0.05));
  // ela ergue os varais, o corpo escorrega e cai na pilha; ela baixa o carrinho
  evR(AB.ergue[0] + 0.1, q => { rangido(q, 0.045); toc(q + 0.25, 0.04, 330); });
  evR(AB.escorrega[0], q => escorregaSom(q, AB.escorrega[1] - AB.escorrega[0] + 0.1, 0.07));
  evR(AB.pousa, q => { baque(q, 0.34); sopro(q, 0.35, 300, 0.7, 0.07, efeitos, 0.004); terra(q + 0.05, 0.6, 0.06); });
  evR(AB.baixa[1], q => { toc(q, 0.09, 300); toc(q + 0.07, 0.05, 360); });
  evR(AB.larga[1], q => sopro(q, 0.3, 380, 0.8, 0.025, efeitos, 0.05));
  // o choro, nos mesmos trancos do corpo dela (SOLUCOS, em abertura.js): sobre o pai e depois com a
  // mão nos olhos
  SOLUCOS.forEach((tb, i) => evR(tb - 0.17, q => solucoSom(q, 0.06 - 0.008 * (i % 4))));
  // ela arranca a cruz do pescoço, ergue para o castelo e a quebra no joelho
  evR(AB.pega[1], q => cordaoSom(q, 0.12));
  evR(AB.ergueCruz[0], q => sopro(q, 0.9, 520, 0.8, 0.03, efeitos, 0.3));
  evR(AB.quebra - 0.36, q => cruzQuebra(q, 0.36));
  evR(AB.quebra + 0.1, q => tom('sine', 49, q, 0.12, 3.2, efeitos, 0.05));
  // e joga os dois pedaços na pilha
  evR(AB.joga[0], q => passa(q, 0.5, 0.05, 0.35));
  evR(AB.pousaTopo, q => pedacoCai(q, 0.08));
  evR(AB.pousaPe, q => pedacoCai(q, 0.06));
  // as manchas: o sangue corre pelo pano, algo rasteja embaixo dos lençóis (o pano arrastando e uns
  // guinchos abafados) e elas pulsam, cada vez mais depressa, no ritmo do desenho (pulsosDaPilha)
  evR(AB.pulsa, q => { sopro(q, 2.4, 210, 0.8, 0.035, efeitos, 1.2); sopro(q + 0.3, 1.9, 700, 1.6, 0.012, efeitos, 0.9); });
  for (let j = 0; j < N_RATOS_PILHA / POR_FONTE; j++) {
    const ida = inicioDaFonte(j) + 0.35, b = nascimentoDaFonte(j);
    evR(ida, q => sopro(q, b - ida - 0.1, 950, 1.3, 0.011, efeitos, 0.3));
    if (j % 3 === 0) evR(ida + 0.5, q => guincho(q, 0.08, abafado));
  }
  for (const p of pulsosDaPilha()) evR(p, q => pulsaSom(q, 0.2));
  // cada uma estoura (nascimentoDaFonte): o pano rasga molhado e o primeiro rato sai guinchando;
  // depois eles correm e sobem o rochedo
  for (let j = 0; j < N_RATOS_PILHA / POR_FONTE; j++) {
    const r0 = nascimentoDaFonte(j);
    evR(r0, q => rasgaPano(q, 0.1 - 0.004 * j));
    evR(r0 + 0.12, q => { guincho(q, 0.035); patas(q, 0.5, 0.025, 14); });
  }
  // a cruz: os pedaços chacoalham na pilha, sobem num sino curto tocado ao contrário e se juntam com
  // um estalo seco; ela gira rangendo, numa nota que desce, e trava de cabeça para baixo
  evR(AB.treme, q => { for (let x = 0; x < 0.3; x += 0.035 + Math.random() * 0.03) toc(q + x, 0.018 + 0.04 * x, 520 + Math.random() * 300); });
  evR(AB.treme + 0.1, q => sinoAoContrario(q, AB.junta - AB.treme - 0.1, 0.045));
  evR(AB.junta, q => { toc(q, 0.1, 410); toc(q + 0.012, 0.06, 690); baque(q, 0.12); });
  evR(AB.vira[0], q => { rangido(q, 0.026); desliza('sine', 98, 61.7, q, AB.vira[1] - AB.vira[0] + 0.4, 0.04, efeitos, 0, 0.4); });
  evR(AB.vira[1], q => toc(q, 0.07, 300));
  // a menina some na fenda: o pano roçando a pedra
  evR(AB.fenda[1] - 0.55, q => sopro(q, 0.6, 340, 0.7, 0.03, efeitos, 0.15));
  // os guinchos vão sumindo junto com os últimos que entram na boca de esgoto, e de lá sai um
  // sopro grave, de cano
  const fimRatos = fimDosRatosDaPilha(), noAlto = SUBIDA[SUBIDA.length - 1][0];
  const gera = gerador(4242);
  for (let r = AB.nasce + 0.3; r < fimRatos + 0.6; r += 0.22 + gera() * 0.5) {
    const v = 0.026 * (1 - 0.65 * suave(noAlto, fimRatos + 0.6, r)) * (0.5 + gera());
    evR(r, q => guincho(q, v));
  }
  for (let r = AB.nasce + 0.4; r < fimRatos - 0.5; r += 0.9) {
    const n = r < SUBIDA[0][0] + 0.5 ? 1 : 0.85, v = 0.032 * n;
    evR(r, q => patas(q, 1.0, v, Math.round(40 * n)));
  }
  evR(noAlto - 0.2, q => sopro(q, fimRatos - noAlto + 1.4, 150, 0.9, 0.035, efeitos, 0.5));
}

// Os ratos lá dentro (ratos.js), em tempo do mundo: os que passam no baile, o rio no porão à
// meia-noite, o monte na sala azul e o boneco tomando o lugar deles; a caveira sobe e ele ergue a cabeça.
function montaRatosDeDentro() {
  const gera = gerador(8181), guinchos = (a, b, passo, vol) => {
    for (let t = a; t < b; t += passo * (0.5 + gera())) { const v = vol * (0.5 + gera() * 0.7); ev(t, q => guincho(q, v)); }
  };
  // de passagem, no baile e nas primeiras badaladas
  ev(61.4, q => patas(q, 2.4, 0.012, 26));
  ev(77.35, q => patas(q, 1.2, 0.014, 18)); ev(78.7, q => { guincho(q, 0.012); guincho(q + 0.22, 0.009); }); ev(79.4, q => patas(q, 1.3, 0.014, 18));
  for (const a of [88.8, 89.3, 90.0]) ev(a, q => patas(q, 1.5, 0.016, 16));
  ev(91.8, q => patas(q, 2.6, 0.022, 60)); guinchos(92.0, 94.3, 0.35, 0.014);
  // o rio no porão: muitas patas na terra, os guinchos por cima
  ev(MEIA_NOITE + 6 * BADALADA + 0.02, q => patas(q, 3.15, 0.06, 170));
  guinchos(MEIA_NOITE + 6 * BADALADA + 0.1, MEIA_NOITE + 8 * BADALADA - 0.1, 0.16, 0.028);
  // na sala azul eles chegam correndo e se atam pelo rabo num nó: o rei dos ratos, um coro de guinchos
  ev(FORMA.junta[0] - 0.15, q => patas(q, FORMA.junta[1] - FORMA.junta[0] + 0.4, 0.05, 160));
  ev(FORMA.junta[0] + 0.6, q => varre(q, 2.6, 1500, 3400, 1.2, 0.03, 0.85));
  guinchos(FORMA.junta[0], FORMA.torre[1], 0.09, 0.032);
  // a roda bate como um coração (batida, em ratos.js), se contorce num chiado molhado e zune grave
  for (let b = BATIDA0; b < FORMA.torre[1] - 0.1; b += BATIDA) ev(b, q => pulsaSom(q, 0.2));
  for (let t = FORMA.junta[1] - 0.6; t < FORMA.torre[1]; t += 0.11 + gera() * 0.08) {
    const f = 500 + gera() * 900;
    ev(t, q => varre(q, 0.16, f, f * 0.6, 5, 0.014, 0.4));
  }
  {
    const dur = FORMA.torre[1] - FORMA.junta[1] + 1.4;
    ev(FORMA.junta[1] - 0.8, q => { tom('triangle', 55, q, 0.05, dur, efeitos, 0.7); tom('sine', 82.4, q, 0.035, dur, efeitos, 0.9); });
  }
  // e se retorce para cima, em espiral: um sopro que sobe
  ev(FORMA.torre[0], q => varre(q, FORMA.torre[1] - FORMA.torre[0] + 0.15, 300, 1800, 1.4, 0.035, 0.8));
  // o boneco aparece aos pedaços: o pano se fazendo, e os ratos cuspidos guinchando e fugindo
  ev(FORMA.revela[0], q => { varre(q, FORMA.revela[1] - FORMA.revela[0] + 0.2, 240, 2600, 0.9, 0.08, 0.88); papel(q + 0.2, 1.3, 0.05); });
  ev(FORMA.revela[0] + 0.05, q => patas(q, 1.4, 0.03, 50));
  guinchos(FORMA.revela[0] + 0.2, FORMA.revela[1] + 0.6, 0.2, 0.024);
  ev(FORMA.revela[0] + 0.5, q => patas(q, 1.8, 0.03, 50));
  // a caveira sobe no capuz vazio; ele levanta a cabeça
  ev(FORMA.rosto[0], q => { desliza('sine', 46, 69, q, 1.3, 0.13, efeitos, 0, 0.5); sopro(q, 1.1, 340, 0.7, 0.05, efeitos, 0.4); });
  ev(FORMA.ergue[0] + 0.05, q => { ossosSom(q, 0.14, 0.05, 4); toc(q + 0.1, 0.04, 820); });
  // no fim, quando o manto cai vazio, os ratos saem de baixo dele e somem nas frestas do assoalho
  ev(T_VAZIO + 0.28, q => patas(q, 2.0, 0.04, 90));
  ev(T_VAZIO + 0.5, q => varre(q, 1.7, 3400, 1500, 1.2, 0.016, 0.3));
  guinchos(T_VAZIO + 0.35, T_VAZIO + 2.2, 0.15, 0.022);
}

// Brasa estalando longe: estalinhos secos e espaçados, com um chiado baixo por baixo.
function estalidos(q, dur, vol) {
  for (let x = 0.2; x < dur; x += 0.12 + Math.random() * 0.5) {
    const v = vol * (0.3 + Math.random() * 0.7);
    sopro(q + x, 0.008 + Math.random() * 0.012, 1800 + Math.random() * 3000, 2, v, efeitos, 0.001);
    if (Math.random() < 0.25) tom('sine', 160 + Math.random() * 120, q + x, v * 0.5, 0.05, efeitos, 0.002);
  }
  sopro(q, dur, 900, 0.6, vol * 0.25, efeitos, 1.5);
}
// O último plano, lá fora (fim.js), em segundos desde T_EPI. Nenhum sino: a igreja da vila não
// dobra mais por ninguém. O vento, a brasa estalando longe, as patas do rato que entra na fenda, um
// guincho distante e, quando a lua fica vermelha, um grave que cresce devagar.
function montaFim() {
  const U = (u, fn) => ev(T_EPI + u, fn);
  U(-0.2, q => vento(q, 12.8, 0.16));
  U(0.1, q => estalidos(q, 11.5, 0.032));
  U(0.55, q => patas(q, 1.85, 0.016, 24));
  U(1.2, q => guincho(q, 0.006));
  U(5.9, q => guincho(q, 0.008));
  U(RUBRO_FIM[0] - 0.3, q => bordao(q, 6.6, nota('D1'), 0.11));
}

// O que só se ouve embaixo do palco: a poeira caindo nos passos de quem dança (só nos compassos em
// que a câmera está no porão), os passos do mascarado pelo assoalho na perseguição, a poeira de
// todos caindo juntos, e a vela que treme e apaga (porao.js: TRECHOS_POEIRA, VELA).
function montaPoeiraEVela() {
  const embaixo = w => descidaEm(filme(w)) > 150;
  const vol = [0.02, 0.02, 0.034, 0.026, 0.026];
  TRECHOS_POEIRA().forEach(([a, b, comp], i) => {
    for (let tb = a; tb <= b; tb += comp) {
      if (!embaixo(tb)) continue;
      ev(tb + 0.12, q => areia(q, 0.9, vol[i]));
      if (i === 2) ev(tb, q => passoEmCima(q, 0.16));
    }
  });
  ev(T_LARGAM + 0.12, q => areia(q, 0.55, 0.06, 30));   // acaba no corte para as outras salas
  ev(VELA.deita[0] - 0.1, q => { chamaTreme(q, VELA.apaga - VELA.deita[0] + 0.05, 0.05); varre(q, 0.55, 280, 760, 1.1, 0.024, 0.8); });
  ev(VELA.apaga, q => velaApaga(q, 0.1));
}

// O tempo parado, em tempo do filme (s = t - T_PARA). Nada de estrondo: a última batida do relógio
// fica no ar, o som escorre e some com a cor; a câmera desce ao porão parado, onde só se ouve um
// apito e um grave; a barra do manto passa entre os braços dos camponeses (s 3,0 a 6,6, como em
// desenhaBarra) e, no fim, o tempo volta num sopro ao contrário.
function montaTempoParado() {
  const S = (s, fn, ate) => evF(T_PARA + s, fn, ate === undefined ? undefined : T_PARA + ate);
  S(0, q => drena(q));
  S(0.5, (q, desde) => zumbido(q, D_PARA - 0.8, desde), D_PARA - 0.3);
  S(3.0, (q, desde) => arrasto(q, 3.6, 0.09, desde), 6.6);
  S(D_PARA - 1.1, q => voltaOTempo(q, 1.1));
}

// No fim do filme a cortina fecha: o mesmo pano arrastando.
function fechaCortinaSom() {
  if (!ac || mudo) return;
  const q = ac.currentTime + 0.15;
  sopro(q, 2.6, 480, 0.7, 0.07, efeitos, 0.6);
  sopro(q + 0.1, 2, 1500, 1.1, 0.02, efeitos, 0.5);
  sino(q + 2.25, 0.3);   // e o relógio bate mais uma vez quando aparece o "Fim"
}

function ligaSom() {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    if (mestre) mestre.gain.setTargetAtTime(0, ac.currentTime, 0.04);   // cala a execução anterior
    const n = ac.sampleRate * 2;
    ruidoBuf = ac.createBuffer(1, n, ac.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const sala = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const x = sala.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
    mestre = ac.createGain(); mestre.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor();
    mestre.connect(comp); comp.connect(ac.destination);
    reverb = ac.createConvolver(); reverb.buffer = sala;
    const volta = ac.createGain(); volta.gain.value = 0.42;
    reverb.connect(volta); volta.connect(mestre);
    musica = ac.createGain(); efeitos = ac.createGain(); acima = ac.createGain();
    piso = ac.createBiquadFilter(); piso.type = 'lowpass'; piso.frequency.value = 20000; piso.Q.value = 0.7;
    pisoVol = ac.createGain();
    musica.connect(piso); acima.connect(piso); piso.connect(pisoVol);
    for (const b of [pisoVol, efeitos]) { b.connect(mestre); b.connect(reverb); }
    abafado = ac.createBiquadFilter(); abafado.type = 'lowpass'; abafado.frequency.value = 650; abafado.connect(efeitos);
    montaPartitura();
    iEv = 0;
  } catch (e) { ac = null; console.warn('Sem áudio:', e); }
}

// Chamado a cada quadro: agenda o que cai nos próximos instantes do filme (t aqui é o tempo de reprodução).
function tocaSom(t) {
  if (!ac) return;
  while (iEv < eventos.length && eventos[iEv].t < t + 0.3) {
    const e = eventos[iEv++];
    if (e.t >= t - 0.08) e.fn(ac.currentTime + Math.max(0.01, e.t - t));
  }
}
// Ao pular no tempo, a trilha é remontada: o que soava antes se cala e a partitura recomeça em t.
function buscaSom(t) {
  if (!ac || mudo) return;
  ligaSom();
  if (!ac) return;
  iEv = eventos.findIndex(e => e.t >= t);
  if (iEv < 0) iEv = eventos.length;
  // os sons longos que já tinham começado voltam a soar do ponto em que o filme está
  for (const e of eventos) if (e.ate !== undefined && e.t < t && e.ate > t) e.fn(ac.currentTime + 0.02, t - e.t);
  let alvo = 1;
  for (const [tc, a] of cortes) if (tc <= t) alvo = a;
  musica.gain.setTargetAtTime(alvo, ac.currentTime, 0.03);
}
