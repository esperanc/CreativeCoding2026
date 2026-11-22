// Banco de ensaio 3D — um motor paramétrico que se monta pelo menu e se resolve sozinho:


const cfg = {
  // arquitetura
  bancos: [{ n: 4, ang: 0 }], moentes: "", ordem: "",
  // cilindro
  bore: 67, curso: 42.5, biela: 70.5, cr: 12, ch: 16,
  // comando
  nVA: 2, nVE: 2, durA: 258, durE: 246, liftA: 8.6, liftE: 7.6, centroA: 104, centroE: 104, gama: 0.65,
  // admissão
  plenum: 1.5, borbD: 36, lenta: 0.25, li: 300, di: 34, fluxoA: 0.44,
  // escape
  le: 520, de: 35, fluxoE: 0.44, coletor: 6, saida: 45,
  // ignição e combustível
  avBaixa: 12, avAlta: 32, corte: 14500, corteMs: 60, lambda: 0.9, energia: 44, irreg: 0.3,
  // massas
  mPistao: 160, mBiela: 260, mVira: 6, mVolante: 1.5, atrito: 1,
  // bancada e vista
  modo: "livre", alvo: 6000, borb: 0, ignicao: true, lento: 40, corteVista: true, dutos: true,
  volume: 70, ruido: 35
};

// ---------- medidas derivadas ----------
let BORE, CURSO, BIELA, R, AREA, VD, VC;
let IVO, IVC, EVO, EVC;
let CH, PH, FOLGA, D_TOPO, D_BASE, RPE, RPI;
const RODW = 9, WEB = 7;
const G = {};

// ---------- gás ----------
const GAM = 1.35, RG = 287, CV = RG / (GAM - 1), CP = CV + RG;
const P_ATM = 101325, T_ATM = 300, T_ADM = 315, T_PAREDE = 450, P_CART = 1.0e5;
const PRC = Math.pow(2 / (GAM + 1), GAM / (GAM - 1));
const AFR = 14.7, DUR_Q = 52;
const REND = 0.87;

function norm720(a) { return ((a % 720) + 720) % 720; }
function limita(v, a, b) { return v < a ? a : v > b ? b : v; }

function derivar() {
  BORE = cfg.bore;
  CURSO = cfg.curso;
  R = CURSO / 2;
  BIELA = Math.max(cfg.biela, R * 2.6);
  AREA = Math.PI * BORE * BORE / 4;
  VD = AREA * CURSO;
  VC = VD / (cfg.cr - 1);
  // comando: cada ressalto tem duração, levante e centro (admissão depois do PMS, escape antes)
  IVO = 360 + cfg.centroA - cfg.durA / 2;
  IVC = 360 + cfg.centroA + cfg.durA / 2;
  EVO = 360 - cfg.centroE - cfg.durE / 2;
  EVC = 360 - cfg.centroE + cfg.durE / 2;
  CH = cfg.ch;
  PH = Math.max(0.45 * BORE, CH + 8);
  FOLGA = VC / AREA;
  D_TOPO = BIELA + R + CH + FOLGA;
  D_BASE = Math.max(BIELA - R + CH - PH + 2, R + 14);
  RPE = cfg.de / 2 + 1.5;
  RPI = cfg.di / 2 + 1.5;

  G.B = BORE / 1000;
  G.A = AREA * 1e-6;
  G.VC = VC * 1e-9;
  G.VD = VD * 1e-9;
  G.dvA = 0.45 * G.B * Math.pow(cfg.nVA, -0.3);
  G.dvE = 0.39 * G.B * Math.pow(cfg.nVE, -0.3);
  G.Li = cfg.li / 1000;
  G.Le = cfg.le / 1000;
  G.ArI = Math.PI * cfg.di * cfg.di / 4 * 1e-6;
  G.ArE = Math.PI * cfg.de * cfg.de / 4 * 1e-6;
  G.VpI = 0.45 * G.VD;
  G.VpE = 0.35 * G.VD;
  G.zI = (1.2 + 0.02 * cfg.li / cfg.di) / (2 * G.Li);
  G.zE = (1.2 + 0.02 * cfg.le / cfg.de) / (2 * G.Le);
}

function vol(ang) {
  const th = (ang % 360) * Math.PI / 180;
  const x = R * (1 - Math.cos(th)) + BIELA - Math.sqrt(BIELA * BIELA - R * R * Math.sin(th) ** 2);
  return VC + AREA * x;
}

function distPistao(ang) {
  const th = ((ang % 360) + 360) % 360 * Math.PI / 180;
  return R * Math.cos(th) + Math.sqrt(BIELA * BIELA - R * R * Math.sin(th) ** 2);
}

function dxdth(ang) {
  const th = ((ang % 360) + 360) % 360 * Math.PI / 180;
  const s = Math.sin(th), c = Math.cos(th);
  return R * s + R * R * s * c / Math.sqrt(BIELA * BIELA - R * R * s * s);
}

// perfil do ressalto, de 0 a 1: um cosseno levantado, afinado ou engordado por gama
function perfil(ang, abre, fecha) {
  const a = norm720(ang);
  let u = -1;
  if (a >= abre && a <= fecha) u = (a - abre) / (fecha - abre);
  else if (a + 720 >= abre && a + 720 <= fecha) u = (a + 720 - abre) / (fecha - abre);
  else if (a - 720 >= abre && a - 720 <= fecha) u = (a - 720 - abre) / (fecha - abre);
  return u < 0 ? 0 : Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * u), cfg.gama);
}
function levA(ang) { return cfg.liftA * perfil(ang, IVO, IVC); }
function levE(ang) { return cfg.liftE * perfil(ang, EVO, EVC); }
// nos primeiros décimos de milímetro a válvula ainda veda: a passagem só conta depois disso
function passagem(lev) { return lev > 0.3 ? (lev - 0.3) * 1e-3 : 0; }

function wiebe(u, dur) {
  if (u < 0 || u > 400) return u > 400 ? 0 : 0;
  if (u >= dur) return 1;
  return 1 - Math.exp(-5 * Math.pow(u / dur, 2.2));
}

function avanco(rpmS) {
  return cfg.avBaixa + (cfg.avAlta - cfg.avBaixa) * limita((rpmS - 1000) / 7000, 0, 1);
}

// vazão por um orifício, do lado de pressão alta para o de baixa (kg/s); engasga na razão crítica
function psi(pr) {
  return Math.sqrt(2 * GAM / (GAM - 1) * (Math.pow(pr, 2 / GAM) - Math.pow(pr, (GAM + 1) / GAM)));
}
const PSI98 = psi(0.98);
function vazao(A, pu, Tu, pd) {
  const pr = pd / pu;
  if (pr >= 1) return 0;
  const f = pr > 0.98 ? PSI98 * (1 - pr) / 0.02 : psi(pr < PRC ? PRC : pr);
  return A * pu / Math.sqrt(RG * Tu) * f;
}

const est = { ok: false, m: 0, U: 0, mb: 0, mbI: 0, fE: 1, pI: P_ATM, uI: 0, pE: P_ATM, uE: 0, TE: 800, Q: 0, fq: 0, durQ: DUR_Q, ign: 700, pPl: P_ATM, pCol: P_ATM };
const sol = {
  P: new Float32Array(720), T: new Float32Array(720), Tq: new Float32Array(720),
  FE: new Float32Array(720), FI: new Float32Array(720), UE: new Float32Array(720), UI: new Float32Array(720),
  ve: 0, mAr: 0, mEsc: 0, xr: 0, Tind: 0, pMax: 0, rpm: 0
};

function zeraEstado() {
  est.ok = true;
  est.m = P_ATM * (G.VC + G.VD * 0.02) / (RG * 600);
  est.U = est.m * CV * 600;
  est.mb = est.m;
  est.pI = est.pE = est.pCol = P_ATM;
  est.pPl = 0.4 * P_ATM;
  est.uI = est.uE = 0;
  est.TE = 800;
  est.Q = 0;
  est.mbI = 0;
  est.fE = 1;
}

