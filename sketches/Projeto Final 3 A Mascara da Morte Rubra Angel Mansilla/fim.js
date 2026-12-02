// fim.js: o último plano, de volta lá fora (fora.js e abertura.js).
//
// Depois que as varetas do mascarado caem no porão vazio, o filme volta à pilha de corpos no pé do
// rochedo, onde a menina quebrou a cruz. A cruz continua lá no ar, de cabeça para baixo, com o
// resplendor e a luz vermelha mais fracos; uns poucos ratos farejam os corpos embaixo dela, e a tocha
// apagou: só sobra brasa e um fio de fumaça. A câmera sai de perto da cruz e abre
// até o plano geral do começo do filme, mas agora não há ninguém de pé na vila, a fogueira virou
// brasa e as janelas do castelo estão apagadas. Quando "sobre tudo", na última legenda, fica rubro,
// a lua fica vermelha e a luz do mundo inteiro puxa para o vermelho.
// Tudo é escrito em "u", os segundos desde T_EPI (sketch.js), no tempo do mundo.

// A câmera, como CAM_FORA: [u, escala, centro x, centro y, altura da faixa nítida, força do desfoque].
// Perto da cruz de cabeça para baixo, quase parada, e depois abrindo até o plano geral do começo do filme.
const CAM_FIM = [
  [0, 1.75, 266, 2470, 0.54, 0.95],
  [1.8, 1.64, 272, 2468, 0.55, 0.95],
  [7.4, 0.19, 730, 1060, 0.6, 0.12],
  [99, 0.19, 730, 1060, 0.6, 0.12],
];
// quando a Morte Rubra toma tudo: a lua e a luz ficam vermelhas junto com o "sobre tudo" da legenda
// (é quando a lua aparece por cima da serra, com a câmera abrindo)
const RUBRO_FIM = [4.6, 6.4];

function cenaDoFim(w, r) {
  const u = w - T_EPI;
  return cenaDeFora(r, 0, { cam: cameraFora(u, CAM_FIM), u, rubro: suave(RUBRO_FIM[0], RUBRO_FIM[1], u) });
}

// ---------- os ratos que ficaram ----------

// [u, x, y] no mundo de fora; parado entre duas chaves iguais, ele fareja. "lado": para onde olha parado.
const RATOS_FIM = [
  { k: 0, s: 0.92, fase: 1.1, lado: 1, chaves: [[0, 192, 2512], [99, 192, 2512]] },                       // fareja a pilha embaixo da cruz
  { k: 2, s: 0.86, fase: 4.0, lado: -1, chaves: [[0, 334, 2441], [99, 334, 2441]] },                      // no alto dos corpos
  { k: 1, s: 0.8, fase: 2.3, lado: -1, chaves: [[0, 246, 2547], [0.9, 246, 2547], [2.1, 168, 2540], [3.3, 168, 2540], [4.6, 84, 2531], [99, 84, 2531]] },   // anda por cima do pai
  { k: 0, s: 0.95, fase: 5.2, lado: 1, chaves: [[0.5, -200, 2640], [2.05, 560, 2640], [2.35, 652, 2606]], fenda: true },   // corre e entra na fenda
];
function poseDoRatoDoFim(R, u, t) {
  const C = R.chaves;
  if (u < C[0][0] || u > C[C.length - 1][0]) return null;
  const P = { chaves: C };
  const p = ondeEsta(P, u), a = ondeEsta(P, u - 0.03), b = ondeEsta(P, u + 0.03);
  const vx = (b.x - a.x) / 0.06, vy = (b.y - a.y) / 0.06, v = Math.hypot(vx, vy), parado = v < 20;
  // parado, fareja: o focinho sobe e desce depressa, e de vez em quando ele vira a cabeça
  const fareja = 0.1 * Math.sin(t * 9 + R.fase) + 0.06 * Math.sin(t * 23 + R.fase * 2);
  let ang = parado ? (R.lado > 0 ? -0.12 + fareja : Math.PI + 0.12 - fareja) : Math.atan2(vy, vx);
  let alfa = 1;
  // o que entra na fenda some no escuro da pedra
  if (R.fenda) alfa = 1 - suave(612, 650, p.x);
  return {
    x: p.x, y: p.y + (parado ? 0 : -1.5 * Math.abs(Math.sin(t * 22 + R.fase))),
    a: ang, s: R.s, k: R.k, fase: R.fase, corre: parado ? 0.08 : limita(v / 420, 0, 1), olhoAceso: true, lado: R.lado, alfa,
    passo: parado ? 0 : undefined,
  };
}
function itensDoFim(u, t, lista, wx0, wx1) {
  for (const R of RATOS_FIM) {
    const p = poseDoRatoDoFim(R, u, t);
    if (!p || p.alfa <= 0.01 || p.x < wx0 || p.x > wx1) continue;
    lista.push({ y: R.fenda ? CHAO_MENINA + 6 : CHAO_MENINA, des: () => desenhaRato(p, t) });
  }
}

