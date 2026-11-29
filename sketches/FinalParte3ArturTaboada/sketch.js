/* =========================================================================
   RECONSTITUIÇÃO                              projeto final — terceira etapa
   Artur Taboada Dios Carvalho

   SAIR DO PLANO.

   Duas cascas finas curvas — calotas esféricas — do mesmo material e do
   mesmo tamanho são atingidas. Elas trincam, os cacos das duas se misturam
   no mesmo espaço, alguns somem, e o programa remonta as duas olhando
   APENAS para o formato das bordas quebradas. A partir do instante em que
   os cacos se separam, o solucionador não sabe mais de onde veio nenhum
   deles: não recebe posição, não recebe orientação, não recebe vizinhança e
   não é informado de quantos objetos há. Recebe um saco de contornos.

   Nas etapas 1 e 2 isso acontecia no plano, e esconder a posição de um caco
   era esconder um ângulo. Aqui são três, o encaixe tem seis graus de
   liberdade em vez de três, e a borda deixa de ser uma curva plana: vira
   uma curva no espaço, com torção além de curvatura. A estratégia continua
   a mesma — peneirar por invariante, conferir por resíduo, montar com
   restrições —, mas nenhuma peça dela sobrevive inteira à passagem, e o
   README conta o que cada uma virou e o que a medição derrubou no caminho.

   TECLAS
     clique ou R ... quebra duas cascas novas
     espaço ....... pausa (a câmera também)
     A ............ avança para a próxima fase
     E ............ acende ou apaga os encaixes
     D ............ mostra a conferência da montagem
     S ............ salva a imagem num PNG

   Feito com auxílio do Claude (AI). p5.js v2, nenhum arquivo externo: toda
   a geometria nasce em código.
   ========================================================================= */

/* -------------------------------------------------------------------------
   NÚCLEO: vetores, poses e o ajuste rígido. Nada aqui depende do p5 — só
   Math, de propósito, para que o solucionador inteiro possa ser medido em
   node, sem navegador, milhares de vezes.
   ------------------------------------------------------------------------- */

/* ---------- vetores ---------- */
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = (a) => Math.sqrt(vdot(a, a));
const vnorm = (a) => { const n = vlen(a) || 1; return vmul(a, 1 / n); };
const vdist = (a, b) => vlen(vsub(a, b));

/* ---------- poses: rotação 3x3 (9 números, linha a linha) e translação ----
   Guardo matriz em vez de quaternião porque aplicar é a operação mais
   frequente de longe, e porque composição e inversa de rotação ortogonal
   são triviais. A ortogonalidade vem do ajuste de Horn, que devolve uma
   rotação exata, não aproximada.                                          */
const IDENT = { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };

function aplica(pose, p) {
  const R = pose.R, t = pose.t;
  return [R[0] * p[0] + R[1] * p[1] + R[2] * p[2] + t[0],
          R[3] * p[0] + R[4] * p[1] + R[5] * p[2] + t[1],
          R[6] * p[0] + R[7] * p[1] + R[8] * p[2] + t[2]];
}
function aplicaTodos(pts, pose) { return pts.map((p) => aplica(pose, p)); }

function mmul(A, B) {
  const C = new Array(9);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
    }
  }
  return C;
}
const mtrans = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];

// pose composta: primeiro b, depois a
function comp3(a, b) {
  return { R: mmul(a.R, b.R), t: aplica(a, b.t) };
}
function inv3(a) {
  const Rt = mtrans(a.R);
  const m = { R: Rt, t: [0, 0, 0] };
  return { R: Rt, t: vmul(aplica(m, a.t), -1) };
}

// ângulo da rotação, em radianos: o que mede "quanto" uma pose está torta
function anguloDe(R) {
  const tr = R[0] + R[4] + R[8];
  return Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
}

/* ---------- ajuste rígido de Horn ------------------------------------------
   Dado dois conjuntos de pontos correspondentes, acha a rotação e a
   translação que levam um no outro com o menor erro quadrático. Em 2D isto
   tinha solução fechada de três linhas; em 3D é o autovetor principal de uma
   matriz 4x4 simétrica construída da covariância cruzada (Horn, 1987). Uso
   Jacobi porque 4x4 simétrica converge em meia dúzia de varreduras e porque
   assim não preciso de SVD nem de biblioteca nenhuma.
   A vantagem sobre montar a rotação "na mão" é que o resultado é sempre uma
   rotação própria: nunca aparece reflexão, que num problema de remontagem
   seria um caco espelhado — fisicamente impossível e, pior, um casamento
   falso que pareceria perfeito.                                            */
function encaixar3(movel, alvo) {
  const n = Math.min(movel.length, alvo.length);
  let pc = [0, 0, 0], qc = [0, 0, 0];
  for (let i = 0; i < n; i++) { pc = vadd(pc, movel[i]); qc = vadd(qc, alvo[i]); }
  pc = vmul(pc, 1 / n); qc = vmul(qc, 1 / n);

  let Sxx = 0, Sxy = 0, Sxz = 0, Syx = 0, Syy = 0, Syz = 0, Szx = 0, Szy = 0, Szz = 0;
  for (let i = 0; i < n; i++) {
    const p = vsub(movel[i], pc), q = vsub(alvo[i], qc);
    Sxx += p[0] * q[0]; Sxy += p[0] * q[1]; Sxz += p[0] * q[2];
    Syx += p[1] * q[0]; Syy += p[1] * q[1]; Syz += p[1] * q[2];
    Szx += p[2] * q[0]; Szy += p[2] * q[1]; Szz += p[2] * q[2];
  }

  const N = [
    [Sxx + Syy + Szz, Syz - Szy,        Szx - Sxz,        Sxy - Syx],
    [Syz - Szy,       Sxx - Syy - Szz,  Sxy + Syx,        Szx + Sxz],
    [Szx - Sxz,       Sxy + Syx,       -Sxx + Syy - Szz,  Syz + Szy],
    [Sxy - Syx,       Szx + Sxz,        Syz + Szy,       -Sxx - Syy + Szz],
  ];
  const q = autovetorPrincipal(N);
  const [w, x, y, z] = q;
  const R = [
    1 - 2 * (y * y + z * z), 2 * (x * y - w * z),     2 * (x * z + w * y),
    2 * (x * y + w * z),     1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
    2 * (x * z - w * y),     2 * (y * z + w * x),     1 - 2 * (x * x + y * y),
  ];
  const Rp = { R, t: [0, 0, 0] };
  return { R, t: vsub(qc, aplica(Rp, pc)) };
}

// Jacobi cíclico numa simétrica 4x4; devolve o autovetor de maior autovalor
function autovetorPrincipal(A) {
  const a = A.map((r) => r.slice());
  let V = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  for (let varre = 0; varre < 24; varre++) {
    let fora = 0;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) fora += a[i][j] * a[i][j];
    if (fora < 1e-20) break;
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        if (Math.abs(a[i][j]) < 1e-18) continue;
        const theta = (a[j][j] - a[i][i]) / (2 * a[i][j]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < 4; k++) {
          const aik = a[i][k], ajk = a[j][k];
          a[i][k] = c * aik - s * ajk;
          a[j][k] = s * aik + c * ajk;
        }
        for (let k = 0; k < 4; k++) {
          const aki = a[k][i], akj = a[k][j];
          a[k][i] = c * aki - s * akj;
          a[k][j] = s * aki + c * akj;
        }
        for (let k = 0; k < 4; k++) {
          const vki = V[k][i], vkj = V[k][j];
          V[k][i] = c * vki - s * vkj;
          V[k][j] = s * vki + c * vkj;
        }
      }
    }
  }
  let melhor = 0;
  for (let i = 1; i < 4; i++) if (a[i][i] > a[melhor][melhor]) melhor = i;
  const v = [V[0][melhor], V[1][melhor], V[2][melhor], V[3][melhor]];
  const n = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + v[3] * v[3]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n, v[3] / n];
}

/* =========================================================================
   A CASCA E A FRATURA EM TRÊS DIMENSÕES

   O objeto deixou de ser um disco plano e passou a ser uma casca fina curva
   — uma calota esférica. A fratura é a MESMA das etapas anteriores, e isso é
   de propósito: ela é construída no mapa exponencial da calota em torno do
   ponto atingido, onde distância geodésica e ângulo fazem um plano polar
   igual ao de antes, e só depois cada ponto é levantado para a esfera. Assim
   o padrão de impacto continua sendo o padrão de impacto — radiais, anéis em
   progressão geométrica, miolo pulverizado — e o que muda é a única coisa
   que esta etapa quer mudar: as bordas deixam de ser curvas planas.

   E elas não se tornam curvas no espaço só por causa da curvatura da casca.
   Se a trinca ficasse exatamente sobre a esfera, a borda seria uma curva
   esférica, com torção inteiramente determinada pela superfície — informação
   velha, disfarçada. Por isso a rugosidade da trinca tem duas componentes:
   uma tangente à casca, que é a de sempre, e outra ao longo da NORMAL, que
   faz a trinca sair da superfície. É essa segunda que dá à borda torção
   própria, e é ela que o casamento em 3D vai poder usar.
   ========================================================================= */

const HURST = 0.8;
const HARMONICOS = 40;
let AMOSTRAS = 64;
const DESGASTE = 0.0012;
const FALTAM = 0.10;

/*  Sorteio semeável. Em 2D eu dependia do random() do p5 e precisava do
    navegador para medir; aqui o gerador é meu, o que permite rodar milhares
    de quebras em node e repetir qualquer uma exatamente.                   */
let semente = 1;
function semear(s) { semente = (s >>> 0) || 1; }
function rnd() {
  semente = (semente + 0x6d2b79f5) >>> 0;
  let t = semente;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const aleat = (a, b) => (b === undefined ? rnd() * a : a + rnd() * (b - a));
const inteiro = (a, b) => Math.floor(aleat(a, b + 1));

const MATERIAIS3 = [
  { nome: 'vidro', raios: [7, 10], aneis: 3, miolo: 0.13, cresce: 1.75,
    funde: 0.22, aspereza: 0.050, fora: 0.40,
    cor: { corpo: [150, 180, 236], borda: [198, 216, 252] } },
  { nome: 'ceramica', raios: [6, 9], aneis: 1, miolo: 0.14, cresce: 2.00,
    funde: 0.12, aspereza: 0.042, fora: 0.55,
    cor: { corpo: [214, 170, 132], borda: [246, 220, 190] } },
  { nome: 'gelo', raios: [9, 12], aneis: 3, miolo: 0.10, cresce: 1.45,
    funde: 0.12, aspereza: 0.062, fora: 0.30, concha: 0.16,
    cor: { corpo: [104, 226, 210], borda: [188, 252, 242] } },
];

/* ---------- rugosidade auto-afim (igual às etapas anteriores) ---------- */
function perfilAspero(n, amplitude, quantos) {
  const H = quantos || HARMONICOS;
  const a = [], f = [];
  let soma = 0;
  for (let k = 1; k <= H; k++) {
    const peso = Math.pow(k, -(HURST + 0.5)) * aleat(0.55, 1.45);
    a.push(peso * (rnd() < 0.5 ? -1 : 1));
    f.push(k);
    soma += peso * peso;
  }
  const escala = amplitude / Math.sqrt(soma / 2);
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    let v = 0;
    for (let k = 0; k < H; k++) v += a[k] * Math.sin(Math.PI * f[k] * t);
    out.push(v * escala);
  }
  return out;
}

/* ---------- o mapa exponencial da calota ---------- */
// um ponto do mapa (x, y), cuja norma é a distância geodésica, vai para a casca
function paraCasca(S, p) {
  const r = Math.hypot(p[0], p[1]);
  const a = r / S.Rs;
  const ux = r > 1e-9 ? p[0] / r : 1, uy = r > 1e-9 ? p[1] / r : 0;
  const sa = Math.sin(a);
  return [S.Rs * sa * ux, S.Rs * sa * uy, S.Rs * Math.cos(a)];
}
const normalDa = (S, q) => vmul(q, 1 / S.Rs);

/*  Um caminho entre dois nós do mapa, levantado para a casca, com as duas
    rugosidades: a tangente (perpendicular ao caminho, dentro da superfície)
    e a normal (fora dela).                                                 */
function trincaNaCasca(S, mat, a1, r1, a2, r2, n, concha) {
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;

  const plano = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const ang = a1 + d * t, rr = r1 + (r2 - r1) * t;
    plano.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
  }
  const corda = Math.hypot(plano[n - 1][0] - plano[0][0], plano[n - 1][1] - plano[0][1]);

  /*  Deslocar cada ponto perpendicularmente à curva. A normal tem de sair da
      curva COMO ELA ESTAVA, não como ela está ficando. Na primeira versão eu
      escrevia o resultado no mesmo vetor que lia: a tangente em i saía de um
      ponto i-1 já deslocado e um ponto i+1 ainda intacto, e essa base mista
      encolhia — de 2,5 px para 0,31 px no pior caso — enquanto o
      deslocamento continuava com 8 px. Dividir 8 por uma base de 0,31
      arremessava o ponto: as amostras vizinhas de uma trinca chegavam a
      ficar 12 px uma da outra onde deviam ficar 1,4, e o contorno saía com
      três vezes o comprimento que devia ter, cruzando a si mesmo. No plano
      isso passava por "fratura áspera"; na casca, virava a peça furada e
      espetada que aparecia na tela. Duas passadas resolvem: lê de uma cópia
      intacta, escreve na outra.                                             */
  const deslocar = (campo) => {
    const base = plano.map((p) => p.slice());
    for (let i = 0; i < n; i++) {
      const A = base[Math.max(0, i - 1)], B = base[Math.min(n - 1, i + 1)];
      const tx = B[0] - A[0], ty = B[1] - A[1], m = Math.hypot(tx, ty) || 1;
      plano[i] = [base[i][0] - (ty / m) * campo[i], base[i][1] + (tx / m) * campo[i]];
    }
  };

  // a lasca em concha do gelo, ainda no mapa
  if (concha) {
    const amp = [];
    for (let i = 0; i < n; i++) amp.push(corda * concha * Math.sin((Math.PI * i) / (n - 1)));
    deslocar(amp);
  }

  deslocar(perfilAspero(n, corda * mat.aspereza));

  const dn = perfilAspero(n, corda * mat.aspereza * mat.fora);
  const out = [];
  for (let i = 0; i < n; i++) {
    const q = paraCasca(S, plano[i]);
    out.push(vadd(q, vmul(normalDa(S, q), dn[i])));
  }
  return out;
}

/* ---------- o padrão de impacto, igual ao das etapas 1 e 2 ---------- */
let proximaTrinca = 0;
function zerarTrincas() { proximaTrinca = 0; }

