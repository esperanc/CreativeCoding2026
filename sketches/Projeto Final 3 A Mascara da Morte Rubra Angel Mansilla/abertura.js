// abertura.js: o começo do filme, do lado de fora (fora.js).
//
// No pé do rochedo, embaixo do castelo, há uma pilha de corpos enrolados em lençóis. A menina do
// lenço vermelho atravessa a vila empurrando um carrinho de mão com o corpo do pai, despeja o corpo
// na pilha e chora. Depois arranca do pescoço a cruz de madeira, ergue a cruz para o castelo, quebra
// ao meio e joga os pedaços na pilha: renega a religião, que não salvou ninguém. Olha uma vez para o
// castelo e entra sozinha, chorando, por uma fenda na pedra; lá dentro, é ela quem segura o Próspero
// no porão (porao.js). Quando ela some, a cruz que ela quebrou se refaz no ar e fica de cabeça para
// baixo, preta; só então as manchas da peste nos lençóis sangram, incham e viram ratos, que descem a
// pilha, sobem o rochedo em fila e entram pela boca de esgoto no pé da muralha.
// Tudo aqui é escrito no tempo de reprodução "r": a cena de fora vai de 0 a FORA.

const PILHA = { x0: -240, y0: 2250, x1: 900, y1: 2700 };   // a camada da pilha, em resolução alta
const PE_ROCHA = { x0: -1000, y0: 1500, x1: 1700, y1: 2780 };   // o pé do rochedo, em resolução cheia
const FENDA = [[604, 2618], [612, 2556], [620, 2490], [630, 2434], [642, 2388], [652, 2368], [661, 2392], [669, 2442], [677, 2502], [685, 2562], [694, 2618]];
const TOCHA = { x: 770, y: 2356 };
const CHAO_MENINA = VILA_Y + 44;          // os pés da menina (fundura 1, como em criaFora)
const EIXO = { x: 40, y: CHAO_MENINA - 30 };   // o eixo da roda do carrinho, parado na pilha
const X0_MENINA = -2700;

// O roteiro da menina, em segundos.
const AB = {
  para: 23.5, xPara: -260,                          // chega empurrando o carrinho
  ergue: [24.2, 25.2], escorrega: [24.95, 25.6], pousa: 26.0, baixa: [25.9, 26.5],
  larga: [26.5, 26.8], vai: [26.7, 27.7], xPai: -40,
  chora: [27.7, 29.7],                              // chora sobre o pai, as lágrimas escorrendo
  pega: [29.8, 30.15], olha: [30.4, 31.2], ergueCruz: [31.3, 32.1], desce: [32.6, 33.0],
  quebra: 33.25, prepara: [34.0, 34.35], joga: [34.35, 34.45],
  pousaTopo: 34.9, pousaPe: 35.12,
  olhos: [34.75, 37.3],                             // cobre os olhos com a mão e chora
  castelo: [37.5, 38.1],                            // ergue os olhos para o castelo
  fenda: [38.2, 42.0],                              // e vai sozinha até a fenda, onde some
  chorando: [38.3, 42.4],                           // andando com a mão nos olhos, chorando, até sumir
  treme: 42.1, sobeCruz: [42.3, 42.85], junta: 42.95, // quando ela some, a cruz se refaz no ar
  vira: [43.15, 43.8],                              // e gira até ficar de cabeça para baixo, preta
  pulsa: 44.0, nasce: 45.8,                         // só então as manchas sangram, incham e rasgam
};
// onde o corpo do pai fica na pilha e onde caem os pedaços da cruz
const POUSO_PAI = { x: 150, y: 2566, a: 0.13 };
const POUSO_CRUZ = [{ x: 236, y: 2500, a: 0.62 }, { x: 300, y: 2490, a: -1.28 }];

// ---------- a pilha, a tocha e a fenda (uma camada pintada uma vez) ----------

// Um corpo enrolado no lençol, como mortalha() em fora.js, mas a mancha fica de fora: ela é
// desenhada a cada quadro, porque pulsa e vira rato. Devolve a mancha no espaço do mundo.
function mortalhaDaPilha(L, x, y, comp, r, ang = 0, linho = '#7d735e', vira = false) {
  const [mx, my] = corpoEnrolado(L, x, y, comp, r, ang, linho, vira);
  const raio = 14 + r() * 8;
  return { x: mx, y: my, raio, pc: peca(mancha(0, 0, raio, r), '#7a1919', r, 0.6, 5) };
}

function criaPilha() {
  const r = gerador(5151), L = [], fontes = [];
  // o monte de terra embaixo
  L.push([peca([[-110, 2622], [-70, 2590], [40, 2572], [300, 2566], [520, 2574], [600, 2596], [640, 2622]], '#1b181e', r, 1, 14), { forte: true }]);
  // de cima para baixo: os de baixo, mais na frente, cobrem a beira dos de cima
  const corpos = [
    [300, 2466, 190, -0.18], [270, 2506, 210, 0.04], [118, 2524, 150, -0.5], [448, 2528, 130, 0.62],
    [182, 2552, 232, -0.12], [362, 2548, 222, 0.16],
    [92, 2594, 240, 0.04], [300, 2597, 250, -0.03], [482, 2592, 170, 0.1],
  ];
  corpos.forEach(([x, y, comp, ang], k) => {
    const linho = ['#7b7260', '#716a58', '#837a66'][k % 3];
    const m = mortalhaDaPilha(L, x, y, comp, r, ang, linho, [1, 3, 6, 8].includes(k));
    // o eixo do corpo e a cor do pano, para o calombo que rasteja por baixo (a camada escurece 0,82)
    Object.assign(m, { ox: x, oy: y, ang, comp, linho: escurecido(linho, 0.82) });
    fontes.push(m);
    // um pé de fora, num dos de baixo; uma mão pendurada, no que escorrega
    if (k === 7) for (const dy of [-12, 8]) L.push([peca(elipse(x + comp / 2 + 10, y + dy, 11, 6.5, 10), cor([30, 22, 56]), r, 0.4, 4), {}]);
    if (k === 2) L.push([peca(gira(membro(46, 13, 10), 0.3, x - 64, y + 18), cor([32, 20, 54]), r, 0.4, 5), {}]);
  });
  // a fenda na pedra, à direita da pilha, com a borda clara de onde a lua bate
  L.push([peca(FENDA.map(([x, y]) => [x + (x < 652 ? -9 : 9), y + (y < 2400 ? -10 : 0)]), '#3c4358', r, 0.8, 8), { forte: true }]);
  L.push([peca(FENDA, '#050408', r, 0.5, 6), { semSombra: true, liso: true }]);
  // a tocha que os coveiros fincaram ao lado
  L.push([peca(traco(TOCHA.x + 8, VILA_Y + 14, TOCHA.x, TOCHA.y + 14, 13), '#2c2018', r, 0.5, 10), { forte: true }]);
  L.push([peca(ret(TOCHA.x - 11, TOCHA.y + 2, 22, 22), '#1d1511', r, 0.6, 6), {}]);
  // resolução 1.8: o último plano (fim.js) começa perto da cruz, em escala 1.5
  return { camada: mipmaps(pintaCamada(L, PILHA, 1.8, 'blur(0.6px) brightness(0.82) saturate(0.9)'), 1.8), fontes };
}

// ---------- o carrinho de mão e o corpo do pai ----------

// Origem no eixo da roda; o tabuleiro vai para trás (-x) e os varais acabam onde a menina segura.
function criaCarrinho() {
  const r = gerador(7373), mad = [26, 30, 22], madC = [28, 26, 28];
  const raios = [];
  for (let k = 0; k < 6; k++) raios.push(peca(traco(0, 0, Math.cos(k * Math.PI / 3) * 24, Math.sin(k * Math.PI / 3) * 24, 5), cor(mad, -4), r, 0.3, 6));
  return {
    roda: peca(elipse(0, 0, 30, 30, 22), cor(mad, -6), r, 0.5, 6),
    miolo: peca(elipse(0, 0, 22, 22, 20), '#120e14', r, 0.4, 6),
    raios,
    cubo: peca(elipse(0, 0, 5.5, 5.5, 10), cor(madC, -4), r, 0.3, 4),
    caixa: peca([[-216, -62], [-38, -62], [16, -36], [-6, -14], [-196, -16]], cor(madC, -4), r, 0.8, 10),
    tabuas: [-150, -96, -46].map(x => peca(ret(x, -60, 3, 44), cor(madC, -12), r, 0.3, 8)),
    borda: peca(ret(-218, -66, 182, 7), cor(mad, 2), r, 0.4, 10),
    varal: [peca(traco(-6, -26, -278, -58, 8), cor(mad, -8), r, 0.4, 10), peca(traco(-2, -20, -280, -50, 9), cor(mad, 0), r, 0.4, 10)],
    pe: [peca(traco(-170, -16, -178, 30, 8), cor(mad, -8), r, 0.3, 8), peca(traco(-160, -16, -164, 30, 8), cor(mad, -2), r, 0.3, 8)],
  };
}
// Onde a menina segura os dois varais (o de trás e o da frente), no espaço do carrinho.
const PUNHOS_VARAL = [[-266, -56], [-270, -49]];

