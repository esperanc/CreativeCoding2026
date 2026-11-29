function iniciarInterface() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ligarInterface);
  } else {
    ligarInterface();
  }
}

function ligarInterface() {
  const musica = document.getElementById('musica');
  const botaoSom = document.getElementById('botao-som');

  // Navegadores só deixam tocar depois de um gesto da pessoa: o duplo clique que abre o
  // app serve (ligarSom em abrirApp). Se o navegador recusar, o botão fica em "off".
  // A música é baixada UMA vez e tocada de um blob: URL. Motivo: no p5front o arquivo é
  // servido por um Service Worker a partir de base64 no IndexedDB, sem range requests; o
  // Chrome, para tocar mídia em loop, pede pedaços sem parar e recebe o arquivo inteiro a
  // cada vez até a aba morrer ("Aw, Snap"). Um blob: URL o navegador serve direto, com
  // ranges, sem passar pelo Service Worker. Se o fetch falhar (file:// no Chrome), cai
  // para o src direto, que fora do p5front funciona.
  let carregandoMusica = null;
  function carregarMusica() {
    if (!musica || musica.src) return Promise.resolve();
    if (carregandoMusica) return carregandoMusica;
    const url = musica.dataset.src;
    carregandoMusica = fetch(url)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then((blob) => { musica.src = URL.createObjectURL(blob); })
      .catch(() => { musica.src = url; });
    return carregandoMusica;
  }

  window.ligarSom = function () {
    if (!musica || !musica.paused) return;
    musica.volume = 0.6;
    carregarMusica().then(() => musica.play())
      .then(() => { if (botaoSom) botaoSom.textContent = '♪ som on'; })
      .catch(() => { if (botaoSom) botaoSom.textContent = '♪ som off'; });
  };
  window.alternarSom = function () {
    if (!musica) return;
    if (musica.paused) ligarSom();
    else {
      musica.pause();
      if (botaoSom) botaoSom.textContent = '♪ som off';
    }
  };
  if (botaoSom) botaoSom.addEventListener('click', alternarSom);

  montarJanelaCompostos();
  montarJanelaSobre();
  montarListaFontes();
  montarCenarios();
  montarQuiz();
  ligarMenus();

  document.querySelectorAll('.item-menu').forEach((item) => {
    item.addEventListener('click', () => {
      const menu = item.dataset.menu;
      if (!menu) return; // os que abrem dropdown são tratados em ligarMenus
      if (menu === 'ajuda') abrirJanela('janela-ajuda');
      else if (menu === 'compostos') abrirJanela('janela-compostos');
      else if (menu === 'sobre') abrirJanela('janela-sobre');
      else if (menu === 'sair') voltarAoDesktop();
      else console.log(`menu "${menu}" ainda não implementado (próximas entregas)`);
    });
  });

  document.querySelectorAll('.janela-mac .fechar').forEach((botao) => {
    botao.addEventListener('click', () => {
      const janela = botao.closest('.janela-mac');
      janela.hidden = true;
      // fechou uma janela do desktop: o ícone que a abriu deixa de ficar marcado
      if (janela.classList.contains('janela-desktop')) {
        document.querySelectorAll('.icone-desktop').forEach((o) => o.classList.remove('selecionado'));
      }
    });
  });

  const ano = document.getElementById('ano');
  const anoValor = document.getElementById('ano-valor');
  if (ano && anoValor) {
    ano.addEventListener('input', () => {
      anoValor.textContent = ano.value;
      if (typeof definirAno === 'function') definirAno(Number(ano.value));
    });
  }
}

// Uma janela por vez, no desktop e no app: abrir uma fecha as outras.
function abrirJanela(id) {
  const janela = document.getElementById(id);
  if (!janela) return;
  document.querySelectorAll('.janela-mac').forEach((j) => { if (j !== janela) j.hidden = true; });
  janela.hidden = false;
}

window.niveisEscolhidos = {};

