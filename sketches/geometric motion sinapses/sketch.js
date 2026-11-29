// Geometric Motion II — Sinapses
// Grafo progressivo de bolinhas que ricocheteiam, conduzem pulsos de luz
// pelas arestas e preenchem os triângulos que se fecham entre elas.
// Cole no editor.p5js.org (substitui o conteúdo de sketch.js)
//
// Teclas:  ESPAÇO = pausar/retomar   R = recomeçar   S = salvar PNG
//          T = mostrar/ocultar triângulos   P = disparar um pulso
// Mouse:   clique = cria uma bolinha que dispara um pulso ao amadurecer

const CONFIG = {
  ESTATICO: false,      // true = bolinhas paradas; o grafo se forma e segue pulsando
  numNos: 55,           // total de bolinhas do ciclo
  extrasMouse: 20,      // bolinhas extras que o clique pode criar
  intervalo: 16,        // quadros entre o nascimento de uma bolinha e a próxima
  distMax: 180,         // distância máxima para ligar duas bolinhas
  probVizinho: 0.75,    // chance de uma nova bolinha nascer perto de uma existente
  velocidade: 1.6,      // velocidade das bolinhas (pixels por quadro)
  colisoes: true,       // as bolinhas também batem umas nas outras
  velNascimento: 0.04,  // rapidez com que uma bolinha aparece
  velLigacao: 0.03,     // rapidez com que uma linha cresce
  triangulos: true,     // preenche triângulos formados por três ligações completas
  alfaTriangulo: 45,    // opacidade máxima dos triângulos
  intervaloPulso: 110,  // quadros entre disparos espontâneos
  velPulso: 0.03,       // fração da aresta percorrida por quadro
  probPropagar: 0.85,   // chance de um pulso seguir adiante ao chegar
  maxGeracao: 7,        // quantos saltos um pulso pode dar
  refratario: 45,       // quadros em que uma bolinha não dispara de novo
  maxPulsos: 400,       // limite de segurança
  ciclo: true,          // recomeça sozinho depois de completo
  esperaFinal: 900,     // quadros de espera antes de recomeçar
  cor: [70, 230, 40],   // verde
  corPulso: [225, 255, 205],
  semente: null         // número fixo para repetir a mesma composição
};

let nos, ligacoes, pulsos, contador, completoDesde, apagando, proximoId, mostrarTriangulos;

function setup() {
  createCanvas(windowWidth, windowHeight);
  mostrarTriangulos = CONFIG.triangulos;
  iniciar();
}

function iniciar() {
  randomSeed(CONFIG.semente ?? floor(Math.random() * 1e6));
  nos = [];
  ligacoes = new Map();
  pulsos = [];
  contador = 0;
  completoDesde = null;
  apagando = 1;
  proximoId = 0;
  loop();
}

function draw() {
  background(0);

  if (nos.length < CONFIG.numNos && contador % CONFIG.intervalo === 0) adicionarNo();
  contador++;

  for (const n of nos) n.nasc = min(1, n.nasc + CONFIG.velNascimento);
  if (!CONFIG.ESTATICO) mover();

  atualizarLigacoes();
  atualizarPulsos();

  desenharTriangulos();
  desenharLigacoes();
  desenharPulsos();
  desenharNos();
  verificarFim();
}

// ---------- crescimento ----------

function adicionarNo(x, y) {
  const r = random(6, 12);
  let p;
  if (x !== undefined) {
    p = createVector(x, y);
  } else if (nos.length > 0 && random() < CONFIG.probVizinho) {
    const base = random(nos);
    const ang = random(TWO_PI);
    const d = random(0.3, 0.85) * CONFIG.distMax;
    p = createVector(base.pos.x + cos(ang) * d, base.pos.y + sin(ang) * d);
  } else {
    p = createVector(random(width), random(height));
  }
  p.x = constrain(p.x, r, width - r);
  p.y = constrain(p.y, r, height - r);

  const n = {
    id: proximoId++,
    pos: p,
    vel: p5.Vector.random2D().mult(random(0.6, 1) * CONFIG.velocidade),
    r,
    nasc: 0,
    batida: 0,    // clarão de impacto, de 1 a 0
    carga: 0,     // brilho de quem recebeu ou disparou um pulso, de 1 a 0
    descanso: 0,  // período refratário em quadros
    pendente: 0   // contagem regressiva para o disparo de uma bolinha criada pelo mouse
  };
  nos.push(n);
  return n;
}