function malhaCasca(S, mat) {
  const NRAIOS = inteiro(mat.raios[0], mat.raios[1]);
  const NA = mat.aneis;
  const Rc = S.Rs * S.amax;              // raio da calota no mapa
  const r0 = Rc * mat.miolo;

  const passo = [];
  for (let j = 0; j <= NA; j++) {
    passo.push((Math.pow(mat.cresce, j) - 1) / (Math.pow(mat.cresce, NA) - 1));
  }

  const angBase = [];
  for (let i = 0; i < NRAIOS; i++) {
    angBase.push((i * 2 * Math.PI) / NRAIOS + (aleat(-0.33, 0.33) / NRAIOS) * 2 * Math.PI);
  }
  angBase.sort((p, q) => p - q);

  const no = [];
  for (let i = 0; i < NRAIOS; i++) {
    const linha = [];
    const desvio = perfilAspero(NA + 1, 0.055);
    for (let j = 0; j <= NA; j++) {
      const ang = angBase[i] + desvio[j];
      let r = r0 + (Rc - r0) * passo[j];
      if (j > 0 && j < NA) r *= 1 + aleat(-0.07, 0.07);
      if (j === NA) r = Rc;
      linha.push({ ang, r });
    }
    no.push(linha);
  }

  const arestas = [];
  const novaAresta = (pts, borda) => {
    arestas.push({ pts, borda, id: proximaTrinca++ });
    return arestas.length - 1;
  };

  const radial = [], anel = [], aro = [];
  for (let i = 0; i < NRAIOS; i++) {
    radial.push([]); anel.push([]);
    for (let j = 0; j < NA; j++) {
      const A = no[i][j], B = no[i][j + 1];
      radial[i].push(novaAresta(trincaNaCasca(S, mat, A.ang, A.r, B.ang, B.r, AMOSTRAS, 0), false));
    }
    for (let j = 0; j <= NA; j++) {
      const k = (i + 1) % NRAIOS;
      const A = no[i][j], B = no[k][j];
      if (j === NA) {
        /*  A borda da calota: um paralelo da esfera, liso, que não é quebra.
            Em 2D era um arco de circunferência e já era o pesadelo do
            método, porque desliza sobre si mesmo. Aqui é um círculo no
            espaço, e desliza exatamente do mesmo jeito.                    */
        let d = B.ang - A.ang;
        while (d <= 0) d += 2 * Math.PI;
        const pts = [];
        for (let s = 0; s < AMOSTRAS; s++) {
          const t = s / (AMOSTRAS - 1), ang = A.ang + d * t;
          pts.push(paraCasca(S, [Math.cos(ang) * Rc, Math.sin(ang) * Rc]));
        }
        aro.push(novaAresta(pts, true));
      } else {
        anel[i].push(novaAresta(
          trincaNaCasca(S, mat, A.ang, A.r, B.ang, B.r, AMOSTRAS, mat.concha || 0), false));
      }
    }
  }

  const celulas = [];
  const miolo = [];
  for (let i = 0; i < NRAIOS; i++) miolo.push([anel[i][0], 1]);
  celulas.push(miolo);
  for (let i = 0; i < NRAIOS; i++) {
    const k = (i + 1) % NRAIOS;
    for (let j = 0; j < NA; j++) {
      const deCima = j + 1 === NA ? aro[i] : anel[i][j + 1];
      celulas.push([[anel[i][j], -1], [radial[i][j], 1], [deCima, 1], [radial[k][j], -1]]);
    }
  }
  return { celulas, arestas };
}

/*  Trincas que não vão até o fim: duas células vizinhas saem grudadas numa
    só. Idêntico às etapas anteriores — é o que faz haver cacos grandes e
    irregulares em vez de um mosaico regular.                               */
function fundirAlgumas(malha, prob) {
  const dono = malha.celulas.map((_, i) => i);
  const acha = (i) => (dono[i] === i ? i : (dono[i] = acha(dono[i])));
  const usoDe = new Map();
  malha.celulas.forEach((c, i) => {
    for (const [a] of c) {
      if (!usoDe.has(a)) usoDe.set(a, []);
      usoDe.get(a).push(i);
    }
  });
  const dissolvidas = new Set();
  for (const [a, cs] of usoDe) {
    if (cs.length !== 2 || malha.arestas[a].borda) continue;
    if (rnd() > prob) continue;
    const x = acha(cs[0]), y = acha(cs[1]);
    if (x === y) continue;
    dono[x] = y;
    dissolvidas.add(a);
  }
  const grupos = new Map();
  malha.celulas.forEach((c, i) => {
    const r = acha(i);
    if (!grupos.has(r)) grupos.set(r, []);
    grupos.get(r).push(i);
  });
  return { grupos: [...grupos.values()], dissolvidas };
}

/*  Monta o contorno fechado de um caco a partir das suas arestas com sentido,
    descartando as que foram dissolvidas por fusão. O contorno sai em
    coordenadas do mundo; a passagem para o sistema local do caco é o que
    apaga toda a informação de posição.                                     */
function contornoDoCaco(malha, celulas, dissolvidas) {
  const trechos = [], ids = [];
  // arestas usadas uma vez só (as compartilhadas entre células fundidas saem)
  const conta = new Map();
  for (const c of celulas) {
    for (const [a, s] of malha.celulas[c]) {
      if (!conta.has(a)) conta.set(a, []);
      conta.get(a).push(s);
    }
  }
  for (const [a, sinais] of conta) {
    if (sinais.length > 1 || dissolvidas.has(a)) continue;
    const pts = malha.arestas[a].pts;
    trechos.push({ pts: sinais[0] > 0 ? pts : pts.slice().reverse(),
                   id: malha.arestas[a].id, borda: !!malha.arestas[a].borda });
    ids.push(malha.arestas[a].id);
  }
  if (!trechos.length) return null;

  /*  Encadear SEM nunca inverter uma aresta. Isso parece um detalhe de
      implementação e é a espinha do método: as células são escritas com
      sentido, de modo que a trinca entre dois cacos é percorrida por um num
      sentido e pelo outro no sentido contrário. Se o encadeamento pudesse
      virar uma aresta para fechar a volta mais fácil, essa garantia cairia,
      e com ela cai a comparação "frente de um contra verso do outro", que é
      como todo casamento é procurado. Na primeira versão eu encadeei pela
      ponta mais próxima, permitindo inverter, e as cordas de dois vizinhos
      verdadeiros divergiam até 43 px onde deviam divergir 2.
      As pontas são exatamente iguais (os nós são compartilhados), então
      casar por igualdade é possível e é o certo.                           */
  const usado = new Array(trechos.length).fill(false);
  usado[0] = true;
  const volta = trechos[0].pts.slice();
  const rotulo = volta.map(() => (trechos[0].borda ? -1 : trechos[0].id));
  let folga = 0;
  for (let passo = 1; passo < trechos.length; passo++) {
    const fim = volta[volta.length - 1];
    let melhor = -1, dm = Infinity;
    for (let t = 0; t < trechos.length; t++) {
      if (usado[t]) continue;
      const d = vdist(fim, trechos[t].pts[0]);
      if (d < dm) { dm = d; melhor = t; }
    }
    if (melhor < 0 || dm > 1e-6) break;        // a volta não fecha: desiste
    folga = Math.max(folga, dm);
    usado[melhor] = true;
    const pts = trechos[melhor].pts;
    const rot = trechos[melhor].borda ? -1 : trechos[melhor].id;
    for (let i = 1; i < pts.length; i++) { volta.push(pts[i]); rotulo.push(rot); }
  }
  if (usado.some((u) => !u)) return null;      // sobrou aresta: caco inválido
  folga = Math.max(folga, vdist(volta[volta.length - 1], volta[0]));
  return { pts: volta, rotulo, ids, folga, trechos: trechos.length };
}

/* =========================================================================
   A CENA: DUAS CASCAS, UM MONTE DE CACOS

   Duas calotas do mesmo material e do mesmo tamanho, em posições e
   orientações diferentes, são atingidas no próprio polo. Os cacos das duas
   vão para a mesma mesa. Alguns somem.

   O que o solucionador recebe de cada caco é só o contorno, em coordenadas
   LOCAIS: centrado no próprio centroide e girado por uma rotação sorteada de
   três eixos. Apagar a posição em 3D é mais radical do que em 2D — lá se
   escondia um ângulo, aqui se escondem três — e é por isso que esta etapa
   existe.
   ========================================================================= */

// desloca cada ponto por um campo suave próprio do caco: o desgaste
/*  O desgaste tem de ter a MESMA grandeza relativa das etapas anteriores,
    senão a comparação entre o plano e o espaço não é honesta. Lá era uma
    amplitude de Rd·0,0012 numa direção, com cinco harmônicos. Aqui eu tinha
    posto oito vezes isso em três direções — o que tornava o problema 3D
    artificialmente mais difícil e atribuía à dimensão uma dificuldade que
    era minha. Três direções independentes com a mesma amplitude de antes já
    dão um deslocamento um pouco maior, e fica assim.                      */
function amassar(pts, amplitude) {
  const n = pts.length;
  const dx = perfilAspero(n, amplitude, 5);
  const dy = perfilAspero(n, amplitude, 5);
  const dz = perfilAspero(n, amplitude, 5);
  return pts.map((p, i) => [p[0] + dx[i], p[1] + dy[i], p[2] + dz[i]]);
}

/*  Reamostra uma volta fechada a passo constante de arco. Todo o resto do
    solucionador depende de as duas bordas de uma mesma trinca terem sido
    amostradas com o mesmo espaçamento, e não com o mesmo número de pontos.  */
function porArco3(pts, passo, rotulo) {
  const n = pts.length;
  const acum = [0];
  for (let i = 1; i <= n; i++) acum.push(acum[i - 1] + vdist(pts[i - 1], pts[i % n]));
  const total = acum[n];
  const quantos = Math.max(16, Math.round(total / passo));
  const out = [], rot = [];
  let j = 0;
  for (let i = 0; i < quantos; i++) {
    const alvo = (i * total) / quantos;
    while (j < n - 1 && acum[j + 1] < alvo) j++;
    /*  Arestas vizinhas compartilham ponta, então o caminho tem segmentos de
        comprimento zero. Sem este corte o ponto interpolado voa.           */
    const vao = acum[j + 1] - acum[j];
    const t = vao > 1e-9 ? Math.min(1, Math.max(0, (alvo - acum[j]) / vao)) : 0;
    const a = pts[j], b = pts[(j + 1) % n];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    if (rotulo) rot.push(rotulo[j]);
  }
  return rotulo ? { pts: out, rotulo: rot } : out;
}

// uma rotação uniforme na esfera das rotações, por quaternião sorteado
function rotacaoSorteada() {
  const u1 = rnd(), u2 = rnd(), u3 = rnd();
  const a = Math.sqrt(1 - u1), b = Math.sqrt(u1);
  const q = [a * Math.sin(2 * Math.PI * u2), a * Math.cos(2 * Math.PI * u2),
             b * Math.sin(2 * Math.PI * u3), b * Math.cos(2 * Math.PI * u3)];
  const [w, x, y, z] = [q[3], q[0], q[1], q[2]];
  return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
          2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
          2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
}

/*  A malha de um caco, para desenhar e para a prova física. Dois anéis entre
    o contorno e o ápice, projetados na esfera, em vez de um leque direto: um
    leque só deixaria a peça visivelmente afundada no meio, porque a corda de
    uma calota larga está longe da superfície.                              */
function malhaDoCaco(S, contornoMundo) {
  let c = [0, 0, 0];
  for (const p of contornoMundo) c = vadd(c, p);
  c = vmul(c, 1 / contornoMundo.length);
  const apice = vmul(vnorm(c), S.Rs);

  const NIVEIS = 3;                       // aneis entre o contorno e o apice
  const aneis = [];
  for (let k = 0; k < NIVEIS; k++) {
    const t = k / NIVEIS;
    aneis.push(contornoMundo.map((p) =>
      vmul(vnorm(vadd(vmul(p, 1 - t), vmul(apice, t))), S.Rs)));
  }

  /*  A malha de triângulos usa o contorno RALEADO, enquanto as normais usam
      todas as amostras. O rale era de oito amostras — sete pixels — e isso
      aparecia: os dois lados de uma trinca são amostrados separadamente, e
      cortando o canto de sete em sete pixels cada um cortava para um lado,
      abrindo fendas pretas ao longo das trincas. Era isso que se via como
      "o desenho falhando". Com o contorno agora no comprimento certo, três
      amostras — menos de três pixels — cabem no orçamento.                */
  const RALO = 3;
  const n = contornoMundo.length;
  const idx = [];
  for (let i = 0; i < n; i += RALO) idx.push(i);

  /*  O SENTIDO DA VOLTA.

      O contorno sai do encadeamento das arestas da célula, e o sentido em
      que ele dá a volta depende dos sinais com que a célula foi escrita —
      ou seja, muda de caco para caco. Para o solucionador isso é
      irrelevante (ele compara frente contra verso e usa |cos| na prova da
      superfície), mas para o desenho não é: o sentido da volta é o que
      decide para que lado apontam as normais da malha, e metade dos cacos
      saía com a normal para dentro. Eles ficavam pretos, e o que se via era
      uma casca com buracos. Mede-se o sentido pela normal de Newell do anel
      externo contra a direção do ápice — que é, por construção, para fora —
      e inverte-se a ordem dos vértices quando preciso.                     */
  let newell = [0, 0, 0];
  for (let a = 0; a < idx.length; a++) {
    const p = aneis[0][idx[a]], q = aneis[0][idx[(a + 1) % idx.length]];
    newell = vadd(newell, vcross(p, q));
  }
  const virar = vdot(newell, apice) < 0;
  const tri = [];
  const por = (A, B, C) => tri.push(virar ? [A, C, B] : [A, B, C]);

  for (let k = 0; k + 1 < NIVEIS; k++) {
    for (let a = 0; a < idx.length; a++) {
      const i = idx[a], j = idx[(a + 1) % idx.length];
      por(aneis[k][i], aneis[k][j], aneis[k + 1][j]);
      por(aneis[k][i], aneis[k + 1][j], aneis[k + 1][i]);
    }
  }
  for (let a = 0; a < idx.length; a++) {
    const i = idx[a], j = idx[(a + 1) % idx.length];
    por(aneis[NIVEIS - 1][i], aneis[NIVEIS - 1][j], apice);
  }

  /*  A normal da superfície em cada amostra do contorno. É a informação que
      o plano não tinha e que 3D dá de graça: uma casca quebrada e remontada
      tem de voltar LISA através da trinca, e não com uma dobra. Medida um
      pouco para dentro da borda, na primeira faixa da malha, para não pegar
      a rugosidade da própria trinca.                                      */
  const normais = [];
  const n0 = contornoMundo.length, VAO = 10;
  for (let i = 0; i < n0; i++) {
    /*  A tangente é tomada com base larga, de dez amostras para cada lado.
        Com base de uma amostra — 0,9 px numa curva rugosa — a direção é
        quase só ruído, e medido assim a prova da superfície separava mal:
        10% dos vizinhos verdadeiros apareciam com as normais a 50 graus uma
        da outra, o que é ruído da minha conta, não dobra da casca.         */
    const a = aneis[0][((i - VAO) % n0 + n0) % n0];
    const b = aneis[0][(i + VAO) % n0];
    const tang = vsub(b, a);
    /*  A segunda direção era a corda até o PRIMEIRO ANEL da malha, que fica
        a um terço do caminho do ápice. Numa casca curva, uma corda longa
        mergulha para dentro da superfície — e o mergulho é da ordem do
        quadrado do comprimento sobre o raio. Para um caco grande isso dava
        à normal uma inclinação de 6 a 13 graus, e como a prova da
        superfície mede 1 - |cos| entre as duas normais, 10 graus já valem
        0,015: exatamente o limiar. Resultado medido: a dobra barrava 15 de
        36 vizinhanças VERDADEIRAS de borda longa — justamente as mais
        fáceis, porque são as de cacos grandes. A corda curta não mergulha.  */
    const perto = vmul(vnorm(vadd(vmul(aneis[0][i], 0.96), vmul(apice, 0.04))), S.Rs);
    const paraDentro = vsub(perto, aneis[0][i]);
    const nn = vnorm(vcross(tang, paraDentro));
    normais.push(virar ? vmul(nn, -1) : nn);   // sempre para fora da casca
  }

  // sondas: pontos seguramente dentro da peça, para a prova de invasão
  const sondas = [apice];
  const meio = aneis[Math.min(1, NIVEIS - 1)];
  for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 8))) sondas.push(meio[i]);

  return { tri, sondas, normais, apice, centro: c };
}

