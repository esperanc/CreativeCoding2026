// Ateliê de Cobogós — arquivo gerado por fonte/juntar.py a partir dos módulos de fonte/.
// Não edite aqui: edite os módulos e rode o juntar.py de novo.

// ======================================================================
// desenhos.js
// ======================================================================

// desenhos.js — geometria 2D dos cobogós (JavaScript puro, sem p5)
//
// Tudo aqui trabalha num módulo de 0 a 1, com v para cima. Um "vazado" é um polígono
// (lista de pontos [u, v]); um módulo é a lista dos vazados de um cobogó.
// Este arquivo não usa nenhuma função do p5, só Math: assim ele pode ser usado também
// fora do sketch (no site da loja, inclusive no servidor), e não corre o risco de passar
// valores que a validação do p5 recusa.

const Desenhos = (() => {
  const { PI, sin, cos, hypot, acos, abs, sign, min, max } = Math;
  const DOIS_PI = 2 * PI, MEIO_PI = PI / 2; // nomes próprios: TWO_PI e HALF_PI são do p5
  const limitar = (v, a, b) => min(b, max(a, v));

  const M = 0.11; // espessura relativa do caixilho de cada cobogó (fração do módulo)
  const GRADE = 12; // divisões da grade de encaixe do editor
  const PASSOS_CURVA = 10; // segmentos de reta por lado curvo

  // ------------------------------------------------------------ polígonos

  // Área com sinal (fórmula do laço): positiva no sentido anti-horário
  function areaPoly(p) {
    let a = 0;
    for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; }
    return a / 2;
  }
  // O p5 2 (beginContour) e a malha estanque esperam os vazados no sentido horário
  const horario = (h) => (areaPoly(h) > 0 ? [...h].reverse() : h);
  // Gira um vazado em múltiplos de 90° em torno do centro do módulo (preserva o sentido)
  const rotq = (poly, k) => poly.map(([x, y]) => { for (let i = 0; i < k; i++) [x, y] = [1 - y, x]; return [x, y]; });
  // Espelha na vertical do meio e inverte a ordem, para manter o sentido
  const espelhaX = (poly) => poly.map(([x, y]) => [1 - x, y]).reverse();

  function segmentosCruzam(a, b, c, d) {
    const o = (p, q, r) => sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }
  function dentro(pt, poly) {
    let d = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) d = !d;
    }
    return d;
  }
  // Dois vazados que se cruzam (ou um vazado torto) deixam a malha com falhas
  function furosSeCruzam(furos) {
    for (let i = 0; i < furos.length; i++) for (let j = i + 1; j < furos.length; j++) {
      const A = furos[i], B = furos[j];
      if (dentro(A[0], B) || dentro(B[0], A)) return true;
      for (let a = 0; a < A.length; a++) for (let b = 0; b < B.length; b++)
        if (segmentosCruzam(A[a], A[(a + 1) % A.length], B[b], B[(b + 1) % B.length])) return true;
    }
    for (const P of furos) for (let a = 0; a < P.length; a++) for (let b = a + 2; b < P.length; b++) {
      if (a === 0 && b === P.length - 1) continue;
      if (segmentosCruzam(P[a], P[(a + 1) % P.length], P[b], P[(b + 1) % P.length])) return true;
    }
    return false;
  }
  function distPontoSegmento(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = L2 ? limitar(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0;
    return hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  function distanciaEntre(A, B) {
    if (dentro(A[0], B) || dentro(B[0], A)) return 0;
    let m = Infinity;
    for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
      const a0 = A[i], a1 = A[(i + 1) % A.length], b0 = B[j], b1 = B[(j + 1) % B.length];
      if (segmentosCruzam(a0, a1, b0, b1)) return 0;
      m = min(m, distPontoSegmento(a0, b0, b1), distPontoSegmento(b0, a0, a1));
    }
    return m;
  }
  // Maior "teto" de um vazado: trechos do contorno com material em cima e menos de 45° de
  // inclinação, que a impressora faz no ar. Coordenadas com y para cima na posição de impressão.
  function tetoDoVazado(poly) {
    const s = sign(areaPoly(poly)) || 1, n = poly.length;
    let maior = 0, corrida = 0;
    for (let i = 0; i < 2 * n; i++) { // duas voltas: um teto pode atravessar o começo do contorno
      const a = poly[i % n], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1];
      const normalY = s > 0 ? -dx : dx; // componente vertical da normal para fora do vazado
      if (normalY > 0 && abs(dy) < abs(dx)) { corrida += abs(dx); maior = max(maior, corrida); }
      else corrida = 0;
    }
    return maior;
  }
  // Relação de cheios e vazios (Armando de Holanda): fração do módulo que é furo
  const taxaDeVazado = (furos) => limitar(furos.reduce((s, h) => s + abs(areaPoly(h)), 0), 0, 1);

  // ------------------------------------------------------------ desenhos prontos

  function oval(cx, cy, rx, ry, n = 36) {
    const p = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * DOIS_PI; p.push([cx + cos(a) * rx, cy + sin(a) * ry]); }
    return p;
  }
  function lente(A, B, bw, n = 14) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = hypot(dx, dy), nx = -dy / L, ny = dx / L, p = [];
    for (let i = 0; i <= n; i++) { const t = i / n, b = sin(PI * t) * bw; p.push([A[0] + dx * t + nx * b, A[1] + dy * t + ny * b]); }
    for (let i = n - 1; i > 0; i--) { const t = i / n, b = sin(PI * t) * bw; p.push([A[0] + dx * t - nx * b, A[1] + dy * t - ny * b]); }
    return p;
  }
  function onda(cy, meia, amp, m, n = 24) {
    const cima = [], baixo = [];
    for (let i = 0; i <= n; i++) {
      const u = m + ((1 - 2 * m) * i) / n, s = sin(((u - m) / (1 - 2 * m)) * DOIS_PI) * amp;
      cima.push([u, cy + meia + s]); baixo.push([u, cy - meia + s]);
    }
    return baixo.concat(cima.reverse());
  }
  // Gota com a ponta para cima (a ponta dispensa suporte na impressão)
  function gota(cx, cy, r, pontaY, n = 28) {
    const th = acos(r / (pontaY - cy)), p = [];
    for (let i = 0; i <= n; i++) { const a = MEIO_PI + th + (i / n) * (DOIS_PI - 2 * th); p.push([cx + cos(a) * r, cy + sin(a) * r]); }
    p.push([cx, pontaY]);
    return p;
  }
  // Arco ogival: base reta, laterais retas e dois arcos de raio igual à largura
  function ogiva(x0, x1, y0, ys, n = 10) {
    const w = x1 - x0, p = [[x0, y0], [x1, y0], [x1, ys]];
    for (let i = 1; i < n; i++) { const a = (i / n) * (PI / 3); p.push([x0 + cos(a) * w, ys + sin(a) * w]); }
    p.push([x0 + w / 2, ys + w * sin(PI / 3)]);
    for (let i = n - 1; i > 0; i--) { const a = (i / n) * (PI / 3); p.push([x1 - cos(a) * w, ys + sin(a) * w]); }
    p.push([x0, ys]);
    return p;
  }
  function meiaLua(cx, cy, r, n = 24) {
    const p = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * PI; p.push([cx + cos(a) * r, cy + sin(a) * r]); }
    return p;
  }
  function crescente(cx, cy, rx, ryFora, ryDentro, n = 24) {
    const p = [];
    for (let i = 0; i <= n; i++) { const a = PI + (i / n) * PI; p.push([cx + cos(a) * rx, cy + sin(a) * ryFora]); }
    for (let i = n - 1; i > 0; i--) { const a = PI + (i / n) * PI; p.push([cx + cos(a) * rx, cy + sin(a) * ryDentro]); }
    return p;
  }

  // Cada desenho devolve os vazados de um módulo (m = caixilho)
  const PRONTOS = {
    petalas: { nome: "Pétalas", furos: (m) => { const g = 0.07, b = 0.12; return [lente([0.5, 0.5 + g], [0.5, 1 - m], b), lente([0.5, 0.5 - g], [0.5, m], b), lente([0.5 + g, 0.5], [1 - m, 0.5], b), lente([0.5 - g, 0.5], [m, 0.5], b)]; } },
    circulo: { nome: "Círculo", furos: (m) => [oval(0.5, 0.5, 0.5 - m, 0.5 - m)] },
    losango: { nome: "Losango", furos: (m) => [[[0.5, m], [1 - m, 0.5], [0.5, 1 - m], [m, 0.5]]] },
    ampulheta: { nome: "Ampulheta", furos: (m) => { const g = 0.06, s = 0.08; return [
      [[m + s, 1 - m], [1 - m - s, 1 - m], [0.5, 0.5 + g]], [[1 - m - s, m], [m + s, m], [0.5, 0.5 - g]],
      [[1 - m, 1 - m - s], [1 - m, m + s], [0.5 + g, 0.5]], [[m, m + s], [m, 1 - m - s], [0.5 - g, 0.5]]]; } },
    quadras: { nome: "Quadras", furos: (m) => { const g = 0.1, q = (1 - 2 * m - g) / 2, r = []; for (const x of [m, m + q + g]) for (const y of [m, m + q + g]) r.push([[x, y], [x + q, y], [x + q, y + q], [x, y + q]]); return r; } },
    ondas: { nome: "Ondas", furos: (m) => [onda(0.3, 0.09, 0.08, m), onda(0.7, 0.09, 0.08, m)] },
    arco: { nome: "Arco", furos: (m) => { const i = m + 0.08, r = 0.5 - i, p = [[i, m], [1 - i, m]]; for (let k = 0; k <= 20; k++) { const a = (k / 20) * PI; p.push([0.5 + cos(a) * r, 0.55 + sin(a) * r]); } return [p]; } },
    folha: { nome: "Folha", furos: (m) => [lente([m + 0.04, m + 0.04], [1 - m - 0.04, 1 - m - 0.04], 0.2, 18)] },
    catavento: { nome: "Cata-vento", furos: (m) => { const g = 0.045, b = [[0.5 + g, 0.5 + g], [1 - m, 0.5 + g], [1 - m, 1 - m - 0.02]]; return [0, 1, 2, 3].map((k) => rotq(b, k)); } },
    meialua: { nome: "Meia-lua", furos: (m) => [meiaLua(0.5, 0.51, 0.5 - m - 0.02), crescente(0.5, 0.43, 0.5 - m - 0.02, 0.43 - m - 0.01, 0.12)] },
    gota: { nome: "Gota", furos: (m) => [gota(0.5, m + 0.27, 0.25, 1 - m)] },
    ogivas: { nome: "Ogivas", furos: (m) => { const g = 0.05, w = (1 - 2 * m - 2 * g) / 3, ys = 1 - m - w * sin(PI / 3); return [0, 1, 2].map((i) => ogiva(m + i * (w + g), m + i * (w + g) + w, m, ys)); } },
  };

  // ------------------------------------------------------------ desenho próprio
  // Um vazado desenhado tem cantos (p) e, para cada lado, uma curva opcional (c): o lado i
  // vai do canto i ao i+1. A curva é [a, b]: o ponto por onde ela passa, deslocado do meio do
  // lado em frações do comprimento, ao longo do lado (a) e para fora do vazado (b). Por ser
  // relativo, ele acompanha o lado quando um canto é movido.

  const SIMETRIAS = {
    nenhuma: { nome: "Nenhuma" },
    espelho: { nome: "Espelho" },
    rot2: { nome: "Giro de 180° (×2)" },
    rot4: { nome: "Giro de 90° (×4)" },
    cal8: { nome: "Caleidoscópio (×8)" },
  };

  function pontoDaCurva(A, B, cv, sentido) {
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const nx = sentido > 0 ? dy : -dy, ny = sentido > 0 ? -dx : dx; // normal para fora
    const [a, b] = cv || [0, 0];
    return [(A[0] + B[0]) / 2 + a * dx + b * nx, (A[1] + B[1]) / 2 + a * dy + b * ny];
  }
  function curvaDoPonto(A, B, K, sentido) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1e-9;
    const nx = sentido > 0 ? dy : -dy, ny = sentido > 0 ? -dx : dx;
    const rx = K[0] - (A[0] + B[0]) / 2, ry = K[1] - (A[1] + B[1]) / 2;
    return [(rx * dx + ry * dy) / L2, (rx * nx + ry * ny) / L2];
  }
  const lado = (cv) => (!cv || (abs(cv[0]) < 1e-3 && abs(cv[1]) < 1e-3) ? null : cv);

  // Contorno com cada lado curvo virando uma Bézier quadrática que passa pelo ponto da curva K:
  // no meio, B(½) = ¼A + ½C + ¼B, então o controle é C = 2K − (A + B)/2
  function contornoDoVazado(v) {
    const P = v.p, out = [], s = sign(areaPoly(P)) || 1;
    for (let i = 0; i < P.length; i++) {
      const A = P[i], B = P[(i + 1) % P.length];
      out.push(A);
      const cv = lado(v.c[i]);
      if (!cv) continue;
      const K = pontoDaCurva(A, B, cv, s);
      const C = [2 * K[0] - (A[0] + B[0]) / 2, 2 * K[1] - (A[1] + B[1]) / 2];
      for (let k = 1; k < PASSOS_CURVA; k++) {
        const t = k / PASSOS_CURVA, u = 1 - t;
        out.push([u * u * A[0] + 2 * u * t * C[0] + t * t * B[0], u * u * A[1] + 2 * u * t * C[1] + t * t * B[1]]);
      }
    }
    return out;
  }

  function copiasPorSimetria(poly, sim) {
    switch (sim) {
      case "espelho": return [poly, espelhaX(poly)];
      case "rot2": return [poly, rotq(poly, 2)];
      case "rot4": return [0, 1, 2, 3].map((k) => rotq(poly, k));
      case "cal8": return [0, 1, 2, 3].flatMap((k) => [rotq(poly, k), rotq(espelhaX(poly), k)]);
      default: return [poly];
    }
  }

  // Vazados de um módulo desenhado ({ polys, sim }): curvas, simetria, moldura e sentido horário
  function furosDoModulo(modulo, m = M) {
    const furos = [], centros = [];
    for (const v of modulo.polys) {
      if (v.p.length < 3) continue;
      for (const c of copiasPorSimetria(contornoDoVazado(v), modulo.sim)) {
        const p = horario(c.map(([x, y]) => [limitar(x, m, 1 - m), limitar(y, m, 1 - m)]));
        if (abs(areaPoly(p)) < 1e-4) continue;
        // Um vazado no centro coincide com a própria cópia girada: fica só um
        const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
        if (centros.some(([x, y]) => hypot(x - cx, y - cy) < 0.01)) continue;
        centros.push([cx, cy]);
        furos.push(p);
      }
    }
    return furos;
  }

  return {
    M, GRADE, PASSOS_CURVA, PRONTOS, SIMETRIAS,
    areaPoly, horario, rotq, espelhaX, segmentosCruzam, dentro, furosSeCruzam,
    distPontoSegmento, distanciaEntre, tetoDoVazado, taxaDeVazado,
    pontoDaCurva, curvaDoPonto, lado, contornoDoVazado, copiasPorSimetria, furosDoModulo,
  };
})();

if (typeof module === "object" && module.exports) module.exports = Desenhos;

// ======================================================================
// acervo.js
// ======================================================================

// acervo.js — cobogós do Nordeste redesenhados para o ateliê (JavaScript puro, sem p5)
//
// Módulos redesenhados a partir dos estudos de caso de Araújo e Engler (2025), "Design e
// modernidade de cobogós na arquitetura do Nordeste" (Revista Arquitetura e Lugar, v. 3, n. 11).
// São redesenhos livres: os módulos reais medem de 12 a 50 cm, e aqui viram módulos de 3,4 a
// 6 cm numa luminária. Cada cobogó entra no editor como ponto de partida e pode ser modificado.
// Um cobogó tem de 1 a 4 módulos ({ polys, sim }) e a trama em que eles se repetem.

