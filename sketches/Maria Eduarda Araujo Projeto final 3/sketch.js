/**
 * PROJETO FINAL - ENTREGA FINAL (PARTE 3): O Livro Monstruoso e o Retrato Vivo
 * Curta-metragem de animação em p5.js com trilha e efeitos sonoros sintetizados (Web Audio API).
 *
 * Controles:
 * - 1º clique na tela (ou qualquer tecla): ativa o som.
 * - Clique na tela (com som já ativo) ou tecla '1': reinicia do começo (0s).
 * - Tecla 'M': mutar / ativar o som a qualquer momento.
 * - Tecla '2': abertura do livro estilo Disney (24.5s).
 * - Tecla '3': zoom da foto, entrada e abraço (31.2s).
 * - Tecla '4': Hermione dando tchau, andando até a borda, chamando e saída do Trio (41.0s).
 * - Tecla '5': zoom out, fechamento das 10 páginas e fechamento da capa (55.8s).
 * - Tecla '6': olhos pegando no sono, fivelas trancando e retorno à visão lateral (66.8s).
 */

// =========================================================================
// PALCO VIRTUAL RESPONSIVO E PAINEL DE AJUSTES RÁPIDOS
// =========================================================================
const VIRTUAL_W = 960;
const VIRTUAL_H = 640;

const VEL_TREMIDA = 48.0;
const FORCA_TREMIDA_X = 4.8;
const FORCA_TREMIDA_Y = 3.6;

const COMP_MAX_LINGUA = 105;
const LARG_MAX_LINGUA = 22;
const VEL_ONDULACAO_LINGUA = 6.5;

const VEL_DENTES_ABERTO = 6.0;
const AMP_DENTES_ABERTO = 3.2;
const FATOR_TAM_OLHOS = 1.0;

const ZOOM_FINAL_FOTO = 2.65;
const VEL_PASSOS_TRIO = 9.5;
const VEL_BALANCO_ABRACO = 4.2;
const AMP_BALANCO_ABRACO = 0.08;
const VEL_TCHAU_CAMERA = 10.5;
const VEL_ANDAR_HERM = 7.0;
const VEL_CORRIDA_TRIO = 9.2;

const LIVRO_W = 260;
const LIVRO_H = 340;
const ESPESSURA_LIVRO = 52;
const POS_Y_FIVELAS = [-122, 122];

const FACES_DIREITA = [0, 1, 2, 4, 3, 5, 6, 7, 2, 4];
const FACES_ESQUERDA = [3, 5, 6, 7, 1, 0, 2, 4, 1, "final_esq"];

const OLHOS_ARANHA = [
  { bx:  16, by: -36, r: 58 * FATOR_TAM_OLHOS, altDomo: 40, incl: -0.15 },
  { bx:  16, by:  36, r: 58 * FATOR_TAM_OLHOS, altDomo: 40, incl:  0.15 },
  { bx:   8, by: -96, r: 42 * FATOR_TAM_OLHOS, altDomo: 30, incl: -0.25 },
  { bx:   8, by:  96, r: 42 * FATOR_TAM_OLHOS, altDomo: 30, incl:  0.25 },
  { bx: -36, by: -54, r: 36 * FATOR_TAM_OLHOS, altDomo: 42, incl: -0.12 },
  { bx: -36, by:  54, r: 36 * FATOR_TAM_OLHOS, altDomo: 42, incl:  0.12 },
  { bx: -46, by: -104, r: 28 * FATOR_TAM_OLHOS, altDomo: 30, incl: -0.28 },
  { bx: -46, by:  104, r: 28 * FATOR_TAM_OLHOS, altDomo: 30, incl:  0.28 }
];

let poeira = [];
let pelosBorda = [];
let pelosCapa = [];
let faiscas = [];
let faiscasFoto = [];
let magiaFinal = [];
let tempoInicio = 0;
let estourouFivelas = false;
let trancouFivelas = false;

// =========================================================================
// MOTOR DE ÁUDIO NATIVO (WEB AUDIO API — SOMENTE HEDWIG'S THEME NA FOTO)
// =========================================================================
let audioCtx = null;
let masterGain = null;
let hedwigGain = null;
let somAtivo = false;
let somMutado = false;
let eventosSom = new Set();

// Janela de tempo em que a foto aparece na tela (ajuste aqui se quiser!)
const INICIO_SOM_FOTO = 31.3;
const FIM_SOM_FOTO = 56.5;
const TEMPO_FADE_IN = 2.2;
const TEMPO_FADE_OUT = 2.4;

function inicializarAudio() {
  try {
    if (!audioCtx) {
      let AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();

      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.65;
      masterGain.connect(audioCtx.destination);

      hedwigGain = audioCtx.createGain();
      hedwigGain.gain.value = 0.0001;
      hedwigGain.connect(masterGain);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    somAtivo = true;
  } catch (e) {}
}

function podeTocarSom() {
  return somAtivo && !somMutado && hedwigGain && audioCtx && audioCtx.state === "running";
}

function dispararEventoSom(id, t, alvo, fn) {
  if (t >= alvo && t < alvo + 0.35 && !eventosSom.has(id)) {
    eventosSom.add(id);
    if (podeTocarSom()) fn();
  }
}

function tocarNotaHedwig(freq, vol = 0.14, dur = 1.2) {
  if (!podeTocarSom()) return;
  let now = audioCtx.currentTime;

  let o1 = audioCtx.createOscillator();
  o1.type = "sine";
  o1.frequency.setValueAtTime(freq, now);

  let o2 = audioCtx.createOscillator();
  o2.type = "sine";
  o2.frequency.setValueAtTime(freq * 2, now);

  let g1 = audioCtx.createGain();
  g1.gain.setValueAtTime(0.0001, now);
  g1.gain.linearRampToValueAtTime(vol, now + 0.025);
  g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  let g2 = audioCtx.createGain();
  g2.gain.setValueAtTime(0.0001, now);
  g2.gain.linearRampToValueAtTime(vol * 0.16, now + 0.015);
  g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.45);

  o1.connect(g1); g1.connect(hedwigGain);
  o2.connect(g2); g2.connect(hedwigGain);

  o1.start(now); o1.stop(now + dur + 0.05);
  o2.start(now); o2.stop(now + dur * 0.5 + 0.05);
}

// Melodia da introdução de Hedwig's Theme: [frequência Hz, duração em beats]
const HEDWIG_MELODIA = [
  [493.88, 1.0], [659.25, 1.5], [783.99, 0.5], [739.99, 1.0], [659.25, 2.0],
  [987.77, 1.0], [880.00, 3.0], [739.99, 3.0],
  [659.25, 1.5], [783.99, 0.5], [739.99, 1.0], [622.25, 2.0], [698.46, 1.0], [493.88, 4.0],
  [493.88, 1.0], [659.25, 1.5], [783.99, 0.5], [739.99, 1.0], [659.25, 2.0],
  [987.77, 1.0], [1174.66, 2.0], [1108.73, 1.0], [1046.50, 2.0], [830.61, 1.0],
  [1046.50, 1.5], [987.77, 0.5], [932.33, 1.0], [466.16, 2.0], [783.99, 1.0], [659.25, 4.5]
];

function atualizarTrilhaSonora(t) {
  if (!somAtivo || !hedwigGain || !audioCtx) return;

  let now = audioCtx.currentTime;
  let alvoGain = 0.0001;

  if (!somMutado && t >= INICIO_SOM_FOTO && t <= FIM_SOM_FOTO) {
    let fadeIn = constrain((t - INICIO_SOM_FOTO) / TEMPO_FADE_IN, 0, 1);
    fadeIn = fadeIn * fadeIn * (3 - 2 * fadeIn); // Curva suave

    let fadeOut = 1.0;
    if (t > FIM_SOM_FOTO - TEMPO_FADE_OUT) {
      fadeOut = constrain((FIM_SOM_FOTO - t) / TEMPO_FADE_OUT, 0, 1);
      fadeOut = fadeOut * fadeOut * (3 - 2 * fadeOut);
    }

    alvoGain = max(0.0001, fadeIn * fadeOut);
  }

  hedwigGain.gain.setTargetAtTime(alvoGain, now, 0.14);

  if (somMutado || t < INICIO_SOM_FOTO || t > FIM_SOM_FOTO) return;

  let tCursor = INICIO_SOM_FOTO;
  let passoBeat = 0.46;
  for (let rep = 0; rep < 2; rep++) {
    for (let k = 0; k < HEDWIG_MELODIA.length; k++) {
      let [freq, beats] = HEDWIG_MELODIA[k];
      if (tCursor <= FIM_SOM_FOTO) {
        let durNota = min(beats * passoBeat * 1.25, 2.1);
        dispararEventoSom("hed_" + rep + "_" + k, t, tCursor, () => tocarNotaHedwig(freq, 0.14, durNota));
      }
      tCursor += beats * passoBeat;
    }
  }
}

// =========================================================================
// SETUP, RESIZE E CONTROLES
// =========================================================================
function setup() {
  createCanvas(max(1, windowWidth), max(1, windowHeight));
  tempoInicio = millis();

  for (let i = 0; i < 55; i++) {
    poeira.push({
      x: random(VIRTUAL_W), y: random(VIRTUAL_H), r: random(1.5, 4.0),
      velY: random(-0.35, -0.12), fase: random(TWO_PI), brilho: random(90, 210)
    });
  }

  for (let i = 0; i < 84; i++) {
    let ang = map(i, 0, 84, 0, TWO_PI);
    pelosBorda.push({
      ang: ang, comp: random(22, 35), larg: random(11, 18),
      curva: random(-0.28, 0.28), tom: random(-14, 18), fase: random(TWO_PI)
    });
  }

  for (let by = -LIVRO_H * 0.46; by <= LIVRO_H * 0.46; by += 17) {
    for (let bx = -LIVRO_W * 0.45; bx <= LIVRO_W * 0.44; bx += 18) {
      let jx = bx + random(-6, 6);
      let jy = by + random(-6, 6);
      pelosCapa.push({
        bx: jx, by: jy, bz: alturaRelevoCapa(jx, jy),
        ang: atan2(jy, jx + 10) + random(-0.22, 0.22),
        comp: random(22, 33), larg: random(9, 15), tom: random(-15, 20), fase: random(TWO_PI)
      });
    }
  }
}

function windowResized() {
  resizeCanvas(max(1, windowWidth), max(1, windowHeight));
}

function limparEstadoDinamico() {
  faiscas = [];
  faiscasFoto = [];
  magiaFinal = [];
  estourouFivelas = false;
  trancouFivelas = false;
  eventosSom.clear();
}

function mousePressed() {
  let tAtual = (millis() - tempoInicio) / 1000.0;
  // Se o som ainda não estava ativado, o primeiro clique libera o áudio sem interromper a cena
  // (a menos que o curta já esteja no final, quando reinicia do zero)
  if (!somAtivo) {
    inicializarAudio();
    if (tAtual > 74.0) {
      tempoInicio = millis();
      limparEstadoDinamico();
    }
    return;
  }
  tempoInicio = millis();
  limparEstadoDinamico();
}

function keyPressed() {
  inicializarAudio();
  if (key === 'm' || key === 'M') {
    somMutado = !somMutado;
  } else if (key === '1') { tempoInicio = millis(); limparEstadoDinamico(); }
  else if (key === '2') { tempoInicio = millis() - 24500; limparEstadoDinamico(); }
  else if (key === '3') { tempoInicio = millis() - 31200; limparEstadoDinamico(); }
  else if (key === '4') { tempoInicio = millis() - 41000; limparEstadoDinamico(); }
  else if (key === '5') { tempoInicio = millis() - 55800; limparEstadoDinamico(); }
  else if (key === '6') { tempoInicio = millis() - 66800; limparEstadoDinamico(); }
}

function draw() {
  let t = (millis() - tempoInicio) / 1000.0;

  // Atualiza trilha e efeitos sonoros sincronizados
  atualizarTrilhaSonora(t);

  background(10, 5, 4);

  let escalaTela = min(width / VIRTUAL_W, height / VIRTUAL_H);
  let ctx = drawingContext;

  push();
  translate(width * 0.5, height * 0.5);
  scale(escalaTela);
  translate(-VIRTUAL_W * 0.5, -VIRTUAL_H * 0.5);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIRTUAL_W, VIRTUAL_H);
  ctx.clip();

  let camPitch = 0.0;
  if (t >= 4.2 && t < 7.8) {
    camPitch = easeInOutCubic(constrain((t - 4.2) / 3.6, 0, 1));
  } else if (t >= 7.8 && t < 72.8) {
    camPitch = 1.0;
  } else if (t >= 72.8 && t < 76.4) {
    camPitch = 1.0 - easeInOutCubic(constrain((t - 72.8) / 3.6, 0, 1));
  } else if (t >= 76.4) {
    camPitch = 0.0;
  }

  let camZoom = 1.0, camOffX = 0, camOffY = 0;
  if (t > 31.2 && t <= 56.6) {
    let pIn = easeInOutCubic(constrain((t - 31.2) / 3.4, 0, 1));
    camZoom = lerp(1.0, ZOOM_FINAL_FOTO, pIn);
    camOffX = lerp(0, -121, pIn);
    camOffY = lerp(0, 26, pIn);
  } else if (t > 56.6 && t < 61.0) {
    let pOut = easeInOutCubic(constrain((t - 56.6) / 3.2, 0, 1));
    camZoom = lerp(ZOOM_FINAL_FOTO, 1.0, pOut);
    camOffX = lerp(-121, 0, pOut);
    camOffY = lerp(26, 0, pOut);
  }

  push();
  translate(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5);
  scale(camZoom);
  translate(-VIRTUAL_W * 0.5 + camOffX, -VIRTUAL_H * 0.5 + camOffY);

  desenharCenarioMesa(t, camPitch);

  if (t < 24.5) {
    cenaLivroMonstruoso3D(t, camPitch);
  } else if (t < 72.8) {
    cenaLivroAbrindoEFechandoDisney(t);
  } else {
    cenaLivroDormindoFinal3D(t, camPitch);
  }

  if (t > 57.5) atualizarDesenharMagiaFinal(t);
  atualizarDesenharFaiscas();
  desenharPoeiraMagica(t);
  pop();

  desenharVinhetaHUD(t);

  ctx.restore();
  pop();
}

// =========================================================================
// PROJEÇÃO 3D E CURVAS MATEMÁTICAS (100% COMPATÍVEL COM P5FRONT)
// =========================================================================
function alturaRelevoCapa(bx, by) {
  let dx = (bx + 10) / 76, dy = by / 128, d2 = dx * dx + dy * dy;
  return ESPESSURA_LIVRO * 0.5 + (d2 < 1.0 ? pow(1.0 - d2, 1.5) * 40 : 0);
}

function proj3D(bx, by, bz, camPitch) {
  let yaw = lerp(1.36, 0.0, camPitch);
  let elev = lerp(0.17, HALF_PI, camPitch);
  let rx = bx * cos(yaw) - by * sin(yaw);
  let ry = bx * sin(yaw) + by * cos(yaw);
  return { x: rx, y: ry * sin(elev) - bz * cos(elev) };
}

function curvaMat(x0, y0, cx1, cy1, cx2, cy2, x3, y3, passos = 10) {
  for (let i = 1; i <= passos; i++) {
    let u = i / passos, inv = 1 - u;
    let x = inv * inv * inv * x0 + 3 * inv * inv * u * cx1 + 3 * inv * u * u * cx2 + u * u * u * x3;
    let y = inv * inv * inv * y0 + 3 * inv * inv * u * cy1 + 3 * inv * u * u * cy2 + u * u * u * y3;
    vertex(x, y);
  }
}

function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - pow(-2 * x + 2, 3) / 2; }
function easeInQuad(x) { return x * x; }
function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * pow(x - 1, 3) + c1 * pow(x - 1, 2); }

function calcularAberturaSono(ts, idx) {
  let atrasoPar = floor(idx / 2) * 0.14;
  let ti = ts - atrasoPar;
  if (ti <= 0.0) return 1.0;
  if (ti < 1.1) return lerp(1.0, 0.40, easeInOutCubic(ti / 1.1));
  if (ti < 1.7) return lerp(0.40, 0.64, easeInOutCubic((ti - 1.1) / 0.6));
  if (ti < 2.65) return lerp(0.64, 0.18, easeInOutCubic((ti - 1.7) / 0.95));
  if (ti < 3.05) return lerp(0.18, 0.28, easeInOutCubic((ti - 2.65) / 0.4));
  if (ti < 3.85) return lerp(0.28, 0.0, easeInOutCubic((ti - 3.05) / 0.8));
  return 0.0;
}

