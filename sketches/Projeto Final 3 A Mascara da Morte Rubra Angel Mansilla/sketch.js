// A Máscara da Morte Rubra
// Filme de teatro de varetas em papel recortado, a partir do conto de Edgar Allan Poe.
// Angel Mansilla, DRE 123691897. Projeto final de Programação Criativa 2026, UFRJ, parte 3 (final).
//
// sketch.js: o roteiro no tempo, a câmera, a montagem de cada quadro e o shader de filtro.
// O porão embaixo do palco, com quem segura as varetas, fica em porao.js; a abertura com a menina
// e a pilha de corpos, em abertura.js; os ratos, em ratos.js.
// Tudo é função do tempo "t" do filme, em segundos: nada se acumula de um quadro para o outro.

// ---------- roteiro ----------

// Dois relógios: "t" é o tempo do filme e "w" o tempo do mundo. Os dois andam juntos até o
// mascarado parar o tempo (T_PARA). Durante D_PARA segundos de filme o mundo fica parado em
// T_PARA, cinza e mudo; depois o mundo volta de onde parou. Todo o roteiro abaixo é escrito em
// tempo do mundo; filme(w) e mundo(t) convertem.
const T_PARA = 141.65, D_PARA = 9.3;
const filme = w => (w <= T_PARA ? w : w + D_PARA);
const mundo = t => (t < T_PARA ? t : t < T_PARA + D_PARA ? T_PARA : t - D_PARA);
const DEP = 2.5, DEP2 = 2.0;                  // o tempo a mais depois do golpe e depois da queda de todos
const DEP3 = 6.5;                             // e o último plano, de volta à pilha (fim.js)
const FIM_MUNDO = 176 + DEP + DEP2 + DEP3;
const DUR = filme(FIM_MUNDO);
const T_DENTRO = 40;                          // fim da cena de fora da abadia, no tempo "t" do filme
// A abertura da parte 3 (a menina, a pilha de corpos e os ratos subindo o rochedo, em abertura.js)
// dura DA segundos a mais. O filme de dentro continua escrito no tempo "t"; a reprodução anda no
// tempo "r" = t + DA, e a cena de fora é escrita direto em r, de 0 a FORA.
const DA = 28, FORA = T_DENTRO + DA, FIM = DUR + DA;
const R = t => t + DA;
const PARADAS = [[75, 81.5], [85, 104.5]];    // o relógio toca e tudo para: às dez e à meia-noite
const MEIA_NOITE = PARADAS[1][0];
const BADALADA = 1.6;                         // à meia-noite, uma badalada a cada 1,6 s
const GOLPES = [75, 77].concat(Array.from({ length: 12 }, (_, k) => MEIA_NOITE + k * BADALADA));
// Na 9ª badalada, o corte para a sala azul: os ratos chegam, se amontoam e viram o mascarado (ratos.js, FORMA)
const T_CORTE = MEIA_NOITE + 8 * BADALADA;
const T_MORTE = 113;                          // o mascarado começa a atravessar as salas, dançando
const COMPASSO_P = 0.84;                      // o compasso da valsa da perseguição (som.js)
const T_PRETA = 139;                          // ele chega à sala preta
// Embaixo do palco, no porão, os camponeses da vila seguram as varetas da corte de braços para
// cima, doentes da peste (porao.js). A câmera desce às vezes e mostra os dois andares.
// O final: o punhal de Próspero desce e, a um palmo do rosto do mascarado, o tempo para (T_PARA).
// A cor some devagar, o som também, e lá embaixo, entre as mãos paradas, só passa a barra de um
// manto. O tempo volta, ele segura o pulso de Próspero e, no porão, quem segura as varetas agora
// são mãos de osso. Ele tira Próspero para uma última valsa; quando o solta, Próspero cai. Os que
// vêm agarrá-lo dançam todos iguais, no compasso dele, movidos pelas mãos de osso, que no fim se
// abrem juntas (T_LARGAM): todos caem, em todas as salas. Sozinho, ele faz a reverência, o manto cai
// vazio e as varetas dele, que ninguém segurava, caem no chão do porão.
const T_PEGA = 141.9;                                    // ele segura o pulso de Próspero
const T_VALSA = 142.6 + DEP, COMPASSO_V = 1.4;           // a última valsa de Próspero, quatro compassos
const T_SOLTA = T_VALSA + 4 * COMPASSO_V;                // ele o solta
const T_CORRE = 149 + DEP, T_AGARRAM = 152.8 + DEP, T_DOMINA = 153 + DEP;   // os bravos correm, agarram e são dominados
const T_DANCA_M = 153.6 + DEP, COMPASSO_M = 1.2;         // a dança macabra da corte, seis compassos
const T_FIM_DANCA = T_DANCA_M + 6 * COMPASSO_M;
const T_LARGAM = T_FIM_DANCA + 0.1;                      // as mãos de osso se abrem e todos caem
const LINHA = [-610, -460, -310, -160, 165, 315];        // onde cada bravo dança, em volta do mascarado
const quedaDoBravo = ordem => T_LARGAM + [0.02, 0.06, 0, 0.04, 0.03, 0.07][ordem];
const T_REVERENCIA = 161.2 + DEP + DEP2, T_VAZIO = 162.9 + DEP + DEP2, T_APAGA = 166.5 + DEP + DEP2;
const T_CAEM = 172.6;    // as varetas do mascarado, que ninguém segurava, caem no porão vazio
// O último plano (fim.js): depois que as varetas param no chão, o filme volta lá fora, à pilha de
// corpos com a cruz de cabeça para baixo no ar, e abre até o plano geral do começo. A troca passa pelo escuro.
const T_EPI = T_CAEM + 2.4;
// Os cortes para outras salas quando todos caem: [início, fim, câmera]
const PLANOS_QUEDA = [[T_LARGAM + 0.7, T_LARGAM + 1.35, 3240], [T_LARGAM + 1.35, T_LARGAM + 2.0, 60]];
// Quando cada um cai no fim. Nas salas que aparecem nos cortes, isso acontece já dentro do plano.
// ---------- o preto que sobe pelas varetas ----------
// Depois do véu, um preto sobe pelas varetas da realeza, de baixo para cima, até o boneco, que
// morre quando ele chega lá em cima. Primeiro nas do Próspero: no tempo parado o véu passa e toca
// as pontas delas (T_VEU_TOCA, em tempo do filme), e o preto fica ali; quando o tempo volta ele
// sobe pelo porão e depois pelo palco até as mãos dele, a tempo de ele cair. Depois nos bravos, a
// partir do tranco das mãos de osso (T_DOMINA), um por um, do mais perto do mascarado na roda
// para o mais longe, e todos chegam lá em cima quando as mãos se abrem. "porao" e "palco" vão de 0
// a 1. No Próspero o porão (das pontas ao assoalho) leva 35% do tempo, porque a câmera desce e vê
// o preto subir lá embaixo; nos bravos ela está no palco, então o porão leva só 15% e sobra tempo
// para ver o preto subir pelo palco, um por um.
const T_VEU_TOCA = T_PARA + 3.95;
function contagio(f, w, t) {
  let a, b, ja = 0, fp = 0.35;
  if (f === prospero) {
    if (t < T_VEU_TOCA) return null;
    ja = 0.16 * suave(T_VEU_TOCA, T_VEU_TOCA + 2.4, t);
    a = T_PARA; b = T_SOLTA - 0.3;
  } else if (bravos.includes(f)) {
    a = T_DOMINA + 0.15 + 0.95 * (DISTANCIA_NA_RODA[f.ordem] - 1); b = quedaDoBravo(f.ordem) - 0.12;
    fp = 0.15;
    if (w <= a) return null;
  } else return null;
  const u = limita((w - a) / (b - a), 0, 1);
  const up = limita(u / fp, 0, 1), us = limita((u - fp) / (1 - fp), 0, 1);
  return { porao: mistura(ja, 1, up ** 1.3), palco: 1 - (1 - us) ** 1.5, t: w };
}
function mapaDoContagio(w, t) {
  const m = new Map();
  if (w < T_PARA || !prospero) return m;
  for (const f of [prospero, ...bravos]) { const c = contagio(f, w, t); if (c) m.set(f, c); }
  return m;
}

function quandoCai(f) {
  if (f.sala === 5) return quedaDoBravo(f.ordem);
  if (f.sala === 3) return PLANOS_QUEDA[0][0] + 0.06 + acaso(f.id, 4) * 0.08;
  if (f.sala === 0) return PLANOS_QUEDA[1][0] + 0.06 + acaso(f.id, 4) * 0.08;
  return T_LARGAM + acaso(f.id, 4) * 0.1;
}
const X_MORTE0 = 760, X_MORTE1 = 7325, X_PROSPERO = 300, CX_RELOGIO = 6250;
// As doze badaladas: a cada duas, um corte seco para outra sala parada, do relógio de volta até a
// azul. Cada plano anda devagar para oeste, o caminho de volta pelas salas, e os ratos também: uns
// poucos na violeta, um bando na branca, um rio no porão embaixo da laranja; na 9ª, a azul.
const PLANOS_MEIA_NOITE = [
  [CX_RELOGIO, CX_RELOGIO + 80],   // o relógio, na sala preta
  [5730, 5590],                    // violeta
  [4555, 4415],                    // branca
  [3380, 3240],                    // laranja (a câmera está lá embaixo, no porão)
];

// A câmera desce ao porão: [começa a descer, chegou, começa a subir, voltou, quanto desce em px],
// em tempo do filme. Instantes iguais são um corte seco.
const T_TROCA = 55.4;   // no baile, um camponês tosse, cai, e outro toma as varetas dele
const DESCIDAS = [
  [51.8, 53.6, 59.6, 61.4, 330],                      // o baile visto de baixo: a troca
  [MEIA_NOITE + 6 * BADALADA, MEIA_NOITE + 6 * BADALADA, MEIA_NOITE + 8 * BADALADA, MEIA_NOITE + 8 * BADALADA, 960],   // meia-noite: o chão do porão, o rio de ratos
  [123.4, 125.0, 128.2, 129.8, 330],                  // a perseguição: a vareta dele vai para o escuro
  [T_PARA + 1.3, T_PARA + 3.1, T_PARA + 6.5, T_PARA + 8.1, 640],   // o tempo parado: passa a barra do manto
  [filme(142.1), filme(143.0), filme(144.2), filme(145.0), 520],    // mãos de osso
  [filme(147.2), filme(148.1), filme(148.9), filme(149.8), 400],   // a última valsa
  [filme(160.8), filme(161.5), filme(T_LARGAM + 0.7), filme(T_LARGAM + 0.7), 330],   // as mãos de osso largam
  [filme(168.9), filme(171.2), 1e9, 1e9, 1000],       // o fim, no porão vazio
];
// suave de segunda ordem: a grua sai e chega sem tranco
function grua(a, b, x) { const u = limita((x - a) / (b - a), 0, 1); return u * u * u * (u * (6 * u - 15) + 10); }
// A câmera do filme: x como em cameraEm (no tempo do mundo) e a descida ao porão (no do filme).
// Com o tempo parado e na volta dele (as mãos de osso), embaixo ela anda um pouco para a esquerda,
// para ver as mãos que seguram os bravos.
const ANDA_OSSOS = [filme(142.4), filme(143.6), filme(144.0), filme(145.0)];
function cameraDoFilme(t) {
  const s = t - T_PARA, [r0, r1, r2, r3] = ANDA_OSSOS;
  let cx = cameraEm(mundo(t));
  if (s >= 0 && s < D_PARA) cx -= 420 * (grua(1.3, 3.9, s) - grua(6.3, 8.1, s));
  if (t >= r0 && t < r3) cx -= 480 * (grua(r0, r1, t) - grua(r2, r3, t));
  return { cx, cy: descidaEm(t) };
}
// quanto a câmera está abaixo do palco no instante t do filme (o som abafa a música com isso)
function descidaEm(t) {
  let cy = 0;
  for (const [a, b, c, d, y] of DESCIDAS) {
    if (t < a || t >= d) continue;
    cy = y * (b > a ? grua(a, b, t) : 1) * (d > c ? 1 - grua(c, d, t) : 1);
  }
  return cy;
}

