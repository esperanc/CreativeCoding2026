// =============================================================================
//  DE COSTAS
//  Um labirinto em primeira pessoa, num espaço liminar, que não obedece à
//  geometria e muda quando você não está olhando. O labirinto tem QUATRO
//  dimensões; você vê e anda numa fatia 3D dele, e pode girar essa fatia.
//  Projeto final.
// =============================================================================
//
//  O LABIRINTO EM QUATRO DIMENSÕES
//  O labirinto é uma grade de células em x, z e w (a quarta dimensão), todas do
//  mesmo tamanho e com o mesmo número em cada direção (6 × 6 × 6 no primeiro
//  nível). As paredes são caixas 4D em três orientações: as que separam
//  vizinhas em x, em z e em w. Você nunca vê o 4D inteiro, só uma FATIA 3D:
//  a vertical mais duas das três direções do "chão" 4D. São três orientações,
//  escolhidas com as teclas 1, 2 e 3:
//    1. x–z: o labirinto "normal";
//    2. w–z: a direção da frente (x) vira w;
//    3. x–w: a direção do lado (z) vira w.
//  Cada uma mostra um labirinto inteiro diferente, ocupando o mesmo lugar. Ao
//  trocar, a fatia gira até a nova orientação (a ideia de Miegakure e 4D
//  Miner): no meio do giro os corredores esticam e se fundem. Andar é sempre
//  na fatia: na orientação 2, ir em frente é ir pela quarta dimensão; na 3, ir
//  para o lado.
//  A aparência de cada superfície depende só do ponto 4D em que ela está: as
//  paredes de w são o papel de parede de cabeça para baixo, num tom frio, e o
//  carpete e o forro são padrões sólidos em (x, z, w), com as juntas do forro na
//  grade 4D. O mesmo lugar tem sempre a mesma cara, em qualquer orientação.
//
//  A MATEMÁTICA DA FATIA
//  Na tela, a fatia tem dois eixos horizontais, s e t. Na orientação 2, s gira
//  de x para w: s = x cos θ + w sen θ. Na 3, t gira de z para w:
//  t = z cos φ + w sen φ. A fatia de uma caixa 4D é sempre um retângulo em
//  (s, t): numa direção ele vem direto da caixa; na outra é o intervalo em que
//  a reta inclinada fica dentro do retângulo da caixa (o "método das placas", o
//  mesmo de raio contra caixa). O mundo é desenhado nas coordenadas (s, y, t).
//  Andar muda s e t, mas não o plano da fatia: ela só é recalculada quando
//  gira, quando uma porta muda ou quando você anda mais de uma célula.
//
//  O LABIRINTO SEMPRE TEM SAÍDA
//  Primeiro ele é cavado como uma ÁRVORE (busca em profundidade a partir da
//  entrada, com seis vizinhas por célula): existe exatamente um caminho entre
//  quaisquer duas células, então existe caminho da entrada até a saída. A
//  saída é uma folha da árvore em outra camada, e fica TRANCADA EM 3D: sem
//  nenhuma passagem em x ou z, só se chega nela pela quarta dimensão (a casa
//  trancada de Miegakure). Ela continua sendo folha, então a árvore continua
//  árvore.
//
//  O QUE MUDA
//  Algumas paredes que não pertencem à árvore viram PORTAS INSTÁVEIS: ora são
//  parede, ora são passagem. Elas só trocam de estado quando estão fora da sua
//  vista (fora do campo de visão, ou fora da fatia), e só depois de você ter
//  passado perto delas. Você olha um corredor, se vira, volta a olhar: ele já
//  não é o mesmo.
//
//  O LABIRINTO É UM TORO
//  Não há borda em nenhuma direção: quem sai pelo leste entra pelo oeste, quem
//  sai pelo sul entra pelo norte, e o mesmo em w. O labirinto aparece repetido
//  em volta de si mesmo, e um corredor que atravessa a "borda" continua sem emenda.
//
//  OS PORTAIS
//  Algumas passagens comuns são portais, sem moldura nenhuma: na orientação 1,
//  o corredor continua, mas em outro lugar da mesma camada, às vezes virado
//  90° ou 180°. O que se vê pela passagem é o lugar de
//  destino, desenhado de verdade, de um ponto de vista virtual (a sua posição
//  levada para o outro lado), num framebuffer. Um plano de corte num shader
//  apaga o que fica entre esse ponto de vista e o portal de destino. Com a
//  fatia girada, o portal some: a passagem leva à vizinha de sempre.
//
//  O PORTAL ESPELHADO
//  Um dos portais é uma reflexão, não uma rotação: quem passa sai ESPELHADO, e
//  o mundo inteiro troca de mão, como numa fita de Möbius. Uma segunda
//  travessia desfaz. As placas e os bilhetes nas paredes têm texto: é pela
//  escrita ao contrário que se percebe ter virado do avesso.
// =============================================================================

// ------------------------------------------------------------- medidas ---
const CEL = 300;                 // lado de uma célula (unidades do p5), em x, z e w
const ALTURA = 300;              // pé-direito
const ESPESSURA = 24;
const NUM_PLACAS = 10;            // 2 placas de SAÍDA e 8 bilhetes (texPlacas)            // espessura das paredes
const OLHO = 160;                // altura dos olhos
const RAIO_JOGADOR = 45;
const VELOCIDADE = 420;          // unidades por segundo
let CAMPO = Math.PI / 3;         // abertura vertical da câmera (muda nas opções)
const LONGE = 20000, MUITO = 1e5; // até onde a fatia é calculada (todas as cópias do toro); "infinito"
const RAIO_GIRO = 4 * CEL;       // durante o giro, só se monta o que está a até 4 células
const GIRO = 2;                  // radianos por segundo, girando a fatia

// ------------------------------------------------------------ o estado ---
let COLS, LINS, NW;              // células em x, z e w (w do mesmo tamanho que x e z)
let parede, arvore;              // parede.L[i][j][l]: parede a leste de (i, j, l); .S ao sul; .W "acima" em w. 1 = parede
let instaveis = [], porChave = new Map();   // portas instáveis: { tipo: 'L' | 'S', i, j, l, aberta, vistaPerto, desde, caixa }
let caixas4 = [], versaoMundo = 0, versaoNivel = 0;   // as paredes como caixas 4D; mudam a cada porta que muda / a cada nível
let placas = [], lampadas = [];  // placas nas paredes, luminárias no forro
let bocas = [];                  // as pontas dos portais (cada uma sabe para onde leva)
let saloes = [];                 // os salões: { tipo: 'pilares' | 'poco', o, k, a0, b0, ws, wt } (ver criarSalao)
let espelhado = false;
let saida, entrada;
let nivel = 1;
let jogador = { x: 0, z: 0, w: 0, teta: 0, fi: 0, alvo: 1, vindo: 1, yaw: 0, pitch: 0 };
let travado = false, arrastando = false;
let andou = false, dicaSome = -1;
let mapaVisivel = 0;             // 0: sem mapa; 1: o mapa da fatia; 2: o mapa 3D; 3: os dois lado a lado
let mapa3D = null;
let rastro = new Set();          // as células por onde o jogador já passou (no mapa 3D)
let liberadas = 2;               // quantas orientações o nível libera (a 3 vem no nível 3)
let dicaLigada = false;          // H: o caminho até a saída e o próximo passo
let aviso = { texto: '', ate: 0 };               // o canvas WEBGL do mapa 3D (criado na primeira vez)
let relogio = 0;
let ui = {};
let quadros = [], sombraCorte, sombraPortal;   // os framebuffers dos portais e os dois shaders

// ===================================================== gerar o labirinto ===

function cubo(a, b, c, v) { return Array.from({ length: a }, () => Array.from({ length: b }, () => new Array(c).fill(v))); }
const md = (a, n) => ((a % n) + n) % n;                  // o resto que dá a volta: o toro
const LARG = () => COLS * CEL, PROF = () => LINS * CEL, FUND = () => NW * CEL;
const chave = (tipo, i, j, l) => tipo + ',' + i + ',' + j + ',' + l;
const mesma = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

// As passagens de uma célula: [tipo da parede, i, j, l da parede, célula do outro lado].
// x, z e w dão a volta: o labirinto é um toro nas três direções.
function passagens(i, j, l) {
  const p = [['L', i, j, l, [md(i + 1, COLS), j, l]], ['L', md(i - 1, COLS), j, l, [md(i - 1, COLS), j, l]],
             ['S', i, j, l, [i, md(j + 1, LINS), l]], ['S', i, md(j - 1, LINS), l, [i, md(j - 1, LINS), l]]];
  p.push(['W', i, j, l, [i, j, md(l + 1, NW)]], ['W', i, j, md(l - 1, NW), [i, j, md(l - 1, NW)]]);
  return p;
}
// vizinhas ligadas; só pela árvore, ou pelo estado atual das paredes
function vizinhosAbertos(i, j, l, soArvore) {
  return passagens(i, j, l).filter(([t, a, b, c]) => soArvore ? arvore[t][a][b][c] === 1 : parede[t][a][b][c] === 0).map(p => p[4]);
}
// a distância de cada célula até o (pela árvore; ou, com reais, pelas passagens
// abertas de agora, contando as portas instáveis como fechadas)
function distancias(o, reais = false) {
  const d = cubo(COLS, LINS, NW, -1), fila = [o];
  d[o[0]][o[1]][o[2]] = 0;
  while (fila.length) {
    const [i, j, l] = fila.shift();
    for (const [a, b, c] of vizinhosFirmes(i, j, l, reais)) if (d[a][b][c] < 0) { d[a][b][c] = d[i][j][l] + 1; fila.push([a, b, c]); }
  }
  return d;
}
function vizinhosFirmes(i, j, l, reais) {
  if (!reais) return vizinhosAbertos(i, j, l, true);
  return passagens(i, j, l).filter(([t, a, b, c]) => parede[t][a][b][c] === 0 && !ehInstavel(t, a, b, c)).map(p => p[4]);
}

// a progressão: [células em x, em z, em w, distância pedida da saída]; depois
// do nível 4, cada eixo cresce 2 por nível e a saída é a mais longe possível
const PROGRESSAO = [[4, 4, 2, 8], [6, 6, 2, 12], [6, 6, 4, 16], [6, 6, 6, Infinity]];
function gerarLabirinto() {
  // os primeiros níveis são pequenos e com a saída perto; depois o labirinto
  // cresce e a saída vai para a célula mais distante. (Os tamanhos são pares:
  // assim o papel de parede e o carpete continuam sem emenda ao dar a volta.)
  const [c, li, nw, distSaida] = PROGRESSAO[Math.min(nivel, PROGRESSAO.length) - 1];
  const cresce = Math.max(0, nivel - PROGRESSAO.length) * 2;
  COLS = c + cresce; LINS = li + cresce; NW = nw + cresce;
  entrada = [0, 0, 0];
  // Nos labirintos pequenos, às vezes nenhum beco fica perto da distância
  // pedida. Então a árvore é gerada até 40 vezes, e fica a que tiver a saída mais
  // perto dela (a primeira com erro de até 2 células já serve).
  let guardada = null;
  for (let tentativa = 0; tentativa < 40 || !guardada; tentativa++) {
    const r = gerarArvoreESaida(distSaida);
    if (!r) continue;
    if (!guardada || r.nota < guardada.nota) guardada = r;
    if (r.nota <= 2) break;
  }
  ({ parede, arvore, saida } = guardada);
  const [si, sj, sl] = saida;
  const daSaida = new Set(passagens(si, sj, sl).map(([t, a, b, c]) => chave(t, a, b, c)));
  continuarLabirinto(daSaida);
}

// uma árvore nova e a melhor saída nela; devolve tudo e a nota (o erro na distância)
function gerarArvoreESaida(distSaida) {
  parede = { L: cubo(COLS, LINS, NW, 1), S: cubo(COLS, LINS, NW, 1), W: cubo(COLS, LINS, NW, 1) };
  arvore = { L: cubo(COLS, LINS, NW, 0), S: cubo(COLS, LINS, NW, 0), W: cubo(COLS, LINS, NW, 0) };

  // a árvore: busca em profundidade com pilha, a partir da entrada; as seis
  // direções têm o mesmo peso
  const vis = cubo(COLS, LINS, NW, false), pilha = [entrada];
  vis[0][0][0] = true;
  while (pilha.length) {
    const [i, j, l] = pilha[pilha.length - 1];
    const op = passagens(i, j, l).filter(p => !vis[p[4][0]][p[4][1]][p[4][2]]);
    if (!op.length) { pilha.pop(); continue; }
    const peso = () => 1;
    let r = Math.random() * op.reduce((s, p) => s + peso(p), 0), esc = op[op.length - 1];
    for (const p of op) { r -= peso(p); if (r < 0) { esc = p; break; } }
    const [t, a, b, c, para] = esc;
    parede[t][a][b][c] = 0; arvore[t][a][b][c] = 1;
    vis[para[0]][para[1]][para[2]] = true;
    pilha.push(para);
  }

  // A saída: uma folha da árvore, TRANCADA EM 3D (a única ligação dela é em w).
  // Se a ligação de uma folha é em x ou z, ela é trocada por uma em w, para uma
  // das duas células vizinhas em w; a folha continua folha, e a árvore continua
  // árvore. A distância da saída à entrada depende dessa nova ligação, então
  // cada folha é avaliada com cada vizinha em w possível, e fica a combinação
  // mais perto da distância pedida pelo nível (a partir do nível 4, a mais longe).
  const d = distancias(entrada);
  let melhor = null;
  const avaliar = (camadaDiferente) => {
    for (let i = 0; i < COLS; i++) for (let j = 0; j < LINS; j++) for (let l = 0; l < NW; l++) {
      if ((camadaDiferente && l === entrada[2]) || mesma([i, j, l], entrada) || vizinhosAbertos(i, j, l, true).length !== 1) continue;
      const lig = passagens(i, j, l).find(([t, a, b, c]) => arvore[t][a][b][c] === 1);
      // as ligações possíveis em w: a que já existe, ou uma das duas paredes de w da célula
      const opcoes = lig[0] === 'W' ? [{ lig, parede: null, dist: d[i][j][l] }] :
        [l, md(l - 1, NW)].map(c => { const v = c === l ? md(l + 1, NW) : md(l - 1, NW); return { lig, parede: c, dist: d[i][j][v] + 1 }; })
          .filter(o => !mesma([i, j, o.parede === l ? md(l + 1, NW) : md(l - 1, NW)], entrada) || o.dist > 1);
      for (const o of opcoes) {
        const nota = distSaida === Infinity ? -o.dist : Math.abs(o.dist - distSaida) - (o.dist >= 3 ? 0 : -100);
        if (!melhor || nota < melhor.nota) melhor = { c: [i, j, l], ...o, nota };
      }
    }
  };
  avaliar(true);
  if (!melhor) avaliar(false);            // num labirinto muito pequeno, qualquer camada serve
  if (!melhor) return null;               // nenhum beco serve (raro, nos menores): outra árvore
  const [si, sj] = melhor.c;
  if (melhor.parede !== null) {
    const lig = melhor.lig;
    parede[lig[0]][lig[1]][lig[2]][lig[3]] = 1; arvore[lig[0]][lig[1]][lig[2]][lig[3]] = 0;
    parede.W[si][sj][melhor.parede] = 0; arvore.W[si][sj][melhor.parede] = 1;
  }
  return { parede, arvore, saida: melhor.c, nota: distSaida === Infinity ? 0 : Math.abs(melhor.dist - distSaida) };
}

// o resto do nível: atalhos em w, portas instáveis, caixas, portais, decoração, jogador
// ABRIR O LABIRINTO. A árvore sozinha é um labirinto "perfeito": um só caminho
// entre duas células, corredores de uma célula e muitos becos. Para o espaço
// ficar liminar (amplo, repetitivo, com salas) e a navegação mais agradável,
// sem deixar de ser um labirinto, depois da árvore:
//   1. SALAS: retângulos de 2×2 a 4×4 células numa camada (de qualquer uma das
//      três orientações), sem as paredes de dentro;
//   2. BECOS: a maioria dos becos sem saída ganha uma segunda passagem (o
//      "trançado" de labirintos), para não se ficar preso;
//   3. LAÇOS: uma parte das paredes que sobraram vira passagem, para haver mais
//      de uma rota entre dois pontos.
// A célula da saída fica intocada: ela continua trancada em 3D, alcançável só
// pela quarta dimensão. Os números (ABERTURA) valem para todos os níveis; como
// os maiores têm mais células, eles ganham mais salas.
const ABERTURA = { salasPorCelula: 1 / 16, becos: 0.75, lacosXZ: 0.13, lacosW: 0.06 };
function abrirLabirinto(daSaida) {
  const N = tamanhos(), [si, sj, sl] = saida;
  const naSaida = (i, j, l) => i === si && j === sj && l === sl;
  const pode = (t, i, j, l) => !daSaida.has(chave(t, i, j, l));
  const abrir = (t, i, j, l) => { if (pode(t, i, j, l)) parede[t][i][j][l] = 0; };
  // 1. as salas
  const nSalas = Math.max(1, Math.round(COLS * LINS * NW * ABERTURA.salasPorCelula));
  const ocupadas = new Set();          // as células já em alguma sala, por camada (salas não se sobrepõem)
  // 0. os SALÕES, antes das salas: um salão de pilares (a partir do nível 3, dois)
  // e, a partir do nível 3, um poço (ver criarSalao)
  saloes = [];
  const nOri = nivel >= 3 ? 3 : 2;
  // (o poço só na orientação 1; os outros em qualquer orientação liberada)
  // (nos níveis 1 e 2, com w de 2 células, os salões só cabem na orientação 1,
  // a mesma dos portais: um salão só, para sobrar lugar para eles)
  const um = ['pilares', 'cubiculos', 'escuro'][Math.floor(Math.random() * 3)];
  const lista = nivel >= 3 ? ['poco', 'piscina', 'pilares', 'cubiculos', 'escuro'] : nivel === 2 ? [um] : ['pilares'];
  for (const tipo of lista)
    for (let tent = 0; tent < 12; tent++)
      if (criarSalao(tipo, tipo === 'poco' ? 1 : nivel >= 3 ? 2 + Math.floor(Math.random() * 2) : 1, N, naSaida, ocupadas, abrir)) break;
  for (let k = 0, tent = 0; k < nSalas && tent < nSalas * 8; tent++) {
    const o = 1 + Math.floor(Math.random() * 3), [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o];
    // um lado de até 4 células, e menor que o eixo (senão a sala dá a volta no toro)
    const lado = e => Math.min(N[e] - (N[e] > 2 ? 1 : 0), 2 + Math.floor(Math.random() * 3));
    const ws = lado(es), wt = lado(et), c0 = [0, 1, 2].map(e => Math.floor(Math.random() * N[e]));
    const cel = (a, b) => { const c = c0.slice(); c[es] = md(c0[es] + a, N[es]); c[et] = md(c0[et] + b, N[et]); return c; };
    // (uma célula de folga em volta, para sobrar parede entre duas salas)
    let livre = true;
    for (let a = -1; a <= ws && livre; a++) for (let b = -1; b <= wt; b++) {
      const c = cel(a, b), dentro = a >= 0 && a < ws && b >= 0 && b < wt;
      if ((dentro && naSaida(...c)) || ocupadas.has(o + ':' + c.join(','))) { livre = false; break; }
    }
    if (!livre) continue;
    k++;
    for (let a = 0; a < ws; a++) for (let b = 0; b < wt; b++) ocupadas.add(o + ':' + cel(a, b).join(','));
    for (let a = 0; a < ws; a++) for (let b = 0; b < wt; b++) {
      const c = cel(a, b);
      if (a < ws - 1) abrir(TIPO_DO_EIXO[es], ...c);      // a parede do lado +s, entre (a, b) e (a+1, b)
      if (b < wt - 1) abrir(TIPO_DO_EIXO[et], ...c);
    }
  }
  // 2. os becos: uma segunda passagem, de preferência em x ou z
  for (let i = 0; i < COLS; i++) for (let j = 0; j < LINS; j++) for (let l = 0; l < NW; l++) {
    if (naSaida(i, j, l) || vizinhosAbertos(i, j, l, false).length !== 1 || Math.random() > ABERTURA.becos) continue;
    const op = passagens(i, j, l).filter(([t, a, b, c, para]) => parede[t][a][b][c] && pode(t, a, b, c) && !naSaida(...para));
    const xz = op.filter(p => p[0] !== 'W'), lista = xz.length ? xz : op;
    if (lista.length) { const [t, a, b, c] = lista[Math.floor(Math.random() * lista.length)]; parede[t][a][b][c] = 0; }
  }
  // 3. os laços
  for (let i = 0; i < COLS; i++) for (let j = 0; j < LINS; j++) for (let l = 0; l < NW; l++) for (const t of ['L', 'S', 'W'])
    if (parede[t][i][j][l] && Math.random() < (t === 'W' ? ABERTURA.lacosW : ABERTURA.lacosXZ)) abrir(t, i, j, l);
  // 4. o corredor comprido (depois dos laços, porque fecha paredes dos lados)
  // (do nível 3 em diante, os salões e o corredor ficam nas orientações 2 e 3,
  // e a 1, a dos portais, fica com o poço e as salas)
  if (nivel >= 3) for (let tent = 0; tent < 20; tent++) if (criarCorredor(2 + Math.floor(Math.random() * 2), N, naSaida, ocupadas, abrir)) break;
}
// O CORREDOR COMPRIDO: uma fileira inteira de uma camada, de ponta a ponta do
// eixo (que dá a volta no toro: ele não termina), sem paredes no caminho, com
// uma luminária em cada célula, todas em fila. Os lados são fechados onde a
// parede não é da árvore (assim o labirinto continua ligado), em 85% das vezes:
// sobram poucas aberturas.
function criarCorredor(o, N, naSaida, ocupadas, abrir) {
  const [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o];
  if (N[es] < 4) return false;
  const c0 = [0, 1, 2].map(e => Math.floor(Math.random() * N[e]));
  const cel = (a, db = 0) => { const c = c0.slice(); c[es] = md(a, N[es]); c[et] = md(c0[et] + db, N[et]); return c; };
  for (let a = 0; a < N[es]; a++) { const c = cel(a); if (naSaida(...c) || ocupadas.has(o + ':' + c.join(','))) return false; }
  const Te = TIPO_DO_EIXO[es], Tt = TIPO_DO_EIXO[et];
  for (let a = 0; a < N[es]; a++) {
    const c = cel(a);
    ocupadas.add(o + ':' + c.join(','));
    abrir(Te, ...c);
    for (const lado of [cel(a), cel(a, -1)]) {           // as paredes dos dois lados (a de +t desta célula e a de +t da de trás)
      const [i, j, l] = lado;
      if (!parede[Tt][i][j][l] && !arvore[Tt][i][j][l] && Math.random() < 0.85 && !naSaida(...cel(a, 1)) && !naSaida(...cel(a, -1))) parede[Tt][i][j][l] = 1;
    }
  }
  saloes.push({ tipo: 'corredor', o, k: c0[eh], a0: 0, b0: c0[et], ws: N[es], wt: 1 });
  return true;
}

