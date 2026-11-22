// Céu: estrelas, cometa, e lá no fundo um solzinho e alguns planetas.
// A parte pura (posições) roda no Node; a parte p5 desenha.

// Sol e planetas de fundo. Distâncias × RAIO. Tudo mora além de 10 × RAIO:
// a câmera orbita entre 1,6 e 8, então nada daqui passa na frente do planeta.
const FUNDO = {
  sol: { dist: 26, raio: 1.2 },
  planetas: { quantidade: 3, distMin: 14, distMax: 18, raioMin: 0.3, raioMax: 0.6, anguloMinDoSol: Math.PI / 3 },
};

// O sol visível fica exatamente na direção da luz: é a causa do dia/noite.
function posicaoDoSol(sol, dist) {
  const n = normalizar(sol);
  return [n[0] * dist, n[1] * dist, n[2] * dist];
}

// n direções unitárias, cada uma a pelo menos anguloMinDoSol do sol (para não encostarem nele).
// `aleatorio` é uma função () => [0,1), injetável nos testes.
function direcoesDosPlanetas(sol, n, aleatorio) {
  const s = normalizar(sol);
  const limite = Math.cos(FUNDO.planetas.anguloMinDoSol);
  const dirs = [];
  while (dirs.length < n) {
    const theta = aleatorio() * Math.PI * 2;
    const phi = Math.acos(aleatorio() * 2 - 1);
    const d = pontoNaEsfera(theta, phi, 1);
    if (d[0] * s[0] + d[1] * s[1] + d[2] * s[2] <= limite) dirs.push(d);
  }
  return dirs;
}

if (typeof module !== 'undefined') {
  const g = require('./geometria.js');
  globalThis.normalizar = g.normalizar;
  globalThis.pontoNaEsfera = g.pontoNaEsfera;
  module.exports = { posicaoDoSol, direcoesDosPlanetas, FUNDO };
}

// ---------- estrelas ----------
// Campo de estrelas: pontos numa esfera enorme em volta do planeta.
let estrelas = [];

function criarEstrelas() {
  estrelas = [];
  const raioCeu = RAIO * 20;
  for (let i = 0; i < QTD.estrelas; i++) {
    // Distribuição uniforme na esfera (phi via acos para não juntar nos polos).
    const theta = random(TWO_PI);
    const phi = Math.acos(random(-1, 1));
    const sorte = random();
    let cor = [255, 255, 255];
    if (sorte < 0.08) cor = [190, 210, 255];      // azulada
    else if (sorte < 0.15) cor = [255, 200, 215]; // rosada
    estrelas.push({
      pos: pontoNaEsfera(theta, phi, raioCeu),
      tamanho: random() < 0.15 ? random(3, 5) : random(1.5, 3.2), // algumas bem brilhantes
      cor,
      fase: random(TWO_PI),
    });
  }
}

function desenharEstrelas() {
  push();
  noLights();
  rotateY(frameCount * 0.0002); // o céu gira bem devagar
  for (const e of estrelas) {
    // Cintila devagar, cada uma no seu ritmo.
    const brilho = 200 + 55 * Math.sin(frameCount * 0.02 + e.fase);
    stroke(e.cor[0], e.cor[1], e.cor[2], brilho);
    strokeWeight(e.tamanho);
    point(e.pos[0], e.pos[1], e.pos[2]);
  }
  pop();
}

// ---------- cometa ----------
// De vez em quando um cometa cruza o céu ao fundo, com um rastro que vai apagando.
const COMETA = {
  intervaloMin: 6 * 60,  // frames entre cometas (6 s a 14 s)
  intervaloMax: 14 * 60,
  distancia: 12,         // × RAIO (bem atrás do planeta)
  velocidade: 0.035,     // × RAIO por frame
  duracao: 160,          // frames
  rastro: 28,            // pontos do rastro
};
let cometa = null;
let proximoCometa = 180;