function resolveCiclo(rpmS, queima) {
  if (!est.ok || !(est.m > 0) || !(est.U > 0)) zeraEstado();
  const w = Math.max(rpmS, 80);
  const dt1 = 1 / (6 * w);
  const sub = Math.max(1, Math.ceil(dt1 / 2.5e-5));
  const dt = dt1 / sub, dth = 1 / sub;
  const Sp = 2 * CURSO / 1000 * w / 60;
  const ign = 720 - avanco(w);
  const kParede = 3.26 * Math.pow(G.B, -0.2) * Math.pow(2.28 * Sp + 3, 0.8);
  const areaA = cfg.nVA * Math.PI * G.dvA, areaE = cfg.nVE * Math.PI * G.dvE;
  let mAr = 0, mEsc = 0, somaT = 0, pMax = 0, xr = sol.xr;

  for (let a = 0; a < 720; a++) {
    const aI = cfg.fluxoA * Math.min(areaA * passagem(levA(a + 0.5)), areaA * G.dvA / 4);
    const aE = cfg.fluxoE * Math.min(areaE * passagem(levE(a + 0.5)), areaE * G.dvE / 4);

    // a centelha: quanto calor este ciclo vai soltar depende da carga fresca que ficou presa
    if (a === Math.floor(ign)) {
      const fresco = Math.max(0, est.m - est.mb);
      xr = est.mb / est.m;
      const lam = cfg.lambda;
      const rend = REND * Math.max(0.3, 1 - 1.2 * (lam - 0.9) * (lam - 0.9));
      // com resíduo demais a chama pega só em parte da carga, ou não pega
      est.fq = queima ? limita((0.78 - xr) / 0.28, 0, 1) : 0;
      est.Q = est.fq * rend * cfg.energia * 1e6 * fresco / (AFR * Math.max(lam, 1));
      est.durQ = DUR_Q * (1 + 1.5 * xr) * (0.75 + 0.5 * w / 10000);
      est.ign = ign;
    }

    let V = vol(a) * 1e-9;
    for (let s = 0; s < sub; s++) {
      const th = a + s * dth;
      const V2 = vol(th + dth) * 1e-9;
      const T = est.U / (est.m * CV), p = est.m * RG * T / V;

      let mi = 0, hi = 0, me = 0, he = 0;
      if (aI > 0) {
        if (est.pI >= p) { mi = vazao(aI, est.pI, T_ADM, p); hi = CP * T_ADM * mi; }
        else { mi = -vazao(aI, p, T, est.pI); hi = CP * T * mi; }
      }
      if (aE > 0) {
        if (p >= est.pE) { me = vazao(aE, p, T, est.pE); he = CP * T * me; }
        else { me = -vazao(aE, est.pE, est.TE, p); he = CP * est.TE * me; }
      }

      let dQ = 0;
      if (est.Q > 0) {
        const u = norm720(th - est.ign);
        dQ = est.Q * (wiebe(u + dth, est.durQ) - wiebe(u, est.durQ));
        if (u < est.durQ && u + dth >= est.durQ) est.mb += (est.m - est.mb) * est.fq;
      }
      const hw = kParede * Math.pow(p / 1000, 0.8) * Math.pow(T, -0.55);
      const qw = hw * (Math.PI * G.B * (V - G.VC) / G.A + 2 * G.A) * (T - T_PAREDE);

      // o gás queimado que volta para o pórtico de admissão é o primeiro a entrar de novo
      const fb = est.mb / est.m;
      if (mi < 0) {
        est.mb += fb * mi * dt;
        est.mbI = Math.min(est.mbI - fb * mi * dt, est.pI / (RG * T_ADM) * (G.VpI + G.ArI * G.Li));
      } else if (mi > 0 && est.mbI > 0) {
        const volta = Math.min(est.mbI, mi * dt * Math.min(1, est.mbI / (est.pI / (RG * T_ADM) * G.VpI)));
        est.mb += volta;
        est.mbI -= volta;
      }
      if (me > 0) est.mb -= fb * me * dt; else est.mb -= est.fE * me * dt;
      est.U += -p * (V2 - V) + (hi - he - qw) * dt + dQ;
      est.m += (mi - me) * dt;
      if (est.m < 1e-8) est.m = 1e-8;
      if (est.U < est.m * CV * 200) est.U = est.m * CV * 200;
      est.mb = limita(est.mb, 0, est.m);
      mAr += mi * dt;
      mEsc += me * dt;

      // duto de admissão: uma coluna de ar com inércia entre o plenum e o pórtico
      const rI = est.pI / (RG * T_ADM);
      est.uI += ((est.pPl - est.pI) / (rI * G.Li) - G.zI * est.uI * Math.abs(est.uI)) * dt;
      est.pI += GAM * RG * T_ADM / G.VpI * (rI * G.ArI * est.uI - mi) * dt;
      // primário de escape: a mesma coisa entre o pórtico e o coletor
      const rE = est.pE / (RG * est.TE);
      est.uE += ((est.pE - est.pCol) / (rE * G.Le) - G.zE * est.uE * Math.abs(est.uE)) * dt;
      est.pE += GAM * RG * est.TE / G.VpE * (me - rE * G.ArE * est.uE) * dt;
      if (me > 0) {
        const troca = Math.min(1, me * dt / (rE * G.VpE));
        est.TE += (T - est.TE) * troca;
        est.fE += (fb - est.fE) * troca;
      }
      est.TE = limita(est.TE, 350, 1600);
      est.pI = limita(est.pI, 1.5e4, 4e5);
      est.pE = limita(est.pE, 1.5e4, 8e5);
      est.uI = limita(est.uI, -340, 340);
      est.uE = limita(est.uE, -600, 600);

      if (s === 0) {
        sol.P[a] = p;
        sol.T[a] = T;
        sol.Tq[a] = (p - P_CART) * AREA * dxdth(a) * 1e-9;
        sol.FE[a] = rE * G.ArE * est.uE;
        sol.FI[a] = rI * G.ArI * est.uI;
        sol.UE[a] = est.uE;
        sol.UI[a] = est.uI;
        somaT += sol.Tq[a];
        if (p > pMax) pMax = p;
      }
      V = V2;
    }
  }
  sol.mAr = mAr;
  sol.mEsc = mEsc;
  sol.ve = mAr / (P_ATM / (RG * T_ATM) * G.VD);
  sol.xr = xr;
  sol.Tind = somaT / 720;
  sol.pMax = pMax;
  sol.rpm = w;
}

// atrito de todo o motor (N·m): cresce com a velocidade do pistão e com a pressão de pico
function atrito(rpmS, nCil) {
  const Sp = 2 * CURSO / 1000 * rpmS / 60;
  const fmep = 0.75e5 + 0.006 * sol.pMax + 0.05e5 * Sp + 0.004e5 * Sp * Sp;
  return cfg.atrito * fmep * G.VD * nCil / (4 * Math.PI);
}

// plenum e coletor: a pressão em que o que entra iguala o que sai, alcançada com o atraso do volume
function respiro(rpmS, nCil, borb, dt) {
  const rev = rpmS / 120;
  // a marcha lenta é um fio de ar que passa mesmo com a borboleta fechada
  const lenta = cfg.lenta / 100;
  const aBorb = nCil * Math.PI * cfg.borbD * cfg.borbD / 4 * 1e-6 * 0.82 * (lenta + (1 - lenta) * borb * borb);
  const k = Math.max(1e-12, nCil * Math.max(sol.mAr, 0) * rev / est.pPl);
  let lo = 2e3, hi = P_ATM;
  for (let i = 0; i < 28; i++) {
    const p = (lo + hi) / 2;
    if (vazao(aBorb, P_ATM, T_ATM, p) > k * p) lo = p; else hi = p;
  }
  const tau = limita(cfg.plenum / 1000 / (RG * T_ADM * k), 1e-4, 0.4);
  est.pPl += ((lo + hi) / 2 - est.pPl) * (1 - Math.exp(-dt / tau));
  // com muito cruzamento e pouca pressão, o escape volta pela admissão e enche o plenum
  if (sol.mAr < 0) est.pPl = Math.min(P_ATM, est.pPl - RG * T_ADM / (cfg.plenum / 1000) * nCil * sol.mAr * rev * dt);

  const aSai = Math.PI * cfg.saida * cfg.saida / 4 * 1e-6 * 0.8;
  const q = nCil * Math.max(sol.mEsc, 0) * rev;
  lo = P_ATM; hi = 4 * P_ATM;
  for (let i = 0; i < 28; i++) {
    const p = (lo + hi) / 2;
    if (vazao(aSai, p, 750, P_ATM) < q) lo = p; else hi = p;
  }
  est.pCol += ((lo + hi) / 2 - est.pCol) * (1 - Math.exp(-dt / (0.01 + cfg.coletor * 0.004)));
}

// ---------- o motor no tempo: inércia, partida, corte de giro e dinamômetro ----------
const din = { rpm: 2400, pedal: 0, t: 0, corteAte: 0, cortando: false, partida: 0, Tb: 0, curva: [], varrendo: false, pico: null };

function inercia(nCil) {
  const r = R / 1000;
  return 0.5 * cfg.mVolante * 0.09 * 0.09 + 0.5 * cfg.mVira * (r + 0.012) * (r + 0.012) +
    nCil * (cfg.mPistao + 0.5 * cfg.mBiela) / 1000 * r * r * 0.5;
}

function iniciaVarredura() {
  din.curva = [];
  din.pico = null;
  din.varrendo = true;
  din.rpm = 1000;
  cfg.modo = "varredura";
}

function passo(dt, nCil) {
  din.t += dt;
  const varre = cfg.modo === "varredura";
  if (!varre && din.rpm > cfg.corte) din.corteAte = din.t + cfg.corteMs / 1000;
  din.cortando = din.t < din.corteAte;
  const queima = cfg.ignicao && !din.cortando;
  const borb = varre ? 1 : Math.max(cfg.borb / 100, din.pedal);

  if (din.rpm > 60) {
    resolveCiclo(din.rpm, queima);
    respiro(din.rpm, nCil, borb, dt);
    din.Tb = nCil * sol.Tind - atrito(din.rpm, nCil);
  } else {
    din.Tb = din.rpm > 0 ? -atrito(60, nCil) : 0;
    est.pPl += (P_ATM - est.pPl) * 0.1;
  }

  if (varre) {
    // o dinamômetro sobe o giro devagar, de borboleta toda aberta e sem corte, anotando a cada 100 rpm
    din.rpm += 450 * dt;
    const ult = din.curva.length ? din.curva[din.curva.length - 1].rpm : 900;
    if (din.rpm >= ult + 100) {
      const pt = { rpm: Math.round(din.rpm), T: din.Tb, P: din.Tb * din.rpm * Math.PI / 30 / 735.5 };
      din.curva.push(pt);
      if (!din.pico || pt.P > din.pico.P) din.pico = pt;
      if (!din.picoT || pt.T > din.picoT.T || din.curva.length === 1) din.picoT = pt;
    }
    if (din.pico && din.rpm > 2500 && (din.Tb <= 0 || din.rpm > 30000 || (din.rpm > din.pico.rpm * 1.25 && din.Tb * din.rpm < 0.75 * din.pico.T * din.pico.rpm))) {
      din.varrendo = false;
      cfg.modo = "segurar";
      cfg.alvo = din.pico.rpm;
    }
  } else if (cfg.modo === "segurar") {
    din.rpm += (cfg.alvo - din.rpm) * (1 - Math.exp(-dt * 5));
  } else {
    let T = din.Tb;
    if (din.partida > 0) {
      din.partida -= dt;
      T += 45 * Math.max(0, 1 - din.rpm / 600);
      if (din.rpm > 900) din.partida = 0;
    }
    din.rpm = Math.max(0, din.rpm + T / inercia(nCil) * dt * 30 / Math.PI);
  }
}

