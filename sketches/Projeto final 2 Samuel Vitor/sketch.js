const cfg = {
  bancos: [{ n: 4, ang: 0 }], moentes: "", ordem: "",
  ciclo: "4T", janelaA: 128, janelaE: 102,
  rotores: 1, larguraRotor: 80, crRotativo: 9.8,
  crDiesel: 17.5, corteDiesel: 6500, injecaoDiesel: 7,
  bore: 67, curso: 42.5, biela: 70.5, cr: 12, ch: 16,
  nVA: 2, nVE: 2, durA: 258, durE: 246, liftA: 8.6, liftE: 7.6, centroA: 104, centroE: 104, gama: 0.65,
  plenum: 1.5, borbD: 36, respostaPedal: 1, lenta: 0.25, li: 300, di: 34, fluxoA: 0.44,
  le: 520, de: 35, fluxoE: 0.44, coletor: 6, saida: 45,
  avBaixa: 12, avAlta: 32, corte: 14500, corteMs: 60, lambda: 0.9, energia: 44, irreg: 0.3,
  mPistao: 160, mBiela: 260, mVira: 6, mVolante: 1.5, atrito: 1,
  modo: "segurar", alvo: 4800, borb: 45, ignicao: true, lento: 40, corteVista: true, dutos: true,
  volume: 58, ruido: 24, volumeAdm: 55, volumeEsc: 85
};

let BORE, CURSO, BIELA, R, AREA, VD, VC;
let IVO, IVC, EVO, EVC;
let doisTempos = false, wankel = false, diesel = false, grausCiclo = 720, janelaA, janelaE;
const WANKEL = { raio: 105, excentricidade: 15, passo: 2 * Math.PI / 3, alinhamento: 90,
  admissao: [550, 842], escape: [188, 520], areaA: 950e-6, areaE: 910e-6 };
let curvaVolumeRotor, areaMinRotor, areaMaxRotor;
let malhaRotor, malhaCarcaca;
let CH, PH, FOLGA, D_TOPO, D_BASE, RPE, RPI;
const RODW = 9, WEB = 7;
const COMANDO = { base: 15, tucho: 35, assentoMola: 6, topoMola: 29, inclinacao: 14 * Math.PI / 180 };
const CORES_VALVULAS = [[106, 196, 255], [255, 155, 96]];
const G = {};

const GAM = 1.35, RG = 287, CV = RG / (GAM - 1), CP = CV + RG;
const P_ATM = 101325, T_ATM = 300, T_ADM = 315, T_PAREDE = 450, P_CART = 1.0e5;
const PRC = Math.pow(2 / (GAM + 1), GAM / (GAM - 1));
const AFR = 14.7, DUR_Q = 52, DENSIDADE_GASOLINA = 0.745;
const REND = 0.87, DENSIDADE_DIESEL = 0.835;

function volta(a, periodo = grausCiclo) { return ((a % periodo) + periodo) % periodo; }
function limita(v, a, b) { return v < a ? a : v > b ? b : v; }

function trocoide(t) {
  const { raio, excentricidade: e } = WANKEL;
  return [raio * Math.cos(t) + e * Math.cos(3 * t), raio * Math.sin(t) + e * Math.sin(3 * t)];
}

function ladoRotor(inicio, meio, fim, n) {
  const pts = [];
  for (let i = 1; i <= n; i++) {
    const u = i / n, v = 1 - u;
    pts.push([
      v * v * inicio[0] + 2 * u * v * meio[0] + u * u * fim[0],
      v * v * inicio[1] + 2 * u * v * meio[1] + u * u * fim[1]
    ]);
  }
  return pts;
}

function contornoCamara(ang, amostras = 34) {
  const t = (ang + WANKEL.alinhamento) * Math.PI / 540;
  const fim = t + WANKEL.passo;
  const cx = WANKEL.excentricidade * Math.cos(3 * t), cy = WANKEL.excentricidade * Math.sin(3 * t);
  const meio = t + WANKEL.passo / 2;
  const controle = [cx + WANKEL.raio * 0.76 * Math.cos(meio), cy + WANKEL.raio * 0.76 * Math.sin(meio)];
  const pts = Array.from({ length: amostras + 1 }, (_, i) => trocoide(t + WANKEL.passo * i / amostras));
  return pts.concat(ladoRotor(pts.at(-1), controle, pts[0], 16));
}

function areaPoligono(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - p[1] * q[0];
  }
  return Math.abs(a) / 2;
}

function preparaVolumeRotor() {
  if (curvaVolumeRotor) return;
  curvaVolumeRotor = Float64Array.from({ length: 1080 }, (_, i) => areaPoligono(contornoCamara(i)));
  areaMinRotor = Math.min(...curvaVolumeRotor);
  areaMaxRotor = Math.max(...curvaVolumeRotor);
}

function derivar() {
  doisTempos = cfg.ciclo === "2T";
  wankel = cfg.ciclo === "WK";
  diesel = cfg.ciclo === "D4";
  grausCiclo = wankel ? 1080 : doisTempos ? 360 : 720;
  BORE = cfg.bore;
  CURSO = cfg.curso;
  R = CURSO / 2;
  BIELA = Math.max(cfg.biela, R * 2.6);
  AREA = Math.PI * BORE * BORE / 4;
  VD = AREA * CURSO;
  VC = VD / ((diesel ? cfg.crDiesel : cfg.cr) - 1);
  if (wankel) {
    preparaVolumeRotor();
    VD = (areaMaxRotor - areaMinRotor) * cfg.larguraRotor;
    VC = VD / (cfg.crRotativo - 1);
    CURSO = 2.6 * WANKEL.excentricidade;
    AREA = VD / CURSO;
  }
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

  const piso = distPistao(180) + CH;
  const criaJanela = (abertura, proporcao, f) => ({
    piso, topo: distPistao(abertura) + CH, largura: BORE * proporcao, f,
    meiaLargura: Math.asin(proporcao)
  });
  janelaA = criaJanela(cfg.janelaA, 0.65, Math.PI);
  janelaE = criaJanela(cfg.janelaE, 0.52, 0);

  G.B = (wankel ? Math.sqrt(4 * AREA / Math.PI) : BORE) / 1000;
  G.A = AREA * 1e-6;
  G.VC = VC * 1e-9;
  G.VD = VD * 1e-9;
  G.dvA = diametroValvula(cfg.nVA, 0.45) / 1000;
  G.dvE = diametroValvula(cfg.nVE, 0.39) / 1000;
  G.Li = cfg.li / 1000;
  G.Le = cfg.le / 1000;
  G.ArI = Math.PI * cfg.di * cfg.di / 4 * 1e-6;
  G.ArE = Math.PI * cfg.de * cfg.de / 4 * 1e-6;
  G.VpI = 0.45 * G.VD;
  G.VpE = 0.35 * G.VD;
  G.zI = (1.2 + 0.02 * cfg.li / cfg.di) / (2 * G.Li);
  G.zE = (1.2 + 0.02 * cfg.le / cfg.de) / (2 * G.Le);
}

function passoValvulas(n) { return BORE * Math.min(0.42, 0.76 / n); }

function diametroValvula(n, proporcao) {
  return Math.min(BORE * proporcao / n ** 0.3, passoValvulas(n) * 0.94);
}

function vol(ang) {
  if (wankel) {
    const a = ang >= 0 && ang < 1080 ? ang : volta(ang, 1080);
    const i = Math.floor(a), j = (i + 1) % 1080;
    const area = curvaVolumeRotor[i] + (curvaVolumeRotor[j] - curvaVolumeRotor[i]) * (a - i);
    return VC + (area - areaMinRotor) * cfg.larguraRotor;
  }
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

function perfil(ang, abre, fecha) {
  const a = volta(ang, 720);
  let u = -1;
  if (a >= abre && a <= fecha) u = (a - abre) / (fecha - abre);
  else if (a + 720 >= abre && a + 720 <= fecha) u = (a + 720 - abre) / (fecha - abre);
  else if (a - 720 >= abre && a - 720 <= fecha) u = (a - 720 - abre) / (fecha - abre);
  return u < 0 ? 0 : Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * u), cfg.gama);
}
function levA(ang) { return cfg.liftA * perfil(ang, IVO, IVC); }
function levE(ang) { return cfg.liftE * perfil(ang, EVO, EVC); }

function aberturaJanela(janela, topoPistao) {
  return limita(janela.topo - topoPistao, 0, janela.topo - janela.piso);
}

function portaRotativa(ang, admissao) {
  const [abre, fecha] = admissao ? WANKEL.admissao : WANKEL.escape;
  const a = volta(ang, 1080);
  const borda = 27;
  const u = limita(Math.min(a - abre, fecha - a) / borda, 0, 1);
  return u * u * (3 - 2 * u);
}

function aberturaCiclo(ang, admissao) {
  if (wankel) return portaRotativa(ang, admissao) * 100;
  if (!doisTempos) return admissao ? levA(ang) : levE(ang);
  const janela = admissao ? janelaA : janelaE;
  return 100 * aberturaJanela(janela, distPistao(ang) + CH) / (janela.topo - janela.piso);
}

function faseCilindro(ang) {
  if (wankel) {
    if (ang < WANKEL.escape[0]) return "expansão";
    if (ang < WANKEL.admissao[0]) return "escape";
    if (ang <= WANKEL.admissao[1]) return "admissão";
    return "compressão";
  }
  if (doisTempos) {
    if (ang < cfg.janelaE) return "expansão";
    if (ang < cfg.janelaA || (ang > 360 - cfg.janelaA && ang < 360 - cfg.janelaE)) return "escape";
    if (ang <= 360 - cfg.janelaA) return "lavagem";
    return "compressão";
  }
  return ["expansão", "escape", "admissão", "compressão"][Math.floor(ang / 180)];
}
function passagem(lev) { return lev > 0.3 ? (lev - 0.3) * 1e-3 : 0; }

function wiebe(u, dur) {
  if (u < 0) return 0;
  if (u >= dur) return 1;
  return (1 - Math.exp(-5 * Math.pow(u / dur, 2.2))) / (1 - Math.exp(-5));
}

function limiteGiro() { return diesel ? cfg.corteDiesel : cfg.corte; }

function avanco(rpmS) {
  if (diesel) return cfg.injecaoDiesel;
  return cfg.avBaixa + (cfg.avAlta - cfg.avBaixa) * limita((rpmS - 1000) / 7000, 0, 1);
}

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
  P: new Float32Array(1080), T: new Float32Array(1080), Tq: new Float32Array(1080),
  FE: new Float32Array(1080), FI: new Float32Array(1080), UE: new Float32Array(1080), UI: new Float32Array(1080),
  PE: new Float32Array(1080), PI: new Float32Array(1080),
  ve: 0, mAr: 0, mEsc: 0, mComb: 0, xr: 0, Tind: 0, pMax: 0, rpm: 0
};

function zeraEstado() {
  est.ok = true;
  est.m = P_ATM * (G.VC + G.VD * 0.02) / (RG * 600);
  est.U = est.m * CV * 600;
  est.mb = est.m;
  est.pI = est.pE = est.pCol = P_ATM;
  est.pPl = (diesel ? 0.93 : 0.4) * P_ATM;
  est.uI = est.uE = 0;
  est.TE = 800;
  est.Q = 0;
  est.ign = grausCiclo - 20;
  est.mbI = 0;
  est.fE = 1;
}

