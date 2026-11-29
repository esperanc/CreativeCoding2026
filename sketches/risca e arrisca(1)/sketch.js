// =====================================================================
//  RISCA E ATRAVESSA — jogo de puzzles com desenho (p5.js, WEBGL)
//  Fluxo: DESENHE por 10 s -> os traços ganham física -> leve o
//  personagem até a bandeira.
//  Controles: A/D ou setas = andar | W/Espaço/↑ = pular | R = reiniciar fase
//  Na fase de desenho: arraste o mouse | Enter = terminar | Z = desfazer | C = limpar
// =====================================================================
 
const W = 960, H = 540;
const GRAV = 0.5;            // px/frame^2
const SUB = 4, DT = 1 / SUB; // subpassos de física por frame
const CIRC = [12, 30, 48];   // alturas (acima dos pés) dos 3 círculos de colisão
const CR = 12;               // raio de cada círculo do personagem
const MC = 4;                // massa do personagem
const THICK = 9, HT = THICK / 2; // espessura do traço
const SEG = 6;               // espaçamento entre pontos do traço
const DRAW_TIME = 10;        // segundos de desenho
const SPEED = 3.4, JUMP = 9.5, MU = 0.9;
 
// ---------------------------------------------------------------------------
// Cada fase:
//  plats    [x, y, largura, altura]
//  ink      tinta de cada rodada de desenho
//  holes    [início, fim] do buraco a atravessar em cada rodada. O tempo de vida da
//           ponte = distância até o fim do buraco / velocidade * slack (quanto menor
//           o slack, mais apertado). Buraco maior => ponte dura mais.
//  fire     bolas de fogo que saltam dos buracos (x, altura do topo, pausa, fase)
//  saws     serras pendulares (pivô, comprimento, amplitude em rad, período em s)
//  plates   botões no chão (g = grupo)
//  movers   plataformas verticais: 'surge' (sobe do fundo ao apertar o botão) ou kind 'lift' (sobe e desce
//           sempre; o botão congela/libera). triggers: {x, needOn (botão pressionado), maxY}
// ---------------------------------------------------------------------------
const LEVELS = [
  // ===================== TUTORIAL (tut: true) — folgado: muito tempo e tinta =====================
  { tut: true, name: 'Desenhe uma ponte', hint: '',
    tip: '<b>1. Desenhe.</b> Ao começar você tem <b>10 s</b>: segure o botão do mouse e arraste para riscar. A barra azul é a <b>tinta</b> (ela acaba!). <b>Z</b> desfaz, <b>C</b> limpa, <b>Enter</b> termina antes.<br>' +
         '<b>2. Atravesse.</b> Passados os 10 s o traço ganha <b>gravidade</b>. Ande com <b>A/D</b> (ou setas) e pule com <b>W/Espaço</b>. A barra amarela mostra quanto tempo a ponte ainda existe — <b>corra!</b> Cair no abismo (lava) reinicia a fase.<br>' +
         '<b>Objetivo:</b> chegar à bandeira verde. Aqui: desenhe uma ponte reta sobre o buraco.',
    plats: [[0, 440, 300, 120], [560, 440, 400, 120]],
    start: [60, 440], goal: [890, 440], ink: [480], holes: [[300, 560]], slack: 3, triggers: [] },
  { tut: true, name: 'Física do traço', hint: '',
    tip: 'Os traços <b>caem, giram e colidem com o boneco em qualquer direção</b> — não só por cima. Tudo o que você desenha é um objeto sólido.<br>' +
         'A parede é alta demais para pular: apoie uma <b>rampa</b> nela (ou faça degraus). O boneco também empurra traços leves.',
    plats: [[0, 470, 960, 80], [500, 330, 50, 140]],
    start: [60, 470], goal: [880, 470], ink: [400], holes: [[500, 550]], slack: 2.8, triggers: [] },
  { tut: true, name: 'Bolas de fogo', hint: '',
    tip: '<b>Bolas de fogo</b> saltam dos abismos, sobem até certa altura, caem, esperam um instante e <b>repetem o ciclo</b> (como no Mario). Encostar nelas reinicia a fase.<br>' +
         'Desenhe a ponte, observe o ritmo e atravesse quando a bola estiver <b>embaixo</b> — a ponte tem tempo limitado, então não demore muito.',
    plats: [[0, 440, 250, 120], [500, 440, 460, 120]],
    start: [60, 440], goal: [890, 440], ink: [450], holes: [[250, 500]], slack: 3.2, triggers: [],
    fire: [{ x: 375, top: 300, wait: 70, phase: 0 }] },
  { tut: true, name: 'Serra pendular', hint: '',
    tip: '<b>Serras pendulares</b> balançam de um pivô no alto e giram. Encostar nelas reinicia a fase.<br>' +
         'Não há abismo aqui: só <b>cronometre a passagem</b>. Espere a serra se afastar e corra por baixo dela. Nas fases 4 a 6 elas aparecem junto com abismos!',
    plats: [[0, 450, 960, 110]],
    start: [60, 450], goal: [890, 450], noStartDraw: true, ink: [1], holes: [[0, 0]], slack: 2, triggers: [],
    saws: [{ px: 480, py: 185, len: 200, amp: 0.6, per: 2.6, r: 22, phase: 0 }] },
  { tut: true, name: 'Botão e ilha', hint: '',
    tip: 'O <b>botão dourado</b> no chão é acionado ao <b>pisar</b>. Aqui ele faz uma <b>ilha surgir no meio do abismo</b>, que é largo demais para a tinta.<br>' +
         'Pise no botão, vá até a borda e desenhe uma ponte até a ilha. Na ilha você ganha <b>outra rodada de desenho</b> para o trecho seguinte.',
    plats: [[0, 450, 150, 110], [700, 450, 260, 110]],
    start: [60, 450], goal: [900, 450], noStartDraw: true, ink: [300, 300], holes: [[150, 380], [470, 700]], slack: 2.8,
    triggers: [{ x: 140, needOn: 0 }, { x: 400 }],
    plates: [{ x: 62, y: 450, g: 0, msgOn: 'Clique! Uma ilha surgiu no abismo.', msgOff: 'Clique! A ilha desceu.' }],
    movers: [{ x: 380, w: 90, y0: 700, y1: 451, h: 100, g: 0, inv: false }] },
  { tut: true, name: 'O elevador', hint: '',
    tip: 'A plataforma laranja <b>sobe e desce sozinha</b>: suba nela e salte para a plataforma de cima. O <b>botão dourado</b> lá <b>congela</b> o elevador na altura atual; apertando de novo ele volta a se mover na mesma direção.<br>' +
         '<b>Congele-o o mais alto possível</b> (quanto mais alto, menos tinta a ponte gasta), volte para ele e desenhe a ponte até a bandeira. Se estiver baixo demais, a rodada de desenho não começa.',
    plats: [[0, 450, 160, 110], [0, 230, 130, 60], [600, 120, 360, 60]],
    start: [60, 450], goal: [900, 120], noStartDraw: true, ink: [470], holes: [[240, 600]], slack: 3,
    triggers: [{ x: 235, needOn: 0, maxY: 215 }],
    plates: [{ x: 30, y: 230, g: 0, msgOn: 'Elevador congelado!', msgOff: 'Elevador liberado.' }],
    movers: [{ kind: 'lift', x: 160, w: 90, y0: 450, y1: 170, h: 100, g: 0, spd: 1.5, dwell: 60 }] },
  // ===================== FASES =====================
  // 1 — fácil: uma ponte reta resolve
  { name: 'A ponte', hint: 'Há um abismo. Desenhe uma ponte que se apoie nas duas bordas.',
    plats: [[0, 440, 300, 120], [560, 440, 400, 120]],
    start: [60, 440], goal: [890, 440], ink: [420], holes: [[300, 560]], slack: 1.25, triggers: [] },
  // 2 — fácil/médio: precisa subir uma parede
  { name: 'A rampa', hint: 'A parede é alta demais. Desenhe uma rampa (ou um triângulo!).',
    plats: [[0, 470, 960, 80], [500, 330, 50, 140]],
    start: [60, 470], goal: [880, 470], ink: [330], holes: [[500, 550]], slack: 1.4, triggers: [] },
  // 3 — médio: ilha + bolas de fogo
  { name: 'Dois atos', hint: 'Suba até a ilha (lá terá outra rodada). Cuidado com as bolas de fogo!',
    plats: [[0, 450, 230, 110], [330, 375, 150, 185], [680, 450, 280, 110]],
    start: [60, 450], goal: [890, 450], ink: [320, 300], holes: [[230, 360], [480, 680]], slack: 1.5,
    triggers: [400],
    fire: [{ x: 280, top: 330, wait: 70, phase: 0 }, { x: 580, top: 280, wait: 60, phase: 55 }] },
  // 4 — difícil: serras pendulares
  { name: 'O pilar', hint: 'Serras pendulares! Ponte até o pilar, nova rodada no pilar. Tinta curta!',
    plats: [[0, 450, 200, 110], [430, 370, 70, 190], [760, 450, 200, 110]],
    start: [60, 450], goal: [890, 450], ink: [290, 290], holes: [[200, 430], [500, 760]], slack: 1.65,
    triggers: [440],
    fire: [{ x: 245, top: 300, wait: 60, phase: 20 }, { x: 575, top: 270, wait: 55, phase: 70 }],
    saws: [{ px: 335, py: 185, len: 200, amp: 0.5, per: 2.8, r: 22, phase: 0 },
           { px: 655, py: 185, len: 200, amp: 0.55, per: 2.4, r: 22, phase: 1.4 }] },
  // 5 — o botão faz SURGIR uma ilha no meio do abismo largo demais para a tinta
  { name: 'O botão', hint: 'O abismo é largo demais para a tinta. Pise no botão dourado: uma ilha surge no meio. Desenhe uma ponte até ela e outra depois dela.',
    plats: [[0, 450, 150, 110], [700, 450, 260, 110]],
    start: [60, 450], goal: [900, 450], noStartDraw: true, ink: [270, 270], holes: [[150, 380], [470, 700]], slack: 1.65,
    triggers: [{ x: 140, needOn: 0 }, { x: 400 }],
    plates: [{ x: 62, y: 450, g: 0, msgOn: 'Clique! Uma ilha surgiu no abismo.', msgOff: 'Clique! A ilha desceu.' }],
    movers: [{ x: 380, w: 90, y0: 700, y1: 451, h: 100, g: 0, inv: false }],
    fire: [{ x: 265, top: 300, wait: 55, phase: 10 }],
    saws: [{ px: 585, py: 185, len: 200, amp: 0.5, per: 2.6, r: 22, phase: 0.7 }] },
  // 6 — a plataforma sobe e desce sozinha; o botão lá em cima a congela. Fixe-a o mais alto possível.
  { name: 'O elevador', hint: 'Suba no elevador até a plataforma de cima. O botão dourado congela o elevador (e libera de novo). Congele-o o mais alto possível e desenhe a ponte até a bandeira.',
    plats: [[0, 450, 160, 110], [0, 230, 130, 60], [600, 120, 360, 60]],
    start: [60, 450], goal: [900, 120], noStartDraw: true, ink: [405], holes: [[240, 600]], slack: 1.65,
    triggers: [{ x: 235, needOn: 0, maxY: 220 }],
    plates: [{ x: 30, y: 230, g: 0, msgOn: 'Elevador congelado! Quanto mais alto, menos tinta a ponte gasta.', msgOff: 'Elevador liberado.' }],
    movers: [{ kind: 'lift', x: 160, w: 90, y0: 450, y1: 170, h: 100, g: 0, spd: 1.5, dwell: 60 }],
    fire: [{ x: 380, top: 100, wait: 40, phase: 0 }, { x: 500, top: 100, wait: 40, phase: 75 }] },
];
 