function atualizarLigacoes() {
  // a chave usa ids fixos, não posições no array
  for (let i = 0; i < nos.length; i++) {
    for (let j = i + 1; j < nos.length; j++) {
      const a = nos[i], b = nos[j]; // a é sempre a mais antiga
      const d = dist(a.pos.x, a.pos.y, b.pos.x, b.pos.y);
      const chave = a.id + '-' + b.id;
      const lig = ligacoes.get(chave);

      if (d < CONFIG.distMax && a.nasc > 0.4 && b.nasc > 0.4) {
        if (lig) {
          lig.p = min(1, lig.p + CONFIG.velLigacao);
          if (lig.p >= 1) lig.idade++;
        } else {
          ligacoes.set(chave, { a, b, p: 0, idade: 0, brilho: 0, viva: true });
        }
      } else if (lig) {
        lig.p -= CONFIG.velLigacao * 2; // a linha se recolhe quando as bolinhas se afastam
        lig.idade = 0;
        if (lig.p <= 0) {
          lig.viva = false; // pulsos em trânsito nesta linha se apagam
          ligacoes.delete(chave);
        }
      }
    }
  }
  for (const lig of ligacoes.values()) lig.brilho = max(0, lig.brilho - 0.04);
}

// ---------- pulsos ----------

function disparar(n, geracao) {
  n.carga = 1;
  if (n.descanso > 0) return; // ainda se recuperando do último disparo
  n.descanso = CONFIG.refratario;
  for (const lig of ligacoes.values()) {
    if (pulsos.length >= CONFIG.maxPulsos) return;
    if (lig.p < 1) continue;
    if (lig.a === n) pulsos.push({ lig, de: n, para: lig.b, t: 0, geracao });
    else if (lig.b === n) pulsos.push({ lig, de: n, para: lig.a, t: 0, geracao });
  }
}

function dispararAleatorio() {
  const prontos = nos.filter(n => n.nasc >= 1 && n.descanso === 0);
  if (prontos.length > 0) disparar(random(prontos), 0);
}

function atualizarPulsos() {
  if (contador % CONFIG.intervaloPulso === 0) dispararAleatorio();

  for (const n of nos) {
    if (n.pendente > 0) {
      n.pendente--;
      if (n.pendente === 0) disparar(n, 0);
    }
  }

  for (let k = pulsos.length - 1; k >= 0; k--) {
    const pu = pulsos[k];
    if (!pu.lig.viva) {
      pulsos.splice(k, 1);
      continue;
    }
    pu.t += CONFIG.velPulso;
    pu.lig.brilho = 1;
    if (pu.t >= 1) {
      pulsos.splice(k, 1);
      if (pu.geracao < CONFIG.maxGeracao && random() < CONFIG.probPropagar) {
        disparar(pu.para, pu.geracao + 1);
      } else {
        pu.para.carga = max(pu.para.carga, 0.5);
      }
    }
  }

  for (const n of nos) {
    n.carga = max(0, n.carga - 0.035);
    n.descanso = max(0, n.descanso - 1);
  }
}

// ---------- física das bolinhas ----------