// ---------- estado da vista ----------
let theta = 0;
let camAz = 3.95, camEl = 0.04, zoom = 1;
let arrastando = false, ultimoX = 0, ultimoY = 0;
let pg, geo = null, tela;
let cil = [], nFil = 4, fi = [], entre = 80, pinLen = 11;
let centro = [0, 0, 0], raio = 300, avisoOrdem = "";
let fundoP = 80e5, quadro = 0, curvaVelha = false;
const ui = { linhas: [] };

const PRESETS = {
  "4 em linha": [[4, 0]],
  "monocilíndrico": [[1, 0]],
  "2 paralelo": [[2, 0]],
  "V2 90°": [[1, -45], [1, 45]],
  "V6 60°": [[3, -30], [3, 30]],
  "V8 90°": [[4, -45], [4, 45]],
  "boxer 4": [[2, -90], [2, 90]],
  "6 em linha": [[6, 0]],
  "V12 60°": [[6, -30], [6, 30]],
  "W12": [[4, -60], [4, 0], [4, 60]],
  "radial 5": [[1, -144], [1, -72], [1, 0], [1, 72], [1, 144]]
};
const ORDENS = {
  1: [1], 2: [1, 2], 3: [1, 2, 3], 4: [1, 3, 4, 2], 5: [1, 2, 4, 5, 3],
  6: [1, 5, 3, 6, 2, 4], 7: [1, 3, 5, 7, 2, 4, 6], 8: [1, 6, 2, 5, 8, 3, 7, 4]
};
const LETRAS = "ABCDEFGH";

// ---------- vetores ----------
function som(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
function unit(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cruz(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function escalar(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

function hsv(h, s, v) {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return [f(5), f(3), f(1)];
}

function mat(c, s, sh) {
  specularMaterial(s[0], s[1], s[2]);
  shininess(sh);
  fill(c[0], c[1], c[2]);
}

function brasa(r, g, b) {
  fill(0);
  specularMaterial(0);
  emissiveMaterial(r, g, b);
}

// ---------- configuração -> cilindros ----------
function menorIntervalo(ts) {
  if (ts.length < 2) return 720;
  const o = ts.slice().sort((a, b) => a - b);
  let m = o[0] + 720 - o[o.length - 1];
  for (let i = 1; i < o.length; i++) m = Math.min(m, o[i] - o[i - 1]);
  return m;
}

// um duto: sai do cabeçote por d1, faz a curva e segue por d2 até completar o comprimento
function caminho(P0, d1, l1, d2, total) {
  l1 = Math.min(l1, total * 0.6);
  const rc = Math.min(34, l1 * 0.9);
  const pts = [P0];
  const A = som(P0, d1, l1 - rc), C = som(P0, d1, l1), B = som(C, d2, rc);
  pts.push(A);
  for (let i = 1; i <= 6; i++) {
    const t = i / 6, u = 1 - t;
    pts.push([0, 1, 2].map((k) => u * u * A[k] + 2 * u * t * C[k] + t * t * B[k]));
  }
  let usado = 0;
  for (let i = 1; i < pts.length; i++) usado += Math.hypot(...som(pts[i], pts[i - 1], -1));
  const resto = total - usado;
  if (resto > 1) {
    const n = Math.max(1, Math.ceil(resto / 60));
    for (let i = 1; i <= n; i++) pts.push(som(B, d2, resto * i / n));
  }
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(...som(pts[i], pts[i - 1], -1)));
  return { pts, acc, len: acc[acc.length - 1] };
}

function pontoEm(cam, s) {
  s = limita(s, 0, cam.len);
  let i = 1;
  while (i < cam.acc.length - 1 && cam.acc[i] < s) i++;
  const t = (s - cam.acc[i - 1]) / ((cam.acc[i] - cam.acc[i - 1]) || 1);
  return som(cam.pts[i - 1], som(cam.pts[i], cam.pts[i - 1], -1), t);
}

function numeros(txt) {
  return String(txt).split(/[^0-9.+-]+/).filter((x) => x !== "").map(Number).filter((x) => isFinite(x));
}

function reconstruir() {
  derivar();
  curvaVelha = true;
  const nb = cfg.bancos.length;
  nFil = Math.max(...cfg.bancos.map((b) => b.n));
  pinLen = nb * RODW + 2;
  entre = Math.max(BORE + 10, pinLen + 2 * WEB + 12);

  // moentes: os do menu, se vierem completos; senão, os da ordem de ignição clássica para esse número de fileiras
  const tfAuto = [];
  ORDENS[nFil].forEach((c, k) => { tfAuto[c - 1] = k * 720 / nFil; });
  const fiAuto = tfAuto.map((t) => (720 - t) % 360);
  const dados = numeros(cfg.moentes);
  const moentesProprios = dados.length >= nFil;
  fi = moentesProprios ? dados.slice(0, nFil) : fiAuto;

  const angs = cfg.bancos.map((b) => b.ang);
  const radial = nb >= 3 && Math.max(...angs) - Math.min(...angs) > 200;

  cil = [];
  let tempos = [];
  cfg.bancos.forEach((banco, b) => {
    const bg = banco.ang;
    const filas = [];
    for (let j = 0; j < banco.n; j++) filas.push(j);
    // cada cilindro passa pelo PMS duas vezes por ciclo: acende na volta que deixa as ignições mais espaçadas
    const base = (j) => (moentesProprios ? bg - fi[j] : tfAuto[j] + bg);
    let volta = filas.map(() => 0);
    if (!moentesProprios) {
      if (b > 0) {
        const g0 = menorIntervalo(tempos.concat(filas.map((j) => norm720(base(j)))));
        const g1 = menorIntervalo(tempos.concat(filas.map((j) => norm720(base(j) + 360))));
        if (g1 > g0 + 1e-6) volta = filas.map(() => 360);
      }
    } else {
      const meus = [];
      filas.forEach((j, i) => {
        const g0 = menorIntervalo(tempos.concat(meus, [norm720(base(j))]));
        const g1 = menorIntervalo(tempos.concat(meus, [norm720(base(j) + 360)]));
        if (g1 > g0 + 1e-6) volta[i] = 360;
        meus.push(norm720(base(j) + volta[i]));
      });
    }
    const beta = bg * Math.PI / 180;
    const d = [0, Math.cos(beta), Math.sin(beta)];
    const lado = radial ? 1 : (bg < -0.5 ? -1 : 1);
    const o = [0, -Math.sin(beta) * lado, Math.cos(beta) * lado];
    filas.forEach((j, i) => {
      const t = norm720(base(j) + volta[i]);
      tempos.push(t);
      const x = (j - (nFil - 1) / 2) * entre + (b - (nb - 1) / 2) * RODW;
      const boca = som([x, 0, 0], d, D_TOPO + 9);
      const esc = caminho(som(boca, o, BORE / 2 + 5), unit(som(o, d, 0.55)),
        RPE * 3.2 + j * (2 * RPE + 5), [-1, 0, 0], cfg.le);
      let sobe = som([0, 0.6, 0], d, 0.8);
      if (Math.hypot(...sobe) < 0.2) sobe = d;
      const adm = caminho(som(boca, o, -(BORE / 2 + 5)), unit(som(som([0, 0, 0], o, -1), d, 0.5)),
        RPI * 2.2, unit(sobe), cfg.li);
      cil.push({ b, j, x, bg, beta, lado, d, t, esc, adm, xe: 0, xi: 0, nome: LETRAS[b] + (j + 1) });
    });
  });

  // ordem de ignição escrita à mão: segue a lista, pondo cada cilindro no primeiro PMS depois do anterior
  avisoOrdem = "";
  const nomes = String(cfg.ordem).toUpperCase().match(/[A-H][1-8]/g) || [];
  if (nomes.length) {
    const lista = nomes.map((n) => cil.find((c) => c.nome === n));
    if (nomes.length !== cil.length || lista.some((c) => !c) || new Set(nomes).size !== nomes.length) {
      avisoOrdem = "ordem ignorada: liste cada cilindro uma vez";
    } else {
      let ant = -1, t0 = 0;
      lista.forEach((c, i) => {
        let t = norm720(c.bg - fi[c.j]) % 360;
        while (t <= ant) t += 360;
        if (i === 0) t0 = t;
        c.t = t - t0;
        ant = t;
      });
      if (ant - t0 >= 720) avisoOrdem = "essa ordem não cabe em 720° com esses moentes";
      cil.forEach((c) => { c.t = norm720(c.t); });
    }
  }
  const porTempo = cil.slice().sort((p, q) => p.t - q.t);
  porTempo.forEach((c, i) => { c.cor = hsv(40 + 320 * i / porTempo.length, 0.58, 1); });
  if (ui.moentes) {
    ui.moentes.elt.placeholder = fiAuto.map((v) => Math.round(v)).join(", ");
    ui.ordem.elt.placeholder = porTempo.map((c) => c.nome).join("-");
    ui.nome.html(nomeConfig() + (avisoOrdem ? " · " + avisoOrdem : ""));
  }

  // o enquadramento privilegia o motor: os dutos longos podem sair do quadro
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  const junta = (p) => { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } };
  const meioX = nFil * entre / 2 + 16;
  junta([-meioX, -40, -40]); junta([meioX, 40, 40]);
  for (const c of cil) junta(som([c.x, 0, 0], c.d, D_TOPO + 50));
  const c0 = [0, 1, 2].map((k) => (mn[k] + mx[k]) / 2);
  const r0 = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2;
  for (const c of cil) {
    for (const p of c.esc.pts) junta(p);
    for (const p of c.adm.pts) junta(p);
  }
  const r1 = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2;
  centro = [0, 1, 2].map((k) => c0[k] + 0.15 * ((mn[k] + mx[k]) / 2 - c0[k]));
  raio = r0 + 0.15 * (r1 - r0);

  if (geo) freeGeometry(geo);
  geo = buildGeometry(fixos);
  refazEco();
}

// ---------- malha fixa: camisas em corte, cabeçotes e dutos ----------
function nv(p, n) { normal(n[0], n[1], n[2]); vertex(p[0], p[1], p[2]); }

function camisa(ri, ro, y0, y1, abertura, segs) {
  const f0 = abertura / 2, f1 = TWO_PI - abertura / 2;
  const P = (r, f, y) => [r * Math.sin(f), y, r * Math.cos(f)];
  const N = (f, s) => [s * Math.sin(f), 0, s * Math.cos(f)];
  beginShape(TRIANGLES);
  for (let k = 0; k < segs; k++) {
    const a = f0 + (f1 - f0) * k / segs, b = f0 + (f1 - f0) * (k + 1) / segs;
    for (const [r, s] of [[ro, 1], [ri, -1]]) {
      nv(P(r, a, y0), N(a, s)); nv(P(r, b, y0), N(b, s)); nv(P(r, b, y1), N(b, s));
      nv(P(r, a, y0), N(a, s)); nv(P(r, b, y1), N(b, s)); nv(P(r, a, y1), N(a, s));
    }
    for (const [y, s] of [[y1, 1], [y0, -1]]) {
      const n = [0, s, 0];
      nv(P(ri, a, y), n); nv(P(ro, a, y), n); nv(P(ro, b, y), n);
      nv(P(ri, a, y), n); nv(P(ro, b, y), n); nv(P(ri, b, y), n);
    }
  }
  if (abertura > 0.01) {
    for (const [f, s] of [[f0, -1], [f1, 1]]) {
      const n = [s * Math.cos(f), 0, -s * Math.sin(f)];
      nv(P(ri, f, y0), n); nv(P(ro, f, y0), n); nv(P(ro, f, y1), n);
      nv(P(ri, f, y0), n); nv(P(ro, f, y1), n); nv(P(ri, f, y1), n);
    }
  }
  endShape();
}

function varre(pts, raios, lados) {
  const n = pts.length, qd = [];
  let s = null;
  for (let i = 0; i < n; i++) {
    const t = unit(som(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)], -1));
    if (!s) s = cruz(Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], t);
    s = unit(som(s, t, -escalar(s, t)));
    qd.push({ p: pts[i], s, u: cruz(t, s), r: Array.isArray(raios) ? raios[i] : raios });
  }
  const N = (F, a) => som(som([0, 0, 0], F.s, Math.cos(a)), F.u, Math.sin(a));
  beginShape(TRIANGLES);
  for (let i = 0; i < n - 1; i++) {
    const A = qd[i], B = qd[i + 1];
    for (let k = 0; k < lados; k++) {
      const a0 = k / lados * TWO_PI, a1 = (k + 1) / lados * TWO_PI;
      const n0 = N(A, a0), n1 = N(A, a1), n2 = N(B, a1), n3 = N(B, a0);
      const p0 = som(A.p, n0, A.r), p1 = som(A.p, n1, A.r), p2 = som(B.p, n2, B.r), p3 = som(B.p, n3, B.r);
      nv(p0, n0); nv(p1, n1); nv(p2, n2);
      nv(p0, n0); nv(p2, n2); nv(p3, n3);
    }
  }
  endShape();
}