// Um SALÃO: um retângulo grande de uma camada, sem as paredes de dentro, com uma
// célula de folga em volta (como as salas). Os de pilares têm uma coluna em cada
// quina de dentro da grade, como as salas clássicas dos Backrooms. O POÇO tem no
// meio um buraco no chão e no forro (as células de dentro, menos 1,05 célula de
// cada lado), com mureta e guarda-corpo, e por ele se veem os andares de baixo e
// o de cima: o mesmo labirinto, repetido em altura (ver desenharAndares).
// Os pilares e o buraco só existem na camada do salão (as camadas são
// labirintos separados); quem chega a eles por outra orientação é empurrado para
// fora no fim do giro. O poço só aparece com as três orientações liberadas
// (nível 3 em diante): assim toda passagem que o buraco tapa nesta camada
// continua visível em outra orientação, e o labirinto continua com solução.
const LAJE = 60;                          // a espessura da laje entre dois andares
const NIVEL_AGUA = 16;                    // a altura da água nas piscinas
const ANDAR = () => ALTURA + LAJE;        // a distância de um andar ao outro
function criarSalao(tipo, o, N, naSaida, ocupadas, abrir) {
  const [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o];
  // (4 × 4 num eixo de 6 ou mais; 3 × 3 num de 4, e nos níveis 1 e 2, para sobrar
  // lugar para os portais)
  const lado = e => N[e] >= 6 && nivel >= 3 ? 4 : N[e] >= 4 ? 3 : 0;
  const ws = lado(es), wt = lado(et);
  if (!ws || !wt) return false;
  for (let tent = 0; tent < 60; tent++) {
    const c0 = [0, 1, 2].map(e => Math.floor(Math.random() * N[e]));
    const cel = (a, b) => { const c = c0.slice(); c[es] = md(c0[es] + a, N[es]); c[et] = md(c0[et] + b, N[et]); return c; };
    let livre = true;
    for (let a = -1; a <= ws && livre; a++) for (let b = -1; b <= wt; b++) {
      const c = cel(a, b), dentro = a >= 0 && a < ws && b >= 0 && b < wt;
      const buraco = tipo === 'poco' && a >= 1 && a <= ws - 2 && b >= 1 && b <= wt - 2;
      if ((dentro && naSaida(...c)) || (buraco && mesma(c, entrada)) || ocupadas.has(o + ':' + c.join(','))) { livre = false; break; }
    }
    if (!livre) continue;
    for (let a = 0; a < ws; a++) for (let b = 0; b < wt; b++) {
      const c = cel(a, b);
      ocupadas.add(o + ':' + c.join(','));
      if (a < ws - 1) abrir(TIPO_DO_EIXO[es], ...c);
      if (b < wt - 1) abrir(TIPO_DO_EIXO[et], ...c);
    }
    saloes.push({ tipo, o, k: c0[eh], a0: c0[es], b0: c0[et], ws, wt });
    return true;
  }
  return false;
}
// o buraco de um poço, em coordenadas da camada
function buracoDoPoco(sl) {
  const m = 1.05 * CEL;
  return { s0: sl.a0 * CEL + m, s1: (sl.a0 + sl.ws) * CEL - m, t0: sl.b0 * CEL + m, t1: (sl.b0 + sl.wt) * CEL - m };
}
// a célula (a, b) da camada está no buraco de algum poço dela?
function noBuraco(t, a, b) {
  return t.saloes.some(sl => sl.tipo === 'poco' && md(a - sl.a0, t.ns) >= 1 && md(a - sl.a0, t.ns) <= sl.ws - 2 && md(b - sl.b0, t.nt) >= 1 && md(b - sl.b0, t.nt) <= sl.wt - 2);
}
// o tipo do salão em que o jogador está (parado numa orientação), ou null
function salaoDoJogador() {
  const oP = +Object.keys(ORIENTACOES).find(o => ORIENTACOES[o][0] === jogador.teta && ORIENTACOES[o][1] === jogador.fi) || 0;
  if (!oP) return null;
  const t = temaDaCamada(oP, camadaNaOrientacao(oP, jogador.x, jogador.z, jogador.w)), [es, et] = EIXOS_TELA[oP], P = [jogador.x, jogador.z, jogador.w];
  const sl = salaoDaCelula(t, Math.floor(md(P[es], t.ns * CEL) / CEL), Math.floor(md(P[et], t.nt * CEL) / CEL));
  return sl ? sl.tipo : null;
}
function salaoDaCelula(t, a, b) { return t.saloes.find(sl => md(a - sl.a0, t.ns) < sl.ws && md(b - sl.b0, t.nt) < sl.wt) || null; }
function noSalao(t, a, b) { return !!salaoDaCelula(t, a, b); }
// o retângulo de um salão, em coordenadas da camada
function retanguloDoSalao(sl) { return { s0: sl.a0 * CEL, s1: (sl.a0 + sl.ws) * CEL, t0: sl.b0 * CEL, t1: (sl.b0 + sl.wt) * CEL }; }
// Os móveis dos cubículos, em coordenadas da camada: em cada quina de dentro da
// grade, um grupo de quatro baias (uma cruz de divisórias de 140 de altura, que
// se vê por cima), cada uma com a sua mesa e, quase sempre, uma cadeira. Entre os
// grupos sobram corredores de 150 nas linhas do meio das células: dá para
// atravessar o salão em linha reta de célula a célula.
function moveisDoSalao(sl) {
  const out = [];
  if (sl.tipo !== 'cubiculos') return out;
  let sem = (sl.a0 * 73856093) ^ (sl.b0 * 19349663) ^ (sl.k * 83492791);
  const r = () => ((sem = (sem * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const add = (m, s0, s1, t0, t1, y0, y1, solido) => out.push({ m, s0: Math.min(s0, s1), s1: Math.max(s0, s1), z0: Math.min(t0, t1), z1: Math.max(t0, t1), y0, y1, solido });
  for (let i = 1; i < sl.ws; i++) for (let j = 1; j < sl.wt; j++) {
    const cs = (sl.a0 + i) * CEL, ct = (sl.b0 + j) * CEL;
    add('div', cs - 75, cs + 75, ct - 3, ct + 3, -140, 0, true);
    add('div', cs - 3, cs + 3, ct - 75, ct - 3, -140, 0, true); add('div', cs - 3, cs + 3, ct + 3, ct + 75, -140, 0, true);
    for (const qs of [-1, 1]) for (const qt of [-1, 1]) {
      // a mesa, encostada na divisória de t; o tampo e um gaveteiro
      add('mesa', cs + qs * 6, cs + qs * 66, ct + qt * 4, ct + qt * 34, -76, -72, false);
      add('mesa', cs + qs * 46, cs + qs * 64, ct + qt * 6, ct + qt * 32, -72, 0, true);
      add('mesa', cs + qs * 8, cs + qs * 11, ct + qt * 28, ct + qt * 32, -72, 0, false);
      if (r() < 0.8) {
        const x = cs + qs * (28 + r() * 16), z = ct + qt * (50 + r() * 14);
        add('cad', x - 11, x + 11, z - 11, z + 11, -46, -42, false);                       // o assento
        add('cad', x - 11, x + 11, z + qt * 9, z + qt * 12, -88, -46, false);              // o encosto
        add('cad', x - 2, x + 2, z - 2, z + 2, -42, -6, false);                            // a coluna
        add('cad', x - 12, x + 12, z - 2, z + 2, -6, -3, false); add('cad', x - 2, x + 2, z - 12, z + 12, -6, -3, false);
      }
    }
  }
  return out;
}
// os obstáculos dos salões da camada, em coordenadas dela: as colunas e o buraco
// (com a mureta: ninguém cai)
function obstaculosDosSaloes(t) {
  const out = [], P = 28;
  for (const sl of t.saloes) {
    if (sl.tipo === 'pilares') {
      for (let i = 1; i < sl.ws; i++) for (let j = 1; j < sl.wt; j++) {
        const cs = (sl.a0 + i) * CEL, ct = (sl.b0 + j) * CEL;
        out.push({ s0: cs - P, s1: cs + P, z0: ct - P, z1: ct + P, tipo: 'x', inst: false, pilar: true });
      }
    } else if (sl.tipo === 'poco') {
      const b = buracoDoPoco(sl);
      out.push({ s0: b.s0 - 6, s1: b.s1 + 6, z0: b.t0 - 6, z1: b.t1 + 6, tipo: 'poco', inst: false });
    } else if (sl.tipo === 'cubiculos') {
      for (const m of moveisDoSalao(sl)) if (m.solido) out.push({ s0: m.s0, s1: m.s1, z0: m.z0, z1: m.z1, tipo: 'baixa', inst: false, pilar: true });
    }
  }
  return out;
}

function continuarLabirinto(daSaida) {

  abrirLabirinto(daSaida);

  // as portas instáveis: entre as paredes que ficaram, em x e z, sorteadas (nunca as da saída)
  instaveis = [];
  for (let i = 0; i < COLS; i++) for (let j = 0; j < LINS; j++) for (let l = 0; l < NW; l++) for (const t of ['L', 'S'])
    if (parede[t][i][j][l] && !arvore[t][i][j][l] && !daSaida.has(chave(t, i, j, l)) && Math.random() < 0.16)
      instaveis.push({ tipo: t, i, j, l, aberta: Math.random() < 0.5, vistaPerto: false, desde: 0 });
  porChave = new Map(instaveis.map(p => [chave(p.tipo, p.i, p.j, p.l), p]));
  for (const p of instaveis) definirParede(p, p.aberta ? 0 : 1);

  espelhado = false; aplicarEspelho();
  montarCaixas();
  gerarPortais();
  decorar(); temas.clear(); sementeNivel = Math.floor(Math.random() * 1e9);

  rastro = new Set();
  liberadas = nivel >= 3 ? 3 : 2;
  // o jogador começa na entrada, olhando para uma passagem aberta em x ou z
  jogador = { x: (entrada[0] + 0.5) * CEL, z: (entrada[1] + 0.5) * CEL, w: (entrada[2] + 0.5) * CEL, teta: 0, fi: 0, alvo: 1, vindo: 1, yaw: 0, pitch: 0 };
  const v = passagens(...entrada).find(([t, a, b, c]) => t !== 'W' && parede[t][a][b][c] === 0);
  if (v) jogador.yaw = Math.atan2(md(v[4][1] - entrada[1] + 1, LINS) - 1, md(v[4][0] - entrada[0] + 1, COLS) - 1);
  inicioJogador = { ...jogador };
}

function definirParede(p, v) { parede[p.tipo][p.i][p.j][p.l] = v; }
function ehInstavel(tipo, i, j, l) { return porChave.has(chave(tipo, i, j, l)); }

// para quem olha uma placa na parede, qual direção do mundo é a "direita"
function direitaDaPlaca(tipo, lado) { return tipo === 'S' ? [lado, 0] : [0, -lado]; }
// o passo (dx, dz, dw) que leva de c para mais perto da saída, pela árvore
function proximoPasso(c, d) {
  for (const [a, b, l] of vizinhosFirmes(c[0], c[1], c[2], true))
    if (d[a][b][l] >= 0 && d[a][b][l] < d[c[0]][c[1]][c[2]]) return [md(a - c[0] + 1, COLS) - 1, md(b - c[1] + 1, LINS) - 1, l - c[2]];
  return null;
}

// A decoração. Placas de SAÍDA nas paredes apontam o caminho pela árvore — e
// uma em cada cinco mente. Onde o próximo passo é pela quarta dimensão (e a
// placa não teria para onde apontar), um bilhete. Luminárias em metade das células.
let distSaida = null;   // a distância de cada célula até a saída (para as setas das placas)
function decorar() {
  distSaida = distancias(saida, true);    // pelo labirinto aberto, não só pela árvore
  placas = []; lampadas = [];
  // placas e luminárias não são mais objetos 4D: cada camada gera as suas
}

// ============================================================== camadas ===
// Cada CAMADA (uma orientação e a célula do eixo escondido: w na 1, x na 2, z
// na 3) é tratada como um espaço próprio: as paredes vêm do labirinto 4D, mas a
// luz, as luminárias e a cara dela são geradas para ela, a partir da semente do
// nível (voltar a uma camada a mostra igual). As luminárias ficam numa grade 2D
// da própria fatia, então toda camada tem luz.
let sementeNivel = 1;
const temas = new Map();
let FORCA_LUZ = 1.25;     // a força geral das luminárias (calibrada para o brilho de antes)
let TETO_LUZ = 0.85;     // o máximo que as luminárias somam (compressão suave)
const EIXO_ESCONDIDO = { 1: 2, 2: 0, 3: 1 };          // em (x, z, w)
const tamanhos = () => [COLS, LINS, NW];
function camadaNaOrientacao(o, x, z, w) {
  const e = EIXO_ESCONDIDO[o];
  return md(Math.floor([x, z, w][e] / CEL), tamanhos()[e]);
}
// um gerador de números com semente (mulberry32), para cada camada
function rngDe(...ns) {
  let h = 2166136261 >>> 0;
  for (const n of ns) { h ^= n >>> 0; h = Math.imul(h, 16777619) >>> 0; }
  return () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// a cara de toda camada (o "nível 0"): cor da luz, luz ambiente, força,
// densidade das luminárias e chance de piscar
const AMBIENTE = { luz: [255, 246, 206], amb: [58, 54, 38], forca: 1, dens: 0.5, pisca: 0.06 };
// os eixos (s, t) de uma orientação, como índices em (x, z, w)
const EIXOS_TELA = { 1: [0, 1], 2: [2, 1], 3: [0, 2] };
function temaDaCamada(o, k) {
  const chave = o + ':' + k;
  if (temas.has(chave)) return temas.get(chave);
  const r = rngDe(sementeNivel, o, k);
  const t = { ...AMBIENTE };
  const [es, et] = EIXOS_TELA[o];
  t.ns = tamanhos()[es]; t.nt = tamanhos()[et];
  t.lampadas = [];
  t.saloes = saloes.filter(sl => sl.o === o && sl.k === k);
  // nos salões, uma luminária em cada célula (menos no buraco do poço), todas
  // no mesmo sentido: a grade regular dos escritórios grandes
  for (let a = 0; a < t.ns; a++) for (let b = 0; b < t.nt; b++) {
    const acende = r() < t.dens, eixo = r() < 0.5, pisca = r() < t.pisca, fase = r() * 100;
    if (noBuraco(t, a, b)) continue;
    const sl = salaoDaCelula(t, a, b);
    if (sl && sl.tipo === 'escuro') {
      // o salão escuro: só a luminária do meio, piscando
      if (md(a - sl.a0, t.ns) === Math.floor(sl.ws / 2) && md(b - sl.b0, t.nt) === Math.floor(sl.wt / 2)) t.lampadas.push({ a, b, eixo: true, pisca: true, forte: true, fase });
    } else if (sl) t.lampadas.push({ a, b, eixo: true, pisca: false, fase });
    else if (acende) t.lampadas.push({ a, b, eixo, pisca, fase });
  }
  // pelo menos uma luminária, para nenhuma camada ficar no escuro
  if (!t.lampadas.length) t.lampadas.push({ a: 0, b: 0, eixo: true, pisca: false, fase: 0 });
  t.img = createImage(t.ns, t.nt);
  t.img.loadPixels(); t.img.pixels.fill(0);
  for (const lp of t.lampadas) t.img.pixels.set([255, lp.eixo ? 255 : 0, 255, 255], 4 * (lp.a + lp.b * t.ns));
  t.img.updatePixels();
  gerarPlacasDaCamada(t, o, k, r);
  gerarDetalhesDaCamada(t, o, k, rngDe(sementeNivel + 7919, o, k));
  temas.set(chave, t);
  return t;
}

// As placas da camada, como num labirinto comum: nas paredes firmes da grade
// dela, de um lado ou do outro, com chance 0,14. Uma placa de SAÍDA aponta para
// onde fica o próximo passo até a saída, se ele é ao longo da parede (e erra de
// propósito 20% das vezes); senão, é um bilhete. Em coordenadas da tela: uma
// parede de normal s é como uma L, uma de normal t, como uma S.
const TIPO_DO_EIXO = ['L', 'S', 'W'];
function gerarPlacasDaCamada(t, o, k, r) {
  const [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o], N = tamanhos();
  const cel4 = (a, b) => { const c = [0, 0, 0]; c[es] = md(a, N[es]); c[et] = md(b, N[et]); c[eh] = k; return c; };
  const ESP = ESPESSURA / 2 + 1.5;
  t.placas = [];
  for (let a = 0; a < t.ns; a++) for (let b = 0; b < t.nt; b++) for (const [eixo, face, teq] of [[es, 's', 'L'], [et, 'z', 'S']]) {
    const T = TIPO_DO_EIXO[eixo], c = cel4(a, b);
    if (!parede[T][c[0]][c[1]][c[2]] || ehInstavel(T, c[0], c[1], c[2])) continue;
    for (const lado of [-1, 1]) {
      if (r() > 0.14) continue;
      const viz = lado < 0 ? c : (face === 's' ? cel4(a + 1, b) : cel4(a, b + 1));
      const dir = direitaDaPlaca(teq, lado), passo = proximoPasso(viz, distSaida);
      const dot = passo ? passo[es] * dir[0] + passo[et] * dir[1] : 0;
      let q;
      if (dot !== 0) { let direita = dot > 0; if (r() < 0.2) direita = !direita; q = direita ? 0 : 1; }
      else q = 2 + Math.floor(r() * (NUM_PLACAS - 2));
      const hw = q < 2 ? 46 : 20, giro = q < 2 ? 0 : (r() - 0.5) * 0.16, dobra = q < 2 ? 0 : r();
      if (face === 's') t.placas.push({ p: { q, lado, giro, dobra }, face, s: (a + 1) * CEL + lado * ESP, z0: (b + 0.5) * CEL - hw, z1: (b + 0.5) * CEL + hw });
      else t.placas.push({ p: { q, lado, giro, dobra }, face, s0: (a + 0.5) * CEL - hw, s1: (a + 0.5) * CEL + hw, z: (b + 1) * CEL + lado * ESP });
    }
  }
}
// Os detalhes espalhados da camada: tomadas, interruptores, grelhas de ventilação,
// manchas de umidade nas paredes e de goteira no forro. Raros, com um sorteio
// próprio (as placas continuam as mesmas). Cada um é um retângulo do atlas
// texDetalhes (ATLAS), com a sua altura e o seu fundo (d: quanto sai da parede).
const ATLAS = {
  tomada: [0, 0, 64, 96], interruptor: [64, 0, 128, 96], grelha: [128, 0, 384, 64], grelhaTeto: [384, 0, 512, 128],
  manchaAlta: [0, 128, 256, 384], manchaBaixa: [256, 128, 512, 384], manchaTeto: [0, 384, 128, 512], manchaTeto2: [128, 384, 256, 512],
};
function gerarDetalhesDaCamada(t, o, k, r) {
  const [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o], N = tamanhos();
  const cel4 = (a, b) => { const c = [0, 0, 0]; c[es] = md(a, N[es]); c[et] = md(b, N[et]); c[eh] = k; return c; };
  const ESP = ESPESSURA / 2 + 1.5;
  t.detalhes = [];
  const lado2 = () => (r() < 0.5 ? -1 : 1) * (60 + r() * 50);   // longe do meio, onde vão as placas
  for (let a = 0; a < t.ns; a++) for (let b = 0; b < t.nt; b++) {
    for (const [eixo, face] of [[es, 's'], [et, 'z']]) {
      const T = TIPO_DO_EIXO[eixo], c = cel4(a, b);
      if (!parede[T][c[0]][c[1]][c[2]] || ehInstavel(T, c[0], c[1], c[2])) continue;
      for (const lado of [-1, 1]) {
        const x = r();
        let d;
        if (x < 0.07) d = { k: 'tomada', hw: 5.5, y0: -47, y1: -30.5, D: 1.4, meio: lado2() };
        else if (x < 0.10) d = { k: 'interruptor', hw: 5.5, y0: -130, y1: -113.5, D: 1.4, meio: lado2() };
        else if (x < 0.14) d = { k: 'grelha', hw: 26, y0: -31, y1: -18, D: 1, meio: lado2() * 0.8 };
        else if (x < 0.20) {
          const hw = 40 + r() * 35, alta = r() < 0.6;
          d = { k: alta ? 'manchaAlta' : 'manchaBaixa', hw, y0: alta ? -ALTURA : -2 * hw * 0.9, y1: alta ? -ALTURA + 2 * hw : 0, D: -0.8, meio: (r() - 0.5) * (CEL - 2 * hw - 30), espelho: r() < 0.5 };
        }
        if (!d) continue;
        d.lado = lado;
        const m = (face === 's' ? b : a) * CEL + CEL / 2 + d.meio;
        if (face === 's') t.detalhes.push({ d, face, s: (a + 1) * CEL + lado * ESP, z0: m - d.hw, z1: m + d.hw });
        else t.detalhes.push({ d, face, s0: m - d.hw, s1: m + d.hw, z: (b + 1) * CEL + lado * ESP });
      }
    }
    // no forro, fora do meio da célula (onde ficaria a luminária)
    const x = r();
    if (noBuraco(t, a, b)) continue;
    let d;
    if (x < 0.09) { const h = 30 + r() * 40; d = { k: r() < 0.5 ? 'manchaTeto' : 'manchaTeto2', hw: h, hz: h * (0.8 + r() * 0.4), y: -ALTURA + 0.4 }; }
    else if (x < 0.14) d = { k: 'grelhaTeto', hw: 28, hz: 28, y: -ALTURA + 0.8 };
    if (d) {
      const os = lado2() * 0.8, oz = lado2() * 0.8, cs = (a + 0.5) * CEL + os, cz = (b + 0.5) * CEL + oz;
      const hs = Math.min(d.hw, 136 - Math.abs(os)), hz = Math.min(d.hz, 136 - Math.abs(oz));
      t.detalhes.push({ d, face: 'teto', s0: cs - hs, s1: cs + hs, z0: cz - hz, z1: cz + hz });
    }
  }
}
// As paredes da camada numa textura (uma célula por pixel): vermelho = parede do
// lado +s da célula, verde = do lado +t. Refeita a cada quadro (as portas
// instáveis abrem e fecham); o shader a usa para a sombra de contato nos cantos.
function atualizarParedes(t, o, k) {
  const [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o], N = tamanhos();
  if (!t.par) { t.par = createImage(t.ns, t.nt); t.par.loadPixels(); }
  const px = t.par.pixels, c = [0, 0, 0];
  let mudou = false;
  for (let a = 0; a < t.ns; a++) for (let b = 0; b < t.nt; b++) {
    c[es] = a; c[et] = b; c[eh] = k;
    const S = parede[TIPO_DO_EIXO[es]][c[0]][c[1]][c[2]] ? 255 : 0, T = parede[TIPO_DO_EIXO[et]][c[0]][c[1]][c[2]] ? 255 : 0;
    const i = 4 * (a + b * t.ns);
    if (px[i] !== S || px[i + 1] !== T || px[i + 3] !== 255) { px[i] = S; px[i + 1] = T; px[i + 2] = 0; px[i + 3] = 255; mudou = true; }
  }
  if (mudou) t.par.updatePixels();
}
// as que piscam mudam a cada quadro
function atualizarPisca(t, o) {
  let mudou = false;
  for (const lp of t.lampadas) if (lp.pisca) {
    const k = 4 * (lp.a + lp.b * t.ns), v = acesa(lp) ? 255 : 0;
    if (t.img.pixels[k] !== v) {
      t.img.pixels[k] = v; mudou = true;
      // o estalo, se ela está perto (na volta do toro mais perto)
      if (o && estado === 'jogo') {
        const [es, et] = EIXOS_TELA[o], N = tamanhos(), P = [jogador.x, jogador.z, jogador.w];
        const vol = (u, L) => u - L * Math.round(u / L);
        somDoEstalo(Math.hypot(vol((lp.a + 0.5) * CEL - P[es], N[es] * CEL), vol((lp.b + 0.5) * CEL - P[et], N[et] * CEL)), v > 0);
      }
    }
  }
  if (mudou) t.img.updatePixels();
}
// as camadas em uso: parada, só uma (A); no giro, a origem e o destino, com o
// peso de cada orientação (cos² e sen² dos ângulos)
function temasEmUso() {
  const { teta, fi, x, z, w } = jogador;
  const pesos = [[1, Math.cos(teta) ** 2 * Math.cos(fi) ** 2], [2, Math.sin(teta) ** 2], [3, Math.sin(fi) ** 2]]
    .filter(([, p]) => p > 1e-4).sort((a, b) => b[1] - a[1]);
  const um = o => { const k = camadaNaOrientacao(o, x, z, w), tema = temaDaCamada(o, k); atualizarPisca(tema, o); atualizarParedes(tema, o, k); return { tema, o }; };
  const A = um(pesos[0][0]), B = pesos[1] ? um(pesos[1][0]) : A;
  return { A, B, mix: pesos[1] ? pesos[1][1] : 0 };
}


// Todas as paredes como caixas 4D { x0, x1, z0, z1, w0, w1, tipo, porta }.
// tipo: 'x' (parede L, perpendicular a x), 'z' (S), 'w' (W), 'borda'.
// Cada tipo é um pouco mais curto que o outro nas pontas (0,5, 1 e 1,5): duas
// faces de paredes diferentes nunca caem no mesmo plano, e a placa de vídeo
// não fica alternando entre elas (o tracejado que aparecia nas emendas).
function montarCaixas() {
  const t = ESPESSURA / 2, C = [];
  for (let i = 0; i < COLS; i++) for (let j = 0; j < LINS; j++) for (let l = 0; l < NW; l++) {
    for (const tipo of ['L', 'S']) {
      const porta = porChave.get(chave(tipo, i, j, l)) || null;
      if (!parede[tipo][i][j][l] && !porta) continue;
      const c = tipo === 'L'
        ? { x0: (i + 1) * CEL - t, x1: (i + 1) * CEL + t, z0: j * CEL - t + 0.5, z1: (j + 1) * CEL + t - 0.5, w0: l * CEL - t + 0.5, w1: (l + 1) * CEL + t - 0.5, tipo: 'x', porta }
        : { x0: i * CEL - t + 1, x1: (i + 1) * CEL + t - 1, z0: (j + 1) * CEL - t, z1: (j + 1) * CEL + t, w0: l * CEL - t + 1, w1: (l + 1) * CEL + t - 1, tipo: 'z', porta };
      if (porta) porta.caixa = c;
      C.push(c);
    }
    if (parede.W[i][j][l])
      C.push({ x0: i * CEL - t + 1.5, x1: (i + 1) * CEL + t - 1.5, z0: j * CEL - t + 1.5, z1: (j + 1) * CEL + t - 1.5, w0: (l + 1) * CEL - t, w1: (l + 1) * CEL + t, tipo: 'w', porta: null });
  }
  caixas4 = C;
  versaoMundo++; versaoNivel++;
}

// ---------------------------------------------------------- a fatia ---
// A fatia é um plano 3D do mundo 4D que passa pelo jogador: a vertical (y) e
// duas direções do "chão" 4D (x, z, w). Na tela, elas são s (a horizontal que
// faz o papel de x) e t (a que faz o papel de z). Há três orientações:
//   1. x–z: s = x e t = z (o labirinto "normal");
//   2. w–z: s gira de x para w (ângulo teta), t continua z;
//   3. x–w: s continua x, t gira de z para w (ângulo fi).
// Só um dos dois ângulos é diferente de zero de cada vez: entre 2 e 3 a fatia
// passa pela 1. Com teta, s = x cos θ + w sen θ; com fi, t = z cos φ + w sen φ.
// A fatia de uma caixa 4D é sempre um retângulo em (s, t): numa direção ele vem
// direto da caixa, na outra é o intervalo em que a reta inclinada fica dentro
// do retângulo da caixa (o método das placas, o mesmo de raio contra caixa).

// o intervalo de u em que a reta (o + u·d) fica dentro de [p0, p1] nos dois eixos
function placas2(a0, a1, oa, da, b0, b1, ob, db) {
  let a = -LONGE, b = LONGE;
  for (const [p0, p1, o, d] of [[a0, a1, oa, da], [b0, b1, ob, db]]) {
    if (Math.abs(d) < 1e-9) { if (o < p0 || o > p1) return null; continue; }
    let t0 = (p0 - o) / d, t1 = (p1 - o) / d;
    if (t0 > t1) [t0, t1] = [t1, t0];
    a = Math.max(a, t0); b = Math.min(b, t1);
    if (a >= b) return null;
  }
  return [a, b];
}
// a fatia da caixa c pela fatia que passa por (x, z, w) com ângulos teta e fi:
// [s0, s1, t0, t1], relativos ao ponto
function fatiaDaCaixa(c, x, z, w, teta, fi) {
  if (fi === 0) {
    const iu = placas2(c.x0, c.x1, x, Math.cos(teta), c.w0, c.w1, w, Math.sin(teta));
    return iu && [iu[0], iu[1], c.z0 - z, c.z1 - z];
  }
  const iv = placas2(c.z0, c.z1, z, Math.cos(fi), c.w0, c.w1, w, Math.sin(fi));
  return iv && [Math.max(-LONGE, c.x0 - x), Math.min(LONGE, c.x1 - x), iv[0], iv[1]];
}
// as coordenadas (s, t) do ponto na fatia dele
function naFatia(x, z, w, teta, fi) {
  return fi === 0 ? [x * Math.cos(teta) + w * Math.sin(teta), z] : [x, z * Math.cos(fi) + w * Math.sin(fi)];
}
// as direções s e t no espaço (x, z, w)
function eixos(teta, fi) { return [[Math.cos(teta), 0, Math.sin(teta)], [0, Math.cos(fi), Math.sin(fi)]]; }

const COPIAS = [-1, 0, 1];
// o toro em três direções: 3 × 3 × 3 cópias, em x, z e w
const COPIAS3 = COPIAS.flatMap(a => COPIAS.flatMap(b => COPIAS.map(c => [a, b, c])));

// Corta o mundo 4D pela fatia que passa por (x, z, w). Devolve, em coordenadas
// da fatia (s, t; t fica nos campos z0, z1 e z): as paredes, as luminárias, as
// placas, a porta de saída e o retângulo que tem chão. Cada coisa aparece em
// todas as cópias do toro: deslocar a caixa é o mesmo que deslocar o ponto ao
// contrário.
function fatiar(x, z, w, teta, fi, soParedes, raio = Infinity) {
  const [sJ, tJ] = naFatia(x, z, w, teta, fi), t = ESPESSURA / 2;
  const cada = (c, fn) => {
    for (const [a, b, d] of COPIAS3) {
      const r = fatiaDaCaixa(c, x - a * LARG(), z - b * PROF(), w - d * FUND(), teta, fi);
      if (!r) continue;
      const s0 = sJ + r[0], s1 = sJ + r[1], z0 = tJ + r[2], z1 = tJ + r[3];
      if (raio < Infinity && Math.hypot(Math.max(s0 - sJ, 0, sJ - s1), Math.max(z0 - tJ, 0, tJ - z1)) > raio) continue;
      fn(s0, s1, z0, z1);
    }
  };
  // as paredes fixas; as portas instáveis ficam à parte (cada uma com a sua
  // malha, desenhada só quando está fechada), para a malha das fixas não ter de
  // ser refeita quando uma porta muda
  const f = { caixas: [], inst: [] };
  for (const c of caixas4) {
    if (c.porta) {
      if (soParedes) { if (!c.porta.aberta) cada(c, (s0, s1, z0, z1) => f.caixas.push({ s0, s1, z0, z1, tipo: c.tipo, inst: true })); }
      else cada(c, (s0, s1, z0, z1) => f.inst.push({ s0, s1, z0, z1, tipo: c.tipo, inst: true, porta: c.porta }));
      continue;
    }
    cada(c, (s0, s1, z0, z1) => f.caixas.push({ s0, s1, z0, z1, tipo: c.tipo, inst: false }));
  }
  // os salões da camada (parado numa orientação): as colunas e o buraco do poço,
  // nas cópias do toro, como as placas
  const oS = +Object.keys(ORIENTACOES).find(o => ORIENTACOES[o][0] === teta && ORIENTACOES[o][1] === fi);
  if (oS) {
    const camS = temaDaCamada(oS, camadaNaOrientacao(oS, x, z, w));
    if (camS.saloes.length) {
      const [es, et] = EIXOS_TELA[oS], Lx = [LARG(), PROF(), FUND()];
      const obs = obstaculosDosSaloes(camS);
      for (const a of COPIAS) for (const b of COPIAS) for (const c of obs)
        f.caixas.push({ ...c, s0: c.s0 + a * Lx[es], s1: c.s1 + a * Lx[es], z0: c.z0 + b * Lx[et], z1: c.z1 + b * Lx[et] });
      if (!soParedes) {
        f.pocos = []; f.moveis = []; f.piscinas = [];
        for (const sl of camS.saloes) {
          const mv = (o, a, b) => ({ ...o, s0: o.s0 + a * Lx[es], s1: o.s1 + a * Lx[es], z0: o.z0 + b * Lx[et], z1: o.z1 + b * Lx[et] });
          if (sl.tipo === 'poco') {
            const bq = buracoDoPoco(sl);
            for (const a of COPIAS) for (const b of COPIAS) f.pocos.push(mv({ s0: bq.s0, s1: bq.s1, z0: bq.t0, z1: bq.t1 }, a, b));
          }
          if (sl.tipo === 'piscina') {
            const rq = retanguloDoSalao(sl);
            for (const a of COPIAS) for (const b of COPIAS) f.piscinas.push(mv({ s0: rq.s0, s1: rq.s1, z0: rq.t0, z1: rq.t1 }, a, b));
          }
          const ms = moveisDoSalao(sl);
          for (const a of COPIAS) for (const b of COPIAS) for (const m of ms) f.moveis.push(mv(m, a, b));
        }
      }
    }
  }
  if (soParedes) return f;
  // as luminárias: caixas 4D no meio da célula; em w, a mesma largura que em x
  f.luzes = [];
  for (const lp of lampadas) {
    const cx = (lp.i + 0.5) * CEL, cz = (lp.j + 0.5) * CEL, wc = (lp.l + 0.5) * CEL, a = lp.eixo ? 70 : 30, b = lp.eixo ? 30 : 70;
    cada({ x0: cx - a, x1: cx + a, z0: cz - b, z1: cz + b, w0: wc - a, w1: wc + a }, (s0, s1, z0, z1) => f.luzes.push({ lp, s0, s1, z0, z1 }));
  }
  // as placas e a porta de saída são da CAMADA (parado numa orientação), em
  // coordenadas da tela, repetidas nas cópias do toro (−1, 0, +1 período em
  // cada eixo). Durante o giro, não aparecem.
  f.placas = []; f.portas = []; f.detalhes = []; f.pocos = f.pocos || []; f.moveis = f.moveis || []; f.piscinas = f.piscinas || [];
  const oP = +Object.keys(ORIENTACOES).find(o => ORIENTACOES[o][0] === teta && ORIENTACOES[o][1] === fi);
  if (oP) {
    const k = camadaNaOrientacao(oP, x, z, w), cam = temaDaCamada(oP, k);
    const [es, et] = EIXOS_TELA[oP], Lx = [LARG(), PROF(), FUND()], Ls = Lx[es], Lt = Lx[et];
    const copias = [];
    for (const a of COPIAS) for (const b of COPIAS) copias.push([a * Ls, b * Lt]);
    for (const [ds, dt] of copias) for (const pl of cam.placas)
      f.placas.push(pl.face === 's' ? { ...pl, s: pl.s + ds, z0: pl.z0 + dt, z1: pl.z1 + dt } : { ...pl, s0: pl.s0 + ds, s1: pl.s1 + ds, z: pl.z + dt });
    const mover = (pl, ds, dt) => pl.face === 's' ? { ...pl, s: pl.s + ds, z0: pl.z0 + dt, z1: pl.z1 + dt }
      : pl.face === 'z' ? { ...pl, s0: pl.s0 + ds, s1: pl.s1 + ds, z: pl.z + dt } : { ...pl, s0: pl.s0 + ds, s1: pl.s1 + ds, z0: pl.z0 + dt, z1: pl.z1 + dt };
    for (const [ds, dt] of copias) for (const de of cam.detalhes) f.detalhes.push(mover(de, ds, dt));
    // a porta de saída: na camada que contém a célula da saída (nas orientações
    // 2 e 3; na 1 a célula da saída é fechada em x e z), de frente para a
    // passagem em w por onde se chega a ela: fina ao longo do eixo da tela que é w
    const eh = EIXO_ESCONDIDO[oP];
    if (oP !== 1 && saida[eh] === k) {
      const sc = (saida[es] + 0.5) * CEL, tc = (saida[et] + 0.5) * CEL, wEhS = es === 2;
      // (ao longo de w: a, b; de lado: c, d)
      const em = (a, b, c, d) => wEhS ? [sc + a, sc + b, tc + c, tc + d] : [sc + c, sc + d, tc + a, tc + b];
      const partes = [
        ['batente', em(-6, 6, -64, -52), -224, 0], ['batente', em(-6, 6, 52, 64), -224, 0],
        ['batente', em(-6, 6, -64, 64), -236, -224],
        ['luz', em(-1, 1, -52, 52), -224, 0],
        ['placa', em(-3, 3, -42, 42), -266, -234],
      ];
      for (const [ds, dt] of copias) for (const [kk, [s0, s1, z0, z1], y0, y1] of partes)
        f.portas.push({ k: kk, s0: s0 + ds, s1: s1 + ds, z0: z0 + dt, z1: z1 + dt, y0, y1 });
    }
  }
  // o chão e o forro: o retângulo coberto pelas cópias
  const ch = fatiaDaCaixa({ x0: -LARG(), x1: 2 * LARG(), z0: -PROF(), z1: 2 * PROF(), w0: -FUND(), w1: 2 * FUND() }, x, z, w, teta, fi);
  f.chao = ch && [sJ + ch[0], sJ + ch[1], tJ + ch[2], tJ + ch[3]];
  return f;
}

// As fatias já calculadas. Parada numa orientação (ângulos 0 ou 90°), a fatia
// só depende da orientação e da camada em que o plano está: andar não a muda, e
// as vistas pelos portais (sempre na orientação 1) reaproveitam a mesma. Essas
// ficam guardadas por chave (orientação e camada), já montadas com todas as
// cópias do toro. Durante o giro, monta-se a cada quadro só o que está a até
// RAIO_GIRO do ponto de vista, numa fatia por vaga (0: o jogador; 1, 2: portais).
let guardadas = new Map(), fatias = [];
function liberarFatia(f) { for (const g of Object.values(f.malhas)) if (g) freeGeometry(g); for (const g of f.malhasInst.values()) freeGeometry(g); }
function chaveDaFatia(x, z, w, teta, fi) {
  const reto = a => a === 0 || a === Math.PI / 2;
  if (!reto(teta) || !reto(fi) || (teta !== 0 && fi !== 0)) return null;
  // a coordenada perpendicular ao plano: w na orientação 1, x na 2, z na 3
  const [p, T] = teta ? [x, LARG()] : fi ? [z, PROF()] : [w, FUND()];
  const r = md(p, T), k = Math.floor(r / CEL), dentro = r - k * CEL;
  if (dentro < ESPESSURA / 2 + 2 || dentro > CEL - ESPESSURA / 2 - 2) return null;   // perto de uma parede perpendicular: sem guardar
  return `${teta}|${fi}|${k}|${versaoNivel}`;
}
function montarMalhas(f) {
  f.malhas = {}; f.malhasInst = new Map();
  textureMode(NORMAL);
  for (const tipo of ['x', 'z', 'w']) {
    const estas = f.caixas.filter(c => c.tipo === tipo);
    if (estas.length) f.malhas[tipo] = buildGeometry(() => { for (const c of estas) caixaTex(c.s0, c.s1, c.z0, c.z1); });
  }
  const porPorta = new Map();
  for (const c of f.inst) { if (!porPorta.has(c.porta)) porPorta.set(c.porta, []); porPorta.get(c.porta).push(c); }
  for (const [porta, cs] of porPorta) f.malhasInst.set(porta, buildGeometry(() => { for (const c of cs) caixaTex(c.s0, c.s1, c.z0, c.z1); }));
  // as calhas de todas as luminárias, e os difusores das que não piscam
  if (f.luzes.length) {
    f.malhas.calha = buildGeometry(() => { for (const o of f.luzes) caixaTex(o.s0 - 6, o.s1 + 6, o.z0 - 6, o.z1 + 6, -ALTURA - 4, -ALTURA + 6); });
    const fixas = f.luzes.filter(o => !o.lp.pisca);
    if (fixas.length) f.malhas.difusor = buildGeometry(() => { for (const o of fixas) difusor(o); });
  }
  // as placas: uma malha por desenho
  for (let q = 0; q < texPlacas.length; q++) {
    const estas = f.placas.filter(o => o.p.q === q);
    if (estas.length) f.malhas['placa' + q] = buildGeometry(() => { for (const o of estas) placaNaFatia(o); });
  }
  // o poço: a laje cortada e a mureta (concreto), o guarda-corpo (metal)
  if (f.pocos.length) {
    f.malhas.pocoLaje = buildGeometry(() => { for (const o of f.pocos) lajeDoPoco(o); });
    f.malhas.pocoGrade = buildGeometry(() => { for (const o of f.pocos) gradeDoPoco(o); });
  }
  // os móveis dos cubículos, um material por malha; a água das piscinas
  for (const m of ['div', 'mesa', 'cad']) {
    const estes = f.moveis.filter(o => o.m === m);
    if (estes.length) f.malhas['movel_' + m] = buildGeometry(() => { for (const o of estes) bloco(o.s0, o.s1, o.y0, o.y1, o.z0, o.z1); });
  }
  if (f.piscinas.length) f.malhas.agua = buildGeometry(() => {
    for (const o of f.piscinas) { beginShape(QUADS); normal(0, -1, 0); vertex(o.s0, -NIVEL_AGUA, o.z0); vertex(o.s1, -NIVEL_AGUA, o.z0); vertex(o.s1, -NIVEL_AGUA, o.z1); vertex(o.s0, -NIVEL_AGUA, o.z1); endShape(); }
  });
  // os detalhes: todos numa malha só, com o atlas
  if (f.detalhes.length) f.malhas.detalhes = buildGeometry(() => { for (const o of f.detalhes) detalheNaFatia(o); });
}
function obterFatia(vaga = 0) {
  const { x, z, w, teta, fi } = jogador, [s, tt] = naFatia(x, z, w, teta, fi);
  const chave = chaveDaFatia(x, z, w, teta, fi);
  if (chave) {
    let f = guardadas.get(chave);
    if (!f) {
      f = fatiar(x, z, w, teta, fi, false);
      montarMalhas(f);
      guardadas.set(chave, f);
      // guarda no máximo 6; a mais antiga sai (a do nível anterior, ou uma camada longe)
      for (const [k, g] of guardadas) {
        if (guardadas.size <= 6 && !k.endsWith('|' + (versaoNivel - 1))) break;
        if (k === chave) continue;
        liberarFatia(g); guardadas.delete(k);
        if (guardadas.size <= 6) break;
      }
    }
    return f;
  }
  const n = fi === 0 ? w * Math.cos(teta) - x * Math.sin(teta) : w * Math.cos(fi) - z * Math.sin(fi);
  const velha = fatias[vaga];
  if (velha && velha.teta === teta && velha.fi === fi && Math.abs(velha.n - n) < 0.01 && velha.versao === versaoNivel &&
      Math.abs(velha.sCentro - s) < CEL && Math.abs(velha.tCentro - tt) < CEL) return velha;
  const f = fatiar(x, z, w, teta, fi, false, RAIO_GIRO);
  Object.assign(f, { teta, fi, n, sCentro: s, tCentro: tt, versao: versaoNivel });
  montarMalhas(f);
  if (velha) liberarFatia(velha);
  fatias[vaga] = f;
  return f;
}

function difusor(o) {
  const y = -ALTURA + 8;
  beginShape(QUADS); normal(0, 1, 0);
  vertex(o.s0, y, o.z0); vertex(o.s1, y, o.z0); vertex(o.s1, y, o.z1); vertex(o.s0, y, o.z1);
  endShape();
}
// Uma placa na fatia. A orientação da textura segue o lado da parede, como se a
// placa fosse lida de frente (de pé, olhando para a parede). s cresce com x e t
// com z nas três orientações, então o lado continua o lado.
function placaNaFatia(o) {
  // o referencial da parede: e ao longo dela (da esquerda para a direita de quem
  // olha), n para fora; u em [0,1] na largura, v em [0,1] na altura, d para fora
  const pl = o.p, lado = pl.lado, saida = pl.q < 2;
  const [y0, y1] = saida ? [-262, -228] : [-205, -151];
  let A, e, n, L;
  if (o.face === 'z') { A = [lado > 0 ? o.s0 : o.s1, 0, o.z]; e = [lado, 0, 0]; n = [0, 0, lado]; L = o.s1 - o.s0; }
  else { A = [o.s, 0, lado > 0 ? o.z1 : o.z0]; e = [0, 0, -lado]; n = [lado, 0, 0]; L = o.z1 - o.z0; }
  const H = y1 - y0, cg = Math.cos(pl.giro || 0), sg = Math.sin(pl.giro || 0);
  const P = (u, v, d) => {
    // gira o bilhete em torno do seu centro, no plano da parede
    let x = (u - 0.5) * L, y = (v - 0.5) * H;
    [x, y] = [x * cg - y * sg, x * sg + y * cg];
    x += L / 2; y += y0 + H / 2;
    return [A[0] + e[0] * x + n[0] * d, y, A[2] + e[2] * x + n[2] * d];
  };
  const V = (u, v, d, tu = u, tv = v) => { const q = P(u, v, d); vertex(q[0], q[1], q[2], tu, tv); };
  beginShape(QUADS);
  if (saida) {
    // uma caixa de luz com 7 de fundo: a frente com o desenho; os lados com a
    // cor da borda da textura (o metal)
    const D = 7, b = 0.006;
    normal(n[0], n[1], n[2]);
    V(0, 0, D); V(1, 0, D); V(1, 1, D); V(0, 1, D);
    normal(0, -1, 0); V(0, 0, 0, b, b); V(1, 0, 0, b, b); V(1, 0, D, b, b); V(0, 0, D, b, b);
    normal(0, 1, 0); V(0, 1, D, b, b); V(1, 1, D, b, b); V(1, 1, 0, b, b); V(0, 1, 0, b, b);
    normal(-e[0], 0, -e[2]); V(0, 0, 0, b, b); V(0, 0, D, b, b); V(0, 1, D, b, b); V(0, 1, 0, b, b);
    normal(e[0], 0, e[2]); V(1, 0, D, b, b); V(1, 0, 0, b, b); V(1, 1, 0, b, b); V(1, 1, D, b, b);
  } else {
    // o papel em 3×3 pedaços: um canto de baixo descolado da parede, enrolando
    const dobra = pl.dobra || 0, canto = dobra < 0.5 ? 1 : 0, alto = 2 + dobra * 7;
    const us = [0, 0.62, 1], vs = [0, 0.62, 1];
    const d = (i, j) => {
      const du = canto ? us[i] : 1 - us[i], dv = vs[j];
      const t = Math.max(0, (du - 0.62) / 0.38) * Math.max(0, (dv - 0.62) / 0.38);
      return 0.3 + alto * t;
    };
    normal(n[0], n[1], n[2]);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      V(us[i], vs[j], d(i, j)); V(us[i + 1], vs[j], d(i + 1, j)); V(us[i + 1], vs[j + 1], d(i + 1, j + 1)); V(us[i], vs[j + 1], d(i, j + 1));
    }
  }
  endShape();
}

// um bloco com as seis faces (normais para fora)
function bloco(s0, s1, y0, y1, z0, z1) {
  beginShape(QUADS);
  normal(0, -1, 0); vertex(s0, y0, z0); vertex(s1, y0, z0); vertex(s1, y0, z1); vertex(s0, y0, z1);
  normal(0, 1, 0); vertex(s0, y1, z1); vertex(s1, y1, z1); vertex(s1, y1, z0); vertex(s0, y1, z0);
  normal(-1, 0, 0); vertex(s0, y0, z0); vertex(s0, y0, z1); vertex(s0, y1, z1); vertex(s0, y1, z0);
  normal(1, 0, 0); vertex(s1, y0, z1); vertex(s1, y0, z0); vertex(s1, y1, z0); vertex(s1, y1, z1);
  normal(0, 0, -1); vertex(s1, y0, z0); vertex(s0, y0, z0); vertex(s0, y1, z0); vertex(s1, y1, z0);
  normal(0, 0, 1); vertex(s0, y0, z1); vertex(s1, y0, z1); vertex(s1, y1, z1); vertex(s0, y1, z1);
  endShape();
}
// a borda do buraco: a laje cortada (de 0 até LAJE, virada para dentro) e uma
// mureta de 12 de altura por cima, rente à borda
function lajeDoPoco(o) {
  const { s0, s1, z0, z1 } = o, y1 = LAJE, M = 14;
  beginShape(QUADS);
  normal(0, 0, 1); vertex(s0, 0, z0); vertex(s1, 0, z0); vertex(s1, y1, z0); vertex(s0, y1, z0);
  normal(0, 0, -1); vertex(s1, 0, z1); vertex(s0, 0, z1); vertex(s0, y1, z1); vertex(s1, y1, z1);
  normal(1, 0, 0); vertex(s0, 0, z1); vertex(s0, 0, z0); vertex(s0, y1, z0); vertex(s0, y1, z1);
  normal(-1, 0, 0); vertex(s1, 0, z0); vertex(s1, 0, z1); vertex(s1, y1, z1); vertex(s1, y1, z0);
  endShape();
  bloco(s0 - 6, s1 + 6, -12, 0, z0 - 6, z0 + M - 6); bloco(s0 - 6, s1 + 6, -12, 0, z1 - M + 6, z1 + 6);
  bloco(s0 - 6, s0 + M - 6, -12, 0, z0 - 6, z1 + 6); bloco(s1 - M + 6, s1 + 6, -12, 0, z0 - 6, z1 + 6);
}
// o guarda-corpo em cima da mureta: montantes a cada ~90, corrimão e uma barra no meio
function gradeDoPoco(o) {
  const { s0, s1, z0, z1 } = o, e = 1, Y = [-108, -101], Ym = [-58, -55];
  const lados = [[s0, s1, z0, 0], [s0, s1, z1, 0], [z0, z1, s0, 1], [z0, z1, s1, 1]];
  for (const [a0, a1, fixo, eixo] of lados) {
    const L = a1 - a0, n = Math.max(2, Math.round(L / 90));
    const caixaL = (u0, u1, y0, y1, m) => eixo ? bloco(fixo - m, fixo + m, y0, y1, u0, u1) : bloco(u0, u1, y0, y1, fixo - m, fixo + m);
    for (let i = 0; i <= n; i++) { const u = a0 + L * i / n; caixaL(u - 2.2, u + 2.2, Y[1], -12, 2.2); }
    caixaL(a0 - 3, a1 + 3, Y[0], Y[1], 3.2 * e);
    caixaL(a0, a1, Ym[0], Ym[1], 1.5);
  }
}
// Um detalhe na fatia: um retângulo do atlas, na parede (com fundo D: tomadas
// e interruptores são caixinhas) ou no forro, virado para baixo
function detalheNaFatia(o) {
  const d = o.d, [ax0, ay0, ax1, ay1] = ATLAS[d.k].map(v => v / 512);
  if (o.face === 'teto') {
    beginShape(QUADS); normal(0, 1, 0);
    vertex(o.s0, d.y, o.z0, ax0, ay0); vertex(o.s0, d.y, o.z1, ax0, ay1); vertex(o.s1, d.y, o.z1, ax1, ay1); vertex(o.s1, d.y, o.z0, ax1, ay0);
    endShape(); return;
  }
  const lado = d.lado;
  let A, e, n, L;
  if (o.face === 'z') { A = [lado > 0 ? o.s0 : o.s1, 0, o.z]; e = [lado, 0, 0]; n = [0, 0, lado]; L = o.s1 - o.s0; }
  else { A = [o.s, 0, lado > 0 ? o.z1 : o.z0]; e = [0, 0, -lado]; n = [lado, 0, 0]; L = o.z1 - o.z0; }
  const [u0, u1] = d.espelho ? [ax1, ax0] : [ax0, ax1];
  const V = (u, v, dd, tu, tv) => {
    const x = u * L, y = d.y0 + v * (d.y1 - d.y0);
    vertex(A[0] + e[0] * x + n[0] * dd, y, A[2] + e[2] * x + n[2] * dd, tu, tv);
  };
  const D = d.D, tu = (u) => u0 + (u1 - u0) * u, tv = (v) => ay0 + (ay1 - ay0) * v;
  beginShape(QUADS);
  normal(n[0], n[1], n[2]);
  V(0, 0, D, tu(0), tv(0)); V(1, 0, D, tu(1), tv(0)); V(1, 1, D, tu(1), tv(1)); V(0, 1, D, tu(0), tv(1));
  if (D > 0) {
    // os lados da caixinha, com a cor da borda do desenho
    const bu = tu(0.02), bv = tv(0.02);
    normal(0, -1, 0); V(0, 0, 0, bu, bv); V(1, 0, 0, bu, bv); V(1, 0, D, bu, bv); V(0, 0, D, bu, bv);
    normal(0, 1, 0); V(0, 1, D, bu, bv); V(1, 1, D, bu, bv); V(1, 1, 0, bu, bv); V(0, 1, 0, bu, bv);
    normal(-e[0], 0, -e[2]); V(0, 0, 0, bu, bv); V(0, 0, D, bu, bv); V(0, 1, D, bu, bv); V(0, 1, 0, bu, bv);
    normal(e[0], 0, e[2]); V(1, 0, D, bu, bv); V(1, 0, 0, bu, bv); V(1, 1, 0, bu, bv); V(1, 1, D, bu, bv);
  }
  endShape();
}

// ------------------------------------------------- andar, colidir, girar ---
// empurra o jogador (um círculo em (s, t)) para fora das caixas da fatia;
// devolve o deslocamento, ou null se ele está dentro de uma parede
function empurrar(caixas, s, z) {
  let ps = s, pz = z;
  const R = RAIO_JOGADOR;
  for (const c of caixas) {
    if (ps < c.s0 - R || ps > c.s1 + R || pz < c.z0 - R || pz > c.z1 + R) continue;
    const qs = Math.max(c.s0, Math.min(ps, c.s1)), qz = Math.max(c.z0, Math.min(pz, c.z1));
    const es = ps - qs, ez = pz - qz, d = Math.hypot(es, ez);
    if (d < R) {
      if (d < 1e-6) return null;
      ps = qs + es / d * R; pz = qz + ez / d * R;
    }
  }
  return [ps - s, pz - z];
}
// cabe um círculo de raio r em (x, z, w) com a fatia nos ângulos dados?
function cabe(x, z, w, teta, fi, r) {
  const [s, t] = naFatia(x, z, w, teta, fi);
  for (const c of fatiar(x, z, w, teta, fi, true).caixas) {
    const qs = Math.max(c.s0, Math.min(s, c.s1)), qz = Math.max(c.z0, Math.min(t, c.z1));
    if (Math.hypot(s - qs, t - qz) < r) return false;
  }
  return true;
}

// andar é andar na fatia: ds ao longo de s, dt ao longo de t; cada um vira um
// passo em x, z e w
function passo4D(ds, dt, f) {
  const [a, b] = eixos(jogador.teta, jogador.fi);
  const andar = (u, v) => { jogador.x += u * a[0]; jogador.z += v * b[1]; jogador.w += u * a[2] + v * b[2]; };
  andar(ds, dt);
  const e = empurrar(f.inst.some(c => !c.porta.aberta) ? f.caixas.concat(f.inst.filter(c => !c.porta.aberta)) : f.caixas, ...naFatia(jogador.x, jogador.z, jogador.w, jogador.teta, jogador.fi));
  if (e) andar(e[0], e[1]);
}

// As três orientações e os ângulos (teta, fi) de cada uma. As teclas 1, 2 e 3
// escolhem; a fatia gira até lá. Entre 2 e 3 ela passa pela 1 (um ângulo de cada
// vez). Se o giro bater numa parede (o jogador ficaria dentro dela), a fatia
// volta para a orientação de onde saiu.
const ORIENTACOES = { 1: [0, 0], 2: [Math.PI / 2, 0], 3: [0, Math.PI / 2] };
const NOMES = { 1: 'x–z', 2: 'w–z', 3: 'x–w' };
function escolherOrientacao(k) {
  if (k > liberadas) { avisar('a orientação ' + k + ' ainda não existe neste nível', 2); return; }
  if (k === jogador.alvo) return;
  const [t, f] = ORIENTACOES[jogador.alvo];
  if (jogador.teta === t && jogador.fi === f) jogador.vindo = jogador.alvo;   // estava parado nela
  jogador.alvo = k;
  andou = true; stats.trocas++;
  apertarBotao(k, 1.7);              // o dedo aperta o botão da orientação no aparelho
}
function girarFatia(dt) {
  const [at, af] = ORIENTACOES[jogador.alvo];
  let { teta, fi } = jogador;
  if (teta === at && fi === af) return;
  const ir = (v, alvo) => { const d = alvo - v, p = GIRO * dt; return Math.abs(d) <= p ? alvo : v + Math.sign(d) * p; };
  if (teta !== at && fi !== 0) fi = ir(fi, 0);
  else if (teta !== at) teta = ir(teta, at);
  else if (fi !== af && teta !== 0) teta = ir(teta, 0);
  else fi = ir(fi, af);
  // A troca nunca é recusada: as fatias são labirintos separados, ligados pela
  // célula em que se está, e o giro é só a animação da troca. A coordenada que
  // está ficando escondida desliza para dentro da célula dela (a pelo menos
  // MARGEM das divisas, onde ficam as paredes), chegando lá no fim do giro: assim
  // a fatia nova é sempre a da célula, e ao voltar o jogador não está numa parede.
  // (Antes o giro era "físico": parado numa passagem, entre duas células, a
  // fatia girada cortava as paredes da divisa e a troca era desfeita.)
  const eixo = teta !== jogador.teta ? (teta > jogador.teta ? 'x' : 'w') : (fi > jogador.fi ? 'z' : 'w');
  const falta = teta !== jogador.teta ? Math.abs((teta > jogador.teta ? Math.PI / 2 : 0) - teta) : Math.abs((fi > jogador.fi ? Math.PI / 2 : 0) - fi);
  const v = jogador[eixo], c = Math.floor(v / CEL), dentro = Math.max(c * CEL + MARGEM, Math.min((c + 1) * CEL - MARGEM, v));
  const andado = teta !== jogador.teta ? Math.abs(teta - jogador.teta) : Math.abs(fi - jogador.fi);
  jogador[eixo] = falta < 1e-9 ? dentro : v + (dentro - v) * Math.min(1, andado / (andado + falta));
  jogador.teta = teta; jogador.fi = fi;
  if (teta === at && fi === af) sairDosObstaculos();
}
// no fim do giro, se o jogador ficou numa coluna ou no buraco de um poço da
// camada nova (que só existem nela), ele sai pela borda mais perto
function sairDosObstaculos() {
  const { x, z, w, teta, fi } = jogador, [s, t] = naFatia(x, z, w, teta, fi), R = RAIO_JOGADOR + 2;
  const caixas = fatiar(x, z, w, teta, fi, true).caixas;
  const c = caixas.find(c => (c.tipo === 'poco' || c.pilar) && s > c.s0 - R && s < c.s1 + R && t > c.z0 - R && t < c.z1 + R);
  if (!c) return;
  // as quatro saídas pelas bordas, da mais perto para a mais longe; fica a
  // primeira em que o jogador cabe (sem parede nem outro móvel)
  const op = [[c.s0 - R - s, 0], [c.s1 + R - s, 0], [0, c.z0 - R - t], [0, c.z1 + R - t]].sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
  const antes = { ...jogador };
  for (const [ds, dt] of op) {
    passo4D(ds, dt, { caixas: [], inst: [] });
    if (cabe(jogador.x, jogador.z, jogador.w, teta, fi, RAIO_JOGADOR - 1)) return;
    jogador = { ...antes };
  }
  passo4D(op[0][0], op[0][1], { caixas: [], inst: [] });
}
const MARGEM = 62;   // a distância mínima das divisas das células para a coordenada escondida (parede 12 + jogador 45 + folga)

// ======================================================= formas com textura ===
// Uma caixa com coordenadas de textura em unidades do mundo: o papel de
// parede continua de uma parede para a outra e não estica nas pontas. v vai
// de 0 (no teto) a 1 (no chão). Serve dentro de buildGeometry e fora dele.
function caixaTex(x0, x1, z0, z1, y0 = -ALTURA, y1 = 0) {
  const U = t => t / (2 * CEL), V = y => (y + ALTURA) / ALTURA;   // a textura cobre duas células de largura
  beginShape(QUADS);
  normal(1, 0, 0);  vertex(x1, y0, z1, U(-z1), V(y0)); vertex(x1, y0, z0, U(-z0), V(y0)); vertex(x1, y1, z0, U(-z0), V(y1)); vertex(x1, y1, z1, U(-z1), V(y1));
  normal(-1, 0, 0); vertex(x0, y0, z0, U(z0), V(y0)); vertex(x0, y0, z1, U(z1), V(y0)); vertex(x0, y1, z1, U(z1), V(y1)); vertex(x0, y1, z0, U(z0), V(y1));
  normal(0, 0, 1);  vertex(x0, y0, z1, U(x0), V(y0)); vertex(x1, y0, z1, U(x1), V(y0)); vertex(x1, y1, z1, U(x1), V(y1)); vertex(x0, y1, z1, U(x0), V(y1));
  normal(0, 0, -1); vertex(x1, y0, z0, U(-x1), V(y0)); vertex(x0, y0, z0, U(-x0), V(y0)); vertex(x0, y1, z0, U(-x0), V(y1)); vertex(x1, y1, z0, U(-x1), V(y1));
  endShape();
}
// um retângulo horizontal (chão ou teto), com a textura inteira nele
function placaTex(x0, x1, z0, z1, y, ny) {
  beginShape(QUADS); normal(0, ny, 0);
  vertex(x0, y, z0, 0, 0); vertex(x1, y, z0, 1, 0); vertex(x1, y, z1, 1, 1); vertex(x0, y, z1, 0, 1);
  endShape();
}
// um chão ou forro com a textura em unidades do mundo (sem emenda entre células)
function pisoMundo(x0, x1, z0, z1, y, ny) {
  const k = 1 / CEL;
  beginShape(QUADS); normal(0, ny, 0);
  vertex(x0, y, z0, x0 * k, z0 * k); vertex(x1, y, z0, x1 * k, z0 * k); vertex(x1, y, z1, x1 * k, z1 * k); vertex(x0, y, z1, x0 * k, z1 * k);
  endShape();
}

// ============================================================ o lugar ===
// As texturas são desenhadas pelo próprio sketch, uma vez, em canvases 2D
// (createGraphics): nada de arquivo de imagem. Papel de parede amarelo e
// manchado, carpete úmido, forro de escritório, placas de SAÍDA e bilhetes.
// Um lugar de passagem que ninguém usa — um espaço liminar.

let texParede, texChao, texTeto, texPlacas = [], texDetalhes = null;

function sementeTex(s) { let v = s >>> 0; return () => ((v = (v * 1664525 + 1013904223) >>> 0) / 4294967296); }

function criarTexturas() {
  const rnd = sementeTex(7);
  // Tudo que é desenhado perto de uma borda é desenhado de novo do outro lado
  // (emenda): assim as texturas se repetem sem corte.
  const emenda = (W, H, x, y, r, fn) => {
    for (const dx of [-W, 0, W]) for (const dy of (H ? [-H, 0, H] : [0]))
      if (x + dx > -r && x + dx < W + r && y + dy > -r && y + dy < (H || 1e9) + r) fn(x + dx, y + dy);
  };

  // ---- a parede (duas células de largura): amarelo pálido, listras largas
  // alternadas, um motivo miúdo e apagado, rodapé, e umidade subindo do chão
  const PW = 1024, PH = 512, g = createGraphics(PW, PH);
  g.pixelDensity(1); g.noStroke(); g.background(206, 192, 124);
  for (let x = 0; x < PW; x += 64) { g.fill(196, 181, 112); g.rect(x + 32, 0, 32, PH); g.fill(184, 168, 100, 120); g.rect(x + 32, 0, 1, PH); g.rect(x + 63, 0, 1, PH); }
  g.stroke(176, 160, 94, 70); g.strokeWeight(1.5); g.noFill();
  for (let x = 0; x < PW; x += 64) for (let y = 12; y < PH - 40; y += 28) {
    const cx = x + 48, cy = y + ((x / 64) % 2 ? 14 : 0);
    g.line(cx - 5, cy, cx, cy - 6); g.line(cx, cy - 6, cx + 5, cy); g.line(cx - 5, cy + 6, cx, cy); g.line(cx, cy, cx + 5, cy + 6);
  }
  g.noStroke();
  for (let k = 0; k < 14000; k++) { const t = rnd(); g.fill(t < 0.5 ? 255 : 70, t < 0.5 ? 250 : 60, t < 0.5 ? 220 : 20, 7); g.rect(rnd() * PW, rnd() * PH, 2, 2); }
  for (let k = 0; k < 5; k++) {                   // umidade: manchas largas e suaves que sobem do rodapé
    const x = rnd() * PW, w = 60 + rnd() * 140, h = 60 + rnd() * 170;
    for (let r = 0; r < 20; r++) emenda(PW, 0, x, 0, w, (xx) => { g.fill(150, 118, 64, 3); g.ellipse(xx, PH - 20, w * (1 - r / 26), 2 * h * (1 - r / 22)); });
  }
  for (let y = 0; y < 40; y++) { g.fill(70, 60, 26, (40 - y) * 0.6); g.rect(0, y, PW, 1); }   // a sombra junto ao forro
  g.fill(158, 142, 98); g.rect(0, PH - 20, PW, 20);                                          // o rodapé
  g.fill(240, 228, 190, 70); g.rect(0, PH - 20, PW, 2);
  g.fill(70, 58, 30, 70); g.rect(0, PH - 22, PW, 2);
  texParede = g;

  // ---- o carpete (uma célula, repete sem emenda): fibras miúdas e manchas suaves
  const C = 256, c = createGraphics(C, C);
  c.pixelDensity(1); c.noStroke(); c.background(150, 128, 82);
  for (let k = 0; k < 26000; k++) { const t = rnd(); c.fill(t < 0.5 ? 196 : 92, t < 0.5 ? 172 : 74, t < 0.5 ? 120 : 40, 16); c.rect(Math.floor(rnd() * C), Math.floor(rnd() * C), 1, 1); }
  for (let k = 0; k < 4; k++) {
    const x = rnd() * C, y = rnd() * C, r = 40 + rnd() * 70;
    for (let q = 0; q < 12; q++) emenda(C, C, x, y, r, (xx, yy) => { c.fill(110, 88, 52, 3); c.ellipse(xx, yy, r * (1 - q / 14), r * 0.75 * (1 - q / 14)); });
  }
  texChao = c;

  // ---- o forro: só a massa das placas, com furinhos. As juntas entre as placas
  // são desenhadas pelo shader, na grade 4D de verdade (ver sombraMundo)
  const T = 250, t = createGraphics(T, T);
  t.pixelDensity(1); t.noStroke(); t.background(206, 201, 182);
  for (let k = 0; k < 3000; k++) { t.fill(120, 116, 100, 50); t.rect(Math.floor(rnd() * T), Math.floor(rnd() * T), 1, 1); }
  texTeto = t;

  // ---- as placas: duas de SAÍDA (uma para cada lado) e os bilhetes
  let sem = 977;
  const acaso = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const sujeira = (f, w, h, n, cor, rmax) => {          // pintinhas e manchas
    f.noStroke();
    for (let i = 0; i < n; i++) { f.fill(cor[0], cor[1], cor[2], cor[3] * acaso()); f.circle(acaso() * w, acaso() * h, 0.6 + acaso() * rmax); }
  };
  const placa = (texto, seta) => {
    const f = createGraphics(256, 96), g = f.drawingContext;
    f.pixelDensity(1); f.noStroke(); f.background(46, 48, 44);       // a caixa de metal
    let gr = g.createLinearGradient(0, 0, 0, 96);                      // a moldura, gasta
    gr.addColorStop(0, '#8a8c84'); gr.addColorStop(0.5, '#5d5f59'); gr.addColorStop(1, '#3c3e39');
    g.fillStyle = gr; g.fillRect(3, 3, 250, 90);
    // o acrílico verde, aceso por dentro: mais claro no meio, onde fica a lâmpada
    gr = g.createRadialGradient(128, 48, 10, 128, 48, 150);
    gr.addColorStop(0, '#2fae66'); gr.addColorStop(0.6, '#1a8048'); gr.addColorStop(1, '#0d4f2b');
    g.fillStyle = gr; g.fillRect(11, 10, 234, 76);
    f.fill(255, 255, 255, 22); f.rect(11, 10, 234, 4);                 // o brilho do acrílico
    // as letras: o branco leitoso do acrílico, com um halo
    g.save(); g.shadowColor = 'rgba(200,255,215,0.9)'; g.shadowBlur = 10;
    f.fill(232, 252, 236); f.textAlign(CENTER, CENTER); f.textStyle(BOLD); f.textFont('Arial'); f.textSize(40);
    f.text(texto, seta > 0 ? 112 : 144, 50);
    f.push(); f.translate(seta > 0 ? 220 : 36, 48); f.scale(seta, 1);
    f.rect(-18, -6, 22, 12); f.triangle(4, -16, 4, 16, 22, 0); f.pop();
    g.restore();
    // poeira e mosquitos mortos no fundo da caixa; os quatro parafusos
    sujeira(f, 256, 30, 70, [20, 30, 20, 120], 2.2);
    f.fill(10, 40, 20, 90); f.rect(11, 76, 234, 10);
    for (let i = 0; i < 6; i++) { f.fill(8, 20, 10, 160); f.circle(20 + acaso() * 216, 79 + acaso() * 5, 2 + acaso() * 2); }
    for (const [x, y] of [[7, 6], [249, 6], [7, 90], [249, 90]]) { f.fill(30); f.circle(x, y, 4); f.fill(150); f.circle(x - 0.6, y - 0.6, 1.6); }
    sujeira(f, 256, 96, 160, [30, 28, 20, 60], 1.6);
    return f;
  };
  // os bilhetes: papel amarelado, fita, manchas, e a letra de quem escreveu
  const FONTE_MAO = '"Special Elite", "Courier Prime", "Courier New", monospace';
  const papel = (f, cor) => {
    const g = f.drawingContext;
    f.pixelDensity(1); f.noStroke(); f.background(cor[0], cor[1], cor[2]);
    const gr = g.createRadialGradient(64, 80, 20, 64, 80, 120);      // amarelado nas bordas
    gr.addColorStop(0, 'rgba(255,255,240,0.15)'); gr.addColorStop(1, 'rgba(150,120,60,0.35)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 176);
    sujeira(f, 128, 176, 260, [110, 95, 60, 40], 1.4);                // as fibras
    for (let i = 0; i < 2; i++) {                                     // manchas de umidade
      const x = acaso() * 128, y = 60 + acaso() * 116, r = 14 + acaso() * 26;
      f.noFill(); f.stroke(150, 120, 60, 60); f.strokeWeight(1.5); f.circle(x, y, r);
      f.noStroke(); f.fill(170, 140, 80, 28); f.circle(x, y, r - 2);
    }
    f.stroke(140, 120, 80, 50); f.strokeWeight(1);                      // um vinco de dobra
    f.line(0, 88 + acaso() * 6, 128, 84 + acaso() * 6); f.noStroke();
  };
  const fita = (f) => { f.fill(120, 110, 80, 40); f.push(); f.translate(65, 8); f.rotate((acaso() - 0.5) * 0.3); f.rect(-23, -7, 46, 15); f.pop(); f.fill(205, 196, 150, 190); f.push(); f.translate(64, 6); f.rotate((acaso() - 0.5) * 0.3); f.rect(-22, -7, 44, 14); f.pop(); };
  const escrever = (f, linhas, tam = 19, cor = [28, 26, 40]) => {
    f.fill(cor[0], cor[1], cor[2], 230); f.textAlign(LEFT, TOP); f.textFont(FONTE_MAO); f.textSize(tam);
    linhas.forEach((l, k) => { f.push(); f.translate(12 + acaso() * 6, 32 + k * (tam + 9)); f.rotate((acaso() - 0.5) * 0.07); f.text(l, 0, 0); f.pop(); });
  };
  const bilhete = (linhas, desenho) => {
    const f = createGraphics(128, 176);
    const cor = [[232, 226, 204], [226, 222, 196], [238, 234, 218]][Math.floor(acaso() * 3)];
    const fazer = () => {
      papel(f, cor);
      for (let y = 40; y < 176; y += 17) { f.fill(130, 150, 190, 60); f.rect(0, y, 128, 1); }
      f.fill(190, 90, 90, 70); f.rect(16, 0, 1, 176);                // a margem
      if (linhas) escrever(f, linhas);
      if (desenho) desenho(f);
      fita(f);
    };
    fazer(); f.refazer = fazer;
    return f;
  };
  // um bilhete de riscos: os dias contados
  const dias = (f) => {
    f.stroke(30, 28, 40, 210); f.strokeWeight(2);
    let n = 0;
    for (let lin = 0; lin < 4; lin++) for (let gr = 0; gr < 3; gr++) {
      if (lin === 3 && gr > 1) break;
      const x0 = 18 + gr * 36, y0 = 40 + lin * 32;
      for (let i = 0; i < 4; i++) f.line(x0 + i * 6, y0, x0 + i * 6 + (acaso() - 0.5) * 3, y0 + 22);
      f.line(x0 - 3, y0 + 18, x0 + 24, y0 + 4); n++;
    }
    f.noStroke(); f.fill(28, 26, 40, 220); f.textFont(FONTE_MAO); f.textSize(22); f.textAlign(LEFT, TOP); f.text('?', 92, 132);
  };
  // um mapa rabiscado, que não confere com nada
  const mapa = (f) => {
    f.stroke(30, 30, 70, 200); f.strokeWeight(1.6); f.noFill();
    let x = 30, y = 50;
    f.beginShape(); f.vertex(x, y);
    for (let i = 0; i < 9; i++) { if (i % 2) x = 16 + acaso() * 96; else y = Math.min(150, y + 8 + acaso() * 18); f.vertex(x, y); }
    f.endShape();
    f.line(x - 6, y - 6, x + 6, y + 6); f.line(x - 6, y + 6, x + 6, y - 6);
    f.noStroke(); f.fill(30, 30, 70, 220); f.textFont(FONTE_MAO); f.textSize(12); f.textAlign(LEFT, TOP); f.text('aqui?', x > 70 ? x - 42 : x + 9, y + 6);
    escrever(f, ['W ≠ W'], 15);
  };
  // ---- o atlas dos detalhes (ATLAS): tomada, interruptor, grelhas e manchas.
  // As manchas têm fundo transparente; as outras peças ocupam o retângulo todo.
  {
    const f = createGraphics(512, 512), g = f.drawingContext;
    f.pixelDensity(1); f.clear(); f.noStroke();
    const espelho = (x, y, w, h, cor, r = 6) => {      // um espelho de plástico amarelado
      f.fill(cor[0] - 40, cor[1] - 40, cor[2] - 45); f.rect(x, y, w, h);
      const gr = g.createLinearGradient(x, y, x + w, y + h);
      gr.addColorStop(0, `rgb(${cor[0] + 10},${cor[1] + 10},${cor[2] + 8})`); gr.addColorStop(1, `rgb(${cor[0] - 18},${cor[1] - 20},${cor[2] - 26})`);
      g.fillStyle = gr; g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, r); g.fill();
      sujeira(f, w, h, 50, [90, 80, 50, 50], 1.5);
    };
    // a tomada: dois rebaixos sextavados com três furos (o padrão brasileiro)
    const PL = [226, 218, 192];
    f.push(); espelho(0, 0, 64, 96, PL); f.pop();
    for (const cy of [28, 68]) {
      f.fill(196, 188, 162); f.beginShape();
      for (let i = 0; i < 6; i++) f.vertex(32 + 15 * Math.cos(i * Math.PI / 3 + Math.PI / 6), cy + 15 * Math.sin(i * Math.PI / 3 + Math.PI / 6));
      f.endShape(CLOSE);
      f.fill(30, 28, 24); f.circle(25, cy - 2, 5); f.circle(39, cy - 2, 5); f.circle(32, cy + 7, 5);
    }
    f.fill(150, 140, 110); f.circle(32, 48, 4);
    // o interruptor: uma tecla, meio encardida onde se aperta
    f.push(); f.translate(64, 0); espelho(0, 0, 64, 96, PL);
    f.fill(170, 162, 138); f.rect(20, 22, 24, 52, 3); f.fill(236, 230, 208); f.rect(21, 23, 22, 30, 3);
    f.fill(120, 105, 75, 70); f.ellipse(32, 46, 16, 12);
    f.fill(150, 140, 110); f.circle(32, 10, 4); f.circle(32, 86, 4); f.pop();
    // a grelha de ventilação, de metal pintado, com poeira presa nas aletas
    f.push(); f.translate(128, 0);
    f.fill(160, 152, 128); f.rect(0, 0, 256, 64); f.fill(196, 188, 160); f.rect(4, 4, 248, 56);
    for (let y = 10; y < 56; y += 7) { f.fill(40, 36, 28); f.rect(10, y, 236, 3.5); f.fill(120, 110, 85, 160); f.rect(10, y + 3.5, 236, 1); }
    sujeira(f, 256, 64, 90, [70, 60, 40, 80], 2); f.pop();
    // a grelha do forro: quadrados de alumínio
    f.push(); f.translate(384, 0);
    f.fill(170, 168, 160); f.rect(0, 0, 128, 128); f.fill(205, 203, 196); f.rect(5, 5, 118, 118);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { f.fill(35, 34, 32); f.rect(12 + i * 13.5, 12 + j * 13.5, 9, 9); }
    for (let i = 0; i < 30; i++) { f.fill(60, 55, 45, 50 * acaso()); f.circle(64 + (acaso() - 0.5) * 120, 64 + (acaso() - 0.5) * 120, 4 + acaso() * 14); }
    f.pop();
    // as manchas: uma mancha de água é clara por dentro e escura na borda (a linha
    // onde a água secou), com algumas linhas de escorrido
    const mancha = (cx, cy, r0, n, cor, borda) => {
      for (let i = 0; i < n; i++) {
        const a = acaso() * Math.PI * 2, rr = r0 * Math.sqrt(acaso()), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.8, r = r0 * (0.25 + acaso() * 0.4);
        f.fill(cor[0], cor[1], cor[2], cor[3] * (0.4 + acaso() * 0.6)); f.circle(x, y, r * 2);
        if (borda) { f.noFill(); f.stroke(borda[0], borda[1], borda[2], borda[3] * acaso()); f.strokeWeight(1 + acaso() * 1.5); f.circle(x, y, r * 2); f.noStroke(); }
      }
    };
    g.save(); g.beginPath(); g.rect(0, 128, 256, 256); g.clip();
    g.filter = 'blur(3px)'; mancha(128, 150, 95, 26, [110, 85, 40, 40], null); g.filter = 'none';
    mancha(128, 150, 80, 12, [120, 92, 45, 14], [95, 70, 30, 120]);
    for (let i = 0; i < 9; i++) {                       // o escorrido
      const x = 50 + acaso() * 156, y0 = 170 + acaso() * 40, comp = 60 + acaso() * 150;
      for (let y = y0; y < y0 + comp && y < 380; y += 2) { const t = (y - y0) / comp; f.fill(100, 75, 35, 55 * (1 - t)); f.circle(x + Math.sin(y * 0.05) * 1.5, y, 5 * (1 - t) + 1.5); }
    }
    g.restore();
    g.save(); g.beginPath(); g.rect(256, 128, 256, 256); g.clip();
    g.filter = 'blur(4px)'; mancha(384, 384, 130, 30, [80, 78, 50, 38], null); g.filter = 'none';
    mancha(384, 384, 110, 14, [85, 80, 50, 14], [70, 65, 40, 110]);
    for (let i = 0; i < 260; i++) { const x = 256 + acaso() * 256, y = 384 - 160 * Math.pow(acaso(), 1.6); f.fill(40, 50, 30, 120 * acaso()); f.circle(x, y, 0.8 + acaso() * 2.6); }   // o mofo
    g.restore();
    for (const [x0, cor] of [[0, [115, 88, 40]], [128, [95, 80, 45]]]) {   // goteiras no forro: anéis
      g.save(); g.beginPath(); g.rect(x0, 384, 128, 128); g.clip();
      g.filter = 'blur(2px)'; mancha(x0 + 64, 448, 40, 10, [...cor, 32], null); g.filter = 'none';
      for (let k = 0; k < 4; k++) { f.noFill(); f.stroke(cor[0] - 20, cor[1] - 20, cor[2] - 10, 70 - k * 12); f.strokeWeight(1.5); f.ellipse(x0 + 64 + (acaso() - 0.5) * 8, 448 + (acaso() - 0.5) * 8, 30 + k * 22 + acaso() * 8, 26 + k * 20 + acaso() * 8); }
      f.noStroke(); g.restore();
    }
    texDetalhes = f;
  }
  texPlacas = [placa('SAÍDA', 1), placa('SAÍDA', -1),
    bilhete(['NÃO', 'OLHE', 'PARA', 'TRÁS']), bilhete(['VOCÊ', 'JÁ', 'PASSOU', 'AQUI']),
    bilhete(['CONTE', 'AS', 'LUZES']), bilhete(['A PORTA', 'MUDA', 'DE LUGAR']),
    bilhete(['NÃO É', 'O MESMO', 'CORREDOR']), bilhete(['GIRE', 'E', 'VOLTE']),
    bilhete(null, dias), bilhete(null, mapa)];
  // a letra dos bilhetes vem da internet: quando chegar, eles são reescritos
  if (document.fonts) document.fonts.load('20px "Special Elite"').then(() => { sem = 977; for (const t of texPlacas) if (t.refazer) t.refazer(); }).catch(() => {});
}

// ================================================================ o som ===
// O zumbido das lâmpadas fluorescentes: 60 Hz e harmônicos, mais alto perto de
// uma luminária acesa.
// Web Audio puro, ligado no primeiro clique ou tecla (o navegador exige um gesto).
let som = null;
function iniciarSom() {
  if (som) { if (som.ac.state === 'suspended') som.ac.resume(); return; }
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const ganho = ac.createGain(); ganho.gain.value = 0; ganho.connect(ac.destination);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 480; filtro.connect(ganho);
    for (const [hz, g, tipo] of [[60, 0.5, 'triangle'], [120, 0.3, 'sawtooth'], [180, 0.08, 'sine'], [240.6, 0.04, 'sine']]) {
      const o = ac.createOscillator(); o.type = tipo; o.frequency.value = hz;
      const gg = ac.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(filtro); o.start();
    }
    // os efeitos (passos, estalos, portas) vão para um ganho geral, com um pouco
    // de eco de sala: um "convolver" com um impulso de ruído que decai em ~1 s
    const efeitos = ac.createGain(); efeitos.gain.value = 0;
    // um limitador na saída: vários sons juntos não estouram
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.15;
    efeitos.connect(lim); lim.connect(ac.destination);
    const eco = ac.createConvolver(), seco = ac.createGain(), molhado = ac.createGain();
    const n = Math.floor(ac.sampleRate * 1.1), imp = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    eco.buffer = imp; seco.gain.value = 1; molhado.gain.value = 0.22;
    seco.connect(efeitos); eco.connect(molhado); molhado.connect(efeitos);
    // um segundo de ruído branco, para os passos e os estalos
    const rb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), rd = rb.getChannelData(0);
    for (let i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;
    // o CHIADO de uma luminária com defeito (as que piscam): o reator zumbindo
    // áspero em 120 Hz, mais agudo que o zumbido de fundo; o volume é mexido a
    // cada quadro (somDoChiado), com tremidas
    const chiado = ac.createGain(); chiado.gain.value = 0;
    const fc = ac.createBiquadFilter(); fc.type = 'lowpass'; fc.frequency.value = 1400; fc.Q.value = 0.5;
    fc.connect(chiado); chiado.connect(seco);
    som = { ac, ganho, efeitos, saida: lim, entrada: [seco, eco], ruido: rb, chiado, amostras: {} };
    // os sons gravados (assets/sons.js): decodificados aqui; enquanto não chegam
    // (ou se faltarem), os sintetizados ficam no lugar
    const S = window.SONS_DECOSTAS || {};
    for (const [k, url] of Object.entries(S)) {
      const bin = atob(url.split(',')[1]), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      ac.decodeAudioData(u8.buffer).then(b => {
        som.amostras[k] = b;
        if (k === 'chiado') { const f = ac.createBufferSource(); f.buffer = b; f.loop = true; f.connect(fc); f.start(); }
      }).catch(() => {});
    }
  } catch (e) { som = null; }
}
let mudo = false;
function volumeDoSom(v) {
  if (!som) return;
  som.ganho.gain.setTargetAtTime(mudo ? 0 : v * 0.09 * opcoes.volume / 0.7, som.ac.currentTime, 0.04);
  som.efeitos.gain.setTargetAtTime(mudo || estado !== 'jogo' ? 0 : opcoes.volume, som.ac.currentTime, 0.05);
}
// Um som curto: ruído filtrado (tipo, frequência, Q) com um envelope (ataque e
// queda, em s) e volume; opcionalmente um tom (hz) junto. Toca agora + atraso.
function tocar({ filtro = 'lowpass', hz = 800, q = 0.7, ataque = 0.004, queda = 0.12, vol = 0.3, tom = 0, tomVol = 0, atraso = 0, taxa = 1 }) {
  if (!som || mudo || som.ac.state !== 'running') return;
  const ac = som.ac, t = ac.currentTime + atraso, env = ac.createGain();
  env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vol, t + ataque); env.gain.exponentialRampToValueAtTime(0.0005, t + ataque + queda);
  for (const e of som.entrada) env.connect(e);
  const r = ac.createBufferSource(); r.buffer = som.ruido; r.playbackRate.value = taxa;
  const f = ac.createBiquadFilter(); f.type = filtro; f.frequency.value = hz; f.Q.value = q;
  r.connect(f); f.connect(env); r.start(t, Math.random() * 0.5); r.stop(t + ataque + queda + 0.05);
  if (tom) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(tom, t); o.frequency.exponentialRampToValueAtTime(tom * 0.6, t + queda);
    g.gain.value = tomVol; o.connect(g); g.connect(env); o.start(t); o.stop(t + ataque + queda + 0.05);
  }
}
// toca uma amostra gravada (com volume, velocidade e um passa-baixa); false se
// ela ainda não está pronta
function tocarAmostra(nome, { vol = 0.3, taxa = 1, hz = 20000, eco = true } = {}) {
  if (!som || mudo || som.ac.state !== 'running') return true;
  const b = som.amostras[nome];
  if (!b) return false;
  const ac = som.ac, r = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  r.buffer = b; r.playbackRate.value = taxa; f.type = 'lowpass'; f.frequency.value = hz; g.gain.value = vol;
  r.connect(f); f.connect(g); g.connect(som.entrada[0]); if (eco) g.connect(som.entrada[1]);
  r.start();
  return true;
}
// o chiado: a luminária que pisca mais perto, na camada em que se está (na volta
// do toro mais perto); some a 2,5 células e quando ela apaga, e treme um pouco
function somDoChiado() {
  if (!som || som.ac.state !== 'running') return;
  let v = 0;
  if (estado === 'jogo') {
    const { A, mix } = temasEmUso(), t = A.tema, [es, et] = EIXOS_TELA[A.o], N = tamanhos(), P = [jogador.x, jogador.z, jogador.w];
    const vol = (u, L) => u - L * Math.round(u / L);
    for (const lp of t.lampadas) if (lp.pisca && acesa(lp)) {
      const d = Math.hypot(vol((lp.a + 0.5) * CEL - P[es], N[es] * CEL), vol((lp.b + 0.5) * CEL - P[et], N[et] * CEL), ALTURA - OLHO);
      v = Math.max(v, Math.max(0, 1 - d / (2 * CEL)) ** 2);
    }
    v *= (1 - mix) * (0.85 + 0.15 * Math.sin(relogio * 7.3)) * 0.035;
  }
  som.chiado.gain.setTargetAtTime(v, som.ac.currentTime, 0.015);
}
// os PASSOS no carpete: um baque abafado e um raspado, a cada meio ciclo do
// balanço (quando a cabeça está mais baixa), com o volume da velocidade
let ultimoPasso = 0;
function somDosPassos() {
  const k = Math.floor(balanco.fase / Math.PI);
  if (k === ultimoPasso) return;
  ultimoPasso = k;
  if (balanco.forca < 0.25) return;
  const v = 0.2 * balanco.forca, var_ = 0.85 + Math.random() * 0.3;
  // na piscina: o passo na água (um chape: ruído filtrado, com um tom grave)
  if (salaoDoJogador() === 'piscina') {
    tocar({ filtro: 'bandpass', hz: 900 + Math.random() * 500, q: 0.6, ataque: 0.01, queda: 0.28, vol: 0.09 * balanco.forca });
    tocar({ filtro: 'highpass', hz: 3000, q: 0.5, ataque: 0.02, queda: 0.18, vol: 0.03 * balanco.forca, atraso: 0.05 });
    return;
  }
  // o passo gravado (tecido), abafado como no carpete; senão, o sintetizado
  if (tocarAmostra('passo' + (1 + Math.floor(Math.random() * 4)), { vol: 0.16 * balanco.forca, taxa: 0.8 + Math.random() * 0.15, hz: 900, eco: false })) return;
  tocar({ filtro: 'lowpass', hz: 260 * var_, q: 0.8, ataque: 0.006, queda: 0.11, vol: v, tom: 70 * var_, tomVol: 0.6 });
  tocar({ filtro: 'bandpass', hz: 1500 * var_, q: 0.6, ataque: 0.015, queda: 0.08, vol: v * 0.22, atraso: 0.02 });
}
// o ESTALO de uma luminária perto que pisca: um clique seco e um "tink" de vidro
let ultimoEstalo = -99;
function somDoEstalo(dist, acendeu) {
  if (relogio - ultimoEstalo < 0.6) return;     // uma piscada com tremidas: um estalo só
  ultimoEstalo = relogio;
  const v = Math.max(0, 1 - dist / (3 * CEL)) * 0.12;
  if (v < 0.02) return;
  tocar({ filtro: 'highpass', hz: 2500, q: 0.5, ataque: 0.001, queda: 0.03, vol: v });
  if (acendeu) tocar({ filtro: 'bandpass', hz: 4200, q: 8, ataque: 0.002, queda: 0.18, vol: v * 0.5, atraso: 0.01 });
}
// uma PORTA instável que muda fora de vista: um baque grave e abafado, que se
// ouve de longe (é o que dá a pista de que o labirinto mudou)
let ultimaPorta = -99;
function somDaPorta(dist) {
  // não a cada troca: só as perto, e no máximo uma a cada 12 s, metade das vezes
  if (dist > 4 * CEL || relogio - ultimaPorta < 12 || Math.random() < 0.5) return;
  ultimaPorta = relogio;
  const v = Math.max(0, 1 - dist / (6 * CEL)) * 0.16;
  if (v < 0.01) return;
  const abafa = 120 + 500 * Math.max(0, 1 - dist / (4 * CEL));
  if (tocarAmostra('porta', { vol: v * 1.4, taxa: 0.85 + Math.random() * 0.1, hz: abafa })) return;
  tocar({ filtro: 'lowpass', hz: abafa, q: 1.2, ataque: 0.01, queda: 0.45, vol: v, tom: 52, tomVol: 0.9, taxa: 0.5 });
}