function mover() {
  // linha reta + ricochete nas paredes
  for (const n of nos) {
    n.pos.add(n.vel);
    const raio = n.r / 2;
    if (n.pos.x < raio)          { n.pos.x = raio;          n.vel.x =  abs(n.vel.x); n.batida = 1; }
    if (n.pos.x > width - raio)  { n.pos.x = width - raio;  n.vel.x = -abs(n.vel.x); n.batida = 1; }
    if (n.pos.y < raio)          { n.pos.y = raio;          n.vel.y =  abs(n.vel.y); n.batida = 1; }
    if (n.pos.y > height - raio) { n.pos.y = height - raio; n.vel.y = -abs(n.vel.y); n.batida = 1; }
    n.batida = max(0, n.batida - 0.05);
  }
  if (CONFIG.colisoes) colidir();
}

function colidir() {
  // choque elástico entre bolinhas de mesma massa
  for (let i = 0; i < nos.length; i++) {
    for (let j = i + 1; j < nos.length; j++) {
      const a = nos[i], b = nos[j];
      if (a.nasc < 1 || b.nasc < 1) continue;
      const delta = p5.Vector.sub(b.pos, a.pos);
      const d = delta.mag();
      const minimo = (a.r + b.r) / 2;
      if (d === 0 || d >= minimo) continue;

      const normal = delta.div(d);
      const aproximacao = p5.Vector.sub(a.vel, b.vel).dot(normal);
      if (aproximacao > 0) {
        a.vel.sub(p5.Vector.mult(normal, aproximacao));
        b.vel.add(p5.Vector.mult(normal, aproximacao));
        a.batida = b.batida = 1;
      }
      const sobra = (minimo - d) / 2; // separa para não grudarem
      a.pos.sub(p5.Vector.mult(normal, sobra));
      b.pos.add(p5.Vector.mult(normal, sobra));
    }
  }
}

// ---------- desenho ----------