const Acervo = (() => {
  const quadrado = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const reto = (p) => ({ p, c: p.map(() => null) });
  const triPraCima = (cx, cy, s) => [[cx - s, cy - s * 0.8], [cx + s, cy - s * 0.8], [cx, cy + s]];
  // Frisos de Athos Bulcão: três fendas paralelas, deitadas (h) ou em pé (v), numa região do módulo
  const frisos = (dir, x0, y0, x1, y1) => [0, 1, 2].map((k) => (dir === "h"
    ? quadrado(x0, y0 + k * 0.12, x1, y0 + k * 0.12 + 0.06)
    : quadrado(x0 + k * 0.12, y0, x0 + k * 0.12 + 0.06, y1)));

  const COBOGOS = {
    olinda: {
      nome: "Caixa d'Água de Olinda",
      onde: "Olinda (PE), 1936", autor: "Luiz Nunes",
      material: "Cimento, cascalho e areia, pintado de cal", funcao: "Proteção solar e ventilação",
      nota: "Um dos primeiros cobogós da arquitetura moderna, base da fachada da Caixa d'Água, tombada pelo IPHAN. Módulo de 50 × 50 × 7 cm com furos quadriculares de 3 × 3 cm. Aqui, com menos furos, para caber na escala da luminária.",
      // Um quadrante de 2 × 2 quadradinhos; o giro de 90° completa a grade 4 × 4
      modulos: [{ polys: [quadrado(0.525, 0.525, 0.6825, 0.6825), quadrado(0.7325, 0.525, 0.89, 0.6825), quadrado(0.525, 0.7325, 0.6825, 0.89), quadrado(0.7325, 0.7325, 0.89, 0.89)].map(reto), sim: "rot4" }],
      trama: "igual",
    },
    ufrn: {
      nome: "Faculdade de Odontologia da UFRN",
      onde: "Natal (RN), 1965", autor: "Moacyr Gomes",
      material: "Concreto moldado no local", funcao: "Segunda pele e proteção solar (fachadas oeste e sul)",
      nota: "Trama que imita tijolinhos alternados, em faixas de cerca de 60 cm que ocupam o pé-direito inteiro e reforçam a verticalidade.",
      modulos: [{
        polys: [0, 1, 2, 3].flatMap((k) => {
          const y0 = 0.11 + 0.21 * k, y1 = y0 + 0.15;
          return k % 2 ? [quadrado(0.11, y0, 0.26, y1), quadrado(0.32, y0, 0.68, y1), quadrado(0.74, y0, 0.89, y1)] : [quadrado(0.11, y0, 0.47, y1), quadrado(0.53, y0, 0.89, y1)];
        }).map(reto),
        sim: "nenhuma",
      }],
      trama: "igual",
    },
    caicara: {
      nome: "Edifício Caiçara",
      onde: "São Luís (MA), 1967", autor: "Construtora Caiçara",
      material: "Concreto", funcao: "Privacidade, luz e ventilação na circulação interna",
      nota: "Primeiro edifício residencial moderno de São Luís. O cobogó tem um furo circular de cerca de 20 cm. Repare no aviso de impressão: o alto de um círculo grande é um teto quase plano.",
      // Losango de lados curvos: com o ponto da curva a 0,207 do lado, vira quase um círculo
      modulos: [{ polys: [{ p: [[0.5, 0.16], [0.84, 0.5], [0.5, 0.84], [0.16, 0.5]], c: [[0, 0.207], [0, 0.207], [0, 0.207], [0, 0.207]] }], sim: "nenhuma" }],
      trama: "igual",
    },
    osorio: {
      nome: "Edifício Osório de Carvalho",
      onde: "Salvador (BA), 1968", autor: "Paulo Ormindo David de Azevedo",
      material: "Concreto", funcao: "Proteção solar e privacidade (fachada poente)",
      nota: "Faixa vertical de cobogós triangulares de abertura pequena no eixo da fachada. Com a ponta para cima, o triângulo se sustenta sozinho na impressão.",
      modulos: [{ polys: [triPraCima(0.32, 0.31, 0.13), triPraCima(0.68, 0.31, 0.13), triPraCima(0.32, 0.67, 0.13), triPraCima(0.68, 0.67, 0.13)].map(reto), sim: "nenhuma" }],
      trama: "igual",
    },
    ufcg: {
      nome: "Bloco administrativo CM da UFCG",
      onde: "Campina Grande (PB), 1977", autor: "Tertuliano Dionísio",
      material: "Concreto aparente", funcao: "Peitoril ventilado (fachadas norte e sul)",
      nota: "Módulo em H de 12 × 12 × 5 cm, assentado alternadamente na horizontal e na vertical: é a trama em xadrez girado 90°. Quatro módulos formam a trama que se repete no painel.",
      modulos: [{ polys: [quadrado(0.36, 0.6, 0.64, 0.89)].map(reto), sim: "rot2" }],
      trama: "xadrez",
    },
    fiep: {
      nome: "Sede da FIEP (cobogós de Athos Bulcão)",
      onde: "Campina Grande (PB), 1978", autor: "Athos Bulcão, com Cydno da Silveira, Amélia Gama e Mônica Vertes",
      material: "Cerâmica natural", funcao: "Segunda pele com ventilação cruzada",
      nota: "Athos Bulcão desenhou quatro módulos de 30 × 30 × 10 cm com linhas retas paralelas e perpendiculares, articulados num efeito rendado. Aqui são quatro módulos de frisos, montados na trama de quatro módulos em 2 × 2.",
      modulos: [
        { polys: [...frisos("h", 0.14, 0.56, 0.44), ...frisos("v", 0.56, 0.14, 0.86, 0.44)].map(reto), sim: "nenhuma" },
        { polys: [...frisos("v", 0.56, 0.56, 0.86, 0.86), ...frisos("h", 0.14, 0.14, 0.44)].map(reto), sim: "nenhuma" },
        { polys: [quadrado(0.14, 0.47, 0.44, 0.53), quadrado(0.56, 0.47, 0.86, 0.53), quadrado(0.47, 0.14, 0.53, 0.41), quadrado(0.47, 0.59, 0.53, 0.86)].map(reto), sim: "nenhuma" },
        { polys: [...frisos("v", 0.32, 0.2, 0.68, 0.8)].map(reto), sim: "nenhuma" },
      ],
      trama: "quatro",
    },
  };

  return { COBOGOS };
})();

if (typeof module === "object" && module.exports) module.exports = Acervo;

// ======================================================================
// peca.js
// ======================================================================

// peca.js — a luminária como objeto: opções, medidas, trama, preço e checagem de impressão
// (JavaScript puro, sem p5; depende de desenhos.js)
//
// Peca.montar(cfg, modulos) devolve tudo o que o sketch (e a loja) precisam saber da peça:
// dimensões do prisma, vazados de cada casa da trama em cada face, taxa de vazado, checagem
// de impressão, massa, tempo, preço e transmitância da parede.

const Peca = (() => {
  const D = typeof Desenhos !== "undefined" ? Desenhos : require("./desenhos.js");
  const { PI, sin, cos, round, max, min, exp, abs } = Math;

  // ------------------------------------------------------------ opções

  const FORMATOS = {
    hex: { nome: "Hexagonal", n: 6, code: "H6" },
    quad: { nome: "Quadrada", n: 4, code: "Q4" },
    oct: { nome: "Octogonal", n: 8, code: "O8" },
    cil: { nome: "Cilíndrica", n: 0, code: "C" },
  };
  const TAMANHOS = { p: { nome: "P · 12 × 18 cm", d: 12, h: 18 }, m: { nome: "M · 16 × 24 cm", d: 16, h: 24 }, g: { nome: "G · 22 × 32 cm", d: 22, h: 32 } };
  const ESCALAS = { grande: { nome: "Grande (≈ 6 cm)", t: 6 }, media: { nome: "Média (≈ 4,5 cm)", t: 4.5 }, fina: { nome: "Fina (≈ 3,4 cm)", t: 3.4 } };
  const USOS = { mesa: { nome: "Mesa", kit: 79 }, pendente: { nome: "Pendente", kit: 94 } };
  const CORES = {
    terracota: { nome: "Terracota", hex: "#b65a3a" },
    barro: { nome: "Barro cru", hex: "#c08458" },
    leitoso: { nome: "Branco leitoso", hex: "#f2eee6" },
    branco: { nome: "Branco cal", hex: "#efece5" },
    concreto: { nome: "Concreto", hex: "#9c9e99" },
    musgo: { nome: "Verde musgo", hex: "#5d6b47" },
    azul: { nome: "Azul azulejo", hex: "#2d4f8c" },
    ocre: { nome: "Ocre", hex: "#c9922f" },
    grafite: { nome: "Grafite", hex: "#35373b" },
  };
  const ACABAMENTOS = { fosca: { nome: "Fosca", extra: 0 }, acetinada: { nome: "Acetinada (+R$ 25)", extra: 25 } };
  // Profundidade da parede. O cobogó de barro tem corpo (o de Olinda tem 7 cm para 50 cm de lado;
  // o da UFCG, 5 cm para 12 cm): parede grossa faz de cada vazado um pequeno túnel.
  const PAREDES = {
    casca: { nome: "Casca fina (1,6 mm)", d: 0.16 },
    fina: { nome: "Fina (3,5 mm)", d: 0.35 },
    media: { nome: "Média (6 mm)", d: 0.6 },
    barro: { nome: "Cobogó de barro (10 mm)", d: 1.0 },
  };
  const MATERIAIS = {
    opaco: { nome: "Opaco (cerâmica ou PLA comum)" },
    leitoso: { nome: "PLA branco leitoso (translúcido)" },
  };
  // Como os módulos se repetem na face
  const TRAMAS = {
    igual: { nome: "Repetir o módulo" },
    xadrez: { nome: "Xadrez girado 90°" },
    espelho: { nome: "Espelho alternado" },
    giro4: { nome: "Giro em 2 × 2" },
    quatro: { nome: "Quatro módulos em 2 × 2" },
  };
  const DESENHOS = { ...Object.fromEntries(Object.entries(D.PRONTOS).map(([k, v]) => [k, { nome: v.nome }])), meu: { nome: "✎ Meu desenho" } };

  const OPCOES = { shape: FORMATOS, pattern: DESENHOS, size: TAMANHOS, scale: ESCALAS, trama: TRAMAS, depth: PAREDES, material: MATERIAIS, use: USOS, finish: CORES, texture: ACABAMENTOS };
  const PADRAO = { shape: "hex", pattern: "meu", size: "m", scale: "media", trama: "igual", depth: "barro", material: "opaco", use: "mesa", finish: "terracota", texture: "fosca" };

  // Só chaves e valores conhecidos; o resto volta ao padrão
  function normalizar(cfg) {
    const c = {};
    for (const [k, dict] of Object.entries(OPCOES)) c[k] = cfg && Object.prototype.hasOwnProperty.call(dict, cfg[k]) ? cfg[k] : PADRAO[k];
    return c;
  }

  // ------------------------------------------------------------ impressão e custo

  const PLACA = 0.4, BOCAL_R = 2.1; // cm
  const IMPRESSAO = { casca: 0.09, preenchimento: 0.15, densidade: 1.24 }; // cm, fração, g/cm³
  // Custos lidos do ERPNext da Bralma em 26/10/2026; os marcados "estimativa" não estão no ERP
  const CUSTOS = {
    plaPorGrama: 0.082, // PLA Voolt3D, caixa 10 kg
    gramasPorHora: 29, // Bambu Lab A1
    maquinaHora: 2.2, // depreciação + energia + internet
    maoDeObraHora: 50,
    maoDeObraHoras: 0.5, // estimativa
    embalagem: 15, // estimativa
    margem: 0.4, // estimativa
  };
  // Bico de 0,4 mm: uma ponte precisa de 2 linhas (0,8 mm); 3 linhas (1,2 mm) é mais segura
  const BICO = 0.4, PONTE_MIN = 2 * BICO, PONTE_BOA = 3 * BICO; // mm
  const TETO_SEM_PONTE = 8, TETO_MAX = 20; // mm

  // Transmitância da parede de PLA branco leitoso. Wang e Zhou (2023) mediram 65–73% com 0,8 mm,
  // 50–65% com 1,6 mm e 30–45% com 2,4 mm. Um ajuste exponencial (lei de Beer–Lambert) aos pontos
  // médios dá T(e) = 0,975 · e^(−0,381 · e), com e em mm.
  const transmitancia = (cfg) => (cfg.material === "leitoso" ? 0.975 * exp(-0.381 * PAREDES[cfg.depth].d * 10) : 0);

  // ------------------------------------------------------------ trama

  const GIRO4 = [0, 1, 3, 2]; // giro de cada casa do bloco 2 × 2, em quartos de volta

  // Vazados da casa (r, c) da face. "unidades" é a lista de módulos já transformados em vazados.
  function furosNaCasa(unidades, r, c, trama) {
    const u = unidades[0];
    switch (trama) {
      case "xadrez": return (r + c) % 2 ? u.map((h) => D.rotq(h, 1)) : u;
      case "espelho": return c % 2 ? u.map(D.espelhaX) : u;
      case "giro4": { const k = GIRO4[(r % 2) * 2 + (c % 2)]; return k ? u.map((h) => D.rotq(h, k)) : u; }
      case "quatro": return unidades[(r % 2) * 2 + (c % 2)] || u;
      default: return u;
    }
  }
  // Todas as versões diferentes de módulo que aparecem na face (para a checagem de impressão)
  function variantes(unidades, trama) {
    const u = unidades[0];
    if (trama === "espelho") return [u, u.map(D.espelhaX)];
    if (trama === "xadrez") return [u, u.map((h) => D.rotq(h, 1))];
    if (trama === "giro4") return [0, 1, 2, 3].map((k) => u.map((h) => D.rotq(h, k)));
    if (trama === "quatro") return unidades;
    return [u];
  }
  // Os módulos da peça, como listas de vazados no sentido horário
  function unidadesDa(cfg, modulos) {
    if (cfg.pattern !== "meu") return [D.PRONTOS[cfg.pattern].furos(D.M).map(D.horario)];
    const usados = cfg.trama === "quatro" ? modulos.slice(0, 4) : modulos.slice(0, 1);
    return usados.map((m) => D.furosDoModulo(m));
  }

  // ------------------------------------------------------------ checagem de impressão

  function checarImpressao(unidades, trama, tw, th, pendant) {
    const W = tw * 10, Hm = th * 10; // módulo em mm
    const emMM = (h) => h.map(([u, v]) => [u * W, v * Hm]);
    let ponte = Infinity, borda = Infinity, teto = 0, algum = false;
    for (const furos of unidades.map((u) => u.map(emMM))) {
      if (furos.length) algum = true;
      for (let i = 0; i < furos.length; i++) for (let j = i + 1; j < furos.length; j++) ponte = min(ponte, D.distanciaEntre(furos[i], furos[j]));
      for (const f of furos) for (const [x, y] of f) borda = min(borda, x, W - x, y, Hm - y);
    }
    // Entre módulos vizinhos, a ponte é a soma das bordas dos dois lados
    ponte = min(ponte, 2 * borda);
    // O pendente é impresso de cabeça para baixo: o que era teto vira chão e vice-versa
    for (const variante of variantes(unidades, trama)) for (const h of variante) {
      teto = max(teto, D.tetoDoVazado(emMM(h).map(([x, y]) => [x, pendant ? Hm - y : y])));
    }
    return { ponte: algum ? ponte : Infinity, teto };
  }

  // ------------------------------------------------------------ a peça

  function montar(cfgEntrada, modulos) {
    const cfg = normalizar(cfgEntrada);
    const sz = TAMANHOS[cfg.size], t = ESCALAS[cfg.scale].t, pendant = cfg.use === "pendente";
    const a = sz.d / 2, H = sz.h, d = PAREDES[cfg.depth].d, pt = PLACA;
    const n = FORMATOS[cfg.shape].n || max(10, round((PI * sz.d) / t));
    const R = a / cos(PI / n), w = 2 * R * sin(PI / n), Rin = (a - d) / cos(PI / n);
    const bandB = pendant ? 1.2 : 1.8, bandT = pendant ? 1.8 : 1.2;
    const cols = max(1, round(w / t)), tw = w / cols;
    const altura = H - bandB - bandT, rows = max(1, round(altura / tw)), th = altura / rows;
    const unidades = unidadesDa(cfg, modulos || []);
    const trama = cfg.pattern !== "meu" && cfg.trama === "quatro" ? "igual" : cfg.trama;

    // Casas da face: x de −w/2 a w/2, y (altura) de 0 a H, em cm
    const casas = [], holes = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x0 = -w / 2 + c * tw, y0 = bandB + r * th;
      const furos = furosNaCasa(unidades, r, c, trama).map((h) => h.map(([u, v]) => [x0 + u * tw, y0 + v * th]));
      casas.push({ r, c, x0, y0, x1: x0 + tw, y1: y0 + th, furos });
      holes.push(...furos);
    }
    const baseY = pendant ? 34 : 0;
    const br = min(3, a * 0.32);
    const bulbH = pendant ? H - 3.6 - br : 3.4 + br;
    const vazado = unidades.reduce((s, u) => s + D.taxaDeVazado(u), 0) / unidades.length;

    const lamp = {
      cfg, trama, n, a, w, H, R, Rin, d, pt, rows, cols, tw, th, bandB, bandT, casas, holes, pendant,
      baseY, br, bulbH, bulbY: -(baseY + bulbH), vazado, modulo: [tw * 10, th * 10],
      impressao: checarImpressao(unidades, trama, tw, th, pendant), transmitancia: transmitancia(cfg),
      cruzam: unidades.some((u) => u.length && D.furosSeCruzam(u)),
    };
    return Object.assign(lamp, numeros(lamp));
  }

  // Área, volume, massa impressa, tempo e preço
  function numeros(lamp) {
    const { cfg, n, w, H, R, Rin, a, d, pt, holes } = lamp;
    let furos = 0, perim = 0;
    for (const h of holes) {
      furos += abs(D.areaPoly(h));
      for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; perim += Math.hypot(q[0] - p[0], q[1] - p[1]); }
    }
    const face = w * H - furos;
    const fatorDentro = (a - d) / a; // a face de dentro é mais estreita
    const placa = (n * Rin * Rin * sin((2 * PI) / n)) / 2 - PI * BOCAL_R * BOCAL_R;
    const volume = n * face * d * (1 + fatorDentro) / 2 + placa * pt;
    const area = n * face * (1 + fatorDentro) + n * perim * d + (n * R * R * sin((2 * PI) / n)) / 2 + placa + n * w * d;
    const casca = min(volume, area * IMPRESSAO.casca);
    const gramas = (casca + (volume - casca) * IMPRESSAO.preenchimento) * IMPRESSAO.densidade;
    const horas = gramas / CUSTOS.gramasPorHora;
    const custo = gramas * CUSTOS.plaPorGrama + horas * CUSTOS.maquinaHora + CUSTOS.maoDeObraHoras * CUSTOS.maoDeObraHora + USOS[cfg.use].kit + CUSTOS.embalagem;
    const preco = round((round((custo / (1 - CUSTOS.margem) + ACABAMENTOS[cfg.texture].extra) / 10) * 10 - 0.1) * 100) / 100;
    const f = FORMATOS[cfg.shape];
    const codigo = `BRL-${f.code}${f.n ? "" : n}-${cfg.pattern.slice(0, 3).toUpperCase()}-${cfg.size.toUpperCase()}${cfg.scale[0].toUpperCase()}`;
    return { gramas, horas, preco, codigo, cobogos: n * lamp.rows * lamp.cols, volume };
  }

  // "Hexagonal · desenho próprio (a partir de: …) · M · 16 × 24 cm · escala média · …"
  function descrever(cfgEntrada, origem) {
    const c = normalizar(cfgEntrada), curto = (s) => s.split(" (")[0].toLowerCase();
    const desenho = c.pattern === "meu" ? `desenho próprio${origem ? ` (a partir de: ${origem})` : ""}` : `desenho ${DESENHOS[c.pattern].nome}`;
    return [
      FORMATOS[c.shape].nome, desenho, TAMANHOS[c.size].nome, `escala ${curto(ESCALAS[c.scale].nome)}`,
      `trama: ${TRAMAS[c.trama].nome.toLowerCase()}`, `parede ${curto(PAREDES[c.depth].nome)}`,
      c.material === "leitoso" ? "PLA branco leitoso" : "material opaco", USOS[c.use].nome.toLowerCase(),
      CORES[c.finish].nome, curto(ACABAMENTOS[c.texture].nome),
    ].join(" · ");
  }

  return {
    FORMATOS, TAMANHOS, ESCALAS, USOS, CORES, ACABAMENTOS, PAREDES, MATERIAIS, TRAMAS, DESENHOS, OPCOES, PADRAO,
    PLACA, BOCAL_R, CUSTOS, BICO, PONTE_MIN, PONTE_BOA, TETO_SEM_PONTE, TETO_MAX,
    normalizar, transmitancia, furosNaCasa, variantes, unidadesDa, checarImpressao, montar, descrever,
  };
})();

