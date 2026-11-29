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