function desenharTriangulos() {
  if (!mostrarTriangulos) return;

  // vizinhança só com ligações completas
  const viz = new Map();
  for (const lig of ligacoes.values()) {
    if (lig.p < 1) continue;
    if (!viz.has(lig.a)) viz.set(lig.a, new Map());
    if (!viz.has(lig.b)) viz.set(lig.b, new Map());
    viz.get(lig.a).set(lig.b, lig);
    viz.get(lig.b).set(lig.a, lig);
  }

  const [cr, cg, cb] = CONFIG.cor;
  const areaRef = CONFIG.distMax * CONFIG.distMax * 0.43; // ~ área do triângulo equilátero de lado distMax
  noStroke();
  for (const lig of ligacoes.values()) {
    if (lig.p < 1) continue;
    const a = lig.a, b = lig.b;
    const va = viz.get(a), vb = viz.get(b);
    for (const [c, ligAC] of va) {
      // cada triângulo é contado uma vez: ids em ordem a < b < c
      if (c.id <= b.id || !vb.has(c)) continue;
      const ligBC = vb.get(c);
      const p1 = a.pos, p2 = b.pos, p3 = c.pos;
      const area = abs((p2.x - p1.x) * (p3.y - p1.y) - (p3.x - p1.x) * (p2.y - p1.y)) / 2;
      const t = constrain(1 - area / areaRef, 0, 1);
      const surgir = min(1, min(lig.idade, min(ligAC.idade, ligBC.idade)) / 40);
      const carga = max(a.carga, max(b.carga, c.carga));
      fill(cr, cg, cb, (CONFIG.alfaTriangulo * t * t + 50 * carga) * surgir * apagando);
      triangle(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    }
  }
}

function desenharLigacoes() {
  const [cr, cg, cb] = CONFIG.cor;
  for (const lig of ligacoes.values()) {
    const a = lig.a.pos; // a bolinha mais antiga é a origem da linha
    const c = lig.b.pos;
    const d = dist(a.x, a.y, c.x, c.y);
    const t = constrain(1 - d / CONFIG.distMax, 0, 1);
    const k = 1 - pow(1 - lig.p, 3);
    stroke(cr, cg, cb, min(255, 40 + 215 * t + 140 * lig.brilho) * apagando);
    strokeWeight(0.5 + 3 * t * t + 1.2 * lig.brilho);
    line(a.x, a.y, lerp(a.x, c.x, k), lerp(a.y, c.y, k));
  }
}

function desenharPulsos() {
  const [pr, pg, pb] = CONFIG.corPulso;
  noStroke();
  for (const pu of pulsos) {
    const a = pu.de.pos, c = pu.para.pos;
    for (let k = 0; k < 5; k++) { // cabeça + rastro
      const t = pu.t - k * 0.035;
      if (t < 0) break;
      fill(pr, pg, pb, (255 - k * 50) * apagando);
      circle(lerp(a.x, c.x, t), lerp(a.y, c.y, t), 5 - k * 0.8);
    }
  }
}

function desenharNos() {
  const [cr, cg, cb] = CONFIG.cor;
  for (const n of nos) {
    if (n.nasc < 1) { // anel de nascimento
      noFill();
      stroke(cr, cg, cb, 200 * (1 - n.nasc) * apagando);
      strokeWeight(1);
      circle(n.pos.x, n.pos.y, n.r + 40 * n.nasc);
    }
    if (n.pendente > 0) { // anel que se fecha até o disparo
      noFill();
      stroke(cr, cg, cb, 160 * apagando);
      strokeWeight(1);
      circle(n.pos.x, n.pos.y, n.r + n.pendente * 0.5);
    }
    if (n.batida > 0) { // clarão de impacto
      noStroke();
      fill(cr, cg, cb, 120 * n.batida * apagando);
      circle(n.pos.x, n.pos.y, n.r + 18 * n.batida);
    }
    if (n.carga > 0) { // halo de pulso
      noStroke();
      fill(cr, cg, cb, 90 * n.carga * apagando);
      circle(n.pos.x, n.pos.y, n.r + 26 * n.carga);
    }
    stroke(cr, cg, cb, 255 * apagando);
    strokeWeight(1.6);
    fill(cr * n.carga * 0.7, cg * n.carga * 0.7, cb * n.carga * 0.7);
    circle(n.pos.x, n.pos.y, n.r * crescer(n.nasc));
  }
}

function crescer(x) {
  const c = 1.7; // leve "salto" ao aparecer
  return 1 + (c + 1) * pow(x - 1, 3) + c * pow(x - 1, 2);
}

// ---------- fim de ciclo ----------

function verificarFim() {
  const todosNasceram = nos.length >= CONFIG.numNos && nos.every(n => n.nasc >= 1);
  if (!todosNasceram) return;
  if (CONFIG.ESTATICO || !CONFIG.ciclo) return; // parado, o grafo segue vivo pelos pulsos

  if (completoDesde === null) completoDesde = frameCount;
  if (frameCount - completoDesde > CONFIG.esperaFinal) {
    apagando -= 0.012;
    if (apagando <= 0) iniciar();
  }
}

// ---------- controles ----------

function mousePressed(evento) {
  // só o botão esquerdo (funciona no p5 1.x e no 2.x)
  if (evento && evento.button !== undefined && evento.button !== 0) return;
  if (nos.length >= CONFIG.numNos + CONFIG.extrasMouse) return;
  if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) return;
  const n = adicionarNo(mouseX, mouseY);
  n.pendente = 90; // dá tempo para as ligações crescerem antes do disparo
}

function keyPressed() {
  if (key === ' ') {
    if (isLooping()) noLoop();
    else loop();
    return false; // evita rolar a página
  } else if (key === 'r' || key === 'R') {
    iniciar();
  } else if (key === 's' || key === 'S') {
    saveCanvas('geometric-motion-sinapses', 'png');
  } else if (key === 't' || key === 'T') {
    mostrarTriangulos = !mostrarTriangulos;
  } else if (key === 'p' || key === 'P') {
    dispararAleatorio();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  iniciar();
}
