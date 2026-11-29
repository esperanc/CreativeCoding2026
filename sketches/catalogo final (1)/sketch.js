// ─────────────────────────────────────────────────────────────
//  CATÁLOGO DO QUE NÃO EXISTE — Projeto final, versão final (parte 3)
//
//  O acervo agora ocupa uma galeria. Cada objeto tem seu pedestal,
//  sua etiqueta, sua luz de foco e (se for frágil) sua vitrine.
//  O visitante anda pela sala em primeira pessoa; ao parar diante
//  de um pedestal, a ficha catalográfica daquele objeto aparece.
//  Enter (ou o botão na ficha) leva ao modo EXAME, que gira ao
//  redor do objeto como na parte 1.
//  Parte 3: o museu vira um sistema de informação — busca, índice
//  de assuntos, "ver também", arranjos da sala e exportação
//  (catalogo.js).
// ─────────────────────────────────────────────────────────────

const PANEL_W = 400;
const CHAVE_LS = 'cne-acervo-v1';

// medidas da sala (y negativo = para cima; chão em y = 0)
const PED = { w: 110, h: 110 };     // pedestal
const LADO_X = 215;                 // distância do pedestal ao eixo do corredor
const PASSO_Z = 300;                // espaço entre pedestais na mesma parede
const PAREDE_X = 420;
const TETO = -520;
const OLHO = -185;                  // altura dos olhos

let acervo = [];                    // doações (dados)
let itens = [];                     // { d, obj, ficha, x, z, lado, etiqueta, vitrine, entrada }
let foco = -1;                      // item em foco
let modo = 'galeria';               // 'galeria' | 'exame'

// visitante
let eu = { x: 0, z: 260, yaw: 0, pitch: -0.08 };
let destino = null;                 // pose para onde a câmera desliza
// órbita do modo exame
let orb = { theta: 0, phi: -0.25, r: 330 };
let arrastando = false;
let texSombra, texPlaca;
let t0 = 0;
// parte 3: sistema de informação
let arranjo = 'entrada';            // como os objetos estão dispostos nos pedestais
let ordem = [];                     // ordem[k] = índice do item no pedestal k
let achados = null;                 // Set com o resultado da busca (ou null)

const ACERVO_INICIAL = [
  { verbo: 'medir', complemento: 'a saudade', material: 'latão', epoca: 'início do séc. XX' },
  { verbo: 'abrir', complemento: 'as manhãs de segunda-feira', material: 'ferro fundido', epoca: 'séc. XIX' },
  { verbo: 'guardar', complemento: 'o eco de um nome', material: 'porcelana', epoca: 'década de 1950' },
  { verbo: 'chamar', complemento: 'quem já foi embora', material: 'cobre', epoca: 'data incerta' },
  { verbo: 'aquecer', complemento: 'as mãos de quem espera', material: 'cobre', epoca: 'década de 1980' },
  { verbo: 'esquecer', complemento: 'um rosto', material: 'vidro', epoca: 'futuro próximo' },
  { verbo: 'esperar', complemento: 'o fim da chuva', material: 'vidro', epoca: 'década de 1950' },
  { verbo: 'dividir', complemento: 'a luz de uma tarde', material: 'latão', epoca: 'séc. XIX' },
  { verbo: 'consertar', complemento: 'uma amizade rachada', material: 'ferro fundido', epoca: 'década de 1980' },
];

// ─────────────────────────────── setup

function setup() {
  const c = createCanvas(canvasW(), canvasH(), WEBGL);
  c.parent('palco');
  pixelDensity(Math.min(2, displayDensity()));
  c.elt.addEventListener('mousedown', () => { arrastando = true; });
  c.elt.addEventListener('contextmenu', (e) => e.preventDefault());

  texSombra = criarTexturaSombra();
  texPlaca = criarPlacaSala();
  carregarAcervo();
  itens = acervo.map((d, i) => criarItem(d, i));
  ordem = itens.map((_, i) => i);
  montarFormulario();
  montarConsulta();
  document.getElementById('ficha').addEventListener('click', cliqueNaFicha);
  atualizarFichario();
  mostrarFicha(-1);
}