if (typeof module === "object" && module.exports) module.exports = Peca;

// ======================================================================
// malha.js
// ======================================================================

// malha.js — a malha da luminária, estanque, para a tela e para o STL
// (JavaScript puro, sem p5; usa o earcut, de Mapbox, para triangular polígonos com furos)
//
// Por que uma malha própria: a triangulação do p5 (beginContour) cobria cada face inteira de uma
// vez e deixava junções em "T" (um vértice no meio da aresta do triângulo vizinho). O STL abria,
// mas não era estanque. Aqui cada face é triangulada casa por casa: cada casa da trama é um
// retângulo com os seus vazados, e as faixas de cima e de baixo têm vértices exatamente nos cantos
// das casas. Assim, toda aresta é dividida igual dos dois lados, e a malha fecha.
//
// Sistema da cena: centímetros, y para baixo, luminária centrada em z = LAMP_Z.

const Malha = (() => {
  // O earcut é procurado na hora de usar: no editor do p5.js ele só chega depois, carregado pelo setup
  const triangular = (...args) => (typeof earcut !== "undefined" ? earcut : require("earcut"))(...args);
  const { PI, sin, cos, hypot } = Math;
  const LAMP_Z = -10;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cruz = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ponto = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

  // Junta um triângulo, virando a ordem dos vértices se preciso para que ele aponte para "fora"
  // (a direção de referência), e guarda a normal exata
  function triangulo(lista, A, B, C, fora) {
    const n = cruz(sub(B, A), sub(C, A)), L = hypot(n[0], n[1], n[2]);
    if (L < 1e-12) return; // degenerado
    if (ponto(n, fora) < 0) lista.push({ a: A, b: C, c: B, n: [-n[0] / L, -n[1] / L, -n[2] / L] });
    else lista.push({ a: A, b: B, c: C, n: [n[0] / L, n[1] / L, n[2] / L] });
  }
  // Triangula um polígono 2D (com furos) e leva cada vértice para 3D.
  // Quando dois vazados têm lados na mesma reta, o earcut gera triângulos de área zero ao longo
  // dela. Eles não podem ser descartados: são eles que costuram as arestas dos dois lados. Por
  // isso a orientação é decidida para o polígono inteiro (o earcut devolve todos no mesmo sentido),
  // e os triângulos de área zero entram com a normal da face.
  function poligono(lista, contorno, furos, para3d, fora) {
    const plano = [], indicesFuros = [];
    for (const p of contorno) plano.push(p[0], p[1]);
    for (const h of furos) { indicesFuros.push(plano.length / 2); for (const p of h) plano.push(p[0], p[1]); }
    const idx = triangular(plano, indicesFuros.length ? indicesFuros : null, 2);
    const v3 = [];
    for (let i = 0; i < plano.length; i += 2) v3.push(para3d(plano[i], plano[i + 1]));
    let soma = [0, 0, 0];
    for (let i = 0; i < idx.length; i += 3) {
      const A = v3[idx[i]], n = cruz(sub(v3[idx[i + 1]], A), sub(v3[idx[i + 2]], A));
      soma = [soma[0] + n[0], soma[1] + n[1], soma[2] + n[2]];
    }
    const virar = ponto(soma, fora) < 0;
    const Lf = hypot(fora[0], fora[1], fora[2]), nFora = [fora[0] / Lf, fora[1] / Lf, fora[2] / Lf];
    for (let i = 0; i < idx.length; i += 3) {
      const A = v3[idx[i]], B = v3[idx[virar ? i + 2 : i + 1]], C = v3[idx[virar ? i + 1 : i + 2]];
      const n = cruz(sub(B, A), sub(C, A)), L = hypot(n[0], n[1], n[2]);
      lista.push({ a: A, b: B, c: C, n: L > 1e-12 ? [n[0] / L, n[1] / L, n[2] / L] : nFora });
    }
  }
  // Faixa de cima ou de baixo de uma face: vértices nos cantos das casas do lado que encosta nelas
  function faixa(lista, xs, yBorda, yCasas, para3d, fora) {
    const contorno = [[xs[0], yBorda], [xs[xs.length - 1], yBorda], ...xs.slice().reverse().map((x) => [x, yCasas])];
    poligono(lista, contorno, [], para3d, fora);
  }

  // Vazados com lados na mesma reta (os quadradinhos de Olinda, as frestas da UFRN) fazem o earcut
  // gerar triângulos de área zero sobrepostos, que não fecham a malha. Um deslocamento mínimo e
  // determinístico de cada canto (0,1 micrômetro) desfaz esse alinhamento exato. O mesmo vazado
  // deslocado é usado na face e nas paredes do túnel, então os vértices continuam coincidindo.
  const desalinhar = (casas) => casas.map((casa) => ({
    ...casa,
    furos: casa.furos.map((h, k) => h.map(([x, y], i) => [x + 1e-5 * sin(i * 12.9898 + k * 78.233 + casa.r * 3.7), y + 1e-5 * cos(i * 4.1414 + k * 39.425 + casa.c * 5.3)])),
  }));

  function montarMalha(lamp) {
    const { n, a, w, H, R, Rin, d, pt, pendant, baseY, rows, cols, tw, th, bandB } = lamp;
    const casas = desalinhar(lamp.casas);
    const s = Rin / R;
    const tris = [];
    const xs = Array.from({ length: cols + 1 }, (_, c) => -w / 2 + c * tw);
    const yCasasBaixo = bandB, yCasasCima = bandB + rows * th;
    // A face de dentro vai do topo da base até a ponta aberta (ou da ponta aberta até o tampo)
    const yDentro0 = pendant ? 0 : pt, yDentro1 = pendant ? H - pt : H;

    for (let f = 0; f < n; f++) {
      const th0 = ((f + 0.5) * 2 * PI) / n;
      const ex = cos(th0), ez = -sin(th0), nx = sin(th0), nz = cos(th0);
      const fora3 = [nx, 0, nz], dentro3 = [-nx, 0, -nz];
      // Face de fora e face de dentro: os furos ficam na mesma altura, e a face de dentro é
      // mais estreita (escala s no sentido do lado). Cada vazado vira um túnel reto.
      const O = (x, y) => [a * nx + ex * x, -(baseY + y), LAMP_Z + a * nz + ez * x];
      const I = (x, y) => [(a - d) * nx + ex * x * s, -(baseY + y), LAMP_Z + (a - d) * nz + ez * x * s];

      for (const [para3d, refFora, y0, y1] of [[O, fora3, 0, H], [I, dentro3, yDentro0, yDentro1]]) {
        faixa(tris, xs, y0, yCasasBaixo, para3d, refFora);
        faixa(tris, xs, y1, yCasasCima, para3d, refFora);
        for (const casa of casas) {
          const ret = [[casa.x0, casa.y0], [casa.x1, casa.y0], [casa.x1, casa.y1], [casa.x0, casa.y1]];
          poligono(tris, ret, casa.furos, para3d, refFora);
        }
      }

      // Paredes de cada túnel: a normal aponta para dentro do vazado
      for (const casa of casas) for (const h of casa.furos) {
        let ar = 0;
        for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length]; ar += p[0] * q[1] - q[0] * p[1]; }
        for (let i = 0; i < h.length; i++) {
          const p = h[i], q = h[(i + 1) % h.length], tx = q[0] - p[0], ty = q[1] - p[1];
          const dx = ar > 0 ? -ty : ty, dy = ar > 0 ? tx : -tx;
          const ref = [ex * dx, -dy, ez * dx];
          triangulo(tris, O(...p), O(...q), I(...q), ref);
          triangulo(tris, O(...p), I(...q), I(...p), ref);
        }
      }
    }

    // Base (mesa) ou tampo (pendente): placa de fora e placa de dentro, com o furo do bocal
    const fora = [], dentro = [], anel = [];
    for (let i = 0; i < n; i++) { const phi = (i * 2 * PI) / n; fora.push([R * sin(phi), R * cos(phi)]); dentro.push([Rin * sin(phi), Rin * cos(phi)]); }
    for (let i = 0; i < 40; i++) { const t = (i / 40) * 2 * PI; anel.push([2.1 * sin(t), 2.1 * cos(t)]); }
    const yFora = pendant ? H : 0, yDentro = pendant ? H - pt : pt, yAberta = pendant ? 0 : H;
    const P = (y) => (x, z) => [x, -(baseY + y), LAMP_Z + z];
    // No sistema da cena, y cresce para baixo: "para baixo" é +y
    const paraBaixo = [0, 1, 0], paraCima = [0, -1, 0];
    poligono(tris, fora, [anel], P(yFora), pendant ? paraCima : paraBaixo);
    poligono(tris, dentro, [anel], P(yDentro), pendant ? paraBaixo : paraCima);
    for (let i = 0; i < anel.length; i++) { // parede do furo do bocal
      const p = anel[i], q = anel[(i + 1) % anel.length], ref = [-(p[0] + q[0]), 0, -(p[1] + q[1])];
      triangulo(tris, P(yFora)(...p), P(yFora)(...q), P(yDentro)(...q), ref);
      triangulo(tris, P(yFora)(...p), P(yDentro)(...q), P(yDentro)(...p), ref);
    }
    for (let i = 0; i < n; i++) { // borda da ponta aberta
      const o0 = fora[i], o1 = fora[(i + 1) % n], i0 = dentro[i], i1 = dentro[(i + 1) % n], Y = P(yAberta);
      const ref = pendant ? paraBaixo : paraCima;
      triangulo(tris, Y(...o0), Y(...o1), Y(...i1), ref);
      triangulo(tris, Y(...o0), Y(...i1), Y(...i0), ref);
    }
    return tris;
  }

  // Confere se a malha é estanque: cada aresta orientada A→B precisa de exatamente uma B→A
  function verificar(tris) {
    // Vértices iguais a menos de 0,0001 cm são o mesmo vértice. Math.round, e não toFixed:
    // toFixed escreve "-0.0000" para um zero negativo, e o mesmo canto viraria dois.
    const chave = (p) => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(p[2] * 1e4)}`;
    const arestas = new Map();
    for (const t of tris) {
      const v = [chave(t.a), chave(t.b), chave(t.c)];
      for (let i = 0; i < 3; i++) { const k = v[i] + "|" + v[(i + 1) % 3]; arestas.set(k, (arestas.get(k) || 0) + 1); }
    }
    let semPar = 0, repetidas = 0;
    for (const [k, qtd] of arestas) {
      const [x, y] = k.split("|");
      const volta = arestas.get(y + "|" + x) || 0;
      if (qtd > 1) repetidas++;
      if (volta !== qtd) semPar++;
    }
    return { triangulos: tris.length, arestas: arestas.size, semPar, repetidas, estanque: semPar === 0 && repetidas === 0 };
  }

  // STL binário em milímetros, com z para cima e a placa apoiada na mesa da impressora.
  // As trocas de eixo são rotações (não espelham a peça), então a ordem dos vértices continua valendo.
  function stl(tris, lamp, titulo = "Atelie de Cobogos") {
    const { pendant, baseY, H } = lamp;
    const pos = (v) => {
      let x = v[0], y = v[2] - LAMP_Z, z = -v[1] - baseY;
      if (pendant) { y = -y; z = H - z; } // pendente de cabeça para baixo: o tampo vai para a mesa
      return [x * 10, y * 10, z * 10];
    };
    const dir = (n) => (pendant ? [n[0], -n[2], n[1]] : [n[0], n[2], -n[1]]);
    const buf = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(buf);
    for (let i = 0; i < Math.min(80, titulo.length); i++) dv.setUint8(i, titulo.charCodeAt(i) & 0x7f);
    dv.setUint32(80, tris.length, true);
    let o = 84;
    for (const t of tris) {
      for (const f of [...dir(t.n), ...pos(t.a), ...pos(t.b), ...pos(t.c)]) { dv.setFloat32(o, f, true); o += 4; }
      dv.setUint16(o, 0, true); o += 2;
    }
    return buf;
  }

  // Uma placa plana de cobogós (a parede da casa, no cenário): "linhas × colunas" módulos de
  // "modulo" cm, com a mesma trama da luminária e vazados que atravessam a espessura "e".
  // Coordenadas locais: s ao longo da parede, h para cima, p = 0 na face de dentro e p = −e na
  // de fora. "eixos" leva cada eixo local para a cena ({ s, h, p } são vetores unitários) e
  // "origem" é o canto de baixo da face de dentro.
  // "casas" e "bordas" permitem montar só os módulos ou só as bordas (a parede do cenário copia
  // um bloco de 2 × 2 módulos, já que toda trama se repete a cada duas casas).
  function placaDeCobogo(unidades, trama, { linhas, colunas, modulo, e, origem, eixos, casas = true, bordas = true }) {
    const P = typeof Peca !== "undefined" ? Peca : require("./peca.js");
    const tris = [];
    const para3d = (s, h, p) => [0, 1, 2].map((k) => origem[k] + eixos.s[k] * s + eixos.h[k] * h + eixos.p[k] * p);
    const dentroP = eixos.p, foraP = eixos.p.map((v) => -v);
    for (let r = 0; r < linhas; r++) for (let c = 0; c < colunas; c++) {
      if (!casas) break;
      const s0 = c * modulo, h0 = r * modulo, s1 = s0 + modulo, h1 = h0 + modulo;
      const furos = P.furosNaCasa(unidades, r, c, trama).map((f) => f.map(([u, v]) => [s0 + u * modulo, h0 + v * modulo]));
      const ret = [[s0, h0], [s1, h0], [s1, h1], [s0, h1]];
      poligono(tris, ret, furos, (s, h) => para3d(s, h, 0), dentroP);
      poligono(tris, ret, furos, (s, h) => para3d(s, h, -e), foraP);
      for (const f of furos) { // túnel de cada vazado
        let ar = 0;
        for (let i = 0; i < f.length; i++) { const p = f[i], q = f[(i + 1) % f.length]; ar += p[0] * q[1] - q[0] * p[1]; }
        for (let i = 0; i < f.length; i++) {
          const p = f[i], q = f[(i + 1) % f.length], ts = q[0] - p[0], th = q[1] - p[1];
          const ds = ar > 0 ? -th : th, dh = ar > 0 ? ts : -ts;
          const ref = [0, 1, 2].map((k) => eixos.s[k] * ds + eixos.h[k] * dh);
          triangulo(tris, para3d(p[0], p[1], 0), para3d(q[0], q[1], 0), para3d(q[0], q[1], -e), ref);
          triangulo(tris, para3d(p[0], p[1], 0), para3d(q[0], q[1], -e), para3d(p[0], p[1], -e), ref);
        }
      }
    }
    // Bordas da placa (topo, base e as duas pontas), em segmentos que coincidem com as casas
    const S = colunas * modulo, Hh = linhas * modulo, borda = (s0, h0, s1, h1, ref) => {
      triangulo(tris, para3d(s0, h0, 0), para3d(s1, h1, 0), para3d(s1, h1, -e), ref);
      triangulo(tris, para3d(s0, h0, 0), para3d(s1, h1, -e), para3d(s0, h0, -e), ref);
    };
    const menos = (v) => v.map((x) => -x);
    if (!bordas) return tris;
    for (let c = 0; c < colunas; c++) { borda(c * modulo, 0, (c + 1) * modulo, 0, menos(eixos.h)); borda(c * modulo, Hh, (c + 1) * modulo, Hh, eixos.h); }
    for (let r = 0; r < linhas; r++) { borda(0, r * modulo, 0, (r + 1) * modulo, menos(eixos.s)); borda(S, r * modulo, S, (r + 1) * modulo, eixos.s); }
    return tris;
  }

  return { LAMP_Z, montarMalha, verificar, stl, placaDeCobogo };
})();

if (typeof module === "object" && module.exports) module.exports = Malha;

// ======================================================================
// link.js
// ======================================================================

// link.js — o desenho inteiro no endereço da página (JavaScript puro, sem p5)
//
// O estado (opções da peça e até quatro módulos desenhados, com curvas e simetria) vira um
// JSON compacto, com números arredondados, codificado em base64url no "#d=" do endereço.
// Quem abre o link vê a mesma luminária. Na volta, nada é aceito sem validação: chaves
// desconhecidas são ignoradas, números ficam entre limites, e as listas têm tamanho máximo.

const Link = (() => {
  const P = typeof Peca !== "undefined" ? Peca : require("./peca.js");
  const D = typeof Desenhos !== "undefined" ? Desenhos : require("./desenhos.js");
  const LIMITES = { modulos: 4, vazados: 24, cantos: 40 };
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const numero = (v, a, b) => (typeof v === "number" && isFinite(v) ? Math.min(b, Math.max(a, v)) : null);

  // ------------------------------------------------------------ texto ↔ base64url (UTF-8)

  function paraBase64url(texto) {
    const bytes = new TextEncoder().encode(texto);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deBase64url(s) {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }

  // ------------------------------------------------------------ estado ↔ JSON compacto

  // Vazado: [[u, v, a, b], ...]: canto (u, v) e a curva do lado que sai dele (a, b; 0, 0 = reto)
  function compactar(estado) {
    return {
      v: 1,
      c: Object.fromEntries(Object.keys(P.OPCOES).map((k) => [k, estado.cfg[k]])),
      m: estado.modulos.slice(0, LIMITES.modulos).map((mod) => ({
        s: mod.sim,
        p: mod.polys.map((v) => v.p.map((q, i) => { const cv = v.c[i] || [0, 0]; return [r3(q[0]), r3(q[1]), r3(cv[0]), r3(cv[1])]; })),
      })),
      o: estado.origem || undefined,
    };
  }
  function expandir(obj) {
    if (!obj || typeof obj !== "object" || obj.v !== 1) return null;
    const cfg = P.normalizar(obj.c || {});
    const modulos = (Array.isArray(obj.m) ? obj.m : []).slice(0, LIMITES.modulos).map((mod) => {
      const sim = mod && Object.prototype.hasOwnProperty.call(D.SIMETRIAS, mod.s) ? mod.s : "nenhuma";
      const polys = (Array.isArray(mod && mod.p) ? mod.p : []).slice(0, LIMITES.vazados).map((lista) => {
        const pts = (Array.isArray(lista) ? lista : []).slice(0, LIMITES.cantos)
          .map((q) => (Array.isArray(q) ? [numero(q[0], 0, 1), numero(q[1], 0, 1), numero(q[2], -2, 2) || 0, numero(q[3], -2, 2) || 0] : null))
          .filter((q) => q && q[0] !== null && q[1] !== null);
        return { p: pts.map((q) => [q[0], q[1]]), c: pts.map((q) => (q[2] || q[3] ? [q[2], q[3]] : null)) };
      }).filter((v) => v.p.length >= 3);
      return { polys, sim };
    });
    const origem = typeof obj.o === "string" && obj.o.length < 20 ? obj.o : null;
    return { cfg, modulos, origem };
  }

  function codificar(estado) { return paraBase64url(JSON.stringify(compactar(estado))); }
  function decodificar(texto) {
    try { return expandir(JSON.parse(deBase64url(texto))); } catch (_) { return null; }
  }
  // Lê o "#d=..." de um endereço (ou do endereço atual)
  function lerDoEndereco(hash) {
    const m = /(?:^#|&)d=([A-Za-z0-9_-]+)/.exec(hash || "");
    return m ? decodificar(m[1]) : null;
  }

  return { LIMITES, codificar, decodificar, lerDoEndereco, compactar, expandir };
})();

if (typeof module === "object" && module.exports) module.exports = Link;

// ======================================================================
// sala.js
// ======================================================================

// sala.js — a casa onde a luminária é vista, e o shader da luz (usa p5)
//
// Uma sala brutalista e modernista, com urban jungle: teto de concreto em grelha, parede de
// concreto com marcas de fôrma, piso de tábuas, aparador de madeira, sofá de veludo, plantas.
// A parede da esquerda é de cobogó, com o MESMO desenho e a mesma trama da luminária, em escala
// de arquitetura (módulos de 24 cm). Atrás dela, um jardim.
//
// O p5 não projeta sombras: a luz é calculada por um shader próprio, em cada ponto da sala.
//  - Luminária: o raio que vem da lâmpada é testado contra a máscara do desenho, nas faces de
//    fora e de dentro (o vazado é um túnel); com PLA translúcido, parte da luz atravessa a parede.
//  - Sol (de dia) e luar (à noite): o raio que vai do ponto até o sol cruza o plano da parede de
//    cobogó; uma máscara de 2 × 2 módulos diz se ali há furo, nas duas faces da parede.
// Assim o mesmo cobogó desenha a luz duas vezes: a da luminária à noite e a do sol de dia.

const LAMP_Z = Malha.LAMP_Z;
const PISO_Y = 75, TETO_Y = -170; // cm, y para baixo (o aparador tem 75 cm)
const FUNDO_Z = -45, FRENTE_Z = 260, DIREITA_X = 230;
const APARADOR_MIN = [-55, 0, -45], APARADOR_MAX = [55, 75, 11];
// Parede de cobogó: face de dentro em x = PAREDE_X, de PAREDE_Z0 até PAREDE_Z0 + colunas × módulo
const PAREDE = { x: -80, z0: FUNDO_Z, modulo: 24, e: 7, linhas: 10, colunas: 12 };
// Direção até o sol: quase de frente para a parede de cobogó (de fora para dentro), alto e um
// pouco de lado. Muito inclinado, o raio bate na parede do túnel e quase nada passa.
const SOL = (() => { const v = [-0.86, -0.42, 0.28], L = Math.hypot(...v); return v.map((x) => x / L); })();

// ------------------------------------------------------------ construtor de geometria

// Junta triângulos com cor e normal por vértice e entrega um p5.Geometry montado direto
// (buildGeometry é lento e estoura a pilha com muitos triângulos). A cor tem alfa: 1 para o
// interior e 0,5 para o jardim lá fora, que o shader trata como paisagem.
class Obra {
  constructor() { this.v = []; this.n = []; this.c = []; }
  tri(a, b, c, cor, n, alfa = 1) {
    const k = [cor[0] / 255, cor[1] / 255, cor[2] / 255, alfa];
    this.v.push(a, b, c);
    this.n.push(n, n, n);
    this.c.push(...k, ...k, ...k);
  }
  quad(a, b, c, d, cor, n, alfa = 1) { this.tri(a, b, c, cor, n, alfa); this.tri(a, c, d, cor, n, alfa); }
  // Caixa alinhada aos eixos (y para baixo: a face de cima tem normal −y)
  caixa(x0, y0, z0, x1, y1, z1, cor, alfa = 1) {
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cor, [0, -1, 0], alfa);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cor, [0, 1, 0], alfa);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cor, [0, 0, 1], alfa);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cor, [0, 0, -1], alfa);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cor, [-1, 0, 0], alfa);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cor, [1, 0, 0], alfa);
  }
  // Tronco de cone vertical (vaso), com tampo; raios diferentes em x e z para a mesa oval
  cilindro(cx, cz, yTopo, yBase, rTopo, rBase, seg, cor, elipse = 1, tampa = cor) {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * 2 * Math.PI, a1 = ((i + 1) / seg) * 2 * Math.PI, am = (a0 + a1) / 2;
      const p = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * elipse];
      this.quad(p(a0, rTopo, yTopo), p(a1, rTopo, yTopo), p(a1, rBase, yBase), p(a0, rBase, yBase), cor, [Math.cos(am), 0, Math.sin(am)]);
      this.tri([cx, yTopo, cz], p(a1, rTopo, yTopo), p(a0, rTopo, yTopo), tampa, [0, -1, 0]);
    }
  }
  // Folha: contorno 2D (comprimento ao longo de "eixo"), curvada para baixo, com as duas faces
  folha(base, eixo, largura, comprimento, cor, recortada, cai = 0.25, alfa = 1) {
    const L = Math.hypot(...eixo), D = eixo.map((x) => x / L);
    let W = [D[2], 0, -D[0]]; const lw = Math.hypot(...W) || 1; W = W.map((x) => x / lw);
    let N = [W[1] * D[2] - W[2] * D[1], W[2] * D[0] - W[0] * D[2], W[0] * D[1] - W[1] * D[0]];
    if (N[1] > 0) N = N.map((x) => -x); // a face de cima olha para cima (y negativo)
    const n = 14, lado = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.8) * (1 - 0.35 * t) * largura / 2;
      if (recortada && i > 1 && i < n - 1 && i % 2 === 0) w *= 0.45; // fendas da costela-de-adão
      lado.push([t, w]);
    }
    const contorno = [...lado.map(([t, w]) => [t, w]), ...lado.slice(1, -1).reverse().map(([t, w]) => [t, -w])];
    const para3d = ([t, w], desloc) => [0, 1, 2].map((k) => base[k] + D[k] * t * comprimento + W[k] * w + N[k] * (desloc - cai * comprimento * t * t));
    const idx = earcut(contorno.flat(), null, 2);
    const menos = N.map((x) => -x);
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [contorno[idx[i]], contorno[idx[i + 1]], contorno[idx[i + 2]]];
      this.tri(para3d(a, 0.05), para3d(b, 0.05), para3d(c, 0.05), cor, N, alfa);
      this.tri(para3d(a, -0.05), para3d(c, -0.05), para3d(b, -0.05), cor, menos, alfa);
    }
  }
  // Haste fina entre dois pontos (duas faces)
  haste(a, b, cor, larg = 0.8) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1;
    let w = [d[2], 0, -d[0]]; const lw = Math.hypot(...w) || 1; w = w.map((x) => (x / lw) * larg);
    const n = [0, -1, 0];
    this.quad([a[0] - w[0], a[1], a[2] - w[2]], [a[0] + w[0], a[1], a[2] + w[2]], [b[0] + w[0], b[1], b[2] + w[2]], [b[0] - w[0], b[1], b[2] - w[2]], cor, n);
  }
  // Os triângulos de uma malha pronta ({ a, b, c, n }), com uma cor só
  malha(tris, cor) { for (const t of tris) this.tri(t.a, t.b, t.c, cor, t.n); }
  geometria(nome) {
    const g = new p5.Geometry(1, 1);
    g.gid = `${nome}-${++Obra.contador}`;
    for (let i = 0; i < this.v.length; i++) {
      const p = this.v[i], n = this.n[i];
      g.vertices.push(new p5.Vector(p[0], p[1], p[2]));
      g.vertexNormals.push(new p5.Vector(n[0], n[1], n[2]));
    }
    for (let i = 0; i < this.v.length; i += 3) g.faces.push([i, i + 1, i + 2]);
    g.vertexColors = this.c;
    return g;
  }
}
Obra.contador = 0;

// Sorteio com semente: a casa sai sempre igual
function sorteador(semente) {
  let s = semente >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const variar = (cor, R, q) => cor.map((x) => Math.max(0, Math.min(255, x + (R() - 0.5) * q)));

// ------------------------------------------------------------ plantas

const VERDES = [[52, 92, 48], [64, 108, 56], [43, 78, 42], [74, 118, 60], [38, 70, 40]];

function vaso(o, x, z, r, h, cor) {
  o.cilindro(x, z, PISO_Y - h, PISO_Y, r, r * 0.78, 20, cor, 1, [58, 44, 32]);
  return PISO_Y - h + 2; // altura da terra
}
function costelaDeAdao(o, x, z, R, escala = 1) {
  const terra = vaso(o, x, z, 12, 30, [178, 172, 162]);
  for (let i = 0; i < 11; i++) {
    const az = R() * 2 * Math.PI, alt = (40 + R() * 70) * escala, longe = (14 + R() * 26) * escala;
    const ponta = [x + Math.cos(az) * longe, terra - alt, z + Math.sin(az) * longe];
    o.haste([x, terra, z], ponta, [70, 96, 52]);
    const dir = [Math.cos(az) * 0.9, -0.15 + R() * 0.3, Math.sin(az) * 0.9];
    o.folha(ponta, dir, (20 + R() * 10) * escala, (26 + R() * 12) * escala, variar(VERDES[i % VERDES.length], R, 18), true, 0.3);
  }
}
function aveDoParaiso(o, x, z, R) {
  const terra = vaso(o, x, z, 13, 34, [96, 92, 88]);
  for (let i = 0; i < 9; i++) {
    const az = R() * 2 * Math.PI, alt = 70 + R() * 70, longe = 4 + R() * 16;
    const ponta = [x + Math.cos(az) * longe, terra - alt, z + Math.sin(az) * longe];
    o.haste([x, terra, z], ponta, [80, 104, 60], 0.6);
    o.folha(ponta, [Math.cos(az) * 0.35, -1, Math.sin(az) * 0.35], 13 + R() * 5, 42 + R() * 14, variar(VERDES[(i + 2) % VERDES.length], R, 16), false, 0.12);
  }
}
// Jiboia pendente: ramos que caem de um vaso suspenso
function jiboia(o, x, y, z, R, ramos = 5, comprimento = 90) {
  o.cilindro(x, z, y - 12, y, 9, 7, 16, [196, 186, 170], 1, [58, 44, 32]);
  for (let k = 0; k < ramos; k++) {
    const az = (k / ramos) * 2 * Math.PI + R();
    let p = [x + Math.cos(az) * 7, y - 10, z + Math.sin(az) * 7];
    const passos = Math.floor((comprimento * (0.6 + R() * 0.5)) / 7);
    for (let i = 0; i < passos; i++) {
      const q = [p[0] + Math.cos(az) * (i < 3 ? 2.5 : 0.4) + (R() - 0.5) * 1.5, p[1] + 7, p[2] + Math.sin(az) * (i < 3 ? 2.5 : 0.4) + (R() - 0.5) * 1.5];
      o.haste(p, q, [76, 104, 54], 0.35);
      const lado = i % 2 ? 1 : -1;
      o.folha(q, [Math.cos(az + lado * 1.2), -0.2, Math.sin(az + lado * 1.2)], 5.5, 7, variar([70, 120, 58], R, 30), false, 0.15);
      p = q;
    }
  }
}
function plantinha(o, x, y, z, R) {
  o.cilindro(x, z, y - 9, y, 5, 4, 14, [186, 92, 64], 1, [58, 44, 32]);
  for (let i = 0; i < 7; i++) {
    const az = R() * 2 * Math.PI;
    o.folha([x, y - 8, z], [Math.cos(az), -0.6 - R() * 0.6, Math.sin(az)], 4 + R() * 2, 8 + R() * 4, variar(VERDES[i % VERDES.length], R, 20), false, 0.2);
  }
}

// ------------------------------------------------------------ a casa

function construirCenario() {
  const o = new Obra(), R = sorteador(1929);

  // Piso de tábuas (ao longo de x), cada fiada com emendas desencontradas
  for (let z = FUNDO_Z, f = 0; z < FRENTE_Z; z += 14, f++) {
    let x = PAREDE.x - 1 - R() * 60;
    while (x < DIREITA_X) {
      const x1 = Math.min(DIREITA_X, x + 70 + R() * 90), z1 = Math.min(FRENTE_Z, z + 13.7);
      o.quad([Math.max(x, PAREDE.x), PISO_Y, z], [x1, PISO_Y, z], [x1, PISO_Y, z1], [Math.max(x, PAREDE.x), PISO_Y, z1], variar([146, 96, 58], R, 34), [0, -1, 0]);
      x = x1;
    }
  }
  // Teto de concreto em grelha (caixotões), com vigas de 14 cm
  o.quad([PAREDE.x, TETO_Y, FRENTE_Z], [DIREITA_X, TETO_Y, FRENTE_Z], [DIREITA_X, TETO_Y, FUNDO_Z], [PAREDE.x, TETO_Y, FUNDO_Z], [168, 164, 156], [0, 1, 0]);
  for (let x = PAREDE.x + 30; x < DIREITA_X; x += 61) o.caixa(x - 4, TETO_Y, FUNDO_Z, x + 4, TETO_Y + 14, FRENTE_Z, variar([176, 172, 164], R, 10));
  for (let z = FUNDO_Z + 30; z < FRENTE_Z; z += 61) o.caixa(PAREDE.x, TETO_Y, z - 4, DIREITA_X, TETO_Y + 14, z + 4, variar([176, 172, 164], R, 10));
  // Viga sobre a parede de cobogó e pilar na ponta dela
  const topoCobogo = PISO_Y - PAREDE.linhas * PAREDE.modulo, fimCobogo = PAREDE.z0 + PAREDE.colunas * PAREDE.modulo;
  o.caixa(PAREDE.x - PAREDE.e, TETO_Y, FUNDO_Z, PAREDE.x + 2, topoCobogo, FRENTE_Z, [182, 177, 168]);
  o.caixa(PAREDE.x - PAREDE.e, topoCobogo, fimCobogo, PAREDE.x + 2, PISO_Y, FRENTE_Z, [176, 171, 162]);
  // Paredes de concreto com marcas de fôrma (tábuas horizontais de 15 cm)
  for (let y = PISO_Y; y > TETO_Y; y -= 15) {
    const y1 = Math.max(TETO_Y, y - 15);
    o.quad([PAREDE.x, y, FUNDO_Z], [DIREITA_X, y, FUNDO_Z], [DIREITA_X, y1, FUNDO_Z], [PAREDE.x, y1, FUNDO_Z], variar([170, 166, 158], R, 14), [0, 0, 1]);
    o.quad([DIREITA_X, y, FUNDO_Z], [DIREITA_X, y, FRENTE_Z], [DIREITA_X, y1, FRENTE_Z], [DIREITA_X, y1, FUNDO_Z], variar([166, 162, 154], R, 14), [-1, 0, 0]);
    o.quad([DIREITA_X, y, FRENTE_Z], [PAREDE.x, y, FRENTE_Z], [PAREDE.x, y1, FRENTE_Z], [DIREITA_X, y1, FRENTE_Z], variar([166, 162, 154], R, 14), [0, 0, -1]);
  }

  // Aparador de madeira (meados do século): corpo, gavetas e pés
  const teca = [138, 84, 46];
  o.caixa(-55, 0, -44, 55, 54, 10, teca);
  for (const xg of [-18.5, 18.5]) o.quad([xg - 0.4, 3, 10.05], [xg + 0.4, 3, 10.05], [xg + 0.4, 51, 10.05], [xg - 0.4, 51, 10.05], [70, 40, 22], [0, 0, 1]);
  for (const [xp, zp] of [[-50, -39], [50, -39], [-50, 5], [50, 5]]) o.caixa(xp - 1.6, 54, zp - 1.6, xp + 1.6, PISO_Y, zp + 1.6, [96, 58, 32]);
  // Livros e uma plantinha sobre o aparador (longe da luminária)
  let xl = 30;
  while (xl < 52) { const w = 1.8 + R() * 2.2, h = 17 + R() * 9; o.caixa(xl, -h, -30, xl + w, 0, -12, variar([[150, 60, 46], [40, 70, 110], [200, 180, 140], [60, 90, 70]][Math.floor(R() * 4)], R, 30)); xl += w + 0.2; }
  plantinha(o, -42, 0, -26, R);

  // Prateleira na parede do fundo, com livros e uma jiboia caindo
  o.caixa(-74, -80, -44, -14, -77, -24, teca);
  let xp = -72;
  while (xp < -36) { const w = 1.6 + R() * 2.4, h = 16 + R() * 8; o.caixa(xp, -80 - h, -40, xp + w, -80, -26, variar([[180, 70, 50], [50, 80, 120], [210, 190, 150], [80, 110, 80], [30, 30, 34]][Math.floor(R() * 5)], R, 30)); xp += w + 0.25; }
  jiboia(o, -25, -80, -34, R, 4, 60);

  // Sofá de veludo verde encostado na parede de cobogó, com manta xadrez e almofadas
  const veludo = [74, 104, 78];
  o.caixa(-79, 50, 45, -21, 73, 172, [58, 84, 62]);
  o.caixa(-66, 33, 47, -22, 50, 108, veludo);
  o.caixa(-66, 33, 110, -22, 50, 170, variar(veludo, R, 8));
  o.caixa(-79, -6, 45, -64, 40, 172, [68, 96, 72]);
  o.caixa(-79, 18, 45, -21, 50, 57, [66, 94, 70]);
  o.caixa(-79, 18, 160, -21, 50, 172, [66, 94, 70]);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { // manta xadrez sobre o assento
    const z0 = 118 + i * 5, x0 = -60 + j * 6, cor = (i + j) % 2 ? [236, 226, 206] : [184, 78, 56];
    o.quad([x0, 32.8, z0], [x0 + 6, 32.8, z0], [x0 + 6, 32.8, z0 + 5], [x0, 32.8, z0 + 5], cor, [0, -1, 0]);
  }
  for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { // e caindo na frente
    const z0 = 118 + i * 5, y0 = 32.8 + k * 6, cor = (i + k) % 2 ? [236, 226, 206] : [184, 78, 56];
    o.quad([-21.8, y0, z0], [-21.8, y0, z0 + 5], [-21.8, y0 + 6, z0 + 5], [-21.8, y0 + 6, z0], cor, [1, 0, 0]);
  }
  o.caixa(-63, 8, 60, -50, 33, 84, [204, 160, 70]); // almofada mostarda
  o.caixa(-63, 10, 140, -51, 33, 160, [190, 96, 70]); // almofada terracota

  // Tapete de juta e mesa de centro oval
  o.quad([-18, PISO_Y - 0.4, 22], [150, PISO_Y - 0.4, 22], [150, PISO_Y - 0.4, 175], [-18, PISO_Y - 0.4, 175], [176, 150, 108], [0, -1, 0]);
  o.quad([-12, PISO_Y - 0.5, 28], [144, PISO_Y - 0.5, 28], [144, PISO_Y - 0.5, 169], [-12, PISO_Y - 0.5, 169], [190, 166, 124], [0, -1, 0]);
  o.cilindro(50, 105, 37, 40, 34, 34, 36, [120, 74, 40], 0.62, [150, 98, 58]);
  o.caixa(26, 40, 103, 74, PISO_Y, 107, [104, 62, 34]);
  o.caixa(48, 40, 88, 52, PISO_Y, 122, [104, 62, 34]);
  plantinha(o, 40, 37, 100, R);

  // Plantas: costela-de-adão entre o aparador e o sofá, ave-do-paraíso à direita, jiboias do teto
  costelaDeAdao(o, -64, 24, R, 1);
  aveDoParaiso(o, 80, -24, R);
  costelaDeAdao(o, 170, 30, R, 1.1);
  jiboia(o, -60, TETO_Y + 14, -26, R, 6, 95);
  jiboia(o, 120, TETO_Y + 14, -20, R, 5, 80);

  // Jardim lá fora (alfa 0,5: o shader trata como paisagem, sem a luz da luminária)
  const X = PAREDE.x - PAREDE.e - 160;
  for (let y = PISO_Y; y > TETO_Y - 120; y -= 20) { // fundo verde, mais claro em cima
    const t = (PISO_Y - y) / (PISO_Y - TETO_Y + 120), cor = [60 + t * 120, 96 + t * 110, 54 + t * 130];
    o.quad([X, y, -260], [X, y, 520], [X, y - 20, 520], [X, y - 20, -260], cor, [1, 0, 0], 0.5);
  }
  o.quad([X, PISO_Y + 1, -260], [PAREDE.x - PAREDE.e, PISO_Y + 1, -260], [PAREDE.x - PAREDE.e, PISO_Y + 1, 520], [X, PISO_Y + 1, 520], [70, 96, 50], [0, -1, 0], 0.5);
  for (let i = 0; i < 26; i++) { // folhas de bananeira e palmeira contra a luz
    const z = -200 + R() * 680, xb = X + 20 + R() * 110, y = PISO_Y - 20 - R() * 160;
    o.folha([xb, y, z], [0.2, -0.3 + R() * 0.6, R() - 0.5], 30 + R() * 30, 70 + R() * 60, variar([38, 74, 40], R, 24), R() < 0.4, 0.2, 0.5);
  }
  return o.geometria("casa");
}

// A parede de cobogó com o desenho e a trama da luminária
// Toda trama se repete a cada 2 × 2 casas: um bloco de 2 × 2 módulos é triangulado uma vez e
// copiado pela parede (triangular as 120 casas uma a uma levava mais de um segundo)
function construirParede(unidades, trama) {
  const o = new Obra(), cor = [214, 208, 196], m = PAREDE.modulo;
  const eixos = { s: [0, 0, 1], h: [0, -1, 0], p: [1, 0, 0] };
  const bloco = Malha.placaDeCobogo(unidades, trama, { linhas: 2, colunas: 2, modulo: m, e: PAREDE.e, origem: [0, 0, 0], eixos, bordas: false });
  for (let br = 0; br < PAREDE.linhas / 2; br++) for (let bc = 0; bc < PAREDE.colunas / 2; bc++) {
    const d = [PAREDE.x, PISO_Y - br * 2 * m, PAREDE.z0 + bc * 2 * m];
    const mover = (p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
    for (const t of bloco) o.tri(mover(t.a), mover(t.b), mover(t.c), cor, t.n);
  }
  o.malha(Malha.placaDeCobogo(unidades, trama, {
    linhas: PAREDE.linhas, colunas: PAREDE.colunas, modulo: m, e: PAREDE.e,
    origem: [PAREDE.x, PISO_Y, PAREDE.z0], eixos, casas: false,
  }), cor);
  return o.geometria("parede");
}

// Máscara de 2 × 2 módulos da parede (branco onde há furo), para o sol no shader.
// Com 2 × 2 casas, ela cobre todas as tramas (todas se repetem a cada duas casas).
function desenharMascaraParede(g, unidades, trama) {
  const N = g.width / 2;
  g.background(0);
  g.noStroke();
  g.fill(255);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    for (const h of Peca.furosNaCasa(unidades, r, c, trama)) {
      g.beginShape();
      for (const [u, v] of h) g.vertex((c + u) * N, g.height - (r + v) * N);
      g.endShape(CLOSE);
    }
  }
}

// ------------------------------------------------------------ shader

function aplicarSala(sh, lamp, mascara, mascaraParede, noite) {
  sh.setUniform("uMask", mascara);
  sh.setUniform("uModulo", mascaraParede);
  sh.setUniform("uBulb", [0, lamp.bulbY, LAMP_Z]);
  sh.setUniform("uBulbH", lamp.bulbH);
  sh.setUniform("uN", lamp.n);
  sh.setUniform("uA", lamp.a);
  sh.setUniform("uW", lamp.w);
  sh.setUniform("uH", lamp.H);
  sh.setUniform("uAin", lamp.a - lamp.d);
  sh.setUniform("uSc", lamp.Rin / lamp.R);
  sh.setUniform("uPendant", lamp.pendant ? 1 : 0);
  sh.setUniform("uTrans", lamp.transmitancia);
  sh.setUniform("uBoxMin", APARADOR_MIN);
  sh.setUniform("uBoxMax", APARADOR_MAX);
  sh.setUniform("uSol", SOL);
  sh.setUniform("uParede", [PAREDE.x, PAREDE.e, PAREDE.z0, PAREDE.z0 + PAREDE.colunas * PAREDE.modulo]);
  sh.setUniform("uParedeAltura", PAREDE.linhas * PAREDE.modulo);
  sh.setUniform("uModTam", PAREDE.modulo);
  sh.setUniform("uPiso", PISO_Y);
  sh.setUniform("uNoite", noite ? 1 : 0);
}

const SALA_VERT = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
void main() {
  vPos = aPosition;      // a casa é desenhada sem transformações: posição = mundo
  vNormal = aNormal;
  vColor = aVertexColor;
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}`;

