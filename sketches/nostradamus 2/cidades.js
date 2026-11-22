let cidades = [];
let geoPredios = null;
let expansao = [];
let geoExpansao = [];

const EXPANSAO = { etapas: 6, casasPorCidade: 70, prediosPorCidade: 24, raioMin: 0.18, raioMax: 0.5, casasPorVilarejo: 30, prediosPorVilarejo: 5, novasCidades: 12, casasPorNova: 30, prediosPorNova: 8 };

const CIDADE = {
  quantidade: 12,
  vilarejos: 5,
  raio: 0.12,
  raioCasas: 0.2,
  raioOcupado: 0.22,
  casasPorCidade: 24,
  casasPorVilarejo: 10,
};

const CORES_CASA = [[230, 200, 160], [220, 170, 150], [235, 225, 200], [200, 210, 220]];
const CORES_TELHADO = [[170, 60, 50], [120, 80, 60], [90, 90, 100]];

function sortearCasas(face, n, raioMin, raioMax) {
  const casas = [];
  for (let i = 0; i < n; i++) {
    const ang = random(TWO_PI);
    const dist = RAIO * random(raioMin, raioMax);
    const { pos, normal } = noChao(deslocarNaSuperficie(face, Math.cos(ang) * dist, Math.sin(ang) * dist, RAIO));
    if (!pos) continue;
    casas.push({
      pos, normal,
      lado: RAIO * random(0.016, 0.024),
      altura: RAIO * random(0.012, 0.018),
      cor: random(CORES_CASA), telhado: random(CORES_TELHADO), giro: random(TWO_PI),
    });
  }
  return casas;
}

function noChao({ pos, normal }) {
  const f = faceMaisProxima(pos);
  if (f.tipo !== 'terra') return { pos: null, normal };
  const h = Math.hypot(...f.centro) + RAIO * 0.001;
  return { pos: [normal[0] * h, normal[1] * h, normal[2] * h], normal };
}

function reservarFaces(face, raio) {
  const limite = RAIO * raio;
  for (const f of superficie) {
    if (f.ocupada) continue;
    const dx = f.centro[0] - face.centro[0], dy = f.centro[1] - face.centro[1], dz = f.centro[2] - face.centro[2];
    if (dx * dx + dy * dy + dz * dz < limite * limite) f.ocupada = true;
  }
}

function criarCidades() {
  cidades = [];
  const centros = sortearFaces('terra', CIDADE.quantidade);
  const porCidade = Math.floor(QTD.predios / Math.max(1, centros.length));

  for (const face of centros) {
    const predios = [];
    for (let i = 0; i < porCidade; i++) {
      const ang = random(TWO_PI);
      const dist = RAIO * CIDADE.raio * Math.sqrt(random());
      const { pos, normal } = noChao(deslocarNaSuperficie(face, Math.cos(ang) * dist, Math.sin(ang) * dist, RAIO));
      if (!pos) continue;
      predios.push({
        pos, normal,
        largura: RAIO * random(0.016, 0.028),
        altura: RAIO * random(0.03, 0.09),
      });
    }
    const casas = sortearCasas(face, CIDADE.casasPorCidade, CIDADE.raio * 0.9, CIDADE.raioCasas);
    cidades.push({ centro: face.centro, normal: face.normal, predios, casas });
    reservarFaces(face, CIDADE.raioOcupado);
  }

  for (const face of sortearFaces('terra', CIDADE.vilarejos)) {
    const casas = sortearCasas(face, CIDADE.casasPorVilarejo, 0, 0.07);
    cidades.push({ centro: face.centro, normal: face.normal, predios: [], casas });
    reservarFaces(face, 0.09);
  }

  geoPredios = buildGeometry(() => {
    for (const c of cidades) {
      fill(CORES.predio[0], CORES.predio[1], CORES.predio[2]);
      for (const p of c.predios) {
        push();
        posicionarNaSuperficie(p.pos, p.normal);
        translate(0, p.altura / 2, 0);
        box(p.largura, p.altura, p.largura);
        pop();
      }
      for (const k of c.casas) {
        push();
        posicionarNaSuperficie(k.pos, k.normal);
        rotateY(k.giro);
        fill(k.cor[0], k.cor[1], k.cor[2]);
        translate(0, k.altura / 2, 0);
        box(k.lado, k.altura, k.lado * 0.8);
        fill(k.telhado[0], k.telhado[1], k.telhado[2]);
        translate(0, k.altura / 2 + k.altura * 0.35, 0);
        rotateY(QUARTER_PI);
        cone(k.lado * 0.75, k.altura * 0.7, 4, 1, false);
        pop();
      }
    }
  });
}

function desenharPredio(p) {
  push();
  posicionarNaSuperficie(p.pos, p.normal);
  translate(0, p.altura / 2, 0);
  box(p.largura, p.altura, p.largura);
  pop();
}