// ============================================================== portais ===
// Uma BOCA é uma passagem aberta (de uma camada l) vista como portal: centro c
// em (x, z), normal n (da célula "atrás" para a "frente"), meia largura, e o
// destino: outra boca e a matriz M (2 × 2) que leva direções daqui para lá. M é
// uma rotação, ou, no portal espelhado, uma reflexão. Um ponto p perto desta
// boca corresponde a alvo.c + M (p − c) do outro lado: atravessar é só aplicar
// isso ao jogador, e ver através é desenhar o mundo a partir desse mesmo ponto
// levado. Os portais só valem na orientação 1, parada (s = x e t = z).

function bocaDaPassagem(tipo, i, j, l, inverte) {
  let c, n, a, b;
  if (tipo === 'L') { c = [(i + 1) * CEL, (j + 0.5) * CEL]; n = [1, 0]; a = [i, j, l]; b = [md(i + 1, COLS), j, l]; }
  else { c = [(i + 0.5) * CEL, (j + 1) * CEL]; n = [0, 1]; a = [i, j, l]; b = [i, md(j + 1, LINS), l]; }
  if (inverte) { n = [-n[0], -n[1]]; [a, b] = [b, a]; }
  return { tipo, i, j, l, c, n, atras: a, frente: b, meia: CEL / 2 - ESPESSURA / 2 };
}
// a matriz que leva a direção n1 em n2: uma rotação, ou uma reflexão (espelho)
function matrizEntre(n1, n2, espelho) {
  const f = Math.atan2(n2[1], n2[0]) - Math.atan2(n1[1], n1[0]), cs = Math.cos(f), sn = Math.sin(f);
  let M = [cs, -sn, sn, cs];
  if (espelho) {          // F = 2 n2 n2ᵀ − I deixa n2 e inverte o lado
    const F = [2 * n2[0] * n2[0] - 1, 2 * n2[0] * n2[1], 2 * n2[0] * n2[1], 2 * n2[1] * n2[1] - 1];
    M = [F[0] * M[0] + F[1] * M[2], F[0] * M[1] + F[1] * M[3], F[2] * M[0] + F[3] * M[2], F[2] * M[1] + F[3] * M[3]];
  }
  return M.map(v => Math.round(v * 1e9) / 1e9);
}
const aplicarM = (M, v) => [M[0] * v[0] + M[1] * v[1], M[2] * v[0] + M[3] * v[1]];
function ligar(p, q, espelho, cor) {
  const M = matrizEntre(p.n, q.n, espelho);
  p.alvo = q; p.M = M; q.alvo = p; q.M = [M[0], M[2], M[1], M[3]];   // a inversa de uma matriz ortogonal é a transposta
  p.espelho = q.espelho = espelho; p.cor = q.cor = cor;
  bocas.push(p, q);
}
// o ponto p (perto da boca b, na cópia deslocada de off) levado para o outro lado
function levar(b, p, off = [0, 0]) {
  const r = aplicarM(b.M, [p[0] - b.c[0] - off[0], p[1] - b.c[1] - off[1]]);
  return [b.alvo.c[0] + r[0], b.alvo.c[1] + r[1]];
}
function distToro(a, b) {
  const dx = Math.abs(a[0] - b[0]) % LARG(), dz = Math.abs(a[1] - b[1]) % PROF();
  return Math.hypot(Math.min(dx, LARG() - dx), Math.min(dz, PROF() - dz));
}