function resolveCiclo(rpmS, queima, carga = 1) {
  if (!est.ok || !(est.m > 0) || !(est.U > 0)) zeraEstado();
  const w = Math.max(rpmS, 80);
  const dt1 = 1 / (6 * w);
  const sub = Math.max(1, Math.ceil(dt1 / 2.5e-5));
  const dt = dt1 / sub, dth = 1 / sub;
  const Sp = 2 * CURSO / 1000 * w / 60;
  const ign = grausCiclo - avanco(w);
  const kParede = 3.26 * Math.pow(G.B, -0.2) * Math.pow(2.28 * Sp + 3, 0.8);
  const areaA = cfg.nVA * Math.PI * G.dvA, areaE = cfg.nVE * Math.PI * G.dvE;
  let mAr = 0, mEsc = 0, mComb = 0, somaT = 0, pMax = 0, xr = sol.xr;

  for (let a = 0; a < grausCiclo; a++) {
    const angMeio = a + 0.5;
    const topoPistao = doisTempos ? distPistao(angMeio) + CH : 0;
    let areaI, areaX;
    if (wankel) {
      areaI = WANKEL.areaA * portaRotativa(angMeio, true);
      areaX = WANKEL.areaE * portaRotativa(angMeio, false);
    } else if (doisTempos) {
      areaI = aberturaJanela(janelaA, topoPistao) * janelaA.largura * 1e-6;
      areaX = aberturaJanela(janelaE, topoPistao) * janelaE.largura * 1e-6;
    } else {
      areaI = Math.min(areaA * passagem(levA(angMeio)), areaA * G.dvA / 4);
      areaX = Math.min(areaE * passagem(levE(angMeio)), areaE * G.dvE / 4);
    }
    const aI = cfg.fluxoA * areaI, aE = cfg.fluxoE * areaX;
    const pFonte = doisTempos ? est.pPl * (1 + 0.60 * (1 - Math.cos(angMeio * Math.PI / 180)) / 2) : est.pPl;

    if (a === Math.floor(ign)) {
      const fresco = Math.max(0, est.m - est.mb);
      xr = est.mb / est.m;
      if (diesel) {
        const Tcompressao = est.U / (est.m * CV);
        est.fq = queima ? limita((Tcompressao - 570) / 130, 0, 1) * limita((0.82 - xr) / 0.27, 0, 1) : 0;
        mComb = queima ? fresco / 14.5 * (0.015 + 0.72 * carga) : 0;
        est.Q = est.fq * 0.91 * 42.7e6 * mComb;
        est.durQ = 30 + 39 * carga + 16 * xr;
      } else {
        const lam = cfg.lambda;
        const rend = REND * Math.max(0.3, 1 - 1.2 * (lam - 0.9) * (lam - 0.9));
        est.fq = queima ? limita((0.78 - xr) / 0.28, 0, 1) : 0;
        mComb = queima ? fresco / (AFR * lam) : 0;
        est.Q = est.fq * rend * cfg.energia * 1e6 * mComb * Math.min(lam, 1);
        est.durQ = (wankel ? 76 : DUR_Q) * (1 + 1.5 * xr) * (0.75 + 0.5 * w / 10000);
      }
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
        const u = volta(th - est.ign);
        dQ = est.Q * (wiebe(u + dth, est.durQ) - wiebe(u, est.durQ));
        if (u < est.durQ && u + dth >= est.durQ) est.mb += (est.m - est.mb) * est.fq;
      }
      const hw = kParede * Math.pow(p / 1000, 0.8) * Math.pow(T, -0.55);
      const qw = hw * (Math.PI * G.B * (V - G.VC) / G.A + 2 * G.A) * (T - T_PAREDE);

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

      const rI = est.pI / (RG * T_ADM);
      est.uI += ((pFonte - est.pI) / (rI * G.Li) - G.zI * est.uI * Math.abs(est.uI)) * dt;
      est.pI += GAM * RG * T_ADM / G.VpI * (rI * G.ArI * est.uI - mi) * dt;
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
        const dVolume = wankel ? (vol(a + 1) - vol(a - 1)) * 90 / Math.PI : AREA * dxdth(a);
        sol.Tq[a] = (p - P_CART) * dVolume * 1e-9;
        sol.FE[a] = rE * G.ArE * est.uE;
        sol.FI[a] = rI * G.ArI * est.uI;
        sol.PE[a] = (est.pE - est.pCol) / P_ATM;
        sol.PI[a] = (pFonte - est.pI) / P_ATM;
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
  sol.mComb = mComb;
  sol.ve = mAr / (P_ATM / (RG * T_ATM) * G.VD);
  sol.xr = xr;
  sol.Tind = somaT / grausCiclo;
  sol.pMax = pMax;
  sol.rpm = w;
}

function atrito(rpmS, nCil) {
  const Sp = 2 * CURSO / 1000 * rpmS / 60;
  const fmep = 0.75e5 + 0.006 * sol.pMax + 0.05e5 * Sp + 0.004e5 * Sp * Sp;
  return cfg.atrito * fmep * G.VD * nCil / (Math.PI * grausCiclo / 180);
}

function respiro(rpmS, nCil, borb, dt) {
  const rev = rpmS * 6 / grausCiclo;
  const lenta = cfg.lenta / 100;
  const aBorb = nCil * Math.PI * cfg.borbD * cfg.borbD / 4 * 1e-6 * 0.82 * (wankel ? 1.15 : 1) *
    (lenta + (1 - lenta) * (1 - Math.cos(borb * Math.PI / 2)));
  const k = Math.max(1e-12, nCil * Math.max(sol.mAr, 0) * rev / est.pPl);
  let lo = 2e3, hi = P_ATM;
  for (let i = 0; i < 28; i++) {
    const p = (lo + hi) / 2;
    if (vazao(aBorb, P_ATM, T_ATM, p) > k * p) lo = p; else hi = p;
  }
  const tau = limita(cfg.plenum / 1000 / (RG * T_ADM * k), 1e-4, 0.4);
  est.pPl += ((lo + hi) / 2 - est.pPl) * (1 - Math.exp(-dt / tau));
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

const din = { rpm: cfg.alvo, pedal: 0, borbAtual: 0, t: 0, corteAte: 0, cortando: false, partida: 0, Tb: 0, curva: [], varrendo: false, pico: null };

const TRANSMISSAO = {
  primaria: 1.85, final: 2.8, roda: 0.30,
  marchas: [0, 2.83, 2.06, 1.63, 1.36, 1.18, 1.04],
  troca: 0.28
};
const veiculo = {
  massa: 250, marcha: 1, velocidade: 0, troca: 0, metros: 0, litros: 0, litrosHora: 0,
  acelerando: false, freando: false, modoBancada: "segurar", pedalBancada: 0, rpmBancada: 0
};

function relacaoNaRoda(marcha) {
  return TRANSMISSAO.marchas[marcha] * TRANSMISSAO.primaria * TRANSMISSAO.final / TRANSMISSAO.roda;
}

function mudaMarcha(delta) {
  if (cfg.modo !== "veiculo") return;
  const marcha = limita(veiculo.marcha + delta, 0, TRANSMISSAO.marchas.length - 1);
  if (marcha === veiculo.marcha || veiculo.velocidade * relacaoNaRoda(marcha) * 30 / Math.PI > limiteGiro() * 1.08) return;
  veiculo.marcha = marcha;
  veiculo.troca = TRANSMISSAO.troca;
  sincronizaVeiculo();
}

function passoVeiculo(dt, nCil, pedal, litrosSegundo, torque) {
  const v = veiculo.velocidade;
  const massa = veiculo.massa, j = inercia(nCil);
  const arrasto = 0.33 * v * v;
  const rolamento = massa * 9.81 * 0.015;
  const freio = veiculo.freando ? massa * 7.5 : 0;
  const livre = Math.max(0, v - (arrasto + rolamento + freio) * dt / massa);
  const omega = Math.max(0, din.rpm * Math.PI / 30 + torque * dt / j);
  const relacao = relacaoNaRoda(veiculo.marcha);
  const rpmRoda = v * relacao * 30 / Math.PI;
  const andando = limita((rpmRoda - 900) / 900, 0, 1);
  const arrancando = limita((din.rpm - (diesel ? 850 : 1100)) / (950 + 600 * pedal), 0, 1) * limita(pedal * 5, 0, 1);
  const acoplamento = Math.max(andando, arrancando) * limita(1 - 2 * veiculo.troca / TRANSMISSAO.troca, 0, 1);
  const capacidade = relacao ? 110 * acoplamento * dt : 0;
  const sincronizar = (omega - livre * relacao) / (1 / j + relacao * relacao / massa);
  const pisoEmbreagem = (diesel ? 1100 + 850 * pedal : 1500 + 1500 * pedal) * Math.PI / 30;
  const limiteTracao = Math.min(capacidade, Math.max(0, (omega - pisoEmbreagem) * j));
  const impulso = limita(sincronizar, -Math.min(capacidade, relacao ? livre * massa / relacao : 0), limiteTracao);

  veiculo.velocidade = Math.max(0, livre + impulso * relacao / massa);
  din.rpm = Math.max(0, omega - impulso / j) * 30 / Math.PI;
  veiculo.troca = Math.max(0, veiculo.troca - dt);
  veiculo.metros += (v + veiculo.velocidade) * 0.5 * dt;
  veiculo.litros += litrosSegundo * dt;
  veiculo.litrosHora = litrosSegundo * 3600;
}

function inercia(nCil) {
  const r = (wankel ? WANKEL.excentricidade : R) / 1000;
  const alternante = wankel ? cfg.rotores * 0.005 : nCil * (cfg.mPistao + 0.5 * cfg.mBiela) / 1000 * r * r * 0.5;
  return 0.5 * cfg.mVolante * 0.09 * 0.09 + 0.5 * cfg.mVira * (r + 0.012) * (r + 0.012) +
    alternante;
}

function iniciaVarredura() {
  din.curva = [];
  din.pico = null;
  din.picoT = null;
  din.varrendo = true;
  din.rpm = 1000;
  cfg.modo = "varredura";
}

function passo(dt, nCil) {
  din.t += dt;
  const varre = cfg.modo === "varredura";
  if (!varre && din.rpm > limiteGiro()) din.corteAte = din.t + cfg.corteMs / 1000;
  din.cortando = din.t < din.corteAte;
  const dirigindo = cfg.modo === "veiculo";
  const pedal = Math.max(cfg.borb / 100, din.pedal, Number(dirigindo && veiculo.acelerando));
  const rpmLenta = diesel ? 1050 : 1450;
  const lenta = dirigindo && cfg.ignicao
    ? limita((diesel ? 0.19 : 0.05) + (rpmLenta - din.rpm) * (diesel ? 0.00033 : 0.00012), 0, 0.36) : 0;
  const freioMotor = dirigindo && pedal < 0.01 && veiculo.marcha > 0 && veiculo.troca === 0 &&
    veiculo.velocidade * relacaoNaRoda(veiculo.marcha) * 30 / Math.PI > 2800;
  const trocandoMarcha = dirigindo && veiculo.troca > 0;
  const corteNaTroca = trocandoMarcha && din.rpm > (diesel ? 1700 : 2600) && veiculo.velocidade > 2;
  const queima = cfg.ignicao && !din.cortando && !freioMotor && !corteNaTroca;
  const solicitaBorb = trocandoMarcha ? 0 : Math.pow(pedal, cfg.respostaPedal);
  const alvoBorb = varre ? 1 : Math.max(lenta, solicitaBorb);
  din.borbAtual += (alvoBorb - din.borbAtual) * (1 - Math.exp(-dt / 0.15));

  if (din.rpm > 60) {
    resolveCiclo(din.rpm, queima, din.borbAtual);
    respiro(din.rpm, nCil, diesel ? 1 : din.borbAtual, dt);
    din.Tb = nCil * sol.Tind - atrito(din.rpm, nCil);
  } else {
    din.Tb = din.rpm > 0 ? -atrito(60, nCil) : 0;
    est.pPl += (P_ATM - est.pPl) * 0.1;
  }

  if (dirigindo) {
    const litrosSegundo = queima && din.rpm > 60
      ? sol.mComb * nCil * din.rpm * 6 / (grausCiclo * (diesel ? DENSIDADE_DIESEL : DENSIDADE_GASOLINA)) : 0;
    const rpmPartida = diesel ? 1550 : 850;
    const motorPartida = din.partida > 0 ? 45 * Math.max(0, 1 - din.rpm / rpmPartida) : 0;
    din.partida = Math.max(0, din.partida - dt);
    passoVeiculo(dt, nCil, pedal, litrosSegundo, din.Tb + motorPartida);
  } else if (varre) {
    din.rpm += 450 * dt;
    const ult = din.curva.length ? din.curva[din.curva.length - 1].rpm : 900;
    if (din.rpm >= ult + 100) {
      const pt = { rpm: Math.round(din.rpm), T: din.Tb, P: din.Tb * din.rpm * Math.PI / 30 / 735.5 };
      din.curva.push(pt);
      if (!din.pico || pt.P > din.pico.P) din.pico = pt;
      if (!din.picoT || pt.T > din.picoT.T || din.curva.length === 1) din.picoT = pt;
    }
    if (din.pico && din.rpm > 2500 && (din.Tb <= 0 || din.rpm > (diesel ? cfg.corteDiesel : 30000) || (din.rpm > din.pico.rpm * 1.25 && din.Tb * din.rpm < 0.75 * din.pico.T * din.pico.rpm))) {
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

let theta = 0, pausado = false, cilindroFoco = "A1", painelVisivel = true;
let camAz = 3.52, camEl = 0.10, zoom = 1;
let arrastando = false, ultimoX = 0, ultimoY = 0;
let pg, geo = null, tela;
let inspecaoComando = false;
const vistaComando = { az: 3.72, el: 0.23, zoom: 1 };
const vistaRotativa = { az: 0.21, el: 0.19, zoom: 1 };
let molasGeometria, camisaDetalhe, ressaltoA, ressaltoE, chaveRessaltos = "";
let cil = [], nFil = 4, fi = [], entre = 80, pinLen = 11;
let centro = [0, 0, 0], raio = 300, avisoOrdem = "";
let fundoP = 80e5, quadro = 0, curvaVelha = false;
const ui = {};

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

function menorIntervalo(ts) {
  if (ts.length < 2) return 720;
  const o = ts.slice().sort((a, b) => a - b);
  let m = o[0] + 720 - o[o.length - 1];
  for (let i = 1; i < o.length; i++) m = Math.min(m, o[i] - o[i - 1]);
  return m;
}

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

function atualizaCilindroFoco() {
  if (!ui.cilindro) return;
  ui.cilindro.html("");
  for (const c of cil) ui.cilindro.option(c.nome);
  if (!cil.some((c) => c.nome === cilindroFoco)) cilindroFoco = cil[0].nome;
  ui.cilindro.selected(cilindroFoco);
}

function reconstruir() {
  derivar();
  curvaVelha = true;
  if (wankel) {
    cil = Array.from({ length: cfg.rotores * 3 }, (_, i) => {
      const rotor = Math.floor(i / 3), face = i % 3;
      return { rotor, face, t: volta(rotor * 180 - face * 360),
        nome: "R" + (rotor + 1) + "-" + LETRAS[face], cor: hsv(34 + 290 * i / (cfg.rotores * 3), 0.62, 1) };
    });
    if (geo) { freeGeometry(geo); geo = null; }
    preparaVistaRotativa();
    atualizaCilindroFoco();
    refazEco();
    return;
  }
  const nb = cfg.bancos.length;
  nFil = Math.max(...cfg.bancos.map((b) => b.n));
  pinLen = nb * RODW + 2;
  entre = Math.max(BORE + 10, pinLen + 2 * WEB + 12);

  const tfAuto = [];
  ORDENS[nFil].forEach((c, k) => { tfAuto[c - 1] = k * grausCiclo / nFil; });
  const fiAuto = tfAuto.map((t) => volta(-t, 360));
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
    const base = (j) => (moentesProprios ? bg - fi[j] : tfAuto[j] + bg);
    let voltas = filas.map(() => 0);
    if (!doisTempos && !moentesProprios && b > 0) {
      const g0 = menorIntervalo(tempos.concat(filas.map((j) => volta(base(j)))));
      const g1 = menorIntervalo(tempos.concat(filas.map((j) => volta(base(j) + 360))));
      if (g1 > g0 + 1e-6) voltas = filas.map(() => 360);
    } else if (!doisTempos && moentesProprios) {
      const meus = [];
      filas.forEach((j, i) => {
        const g0 = menorIntervalo(tempos.concat(meus, [volta(base(j))]));
        const g1 = menorIntervalo(tempos.concat(meus, [volta(base(j) + 360)]));
        if (g1 > g0 + 1e-6) voltas[i] = 360;
        meus.push(volta(base(j) + voltas[i]));
      });
    }
    const beta = bg * Math.PI / 180;
    const d = [0, Math.cos(beta), Math.sin(beta)];
    const lado = radial ? 1 : (bg < -0.5 ? -1 : 1);
    const o = [0, -Math.sin(beta) * lado, Math.cos(beta) * lado];
    filas.forEach((j, i) => {
      const t = volta(base(j) + voltas[i]);
      tempos.push(t);
      const x = (j - (nFil - 1) / 2) * entre + (b - (nb - 1) / 2) * RODW;
      const bocaEsc = som([x, 0, 0], d, doisTempos ? (janelaE.piso + janelaE.topo) / 2 : D_TOPO + 9);
      const bocaAdm = doisTempos ? som([x, 0, 0], d, (janelaA.piso + janelaA.topo) / 2) : bocaEsc;
      const esc = caminho(som(bocaEsc, o, BORE / 2 + 5), unit(som(o, d, 0.55)),
        RPE * 3.2 + j * (2 * RPE + 5), [-1, 0, 0], cfg.le);
      let sobe = som([0, 0.6, 0], d, 0.8);
      if (Math.hypot(...sobe) < 0.2) sobe = d;
      const adm = caminho(som(bocaAdm, o, -(BORE / 2 + 5)), unit(som(som([0, 0, 0], o, -1), d, 0.5)),
        RPI * 2.2, unit(sobe), cfg.li);
      cil.push({ b, j, x, bg, beta, lado, d, t, esc, adm, xe: 0, xi: 0, nome: LETRAS[b] + (j + 1) });
    });
  });

  avisoOrdem = "";
  const nomes = String(cfg.ordem).toUpperCase().match(/[A-H][1-8]/g) || [];
  if (nomes.length && !doisTempos) {
    const lista = nomes.map((n) => cil.find((c) => c.nome === n));
    if (nomes.length !== cil.length || lista.some((c) => !c) || new Set(nomes).size !== nomes.length) {
      avisoOrdem = "ordem ignorada: liste cada cilindro uma vez";
    } else {
      let anterior = -1;
      const fases = lista.map((c) => {
        let fase = volta(c.bg - fi[c.j], 360);
        while (fase <= anterior) fase += 360;
        anterior = fase;
        return fase;
      });
      if (fases.at(-1) - fases[0] >= 720) avisoOrdem = "essa ordem não cabe em 720° com esses moentes";
      else lista.forEach((c, i) => { c.t = volta(fases[i]); });
    }
  }
  const porTempo = cil.slice().sort((p, q) => p.t - q.t);
  porTempo.forEach((c, i) => { c.cor = hsv(40 + 320 * i / porTempo.length, 0.58, 1); });
  if (ui.moentes) {
    ui.ordem.elt.disabled = doisTempos;
    ui.moentes.elt.placeholder = fiAuto.map((v) => Math.round(v)).join(", ");
    ui.ordem.elt.placeholder = porTempo.map((c) => c.nome).join("-");
    ui.nome.html(nomeConfig() + (avisoOrdem ? " · " + avisoOrdem : ""));
  }

  atualizaCilindroFoco();

  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  const junta = (p) => { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } };
  const meioX = nFil * entre / 2 + 16;
  junta([-meioX, -40, -40]); junta([meioX, 40, 40]);
  for (const c of cil) junta(som([c.x, 0, 0], c.d, D_TOPO + (doisTempos ? 24 : 78)));
  const c0 = [0, 1, 2].map((k) => (mn[k] + mx[k]) / 2);
  const r0 = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2;
  for (const c of cfg.dutos ? cil : []) {
    for (const p of c.esc.pts) junta(p);
    for (const p of c.adm.pts) junta(p);
  }
  const r1 = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2;
  centro = [0, 1, 2].map((k) => c0[k] + 0.28 * ((mn[k] + mx[k]) / 2 - c0[k]));
  raio = r0 + 0.26 * (r1 - r0);

  if (geo) freeGeometry(geo);
  geo = buildGeometry(fixos);
  if (!doisTempos) preparaComando();
  refazEco();
}

function nv(p, n) { normal(n[0], n[1], n[2]); vertex(p[0], p[1], p[2]); }

function camisa(ri, ro, y0, y1, abertura, segs) {
  const f0 = abertura / 2, f1 = TWO_PI - abertura / 2;
  const P = (r, f, y) => [r * Math.sin(f), y, r * Math.cos(f)];
  const N = (f, s) => [s * Math.sin(f), 0, s * Math.cos(f)];
  const limites = Array.from({ length: segs + 1 }, (_, i) => f0 + (f1 - f0) * i / segs);
  const janelas = doisTempos ? [janelaA, janelaE] : [];
  for (const janela of janelas) {
    for (const borda of [janela.f - janela.meiaLargura, janela.f + janela.meiaLargura]) {
      const f = volta(borda, TWO_PI);
      if (f > f0 && f < f1) limites.push(f);
    }
  }
  limites.sort((a, b) => a - b);
  beginShape(TRIANGLES);
  for (let k = 1; k < limites.length; k++) {
    const a = limites[k - 1], b = limites[k];
    const meio = (a + b) / 2;
    const janela = janelas.find((j) => Math.acos(Math.cos(meio - j.f)) < j.meiaLargura);
    const faixas = janela ? [[y0, janela.piso], [janela.topo, y1]] : [[y0, y1]];
    for (const [baixo, alto] of faixas) {
      for (const [r, s] of [[ro, 1], [ri, -1]]) {
        nv(P(r, a, baixo), N(a, s)); nv(P(r, b, baixo), N(b, s)); nv(P(r, b, alto), N(b, s));
        nv(P(r, a, baixo), N(a, s)); nv(P(r, b, alto), N(b, s)); nv(P(r, a, alto), N(a, s));
      }
      for (const [y, s] of [[alto, 1], [baixo, -1]]) {
        const n = [0, s, 0];
        nv(P(ri, a, y), n); nv(P(ro, a, y), n); nv(P(ro, b, y), n);
        nv(P(ri, a, y), n); nv(P(ro, b, y), n); nv(P(ri, b, y), n);
      }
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

function pontosRotorLocal() {
  const pts = [];
  const ponto = (ang, r) => [r * Math.cos(ang), r * Math.sin(ang)];
  for (let f = 0; f < 3; f++) {
    const a = f * WANKEL.passo;
    const inicio = ponto(a, WANKEL.raio), fim = ponto(a + WANKEL.passo, WANKEL.raio);
    const meio = ponto(a + WANKEL.passo / 2, WANKEL.raio * 0.76);
    pts.push(inicio, ...ladoRotor(inicio, meio, fim, 16).slice(0, -1));
  }
  return pts;
}

function preparaVistaRotativa() {
  if (malhaRotor) return;
  const contorno = pontosRotorLocal();
  malhaRotor = buildGeometry(() => {
    beginShape(TRIANGLES);
    for (let i = 0; i < contorno.length; i++) {
      const a = contorno[i], b = contorno[(i + 1) % contorno.length];
      const p = [a[0], -a[1], 9], q = [b[0], -b[1], 9];
      const u = [a[0], -a[1], -8], v = [b[0], -b[1], -8];
      const lateral = unit([b[1] - a[1], b[0] - a[0], 0]);
      nv([0, 0, 9], [0, 0, 1]); nv(q, [0, 0, 1]); nv(p, [0, 0, 1]);
      nv([0, 0, -8], [0, 0, -1]); nv(u, [0, 0, -1]); nv(v, [0, 0, -1]);
      nv(p, lateral); nv(q, lateral); nv(v, lateral);
      nv(p, lateral); nv(v, lateral); nv(u, lateral);
    }
    endShape();
  });
  malhaCarcaca = buildGeometry(() => {
    const n = 108;
    const borda = (i, externo, z) => {
      const [x, y] = trocoide(2 * Math.PI * i / n);
      const k = externo ? 1.13 : 1;
      return [x * k, -y * k, z];
    };
    beginShape(TRIANGLES);
    for (let i = 0; i < n; i++) {
      const j = i + 1;
      const a = borda(i, false, 14), b = borda(j, false, 14);
      const c = borda(j, true, 14), d = borda(i, true, 14);
      const e = borda(i, false, -22), f = borda(j, false, -22);
      const g = borda(j, true, -22), h = borda(i, true, -22);
      const interno = unit([a[1] - b[1], b[0] - a[0], 0]);
      const externo = unit([-interno[0], -interno[1], 0]);
      for (const [face, normalFace] of [
        [[a, b, c, d], [0, 0, 1]], [[e, h, g, f], [0, 0, -1]],
        [[a, e, f, b], interno], [[d, c, g, h], externo]
      ]) {
        nv(face[0], normalFace); nv(face[1], normalFace); nv(face[2], normalFace);
        nv(face[0], normalFace); nv(face[2], normalFace); nv(face[3], normalFace);
      }
    }
    endShape();
  });
}

function cuboRotativo(x, y, z, r, altura, cor) {
  push();
  translate(x, y, z);
  rotateX(HALF_PI);
  mat(cor, [186, 199, 218], 70);
  cylinder(r, altura, 24, 1);
  pop();
}

function portaNaVista(camaras, admissao) {
  const [abre, fecha] = admissao ? WANKEL.admissao : WANKEL.escape;
  const meio = ((abre + fecha) / 2 + WANKEL.alinhamento) * Math.PI / 540 + WANKEL.passo / 2;
  const [x, y] = trocoide(meio);
  const abertura = Math.max(...camaras.map((c) => portaRotativa(volta(theta - c.t), admissao)));
  const cor = CORES_VALVULAS[admissao ? 0 : 1];
  cuboRotativo(x * 1.065, -y * 1.065, 16, 9, 6, [30, 34, 45]);
  push();
  translate(x * 1.065, -y * 1.065, 20);
  rotateX(HALF_PI);
  brasa(...cor.map((v) => v * (0.26 + 0.74 * abertura)));
  cylinder(5.7, 3.5, 22, 1);
  pop();
}

function mostraRotativo() {
  for (let id = 0; id < cfg.rotores; id++) {
    push();
    translate((id - (cfg.rotores - 1) / 2) * 283, 0, id * -8);
    const camaras = cil.filter((c) => c.rotor === id);
    const eixo = theta - id * 180 + WANKEL.alinhamento, t = eixo * Math.PI / 540;
    const cx = WANKEL.excentricidade * Math.cos(3 * t), cy = WANKEL.excentricidade * Math.sin(3 * t);
    if (cfg.corteVista) {
      for (const c of camaras) {
        const fase = volta(theta - c.t);
        const pressao = din.rpm > 60 ? sol.P[Math.floor(fase)] / 1e5 : 0;
        const placa = c === cilindroEmFoco() ? 0.87 : 0.50;
        brasa(...c.cor.map((v) => v * placa * (0.46 + 0.54 * limita(pressao / 21, 0, 1))));
        beginShape();
        for (const [x, y] of contornoCamara(fase, 25)) vertex(x, -y, -6);
        endShape(CLOSE);
      }
      cuboRotativo(0, 0, -1, 23, 9, [58, 65, 82]);
      push();
      translate(cx, -cy, 0);
      rotateZ(-t);
      mat([120, 133, 150], [228, 237, 245], 70);
      model(malhaRotor);
      for (let i = 0; i < 3; i++) {
        const a = i * WANKEL.passo;
        push();
        translate((WANKEL.raio - 2) * Math.cos(a), -(WANKEL.raio - 2) * Math.sin(a), 9.6);
        rotateZ(-a);
        mat([197, 202, 210], [246, 247, 250], 55);
        box(4, 9, 3);
        pop();
      }
      pop();
      cuboRotativo(cx, -cy, 12, 22, 7, [152, 160, 179]);
      cuboRotativo(0, 0, 17, 12, 10, [210, 217, 226]);
      push();
      translate(cx, -cy, 18);
      rotateZ(-eixo * Math.PI / 180);
      mat([234, 179, 85], [244, 226, 185], 48);
      box(30, 5, 5);
      pop();
    } else {
      mat([62, 71, 91], [138, 150, 165], 55);
      beginShape();
      normal(0, 0, 1);
      for (let k = 0; k < 108; k++) {
        const [x, y] = trocoide(k * Math.PI / 54);
        vertex(x, -y, 12);
      }
      endShape(CLOSE);
      cuboRotativo(0, 0, 18, 13, 13, [180, 190, 208]);
    }
    mat([90, 102, 124], [210, 224, 238], 60);
    model(malhaCarcaca);
    if (cfg.dutos) {
      portaNaVista(camaras, true);
      portaNaVista(camaras, false);
    }
    pop();
  }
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
    fill(69, 75, 89);
    translate(0, D_TOPO + 4, 0);
    box(BORE + 7, 8, BORE + 12);
    pop();

    if (!cfg.dutos) continue;
    fill(168, 150, 132);
    varre(c.esc.pts, RPE, lados);
    const m = c.adm.pts.length;
    fill(110, 132, 160);
    varre(c.adm.pts, c.adm.pts.map((p, i) => RPI * (i === m - 1 ? 1.55 : i === m - 2 && m > 9 ? 1.12 : 1)), lados);
  }
}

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

function perfilRessalto(centroLobo, levante) {
  const raio = COMANDO.base + Math.max(cfg.liftA, cfg.liftE) + 1;
  let pontos = [[-raio, -raio], [raio, -raio], [raio, raio], [-raio, raio]];
  for (let i = 0; i < 112; i++) {
    const a = 2 * Math.PI * i / 112;
    const ny = -Math.cos(a), nz = Math.sin(a);
    const altura = COMANDO.base + levante(centroLobo + 720 * i / 112);
    const face = [];
    for (let j = 0; j < pontos.length; j++) {
      const p = pontos[j], q = pontos[(j + 1) % pontos.length];
      const dp = p[0] * ny + p[1] * nz - altura, dq = q[0] * ny + q[1] * nz - altura;
      if (dp <= 0) face.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        const t = dp / (dp - dq);
        face.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    pontos = face;
  }
  return pontos;
}

function malhaRessalto(contorno) {
  beginShape(TRIANGLES);
  for (let k = 0; k < contorno.length; k++) {
    const [py, pz] = contorno[k], [qy, qz] = contorno[(k + 1) % contorno.length];
    const a = [-3.5, py, pz], b = [-3.5, qy, qz], c = [3.5, qy, qz], d = [3.5, py, pz];
    const n = unit([0, qz - pz, py - qy]);
    nv(a, n); nv(b, n); nv(c, n);
    nv(a, n); nv(c, n); nv(d, n);
    for (const [x, pontos] of [[-3.5, [b, a]], [3.5, [d, c]]]) {
      const face = [Math.sign(x), 0, 0];
      nv([x, 0, 0], face); nv(pontos[0], face); nv(pontos[1], face);
    }
  }
  endShape();
}

function preparaComando() {
  if (camisaDetalhe) freeGeometry(camisaDetalhe);
  camisaDetalhe = buildGeometry(() => camisa(BORE / 2, BORE / 2 + 2.4, -CURSO - 9, 0, 3.75, 28));
  if (!molasGeometria) {
    const pts = Array.from({ length: 61 }, (_, i) => {
      const a = i * 10 * Math.PI / 60;
      return [6 * Math.cos(a), 22 * i / 60, 6 * Math.sin(a)];
    });
    molasGeometria = buildGeometry(() => varre(pts, 0.75, 5));
  }
  const chave = [cfg.durA, cfg.durE, cfg.liftA, cfg.liftE, cfg.gama].join(",");
  if (chave === chaveRessaltos) return;
  chaveRessaltos = chave;
  if (ressaltoA) { freeGeometry(ressaltoA); freeGeometry(ressaltoE); }
  ressaltoA = buildGeometry(() => malhaRessalto(perfilRessalto(360 + cfg.centroA, levA)));
  ressaltoE = buildGeometry(() => malhaRessalto(perfilRessalto(360 - cfg.centroE, levE)));
}

function valvula(x, d, levante, cor, molas) {
  const r = d / 2, rs = r * 0.50, tuchoY = COMANDO.tucho - levante;
  push();
  translate(x, 0, 0);
  mat([114, 122, 137], [232, 237, 250], 72);
  push();
  translate(0, 0.55, 0);
  rotateX(HALF_PI);
  torus(r * 0.94, r * 0.075, 14, 6);
  pop();

  if (molas) {
    push();
    translate(0, COMANDO.assentoMola, 0);
    scale(rs / 6, (COMANDO.topoMola - COMANDO.assentoMola - levante) / 22, rs / 6);
    mat([179, 184, 195], [248, 250, 255], 52);
    model(molasGeometria);
    pop();
  }

  push();
  translate(0, -levante, 0);
  mat(cor, [205, 215, 230], 60);
  translate(0, 1, 0);
  cylinder(r * 0.92, 2, 18, 1);
  translate(0, 1.8, 0);
  cylinder(r * 0.65, 2, 14, 1);
  pop();

  mat([204, 210, 220], [244, 248, 255], 72);
  push();
  translate(0, tuchoY / 2 - levante / 2, 0);
  cylinder(Math.max(1.45, d * 0.087), COMANDO.tucho, 9, 1);
  pop();
  push();
  translate(0, tuchoY - 2.9, 0);
  mat([118, 126, 145], [220, 230, 248], 58);
  cylinder(rs * 1.19, 5.8, 12, 1);
  pop();
  pop();
}

function cabecote(c, fase, detalhe) {
  const molas = detalhe || cil.length <= 8 || c.nome === cilindroFoco;
  const config = [
    [false, cfg.nVA, G.dvA * 1000, levA(fase), 360 + cfg.centroA, ressaltoA],
    [true, cfg.nVE, G.dvE * 1000, levE(fase), 360 - cfg.centroE, ressaltoE]
  ];
  push();
  translate(0, D_TOPO, 0);
  for (const [escape, n, d, l, centroLobo, ressalto] of config) {
    const sinal = (escape ? 1 : -1) * c.lado;
    const cor = CORES_VALVULAS[Number(escape)];
    const eixoY = COMANDO.tucho + COMANDO.base;
    push();
    translate(0, 0, sinal * BORE * 0.217);
    rotateX(sinal * COMANDO.inclinacao);
    if (detalhe) {
      push();
      translate(0, eixoY, 0);
      rotateZ(HALF_PI);
      mat([115, 128, 150], [225, 235, 255], 70);
      cylinder(4.8, BORE * 1.14, 16, 1);
      pop();
    }

    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * passoValvulas(n);
      valvula(x, d, l, cor, molas);
      push();
      translate(x, eixoY, 0);
      rotateX((fase - centroLobo) * Math.PI / 360);
      mat(cor, [190, 212, 240], 55);
      model(ressalto);
      pop();
    }
    pop();
  }
  if (detalhe) {
    push();
    translate(0, 10, 0);
    mat(diesel ? [196, 163, 110] : [231, 235, 239], [242, 245, 255], 45);
    cylinder(3.2, 15, 12, 1);
    translate(0, -9, 0);
    mat([110, 117, 125], [229, 235, 242], 80);
    cylinder(2.2, 4.5, 9, 1);
    pop();
  }
  pop();
}

function eixosComando() {
  mat([107, 116, 135], [230, 236, 248], 80);
  const h = COMANDO.tucho + COMANDO.base;
  const eixoY = D_TOPO + Math.cos(COMANDO.inclinacao) * h;
  const eixoZ = BORE * 0.217 + Math.sin(COMANDO.inclinacao) * h;
  for (let i = 0; i < cfg.bancos.length; i++) {
    const banco = cil.filter((c) => c.b === i);
    const primeiro = banco[0], ultimo = banco.at(-1);
    push();
    rotateX(primeiro.beta);
    translate((primeiro.x + ultimo.x) / 2, eixoY, 0);
    for (const z of [-eixoZ, eixoZ]) {
      push();
      translate(0, 0, z);
      rotateZ(HALF_PI);
      cylinder(4.6, ultimo.x - primeiro.x + BORE * 0.86, 12, 1);
      pop();
    }
    pop();
  }
}

function mostraCabecote() {
  const c = { ...cilindroEmFoco(), lado: 1 };
  const fase = volta(theta - c.t);
  const dp = distPistao(fase);
  push();
  translate(0, D_TOPO, 0);
  mat([94, 102, 124], [180, 194, 218], 32);
  model(camisaDetalhe);
  for (const sinal of [-1, 1]) {
    push();
    translate(sinal * (BORE * 0.5 + 2.4), 3, 0);
    box(4.8, 6, BORE * 0.91);
    pop();
  }
  push();
  translate(0, dp + CH - D_TOPO - 8, 0);
  mat([179, 190, 211], [246, 249, 255], 85);
  cylinder(BORE * 0.48, 16, 30, 1);
  pop();
  pop();
  cabecote(c, fase, true);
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
  const cyc = volta(theta - c.t);
  const k = Math.floor(cyc);
  const a = (theta + fi[c.j] - c.bg) * Math.PI / 180;
  const dp = distPistao(theta + fi[c.j] - c.bg);
  const lA = aberturaCiclo(cyc, true), lE = aberturaCiclo(cyc, false);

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

  const vao = D_TOPO - (dp + CH);
  const g = din.rpm > 60 ? corGas(sol.T[k], lA, lE) : null;
  if (g && vao > 0.5) {
    push();
    brasa(g[0], g[1], g[2]);
    translate(0, dp + CH + vao / 2, 0);
    cylinder(BORE / 2 - 1, vao, det, 1);
    pop();
  }

  if (doisTempos) {
    for (const [janela, sinal, levante, cor] of [
      [janelaA, -1, lA, [94, 180, 252]], [janelaE, 1, lE, [255, 151, 82]]
    ]) {
      const altura = janela.topo - janela.piso, z = sinal * c.lado * (BORE / 2 + 4);
      push();
      translate(0, (janela.topo + janela.piso) / 2, z);
      mat([112, 123, 141], [180, 190, 202], 45);
      for (const borda of [-1, 1]) {
        push();
        translate(borda * janela.largura / 2, 0, 0);
        box(2, altura + 2, 3);
        pop();
        push();
        translate(0, borda * altura / 2, 0);
        box(janela.largura, 2, 3);
        pop();
      }
      if (levante > 1 && din.rpm > 60) {
        const aberto = altura * levante / 100;
        brasa(...cor.map((v) => v * (0.25 + levante / 150)));
        translate(0, (altura - aberto) / 2, 0);
        box(janela.largura - 2, aberto, 2);
      }
      pop();
    }
  } else {
    cabecote(c, cyc, false);
  }

  push();
  brasa(c.cor[0], c.cor[1], c.cor[2]);
  translate(0, D_TOPO + (doisTempos ? 9 : 12), 0);
  box(BORE * (c.nome === cilindroFoco ? 0.75 : 0.4), c.nome === cilindroFoco ? 3 : 2, 5);
  pop();
  pop();

  if (!cfg.dutos || din.rpm < 60) return;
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

function nomeConfig() {
  if (wankel) return cfg.rotores === 1 ? "1 rotor" : cfg.rotores + " rotores";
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

function cilindroEmFoco() {
  return cil.find((c) => c.nome === cilindroFoco) || cil[0];
}

function desenhaVeiculo(x, y, w) {
  pg.noStroke();
  pg.fill(27, 30, 38);
  pg.rect(x, y, w, 95, 6);
  pg.strokeWeight(1);
  pg.stroke(108, 115, 129);
  pg.line(x + 7, y + 72, x + w - 7, y + 72);
  pg.stroke(206, 210, 219);
  const faixa = (veiculo.metros * 14) % 24;
  for (let k = 0; k < w - 14; k += 24) {
    const a = x + 7 + k - faixa;
    if (a + 10 >= x + 7 && a <= x + w - 7) pg.line(Math.max(a, x + 7), y + 81, Math.min(a + 10, x + w - 7), y + 81);
  }
  pg.push();
  pg.translate(x + w / 2, y + 60);
  const giro = veiculo.metros / TRANSMISSAO.roda;
  pg.noFill();
  for (const roda of [-32, 33]) {
    pg.stroke(185, 193, 210);
    pg.strokeWeight(3);
    pg.circle(roda, 0, 21);
    pg.strokeWeight(1);
    pg.circle(roda, 0, 4);
    for (let raio = 0; raio < 3; raio++) {
      const a = giro + raio * Math.PI / 1.5;
      pg.line(roda, 0, roda + Math.cos(a) * 8, Math.sin(a) * 8);
    }
  }
  pg.stroke(106, 196, 255);
  pg.strokeWeight(3);
  pg.line(-32, 0, -10, -14);
  pg.line(-10, -14, 16, -23);
  pg.line(16, -23, 33, 0);
  pg.stroke(239, 176, 64);
  pg.strokeWeight(5);
  pg.line(-24, -17, -9, -17);
  pg.line(-9, -17, 0, -24);
  pg.line(0, -24, 16, -23);
  pg.stroke(205, 212, 224);
  pg.strokeWeight(2);
  pg.line(16, -23, 12, -33);
  pg.line(12, -33, 5, -33);
  pg.noStroke();
  pg.fill(185, 193, 210);
  pg.rect(-9, -12, 16, 13, 2);
  pg.fill(255, 100, 79);
  pg.circle(-25, -17, veiculo.freando ? 6 : 3);
  pg.pop();
}

function painelVeiculo(x, y, w) {
  const km = veiculo.metros / 1000;
  const media = veiculo.metros >= 10 && veiculo.litros >= 0.0001 ? km / veiculo.litros : null;
  const numero = (v, casas) => v.toFixed(casas).replace(".", ",");
  const itens = [
    ["Velocidade", numero(veiculo.velocidade * 3.6, 0), "km/h"],
    ["Marcha", veiculo.marcha ? String(veiculo.marcha) : "N", veiculo.troca > 0 ? "trocando" : ""],
    ["Distância", numero(km, 3), "km"],
    ["Combustível", numero(veiculo.litros, 3), "L"],
    ["Consumo médio", media === null ? "—" : numero(media, 1), "km/L"],
    ["Vazão", numero(veiculo.litrosHora, 1), "L/h"]
  ];
  pg.noStroke();
  pg.textAlign(LEFT, CENTER);
  for (const [i, [rotulo, valor, unidade]] of itens.entries()) {
    const col = i % 3, linha = Math.floor(i / 3);
    const px = x + col * w * 0.225;
    const py = y + linha * 51;
    pg.fill(165, 171, 187);
    pg.textSize(11);
    pg.text(rotulo, px, py + 5);
    pg.fill(...(i < 2 ? [240, 176, 64] : [232, 236, 246]));
    pg.textSize(i < 2 ? 23 : 17);
    pg.text(valor, px, py + 26);
    const larguraValor = pg.textWidth(valor);
    pg.textSize(10);
    pg.fill(165, 171, 187);
    pg.text(unidade, px + larguraValor + 5, py + 28);
  }
  desenhaVeiculo(x + w * 0.68, y, w * 0.32);
  pg.noStroke();
}

function painelComando(x, fim, y, fase) {
  const [azul, laranja] = CORES_VALVULAS;
  const folga = D_TOPO - CH - distPistao(fase) -
    Math.cos(COMANDO.inclinacao) * Math.max(levA(fase), levE(fase));
  const cruzamento = Math.max(0, Math.min(IVC, EVC) - Math.max(IVO, EVO));
  pg.noStroke();
  pg.fill(28, 31, 42);
  pg.rect(x, y, fim - x, 103, 7);
  pg.textAlign(LEFT, CENTER);
  pg.textSize(11);
  pg.fill(...azul);
  pg.text("Admissão: " + IVO + "° abre · " + IVC + "° fecha", x + 10, y + 16);
  pg.fill(...laranja);
  pg.text("Escape:   " + EVO + "° abre · " + EVC + "° fecha", x + 10, y + 37);
  pg.fill(183, 190, 208);
  pg.text("Cruzamento " + cruzamento + "° · comando " + nf(fase / 2, 1, 1) + "° (1:2)", x + 10, y + 59);
  if (folga < 0) pg.fill(255, 102, 85);
  pg.text((folga < 0 ? "Possível contato com o pistão" : "Folga estimada até o pistão " + nf(folga, 1, 1) + " mm"), x + 10, y + 82);
}

function painel() {
  const N = cil.length;
  const W = pg.width, H = pg.height;
  const x0 = 16, x1 = W - 16, y0 = 58, y1 = 148, v0 = 173, v1 = 211;
  const t0 = 234, t1 = 279, d0 = 307, d1 = 411;
  const foco = cilindroEmFoco(), fase = volta(theta - foco.t);
  const cicloLocal = (a, c) => volta(a + foco.t - c.t);
  const [azul, laranja] = CORES_VALVULAS;
  pg.clear();
  pg.noStroke();
  pg.stroke(52, 55, 66);
  pg.fill(20, 21, 26, 247);
  pg.rect(0.5, 0.5, W - 1, H - 1, 8);
  pg.noStroke();

  const cv = din.Tb * din.rpm * Math.PI / 30 / 735.5;
  pg.textFont("monospace");
  pg.textAlign(LEFT, CENTER);
  pg.textSize(13);
  pg.fill(240, 176, 64);
  const motor = wankel ? "Wankel" : diesel ? "Diesel 4T" : doisTempos ? "2 tempos" : "Otto 4T";
  pg.text(motor + "  /  " + nomeConfig(), x0, 17);
  pg.fill(196, 200, 210);
  pg.textAlign(RIGHT, CENTER);
  pg.text(Math.round((wankel ? cfg.rotores : N) * VD / 1000) + " cc", x1, 17);
  pg.textSize(12);
  pg.text(nf(din.Tb, 1, 1) + " N·m   " + nf(cv, 1, 0) + " cv", x1, 36);
  pg.textAlign(LEFT, CENTER);
  if (din.cortando) pg.fill(255, 96, 70);
  pg.text(Math.round(din.rpm) + " rpm" + (din.cortando ? "  CORTE" : din.rpm < 60 ? "  parado" : ""), x0, 36);

  pg.stroke(38, 40, 48);
  pg.strokeWeight(1);
  const px = (a) => x0 + (x1 - x0) * a / grausCiclo;
  for (let k = 0; k <= 4; k++) {
    const x = px(grausCiclo * k / 4);
    pg.line(x, y0, x, t1);
  }
  pg.line(x0, y1, x1, y1);
  pg.line(x0, v1, x1, v1);
  pg.line(x0, t1, x1, t1);
  const vivo = din.rpm > 60;
  fundoP += (Math.max(40e5, sol.pMax * 1.1) - fundoP) * 0.1;
  const dA = N > 16 ? 6 : 3;
  pg.noFill();
  if (vivo) {
    pg.strokeWeight(N > 12 ? 1 : 1.6);
    for (const c of cil) {
      pg.stroke(c.cor[0], c.cor[1], c.cor[2], c === foco ? 255 : 96);
      pg.beginShape();
      for (let a = 0; a <= grausCiclo; a += dA) {
        const p = sol.P[Math.floor(cicloLocal(a, c))];
        pg.vertex(px(a), y1 - (y1 - y0 - 4) * limita(p / fundoP, 0, 1));
      }
      pg.endShape();
    }

    const w = din.rpm * Math.PI / 30, mRec = (cfg.mPistao + cfg.mBiela / 3) / 1000;
    const TI = new Float32Array(120);
    for (let k = 0; !wankel && k < TI.length; k++) {
      const a = k * 3, d1x = dxdth(a) / 1000;
      const d2x = (dxdth(a + 1) - dxdth(a - 1)) / 1000 / (2 * Math.PI / 180);
      TI[k] = -mRec * w * w * d2x * d1x;
    }
    const soma = [];
    const amostras = grausCiclo / 3;
    let pico = 1;
    for (let k = 0; k < amostras; k++) {
      const a = k * 3 + foco.t;
      let s = 0;
      for (const c of cil) {
        s += sol.Tq[Math.floor(volta(a - c.t))];
        if (!wankel) s += TI[Math.round(volta(a + fi[c.j] - c.bg, 360) / 3) % TI.length];
      }
      soma.push(s);
      pico = Math.max(pico, Math.abs(s));
    }
    const ty = (v) => (t0 + t1) / 2 + 5 - (t1 - t0 - 12) / 2 * v / pico;
    pg.stroke(70, 74, 86);
    pg.strokeWeight(1);
    pg.line(x0, ty(0), x1, ty(0));
    pg.stroke(240, 176, 64);
    pg.strokeWeight(1.6);
    pg.beginShape();
    for (let k = 0; k <= amostras; k++) pg.vertex(px(k * 3), ty(soma[k % amostras]));
    pg.endShape();
  }

  const maxAbertura = doisTempos || wankel ? 100 : Math.max(cfg.liftA, cfg.liftE);
  pg.strokeWeight(1.7);
  for (const [admissao, cor] of [[true, azul], [false, laranja]]) {
    pg.stroke(...cor);
    pg.beginShape();
    for (let a = 0; a <= grausCiclo; a += 3) {
      pg.vertex(px(a), v1 - (v1 - v0) * aberturaCiclo(a, admissao) / maxAbertura);
    }
    pg.endShape();
  }
  pg.stroke(255, 255, 255, 110);
  pg.strokeWeight(1);
  pg.line(px(fase), y0, px(fase), t1);
  pg.noStroke();
  pg.textSize(10);
  pg.fill(160, 166, 181);
  for (let k = 0; k <= 4; k++) {
    pg.textAlign(k === 0 ? LEFT : k === 4 ? RIGHT : CENTER, CENTER);
    pg.text(grausCiclo * k / 4 + "°", px(grausCiclo * k / 4), t1 + 10);
  }

  const dirigindo = cfg.modo === "veiculo";
  if (dirigindo) painelVeiculo(x0, d0, x1 - x0);
  else if (inspecaoComando) painelComando(x0, x1, d0, fase);
  else {
    pg.stroke(38, 40, 48);
    pg.line(x0, d1, x1, d1);
    pg.line(x0, d0, x0, d1);
    const rMax = Math.max(8000, limiteGiro() * 1.08, din.curva.length ? din.curva[din.curva.length - 1].rpm : 0, din.rpm);
    let tMax = 20, pMaxc = 20;
    for (const p of din.curva) { tMax = Math.max(tMax, p.T); pMaxc = Math.max(pMaxc, p.P); }
    const dx = (r) => x0 + (x1 - x0) * r / rMax;
    const dT = (v) => d1 - (d1 - d0 - 8) * Math.max(v, 0) / (tMax * 1.08);
    const dP = (v) => d1 - (d1 - d0 - 8) * Math.max(v, 0) / (pMaxc * 1.08);
    pg.stroke(255, 96, 70, 150);
    pg.line(dx(limiteGiro()), d0, dx(limiteGiro()), d1);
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
  }
  pg.textSize(11);
  pg.fill(163, 169, 183);
  pg.textAlign(LEFT, CENTER);
  pg.text((wankel ? "pressão por câmara · pico " : "pressão por cilindro · pico ") + (vivo ? Math.round(sol.pMax / 1e5) : "—") + " bar", x0, y0 - 7);
  pg.textAlign(RIGHT, CENTER);
  pg.fill(...foco.cor);
  pg.text(foco.nome + " · " + faseCilindro(fase) + " · " + Math.floor(fase) + "°", x1, y0 - 7);
  pg.textAlign(LEFT, CENTER);
  pg.fill(...azul);
  const unidade = doisTempos || wankel ? "%" : " mm";
  pg.text((doisTempos ? "transferência " : "admissão ") + nf(aberturaCiclo(fase, true), 1, 1) + unidade, x0, v0 - 8);
  pg.fill(...laranja);
  pg.text("escape " + nf(aberturaCiclo(fase, false), 1, 1) + unidade, x0 + 153, v0 - 8);
  pg.fill(163, 169, 183);
  pg.text("torque somado", x0, t0 - 8);
  if (!dirigindo && !inspecaoComando && din.curva.length > 1 && din.pico) {
    pg.fill(240, 176, 64);
    pg.text(nf(din.picoT.T, 1, 1) + " N·m a " + din.picoT.rpm, x0 + 6, d0 + 6);
    pg.fill(104, 190, 240);
    pg.text(nf(din.pico.P, 1, 0) + " cv a " + din.pico.rpm, x0 + 150, d0 + 6);
    pg.fill(255, 96, 70);
    pg.textAlign(RIGHT, CENTER);
    pg.text(din.varrendo ? "medindo…" : curvaVelha ? "medida antes da mudança" : "corte " + limiteGiro(), x1 - 2, d0 + 6);
  } else if (!dirigindo && !inspecaoComando) {
    pg.text(din.varrendo ? "dinamômetro: medindo…" : "Varredura · curvas de torque e potência", x0 + 6, d0 + 6);
  }
  pg.textAlign(LEFT, CENTER);
  pg.fill(163, 169, 183);
  const ordem = cil.slice().sort((p, q) => p.t - q.t);
  pg.text((diesel ? "injeção  " : wankel ? "pulsos  " : "ignição  ") + ordem.slice(0, 16).map((c) => c.nome).join("-") + (N > 16 ? "…" : ""), x0, d1 + 16);
  pg.text("ench. " + Math.round(sol.ve * 100) + "% · resíduo " + Math.round(sol.xr * 100) +
    "% · plenum " + nf(est.pPl / 1e5, 1, 2) + " bar · " + (diesel ? "início inj. " : "avanço ") +
    Math.round(avanco(din.rpm)) + "°", x0, d1 + 32);
  const cargaTexto = diesel ? "injeção " + Math.round(din.borbAtual * 100) + "%" :
    "borboleta " + Math.round(din.borbAtual * 90) + "°";
  pg.text(cargaTexto + " · escape " +
    nf(est.pCol / 1e5, 1, 2) + " bar · " + (pausado ? "vista pausada" : "câmera lenta 1/" + cfg.lento), x0, d1 + 48);
}

const CODIGO_SOM = `
class Motor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: "rpm", defaultValue: 1000, automationRate: "k-rate" }];
  }

  constructor() {
    super();
    this.fase = 0;
    this.ts = [0];
    this.amp = [1];
    this.ant = [0];
    this.graus = 720;
    this.ruido = 0;
    this.irreg = 0;
    this.ue = 0;
    this.ui = 0;
    this.lp = 0;
    this.e = new Float32Array(720);
    this.a = new Float32Array(720);
    this.eAnterior = new Float32Array(720);
    this.aAnterior = new Float32Array(720);
    this.mistura = 0;
    this.port.onmessage = (evento) => {
      const d = evento.data;
      if (d.ts) {
        this.graus = d.graus;
        this.fase %= this.graus;
        this.ts = d.ts;
        this.amp = d.ts.map(() => 1);
        this.ant = d.ts.map(() => 0);
      }
      if (this.e.length !== d.te.length) {
        this.eAnterior = new Float32Array(d.te.length);
        this.aAnterior = new Float32Array(d.ti.length);
      } else {
        for (let k = 0; k < this.graus; k++) {
          this.eAnterior[k] += (this.e[k] - this.eAnterior[k]) * this.mistura;
          this.aAnterior[k] += (this.a[k] - this.aAnterior[k]) * this.mistura;
        }
      }
      this.e = d.te;
      this.a = d.ti;
      this.mistura = 0;
      this.ruido = d.ruido;
      this.irreg = d.irreg;
    };
  }

  process(entradas, saidas, par) {
    const escape = saidas[0][0], admissao = saidas[0][1];
    const df = par.rpm[0] * 6 / sampleRate;
    const passo = Math.max(df, 0.15), mixStep = 1 / (0.019 * sampleRate);
    for (let i = 0; i < escape.length; i++) {
      this.fase += df;
      if (this.fase >= this.graus) this.fase -= this.graus;
      this.mistura = Math.min(1, this.mistura + mixStep);
      const mix = this.mistura, anterior = 1 - mix;
      let se = 0, si = 0;
      for (let c = 0; c < this.ts.length; c++) {
        let f = this.fase - this.ts[c];
        if (f < 0) f += this.graus;
        if (f < this.ant[c]) this.amp[c] = 1 + this.irreg * (Math.random() * 2 - 1);
        this.ant[c] = f;
        const k = f | 0, frac = f - k, proximo = k + 1 === this.graus ? 0 : k + 1;
        const e0 = this.e[k] * mix + this.eAnterior[k] * anterior;
        const e1 = this.e[proximo] * mix + this.eAnterior[proximo] * anterior;
        const a0 = this.a[k] * mix + this.aAnterior[k] * anterior;
        const a1 = this.a[proximo] * mix + this.aAnterior[proximo] * anterior;
        se += (e0 + (e1 - e0) * frac) * this.amp[c];
        si += a0 + (a1 - a0) * frac;
      }
      const z = Math.random() * 2 - 1;
      this.lp += (z - this.lp) * 0.18;
      escape[i] = 0.86 * se + 0.52 * (se - this.ue) / passo +
        this.ruido * (z - this.lp) * Math.abs(se) * 0.30;
      if (admissao) admissao[i] = 0.92 * si + 0.35 * (si - this.ui) / passo +
        this.ruido * (z - this.lp) * Math.abs(si) * 0.42;
      this.ue = se;
      this.ui = si;
    }
    return true;
  }
}
registerProcessor("motor", Motor);
`;

let actx = null, somLigado = false, somNo = null, somEco = null, somVol = null, somFiltro = null, somAdm = null, somEsc = null;
let temposEnviados = "", chaveEco = "";
let somAtrasoEsc, somAtrasoAdm, somRessonanciaAdm, somLimitador;

async function ligaSom() {
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const url = URL.createObjectURL(new Blob([CODIGO_SOM], { type: "application/javascript" }));
      try {
        await actx.audioWorklet.addModule(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      somNo = new AudioWorkletNode(actx, "motor", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const sep = actx.createChannelSplitter(2);
      somNo.connect(sep);
      somEsc = actx.createGain();
      const seco = actx.createGain(), molhado = actx.createGain();
      seco.gain.value = 0.77;
      molhado.gain.value = 0.40;
      somEco = actx.createConvolver();
      somAtrasoEsc = actx.createDelay(0.05);
      sep.connect(somAtrasoEsc, 0);
      somAtrasoEsc.connect(seco);
      somAtrasoEsc.connect(somEco);
      somEco.connect(molhado);
      seco.connect(somEsc);
      molhado.connect(somEsc);
      const satura = actx.createWaveShaper();
      const curva = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) curva[i] = Math.tanh((i / 511.5 - 1) * 1.28);
      satura.curve = curva;
      somFiltro = actx.createBiquadFilter();
      somFiltro.type = "lowpass";
      somFiltro.Q.value = 0.6;
      const grave = actx.createBiquadFilter();
      grave.type = "lowshelf";
      grave.frequency.value = 175;
      grave.gain.value = 3.5;
      const subgrave = actx.createBiquadFilter();
      subgrave.type = "highpass";
      subgrave.frequency.value = 34;
      subgrave.Q.value = 0.7;
      somEsc.connect(subgrave);
      subgrave.connect(satura);
      satura.connect(grave);
      grave.connect(somFiltro);
      somAdm = actx.createGain();
      somAtrasoAdm = actx.createDelay(0.05);
      somRessonanciaAdm = actx.createBiquadFilter();
      somRessonanciaAdm.type = "bandpass";
      somRessonanciaAdm.Q.value = 0.72;
      sep.connect(somAtrasoAdm, 1);
      somAtrasoAdm.connect(somRessonanciaAdm);
      somRessonanciaAdm.connect(somAdm);
      somVol = actx.createGain();
      somVol.gain.value = 0;
      somLimitador = actx.createDynamicsCompressor();
      somLimitador.threshold.value = -14;
      somLimitador.knee.value = 8;
      somLimitador.ratio.value = 7;
      somFiltro.connect(somVol);
      somAdm.connect(somVol);
      somVol.connect(somLimitador);
      somLimitador.connect(actx.destination);
      chaveEco = "";
    }
    await actx.resume();
    somLigado = true;
    temposEnviados = "";
    refazEco();
  } catch {
    somLigado = false;
    if (actx) await actx.close().catch(() => {});
    actx = null;
    somNo = null;
    ui.som.html("som indisponível");
    ui.som.elt.disabled = true;
  }
}

function desligaSom() {
  somLigado = false;
  if (actx) actx.suspend();
}

function refazEco() {
  if (!actx || !somEco) return;
  const chave = [cfg.le, cfg.coletor, cfg.saida].join(",");
  if (chave === chaveEco) return;
  chaveEco = chave;
  const sr = actx.sampleRate, n = Math.ceil(sr * 0.16);
  const buf = actx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const f0 = 103 * Math.cbrt(6 / cfg.coletor);
  const fPrimario = Math.min(1200, 510 / (4 * G.Le));
  const freqs = [f0, 2.12 * f0, fPrimario];
  const decaimento = 0.012 + 0.008 * limita(Math.sqrt(45 / cfg.saida), 0.6, 2.5);
  const retorno = 2 * G.Le / 510;
  let energia = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const modo = Math.sin(2 * Math.PI * freqs[0] * t) +
      0.36 * Math.sin(2 * Math.PI * freqs[1] * t) +
      0.27 * Math.sin(2 * Math.PI * freqs[2] * t);
    const reflexo = t >= retorno ? Math.sin(2 * Math.PI * fPrimario * (t - retorno)) * Math.exp(-(t - retorno) / 0.007) : 0;
    d[i] = modo * Math.exp(-t / decaimento) - 0.20 * reflexo;
    energia += Math.abs(d[i]);
  }
  for (let i = 0; i < n; i++) d[i] *= 2.8 / energia;
  somEco.normalize = false;
  somEco.buffer = buf;
}

function afinaSom() {
  if (!actx || !somLigado || !somNo) return;
  const t = actx.currentTime, N = cil.length;
  const vivo = din.rpm > 60;
  somNo.parameters.get("rpm").setTargetAtTime(Math.max(din.rpm, 1), t, 0.02);
  const chave = grausCiclo + ":" + cil.map((c) => c.t).join(",");
  const mudouTempos = chave !== temposEnviados;
  if (mudouTempos) temposEnviados = chave;
  if (mudouTempos || quadro % 2 === 0) {
    const te = new Float32Array(grausCiclo), ti = new Float32Array(grausCiclo);
    if (vivo) {
      const k = (grausCiclo / 6) / (sol.rpm * P_ATM / (RG * T_ATM) * G.VD);
      const escala = 1 / Math.sqrt(N);
      for (let a = 0; a < grausCiclo; a++) {
        te[a] = (sol.PE[a] * 0.92 + sol.FE[a] * k * 0.17) * escala;
        ti[a] = (sol.PI[a] * 0.81 + sol.FI[a] * k * 0.13) * escala;
      }
    }
    const msg = { te, ti, ruido: cfg.ruido / 100, irreg: limita(cfg.irreg * 0.5 + sol.xr * 0.14, 0, 0.56) };
    if (mudouTempos) { msg.graus = grausCiclo; msg.ts = cil.map((c) => c.t); }
    somNo.port.postMessage(msg, [te.buffer, ti.buffer]);
  }
  const carga = limita(sol.ve, 0, 1.2);
  somFiltro.frequency.setTargetAtTime(950 + 2500 * carga + 0.095 * din.rpm, t, 0.05);
  const velocidadeEsc = Math.sqrt(GAM * RG * est.TE);
  const velocidadeAdm = Math.sqrt(GAM * RG * T_ADM);
  somAtrasoEsc.delayTime.setTargetAtTime(G.Le / velocidadeEsc, t, 0.065);
  somAtrasoAdm.delayTime.setTargetAtTime(G.Li / velocidadeAdm, t, 0.065);
  somRessonanciaAdm.frequency.setTargetAtTime(limita(velocidadeAdm / (4 * G.Li), 115, 1200), t, 0.08);
  somEsc.gain.setTargetAtTime(cfg.volumeEsc / 100 * (0.6 + 0.32 * carga), t, 0.05);
  const fluxoAdmissao = diesel ? 0.78 : 0.1 + 1.35 * din.borbAtual ** 1.6;
  somAdm.gain.setTargetAtTime(cfg.volumeAdm / 100 * fluxoAdmissao, t, 0.05);
  somVol.gain.setTargetAtTime(vivo ? cfg.volume / 100 * 0.63 : 0, t, 0.04);
}

function formata(v) {
  return String(Math.round(v * 100) / 100);
}

function linha(pai, rotulo, min, max, obj, chave, passoS, unid, aoMudar, dica) {
  const l = createDiv().class("lin").parent(pai);
  const r = createSpan(rotulo).class("r").parent(l);
  if (dica) { r.elt.title = dica; l.elt.title = dica; }
  const s = createSlider(min, max, obj[chave], passoS).parent(l);
  s.attribute("aria-label", rotulo);
  const v = createInput(formata(obj[chave])).class("v").parent(l);
  v.attribute("aria-label", rotulo + " (valor)");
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
      const y = limita(Math.round((x - min) / passoS) * passoS + min, min, max);
      s.value(y);
      obj[chave] = Number(s.value());
      curvaVelha = true;
      if (aoMudar) aoMudar();
    }
    v.value(formata(obj[chave]));
    v.elt.blur();
  });
  v.elt.addEventListener("focus", () => v.elt.select());
  s.sinc = () => { s.value(obj[chave]); v.value(formata(obj[chave])); };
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

function sincronizaVeiculo() {
  const ativo = cfg.modo === "veiculo";
  ui.botVeiculo.attribute("aria-pressed", String(ativo));
  ui.controlesVeiculo.elt.hidden = !ativo;
  document.body.classList.toggle("dirigindo", ativo);
  ui.modo.elt.disabled = ativo;
  ui.varre.elt.disabled = ativo;
  ui.menosMarcha.elt.disabled = veiculo.marcha === 0;
  ui.maisMarcha.elt.disabled = veiculo.marcha === TRANSMISSAO.marchas.length - 1;
}

function alternaVeiculo() {
  if (cfg.modo === "veiculo") {
    cfg.modo = veiculo.modoBancada;
    cfg.borb = veiculo.pedalBancada;
    din.rpm = veiculo.rpmBancada;
  } else {
    veiculo.modoBancada = din.varrendo ? "segurar" : cfg.modo;
    veiculo.pedalBancada = cfg.borb;
    veiculo.rpmBancada = din.rpm;
    din.varrendo = false;
    cfg.modo = "veiculo";
    cfg.borb = 0;
    din.rpm = cfg.ignicao ? Math.max(diesel ? 1050 : 1450, veiculo.velocidade * relacaoNaRoda(veiculo.marcha) * 30 / Math.PI) : 0;
    din.borbAtual = cfg.ignicao ? (diesel ? 0.22 : 0.1) : 0;
    painelVisivel = true;
    ui.botPainel.attribute("aria-pressed", "true");
    if (width < 860) {
      ui.menu.elt.hidden = true;
      ui.botMenu.attribute("aria-expanded", "false");
    }
  }
  din.pedal = 0;
  din.corteAte = 0;
  din.partida = 0;
  veiculo.troca = 0;
  veiculo.acelerando = veiculo.freando = false;
  est.ok = false;
  ui.acel.sinc();
  sincronizaVeiculo();
  tela.elt.focus({ preventScroll: true });
}

function botaoSegurar(pai, texto, chave) {
  const botao = createButton(texto).parent(pai).elt;
  botao.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    botao.setPointerCapture(e.pointerId);
    veiculo[chave] = true;
  });
  botao.addEventListener("lostpointercapture", () => { veiculo[chave] = false; });
  botao.addEventListener("keydown", (e) => {
    if (e.code !== "Space" && e.code !== "Enter") return;
    e.preventDefault();
    veiculo[chave] = true;
  });
  botao.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "Enter") veiculo[chave] = false;
  });
  botao.addEventListener("blur", () => { veiculo[chave] = false; });
}

