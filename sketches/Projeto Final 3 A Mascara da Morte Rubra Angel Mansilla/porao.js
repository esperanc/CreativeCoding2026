// porao.js: embaixo do palco.
// Quem segura as varetas da corte são os camponeses da vila, doentes da peste, de braços para cima
// no escuro do porão. A câmera às vezes desce (DESCIDAS, em sketch.js) e mostra os dois andares:
// o baile em cima e eles embaixo. Depois que o mascarado para o tempo, eles somem, e no lugar ficam
// mãos de osso que saem do escuro. As varetas do mascarado ninguém segura: descem para o escuro e
// acabam no ar.
// As varetas de cima são anotadas quando o palco é desenhado (anotaVaretas, em bonecos.js) e
// continuam aqui no mesmo x da tela. Tudo é desenhado no espaço do palco (y para baixo, o chão do
// baile em CHAO) e sobe "cy" px quando a câmera desce.

const Y_PORAO = 712;    // daqui para baixo é o porão
const Y_VIGA = 758;     // a borda de baixo da viga do assoalho, logo abaixo da tábua da frente
const Y_PISO = 1600;    // o chão de terra
const ALTO_PORAO = 1010;
const P_PAREDE = 0.86, P_ESTEIO = 0.94;   // a parede do fundo e os esteios andam mais devagar que os bonecos
const LADRILHO = 1440;
const OSSO = [46, 24, 84], SANGUE = [356, 76, 30];

let palcoCv, palcoCtx, porao = null;
const titereiros = new Map();
// onde a cabeça da menina foi desenhada neste quadro (na tela): no tempo parado o lenço dela fica
// vermelho no mundo cinza, como o mascarado (poeCinza, em sketch.js)
let cabecaDaMenina = null;

function criaPorao() {
  palcoCv = document.createElement('canvas');
  palcoCv.width = W; palcoCv.height = H;
  palcoCtx = palcoCv.getContext('2d');
  const g0 = g, r = gerador(808);
  const camada = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; g = c.getContext('2d'); return c; };

  // a parede do fundo: tábuas de pé, escuras, com frestas, pregos e manchas de umidade
  const parede = camada(LADRILHO, ALTO_PORAO);
  g.fillStyle = '#0a0607'; g.fillRect(0, 0, LADRILHO, ALTO_PORAO);
  const larguras = [];
  for (let soma = 0; soma < LADRILHO;) { const w = 64 + Math.floor(r() * 44); larguras.push(w); soma += w; }
  const sobra = larguras.reduce((a, b) => a + b, 0) - LADRILHO;
  larguras[larguras.length - 1] -= sobra;
  let x = 0;
  for (const w of larguras) {
    const tom = [22 + r() * 10, 20 + r() * 10, 10 + r() * 5];
    poe(peca(ret(x + 2, -12, w - 4, ALTO_PORAO + 24), cor(tom), r, 1.1, 18), { semSombra: true });
    for (let k = 0; k < 3; k++) {
      const vx = x + 8 + r() * (w - 16);
      poe(peca(ret(vx, r() * 200, 1.6, 140 + r() * 260), cor(tom, -4), r, 0.5, 20), { semSombra: true, liso: true });
    }
    for (const py of [120, 470]) poe(peca(elipse(x + w / 2, py + r() * 10, 2.4, 2.4, 6), cor([30, 10, 6]), r, 0.2, 3), { semSombra: true, liso: true });
    x += w;
  }
  // umidade subindo do chão
  const um = g.createLinearGradient(0, ALTO_PORAO - 260, 0, ALTO_PORAO);
  um.addColorStop(0, 'rgba(8, 6, 4, 0)'); um.addColorStop(1, 'rgba(8, 6, 4, 0.75)');
  g.fillStyle = um; g.fillRect(0, 0, LADRILHO, ALTO_PORAO);

  // o chão de terra batida, com palha
  const ALTO_CHAO = 220;
  const chao = camada(LADRILHO, ALTO_CHAO);
  poe(peca(ret(-10, 8, LADRILHO + 20, ALTO_CHAO), cor([26, 22, 13]), r, 1.4, 22), { semSombra: true });
  for (let k = 0; k < 70; k++) {
    const px = r() * LADRILHO, py = 14 + r() * 60, a = (r() - 0.5) * 0.9;
    poe(peca(gira(ret(-14 - r() * 14, -0.9, 28 + r() * 22, 1.8), a, px, py), cor([44, 40, 40 + r() * 12]), r, 0.3, 8), { semSombra: true, liso: true });
  }
  for (let k = 0; k < 26; k++) poe(peca(elipse(r() * LADRILHO, 30 + r() * 120, 3 + r() * 5, 2 + r() * 3, 7), cor([28, 10, 18 + r() * 8]), r, 0.4, 4));
  // as varas de cima: a viga do assoalho, logo abaixo da tábua do palco
  const ALTO_VIGA = Y_VIGA - Y_PORAO + 10;
  const viga = camada(LADRILHO, ALTO_VIGA);
  poe(peca(ret(-10, -4, LADRILHO + 20, 26), '#1a0f14', r, 0.6, 30), { semSombra: true });
  poe(peca(ret(-10, 20, LADRILHO + 20, ALTO_VIGA - 30), cor([12, 30, 10]), r, 0.9, 26), { semSombra: true });
  for (let k = 0; k < 12; k++) poe(peca(ret(k * 120 + r() * 60, 26 + r() * 30, 40 + r() * 40, 1.6), cor([14, 28, 16]), r, 0.4, 20), { semSombra: true, liso: true });
  const cv = camada(LADRILHO, ALTO_VIGA);
  g.filter = 'blur(2px)'; g.drawImage(viga, 0, 0); g.filter = 'none';

  // um esteio de madeira que segura o palco, com a mão-francesa
  const re = gerador(818);
  const esteio = {
    poste: peca(ret(-22, 0, 44, Y_PISO - Y_VIGA + 14), cor([20, 26, 13]), re, 1, 16),
    veio: peca(ret(-6, 20, 2, Y_PISO - Y_VIGA - 60), cor([20, 26, 9]), re, 0.4, 20),
    capitel: peca(ret(-36, -2, 72, 18), cor([18, 24, 11]), re, 0.8, 12),
    mao: [-1, 1].map(l => peca([[l * 18, 150], [l * 30, 150], [l * 150, 4], [l * 132, 4]], cor([18, 24, 12]), re, 0.8, 12)),
    base: peca(ret(-34, Y_PISO - Y_VIGA - 6, 68, 20), cor([22, 10, 14]), re, 0.8, 10),
  };

  // a barra do manto que passa no porão com o tempo parado: o mesmo linho com sangue do mascarado,
  // sumindo para cima, no escuro
  const rb = gerador(4242 + 9), linho = [36, 14, 62];
  const barra = camada(520, 360);
  g.translate(260, 0);
  poe(peca(saia(300, 470, 300, 9, 1, rb), cor(linho), rb, 1.2));
  for (const dx of [-120, -40, 50, 140]) poe(peca(saia(10, 40, 296, 3, 1, rb).map(([a, b]) => [a + dx * (0.4 + b / 400), b]), cor(linho, -10), rb, 1));
  for (let k = 0; k < 9; k++) { const yy = 120 + rb() * 190; poe(peca(mancha((rb() - 0.5) * (300 + yy * 0.4), yy, 8 + rb() * 18, rb), cor(SANGUE, (rb() - 0.5) * 10), rb, 0.8, 5)); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  const some = g.createLinearGradient(0, 0, 0, 360);
  some.addColorStop(0, 'rgba(0,0,0,0)'); some.addColorStop(0.42, 'rgba(0,0,0,0.25)'); some.addColorStop(0.72, 'rgba(0,0,0,1)');
  g.fillStyle = some; g.fillRect(0, 0, 520, 360);
  g.globalCompositeOperation = 'source-over';

  // os braços de osso: cinco variações (criaOssosDoBraco, mais abaixo), para não serem todos iguais
  const ro = gerador(4646);
  const ossos = Array.from({ length: 5 }, () => criaOssosDoBraco(ro));

  // o toco de vela: em pé, com a base no punho (y 0) e o pavio no alto
  const rv = gerador(9002), cera = [44, 34, 74];
  const vela = {
    cera: peca([[-4.6, 2], [-4.4, -25], [-2, -28], [1.5, -26.5], [4.5, -28.5], [4.6, 2]], cor(cera), rv, 0.4, 5),
    pingo: peca([[1.5, -26], [3.4, -26], [3.6, -14], [2.4, -11], [1.4, -15]], cor(cera, 6), rv, 0.2, 3),
    pavio: peca(ret(-0.7, -32, 1.4, 6), cor(PRETO, 4), rv, 0.1, 2),
  };

  porao = {
    vela,
    parede: drawingContext.createPattern(parede, 'repeat-x'),
    chao: drawingContext.createPattern(chao, 'repeat-x'), ALTO_CHAO,
    viga: drawingContext.createPattern(cv, 'repeat-x'), ALTO_VIGA,
    esteio, barra, ossos,
  };
  g = g0;
}

