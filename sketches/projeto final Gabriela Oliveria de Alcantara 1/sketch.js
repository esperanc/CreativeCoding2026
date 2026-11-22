// ============================================================================
//  O poema que se escreve sozinho
//  Programação Criativa 2026 — projeto final, 1ª entrega
//
//  Poema: Gabriela Oliveira de Alcantara (autoria própria)
//  Código desenvolvido com apoio de IA (Claude). Detalhes no README.md.
//
//  Ideia: cada verso é formado por "folhas" (partículas) que estavam à deriva
//  e se reúnem para escrever o texto. Quando a estrofe termina, um vento
//  varre a tela da esquerda para a direita e leva as letras embora.
// ============================================================================

// A fonte vem de CDN (nenhum arquivo de fonte vai no zip).
const URL_FONTE =
  'https://cdn.jsdelivr.net/npm/@expo-google-fonts/young-serif@0.4.0/400Regular/YoungSerif_400Regular.ttf';

const POEMA = [
  [
    'Em meus galhos te dei um doce ninho,',
    'Vi-te eclodir, frágil, para a vida;',
    'Jornada breve, tão corrida,',
    'Mas em mim coube inteira, passarinho.',
  ],
  [
    'Ao teu primeiro voo pelo espaço,',
    'A achar a tua amada com primor;',
    'E juntos construíram, com amor,',
    'Mais um berço de palha em meu abraço.',
  ],
  [
    'Mas ao sentir teu bater derradeiro,',
    'Que dor imensa de ser imortal,',
    'Chorando a teu destino passageiro.',
  ],
  [
    'Mas o tempo não dita o que é vital:',
    'Te amei, meu pequenino companheiro,',
    'E sei que tu me amaste até o final.',
  ],
];

// ---------------------------------------------------------------- parâmetros
const COR_FUNDO = '#0f1f19';

// Cores por "nível" da partícula (0 = à deriva, 1 = a caminho, 2 = no texto)
// e por tom (0 = verde/claro, 1 = âmbar).
const CORES = [
  'rgba(118, 160, 118, 0.50)', 'rgba(214, 168, 86, 0.48)',
  'rgba(170, 205, 160, 0.80)', 'rgba(236, 190, 100, 0.85)',
  'rgba(238, 241, 226, 1.00)', 'rgba(240, 192, 98, 1.00)',
];
const PROB_AMBAR = 0.22;

const ESPACAMENTO = 0.075;      // distância entre pontos ≈ ESPACAMENTO × tamanho da fonte
const LIMITE_PONTOS = 7000;     // teto de pontos por estrofe (desempenho)

// Tempos (ms)
const T_INICIO = 1800;          // folhas à deriva antes do primeiro verso
const T_ENTRE_VERSOS = 2700;
const T_ESCRITA = 1200;         // tempo que a "escrita" leva para varrer um verso
const T_LEITURA = 4800;         // estrofe completa na tela
const T_VENTO = 1500;           // tempo do vento para levar a estrofe
const T_PAUSA = 2200;
const T_PAUSA_FINAL = 6500;

// Estados de uma partícula
const LIVRE = 0, ALVO = 1, RESERVADA = 2;
// Fases do roteiro
const F_INICIO = 0, F_ESCREVENDO = 1, F_LENDO = 2, F_VENTO = 3, F_PAUSA = 4;

// ------------------------------------------------------------------- estado
let fonte;
let pronto = false;
let reduzido = false;           // prefers-reduced-motion

let tam;                        // tamanho da fonte em pixels
let x0;                         // margem esquerda do bloco de texto
let estreito = false;           // tela estreita (celular em pé): cada verso vira 2 linhas
let linhasDe = [];              // linhasDe[e][v] = textos das linhas que compõem o verso
let estrofes = [];              // estrofes[e][v] = lista de pontos {x, y} do verso v

let N = 0;                      // número de partículas
let px, py, pvx, pvy;           // posição e velocidade
let ptx, pty;                   // alvo (ponto do texto)
let pEstado, pNivel, pTom;      // estado, nível de cor e tom
let pSemente, pQuando;          // variação individual e "relógio" individual
let livres = [];                // índices das partículas sem alvo