const TUT = LEVELS.filter(l => l.tut).length;   // quantidade de fases de tutorial (as primeiras)
let lvl, levelIdx = 0;
let visPlats = [], plats = [];
let bodies = [], pending = [], cur = null;
let ch, triggers = [], rodada = 0;
let anim = 0, gOn = {}, movers = [], plates = [];
let HAZ = true;                       // perigos ligados (desligado só nos testes)
const FG = 0.32, FBASE = H + 20, FR = 14, MOVE_SPD = 5;
const HZR = 13;                       // raio do boneco para serras e fogo (ele é mais largo que o círculo de colisão)
 
// cena animada de fundo do menu: o boneco "desenha" duas pontes, atravessa, e o ciclo recomeça (480 frames)
const MENU_SCENE = {
  name: 'menu', hint: '', plats: [[0, 450, 260, 110], [420, 450, 120, 110], [700, 450, 260, 110]],
  start: [40, 450], goal: [905, 450], ink: [1], holes: [[0, 0]], slack: 1, triggers: [],
  fire: [{ x: 340, top: 300, wait: 120 - 2 * Math.sqrt(2 * FG * (H + 20 - 300)) / FG, phase: 0 }],
  saws: [{ px: 620, py: 185, len: 200, amp: 0.6, per: 2, r: 22, phase: -0.9 }],
};
let demo = { strokes: [], pen: null };
let state = 'menu';          // menu | draw | play | win | end
let drawEnd = 0, inkLeft = 0, inkMax = 1, winAt = 0;
let msg = '', msgUntil = 0;
let hud, lastHud = '';
const keys = {};
 
// ---------------------------------------------------------------- setup
function setup() {
  createCanvas(W, H, WEBGL);
  frameRate(60);
  document.body.style.background = '#0d0221';
  hud = createDiv('');
  hud.style('font-family', 'system-ui, sans-serif');
  hud.style('color', '#e6e6e6');
  hud.style('font-size', '15px');
  hud.style('line-height', '1.5');
  hud.style('width', W + 'px');
  hud.style('padding', '8px 0');
  tipBox = createDiv('');
  tipBox.style('font-family', 'system-ui, sans-serif');
  tipBox.style('color', '#e6e6e6');
  tipBox.style('font-size', '15px');
  tipBox.style('line-height', '1.5');
  tipBox.style('width', (W - 28) + 'px');
  tipBox.style('padding', '10px 14px');
  tipBox.style('background', '#24104a');
  tipBox.style('border-left', '4px solid #ff71ce');
  tipBox.style('border-radius', '6px');
  tipBox.style('display', 'none');
  buildUI();
  goMenu();
}
 
 
// ============================================================ trilha sonora
// Música sintetizada na hora com a Web Audio API (sem arquivos nem bibliotecas).
// Começa no primeiro clique/tecla (regra dos navegadores). Tecla N ou o botão 🔊 ligam/desligam.
const MUSIC = { ctx: null, master: null, noise: null, timer: null, on: true, track: 'menu', step: 0, next: 0 };
try { if (localStorage.getItem('risca_music') === 'off') MUSIC.on = false; } catch (e) {}
 
// 4 compassos (16 passos cada) em Lá menor: Am – F – C – G. 0 = pausa, números = notas MIDI.
const LEAD = [
  [76, 0, 0, 72, 0, 76, 0, 81,  0, 79, 0, 76, 0, 0, 0, 0],
  [77, 0, 0, 81, 0, 84, 0, 81,  0, 77, 0, 72, 0, 0, 0, 0],
  [72, 0, 76, 0, 79, 0, 84, 0, 79, 0, 76, 0, 72, 0, 0, 0],
  [74, 0, 79, 0, 83, 0, 79, 0, 74, 0, 71, 0, 67, 0, 0, 0],
];
const BASS = [45, 41, 48, 43];
const TRACKS = {
  menu: { bpm: 96,  wave: 'triangle', lead: 0.20, shift: 0,  hat: false, kick: false },   // menu e tutorial
  game: { bpm: 124, wave: 'square',   lead: 0.07, shift: 0,  hat: true,  kick: true },    // fases 1 a 3
  hard: { bpm: 146, wave: 'square',   lead: 0.07, shift: -2, hat: true,  kick: true },    // fases 4 a 6
};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
 
function audioInit() {
  if (typeof window === 'undefined') return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!MUSIC.ctx) {
    MUSIC.ctx = new AC();
    MUSIC.master = MUSIC.ctx.createGain();
    MUSIC.master.gain.value = MUSIC.on ? 0.16 : 0;
    MUSIC.master.connect(MUSIC.ctx.destination);
    const n = MUSIC.ctx.sampleRate * 0.1, buf = MUSIC.ctx.createBuffer(1, n, MUSIC.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    MUSIC.noise = buf;
    MUSIC.next = MUSIC.ctx.currentTime + 0.1;
    MUSIC.timer = setInterval(musicSchedule, 30);
  }
  if (MUSIC.ctx.state === 'suspended') MUSIC.ctx.resume();
}
 