// O título já está na cortina antes do clique (por isso começa em -1) e sobe para o céu quando ela abre.
// Em tempo de reprodução: as de fora direto, as de dentro com R().
const CARTELAS = [
  [-1, 5.2, 'A Máscara da Morte Rubra', 'de um conto de Edgar Allan Poe'],
  [6.5, 12, 'A Morte Rubra devastava o país havia muito tempo.'],
  [13, 18.5, 'Quem tinha as manchas escarlates no rosto morria em meia hora.'],
  [50.2, 56.0, 'O príncipe Próspero trancou-se na abadia com mil amigos.'],
  [59.5, 65, 'O mundo lá fora que cuidasse de si.'],
  [R(42), R(47.5), 'Lá dentro, deu um baile de máscaras em sete salas.'],
  [R(65), R(71), 'Na sétima, a preta, ninguém ousava entrar.'],
  [R(76.5), R(81), 'A cada hora soava o relógio de ébano, e todos paravam.'],
  [R(85.5), R(88.1), 'Meia-noite.'],
  [R(105.4), R(111), 'Foi então que notaram um mascarado que ninguém tinha visto antes.'],
  [R(114), R(118.5), '— Quem se atreve? — gritou o príncipe.'],
  [R(filme(T_VALSA + 0.8)), R(filme(T_VALSA + 5.3)), 'O mascarado o tirou para dançar.', undefined, 50],
  [R(filme(T_LARGAM + 0.3)), R(filme(T_LARGAM + 4.2)), 'E caíram todos, cada um na pose desesperada da sua queda.', undefined, 50],
  [R(filme(T_VAZIO + 0.5)), R(filme(T_VAZIO + 4.9)), 'Debaixo da mortalha não havia nada.', undefined, 50],
  // a última, lá fora, no céu, onde estava o título: "sobre tudo" fica rubro, letra por letra, junto com a lua
  [R(filme(T_EPI + 0.8)), R(filme(T_EPI + 7.9)), 'E a Treva, a Ruína e a Morte Rubra estenderam seu domínio sobre tudo.', undefined, 66,
    { rubro: 'sobre tudo', em: [R(filme(T_EPI + RUBRO_FIM[0])), R(filme(T_EPI + RUBRO_FIM[1] - 0.3))] }],
];
// o título fica no meio da cortina e depois no céu, acima do castelo; as legendas, na beira do palco
const Y_TITULO = 62, Y_LEGENDA = 674, Y_FECHADO = 330, Y_CONVITE = 505;
const TITULO = [
  { texto: 'A Máscara da Morte Rubra', tam: 46, italico: true },
  { texto: 'de um conto de Edgar Allan Poe', tam: 19, italico: true, dy: 40, palido: true },
];
const CONVITE = [{ texto: 'clique para assistir (com som)', tam: 19, palido: true }];

// ---------- os gestos da multidão (parte 2) ----------
// Na primeira badalada de cada parada, todos viram a cabeça de estalo para o relógio e congelam
// assim. Às dez, quando o som acaba, riem sem graça olhando uns para os outros e voltam a dançar.
// Depois da meia-noite, a notícia do mascarado corre de quem está perto dele para quem está longe:
// cada um vira a cabeça para ele e se encolhe. Na perseguição, as cabeças seguem o mascarado, e
// quem segura as varetas puxa para trás os bonecos do caminho dele, abrindo passagem na frente.
const T_NOTA = 105.25;
// Um giro de boneco: rápido, passa um pouco do ponto e volta.
function estalo(u) { return u <= 0 ? 0 : 1 - Math.exp(-u * 11) * Math.cos(u * 13); }
function quandoNota(id, x) { return T_NOTA + Math.abs(x - X_MORTE0) / 1100 + acaso(id, 2) * 0.12; }
function riso(t) {
  const b = PARADAS[0][1];
  return suave(b + 0.15, b + 0.5, t) * (1 - suave(b + 1.7, b + 2.3, t));
}
// para que lado da tela o boneco olha: xf é onde ele está, xm onde o mascarado está
function olhar(id, xf, t, xm, vizinho) {
  const d = 0.04 + acaso(id, 1) * 0.22;
  const [a, b] = PARADAS[0];
  let o = mistura(0, 0.8, estalo(t - a - d));
  o = mistura(o, 0, suave(b + 0.1 + d, b + 0.6 + d, t)) + vizinho * 0.75 * riso(t);
  o = mistura(o, 0.8, estalo(t - MEIA_NOITE - d));
  return mistura(o, Math.tanh((xm - xf) / 110), estalo(t - quandoNota(id, xf)));
}
// 0 a 1: quanto o boneco em xf é puxado para o trilho de trás para o mascarado (e Próspero) passar.
// Olha onde o mascarado esteve e para onde vai, então o caminho abre antes e fecha depois.
function abreCaminho(id, xf, t) {
  if (t < T_CORTE) return 0;
  let a = 0;
  for (const dt of [-1.1, -0.55, 0, 0.45]) a = Math.max(a, Math.exp(-(((xf - xDaMorte(t + dt)) / 175) ** 2)));
  if (t >= 115) a = Math.max(a, 0.75 * Math.exp(-(((xf - xDeProspero(t)) / 140) ** 2)));
  const tn = quandoNota(id, xf);
  return a * suave(tn, tn + 0.7, t);
}

function tempoDanca(t) {
  let q = t;
  for (const [a, b] of PARADAS) q -= limita(t - a, 0, b - a);
  return q;
}
function paradaEm(t) {
  for (const [a, b] of PARADAS) if (t >= a && t < b) return [a, b];
  return null;
}
function xDaMorte(t) {
  const u = limita((t - T_MORTE) / (T_PRETA - T_MORTE), 0, 1);
  return mistura(X_MORTE0, X_MORTE1, mistura(u, u * u * (3 - 2 * u), 0.5));
}
function xDeProspero(t) {
  return mistura(X_PROSPERO, xDaMorte(t - 0.6) - 230, suave(115, 119.5, t));
}

// ---------- as danças ----------
// O 1, 2, 3 da valsa: desce no 1, sobe no 2 e no 3 e volta a descer no fim do 3.
function subida(u) { return suave(0.04, 0.42, u) * (1 - suave(0.78, 1, u)); }

// A perseguição é uma valsa que a Morte dança sozinha, em frases de quatro compassos
// (COMPASSO_P, o da música):
//   1º  o passo básico: desce no 1, sobe no 2 e no 3, o corpo balança para um lado e os braços
//       abertos sobem e descem junto
//   2º  um rodopio inteiro, subindo mais, com o manto abrindo e os braços no alto
//   3º  nas frases pares ele cresce e ergue os dois braços por cima da cabeça; nas ímpares avança
//       inclinado, olhando para trás e chamando Próspero com a mão de trás
//   4º  ele desaba por um instante, como um boneco largado (e lá embaixo ninguém segura as varetas
//       dele): a cabeça tomba, os braços caem, e no 2 volta de estalo, ainda tremendo
// Os braços vão em ângulos (angulosDaMorte): o 1 é o da frente e o 0 o de trás. Cada gesto entra
// e sai com um envelope que vale zero no começo e no fim do compasso, então nada salta na troca.
function valsaDaMorte(t) {
  const b = (t - T_MORTE) / COMPASSO_P, nb = Math.floor(b), u = b - nb, k = nb % 4, par = Math.floor(nb / 4) % 2 === 0;
  const sobe = subida(u), bal = Math.sin(Math.PI * b);
  const s = {
    vira: 1, abre: 0, mole: 0,
    dy: 10 - 32 * sobe,
    tomba: 0.07 * bal,
    cabeca: -0.05 * bal,
    manto: 0.06 * Math.sin(Math.PI * b - 1),
    bracos: [0.8 + 0.4 * sobe - 0.18 * bal, 0.8 + 0.4 * sobe + 0.18 * bal],
    cotovelos: [0.45 + 0.3 * sobe, 0.45 + 0.3 * sobe],
  };
  const leva = (e, bs, cs) => {
    s.bracos = s.bracos.map((v, i) => mistura(v, bs[i], e));
    s.cotovelos = s.cotovelos.map((v, i) => mistura(v, cs[i], e));
  };
  if (k === 1) {
    const r = suave(0.06, 0.94, u);
    s.vira = Math.cos(2 * Math.PI * r);
    s.abre = Math.sin(Math.PI * r);
    s.dy = 10 - 44 * sobe;
    leva(s.abre, [2.3, 2.3], [0.25, 0.25]);
  } else if (k === 2 && par) {
    const e = Math.sin(Math.PI * suave(0.02, 0.96, u));
    s.dy -= 18 * e;
    leva(e, [2.75, 2.75], [-0.3, -0.3]);
  } else if (k === 2) {
    const e = Math.sin(Math.PI * u);
    s.tomba += 0.12 * e; s.cabeca -= 0.38 * e;
    const acena = 0.35 * (0.5 - 0.5 * Math.cos(4 * Math.PI * u));   // dois acenos de "vem"
    leva(e, [1.45, 0.55], [0.75 + acena, 0.2]);
  } else if (k === 3) {
    const solta = suave(0, 0.05, u) * (1 - suave(0.36, 0.43, u));
    const tranco = u > 0.4 ? Math.exp(-(u - 0.4) * 9) * Math.sin((u - 0.4) * 32) : 0;
    s.mole = solta;
    s.tomba = mistura(s.tomba, 0.3, solta) - 0.06 * tranco;
    s.cabeca = mistura(s.cabeca, 0.8, solta) + 0.1 * tranco;
    s.dy = mistura(s.dy, 30, solta) - 16 * tranco;
    s.manto += 0.08 * solta;
    s.bracos = s.bracos.map(v => mistura(v, 0.05, solta) + 0.25 * tranco);
    s.cotovelos = s.cotovelos.map(v => mistura(v, 0, solta) - 0.2 * tranco);
  }
  return s;
}
// Ele avança mais no 1 de cada compasso, como quem dá o passo, e desliza no 2 e no 3.
function avancoDaValsa(t) {
  const b = (t - T_MORTE) / COMPASSO_P, u = b - Math.floor(b);
  return 1.1 * (xDaMorte(t + COMPASSO_P / 2) - xDaMorte(t - COMPASSO_P / 2)) * (suave(0, 0.7, u) - u);
}