// ─────────────────────────────── itens

function posicaoDoItem(i) {
  const lado = i % 2 === 0 ? 1 : -1;                // alterna direita / esquerda
  return { x: lado * LADO_X, z: -Math.floor(i / 2) * PASSO_Z - (lado < 0 ? PASSO_Z / 2 : 0), lado };
}

function criarItem(d, i) {
  const obj = gerarObjeto(d);
  medirObjeto(obj);                  // dimensões reais, medidas na malha
  const ficha = gerarFicha(d, obj);
  const { x, z, lado } = posicaoDoItem(i);
  const fragil = /Frágil/.test(ficha.estado) || ['vidro', 'papel', 'cera'].includes(d.material);
  return { d, obj, ficha, x, z, lado, tx: x, tz: z, etiqueta: criarEtiqueta(ficha), vitrine: fragil, entrada: 1 };
}

// etiqueta do pedestal: uma textura 2D desenhada uma vez
function criarEtiqueta(f) {
  const g = createGraphics(480, 260);
  g.pixelDensity(1);
  g.background(244, 236, 219);
  g.noFill(); g.stroke(140, 120, 95); g.strokeWeight(3); g.rect(8, 8, g.width - 16, g.height - 16);
  g.noStroke(); g.fill(140, 42, 34);
  g.textFont('Courier New, monospace'); g.textStyle(BOLD); g.textSize(24);
  g.textAlign(LEFT, TOP);
  g.text(f.tombo, 26, 24);
  g.textAlign(RIGHT, TOP); g.text('CDI ' + f.classe, g.width - 26, 24);
  g.fill(43, 36, 28); g.textAlign(LEFT, TOP);
  g.textFont('Georgia, serif'); g.textStyle(BOLD); g.textSize(28);
  g.text(f.denominacao, 26, 66, g.width - 52, 120);
  g.textFont('Courier New, monospace'); g.textStyle(NORMAL); g.textSize(19); g.fill(90, 78, 64);
  g.text(`${f.material.replace(/\.$/, '')} · ${f.epoca}`, 26, 200, g.width - 52, 50);
  return g;
}

// mancha escura e difusa para a sombra de contato
function criarTexturaSombra() {
  const g = createGraphics(128, 128);
  g.pixelDensity(1);
  g.clear();
  g.noStroke();
  for (let r = 64; r > 0; r -= 2) {
    g.fill(0, 0, 0, 7 + (64 - r) * 0.28);
    g.circle(64, 64, r * 2);
  }
  return g;
}

function criarPlacaSala() {
  const g = createGraphics(1024, 360);
  g.pixelDensity(1);
  g.background(36, 32, 34);
  g.fill(236, 228, 212); g.noStroke();
  g.textAlign(CENTER, CENTER);
  g.textFont('Georgia, serif'); g.textStyle(BOLD); g.textSize(78);
  g.text('Catálogo do que Não Existe', 512, 140);
  g.textStyle(NORMAL); g.textSize(30); g.fill(200, 190, 172);
  g.text('Sala 1 · Objetos impossíveis de uso doméstico', 512, 222);
  g.textSize(24); g.fill(160, 150, 134);
  g.text('arranjo: ' + (typeof ARRANJOS !== 'undefined' ? ARRANJOS[arranjo].nome : 'ordem de entrada'), 512, 262);
  g.stroke(140, 42, 34); g.strokeWeight(4); g.line(330, 300, 694, 300);
  return g;
}

// reorganiza os pedestais segundo um arranjo; os itens deslizam até o lugar novo
function reorganizar(nome) {
  arranjo = nome;
  ordem = ordemDoArranjo(nome);
  ordem.forEach((i, k) => {
    const p = posicaoDoItem(k);
    Object.assign(itens[i], { tx: p.x, tz: p.z, lado: p.lado });
  });
  if (texPlaca) texPlaca.remove();
  texPlaca = criarPlacaSala();
  atualizarFichario();
}

function comprimentoSala() {
  const n = Math.max(1, itens.length);
  return Math.ceil(n / 2) * PASSO_Z + PASSO_Z;
}

// ─────────────────────────────── draw