// A saída é alcançável? Busca em largura pelas células (i, j, l), pelas
// passagens abertas (as portas instáveis contam como fechadas: o pior caso).
// Um portal acrescenta uma ligação (para o outro lado dele) e não tira
// nenhuma: com a fatia girada, a passagem leva à vizinha de sempre.
function alcancavel() {
  const porPassagem = new Map(bocas.map(b => [chave(b.tipo, b.i, b.j, b.l), b]));
  const visto = cubo(COLS, LINS, NW, false), fila = [entrada];
  visto[entrada[0]][entrada[1]][entrada[2]] = true;
  const marcar = q => { if (!visto[q[0]][q[1]][q[2]]) { visto[q[0]][q[1]][q[2]] = true; fila.push(q); } };
  while (fila.length) {
    const c = fila.shift();
    if (mesma(c, saida)) return true;
    for (const [t, a, b, l, para] of passagens(...c)) {
      if (parede[t][a][b][l] || ehInstavel(t, a, b, l)) continue;
      marcar(para);
      const boca = porPassagem.get(chave(t, a, b, l));
      if (boca) marcar(mesma(c, boca.atras) ? boca.alvo.frente : boca.alvo.atras);
    }
  }
  return false;
}

// As duas quinas da passagem (t, i, j, l) precisam de parede firme: a parede
// alinhada com a boca fechada em cada ponta, e nenhuma porta instável encostada. A boca do
// portal vai até as quinas, e quem cobre a emenda ali é a parede que encosta; se
// ela some (porta instável aberta) ou não existe, através do portal aparece a
// ponta da parede do outro lado, como um poste solto no meio do chão.
// Quina (X, Z): o ponto (X·CEL, Z·CEL). Encostam nela as paredes L (i+1 = X,
// j = Z−1 ou Z) e S (j+1 = Z, i = X−1 ou X).
function quinasFirmes(t, i, j, l) {
  const quinas = t === 'L' ? [[i + 1, j], [i + 1, j + 1]] : [[i, j + 1], [i + 1, j + 1]];
  return quinas.every(([X, Z]) => {
    const enc = [['L', X - 1, Z - 1], ['L', X - 1, Z], ['S', X - 1, Z - 1], ['S', X, Z - 1]]
      .map(([tt, a, b]) => [tt, md(a, COLS), md(b, LINS)])
      .filter(([tt, a, b]) => !(tt === t && a === i && b === j));
    if (enc.some(([tt, a, b]) => ehInstavel(tt, a, b, l))) return false;
    // a parede ALINHADA com a boca, do outro lado da quina, existe e é firme: o
    // prolongamento do plano da boca fica dentro dela (a luz do portal usa esse plano)
    const [ta, aa, ba] = t === 'L' ? ['L', i, Z === j ? j - 1 : j + 1] : ['S', X === i ? i - 1 : i + 1, j];
    return parede[ta][md(aa, COLS)][md(ba, LINS)][l];
  });
}
function gerarPortais() {
  bocas = [];
  // pares de passagens abertas da mesma camada, longe da entrada e da saída
  const proibida = c => mesma(c, entrada) || mesma(c, saida);
  const cand = [];
  for (let i = 0; i < COLS; i++) for (let j = 0; j < LINS; j++) for (let l = 0; l < NW; l++) for (const t of ['L', 'S']) {
    if (parede[t][i][j][l] || ehInstavel(t, i, j, l)) continue;
    if (!quinasFirmes(t, i, j, l)) continue;
    const b = bocaDaPassagem(t, i, j, l, Math.random() < 0.5);
    if (!proibida(b.atras) && !proibida(b.frente)) cand.push(b);
  }
  const cores = ['#c79bff', '#ff9a6a', '#7affb0', '#ffe07a'];
  const pares = 2 + Math.min(2, Math.floor(nivel / 2));
  const longe = (a, b) => a.l !== b.l || distToro(a.c, b.c) > 1.6 * CEL;
  for (let k = 0, t = 0; k < pares && t < 2000; t++) {
    const p = cand[Math.floor(Math.random() * cand.length)], q = cand[Math.floor(Math.random() * cand.length)];
    if (!p || !q || p === q || !bocas.every(u => longe(u, p) && longe(u, q))) continue;
    // os dois lados ficam na mesma camada: mudar de camada (de w) é sempre trocando
    // de orientação, nunca por um portal
    if (p.l !== q.l || distToro(p.c, q.c) < 2.5 * CEL) continue;
    // o primeiro par é o espelhado; os outros giram (quase nunca ficam retos)
    ligar(p, q, k === 0, cores[k % cores.length]);
    k++;
  }
}

// ---------------------------------------------------- ver através deles ---
// Os dois shaders. sombraCorte é o material padrão do p5 com um plano de corte
// vertical: descarta o que fica do lado do olho virtual. sombraPortal pinta a
// boca com o framebuffer, lido na mesma posição da tela (gl_FragCoord): a
// imagem do outro lado se encaixa pixel a pixel, de qualquer ângulo.

function criarSombras() {
  // O mesmo shader pinta o chão, o forro e as paredes FIEL À GEOMETRIA: cada
  // pixel volta da fatia (s, y, t) para o ponto 4D (x, z, w) em que está, e a
  // cor depende só desse ponto. O mesmo lugar do 4D tem sempre a mesma cara, em
  // qualquer orientação e durante o giro. uTipo: 0 deixa a cor como veio
  // (placas, luminárias, porta); 1 chão; 2 forro; 3, 4 e 5 paredes de x, z e w.
  //  - Chão e forro: um padrão sólido em (x, z, w), lido da textura em
  //    (x + w, z + 2w): coeficientes inteiros, para o toro não ter emenda.
  //  - Forro: as juntas das placas são os planos x, z e w múltiplos de 60. As
  //    de w (que só aparecem com a fatia girada) têm um tom mais frio.
  //  - Paredes: o papel de parede, ao longo das duas direções do chão que a
  //    parede ocupa. As paredes de w estão de cabeça para baixo (o rodapé no
  //    alto, a umidade escorrendo do forro) e num tom frio.
  sombraCorte = baseMaterialShader().modify({
    vertexDeclarations: 'OUT vec3 vMundo; OUT vec3 vNormalM; OUT vec3 vOlhoD; uniform float uAndar;',
    fragmentDeclarations: `IN vec3 vMundo; IN vec3 vNormalM; IN vec3 vOlhoD; uniform vec4 uCorte;
      uniform float uAndar; uniform vec4 uPoco; uniform vec2 uPocoP;   // o poço (ver cenaLabirinto e foraDoPoco)
      // os salões da camada com cara própria: (centro, meia largura) e o tipo
      // (1: piscina, 2: escuro), repetidos a cada período uPocoP; uTempoC: o relógio
      uniform vec4 uSalR[4]; uniform vec4 uSalT; uniform float uTempoC;
      uniform float uTipo, uCel, uAlt; uniform vec3 uO, uA, uB;
      uniform sampler2D uParede, uChao, uTeto;
      // as texturas fotográficas (uReal = 1 quando carregaram)
      // (as placas de vídeo aceitam 16 texturas por shader, e o p5 usa 3: a cor do
      // carpete e a do forro entram em uChao e uTeto, no lugar das do código)
      uniform sampler2D uForroN, uCarpeteN, uParedeN, uMofo; uniform float uReal;
      // um normal do mapa (convenção GL) virado para o mundo: T = direção de u,
      // B = "para cima" na imagem, N = a normal da superfície; f = força do relevo
      vec3 relevo(sampler2D M, vec2 uv, vec3 T, vec3 B, vec3 N, float f) {
        vec3 n = TEXTURE(M, uv).xyz * 2.0 - 1.0;
        return normalize(T * n.x * f + B * n.y * f + N * max(n.z, 0.2));
      }
      float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      // ---- a luz e a cara de cada CAMADA ----
      // Cada camada (orientação + posição no eixo escondido) tem o seu tema e as
      // suas luminárias, numa grade 2D da própria fatia: uma textura, um pixel por
      // célula (vermelho: acesa; verde: o eixo; azul: existe). Durante o giro, os
      // temas da origem (A) e do destino (B) se misturam com o peso uMix.
      uniform sampler2D uLampA, uLampB; uniform vec2 uGradeA, uGradeB;
      uniform vec3 uAxA, uBxA, uAxB, uBxB;             // os eixos (s, t) de cada camada, no 4D
      uniform vec3 uLuzA, uLuzB, uAmbA, uAmbB;         // a cor da luz, a luz ambiente
      uniform float uForA, uForB, uMix;
      uniform sampler2D uParA, uParB;                  // as paredes de cada camada (+s, +t)
      // a sombra de contato (oclusão ambiente) perto das paredes da camada: no
      // chão e no forro, perto de cada parede da célula; nas paredes, perto do
      // chão, do forro e das paredes que encontram esta numa quina
      float sombraCamada(sampler2D P, vec2 G, vec3 ax, vec3 bx, vec3 p, vec3 Nf) {
        vec2 q = vec2(dot(p, ax), dot(p, bx)), base = floor(q / uCel);
        float m = 12.0;                                        // meia espessura da parede
        // a menor distância às paredes de cada direção (como retângulos, para a
        // sombra contornar as pontas), nas 3 × 3 células em volta
        float dS = 1e4, dT = 1e4;                              // paredes de normal s / de normal t
        bool parede = abs(Nf.y) < 0.5, normalS = abs(Nf.x) > 0.5;
        vec2 n2 = Nf.xz;                                       // a normal da parede, na camada
        for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
          vec2 c = base + vec2(float(a), float(b));
          vec4 w = TEXTURE(P, (mod(c, G) + 0.5) / G);
          // numa parede, as do outro lado dela não fazem quina com esta face
          vec2 cS = vec2((c.x + 1.0) * uCel, (c.y + 0.5) * uCel), cT = vec2((c.x + 0.5) * uCel, (c.y + 1.0) * uCel);
          if (parede && dot(cS - q, n2) < 0.0) w.r = 0.0;
          if (parede && dot(cT - q, n2) < 0.0) w.g = 0.0;
          if (w.r > 0.5) {   // parede do lado +s: em s = (c.x+1)·CEL, ao longo de t
            vec2 d = abs(q - cS) - vec2(m, 0.5 * uCel);
            dS = min(dS, length(max(d, 0.0)));
          }
          if (w.g > 0.5) {   // parede do lado +t: em t = (c.y+1)·CEL, ao longo de s
            vec2 d = abs(q - cT) - vec2(0.5 * uCel, m);
            dT = min(dT, length(max(d, 0.0)));
          }
        }
        float R = parede ? 90.0 : 110.0, a = 1.0, mn = parede ? 0.72 : 0.62;
        // nas paredes, a própria (e as alinhadas a ela) não contam: só as que fazem quina
        // no chão e no forro, só a parede mais próxima conta (as sombras não se
        // multiplicam): uma parede escondida atrás de outra não aparece como mancha
        float dd = parede ? (normalS ? dT : dS) : min(dS, dT);
        a = mix(mn, 1.0, sqrt(smoothstep(0.0, R, dd)));
        return a;
      }
      uniform vec3 uN, uSaida;
      uniform float uLuzY, uSaidaI, uForca, uTetoLuz; uniform vec2 uOlho, uNevoa; uniform vec3 uOlhoM;
      float queda(float d) { return 1.0 / (1.0 + 0.0011 * d + 0.0000035 * d * d); }
      // as bocas de portal da camada (só na orientação 1 parada): centro (x, z) e
      // normal; a matriz M (daqui para lá); o centro da outra ponta e a meia largura
      uniform float uNB; uniform vec4 uBocaA[8], uBocaM[8], uBocaB[8]; uniform vec2 uToro; uniform vec3 uToro3;
      vec2 volta2(vec2 d) { return d - uToro * floor(d / uToro + 0.5); }
      // o peso da boca i para um ponto a d do centro dela: 1 na frente da
      // abertura, caindo suave até zero logo depois das quinas (onde o plano já
      // está dentro da parede alinhada) e a 2,5 células de distância
      float pesoBoca(int i, vec2 d) {
        vec2 n = uBocaA[i].zw;
        float dt = abs(dot(d, vec2(-n.y, n.x))), dn = abs(dot(d, n));
        return (1.0 - smoothstep(uBocaB[i].w, uBocaB[i].w + 0.75 * uCel, dt)) * (1.0 - smoothstep(2.0 * uCel, 2.5 * uCel, dn));
      }
      // o peso com que a luminária em a + e está "além" da boca i, vista de a:
      // do outro lado do plano dela, perto dela
      float pesoAlem(int i, vec2 a, vec2 e) {
        vec2 c = uBocaA[i].xy, n = uBocaA[i].zw, d = volta2(a - c);
        if (dot(d, n) * dot(d + e, n) >= 0.0) return 0.0;
        return pesoBoca(i, d);
      }
      // a luminária da camada (textura T, grade G) na célula c
      vec4 lampada(sampler2D T, vec2 G, vec2 c) { return TEXTURE(T, (mod(c, G) + 0.5) / G); }
      // a luz de uma luminária a um deslocamento e (no plano da tela)
      float umaLuz(vec4 lp, vec2 e, vec3 pos, vec3 N) {
        if (lp.b < 0.5) return 0.0;
        vec3 Lv = vec3(e.x, uLuzY - pos.y, e.y);
        float d = length(Lv);
        float corte = 1.0 - smoothstep(2.0 * uCel, 2.5 * uCel, length(e));   // sem degrau ao mudar de célula
        return lp.r * max(dot(N, Lv / d), 0.0) * queda(d) * corte;
      }
      // a soma das luminárias de uma camada, vistas do ponto p (4D) / pos (tela)
      float somaCamada(sampler2D T, vec2 G, vec3 ax, vec3 bx, vec3 p, vec3 pos, vec3 N, bool comPortais) {
        vec2 q = vec2(dot(p, ax), dot(p, bx));            // este ponto, em coordenadas da camada
        vec2 base = floor(q / uCel);
        float L = 0.0;
        // perto de alguma boca de portal? (senão, as contas dos portais não rodam)
        bool pertoBoca = false;
        if (comPortais) for (int i = 0; i < 8; i++) { if (float(i) >= uNB) break; if (pesoBoca(i, volta2(pos.xz - uBocaA[i].xy)) > 0.001) pertoBoca = true; }
        for (int a = -3; a <= 3; a++) for (int b = -3; b <= 3; b++) {
          vec2 c = base + vec2(float(a), float(b));
          vec2 dq = (c + 0.5) * uCel - q;
          // fora do alcance (as luminárias somem até 2,5 células): nem lê a textura
          if (dot(dq, dq) > 6.25 * uCel * uCel) continue;
          vec4 lp = lampada(T, G, c);
          if (lp.b < 0.5) continue;                        // célula sem luminária
          vec3 d4 = dq.x * ax + dq.y * bx;
          vec2 e = vec2(dot(d4, uA), dot(d4, uB));        // na tela
          // perto de uma boca de portal, a luz de além do plano dela é trocada
          // pela do outro lado (abaixo), com o peso da boca
          float fica = 1.0;
          if (pertoBoca) for (int i = 0; i < 8; i++) { if (float(i) >= uNB) break; fica *= 1.0 - pesoAlem(i, pos.xz, e); }
          if (fica > 0.001) L += fica * umaLuz(lp, e, pos, N);
        }
        if (pertoBoca) for (int i = 0; i < 8; i++) {
          if (float(i) >= uNB) break;
          vec2 d = volta2(pos.xz - uBocaA[i].xy);
          if (pesoBoca(i, d) < 0.001) continue;
          mat2 M = mat2(uBocaM[i].x, uBocaM[i].z, uBocaM[i].y, uBocaM[i].w);   // colunas
          vec2 la = uBocaB[i].xy + M * d;                                          // este ponto, lá
          for (int a = -3; a <= 3; a++) for (int b = -3; b <= 3; b++) {
            vec2 cl = floor(la / uCel + vec2(float(a), float(b)));
            vec2 e = ((cl + 0.5) * uCel - la) * M;                                 // Mᵀ (...): a inversa
            if (dot(e, e) > 6.25 * uCel * uCel) continue;
            vec4 lp = lampada(T, G, cl);
            if (lp.b < 0.5) continue;
            float w = pesoAlem(i, pos.xz, e);
            if (w < 0.001) continue;
            L += w * umaLuz(lp, e, pos, N);
          }
        }
        return L;
      }
      vec3 luzAqui(vec3 p, vec3 pos, vec3 N) {
        vec3 L = uForA * somaCamada(uLampA, uGradeA, uAxA, uBxA, p, pos, N, uNB > 0.5) * uLuzA;
        if (uMix > 0.001) L = mix(L, uForB * somaCamada(uLampB, uGradeB, uAxB, uBxB, p, pos, N, false) * uLuzB, uMix);
        L *= uForca;
        // a saída, que pulsa: a cópia do toro mais perto deste pixel
        if (uSaidaI > 0.0) {
          vec3 dc = uSaida - p; dc -= uToro3 * floor(dc / uToro3 + 0.5);
          vec3 Lv = vec3(dot(dc, uA), -uAlt * 0.5 - pos.y, dot(dc, uB));
          float d = length(Lv);
          L += vec3(0.784, 0.769, 0.667) * uSaidaI * max(dot(N, Lv / d), 0.0) * queda(d);
        }
        // compressão suave: perto de muitas luminárias a luz chega perto de um
        // teto (uTetoLuz) em vez de estourar; com pouca luz, quase não muda
        return mix(uAmbA, uAmbB, uMix) + uTetoLuz * (vec3(1.0) - exp(-L / uTetoLuz));
      }
      // o painel de luz no forro, uma luminária de embutir: a moldura de metal
      // rente ao forro e, 12 acima, o difusor; entre os dois, as paredes do
      // vão (o refletor). Para saber o que se vê por um ponto da abertura, o raio
      // do olho segue até o plano do difusor (dp: o deslocamento em 4D até lá).
      // Devolve x = brilho da lâmpada, y = 1 na moldura, z = sombreado da parede
      // do vão (0 fora dela), w = o desenho do acrílico (prismas, as duas
      // lâmpadas tubulares, as pontas mais escuras)
      vec4 painel(sampler2D T, vec2 G, vec3 ax, vec3 bx, vec3 p, vec3 dp) {
        vec2 q = vec2(dot(p, ax), dot(p, bx)), c = floor(q / uCel);
        vec4 lp = lampada(T, G, c);
        if (lp.b < 0.5) return vec4(0.0, 0.0, 0.0, 1.0);
        vec2 d = q - (c + 0.5) * uCel, h = uReal > 0.5 ? (lp.g > 0.5 ? vec2(50.0, 25.0) : vec2(25.0, 50.0)) : (lp.g > 0.5 ? vec2(70.0, 30.0) : vec2(30.0, 70.0));
        vec2 ad = abs(d);
        if (ad.x > h.x + 3.5 || ad.y > h.y + 3.5) return vec4(0.0, 0.0, 0.0, 1.0);
        if (ad.x > h.x || ad.y > h.y) return vec4(0.0, 1.0, 0.0, 1.0);
        float acesa = 0.2 + 0.8 * lp.r;
        vec2 qd = d + vec2(dot(dp, ax), dot(dp, bx)), aq = abs(qd);
        if (aq.x > h.x || aq.y > h.y) {
          // a parede do vão: mais escura quanto mais funda (perto do difusor)
          vec2 ex = max(aq - h, 0.0), tot = max(abs(qd - d), vec2(0.001));
          float fundo = clamp(1.0 - max(ex.x / tot.x, ex.y / tot.y), 0.0, 1.0);
          return vec4(acesa, 0.0, mix(0.32, 0.85, fundo), 1.0);
        }
        vec2 l = qd / h;
        float curto = h.x < h.y ? l.x : l.y, longo = h.x < h.y ? l.y : l.x;
        float tubo = exp(-pow((abs(curto) - 0.45) / 0.22, 2.0));
        float pontas = smoothstep(0.80, 1.0, abs(longo)), bordas = smoothstep(0.85, 1.0, abs(curto));
        vec2 pr = step(vec2(0.8), fract(qd / 3.0));
        float desenho = 0.70 + 0.30 * tubo - 0.30 * pontas - 0.15 * bordas - 0.06 * max(pr.x, pr.y);
        return vec4(acesa, 0.0, 0.0, desenho);
      }
      float junta(float v) { float d = abs(fract(v / 60.0 + 0.5) - 0.5) * 60.0; return smoothstep(2.6, 1.4, d); }
      // o poço: no andar do jogador, o buraco some do chão e do forro; num andar de
      // baixo (ou de cima), só fica o que se vê PELO buraco: o raio do olho até o
      // ponto tem de cruzar o plano do chão (do forro) dentro do buraco. É um
      // "stencil" feito na conta, e descarta cedo quase tudo desses andares.
      // em que salão especial está este ponto (para as paredes, um pouco para
      // dentro, na direção da normal: a face de fora da parede do salão não conta)
      float salaoAqui(vec2 q) {
        for (int i = 0; i < 4; i++) {
          float tp = i == 0 ? uSalT.x : i == 1 ? uSalT.y : i == 2 ? uSalT.z : uSalT.w;
          if (tp < 0.5) continue;
          vec2 d = q - uSalR[i].xy;
          d -= uPocoP * floor(d / uPocoP + 0.5);
          if (abs(d.x) < uSalR[i].z && abs(d.y) < uSalR[i].w) return tp;
        }
        return 0.0;
      }
      // as manchas de luz da água no fundo (cáusticas): duas ondas cruzadas
      float caustica(vec2 q, float t) {
        float a = sin(q.x * 0.045 + t * 1.3 + sin(q.y * 0.031 + t * 0.7) * 2.0);
        float b = sin(q.y * 0.052 - t * 1.1 + sin(q.x * 0.027 - t * 0.9) * 2.0);
        return pow(max(0.0, 1.0 - abs(a + b) * 0.9), 3.0);
      }
      bool foraDoPoco() {
        if (uPoco.z <= 0.0) return false;
        vec3 P = vMundo + vec3(0.0, uAndar, 0.0), E = uOlhoM + vec3(0.0, uAndar, 0.0);
        // o buraco do próprio andar, no chão e no forro
        if (uTipo > 0.5 && uTipo < 2.5) {
          vec2 d = P.xz - uPoco.xy;
          d -= uPocoP * floor(d / uPocoP + 0.5);
          if (abs(d.x) < uPoco.z && abs(d.y) < uPoco.w) return true;
        }
        if (uAndar == 0.0) return false;
        // um outro andar: o raio tem de passar pelo buraco do andar do jogador
        float yp = uAndar > 0.0 ? 0.0 : -uAlt, den = P.y - E.y;
        if (abs(den) < 1e-3) return true;
        float t = (yp - E.y) / den;
        if (t < 0.0 || t > 1.0) return true;
        vec2 d = E.xz + t * (P.xz - E.xz) - uPoco.xy;
        d -= uPocoP * floor(d / uPocoP + 0.5);
        return !(abs(d.x) < uPoco.z && abs(d.y) < uPoco.w);
      }`,
    // (num andar de cima ou de baixo do poço, a altura é a do próprio andar: a luz
    // e a sombra de contato são as dele)
    'Vertex getWorldInputs': `(Vertex inputs) { vMundo = inputs.position - vec3(0.0, uAndar, 0.0); vNormalM = inputs.normal; return inputs; }`,
    // a posição vista do olho: a distância de verdade, também nas repetições do toro
    'Vertex getCameraInputs': `(Vertex inputs) { vOlhoD = inputs.position; return inputs; }`,
    'Inputs getPixelInputs': `(Inputs inputs) {
      if (foraDoPoco()) discard;
      if (uTipo > 5.5) {
        // a água: ondulação na normal e um pouco mais opaca de longe
        float t = uTempoC;
        vec2 q = vMundo.xz;
        inputs.normal = normalize(inputs.normal + vec3(0.06 * sin(q.x * 0.08 + t * 1.7) + 0.04 * sin(q.y * 0.11 - t * 1.3), 0.0, 0.06 * sin(q.y * 0.09 + t * 1.5) + 0.04 * sin(q.x * 0.07 - t)));
        return inputs;
      }
      if (uTipo < 0.5) return inputs;
      vec3 p = uO + vMundo.x * uA + vMundo.z * uB;          // (x, z, w)
      vec2 solido = vec2(p.x + p.z, p.y + 2.0 * p.z) / uCel;
      vec4 c;
      vec3 Nf = normalize(vNormalM);                         // a normal da superfície
      vec3 Nl = Nf;                                          // a normal com relevo (para a luz)
      if (uTipo < 1.5) {
        if (uReal > 0.5) {
          // o carpete fotográfico (repete a cada 150), puxado para o mostarda dos
          // Backrooms, com manchas de umidade grandes (o mofo em escala de 900)
          vec2 uv = vMundo.xz / 150.0;
          c = TEXTURE(uChao, uv);
          c.rgb *= vec3(0.86, 0.78, 0.56);
          float m = TEXTURE(uMofo, vMundo.xz / 900.0 + 0.37).r;
          c.rgb *= mix(0.68, 1.0, smoothstep(0.3, 0.8, m));
          Nl = relevo(uCarpeteN, uv, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, -1.0), Nf, 0.7);
        } else c = TEXTURE(uChao, solido);
      }
      else if (uTipo < 2.5) {
        if (uReal > 0.5) {
          // o forro de escritório: 6 placas a cada 300 (uma célula), placas de 50
          vec2 uv = vMundo.xz / 300.0;
          c = TEXTURE(uTeto, uv);
          c.rgb *= vec3(0.97, 0.95, 0.86);
          float m = TEXTURE(uMofo, vMundo.xz / 700.0 + 0.71).r;
          c.rgb *= mix(0.78, 1.0, smoothstep(0.25, 0.7, m));
          Nl = relevo(uForroN, uv, vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, -1.0), Nf, 0.8);
        } else {
          c = TEXTURE(uTeto, solido);
          // as juntas das placas do forro: a grade de 60 da própria camada
          c.rgb = mix(c.rgb, vec3(0.63, 0.61, 0.55), max(junta(vMundo.x), junta(vMundo.z)));
        }
        // as luminárias da camada, pintadas no forro como painéis acesos
        // o raio do olho, do forro até o difusor (LUM_D acima), em 4D
        vec3 vd = vMundo - uOlhoM;
        vec2 off = -vd.y > 1.0 ? vd.xz * (12.0 / -vd.y) : vec2(0.0);
        off *= min(1.0, 60.0 / max(length(off), 0.001));
        vec3 dp = off.x * uA + off.y * uB;
        vec4 pa = painel(uLampA, uGradeA, uAxA, uBxA, p, dp), pb = uMix > 0.001 ? painel(uLampB, uGradeB, uAxB, uBxB, p, dp) : vec4(0.0, 0.0, 0.0, 1.0);
        float brilho = mix(pa.x, pb.x, uMix), moldura = mix(pa.y, pb.y, uMix), vao = mix(pa.z, pb.z, uMix), desenho = mix(pa.w, pb.w, uMix);
        vec3 luzT = mix(uLuzA, uLuzB, uMix);
        inputs.emissiveMaterial *= luzT;
        c.rgb = mix(c.rgb, vec3(0.50, 0.50, 0.48), moldura);
        if (vao > 0.0) { c.rgb = vec3(0.82, 0.81, 0.77) * vao; inputs.emissiveMaterial = mix(inputs.emissiveMaterial, luzT * 0.5 * vao, brilho); }
        else if (brilho > 0.0) { c.rgb = mix(c.rgb, vec3(desenho * 0.9), 0.85); inputs.emissiveMaterial = mix(inputs.emissiveMaterial, luzT * desenho * 0.85, brilho); }
      } else {
        float v = (vMundo.y + uAlt) / uAlt;
        // o papel corre ao longo da parede na tela (todas as paredes iguais,
        // seja qual for o eixo 4D dela)
        float u = abs(vNormalM.x) > 0.5 ? vMundo.z : vMundo.x;
        c = TEXTURE(uParede, vec2(u / (2.0 * uCel), v));
        if (uReal > 0.5) {
          // o relevo e a textura de um papel de parede de verdade por baixo das listras
          vec2 uv = vec2(u, vMundo.y) / 150.0;
          c.rgb *= 0.86 + 0.2 * TEXTURE(uMofo, vec2(u, vMundo.y) / 420.0 + 0.13).r;
          vec3 T = abs(vNormalM.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
          Nl = relevo(uParedeN, uv, T, vec3(0.0, -1.0, 0.0), Nf, 0.9);
        }

      }
      // a sombra de contato nos cantos (as duas camadas, no giro); nas paredes,
      // também perto do chão e do forro
      float ao = sombraCamada(uParA, uGradeA, uAxA, uBxA, p, Nf);
      if (uMix > 0.001) ao = mix(ao, sombraCamada(uParB, uGradeB, uAxB, uBxB, p, Nf), uMix);
      if (abs(Nf.y) < 0.5) ao *= mix(0.68, 1.0, sqrt(smoothstep(0.0, 80.0, -vMundo.y))) * mix(0.8, 1.0, sqrt(smoothstep(0.0, 60.0, uAlt + vMundo.y)));
      c.rgb *= ao;
      // toda a luz entra como "ambiente", calculada aqui; a parte difusa do p5
      // (que dependeria das luzes escolhidas perto da câmera) fica zerada
      inputs.color = vec4(0.0, 0.0, 0.0, 1.0);
      // os salões com cara própria
      float sal = uMix < 0.001 ? salaoAqui(vMundo.xz + (abs(Nf.y) < 0.5 ? Nf.xz * 20.0 : vec2(0.0))) : 0.0;
      vec3 esp = vec3(0.0);
      if (sal > 0.5 && sal < 1.5) {
        // a piscina: azulejo branco de 25 (chão, paredes e forro), rejunte cinza,
        // e, no chão, as manchas de luz da água
        vec2 uv = abs(Nf.y) > 0.5 ? vMundo.xz : vec2(abs(Nf.x) > 0.5 ? vMundo.z : vMundo.x, vMundo.y);
        vec2 g = abs(fract(uv / 25.0 + 0.5) - 0.5) * 25.0;
        float rej = 1.0 - smoothstep(0.6, 1.4, min(g.x, g.y));
        float var_ = fract(sin(dot(floor(uv / 25.0), vec2(12.9898, 78.233))) * 43758.5453);
        c.rgb = mix(vec3(0.80, 0.86, 0.86) * (0.95 + 0.06 * var_), vec3(0.52, 0.58, 0.58), rej) * mix(1.0, ao, 0.6);
        if (Nf.y < -0.5) c.rgb *= 0.92 + 0.45 * caustica(vMundo.xz, uTempoC);
        esp = vec3(0.35);
      }
      inputs.ambientMaterial = c.rgb;
      inputs.ambientLight = luzAqui(p, vMundo, Nl);
      if (sal > 1.5) inputs.ambientLight *= 0.45;            // o salão escuro: quase só a luz que pisca
      if (sal > 0.5 && sal < 1.5) inputs.ambientLight *= vec3(0.92, 1.0, 1.08);   // a piscina: a luz mais fria
      inputs.specularMaterial = esp;
      return inputs;
    }`,
    'vec4 getFinalColor': `(vec4 cor, vec2 uvTex) {
      if (uCorte.w > 0.5 && vMundo.x * uCorte.x + vMundo.z * uCorte.y > uCorte.z) discard;

      // a névoa: longe, tudo escurece até a cor do fundo (o mundo não acaba num corte)
      // a névoa: some aos poucos (1 − e^(−(d/k)²)), sem começo nem fim marcados;
      // em uNevoa.y quase tudo já é fundo (99,5%)
      float dn = length(vOlhoD) / (uNevoa.y * 0.43);
      float nv = 1.0 - exp(-dn * dn);
      cor.rgb = mix(cor.rgb, vec3(0.078, 0.071, 0.039), nv);
      return cor;
    }`
  });
  sombraPortal = createShader(`
    attribute vec3 aPosition;
    uniform mat4 uModelViewMatrix, uProjectionMatrix;
    void main() { gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0); }`, `
    precision highp float;
    uniform sampler2D uTex; uniform vec2 uRes; uniform float uEsp;
    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      if (uEsp > 0.5) uv.x = 1.0 - uv.x;      // o portal espelhado mostra o outro lado refletido
      gl_FragColor = texture2D(uTex, vec2(uv.x, 1.0 - uv.y));
    }`);
}
const semCorte = () => { shader(sombraCorte); sombraCorte.setUniform('uCorte', [0, 0, 0, 0]); sombraCorte.setUniform('uTipo', 0); };
const camadaDe = w => md(Math.floor(w / CEL), NW);

