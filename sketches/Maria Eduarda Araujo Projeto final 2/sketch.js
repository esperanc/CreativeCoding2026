/**
 * PROJETO FINAL - PARTE 2: O Livro Monstruoso e o Retrato Vivo do Trio de Ouro
 * Curta de animação estilo Pixar/Disney controlado por linha do tempo (millis).
 * 
 * Coreografia do Retrato Vivo (Ato 6):
 * 1. (32.5s - 35.3s): Rony, Harry e Hermione entram caminhando na foto pelos lados.
 * 2. (35.3s - 36.9s): Eles se aproximam no centro da fotografia.
 * 3. (36.9s - 41.1s): Abraço coletivo animado (braços do Harry por TRÁS de Rony e Hermione,
 *                     mãos sobre os ombros externos, balanço alegre e sorriso de olhos fechados).
 * 4. (41.1s+): Eles se soltam, olham para o espectador e dão tchau para a câmera!
 * 
 * Atalhos de Teste:
 * - Clique na tela ou aperte '1': reinicia do começo (0s).
 * - Aperte '2': pula para a abertura do livro estilo Disney (24.5s).
 * - Aperte '3': pula direto para o zoom da foto e a entrada do Trio (31.8s).
 */

const VEL_TREMIDA = 48.0;
const FORCA_TREMIDA_X = 4.8;
const FORCA_TREMIDA_Y = 3.6;

const COMP_MAX_LINGUA = 105;
const LARG_MAX_LINGUA = 22;
const VEL_ONDULACAO_LINGUA = 6.5;

const VEL_DENTES_ABERTO = 6.0;
const AMP_DENTES_ABERTO = 3.2;

const FATOR_TAM_OLHOS = 1.0;

const ZOOM_FINAL_FOTO = 2.65;      
const VEL_PASSOS_TRIO = 10.5;      
const VEL_BALANCO_ABRACO = 4.2;    
const AMP_BALANCO_ABRACO = 0.085;  
const VEL_TCHAU_CAMERA = 11.0;     

const LIVRO_W = 260;
const LIVRO_H = 340;
const ESPESSURA_LIVRO = 52;

const POS_Y_FIVELAS = [-122, 122];

const OLHOS_ARANHA = [
  { bx:  16, by: -36, r: 58 * FATOR_TAM_OLHOS, altDomo: 40, incl: -0.15 },
  { bx:  16, by:  36, r: 58 * FATOR_TAM_OLHOS, altDomo: 40, incl:  0.15 },
  { bx:   8, by: -96, r: 42 * FATOR_TAM_OLHOS, altDomo: 30, incl: -0.25 },
  { bx:   8, by:  96, r: 42 * FATOR_TAM_OLHOS, altDomo: 30, incl:  0.25 },
  { bx: -36, by: -54, r: 36 * FATOR_TAM_OLHOS, altDomo: 42, incl: -0.12 },
  { bx: -36, by:  54, r: 36 * FATOR_TAM_OLHOS, altDomo: 42, incl:  0.12 },
  { bx: -46, by: -104, r: 28 * FATOR_TAM_OLHOS, altDomo: 30, incl: -0.28 },
  { bx: -46, by:  104, r: 28 * FATOR_TAM_OLHOS, altDomo: 30, incl:  0.28 }
];

let poeira = [];
let pelosBorda = [];
let pelosCapa = [];
let faiscas = [];
let tempoInicio = 0;

function setup() {
  createCanvas(960, 640);
  tempoInicio = millis();

  for (let i = 0; i < 55; i++) {
    poeira.push({
      x: random(width),
      y: random(height),
      r: random(1.5, 4.0),
      velY: random(-0.35, -0.12),
      fase: random(TWO_PI),
      brilho: random(90, 210)
    });
  }

  let qtdBorda = 84;
  for (let i = 0; i < qtdBorda; i++) {
    let ang = map(i, 0, qtdBorda, 0, TWO_PI);
    pelosBorda.push({
      ang: ang,
      comp: random(22, 35),
      larg: random(11, 18),
      curva: random(-0.28, 0.28),
      tom: random(-14, 18),
      fase: random(TWO_PI)
    });
  }

  for (let by = -LIVRO_H * 0.46; by <= LIVRO_H * 0.46; by += 17) {
    for (let bx = -LIVRO_W * 0.45; bx <= LIVRO_W * 0.44; bx += 18) {
      let jx = bx + random(-6, 6);
      let jy = by + random(-6, 6);
      let angPelo = atan2(jy, jx + 10) + random(-0.22, 0.22);
      pelosCapa.push({
        bx: jx,
        by: jy,
        bz: alturaRelevoCapa(jx, jy),
        ang: angPelo,
        comp: random(22, 33),
        larg: random(9, 15),
        tom: random(-15, 20),
        fase: random(TWO_PI)
      });
    }
  }
}

function mousePressed() {
  tempoInicio = millis();
  faiscas = [];
}

function keyPressed() {
  if (key === '1') {
    tempoInicio = millis();
    faiscas = [];
  } else if (key === '2') {
    tempoInicio = millis() - 24500;
    faiscas = [];
  } else if (key === '3') {
    tempoInicio = millis() - 31800;
    faiscas = [];
  }
}

function draw() {
  let t = (millis() - tempoInicio) / 1000.0;

  let camPitch = 0.0;
  if (t >= 4.2 && t < 7.8) {
    camPitch = easeInOutCubic(constrain((t - 4.2) / 3.6, 0, 1));
  } else if (t >= 7.8) {
    camPitch = 1.0;
  }

  let camZoom = 1.0;
  let camOffX = 0;
  let camOffY = 0;
  if (t > 31.2) {
    let pZ = easeInOutCubic(constrain((t - 31.2) / 3.4, 0, 1));
    camZoom = lerp(1.0, ZOOM_FINAL_FOTO, pZ);
    camOffX = lerp(0, -121, pZ);
    camOffY = lerp(0, 24, pZ);
  }

  push();
  translate(width / 2, height / 2);
  scale(camZoom);
  translate(-width / 2 + camOffX, -height / 2 + camOffY);

  desenharCenarioMesa(t, camPitch);

  if (t < 24.5) {
    cenaLivroMonstruoso3D(t, camPitch);
  } else {
    cenaLivroAbrindoDisney(t);
  }

  atualizarDesenharFaiscas();
  desenharPoeiraMagica(t);

  pop();

  desenharVinhetaHUD(t);
}

function alturaRelevoCapa(bx, by) {
  let nivelPlano = ESPESSURA_LIVRO * 0.5;
  let dx = (bx + 10) / 76;
  let dy = by / 128;
  let d2 = dx * dx + dy * dy;
  let elevacaoDomo = 0;
  if (d2 < 1.0) {
    elevacaoDomo = pow(1.0 - d2, 1.5) * 40;
  }
  return nivelPlano + elevacaoDomo;
}

function proj3D(bx, by, bz, camPitch) {
  let yaw = lerp(1.36, 0.0, camPitch);
  let elev = lerp(0.17, HALF_PI, camPitch);

  let rx = bx * cos(yaw) - by * sin(yaw);
  let ry = bx * sin(yaw) + by * cos(yaw);

  return {
    x: rx,
    y: ry * sin(elev) - bz * cos(elev)
  };
}

function curvaMat(x0, y0, cx1, cy1, cx2, cy2, x3, y3, passos = 10) {
  for (let i = 1; i <= passos; i++) {
    let u = i / passos;
    let inv = 1 - u;
    let x = inv * inv * inv * x0 +
            3 * inv * inv * u * cx1 +
            3 * inv * u * u * cx2 +
            u * u * u * x3;
    let y = inv * inv * inv * y0 +
            3 * inv * inv * u * cy1 +
            3 * inv * u * u * cy2 +
            u * u * u * y3;
    vertex(x, y);
  }
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * pow(x - 1, 3) + c1 * pow(x - 1, 2);
}

function desenharCenarioMesa(t, camPitch) {
  background(14, 7, 6);
  let ctx = drawingContext;

  let horizonteY = lerp(height * 0.44, -120, camPitch);

  if (horizonteY > 0) {
    let gradParede = ctx.createLinearGradient(0, 0, 0, horizonteY);
    gradParede.addColorStop(0, "rgb(10, 5, 6)");
    gradParede.addColorStop(1, "rgb(34, 16, 12)");
    ctx.fillStyle = gradParede;
    noStroke();
    rect(0, 0, width, horizonteY + 10);

    stroke(18, 9, 7, 120);
    strokeWeight(2);
    for (let y = 0; y < horizonteY; y += 54) {
      line(0, y, width, y);
      let off = (floor(y / 54) % 2) * 65;
      for (let x = off; x < width; x += 130) {
        line(x, y, x, min(y + 54, horizonteY));
      }
    }
  }

  let topoMesa = max(0, horizonteY);
  let pulso = sin(t * 2.5) * 12;
  let luzY = lerp(height * 0.66, height * 0.5, camPitch);

  let gradMesa = ctx.createRadialGradient(
    width * 0.5, luzY, 20,
    width * 0.5, luzY, 540 + pulso
  );
  gradMesa.addColorStop(0, "rgb(88, 46, 26)");
  gradMesa.addColorStop(0.55, "rgb(45, 22, 13)");
  gradMesa.addColorStop(1, "rgb(16, 8, 5)");
  ctx.fillStyle = gradMesa;
  noStroke();
  rect(0, topoMesa, width, height - topoMesa);

  if (horizonteY > 0) {
    stroke(110, 62, 36, 150);
    strokeWeight(3);
    line(0, horizonteY, width, horizonteY);
  }

  let espTabua = lerp(55, 135, camPitch);
  stroke(20, 9, 5, 150);
  strokeWeight(2.5);
  for (let y = topoMesa + espTabua * 0.6; y < height; y += espTabua) {
    line(0, y, width, y);
    stroke(120, 68, 40, 32);
    line(0, y + 2, width, y + 2);
    stroke(20, 9, 5, 150);
  }
  noStroke();
}