function montarJanelaCompostos() {
  const lista = document.getElementById('lista-compostos');
  if (!lista || typeof COMPOSTOS === 'undefined') return;

  for (const c of COMPOSTOS) {
    const hojePct = porcentagemDe(c, c.hoje);
    niveisEscolhidos[c.id] = hojePct;
    const linha = document.createElement('div');
    linha.className = 'composto';
    linha.innerHTML = `
      <span class="nome">${c.nome}</span>
      <div class="trilho">
        <span class="marca-hoje" style="left:${hojePct}%"><i></i>hoje</span>
        <input type="range" min="0" max="100" value="${hojePct}" data-id="${c.id}" />
      </div>
      <span class="valor"></span>`;
    const barra = linha.querySelector('input');
    const valor = linha.querySelector('.valor');
    const mostrar = () => { valor.textContent = `${barra.value}%`; valor.title = formatarValor(c, Number(barra.value)); };
    barra.addEventListener('input', mostrar);
    barra.dataset.hoje = hojePct;
    mostrar();
    lista.appendChild(linha);
  }

  const resetar = document.getElementById('botao-resetar');
  if (resetar) {
    resetar.addEventListener('click', () => {
      lista.querySelectorAll('input').forEach((b) => {
        b.value = b.dataset.hoje;
        b.dispatchEvent(new Event('input'));
      });
    });
  }

  const aplicar = document.getElementById('botao-aplicar');
  if (aplicar) {
    aplicar.addEventListener('click', () => {
      lista.querySelectorAll('input').forEach((b) => { niveisEscolhidos[b.dataset.id] = Number(b.value); });
      document.getElementById('janela-compostos').hidden = true;
      const aplicar = () => { if (typeof aplicarNiveis === 'function') aplicarNiveis(niveisEscolhidos); };
      if (typeof iniciarMatrix === 'function') iniciarMatrix(aplicar); else aplicar();
    });
  }
}

// Aplica um conjunto de níveis (% por composto; null = "hoje") e um ano, com o efeito
// Matrix no meio. Reiniciar (menu Mundo) e os cenários prontos passam por aqui.
function aplicarCenario(niveis, ano) {
  const lista = document.getElementById('lista-compostos');
  const barraAno = document.getElementById('ano');
  const trocar = () => {
    if (lista) lista.querySelectorAll('input').forEach((b) => {
      b.value = niveis && niveis[b.dataset.id] !== undefined ? niveis[b.dataset.id] : b.dataset.hoje;
      b.dispatchEvent(new Event('input'));
      niveisEscolhidos[b.dataset.id] = Number(b.value);
    });
    if (barraAno) { barraAno.value = ano; barraAno.dispatchEvent(new Event('input')); }
    if (typeof aplicarNiveis === 'function') aplicarNiveis(niveisEscolhidos);
    if (typeof definirAno === 'function') definirAno(ano);
  };
  document.querySelectorAll('.janela-mac').forEach((j) => { j.hidden = true; });
  if (typeof iniciarMatrix === 'function') iniciarMatrix(trocar); else trocar();
}

function reiniciarTudo() {
  aplicarCenario(null, 2026);
}

function montarCenarios() {
  const alvo = document.getElementById('lista-cenarios');
  if (!alvo || typeof CENARIOS === 'undefined') return;
  for (const c of CENARIOS) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.textContent = c.nome;
    b.addEventListener('click', () => { fecharMenus(); aplicarCenario(c.niveis, c.ano); });
    li.appendChild(b);
    alvo.parentNode.insertBefore(li, alvo);
  }
  alvo.remove();
}

function montarJanelaSobre() {
  const abas = document.getElementById('abas-sobre');
  const texto = document.getElementById('texto-sobre');
  if (!abas || !texto || typeof SOBRE === 'undefined') return;
  const mostrar = (c) => {
    const t = SOBRE[c.id];
    abas.querySelectorAll('button').forEach((b) => b.classList.toggle('ativo', b.dataset.id === c.id));
    texto.innerHTML = `
      <h3>${c.nome}</h3>
      <h4>O que é</h4><p>${t.oQueE}</p>
      <h4>De onde vem</h4><p>${t.deOndeVem}</p>
      <h4>O que faz no planeta</h4><p>${t.oQueFaz}</p>
      <h4>O dado da barra</h4><p>${t.dado}</p>
      <p class="fonte">Fonte: ${t.fonte}</p>`;
  };
  for (const c of COMPOSTOS) {
    if (!SOBRE[c.id]) continue;
    const b = document.createElement('button');
    b.textContent = c.nome;
    b.dataset.id = c.id;
    b.addEventListener('click', () => mostrar(c));
    abas.appendChild(b);
  }
  mostrar(COMPOSTOS[0]);
}