function lancarCometa() {
  // Começa de um lado aleatório do céu e atravessa numa direção quase perpendicular à câmera.
  const eixo = normalizar([random(-1, 1), random(-1, 1), random(-1, 1)]);
  const { u, v } = baseDaNormal(eixo);
  const ang = random(TWO_PI);
  const dir = [u[0] * Math.cos(ang) + v[0] * Math.sin(ang), u[1] * Math.cos(ang) + v[1] * Math.sin(ang), u[2] * Math.cos(ang) + v[2] * Math.sin(ang)];
  const meio = RAIO * COMETA.distancia;
  const comp = COMETA.velocidade * RAIO * COMETA.duracao;
  cometa = {
    pos: [eixo[0] * meio - dir[0] * comp / 2, eixo[1] * meio - dir[1] * comp / 2, eixo[2] * meio - dir[2] * comp / 2],
    dir,
    vida: 0,
  };
}

function desenharCometa() {
  if (!cometa) {
    if (--proximoCometa <= 0) lancarCometa();
    return;
  }
  const c = cometa;
  const passo = COMETA.velocidade * RAIO;
  c.pos = [c.pos[0] + c.dir[0] * passo, c.pos[1] + c.dir[1] * passo, c.pos[2] + c.dir[2] * passo];
  c.vida++;

  // Some suave no começo e no fim da travessia.
  const t = c.vida / COMETA.duracao;
  const fade = Math.min(1, Math.min(t, 1 - t) * 6);

  push();
  noLights();
  for (let k = 0; k < COMETA.rastro; k++) {
    const atras = k * passo * 0.9;
    const alfa = 255 * fade * (1 - k / COMETA.rastro);
    stroke(220, 235, 255, alfa);
    strokeWeight(k === 0 ? 5 : 3.5 - 2.5 * (k / COMETA.rastro));
    point(c.pos[0] - c.dir[0] * atras, c.pos[1] - c.dir[1] * atras, c.pos[2] - c.dir[2] * atras);
  }
  pop();

  if (c.vida >= COMETA.duracao) {
    cometa = null;
    proximoCometa = Math.floor(random(COMETA.intervaloMin, COMETA.intervaloMax));
  }
}

// ---------- sol e planetas de fundo ----------
let solVisivel = null;
let planetasFundo = [];

const CORES_PLANETAS = [[190, 150, 90], [120, 140, 170], [170, 90, 70]]; // ocre, azul-acinzentado, avermelhado

function criarFundo() {
  solVisivel = { pos: posicaoDoSol(SOL, RAIO * FUNDO.sol.dist) };

  const p = FUNDO.planetas;
  planetasFundo = direcoesDosPlanetas(SOL, p.quantidade, random).map((dir, i) => {
    const raio = RAIO * random(p.raioMin, p.raioMax);
    const cor = CORES_PLANETAS[i % CORES_PLANETAS.length];
    const anel = i === 1; // só o segundo ganha anel
    const geo = buildGeometry(() => {
      fill(cor[0], cor[1], cor[2]);
      sphere(raio, 9, 7); // facetado como a Lua
      if (anel) {
        fill(cor[0] * 1.15, cor[1] * 1.15, cor[2] * 1.15);
        push(); rotateX(HALF_PI + 0.4); torus(raio * 1.6, raio * 0.05, 16, 4); pop();
      }
    });
    return {
      pos: dir.map((x) => x * RAIO * random(p.distMin, p.distMax)),
      geo, giro: random(TWO_PI), velGiro: random(0.0005, 0.0015),
    };
  });
}

// Chamar depois de acenderSol(): os planetas usam a luz da cena e ficam em fase,
// todos com o lado escuro apontando contra o sol. O sol em si não recebe luz.
function desenharFundo() {
  if (!solVisivel) return;
  push();
  noStroke();

  push();
  noLights();
  fill(255, 240, 180);
  translate(solVisivel.pos[0], solVisivel.pos[1], solVisivel.pos[2]);
  sphere(RAIO * FUNDO.sol.raio, 12, 8);
  // Halo: três pontos grandes e translúcidos em cima do disco.
  for (const [peso, alfa] of [[110, 15], [70, 35], [40, 70]]) {
    stroke(255, 230, 150, alfa);
    strokeWeight(peso);
    point(0, 0, 0);
  }
  pop();

  for (const pl of planetasFundo) {
    pl.giro += pl.velGiro;
    push();
    translate(pl.pos[0], pl.pos[1], pl.pos[2]);
    rotateY(pl.giro);
    model(pl.geo);
    pop();
  }
  pop();
}