const SALA_FRAG = `
precision highp float;
varying vec3 vPos;
varying vec3 vNormal;
varying vec4 vColor;
uniform sampler2D uMask;     // uma face da luminária: branco onde há furo
uniform sampler2D uModulo;   // 2 × 2 módulos da parede de cobogó
uniform vec3 uBulb;
uniform float uBulbH, uN, uA, uW, uH, uPendant;
uniform float uAin, uSc;     // face interna: distância ao eixo e escala no sentido do lado
uniform float uTrans;        // fração da luz que atravessa a parede da luminária (PLA translúcido)
uniform vec3 uBoxMin, uBoxMax;
uniform vec3 uSol;           // direção até o sol (y para baixo)
uniform vec4 uParede;        // x da face de dentro, espessura, z inicial, z final
uniform float uParedeAltura, uModTam, uPiso, uNoite;
const float TAU = 6.28318530718;

// Luz da luminária neste ponto (0 a 1), com a sombra do aparador
float luzDaLuminaria(vec3 d) {
  float phi = atan(d.x, d.z);
  if (phi < 0.0) phi += TAU;
  float seg = TAU / uN;
  float th = (floor(phi / seg) + 0.5) * seg;
  float s = dot(d.xz, vec2(sin(th), cos(th)));
  float lit = 0.0;
  if (s > 1e-4) {
    vec2 lado = vec2(cos(th), -sin(th));
    vec3 hit = d * (uA / s);
    float h = uBulbH - hit.y;
    float fora = (h >= 0.0 && h <= uH)
      ? texture2D(uMask, vec2(0.5 + dot(hit.xz, lado) / uW, 1.0 - h / uH)).r
      : (h > uH ? 1.0 - uPendant : uPendant);
    vec3 hit2 = d * (uAin / s);
    float h2 = uBulbH - hit2.y;
    float dentro = (h2 >= 0.0 && h2 <= uH)
      ? texture2D(uMask, vec2(0.5 + dot(hit2.xz, lado) / (uW * uSc), 1.0 - h2 / uH)).r
      : (h2 > uH ? 1.0 - uPendant : uPendant);
    lit = fora * dentro;
    lit += (1.0 - lit) * uTrans * 0.75; // PLA translúcido: luz difusa atravessando a parede
  }
  vec3 inv = 1.0 / (d + vec3(1e-5));
  vec3 t0 = (uBoxMin - uBulb) * inv, t1 = (uBoxMax - uBulb) * inv;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  float tn = max(max(tmin.x, tmin.y), tmin.z), tf = min(min(tmax.x, tmax.y), tmax.z);
  if (tn < tf && tn > 0.0 && tn < 0.995) lit = 0.0;
  return lit;
}

// Sol (ou luar) atravessando a parede de cobogó: o raio do ponto até o sol cruza as duas
// faces da parede; só passa se as duas estiverem num furo
float luzPelaParede() {
  if (uSol.x >= 0.0 || vPos.x <= uParede.x + 0.5) return 0.0;
  float t1 = (uParede.x - vPos.x) / uSol.x, t2 = (uParede.x - uParede.y - vPos.x) / uSol.x;
  vec3 a = vPos + uSol * t1, b = vPos + uSol * t2;
  float alt = uPiso - a.y;
  if (a.z < uParede.z || a.z > uParede.w || alt < 0.0 || alt > uParedeAltura) return 0.0;
  vec2 ma = vec2(a.z - uParede.z, alt) / (2.0 * uModTam);
  vec2 mb = vec2(b.z - uParede.z, uPiso - b.y) / (2.0 * uModTam);
  return texture2D(uModulo, vec2(fract(ma.x), 1.0 - fract(ma.y))).r * texture2D(uModulo, vec2(fract(mb.x), 1.0 - fract(mb.y))).r;
}

void main() {
  vec3 base = vColor.rgb;
  // O jardim lá fora: paisagem, sem a luz da luminária
  if (vColor.a < 0.75) {
    vec3 c = uNoite > 0.5 ? base * vec3(0.08, 0.1, 0.16) : base * 1.05;
    gl_FragColor = vec4(c, 1.0);
    return;
  }
  vec3 N = normalize(vNormal);
  vec3 d = vPos - uBulb;
  float dist = length(d);
  float lambert = max(dot(N, -d / dist), 0.0);
  float fall = 1.0 / (1.0 + pow(dist / 85.0, 2.0));
  float lampada = luzDaLuminaria(d) * lambert * fall;
  float sol = luzPelaParede() * max(dot(N, uSol), 0.0);

  vec3 quente = vec3(1.0, 0.76, 0.48);
  vec3 c;
  if (uNoite > 0.5) {
    // Noite: quase escuro, a luminária desenha a sala e um luar fraco entra pela parede
    c = base * (0.065 + 2.4 * lampada * quente + 0.3 * sol * vec3(0.55, 0.65, 1.0));
  } else {
    // Dia: luz do céu (ambiente) e o sol desenhando o cobogó no piso, no sofá e nas plantas
    c = base * (vec3(0.6, 0.62, 0.64) + 1.5 * sol * vec3(1.0, 0.93, 0.8) + 0.5 * lampada * quente);
  }
  c = c / (1.0 + c * 0.35); // compressão suave dos claros
  gl_FragColor = vec4(pow(c, vec3(0.9)), 1.0);
}`;

