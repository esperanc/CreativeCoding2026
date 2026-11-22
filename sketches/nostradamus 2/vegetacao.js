let arvores = [];
let geoTroncos = [];
let geoCopas = [];
let alturaFaixa = [];

const TIPOS_ARVORE = ['pinheiro', 'redonda', 'arbusto', 'alta'];
const COPA = { tons: [0.85, 1, 1.15], faixas: 8, grupos: 4, marrom: [95, 70, 40], rapidez: 1.6 };
const TOM_POR_TIPO = { pinheiro: 1, redonda: 1, arbusto: 0.9, alta: 1.1 };

function criarVegetacao() {
  arvores = sortearFaces('terra', QTD.arvores).map((face) => ({
    pos: face.centro,
    normal: face.normal,
    escala: RAIO * random(0.04, 0.065),
    tipo: random(TIPOS_ARVORE),
    tom: random(0.8, 1.2),
    giro: random(TWO_PI),
  }));

  const alturas = arvores.map((a) => Math.hypot(...a.pos)).sort((x, y) => x - y);
  arvores.forEach((a, i) => {
    const t = a.tom * TOM_POR_TIPO[a.tipo];
    a.tomIdx = t < 0.93 ? 0 : t < 1.07 ? 1 : 2;
    a.grupo = Math.floor((((i + 1) * 0.6180339887) % 1) * COPA.grupos);
    const h = Math.hypot(...a.pos);
    let pos = alturas.findIndex((x) => x >= h);
    a.faixa = Math.min(COPA.faixas - 1, Math.floor((pos / alturas.length) * COPA.faixas));
  });
  alturaFaixa = Array.from({ length: COPA.faixas }, (_, f) => {
    const da = arvores.filter((a) => a.faixa === f).map((a) => Math.hypot(...a.pos));
    return da.length ? da.reduce((x, y) => x + y, 0) / da.length : Infinity;
  });

  const emPe = (a, parte) => {
    push();
    posicionarNaSuperficie(a.pos, a.normal);
    rotateY(a.giro);
    desenharArvore(a, parte);
    pop();
  };
  const porGrupo = (filtro, parte) => Array.from({ length: COPA.grupos }, (_, g) =>
    semCor(buildGeometry(() => { for (const a of arvores) if (a.grupo === g && filtro(a)) emPe(a, parte); }))
  );
  geoTroncos = Array.from({ length: COPA.faixas }, (_, f) => porGrupo((a) => a.faixa === f, 'tronco'));
  geoCopas = COPA.tons.map((_, tom) => Array.from({ length: COPA.faixas }, (_, f) =>
    porGrupo((a) => a.tomIdx === tom && a.faixa === f, 'copa')
  ));
}

function desenharArvore(a, parte) {
  const h = a.escala;
  const tronco = parte === 'tronco', copa = parte === 'copa';

  if (a.tipo === 'pinheiro') {
    translate(0, h * 0.2, 0);
    if (tronco) cylinder(h * 0.08, h * 0.4, 5, 1, false, false);
    translate(0, h * 0.45, 0);
    if (copa) cone(h * 0.35, h * 0.7, 6, 1, false);
    translate(0, h * 0.35, 0);
    if (copa) cone(h * 0.26, h * 0.55, 6, 1, false);
  } else if (a.tipo === 'redonda') {
    translate(0, h * 0.25, 0);
    if (tronco) cylinder(h * 0.09, h * 0.5, 5, 1, false, false);
    translate(0, h * 0.5, 0);
    if (copa) sphere(h * 0.42, 7, 5);
  } else if (a.tipo === 'arbusto') {
    if (!copa) return;
    translate(0, h * 0.2, 0);
    sphere(h * 0.3, 6, 4);
    push(); translate(h * 0.25, h * 0.05, h * 0.1); sphere(h * 0.22, 6, 4); pop();
    push(); translate(-h * 0.22, h * 0.1, -h * 0.12); sphere(h * 0.24, 6, 4); pop();
  } else {
    translate(0, h * 0.45, 0);
    if (tronco) cylinder(h * 0.06, h * 0.9, 5, 1, false, false);
    translate(0, h * 0.55, 0);
    if (copa) sphere(h * 0.22, 6, 4);
  }
}

function desenharVegetacao() {
  if (arvores.length === 0) return;
  const r = raioMar();
  const t = Math.min(1, efeitos.floresta * COPA.rapidez);
  const alfas = Array.from({ length: COPA.grupos }, (_, g) => alfaDaFatia(g, efeitos.desmatamento, COPA.grupos));
  push();
  noStroke();
  for (let g = 0; g < COPA.grupos; g++) {
    if (alfas[g] <= 0) continue;
    fill(CORES.madeira[0], CORES.madeira[1], CORES.madeira[2], 255 * alfas[g]);
    for (let f = 0; f < COPA.faixas; f++) if (alturaFaixa[f] >= r) model(geoTroncos[f][g]);
    COPA.tons.forEach((fator, tom) => {
      const verde = CORES.folha.map((c) => c * fator);
      const cor = misturar(verde, COPA.marrom, t);
      fill(cor[0], cor[1], cor[2], 255 * alfas[g]);
      for (let f = 0; f < COPA.faixas; f++) if (alturaFaixa[f] >= r) model(geoCopas[tom][f][g]);
    });
  }
  pop();
}