// ---------- quem segura ----------
// Um camponês da vila, como os de fora.js: capuz, túnica rasgada, rosto pálido com as manchas da
// peste e olheiras, olhando para cima, para o boneco. "id" sorteia as cores e as manchas.
// A menina do lenço vermelho, que aparece na vila no começo (fora.js), é quem segura o Próspero.
const ID_MENINA = 99 * 7;
function titereiro(id) {
  if (titereiros.has(id)) return titereiros.get(id);
  const r = gerador(id * 131 + 17), menina = id === ID_MENINA;
  const pano = menina ? [24, 20, 24] : [[28, 20, 26], [22, 14, 20], [34, 16, 32], [16, 16, 23], [40, 12, 28]][id % 5];
  const pele = [36, 24, 56 + r() * 6];   // amarelada, doente
  const T = { s: menina ? 1.08 : 1.46 + r() * 0.12, fase: r() * 6.28, p: {}, pano, cabeca: menina ? 1.22 : 1 };
  const p = T.p;
  p.perna = [-1, 1].map(l => peca(gira(membro(130, 19, 15), -l * 0.04, l * 13, 236), cor([24, 16, 12]), r, 0.8));
  p.tunica = peca([[-29, -8], [29, -8], [38, 50], [44, 160], [52, 250], [30, 262], [10, 252], [-12, 266], [-34, 254], [-50, 246], [-42, 150], [-37, 50]], cor(pano), r, 1.3, 8);
  p.cinto = peca(ret(-38, 112, 76, 9), cor(pano, -7), r, 0.6, 8);
  p.remendo = peca(ret(-16 + r() * 18, 160 + r() * 40, 18, 16), cor(pano, 5, -4), r, 0.8, 6);
  // as mangas da túnica vão até o pulso; de fora ficam só o pulso fino e a mão
  p.braco = [0, 1].map(() => peca(membro(74, 17, 15), cor(pano, -2), r));
  p.ante = [0, 1].map(() => peca(membro(62, 15, 13), cor(pano, 2), r));
  p.pulso = [0, 1].map(() => peca(membro(12, 7, 6.5), cor(pele, -10), r, 0.3, 4));
  p.punho = [0, 1].map(() => peca(elipse(0, 3, 7, 8.5, 10), cor(pele, -4), r, 0.4, 4));
  p.dedos = [0, 1].map(() => peca([[-7.5, -3], [-3, -5], [2, -5], [7.5, -3], [7.5, 2.5], [-7.5, 2.5]], cor(pele, -14), r, 0.3, 4));
  p.capuz = peca([[-30, 12], [-31, -26], [-22, -60], [-4, -82], [6, -78], [24, -58], [32, -26], [30, 12], [46, 22], [-46, 22]], cor(pano, -8), r, 1, 7);
  p.rosto = peca(elipse(0, -36, 14, 18.5, 18), cor(pele), r, 0.5, 5);
  p.olheira = [-6, 6].map(dx => peca(elipse(dx, -44.5, 5.2, 4.4, 10), cor([320, 24, 24]), r, 0.3, 4));
  p.olho = [-6, 6].map(dx => peca(elipse(dx, -45, 2.9, 2.3, 10), cor([48, 26, 74]), r, 0.2, 3));
  p.menina = [-6, 6].map(dx => peca(elipse(dx, -46.4, 1.3, 1.4, 6), cor(PRETO), r, 0.1, 3));
  p.nariz = peca([[0, -40], [3, -32], [-2, -31]], cor(pele, -14), r, 0.3, 4);
  p.boca = peca(elipse(0, -26, 3.4, 2.4, 8), cor([350, 30, 12]), r, 0.2, 4);
  p.manchas = [peca(mancha(-8 + r() * 4, -31 + r() * 6, 2.6 + r() * 1.6, r), cor(SANGUE, -4), r, 0.4, 3), peca(mancha(7, -38 + r() * 8, 2 + r() * 1.4, r), cor(SANGUE, 2), r, 0.4, 3),
    peca(mancha(-4 + r() * 8, -12, 3.4, r), cor(SANGUE, -6), r, 0.4, 3)];
  p.aba = peca([[-24, -48], [-16, -64], [0, -70], [16, -64], [24, -48], [18, -54], [0, -60], [-18, -54]], cor(pano, -2), r, 0.6, 5);
  // o que sobra dele no chão depois que some: a túnica amarrotada
  p.trapo = peca([[-70, 0], [-58, -16], [-30, -24], [-6, -18], [18, -30], [44, -20], [66, -8], [74, 2], [30, 6], [-20, 4]], cor(pano, -3), r, 1.2, 7);
  p.trapoCapuz = peca(elipse(-44, -14, 18, 9, 10), cor(pano, -9), r, 0.8, 5);
  if (menina) {
    // no lugar do capuz, o lenço vermelho amarrado embaixo do queixo, com as pontas soltas atrás
    p.capuz = null;
    p.lencoTras = [
      peca(gira([[-3, 0], [3, 0], [9, 30], [1, 34], [-5, 28]], 0.5, -14, -18), cor(LENCO, -10), r, 0.6, 5),
      peca(gira([[-3, 0], [3, 0], [6, 24], [-2, 27], [-6, 20]], 0.95, -12, -19), cor(LENCO, -14), r, 0.6, 5),
      peca([[-20, -14], [-22, -40], [-15, -58], [0, -64], [15, -58], [22, -40], [20, -14], [11, -9], [-11, -9]], cor(LENCO, -4), r, 0.8, 6),
    ];
    p.aba = peca([[-19, -31], [-15, -53], [0, -59], [15, -53], [19, -31], [15, -38], [11, -47], [0, -50], [-11, -47], [-15, -38]], cor(LENCO), r, 0.6, 5);
    p.no = peca([[-6, -17], [5, -19], [9, -12], [2, -9], [-5, -11]], cor(LENCO, -8), r, 0.4, 4);
    p.manchas = [p.manchas[0]];
    // o que fica dela no chão: o vestido pequeno e o lenço
    p.trapo = peca([[-46, 0], [-38, -12], [-18, -17], [0, -12], [14, -20], [32, -13], [46, -4], [50, 2], [20, 5], [-14, 4]], cor(pano, -3), r, 1, 7);
    p.trapoCapuz = peca([[-30, 2], [-24, -10], [-6, -15], [10, -9], [26, -13], [34, -3], [20, 4], [6, 1], [-10, 5]], cor(LENCO, -2), r, 0.7, 6);
    p.trapoPonta = peca(gira([[-3, 0], [3, 0], [8, 26], [0, 29], [-5, 22]], -1.35, 30, -4), cor(LENCO, -10), r, 0.5, 5);
  }
  titereiros.set(id, T);
  return T;
}

// Desenha o camponês com os ombros em S (espaço do palco) e as mãos indo aos alvos [esquerda,
// direita] ({x, y, w}; sem alvo, o braço pende). Os punhos ficam para depois das varetas, que
// passam por dentro deles: devolve as matrizes onde desenhá-los.
//   tomba   inclinação do corpo em volta dos pés (o medo, o cansaço)
//   tosse   0 a 1, o tranco da tosse; cabeca: inclinação a mais da cabeça
//   deita   0 a 1, caído de lado no chão
function desenhaTitereiro(T, S, alvos, base, o = {}) {
  const p = T.p, s = T.s;
  g.setTransform(base);
  g.translate(S.x, S.y + 330 * s);
  g.rotate((o.tomba ?? 0) - 1.48 * (o.deita ?? 0));
  g.translate(0, -330 * s + 6 * (o.tosse ?? 0));
  g.scale(s, s);
  const fora = base;
  for (const pc of p.perna) poe(pc);
  poe(p.tunica); poe(p.cinto); poe(p.remendo, { semSombra: true });
  const punhos = [];
  for (let i = 0; i < 2; i++) {
    const lado = i ? 1 : -1, alvo = alvos[i];
    g.save();
    g.translate(lado * 25, 8);
    // pendurado: o braço cai junto ao corpo
    let r1 = -lado * 0.18, r2 = -lado * 0.1;
    if (alvo && alvo.w > 0) {
      const [k1, k2] = alcanca(fora, alvo, 74, 70);
      r1 += alvo.w * difAng(k1, r1); r2 += alvo.w * difAng(k2, r2);
    }
    g.rotate(r1); poe(p.braco[i]);
    g.translate(0, 74); g.rotate(r2); poe(p.ante[i]);
    g.translate(0, 60); poe(p.pulso[i]);
    g.translate(0, 10);
    punhos.push([g.getTransform(), p.punho[i], p.dedos[i], !!(alvo && alvo.w > 0.5)]);
    g.restore();
  }
  if (p.capuz) poe(p.capuz);
  g.save();
  g.translate(0, -18); g.rotate((o.cabeca ?? 0) + 0.32 * (o.tosse ?? 0)); g.scale(T.cabeca, T.cabeca); g.translate(0, 18);
  if (p.lencoTras) { for (const pc of p.lencoTras) poe(pc); cabecaDaMenina = g.getTransform(); }
  poe(p.rosto);
  for (const pc of p.olheira) poe(pc, { semSombra: true, liso: true });
  if ((o.fecha ?? 0) < 0.5) { for (const pc of p.olho) poe(pc, { semSombra: true, liso: true }); for (const pc of p.menina) poe(pc, { semSombra: true, liso: true }); }
  poe(p.nariz, { semSombra: true, liso: true });
  g.save(); g.translate(0, -26); g.scale(1, 1 + 0.8 * (o.tosse ?? 0)); g.translate(0, 26); poe(p.boca, { semSombra: true, liso: true }); g.restore();
  for (const pc of p.manchas) poe(pc, { semSombra: true });
  poe(p.aba);
  if (p.no) poe(p.no);
  g.restore();
  return punhos;
}
// O punho fechado na vareta: os dedos por cima dela.
function poePunho([m, punho, dedos, segura]) {
  g.setTransform(m);
  poe(punho);
  if (segura) poe(dedos, { semSombra: true });
}