// =========================================================================
// 1. CENÁRIO: MESA DE MADEIRA COM PERSPECTIVA LATERAL -> TOPO -> LATERAL
// =========================================================================
function desenharCenarioMesa(t, camPitch) {
  noStroke();
  fill(14, 7, 6);
  rectMode(CORNER);
  rect(0, 0, VIRTUAL_W, VIRTUAL_H);

  let ctx = drawingContext;
  let horizonteY = lerp(VIRTUAL_H * 0.44, -120, camPitch);

  if (horizonteY > 0) {
    let gradParede = ctx.createLinearGradient(0, 0, 0, horizonteY);
    gradParede.addColorStop(0, "rgb(10, 5, 6)");
    gradParede.addColorStop(1, "rgb(34, 16, 12)");
    ctx.fillStyle = gradParede;
    noStroke();
    rect(0, 0, VIRTUAL_W, horizonteY + 10);

    stroke(18, 9, 7, 120);
    strokeWeight(2);
    for (let y = 0; y < horizonteY; y += 54) {
      line(0, y, VIRTUAL_W, y);
      let off = (floor(y / 54) % 2) * 65;
      for (let x = off; x < VIRTUAL_W; x += 130) line(x, y, x, min(y + 54, horizonteY));
    }
  }

  let topoMesa = max(0, horizonteY);
  let luzY = lerp(VIRTUAL_H * 0.66, VIRTUAL_H * 0.5, camPitch);
  let gradMesa = ctx.createRadialGradient(VIRTUAL_W * 0.5, luzY, 20, VIRTUAL_W * 0.5, luzY, 540 + sin(t * 2.5) * 12);
  gradMesa.addColorStop(0, "rgb(88, 46, 26)");
  gradMesa.addColorStop(0.55, "rgb(45, 22, 13)");
  gradMesa.addColorStop(1, "rgb(16, 8, 5)");
  ctx.fillStyle = gradMesa;
  noStroke();
  rect(0, topoMesa, VIRTUAL_W, VIRTUAL_H - topoMesa);

  if (horizonteY > 0) {
    stroke(110, 62, 36, 150); strokeWeight(3);
    line(0, horizonteY, VIRTUAL_W, horizonteY);
  }

  let espTabua = lerp(55, 135, camPitch);
  stroke(20, 9, 5, 150); strokeWeight(2.5);
  for (let y = topoMesa + espTabua * 0.6; y < VIRTUAL_H; y += espTabua) {
    line(0, y, VIRTUAL_W, y);
    stroke(120, 68, 40, 32); line(0, y + 2, VIRTUAL_W, y + 2);
    stroke(20, 9, 5, 150);
  }
  noStroke();
}

// =========================================================================
// 2. ATOS 1 A 4 E ENCERRAMENTO CÍCLICO: LIVRO MONSTRUOSO EM 3D
// =========================================================================
function cenaLivroMonstruoso3D(t, camPitch) {
  let cx = VIRTUAL_W * 0.5, cy = lerp(VIRTUAL_H * 0.65, VIRTUAL_H * 0.51, camPitch);
  let moveX = 0, moveY = 0, rotLivro = 0, aberturaBoca = 0, extensaoLingua = 0;
  let tensaoFivelas = 0, fivelasSoltas = 0, ericarPelos = 0;
  let aberturaOlhos = [0, 0, 0, 0, 0, 0, 0, 0];
  let olharFrente = 4.5, olharLateral = 0, raivaPalpebra = 0, contracaoPupila = 1.0;

  if (t < 4.2) {
    let resp = sin(t * 2.2);
    aberturaBoca = map(resp, -1, 1, 0.0, 0.05);
    tensaoFivelas = map(resp, -1, 1, 0.0, 0.12);
    moveY = -resp * 2.0;
  } else if (t < 7.8) {
    aberturaBoca = map(sin(t * 2.4), -1, 1, 0.0, 0.04);
  } else if (t < 16.0) {
    let tAto3 = t - 7.8;
    for (let i = 0; i < 8; i++) {
      let u = constrain((tAto3 - floor(i / 2) * 0.65) / 0.75, 0, 1);
      aberturaOlhos[i] = constrain(easeOutBack(u), 0, 1);
    }
    if (tAto3 < 3.2) { olharFrente = 5.0; }
    else if (tAto3 < 6.0) {
      let tLados = tAto3 - 3.2;
      olharFrente = lerp(5.0, 2.5, tLados / 2.8);
      olharLateral = sin((tLados / 2.8) * TWO_PI) * 10.5;
      if (tAto3 > 4.45 && tAto3 < 4.65) aberturaOlhos.fill(0.08);
    } else {
      let tEncara = tAto3 - 6.0;
      let pEncara = easeInOutCubic(constrain(tEncara / 0.55, 0, 1));
      olharFrente = lerp(2.5, 0.0, pEncara);
      contracaoPupila = lerp(1.0, 0.65, pEncara);
      raivaPalpebra = easeInOutCubic(constrain((tEncara - 0.35) / 1.1, 0, 1));
      ericarPelos = raivaPalpebra * 0.65;
      if (tEncara > 1.3) {
        let pE = (tEncara - 1.3) / 0.9;
        moveX = sin(t * VEL_TREMIDA) * (FORCA_TREMIDA_X * 0.6) * pE;
        moveY = cos(t * VEL_TREMIDA * 0.9) * (FORCA_TREMIDA_Y * 0.6) * pE;
        aberturaBoca = pE * 0.22; extensaoLingua = pE * 0.45;
      }
    }
  } else {
    aberturaOlhos.fill(1.0); raivaPalpebra = 1.0; ericarPelos = 1.0;
    if (t < 20.2) {
      let tLuta = t - 16.0, onda = abs(sin((tLuta / 4.2) * PI * 3.0));
      moveX = onda * 14 + sin(t * VEL_TREMIDA) * (FORCA_TREMIDA_X * (0.7 + onda * 0.6));
      moveY = -onda * 10 + cos(t * VEL_TREMIDA * 0.92) * (FORCA_TREMIDA_Y * (0.7 + onda * 0.6));
      rotLivro = sin(t * VEL_TREMIDA * 0.55) * 0.035;
      aberturaBoca = 0.34 + onda * 0.38; extensaoLingua = 0.70 + onda * 0.30;
      tensaoFivelas = 0.6 + onda * 0.8; olharFrente = onda * 3.0;
      olharLateral = sin(t * 6.0) * 3.0; contracaoPupila = 0.70;
    } else if (t < 23.3) {
      fivelasSoltas = constrain((t - 20.2) / 0.45, 0, 1);
      if (!estourouFivelas) {
        estourouFivelas = true;
        gerarExplosaoFivelas(cx + 132, cy + POS_Y_FIVELAS[0], 22);
        gerarExplosaoFivelas(cx + 132, cy + POS_Y_FIVELAS[1], 22);
      }
      let tLivre = t - 20.2, bote = abs(sin((tLivre / 3.1) * PI * 2.0));
      aberturaBoca = 0.35 + bote * 0.65; extensaoLingua = 0.75 + bote * 0.35;
      moveX = bote * 26 + sin(t * VEL_TREMIDA) * (FORCA_TREMIDA_X * 0.5);
      moveY = -bote * 16; rotLivro = sin((tLivre / 3.1) * TWO_PI) * 0.05;
      olharFrente = 4.5 * bote;
    } else {
      fivelasSoltas = 1.0;
      let pCalma = easeInOutCubic(constrain((t - 23.3) / 1.2, 0, 1));
      aberturaBoca = lerp(0.35, 0.0, pCalma);
      extensaoLingua = lerp(0.60, 0.0, constrain(pCalma * 1.5, 0, 1));
      ericarPelos = lerp(1.0, 0.2, pCalma); raivaPalpebra = lerp(1.0, 0.0, pCalma);
      olharFrente = lerp(3.0, 0.0, pCalma);
    }
  }

  push();
  translate(cx + moveX, cy + moveY);
  rotate(rotLivro);
  desenharSombraLivro3D(camPitch);
  desenharMaxilarInferior3D(t, camPitch, aberturaBoca);
  if (fivelasSoltas > 0.2) desenharDuasFivelasLaterais3D(t, camPitch, aberturaBoca, tensaoFivelas, fivelasSoltas);
  desenharBocaTresBordas3D(t, camPitch, aberturaBoca, extensaoLingua);
  desenharMaxilarSuperior3D(t, camPitch, aberturaBoca, ericarPelos, aberturaOlhos, olharFrente, olharLateral, raivaPalpebra, contracaoPupila);
  if (fivelasSoltas <= 0.2) desenharDuasFivelasLaterais3D(t, camPitch, aberturaBoca, tensaoFivelas, fivelasSoltas);
  pop();
}

function cenaLivroDormindoFinal3D(t, camPitch) {
  let cx = VIRTUAL_W * 0.5;
  let cy = lerp(VIRTUAL_H * 0.65, VIRTUAL_H * 0.51, camPitch);
  let pDescida = 1.0 - camPitch;

  let resp = sin((t - 67.1) * 2.1);
  let aberturaBoca = lerp(max(0, resp * 0.035), map(resp, -1, 1, 0.0, 0.05), pDescida);
  let tensaoFivelas = lerp(0.0, map(resp, -1, 1, 0.0, 0.12), pDescida);
  let moveY = lerp(0.0, -resp * 2.0, pDescida);
  let olhosFechados = [0, 0, 0, 0, 0, 0, 0, 0];

  push();
  translate(cx, cy + moveY);
  desenharSombraLivro3D(camPitch);
  desenharMaxilarInferior3D(t, camPitch, aberturaBoca);
  desenharBocaTresBordas3D(t, camPitch, aberturaBoca, 0.0);
  desenharMaxilarSuperior3D(t, camPitch, aberturaBoca, 0.0, olhosFechados, 4.5, 0.0, 0.0, 1.0);
  desenharDuasFivelasLaterais3D(t, camPitch, aberturaBoca, tensaoFivelas, 0.0);
  pop();
}

function desenharSombraLivro3D(camPitch) {
  let w2 = LIVRO_W / 2 + 12, h2 = LIVRO_H / 2 + 12, bz = -ESPESSURA_LIVRO * 0.5 - 6;
  let pts = [proj3D(-w2, -h2, bz, camPitch), proj3D(w2, -h2, bz, camPitch), proj3D(w2, h2, bz, camPitch), proj3D(-w2, h2, bz, camPitch)];
  noStroke(); fill(6, 2, 1, 200);
  drawingContext.shadowBlur = 38; drawingContext.shadowColor = "rgba(0,0,0,0.9)";
  beginShape(); for (let p of pts) vertex(p.x, p.y + 8); endShape(CLOSE);
  drawingContext.shadowBlur = 0;
}

function desenharMaxilarInferior3D(t, camPitch, aberturaBoca) {
  let w2 = LIVRO_W / 2, h2 = LIVRO_H / 2, bz = -ESPESSURA_LIVRO * 0.5;
  let pts = [proj3D(-w2, -h2, bz, camPitch), proj3D(w2, -h2, bz, camPitch), proj3D(w2, h2, bz, camPitch), proj3D(-w2, h2, bz, camPitch)];
  fill(24, 14, 9); stroke(14, 8, 5); strokeWeight(3);
  beginShape(); for (let p of pts) vertex(p.x, p.y); endShape(CLOSE);
  noStroke();
}

function desenharBocaTresBordas3D(t, camPitch, aberturaBoca, extensaoLingua) {
  let w2 = LIVRO_W / 2, h2 = LIVRO_H / 2;
  let bzInf = -ESPESSURA_LIVRO * 0.5 + 4, bzSupBase = ESPESSURA_LIVRO * 0.5 - 4 + aberturaBoca * 28;
  let projFora = 12 + aberturaBoca * 28;

  let g = [
    proj3D(-w2 + 18, -h2 - projFora * 0.4, 0, camPitch), proj3D(w2 + projFora * 0.5, -h2 - projFora * 0.4, 0, camPitch),
    proj3D(w2 + projFora * 0.5, h2 + projFora * 0.4, 0, camPitch), proj3D(-w2 + 18, h2 + projFora * 0.4, 0, camPitch)
  ];
  fill(42, 9, 13); noStroke();
  beginShape(); for (let p of g) vertex(p.x, p.y); endShape(CLOSE);

  function denteInf(bx, by, nx, ny, idx) {
    let alc = projFora * (0.78 + (idx % 2) * 0.22);
    let gI = proj3D(bx + nx * 4, by + ny * 4, bzInf + 2, camPitch);
    let gS = proj3D(bx + nx * 4, by + ny * 4, bzSupBase - 2, camPitch);
    fill(130, 30, 42); noStroke(); ellipse(gI.x, gI.y, 15, 13); ellipse(gS.x, gS.y, 15, 13);
    let b1 = proj3D(bx - ny * 6, by + nx * 6, bzInf + 2, camPitch);
    let b2 = proj3D(bx + ny * 6, by - nx * 6, bzInf + 2, camPitch);
    let pt = proj3D(bx + nx * alc * 0.85, by + ny * alc * 0.85, lerp(bzInf, bzSupBase, 0.55), camPitch);
    fill(232, 220, 190); stroke(160, 140, 110, 160); strokeWeight(1);
    triangle(b1.x, b1.y, b2.x, b2.y, pt.x, pt.y); noStroke();
  }

  for (let i = 0; i < 7; i++) {
    let bx = map(i, 0, 6, -w2 + 38, w2 - 18);
    denteInf(bx, -h2, 0.15, -1.0, i); denteInf(bx, h2, 0.15, 1.0, i + 20);
  }
  for (let i = 0; i < 10; i++) denteInf(w2, map(i, 0, 9, -h2 + 20, h2 - 20), 1.0, 0.0, i + 40);

  if (extensaoLingua > 0.04) {
    let comp = extensaoLingua * COMP_MAX_LINGUA, passos = 16;
    let bSup = [], bInf = [], cen = [];
    for (let i = 0; i <= passos; i++) {
      let s = i / passos, bx = lerp(w2 - 18, w2 + comp, s);
      let ondaY = sin(s * PI * 1.35 - t * VEL_ONDULACAO_LINGUA) * (24 * pow(s, 1.1) * extensaoLingua);
      let bz = sin(s * PI) * 8 - s * 4, ml = sin(pow(s, 0.45) * PI) * LARG_MAX_LINGUA;
      bSup.push(proj3D(bx, ondaY - ml, bz, camPitch));
      bInf.push(proj3D(bx, ondaY + ml, bz, camPitch));
      cen.push(proj3D(bx, ondaY, bz + 2, camPitch));
    }
    noStroke(); fill(35, 8, 12, 160);
    beginShape();
    for (let i = 0; i <= passos; i++) vertex(bSup[i].x + 2, bSup[i].y + 5);
    for (let i = passos; i >= 0; i--) vertex(bInf[i].x + 2, bInf[i].y + 5);
    endShape(CLOSE);

    fill(198, 48, 70); stroke(115, 18, 34); strokeWeight(2.2);
    beginShape();
    for (let i = 0; i <= passos; i++) vertex(bSup[i].x, bSup[i].y);
    for (let i = passos; i >= 0; i--) vertex(bInf[i].x, bInf[i].y);
    endShape(CLOSE);

    noFill(); stroke(135, 22, 40, 210); strokeWeight(2.2);
    beginShape(); for (let i = 1; i <= passos - 3; i++) vertex(cen[i].x, cen[i].y); endShape();
    stroke(252, 165, 180, 200); strokeWeight(3.0);
    beginShape(); for (let i = 2; i <= passos - 4; i++) vertex(lerp(cen[i].x, bSup[i].x, 0.35), lerp(cen[i].y, bSup[i].y, 0.35)); endShape();
    noStroke();
  }

  function denteSup(bx, by, nx, ny, idx) {
    let alc = projFora * (0.78 + (idx % 2) * 0.22);
    let bxS = bx - ny * 7, byS = by + nx * 7;
    let b1 = proj3D(bxS - ny * 6.5, byS + nx * 6.5, bzSupBase - 2, camPitch);
    let b2 = proj3D(bxS + ny * 6.5, byS - nx * 6.5, bzSupBase - 2, camPitch);
    let pt = proj3D(bxS + nx * alc * 1.05, byS + ny * alc * 1.05, lerp(bzSupBase, bzInf, 0.62), camPitch);
    fill(248, 240, 216); stroke(160, 140, 110, 160); strokeWeight(1);
    triangle(b1.x, b1.y, b2.x, b2.y, pt.x, pt.y); noStroke();
  }

  for (let i = 0; i < 7; i++) {
    let bx = map(i, 0, 6, -w2 + 38, w2 - 18);
    denteSup(bx, -h2, 0.15, -1.0, i); denteSup(bx, h2, 0.15, 1.0, i + 20);
  }
  for (let i = 0; i < 10; i++) denteSup(w2, map(i, 0, 9, -h2 + 20, h2 - 20), 1.0, 0.0, i + 40);
}

function desenharCerdaTarantula(x, y, comp, larg, curva) {
  let dy = comp * curva;
  beginShape();
  vertex(x, y - larg * 0.5);
  curvaMat(x, y - larg * 0.5, x + comp * 0.45, y - larg * 0.35 + dy * 0.4, x + comp * 0.8, y - larg * 0.12 + dy * 0.8, x + comp, y + dy, 7);
  curvaMat(x + comp, y + dy, x + comp * 0.8, y + larg * 0.18 + dy * 0.8, x + comp * 0.45, y + larg * 0.4 + dy * 0.4, x, y + larg * 0.5, 7);
  endShape(CLOSE);
}