function draw() {
  background(16, 14, 17);
  const dt = Math.min(50, deltaTime);
  t0 += dt / 1000;

  const kk = 1 - Math.pow(0.02, dt / 1000);
  for (const it of itens) { it.x += (it.tx - it.x) * kk; it.z += (it.tz - it.z) * kk; }
  if (modo === 'galeria') moverVisitante(dt); else atualizarOrbita(dt);
  aplicarCamera();
  if (modo === 'galeria') atualizarFoco();

  // luz geral baixa + focos nos pedestais mais próximos (o shader tem limite de luzes)
  ambientLight(58, 54, 60);
  directionalLight(60, 58, 70, 0.2, 1, -0.3);
  const perto = itens.map((it, i) => [i, dist2(it.x, it.z, eu.x, eu.z)])
    .sort((a, b) => a[1] - b[1]).slice(0, 4);
  for (const [i] of perto) {
    const it = itens[i];
    spotLight(255, 238, 210, it.x, TETO + 20, it.z, 0, 1, 0, Math.PI / 7, 26);
  }
  if (modo === 'exame' && foco >= 0) {
    const it = itens[foco];
    pointLight(120, 100, 85, it.x - it.lado * 200, -PED.h - 200, it.z + 160);
  }

  desenharSala();
  for (let i = 0; i < itens.length; i++) desenharPedestal(itens[i], i);
  for (let i = 0; i < itens.length; i++) desenharObjetoNoPedestal(itens[i], i);
  for (const it of itens) if (it.vitrine) desenharVitrine(it);
}

function dist2(ax, az, bx, bz) { return (ax - bx) ** 2 + (az - bz) ** 2; }

function desenharSala() {
  const L = comprimentoSala();
  const zFundo = 50 - L, zEntrada = 520;          // paredes do fundo e da entrada
  const zc = (zFundo + zEntrada) / 2, comp = zEntrada - zFundo;
  noStroke();
  specularMaterial(0); shininess(1);
  // chão (tábuas escuras: faixas alternadas)
  for (let k = -4; k < 4; k++) {
    push();
    translate((k + 0.5) * (PAREDE_X / 4), 0, zc);
    rotateX(Math.PI / 2);
    fill(k % 2 ? 52 : 46, k % 2 ? 42 : 38, k % 2 ? 38 : 34);
    plane(PAREDE_X / 4, comp);
    pop();
  }
  // teto
  push(); translate(0, TETO, zc); rotateX(Math.PI / 2); fill(26, 24, 28); plane(PAREDE_X * 2, comp); pop();
  // paredes laterais com rodapé
  for (const s of [-1, 1]) {
    push(); translate(s * PAREDE_X, TETO / 2, zc); rotateY(-s * Math.PI / 2);
    fill(88, 80, 78); plane(comp, -TETO); pop();
    push(); translate(s * (PAREDE_X - 2), -10, zc); fill(30, 27, 28); box(4, 20, comp); pop();
  }
  // parede do fundo com a placa da sala
  push(); translate(0, TETO / 2, zFundo); fill(70, 64, 64); plane(PAREDE_X * 2, -TETO); pop();
  push(); translate(0, -300, zFundo + 1); texture(texPlaca); plane(420, 148); pop();
  // parede da entrada (atrás do visitante)
  push(); translate(0, TETO / 2, zEntrada); rotateY(Math.PI); fill(70, 64, 64); plane(PAREDE_X * 2, -TETO); pop();
}