function musicNote(freq, t, dur, type, vol) {
  const c = MUSIC.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(MUSIC.master);
  o.start(t); o.stop(t + dur + 0.03);
}
function musicHat(t, vol) {
  const c = MUSIC.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = MUSIC.noise; f.type = 'highpass'; f.frequency.value = 7000;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  src.connect(f); f.connect(g); g.connect(MUSIC.master);
  src.start(t); src.stop(t + 0.08);
}
function musicKick(t) {
  const c = MUSIC.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g); g.connect(MUSIC.master); o.start(t); o.stop(t + 0.2);
}
 
function musicStep(step, t, tr, sd) {
  const bar = Math.floor(step / 16), s = step % 16;
  if (s % 2 === 0) musicNote(mtof(BASS[bar] + tr.shift + (s % 4 === 0 ? 0 : 12)), t, sd * 1.8, 'triangle', 0.42);
  const m = LEAD[bar][s];
  if (m) musicNote(mtof(m + tr.shift), t, sd * 2.2, tr.wave, tr.lead);
  if (tr.kick && s % 4 === 0) musicKick(t);
  if (tr.hat && s % 2 === 1) musicHat(t, 0.10);
}
 
function musicSchedule() {
  const c = MUSIC.ctx;
  if (!c || c.state !== 'running') return;
  const tr = TRACKS[MUSIC.track], sd = 60 / tr.bpm / 4;   // duração de 1/16
  if (MUSIC.next < c.currentTime) MUSIC.next = c.currentTime + 0.05;   // aba ficou em segundo plano: ressincroniza
  while (MUSIC.next < c.currentTime + 0.2) {
    musicStep(MUSIC.step, MUSIC.next, tr, sd);
    MUSIC.next += sd;
    MUSIC.step = (MUSIC.step + 1) % 64;
  }
}
 
// escolhe a faixa conforme onde o jogador está (chamado todo frame; só reinicia se mudar)
function musicTick() {
  let want = 'menu';
  if (state === 'draw' || state === 'play' || state === 'win') want = lvl.tut ? 'menu' : (levelIdx - TUT >= 3 ? 'hard' : 'game');
  if (want !== MUSIC.track) { MUSIC.track = want; MUSIC.step = 0; }
}
 
function musicToggle() {
  MUSIC.on = !MUSIC.on;
  try { localStorage.setItem('risca_music', MUSIC.on ? 'on' : 'off'); } catch (e) {}
  if (MUSIC.master) MUSIC.master.gain.setTargetAtTime(MUSIC.on ? 0.16 : 0, MUSIC.ctx.currentTime, 0.05);
  if (ui.mute) ui.mute.textContent = MUSIC.on ? '🔊' : '🔇';
  audioInit();
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', audioInit);
  window.addEventListener('keydown', audioInit);
}
 
// ---------------------------------------------------------------- menu (HTML sobre o canvas)
let tipBox, ui = {};
 
