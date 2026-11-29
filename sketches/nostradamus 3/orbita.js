let avioes = [], satelites = [], lua = null, detritos = [];
let geoLua = null, geoDetrito = null;

const ORBITA = {
  aviao: { altura: 1.15, vel: 0.004, escala: 0.04 },
  satelite: { alturaMin: 1.5, alturaMax: 1.9, velMin: 0.002, velMax: 0.004 },
  lua: { dist: 6, raio: 0.27, vel: 0.0008, inclinacao: 0.087 },
};

function orbitador(altura, vel) {
  const eixo = normalizar([random(-1, 1), random(-1, 1), random(-1, 1)]);
  return { base: baseDaNormal(eixo), angulo: random(TWO_PI), vel, altura, giro: 0 };
}

function criarOrbita() {
  avioes = []; satelites = [];
  for (let i = 0; i < QTD.avioes; i++) avioes.push(orbitador(ORBITA.aviao.altura, ORBITA.aviao.vel));
  for (let i = 0; i < QTD.satelites; i++) {
    satelites.push(orbitador(
      random(ORBITA.satelite.alturaMin, ORBITA.satelite.alturaMax),
      random(ORBITA.satelite.velMin, ORBITA.satelite.velMax)
    ));
  }
  lua = { angulo: random(TWO_PI), giro: random(TWO_PI) };
  geoLua = construirLua();
}

// Lixo espacial: cada avião e satélite tem um limiar para sumir; os detritos têm um
// limiar para aparecer. Com a barra subindo, o céu troca máquinas por cacos aos poucos.
// Chamado no fim do setup para não deslocar a sequência de random() do mundo aprovado.
function criarDetritos() {
  avioes.forEach((a, i) => { a.limiar = 0.25 + (i / Math.max(1, avioes.length - 1)) * 0.5; });
  satelites.forEach((st, i) => { st.limiar = ((i + 1) * 0.6180339887) % 1; });
  detritos = [];
  for (let i = 0; i < QTD.detritos; i++) {
    const d = orbitador(random(ORBITA.satelite.alturaMin, ORBITA.satelite.alturaMax + 0.3), random(0.003, 0.009));
    d.limiar = ((i + 1) * 0.6180339887) % 1;
    d.tamanho = RAIO * random(0.006, 0.014);
    d.giroVel = random(0.02, 0.08);
    detritos.push(d);
  }
  geoDetrito = buildGeometry(() => { fill(CORES.detrito[0], CORES.detrito[1], CORES.detrito[2]); box(1, 0.6, 0.8); });
  geoAviao = montarAviao();
  geoSatelite = montarSatelite();
}

function construirLua() {
  const r = RAIO * ORBITA.lua.raio;
  const geo = buildGeometry(() => {
    fill(CORES.lua[0], CORES.lua[1], CORES.lua[2]);
    sphere(r, 9, 7);
    for (let i = 0; i < 16; i++) {
      const n = normalizar([random(-1, 1), random(-1, 1), random(-1, 1)]);
      const tam = r * random(0.12, 0.3);
      push();
      posicionarNaSuperficie([n[0] * r * 0.97, n[1] * r * 0.97, n[2] * r * 0.97], n);
      fill(CORES.lua[0] * 0.72, CORES.lua[1] * 0.72, CORES.lua[2] * 0.72);
      push(); scale(1, 0.25, 1); sphere(tam, 7, 4); pop();
      fill(CORES.lua[0] * 1.08, CORES.lua[1] * 1.08, CORES.lua[2] * 1.08);
      push(); translate(0, tam * 0.1, 0); rotateX(HALF_PI); scale(1, 1, 0.35); 
      for (let k = 0; k < 6; k++) { push(); rotateZ(k * TWO_PI / 6); translate(tam * 0.95, 0, 0); sphere(tam * 0.2, 5, 3); pop(); }
      pop();
      pop();
    }
    for (let i = 0; i < 10; i++) {
      const n = normalizar([random(-1, 1), random(-1, 1), random(-1, 1)]);
      push();
      posicionarNaSuperficie([n[0] * r, n[1] * r, n[2] * r], n);
      fill(CORES.lua[0] * 0.9, CORES.lua[1] * 0.9, CORES.lua[2] * 0.9);
      sphere(r * random(0.04, 0.09), 5, 3);
      pop();
    }
  });
  return geo;
}