/*  Constrói uma quebra inteira. Devolve a lista de cacos — cada um com o
    contorno em coordenadas locais, a pose verdadeira (que o solucionador
    nunca vê), os identificadores das trincas que o cercam (só para a
    conferência) e a malha para desenho e colisão.                          */
function quebrar3(forcado) {
  zerarTrincas();
  const mat = forcado || MATERIAIS3[inteiro(0, MATERIAIS3.length - 1)];
  const Rs = 150, amax = aleat(0.72, 0.95);          // calota de ~45°
  const passoArco = Rs * 0.006;

  /*  As duas cascas precisam nascer SEPARADAS. Na primeira versão o centro
      de cada uma era sorteado num cubo de 80 px de lado, com Rs = 150 — ou
      seja, elas se atravessavam, e a fase do objeto inteiro mostrava um
      emaranhado de superfícies cruzadas que parecia defeito da malha. Elas
      ficam lado a lado, com folga, e cada uma com a sua orientação.      */
  const cascas = [];
  const vao = Rs * 1.45;
  for (let k = 0; k < 2; k++) {
    const R = rotacaoSorteada();
    cascas.push({ Rs, amax, pose: { R,
      t: [(k === 0 ? -vao : vao) + aleat(-12, 12), aleat(-18, 18), aleat(-18, 18)] } });
  }

  const cacos = [];
  for (let k = 0; k < 2; k++) {
    const S = cascas[k];
    const malha = malhaCasca(S, mat);
    const { grupos, dissolvidas } = fundirAlgumas(malha, mat.funde);
    for (const g of grupos) {
      const c = contornoDoCaco(malha, g, dissolvidas);
      if (!c || c.pts.length < 16) continue;

      // o contorno no sistema da calota, já reamostrado e amassado
      const am = porArco3(amassar(c.pts, Rs * DESGASTE), passoArco, c.rotulo);
      const canonico = am.pts, rotulos = am.rotulo;
      if (canonico.length < 20) continue;

      // para o mundo
      const mundo = aplicaTodos(canonico, S.pose);
      const malhaC = malhaDoCaco(S, canonico);

      // sistema local: centrado no centroide e girado
      let cen = [0, 0, 0];
      for (const p of mundo) cen = vadd(cen, p);
      cen = vmul(cen, 1 / mundo.length);
      const Q = rotacaoSorteada();
      const giro = { R: Q, t: [0, 0, 0] };
      const local = mundo.map((p) => aplica(giro, vsub(p, cen)));
      const verdade = { R: mtrans(Q), t: cen };

      cacos.push({
        local, verdade, origem: k, ids: c.ids, rotulos,
        /*  A normal nasce no sistema da CALOTA, como o contorno. O contorno
            é levado ao mundo pela pose da casca e só depois ao sistema
            local do caco; a normal estava pulando a primeira dessas duas
            voltas. Como cada caco é girado depois por uma rotação própria,
            o erro não se cancelava entre dois vizinhos: virava uma rotação
            diferente para cada um. Medida contra a normal verdadeira da
            esfera, a normal entregue estava a 55 graus de distância na
            mediana — ou seja, era ruído. A prova da superfície, que eu
            tinha medido "ajudar", estava comparando duas direções
            aleatórias; o que ela realmente fazia era rejeitar ao acaso, e
            foi por isso que precisei afrouxar o limiar da dobra três vezes
            para ela deixar passar os casamentos certos.                   */
        normais: malhaC.normais.map((v) =>
          aplica(giro, aplica({ R: S.pose.R, t: [0, 0, 0] }, v))),
        tri: malhaC.tri.map((t) => t.map((p) => aplica(giro, vsub(aplica(S.pose, p), cen)))),
        sondas: malhaC.sondas.map((p) => aplica(giro, vsub(aplica(S.pose, p), cen))),
        raio: Math.max(...local.map((p) => vlen(p))),
        sumiu: false, colocado: false, folga: c.folga, trechos: c.trechos,
      });
    }
  }

  // algumas peças somem da mesa
  const ordem = cacos.map((_, i) => i);
  for (let i = ordem.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }
  const quantas = Math.floor(aleat(0, FALTAM * cacos.length + 1));
  for (const i of ordem.slice(0, quantas)) cacos[i].sumiu = true;

  return { mat, cascas, cacos, sumiram: quantas };
}

/*  O que atravessa para o solucionador: contornos em ordem sorteada e nada
    mais. A linha é escrita assim, curta e única, para poder ser auditada.  */
function entregar(quebra) {
  const naMesa = quebra.cacos.map((_, i) => i).filter((i) => !quebra.cacos[i].sumiu);
  const ordem = naMesa.slice();
  for (let i = ordem.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }
  /*  O que atravessa: contorno, normal da superfície em cada amostra e as
      sondas de volume. Nada de posição, nada de vizinhança, nada do número
      de objetos. A normal é geometria do próprio caco, não informação
      privilegiada: qualquer casco de porcelana na mão de alguém tem lado de
      dentro e lado de fora.                                                */
  return { contornos: ordem.map((i) => quebra.cacos[i].local),
           normais: ordem.map((i) => quebra.cacos[i].normais),
           sondas: ordem.map((i) => quebra.cacos[i].sondas),
           ordem };
}
/* =========================================================================
   O SOLUCIONADOR EM TRÊS DIMENSÕES

   O que muda em relação às etapas 1 e 2 não é a estratégia — peneirar por um
   descritor invariante, conferir por resíduo, montar com restrições — e sim
   cada peça dela, porque nenhuma sobrevive à passagem para o espaço.

   O DESCRITOR. Em 2D era o giro acumulado da tangente: um número por ponto,
   invariante por rotação e translação, e que em 3D não basta, porque duas
   curvas podem ter a mesma curvatura e torções diferentes. A generalização
   óbvia seria curvatura e torção, mas torção é terceira derivada e no
   discreto é quase só ruído. Uso em vez disso o que eu medi funcionar:
   DISTÂNCIAS DE CORDA em três escalas — |p(i+d) - p(i)| para d de 12, 28 e
   56 amostras. São invariantes rígidos exatos, não têm derivada nenhuma, e
   medidos contra a verdade separam muito bem: entre vizinhos de verdade a
   diferença fica em 0,03 a 1,6 px, e entre pontos ao acaso a mediana é de
   1,9 a 15 px conforme a escala.

   O CRIVO. Em 2D eu varria todos os pares de cacos. Aqui indexo TODAS as
   amostras de todos os cacos numa tabela pelo descritor quantizado, e cada
   amostra pergunta uma vez só quem combina com ela. O crivo deixa de ser
   quadrático no número de cacos e passa a ser linear no número de amostras,
   o que é o que torna 3D viável: são três vezes mais amostras por contorno.

   O ENCAIXE. Em 2D o movimento rígido ótimo saía de uma fórmula de três
   linhas. Em 3D é o autovetor principal de uma 4x4 (Horn), e com uma
   vantagem que não é detalhe: ele devolve sempre uma rotação PRÓPRIA, nunca
   uma reflexão — um caco espelhado seria fisicamente impossível e, pior, um
   casamento falso com resíduo perfeito.
   ========================================================================= */

let CORDAS = [4, 10, 20];         // escalas do descritor, em amostras
let TOLC = [0.22, 0.30, 0.44];    // tolerância da corda, em px (p95 medido)
let TOLG = [0.40, 0.43, 0.51];    // tolerância do giro acumulado, em rad (p95 medido)
let MINRUN = 8;                 // corrida mínima para um candidato existir
let PERTO3 = 0.16;              // resíduo máximo de um casamento, em px
let LOCAL = 0.7;                // afastamento local que encerra a corrida, px
/*  A dobra máxima era 0,012 e o p90 das dobras de vizinhanças VERDADEIRAS é
    0,027: eu estava barrando 23% dos casamentos certos com um limiar
    apertado abaixo da própria distribuição que ele devia aceitar.        */
let DOBRA = 0.01;                 // quanto a casca pode dobrar através da trinca
let PONTES = 0;                   // pontes independentes exigidas para fundir

/*  Estes três valores saíram de varredura em DUAS séries de sementes
    diferentes, e a escolha não foi pelo melhor número e sim pelo melhor
    comportamento: dobra 0,01, ponte 1 e comprimento mínimo 120 é o ponto
    em que o programa deixa de errar. Ele coloca menos — 78% em vez de 91% —
    e o que coloca está certo, sem nenhum par errado e sem nenhum grupo
    misturado nas 20 quebras das duas séries. Um objeto remontado em cinco
    partes certas é um resultado; em duas partes misturadas é uma mentira.  */
let LMIN = 28;                    // comprimento mínimo de um candidato aceito
let TOCAM = 1e9;                  // desligado: ver README — contato não corrobora em 3D                   // amostras de borda encostadas para valer como contato
const VOTOS = 3;                  // destaques mínimos numa faixa de diagonal
const FOLGA3 = 1.15;              // vantagem de comprimento para desempatar
const PRECISA3 = 0.75;            // vantagem de resíduo para desempatar
let TOLANG = 0.12;             // incoerência angular máxima num ciclo, rad
let TOLPOS = 2.5;              // incoerência de posição máxima num ciclo, px
const INVADE = 3;                 // sondas dentro de outro caco para barrar
const ESPESSURA = 2.2;            // de quão perto duas cascas são "a mesma"

/* ---------- preparo: descritores ----------------------------------------
   Dois invariantes por amostra e por escala, e eles se completam.

   O primeiro é a DISTÂNCIA DE CORDA, |p(i+d) - p(i)|: diz o quanto a curva
   se enrola, não tem derivada nenhuma e por isso não amplifica ruído.

   O segundo é o GIRO ACUMULADO da tangente dentro da janela, que é o
   análogo direto do invariante que fez a etapa 1 funcionar no plano. Ele
   distingue coisas que a corda confunde: duas curvas podem ter a mesma
   distância entre as pontas e caminhos completamente diferentes entre elas.
   A tangente é tomada com base larga, de oito amostras para cada lado, pelo
   mesmo motivo de sempre — tangente de amostras vizinhas numa curva rugosa
   é quase só ruído.                                                        */
let BASE_TANG = 4;

function giroAcumulado(p) {
  const n = p.length;
  const T = [];
  for (let i = 0; i < n; i++) {
    T.push(vnorm(vsub(p[(i + BASE_TANG) % n], p[((i - BASE_TANG) % n + n) % n])));
  }
  const g = new Float32Array(2 * n);
  let acc = 0;
  for (let i = 0; i < 2 * n; i++) {
    g[i] = acc;
    const a = T[i % n], b = T[(i + 1) % n];
    acc += Math.acos(Math.max(-1, Math.min(1, vdot(a, b))));
  }
  return g;
}

function descritores(p) {
  const n = p.length;
  const c = CORDAS.map(() => new Float32Array(n));
  for (let k = 0; k < CORDAS.length; k++) {
    const d = CORDAS[k];
    for (let i = 0; i < n; i++) c[k][i] = vdist(p[i], p[(i + d) % n]);
  }
  const g = giroAcumulado(p);
  const t = CORDAS.map(() => new Float32Array(n));
  for (let k = 0; k < CORDAS.length; k++) {
    const d = CORDAS[k];
    for (let i = 0; i < n; i++) t[k][i] = g[i + d] - g[i];
  }
  return { c, t };
}

function preparar3(contornos, normais) {
  const frente = [], verso = [];
  for (let k = 0; k < contornos.length; k++) {
    const pts = contornos[k];
    const nn = normais ? normais[k] : null;
    let cen = [0, 0, 0];
    for (const p of pts) cen = vadd(cen, p);
    cen = vmul(cen, 1 / pts.length);
    let raio = 0;
    for (const p of pts) raio = Math.max(raio, vdist(p, cen));
    const dF = descritores(pts);
    const ag = agitacaoDe(pts);
    frente.push({ p: pts, c: dF.c, t: dF.t, n: nn, ag, cen, raio });
    const r = pts.slice().reverse();
    const dV = descritores(r);
    const agV = new Float64Array(ag.length);
    for (let i = 0; i < ag.length; i++) agV[i] = ag[ag.length - 1 - i];
    verso.push({ p: r, c: dV.c, t: dV.t, n: nn ? nn.slice().reverse() : null, ag: agV });
  }
  return { frente, verso };
}

/*  COMO ACHAR A DIAGONAL — e duas tentativas medidas e descartadas.

    Uma trinca compartilhada aparece como uma corrida: índices que andam
    juntos nos dois contornos, um pela frente e o outro pelo verso. Achar a
    vizinhança é achar essa diagonal.

    PRIMEIRA TENTATIVA: índice global. Indexar todas as amostras de todos os
    cacos numa tabela pelo descritor quantizado e deixar cada amostra
    perguntar uma vez só quem combina com ela — o crivo deixaria de ser
    quadrático no número de cacos. Dois resultados mataram a ideia. Um, de
    custo: o descritor de corda tem ENTROPIA BAIXA, porque num trecho liso
    |p(i+d) - p(i)| vale quase exatamente d·h onde quer que se meça; milhares
    de amostras caem na mesma gaveta e a consulta degenera em varredura — 70
    s por quebra. Outro, fatal: mesmo consultando só as amostras mais
    dobradas de cada caco e votando nas diagonais, o voto não separa. Medido
    numa quebra, a faixa certa de um par vizinho recebeu 53 votos enquanto
    faixas de pares NÃO vizinhos chegaram a 198, com 456 mil faixas de ruído.

    O erro de fundo era o critério: contar QUANTAS amostras concordam. Num
    descritor de entropia baixa, concordar é fácil. O que é difícil, e o que
    de fato distingue, é concordar EM SEQUÊNCIA — a chance de n amostras
    seguidas concordarem por acaso cai exponencialmente com n, enquanto a
    chance de n amostras espalhadas concordarem cai nada.

    SEGUNDA, QUE FICOU: varredura por par, subamostrada. Para cada par de
    cacos e cada diagonal, mede-se a corrida CONSECUTIVA mais longa de
    concordância nas três escalas. Pulando de quatro em quatro nos dois eixos
    o custo cai dezesseis vezes e nada se perde, porque a corrida que
    interessa tem mais de trinta amostras. É menos elegante que a tabela e é
    o que funciona.                                                        */

