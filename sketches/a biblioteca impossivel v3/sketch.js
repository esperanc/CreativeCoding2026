// Anel de Penrose: lances de 10, 10, 6 e 6 degraus, só com patamares nos cantos (escada contínua).
// O fim do circuito fica deslocado em D = (4s, 4s, 32h), paralelo à visão ideal (az 45°, el 60°): em ortho, D some.
let H = 10, S = H * 8 / Math.sqrt(6), W = 60, T = 30, N1 = 10, N3 = 6;   // S/H = 8/√6 faz D ficar paralelo à visão a 60°
const AZB = Math.PI / 4 - 1.3 * Math.PI / 180, ELB = Math.PI / 3 - 0.3 * Math.PI / 180;   // calibrado na tela: az -1,3° e el -0,3° sobre o ideal teórico
let AZ0 = AZB, EL0 = ELB;                                          // ponto ideal (ajustável pelos sliders de ajuste fino)
const TINTS = [[.82, .36, .26], [.27, .5, .78], [.31, .62, .41], [.79, .64, .15]];
const PAPEL = [.86, .68, .46], TINTA = [.1, .08, .07], QUENTE = [.93, .9, .82], CORDA = [.55, .4, .22], PELE = [.9, .74, .6];   // carvalho, hábito escuro (sobe) e hábito claro (desce)
const CORES = [[.8, .28, .22], [.25, .5, .35], [.4, .6, 1], [1, .85, .4], [.6, .42, .28], [1, .97, .88], [.7, .32, .5]];
const POUSOS = [10, 21, 28, 35];                                   // patamares de canto (índices de bloco)
let arms = [], CM = null, L = 0, sh, shP, cx, cy, cz, mundos = [], gidN = 0, VR, VU, VV, leitura = 0, cont = 0, hist = [], ultHist = 0;
let az = AZ0, el = EL0, ortogonal = true, voltando = false, ultimo = "", rev = 0, vies = 0, ag = [], gate = [], metrica = "", stig = 0, tela = false, ph = [], sobrep = 0;
// v3
let tSim = 0, desg = 0, migr = 0, livros = [], gasto = {}, esgotados = 0, CAND = [], SLOT = {}, LAMP = [], CUBO, HALO, flashes = [];
let fb = null, sombras = true, ciclo = true, faseDia = 0, dia = 1, LUZ = 1, Ld = [0, 0, 1], scAtual = 1, mostrarFaixas = false, fx = { k: 1, pur: 0, lances: [] };
let hy = null, subpassos = 1;

const VERT = `precision highp float;
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix; uniform mat4 uProjectionMatrix; uniform mat4 uModelMatrix; uniform mat4 uW2M;
varying vec3 vN; varying vec3 vS; varying vec3 vM;
void main(){
  vN = aNormal; vS = aVertexColor.rgb;
  vM = (uW2M * uModelMatrix * vec4(aPosition, 1.0)).xyz;                            // posição no modelo (Z para cima), para o mapa de sombras
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}`;
const FRAG = `precision highp float;
varying vec3 vN; varying vec3 vS; varying vec3 vM;
uniform vec3 uPaper; uniform vec3 uMatiz; uniform float uMix;
uniform float uFog; uniform vec3 uFogCol;
uniform vec3 uCol; uniform float uLuz; uniform float uModo; uniform float uGlow;
uniform sampler2D uMapa; uniform float uSombra; uniform vec3 uLr; uniform vec3 uLu; uniform vec3 uLd; uniform float uExt; uniform float uDep; uniform float uTexel;
float unpack(vec4 c){ return dot(c.rgb, vec3(1.0, 1.0 / 255.0, 1.0 / 65025.0)); }
float sombra(){
  if (uSombra <= 0.0) return 0.0;
  vec2 uv = vec2(dot(vM, uLr), dot(vM, uLu)) / uExt * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  float pr = dot(vM, uLd), s = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {                       // PCF 3x3: borda macia
    float pocc = (0.5 - unpack(texture2D(uMapa, uv + vec2(float(i), float(j)) * uTexel))) * uDep;
    float dd = pocc - pr;
    s += (dd > 1.2 && dd < 70.0) ? 1.0 : 0.0;   // só sombras de perto: a emenda (32 degraus acima) não projeta nada
  }
  return s / 9.0;
}
void main(){
  float t = vN.z > 0.5 ? 1.0 : (vN.x > 0.5 ? 0.62 : (vN.y > 0.5 ? 0.3 : 0.45));   // tom fixo por orientação de face
  vec3 s = uModo > 0.5 ? vec3(uLuz) + (vS - 1.0) * uGlow * uCol : vS * uLuz * uCol; // modo 1: poça de luz (brilho somado)
  vec3 base = mix(uPaper, uMatiz, uMix) * (0.3 + 0.7 * t) * s;
  if (vN.z > 0.5) base *= 1.0 - uSombra * sombra();                                 // só pisos e topos: as laterais guardam o tom por face (a ilusão depende disso)
  base = mix(base, uFogCol, uFog);                                                   // névoa: o que está longe vira silhueta
  gl_FragColor = vec4(base, 1.0);
}`;
// Passo de profundidade (vista da luz): grava a distância até a luz, empacotada em RGB.
const VERT_P = `precision highp float;
attribute vec3 aPosition;
uniform mat4 uModelMatrix; uniform mat4 uW2M; uniform vec3 uLr; uniform vec3 uLu; uniform vec3 uLd; uniform float uExt; uniform float uDep;
varying float vD;
void main(){
  vec3 m = (uW2M * uModelMatrix * vec4(aPosition, 1.0)).xyz;
  vD = 0.5 - dot(m, uLd) / uDep;
  gl_Position = vec4(dot(m, uLr) / uExt, dot(m, uLu) / uExt, vD * 2.0 - 1.0, 1.0);
}`;
const FRAG_P = `precision highp float;
varying float vD;
void main(){
  vec3 e = fract(vD * vec3(1.0, 255.0, 65025.0));
  e -= e.yzz * vec3(1.0 / 255.0, 1.0 / 255.0, 0.0);
  gl_FragColor = vec4(e, 1.0);
}`;

function blocos() {
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]], b = [];
  let x = 0, y = 0, z = 0;
  for (let a = 0; a < 4; a++) {
    const [dx, dy] = D[a], [ex, ey] = D[(a + 1) % 4], Lb = W, n = a < 2 ? N1 : N3;
    for (let j = 0; j < n; j++) {
      z += H;
      b.push([x + dx * S / 2, y + dy * S / 2, z, dx ? S : W, dy ? S : W, a]);
      x += dx * S; y += dy * S;
    }
    b.push([x + dx * Lb / 2, y + dy * Lb / 2, z, dx ? Lb : W, dy ? Lb : W, a]);
    x += dx * (Lb - W / 2) + ex * W / 2; y += dy * (Lb - W / 2) + ey * W / 2;
  }
  return { b, virt: [x + S / 2, y, z + H, 0] };                  // primeiro degrau do próximo ciclo
}

