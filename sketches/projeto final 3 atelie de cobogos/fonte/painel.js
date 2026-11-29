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
