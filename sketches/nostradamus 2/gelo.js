const GELO = { fatias: 10, latMin: 0.78, fraturas: 36, passosFratura: [3, 6], espessura: 0.004 };

function fatiaDoGelo(lat, latMin, n) {
  const t = (Math.abs(lat) - latMin) / (1 - latMin);
  return Math.min(n - 1, Math.max(0, Math.floor(t * n)));
}

function alfaDaFatia(k, gelo, n) {
  return Math.min(1, Math.max(0, k + 1 - gelo * n));
}

if (typeof module !== 'undefined') {
  module.exports = { fatiaDoGelo, alfaDaFatia, GELO };
}

if (typeof window !== 'undefined') {
  let geoFatias = [], geoFraturas = [];

  window.criarGelo = function () {
    const n = GELO.fatias;
    const porFatia = Array.from({ length: n }, () => []);
    for (const f of superficie) if (f.tipo === 'gelo') porFatia[fatiaDoGelo(f.normal[1], GELO.latMin, n)].push(f);

    geoFatias = porFatia.map((faces) => semCor(buildGeometry(() => {
      beginShape(TRIANGLES);
      for (const f of faces) for (const v of f.pontos) vertex(v[0] * f.altura, v[1] * f.altura, v[2] * f.altura);
      endShape();
    })));
    geoFatias.forEach((g) => g.computeNormals(FLAT));

    const trechos = Array.from({ length: n }, () => []);
    for (const inicio of sortearFaces('gelo', GELO.fraturas)) {
      const passos = Math.floor(random(GELO.passosFratura[0], GELO.passosFratura[1] + 1));
      let atual = inicio;
      const caminho = [atual];
      for (let k = 0; k < passos; k++) {
        const opcoes = vizinhosDaFace(atual.indice).map((j) => superficie[j]).filter((f) => f.tipo === 'gelo' && !caminho.includes(f));
        if (opcoes.length === 0) break;
        atual = random(opcoes);
        caminho.push(atual);
      }
      const fatia = fatiaDoGelo(inicio.normal[1], GELO.latMin, n);
      for (let k = 0; k + 1 < caminho.length; k++) trechos[fatia].push([caminho[k], caminho[k + 1]]);
    }
    geoFraturas = trechos.map((lista) => semCor(buildGeometry(() => {
      for (const [fa, fb] of lista) {
        const a = fa.centro.map((x) => x * 1.002), b = fb.centro.map((x) => x * 1.002);
        const meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        push();
        posicionarNaSuperficie(meio, dir);
        box(RAIO * GELO.espessura, Math.hypot(...dir) * 1.05, RAIO * GELO.espessura * 0.5);
        pop();
      }
    })));
  };

  window.desenharGelo = function () {
    push();
    noStroke();
    for (let k = 0; k < geoFatias.length; k++) {
      const alfa = alfaDaFatia(k, efeitos.gelo, GELO.fatias);
      if (alfa <= 0) continue;
      fill(CORES.gelo[0], CORES.gelo[1], CORES.gelo[2], 255 * alfa);
      model(geoFatias[k]);
      fill(70, 95, 130, 255 * alfa);
      model(geoFraturas[k]);
    }
    pop();
  };
}