let fase, iEstrofe, iVerso, tFase, tProxVerso;
let tResize;

// -------------------------------------------------------------------- setup
async function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(Math.min(2, window.devicePixelRatio || 1));
  reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  background(COR_FUNDO);

  fonte = await loadFont(URL_FONTE);

  describe(
    'Poema de Gabriela Oliveira de Alcantara escrito por partículas que se ' +
    'reúnem para formar cada verso e depois se dispersam como folhas ao vento. ' +
    POEMA.map(e => e.join(' ')).join(' ')
  );

  montar();
  pronto = true;
}

function montar() {
  textFont(fonte);
  textAlign(LEFT, BASELINE);
  calcularTipografia();
  gerarPontos();
  criarParticulas();
  reiniciarRoteiro(millis());
}

// Em tela estreita, cada verso é dividido em duas linhas (perto do meio).
function dividir(verso) {
  const palavras = verso.split(' ');
  let melhor = 1, menorDif = Infinity;
  for (let i = 1; i < palavras.length; i++) {
    const a = palavras.slice(0, i).join(' ').length;
    const b = palavras.slice(i).join(' ').length;
    if (Math.abs(a - b) < menorDif) { menorDif = Math.abs(a - b); melhor = i; }
  }
  return [palavras.slice(0, melhor).join(' '), palavras.slice(melhor).join(' ')];
}

// Escolhe o tamanho da fonte para a linha mais longa caber na tela.
function calcularTipografia() {
  estreito = width < height * 0.9;
  linhasDe = POEMA.map(e => e.map(v => (estreito ? dividir(v) : [v])));

  const ref = 100;
  textSize(ref);
  let maior = 0, maxLinhas = 0;
  for (const e of linhasDe) {
    maxLinhas = Math.max(maxLinhas, e.reduce((s, v) => s + v.length, 0));
    for (const v of e) for (const l of v) maior = Math.max(maior, textWidth(l));
  }

  tam = ref * (width * 0.86) / maior;
  tam = Math.min(tam, (height * 0.8) / (maxLinhas * 1.75));
  x0 = (width - maior * tam / ref) / 2;
  textSize(tam);
}

// Transforma cada linha em uma nuvem de pontos sobre o contorno das letras.
function gerarPontos() {
  const espacamento = Math.max(tam * ESPACAMENTO, 2.8);
  const sf = 1 / espacamento;           // pontos por pixel de contorno
  const entrelinha = tam * 1.62;
  const folga = estreito ? tam * 0.5 : 0;   // respiro entre versos de 2 linhas

  estrofes = linhasDe.map(versos => {
    const nLinhas = versos.reduce((s, v) => s + v.length, 0);
    const altura = (nLinhas - 1) * entrelinha + (versos.length - 1) * folga;
    let y = height / 2 - altura / 2 + tam * 0.32;

    return versos.map(linhas => {
      const pts = [];
      for (const l of linhas) {
        for (const p of fonte.textToPoints(l, x0, y, { sampleFactor: sf })) {
          pts.push({ x: p.x, y: p.y });
        }
        y += entrelinha;
      }
      y += folga;
      return pts;
    });
  });

  // Se a tela for grande demais, afina os pontos de maneira uniforme.
  const maiorEstrofe = Math.max(...estrofes.map(totalDePontos));
  if (maiorEstrofe > LIMITE_PONTOS) {
    const fator = LIMITE_PONTOS / maiorEstrofe;
    estrofes = estrofes.map(e => e.map(pts => {
      const fica = [];
      let acc = 0;
      for (const p of pts) {
        acc += fator;
        if (acc >= 1) { acc -= 1; fica.push(p); }
      }
      return fica;
    }));
  }
}

function totalDePontos(estrofe) {
  return estrofe.reduce((soma, pts) => soma + pts.length, 0);
}