// ---------- a tocha apagada, a lua e as janelas ----------

function brasaDaTocha(t) { return 0.62 + 0.24 * Math.sin(t * 1.3) + 0.14 * Math.sin(t * 3.1 + 1); }
// Na ponta da tocha sobra um pouco de brasa, e sobe um fio de fumaça que o vento leva para a direita.
function fumacaDaTocha(t, cam) {
  const { s, ex, ey } = cam, sx = TOCHA.x * s + ex, sy = TOCHA.y * s + ey;
  if (sx < -200 || sx > W + 400 || sy < -300 || sy > H + 300) return;
  g.save();
  g.setTransform(s, 0, 0, s, ex, ey);
  // a brasa
  const b = brasaDaTocha(t);
  g.globalCompositeOperation = 'screen';
  const gd = g.createRadialGradient(TOCHA.x, TOCHA.y + 8, 0, TOCHA.x, TOCHA.y + 8, 46);
  gd.addColorStop(0, `rgba(255, 92, 36, ${0.42 * b})`); gd.addColorStop(1, 'rgba(255, 92, 36, 0)');
  g.fillStyle = gd; g.fillRect(TOCHA.x - 46, TOCHA.y - 38, 92, 92);
  for (let k = 0; k < 6; k++) {
    const brilho = 0.5 + 0.5 * Math.sin(t * (2.1 + acaso(k, 31) * 2.4) + k * 1.9);
    g.fillStyle = `rgba(255, ${110 + Math.floor(acaso(k, 32) * 70)}, 40, ${(0.75 * brilho * b).toFixed(2)})`;
    g.fillRect(TOCHA.x - 9 + acaso(k, 33) * 16, TOCHA.y + 2 + acaso(k, 34) * 6, 3.2, 3.2);
  }
  g.globalCompositeOperation = 'source-over';
  // a fumaça: uma fita fina que alarga, ondula e some subindo
  const n = 26, alto = 330, esq = [], dir = [];
  for (let i = 0; i <= n; i++) {
    const v = i / n, y = TOCHA.y + 2 - alto * v;
    const x = TOCHA.x + 70 * v * v + (5 + 12 * v) * Math.sin(v * 6.5 - t * 1.5) + 4 * v * Math.sin(v * 17 - t * 2.6);
    const larg = 2.2 + 19 * v * (1 + 0.25 * Math.sin(v * 9 - t * 1.1));
    esq.push([x - larg / 2, y]); dir.push([x + larg / 2, y]);
  }
  const gf = g.createLinearGradient(0, TOCHA.y, 0, TOCHA.y - alto);
  gf.addColorStop(0, 'rgba(150, 146, 152, 0.5)'); gf.addColorStop(0.45, 'rgba(126, 128, 142, 0.22)'); gf.addColorStop(1, 'rgba(118, 122, 140, 0)');
  g.fillStyle = gf;
  g.beginPath();
  esq.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  for (let i = dir.length - 1; i >= 0; i--) g.lineTo(dir[i][0], dir[i][1]);
  g.closePath(); g.fill();
  g.restore();
}