// A última valsa, em quatro compassos (T_VALSA, COMPASSO_V), de mão dada pelo pulso que ele pegou:
//   1º  ele puxa Próspero para perto e os dois sobem e descem juntos
//   2º  ergue a mão dada e Próspero rodopia por baixo dela
//   3º  os dois giram um em volta do outro; Próspero já mole, tirado do chão, o braço solto voando.
//       Quando um passa pelo outro, os dois viram de estalo para continuar se olhando.
//   4º  o mergulho: Próspero tomba para trás, a coroa cai, e no fim do compasso ele é solto
function valsaFinal(t) {
  const xP0 = xDeProspero(T_VALSA) + 22, xD0 = X_MORTE1, c0 = (xP0 + xD0) / 2;
  const b = limita((t - T_VALSA) / COMPASSO_V, 0, 4), k = Math.min(Math.floor(b), 3), u = b - k;
  const dist = mistura(xD0 - xP0, 182, suave(0, 0.4, b)) - 22 * suave(3, 3.3, b);
  const c = c0 + 18 * Math.sin(Math.PI * b / 2);
  const th = 2 * Math.PI * suave(2.04, 2.96, b);
  return {
    b, k, u, th, prof: Math.sin(th),
    lado: Math.tanh(5 * Math.cos(th)),   // +1: Próspero à esquerda
    giroP: k === 1 ? Math.cos(2 * Math.PI * suave(1.08, 1.92, b)) : 1,
    orbita: Math.sin(Math.PI * suave(2, 3, b)),
    merg: suave(3, 3.4, b),
    dy: 8 - 22 * subida(u),
    xP: c - dist / 2 * Math.cos(th), xD: c + dist / 2 * Math.cos(th),
  };
}

// A dança macabra, em compassos de 1,2 s (o Dies irae virado valsa): no 1 todos pulam, com um
// chute para o lado em que a roda anda; no 2 caem e dão um passinho; no 3 outro, e a cabeça tomba
// de estalo para o lado, voltando no 1 seguinte. A roda anda para a direita num compasso e para a
// esquerda no outro.
function passoMacabro(t) {
  const b = Math.max(0, (t - T_DANCA_M) / COMPASSO_M), nb = Math.floor(b), u = b - nb;
  const v = u * 3, tempo = Math.min(Math.floor(v), 2), w = v - tempo, arco = 4 * w * (1 - w);
  const lado = nb % 2 ? -1 : 1, pula = tempo === 0 ? arco : 0;
  const cabeca = tempo === 2 ? 0.42 * lado * suave(0, 0.1, w) : tempo === 0 && nb > 0 ? -0.42 * lado * (1 - suave(0, 0.3, w)) : 0;
  return {
    b, nb, u, lado, pula, cabeca,
    x: -24 * Math.cos(Math.PI * b),
    dy: -44 * pula + (tempo === 1 ? 14 * Math.sin(Math.PI * Math.min(1, w * 2.5)) - 5 * arco : 0) - (tempo === 2 ? 8 * arco : 0),
    inclina: 0.09 * lado * Math.sin(Math.PI * u),
  };
}

function estadoDaMorte(t) {
  const em = { x: xDaMorte(t), vira: 1, vazio: suave(T_VAZIO, T_VAZIO + 2.2, t) };
  if (t < FORMA.ergue[1]) Object.assign(em, formaDaMorte(t));   // os ratos virando ele
  if (t < T_MORTE) return em;
  if (t < T_PEGA - 0.6) {
    // a perseguição; a dança congela um pouco antes da sala preta, e ele vira para Próspero
    const tt = Math.min(t, T_PRETA - 0.4), s = valsaDaMorte(tt);
    const a = suave(T_MORTE, T_MORTE + 1, t) * (1 - suave(T_PRETA - 0.5, T_PRETA + 0.2, t));
    const xEm = q => xDaMorte(q) + a * avancoDaValsa(Math.min(q, T_PRETA - 0.4));
    em.x = xEm(t);
    em.vira = mistura(s.vira, -1, suave(T_PRETA - 0.4, T_PRETA + 0.3, t));
    em.dy = s.dy * a; em.tomba = s.tomba * a; em.cabeca = s.cabeca * a; em.manto = s.manto * a;
    em.abre = s.abre * a;
    em.arrasto = limita(-(xEm(t + 0.02) - xEm(t - 0.02)) / 0.04 * 0.00045, -0.15, 0.15) * a;
    // os braços dançam junto; antes e depois, ficam pendurados como no resto do filme
    em.bracos = s.bracos.map((v, i) => mistura(0.1 + Math.sin(t * 0.7 + i) * 0.035, v, a));
    em.cotovelos = s.cotovelos.map(v => v * a);
    return em;
  }
  em.vira = -1;
  if (t < T_VALSA) {
    // segura no ar o pulso que descia com o punhal: de estalo, assim que o tempo volta
    const pega = suave(T_PARA + 0.01, T_PEGA - 0.02, t);
    em.bracos = [0.1, mistura(0.1, 1.9, pega)];
    em.cotovelos = [0, 0.12 * pega];
    em.cabeca = -0.1 * pega;
    em.tomba = 0.04 * pega;
    return em;
  }
  if (t < T_SOLTA + 0.8) {
    // a última valsa: a mão da frente segura a de Próspero (daAsMaos) e a de trás vai no alto
    const w = valsaFinal(t), solta = suave(T_SOLTA, T_SOLTA + 0.5, t);
    const entra = suave(T_VALSA, T_VALSA + 0.4, t);   // a pose entra aos poucos, sem salto
    const xW = q => valsaFinal(q).xD;
    em.x = mistura(w.xD, X_MORTE1, suave(T_SOLTA, T_SOLTA + 0.8, t));
    em.vira = -w.lado; em.chave = 664 - 20 * w.prof + 10 * w.merg;
    em.dy = w.dy * (1 - solta) * entra;
    em.tomba = mistura(0.04, (0.05 * Math.sin(Math.PI * w.b) + 0.22 * w.merg) * (1 - solta), entra);
    em.cabeca = mistura(-0.1, (-0.06 + 0.4 * w.merg) * (1 - solta), entra);
    em.manto = 0.06 * Math.sin(Math.PI * w.b - 1) * entra;
    em.abre = 0.55 * w.orbita;
    em.arrasto = limita(-(xW(t + 0.02) - xW(t - 0.02)) / 0.04 * 0.00045, -0.15, 0.15) * (1 - solta);
    const alto = mistura(1.95 + 0.2 * Math.sin(2 * Math.PI * w.b), 2.75, Math.max(w.orbita, w.merg));
    em.bracos = [mistura(mistura(0.1, alto, entra), 0.1, solta), mistura(1.9, 0.1, solta)];
    em.cotovelos = [mistura(mistura(0, 0.55, entra), 0, solta), mistura(0.12, 0, solta)];
    return em;
  }
  em.x = X_MORTE1;
  // os bravos correm e o agarram; ele espera, de braços caídos
  if (t < T_DOMINA) return em;
  // agarrado, ele abre os braços; a corte vira uma roda de mãos dadas e ele dança no meio dela,
  // puxando o passo (passoMacabro). No fim os braços descem.
  const d = passoMacabro(t);
  const abre = suave(T_DOMINA + 0.25, T_DOMINA + 0.55, t) * (1 - suave(T_FIM_DANCA, T_FIM_DANCA + 0.5, t));
  const rege = suave(T_DANCA_M - 0.2, T_DANCA_M + 0.4, t) * (1 - suave(T_FIM_DANCA - 0.3, T_FIM_DANCA + 0.2, t));
  const bate = Math.sin(6 * Math.PI * d.b);   // um balanço por tempo, como quem rege
  em.x += d.x * rege;
  em.dy = -26 * Math.sin(Math.PI * d.u) * rege;
  em.tomba = -0.06 * d.lado * Math.sin(Math.PI * d.u) * rege;
  em.cabeca = -d.cabeca * rege;
  em.manto = 0.05 * d.lado * Math.sin(Math.PI * d.u) * rege;
  em.pula = d.pula * 0.5 * rege;
  em.bracos = [0, 1].map(() => mistura(0.1, 2.3 + 0.28 * rege * bate, abre));
  em.cotovelos = [0, 1].map(() => mistura(0, 0.3 + 0.25 * rege * bate, abre));
  // sozinho, a reverência: inclina para a frente, um braço se abre e o outro passa na frente da cintura
  const rev = suave(T_REVERENCIA, T_REVERENCIA + 0.7, t) * (1 - suave(T_REVERENCIA + 1.1, T_REVERENCIA + 1.6, t));
  if (rev > 0) {
    em.tomba = mistura(em.tomba, 0.14, rev); em.cabeca += 0.55 * rev; em.dy = mistura(em.dy, 26, rev);
    em.bracos = [mistura(em.bracos[0], 1.5, rev), mistura(em.bracos[1], -0.7, rev)];
    em.cotovelos = [mistura(em.cotovelos[0], 0.45, rev), mistura(em.cotovelos[1], -0.95, rev)];
  }
  // no fim, as varetas dele descem pelo vão do palco (porao.js faz o resto da queda)
  if (t >= T_CAEM) em.caem = [0, 1, 2].map(k => quedaDaVareta(t, k).dy);
  return em;
}