// Um lance inteiro como uma fita só: perfil em dente de serra extrudado pela largura.
// reg = true só para o anel principal: registra os lugares dos objetos dinâmicos (livros que mudam, luminárias).
function fita(a, B, reg) {
  const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][a], qx = -dy, qy = dx, hw = W / 2;
  const q = B.filter((b) => b[5] === a), n = q.length - 1;
  const x0 = q[0][0] - dx * S / 2, y0 = q[0][1] - dy * S / 2, z0 = q[0][2] - H;
  const g = new p5.Geometry(); g.gid = "fita" + (gidN++);   // gid único: o p5 guarda os buffers por gid
  const ccx = cx, ccy = cy, ccz = cz;
  const Pt = (u, v, z) => createVector(x0 + dx * u + qx * v - ccx, y0 + dy * u + qy * v - ccy, z - ccz);
  const quad = (p, nm, sh, col = [1, 1, 1]) => {
    const i = g.vertices.length;
    p.forEach((v, k) => { g.vertices.push(v); g.vertexNormals.push(createVector(...nm)); g.vertexColors.push(sh[k] * col[0], sh[k] * col[1], sh[k] * col[2], 1); });
    g.faces.push([i, i + 1, i + 2], [i, i + 2, i + 3]);
  };
  for (let j = 0; j <= n; j++) {
    const u0 = j * S, u1 = j < n ? u0 + S : u0 + W, zt = z0 + Math.min(j + 1, n) * H, e = j < n && !(a === 0 && j === 0) ? 0.78 : 1, f0 = a === 0 && j === 0;   // f0: primeiro degrau do circuito (costura)
    quad([Pt(u0, -hw, zt), Pt(u1, -hw, zt), Pt(u1, hw, zt), Pt(u0, hw, zt)], f0 ? [1, 0, 0] : [0, 0, 1], [e, 1, 1, e]);          // piso
    for (const sg of [1, -1])                                                                                     // laterais
      quad([Pt(u0, sg * hw, zt - T), Pt(u1, sg * hw, zt - T), Pt(u1, sg * hw, zt), Pt(u0, sg * hw, zt)], f0 && sg === 1 ? [1, 0, 0] : [qx * sg, qy * sg, 0], [1, 1, 1, 1]);   // costura: mesmo tom da parede lateral do último patamar
    if (j < n) quad([Pt(u0, -hw, zt - H), Pt(u0, hw, zt - H), Pt(u0, hw, zt), Pt(u0, -hw, zt)], [-dx, -dy, 0], [1, 1, 1, 1]);   // espelho
    else quad([Pt(u1, -hw, zt - T), Pt(u1, hw, zt - T), Pt(u1, hw, zt), Pt(u1, -hw, zt)], [dx, dy, 0], [1, 1, 1, 1]);          // frente do patamar
  }
  // Estantes baixas: livros em pé nas bordas. O padrão depende só do índice do bloco no circuito (0..35),
  // então o bloco 36 (virtual) equivale ao 0 e a emenda continua invisível.
  const base = [0, 11, 22, 29][a];
  const caixa = (u0, u1, v0, v1, z0, z1, c) => {
    quad([Pt(u0, v0, z1), Pt(u1, v0, z1), Pt(u1, v1, z1), Pt(u0, v1, z1)], [0, 0, 1], [1, 1, 1, 1], c);                // topo
    for (const sg of [1, -1]) {
      const v = sg > 0 ? v1 : v0, u = sg > 0 ? u1 : u0;
      quad([Pt(u0, v, z0), Pt(u1, v, z0), Pt(u1, v, z1), Pt(u0, v, z1)], [qx * sg, qy * sg, 0], [0.62, 0.62, 1, 1], c);      // lombada (mais escura embaixo)
      quad([Pt(u, v0, z0), Pt(u, v1, z0), Pt(u, v1, z1), Pt(u, v0, z1)], [dx * sg, dy * sg, 0], [0.62, 0.62, 1, 1], c);      // cabeceira
    }
  };
  const livro = (u0, u1, v0, v1, zt, id) => caixa(u0, u1, v0, v1, zt, zt + 8 + rnd(id + 0.5) * 7, CORES[Math.floor(rnd(id) * CORES.length)]);
  for (let j = 0; j <= n; j++) {
    const u0 = j * S, u1 = j < n ? u0 + S : u0 + W, zt = z0 + Math.min(j + 1, n) * H, m = j < n ? 5 : 10, w = (u1 - u0) / m, gi = base + j, id = gi * 40;
    const lamp = j < n && gi % 4 === 1, livre = reg && j < n && CAND.includes(gi);   // lugar livre: o livro é desenhado à parte (pode virar dourado)
    for (let k = 0; k < m; k++) {
      const ua = u0 + k * w + 0.5, ub = u0 + (k + 1) * w - 0.5;
      if (k === 2 && lamp) { if (reg) LAMP.push({ gi, a, F: Pt, u: (ua + ub) / 2, v: -hw + 4, zt, alt: 22, hv: -hw + 12, hr: 11, b: 0 }); }   // luminária de estante
      else if (k === 2 && livre) SLOT[gi] = { a, F: Pt, ua, ub, v0: -hw + 1, v1: -hw + 7, zt, id: id + k, hw };
      else livro(ua, ub, -hw + 1, -hw + 7, zt, id + k);                                                                   // borda direita (externa)
      if (j < n) livro(ua, ub, hw - 7, hw - 1, zt, id + 15 + k);                                                          // borda esquerda (no patamar, o próximo lance sai por ali)
      if (j === n) livro(u1 - 7, u1 - 1, -hw + k * W / m + 0.5, -hw + (k + 1) * W / m - 0.5, zt, id + 30 + k);           // frente do patamar
    }
    if (j === n && reg) LAMP.push({ gi, a, F: Pt, u: u1 - 13, v: -hw + 13, zt, alt: 26, hv: -hw + 13, hr: 13, b: 0, pouso: true });   // luminária do patamar
  }
  return g;
}
function rnd(i) { const v = Math.sin(i * 127.1 + 311.7) * 43758.5; return v - Math.floor(v); }

// Caixa unitária com o mesmo degradê das lombadas (mais escura embaixo) e poça de luz unitária (leque, brilho no centro).
function geometriasUnitarias() {
  CUBO = new p5.Geometry(); CUBO.gid = "cubo" + (gidN++);
  const q = (p, nm, s) => {
    const i = CUBO.vertices.length;
    p.forEach((v, k) => { CUBO.vertices.push(createVector(...v)); CUBO.vertexNormals.push(createVector(...nm)); CUBO.vertexColors.push(s[k], s[k], s[k], 1); });
    CUBO.faces.push([i, i + 1, i + 2], [i, i + 2, i + 3]);
  };
  const h = 0.5, g = [0.62, 0.62, 1, 1];
  q([[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]], [0, 0, 1], [1, 1, 1, 1]);
  q([[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h]], [0, -1, 0], g);
  q([[-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]], [0, 1, 0], g);
  q([[-h, -h, -h], [-h, h, -h], [-h, h, h], [-h, -h, h]], [-1, 0, 0], g);
  q([[h, -h, -h], [h, h, -h], [h, h, h], [h, -h, h]], [1, 0, 0], g);
  HALO = new p5.Geometry(); HALO.gid = "halo" + (gidN++);
  HALO.vertices.push(createVector(0, 0, 0)); HALO.vertexNormals.push(createVector(0, 0, 1)); HALO.vertexColors.push(2, 2, 2, 1);
  for (let k = 0; k < 16; k++) { const t = k / 16 * TWO_PI; HALO.vertices.push(createVector(cos(t), sin(t), 0)); HALO.vertexNormals.push(createVector(0, 0, 1)); HALO.vertexColors.push(1, 1, 1, 1); }
  for (let k = 0; k < 16; k++) HALO.faces.push([0, 1 + k, 1 + (k + 1) % 16]);
}

// ---------- caminho (linha central do caminhar) ----------
function caminho(B, virt, principal) {
  const P = [...B.map((q) => [q[0], q[1], q[2], q[5], Math.min(q[3], q[4]) / 2, q[3], q[4]]), [...virt, S / 2, S, W]];   // [x, y, z, lance, meia-extensão do bloco]
  const cum = [0];
  for (let i = 0; i < P.length - 1; i++) cum.push(cum[i] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]));
  const vn = P.map((_, i) => {                                     // normal lateral por vértice, com quina (miter) nos cantos
    const sn = (k) => { const a = P[k], b = P[k + 1], hx = b[0] - a[0], hy = b[1] - a[1], m = Math.hypot(hx, hy) || 1; return [-hy / m, hx / m]; };
    const n0 = sn(Math.max(i - 1, 0)), n1 = sn(Math.min(i, P.length - 2));
    let mx = n0[0] + n1[0], my = n0[1] + n1[1]; const m = Math.hypot(mx, my) || 1; mx /= m; my /= m;
    const c = Math.max(mx * n1[0] + my * n1[1], 0.5);
    return [mx / c, my / c];
  });
  return { P, cum, vn, L: cum[cum.length - 1], cx, cy, cz, principal };
}
function centro(B) {
  const mn = (f) => Math.min(...B.map(f)), mx = (f) => Math.max(...B.map(f));
  cx = (mn((q) => q[0] - q[3] / 2) + mx((q) => q[0] + q[3] / 2)) / 2;
  cy = (mn((q) => q[1] - q[4] / 2) + mx((q) => q[1] + q[4] / 2)) / 2;
  cz = (mn((q) => q[2] - T) + mx((q) => q[2])) / 2;
}