function fixos() {
  noStroke();
  const lados = cil.length > 24 ? 7 : 12;
  for (const c of cil) {
    push();
    rotateX(c.beta);
    translate(c.x, 0, 0);
    push();
    if (c.lado < 0) rotateY(PI);
    fill(92, 98, 112);
    camisa(BORE / 2, BORE / 2 + 3.2, D_BASE, D_TOPO, cfg.corteVista ? 1.95 : 0, cil.length > 24 ? 16 : 28);
    pop();
    fill(52, 56, 66);
    translate(0, D_TOPO + 9, 0);
    box(BORE + 7, 18, BORE + 12);
    pop();

    if (!cfg.dutos) continue;
    fill(168, 150, 132);
    varre(c.esc.pts, RPE, lados);
    const m = c.adm.pts.length;
    fill(110, 132, 160);
    varre(c.adm.pts, c.adm.pts.map((p, i) => RPI * (i === m - 1 ? 1.55 : i === m - 2 && m > 9 ? 1.12 : 1)), lados);
  }
}

// ---------- o que se move ----------
function virabrequim() {
  const det = cil.length > 24 ? 12 : 20;
  for (let j = 0; j < nFil; j++) {
    const x = (j - (nFil - 1) / 2) * entre;
    push();
    translate(x, 0, 0);
    rotateX((theta + fi[j]) * Math.PI / 180);
    mat([150, 156, 170], [230, 234, 244], 90);
    push();
    translate(0, R, 0);
    rotateZ(HALF_PI);
    cylinder(10, pinLen, det, 1);
    pop();
    mat([104, 110, 124], [190, 196, 208], 60);
    for (const l of [-1, 1]) {
      push();
      translate(l * (pinLen + WEB) / 2, -2, 0);
      box(WEB, 2 * R + 28, 28);
      translate(0, -R * 0.5 - 8, 0);
      box(WEB, R + 8, 48);
      pop();
    }
    pop();
    mat([170, 176, 190], [240, 244, 250], 100);
    const meio = pinLen / 2 + WEB;
    const trechos = [[x + meio, j < nFil - 1 ? x + entre - meio : x + meio + 16]];
    if (j === 0) trechos.push([x - meio - 22, x - meio]);
    for (const [a, b] of trechos) {
      push();
      translate((a + b) / 2, 0, 0);
      rotateZ(HALF_PI);
      cylinder(12, b - a, det, 1);
      pop();
    }
  }
  // volante
  const rv = 30 + 16 * Math.sqrt(cfg.mVolante);
  push();
  translate(-(nFil * entre / 2 + 24), 0, 0);
  rotateX(theta * Math.PI / 180);
  rotateZ(HALF_PI);
  mat([70, 74, 86], [170, 176, 190], 60);
  cylinder(rv, 12, 40, 1);
  mat([150, 156, 170], [230, 234, 244], 90);
  translate(rv - 10, 7, 0);
  cylinder(4, 3, 8, 1);
  pop();
}

function corGas(T, lA, lE) {
  const q = limita((T - 750) / 1700, 0, 1);
  if (q > 0.02) return [255 * Math.min(1, 0.25 + q * 1.6), 235 * Math.pow(q, 1.3), 215 * q * q * q];
  if (lA > 0.4) return [22, 52, 96];
  if (lE > 0.4) return [70, 34, 20];
  return null;
}

function cilindro(c, anda) {
  const det = cil.length > 24 ? 12 : 26;
  const cyc = norm720(theta - c.t);
  const k = Math.floor(cyc) % 720;
  const a = (theta + fi[c.j] - c.bg) * Math.PI / 180;
  const dp = distPistao(theta + fi[c.j] - c.bg);
  const lA = levA(cyc), lE = levE(cyc);

  push();
  rotateX(c.beta);
  translate(c.x, 0, 0);

  mat([186, 192, 206], [250, 252, 255], 80);
  push();
  translate(0, dp + CH - PH / 2, 0);
  cylinder(BORE / 2 - 0.7, PH, det, 1);
  mat([60, 64, 74], [140, 146, 158], 30);
  translate(0, PH / 2 - 5, 0);
  cylinder(BORE / 2 - 0.3, 1.6, det, 1);
  pop();

  mat([120, 126, 140], [210, 216, 228], 70);
  push();
  translate(0, dp, 0);
  rotateX(-Math.asin(R * Math.sin(a) / BIELA));
  translate(0, -BIELA / 2, 0);
  box(RODW - 2, BIELA, 9);
  pop();
  push();
  translate(0, R * Math.cos(a), R * Math.sin(a));
  rotateZ(HALF_PI);
  cylinder(15, RODW - 2, 18, 1);
  pop();

  // o gás na câmara, na cor da temperatura que o ciclo calculou
  const vao = D_TOPO - (dp + CH);
  const g = din.rpm > 60 ? corGas(sol.T[k], lA, lE) : null;
  if (g && vao > 0.5) {
    push();
    brasa(g[0], g[1], g[2]);
    translate(0, dp + CH + vao / 2, 0);
    cylinder(BORE / 2 - 1, vao, det, 1);
    pop();
  }

  // válvulas
  for (const [z, l, n, aceso] of [[-c.lado, lA, cfg.nVA, [110, 180, 255]], [c.lado, lE, cfg.nVE, [255, 130, 70]]]) {
    const vx = Math.min(BORE * 0.3, BORE * 0.72 / n);
    for (let i = 0; i < n; i++) {
      push();
      translate((i - (n - 1) / 2) * vx, D_TOPO + 18 + 13 - l, z * BORE * 0.2);
      mat([150, 156, 168], [230, 234, 244], 90);
      cylinder(2.6, 26, 8, 1);
      translate(0, 13, 0);
      if (l > 0.3) brasa(aceso[0], aceso[1], aceso[2]);
      else mat([84, 90, 102], [170, 176, 188], 50);
      cylinder(Math.min(7, vx * 0.42), 3, 12, 1);
      pop();
    }
  }

  push();
  brasa(c.cor[0], c.cor[1], c.cor[2]);
  translate(0, D_TOPO + 19, 0);
  box(BORE * 0.5, 2, 5);
  pop();
  pop();

  if (!cfg.dutos || din.rpm < 60) return;
  // contas que andam com a coluna de gás de cada duto: mostram o pulso, o recuo e a velocidade
  c.xe += sol.UE[k] * 1000 * anda;
  c.xi -= sol.UI[k] * 1000 * anda;
  contas(c.esc, RPE, c.xe, Math.abs(sol.UE[k]) / 140, sol.UE[k] >= 0 ? [255, 150, 60] : [90, 150, 255]);
  contas(c.adm, RPI, c.xi, Math.abs(sol.UI[k]) / 90, sol.UI[k] >= 0 ? [90, 170, 255] : [255, 150, 60]);
}