function cenaLivroMonstruoso3D(t, camPitch) {
  let cx = width * 0.5;
  let cy = lerp(height * 0.65, height * 0.51, camPitch);

  let moveX = 0;
  let moveY = 0;
  let rotLivro = 0;
  let aberturaBoca = 0.0;
  let extensaoLingua = 0.0;
  let tensaoFivelas = 0.0;
  let fivelasSoltas = 0.0;
  let ericarPelos = 0.0;
  let aberturaOlhos = [0, 0, 0, 0, 0, 0, 0, 0];

  let olharFrente = 4.5;
  let olharLateral = 0.0;
  let raivaPalpebra = 0.0;
  let contracaoPupila = 1.0;

  if (t < 4.2) {
    let resp = sin(t * 2.2);
    aberturaBoca = map(resp, -1, 1, 0.0, 0.05);
    tensaoFivelas = map(resp, -1, 1, 0.0, 0.12);
    moveY = -resp * 2.0;
  } else if (t < 7.8) {
    let resp = sin(t * 2.4);
    aberturaBoca = map(resp, -1, 1, 0.0, 0.04);
  } else if (t < 16.0) {
    let tAto3 = t - 7.8;

    for (let i = 0; i < 8; i++) {
      let atraso = floor(i / 2) * 0.65;
      let u = constrain((tAto3 - atraso) / 0.75, 0, 1);
      aberturaOlhos[i] = constrain(easeOutBack(u), 0, 1);
    }

    if (tAto3 < 3.2) {
      olharFrente = 5.0;
      olharLateral = 0.0;
    } else if (tAto3 < 6.0) {
      let tLados = tAto3 - 3.2;
      olharFrente = lerp(5.0, 2.5, tLados / 2.8);
      olharLateral = sin((tLados / 2.8) * TWO_PI) * 10.5;

      if (tAto3 > 4.45 && tAto3 < 4.65) {
        for (let i = 0; i < 8; i++) aberturaOlhos[i] = 0.08;
      }
    } else {
      let tEncara = tAto3 - 6.0;
      let pEncara = easeInOutCubic(constrain(tEncara / 0.55, 0, 1));

      olharFrente = lerp(2.5, 0.0, pEncara);
      olharLateral = 0.0;

      contracaoPupila = lerp(1.0, 0.65, pEncara);
      raivaPalpebra = easeInOutCubic(constrain((tEncara - 0.35) / 1.1, 0, 1));
      ericarPelos = raivaPalpebra * 0.65;

      if (tEncara > 1.3) {
        let pEstresse = (tEncara - 1.3) / 0.9;
        moveX = sin(t * VEL_TREMIDA) * (FORCA_TREMIDA_X * 0.6) * pEstresse;
        moveY = cos(t * (VEL_TREMIDA * 0.9)) * (FORCA_TREMIDA_Y * 0.6) * pEstresse;
        aberturaBoca = pEstresse * 0.22;
        extensaoLingua = pEstresse * 0.45;
      }
    }
  } else {
    for (let i = 0; i < 8; i++) aberturaOlhos[i] = 1.0;
    raivaPalpebra = 1.0;
    ericarPelos = 1.0;

    if (t < 20.2) {
      let tLuta = t - 16.0;
      let ondaEsforco = abs(sin((tLuta / 4.2) * PI * 3.0));

      let tremeX = sin(t * VEL_TREMIDA) * (FORCA_TREMIDA_X * (0.7 + ondaEsforco * 0.6));
      let tremeY = cos(t * (VEL_TREMIDA * 0.92)) * (FORCA_TREMIDA_Y * (0.7 + ondaEsforco * 0.6));

      moveX = ondaEsforco * 14 + tremeX;
      moveY = -ondaEsforco * 10 + tremeY;
      rotLivro = sin(t * (VEL_TREMIDA * 0.55)) * 0.035;

      aberturaBoca = 0.34 + ondaEsforco * 0.38;
      extensaoLingua = 0.70 + ondaEsforco * 0.30;
      tensaoFivelas = 0.6 + ondaEsforco * 0.8;

      olharFrente = ondaEsforco * 3.0;
      olharLateral = sin(t * 6.0) * 3.0;
      contracaoPupila = 0.70;
    } else if (t < 23.3) {
      fivelasSoltas = constrain((t - 20.2) / 0.45, 0, 1);
      if (faiscas.length === 0) {
        gerarExplosaoFivelas(cx + 132, cy + POS_Y_FIVELAS[0]);
        gerarExplosaoFivelas(cx + 132, cy + POS_Y_FIVELAS[1]);
      }

      let tLivre = t - 20.2;
      let bote = abs(sin((tLivre / 3.1) * PI * 2.0));
      let tremeLivre = sin(t * VEL_TREMIDA) * (FORCA_TREMIDA_X * 0.5);

      aberturaBoca = 0.35 + bote * 0.65;
      extensaoLingua = 0.75 + bote * 0.35;
      moveX = bote * 26 + tremeLivre;
      moveY = -bote * 16;
      rotLivro = sin((tLivre / 3.1) * TWO_PI) * 0.05;
      olharFrente = 4.5 * bote;
      olharLateral = 0;
    } else {
      fivelasSoltas = 1.0;
      let pCalma = easeInOutCubic(constrain((t - 23.3) / 1.2, 0, 1));
      aberturaBoca = lerp(0.35, 0.0, pCalma);
      extensaoLingua = lerp(0.60, 0.0, constrain(pCalma * 1.5, 0, 1));
      ericarPelos = lerp(1.0, 0.2, pCalma);
      raivaPalpebra = lerp(1.0, 0.0, pCalma);
      moveX = 0;
      moveY = 0;
      rotLivro = 0;
      olharFrente = lerp(3.0, 0.0, pCalma);
      olharLateral = 0;
    }
  }

  push();
  translate(cx + moveX, cy + moveY);
  rotate(rotLivro);

  desenharSombraLivro3D(camPitch);
  desenharMaxilarInferior3D(t, camPitch, aberturaBoca);

  if (fivelasSoltas > 0) {
    desenharDuasFivelasLaterais3D(t, camPitch, aberturaBoca, tensaoFivelas, fivelasSoltas);
  }

  desenharBocaTresBordas3D(t, camPitch, aberturaBoca, extensaoLingua);

  desenharMaxilarSuperior3D(
    t, camPitch, aberturaBoca, ericarPelos,
    aberturaOlhos, olharFrente, olharLateral, raivaPalpebra, contracaoPupila
  );

  if (fivelasSoltas <= 0) {
    desenharDuasFivelasLaterais3D(t, camPitch, aberturaBoca, tensaoFivelas, fivelasSoltas);
  }

  pop();
}

function desenharSombraLivro3D(camPitch) {
  let w2 = LIVRO_W / 2 + 12;
  let h2 = LIVRO_H / 2 + 12;
  let bzSombra = -ESPESSURA_LIVRO * 0.5 - 6;

  let p1 = proj3D(-w2, -h2, bzSombra, camPitch);
  let p2 = proj3D( w2, -h2, bzSombra, camPitch);
  let p3 = proj3D( w2,  h2, bzSombra, camPitch);
  let p4 = proj3D(-w2,  h2, bzSombra, camPitch);

  noStroke();
  fill(6, 2, 1, 200);
  drawingContext.shadowBlur = 38;
  drawingContext.shadowColor = "rgba(0, 0, 0, 0.9)";
  beginShape();
  vertex(p1.x, p1.y + 8);
  vertex(p2.x, p2.y + 8);
  vertex(p3.x, p3.y + 8);
  vertex(p4.x, p4.y + 8);
  endShape(CLOSE);
  drawingContext.shadowBlur = 0;
}

function desenharMaxilarInferior3D(t, camPitch, aberturaBoca) {
  let w2 = LIVRO_W / 2;
  let h2 = LIVRO_H / 2;
  let bzInf = -ESPESSURA_LIVRO * 0.5;

  let c1 = proj3D(-w2, -h2, bzInf, camPitch);
  let c2 = proj3D( w2, -h2, bzInf, camPitch);
  let c3 = proj3D( w2,  h2, bzInf, camPitch);
  let c4 = proj3D(-w2,  h2, bzInf, camPitch);

  fill(24, 14, 9);
  stroke(14, 8, 5);
  strokeWeight(3);
  beginShape();
  vertex(c1.x, c1.y);
  vertex(c2.x, c2.y);
  vertex(c3.x, c3.y);
  vertex(c4.x, c4.y);
  endShape(CLOSE);
  noStroke();
}

function desenharBocaTresBordas3D(t, camPitch, aberturaBoca, extensaoLingua) {
  let w2 = LIVRO_W / 2;
  let h2 = LIVRO_H / 2;
  let bzInf = -ESPESSURA_LIVRO * 0.5 + 4;
  let bzSupBase = ESPESSURA_LIVRO * 0.5 - 4 + aberturaBoca * 28;
  let projecaoFora = 12 + aberturaBoca * 28;

  let g1 = proj3D(-w2 + 18, -h2 - projecaoFora * 0.4, 0, camPitch);
  let g2 = proj3D( w2 + projecaoFora * 0.5, -h2 - projecaoFora * 0.4, 0, camPitch);
  let g3 = proj3D( w2 + projecaoFora * 0.5,  h2 + projecaoFora * 0.4, 0, camPitch);
  let g4 = proj3D(-w2 + 18,  h2 + projecaoFora * 0.4, 0, camPitch);

  fill(42, 9, 13);
  noStroke();
  beginShape();
  vertex(g1.x, g1.y);
  vertex(g2.x, g2.y);
  vertex(g3.x, g3.y);
  vertex(g4.x, g4.y);
  endShape(CLOSE);

  function desenharDenteInferiorEGengiva(bx, by, nx, ny, idx) {
    let alcanceFora = projecaoFora * (0.78 + (idx % 2) * 0.22);

    let pGengInf = proj3D(bx + nx * 4, by + ny * 4, bzInf + 2, camPitch);
    let pGengSup = proj3D(bx + nx * 4, by + ny * 4, bzSupBase - 2, camPitch);
    fill(130, 30, 42);
    noStroke();
    ellipse(pGengInf.x, pGengInf.y, 15, 13);
    ellipse(pGengSup.x, pGengSup.y, 15, 13);

    let biEsq = proj3D(bx - ny * 6, by + nx * 6, bzInf + 2, camPitch);
    let biDir = proj3D(bx + ny * 6, by - nx * 6, bzInf + 2, camPitch);
    let pontaInf = proj3D(
      bx + nx * (alcanceFora * 0.85),
      by + ny * (alcanceFora * 0.85),
      lerp(bzInf, bzSupBase, 0.55),
      camPitch
    );
    fill(232, 220, 190);
    stroke(160, 140, 110, 160);
    strokeWeight(1);
    triangle(biEsq.x, biEsq.y, biDir.x, biDir.y, pontaInf.x, pontaInf.y);
    noStroke();
  }

  for (let i = 0; i < 7; i++) {
    let bx = map(i, 0, 6, -w2 + 38, w2 - 18);
    desenharDenteInferiorEGengiva(bx, -h2, 0.15, -1.0, i);
    desenharDenteInferiorEGengiva(bx,  h2, 0.15,  1.0, i + 20);
  }
  for (let i = 0; i < 10; i++) {
    let by = map(i, 0, 9, -h2 + 20, h2 - 20);
    desenharDenteInferiorEGengiva(w2, by, 1.0, 0.0, i + 40);
  }

  if (extensaoLingua > 0.04) {
    let comp = extensaoLingua * COMP_MAX_LINGUA;
    let passosLingua = 16;
    let bordaSup = [];
    let bordaInf = [];
    let centroLingua = [];

    for (let i = 0; i <= passosLingua; i++) {
      let s = i / passosLingua;
      let bx = lerp(w2 - 18, w2 + comp, s);
      let ondaY = sin(s * PI * 1.35 - t * VEL_ONDULACAO_LINGUA) * (24 * pow(s, 1.1) * extensaoLingua);
      let bz = sin(s * PI) * 8 - s * 4;
      let meiaLargura = sin(pow(s, 0.45) * PI) * LARG_MAX_LINGUA;

      bordaSup.push(proj3D(bx, ondaY - meiaLargura, bz, camPitch));
      bordaInf.push(proj3D(bx, ondaY + meiaLargura, bz, camPitch));
      centroLingua.push(proj3D(bx, ondaY, bz + 2, camPitch));
    }

    noStroke();
    fill(35, 8, 12, 160);
    beginShape();
    for (let i = 0; i <= passosLingua; i++) vertex(bordaSup[i].x + 2, bordaSup[i].y + 5);
    for (let i = passosLingua; i >= 0; i--) vertex(bordaInf[i].x + 2, bordaInf[i].y + 5);
    endShape(CLOSE);

    fill(198, 48, 70);
    stroke(115, 18, 34);
    strokeWeight(2.2);
    beginShape();
    for (let i = 0; i <= passosLingua; i++) {
      vertex(bordaSup[i].x, bordaSup[i].y);
    }
    for (let i = passosLingua; i >= 0; i--) {
      vertex(bordaInf[i].x, bordaInf[i].y);
    }
    endShape(CLOSE);

    noFill();
    stroke(135, 22, 40, 210);
    strokeWeight(2.2);
    beginShape();
    for (let i = 1; i <= passosLingua - 3; i++) {
      vertex(centroLingua[i].x, centroLingua[i].y);
    }
    endShape();

    stroke(252, 165, 180, 200);
    strokeWeight(3.0);
    beginShape();
    for (let i = 2; i <= passosLingua - 4; i++) {
      vertex(
        lerp(centroLingua[i].x, bordaSup[i].x, 0.35),
        lerp(centroLingua[i].y, bordaSup[i].y, 0.35)
      );
    }
    endShape();
    noStroke();
  }

  function desenharDenteSuperior(bx, by, nx, ny, idx) {
    let alcanceFora = projecaoFora * (0.78 + (idx % 2) * 0.22);
    let desl = 7;
    let bxS = bx + (-ny) * desl;
    let byS = by + (nx) * desl;
    let bsEsq = proj3D(bxS - ny * 6.5, byS + nx * 6.5, bzSupBase - 2, camPitch);
    let bsDir = proj3D(bxS + ny * 6.5, byS - nx * 6.5, bzSupBase - 2, camPitch);
    let pontaSup = proj3D(
      bxS + nx * (alcanceFora * 1.05),
      byS + ny * (alcanceFora * 1.05),
      lerp(bzSupBase, bzInf, 0.62),
      camPitch
    );
    fill(248, 240, 216);
    stroke(160, 140, 110, 160);
    strokeWeight(1);
    triangle(bsEsq.x, bsEsq.y, bsDir.x, bsDir.y, pontaSup.x, pontaSup.y);
    noStroke();
  }

  for (let i = 0; i < 7; i++) {
    let bx = map(i, 0, 6, -w2 + 38, w2 - 18);
    desenharDenteSuperior(bx, -h2, 0.15, -1.0, i);
    desenharDenteSuperior(bx,  h2, 0.15,  1.0, i + 20);
  }
  for (let i = 0; i < 10; i++) {
    let by = map(i, 0, 9, -h2 + 20, h2 - 20);
    desenharDenteSuperior(w2, by, 1.0, 0.0, i + 40);
  }
}