function montaMenu() {
  createElement("style", `
    html,body{margin:0;overflow:hidden;background:#0d0d11}
    canvas{display:block;touch-action:none}
    canvas:focus{outline:none}
    #bancada-controles{position:fixed;z-index:2;top:12px;left:14px;display:flex;gap:6px}
    #controles-veiculo{position:fixed;z-index:2;top:12px;right:14px;display:flex;gap:6px}
    #controles-veiculo[hidden]{display:none}
    #bancada-controles button,#controles-veiculo button{font:600 11px/1.4 ui-monospace,Menlo,Consolas,monospace;
      color:#f0b040;background:#16171d;border:1px solid #444652;border-radius:5px;padding:5px 9px;cursor:pointer}
    #bancada-controles button:hover,#bancada-controles button:focus-visible,
    #controles-veiculo button:hover:not(:disabled),#controles-veiculo button:focus-visible{border-color:#f0b040}
    #bancada-controles button[aria-pressed=true]:last-child{color:#17181c;background:#f0b040}
    #controles-veiculo button:disabled{opacity:.45;cursor:default}
    #controles-veiculo button{touch-action:none}
    @media(max-width:639px){
      #controles-veiculo{top:auto;bottom:9px;left:8px;right:8px;gap:4px;justify-content:center}
      #controles-veiculo button{padding:5px 6px}
      body.dirigindo #menu{max-height:calc(100vh - 96px)}
    }
    #menu{position:fixed;z-index:1;left:14px;top:48px;width:min(306px,calc(100vw - 28px));box-sizing:border-box;padding:12px;
      max-height:calc(100vh - 62px);overflow:auto;background:rgba(20,21,26,.93);border:1px solid #2a2c35;
      border-radius:8px;color:#c4c8d2;font:11px/1.5 ui-monospace,Menlo,Consolas,monospace;user-select:none}
    #menu h1{font-size:12px;margin:0 0 8px;color:#f0b040;font-weight:600;letter-spacing:.08em}
    #menu .abas{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}
    #menu .abas button{padding:2px 7px}
    #menu .abas button.on,#menu .abas button.on:hover:not(:disabled){background:#f0b040;border-color:#f0b040;color:#16171c}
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
    #menu .cheio[hidden]{display:none}
    #menu .bot{display:flex;gap:4px;margin:6px 0}
    #menu .bot button{flex:1;padding:4px 2px}
    #menu label{display:flex;align-items:center;gap:6px;cursor:pointer;margin:3px 0}
    #menu input[type=checkbox]{accent-color:#f0b040;margin:0}
    #menu .dica{color:#666c7c;margin-top:6px}
    #menu .nome{color:#e4e6ec;margin:6px 0 2px}
  `);
  const barraVista = createDiv().id("bancada-controles");
  const m = createDiv().id("menu");
  const botMenu = createButton("Ajustes").parent(barraVista);
  ui.botMenu = botMenu;
  const botPainel = createButton("Gráficos").parent(barraVista);
  ui.botPainel = botPainel;
  ui.botVeiculo = createButton("Veículo").parent(barraVista);
  ui.botVeiculo.attribute("aria-controls", "controles-veiculo");
  ui.botVeiculo.elt.addEventListener("click", alternaVeiculo);
  const controles = createDiv().id("controles-veiculo");
  ui.controlesVeiculo = controles;
  ui.menosMarcha = createButton("↓ Marcha").parent(controles);
  ui.menosMarcha.attribute("aria-label", "Reduzir marcha");
  ui.menosMarcha.elt.addEventListener("click", () => mudaMarcha(-1));
  ui.maisMarcha = createButton("↑ Marcha").parent(controles);
  ui.maisMarcha.attribute("aria-label", "Subir marcha");
  ui.maisMarcha.elt.addEventListener("click", () => mudaMarcha(1));
  botaoSegurar(controles, "Acelerar", "acelerando");
  botaoSegurar(controles, "Frear", "freando");
  const zerar = createButton("Zerar trajeto").parent(controles);
  zerar.elt.addEventListener("click", () => { veiculo.metros = veiculo.litros = 0; });
  botMenu.attribute("aria-controls", "menu");
  m.elt.hidden = windowWidth < 860;
  botMenu.attribute("aria-expanded", String(!m.elt.hidden));
  botPainel.attribute("aria-pressed", "true");
  botMenu.elt.addEventListener("click", () => {
    m.elt.hidden = !m.elt.hidden;
    botMenu.attribute("aria-expanded", String(!m.elt.hidden));
  });
  botPainel.elt.addEventListener("click", () => {
    painelVisivel = !painelVisivel;
    botPainel.attribute("aria-pressed", String(painelVisivel));
  });
  ui.menu = m;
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
    b.elt.addEventListener("click", () => mostra(nome));
    return p;
  };
  const re = () => reconstruir();
  const nada = null;

  const pm = aba("motor");
  const lc = createDiv().class("lin").parent(pm);
  createSpan("ciclo").class("r").parent(lc);
  ui.ciclo = createSelect().parent(lc);
  ui.ciclo.attribute("aria-label", "Ciclo do motor");
  ui.ciclo.option("Otto · 4 tempos", "4T");
  ui.ciclo.option("2 tempos · janelas", "2T");
  ui.ciclo.option("Wankel · rotativo", "WK");
  ui.ciclo.option("Diesel · 4 tempos", "D4");
  ui.ciclo.selected(cfg.ciclo);
  ui.ciclo.changed(() => {
    cfg.ciclo = ui.ciclo.value();
    reconstruir();
    theta = 0;
    est.ok = false;
    din.varrendo = false;
    if (cfg.modo === "varredura") cfg.modo = "segurar";
    din.curva = [];
    din.pico = din.picoT = null;
    din.corteAte = din.t;
    if (cfg.modo === "veiculo") {
      if (veiculo.velocidade < 0.25 && cfg.ignicao) {
        din.rpm = diesel ? 1250 : 1500;
        din.borbAtual = diesel ? 0.24 : 0.10;
        if (diesel) din.partida = 0.7;
      }
      veiculo.troca = 0.24;
    }
    atualizaCamposCiclo();
  });
  const motorPistao = createDiv().parent(pm), motorRotativo = createDiv().parent(pm);
  const reRotativo = () => { reconstruir(); est.ok = false; };
  linha(motorRotativo, "rotores", 1, 2, cfg, "rotores", 1, "", reRotativo);
  linha(motorRotativo, "largura rotor", 48, 100, cfg, "larguraRotor", 1, "mm", reRotativo);
  linha(motorRotativo, "compressão", 8, 12, cfg, "crRotativo", 0.1, ":1", reRotativo);
  createDiv("Cada rotor tem três câmaras. O ângulo no gráfico é o do eixo excêntrico.").class("dica").parent(motorRotativo);
  const lp = createDiv().class("lin").parent(motorPistao);
  createSpan("modelo").class("r").parent(lp);
  ui.preset = createSelect().parent(lp);
  ui.preset.attribute("aria-label", "Arquitetura do motor");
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
  ui.nome = createDiv("").class("nome").parent(motorPistao);
  ui.bancos = createDiv().parent(motorPistao);
  ui.mais = createButton("+ adicionar banco de cilindros").class("cheio").parent(motorPistao);
  ui.mais.mousePressed(() => {
    if (cfg.bancos.length >= 8) return;
    const u = cfg.bancos[cfg.bancos.length - 1];
    cfg.bancos.push({ n: u.n, ang: limita(u.ang + 60, -180, 180) });
    montaBancos();
    mudouArq();
  });
  ui.moentes = campo(motorPistao, "moentes", "moentes", "ângulo de cada moente do virabrequim, em graus, separados por vírgula; vazio = automático");
  ui.ordem = campo(motorPistao, "ordem", "ordem", "ordem de ignição, por exemplo A1-B1-A2-B2; vazio = automática");

  const pc = aba("cilindro");
  const cilindroConvencional = createDiv().parent(pc);
  const dicaDimensoesRotor = createDiv("Ajuste a largura e a compressão do rotor na aba Motor.").class("dica").parent(pc);
  const crOtto = createDiv().parent(cilindroConvencional);
  const crDiesel = createDiv().parent(cilindroConvencional);
  linha(cilindroConvencional, "diâmetro", 40, 110, cfg, "bore", 0.5, "mm", re);
  linha(cilindroConvencional, "curso", 30, 110, cfg, "curso", 0.5, "mm", re);
  linha(cilindroConvencional, "biela", 60, 220, cfg, "biela", 0.5, "mm", re, "comprimento entre centros");
  linha(crOtto, "compressão", 7, 15, cfg, "cr", 0.1, ":1", re);
  linha(crDiesel, "compressão", 14, 22, cfg, "crDiesel", 0.1, ":1", re);
  linha(cilindroConvencional, "alt. pistão", 8, 40, cfg, "ch", 0.5, "mm", re, "altura de compressão: do pino ao topo do pistão");

  const pcmd = aba("comando");
  const lf = createDiv().class("lin").parent(pcmd);
  const rotuloFoco = createSpan("cilindro").class("r").parent(lf);
  ui.cilindro = createSelect().parent(lf);
  ui.cilindro.attribute("aria-label", "Cilindro em foco");
  ui.cilindro.changed(() => { cilindroFoco = ui.cilindro.value(); });
  ui.verComando = createButton("Isolar cabeçote").class("cheio").parent(pcmd);
  ui.verComando.attribute("aria-pressed", "false");
  ui.verComando.elt.addEventListener("click", () => defineVistaComando(!inspecaoComando));
  ui.pausa = createButton("pausar vista").class("cheio").parent(pcmd);
  ui.pausa.attribute("aria-pressed", "false");
  ui.pausa.elt.addEventListener("click", () => pausaVista(!pausado));
  const la = createDiv().class("lin").parent(pcmd);
  createSpan("ângulo").class("r").parent(la);
  ui.angulo = createSlider(0, grausCiclo - 1, 0, 1).parent(la);
  ui.angulo.attribute("aria-label", "Ângulo do cilindro em foco");
  ui.leituraAng = createSpan("0°").parent(la);
  ui.angulo.input(() => {
    pausaVista(true);
    theta = volta(Number(ui.angulo.value()) + cilindroEmFoco().t);
  });
  createDiv().class("sep").parent(pcmd);
  const pv = createDiv().parent(pcmd), pj = createDiv().parent(pcmd);
  const pr = createDiv("Azul é admissão. Laranja é escape. As curvas mostram a abertura das portas.").class("dica").parent(pcmd);
  linha(pj, "abre escape", 85, 115, cfg, "janelaE", 1, "°", re, "ângulo depois do ponto morto superior");
  linha(pj, "abre transf.", 120, 155, cfg, "janelaA", 1, "°", re, "ângulo depois do ponto morto superior");
  linha(pv, "válv. adm.", 1, 3, cfg, "nVA", 1, "", re, "válvulas de admissão por cilindro");
  linha(pv, "válv. esc.", 1, 3, cfg, "nVE", 1, "", re, "válvulas de escape por cilindro");
  linha(pv, "duração adm.", 200, 330, cfg, "durA", 1, "°", re, "graus de manivela com a válvula fora do assento");
  linha(pv, "duração esc.", 200, 330, cfg, "durE", 1, "°", re);
  linha(pv, "levante adm.", 3, 16, cfg, "liftA", 0.1, "mm", re);
  linha(pv, "levante esc.", 3, 16, cfg, "liftE", 0.1, "mm", re);
  linha(pv, "centro adm.", 85, 130, cfg, "centroA", 0.5, "°", re, "centro do ressalto de admissão, em graus depois do PMS; menor = comando adiantado");
  linha(pv, "centro esc.", 85, 130, cfg, "centroE", 0.5, "°", re, "centro do ressalto de escape, em graus antes do PMS; menor = comando atrasado");
  linha(pv, "forma", 0.3, 1.5, cfg, "gama", 0.05, "", re, "menor = ressalto mais cheio, que abre e fecha mais depressa");

  const pa = aba("admissão");
  linha(pa, "plenum", 0.2, 12, cfg, "plenum", 0.1, "L", nada, "volume entre a borboleta e os dutos");
  const admGasolina = createDiv().parent(pa);
  const admDiesel = createDiv("O Diesel admite ar sem estrangular a borboleta. O pedal controla a quantidade injetada.").class("dica").parent(pa);
  linha(admGasolina, "borboleta", 20, 70, cfg, "borbD", 1, "mm", nada, "diâmetro do corpo de borboleta, por cilindro");
  linha(pa, "curva pedal", 0.55, 2.5, cfg, "respostaPedal", 0.05, "×", nada,
    "valores menores aumentam a resposta no início do curso do pedal");
  linha(admGasolina, "lenta", 0, 2, cfg, "lenta", 0.01, "%", nada, "fio de ar que passa com a borboleta fechada, em % da abertura total; pouco demais e o motor morre");
  linha(pa, "duto compr.", 80, 800, cfg, "li", 5, "mm", re);
  linha(pa, "duto diâm.", 20, 60, cfg, "di", 0.5, "mm", re);
  linha(pa, "fluxo", 0.2, 0.9, cfg, "fluxoA", 0.01, "", nada, "coeficiente de vazão do pórtico e das válvulas de admissão");

  const pe = aba("escape");
  linha(pe, "primário", 150, 1400, cfg, "le", 5, "mm", re, "comprimento do tubo de cada cilindro até o coletor");
  linha(pe, "diâmetro", 20, 60, cfg, "de", 0.5, "mm", re);
  linha(pe, "fluxo", 0.2, 0.9, cfg, "fluxoE", 0.01, "", nada, "coeficiente de vazão do pórtico e das válvulas de escape");
  linha(pe, "coletor", 1, 30, cfg, "coletor", 0.5, "L", refazEco, "volume do coletor e do silencioso");
  linha(pe, "saída", 15, 90, cfg, "saida", 1, "mm", refazEco, "diâmetro da ponteira: menor segura mais contrapressão");

  const pi = aba("ignição");
  const ignGasolina = createDiv().parent(pi), ignDiesel = createDiv().parent(pi);
  linha(ignDiesel, "início injeção", 0, 20, cfg, "injecaoDiesel", 1, "°", nada, "graus antes do ponto morto superior");
  linha(ignDiesel, "corte Diesel", 3000, 8500, cfg, "corteDiesel", 50, "rpm", nada);
  linha(ignGasolina, "avanço baixa", 0, 40, cfg, "avBaixa", 1, "°", nada, "avanço de ignição a 1.000 rpm");
  linha(ignGasolina, "avanço alta", 0, 60, cfg, "avAlta", 1, "°", nada, "avanço de ignição de 8.000 rpm em diante");
  linha(ignGasolina, "corte", 3000, 25000, cfg, "corte", 100, "rpm", nada, "limitador de giro: acima disso a ignição é cortada");
  linha(pi, "tempo corte", 10, 500, cfg, "corteMs", 10, "ms", nada, "quanto tempo a ignição fica cortada a cada toque no limitador");
  linha(ignGasolina, "mistura", 0.7, 1.3, cfg, "lambda", 0.01, "λ", nada, "1 = estequiométrica; menor = rica");
  linha(ignGasolina, "energia", 20, 50, cfg, "energia", 0.5, "MJ", nada, "poder calorífico do combustível, por kg");
  linha(pi, "irregular", 0, 1, cfg, "irreg", 0.05, "", nada, "o quanto a queima varia de um ciclo para o outro (ouve-se no som)");

  const pmz = aba("massas");
  const massasPistao = createDiv().parent(pmz);
  linha(massasPistao, "pistão", 50, 900, cfg, "mPistao", 10, "g", nada);
  linha(massasPistao, "biela", 80, 1200, cfg, "mBiela", 10, "g", nada);
  linha(pmz, "virabrequim", 1, 40, cfg, "mVira", 0.5, "kg", nada);
  linha(pmz, "volante", 0.2, 20, cfg, "mVolante", 0.1, "kg", nada, "mais massa: sobe e cai de giro mais devagar");
  linha(pmz, "atrito", 0.3, 3, cfg, "atrito", 0.05, "×", nada);

  const ps = aba("vista");
  linha(ps, "câmera lenta", 1, 500, cfg, "lento", 1, "×", nada, "quantas vezes mais devagar que o motor de verdade; 1 = tempo real");
  linha(ps, "volume", 0, 100, cfg, "volume", 1, "%", nada);
  linha(ps, "som escape", 0, 100, cfg, "volumeEsc", 1, "%", nada);
  linha(ps, "som admissão", 0, 100, cfg, "volumeAdm", 1, "%", nada);
  linha(ps, "chiado", 0, 100, cfg, "ruido", 1, "%", nada, "ruído do gás passando, somado aos pulsos");
  ui.corte = createCheckbox(" camisas em corte", cfg.corteVista).parent(ps);
  ui.corte.changed(() => { cfg.corteVista = ui.corte.checked(); reconstruir(); });
  ui.dutos = createCheckbox(" dutos e gás em movimento", cfg.dutos).parent(ps);
  ui.dutos.changed(() => { cfg.dutos = ui.dutos.checked(); reconstruir(); });
  createDiv("arraste para girar · role para aproximar").class("dica").parent(ps);

  const pve = aba("veículo");
  linha(pve, "massa total", 150, 450, veiculo, "massa", 5, "kg", nada, "massa da moto e do piloto");
  createDiv("Espaço acelera · B freia · ↑↓ trocam de marcha").class("dica").parent(pve);
  createDiv("Embreagem automática nas arrancadas e trocas.").class("dica").parent(pve);

  for (const k of Object.keys(abas)) abas[k][1].parent(m);

  createDiv().class("sep").parent(m);
  ui.acel = linha(m, "acelerador", 0, 100, cfg, "borb", 1, "%", nada, "posição do pedal; a barra de espaço pisa fundo");
  const lm = createDiv().class("lin").parent(m);
  createSpan("dinamômetro").class("r").parent(lm);
  ui.modo = createSelect().parent(lm);
  ui.modo.attribute("aria-label", "Modo do dinamômetro");
  ui.modo.option("livre, sem carga", "livre");
  ui.modo.option("segurar o giro", "segurar");
  ui.modo.selected(cfg.modo);
  ui.modo.changed(() => { if (!din.varrendo) cfg.modo = ui.modo.value(); else ui.modo.selected("segurar"); });
  ui.alvo = linha(m, "giro alvo", 600, 20000, cfg, "alvo", 50, "rpm", nada, "giro que o dinamômetro segura no modo “segurar o giro”");
  const bs = createDiv().class("bot").parent(m);
  createButton("partida").parent(bs).mousePressed(() => {
    cfg.ignicao = true;
    ui.ign.checked(true);
    if (!din.varrendo && cfg.modo !== "veiculo") { cfg.modo = "livre"; ui.modo.selected("livre"); }
    din.partida = 2;
  });
  ui.varre = createButton("varredura").parent(bs);
  ui.varre.elt.title = "sobe o giro de borboleta toda aberta e traça as curvas de torque e potência";
  ui.varre.mousePressed(() => {
    if (din.varrendo) { din.varrendo = false; cfg.modo = "segurar"; cfg.alvo = Math.round(din.rpm); }
    else { iniciaVarredura(); curvaVelha = false; }
  });
  ui.som = createButton("ligar som").parent(bs);
  ui.som.elt.addEventListener("click", async () => {
    ui.som.elt.disabled = true;
    if (somLigado) desligaSom(); else await ligaSom();
    if (actx) {
      ui.som.html(somLigado ? "desligar som" : "ligar som");
      ui.som.elt.disabled = false;
    }
  });
  ui.ign = createCheckbox(" ignição ligada", cfg.ignicao).parent(m);
  ui.ign.changed(() => { cfg.ignicao = ui.ign.checked(); });

  function atualizaCamposCiclo() {
    motorPistao.elt.hidden = wankel;
    motorRotativo.elt.hidden = !wankel;
    cilindroConvencional.elt.hidden = wankel;
    dicaDimensoesRotor.elt.hidden = !wankel;
    massasPistao.elt.hidden = wankel;
    crOtto.elt.hidden = diesel;
    crDiesel.elt.hidden = !diesel;
    admGasolina.elt.hidden = diesel;
    admDiesel.elt.hidden = !diesel;
    ignGasolina.elt.hidden = diesel;
    ignDiesel.elt.hidden = !diesel;
    pv.elt.hidden = doisTempos || wankel;
    pj.elt.hidden = !doisTempos;
    pr.elt.hidden = !wankel;
    ui.verComando.elt.hidden = doisTempos || wankel;
    if (doisTempos || wankel) defineVistaComando(false);
    ui.angulo.elt.max = grausCiclo - 1;
    rotuloFoco.html(wankel ? "câmara" : "cilindro");
    ui.cilindro.attribute("aria-label", wankel ? "Câmara em foco" : "Cilindro em foco");
    ui.angulo.attribute("aria-label", wankel ? "Ângulo da câmara em foco" : "Ângulo do cilindro em foco");
    ui.corte.elt.querySelector("span").textContent = wankel ? " carcaça em corte" : " camisas em corte";
  }

  mostra("motor");
  montaBancos();
  atualizaCamposCiclo();
  sincronizaVeiculo();
}