function contas(cam, rp, desloc, forca, cor) {
  if (forca < 0.07) return;
  const sp = Math.max(90, cam.len / 5);
  const b = 0.25 + 0.75 * limita(forca, 0, 1);
  let s = ((desloc % sp) + sp) % sp;
  push();
  brasa(cor[0] * b, cor[1] * b, cor[2] * b);
  for (; s < cam.len; s += sp) {
    const p = pontoEm(cam, s);
    push();
    translate(p[0], p[1], p[2]);
    sphere(rp * (1.2 + 0.12 * limita(forca, 0, 1)), 12, 8);
    pop();
  }
  pop();
}

// ---------- painel ----------
function nomeConfig() {
  const nb = cfg.bancos.length, N = cil.length;
  const angs = cfg.bancos.map((b) => b.ang);
  const abre = Math.round(Math.max(...angs) - Math.min(...angs));
  if (nb === 1) return N === 1 ? "monocilíndrico" : N + " em linha";
  if (nb >= 3 && Math.abs(abre - 360 * (nb - 1) / nb) < 2) return "radial " + N;
  if (nb === 2 && abre >= 179) return "boxer " + N;
  if (nb === 2) return "V" + N + " " + abre + "°";
  if (nb === 3) return "W" + N;
  return nb + " bancos · " + N + " cil";
}

function painel() {
  const N = cil.length;
  const W = pg.width, H = pg.height;
  const x0 = 16, x1 = W - 16, y0 = 50, y1 = 142, t0 = 152, t1 = 204, d0 = 224, d1 = 336;
  pg.clear();
  pg.noStroke();
  pg.fill(20, 21, 26, 236);
  pg.rect(0, 0, W, H, 8);

  const cv = din.Tb * din.rpm * Math.PI / 30 / 735.5;
  pg.textFont("monospace");
  pg.textAlign(LEFT, CENTER);
  pg.textSize(13);
  pg.fill(240, 176, 64);
  pg.text(nomeConfig(), x0, 17);
  pg.fill(196, 200, 210);
  pg.textAlign(RIGHT, CENTER);
  pg.text(Math.round(N * VD / 1000) + " cc", x1, 17);
  pg.textSize(12);
  pg.text(nf(din.Tb, 1, 1) + " N·m   " + nf(cv, 1, 0) + " cv", x1, 36);
  pg.textAlign(LEFT, CENTER);
  if (din.cortando) pg.fill(255, 96, 70);
  pg.text(Math.round(din.rpm) + " rpm" + (din.cortando ? "  CORTE" : din.rpm < 60 ? "  parado" : ""), x0, 36);

  pg.stroke(38, 40, 48);
  pg.strokeWeight(1);
  for (let k = 0; k <= 4; k++) pg.line(x0 + (x1 - x0) * k / 4, y0, x0 + (x1 - x0) * k / 4, t1);
  pg.line(x0, y1, x1, y1);
  pg.line(x0, t1, x1, t1);

  const px = (a) => x0 + (x1 - x0) * a / 720;
  const vivo = din.rpm > 60;
  fundoP += (Math.max(40e5, sol.pMax * 1.1) - fundoP) * 0.1;
  const dA = N > 16 ? 6 : 3;
  pg.noFill();
  if (vivo) {
    pg.strokeWeight(N > 12 ? 1 : 1.6);
    for (const c of cil) {
      pg.stroke(c.cor[0], c.cor[1], c.cor[2], 210);
      pg.beginShape();
      for (let a = 0; a <= 720; a += dA) pg.vertex(px(a), y1 - (y1 - y0) * sol.P[Math.floor(norm720(a - c.t)) % 720] / fundoP);
      pg.endShape();
    }

    // torque de todos os cilindros somado, com o vaivém das massas: é aqui que as arquiteturas se distinguem
    const w = din.rpm * Math.PI / 30, mRec = (cfg.mPistao + cfg.mBiela / 3) / 1000;
    const TI = new Float32Array(240);
    for (let k = 0; k < 240; k++) {
      const a = k * 3, d1x = dxdth(a) / 1000;
      const d2x = (dxdth(a + 1) - dxdth(a - 1)) / 1000 / (2 * Math.PI / 180);
      TI[k] = -mRec * w * w * d2x * d1x;
    }
    const soma = [];
    let pico = 1;
    for (let k = 0; k < 240; k++) {
      let s = 0;
      for (const c of cil) {
        s += sol.Tq[Math.floor(norm720(k * 3 - c.t)) % 720];
        s += TI[Math.round(norm720(k * 3 + fi[c.j] - c.bg) % 360 / 3) % 120];
      }
      soma.push(s);
      pico = Math.max(pico, Math.abs(s));
    }
    const ty = (v) => (t0 + t1) / 2 + 6 - (t1 - t0 - 14) / 2 * v / pico;
    pg.stroke(70, 74, 86);
    pg.strokeWeight(1);
    pg.line(x0, ty(0), x1, ty(0));
    pg.stroke(240, 176, 64);
    pg.strokeWeight(1.6);
    pg.beginShape();
    for (let k = 0; k <= 240; k++) pg.vertex(px(k * 3), ty(soma[k % 240]));
    pg.endShape();
  }
  pg.stroke(255, 255, 255, 70);
  pg.strokeWeight(1);
  pg.line(px(theta), y0, px(theta), t1);

  // dinamômetro: o que a varredura mediu, com o ponto de agora por cima
  pg.stroke(38, 40, 48);
  pg.line(x0, d1, x1, d1);
  pg.line(x0, d0, x0, d1);
  const rMax = Math.max(8000, cfg.corte * 1.08, din.curva.length ? din.curva[din.curva.length - 1].rpm : 0, din.rpm);
  let tMax = 20, pMaxc = 20;
  for (const p of din.curva) { tMax = Math.max(tMax, p.T); pMaxc = Math.max(pMaxc, p.P); }
  const dx = (r) => x0 + (x1 - x0) * r / rMax;
  const dT = (v) => d1 - (d1 - d0 - 8) * Math.max(v, 0) / (tMax * 1.08);
  const dP = (v) => d1 - (d1 - d0 - 8) * Math.max(v, 0) / (pMaxc * 1.08);
  pg.stroke(255, 96, 70, 150);
  pg.line(dx(cfg.corte), d0, dx(cfg.corte), d1);
  if (din.curva.length > 1) {
    pg.noFill();
    pg.strokeWeight(1.6);
    pg.stroke(240, 176, 64, curvaVelha ? 90 : 255);
    pg.beginShape();
    for (const p of din.curva) pg.vertex(dx(p.rpm), dT(p.T));
    pg.endShape();
    pg.stroke(104, 190, 240, curvaVelha ? 90 : 255);
    pg.beginShape();
    for (const p of din.curva) pg.vertex(dx(p.rpm), dP(p.P));
    pg.endShape();
  }
  pg.noStroke();
  pg.fill(255);
  if (din.curva.length > 1) {
    pg.circle(dx(din.rpm), dT(din.Tb), 5);
  }
  pg.textSize(10);
  pg.fill(120, 126, 140);
  pg.textAlign(LEFT, CENTER);
  pg.text("pressão por cilindro · pico " + Math.round(sol.pMax / 1e5) + " bar", x0 + 4, y0 + 8);
  pg.text("torque somado", x0 + 4, t0 + 5);
  if (din.curva.length > 1 && din.pico) {
    pg.fill(240, 176, 64);
    pg.text(nf(din.picoT.T, 1, 1) + " N·m a " + din.picoT.rpm, x0 + 6, d0 + 6);
    pg.fill(104, 190, 240);
    pg.text(nf(din.pico.P, 1, 0) + " cv a " + din.pico.rpm, x0 + 150, d0 + 6);
    pg.fill(255, 96, 70);
    pg.textAlign(RIGHT, CENTER);
    pg.text(din.varrendo ? "medindo…" : curvaVelha ? "medida antes da mudança" : "corte " + cfg.corte, x1 - 2, d0 + 6);
  } else {
    pg.text(din.varrendo ? "dinamômetro: medindo…" : "dinamômetro: use “varredura” para traçar torque e potência", x0 + 6, d0 + 6);
  }
  pg.textAlign(LEFT, CENTER);
  pg.fill(120, 126, 140);
  const ordem = cil.slice().sort((p, q) => p.t - q.t);
  pg.text("ignição  " + ordem.slice(0, 16).map((c) => c.nome).join("-") + (N > 16 ? "…" : ""), x0, d1 + 16);
  pg.text("enchimento " + Math.round(sol.ve * 100) + "%  ·  resíduo " + Math.round(sol.xr * 100) +
    "%  ·  plenum " + nf(est.pPl / 1e5, 1, 2) + " bar  ·  avanço " + Math.round(avanco(din.rpm)) + "°", x0, d1 + 32);
  pg.text("escape " + nf(est.pCol / 1e5, 1, 2) + " bar  ·  câmera lenta 1/" + cfg.lento + "  ·  espaço acelera", x0, d1 + 48);
}