function posicionarOrbitador(o) {
  o.angulo += o.vel * dt;
  const { u, v } = o.base;
  const c = Math.cos(o.angulo), s = Math.sin(o.angulo);
  const normal = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
  const frente = [-u[0] * s + v[0] * c, -u[1] * s + v[1] * c, -u[2] * s + v[2] * c];
  const pos = normal.map((x) => x * RAIO * o.altura);
  posicionarNaSuperficie(pos, normal);
  const b = baseDaNormal(normal);
  const dx = frente[0] * b.u[0] + frente[1] * b.u[1] + frente[2] * b.u[2];
  const dz = frente[0] * b.v[0] + frente[1] * b.v[1] + frente[2] * b.v[2];
  rotateY(Math.atan2(-dz, dx));
}

// Avião e satélite são todos iguais: uma geometria de tamanho 1 para cada, assada no
// setup. 6 e 3 primitivas por frame cada um viram 1 model().
let geoAviao = null, geoSatelite = null;

function montarAviao() {
  return buildGeometry(() => {
    fill(240);
    push(); rotateZ(HALF_PI); cylinder(0.12, 1, 6, 1); pop();
    push(); translate(0.55, 0, 0); rotateZ(-HALF_PI); cone(0.12, 0.25, 6, 1); pop();
    box(0.3, 0.04, 0.9);
    fill(210, 40, 40);
    push(); translate(-0.45, 0.15, 0); box(0.15, 0.3, 0.04); pop();
    push(); translate(-0.45, 0, 0); box(0.15, 0.04, 0.4); pop();
  });
}

function montarSatelite() {
  return buildGeometry(() => {
    fill(190);
    box(0.3, 0.3, 0.3);
    fill(40, 60, 140);
    push(); translate(0.55, 0, 0); box(0.6, 0.02, 0.3); pop();
    push(); translate(-0.55, 0, 0); box(0.6, 0.02, 0.3); pop();
  });
}

function desenharOrbita() {
  push();
  noStroke();
  // Aviões e satélites somem com o lixo espacial — e também com a recuperação:
  // antes da indústria não havia nenhum dos dois (barcos ficam: vela já existia).
  const lixo = efeitos.detritos, antes = efeitos.recuperacao;
  for (const a of avioes) {
    if (lixo > a.limiar || antes > a.limiar) continue;
    push(); posicionarOrbitador(a); scale(RAIO * ORBITA.aviao.escala); model(geoAviao); pop();
  }
  for (const st of satelites) {
    st.giro += 0.01 * dt;
    if (lixo > st.limiar || antes > st.limiar) continue;
    push(); posicionarOrbitador(st); rotateY(st.giro); scale(RAIO * 0.05); model(geoSatelite); pop();
  }
  for (const d of detritos) {
    d.giro += d.giroVel * dt;
    if (lixo <= d.limiar) { d.angulo += d.vel * dt; continue; }
    push(); posicionarOrbitador(d); rotateX(d.giro); rotateZ(d.giro * 0.7); scale(d.tamanho); model(geoDetrito); pop();
  }
  lua.angulo += ORBITA.lua.vel * dt;
  push();
  rotateZ(ORBITA.lua.inclinacao);
  rotateY(lua.angulo);
  translate(RAIO * ORBITA.lua.dist, 0, 0);
  lua.giro += 0.001 * dt;
  rotateY(lua.giro);
  model(geoLua);
  pop();
  pop();
}
