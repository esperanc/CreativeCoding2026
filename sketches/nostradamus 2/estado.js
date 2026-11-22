const ANO_INICIAL = 2026, ANO_FINAL = 2100;
const TAXA = { nivel: 0.04, ano: 0.2 };

function fatorDoAno(ano) {
  const t = Math.min(1, Math.max(0, (ano - ANO_INICIAL) / (ANO_FINAL - ANO_INICIAL)));
  return 0.7 + 0.3 * t;
}

function calcularDano(nivel, hoje, fator) {
  return Math.min(1, Math.max(0, hoje + (nivel - hoje) * fator));
}

function acimaDeHoje(dano, hoje) {
  return Math.max(0, (dano - hoje) / (1 - hoje));
}

function calcularEfeitos(danos, hoje = {}) {
  const co2 = danos.co2 || 0;
  const extra = acimaDeHoje(co2, hoje.co2 || 0);
  const desmatamento = Math.min(1, acimaDeHoje(danos.desmatamento || 0, hoje.desmatamento || 0) * 1.45);
  const fauna = Math.max(extra, desmatamento);
  return { gelo: co2, mar: extra, floresta: extra, seca: extra, nuvem: extra, calor: extra, fauna, desmatamento };
}

function aproximar(atual, alvo, taxa) {
  const novo = atual + (alvo - atual) * taxa;
  return Math.abs(alvo - novo) < 1e-3 ? alvo : novo;
}

function misturar(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

if (typeof module !== 'undefined') {
  module.exports = { fatorDoAno, calcularDano, calcularEfeitos, acimaDeHoje, aproximar, misturar };
}

if (typeof window !== 'undefined') {
  window.mundo = { niveis: {}, ano: ANO_INICIAL };
  window.alvo = { niveis: {}, ano: ANO_INICIAL };
  window.niveisHoje = {};
  window.efeitos = calcularEfeitos({});

  window.iniciarEstado = function () {
    for (const c of COMPOSTOS) {
      const hoje = porcentagemDe(c, c.hoje) / 100;
      niveisHoje[c.id] = hoje;
      mundo.niveis[c.id] = hoje;
      alvo.niveis[c.id] = hoje;
    }
    atualizarEstado();
  };

  window.atualizarEstado = function () {
    for (const id in alvo.niveis) mundo.niveis[id] = aproximar(mundo.niveis[id], alvo.niveis[id], TAXA.nivel);
    mundo.ano = aproximar(mundo.ano, alvo.ano, TAXA.ano);
    const fator = fatorDoAno(mundo.ano);
    const danos = {};
    for (const id in mundo.niveis) danos[id] = calcularDano(mundo.niveis[id], niveisHoje[id], fator);
    window.efeitos = calcularEfeitos(danos, niveisHoje);
  };

  window.aplicarNiveis = function (niveisPct) {
    for (const id in niveisPct) alvo.niveis[id] = niveisPct[id] / 100;
    console.log('Nostradamus: níveis aplicados', { ...alvo.niveis }, 'ano', alvo.ano);
  };

  window.definirAno = function (ano) {
    alvo.ano = ano;
  };
}