/*  O crivo exige DUAS escalas, não três. A maior janela do descritor tem 56
    amostras e, numa trinca compartilhada curta — e a mediana das que o
    crivo perdia era de 91 amostras —, essa janela extravasa a trinca e
    compara pedaços que não têm nada a ver um com o outro, matando a
    comparação justamente nos pares difíceis. Medido, exigir duas escalas em
    vez de três leva o recall de 44% para 53%, e junto com a dobra mais
    frouxa, de 44% para 70%.                                               */
let ESCALAS = 2;

/*  A BORDA QUE NÃO É QUEBRA.

    A calota tem um bordo, e o bordo é um círculo liso: não foi quebrado,
    foi cortado. Dois trechos QUAISQUER desse círculo são congruentes entre
    si — um círculo desliza sobre si mesmo —, de modo que dois cacos que
    não têm nada a ver um com o outro apresentam bordas que casam a menos
    de um pixel ao longo de oitenta amostras. Medido: em 33 de 130
    vizinhanças verdadeiras de borda longa, a corrida mais longa na
    diagonal escolhida NÃO era a trinca que as une, era um trecho do bordo
    — as peças casavam a 0,6 px num lugar que, no objeto original, ficava a
    123 px de distância. A pose saía 180 graus girada, a prova da
    superfície reprovava com razão, e o par inteiro se perdia junto.

    O solucionador não é informado de qual parte do contorno é bordo. Ele
    não precisa: o bordo se denuncia por ser LISO. Mede-se em cada amostra
    a agitação — o desvio-padrão do giro discreto numa janela de dezessete
    amostras —, que num arco de círculo é zero e numa trinca é a assinatura
    da fratura. Medido em 25 mil amostras: com limiar 0,05 caem 80% das
    amostras de bordo e NENHUMA amostra de trinca. Os 20% de bordo que
    sobram são os pedacinhos junto das quinas, onde a janela já pega
    trinca, e são curtos demais para formar corrida.

    Uma amostra lisa não casa com nada. Não é que ela case mal: é que ela
    casa com tudo, e casar com tudo não é evidência de coisa nenhuma.     */
function agitacaoDe(p) {
  const n = p.length, g = new Float64Array(n), J = 8;
  for (let i = 0; i < n; i++) {
    const a = vnorm(vsub(p[i], p[(i - 1 + n) % n])), b = vnorm(vsub(p[(i + 1) % n], p[i]));
    g[i] = Math.acos(Math.max(-1, Math.min(1, vdot(a, b))));
  }
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0, s2 = 0;
    for (let k = -J; k <= J; k++) { const v = g[((i + k) % n + n) % n]; s += v; s2 += v * v; }
    const m = s / (2 * J + 1);
    out[i] = Math.sqrt(Math.max(0, s2 / (2 * J + 1) - m * m));
  }
  return out;
}

function casa3(A, B, i, j) {
  if (A.ag[i] < LISO || B.ag[j] < LISO) return false;
  for (let k = 0; k < ESCALAS; k++) {
    if (Math.abs(A.c[k][i] - B.c[k][j]) > TOLC[k]) return false;
    if (Math.abs(A.t[k][i] - B.t[k][j]) > TOLG[k]) return false;
  }
  return true;
}

/*  A varredura ia de duas em duas amostras, e o comentário acima dizia que
    nada se perdia porque "a corrida que interessa tem mais de trinta
    amostras". Isso valia quando o contorno saía três vezes mais longo do
    que devia. Com a fratura corrigida, a corrida que interessa tem vinte e
    poucas amostras, e pular de duas em duas custa 3 pontos de colocação e
    meia parte por quebra. Volta a ser de uma em uma: dobra o custo da
    varredura — de 0,55 s para 1,1 s por quebra — e é o que ela vale.     */
let LISO = 0.03;                  // agitação mínima para uma amostra valer como evidência
let PULO = 1;                     // subamostragem da varredura, nos dois eixos
let DIAGS = 16;                   // quantas diagonais por par vão à conferência

function varrerPar(prep, a, b) {
  const A = prep.frente[a], B = prep.verso[b];
  const na = A.p.length, nb = B.p.length;
  const minimo = Math.floor(MINRUN / PULO);
  const achados = [];
  /*  A corrida tolera falhas isoladas. Sem isso, uma única amostra fora da
      tolerância — e há sempre uma, porque o desgaste é aleatório — parte a
      corrida em duas metades curtas e a vizinhança é perdida. Duas falhas
      seguidas encerram; uma só, não.                                       */
  for (let d = 0; d < nb; d += PULO) {
    let corrida = 0, falhas = 0, melhor = 0, fim = 0;
    for (let i = 0; i < na + MINRUN; i += PULO) {
      const ii = i % na, jj = ((ii - d) % nb + nb) % nb;
      if (casa3(A, B, ii, jj)) {
        corrida++; falhas = 0;
        if (corrida > melhor) { melhor = corrida; fim = ii; }
      } else if (++falhas <= 1 && corrida > 0) {
        corrida++;
      } else { corrida = 0; falhas = 0; }
    }
    if (melhor >= minimo) achados.push({ d, L: melhor * PULO, fim });
  }
  if (!achados.length) return [];
  /*  Diagonais vizinhas descrevem a mesma trinca; fica a de corrida mais
      longa em cada grupo de quatro.                                       */
  achados.sort((u, v) => v.L - u.L);
  const ficam = [];
  for (const c of achados) {
    if (ficam.some((f) => Math.abs(((f.d - c.d) % nb + nb) % nb) < 16 ||
                          Math.abs(((c.d - f.d) % nb + nb) % nb) < 16)) continue;
    ficam.push(c);
    if (ficam.length >= DIAGS) break;
  }
  return ficam;
}

/*  De cada diagonal votada, extrai a corrida, ajusta rigidamente e mede o
    resíduo. Depois estica a corrida pelas pontas enquanto as duas bordas
    continuarem juntas — é isto que dá fim preciso à vizinhança e faz o canto
    aparecer sozinho, sem ser procurado.                                    */
function corridaDe(prep, a, b, diag) {
  const A = prep.frente[a], B = prep.verso[b];
  const na = A.p.length, nb = B.p.length;
  const casa = (i) => casa3(A, B, i, ((i - diag) % nb + nb) % nb);
  // a corrida mais longa de índices que casam, nessa diagonal
  let ini = -1, len = 0, iAtual = -1, lAtual = 0, falhas = 0;
  for (let i = 0; i < na + MINRUN; i++) {
    const ii = i % na;
    if (casa(ii)) {
      if (lAtual === 0) iAtual = ii;
      lAtual++; falhas = 0;
      if (lAtual > len) { len = lAtual; ini = iAtual; }
    } else if (lAtual > 0 && ++falhas <= 4) {
      lAtual++;
    } else { lAtual = 0; falhas = 0; }
  }
  if (len < MINRUN) return null;
  len = Math.min(len, Math.min(na, nb) - 2);

  const pega = (i0, L) => {
    const P = [], Q = [];
    for (let t = 0; t < L; t++) {
      const i = (i0 + t) % na, j = ((i - diag) % nb + nb) % nb;
      P.push(A.p[i]); Q.push(B.p[j]);
    }
    return [P, Q];
  };
  /*  O RESÍDUO MEDIDO ATÉ O FIO, E NÃO ATÉ A AMOSTRA.

      Os dois lados de uma trinca são reamostrados cada um por conta
      própria, a um passo de 0,9 px, e as duas grades não começam no mesmo
      ponto. A amostra t de um lado cai, portanto, até meio passo adiante
      ou atrás da amostra t do outro, AO LONGO da borda — um deslocamento
      que não é erro de encaixe nenhum, é escolha de onde amostrar. Medindo
      ponto contra ponto, esse meio passo vira 0,44 px de resíduo em todo
      casamento verdadeiro, e como os falsos vinham com 0,47 px o resíduo
      parava de dizer qualquer coisa: certos e errados indistinguíveis.
      Medindo a distância do ponto ao FIO do outro contorno — ao segmento,
      não ao vértice — o deslocamento tangencial desaparece e sobra só o
      afastamento real entre as duas bordas. Os verdadeiros caem para
      0,05 px e os falsos ficam onde estavam.                              */
  const aoFio = (x, i) => {
    let m = Infinity;
    for (let k = -2; k <= 1; k++) {
      const u = A.p[((i + k) % na + na) % na], v = A.p[((i + k + 1) % na + na) % na];
      const ab = vsub(v, u), ap = vsub(x, u);
      const dd = vdot(ab, ab) || 1e-9;
      const s = Math.max(0, Math.min(1, vdot(ap, ab) / dd));
      const d = vdist(x, vadd(u, vmul(ab, s)));
      if (d < m) m = d;
    }
    return m;
  };
  /*  O PÉ DO PONTO NO FIO: o mesmo cálculo de aoFio, mas devolvendo o ponto
      em vez da distância. É o que o refino abaixo precisa.                */
  const peNoFio = (x, i) => {
    let m = Infinity, pe = x;
    for (let k = -3; k <= 2; k++) {
      const u = A.p[((i + k) % na + na) % na], v = A.p[((i + k + 1) % na + na) % na];
      const ab = vsub(v, u), ap = vsub(x, u);
      const dd = vdot(ab, ab) || 1e-9;
      const s = Math.max(0, Math.min(1, vdot(ap, ab) / dd));
      const c = vadd(u, vmul(ab, s));
      const d = vdist(x, c);
      if (d < m) { m = d; pe = c; }
    }
    return pe;
  };

  /*  O ENCAIXE REFINADO CONTRA O FIO, E NÃO CONTRA A AMOSTRA.

      O resíduo já era medido até o fio do outro contorno, mas o AJUSTE que
      produzia esse resíduo ainda era calculado amarrando a amostra t de um
      lado à amostra t do outro. Essas duas grades não começam no mesmo
      ponto — cada lado foi reamostrado por conta própria —, e o
      descasamento de fase, que é meio passo ao LONGO da borda, entrava no
      ajuste como se fosse erro a corrigir: a pose saía torcida para
      compensar um deslocamento que não existe. Medido pelo funil, isso
      barrava 67 vizinhanças verdadeiras por "resíduo alto" — mais do que
      qualquer outra peneira.

      O conserto é o passo de ICP: com a pose atual, projeta-se cada ponto
      no FIO do outro contorno e reajusta-se contra esses pés. Duas
      iterações bastam, porque a pose de partida já está quase certa. Quem
      ganha com isso é só o casamento verdadeiro: num par que não é
      vizinho, projetar no fio não aproxima nada, porque não há fio nenhum
      por perto para projetar.                                            */
  /*  A BORDA VIRADA DO AVESSO, e por que a normal tem de entrar no ajuste.

      Medido: em 33 de 130 vizinhanças verdadeiras de borda longa, o ajuste
      achava uma pose 180 graus girada em torno da própria trinca. Ela casa
      as duas bordas a 0,009 px — melhor do que a pose verdadeira, que
      carrega os 0,4 px do desgaste — e põe a casca do lado errado. A prova
      da superfície rejeitava, com toda a razão, e eu contabilizava a
      vizinhança como perdida. Não estava perdida: estava encontrada e
      virada do avesso.

      A causa é geométrica. A trinca é quase plana, porque quase toda a
      rugosidade dela é tangente à casca; e uma curva quase plana, lida ao
      contrário, tem uma segunda congruência consigo mesma — o giro de meia
      volta em torno dela. Olhando só para a CURVA, as duas poses são
      indistinguíveis, e a errada ganha porque não paga o desgaste.

      A saída é não olhar só para a curva. Junto de cada ponto entra no
      ajuste um ponto fantasma deslocado pela NORMAL da superfície ali; com
      ele, o ajuste tem de alinhar ao mesmo tempo a borda e o lado de fora
      da casca, e o giro de meia volta deixa de ser congruência nenhuma. O
      resíduo continua sendo medido só nos pontos de verdade — o fantasma
      serve para escolher a pose, não para julgá-la.                       */
  /*  A BORDA VIRADA DO AVESSO.

      Medido: em 33 de 130 vizinhanças verdadeiras de borda longa, o ajuste
      achava uma pose 180 graus girada em torno da própria trinca. Ela casa
      as duas bordas a 0,009 px — MELHOR do que a pose verdadeira, que
      carrega os 0,4 px do desgaste — e põe a casca do lado errado. A prova
      da superfície rejeitava, com toda a razão, e eu contabilizava a
      vizinhança como perdida. Não estava perdida: estava encontrada e
      virada do avesso.

      A causa é geométrica. Quase toda a rugosidade da trinca é tangente à
      casca, de modo que a borda é uma curva QUASE PLANA; e uma curva plana,
      lida ao contrário, é congruente consigo mesma por um giro de meia
      volta em torno de um eixo no seu próprio plano. Olhando só para a
      curva, as duas poses são indistinguíveis — e a errada ganha porque não
      paga o desgaste. Pior: a correspondência é tão achatada que a matriz
      4x4 do ajuste de Horn fica com dois autovalores quase iguais, e qual
      dos dois ramos sai é sorte do solver. É por isso que refinar não
      conserta: cada volta de ICP pode pular de um ramo para o outro.

      A SAÍDA QUE NÃO FUNCIONA é pôr a normal dentro do ajuste, deslocando
      cada ponto por um fantasma ao longo dela. Resolve o giro — as dobras
      barradas caem de 33 para 2 — e destrói o programa: 34 pares errados e
      23 partes misturadas em 30 quebras, contra zero e zero. A razão é
      óbvia depois de medida: se o ajuste é escolhido para alinhar as
      normais, a dobra fica pequena POR CONSTRUÇÃO, e a prova da superfície
      — que sozinha leva a precisão de 6% para 99,5% — deixa de ser uma
      prova. Não se pode usar a mesma informação para montar a hipótese e
      para julgá-la.

      A saída que funciona é tratar o giro como o que ele é: uma SEGUNDA
      HIPÓTESE discreta. O ajuste continua cego às normais; quando a dobra
      reprova, constrói-se explicitamente a pose girada de meia volta em
      torno do eixo principal do trecho casado e pergunta-se de novo. A
      prova da superfície continua independente do ajuste, e é ela que
      escolhe entre as duas.                                              */
  const mede = (i0, L) => {
    const [P, Q] = pega(i0, L);
    let fit = encaixar3(Q, P);            // leva o caco b para o sistema de a
    /*  Duas voltas de ICP: com a pose atual, projeta cada ponto no FIO do
        outro contorno e reajusta contra esses pés. O ajuste por índice
        carrega o descasamento de fase das duas reamostragens — meio passo
        AO LONGO da borda, que não é erro de encaixe — e a pose saía torcida
        para compensar um deslocamento que não existe. Pelo funil, isso
        barrava 67 vizinhanças verdadeiras por resíduo alto.               */
    for (let volta = 0; volta < 2; volta++) {
      const pes = [];
      for (let t = 0; t < L; t++) pes.push(peNoFio(aplica(fit, Q[t]), (i0 + t) % na));
      fit = encaixar3(Q, pes);
    }
    let s = 0;
    for (let t = 0; t < L; t++) s += aoFio(aplica(fit, Q[t]), (i0 + t) % na);
    return { fit, erro: s / L };
  };

  /*  A AUTO-CONGRUÊNCIA DO TRECHO, medida em vez de adivinhada.

      Primeiro eu tentei construir o giro de meia volta a partir do eixo
      principal do trecho, e não funcionou: medido, o eixo do giro espúrio
      não é a tangente, nem a normal, nem a binormal — tem componente nas
      três. A razão é que as trincas desta quebra são arcos quase
      CIRCULARES (radiais e circunferenciais sobre a calota), e um arco de
      círculo lido ao contrário é congruente consigo mesmo por um giro em
      torno da mediatriz da sua corda, que é um eixo do plano do arco e não
      tem nome no triedro local.

      Em vez de deduzi-lo, mede-se: qual é o movimento rígido que leva o
      trecho nele mesmo lido de trás para frente? É um ajuste de Horn do
      trecho contra o seu próprio inverso. Se o trecho for um arco de
      círculo, ele sai exato; se for bem rugoso, não existe tal movimento e
      o resíduo dele próprio avisa — e aí não há ambiguidade para desfazer.  */
  const autoCongruencia = (i0, L) => {
    const P = [], R = [];
    for (let t = 0; t < L; t++) {
      P.push(A.p[(i0 + t) % na]);
      R.push(A.p[(i0 + L - 1 - t) % na]);
    }
    const S = encaixar3(P, R);
    let s = 0;
    for (let t = 0; t < L; t++) s += vdist(aplica(S, P[t]), R[t]);
    return { S, erro: s / L };
  };

  // resíduo e dobra de uma pose qualquer sobre um trecho
  const julgar = (fit, i0, L) => {
    let s = 0;
    for (let t = 0; t < L; t++) s += aoFio(aplica(fit, B.p[((i0 + t - diag) % nb + nb) % nb]), (i0 + t) % na);
    let dobra = 0;
    if (A.n && B.n) {
      const ds = [];
      for (let t = 0; t < L; t++) {
        const i = (i0 + t) % na, j = ((i - diag) % nb + nb) % nb;
        ds.push(1 - Math.abs(vdot(aplica({ R: fit.R, t: [0, 0, 0] }, B.n[j]), A.n[i])));
      }
      ds.sort((u, v) => u - v);
      dobra = ds[ds.length >> 1];
    }
    return { erro: s / L, dobra };
  };

  let r = mede(ini, len);
  if (r.erro > PERTO3) return null;

  /*  Estica pelas pontas pelo AFASTAMENTO LOCAL do ponto novo, não pela
      média da corrida. A diferença não é de gosto. Esticando pela média até
      o limite de aceitação, toda corrida sai com a média encostada nesse
      limite — e aí o resíduo deixa de distinguir qualquer coisa: medido,
      certos e errados vinham todos com erro entre 1,48 e 1,50, e a única
      coisa que ainda separava era o comprimento. Esticando pelo ponto novo,
      a corrida termina onde as duas bordas realmente se afastam e a média
      continua dizendo o quanto o encaixe é justo.                          */
  let fit = r.fit;
  for (let lado = 0; lado < 2; lado++) {
    for (let passo = 0; passo < 900; passo++) {
      if (len + 1 > Math.min(na, nb) - 2) break;
      const i = lado === 0 ? ((ini - 1) % na + na) % na : (ini + len) % na;
      const j = ((i - diag) % nb + nb) % nb;
      if (aoFio(aplica(fit, B.p[j]), i) > LOCAL) break;
      if (lado === 0) ini = i;
      len++;
      if (passo % 12 === 11) fit = mede(ini, len).fit;      // a pose acompanha
    }
  }
  /*  APARAR AS PONTAS ANTES DE JULGAR.

      A corrida termina onde as duas bordas se afastam mais do que LOCAL, de
      modo que as últimas amostras de cada ponta estão, por construção,
      justamente no pior afastamento tolerado — 0,7 px, contra os 0,05 px do
      miolo. Julgar a corrida inteira é deixar que a sua pior décima parte
      decida: medido, o resíduo e a dobra das pontas barravam 26 vizinhanças
      verdadeiras de borda longa cuja dobra MEDIANA era zero. O comprimento
      continua sendo o da corrida inteira, que é o que ela de fato é; o
      resíduo e a dobra passam a ser medidos no miolo.                     */
  const apara = Math.floor(len * 0.1);
  const iniM = (ini + apara) % na, lenM = Math.max(8, len - 2 * apara);
  r = mede(iniM, lenM);
  if (r.erro > PERTO3) return null;

  /*  A PROVA DA SUPERFÍCIE. Duas bordas podem coincidir e as duas peças
      ainda assim não serem vizinhas: basta que a casca chegue à trinca com
      inclinações diferentes dos dois lados, formando uma dobra que o objeto
      original não tinha. Em 2D esta restrição não existe, porque todas as
      normais de um plano são iguais; em 3D ela é quase de graça e é forte,
      porque pede que o ajuste rígido alinhe ao mesmo tempo uma CURVA e um
      CAMPO DE DIREÇÕES ao longo dela.

      A dobra é MEDIANA, não média: a corrida pode passar um pouco além da
      trinca compartilhada — duas peças vizinhas continuam perto uma da
      outra em volta de uma junção tripla — e esse excedente envenena a
      média. A mediana responde à pergunta certa: ao longo do trecho, a
      casca tipicamente volta lisa?

      Quando ela reprova, há uma SEGUNDA HIPÓTESE possível: a mesma pose
      girada meia volta em torno da auto-congruência do trecho. Ela está
      escrita abaixo e está DESLIGADA, porque depois que a máscara de liso
      entrou ela não dispara mais uma vez sequer em 30 quebras — as dobras
      reprovadas caíram de 27 para 1. Fica no código como registro: eu a
      escrevi para tratar o sintoma, e o sintoma tinha outra causa.       */
  const julgamento = julgar(r.fit, iniM, lenM);
  r.dobra = julgamento.dobra;
  let pose = r.fit;
  if (USAR3.virar && A.n && B.n && r.dobra > DOBRA) {
    const { S, erro: eS } = autoCongruencia(iniM, lenM);
    if (eS < 1.2) {                       // o trecho de fato é congruente consigo mesmo
      const outra = comp3(S, r.fit);
      const j2 = julgar(outra, iniM, lenM);
      if (j2.dobra <= DOBRA && j2.erro <= PERTO3) { pose = outra; r.dobra = j2.dobra; r.erro = j2.erro; }
    }
  }
  return { i: a, j: b, a: ini, b: ((ini - diag) % nb + nb) % nb, L: len,
           erro: r.erro, dobra: r.dobra, pose };
}