// A lua ficando vermelha: pintada por cima do céu e antes do mundo, que a cobre quando a câmera está perto.
// Recortada nas mesmas peças de papel do céu (criaCeu), na mesma escala da paralaxe.
function luaDeSangue(lua, cam, k) {
  if (k <= 0.003 || !PECAS_LUA.disco) return;
  const sk = Math.pow(cam.s, 0.06), [x, y] = lua;
  const tom = (r, gr, b) => `rgb(${Math.round(mistura(255, r, k))}, ${Math.round(mistura(255, gr, k))}, ${Math.round(mistura(255, b, k))})`;
  g.save();
  g.setTransform(sk, 0, 0, sk, x - LUA.x * sk, y - LUA.y * sk);
  // o halo de papel azul vira vinho escuro, e o disco volta por cima dele com a sua sombra curta
  g.globalAlpha = k;
  g.fillStyle = 'rgb(54, 16, 24)';
  g.fill(PECAS_LUA.halo.cam);
  escalaPapel = sk;
  poe(PECAS_LUA.disco, { liso: true });
  escalaPapel = 1;
  g.globalAlpha = 1;
  // o disco vira cobre de eclipse, mais claro em cima à esquerda e escuro na borda, com fibra de papel
  g.globalCompositeOperation = 'multiply';
  const d = g.createRadialGradient(LUA.x - 20, LUA.y - 18, 4, LUA.x, LUA.y, 62);
  d.addColorStop(0, tom(190, 96, 70)); d.addColorStop(0.62, tom(150, 56, 46)); d.addColorStop(1, tom(92, 28, 30));
  g.fillStyle = d;
  g.fill(PECAS_LUA.disco.cam);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.85 * k;
  g.fillStyle = fibra;
  g.fill(PECAS_LUA.disco.cam);
  g.globalAlpha = 1;
  // e um clarão vermelho, baixo, em volta
  g.globalCompositeOperation = 'screen';
  const gd = g.createRadialGradient(LUA.x, LUA.y, 70, LUA.x, LUA.y, 250);
  gd.addColorStop(0, `rgba(120, 22, 20, ${(0.3 * k).toFixed(3)})`); gd.addColorStop(1, 'rgba(120, 22, 20, 0)');
  g.fillStyle = gd; g.fillRect(LUA.x - 260, LUA.y - 260, 520, 520);
  g.restore();
}

// As janelas do castelo, que ficavam acesas: o salão, a torre do sino, o clarão do portão (atrás da
// corte, em abadiaFundo) e as sete janelinhas das salas (na frente, em abadiaFrente). No último plano,
// todas apagadas: peças escuras por cima das acesas, no mesmo lugar.
let JANELAS_APAGADAS = null;
function apagaJanelas(cam, onde) {
  if (!JANELAS_APAGADAS) {
    const r = gerador(9191);
    JANELAS_APAGADAS = {
      fundo: [arco(565, 32, 133, 179), ...[406, 562, 718].map(x => arco(x, 44, 457, 547)),
        ret(PORTAO.x0 - 19, PORTAO.topo - 13, PORTAO.x1 - PORTAO.x0 + 42, PORTAO.base - PORTAO.topo + 46)].map(p => peca(p, '#09080c', r, 0.3, 8)),
      frente: [0, 1, 2, 3, 4, 5, 6].map(i => peca(arco(1068 + i * 34, 16, 264, 291), '#0c0613', r, 0.2, 6)),
    };
  }
  const { s, ex, ey } = cam;
  g.save();
  g.setTransform(s, 0, 0, s, ex, ey);
  escalaPapel = s;
  if (onde === 'fundo') g.filter = `blur(${(1.4 * s).toFixed(2)}px)`;   // como a camada do castelo, que é borrada
  for (const pc of JANELAS_APAGADAS[onde]) poe(pc, { semSombra: true, liso: true });
  g.filter = 'none';
  escalaPapel = 1;
  g.restore();
}