// ---------- outras realidades: estruturas impossíveis ao fundo ----------
// Cada anel tem a razão passo/subida que faz o seu D ficar paralelo à mesma visão ideal (az 45°, el 60°):
// s = 2(n1+n3)h / (√6 (n1-n3)). Assim todas fecham no mesmo ponto de vista e se desfazem juntas ao girar.
function construir(n1, n3) {
  const sv = [S, N1, N3, cx, cy, cz];
  N1 = n1; N3 = n3; S = H * 2 * (n1 + n3) / (Math.sqrt(6) * (n1 - n3));
  const { b: B, virt } = blocos();
  centro(B);
  const g = [0, 1, 2, 3].map((a) => fita(a, B, false)), C = caminho(B, virt, false);
  [S, N1, N3, cx, cy, cz] = sv;
  return { g, C };
}
// Triângulo de Penrose: três barras (x, y, z) cujo fim fica deslocado em (L, L, √6 L), paralelo à visão ideal.
function tribar() {
  const c = 34, L = 190, Z = Math.sqrt(6) * L, o = [L / 2, L / 2, Z / 2];
  const g = buildGeometry(() => {
    push(); translate(L / 2 - o[0], -o[1], -o[2]); box(L + c, c, c); pop();
    push(); translate(L - o[0], L / 2 - o[1], -o[2]); box(c, L + c, c); pop();
    push(); translate(L - o[0], L - o[1], Z / 2 - o[2]); box(c, c, Z + c); pop();
  });
  g.computeNormals();
  g.vertexColors = new Array(g.vertices.length * 4).fill(1);
  return { g: [g], C: null };
}
function criarMundos() {
  VV = dir(AZ0, EL0); VR = [-sin(AZ0), cos(AZ0), 0]; VU = [-sin(EL0) * cos(AZ0), -sin(EL0) * sin(AZ0), cos(EL0)];   // eixos da tela no ponto ideal
  const a84 = construir(8, 4), a93 = construir(9, 3), a146 = construir(14, 6), a75 = construir(7, 5), tri = tribar(), tri2 = tribar(), ppal = { g: arms, C: CM };
  // f = posição na tela como fração da meia-largura e meia-altura visíveis; pr = profundidade atrás da peça principal
  return [
    { ...a84, esc: 0.45, f: [-0.85, -0.65], pr: 700, haze: 0.3 },
    { ...a93, esc: 0.36, f: [0.85, -0.7], pr: 900, haze: 0.45 },
    { ...tri, esc: 0.3, f: [-0.9, 0.55], pr: 1000, haze: 0.5 },
    { ...a146, esc: 0.28, f: [0.9, 0.6], pr: 1200, haze: 0.55 },
    { ...ppal, esc: 0.2, f: [0, -0.9], pr: 1400, haze: 0.65 },                      // torre: o anel principal, empilhado duas vezes
    { ...ppal, esc: 0.2, f: [0, -0.9], pr: 1400, dz: 72, haze: 0.65 },
    { ...tri2, esc: 0.2, f: [-0.3, 0.9], pr: 1500, haze: 0.7 },
    { ...a75, esc: 0.24, f: [0.45, 0.9], pr: 1600, haze: 0.75 },
    { ...a84, esc: 0.18, f: [-0.97, -0.03], pr: 1800, haze: 0.85 },
  ];
}
function coresFundo() {                                                // dia e noite: fundo e silhuetas
  const bg = mixv([.09, .063, .039], [.804, .722, .58], dia), sil = mixv([.34, .24, .15], [.27, .19, .13], dia);
  return { bg, sil };
}
function lugarMundo(m, sc) {
  const hx = width / 2 / sc, hy = height / 2 / sc;                     // meia-largura e meia-altura visíveis, em unidades do modelo
  return [0, 1, 2].map((i) => VR[i] * m.f[0] * hx + VU[i] * m.f[1] * hy - VV[i] * m.pr + (i === 2 ? (m.dz || 0) : 0));
}
function fundo(sc) {
  const { bg, sil } = coresFundo();
  sh.setUniform("uMix", 0); sh.setUniform("uMatiz", [1, 1, 1]); sh.setUniform("uFog", 0.9); sh.setUniform("uSombra", 0);
  sh.setUniform("uCol", [1, 1, 1]); sh.setUniform("uModo", 0); sh.setUniform("uLuz", 1);
  mundos.forEach((m, mi) => {
    const fc = sil.map((c, i) => c + (bg[i] - c) * m.haze);           // mais longe, mais perto da cor do fundo
    sh.setUniform("uFogCol", fc);
    const p = lugarMundo(m, sc);
    push(); translate(p[0], p[1], p[2]); scale(m.esc);
    for (const g of m.g) model(g);
    const mig = ag.filter((a) => a.mundo === mi);                     // monges que atravessaram para esta realidade
    if (mig.length) {
      resetShader(); noStroke();
      const k = 0.35 + 0.4 * m.haze;
      for (const a of mig) {
        const q = pos(a.s, a.l, m.C), base = a.d > 0 ? TINTA : QUENTE;
        pessoa(q[0], q[1], q[2], color(...mixv(base, fc, k).map((v) => v * 255)), a.rot ?? rumbo(a.s, a.d, m.C), false, a.fase, 1);
      }
      shader(sh);
    }
    pop();
  });
}

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  sh = createShader(VERT, FRAG);
  shP = createShader(VERT_P, FRAG_P);
  try { fb = createFramebuffer({ width: 2048, height: 2048, density: 1, antialias: false, textureFiltering: NEAREST, depth: true }); }
  catch (e) { console.warn("sem mapa de sombras:", e); fb = null; }
  const { b: B, virt } = blocos();
  // Lugares onde um livro dourado pode surgir: degraus (não patamares), sem luminária, fora do primeiro degrau (a costura).
  CAND = B.map((_, i) => i).filter((i) => i > 0 && !POUSOS.includes(i) && i % 4 !== 1);
  centro(B);
  arms = [0, 1, 2, 3].map((a) => fita(a, B, true));
  CM = caminho(B, virt, true); L = CM.L;
  geometriasUnitarias();
  mundos = criarMundos();
  livros = [3, 8, 14, 20, 26, 31].map((b) => ({ b, uso: 0, desde: 0 }));
  ph = [new Float32Array((CM.P.length - 1) * 3), new Float32Array((CM.P.length - 1) * 3)];   // feromônio: [população][célula*3 + faixa]
  for (let i = 0; i < 40; i++) ag.push({ s: random(L), l: random(-20, 20), v: 0, v0: random(20, 32), d: i % 2 ? 1 : -1, fase: random(), mundo: null });
  dia = matchMedia("(prefers-color-scheme: dark)").matches ? 0 : 1; faseDia = dia ? 0 : 0.5;
  const sl = (id, f) => document.getElementById(id).addEventListener("input", (e) => f(e.target.value / 100));
  sl("sl", (v) => { rev = v; }); sl("vi", (v) => { vies = v; }); sl("fe", (v) => { stig = v; }); sl("le", (v) => { leitura = v; });
  sl("co", (v) => { cont = v; if (hy && hy.ativo) pararHisterese("interrompida pelo slider"); });
  sl("de", (v) => { desg = v; }); sl("mi", (v) => { migr = v; });
  const aj = (id, tx, nome, f) => document.getElementById(id).addEventListener("input", (e) => {
    const g = e.target.value / 10; f(g * PI / 180);
    document.getElementById(tx).textContent = nome + " " + (g >= 0 ? "+" : "") + g.toFixed(1) + "°"; voltando = true;
  });
  aj("ja", "ta", "az", (r) => { AZ0 = AZB + r; });
  aj("je", "te", "el", (r) => { EL0 = ELB + r; });
  document.getElementById("som").addEventListener("click", () => Som.alternar());
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function mouseDragged(e) {
  if (e && e.target && e.target.tagName !== "CANVAS") return;
  voltando = false; az -= movedX * 0.006; el = constrain(el + movedY * 0.006, 0.15, 1.45);
}
function keyPressed() {
  if (document.activeElement && document.activeElement.tagName === "INPUT" && (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW)) return;
  const k = typeof key === "string" ? key.toLowerCase() : "";
  if (k === "p") ortogonal = !ortogonal;
  if (k === "r") voltando = true;
  if (k === "t") tela = !tela;
  if (k === "e") exportarCSV();
  if (k === "h") hy && hy.ativo ? pararHisterese("interrompida") : iniciarHisterese();
  if (k === "k") mostrarFaixas = !mostrarFaixas;
  if (k === "s") sombras = !sombras;
  if (k === "n") ciclo = !ciclo;
  if (k === "m") Som.alternar();
}

const dir = (a, e) => [cos(e) * cos(a), cos(e) * sin(a), sin(e)];
const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function erroAngular() {
  const u = dir(az, el), v = dir(AZ0, EL0);
  return Math.acos(constrain(u[0] * v[0] + u[1] * v[1] + u[2] * v[2], -1, 1));
}
const desloc = (a) => (a - 1.5) * 90 * rev;                       // revelar: lances se afastam na vertical
const setSlider = (id, v) => { const e = document.getElementById(id); e.value = Math.round(v * 100); };