/*  O TESTE DE DESLIZAMENTO, trazido da etapa 2 e aqui indispensável.

    A borda da calota é um círculo no espaço: liso, e congruente consigo
    mesmo em qualquer giro em torno do próprio eixo. Dois pedaços de borda de
    cacos quaisquer, até de cascas diferentes, encaixam com resíduo
    excelente, e nenhuma medida de justeza vai dizer que está errado, porque
    não está — eles encaixam mesmo, só não dizem ONDE.

    A pergunta certa não é "quão bem encaixa?", é "o encaixe diz onde?". Se
    eu empurrar uma das bordas alguns passos ao longo dela mesma e o ajuste
    continuar tão bom, aquele trecho não carrega posição nenhuma. Reta e
    círculo são as únicas curvas que deslizam sobre si mesmas, e são
    exatamente as bordas que não são quebra.                                */

/*  As peneiras ficam atrás de chaves para poderem ser medidas uma contra a
    outra, com as MESMAS quebras: o sorteio é semeado de propósito.        */
const USAR3 = { deslize: false, desamb: false, superficie: true, revisao: true, costura: false, virar: false };

const DESLIZE3 = 16;              // de quantas amostras é o empurrão
const NITIDEZ3 = 2.2;             // o deslizado tem de ser esta vez pior

function deslizaSobreSi(prep, c) {
  const A = prep.frente[c.i], B = prep.verso[c.j];
  const na = A.p.length, nb = B.p.length;
  if (c.L < DESLIZE3 * 3) return false;
  const L = c.L - DESLIZE3;
  const mede = (desvio) => {
    const P = [], Q = [];
    for (let t = 0; t < L; t++) {
      P.push(A.p[(c.a + t) % na]);
      Q.push(B.p[(c.b + t + desvio) % nb]);
    }
    const fit = encaixar3(Q, P);
    let s = 0;
    for (let t = 0; t < L; t++) s += vdist(aplica(fit, Q[t]), P[t]);
    return s / L;
  };
  const justo = mede(0);
  const corrido = Math.min(mede(DESLIZE3), mede(nb - DESLIZE3));
  return corrido < justo * NITIDEZ3;
}

/*  Desambiguação por COBERTURA. A primeira versão agrupava os rivais numa
    gaveta que incluía o comprimento do trecho, e por isso dois candidatos
    pela mesma beirada caíam em gavetas diferentes e nunca se enfrentavam —
    a peneira existia e não peneirava. O certo é perguntar, para cada
    AMOSTRA de cada caco, quem a reivindica: se dois trechos querem a mesma
    beirada e nenhum é bem mais longo ou bem mais justo que o outro, os dois
    caem, porque aquela beirada não decide nada.                            */
function desambiguar3(brutos, prep) {
  const cobre = prep.frente.map((f) => new Array(f.p.length));
  const marca = (k, ini, L, n, c) => {
    for (let t = 0; t < L; t++) {
      const i = (ini + t) % n;
      if (!cobre[k][i]) cobre[k][i] = [];
      cobre[k][i].push(c);
    }
  };
  for (const c of brutos) {
    const na = prep.frente[c.i].p.length, nb = prep.frente[c.j].p.length;
    marca(c.i, c.a, c.L, na, c);
    marca(c.j, nb - 1 - (c.b + c.L - 1), c.L, nb, c);
  }
  const barrado = new Set();
  for (let k = 0; k < cobre.length; k++) {
    for (const lista of cobre[k]) {
      if (!lista || lista.length < 2) continue;
      const ord = lista.slice().sort((u, v) => v.L - u.L || u.erro - v.erro);
      const bom = ord[0], rival = ord[1];
      if (bom.L >= rival.L * FOLGA3 || bom.erro <= rival.erro * PRECISA3) {
        for (let t = 1; t < ord.length; t++) barrado.add(ord[t]);
      } else {
        for (const c of ord) barrado.add(c);
      }
    }
  }
  return brutos.filter((c) => !barrado.has(c));
}

/*  UM PAR, TODAS AS SUAS CANDIDATAS.

    Esta função existe para que exista UM só caminho. A tela precisa fazer a
    busca aos pedaços, um punhado de pares por quadro, e por isso ela tinha
    o seu próprio laço, copiado daqui. Cópia envelhece: quando eu acrescentei
    a busca da diagonal exata e a chave de duplicata, acrescentei só de um
    lado, e passei a MEDIR um programa e MOSTRAR outro — o da tela entregava
    treze partes onde o medido entregava quatro. Agora os dois chamam isto.  */
function candidatasDoPar(prep, a, b, vistos) {
  const nb = prep.verso[b].p.length;
  const crus = [], bons = [];
  for (const cand of varrerPar(prep, a, b)) {
    /*  A DIAGONAL EXATA, e não a que a varredura devolveu. A varredura
        agrupa diagonais vizinhas, então o que ela entrega é a faixa certa,
        não a diagonal certa: ela pode estar uma ou duas amostras fora. E
        uma amostra fora são 0,9 px de escorregão ao longo da borda, que
        entram inteiros no resíduo do encaixe. Medido pelo funil, era isto
        que barrava 14 das 81 vizinhanças verdadeiras de borda média por
        "erro": não que as bordas não casassem, e sim que eu as estava
        casando meio passo trocadas. Três diagonais custam três ajustes de
        Horn e resolvem.                                                   */
    let c = null;
    for (let dd = -1; dd <= 1; dd++) {
      const alt = corridaDe(prep, a, b, ((cand.d + dd) % nb + nb) % nb);
      if (alt && (!c || alt.erro < c.erro)) c = alt;
    }
    if (!c) continue;
    /*  A chave de duplicata era só o começo da corrida. Duas diagonais
        diferentes do mesmo par podem começar perto uma da outra sem serem
        a mesma trinca, e a primeira a chegar — que é a de corrida mais
        longa, não necessariamente a certa — calava a outra. A chave leva
        também a diagonal.                                                 */
    const chave = c.i + ':' + c.j + ':' + Math.round(c.a / 24) + ':' + Math.round(cand.d / 24);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    /*  Os CRUS são tudo o que passou no resíduo, antes das peneiras de
        comprimento e de dobra.                                            */
    crus.push(c);
    if (c.L < LMIN) continue;
    if (USAR3.superficie && c.dobra > DOBRA) continue;
    if (USAR3.deslize && deslizaSobreSi(prep, c)) continue;
    bons.push(c);
  }
  return { crus, bons };
}

function procurar3(contornos, normais) {
  const prep = preparar3(contornos, normais);
  const n = prep.frente.length;
  const vistos = new Set();
  const brutos = [], crus = [];
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const r = candidatasDoPar(prep, a, b, vistos);
      for (const c of r.crus) crus.push(c);
      for (const c of r.bons) brutos.push(c);
    }
  }
  return { prep, crus, candidatos: brutos.length,
           brutos: USAR3.desamb ? desambiguar3(brutos, prep) : brutos };
}

function resolver3(entrega, malhas) {
  const r = procurar3(entrega.contornos, entrega.normais);
  const m = montar3(r.prep, r.brutos, malhas, r.crus);
  return { ...m, brutos: r.brutos, prep: r.prep };
}

/* =========================================================================
   A MONTAGEM EM TRÊS DIMENSÕES

   A estrutura é a da etapa 2 — guloso pelo trecho mais longo, com ciclos
   conferidos, prova física e pontes redundantes para fundir grupos —, mas
   cada prova muda de forma ao sair do plano.

   O CICLO. Em 2D fechar uma volta de encaixes devia devolver a identidade a
   menos de um ângulo e um deslocamento. Em 3D a composição de rotações não
   comuta, e a incoerência tem duas naturezas: um ângulo residual e um
   deslocamento residual, medidos separadamente.

   A PROVA FÍSICA. Em 2D era ponto-dentro-de-polígono. Em 3D duas cascas
   finas não se sobrepõem em área nenhuma: elas se ATRAVESSAM. A pergunta
   passa a ser de distância — uma sonda de volume de uma peça pode estar a
   menos de uma espessura da superfície de outra? — e isso é distância de
   ponto a triângulo, com poda por esfera envolvente.
   ========================================================================= */

// distância de um ponto ao triângulo (algoritmo clássico de projeção)
function distPontoTri(p, a, b, c) {
  const ab = vsub(b, a), ac = vsub(c, a), ap = vsub(p, a);
  const d1 = vdot(ab, ap), d2 = vdot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return vlen(ap);
  const bp = vsub(p, b);
  const d3 = vdot(ab, bp), d4 = vdot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return vlen(bp);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    return vlen(vsub(p, vadd(a, vmul(ab, v))));
  }
  const cp = vsub(p, c);
  const d5 = vdot(ab, cp), d6 = vdot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return vlen(cp);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    return vlen(vsub(p, vadd(a, vmul(ac, w))));
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return vlen(vsub(p, vadd(b, vmul(vsub(c, b), w))));
  }
  const den = 1 / (va + vb + vc);
  const v = vb * den, w = vc * den;
  return vlen(vsub(p, vadd(a, vadd(vmul(ab, v), vmul(ac, w)))));
}

