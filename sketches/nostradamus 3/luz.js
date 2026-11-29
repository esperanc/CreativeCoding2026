function fatorNoite(normal, sol) {
  const n = normalizar(normal), s = normalizar(sol);
  const d = n[0] * s[0] + n[1] * s[1] + n[2] * s[2];
  const t = Math.min(1, Math.max(0, (0.15 - d) / 0.3));
  return t * t * (3 - 2 * t);
}

// As luzes noturnas são milhares de pontos cujo fator de noite nunca muda (o sol é fixo
// e as casas não andam). Agrupá-las em poucas faixas de brilho deixa desenhar cada faixa
// num beginShape(POINTS) só, em vez de um point() com stroke() por luz.
const FAIXAS_LUZ = 8;

function faixaDeLuz(fator, faixas) {
  if (fator < 0.05) return -1;
  return Math.min(faixas - 1, Math.floor(fator * faixas));
}

function alfaDaFaixa(k, faixas) {
  return (k + 0.5) / faixas;
}

if (typeof module !== 'undefined') {
  const { normalizar } = require('./geometria.js');
  globalThis.normalizar = normalizar;
  module.exports = { fatorNoite, faixaDeLuz, alfaDaFaixa, FAIXAS_LUZ };
}

if (typeof window !== 'undefined') {
  window.acenderSol = function () {
    const s = normalizar(SOL);
    const calor = (typeof efeitos !== 'undefined') ? efeitos.calor : 0;
    const cor = misturar([255, 245, 225], [255, 200, 140], calor);
    ambientLight(28 + 12 * calor);
    directionalLight(cor[0], cor[1], cor[2], -s[0], -s[1], -s[2]);
  };
}