// Pool único de partículas: as que não estão no texto ficam à deriva.
function criarParticulas() {
  N = Math.ceil(Math.max(...estrofes.map(totalDePontos)) * 1.25) + 300;

  px = new Float32Array(N);  py = new Float32Array(N);
  pvx = new Float32Array(N); pvy = new Float32Array(N);
  ptx = new Float32Array(N); pty = new Float32Array(N);
  pSemente = new Float32Array(N);
  pQuando = new Float64Array(N);
  pEstado = new Uint8Array(N);
  pNivel = new Uint8Array(N);
  pTom = new Uint8Array(N);

  livres = [];
  for (let i = 0; i < N; i++) {
    px[i] = random(width);
    py[i] = random(height);
    pSemente[i] = random();
    pTom[i] = random() < PROB_AMBAR ? 1 : 0;
    livres.push(i);
  }
}

// ------------------------------------------------------------------ roteiro
function reiniciarRoteiro(agora) {
  fase = F_INICIO;
  iEstrofe = 0;
  iVerso = 0;
  tFase = agora;
}

function iniciarEstrofe(agora) {
  fase = F_ESCREVENDO;
  iVerso = 0;
  tProxVerso = agora;
  tFase = agora;
}

function atualizarRoteiro(agora) {
  if (fase === F_INICIO) {
    if (agora - tFase > T_INICIO) iniciarEstrofe(agora);

  } else if (fase === F_ESCREVENDO) {
    if (agora >= tProxVerso) {
      formarVerso(estrofes[iEstrofe][iVerso], agora);
      iVerso++;
      if (iVerso >= estrofes[iEstrofe].length) {
        fase = F_LENDO;
        tFase = agora;
      } else {
        tProxVerso = agora + T_ENTRE_VERSOS;
      }
    }

  } else if (fase === F_LENDO) {
    if (agora - tFase > T_LEITURA) {
      agendarVento(agora);
      fase = F_VENTO;
      tFase = agora;
    }

  } else if (fase === F_VENTO) {
    let restam = false;
    for (let i = 0; i < N; i++) {
      if (pEstado[i] !== LIVRE) {
        if (agora >= pQuando[i]) soltar(i); else restam = true;
      }
    }
    if (!restam && agora - tFase > T_VENTO) {
      fase = F_PAUSA;
      tFase = agora;
    }

  } else if (fase === F_PAUSA) {
    const ultima = iEstrofe === estrofes.length - 1;
    if (agora - tFase > (ultima ? T_PAUSA_FINAL : T_PAUSA)) {
      iEstrofe = ultima ? 0 : iEstrofe + 1;
      iniciarEstrofe(agora);
    }
  }
}

// Reserva uma partícula livre (a mais próxima entre algumas sorteadas) para
// cada ponto do verso. O atraso depende de x: o verso "se escreve" da esquerda
// para a direita.
function formarVerso(pts, agora) {
  let xmin = Infinity, xmax = -Infinity;
  for (const p of pts) { xmin = Math.min(xmin, p.x); xmax = Math.max(xmax, p.x); }
  const largura = Math.max(1, xmax - xmin);

  for (const p of pts) {
    const candidatas = Math.min(48, livres.length);
    let melhorK = -1, melhorD = Infinity;
    for (let c = 0; c < candidatas; c++) {
      const k = Math.floor(Math.random() * livres.length);
      const i = livres[k];
      const dx = px[i] - p.x, dy = py[i] - p.y;
      const d = dx * dx + dy * dy;
      if (d < melhorD) { melhorD = d; melhorK = k; }
    }
    if (melhorK < 0) break;

    const i = livres[melhorK];
    livres[melhorK] = livres[livres.length - 1];
    livres.pop();

    ptx[i] = p.x;
    pty[i] = p.y;
    pEstado[i] = RESERVADA;
    pQuando[i] = agora + ((p.x - xmin) / largura) * T_ESCRITA + Math.random() * 150;
  }
}

// O vento chega pela esquerda: cada partícula é solta em um momento que
// depende de sua posição horizontal.
function agendarVento(agora) {
  for (let i = 0; i < N; i++) {
    if (pEstado[i] !== LIVRE) {
      pQuando[i] = agora + (ptx[i] / width) * T_VENTO * 0.8 + Math.random() * 350;
    }
  }
}