// ---------- som ----------
// O gerador roda no fio de áudio: a cada amostra avança a manivela, soma a vazão de escape e de
// admissão de todos os cilindros (cada um no seu tempo, com a força da queima variando de ciclo a
// ciclo) e devolve a variação dessa vazão mais o chiado do gás. O coletor entra depois, como eco.
const CODIGO_SOM = `
class Motor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: "rpm", defaultValue: 1000, automationRate: "k-rate" }];
  }
  constructor() {
    super();
    this.fase = 0; this.te = new Float32Array(720); this.ti = new Float32Array(720);
    this.ts = [0]; this.amp = [1]; this.ant = [0];
    this.ruido = 0.35; this.irreg = 0.3; this.ue = 0; this.ui = 0; this.lp = 0;
    this.port.onmessage = (e) => {
      const d = e.data;
      if (d.te) { this.te = d.te; this.ti = d.ti; }
      if (d.ts) { this.ts = d.ts; this.amp = d.ts.map(() => 1); this.ant = d.ts.map(() => 0); }
      if (d.ruido !== undefined) this.ruido = d.ruido;
      if (d.irreg !== undefined) this.irreg = d.irreg;
    };
  }
  process(entradas, saidas, par) {
    const e = saidas[0][0], a = saidas[0][1];
    const df = par.rpm[0] * 6 / sampleRate, n = this.ts.length;
    for (let i = 0; i < e.length; i++) {
      this.fase += df;
      if (this.fase >= 720) this.fase -= 720;
      let se = 0, si = 0;
      for (let c = 0; c < n; c++) {
        let f = this.fase - this.ts[c];
        if (f < 0) f += 720;
        if (f < this.ant[c]) this.amp[c] = 1 + this.irreg * (Math.random() * 2 - 1);
        this.ant[c] = f;
        const k = f | 0, r = f - k, k2 = k >= 719 ? 0 : k + 1;
        se += (this.te[k] + (this.te[k2] - this.te[k]) * r) * this.amp[c];
        si += this.ti[k] + (this.ti[k2] - this.ti[k]) * r;
      }
      const z = Math.random() * 2 - 1;
      this.lp += (z - this.lp) * 0.3;
      const passo = df > 0.02 ? df : 0.02;
      e[i] = (se - this.ue) / passo * 6 + this.ruido * this.lp * Math.abs(se) * 0.9;
      if (a) a[i] = (si - this.ui) / passo * 6 + this.ruido * z * Math.abs(si) * 0.35;
      this.ue = se; this.ui = si;
    }
    return true;
  }
}
registerProcessor("motor", Motor);
`;

let actx = null, somLigado = false, somNo = null, somEco = null, somVol = null, somFiltro = null, somAdm = null, somEsc = null;
let temposEnviados = "";

async function ligaSom() {
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      await actx.audioWorklet.addModule(URL.createObjectURL(new Blob([CODIGO_SOM], { type: "application/javascript" })));
      somNo = new AudioWorkletNode(actx, "motor", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const sep = actx.createChannelSplitter(2);
      somNo.connect(sep);
      // escape: direto + eco do coletor, saturado de leve e filtrado conforme a carga
      somEsc = actx.createGain();
      const seco = actx.createGain(), molhado = actx.createGain();
      seco.gain.value = 0.55;
      molhado.gain.value = 0.9;
      somEco = actx.createConvolver();
      sep.connect(seco, 0);
      sep.connect(somEco, 0);
      somEco.connect(molhado);
      seco.connect(somEsc);
      molhado.connect(somEsc);
      const satura = actx.createWaveShaper();
      const curva = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) curva[i] = Math.tanh((i / 511.5 - 1) * 2.2);
      satura.curve = curva;
      somFiltro = actx.createBiquadFilter();
      somFiltro.type = "lowpass";
      somFiltro.Q.value = 0.6;
      const grave = actx.createBiquadFilter();
      grave.type = "lowshelf";
      grave.frequency.value = 180;
      grave.gain.value = 7;
      somEsc.connect(satura);
      satura.connect(grave);
      grave.connect(somFiltro);
      // admissão: o ronco de aspiração, que só aparece de borboleta aberta
      somAdm = actx.createGain();
      const fAdm = actx.createBiquadFilter();
      fAdm.type = "bandpass";
      fAdm.frequency.value = 420;
      fAdm.Q.value = 0.5;
      sep.connect(fAdm, 1);
      fAdm.connect(somAdm);
      somVol = actx.createGain();
      somVol.gain.value = 0;
      const limite = actx.createDynamicsCompressor();
      somFiltro.connect(somVol);
      somAdm.connect(somVol);
      somVol.connect(limite);
      limite.connect(actx.destination);
    }
    await actx.resume();
    somLigado = true;
    temposEnviados = "";
    refazEco();
  } catch (erro) {
    somLigado = false;
    if (ui.som) ui.som.html("som indisponível neste navegador");
  }
}

function desligaSom() {
  somLigado = false;
  if (actx) actx.suspend();
}

// a resposta do coletor e do silencioso, feita por código: um estalo de ruído que morre rápido,
// mais dois ou três modos graves cuja altura depende do volume do coletor
function refazEco() {
  if (!actx || !somEco) return;
  const sr = actx.sampleRate, n = Math.floor(sr * 0.3);
  const buf = actx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const f0 = 95 * Math.pow(6 / cfg.coletor, 1 / 3), aperto = limita(45 / cfg.saida, 0.5, 2.5);
  let lp = 0, soma = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    lp += (Math.random() * 2 - 1 - lp) * 0.22;
    d[i] = lp * Math.exp(-t / 0.022) * 1.4 +
      (Math.sin(2 * Math.PI * f0 * t) * 0.9 + Math.sin(2 * Math.PI * f0 * 2.07 * t + 1) * 0.5 +
        Math.sin(2 * Math.PI * f0 * 3.4 * t + 2) * 0.3) * Math.exp(-t / (0.035 * aperto)) * 0.5;
    soma += d[i] * d[i];
  }
  const g = 1 / Math.sqrt(soma);
  for (let i = 0; i < n; i++) d[i] *= g * 6;
  somEco.normalize = false;
  somEco.buffer = buf;
}

function afinaSom() {
  if (!actx || !somLigado || !somNo) return;
  const t = actx.currentTime, N = cil.length;
  const vivo = din.rpm > 60;
  somNo.parameters.get("rpm").setTargetAtTime(Math.max(din.rpm, 1), t, 0.02);
  const chave = cil.map((c) => Math.round(c.t)).join(",");
  if (chave !== temposEnviados) {
    temposEnviados = chave;
    somNo.port.postMessage({ ts: cil.map((c) => c.t) });
  }
  if (quadro % 2 === 0) {
    // as tabelas vão em "enchimentos por ciclo": o volume segue a carga, não o giro
    const te = new Float32Array(720), ti = new Float32Array(720);
    if (vivo) {
      const k = 120 / (din.rpm * P_ATM / (RG * T_ATM) * G.VD) / Math.sqrt(N);
      for (let a = 0; a < 720; a++) { te[a] = sol.FE[a] * k; ti[a] = sol.FI[a] * k; }
    }
    somNo.port.postMessage({ te, ti, ruido: cfg.ruido / 100, irreg: limita(cfg.irreg + sol.xr, 0, 1) }, [te.buffer, ti.buffer]);
  }
  const borb = Math.max(cfg.borb / 100, din.pedal, cfg.modo === "varredura" ? 1 : 0);
  const carga = limita(sol.ve, 0, 1.2);
  somFiltro.frequency.setTargetAtTime(700 + 2600 * carga + 0.12 * din.rpm, t, 0.05);
  somEsc.gain.setTargetAtTime(0.5 / Math.pow(Math.max(carga, 0.06), 0.45), t, 0.05);
  somAdm.gain.setTargetAtTime(0.35 * borb * borb, t, 0.05);
  somVol.gain.setTargetAtTime(vivo ? cfg.volume / 100 * 0.5 : 0, t, 0.05);
}

// ---------- menu ----------
function formata(v) {
  return String(Math.round(v * 100) / 100);
}

