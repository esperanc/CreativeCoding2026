const FUNDO = {
  sol: { dist: 26, raio: 1.2 },
  planetas: { quantidade: 3, distMin: 14, distMax: 18, raioMin: 0.3, raioMax: 0.6, anguloMinDoSol: Math.PI / 3 },
};

function posicaoDoSol(sol, dist) {
  const n = normalizar(sol);
  return [n[0] * dist, n[1] * dist, n[2] * dist];
}

function direcoesDosPlanetas(sol, n, aleatorio) {
  const s = normalizar(sol);
  const limite = Math.cos(FUNDO.planetas.anguloMinDoSol);
  const dirs = [];
  let tentativas = 0;
  while (dirs.length < n && ++tentativas < 1000) {
    const theta = aleatorio() * Math.PI * 2;
    const phi = Math.acos(aleatorio() * 2 - 1);
    const d = pontoNaEsfera(theta, phi, 1);
    if (d[0] * s[0] + d[1] * s[1] + d[2] * s[2] <= limite) dirs.push(d);
  }
  return dirs;
}

function posicoesDosPlanetas(sol, n, aleatorio, raio) {
  const p = FUNDO.planetas;
  return direcoesDosPlanetas(sol, n, aleatorio).map((dir) => {
    const dist = raio * (p.distMin + aleatorio() * (p.distMax - p.distMin));
    return [dir[0] * dist, dir[1] * dist, dir[2] * dist];
  });
}

if (typeof module !== 'undefined') {
  const g = require('./geometria.js');
  globalThis.normalizar = g.normalizar;
  globalThis.pontoNaEsfera = g.pontoNaEsfera;
  module.exports = { posicaoDoSol, direcoesDosPlanetas, posicoesDosPlanetas, FUNDO };
}

// Um point() por estrela eram 1800 chamadas de desenho por frame, cada uma com troca de
// stroke() e bind de shader. O p5 guarda a cor do traço por vértice, então dá para trocar
// stroke() dentro da mesma forma: sobram 3 chamadas (uma por espessura), com a cor e a
// cintilação ainda variando estrela a estrela. O point() do p5 em 3D é exatamente
// beginShape(POINTS) + vertex() + endShape(), só que com um vértice por vez.
// Tamanhos inteiros: sem antialias, um ponto de 4,5 px ora cobre 4, ora 5 pixels e pisca.
const ESTRELA = { tamanhos: [2, 3, 4], fases: 12 };

// Um lote por espessura; dentro dele, subgrupos por (cor, fase) para trocar stroke()
// 36 vezes em vez de 1800.
let lotesDeEstrelas = [];

function tamanhoDeLote(tamanho, degraus) {
  let melhor = degraus[0];
  for (const d of degraus) if (Math.abs(d - tamanho) < Math.abs(melhor - tamanho)) melhor = d;
  return melhor;
}

function criarEstrelas() {
  const raioCeu = RAIO * 20;
  const porTamanho = new Map();

  for (let i = 0; i < QTD.estrelas; i++) {
    const theta = random(TWO_PI);
    const phi = Math.acos(random(-1, 1));
    const sorte = random();
    let cor = [255, 255, 255];
    if (sorte < 0.08) cor = [190, 210, 255];
    else if (sorte < 0.15) cor = [255, 200, 215];

    const tamanho = tamanhoDeLote(random() < 0.15 ? random(3, 5) : random(1.5, 3.2), ESTRELA.tamanhos);
    const grupoFase = Math.floor(random(ESTRELA.fases));

    if (!porTamanho.has(tamanho)) porTamanho.set(tamanho, new Map());
    const grupos = porTamanho.get(tamanho);
    const chave = `${cor.join(',')}|${grupoFase}`;
    if (!grupos.has(chave)) {
      grupos.set(chave, { cor, fase: (grupoFase / ESTRELA.fases) * TWO_PI, pontos: [] });
    }
    grupos.get(chave).pontos.push(...pontoNaEsfera(theta, phi, raioCeu));
  }

  lotesDeEstrelas = [...porTamanho.entries()].map(([tamanho, grupos]) => ({
    tamanho,
    grupos: [...grupos.values()].map((g) => ({ cor: g.cor, fase: g.fase, pontos: Float32Array.from(g.pontos) })),
  }));
}