// Onde as mãos de quem segura pegam as varetas de um boneco. A vareta do corpo segue como foi
// desenhada lá em cima, e a mão fica um pouco acima da ponta de baixo (C). As das mãos passam pelo
// vão, escondidas pela viga, e convergem para o outro punho, ao lado e um pouco mais alto (G).
// Quando o boneco cai, as pegadas ficam onde estavam (Cr, Gr) e as varetas das mãos escorregam
// para baixo por elas. "sobe": as pegadas sobem tanto ao longo das varetas (quem chega para
// ajudar segura mais acima).
function pegadas(f, vs, est, cx, sobe = 0) {
  const [corpo, ...maos] = vs;
  const dc = Math.hypot(corpo.x1 - corpo.x0, corpo.y1 - corpo.y0) || 1;
  const uc = { x: (corpo.x1 - corpo.x0) / dc, y: (corpo.y1 - corpo.y0) / dc };
  const k0 = 84 * (f.s || 1) + sobe;
  const C = { x: corpo.x1 - uc.x * k0, y: corpo.y1 - uc.y * k0 };
  const Cr = antesDaQueda(f, est, C, cx), q = est.queda ?? 0, cai = q * q * 340;
  const noVao = v => { const u = (Y_VIGA - v.y0) / ((v.y1 - v.y0) || 1); return { x: v.x0 + (v.x1 - v.x0) * u, y: Y_VIGA }; };
  const xc = noVao(corpo).x, xm = maos.reduce((a, v) => a + noVao(v).x, 0) / Math.max(1, maos.length);
  const lado = Math.sign(xm - xc) || 1;
  const G0 = { x: Cr.x + lado * 64, y: Cr.y - 14 };
  const varetas = [[corpo, { x: corpo.x1, y: corpo.y1 }]];
  // a direção das varetas nas pegadas, como era antes da queda (a mão de osso fechada acompanha)
  const reta = (a, b) => Math.atan2(b.x - a.x, b.y - a.y), un = (x, y) => antesDaQueda(f, est, { x, y }, cx);
  const angC = reta(un(corpo.x0, corpo.y0), un(corpo.x1, corpo.y1));
  let angG = 0, Gr = G0;
  maos.forEach((v, n) => {
    const v0 = un(v.x0, v.y0), v1 = un(v.x1, v.y1), B0 = noVao({ x0: v0.x, y0: v0.y, x1: v1.x, y1: v1.y });
    const Gu = { x: G0.x + (maos.length > 1 ? (n ? 6 : -6) : 0), y: G0.y };
    angG += reta({ x: mistura(B0.x, Gu.x, 0.35), y: B0.y }, Gu) / maos.length;
    // a vareta passa pelo vão um pouco puxada para o punho (a viga esconde a dobra)
    const A0 = noVao(v), Gv = { x: G0.x + (maos.length > 1 ? (n ? 6 : -6) : 0), y: G0.y + cai };
    const A = { x: mistura(A0.x, Gv.x, 0.35), y: A0.y };
    const d = Math.hypot(Gv.x - A.x, Gv.y - A.y) || 1, u = { x: (Gv.x - A.x) / d, y: (Gv.y - A.y) / d };
    if (sobe && n === 0) Gr = { x: G0.x - u.x * sobe, y: G0.y - u.y * sobe };
    varetas.push([{ ...v, x0: A.x, y0: A.y - 50, x1: Gv.x, y1: Gv.y }, { x: Gv.x + u.x * 64, y: Gv.y + u.y * 64 }]);
  });
  return { C, Cr, Gr, lado, varetas, angC, angG };
}

// A vareta que desce do vão do palco até "fim", no espaço do palco, desenhada na tela.
// "preto" ({ porao, t }): o preto sobe da ponta desta vareta até o assoalho conforme "porao" vai de
// 0 a 1 (acima de 1, ela já está preta inteira); aqui embaixo ele leva um fio de brilho, senão some no escuro.
function varetaNoPorao(v, fim, cy, alfa = 1, preto = null) {
  const dx = fim.x - v.x0, dy = fim.y - v.y0;
  if (fim.y <= Y_PORAO) return;
  const u = v.y0 >= Y_PORAO - 6 ? 0 : (Y_PORAO - 6 - v.y0) / dy;
  const x0 = v.x0 + dx * u, y0 = v.y0 + dy * u;
  if (alfa < 1) { g.save(); g.globalAlpha *= alfa; }
  const ate = preto && (preto.porao > 1 ? -1e9 : mistura(fim.y + 3, y0, preto.porao) - cy);
  vareta(x0, y0 - cy, fim.x, fim.y - cy, v.larg, v.ebano, true, preto && { ate, t: preto.t, brilho: true, grosso: 1.8 });
  if (alfa < 1) g.restore();
}

// Antes de cair: onde estava um ponto do boneco antes da queda (desfaz o tombo de desenhaFigura).
// As mãos de osso que largam ficam ali, abertas, enquanto as varetas despencam.
function antesDaQueda(f, est, P, cx) {
  const q = est.queda ?? 0;
  if (q <= 0) return P;
  const O = { x: f.x - cx, y: f.y - 16 * (est.fundo ?? 0) + (est.dy ?? 0) };
  const a = -q * 1.35 * (est.dirQueda ?? f.lado), c = Math.cos(a), sn = Math.sin(a);
  const dx = P.x - O.x, dy = P.y - (O.y + q * q * 340);
  return { x: O.x + dx * c - dy * sn, y: O.y + dx * sn + dy * c };
}

// ---------- os braços de osso ----------
// Depois que o tempo para, quem segura as varetas são braços de esqueleto que sobem do escuro. Cada
// osso é uma peça de papel com o contorno de um osso de verdade (as pontas largas, o meio fino, os
// calombos das juntas), com uma faixa de sombra de um lado e um fio de brilho do outro.
// Um osso longo de papel, deitado no eixo y de 0 a L. "wa", "wm" e "wb" são as meias-larguras na
// ponta de cima, no meio e na ponta de baixo; cada ponta alarga numa distância proporcional à
// própria largura. "curva" entorta o meio do osso para +x (fração do comprimento).
function larguraOsso(L, wa, wm, wb, y) {
  const ea = Math.exp(-((y / (2.1 * wa)) ** 2)), eb = Math.exp(-(((L - y) / (2.1 * wb)) ** 2));
  return wm + (wa - wm) * ea + (wb - wm) * eb;
}
// As pontas, sempre de (w, 0) a (-w, 0) e saindo para +y:
//   cabeca   redonda          condilos  dois calombos com um vão no meio
//   gancho   o olécrano da ulna, com o encaixe do úmero do lado -x
//   radio    larga e reta, com a ponta do estiloide do lado -x
//   disco    a cabeça do rádio, um disco depois do pescoço
//   tufo     a ponta do dedo, em pá          plana  quase reta
function pontaDeOsso(tipo, w) {
  const p = [];
  if (tipo === 'cabeca') for (let i = 1; i < 9; i++) { const a = i / 9 * Math.PI; p.push([Math.cos(a) * w * 1.04, Math.sin(a) * w * 0.98]); }
  else if (tipo === 'condilos') {
    for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI * 0.82; p.push([w * 0.47 + Math.cos(a) * w * 0.55, Math.sin(a) * w * 0.6]); }
    p.push([w * 0.02, w * 0.24]);
    for (let i = 0; i <= 5; i++) { const a = Math.PI * 0.18 + i / 5 * Math.PI * 0.82; p.push([-w * 0.5 + Math.cos(a) * w * 0.5, Math.sin(a) * w * 0.5]); }
  } else if (tipo === 'gancho') {
    p.push([w * 1.12, w * 0.7], [w * 1.02, w * 1.55], [w * 0.55, w * 2.2], [-w * 0.15, w * 2.35], [-w * 0.72, w * 2.05], [-w * 0.95, w * 1.6],
      [-w * 0.5, w * 1.38], [-w * 0.28, w * 1.0], [-w * 0.4, w * 0.6], [-w * 1.25, w * 0.32]);
  } else if (tipo === 'radio') {
    p.push([w * 1.02, w * 0.22], [w * 0.62, w * 0.42], [0, w * 0.4], [-w * 0.62, w * 0.5], [-w * 1.1, w * 0.95], [-w * 1.12, w * 0.32]);
  } else if (tipo === 'disco') {
    p.push([w * 1.3, w * 0.2], [w * 1.36, w * 0.85], [w * 0.95, w * 1.12], [-w * 0.95, w * 1.12], [-w * 1.36, w * 0.85], [-w * 1.3, w * 0.2]);
  } else if (tipo === 'tufo') {
    p.push([w * 1.25, w * 0.5], [w * 1.0, w * 1.25], [w * 0.3, w * 1.6], [-w * 0.3, w * 1.6], [-w * 1.0, w * 1.25], [-w * 1.25, w * 0.5]);
  } else p.push([w * 0.7, w * 0.4], [-w * 0.7, w * 0.4]);
  return p;
}
function perfilOsso(L, wa, wm, wb, pa, pb, curva = 0) {
  const n = Math.max(5, Math.round(L / 4)), dir = [], esq = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = t * L, w = larguraOsso(L, wa, wm, wb, y), c = curva * L * Math.sin(Math.PI * t);
    dir.push([c + w, y]); esq.push([c - w, y]);
  }
  return [...dir, ...pontaDeOsso(pb, wb).map(([x, y]) => [x, L + y]), ...esq.reverse(), ...pontaDeOsso(pa, wa).map(([x, y]) => [-x, -y])];
}
// uma faixa ao longo do osso, entre as frações "de" e "ate" da meia-largura (-1 é a borda -x),
// afinando nas pontas: a sombra de um lado e o brilho do outro
function faixaOsso(L, wa, wm, wb, curva, de, ate, y0 = 0.1, y1 = 0.9) {
  const n = Math.max(5, Math.round(L / 5)), a = [], b = [];
  for (let i = 0; i <= n; i++) {
    const t = mistura(y0, y1, i / n), y = t * L, w = larguraOsso(L, wa, wm, wb, y), c = curva * L * Math.sin(Math.PI * t);
    const afina = Math.sqrt(Math.sin(Math.PI * i / n));
    a.push([c + de * w, y]); b.push([c + mistura(de, ate, afina) * w, y]);
  }
  return [...a, ...b.reverse()];
}