function cameraEm(t) {
  if (t < PARADAS[0][0]) return CX_RELOGIO * suave(T_DENTRO + 0.5, PARADAS[0][0] - 2, t);
  if (t < MEIA_NOITE) return CX_RELOGIO;
  if (t < T_CORTE) {
    const dur = 2 * BADALADA;
    const k = Math.min(Math.floor((t - MEIA_NOITE) / dur), PLANOS_MEIA_NOITE.length - 1);
    const [a, b] = PLANOS_MEIA_NOITE[k];
    return mistura(a, b, (t - MEIA_NOITE - k * dur) / dur);
  }
  if (t < T_MORTE) return 60 * suave(PARADAS[1][1], T_MORTE, t);
  // cortes secos para outras salas quando todos caem
  for (const [a, b, c] of PLANOS_QUEDA) if (t >= a && t < b) return c - 40 * (t - a);
  return limita(xDaMorte(t) - 700, 60, CX_MAX);
}
// Um tranco de quem segura lá embaixo: sobe rápido e volta, em uns 0,4 s.
function puxao(u) { return u <= 0 || u > 0.6 ? 0 : Math.sin(Math.PI * Math.min(1, u / 0.45)) * Math.exp(-u * 1.5); }
// A hora no relógio de ébano: 10h na primeira parada e meia-noite na segunda.
// Entre as duas, os ponteiros correm duas horas em três segundos e meio: a festa passa depressa.
const HORAS = [[T_DENTRO, 9.62], [75, 10], [81.5, 10.01], [MEIA_NOITE, 12], [PARADAS[1][1], 12.02], [FIM_MUNDO, 12.3]];
function horaDoRelogio(t) {
  for (let i = 1; i < HORAS.length; i++) {
    const [t0, h0] = HORAS[i - 1], [t1, h1] = HORAS[i];
    if (t <= t1) return mistura(h0, h1, suave(t0, t1, t) * 0.25 + limita((t - t0) / (t1 - t0), 0, 1) * 0.75);
  }
  return HORAS[HORAS.length - 1][1];
}
// No começo não há fade: quem revela o filme é a cortina.
function escuro(t) {
  let f = 1;
  f = Math.min(f, 1 -suave(T_DENTRO - 1.6, T_DENTRO - 0.1, t) + suave(T_DENTRO, T_DENTRO + 1.5, t));
  // do porão vazio de volta lá fora, para o último plano
  const te = filme(T_EPI);
  f = Math.min(f, 1 - suave(te - 0.8, te, t) + suave(te, te + 1.4, t));
  return Math.min(f, 1 - suave(DUR - 3.5, DUR - 0.6, t));
}

// ---------- elenco e camadas ----------

let fundo, frente, sombraCv, sombraCtx, pendulo, fx;
// raios volumétricos: máscara do vidro aceso (2D) e o passe que espalha a luz (WEBGL), em meia resolução
const RW2 = W / 2, RH2 = H / 2;
let mascara, raiosG, fxRaios;
let figuras = [], bravos = [], cortejo = [], prospero, morte, poeira = [];
let estado = 'espera', tFixo = null, mudo = false, pausado = false, tBase = 0, tPausa = 0, tFim = 0;
let semLegendas = false;   // L desliga e liga as legendas (o título do começo fica)

function setup() {
  createCanvas(W, H);
  pixelDensity(1);
  fibra = criaFibra();
  cortina = criaCortina();
  criaLegendas();
  fundo = criaFundo();
  frente = criaFrente();
  exterior = criaFora();
  pendulo = criaPendulo();
  criaPorao();
  sombraCv = document.createElement('canvas');
  sombraCv.width = W; sombraCv.height = H;
  sombraCtx = sombraCv.getContext('2d');

  // seis convidados por sala; na preta, ninguém
  const zonas = [[70, 900], [1162, 2042], [2337, 3217], [3512, 4392], [4687, 5567], [5862, 6742]];
  const fundos = [0.2, 0.9, 0.45, 1.0, 0.1, 0.75];
  let id = 1;
  zonas.forEach(([a, b], z) => {
    for (let k = 0; k < 6; k++) {
      let x = a + (k + 0.5) * (b - a) / 6;
      if (z === 0 && Math.abs(x - X_PROSPERO) < 90) x += 110;
      const f = criaFigura(id, x, fundos[(k + z) % 6], PALETAS[(id * 4 + z) % PALETAS.length]);
      f.sala = z; f.ordem = k;
      figuras.push(f);
      if (z === 5) bravos.push(f);
      id++;
    }
  });
  prospero = criaProspero(X_PROSPERO);
  criaPeste(prospero, 401);
  bravos.forEach((f, k) => criaPeste(f, 411 + k));
  morte = criaMorte();
  for (let k = 1; k <= 4; k++) cortejo.push(criaFigura(70 + k, 0, [0.6, 1.0, 0.5, 0.9][k - 1], PALETAS[(k * 2) % PALETAS.length]));

  const r = gerador(5);
  SALAS.forEach((s, i) => {
    for (let k = 0; k < 44; k++) poeira.push({ x: JANELAS[i] - 320 + r() * 460, y: r() * 430, v: 0.15 + r() * 0.5, f: r() * 100, t: 1 + r() * 1.6, rgb: s.feixe });
  });
  fx = createFilterShader(FRAG);
  mascara = createGraphics(RW2, RH2);
  mascara.pixelDensity(1);
  raiosG = createGraphics(RW2, RH2, WEBGL);
  raiosG.pixelDensity(1);
  fxRaios = raiosG.createFilterShader(FRAG_RAIOS);

  const par = new URLSearchParams(location.search);
  if (par.get('t') !== null) { tFixo = parseFloat(par.get('t')); estado = 'filme'; }
  else if (par.get('fim') !== null) { estado = 'fim'; tFim = -parseFloat(par.get('fim') || 0) * 1000; }   // para conferir a tela final
  else if (par.get('mudo') !== null) { mudo = true; comeca(); }
}

function comeca() {
  estado = 'filme'; pausado = false; tBase = millis();
  if (!mudo && tFixo === null) ligaSom();
}
function tempoAtual() {
  if (tFixo !== null) return tFixo;
  if (estado === 'espera') return 0;
  return ((pausado ? tPausa : millis()) - tBase) / 1000;
}

// ---------- cada quadro ----------

function draw() {
  let r = tempoAtual();
  if (estado === 'filme' && tFixo === null && r >= FIM) { estado = 'fim'; tFim = millis(); fechaCortinaSom(); }
  if (estado === 'fim') { telaFinal(); return; }
  if (estado === 'espera') { telaDeEspera(); return; }
  r = limita(r, 0, FIM - 0.01);
  if (estado === 'filme' && !pausado) tocaSom(r);
  // "r" é o tempo de reprodução e "t" o do filme de dentro (negativo durante a abertura)
  const t = r - DA;

  // o grão muda 12 vezes por segundo no tempo do filme; a poeira, no tempo do mundo (para junto)
  const pose = Math.floor(r * 12);
  const w = mundo(t), sm = t - T_PARA, parado = sm >= 0 && sm < D_PARA;
  const cam = r < FORA ? null : cameraDoFilme(t), fim = w >= T_EPI;
  pretoDasVaretas = mapaDoContagio(w, t);
  let luz = r < FORA ? cenaDeFora(r, pose) : fim ? cenaDoFim(w, r) : cenaDeDentro(w, Math.floor(w * 12), cam.cx);
  // a câmera desce: o palco sobe e aparece o porão embaixo (porao.js)
  if (cam && !fim && cam.cy > 0.5) luz = desceAoPorao(luz, cam, t, w);

  // a cortina abrindo, na frente do filme e atrás da tábua do palco
  const ab = suave(CORTINA.abre[0], CORTINA.abre[1], r);
  if (ab < 1) {
    desenhaCortina(ab, r);
    g.drawImage(exterior.tabua, 0, 0);
    luz = { ...luz, amb: luz.amb.map((v, i) => mistura(AMB_CORTINA[i], v, ab)), luzes: luz.luzes.map(l => ({ ...l, z: l.z * ab })) };
  }

  const par = paradaEm(w);
  let palidez = 0;
  if (par) palidez = suave(par[0], par[0] + 0.5, w);
  else for (const [, b] of PARADAS) if (w >= b && w < b + 1.5) palidez = 1 - suave(b, b + 1.5, w);
  if (w >= T_CORTE) palidez = Math.max(palidez, 0.22 + 0.4 * suave(T_PRETA, T_APAGA, w));
  if (fim) palidez = 0;   // lá fora, a cor volta: é a lua que vai ficar vermelha
  let golpe = 0;
  for (const tg of GOLPES) if (w >= tg) golpe = Math.max(golpe, Math.exp(-(w - tg) * 3.2));
  aplicaFiltro(luz, pose, palidez, golpe, escuro(t));
  if (parado && cinzaDoTempo(sm) > 0.003) poeCinza(cinzaDoTempo(sm), sm, cam);

  // legendas, por cima do filtro
  CARTELAS.forEach(([a, b, frase, sub, y, opc], i) => {
    if (r <= a || r >= b) return;
    const titulo = sub !== undefined;
    const tau = r - a, dur = b - a;
    const alfa = suave(0, 0.18, tau) * (1 - suave(dur - 0.2, dur, tau)) * Math.min(1, escuro(t) * 1.4);
    if (titulo) legenda(TITULO, mistura(Y_FECHADO, Y_TITULO, suave(0.5, 2.6, r)), tau, dur, i + 1, alfa, { escrita: true });
    else if (!semLegendas) legenda([{ texto: frase, tam: 29, tinge: opc && tingeDe(frase, opc, r) }], y ?? Y_LEGENDA, tau, dur, i + 1, alfa);
  });
  // o convite da cortina desbota logo depois do clique, como tinta velha
  if (r < 0.7) legenda(CONVITE, Y_CONVITE, 20 + r, 20.7, 99, 0.9 * (1 - suave(0.5, 0.7, r)), { escrita: true });
}

function aplicaFiltro(luz, pose, palidez, golpe, fade) {
  fx.setUniform('uRes', [W, H]);
  fx.setUniform('uPose', pose % 997);
  fx.setUniform('uPalidez', palidez);
  fx.setUniform('uGolpe', golpe);
  fx.setUniform('uFade', fade);
  fx.setUniform('uAmb', luz.amb);
  fx.setUniform('uFoco', luz.foco || [0.6, 1]);
  for (let i = 0; i < 3; i++) {
    const l = luz.luzes[i] || { x: 0, y: 0, z: 0, cor: [0, 0, 0] };
    fx.setUniform('uL' + (i + 1), [l.x / W, l.y / H, l.z]);
    fx.setUniform('uC' + (i + 1), l.cor);
  }
  filter(fx);
  g = drawingContext;
  g.setTransform(1, 0, 0, 1, 0, 0);
}

// Antes do clique: a cortina fechada balançando, o título e o convite.
function telaDeEspera() {
  const s = millis() / 1000;
  g = drawingContext;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  desenhaCortina(0, s);
  g.drawImage(exterior.tabua, 0, 0);
  aplicaFiltro({ amb: AMB_CORTINA, luzes: [], foco: [0.5, 0.35] }, Math.floor(s * 12), 0, 0, 1);
  // o título é escrito a pena quando a página abre, e o convite logo depois, tremendo como à luz de vela
  legenda(TITULO, Y_FECHADO, s - 0.4, 0, 1);
  legenda(CONVITE, Y_CONVITE, s - 2.6, 0, 99, luzDeVela(s));
}
const luzDeVela = s => 0.74 + 0.1 * Math.sin(s * 2.4) + 0.06 * Math.sin(s * 6.1 + 1);

