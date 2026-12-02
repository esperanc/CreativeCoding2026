// ratos.js: os ratos de papel preto.
//
// Saem das manchas da peste na pilha de corpos (abertura.js), sobem o rochedo, entram no castelo
// pela boca de esgoto, ficam quase escondidos no baile e, à meia-noite, se atam pelo rabo na sala
// azul num rei dos ratos e viram o mascarado.
// Cada rato é um recorte de papel preto de perfil: corpo, orelha, olho vermelho, quatro patas que
// correm e o rabo, refeito a cada quadro. Não tem vareta: é o único bicho do filme que anda sozinho.

let FORMAS_RATO = null;

// Três recortes um pouco diferentes (lombo mais alto ou mais baixo, corpo mais comprido). O focinho
// aponta para +x e os pés ficam em y = 0.
function criaRatos() {
  const r = gerador(6161);
  FORMAS_RATO = [[0, 0], [2.5, 4], [-2, -3]].map(([alto, comp]) => ({
    corpo: peca([[-25 - comp, -5], [-26 - comp, -11], [-19 - comp * 0.5, -18 - alto], [-7, -22 - alto], [5, -21 - alto * 0.6], [14, -17.5], [21, -13], [28, -9], [33.5, -6], [35.5, -3.6], [32, -1.8], [23, -2.6], [12, -3.6], [-6, -4.2], [-19, -3.4]], '#150f15', r, 0.35, 5),
    orelha: peca(elipse(14.5, -19.5 - alto * 0.4, 4.4, 5.6, 10), '#4c3237', r, 0.25, 3),
    olho: [25, -11.5],
    rabo: 44 + comp * 1.5,
  }));
}

// Um rato. R: { x, y, a (para onde ele vai), s (escala), k (recorte), fase, corre (0 a 1),
// alfa, lado (para que lado ele fica de perfil quando sobe reto), tinta (0 a 1: vira o linho do
// manto), achata (0 a 1: se espreme contra os outros), olhoAceso, borda (um fio de luz no lombo),
// bordaCor, semRabo (o rabo dele é o comprido, atado no nó do rei dos ratos), sangue (0 a 1: molhado
// de sangue, os que saem da pilha) }.
// De perfil, quem vai para a esquerda é o mesmo recorte espelhado, nunca de cabeça para baixo.
function desenhaRato(R, t) {
  const F = FORMAS_RATO[R.k % 3], s = R.s ?? 1, corre = R.corre ?? 0;
  const c = Math.cos(R.a);
  const esq = Math.abs(c) < 0.3 ? (R.lado ?? 1) < 0 : c < 0;
  g.save();
  g.translate(R.x, R.y);
  const sy = s * (1 - 0.45 * (R.achata ?? 0));
  if (esq) { g.rotate(R.a - Math.PI); g.scale(-s, sy); } else { g.rotate(R.a); g.scale(s, sy); }
  if ((R.alfa ?? 1) < 1) g.globalAlpha *= R.alfa;
  const tinta = R.tinta ?? 0;
  const escuro = tinta > 0 ? `hsl(36, ${(14 * tinta).toFixed(1)}%, ${(6 + 54 * tinta).toFixed(1)}%)` : '#0e0a0e';

  // o rabo: fino, comprido, ondulando mais quando ele corre
  if (!R.semRabo) {
    const n = 10, L = F.rabo, onda = 3 + 9 * corre, vel = 3 + 8 * corre, pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      pts.push([-23 - L * u, -6.5 + 8 * u * u - (R.rabo ?? 0) * 18 * u + Math.sin(u * 3.4 - t * vel - R.fase) * onda * u]);
    }
    const ida = [], volta = [];
    for (let i = 0; i <= n; i++) {
      const [xa, ya] = pts[Math.max(0, i - 1)], [xb, yb] = pts[Math.min(n, i + 1)], [x, y] = pts[i];
      const d = Math.hypot(xb - xa, yb - ya) || 1, w = mistura(2.7, 0.45, i / n);
      ida.push([x - (yb - ya) / d * w, y + (xb - xa) / d * w]);
      volta.push([x + (yb - ya) / d * w, y - (xb - xa) / d * w]);
    }
    g.beginPath();
    ida.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    for (let i = volta.length - 1; i >= 0; i--) g.lineTo(volta[i][0], volta[i][1]);
    g.closePath();
    g.fillStyle = modoSombra ? '#000' : escuro;
    g.fill();
  }
  // as patas: os pares em diagonal vão juntos
  g.beginPath();
  for (const [hx, ph] of [[16, 0], [11, Math.PI], [-11, 0.3], [-16, Math.PI + 0.3]]) {
    const f = (R.passo ?? t * 44) + ph + R.fase;
    const dx = 5.5 * Math.sin(f) * corre, sobe = 3.2 * corre * Math.max(0, Math.cos(f));
    g.moveTo(hx, -5); g.lineTo(hx + dx, -sobe);
  }
  g.lineWidth = 3.4; g.lineCap = 'round';
  g.strokeStyle = modoSombra ? '#000' : escuro;
  g.stroke();
  // no escuro do porão, um fio da luz que desce do vão bate no lombo
  if (R.borda && !modoSombra) {
    g.save();
    g.beginPath(); g.rect(-40, -40, 90, 29); g.clip();   // só o lombo
    g.translate(0, -1.2);
    g.strokeStyle = R.bordaCor ?? 'rgba(236, 178, 128, 0.34)'; g.lineWidth = 2.4;
    g.stroke(F.corpo.cam);
    g.restore();
  }
  // o corpo, a orelha, o olho e os bigodes
  if (tinta > 0 && !modoSombra) {
    const c0 = F.corpo.cor;
    F.corpo.cor = `hsl(36, ${(14 * tinta).toFixed(1)}%, ${(8 + 54 * tinta).toFixed(1)}%)`;
    poe(F.corpo);
    F.corpo.cor = c0;
  } else poe(F.corpo);
  // molhado de sangue (os que saem da pilha, abertura.js)
  if ((R.sangue ?? 0) > 0 && !modoSombra) { g.fillStyle = `rgba(150, 14, 18, ${(0.55 * R.sangue).toFixed(3)})`; g.fill(F.corpo.cam); }
  if (!modoSombra) {
    if (tinta < 0.6) {
      poe(F.orelha, { semSombra: true, liso: true });
      g.fillStyle = R.olhoAceso ? '#ff3a2a' : '#c4241e';
      g.beginPath(); g.arc(F.olho[0], F.olho[1], 2.1 * (R.olho ?? 1), 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(214, 204, 190, 0.32)'; g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(32, -5.5); g.lineTo(44, -9); g.moveTo(32, -4.5); g.lineTo(45, -4); g.moveTo(31, -4); g.lineTo(42, 0.5);
      g.stroke();
    }
  }
  g.restore();
}