function buildUI() {
  const cv = document.querySelector && document.querySelector('canvas');
  if (!cv) return;
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:relative;width:${W}px;height:${H}px;`;
  cv.parentNode.insertBefore(wrap, cv);
  wrap.appendChild(cv);
  const ov = document.createElement('div');
  ov.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;flex-direction:column;' +
    'align-items:center;justify-content:center;gap:14px;text-align:center;color:#f1f1f1;' +
    'font-family:"Trebuchet MS",system-ui,sans-serif;background:radial-gradient(ellipse at center,rgba(60,15,110,.45),rgba(10,2,33,.78));';
  wrap.appendChild(ov);
  ui.ov = ov;
  const mute = document.createElement('button');
  mute.textContent = MUSIC.on ? '🔊' : '🔇';
  mute.title = 'Música (N)';
  mute.style.cssText = 'position:absolute;right:10px;top:10px;z-index:5;width:40px;height:40px;border-radius:50%;' +
    'border:2px solid #6a7396;background:rgba(20,22,32,.75);color:#fff;font-size:18px;cursor:pointer;';
  mute.addEventListener('mousedown', e => e.stopPropagation());   // não deixa o p5 tratar como clique no jogo
  mute.onclick = e => { e.stopPropagation(); musicToggle(); mute.blur(); };
  wrap.appendChild(mute);
  ui.mute = mute;
}
 
const BTN = 'cursor:pointer;border:2px solid #05ffdc;border-radius:10px;padding:12px 34px;font-size:22px;font-weight:700;' +
            'font-family:inherit;background:linear-gradient(180deg,#ff71ce,#b967ff);color:#fff;' +
            'box-shadow:0 4px 0 #4a1a8c,0 0 22px rgba(255,113,206,.55);min-width:260px;text-shadow:0 2px 0 rgba(60,10,110,.6);';
const BTN2 = 'cursor:pointer;border:2px solid #6a7396;border-radius:10px;padding:8px 22px;font-size:16px;' +
             'font-family:inherit;background:rgba(20,5,50,.55);color:#bff;min-width:260px;border-color:#b967ff;';
const TITLE_STYLE = 'font-size:78px;font-weight:900;letter-spacing:1px;margin:0;line-height:1.1;' +
                    'background:linear-gradient(180deg,#ffd1f4 0%,#ff71ce 45%,#b967ff 70%,#01cdfe 100%);-webkit-background-clip:text;background-clip:text;color:transparent;' +
                    'filter:drop-shadow(0 4px 0 #3a1a7a) drop-shadow(0 0 16px rgba(255,113,206,.65));';
const SQUIGGLE = '<svg width="360" height="22" viewBox="0 0 360 22" style="margin-top:-4px"><path d="M6 14 C 40 2, 70 22, 110 10 S 190 2, 230 12 S 310 20, 354 6" ' +
                 'fill="none" stroke="#05ffa1" stroke-width="7" stroke-linecap="round"/></svg>';
 
function overlayHTML(kind) {
  if (kind === 'menu') {
    return `<h1 style="${TITLE_STYLE}">Risca e arrisca</h1>${SQUIGGLE}` +
      `<div style="font-size:18px;color:#c5cbe4;margin-bottom:8px">Desenhe pontes, rampas e atalhos — e arrisque a travessia.</div>` +
      `<button data-act="play" style="${BTN}">▶ Jogar</button>` +
      `<button data-act="skip" style="${BTN2}">Pular tutorial</button>`;
  }
  if (kind === 'intro') {
    return `<h2 style="font-size:44px;margin:0;color:#ff9be5;text-shadow:0 3px 0 #4a1a8c,0 0 14px #ff71ce">Como jogar</h2>` +
      `<div style="max-width:640px;font-size:19px;line-height:1.55;text-align:left;background:rgba(30,10,64,.9);border:2px solid #b967ff;padding:18px 26px;border-radius:12px">` +
      `🎯 Leve o boneco até a <b style="color:#6ce0a8">bandeira verde</b>.<br>` +
      `✏️ Em momentos especiais você tem <b>10 s</b> para <b>desenhar com o mouse</b> (segure e arraste). A tinta é limitada.<br>` +
      `🧱 Depois disso o desenho vira um objeto sólido com <b>gravidade</b>: cai, gira e colide em qualquer direção.<br>` +
      `⏳ As pontes <b>somem depois de alguns segundos</b> — seja rápido!<br>` +
      `⌨️ <b>A/D</b> ou setas: andar · <b>W/Espaço</b>: pular · <b>R</b>: reiniciar · <b>M</b>: menu` +
      `</div>` +
      `<button data-act="start" style="${BTN}">Começar</button>`;
  }
  if (kind === 'end') {
    return `<h1 style="${TITLE_STYLE}">Você conseguiu! 🎉</h1>${SQUIGGLE}` +
      `<div style="font-size:20px;color:#c5cbe4;margin-bottom:8px">Todas as fases concluídas.</div>` +
      `<button data-act="menu" style="${BTN}">Voltar ao menu</button>`;
  }
  return '';
}
 
function showOverlay(kind) {
  if (!ui.ov) return;
  if (ui.kind === kind) return;
  ui.kind = kind;
  if (!kind) { ui.ov.style.display = 'none'; ui.ov.innerHTML = ''; return; }
  ui.ov.innerHTML = overlayHTML(kind);
  ui.ov.style.display = 'flex';
  ui.ov.querySelectorAll('[data-act]').forEach(b => { b.onclick = () => uiAct(b.dataset.act); });
}
 
function uiAct(a) {
  if (a === 'play') { state = 'intro'; showOverlay('intro'); }
  else if (a === 'start') startLevel(0);
  else if (a === 'skip') startLevel(TUT);
  else if (a === 'menu') goMenu();
}
 
function goMenu() {
  level_setup(0, MENU_SCENE);
  demo = { strokes: [], pen: null };
  state = 'menu';
  for (const k in keys) keys[k] = false;
  showOverlay('menu');
  if (tipBox) tipBox.style('display', 'none');
}
 
function level_setup(i, custom) {
  levelIdx = i;
  lvl = custom || LEVELS[i];
  visPlats = lvl.plats.map(p => ({ x: p[0], y: p[1], w: p[2], h: p[3] }));
  plats = visPlats.concat([
    { x: -80, y: -600, w: 80, h: 1800 },   // paredes invisíveis
    { x: W, y: -600, w: 80, h: 1800 },
  ]);
  bodies = []; pending = []; cur = null;
  triggers = lvl.triggers.map(t => Object.assign({ done: false }, typeof t === 'number' ? { x: t } : t));
  rodada = 0; anim = 0; gOn = {};
  plates = (lvl.plates || []).map(p => ({ x: p.x, y: p.y, w: 44, g: p.g, down: false, msgOn: p.msgOn, msgOff: p.msgOff }));
  movers = (lvl.movers || []).map(m => {
    const lift = m.kind === 'lift';
    const p = { x: m.x, y: lift ? m.y0 : moverTarget(m), w: m.w, h: m.h, y0: m.y0, y1: m.y1, g: m.g, inv: m.inv,
                lift, spd: m.spd || 1.5, dwell: m.dwell || 0, dir: -1, wait: m.dwell || 0 };
    plats.push(p);
    return p;
  });
  ch = { x: lvl.start[0], y: lvl.start[1], vx: 0, vy: 0, face: 1,
         grounded: false, coyote: 0, jumpBuf: 0, ph: 0, input: false };
}
 
function startLevel(i) {
  showOverlay(null);
  demo = { strokes: [], pen: null };
  level_setup(i);
  if (tipBox) {
    if (lvl.tip) { tipBox.html(lvl.tip); tipBox.style('display', 'block'); }
    else tipBox.style('display', 'none');
  }
  if (lvl.noStartDraw) { state = 'play'; rodada = -1; }   // fase sem desenho inicial
  else beginDraw(lvl.ink[0]);
}
 
// plataforma móvel: posição (x) para onde ela deve ir agora
function isExtended(m) { return m.inv ? !gOn[m.g] : !!gOn[m.g]; }
function moverTarget(m) { return isExtended(m) ? m.y1 : m.y0; }
 
// tempo de vida da ponte: proporcional à distância até o fim do buraco
function roundSecs() {
  const h = lvl.holes[Math.min(Math.max(rodada, 0), lvl.holes.length - 1)];
  const falta = Math.max(0, h[1] - ch.x);
  return Math.max(1.4, falta / (SPEED * 60) * lvl.slack);
}
 
function beginDraw(ink) {
  state = 'draw';
  drawEnd = millis() + DRAW_TIME * 1000;
  inkLeft = ink; inkMax = ink;
  pending = []; cur = null;
  ch.vx = 0;
}
 
function endDraw() {
  cur = null;
  const secs = roundSecs();
  const first = bodies.length;
  for (const pts of pending) if (pts.length >= 2) makeBody(pts);
  for (let i = first; i < bodies.length; i++) { bodies[i].age = 0; bodies[i].life = Math.round(secs * 60); }
  pending = [];
  state = 'play';
}
 
// ------------------------------------------------- corpos rígidos (traços)
function makeBody(pts) {
  const n = pts.length;
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p.x; cy += p.y; }
  cx /= n; cy /= n;
  const local = pts.map(p => ({ x: p.x - cx, y: p.y - cy }));
  const len = strokeLen(pts);
  const m = Math.max(2, len * 0.06);
  let I = 0;
  for (const l of local) I += (m / n) * (l.x * l.x + l.y * l.y);
  I = Math.max(I, m * 30);
  const b = { x: cx, y: cy, a: 0, vx: 0, vy: 0, w: 0,
              m, im: 1 / m, I, iI: 1 / I, local,
              wx: new Array(n), wy: new Array(n), bb: null,
              still: 0, asleep: false, geom: null };
  try {
    b.geom = buildGeometry(() => {
      noStroke();
      for (let i = 0; i < n - 1; i++) {
        const a = local[i], c = local[i + 1];
        const dx = c.x - a.x, dy = c.y - a.y;
        push();
        translate((a.x + c.x) / 2, (a.y + c.y) / 2, 0);
        rotateZ(Math.atan2(dy, dx));
        box(Math.hypot(dx, dy) + THICK * 0.6, THICK, 14);
        pop();
      }
    });
  } catch (e) { b.geom = null; }
  updateWorld(b);
  bodies.push(b);
}
 
function strokeLen(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
  return l;
}
 
function updateWorld(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < b.local.length; i++) {
    const l = b.local[i];
    const x = b.x + c * l.x - s * l.y, y = b.y + s * l.x + c * l.y;
    b.wx[i] = x; b.wy[i] = y;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  b.bb = { x0: x0 - HT, y0: y0 - HT, x1: x1 + HT, y1: y1 + HT };
}
 
function wake(b) { b.asleep = false; b.still = 0; }
 
// ------------------------------------------------------------ colisões
// círculo (cx,cy,R) contra retângulo: devolve normal (do retângulo p/ círculo) e penetração
function circBox(cx, cy, R, b) {
  const qx = constrain(cx, b.x, b.x + b.w);
  const qy = constrain(cy, b.y, b.y + b.h);
  const dx = cx - qx, dy = cy - qy, d2 = dx * dx + dy * dy;
  if (d2 > 0) {
    if (d2 >= R * R) return null;
    const d = Math.sqrt(d2);
    return { nx: dx / d, ny: dy / d, pen: R - d };
  }
  const l = cx - b.x, r = b.x + b.w - cx, t = cy - b.y, bt = b.y + b.h - cy;
  const m = Math.min(l, r, t, bt);
  if (m === t) return { nx: 0, ny: -1, pen: t + R };
  if (m === l) return { nx: -1, ny: 0, pen: l + R };
  if (m === r) return { nx: 1, ny: 0, pen: r + R };
  return { nx: 0, ny: 1, pen: bt + R };
}
 
// vértice de um traço contra uma plataforma estática
function vertexVsBox(b, i, p) {
  const px = b.wx[i], py = b.wy[i];
  const hit = circBox(px, py, HT, p);
  if (!hit) return;
  const rx = px - b.x, ry = py - b.y;
  let vcx = b.vx - b.w * ry, vcy = b.vy + b.w * rx;
  const vn = vcx * hit.nx + vcy * hit.ny;
  if (vn < 0) {
    const rn = rx * hit.ny - ry * hit.nx;
    const e = vn < -2 ? 0.15 : 0;
    const j = -(1 + e) * vn / (b.im + rn * rn * b.iI);
    b.vx += j * hit.nx * b.im; b.vy += j * hit.ny * b.im; b.w += rn * j * b.iI;
    // atrito
    vcx = b.vx - b.w * ry; vcy = b.vy + b.w * rx;
    const tx = -hit.ny, ty = hit.nx;
    const vt = vcx * tx + vcy * ty;
    const rt = rx * ty - ry * tx;
    let jt = -vt / (b.im + rt * rt * b.iI);
    jt = constrain(jt, -MU * j, MU * j);
    b.vx += jt * tx * b.im; b.vy += jt * ty * b.im; b.w += rt * jt * b.iI;
  }
  b.x += hit.nx * hit.pen * 0.8;
  b.y += hit.ny * hit.pen * 0.8;
  updateWorld(b);
}
 
// personagem (3 círculos) contra as plataformas
function charVsPlats() {
  for (const off of CIRC) {
    for (const p of plats) {
      const hit = circBox(ch.x, ch.y - off, CR, p);
      if (!hit) continue;
      ch.x += hit.nx * hit.pen; ch.y += hit.ny * hit.pen;
      const vn = ch.vx * hit.nx + ch.vy * hit.ny;
      if (vn < 0) { ch.vx -= vn * hit.nx; ch.vy -= vn * hit.ny; }
      if (hit.ny < -0.5) ch.grounded = true;
    }
  }
}
 
// animação de fundo do menu (roteirizada, não usa a física)
function demoStep() {
  const t = anim % 480;
  const br = [[250, 430], [530, 710]], BY = 445.5;
  demo.strokes = []; demo.pen = null;
  br.forEach((b, i) => {
    const t0 = 30 + i * 60;
    const p = constrain((t - t0) / 55, 0, 1);
    const a = t < 340 ? 0 : constrain((t - 340) / 60, 0, 1);
    if (p > 0 && a < 1) demo.strokes.push({ x0: b[0], x1: b[1], y: BY, a, b: p });
    if (t >= t0 && t < t0 + 55) demo.pen = { x: b[0] + (b[1] - b[0]) * p, y: BY };
  });
  // boneco: parado, corre atravessando as pontes e comemora na bandeira
  const run = t >= 150 && t < 335;
  const x = t < 150 ? 40 : Math.min(905, 40 + (t - 150) * 4.8);
  const bump = (x0, x1) => constrain((x - x0) / 20, 0, 1) * constrain((x1 - x) / 20, 0, 1);
  const onBridge = bump(250, 430) + bump(530, 710);
  const hop = x > 300 && x < 380 ? 22 * Math.sin(Math.PI * (x - 300) / 80) : 0;
  ch.x = t >= 440 ? -100 : x;
  ch.y = 450 - 9 * onBridge - hop - (t >= 335 && t < 440 ? Math.abs(Math.sin(t * 0.18)) * 14 : 0);
  ch.vx = run ? 4.8 : 0;
  ch.grounded = hop === 0 && !(t >= 335 && t < 440);
  ch.face = 1;
  if (run) ch.ph += 0.25;
}
 
// plataformas verticais. Rodam sempre (inclusive enquanto o jogador desenha) e levam o boneco junto.
function updateMovers() {
  for (const m of movers) {
    let ny = m.y;
    if (m.lift) {
      if (gOn[m.g]) continue;                      // congelada pelo botão (a direção fica guardada em m.dir)
      if (m.wait > 0) { m.wait--; continue; }
      ny = m.y + m.dir * m.spd;
      if (ny <= m.y1) { ny = m.y1; m.dir = 1; m.wait = m.dwell; }
      else if (ny >= m.y0) { ny = m.y0; m.dir = -1; m.wait = m.dwell; }
    } else {
      ny = m.y + constrain(moverTarget(m) - m.y, -MOVE_SPD, MOVE_SPD);
    }
    const stand = ch.grounded && ch.x > m.x && ch.x < m.x + m.w && Math.abs(ch.y - m.y) < 4;
    if (stand) ch.y += ny - m.y;
    m.y = ny;
  }
}
 
// teste sem resolver: o boneco, nessa posição, estaria enterrado em algo?
function hitsAny(x, y) {
  for (const off of CIRC) {
    const cy = y - off;
    for (const p of plats) if (circBox(x, cy, CR - 0.8, p)) return true;
    for (const b of bodies) {
      const bb = b.bb;
      if (x + CR + HT < bb.x0 || x - CR - HT > bb.x1 || cy + CR < bb.y0 || cy - CR > bb.y1) continue;
      for (let i = 0; i < b.local.length - 1; i++) {
        const ax = b.wx[i], ay = b.wy[i];
        const dx = b.wx[i + 1] - ax, dy = b.wy[i + 1] - ay;
        const l2 = dx * dx + dy * dy || 1e-6;
        const t = constrain(((x - ax) * dx + (cy - ay) * dy) / l2, 0, 1);
        const ex = x - (ax + t * dx), ey = cy - (ay + t * dy);
        const R = CR + HT - 0.8;
        if (ex * ex + ey * ey < R * R) return true;
      }
    }
  }
  return false;
}
 
// perigos: serras pendulares e bolas de fogo (posição depende só de `anim`)
function sawPos(sw) {
  const th = sw.amp * Math.sin(TAU * (anim / 60) / sw.per + sw.phase);
  return { th, x: sw.px + sw.len * Math.sin(th), y: sw.py + sw.len * Math.cos(th) };
}
function fireInfo(f) {
  const v = Math.sqrt(2 * FG * (FBASE - f.top));
  const flight = 2 * v / FG;
  const t = (anim + f.phase) % (flight + f.wait);
  if (t >= flight) return null;
  return { x: f.x, y: FBASE - v * t + 0.5 * FG * t * t };
}
function hazardHit() {
  for (const sw of (lvl.saws || [])) {
    const p = sawPos(sw);
    for (const off of CIRC) if (Math.hypot(ch.x - p.x, ch.y - off - p.y) < sw.r + 3 + HZR) return 'Serra!';   // 3 = dentes além do disco
  }
  for (const f of (lvl.fire || [])) {
    const p = fireInfo(f);
    if (!p || p.y > H - 8) continue;
    for (const off of CIRC) if (Math.hypot(ch.x - p.x, ch.y - off - p.y) < FR + HZR) return 'Queimou!';
  }
  return null;
}
 
// personagem contra cada SEGMENTO de cada traço (qualquer direção)
function charVsBodies() {
  for (const b of bodies) {
    const bb = b.bb;
    if (ch.x + CR + HT < bb.x0 || ch.x - CR - HT > bb.x1 ||
        ch.y + 2 < bb.y0 || ch.y - 60 > bb.y1) continue;
    for (let i = 0; i < b.local.length - 1; i++) {
      for (const off of CIRC) {
        const cx = ch.x, cy = ch.y - off;
        const ax = b.wx[i], ay = b.wy[i];
        const dx = b.wx[i + 1] - ax, dy = b.wy[i + 1] - ay;
        const l2 = dx * dx + dy * dy || 1e-6;
        const t = constrain(((cx - ax) * dx + (cy - ay) * dy) / l2, 0, 1);
        const qx = ax + t * dx, qy = ay + t * dy;
        const ex = cx - qx, ey = cy - qy, d2 = ex * ex + ey * ey;
        const R = CR + HT;
        if (d2 >= R * R) continue;
        const d = Math.sqrt(d2);
        const nx = d > 1e-6 ? ex / d : 0, ny = d > 1e-6 ? ey / d : -1;
        const pen = R - d;
        resolveCharBody(b, qx, qy, nx, ny, pen);
      }
    }
  }
}
 
function resolveCharBody(b, qx, qy, nx, ny, pen) {
  const rx = qx - b.x, ry = qy - b.y;
  const ib = b.asleep ? 0 : b.im, iI = b.asleep ? 0 : b.iI;
  let vbx = b.asleep ? 0 : b.vx - b.w * ry;
  let vby = b.asleep ? 0 : b.vy + b.w * rx;
  const vn = (ch.vx - vbx) * nx + (ch.vy - vby) * ny;
  if (vn < 0) {
    const rn = rx * ny - ry * nx;
    const j = -vn / (1 / MC + ib + rn * rn * iI);
    ch.vx += j * nx / MC; ch.vy += j * ny / MC;
    if (b.asleep) {
      if (Math.abs(nx) > 0.5 || vn < -2.5) wake(b);   // empurrão lateral ou pancada acorda
    }
    if (!b.asleep) {
      b.vx -= j * nx * b.im; b.vy -= j * ny * b.im; b.w -= rn * j * b.iI;
    }
    // atrito só quando o jogador está parado (senão ele "não anda")
    if (!ch.input) {
      const ib2 = b.asleep ? 0 : b.im, iI2 = b.asleep ? 0 : b.iI;
      vbx = b.asleep ? 0 : b.vx - b.w * ry; vby = b.asleep ? 0 : b.vy + b.w * rx;
      const tx = -ny, ty = nx;
      const vt = (ch.vx - vbx) * tx + (ch.vy - vby) * ty;
      const rt = rx * ty - ry * tx;
      let jt = -vt / (1 / MC + ib2 + rt * rt * iI2);
      jt = constrain(jt, -MU * j, MU * j);
      ch.vx += jt * tx / MC; ch.vy += jt * ty / MC;
      if (!b.asleep) { b.vx -= jt * tx * b.im; b.vy -= jt * ty * b.im; b.w -= rt * jt * b.iI; }
    }
  }
  // correção de posição dividida pelas massas inversas
  const tot = 1 / MC + ib;
  const shareC = (1 / MC) / tot, shareB = ib / tot;
  ch.x += nx * pen * shareC; ch.y += ny * pen * shareC;
  if (!b.asleep) { b.x -= nx * pen * shareB; b.y -= ny * pen * shareB; updateWorld(b); }
  if (ny < -0.5) ch.grounded = true;
}
 
// ------------------------------------------------------------- física
function stepPhysics() {
  // controle
  const wasG = ch.grounded;
  ch.grounded = false;
  const L = keys['KeyA'] || keys['ArrowLeft'], R = keys['KeyD'] || keys['ArrowRight'];
  const dir = (R ? 1 : 0) - (L ? 1 : 0);
  ch.input = dir !== 0;
  if (dir) ch.face = dir;
  ch.vx += (dir * SPEED - ch.vx) * (wasG ? 0.35 : 0.12);
  ch.coyote = wasG ? 6 : ch.coyote - 1;
  ch.jumpBuf = Math.max(0, ch.jumpBuf - 1);
  if (ch.jumpBuf > 0 && ch.coyote > 0) { ch.vy = -JUMP; ch.coyote = 0; ch.jumpBuf = 0; }
 
  // degrau pequeno (até 11 px, ex.: a espessura do traço): o boneco sobe sozinho
  if (dir && wasG) {
    const nx = ch.x + dir * 4;
    if (hitsAny(nx, ch.y)) {
      for (let h = 2; h <= 11; h++) if (!hitsAny(nx, ch.y - h)) { ch.y -= h; break; }
    }
  }
  for (let s = 0; s < SUB; s++) {
    ch.vy += GRAV * DT; ch.x += ch.vx * DT; ch.y += ch.vy * DT;
    for (const b of bodies) {
      if (!b.asleep) {
        b.vy += GRAV * DT;
        b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.w * DT;
        b.w *= 0.998;
      }
      updateWorld(b);
    }
    for (let it = 0; it < 6; it++) {   // várias iterações: o traço fica apoiado nas duas pontas ao mesmo tempo
      for (const b of bodies) {
        if (b.asleep) continue;
        for (const p of plats) {
          const bb = b.bb;
          if (bb.x1 < p.x || bb.x0 > p.x + p.w || bb.y1 < p.y || bb.y0 > p.y + p.h) continue;
          for (let i = 0; i < b.local.length; i++) vertexVsBox(b, i, p);
        }
      }
      charVsPlats();
      charVsBodies();
    }
  }
  // dormir traços que pararam
  for (const b of bodies) {
    if (b.asleep) continue;
    const sp = b.vx * b.vx + b.vy * b.vy;
    if (sp < 0.0009 && Math.abs(b.w) < 0.004) b.still++; else b.still = 0;
    if (b.still > 45) { b.asleep = true; b.vx = b.vy = b.w = 0; }
  }
  bodies = bodies.filter(b => b.y < H + 400);
  // botões no chão: cada vez que o boneco pisa, o grupo alterna (plataformas azuis abrem, roxas fecham)
  for (const p of plates) {
    const on = ch.grounded && ch.x > p.x && ch.x < p.x + p.w && Math.abs(ch.y - p.y) < 4;
    if (on && !p.down) {
      gOn[p.g] = !gOn[p.g];
      flash((gOn[p.g] ? p.msgOn : p.msgOff) || 'Clique!', 1500);
    }
    p.down = on;
  }
  if (ch.grounded && Math.abs(ch.vx) > 0.3) ch.ph += Math.abs(ch.vx) * 0.08;
  else if (!ch.grounded) ch.ph += 0.05;
}
 
// ------------------------------------------------------------- lógica
function update() {
  anim++;
  if (state === 'menu' || state === 'intro' || state === 'end') { demoStep(); return; }
  updateMovers();
  if (state === 'draw') {
    if (millis() >= drawEnd) { endDraw(); return; }
    if (cur && mouseIsPressed) addPoint(constrain(mouseX, 0, W), constrain(mouseY, 0, H));
  } else if (state === 'play') {
    // o tempo das pontes só corre enquanto se joga (pausa durante o desenho)
    for (const b of bodies) b.age++;
    bodies = bodies.filter(b => b.age < b.life);
    stepPhysics();
    for (const t of triggers) {
      if (!t.done && ch.x >= t.x && ch.grounded && (t.maxY === undefined || ch.y < t.maxY) &&
          (t.needOn === undefined || gOn[t.needOn])) {
        t.done = true;
        flash('Nova chance de desenhar!', 1500);
        rodada++;
        beginDraw(lvl.ink[Math.min(rodada, lvl.ink.length - 1)]);
        return;
      }
    }
    for (const t of triggers) {         // dica: elevador congelado baixo demais para a tinta
      if (!t.done && t.maxY !== undefined && gOn[t.needOn] && ch.x >= t.x && ch.grounded && ch.y >= t.maxY)
        flash('Elevador baixo demais para a tinta! Volte ao botão, libere-o e congele mais alto.', 400);
    }
    const hz = HAZ && hazardHit();
    if (hz) { flash(hz + ' Recomeçando a fase…', 1500); startLevel(levelIdx); return; }
    if (ch.y > H + 80) { flash('Caiu! Recomeçando a fase…', 1500); startLevel(levelIdx); return; }
    const g = lvl.goal;
    if (Math.abs(ch.x - g[0]) < 26 && ch.y > g[1] - 70 && ch.y < g[1] + 20) {
      state = 'win'; winAt = millis();
    }
  } else if (state === 'win') {
    if (millis() - winAt > 1600) {
      if (levelIdx + 1 < LEVELS.length) {
        startLevel(levelIdx + 1);
        if (levelIdx === TUT) flash('Tutorial concluído! Começa o jogo.', 2500);
      } else { level_setup(0, MENU_SCENE); state = 'end'; showOverlay('end'); }
    }
  }
}
 
function addPoint(x, y) {
  const last = cur[cur.length - 1];
  const lx = last.x, ly = last.y;
  let d = dist(lx, ly, x, y);
  if (d < 3) return;
  if (d > inkLeft) {
    const t = inkLeft / d;
    x = lx + (x - lx) * t; y = ly + (y - ly) * t; d = inkLeft;
    if (d < 1) return;
  }
  const steps = Math.ceil(d / SEG);
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    cur.push({ x: lerp(lx, x, t), y: lerp(ly, y, t) });
  }
  inkLeft -= d;
}
 
function flash(t, ms) { msg = t; msgUntil = millis() + ms; }
 
// -------------------------------------------------------------- entrada
function inCanvas() { return mouseX >= 0 && mouseX <= W && mouseY >= 0 && mouseY <= H; }
 
function mousePressed() {
  if (state === 'menu' || state === 'end' || state === 'intro') return;   // menu usa botões HTML
  if (state === 'draw' && inCanvas() && inkLeft > 1) {
    cur = [{ x: mouseX, y: mouseY }];
    pending.push(cur);
  }
}
 
function mouseReleased() {
  if (cur && cur.length < 2) pending = pending.filter(p => p !== cur);
  cur = null;
}
 
function keyPressed() {
  const k = (key || '').toLowerCase();
  if (k === 'n') { musicToggle(); return false; }
  if (state === 'menu') { if (key === 'Enter') uiAct('play'); return; }
  if (state === 'intro') { if (key === 'Enter' || k === ' ') { startLevel(0); return false; } return; }
  if (state === 'end') { if (key === 'Enter') goMenu(); return; }
  if (k === 'm') { goMenu(); return false; }
  if (k === 'r') { startLevel(levelIdx); return false; }
  if (state === 'draw') {
    if (key === 'Enter') endDraw();
    if (k === 'z' && pending.length) { inkLeft += strokeLen(pending.pop()); cur = null; }
    if (k === 'c') { for (const p of pending) inkLeft += strokeLen(p); pending = []; cur = null; }
  }
  if (state === 'play' && (k === ' ' || k === 'arrowup' || k === 'w')) ch.jumpBuf = 6;
  if (k === ' ' || k.startsWith('arrow')) return false;
}
 
// teclas lidas direto do navegador (event.code) e zeradas ao perder o foco,
// para uma tecla nunca ficar "presa" e o boneco andar sozinho
window.addEventListener('keydown', e => { keys[e.code] = true; });
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
 
// ------------------------------------------------------------- desenho
function draw() {
  musicTick();
  update();
  render();
  updateHud();
}
 
function render() {
  background(13, 2, 33);
  drawVapor();                       // fundo sem luz (flat), desenhado antes das luzes
  ambientLight(125);
  directionalLight(255, 225, 240, 0.4, 0.7, -1);
  push();
  translate(-W / 2, -H / 2, 0);   // a partir daqui: coordenadas em pixels, origem no canto
  drawBackWall();
  drawPlats();
  drawMovers();
  drawGoal();
  noStroke();
  for (const b of bodies) {
    push();
    translate(b.x, b.y, 0);
    rotateZ(b.a);
    const f = 1 - b.age / b.life;                     // fração de vida restante
    if (f < 0.3 && Math.floor(b.age / 6) % 2 === 0) fill(255, 235, 200);   // pisca no fim
    else fill(lerp(240, 255, f), lerp(40, 165, f), lerp(60, 30, f));        // âmbar neon -> vermelho
    if (b.geom) model(b.geom); else strokeBoxes(b.local);
    pop();
    // barrinha de tempo flutuando acima da ponte
    push();
    translate(b.bb.x0 / 2 + b.bb.x1 / 2, b.bb.y0 - 14, 60);
    fill(60); box(44, 6, 2);
    translate(-22 * (1 - f), 0, 2);
    fill(f < 0.3 ? color(240, 70, 60) : color(250, 210, 80)); box(44 * f, 4, 2);
    pop();
  }
  fill(255, 200, 90);
  for (const pts of pending) strokeBoxes(pts);
  if (demo.strokes.length) {
    fill(255, 165, 30);
    for (const d of demo.strokes) {
      const pts = [];
      for (let x = d.x0 + (d.x1 - d.x0) * d.a; x < d.x0 + (d.x1 - d.x0) * d.b; x += SEG) pts.push({ x, y: d.y });
      pts.push({ x: d.x0 + (d.x1 - d.x0) * d.b, y: d.y });
      if (pts.length >= 2) strokeBoxes(pts);
    }
  }
  if (demo.pen) {
    const gl0 = drawingContext;
    gl0.disable(gl0.DEPTH_TEST);
    push(); translate(demo.pen.x, demo.pen.y, 0); noFill(); stroke(255); strokeWeight(2); circle(0, 0, 16); pop();
    gl0.enable(gl0.DEPTH_TEST);
  }
  if (state === 'menu' || state === 'intro' || state === 'end') drawSparks();
  drawCharacter();
  drawHazards();
  drawBars();
  if (state === 'draw') {
    // no plano z = 0 a câmera padrão mapeia 1 unidade = 1 pixel, então o círculo
    // fica exatamente na ponta do mouse (com z > 0 a perspectiva o desloca).
    // O teste de profundidade é desligado para ele não sumir atrás das plataformas.
    const gl = drawingContext;
    gl.disable(gl.DEPTH_TEST);
    push();
    translate(mouseX, mouseY, 0);
    noFill(); stroke(255); strokeWeight(2);
    circle(0, 0, 16);
    pop();
    gl.enable(gl.DEPTH_TEST);
  }
  pop();
}
 
function strokeBoxes(pts) {
  if (pts.length === 1) { push(); translate(pts[0].x, pts[0].y, 0); sphere(HT); pop(); return; }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1];
    const dx = c.x - a.x, dy = c.y - a.y;
    push();
    translate((a.x + c.x) / 2, (a.y + c.y) / 2, 0);
    rotateZ(Math.atan2(dy, dx));
    box(Math.hypot(dx, dy) + THICK * 0.6, THICK, 14);
    pop();
  }
}
 
// plataformas móveis (azul = abre ao pisar no botão, roxa = fecha) e botões
function drawMovers() {
  noStroke();
  for (const m of movers) {
    const c = m.lift ? (gOn[m.g] ? [110, 180, 235] : [235, 150, 50]) : (m.inv ? [150, 80, 200] : [50, 150, 210]);
    push();
    translate(m.x + m.w / 2, m.y + m.h / 2, 0);
    fill(c[0], c[1], c[2]); box(m.w, m.h, 44);
    translate(0, -m.h / 2 + 3, 0);
    fill(c[0] + 60, c[1] + 60, c[2] + 40); box(m.w, 6, 46);
    pop();
  }
  for (const p of plates) {
    push();
    translate(p.x + p.w / 2, p.y - (p.down ? 1 : 3), 0);
    fill(235, 190, 60); box(p.w, p.down ? 2 : 6, 36);
    translate(0, -10, 0);
    const on = !!gOn[p.g];
    fill(on ? color(90, 220, 140) : color(150, 60, 60)); sphere(4);
    pop();
  }
}
 
// serras pendulares e bolas de fogo
function drawHazards() {
  noStroke();
  for (const sw of (lvl.saws || [])) {
    const p = sawPos(sw);
    push();
    translate(sw.px, sw.py, 0);
    fill(90, 96, 110); sphere(6);
    push(); translate(0, -sw.py / 2, 0); fill(60, 64, 76); box(6, sw.py, 6); pop();
    rotateZ(-p.th);
    translate(0, sw.len / 2, 0);
    fill(130, 136, 150); box(4, sw.len, 4);
    translate(0, sw.len / 2, 0);
    rotateZ(anim * 0.3);
    fill(200, 205, 215);
    push(); rotateX(HALF_PI); cylinder(sw.r - 4, 8); pop();
    for (let i = 0; i < 10; i++) {
      push();
      rotateZ(i * TAU / 10);
      translate(0, sw.r - 3, 0);
      rotateZ(QUARTER_PI);
      fill(225, 70, 60); box(8, 8, 8);
      pop();
    }
    pop();
  }
  for (const f of (lvl.fire || [])) {
    const p = fireInfo(f);
    if (!p) continue;
    push();
    translate(p.x, p.y, 0);
    emissiveMaterial(255, 120, 20);
    fill(255, 130, 30); sphere(FR, 14, 10);
    translate(0, 8, 0);
    emissiveMaterial(255, 220, 90);
    fill(255, 220, 90); sphere(FR * 0.55, 10, 8);
    pop();
  }
}
 
// faíscas laranja subindo no fundo do menu
function drawSparks() {
  noStroke();
  for (let i = 0; i < 26; i++) {
    if (i % 2) fill(255, 113, 206); else fill(5, 255, 220);
    const x = (i * 97 + 30 * Math.sin(anim * 0.012 + i)) % W;
    const y = H - ((anim * (0.5 + (i % 4) * 0.2) + i * 53) % (H + 40));
    push(); translate(x, y, -40 + (i % 3) * 20); rotateZ(anim * 0.03 + i); box(3 + (i % 3), 3 + (i % 3), 3); pop();
  }
}
 
// ------------------------------------------------------------------ fundo vaporwave
const HOR = 372;                                   // linha do horizonte (px)
const EYE_Z = (H / 2) / Math.tan(Math.PI / 6);     // distância da câmera padrão do p5
 
// desenha em coordenadas de TELA (px) mas num plano afastado z (a câmera encolhe, então compensamos)
function deep(z, fn) {
  push();
  translate(0, 0, z);
  const sc = EYE_Z / (EYE_Z - z);
  scale(1 / sc);
  translate(-W / 2, -H / 2, 0);
  fn();
  pop();
}
 
function drawVapor() {
  noStroke();
  // céu em degradê: índigo -> roxo -> rosa -> pêssego no horizonte
  deep(-420, () => {
    const stops = [[0, 16, 3, 60], [0.45, 92, 22, 140], [0.8, 255, 72, 168], [1, 255, 160, 120]];
    const N = 28, h = HOR / N;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N;
      let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
      const a = stops[k], b = stops[k + 1], u = constrain((t - a[0]) / (b[0] - a[0]), 0, 1);
      fill(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u));
      rect(-40, i * h - 1, W + 80, h + 2);
    }
  });
  deep(-410, () => {
    // estrelas piscando (camada própria para não brigar com o céu)
    for (let i = 0; i < 46; i++) {
      const tw = 0.5 + 0.5 * Math.sin(anim * 0.05 + i * 1.7);
      fill(255, 255, 255, 80 + 175 * tw);
      const sz = 1.5 + (i % 3) * 0.8;
      rect((i * 137.5) % W, (i * 53.3) % (HOR * 0.62), sz, sz);
    }
  });
  // sol retrô listrado
  deep(-380, () => {
    const cx = W / 2, cy = 286, r = 136, top = cy - r;
    for (let y = top; y < cy + r; y += 5) {
      const dy = y + 2.5 - cy, w = 2 * Math.sqrt(Math.max(0, r * r - dy * dy));
      const t = (y - top) / (2 * r);
      if (t > 0.42) { const gap = (t - 0.42) * 40; if ((y - top) % 24 < gap) continue; }   // listras cada vez mais grossas
      fill(255, lerp(230, 40, t), lerp(90, 150, t));
      rect(cx - w / 2, y, w, 5.5);
    }
  });
  // chão com grade neon que corre em direção ao jogador
  deep(-330, () => {
    const N = 10, h = (H - HOR) / N;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      fill(lerp(44, 14, t), lerp(10, 2, t), lerp(88, 40, t));
      rect(-40, HOR + i * h, W + 80, h + 1);
    }
  });
  deep(-322, () => {
    fill(120, 255, 240); rect(-40, HOR - 1.5, W + 80, 3);          // brilho no horizonte
    stroke(255, 70, 190); strokeWeight(1.6); noFill();
    for (let k = -18; k <= 18; k++) line(W / 2 + k * 14, HOR, W / 2 + k * 120, H);
    stroke(5, 255, 220);
    const off = (anim * 0.012) % 1;
    for (let j = 0; j < 12; j++) {
      const t = (j + off) / 12, y = HOR + (H - HOR) * t * t;
      line(0, y, W, y);
    }
    noStroke();
  });
  // palmeiras em silhueta
  deep(-300, () => {
    for (const [x, lean, sgn] of [[70, 0.1, 1], [890, -0.12, -1]]) {
      fill(30, 6, 64);
      push(); translate(x, HOR + 4); rotateZ(lean); rect(-3, -170, 6, 175); pop();
      push(); translate(x + lean * -170, HOR - 168);
      for (const an of [-0.2, -0.85, -1.5, -2.2, -2.9, 0.4]) {
        push(); rotateZ(an * sgn + (sgn < 0 ? Math.PI : 0)); ellipse(34, 4, 70, 12); pop();
      }
      pop();
    }
  });
  // formas wireframe girando
  deep(-150, () => {
    noFill(); strokeWeight(1.6);
    push(); translate(140, 120); rotateX(anim * 0.011); rotateY(anim * 0.014); stroke(5, 255, 161); torus(30, 8, 14, 8); pop();
    push(); translate(820, 135); rotateY(anim * 0.016); rotateZ(0.25); stroke(255, 113, 206); cone(32, 56, 4, 1); pop();
    push(); translate(690, 60); rotateX(anim * 0.012); rotateY(anim * 0.009); stroke(1, 205, 254); box(34); pop();
    push(); translate(310, 70); rotateX(anim * 0.01); rotateZ(anim * 0.013); stroke(255, 230, 120); torus(20, 5, 12, 6); pop();
    noStroke();
  });
}
 
function drawBackWall() {
  // lava no fundo dos abismos
  push();
  translate(W / 2, H - 6, 10);
  noStroke(); fill(255, 45, 150);
  box(W, 12, 40);
  pop();
}
 
function drawPlats() {
  noStroke();
  for (const p of visPlats) {
    push();
    translate(p.x + p.w / 2, p.y + p.h / 2, 0);
    fill(58, 30, 112);
    box(p.w, p.h, 70);
    pop();
    push();                                   // faixa de neon no topo
    translate(p.x + p.w / 2, p.y + 3, 0);
    fill(5, 255, 220);
    box(p.w, 6, 72);
    pop();
    push();                                   // linha rosa logo abaixo
    translate(p.x + p.w / 2, p.y + 12, 0);
    fill(255, 80, 190);
    box(p.w, 2, 72);
    pop();
  }
}
 
function drawGoal() {
  const g = lvl.goal;
  const wave = Math.sin(millis() * 0.004) * 0.25;
  noStroke();
  push();
  translate(g[0], g[1] - 30, 0);
  fill(235); cylinder(2, 60);
  pop();
  push();
  translate(g[0] + 13, g[1] - 52, 0);
  rotateY(wave);
  fill(60, 190, 130); box(26, 16, 2);
  pop();
}
 
function drawCharacter() {
  const moving = ch.grounded ? Math.abs(ch.vx) > 0.3 : true;
  const sw = moving ? Math.sin(ch.ph * 3) * 0.7 : 0;
  noStroke();
  push();
  translate(ch.x, ch.y, 0);
  rotateY(ch.face * 0.55);
  fill(40, 50, 80);
  for (const s of [-1, 1]) {
    push(); translate(s * 5, -18, 0); rotateX(s * sw); translate(0, 9, 0); box(7, 18, 8); pop();
  }
  fill(43, 95, 217);
  push(); translate(0, -32, 0); box(20, 26, 12); pop();
  fill(240, 225, 200);
  for (const s of [-1, 1]) {
    push(); translate(s * 13, -40, 0); rotateX(-s * sw); translate(0, 8, 0); box(5, 18, 5); pop();
  }
  push();
  translate(0, -54, 0);
  fill(245, 225, 195); sphere(10);
  fill(30); translate(-3.5, -1, 8.5); sphere(1.6); translate(7, 0, 0); sphere(1.6);
  pop();
  pop();
}
 
// a ponte que vai sumir primeiro
function soonest() {
  let best = bodies[0];
  for (const b of bodies) if (b.life - b.age < best.life - best.age) best = b;
  return best;
}
 
// barras de tempo e tinta dentro do canvas
function drawBars() {
  if (state === 'play' && bodies.length) {
    const b = soonest(), f = 1 - b.age / b.life;
    noStroke();
    push(); translate(W / 2, 14, 60); fill(60); box(404, 10, 2); pop();
    push(); translate(W / 2 - 200 * (1 - f), 14, 62);
    fill(f < 0.3 ? color(240, 70, 60) : color(250, 210, 80)); box(400 * f, 6, 2); pop();
    return;
  }
  if (state !== 'draw') return;
  const left = Math.max(0, (drawEnd - millis()) / (DRAW_TIME * 1000));
  noStroke();
  push(); translate(W / 2, 14, 60); fill(60); box(404, 10, 2); pop();
  push(); translate(W / 2 - 200 * (1 - left), 14, 62);
  fill(left < 0.3 ? color(240, 70, 60) : color(250, 210, 80));
  box(400 * left, 6, 2); pop();
  const ink = inkLeft / inkMax;
  push(); translate(W / 2, 30, 60); fill(60); box(404, 10, 2); pop();
  push(); translate(W / 2 - 200 * (1 - ink), 30, 62); fill(43, 95, 217); box(400 * ink, 6, 2); pop();
}
 
// ------------------------------------------------------------------ HUD
function updateHud() {
  let s = '';
  if (millis() < msgUntil) s += `<b style="color:#ffb060">${msg}</b><br>`;
  const name = lvl.tut ? `Tutorial ${levelIdx + 1}/${TUT} · ${lvl.name}`
                       : `Fase ${levelIdx - TUT + 1}/${LEVELS.length - TUT} · ${lvl.name}`;
  if (state === 'menu' || state === 'intro' || state === 'end') {
    s = '';
  } else if (state === 'win') {
    s += `<b style="color:#6ce0a8">${lvl.tut ? 'Etapa' : 'Fase'} completa!</b>`;
  } else if (state === 'draw') {
    const secs = Math.ceil(Math.max(0, (drawEnd - millis()) / 1000));
    s += `<b>${name}</b>${lvl.hint ? ' — ' + lvl.hint : ''}<br>` +
         `✏️ <b>DESENHE!</b> ⏱ ${secs}s · tinta ${Math.round(inkLeft / inkMax * 100)}% · ` +
         `Enter: terminar · Z: desfazer · C: limpar · M: menu`;
  } else {
    s += `<b>${name}</b>${lvl.hint ? ' — ' + lvl.hint : ''}<br>A/D ou ←/→: andar · W/Espaço/↑: pular · R: reiniciar · M: menu · N: música`;
    if (bodies.length) {
      const b = soonest(), t = (b.life - b.age) / 60;
      s += `<br>⏳ <b style="color:${t < 2 ? '#ff6050' : '#ffd250'}">A ponte some em ${t.toFixed(1)} s — corra!</b>`;
    }
  }
  if (s !== lastHud) { hud.html(s); lastHud = s; }
}
 