/*  Quantas sondas de volume do caco novo caem a menos de uma espessura da
    superfície de algum caco já posto. Duas cascas finas não se sobrepõem em
    área: elas se atravessam, e é essa travessia que a prova vê.           */
function atravessa(malhas, raios, novo, poseNova, postos, limite) {
  let conta = 0;
  const sondas = malhas[novo].sondas;
  const mundo = sondas.map((p) => aplica(poseNova, p));
  for (const u of postos) {
    if (u.k === novo) continue;
    const alcance = raios[u.k] + ESPESSURA;
    let perto = false;
    for (const p of mundo) if (vdist(p, u.pose.t) < alcance) { perto = true; break; }
    if (!perto) continue;
    const tri = malhas[u.k].tri;
    for (const p of mundo) {
      const q = aplica(inv3(u.pose), p);         // para o sistema local do posto
      if (vlen(q) > alcance) continue;
      for (const t of tri) {
        if (distPontoTri(q, t[0], t[1], t[2]) < ESPESSURA) { conta++; break; }
      }
      if (conta >= limite) return conta;
    }
  }
  return conta;
}

/*  REFINO GLOBAL. Cada encaixe de par traz o seu próprio errinho — o
    desgaste faz o ajuste cair no meio do caminho entre as duas bordas, uns
    0,08 rad e 3,8 px —, e numa montagem gulosa esses erros se somam ao longo
    da cadeia. Em 2D isso incomodava pouco; em 3D arruína o fechamento de
    ciclos, porque a rotação acumulada sai da tolerância e encaixes legítimos
    passam a ser recusados por incoerência. Medido, eram 86 ciclos recusados
    contra 13 aceitos.

    O refino é um Gauss-Seidel: fixa-se uma peça como âncora e, em volta, cada
    peça é reajustada contra TODOS os vizinhos já postos ao mesmo tempo, em
    varreduras sucessivas. O erro deixa de se acumular ao longo da cadeia e
    passa a se distribuir pelo grupo inteiro.                               */
function refinar3(pose, grupo, aceitos, prep, varreduras) {
  const porCaco = new Map();
  for (const c of aceitos) {
    if (!porCaco.has(c.i)) porCaco.set(c.i, []);
    if (!porCaco.has(c.j)) porCaco.set(c.j, []);
    porCaco.get(c.i).push(c);
    porCaco.get(c.j).push(c);
  }
  const ancora = new Set();
  for (let k = 0; k < pose.length; k++) {
    if (pose[k] && !ancora.has(grupo[k])) ancora.add(grupo[k]);
  }
  const primeiro = new Map();
  for (let k = 0; k < pose.length; k++) {
    if (pose[k] && !primeiro.has(grupo[k])) primeiro.set(grupo[k], k);
  }

  for (let v = 0; v < varreduras; v++) {
    for (let k = 0; k < pose.length; k++) {
      if (!pose[k] || primeiro.get(grupo[k]) === k) continue;
      const lista = porCaco.get(k);
      if (!lista) continue;
      const movel = [], alvo = [];
      for (const c of lista) {
        const outro = c.i === k ? c.j : c.i;
        if (!pose[outro] || grupo[outro] !== grupo[k]) continue;
        const A = prep.frente[c.i], B = prep.verso[c.j];
        const na = A.p.length, nb = B.p.length;
        const passo = Math.max(1, Math.floor(c.L / 24));
        for (let t = 0; t < c.L; t += passo) {
          const ia = (c.a + t) % na, jb = (c.b + t) % nb;
          if (c.i === k) { movel.push(A.p[ia]); alvo.push(aplica(pose[outro], B.p[jb])); }
          else { movel.push(B.p[jb]); alvo.push(aplica(pose[outro], A.p[ia])); }
        }
      }
      if (movel.length < 6) continue;
      pose[k] = encaixar3(movel, alvo);
    }
  }
}

/*  CONTATO ENTRE DOIS GRUPOS — a ideia da etapa 3 levada ao espaço.

    Fundir dois grupos com base numa ligação só é arriscado, e exigir uma
    segunda ligação casada quase nunca é possível, porque em 3D o crivo acha
    menos vizinhanças (68% contra 98% no plano). Mas há outra corroboração
    disponível, e é física: num objeto real, dois pedaços que se juntam
    CERTO se encostam ao longo de uma linha inteira, e não num ponto.

    Então, proposta uma fusão, conta-se quantas amostras de borda de um
    grupo ficam a uma espessura da superfície do outro — encostadas, sem
    atravessar. É o mesmo princípio da prova do contato da etapa 3 ("onde
    duas peças se tocam, elas casam"), só que agora servindo para confirmar
    um encaixe em vez de achar um perdido.                                  */
function contatoEntre(prep, malhas, raios, aqui, ali) {
  let tocam = 0;
  for (const u of ali) {
    const P = prep.frente[u.k].p;
    const passo = Math.max(1, Math.floor(P.length / 40));
    for (let t = 0; t < P.length; t += passo) {
      const p = aplica(u.pose, P[t]);
      for (const w of aqui) {
        if (vdist(p, w.pose.t) > raios[w.k] + ESPESSURA * 2) continue;
        const q = aplica(inv3(w.pose), p);
        let perto = false;
        for (const tri of malhas[w.k].tri) {
          if (distPontoTri(q, tri[0], tri[1], tri[2]) < ESPESSURA * 2) { perto = true; break; }
        }
        if (perto) { tocam++; break; }
      }
    }
  }
  return tocam;
}

function montar3(prep, brutos, malhas, crus) {
  const n = prep.frente.length;
  const pose = new Array(n).fill(null);
  const grupo = new Array(n).fill(-1);
  const raios = prep.frente.map((f) => f.raio);
  const aceitos = [];
  const contas = { ciclosOk: 0, ciclosRuins: 0, barrados: 0, fusoes: 0, recusadas: 0, porContato: 0 };

  const dono = new Array(n).fill(-1);
  const acha = (i) => (dono[i] === i ? i : (dono[i] = acha(dono[i])));
  const membros = new Map();

  const ordenados = brutos.slice().sort((u, v) => v.L - u.L || u.erro - v.erro);
  const postosDe = (g) => (membros.get(g) || []).map((k) => ({ k, pose: pose[k] }));

  /*  A montagem roda em RODADAS, e não numa passada só. O motivo é a regra
      de fusão: juntar dois grupos exige que a ligação proposta seja
      confirmada por outra ligação independente entre os mesmos dois grupos,
      e numa passada única essa segunda ligação muitas vezes ainda não foi
      examinada quando a primeira é julgada. Medido, a passada única deixava
      7,8 grupos quando o certo são 2, com candidatos de sobra na mesa. Cada
      rodada reexamina o que sobrou, e para quando uma rodada inteira não
      aceita mais nada.                                                     */
  const pendentes = new Set(ordenados);
  for (let ronda = 0; ronda < 6; ronda++) {
    const antes = aceitos.length;
    for (const c of [...pendentes]) {
      if (passo(c)) pendentes.delete(c);
    }
    refinar3(pose, grupo, aceitos, prep, 3);
    if (aceitos.length === antes) break;
  }
  refinar3(pose, grupo, aceitos, prep, 6);

  function passo(c) {
    const { i, j } = c;
    const T = c.pose;                       // leva o sistema de j para o de i
    const pi = pose[i], pj = pose[j];

    if (!pi && !pj) {
      pose[i] = IDENT;
      pose[j] = T;
      const g = i;
      dono[i] = i; dono[j] = i;
      grupo[i] = g; grupo[j] = g;
      membros.set(g, [i, j]);
      aceitos.push(c);
      return true;
    }

    if (pi && !pj) {
      const nova = comp3(pi, T);
      const g = acha(i);
      if (atravessa(malhas, raios, j, nova, postosDe(g), INVADE) >= INVADE) { contas.barrados++; return true; }
      pose[j] = nova; dono[j] = g; grupo[j] = g;
      membros.get(g).push(j);
      aceitos.push(c);
      return true;
    }
    if (!pi && pj) {
      const nova = comp3(pj, inv3(T));
      const g = acha(j);
      if (atravessa(malhas, raios, i, nova, postosDe(g), INVADE) >= INVADE) { contas.barrados++; return true; }
      pose[i] = nova; dono[i] = g; grupo[i] = g;
      membros.get(g).push(i);
      aceitos.push(c);
      return true;
    }

    // os dois já estão postos
    const gi = acha(i), gj = acha(j);
    if (gi === gj) {
      /*  Ciclo: a pose que este encaixe propõe tem de concordar com a que o
          grupo já tem. Em 3D a discordância é um ângulo E um deslocamento. */
      const dif = comp3(inv3(pose[j]), comp3(pose[i], T));
      if (anguloDe(dif.R) < TOLANG && vlen(dif.t) < TOLPOS) {
        contas.ciclosOk++;
        aceitos.push(c);
      } else contas.ciclosRuins++;
      return true;
    }

    /*  Fusão de dois grupos. Herdada da etapa 2 e aqui ainda mais
        necessária: exige que a ligação proposta seja confirmada por outras
        ligações independentes entre os mesmos dois grupos.                 */
    const desl = comp3(comp3(pose[i], T), inv3(pose[j]));
    let aFavor = 0, contra = 0;
    for (const d of ordenados) {
      if (d === c) continue;
      const a = acha(d.i), b = acha(d.j);
      if (!((a === gi && b === gj) || (a === gj && b === gi))) continue;
      if (!pose[d.i] || !pose[d.j]) continue;
      const alvo = a === gi ? comp3(comp3(pose[d.i], d.pose), inv3(pose[d.j]))
                            : comp3(comp3(pose[d.j], inv3(d.pose)), inv3(pose[d.i]));
      const dif = comp3(inv3(desl), alvo);
      if (anguloDe(dif.R) < TOLANG * 2 && vlen(dif.t) < TOLPOS * 2) aFavor++;
      else contra++;
    }
    if (contra > aFavor) { contas.recusadas++; return false; }
    if (aFavor < PONTES) {
      /*  Sem segunda ligação casada, a fusão ainda pode ser confirmada pelo
          contato: os dois grupos têm de se encostar ao longo de uma linha. */
      const aqui = postosDe(gi);
      const ali = membros.get(gj).map((k) => ({ k, pose: comp3(desl, pose[k]) }));
      const toca = contatoEntre(prep, malhas, raios, aqui, ali);
      if (toca < TOCAM) { contas.recusadas++; return false; }
      contas.porContato++;
    }

    const mover = membros.get(gj).map((k) => ({ k, pose: comp3(desl, pose[k]) }));
    let ruim = 0;
    for (const m of mover) {
      if (atravessa(malhas, raios, m.k, m.pose, postosDe(gi), INVADE) >= INVADE) { ruim++; break; }
    }
    if (ruim) { contas.barrados++; return true; }

    for (const m of mover) { pose[m.k] = m.pose; grupo[m.k] = gi; dono[acha(m.k)] = gi; dono[m.k] = gi; }
    membros.set(gi, membros.get(gi).concat(membros.get(gj)));
    membros.delete(gj);
    contas.fusoes++;
    aceitos.push(c);
    return true;
  }

  /*  A costura: a última chance de juntar o que ficou partido, julgando
      cada palpite pelo conjunto e não por quem o propôs. DESLIGADA — ver o
      README: com a fratura e as normais corrigidas ela passou a dar prejuízo
      (5 costuras em 30 quebras, 2 delas misturando os dois objetos).      */
  if (USAR3.costura && crus && crus.length) {
    costurar(prep, malhas, pose, grupo, membros, raios, crus, aceitos, contas);
    refinar3(pose, grupo, aceitos, prep, 4);
  }

  // renumera os grupos
  /*  A revisão final renumera os grupos pelas ligações que sobreviveram à
      prova refeita com as poses definitivas. Ela substitui a renumeração
      que antes lia só a estrutura de união-busca.                        */
  const rev = USAR3.revisao ? revisarFinal(prep, pose, grupo, aceitos, contas) : null;
  if (!rev) {
    const mapa = new Map();
    for (let k = 0; k < n; k++) {
      if (!pose[k]) { grupo[k] = -1; continue; }
      const g = grupo[k];
      if (!mapa.has(g)) mapa.set(g, mapa.size);
      grupo[k] = mapa.get(g);
    }
    return { pose, grupo, aceitos, contas, grupos: mapa.size };
  }
  return { pose, grupo, aceitos: rev.vivos, contas, grupos: rev.grupos };
}

/* =========================================================================
   A COSTURA ENTRE GRUPOS

   O defeito mais visível da versão em três dimensões é que ela entrega mais
   objetos do que havia: quebram-se dois e remontam-se quatro. A causa é
   medida e é uma só — o crivo acha cerca de metade das vizinhanças, e meia
   dúzia de arestas a menos já parte o objeto em pedaços que, cada um por
   si, estão certos.

   A costura é a última passada, e é a ideia da etapa 3 no plano levada ao
   espaço: depois de montar, OLHAR PARA O QUE FOI MONTADO. Agora existem
   grupos inteiros, e um grupo é uma evidência muito mais forte do que um
   caco solto. Então:

     — cada candidato CRU que ligue dois grupos (inclusive os que a peneira
       de comprimento e de dobra descartou, porque sozinhos não bastavam)
       propõe um deslocamento rígido de um grupo sobre o outro;

     — o deslocamento não é julgado por quem o propôs. Ele é aplicado, e
       pergunta-se ao CONJUNTO: nesta posição, quantos pares de cacos dos
       dois grupos passam a casar de verdade — bordas encostadas, resíduo
       dentro do limite e casca lisa através da trinca — SEM reajuste
       nenhum, com a pose como está?

     — vale o deslocamento com mais apoios, e só se houver dois ou mais.

   A diferença entre isto e baixar a peneira é que aqui a evidência fraca de
   um par é confirmada por evidência independente de outros pares na mesma
   pose. Um palpite errado quase nunca produz duas costuras conferidas; o
   certo produz várias de uma vez.
   ========================================================================= */

/*  Três apoios, e o número saiu de varredura: com 2 o programa junta mais
    (2,9 e 1,6 grupos) e começa a juntar torto, perdendo 4 pontos de
    colocação correta; com 4 não perde nada e junta pouco. Com 3 as partes
    caem de 4,1 e 2,5 para 3,4 e 2,0 custando cerca de um ponto, e nenhuma
    mistura nova em nenhum dos casos.                                      */
let APOIOS = 3;                   // costuras conferidas exigidas para costurar
let FOLGA_COSTURA = 1.0;          // distância máxima entre bordas costuradas, px

/*  Confere um par de cacos numa pose JÁ DADA, sem reajustar nada: acha a
    correspondência por proximidade, exige uma corrida monótona e mede
    resíduo e dobra. É a prova mais dura do programa, porque não tem
    nenhum grau de liberdade para acomodar erro.                           */