// as bocas que valem a pena desenhar agora: orientação 1, na camada do jogador, perto, na frente
function bocasVisiveis() {
  if (jogador.teta !== 0 || jogador.fi !== 0) return [];
  const lista = [], l = camadaDe(jogador.w);
  for (const b of bocas) {
    if (b.l !== l) continue;
    const c = maisPerto(b.c[0], b.c[1]), off = [c[0] - b.c[0], c[1] - b.c[1]];
    const d = Math.hypot(c[0] - jogador.x, c[1] - jogador.z);
    if (d > NEVOA[1]) continue;
    let ve = d < CEL;
    const t = [-b.n[1], b.n[0]];
    for (const k of [-1, -0.5, 0, 0.5, 1]) {
      let a = Math.atan2(c[1] + t[1] * b.meia * k - jogador.z, c[0] + t[0] * b.meia * k - jogador.x) - jogador.yaw;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) < MEIO_CAMPO_H() + 0.15) ve = true;
    }
    if (ve) lista.push({ b, off, d });
  }
  return lista.sort((p, q) => p.d - q.d).slice(0, quadros.length);
}

// desenha, no framebuffer fb, o que se vê pela boca b (com a fatia da vaga dada)
function renderizarVista(fb, b, off, vaga, luzes, recorte) {
  const alvo = b.alvo;
  let p = levar(b, [jogador.x, jogador.z], off);
  const d = aplicarM(b.M, [Math.cos(jogador.yaw), Math.sin(jogador.yaw)]);
  // o ponto levado volta para a cópia central; o plano de corte vai junto
  const q = [md(p[0], LARG()), md(p[1], PROF())];
  const cx = alvo.c[0] + q[0] - p[0], cz = alvo.c[1] + q[1] - p[1];
  p = q;
  const v = { ...jogador, x: p[0], z: p[1], w: md(jogador.w + (alvo.l - b.l) * CEL, FUND()), teta: 0, fi: 0, yaw: Math.atan2(d[1], d[0]) };
  // as mesmas luzes deste lado, levadas para o outro como o olho: a luz
  // atravessa a boca, e os dois lados ficam iluminados igual, sem emenda
  const desloca = [q[0] - (levar(b, [jogador.x, jogador.z], off))[0], q[1] - (levar(b, [jogador.x, jogador.z], off))[1]];
  const leva = c => { const r = levar(b, c, off); return [r[0] + desloca[0], r[1] + desloca[1]]; };
  const luzesLa = { lampadas: luzes.lampadas.map(leva), saida: luzes.saida && leva(luzes.saida), perto: luzes.perto, cor: luzes.cor };
  const lado = Math.sign((p[0] - cx) * alvo.n[0] + (p[1] - cz) * alvo.n[1]) || 1;
  const nx = lado * alvo.n[0], nz = lado * alvo.n[1];
  const salvo = jogador;
  jogador = v;
  const f = obterFatia(vaga);                // a malha é feita fora do framebuffer
  fb.draw(() => {
    const gl = drawingContext;
    // (no portal espelhado, a boca lê o framebuffer com x invertido: o retângulo
    // também tem de ser o espelho dele)
    if (recorte && b.espelho) recorte = [width - recorte[2], recorte[1], width - recorte[0], recorte[3]];
    if (recorte) { const d = fb.density || pixelDensity(); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(recorte[0] * d), Math.floor(recorte[1] * d), Math.ceil((recorte[2] - recorte[0]) * d), Math.ceil((recorte[3] - recorte[1]) * d)); }
    shader(sombraCorte); sombraCorte.setUniform('uCorte', [nx, nz, nx * cx + nz * cz, 1]);
    cenaLabirinto(f, luzesLa);
    gl.disable(gl.SCISSOR_TEST);
  });
  jogador = salvo;
}

// O retângulo (x0, y0, x1, y1, em pixels da tela) que a boca ocupa, projetando
// os 8 cantos dela (com a espessura) pela câmera principal; null se algum canto
// fica atrás do olho (aí a vista é desenhada inteira). Com folga (abaixo).
function recorteDaBoca(b, off) {
  const c = [b.c[0] + off[0], b.c[1] + off[1]], t = [-b.n[1], b.n[0]], m = b.meia;
  // (a profundidade de verdade, ao longo da direção do olho, com a inclinação: só
  // a horizontal não basta. Perto da boca, olhando um pouco para cima ou para
  // baixo, um canto do chão ou do forro fica atrás do olho mesmo estando "à
  // frente" no plano, e a projeção dele sai trocada: o retângulo ficava pequeno
  // e parte da vista não era desenhada)
  const { e, f: fv } = olhoDaCena;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of [-1, 1]) for (const f of [-12, 12]) for (const y of [-ALTURA, 0]) {
    const px = c[0] + t[0] * m * k + b.n[0] * f, pz = c[1] + t[1] * m * k + b.n[1] * f;
    if ((px - e[0]) * fv[0] + (y - e[1]) * fv[1] + (pz - e[2]) * fv[2] < 12) return null;
    const q = worldToScreen(px, y, pz);
    x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
  }
  // a folga: 24 pixels mais 20% do tamanho (com 6 fixos, a emenda do chão na boca aparecia)
  const fg = 24 + 0.2 * Math.max(x1 - x0, y1 - y0); x0 = Math.max(0, x0 - fg); y0 = Math.max(0, y0 - fg); x1 = Math.min(width, x1 + fg); y1 = Math.min(height, y1 + fg);
  return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null;
}

// a boca em si: uma placa fina, do lado oposto ao olho, pintada com o framebuffer
function desenharBoca(fb, b, off) {
  const c = [b.c[0] + off[0], b.c[1] + off[1]], olho = [jogador.x, jogador.z];
  const lado = Math.sign((olho[0] - c[0]) * b.n[0] + (olho[1] - c[1]) * b.n[1]) || 1;
  const t = [-b.n[1], b.n[0]], m = b.meia - 0.5, fundo = -lado * 10;
  const P = (s, f) => [c[0] + t[0] * s + b.n[0] * f, c[1] + t[1] * s + b.n[1] * f];
  const [a0, a1, f0, f1] = [P(-m, 0), P(m, 0), P(-m, fundo), P(m, fundo)];
  const y0 = -ALTURA + 0.5, y1 = -0.5;
  shader(sombraPortal);
  sombraPortal.setUniform('uTex', fb);
  sombraPortal.setUniform('uRes', [width * pixelDensity(), height * pixelDensity()]);
  sombraPortal.setUniform('uEsp', b.espelho ? 1 : 0);
  beginShape(QUADS);
  for (const [p, q] of [[a0, a1], [f0, f1], [a0, f0], [a1, f1]]) {
    vertex(p[0], y0, p[1]); vertex(q[0], y0, q[1]); vertex(q[0], y1, q[1]); vertex(p[0], y1, p[1]);
  }
  for (const y of [y0, y1]) { vertex(a0[0], y, a0[1]); vertex(a1[0], y, a1[1]); vertex(f1[0], y, f1[1]); vertex(f0[0], y, f0[1]); }
  endShape();
}

// atravessou uma boca neste passo? leva o jogador para o outro lado e devolve a boca
function atravessouBoca(antes) {
  if (jogador.teta !== 0 || jogador.fi !== 0) return null;
  const l = camadaDe(jogador.w);
  for (const b of bocas) {
    if (b.l !== l) continue;
    const c = maisPerto(b.c[0], b.c[1]), off = [c[0] - b.c[0], c[1] - b.c[1]];
    const s0 = (antes[0] - c[0]) * b.n[0] + (antes[1] - c[1]) * b.n[1];
    const s1 = (jogador.x - c[0]) * b.n[0] + (jogador.z - c[1]) * b.n[1];
    const lat = -(jogador.x - c[0]) * b.n[1] + (jogador.z - c[1]) * b.n[0];
    if (s0 * s1 >= 0 || s0 === s1 || Math.abs(lat) > b.meia) continue;
    const p = levar(b, [jogador.x, jogador.z], off);
    const d = aplicarM(b.M, [Math.cos(jogador.yaw), Math.sin(jogador.yaw)]);
    jogador.yaw = Math.atan2(d[1], d[0]);
    if (b.espelho) { espelhado = !espelhado; aplicarEspelho(); }
    jogador.x = md(p[0], LARG()); jogador.z = md(p[1], PROF());
    jogador.w += (b.alvo.l - b.l) * CEL;
    return b;
  }
  return null;
}

// ============================================================== o sketch ===

// As texturas fotográficas (ambientCG, CC0): forro de escritório, carpete, o
// relevo de um papel de parede e manchas de mofo. Vêm embutidas em
// assets/texturas.js (um script, que funciona até aberto direto do disco). O
// jogo começa com as texturas feitas pelo código e troca para as fotos quando
// elas ficam prontas; se faltarem, segue com as do código.
const CHAVES_REAIS = ['forro', 'forroN', 'carpete', 'carpeteN', 'paredeN', 'mofo'];
let reais = null;
async function carregarReais() {
  const fonte = window.TEXTURAS_DECOSTAS;
  if (!fonte) { console.warn('texturas fotográficas ausentes; usando as do código'); return; }
  try {
    const r = {};
    for (const k of CHAVES_REAIS) r[k] = await loadImage(fonte[k]);
    for (const img of Object.values(r)) comMipmap(img);
    reais = r;
  } catch (e) { reais = null; console.warn('texturas fotográficas não carregaram; usando as do código', e); }
}

// O p5 não gera mipmaps para texturas comuns: sem eles, uma foto repetida
// muitas vezes chia à distância. Gera-os direto no WebGL (e liga a filtragem
// anisotrópica, que deixa o chão nítido visto de lado).
function comMipmap(img) {
  try {
    const r = renderizador, gl = r.GL || drawingContext, t = r.getTexture(img);
    t.setInterpolation('linear_mipmap', 'linear');
    t.bindTexture();
    gl.generateMipmap(gl.TEXTURE_2D);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  } catch (e) { console.warn('sem mipmap', e); }
}

let renderizador = null;   // o renderizador WebGL (devolvido por createCanvas)
// Qualquer erro aparece na própria tela (e não só no console), com o texto dele.
function mostrarErro(texto) {
  let e = document.getElementById('erro');
  if (!e) {
    e = document.createElement('pre'); e.id = 'erro';
    e.style.cssText = 'position:fixed;left:12px;bottom:12px;right:12px;z-index:99;margin:0;padding:10px 12px;max-height:40vh;overflow:auto;white-space:pre-wrap;background:rgba(60,8,8,.92);color:#ffd9d0;font:12px/1.4 monospace;border:1px solid #c66';
    document.body.appendChild(e);
  }
  if (!e.textContent.includes(texto.slice(0, 80))) e.textContent += (e.textContent ? '\n' : 'Erro no jogo (copie e mande este texto):\n') + texto.slice(0, 900);
}
window.addEventListener('error', ev => mostrarErro(String(ev.error && ev.error.stack || ev.message)));
window.addEventListener('unhandledrejection', ev => mostrarErro(String(ev.reason && ev.reason.stack || ev.reason)));
// O tratamento de câmera, aplicado à imagem pronta: uma curva de cor de câmera
// (um "tone mapping" suave e um pouco quente), uma leve separação de cor nas
// bordas, a vinheta e a granulação, que muda a cada quadro.
let filtroCamera = null;
const FILTRO_CAMERA = `
precision highp float;
uniform sampler2D tex0;
uniform vec2 canvasSize;
uniform float uTempo;
varying vec2 vTexCoord;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 curva(vec3 x) {                       // ACES (Narkowicz), suavizado
  vec3 a = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return mix(x, clamp(a, 0.0, 1.0), 0.35);
}
uniform float uVhs, uGiro;
// a imagem com a cor "borrada" para os lados, como numa fita: o brilho quase
// nítido, as cores espalhadas e um pouco deslocadas
vec3 fita(vec2 uv) {
  float px = 1.0 / 640.0;                               // a fita tem pouca resolução horizontal
  vec3 a = texture2D(tex0, uv).rgb, b = texture2D(tex0, uv + vec2(px, 0.0)).rgb, c = texture2D(tex0, uv - vec2(px, 0.0)).rgb;
  vec3 nit = (a * 2.0 + b + c) * 0.25;
  vec3 cr = (texture2D(tex0, uv + vec2(3.0 * px, 0.0)).rgb + texture2D(tex0, uv + vec2(6.0 * px, 0.0)).rgb + b) / 3.0;
  float y = dot(nit, vec3(0.299, 0.587, 0.114)), yc = dot(cr, vec3(0.299, 0.587, 0.114));
  return vec3(y) + (cr - vec3(yc)) * 1.1;               // brilho de um, cor do outro
}
void main() {
  vec2 uv = vTexCoord, d = uv - 0.5;
  float r2 = dot(d, d);
  vec3 c;
  if (uVhs > 0.5) {
    float linha = floor(uv.y * 240.0), t = floor(uTempo * 30.0);
    // cada linha treme um pouco para o lado; uma faixa de "tracking" sobe devagar
    // e entorta mais; embaixo, a troca de cabeça embaralha as últimas linhas
    float faixa = smoothstep(0.035, 0.0, abs(fract(uv.y + uTempo * 0.07) - 0.5));
    float pe = smoothstep(0.975, 1.0, uv.y);
    uv.x += (h(vec2(linha, t)) - 0.5) * (0.0016 + 0.012 * faixa + 0.05 * pe + 0.03 * uGiro);
    uv.y = fract(uv.y + uGiro * 0.02 * sin(uTempo * 40.0));                    // na troca de fatia, a imagem perde o sincronismo
    c = fita(uv);
    c += faixa * (h(vec2(uv.x * 90.0 + t, linha)) - 0.35) * 0.12;
    c = mix(c, vec3(h(vec2(uv.x * 40.0, linha + t))), pe * 0.5);
  } else {
    // a separação de cor cresce do centro para as bordas
    vec2 ab = d * r2 * 0.012;
    c = vec3(texture2D(tex0, uv + ab).r, texture2D(tex0, uv).g, texture2D(tex0, uv - ab).b);
  }
  c = curva(c * 1.05) * vec3(1.02, 1.0, 0.94);
  c = (c - 0.45) * 1.06 + 0.45;                       // um pouco mais de contraste
  c *= 1.0 - smoothstep(0.12, 0.7, r2) * 0.6;        // vinheta
  float g = h(uv * canvasSize + fract(uTempo * 7.3) * 91.7) - 0.5;
  if (uVhs > 0.5) {
    c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 0.9);           // cores um pouco lavadas
    c = c * 0.96 + 0.025;                                                // o preto não é preto
    c *= 0.975 + 0.025 * sin(vTexCoord.y * min(480.0, canvasSize.y / 3.0) * 3.14159);   // linhas de varredura (leves)
    c += g * (0.05 + 0.22 * uGiro);
    // de vez em quando, um risco branco (falha da fita)
    float l2 = floor(vTexCoord.y * 240.0), t2 = floor(uTempo * 24.0);
    if (h(vec2(l2 * 1.7, t2)) > 0.9985) c += smoothstep(0.0, 0.25, fract(vTexCoord.x + h(vec2(t2, l2)))) * 0.35 * step(fract(vTexCoord.x + h(vec2(t2, l2))), 0.4);
  } else c += g * 0.045;
  gl_FragColor = vec4(c, 1.0);
}`;
function setup() {
  renderizador = createCanvas(windowWidth, windowHeight, WEBGL);
  // em segundo plano, logo depois do setup (o jogo não espera por elas; chamado
  // dentro do setup síncrono, o carregamento do p5 2 ficava pendente)
  setTimeout(carregarReais, 0);
  // em telas de alta densidade (retina), no máximo 1,5 pixel por ponto: o padrão
  // seria 2, quatro vezes mais pixels para pintar
  lerGuardado();
  pixelDensity(densidadeBase());
  CAMPO = opcoes.campo * Math.PI / 180;
  textureMode(NORMAL); textureWrap(REPEAT);
  criarTexturas();
  criarSombras();
  try { filtroCamera = createFilterShader(FILTRO_CAMERA); } catch (e) { filtroCamera = null; }
  for (let k = 0; k < 2; k++) quadros.push(createFramebuffer());   // até dois portais à vista de cada vez
  criarInterface();
  criarTelas();
  gerarLabirinto();
  abrir('menu');
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function celulaDe(x, z, w) { return [md(Math.floor(x / CEL), COLS), md(Math.floor(z / CEL), LINS), md(camadaDe(w), NW)]; }

function draw() {
  const dt = Math.min(deltaTime, 50) / 1000;
  ajustarResolucao(Math.min(deltaTime, 200) / 1000);
  relogio += dt;
  const jogando = estado === 'jogo';
  girarFatia(dt);
  if (jogando) {
    const antes = [jogador.x, jogador.z, jogador.w];
    mover(dt); stats.tempo += dt;
    // o balanço da cabeça: a fase avança com o que se andou; a força segue a velocidade
    const andado = Math.hypot(...[jogador.x, jogador.z, jogador.w].map((v, k) => { const d = v - antes[k]; return Math.abs(d) > CEL ? 0 : d; }));
    balanco.fase += andado / 55;
    balanco.forca += (Math.min(1, andado / Math.max(dt, 1e-3) / 300) - balanco.forca) * Math.min(1, dt * 8);
  }
  else if (estado === 'menu') jogador.yaw += dt * 0.07;      // no menu, a câmera gira devagar
  atualizarInstaveis();

  // primeiro, o que se vê por cada portal; depois o mundo, e as bocas por cima
  // as luzes são escolhidas uma vez, perto de você, e as mesmas valem para o
  // que se vê pelos portais (levadas para o outro lado junto com o olho)
  const luzes = escolherLuzes(obterFatia(0));
  const vistas = bocasVisiveis();
  // o retângulo que cada boca ocupa na tela (com a câmera principal já posta):
  // cada vista só é desenhada ali, e não na tela inteira
  if (vistas.length) { cameraNosOlhos(...naFatia(jogador.x, jogador.z, jogador.w, jogador.teta, jogador.fi)); for (const v of vistas) v.recorte = recorteDaBoca(v.b, v.off); }
  vistas.forEach((v, k) => renderizarVista(quadros[k], v.b, v.off, k + 1, luzes, v.recorte));
  semCorte();
  cenaLabirinto(obterFatia(0), luzes);
  const olhoPrincipal = olhoDaCena;        // (as vistas pelos portais usam outros olhos)
  const perto = luzes.perto;
  vistas.forEach((v, k) => desenharBoca(quadros[k], v.b, v.off));
  semCorte();
  aparelho.olho = olhoPrincipal;
  if (estado === 'jogo') desenharCorpo(olhoPrincipal);
  desenharAparelho(dt);
  if (filtroCamera && opcoes.camera) { filtroCamera.setUniform('uTempo', relogio); filtroCamera.setUniform('uVhs', opcoes.vhs ? 1 : 0); { const m = temasEmUso().mix; filtroCamera.setUniform('uGiro', Math.min(1, 6 * m * (1 - m))); } filter(filtroCamera); }
  volumeDoSom(0.012 + 0.05 * Math.max(0, 1 - perto / 500));
  if (jogando) somDosPassos();
  somDoChiado();

  // chegou à saída?
  if (jogando && mesma(celulaDe(jogador.x, jogador.z, jogador.w), saida)) vencer();
  atualizarInterface();
}

// a câmera nos olhos do jogador, em coordenadas da fatia
const NEVOA = [3600, 6600];   // de onde a névoa começa até onde tudo é fundo
const balanco = { fase: 0, forca: 0 };
let olhoDaCena = null;
function cameraNosOlhos(s, z) {
  perspective(CAMPO, width / height, 5, NEVOA[1] + 200);
  const fx = Math.cos(jogador.yaw) * Math.cos(jogador.pitch), fz = Math.sin(jogador.yaw) * Math.cos(jogador.pitch), fy = -Math.sin(jogador.pitch);
  // o balanço: sobe e desce duas vezes por ciclo de passos, e vai um pouco de
  // lado a lado (só com o tratamento de câmera ligado)
  const b = opcoes.camera ? balanco.forca : 0;
  const by = Math.abs(Math.sin(balanco.fase)) * 5 * b, bl = Math.cos(balanco.fase) * 2.5 * b;
  const lx = -Math.sin(jogador.yaw) * bl, lz = Math.cos(jogador.yaw) * bl;
  camera(s + lx, -OLHO + by, z + lz, s + lx + fx, -OLHO + by + fy, z + lz + fz, 0, 1, 0);
  // o olho, para prender o aparelho de mão a ele: posição, frente, direita e cima
  const fv = [fx, fy, fz], rv = [-Math.sin(jogador.yaw), 0, Math.cos(jogador.yaw)];
  olhoDaCena = { e: [s + lx, -OLHO + by, z + lz], f: fv, r: rv, u: [fv[1] * rv[2] - fv[2] * rv[1], fv[2] * rv[0] - fv[0] * rv[2], fv[0] * rv[1] - fv[1] * rv[0]] };
}


// As luzes do quadro, escolhidas perto de você na fatia f: as quatro luminárias
// acesas mais perto e a saída (se a fatia a corta). Posições em (s, t) da fatia.
// perto: a distância até a luminária mais perto (para o zumbido).
function escolherLuzes(f) {
  const [s, z] = naFatia(jogador.x, jogador.z, jogador.w, jogador.teta, jogador.fi);
  // as luminárias da camada (a de origem, no giro), na volta do toro mais perto
  const { A } = temasEmUso(), t = A.tema, [es, et] = EIXOS_TELA[A.o], L = [LARG(), PROF(), FUND()];
  const P = [jogador.x, jogador.z, jogador.w], qa = P[es], qb = P[et];
  const vol = (v, T) => v - T * Math.round(v / T);
  const lista = t.lampadas.filter(acesa).map(lp => {
    const da = vol((lp.a + 0.5) * CEL - qa, L[es]), db = vol((lp.b + 0.5) * CEL - qb, L[et]);
    return { p: [s + da, z + db], d: Math.hypot(da, db) };
  }).sort((a, b) => a.d - b.d).slice(0, 4);
  const ps = f.portas.filter(p => p.k === 'luz').map(p => ({ p: [(p.s0 + p.s1) / 2, (p.z0 + p.z1) / 2] }))
    .map(o => ({ ...o, d: Math.hypot(o.p[0] - s, o.p[1] - z) })).sort((a, b) => a.d - b.d)[0];
  return { lampadas: lista.map(o => o.p), saida: ps ? ps.p : null, perto: lista.length ? lista[0].d : Infinity, cor: t.luz };
}

// A fatia f, vista de onde o jogador estiver (o de verdade, ou um virtual,
// atrás de um portal), com as luzes dadas (já no sistema desse olho).
function cenaLabirinto(f, luzes) {
  background(20, 18, 10);
  const [s, z] = naFatia(jogador.x, jogador.z, jogador.w, jogador.teta, jogador.fi);
  cameraNosOlhos(s, z);
  noStroke();
  ambientLight(58, 54, 38);
  lightFalloff(1, 0.0011, 0.0000035);
  for (const [a, b] of luzes.lampadas) pointLight(...(luzes.cor || [255, 246, 206]), a, -ALTURA + 20, b);
  if (luzes.saida) pointLight(200 * pulso(), 196 * pulso(), 170 * pulso(), luzes.saida[0], -ALTURA / 2, luzes.saida[1]);
  // chão, forro e paredes: pintados pelo shader a partir do ponto 4D de cada
  // pixel. Ele precisa saber como a fatia está no 4D: o ponto (x, z, w) em que
  // s = t = 0, e as direções de s e de t.
  const [ea, eb] = eixos(jogador.teta, jogador.fi);
  const O = [0, 1, 2].map(k => [jogador.x, jogador.z, jogador.w][k] - s * ea[k] - z * eb[k]);
  const sh = sombraCorte;
  sh.setUniform('uO', O); sh.setUniform('uA', ea); sh.setUniform('uB', eb);
  sh.setUniform('uCel', CEL); sh.setUniform('uAlt', ALTURA);
  sh.setUniform('uParede', texParede);
  sh.setUniform('uChao', reais ? reais.carpete : texChao); sh.setUniform('uTeto', reais ? reais.forro : texTeto);
  sh.setUniform('uReal', reais ? 1 : 0);
  // (sem as fotos, as entradas de relevo recebem uma textura qualquer: não são lidas)
  sh.setUniform('uForroN', reais ? reais.forroN : texTeto); sh.setUniform('uCarpeteN', reais ? reais.carpeteN : texTeto);
  sh.setUniform('uParedeN', reais ? reais.paredeN : texTeto); sh.setUniform('uMofo', reais ? reais.mofo : texTeto);
  // a luz pelo lugar: as luminárias (a textura delas) e a saída
  // as camadas: a de origem (A) e, no giro, a de destino (B)
  const tc = temasEmUso();
  for (const [slot, { tema, o }] of [['A', tc.A], ['B', tc.B]]) {
    const [ax, bx] = eixos(...ORIENTACOES[o]);
    sh.setUniform('uLamp' + slot, tema.img); sh.setUniform('uGrade' + slot, [tema.ns, tema.nt]);
    sh.setUniform('uAx' + slot, ax); sh.setUniform('uBx' + slot, bx);
    sh.setUniform('uLuz' + slot, tema.luz.map(v => v / 255)); sh.setUniform('uAmb' + slot, tema.amb.map(v => v / 255));
    sh.setUniform('uFor' + slot, tema.forca); sh.setUniform('uPar' + slot, tema.par);
  }
  sh.setUniform('uMix', tc.mix);
  // os salões com cara própria (piscina, escuro) da camada, parado
  {
    const R = [], T = [0, 0, 0, 0], [es, et] = EIXOS_TELA[tc.A.o], Lx = [LARG(), PROF(), FUND()];
    const esp = tc.mix < 1e-4 ? tc.A.tema.saloes.filter(sl => sl.tipo === 'piscina' || sl.tipo === 'escuro').slice(0, 4) : [];
    for (let i = 0; i < 4; i++) {
      const sl = esp[i];
      if (!sl) { R.push(0, 0, 0, 0); continue; }
      const rq = retanguloDoSalao(sl);
      R.push((rq.s0 + rq.s1) / 2, (rq.t0 + rq.t1) / 2, (rq.s1 - rq.s0) / 2, (rq.t1 - rq.t0) / 2);
      T[i] = sl.tipo === 'piscina' ? 1 : 2;
    }
    sh.setUniform('uSalR', R); sh.setUniform('uSalT', T); sh.setUniform('uTempoC', relogio);
    sh.setUniform('uPocoP', [Lx[es], Lx[et]]);
  }
  sh.setUniform('uN', [ea[1] * eb[2] - ea[2] * eb[1], ea[2] * eb[0] - ea[0] * eb[2], ea[0] * eb[1] - ea[1] * eb[0]]);
  sh.setUniform('uForca', FORCA_LUZ); sh.setUniform('uTetoLuz', TETO_LUZ); sh.setUniform('uLuzY', -ALTURA + 20);
  sh.setUniform('uToro3', [LARG(), PROF(), FUND()]);
  sh.setUniform('uSaida', saida.map(v => (v + 0.5) * CEL)); sh.setUniform('uSaidaI', luzes.saida ? pulso() : 0);
  // as bocas da camada, para a luz atravessar os portais (só na orientação 1 parada)
  const bs = jogador.teta === 0 && jogador.fi === 0 ? bocas.filter(b => b.l === camadaDe(jogador.w)).slice(0, 8) : [];
  const A = [], Mm = [], B = [];
  for (let k = 0; k < 8; k++) {
    const b = bs[k];
    A.push(...(b ? [b.c[0], b.c[1], b.n[0], b.n[1]] : [0, 0, 0, 0]));
    Mm.push(...(b ? b.M : [1, 0, 0, 1]));
    B.push(...(b ? [b.alvo.c[0], b.alvo.c[1], 0, b.meia] : [0, 0, 0, 0]));
  }
  sh.setUniform('uNB', bs.length); sh.setUniform('uBocaA', A); sh.setUniform('uBocaM', Mm); sh.setUniform('uBocaB', B);
  sh.setUniform('uToro', [LARG(), PROF()]);
  // no giro só se monta o que está a até RAIO_GIRO; a névoa chega mais perto,
  // na medida do giro (4·pA·pB: 0 parado, 1 no meio), e esconde esse corte
  const g = 4 * (1 - tc.mix) * tc.mix, perto = [RAIO_GIRO * 0.45, RAIO_GIRO * 0.95];
  sh.setUniform('uOlho', [s, z]); sh.setUniform('uNevoa', [NEVOA[0] + (perto[0] - NEVOA[0]) * Math.min(1, 3 * g), NEVOA[1] + (perto[1] - NEVOA[1]) * Math.min(1, 3 * g)]);
  // o "loop" do toro: a malha guardada cobre 3 períodos em cada eixo da fatia;
  // parada numa orientação, o bloco todo é desenhado de novo, deslocado de 3 em
  // 3 períodos, até cobrir a névoa (num eixo curto, como w com 2 células, uma
  // cópia só não chegava: o corredor terminava no fundo preto)
  // o poço da camada: só parado (no giro o chão volta a ser inteiro)
  const pocos = tc.mix < 1e-4 ? tc.A.tema.saloes.filter(sl => sl.tipo === 'poco') : [];
  if (pocos.length) {
    const bq = buracoDoPoco(pocos[0]), [es, et] = EIXOS_TELA[tc.A.o], Lx = [LARG(), PROF(), FUND()];
    sh.setUniform('uPoco', [(bq.s0 + bq.s1) / 2, (bq.t0 + bq.t1) / 2, (bq.s1 - bq.s0) / 2, (bq.t1 - bq.t0) / 2]);
    sh.setUniform('uPocoP', [Lx[es], Lx[et]]);
  } else sh.setUniform('uPoco', [0, 0, 0, 0]);
  sh.setUniform('uAndar', 0); andarAtual = 0;
  const blocos = blocosDoToro(s, z);
  for (const [ds, dt] of blocos) {
    push(); translate(ds, 0, dt); desenharBloco(f); pop();
  }
  if (pocos.length) desenharAndares(pocos[0], tc.A.o, s, z);
  return luzes.perto;
}

// Os andares vistos pelo poço: o mesmo bloco, deslocado de um andar para baixo
// (dois) e para cima (um), desenhado só nos blocos perto. O shader descarta tudo
// fora do prisma em volta do buraco; depois do último andar, o fundo escuro (o
// poço parece não ter fim).
let andarAtual = 0;
const ANDARES_DO_POCO = [1, 2, -1, -2];
// Os outros andares não usam o bloco inteiro (3 × 3 períodos): uma fatia só da
// vizinhança do buraco (até 3 células da borda), guardada por camada, desenhada
// em cada cópia do buraco que aparece na tela, até 2600 de distância.
const pocosGuardados = new Map();
function fatiaDoPoco(sl, o) {
  const chave = `${o}|${sl.k}|${sl.a0}|${sl.b0}|${versaoNivel}`;
  let f = pocosGuardados.get(chave);
  if (!f) {
    for (const g of pocosGuardados.values()) liberarFatia(g);
    pocosGuardados.clear();
    const bq = buracoDoPoco(sl), [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o], [t, fi] = ORIENTACOES[o];
    const c = [0, 0, 0]; c[es] = (bq.s0 + bq.s1) / 2; c[et] = (bq.t0 + bq.t1) / 2; c[eh] = (sl.k + 0.5) * CEL;
    const R = Math.max(bq.s1 - bq.s0, bq.t1 - bq.t0) / 2 + 3 * CEL;
    f = fatiar(c[0], c[1], c[2], t, fi, false, R);
    // o chão, o forro, as placas e os detalhes também só na vizinhança
    const cs = c[es], ct = c[et], perto = (s0, s1, z0, z1) => Math.max(s0 - cs, 0, cs - s1) <= R && Math.max(z0 - ct, 0, ct - z1) <= R;
    f.chao = [cs - R, cs + R, ct - R, ct + R];
    f.placas = f.placas.filter(o => o.face === 's' ? perto(o.s, o.s, o.z0, o.z1) : perto(o.s0, o.s1, o.z, o.z));
    f.detalhes = f.detalhes.filter(o => o.face === 's' ? perto(o.s, o.s, o.z0, o.z1) : o.face === 'z' ? perto(o.s0, o.s1, o.z, o.z) : perto(o.s0, o.s1, o.z0, o.z1));
    f.pocos = f.pocos.filter(o => perto(o.s0, o.s1, o.z0, o.z1));
    montarMalhas(f);
    pocosGuardados.set(chave, f);
  }
  return f;
}
function desenharAndares(sl, o, s, z) {
  const sh = sombraCorte, f = fatiaDoPoco(sl, o);
  const bq = buracoDoPoco(sl), [es, et] = EIXOS_TELA[o], Lx = [LARG(), PROF(), FUND()];
  // as cópias do buraco que aparecem na tela, no plano do chão (para os andares
  // de baixo) e no do forro (para os de cima): amostras 5 × 5 de cada uma
  const { e, f: fv, r, u } = olhoDaCena, tv = Math.tan(CAMPO / 2) * 1.15, th = tv * width / height;
  const vistas = y => {
    const out = [];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const cs = (bq.s0 + bq.s1) / 2 + a * Lx[es], ct = (bq.t0 + bq.t1) / 2 + b * Lx[et];
      const dist = Math.hypot(cs - s, ct - z);
      if (dist > 2600) continue;
      let ve = false;
      for (let i = 0; i <= 4 && !ve; i++) for (let j = 0; j <= 4 && !ve; j++) {
        const P = [bq.s0 + (bq.s1 - bq.s0) * i / 4 + a * Lx[es], y, bq.t0 + (bq.t1 - bq.t0) * j / 4 + b * Lx[et]];
        const d = [P[0] - e[0], P[1] - e[1], P[2] - e[2]], zc = d[0] * fv[0] + d[1] * fv[1] + d[2] * fv[2];
        if (zc < 1) continue;
        const xc = d[0] * r[0] + d[1] * r[1] + d[2] * r[2], yc = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
        ve = Math.abs(xc) < zc * th + 40 && Math.abs(yc) < zc * tv + 40;
      }
      if (ve) out.push([a * Lx[es], b * Lx[et], dist]);
    }
    return out;
  };
  const baixo = vistas(0), cima = vistas(-ALTURA);
  for (const k of ANDARES_DO_POCO) {
    const copias = k > 0 ? baixo : cima;
    if (!copias.length) continue;
    andarAtual = k * ANDAR(); sh.setUniform('uAndar', andarAtual);
    // (nas cópias longe, só o primeiro andar de cada lado: o resto a névoa já apaga)
    for (const [ds, dt, dist] of copias) if (Math.abs(k) === 1 || dist < 1300) { push(); translate(ds, andarAtual, dt); desenharBloco(f); pop(); }
  }
  andarAtual = 0; sh.setUniform('uAndar', 0);
}