function desenharCerdaCurta(x, y, comp, larg) {
  beginShape();
  vertex(x, y - larg * 0.45); vertex(x + comp * 0.6, y - larg * 0.2); vertex(x + comp, y);
  vertex(x + comp * 0.6, y + larg * 0.25); vertex(x, y + larg * 0.45);
  endShape(CLOSE);
}

function desenharMaxilarSuperior3D(t, camPitch, aberturaBoca, ericar, aberturaOlhos, olharFrente, olharLateral, raivaPalpebra, contracaoPupila) {
  let w2 = LIVRO_W / 2, h2 = LIVRO_H / 2, elevBoca = aberturaBoca * 28;

  let lPts = [
    proj3D(-w2, -h2, ESPESSURA_LIVRO * 0.5, camPitch), proj3D(-w2, h2, ESPESSURA_LIVRO * 0.5, camPitch),
    proj3D(-w2, h2, -ESPESSURA_LIVRO * 0.5, camPitch), proj3D(-w2, -h2, -ESPESSURA_LIVRO * 0.5, camPitch)
  ];
  fill(28, 16, 10); noStroke();
  beginShape(); for (let p of lPts) vertex(p.x, p.y); endShape(CLOSE);

  for (let pb of pelosBorda) {
    let bx = constrain(cos(pb.ang) * (w2 * 1.03), -w2 + 4, w2 - 4);
    let by = constrain(sin(pb.ang) * (h2 * 1.03), -h2 + 4, h2 - 4);
    let bz = ESPESSURA_LIVRO * 0.5 + map(bx, -w2, w2, 0, elevBoca);
    let pBase = proj3D(bx, by, bz, camPitch);
    let pDir = proj3D(bx + cos(pb.ang) * 20, by + sin(pb.ang) * 20, bz + 2, camPitch);
    let compAtual = pb.comp * (1.0 + ericar * 0.15);

    push();
    translate(pBase.x, pBase.y);
    rotate(atan2(pDir.y - pBase.y, pDir.x - pBase.x) + sin(t * 5.0 + pb.fase) * (0.06 + ericar * 0.10));
    scale(1.0, lerp(0.55, 1.0, camPitch));
    fill(24 + pb.tom * 0.4, 16 + pb.tom * 0.3, 12); desenharCerdaTarantula(0, 2, compAtual, pb.larg, pb.curva);
    fill(54 + pb.tom, 32 + pb.tom * 0.6, 20); desenharCerdaTarantula(0, 0, compAtual * 0.92, pb.larg * 0.85, pb.curva);
    fill(125 + pb.tom * 1.3, 68 + pb.tom * 0.8, 32, 210); desenharCerdaTarantula(compAtual * 0.28, 0, compAtual * 0.65, pb.larg * 0.48, pb.curva);
    pop();
  }

  let cPts = [
    proj3D(-w2, -h2, ESPESSURA_LIVRO * 0.5, camPitch), proj3D(w2, -h2, ESPESSURA_LIVRO * 0.5 + elevBoca, camPitch),
    proj3D(w2, h2, ESPESSURA_LIVRO * 0.5 + elevBoca, camPitch), proj3D(-w2, h2, ESPESSURA_LIVRO * 0.5, camPitch)
  ];
  fill(34, 20, 14); stroke(20, 12, 8); strokeWeight(2);
  beginShape(); for (let p of cPts) vertex(p.x, p.y); endShape(CLOSE);
  noStroke();

  for (let c = 0; c < 7; c++) {
    let frac = c / 6, zC = ESPESSURA_LIVRO * 0.5 + elevBoca * 0.5 + frac * 38;
    let rx = lerp(76, 32, frac), ry = lerp(128, 84, frac);
    fill(lerp(28, 58, frac), lerp(16, 34, frac), lerp(11, 20, frac));
    beginShape();
    for (let a = 0; a < TWO_PI; a += PI / 10) {
      let pt = proj3D(-10 + cos(a) * rx, sin(a) * ry, zC, camPitch);
      vertex(pt.x, pt.y);
    }
    endShape(CLOSE);
  }

  for (let pc of pelosCapa) {
    let bz = pc.bz + map(pc.bx, -w2, w2, 0, elevBoca);
    let pPos = proj3D(pc.bx, pc.by, bz, camPitch);
    let pF = proj3D(pc.bx + cos(pc.ang) * 15, pc.by + sin(pc.ang) * 15, bz + 3, camPitch);
    push();
    translate(pPos.x, pPos.y);
    rotate(atan2(pF.y - pPos.y, pF.x - pPos.x) + sin(t * 4.5 + pc.fase) * (0.04 + ericar * 0.08));
    scale(1.0, lerp(0.55, 1.0, camPitch));
    fill(22 + pc.tom * 0.3, 14 + pc.tom * 0.2, 10, 235); desenharCerdaCurta(0, 0, pc.comp, pc.larg);
    fill(78 + pc.tom, 44 + pc.tom * 0.7, 25, 205); desenharCerdaCurta(3, -1, pc.comp * 0.78, pc.larg * 0.62);
    fill(145 + pc.tom * 1.2, 82 + pc.tom * 0.8, 38, 160); desenharCerdaCurta(pc.comp * 0.35, 0, pc.comp * 0.55, pc.larg * 0.34);
    pop();
  }

  desenharOlhosGrandesComPalpebras(t, camPitch, elevBoca, aberturaOlhos, olharFrente, olharLateral, raivaPalpebra, contracaoPupila);
}

function desenharOlhosGrandesComPalpebras(t, camPitch, elevBoca, aberturaOlhos, olharFrente, olharLateral, raivaPalpebra, contracaoPupila) {
  let indices = [0, 1, 2, 3, 4, 5, 6, 7], yawAtual = lerp(1.36, 0.0, camPitch);
  indices.sort((a, b) => (OLHOS_ARANHA[a].bx * sin(yawAtual) + OLHOS_ARANHA[a].by * cos(yawAtual)) - (OLHOS_ARANHA[b].bx * sin(yawAtual) + OLHOS_ARANHA[b].by * cos(yawAtual)));

  for (let idx of indices) {
    let o = OLHOS_ARANHA[idx], ab = constrain(aberturaOlhos[idx], 0, 1);
    let bzTopo = ESPESSURA_LIVRO * 0.5 + elevBoca * 0.55 + o.altDomo;
    let posTela = proj3D(o.bx, o.by, bzTopo, camPitch);
    let posRaiz = proj3D(o.bx, o.by, ESPESSURA_LIVRO * 0.5 + elevBoca * 0.55 + o.altDomo * 0.22, camPitch);

    noStroke(); fill(24, 14, 9, 240);
    beginShape();
    vertex(posRaiz.x - o.r * 0.68, posRaiz.y + 4);
    curvaMat(posRaiz.x - o.r * 0.68, posRaiz.y + 4, posTela.x - o.r * 0.62, posTela.y - o.r * 0.28, posTela.x + o.r * 0.62, posTela.y - o.r * 0.28, posRaiz.x + o.r * 0.68, posRaiz.y + 4, 8);
    curvaMat(posRaiz.x + o.r * 0.68, posRaiz.y + 4, posRaiz.x + o.r * 0.38, posRaiz.y + o.r * 0.42, posRaiz.x - o.r * 0.38, posRaiz.y + o.r * 0.42, posRaiz.x - o.r * 0.68, posRaiz.y + 4, 8);
    endShape(CLOSE);

    push();
    translate(posTela.x, posTela.y);
    scale(lerp(0.88, 1.0, camPitch), lerp(0.82, 1.0, camPitch));
    fill(32, 18, 12); ellipse(0, 2, o.r + 12, o.r + 12);
    fill(54, 32, 20); ellipse(0, 0, o.r + 6, o.r + 6);

    let pDir = proj3D(o.bx + 20, o.by, bzTopo, camPitch);
    let angBoca = atan2(pDir.y - posTela.y, pDir.x - posTela.x);

    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.arc(0, 0, o.r * 0.5, 0, TWO_PI);
    drawingContext.clip();

    let px = cos(angBoca) * olharFrente * (o.r / 42) - sin(angBoca) * olharLateral * (o.r / 42);
    let py = sin(angBoca) * olharFrente * (o.r / 42) + cos(angBoca) * olharLateral * (o.r / 42);

    let grad = drawingContext.createRadialGradient(px, py, o.r * 0.04, px * 0.4, py * 0.4, o.r * 0.52);
    grad.addColorStop(0, "rgb(255,215,70)"); grad.addColorStop(0.38, "rgb(195,75,14)");
    grad.addColorStop(0.75, "rgb(45,10,8)"); grad.addColorStop(1, "rgb(8,3,4)");
    drawingContext.fillStyle = grad;
    ellipse(0, 0, o.r, o.r);

    push(); translate(px, py); rotate(angBoca);
    fill(6, 3, 4, 245); ellipse(0, 0, o.r * 0.34 * contracaoPupila, o.r * 0.48 * contracaoPupila);
    noFill(); stroke(255, 200, 60, 185); strokeWeight(1.8);
    ellipse(0, 0, o.r * 0.37 * contracaoPupila, o.r * 0.51 * contracaoPupila);
    pop();

    noStroke(); fill(255, 252, 235, 245);
    ellipse(-o.r * 0.14 + px * 0.2, -o.r * 0.16 + py * 0.2, o.r * 0.22, o.r * 0.15);
    fill(255, 210, 140, 190);
    ellipse(o.r * 0.14 + px * 0.1, o.r * 0.14 + py * 0.1, o.r * 0.09, o.r * 0.09);

    let fBase = (1.0 - ab) * (o.r * 0.54);
    let fSup = max(fBase, raivaPalpebra * (o.r * 0.22));
    let fInf = max(fBase, raivaPalpebra * (o.r * 0.08));
    if (fSup > 0.5 || fInf > 0.5) {
      push();
      rotate(angBoca + HALF_PI + o.incl + (idx % 2 === 0 ? -1 : 1) * raivaPalpebra * 0.30);
      rectMode(CORNER);
      if (fSup > 0.5) {
        noStroke(); fill(54, 32, 20);
        rect(-o.r * 0.7, -o.r * 0.58, o.r * 1.4, fSup + o.r * 0.08);
        stroke(22, 11, 7); strokeWeight(2.0);
        line(-o.r * 0.7, -o.r * 0.5 + fSup, o.r * 0.7, -o.r * 0.5 + fSup);
      }
      if (fInf > 0.5) {
        noStroke(); fill(38, 22, 14);
        rect(-o.r * 0.7, o.r * 0.5 - fInf, o.r * 1.4, fInf + o.r * 0.08);
      }
      pop();
    }
    drawingContext.restore();
    pop();
  }
}

function desenharDuasFivelasLaterais3D(t, camPitch, aberturaBoca, tensao, fivelasSoltas) {
  let w2 = LIVRO_W / 2;
  for (let i = 0; i < POS_Y_FIVELAS.length; i++) {
    let byF = POS_Y_FIVELAS[i], largT = 22, vib = sin(t * 35 + i * 2) * tensao * 1.8;
    let bzTopo = ESPESSURA_LIVRO * 0.5 + aberturaBoca * 28, bzBase = -ESPESSURA_LIVRO * 0.5;

    if (fivelasSoltas <= 0.2) {
      let pLock = 1.0 - (fivelasSoltas / 0.2);
      let aba = lerp(0, 10, pLock);
      let t1 = proj3D(w2 - aba, byF - largT * 0.5, bzTopo + 1, camPitch);
      let t2 = proj3D(w2 + 5 + vib, byF - largT * 0.5, bzTopo + 1, camPitch);
      let t3 = proj3D(w2 + 5 + vib, byF + largT * 0.5, bzTopo + 1, camPitch);
      let t4 = proj3D(w2 - aba, byF + largT * 0.5, bzTopo + 1, camPitch);
      let p3 = proj3D(w2 + 5 + vib, byF + largT * 0.5, bzBase - 1, camPitch);
      let p4 = proj3D(w2 + 5 + vib, byF - largT * 0.5, bzBase - 1, camPitch);

      fill(34, 16, 10); stroke(16, 7, 4); strokeWeight(1.8);
      beginShape(); vertex(t1.x, t1.y); vertex(t2.x, t2.y); vertex(t3.x, t3.y); vertex(t4.x, t4.y); endShape(CLOSE);
      fill(26, 12, 8);
      beginShape(); vertex(t2.x, t2.y); vertex(t3.x, t3.y); vertex(p3.x, p3.y); vertex(p4.x, p4.y); endShape(CLOSE);

      let pFiv = proj3D(w2 + 6 + vib, byF, lerp(bzBase, bzTopo, 0.5), camPitch);
      push(); translate(pFiv.x, pFiv.y); rotate(lerp(-0.20, 0, camPitch)); rectMode(CENTER);
      stroke(90, 60, 20); strokeWeight(1.8); fill(210, 165, 68);
      rect(0, 0, lerp(24, 15, camPitch), 28, 4);
      noStroke(); fill(30, 14, 9); rect(0, 0, lerp(14, 7, camPitch), 18, 2);
      fill(245, 210, 115); rect(0, 0, lerp(12, 9, camPitch), 4, 1);
      pop();
    } else {
      let fOpen = constrain((fivelasSoltas - 0.2) / 0.8, 0, 1);
      let ext = lerp(5, 32, easeOutBack(fOpen));
      let s1 = proj3D(w2 - 2, byF - largT * 0.5, bzBase + 2, camPitch);
      let s2 = proj3D(w2 + ext, byF - largT * 0.5 + 3 * fOpen, bzBase, camPitch);
      let s3 = proj3D(w2 + ext, byF + largT * 0.5 + 3 * fOpen, bzBase, camPitch);
      let s4 = proj3D(w2 - 2, byF + largT * 0.5, bzBase + 2, camPitch);

      fill(34, 16, 10); stroke(16, 7, 4); strokeWeight(1.8);
      beginShape(); vertex(s1.x, s1.y); vertex(s2.x, s2.y); vertex(s3.x, s3.y); vertex(s4.x, s4.y); endShape(CLOSE);

      let pFiv = proj3D(w2 + ext + 1, byF + 3 * fOpen, bzBase, camPitch);
      push(); translate(pFiv.x, pFiv.y); rectMode(CENTER);
      stroke(90, 60, 20); strokeWeight(1.6); fill(210, 165, 68); rect(0, 0, 16, 26, 3);
      noStroke(); fill(30, 14, 9); rect(0, 0, 8, 16, 2);
      pop();
    }
  }
}