// A mão fechada na vareta é desenhada em "unidades de mão" (ESC_MAO px cada), no sistema da vareta:
// a vareta no eixo y (para baixo), a mão vindo do lado +x. Fechada, as falanges de cima de cada dedo
// passam na frente da vareta e as outras dobram por trás dela.
const ESC_MAO = 2.0, PULSO = [25, 9];
const MAO = {
  // pontos (fechada) no sistema da vareta: base do metacarpo, nó do dedo e a dobra do meio
  dedos: [
    { base: [17.43, 1.73], no: [6.4, -6.8], dobra: [-6.0, -5.6], meio: [5.6, 7.0], ponta: [3.8, 5.0], abre: 0.16 },
    { base: [16.33, 3.97], no: [6.4, -2.4], dobra: [-6.6, -1.2], meio: [6.0, 8.0], ponta: [4.0, 5.4], abre: 0.06 },
    { base: [15.18, 6.31], no: [5.6, 1.9], dobra: [-6.0, 3.0], meio: [5.6, 7.6], ponta: [3.8, 5.2], abre: -0.06 },
    { base: [14.49, 8.64], no: [4.4, 5.9], dobra: [-4.8, 6.9], meio: [4.6, 5.4], ponta: [3.2, 4.6], abre: -0.24 },
  ],
  // o polegar: base no trapézio, e os três ossos fechados por cima da vareta
  polegar: { base: [21.5, -1.2], pts: [[13.0, -9.2], [4.2, -9.8], [-2.2, -8.0]], aberto: [-1.31, -1.22, -1.15] },
  // o oco da mão fechada (a sombra de dentro do punho)
  oco: [[7.4, -8.4], [0, -8.6], [-6.4, -7.4], [-8.0, -1.4], [-7.0, 4.6], [-5.4, 8.8], [0, 9.6], [5.6, 8.6], [8.2, 2.0]],
  // os ossinhos do carpo: centro (no sistema da vareta), raios e giro
  carpo: [[23.7, 4.4, 2.5, 1.7, -0.5], [22.6, 7.1, 2.0, 1.8, 0], [20.8, 9.8, 1.8, 1.6, 0.3], [18.9, 11.1, 1.35, 1.3, 0],
    [21.2, 0.9, 1.9, 1.6, -0.6], [19.7, 3.1, 1.6, 1.55, 0], [18.3, 5.5, 2.4, 1.7, -0.45], [17.4, 8.2, 2.0, 1.7, 0.2]],
};
// medidas e ângulos da mão fechada, calculados uma vez a partir dos pontos
{
const angulo = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const distancia = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
for (const d of MAO.dedos) {
  d.L = [distancia(d.base, d.no), distancia(d.no, d.dobra), d.meio[1], d.ponta[1]];
  d.Lf = [d.L[0], d.L[1], d.meio[0], d.ponta[0]];    // fechada: o meio e a ponta encurtam, vão para trás
  const a0 = angulo(d.base, d.no);
  let a1 = angulo(d.no, d.dobra); while (a1 > a0) a1 -= Math.PI * 2;
  d.Af = [a0, a1, a1 - 2.68, a1 - 3.04];              // dobrando para trás da vareta, sempre para o mesmo lado
  d.Aa = [a0, a0 + d.abre - 0.08, a0 + d.abre - 0.2, a0 + d.abre - 0.3];
}
const p = MAO.polegar, q = [p.base, ...p.pts];
p.L = [0, 1, 2].map(i => distancia(q[i], q[i + 1]));
p.Af = [0, 1, 2].map(i => angulo(q[i], q[i + 1]));
for (let i = 1; i < 3; i++) while (p.Af[i] > p.Af[i - 1]) p.Af[i] -= Math.PI * 2;
}

function criaOssosDoBraco(r) {
  const o = { dl: (r() - 0.5) * 6 };
  const tom = (d = 0, s = 0) => cor(OSSO, o.dl + d, s);
  const longo = (L, wa, wm, wb, pa, pb, curva) => ({
    L, osso: peca(perfilOsso(L, wa, wm, wb, pa, pb, curva), tom(-4), r, 0.3, 4),
    sombra: peca(faixaOsso(L, wa, wm, wb, curva, -1, -0.3), tom(-24, -6), r, 0.25, 5),
    brilho: peca(faixaOsso(L, wa, wm, wb, curva, 0.3, 0.62, 0.16, 0.84), tom(9), r, 0.15, 5),
  });
  o.umero = longo(208, 8.6, 3.9, 8.4, 'condilos', 'cabeca', -0.012);
  o.ulna = longo(138, 2.7, 2.15, 5.0, 'cabeca', 'gancho', 0);
  o.radio = longo(135, 5.4, 2.3, 2.6, 'radio', 'disco', 0.032);
  // a mão, em unidades de mão
  const gap = 0.45;
  const curto = (L, wa, wm, wb, pa, pb, d) => peca(perfilOsso(L - 2 * gap, wa, wm, wb, pa, pb), tom(d), r, 0.1, 1.6);
  // o carpo: os oito ossinhos em duas peças, uma por fileira (menos peças para desenhar)
  o.carpo = [0, 4].map((i0, n) => {
    const fila = { cam: new Path2D(), cor: tom(-3 - 4 * n) };
    MAO.carpo.slice(i0, i0 + 4).forEach(([cx, cy, rx, ry, gr]) => {
      const c = Math.cos(gr), sn = Math.sin(gr);
      const pts = elipse(0, 0, rx * (0.92 + r() * 0.16), ry * (0.92 + r() * 0.16), 11).map(([x, y]) => [cx + x * c - y * sn, cy + x * sn + y * c]);
      fila.cam.addPath(peca(pts, fila.cor, r, 0.12, 1.4).cam);
    });
    return fila;
  });
  o.dedos = MAO.dedos.map(d => [
    curto(d.L[0], 1.6, 0.9, 1.7, 'plana', 'cabeca', -2),
    curto(d.L[1], 1.5, 0.8, 1.25, 'plana', 'condilos', 1),
    curto(d.L[2], 1.25, 0.7, 1.05, 'plana', 'condilos', 3),
    curto(d.L[3], 1.05, 0.5, 0.8, 'plana', 'tufo', 4),
  ]);
  // as mesmas peças no tom de sombra, para quando dobram por trás da vareta
  o.escuros = o.dedos.map(dd => dd.map(pc => ({ cam: pc.cam, cor: tom(-26, -4) })));
  o.polegar = [curto(MAO.polegar.L[0], 1.7, 1.05, 1.5, 'plana', 'cabeca', -3), curto(MAO.polegar.L[1], 1.4, 0.92, 1.15, 'plana', 'condilos', 0),
    curto(MAO.polegar.L[2], 1.1, 0.6, 0.85, 'plana', 'tufo', 3)];
  return o;
}

// o cotovelo: dois ossos de comprimento Lf (antebraço) e Lh (úmero) entre o pulso e o ombro,
// dobrando para fora (+x no sistema da vareta)
function cotoveloDeOsso(Wr, S, Lf, Lh) {
  const dx = S.x - Wr.x, dy = S.y - Wr.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const dd = limita(d, Math.abs(Lf - Lh) + 1, Lf + Lh - 1);
  const a = (Lf * Lf - Lh * Lh + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, Lf * Lf - a * a));
  let nx = -uy, ny = ux;
  if (nx < 0) { nx = -nx; ny = -ny; }
  return { x: Wr.x + ux * a + nx * h, y: Wr.y + uy * a + ny * h };
}
// do palco para o sistema da vareta que passa em P com ângulo "ang" (a mão do lado l)
function paraVareta(P, ang, l, Q) {
  const dx = Q.x - P.x, dy = Q.y - P.y, c = Math.cos(ang), s = Math.sin(ang);
  return { x: l * (c * dx - s * dy), y: s * dx + c * dy };
}

// A pose de um braço: P é a pegada na vareta (no palco), S o ombro, que não se vê, "ang" a direção
// da vareta (0 é vertical) e l o lado de onde vem a mão. "abre" 0 a 1: fechada na vareta ou aberta.
function poseDoBraco(k, P, S, ang, l, abre) {
  const O = porao.ossos[k % 5];
  const Wr = { x: PULSO[0] * ESC_MAO, y: PULSO[1] * ESC_MAO };
  const s = paraVareta(P, ang, l, S);
  const E = cotoveloDeOsso(Wr, s, 138, O.umero.L);
  const giraToda = 0.5 + 0.2 * acaso(k, 31);
  return { k, P, ang, l, ab: abre, Wr, E, S: s, giraToda, gira: abre * giraToda };
}

function poeOsso(M, pc, x, y, dir, esc = 1, sy = 1, opc) {
  g.setTransform(M); g.translate(x, y); g.rotate(dir - Math.PI / 2);
  if (esc !== 1 || sy !== 1) g.scale(esc, esc * sy);
  poe(pc, opc);
}
function poeLongo(M, b, x, y, dir) {
  poeOsso(M, b.osso, x, y, dir);
  poeOsso(M, b.sombra, x, y, dir, 1, 1, { semSombra: true, liso: true });
  poeOsso(M, b.brilho, x, y, dir, 1, 1, { semSombra: true, liso: true });
}