function desenharCerdaTarantula(x, y, comp, larg, curva) {
  let desvioY = comp * curva;
  beginShape();
  vertex(x, y - larg * 0.5);
  curvaMat(
    x, y - larg * 0.5,
    x + comp * 0.45, y - larg * 0.35 + desvioY * 0.4,
    x + comp * 0.8, y - larg * 0.12 + desvioY * 0.8,
    x + comp, y + desvioY, 7
  );
  curvaMat(
    x + comp, y + desvioY,
    x + comp * 0.8, y + larg * 0.18 + desvioY * 0.8,
    x + comp * 0.45, y + larg * 0.4 + desvioY * 0.4,
    x, y + larg * 0.5, 7
  );
  endShape(CLOSE);
}

function desenharCerdaCurta(x, y, comp, larg) {
  beginShape();
  vertex(x, y - larg * 0.45);
  vertex(x + comp * 0.6, y - larg * 0.2);
  vertex(x + comp, y);
  vertex(x + comp * 0.6, y + larg * 0.25);
  vertex(x, y + larg * 0.45);
  endShape(CLOSE);
}

function desenharMaxilarSuperior3D(
  t, camPitch, aberturaBoca, ericar,
  aberturaOlhos, olharFrente, olharLateral, raivaPalpebra, contracaoPupila
) {
  let w2 = LIVRO_W / 2;
  let h2 = LIVRO_H / 2;
  let elevBoca = aberturaBoca * 28;

  let lSup1 = proj3D(-w2, -h2, ESPESSURA_LIVRO * 0.5, camPitch);
  let lSup2 = proj3D(-w2,  h2, ESPESSURA_LIVRO * 0.5, camPitch);
  let lInf2 = proj3D(-w2,  h2, -ESPESSURA_LIVRO * 0.5, camPitch);
  let lInf1 = proj3D(-w2, -h2, -ESPESSURA_LIVRO * 0.5, camPitch);
  fill(28, 16, 10);
  noStroke();
  beginShape();
  vertex(lSup1.x, lSup1.y);
  vertex(lSup2.x, lSup2.y);
  vertex(lInf2.x, lInf2.y);
  vertex(lInf1.x, lInf1.y);
  endShape(CLOSE);

  noStroke();
  for (let i = 0; i < pelosBorda.length; i++) {
    let pb = pelosBorda[i];
    let bx = constrain(cos(pb.ang) * (w2 * 1.03), -w2 + 4, w2 - 4);
    let by = constrain(sin(pb.ang) * (h2 * 1.03), -h2 + 4, h2 - 4);
    let fatorBoca = map(bx, -w2, w2, 0, elevBoca);
    let bz = ESPESSURA_LIVRO * 0.5 + fatorBoca;

    let pBase = proj3D(bx, by, bz, camPitch);
    let pDir = proj3D(bx + cos(pb.ang) * 20, by + sin(pb.ang) * 20, bz + 2, camPitch);
    let angTela = atan2(pDir.y - pBase.y, pDir.x - pBase.x);
    let balanco = sin(t * 5.0 + pb.fase) * (0.06 + ericar * 0.10);
    let compAtual = pb.comp * (1.0 + ericar * 0.15);

    push();
    translate(pBase.x, pBase.y);
    rotate(angTela + balanco);
    scale(1.0, lerp(0.55, 1.0, camPitch));

    fill(24 + pb.tom * 0.4, 16 + pb.tom * 0.3, 12);
    desenharCerdaTarantula(0, 2, compAtual, pb.larg, pb.curva);
    fill(54 + pb.tom, 32 + pb.tom * 0.6, 20);
    desenharCerdaTarantula(0, 0, compAtual * 0.92, pb.larg * 0.85, pb.curva);
    fill(125 + pb.tom * 1.3, 68 + pb.tom * 0.8, 32, 210);
    desenharCerdaTarantula(compAtual * 0.28, 0, compAtual * 0.65, pb.larg * 0.48, pb.curva);
    pop();
  }

  let p1 = proj3D(-w2, -h2, ESPESSURA_LIVRO * 0.5, camPitch);
  let p2 = proj3D( w2, -h2, ESPESSURA_LIVRO * 0.5 + elevBoca, camPitch);
  let p3 = proj3D( w2,  h2, ESPESSURA_LIVRO * 0.5 + elevBoca, camPitch);
  let p4 = proj3D(-w2,  h2, ESPESSURA_LIVRO * 0.5, camPitch);

  fill(34, 20, 14);
  stroke(20, 12, 8);
  strokeWeight(2);
  beginShape();
  vertex(p1.x, p1.y);
  vertex(p2.x, p2.y);
  vertex(p3.x, p3.y);
  vertex(p4.x, p4.y);
  endShape(CLOSE);
  noStroke();

  let camadasDomo = 7;
  for (let c = 0; c < camadasDomo; c++) {
    let frac = c / (camadasDomo - 1);
    let zCamada = ESPESSURA_LIVRO * 0.5 + elevBoca * 0.5 + frac * 38;
    let raioX = lerp(76, 32, frac);
    let raioY = lerp(128, 84, frac);

    fill(
      lerp(28, 58, frac),
      lerp(16, 34, frac),
      lerp(11, 20, frac)
    );
    beginShape();
    for (let a = 0; a < TWO_PI; a += PI / 10) {
      let bx = -10 + cos(a) * raioX;
      let by = sin(a) * raioY;
      let pt = proj3D(bx, by, zCamada, camPitch);
      vertex(pt.x, pt.y);
    }
    endShape(CLOSE);
  }

  for (let i = 0; i < pelosCapa.length; i++) {
    let pc = pelosCapa[i];
    let fatorBoca = map(pc.bx, -w2, w2, 0, elevBoca);
    let bz = pc.bz + fatorBoca;

    let pPos = proj3D(pc.bx, pc.by, bz, camPitch);
    let pFrente = proj3D(pc.bx + cos(pc.ang) * 15, pc.by + sin(pc.ang) * 15, bz + 3, camPitch);
    let angTela = atan2(pFrente.y - pPos.y, pFrente.x - pPos.x);
    let osc = sin(t * 4.5 + pc.fase) * (0.04 + ericar * 0.08);

    push();
    translate(pPos.x, pPos.y);
    rotate(angTela + osc);
    scale(1.0, lerp(0.55, 1.0, camPitch));

    fill(22 + pc.tom * 0.3, 14 + pc.tom * 0.2, 10, 235);
    desenharCerdaCurta(0, 0, pc.comp, pc.larg);
    fill(78 + pc.tom, 44 + pc.tom * 0.7, 25, 205);
    desenharCerdaCurta(3, -1, pc.comp * 0.78, pc.larg * 0.62);
    fill(145 + pc.tom * 1.2, 82 + pc.tom * 0.8, 38, 160);
    desenharCerdaCurta(pc.comp * 0.35, 0, pc.comp * 0.55, pc.larg * 0.34);
    pop();
  }

  desenharOlhosGrandesComPalpebras(
    t, camPitch, elevBoca, aberturaOlhos,
    olharFrente, olharLateral, raivaPalpebra, contracaoPupila
  );
}