// ---------- agentes: regras locais, sem coordenação global ----------
const R = 4.6, LOOK = 70, LIM = W / 2 - R - 6;
const ouro = (c) => livros.findIndex((b) => b.b === c);
function atualizar(dt) {
  tSim += dt;
  const rx = -sin(az), ry = cos(az), ux = -sin(el) * cos(az), uy = -sin(el) * sin(az), uz = cos(el);
  const ativos = ag.filter((a) => a.mundo === null);
  for (const a of ativos) { const p = pos(a.s, a.l); a.sx = rx * p[0] + ry * p[1]; a.sy = ux * p[0] + uy * p[1] + uz * p[2]; }   // posição na tela
  sobrep = 0;
  for (const a of ativos) {
    let freio = 1, fl = (random() - 0.5) * 0.6 - a.d * vies * 0.9;   // ruído + viés opcional de manter a direita
    for (const b of ativos) {
      if (b === a) continue;
      let ds = (((b.s - a.s) % L) + L) % L; if (ds > L / 2) ds -= L;
      const frente = ds * a.d, dl = b.l - a.l;
      if (Math.abs(ds) < R * 2 && Math.abs(dl) < R * 2) {
        sobrep += 0.5;
        fl += (a.l >= b.l ? 1 : -1) * 3; a.s -= Math.sign(ds || random() - 0.5) * 30 * dt;   // repulsão de contato
      }   // sobreposição física (cada par conta uma vez)
      if (frente <= 0 || frente > LOOK || Math.abs(dl) > R * 2.8) continue;
      if (tela && rev < 0.02 && Math.hypot(a.sx - b.sx, a.sy - b.sy) > LOOK) continue;   // percepção pela tela: só vê quem está perto na projeção
      const prox = 1 - frente / LOOK;
      fl += (dl >= 0 ? -1 : 1) * prox * 2.2;                        // desvia para o lado com mais espaço
      if (Math.abs(dl) < R * 2.1) freio = Math.min(freio, Math.max(b.d === a.d || b.v < 3 ? 0 : 0.3, (frente - R * 2.2) / (LOOK * 0.7)));
    }
    const c = celula(a.s), bi = constrain(floor((a.l + LIM) / (2 * LIM) * 3), 0, 2), own = a.d > 0 ? 0 : 1, Kc = CM.P.length - 1;
    a.cd = (a.cd || 0) - dt;                                         // leitura: parar diante do livro especial (gera filas por trás)
    if (a.ler > 0) {
      a.tmax -= dt; if (a.tmax <= 0) { a.ler = 0; a.chegou = false; }   // segurança: desiste se não conseguir chegar
      const resta = (a.alvo - a.s) * a.d;                              // distância que falta até o ponto de leitura
      if (resta > 1) freio = Math.min(freio, Math.min(1, resta / 12)); // aproxima-se desacelerando
      else {                                                           // chegou: lê
        freio = 0; a.ler -= dt;
        if (!a.chegou) { a.chegou = true; a.pag = random(1, 2.5); Som.pagina(a); }
        a.pag -= dt; if (a.pag <= 0) { a.pag = random(1.8, 3.5); Som.pagina(a); }
        if (a.ler <= 0) { a.chegou = false; usarLivro(a.livro); }      // terminou a leitura: o livro se desgasta
      }
      fl += (-LIM - a.l) / LIM * 3;                                    // vai para o lado da estante
    }
    else if (c !== a.cel && ouro(c) >= 0 && a.cd <= 0 && random() < pLer(a, ativos)) {   // ao entrar na célula do livro dourado, decide se para
      const ocup = ativos.filter((b) => b !== a && b.ler > 0 && b.cel === c).length;
      if (ocup < 2) { a.ler = random(3, 8); a.cd = 20; a.tmax = 20; a.livro = c; a.chegou = false; a.alvo = CM.cum[c] + ocup * 2.6 * R * (a.d > 0 ? -1 : 1); }   // no máximo 2 leitores por livro, lado a lado
    }
    a.cel = c;
    if (stig > 0) {                                                  // estigmergia: segue o rastro da própria população, foge do oposto
      let melhor = bi, melhorSc = -1e9;
      for (let k = 0; k < 3; k++) {
        const cf = (c + a.d + Kc) % Kc, sco = ph[own][cf * 3 + k] - 1.2 * ph[1 - own][cf * 3 + k];
        if (sco > melhorSc) { melhorSc = sco; melhor = k; }
      }
      fl += (((melhor + 0.5) / 3) * 2 * LIM - LIM - a.l) / LIM * stig * 3;
    }
    ph[own][c * 3 + bi] += dt;                                       // deposita feromônio na célula atual
    a.v += (a.v0 * freio - a.v) * min(1, dt * 3);
    a.l = constrain(a.l + fl * 22 * dt, -LIM, LIM);
    a.s += a.d * a.v * dt;
    passo(a, dt);
    const alvo = rumbo(a.s, a.d); if (a.rot === undefined) a.rot = alvo;   // giro suave nas quinas
    a.rot += Math.atan2(Math.sin(alvo - a.rot), Math.cos(alvo - a.rot)) * min(1, dt * 8);
    if (a.s >= L || a.s < 0) {
      a.s = (a.s + L) % L; gate.push({ t: tSim, d: a.d });
      if (migr > 0 && !(a.ler > 0) && random() < migr * 0.5) migrar(a);   // na emenda, pode atravessar para outra realidade
    }
  }
  // Monges em outras realidades: caminham sozinhos pelo anel do fundo e voltam pela emenda.
  for (const a of ag) {
    if (a.mundo === null) continue;
    const C = mundos[a.mundo].C;
    a.v += (a.v0 * 0.9 - a.v) * min(1, dt * 3);
    a.s += a.d * a.v * dt; passo(a, dt, true);
    const alvo = rumbo(a.s, a.d, C); a.rot += Math.atan2(Math.sin(alvo - a.rot), Math.cos(alvo - a.rot)) * min(1, dt * 8);
    if (a.s >= C.L || a.s < 0) {
      a.s = (a.s + C.L) % C.L;
      if (--a.voltas <= 0) {                                           // volta para a biblioteca, também pela emenda
        a.flash = { mundo: a.mundo, s: a.s }; a.mundo = null; a.s = a.d > 0 ? 0.5 : L - 0.5; a.rot = undefined; a.cel = undefined;
        flashes.push({ t: tSim, s: a.s, l: a.l, mundo: null }); Som.sino(0.5);
      }
    }
  }
  for (const f of ph) for (let i = 0; i < f.length; i++) f[i] *= 1 - dt / 6;   // evaporação
  while (gate.length && tSim - gate[0].t > 10) gate.shift();
  for (const lp of LAMP) {                                            // luz que responde ao fluxo: quem passa acende a luminária
    let n = 0;
    for (const a of ativos) if (Math.abs(a.cel - lp.gi) <= 1 || (lp.gi === 35 && a.cel === 0)) n++;
    const alvo = Math.min(1, n * 0.45);
    lp.b += (alvo - lp.b) * min(1, dt * (alvo > lp.b ? 4 : 0.5));    // acende rápido, apaga devagar
  }
  if (hy && hy.ativo) passoHisterese(dt);
}
function migrar(a) {
  const op = mundos.map((m, i) => (m.C ? i : -1)).filter((i) => i >= 0);
  const mi = op[Math.floor(random(op.length))], C = mundos[mi].C;
  flashes.push({ t: tSim, s: a.s, l: a.l, mundo: null });
  a.mundo = mi; a.s = a.d > 0 ? 0 : C.L - 0.01; a.voltas = Math.ceil(random(1, 2.5)); a.ler = 0; a.chegou = false;
  a.rot = rumbo(a.s, a.d, C);
  Som.sino(0.8);
}
// Desgaste: cada leitura gasta o livro dourado. Gasto, ele vira um livro escuro comum e o dourado renasce em outro bloco.
function usarLivro(c) {
  const i = ouro(c); if (i < 0 || desg <= 0) return;
  const lv = livros[i];
  lv.uso += desg * 0.15;
  if (lv.uso >= 1) {
    gasto[c] = (gasto[c] || 0) + 1; esgotados++;
    const ocup = livros.map((b) => b.b);
    const livres = CAND.filter((k) => !ocup.includes(k) && ocup.every((o) => Math.abs(o - k) > 1));
    livres.sort((p, q) => (gasto[p] || 0) - (gasto[q] || 0) + random(-0.5, 0.5));   // prefere os blocos menos gastos
    lv.b = livres[0] ?? lv.b; lv.uso = 0; lv.desde = tSim;
    Som.sino(1);
  }
}
// Contágio da leitura: ver outros monges lendo por perto aumenta a chance de parar. Com 3 leitores à vista e contágio máximo,
// a chance triplica. No modo "tela" (tecla T), só conta quem está perto na projeção 2D.
function pLer(a, ativos) {
  let vistos = 0;
  for (const b of ativos) {
    if (b === a || !(b.ler > 0 && b.v < 3)) continue;
    let ds = (((b.s - a.s) % L) + L) % L; if (ds > L / 2) ds -= L;
    if (Math.abs(ds) > LOOK * 1.5) continue;
    if (tela && rev < 0.02 && Math.hypot(a.sx - b.sx, a.sy - b.sy) > LOOK * 1.5) continue;
    vistos++;
  }
  return Math.min(1, leitura * 0.7 * (1 + 2 * cont * Math.min(vistos, 3) / 3));
}
function passo(a, dt, longe) {                                       // fase da passada: balanço do corpo e som dos passos
  const f0 = a.fase;
  a.fase += a.v * dt / 15;
  if (!longe && Math.floor(a.fase) !== Math.floor(f0) && a.v > 4) Som.passo(a);
}
function seg(s, C) { let i = 0; while (i < C.cum.length - 2 && C.cum[i + 1] <= s) i++; return i; }
function pos(s, l, C = CM) {
  const i = seg(s, C), P = C.P, f = (s - C.cum[i]) / (C.cum[i + 1] - C.cum[i]), a = P[i], b = P[i + 1];
  const g = f * f * (3 - 2 * f), fi = a[4] / (a[4] + b[4]), w = 8 / Math.hypot(b[0] - a[0], b[1] - a[1]);
  const z = a[2] + (b[2] - a[2]) * constrain((f - fi) / w + 0.5, 0, 1);   // a altura muda exatamente na borda entre blocos
  const nx = lerp(C.vn[i][0], C.vn[i + 1][0], f), ny = lerp(C.vn[i][1], C.vn[i + 1][1], f);
  const dz = C.principal ? lerp(desloc(a[3]), desloc(b[3]), g) : 0;
  return [lerp(a[0], b[0], f) + nx * l - C.cx, lerp(a[1], b[1], f) + ny * l - C.cy, z - C.cz + dz];
}
function celula(s, C = CM) {                                         // célula (bloco) mais próxima do agente
  const i = seg(s, C), f = (s - C.cum[i]) / (C.cum[i + 1] - C.cum[i]);
  return (f < 0.5 ? i : i + 1) % (C.P.length - 1);
}
function rumbo(s, d, C = CM) {                                       // direção de caminhada (ângulo no plano do modelo)
  const i = seg(s, C), P = C.P;
  return Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]) + (d < 0 ? Math.PI : 0);
}
const QV = [[0, 1], [-1, 0], [0, -1], [1, 0]];                        // direção lateral (+l) de cada lance
function rastros() {                                                 // feromônio desenhado como marcas sobre os pisos
  if (stig <= 0) return;
  const P = CM.P;
  for (let i = 0; i < P.length - 1; i++) {
    const q = P[i], qv = QV[q[3]], alongX = q[3] % 2 === 0;
    for (let k = 0; k < 3; k++) for (let o = 0; o < 2; o++) {
      const v = constrain(ph[o][i * 3 + k] * 0.5, 0, 0.8); if (v < 0.04) continue;
      const l = ((k + 0.5) / 3) * 2 * LIM - LIM, c = o ? QUENTE : TINTA;
      push(); translate(q[0] + qv[0] * l - cx, q[1] + qv[1] * l - cy, q[2] - cz + 0.6 + desloc(q[3]));
      fill(c[0] * 255 * LUZ, c[1] * 255 * LUZ, c[2] * 255 * LUZ, v * 255);
      box(alongX ? q[5] * 0.92 : q[5] / 3 * 0.92, alongX ? q[6] / 3 * 0.92 : q[6] * 0.92, 0.4);
      pop();
    }
  }
}
function linhasFaixas() {                                            // tecla K: as faixas detectadas, desenhadas no piso de cada lance
  if (!mostrarFaixas) return;
  const P = CM.P;
  for (const fl of fx.lances) for (const c of fl.cs) {
    const cor = c.sobe > c.desce ? TINTA : QUENTE, pur = Math.max(c.sobe, c.desce) / (c.sobe + c.desce);
    fill(cor[0] * 255 * LUZ, cor[1] * 255 * LUZ, cor[2] * 255 * LUZ, 120 + 120 * pur);
    for (let i = 0; i < P.length - 1; i++) {
      const q = P[i]; if (q[3] !== fl.a) continue;
      const qv = QV[q[3]], alongX = q[3] % 2 === 0;
      push(); translate(q[0] + qv[0] * c.m - cx, q[1] + qv[1] * c.m - cy, q[2] - cz + 0.9 + desloc(q[3]));
      box(alongX ? q[5] * 0.8 : 2.2, alongX ? 2.2 : q[6] * 0.8, 0.5);
      pop();
    }
  }
}
function pessoa(x, y, z, c, rot, lendo, fase = 0, luz = LUZ) {
  const bal = Math.abs(Math.sin(fase * Math.PI)) * 0.9;             // balanço da passada
  const k = (rgb) => fill(rgb[0] * 255 * luz, rgb[1] * 255 * luz, rgb[2] * 255 * luz);
  const cc = [red(c) / 255, green(c) / 255, blue(c) / 255];
  push(); translate(x, y, z + bal); rotateZ(rot);                 // monge virado para o sentido da caminhada
  k(cc);
  push(); translate(0, 0, 4); rotateX(HALF_PI); cylinder(5.4, 8, 12, 1); pop();       // hábito (parte de baixo)
  push(); translate(0, 0, 11.5); rotateX(HALF_PI); cylinder(4, 7, 12, 1); pop();      // hábito (tronco)
  k(CORDA);
  push(); translate(0, 0, 8); rotateX(HALF_PI); cylinder(4.3, 1.2, 12, 1); pop();    // cordão
  push(); translate(3.6, 0, 9.5); sphere(1.3, 6, 5); pop();                           // mãos
  if (lendo) { k([.94, .91, .8]); push(); translate(4.4, 0, 11); rotateY(-0.6); box(3, 3.4, 0.7); pop(); }   // livro aberto nas mãos
  k(cc);
  push(); translate(-1.1, 0, 15.6); sphere(4.3, 10, 8); pop();                        // capuz
  k(PELE);
  translate(0.9, 0, 16.2); sphere(3.2, 10, 8); pop();                                 // rosto
}