function desenharCasa(k) {
  push();
  posicionarNaSuperficie(k.pos, k.normal);
  rotateY(k.giro);
  fill(k.cor[0], k.cor[1], k.cor[2]);
  translate(0, k.altura / 2, 0);
  box(k.lado, k.altura, k.lado * 0.8);
  fill(k.telhado[0], k.telhado[1], k.telhado[2]);
  translate(0, k.altura / 2 + k.altura * 0.35, 0);
  rotateY(QUARTER_PI);
  cone(k.lado * 0.75, k.altura * 0.7, 4, 1, false);
  pop();
}

function crescimento(face, nPredios, raioPredios, nCasas, raioCasas) {
  const itens = [];
  for (let i = 0; i < nPredios; i++) {
    const ang = random(TWO_PI);
    const dist = RAIO * random(raioPredios[0], raioPredios[1]);
    const { pos, normal } = noChao(deslocarNaSuperficie(face, Math.cos(ang) * dist, Math.sin(ang) * dist, RAIO));
    if (!pos) continue;
    itens.push({ tipo: 'predio', pos, normal, largura: RAIO * random(0.016, 0.028), altura: RAIO * random(0.03, 0.08), dist });
  }
  for (const k of sortearCasas(face, nCasas, raioCasas[0], raioCasas[1])) {
    const d = Math.hypot(k.pos[0] - face.centro[0], k.pos[1] - face.centro[1], k.pos[2] - face.centro[2]);
    itens.push({ tipo: 'casa', ...k, dist: d });
  }
  itens.sort((a, b) => a.dist - b.dist);
  itens.forEach((it, i) => { it.etapa = Math.floor((i / itens.length) * EXPANSAO.etapas); });
  return itens;
}

function criarExpansao() {
  expansao = [];
  const E = EXPANSAO;
  for (const c of cidades) {
    const face = { centro: c.centro, normal: c.normal };
    if (c.predios.length > 0) {
      expansao.push(...crescimento(face, E.prediosPorCidade, [CIDADE.raio, E.raioMin + 0.06], E.casasPorCidade, [E.raioMin, E.raioMax]));
    } else {
      expansao.push(...crescimento(face, E.prediosPorVilarejo, [0, 0.05], E.casasPorVilarejo, [0.06, 0.22]));
    }
  }
  for (const face of sortearFaces('terra', E.novasCidades)) {
    expansao.push(...crescimento(face, E.prediosPorNova, [0, 0.06], E.casasPorNova, [0.05, 0.2]));
  }
  geoExpansao = Array.from({ length: EXPANSAO.etapas }, (_, e) => buildGeometry(() => {
    fill(CORES.predio[0], CORES.predio[1], CORES.predio[2]);
    for (const it of expansao) if (it.etapa === e && it.tipo === 'predio') desenharPredio(it);
    for (const it of expansao) if (it.etapa === e && it.tipo === 'casa') desenharCasa(it);
  }));
}

function etapasVisiveis() {
  return Math.round(efeitos.desmatamento * EXPANSAO.etapas);
}

function desenharCidades() {
  if (!geoPredios) return;
  push();
  noStroke();
  model(geoPredios);
  const visiveis = etapasVisiveis();
  for (let e = 0; e < visiveis && e < geoExpansao.length; e++) model(geoExpansao[e]);
  pop();

  push();
  noLights();
  for (const it of expansao) {
    if (it.etapa >= visiveis) continue;
    const noite = fatorNoite(it.normal, SOL);
    if (noite < 0.05) continue;
    stroke(CORES.luzCidade[0], CORES.luzCidade[1], CORES.luzCidade[2], 255 * noite);
    strokeWeight(it.tipo === 'predio' ? 3 : 2);
    const topo = it.tipo === 'predio' ? it.altura + RAIO * 0.004 : it.altura * 1.4;
    point(it.pos[0] + it.normal[0] * topo, it.pos[1] + it.normal[1] * topo, it.pos[2] + it.normal[2] * topo);
  }
  for (const c of cidades) {
    const noite = fatorNoite(c.normal, SOL);
    if (noite < 0.05) continue;
    stroke(CORES.luzCidade[0], CORES.luzCidade[1], CORES.luzCidade[2], 255 * noite);
    strokeWeight(3);
    for (const p of c.predios) {
      const topo = p.altura + RAIO * 0.004;
      point(p.pos[0] + p.normal[0] * topo, p.pos[1] + p.normal[1] * topo, p.pos[2] + p.normal[2] * topo);
    }
    strokeWeight(2);
    for (const k of c.casas) {
      const topo = k.altura * 1.4;
      point(k.pos[0] + k.normal[0] * topo, k.pos[1] + k.normal[1] * topo, k.pos[2] + k.normal[2] * topo);
    }
  }
  pop();
}