function desenharOlhosGrandesComPalpebras(
  t, camPitch, elevBoca, aberturaOlhos,
  olharFrente, olharLateral, raivaPalpebra, contracaoPupila
) {
  let indices = [0, 1, 2, 3, 4, 5, 6, 7];
  let yawAtual = lerp(1.36, 0.0, camPitch);
  indices.sort((a, b) => {
    let oa = OLHOS_ARANHA[a];
    let ob = OLHOS_ARANHA[b];
    let profA = oa.bx * sin(yawAtual) + oa.by * cos(yawAtual);
    let profB = ob.bx * sin(yawAtual) + ob.by * cos(yawAtual);
    return profA - profB;
  });

  for (let idx of indices) {
    let o = OLHOS_ARANHA[idx];
    let ab = constrain(aberturaOlhos[idx], 0, 1);

    let bzTopoOlho = ESPESSURA_LIVRO * 0.5 + elevBoca * 0.55 + o.altDomo;
    let bzRaizCapa = ESPESSURA_LIVRO * 0.5 + elevBoca * 0.55 + o.altDomo * 0.22;
    let posTela = proj3D(o.bx, o.by, bzTopoOlho, camPitch);
    let posRaiz = proj3D(o.bx, o.by, bzRaizCapa, camPitch);

    noStroke();
    fill(24, 14, 9, 240);
    beginShape();
    vertex(posRaiz.x - o.r * 0.68, posRaiz.y + 4);
    curvaMat(
      posRaiz.x - o.r * 0.68, posRaiz.y + 4,
      posTela.x - o.r * 0.62, posTela.y - o.r * 0.28,
      posTela.x + o.r * 0.62, posTela.y - o.r * 0.28,
      posRaiz.x + o.r * 0.68, posRaiz.y + 4, 8
    );
    curvaMat(
      posRaiz.x + o.r * 0.68, posRaiz.y + 4,
      posRaiz.x + o.r * 0.38, posRaiz.y + o.r * 0.42,
      posRaiz.x - o.r * 0.38, posRaiz.y + o.r * 0.42,
      posRaiz.x - o.r * 0.68, posRaiz.y + 4, 8
    );
    endShape(CLOSE);

    push();
    translate(posTela.x, posTela.y);
    let escalaX = lerp(0.88, 1.0, camPitch);
    let escalaY = lerp(0.82, 1.0, camPitch);
    scale(escalaX, escalaY);

    fill(32, 18, 12);
    ellipse(0, 2, o.r + 12, o.r + 12);
    fill(54, 32, 20);
    ellipse(0, 0, o.r + 6, o.r + 6);

    let pDirBoca = proj3D(o.bx + 20, o.by, bzTopoOlho, camPitch);
    let angParaBoca = atan2(pDirBoca.y - posTela.y, pDirBoca.x - posTela.x);

    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.arc(0, 0, o.r * 0.5, 0, TWO_PI);
    drawingContext.clip();

    let px = cos(angParaBoca) * olharFrente * (o.r / 42) - sin(angParaBoca) * olharLateral * (o.r / 42);
    let py = sin(angParaBoca) * olharFrente * (o.r / 42) + cos(angParaBoca) * olharLateral * (o.r / 42);

    let gradOlho = drawingContext.createRadialGradient(
      px, py, o.r * 0.04,
      px * 0.4, py * 0.4, o.r * 0.52
    );
    gradOlho.addColorStop(0, "rgb(255, 215, 70)");
    gradOlho.addColorStop(0.38, "rgb(195, 75, 14)");
    gradOlho.addColorStop(0.75, "rgb(45, 10, 8)");
    gradOlho.addColorStop(1, "rgb(8, 3, 4)");
    drawingContext.fillStyle = gradOlho;
    ellipse(0, 0, o.r, o.r);

    push();
    translate(px, py);
    rotate(angParaBoca);
    fill(6, 3, 4, 245);
    ellipse(0, 0, o.r * 0.34 * contracaoPupila, o.r * 0.48 * contracaoPupila);
    noFill();
    stroke(255, 200, 60, 185);
    strokeWeight(1.8);
    ellipse(0, 0, o.r * 0.37 * contracaoPupila, o.r * 0.51 * contracaoPupila);
    pop();

    noStroke();
    fill(255, 252, 235, 245);
    ellipse(-o.r * 0.14 + px * 0.2, -o.r * 0.16 + py * 0.2, o.r * 0.22, o.r * 0.15);
    fill(255, 210, 140, 190);
    ellipse(o.r * 0.14 + px * 0.1, o.r * 0.14 + py * 0.1, o.r * 0.09, o.r * 0.09);

    let fechamentoBase = (1.0 - ab) * (o.r * 0.54);
    let fechamentoRaiva = raivaPalpebra * (o.r * 0.22);
    let fechamentoSup = max(fechamentoBase, fechamentoRaiva);
    let fechamentoInf = max(fechamentoBase, raivaPalpebra * (o.r * 0.08));

    if (fechamentoSup > 0.5 || fechamentoInf > 0.5) {
      push();
      let inclinacaoRaiva = (idx % 2 === 0 ? -1 : 1) * raivaPalpebra * 0.30;
      rotate(angParaBoca + HALF_PI + o.incl + inclinacaoRaiva);
      rectMode(CORNER);

      if (fechamentoSup > 0.5) {
        noStroke();
        fill(54, 32, 20);
        rect(-o.r * 0.7, -o.r * 0.58, o.r * 1.4, fechamentoSup + o.r * 0.08);
        stroke(22, 11, 7);
        strokeWeight(2.0);
        line(-o.r * 0.7, -o.r * 0.5 + fechamentoSup, o.r * 0.7, -o.r * 0.5 + fechamentoSup);
      }

      if (fechamentoInf > 0.5) {
        noStroke();
        fill(38, 22, 14);
        rect(-o.r * 0.7, o.r * 0.5 - fechamentoInf, o.r * 1.4, fechamentoInf + o.r * 0.08);
      }
      pop();
    }

    drawingContext.restore();
    pop();
  }
}

function desenharDuasFivelasLaterais3D(t, camPitch, aberturaBoca, tensao, fivelasSoltas) {
  let w2 = LIVRO_W / 2;

  for (let i = 0; i < POS_Y_FIVELAS.length; i++) {
    let byFivela = POS_Y_FIVELAS[i];
    let largTira = 22;
    let vibTensao = sin(t * 35 + i * 2) * tensao * 1.8;

    let bzTopo = ESPESSURA_LIVRO * 0.5 + aberturaBoca * 28;
    let bzBase = -ESPESSURA_LIVRO * 0.5;

    if (fivelasSoltas <= 0) {
      let tLat1 = proj3D(w2 - 8, byFivela - largTira * 0.5, bzTopo + 1, camPitch);
      let tLat2 = proj3D(w2 + 5 + vibTensao, byFivela - largTira * 0.5, bzTopo + 1, camPitch);
      let tLat3 = proj3D(w2 + 5 + vibTensao, byFivela + largTira * 0.5, bzTopo + 1, camPitch);
      let tLat4 = proj3D(w2 - 8, byFivela + largTira * 0.5, bzTopo + 1, camPitch);

      let tParede1 = tLat2;
      let tParede2 = tLat3;
      let tParede3 = proj3D(w2 + 5 + vibTensao, byFivela + largTira * 0.5, bzBase - 1, camPitch);
      let tParede4 = proj3D(w2 + 5 + vibTensao, byFivela - largTira * 0.5, bzBase - 1, camPitch);

      fill(34, 16, 10);
      stroke(16, 7, 4);
      strokeWeight(1.8);
      beginShape();
      vertex(tLat1.x, tLat1.y);
      vertex(tLat2.x, tLat2.y);
      vertex(tLat3.x, tLat3.y);
      vertex(tLat4.x, tLat4.y);
      endShape(CLOSE);

      fill(26, 12, 8);
      beginShape();
      vertex(tParede1.x, tParede1.y);
      vertex(tParede2.x, tParede2.y);
      vertex(tParede3.x, tParede3.y);
      vertex(tParede4.x, tParede4.y);
      endShape(CLOSE);

      let pFivela = proj3D(w2 + 6 + vibTensao, byFivela, lerp(bzBase, bzTopo, 0.5), camPitch);
      push();
      translate(pFivela.x, pFivela.y);
      rotate(lerp(-0.20, 0, camPitch));
      rectMode(CENTER);

      stroke(90, 60, 20);
      strokeWeight(1.8);
      fill(210, 165, 68);
      rect(0, 0, lerp(24, 14, camPitch), 28, 4);

      noStroke();
      fill(30, 14, 9);
      rect(0, 0, lerp(14, 7, camPitch), 18, 2);

      fill(245, 210, 115);
      rect(0, 0, lerp(12, 8, camPitch), 4, 1);
      pop();
    } else {
      let ext = easeOutBack(fivelasSoltas) * 32;
      let s1 = proj3D(w2 - 2, byFivela - largTira * 0.5, bzBase + 2, camPitch);
      let s2 = proj3D(w2 + ext, byFivela - largTira * 0.5 + 4, bzBase, camPitch);
      let s3 = proj3D(w2 + ext, byFivela + largTira * 0.5 + 4, bzBase, camPitch);
      let s4 = proj3D(w2 - 2, byFivela + largTira * 0.5, bzBase + 2, camPitch);

      fill(34, 16, 10);
      stroke(16, 7, 4);
      strokeWeight(1.8);
      beginShape();
      vertex(s1.x, s1.y);
      vertex(s2.x, s2.y);
      vertex(s3.x, s3.y);
      vertex(s4.x, s4.y);
      endShape(CLOSE);

      let pFivSolta = proj3D(w2 + ext + 4, byFivela + 4, bzBase, camPitch);
      push();
      translate(pFivSolta.x, pFivSolta.y);
      rectMode(CENTER);
      fill(210, 165, 68);
      rect(0, 0, 16, 26, 3);
      noStroke();
      fill(30, 14, 9);
      rect(0, 0, 8, 16, 2);
      pop();
    }
  }
}

function cenaLivroAbrindoDisney(t) {
  let tAto = t - 24.5;

  let pCentro = easeInOutCubic(constrain(tAto / 2.2, 0, 1));
  let spineX = lerp(width * 0.5 - LIVRO_W / 2, width * 0.5, pCentro);
  let spineY = height * 0.51;

  push();
  translate(spineX, spineY);

  let pCapa = constrain(tAto / 2.2, 0, 1);
  let angCapa = easeInOutCubic(pCapa) * PI;
  let cosCapa = cos(angCapa);

  noStroke();
  fill(6, 2, 1, 195);
  drawingContext.shadowBlur = 40;
  drawingContext.shadowColor = "rgba(0, 0, 0, 0.85)";
  rectMode(CORNER);
  rect(-8, -LIVRO_H / 2 + 12, LIVRO_W + 16, LIVRO_H, 14);
  if (cosCapa < 0) {
    let largEsq = abs(cosCapa) * LIVRO_W;
    rect(-largEsq - 8, -LIVRO_H / 2 + 12, largEsq + 12, LIVRO_H, 14);
  }
  drawingContext.shadowBlur = 0;

  let totalPaginas = 10;
  let paginasViradasNaEsquerda = 0;
  let ultimaPaginaSubiuDaDireita = false;

  for (let i = 0; i < totalPaginas; i++) {
    let inicioPag = 1.65 + i * 0.42;
    let duracaoPag = 1.55 + (i / totalPaginas) * 0.35;
    let pPag = constrain((tAto - inicioPag) / duracaoPag, 0, 1);
    if (pPag >= 0.96) paginasViradasNaEsquerda++;
    if (i === totalPaginas - 1 && pPag > 0.15) ultimaPaginaSubiuDaDireita = true;
  }

  desenharBaseDireitaDetalhada(t, ultimaPaginaSubiuDaDireita);

  if (cosCapa < 0) {
    desenharCapaEsquerdaDetalhada(abs(cosCapa), t, paginasViradasNaEsquerda);
  }

  for (let i = totalPaginas - 1; i >= 0; i--) {
    let inicioPag = 1.65 + i * 0.42;
    let duracaoPag = 1.55 + (i / totalPaginas) * 0.35;
    let pPag = constrain((tAto - inicioPag) / duracaoPag, 0, 1);

    if (pPag > 0 && pPag < 1) {
      desenharPaginaVirandoCurva3D(pPag, i);
    }
  }

  if (cosCapa >= 0) {
    push();
    translate((LIVRO_W / 2) * cosCapa, 0);
    scale(max(0.03, cosCapa), 1.0);
    let olhosAbertos = [1, 1, 1, 1, 1, 1, 1, 1];
    desenharBocaTresBordas3D(t, 1.0, 0.0, 0.0);
    desenharMaxilarSuperior3D(t, 1.0, 0.0, 0.2, olhosAbertos, 0.0, 0.0, 0.0, 1.0);
    pop();
  }

  fill(28, 16, 10);
  noStroke();
  rectMode(CENTER);
  rect(0, 0, 20, LIVRO_H + 8, 6);
  fill(175, 130, 55);
  rect(0, -LIVRO_H / 2 + 18, 22, 7, 2);
  rect(0,  LIVRO_H / 2 - 18, 22, 7, 2);

  pop();
}