// Depois do último quadro: a cortina fecha de novo e aparece o "Fim".
function telaFinal() {
  const s = (millis() - tFim) / 1000;
  g = drawingContext;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#050307'; g.fillRect(0, 0, W, H);
  desenhaCortina(1 - suave(0.2, 2.6, s), s);
  g.drawImage(exterior.tabua, 0, 0);
  aplicaFiltro({ amb: AMB_CORTINA, luzes: [], foco: [0.5, 0.35] }, Math.floor(s * 12), 0, 0, suave(0, 1.6, s));
  if (s > 2.4) legenda([{ texto: 'Fim', tam: 54, italico: true }], Y_FECHADO, s - 2.4, 0, 3, suave(2.4, 2.6, s));
  if (s > 3) legenda([{ texto: 'um teatro de varetas de Angel Mansilla, a partir do conto de Edgar Allan Poe', tam: 17, italico: true, palido: true }], Y_FECHADO + 64, s - 3, 0, 97, suave(3, 3.3, s) * 0.85);
  if (s > 3.4) legenda([{ texto: 'clique para ver de novo', tam: 19, palido: true }], Y_CONVITE, s - 3.4, 0, 98, suave(3.4, 3.6, s) * luzDeVela(s));
}

function desenhaSombras(lista, cx, alfa) {
  g = sombraCtx;
  modoSombra = true;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  g.translate(-cx + 40, 24);
  for (const it of lista) it.des();
  modoSombra = false;
  g = drawingContext;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.filter = 'blur(13px)';
  g.globalAlpha = alfa;
  g.drawImage(sombraCv, 0, 0);
  g.restore();
}

function estadoDoConvidado(f, t, c) {
  const est = { animo: c.animo, parado: c.parado, assenta: c.assenta };
  const bravo = f.sala === 5;
  if (t >= T_CORTE && !(bravo && t >= T_CORRE)) {
    est.medoDe = t > 116 ? [c.xm, c.xp] : [c.xm];
    const tn = quandoNota(f.id, f.x0);
    est.medoW = suave(tn + 0.05, tn + 0.45, t);
  }
  est.fundo = abreCaminho(f.id, f.x0, t) * (bravo ? 1 - suave(T_CORRE - 0.2 + f.ordem * 0.3, T_CORRE + 0.5 + f.ordem * 0.3, t) : 1);
  est.riso = riso(t);
  const tq = quandoCai(f);
  if (bravo && t >= T_CORRE) {
    // os que tomam coragem e entram na sala preta para agarrar o mascarado
    const alvo = X_MORTE1 + [-250, -185, -120, -72, 112, 178][f.ordem];
    const u = suave(T_CORRE + f.ordem * 0.3, T_CORRE + 2.3 + f.ordem * 0.2, t);
    est.x = mistura(f.x0, alvo, u);
    est.andando = u > 0 && u < 1;
    est.erguer = suave(T_AGARRAM - 1.4, T_AGARRAM, t);
    est.alvoBraco = [1.65, 0.1];
    est.animo = 0.1;
    if (t >= T_DOMINA) {
      // ele abre os braços e eles viram bonecos dele: são atirados em roda, dão as mãos
      // (daAsMaos) e dançam todos iguais, cada um um pouco depois do vizinho mais perto dele,
      // como uma onda que sai do mascarado pelas mãos, até caírem um a um
      const d = passoMacabro(Math.max(T_DANCA_M, Math.min(t, tq)) - 0.06 * DISTANCIA_NA_RODA[f.ordem]);
      const entra = suave(T_DOMINA + 0.15, T_DANCA_M + 0.3, t), chuta = d.nb % 2;
      est.x = mistura(alvo, X_MORTE1 + LINHA[f.ordem], suave(T_DOMINA, T_DOMINA + 0.5, t)) + d.x * entra;
      est.andando = false;
      est.animo = 0;
      est.vira = mistura(f.lado, 1, suave(T_DOMINA, T_DOMINA + 0.35, t));
      est.dy = d.dy * entra - 38 * puxao(t - T_DOMINA - 0.03 * f.ordem);   // as mãos de osso dão um tranco
      est.pula = d.pula * entra;
      est.inclina = d.inclina * f.lado * entra;
      est.cabeca = d.cabeca * entra + 0.5 * suave(tq - 0.12, tq, t) * (f.ordem % 2 ? 1 : -1);
      est.pernas = [0, 1].map(i => (i === chuta ? -0.85 : 0.3) * d.lado * d.pula * entra);
      est.canelas = [0, 1].map(i => (i === chuta ? -0.1 : 1.0) * d.lado * d.pula * entra);
      est.saia = -0.16 * d.lado * d.pula * entra;
      est.erguer = 1;
      est.alvoBraco = [mistura(1.65, 2.5 + 0.15 * Math.sin(6 * Math.PI * d.b), entra), mistura(0.1, -0.35, entra)];
      est.outroBraco = [mistura(0.9, 2.3 + 0.15 * Math.sin(6 * Math.PI * d.b + 1), entra), mistura(0.3, -0.25, entra)];
      est.peste = suave(tq - 1.3, tq - 0.1, t);
    }
  }
  est.queda = suave(tq, tq + 1.3, t);
  est.dirQueda = f.id % 2 ? 1 : -1;
  // dominados pelo mascarado, os bravos param de olhar para ele: o rosto volta para a frente, vazio
  est.olha = olhar(f.id, est.x ?? f.x0, t, c.xmReal, f.ordem % 2 ? -1 : 1) * (bravo ? 1 - suave(T_DOMINA, T_DOMINA + 0.25, t) : 1);
  if (f === figuraDaTroca()) {
    // quem segura este boneco lá embaixo tosse e cai (porao.js): o boneco amolece e afunda,
    // e quando o outro camponês pega as varetas, volta de um tranco
    const m = moleza(t);
    est.dy = (est.dy ?? 0) + 74 * m;
    est.inclina = (est.inclina ?? 0) + 0.2 * m;
    est.cabeca = (est.cabeca ?? 0) + 0.42 * m;
    est.animo *= 1 - Math.min(1, m * 1.4);
  }
  return est;
}
// O boneco da troca e quanto ele amolece: afunda quando quem segura cai de joelhos e volta, com um
// pouco de sobra, quando o outro pega as varetas (T_TROCA + 2.2).
const figuraDaTroca = () => figuraDe(3, 1);
const figuraDe = (sala, ordem) => figuras.find(f => f.sala === sala && f.ordem === ordem);
function moleza(t) {
  const u = t - T_TROCA;
  if (u < 0.6 || u > 3.4) return 0;
  const cede = suave(0.6, 1.3, u) + 0.25 * suave(1.6, 2.1, u);
  return cede * (1 - estalo(u - 2.2));
}

function estadoDeProspero(t, c) {
  const est = { animo: 0.22, baixos: 0.5, parado: c.parado, assenta: c.assenta, punhal: t >= 112 };
  if (t >= T_CORTE) {
    est.baixos = 0;
    est.erguer = suave(105.5, 107.4, t);
    est.alvoBraco = [mistura(1.75, 2.7, suave(112, 114.5, t)), mistura(0, -0.3, suave(112, 114.5, t))];
    est.inclina = 0.05;
  }
  if (t >= 115) {
    // ele alcança o mascarado, dá o bote com o punhal no alto e desce o golpe, que é seguro no ar
    const bote = suave(140.4, 141.6, t), golpe = suave(T_PEGA - 0.6, T_PEGA, t);
    est.x = xDeProspero(t) + 22 * bote;
    est.andando = t < 139.8;
    est.inclina = est.andando ? 0.1 : 0.1 + 0.1 * bote - 0.14 * suave(T_PEGA, T_PEGA + 0.5, t);
    est.animo = 0.1;
    est.alvoBraco = [mistura(2.7, 2.05, golpe), mistura(-0.3, 0.15, golpe)];
    est.punhalCai = limita((t - (T_PEGA + 0.3)) / 0.9, 0, 1);
  }
  if (t >= T_VALSA) {
    // a última valsa: de mão presa (daAsMaos), vai amolecendo e as manchas aparecem; no rodopio
    // a capa abre, no giro ele sai do chão com o braço solto voando, no mergulho tomba para trás
    // e a coroa cai; quando o mascarado o solta, quem segura as varetas larga
    const w = valsaFinal(t), peste = suave(T_VALSA + 0.5, T_SOLTA - 0.7, t);
    const entra = suave(T_VALSA, T_VALSA + 0.4, t);   // a pose da valsa entra aos poucos, sem salto
    const rodopio = w.k === 1 ? Math.sin(2 * Math.PI * suave(1.08, 1.92, w.b)) : 0;
    est.x = w.xP; est.vira = w.lado * w.giroP; est.chave = 668 + 20 * w.prof - 10 * w.merg;
    est.animo = 0.05;
    est.dy = (w.dy - 34 * w.orbita + 34 * w.merg - 10 * peste * (1 - w.merg)) * entra;
    est.erguer = 1; est.alvoBraco = [2.2, -0.1];
    est.outroBraco = [mistura(0.45 + 0.25 * Math.sin(Math.PI * w.b), 1.75, Math.max(w.orbita, Math.abs(rodopio))) + 0.5 * w.merg, 0.3 + 0.3 * peste];
    est.outroBracoW = entra;
    est.inclina = mistura(est.inclina, -0.04 - 0.08 * peste - 0.14 * w.orbita - 0.5 * w.merg, entra);
    est.cabeca = ((0.08 + 0.3 * peste) * Math.sin(Math.PI * w.b + 0.5) - 0.12 * w.orbita - 0.55 * w.merg) * entra;
    est.saia = 0.3 * rodopio + 0.22 * w.orbita * w.lado;
    est.peste = peste;
    est.chapeuCai = limita((t - (T_SOLTA - 0.5)) / 1.0, 0, 1);
    est.queda = suave(T_SOLTA + 0.1, T_SOLTA + 1.5, t);
    est.dirQueda = -1;
  }
  est.olha = olhar(99, est.x ?? X_PROSPERO, t, c.xmReal, 1);
  est.riso = riso(t);
  return est;
}