// ======================================================================
// editor.js
// ======================================================================

// editor.js — o editor de cobogó (usa p5 para criar os elementos do painel; desenha num canvas 2D)
//
// Clicar fora dos vazados começa um vazado novo; clicar num vazado o seleciona. No vazado
// selecionado, os pontos brancos são os cantos (arrastar move; dois cliques apagam) e os pontos
// azuis ficam no meio de cada lado (arrastar curva; dois cliques endireitam). Na trama de quatro
// módulos, as abas A, B, C e D escolhem qual módulo está sendo desenhado.

const RAIO_ALVO = 9; // px: distância para pegar um ponto com o mouse ou o dedo
const NOMES_MODULOS = ["A", "B", "C", "D"];

// Exemplo inicial: uma pétala de lados curvos e uma estrela de lados côncavos no centro;
// a simetria de 90° transforma a pétala numa flor
const EXEMPLO = {
  polys: [
    { p: [[0.5, 0.61], [0.58, 0.75], [0.5, 0.89], [0.42, 0.75]], c: [[0, 0.14], [0, 0.14], [0, 0.14], [0, 0.14]] },
    { p: [[0.5, 0.43], [0.57, 0.5], [0.5, 0.57], [0.43, 0.5]], c: [[0, -0.2], [0, -0.2], [0, -0.2], [0, -0.2]] },
  ],
  sim: "rot4",
};
const copia = (x) => JSON.parse(JSON.stringify(x));