function desenharCapaEsquerdaDetalhada(fatorLargura, t, paginasViradasNaEsquerda) {
  let w = LIVRO_W * fatorLargura;
  let h2 = LIVRO_H / 2;
  let pw = (LIVRO_W - 18) * fatorLargura;
  let ph = LIVRO_H - 24;

  push();
  noStroke();

  for (let i = 0; i < 16; i++) {
    let py = map(i, 0, 15, -h2 + 14, h2 - 14);
    fill(48, 28, 18);
    desenharCerdaTarantula(-w + 2, py, -11 * fatorLargura, 10, 0.12);
  }
  for (let i = 0; i < 10; i++) {
    let px = map(i, 0, 9, -w + 16 * fatorLargura, -18 * fatorLargura);
    fill(48, 28, 18);
    ellipse(px, -h2 - 2, 12 * fatorLargura, 9);
    ellipse(px,  h2 + 2, 12 * fatorLargura, 9);
  }

  for (let i = 0; i < 12; i++) {
    let py = map(i, 0, 11, -h2 + 18, h2 - 18);
    let mexe = sin(t * VEL_DENTES_ABERTO + i * 0.8) * AMP_DENTES_ABERTO;
    let mexeY = cos(t * VEL_DENTES_ABERTO + i) * 1.5;
    fill(238, 228, 202);
    triangle(-w, py - 5, -w - (12 + mexe) * fatorLargura, py + mexeY, -w, py + 5);
  }
  for (let i = 0; i < 7; i++) {
    let px = map(i, 0, 6, -w + 20 * fatorLargura, -25 * fatorLargura);
    let mexe = sin(t * VEL_DENTES_ABERTO + i * 1.1) * AMP_DENTES_ABERTO;
    fill(238, 228, 202);
    triangle(px - 4, -h2, px + mexe * 0.4, -h2 - (11 + mexe), px + 4, -h2);
    triangle(px - 4,  h2, px - mexe * 0.4,  h2 + (11 + mexe), px + 4,  h2);
  }

  fill(32, 18, 12);
  stroke(20, 11, 7);
  strokeWeight(2);
  rectMode(CORNER);
  rect(-w, -h2, w, LIVRO_H, 14, 0, 0, 14);
  noStroke();

  fill(195, 170, 125);
  rect(-pw - 4, -ph / 2 + 3, pw + 4, ph, 6, 0, 0, 6);

  fill(238, 222, 185);
  rect(-pw, -ph / 2, pw, ph, 6, 0, 0, 6);
  fill(185, 155, 115, 110);
  rect(-22 * fatorLargura, -ph / 2, 22 * fatorLargura, ph);

  if (fatorLargura > 0.35) {
    push();
    scale(fatorLargura, 1);

    noFill();
    stroke(165, 45, 38, 160);
    strokeWeight(1.5);
    rect(-LIVRO_W + 32, -ph / 2 + 14, LIVRO_W - 48, ph - 28, 4);

    if (paginasViradasNaEsquerda >= 10) {
      noStroke();
      fill(155, 35, 32);
      rect(-LIVRO_W + 44, -ph / 2 + 28, 46, 48, 4);
      stroke(215, 175, 65);
      strokeWeight(2);
      noFill();
      rect(-LIVRO_W + 47, -ph / 2 + 31, 40, 42, 2);
      strokeWeight(3.5);
      line(-LIVRO_W + 58, -ph / 2 + 40, -LIVRO_W + 58, -ph / 2 + 64);
      line(-LIVRO_W + 76, -ph / 2 + 40, -LIVRO_W + 76, -ph / 2 + 64);
      line(-LIVRO_W + 58, -ph / 2 + 52, -LIVRO_W + 76, -ph / 2 + 52);

      stroke(75, 50, 32, 185);
      strokeWeight(2);
      for (let ly = -ph / 2 + 34; ly < ph / 2 - 95; ly += 14) {
        let xIni = (ly < -ph / 2 + 82) ? -LIVRO_W + 100 : -LIVRO_W + 44;
        beginShape();
        for (let lx = xIni; lx < -28; lx += 16) {
          vertex(lx, ly + sin(lx * 0.25 + ly) * 1.3);
        }
        endShape();
      }

      push();
      translate(-LIVRO_W * 0.52, ph / 2 - 52);
      rotate(t * 0.3);
      noFill();
      stroke(175, 130, 50, 200);
      strokeWeight(1.5);
      ellipse(0, 0, 52, 52);
      ellipse(0, 0, 38, 38);
      for (let a = 0; a < TWO_PI; a += PI / 3) {
        line(cos(a) * 19, sin(a) * 19, cos(a + PI) * 19, sin(a + PI) * 19);
      }
      pop();
    } else {
      stroke(75, 50, 32, 165);
      strokeWeight(1.8);
      for (let ly = -ph / 2 + 34; ly < ph / 2 - 34; ly += 14) {
        beginShape();
        for (let lx = -LIVRO_W + 44; lx < -28; lx += 16) {
          vertex(lx, ly + sin(lx * 0.25 + ly) * 1.3);
        }
        endShape();
      }
    }

    pop();
  }
  pop();
}

function desenharBaseDireitaDetalhada(t, mostrarFotoFinal) {
  let h2 = LIVRO_H / 2;
  let pw = LIVRO_W - 18;
  let ph = LIVRO_H - 24;

  noStroke();
  for (let i = 0; i < 16; i++) {
    let py = map(i, 0, 15, -h2 + 14, h2 - 14);
    fill(48, 28, 18);
    desenharCerdaTarantula(LIVRO_W - 2, py, 11, 10, -0.12);
  }
  for (let i = 0; i < 10; i++) {
    let px = map(i, 0, 9, 18, LIVRO_W - 16);
    fill(48, 28, 18);
    ellipse(px, -h2 - 2, 12, 9);
    ellipse(px,  h2 + 2, 12, 9);
  }

  for (let i = 0; i < 12; i++) {
    let py = map(i, 0, 11, -h2 + 18, h2 - 18);
    let mexe = sin(t * VEL_DENTES_ABERTO + i * 0.8 + 1.5) * AMP_DENTES_ABERTO;
    let mexeY = cos(t * VEL_DENTES_ABERTO + i) * 1.5;
    fill(238, 228, 202);
    triangle(LIVRO_W, py - 5, LIVRO_W + 12 + mexe, py + mexeY, LIVRO_W, py + 5);
  }
  for (let i = 0; i < 7; i++) {
    let px = map(i, 0, 6, 25, LIVRO_W - 20);
    let mexe = sin(t * VEL_DENTES_ABERTO + i * 1.1 + 2.0) * AMP_DENTES_ABERTO;
    fill(238, 228, 202);
    triangle(px - 4, -h2, px + mexe * 0.4, -h2 - (11 + mexe), px + 4, -h2);
    triangle(px - 4,  h2, px - mexe * 0.4,  h2 + (11 + mexe), px + 4,  h2);
  }

  for (let byFiv of POS_Y_FIVELAS) {
    fill(34, 16, 10);
    rectMode(CORNER);
    rect(LIVRO_W - 2, byFiv - 11, 24, 22, 3);
    fill(210, 165, 68);
    rect(LIVRO_W + 14, byFiv - 13, 14, 26, 3);
  }

  fill(32, 18, 12);
  stroke(20, 11, 7);
  strokeWeight(2);
  rectMode(CORNER);
  rect(0, -h2, LIVRO_W, LIVRO_H, 0, 14, 14, 0);

  noStroke();
  fill(195, 170, 125);
  rect(4, -ph / 2 + 4, pw + 6, ph, 0, 6, 6, 0);
  stroke(150, 125, 85);
  strokeWeight(1);
  for (let s = 1; s <= 5; s++) {
    line(pw + s, -ph / 2 + 4, pw + s, ph / 2 + 2);
  }

  noStroke();
  fill(242, 226, 190);
  rect(0, -ph / 2, pw, ph, 0, 6, 6, 0);
  fill(185, 155, 115, 110);
  rect(0, -ph / 2, 22, ph);

  noFill();
  stroke(165, 45, 38, 160);
  strokeWeight(1.5);
  rect(16, -ph / 2 + 14, pw - 32, ph - 28, 4);

  if (!mostrarFotoFinal) {
    stroke(75, 50, 32, 165);
    strokeWeight(1.8);
    for (let ly = -ph / 2 + 34; ly < ph / 2 - 34; ly += 14) {
      beginShape();
      for (let lx = 32; lx < pw - 32; lx += 16) {
        vertex(lx, ly + sin(lx * 0.25 + ly) * 1.3);
      }
      endShape();
    }
  } else {

    let fotoX = 28;
    let fotoY = -ph / 2 + 28;
    let fotoW = pw - 56; // 186px
    let fotoH = 195;

    noStroke();
    fill(90, 65, 40, 130);
    rect(fotoX - 4, fotoY - 2, fotoW + 8, fotoH + 8, 6);

    let ctx = drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.rect(fotoX, fotoY, fotoW, fotoH);
    ctx.clip();

    desenharFundoSalaoComunalFoto(fotoX, fotoY, fotoW, fotoH, t);

    desenharTrioDeOuroCoreografia(fotoX, fotoY, fotoW, fotoH, t);

      for (let c = 0; c < 12; c++) {
      let cxF = fotoX + 12 + ((c * 31 + frameCount * 0.35) % (fotoW - 24));
      let cyF = fotoY + fotoH - ((c * 23 + frameCount * 0.6) % fotoH);
      let tamC = 1.8 + sin(t * 5 + c) * 1.2;
      noStroke();
      fill(255, 235, 140, 175);
      ellipse(cxF, cyF, tamC, tamC);
    }

    ctx.restore();

    noFill();
    stroke(185, 138, 45);
    strokeWeight(5.5);
    rect(fotoX, fotoY, fotoW, fotoH, 4);
    stroke(248, 220, 130);
    strokeWeight(1.5);
    rect(fotoX + 2, fotoY + 2, fotoW - 4, fotoH - 4, 3);

    noStroke();
    fill(225, 180, 70);
    ellipse(fotoX, fotoY, 10, 10);
    ellipse(fotoX + fotoW, fotoY, 10, 10);
    ellipse(fotoX, fotoY + fotoH, 10, 10);
    ellipse(fotoX + fotoW, fotoY + fotoH, 10, 10);

    stroke(75, 50, 32, 185);
    strokeWeight(1.8);
    noFill();
    for (let ly = fotoY + fotoH + 18; ly < ph / 2 - 22; ly += 12) {
      beginShape();
      for (let lx = 32; lx < pw - 32; lx += 14) {
        vertex(lx, ly + sin(lx * 0.3 + ly) * 1.1);
      }
      endShape();
    }
  }
}