function costuraConferida(prep, a, b, T) {
  const A = prep.frente[a], B = prep.frente[b];
  const na = A.p.length, nb = B.p.length;
  const PA = Math.max(1, Math.round(na / 160)), PB = Math.max(1, Math.round(nb / 160));
  /*  Aqui a medida NÃO é resíduo de ajuste: a pose está dada e não se
      reajusta nada, então o que se mede é a distância física entre as duas
      bordas, que já vem com a folga do desgaste embutida — uns 2,6 px. Na
      primeira versão eu comparei essa distância com o limiar de resíduo de
      1,6 px e a prova recusava 21 de 25 vizinhos VERDADEIROS com a pose
      verdadeira na mão. São duas grandezas diferentes.                    */
  const lim = FOLGA_COSTURA * 1.8;
  const pares = [];
  for (let i = 0; i < na; i += PA) {
    const p = aplica(T, A.p[i]);
    let melhor = -1, dm = lim * lim;
    for (let j = 0; j < nb; j += PB) {
      const q = B.p[j];
      const d = (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) +
                (p[2] - q[2]) * (p[2] - q[2]);
      if (d < dm) { dm = d; melhor = j; }
    }
    if (melhor >= 0) pares.push([i, melhor, Math.sqrt(dm)]);
  }
  if (pares.length < 8) return null;

  /*  A corrida monótona mais longa: o índice de A sobe e o de B desce. O
      passo esperado em B é o passo DE A, porque os dois contornos foram
      amostrados com o mesmo espaçamento de arco — e não o passo de busca em
      B, que é só a granularidade da procura. Eu tinha escrito a tolerância
      em cima do passo de B, e quando os dois cacos têm tamanhos muito
      diferentes (um contorno de 2000 amostras contra um de 400) o salto
      verdadeiro cai fora dela: a prova recusava 15 de 25 vizinhos certos
      alegando corrida curta.                                              */
  let ini = 0, len = 0, cur = 1;
  const tol = Math.max(PB * 2 + PA, 6);
  for (let k = 1; k < pares.length; k++) {
    let salto = pares[k][1] - pares[k - 1][1];
    if (salto > nb / 2) salto -= nb;
    if (salto < -nb / 2) salto += nb;
    const andouA = pares[k][0] - pares[k - 1][0];
    const segue = andouA <= PA * 2 && Math.abs(salto + andouA) <= tol;
    if (segue) cur++;
    else { if (cur > len) { len = cur; ini = k - cur; } cur = 1; }
  }
  if (cur > len) { len = cur; ini = pares.length - cur; }
  if (len * PA < MINRUN) return null;

  let soma = 0;
  const dobras = [];
  for (let k = ini; k < ini + len; k++) {
    soma += pares[k][2];
    if (A.n && B.n) {
      const nA = aplica({ R: T.R, t: [0, 0, 0] }, A.n[pares[k][0]]);
      dobras.push(1 - Math.abs(vdot(nA, B.n[pares[k][1]])));
    }
  }
  const erro = soma / len;
  if (erro > FOLGA_COSTURA) return null;
  if (dobras.length) {
    dobras.sort((u, v) => u - v);
    if (dobras[dobras.length >> 1] > DOBRA * 1.5) return null;
  }
  return { erro, L: len * PA };
}

function costurar(prep, malhas, pose, grupo, membros, raios, crus, aceitos, contas) {
  const acha = (k) => grupo[k];
  let costuras = 0;

  for (let volta = 0; volta < 4; volta++) {
    // candidatos crus que ligam dois grupos diferentes
    const porParDeGrupo = new Map();
    for (const c of crus) {
      if (!pose[c.i] || !pose[c.j]) continue;
      const gi = acha(c.i), gj = acha(c.j);
      if (gi < 0 || gj < 0 || gi === gj) continue;
      const ch = Math.min(gi, gj) + ':' + Math.max(gi, gj);
      if (!porParDeGrupo.has(ch)) porParDeGrupo.set(ch, []);
      porParDeGrupo.get(ch).push(c);
    }
    if (!porParDeGrupo.size) break;

    let melhor = null;
    for (const [ch, lista] of porParDeGrupo) {
      const [g1, g2] = ch.split(':').map(Number);
      for (const c of lista.slice(0, 40)) {
        const gi = acha(c.i);
        // o deslocamento que o candidato propõe, de g2 para g1
        const desl = gi === g1
          ? comp3(comp3(pose[c.i], c.pose), inv3(pose[c.j]))
          : comp3(comp3(pose[c.j], inv3(c.pose)), inv3(pose[c.i]));
        /*  Nos dois ramos o deslocamento leva g2 para cima de g1: no
            primeiro porque parte do sistema de c.j, no segundo porque parte
            do de c.i, e em ambos esse é o caco que está em g2. Eu tinha
            trocado os papéis no segundo ramo, e aí a costura movia o grupo
            errado e nunca encontrava nada encostado.                      */
        const deA = g1, deB = g2;

        const mover = membros.get(deB).map((k) => ({ k, pose: comp3(desl, pose[k]) }));
        const fixos = membros.get(deA).map((k) => ({ k, pose: pose[k] }));

        // nada pode atravessar nada
        let ruim = false;
        for (const m of mover) {
          if (atravessa(malhas, raios, m.k, m.pose, fixos, INVADE) >= INVADE) { ruim = true; break; }
        }
        if (ruim) continue;

        // quantos pares passam a casar de verdade nesta pose?
        let apoios = 0, soma = 0;
        for (const m of mover) {
          for (const f of fixos) {
            if (vdist(m.pose.t, f.pose.t) > raios[m.k] + raios[f.k]) continue;
            const T = comp3(inv3(f.pose), m.pose);        // local de m -> local de f
            const r = costuraConferida(prep, m.k, f.k, T);
            if (r) { apoios++; soma += r.L; }
          }
        }
        if (apoios >= APOIOS && (!melhor || apoios > melhor.apoios ||
            (apoios === melhor.apoios && soma > melhor.soma))) {
          melhor = { desl, deA, deB, mover, apoios, soma };
        }
      }
    }
    if (!melhor) break;

    for (const m of melhor.mover) { pose[m.k] = m.pose; grupo[m.k] = melhor.deA; }
    membros.set(melhor.deA, membros.get(melhor.deA).concat(membros.get(melhor.deB)));
    membros.delete(melhor.deB);
    costuras++;
  }
  contas.costuras = costuras;
}

/* =========================================================================
   A REVISÃO FINAL

   Um casamento é julgado quando é proposto, com a pose que ele mesmo
   calcula. Depois disso o grupo inteiro é refinado, e a pose de cada peça
   muda um pouco para acomodar todas as vizinhanças ao mesmo tempo. Faz
   sentido, então, refazer a pergunta no fim: com a pose DEFINITIVA, este
   par ainda casa? Bordas encostadas, casca lisa através da trinca, sem
   reajustar nada?

   O que não passa não é apagado da tela nem tirado do lugar — é apenas
   deixado de valer como LIGAÇÃO. E aí o grupo que dependia dele se parte.
   Isso parece piorar o resultado, porque aumenta a contagem de partes, e é
   o contrário: a ligação que não sobrevive à revisão é quase sempre a que
   estava juntando dois objetos diferentes. Partir ali é trocar uma mentira
   por duas verdades.
   ========================================================================= */
function revisarFinal(prep, pose, grupo, aceitos, contas) {
  const vivos = [];
  for (const c of aceitos) {
    if (!pose[c.i] || !pose[c.j]) continue;
    const T = comp3(inv3(pose[c.i]), pose[c.j]);      // local de j -> local de i
    if (costuraConferida(prep, c.j, c.i, T)) vivos.push(c);
  }
  contas.revisados = aceitos.length - vivos.length;

  // componentes conexas pelas ligações que sobreviveram
  const n = pose.length;
  const dono = new Array(n).fill(-1);
  const acha = (i) => (dono[i] === i ? i : (dono[i] = acha(dono[i])));
  for (let k = 0; k < n; k++) if (pose[k]) dono[k] = k;
  for (const c of vivos) {
    const a = acha(c.i), b = acha(c.j);
    if (a !== b) dono[a] = b;
  }
  const mapa = new Map();
  for (let k = 0; k < n; k++) {
    if (!pose[k]) { grupo[k] = -1; continue; }
    const r = acha(k);
    if (!mapa.has(r)) mapa.set(r, mapa.size);
    grupo[k] = mapa.get(r);
  }
  return { vivos, grupos: mapa.size };
}
/* =========================================================================
   A TELA

   Seis tempos, como nas etapas anteriores, agora em WebGL e com a câmera
   orbitando sem parar: as duas cascas inteiras; as trincas correndo a partir
   dos polos; os cacos das duas se espalhando no espaço; a BUSCA, em que um
   fio liga o par que está sendo comparado e cada trecho tentado acende; a
   remontagem; e o repouso, em que o que o programa conseguiu juntar gira
   para ser visto de todos os lados.

   A câmera gira sempre, e isso não é enfeite: num problema cuja dificuldade
   nova é a terceira dimensão, uma imagem parada esconde justamente o que
   mudou. Girando, dá para ver que os cacos são pedaços de uma superfície
   curva e que a remontagem os devolve à curvatura certa.
   ========================================================================= */

const FUNDO = [11, 12, 17];
const CASADO = [255, 206, 128];
const OLHAR = [120, 170, 210];
const DURACAO = [1400, 2000, 2200, 7000, 2800, 4600];
const ABERTURA = Math.PI / 3.4;   // abertura vertical da câmera

let fase = 0, marco = 0, parado = false;
let quebra = null, entrega = null, solucao = null, trabalho = null;
let espalhados = [], geoms = [], brilhos = [];
let verDados = false, verEncaixes = true;
let Rs = 150, orbita = 0;
let tela;
let indiceNaMesa = [];

function setup() {
  pixelDensity(1);                 // o custo é de preenchimento, não de forma
  tela = createCanvas(windowWidth, windowHeight, WEBGL);
  tela.elt.setAttribute('tabindex', '0');
  tela.elt.style.outline = 'none';
  focar();
  perspective(ABERTURA, width / height, 1, 12000);
  novo();
}

function focar() {
  try { if (tela && tela.elt) tela.elt.focus({ preventScroll: true }); window.focus(); } catch (e) { }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  perspective(ABERTURA, width / height, 1, 12000);
}

/* ---------- uma quebra nova ---------- */
function novo(forcado) {
  semear(Math.floor(Math.random() * 1e9) >>> 0);
  quebra = quebrar3(forcado);
  Rs = quebra.cascas[0].Rs;
  entrega = entregar(quebra);

  // poses de espalhamento: sobre uma mesa, cada peça virada ao acaso
  const raio = Rs * 2.6;
  espalhados = quebra.cacos.map((c) => {
    const a = rnd() * TWO_PI, d = Math.sqrt(rnd()) * raio;
    return { R: rotacaoSorteada(), t: [Math.cos(a) * d, Math.sin(rnd() * 6.28) * Rs * 0.25, Math.sin(a) * d] };
  });

  /*  A busca é repartida por quadro, como nas etapas anteriores: nada de
      resolver tudo dentro de setup() e deixar a tela branca.              */
  indiceNaMesa = new Array(quebra.cacos.length).fill(-1);
  entrega.ordem.forEach((k, i) => { indiceNaMesa[k] = i; });
  trabalho = { prep: null, pares: [], crus: [], vistos: new Set(), passo: 0, pronto: false, inicio: 0 };
  solucao = null;
  brilhos = [];
  geoms = [];
  fase = 0;
  marco = millis();
  camAtual = 0;
}

/*  A conta é feita aos poucos: primeiro o preparo, depois a varredura par a
    par, e no fim a montagem. O estado fica aqui para que cada quadro pegue
    de onde parou.                                                         */
function avancar() {
  const t = trabalho;
  if (t.pronto) return;
  /*  Sete milissegundos por quadro, e não onze: a varredura voltou a ser de
      uma em uma amostra e o desenho ficou mais denso, e com onze o quadro
      inteiro passava de 16 ms numa quebra de cinquenta cacos — ou seja,
      saía dos 60 por segundo. A busca leva uns dois segundos e meio em vez
      de um e meio, e a fase dura sete.                                    */
  const ate = millis() + 7;

  if (!t.prep) {
    t.prep = preparar3(entrega.contornos, entrega.normais);
    t.n = t.prep.frente.length;
    t.a = 0; t.b = 1;
    t.inicio = millis();
    t.total = (t.n * (t.n - 1)) / 2;
    return;
  }

  while (millis() < ate && t.a < t.n) {
    /*  A MESMA função que a medição usa. Ver candidatasDoPar: esta parte
        era uma cópia, a cópia envelheceu, e a tela passou a mostrar um
        resultado pior do que o medido.                                   */
    const { crus, bons } = candidatasDoPar(t.prep, t.a, t.b, t.vistos);
    for (const c of crus) t.crus.push(c);
    for (const c of bons) {
      t.pares.push(c);
      brilhos.push({ caco: c.i, de: c.a, L: c.L, nasceu: millis() });
    }
    t.atual = { i: t.a, j: t.b };
    t.passo++;
    t.b++;
    if (t.b >= t.n) { t.a++; t.b = t.a + 1; }
    if (t.a >= t.n - 1) break;
  }

  if (t.a >= t.n - 1) {
    const malhas = entrega.ordem.map((i) => ({ tri: quebra.cacos[i].tri, sondas: quebra.cacos[i].sondas }));
    /*  Sem desambiguação: medido, em 3D a prova da superfície já faz o que
        ela fazia no plano, e mantê-la custava metade das vizinhanças.     */
    solucao = montar3(t.prep, t.pares, malhas, t.crus);
    acomodar();
    t.pronto = true;
  }
}

/*  Põe os grupos remontados lado a lado, cada um girando em torno do próprio
    centro, para caberem na tela juntos.                                   */