// =========================================================================
// 3. ATOS 5, 6, 7 E 8: ABERTURA -> RETRATO VIVO -> FECHAMENTO -> SONO -> FIVELAS
// =========================================================================
function cenaLivroAbrindoEFechandoDisney(t) {
  let tAto = t - 24.5;
  let tFecha = t - 60.0;
  let estaFechando = (tFecha > 0);

  let pCapaAbre = constrain(tAto / 2.2, 0, 1);
  let pCapaFecha = estaFechando ? constrain((tFecha - 4.68) / 2.42, 0, 1) : 0.0;

  let pAberturaTotal = easeInOutCubic(pCapaAbre) * (1.0 - easeInOutCubic(pCapaFecha));
  let spineX = lerp(VIRTUAL_W * 0.5 - LIVRO_W / 2, VIRTUAL_W * 0.5, pAberturaTotal);
  let spineY = VIRTUAL_H * 0.51;
  let cosCapa = cos(pAberturaTotal * PI);

  push();
  translate(spineX, spineY);

  noStroke(); fill(6, 2, 1, 200);
  drawingContext.shadowBlur = 38; drawingContext.shadowColor = "rgba(0,0,0,0.9)";
  rectMode(CORNER);
  rect(-12, -LIVRO_H / 2 - 4, LIVRO_W + 24, LIVRO_H + 24, 14);
  if (cosCapa < 0) {
    let largEsq = abs(cosCapa) * LIVRO_W;
    rect(-largEsq - 12, -LIVRO_H / 2 - 4, largEsq + 16, LIVRO_H + 24, 14);
  }
  drawingContext.shadowBlur = 0;

  let totalPaginas = 10;
  let topoEsquerda = -1;
  let topoDireita = 10;
  let paginasAtivas = [];

  if (!estaFechando) {
    for (let i = 0; i < totalPaginas; i++) {
      let pPag = constrain((tAto - (1.65 + i * 0.42)) / (1.55 + (i / totalPaginas) * 0.35), 0, 1);
      if (pPag <= 0) {
        if (topoDireita === 10) topoDireita = i;
      } else if (pPag >= 1) {
        topoEsquerda = i;
      } else {
        paginasAtivas.push({ p: pPag, sheetIdx: i, rev: false, elev: sin(easeInOutCubic(pPag) * PI) });
      }
    }
  } else {
    for (let ordem = 0; ordem < totalPaginas; ordem++) {
      let sheetIdx = (totalPaginas - 1) - ordem;
      let pPag = constrain((tFecha - ordem * 0.34) / (1.40 + (ordem / totalPaginas) * 0.20), 0, 1);
      if (pPag <= 0) {
        if (sheetIdx > topoEsquerda) topoEsquerda = sheetIdx;
      } else if (pPag >= 1) {
        if (sheetIdx < topoDireita) topoDireita = sheetIdx;
      } else {
        let ang = (1.0 - easeInOutCubic(pPag)) * PI;
        paginasAtivas.push({ p: pPag, sheetIdx: sheetIdx, rev: true, elev: sin(ang) });
      }
    }
  }

  let tipoEsqStatic = (topoEsquerda === -1) ? "guarda_esq" : FACES_ESQUERDA[topoEsquerda];
  let tipoDirStatic = (topoDireita === 10) ? "foto" : FACES_DIREITA[topoDireita];
  let fatorAberto = constrain(-cosCapa * 2.0, 0, 1);

  if (cosCapa < 0.98) desenharBaseDireitaDetalhada(t, tipoDirStatic, fatorAberto);
  if (cosCapa < 0) {
    desenharCapaEsquerdaDetalhada(abs(cosCapa), t, tipoEsqStatic, fatorAberto);
    stroke(128, 98, 66, 130);
    strokeWeight(1.5);
    line(0, -LIVRO_H / 2 + 12, 0, LIVRO_H / 2 - 12);
    noStroke();
  }

  paginasAtivas.sort((a, b) => a.elev - b.elev);
  for (let pg of paginasAtivas) {
    desenharPaginaVirandoCurva3D(pg.p, pg.sheetIdx, pg.rev, t);
  }

  if (cosCapa >= 0) {
    push();
    translate((LIVRO_W / 2) * cosCapa, 0);
    scale(max(0.03, cosCapa), 1.0);

    let olhosEstado = [1, 1, 1, 1, 1, 1, 1, 1];
    let respiroFinal = 0.0;
    let peloCalmo = 0.15;
    if (estaFechando && t > 67.1) {
      let ts = t - 67.1;
      let somaAb = 0;
      for (let i = 0; i < 8; i++) {
        olhosEstado[i] = calcularAberturaSono(ts, i);
        somaAb += olhosEstado[i];
      }
      let mediaAb = somaAb / 8.0;
      peloCalmo = 0.15 * mediaAb;
      respiroFinal = max(0, sin(ts * 2.1) * 0.035 * (1.0 - mediaAb));
    }

    let fivelasEstado = 1.0;
    if (estaFechando && t > 71.5) {
      let pTranca = easeInOutCubic(constrain((t - 71.5) / 1.0, 0, 1));
      fivelasEstado = 1.0 - pTranca;
      if (pTranca >= 0.98 && !trancouFivelas) {
        trancouFivelas = true;
        gerarExplosaoFivelas(VIRTUAL_W * 0.5 + 132, spineY + POS_Y_FIVELAS[0], 14);
        gerarExplosaoFivelas(VIRTUAL_W * 0.5 + 132, spineY + POS_Y_FIVELAS[1], 14);
      }
    }

    if (cosCapa > 0.96) {
      desenharMaxilarInferior3D(t, 1.0, respiroFinal);
      if (fivelasEstado > 0.2) desenharDuasFivelasLaterais3D(t, 1.0, respiroFinal, 0.0, fivelasEstado);
    }
    desenharBocaTresBordas3D(t, 1.0, respiroFinal, 0.0);
    desenharMaxilarSuperior3D(t, 1.0, respiroFinal, peloCalmo, olhosEstado, 0.0, 0.0, 0.0, 1.0);
    if (cosCapa > 0.96 && fivelasEstado <= 0.2) {
      desenharDuasFivelasLaterais3D(t, 1.0, respiroFinal, 0.0, fivelasEstado);
    }
    pop();
  }

  pop();
}

// =========================================================================
// MOTOR UNIFICADO DE LAYOUTS DE PÁGINAS EM COORDENADAS UV
// =========================================================================
function desenharConteudoPaginaUV(tipo, mapPt, t) {
  function quadUV(u0, v0, u1, v1, steps = 5) {
    beginShape();
    for (let i = 0; i <= steps; i++) { let p = mapPt(lerp(u0, u1, i / steps), v0); vertex(p.x, p.y); }
    for (let i = steps; i >= 0; i--) { let p = mapPt(lerp(u0, u1, i / steps), v1); vertex(p.x, p.y); }
    endShape(CLOSE);
  }
  function linhaUV(u0, v0, u1, v1, steps = 6) {
    beginShape();
    for (let i = 0; i <= steps; i++) { let f = i / steps, p = mapPt(lerp(u0, u1, f), lerp(v0, v1, f)); vertex(p.x, p.y); }
    endShape();
  }
  function circUV(uc, vc, ru, rv, segs = 18) {
    beginShape();
    for (let i = 0; i < segs; i++) { let a = (i / segs) * TWO_PI, p = mapPt(uc + cos(a) * ru, vc + sin(a) * rv); vertex(p.x, p.y); }
    endShape(CLOSE);
  }
  function caligrafiaUV(uIni, uFim, v, seed) {
    beginShape();
    for (let i = 0; i <= 9; i++) {
      let u = lerp(uIni, uFim, i / 9), p = mapPt(u, v + sin(i * 1.6 + seed * 11.3) * 0.0042);
      vertex(p.x, p.y);
    }
    endShape();
  }

  noFill(); stroke(165, 45, 38, 155); strokeWeight(1.3);
  quadUV(0.07, 0.045, 0.93, 0.955, 8);

  if (tipo === "guarda_esq") {
    stroke(185, 140, 58, 175); strokeWeight(1.2); quadUV(0.11, 0.075, 0.89, 0.925, 8);
    noStroke(); fill(150, 36, 34, 180);
    let d1 = mapPt(0.50, 0.34), d2 = mapPt(0.68, 0.50), d3 = mapPt(0.50, 0.66), d4 = mapPt(0.32, 0.50);
    beginShape(); vertex(d1.x, d1.y); vertex(d2.x, d2.y); vertex(d3.x, d3.y); vertex(d4.x, d4.y); endShape(CLOSE);
    noFill(); stroke(215, 172, 65, 220); strokeWeight(1.8); circUV(0.50, 0.50, 0.11, 0.085, 18);
    stroke(95, 65, 40, 150); strokeWeight(1.5); caligrafiaUV(0.26, 0.74, 0.22, 1); caligrafiaUV(0.32, 0.68, 0.78, 2);
  } else if (tipo === "final_esq") {
    noStroke(); fill(155, 35, 32); quadUV(0.65, 0.09, 0.85, 0.245, 4);
    noFill(); stroke(215, 175, 65); strokeWeight(1.8); quadUV(0.665, 0.10, 0.835, 0.235, 4);
    strokeWeight(3.0); linhaUV(0.79, 0.13, 0.79, 0.205, 3); linhaUV(0.71, 0.13, 0.71, 0.205, 3); linhaUV(0.79, 0.168, 0.71, 0.168, 3);
    stroke(75, 50, 32, 185); strokeWeight(1.8);
    for (let v = 0.11; v <= 0.65; v += 0.046) caligrafiaUV(0.14, v < 0.265 ? 0.60 : 0.85, v, v * 40);
    noFill(); stroke(175, 130, 50, 205); strokeWeight(1.4);
    circUV(0.52, 0.81, 0.11, 0.085, 18); circUV(0.52, 0.81, 0.08, 0.062, 16);
    for (let k = 0; k < 3; k++) {
      let a = t * 0.3 + (k * PI) / 3;
      linhaUV(0.52 + cos(a) * 0.08, 0.81 + sin(a) * 0.062, 0.52 - cos(a) * 0.08, 0.81 - sin(a) * 0.062, 3);
    }
  } else if (tipo === 0) {
    noStroke(); fill(158, 38, 34, 185); quadUV(0.14, 0.10, 0.34, 0.25, 4);
    noFill(); stroke(215, 175, 65, 200); strokeWeight(1.4); quadUV(0.155, 0.112, 0.325, 0.238, 4);
    stroke(75, 50, 32, 175); strokeWeight(1.7);
    for (let v = 0.12; v <= 0.87; v += 0.055) caligrafiaUV(v < 0.27 ? 0.39 : 0.14, 0.86, v, v * 33 + 1);
  } else if (tipo === 1) {
    stroke(75, 50, 32, 170); strokeWeight(1.6);
    for (let v = 0.11; v <= 0.28; v += 0.055) caligrafiaUV(0.15, 0.85, v, v * 29 + 5);
    noFill(); stroke(175, 130, 50, 200); strokeWeight(1.4); quadUV(0.17, 0.33, 0.83, 0.62, 6);
    fill(205, 162, 58, 175); noStroke();
    circUV(0.32, 0.475, 0.065, 0.05, 14); circUV(0.50, 0.475, 0.085, 0.065, 16); circUV(0.68, 0.475, 0.065, 0.05, 14);
    fill(238, 222, 185); circUV(0.345, 0.47, 0.055, 0.042, 12); circUV(0.655, 0.47, 0.055, 0.042, 12);
    noFill(); stroke(75, 50, 32, 170); strokeWeight(1.6);
    for (let v = 0.68; v <= 0.88; v += 0.055) caligrafiaUV(0.15, 0.85, v, v * 31 + 9);
  } else if (tipo === 2) {
    stroke(180, 135, 55, 195); strokeWeight(1.4); linhaUV(0.50, 0.17, 0.50, 0.88, 6); linhaUV(0.16, 0.13, 0.84, 0.13, 6);
    stroke(75, 50, 32, 170); strokeWeight(1.5);
    for (let v = 0.20; v <= 0.86; v += 0.055) { caligrafiaUV(0.14, 0.45, v, v * 25 + 2); caligrafiaUV(0.55, 0.86, v, v * 27 + 7); }
  } else if (tipo === 3) {
    noFill(); stroke(165, 45, 38, 175); strokeWeight(1.3); quadUV(0.20, 0.10, 0.80, 0.46, 6);
    fill(145, 52, 46, 170); noStroke(); circUV(0.50, 0.34, 0.13, 0.095, 16); quadUV(0.45, 0.16, 0.55, 0.26, 3);
    noFill(); stroke(195, 148, 52, 210); strokeWeight(1.6); circUV(0.50, 0.34, 0.13, 0.095, 16);
    stroke(75, 50, 32, 175); strokeWeight(1.6);
    for (let v = 0.53; v <= 0.88; v += 0.055) caligrafiaUV(0.15, 0.85, v, v * 35 + 4);
  } else if (tipo === 4) {
    noFill(); stroke(175, 128, 48, 210); strokeWeight(1.5);
    circUV(0.50, 0.29, 0.20, 0.155, 20); circUV(0.50, 0.29, 0.15, 0.115, 18);
    let ptsA = [], ptsB = [];
    for (let k = 0; k < 3; k++) {
      let a1 = -HALF_PI + (k * TWO_PI) / 3, a2 = HALF_PI + (k * TWO_PI) / 3;
      ptsA.push(mapPt(0.50 + cos(a1) * 0.15, 0.29 + sin(a1) * 0.115));
      ptsB.push(mapPt(0.50 + cos(a2) * 0.15, 0.29 + sin(a2) * 0.115));
    }
    beginShape(); for (let p of ptsA) vertex(p.x, p.y); endShape(CLOSE);
    beginShape(); for (let p of ptsB) vertex(p.x, p.y); endShape(CLOSE);
    stroke(75, 50, 32, 175); strokeWeight(1.6);
    for (let v = 0.50; v <= 0.88; v += 0.055) caligrafiaUV(0.15, 0.85, v, v * 39 + 6);
  } else if (tipo === 5) {
    stroke(75, 50, 32, 170); strokeWeight(1.6);
    for (let v = 0.11; v <= 0.28; v += 0.055) caligrafiaUV(0.15, 0.85, v, v * 21 + 3);
    noFill(); stroke(155, 38, 34, 195); strokeWeight(1.6);
    beginShape();
    for (let i = 0; i <= 10; i++) { let f = i / 10, p = mapPt(lerp(0.20, 0.80, f), 0.49 - sin(f * PI) * 0.11); vertex(p.x, p.y); }
    for (let i = 10; i >= 0; i--) { let f = i / 10, p = mapPt(lerp(0.20, 0.80, f), 0.49 + sin(f * PI) * 0.11); vertex(p.x, p.y); }
    endShape(CLOSE);
    fill(185, 132, 46, 190); noStroke(); circUV(0.50, 0.49, 0.095, 0.075, 16);
    fill(52, 28, 18); circUV(0.50, 0.49, 0.032, 0.062, 12);
    noFill(); stroke(75, 50, 32, 170); strokeWeight(1.6);
    for (let v = 0.67; v <= 0.88; v += 0.055) caligrafiaUV(0.15, 0.85, v, v * 23 + 8);
  } else if (tipo === 6) {
    noFill(); stroke(175, 130, 50, 175); strokeWeight(1.2);
    quadUV(0.15, 0.10, 0.85, 0.60, 6); linhaUV(0.15, 0.35, 0.85, 0.35, 6); linhaUV(0.50, 0.10, 0.50, 0.60, 6);
    stroke(155, 42, 36, 175); strokeWeight(1.4);
    linhaUV(0.24, 0.50, 0.42, 0.24, 4); linhaUV(0.42, 0.24, 0.66, 0.38, 4); linhaUV(0.66, 0.38, 0.77, 0.18, 4);
    fill(205, 158, 52); noStroke();
    circUV(0.24, 0.50, 0.025, 0.02, 10); circUV(0.42, 0.24, 0.028, 0.022, 10);
    circUV(0.66, 0.38, 0.025, 0.02, 10); circUV(0.77, 0.18, 0.028, 0.022, 10);
    noFill(); stroke(75, 50, 32, 170); strokeWeight(1.6);
    for (let v = 0.67; v <= 0.88; v += 0.055) caligrafiaUV(0.15, 0.85, v, v * 37 + 11);
  } else {
    stroke(75, 50, 32, 175); strokeWeight(1.6);
    for (let v = 0.11; v <= 0.72; v += 0.052) caligrafiaUV(0.15, 0.85, v, v * 41 + 13);
    for (let v = 0.77; v <= 0.88; v += 0.052) caligrafiaUV(0.15, 0.55, v, v * 43 + 15);
    noStroke(); fill(158, 32, 34, 215); circUV(0.74, 0.82, 0.085, 0.066, 16);
    noFill(); stroke(220, 178, 72, 220); strokeWeight(1.4); circUV(0.74, 0.82, 0.055, 0.043, 14);
  }
  noStroke();
}

function desenharCapaEsquerdaDetalhada(fatorLargura, t, tipoPaginaEsq, fatorDentes) {
  let w = LIVRO_W * fatorLargura, h2 = LIVRO_H / 2;
  let pw = (LIVRO_W - 18) * fatorLargura, ph = LIVRO_H - 24;

  push();
  noStroke();
  for (let i = 0; i < 16; i++) {
    fill(48, 28, 18);
    desenharCerdaTarantula(-w + 2, map(i, 0, 15, -h2 + 14, h2 - 14), -11 * fatorLargura, 10, 0.12);
  }
  for (let i = 0; i < 10; i++) {
    let px = map(i, 0, 9, -w + 16 * fatorLargura, -18 * fatorLargura);
    fill(48, 28, 18); ellipse(px, -h2 - 2, 12 * fatorLargura, 9); ellipse(px, h2 + 2, 12 * fatorLargura, 9);
  }
  if (fatorDentes > 0.05) {
    for (let i = 0; i < 12; i++) {
      let py = map(i, 0, 11, -h2 + 18, h2 - 18), m = sin(t * VEL_DENTES_ABERTO + i * 0.8) * AMP_DENTES_ABERTO;
      fill(238, 228, 202);
      triangle(-w, py - 5, -w - (12 + m) * fatorLargura * fatorDentes, py + cos(t * VEL_DENTES_ABERTO + i) * 1.5, -w, py + 5);
    }
    for (let i = 0; i < 7; i++) {
      let px = map(i, 0, 6, -w + 20 * fatorLargura, -25 * fatorLargura), m = sin(t * VEL_DENTES_ABERTO + i * 1.1) * AMP_DENTES_ABERTO;
      fill(238, 228, 202);
      triangle(px - 4, -h2, px + m * 0.4, -h2 - (11 + m) * fatorDentes, px + 4, -h2);
      triangle(px - 4,  h2, px - m * 0.4,  h2 + (11 + m) * fatorDentes, px + 4,  h2);
    }
  }

  fill(32, 18, 12); stroke(20, 11, 7); strokeWeight(2); rectMode(CORNER);
  rect(-w, -h2, w, LIVRO_H, 14, 0, 0, 14);
  noStroke();
  fill(195, 170, 125); rect(-pw - 4, -ph / 2 + 3, pw + 4, ph, 6, 0, 0, 6);
  fill(238, 222, 185); rect(-pw, -ph / 2, pw, ph, 6, 0, 0, 6);
  fill(185, 155, 115, 110); rect(-22 * fatorLargura, -ph / 2, 22 * fatorLargura, ph);

  if (fatorLargura > 0.18) {
    let mapPtEsq = (u, v) => ({ x: -u * pw, y: -ph * 0.5 + v * ph });
    desenharConteudoPaginaUV(tipoPaginaEsq, mapPtEsq, t);
  }
  pop();
}