// As mãos que se dão: o pulso de Próspero preso na mão do mascarado e, na dança macabra, a roda.
// Cada par combina um ponto entre os dois ombros, ao alcance dos dois braços, e as duas mãos vão
// até ele (desenhaFigura e desenhaMorte dobram os cotovelos sozinhos).
const RODA = [0, 1, 2, 3, -1, 4, 5];            // da esquerda para a direita; -1 é o mascarado
const DISTANCIA_NA_RODA = [4, 3, 2, 1, 1, 2];   // de cada bravo até o mascarado, contando mãos
function daAsMaos(t, em, estP, ests) {
  if (!em) return;
  if (t >= T_PEGA - 0.05 && t < T_SOLTA + 0.4) {
    const solta = 1 - suave(T_SOLTA, T_SOLTA + 0.2, t);
    let M = maoDaMorte(morte, t, em.x, em, 1);
    if (t >= T_VALSA) {
      const w = valsaFinal(t);
      const sD = ombroDaMorte(morte, t, em.x, em, 1).transformPoint(new DOMPoint(0, 0));
      const sP = ombrosDaFigura(prospero, estP)[1], rP = alcanceDaFigura(prospero);
      const ergue = w.k === 1 ? 45 * Math.sin(Math.PI * suave(0, 0.9, w.u)) : 0;
      let V = { x: mistura(sD.x, sP.x, ALCANCE_MORTE / (ALCANCE_MORTE + rP)), y: mistura(sD.y, sP.y, 0.5) - 72 - ergue + 60 * w.merg };
      V = aoAlcance(aoAlcance(V, sP, rP), sD, ALCANCE_MORTE);
      const e = suave(T_VALSA, T_VALSA + 0.35, t);
      M = { x: mistura(M.x, V.x, e), y: mistura(M.y, V.y, e) };
      (em.maos ??= [])[1] = { x: M.x, y: M.y, w: solta };
    }
    (estP.maos ??= [])[1] = { x: M.x, y: M.y, w: suave(T_PEGA - 0.05, T_PEGA + 0.03, t) * solta };
  }
  const forma = suave(T_DANCA_M - 0.3, T_DANCA_M + 0.1, t);
  if (forma <= 0 || t > T_FIM_DANCA + 1) return;
  const elos = RODA.map(k => {
    if (k < 0) return { est: em, ombros: [0, 1].map(i => ombroDaMorte(morte, t, em.x, em, i).transformPoint(new DOMPoint(0, 0))), raio: ALCANCE_MORTE, tq: 1e9 };
    const est = ests.get(bravos[k]);
    return est && { est, ombros: ombrosDaFigura(bravos[k], est), raio: alcanceDaFigura(bravos[k]), tq: quedaDoBravo(k) };
  });
  for (let n = 0; n + 1 < elos.length; n++) {
    const A = elos[n], B = elos[n + 1];
    if (!A || !B) continue;
    const w = forma * (1 - suave(A.tq, A.tq + 0.12, t)) * (1 - suave(B.tq, B.tq + 0.12, t));
    if (w <= 0) continue;
    const iA = A.ombros[0].x > A.ombros[1].x ? 0 : 1, iB = B.ombros[0].x < B.ombros[1].x ? 0 : 1;
    const sA = A.ombros[iA], sB = B.ombros[iB];
    const sobe = (A.est.pula ?? 0) + (B.est.pula ?? 0);   // no pulo as mãos dadas sobem
    let M = { x: mistura(sA.x, sB.x, A.raio / (A.raio + B.raio)), y: mistura(sA.y, sB.y, 0.5) + 38 - 30 * sobe };
    M = aoAlcance(aoAlcance(M, sA, A.raio), sB, B.raio);
    (A.est.maos ??= [])[iA] = { x: M.x, y: M.y, w };
    (B.est.maos ??= [])[iB] = { x: M.x, y: M.y, w };
  }
}

// O que vale para todos os convidados num instante do mundo.
function contexto(t, em) {
  const par = paradaEm(t);
  // quando a parada acaba, o tremor das mãos de quem segura volta aos poucos
  let parado = par ? 1 : 0;
  for (const [, b] of PARADAS) if (t >= b && t < b + 0.6) parado = 1 - suave(b, b + 0.6, t);
  return {
    animo: t < MEIA_NOITE ? 1 : 0.15,
    parado,
    assenta: par ? Math.exp(-(t - par[0]) * 1.7) * Math.sin((t - par[0]) * 7.5) : 0,
    xm: xDaMorte(t), xp: xDeProspero(t),
    xmReal: em ? em.x : xDaMorte(t),   // para onde as cabeças olham: onde ele está de fato, valsando
  };
}

// Cenas 2 a 6: dentro da abadia. "t" é o tempo do mundo e "cx", a câmera.
// Deixa em "quadro" o que o porão precisa: as varetas desenhadas e o estado de cada boneco.
let quadro = null;
function cenaDeDentro(t, pose, cx) {
  const cf = cx * P_FUNDO;
  const em = t >= T_CORTE ? estadoDaMorte(t) : null;
  const c = contexto(t, em);
  const tq = tempoDanca(t);
  const lista = [], ests = new Map();
  for (const f of figuras) {
    const perto = Math.abs(f.x0 - (cx + W / 2)) < 980 || (f.sala === 5 && t >= T_CORRE);
    if (!perto) continue;
    const est = estadoDoConvidado(f, t, c);
    ests.set(f, est);
    lista.push({ y: f.y - 16 * est.fundo, dono: f, des: () => desenhaFigura(f, tq, t, est) });
  }
  const estP = estadoDeProspero(t, c);
  ests.set(prospero, estP);
  if (Math.abs((estP.x ?? X_PROSPERO) - (cx + W / 2)) < 980) lista.push({ y: estP.chave ?? prospero.y, dono: prospero, des: () => desenhaFigura(prospero, tq, t, estP) });
  if (em) lista.push({ y: em.chave ?? morte.y, dono: morte, des: () => desenhaMorte(morte, t, em.x, em) });
  ratosNoQuadro(t, cx, lista, morte.y);
  daAsMaos(t, em, estP, ests);
  lista.sort((a, b) => a.y - b.y);

  g = drawingContext;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.drawImage(fundo, cf, 0, W, H, 0, 0, W, H);

  // as luzes: os três vitrais mais próximos da câmera; no fim, os braseiros se apagam
  const acesa = 1 - suave(T_APAGA, T_APAGA + 5, t);
  const luzes = JANELAS.map((jx, i) => ({ x: jx - cf, y: 300, cor: SALAS[i].luz, feixe: SALAS[i].feixe, jx, i }))
    .sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2)).slice(0, 3);
  for (const l of luzes) l.z = (1 - suave(1000, 1400, Math.abs(l.x - W / 2))) * acesa;
  // o fogo de cada braseiro, atrás do vidro; cada janela apaga num instante um pouco diferente
  luzes.forEach((l, k) => {
    const apaga = 1 - suave(T_APAGA + l.i * 0.35, T_APAGA + 2.4 + l.i * 0.35, t);
    l.fogo = Math.abs(l.x - W / 2) < 900 ? pintaChama(k, l.i, t, apaga) : null;
    if (!l.fogo) return;
    g.save();
    g.globalCompositeOperation = 'screen';
    g.drawImage(l.fogo, l.jx - cf - 100, 138);
    g.restore();
  });

  // plano do telão: pêndulo, sombra dos bonecos, feixes e poeira
  g.save();
  g.translate(-cf, 0);
  g.translate(RELOGIO, CHAO + 16 - 312);
  g.rotate(Math.sin(Math.min(t, T_APAGA) * Math.PI) * 0.17 * (1 - suave(T_APAGA - 2.5, T_APAGA, t)));
  poe(pendulo.haste); poe(pendulo.disco); poe(pendulo.miolo, { semSombra: true });
  g.restore();
  {
    const h = horaDoRelogio(t);
    g.save();
    g.translate(RELOGIO - cf, CHAO + 16 - 418);
    g.save(); g.rotate(h / 12 * Math.PI * 2); poe(pendulo.hora, { semSombra: true }); g.restore();
    g.save(); g.rotate((h % 1) * Math.PI * 2); poe(pendulo.minuto, { semSombra: true }); g.restore();
    poe(pendulo.eixo, { semSombra: true });
    g.restore();
  }

  desenhaSombras(lista, cx, 0.62);

  g.save();
  g.translate(-cf, 0);
  g.globalAlpha = acesa;
  for (const l of luzes) if (l.z > 0) feixes(l.jx - BRASEIRO[l.i] * 0.5, l.feixe, pose);   // onde o feixe toca o chão
  desenhaPoeiraPerto(pose, cf);
  g.restore();
  raiosDoQuadro(cx, cf, luzes, t);
  poeRaios(1);

  // plano dos bonecos, na frente; as varetas são anotadas para o porão
  g.save();
  g.translate(-cx, 0);
  anotaVaretas = [];
  for (const it of lista) { donoVareta = it.dono; it.des(); }
  const varetas = anotaVaretas;
  anotaVaretas = donoVareta = null;
  g.restore();
  poeRaios(0.16);

  g.drawImage(frente, Math.round(cx * P_FRENTE), 0, W, H, 0, 0, W, H);
  const a = 0.25 + 0.75 * acesa;
  quadro = { t, cx, cf, c, em, ests, varetas, acesa };
  // a luz de cada sala respira um pouco com o fogo do braseiro dela
  const luzesDoFiltro = luzes.map(l => ({ ...l, z: l.z * (0.96 + 0.08 * ((chama(t, l.i) - 0.8) / 0.2 - 0.5)) }));
  // à meia-noite, o rei dos ratos acende um vermelho que bate com ele (ratos.js); ele usa a luz da
  // janela mais distante, que ali já está apagada
  const rei = luzDoRei(t);
  if (rei && luzesDoFiltro[2] && luzesDoFiltro[2].z < 0.02) luzesDoFiltro[2] = { x: rei.x - cx, y: rei.y, z: rei.z, cor: rei.cor };
  return { amb: [0.47 * a, 0.43 * a, 0.56 * a], luzes: luzesDoFiltro };
}

// ---------- o tempo parado: o cinza ----------
// Com o mundo parado a cor some devagar, menos no mascarado. A máscara é a silhueta dele, menos o
// que fica na frente (as colunas e a tábua do palco). Depois do filtro, a imagem ganha por cima uma cópia em cinza com esse recorte vazado.
// O cinza é feito com o modo de mistura "saturation" do canvas, que funciona em todos os
// navegadores, ao contrário do ctx.filter.
const cinzaDoTempo = s => suave(0.1, 2.2, s) * (1 - suave(D_PARA - 0.32, D_PARA, s));
let mascaraCv = null, mascaraCtx, cinzaCv, cinzaCtx;
function canvasDoTamanho() { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }
function poeCinza(k, s, cam) {
  if (!mascaraCv) { [mascaraCv, mascaraCtx] = canvasDoTamanho(); [cinzaCv, cinzaCtx] = canvasDoTamanho(); }
  // a máscara: o mascarado como estava quando o tempo parou
  const g0 = g, em = estadoDaMorte(T_PARA);
  g = mascaraCtx; modoSombra = true;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  g.translate(-cam.cx, -cam.cy);
  desenhaMorte(morte, T_PARA, em.x, em);
  modoSombra = false;
  g.globalCompositeOperation = 'destination-out';
  g.drawImage(frente, Math.round(cam.cx * P_FRENTE), 0, W, H, 0, -cam.cy, W, H);
  g.globalCompositeOperation = 'source-over';
  // e, lá embaixo, o lenço vermelho da menina que segura o Próspero (porao.js)
  if (cabecaDaMenina && cam.cy > 0) {
    const L = titereiro(ID_MENINA).p;
    modoSombra = true;
    g.setTransform(cabecaDaMenina);
    for (const pc of L.lencoTras) poe(pc);
    g.globalCompositeOperation = 'destination-out'; poe(L.rosto);   // o rosto fica cinza
    g.globalCompositeOperation = 'source-over';
    poe(L.aba); poe(L.no);
    modoSombra = false;
  }
  g = g0;
  const c = drawingContext;
  // cópia sem saturação, um pouco mais escura e fria, com o recorte vazado
  cinzaCtx.globalCompositeOperation = 'copy';
  cinzaCtx.drawImage(c.canvas, 0, 0);
  cinzaCtx.globalCompositeOperation = 'saturation';
  cinzaCtx.fillStyle = '#808080'; cinzaCtx.fillRect(0, 0, W, H);
  cinzaCtx.globalCompositeOperation = 'multiply';
  cinzaCtx.fillStyle = 'rgb(214, 218, 228)'; cinzaCtx.fillRect(0, 0, W, H);
  cinzaCtx.globalCompositeOperation = 'destination-out';
  cinzaCtx.drawImage(mascaraCv, 0, 0);
  cinzaCtx.globalCompositeOperation = 'source-over';
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = k;
  c.drawImage(cinzaCv, 0, 0);
  c.restore();
}

