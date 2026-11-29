let canvasPrincipal;
let cenaAtual = "MAPA";
let controlador3D;
let cenasBiomas = {};

const REGIOES_BIOMAS = [
  {
    id: "amazonia",
    nome: "Amazônia",
    labelMapa: "AMAZÔNIA",
    cor: "#558B2F",
    corHover: "#7CB342",
    centroLabel: [215, 165],
    tamanhoTexto: 13,
    vertices: [
      [32, 167], [50, 151], [80, 140], [86, 108], [74, 78], [90, 74],
      [78, 65], [102, 57], [109, 47], [123, 68], [147, 70], [169, 53],
      [155, 19], [179, 21], [202, 24], [222, 16], [220, 46], [232, 69],
      [266, 56], [306, 50], [325, 44], [343, 24], [356, 52], [358, 73],
      [367, 90], [382, 86], [408, 96], [430, 104], [454, 118], [444, 146],
      [428, 152], [395, 165], [396, 188], [384, 220], [374, 215], [346, 246],
      [336, 291], [318, 292], [302, 276], [282, 284], [261, 290], [248, 277],
      [236, 259], [226, 253], [216, 269], [229, 288], [260, 322], [270, 335],
      [252, 339], [238, 330], [202, 294], [164, 282], [134, 256], [134, 232],
      [117, 236], [94, 252], [74, 244], [68, 226], [50, 236], [32, 222],
      [17, 197]
    ]
  },
  {
    id: "pantanal",
    nome: "Pantanal",
    labelMapa: "PANTANAL",
    cor: "#7E57C2",
    corHover: "#9575CD",
    centroLabel: [274, 366],
    tamanhoTexto: 8.5,
    vertices: [
      [264, 326], [278, 336], [294, 334], [298, 354], [292, 372], [296, 388],
      [284, 404], [266, 407], [252, 421], [246, 381], [252, 357], [239, 329]
    ]
  },
  {
    id: "caatinga",
    nome: "Caatinga",
    labelMapa: "CAATINGA",
    cor: "#F9A825",
    corHover: "#FDD835",
    centroLabel: [510, 222],
    tamanhoTexto: 10.5,
    vertices: [
      [477, 128], [511, 127], [542, 154], [556, 168], [574, 162], [578, 193],
      [568, 215], [552, 234], [537, 255], [523, 268], [506, 292], [497, 311],
      [481, 314], [467, 324], [454, 307], [454, 286], [462, 256], [456, 232],
      [464, 212], [454, 194], [466, 178], [470, 156]
    ]
  },
  {
    id: "cerrado",
    nome: "Cerrado",
    labelMapa: "CERRADO",
    cor: "#E67E22",
    corHover: "#F39C12",
    centroLabel: [400, 310],
    tamanhoTexto: 12,
    vertices: [
      [454, 118], [477, 128], [470, 156], [466, 178], [454, 194], [464, 212],
      [456, 232], [462, 256], [454, 286], [454, 307], [467, 324], [479, 344],
      [462, 361], [462, 384], [444, 381], [433, 398], [417, 404], [408, 426],
      [387, 442], [373, 440], [371, 423], [353, 424], [381, 412], [379, 390],
      [362, 380], [379, 374], [379, 348], [360, 344], [344, 376], [331, 395],
      [331, 415], [295, 412], [282, 440], [278, 424], [252, 421], [266, 407],
      [284, 404], [296, 388], [292, 372], [298, 354], [294, 334], [278, 336],
      [264, 326], [254, 321], [229, 288], [216, 269], [226, 253], [236, 259],
      [248, 277], [261, 290], [282, 284], [302, 276], [318, 292], [336, 291],
      [346, 246], [374, 215], [384, 220], [396, 188], [395, 165], [428, 152],
      [444, 146]
    ]
  },
  {
    id: "mata_atlantica",
    nome: "Mata Atlântica",
    labelMapa: "MATA\nATLÂNTICA",
    cor: "#2E7D32",
    corHover: "#43A047",
    centroLabel: [350, 458],
    tamanhoTexto: 10,
    vertices: [
      [574, 162], [586, 193], [575, 227], [562, 243], [547, 264], [526, 292],
      [523, 337], [513, 367], [498, 404], [486, 426], [443, 437], [402, 448],
      [385, 502], [369, 526], [336, 532], [307, 528], [319, 512], [295, 499],
      [307, 485], [292, 461], [282, 440], [295, 412], [331, 415], [331, 395],
      [344, 376], [360, 344], [379, 348], [379, 374], [362, 380], [379, 390],
      [381, 412], [353, 424], [371, 423], [373, 440], [387, 442], [408, 426],
      [417, 404], [433, 398], [444, 381], [462, 384], [462, 361], [479, 344],
      [467, 324], [481, 314], [497, 311], [506, 292], [523, 268], [537, 255],
      [552, 234], [568, 215], [578, 193]
    ]
  },
  {
    id: "pampa",
    nome: "Pampa",
    labelMapa: "PAMPA",
    cor: "#A3B18A",
    corHover: "#CCD5AE",
    centroLabel: [312, 544],
    tamanhoTexto: 9.5,
    vertices: [
      [295, 499], [319, 512], [307, 528], [336, 532], [369, 526], [352, 542],
      [336, 566], [324, 586], [308, 566], [288, 554], [264, 536], [272, 514]
    ]
  }
];