const editor = {
  modulos: [0, 1, 2, 3].map(() => copia(EXEMPLO)),
  m: 0, // módulo em edição
  atual: [], // cantos do vazado em construção
  encaixe: true,
  sel: -1, // vazado selecionado
  origem: null, // cobogó do acervo de onde o desenho partiu
  arraste: null,
  // O resto do editor fala de "os vazados" e "a simetria" do módulo em edição
  get polys() { return this.modulos[this.m].polys; },
  set polys(v) { this.modulos[this.m].polys = v; },
  get sim() { return this.modulos[this.m].sim; },
  set sim(v) { this.modulos[this.m].sim = v; },
};
const historico = []; // cópias do desenho para o Desfazer

// ------------------------------------------------------------ elementos

function criarEditor(painel) {
  const caixa = createDiv().addClass("editor").parent(painel);
  ui.editor = caixa;
  ui.abas = createDiv().addClass("abas").parent(caixa);
  createSpan("Módulo").parent(ui.abas);
  ui.botoesAba = NOMES_MODULOS.map((nome, i) => {
    const b = createButton(nome).parent(ui.abas);
    b.attribute("aria-label", `Desenhar o módulo ${nome}`);
    b.mousePressed(() => trocarModulo(i));
    return b;
  });
  const tela = createElement("canvas").parent(caixa);
  ui.tela = tela.elt;
  ui.tela.setAttribute("aria-label", "Editor do módulo do cobogó");
  ui.ficha = createDiv("").addClass("ficha").parent(caixa);

  createElement("label", "Simetria").parent(caixa);
  const linha = createDiv().addClass("linha").parent(caixa);
  const sim = createSelect().parent(linha);
  sim.attribute("aria-label", "Simetria");
  for (const [k, v] of Object.entries(Desenhos.SIMETRIAS)) sim.option(v.nome, k);
  sim.selected(editor.sim);
  sim.changed(() => { guardar(); editor.sim = sim.value(); desenhoMudou(); });
  ui.simetria = sim;

  const marcar = createElement("label").addClass("marcar").parent(linha);
  const enc = createElement("input").attribute("type", "checkbox").parent(marcar);
  enc.elt.checked = editor.encaixe;
  marcar.child(createSpan("Grade"));
  enc.elt.addEventListener("change", () => { editor.encaixe = enc.elt.checked; desenharEditor(); });

  const b = createDiv().addClass("botoes").parent(caixa);
  ui.btFechar = createButton("Fechar vazado").parent(b).mousePressed(fecharVazado);
  ui.btApagar = createButton("Apagar vazado").parent(b).mousePressed(apagarVazado);
  ui.btDesfazer = createButton("Desfazer").parent(b).mousePressed(desfazer);
  createButton("Limpar").parent(b).mousePressed(() => {
    if (!editor.polys.length && !editor.atual.length) return;
    guardar(); editor.polys = []; editor.atual = []; editor.sel = -1; editor.origem = null; desenhoMudou();
  });
  ui.btCopiarModulo = createButton("Copiar este módulo para B, C e D").parent(b).addClass("largo").mousePressed(copiarModuloParaOsOutros);
  ui.aviso = createDiv("").addClass("nota aviso").parent(caixa);
  ui.ajuda = createDiv("").addClass("nota").parent(caixa);

  ui.tela.addEventListener("pointerdown", aoApertar);
  ui.tela.addEventListener("pointermove", aoMover);
  ui.tela.addEventListener("pointerup", aoSoltar);
  ui.tela.addEventListener("pointercancel", aoSoltar);
  ui.tela.addEventListener("pointerleave", () => { if (!editor.arraste) { ui.mouseEditor = null; ui.alvo = null; desenharEditor(); } });
  ui.tela.addEventListener("dblclick", aoDuploClique);
  ui.tela.addEventListener("contextmenu", (ev) => ev.preventDefault());
  new ResizeObserver(() => desenharEditor()).observe(ui.tela);
}

// ------------------------------------------------------------ coordenadas e alvos

function coordenadas(ev) {
  const r = ui.tela.getBoundingClientRect();
  if (!r.width || !r.height) return null; // editor escondido
  return [(ev.clientX - r.left) / r.width, 1 - (ev.clientY - r.top) / r.height];
}
const encaixar = ([u, v]) => (editor.encaixe ? [Math.round(u * Desenhos.GRADE) / Desenhos.GRADE, Math.round(v * Desenhos.GRADE) / Desenhos.GRADE] : [u, v]);
const limitar01 = ([u, v]) => [Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))];
const sentido = (v) => Math.sign(Desenhos.areaPoly(v.p)) || 1;

// O que está sob o mouse: um canto, o ponto de curva de um lado, ou o interior de um vazado
function alvoEm(pt) {
  if (editor.sel >= editor.polys.length) editor.sel = -1; // seleção de um vazado que já não existe
  const tol = RAIO_ALVO / (ui.tela.clientWidth || 200);
  const perto = (q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < tol;
  const ordem = editor.sel >= 0 ? [editor.sel, ...editor.polys.keys()].filter((i, k, a) => a.indexOf(i) === k) : [...editor.polys.keys()];
  if (editor.sel >= 0) { // os pontos de curva só aparecem (e só se pegam) no vazado selecionado
    const v = editor.polys[editor.sel];
    for (let k = 0; k < v.p.length; k++)
      if (perto(Desenhos.pontoDaCurva(v.p[k], v.p[(k + 1) % v.p.length], v.c[k], sentido(v)))) return { tipo: "curva", i: editor.sel, k };
  }
  for (const i of ordem) {
    const v = editor.polys[i];
    for (let k = 0; k < v.p.length; k++) if (perto(v.p[k])) return { tipo: "canto", i, k };
  }
  for (const i of ordem) if (Desenhos.dentro(pt, Desenhos.contornoDoVazado(editor.polys[i]))) return { tipo: "vazado", i };
  return null;
}

// ------------------------------------------------------------ mouse e toque

function aoApertar(ev) {
  ev.preventDefault();
  const c = coordenadas(ev);
  if (ev.button === 2 || !c) return; // botão direito: nada
  const pt = limitar01(c);
  const a = editor.atual;
  if (a.length) { // desenhando: cada clique é um canto; clicar no primeiro fecha
    const q = encaixar(pt), tol = RAIO_ALVO / ui.tela.clientWidth;
    if (a.length >= 3 && Math.hypot(pt[0] - a[0][0], pt[1] - a[0][1]) < tol * 1.4) return fecharVazado();
    const u = a[a.length - 1];
    if (Math.hypot(q[0] - u[0], q[1] - u[1]) > 1e-3) a.push(q);
    return desenharEditor();
  }
  const alvo = alvoEm(pt);
  if (alvo && (alvo.tipo === "canto" || alvo.tipo === "curva")) {
    editor.sel = alvo.i;
    editor.arraste = { ...alvo, inicio: pt, moveu: false };
    ui.tela.setPointerCapture(ev.pointerId);
  } else if (alvo) {
    editor.sel = alvo.i; // só seleciona
  } else {
    editor.sel = -1; // fora de tudo: começa um vazado novo
    a.push(encaixar(pt));
  }
  desenharEditor();
}

function aoMover(ev) {
  const c = coordenadas(ev);
  if (!c) return;
  const pt = limitar01(c);
  ui.mouseEditor = encaixar(pt);
  const d = editor.arraste;
  if (d) {
    if (!d.moveu) {
      if (Math.hypot(pt[0] - d.inicio[0], pt[1] - d.inicio[1]) < 0.01) return;
      guardar(); // só entra no histórico se o ponto de fato saiu do lugar
      d.moveu = true;
    }
    const v = editor.polys[d.i];
    if (!v) { editor.arraste = null; return; }
    if (d.tipo === "canto") v.p[d.k] = encaixar(pt); // a curva dos lados vizinhos acompanha o lado
    else v.c[d.k] = Desenhos.lado(Desenhos.curvaDoPonto(v.p[d.k], v.p[(d.k + 1) % v.p.length], pt, sentido(v)));
    reconstruirAosPoucos();
  } else {
    ui.alvo = editor.atual.length ? null : alvoEm(pt);
    ui.tela.style.cursor = ui.alvo && ui.alvo.tipo !== "vazado" ? "grab" : ui.alvo ? "pointer" : "crosshair";
  }
  desenharEditor();
}

function aoSoltar() {
  const d = editor.arraste;
  editor.arraste = null;
  if (d && d.moveu) desenhoMudou();
}

function aoDuploClique(ev) {
  ev.preventDefault();
  if (editor.atual.length) return fecharVazado();
  const c = coordenadas(ev);
  if (!c) return;
  const alvo = alvoEm(limitar01(c));
  if (!alvo) return;
  const v = editor.polys[alvo.i];
  if (alvo.tipo === "curva" && Desenhos.lado(v.c[alvo.k])) {
    guardar(); v.c[alvo.k] = null; desenhoMudou(); // endireita o lado
  } else if (alvo.tipo === "canto") {
    if (v.p.length <= 3) return mostrarAviso("Um vazado precisa de pelo menos 3 cantos. Para tirá-lo, use Apagar vazado.");
    guardar();
    v.p.splice(alvo.k, 1);
    v.c.splice(alvo.k, 1); // o lado que saía do canto apagado some
    v.c[(alvo.k - 1 + v.c.length) % v.c.length] = null; // e o lado novo começa reto
    desenhoMudou();
  }
}

// Durante o arraste, refaz a luminária no máximo a cada 120 ms (sem verificar a malha)
function reconstruirAosPoucos() {
  const agora = performance.now();
  if (cfg.pattern !== "meu" || agora - (ui.ultimaReconstrucao || 0) < 120) return;
  ui.ultimaReconstrucao = agora;
  rebuild(true);
}

// ------------------------------------------------------------ comandos

function guardar() {
  historico.push(JSON.stringify({ modulos: editor.modulos, m: editor.m }));
  if (historico.length > 60) historico.shift();
}

function fecharVazado() {
  const a = editor.atual;
  editor.atual = [];
  if (a.length >= 3 && Math.abs(Desenhos.areaPoly(a)) > 1e-4) {
    guardar();
    editor.polys.push({ p: a, c: a.map(() => null) });
    editor.sel = editor.polys.length - 1;
  } else if (a.length) {
    mostrarAviso("Vazado descartado: precisa de pelo menos 3 cantos que não estejam em linha.");
  }
  desenhoMudou();
}

function apagarVazado() {
  if (editor.sel < 0 || editor.sel >= editor.polys.length) return;
  guardar();
  editor.polys.splice(editor.sel, 1);
  editor.sel = -1;
  desenhoMudou();
}

function desfazer() {
  if (editor.atual.length) { editor.atual.pop(); return desenharEditor(); }
  const ultimo = historico.pop();
  if (!ultimo) return;
  const h = JSON.parse(ultimo);
  editor.modulos = h.modulos;
  editor.m = h.m;
  editor.sel = -1;
  ui.simetria.selected(editor.sim);
  desenhoMudou();
}

function trocarModulo(i) {
  if (i === editor.m) return;
  editor.m = i;
  editor.atual = [];
  editor.sel = -1;
  ui.simetria.selected(editor.sim);
  desenharEditor();
}

function copiarModuloParaOsOutros() {
  guardar();
  const atual = copia(editor.modulos[editor.m]);
  editor.modulos = editor.modulos.map((mod, i) => (i === editor.m ? mod : copia(atual)));
  desenhoMudou();
  mostrarAviso(`Módulo ${NOMES_MODULOS[editor.m]} copiado para os outros três.`);
}

function desenhoMudou() {
  if (cfg.pattern === "meu") rebuild();
  desenharEditor();
}

function mostrarEditor() {
  if (!ui.editor) return;
  ui.editor.style("display", cfg.pattern === "meu" ? "block" : "none");
  const quatro = cfg.trama === "quatro";
  ui.abas.style("display", quatro ? "flex" : "none");
  ui.btCopiarModulo.style("display", quatro ? "block" : "none");
  if (!quatro && editor.m !== 0) trocarModulo(0);
  mostrarFicha();
  desenharEditor();
}

function mostrarAviso(texto) {
  ui.avisoTemporario = texto;
  clearTimeout(ui.avisoTimer);
  ui.avisoTimer = setTimeout(() => { ui.avisoTemporario = null; desenharEditor(); }, 3500);
  desenharEditor();
}

function atualizarBotoes() {
  if (!ui.btFechar) return;
  ui.btFechar.elt.disabled = editor.atual.length < 3;
  ui.btApagar.elt.disabled = editor.sel < 0 || !!editor.atual.length;
  ui.btDesfazer.elt.disabled = !editor.atual.length && !historico.length;
  ui.botoesAba.forEach((b, i) => b.elt.classList.toggle("ativa", i === editor.m));
}

// ------------------------------------------------------------ desenho do editor

function desenharEditor() {
  const tela = ui.tela;
  if (!tela || cfg.pattern !== "meu") return;
  if (editor.sel >= editor.polys.length) editor.sel = -1;
  atualizarBotoes();
  const dpr = window.devicePixelRatio || 1, S = tela.clientWidth;
  if (!S) return;
  if (tela.width !== Math.round(S * dpr)) { tela.width = Math.round(S * dpr); tela.height = Math.round(S * dpr); }
  const g = tela.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const X = (u) => u * S, Y = (v) => (1 - v) * S;
  const caminho = (poly) => { g.beginPath(); poly.forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v)))); g.closePath(); };
  const bolinha = ([u, v], r, preenche, contorno) => {
    g.beginPath(); g.arc(X(u), Y(v), r, 0, 2 * Math.PI);
    g.fillStyle = preenche; g.fill();
    if (contorno) { g.strokeStyle = contorno; g.lineWidth = 1.5; g.stroke(); }
  };
  const alvo = ui.alvo, d = editor.arraste, M = Desenhos.M;
  const ehAlvo = (tipo, i, k) => (d && d.tipo === tipo && d.i === i && d.k === k) || (alvo && alvo.tipo === tipo && alvo.i === i && alvo.k === k);

  // Cerâmica, moldura e grade
  g.fillStyle = Peca.CORES[cfg.finish].hex;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = "rgba(0,0,0,.35)"; g.setLineDash([4, 4]); g.lineWidth = 1;
  g.strokeRect(X(M), Y(1 - M), X(1 - 2 * M), X(1 - 2 * M));
  g.setLineDash([]);
  if (editor.encaixe) {
    g.fillStyle = "rgba(0,0,0,.28)";
    for (let i = 0; i <= Desenhos.GRADE; i++) for (let j = 0; j <= Desenhos.GRADE; j++) g.fillRect(X(i / Desenhos.GRADE) - 1, Y(j / Desenhos.GRADE) - 1, 2, 2);
  }

  // Vazados (com as cópias da simetria)
  const furos = Desenhos.furosDoModulo(editor.modulos[editor.m]);
  g.fillStyle = "#16181b";
  for (const f of furos) { caminho(f); g.fill(); }

  // Contorno dos vazados desenhados; o selecionado em azul, com cantos e pontos de curva
  editor.polys.forEach((v, i) => {
    const sel = i === editor.sel;
    caminho(Desenhos.contornoDoVazado(v));
    g.strokeStyle = sel ? "#5b84f0" : alvo && alvo.i === i ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.7)";
    g.lineWidth = sel ? 2.5 : 1.5;
    g.stroke();
    if (!sel) { v.p.forEach((q, k) => bolinha(q, ehAlvo("canto", i, k) ? 4.5 : 2.5, "#fff")); return; }
    v.p.forEach((q, k) => {
      const K = Desenhos.pontoDaCurva(q, v.p[(k + 1) % v.p.length], v.c[k], sentido(v));
      bolinha(K, ehAlvo("curva", i, k) ? 6.5 : 4.5, Desenhos.lado(v.c[k]) ? "#5b84f0" : "rgba(91,132,240,.55)", "#fff");
    });
    v.p.forEach((q, k) => bolinha(q, ehAlvo("canto", i, k) ? 7 : 5, "#fff", "#2346a8"));
  });

  // Vazado em construção
  const a = editor.atual;
  if (a.length) {
    g.strokeStyle = "#5b84f0"; g.lineWidth = 2;
    g.beginPath();
    a.forEach(([u, v], i) => (i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))));
    if (ui.mouseEditor) g.lineTo(X(ui.mouseEditor[0]), Y(ui.mouseEditor[1]));
    g.stroke();
    for (const q of a) bolinha(q, 4, "#5b84f0", "#fff");
    if (a.length >= 3) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(X(a[0][0]), Y(a[0][1]), 9, 0, 2 * Math.PI); g.stroke(); }
  }

  // Avisos e ajuda conforme o momento
  const cruzam = furos.length && Desenhos.furosSeCruzam(furos);
  const nomeModulo = cfg.trama === "quatro" ? `Módulo ${NOMES_MODULOS[editor.m]}: ` : "";
  ui.aviso.html(
    ui.avisoTemporario ||
      (!furos.length ? `${nomeModulo}ainda não há vazados; esse módulo sai fechado.`
        : cruzam ? "⚠ Há vazados que se cruzam ou se tocam. A peça pode sair com falhas: afaste-os, mude a simetria ou endireite um lado."
        : `${nomeModulo}${furos.length} ${furos.length === 1 ? "vazado" : "vazados"} · ${Math.round(Desenhos.taxaDeVazado(furos) * 100)}% vazado.`)
  );
  ui.aviso.elt.classList.toggle("alerta", !!cruzam || !!ui.avisoTemporario);
  ui.ajuda.html(
    a.length ? "Clique para marcar os cantos. Clique no primeiro ponto (ou dê dois cliques) para fechar o vazado."
      : editor.sel >= 0 ? "Arraste os <b>pontos brancos</b> para mover os cantos e os <b>azuis</b> para curvar os lados. Dois cliques num ponto: apaga o canto ou endireita o lado."
      : "Clique fora dos vazados para começar um novo. Clique num vazado para editá-lo."
  );
  desenharPrevia();
}

