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