// ---------- objetos dinâmicos: livros (comuns, dourados, gastos), luminárias e poças de luz ----------
function caixaD(F, a, u0, u1, v0, v1, z0, z1, col, prof) {
  const p = F(u0, v0, z0), q = F(u1, v1, z1);
  if (!prof) sh.setUniform("uCol", col);
  push(); translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2 + desloc(a)); scale(Math.abs(q.x - p.x), Math.abs(q.y - p.y), Math.abs(q.z - p.z)); model(CUBO); pop();
}
function haloD(F, a, u, v, z, r, glow, col) {
  const p = F(u, v, z + 0.2);
  sh.setUniform("uModo", 1); sh.setUniform("uGlow", glow); sh.setUniform("uCol", col);
  push(); translate(p.x, p.y, p.z + desloc(a)); scale(r, r, 1); model(HALO); pop();
  sh.setUniform("uModo", 0);
}
function dinamicos(prof) {
  const noite = 1 - dia;
  for (const gi of CAND) {
    const s = SLOT[gi]; if (!s) continue;
    const i = ouro(gi);
    if (i >= 0) {                                                    // livro dourado, que escurece com o uso
      const u = livros[i].uso, cor = mixv([1.7, 1.35, .5], [.42, .3, .2], u), lam = mixv([2.6, 2, .7], [.9, .75, .5], u);
      const um = (s.ua + s.ub) / 2, vm = (s.v0 + s.v1) / 2;
      caixaD(s.F, s.a, s.ua - 1, s.ub + 1, s.v0, s.v1 + 3, s.zt, s.zt + 24, cor, prof);
      caixaD(s.F, s.a, um - 2.5, um + 2.5, vm - 2.5, vm + 2.5, s.zt + 24, s.zt + 30, lam.map((v) => v / LUZ), prof);   // lâmpada de leitura: não escurece à noite
      if (!prof) haloD(s.F, s.a, um, s.hw * -1 + 15, s.zt, 16 * (1.1 - 0.4 * u), (1 - 0.7 * u) * (0.8 + 0.6 * noite), [.9, .45, -.45]);
    } else {                                                         // livro comum; se já foi dourado e se gastou, fica escuro e baixo
      const g = gasto[gi] || 0, hgt = g ? 6 + rnd(gi) * 2 : 8 + rnd(s.id + 0.5) * 7;
      caixaD(s.F, s.a, s.ua, s.ub, s.v0, s.v1, s.zt, s.zt + hgt, g ? mixv([.42, .3, .2], [.22, .16, .12], Math.min(1, g / 3)) : CORES[Math.floor(rnd(s.id) * CORES.length)], prof);
    }
  }
  for (const lp of LAMP) {                                            // luminárias: poste, cabeça que brilha e poça de luz
    const g = noite * 0.55 + lp.b * (0.35 + 0.65 * noite);
    caixaD(lp.F, lp.a, lp.u - 1.5, lp.u + 1.5, lp.v - 1.5, lp.v + 1.5, lp.zt, lp.zt + lp.alt, [.35, .25, .15], prof);
    caixaD(lp.F, lp.a, lp.u - 3.2, lp.u + 3.2, lp.v - 3.2, lp.v + 3.2, lp.zt + lp.alt, lp.zt + lp.alt + 6, mixv([.75, .66, .5], [2.4, 1.95, 1.05], Math.min(1, g * 1.2)).map((v) => v / LUZ), prof);
    if (!prof && g > 0.02) haloD(lp.F, lp.a, lp.u, lp.hv, lp.zt, lp.hr * (0.8 + 0.7 * g), g, [.55, .4, .05]);
  }
}
function lampejos() {                                                // passagem entre realidades: um anel de luz na emenda
  flashes = flashes.filter((f) => tSim - f.t < 0.8);
  for (const f of flashes) {
    const k = (tSim - f.t) / 0.8, p = pos(f.s, f.l);
    sh.setUniform("uModo", 1); sh.setUniform("uGlow", (1 - k) * 1.6); sh.setUniform("uCol", [.6, .7, 1]);
    push(); translate(p[0], p[1], p[2] + 0.4); scale(6 + 20 * k, 6 + 20 * k, 1); model(HALO); pop();
  }
  sh.setUniform("uModo", 0);
}

