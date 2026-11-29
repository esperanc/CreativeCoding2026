let flores = [];
let floresSaindo = [];
let trilhasLuz = [];
let particulas = [];
let paleta = [12, 38, 335, 275, 24, 315, 48];

// Áudio e Sequenciador ABC
let audioCtx = null;
let masterFilter = null;
let reverbNode = null;
let reverbGain = null;
let tocando = false;
let indiceNotaAtual = 0;
let tempoProximaNota = 0;
let bpm = 112;
let compassoAtual = "3/4";
let tonalidadeAtual = "Am";
let notasSequencia = [];
let frasesMusica = [];
let fraseAtualIdx = -1;
let ultimaFlorAtiva = null;

const BIBLIOTECA_ABC = [
  {
    titulo: "Vitrine (Jardim Encantado)",
    bpm: 104,
    abc: `X:1
T:Vitrine
C:Jardim Sonoro
M:3/4
L:1/8
Q:1/4=104
K:C
C2 E2 G2 | B2 d2 f2 | a4 g2 | e4 d2 |
c2 B2 A2 | G2 F2 E2 | D4 B,2 | C6 |
E2 G2 B2 | d2 f2 a2 | g2 e2 c2 | B4 A2 |
G2 F2 D2 | E2 G2 B2 | d4 B2 | c6 |]`
  },
  {
    titulo: "Liebesleid (Kreisler - Abertura)",
    bpm: 112,
    abc: `T: Liebesleid (Abertura)
C: Fritz Kreisler
M: 3/4
L: 1/4
Q: 1/4=112
K: Am
z2 E, | C2 B, | A, ^G, A, | F2 E | D ^C D |
B2 A | ^G =G ^F | F E _E | D3 |
z2 E, | D2 C | B, ^A, B, | G2 F | E ^D E |
c2 B | A ^G =G | F E D | C3 |`
  },
  {
    titulo: "Brilha, Brilha, Estrelinha (Mozart)",
    bpm: 100,
    abc: `X:1
T:Brilha, Brilha, Estrelinha
C:Tradicional / W. A. Mozart
M:4/4
L:1/4
Q:1/4=100
K:A
A A e e | f f e2 | d d c c | B B A2 |
e e d d | c c B2 | e e d d | c c B2 |
A A e e | f f e2 | d d c c | B B A2 |]`
  },
  {
    titulo: "Für Elise (Beethoven)",
    bpm: 58,
    abc: `T: Fur Elise
C: Ludwig van Beethoven
M: 3/8
L: 1/16
Q: 1/8=116
K: Am
e^d | e^d eB dc | A2 zC EA | B2 zE ^GB | c2 zE e^d |
e^d eB dc | A2 zC EA | B2 zE cB | A4 z2 |`
  },
  {
    titulo: "Asa Branca (Luiz Gonzaga)",
    bpm: 115,
    abc: `X:1
T:Asa Branca
C:Luiz Gonzaga e Humberto Teixeira
M:2/4
L:1/8
Q:1/4=115
K:G
G A | B2 d2 | d2 B2 | c2 c2 | z2 G A |
B2 d2 | d2 c2 | B4 | z2 G G |
A2 B2 | d2 d c | B G c2 | z2 B B |
A2 G2 | A2 F2 | G4 | z4 |]`
  },
  {
    titulo: "Minueto em Sol (Bach)",
    bpm: 120,
    abc: `T: Minueto em Sol
M: 3/4
L: 1/4
Q: 1/4=120
K: G
d G/2A/2 B/2c/2 | d G G | e c/2d/2 e/2f/2 | g G G |
c d/2c/2 B/2A/2 | B c/2B/2 A/2G/2 | F G/2A/2 B/2G/2 | A3 |`
  },
  {
    titulo: "Carinhoso (Pixinguinha)",
    bpm: 76,
    abc: `X:1
T:Carinhoso
C:Pixinguinha e João de Barro
M:2/4
L:1/16
Q:1/4=76
K:C
z2 G2 c2e2 | g6 e2 | d2c2 _B2G2 | A6 F2 | D6 C2 |
E4 G4 | A4 G2F2 | D8- | D2 G2 B2d2 |
f6 d2 | B2G2 F2D2 | E6 C2 | A,6 C2 |
D4 ^F4 | A4 G2F2 | E8- | E2 G2 c2e2 |
g6 e2 | d2c2 _B2G2 | A6 F2 | _A6 F2 |
G4 c4 | e4 d2B2 | c8- | c4 z4 |]`
  },
  {
    titulo: "Ode à Alegria (Beethoven)",
    bpm: 114,
    abc: `T: Ode a Alegria
M: 4/4
L: 1/4
Q: 1/4=114
K: C
E E F G | G F E D | C C D E | E3/2 D/2 D2 |
E E F G | G F E D | C C D E | D3/2 C/2 C2 |`
  }
];