// "tras": o úmero, o antebraço e as pontas dos dedos que dobram por trás da vareta;
// "frente": o carpo, os metacarpos, as primeiras falanges e o polegar, que passam na frente dela.
function desenhaBracoDeOsso(pose, base, passe) {
  const O = porao.ossos[pose.k % 5], { Wr, E, S, ab, l, k } = pose, e = ESC_MAO;
  g.setTransform(base); g.translate(pose.P.x, pose.P.y); g.rotate(-pose.ang); g.scale(l, 1);
  const M = g.getTransform();
  // a mão gira em volta do pulso quando abre, e os dedos esticam
  const hr = pose.gira, ch = Math.cos(hr), sh = Math.sin(hr);
  const naMao = ([x, y]) => {
    const dx = x * e - Wr.x, dy = y * e - Wr.y;
    return [Wr.x + dx * ch - dy * sh, Wr.y + dx * sh + dy * ch];
  };
  if (passe === 'tras') {
    // o úmero, do cotovelo para o ombro
    poeLongo(M, O.umero, E.x, E.y, Math.atan2(S.y - E.y, S.x - E.x));
    // o antebraço: a ulna por dentro, o rádio por fora, do pulso ao cotovelo
    const af = Math.atan2(E.y - Wr.y, E.x - Wr.x), nx = Math.sin(af), ny = -Math.cos(af);
    poeLongo(M, O.ulna, Wr.x - nx * 2.4, Wr.y - ny * 2.4, af);
    poeLongo(M, O.radio, Wr.x + nx * 2.8, Wr.y + ny * 2.8, af);
  }
  // os dedos: cadeia de ossos a partir da base de cada metacarpo (a posição de cada osso)
  const ossosDosDedos = MAO.dedos.map((d, i) => {
    let [x, y] = naMao(d.base);
    const jit = (acaso(k, 40 + i) - 0.5) * 0.12, cadeia = [];
    for (let j = 0; j < 4; j++) {
      const a = hr + mistura(d.Af[j], d.Aa[j], ab) + jit * j;
      const L = mistura(d.Lf[j], d.L[j], ab) * e;
      cadeia.push([x + Math.cos(a) * 0.45 * e, y + Math.sin(a) * 0.45 * e, a, (L - 0.9 * e) / ((d.L[j] - 0.9) * e)]);
      x += Math.cos(a) * L; y += Math.sin(a) * L;
    }
    return cadeia;
  });
  const dedo = j => ossosDosDedos.forEach((c, i) => {
    const [x, y, a, sy] = c[j];
    poeOsso(M, O.dedos[i][j], x, y, a, e, sy, { liso: true });
    if (j >= 2 && ab < 1) { const a0 = g.globalAlpha; g.globalAlpha = a0 * (1 - ab); poe(O.escuros[i][j], { semSombra: true, liso: true }); g.globalAlpha = a0; }
  });
  if (passe === 'tras') {
    // o oco da mão fechada, escuro, com a vareta passando por dentro
    if (ab < 0.98) {
      g.setTransform(M); g.beginPath();
      MAO.oco.forEach((q, i) => { const [x, y] = naMao(q); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.closePath(); g.fillStyle = `rgba(8, 4, 12, ${0.62 * (1 - ab) ** 2})`; g.fill();
    }
    dedo(3); dedo(2); return;
  }
  // o carpo
  g.setTransform(M); g.translate(Wr.x, Wr.y); g.rotate(hr); g.translate(-Wr.x, -Wr.y); g.scale(e, e);
  for (const fila of O.carpo) poe(fila, { liso: true });
  dedo(0); dedo(1);
  // o polegar
  const p = MAO.polegar;
  let [x, y] = naMao(p.base);
  for (let j = 0; j < 3; j++) {
    const a = hr + mistura(p.Af[j], p.aberto[j] - pose.giraToda, ab), L = p.L[j] * e;
    poeOsso(M, O.polegar[j], x + Math.cos(a) * 0.45 * e, y + Math.sin(a) * 0.45 * e, a, e, 1, { liso: true });
    x += Math.cos(a) * L; y += Math.sin(a) * L;
  }
}

// ---------- a troca: um camponês tosse, cai, e outro pega as varetas ----------
// A tosse em T_TROCA e T_TROCA + 0,38; de 0,6 a 1,3 ele perde as forças e fica pendurado nas
// varetas, que descem com ele (o boneco afunda: moleza, em sketch.js). Atrás dele outro sobe do
// escuro e, em T_TROCA + 2,2, pega as varetas mais acima e puxa o boneco de volta; o primeiro
// solta e cai para fora do quadro.
// [quando, força, sala, ordem do boneco]; sem sala, é o camponês da troca
const tosses = () => [[T_TROCA, 1], [T_TROCA + 0.38, 0.8], [52.9, 0.5, 2, 4], [57.9, 0.6, 2, 2], [125.6, 0.5, 3, 4], [96.0, 0.35, 3, 3]];
function tosse(t, f, A) {
  let k = 0;
  for (const [tt, forca, sala, ordem] of tosses()) {
    if (sala === undefined ? !A : f.sala !== sala || f.ordem !== ordem) continue;
    const u = t - tt;
    if (u > 0 && u < 0.5) k = Math.max(k, forca * Math.sin(Math.PI * Math.min(1, u / 0.12)) * Math.exp(-u * 5));
  }
  return k;
}

// ---------- a poeira do assoalho ----------
// Quem dança em cima pisa nas tábuas, e a cada passo forte cai poeira pelas frestas do vão onde as
// varetas passam, bem em cima de quem segura. Lá embaixo eles fecham os olhos quando ela chega no
// rosto. Tudo em tempo do mundo: com o tempo parado, a poeira para no ar.
// [de, até, compasso, quem pisa, chance de soltar poeira em cada compasso]
const TRECHOS_POEIRA = () => [
  [T_DENTRO + 0.8, PARADAS[0][0], 1.1, f => f !== morte && f !== prospero, 0.4],
  [PARADAS[0][1] + 0.2, MEIA_NOITE, 1.1, f => f !== morte && f !== prospero, 0.4],
  [T_MORTE, T_PRETA - 0.4, COMPASSO_P, f => f === morte, 1],
  [T_VALSA, T_SOLTA, COMPASSO_V, f => f === morte || f === prospero, 1],
  [T_DANCA_M, T_FIM_DANCA, COMPASSO_M, f => f === morte || f.sala === 5, 0.75],
];
const VIDA_POEIRA = 1.8;
// As poeiras deste boneco ainda no ar: [quando caiu, força].
function poeirasDe(f, w) {
  const r = [], id = f.id ?? 7;
  for (const [a, b, comp, quem, chance] of TRECHOS_POEIRA()) {
    if (w < a || w - VIDA_POEIRA > b || !quem(f)) continue;
    for (let n = Math.max(0, Math.floor((w - VIDA_POEIRA - a) / comp)); ; n++) {
      const tb = a + n * comp;
      if (tb > w || tb > b) break;
      if (acaso(id, n, 31) < chance) r.push([tb + 0.04, 1]);
    }
  }
  // o bote de Próspero, logo antes de o tempo parar: essa poeira fica parada no ar
  if (f === prospero && w >= 141.0 && w < 141.0 + VIDA_POEIRA) r.push([141.0, 1.6]);
  // quando o boneco cai, cai muita de uma vez
  if (f !== morte) {
    const tq = (f === prospero ? T_SOLTA + 0.1 : quandoCai(f)) + 0.12;
    if (w >= tq && w < tq + VIDA_POEIRA) r.push([tq, 2.6]);
  }
  return r;
}
// onde cada vareta atravessa o vão do palco
const noVaoX = v => v.x0 + (v.x1 - v.x0) * (Y_VIGA - v.y0) / ((v.y1 - v.y0) || 1);
// a altura da poeira u segundos depois de cair: devagar, como poeira, não como pedra
const quedaDaPoeira = (u, b) => (34 + 40 * b) * u + (150 + 110 * b) * u * u;
function poeiraDoAssoalho(porDono, w, cf, acesa, base) {
  g.setTransform(base);
  g.globalCompositeOperation = 'screen';
  for (const [f, vs] of porDono) {
    if (!f || !vs.length) continue;
    const ps = poeirasDe(f, w);
    if (!ps.length) continue;
    const xs = vs.slice(0, 3).map(noVaoX);
    const i = limita(Math.floor((xs[0] + cf) / RW), 0, PRETA);
    const luz = Math.max(0.55, acesa * chama(w, i));
    const rgb = SALAS[i].feixe;
    for (const [tb, forca] of ps) {
      const u0 = w - tb, semente = Math.floor(tb * 7) % 997;
      xs.forEach((xr, k) => {
        // a nuvem que solta da fresta, abrindo e sumindo
        if (u0 < 1.1) {
          const raio = (18 + 70 * u0) * (0.7 + 0.3 * Math.min(forca, 2)), cy0 = Y_VIGA + 10 + 40 * u0;
          const rg = g.createRadialGradient(xr, cy0, 0, xr, cy0, raio);
          rg.addColorStop(0, `rgba(${rgb}, ${(0.2 * luz * Math.min(forca, 2) * (1 - u0 / 1.1)).toFixed(3)})`);
          rg.addColorStop(1, `rgba(${rgb}, 0)`);
          g.fillStyle = rg; g.fillRect(xr - raio, cy0 - raio, raio * 2, raio * 2);
        }
        // o fio de areia logo que cai, e depois os grãos se espalhando
        if (u0 < 0.7) {
          const topo = Y_VIGA + 2 + quedaDaPoeira(Math.max(0, u0 - 0.3), 0.5);
          g.strokeStyle = `rgba(${rgb}, ${(0.5 * luz * Math.min(1, forca) * (1 - u0 / 0.7)).toFixed(3)})`;
          g.lineWidth = 1.8;
          g.beginPath(); g.moveTo(xr, topo); g.lineTo(xr + 2, Y_VIGA + 2 + quedaDaPoeira(u0, 0.5)); g.stroke();
        }
        const n = Math.round(12 * forca);
        for (let m = 0; m < n; m++) {
          const a = acaso(semente + k * 13, m, 41), b = acaso(m, semente, 43), c = acaso(k, m, semente);
          const u = u0 - 0.14 * c;
          if (u <= 0 || u > VIDA_POEIRA) continue;
          const y = Y_VIGA + 2 + quedaDaPoeira(u, b);
          const x = xr + (a - 0.5) * (10 + 34 * forca * u) + Math.sin(u * 3 + m) * 3;
          const vy = 34 + 40 * b + 2 * (150 + 110 * b) * u;
          const alfa = 0.95 * luz * (1 - u / VIDA_POEIRA) * (1 - 0.45 * suave(Y_VIGA, Y_VIGA + 520, y));
          const tam = 1.8 + 1.6 * c;
          g.fillStyle = `rgba(${rgb}, ${alfa.toFixed(3)})`;
          g.fillRect(x, y, tam, tam + vy * 0.012);
        }
      });
    }
  }
  g.globalCompositeOperation = 'source-over';
}
// 0 a 1: a poeira deste boneco chegando no rosto de quem segura (ele fecha os olhos e vira a cara)
function poeiraNoRosto(f, w) {
  let k = 0;
  for (const [tb, forca] of poeirasDe(f, w)) {
    if (forca > 1) continue;
    const u = w - tb;
    if (u > 0.5 && u < 1.15) k = Math.max(k, Math.sin(Math.PI * (u - 0.5) / 0.65));
  }
  return k;
}

// ---------- a vela ----------
// Na perseguição, um camponês sem boneco vem atrás das varetas pretas do mascarado com um toco de
// vela, para ver quem as segura. Levanta a vela até a ponta delas: não tem ninguém. A chama deita
// para o lado delas e apaga, sobe um fio de fumaça e ele fica para trás, no escuro.
const VELA = { vem: 123.4, chega: 126.0, ergue: [125.5, 126.35], deita: [126.85, 127.3], apaga: 127.38, recua: [127.5, 128.3] };
const ID_VELA = 9001;
function chamaDaVela(w) {
  return (1 - suave(VELA.apaga - 0.03, VELA.apaga + 0.07, w)) * suave(VELA.vem - 0.3, VELA.vem, w);
}
// Desenha o camponês da vela e devolve onde está a chama (no espaço do porão), para a luz.
function desenhaVela(vm, cx, w, base) {
  if (!vm || w < VELA.vem - 0.3 || w > VELA.recua[1] + 1.5) return null;
  const T = titereiro(ID_VELA);
  const corpo = vm[0];
  const ponta = { x: corpo.x1, y: corpo.y1 };
  // vem por trás dos outros até o vão entre as varetas dele, onde devia estar quem segura; quando
  // a vela apaga, para, recua um passo, e a câmera o deixa para trás
  const xw = xDaMorte(Math.min(w, VELA.apaga)) + mistura(-330, 30, suave(VELA.vem, VELA.chega, w)) - 46 * suave(VELA.recua[0], VELA.recua[1], w);
  const anda = w < VELA.apaga ? 1 - suave(VELA.chega - 0.4, VELA.chega, w) * 0.7 : 0;
  const S = { x: xw - cx, y: 960 + 3 * Math.abs(Math.sin(w * 5.2)) * anda };
  const ergue = suave(VELA.ergue[0], VELA.ergue[1], w) * (1 - 0.75 * suave(VELA.recua[0], VELA.recua[1], w));
  // a vela baixa, na frente do peito; erguida, ao lado da vareta do corpo dele, acima da cabeça
  const baixa = { x: S.x + 42, y: S.y + 62 };
  const alto = { x: ponta.x + 8, y: 872 };
  const mao = { x: mistura(baixa.x, alto.x, ergue), y: mistura(baixa.y, alto.y, ergue), w: 1 };
  const o = { cabeca: -0.04 - 0.08 * ergue, tomba: -0.14 * suave(VELA.recua[0], VELA.recua[1], w) };
  const [esq, dir] = desenhaTitereiro(T, S, [null, mao], base, o);
  poePunho(esq);
  // o punho por trás, a vela, e os dedos por cima dela
  const [m, punho, dedos] = dir;
  g.setTransform(m); poe(punho);
  const P = base.inverse().transformPoint(m.transformPoint(new DOMPoint(0, 2)));   // de volta ao espaço do porão
  g.setTransform(base); g.translate(P.x, P.y); g.scale(T.s * 0.8, T.s * 0.8);
  poe(porao.vela.cera); poe(porao.vela.pingo, { semSombra: true }); poe(porao.vela.pavio, { semSombra: true, liso: true });
  g.setTransform(m); poe(dedos, { semSombra: true });
  return { x: P.x, y: P.y - 31 * T.s * 0.8, ponta };
}
// A chama, a luz dela e, depois que apaga, a fumaça (por cima do escuro). "naLuz" desenha o que
// fica na frente da luz e atrás da chama (as varetas pretas, contra o brilho).
function luzDaVela(V, w, base, naLuz) {
  const k = chamaDaVela(w), deita = suave(VELA.deita[0], VELA.deita[1], w);
  g.setTransform(base);
  if (k > 0.001) {
    const tremor = 1 + 0.08 * Math.sin(w * 23) + 0.05 * Math.sin(w * 37 + 1) + 0.25 * deita * Math.sin(w * 51);
    g.globalCompositeOperation = 'screen';
    const raio = 340 * (0.9 + 0.1 * tremor) * (1 - 0.35 * deita);
    const rg = g.createRadialGradient(V.x, V.y, 0, V.x, V.y, raio);
    rg.addColorStop(0, `rgba(255, 176, 96, ${(0.8 * k * tremor).toFixed(3)})`);
    rg.addColorStop(0.15, `rgba(245, 136, 64, ${(0.34 * k * tremor).toFixed(3)})`);
    rg.addColorStop(0.5, `rgba(220, 100, 44, ${(0.1 * k).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(200, 90, 40, 0)');
    g.fillStyle = rg; g.fillRect(V.x - raio, V.y - raio, raio * 2, raio * 2);
    // o miolo da luz, bem perto da chama
    g.globalCompositeOperation = 'lighter';
    const mi = g.createRadialGradient(V.x, V.y - 6, 0, V.x, V.y - 6, 46);
    mi.addColorStop(0, `rgba(255, 200, 130, ${(0.45 * k * tremor).toFixed(3)})`);
    mi.addColorStop(1, 'rgba(255, 160, 80, 0)');
    g.fillStyle = mi; g.fillRect(V.x - 46, V.y - 52, 92, 92);
    g.globalCompositeOperation = 'source-over';
    naLuz();
    g.setTransform(base);
    // a chama: uma gota que deita para o lado das varetas e afina antes de apagar
    const alt = 22 * k * tremor * (1 + 0.5 * deita), larg = 6.2 * k * (1 - 0.3 * deita), dx = 16 * deita * k;
    g.translate(V.x, V.y);
    const gd = g.createLinearGradient(0, 2, 0, -alt);
    gd.addColorStop(0, 'rgba(120, 140, 255, 0.9)'); gd.addColorStop(0.25, 'rgba(255, 236, 170, 1)'); gd.addColorStop(1, 'rgba(255, 150, 60, 0.8)');
    g.fillStyle = gd;
    g.beginPath();
    g.moveTo(0, 3);
    g.bezierCurveTo(larg * 1.4, 1, larg + dx * 0.5, -alt * 0.5, dx, -alt);
    g.bezierCurveTo(-larg + dx * 0.4, -alt * 0.45, -larg * 1.4, 1, 0, 3);
    g.fill();
  }
  // a fumaça sobe e vai para o lado das varetas
  const u = w - VELA.apaga;
  if (u > 0 && u < 2.2) {
    g.setTransform(base);
    g.strokeStyle = `rgba(190, 180, 172, ${(0.42 * (1 - u / 2.2)).toFixed(3)})`;
    g.lineWidth = 1.6;
    g.beginPath();
    const alto = Math.min(1, u * 1.6) * 230;
    for (let n = 0; n <= 16; n++) {
      const h = n / 16;
      const x = V.x + h * 40 * Math.min(1, u) + Math.sin(h * 7 - u * 3) * 7 * h;
      const y = V.y - h * alto;
      n ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
}

// ---------- o quadro do porão ----------

// A câmera desce: a imagem do palco sobe "cy" e o porão aparece embaixo. Devolve a luz do filtro
// com os vitrais subindo junto e o foco aberto para pegar os dois andares.
function desceAoPorao(luz, cam, t, w) {
  const cy = Math.round(cam.cy);
  palcoCtx.globalCompositeOperation = 'copy';
  palcoCtx.drawImage(drawingContext.canvas, 0, 0);
  g = drawingContext;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.drawImage(palcoCv, 0, -cy);
  desenhaPorao(cam.cx, cy, t, w);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const k = suave(0, 240, cy);
  return { ...luz, luzes: luz.luzes.map(l => ({ ...l, y: l.y - cy })), foco: [mistura(0.6, 0.5, k), mistura(1, 0.4, k)] };
}

function desenhaPorao(cx, cy, t, w) {
  const Q = quadro, base = new DOMMatrix([1, 0, 0, 1, 0, -cy]), topo = Y_PORAO - cy;
  cabecaDaMenina = null;
  const ossos = w > T_PARA, acesa = Q.acesa, parado = Q.c.parado;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.beginPath(); g.rect(0, topo, W, H - topo); g.clip();
  g.setTransform(base);

  // a parede do fundo, os esteios e o chão
  porao.parede.setTransform(new DOMMatrix([1, 0, 0, 1, -((cx * P_PAREDE) % LADRILHO), Y_PORAO]));
  g.fillStyle = porao.parede; g.fillRect(0, Y_PORAO, W, ALTO_PORAO);
  for (let X = 300; X < 9000; X += 760) {
    const x = X - cx * P_ESTEIO;
    if (x < -180 || x > W + 180) continue;
    g.setTransform(base); g.translate(x, Y_VIGA - 8);
    for (const pc of porao.esteio.mao) poe(pc);
    poe(porao.esteio.poste); poe(porao.esteio.veio, { semSombra: true, liso: true }); poe(porao.esteio.capitel); poe(porao.esteio.base);
  }
  g.setTransform(base);
  porao.chao.setTransform(new DOMMatrix([1, 0, 0, 1, -(cx % LADRILHO), Y_PISO - 14]));
  g.fillStyle = porao.chao; g.fillRect(0, Y_PISO - 14, W, porao.ALTO_CHAO);

  // as varetas de cada boneco, agrupadas por dono
  const porDono = new Map();
  for (const v of Q.varetas) { if (!porDono.has(v.dono)) porDono.set(v.dono, []); porDono.get(v.dono).push(v); }
  const xMorte = Q.em ? Q.em.x - cx : -9999;
  const medo = Q.em && w >= T_MORTE && w < T_PRETA + 1 ? 1 : 0;

  // a barra do manto, com o tempo parado: passa por trás deles, entre os braços
  const s = t - T_PARA;
  if (s >= 0 && s < D_PARA) { g.setTransform(1, 0, 0, 1, 0, 0); desenhaBarra(s, cy); g.setTransform(base); }
  const punhos = [], varetasAqui = [], maosDeOsso = [];
  const xTroca = figuraDaTroca();
  // na perseguição, o camponês da vela, atrás dos outros
  const V = medo ? desenhaVela(porDono.get(morte), cx, w, base) : null;
  for (const [f, vs] of porDono) {
    if (!f || f === morte || !vs.length) continue;
    const est = Q.ests.get(f) || {};
    const q = est.queda ?? 0;
    const troca = f === xTroca && !ossos ? w - T_TROCA : -1;
    // a menina é pequena e segura as varetas do Próspero bem mais acima
    const pg = pegadas(f, vs, est, cx, troca > 2.2 ? 46 : f === prospero ? 110 : 0);
    // o preto que sobe pelas varetas (contagio, em sketch.js): aqui embaixo, das pontas até o assoalho
    const ct = contagio(f, w, t);
    const preto = ct && { porao: ct.palco > 0 ? 2 : ct.porao, t: ct.t };
    // as varetas, apagando quando o boneco despenca
    for (const [v, fim] of pg.varetas) varetasAqui.push([v, fim, 1 - suave(0.35, 0.8, q), preto]);
    if (ossos) {
      // mãos de osso: seguram até o boneco cair; aí abrem, ficam onde estavam e afundam no escuro;
      // no fim, enquanto a câmera desce, a terra as puxa para baixo, umas antes das outras
      // os dois braços de cada boneco são de um mesmo esqueleto: os ombros ficam lá embaixo, no escuro,
      // entre as duas mãos, e os cotovelos abrem para fora
      const e = enterra(w, f), abre = limita(q * 10, 0, 1) * (1 - 0.7 * suave(0, 0.35, e)), afunda = 260 * suave(0.45, 1, q) + 720 * e;
      const par = [[pg.Cr, pg.angC], [pg.Gr, pg.angG]].sort((a, b) => a[0].x - b[0].x);
      const xm = (par[0][0].x + par[1][0].x) / 2, ys = Math.max(par[0][0].y, par[1][0].y) + 300 + 26 * acaso(f.id, 21) + afunda;
      const meioOmbro = 30 + 8 * acaso(f.id, 22);
      g.save(); cortaNoChao(base);
      par.forEach(([P, ang], n) => {
        const l = n ? 1 : -1, pose = poseDoBraco(f.id * 3 + n, { x: P.x, y: P.y + afunda }, { x: xm + l * meioOmbro, y: ys }, ang, l, abre);
        desenhaBracoDeOsso(pose, base, 'tras');
        maosDeOsso.push(pose);
      });
      g.restore();
      // o que sobrou de quem segurava (o da menina fica onde o Próspero caiu: mais abaixo)
      if (f === prospero) continue;
      const T = titereiro(f.id * 7);
      g.setTransform(base); g.translate(f.x0 - cx + 20 * (acaso(f.id, 8) - 0.5), Y_PISO + 4); g.scale(T.s, T.s);
      poe(T.p.trapoCapuz); poe(T.p.trapo);
      continue;
    }
    // o camponês: uma mão na vareta do corpo e a outra nas das mãos
    const T = titereiro(f.id * 7 + (troca > 2.2 ? 1 : 0));
    const alvos = [pg.C, pg.Gr].sort((a, b) => a.x - b.x).map(P => ({ ...P, w: 1 }));
    const resp = Math.sin(w * 1.7 + T.fase) * 2.2 * (1 - parado);
    const S = { x: (pg.C.x + pg.Gr.x) / 2, y: Math.max(pg.C.y, pg.Gr.y) + 100 * T.s + resp };
    const o = { cabeca: -0.06 - 0.06 * parado, tosse: tosse(w, f, troca >= 0 && troca < 2.2) };
    // a poeira do assoalho chegando no rosto: fecha os olhos e vira a cara
    const pz = parado ? 0 : poeiraNoRosto(f, w);
    if (pz > 0) { o.fecha = pz > 0.2 ? 1 : 0; o.cabeca += 0.16 * pz * (acaso(f.id, 9) < 0.5 ? -1 : 1); }
    // longe das varetas pretas do mascarado, que passam sem ninguém
    if (medo) { const dx = S.x - xMorte; o.tomba = 0.2 * Math.sign(dx) * Math.exp(-((dx / 240) ** 2)); }
    if (troca > 0.5 && troca < 3.2) {
      // B sobe do escuro por trás e pega as varetas mais acima; A, que segurava pendurado, solta e afunda
      const TB = titereiro(f.id * 7 + 1), TA = titereiro(f.id * 7);
      const pgB = troca > 2.2 ? pg : pegadas(f, vs, est, cx, 46);
      const alvB = [pgB.C, pgB.Gr].sort((a, b) => a.x - b.x);
      const vem = suave(1.15, 2.0, troca), pega = suave(1.7, 2.12, troca);
      const SB = { x: (pgB.C.x + pgB.Gr.x) / 2 + 52 * (1 - suave(2.2, 2.9, troca)), y: Math.max(pgB.C.y, pgB.Gr.y) + 100 * TB.s + 300 * (1 - vem) + resp };
      if (vem > 0) punhos.push(...desenhaTitereiro(TB, SB, alvB.map(P => ({ ...P, w: pega })), base, { cabeca: -0.08 }));
      const pgA = troca > 2.2 ? pegadas(f, vs, est, cx, 0) : pg;
      const alvA = [pgA.C, pgA.Gr].sort((a, b) => a.x - b.x);
      const cai = suave(0.6, 1.3, troca), solta = suave(2.2, 2.34, troca);
      const queda = troca > 2.25 ? 0.5 * 2600 * (troca - 2.25) ** 2 : 0;
      const SA = { x: S.x - 10 * solta, y: Math.max(pgA.C.y, pgA.Gr.y) + 100 * TA.s + 24 * cai + 6 * Math.sin(w * 31) * cai * (1 - solta) + queda };
      if (SA.y - 140 < Y_PISO) punhos.push(...desenhaTitereiro(TA, SA, alvA.map(P => ({ ...P, w: 1 - solta })), base, { ...o, tomba: 0.08 * cai + 0.3 * solta, cabeca: o.cabeca + 0.28 * cai, fecha: solta }));
      continue;
    }
    punhos.push(...desenhaTitereiro(T, S, alvos, base, o));
  }

  // as varetas pretas do mascarado: descem para o escuro e acabam no ar, sem mão nenhuma
  // (no fim elas vão depois do escuro, na frente da luz vermelha do chão)
  const vm = porDono.get(morte), fim = luzFinal(w);
  if (vm && fim <= 0.01) vm.forEach((v, k) => varetaDaMorteNoPorao(v, k, cy, w));

  for (const [v, fim, alfa, preto] of varetasAqui) if (alfa > 0.01) varetaNoPorao(v, fim, cy, alfa, preto);
  for (const pu of punhos) poePunho(pu);
  g.save(); cortaNoChao(base);
  for (const pose of maosDeOsso) desenhaBracoDeOsso(pose, base, 'frente');
  g.restore();

  // o escuro: a luz vem de cima, pelo vão do palco, e não chega ao chão
  g.setTransform(base);
  g.globalCompositeOperation = 'multiply';
  const esc = g.createLinearGradient(0, Y_VIGA, 0, Y_PISO + 80);
  esc.addColorStop(0, 'rgb(255, 250, 244)');
  esc.addColorStop(0.28, 'rgb(205, 192, 182)');
  esc.addColorStop(0.62, 'rgb(128, 116, 110)');
  esc.addColorStop(0.9, 'rgb(84, 76, 74)');
  esc.addColorStop(1, 'rgb(70, 64, 62)');
  g.fillStyle = esc; g.fillRect(0, Y_PORAO, W, ALTO_PORAO);
  g.globalCompositeOperation = 'source-over';
  poeiraDoAssoalho(porDono, w, Q.cf, acesa, base);
  ratosNoPorao(cx, w, base);
  if (V) luzDaVela(V, w, base, () => { if (vm) vm.forEach((v, k) => varetaDaMorteNoPorao(v, k, cy, w)); });
  if (fim > 0.01 && Q.em) {
    luzDoFim(xMorte, fim, base);
    lencoNoChao(valsaFinal(T_SOLTA + 0.1).xP - cx + 30, fim, base);
    if (vm) vm.forEach((v, k) => varetaDaMorteNoPorao(v, k, cy, w));
    poeiraDoPouso(xMorte, w, base);
  }

  // a viga do assoalho, por cima de tudo, e a luz de cada sala vazando pelo vão
  g.setTransform(base);
  porao.viga.setTransform(new DOMMatrix([1, 0, 0, 1, -((cx * P_FRENTE) % LADRILHO), Y_PORAO]));
  g.fillStyle = porao.viga; g.fillRect(0, Y_PORAO, W, porao.ALTO_VIGA);
  luzDoVao(cx, Q.cf, w, acesa, porDono, base);
  g.restore();
}

// A luz de cada sala desce pelo vão do palco na cor do vitral dela, mais forte embaixo de cada
// boneco, onde as varetas abrem a fresta; com os braseiros apagando, apaga também.
function luzDoVao(cx, cf, w, acesa, porDono, base) {
  if (acesa <= 0.01) return;
  g.setTransform(base);
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i <= PRETA; i++) {
    const x0 = i * RW - cf, x1 = x0 + RW;
    if (x1 < -40 || x0 > W + 40) continue;
    const forca = acesa * chama(w, i) * (i === 4 ? 0.55 : i === PRETA ? 1.1 : 0.9);
    const gd = g.createLinearGradient(0, Y_VIGA - 4, 0, Y_VIGA + 300);
    gd.addColorStop(0, `rgba(${SALAS[i].feixe}, ${0.5 * forca})`);
    gd.addColorStop(0.12, `rgba(${SALAS[i].feixe}, ${0.2 * forca})`);
    gd.addColorStop(1, `rgba(${SALAS[i].feixe}, 0)`);
    g.fillStyle = gd; g.fillRect(x0, Y_VIGA - 4, RW, 304);
  }
  // os fachos embaixo de cada boneco
  for (const [f, vs] of porDono) {
    if (!vs.length) continue;
    const xs = vs.map(v => v.x1), xm = xs.reduce((a, b) => a + b, 0) / xs.length;
    const i = limita(Math.floor((xm + cf) / RW), 0, PRETA);
    const forca = acesa * chama(w, i) * (i === 4 ? 0.5 : 0.85) * (f === morte ? 0.7 : 1);
    const meia = 40 + 12 * acaso(f && f.id || 7, 6);
    const gd = g.createLinearGradient(0, Y_VIGA, 0, Y_VIGA + 470);
    gd.addColorStop(0, `rgba(${SALAS[i].feixe}, ${0.26 * forca})`);
    gd.addColorStop(1, `rgba(${SALAS[i].feixe}, 0)`);
    g.fillStyle = gd;
    g.beginPath();
    g.moveTo(xm - meia, Y_VIGA); g.lineTo(xm + meia, Y_VIGA); g.lineTo(xm + meia * 2.6 + 30, Y_VIGA + 470); g.lineTo(xm - meia * 2.6 - 30, Y_VIGA + 470);
    g.closePath(); g.fill();
    // poeira no facho (no tempo do mundo: com o tempo parado, ela para no ar)
    for (let k = 0; k < 7; k++) {
      const a = acaso(f && f.id || 7, k, 11);
      const yy = Y_VIGA + 20 + ((a * 400 + w * (8 + 10 * acaso(k, 3))) % 400);
      const xx = xm + (acaso(k, f && f.id || 7, 4) - 0.5) * (meia * 2 + (yy - Y_VIGA) * 0.5) + Math.sin(w * 0.7 + k) * 6;
      g.fillStyle = `rgba(${SALAS[i].feixe}, ${0.5 * forca * (1 - (yy - Y_VIGA) / 420)})`;
      g.fillRect(xx, yy, 1.8, 1.8);
    }
  }
  g.globalCompositeOperation = 'source-over';
}

// ---------- o fim: o porão vazio ----------

// Quanto a terra já puxou as mãos de osso de um boneco (0 a 1). Começa quando a câmera chega ao
// chão, umas antes das outras; acelera, como quem é arrastado, e os dedos se fecham no caminho.
// As últimas somem logo antes de as varetas do mascarado caírem.
function enterra(w, f) {
  const u = limita((w - 170.95 - 0.5 * acaso(f.id, 13)) / 1.1, 0, 1);
  return u * u;
}
// corta o que passa do chão de terra (em coordenadas do porão)
function cortaNoChao(base) {
  g.setTransform(base); g.beginPath(); g.rect(-400, Y_PORAO, W + 800, Y_PISO - 10 - Y_PORAO); g.clip();
}
// A luz vermelha da sala preta, que desce pelo vão onde ele estava e faz uma poça no chão: acende
// enquanto a câmera desce e apaga junto com a última legenda.
function luzFinal(w) {
  return suave(T_VAZIO + 1.0, T_CAEM + 0.2, w) * (1 - suave(T_APAGA + 4.2, T_APAGA + 8.4, w));
}
function luzDoFim(x, k, base) {
  const cor = SALAS[PRETA].feixe;
  g.setTransform(base);
  g.globalCompositeOperation = 'screen';
  g.filter = 'blur(16px)';
  const gd = g.createLinearGradient(0, Y_VIGA, 0, Y_PISO + 30);
  gd.addColorStop(0, `rgba(${cor}, ${0.07 * k})`);
  gd.addColorStop(0.7, `rgba(${cor}, ${0.2 * k})`);
  gd.addColorStop(1, `rgba(${cor}, ${0.34 * k})`);
  g.fillStyle = gd;
  g.beginPath();
  g.moveTo(x - 70, Y_VIGA); g.lineTo(x + 70, Y_VIGA); g.lineTo(x + 420, Y_PISO + 30); g.lineTo(x - 420, Y_PISO + 30);
  g.closePath(); g.fill();
  g.filter = 'none';
  // a poça: uma elipse baixa no chão de terra
  g.save(); g.translate(x, Y_PISO + 6); g.scale(1, 0.18);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 820);
  rg.addColorStop(0, `rgba(${cor}, ${0.85 * k})`);
  rg.addColorStop(0.45, `rgba(${cor}, ${0.36 * k})`);
  rg.addColorStop(1, `rgba(${cor}, 0)`);
  g.fillStyle = rg; g.fillRect(-820, -820, 1640, 1640);
  g.restore();
  g.globalCompositeOperation = 'source-over';
}
// O que ficou da menina, no chão onde o Próspero caiu: o vestido e o lenço vermelho, na poça de
// luz da sala preta (desenhado depois do escuro, com cores já apagadas, para aparecer na luz fraca).
// As varetas do mascarado caem por cima.
function lencoNoChao(x, k, base) {
  const T = titereiro(ID_MENINA);
  if (!T.p.lencoChao) {
    // as mesmas formas dos trapos, em cores mais escuras
    T.p.lencoChao = {
      vestido: { cam: T.p.trapo.cam, cor: cor(T.pano, 2) },
      lenco: { cam: T.p.trapoCapuz.cam, cor: cor(LENCO, 8, 10) },
      ponta: { cam: T.p.trapoPonta.cam, cor: cor(LENCO, 0, 10) },
    };
  }
  const L = T.p.lencoChao;
  g.setTransform(base); g.translate(x, Y_PISO + 4); g.scale(T.s * 1.3, T.s * 1.3);
  g.save(); g.globalAlpha = Math.min(1, k * 2.5);
  poe(L.vestido, { semSombra: true }); poe(L.ponta); poe(L.lenco);
  g.restore();
}
// a poeira que sobe quando cada vareta tomba e bate deitada no chão
function poeiraDoPouso(x, w, base) {
  g.setTransform(base);
  for (let k = 0; k < 3; k++) {
    const u = w - pousoDaVareta(k) - DEITA + 0.05;
    if (u < 0 || u > 1.6) continue;
    const lado = k === 1 ? 1 : -1;
    for (let n = 0; n < 20; n++) {
      const a = acaso(k, n, 17), b = acaso(n, k, 23);
      const px = x + lado * (60 + 820 * a) + (b - 0.5) * 70 * u;
      const py = Y_PISO - 8 - (30 + 60 * b) * (1 - Math.exp(-u * 3)) + 14 * u * u;
      g.fillStyle = `rgba(150, 96, 84, ${0.5 * (1 - u / 1.6)})`;
      g.fillRect(px, py, 2.2, 2.2);
    }
  }
}

// As varetas do mascarado no porão. Ninguém segura: elas descem pelo escuro e saem pela borda de
// baixo da tela; quando o chão aparece (o fim, no porão vazio), a ponta fica apoiada na terra. No
// fim (T_CAEM) elas tombam em volta da ponta, caem deitadas no chão e quicam um pouco.
const QUEDA_VARETA = [0, 0.17, 0.3], G_QUEDA = 2600;
const DEITA = 1.0;   // quanto uma vareta comprida leva para tombar da ponta até deitar
function quedaDaVareta(t, k) {
  const tau = t - (T_CAEM + QUEDA_VARETA[k]);
  return { tau, dy: tau > 0 ? 0.5 * G_QUEDA * tau * tau : 0 };
}
// até onde a ponta de baixo desce: 40 px abaixo da tela ou o chão de terra, o que vier antes
const fundoDaVareta = cy => Math.min(Y_PISO - 6, cy + H + 40);
function varetaDaMorteNoPorao(v, k, cy, w) {
  const { tau, dy } = quedaDaVareta(w, k);
  // o fim de baixo, sem a queda, esticado no rumo da vareta até o fundo
  const u = { x: v.x1 - v.x0, y: v.y1 - v.y0 }, d = Math.hypot(u.x, u.y) || 1;
  u.x /= d; u.y /= d;
  const y1 = v.y1 - dy, ext = Math.max(0, (fundoDaVareta(cy) - y1) / Math.max(u.y, 0.25));
  let A = { x: v.x0, y: v.y0 - dy }, B = { x: v.x1 + u.x * ext, y: y1 + u.y * ext };
  if (tau > 0) {
    const pouso = Y_PISO - 6 - B.y;                 // quanto falta para a ponta bater no chão
    const tPouso = Math.sqrt(2 * Math.max(pouso, 0) / G_QUEDA);
    const desce = Math.min(dy, pouso);
    A = { x: A.x, y: A.y + desce }; B = { x: B.x, y: B.y + desce };
    if (tau > tPouso) {
      // tomba em volta da ponta apoiada, cai deitada e quica um pouco
      const lado = k === 1 ? 1 : -1, uu = (tau - tPouso) / DEITA;
      let th = (Math.PI / 2 - 0.03) * Math.min(1, uu * uu);
      if (uu > 1) th -= 0.07 * Math.exp(-(uu - 1) * 6) * Math.abs(Math.sin((uu - 1) * 9));
      const rx = A.x - B.x, ry = A.y - B.y, c = Math.cos(lado * th), sn = Math.sin(lado * th);
      A = { x: B.x + rx * c - ry * sn, y: B.y + rx * sn + ry * c };
      A.y = Math.min(A.y, Y_PISO - 6);
      vareta(A.x, A.y - cy, B.x, B.y - cy, v.larg, true, false);
      return;
    }
    vareta(A.x, A.y - cy, B.x, B.y - cy, v.larg, true, false);
    return;
  }
  varetaNoPorao({ ...v }, B, cy);
}
// Quando a ponta de cada vareta do mascarado está no chão e ela começa a tombar (para o som e a
// poeira), em tempo do mundo. No plano final o chão aparece, então a ponta já está apoiada nele.
// Ela bate deitada DEITA segundos depois.
function pousoDaVareta(k) {
  const y = fundoDaVareta(descidaEm(filme(T_CAEM)));
  return T_CAEM + QUEDA_VARETA[k] + Math.sqrt(2 * Math.max(0, Y_PISO - 6 - y) / G_QUEDA);
}

// A barra do manto que passa entre os camponeses parados, da direita para a esquerda, na altura
// dos braços; para cima ela some no escuro, e nunca se vê quem a veste.
function desenhaBarra(s, cy) {
  const u = (s - 3.0) / 3.6;
  if (u <= 0 || u >= 1) return;
  const x = mistura(W + 300, -300, u), y = 790 - cy + 5 * Math.sin(s * 2.1);
  g.save();
  g.translate(x, y);
  g.transform(1, 0, 0.07 * Math.sin(s * 1.6) + 0.05, 1, 0, 0);   // a barra arrasta para trás e ondula
  g.globalAlpha = 0.92;
  g.drawImage(porao.barra, -260, 0);
  g.restore();
}