// Uma curva monótona que passa pelas chaves [[t, y], ...] sem passar do ponto (Fritsch e Carlson):
// a velocidade muda devagar de uma chave para a outra e a primeira sai do repouso.
function curvaMonotona(chaves) {
  const n = chaves.length, d = [], m = [];
  for (let k = 0; k + 1 < n; k++) d.push((chaves[k + 1][1] - chaves[k][1]) / (chaves[k + 1][0] - chaves[k][0]));
  m[0] = 0; m[n - 1] = d[n - 2];
  for (let k = 1; k + 1 < n; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2;
  for (let k = 0; k + 1 < n; k++) {
    if (d[k] === 0) { m[k] = m[k + 1] = 0; continue; }
    const a = m[k] / d[k], b = m[k + 1] / d[k], h = a * a + b * b;
    if (h > 9) { const q = 3 / Math.sqrt(h); m[k] = q * a * d[k]; m[k + 1] = q * b * d[k]; }
  }
  return x => {
    if (x <= chaves[0][0]) return chaves[0][1];
    if (x >= chaves[n - 1][0]) return chaves[n - 1][1] + m[n - 1] * (x - chaves[n - 1][0]);
    let k = 0;
    while (x > chaves[k + 1][0]) k++;
    const [x0, y0] = chaves[k], [x1, y1] = chaves[k + 1], h = x1 - x0, u = (x - x0) / h;
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    return h00 * y0 + h10 * h * m[k] + h01 * y1 + h11 * h * m[k + 1];
  };
}

// ---------- lá dentro: no baile, à meia-noite e no fim (tempo do mundo, sketch.js) ----------

// À meia-noite, na sala azul, os ratos viram o mascarado nas últimas badaladas:
//   junta   chegam correndo e se atam pelo rabo num nó, do meio para fora (9ª)
//   rei     o rei dos ratos: uma roda viva de ratos presos pelo rabo, que pulsa, gira e sobe do chão (10ª)
//   torre   a roda se retorce para cima, em espiral, até a silhueta do mascarado
//   revela  o boneco aparece aos pedaços, em manchas que crescem e engolem os ratos; alguns são
//           cuspidos para fora e fogem (11ª)
//   rosto   a caveira sobe dentro do capuz (12ª), e em "ergue" ele levanta a cabeça
const FORMA = {
  junta: [98.0, 99.7],
  rei: [99.4, 100.3],
  torre: [100.2, 101.05],
  revela: [101.0, 102.65],
  rosto: [102.7, 103.8],
  ergue: [103.9, 104.4],
  cabeca: 0.42,
};
// O que muda no mascarado enquanto os ratos viram ele (estadoDaMorte, em sketch.js). "revela" é o
// tempo: com ele, desenhaMorte só mostra o que as manchas já abriram (caminhoDaForma).
function formaDaMorte(t) {
  const o = { rosto: suave(FORMA.rosto[0], FORMA.rosto[1], t), cabeca: FORMA.cabeca * (1 - suave(FORMA.ergue[0], FORMA.ergue[1], t)) };
  if (t < FORMA.revela[1] + 0.05) o.revela = t;
  return o;
}

// ---------- o rei dos ratos ----------

// Cinco voltas de ratos presos pelo rabo num nó só, a cabeça para fora. Cada volta gira para um
// lado, os calombos da roda andam, e a roda inteira bate como um coração e sobe do chão.
const ANEIS = [28, 64, 100, 136, 172];
const GIRO = [0.9, -0.7, 0.55, -0.45, 0.38];
const BATIDA = 0.85, BATIDA0 = FORMA.junta[0] + 0.5;
function batida(t) {
  if (t < BATIDA0 || t > FORMA.torre[1]) return 0;
  const f = (t - BATIDA0) % BATIDA;
  return Math.exp(-((f / 0.06) ** 2)) + 0.6 * Math.exp(-(((f - 0.2) / 0.06) ** 2));
}
function centroDoRei(t) {
  return { x: X_MORTE0, y: mistura(540, 430, suave(98.9, 100.0, t)) + 5 * Math.sin(t * 2.2) * suave(99.2, 99.8, t) };
}
// o nó dos rabos: no meio da roda e, na torre, subindo pelo meio do boneco
function noDoRei(t) {
  const C = centroDoRei(t), sobe = suave(FORMA.torre[0], FORMA.torre[1] - 0.2, t);
  return { x: C.x + 3 * Math.sin(t * 4.1), y: mistura(C.y, 340, sobe) + 3 * Math.cos(t * 5.3) };
}
function lugarNoRei(R, t) {
  const C = centroDoRei(t), k = R.anel;
  const th = R.th0 + GIRO[k] * R.vg * (t - FORMA.junta[0] + 1.3 * Math.max(0, t - FORMA.rei[0]));
  const rr = ANEIS[k] * (1 + 0.14 * Math.sin(3 * th + 1.3 * t) + 0.08 * Math.sin(5 * th - 2.1 * t + k)) * (1 + 0.07 * batida(t)) + R.dr;
  return { x: C.x + rr * Math.cos(th), y: C.y + rr * Math.sin(th), th };
}

// As manchas por onde o boneco aparece: cada uma nasce num ponto da silhueta e cresce com a borda
// se contorcendo; as de baixo abrem primeiro. O recorte do boneco e os ratos usam as mesmas.
let MANCHAS = null;
function manchasDaForma() {
  if (MANCHAS) return MANCHAS;
  const r = gerador(2727);
  MANCHAS = [];
  for (let lin = 0; lin < 8; lin++) for (let col = 0; col < 3; col++) {
    const x = X_MORTE0 - 75 + col * 75 + (lin % 2 ? 20 : -20) + (r() - 0.5) * 30, y = 700 - lin * 80 + (r() - 0.5) * 30;
    const t0 = FORMA.revela[0] + 0.78 * limita((700 - y) / 560, 0, 1) + 0.24 * r();
    MANCHAS.push({ x, y, t0, dur: 0.35 + 0.2 * r(), raio: 70 + 30 * r(), j: MANCHAS.length });
  }
  return MANCHAS;
}
const bordaDaMancha = (M, th, t) => 1 + 0.16 * Math.sin(5 * th + 8 * t + M.j) + 0.09 * Math.sin(9 * th - 13 * t + 2 * M.j);
function raioDaMancha(M, t) {
  const cresce = suave(M.t0, M.t0 + M.dur, t);
  // no fim todas incham, para nenhum canto do boneco ficar de fora
  return cresce <= 0 ? 0 : M.raio * cresce ** 0.6 * (1 + 1.2 * suave(FORMA.revela[1] - 0.25, FORMA.revela[1], t));
}
// quanto o ponto (x, y) já está dentro de alguma mancha (positivo: dentro; negativo: a distância até a borda)
function revelado(x, y, t) {
  let m = -1e9;
  for (const M of manchasDaForma()) {
    const rr = raioDaMancha(M, t);
    if (rr <= 0) continue;
    const vx = x - M.x, vy = y - M.y;
    m = Math.max(m, rr * bordaDaMancha(M, Math.atan2(vy, vx), t) - Math.hypot(vx, vy));
  }
  return m;
}
// a região já aberta, para o recorte do boneco (desenhaMorte): as manchas e tudo abaixo dos pés
function caminhoDaForma(t, x) {
  const dx = x - X_MORTE0, c = new Path2D();
  c.rect(x - 420, 702, 840, H + 700);
  for (const M of manchasDaForma()) {
    const rr = raioDaMancha(M, t);
    if (rr <= 0) continue;
    for (let k = 0; k <= 30; k++) {
      const th = k / 30 * 2 * Math.PI, q = rr * bordaDaMancha(M, th, t);
      if (k) c.lineTo(M.x + dx + q * Math.cos(th), M.y + q * Math.sin(th)); else c.moveTo(M.x + dx + q * Math.cos(th), M.y + q * Math.sin(th));
    }
    c.closePath();
  }
  return c;
}
// Um ponto do recorte do rato (no espaço dele) levado para a tela, como em desenhaRato.
function pontoDoRato(Q, lx, ly) {
  const s = Q.s ?? 1, esq = Math.abs(Math.cos(Q.a)) < 0.3 ? (Q.lado ?? 1) < 0 : Math.cos(Q.a) < 0;
  const ang = esq ? Q.a - Math.PI : Q.a, px = lx * (esq ? -s : s), py = ly * s * (1 - 0.45 * (Q.achata ?? 0));
  return [Q.x + px * Math.cos(ang) - py * Math.sin(ang), Q.y + px * Math.sin(ang) + py * Math.cos(ang)];
}

// Um rato que passa: chaves [t, x, y]; parado entre duas chaves iguais, ele fareja.
function ratoDePassagem(chaves, s, k, fase) { return { chaves, s, k, fase }; }
function ondeEsta(P, t) {
  const C = P.chaves;
  if (t <= C[0][0]) return { x: C[0][1], y: C[0][2] };
  if (t >= C[C.length - 1][0]) return { x: C[C.length - 1][1], y: C[C.length - 1][2] };
  let i = 0;
  while (t > C[i + 1][0]) i++;
  const u = (t - C[i][0]) / (C[i + 1][0] - C[i][0]);
  return { x: mistura(C[i][1], C[i + 1][1], u), y: mistura(C[i][2], C[i + 1][2], u) };
}
function poseDePassagem(P, t) {
  if (t < P.chaves[0][0] || t > P.chaves[P.chaves.length - 1][0]) return null;
  const p = ondeEsta(P, t), a = ondeEsta(P, t - 0.04), b = ondeEsta(P, t + 0.04);
  const vx = (b.x - a.x) / 0.08, vy = (b.y - a.y) / 0.08, v = Math.hypot(vx, vy);
  const parado = v < 30;
  return {
    x: p.x, y: p.y + (parado ? 0 : -1.5 * Math.abs(Math.sin(t * 22 + P.fase))),
    a: parado ? Math.PI - 0.22 - 0.12 * Math.sin(t * 9) : Math.atan2(vy, vx),
    s: P.s, k: P.k, fase: P.fase, corre: limita(v / 380, 0, 1), olhoAceso: parado,
  };
}

let RATOS_DENTRO = null;
function ratosDeDentro() {
  if (RATOS_DENTRO) return RATOS_DENTRO;
  const r = gerador(9393), passam = [];
  const cam = t => cameraEm(t);
  const cruza = (a, dur, y, s, sai = -90) => {
    const k = Math.floor(r() * 3);
    passam.push(ratoDePassagem([[a, cam(a) + W + 70, y], [a + dur, cam(a + dur) + sai, y]], s, k, r() * 6));
  };
  // no baile: um só, correndo pela beira do palco
  cruza(61.3, 2.6, 677, 0.5);
  // às dez, com todos parados, outro atravessa a sala preta, para no meio e fareja
  {
    const a = 77.3, c = cam(a), y = 675;
    passam.push(ratoDePassagem([[a, c + W + 70, y], [a + 1.25, c + 700, y], [a + 2.05, c + 700, y], [a + 3.4, c - 90, y + 4]], 0.52, 1, 2));
  }
  // meia-noite: três na beira do palco da sala violeta e um bando entre os pés na branca
  for (const [a, y] of [[88.75, 676], [89.25, 681], [89.95, 672]]) cruza(a, 1.55 + r() * 0.3, y, 0.5);
  for (let i = 0; i < 13; i++) cruza(91.75 + i * 0.19 + r() * 0.1, 1.5 + r() * 0.4, 642 + r() * 38, 0.48 + r() * 0.08);

  // a sala azul: cada rato tem uma volta na roda do rei dos ratos e um lugar na silhueta do
  // mascarado (amostrada do desenho dele). A parte de baixo da roda vai para os pés, a de cima para
  // a cabeça; os de dentro chegam primeiro, para o nó se formar do meio para fora.
  const rf = gerador(4949), alvos = alvosDaForma(), N = alvos.length, soma = ANEIS.reduce((a, b) => a + b, 0);
  const vagas = [];
  ANEIS.forEach((raio, k) => {
    const n = k === ANEIS.length - 1 ? N - vagas.length : Math.round(N * raio / soma);
    for (let m = 0; m < n; m++) vagas.push({ anel: k, th0: (m + 0.8 * rf()) / n * 2 * Math.PI + k * 0.7, dr: (rf() - 0.5) * 34, vg: 0.8 + 0.4 * rf() });
  });
  const ordemAlvos = alvos.map(P => ({ P, chave: P.y + rf() * 30 })).sort((A, B) => B.chave - A.chave);
  const ordemVagas = vagas.map(V => ({ V, chave: lugarNoRei(V, FORMA.torre[0]).y + rf() * 30 })).sort((A, B) => B.chave - A.chave);
  const forma = ordemAlvos.map(({ P }, n) => {
    const V = ordemVagas[n].V;
    const R = { P, anel: V.anel, th0: V.th0, dr: V.dr, vg: V.vg, s: 0.52 + rf() * 0.1, k: Math.floor(rf() * 3), fase: rf() * 6.28, tom: rf() * 0.16, lado: rf() < 0.5 ? -1 : 1 };
    R.chega = FORMA.junta[0] + 0.3 + 1.2 * Math.pow(V.anel / (ANEIS.length - 1), 0.9) + 0.18 * rf();
    R.sobe = 0.28 + 0.14 * rf();                                 // o pulo do chão até a roda
    const L = lugarNoRei(R, R.chega - R.sobe);
    R.F = { x: L.x + (rf() - 0.5) * 30, y: 672 + (rf() - 0.5) * 12 };
    R.S = rf() < 0.55 ? { x: W + 70 + rf() * 260, y: R.F.y } : { x: R.F.x + (rf() - 0.5) * 300, y: 744 };   // da direita ou do vão do palco
    R.corrida = Math.hypot(R.F.x - R.S.x, R.F.y - R.S.y) / (470 + rf() * 200);
    R.desvio = (rf() < 0.2 ? 2.8 : 1.8) * (rf() - 0.5);          // na roda, quanto ele foge do raio (uns quase de lado)
    R.giro = (V.anel % 2 ? 1 : -1) * (30 + 50 * rf());           // na torre, o arco que ele faz
    R.t0 = FORMA.torre[0] + 0.32 * limita((679 - P.y) / 498, 0, 1) + 0.08 * rf();
    R.dur = 0.45 + 0.12 * rf();
    // parado no lugar: cada um num jeito, uns de lado, uns de cabeça para cima
    const jeito = rf();
    R.a0 = jeito < 0.38 ? (rf() - 0.5) * 0.9 : jeito < 0.76 ? Math.PI + (rf() - 0.5) * 0.9 : -Math.PI / 2 + (rf() - 0.5) * 0.8;
    R.cospe = rf() < 0.22;
    return R;
  });
  // os cuspidos: quando uma mancha chega perto, ele é jogado para fora dela, cai no chão e foge
  for (const R of forma) {
    if (!R.cospe) continue;
    let tc = null;
    for (let t = FORMA.revela[0]; t <= FORMA.revela[1]; t += 1 / 120) if (revelado(R.P.x, R.P.y, t) > -12) { tc = t; break; }
    if (tc === null) { R.cospe = false; continue; }
    let M0 = null, melhor = -1e9;
    for (const M of manchasDaForma()) {
      const rr = raioDaMancha(M, tc);
      if (rr > 0 && rr - Math.hypot(R.P.x - M.x, R.P.y - M.y) > melhor) { melhor = rr - Math.hypot(R.P.x - M.x, R.P.y - M.y); M0 = M; }
    }
    const dx = R.P.x - M0.x, dy = R.P.y - M0.y, d = Math.hypot(dx, dy) || 1, v = 240 + 220 * rf();
    R.tc = tc;
    R.v0 = { x: dx / d * v + (rf() - 0.5) * 120, y: dy / d * v * 0.5 - 220 - 200 * rf() };
    if (Math.abs(R.v0.x) < 90) R.v0.x = (R.v0.x < 0 ? -1 : 1) * 90;
    R.chao = 670 + 16 * rf();
    const b = R.v0.y, c = R.P.y - R.chao;
    R.tPousa = (-b + Math.sqrt(b * b - 4 * 1000 * c)) / 2000;   // y = P.y + b τ + 1000 τ²
  }
  // duas ordens de desenho: na roda, as voltas de fora atrás; no boneco, os de baixo, mais perto, cobrem os de cima
  const formaRoda = forma.slice().sort((A, B) => B.anel - A.anel), formaLugar = forma.slice().sort((A, B) => A.P.y - B.P.y);

  // No fim, quando o manto cai vazio, os ratos que eram ele saem de baixo da barra, correm para os
  // dois lados e somem nas frestas do assoalho, entre o palco e a tábua da frente.
  const manto = [];
  for (let n = 0; n < 45; n++) {
    const a = T_VAZIO + 0.3 + 1.7 * Math.pow(n / 45, 0.85) + r() * 0.06, lado = r() < 0.5 ? -1 : 1;
    const d = 60 + r() * 440, v = 470 + r() * 240;
    manto.push({ a, lado, x0: X_MORTE1 + lado * r() * 30, y: 672 + r() * 9, d, v, tc: a + d / v, s: 0.5 + r() * 0.09, k: Math.floor(r() * 3), fase: r() * 6.28 });
  }
  RATOS_DENTRO = { passam, forma, formaRoda, formaLugar, manto };
  return RATOS_DENTRO;
}
// Um rato do manto: aparece embaixo da barra, corre e, no fim da corrida, mergulha de cabeça na fresta.
function ratoDoManto(R, t) {
  const u = t - R.a, mergulho = 0.17;
  if (u < 0 || t > R.tc + mergulho) return null;
  const c = Math.min(t, R.tc) - R.a, m = t > R.tc ? (t - R.tc) / mergulho : 0;
  const x = R.x0 + R.lado * (R.v * c + 0.35 * R.v * mergulho * m), y = R.y + 44 * m * m;
  return {
    x, y: y - (m > 0 ? 0 : 1.5 * Math.abs(Math.sin(t * 22 + R.fase))),
    a: R.lado > 0 ? 1.1 * m : Math.PI - 1.1 * m, s: R.s, k: R.k, fase: R.fase, corre: 1,
    alfa: suave(0, 0.1, u), olhoAceso: true, lado: R.lado, borda: true,   // o fio de luz no lombo, para não sumirem no chão escuro
  };
}

// Os lugares: a silhueta do mascarado na pose em que ele se forma (sem varetas, de cabeça baixa),
// num canvas à parte, e uma grade de pontos com um pouco de acaso dentro dela.
function alvosDaForma() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const g0 = g, t = FORMA.revela[0];
  g = ctx; modoSombra = true; semVaretas = true;
  const em = { x: X_MORTE0, vira: 1, vazio: 0, cabeca: FORMA.cabeca };
  desenhaMorte(morte, t, em.x, em);
  modoSombra = false; semVaretas = false; g = g0;
  const img = ctx.getImageData(0, 0, W, H).data;
  const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H && img[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 120;
  const r = gerador(4747), pts = [], passo = 17;
  for (let y = 120; y < 700; y += passo * 0.88) {
    for (let x = X_MORTE0 - 260; x < X_MORTE0 + 260; x += passo) {
      const px = x + (r() - 0.5) * 8, py = y + (r() - 0.5) * 6;
      if (dentro(px, py) && dentro(px - 5, py) && dentro(px + 5, py)) pts.push({ x: px, y: py + 4 });
    }
  }
  return pts;
}

// Onde está um rato da forma em t (sem o ângulo): correndo no chão, pulando para a roda, preso na
// roda, subindo em espiral na torre ou parado no lugar dele no boneco. null se ainda não entrou.
function posNaForma(R, t) {
  const t1 = R.chega - R.sobe, t0 = t1 - R.corrida;
  if (t < t0) return null;
  if (t < t1) { const u = (t - t0) / R.corrida; return { x: mistura(R.S.x, R.F.x, u), y: mistura(R.S.y, R.F.y, u), fase: 'chao' }; }
  if (t < R.chega) {
    const e = (t - t1) / R.sobe, L = lugarNoRei(R, t), k = suave(0, 1, e);
    return { x: mistura(R.F.x, L.x, k), y: mistura(R.F.y, L.y, k) - 40 * Math.sin(Math.PI * e), fase: 'pulo', e };
  }
  if (t < R.t0) { const L = lugarNoRei(R, t); return { x: L.x, y: L.y, th: L.th, fase: 'roda' }; }
  if (t < R.t0 + R.dur) {
    const e = suave(R.t0, R.t0 + R.dur, t), L = lugarNoRei(R, t);
    const dx = R.P.x - L.x, dy = R.P.y - L.y, d = Math.hypot(dx, dy) || 1, arco = R.giro * Math.sin(Math.PI * e);
    return { x: mistura(L.x, R.P.x, e) - dy / d * arco, y: mistura(L.y, R.P.y, e) + dx / d * arco, fase: 'torre', e };
  }
  return { x: R.P.x, y: R.P.y, fase: 'lugar' };
}
// O rato da forma em t, com o ângulo, quanto corre e quanto do rabo comprido ainda está atado ao nó.
function ratoDaForma(R, t) {
  const p = posNaForma(R, t);
  if (!p) return null;
  const f = R.fase;
  if (p.fase === 'roda') {
    // preso pelo rabo: a cabeça para fora, se debatendo, com um tranco de vez em quando
    const tranco = Math.max(0, Math.sin(t * 2.3 + f * 3) - 0.62) * 3.4;
    return {
      x: p.x + 2.2 * Math.sin(t * 17 + f) * (1 + tranco), y: p.y + 2.2 * Math.cos(t * 13 + 2 * f) * (1 + tranco),
      a: p.th + R.desvio + 0.3 * Math.sin(t * 6.5 + f) + 0.4 * tranco * Math.sin(t * 31 + f),
      corre: 0.55 + 0.45 * Math.abs(Math.sin(t * 3 + f)), lado: R.lado, preso: 1, olho: 1.3 + 0.8 * batida(t), escala: 1.15,
    };
  }
  if (p.fase !== 'lugar') {
    const q = posNaForma(R, t - 0.03) || p, q2 = posNaForma(R, t + 0.03) || p;
    const preso = p.fase === 'pulo' ? suave(0.6, 1, p.e) : p.fase === 'torre' ? 1 - suave(0.25, 0.6, p.e) : 0;
    const escala = p.fase === 'pulo' ? mistura(1, 1.15, p.e) : p.fase === 'torre' ? mistura(1.15, 1, p.e) : 1;   // na roda eles ficam um pouco maiores
    return { x: p.x, y: p.y, a: Math.atan2(q2.y - q.y, q2.x - q.x), corre: 1, lado: R.lado, preso, olho: 1.4, escala };
  }
  // parado no lugar, cada um num jeito, ainda se mexendo
  const u = t - (R.t0 + R.dur), assenta = suave(0, 0.35, u), antes = posNaForma(R, R.t0 + R.dur - 0.04);
  const chegou = Math.atan2(R.P.y - antes.y, R.P.x - antes.x), a = R.a0 + 0.3 * Math.sin(t * 1.7 + f);
  return {
    x: R.P.x + 2.2 * Math.sin(t * 2.3 + f) * assenta, y: R.P.y + 1.6 * Math.sin(t * 3.1 + 2 * f) * assenta,
    a: mistura(chegou, a, assenta), corre: mistura(1, 0.12 + 0.1 * Math.sin(t * 1.3 + f), assenta), lado: R.lado, preso: 0, olho: 1.6, noLugar: true,
  };
}
// A luz vermelha do rei dos ratos, para o filtro (sketch.js): bate com ele e sobe com a torre.
function luzDoRei(t) {
  if (t < FORMA.junta[0] || t > FORMA.revela[0] + 0.7) return null;
  const C = centroDoRei(t), sobe = suave(FORMA.torre[0], FORMA.torre[1], t);
  const k = suave(FORMA.junta[0] + 0.3, FORMA.rei[0], t) * (1 - suave(FORMA.torre[0] + 0.3, FORMA.revela[0] + 0.6, t));
  return { x: C.x, y: mistura(C.y, 430, sobe), z: 0.95 * k * (0.75 + 0.45 * batida(t)), cor: [1.45, 0.2, 0.18] };
}
// Um cuspido: voa girando, cai no chão e corre para fora do quadro.
function ratoCuspido(R, t) {
  const tau = t - R.tc, lado = R.v0.x < 0 ? -1 : 1;
  if (tau < R.tPousa) return { x: R.P.x + R.v0.x * tau, y: R.P.y + R.v0.y * tau + 1000 * tau * tau, a: R.a0 + lado * 11 * tau, corre: 0.7, lado };
  const x = R.P.x + R.v0.x * R.tPousa + lado * 560 * (tau - R.tPousa);
  if (x < -80 || x > W + 80) return null;
  return { x, y: R.chao - 1.5 * Math.abs(Math.sin(t * 22 + R.fase)), a: lado > 0 ? 0 : Math.PI, corre: 1, lado };
}

// O rei dos ratos inteiro num quadro: o brilho vermelho e a sombra no chão embaixo da roda, os ratos,
// os rabos compridos até o nó e o nó. Quando as manchas abrem, o rato que elas alcançam clareia,
// se achata no pano e some; os cuspidos vão por cima de tudo.
function desenhaRei(D, t) {
  const C = centroDoRei(t), K = noDoRei(t), pulso = batida(t);
  const aura = suave(FORMA.junta[0] + 0.3, FORMA.rei[0], t) * (1 - suave(FORMA.torre[0] + 0.3, FORMA.revela[0] + 0.6, t));
  if (!modoSombra && aura > 0.001) {
    const sobe = suave(FORMA.torre[0], FORMA.torre[1], t), ax = C.x, ay = mistura(C.y, 430, sobe), R0 = mistura(230, 300, sobe) * (1 + 0.08 * pulso);
    g.save();
    g.globalCompositeOperation = 'screen';
    const gd = g.createRadialGradient(ax, ay, 8, ax, ay, R0);
    gd.addColorStop(0, `rgba(170, 26, 30, ${(0.55 * aura).toFixed(3)})`);
    gd.addColorStop(0.45, `rgba(120, 14, 22, ${(0.2 * aura).toFixed(3)})`);
    gd.addColorStop(1, 'rgba(90, 0, 12, 0)');
    g.fillStyle = gd; g.fillRect(ax - R0, ay - R0, 2 * R0, 2 * R0);
    g.restore();
    // a roda flutua: a sombra dela no chão fica para trás, menor
    const no = suave(FORMA.junta[0] + 0.5, FORMA.rei[0], t) * (1 - suave(FORMA.torre[0], FORMA.torre[1], t));
    if (no > 0.001) {
      g.save();
      g.fillStyle = `rgba(0, 0, 0, ${(0.32 * no).toFixed(3)})`;
      g.beginPath(); g.ellipse(C.x, 684, 150 - 0.4 * (560 - C.y), 13, 0, 0, 2 * Math.PI); g.fill();
      g.restore();
    }
  }
  const revelando = t >= FORMA.revela[0], ordem = t < FORMA.torre[1] ? D.formaRoda : D.formaLugar;
  const bordaCor = `rgba(255, 92, 78, ${(0.22 + 0.26 * pulso).toFixed(3)})`;
  const presos = [], cuspidos = [];
  for (const R of ordem) {
    if (R.cospe && t >= R.tc) { const q = ratoCuspido(R, t); if (q) cuspidos.push({ ...q, s: R.s, k: R.k, fase: R.fase, olhoAceso: true, olho: 1.6 }); continue; }
    const p = ratoDaForma(R, t);
    if (!p) continue;
    let tinta = R.tom, achata = 0;
    if (revelando && p.noLugar) {
      const d = revelado(R.P.x, R.P.y, t);
      if (d > 0) continue;
      const k = limita(1 + d / 46, 0, 1);
      tinta = Math.max(R.tom, k); achata = 0.8 * k * k;
    }
    // os presos na roda ganham um fio da luz vermelha no lombo, para cada um se ler no meio do bolo
    const Q = { ...p, s: R.s * (p.escala ?? 1), k: R.k, fase: R.fase, tinta, achata, olhoAceso: true, semRabo: p.preso > 0.3, borda: p.preso > 0.3 && !revelando, bordaCor };
    desenhaRato(Q, t);
    if (p.preso > 0.001) presos.push([Q, R, p.preso]);
  }
  // os rabos compridos, de cada rato até o nó, torcidos em volta dele (só o pedaço que ainda está atado)
  if (presos.length) {
    g.save();
    g.beginPath();
    for (const [Q, R, f] of presos) {
      const [bx, by] = pontoDoRato(Q, -23, -6.5);
      const mx = (bx - K.x) / 2, my = (by - K.y) / 2, ang = (R.anel % 2 ? 0.55 : -0.55) + 0.15 * Math.sin(t * 5 + R.fase);
      const cx = K.x + mx * Math.cos(ang) - my * Math.sin(ang), cy = K.y + mx * Math.sin(ang) + my * Math.cos(ang);
      const ax = mistura(bx, cx, f), ay = mistura(by, cy, f);
      g.moveTo(bx, by);
      g.quadraticCurveTo(ax, ay, mistura(ax, mistura(cx, K.x, f), f), mistura(ay, mistura(cy, K.y, f), f));
    }
    // os rabos pegam um pouco do vermelho do nó, para se verem contra os corpos pretos
    g.lineWidth = 1.3; g.lineCap = 'round';
    g.strokeStyle = modoSombra ? '#000' : 'rgba(64, 20, 24, 0.85)';
    g.stroke();
    // o nó: voltas de rabo apertadas umas nas outras
    const n = presos.reduce((a, [, , f]) => a + f, 0) / D.forma.length;
    if (n > 0.02) {
      const e = 0.4 + 0.6 * Math.sqrt(n);
      g.fillStyle = g.strokeStyle; g.lineWidth = 2.4;
      for (let m = 0; m < 7; m++) {
        g.beginPath();
        g.ellipse(K.x + 4 * e * Math.cos(m * 1.3 + t * 3), K.y + 4 * e * Math.sin(m * 1.9 + t * 2.4), 9 * e, 3.8 * e, m * 0.9 + t * (m % 2 ? 2.1 : -1.7), 0, 2 * Math.PI);
        g.stroke();
      }
      g.beginPath(); g.arc(K.x, K.y, 6 * e, 0, 2 * Math.PI); g.fill();
      // e o nó brilha vermelho a cada batida, como um coração
      if (!modoSombra) {
        const rr = 38 * e * (1 + 0.5 * pulso), gd = g.createRadialGradient(K.x, K.y, 2, K.x, K.y, rr);
        gd.addColorStop(0, `rgba(255, 74, 52, ${((0.3 + 0.45 * pulso) * aura).toFixed(3)})`); gd.addColorStop(1, 'rgba(255, 40, 30, 0)');
        g.globalCompositeOperation = 'screen'; g.fillStyle = gd; g.fillRect(K.x - rr, K.y - rr, 2 * rr, 2 * rr);
      }
    }
    g.restore();
  }
  for (const q of cuspidos) desenhaRato(q, t);
}

// Põe na lista do quadro (cenaDeDentro) os ratos que aparecem: os de passagem, um a um, e os da
// forma (o rei dos ratos), todos num item só, na fundura do mascarado.
function ratosNoQuadro(t, cx, lista, yMorte) {
  const D = ratosDeDentro();
  for (const P of D.passam) {
    const p = poseDePassagem(P, t);
    if (!p || p.x < cx - 120 || p.x > cx + W + 120) continue;
    lista.push({ y: p.y - 18, dono: null, des: () => desenhaRato(p, t) });
  }
  // os do manto vazio: atrás dele (saem de baixo da barra)
  if (t >= T_VAZIO && t < T_VAZIO + 3.4) for (const R of D.manto) {
    const p = ratoDoManto(R, t);
    if (!p || p.x < cx - 120 || p.x > cx + W + 120) continue;
    lista.push({ y: p.y - 18, dono: null, des: () => desenhaRato(p, t) });
  }
  // o rei dos ratos e o boneco se fazendo; os cuspidos ainda fogem depois que ele está inteiro
  if (t < FORMA.junta[0] - 2.5 || t >= FORMA.revela[1] + 1.8) return;
  lista.push({ y: yMorte + 0.5, dono: null, des: () => desenhaRei(D, t) });
}

// A luz do baile escorre pelas frestas do assoalho e faz poças no chão de terra, por onde o rio de
// ratos passa em silhueta. Pintadas por cima do escuro (que apagaria tudo tão embaixo).
function pocasDeLuz(cx, w, base) {
  const a = MEIA_NOITE + 6 * BADALADA, b = MEIA_NOITE + 8 * BADALADA;
  if (w < a || w >= b) return;
  g.save();
  g.setTransform(base);
  g.globalCompositeOperation = 'screen';
  // um clarão baixo e largo sobre o chão inteiro, para a terra aparecer e os ratos passarem contra ela
  const chao = g.createLinearGradient(0, Y_PISO - 60, 0, Y_PISO + 90);
  chao.addColorStop(0, 'rgba(255, 190, 130, 0)'); chao.addColorStop(0.45, 'rgba(255, 190, 130, 0.16)'); chao.addColorStop(1, 'rgba(255, 190, 130, 0.03)');
  g.fillStyle = chao; g.fillRect(-10, Y_PISO - 60, W + 20, 150);
  for (const [X, larg] of [[3290, 1], [3610, 0.8], [3930, 1.15], [4270, 0.9], [4560, 1.05]]) {
    const x = X - cx;
    if (x < -360 || x > W + 360) continue;
    // o fio de luz descendo da fresta
    const fio = g.createLinearGradient(0, Y_VIGA, 0, Y_PISO + 30);
    fio.addColorStop(0, 'rgba(255, 200, 140, 0.02)'); fio.addColorStop(0.75, 'rgba(255, 200, 140, 0.07)'); fio.addColorStop(1, 'rgba(255, 200, 140, 0.14)');
    g.fillStyle = fio;
    g.beginPath(); g.moveTo(x - 10, Y_VIGA); g.lineTo(x + 12, Y_VIGA); g.lineTo(x + 70 * larg, Y_PISO + 30); g.lineTo(x - 56 * larg, Y_PISO + 30); g.fill();
    // e a poça no chão
    g.save();
    g.translate(x + 8, Y_PISO + 26); g.scale(1, 0.24);
    const poca = g.createRadialGradient(0, 0, 0, 0, 0, 190 * larg);
    poca.addColorStop(0, 'rgba(255, 196, 128, 0.72)'); poca.addColorStop(0.45, 'rgba(255, 180, 110, 0.34)'); poca.addColorStop(1, 'rgba(255, 170, 100, 0)');
    g.fillStyle = poca; g.fillRect(-200 * larg, -200 * larg, 400 * larg, 400 * larg);
    g.restore();
  }
  g.restore();
}

// O rio de ratos no porão, na 7ª e na 8ª badaladas: correm entre os pés dos camponeses parados, no
// chão de terra, para oeste (para a sala azul). Desenhados depois do escuro, com um fio de luz no lombo.
let RIO = null;
function ratosNoPorao(cx, w, base) {
  const a = MEIA_NOITE + 6 * BADALADA, b = MEIA_NOITE + 8 * BADALADA;
  if (w < a || w >= b) return;
  pocasDeLuz(cx, w, base);
  if (!RIO) {
    const r = gerador(5858), c0 = cameraEm(a + 0.01);
    RIO = [];
    let x = c0 + W + 40;
    for (let i = 0; i < 78; i++) {
      x += r() < 0.18 ? 90 + r() * 120 : 14 + r() * 34;   // em bandos, com buracos entre eles
      const y = Y_PISO - 8 + r() * 58;
      RIO.push({ x0: x, y, v: 610 + r() * 170, s: 0.8 + (y - Y_PISO) / 58 * 0.3, k: Math.floor(r() * 3), fase: r() * 6.28, onda: r() * 6.28 });
    }
    RIO.sort((A, B) => A.y - B.y);
  }
  for (const R of RIO) {
    const x = R.x0 - R.v * (w - a) - cx, y = R.y + 5 * Math.sin(w * 2.4 + R.onda);
    if (x < -80 || x > W + 80) continue;
    g.setTransform(base);
    desenhaRato({ x, y, a: Math.PI + 0.12 * Math.cos(w * 2.4 + R.onda), s: R.s, k: R.k, fase: R.fase, corre: 1, olhoAceso: true, borda: true }, w);
  }
}