function desenharEstrelas() {
  push();
  noLights();
  // O céu NÃO gira sozinho: sem antialias, cada estrela que escorrega entre dois pixels muda
  // de brilho a cada frame, e 1800 delas fazendo isso parece pisca-pisca. Quem gira é a
  // câmera, quando a pessoa arrasta. A cintilação programada é lenta (~25 s) e rasa.
  const pulso = tempo * 0.004;
  for (const lote of lotesDeEstrelas) {
    strokeWeight(lote.tamanho);
    beginShape(POINTS);
    for (const g of lote.grupos) {
      stroke(g.cor[0], g.cor[1], g.cor[2], 232 + 18 * Math.sin(pulso + g.fase));
      for (let i = 0; i < g.pontos.length; i += 3) vertex(g.pontos[i], g.pontos[i + 1], g.pontos[i + 2]);
    }
    endShape();
  }
  pop();
}

const COMETA = {
  intervaloMin: 6 * 60,
  intervaloMax: 14 * 60,
  distancia: 12,
  velocidade: 0.035,
  duracao: 160,
  rastro: 28,
};
let cometa = null;
let proximoCometa = 180;

function lancarCometa() {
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
  // 28 pontos só quando há cometa: não vale agrupar, o alfa e o peso mudam a cada um.

  if (c.vida >= COMETA.duracao) {
    cometa = null;
    proximoCometa = Math.floor(random(COMETA.intervaloMin, COMETA.intervaloMax));
  }
}

let solVisivel = null;
let planetasFundo = [];

const CORES_PLANETAS = [[190, 150, 90], [120, 140, 170], [170, 90, 70]];

function criarFundo() {
  solVisivel = { pos: posicaoDoSol(SOL, RAIO * FUNDO.sol.dist) };

  const p = FUNDO.planetas;
  planetasFundo = posicoesDosPlanetas(SOL, p.quantidade, random, RAIO).map((pos, i) => {
    const raio = RAIO * random(p.raioMin, p.raioMax);
    const cor = CORES_PLANETAS[i % CORES_PLANETAS.length];
    const anel = i === 1;
    const geo = buildGeometry(() => {
      fill(cor[0], cor[1], cor[2]);
      sphere(raio, 9, 7);
      if (anel) {
        fill(cor[0] * 1.15, cor[1] * 1.15, cor[2] * 1.15);
        push(); rotateX(HALF_PI + 0.4); torus(raio * 1.6, raio * 0.05, 16, 4); pop();
      }
    });
    return { pos, geo, giro: random(TWO_PI), velGiro: random(0.0005, 0.0015) };
  });
}

function desenharFundo() {
  if (!solVisivel) return;
  push();
  noStroke();

  push();
  noLights();
  fill(255, 240, 180);
  translate(solVisivel.pos[0], solVisivel.pos[1], solVisivel.pos[2]);
  const rSol = RAIO * FUNDO.sol.raio;
  sphere(rSol, 12, 8);
  for (const [k, alfa] of [[4.4, 15], [3.2, 35], [2.4, 70]]) {
    stroke(255, 230, 150, alfa);
    strokeWeight(rSol * k);
    point(0, 0, 0);
  }
  pop();

  rotateY(tempo * 0.00001);
  for (const pl of planetasFundo) {
    pl.giro += pl.velGiro * dt;
    push();
    translate(pl.pos[0], pl.pos[1], pl.pos[2]);
    rotateY(pl.giro);
    model(pl.geo);
    pop();
  }
  pop();
}
