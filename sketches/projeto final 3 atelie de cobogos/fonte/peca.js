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