function desenharPedestal(it, i) {
  noStroke();
  if (achados && achados.has(i)) {
    // marcador do resultado da busca: losango vermelho girando sobre o objeto
    push();
    translate(it.x, -PED.h - it.obj.altura - 34 + Math.sin(t0 * 2 + i) * 4, it.z);
    rotateY(t0 * 1.6);
    fill(190, 40, 34); emissiveMaterial(120, 20, 15); specularMaterial(0);
    cone(7, 12, 4, 1); rotateX(Math.PI); translate(0, 0, 0); cone(7, 12, 4, 1);
    pop();
    emissiveMaterial(0, 0, 0);
  }
  push();
  translate(it.x, -PED.h / 2, it.z);
  fill(222, 218, 210); specularMaterial(18); shininess(4);
  box(PED.w, PED.h, PED.w);
  pop();
  // tampo
  push();
  translate(it.x, -PED.h - 2, it.z);
  if (achados && achados.has(i)) fill(170, 60, 50); else fill(196, 192, 184);
  box(PED.w + 6, 4, PED.w + 6);
  pop();
  // etiqueta na face voltada para o corredor
  push();
  translate(it.x - it.lado * (PED.w / 2 + 0.8), -PED.h * 0.62, it.z);
  rotateY(-it.lado * Math.PI / 2);
  texture(it.etiqueta);
  plane(80, 43);
  pop();
  // sombra de contato sob o objeto
  push();
  translate(it.x, -PED.h - 4.5, it.z);
  rotateX(Math.PI / 2);
  texture(texSombra);
  const r = Math.min(PED.w * 0.95, Math.max(40, it.obj.largura * 0.9));
  plane(r, r);
  pop();
}

function desenharObjetoNoPedestal(it, i) {
  // não desenha objetos muito distantes da câmera
  if (modo === 'galeria' && dist2(it.x, it.z, eu.x, eu.z) > 1800 * 1800) return;
  it.entrada = Math.min(1, it.entrada + deltaTime / 900);
  push();
  translate(it.x, -PED.h - 4, it.z);
  rotateY(t0 * 0.25 + i * 1.7);
  scale(easeOutBack(it.entrada));
  desenharObjeto(it.obj, t0);
  pop();
}

function desenharVitrine(it) {
  const h = it.obj.altura + 40, w = PED.w - 6;
  push();
  translate(it.x, -PED.h - 4 - h / 2, it.z);
  fill(200, 225, 235, 38);
  specularMaterial(255); shininess(120);
  stroke(220, 235, 240, 90); strokeWeight(1);
  box(w, h, w);
  pop();
  noStroke();
}

