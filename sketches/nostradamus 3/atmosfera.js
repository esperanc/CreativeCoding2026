let nuvens = [];
let geoRios = null;

const NUVEM = { altura: 1.08, velMin: 0.0004, velMax: 0.001 };
const RIO = { maxPassos: 14, maxRios: 6, raio: 0.008, altura: 1.004 };

function criarNuvens() {
  nuvens = [];
  for (let i = 0; i < QTD.nuvens; i++) {
    const eixo = normalizar([random(-1, 1), random(-1, 1), random(-1, 1)]);
    const bolas = [];
    const n = Math.floor(random(3, 6));
    for (let k = 0; k < n; k++) {
      bolas.push({ dx: random(-1, 1), dz: random(-0.6, 0.6), r: random(0.5, 1) });
    }
    nuvens.push({
      base: baseDaNormal(eixo),
      angulo: random(TWO_PI),
      vel: random(NUVEM.velMin, NUVEM.velMax),
      escala: RAIO * random(0.03, 0.05),
      // As 3 a 5 bolas de cada nuvem viram uma geometria só, de tamanho 1. Sem cor assada:
      // a nuvem acinzenta com o CO2 e o tom vem do fill() na hora de desenhar.
      geo: semCor(buildGeometry(() => {
        for (const b of bolas) {
          push(); translate(b.dx, 0, b.dz); sphere(b.r * 0.6, 6, 4); pop();
        }
      })),
    });
  }
}

function desenharNuvens() {
  push();
  noStroke();
  const cor = misturar(CORES.nuvem, [110, 110, 120], efeitos.nuvem);
  fill(cor[0], cor[1], cor[2], 230);
  for (const nv of nuvens) {
    nv.angulo += nv.vel * (1 + 2 * efeitos.nuvem) * dt;
    const { u, v } = nv.base;
    const c = Math.cos(nv.angulo), s = Math.sin(nv.angulo);
    const normal = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
    const pos = normal.map((x) => x * RAIO * NUVEM.altura);
    push();
    posicionarNaSuperficie(pos, normal);
    scale(nv.escala);
    model(nv.geo);
    pop();
  }
  pop();
}

function tracarRio(indiceLago) {
  const caminho = [indiceLago];
  let atual = indiceLago;
  for (let passo = 0; passo < RIO.maxPassos; passo++) {
    let melhor = null;
    for (const j of vizinhosDaFace(atual)) {
      if (caminho.includes(j)) continue;
      if (melhor === null || superficie[j].elev < superficie[melhor].elev) melhor = j;
    }
    if (melhor === null) break;
    caminho.push(melhor);
    atual = melhor;
    if (superficie[melhor].tipo === 'oceano') break;
  }
  return caminho;
}

function criarRios() {
  const lagos = facesDoTipo('lago');
  const escolhidos = [];
  for (const lago of lagos) {
    if (escolhidos.length >= RIO.maxRios) break;
    const i = indiceDaFace(lago);
    if (escolhidos.some((e) => vizinhosDaFace(i).includes(e))) continue;
    escolhidos.push(i);
  }

  geoRios = buildGeometry(() => {
    for (const i of escolhidos) {
      const pontos = tracarRio(i).map((j) => superficie[j].centro.map((x) => x * RIO.altura));
      for (let k = 0; k + 1 < pontos.length; k++) {
        const a = pontos[k], b = pontos[k + 1];
        const meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const comp = Math.hypot(...dir);
        push();
        posicionarNaSuperficie(meio, dir);
        cylinder(RAIO * RIO.raio, comp * 1.1, 5, 1, false, false);
        pop();
      }
    }
  });
  geoRios.vertexColors = [];
}

function desenharRios() {
  if (!geoRios) return;
  const cor = corDaAguaDoce(CORES, efeitos);
  push();
  noStroke();
  fill(cor[0], cor[1], cor[2]);
  model(geoRios);
  pop();
}

function desenharNevoa() {
  if (efeitos.calor <= 0.001) return;
  push();
  noStroke();
  noLights();
  fill(200, 150, 100, 90 * efeitos.calor);
  sphere(RAIO * 1.03, 24, 16);
  pop();
}