function montarListaFontes() {
  const lista = document.getElementById('lista-fontes');
  if (!lista || typeof FONTES === 'undefined') return;
  for (const f of FONTES) {
    const li = document.createElement('li');
    li.innerHTML = `<a href="${f.url}" target="_blank" rel="noopener">${f.nome}</a>`;
    lista.appendChild(li);
  }
}

// ---- menus que descem (Arquivo, Editar, Mundo, ...) ----
function fecharMenus() {
  document.querySelectorAll('.menu-drop').forEach((m) => { m.hidden = true; });
  document.querySelectorAll('[data-dropdown]').forEach((b) => b.classList.remove('ativo'));
}

function ligarMenus() {
  document.querySelectorAll('[data-dropdown]').forEach((botao) => {
    botao.addEventListener('click', (e) => {
      e.stopPropagation();
      const menu = botao.nextElementSibling;
      const abrir = menu.hidden;
      fecharMenus();
      if (abrir) { menu.hidden = false; botao.classList.add('ativo'); }
    });
  });
  document.addEventListener('click', fecharMenus);

  const acoes = {
    'abrir-app': () => abrirApp(),
    'abrir-leiame': () => abrirJanela('janela-leiame'),
    'abrir-quiz': () => { montarQuiz(); abrirJanela('janela-quiz'); },
    'esvaziar-lixeira': () => abrirJanela('janela-lixeira'),
    'desligar': () => desligar(),
    'reiniciar-mac': () => reiniciarMac(),
    'reiniciar': () => reiniciarTudo(),
    'girar': () => { cam.autoGiro = !cam.autoGiro; return cam.autoGiro; },
    'sepia': () => document.body.classList.toggle('sepia'),
    'imersivo': alternarImersivo,
    'crt': () => !document.body.classList.toggle('sem-crt'),
    'tela-cheia': alternarTelaCheia,
  };
  document.querySelectorAll('[data-acao]').forEach((botao) => {
    botao.addEventListener('click', (e) => {
      e.stopPropagation();
      fecharMenus();
      const resultado = acoes[botao.dataset.acao] && acoes[botao.dataset.acao]();
      if (botao.dataset.alterna) atualizarMarcas(botao.dataset.alterna, resultado);
    });
  });
  atualizarMarcas('crt', true);
}

// Itens liga/desliga mostram ✓; o mesmo item pode existir em mais de um menu.
function atualizarMarcas(nome, ligado) {
  document.querySelectorAll(`[data-alterna="${nome}"]`).forEach((b) => b.classList.toggle('ligado', !!ligado));
}