function easeOutBack(x) {
  const c1 = 1.4, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// ─────────────────────────────── câmera e movimento

function frente() { return [Math.sin(eu.yaw), -Math.cos(eu.yaw)]; }

function moverVisitante(dt) {
  let f = 0, s = 0, giro = 0;
  // (no p5 2.x, keyIsDown recebe a tecla como texto)
  if (keyIsDown('w') || keyIsDown('W') || keyIsDown('ArrowUp')) f += 1;
  if (keyIsDown('s') || keyIsDown('S') || keyIsDown('ArrowDown')) f -= 1;
  if (keyIsDown('a') || keyIsDown('A')) s -= 1;
  if (keyIsDown('d') || keyIsDown('D')) s += 1;
  if (keyIsDown('ArrowLeft')) giro -= 1;
  if (keyIsDown('ArrowRight')) giro += 1;
  if (focoEmCampo()) { f = s = giro = 0; }

  if (f || s || giro) destino = null;
  const v = 0.32 * dt;
  const [fx, fz] = frente();
  eu.x += (fx * f + -fz * s) * v;
  eu.z += (fz * f + fx * s) * v;
  eu.yaw += giro * 0.0022 * dt;

  if (destino) {
    const k = 1 - Math.pow(0.004, dt / 1000);
    eu.x += (destino.x - eu.x) * k;
    eu.z += (destino.z - eu.z) * k;
    let dy = destino.yaw - eu.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    eu.yaw += dy * k;
    eu.pitch += (destino.pitch - eu.pitch) * k;
    if (Math.abs(destino.x - eu.x) < 0.5 && Math.abs(destino.z - eu.z) < 0.5 && Math.abs(dy) < 0.002) destino = null;
  }
  // limites da sala
  eu.x = constrain(eu.x, -PAREDE_X + 60, PAREDE_X - 60);
  eu.z = constrain(eu.z, 200 - comprimentoSala() - 40, 440);
  // não atravessar pedestais
  for (const it of itens) {
    const dx = eu.x - it.x, dz = eu.z - it.z, m = PED.w / 2 + 40;
    if (Math.abs(dx) < m && Math.abs(dz) < m) {
      if (m - Math.abs(dx) < m - Math.abs(dz)) eu.x = it.x + Math.sign(dx || 1) * m;
      else eu.z = it.z + Math.sign(dz || 1) * m;
    }
  }
}

function atualizarOrbita(dt) {
  if (foco < 0) { modo = 'galeria'; return; }
}

function aplicarCamera() {
  if (modo === 'exame' && foco >= 0) {
    const it = itens[foco];
    const cy = -PED.h - 4 + it.obj.centroY;
    const ex = it.x + orb.r * Math.cos(orb.phi) * Math.sin(orb.theta);
    const ey = cy + orb.r * Math.sin(orb.phi);
    const ez = it.z + orb.r * Math.cos(orb.phi) * Math.cos(orb.theta);
    camera(ex, ey, ez, it.x, cy, it.z, 0, 1, 0);
  } else {
    const [fx, fz] = frente();
    const cp = Math.cos(eu.pitch);
    camera(eu.x, OLHO, eu.z, eu.x + fx * cp * 100, OLHO + Math.sin(eu.pitch) * 100, eu.z + fz * cp * 100, 0, 1, 0);
  }
  perspective(Math.PI / 3, width / height, 5, 6000);
}

// objeto em foco: o mais próximo, à frente e a menos de ~3 m
function atualizarFoco() {
  const [fx, fz] = frente();
  let melhor = -1, melhorD = 1e9;
  itens.forEach((it, i) => {
    const dx = it.x - eu.x, dz = it.z - eu.z;
    const d = Math.hypot(dx, dz);
    if (d > 400) return;
    const cos = (dx * fx + dz * fz) / (d || 1);
    if (cos < 0.85) return;
    if (d < melhorD) { melhorD = d; melhor = i; }
  });
  if (melhor !== foco) mostrarFicha(melhor);
}

// leva o visitante até a frente de um pedestal
function irAte(i) {
  if (i < 0 || i >= itens.length) return;
  const it = itens[i];
  modo = 'galeria';
  atualizarBotaoExame();
  const yaw = it.lado > 0 ? Math.PI / 2 : -Math.PI / 2;   // olha para a parede do pedestal
  destino = { x: it.tx - it.lado * 345, z: it.tz, yaw, pitch: -0.1 };
  mostrarFicha(i);
}

function examinar() {
  if (foco < 0) return;
  modo = 'exame';
  const it = itens[foco];
  orb = { theta: it.lado > 0 ? -Math.PI / 2 : Math.PI / 2, phi: -0.22, r: Math.max(220, it.obj.altura * 1.55 + 90) };
  atualizarBotaoExame();
}
function voltarGaleria() {
  if (modo !== 'exame') return;
  modo = 'galeria';
  if (foco >= 0) irAte(foco);
  atualizarBotaoExame();
}

// ─────────────────────────────── mouse

function mouseDragged() {
  if (!arrastando) return;
  if (modo === 'exame') {
    orb.theta -= movedX * 0.008;
    orb.phi = constrain(orb.phi + movedY * 0.008, -1.3, 0.5);
  } else {
    destino = null;
    eu.yaw += movedX * 0.004;
    eu.pitch = constrain(eu.pitch - movedY * 0.003, -0.7, 0.5);
  }
}
function mouseReleased() { arrastando = false; }
function mouseWheel(e) {
  if (e.target && e.target.tagName !== 'CANVAS') return;
  const d = e.deltaY || e.delta || 0;
  if (modo === 'exame') orb.r = constrain(orb.r + d * 0.4, 140, 900);
  else {
    destino = null;
    const [fx, fz] = frente();
    eu.x -= fx * d * 0.5; eu.z -= fz * d * 0.5;
  }
  return false;
}

// ─────────────────────────────── teclado

function focoEmCampo() {
  const tag = document.activeElement && document.activeElement.tagName;
  return tag === 'INPUT' || tag === 'SELECT' || document.getElementById('modal').classList.contains('aberto');
}

function keyPressed() {
  if (focoEmCampo()) { if (key === 'Escape') { fecharModal(); document.activeElement.blur(); } return; }
  if (key === 'Enter') { modo === 'exame' ? voltarGaleria() : examinar(); }
  else if (key === 'Escape') voltarGaleria();
  else if (key === 'n' || key === 'N') irAte(foco < 0 ? 0 : (foco + 1) % itens.length);
  else if (key === 'p' || key === 'P') irAte(foco <= 0 ? itens.length - 1 : foco - 1);
  else if (key === 'c' || key === 'C') abrirConsulta('busca');
  else if (key === 'e' || key === 'E') { modo = 'galeria'; destino = { x: 0, z: 260, yaw: 0, pitch: -0.08 }; mostrarFicha(-1); }
}

// ─────────────────────────────── acervo e interface

function novaDoacao(d, numero) {
  const hoje = new Date();
  const base = { doador: '', ano: hoje.getFullYear(), data: hoje.toLocaleDateString('pt-BR'), ...d, numero };
  base.seed = d.seed ?? hashStr([base.verbo, base.complemento, base.material, base.epoca, base.doador, numero].join('|'));
  return base;
}

function carregarAcervo() {
  acervo = ACERVO_INICIAL.map((d, i) =>
    novaDoacao({ ...d, doador: 'Acervo de fundação', data: '01/11/2026', ano: 2026 }, i + 1));
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_LS) || '[]');
    for (const d of salvo) if (VERBOS[d.verbo]) acervo.push({ ...d, numero: acervo.length + 1 });
  } catch (e) { /* armazenamento indisponível */ }
}

