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

  window.desenharMar = function () {
    if (!geoMar) return;
    push();
    noStroke();
    fill(CORES.oceano[0], CORES.oceano[1], CORES.oceano[2]);
    scale(raioMar());
    model(geoMar);
    pop();
  };
}
