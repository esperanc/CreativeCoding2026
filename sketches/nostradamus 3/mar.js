const MAR = { base: 1.0005, subida: 0.008 };

function calcularRaioMar(mar, raio) {
  return raio * (MAR.base + MAR.subida * mar);
}

if (typeof module !== 'undefined') {
  module.exports = { calcularRaioMar, MAR };
}

if (typeof window !== 'undefined') {
  let geoMar = null;

  window.criarMar = function () {
    const ico = criarIcosfera(4);
    geoMar = buildGeometry(() => {
      beginShape(TRIANGLES);
      for (const f of ico.faces) for (const i of f) vertex(ico.vertices[i][0], ico.vertices[i][1], ico.vertices[i][2]);
      endShape();
    });
    geoMar.vertexColors = [];
    geoMar.computeNormals(FLAT);
  };

  window.raioMar = function () {
    return calcularRaioMar(efeitos.mar, RAIO);
  };

  // Zonas mortas (NH3): 3 anéis de faces de oceano a partir da costa. Anel 0 toca a
  // terra, anel 1 toca o anel 0, e assim por diante. Aparecem de dentro para fora, com
  // fade no anel da vez (mesma regra das fatias do gelo). Cada face guarda o seu anel
  // para os peixes saberem que morreram ali.
  const ZONA = { aneis: 3 };
  let geoZonas = [];

  function anelDaFace() {
    const anel = new Array(superficie.length).fill(-1);
    let frente = [];
    for (const f of superficie) {
      if (f.tipo !== 'oceano') continue;
      if (vizinhosDaFace(f.indice).some((j) => superficie[j].tipo === 'terra')) { anel[f.indice] = 0; frente.push(f.indice); }
    }
    for (let k = 1; k < ZONA.aneis; k++) {
      const proxima = [];
      for (const i of frente) for (const j of vizinhosDaFace(i)) {
        if (anel[j] === -1 && superficie[j].tipo === 'oceano') { anel[j] = k; proxima.push(j); }
      }
      frente = proxima;
    }
    return anel;
  }

  window.criarZonasMortas = function () {
    const anel = anelDaFace();
    superficie.forEach((f, i) => { f.anel = anel[i]; });
    geoZonas = Array.from({ length: ZONA.aneis }, (_, k) => {
      const geo = buildGeometry(() => {
        beginShape(TRIANGLES);
        for (const f of superficie) if (f.anel === k) for (const v of f.pontos) vertex(v[0], v[1], v[2]);
        endShape();
      });
      geo.vertexColors = [];
      geo.computeNormals(FLAT);
      return geo;
    });
  };

  window.alfaDaZona = function (anel) {
    if (anel === undefined || anel < 0) return 0;
    return 1 - alfaDaFatia(anel, efeitos.zonasMortas, ZONA.aneis);
  };

  window.desenharMar = function () {
    if (!geoMar) return;
    const cor = misturar(CORES.oceano, CORES.oceanoPalido, efeitos.oceanoPalido);
    push();
    noStroke();
    fill(cor[0], cor[1], cor[2]);
    scale(raioMar());
    model(geoMar);
    pop();

    push();
    noStroke();
    scale(raioMar() * 1.0015);
    for (let k = 0; k < geoZonas.length; k++) {
      const alfa = alfaDaZona(k);
      if (alfa <= 0) continue;
      fill(CORES.zonaMorta[0], CORES.zonaMorta[1], CORES.zonaMorta[2], 230 * alfa);
      model(geoZonas[k]);
    }
    pop();
  };
}