function setup() {
  criarCanvasModo("2D");
  controlador3D = new ControladorPrimeiraPessoa();
  cenasBiomas = {
    amazonia: typeof CenaAmazonia !== "undefined" ? CenaAmazonia : null,
    cerrado: typeof CenaCerrado !== "undefined" ? CenaCerrado : null,
    caatinga: typeof CenaCaatinga !== "undefined" ? CenaCaatinga : null,
    mata_atlantica: typeof CenaMataAtlantica !== "undefined" ? CenaMataAtlantica : null,
    pantanal: typeof CenaPantanal !== "undefined" ? CenaPantanal : null,
    pampa: typeof CenaPampa !== "undefined" ? CenaPampa : null
  };
}

function criarCanvasModo(modo) {
  if (canvasPrincipal) {
    canvasPrincipal.remove();
  }

  if (modo === "WEBGL") {
    canvasPrincipal = createCanvas(windowWidth, windowHeight, WEBGL);
    perspective(PI / 3, width / height, 4, 4500);
  } else {
    canvasPrincipal = createCanvas(windowWidth, windowHeight);
  }

  // Garante que o canvas receba foco imediato para teclas
  if (canvasPrincipal && canvasPrincipal.elt) {
    canvasPrincipal.elt.setAttribute("tabindex", "0");
    canvasPrincipal.elt.style.outline = "none";
    canvasPrincipal.elt.focus();
  }
}

function draw() {
  if (cenaAtual === "MAPA") {
    desenharMapa2D();
  } else {
    const bioma = cenasBiomas[cenaAtual];
    if (bioma && controlador3D) {
      controlador3D.atualizar();
      if (window.SistemaScanner && controlador3D) {
    window.SistemaScanner.atualizar(controlador3D, cenaAtual, bioma);
  }
      controlador3D.aplicarCamera();
      bioma.desenhar();
    }
  }
}

// ==========================================
// ETAPA 1: MAPA 2D INTERATIVO
// ==========================================

function obterTransformacaoMapa() {
  const escala = min(width, height) / 630;
  const offsetX = (width - 610 * escala) / 2;
  const offsetY = (height - 605 * escala) / 2;
  return { escala, offsetX, offsetY };
}