// Prévia da trama: 4 × 4 casas, como elas se repetem na face da luminária
function desenharPrevia() {
  const tela = ui.previa;
  if (!tela || !lamp) return;
  const dpr = window.devicePixelRatio || 1, S = tela.clientWidth;
  if (!S) return;
  if (tela.width !== Math.round(S * dpr)) { tela.width = Math.round(S * dpr); tela.height = Math.round(S * dpr); }
  const g = tela.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const N = 4, c = S / N;
  g.fillStyle = Peca.CORES[cfg.finish].hex;
  g.fillRect(0, 0, S, S);
  const unidades = Peca.unidadesDa(cfg, editor.modulos);
  g.fillStyle = "#16181b";
  for (let r = 0; r < N; r++) for (let col = 0; col < N; col++) {
    for (const h of Peca.furosNaCasa(unidades, r, col, lamp.trama)) {
      g.beginPath();
      h.forEach(([u, v], i) => { const x = (col + u) * c, y = (N - r - v) * c; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.closePath();
      g.fill();
    }
  }
  g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 1;
  for (let i = 1; i < N; i++) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, S); g.moveTo(0, i * c); g.lineTo(S, i * c); g.stroke(); }
}

// ======================================================================
// painel.js
// ======================================================================

// painel.js — o painel de opções, o resumo da peça e a ficha de impressão (usa p5 para os elementos)

const ESTILO = `
  body { margin: 0; overflow: hidden; font-family: system-ui, sans-serif; background: #0d0f12; }
  canvas { display: block; }
  #painel {
    position: absolute; top: 12px; left: 12px; width: 288px; max-height: calc(100vh - 24px);
    overflow-y: auto; padding: 14px 16px 16px; border-radius: 12px; box-sizing: border-box;
    background: rgba(246, 247, 245, 0.94); color: #1b2120; font-size: 12px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35); overscroll-behavior: contain;
  }
  #painel .topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  #painel .marca { font-weight: 800; letter-spacing: .3em; font-size: 11px; color: #2346a8; }
  #painel h1 { margin: 2px 0 4px; font-size: 20px; line-height: 1.1; }
  #painel .sub { margin: 0 0 6px; color: #5d6764; font-size: 12px; line-height: 1.4; }
  #painel h2 { margin: 16px 0 2px; padding-top: 10px; border-top: 1px solid #cfd4d0; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #2346a8; }
  #painel label { display: block; margin: 9px 0 3px; font-weight: 600; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: #5d6764; }
  #painel select { width: 100%; padding: 5px 6px; border-radius: 6px; border: 1px solid #cfd4d0; background: #fff; font: inherit; font-size: 13px; color: inherit; }
  #painel .botoes { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 12px; }
  #painel button { flex: 1 1 auto; padding: 7px 8px; border-radius: 8px; border: 1px solid #cfd4d0; background: #fff; font: inherit; color: inherit; cursor: pointer; }
  #painel button:hover:not(:disabled) { border-color: #2346a8; }
  #painel button:disabled { opacity: .45; cursor: default; }
  #painel button:focus-visible, #painel select:focus-visible, #painel input:focus-visible { outline: 2px solid #2346a8; outline-offset: 1px; }
  #painel button.forte { background: #2346a8; color: #fff; border-color: #2346a8; flex-basis: 100%; }
  #painel button.largo { flex-basis: 100%; }
  #painel button.recolher { flex: none; padding: 2px 9px; font-size: 16px; line-height: 1.2; }
  #painel .resumo { margin-top: 12px; padding-top: 10px; border-top: 1px solid #cfd4d0; line-height: 1.55; }
  #painel .codigo { font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
  #painel .preco { font-size: 24px; font-weight: 700; margin-top: 4px; }
  #painel .nota { color: #5d6764; font-size: 11px; margin-top: 8px; line-height: 1.45; }
  #painel .editor { margin-top: 8px; padding: 10px; border-radius: 10px; background: #e9ece8; }
  #painel .editor canvas { display: block; width: 100%; aspect-ratio: 1; border-radius: 6px; cursor: crosshair; touch-action: none; }
  #painel .abas { display: flex; gap: 4px; margin-bottom: 8px; align-items: center; }
  #painel .abas span { font-weight: 600; font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: #5d6764; margin-right: 4px; }
  #painel .abas button { padding: 4px 0; font-size: 12px; font-weight: 700; }
  #painel .abas button.ativa { background: #2346a8; color: #fff; border-color: #2346a8; }
  #painel .editor > label { margin-top: 8px; }
  #painel .editor .linha { display: flex; gap: 8px; align-items: center; }
  #painel .editor .linha select { flex: 1; min-width: 0; }
  #painel .editor .marcar { display: flex; align-items: center; gap: 5px; margin: 0; text-transform: none; letter-spacing: 0; font-size: 12px; color: #1b2120; font-weight: 400; white-space: nowrap; }
  #painel .editor .botoes { margin-top: 8px; }
  #painel .editor .botoes button { flex: 1 1 40%; }
  #painel .editor .botoes button.largo { flex-basis: 100%; }
  #painel .editor .nota { margin-top: 6px; }
  #painel .editor .aviso { color: #1b2120; }
  #painel .editor .aviso.alerta { color: #9a3412; font-weight: 600; }
  #painel .editor .ficha { margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: #fff; border-left: 3px solid #b65a3a; line-height: 1.45; }
  #painel .trama { display: grid; grid-template-columns: 1fr 64px; gap: 8px; align-items: end; }
  #painel .trama canvas { width: 64px; height: 64px; border-radius: 4px; box-shadow: 0 0 0 1px #cfd4d0; }
  #painel .resumo h3 { margin: 12px 0 4px; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #2346a8; }
  #painel .resumo ul { margin: 0; padding-left: 0; list-style: none; line-height: 1.45; }
  #painel .resumo li { margin: 3px 0; }
  #painel .checagem .ok { color: #1f5e3a; }
  #painel .checagem .atencao { color: #8a5a00; }
  #painel .checagem .alerta { color: #9a3412; font-weight: 600; }
  #painel details { margin-top: 8px; }
  #painel summary { cursor: pointer; font-weight: 600; }
  #painel details ul { margin-top: 4px; padding-left: 14px; list-style: disc; color: #5d6764; }
  #painel .link { margin-top: 6px; font-size: 11px; color: #1f5e3a; min-height: 1em; word-break: break-all; }
  /* !important: o editor e a ficha recebem display direto no elemento, que venceria a regra */
  #painel.recolhido > :not(.topo) { display: none !important; }
  #painel.recolhido h1 { margin-bottom: 0; }
  @media (max-width: 600px) {
    #painel { width: calc(100vw - 24px); max-height: 52vh; top: auto; bottom: 12px; }
    #painel .editor canvas { max-width: 240px; margin: 0 auto; }
  }
`;

function criarPainel() {
  createElement("style", ESTILO);
  const painel = createDiv().id("painel");
  painel.mouseOver(() => (sobrePainel = true));
  painel.mouseOut(() => (sobrePainel = false));
  // No celular não há "mouse em cima": um toque no painel não pode girar a câmera
  painel.elt.addEventListener("pointerdown", () => (toqueNoPainel = true));
  window.addEventListener("pointerup", () => (toqueNoPainel = false));
  window.addEventListener("pointercancel", () => (toqueNoPainel = false));

  const topo = createDiv().addClass("topo").parent(painel);
  const titulo = createDiv().parent(topo);
  createDiv("BRALMA").addClass("marca").parent(titulo);
  createElement("h1", "Ateliê de Cobogós").parent(titulo);
  const recolher = createButton("–").addClass("recolher").parent(topo);
  recolher.attribute("aria-label", "Recolher o painel");
  recolher.mousePressed(() => {
    const r = painel.elt.classList.toggle("recolhido");
    recolher.html(r ? "+" : "–");
    recolher.attribute("aria-label", r ? "Abrir o painel" : "Recolher o painel");
  });
  createP("Desenhe um cobogó, veja a luz dele na sala e baixe a luminária para imprimir.").addClass("sub").parent(painel);

  createElement("h2", "O cobogó").parent(painel);
  createElement("label", "Acervo do Nordeste").parent(painel);
  ui.acervo = createSelect().parent(painel);
  ui.acervo.option("Começar de um cobogó histórico…", "");
  for (const [k, v] of Object.entries(Acervo.COBOGOS)) ui.acervo.option(`${v.nome} · ${v.onde.split(", ")[1]}`, k);
  ui.acervo.changed(() => { const k = ui.acervo.value(); if (k) carregarDoAcervo(k); ui.acervo.selected(""); });
  ui.pattern = seletor(painel, "Desenho", Peca.DESENHOS, "pattern");
  criarEditor(painel);
  const trama = createDiv().addClass("trama").parent(painel);
  const coluna = createDiv().parent(trama);
  ui.trama = seletor(coluna, "Trama dos módulos", Peca.TRAMAS, "trama");
  ui.previa = createElement("canvas").parent(trama).elt;
  ui.previa.setAttribute("aria-label", "Prévia da trama");
  ui.scale = seletor(painel, "Escala do desenho", Peca.ESCALAS, "scale");

  createElement("h2", "A peça").parent(painel);
  ui.shape = seletor(painel, "Formato", Peca.FORMATOS, "shape");
  ui.size = seletor(painel, "Tamanho", Peca.TAMANHOS, "size");
  ui.depth = seletor(painel, "Profundidade da parede", Peca.PAREDES, "depth");
  ui.material = seletor(painel, "Material", Peca.MATERIAIS, "material");
  ui.use = seletor(painel, "Uso", Peca.USOS, "use", true);
  ui.finish = seletor(painel, "Cor", Peca.CORES, "finish");
  ui.texture = seletor(painel, "Acabamento", Peca.ACABAMENTOS, "texture");

  const b = createDiv().addClass("botoes").parent(painel);
  ui.noite = createButton(cfg.night ? "Ver de dia" : "Ver à noite").parent(b);
  ui.noite.mousePressed(() => { cfg.night = !cfg.night; ui.noite.html(cfg.night ? "Ver de dia" : "Ver à noite"); });
  createButton("Surpreenda-me").parent(b).mousePressed(sortear);
  createButton("Salvar imagem").parent(b).mousePressed(salvarImagem);
  createButton("Copiar link").parent(b).mousePressed(copiarLink);
  // Na loja a BRALMA vende a peça impressa: lá o botão de baixar o STL não aparece
  if (!modoLoja) createButton("Baixar STL para imprimir").addClass("forte").parent(b).mousePressed(baixarSTL);
  ui.link = createDiv("").addClass("link").parent(painel);

  ui.resumo = createDiv().addClass("resumo").parent(painel);
  createDiv("Arraste a sala para girar, role para aproximar. A tecla S salva uma imagem. O endereço da página guarda o desenho: copie o link para mandar a luminária para alguém.").addClass("nota").parent(painel);
  mostrarEditor();
}

function seletor(pai, rotulo, dict, chave, reenquadrar = false) {
  createElement("label", rotulo).parent(pai);
  const s = createSelect().parent(pai);
  for (const [k, v] of Object.entries(dict)) s.option(v.nome, k);
  s.selected(cfg[chave]);
  s.changed(() => {
    cfg[chave] = s.value();
    // PLA translúcido pede parede fina e cor clara (Wang e Zhou, 2023): sugere as duas
    if (chave === "material" && cfg.material === "leitoso") {
      if (cfg.depth === "barro" || cfg.depth === "media") { cfg.depth = "casca"; ui.depth.selected("casca"); }
      cfg.finish = "leitoso"; ui.finish.selected("leitoso");
    }
    rebuild();
    mostrarEditor();
    if (reenquadrar || chave === "size") enquadrar();
  });
  return s;
}

// Põe nos menus os valores de cfg (depois de sortear, carregar do acervo ou ler um link)
function sincronizarMenus() {
  for (const k of Object.keys(Peca.OPCOES)) if (ui[k]) ui[k].selected(cfg[k]);
  if (ui.simetria) ui.simetria.selected(editor.sim);
}

function atualizarPainel() {
  if (!ui.resumo) return;
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const mm = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mm";
  const pct = (v) => Math.round(v * 100) + "%";
  const { ponte, teto } = lamp.impressao;
  const P = Peca;
  const okPonte = ponte >= P.PONTE_BOA, okTeto = teto <= P.TETO_SEM_PONTE;
  const linhaPonte = !isFinite(ponte) ? `<li class="ok">Sem vazados: nada a checar.</li>`
    : ponte < P.PONTE_MIN ? `<li class="alerta">⚠ Ponte mais fina: ${mm(ponte)}. Menos de 2 linhas do bico de ${mm(P.BICO)}: vai quebrar ou nem sair. Afaste os vazados ou aumente a escala.</li>`
    : ponte < P.PONTE_BOA ? `<li class="atencao">Ponte mais fina: ${mm(ponte)}. Imprime, mas fica frágil (2 linhas do bico).</li>`
    : `<li class="ok">✓ Ponte mais fina: ${mm(ponte)}${ponte < 3 ? ` (${Math.floor(ponte / P.BICO)} linhas do bico)` : ""}.</li>`;
  const linhaTeto = teto <= P.TETO_SEM_PONTE ? `<li class="ok">✓ Maior teto de vazado: ${mm(teto)}. Fecha sem suporte.</li>`
    : teto <= P.TETO_MAX ? `<li class="atencao">Maior teto de vazado: ${mm(teto)}. Sai como ponte; precisa de boa ventilação.</li>`
    : `<li class="alerta">⚠ Maior teto de vazado: ${mm(teto)}. Pode precisar de suporte. Pontas para cima (gota, ogiva, triângulo) evitam isso.</li>`;
  const v = verificacao;
  const linhaMalha = !v ? `<li>Conferindo a malha…</li>`
    : v.estanque ? `<li class="ok">✓ Malha estanque: ${v.triangulos.toLocaleString("pt-BR")} triângulos, toda aresta com par.</li>`
    : lamp.cruzam ? `<li class="alerta">⚠ Malha com ${v.semPar} arestas soltas, porque há vazados que se cruzam. Afaste-os antes de imprimir.</li>`
    : `<li class="alerta">⚠ Malha com ${v.semPar} arestas soltas. O fatiador vai precisar consertar.</li>`;
  const T = lamp.transmitancia;
  const linhaLuz = cfg.material !== "leitoso" ? ""
    : `<li class="${T < 0.15 ? "atencao" : "ok"}">Parede de PLA leitoso de ${mm(lamp.d * 10)}: deixa passar ≈ ${pct(T)} da luz${T < 0.15 ? ". Quase nada: para a parede brilhar, use a casca fina" : ", difusa"} (Wang e Zhou, 2023).</li>`;
  ui.resumo.html(
    `<div class="codigo">${lamp.codigo}</div>` +
      `${lamp.n} faces · ${lamp.cobogos} cobogós · módulo de ${mm(lamp.modulo[0])}<br>` +
      `Vazado: <b>${pct(lamp.vazado)}</b> do módulo, ${leituraDoVazado(lamp.vazado)}<br>` +
      `≈ ${Math.round(lamp.gramas)} g de PLA · ≈ ${Math.round(lamp.horas)} h de impressão<br>` +
      `<div class="preco">${brl(lamp.preco)}</div>` +
      `<div class="nota">Com kit elétrico (bocal E27). Custos de produção da Bralma; parte deles é estimativa.</div>` +
      `<h3>Impressão</h3><ul class="checagem">${linhaPonte}${linhaTeto}${linhaMalha}${linhaLuz}</ul>` +
      `<details><summary>Ficha de impressão</summary><ul>` +
      `<li>${cfg.material === "leitoso" ? "PLA branco leitoso" : "PLA"}, bico de ${mm(P.BICO)}, camada de ${cfg.material === "leitoso" ? "0,3 mm (Wang e Zhou, 2023)" : "0,2 mm"}, 210 °C</li>` +
      `<li>${cfg.depth === "casca" ? "Parede de 4 linhas (1,6 mm), 100% de preenchimento" : "3 paredes, 15% de preenchimento"}</li>` +
      `<li>${lamp.pendant ? "De cabeça para baixo, com o tampo na mesa (o STL já sai assim)" : "Em pé, com a base na mesa"}</li>` +
      `<li>${okPonte && okTeto ? "Sem suporte" : "Suporte só se o fatiador apontar tetos soltos"}</li>` +
      `</ul></details>`
  );
}