function desenharFundoSalaoComunalFoto(fx, fy, fw, fh, t) {
  noStroke();
  fill(56, 20, 24);
  rect(fx, fy, fw, fh);

  stroke(40, 12, 16, 130);
  strokeWeight(1);
  for (let y = fy + 14; y < fy + fh; y += 22) {
    line(fx, y, fx + fw, y);
    let off = (floor((y - fy) / 22) % 2) * 24;
    for (let x = fx + off; x < fx + fw; x += 48) {
      line(x, y, x, y + 22);
    }
  }
  noStroke();

  fill(135, 24, 28);
  rect(fx + 14, fy, 36, 95);
  triangle(fx + 14, fy + 95, fx + 50, fy + 95, fx + 32, fy + 112);
  stroke(215, 170, 55);
  strokeWeight(1.5);
  line(fx + 17, fy, fx + 17, fy + 94);
  line(fx + 47, fy, fx + 47, fy + 94);
  noStroke();

  fill(72, 62, 56);
  rect(fx + 58, fy + 62, 58, 75, 4);
  fill(24, 14, 14);
  arc(fx + 87, fy + 137, 40, 56, PI, TWO_PI);
  let oscFogo = sin(t * 10) * 3;
  fill(255, 120, 25, 180);
  ellipse(fx + 87, fy + 122, 32 + oscFogo, 32);
  fill(255, 210, 65);
  triangle(fx + 77, fy + 136, fx + 97, fy + 136, fx + 87 + oscFogo * 0.5, fy + 112);

  fill(28, 16, 14);
  rect(fx + fw - 52, fy + 16, 38, 72, 19, 19, 0, 0);
  fill(14, 22, 46);
  rect(fx + fw - 49, fy + 19, 32, 66, 16, 16, 0, 0);
  fill(250, 244, 205);
  ellipse(fx + fw - 31, fy + 38, 13, 13);
  fill(14, 22, 46);
  ellipse(fx + fw - 35, fy + 35, 11, 11);
  fill(255, 255, 220, 180 + sin(t * 5) * 60);
  ellipse(fx + fw - 41, fy + 52, 2.5, 2.5);
  ellipse(fx + fw - 25, fy + 62, 2.0, 2.0);
  stroke(28, 16, 14);
  strokeWeight(2);
  line(fx + fw - 33, fy + 18, fx + fw - 33, fy + 86);
  line(fx + fw - 49, fy + 54, fx + fw - 17, fy + 54);
  noStroke();

  let pulsoLuz = sin(t * 3.0) * 8;
  fill(255, 190, 75, 32);
  ellipse(fx + fw * 0.5, fy + fh * 0.65, 145 + pulsoLuz, 135 + pulsoLuz);
}

function desenharTrioDeOuroCoreografia(fx, fy, fw, fh, t) {
  let centroX = fx + fw * 0.5;
  let baseY = fy + fh + 10;

  let tCena = t - 32.5;
  if (tCena < 0) return; // Foto vazia por um instante antes de eles aparecerem!

  let pEntra = easeInOutCubic(constrain(tCena / 2.8, 0, 1));
  let pAprox = easeInOutCubic(constrain((tCena - 2.8) / 1.6, 0, 1));
  let pSolta = easeInOutCubic(constrain((tCena - 8.6) / 1.4, 0, 1));
  let pTchau = easeInOutCubic(constrain((tCena - 9.4) / 0.9, 0, 1));

  let forcaAbraco = pAprox * (1.0 - pSolta);

  let andandoEntra = sin(pEntra * PI);
  let andandoAprox = sin(pAprox * PI) * 0.7;
  let andandoSolta = sin(pSolta * PI) * 0.7;
  let fatorPasso = max(andandoEntra, max(andandoAprox, andandoSolta));

  let harryX = lerp(-130, 0, pEntra);
  let ronyX = lerp(-175, -55, pEntra);
  let hermioneX = lerp(145, 55, pEntra);

  let aperto = (tCena >= 4.4 && tCena <= 8.6) ? sin((tCena - 4.4) * 5.0) * 2.5 * forcaAbraco : 0;
  ronyX = lerp(ronyX, -36 + aperto, forcaAbraco);
  hermioneX = lerp(hermioneX, 36 - aperto, forcaAbraco);
  ronyX = lerp(ronyX, -53, pSolta);
  hermioneX = lerp(hermioneX, 53, pSolta);

  let puloPassoRony = -abs(sin(t * VEL_PASSOS_TRIO)) * 8.0 * fatorPasso;
  let puloPassoHarry = -abs(sin(t * VEL_PASSOS_TRIO + 1.1)) * 8.0 * andandoEntra;
  let puloPassoHerm = -abs(sin(t * VEL_PASSOS_TRIO + 2.2)) * 8.0 * fatorPasso;

  let puloTchau = -abs(sin(t * 5.4)) * 2.8 * pTchau;
  let respiro = sin(t * 3.2) * 1.6;

  let balancoGrupo = sin((tCena - 4.4) * VEL_BALANCO_ABRACO) * AMP_BALANCO_ABRACO * forcaAbraco;
  let puloAbraco = -abs(sin((tCena - 4.4) * VEL_BALANCO_ABRACO)) * 3.5 * forcaAbraco;

  let ronyY = puloPassoRony + puloTchau + respiro * 0.8;
  let harryY = 2 + puloPassoHarry + puloTchau * 0.9 + respiro;
  let hermioneY = 4 + puloPassoHerm + puloTchau * 1.1 + respiro * 1.1;

  let rotCorpoRony = sin(t * VEL_PASSOS_TRIO) * 0.06 * fatorPasso + forcaAbraco * 0.10 + sin(t * 5.4) * 0.03 * pTchau;
  let rotCorpoHerm = sin(t * VEL_PASSOS_TRIO + 2.0) * 0.06 * fatorPasso - forcaAbraco * 0.11 - sin(t * 5.4 + 0.8) * 0.03 * pTchau;
  let rotCorpoHarry = sin(t * VEL_PASSOS_TRIO + 1.0) * 0.05 * andandoEntra + sin(t * 4.8) * 0.035 * pTchau;

  let olhoFelizAbraco = (tCena > 5.0 && tCena < 7.8) ? 1.0 : 0.0;

  let swingWalk = sin(t * VEL_PASSOS_TRIO) * 12 * fatorPasso;

  push();
  translate(centroX, baseY + puloAbraco);
  rotate(balancoGrupo);

  desenharBracosHarryAtras(harryX, harryY, ronyX, ronyY, hermioneX, hermioneY, forcaAbraco, pTchau, swingWalk, t);

  desenharBracoInternoSimples(ronyX + 17, -72 + ronyY, ronyX + 20, -48 + ronyY, ronyX + 18 - swingWalk * 0.6, -26 + ronyY, color(248, 204, 176));
  desenharBracoInternoSimples(hermioneX - 17, -68 + hermioneY, hermioneX - 20, -46 + hermioneY, hermioneX - 18 + swingWalk * 0.6, -24 + hermioneY, color(248, 205, 178));

  push();
  translate(ronyX, ronyY);
  rotate(rotCorpoRony);
  desenharTroncoUniformeHogwarts(46, 86);
  push();
  translate(2, -98);
  rotate(forcaAbraco * 0.14 + sin(t * 5.4) * 0.06 * pTchau);
  desenharCabecaRony(t, olhoFelizAbraco);
  pop();
  pop();

  push();
  translate(hermioneX, hermioneY);
  rotate(rotCorpoHerm);
  desenharCabeloTraseiroHermione();
  desenharTroncoUniformeHogwarts(44, 82);
  push();
  translate(-2, -92);
  rotate(-forcaAbraco * 0.16 - sin(t * 5.2 + 0.5) * 0.06 * pTchau);
  desenharCabecaHermione(t, olhoFelizAbraco);
  pop();
  pop();

  if (forcaAbraco > 0.25) {
    let alfaMao = constrain((forcaAbraco - 0.25) / 0.35, 0, 1);
    push();
    fill(244, 198, 168, 255 * alfaMao);
    stroke(185, 138, 110, 230 * alfaMao);
    strokeWeight(1.1);
    ellipse(ronyX - 20 + aperto * 0.3, -72 + ronyY, 10, 12);
    ellipse(ronyX - 18 + aperto * 0.3, -68 + ronyY, 5, 5);
    ellipse(hermioneX + 20 - aperto * 0.3, -68 + hermioneY, 10, 12);
    ellipse(hermioneX + 18 - aperto * 0.3, -64 + hermioneY, 5, 5);
    noStroke();
    pop();
  }

  push();
  translate(harryX, harryY);
  rotate(rotCorpoHarry);
  desenharTroncoUniformeHogwarts(48, 84);
  push();
  translate(0, -94);
  rotate(sin(t * 3.8) * 0.05 * forcaAbraco + sin(t * 4.8) * 0.06 * pTchau);
  desenharCabecaHarry(t, olhoFelizAbraco);
  pop();
  pop();

  let shRX = ronyX - 19;
  let shRY = -72 + ronyY;
  let elR1X = shRX - 5, elR1Y = shRY + 20;
  let hdR1X = shRX - 3 + swingWalk, hdR1Y = shRY + 40;
  let elR2X = ronyX - 12, elR2Y = -44 + ronyY;
  let hdR2X = harryX - 6 + aperto, hdR2Y = -46 + harryY;
  let waveR = sin(t * VEL_TCHAU_CAMERA) * 0.42;
  let elR3X = shRX - 6, elR3Y = shRY - 13;
  let hdR3X = elR3X + sin(waveR) * 21, hdR3Y = elR3Y - cos(waveR) * 21;

  let elRX = lerp(lerp(elR1X, elR2X, forcaAbraco), elR3X, pTchau);
  let elRY = lerp(lerp(elR1Y, elR2Y, forcaAbraco), elR3Y, pTchau);
  let hdRX = lerp(lerp(hdR1X, hdR2X, forcaAbraco), hdR3X, pTchau);
  let hdRY = lerp(lerp(hdR1Y, hdR2Y, forcaAbraco), hdR3Y, pTchau);
  desenharBracoArticulado(shRX, shRY, elRX, elRY, hdRX, hdRY, color(248, 204, 176), pTchau > 0.3);

  let shHX = hermioneX + 18;
  let shHY = -68 + hermioneY;
  let elH1X = shHX + 5, elH1Y = shHY + 19;
  let hdH1X = shHX + 3 - swingWalk, hdH1Y = shHY + 38;
  let elH2X = hermioneX + 11, elH2Y = -42 + hermioneY;
  let hdH2X = harryX + 5 - aperto, hdH2Y = -36 + harryY;
  let waveH = sin(t * (VEL_TCHAU_CAMERA * 0.96) + 1.5) * 0.42;
  let elH3X = shHX + 6, elH3Y = shHY - 12;
  let hdH3X = elH3X + sin(waveH) * 20, hdH3Y = elH3Y - cos(waveH) * 20;

  let elHX = lerp(lerp(elH1X, elH2X, forcaAbraco), elH3X, pTchau);
  let elHY = lerp(lerp(elH1Y, elH2Y, forcaAbraco), elH3Y, pTchau);
  let hdHX = lerp(lerp(hdH1X, hdH2X, forcaAbraco), hdH3X, pTchau);
  let hdHY = lerp(lerp(hdH1Y, hdH2Y, forcaAbraco), hdH3Y, pTchau);
  desenharBracoArticulado(shHX, shHY, elHX, elHY, hdHX, hdHY, color(248, 205, 178), pTchau > 0.3);

  if (pTchau > 0.02) {
    let shHarX = harryX + 19;
    let shHarY = -72 + harryY;
    let waveHar = sin(t * (VEL_TCHAU_CAMERA * 1.05) + 0.7) * 0.34;
    let elHarX = lerp(shHarX + 5, shHarX + 8, pTchau);
    let elHarY = lerp(shHarY + 18, shHarY - 12, pTchau);
    let hdHarX = lerp(shHarX + 4, elHarX + sin(waveHar) * 20, pTchau);
    let hdHarY = lerp(shHarY + 36, elHarY - cos(waveHar) * 20, pTchau);
    desenharBracoArticulado(shHarX, shHarY, elHarX, elHarY, hdHarX, hdHarY, color(244, 198, 168), true);
  }

  pop();
}