function soltar(i) {
  const vento = tam * 0.022;
  pEstado[i] = LIVRE;
  pvx[i] += vento * (0.5 + Math.random() * 1.6);
  pvy[i] -= vento * Math.random() * 0.9;
  livres.push(i);
}

// --------------------------------------------------------------- partículas
function atualizarParticulas(agora, k) {
  const vmax = Math.max(tam * 0.22, Math.hypot(width, height) * 0.011);
  const forca = vmax * 0.04;
  const raioChegada = tam * 1.6;
  const amortec = Math.pow(0.978, k);
  const fluxo = reduzido ? 0.004 : 0.013;
  const t = agora * 0.0004;

  for (let i = 0; i < N; i++) {
    if (pEstado[i] === RESERVADA && agora >= pQuando[i]) pEstado[i] = ALVO;

    if (pEstado[i] === ALVO) {
      // "arrive": vai em direção ao alvo e desacelera ao chegar
      const dx = ptx[i] - px[i], dy = pty[i] - py[i];
      const d = Math.sqrt(dx * dx + dy * dy) + 0.0001;
      const v = vmax * (0.8 + 0.4 * pSemente[i]) * (d < raioChegada ? d / raioChegada : 1);

      let ax = (dx / d) * v - pvx[i];
      let ay = (dy / d) * v - pvy[i];
      const m = Math.sqrt(ax * ax + ay * ay);
      if (m > forca) { ax = (ax / m) * forca; ay = (ay / m) * forca; }

      pvx[i] += ax * k;
      pvy[i] += ay * k;
      pNivel[i] = d < 2.2 ? 2 : 1;

    } else {
      // à deriva: um campo de vento suave e uma leve tendência para a direita
      const ang = (Math.sin(px[i] * 0.0031 + t * 3.1) + Math.cos(py[i] * 0.0027 - t * 2.3)) * Math.PI;
      pvx[i] = pvx[i] * amortec + Math.cos(ang) * fluxo * k + 0.003 * k;
      pvy[i] = pvy[i] * amortec + Math.sin(ang) * fluxo * k - 0.0015 * k;
      pNivel[i] = 0;
    }

    px[i] += pvx[i] * k;
    py[i] += pvy[i] * k;

    if (pEstado[i] !== ALVO) {
      if (px[i] < -20) px[i] += width + 40; else if (px[i] > width + 20) px[i] -= width + 40;
      if (py[i] < -20) py[i] += height + 40; else if (py[i] > height + 20) py[i] -= height + 40;
    }
  }
}

function desenharParticulas(agora) {
  const ctx = drawingContext;
  const r = Math.max(0.9, tam * 0.0165);
  const tr = agora * 0.0017;
  const TAU = Math.PI * 2;

  for (let b = 0; b < 6; b++) {
    const nivel = b >> 1, tom = b & 1;
    const raio = nivel === 0 ? r * 1.12 : r;
    ctx.fillStyle = CORES[b];
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      if (pNivel[i] !== nivel || pTom[i] !== tom) continue;
      let x = px[i], y = py[i];
      if (nivel === 2 && !reduzido) {
        // o texto "respira": cada ponto oscila uma fração de pixel
        const s = pSemente[i] * 50;
        x += Math.sin(tr + s) * 0.55;
        y += Math.cos(tr * 1.3 + s) * 0.55;
      }
      ctx.moveTo(x + raio, y);
      ctx.arc(x, y, raio, 0, TAU);
    }
    ctx.fill();
  }
}

// --------------------------------------------------------------------- draw
function draw() {
  background(COR_FUNDO);
  if (!pronto) return;

  const agora = millis();
  const k = constrain(deltaTime / 16.667, 0.4, 3);

  atualizarRoteiro(agora);
  atualizarParticulas(agora, k);
  desenharParticulas(agora);
}

// ------------------------------------------------------------------ eventos
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  pronto = false;
  clearTimeout(tResize);
  tResize = setTimeout(() => { montar(); pronto = true; }, 250);
}

// Tecla S: salva o quadro atual como thumbnail.png
function keyPressed() {
  if (key === 's' || key === 'S') saveCanvas('thumbnail', 'png');
}