function salvarAcervo() {
  try { localStorage.setItem(CHAVE_LS, JSON.stringify(acervo.slice(ACERVO_INICIAL.length))); } catch (e) { /* ignora */ }
}

function mostrarFicha(i) {
  foco = i;
  const el = document.getElementById('ficha');
  if (i < 0) {
    el.innerHTML = `
      <div class="f-top"><span>Guia da sala</span><span class="f-cdi">${itens.length} objetos</span></div>
      <div class="f-title">Bem-vindo ao Catálogo do que Não Existe</div>
      <div class="f-area">Sala 1 · Objetos impossíveis de uso doméstico</div>
      <p class="f-guia">Ande pela sala e pare diante de um pedestal para ler a ficha do objeto.</p>
      <dl>
        <dt>Andar</dt><dd>W A S D ou ↑ ↓</dd>
        <dt>Olhar</dt><dd>arraste o mouse · ← → gira</dd>
        <dt>Examinar</dt><dd>Enter diante de um objeto</dd>
        <dt>Percorrer</dt><dd>N próximo · P anterior · E entrada</dd>
        <dt>Consultar</dt><dd>C · busca, índice de assuntos e arranjo da sala</dd>
        <dt>Doar</dt><dd>botão “Doar um objeto”</dd>
      </dl>
      <div class="f-hole"></div>`;
  } else {
    const rel = verTambem(i).map((r) => ({ i: r.j, tombo: itens[r.j].ficha.tombo, titulo: itens[r.j].ficha.denominacao, motivo: r.motivo }));
    el.innerHTML = fichaHTML(itens[i].ficha, rel) + `
      <div class="f-acoes">
        <button data-acao="png" title="baixar a ficha como imagem">ficha ↓ PNG</button>
        <button data-acao="stl" title="baixar o objeto para impressão 3D">objeto ↓ STL</button>
        <button id="btn-exame" data-acao="exame"></button>
      </div>`;
    atualizarBotaoExame();
  }
  el.classList.remove('nova'); void el.offsetWidth; el.classList.add('nova');
  document.querySelectorAll('.aba').forEach((b) => b.classList.toggle('ativa', +b.dataset.i === i));
  const ativa = document.querySelector('.aba.ativa');
  if (ativa) ativa.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// links e botões dentro da ficha (delegação de eventos)
function cliqueNaFicha(ev) {
  const alvo = ev.target.closest('[data-acao],[data-item],[data-assunto]');
  if (!alvo) return;
  alvo.blur();
  if (alvo.dataset.item) irAte(+alvo.dataset.item);
  else if (alvo.dataset.assunto) { abrirConsulta('busca'); aplicarBusca({ assunto: alvo.dataset.assunto }); }
  else if (foco >= 0) {
    const it = itens[foco];
    if (alvo.dataset.acao === 'exame') modo === 'exame' ? voltarGaleria() : examinar();
    else if (alvo.dataset.acao === 'png') exportarFichaPNG(it, verTambem(foco));
    else if (alvo.dataset.acao === 'stl') exportarSTL(it);
  }
}

function atualizarBotaoExame() {
  const b = document.getElementById('btn-exame');
  if (b) b.textContent = modo === 'exame' ? '← galeria (Esc)' : 'examinar (Enter)';
}

function atualizarFichario() {
  const box = document.getElementById('fichario');
  box.innerHTML = '';
  ordem.forEach((i) => {
    const it = itens[i];
    const b = document.createElement('button');
    b.dataset.i = i;
    b.className = 'aba' + (i === foco ? ' ativa' : '') + (achados && achados.has(i) ? ' achado' : '');
    b.innerHTML = `<b>${String(it.d.numero).padStart(4, '0')}</b><span>${it.d.verbo}</span>`;
    b.title = `${it.d.verbo} ${it.d.complemento}`;
    b.onclick = () => { b.blur(); irAte(i); };   // tira o foco do botão, senão Enter o "clica" de novo
    box.appendChild(b);
  });
}

function montarFormulario() {
  const selVerbo = document.getElementById('f-verbo');
  const inpComp = document.getElementById('f-comp');
  const selMat = document.getElementById('f-mat');
  const selEp = document.getElementById('f-ep');
  for (const v of Object.keys(VERBOS)) selVerbo.add(new Option(v, v));
  for (const m of MAT_PRINCIPAIS) selMat.add(new Option(m, m));
  for (const e of EPOCAS) selEp.add(new Option(e, e));

  const sugerir = () => { inpComp.placeholder = random(VERBOS[selVerbo.value].sugestoes); };
  selVerbo.onchange = sugerir;
  sugerir();

  document.getElementById('btn-doar').onclick = abrirModal;
  document.getElementById('btn-fechar').onclick = fecharModal;
  document.getElementById('btn-acaso').onclick = () => {
    selVerbo.value = random(Object.keys(VERBOS));
    inpComp.value = random(VERBOS[selVerbo.value].sugestoes);
    selMat.value = random(MAT_PRINCIPAIS);
    selEp.value = random(EPOCAS);
  };
  document.getElementById('form-doacao').onsubmit = (ev) => {
    ev.preventDefault();
    const d = novaDoacao({
      verbo: selVerbo.value,
      complemento: inpComp.value.trim() || inpComp.placeholder,
      material: selMat.value,
      epoca: selEp.value,
      doador: document.getElementById('f-doador').value,
    }, acervo.length + 1);
    d.seed = hashStr(d.seed + '|' + Date.now());
    acervo.push(d);
    salvarAcervo();
    const it = criarItem(d, itens.length);
    it.entrada = 0;                       // o objeto "cresce" no pedestal novo
    itens.push(it);
    ordem.push(itens.length - 1);
    if (arranjo !== 'entrada') reorganizar(arranjo);   // o novo objeto vai para o lugar dele no arranjo
    else { const p = posicaoDoItem(ordem.length - 1); Object.assign(it, { x: p.x, z: p.z, tx: p.x, tz: p.z, lado: p.lado }); }
    if (achados) aplicarBusca(ultimaBusca);
    fecharModal();
    inpComp.value = '';
    atualizarFichario();
    irAte(itens.length - 1);
  };
}

// ─────────────────────────────── consulta ao catálogo

let ultimaBusca = {};

function montarConsulta() {
  const v = document.getElementById('q-verbo'), m = document.getElementById('q-mat'), e = document.getElementById('q-ep');
  v.add(new Option('qualquer função', ''));
  for (const k of Object.keys(VERBOS)) v.add(new Option(k, k));
  m.add(new Option('qualquer material', ''));
  for (const k of MAT_PRINCIPAIS) m.add(new Option(k, k));
  e.add(new Option('qualquer época', ''));
  for (const k of EPOCAS) e.add(new Option(k, k));

  const ler = () => ({ texto: document.getElementById('q-texto').value, verbo: v.value, material: m.value, epoca: e.value });
  document.getElementById('form-busca').onsubmit = (ev) => { ev.preventDefault(); aplicarBusca(ler()); document.activeElement.blur(); };
  for (const el of [v, m, e]) el.onchange = () => aplicarBusca(ler());
  document.getElementById('q-limpar').onclick = () => {
    document.getElementById('q-texto').value = ''; v.value = m.value = e.value = '';
    limparBusca();
  };
  document.getElementById('btn-consulta').onclick = () => abrirConsulta('busca');
  document.getElementById('q-fechar').onclick = fecharConsulta;
  document.querySelectorAll('#consulta .guia').forEach((b) => (b.onclick = () => abrirConsulta(b.dataset.guia)));

  const arr = document.getElementById('q-arranjos');
  for (const [k, a] of Object.entries(ARRANJOS)) {
    const b = document.createElement('button');
    b.dataset.arranjo = k; b.textContent = a.nome;
    b.onclick = () => { b.blur(); reorganizar(k); marcarArranjo(); };
    arr.appendChild(b);
  }
  marcarArranjo();
  document.getElementById('consulta').addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-item],[data-assunto]');
    if (!a) return;
    if (a.dataset.item) irAte(+a.dataset.item);
    else { abrirConsulta('busca'); aplicarBusca({ assunto: a.dataset.assunto }); }
  });
}