// Elementos UI
let barraFlutuante, gavetaABC, selectMusica, textareaABC, btnPlay, btnGaveta;
let gavetaAberta = false;

function setup() {
  let w = windowWidth > 0 ? windowWidth : 360;
  let h = windowHeight > 0 ? windowHeight : 640;
  createCanvas(w, h);
  colorMode(HSB, 360, 100, 100, 100);

  criarParticulas();
  criarPainelDelicado();
  carregarMusicaABC(BIBLIOTECA_ABC[0].abc, BIBLIOTECA_ABC[0].bpm);
}

function criarParticulas() {
  particulas = [];
  for (let i = 0; i < 24; i++) {
    particulas.push({
      x: random(width),
      y: random(height),
      r: random(2, 4.2),
      velY: random(0.18, 0.45),
      fase: random(TWO_PI)
    });
  }
}

// ==========================================
// PAINEL MINIMALISTA E LEGÍVEL
// ==========================================
function criarPainelDelicado() {
  let container = createDiv('');
  container.style('position', 'fixed');
  container.style('top', '14px');
  container.style('left', '50%');
  container.style('transform', 'translateX(-50%)');
  container.style('width', 'min(340px, calc(100vw - 24px))');
  container.style('z-index', '100');
  container.style('font-family', 'sans-serif');

  barraFlutuante = createDiv('');
  barraFlutuante.parent(container);
  barraFlutuante.style('display', 'flex');
  barraFlutuante.style('align-items', 'center');
  barraFlutuante.style('justify-content', 'space-between');
  barraFlutuante.style('gap', '6px');
  barraFlutuante.style('padding', '6px 10px');
  barraFlutuante.style('border-radius', '999px');
  barraFlutuante.style('background', 'rgba(20, 32, 44, 0.75)');
  barraFlutuante.style('backdrop-filter', 'blur(10px)');
  barraFlutuante.style('border', '1px solid rgba(255, 245, 220, 0.22)');
  barraFlutuante.style('box-shadow', '0 4px 16px rgba(0,0,0,0.28)');

  btnPlay = createButton('▶ Tocar');
  btnPlay.parent(barraFlutuante);
  estilizarPilula(btnPlay, 'rgba(245, 215, 145, 0.92)', '#1b2631', true);
  btnPlay.mousePressed(alternarExecucao);

  selectMusica = createSelect();
  selectMusica.parent(barraFlutuante);
  selectMusica.style('flex', '1');
  selectMusica.style('min-width', '0');
  selectMusica.style('background', 'rgba(18, 28, 38, 0.92)');
  selectMusica.style('color', '#f7f3e8');
  selectMusica.style('border', '1px solid rgba(255,255,255,0.12)');
  selectMusica.style('border-radius', '999px');
  selectMusica.style('padding', '4px 8px');
  selectMusica.style('font-size', '11.5px');
  selectMusica.style('outline', 'none');
  selectMusica.style('cursor', 'pointer');

  for (let i = 0; i < BIBLIOTECA_ABC.length; i++) {
    selectMusica.option(BIBLIOTECA_ABC[i].titulo, i);
  }

  let opcoes = selectMusica.elt.querySelectorAll('option');
  for (let opt of opcoes) {
    opt.style.backgroundColor = '#16222f';
    opt.style.color = '#f7f3e8';
  }

  selectMusica.changed(() => {
    let idx = int(selectMusica.value());
    let item = BIBLIOTECA_ABC[idx];
    textareaABC.value(item.abc);
    carregarMusicaABC(item.abc, item.bpm);
  });

  btnGaveta = createButton('✎ ABC');
  btnGaveta.parent(barraFlutuante);
  estilizarPilula(btnGaveta, 'rgba(255, 255, 255, 0.14)', '#f7f3e8', false);
  btnGaveta.mousePressed(() => {
    gavetaAberta = !gavetaAberta;
    gavetaABC.style('display', gavetaAberta ? 'block' : 'none');
  });

  gavetaABC = createDiv('');
  gavetaABC.parent(container);
  gavetaABC.style('display', 'none');
  gavetaABC.style('margin-top', '8px');
  gavetaABC.style('padding', '10px 12px');
  gavetaABC.style('border-radius', '14px');
  gavetaABC.style('background', 'rgba(18, 28, 38, 0.88)');
  gavetaABC.style('backdrop-filter', 'blur(10px)');
  gavetaABC.style('border', '1px solid rgba(255, 245, 220, 0.18)');
  gavetaABC.style('color', '#f4efe6');
  gavetaABC.style('font-size', '11px');

  let dica = createDiv('Cole ou edite sua melodia em notação ABC:');
  dica.parent(gavetaABC);
  dica.style('margin-bottom', '6px');
  dica.style('opacity', '0.85');

  textareaABC = createElement('textarea', BIBLIOTECA_ABC[0].abc);
  textareaABC.parent(gavetaABC);
  textareaABC.attribute('rows', '5');
  textareaABC.style('width', '100%');
  textareaABC.style('box-sizing', 'border-box');
  textareaABC.style('padding', '7px');
  textareaABC.style('border-radius', '8px');
  textareaABC.style('border', '1px solid rgba(255,255,255,0.15)');
  textareaABC.style('background', 'rgba(10, 16, 22, 0.75)');
  textareaABC.style('color', '#e9edc9');
  textareaABC.style('font-family', 'monospace');
  textareaABC.style('font-size', '11px');
  textareaABC.style('resize', 'vertical');

  let btnPlantar = createButton('🌸 Florescer partitura');
  btnPlantar.parent(gavetaABC);
  estilizarPilula(btnPlantar, 'rgba(138, 190, 155, 0.88)', '#12221a', true);
  btnPlantar.style('width', '100%');
  btnPlantar.style('margin-top', '7px');
  btnPlantar.mousePressed(() => {
    carregarMusicaABC(textareaABC.value(), null);
  });
}