// ---------- sombras projetadas: mapa de profundidade a partir da luz (sol ou lua, conforme a hora) ----------
const EXT = 330, DEP = 1400;
function eixosLuz() {
  const ang = faseDia * TWO_PI, e = 0.95 + 0.25 * Math.cos(ang);    // a luz gira com o dia
  const a = AZB + 2.2 + ang;
  Ld = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
  let r = [-Ld[1], Ld[0], 0]; const m = Math.hypot(r[0], r[1]) || 1; r = [r[0] / m, r[1] / m, 0];
  const u = [Ld[1] * r[2] - Ld[2] * r[1], Ld[2] * r[0] - Ld[0] * r[2], Ld[0] * r[1] - Ld[1] * r[0]];
  return { r, u };
}
function uniformesLuz(s, sc, E) {
  const k = 1 / sc;                                                  // inversa de rotateX(HALF_PI)·scale(sc): mundo do p5 → modelo (Z para cima)
  s.setUniform("uW2M", [k, 0, 0, 0, 0, 0, -k, 0, 0, k, 0, 0, 0, 0, 0, 1]);
  s.setUniform("uLr", E.r); s.setUniform("uLu", E.u); s.setUniform("uLd", Ld); s.setUniform("uExt", EXT); s.setUniform("uDep", DEP);
}
function passoSombra(sc, E) {
  fb.begin();
  background(255);
  push(); rotateX(HALF_PI); scale(sc);
  shader(shP); uniformesLuz(shP, sc, E); noStroke();
  for (let a = 0; a < 4; a++) { push(); translate(0, 0, desloc(a)); model(arms[a]); pop(); }
  dinamicos(true);
  for (const a of ag) if (a.mundo === null) { const p = pos(a.s, a.l); pessoa(p[0], p[1], p[2], color(0), a.rot ?? rumbo(a.s, a.d), false, a.fase); }
  pop();
  fb.end();
}

// ---------- métricas ----------
// Faixas por k-means 1D na posição lateral, lance por lance; k escolhido pela silhueta (k = 1 se nenhuma separação é clara).
function kmeans1(xs, k) {
  const o = [...xs].sort((a, b) => a - b);
  let c = Array.from({ length: k }, (_, i) => o[Math.floor((i + 0.5) / k * o.length)]), lab = [];
  for (let it = 0; it < 15; it++) {
    lab = xs.map((x) => { let b = 0; for (let j = 1; j < k; j++) if (Math.abs(x - c[j]) < Math.abs(x - c[b])) b = j; return b; });
    c = c.map((cj, j) => { const g = xs.filter((_, i) => lab[i] === j); return g.length ? g.reduce((t, v) => t + v, 0) / g.length : cj; });
  }
  return { c, lab };
}
function silhueta(xs, lab, k) {
  let tot = 0;
  for (let i = 0; i < xs.length; i++) {
    const md = (j) => { let t = 0, n = 0; for (let q = 0; q < xs.length; q++) if (q !== i && lab[q] === j) { t += Math.abs(xs[q] - xs[i]); n++; } return n ? t / n : null; };
    const a = md(lab[i]); if (a === null) continue;
    let b = Infinity; for (let j = 0; j < k; j++) if (j !== lab[i]) { const v = md(j); if (v !== null) b = Math.min(b, v); }
    if (b < Infinity) tot += (b - a) / Math.max(a, b, 1e-6);
  }
  return tot / xs.length;
}
// Referência do acaso: o percentil 95 da silhueta de n posições uniformes (sem faixa nenhuma), calculado uma vez por (n, k).
const ACASO = {};
function acaso(n, k) {
  const ch = n + "," + k;
  if (ACASO[ch] === undefined) {
    const ss = [];
    for (let t = 0; t < 200; t++) { const xs = Array.from({ length: n }, () => Math.random()); ss.push(silhueta(xs, kmeans1(xs, k).lab, k)); }
    ss.sort((p, q) => p - q); ACASO[ch] = ss[Math.floor(ss.length * 0.95)];
  }
  return ACASO[ch];
}
function detectarFaixas(ativos) {
  const lances = [];
  let somaPur = 0, nTot = 0;
  for (let a = 0; a < 4; a++) {
    const g = ativos.filter((m) => CM.P[m.cel ?? 0][3] === a), xs = g.map((m) => m.l);
    if (xs.length < 4) continue;
    let melhor = { k: 1, c: [xs.reduce((t, v) => t + v, 0) / xs.length], lab: xs.map(() => 0) }, folga = 0;
    for (let k = 2; k <= Math.min(4, Math.floor(xs.length / 2)); k++) {
      const r = kmeans1(xs, k), s = silhueta(xs, r.lab, k) - acaso(xs.length, k);   // quanto a separação supera a de uma multidão ao acaso
      if (s > folga) { folga = s; melhor = { k, ...r }; }
    }
    const cs = melhor.c.map((m, j) => ({ m, sobe: g.filter((q, i) => melhor.lab[i] === j && q.d > 0).length, desce: g.filter((q, i) => melhor.lab[i] === j && q.d < 0).length })).filter((c) => c.sobe + c.desce > 0);
    somaPur += cs.reduce((t, c) => t + Math.max(c.sobe, c.desce), 0); nTot += xs.length;
    lances.push({ a, k: cs.length, cs });
  }
  const ks = lances.map((l) => l.k).sort((p, q) => p - q);
  return { k: ks.length ? ks[Math.floor(ks.length / 2)] : 1, pur: nTot ? somaPur / nTot * 100 : 0, lances };
}
function medir() {
  const ativos = ag.filter((a) => a.mundo === null);
  const up = ativos.filter((a) => a.d > 0), dn = ativos.filter((a) => a.d < 0), m = (g, k) => g.length ? g.reduce((t, a) => t + a[k], 0) / g.length : 0;
  const seg = Math.abs(m(up, "l") - m(dn, "l")) / (2 * LIM) * 100;
  const ret = ativos.filter((a) => a.v < 0.35 * a.v0).length, lend = ativos.filter((a) => a.ler > 0 && a.v < 3).length, nMig = ag.length - ativos.length;
  fx = detectarFaixas(ativos);
  metrica = "Fluxo: " + gate.length + "/10 s · vel.: " + m(ativos, "v").toFixed(0) + " · segregação: " + seg.toFixed(0) + "% · faixas: " + fx.k + " (pureza " + fx.pur.toFixed(0) + "%)" +
    " · retidos: " + ret + " · lendo: " + lend + " · sobrep.: " + Math.round(sobrep) + (nMig ? " · em outras realidades: " + nMig : "") +
    (esgotados ? " · livros gastos: " + esgotados : "") + " · vizinhança: " + (tela ? "tela" : "mundo") + (subpassos > 1 ? " · simulação ×" + subpassos : "");
  document.getElementById("met").textContent = metrica;
  Som.atualizar(gate.length, ret + lend, lend);
  if (hy && hy.ativo) setSlider("co", cont);
  if (tSim - ultHist >= 1) {                                         // uma amostra por segundo de simulação, para o gráfico e o CSV
    ultHist = tSim;
    hist.push({ t: Math.round(tSim), seg: +seg.toFixed(1), fluxo: gate.length, ret, lend, vel: +m(ativos, "v").toFixed(1), stig, vies, leit: leitura, cont, tela: tela ? 1 : 0,
      faixas: fx.k, pur: +fx.pur.toFixed(1), mig: nMig, migr, desg, gastos: esgotados, n: ativos.length, dia: +dia.toFixed(2) });
    if (hist.length > 180) hist.shift();
    if (hy && hy.ativo) hy.pts.push({ c: cont, r: ret / Math.max(1, ativos.length), fase: hy.fase });
    grafico(); graficoHisterese();
  }
}
// Gráfico: segregação e retidos ao longo do tempo; as faixas coloridas marcam quando cada mecanismo estava ligado.
const LEG = [["stig", "rgba(90,150,110,.28)", "ferom."], ["vies", "rgba(190,140,60,.28)", "viés"], ["leit", "rgba(120,100,180,.28)", "leit."], ["cont", "rgba(200,90,130,.3)", "cont."], ["migr", "rgba(80,130,200,.28)", "migr."], ["desg", "rgba(130,90,60,.3)", "desg."]];
function grafico() {
  const cv = document.getElementById("graf"), g = cv.getContext("2d"), Wc = cv.width, Hc = cv.height, N = hist.length;
  if (!g || N < 2) return;
  const css = getComputedStyle(document.documentElement), fg = css.getPropertyValue("--fg").trim(), no = css.getPropertyValue("--no").trim();
  g.clearRect(0, 0, Wc, Hc);
  const x = (i) => 8 + i / (N - 1) * (Wc - 16), y = (v) => Hc - 20 - Math.min(v, 100) / 100 * (Hc - 40);
  const nb = LEG.length, hb = (Hc - 34) / nb;
  LEG.forEach(([k, cor], j) => { g.fillStyle = cor; for (let i = 0; i < N; i++) if (hist[i][k] > 0) g.fillRect(x(i) - 1, 14 + j * hb, (Wc - 16) / (N - 1) + 1, hb); });
  const linha = (f, cor, tr) => { g.strokeStyle = cor; g.lineWidth = 1.6; g.setLineDash(tr ? [3, 3] : []); g.beginPath(); hist.forEach((h, i) => (i ? g.lineTo(x(i), y(f(h))) : g.moveTo(x(i), y(f(h))))); g.stroke(); };
  linha((h) => h.seg, fg); linha((h) => h.ret / Math.max(1, h.n) * 100, no); linha((h) => h.pur, fg, true);
  g.setLineDash([]);
  g.font = "11px Georgia, serif"; g.fillStyle = fg; g.fillText("segregação (%)", 8, 11); g.fillText("- - pureza das faixas", 190, 11); g.fillStyle = no; g.fillText("retidos (%)", 100, 11);
  let lx = 8; g.fillStyle = fg; g.fillText("faixas:", lx, Hc - 5); lx += 38;
  for (const [, cor, nome] of LEG) { g.fillStyle = cor.replace(/[\d.]+\)$/, ".8)"); g.fillRect(lx, Hc - 13, 8, 8); g.fillStyle = fg; g.fillText(nome, lx + 10, Hc - 5); lx += 12 + g.measureText(nome).width + 6; }
}