// Deslocamento horizontal do braseiro de cada sala em relação ao vitral, em px.
const BRASEIRO = [-260, 230, -210, 250, -240, 220, 300];
// Força dos feixes por sala: o vidro branco é claro demais, e o vermelho da sala preta manda.
const FORCA_RAIO = [0.9, 0.85, 0.9, 0.85, 0.42, 0.85, 1.15];
// O braseiro atrás de cada vitral treme um pouco, como fogo.
function chama(t, i) {
  return 0.9 + 0.06 * Math.sin(t * 7.3 + i * 2.1) + 0.04 * Math.sin(t * 12.7 + i * 5.3);
}

// Raios volumétricos. A máscara é o vidro aceso de cada vitral, e tudo o que fica
// entre ele e a câmera (bonecos, varetas, colunas da frente) entra em preto. O shader
// FRAG_RAIOS espalha essa luz a partir do centro de cada vitral, então cada boneco
// que passa na frente da janela recorta um raio de sombra no ar.
function raiosDoQuadro(cx, cf, luzes, t) {
  const m = mascara.drawingContext;
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = 'source-over';
  m.globalAlpha = 1;
  m.fillStyle = '#000'; m.fillRect(0, 0, RW2, RH2);
  m.setTransform(RW2 / W, 0, 0, RH2 / H, 0, 0);
  for (const l of luzes) if (l.z > 0) m.drawImage(VIDROS[l.i], l.jx - cf - 100, 138);
  // onde o fogo está atrás do vidro, sai mais luz para o ar
  m.globalCompositeOperation = 'lighter';
  for (const l of luzes) if (l.fogo) m.drawImage(l.fogo, l.jx - cf - 100, 138);
  m.globalCompositeOperation = 'source-over';
  m.drawImage(sombraCv, -40, -24);           // a silhueta dos bonecos, sem o deslocamento da sombra
  m.drawImage(frente, Math.round(cx * P_FRENTE), 0, W, H, 0, 0, W, H);

  raiosG.background(0);
  raiosG.image(mascara, -RW2 / 2, -RH2 / 2, RW2, RH2);
  fxRaios.setUniform('uRes', [RW2, RH2]);
  fxRaios.setUniform('uTempo', t);
  fxRaios.setUniform('uCam', cx / W);
  for (let k = 0; k < 3; k++) {
    const l = luzes[k];
    fxRaios.setUniform('uL' + (k + 1), l && l.z > 0 ? [l.x / W, l.y / H, l.z * chama(t, l.i) * FORCA_RAIO[l.i]] : [0, 0, 0]);
    // o braseiro fica alto, atrás da janela, ora à direita ora à esquerda: os feixes descem inclinados
    fxRaios.setUniform('uS' + (k + 1), l ? [(l.x + BRASEIRO[l.i]) / W, (l.y - 700) / H] : [0, 0]);
  }
  raiosG.filter(fxRaios);
}

// A luz no ar entra na imagem antes do filtro principal, que ainda põe foco, grão e palidez.
// (No p5 2.3.4, um filtro do canvas 2D não aceita uma segunda textura: setUniform quebra em getTexture.)
// Os feixes vão atrás dos bonecos, para não lavar as cores deles; na frente, só um véu.
function poeRaios(alfa) {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'screen';
  g.globalAlpha = alfa;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(raiosG.elt, 0, 0, W, H);
  g.restore();
}

function desenhaPoeiraPerto(pose, cf) {
  g.save();
  g.globalCompositeOperation = 'screen';
  for (const d of poeira) {
    if (d.x < cf - 40 || d.x > cf + W + 40) continue;
    const x = d.x + Math.sin(pose * 0.03 + d.f) * 18;
    const y = 250 + ((d.y + pose * d.v) % 430);
    g.fillStyle = `rgba(${d.rgb}, ${0.2 + 0.3 * acaso(d.f, Math.floor(pose / 3))})`;
    g.fillRect(x, y, d.t, d.t);
  }
  g.restore();
}

// ---------- legendas: escritas a pena, em tinta de ouro, como num manuscrito ----------
// Cada legenda é escrita letra por letra, da esquerda para a direita, como por um copista: a letra
// pousa molhada, um pouco maior, com uma mancha de tinta que se espalha em volta e o brilho da tinta
// fresca, e seca no lugar. Escrita a frase, um brilho de vela corre pelas letras de ouro, como pela
// folha de ouro de uma iluminura (nas telas paradas da cortina ele volta de tempos em tempos). Na
// saída a tinta desbota para o sépia e some, da primeira à última letra, como num pergaminho
// raspado. Tudo depende só do tempo da legenda (tau), então o ?t= mostra sempre o mesmo quadro.
const AMARELO = '#f2cf4a', AMARELO_PALIDO = '#eee0a2';
const LEG_H = 170, LEG_Y = 74;            // altura do canvas da legenda e onde fica a 1ª linha nele
const SECA = 0.6;                         // quanto a tinta leva para secar
const BRILHO = { atraso: 0.3, passa: 1.0, largura: 0.11, volta: 7 };   // o brilho de vela no ouro
let legCv, legCtx;
const medidasLeg = new Map();

function criaLegendas() {
  legCv = document.createElement('canvas'); legCv.width = W; legCv.height = LEG_H;
  legCtx = legCv.getContext('2d');
}
function medeLinha(l) {
  const f = `${l.italico ? 'italic ' : ''}${l.tam}px Georgia, "Times New Roman", serif`;
  const chave = f + '|' + l.texto;
  let m = medidasLeg.get(chave);
  if (!m) {
    legCtx.font = f;
    const xs = [];
    for (let i = 0; i <= l.texto.length; i++) xs.push(legCtx.measureText(l.texto.slice(0, i)).width);
    m = { f, xs, larg: xs[l.texto.length] };
    medidasLeg.set(chave, m);
  }
  return m;
}

// Quanto o copista leva para escrever uma linha: frases longas um pouco mais, até 1,5 s.
const tempoDeEscrita = n => Math.min(1.5, 0.35 + 0.021 * n);

// Um trecho da legenda que fica rubro, letra por letra: { rubro: o trecho, em: [início, fim] em r }.
function tingeDe(frase, opc, r) {
  const ini = frase.indexOf(opc.rubro);
  return { ini, fim: ini + opc.rubro.length, u: limita((r - opc.em[0]) / (opc.em[1] - opc.em[0]), 0, 1) };
}
// a cor de uma letra do trecho: amarela, passando pelo laranja, até o rubro
function corTingida(tg, i) {
  const n = tg.fim - tg.ini, k = limita(tg.u * (n + 2.5) - (i - tg.ini), 0, 1);
  return [mistura(246, 222, k), mistura(212, 40, k * (2 - k)), mistura(58, 36, k)];
}
const rgbDe = hex => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
const SEPIA = [92, 60, 34], TINTA_FRESCA = [255, 240, 196], OURO_ACESO = [255, 248, 222];

// Quanto o brilho de vela está em cima da letra que fica em "p" (0 a 1 na frase), no instante tau.
// "tb" é quando ele começa a correr; com a legenda parada na tela (dur 0) ele volta de tempos em tempos.
function brilhoNoOuro(tau, tb, p, dur) {
  let u = tau - tb;
  if (u < 0) return 0;
  if (dur <= 0) u %= BRILHO.volta;
  const d = (u - BRILHO.passa * p) / BRILHO.largura;
  return Math.exp(-d * d);
}

// linhas: [{texto, tam, italico, palido, dy, tinge}]; y: centro da 1ª linha na tela.
// opc.escrita: já entra escrita (o título, que já estava na cortina antes do clique).
function legenda(linhas, y, tau, dur, sem, alfa = 1, opc = {}) {
  if (alfa <= 0.01 || tau < 0) return;
  const c = legCtx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, LEG_H);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.lineJoin = 'round';
  // as linhas são escritas uma depois da outra; o brilho corre depois da última
  const tempos = [];
  let fimDaEscrita = 0;
  for (const l of linhas) { tempos.push(fimDaEscrita); fimDaEscrita += tempoDeEscrita(l.texto.length) + 0.15; }
  const tb = opc.escrita ? -1e9 : fimDaEscrita + BRILHO.atraso;
  const letras = [], manchas = [];
  linhas.forEach((l, li) => {
    const m = medeLinha(l), n = l.texto.length, escreve = tempoDeEscrita(n);
    const x0 = W / 2 - m.larg / 2, yl = LEG_Y + (l.dy || 0);
    for (let i = 0; i < n; i++) {
      const ch = l.texto[i];
      if (ch === ' ') continue;
      const p = m.xs[i] / m.larg;                    // onde a letra está na linha, de 0 a 1
      const x = x0 + (m.xs[i] + m.xs[i + 1]) / 2;
      // a pena: quando esta letra é escrita, e quanto ela ainda está molhada
      const ti = tempos[li] + escreve * p + 0.03 * (acaso(sem, i, li + 5) - 0.5);
      const aparece = opc.escrita ? 1 : suave(ti, ti + 0.1, tau);
      if (aparece <= 0) continue;
      const molhada = opc.escrita ? 0 : 1 - suave(ti, ti + SECA, tau);
      const pousa = opc.escrita ? 0 : 1 - suave(ti, ti + 0.2, tau);
      // na saída a tinta desbota para o sépia e some, da primeira letra à última
      const s0 = dur - 0.85 + 0.45 * p, some = dur > 0 ? suave(s0, s0 + 0.3, tau) : 0;
      if (some >= 1) continue;
      const brilho = opc.escrita ? 0 : brilhoNoOuro(tau, tb, (li + p) / linhas.length, dur) * (l.palido ? 0.5 : 1) * (1 - some);
      const tingida = l.tinge && i >= l.tinge.ini && i < l.tinge.fim && l.tinge.u > 0;
      let cor = tingida ? corTingida(l.tinge, i) : rgbDe(l.palido ? AMARELO_PALIDO : AMARELO);
      cor = cor.map((v, k) => mistura(v, TINTA_FRESCA[k], 0.6 * molhada));
      cor = cor.map((v, k) => mistura(v, OURO_ACESO[k], 0.75 * brilho));
      cor = cor.map((v, k) => mistura(v, SEPIA[k], some));
      letras.push({
        f: m.f, lw: Math.max(3, l.tam * 0.15), x, y: yl, s: ch,
        cor: `rgb(${cor.map(Math.round).join(', ')})`, a: aparece * (1 - some * some), molhada, brilho,
        esc: 1 + 0.22 * pousa * pousa,
      });
      // a mancha de tinta que a pena deixa em volta da letra fresca e que a folha bebe
      if (molhada > 0.02) manchas.push({ x: x + (acaso(sem, i, 31) - 0.5) * 4, y: yl + (acaso(sem, i, 32) - 0.3) * l.tam * 0.25, r: l.tam * (0.34 + 0.3 * (1 - molhada)), a: molhada });
    }
  });
  // a mancha de tinta fica embaixo das letras
  for (const M of manchas) {
    const gd = c.createRadialGradient(M.x, M.y, 0, M.x, M.y, M.r);
    gd.addColorStop(0, `rgba(26, 12, 6, ${(0.55 * M.a).toFixed(3)})`);
    gd.addColorStop(0.6, `rgba(40, 20, 8, ${(0.3 * M.a).toFixed(3)})`);
    gd.addColorStop(1, 'rgba(40, 20, 8, 0)');
    c.fillStyle = gd; c.fillRect(M.x - M.r, M.y - M.r, 2 * M.r, 2 * M.r);
  }
  const desenha = (L, fn) => {
    c.save(); c.translate(L.x, L.y); if (L.esc !== 1) c.scale(L.esc, L.esc);
    c.globalAlpha = L.a; c.font = L.f; fn(); c.restore();
  };
  // primeiro o contorno de tinta escura de todas as letras, depois o ouro, para um não comer o outro
  c.strokeStyle = 'rgba(20, 9, 6, 0.9)';
  c.shadowColor = 'rgba(0, 0, 0, 0.75)'; c.shadowBlur = 8; c.shadowOffsetY = 2;
  for (const L of letras) desenha(L, () => { c.lineWidth = L.lw; c.strokeText(L.s, 0, 0); });
  c.shadowOffsetY = 0;
  for (const L of letras) desenha(L, () => {
    // a tinta fresca e o ouro aceso pelo brilho de vela soltam um halo quente
    const halo = Math.max(L.molhada, L.brilho);
    if (halo > 0.01) { c.shadowColor = `rgba(255, 196, 96, ${(0.85 * halo).toFixed(3)})`; c.shadowBlur = 14 * halo; }
    else { c.shadowColor = 'rgba(0, 0, 0, 0)'; c.shadowBlur = 0; }
    c.fillStyle = L.cor; c.fillText(L.s, 0, 0);
  });
  c.shadowColor = 'rgba(0, 0, 0, 0)'; c.shadowBlur = 0;

  const gm = drawingContext;
  gm.save();
  gm.setTransform(1, 0, 0, 1, 0, 0);
  gm.globalAlpha = alfa;
  gm.drawImage(legCv, 0, Math.round(y - LEG_Y));
  gm.restore();
}