function estilizarPilula(btn, bg, cor, negrito) {
  btn.style('background', bg);
  btn.style('color', cor);
  btn.style('border', 'none');
  btn.style('border-radius', '999px');
  btn.style('padding', '5px 11px');
  btn.style('font-size', '11px');
  btn.style('cursor', 'pointer');
  if (negrito) btn.style('font-weight', 'bold');
}

// ==========================================
// PARSER COMPLETO DE NOTAÇÃO ABC
// ==========================================
function parseABC(texto) {
  let linhas = texto.split('\n');
  let unidadePadrao = 0.25;
  let tonalidade = 'C';
  let corpoMusical = '';
  let bpmDetectado = null;
  compassoAtual = '4/4';

  for (let linha of linhas) {
    linha = linha.trim();
    if (!linha || linha.startsWith('%')) continue;

    if (linha.startsWith('L:')) {
      let partes = linha.substring(2).trim().split('/');
      if (partes.length === 2) {
        unidadePadrao = parseFloat(partes[0]) / parseFloat(partes[1]);
      }
    } else if (linha.startsWith('M:')) {
      compassoAtual = linha.substring(2).trim();
    } else if (linha.startsWith('Q:')) {
      let qVal = linha.substring(2).trim();
      if (qVal.includes('=')) {
        let [figStr, bpmStr] = qVal.split('=');
        let numBpm = parseFloat(bpmStr);
        let figFrac = 0.25;
        if (figStr.includes('/')) {
          let [n, d] = figStr.split('/');
          figFrac = parseFloat(n) / parseFloat(d);
        }
        if (!isNaN(numBpm)) {
          bpmDetectado = numBpm * (figFrac / 0.25);
        }
      } else {
        let numBpm = parseFloat(qVal);
        if (!isNaN(numBpm)) bpmDetectado = numBpm;
      }
    } else if (linha.startsWith('K:')) {
      tonalidade = linha.substring(2).trim().split(/\s+/)[0];
    } else if (/^[A-Za-z]:/.test(linha)) {
      continue;
    } else {
      corpoMusical += ' ' + linha;
    }
  }

  tonalidadeAtual = tonalidade;
  if (bpmDetectado) bpm = bpmDetectado;

  // Ignora cifras entre aspas caso alguém cole uma partitura cifrada
  corpoMusical = corpoMusical.replace(/"[^"]*"/g, '');
  // Expande trechos entre repetições |: ... :|
  corpoMusical = corpoMusical.replace(/\|:([\s\S]*?):\|/g, '$1 | $1');

  const armaduras = {
    'G': { F: 1 }, 'Em': { F: 1 },
    'D': { F: 1, C: 1 }, 'Bm': { F: 1, C: 1 },
    'A': { F: 1, C: 1, G: 1 }, 'F#m': { F: 1, C: 1, G: 1 },
    'E': { F: 1, C: 1, G: 1, D: 1 }, 'C#m': { F: 1, C: 1, G: 1, D: 1 },
    'B': { F: 1, C: 1, G: 1, D: 1, A: 1 }, 'G#m': { F: 1, C: 1, G: 1, D: 1, A: 1 },
    'F': { B: -1 }, 'Dm': { B: -1 },
    'Bb': { B: -1, E: -1 }, 'Gm': { B: -1, E: -1 },
    'Eb': { B: -1, E: -1, A: -1 }, 'Cm': { B: -1, E: -1, A: -1 },
    'Ab': { B: -1, E: -1, A: -1, D: -1 }, 'Fm': { B: -1, E: -1, A: -1, D: -1 }
  };
  let acidentesClave = armaduras[tonalidade] || {};

  // Separa por compassos (|) para respeitar acidentes ocorrentes dentro do compasso
  let compassosRaw = corpoMusical.split('|');
  let resultado = [];

  const mapaEspecie = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const semitonsBase = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  for (let comp of compassosRaw) {
    let acidentesCompasso = {};
    let tempoNoCompasso = 0;
    let regex = /([\^_=]?)([A-Ga-gz])([,']*)(\d*(?:\/\d*)?)/g;
    let match;

    while ((match = regex.exec(comp)) !== null) {
      let acidenteStr = match[1];
      let letra = match[2];
      let oitavaMod = match[3];
      let durStr = match[4];

      let multDur = 1;
      if (durStr) {
        if (durStr.includes('/')) {
          let [num, den] = durStr.split('/');
          multDur = (num === '' ? 1 : parseFloat(num)) / (den === '' ? 2 : parseFloat(den));
        } else {
          multDur = parseFloat(durStr);
        }
      }
      let duracaoBeats = multDur * (unidadePadrao / 0.25);

      if (letra === 'z') {
        resultado.push({
          pausa: true,
          duracao: duracaoBeats,
          inicioCompasso: tempoNoCompasso === 0
        });
        tempoNoCompasso += duracaoBeats;
        continue;
      }

      let notaBase = letra.toUpperCase();
      let especie = mapaEspecie[notaBase];
      let oitava = (letra === notaBase) ? 4 : 5;
      for (let ch of oitavaMod) {
        if (ch === ',') oitava--;
        if (ch === "'") oitava++;
      }

      let chaveNota = notaBase + oitava;
      if (acidenteStr === '^') acidentesCompasso[chaveNota] = 1;
      else if (acidenteStr === '_') acidentesCompasso[chaveNota] = -1;
      else if (acidenteStr === '=') acidentesCompasso[chaveNota] = 0;

      let alteracao = (acidentesCompasso[chaveNota] !== undefined)
        ? acidentesCompasso[chaveNota]
        : (acidentesClave[notaBase] || 0);

      let midi = (oitava + 1) * 12 + semitonsBase[notaBase] + alteracao;
      let freq = 440 * Math.pow(2, (midi - 69) / 12);

      resultado.push({
        pausa: false,
        notaBase,
        especie,
        midi,
        freq,
        duracao: duracaoBeats,
        inicioCompasso: tempoNoCompasso === 0
      });
      tempoNoCompasso += duracaoBeats;
    }
  }

  return resultado;
}

// ==========================================
// 1 FLOR = 1 NOTA EXATA (TRANSIÇÃO SUAVE POR FRASE)
// ==========================================
function carregarMusicaABC(textoABC, novoBpm) {
  if (novoBpm) bpm = novoBpm;
  notasSequencia = parseABC(textoABC);
  indiceNotaAtual = 0;
  tempoProximaNota = millis();
  fraseAtualIdx = -1;
  ultimaFlorAtiva = null;
  trilhasLuz = [];

  frasesMusica = [];
  let fraseAtual = [];
  let contagemNotas = 0;

  for (let i = 0; i < notasSequencia.length; i++) {
    let ev = notasSequencia[i];
    ev.indiceGlobal = i;
    fraseAtual.push(ev);
    if (!ev.pausa) contagemNotas++;

    // Quebra frases de forma natural (em torno de 10 a 12 notas, preferindo pausas)
    if ((contagemNotas >= 10 && ev.pausa) || contagemNotas >= 12) {
      frasesMusica.push(fraseAtual);
      fraseAtual = [];
      contagemNotas = 0;
    }
  }
  if (fraseAtual.length > 0) {
    frasesMusica.push(fraseAtual);
  }

  for (let fIdx = 0; fIdx < frasesMusica.length; fIdx++) {
    for (let ev of frasesMusica[fIdx]) {
      ev.fraseIdx = fIdx;
    }
  }

  plantarFrase(0);
}

function plantarFrase(fIdx) {
  if (fIdx === fraseAtualIdx || !frasesMusica[fIdx]) return;
  fraseAtualIdx = fIdx;

  // Move flores antigas para recolhimento suave em vez de apagar bruscamente
  for (let fAntiga of flores) {
    fAntiga.saindo = true;
    floresSaindo.push(fAntiga);
  }
  flores = [];
  ultimaFlorAtiva = null;

  let eventosFrase = frasesMusica[fIdx];
  let notasDaFrase = eventosFrase.filter(n => !n.pausa);
  if (notasDaFrase.length === 0) return;

  let todasNotas = notasSequencia.filter(n => !n.pausa);
  let minMidi = min(todasNotas.map(n => n.midi));
  let maxMidi = max(todasNotas.map(n => n.midi));
  if (minMidi === maxMidi) {
    minMidi -= 5;
    maxMidi += 5;
  }

  let totalFrase = notasDaFrase.length;
  let margemX = max(36, width * 0.09);
  let larguraUtil = width - margemX * 2;

  for (let i = 0; i < totalFrase; i++) {
    let item = notasDaFrase[i];

    let basePos = totalFrase === 1 ? width / 2 : margemX + (i / (totalFrase - 1)) * larguraUtil;
    let px = constrain(basePos + random(-8, 8), 28, width - 28);

    // Altura do caule = altura/oitava da nota
    let py = map(item.midi, minMidi, maxMidi, height * 0.75, height * 0.34);
    py = constrain(py + random(-6, 6), height * 0.31, height * 0.77);

    // Amplitude do balanço = duração da nota
    let ampBalanco = constrain(map(item.duracao, 0.25, 2.5, 5, 17), 5, 19);

    flores.push({
      indiceGlobal: item.indiceGlobal,
      x: px,
      y: py,
      tamanho: random(21, 27),
      cor: paleta[item.especie % paleta.length],
      especie: item.especie,
      freq: item.freq,
      duracaoSeg: (60 / bpm) * item.duracao,
      curva: random(-20, 20),
      balanco: ampBalanco,
      fase: random(TWO_PI),
      espessura: random(1.8, 2.4),
      lado: random() > 0.5 ? 1 : -1,
      escala: 0.02,
      atrasoBroto: i * 2, // Broto orgânico em onda da esquerda para a direita
      brilho: 0,
      opacidade: 100
    });
  }
}

// ==========================================
// DESENHO E SEQUENCIADOR
// ==========================================
function draw() {
  background(210, 48, 22, 100);

  noStroke();
  fill(195, 42, 32, 40);
  ellipse(width * 0.5, height * 0.85, width * 1.4, height * 0.65);

  desenharColina(height * 0.83, 25, 0.008, color(175, 45, 26, 100));

  for (let p of particulas) {
    p.y -= p.velY;
    p.x += sin(frameCount * 0.02 + p.fase) * 0.35;
    if (p.y < -10) {
      p.y = height + 10;
      p.x = random(width);
    }
    fill(45, 45, 100, 55);
    circle(p.x, p.y, p.r);
  }

  // Sequenciador musical com fraseado expresso
  if (tocando && notasSequencia.length > 0 && millis() >= tempoProximaNota) {
    let evento = notasSequencia[indiceNotaAtual];
    let duracaoMs = (60000 / bpm) * evento.duracao;

    if (evento.fraseIdx !== fraseAtualIdx) {
      plantarFrase(evento.fraseIdx);
    }

    // Acompanhamento harmônico suave no início de cada compasso
    if (evento.inicioCompasso) {
      tocarAcompanhamentoHarmonico(indiceNotaAtual, duracaoMs / 1000);
    }

    if (!evento.pausa) {
      // Dinâmica musical: notas no início do compasso e notas longas cantam com mais expressividade
      let expresso = evento.inicioCompasso ? 1.15 : (evento.duracao >= 1 ? 1.05 : 0.88);
      tocarNotaSintetizada(evento.freq, duracaoMs / 1000, expresso);

      for (let f of flores) {
        if (f.indiceGlobal === evento.indiceGlobal) {
          // Conecta a nota anterior à atual com um fio dourado efêmero
          if (ultimaFlorAtiva && ultimaFlorAtiva !== f) {
            trilhasLuz.push({
              x1: ultimaFlorAtiva.x + ultimaFlorAtiva.curva,
              y1: ultimaFlorAtiva.y,
              x2: f.x + f.curva,
              y2: f.y,
              vida: 1.0
            });
          }
          f.brilho = 1.0;
          f.escala = max(f.escala, 0.85);
          ultimaFlorAtiva = f;
          break;
        }
      }
    } else {
      // Pausa respiratória: encerra a ligação da frase atual
      ultimaFlorAtiva = null;
    }

    tempoProximaNota = millis() + duracaoMs;
    indiceNotaAtual = (indiceNotaAtual + 1) % notasSequencia.length;
  }

  // Desenha fios de ligação melódica entre notas da mesma frase
  for (let i = trilhasLuz.length - 1; i >= 0; i--) {
    let t = trilhasLuz[i];
    t.vida -= 0.025;
    if (t.vida <= 0) {
      trilhasLuz.splice(i, 1);
      continue;
    }
    noFill();
    stroke(45, 45, 100, t.vida * 42);
    strokeWeight(1.5);
    let midX = (t.x1 + t.x2) * 0.5;
    let midY = min(t.y1, t.y2) - 24;
    bezier(t.x1, t.y1, midX, midY, midX, midY, t.x2, t.y2);
  }

  // Flores da frase anterior recolhendo suavemente
  for (let i = floresSaindo.length - 1; i >= 0; i--) {
    let fs = floresSaindo[i];
    fs.escala = lerp(fs.escala, 0, 0.14);
    fs.opacidade = lerp(fs.opacidade, 0, 0.16);
    fs.brilho = lerp(fs.brilho, 0, 0.12);
    if (fs.opacidade < 3) {
      floresSaindo.splice(i, 1);
      continue;
    }
    desenharFlor(fs);
  }

  // Flores ativas da frase atual
  let floresOrdenadas = [...flores].sort((a, b) => a.y - b.y);
  for (let f of floresOrdenadas) {
    if (f.atrasoBroto > 0) {
      f.atrasoBroto--;
    } else {
      f.escala = lerp(f.escala, 1, 0.11);
    }
    f.brilho = lerp(f.brilho, 0, 0.042);
    desenharFlor(f);
  }

  desenharColina(height * 0.89, 18, 0.012, color(160, 52, 18, 100));
}

function desenharColina(alturaBase, amplitude, freq, cor) {
  fill(cor);
  noStroke();
  beginShape();
  vertex(0, height);
  for (let x = 0; x <= width + 20; x += 20) {
    let y = alturaBase + sin(x * freq + alturaBase) * amplitude;
    vertex(x, y);
  }
  vertex(width, height);
  endShape(CLOSE);
}

// ==========================================
// 7 ESPÉCIES DELICADAS E TRANSLÚCIDAS
// ==========================================
function desenharFlor(f) {
  let alfa = f.opacidade !== undefined ? f.opacidade / 100 : 1;
  let baseX = f.x;
  let baseY = height;
  let vento = sin(frameCount * 0.025 + f.fase) * f.balanco;
  let topoX = f.x + f.curva + vento;
  let topoY = lerp(height, f.y, f.escala);

  let cx1 = baseX + f.curva * 0.15;
  let cy1 = lerp(baseY, topoY, 0.35);
  let cx2 = topoX - f.curva * 0.25;
  let cy2 = lerp(baseY, topoY, 0.7);

  noFill();
  stroke(145, 48 - f.brilho * 18, 58 + f.brilho * 32, 90 * alfa);
  strokeWeight(f.espessura + f.brilho * 0.8);
  bezier(baseX, baseY, cx1, cy1, cx2, cy2, topoX, topoY);

  let lx1 = bezierPoint(baseX, cx1, cx2, topoX, 0.45);
  let ly1 = bezierPoint(baseY, cy1, cy2, topoY, 0.45);
  desenharFolha(lx1, ly1, f.lado, vento, f.escala, alfa);

  let lx2 = bezierPoint(baseX, cx1, cx2, topoX, 0.68);
  let ly2 = bezierPoint(baseY, cy1, cy2, topoY, 0.68);
  desenharFolha(lx2, ly2, -f.lado, vento, f.escala * 0.85, alfa);

  push();
  translate(topoX, topoY);
  rotate(vento * 0.015);
  scale(f.escala * (1 + f.brilho * 0.18));
  noStroke();

  fill(f.cor, 65 - f.brilho * 25, 95, (18 + f.brilho * 50) * alfa);
  circle(0, 0, f.tamanho * (2.5 + f.brilho * 1.9));

  if (f.brilho > 0.05) {
    fill(45, 25, 100, f.brilho * 38 * alfa);
    circle(0, 0, f.tamanho * (1.4 + f.brilho * 1.0));
  }

  let sat = max(32, 68 - f.brilho * 26);
  let bri = min(100, 95 + f.brilho * 12);

  if (f.especie === 0) {
    fill(f.cor, sat, bri, 72 * alfa);
    for (let i = 0; i < 8; i++) {
      ellipse(0, -f.tamanho * 0.52, f.tamanho * 0.55, f.tamanho * 1.05);
      rotate(TWO_PI / 8);
    }
    rotate(PI / 8);
    fill(f.cor, sat * 0.6, 100, 85 * alfa);
    for (let i = 0; i < 8; i++) {
      ellipse(0, -f.tamanho * 0.36, f.tamanho * 0.38, f.tamanho * 0.72);
      rotate(TWO_PI / 8);
    }
  } else if (f.especie === 1) {
    fill(f.cor, sat * 0.8, 100, 82 * alfa);
    for (let i = 0; i < 12; i++) {
      ellipse(0, -f.tamanho * 0.58, f.tamanho * 0.24, f.tamanho * 1.15);
      rotate(TWO_PI / 12);
    }
  } else if (f.especie === 2) {
    fill(f.cor, sat, bri, 78 * alfa);
    for (let i = 0; i < 5; i++) {
      ellipse(0, -f.tamanho * 0.48, f.tamanho * 0.72, f.tamanho * 0.95);
      rotate(TWO_PI / 5);
    }
  } else if (f.especie === 3) {
    fill(f.cor, sat, bri, 76 * alfa);
    for (let i = 0; i < 6; i++) {
      ellipse(0, -f.tamanho * 0.52, f.tamanho * 0.38, f.tamanho * 1.08);
      rotate(TWO_PI / 6);
    }
  } else if (f.especie === 4) {
    fill(f.cor, sat, bri, 76 * alfa);
    for (let i = 0; i < 4; i++) {
      ellipse(0, -f.tamanho * 0.46, f.tamanho * 0.76, f.tamanho * 0.88);
      rotate(TWO_PI / 4);
    }
    rotate(PI / 4);
    fill(f.cor, sat * 0.6, 100, 75 * alfa);
    for (let i = 0; i < 4; i++) {
      ellipse(0, -f.tamanho * 0.34, f.tamanho * 0.42, f.tamanho * 0.62);
      rotate(TWO_PI / 4);
    }
  } else if (f.especie === 5) {
    fill(f.cor, sat, bri, 78 * alfa);
    for (let i = 0; i < 7; i++) {
      ellipse(0, -f.tamanho * 0.5, f.tamanho * 0.46, f.tamanho * 0.96);
      rotate(TWO_PI / 7);
    }
  } else {
    fill(f.cor, sat * 0.85, 100, 78 * alfa);
    for (let i = 0; i < 10; i++) {
      ellipse(0, -f.tamanho * 0.54, f.tamanho * 0.32, f.tamanho * 1.02);
      rotate(TWO_PI / 10);
    }
  }

  fill(25, 75, 25, 95 * alfa);
  circle(0, 0, f.tamanho * 0.36);
  fill(44, 85 - f.brilho * 45, 100, 100 * alfa);
  circle(0, 0, f.tamanho * (0.2 + f.brilho * 0.08));

  pop();
}

function desenharFolha(x, y, lado, vento, escala, alfa) {
  push();
  translate(x, y);
  scale(lado * escala, escala);
  rotate(-0.45 + vento * 0.01);
  noStroke();
  fill(142, 52, 55, 90 * alfa);
  ellipse(12, 0, 24, 9);
  fill(142, 40, 72, 50 * alfa);
  ellipse(11, -1, 17, 3);
  pop();
}

// ==========================================
// ÁUDIO EXPRESSIVO COM LEGATO E REVERB SUAVE
// ==========================================
function iniciarAudio() {
  if (!audioCtx) {
    let AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();

    masterFilter = audioCtx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = 1550;
    masterFilter.Q.value = 0.6;
    masterFilter.connect(audioCtx.destination);

    // Reverberação acústica suave para conectar as notas (efeito sala de concerto)
    reverbNode = audioCtx.createConvolver();
    let taxa = audioCtx.sampleRate;
    let duracaoRev = 1.6;
    let impulso = audioCtx.createBuffer(2, taxa * duracaoRev, taxa);
    for (let canal = 0; canal < 2; canal++) {
      let dados = impulso.getChannelData(canal);
      for (let i = 0; i < dados.length; i++) {
        dados[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dados.length, 2.4);
      }
    }
    reverbNode.buffer = impulso;

    reverbGain = audioCtx.createGain();
    reverbGain.gain.value = 0.24;
    reverbNode.connect(reverbGain);
    reverbGain.connect(masterFilter);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function alternarExecucao() {
  iniciarAudio();
  tocando = !tocando;
  if (tocando) {
    tempoProximaNota = millis();
    btnPlay.html('⏸ Pausar');
  } else {
    btnPlay.html('▶ Tocar');
  }
}

function tocarAcompanhamentoHarmonico(passo, duracaoSeg) {
  try {
    iniciarAudio();
    if (!audioCtx) return;

    // Progressões suaves adaptadas à tonalidade da música
    const acordesPorTom = {
      'Am': [
        [110.00, 220.00, 261.63], // Am
        [87.31,  174.61, 220.00], // F
        [82.41,  207.65, 246.94], // E
        [110.00, 220.00, 261.63]  // Am
      ],
      'G': [
        [98.00,  196.00, 246.94], // G
        [130.81, 196.00, 261.63], // C
        [73.42,  185.00, 220.00], // D
        [98.00,  196.00, 246.94]  // G
      ],
      'C': [
        [130.81, 196.00, 261.63], // C
        [87.31,  174.61, 220.00], // F
        [98.00,  196.00, 246.94], // G
        [130.81, 196.00, 261.63]  // C
      ]
    };

    let lista = acordesPorTom[tonalidadeAtual] || acordesPorTom['Am'];
    let acorde = lista[floor(passo / 3) % lista.length];
    let agora = audioCtx.currentTime;
    let dur = max(0.45, duracaoSeg * 1.8);

    for (let idx = 0; idx < acorde.length; idx++) {
      let osc = audioCtx.createOscillator();
      let gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(acorde[idx], agora + idx * 0.045); // Leve arpejo de harpa/piano

      let vol = idx === 0 ? 0.065 : 0.028;
      gain.gain.setValueAtTime(0.0001, agora + idx * 0.045);
      gain.gain.linearRampToValueAtTime(vol, agora + idx * 0.045 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, agora + idx * 0.045 + dur);

      osc.connect(gain);
      gain.connect(masterFilter);
      if (reverbNode) gain.connect(reverbNode);

      osc.start(agora + idx * 0.045);
      osc.stop(agora + idx * 0.045 + dur + 0.05);
    }
  } catch (e) {}
}

function tocarNotaSintetizada(freq, duracaoSeg, expressao = 1.0) {
  try {
    iniciarAudio();
    if (!audioCtx) return;

    let agora = audioCtx.currentTime;
    let ehGrave = freq < 210;

    let osc1 = audioCtx.createOscillator();
    let osc2 = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    let gain2 = audioCtx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, agora);

    osc2.type = ehGrave ? 'triangle' : 'sine';
    osc2.frequency.setValueAtTime(freq * 2, agora);
    gain2.gain.value = ehGrave ? 0.13 : 0.18;

    // Legato: nota sustenta um pouco além do tempo exato para se fundir com a próxima
    let sustain = constrain(duracaoSeg * 1.28, 0.24, 1.6);
    let picoVol = (ehGrave ? 0.22 : 0.15) * expressao;

    gain.gain.setValueAtTime(0.0001, agora);
    gain.gain.linearRampToValueAtTime(picoVol, agora + 0.024);
    gain.gain.exponentialRampToValueAtTime(picoVol * 0.55, agora + sustain * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, agora + sustain);

    osc1.connect(gain);
    osc2.connect(gain2);
    gain2.connect(gain);
    gain.connect(masterFilter);
    if (reverbNode) gain.connect(reverbNode);

    osc1.start(agora);
    osc2.start(agora);
    osc1.stop(agora + sustain + 0.06);
    osc2.stop(agora + sustain + 0.06);
  } catch (e) {}
}

function mousePressed() {
  if (mouseY < 65) return;
  if (gavetaAberta && mouseY < 260) return;

  for (let f of flores) {
    let d = dist(mouseX, mouseY, f.x + f.curva, f.y);
    if (d < f.tamanho * 1.5) {
      f.brilho = 1.0;
      tocarNotaSintetizada(f.freq, max(0.45, f.duracaoSeg), 1.1);
      break;
    }
  }
}

function windowResized() {
  if (windowWidth > 0 && windowHeight > 0) {
    resizeCanvas(windowWidth, windowHeight);
    let atual = fraseAtualIdx;
    fraseAtualIdx = -1;
    plantarFrase(atual >= 0 ? atual : 0);
  }
}