function desenharMapa2D() {
  background("#0f172a");

  const { escala, offsetX, offsetY } = obterTransformacaoMapa();
  const mx = (mouseX - offsetX) / escala;
  const my = (mouseY - offsetY) / escala;

  let biomaEmFoco = null;

  push();
  translate(offsetX, offsetY);
  scale(escala);
  
  // Sombra sutil sob o território brasileiro
  push();
  translate(5, 7);
  noStroke();
  fill(0, 0, 0, 95);
  for (const regiao of REGIOES_BIOMAS) {
    beginShape();
    for (const [vx, vy] of regiao.vertices) {
      vertex(vx, vy);
    }
    endShape(CLOSE);
  }
  pop();

  for (const regiao of REGIOES_BIOMAS) {
    const sobre = pontoNoPoligono(mx, my, regiao.vertices);
    if (sobre) biomaEmFoco = regiao;

    fill(sobre ? regiao.corHover : regiao.cor);
    stroke("#1e293b");
    strokeWeight(1.6 / escala);
    strokeJoin(ROUND);

    beginShape();
    for (const [vx, vy] of regiao.vertices) {
      vertex(vx, vy);
    }
    endShape(CLOSE);
  }
  
  for (const regiao of REGIOES_BIOMAS) {
    const ativo = biomaEmFoco && biomaEmFoco.id === regiao.id;
    const tam = regiao.tamanhoTexto || 11;

    textAlign(CENTER, CENTER);
    textSize(tam);
    textLeading(tam * 1.15);
    textStyle(BOLD);

    // Contorno escuro para legibilidade sobre qualquer cor
    fill(15, 23, 42, 210);
    noStroke();
    text(regiao.labelMapa, regiao.centroLabel[0] + 1, regiao.centroLabel[1] + 1);

    fill(ativo ? "#ffffff" : "#f8fafc");
    text(regiao.labelMapa, regiao.centroLabel[0], regiao.centroLabel[1]);
  }

  pop();

  desenharLegenda2D(biomaEmFoco);
  cursor(biomaEmFoco ? HAND : ARROW);
}

function desenharLegenda2D(biomaEmFoco) {
  const larguraBox = 195;
  const alturaBox = 28 + REGIOES_BIOMAS.length * 24;
  const x = width - larguraBox - 20;
  const y = height - alturaBox - 20;

  push();
  fill(15, 23, 42, 225);
  stroke(148, 163, 184, 70);
  strokeWeight(1);
  rect(x, y, larguraBox, alturaBox, 10);

  noStroke();
  fill("#94a3b8");
  textAlign(LEFT, TOP);
  textSize(11);
  textStyle(BOLD);
  text("BIOMAS DO BRASIL", x + 14, y + 10);

  REGIOES_BIOMAS.forEach((regiao, i) => {
    const itemY = y + 32 + i * 24;
    const ativo = biomaEmFoco && biomaEmFoco.id === regiao.id;

    fill(ativo ? regiao.corHover : regiao.cor);
    rect(x + 14, itemY, 14, 14, 4);

    fill(ativo ? "#ffffff" : "#e2e8f0");
    textSize(12);
    textStyle(ativo ? BOLD : NORMAL);
    text(regiao.nome, x + 36, itemY + 1);
  });
  pop();
}

function mousePressed() {
  if (cenaAtual === "MAPA") {
    const { escala, offsetX, offsetY } = obterTransformacaoMapa();
    const mx = (mouseX - offsetX) / escala;
    const my = (mouseY - offsetY) / escala;

    for (const regiao of REGIOES_BIOMAS) {
      if (pontoNoPoligono(mx, my, regiao.vertices)) {
        entrarNoBioma(regiao);
        break;
      }
    }
  } else if (canvasPrincipal && canvasPrincipal.elt) {
    canvasPrincipal.elt.focus();
    if (canvasPrincipal.elt.requestPointerLock) {
      try {
        const promessa = canvasPrincipal.elt.requestPointerLock();
        if (promessa && typeof promessa.catch === "function") {
          promessa.catch(() => {});
        }
      } catch (e) {}
    }
  }
}

function entrarNoBioma(regiao) {
  const bioma = cenasBiomas[regiao.id];
  if (!bioma) {
    console.error(`Cena "${regiao.id}" não encontrada.`);
    return;
  }

  cenaAtual = regiao.id;
  criarCanvasModo("WEBGL");

  if (!controlador3D) {
    controlador3D = new ControladorPrimeiraPessoa();
  }
  controlador3D.resetar();
  if (bioma.iniciar) {
    bioma.iniciar();
  }

  document.body.classList.add("modo-3d");
  document.getElementById("hud-titulo").innerText = `Bioma: ${regiao.nome}`;
  document.getElementById("hud-desc").innerText =
    "Explore o ambiente e use o Biovisor [C] para analisar fauna e flora.";
  noCursor();
  controlador3D.travarMouse();
}

