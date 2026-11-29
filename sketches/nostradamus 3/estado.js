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

function calcularEfeitos(danos, hoje = {}, niveis = danos) {
  const co2 = danos.co2 || 0;
  const extra = acimaDeHoje(co2, hoje.co2 || 0);
  const acima = (id) => acimaDeHoje(danos[id] || 0, hoje[id] || 0);
  const desmatamento = Math.min(1, acima('desmatamento') * 1.45);
  // Abaixo de "hoje" o mundo melhora além do aprovado: prédios somem, floresta antiga volta.
  // 0 em hoje, 1 com a barra de desmatamento em zero. Lê a barra, não o dano: o ano amplifica
  // estrago futuro, mas "antes da indústria" tem que ser 100 % pré-industrial em qualquer ano.
  const hojeDesm = hoje.desmatamento || 0;
  const recuperacao = hojeDesm > 0 ? Math.max(0, (hojeDesm - (niveis.desmatamento || 0)) / hojeDesm) : 0;
  const microplastico = acima('microplastico');
  // Bichos somem com o calor, o desmatamento ou o microplástico — o que estiver pior.
  const fauna = Math.max(extra, desmatamento, microplastico);
  return {
    gelo: co2, mar: extra, floresta: extra, seca: extra, nuvem: extra, calor: extra, fauna, desmatamento,
    oceanoPalido: microplastico,       // microplástico: mar perde o azul
    detritos: acima('lixoEspacial'),    // satélites viram nuvem de detritos, aviões somem
    zonasMortas: acima('nh3'),          // manchas escuras na costa, peixes somem ali
    chuvaAcida: acima('so2'),           // florestas cinza, lagos e rios turvos (não mexe no mar)
    pfas: acima('pfas'),                // água leitosa, bichos adoecem (cinza, parados)
    recuperacao,
  };
}

// Lagos e rios recebem três compostos em cadeia: CO2 seca, SO2 turva, PFAS deixa leitoso.
// Cada um puxa a cor para a sua; com tudo no máximo, vence o último da cadeia.
function corDaAguaDoce(cores, e) {
  let cor = misturar(cores.lago, cores.seco, e.seca);
  cor = misturar(cor, cores.turvo, e.chuvaAcida);
  return misturar(cor, cores.leitoso, e.pfas);
}

function aproximar(atual, alvo, taxa, passos = 1) {
  const novo = atual + (alvo - atual) * (1 - Math.pow(1 - taxa, passos));
  return Math.abs(alvo - novo) < 1e-3 ? alvo : novo;
}

function misturar(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

if (typeof module !== 'undefined') {
  module.exports = { fatorDoAno, calcularDano, calcularEfeitos, acimaDeHoje, aproximar, misturar, corDaAguaDoce };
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
    for (const id in alvo.niveis) mundo.niveis[id] = aproximar(mundo.niveis[id], alvo.niveis[id], TAXA.nivel, dt);
    mundo.ano = aproximar(mundo.ano, alvo.ano, TAXA.ano, dt);
    const fator = fatorDoAno(mundo.ano);
    const danos = {};
    for (const id in mundo.niveis) danos[id] = calcularDano(mundo.niveis[id], niveisHoje[id], fator);
    window.efeitos = calcularEfeitos(danos, niveisHoje, mundo.niveis);
  };

  window.aplicarNiveis = function (niveisPct) {
    for (const id in niveisPct) alvo.niveis[id] = niveisPct[id] / 100;
    console.log('Nostradamus: níveis aplicados', { ...alvo.niveis }, 'ano', alvo.ano);
  };

  window.definirAno = function (ano) {
    alvo.ano = ano;
  };

  window.reiniciarMundo = function () {
    for (const id in niveisHoje) alvo.niveis[id] = niveisHoje[id];
    alvo.ano = ANO_INICIAL;
  };
}