function desenharBaseDireitaDetalhada(t, tipoPaginaDir, fatorDentes) {
  let h2 = LIVRO_H / 2, pw = LIVRO_W - 18, ph = LIVRO_H - 24;

  noStroke();
  for (let i = 0; i < 16; i++) {
    fill(48, 28, 18);
    desenharCerdaTarantula(LIVRO_W - 2, map(i, 0, 15, -h2 + 14, h2 - 14), 11, 10, -0.12);
  }
  for (let i = 0; i < 10; i++) {
    let px = map(i, 0, 9, 18, LIVRO_W - 16);
    fill(48, 28, 18); ellipse(px, -h2 - 2, 12, 9); ellipse(px, h2 + 2, 12, 9);
  }
  if (fatorDentes > 0.05) {
    for (let i = 0; i < 12; i++) {
      let py = map(i, 0, 11, -h2 + 18, h2 - 18), m = sin(t * VEL_DENTES_ABERTO + i * 0.8 + 1.5) * AMP_DENTES_ABERTO;
      fill(238, 228, 202);
      triangle(LIVRO_W, py - 5, LIVRO_W + (12 + m) * fatorDentes, py + cos(t * VEL_DENTES_ABERTO + i) * 1.5, LIVRO_W, py + 5);
    }
    for (let i = 0; i < 7; i++) {
      let px = map(i, 0, 6, 25, LIVRO_W - 20), m = sin(t * VEL_DENTES_ABERTO + i * 1.1 + 2.0) * AMP_DENTES_ABERTO;
      fill(238, 228, 202);
      triangle(px - 4, -h2, px + m * 0.4, -h2 - (11 + m) * fatorDentes, px + 4, -h2);
      triangle(px - 4,  h2, px - m * 0.4,  h2 + (11 + m) * fatorDentes, px + 4,  h2);
    }
  }

  for (let byFiv of POS_Y_FIVELAS) {
    fill(34, 16, 10); rectMode(CORNER); rect(LIVRO_W - 2, byFiv - 11, 24, 22, 3);
    fill(210, 165, 68); rect(LIVRO_W + 14, byFiv - 13, 14, 26, 3);
  }

  fill(32, 18, 12); stroke(20, 11, 7); strokeWeight(2); rectMode(CORNER);
  rect(0, -h2, LIVRO_W, LIVRO_H, 0, 14, 14, 0);

  noStroke(); fill(195, 170, 125); rect(4, -ph / 2 + 4, pw + 6, ph, 0, 6, 6, 0);
  stroke(150, 125, 85); strokeWeight(1);
  for (let s = 1; s <= 5; s++) line(pw + s, -ph / 2 + 4, pw + s, ph / 2 + 2);

  noStroke(); fill(242, 226, 190); rect(0, -ph / 2, pw, ph, 0, 6, 6, 0);
  fill(185, 155, 115, 110); rect(0, -ph / 2, 22, ph);

  if (tipoPaginaDir !== "foto") {
    let mapPtDir = (u, v) => ({ x: u * pw, y: -ph * 0.5 + v * ph });
    desenharConteudoPaginaUV(tipoPaginaDir, mapPtDir, t);
  } else {
    noFill(); stroke(165, 45, 38, 155); strokeWeight(1.3);
    rect(16, -ph / 2 + 14, pw - 32, ph - 28, 4);

    let fotoX = 28, fotoY = -ph / 2 + 28, fotoW = pw - 56, fotoH = 195;
    noStroke(); fill(90, 65, 40, 130); rect(fotoX - 4, fotoY - 2, fotoW + 8, fotoH + 8, 6);

    let ctx = drawingContext;
    ctx.save(); ctx.beginPath(); ctx.rect(fotoX, fotoY, fotoW, fotoH); ctx.clip();
    desenharFundoSalaoComunalFoto(fotoX, fotoY, fotoW, fotoH, t);
    desenharTrioDeOuroCoreografiaCompleta(fotoX, fotoY, fotoW, fotoH, t);
    atualizarDesenharFaiscasFoto();
    for (let c = 0; c < 12; c++) {
      let cxF = fotoX + 12 + ((c * 31 + frameCount * 0.35) % (fotoW - 24));
      let cyF = fotoY + fotoH - ((c * 23 + frameCount * 0.6) % fotoH);
      noStroke(); fill(255, 235, 140, 175);
      ellipse(cxF, cyF, 1.8 + sin(t * 5 + c) * 1.2);
    }
    ctx.restore();

    noFill(); stroke(185, 138, 45); strokeWeight(5.5); rect(fotoX, fotoY, fotoW, fotoH, 4);
    stroke(248, 220, 130); strokeWeight(1.5); rect(fotoX + 2, fotoY + 2, fotoW - 4, fotoH - 4, 3);
    noStroke(); fill(225, 180, 70);
    ellipse(fotoX, fotoY, 10, 10); ellipse(fotoX + fotoW, fotoY, 10, 10);
    ellipse(fotoX, fotoY + fotoH, 10, 10); ellipse(fotoX + fotoW, fotoY + fotoH, 10, 10);

    stroke(75, 50, 32, 185); strokeWeight(1.8); noFill();
    for (let ly = fotoY + fotoH + 18; ly < ph / 2 - 22; ly += 12) {
      beginShape(); for (let lx = 32; lx < pw - 32; lx += 14) vertex(lx, ly + sin(lx * 0.3 + ly) * 1.1); endShape();
    }
  }
}

// =========================================================================
// CENÁRIO DO SALÃO COMUNAL DENTRO DA FOTOGRAFIA
// =========================================================================
function desenharFundoSalaoComunalFoto(fx, fy, fw, fh, t) {
  let paredeH = 148;
  noStroke(); fill(56, 20, 24); rect(fx, fy, fw, paredeH);
  stroke(40, 12, 16, 130); strokeWeight(1);
  for (let y = fy + 14; y < fy + paredeH; y += 22) {
    line(fx, y, fx + fw, y);
    let off = (floor((y - fy) / 22) % 2) * 24;
    for (let x = fx + off; x < fx + fw; x += 48) line(x, y, x, min(y + 22, fy + paredeH));
  }
  noStroke();
  fill(34, 18, 12); rect(fx, fy + paredeH - 5, fw, 6);
  fill(52, 30, 20); rect(fx, fy + paredeH, fw, fh - paredeH);
  stroke(35, 18, 12, 160); strokeWeight(1.2);
  for (let y = fy + paredeH + 10; y < fy + fh; y += 11) line(fx, y, fx + fw, y);
  noStroke();

  fill(128, 24, 28); rect(fx + 14, fy + paredeH + 12, fw - 28, 28, 4);
  noFill(); stroke(215, 170, 55, 190); strokeWeight(1.5); rect(fx + 18, fy + paredeH + 15, fw - 36, 22, 3);
  noStroke();

  fill(135, 24, 28); rect(fx + 12, fy, 34, 86); triangle(fx + 12, fy + 86, fx + 46, fy + 86, fx + 29, fy + 102);
  stroke(215, 170, 55); strokeWeight(1.5); line(fx + 15, fy, fx + 15, fy + 85); line(fx + 43, fy, fx + 43, fy + 85);
  noStroke();

  fill(74, 62, 56); rect(fx + 56, fy + 68, 60, 80, 3);
  fill(88, 76, 68); rect(fx + 52, fy + 64, 68, 7, 2);
  fill(22, 12, 12); arc(fx + 86, fy + 148, 38, 54, PI, TWO_PI);

  let oscFogo = sin(t * 10.5) * 3;
  fill(255, 120, 25, 185); ellipse(fx + 86, fy + 134, 30 + oscFogo, 28);
  fill(255, 215, 70); triangle(fx + 77, fy + 147, fx + 95, fy + 147, fx + 86 + oscFogo * 0.5, fy + 123);
  fill(255, 150, 45, 42 + sin(t * 10.5) * 10); ellipse(fx + 86, fy + 162, 74, 24);

  fill(28, 16, 14); rect(fx + fw - 52, fy + 14, 38, 72, 19, 19, 0, 0);
  fill(14, 22, 46); rect(fx + fw - 49, fy + 17, 32, 66, 16, 16, 0, 0);
  fill(250, 244, 205); ellipse(fx + fw - 31, fy + 36, 13, 13);
  fill(14, 22, 46); ellipse(fx + fw - 35, fy + 33, 11, 11);
  fill(255, 255, 220, 180 + sin(t * 5) * 60);
  ellipse(fx + fw - 41, fy + 50, 2.5, 2.5); ellipse(fx + fw - 25, fy + 60, 2.0, 2.0);
  stroke(28, 16, 14); strokeWeight(2);
  line(fx + fw - 33, fy + 16, fx + fw - 33, fy + 84); line(fx + fw - 49, fy + 52, fx + fw - 17, fy + 52);
  noStroke();

  let pulsoLuz = sin(t * 3.0) * 8;
  fill(255, 190, 75, 28); ellipse(fx + fw * 0.5, fy + fh * 0.62, 145 + pulsoLuz, 130 + pulsoLuz);
}

// =========================================================================
// COREOGRAFIA DO TRIO: ENTRADA -> ABRAÇO -> HERMIONE ANDA E CHAMA -> SAÍDA
// =========================================================================
function desenharTrioDeOuroCoreografiaCompleta(fx, fy, fw, fh, t) {
  let centroX = fx + fw * 0.5, chaoY = fy + 176;
  let tCena = t - 32.5;
  if (tCena < 0) return;

  let pEntra = easeInOutCubic(constrain(tCena / 2.6, 0, 1));
  let pAprox = easeInOutCubic(constrain((tCena - 2.6) / 1.4, 0, 1));
  let pSolta = easeInOutCubic(constrain((tCena - 7.6) / 1.2, 0, 1));
  let forcaAbraco = pAprox * (1.0 - pSolta);

  let pTchauHerm = easeInOutCubic(constrain((tCena - 8.8) / 0.45, 0, 1)) * (1.0 - easeInOutCubic(constrain((tCena - 10.2) / 0.4, 0, 1)));
  let pOlharHerm = easeInOutCubic(constrain((tCena - 12.6) / 0.4, 0, 1)) * (1.0 - easeInOutCubic(constrain((tCena - 14.5) / 0.4, 0, 1)));
  let pTchauHR = easeInOutCubic(constrain((tCena - 14.9) / 0.45, 0, 1)) * (1.0 - easeInOutCubic(constrain((tCena - 17.15) / 0.45, 0, 1)));

  let hermModo = "frente", hermEscala = 1.0, hermX = lerp(140, 52, pEntra), hermAmp = 1.0, hermChamando = false;
  if (tCena >= 10.6) {
    if (tCena < 10.8) {
      hermModo = "frente"; hermEscala = lerp(1.0, 0.25, (tCena - 10.6) / 0.2);
    } else if (tCena < 12.2) {
      hermModo = "andando";
      let pBorda = easeInOutCubic(constrain((tCena - 10.8) / 1.4, 0, 1));
      hermEscala = (tCena < 11.0) ? lerp(0.25, 1.0, (tCena - 10.8) / 0.2) : 1.0;
      hermX = lerp(52, 70, pBorda);
      hermAmp = sin(pBorda * PI);
    } else if (tCena < 15.2) {
      hermModo = "chamando"; hermX = 70;
      if (tCena < 12.55) {
        hermEscala = lerp(1.0, -1.0, easeInOutCubic((tCena - 12.2) / 0.35));
        if (abs(hermEscala) < 0.12) hermEscala = hermEscala >= 0 ? 0.12 : -0.12;
      } else { hermEscala = -1.0; hermChamando = true; }
    } else if (tCena < 15.55) {
      hermModo = "chamando"; hermX = 70;
      hermEscala = lerp(-1.0, 1.0, easeInOutCubic((tCena - 15.2) / 0.35));
      if (abs(hermEscala) < 0.12) hermEscala = hermEscala >= 0 ? 0.12 : -0.12;
    } else if (tCena < 18.2) {
      hermModo = "andando";
      let pSai = constrain((tCena - 15.55) / 2.65, 0, 1);
      hermX = lerp(70, 136, pSai);
      hermAmp = constrain((tCena - 15.55) / 0.35, 0.3, 1.0);
      hermEscala = 1.0;
    } else {
      hermModo = "saiu";
    }
  }

  let harState = calcularEstadoFugaSuave(tCena, 17.65, 0.45, 3.45, 0, 152);
  let ronState = calcularEstadoFugaSuave(tCena, 18.15, 0.45, 4.15, -52, 158);

  if (hermModo === "andando" && tCena > 15.55 && hermX > 78 && hermX < 112 && frameCount % 5 === 0) gerarFaiscaBordaFoto(fx + fw - 4, chaoY - random(25, 95));
  if (harState.correndo && harState.x > 74 && harState.x < 112 && frameCount % 4 === 0) gerarFaiscaBordaFoto(fx + fw - 4, chaoY - random(25, 95));
  if (ronState.correndo && ronState.x > 74 && ronState.x < 112 && frameCount % 4 === 0) gerarFaiscaBordaFoto(fx + fw - 4, chaoY - random(25, 95));
  if (hermModo === "saiu" && harState.saiu && ronState.saiu) return;

  let andandoEntra = sin(pEntra * PI);
  let fatorPasso = max(andandoEntra, max(sin(pAprox * PI) * 0.7, sin(pSolta * PI) * 0.7));

  let harryX = lerp(-125, 0, pEntra), ronyX = lerp(-170, -52, pEntra), hermioneX = hermX;
  let aperto = (tCena >= 4.0 && tCena <= 7.6) ? sin((tCena - 4.0) * 5.0) * 2.0 * forcaAbraco : 0;
  ronyX = lerp(lerp(ronyX, -31 + aperto, forcaAbraco), -52, pSolta);
  if (tCena < 10.6) hermioneX = lerp(lerp(hermioneX, 31 - aperto, forcaAbraco), 52, pSolta);

  let puloTchauHR = -abs(sin(t * 5.2)) * 2.0 * pTchauHR, puloTchauHerm = -abs(sin(t * 5.2)) * 1.8 * pTchauHerm;
  let respiro = sin(t * 3.2) * 1.2;
  let balancoGrupo = sin((tCena - 4.0) * VEL_BALANCO_ABRACO) * AMP_BALANCO_ABRACO * forcaAbraco;
  let puloAbraco = -abs(sin((tCena - 4.0) * VEL_BALANCO_ABRACO)) * 2.5 * forcaAbraco;

  let ronyY = -abs(sin(t * VEL_PASSOS_TRIO)) * 5.5 * fatorPasso + puloTchauHR + respiro * 0.8;
  let harryY = 1 - abs(sin(t * VEL_PASSOS_TRIO + 1.1)) * 5.5 * andandoEntra + puloTchauHR * 0.9 + respiro;
  let hermioneY = 2 - abs(sin(t * VEL_PASSOS_TRIO + 2.2)) * 5.5 * fatorPasso + puloTchauHerm + respiro * 1.1;

  let rotRony = sin(t * VEL_PASSOS_TRIO) * 0.05 * fatorPasso + forcaAbraco * 0.09 + sin(t * 5.2) * 0.025 * pTchauHR;
  let rotHerm = sin(t * VEL_PASSOS_TRIO + 2.0) * 0.05 * fatorPasso - forcaAbraco * 0.10 - sin(t * 5.2) * 0.025 * pTchauHerm;
  let rotHarry = sin(t * VEL_PASSOS_TRIO + 1.0) * 0.04 * andandoEntra + sin(t * 4.8) * 0.03 * pTchauHR;

  let olhoFeliz = (tCena > 4.5 && tCena < 7.1) ? 1.0 : 0.0;
  let swingWalk = sin(t * VEL_PASSOS_TRIO) * 10 * fatorPasso;

  push();
  translate(centroX, chaoY + puloAbraco);
  rotate(balancoGrupo);

  if (!harState.emPerfil && !harState.saiu) {
    desenharBracosHarryAtras(harryX, harryY, ronyX, ronyY, hermioneX, hermioneY, forcaAbraco, pTchauHR, swingWalk, harState.escalaVirada);
  }
  if (!ronState.emPerfil && !ronState.saiu) {
    push(); translate(ronyX, ronyY); scale(ronState.escalaVirada, 1);
    desenharBracoArticulado(14, -68, 17, -49, 15 - swingWalk * 0.5, -31, color(248, 204, 176), false);
    pop();
  }
  if (hermModo === "frente") {
    push(); translate(hermioneX, hermioneY); scale(hermEscala, 1);
    desenharBracoArticulado(-14, -64, -17, -46, -15 + swingWalk * 0.5, -29, color(248, 205, 178), false);
    pop();
  }

  if (!ronState.saiu) {
    if (!ronState.emPerfil) {
      push(); translate(ronyX, ronyY); scale(ronState.escalaVirada, 1);
      fill(20, 8, 8, 95); noStroke(); ellipse(0, 2, 28, 7);
      desenharPernasFrente(t * VEL_PASSOS_TRIO, fatorPasso, false);
      push(); translate(0, -32); rotate(rotRony);
      desenharTroncoUniformeHogwarts(36, 48);
      push(); translate(1, -59); rotate(forcaAbraco * 0.13 + pOlharHerm * 0.08 + sin(t * 5.2) * 0.05 * pTchauHR);
      desenharCabecaRony(t, olhoFeliz, pOlharHerm);
      pop(); pop(); pop();
    } else {
      desenharPersonagemCorrendoPerfil("rony", ronState.x, 0, t, 2.2, ronState.escalaVirada, ronState.ampCorrida);
    }
  }

  if (hermModo === "frente") {
    push(); translate(hermioneX, hermioneY); scale(hermEscala, 1);
    fill(20, 8, 8, 95); noStroke(); ellipse(0, 2, 26, 7);
    desenharPernasFrente(t * VEL_PASSOS_TRIO + 2.2, fatorPasso, true);
    push(); translate(0, -31); rotate(rotHerm);
    desenharCabeloTraseiroHermione();
    desenharTroncoUniformeHogwarts(34, 45);
    push(); translate(-1, -55); rotate(-forcaAbraco * 0.15 - sin(t * 5.2) * 0.05 * pTchauHerm);
    desenharCabecaHermione(t, olhoFeliz, 0.0);
    pop(); pop(); pop();
  } else if (hermModo === "andando") {
    desenharPersonagemAndandoPerfil("hermione", hermX, 0, t, 0.0, hermEscala, hermAmp);
  } else if (hermModo === "chamando") {
    desenharHermioneChamandoNaBorda(hermX, 0, t, hermEscala, hermChamando);
  }

  if (forcaAbraco > 0.25 && !harState.emPerfil) {
    let alfa = constrain((forcaAbraco - 0.25) / 0.35, 0, 1);
    fill(244, 198, 168, 255 * alfa); stroke(185, 138, 110, 230 * alfa); strokeWeight(1.0);
    ellipse(ronyX - 16 + aperto * 0.3, -72 + ronyY, 8.5, 10);
    ellipse(hermioneX + 16 - aperto * 0.3, -68 + hermioneY, 8.5, 10);
    noStroke();
  }

  if (!harState.saiu) {
    if (!harState.emPerfil) {
      push(); translate(harryX, harryY); scale(harState.escalaVirada, 1);
      fill(20, 8, 8, 95); noStroke(); ellipse(0, 2, 28, 7);
      desenharPernasFrente(t * VEL_PASSOS_TRIO + 1.1, andandoEntra, false);
      push(); translate(0, -32); rotate(rotHarry);
      desenharTroncoUniformeHogwarts(38, 46);
      push(); translate(0, -56); rotate(sin(t * 3.8) * 0.04 * forcaAbraco + pOlharHerm * 0.08 + sin(t * 4.8) * 0.05 * pTchauHR);
      desenharCabecaHarry(t, olhoFeliz, pOlharHerm);
      pop(); pop(); pop();
    } else {
      desenharPersonagemCorrendoPerfil("harry", harState.x, 0, t, 1.1, harState.escalaVirada, harState.ampCorrida);
    }
  }

  if (!ronState.emPerfil && !ronState.saiu) {
    let shX = ronyX - 15 * ronState.escalaVirada, shY = -72 + ronyY;
    let wave = sin(t * VEL_TCHAU_CAMERA) * 0.42;
    let elX = lerp(lerp(shX - 4, ronyX - 10, forcaAbraco), shX - 5, pTchauHR);
    let elY = lerp(lerp(shY + 16, -50 + ronyY, forcaAbraco), shY - 11, pTchauHR);
    let hdX = lerp(lerp(shX - 2 + swingWalk * 0.8, harryX - 5 + aperto, forcaAbraco), shX - 5 + sin(wave) * 18, pTchauHR);
    let hdY = lerp(lerp(shY + 31, -52 + harryY, forcaAbraco), shY - 11 - cos(wave) * 18, pTchauHR);
    desenharBracoArticulado(shX, shY, elX, elY, hdX, hdY, color(248, 204, 176), pTchauHR > 0.3);
  }
  if (hermModo === "frente") {
    let shX = hermioneX + 14 * hermEscala, shY = -68 + hermioneY;
    let wave = sin(t * VEL_TCHAU_CAMERA * 1.02 + 0.5) * 0.44;
    let elX = lerp(lerp(shX + 4, hermioneX + 9, forcaAbraco), shX + 5, pTchauHerm);
    let elY = lerp(lerp(shY + 15, -48 + hermioneY, forcaAbraco), shY - 10, pTchauHerm);
    let hdX = lerp(lerp(shX + 2 - swingWalk * 0.8, harryX + 4 - aperto, forcaAbraco), shX + 5 + sin(wave) * 17, pTchauHerm);
    let hdY = lerp(lerp(shY + 29, -44 + harryY, forcaAbraco), shY - 10 - cos(wave) * 17, pTchauHerm);
    desenharBracoArticulado(shX, shY, elX, elY, hdX, hdY, color(248, 205, 178), pTchauHerm > 0.25);
  }
  if (pTchauHR > 0.02 && !harState.emPerfil && !harState.saiu) {
    let shX = harryX + 15, shY = -70 + harryY, wave = sin(t * VEL_TCHAU_CAMERA * 1.05 + 0.7) * 0.36;
    let elX = lerp(shX + 4, shX + 7, pTchauHR), elY = lerp(shY + 15, shY - 10, pTchauHR);
    desenharBracoArticulado(shX, shY, elX, elY, lerp(shX + 3, elX + sin(wave) * 17, pTchauHR), lerp(shY + 30, elY - cos(wave) * 17, pTchauHR), color(244, 198, 168), true);
  }
  pop();
}