// Tela cheia com fallback webkit (Safari mais antigo). Devolve se ficou ligada.
function alternarTelaCheia() {
  const el = document.documentElement;
  const ativo = document.fullscreenElement || document.webkitFullscreenElement;
  if (ativo) {
    (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
    return false;
  }
  const pedir = el.requestFullscreen || el.webkitRequestFullscreen;
  if (pedir) pedir.call(el);
  return !!pedir;
}
document.addEventListener('fullscreenchange', () => atualizarMarcas('tela-cheia', !!document.fullscreenElement));
document.addEventListener('webkitfullscreenchange', () => atualizarMarcas('tela-cheia', !!document.webkitFullscreenElement));

// ---- Quiz "Qual é o seu mundo?" (puro HTML, nada no p5) ----
function montarQuiz() {
  const caixa = document.getElementById('quiz-conteudo');
  if (!caixa || typeof QUIZ === 'undefined') return;
  const porId = Object.fromEntries(COMPOSTOS.map((c) => [c.id, c]));
  const respostas = {};

  const inicio = () => {
    caixa.innerHTML = `
      <p class="pergunta">Se todo mundo vivesse como você, como estaria o planeta em 2100?</p>
      <p>${QUIZ.length} perguntas rápidas. Cada resposta mexe numa das barras do Nostradamus a partir de hoje. No fim você vê o seu mundo.</p>
      <div class="rodape"><span></span><button class="botao-mac" id="quiz-comecar">Começar</button></div>`;
    caixa.querySelector('#quiz-comecar').addEventListener('click', () => pergunta(0));
  };

  // Ordem das respostas embaralhada a cada pergunta: a mais sustentável não pode estar
  // sempre em cima, senão a pessoa responde no automático.
  const embaralhar = (lista) => {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  const pergunta = (i) => {
    const q = QUIZ[i];
    const opcoes = embaralhar(q.opcoes);
    caixa.innerHTML = `
      <div class="progresso">${i + 1} / ${QUIZ.length} · ${porId[q.composto].nome}</div>
      <p class="pergunta">${q.pergunta}</p>
      <div class="opcoes">${opcoes.map((o, k) => `<button data-k="${k}">${o.texto}</button>`).join('')}</div>`;
    caixa.querySelectorAll('.opcoes button').forEach((b) => b.addEventListener('click', () => {
      respostas[q.composto] = opcoes[Number(b.dataset.k)].delta;
      if (i + 1 < QUIZ.length) pergunta(i + 1); else resultado();
    }));
  };

  const resultado = () => {
    const niveis = {};
    const linhas = COMPOSTOS.map((c) => {
      const hojePct = porcentagemDe(c, c.hoje);
      const pct = Math.max(0, Math.min(100, hojePct + (respostas[c.id] || 0)));
      niveis[c.id] = pct;
      const dif = pct - hojePct;
      const classe = dif < 0 ? 'melhor' : dif > 0 ? 'pior' : '';
      const seta = dif < 0 ? '▼' : dif > 0 ? '▲' : '=';
      return `<tr><td>${c.nome}</td><td class="num">${hojePct}% → <b class="${classe}">${pct}%</b> ${seta}</td></tr>`;
    }).join('');
    const soma = Object.values(respostas).reduce((a, b) => a + b, 0);
    const frase = soma < -50 ? 'Seu mundo em 2100 é mais limpo que o de hoje.'
      : soma > 50 ? 'Seu mundo em 2100 está bem pior que o de hoje.'
      : 'Seu mundo em 2100 fica parecido com o de hoje — e o de hoje já está pedindo ajuda.';
    caixa.innerHTML = `
      <p class="pergunta">${frase}</p>
      <p class="resultado">Barras a partir de hoje, pelas suas respostas:</p>
      <table>${linhas}</table>
      <div class="rodape">
        <button class="botao-mac secundario" id="quiz-refazer">Refazer</button>
        <button class="botao-mac" id="quiz-ver">Ver meu mundo em 2100</button>
      </div>`;
    caixa.querySelector('#quiz-refazer').addEventListener('click', inicio);
    caixa.querySelector('#quiz-ver').addEventListener('click', () => {
      abrirApp();
      document.getElementById('janela-ajuda').hidden = true;
      aplicarCenario(niveis, 2100);
    });
  };

  inicio();
}

// ---- modo imersivo (Visualizar > Esconder barras) ----
// As barras saem da tela; encostar o mouse na borda de cima ou de baixo traz a barra de
// volta. Com um menu aberto a barra fica, senão o dropdown sumiria debaixo do mouse.
const IMERSIVO = { borda: 28, soltar: 64 }; // zona de chamada generosa: a barra aparece antes de o mouse bater na borda
let imersivoTimer = null;

function alternarImersivo() {
  const ligado = document.body.classList.toggle('imersivo');
  // ao ligar, mostra as duas por um instante para a pessoa ver para onde foram
  document.body.classList.toggle('mostra-topo', ligado);
  document.body.classList.toggle('mostra-baixo', ligado);
  clearTimeout(imersivoTimer);
  if (ligado) imersivoTimer = setTimeout(() => document.body.classList.remove('mostra-topo', 'mostra-baixo'), 1400);
  return ligado;
}

document.addEventListener('mousemove', (e) => {
  const b = document.body;
  if (!b.classList.contains('imersivo')) return;
  const menuAberto = !!document.querySelector('.menu-drop:not([hidden])');
  const y = e.clientY, h = window.innerHeight;
  if (y <= IMERSIVO.borda) b.classList.add('mostra-topo');
  else if (y > IMERSIVO.soltar && !menuAberto) b.classList.remove('mostra-topo');
  if (y >= h - IMERSIVO.borda) b.classList.add('mostra-baixo');
  else if (y < h - IMERSIVO.soltar) b.classList.remove('mostra-baixo');
});