function marcarArranjo() {
  document.querySelectorAll('#q-arranjos button').forEach((b) => b.classList.toggle('ativo', b.dataset.arranjo === arranjo));
}

function abrirConsulta(guia) {
  const c = document.getElementById('consulta');
  c.classList.add('aberto');
  c.querySelectorAll('.guia').forEach((b) => b.classList.toggle('ativa', b.dataset.guia === guia));
  c.querySelectorAll('.pagina').forEach((p) => (p.hidden = p.dataset.pagina !== guia));
  if (guia === 'indice') montarIndice();
}
function fecharConsulta() {
  document.getElementById('consulta').classList.remove('aberto');
}

function linhaResultado(i) {
  const f = itens[i].ficha;
  return `<li><a data-item="${i}"><b>${f.tombo}</b> · CDI ${f.classe}<br>${f.denominacao}</a></li>`;
}

function aplicarBusca(q) {
  ultimaBusca = q;
  const r = buscar(q);
  achados = new Set(r);
  const desc = [q.texto && `“${q.texto}”`, q.verbo, q.material, q.epoca, q.assunto && `assunto: ${q.assunto}`].filter(Boolean).join(' · ') || 'todo o acervo';
  document.getElementById('q-resultado').innerHTML =
    `<div class="q-cont">${r.length} ${r.length === 1 ? 'registro' : 'registros'} — ${desc}</div>` +
    (r.length ? `<ol>${r.map(linhaResultado).join('')}</ol>` : '<p class="q-vazio">Nenhum objeto corresponde à consulta. Talvez ainda não tenha sido doado.</p>');
  atualizarFichario();
}

function limparBusca() {
  achados = null;
  ultimaBusca = {};
  document.getElementById('q-resultado').innerHTML = '';
  atualizarFichario();
}

function montarIndice() {
  const idx = indiceAssuntos();
  document.getElementById('q-indice').innerHTML = idx.map((e) =>
    `<li><a data-assunto="${e.cabecalho.replace(/"/g, '&quot;')}">${e.cabecalho}</a> <span>(${e.itens.length})</span></li>`).join('');
}

function abrirModal() {
  document.getElementById('modal').classList.add('aberto');
  document.getElementById('f-comp').focus();
}
function fecharModal() {
  document.getElementById('modal').classList.remove('aberto');
  document.activeElement && document.activeElement.blur();
}

// ─────────────────────────────── layout

function canvasW() { return windowWidth > 760 ? windowWidth - PANEL_W : windowWidth; }
function canvasH() { return windowWidth > 760 ? windowHeight : Math.round(windowHeight * 0.55); }
function windowResized() { resizeCanvas(canvasW(), canvasH()); }