// ---------- histerese: o contágio sobe devagar até a biblioteca travar e depois desce ----------
const DUR_H = 150;                                                   // segundos de simulação em cada sentido
function iniciarHisterese() {
  if (leitura < 0.05) { leitura = 0.35; setSlider("le", leitura); }
  hy = { ativo: true, fase: 1, pts: [], res: "" };
  cont = 0; setSlider("co", 0); subpassos = 3;
  document.getElementById("hst").style.display = "block";
}
function passoHisterese(dt) {
  cont = constrain(cont + hy.fase * dt / DUR_H, 0, 1);
  if (cont >= 1 && hy.fase > 0) hy.fase = -1;
  else if (cont <= 0 && hy.fase < 0) { pararHisterese(); return; }
}
function pararHisterese(motivo) {
  hy.ativo = false; subpassos = 1;
  hy.res = motivo ? "Varredura " + motivo + "." : analisarHisterese();
  setSlider("co", cont); graficoHisterese();
}
function suaviza(pts) { return pts.map((p, i) => { const j = pts.slice(Math.max(0, i - 4), i + 1); return { c: p.c, r: j.reduce((t, q) => t + q.r, 0) / j.length }; }); }
function analisarHisterese() {
  const up = suaviza(hy.pts.filter((p) => p.fase > 0)), dn = suaviza(hy.pts.filter((p) => p.fase < 0));
  if (up.length < 10 || dn.length < 10) return "Poucos dados.";
  const lim = 0.25;
  const trava = up.find((p) => p.r >= lim), destrava = [...dn].reverse().find((p) => p.r >= lim);
  let area = 0;                                                        // área entre os ramos (média por faixa de contágio)
  for (let b = 0; b < 10; b++) {
    const em = (g) => { const q = g.filter((p) => p.c >= b / 10 && p.c < (b + 1) / 10); return q.length ? q.reduce((t, p) => t + p.r, 0) / q.length : null; };
    const u = em(up), d = em(dn); if (u !== null && d !== null) area += (d - u) / 10;
  }
  if (!trava) return "A biblioteca não travou (retidos < 25%). Suba a Leitura e repita. Área do laço: " + (area * 100).toFixed(1) + " pontos.";
  return "Trava na subida em contágio ≈ " + (trava.c * 100).toFixed(0) + "%" + (destrava ? ", destrava na descida em ≈ " + (destrava.c * 100).toFixed(0) + "%" : ", não destrava na descida") +
    ". Área do laço: " + (area * 100).toFixed(1) + " pontos" + (Math.abs(area) > 0.03 ? " (há memória)." : " (quase reversível).");
}
function graficoHisterese() {
  if (!hy) return;
  const cv = document.getElementById("hst"), g = cv.getContext("2d"), Wc = cv.width, Hc = cv.height;
  const css = getComputedStyle(document.documentElement), fg = css.getPropertyValue("--fg").trim(), no = css.getPropertyValue("--no").trim(), ok = css.getPropertyValue("--ok").trim();
  g.clearRect(0, 0, Wc, Hc);
  const x = (c) => 28 + c * (Wc - 40), y = (r) => Hc - 62 - Math.min(r, 1) * (Hc - 84);
  g.strokeStyle = fg; g.globalAlpha = 0.35; g.lineWidth = 1; g.strokeRect(x(0), y(1), x(1) - x(0), y(0) - y(1)); g.globalAlpha = 1;
  for (const [f, cor] of [[1, no], [-1, ok]]) {
    const q = suaviza(hy.pts.filter((p) => p.fase === f)); if (q.length < 2) continue;
    g.strokeStyle = cor; g.lineWidth = 1.8; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(x(p.c), y(p.r)) : g.moveTo(x(p.c), y(p.r)))); g.stroke();
  }
  g.font = "11px Georgia, serif"; g.fillStyle = fg;
  g.fillText("Histerese (H): retidos × contágio" + (hy.ativo ? " · " + (hy.fase > 0 ? "subindo" : "descendo") + " " + (cont * 100).toFixed(0) + "%" : ""), 8, 12);
  g.fillText("0", x(0) - 3, y(0) + 12); g.fillText("contágio →", x(0.5) - 24, y(0) + 12); g.fillText("100%", x(1) - 22, y(0) + 12);
  g.fillStyle = no; g.fillText("subida", 8, y(0.85)); g.fillStyle = ok; g.fillText("descida", 8, y(0.7));
  g.fillStyle = fg;
  const txt = hy.res || "", lin = []; let cur = "";
  for (const w of txt.split(" ")) { if (g.measureText(cur + " " + w).width > Wc - 16) { lin.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; }
  if (cur) lin.push(cur);
  lin.slice(0, 3).forEach((l, i) => g.fillText(l, 8, Hc - 30 + i * 12));
}
function exportarCSV() {                                            // tecla E: baixa o histórico (não funciona dentro da página publicada)
  const baixa = (nome, txt) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv" })); a.download = nome; a.click(); };
  const cab = "t,segregacao,fluxo,retidos,lendo,velocidade,feromonio,vies,leitura,contagio,tela,faixas,pureza,migrantes,migracao,desgaste,livros_gastos,ativos,dia\n";
  baixa("metricas.csv", cab + hist.map((h) => [h.t, h.seg, h.fluxo, h.ret, h.lend, h.vel, h.stig, h.vies, h.leit, h.cont, h.tela, h.faixas, h.pur, h.mig, h.migr, h.desg, h.gastos, h.n, h.dia].join(",")).join("\n"));
  if (hy && hy.pts.length) baixa("histerese.csv", "contagio,retidos_frac,ramo\n" + hy.pts.map((p) => [p.c.toFixed(3), p.r.toFixed(3), p.fase > 0 ? "subida" : "descida"].join(",")).join("\n"));
}