function calcularEstadoFugaSuave(tCena, tInicio, durVirada, durCorrida, xIni, xFim) {
  if (tCena < tInicio) return { emPerfil: false, correndo: false, saiu: false, escalaVirada: 1.0, x: xIni, ampCorrida: 0 };
  let pTurn = constrain((tCena - tInicio) / durVirada, 0, 1);
  if (pTurn < 0.5) return { emPerfil: false, correndo: false, saiu: false, escalaVirada: lerp(1.0, 0.25, pTurn * 2), x: xIni, ampCorrida: 0 };
  let tRun = tCena - (tInicio + durVirada * 0.5), pRun = constrain(tRun / durCorrida, 0, 1);
  return {
    emPerfil: true, correndo: pRun < 0.99, saiu: pRun >= 1.0,
    escalaVirada: pTurn < 1.0 ? lerp(0.25, 1.0, (pTurn - 0.5) * 2) : 1.0,
    x: lerp(xIni, xFim, lerp(pRun, easeInQuad(pRun), 0.22)),
    ampCorrida: constrain(tRun / 0.35, 0.25, 1.0)
  };
}

// =========================================================================
// HERMIONE ANDANDO DE PERFIL E CHAMANDO NA BORDA
// =========================================================================
function desenharPersonagemAndandoPerfil(nome, x, chaoY, t, fase, escalaX, ampAndar) {
  let amp = constrain(ampAndar, 0, 1), ciclo = t * VEL_ANDAR_HERM + fase;
  let bounce = -abs(sin(ciclo)) * 2.6 * amp;
  let corPele = color(248, 205, 178), ehHerm = (nome === "hermione");

  push();
  translate(x, chaoY);
  scale(escalaX * 0.96, 0.96);
  noStroke(); fill(18, 6, 6, 100); ellipse(0, 2, 28, 7);
  translate(0, -33 + bounce);

  fill(20, 20, 26);
  let balCapa = sin(ciclo) * 3.5 * amp;
  beginShape();
  vertex(-2, -40);
  curvaMat(-2, -40, -16, -24, -22 + balCapa * 0.5, -6, -24 + balCapa, 12, 7);
  vertex(-8, 12); vertex(-2, -20);
  endShape(CLOSE);

  desenharPernaPerfilAndando(ciclo + PI, true, ehHerm, amp);
  push(); rotate(0.05 * amp);
  desenharBracoPerfilAndando(0, -36, ciclo, true, corPele, amp);
  desenharTroncoPerfilHogwarts(t, ciclo * 0.25 * amp, ehHerm);
  push(); translate(2, -52); rotate(sin(ciclo * 2.0) * 0.02 * amp);
  desenharCabecaPerfil(nome, t, ciclo * 0.35, amp * 0.3);
  pop(); pop();

  desenharPernaPerfilAndando(ciclo, false, ehHerm, amp);
  push(); rotate(0.05 * amp);
  desenharBracoPerfilAndando(2, -36, ciclo + PI, false, corPele, amp);
  pop();
  pop();
}

function desenharPernaPerfilAndando(fase, traseira, ehHerm, amp) {
  let tL = 17.5, sL = 16.5;
  let thA = sin(fase) * 0.42 * amp;
  let knB = max(0, -cos(fase)) * 0.42 * amp + 0.05;
  let shA = thA - knB;
  let kx = sin(thA) * tL, ky = cos(thA) * tL;
  let fx = kx + sin(shA) * sL, fy = ky + cos(shA) * sL;

  push(); strokeCap(ROUND);
  stroke(traseira ? color(22, 22, 28) : color(36, 36, 44)); strokeWeight(8.2); line(0, 0, kx, ky);
  stroke(ehHerm ? (traseira ? color(58, 56, 64) : color(82, 80, 88)) : (traseira ? color(22, 22, 28) : color(36, 36, 44)));
  strokeWeight(7.0); line(kx, ky, fx, fy);
  push(); translate(fx, fy); rotate(shA * 0.3);
  noStroke(); fill(traseira ? color(12, 10, 12) : color(20, 18, 22)); ellipse(3.2, 1.5, 12.5, 6.2);
  pop(); pop();
}

function desenharBracoPerfilAndando(sx, sy, fase, traseiro, corPele, amp) {
  let uL = 14.5, fL = 13.5;
  let uA = sin(fase) * 0.38 * amp;
  let fA = uA + 0.22 + max(0, sin(fase)) * 0.22 * amp;
  let ex = sx + sin(uA) * uL, ey = sy + cos(uA) * uL;
  let hx = ex + sin(fA) * fL, hy = ey + cos(fA) * fL;

  push(); strokeCap(ROUND);
  stroke(traseiro ? color(14, 14, 18) : color(28, 28, 36)); strokeWeight(8.2);
  line(sx, sy, ex, ey); line(ex, ey, hx, hy);
  stroke(traseiro ? color(110, 20, 24) : color(160, 28, 34)); strokeWeight(7.2);
  line(lerp(ex, hx, 0.72), lerp(ey, hy, 0.72), lerp(ex, hx, 0.90), lerp(ey, hy, 0.90));
  noStroke(); fill(traseiro ? color(red(corPele) * 0.85, green(corPele) * 0.85, blue(corPele) * 0.85) : corPele);
  ellipse(hx, hy, 8.0, 7.6);
  pop();
}

function desenharHermioneChamandoNaBorda(x, chaoY, t, escalaX, estaChamando) {
  let corPele = color(248, 205, 178);
  let bal = estaChamando ? sin(t * 6.5) * 0.05 : 0;
  let bnc = estaChamando ? -abs(sin(t * 6.5)) * 1.6 : 0;

  push();
  translate(x, chaoY); scale(escalaX * 0.96, 0.96);
  noStroke(); fill(18, 6, 6, 100); ellipse(0, 2, 28, 7);
  translate(0, -33 + bnc);

  fill(20, 20, 26);
  beginShape(); vertex(-2, -40); curvaMat(-2, -40, -16, -26, -22, -8, -24, 14, 7); vertex(-8, 12); vertex(-2, -20); endShape(CLOSE);

  desenharPernaPerfilParada(-0.10, true, true);
  desenharPernaPerfilParada(0.12, false, true);

  push(); rotate(0.08 + bal);
  desenharBracoArticulado(-2, -36, -5, -22, -2, -10, corPele, false);
  pop();

  push(); rotate(0.10 + bal);
  desenharTroncoPerfilHogwarts(t, 0, true);
  push(); translate(2, -52); rotate(-0.06 + sin(t * 6.5) * 0.05);
  desenharCabecaPerfil("hermione", t, 0, 0);
  pop();
  if (estaChamando) {
    let g = sin(t * 9.5), m = map(g, -1, 1, 0, 1);
    desenharBracoArticulado(4, -36, 19, -34 + g * 2.5, lerp(29, 17, m), lerp(-43, -49, m), corPele, true);
  } else {
    desenharBracoArticulado(3, -36, 7, -22, 10, -10, corPele, false);
  }
  pop(); pop();
}

function desenharPernaPerfilParada(ang, traseira, ehHerm) {
  let kx = sin(ang) * 17.5, ky = cos(ang) * 17.5;
  let fx = kx + sin(ang * 0.5) * 16.5, fy = ky + cos(ang * 0.5) * 16.5;
  push(); strokeCap(ROUND);
  stroke(traseira ? color(22, 22, 28) : color(36, 36, 44)); strokeWeight(8.2); line(0, 0, kx, ky);
  stroke(ehHerm ? (traseira ? color(58, 56, 64) : color(82, 80, 88)) : (traseira ? color(22, 22, 28) : color(36, 36, 44)));
  strokeWeight(7.0); line(kx, ky, fx, fy);
  noStroke(); fill(traseira ? color(12, 10, 12) : color(20, 18, 22)); ellipse(fx + 3, fy + 1.5, 12.5, 6.2);
  pop();
}

// =========================================================================
// RIGGING 2D DE CORRIDA EM PERFIL (HARRY E RONY) + CABELOS REFINADOS
// =========================================================================
function desenharPersonagemCorrendoPerfil(nome, x, chaoY, t, faseCorrida, escalaX, ampCorrida) {
  let amp = constrain(ampCorrida, 0, 1), ciclo = t * VEL_CORRIDA_TRIO + faseCorrida;
  let bounceY = -abs(sin(ciclo)) * 6.5 * amp;
  let lean = (0.22 + sin(ciclo * 2.0) * 0.035) * amp;
  let corPele = (nome === "harry") ? color(244, 198, 168) : color(248, 204, 176);
  let altEsc = (nome === "rony") ? 1.03 : 1.0;

  push();
  translate(x, chaoY); scale(escalaX * altEsc, altEsc);
  noStroke(); fill(18, 6, 6, map(abs(bounceY), 0, 6.5, 110, 60));
  ellipse(0, 2, map(abs(bounceY), 0, 6.5, 32, 22), 7);
  translate(0, -33 + bounceY);

  desenharCapaEsvoacantePerfil(t, ciclo, amp);
  desenharPernaPerfilArticulada(ciclo + PI, true, false, amp);
  push(); rotate(lean);
  desenharBracoPerfilArticulado(0, -36, ciclo, true, corPele, amp);
  desenharTroncoPerfilHogwarts(t, ciclo * amp, false);
  push(); translate(2, -52); rotate(-lean * 0.55 + sin(ciclo * 2.0) * 0.04 * amp);
  desenharCabecaPerfil(nome, t, ciclo * amp, amp);
  pop(); pop();

  desenharPernaPerfilArticulada(ciclo, false, false, amp);
  push(); rotate(lean);
  desenharBracoPerfilArticulado(2, -36, ciclo + PI, false, corPele, amp);
  pop(); pop();
}

function desenharCapaEsvoacantePerfil(t, ciclo, amp) {
  let o1 = sin(ciclo - 0.6) * 6.5 * amp, o2 = cos(ciclo - 1.2) * 8.5 * amp, ext = lerp(22, 54, amp);
  noStroke(); fill(118, 22, 28);
  beginShape();
  vertex(-3, -36);
  curvaMat(-3, -36, -ext * 0.45, -28 + o1 * 0.4, -ext * 0.78, -12 + o2 * 0.7, -ext * 0.92, o2, 8);
  vertex(-ext * 0.55, 8 + o1 * 0.8);
  curvaMat(-ext * 0.55, 8 + o1 * 0.8, -14, -6, -8, -12, -2, -16, 6);
  endShape(CLOSE);

  fill(20, 20, 26);
  beginShape();
  vertex(0, -40);
  curvaMat(0, -40, -ext * 0.42, -36 + o1 * 0.3, -ext * 0.82, -22 + o2 * 0.6, -ext, -8 + o2, 8);
  curvaMat(-ext, -8 + o2, -ext * 0.82, 2 + o1, -ext * 0.62, 6 + o1 * 0.6, -ext * 0.48, 6 + o1 * 0.5, 6);
  curvaMat(-ext * 0.48, 6 + o1 * 0.5, -14, -10, -8, -18, -1, -24, 6);
  endShape(CLOSE);
}