// uma linha do menu: rótulo, slider e o valor, que também é um campo — clicar nele deixa digitar por cima
function linha(pai, rotulo, min, max, obj, chave, passoS, unid, aoMudar, dica) {
  const l = createDiv().class("lin").parent(pai);
  const r = createSpan(rotulo).class("r").parent(l);
  if (dica) { r.elt.title = dica; l.elt.title = dica; }
  const s = createSlider(min, max, obj[chave], passoS).parent(l);
  const v = createInput(formata(obj[chave])).class("v").parent(l);
  createSpan(unid || "").class("u").parent(l);
  s.input(() => {
    obj[chave] = Number(s.value());
    v.value(formata(obj[chave]));
    curvaVelha = true;
    if (aoMudar) aoMudar();
  });
  v.changed(() => {
    const x = parseFloat(String(v.value()).replace(",", "."));
    if (isFinite(x)) {
      const y = limita(x, min > 0 ? min / 4 : min * 4, max > 0 ? max * 4 : max / 4);
      if (y < Number(s.elt.min)) s.elt.min = y;
      if (y > Number(s.elt.max)) s.elt.max = y;
      s.value(y);
      obj[chave] = y;
      curvaVelha = true;
      if (aoMudar) aoMudar();
    }
    v.value(formata(obj[chave]));
    v.elt.blur();
  });
  v.elt.addEventListener("focus", () => v.elt.select());
  s.sinc = () => { s.value(obj[chave]); v.value(formata(obj[chave])); };
  ui.linhas.push(s);
  return s;
}

function campo(pai, rotulo, chave, dica) {
  const l = createDiv().class("lin").parent(pai);
  createSpan(rotulo).class("r").parent(l);
  const c = createInput(cfg[chave]).class("t").parent(l);
  c.elt.title = dica;
  c.changed(() => { cfg[chave] = c.value(); reconstruir(); });
  return c;
}

function montaBancos() {
  ui.bancos.html("");
  cfg.bancos.forEach((banco, b) => {
    const t = createDiv().class("lin").parent(ui.bancos);
    createSpan("banco " + LETRAS[b]).class("r tit").parent(t);
    createSpan("").class("esp").parent(t);
    const x = createButton("remover").class("x").parent(t);
    x.elt.disabled = cfg.bancos.length < 2;
    x.mousePressed(() => {
      if (cfg.bancos.length < 2) return;
      cfg.bancos.splice(b, 1);
      montaBancos();
      mudouArq();
    });
    linha(ui.bancos, "cilindros", 1, 8, banco, "n", 1, "", mudouArq);
    linha(ui.bancos, "ângulo", -180, 180, banco, "ang", 1, "°", mudouArq, "inclinação do banco, a partir da vertical");
  });
  ui.mais.elt.disabled = cfg.bancos.length >= 8;
}

function mudouArq() {
  ui.preset.selected("personalizado");
  reconstruir();
}

function montaMenu() {
  createElement("style", `
    html,body{margin:0;overflow:hidden;background:#0d0d11}
    canvas{display:block}
    #menu{position:fixed;left:14px;top:14px;width:306px;box-sizing:border-box;padding:12px;
      max-height:calc(100vh - 28px);overflow:auto;background:rgba(20,21,26,.93);border:1px solid #2a2c35;
      border-radius:8px;color:#c4c8d2;font:11px/1.5 ui-monospace,Menlo,Consolas,monospace;user-select:none}
    #menu h1{font-size:12px;margin:0 0 8px;color:#f0b040;font-weight:600;letter-spacing:.08em}
    #menu .abas{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}
    #menu .abas button{padding:2px 7px}
    #menu .abas button.on{background:#f0b040;border-color:#f0b040;color:#16171c}
    #menu .pag{min-height:150px}
    #menu .lin{display:flex;align-items:center;gap:6px;margin:4px 0}
    #menu .r{flex:0 0 78px;color:#8a90a0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #menu .tit{color:#f0b040}
    #menu .esp{flex:1}
    #menu .v{flex:0 0 46px;width:46px;box-sizing:border-box;text-align:right;font:inherit;color:#e4e6ec;
      background:transparent;border:1px solid transparent;border-radius:3px;padding:0 3px;cursor:text}
    #menu .v:hover{border-color:#383b46}
    #menu .v:focus{border-color:#f0b040;background:#101116;outline:none}
    #menu .u{flex:0 0 26px;color:#666c7c}
    #menu .t{flex:1;min-width:0;font:inherit;color:#e4e6ec;background:#101116;border:1px solid #383b46;border-radius:3px;padding:2px 5px}
    #menu .t:focus{border-color:#f0b040;outline:none}
    #menu input[type=range]{flex:1;min-width:0;margin:0;accent-color:#f0b040}
    #menu .sep{height:1px;background:#2a2c35;margin:9px 0}
    #menu button,#menu select{font:inherit;color:#c4c8d2;background:#262830;border:1px solid #383b46;
      border-radius:4px;padding:3px 8px;cursor:pointer}
    #menu button:hover:not(:disabled){border-color:#f0b040;color:#f0b040}
    #menu button:disabled{opacity:.35;cursor:default}
    #menu select{flex:1;min-width:0}
    #menu .x{padding:0 6px}
    #menu .cheio{width:100%;margin:4px 0}
    #menu .bot{display:flex;gap:4px;margin:6px 0}
    #menu .bot button{flex:1;padding:4px 2px}
    #menu label{display:flex;align-items:center;gap:6px;cursor:pointer;margin:3px 0}
    #menu input[type=checkbox]{accent-color:#f0b040;margin:0}
    #menu .dica{color:#666c7c;margin-top:6px}
    #menu .nome{color:#e4e6ec;margin:6px 0 2px}
  `);
  const m = createDiv().id("menu");
  createElement("h1", "BANCO DE ENSAIO").parent(m);

  const barra = createDiv().class("abas").parent(m);
  const abas = {};
  const mostra = (nome) => {
    for (const k of Object.keys(abas)) {
      abas[k][0].elt.classList.toggle("on", k === nome);
      abas[k][1].elt.style.display = k === nome ? "block" : "none";
    }
  };
  const aba = (nome) => {
    const b = createButton(nome).parent(barra);
    const p = createDiv().class("pag");
    abas[nome] = [b, p];
    b.mousePressed(() => mostra(nome));
    return p;
  };
  const re = () => reconstruir();
  const nada = null;

  // --- motor: a arquitetura ---
  const pm = aba("motor");
  const lp = createDiv().class("lin").parent(pm);
  createSpan("modelo").class("r").parent(lp);
  ui.preset = createSelect().parent(lp);
  for (const k of Object.keys(PRESETS)) ui.preset.option(k);
  ui.preset.option("personalizado");
  ui.preset.changed(() => {
    const p = PRESETS[ui.preset.value()];
    if (!p) return;
    cfg.bancos = p.map((b) => ({ n: b[0], ang: b[1] }));
    cfg.moentes = "";
    cfg.ordem = "";
    ui.moentes.value("");
    ui.ordem.value("");
    montaBancos();
    reconstruir();
  });
  ui.nome = createDiv("").class("nome").parent(pm);
  ui.bancos = createDiv().parent(pm);
  ui.mais = createButton("+ adicionar banco de cilindros").class("cheio").parent(pm);
  ui.mais.mousePressed(() => {
    if (cfg.bancos.length >= 8) return;
    const u = cfg.bancos[cfg.bancos.length - 1];
    cfg.bancos.push({ n: u.n, ang: limita(u.ang + 60, -180, 180) });
    montaBancos();
    mudouArq();
  });
  ui.moentes = campo(pm, "moentes", "moentes", "ângulo de cada moente do virabrequim, em graus, separados por vírgula; vazio = automático");
  ui.ordem = campo(pm, "ordem", "ordem", "ordem de ignição, por exemplo A1-B1-A2-B2; vazio = automática");

  // --- cilindro ---
  const pc = aba("cilindro");
  linha(pc, "diâmetro", 40, 110, cfg, "bore", 0.5, "mm", re);
  linha(pc, "curso", 30, 110, cfg, "curso", 0.5, "mm", re);
  linha(pc, "biela", 60, 220, cfg, "biela", 0.5, "mm", re, "comprimento entre centros");
  linha(pc, "compressão", 7, 15, cfg, "cr", 0.1, ":1", re);
  linha(pc, "alt. pistão", 8, 40, cfg, "ch", 0.5, "mm", re, "altura de compressão: do pino ao topo do pistão");

  // --- comando ---
  const pv = aba("comando");
  linha(pv, "válv. adm.", 1, 3, cfg, "nVA", 1, "", re, "válvulas de admissão por cilindro");
  linha(pv, "válv. esc.", 1, 3, cfg, "nVE", 1, "", re, "válvulas de escape por cilindro");
  linha(pv, "duração adm.", 200, 330, cfg, "durA", 1, "°", re, "graus de manivela com a válvula fora do assento");
  linha(pv, "duração esc.", 200, 330, cfg, "durE", 1, "°", re);
  linha(pv, "levante adm.", 3, 16, cfg, "liftA", 0.1, "mm", re);
  linha(pv, "levante esc.", 3, 16, cfg, "liftE", 0.1, "mm", re);
  linha(pv, "centro adm.", 85, 130, cfg, "centroA", 0.5, "°", re, "centro do ressalto de admissão, em graus depois do PMS; menor = comando adiantado");
  linha(pv, "centro esc.", 85, 130, cfg, "centroE", 0.5, "°", re, "centro do ressalto de escape, em graus antes do PMS; menor = comando atrasado");
  linha(pv, "forma", 0.3, 1.5, cfg, "gama", 0.05, "", re, "menor = ressalto mais cheio, que abre e fecha mais depressa");

  // --- admissão ---
  const pa = aba("admissão");
  linha(pa, "plenum", 0.2, 12, cfg, "plenum", 0.1, "L", nada, "volume entre a borboleta e os dutos");
  linha(pa, "borboleta", 20, 70, cfg, "borbD", 1, "mm", nada, "diâmetro do corpo de borboleta, por cilindro");
  linha(pa, "lenta", 0, 2, cfg, "lenta", 0.01, "%", nada, "fio de ar que passa com a borboleta fechada, em % da abertura total; pouco demais e o motor morre");
  linha(pa, "duto compr.", 80, 800, cfg, "li", 5, "mm", re);
  linha(pa, "duto diâm.", 20, 60, cfg, "di", 0.5, "mm", re);
  linha(pa, "fluxo", 0.2, 0.9, cfg, "fluxoA", 0.01, "", nada, "coeficiente de vazão do pórtico e das válvulas de admissão");

  // --- escape ---
  const pe = aba("escape");
  linha(pe, "primário", 150, 1400, cfg, "le", 5, "mm", re, "comprimento do tubo de cada cilindro até o coletor");
  linha(pe, "diâmetro", 20, 60, cfg, "de", 0.5, "mm", re);
  linha(pe, "fluxo", 0.2, 0.9, cfg, "fluxoE", 0.01, "", nada, "coeficiente de vazão do pórtico e das válvulas de escape");
  linha(pe, "coletor", 1, 30, cfg, "coletor", 0.5, "L", refazEco, "volume do coletor e do silencioso");
  linha(pe, "saída", 15, 90, cfg, "saida", 1, "mm", refazEco, "diâmetro da ponteira: menor segura mais contrapressão");

  // --- ignição e combustível ---
  const pi = aba("ignição");
  linha(pi, "avanço baixa", 0, 40, cfg, "avBaixa", 1, "°", nada, "avanço de ignição a 1.000 rpm");
  linha(pi, "avanço alta", 0, 60, cfg, "avAlta", 1, "°", nada, "avanço de ignição de 8.000 rpm em diante");
  linha(pi, "corte", 3000, 25000, cfg, "corte", 100, "rpm", nada, "limitador de giro: acima disso a ignição é cortada");
  linha(pi, "tempo corte", 10, 500, cfg, "corteMs", 10, "ms", nada, "quanto tempo a ignição fica cortada a cada toque no limitador");
  linha(pi, "mistura", 0.7, 1.3, cfg, "lambda", 0.01, "λ", nada, "1 = estequiométrica; menor = rica");
  linha(pi, "energia", 20, 50, cfg, "energia", 0.5, "MJ", nada, "poder calorífico do combustível, por kg");
  linha(pi, "irregular", 0, 1, cfg, "irreg", 0.05, "", nada, "o quanto a queima varia de um ciclo para o outro (ouve-se no som)");

  // --- massas ---
  const pmz = aba("massas");
  linha(pmz, "pistão", 50, 900, cfg, "mPistao", 10, "g", nada);
  linha(pmz, "biela", 80, 1200, cfg, "mBiela", 10, "g", nada);
  linha(pmz, "virabrequim", 1, 40, cfg, "mVira", 0.5, "kg", nada);
  linha(pmz, "volante", 0.2, 20, cfg, "mVolante", 0.1, "kg", nada, "mais massa: sobe e cai de giro mais devagar");
  linha(pmz, "atrito", 0.3, 3, cfg, "atrito", 0.05, "×", nada);

  // --- vista e som ---
  const ps = aba("vista");
  linha(ps, "câmera lenta", 1, 500, cfg, "lento", 1, "×", nada, "quantas vezes mais devagar que o motor de verdade; 1 = tempo real");
  linha(ps, "volume", 0, 100, cfg, "volume", 1, "%", nada);
  linha(ps, "chiado", 0, 100, cfg, "ruido", 1, "%", nada, "ruído do gás passando, somado aos pulsos");
  ui.corte = createCheckbox(" camisas em corte", cfg.corteVista).parent(ps);
  ui.corte.changed(() => { cfg.corteVista = ui.corte.checked(); reconstruir(); });
  ui.dutos = createCheckbox(" dutos e gás em movimento", cfg.dutos).parent(ps);
  ui.dutos.changed(() => { cfg.dutos = ui.dutos.checked(); reconstruir(); });
  createDiv("arraste para girar · role para aproximar").class("dica").parent(ps);

  for (const k of Object.keys(abas)) abas[k][1].parent(m);

  // --- bancada: sempre à mão ---
  createDiv().class("sep").parent(m);
  ui.acel = linha(m, "acelerador", 0, 100, cfg, "borb", 1, "%", nada, "abertura da borboleta; a barra de espaço pisa fundo");
  const lm = createDiv().class("lin").parent(m);
  createSpan("dinamômetro").class("r").parent(lm);
  ui.modo = createSelect().parent(lm);
  ui.modo.option("livre, sem carga", "livre");
  ui.modo.option("segurar o giro", "segurar");
  ui.modo.changed(() => { if (!din.varrendo) cfg.modo = ui.modo.value(); else ui.modo.selected("segurar"); });
  ui.alvo = linha(m, "giro alvo", 600, 20000, cfg, "alvo", 50, "rpm", nada, "giro que o dinamômetro segura no modo “segurar o giro”");
  const bs = createDiv().class("bot").parent(m);
  createButton("partida").parent(bs).mousePressed(() => {
    cfg.ignicao = true;
    ui.ign.checked(true);
    if (!din.varrendo) { cfg.modo = "livre"; ui.modo.selected("livre"); }
    din.partida = 2;
  });
  ui.varre = createButton("varredura").parent(bs);
  ui.varre.elt.title = "sobe o giro de borboleta toda aberta e traça as curvas de torque e potência";
  ui.varre.mousePressed(() => {
    if (din.varrendo) { din.varrendo = false; cfg.modo = "segurar"; cfg.alvo = Math.round(din.rpm); }
    else { iniciaVarredura(); curvaVelha = false; }
  });
  ui.som = createButton("ligar som").parent(bs);
  ui.som.mousePressed(async () => {
    if (somLigado) desligaSom(); else await ligaSom();
    if (somLigado || actx) ui.som.html(somLigado ? "desligar som" : "ligar som");
  });
  ui.ign = createCheckbox(" ignição ligada", cfg.ignicao).parent(m);
  ui.ign.changed(() => { cfg.ignicao = ui.ign.checked(); });

  mostra("motor");
  montaBancos();
}