function voltarParaMapa() {
  cenaAtual = "MAPA";
  
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  if (controlador3D) {
    controlador3D.limparTeclas();
  }
  
  if (window.SistemaScanner) {
    window.SistemaScanner.fecharFicha();
  }
  cursor(ARROW);
  criarCanvasModo("2D");

  document.body.classList.remove("modo-3d");
  document.getElementById("hud-titulo").innerText = "Mapa dos Biomas do Brasil";
  document.getElementById("hud-desc").innerText =
    "Clique em uma região colorida para explorar o bioma em 3D.";
}
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (cenaAtual !== "MAPA") {
    perspective(PI / 3, width / height, 4, 4500);
  }
}

function pontoNoPoligono(px, py, vertices) {
  let dentro = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i][0], yi = vertices[i][1];
    const xj = vertices[j][0], yj = vertices[j][1];
    const intersecta =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersecta) dentro = !dentro;
  }
  return dentro;
}

// ==========================================
// CONTROLADOR 3D EM PRIMEIRA PESSOA
// ==========================================

class ControladorPrimeiraPessoa {
  constructor() {
    this.velocidadeBase = 8;
    this.sensibilidade = 0.003;
    this.alturaOlhos = -70;
    this.gravidade = 0.6;
    this.teclas = new Set();
    this.ultimoMouseX = null;
    this.ultimoMouseY = null;

    this.resetar();
    this.registrarEventosNativos();
  }
  
  travarMouse() {
    if (
      cenaAtual !== "MAPA" &&
      canvasPrincipal &&
      canvasPrincipal.elt &&
      document.pointerLockElement !== canvasPrincipal.elt
    ) {
      const promessa = canvasPrincipal.elt.requestPointerLock?.();
      if (promessa && typeof promessa.catch === "function") {
        promessa.catch(() => {});
      }
    }
  }

  registrarEventosNativos() {
    window.addEventListener("keydown", (e) => {
      if (cenaAtual === "MAPA") return;
      
      if (e.code === "KeyM") {
        voltarParaMapa();
        return;
      }
      
      this.travarMouse();

      if (e.code === "KeyC" && window.SistemaScanner) {
        window.SistemaScanner.iniciarScan();
        return;
      }

      if (e.code === "KeyX" && window.SistemaScanner) {
        window.SistemaScanner.fecharFicha();
        return;
      }

      this.teclas.add(e.code);

      // Pulo com Espaço se estiver no chão
      if (e.code === "Space" && this.noChao) {
        this.velY = -11;
        this.noChao = false;
      }
    });

    window.addEventListener("keyup", (e) => {
      this.teclas.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.limparTeclas();
    });

    window.addEventListener("mousemove", (e) => {
      if (cenaAtual === "MAPA") return;
    
    // Garante que qualquer clique na tela prenda o cursor novamente
    window.addEventListener("mousedown", () => {
      if (cenaAtual !== "MAPA") {
        this.travarMouse();
      }
    });

    // Tenta reativar a trava automaticamente se o usuário sair dela sem voltar ao mapa
    document.addEventListener("pointerlockchange", () => {
      if (cenaAtual !== "MAPA") {
        if (document.pointerLockElement === canvasPrincipal?.elt) {
          noCursor();
        } else {
          noCursor();
          setTimeout(() => this.travarMouse(), 50);
        }
      }
    });
    
      const travaAtiva =
        canvasPrincipal && document.pointerLockElement === canvasPrincipal.elt;
      const arrastando = e.buttons === 1;

      if (travaAtiva || arrastando) {
        const dx =
          typeof e.movementX === "number"
            ? e.movementX
            : this.ultimoMouseX !== null
              ? e.clientX - this.ultimoMouseX
              : 0;
        const dy =
          typeof e.movementY === "number"
            ? e.movementY
            : this.ultimoMouseY !== null
              ? e.clientY - this.ultimoMouseY
              : 0;

        this.yaw += dx * this.sensibilidade;
        this.pitch -= dy * this.sensibilidade;
        this.pitch = constrain(this.pitch, -1.4, 1.4);
      }

      this.ultimoMouseX = e.clientX;
      this.ultimoMouseY = e.clientY;
    });
  }