// ---------- som: Web Audio (passos, murmúrio, páginas, sinos), sintetizado na hora ----------
const Som = {
  ctx: null, on: false, cota: 0, ultT: 0,
  iniciar() {
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.mestre = C.createGain(); this.mestre.gain.value = 0.9; this.mestre.connect(C.destination);
    const ir = C.createBuffer(2, C.sampleRate * 2.6, C.sampleRate);       // reverberação de nave de pedra: ruído que decai
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    this.rev = C.createConvolver(); this.rev.buffer = ir; this.molhado = C.createGain(); this.molhado.gain.value = 0.45;
    this.rev.connect(this.molhado); this.molhado.connect(this.mestre);
    this.ruido = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
    const d = this.ruido.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.5 + b * 3; }   // ruído com mais grave
    this.vPassos = C.createGain(); this.vPassos.gain.value = 0.5; this.vPassos.connect(this.mestre); this.vPassos.connect(this.rev);
    // murmúrio: ruído em laço passando por três formantes que mudam devagar, como vozes baixas ao longe
    const src = C.createBufferSource(); src.buffer = this.ruido; src.loop = true;
    this.vMurm = C.createGain(); this.vMurm.gain.value = 0;
    const lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200;
    this.form = [380, 950, 2300].map((f) => { const bp = C.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 7; const g = C.createGain(); g.gain.value = 0.4; src.connect(bp); bp.connect(g); g.connect(lp); return { bp, g, f }; });
    lp.connect(this.vMurm); this.vMurm.connect(this.mestre); this.vMurm.connect(this.rev); src.start();
    // coro: duas notas graves que crescem com o número de leitores
    this.vCoro = C.createGain(); this.vCoro.gain.value = 0; this.vCoro.connect(this.rev); this.vCoro.connect(this.mestre);
    for (const f of [98, 147, 196.5]) { const o = C.createOscillator(); o.type = "triangle"; o.frequency.value = f; o.detune.value = Math.random() * 8 - 4; const g = C.createGain(); g.gain.value = f > 150 ? 0.25 : 0.5; o.connect(g); g.connect(this.vCoro); o.start(); }
  },
  alternar() {
    if (!this.ctx) this.iniciar();
    this.on = !this.on;
    if (this.on) this.ctx.resume(); else this.ctx.suspend();
    document.getElementById("som").textContent = this.on ? "Som: ligado (M)" : "Som: desligado (M)";
  },
  pan(a) { return constrain((a.sx || 0) * scAtual / (width / 2), -1, 1); },
  burst(dur, filtros, env, pan, vol, destino) {
    const C = this.ctx, t = C.currentTime + 0.005, s = C.createBufferSource(); s.buffer = this.ruido;
    let n = s; for (const f of filtros) { const b = C.createBiquadFilter(); b.type = f[0]; b.frequency.setValueAtTime(f[1], t); if (f[3]) b.frequency.exponentialRampToValueAtTime(f[3], t + dur); b.Q.value = f[2]; n.connect(b); n = b; }
    const g = C.createGain(); g.gain.setValueAtTime(0, t); env(g.gain, t, vol);
    const p = C.createStereoPanner(); p.pan.value = pan;
    n.connect(g); g.connect(p); p.connect(destino || this.mestre); if (!destino) p.connect(this.rev);
    s.start(t, Math.random() * 1.5, dur + 0.05);
  },
  passo(a) {                                                         // passo de sandália na madeira: ruído curto, grave
    if (!this.on) return;
    const now = this.ctx.currentTime; this.cota = Math.max(0, this.cota - (now - this.ultT) * 22); this.ultT = now;
    if (this.cota > 6) return; this.cota++;                          // limita a ~22 passos por segundo
    const f = 420 + Math.random() * 260;
    this.burst(0.07, [["bandpass", f, 1.4], ["lowpass", 1800, 0.7]], (g, t, v) => { g.linearRampToValueAtTime(v, t + 0.003); g.exponentialRampToValueAtTime(0.0008, t + 0.07); }, this.pan(a), 0.22 + Math.random() * 0.1, this.vPassos);
  },
  pagina(a) {                                                        // página virando: chiado agudo em duas batidas
    if (!this.on) return;
    this.burst(0.32, [["highpass", 1500, 0.7], ["bandpass", 2600, 1.2, 6500]], (g, t, v) => {
      g.linearRampToValueAtTime(v * 0.6, t + 0.03); g.linearRampToValueAtTime(v * 0.15, t + 0.1); g.linearRampToValueAtTime(v, t + 0.17); g.exponentialRampToValueAtTime(0.0005, t + 0.32);
    }, this.pan(a), 0.35);
  },
  sino(v = 1) {                                                      // sino baixo: livro gasto ou passagem entre realidades
    if (!this.on) return;
    const C = this.ctx, t = C.currentTime + 0.01, base = v >= 1 ? 392 : 523;
    for (const [m, a] of [[1, 0.12], [2.76, 0.05], [5.4, 0.025]]) {
      const o = C.createOscillator(); o.frequency.value = base * m; const g = C.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2 / m);
      o.connect(g); g.connect(this.mestre); g.connect(this.rev); o.start(t); o.stop(t + 3.3);
    }
  },
  atualizar(fluxo, fila, lendo) {                                    // volume ligado ao fluxo (passos) e à fila (murmúrio)
    if (!this.on) return;
    const t = this.ctx.currentTime;
    this.vPassos.gain.setTargetAtTime(0.25 + 0.75 * Math.min(1, fluxo / 12), t, 0.5);
    this.vMurm.gain.setTargetAtTime(0.015 + 0.22 * Math.min(1, fila / 14), t, 0.8);
    this.vCoro.gain.setTargetAtTime(0.012 * Math.min(1, lendo / 4) * (0.6 + 0.4 * (1 - dia)), t, 1.5);
    for (const f of this.form) {                                     // "sílabas": formantes deslizam ao acaso
      f.bp.frequency.setTargetAtTime(f.f * (0.75 + Math.random() * 0.5), t, 0.12);
      f.g.gain.setTargetAtTime(0.15 + Math.random() * 0.6, t, 0.1);
    }
  },
};

function draw() {
  try { desenhar(); }
  catch (er) {
    console.error(er);
    const e = document.getElementById("st");
    e.textContent = "Erro ao desenhar: " + er.message; e.className = "no"; ultimo = "";
  }
}

function cicloDia() {                                                // dia e noite alternam (tecla N congela)
  if (ciclo) faseDia = (faseDia + min(deltaTime, 50) / 1000 / 160) % 1;   // um dia a cada 160 s
  const c = 0.5 + 0.5 * Math.cos(faseDia * TWO_PI);
  dia = c * c * (3 - 2 * c);
  LUZ = 0.42 + 0.58 * dia;
  const { bg } = coresFundo(), r = document.documentElement;
  r.style.setProperty("--bg", "rgb(" + bg.map((v) => Math.round(v * 255)).join(",") + ")");
  const tema = dia > 0.5 ? "light" : "dark"; if (r.dataset.theme !== tema) r.dataset.theme = tema;
}

function desenhar() {
  clear();
  cicloDia();
  const dt = min(deltaTime / 1000, 0.05);
  for (let i = 0; i < subpassos; i++) atualizar(dt);
  if (frameCount % 20 === 0) medir();
  let err = erroAngular();
  if (voltando || (ortogonal && rev < 0.02 && !mouseIsPressed && err < 0.1)) {
    az += (AZ0 - az) * 0.12; el += (EL0 - el) * 0.12;
    err = erroAngular();
    if (err < 0.0005) { az = AZ0; el = EL0; err = 0; voltando = false; }
  }
  // Perspectiva: usa o campo de visão padrão do p5 (perspective() sem argumentos), sem depender da unidade do ângulo.
  // ez = 800 é a distância do olho padrão do p5 (1 unidade = 1 pixel na origem); afastamos a câmera 1,6x e compensamos na escala.
  const ez = 800, sc0 = min(width, height) / (800 + 300 * rev);
  const Rc = ortogonal ? 1000 : ez * 1.6, sc = ortogonal ? sc0 : sc0 * 1.6;
  scAtual = sc;
  const E = eixosLuz(), forca = sombras && fb ? 0.2 + 0.38 * dia : 0;
  if (forca > 0) passoSombra(sc, E);
  if (ortogonal) ortho(-width / 2, width / 2, -height / 2, height / 2, 0, 4000);
  else perspective();
  camera(Rc * cos(el) * cos(az), -Rc * sin(el), Rc * cos(el) * sin(az), 0, 0, 0, 0, 1, 0);   // modelo Z-up vira Y-down do p5

  push();
  rotateX(HALF_PI); scale(sc);
  shader(sh);
  sh.setUniform("uPaper", PAPEL); sh.setUniform("uGlow", 0); uniformesLuz(sh, sc, E); sh.setUniform("uTexel", 1 / 2048);
  if (fb) sh.setUniform("uMapa", fb);
  noStroke(); fundo(sc);
  sh.setUniform("uMix", rev * 0.75); sh.setUniform("uFog", 0); sh.setUniform("uLuz", LUZ); sh.setUniform("uCol", [1, 1, 1]); sh.setUniform("uModo", 0);
  sh.setUniform("uSombra", forca);
  for (let a = 0; a < 4; a++) {
    sh.setUniform("uMatiz", TINTS[a]);
    push(); translate(0, 0, desloc(a)); model(arms[a]); pop();
  }
  sh.setUniform("uMatiz", [1, 1, 1]); sh.setUniform("uMix", 0);
  dinamicos(false); lampejos();
  resetShader(); noStroke(); rastros(); linhasFaixas();
  const cs = [color(TINTA[0] * 255, TINTA[1] * 255, TINTA[2] * 255), color(QUENTE[0] * 255, QUENTE[1] * 255, QUENTE[2] * 255)];
  for (const a of ag) { if (a.mundo !== null) continue; const p = pos(a.s, a.l); pessoa(p[0], p[1], p[2], cs[a.d > 0 ? 0 : 1], a.rot === undefined ? rumbo(a.s, a.d) : a.rot, a.ler > 0 && a.v < 3, a.fase); }
  pop();

  const fecha = ortogonal && rev < 0.02 && err < 0.01;
  const msg = rev >= 0.02 ? "Revelação: são quatro lances separados, o circuito nunca fecha de verdade."
    : fecha ? "A ilusão fecha: o fluxo parece contínuo."
    : !ortogonal ? "Perspectiva ligada: a profundidade denuncia a emenda."
    : "Fora do ponto ideal (" + (err * 180 / PI).toFixed(1) + "°): a emenda aparece.";
  if (msg !== ultimo) {
    const e = document.getElementById("st");
    e.textContent = msg; e.className = fecha ? "ok" : "no"; ultimo = msg;
  }
}