function sincroniza() {
  if (ui.modo.value() !== cfg.modo && cfg.modo !== "varredura") ui.modo.selected(cfg.modo);
  ui.varre.html(din.varrendo ? "parar" : "varredura");
  if (Math.abs(Number(ui.alvo.value()) - cfg.alvo) > 60) ui.alvo.sinc();
}

// ---------- p5 ----------
function setup() {
  tela = createCanvas(windowWidth, windowHeight, WEBGL);
  pg = createGraphics(480, 392);
  noStroke();

  const q = new URLSearchParams(location.search);
  const pre = PRESETS[q.get("motor")];
  if (pre) cfg.bancos = pre.map((b) => ({ n: b[0], ang: b[1] }));
  montaMenu();
  if (pre) ui.preset.selected(q.get("motor"));
  reconstruir();
  if (q.get("rpm")) { cfg.modo = "segurar"; cfg.alvo = parseFloat(q.get("rpm")); cfg.borb = 100; ui.acel.sinc(); }

  tela.elt.addEventListener("pointerdown", (e) => {
    arrastando = true;
    ultimoX = e.clientX;
    ultimoY = e.clientY;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });
  window.addEventListener("pointermove", (e) => {
    if (!arrastando) return;
    camAz += (e.clientX - ultimoX) * 0.006;
    camEl = limita(camEl - (e.clientY - ultimoY) * 0.004, -1.5, 1.5);
    ultimoX = e.clientX;
    ultimoY = e.clientY;
  });
  window.addEventListener("pointerup", () => { arrastando = false; });
  window.addEventListener("pointercancel", () => { arrastando = false; });
  tela.elt.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom = limita(zoom * Math.exp(-e.deltaY * 0.0012), 0.4, 6);
  }, { passive: false });

  const digitando = (e) => e.target && e.target.tagName === "INPUT" && e.target.type === "text";
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || digitando(e)) return;
    e.preventDefault();
    din.pedal = 1;
  });
  window.addEventListener("keyup", (e) => { if (e.code === "Space") din.pedal = 0; });
  window.addEventListener("blur", () => { din.pedal = 0; });
}

function draw() {
  background(13, 13, 17);
  quadro++;
  const dt = Math.min(deltaTime, 100) / 1000;

  passo(dt, cil.length);
  const giro = din.rpm * 6 * dt / cfg.lento;
  theta = norm720(theta + giro);
  const anda = din.rpm > 60 ? giro / (6 * din.rpm) : 0;
  afinaSom();
  if (quadro % 10 === 0) sincroniza();

  ambientLight(96, 98, 108);
  directionalLight(238, 234, 226, 0.45, 0.55, -0.5);
  directionalLight(96, 106, 128, -0.6, 0.15, 0.4);
  directionalLight(150, 162, 190, 0.1, -0.45, -0.85);

  const livre = width > 900 ? 320 : 0;
  push();
  translate(livre / 2, -10, 0);
  rotateX(camEl);
  rotateY(camAz);
  scale(Math.min(width - livre, height) * 0.5 / raio * zoom);
  rotateX(PI);
  translate(-centro[0], -centro[1], -centro[2]);
  specularMaterial(210, 214, 224);
  shininess(60);
  fill(120, 126, 140);
  model(geo);
  virabrequim();
  for (const c of cil) cilindro(c, anda);
  pop();

  painel();
  const gl = drawingContext;
  push();
  noLights();
  gl.disable(gl.DEPTH_TEST);
  image(pg, width / 2 - pg.width - 14, height / 2 - pg.height - 14);
  gl.enable(gl.DEPTH_TEST);
  pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