  limparTeclas() {
    this.teclas.clear();
  }

  resetar() {
    this.pos = createVector(0, this.alturaOlhos, 380);
    this.yaw = -HALF_PI;
    this.pitch = 0;
    this.velY = 0;
    this.noChao = true;
    this.limparTeclas();
  }

  atualizar() {
    const correndo =
      this.teclas.has("ShiftLeft") || this.teclas.has("ShiftRight");
    const vel = correndo ? this.velocidadeBase * 1.8 : this.velocidadeBase;

    const frenteX = cos(this.yaw);
    const frenteZ = sin(this.yaw);
    const direitaX = -sin(this.yaw);
    const direitaZ = cos(this.yaw);

    let moveX = 0;
    let moveZ = 0;

    if (this.teclas.has("KeyW") || this.teclas.has("ArrowUp")) {
      moveX += frenteX;
      moveZ += frenteZ;
    }
    if (this.teclas.has("KeyS") || this.teclas.has("ArrowDown")) {
      moveX -= frenteX;
      moveZ -= frenteZ;
    }
    if (this.teclas.has("KeyD") || this.teclas.has("ArrowRight")) {
      moveX += direitaX;
      moveZ += direitaZ;
    }
    if (this.teclas.has("KeyA") || this.teclas.has("ArrowLeft")) {
      moveX -= direitaX;
      moveZ -= direitaZ;
    }

    // Normaliza movimento diagonal para manter velocidade constante
    const mag = hypot(moveX, moveZ);
    if (mag > 0) {
      this.pos.x += (moveX / mag) * vel;
      this.pos.z += (moveZ / mag) * vel;
    }

    // Limita a área caminhável dentro do terreno do bioma
    this.pos.x = constrain(this.pos.x, -1150, 1150);
    this.pos.z = constrain(this.pos.z, -1150, 1150);

    // Aplica colisão com objetos e limites do bioma ativo
    const bioma = cenasBiomas[cenaAtual];
    if (bioma && typeof bioma.resolverColisoes === "function") {
      bioma.resolverColisoes(this.pos, 34);
    }

    let alturaChao = 0;
    if (bioma && typeof bioma.alturaTerreno === "function") {
      const r = 22;
      alturaChao = Math.min(
        bioma.alturaTerreno(this.pos.x, this.pos.z),
        bioma.alturaTerreno(this.pos.x + r, this.pos.z),
        bioma.alturaTerreno(this.pos.x - r, this.pos.z),
        bioma.alturaTerreno(this.pos.x, this.pos.z + r),
        bioma.alturaTerreno(this.pos.x, this.pos.z - r)
      );
    }
    const nivelOlhosNoChao = alturaChao + this.alturaOlhos;

    // Física vertical (pulo e gravidade acompanhando o relevo)
    this.velY += this.gravidade;
    this.pos.y += this.velY;

    if (this.pos.y >= nivelOlhosNoChao) {
      this.pos.y = nivelOlhosNoChao;
      this.velY = 0;
      this.noChao = true;
    }
  }

  aplicarCamera() {
    const dirX = cos(this.yaw) * cos(this.pitch);
    const dirY = -sin(this.pitch);
    const dirZ = sin(this.yaw) * cos(this.pitch);

    camera(
      this.pos.x,
      this.pos.y,
      this.pos.z,
      this.pos.x + dirX,
      this.pos.y + dirY,
      this.pos.z + dirZ,
      0,
      1,
      0
    );
  }
}

function hypot(a, b) {
  return Math.sqrt(a * a + b * b);
}