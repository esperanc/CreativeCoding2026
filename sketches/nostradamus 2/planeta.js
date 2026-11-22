function classificarFace(lat, elev, umidade) {
  if (Math.abs(lat) > 0.78) return 'gelo';
  if (elev < 0.5) return 'oceano';
  if (umidade > 0.72) return 'lago';
  return 'terra';
}

if (typeof module !== 'undefined') {
  module.exports = { classificarFace };
}

if (typeof window !== 'undefined') {
  window.superficie = [];
  let geoPlaneta = null;
  let geoLagos = null;

  const RELEVO = 0.05;
  const ROCHA = [120, 115, 110];

  function alturaDe(tipo, elev) {
    const terra = RAIO * (1 + RELEVO * (elev - 0.5));
    if (tipo === 'oceano') return RAIO;
    if (tipo === 'terra' || tipo === 'lago') return terra;
    const base = elev < 0.5 ? RAIO : terra;
    return Math.max(base + RAIO * 0.004, RAIO * (MAR.base + MAR.subida + 0.001));
  }

  function noiseBrutoEm(p) {
    const n = NOISE;
    const grande = noise(
      (p[0] + 1) * n.escalaContinente,
      (p[1] + 1) * n.escalaContinente,
      (p[2] + 1) * n.escalaContinente
    );
    const detalhe = noise(
      (p[0] + 3) * n.escalaDetalhe,
      (p[1] + 3) * n.escalaDetalhe,
      (p[2] + 3) * n.escalaDetalhe
    );
    return grande * 0.75 + detalhe * 0.25;
  }

  function limiarParaFracao(valores, fracao) {
    const ordenados = [...valores].sort((a, b) => a - b);
    return ordenados[Math.floor(ordenados.length * (1 - fracao))];
  }

  function umidadeEm(p) {
    const e = NOISE.escalaUmidade;
    return noise((p[0] + 7) * e, (p[1] + 7) * e, (p[2] + 7) * e);
  }

  function corDaFace(tipo, elev) {
    const c = CORES[tipo];
    const k = tipo === 'oceano' ? 1 + (elev - 0.5) * 0.6 : 1 + (elev - 0.5) * 0.5;
    return [c[0] * k, c[1] * k, c[2] * k];
  }

  window.criarPlaneta = function () {
    const ico = criarIcosfera(4);
    superficie = [];

    const centros = ico.faces.map((f) =>
      normalizar(centroide(ico.vertices[f[0]], ico.vertices[f[1]], ico.vertices[f[2]]))
    );
    const brutos = centros.map(noiseBrutoEm);
    const limiar = limiarParaFracao(brutos, NOISE.fracaoTerra);
    const umidades = centros.map(umidadeEm);
    const umidadesTerra = umidades.filter((_, i) => brutos[i] >= limiar);
    const limiarLago = limiarParaFracao(umidadesTerra, NOISE.fracaoLago);

    geoPlaneta = buildGeometry(() => {
      beginShape(TRIANGLES);
      ico.faces.forEach((f, i) => {
        const a = ico.vertices[f[0]], b = ico.vertices[f[1]], c = ico.vertices[f[2]];
        const centroUnit = centros[i];
        const elev = constrain(0.5 + (brutos[i] - limiar) * 3, 0, 1);
        const umidade = 0.72 + (umidades[i] - limiarLago) * 3;
        const tipo = classificarFace(centroUnit[1], elev, umidade);
        const altura = alturaDe(tipo, elev);

        let tipoBase = tipo;
        if (tipo === 'gelo') tipoBase = elev < 0.5 ? 'oceano' : 'rocha';
        if (tipo === 'lago') tipoBase = 'terra';
        const alturaBase = tipoBase === 'rocha' ? alturaDe('terra', elev) : alturaDe(tipoBase, elev);
        const cor = tipoBase === 'rocha' ? ROCHA : corDaFace(tipoBase, elev);
        fill(cor[0], cor[1], cor[2]);
        for (const v of [a, b, c]) vertex(v[0] * alturaBase, v[1] * alturaBase, v[2] * alturaBase);

        superficie.push({
          indice: i,
          centro: [centroUnit[0] * altura, centroUnit[1] * altura, centroUnit[2] * altura],
          normal: centroUnit,
          tipo,
          elev,
          altura,
          ocupada: false,
          vertices: f,
          pontos: [a, b, c],
        });
      });
      endShape();
    });
    geoPlaneta.computeNormals(FLAT);
    calcularVizinhos();
    criarLagos();
  };

  function criarLagos() {
    const lagos = superficie.filter((f) => f.tipo === 'lago');
    if (lagos.length === 0) return;
    geoLagos = buildGeometry(() => {
      beginShape(TRIANGLES);
      for (const f of lagos) {
        const h = f.altura + RAIO * 0.001;
        for (const v of f.pontos) vertex(v[0] * h, v[1] * h, v[2] * h);
      }
      endShape();
    });
    geoLagos.vertexColors = [];
    geoLagos.computeNormals(FLAT);
  }

  window.desenharLagos = function () {
    if (!geoLagos) return;
    const cor = misturar(CORES.lago, CORES.seco, efeitos.seca);
    push();
    noStroke();
    fill(cor[0], cor[1], cor[2]);
    model(geoLagos);
    pop();
  };

  let vizinhos = [];
  function calcularVizinhos() {
    const porAresta = new Map();
    vizinhos = superficie.map(() => []);
    superficie.forEach((f, i) => {
      const [a, b, c] = f.vertices;
      for (const [x, y] of [[a, b], [b, c], [c, a]]) {
        const chave = x < y ? `${x}-${y}` : `${y}-${x}`;
        if (porAresta.has(chave)) {
          const j = porAresta.get(chave);
          vizinhos[i].push(j);
          vizinhos[j].push(i);
        } else porAresta.set(chave, i);
      }
    });
  }

  window.vizinhosDaFace = function (i) {
    return vizinhos[i] || [];
  };

  window.indiceDaFace = function (face) {
    return face.indice;
  };

  window.ocuparFaceEVizinhas = function (face) {
    face.ocupada = true;
    for (const j of vizinhosDaFace(face.indice)) superficie[j].ocupada = true;
  };

  window.faceMaisProxima = function (pos) {
    let melhor = null, melhorD = Infinity;
    for (const f of superficie) {
      const dx = f.centro[0] - pos[0], dy = f.centro[1] - pos[1], dz = f.centro[2] - pos[2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < melhorD) { melhorD = d; melhor = f; }
    }
    return melhor;
  };

  window.desenharPlaneta = function () {
    push();
    noStroke();
    model(geoPlaneta);
    pop();
  };

  window.facesDoTipo = function (tipo) {
    return superficie.filter((f) => f.tipo === tipo && !f.ocupada);
  };

  window.sortearFaces = function (tipo, n) {
    const candidatas = facesDoTipo(tipo);
    const escolhidas = [];
    while (escolhidas.length < n && candidatas.length > 0) {
      const i = Math.floor(random(candidatas.length));
      escolhidas.push(candidatas.splice(i, 1)[0]);
    }
    return escolhidas;
  };
}