function leituraDoVazado(taxa) {
  if (taxa < 0.15) return "fechado: mais privacidade, sombras pequenas";
  if (taxa < 0.35) return "equilibrado entre luz e privacidade";
  return "aberto: muita luz, sombras grandes";
}

function sortear() {
  const sorteia = (o) => random(Object.keys(o));
  for (const k of Object.keys(Peca.OPCOES)) cfg[k] = sorteia(Peca.OPCOES[k]);
  sincronizarMenus();
  rebuild();
  enquadrar();
  mostrarEditor();
}

// ------------------------------------------------------------ acervo

function carregarDoAcervo(chave) {
  const a = Acervo.COBOGOS[chave];
  if (!a) return;
  guardar();
  editor.modulos = [0, 1, 2, 3].map((i) => copia(a.modulos[i] || a.modulos[0]));
  editor.m = 0;
  editor.atual = [];
  editor.sel = -1;
  editor.origem = chave;
  cfg.trama = a.trama;
  cfg.pattern = "meu";
  sincronizarMenus();
  rebuild();
  mostrarEditor();
}

function mostrarFicha() {
  if (!ui.ficha) return;
  const a = Acervo.COBOGOS[editor.origem];
  ui.ficha.style("display", a && cfg.pattern === "meu" ? "block" : "none");
  if (!a) return;
  ui.ficha.html(
    `<b>${a.nome}</b><br>${a.onde} · ${a.autor}<br>${a.material}. ${a.funcao}.` +
      `<div class="nota">${a.nota}</div>` +
      `<div class="nota">Redesenho livre a partir de Araújo e Engler (2025).</div>`
  );
}

// ======================================================================
// sketch.js
// ======================================================================

// Ateliê de Cobogós — projeto final, etapa 3
// Ian Coelho · BRALMA · Programação Criativa (PPGAU/UFRJ), 2026
//
// Um ateliê para desenhar o próprio cobogó (ou partir de um cobogó histórico do Nordeste),
// montá-lo numa luminária, ver a luz dela numa sala à noite, conferir se a peça pode ser
// impressa e baixar o STL. Leituras: Araújo e Engler (2025), cobogós do Nordeste; Wang e Zhou
// (2023), luminárias impressas em PLA.
//
// Arquivos (carregados nesta ordem pelo index.html):
//   desenhos.js  geometria 2D dos cobogós: desenhos prontos, curvas, simetria, testes   (sem p5)
//   acervo.js    cobogós do Nordeste redesenhados                                       (sem p5)
//   peca.js      a luminária: opções, medidas, trama, preço, checagem de impressão      (sem p5)
//   malha.js     malha estanque (tela e STL), verificação e arquivo STL                  (sem p5)
//   link.js      o desenho inteiro no endereço da página                                 (sem p5)
//   sala.js      a sala e o shader das sombras
//   editor.js    o editor de cobogó
//   painel.js    o painel de opções e o resumo
//   sketch.js    este arquivo: estado, montagem, desenho, link e STL
// Os arquivos "sem p5" não usam nenhuma função do p5: servem também ao site da loja.

// ------------------------------------------------------------ estado

let cfg = null; // as opções da peça (preenchidas no setup, depois de carregar peca.js)
let lamp = null; // a peça atual (Peca.montar)
let malha = null; // os triângulos da peça (Malha.montarMalha)
let verificacao = null; // Malha.verificar(malha)
let lampGeo = null, salaGeo = null, mascara = null, salaShader = null;
let paredeGeo = null, mascaraParede = null, chaveParede = ""; // a parede de cobogó da casa
const ui = {};
let sobrePainel = false, toqueNoPainel = false;
// Dentro da loja da BRALMA (/loja/atelie/?loja=1), o ateliê conversa com a página do produto
const modoLoja = new URLSearchParams(window.location.search).has("loja");

// ------------------------------------------------------------ arquivos
// O index.html carrega os nove arquivos na ordem certa. Mas o editor do p5.js usa o index.html
// dele, que só carrega o sketch.js, e então Peca, Malha etc. não existiriam. Por isso, antes de
// começar, o sketch confere cada arquivo e carrega sozinho o que faltar (o setup do p5 2 pode
// esperar). Basta que os arquivos estejam juntos no projeto.

const ARQUIVOS = [
  ["https://cdn.jsdelivr.net/npm/earcut@2.2.4/dist/earcut.min.js", () => typeof earcut !== "undefined"],
  ["desenhos.js", () => typeof Desenhos !== "undefined"],
  ["acervo.js", () => typeof Acervo !== "undefined"],
  ["peca.js", () => typeof Peca !== "undefined"],
  ["malha.js", () => typeof Malha !== "undefined"],
  ["link.js", () => typeof Link !== "undefined"],
  ["sala.js", () => typeof construirCenario !== "undefined"],
  ["editor.js", () => typeof criarEditor !== "undefined"],
  ["painel.js", () => typeof criarPainel !== "undefined"],
];

function carregarScript(src) {
  return new Promise((pronto, falhou) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = pronto;
    s.onerror = () => falhou(new Error(src));
    document.head.appendChild(s);
  });
}

async function garantirArquivos() {
  const faltando = [];
  for (const [src, carregado] of ARQUIVOS) {
    if (carregado()) continue;
    try { await carregarScript(src); } catch (_) { faltando.push(src); }
  }
  return faltando;
}

async function setup() {
  const faltando = await garantirArquivos();
  if (faltando.length) {
    // Sem os arquivos não há o que montar: avisa na própria página em vez de quebrar
    const aviso = document.createElement("p");
    aviso.style.cssText = "font: 16px system-ui, sans-serif; margin: 24px; max-width: 60ch; line-height: 1.5";
    aviso.textContent = `O Ateliê de Cobogós não conseguiu carregar: ${faltando.join(", ")}. Confira a conexão com a internet (o earcut vem do jsDelivr).`;
    document.body.appendChild(aviso);
    noLoop();
    return;
  }
  cfg = { ...Peca.PADRAO, night: true };
  lerLink();
  createCanvas(windowWidth, windowHeight, WEBGL);
  pixelDensity(Math.min(2, displayDensity()));
  salaShader = createShader(SALA_VERT, SALA_FRAG);
  salaGeo = construirCenario();
  criarPainel();
  rebuild();
  enquadrar();
}

function draw() {
  if (!lamp) return; // ainda carregando os arquivos
  background(cfg.night ? 13 : 228, cfg.night ? 15 : 222, cfg.night ? 18 : 211);
  if (!sobrePainel && !toqueNoPainel) orbitControl(1, 1, 0.2);
  const bulb = [0, lamp.bulbY, LAMP_Z];

  // Sala, com as sombras dos cobogós
  noStroke();
  shader(salaShader);
  aplicarSala(salaShader, lamp, mascara, mascaraParede, cfg.night);
  model(salaGeo);
  if (paredeGeo) model(paredeGeo);
  resetShader();

  // Luminária
  ambientLight(cfg.night ? 30 : 150);
  pointLight(255, 196, 130, bulb[0], bulb[1], bulb[2]);
  if (cfg.night) {
    // Perto da lâmpada, o interior fica muito mais claro que a sala: uma segunda luz no
    // mesmo ponto reforça o brilho de dentro, que é o que se vê pelos vazados
    pointLight(255, 170, 100, bulb[0], bulb[1], bulb[2]);
    // Luz rebatida pelas paredes iluminadas: o lado de fora fica levemente visível
    directionalLight(70, 52, 38, -0.45, 0.25, -0.85);
  } else {
    directionalLight(255, 244, 228, -0.5, 0.7, -0.6);
  }
  push();
  fill(Peca.CORES[cfg.finish].hex);
  if (cfg.texture === "acetinada") { specularMaterial(70); shininess(25); }
  // PLA translúcido: a parede brilha com a luz que a atravessa
  const T = lamp.transmitancia * (cfg.night ? 1 : 0.35);
  if (T > 0) emissiveMaterial(255 * T, 196 * T, 130 * T);
  model(lampGeo);
  pop();

  // Bocal, lâmpada e fio
  push();
  fill(26); ambientMaterial(26);
  translate(0, -(lamp.baseY + (lamp.pendant ? lamp.H - 2 : 1.8)), LAMP_Z);
  cylinder(1.7, 3.2, 20, 1);
  pop();
  if (lamp.pendant) {
    const topo = -(lamp.baseY + lamp.H), comprimento = topo - TETO_Y;
    push(); fill(26); translate(0, TETO_Y + comprimento / 2, LAMP_Z); cylinder(0.3, comprimento, 8, 1); pop();
    push(); fill(26); translate(0, TETO_Y + 0.75, LAMP_Z); cylinder(5, 1.5, 24, 1); pop();
  }
  push();
  noLights(); fill(255, 240, 210);
  translate(bulb[0], bulb[1], bulb[2]);
  sphere(lamp.br, 20, 14);
  pop();
}

// ------------------------------------------------------------ montagem

// Refaz a peça. Durante um arraste no editor ("rapido"), não confere a malha nem grava o link.
function rebuild(rapido = false) {
  lamp = Peca.montar(cfg, editor.modulos);
  malha = Malha.montarMalha(lamp);
  if (lampGeo) freeGeometry(lampGeo);
  lampGeo = geometriaDaMalha(malha);
  desenharMascara();
  verificacao = null;
  atualizarPainel();
  desenharPrevia();
  if (!rapido) { atualizarParede(); agendarLink(); agendarVerificacao(); avisarPagina(); }
}

// A parede de cobogó da casa usa o mesmo desenho e a mesma trama da luminária. Ela só é refeita
// quando o desenho muda (não com a cor ou o tamanho), e não durante um arraste no editor.
function atualizarParede() {
  const usados = cfg.pattern === "meu" ? editor.modulos.slice(0, lamp.trama === "quatro" ? 4 : 1) : null;
  const chave = JSON.stringify([cfg.pattern, lamp.trama, usados]);
  if (chave === chaveParede) return;
  chaveParede = chave;
  const unidades = Peca.unidadesDa(cfg, editor.modulos);
  if (paredeGeo) freeGeometry(paredeGeo);
  paredeGeo = construirParede(unidades, lamp.trama);
  // Uma máscara nova a cada desenho: o p5 não percebia o redesenho de uma máscara que ele já
  // tinha enviado ao shader, e o sol continuava passando pelos furos do desenho anterior
  if (mascaraParede) mascaraParede.remove();
  mascaraParede = createGraphics(512, 512);
  mascaraParede.pixelDensity(1);
  desenharMascaraParede(mascaraParede, unidades, lamp.trama);
}

// Na loja, a página do produto monta o pedido com o que o ateliê manda a cada mudança.
// O preço vai só para mostrar: o servidor recalcula tudo a partir do desenho.
function avisarPagina() {
  if (window.parent === window) return;
  const origem = Acervo.COBOGOS[editor.origem];
  try {
    window.parent.postMessage({
      atelie: 1, estado: Link.compactar(estadoAtual()), link: Link.codificar(estadoAtual()),
      codigo: lamp.codigo, preco: lamp.preco, descricao: Peca.descrever(cfg, origem ? origem.nome : null),
      impressao: lamp.impressao, cruzam: lamp.cruzam,
    }, "*");
  } catch (_) { /* página sem acesso ao pai */ }
}

// A verificação da malha leva até ~0,7 s numa peça grande: roda logo depois de desenhar,
// para a interface não travar, e só vale se a malha não mudou nesse meio-tempo
let verificacaoTimer = null;
function agendarVerificacao() {
  clearTimeout(verificacaoTimer);
  const conferida = malha;
  verificacaoTimer = setTimeout(() => {
    if (conferida !== malha) return;
    verificacao = Malha.verificar(malha);
    atualizarPainel();
  }, 60);
}

// Os triângulos da malha viram um p5.Geometry montado direto (vértices, normais e faces).
// buildGeometry() com beginShape(TRIANGLES) seria o caminho natural, mas é 20 vezes mais lento
// e, numa peça grande (cilíndrica G de escala fina), estoura a pilha do navegador dentro do p5
// ("Maximum call stack size exceeded"), e a peça nova simplesmente não aparecia.
let geometrias = 0;
function geometriaDaMalha(tris) {
  const g = new p5.Geometry(1, 1);
  g.gid = `luminaria-${++geometrias}`; // identificador único: o p5 guarda os buffers por gid
  for (let i = 0; i < tris.length; i++) {
    const t = tris[i];
    g.vertices.push(new p5.Vector(t.a[0], t.a[1], t.a[2]), new p5.Vector(t.b[0], t.b[1], t.b[2]), new p5.Vector(t.c[0], t.c[1], t.c[2]));
    for (let k = 0; k < 3; k++) g.vertexNormals.push(new p5.Vector(t.n[0], t.n[1], t.n[2]));
    g.faces.push([3 * i, 3 * i + 1, 3 * i + 2]);
  }
  return g;
}

// Máscara de uma face: branco onde há furo. O shader da sala usa para as sombras.
function desenharMascara() {
  const { w, H, holes } = lamp;
  const mw = 512, mh = Math.min(2048, Math.round((512 * H) / w));
  if (!mascara || mascara.height !== mh) {
    if (mascara) mascara.remove();
    mascara = createGraphics(mw, mh);
    mascara.pixelDensity(1);
  }
  mascara.background(0);
  mascara.noStroke();
  mascara.fill(255);
  for (const h of holes) {
    mascara.beginShape();
    for (const p of h) mascara.vertex(((p[0] + w / 2) / w) * mw, (1 - p[1] / H) * mh);
    mascara.endShape(CLOSE);
  }
}

// ------------------------------------------------------------ câmera

function enquadrar() {
  // Com a janela ainda sem altura (aba escondida, por exemplo) a proporção seria infinita
  perspective(PI / 4.2, Math.max(1, width) / Math.max(1, height), 1, 4000);
  const cy = -(lamp.baseY + lamp.H / 2);
  // No celular o painel ocupa a metade de baixo da tela: a câmera mira abaixo da peça, e ela sobe
  // Enquadramento aberto: a luminária sobre o aparador, a parede de cobogó à esquerda e as plantas
  const desce = width < 600 ? lamp.H * 0.75 : 0, longe = width < 600 ? 1.25 : 1;
  const alvoX = width < 600 ? 0 : -30; // na tela estreita, a câmera mira a própria luminária
  camera(150 * longe, cy - 70 * longe, 170 * longe, alvoX, cy + 20 + desce, 10, 0, 1, 0);
}

function windowResized() {
  if (!lamp) return; // ainda carregando os arquivos
  resizeCanvas(Math.max(1, windowWidth), Math.max(1, windowHeight));
  enquadrar();
}

// ------------------------------------------------------------ link

const estadoAtual = () => ({ cfg, modulos: cfg.trama === "quatro" ? editor.modulos : editor.modulos.slice(0, 1), origem: editor.origem });

function lerLink() {
  let e = null;
  try { e = Link.lerDoEndereco(window.location.hash); } catch (_) { e = null; }
  if (!e) return;
  Object.assign(cfg, e.cfg);
  if (e.modulos.length) editor.modulos = [0, 1, 2, 3].map((i) => copia(e.modulos[i] || e.modulos[0]));
  editor.origem = e.origem;
}

let linkTimer = null;
function agendarLink() {
  clearTimeout(linkTimer);
  linkTimer = setTimeout(gravarLink, 400);
}
function gravarLink() {
  try { history.replaceState(null, "", "#d=" + Link.codificar(estadoAtual())); } catch (_) { /* página sem histórico (sandbox) */ }
}

// Na loja, o link aponta para a página do produto, e não para o ateliê sozinho
function linkParaCompartilhar() {
  const d = "#d=" + Link.codificar(estadoAtual());
  try { if (modoLoja && window.parent !== window) return window.parent.location.origin + window.parent.location.pathname + d; } catch (_) { /* outro domínio */ }
  return window.location.href.split("#")[0] + d;
}

async function copiarLink() {
  gravarLink();
  const url = linkParaCompartilhar();
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch (_) {
    // Sem permissão para a área de transferência (por exemplo, dentro de um iframe): plano B
    const t = document.createElement("textarea");
    t.value = url; document.body.appendChild(t); t.select();
    try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
    t.remove();
  }
  ui.link.html(ok ? "✓ Link copiado. Quem abrir vê esta mesma luminária." : `Copie o link: ${url}`);
  setTimeout(() => ui.link.html(""), ok ? 4000 : 20000);
}

// ------------------------------------------------------------ imagem e STL

function keyPressed() {
  if (!lamp) return;
  if (document.activeElement && ["SELECT", "INPUT"].includes(document.activeElement.tagName)) return;
  if (key === "s" || key === "S") salvarImagem();
}

function salvarImagem() {
  saveCanvas(`luminaria-cobogo-${lamp.codigo.toLowerCase()}`, "png");
}

function baixarSTL() {
  const buf = Malha.stl(malha, lamp, `Atelie de Cobogos ${lamp.codigo} mm`);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([buf], { type: "model/stl" }));
  a.download = `cobogo-${lamp.codigo.toLowerCase()}.stl`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return malha.length;
}