function desenharBracosHarryAtras(harryX, harryY, ronyX, ronyY, hermioneX, hermioneY, forcaAbraco, pTchau, swingWalk, t) {
  let shEsqX = harryX - 19;
  let shEsqY = -72 + harryY;
  let elEsqX = lerp(shEsqX - 5, lerp(harryX - 24, ronyX - 4, 0.5), forcaAbraco);
  let elEsqY = lerp(shEsqY + 19, -76 + ronyY, forcaAbraco);
  let hdEsqX = lerp(shEsqX - 4 + swingWalk * 0.8, ronyX - 19, forcaAbraco);
  let hdEsqY = lerp(shEsqY + 38, -72 + ronyY, forcaAbraco);
  desenharBracoArticulado(shEsqX, shEsqY, elEsqX, elEsqY, hdEsqX, hdEsqY, color(244, 198, 168), false);

  if (pTchau <= 0.02) {
    let shDirX = harryX + 19;
    let shDirY = -72 + harryY;
    let elDirX = lerp(shDirX + 5, lerp(harryX + 24, hermioneX + 4, 0.5), forcaAbraco);
    let elDirY = lerp(shDirY + 19, -73 + hermioneY, forcaAbraco);
    let hdDirX = lerp(shDirX + 4 - swingWalk * 0.8, hermioneX + 19, forcaAbraco);
    let hdDirY = lerp(shDirY + 38, -68 + hermioneY, forcaAbraco);
    desenharBracoArticulado(shDirX, shDirY, elDirX, elDirY, hdDirX, hdDirY, color(244, 198, 168), false);
  }
}

function desenharBracoInternoSimples(sx, sy, ex, ey, hx, hy, corPele) {
  desenharBracoArticulado(sx, sy, ex, ey, hx, hy, corPele, false);
}

function desenharBracoArticulado(sx, sy, ex, ey, hx, hy, corPele, maoAbertaTchau) {
  push();
  strokeCap(ROUND);
  strokeJoin(ROUND);

  stroke(12, 12, 16);
  strokeWeight(12.5);
  noFill();
  beginShape();
  vertex(sx, sy);
  vertex(ex, ey);
  vertex(hx, hy);
  endShape();

  stroke(26, 26, 34);
  strokeWeight(10);
  beginShape();
  vertex(sx, sy);
  vertex(ex, ey);
  vertex(hx, hy);
  endShape();

  let px = lerp(ex, hx, 0.78);
  let py = lerp(ey, hy, 0.78);
  stroke(155, 28, 32);
  strokeWeight(9.5);
  line(px, py, lerp(ex, hx, 0.90), lerp(ey, hy, 0.90));

  let angMao = atan2(hy - ey, hx - ex);
  push();
  translate(hx, hy);
  rotate(angMao);
  noStroke();
  fill(corPele);
  if (maoAbertaTchau) {
    ellipse(2, 0, 10.5, 9.5);
    ellipse(6.5, -3.2, 5.5, 2.6);
    ellipse(7.5, -0.8, 6.2, 2.6);
    ellipse(7.2,  1.6, 5.8, 2.6);
    ellipse(5.8,  3.8, 4.8, 2.4);
    ellipse(2.5, -5.2, 4.5, 2.6);
  } else {
    ellipse(2, 0, 10, 9);
  }
  pop();

  noStroke();
  pop();
}

function desenharTroncoUniformeHogwarts(largOmbro, altTronco) {
  let w2 = largOmbro * 0.5;
  noStroke();

  fill(22, 22, 28);
  beginShape();
  vertex(-w2 - 6, 0);
  curvaMat(-w2 - 6, 0, -w2 - 5, -altTronco * 0.7, -w2, -altTronco, -12, -altTronco, 8);
  vertex(12, -altTronco);
  curvaMat(12, -altTronco, w2, -altTronco, w2 + 5, -altTronco * 0.7, w2 + 6, 0, 8);
  endShape(CLOSE);

  fill(52, 50, 56);
  beginShape();
  vertex(-15, 0);
  vertex(-13, -altTronco + 4);
  vertex(13, -altTronco + 4);
  vertex(15, 0);
  endShape(CLOSE);

  stroke(165, 30, 35);
  strokeWeight(3);
  line(-11, -altTronco + 4, 0, -altTronco + 22);
  line(11, -altTronco + 4, 0, -altTronco + 22);
  stroke(230, 180, 50);
  strokeWeight(1.5);
  line(-9, -altTronco + 4, 0, -altTronco + 19);
  line(9, -altTronco + 4, 0, -altTronco + 19);
  noStroke();

  fill(242, 238, 232);
  triangle(-9, -altTronco + 3, 9, -altTronco + 3, 0, -altTronco + 18);

  fill(155, 25, 30);
  beginShape();
  vertex(-3, -altTronco + 8);
  vertex(3, -altTronco + 8);
  vertex(5, -altTronco + 36);
  vertex(0, -altTronco + 42);
  vertex(-5, -altTronco + 36);
  endShape(CLOSE);

  stroke(235, 185, 55);
  strokeWeight(1.8);
  line(-3, -altTronco + 15, 3, -altTronco + 19);
  line(-4, -altTronco + 24, 4, -altTronco + 28);
  line(-4, -altTronco + 33, 4, -altTronco + 37);
  noStroke();

  fill(115, 22, 28);
  triangle(-13, -altTronco + 4, -8, -altTronco + 4, -12, -altTronco + 48);
  triangle(13, -altTronco + 4, 8, -altTronco + 4, 12, -altTronco + 48);

  stroke(38, 38, 46);
  strokeWeight(1.5);
  line(-13, -altTronco + 5, -16, 0);
  line(13, -altTronco + 5, 16, 0);
  noStroke();
}

function desenharCabecaHarry(t, olhoFeliz) {
  noStroke();
  fill(215, 168, 138);
  rectMode(CENTER);
  rect(0, 18, 12, 14, 4);
  fill(185, 135, 108, 160);
  ellipse(0, 15, 12, 6);

  fill(238, 192, 162);
  ellipse(-19, 1, 7, 11);
  ellipse(19, 1, 7, 11);

  fill(244, 198, 168);
  ellipse(0, 0, 38, 42);
  fill(235, 145, 130, 75);
  ellipse(-10, 5, 9, 6);
  ellipse(10, 5, 9, 6);

  stroke(185, 65, 65, 210);
  strokeWeight(1.4);
  noFill();
  beginShape();
  vertex(5, -15);
  vertex(3, -11);
  vertex(6, -11);
  vertex(4, -7);
  endShape();
  noStroke();

  let pisca = (sin(t * 2.8 + 1.0) > 0.96) ? 0.1 : 1.0;
  desenharOlhosPersonagemPixar(-7.5, 7.5, -1, color(45, 135, 75), pisca, olhoFeliz);

  stroke(30, 22, 18);
  strokeWeight(1.8);
  noFill();
  arc(-7.5, -5, 9, 4, PI + 0.2, TWO_PI - 0.1);
  arc(7.5, -5, 9, 4, PI + 0.1, TWO_PI - 0.2);

  fill(200, 235, 255, 40);
  stroke(20, 18, 22);
  strokeWeight(1.8);
  ellipse(-7.5, -1, 13, 13);
  ellipse(7.5, -1, 13, 13);
  line(-1, -1, 1, -1);
  line(-14, -2, -19, -1);
  line(14, -2, 19, -1);
  stroke(255, 255, 255, 170);
  strokeWeight(1.3);
  line(-10, -4, -7, -1);
  line(5, -4, 8, -1);
  noStroke();

  fill(215, 162, 135);
  ellipse(0, 3, 3.5, 2.5);
  desenharSorrisoPixar(0, 9, 11 + olhoFeliz * 2, 5.5 + olhoFeliz * 1.5);

  fill(20, 18, 24);
  beginShape();
  vertex(-20, 0);
  curvaMat(-20, 0, -23, -15, -14, -25, 0, -24, 8);
  curvaMat(0, -24, 15, -25, 23, -15, 20, 0, 8);
  curvaMat(20, 0, 16, -12, 8, -15, 3, -14, 6);
  curvaMat(3, -14, -2, -8, -8, -10, -12, -14, 6);
  curvaMat(-12, -14, -16, -9, -18, -5, -20, 0, 6);
  endShape(CLOSE);

  beginShape();
  vertex(-6, -22);
  curvaMat(-6, -22, -10, -30, -2, -29, 2, -23, 5);
  curvaMat(2, -23, 8, -31, 14, -26, 9, -20, 5);
  endShape(CLOSE);
}