// os deslocamentos dos blocos (3 períodos cada) que caem dentro da névoa
function blocosDoToro(s, z) {
  const { teta, fi } = jogador;
  const parada = Object.values(ORIENTACOES).some(([t, f]) => t === teta && f === fi);
  if (!parada) return [[0, 0, 0]];
  const L = [LARG(), PROF(), FUND()];
  const [ea, eb] = eixos(teta, fi);
  const Ls = 3 * L[ea.findIndex(v => Math.abs(v) > 0.5)], Lt = 3 * L[eb.findIndex(v => Math.abs(v) > 0.5)];
  const R = NEVOA[1] + CEL, out = [];
  const ns = Math.ceil(R / Ls) + 1, nt = Math.ceil(R / Lt) + 1;
  for (let a = -ns; a <= ns; a++) for (let b = -nt; b <= nt; b++) {
    // o bloco cobre de −1 a +2 períodos em volta da origem: só os que chegam perto
    const s0 = a * Ls - Ls / 3, s1 = s0 + Ls, t0 = b * Lt - Lt / 3, t1 = t0 + Lt;
    const dx = Math.max(s0 - s, 0, s - s1), dz = Math.max(t0 - z, 0, z - t1);
    if (Math.hypot(dx, dz) > R) continue;
    // inteiro atrás de você (todos os cantos atrás do plano do olho): não desenha
    const fx = Math.cos(jogador.yaw), fz = Math.sin(jogador.yaw);
    const atras = [[s0, t0], [s1, t0], [s0, t1], [s1, t1]].every(([cx, cz]) => (cx - s) * fx + (cz - z) * fz < -CEL);
    if (!atras) out.push([a * Ls, b * Lt, Math.hypot(dx, dz)]);
  }
  // do mais perto para o mais longe: o que fica escondido é descartado cedo
  return out.sort((p, q) => p[2] - q[2]);
}

function desenharBloco(f) {
  const sh = sombraCorte;
  // o olho no mundo (para o vão das luminárias), da câmera ativa: a do jogador
  // ou a de uma vista por portal
  const cam = renderizador && (renderizador.states?.curCamera || renderizador._curCamera);
  if (cam) sh.setUniform('uOlhoM', [cam.eyeX, cam.eyeY - andarAtual, cam.eyeZ]);
  fill(255);
  if (f.chao) {
    sh.setUniform('uTipo', 1); pisoMundo(...f.chao, 0, -1);
    push(); emissiveMaterial(70, 66, 52); sh.setUniform('uTipo', 2); pisoMundo(...f.chao, -ALTURA, 1); pop();
  }
  push(); specularMaterial(8); shininess(4);
  [['x', 3], ['z', 4], ['w', 5]].forEach(([tipo, k]) => { if (f.malhas[tipo]) { sh.setUniform('uTipo', k); model(f.malhas[tipo]); } });
  // as portas instáveis fechadas
  for (const [porta, g] of f.malhasInst) if (!porta.aberta) { sh.setUniform('uTipo', porta.tipo === 'L' ? 3 : 4); model(g); }
  pop();
  sh.setUniform('uTipo', 0);
  // as placas
  for (let q = 0; q < texPlacas.length; q++) {
    const m = f.malhas['placa' + q];
    if (!m) continue;
    push(); texture(texPlacas[q]); if (q < 2) emissiveMaterial(40, 90, 50); model(m); pop();
  }
  if (f.malhas.detalhes && texDetalhes) { push(); texture(texDetalhes); model(f.malhas.detalhes); pop(); }
  if (f.malhas.movel_div) {
    push(); fill(112, 120, 132); model(f.malhas.movel_div); pop();
    push(); fill(168, 150, 118); specularMaterial(30); shininess(10); model(f.malhas.movel_mesa); pop();
    if (f.malhas.movel_cad) { push(); fill(38, 38, 42); model(f.malhas.movel_cad); pop(); }
  }
  if (f.malhas.pocoLaje) { push(); fill(150, 146, 134); model(f.malhas.pocoLaje); fill(62, 64, 62); specularMaterial(60); shininess(20); model(f.malhas.pocoGrade); pop(); }
  // a lâmina d'água das piscinas: transparente, com o brilho das luminárias
  if (f.malhas.agua) { push(); sh.setUniform('uTipo', 6); fill(150, 205, 220, 70); specularMaterial(255); shininess(90); model(f.malhas.agua); sh.setUniform('uTipo', 0); pop(); }
  // as luminárias
  if (f.malhas.calha) { push(); fill(150, 150, 146); specularMaterial(60); model(f.malhas.calha); pop(); }
  if (f.malhas.difusor) { push(); fill(255, 252, 232); emissiveMaterial(255, 250, 225); model(f.malhas.difusor); pop(); }
  for (const o of f.luzes) if (o.lp.pisca) {
    push(); if (acesa(o.lp)) { fill(255, 252, 232); emissiveMaterial(255, 250, 225); } else fill(110, 110, 104);
    difusor(o); pop();
  }
  if (f.portas.length) {
    // a porta de saída: quatro malhas montadas uma vez por fatia (com todas as
    // cópias do toro), no lugar de 5 peças × 9 cópias desenhadas uma a uma
    const m = malhasDaSaida(f), k = pulso();
    push(); fill(70, 62, 48); specularMaterial(20); model(m.batente); pop();
    push(); emissiveMaterial(255 * k, 248 * k, 220 * k); fill(255); model(m.luz); pop();
    push(); fill(30, 90, 50); model(m.placa); pop();
    push(); texture(texPlacas[0]); emissiveMaterial(40, 90, 50); model(m.face); pop();
  }
}
function malhasDaSaida(f) {
  if (f.malhasSaida) return f.malhasSaida;
  const caixas = k => () => { for (const p of f.portas) if (p.k === k) { push(); translate((p.s0 + p.s1) / 2, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2); box(p.s1 - p.s0, p.y1 - p.y0, p.z1 - p.z0); pop(); } };
  f.malhasSaida = {
    batente: buildGeometry(caixas('batente')), luz: buildGeometry(caixas('luz')), placa: buildGeometry(caixas('placa')),
    face: buildGeometry(() => { for (const p of f.portas) if (p.k === 'placa') faceDaPlaca(p); }),
  };
  return f.malhasSaida;
}
// as duas faces com o letreiro de uma placa de saída (dos dois lados)
function faceDaPlaca(p) {
  const w = p.s1 - p.s0, d = p.z1 - p.z0, [y0, y1] = [p.y0 + 3, p.y1 - 3];
  beginShape(QUADS);
  if (w <= d) for (const lado of [-1, 1]) {              // de frente para s
    const x = lado < 0 ? p.s0 - 0.5 : p.s1 + 0.5, [a, b] = lado > 0 ? [p.z1 - 3, p.z0 + 3] : [p.z0 + 3, p.z1 - 3];
    normal(lado, 0, 0); vertex(x, y0, a, 0, 0); vertex(x, y0, b, 1, 0); vertex(x, y1, b, 1, 1); vertex(x, y1, a, 0, 1);
  } else for (const lado of [-1, 1]) {                   // de frente para t
    const z = lado < 0 ? p.z0 - 0.5 : p.z1 + 0.5, [a, b] = lado > 0 ? [p.s0 + 3, p.s1 - 3] : [p.s1 - 3, p.s0 + 3];
    normal(0, 0, lado); vertex(a, y0, z, 0, 0); vertex(b, y0, z, 1, 0); vertex(b, y1, z, 1, 1); vertex(a, y1, z, 0, 1);
  }
  endShape();
}

// uma luminária que pisca: quase sempre acesa, com apagões curtos e irregulares
function acesa(l) {
  if (!l.pisca) return true;
  const t = relogio + l.fase;
  // (a do salão escuro falha mais: é a única luz dele)
  if (l.forte) return !(Math.sin(t * 1.1) * Math.sin(t * 0.37) > 0.45 && Math.sin(t * 27) > -0.3);
  return !(Math.sin(t * 0.9) * Math.sin(t * 0.31) > 0.82 && Math.sin(t * 31) > -0.2);
}

// A saída: cada parte da porta 4D, já cortada pela fatia, é uma caixa. A placa
// de SAÍDA é escrita nas duas faces mais largas, para ler certo dos dois lados.
const pulso = () => 0.75 + 0.25 * Math.sin(relogio * 3);
function desenharSaida(p) {
  const w = p.s1 - p.s0, d = p.z1 - p.z0, h = p.y1 - p.y0;
  push();
  translate((p.s0 + p.s1) / 2, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2);
  if (p.k === 'batente') { fill(70, 62, 48); specularMaterial(20); box(w, h, d); }
  else if (p.k === 'luz') { emissiveMaterial(255 * pulso(), 248 * pulso(), 220 * pulso()); fill(255); box(w, h, d); }
  else {
    fill(30, 90, 50); box(w, h, d);
    pop(); push();
    texture(texPlacas[0]); emissiveMaterial(40, 90, 50);
    const [y0, y1] = [p.y0 + 3, p.y1 - 3];
    beginShape(QUADS);
    if (w <= d) for (const lado of [-1, 1]) {              // de frente para s
      const x = lado < 0 ? p.s0 - 0.5 : p.s1 + 0.5, [a, b] = lado > 0 ? [p.z1 - 3, p.z0 + 3] : [p.z0 + 3, p.z1 - 3];
      vertex(x, y0, a, 0, 0); vertex(x, y0, b, 1, 0); vertex(x, y1, b, 1, 1); vertex(x, y1, a, 0, 1);
    } else for (const lado of [-1, 1]) {                   // de frente para t
      const z = lado < 0 ? p.z0 - 0.5 : p.z1 + 0.5, [a, b] = lado > 0 ? [p.s0 + 3, p.s1 - 3] : [p.s1 - 3, p.s0 + 3];
      vertex(a, y0, z, 0, 0); vertex(b, y0, z, 1, 0); vertex(b, y1, z, 1, 1); vertex(a, y1, z, 0, 1);
    }
    endShape();
  }
  pop();
}
// das cópias de um ponto no toro, a mais próxima do jogador (em x e z)
function maisPerto(x, z) {
  let dx = x - jogador.x, dz = z - jogador.z;
  dx -= Math.round(dx / LARG()) * LARG(); dz -= Math.round(dz / PROF()) * PROF();
  return [jogador.x + dx, jogador.z + dz];
}

function aplicarEspelho() {
  const cv = document.querySelector('canvas');
  if (cv) cv.style.transform = espelhado ? 'scaleX(-1)' : '';
}

// ===================================================== andar e colidir ===
// No p5.js 2, keyIsDown() recebe o nome físico da tecla ('KeyW') ou o caractere,
// não mais o código numérico. 'KeyW' é a posição da tecla: funciona com Caps Lock
// e em qualquer layout de teclado.

function mover(dt) {
  // girar com as setas (alternativa ao mouse)
  const sinal = espelhado ? -1 : 1;                       // espelhado, esquerda e direita trocam
  if (keyIsDown(LEFT_ARROW)) jogador.yaw -= 2.2 * dt * sinal;
  if (keyIsDown(RIGHT_ARROW)) jogador.yaw += 2.2 * dt * sinal;
  let f = 0, l = 0;
  if (keyIsDown('KeyW') || keyIsDown(UP_ARROW)) f += 1;
  if (keyIsDown('KeyS') || keyIsDown(DOWN_ARROW)) f -= 1;
  if (keyIsDown('KeyD')) l += sinal;
  if (keyIsDown('KeyA')) l -= sinal;
  if (!f && !l) return;
  andou = true;
  const n = Math.hypot(f, l);
  const cx = Math.cos(jogador.yaw), sz = Math.sin(jogador.yaw);
  const dx = (cx * f - sz * l) / n * VELOCIDADE * dt, dz = (sz * f + cx * l) / n * VELOCIDADE * dt;
  // anda em passos pequenos para não atravessar paredes finas
  const passos = Math.ceil(Math.hypot(dx, dz) / 10);
  let dds = dx / passos, ddz = dz / passos;
  for (let k = 0; k < passos; k++) {
    const antes = [jogador.x, jogador.z];
    passo4D(dds, ddz, obterFatia(0));
    // passou por um portal: o resto do passo continua do outro lado, girado junto
    const b = atravessouBoca(antes);
    if (b) [dds, ddz] = aplicarM(b.M, [dds, ddz]);
  }
  // o toro: saiu por um lado, volta pelo outro (as cópias desenhadas em volta escondem o salto)
  jogador.x = md(jogador.x, LARG()); jogador.z = md(jogador.z, PROF());
  jogador.w = md(jogador.w, FUND());
}

// ================================================== as portas instáveis ===
// Uma porta instável troca de estado quando: (1) você já passou perto dela
// (a menos de duas células, na fatia) e (2) agora ela está fora da sua vista:
// fora do campo de visão, ou fora da fatia. Ela nunca fecha em cima de você.

const MEIO_CAMPO_H = () => Math.atan(Math.tan(CAMPO / 2) * width / height) + 0.25;   // metade da abertura horizontal, com folga

// onde a porta aparece na fatia, em relação ao jogador (a cópia mais perto); null se não aparece
function portaNaFatia(p) {
  const { x, z, w, teta, fi } = jogador;
  let melhor = null;
  for (const [a, b, d] of COPIAS3) {
    const r = fatiaDaCaixa(p.caixa, x - a * LARG(), z - b * PROF(), w - d * FUND(), teta, fi);
    if (!r) continue;
    const o = { du: (r[0] + r[1]) / 2, dz: (r[2] + r[3]) / 2, meiaU: (r[1] - r[0]) / 2, meiaZ: (r[3] - r[2]) / 2 };
    o.d = Math.hypot(o.du, o.dz);
    if (!melhor || o.d < melhor.d) melhor = o;
  }
  return melhor;
}

// Os olhos virtuais dos portais que estão sendo desenhados: onde o jogador
// "estaria" do outro lado de cada um (a mesma conta de renderizarVista), o
// centro da boca de lá e a direção em que se olha através dela.
function olhosDosPortais() {
  return bocasVisiveis().map(({ b, off }) => {
    const p = levar(b, [jogador.x, jogador.z], off);
    const q = [md(p[0], LARG()), md(p[1], PROF())];
    const d = aplicarM(b.M, [Math.cos(jogador.yaw), Math.sin(jogador.yaw)]);
    return { x: q[0], z: q[1], yaw: Math.atan2(d[1], d[0]), boca: [b.alvo.c[0] + q[0] - p[0], b.alvo.c[1] + q[1] - p[1]], n: aplicarM(b.M, b.n), meia: b.meia,
      aqui: { boca: [b.c[0] + off[0], b.c[1] + off[1]], n: b.n, meia: b.meia } };          // a boca deste lado
  });
}

// A LINHA DE VISÃO até uma porta instável, na grade da camada (parado numa
// orientação). Um raio sai do olho e anda de célula em célula até a porta: se
// cruza antes uma parede fechada, a porta não é vista. Valem todas as cópias da
// porta no toro que estejam no campo de visão e dentro da névoa, e três pontos
// ao longo dela. Devolve { ve, perto } (perto: a menos de 2,2 células).
//   olho: { q: [s, t], yaw }, em coordenadas da camada (o, k)
//   portal: o olho é o virtual de um portal; o raio só vale se passa pela
//           abertura da boca de lá ({ boca, n, meia }) e começa nela
//   bocas: as bocas dos portais desenhados, deste lado; um raio direto que
//           entra numa delas não vê o que está atrás (ali aparece o outro lado)
function portaVista(p, o, k, olho, portal, bocasAqui) {
  const [es, et] = EIXOS_TELA[o], eh = EIXO_ESCONDIDO[o], N = tamanhos();
  const c = [p.i, p.j, p.l], ax = p.tipo === 'L' ? 0 : 1;
  if (ax === eh || c[eh] !== k) return { ve: false, perto: false };      // a fatia não a mostra
  const pa = c[es], pb = c[et], normalS = ax === es;
  const centro = normalS ? [(pa + 1) * CEL, (pb + 0.5) * CEL] : [(pa + 0.5) * CEL, (pb + 1) * CEL];
  const ao = normalS ? [0, 1] : [1, 0];                                    // a direção ao longo da porta
  const Ls = N[es] * CEL, Lt = N[et] * CEL, R = NEVOA[1], meioCampo = MEIO_CAMPO_H();
  const fechada = (a, b, s) => { const q = [0, 0, 0]; q[es] = md(a, N[es]); q[et] = md(b, N[et]); q[eh] = k; return parede[TIPO_DO_EIXO[s ? es : et]][q[0]][q[1]][q[2]]; };
  const ehAPorta = (a, b, s) => s === normalS && md(a, N[es]) === pa && md(b, N[et]) === pb;
  const cruzaBoca = (A, B, bo) => {            // o segmento A→B passa pela abertura da boca? devolve t, ou −1
    const d0 = (A[0] - bo.boca[0]) * bo.n[0] + (A[1] - bo.boca[1]) * bo.n[1], d1 = (B[0] - bo.boca[0]) * bo.n[0] + (B[1] - bo.boca[1]) * bo.n[1];
    if (d0 * d1 >= 0) return -1;
    const t = d0 / (d0 - d1), X = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    return Math.abs((X[0] - bo.boca[0]) * -bo.n[1] + (X[1] - bo.boca[1]) * bo.n[0]) < bo.meia ? t : -1;
  };
  let ve = false, perto = false;
  const ms = Math.ceil(R / Ls) + 1, mt = Math.ceil(R / Lt) + 1;
  const m0 = Math.round((olho.q[0] - centro[0]) / Ls), n0 = Math.round((olho.q[1] - centro[1]) / Lt);
  for (let m = m0 - ms; m <= m0 + ms && !(ve && perto); m++) for (let n = n0 - mt; n <= n0 + mt; n++) for (const lado of [0, -0.3, 0.3]) {
    const T = [centro[0] + m * Ls + ao[0] * lado * CEL, centro[1] + n * Lt + ao[1] * lado * CEL];
    const dx = T[0] - olho.q[0], dy = T[1] - olho.q[1], dist = Math.hypot(dx, dy);
    if (dist > R || dist < 1) continue;
    let ang = Math.atan2(dy, dx) - olho.yaw; ang = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (Math.abs(ang) > meioCampo) continue;
    const ux = dx / dist, uy = dy / dist, fim = dist + 6;                  // (um pouco além, para cruzar a porta)
    let t = 0;
    if (portal) { const tb = cruzaBoca(olho.q, T, portal); if (tb < 0) continue; t = tb * dist + 1; }
    else if (bocasAqui.some(bo => cruzaBoca(olho.q, T, bo) >= 0)) continue;
    // anda pela grade: a cada passo, a próxima linha de s ou de t
    let a = Math.floor((olho.q[0] + ux * t) / CEL), b = Math.floor((olho.q[1] + uy * t) / CEL), achou = false;
    for (let passo = 0; passo < 80; passo++) {
      const ts = ux > 0 ? ((a + 1) * CEL - olho.q[0]) / ux : ux < 0 ? (a * CEL - olho.q[0]) / ux : Infinity;
      const tt = uy > 0 ? ((b + 1) * CEL - olho.q[1]) / uy : uy < 0 ? (b * CEL - olho.q[1]) / uy : Infinity;
      const emS = ts < tt, tn = Math.min(ts, tt);
      if (tn > fim) break;
      // a parede cruzada: do lado + da célula de índice menor
      const wa = emS ? (ux > 0 ? a : a - 1) : a, wb = emS ? b : (uy > 0 ? b : b - 1);
      if (ehAPorta(wa, wb, emS)) { achou = true; break; }
      if (fechada(wa, wb, emS)) break;
      if (emS) a += ux > 0 ? 1 : -1; else b += uy > 0 ? 1 : -1;
    }
    if (achou) { ve = true; if (dist < CEL * 2.2) perto = true; }
  }
  return { ve, perto };
}

function atualizarInstaveis() {
  const oP = +Object.keys(ORIENTACOES).find(o => ORIENTACOES[o][0] === jogador.teta && ORIENTACOES[o][1] === jogador.fi) || 0;
  const olhos = oP === 1 ? olhosDosPortais() : [];
  const P4 = [jogador.x, jogador.z, jogador.w];
  for (const p of instaveis) {
    const o = portaNaFatia(p);
    let ve = false, pertoVista = false;
    if (oP) {
      // parado: a linha de visão na grade da camada, direta e através dos portais desenhados
      const k = camadaNaOrientacao(oP, ...P4), [es, et] = EIXOS_TELA[oP];
      ({ ve, perto: pertoVista } = portaVista(p, oP, k, { q: [P4[es], P4[et]], yaw: jogador.yaw }, null, olhos.map(v => v.aqui)));
      if (o && o.d < CEL * 0.6) { ve = true; pertoVista = true; }       // colado nela
      // através de um portal: senão ela trocaria bem na frente do jogador, que a olha por ele
      for (const v of olhos) {
        if (ve && pertoVista) break;
        const r = portaVista(p, 1, k, { q: [v.x, v.z], yaw: v.yaw }, v, []);
        if (r.ve) ve = true;
        if (r.perto) pertoVista = true;
      }
    } else if (o) {
      // no meio do giro: como antes, a cópia mais próxima dentro do campo de visão
      let ang = Math.atan2(o.dz, o.du) - jogador.yaw;
      ang = Math.atan2(Math.sin(ang), Math.cos(ang));
      ve = o.d < CEL * 0.6 || Math.abs(ang) <= MEIO_CAMPO_H();
      pertoVista = ve && o.d < CEL * 2.2;
    }
    if (pertoVista) p.vistaPerto = true;
    if (!ve && p.vistaPerto && relogio - p.desde > 1.2) {
      // troca — mas nunca fecha em cima do jogador
      if (p.aberta && o && Math.abs(o.du) < o.meiaU + RAIO_JOGADOR && Math.abs(o.dz) < o.meiaZ + RAIO_JOGADOR) continue;
      p.aberta = !p.aberta;
      somDaPorta(o ? o.d : 6 * CEL);
      definirParede(p, p.aberta ? 0 : 1);
      p.vistaPerto = false;
      p.desde = relogio;
      versaoMundo++;
    }
  }
}

// ============================================================= interface ===