function desenharPernaPerfilArticulada(fase, traseira, ehHerm, amp) {
  let thA = sin(fase) * 0.82 * amp, knB = (max(0, -cos(fase)) * 1.12 + 0.14) * amp, shA = thA - knB;
  let kx = sin(thA) * 17.5, ky = cos(thA) * 17.5;
  let fx = kx + sin(shA) * 16.5, fy = ky + cos(shA) * 16.5;
  push(); strokeCap(ROUND);
  stroke(traseira ? color(22, 22, 28) : color(36, 36, 44)); strokeWeight(8.5); line(0, 0, kx, ky);
  stroke(traseira ? color(22, 22, 28) : color(36, 36, 44)); strokeWeight(7.2); line(kx, ky, fx, fy);
  push(); translate(fx, fy); rotate(shA * 0.45);
  noStroke(); fill(traseira ? color(12, 10, 12) : color(20, 18, 22)); ellipse(3.5, 1.5, 13, 6.5);
  pop(); pop();
}

function desenharBracoPerfilArticulado(sx, sy, fase, traseiro, corPele, amp) {
  let uA = sin(fase) * 0.85 * amp, fA = uA + (0.95 + max(0, sin(fase)) * 0.35) * amp;
  let ex = sx + sin(uA) * 14.5, ey = sy + cos(uA) * 14.5;
  let hx = ex + sin(fA) * 13.5, hy = ey + cos(fA) * 13.5;
  push(); strokeCap(ROUND);
  stroke(traseiro ? color(14, 14, 18) : color(28, 28, 36)); strokeWeight(8.5);
  line(sx, sy, ex, ey); line(ex, ey, hx, hy);
  stroke(traseiro ? color(110, 20, 24) : color(160, 28, 34)); strokeWeight(7.5);
  line(lerp(ex, hx, 0.72), lerp(ey, hy, 0.72), lerp(ex, hx, 0.90), lerp(ey, hy, 0.90));
  noStroke(); fill(traseiro ? color(red(corPele) * 0.85, green(corPele) * 0.85, blue(corPele) * 0.85) : corPele);
  ellipse(hx, hy, 8.2, 7.8);
  pop();
}

function desenharTroncoPerfilHogwarts(t, ciclo, ehHerm) {
  noStroke(); fill(46, 44, 52);
  beginShape(); vertex(-11, 2); vertex(-12, -40); vertex(10, -40); vertex(12, 2); endShape(CLOSE);
  if (ehHerm) {
    fill(32, 32, 40);
    beginShape(); vertex(-12, -4); vertex(11, -4); vertex(16, 10); vertex(-17, 10 + sin(ciclo) * 1.5); endShape(CLOSE);
  }
  fill(22, 22, 28);
  beginShape(); vertex(-13, 3); vertex(-13, -42); vertex(6, -42); vertex(4, 3); endShape(CLOSE);
  fill(242, 238, 232); triangle(3, -41, 11, -41, 9, -32);

  let fl = sin(ciclo * 1.5) * 2.5;
  fill(160, 26, 32);
  beginShape(); vertex(8, -37); vertex(12, -37); vertex(4, -16 + fl); vertex(-1, -18 + fl); endShape(CLOSE);
  stroke(235, 185, 55); strokeWeight(1.5);
  line(8, -31, 5, -27 + fl * 0.4); line(6, -24, 3, -21 + fl * 0.7);
  noStroke();
}

function desenharCabecaPerfil(nome, t, ciclo, ampVento) {
  let corPele = (nome === "harry") ? color(244, 198, 168) : (nome === "rony") ? color(248, 204, 176) : color(248, 205, 178);
  let vento = sin(ciclo * 1.2) * 2.2 * (ampVento || 0);

  push();
  noStroke();
  fill(red(corPele) - 24, green(corPele) - 26, blue(corPele) - 24);
  rectMode(CENTER); rect(-1, 14, 10, 12, 4);

  if (nome === "hermione") {
    fill(92, 52, 28);
    ellipse(-12, 3 + vento * 0.4, 22, 24);
    ellipse(-19, 10 + vento * 0.7, 17, 17);
    ellipse(-15, -6 + vento * 0.3, 21, 19);
    fill(118, 68, 38);
    ellipse(-13, 1 + vento * 0.4, 16, 17);
    ellipse(-18, 9 + vento * 0.6, 12, 12);
  } else if (nome === "harry") {
    fill(20, 18, 24);
    beginShape();
    vertex(-2, -19);
    curvaMat(-2, -19, -18, -19, -22, -4, -16, 10, 8);
    curvaMat(-16, 10, -13, 14, -7, 14, -4, 9, 6);
    vertex(4, 0);
    endShape(CLOSE);
  } else {
    fill(175, 62, 20);
    beginShape();
    vertex(-2, -19);
    curvaMat(-2, -19, -18, -19, -22, -4, -15, 11, 8);
    curvaMat(-15, 11, -11, 15, -6, 14, -4, 9, 6);
    vertex(4, 0);
    endShape(CLOSE);
  }

  fill(corPele);
  ellipse(1, 0, 29, 34);
  beginShape(); vertex(13, -3); curvaMat(13, -3, 18, -1, 18.5, 2, 13.5, 4, 6); endShape(CLOSE);
  ellipse(9, 10, 10, 8);

  fill(238, 140, 130, 85); ellipse(6.5, 5, 7, 5);
  if (nome === "rony") {
    fill(195, 115, 75, 180);
    ellipse(7, 3, 1.5, 1.5); ellipse(10, 4.5, 1.5, 1.5); ellipse(6, 6, 1.4, 1.4);
  }

  let corIris = (nome === "harry") ? color(45, 135, 75) : (nome === "rony") ? color(55, 115, 175) : color(115, 68, 32);
  fill(252, 250, 248); ellipse(8.8, -2.5, 6.2, 7.6);
  fill(corIris); ellipse(10.0, -2.5, 3.8, 5.0);
  fill(14, 12, 14); ellipse(10.6, -2.5, 2.0, 2.8);
  fill(255); ellipse(9.4, -4.0, 1.8, 1.8);

  fill(140, 38, 46); arc(10, 7.5, 9, 6.2, 0, PI);
  fill(252, 250, 246); arc(10, 7.2, 7.5, 3.0, 0, PI);

  if (nome === "harry") {
    stroke(185, 65, 65, 220); strokeWeight(1.3); noFill();
    beginShape(); vertex(11.5, -13); vertex(9.5, -10); vertex(12.2, -10); vertex(10.2, -7.2); endShape();
    fill(200, 235, 255, 45); stroke(20, 18, 22); strokeWeight(1.6);
    ellipse(9.8, -2.5, 9.5, 11); line(4.8, -2.5, -4, -1); noStroke();

    fill(22, 20, 28);
    beginShape();
    vertex(-9, 10);
    curvaMat(-9, 10, -20, 6, -21, -14, -5, -20, 8);
    curvaMat(-5, -20, 8, -22, 17, -15, 15, -10, 8);
    curvaMat(15, -10, 9, -13, 3, -11, -1, -6, 6);
    curvaMat(-1, -6, -2, -1, -3, 3, -5, 4, 5);
    curvaMat(-5, 4, -7, 8, -8, 10, -9, 10, 4);
    endShape(CLOSE);

    beginShape();
    vertex(-6, -18);
    curvaMat(-6, -18, -11, -24 + vento * 0.2, -1, -24, 3, -19, 6);
    curvaMat(3, -19, 9, -23, 13, -18, 8, -15, 5);
    endShape(CLOSE);

    fill(52, 50, 64, 150);
    ellipse(-3, -15, 13, 4.5);
  } else if (nome === "rony") {
    fill(205, 78, 26);
    beginShape();
    vertex(-9, 11);
    curvaMat(-9, 11, -20, 7, -21, -14, -4, -20, 8);
    curvaMat(-4, -20, 10, -22, 18, -14, 16, -8, 8);
    curvaMat(16, -8, 10, -11, 4, -10, -1, -5, 6);
    curvaMat(-1, -5, -2, 0, -3, 4, -5, 5, 5);
    curvaMat(-5, 5, -7, 9, -8, 11, -9, 11, 4);
    endShape(CLOSE);

    fill(222, 92, 34);
    ellipse(4, -14, 14, 7);
    fill(242, 128, 52, 175);
    ellipse(-3, -15.5, 14, 5);
  } else {
    fill(105, 60, 34);
    beginShape();
    vertex(-6, 7);
    curvaMat(-6, 7, -19, 4, -20, -14, -4, -19.5, 8);
    curvaMat(-4, -19.5, 10, -20.5, 17, -12, 12, -7, 6);
    curvaMat(12, -7, 4, -11, -1, -7, -4, 0, 6);
    endShape(CLOSE);
    fill(130, 76, 44);
    ellipse(-11, -5 + vento * 0.3, 14, 14);
    ellipse(-14, 5 + vento * 0.5, 13, 13);
    fill(155, 95, 55, 150);
    ellipse(-3, -14.5, 12, 5);
  }

  fill(corPele);
  ellipse(-5, 2.5, 6.2, 8.8);
  fill(red(corPele) - 26, green(corPele) - 28, blue(corPele) - 26, 150);
  ellipse(-5.2, 2.5, 2.8, 4.5);

  pop();
}

// =========================================================================
// PARTES DO CORPO FRONTAL (ENTRADA, ABRAÇO E TCHAU)
// =========================================================================
function desenharPernasFrente(fase, fatorPasso, ehHerm) {
  let pE = max(0, sin(fase)) * 6.5 * fatorPasso, pD = max(0, -sin(fase)) * 6.5 * fatorPasso;
  noStroke();
  if (ehHerm) {
    fill(32, 32, 40);
    beginShape(); vertex(-12, -33); vertex(12, -33); vertex(16, -18); vertex(-16, -18); endShape(CLOSE);
  }
  fill(ehHerm ? color(82, 80, 88) : color(32, 32, 40));
  rectMode(CORNER);
  rect(-10, -32, 7.5, 31 - pE, 3); rect(2.5, -32, 7.5, 31 - pD, 3);
  fill(18, 16, 20); ellipse(-6.5, -pE, 10.5, 5.5); ellipse(6.5, -pD, 10.5, 5.5);
}

function desenharBracosHarryAtras(harryX, harryY, ronyX, ronyY, hermioneX, hermioneY, forcaAbraco, pTchauHR, swingWalk, escalaVirada) {
  let shEsqX = harryX - 15 * escalaVirada, shEsqY = -70 + harryY;
  desenharBracoArticulado(
    shEsqX, shEsqY,
    lerp(shEsqX - 4, lerp(harryX - 20, ronyX - 4, 0.5), forcaAbraco), lerp(shEsqY + 16, -74 + ronyY, forcaAbraco),
    lerp(shEsqX - 3 + swingWalk * 0.7, ronyX - 16, forcaAbraco), lerp(shEsqY + 31, -72 + ronyY, forcaAbraco),
    color(244, 198, 168), false
  );
  if (pTchauHR <= 0.02) {
    let shDirX = harryX + 15 * escalaVirada, shDirY = -70 + harryY;
    desenharBracoArticulado(
      shDirX, shDirY,
      lerp(shDirX + 4, lerp(harryX + 20, hermioneX + 4, 0.5), forcaAbraco), lerp(shDirY + 16, -71 + hermioneY, forcaAbraco),
      lerp(shDirX + 3 - swingWalk * 0.7, hermioneX + 16, forcaAbraco), lerp(shDirY + 31, -68 + hermioneY, forcaAbraco),
      color(244, 198, 168), false
    );
  }
}

function desenharBracoArticulado(sx, sy, ex, ey, hx, hy, corPele, maoAberta) {
  push(); strokeCap(ROUND); strokeJoin(ROUND);
  stroke(12, 12, 16); strokeWeight(10.5); noFill();
  beginShape(); vertex(sx, sy); vertex(ex, ey); vertex(hx, hy); endShape();
  stroke(26, 26, 34); strokeWeight(8.4);
  beginShape(); vertex(sx, sy); vertex(ex, ey); vertex(hx, hy); endShape();
  stroke(155, 28, 32); strokeWeight(8.0);
  line(lerp(ex, hx, 0.78), lerp(ey, hy, 0.78), lerp(ex, hx, 0.90), lerp(ey, hy, 0.90));

  push(); translate(hx, hy); rotate(atan2(hy - ey, hx - ex));
  noStroke(); fill(corPele);
  if (maoAberta) {
    ellipse(2, 0, 9.0, 8.2); ellipse(5.8, -2.8, 4.8, 2.2); ellipse(6.6, -0.7, 5.4, 2.2);
    ellipse(6.4, 1.4, 5.0, 2.2); ellipse(5.0, 3.2, 4.2, 2.0); ellipse(2.0, -4.4, 4.0, 2.2);
  } else {
    ellipse(2, 0, 8.5, 7.8);
  }
  pop(); noStroke(); pop();
}

function desenharTroncoUniformeHogwarts(largOmbro, altTronco) {
  let w2 = largOmbro * 0.5;
  noStroke(); fill(22, 22, 28);
  beginShape();
  vertex(-w2 - 4, 2); curvaMat(-w2 - 4, 2, -w2 - 4, -altTronco * 0.7, -w2, -altTronco, -10, -altTronco, 8);
  vertex(10, -altTronco); curvaMat(10, -altTronco, w2, -altTronco, w2 + 4, -altTronco * 0.7, w2 + 4, 2, 8);
  endShape(CLOSE);

  fill(52, 50, 56);
  beginShape(); vertex(-12, 2); vertex(-10, -altTronco + 3); vertex(10, -altTronco + 3); vertex(12, 2); endShape(CLOSE);

  stroke(165, 30, 35); strokeWeight(2.4); line(-9, -altTronco + 3, 0, -altTronco + 17); line(9, -altTronco + 3, 0, -altTronco + 17);
  stroke(230, 180, 50); strokeWeight(1.2); line(-7.5, -altTronco + 3, 0, -altTronco + 14.5); line(7.5, -altTronco + 3, 0, -altTronco + 14.5);
  noStroke();
  fill(242, 238, 232); triangle(-7.5, -altTronco + 2, 7.5, -altTronco + 2, 0, -altTronco + 14);

  fill(155, 25, 30);
  beginShape(); vertex(-2.5, -altTronco + 6); vertex(2.5, -altTronco + 6); vertex(4, -altTronco + 29); vertex(0, -altTronco + 34); vertex(-4, -altTronco + 29); endShape(CLOSE);
  stroke(235, 185, 55); strokeWeight(1.5);
  line(-2.5, -altTronco + 12, 2.5, -altTronco + 15); line(-3, -altTronco + 19, 3, -altTronco + 22); line(-3, -altTronco + 26, 3, -altTronco + 29);
  noStroke();
  fill(115, 22, 28);
  triangle(-10.5, -altTronco + 3, -6.5, -altTronco + 3, -10, -altTronco + 36);
  triangle(10.5, -altTronco + 3, 6.5, -altTronco + 3, 10, -altTronco + 36);
}

function desenharCabecaHarry(t, olhoFeliz, olharDir) {
  noStroke(); fill(215, 168, 138); rectMode(CENTER); rect(0, 14, 10, 12, 4);
  fill(238, 192, 162); ellipse(-16, 1, 6, 9); ellipse(16, 1, 6, 9);
  fill(244, 198, 168); ellipse(0, 0, 32, 35);
  fill(235, 145, 130, 75); ellipse(-8.5, 4, 7.5, 5); ellipse(8.5, 4, 7.5, 5);

  stroke(185, 65, 65, 210); strokeWeight(1.2); noFill();
  beginShape(); vertex(4, -12.5); vertex(2.5, -9); vertex(5, -9); vertex(3.5, -6); endShape();
  noStroke();

  desenharOlhosPersonagemPixar(-6.2, 6.2, -1, color(45, 135, 75), sin(t * 2.8 + 1.0) > 0.96 ? 0.1 : 1.0, olhoFeliz, olharDir);
  stroke(30, 22, 18); strokeWeight(1.5); noFill();
  arc(-6.2, -4.5, 7.5, 3.5, PI + 0.2, TWO_PI - 0.1); arc(6.2, -4.5, 7.5, 3.5, PI + 0.1, TWO_PI - 0.2);

  fill(200, 235, 255, 40); stroke(20, 18, 22); strokeWeight(1.5);
  ellipse(-6.2, -1, 11, 11); ellipse(6.2, -1, 11, 11);
  line(-0.8, -1, 0.8, -1); line(-11.8, -1.5, -16, -1); line(11.8, -1.5, 16, -1);
  stroke(255, 255, 255, 170); strokeWeight(1.1); line(-8.5, -3.5, -6, -1); line(4, -3.5, 6.5, -1);
  noStroke();

  fill(215, 162, 135); ellipse(0, 2.5, 3, 2.2);
  desenharSorrisoPixar(0, 7.5, 9.5 + olhoFeliz * 1.8, 4.6 + olhoFeliz * 1.2);

  fill(20, 18, 24);
  beginShape();
  vertex(-17, 0); curvaMat(-17, 0, -19, -13, -12, -21, 0, -20, 8); curvaMat(0, -20, 12, -21, 19, -13, 17, 0, 8);
  curvaMat(17, 0, 13, -10, 7, -12.5, 2.5, -11.5, 6); curvaMat(2.5, -11.5, -2, -6.5, -7, -8.5, -10, -11.5, 6);
  curvaMat(-10, -11.5, -13.5, -7.5, -15, -4, -17, 0, 6);
  endShape(CLOSE);
  beginShape();
  vertex(-5, -18.5); curvaMat(-5, -18.5, -8.5, -25, -1.5, -24, 1.5, -19, 5);
  curvaMat(1.5, -19, 6.5, -26, 12, -22, 7.5, -17, 5);
  endShape(CLOSE);
}