// O pai: o mesmo lençol da pilha, mais curto, com os pés de fora.
function criaPai() {
  const r = gerador(7474), L = [];
  const mancha = mortalhaDaPilha(L, 0, 0, 196, r, 0, '#857c68');
  Object.assign(mancha, { ox: 0, oy: 0, ang: 0, comp: 196, linho: '#857c68' });
  for (const dy of [-11, 9]) L.push([peca(elipse(108, dy, 11, 6.5, 10), cor([30, 24, 60]), r, 0.4, 4), {}]);
  return { pecas: L, mancha };
}
function escurecido(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${Math.round((n >> 16) * k)}, ${Math.round(((n >> 8) & 255) * k)}, ${Math.round((n & 255) * k)})`;
}

// O carrinho num instante: eixo, quanto os varais estão erguidos (b, em volta do eixo) e o giro da roda.
function carrinhoEm(r) {
  const anda = r < AB.para;
  const x = (anda ? xEmpurrando(r) : AB.xPara) + 300;
  let b = 0.12 + 0.015 * Math.sin(r * 5.4 + 1);
  b = mistura(b, 0, suave(AB.para - 0.1, AB.para + 0.5, r));
  b = mistura(b, 0.55, suave(AB.ergue[0], AB.ergue[1], r));
  b = mistura(b, 0, suave(AB.baixa[0], AB.baixa[1], r));
  // a roda pula de leve nas pedras da rua
  const y = EIXO.y - (anda ? 1.6 * Math.abs(Math.sin(r * 3.1)) : 0) + 2.5 * Math.exp(-(((r - AB.baixa[1] - 0.04) * 30) ** 2));
  return { x, y, b, giro: (x - (X0_MENINA + 300)) / 30 };
}
const noCarrinho = (C, [px, py]) => {
  const c = Math.cos(C.b), s = Math.sin(C.b);
  return { x: C.x + px * c - py * s, y: C.y + px * s + py * c };
};

function desenhaCarrinho(C) {
  const K = exterior.abertura.carrinho;
  g.save();
  g.translate(C.x, C.y);
  g.save(); g.rotate(C.b);
  poe(K.varal[0]);
  for (const pc of K.pe) poe(pc);
  g.restore();
  g.save(); g.rotate(C.giro); poe(K.roda); poe(K.miolo, { semSombra: true }); for (const pc of K.raios) poe(pc); poe(K.cubo); g.restore();
  g.rotate(C.b);
  poe(K.caixa, { forte: true });
  for (const pc of K.tabuas) poe(pc, { semSombra: true, liso: true });
  poe(K.borda);
  poe(K.varal[1]);
  g.restore();
}

// O corpo do pai: no carrinho, escorregando pela frente, no ar e na pilha. Devolve a pose no mundo.
function poseDoPai(r) {
  if (r < AB.escorrega[1]) {
    const C = carrinhoEm(r), u = limita((r - AB.escorrega[0]) / (AB.escorrega[1] - AB.escorrega[0]), 0, 1) ** 2;
    const P = noCarrinho(C, [-112 + 170 * u, -80]);
    return { x: P.x, y: P.y, a: C.b + 0.5 * suave(0.5, 1, u), noCarrinho: u < 0.35 };
  }
  const A = poseDoPai(AB.escorrega[1] - 1e-4), u = limita((r - AB.escorrega[1]) / (AB.pousa - AB.escorrega[1]), 0, 1);
  const quica = r > AB.pousa ? -4 * Math.exp(-(r - AB.pousa) * 9) * Math.abs(Math.sin((r - AB.pousa) * 14)) : 0;
  return {
    x: mistura(A.x, POUSO_PAI.x, u),
    y: mistura(A.y, POUSO_PAI.y, u * u) + quica,
    a: mistura(A.a, POUSO_PAI.a, suave(0, 1, u)),
  };
}
function desenhaPai(P, r) {
  const pai = exterior.abertura.pai;
  g.save(); g.translate(P.x, P.y); g.rotate(P.a);
  for (const [pc, o] of pai.pecas) poe(pc, o);
  desenhaMancha(pai.mancha, 0, r);
  g.restore();
}

// ---------- a menina ----------

// Empurrando o carrinho: anda sempre no mesmo passo e freia no último segundo e meio.
function xEmpurrando(r) {
  const v = (AB.xPara - X0_MENINA) / (AB.para - 0.75);
  if (r < AB.para - 1.5) return X0_MENINA + v * r;
  const tau = Math.min(r, AB.para) - (AB.para - 1.5);
  return X0_MENINA + v * (AB.para - 1.5) + v * (tau - tau * tau / 3);
}
// a ida até a fenda: sai do lugar e acelera, sem frear (ela some na pedra)
const partida = u => (u < 0.25 ? 2 * u * u : u - 0.125) / 0.875;
function xDaMenina(r) {
  if (r < AB.para) return xEmpurrando(r);
  if (r >= AB.fenda[0]) return mistura(AB.xPai, 712, partida(limita((r - AB.fenda[0]) / (AB.fenda[1] - AB.fenda[0]), 0, 1)));
  // segurando os varais, ela anda junto com eles
  const C = carrinhoEm(Math.min(r, AB.larga[0])), x = noCarrinho(C, PUNHOS_VARAL[1]).x - 38;
  return mistura(x, AB.xPai, suave(AB.vai[0], AB.vai[1], r));
}
// Onde ficam o rosto e o peito dela (aproximado, como em desenhaFigura), para as mãos irem até lá.
function corpoDaMenina(f, est) {
  const sf = f.s, bal = est.inclina ?? 0, T = { x: est.x, y: f.y - 8 + (est.dy ?? 0) - 165 * sf };
  const em = d => ({ x: T.x + d * sf * Math.sin(bal), y: T.y - d * sf * Math.cos(bal) });
  return { rosto: em(100), peito: em(46), ombro: em(70) };
}
// soluços: trancos curtos do corpo (o som usa os mesmos tempos)
const SOLUCOS = [28.0, 28.45, 28.95, 29.35, 35.45, 35.95, 36.5, 36.95, 38.8, 39.35, 39.95, 40.5, 41.05];
function soluco(r) {
  let s = 0;
  for (const tb of SOLUCOS) { const u = r - tb; if (u > 0 && u < 0.5) s += Math.exp(-u * 7) * Math.sin(u * 44); }
  return s;
}
// um tremor de mão: o braço erguido, segurando a cruz para o castelo
const tremor = (r, k) => 1.6 * Math.sin(r * 57 + k) + 0.8 * Math.sin(r * 91 + 2 * k);

function estadoDaMenina(a, r) {
  const f = a.f, sf = f.s;
  const est = { animo: 0.1, baixos: 1, x: xDaMenina(r), olha: 0.6, cabeca: 0, inclina: 0.02, dy: 0, cruz: 'peito', queda: 0 };
  const C = carrinhoEm(Math.min(r, AB.larga[1]));
  const varais = PUNHOS_VARAL.map(p => noCarrinho(C, p));
  if (r < AB.para) {
    // empurrando: inclinada para a frente, cabeça baixa; aos 18 s o homem do lado cai e ela se assusta
    est.andando = true;
    est.inclina = 0.14;
    est.cabeca = 0.14 - 0.3 * Math.sin(Math.PI * limita((r - 18.0) / 0.7, 0, 1));
    est.dy = -7 * Math.sin(Math.PI * limita((r - 18.0) / 0.35, 0, 1));
    est.olha = 0.6 + 0.3 * Math.sin(Math.PI * limita((r - 18.0) / 1.6, 0, 1));
  } else {
    est.inclina = mistura(0.14, 0.05, suave(AB.para, AB.para + 0.6, r));
    est.cabeca = mistura(0.14, -0.08, suave(AB.ergue[0], AB.ergue[1], r)) + 0.22 * suave(AB.escorrega[1], AB.pousa, r);
  }
  // as mãos nos varais até ela largar o carrinho
  const nosVarais = 1 - suave(AB.larga[0], AB.larga[1], r);
  est.maos = [{ ...varais[0], w: nosVarais }, { ...varais[1], w: nosVarais }];
  if (r >= AB.vai[0] && r < AB.vai[1]) est.andando = true;

  const corpo = () => corpoDaMenina(f, est);
  // chorando sobre o pai, com as duas mãos no peito, em cima da cruz; o rosto fica de fora, para as
  // lágrimas aparecerem (rostoDeChoro)
  const segura = suave(AB.chora[0] + 0.05, AB.chora[0] + 0.5, r);
  const naCruz = () => { const { peito } = corpo(); return [{ x: peito.x - 4 * sf, y: peito.y + 16 * sf }, { x: peito.x + 4 * sf, y: peito.y + 6 * sf }]; };
  const largaACruz = segura * (1 - suave(AB.pega[0], AB.pega[0] + 0.4, r));   // a mão de trás solta para a outra pegar
  if (r >= AB.chora[0] - 0.2) {
    const so = soluco(r);
    est.cabeca = mistura(est.cabeca, 0.3, suave(AB.chora[0], AB.chora[0] + 0.3, r));
    est.inclina = mistura(est.inclina, 0.1, suave(AB.chora[0], AB.chora[0] + 0.4, r)) + 0.03 * so;
    est.dy += 2.6 * so;
    const [A, B] = naCruz();
    if (segura > 0) est.maos = [{ ...A, w: largaACruz }, { ...B, w: segura }];
  }
  if (r >= AB.chora[0] && r < AB.fenda[1]) est.rosto = ol => rostoDeChoro(r, ol);
  // a cruz: pega no peito, arranca, olha, ergue para o castelo, desce, quebra
  if (r >= AB.pega[0]) {
    est.cabeca = mistura(est.cabeca, 0.24, suave(AB.pega[0], AB.pega[1], r));
    est.inclina = mistura(est.inclina, 0.04, suave(AB.pega[0], AB.pega[1], r));
    const { rosto, peito } = corpo();
    const arranca = suave(AB.pega[1], AB.pega[1] + 0.14, r);
    let M = { x: peito.x + 4 * sf + 22 * arranca, y: peito.y + 6 * sf + 8 * arranca };
    M = lerpP(M, { x: rosto.x + 36 * sf, y: rosto.y + 22 * sf }, suave(AB.olha[0], AB.olha[1], r));
    est.cabeca = mistura(est.cabeca, 0.12, suave(AB.olha[0], AB.olha[1], r));
    const ergue = suave(AB.ergueCruz[0], AB.ergueCruz[1], r);
    M = lerpP(M, { x: est.x + 52 * sf + tremor(r, 1) * ergue, y: f.y - 318 * sf + tremor(r, 2) * ergue }, ergue);
    est.cabeca = mistura(est.cabeca, -0.36, ergue);
    est.inclina = mistura(est.inclina, -0.05, ergue);
    // desce e a outra mão vem segurar; força e quebra
    const desce = suave(AB.desce[0], AB.desce[1], r), forca = suave(AB.desce[1], AB.quebra, r), estala = suave(AB.quebra, AB.quebra + 0.12, r);
    const junto = { x: peito.x + 26 * sf, y: peito.y + 10 * sf + 3 * forca };
    M = lerpP(M, junto, desce);
    est.cabeca = mistura(est.cabeca, 0.2, desce);
    let M0 = lerpP(naCruz()[0], { x: junto.x - 7 * sf, y: junto.y + 3 * sf }, desce);
    M = lerpP(M, { x: peito.x + 52 * sf, y: peito.y + 22 * sf }, estala);
    M0 = lerpP(M0, { x: peito.x + 2 * sf, y: peito.y + 26 * sf }, estala);
    est.dy += -3 * Math.exp(-(((r - AB.quebra - 0.05) * 14) ** 2));
    est.cabeca += 0.1 * estala;
    // e joga os dois pedaços na pilha
    const prep = suave(AB.prepara[0], AB.prepara[1], r), joga = suave(AB.joga[0], AB.joga[1], r);
    M = lerpP(lerpP(M, { x: est.x - 4 * sf, y: peito.y - 58 * sf }, prep), { x: est.x + 86 * sf, y: peito.y - 18 * sf }, joga);
    M0 = lerpP(lerpP(M0, { x: est.x - 18 * sf, y: peito.y - 46 * sf }, prep), { x: est.x + 80 * sf, y: peito.y - 30 * sf }, joga);
    est.inclina = mistura(mistura(est.inclina, -0.09, prep), 0.13, joga);
    est.inclina = mistura(est.inclina, 0.04, suave(AB.joga[1] + 0.1, AB.joga[1] + 0.6, r));
    const solta = 1 - suave(AB.joga[1] + 0.12, AB.joga[1] + 0.6, r);
    const w1 = Math.max(suave(AB.pega[0], AB.pega[0] + 0.3, r), segura) * solta, w0 = Math.max(desce, largaACruz) * solta;
    est.maos = [{ ...M0, w: w0 }, { ...M, w: w1 }];
    est.cruz = r < AB.pega[1] ? 'peito' : r < AB.quebra ? 'mao' : r < AB.joga[1] ? 'partida' : 'nada';
    est.cruzEscala = mistura(0.8, CRUZ_MAO, suave(AB.pega[1], AB.olha[1], r));
    est.alvosDaCruz = [M0, M];
  }
  // depois de jogar a cruz, cobre os olhos com a mão e chora; a outra mão aperta o peito, onde a
  // cruz ficava. Olha uma vez para o castelo e vai até a fenda do mesmo jeito, chorando.
  if (r >= AB.olhos[0]) {
    const cobre = Math.max(suave(AB.olhos[0], AB.olhos[0] + 0.5, r) * (1 - suave(AB.olhos[1] - 0.35, AB.olhos[1], r)),
      suave(AB.chorando[0], AB.chorando[0] + 0.45, r) * (1 - suave(AB.chorando[1] - 0.4, AB.chorando[1], r)));
    const so = soluco(r);
    est.cabeca = mistura(est.cabeca, 0.3, cobre);
    est.inclina = mistura(est.inclina, 0.12, cobre) + 0.03 * so;
    est.dy += 2.6 * so;
    est.maoNoRosto = { i: 1, x: 13.5, y: -3.2, w: cobre, choro: true };
    const { peito } = corpo(), m0 = est.maos[0];
    est.maos = [{ ...lerpP(m0, { x: peito.x + 6 * sf, y: peito.y + 8 * sf }, cobre), w: Math.max(m0.w, 0.9 * cobre) }, est.maos[1]];
  }
  // ergue os olhos para o castelo, uma vez só
  if (r >= AB.castelo[0]) {
    const o = suave(AB.castelo[0], AB.castelo[1], r);
    est.cabeca = mistura(est.cabeca, -0.3, o);
    est.inclina = mistura(est.inclina, -0.02, o);
  }
  // e vai sozinha até a fenda, de cabeça baixa e soluçando: entra na pedra (sobe e diminui) e
  // escurece. A cruz e os ratos só vêm depois que ela some, e ela nunca os vê.
  if (r >= AB.fenda[0]) {
    est.andando = true;
    const so = soluco(r);
    est.inclina = mistura(est.inclina, 0.12, suave(AB.fenda[0], AB.fenda[0] + 0.6, r)) + 0.03 * so;
    est.cabeca = mistura(est.cabeca, mistura(0.04, 0.26, suave(AB.chorando[0], AB.chorando[0] + 0.5, r)), suave(AB.fenda[0], AB.fenda[0] + 0.7, r));
    const dentro = suave(600, 712, est.x);
    est.dy -= 26 * dentro;
    est.escala = 1 - 0.16 * dentro;
    est.luz = 1 - 0.78 * suave(626, 700, est.x);
    est.naFenda = est.x >= 646;
  }
  return est;
}
const lerpP = (A, B, u) => ({ x: mistura(A.x, B.x, u), y: mistura(A.y, B.y, u) });

// ---------- o choro no rosto ----------

// Tudo aqui é desenhado no espaço do rosto, por cima da máscara de camponês (olhos em (±6, −3),
// boca em (0, 10)). O rosto anda 6,5·ol para o lado em que ela olha, e a cabeça (16,5 × 22)
// estreita 10%·|ol|. A câmera chega perto dela (CAM_FORA) para as lágrimas aparecerem.
// [quando começa a brotar, olho (−1 ou 1), quanto leva para descer, sai de baixo da mão]
const LAGRIMAS = [
  [28.3, 1, 1.1], [28.6, -1, 1.2], [29.05, 1, 0.95], [29.4, -1, 1.05], [29.75, 1, 1.0], [30.15, -1, 1.05],
  [30.55, 1, 0.9], [30.95, -1, 1.0], [31.4, 1, 0.85], [31.85, -1, 0.9], [32.5, 1, 0.85],
  [35.6, 1, 0.8, 1], [35.85, -1, 0.85, 1], [36.2, 1, 0.75, 1], [36.5, -1, 0.85, 1], [36.8, 1, 0.75, 1], [37.05, -1, 0.8, 1],
  [38.75, 1, 0.75, 1], [39.1, -1, 0.8, 1], [39.5, 1, 0.75, 1], [39.85, -1, 0.8, 1], [40.25, 1, 0.7, 1], [40.6, -1, 0.75, 1], [40.95, 1, 0.7, 1],
];
const T_BROTA = 0.4, T_PENDE = 0.22, T_CAI = 0.42;
// a tristeza (sobrancelhas e boca) some enquanto ela quebra a cruz, com raiva, e volta com a mão nos
// olhos até ela sumir na fenda
const tristeza = r => suave(27.75, 28.2, r) * (1 - suave(32.8, 33.3, r)) + suave(34.6, 35.0, r) * (1 - suave(41.5, 42.0, r));
function queixo(x, ol) {   // a borda de baixo da cabeça, no x do rosto
  const a = 16.5 * (1 - 0.1 * Math.abs(ol)), u = (x + 6.5 * ol) / a;
  return 22 * Math.sqrt(Math.max(0, 1 - u * u));
}
// uma gota em pé: redonda embaixo, em ponta em cima, de papel celofane com um brilho
function gota(x, y, rx, h, ang, a) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath();
  g.moveTo(0, -h);
  g.bezierCurveTo(rx * 0.55, -h * 0.55, rx, -rx * 0.5, rx, 0);
  g.arc(0, 0, rx, 0, Math.PI);
  g.bezierCurveTo(-rx, -rx * 0.5, -rx * 0.55, -h * 0.55, 0, -h);
  g.closePath();
  g.fillStyle = `rgba(188, 218, 250, ${(0.9 * a).toFixed(3)})`; g.fill();
  g.lineWidth = 0.45; g.strokeStyle = `rgba(36, 64, 112, ${(0.75 * a).toFixed(3)})`; g.stroke();
  g.beginPath(); g.arc(-rx * 0.35, -rx * 0.2, rx * 0.32, 0, 2 * Math.PI);
  g.fillStyle = `rgba(255, 255, 255, ${(0.95 * a).toFixed(3)})`; g.fill();
  g.restore();
}
// o caminho molhado que a gota deixa: escuro, com um fio de brilho no meio
function rastro(pts, a) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 1.6; g.strokeStyle = `rgba(112, 142, 196, ${(0.42 * a).toFixed(3)})`; g.stroke();
  g.lineWidth = 0.45; g.strokeStyle = `rgba(255, 255, 255, ${(0.5 * a).toFixed(3)})`; g.stroke();
}
function lagrimas(r, ol) {
  // "para baixo" no espaço do rosto, para a gota cair reta mesmo com a cabeça inclinada
  const m = g.getTransform().inverse(), n = Math.hypot(m.c, m.d) || 1, bx = m.c / n, by = m.d / n;
  for (const [t0, lado, dur, sob] of LAGRIMAS) {
    const u = r - t0, pende = T_BROTA + dur, fim = pende + T_PENDE;
    if (u < 0 || u > fim + 2.2) continue;
    const x0 = lado * 6.4, y0 = sob ? 4.8 : 1.4, x1 = x0 + lado * 1.2, y1 = queixo(x1, ol) - 1.6;
    const em = p => [x0 + (x1 - x0) * p + lado * 0.8 * Math.sin(Math.PI * p), y0 + (y1 - y0) * p];
    // desce aos trancos, como a lágrima que para e torna a escorrer
    const q = limita((u - T_BROTA) / dur, 0, 1), p = limita(q + 0.05 * Math.sin(q * 6 * Math.PI), 0, 1);
    const seca = 1 - suave(fim, fim + 2.2, u);
    if (u > T_BROTA) { const pts = []; for (let k = 0; k <= 10; k++) pts.push(em(p * k / 10)); rastro(pts, seca); }
    if (u < T_BROTA) {   // brota na pálpebra
      const e = u / T_BROTA, [x, y] = em(0);
      gota(x, y + 0.6 * e, mistura(0.5, 1.9, e), mistura(0.9, 2.9, e), 0, suave(0, 0.12, u));
    } else if (u < pende) {
      const [x, y] = em(p);
      gota(x, y, 1.9, 4.0, -lado * 0.15, 1);
    } else if (u < fim) {   // pendurada no queixo, inchando
      const e = (u - pende) / T_PENDE, [x, y] = em(1);
      gota(x, y + 0.8 * e, mistura(1.9, 2.4, e), mistura(4.0, 3.6, e), 0, 1);
    } else if (u < fim + T_CAI) {   // e cai
      const tau = u - fim, d = 190 * tau * tau, [x, y] = em(1);
      gota(x + bx * d, y + 0.8 + by * d, 1.8, 4.6, Math.atan2(-bx, by), 1 - suave(0.6 * T_CAI, T_CAI, tau));
    }
  }
}
function rostoDeChoro(r, ol) {
  if (modoSombra) return;
  const k = tristeza(r);
  g.save();
  g.lineCap = 'round';
  if (k > 0) {
    // sobrancelhas de pena, mais altas no meio
    g.lineWidth = 1.4; g.strokeStyle = `rgba(28, 18, 20, ${(0.9 * k).toFixed(3)})`;
    g.beginPath();
    g.moveTo(-10, -7.8); g.quadraticCurveTo(-6.8, -9.4, -2.6, -10.6);
    g.moveTo(10, -7.8); g.quadraticCurveTo(6.8, -9.4, 2.6, -10.6);
    g.stroke();
    // a boca abre nos soluços
    const abre = limita(0.35 + 1.2 * Math.abs(soluco(r)), 0, 1) * k;
    g.beginPath(); g.ellipse(0, 10.4, 3.3, mistura(2.4, 4.2, abre), 0, 0, 2 * Math.PI);
    g.fillStyle = `rgba(22, 10, 14, ${k.toFixed(3)})`; g.fill();
  }
  // os olhos ficam pretos, sem brilho nem água por cima: só as lágrimas escorrem
  lagrimas(r, ol);
  g.restore();
}

// ---------- a cruz: os pedaços na pilha e a cruz que se refaz de cabeça para baixo ----------

// Os dois pedaços voam até a pilha e ficam parados nela. Quando a menina some na fenda, eles tremem,
// se erguem um pouco da pilha, do mesmo tamanho, e se juntam no ar com um estalo; a quebra fica em
// brasa. A cruz gira meia volta até ficar de cabeça para baixo, e o preto da peste (o mesmo que sobe
// pelas varetas) toma a madeira a partir da quebra, que fica acesa como um sinal vermelho. Ela fica
// ali, no ar, sobre a pilha, e só então as manchas sangram e viram ratos. Continua lá no último plano.
// "tv" é o relógio que anda: no último plano "r" fica parado (te = 90), mas ela ainda flutua.
const CRUZ_AR = { x: 268, y: 2446 };   // onde ela fica no ar, um pouco acima de onde os pedaços caíram
const MEIO_CRUZ = 3.5;                 // o meio da cruz inteira, no desenho dela (de -17 a 24)
const VOLTAS_CRUZ = [1, -1];           // as voltas que cada pedaço deu no voo (6.28 rad)
function poseDaCruz(r, tv) {
  const sobe = suave(AB.sobeCruz[0] - 0.2, AB.sobeCruz[1] + 0.4, r);
  const fecha = limita((r - (AB.junta - 0.4)) / 0.4, 0, 1) ** 2.2;   // atraídos, cada vez mais depressa
  const dj = r - AB.junta, dv = r - AB.vira[1];
  const rot = Math.PI * suave(AB.vira[0], AB.vira[1], r) + (dv > 0 ? 0.06 * Math.exp(-dv * 5) * Math.sin(dv * 10) : 0);
  return {
    x: CRUZ_AR.x + (dj > 0 ? 1.2 * Math.exp(-dj * 12) * Math.sin(dj * 70) : 0),
    y: CRUZ_AR.y - 1.5 * sobe * Math.sin(tv * 1.2),
    rot, fenda: 14 * (1 - fecha), lado: 1 - fecha,
  };
}
function pedacosDaCruz(r, menina, tv = r) {
  if (r < AB.joga[1]) return [];
  const est = estadoDaMenina(menina, AB.joga[1] - 1e-3), S = menina.f.s * CRUZ_MAO;
  const C = r >= AB.treme ? poseDaCruz(r, tv) : null;
  return [0, 1].map(k => {
    const A = est.alvosDaCruz[k], B = POUSO_CRUZ[k], tp = k ? AB.pousaPe : AB.pousaTopo;
    const u = limita((r - AB.joga[1]) / (tp - AB.joga[1]), 0, 1);
    const P = { k, s: S, x: mistura(A.x, B.x, u), y: mistura(A.y, B.y, u) - 92 * 4 * u * (1 - u), a: mistura(0, B.a + 6.28 * VOLTAS_CRUZ[k], u) };
    if (!C) return P;
    // treme na pilha e se ergue, endireitando
    const e = suave(AB.sobeCruz[0] + 0.1 * k, AB.sobeCruz[1], r);
    const tr = suave(AB.treme, AB.sobeCruz[0], r) * (1 - e);
    const rest = { x: P.x, y: P.y - 1.2 * tr * Math.abs(Math.sin(tv * 31 + k * 2)), a: P.a + 0.06 * tr * Math.sin(tv * 43 + k * 3) };
    // o lugar do pedaço na cruz inteira, ainda com a fenda aberta entre os dois
    const c = Math.cos(C.rot), sn = Math.sin(C.rot);
    const lx = (k ? 2 : -2) * C.lado, ly = (k ? 0.5 : -0.5) * C.fenda - MEIO_CRUZ;
    const alvo = { x: C.x + S * (lx * c - ly * sn), y: C.y + S * (lx * sn + ly * c), a: C.rot + 6.28 * VOLTAS_CRUZ[k] };
    return {
      k, s: S,
      x: mistura(rest.x, alvo.x, e) + 5 * Math.sin(Math.PI * e) * (k ? 1 : -1),
      y: mistura(rest.y, alvo.y, e),
      a: mistura(rest.a, alvo.a + 0.12 * Math.sin(tv * 2.1 + 1.7 * k) * C.lado, e),
    };
  });
}
// o clarão do estalo, se ela já está inteira, quanto o preto já tomou a madeira e o fio vermelho da borda
function brasaDaCruz(r) {
  if (r < AB.treme) return null;
  return {
    flash: suave(AB.junta - 0.04, AB.junta + 0.03, r) * Math.exp(-Math.max(0, r - AB.junta) * 5),
    inteira: r >= AB.junta,
    negro: suave(AB.junta - 0.05, AB.vira[1] + 0.2, r),
    borda: 0.5 * suave(AB.treme, AB.junta, r),
  };
}
const QUEBRA_CRUZ = [[-2.8, 3], [-1.5, 5.4], [0, 2.4], [1.4, 4.8], [2.8, 2]];
function desenhaCruzNoAr(lista, r, tv, br) {
  const cz = exterior.abertura.menina.f.p.cruz;
  for (const P of lista) {
    const pc = P.k ? cz.pe : cz.topo;
    g.save(); g.translate(P.x, P.y); g.rotate(P.a); g.scale(P.s, P.s);
    poe(pc);
    if (br && !modoSombra) {
      // o preto da peste toma a madeira a partir da quebra
      if (br.negro > 0) {
        const R = 3 + 34 * br.negro, gd = g.createRadialGradient(0, 3.6, 0, 0, 3.6, R);
        gd.addColorStop(0, 'rgba(14, 6, 10, 0.92)'); gd.addColorStop(0.72, 'rgba(14, 6, 10, 0.92)'); gd.addColorStop(1, 'rgba(14, 6, 10, 0)');
        g.fillStyle = gd; g.fill(pc.cam);
      }
      // um fio vermelho na borda, para a cruz preta não sumir na pedra escura
      g.globalCompositeOperation = 'screen';
      g.lineJoin = 'round'; g.lineWidth = 0.7;
      g.strokeStyle = `rgba(255, 52, 40, ${(br.borda * br.negro + 0.4 * br.flash).toFixed(3)})`;
      g.stroke(pc.cam);
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }
  if (!br || modoSombra || !br.inteira) return;
  // a quebra acesa: o sinal vermelho na cruz preta, com um brilho pequeno em volta
  const P = lista[0];
  g.save(); g.translate(P.x, P.y); g.rotate(P.a); g.scale(P.s, P.s);
  g.globalCompositeOperation = 'screen';
  const R = 9 + 10 * br.flash, gd = g.createRadialGradient(0, 3.6, 0, 0, 3.6, R);
  gd.addColorStop(0, `rgba(255, 70, 44, ${(0.35 + 0.55 * br.flash).toFixed(3)})`); gd.addColorStop(1, 'rgba(255, 70, 44, 0)');
  g.fillStyle = gd; g.fillRect(-R, 3.6 - R, 2 * R, 2 * R);
  g.beginPath(); QUEBRA_CRUZ.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = 2.2; g.strokeStyle = 'rgba(255, 60, 40, 0.35)'; g.stroke();
  g.lineWidth = 0.8; g.strokeStyle = 'rgba(255, 150, 96, 0.95)'; g.stroke();
  g.restore();
}

// ---------- as manchas que viram ratos ----------

// Cada fonte (a mancha de um lençol) passa por quatro coisas, sem nada de mágico:
//   sangra   o sangue corre pelo pano em veias escuras, seguindo o fio do lençol;
//   rasteja  um calombo anda por baixo do lençol, do outro lado do corpo até a mancha;
//   incha    a mancha vira um bubão da peste, inchado e brilhante, que pulsa num coração
//            cada vez mais rápido (pulsosDaPilha: o mesmo ritmo do som);
//   rasga    o pano estoura: as abas viram para fora, o sangue espirra e os ratos saem do
//            buraco um atrás do outro, molhados de vermelho.
// A primeira é a do pai. O que fica (as veias, o buraco, as abas, os respingos) está lá no último plano.
const N_RATOS_PILHA = 70, POR_FONTE = 7;
function inicioDaFonte(j) { return AB.pulsa + 0.12 * j; }
function nascimentoDaFonte(j) { return AB.nasce + 0.15 * j; }
function lugarDaFonte(j) {
  const A = exterior.abertura;
  if (j === 0) {
    const m = A.pai.mancha, c = Math.cos(POUSO_PAI.a), s = Math.sin(POUSO_PAI.a);
    return { x: POUSO_PAI.x + m.x * c - m.y * s, y: POUSO_PAI.y + m.x * s + m.y * c };
  }
  return A.pilha.fontes[j - 1];
}
let PULSOS = null;
function pulsosDaPilha() {
  if (!PULSOS) { PULSOS = []; for (let r = AB.pulsa, d = 0.42; r < AB.nasce - 0.05; r += d, d *= 0.82) PULSOS.push(r); }
  return PULSOS;
}
// a batida dupla, como em pulsaSom: um baque e outro mais fraco 0,2 s depois
function batidaDaPilha(r) {
  let b = 0;
  for (const p of pulsosDaPilha()) {
    const u = r - p;
    if (u >= 0 && u < 0.7) b += Math.exp(-u * 12) + (u >= 0.2 ? 0.6 * Math.exp(-(u - 0.2) * 12) : 0);
  }
  return Math.min(b, 1.3);
}
// O que é sorteado uma vez por fonte, no espaço dela (a mancha na origem; no pai, o espaço do corpo).
function detalheDaFonte(F, j) {
  if (F.det) return F.det;
  const r = gerador(7300 + 31 * j), ax = Math.cos(F.ang), ay = Math.sin(F.ang);
  // as veias seguem o fio do pano (o eixo do corpo), para os dois lados, e às vezes bifurcam
  const veias = [];
  const ramo = (x, y, a, comp, n, larg, atraso) => {
    const pts = [[x, y]];
    let aa = a;
    for (let k = 0; k < n; k++) {
      aa = mistura(aa + (r() - 0.5) * 0.7, a, 0.3);
      x += Math.cos(aa) * comp / n; y += Math.sin(aa) * comp / n;
      pts.push([x, y]);
    }
    veias.push({ pts, larg, atraso });
    return pts;
  };
  for (let v = 0; v < 5; v++) {
    const a = F.ang + (v % 2 ? Math.PI : 0) + (r() - 0.5) * 0.7, d = F.raio * 0.6;
    const pts = ramo(Math.cos(a) * d, Math.sin(a) * d * 0.8, a, 26 + r() * 32, 7, 1.6 + r() * 1.2, r() * 0.35);
    if (r() < 0.55) ramo(pts[3][0], pts[3][1], a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.4), 10 + r() * 12, 4, 1.0, 0.35 + r() * 0.3);
  }
  // o calombo começa do outro lado do corpo e anda pelo eixo, na linha da mancha
  const dS = (F.x - F.ox) * ax + (F.y - F.oy) * ay, lado = dS > 0 ? -1 : 1, dist = Math.abs(dS) + 0.32 * F.comp;
  const calombo = { x: ax * lado * dist, y: ay * lado * dist, fase: r() * 6.28 };
  // o buraco: um contorno torto
  const R = F.raio * 1.42, buraco = [];
  for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * Math.PI; buraco.push([Math.cos(a) * R * (0.82 + 0.16 * r()), Math.sin(a) * R * (0.82 + 0.16 * r())]); }
  // as abas do pano: cinco triângulos de bordas rasgadas, com a base na borda do buraco e a ponta
  // no meio (fechadas, cobrem o buraco como a mancha cobria)
  const n = 5, th0 = r() * 6.28, cantos = [];
  for (let k = 0; k < n; k++) { const a = th0 + k / n * 2 * Math.PI + (r() - 0.5) * 0.35; cantos.push([Math.cos(a) * R * (0.95 + 0.1 * r()), Math.sin(a) * R * (0.95 + 0.1 * r())]); }
  const abas = cantos.map((B1, k) => {
    const B2 = cantos[(k + 1) % n], T = [(r() - 0.5) * 2, (r() - 0.5) * 2];
    const M = [(B1[0] + B2[0]) / 2, (B1[1] + B2[1]) / 2];
    const ul = Math.hypot(B2[0] - B1[0], B2[1] - B1[1]), ux = (B2[0] - B1[0]) / ul, uy = (B2[1] - B1[1]) / ul;
    let nx = -uy, ny = ux;
    if (nx * -M[0] + ny * -M[1] < 0) { nx = -nx; ny = -ny; }   // n aponta para dentro do buraco
    const borda = [B1];
    for (let s = 1; s < 5; s++) { const u = s / 5; borda.push([mistura(B1[0], T[0], u) + (r() - 0.5) * 2.4, mistura(B1[1], T[1], u) + (r() - 0.5) * 2.4]); }
    borda.push(T);
    for (let s = 1; s < 5; s++) { const u = s / 5; borda.push([mistura(T[0], B2[0], u) + (r() - 0.5) * 2.4, mistura(T[1], B2[1], u) + (r() - 0.5) * 2.4]); }
    borda.push(B2);
    // cada ponto em coordenadas da dobra: ao longo da base (a) e para dentro (h)
    return { M, ux, uy, nx, ny, pts: borda.map(([x, y]) => [(x - M[0]) * ux + (y - M[1]) * uy, (x - M[0]) * nx + (y - M[1]) * ny]) };
  });
  // os respingos: sobem, caem e ficam no pano
  const gotas = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.4, v = 90 + r() * 150, vx = Math.cos(a) * v, vy = Math.sin(a) * v;
    const yc = 4 + r() * 28, G = 720, tc = (-vy + Math.sqrt(vy * vy + 2 * G * yc)) / G;
    gotas.push({ vx, vy, G, tc, xc: vx * tc, yc, raio: 1.3 + r() * 1.3 });
  }
  F.det = { veias, calombo, buraco, abas, gotas };
  return F.det;
}
// uma fita que afina da largura w0 até w1, pelos pontos dados
function fitaAfilada(pts, w0, w1) {
  const n = pts.length - 1, ida = [], volta = [];
  for (let i = 0; i <= n; i++) {
    const [xa, ya] = pts[Math.max(0, i - 1)], [xb, yb] = pts[Math.min(n, i + 1)], [x, y] = pts[i];
    const d = Math.hypot(xb - xa, yb - ya) || 1, w = mistura(w0, w1, i / n) / 2;
    ida.push([x - (yb - ya) / d * w, y + (xb - xa) / d * w]);
    volta.push([x + (yb - ya) / d * w, y - (xb - xa) / d * w]);
  }
  g.beginPath();
  ida.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  for (let i = volta.length - 1; i >= 0; i--) g.lineTo(volta[i][0], volta[i][1]);
  g.closePath();
}
// o sangue empapando o linho: grosso junto da mancha, afinando na ponta, com um borrão em volta
function poeVeias(D, t0, r) {
  for (const v of D.veias) {
    const p = suave(t0 + v.atraso, t0 + v.atraso + 1.0, r);
    if (p <= 0) continue;
    const n = v.pts.length - 1, s = p * n, k = Math.floor(s), pts = v.pts.slice(0, k + 1);
    if (k < n) pts.push([mistura(v.pts[k][0], v.pts[k + 1][0], s - k), mistura(v.pts[k][1], v.pts[k + 1][1], s - k)]);
    if (pts.length < 2) continue;
    fitaAfilada(pts, v.larg * 3.4, v.larg * 0.9); g.fillStyle = 'rgba(86, 12, 16, 0.24)'; g.fill();
    fitaAfilada(pts, v.larg * 1.9, 0.35); g.fillStyle = 'rgba(52, 5, 9, 0.9)'; g.fill();
  }
}
function poeCalombo(F, D, t0, b, r) {
  const ida = t0 + 0.3, chega = b - 0.12;
  const k = suave(ida, ida + 0.25, r) * (1 - suave(b - 0.32, b - 0.06, r));
  if (k <= 0) return;
  const q = limita((r - ida) / (chega - ida), 0, 1), p = limita(q + 0.06 * Math.sin(q * 4 * Math.PI), 0, 1);
  const C = D.calombo, ax = Math.cos(F.ang), ay = Math.sin(F.ang), torce = 2.2 * Math.sin(q * 11 + C.fase) * (1 - p);
  const resp = 1 + 0.08 * Math.sin(r * 9 + C.fase);
  g.save();
  g.translate(C.x * (1 - p) - ay * torce, C.y * (1 - p) + ax * torce);
  g.rotate(F.ang);
  g.scale(k * resp, k / resp);
  // o pano levantado: sem borda nenhuma, só a sombra embaixo e a luz no alto, como um volume
  // debaixo do lençol; nas duas pontas o pano repuxa em vincos
  const domo = (cx, cy, rx, ry, gx, gy, cor, a) => {
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(gx, gy * rx / ry, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${cor}, ${a})`); gr.addColorStop(1, `rgba(${cor}, 0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 2 * Math.PI); g.fill();
    g.restore();
  };
  domo(1, 4, 19, 8, 0, 3, '8, 5, 8', 0.68);
  domo(-1, -1.5, 15, 8, -3, -3, '255, 240, 220', 0.42);
  g.lineCap = 'round'; g.lineWidth = 1.6; g.strokeStyle = 'rgba(22, 16, 14, 0.32)';
  g.beginPath();
  for (const l of [-1, 1]) for (const d of [-3.5, 3.5]) { g.moveTo(l * 15, d); g.quadraticCurveTo(l * 21, d * 1.25, l * 27, d * 1.9); }
  g.stroke();
  g.restore();
}
function poeRasgo(D, j, b, r) {
  const e = suave(b - 0.02, b + 0.28, r);
  // o buraco, com a borda de sangue
  g.beginPath(); D.buraco.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = '#0b0709'; g.fill();
  g.lineWidth = 2.2; g.strokeStyle = 'rgba(112, 12, 16, 0.95)'; g.stroke();
  // as abas viram para fora sobre a base; estremecem cada vez que sai mais um rato
  const n = Math.floor(limita((r - b) / 0.32, 0, POR_FONTE - 1)), tn = b + n * 0.32;
  const treme = n > 0 ? 0.35 * Math.exp(-(r - tn) * 9) : 0;
  const fi = Math.PI * (1 - Math.pow(1 - e, 2.2)) - treme, c = Math.cos(fi);
  for (const A of D.abas) {
    g.beginPath();
    A.pts.forEach(([a, h], i) => {
      const x = A.M[0] + a * A.ux + h * c * A.nx, y = A.M[1] + a * A.uy + h * c * A.ny;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.closePath();
    g.fillStyle = c >= 0 ? '#5e0d10' : '#2a0507';   // por fora, a mancha; por dentro, o pano encharcado
    g.fill();
    g.lineWidth = 0.7; g.strokeStyle = c >= 0 ? 'rgba(20, 2, 4, 0.6)' : 'rgba(150, 30, 30, 0.7)'; g.stroke();
  }
}
function poeRespingos(D, tau) {
  for (const G of D.gotas) {
    if (tau < G.tc) {
      const x = G.vx * tau, y = G.vy * tau + 0.5 * G.G * tau * tau;
      g.beginPath(); g.arc(x, y, G.raio, 0, 2 * Math.PI); g.fillStyle = '#86121a'; g.fill();
      g.beginPath(); g.arc(x - G.raio * 0.3, y - G.raio * 0.3, G.raio * 0.35, 0, 2 * Math.PI); g.fillStyle = 'rgba(255, 170, 160, 0.7)'; g.fill();
    } else {
      g.beginPath(); g.ellipse(G.xc, G.yc, G.raio * 1.5, G.raio * 0.8, 0, 0, 2 * Math.PI); g.fillStyle = 'rgba(78, 8, 12, 0.92)'; g.fill();
    }
  }
}
function desenhaMancha(F, j, r) {
  if (modoSombra) return;
  const t0 = inicioDaFonte(j), b = nascimentoDaFonte(j);
  g.save(); g.translate(F.x, F.y);
  if (r < t0) {   // ainda uma mancha de sangue no lençol
    g.save(); g.scale(1, 0.92); poe(F.pc, { semSombra: true }); g.restore();
    g.restore();
    return;
  }
  const D = detalheDaFonte(F, j);
  const sangra = suave(t0, t0 + 1.1, r), incha = suave(b - 0.9, b, r);
  if (!modoSombra) poeVeias(D, t0, r);
  poeCalombo(F, D, t0, b, r);
  if (r < b) {
    // o bubão: escurece, cresce e pulsa; perto de estourar, brilha esticado
    const sc = (1 + 0.15 * sangra + 0.42 * incha) * (1 + 0.14 * batidaDaPilha(r) * sangra);
    const c0 = F.pc.cor;
    F.pc.cor = `rgb(${Math.round(mistura(122, 84, sangra))}, ${Math.round(mistura(25, 10, sangra))}, ${Math.round(mistura(25, 14, sangra))})`;
    g.save(); g.scale(sc, sc * 0.92); poe(F.pc, { semSombra: true }); g.restore();
    F.pc.cor = c0;
    if (incha > 0) {
      const R = F.raio * sc;
      g.beginPath(); g.ellipse(-R * 0.28, -R * 0.34, R * 0.42, R * 0.24, -0.3, 0, 2 * Math.PI);
      g.fillStyle = `rgba(255, 150, 140, ${(0.34 * incha).toFixed(3)})`; g.fill();
    }
  } else poeRasgo(D, j, b, r);
  if (r >= b) poeRespingos(D, r - b);
  g.restore();
}

// Os ratos da pilha. Cada um nasce numa fonte, desce a pilha até o pé da parede (B), espera os da
// frente e sobe em fila atrás do primeiro (SUBIDA), até a boca de esgoto da abadia, no pé da
// muralha (BOCA). Ali eles entram, um atrás do outro, encolhendo no escuro: nenhum chega ao portão.
const BOCA = { x: 440, y: 1040, w: 58, arco: 1012 };   // centro, soleira, largura e onde o arco começa
const Y_ENTRA = BOCA.y + 26;                           // aqui o focinho já está dentro da boca
const SUBIDA = [[46.6, 2600], [47.2, 2420], [47.8, 2190], [48.6, 1880], [49.6, 1500], [50.5, 1180], [51.1, Y_ENTRA]];
const X_COLUNA = 440, T_ENTRA = 0.32;
let yDoPrimeiro;
function criaRatosDaPilha() {
  yDoPrimeiro = curvaMonotona(SUBIDA);
  const quando = y => {   // quando o primeiro passa pela altura y
    let a = SUBIDA[0][0], b = SUBIDA[SUBIDA.length - 1][0];
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (yDoPrimeiro(m) > y) a = m; else b = m; }
    return b;
  };
  const ratos = [];
  for (let i = 0; i < N_RATOS_PILHA; i++) {
    const j = i % (N_RATOS_PILHA / POR_FONTE), n = Math.floor(i / (N_RATOS_PILHA / POR_FONTE));
    const B = { x: X_COLUNA + (acaso(i, 1) - 0.5) * 120, y: 2448 + 40 * acaso(i, 2) };
    ratos.push({ i, j, nasce: nascimentoDaFonte(j) + n * 0.32 + 0.08 * acaso(i, 3), B, k: i % 3, fase: acaso(i, 4) * 6.28, s: 0.82 + 0.26 * acaso(i, 5), faixa: (i % 3) - 1 });
  }
  // a fila: na ordem de chegada ao pé da parede, cada um sobe um pouco depois do anterior
  for (const R of ratos) R.chega = R.nasce + 0.3 + 0.55 + 0.25 * acaso(R.i, 6);
  const fila = ratos.slice().sort((a, b) => a.chega - b.chega);
  let d = 0;
  fila.forEach((R, n) => {
    const tb = quando(R.B.y);
    d = Math.max(n ? d + 0.06 : 0, R.chega + 0.2 - tb);
    R.d = d; R.sobe = tb + d; R.entra = SUBIDA[SUBIDA.length - 1][0] + d;
  });
  return ratos;
}
// quando o último rato some na boca (o som usa)
function fimDosRatosDaPilha() { return Math.max(...criaRatosDaPilha().map(R => R.entra)) + T_ENTRA; }
// x da coluna na parede, na altura y: as três faixas se juntam perto da boca
function xNaParede(R, y) {
  const solto = suave(Y_ENTRA + 10, Y_ENTRA + 320, y);
  return X_COLUNA + R.faixa * (5 + 23 * solto) + 16 * solto * Math.sin(y * 0.011 + R.i * 1.7);
}
function posDoRato(R, r) {
  if (r < R.nasce) return null;
  const F = lugarDaFonte(R.j), P = { x: F.x + (acaso(R.i, 7) - 0.5) * 10, y: F.y + (acaso(R.i, 8) - 0.5) * 6 };
  // sai do fundo do buraco até a borda
  if (r < R.nasce + 0.3) { const e = suave(R.nasce, R.nasce + 0.3, r); return { x: mistura(F.x, P.x, e), y: mistura(F.y + 2, P.y - 3, e), fase: 'nasce' }; }
  if (r < R.chega) {
    const u = (r - R.nasce - 0.3) / (R.chega - R.nasce - 0.3);
    return { x: mistura(P.x, R.B.x, u), y: mistura(P.y, R.B.y, u) - 10 * Math.sin(Math.PI * u), fase: 'desce' };
  }
  if (r < R.sobe) {
    const sai = 1 - suave(R.sobe - 0.4, R.sobe, r);
    return { x: R.B.x + 9 * Math.sin(r * 1.9 + R.i * 1.7) * sai, y: R.B.y + 3 * Math.sin(r * 2.6 + R.i) * sai, fase: 'espera' };
  }
  if (r < R.entra) {
    const y = Math.max(Y_ENTRA, yDoPrimeiro(r - R.d));
    return { x: mistura(R.B.x, xNaParede(R, y), suave(R.B.y, R.B.y - 140, y)), y: Math.min(R.B.y, y), fase: 'sobe' };
  }
  // entra pela boca: vai para o fundo, diminui e some no escuro
  const e = (r - R.entra) / T_ENTRA;
  if (e >= 1) return null;
  return { x: mistura(xNaParede(R, Y_ENTRA), BOCA.x, e), y: mistura(Y_ENTRA, BOCA.arco, e ** 0.8), fase: 'entra', e };
}
function ratoDaPilha(R, r) {
  const p = posDoRato(R, r);
  if (!p) return null;
  const q = posDoRato(R, r - 0.035) || p, q2 = posDoRato(R, r + 0.035) || p;
  let a = Math.atan2(q2.y - q.y, q2.x - q.x), corre = 1, s = R.s, alfa = 1;
  if (p.fase === 'nasce') {
    // se espreme para fora, se debatendo
    const e = suave(R.nasce, R.nasce + 0.3, r);
    const F = lugarDaFonte(R.j);
    a = Math.atan2(R.B.y - F.y, R.B.x - F.x) + 0.45 * Math.sin((r - R.nasce) * 34 + R.fase) * (1 - e);
    s *= mistura(0.3, 1, e); alfa = suave(R.nasce, R.nasce + 0.06, r); corre = 0.8;
  } else if (p.fase === 'espera') {
    a = -0.55 + 0.6 * Math.sin(r * 0.9 + R.i * 2.3);
    corre = 0.35;
  } else if (p.fase === 'entra') {
    a = -Math.PI / 2 + 0.25 * (BOCA.x - p.x) / 30;
    s *= mistura(1, 0.5, p.e); alfa = 1 - suave(0.3, 1, p.e);
  }
  // molhado do sangue de dentro do corpo; seca um pouco até a subida, mas não de todo
  const sangue = 1 - 0.72 * suave(R.nasce + 0.4, R.nasce + 2.6, r);
  return { x: p.x, y: p.y, a, s, k: R.k, fase: R.fase, corre, alfa, lado: 1, onde: p.fase, sangue,
    borda: true, bordaCor: `rgba(255, 120, 104, ${(0.5 * sangue).toFixed(3)})` };
}

// A boca de esgoto da abadia, no pé da muralha, por onde os ratos entram: um arco escuro, dois
// ferros que sobraram da grade e a sujeira escorrendo pela pedra. É desenhada a cada quadro por
// cima das camadas, porque na camada do mundo (meia resolução) ficaria borrada de perto.
const VAO_BOCA = [[BOCA.x - 300, BOCA.y], ...arco(BOCA.x, BOCA.w, BOCA.arco, BOCA.y), [BOCA.x + 300, BOCA.y], [BOCA.x + 300, BOCA.y + 500], [BOCA.x - 300, BOCA.y + 500]];
function criaBoca() {
  const r = gerador(9393), { x, y, w } = BOCA, L = [];
  // a sujeira: uma língua escura do pé da boca até o meio do rochedo, e dois fios mais finos
  for (const [dx, larg, comp, al] of [[0, 25, 440, 0.5], [-17, 6, 250, 0.42], [15, 5, 330, 0.38]]) {
    const ida = [], volta = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10, yy = y - 6 + comp * u, xx = x + dx + 9 * Math.sin(u * 5.1 + dx) * u, ww = larg * (1 - 0.8 * u) + 1.5;
      ida.push([xx - ww, yy]); volta.push([xx + ww, yy]);
    }
    L.push([peca(ida.concat(volta.reverse()), `rgba(8, 8, 12, ${al})`, r, 0.5, 10), { semSombra: true }]);
  }
  L.push([peca(arco(x, w + 22, BOCA.arco + 2, y + 8), '#3b3f51', r, 0.8, 8), { forte: true }]);   // as pedras em volta
  L.push([peca(ret(x - w / 2 - 15, y - 1, w + 30, 11), '#353a4c', r, 0.6, 8), {}]);                // a soleira
  L.push([peca(arco(x, w, BOCA.arco, y), '#050407', r, 0.5, 6), { semSombra: true, liso: true }]);
  // os ferros: um pendurado do alto, torto para fora, e um toco na soleira
  L.push([peca(traco(x - 13, BOCA.arco - 40, x - 21, BOCA.arco + 8, 4.5), '#1b1a20', r, 0.3, 6), {}]);
  L.push([peca(traco(x + 19, y + 2, x + 25, y - 19, 4.5), '#1b1a20', r, 0.3, 6), {}]);
  return L;
}
function poeBoca(cam) {
  const { s, ex, ey } = cam;
  if ((BOCA.x + 80) * s + ex < 0 || (BOCA.x - 80) * s + ex > W || (BOCA.y + 460) * s + ey < 0 || (BOCA.arco - 80) * s + ey > H) return;
  g.save();
  g.setTransform(s, 0, 0, s, ex, ey);
  escalaPapel = s;
  for (const [pc, o] of exterior.abertura.boca) poe(pc, o);
  escalaPapel = 1;
  g.restore();
}

// ---------- montagem ----------

function criaAbertura(menina) {
  criaRatos();
  const pilha = criaPilha();
  return { pilha, boca: criaBoca(), carrinho: criaCarrinho(), pai: criaPai(), menina, ratos: null };
}

// Põe na lista do quadro (cenaDeFora) a menina, o carrinho, o pai, a cruz e os ratos.
// "tv" é o relógio que anda (no último plano, "r" fica parado).
function itensDaAbertura(r, lista, wx0, wx1, wy0, wy1, tv = r) {
  const A = exterior.abertura, M = A.menina;
  if (!A.ratos) A.ratos = criaRatosDaPilha();
  const C = carrinhoEm(r);
  if (C.x + 40 > wx0 && C.x - 300 < wx1) lista.push({ y: CHAO_MENINA - 3, des: () => desenhaCarrinho(C) });
  const P = poseDoPai(r);
  if (P.x > wx0 - 200 && P.x < wx1 + 200) lista.push({ y: P.noCarrinho ? CHAO_MENINA - 4 : CHAO_MENINA - 2.5, des: () => desenhaPai(P, r) });
  // a cruz, na frente da pilha
  const cruz = pedacosDaCruz(r, M, tv);
  if (cruz.length && CRUZ_AR.x - 200 < wx1 && CRUZ_AR.x + 200 > wx0 && CRUZ_AR.y - 200 < wy1 && CRUZ_AR.y + 200 > wy0)
    lista.push({ y: CHAO_MENINA - 2, des: () => desenhaCruzNoAr(cruz, r, tv, brasaDaCruz(r)) });
  // a menina
  if (r < AB.fenda[1]) {
    const est = estadoDaMenina(M, r);
    if (est.x > wx0 && est.x < wx1) {
      // andando até a fenda, o passo acompanha o chão que ela anda
      const ritmo = r >= AB.fenda[0] ? AB.fenda[0] + 0.2 * (r - AB.fenda[0]) + (est.x - AB.xPai) / 110 : r;
      const des = () => {
        if (est.escala && est.escala < 1) {
          g.save(); g.translate(est.x, M.f.y); g.scale(est.escala, est.escala); g.translate(-est.x, -M.f.y);
          desenhaFigura(M.f, ritmo * 0.4, ritmo, est);
          g.restore();
        } else desenhaFigura(M.f, ritmo * 0.4, ritmo, est);
      };
      const it = { y: M.f.y, des };
      if (est.naFenda) { it.lu = { vao: FENDA, luz: est.luz }; it.semSombra = true; }
      else if ((est.luz ?? 1) < 0.995) it.lu = { luz: est.luz };
      lista.push(it);
    }
  }
  // os ratos; os que estão entrando na boca vão juntos, recortados no vão (o que passa da soleira
  // fica atrás da pedra)
  const entrando = [];
  for (const R of A.ratos) {
    const Q = ratoDaPilha(R, r);
    if (!Q || Q.x < wx0 - 60 || Q.x > wx1 + 60 || Q.y < wy0 || Q.y > wy1) continue;
    if (Q.onde === 'entra') entrando.push(Q);
    else lista.push({ y: Q.onde === 'nasce' || Q.onde === 'desce' ? CHAO_MENINA - 1 : CHAO_MENINA - 50, des: () => desenhaRato(Q, r) });
  }
  if (entrando.length) lista.push({ y: CHAO_MENINA - 49, semSombra: true, des: () => {
    g.save();
    g.beginPath(); VAO_BOCA.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    for (const Q of entrando) desenhaRato(Q, r);
    g.restore();
  } });
}

// A pilha, com as manchas vivas, e a chama da tocha: entra logo depois das camadas do mundo.
function poePilha(r, cam) {
  const A = exterior.abertura;
  poeCamada(A.pilha.camada, PILHA, cam);
  const { s, ex, ey } = cam;
  if ((PILHA.x1 * s + ex) < 0 || (PILHA.x0 * s + ex) > W || (PILHA.y1 * s + ey) < 0 || (PILHA.y0 * s + ey) > H) return;
  g.save();
  g.setTransform(s, 0, 0, s, ex, ey);
  escalaPapel = s;
  A.pilha.fontes.forEach((F, k) => desenhaMancha(F, k + 1, r));
  escalaPapel = 1;
  g.restore();
}
function chamaTocha(r) { return 0.86 + 0.09 * Math.sin(r * 8.3) + 0.05 * Math.sin(r * 13.9 + 1); }
function desenhaTocha(r, cam, forca = 1) {
  const { s, ex, ey } = cam, sx = TOCHA.x * s + ex, sy = TOCHA.y * s + ey;
  if (forca <= 0.01 || sx < -300 || sx > W + 300 || sy < -300 || sy > H + 300) return;
  g.save();
  g.setTransform(s, 0, 0, s, ex, ey);
  g.globalCompositeOperation = 'screen';
  const gd = g.createRadialGradient(TOCHA.x, TOCHA.y - 10, 0, TOCHA.x, TOCHA.y - 10, 300);
  gd.addColorStop(0, `rgba(255, 140, 60, ${0.3 * chamaTocha(r) * forca})`); gd.addColorStop(1, 'rgba(255, 140, 60, 0)');
  g.fillStyle = gd; g.fillRect(TOCHA.x - 300, TOCHA.y - 310, 600, 600);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = forca;
  exterior.chamas.forEach((c, k) => {
    g.save();
    g.translate(TOCHA.x + c.dx * 0.2, TOCHA.y + 6);
    g.rotate(0.08 * Math.sin(r * 6 + k) + 0.05);
    g.scale(0.25 * (1 + 0.08 * Math.sin(r * 11 + k * 2)), 0.25 * (0.82 + 0.22 * Math.sin(r * (8 + k * 1.7) + k)));
    poe(c.pc, { semSombra: true, liso: true });
    g.restore();
  });
  for (let k = 0; k < 8; k++) {
    const ciclo = ((r * (0.5 + acaso(k, 2) * 0.4) + acaso(k, 3)) % 1 + 1) % 1;
    g.fillStyle = `rgba(255, ${170 + Math.floor(acaso(k, 7) * 60)}, 80, ${((1 - ciclo) * 0.8 * forca).toFixed(2)})`;
    g.fillRect(TOCHA.x + (acaso(k, 5) - 0.5) * 30 + ciclo * 26, TOCHA.y - 30 - ciclo * 170, 4, 4);
  }
  g.restore();
}