function criarInterface() {
  ui.dica = createDiv('clique para olhar com o mouse · W A S D anda · setas giram · 1 2 3 trocam a orientação da fatia · M mapas · H dica · N som · Esc pausa');
  ui.dica.class('dica');
  // embaixo, discretas, as três orientações; a atual fica acesa
  ui.orient = createDiv([1, 2, 3].map(k => `<span>${k} ${NOMES[k]}</span>`).join(''));
  // uma linha acima delas, para avisos e para a dica do próximo passo (H)
  ui.passo = createDiv(''); ui.passo.class('passo');
  ui.orient.class('orient');
  ui.mapaEl = document.createElement('canvas');      // o mapa é um canvas 2D comum, por cima
  ui.mapaEl.className = 'mapa';
  document.body.appendChild(ui.mapaEl);
  ui.mapaEl2 = document.createElement('canvas');     // o segundo, para os dois mapas lado a lado
  ui.mapaEl2.className = 'mapa';
  document.body.appendChild(ui.mapaEl2);

  const cv = document.querySelector('canvas');
  cv.addEventListener('pointerdown', iniciarSom);
  cv.addEventListener('click', () => { if (estado === 'jogo') prenderPonteiro(); });
  document.addEventListener('pointerlockchange', () => {
    const antes = travado;
    travado = document.pointerLockElement === cv;
    if (antes && !travado && estado === 'jogo') pausar();     // Esc solta o ponteiro: pausa
  });
  document.addEventListener('mousemove', e => {
    if (estado !== 'jogo' || (!travado && !arrastando)) return;
    const k = 0.0025 * opcoes.sensib;
    jogador.yaw += e.movementX * k * (espelhado ? -1 : 1);
    jogador.pitch = Math.max(-1.45, Math.min(1.2, jogador.pitch - e.movementY * k * (opcoes.inverterY ? -1 : 1)));
  });
  // sem trava do ponteiro (alguns ambientes não deixam), arrastar também gira
  cv.addEventListener('pointerdown', () => { if (estado === 'jogo') arrastando = true; });
  document.addEventListener('pointerup', () => { arrastando = false; });
}

// A legenda de filmadora (com a fita VHS ligada): PLAY em cima, a data e a
// hora embaixo, com o relógio andando a partir das 3:41 da madrugada.
function atualizarLegendaVhs(jogo) {
  if (!ui.vhs) {
    ui.vhs = document.createElement('div'); ui.vhs.className = 'vhs';
    ui.vhs.innerHTML = '<span class="vhs-play">PLAY &#9654;</span><span class="vhs-data"></span>';
    document.body.appendChild(ui.vhs);
  }
  const liga = jogo && opcoes.camera && opcoes.vhs;
  ui.vhs.style.display = liga ? 'block' : 'none';
  if (!liga) return;
  const seg = Math.floor(3 * 3600 + 41 * 60 + stats.tempo), hh = Math.floor(seg / 3600) % 12 || 12, mm = Math.floor(seg / 60) % 60, ss = seg % 60;
  const txt = `AM ${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}<br>SET. 12 1996`;
  const el = ui.vhs.querySelector('.vhs-data');
  if (el.innerHTML !== txt) el.innerHTML = txt;
}

function atualizarInterface() {
  atualizarLegendaVhs(estado === 'jogo');
  atualizarCartao();
  // fora do jogo, o painel de cima não aparece
  const jogo = estado === 'jogo';
  for (const e of [ui.dica, ui.orient, ui.passo]) e.style('visibility', jogo ? 'visible' : 'hidden');
  // as células andadas (cada vez que se entra numa célula)
  const aqui = celulaDe(jogador.x, jogador.z, jogador.w).join(',');
  if (jogo && aqui !== stats.ultima) { stats.celulas++; stats.ultima = aqui; }
  // a única dica são os controles, e ela some quando você começa a andar
  if (andou && dicaSome < 0) dicaSome = relogio;
  const a = dicaSome < 0 ? 0.4 : Math.max(0, 0.4 * (1 - (relogio - dicaSome) / 2));
  ui.dica.style('color', `rgba(255,255,255,${a})`);
  // a orientação escolhida acende; enquanto a fatia gira, ela pisca de leve
  const parada = jogador.teta === ORIENTACOES[jogador.alvo][0] && jogador.fi === ORIENTACOES[jogador.alvo][1];
  [...ui.orient.elt.children].forEach((e, k) => {
    e.style.display = k < liberadas ? 'inline' : 'none';
    e.style.opacity = k + 1 === jogador.alvo ? (parada ? 0.9 : 0.5 + 0.4 * Math.sin(relogio * 12)) : 0.25;
  });
  // o rastro: a célula em que o jogador está
  rastro.add(celulaDe(jogador.x, jogador.z, jogador.w).join(','));
  // o aviso, se houver; senão a dica do próximo passo, se ligada
  const txt = relogio < aviso.ate ? aviso.texto : dicaLigada ? proximoPassoTexto() : '';
  if (ui.passo.elt.textContent !== txt) ui.passo.html(txt);
  // os mapas não ficam mais soltos na tela: são desenhados em canvases escondidos
  // e copiados para a tela do aparelho de mão (desenharAparelho)
  ui.mapaEl.style.display = 'none'; ui.mapaEl2.style.display = 'none';
  if (!jogo) return;
  if (mapaVisivel === 1) desenharMapa(ui.mapaEl, 300);
  if (mapaVisivel === 2) desenharMapa3D(ui.mapaEl, 300);
  if (mapaVisivel === 3) { desenharMapa(ui.mapaEl, 300); desenharMapa3D(ui.mapaEl2, 300); }
  if (mapaVisivel || relogio < aparelho.ate) atualizarTelaAparelho();
}

// ============================================================= o aparelho ===
// O mapa é um aparelho de mão: um computador portátil dos anos 90, que o jogador
// levanta com M. Ele é desenhado DENTRO da cena, preso à câmera, então também
// passa pelo filtro de fita. A tela dele é um p5.Graphics 2D: os mapas (os
// mesmos de antes) à esquerda, uma leitura em texto à direita, e por cima as
// linhas de varredura e o brilho de um tubo.
const aparelho = { t: 0, tela: null, olho: null, ate: -1, botao: null, t0: -9 };
// Apertar um botão do aparelho (1, 2, 3 ou 'M'): a mão esquerda entra e aperta;
// o aparelho fica levantado por pelo menos `dura` segundos, mesmo com o mapa guardado.
function apertarBotao(b, dura) { aparelho.botao = b; aparelho.t0 = relogio; aparelho.ate = Math.max(aparelho.ate, relogio + dura); }
const BOTOES_AP = { 1: [-8.0, -6.3], 2: [-5.9, -4.2], 3: [-3.8, -2.1], M: [5.6, 8.0] };   // de x0 a x1, na faixa de baixo
const TELA_AP = [640, 400];
function atualizarTelaAparelho() {
  if (!aparelho.tela) { aparelho.tela = createGraphics(TELA_AP[0], TELA_AP[1]); aparelho.tela.pixelDensity(1); }
  const tg = aparelho.tela, g = tg.drawingContext, [W, H] = TELA_AP;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#050a06'; g.fillRect(0, 0, W, H);
  const verde = '#7dffa0', fraco = 'rgba(125,255,160,0.55)';
  g.font = 'bold 15px "Courier New", monospace'; g.textBaseline = 'top';
  // o cabeçalho
  g.fillStyle = verde; g.fillText('NAV-4D', 12, 8);
  g.fillStyle = fraco; g.fillText(['ORIENTACAO', 'FATIA', 'VOLUME', 'FATIA + VOLUME'][mapaVisivel], 84, 8);
  const pisca = Math.floor(relogio * 2) % 2 === 0;
  g.fillStyle = verde; g.fillText((pisca ? '\u25cf ' : '  ') + relogioTexto(stats.tempo), W - 84, 8);
  g.fillStyle = fraco; g.fillRect(12, 28, W - 24, 1);
  const co = c => c.map(v => v + 1), eu = co(celulaDe(jogador.x, jogador.z, jogador.w));
  if (mapaVisivel === 0) {
    // com o mapa guardado, a página da troca de orientação: as três, a de destino acesa
    const girando = jogador.teta !== ORIENTACOES[jogador.alvo][0] || jogador.fi !== ORIENTACOES[jogador.alvo][1];
    for (const o of [1, 2, 3]) {
      const x = 40 + (o - 1) * 195, y = 110, ativa = o === jogador.alvo, tem = o <= liberadas;
      g.strokeStyle = tem ? verde : 'rgba(125,255,160,0.2)'; g.lineWidth = ativa ? 4 : 1.5;
      if (ativa) { g.fillStyle = 'rgba(125,255,160,0.22)'; g.fillRect(x, y, 170, 150); }
      g.strokeRect(x, y, 170, 150);
      g.fillStyle = tem ? verde : 'rgba(125,255,160,0.25)';
      g.font = 'bold 64px "Courier New", monospace'; g.fillText(String(o), x + 66, y + 20);
      g.font = 'bold 24px "Courier New", monospace'; g.fillText(tem ? NOMES[o] : '- - -', x + 50, y + 100);
    }
    g.fillStyle = verde; g.font = 'bold 22px "Courier New", monospace';
    g.fillText(girando ? (Math.floor(relogio * 4) % 2 ? 'GIRANDO A FATIA ...' : 'GIRANDO A FATIA') : 'FATIA ' + jogador.alvo + '  ' + NOMES[jogador.alvo], 40, 300);
  } else if (mapaVisivel === 3) {
    // os dois mapas lado a lado
    const L = 300, y = 38;
    g.drawImage(ui.mapaEl, 0, 0, ui.mapaEl.width, ui.mapaEl.height, 14, y, L, L * ui.mapaEl.height / ui.mapaEl.width);
    g.drawImage(ui.mapaEl2, 0, 0, ui.mapaEl2.width, ui.mapaEl2.height, W - 14 - L, y, L, L * ui.mapaEl2.height / ui.mapaEl2.width);
  } else {
    const L = 322, y = 38;
    g.drawImage(ui.mapaEl, 0, 0, ui.mapaEl.width, ui.mapaEl.height, 14, y, L, L * ui.mapaEl.height / ui.mapaEl.width);
    // a leitura, à direita
    const x = 360; let ly = 46;
    const linha = (rot, val, cor = verde) => { g.fillStyle = fraco; g.font = 'bold 14px "Courier New", monospace'; g.fillText(rot, x, ly); g.fillStyle = cor; g.font = 'bold 26px "Courier New", monospace'; g.fillText(val, x, ly + 16); ly += 54; };
    linha('ORIENTACAO', jogador.alvo + '  ' + NOMES[jogador.alvo]);
    linha('POSICAO  x  z  w', eu.join('  '));
    linha('SAIDA    x  z  w', co(saida).join('  '), '#ffd27a');
    linha('NIVEL', nivel + '   ' + tamanhoDoNivel(nivel));
    g.fillStyle = fraco; g.font = 'bold 14px "Courier New", monospace';
    g.fillText('[M] pagina  [H] rota', x, H - 46);
    g.fillText('[1][2][3] orientacao', x, H - 28);
  }
  // o tubo: linhas de varredura, brilho no centro, cantos escuros
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.62);
  gr.addColorStop(0, 'rgba(120,255,160,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // uma barra clara que desce devagar pela tela
  const by = (relogio * 60) % (H + 80) - 80;
  g.fillStyle = 'rgba(160,255,190,0.05)'; g.fillRect(0, by, W, 60);
}

// um quadrilátero no mundo (4 cantos, a normal e as coordenadas de textura)
function quadM(a, b, c, d, n) {
  beginShape(QUADS); normal(n[0], n[1], n[2]);
  vertex(a[0], a[1], a[2], 0, 0); vertex(b[0], b[1], b[2], 1, 0); vertex(c[0], c[1], c[2], 1, 1); vertex(d[0], d[1], d[2], 0, 1);
  endShape();
}
// O corpo do jogador, para quando se olha para baixo: tronco, pernas e sapatos,
// presos à posição dele (e não à inclinação da câmera). As pernas andam com a
// fase dos passos. Feito de barras no mundo, com as luzes da cena.
function desenharCorpo(olho) {
  const yaw = jogador.yaw, h = [Math.cos(yaw), 0, Math.sin(yaw)], m = espelhado ? -1 : 1, r = [Math.sin(yaw) * -m, 0, Math.cos(yaw) * m];   // (espelhado: o corpo também, como o aparelho)
  const B = [olho.e[0], 0, olho.e[2]];
  const pt = (frente, lado, y) => [B[0] + h[0] * frente + r[0] * lado, y, B[2] + h[2] * frente + r[2] * lado];
  // uma barra no mundo, de A a B, com largura w (para o lado) e h2 (para a frente)
  const barra = (A, Bp, w, h2) => {
    const d = [0, 1, 2].map(i => Bp[i] - A[i]), L = Math.hypot(...d), D = d.map(v => v / L);
    let U = [0, 1, 2].map(i => h[i] - D[i] * (h[0] * D[0] + h[1] * D[1] + h[2] * D[2])); const lu = Math.hypot(...U); U = lu > 1e-3 ? U.map(v => v / lu) : [0, -1, 0];   // (barra deitada para a frente: "cima" é o céu)
    const S = r;
    const c = (t, a, b) => [0, 1, 2].map(i => A[i] + D[i] * t * L + S[i] * a * w / 2 + U[i] * b * h2 / 2);
    quadM(c(0, -1, 1), c(1, -1, 1), c(1, 1, 1), c(0, 1, 1), U);
    quadM(c(0, 1, -1), c(1, 1, -1), c(1, -1, -1), c(0, -1, -1), U.map(v => -v));
    quadM(c(0, 1, 1), c(1, 1, 1), c(1, 1, -1), c(0, 1, -1), S);
    quadM(c(0, -1, -1), c(1, -1, -1), c(1, -1, 1), c(0, -1, 1), S.map(v => -v));
    quadM(c(0, -1, 1), c(0, 1, 1), c(0, 1, -1), c(0, -1, -1), D.map(v => -v));
    quadM(c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), D);
  };
  const f = balanco.forca, fase = balanco.fase;
  const ombro = -OLHO + 46, quadril = -OLHO * 0.5, tras = -15;
  push(); noStroke(); specularMaterial(0);
  // o tronco (a jaqueta): o peito mais à frente que os ombros, o zíper, a barra
  fill(96, 108, 86); barra(pt(tras, 0, ombro), pt(tras + 3, 0, quadril + 4), 36, 17);
  fill(70, 80, 64); barra(pt(tras + 3, 0, quadril + 4), pt(tras + 3, 0, quadril - 3), 37, 18);
  fill(40, 44, 38); barra(pt(tras + 9, 0, ombro + 3), pt(tras + 12, 0, quadril + 4), 2.2, 1.2);
  // os braços, ao lado do corpo (o direito mais à frente: é o que segura o aparelho)
  fill(88, 100, 80);
  barra(pt(tras + 1, -22, ombro + 2), pt(tras + 6, -23, quadril + 6), 9, 10);
  barra(pt(tras + 1, 22, ombro + 2), pt(tras + 16, 23, quadril + 18), 9, 10);
  // as pernas, que balançam em oposição, e os sapatos (com a ponta mais clara)
  for (const lado of [-1, 1]) {
    const a = Math.sin(fase) * 0.55 * f * lado;                 // o ângulo da perna
    const len = -quadril - 7, x0 = tras + 5, pe = [x0 + Math.sin(a) * len, lado * 9.5, quadril + Math.cos(a) * len];
    fill(52, 62, 96); barra(pt(x0, lado * 9.5, quadril - 3), pt(pe[0], pe[1], pe[2]), 14, 14);
    fill(58, 42, 30); barra(pt(pe[0] - 6, pe[1], pe[2] + 3.5), pt(pe[0] + 22, pe[1], pe[2] + 3.5), 13, 7);
    fill(210, 205, 190); barra(pt(pe[0] + 22, pe[1], pe[2] + 3.5), pt(pe[0] + 27, pe[1], pe[2] + 3.5), 13, 7);
  }
  pop();
}

function desenharAparelho(dt) {
  const alvo = estado === 'jogo' && (mapaVisivel || relogio < aparelho.ate) ? 1 : 0;
  aparelho.t += (alvo - aparelho.t) * Math.min(1, dt * 9);
  if (aparelho.t < 0.01 || !aparelho.olho || !aparelho.tela) return;
  const t = aparelho.t, k = 1 - (1 - t) * (1 - t);              // sobe rápido e assenta
  // no mundo espelhado (a tela inteira é virada com CSS), o aparelho é montado
  // espelhado também: virado duas vezes, continua na mão direita, como antes
  const { e, f, u } = aparelho.olho, r = espelhado ? aparelho.olho.r.map(v => -v) : aparelho.olho.r;
  const soma = (...vs) => [0, 1, 2].map(i => vs.reduce((acc, [v, m]) => acc + v[i] * m, 0));
  // os eixos do aparelho: virado um pouco para o centro da tela e deitado para trás
  const a = 0.16, b = 0.07, Z0 = f.map(v => -v);                // a tela vira um pouco para o centro da visão
  const X = soma([r, Math.cos(a)], [Z0, Math.sin(a)]), Z1 = soma([Z0, Math.cos(a)], [r, -Math.sin(a)]);
  const Y = soma([u, Math.cos(b)], [Z1, -Math.sin(b)]), Z = soma([Z1, Math.cos(b)], [u, Math.sin(b)]);
  // o centro: à frente, à direita e embaixo; guardado, fica abaixo da tela; balança com os passos
  const bal = opcoes.camera ? balanco.forca : 0;
  // a distância é escolhida para ele ocupar cerca de 60% da altura da tela (e no
  // máximo 62% da largura), encostado no canto inferior direito, seja qual for o
  // campo de visão e a proporção da janela
  const tg = Math.tan(CAMPO / 2), asp = width / height;
  const d = Math.max(13.2 / (0.6 * 2 * tg), 18.4 / (0.62 * 2 * tg * asp));
  const mh = d * tg, mw = mh * asp;                             // meia altura e meia largura visíveis
  const C = soma([e, 1], [f, d], [r, mw - 11.2 + Math.cos(balanco.fase) * 0.25 * bal], [u, -(mh - 8.9) - (1 - k) * 2.1 * mh - Math.abs(Math.sin(balanco.fase)) * 0.3 * bal]);
  const P = (x, y, z) => soma([C, 1], [X, x], [Y, y], [Z, z]);
  const caixa = (x0, x1, y0, y1, z0, z1) => {
    quadM(P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1), P(x0, y0, z1), Z);                      // frente
    quadM(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), Y);                      // cima
    quadM(P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x0, y0, z0), Y.map(v => -v));         // baixo
    quadM(P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1), P(x0, y0, z0), X.map(v => -v));         // esquerda
    quadM(P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), X);                      // direita
  };
  const gl = drawingContext; gl.clear(gl.DEPTH_BUFFER_BIT);      // por cima do mundo
  push(); noStroke();
  // o corpo, a moldura, os botões, a antena
  fill(96, 98, 90); specularMaterial(30); shininess(8); caixa(-9.2, 9.2, -6.6, 6.6, -1.6, 0);
  fill(22, 23, 22); caixa(-8.2, 8.2, -4.6, 5.9, 0, 0.25);
  // os botões (1, 2, 3 e o do mapa): o apertado afunda
  const pp = (relogio - aparelho.t0) / 0.7, q = pp > 0 && pp < 1 ? Math.sin(Math.PI * pp) : 0;   // o aperto: 0 → 1 → 0
  for (const [b, [x0, x1]] of Object.entries(BOTOES_AP)) {
    const fundo = String(aparelho.botao) === b && q > 0.8 ? 0.12 : 0.4;
    if (b === 'M') fill(150, 60, 40); else fill(58, 60, 56);
    caixa(x0, x1, -6.1, -5.1, 0, fundo);
  }
  // as mãos: uma barra entre dois pontos (em coordenadas do aparelho)
  const barra = (A, B, w, h) => {
    const d = [0, 1, 2].map(i => B[i] - A[i]), L = Math.hypot(...d), D = d.map(v => v / L);
    let S = [D[1] * 1 - D[2] * 0, D[2] * 0 - D[0] * 1, 0]; const ls = Math.hypot(...S) || 1; S = S.map(v => v / ls);   // D × (0,0,1)
    const U = [D[1] * S[2] - D[2] * S[1], D[2] * S[0] - D[0] * S[2], D[0] * S[1] - D[1] * S[0]];
    const c = (t, a, b) => P(...[0, 1, 2].map(i => A[i] + D[i] * t * L + S[i] * a * w / 2 + U[i] * b * h / 2));
    const nW = v => soma([X, v[0]], [Y, v[1]], [Z, v[2]]);
    quadM(c(0, -1, 1), c(1, -1, 1), c(1, 1, 1), c(0, 1, 1), nW(U));
    quadM(c(0, 1, -1), c(1, 1, -1), c(1, -1, -1), c(0, -1, -1), nW(U.map(v => -v)));
    quadM(c(0, 1, 1), c(1, 1, 1), c(1, 1, -1), c(0, 1, -1), nW(S));
    quadM(c(0, -1, -1), c(1, -1, -1), c(1, -1, 1), c(0, -1, 1), nW(S.map(v => -v)));
    quadM(c(1, -1, 1), c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), nW(D));
  };
  const PELE = [214, 168, 138], MANGA = [62, 70, 58];
  // a mão direita segura o aparelho por baixo, à direita: o polegar na frente, o antebraço descendo
  fill(...MANGA); barra([11.5, -9.5, -2.5], [17, -22, -7], 4.6, 4.2);
  fill(...PELE); barra([9.9, -6.2, -1.4], [11.6, -9.6, -2.4], 3.6, 2.6);
  barra([9.7, -5.6, 0.45], [8.3, -3.4, 0.5], 1.25, 0.9);
  // a mão esquerda aperta: sai de baixo, à esquerda, encosta o indicador no botão e volta
  if (q > 0 && aparelho.botao !== null) {
    const [x0, x1] = BOTOES_AP[aparelho.botao], alvoB = [(x0 + x1) / 2, -5.6, 0.45];
    const e2 = Math.min(1, q * 1.25), fora = [alvoB[0] - 9, alvoB[1] - 5, 6];
    const ponta = [0, 1, 2].map(i => fora[i] + (alvoB[i] - fora[i]) * e2 * e2 * (3 - 2 * e2));   // a ponta do dedo
    // o dedo aponta para a direita e para cima; a mão e o antebraço vêm da esquerda, por baixo
    const mao = [ponta[0] - 2.5, ponta[1] - 1.1, ponta[2] + 1.5];
    fill(...PELE); barra(mao, ponta, 1.0, 0.9);                                    // o indicador
    barra([mao[0] - 3.4, mao[1] - 1.9, mao[2] + 1.2], [mao[0] + 0.4, mao[1] + 0.2, mao[2]], 3.6, 2.4);   // a mão
    fill(...MANGA); barra([mao[0] - 15, mao[1] - 9, mao[2] + 6], [mao[0] - 3.2, mao[1] - 1.8, mao[2] + 1.1], 4.6, 4.0);
  }
  fill(40, 41, 40); caixa(7.6, 8.2, 6.6, 12.5, -1.3, -0.7);
  // o LED, que pisca, e a tela, que brilha sozinha (sem luz)
  noLights();
  fill(Math.floor(relogio * 2) % 2 ? 255 : 70, 40, 30); caixa(3.9, 4.5, -5.9, -5.3, 0, 0.3);
  // uma luz verde em cima do botão da orientação atual
  { const [x0, x1] = BOTOES_AP[jogador.alvo]; fill(110, 255, 150); caixa(x0 + 0.35, x1 - 0.35, -5.0, -4.82, 0, 0.3); }
  fill(255); texture(aparelho.tela);
  const [a0, a1] = [-7.6, 7.6];
  quadM(P(a0, 5.4, 0.3), P(a1, 5.4, 0.3), P(a1, -4.1, 0.3), P(a0, -4.1, 0.3), Z);
  pop();
}

// a saída vista da fatia atual: o deslocamento dela no plano (ds, dt) e se a
// fatia corta a célula dela
function saidaNaFatiaAtual() {
  const { x, z, w, teta, fi } = jogador;
  // (a diferença dá a volta no toro: fica sempre entre −metade e +metade de cada eixo)
  const volta = (v, L) => v - L * Math.round(v / L);
  const d = [volta((saida[0] + 0.5) * CEL - x, LARG()), volta((saida[1] + 0.5) * CEL - z, PROF()), volta((saida[2] + 0.5) * CEL - w, FUND())];
  const [ea, eb] = eixos(teta, fi);
  const ds = d[0] * ea[0] + d[1] * ea[1] + d[2] * ea[2], dt = d[0] * eb[0] + d[1] * eb[1] + d[2] * eb[2];
  // a fatia corta a célula da saída se a distância do centro dela ao plano (pela
  // normal) é menor que a meia espessura da célula nessa direção
  const nrm = [ea[1] * eb[2] - ea[2] * eb[1], ea[2] * eb[0] - ea[0] * eb[2], ea[0] * eb[1] - ea[1] * eb[0]];
  const fora = Math.abs(d[0] * nrm[0] + d[1] * nrm[1] + d[2] * nrm[2]);
  const saidaNaFatia = fora < CEL / 2 * (Math.abs(nrm[0]) + Math.abs(nrm[1]) + Math.abs(nrm[2])) + 0.01;
  // com sinal, e o nome do eixo fora da fatia (nas orientações paradas)
  const foraSinal = d[0] * nrm[0] + d[1] * nrm[1] + d[2] * nrm[2];
  const eixoFora = Math.abs(nrm[2]) > 0.9 ? 'w' : Math.abs(nrm[0]) > 0.9 ? 'x' : Math.abs(nrm[1]) > 0.9 ? 'z' : '';
  return { ds, dt, saidaNaFatia, fora: foraSinal * Math.sign(nrm[0] + nrm[1] + nrm[2] || 1), eixoFora };
}

// O corte da fatia DENTRO do labirinto (uma cópia só, sem o toro repetido): o
// retângulo [s0, s1] × [t0, t1] em que o plano da fatia passa por dentro do
// bloco [0, LARG] × [0, PROF] × [0, FUND]. Como uma das direções da fatia está
// sempre alinhada a um eixo, esse corte é sempre um retângulo. Os dois mapas
// usam o mesmo retângulo.
function dominioDaFatia() {
  const { x, z, w, teta, fi } = jogador, [sJ, tJ] = naFatia(x, z, w, teta, fi);
  const r = fatiaDaCaixa({ x0: 0, x1: LARG(), z0: 0, z1: PROF(), w0: 0, w1: FUND() }, x, z, w, teta, fi);
  return r ? [sJ + r[0], sJ + r[1], tJ + r[2], tJ + r[3]] : [sJ - CEL, sJ + CEL, tJ - CEL, tJ + CEL];
}
// os nomes dos dois eixos da fatia (o horizontal e o vertical do mapa 2D)
function nomesDosEixos() {
  const { teta, fi } = jogador;
  const s = teta === 0 ? 'x' : teta === Math.PI / 2 ? 'w' : 'x+w', t = fi === 0 ? 'z' : fi === Math.PI / 2 ? 'w' : 'z+w';
  return [s, t];
}