function desenharCabecaRony(t, olhoFeliz) {
  noStroke();
  fill(222, 175, 145);
  rectMode(CENTER);
  rect(0, 19, 12, 15, 4);

  fill(242, 196, 168);
  ellipse(-19, 1, 7, 11);
  ellipse(19, 1, 7, 11);

  fill(248, 204, 176);
  ellipse(0, 0, 37, 44);
  fill(238, 140, 120, 80);
  ellipse(-10, 5, 9, 6);
  ellipse(10, 5, 9, 6);

  fill(195, 115, 75, 170);
  ellipse(-11, 3, 1.6, 1.6);
  ellipse(-8, 5, 1.5, 1.5);
  ellipse(-12, 6, 1.5, 1.5);
  ellipse(11, 3, 1.6, 1.6);
  ellipse(8, 5, 1.5, 1.5);
  ellipse(12, 6, 1.5, 1.5);

  let pisca = (sin(t * 2.6 + 2.5) > 0.96) ? 0.1 : 1.0;
  desenharOlhosPersonagemPixar(-7, 7, -1, color(55, 115, 175), pisca, olhoFeliz);

  stroke(175, 68, 24);
  strokeWeight(2.0);
  noFill();
  arc(-7, -5, 9, 5, PI + 0.1, TWO_PI - 0.1);
  arc(7, -5, 9, 5, PI + 0.1, TWO_PI - 0.1);
  noStroke();

  fill(218, 160, 132);
  ellipse(0, 3, 4, 3);
  desenharSorrisoPixar(0, 9, 13 + olhoFeliz * 2, 6.5 + olhoFeliz * 1.5);

  fill(205, 78, 26);
  beginShape();
  vertex(-20, 3);
  curvaMat(-20, 3, -23, -14, -15, -26, 0, -25, 8);
  curvaMat(0, -25, 15, -26, 23, -14, 20, 3, 8);
  curvaMat(20, 3, 17, -9, 10, -11, 4, -8, 6);
  curvaMat(4, -8, 0, -14, -4, -14, -8, -8, 6);
  curvaMat(-8, -8, -14, -11, -17, -8, -20, 3, 6);
  endShape(CLOSE);

  fill(235, 115, 45, 160);
  ellipse(-5, -18, 16, 7);
  ellipse(7, -17, 14, 6);
}

function desenharCabeloTraseiroHermione() {
  noStroke();
  fill(92, 52, 28);
  ellipse(-16, -86, 22, 34);
  ellipse(16, -86, 22, 34);
  ellipse(-20, -72, 20, 26);
  ellipse(20, -72, 20, 26);
  fill(118, 68, 38);
  ellipse(-15, -84, 16, 26);
  ellipse(15, -84, 16, 26);
}

function desenharCabecaHermione(t, olhoFeliz) {
  noStroke();
  fill(222, 176, 148);
  rectMode(CENTER);
  rect(0, 17, 10, 13, 4);

  fill(248, 205, 178);
  ellipse(0, 0, 36, 40);
  fill(240, 140, 135, 85);
  ellipse(-10, 4, 9, 6);
  ellipse(10, 4, 9, 6);

  let pisca = (sin(t * 3.0 + 4.0) > 0.96) ? 0.1 : 1.0;
  desenharOlhosPersonagemPixar(-7, 7, -1, color(115, 68, 32), pisca, olhoFeliz);

  if (pisca > 0.5 && olhoFeliz < 0.5) {
    stroke(35, 20, 15);
    strokeWeight(1.4);
    line(-11, -3, -13, -5);
    line(11, -3, 13, -5);
    noStroke();
  }

  stroke(85, 48, 26);
  strokeWeight(1.6);
  noFill();
  arc(-7, -5, 8.5, 4, PI + 0.15, TWO_PI - 0.15);
  arc(7, -5, 8.5, 4, PI + 0.15, TWO_PI - 0.15);
  noStroke();

  fill(218, 165, 138);
  ellipse(0, 2.5, 3.2, 2.2);
  desenharSorrisoPixar(0, 8.5, 10 + olhoFeliz * 2, 5.0 + olhoFeliz * 1.5);

  fill(105, 60, 34);
  beginShape();
  vertex(-19, 8);
  curvaMat(-19, 8, -25, -8, -20, -25, 0, -24, 8);
  curvaMat(0, -24, 20, -25, 25, -8, 19, 8, 8);
  curvaMat(19, 8, 16, -6, 11, -13, 0, -14, 6);
  curvaMat(0, -14, -11, -13, -16, -6, -19, 8, 6);
  endShape(CLOSE);

  fill(125, 72, 42);
  ellipse(-18, 4, 9, 18);
  ellipse(18, 4, 9, 18);
  ellipse(-16, 13, 8, 14);
  ellipse(16, 13, 8, 14);
  fill(155, 95, 55, 150);
  ellipse(-7, -18, 13, 6);
  ellipse(7, -18, 13, 6);
}

function desenharOlhosPersonagemPixar(xEsq, xDir, y, corIris, abertura, olhoFeliz) {
  let posX = [xEsq, xDir];
  for (let x of posX) {
    if (olhoFeliz > 0.5) {
      stroke(45, 28, 20);
      strokeWeight(2.0);
      noFill();
      arc(x, y + 1, 7.5, 5.5, PI + 0.2, TWO_PI - 0.2);
      noStroke();
    } else if (abertura < 0.25) {
      // Piscada natural
      stroke(45, 28, 20);
      strokeWeight(1.8);
      noFill();
      arc(x, y + 1, 7, 4, 0, PI);
      noStroke();
    } else {
      noStroke();
      fill(252, 250, 248);
      ellipse(x, y, 8.2, 8.6);
      fill(corIris);
      ellipse(x, y, 5.4, 5.8);
      fill(15, 12, 14);
      ellipse(x, y, 2.8, 3.0);
      fill(255);
      ellipse(x - 1.3, y - 1.4, 2.2, 2.2);
      ellipse(x + 1.1, y + 1.1, 1.0, 1.0);
    }
  }
}

function desenharSorrisoPixar(x, y, larg, alt) {
  fill(135, 38, 45);
  beginShape();
  vertex(x - larg * 0.5, y - 1);
  curvaMat(x - larg * 0.5, y - 1, x - larg * 0.2, y, x + larg * 0.2, y, x + larg * 0.5, y - 1, 6);
  curvaMat(x + larg * 0.5, y - 1, x + larg * 0.35, y + alt, x - larg * 0.35, y + alt, x - larg * 0.5, y - 1, 6);
  endShape(CLOSE);

  fill(252, 250, 246);
  arc(x, y - 0.5, larg * 0.78, alt * 0.65, 0, PI);
}

function desenharPaginaVirandoCurva3D(p, indice) {
  let u = easeInOutCubic(p);
  let angBase = u * PI;
  let pw = LIVRO_W - 18;
  let ph = LIVRO_H - 24;
  let h2 = ph / 2;

  let elevacao = sin(angBase);
  noStroke();
  fill(20, 10, 5, elevacao * 65);
  let sombraX = cos(angBase) * pw;
  beginShape();
  vertex(0, -h2);
  vertex(sombraX, -h2 + elevacao * 14);
  vertex(sombraX, h2 + elevacao * 14);
  vertex(0, h2);
  endShape(CLOSE);

  let passos = 22;
  let bordaSup = [];
  let bordaInf = [];

  for (let i = 0; i <= passos; i++) {
    let f = i / passos;
    let r = f * pw;
    let atraso = sin(p * PI) * pow(f, 1.35) * 0.52;
    let angLocal = constrain(angBase - atraso, 0, PI);

    let x = cos(angLocal) * r;
    let arcoZ = sin(angLocal) * r * 0.24 + sin(f * PI) * elevacao * 18;

    bordaSup.push({ x: x, y: -h2 - arcoZ });
    bordaInf.push({ x: x, y: h2 - arcoZ * 0.82 });
  }

  let lum = map(sin(angBase), 0, 1, 232, 252) - (indice % 2) * 5;
  fill(lum, lum - 16, lum - 48);
  stroke(165, 138, 98, 210);
  strokeWeight(1.4);

  beginShape();
  for (let i = 0; i <= passos; i++) {
    vertex(bordaSup[i].x, bordaSup[i].y);
  }
  for (let i = passos; i >= 0; i--) {
    vertex(bordaInf[i].x, bordaInf[i].y);
  }
  endShape(CLOSE);

  stroke(165, 45, 38, 120);
  strokeWeight(1.0);
  noFill();
  beginShape();
  for (let i = 2; i <= passos - 2; i++) {
    vertex(lerp(bordaSup[i].x, bordaInf[i].x, 0.08), lerp(bordaSup[i].y, bordaInf[i].y, 0.08));
  }
  for (let i = passos - 2; i >= 2; i--) {
    vertex(lerp(bordaSup[i].x, bordaInf[i].x, 0.92), lerp(bordaSup[i].y, bordaInf[i].y, 0.92));
  }
  endShape(CLOSE);

  fill(160, 40, 35, 145);
  noStroke();
  beginShape();
  for (let i = 3; i <= 7; i++) {
    vertex(lerp(bordaSup[i].x, bordaInf[i].x, 0.14), lerp(bordaSup[i].y, bordaInf[i].y, 0.14));
  }
  for (let i = 7; i >= 3; i--) {
    vertex(lerp(bordaSup[i].x, bordaInf[i].x, 0.28), lerp(bordaSup[i].y, bordaInf[i].y, 0.28));
  }
  endShape(CLOSE);

  stroke(85, 58, 36, 140);
  strokeWeight(1.3);
  noFill();
  for (let lin = 0.18; lin <= 0.84; lin += 0.08) {
    let ini = (lin < 0.30) ? 9 : 3;
    beginShape();
    for (let i = ini; i <= passos - 3; i++) {
      let bx = lerp(bordaSup[i].x, bordaInf[i].x, lin);
      let by = lerp(bordaSup[i].y, bordaInf[i].y, lin) + sin(i * 1.4 + lin * 20) * 1.1;
      vertex(bx, by);
    }
    endShape();
  }
}

function gerarExplosaoFivelas(x, y) {
  for (let i = 0; i < 24; i++) {
    let ang = random(TWO_PI);
    let vel = random(2.5, 8.5);
    faiscas.push({
      x: x,
      y: y,
      vx: cos(ang) * vel,
      vy: sin(ang) * vel - 1.5,
      vida: 255,
      tam: random(4, 8)
    });
  }
}

function atualizarDesenharFaiscas() {
  noStroke();
  for (let i = faiscas.length - 1; i >= 0; i--) {
    let f = faiscas[i];
    f.x += f.vx;
    f.y += f.vy;
    f.vy += 0.18;
    f.vida -= 7;

    if (f.vida <= 0) {
      faiscas.splice(i, 1);
    } else {
      fill(255, 220, 95, f.vida);
      ellipse(f.x, f.y, f.tam, f.tam);
      fill(255, 255, 220, f.vida);
      ellipse(f.x, f.y, f.tam * 0.45, f.tam * 0.45);
    }
  }
}

function desenharPoeiraMagica(t) {
  noStroke();
  for (let p of poeira) {
    let alfa = map(sin(t * 2.5 + p.fase), -1, 1, 30, p.brilho);
    fill(255, 205, 95, alfa * 0.35);
    ellipse(p.x, p.y, p.r * 3.0);
    fill(255, 242, 180, alfa);
    ellipse(p.x, p.y, p.r);

    p.y += p.velY;
    p.x += sin(t * 1.2 + p.fase) * 0.35;

    if (p.y < -10) {
      p.y = height + 10;
      p.x = random(width);
    }
  }
}

function desenharVinhetaHUD(t) {
  let ctx = drawingContext;
  let gradV = ctx.createRadialGradient(
    width / 2, height / 2, height * 0.38,
    width / 2, height / 2, width * 0.65
  );
  gradV.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradV.addColorStop(1, "rgba(6, 2, 1, 0.68)");
  ctx.fillStyle = gradV;
  noStroke();
  rectMode(CORNER);
  rect(0, 0, width, height);

  let progresso = constrain(t / 46.0, 0, 1);
  fill(255, 210, 110, 85);
  rect(0, height - 3, width * progresso, 3);
}