function defineVistaComando(estado) {
  inspecaoComando = estado;
  ui.verComando.html(estado ? "Voltar ao motor" : "Isolar cabeçote");
  ui.verComando.attribute("aria-pressed", String(estado));
  if (estado) {
    painelVisivel = true;
    ui.botPainel.attribute("aria-pressed", "true");
  }
}

function pausaVista(estado) {
  pausado = estado;
  ui.pausa.html(pausado ? "retomar vista" : "pausar vista");
  ui.pausa.attribute("aria-pressed", String(pausado));
}

function sincronizaAngulo() {
  const angulo = Math.floor(volta(theta - cilindroEmFoco().t));
  if (ui.angulo.elt.value !== String(angulo)) ui.angulo.value(angulo);
  if (ui.leituraAng.elt.textContent !== angulo + "°") ui.leituraAng.elt.textContent = angulo + "°";
}

function sincroniza() {
  if (ui.modo.value() !== cfg.modo && cfg.modo !== "varredura" && cfg.modo !== "veiculo") ui.modo.selected(cfg.modo);
  ui.varre.html(din.varrendo ? "parar" : "varredura");
  if (Math.abs(Number(ui.alvo.value()) - cfg.alvo) > 60) ui.alvo.sinc();
}

function setup() {
  tela = createCanvas(windowWidth, windowHeight, WEBGL);
  tela.id("banco-de-ensaio-canvas");
  tela.attribute("tabindex", "-1");
  pixelDensity(1);
  pg = createGraphics(480, 473);
  pg.pixelDensity(1);
  noStroke();

  const q = new URLSearchParams(location.search);
  const pre = PRESETS[q.get("motor")];
  if (pre) cfg.bancos = pre.map((b) => ({ n: b[0], ang: b[1] }));
  montaMenu();
  if (pre) ui.preset.selected(q.get("motor"));
  reconstruir();
  const rpmInicial = Number(q.get("rpm"));
  if (rpmInicial > 0 && Number.isFinite(rpmInicial)) {
    cfg.alvo = limita(rpmInicial, 600, 20000);
    din.rpm = cfg.alvo;
    cfg.borb = 100;
    ui.acel.sinc();
    ui.alvo.sinc();
  }
  din.borbAtual = cfg.borb / 100;
  if (!(rpmInicial > 0 && Number.isFinite(rpmInicial))) alternaVeiculo();

  tela.elt.addEventListener("pointerdown", (e) => {
    arrastando = true;
    ultimoX = e.clientX;
    ultimoY = e.clientY;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });
  window.addEventListener("pointermove", (e) => {
    if (!arrastando) return;
    const dx = (e.clientX - ultimoX) * 0.006, dy = (e.clientY - ultimoY) * 0.004;
    const vista = wankel ? vistaRotativa : inspecaoComando ? vistaComando : null;
    if (vista) {
      vista.az += dx;
      vista.el = limita(vista.el - dy, -1.5, 1.5);
    } else {
      camAz += dx;
      camEl = limita(camEl - dy, -1.5, 1.5);
    }
    ultimoX = e.clientX;
    ultimoY = e.clientY;
  });
  window.addEventListener("pointerup", () => { arrastando = false; });
  window.addEventListener("pointercancel", () => { arrastando = false; });
  tela.elt.addEventListener("wheel", (e) => {
    e.preventDefault();
    const fator = Math.exp(-e.deltaY * 0.0012);
    const vista = wankel ? vistaRotativa : inspecaoComando ? vistaComando : null;
    if (vista) vista.zoom = limita(vista.zoom * fator, 0.55, 2.5);
    else zoom = limita(zoom * fator, 0.4, 6);
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, select, textarea, [contenteditable]") ||
        (e.code === "Space" && e.target.closest?.("button"))) return;
    if (e.code === "Space") {
      e.preventDefault();
      din.pedal = 1;
    } else if (cfg.modo === "veiculo" && e.code === "KeyB") {
      e.preventDefault();
      veiculo.freando = true;
    } else if (cfg.modo === "veiculo" && (e.code === "ArrowUp" || e.code === "ArrowDown")) {
      e.preventDefault();
      if (!e.repeat) mudaMarcha(e.code === "ArrowUp" ? 1 : -1);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") din.pedal = 0;
    if (e.code === "KeyB") veiculo.freando = false;
  });
  window.addEventListener("blur", () => { din.pedal = 0; veiculo.acelerando = veiculo.freando = false; });
}