// O mapa (M): a FATIA em que você está, vista de cima: só o corte dela dentro do
// labirinto, com os limites, sem o toro repetido em volta. O que está no mapa é
// exatamente o que existe nessa fatia. As bordas tracejadas dão a volta (o que
// sai por uma entra pela oposta). Paredes "de w" num tom frio, portas instáveis
// em vermelho, portais (só na orientação 1) na cor do par. A saída aparece
// sempre: cheia quando a fatia passa por ela, vazada quando não passa.
function desenharMapa(cv, ladoPedido) {
  const lado = ladoPedido || Math.round(Math.min(240, 0.36 * Math.min(window.innerWidth, window.innerHeight)));
  cv.width = lado; cv.height = lado + 34;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(8,8,12,0.88)'; g.fillRect(0, 0, cv.width, cv.height);
  const { x, z, w, teta, fi } = jogador;
  const f = obterFatia(0), [sJ, tJ] = naFatia(x, z, w, teta, fi);
  // o corte cabe no mapa, centrado, com uma margem para os nomes dos eixos
  const [s0, s1, t0, t1] = dominioDaFatia(), m = 18;
  const k = (lado - 2 * m) / Math.max(s1 - s0, t1 - t0);
  const ox = (lado - (s1 - s0) * k) / 2, oy = (lado - (t1 - t0) * k) / 2;
  const P = (s, t) => [ox + (s - s0) * k, oy + (t - t0) * k];
  const [A, B] = P(s0, t0), [C, D] = P(s1, t1);
  // o chão do corte, e os limites tracejados (dão a volta)
  g.fillStyle = 'rgba(70,62,40,0.55)'; g.fillRect(A, B, C - A, D - B);
  g.setLineDash([4, 3]); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1; g.strokeRect(A, B, C - A, D - B); g.setLineDash([]);
  g.save(); g.beginPath(); g.rect(A, B, C - A, D - B); g.clip();
  // as paredes da fatia (as das cópias do toro só aparecem onde caem dentro do corte)
  const cor = { x: '#d8d2c4', z: '#d8d2c4', w: '#8fa6e8', poco: '#0d0b07', baixa: '#8d96a4' };
  for (const c of f.caixas.concat(f.inst.filter(c => !c.porta.aberta))) {
    if (c.s1 < s0 || c.s0 > s1 || c.z1 < t0 || c.z0 > t1) continue;
    const [a, b] = P(c.s0, c.z0), [d, e] = P(c.s1, c.z1);
    g.fillStyle = c.inst ? '#ff6a5a' : cor[c.tipo];
    g.fillRect(a, b, Math.max(1.5, d - a), Math.max(1.5, e - b));
  }
  // os portais (só existem na orientação 1): coordenadas do labirinto, sem cópia
  if (teta === 0 && fi === 0) for (const b of bocas) {
    if (b.l !== camadaDe(w)) continue;
    const [px, pz] = P(b.c[0], b.c[1]);
    const lx = -b.n[1] * CEL * 0.45 * k, lz = b.n[0] * CEL * 0.45 * k;
    g.strokeStyle = b.cor; g.lineWidth = 4;
    g.beginPath(); g.moveTo(px - lx, pz - lz); g.lineTo(px + lx, pz + lz); g.stroke();
  }
  g.restore();
  // a dica (H), em verde: o caminho até a saída enquanto ele fica nesta fatia;
  // onde ele sai da fatia, um anel com a orientação para a qual trocar
  if (dicaLigada) desenharDica2D(g, P, s0, s1, t0, t1);
  // a saída, em dourado: um quadrado cheio onde ela está, se a fatia a corta;
  // se não, um quadrado tracejado no ponto do corte mais perto dela, com quantas
  // células ela está fora da fatia (e em qual eixo)
  const { saidaNaFatia, eixoFora } = saidaNaFatiaAtual();
  // a posição é a da saída de verdade no corte (o corte é o labirinto inteiro, sem
  // cópias), e não a da cópia do toro mais perto de você: essa pode cair fora do
  // corte quando a saída está a mais de meio labirinto de distância
  const [esR, etR] = naFatia((saida[0] + 0.5) * CEL, (saida[1] + 0.5) * CEL, (saida[2] + 0.5) * CEL, teta, fi);
  let [ex, ez] = P(Math.max(s0, Math.min(s1, esR)), Math.max(t0, Math.min(t1, etR)));
  g.lineWidth = 2; g.strokeStyle = '#ffd27a'; g.fillStyle = '#ffd27a';
  if (saidaNaFatia) g.fillRect(ex - 6, ez - 6, 12, 12);
  else {
    g.setLineDash([3, 2]); g.strokeRect(ex - 6, ez - 6, 12, 12); g.setLineDash([]);
    g.font = '10px Georgia, serif';
    // o eixo fora da fatia e a coordenada da saída nele (absoluta: com duas
    // camadas, "+1" e "−1" seriam a mesma)
    const ie = { x: 0, z: 1, w: 2 }[eixoFora];
    if (eixoFora) g.fillText(`em ${eixoFora} ${saida[ie] + 1}`, Math.max(2, Math.min(ex - 16, lado - 42)), ez < lado - 30 ? ez + 18 : ez - 10);
  }
  // você e para onde olha
  const [px, pz] = P(sJ, tJ);
  g.fillStyle = '#7fd0ff'; g.beginPath(); g.arc(px, pz, 5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7fd0ff'; g.beginPath(); g.moveTo(px, pz); g.lineTo(px + Math.cos(jogador.yaw) * 16, pz + Math.sin(jogador.yaw) * 16); g.stroke();
  // os nomes dos eixos, nas bordas do corte
  const [ns, nt] = nomesDosEixos();
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '11px Georgia, serif';
  g.fillText(ns + ' →', (A + C) / 2 - 8, D + 13);
  g.save(); g.translate(A - 6, (B + D) / 2 + 8); g.rotate(-Math.PI / 2); g.fillText('← ' + nt, 0, 0); g.restore();
  // o texto: a orientação e as coordenadas 4D, em células
  const eu = celulaDe(x, z, w), co = c => `x ${c[0] + 1} · z ${c[1] + 1} · w ${c[2] + 1}`;
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.fillText(`${jogador.alvo} ${NOMES[jogador.alvo]}   você: ${co(eu)}`, 6, lado + 14);
  g.fillStyle = '#ffd27a';
  g.fillText(`saída: ${co(saida)}${saidaNaFatia ? '  (nesta fatia)' : ''}`, 6, lado + 28);
  if (dicaLigada) { g.fillStyle = '#6cf08a'; g.fillText('dica', lado - 30, lado + 28); }
}

// as cores dos mapas, iguais nos dois: dourado é a saída, verde é a dica (H),
// azul é você
function legendaCores(c, x, y) {
  c.font = '11px Georgia, serif';
  const itens = [['■ saída', '#ffd27a'], ['— dica (H)', dicaLigada ? '#6cf08a' : 'rgba(108,240,138,0.35)'], ['● você', '#7fd0ff']];
  for (const [t, cor] of itens) { c.fillStyle = cor; c.fillText(t, x, y); x += c.measureText(t).width + 12; }
}

// A dica no mapa 2D: anda pelo caminho mais curto a partir da sua célula
// enquanto cada passo fica dentro da fatia (ds, dt inteiros, a fatia contém a
// direção) e desenha a linha verde, dando a volta nas bordas do corte. Onde o
// próximo passo sai da fatia (precisa de w, ou de x/z que esta fatia não tem),
// desenha um anel verde e a orientação para a qual trocar.
function desenharDica2D(g, P, s0, s1, t0, t1) {
  const { teta, fi } = jogador;
  // só nas orientações paradas: no meio do giro, as células não caem inteiras no corte
  if (![0, Math.PI / 2].includes(teta) || ![0, Math.PI / 2].includes(fi)) return;
  const cam = caminhoAteSaida();
  if (cam.length < 2) return;
  const [ea, eb] = eixos(teta, fi);
  const Ls = s1 - s0, Lt = t1 - t0, dentro = (v, a, L) => a + ((v - a) % L + L) % L;
  let [s, t] = naFatia(...cam[0].map(v => (v + 0.5) * CEL), teta, fi);
  g.strokeStyle = '#6cf08a'; g.fillStyle = '#6cf08a'; g.lineWidth = 3; g.lineCap = 'round';
  // as linhas ficam dentro do corte (as que dão a volta são cortadas na borda)
  const [A, B] = P(s0, t0), [C, D] = P(s1, t1);
  g.save(); g.beginPath(); g.rect(A, B, C - A, D - B); g.clip();
  let k = 0;
  for (; k < cam.passos.length; k++) {
    const d = cam.passos[k];
    const ds = d[0] * ea[0] + d[1] * ea[1] + d[2] * ea[2], dt = d[0] * eb[0] + d[1] * eb[1] + d[2] * eb[2];
    if (Math.hypot(ds, dt) < 0.9) break;                  // este passo sai da fatia
    let s2 = s + ds * CEL, t2 = t + dt * CEL;
    g.beginPath(); g.moveTo(...P(s, t)); g.lineTo(...P(s2, t2)); g.stroke();
    // passou da borda do corte: continua do outro lado (o toro)
    if (s2 < s0 || s2 > s1 || t2 < t0 || t2 > t1) {
      const s3 = dentro(s2, s0, Ls), t3 = dentro(t2, t0, Lt);
      g.beginPath(); g.moveTo(...P(s3 - ds * CEL, t3 - dt * CEL)); g.lineTo(...P(s3, t3)); g.stroke();
      s2 = s3; t2 = t3;
    }
    s = s2; t = t2;
  }
  g.restore();
  if (k < cam.passos.length) {
    // o caminho sai da fatia aqui: o anel e a orientação que contém o próximo passo
    const d = cam.passos[k], eixo = d[0] ? 0 : d[1] ? 1 : 2;
    const serve = { 0: [1, 3], 1: [1, 2], 2: [2, 3] }[eixo].filter(o => o <= liberadas && o !== jogador.alvo);
    const [px, pz] = P(s, t);
    g.lineWidth = 2; g.beginPath(); g.arc(px, pz, 8, 0, Math.PI * 2); g.stroke();
    g.font = 'bold 11px Georgia, serif';
    g.fillText('→ ' + (serve[0] || '?'), px + 10, pz - 8);
  }
  g.lineCap = 'butt';
}

// O mapa 3D (M duas vezes): o labirinto inteiro em (x, z, w) como um cubo,
// visto de fora, de um ângulo isométrico fixo, com w na vertical. O retângulo é
// a FATIA atual, recortada no cubo (o mesmo corte do mapa 2D), com as MESMAS
// PAREDES do mapa 2D desenhadas nele: os dois mapas mostram a mesma coisa, um de
// cima e o outro de lado. Ele passa por você e gira junto quando você troca de
// orientação. Fora da fatia, só as passagens, bem apagadas, como contexto (cada
// uma é uma linha entre os centros de duas células, azul em w). Você é o ponto
// azul, com uma seta para onde olha; a saída é o cubo dourado.
function desenharMapa3D(cv, ladoPedido) {
  const lado = ladoPedido || Math.round(Math.min(260, 0.4 * Math.min(window.innerWidth, window.innerHeight)));
  if (!mapa3D || mapa3D.width !== lado) {
    if (mapa3D) mapa3D.remove();
    mapa3D = createGraphics(lado, lado, WEBGL);
    mapa3D.pixelDensity(1);
  }
  // a câmera padrão do gráfico olha para o centro, em pixels: u pixels por célula
  const g = mapa3D, N = [COLS, LINS, NW], u = lado * 0.42 / Math.max(...N), k = u / CEL;
  // um ponto (x, z, w) do labirinto, centrado no cubo, com w para cima
  const Q = (x, z, w) => [x * k - COLS * u / 2, -(w * k - NW * u / 2), z * k - LINS * u / 2];
  g.clear(); g.background(8, 8, 12, 225);
  g.push();
  // isométrico e parado: sempre do mesmo ângulo, w para cima
  g.rotateX(-ISO_X);
  g.rotateY(ISO_Y);
  // o contorno do cubo
  g.noFill(); g.stroke(255, 255, 255, 40); g.strokeWeight(1);
  g.box(COLS * u, NW * u, LINS * u);
  // o plano da fatia: em (x, z, w), passa pelo jogador, gerado pelas direções s e t
  const [ea, eb] = eixos(jogador.teta, jogador.fi);
  const nrm = [ea[1] * eb[2] - ea[2] * eb[1], ea[2] * eb[0] - ea[0] * eb[2], ea[0] * eb[1] - ea[1] * eb[0]];
  const P = [jogador.x, jogador.z, jogador.w], noPlano = (x, z, w) => Math.abs((x - P[0]) * nrm[0] + (z - P[1]) * nrm[1] + (w - P[2]) * nrm[2]) < CEL * 0.5;
  // as passagens
  // fora da fatia, as passagens bem apagadas, só como contexto; dentro dela, o
  // mapa desenha as PAREDES (as mesmas do mapa 2D), mais abaixo
  const linha = (a, b, forte, cor) => {
    if (forte) return;
    g.stroke(...cor, 45); g.strokeWeight(1);
    const p = Q(...a), q = Q(...b); g.line(...p, ...q);
  };
  for (let i = 0; i < COLS; i++) for (let j = 0; j < LINS; j++) for (let l = 0; l < NW; l++) {
    const c = [(i + 0.5) * CEL, (j + 0.5) * CEL, (l + 0.5) * CEL];
    for (const [t, d, cor] of [['L', 0, [230, 222, 200]], ['S', 1, [230, 222, 200]], ['W', 2, [120, 160, 255]]]) {
      if (parede[t][i][j][l] || ehInstavel(t, i, j, l)) continue;
      const fim = c.slice(); fim[d] += CEL;
      const idx = [i, j, l][d];
      const forte = noPlano(...c) && noPlano(...fim);
      if (idx + 1 < N[d]) linha(c, fim, forte, cor);
      else {                                   // atravessa a borda do toro: dois tocos
        const meio = c.slice(); meio[d] += CEL / 2; linha(c, meio, forte, cor);
        const ini = c.slice(); ini[d] = 0; const outro = c.slice(); outro[d] = CEL / 2; linha(ini, outro, forte, cor);
      }
    }
  }
  // o rastro: as células por onde você já passou
  g.stroke(255, 255, 255, 110); g.strokeWeight(3);
  for (const k of rastro) { const [i, j, l] = k.split(',').map(Number); g.point(...Q((i + 0.5) * CEL, (j + 0.5) * CEL, (l + 0.5) * CEL)); }
  // o plano da fatia, translúcido, por último: só o corte dela dentro do cubo
  // (o mesmo retângulo do mapa 2D), com a borda
  const [s0, s1, t0, t1] = dominioDaFatia(), [sJ, tJ] = naFatia(...P.slice(0, 2), P[2], jogador.teta, jogador.fi);
  const C4 = (s, t) => Q(...[0, 1, 2].map(e => P[e] + (s - sJ) * ea[e] + (t - tJ) * eb[e]));
  const cantos = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]];
  g.noStroke(); g.fill(70, 62, 40, 150);
  g.beginShape(QUADS); for (const [a, b] of cantos) g.vertex(...C4(a, b)); g.endShape();
  // as paredes da fatia, as mesmas do mapa 2D (recortadas no corte), um pouco
  // acima e abaixo do plano para não brigar com ele
  const f = obterFatia(0), corP = { x: [216, 210, 196], z: [216, 210, 196], w: [143, 166, 232], poco: [20, 18, 12], baixa: [141, 150, 164] };
  for (const c of f.caixas.concat(f.inst.filter(c => !c.porta.aberta))) {
    const a0 = Math.max(c.s0, s0), a1 = Math.min(c.s1, s1), b0 = Math.max(c.z0, t0), b1 = Math.min(c.z1, t1);
    if (a0 >= a1 || b0 >= b1) continue;
    g.fill(...(c.inst ? [255, 106, 90] : corP[c.tipo]));
    for (const sobe of [-12, 12]) {
      const desloca = v => [v[0] + nrm[0] * sobe, v[1] + nrm[1] * sobe, v[2] + nrm[2] * sobe];
      const V = (s, t) => Q(...desloca([0, 1, 2].map(e => P[e] + (s - sJ) * ea[e] + (t - tJ) * eb[e])));
      g.beginShape(QUADS); for (const [s, t] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) g.vertex(...V(s, t)); g.endShape();
    }
  }
  g.noFill(); g.stroke(127, 208, 255, 200); g.strokeWeight(1.5);
  for (let q = 0; q < 4; q++) g.line(...C4(...cantos[q]), ...C4(...cantos[(q + 1) % 4]));
  // por cima de tudo (sem teste de profundidade, para o plano não esconder):
  // a dica, a saída e você
  const gl = g.drawingContext; gl.disable(gl.DEPTH_TEST);
  // a dica (H): o caminho mais curto até a saída, em verde; um passo que
  // atravessa a borda do toro vira dois tocos, como as passagens
  if (dicaLigada) {
    const cam = caminhoAteSaida();
    g.stroke(108, 240, 138); g.strokeWeight(3);
    for (let k = 1; k < cam.length; k++) {
      const a = cam[k - 1].map(v => (v + 0.5) * CEL), d = cam.passos[k - 1];
      const fim = a.map((v, e) => v + d[e] * CEL);
      if ([0, 1, 2].every(e => fim[e] >= 0 && fim[e] <= N[e] * CEL)) { g.line(...Q(...a), ...Q(...fim)); continue; }
      const meio = a.map((v, e) => v + d[e] * CEL / 2); g.line(...Q(...a), ...Q(...meio));
      const b = cam[k].map(v => (v + 0.5) * CEL), meioB = b.map((v, e) => v - d[e] * CEL / 2); g.line(...Q(...meioB), ...Q(...b));
    }
  }
  // a seta: para onde você olha (a sua frente, no 4D)
  const fr = [0, 1, 2].map(e => Math.cos(jogador.yaw) * ea[e] + Math.sin(jogador.yaw) * eb[e]);
  g.stroke(127, 208, 255); g.strokeWeight(3);
  g.line(...Q(...P), ...Q(P[0] + fr[0] * CEL * 0.9, P[1] + fr[1] * CEL * 0.9, P[2] + fr[2] * CEL * 0.9));
  g.noStroke();
  g.push(); g.translate(...Q((saida[0] + 0.5) * CEL, (saida[1] + 0.5) * CEL, (saida[2] + 0.5) * CEL)); g.fill(255, 210, 122); g.box(0.32 * u); g.pop();
  g.push(); g.translate(...Q(...P)); g.fill(127, 208, 255); g.sphere(0.16 * u, 12, 8); g.pop();
  gl.enable(gl.DEPTH_TEST);
  g.pop();
  // copia para o canvas do mapa, com a legenda
  cv.width = lado; cv.height = lado + 34;
  const c2 = cv.getContext('2d');
  c2.fillStyle = 'rgba(8,8,12,0.88)'; c2.fillRect(0, 0, cv.width, cv.height);
  c2.drawImage(g.elt, 0, 0);
  c2.font = '11px Georgia, serif';
  legendaCores(c2, 6, lado + 14);
  c2.fillStyle = 'rgba(127,208,255,0.9)'; c2.fillText('fatia ' + jogador.alvo + ' ' + NOMES[jogador.alvo] + '  ·  fora dela: passagens (azul: w)', 6, lado + 28);
  // os eixos, no canto: para onde x, z e w apontam neste mapa
  const ox = 26, oy = 30, r = 16;
  for (const [nome, v, cor] of [['x', [1, 0, 0], '#e6dec8'], ['z', [0, 0, 1], '#e6dec8'], ['w', [0, -1, 0], '#8cafff']]) {
    const [sx, sy] = projetarIso(v);
    c2.strokeStyle = cor; c2.fillStyle = cor; c2.lineWidth = 1.5;
    c2.beginPath(); c2.moveTo(ox, oy); c2.lineTo(ox + sx * r, oy + sy * r); c2.stroke();
    c2.fillText(nome, ox + sx * (r + 6) - 3, oy + sy * (r + 6) + 4);
  }
}
// o ângulo fixo do mapa 3D, e para onde um vetor (em coordenadas do mapa) vai na tela
// pouco girado (20°), para x apontar quase para a direita, como no mapa 2D
const ISO_X = 0.6, ISO_Y = -0.35;
function projetarIso([x, y, z]) {
  // rotateY(ISO_Y) e depois rotateX(−ISO_X), como no p5 (o y da tela é para baixo)
  const cy = Math.cos(ISO_Y), sy = Math.sin(ISO_Y), cx = Math.cos(-ISO_X), sx = Math.sin(-ISO_X);
  const x1 = cy * x + sy * z, z1 = -sy * x + cy * z;
  const y2 = cx * y - sx * z1;
  return [x1, y2];
}

// O caminho mais curto da célula do jogador até a saída, pelas passagens abertas
// agora (as portas instáveis contam como estão). Se uma porta fechada o cortar,
// vale o caminho pela árvore, que nunca fecha. Cada passo guarda a direção
// (dx, dz, dw) pela parede que atravessa: com só duas camadas em w, "para cima"
// e "para baixo" levam à mesma célula, e só a parede diz qual dos dois está aberto.
function caminhoAteSaida() {
  const ini = celulaDe(jogador.x, jogador.z, jogador.w), ch = c => c.join(',');
  for (const soArvore of [false, true]) {
    const prev = new Map([[ch(ini), null]]), fila = [ini];
    while (fila.length) {
      const c = fila.shift();
      if (mesma(c, saida)) {
        const cam = []; let k = c, passo = null;
        while (k) { cam.unshift(k); const pr = prev.get(ch(k)); if (pr) { cam.passos = cam.passos || []; cam.passos.unshift(pr.d); } k = pr && pr.c; }
        cam.passos = cam.passos || [];
        return cam;
      }
      for (const [t, a, b, l, para] of passagens(...c)) {
        if (soArvore ? !arvore[t][a][b][l] : parede[t][a][b][l]) continue;
        if (prev.has(ch(para))) continue;
        // a parede é a da própria célula (i, j, l) quando a passagem vai para +x, +z ou +w
        const sinal = a === c[0] && b === c[1] && l === c[2] ? 1 : -1;
        const d = [0, 0, 0]; d[{ L: 0, S: 1, W: 2 }[t]] = sinal;
        prev.set(ch(para), { c, d }); fila.push(para);
      }
    }
  }
  const cam = [ini]; cam.passos = []; return cam;
}
// A dica do próximo passo, em palavras: para que lado andar, ou para qual
// orientação trocar quando o passo seguinte é numa direção que a fatia atual
// não contém.
function proximoPassoTexto() {
  const cam = caminhoAteSaida();
  if (cam.length < 2) return 'a saída é aqui';
  const d = cam.passos[0], eixo = d[0] ? 0 : d[1] ? 1 : 2;                     // 0: x, 1: z, 2: w
  const [ea, eb] = eixos(jogador.teta, jogador.fi);
  const ds = d[0] * ea[0] + d[1] * ea[1] + d[2] * ea[2], dt = d[0] * eb[0] + d[1] * eb[1] + d[2] * eb[2];
  const resto = cam.length - 1;
  // o passo cruza o buraco de um poço nesta camada? então pela outra orientação
  // que tem esse eixo (o buraco só existe aqui)
  const oP = +Object.keys(ORIENTACOES).find(o => ORIENTACOES[o][0] === jogador.teta && ORIENTACOES[o][1] === jogador.fi) || 0;
  let noPoco = false;
  if (oP) {
    const t = temaDaCamada(oP, camadaNaOrientacao(oP, jogador.x, jogador.z, jogador.w)), [es, et] = EIXOS_TELA[oP];
    noPoco = t.saloes.length > 0 && [cam[0], cam[1]].some(c => noBuraco(t, c[es], c[et]));
  }
  if (Math.hypot(ds, dt) < 0.9 || noPoco) {
    // a fatia não contém essa direção (ou o poço a tapa): qual orientação contém?
    const serve = { 0: [1, 3], 1: [1, 2], 2: [2, 3] }[eixo].filter(k => k <= liberadas && !(noPoco && k === oP));
    return `troque para a orientação ${serve[0]}  ·  faltam ${resto} células`;
  }
  let ang = Math.atan2(dt, ds) - jogador.yaw;
  ang = Math.atan2(Math.sin(ang), Math.cos(ang));
  if (espelhado) ang = -ang;
  const lado = Math.abs(ang) < Math.PI / 4 ? 'siga em frente' : Math.abs(ang) > 3 * Math.PI / 4 ? 'volte' : ang > 0 ? 'vire à direita' : 'vire à esquerda';
  return `${lado}  ·  faltam ${resto} células`;
}
function avisar(texto, segundos) { aviso = { texto, ate: relogio + segundos }; }

function keyPressed() {
  iniciarSom();
  if (estado !== 'jogo') { teclaNasTelas(); return; }
  if (key === 'Escape' || key === 'p' || key === 'P') { pausar(); return; }
  if (key === 'm' || key === 'M') { mapaVisivel = (mapaVisivel + 1) % 4; apertarBotao('M', 0.75); }
  if (key === 'n' || key === 'N') mudo = !mudo;
  if (key === 'r' || key === 'R') comecarNivel();
  if (key === '1' || key === '2' || key === '3') escolherOrientacao(+key);
  if (key === 'h' || key === 'H') { dicaLigada = !dicaLigada; andou = true; if (dicaLigada) stats.dicas = true; }
}

// ================================================================ telas ===
// Menu, opções, como jogar, pausa e a tela da saída. São divs por cima do
// canvas; o labirinto continua sendo desenhado atrás (no menu, a câmera gira
// devagar no lugar). Opções e progresso ficam no localStorage, se der.
let estado = 'menu';             // 'menu' | 'jogo' | 'pausa' | 'vitoria'
let telaAtual = 'menu';          // qual painel está aberto (menu, niveis, opcoes, ajuda, pausa, vitoria)
let voltarPara = 'menu';         // para onde o "voltar" das opções leva
const OPCOES_PADRAO = { sensib: 1, volume: 0.7, campo: 60, inverterY: false, dica: false, mapa: 0, leve: false, camera: true, vhs: true, resolAuto: true };
let opcoes = { ...OPCOES_PADRAO };
let progresso = { recorde: 1, melhores: {} };   // o maior nível alcançado e o melhor tempo de cada nível
let stats = { tempo: 0, celulas: 0, trocas: 0, dicas: false, minimo: 0, ultima: '' };
let inicioJogador = null;

function lerGuardado() {
  try {
    const o = JSON.parse(localStorage.getItem('decostas.opcoes') || 'null');
    if (o) opcoes = { ...OPCOES_PADRAO, ...o };
    const p = JSON.parse(localStorage.getItem('decostas.progresso') || 'null');
    if (p) progresso = { recorde: Math.max(1, p.recorde | 0), melhores: p.melhores || {} };
  } catch (e) { }
}
function guardar() {
  try {
    localStorage.setItem('decostas.opcoes', JSON.stringify(opcoes));
    localStorage.setItem('decostas.progresso', JSON.stringify(progresso));
  } catch (e) { }
}
function aplicarOpcoes() {
  CAMPO = opcoes.campo * Math.PI / 180;
  aplicarDensidade();
}
// A RESOLUÇÃO DINÂMICA. A densidade de pixels é a base (1,5 ou a da tela; 1 no
// modo leve) vezes uma escala, que cai 15% quando os quadros ficam lentos (média
// acima de 1/40 s) e volta a subir quando sobra folga (abaixo de 1/57 s), no
// mínimo a 55%. Cada mudança espera um pouco (os quadros logo depois de mudar a
// resolução são lentos). Só durante o jogo rodando (e não nos testes, parados).
const resol = { escala: 1, media: 1 / 60, desde: 0 };
function densidadeBase() { return opcoes.leve ? 1 : Math.min(1.5, window.devicePixelRatio || 1); }
function aplicarDensidade() {
  const d = Math.round(densidadeBase() * (opcoes.resolAuto ? resol.escala : 1) * 100) / 100;
  if (Math.abs(pixelDensity() - d) > 0.001) pixelDensity(d);
}
function ajustarResolucao(dt) {
  if (!opcoes.resolAuto || estado !== 'jogo' || !isLooping() || document.hidden) return;
  resol.media += (dt - resol.media) * 0.1;
  const agora = performance.now() / 1000;            // tempo real (o relógio do jogo anda no máximo 50 ms por quadro)
  if (agora - resol.desde < 1.5) return;
  let nova = resol.escala;
  if (resol.media > 1 / 40 && resol.escala > 0.56) nova = Math.max(0.55, resol.escala - 0.15);
  else if (resol.media < 1 / 57 && resol.escala < 1 && agora - resol.desde > 4) nova = Math.min(1, resol.escala + 0.15);
  if (nova !== resol.escala) { resol.escala = nova; resol.desde = agora; resol.media = 1 / 50; aplicarDensidade(); }
}

const NOVIDADE = {
  1: 'duas orientações: 1 e 2',
  2: 'o mesmo, maior e mais longe',
  3: 'nova orientação: 3  x–w (o lado vira w)',
  4: 'seis camadas · a saída fica o mais longe possível',
};
function tamanhoDoNivel(n) {
  const [c, li, nw] = PROGRESSAO[Math.min(n, PROGRESSAO.length) - 1];
  const k = Math.max(0, n - PROGRESSAO.length) * 2;
  return `${c + k} × ${li + k} × ${nw + k}`;
}
const novidadeDe = n => NOVIDADE[n] || 'cada eixo cresce mais duas células';
const relogioTexto = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

function el(tag, attrs = {}, filhos = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') for (const [ev, f] of Object.entries(v)) e.addEventListener(ev, f);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v);
  }
  for (const f of [].concat(filhos)) e.append(f);
  return e;
}
const botao = (texto, f, classe = '') => el('button', { class: 'bt ' + classe, on: { click: e => { e.stopPropagation(); iniciarSom(); f(); } } }, texto);

function criarTelas() {
  ui.telas = el('div', { class: 'telas' });
  ui.paineis = {};
  for (const nome of ['menu', 'niveis', 'opcoes', 'ajuda', 'pausa', 'vitoria'])
    ui.telas.append(ui.paineis[nome] = el('div', { class: 'painel ' + nome }));
  document.body.append(ui.telas);
  // o cartão de cada nível, no meio da tela, que aparece e some sozinho
  ui.cartao = el('div', { class: 'cartao' });
  document.body.append(ui.cartao);
  // o clarão da saída
  ui.clarao = el('div', { class: 'clarao' });
  document.body.append(ui.clarao);
}

function montarMenu() {
  const p = ui.paineis.menu; p.replaceChildren();
  p.append(
    el('div', { class: 'sobre' }, 'backrooms · quarta dimensão'),
    el('h1', {}, 'De costas'),
    el('p', { class: 'lema' }, 'um labirinto de quatro dimensões, visto uma fatia de cada vez'),
  );
  const lista = el('div', { class: 'lista' });
  if (progresso.recorde > 1) lista.append(botao(`continuar · nível ${progresso.recorde}`, () => comecarJogo(progresso.recorde), 'principal'));
  lista.append(botao(progresso.recorde > 1 ? 'começar do nível 1' : 'começar', () => comecarJogo(1), progresso.recorde > 1 ? '' : 'principal'));
  if (progresso.recorde > 1) lista.append(botao('escolher nível', () => abrir('niveis')));
  lista.append(botao('como jogar', () => abrir('ajuda')), botao('opções', () => { voltarPara = 'menu'; abrir('opcoes'); }));
  p.append(lista, el('div', { class: 'rodape' }, 'Murilo Jorge de Figueiredo · Computação Gráfica · UFRJ 2026'));
}

function montarNiveis() {
  const p = ui.paineis.niveis; p.replaceChildren();
  p.append(el('h2', {}, 'escolher nível'));
  const grade = el('div', { class: 'grade' });
  for (let n = 1; n <= progresso.recorde; n++) {
    const m = progresso.melhores[n];
    grade.append(botao(el('span', { html: `<b>${n}</b><small>${tamanhoDoNivel(n)}${m ? '<br>melhor ' + relogioTexto(m) : ''}</small>` }), () => comecarJogo(n), 'nivel'));
  }
  p.append(grade, el('div', { class: 'lista' }, [botao('voltar', () => abrir('menu'))]));
}

function montarAjuda() {
  const p = ui.paineis.ajuda; p.replaceChildren();
  p.append(el('h2', {}, 'como jogar'), el('div', { class: 'texto', html: `
    <p>O labirinto tem <b>quatro dimensões</b>: além de x e z, há <b>w</b>. Você só vê
    uma <b>fatia</b> 3D dele de cada vez. Para andar em w, troque a orientação da fatia:
    o corredor à sua frente passa a ir pela quarta dimensão.</p>
    <p>Ache a <b>saída</b>, uma porta de luz. Ela fica numa célula que só se alcança por w.</p>
    <table>
      <tr><td>W A S D · setas</td><td>andar · girar</td></tr>
      <tr><td>mouse</td><td>olhar (clique na tela para prender o ponteiro)</td></tr>
      <tr><td>1 · 2 · 3</td><td>orientação da fatia: x–z · w–z · x–w</td></tr>
      <tr><td>M</td><td>levanta o aparelho com o mapa: fatia → 3D → os dois → guarda</td></tr>
      <tr><td>H</td><td>dica: o caminho e o próximo passo</td></tr>
      <tr><td>N · R</td><td>som · outro labirinto do mesmo nível</td></tr>
      <tr><td>Esc · P</td><td>pausa</td></tr>
    </table>
    <p class="nota">Portas vermelhas mudam quando você não está olhando. Algumas passagens
    são portais (só na orientação 1); um deles espelha o mundo.</p>` }),
    el('div', { class: 'lista' }, [botao('voltar', () => abrir(estado === 'pausa' ? 'pausa' : 'menu'))]));
}

function montarOpcoes() {
  const p = ui.paineis.opcoes; p.replaceChildren();
  p.append(el('h2', {}, 'opções'));
  const linha = (rotulo, controle) => el('label', { class: 'linha' }, [el('span', {}, rotulo), controle]);
  const faixa = (chaveO, min, max, passo, fmt) => {
    const v = el('em', {}, fmt(opcoes[chaveO]));
    const r = el('input', { type: 'range', min, max, step: passo, value: opcoes[chaveO] });
    r.addEventListener('input', () => { opcoes[chaveO] = +r.value; v.textContent = fmt(opcoes[chaveO]); aplicarOpcoes(); guardar(); });
    return el('div', { class: 'faixa' }, [r, v]);
  };
  const caixa = chaveO => {
    const c = el('input', { type: 'checkbox' }); c.checked = opcoes[chaveO];
    c.addEventListener('change', () => { opcoes[chaveO] = c.checked; aplicarOpcoes(); guardar(); });
    return c;
  };
  const escolha = (chaveO, itens) => {
    const s = el('select', {}, itens.map(([v, t]) => { const o = el('option', { value: v }, t); if (+v === opcoes[chaveO]) o.selected = true; return o; }));
    s.addEventListener('change', () => { opcoes[chaveO] = +s.value; guardar(); });
    return s;
  };
  p.append(
    linha('sensibilidade do mouse', faixa('sensib', 0.3, 2.5, 0.1, v => v.toFixed(1) + '×')),
    linha('volume', faixa('volume', 0, 1, 0.05, v => Math.round(v * 100) + '%')),
    linha('campo de visão', faixa('campo', 45, 90, 1, v => v + '°')),
    linha('inverter o olhar vertical', caixa('inverterY')),
    linha('dica do próximo passo ligada', caixa('dica')),
    linha('mapa ao começar', escolha('mapa', [[0, 'nenhum'], [1, 'fatia'], [2, '3D'], [3, 'os dois']])),
    linha('modo leve (menos pixels)', caixa('leve')),
    linha('resolução automática (baixa se ficar lento)', caixa('resolAuto')),
    linha('efeitos de câmera (granulação, vinheta, balanço)', caixa('camera')),
    linha('fita VHS (tremor, cor borrada, data na tela)', caixa('vhs')),
  );
  const zerar = botao('apagar o progresso', () => {
    if (zerar.dataset.certeza) { progresso = { recorde: 1, melhores: {} }; guardar(); zerar.textContent = 'progresso apagado'; delete zerar.dataset.certeza; }
    else { zerar.dataset.certeza = 1; zerar.textContent = 'clique de novo para apagar'; }
  }, 'discreto');
  p.append(el('div', { class: 'lista' }, [botao('voltar', () => abrir(voltarPara)), zerar]));
}

function montarPausa() {
  const p = ui.paineis.pausa; p.replaceChildren();
  p.append(el('h2', {}, 'pausa'),
    el('div', { class: 'resumo' }, `nível ${nivel} · ${tamanhoDoNivel(nivel)} · ${relogioTexto(stats.tempo)} · ${stats.celulas} células andadas`),
    el('div', { class: 'lista' }, [
      botao('continuar', continuarJogo, 'principal'),
      botao('voltar à entrada', () => { voltarAEntrada(); continuarJogo(); }),
      botao('outro labirinto deste nível', () => { comecarNivel(); continuarJogo(); }),
      botao('como jogar', () => abrir('ajuda')),
      botao('opções', () => { voltarPara = 'pausa'; abrir('opcoes'); }),
      botao('menu principal', irAoMenu, 'discreto'),
    ]));
}

function montarVitoria(r) {
  const p = ui.paineis.vitoria; p.replaceChildren();
  const ef = Math.min(100, Math.round(100 * r.minimo / Math.max(1, r.celulas)));
  p.append(
    el('div', { class: 'sobre' }, 'saída encontrada'),
    el('h1', {}, `nível ${r.nivel}`),
    el('div', { class: 'numeros' }, [
      ['tempo', relogioTexto(r.tempo) + (r.recordeTempo ? ' ★' : '')],
      ['células andadas', r.celulas],
      ['caminho mais curto', r.minimo],
      ['trocas de orientação', r.trocas],
    ].map(([a, b]) => el('div', {}, [el('b', {}, String(b)), el('span', {}, a)]))),
    el('p', { class: 'lema' }, (ef >= 90 ? 'quase sem desvios' : ef >= 60 ? `aproveitamento de ${ef}%` : `aproveitamento de ${ef}% · o mapa (M) ajuda`) + (r.dicas ? ' · com dica' : '')),
    el('div', { class: 'proximo' }, [el('span', {}, `a seguir · nível ${r.nivel + 1}`), el('b', {}, tamanhoDoNivel(r.nivel + 1)), el('em', {}, novidadeDe(r.nivel + 1))]),
    el('div', { class: 'lista' }, [
      botao('próximo nível  ⏎', () => { nivel = r.nivel + 1; comecarNivel(); continuarJogo(); }, 'principal'),
      botao('outro labirinto deste nível', () => { nivel = r.nivel; comecarNivel(); continuarJogo(); }),
      botao('menu principal', irAoMenu, 'discreto'),
    ]));
}

function abrir(nome) {
  if (nome === 'menu') montarMenu();
  if (nome === 'niveis') montarNiveis();
  if (nome === 'opcoes') montarOpcoes();
  if (nome === 'ajuda') montarAjuda();
  if (nome === 'pausa') montarPausa();
  telaAtual = nome;
  for (const [k, e] of Object.entries(ui.paineis)) e.classList.toggle('aberto', k === nome);
  ui.telas.className = 'telas aberto ' + (nome === 'vitoria' ? 'claro' : '');
}
function fecharTelas() { telaAtual = ''; ui.telas.className = 'telas'; for (const e of Object.values(ui.paineis)) e.classList.remove('aberto'); }

function prenderPonteiro() {
  const cv = document.querySelector('canvas');
  try { const r = cv.requestPointerLock && cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { }
}
function soltarPonteiro() { if (document.pointerLockElement) document.exitPointerLock(); }

// um labirinto novo do nível atual, do começo
function comecarNivel() {
  gerarLabirinto();
  stats = { tempo: 0, celulas: 0, trocas: 0, dicas: false, minimo: caminhoAteSaida().length - 1, ultima: celulaDe(jogador.x, jogador.z, jogador.w).join(',') };
  dicaLigada = opcoes.dica; stats.dicas = dicaLigada;
  mostrarCartao(`nível ${nivel}`, `${tamanhoDoNivel(nivel)}  ·  ${novidadeDe(nivel)}`);
}
function comecarJogo(n) {
  nivel = n; comecarNivel();
  mapaVisivel = opcoes.mapa;
  continuarJogo();
}
function continuarJogo() { estado = 'jogo'; fecharTelas(); ui.clarao.classList.remove('aceso'); prenderPonteiro(); }
function pausar() { if (estado !== 'jogo') return; estado = 'pausa'; soltarPonteiro(); abrir('pausa'); }
function irAoMenu() { estado = 'menu'; soltarPonteiro(); ui.clarao.classList.remove('aceso'); abrir('menu'); }
function voltarAEntrada() {
  if (!inicioJogador) return;
  jogador = { ...inicioJogador };
  if (espelhado) { espelhado = false; aplicarEspelho(); }
}
function vencer() {
  estado = 'vitoria'; soltarPonteiro();
  const r = { nivel, ...stats };
  const antes = progresso.melhores[nivel];
  r.recordeTempo = !antes || stats.tempo < antes;
  if (r.recordeTempo) progresso.melhores[nivel] = Math.round(stats.tempo * 10) / 10;
  progresso.recorde = Math.max(progresso.recorde, nivel + 1);
  guardar();
  // o clarão da saída, e a tela por cima dele
  ui.clarao.classList.add('aceso');
  montarVitoria(r);
  setTimeout(() => { if (estado === 'vitoria') abrir('vitoria'); }, 700);
}

// o cartão segue o relógio do jogo (e não o da página): mesmo que o primeiro
// quadro de um nível novo demore, ele aparece inteiro
let cartaoDesde = -99;
function mostrarCartao(titulo, sub) {
  ui.cartao.innerHTML = `<b>${titulo}</b><span>${sub}</span>`;
  cartaoDesde = -1;                        // começa a contar no próximo quadro do jogo
}
function atualizarCartao() {
  if (estado !== 'jogo') { ui.cartao.style.opacity = 0; return; }
  if (cartaoDesde === -1) cartaoDesde = relogio;
  const t = relogio - cartaoDesde;
  ui.cartao.style.opacity = t < 0.5 ? t / 0.5 : t < 2.6 ? 1 : Math.max(0, 1 - (t - 2.6) / 0.8);
}

// as teclas fora do jogo: Enter faz a ação principal, Esc volta
function teclaNasTelas() {
  if (key === 'Enter' || key === ' ') {
    const b = ui.paineis[telaAtual] && ui.paineis[telaAtual].querySelector('.principal');
    if (b) b.click();
  }
  if (key === 'Escape') {
    if (telaAtual === 'opcoes') abrir(voltarPara);
    else if (telaAtual === 'niveis' || (telaAtual === 'ajuda' && estado === 'menu')) abrir('menu');
    else if (telaAtual === 'ajuda') abrir('pausa');
    // na pausa, Esc não continua: ao soltar o ponteiro, o navegador também manda Esc
  }
  if ((key === 'p' || key === 'P') && estado === 'pausa' && telaAtual === 'pausa') continuarJogo();
}