function desenharCabecaRony(t, olhoFeliz, olharDir) {
  noStroke(); fill(222, 175, 145); rectMode(CENTER); rect(0, 15, 10, 13, 4);
  fill(242, 196, 168); ellipse(-16, 1, 6, 9); ellipse(16, 1, 6, 9);
  fill(248, 204, 176); ellipse(0, 0, 31, 37);
  fill(238, 140, 120, 80); ellipse(-8.5, 4, 7.5, 5); ellipse(8.5, 4, 7.5, 5);

  fill(195, 115, 75, 170);
  ellipse(-9.5, 2.5, 1.4, 1.4); ellipse(-6.8, 4.2, 1.3, 1.3); ellipse(-10, 5, 1.3, 1.3);
  ellipse(9.5, 2.5, 1.4, 1.4); ellipse(6.8, 4.2, 1.3, 1.3); ellipse(10, 5, 1.3, 1.3);

  desenharOlhosPersonagemPixar(-6, 6, -1, color(55, 115, 175), sin(t * 2.6 + 2.5) > 0.96 ? 0.1 : 1.0, olhoFeliz, olharDir);
  stroke(175, 68, 24); strokeWeight(1.7); noFill();
  arc(-6, -4.5, 7.5, 4, PI + 0.1, TWO_PI - 0.1); arc(6, -4.5, 7.5, 4, PI + 0.1, TWO_PI - 0.1);
  noStroke();

  fill(218, 160, 132); ellipse(0, 2.5, 3.2, 2.5);
  desenharSorrisoPixar(0, 7.5, 11 + olhoFeliz * 1.8, 5.5 + olhoFeliz * 1.2);

  fill(205, 78, 26);
  beginShape();
  vertex(-17, 2.5); curvaMat(-17, 2.5, -19, -12, -13, -22, 0, -21, 8); curvaMat(0, -21, 13, -22, 19, -12, 17, 2.5, 8);
  curvaMat(17, 2.5, 14, -7.5, 8.5, -9, 3.5, -6.5, 6); curvaMat(3.5, -6.5, 0, -11.5, -3.5, -11.5, -6.8, -6.5, 6);
  curvaMat(-6.8, -6.5, -12, -9, -14.5, -6.5, -17, 2.5, 6);
  endShape(CLOSE);
  fill(235, 115, 45, 160); ellipse(-4, -15, 13, 6); ellipse(6, -14, 12, 5);
}

function desenharCabeloTraseiroHermione() {
  noStroke(); fill(92, 52, 28);
  ellipse(-13, -52, 18, 28); ellipse(13, -52, 18, 28); ellipse(-16, -41, 17, 22); ellipse(16, -41, 17, 22);
  fill(118, 68, 38); ellipse(-12, -50, 13, 22); ellipse(12, -50, 13, 22);
}

function desenharCabecaHermione(t, olhoFeliz, olharDir) {
  noStroke(); fill(222, 176, 148); rectMode(CENTER); rect(0, 14, 9, 11, 4);
  fill(248, 205, 178); ellipse(0, 0, 30, 34);
  fill(240, 140, 135, 85); ellipse(-8.5, 3.5, 7.5, 5); ellipse(8.5, 3.5, 7.5, 5);

  let pisca = sin(t * 3.0 + 4.0) > 0.96 ? 0.1 : 1.0;
  desenharOlhosPersonagemPixar(-5.8, 5.8, -1, color(115, 68, 32), pisca, olhoFeliz, olharDir);
  if (pisca > 0.5 && olhoFeliz < 0.5) {
    stroke(35, 20, 15); strokeWeight(1.2); line(-9.2, -2.5, -11, -4.2); line(9.2, -2.5, 11, -4.2); noStroke();
  }
  stroke(85, 48, 26); strokeWeight(1.4); noFill();
  arc(-5.8, -4.2, 7.2, 3.5, PI + 0.15, TWO_PI - 0.15); arc(5.8, -4.2, 7.2, 3.5, PI + 0.15, TWO_PI - 0.15);
  noStroke();

  fill(218, 165, 138); ellipse(0, 2, 2.8, 2);
  desenharSorrisoPixar(0, 7, 8.8 + olhoFeliz * 1.6, 4.2 + olhoFeliz * 1.2);

  fill(105, 60, 34);
  beginShape();
  vertex(-16, 6.5); curvaMat(-16, 6.5, -21, -7, -17, -21, 0, -20, 8); curvaMat(0, -20, 17, -21, 21, -7, 16, 6.5, 8);
  curvaMat(16, 6.5, 13.5, -5, 9, -11, 0, -11.8, 6); curvaMat(0, -11.8, -9, -11, -13.5, -5, -16, 6.5, 6);
  endShape(CLOSE);
  fill(125, 72, 42); ellipse(-15, 3.5, 8, 15); ellipse(15, 3.5, 8, 15); ellipse(-13.5, 11, 7, 12); ellipse(13.5, 11, 7, 12);
  fill(155, 95, 55, 150); ellipse(-6, -15, 11, 5); ellipse(6, -15, 11, 5);
}

function desenharOlhosPersonagemPixar(xEsq, xDir, y, corIris, abertura, olhoFeliz, olharDir) {
  let shiftX = (olharDir || 0) * 1.9;
  for (let x of [xEsq, xDir]) {
    if (olhoFeliz > 0.5) {
      stroke(45, 28, 20); strokeWeight(1.8); noFill(); arc(x, y + 1, 6.5, 4.8, PI + 0.2, TWO_PI - 0.2); noStroke();
    } else if (abertura < 0.25) {
      stroke(45, 28, 20); strokeWeight(1.6); noFill(); arc(x, y + 1, 6, 3.5, 0, PI); noStroke();
    } else {
      noStroke(); fill(252, 250, 248); ellipse(x, y, 7.0, 7.4);
      fill(corIris); ellipse(x + shiftX, y, 4.6, 5.0);
      fill(15, 12, 14); ellipse(x + shiftX, y, 2.4, 2.6);
      fill(255); ellipse(x - 1.1 + shiftX * 0.5, y - 1.2, 1.9, 1.9); ellipse(x + 0.9 + shiftX * 0.5, y + 0.9, 0.9, 0.9);
    }
  }
}

function desenharSorrisoPixar(x, y, larg, alt) {
  fill(135, 38, 45);
  beginShape();
  vertex(x - larg * 0.5, y - 0.8);
  curvaMat(x - larg * 0.5, y - 0.8, x - larg * 0.2, y, x + larg * 0.2, y, x + larg * 0.5, y - 0.8, 6);
  curvaMat(x + larg * 0.5, y - 0.8, x + larg * 0.35, y + alt, x - larg * 0.35, y + alt, x - larg * 0.5, y - 0.8, 6);
  endShape(CLOSE);
  fill(252, 250, 246); arc(x, y - 0.4, larg * 0.78, alt * 0.65, 0, PI);
}

// =========================================================================
// 4. PÁGINAS EM TRANSIÇÃO, FAÍSCAS, MAGIA E AVISOS NA TELA
// =========================================================================
function desenharPaginaVirandoCurva3D(p, sheetIdx, reverso, t) {
  let u = easeInOutCubic(p);
  let angBase = reverso ? (1.0 - u) * PI : u * PI;
  let pw = LIVRO_W - 18, ph = LIVRO_H - 24, h2 = ph / 2;
  let elevacao = sin(angBase);

  noStroke(); fill(20, 10, 5, elevacao * 60);
  let sombraX = cos(angBase) * pw;
  beginShape(); vertex(0, -h2); vertex(sombraX, -h2 + elevacao * 14); vertex(sombraX, h2 + elevacao * 14); vertex(0, h2); endShape(CLOSE);

  let passos = 22, bSup = [], bInf = [];
  for (let i = 0; i <= passos; i++) {
    let f = i / passos, r = f * pw;
    let atraso = sin(p * PI) * pow(f, 1.35) * 0.36;
    let angL = reverso ? constrain(angBase + atraso, 0, PI) : constrain(angBase - atraso, 0, PI);
    let x = cos(angL) * r, arcoZ = sin(angL) * r * 0.24 + sin(f * PI) * elevacao * 16;
    bSup.push({ x: x, y: -h2 - arcoZ });
    bInf.push({ x: x, y: h2 - arcoZ * 0.82 });
  }

  let fracEsq = angBase / PI;
  let rBase = lerp(242, 238, fracEsq) + elevacao * 10;
  let gBase = lerp(226, 222, fracEsq) + elevacao * 10;
  let bBase = lerp(190, 185, fracEsq) + elevacao * 12;
  fill(rBase, gBase, bBase);
  stroke(165, 138, 98, 200); strokeWeight(1.3);
  beginShape();
  for (let i = 0; i <= passos; i++) vertex(bSup[i].x, bSup[i].y);
  for (let i = passos; i >= 0; i--) vertex(bInf[i].x, bInf[i].y);
  endShape(CLOSE);

  noStroke();
  fill(185, 155, 115, 95 * (1.0 - elevacao * 0.65));
  beginShape();
  for (let i = 0; i <= 2; i++) vertex(bSup[i].x, bSup[i].y);
  for (let i = 2; i >= 0; i--) vertex(bInf[i].x, bInf[i].y);
  endShape(CLOSE);

  let atrasoMid = sin(p * PI) * pow(0.65, 1.35) * 0.36;
  let angMid = reverso ? constrain(angBase + atrasoMid, 0, PI) : constrain(angBase - atrasoMid, 0, PI);
  let tipoFace = (angMid < HALF_PI) ? FACES_DIREITA[sheetIdx] : FACES_ESQUERDA[sheetIdx];

  let mapPtCurvo = (uu, vv) => {
    let fi = constrain(uu, 0, 1) * passos;
    let i0 = floor(fi), i1 = min(i0 + 1, passos), fr = fi - i0;
    let sx = lerp(bSup[i0].x, bSup[i1].x, fr), sy = lerp(bSup[i0].y, bSup[i1].y, fr);
    let ix = lerp(bInf[i0].x, bInf[i1].x, fr), iy = lerp(bInf[i0].y, bInf[i1].y, fr);
    return { x: lerp(sx, ix, vv), y: lerp(sy, iy, vv) };
  };

  if (abs(angMid - HALF_PI) > 0.08) {
    desenharConteudoPaginaUV(tipoFace, mapPtCurvo, t);
  }
}

function gerarExplosaoFivelas(x, y, qtd = 20) {
  for (let i = 0; i < qtd; i++) {
    let ang = random(TWO_PI), vel = random(2.0, 7.5);
    faiscas.push({ x: x, y: y, vx: cos(ang) * vel, vy: sin(ang) * vel - 1.2, vida: 255, tam: random(3.5, 7.5) });
  }
}

function atualizarDesenharFaiscas() {
  noStroke();
  for (let i = faiscas.length - 1; i >= 0; i--) {
    let f = faiscas[i];
    f.x += f.vx; f.y += f.vy; f.vy += 0.18; f.vida -= 7;
    if (f.vida <= 0) faiscas.splice(i, 1);
    else {
      fill(255, 220, 95, f.vida); ellipse(f.x, f.y, f.tam);
      fill(255, 255, 220, f.vida); ellipse(f.x, f.y, f.tam * 0.45);
    }
  }
}

function gerarFaiscaBordaFoto(x, y) {
  for (let i = 0; i < 3; i++) {
    faiscasFoto.push({ x: x, y: y + random(-8, 8), vx: random(-1.6, -0.3), vy: random(-1.2, 0.4), vida: 240, tam: random(2.2, 4.5) });
  }
}

function atualizarDesenharFaiscasFoto() {
  noStroke();
  for (let i = faiscasFoto.length - 1; i >= 0; i--) {
    let f = faiscasFoto[i];
    f.x += f.vx; f.y += f.vy; f.vida -= 5;
    if (f.vida <= 0) faiscasFoto.splice(i, 1);
    else {
      fill(255, 220, 105, f.vida * 0.55); ellipse(f.x, f.y, f.tam * 2.2);
      fill(255, 250, 210, f.vida); ellipse(f.x, f.y, f.tam);
    }
  }
}

function atualizarDesenharMagiaFinal(t) {
  if (magiaFinal.length < 40 && frameCount % 4 === 0 && t < 73.2) {
    magiaFinal.push({
      x: VIRTUAL_W * 0.5 + random(-170, 170), y: VIRTUAL_H * 0.51 + random(-100, 100),
      vy: random(-1.3, -0.45), fase: random(TWO_PI), vida: 240, tam: random(2.5, 5.2)
    });
  }
  noStroke();
  for (let i = magiaFinal.length - 1; i >= 0; i--) {
    let m = magiaFinal[i];
    m.y += m.vy; m.x += sin(t * 2.4 + m.fase) * 0.65; m.vida -= 2.4;
    if (m.vida <= 0) magiaFinal.splice(i, 1);
    else {
      fill(255, 200, 80, m.vida * 0.3); ellipse(m.x, m.y, m.tam * 3.0);
      fill(255, 245, 190, m.vida); ellipse(m.x, m.y, m.tam);
    }
  }
}

function desenharPoeiraMagica(t) {
  noStroke();
  for (let p of poeira) {
    let alfa = map(sin(t * 2.5 + p.fase), -1, 1, 30, p.brilho);
    fill(255, 205, 95, alfa * 0.35); ellipse(p.x, p.y, p.r * 3.0);
    fill(255, 242, 180, alfa); ellipse(p.x, p.y, p.r);
    p.y += p.velY; p.x += sin(t * 1.2 + p.fase) * 0.35;
    if (p.y < -10) { p.y = VIRTUAL_H + 10; p.x = random(VIRTUAL_W); }
  }
}

function desenharVinhetaHUD(t) {
  let ctx = drawingContext;
  let gradV = ctx.createRadialGradient(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_H * 0.38, VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_W * 0.65);
  gradV.addColorStop(0, "rgba(0,0,0,0)"); gradV.addColorStop(1, "rgba(6,2,1,0.68)");
  ctx.fillStyle = gradV; noStroke(); rectMode(CORNER); rect(0, 0, VIRTUAL_W, VIRTUAL_H);

  // Aviso discreto no topo para ativar o som (some assim que o áudio é liberado)
  if (!somAtivo) {
    let alfaPulso = map(sin(t * 3.2), -1, 1, 165, 245);
    push();
    rectMode(CENTER);
    fill(18, 9, 6, 175);
    stroke(215, 175, 85, 140);
    strokeWeight(1.2);
    rect(VIRTUAL_W * 0.5, 32, 290, 30, 15);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(13);
    textFont("Georgia");
    fill(250, 228, 170, alfaPulso);
    text("Clique na tela para ativar o som", VIRTUAL_W * 0.5, 32);
    pop();
  } else if (somMutado) {
    push();
    textAlign(RIGHT, TOP);
    textSize(12);
    textFont("Georgia");
    noStroke();
    fill(245, 220, 160, 170);
    text("Som mutado (aperte M)", VIRTUAL_W - 18, 16);
    pop();
  }

  // Aviso discreto de encerramento e reinício após o retorno à visão lateral
  if (t > 75.8) {
    let pAviso = easeInOutCubic(constrain((t - 75.8) / 1.4, 0, 1));
    let alfaTxt = pAviso * map(sin((t - 75.8) * 2.4), -1, 1, 145, 230);
    push();
    textAlign(CENTER, CENTER);
    textSize(14);
    textFont("Georgia");
    noStroke();
    fill(10, 4, 2, alfaTxt * 0.8);
    text("Clique na tela para assistir novamente", VIRTUAL_W * 0.5 + 1, VIRTUAL_H - 25);
    fill(248, 224, 165, alfaTxt);
    text("Clique na tela para assistir novamente", VIRTUAL_W * 0.5, VIRTUAL_H - 26);
    pop();
  }

  fill(255, 210, 110, 85);
  rect(0, VIRTUAL_H - 3, VIRTUAL_W * constrain(t / 76.8, 0, 1), 3);
}