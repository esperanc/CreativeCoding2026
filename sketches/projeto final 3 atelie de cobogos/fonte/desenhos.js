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