function draw() {
  background(13, 13, 17);
  quadro++;
  const dt = Math.min(deltaTime, 100) / 1000;

  const etapas = cfg.modo === "veiculo" ? Math.max(1, Math.ceil(dt * 60)) : 1;
  for (let i = 0; i < etapas; i++) passo(dt / etapas, cil.length);
  const giro = pausado ? 0 : din.rpm * 6 * dt / cfg.lento;
  theta = volta(theta + giro);
  sincronizaAngulo();
  const anda = din.rpm > 60 ? giro / (6 * din.rpm) : 0;
  afinaSom();
  if (quadro % 10 === 0) sincroniza();

  if (wankel) {
    ambientLight(86, 90, 98);
    directionalLight(177, 183, 200, 0.45, 0.55, -0.5);
    directionalLight(72, 76, 93, -0.6, 0.25, 0.4);
  } else {
    ambientLight(96, 98, 108);
    directionalLight(238, 234, 226, 0.45, 0.55, -0.5);
    directionalLight(96, 106, 128, -0.6, 0.15, 0.4);
    directionalLight(150, 162, 190, 0.1, -0.45, -0.85);
  }

  const espacoControles = cfg.modo === "veiculo" && width < 640 ? 40 : 0;
  const ladoALado = width >= 920 || (width >= 650 && height <= 535);
  const escalaPainel = painelVisivel ? Math.min(1, (width - 28) / pg.width,
    (height - 62 - espacoControles) / pg.height,
    ladoALado ? width * 0.37 / pg.width :
      (height - espacoControles) * (espacoControles ? 0.69 : 0.56) / pg.height) : 0;
  const larguraPainel = Math.max(0, pg.width * escalaPainel), alturaPainel = Math.max(0, pg.height * escalaPainel);
  const margemMenu = !ui.menu.elt.hidden && width >= 860 ? 320 : 0;
  const livreX = width - margemMenu - (ladoALado && painelVisivel ? larguraPainel + 14 : 0);
  const livreY = height - espacoControles - (!ladoALado && painelVisivel ? alturaPainel + 14 : 0);
  push();
  translate(-width / 2 + margemMenu + livreX / 2, -height / 2 + livreY / 2 + 12, 0);
  const tamanho = Math.max(1, Math.min(livreX, livreY));
  if (wankel) {
    rotateX(vistaRotativa.el);
    rotateY(vistaRotativa.az);
    const larguraRotativa = 311 + (cfg.rotores - 1) * 284;
    scale(Math.max(0.01, Math.min(livreX / larguraRotativa, livreY / 255)) * 0.86 * vistaRotativa.zoom);
    mostraRotativo();
  } else if (inspecaoComando) {
    rotateX(vistaComando.el);
    rotateY(vistaComando.az);
    scale(tamanho * 0.61 * vistaComando.zoom / Math.max(118, BORE * 1.3));
    rotateX(PI);
    translate(0, -D_TOPO - 12, 0);
    mostraCabecote();
  } else {
    rotateX(camEl);
    rotateY(camAz);
    scale(tamanho * 0.54 / raio * zoom);
    rotateX(PI);
    translate(-centro[0], -centro[1], -centro[2]);
    specularMaterial(210, 214, 224);
    shininess(60);
    fill(120, 126, 140);
    model(geo);
    virabrequim();
    if (!doisTempos) eixosComando();
    for (const c of cil) cilindro(c, anda);
  }
  pop();

  if (larguraPainel > 0) {
    painel();
    const gl = drawingContext;
    push();
    noLights();
    gl.disable(gl.DEPTH_TEST);
    const x = ladoALado ? width / 2 - larguraPainel - 14 : -larguraPainel / 2;
    const y = ladoALado ? -alturaPainel / 2 : height / 2 - alturaPainel - 14 - espacoControles;
    image(pg, x, y, larguraPainel, alturaPainel);
    gl.enable(gl.DEPTH_TEST);
    pop();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