function acomodar() {
  const porG = new Map();
  for (let k = 0; k < solucao.grupo.length; k++) {
    const g = solucao.grupo[k];
    if (g < 0) continue;
    if (!porG.has(g)) porG.set(g, []);
    porG.get(g).push(k);
  }
  const grupos = [...porG.entries()].sort((a, b) => b[1].length - a[1].length);
  const colunas = Math.ceil(Math.sqrt(grupos.length));
  const passo = Rs * 2.3;
  solucao.destino = new Array(solucao.grupo.length).fill(null);
  grupos.forEach(([g, ks], idx) => {
    let c = [0, 0, 0];
    for (const k of ks) c = vadd(c, solucao.pose[k].t);
    c = vmul(c, 1 / ks.length);
    const col = idx % colunas, lin = Math.floor(idx / colunas);
    const alvo = [(col - (colunas - 1) / 2) * passo, 0, (lin - (Math.ceil(grupos.length / colunas) - 1) / 2) * passo];
    for (const k of ks) {
      const p = solucao.pose[k];
      solucao.destino[k] = { R: p.R, t: vadd(vsub(p.t, c), alvo) };
    }
  });
  /*  O que não foi colocado vai para um anel afastado e escuro, em vez de
      ficar boiando no meio. Sem isso, numa remontagem parcial — que é o que
      3D costuma dar — a tela fica igual à fase de espalhamento e o
      espectador não vê que alguma coisa foi remontada.                     */
  /*  O anel das sobras é dimensionado pelo tamanho do que foi remontado, e
      não por um número fixo. Com raio fixo, uma única peça solta lá longe
      obrigava a câmera a recuar e as partes remontadas apareciam
      minúsculas no meio da tela.                                          */
  const sobras = [];
  for (let k = 0; k < solucao.grupo.length; k++) if (solucao.grupo[k] < 0) sobras.push(k);
  let extensao = Rs;
  for (let k = 0; k < solucao.destino.length; k++) {
    if (solucao.destino[k]) extensao = Math.max(extensao, vlen(solucao.destino[k].t));
  }
  /*  As sobras ficavam num anel largo em volta — a extensão do remontado
      mais um raio inteiro — e com ele a câmera tinha de recuar tanto que as
      partes remontadas, que são o resultado, apareciam do tamanho de uma
      unha, com metade da tela vazia. Elas passam a ficar numa BANDEJA
      compacta logo abaixo, em linhas, como peças postas de lado em cima da
      mesa: continuam visíveis e separadas do que foi remontado, e custam
      pouco enquadramento.                                                 */
  const col = Math.max(1, Math.ceil(Math.sqrt(sobras.length * 1.8)));
  const passoS = Rs * 0.52;
  const linhas = Math.ceil(sobras.length / col);
  sobras.forEach((k, i) => {
    const cx = (i % col) - (col - 1) / 2, cz = Math.floor(i / col) - (linhas - 1) / 2;
    solucao.destino[k] = { R: rotacaoSorteada(),
                           t: [cx * passoS, extensao * 0.35 + Rs * 1.15, cz * passoS] };
  });
  solucao.sobras = new Set(sobras);
  solucao.ordemGrupos = grupos;
}

/* ---------- interpolação de poses ---------- */
function eixoAngulo(R) {
  const tr = R[0] + R[4] + R[8];
  const ang = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
  if (ang < 1e-6) return { eixo: [0, 0, 1], ang: 0 };
  const s = 2 * Math.sin(ang);
  return { eixo: [(R[7] - R[5]) / s, (R[2] - R[6]) / s, (R[3] - R[1]) / s], ang };
}

function deEixo(eixo, ang) {
  const c = Math.cos(ang), s = Math.sin(ang), [x, y, z] = vnorm(eixo);
  return [c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s,
          y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s,
          z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)];
}

// de a para b, pela rotação relativa: é o caminho curto na esfera das rotações
function entrePoses(a, b, t) {
  const rel = mmul(b.R, mtrans(a.R));
  const { eixo, ang } = eixoAngulo(rel);
  return { R: mmul(deEixo(eixo, ang * t), a.R),
           t: vadd(vmul(a.t, 1 - t), vmul(b.t, t)) };
}

const suave = (t) => t * t * (3 - 2 * t);

function poseDe(k, t) {
  const c = quebra.cacos[k];
  const esp = espalhados[k];
  if (fase <= 1) return c.verdade;
  if (fase === 2) return entrePoses(c.verdade, esp, suave(Math.min(1, t * 1.25)));
  if (fase === 3) return esp;
  const idx = indiceNaMesa[k];
  const alvo = idx >= 0 && solucao && solucao.destino && solucao.destino[idx];
  if (!alvo) return esp;
  if (fase === 4) return entrePoses(esp, alvo, suave(t));
  return alvo;
}

/* ---------- desenho ---------- */
function geomDe(k) {
  if (geoms[k]) return geoms[k];
  const tri = quebra.cacos[k].tri;
  geoms[k] = buildGeometry(() => {
    beginShape(TRIANGLES);
    for (const t of tri) {
      vertex(t[0][0], t[0][1], t[0][2]);
      vertex(t[1][0], t[1][1], t[1][2]);
      vertex(t[2][0], t[2][1], t[2][2]);
    }
    endShape();
  });
  /*  SMOOTH, e não o padrão: sem isso o p5 calcula uma normal por face e a
      casca aparece facetada, com as linhas da malha à mostra — o que
      parece falha do objeto e é só sombreamento. Com SMOOTH ele solda os
      vértices repetidos e a superfície volta a ser lisa.                 */
  geoms[k].computeNormals(SMOOTH);
  return geoms[k];
}

/*  O ENQUADRAMENTO.

    A câmera ficava a uma distância fixa, proporcional ao raio da casca, e
    isso quebra justamente quando o resultado é parcial: as partes
    remontadas são postas lado a lado e as peças que sobraram vão para um
    anel em volta, de modo que a cena ocupa um espaço que depende de QUANTAS
    partes saíram — e com quatro ou cinco partes metade do resultado ficava
    fora da tela. Agora a distância é calculada a cada quadro a partir do
    que existe de fato na cena, e muda devagar, para não dar solavanco.   */
let camAtual = 0;
let alvoCam = [0, 0, 0];

function enquadrar(poses) {
  /*  O enquadramento mede o raio em torno do CENTRO DO QUE EXISTE, e não em
      torno da origem. A grade das partes é centrada, mas as sobras não, e
      enquadrando pela origem a cena saía encostada num canto com metade da
      tela vazia.                                                          */
  let c = [0, 0, 0], n = 0;
  for (let k = 0; k < poses.length; k++) {
    if (!poses[k]) continue;
    c = vadd(c, poses[k].t); n++;
  }
  if (n) c = vmul(c, 1 / n);
  let r = Rs * 0.8;
  for (let k = 0; k < poses.length; k++) {
    if (!poses[k]) continue;
    r = Math.max(r, vdist(poses[k].t, c) + quebra.cacos[k].raio);
  }
  const meio = Math.tan(ABERTURA / 2);
  const alvo = Math.max(r / meio, (r * height) / (meio * width)) * 1.1;
  camAtual = camAtual ? camAtual + (alvo - camAtual) * 0.06 : alvo;
  alvoCam = camAtual === alvo ? c : vadd(alvoCam, vmul(vsub(c, alvoCam), 0.06));
  return camAtual;
}

function draw() {
  background(FUNDO[0], FUNDO[1], FUNDO[2]);
  if (!parado) orbita += 0.0023;

  /*  As poses do quadro são calculadas uma vez só e reaproveitadas pelo
      enquadramento e pelo desenho.                                        */
  const t = Math.min(1, (millis() - marco) / DURACAO[fase]);
  const poses = [];
  for (let k = 0; k < quebra.cacos.length; k++) {
    poses[k] = (quebra.cacos[k].sumiu && fase >= 2) ? null : poseDe(k, t);
  }

  /*  Não chamar de "dist": p5 já tem uma função com esse nome, e declarar
      uma variável assim faz o editor avisar de conflito.                  */
  const afastamento = enquadrar(poses);
  const [cx, cy, cz] = alvoCam;
  camera(cx + Math.cos(orbita) * afastamento, cy - afastamento * 0.42, cz + Math.sin(orbita) * afastamento,
         cx, cy, cz, 0, 1, 0);

  /*  Uma luz direcional e o ambiente, e nada mais. Com três luzes e malha
      cheia o quadro caía para 3 por segundo numa máquina sem GPU, que é
      exatamente a máquina de quem abre a página no editor do curso.       */
  ambientLight(58, 64, 78);
  directionalLight(185, 198, 215, -0.45, 0.75, -0.48);
  // uma segunda luz fraca pelo outro lado, senão metade das peças fica preta
  directionalLight(70, 84, 108, 0.6, -0.4, 0.55);

  if (fase === 3 && !parado) avancar();

  /*  p5 não zera estilo entre quadros: o noFill() do desenho dos encaixes
      vazava para o quadro seguinte e os cacos sumiam da fase 4 em diante.  */
  const K = quebra.mat.cor;
  push();
  noStroke();
  /*  A cor do material entra também na DIFUSA, e não só no ambiente. Com
      fill(255) a luz direcional devolvia branco e as três matérias — vidro
      azulado, cerâmica de barro, gelo esverdeado — saíam todas cinzentas na
      tela. Era a mesma queixa da etapa 2: não dá para ver de que material é
      o objeto.                                                            */
  fill(K.corpo[0], K.corpo[1], K.corpo[2]);
  for (let k = 0; k < quebra.cacos.length; k++) {
    const p = poses[k];
    if (!p) continue;
    const { eixo, ang } = eixoAngulo(p.R);
    push();
    translate(p.t[0], p.t[1], p.t[2]);
    if (ang > 1e-6) rotate(ang, eixo);
    const idx = indiceNaMesa[k];
    const sobra = fase >= 4 && solucao && solucao.sobras && solucao.sobras.has(idx);
    if (sobra) ambientMaterial(K.corpo[0] * 0.3, K.corpo[1] * 0.3, K.corpo[2] * 0.3);
    else ambientMaterial(K.corpo[0], K.corpo[1], K.corpo[2]);
    model(geomDe(k));
    pop();
  }
  pop();

  if (fase === 3) { push(); desenharBusca(); pop(); }
  if (fase >= 4 && verEncaixes) { push(); desenharEncaixes(); pop(); }
  desenharTexto();

  if (!parado && millis() - marco > DURACAO[fase]) {
    if (fase === 3 && !trabalho.pronto) return;      // a busca manda no tempo
    fase = (fase + 1) % 6;
    marco = millis();
    if (fase === 0) novo();
  }
}

/*  A busca vista por fora: o fio entre o par que está sendo comparado agora e
    o brilho de cada trecho que acabou de ser aceito.                      */
function desenharBusca() {
  const t = trabalho;
  if (!t.atual) return;
  const A = entrega.ordem[t.atual.i], B = entrega.ordem[t.atual.j];
  const pa = poseDe(A, 1), pb = poseDe(B, 1);
  strokeWeight(1.6);
  stroke(OLHAR[0], OLHAR[1], OLHAR[2], 190);
  line(pa.t[0], pa.t[1], pa.t[2], pb.t[0], pb.t[1], pb.t[2]);

  brilhos = brilhos.filter((b) => millis() - b.nasceu < 1100);
  for (const b of brilhos) {
    const k = entrega.ordem[b.caco];
    const p = poseDe(k, 1);
    const pts = t.prep.frente[b.caco].p;
    const nor = t.prep.frente[b.caco].n;
    const forca = 1 - (millis() - b.nasceu) / 1100;
    stroke(CASADO[0], CASADO[1], CASADO[2], 235 * forca);
    strokeWeight(2.6);
    noFill();
    beginShape();
    for (let s = 0; s < b.L; s += 4) {
      const i = (b.de + s) % pts.length;
      /*  O traço sai um tiquinho para fora da casca. Desenhado exatamente
          sobre a superfície ele some dentro dela, que é o que acontecia.  */
      const q = aplica(p, vadd(pts[i], vmul(nor[i], 1.6)));
      vertex(q[0], q[1], q[2]);
    }
    endShape();
  }
}

// os trechos que sobreviveram, acesos sobre as peças já no lugar
function desenharEncaixes() {
  if (!solucao) return;
  strokeWeight(2.2);
  noFill();
  const t = Math.min(1, (millis() - marco) / DURACAO[fase]);
  for (const c of solucao.aceitos) {
    const k = entrega.ordem[c.i];
    if (quebra.cacos[k].sumiu) continue;
    const p = poseDe(k, t);
    const pts = trabalho.prep.frente[c.i].p;
    const nor = trabalho.prep.frente[c.i].n;
    stroke(CASADO[0], CASADO[1], CASADO[2], 205);
    beginShape();
    for (let s = 0; s < c.L; s += 5) {
      const i = (c.a + s) % pts.length;
      const q = aplica(p, vadd(pts[i], vmul(nor[i], 1.6)));
      vertex(q[0], q[1], q[2]);
    }
    endShape();
  }
}

/*  O TEXTO NÃO É DESENHADO EM WEBGL.

    Em WEBGL o p5 só sabe desenhar texto com uma fonte carregada de arquivo
    .ttf ou .otf; pedir uma fonte do sistema com textFont('monospace') faz
    ele avisar a cada quadro que não dá. E carregar um arquivo de fonte sai
    da regra deste projeto, que é não carregar arquivo nenhum.

    A saída é desenhar o texto numa camada 2D comum, fora da cena, e colar
    essa camada por cima como imagem. A camada só é redesenhada quando o
    texto muda, de modo que não custa quadro.                              */
let camada = null, textoAtual = '';

function desenharTexto() {
  const linhas = [];
  if (fase === 3) {
    const p = trabalho.total ? Math.min(1, trabalho.passo / trabalho.total) : 0;
    linhas.push('comparando pares: ' + Math.round(p * 100) + '%');
    linhas.push('vizinhancas aceitas: ' + trabalho.pares.length);
  } else if (fase >= 4 && solucao) {
    /*  "2 objetos -> 3 partes" em vez de "objetos: 3". O programa não sabe
        quantos objetos havia e não está afirmando que eram três: ele
        remontou três pedaços, e dizer assim é a leitura honesta do que
        está na tela. Quem conta os dois é o sketch, que fez a quebra, e
        não o solucionador, que não recebe esse número.                   */
    const partes = solucao.grupos;
    linhas.push('cacos postos: ' + solucao.pose.filter((x) => x).length + ' de ' + entrega.ordem.length);
    linhas.push('2 objetos quebrados  ->  ' + partes + (partes === 1 ? ' parte' : ' partes') + ' remontadas');
    linhas.push('encaixes reconhecidos: ' + solucao.aceitos.length);
  }
  if (verDados && solucao) {
    linhas.push('');
    linhas.push('ciclos coerentes: ' + solucao.contas.ciclosOk);
    linhas.push('ciclos recusados: ' + solucao.contas.ciclosRuins);
    linhas.push('barrados por travessia: ' + solucao.contas.barrados);
    linhas.push('fusoes de grupo: ' + solucao.contas.fusoes +
                '   pela costura: ' + (solucao.contas.costuras || 0));
  }
  const rodape = quebra.mat.nome + ' — casca curva';
  const assinatura = linhas.join('|') + '#' + rodape + '#' + width + 'x' + height;
  if (!camada || camada.width !== width || camada.height !== height) {
    camada = createGraphics(width, height);
    textoAtual = '';
  }
  if (assinatura !== textoAtual) {
    textoAtual = assinatura;
    camada.clear();
    camada.textFont('monospace');
    camada.textSize(13);
    camada.noStroke();
    camada.fill(176, 200, 220, 200);
    for (let i = 0; i < linhas.length; i++) camada.text(linhas[i], 18, 30 + i * 18);
    const K = quebra.mat.cor.borda;
    camada.fill(K[0], K[1], K[2], 165);
    camada.text(rodape, 18, height - 22);
  }
  push();
  resetMatrix();
  camera();
  noLights();
  texture(camada);
  noStroke();
  plane(width, height);
  pop();
}

function keyPressed() {
  if (key === 'r' || key === 'R') novo();
  else if (key === ' ') parado = !parado;
  else if (key === 'a' || key === 'A') { if (fase !== 3 || trabalho.pronto) { fase = (fase + 1) % 6; marco = millis(); if (fase === 0) novo(); } }
  else if (key === 'd' || key === 'D') verDados = !verDados;
  else if (key === 'e' || key === 'E') verEncaixes = !verEncaixes;
  else if (key === 's' || key === 'S') saveCanvas('reconstituicao3d', 'png');
}

function mousePressed() {
  focar();
  novo();
  return false;
}