function mousePressed() {
  if (tFixo !== null) return;
  if (estado !== 'filme') comeca();
}

// Atalhos de revisão: espaço pausa, as setas andam 5 segundos, R recomeça.
// No p5 2.x as constantes de tecla são textos ('ArrowRight'), então a comparação é com "key".
function keyPressed() {
  // L liga e desliga as legendas e F põe e tira a tela cheia, em qualquer momento
  if (key === 'l' || key === 'L') { semLegendas = !semLegendas; return false; }
  if (key === 'f' || key === 'F') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});   // num iframe sem permissão, não faz nada
    return false;
  }
  const dir = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
  if (tFixo !== null) {
    tFixo = limita(tFixo + dir, 0, FIM - 0.1);
    return;
  }
  if (estado !== 'filme') { if (key === ' ' || key === 'Enter') comeca(); return false; }
  if (key === ' ') {
    if (pausado) tBase += millis() - tPausa; else tPausa = millis();
    pausado = !pausado;
    if (ac) pausado ? ac.suspend() : ac.resume();
  }
  if (dir) {
    tBase -= dir * 5000;
    if (tempoAtual() < 0) tBase = pausado ? tPausa : millis();
    buscaSom(tempoAtual());
  }
  if (key === 'r' || key === 'R') comeca();
}

// ---------- shader de filtro: luz dos vitrais, foco curto, brilho, grão ----------

const FRAG = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D tex0;
uniform vec2 uRes;
uniform float uPose;
uniform float uPalidez;
uniform float uGolpe;
uniform float uFade;
uniform vec3 uAmb;
uniform vec2 uFoco;       // altura da faixa nítida e força do desfoque
uniform vec3 uL1;
uniform vec3 uL2;
uniform vec3 uL3;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;

// acaso sem repetição: a versão antiga se repetia a cada ~5 linhas e riscava o céu escuro
float acaso(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = vTexCoord;
  vec2 px = 1.0 / uRes;

  // foco curto: só a faixa dos bonecos fica nítida, como numa maquete fotografada de perto
  float desfoque = smoothstep(0.17, 0.55, abs(uv.y - uFoco.x)) * 7.0 * uFoco.y;
  vec3 cor = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float a = fi * 2.39996;
    float d = sqrt((fi + 0.5) / 12.0);
    cor += texture2D(tex0, uv + vec2(cos(a), sin(a)) * d * desfoque * px).rgb;
  }
  cor /= 12.0;

  // brilho que vaza do vidro aceso
  vec3 brilho = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float a = fi * 2.39996 + 1.0;
    float d = sqrt((fi + 0.5) / 16.0);
    vec3 s = texture2D(tex0, uv + vec2(cos(a), sin(a)) * d * 36.0 * px).rgb;
    brilho += max(s - 0.80, 0.0);
  }
  cor += brilho / 16.0 * 4.0;

  // cada sala é iluminada pelo seu vitral: a luz tem a cor do vidro e cai com a distância
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  float d1 = length((uv - uL1.xy) * asp);
  float d2 = length((uv - uL2.xy) * asp);
  float d3 = length((uv - uL3.xy) * asp);
  vec3 luz = uAmb
    + uC1 * uL1.z / (1.0 + d1 * d1 * 6.0)
    + uC2 * uL2.z / (1.0 + d2 * d2 * 6.0)
    + uC3 * uL3.z / (1.0 + d3 * d3 * 6.0);
  cor *= luz;
  // o vidro aceso irradia um halo da sua cor
  cor += uC1 * uL1.z * exp(-d1 * d1 * 26.0) * 0.26;
  cor += uC2 * uL2.z * exp(-d2 * d2 * 26.0) * 0.26;
  cor += uC3 * uL3.z * exp(-d3 * d3 * 26.0) * 0.26;

  // nas badaladas todos empalidecem
  float lum = dot(cor, vec3(0.299, 0.587, 0.114));
  cor = mix(cor, vec3(lum) * vec3(0.90, 0.97, 1.08), uPalidez * 0.62);
  cor *= 1.0 - uGolpe * 0.22;

  // variação de exposição e grão, 12 vezes por segundo
  cor *= 1.0 + (acaso(vec2(uPose, 7.0)) - 0.5) * 0.025;
  cor += (acaso(uv * uRes + uPose * 17.0) - 0.5) * 0.05;

  vec2 c = uv - 0.5;
  cor *= 1.0 - dot(c, c) * 1.2;
  gl_FragColor = vec4(clamp(cor, 0.0, 1.0) * uFade, 1.0);
}`;

// ---------- shader dos raios volumétricos (meia resolução) ----------
// Espalhamento de luz em espaço de tela: para cada pixel, anda do centro do vitral até ele,
// somando o vidro aceso que encontra na máscara. Onde um boneco tapa o vidro, a soma cai,
// e aparece um raio de sombra. A luz perde força com a distância, desce mais do que sobe
// (o braseiro está atrás e o chão está na frente) e atravessa uma névoa que se move devagar.
const FRAG_RAIOS = `
precision highp float;
varying vec2 vTexCoord;
uniform sampler2D tex0;
uniform vec2 uRes;
uniform float uTempo;
uniform float uCam;
uniform vec3 uL1;
uniform vec3 uL2;
uniform vec3 uL3;

float acaso(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(acaso(i), acaso(i + vec2(1.0, 0.0)), u.x),
             mix(acaso(i + vec2(0.0, 1.0)), acaso(i + vec2(1.0, 1.0)), u.x), u.y);
}
float nevoa(vec2 p) {
  return 0.5 * ruido(p) + 0.3 * ruido(p * 2.03 + 3.7) + 0.2 * ruido(p * 4.11 + 1.3);
}

uniform vec2 uS1;
uniform vec2 uS2;
uniform vec2 uS3;

const int N = 56;
const float ALCANCE = 0.62;   // quanto do caminho até o braseiro o ar enxerga: o comprimento dos feixes

// L: centro do vitral (uv) e força; S: o braseiro, acima e atrás da janela.
// Um ponto do ar está aceso se, olhando na direção do braseiro, há vidro no caminho:
// a janela funciona como molde, e os feixes saem com a forma dos vidros e do chumbo.
vec3 raios(vec2 uv, vec3 L, vec2 S, float salto) {
  if (L.z <= 0.001) return vec3(0.0);
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  float dist = length((uv - L.xy) * asp);
  if (dist > 1.6) return vec3(0.0);
  vec2 passo = (S - uv) * (ALCANCE / float(N));
  vec2 p = uv + passo * salto;
  vec3 soma = vec3(0.0);
  for (int i = 0; i < N; i++) {
    // só o vidro desta janela acende o feixe
    float perto = 1.0 - smoothstep(0.24, 0.3, length((p - L.xy) * asp));
    soma += texture2D(tex0, p).rgb * perto;
    p += passo;
  }
  soma *= 2.6 / float(N);
  float cai = exp(-dist * 1.25);
  float dentro = mix(0.4, 1.0, smoothstep(0.06, 0.26, dist));
  // estrias: o vidro antigo é irregular, então a luz sai em fios que abrem a partir do braseiro
  vec2 rel = (uv - S) * asp;
  float ang = atan(rel.x, rel.y);
  float estria = 0.6 * ruido(vec2(ang * 95.0, uTempo * 0.16 + L.x * 7.0)) + 0.4 * ruido(vec2(ang * 240.0 + 3.1, uTempo * 0.23));
  estria = mix(0.45, 1.35, estria);
  return soma * cai * dentro * estria * L.z;
}

void main() {
  vec2 uv = vTexCoord;
  float salto = acaso(uv * uRes);
  vec3 luz = raios(uv, uL1, uS1, salto) + raios(uv, uL2, uS2, salto) + raios(uv, uL3, uS3, salto);
  // a névoa anda com a cena (uCam) e sobe devagar, como fumaça dos braseiros
  vec2 q = vec2((uv.x + uCam) * 2.6 * uRes.x / uRes.y, uv.y * 2.2) + vec2(uTempo * 0.035, uTempo * 0.05);
  float n = nevoa(q);
  luz *= mix(0.35, 1.45, n);
  // a luz satura devagar em vez de estourar no branco
  luz = 1.0 - exp(-luz * 2.0);
  gl_FragColor = vec4(luz * 0.92, 1.0);
}`;
