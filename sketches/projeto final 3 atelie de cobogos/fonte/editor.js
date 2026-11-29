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
