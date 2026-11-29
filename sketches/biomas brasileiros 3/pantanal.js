const CenaPantanal = {
  carandas: [],
  arvoresCapao: [],
  pedras: [],
  colisores: [],
  aguapes: [],
  cardumes: [],
  tuiuiusAndando: [],
  tuiuiusVoando: [],
  jacares: [],

  // Buffers pré-compilados para renderização em lote (1 draw call cada)
  verticesTerreno: [],
  verticesVegetacaoRasteira: [],
  verticesPetalas: [],

  limiteMundo: 1200,
  nivelAgua: 4,

  // Passarelas de madeira conectando os capões sobre os canais alagados
  passarelas: [
    {
      orientacao: "Z",
      x: -55,
      zInicio: 80,
      zFim: 310,
      meiaLargura: 34,
      alturaArco: 13,
      yInicio: -8,
      yFim: -6
    },
    {
      orientacao: "X",
      z: -130,
      xInicio: 0,
      xFim: 260,
      meiaLargura: 34,
      alturaArco: 13,
      yInicio: -6,
      yFim: -9
    }
  ],

  // Relevo esculpido: planície alagada rasa + capões elevados (ilhas secas)
  alturaSolo(x, z) {
    const baseAlagada = 12.0 + 1.5 * Math.sin(x * 0.006) * Math.cos(z * 0.006);

    const capoes = [
      { cx: 0, cz: 440, alt: 42, raioSq: 23000 },     // Capão Sul (spawn em 0, 380)
      { cx: -140, cz: -50, alt: 46, raioSq: 28000 },  // Capão Central
      { cx: 390, cz: -210, alt: 48, raioSq: 30000 },  // Capão Nordeste
      { cx: 450, cz: 330, alt: 44, raioSq: 25000 },   // Capão Sudeste
      { cx: -540, cz: -420, alt: 50, raioSq: 32000 }, // Capão Noroeste
      { cx: -520, cz: 340, alt: 42, raioSq: 24000 },  // Capão Sudoeste
      { cx: 70, cz: -560, alt: 46, raioSq: 28000 }    // Capão Norte
    ];

    let elevacao = 0;
    for (let i = 0; i < capoes.length; i++) {
      const c = capoes[i];
      const d2 = (x - c.cx) ** 2 + (z - c.cz) ** 2;
      elevacao += c.alt * Math.exp(-d2 / c.raioSq);
    }

    return baseAlagada - elevacao;
  },

  obterInfoPassarela(x, z) {
    for (let i = 0; i < this.passarelas.length; i++) {
      const p = this.passarelas[i];
      if (p.orientacao === "Z") {
        if (
          Math.abs(x - p.x) <= p.meiaLargura &&
          z >= p.zInicio &&
          z <= p.zFim
        ) {
          const t = (z - p.zInicio) / (p.zFim - p.zInicio);
          const u = t * 2 - 1;
          const y = lerp(p.yInicio, p.yFim, t) - Math.cos(u * HALF_PI) * p.alturaArco;
          return { passarela: p, y };
        }
      } else {
        if (
          Math.abs(z - p.z) <= p.meiaLargura &&
          x >= p.xInicio &&
          x <= p.xFim
        ) {
          const t = (x - p.xInicio) / (p.xFim - p.xInicio);
          const u = t * 2 - 1;
          const y = lerp(p.yInicio, p.yFim, t) - Math.cos(u * HALF_PI) * p.alturaArco;
          return { passarela: p, y };
        }
      }
    }
    return null;
  },

  alturaTerreno(x, z) {
    const solo = this.alturaSolo(x, z);
    const sobrePonte = this.obterInfoPassarela(x, z);
    if (sobrePonte) {
      return Math.min(solo, sobrePonte.y);
    }
    return solo;
  },

  iniciar() {
    // Ajusta automaticamente a altura das cabeceiras de cada passarela ao terreno
    for (const p of this.passarelas) {
      if (p.orientacao === "Z") {
        p.yInicio = this.alturaSolo(p.x, p.zInicio);
        p.yFim = this.alturaSolo(p.x, p.zFim);
      } else {
        p.yInicio = this.alturaSolo(p.xInicio, p.z);
        p.yFim = this.alturaSolo(p.xFim, p.z);
      }
    }

    this.carandas = [];
    this.arvoresCapao = [];
    this.pedras = [];
    this.colisores = [];
    this.aguapes = [];
    this.cardumes = [];
    this.tuiuiusAndando = [];
    this.tuiuiusVoando = [];
    this.jacares = [];
    this.verticesTerreno = [];
    this.verticesVegetacaoRasteira = [];
    this.verticesPetalas = [];

    this.construirMalhaTerreno();
    this.popularFlora();
    this.popularAgua();
    this.popularFauna();
  },

  construirMalhaTerreno() {
    const lim = this.limiteMundo;
    const passo = 60;
    const verts = [];

    const criarVertice = (x, z) => {
      const y = this.alturaSolo(x, z);
      let r, g, b;

      if (y > this.nivelAgua + 1.5) {
        // Fundo arenoso/barrento submerso da planície alagada
        r = 126; g = 112; b = 80;
      } else if (y > this.nivelAgua - 5) {
        // Faixa de vazante / margem úmida esverdeada
        r = 82; g = 128; b = 62;
      } else if (y < -24) {
        // Topo mais seco dos capões
        r = 56; g = 112; b = 46;
      } else {
        // Gramado pantaneiro verde-vivo
        r = 68; g = 124; b = 54;
      }

      return { x, y, z, r, g, b };
    };

    let primeiraFaixa = true;
    for (let z = -lim; z < lim; z += passo) {
      if (!primeiraFaixa) {
        const ultimo = verts[verts.length - 1];
        const primeiroProx = criarVertice(-lim, z);
        verts.push(ultimo, primeiroProx);
      }
      primeiraFaixa = false;

      for (let x = -lim; x <= lim; x += passo) {
        verts.push(criarVertice(x, z));
        verts.push(criarVertice(x, z + passo));
      }
    }

    this.verticesTerreno = verts;
  },

  pertoDePassarela(x, z, margem = 55) {
    for (const p of this.passarelas) {
      if (p.orientacao === "Z") {
        if (
          Math.abs(x - p.x) < p.meiaLargura + margem &&
          z > p.zInicio - margem &&
          z < p.zFim + margem
        ) {
          return true;
        }
      } else {
        if (
          Math.abs(z - p.z) < p.meiaLargura + margem &&
          x > p.xInicio - margem &&
          x < p.xFim + margem
        ) {
          return true;
        }
      }
    }
    return false;
  },

  popularFlora() {
    const lim = this.limiteMundo - 90;
    let tentativas = 0;

    // 1. Carandás (palmeiras típicas do Pantanal) nas bordas dos capões e áreas rasas
    while (this.carandas.length < 52 && tentativas < 1800) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const y = this.alturaSolo(x, z);

      // Cresce nas bordas dos capões e áreas levemente alagadas
      if (y > this.nivelAgua + 3 || y < -26) continue;
      if (Math.hypot(x - 0, z - 380) < 95) continue;
      if (this.pertoDePassarela(x, z, 55)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 62)) continue;

      const altura = random(125, 195);
      const raioTronco = random(5.5, 8);

      this.carandas.push({
        x,
        y,
        z,
        altura,
        raioTronco,
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI),
        corCopa: random(["#2e7d32", "#388e3c", "#438a49", "#2a6f37"])
      });

      this.colisores.push({
        x,
        z,
        raio: raioTronco + 9
      });
    }

    // 2. Piúvas (ipês-roxos) e Figueiras frondosas no alto dos capões secos
    tentativas = 0;
    while (this.arvoresCapao.length < 34 && tentativas < 1600) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const y = this.alturaSolo(x, z);

      if (y > -6) continue;
      if (Math.hypot(x - 0, z - 380) < 105) continue;
      if (this.pertoDePassarela(x, z, 65)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 85)) continue;

      const ehPiuva = random() < 0.52;
      const altura = random(135, 195);
      const raioTronco = random(11, 16);
      const raioCopa = random(56, 86);

      // Pétalas roxo-rosadas caídas sob as piúvas (compiladas em 1 lote)
      if (ehPiuva) {
        for (let p = 0; p < 12; p++) {
          const ang = random(TWO_PI);
          const distP = random(16, 54);
          const px = x + Math.cos(ang) * distP;
          const pz = z + Math.sin(ang) * distP;
          const py = this.alturaSolo(px, pz) - 0.5;
          if (py > this.nivelAgua - 1) continue;

          const r = random(5, 8.5);
          const cor = random(["#d81b60", "#ec407a", "#ab47bc", "#f06292"]);
          this.verticesPetalas.push(
            { x: px - r, y: py, z: pz, cor },
            { x: px, y: py, z: pz - r, cor },
            { x: px + r, y: py, z: pz, cor },
            { x: px - r, y: py, z: pz, cor },
            { x: px + r, y: py, z: pz, cor },
            { x: px, y: py, z: pz + r, cor }
          );
        }
      }

      this.arvoresCapao.push({
        x,
        y,
        z,
        ehPiuva,
        altura,
        raioTronco,
        raioCopa,
        corCopa: ehPiuva
          ? random(["#c2185b", "#d81b60", "#8e24aa"])
          : random(["#1b5e20", "#2e7d32", "#256d27"]),
        corCopaSec: ehPiuva
          ? random(["#ec407a", "#f06292", "#ba68c8"])
          : random(["#388e3c", "#43a047"]),
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI)
      });

      this.colisores.push({
        x,
        z,
        raio: raioTronco + 12
      });
    }

    // 3. Touceiras de capim-mimoso e taboas nas margens alagadas (1 draw call)
    const coresCapim = ["#4caf50", "#66bb6a", "#558b2f", "#7cb342"];
    for (let i = 0; i < 190; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const y = this.alturaSolo(x, z);
      if (y > this.nivelAgua + 4) continue;
      if (this.pertoDePassarela(x, z, 36)) continue;

      const h = y > this.nivelAgua - 2 ? random(22, 36) : random(14, 24);
      const cor = coresCapim[i % coresCapim.length];

      for (let b = 0; b < 3; b++) {
        const ang = (b * TWO_PI) / 3 + i * 0.39;
        const dx = Math.cos(ang) * 4;
        const dz = Math.sin(ang) * 4;
        const tipX = Math.cos(ang) * 8;
        const tipZ = Math.sin(ang) * 8;

        this.verticesVegetacaoRasteira.push(
          { x: x - dx, y: y + 1, z: z - dz, cor },
          { x: x + dx, y: y + 1, z: z + dz, cor },
          { x: x + tipX, y: y - h, z: z + tipZ, cor }
        );
      }
    }
  },

  popularAgua() {
    const lim = this.limiteMundo - 120;

    // 1. Aguapés com flores lilases e vitórias-régias flutuando nas áreas alagadas
    let tentativas = 0;
    while (this.aguapes.length < 36 && tentativas < 1000) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const y = this.alturaSolo(x, z);

      if (y < this.nivelAgua + 3.5) continue;
      if (this.pertoDePassarela(x, z, 48)) continue;

      this.aguapes.push({
        x,
        z,
        raio: random(15, 24),
        temFlorLilas: random() < 0.65,
        fase: random(TWO_PI)
      });
    }

    // 2. Cardumes de pacus / peixes nadando visíveis sob a água transparente
    const paletas = [
      { corpo: "#cfd8dc", barbatana: "#ef6c00" },
      { corpo: "#ffe082", barbatana: "#d84315" },
      { corpo: "#90caf9", barbatana: "#e53935" }
    ];

    const rotasPeixes = [
      { cx: -120, cz: 195, rx: 140, rz: 45 },
      { cx: 140, cz: -130, rx: 130, rz: 55 },
      { cx: 160, cz: 140, rx: 120, rz: 95 }
    ];

    rotasPeixes.forEach((rota, idx) => {
      const membros = [];
      for (let p = 0; p < 7; p++) {
        membros.push({
          offX: random(-22, 22),
          offY: random(3.5, 6.2),
          offZ: random(-22, 22),
          tamanho: random(6.5, 9.5),
          fase: random(TWO_PI)
        });
      }

      this.cardumes.push({
        ...rota,
        angulo: random(TWO_PI),
        vel: (idx % 2 === 0 ? 1 : -1) * 0.008,
        paleta: paletas[idx % paletas.length],
        membros
      });
    });
  },

  popularFauna() {
    // 1. Tuiuiús caminhando/pescando nas áreas rasas alagadas
    const rotasTuiuius = [
      { centroX: 110, centroZ: 210, raioX: 110, raioZ: 85, vel: 0.0045 },
      { centroX: 140, centroZ: -250, raioX: 115, raioZ: 90, vel: -0.0042 },
      { centroX: -320, centroZ: 150, raioX: 120, raioZ: 100, vel: 0.0048 }
    ];

    for (const r of rotasTuiuius) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.tuiuiusAndando.push({
        ...r,
        angulo: ang,
        x,
        y: this.alturaSolo(x, z),
        z,
        vx: 0,
        vz: 0,
        rotY: 0,
        ladoDesvio: 1,
        fasePasso: random(TWO_PI)
      });
    }

    // 2. Tuiuiús sobrevoando a planície pantaneira
    for (let i = 0; i < 6; i++) {
      this.tuiuiusVoando.push({
        centroX: random(-260, 260),
        centroZ: random(-260, 260),
        raioOrbitaX: random(260, 460),
        raioOrbitaZ: random(240, 420),
        altura: random(-215, -155),
        angulo: (i * TWO_PI) / 6,
        velocidade: random(0.0065, 0.01) * (i % 2 === 0 ? 1 : -1),
        faseAsa: random(TWO_PI)
      });
    }

    // 3. Jacarés-do-pantanal nadando nos canais e descansando nas margens
    const rotasJacares = [
      { centroX: 150, centroZ: 170, raioX: 125, raioZ: 85, vel: 0.004 },
      { centroX: 130, centroZ: -20, raioX: 115, raioZ: 75, vel: -0.0038 },
      { centroX: -290, centroZ: -210, raioX: 135, raioZ: 110, vel: 0.0042 },
      { centroX: 220, centroZ: 430, raioX: 110, raioZ: 90, vel: -0.0035 }
    ];

    for (const r of rotasJacares) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.jacares.push({
        ...r,
        angulo: ang,
        x,
        y: Math.min(this.alturaSolo(x, z), this.nivelAgua + 1.5),
        z,
        vx: 0,
        vz: 0,
        rotY: 0,
        ladoDesvio: 1,
        faseCauda: random(TWO_PI)
      });
    }
  },

  // ==========================================
  // COLISÃO FÍSICA (JOGADOR, PASSARELAS E ANIMAIS)
  // ==========================================
  resolverColisoes(pos, raioJogador = 34) {
    for (let iter = 0; iter < 3; iter++) {
      // 1. Árvores e palmeiras
      for (const obs of this.colisores) {
        const dx = pos.x - obs.x;
        const dz = pos.z - obs.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + obs.raio;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const empurrao = minDist - dist;
          pos.x += (dx / dist) * empurrao;
          pos.z += (dz / dist) * empurrao;
        }
      }

      // 2. Tuiuiús e jacarés
      for (const tui of this.tuiuiusAndando) {
        const dx = pos.x - tui.x;
        const dz = pos.z - tui.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 24;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          pos.x += (dx / dist) * (minDist - dist);
          pos.z += (dz / dist) * (minDist - dist);
        }
      }

      for (const jac of this.jacares) {
        const dx = pos.x - jac.x;
        const dz = pos.z - jac.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 32;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          pos.x += (dx / dist) * (minDist - dist);
          pos.z += (dz / dist) * (minDist - dist);
        }
      }
    }

    // 3. Guarda-corpos laterais das passarelas de madeira
    for (const p of this.passarelas) {
      if (p.orientacao === "Z") {
        if (pos.z > p.zInicio + 8 && pos.z < p.zFim - 8) {
          const dx = pos.x - p.x;
          const limInt = p.meiaLargura - 14;
          const limExt = p.meiaLargura + raioJogador;
          if (Math.abs(dx) <= p.meiaLargura) {
            if (dx > limInt) pos.x = p.x + limInt;
            if (dx < -limInt) pos.x = p.x - limInt;
          } else if (Math.abs(dx) < limExt) {
            pos.x = p.x + (dx >= 0 ? 1 : -1) * limExt;
          }
        }
      } else {
        if (pos.x > p.xInicio + 8 && pos.x < p.xFim - 8) {
          const dz = pos.z - p.z;
          const limInt = p.meiaLargura - 14;
          const limExt = p.meiaLargura + raioJogador;
          if (Math.abs(dz) <= p.meiaLargura) {
            if (dz > limInt) pos.z = p.z + limInt;
            if (dz < -limInt) pos.z = p.z - limInt;
          } else if (Math.abs(dz) < limExt) {
            pos.z = p.z + (dz >= 0 ? 1 : -1) * limExt;
          }
        }
      }
    }
  },

  atualizarMovimentoAnimal(animal, t, raioAnimal, velocidadeMax, ficaNaAgua) {
    const alvoX = animal.centroX + Math.cos(animal.angulo) * animal.raioX;
    const alvoZ = animal.centroZ + Math.sin(animal.angulo) * animal.raioZ;
    let dirX = alvoX - animal.x;
    let dirZ = alvoZ - animal.z;
    const distAlvo = Math.hypot(dirX, dirZ) || 1;

    animal.angulo += distAlvo < 70 ? animal.vel * 2.4 : animal.vel * 0.45;
    dirX /= distAlvo;
    dirZ /= distAlvo;

    let desvioX = 0;
    let desvioZ = 0;
    let pertoObstaculo = false;

    for (const obs of this.colisores) {
      const dx = animal.x - obs.x;
      const dz = animal.z - obs.z;
      const distSq = dx * dx + dz * dz;
      const margem = obs.raio + raioAnimal + 48;

      if (distSq < margem * margem) {
        const d = Math.sqrt(distSq) || 0.001;
        pertoObstaculo = true;
        const forca = Math.pow((margem - d) / margem, 1.5);
        const tangX = (-dz / d) * animal.ladoDesvio;
        const tangZ = (dx / d) * animal.ladoDesvio;
        desvioX += ((dx / d) * 1.1 + tangX * 1.6) * forca;
        desvioZ += ((dz / d) * 1.1 + tangZ * 1.6) * forca;
      }
    }

    // Evita colidir com as estacas das passarelas
    if (this.pertoDePassarela(animal.x, animal.z, 35)) {
      pertoObstaculo = true;
      desvioX += animal.ladoDesvio * 1.2;
      desvioZ -= animal.ladoDesvio * 1.2;
    }

    if (!pertoObstaculo && Math.sin(t * 0.4 + animal.fasePasso) > 0.96) {
      animal.ladoDesvio *= -1;
    }

    let desejadoX = dirX + desvioX;
    let desejadoZ = dirZ + desvioZ;
    const mag = Math.hypot(desejadoX, desejadoZ) || 1;
    desejadoX = (desejadoX / mag) * velocidadeMax;
    desejadoZ = (desejadoZ / mag) * velocidadeMax;

    animal.vx += (desejadoX - animal.vx) * 0.08;
    animal.vz += (desejadoZ - animal.vz) * 0.08;

    animal.x += animal.vx;
    animal.z += animal.vz;

    for (let iter = 0; iter < 2; iter++) {
      for (const obs of this.colisores) {
        const dx = animal.x - obs.x;
        const dz = animal.z - obs.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioAnimal + obs.raio;
        if (distSq < minDist * minDist) {
          const d = Math.sqrt(distSq) || 0.001;
          animal.x += (dx / d) * (minDist - d);
          animal.z += (dz / d) * (minDist - d);
        }
      }
    }

    if (Math.hypot(animal.vx, animal.vz) > 0.1) {
      const angVel = Math.atan2(animal.vx, animal.vz);
      const diff = Math.atan2(
        Math.sin(angVel - animal.rotY),
        Math.cos(angVel - animal.rotY)
      );
      animal.rotY += diff * 0.08;
    }

    const soloY = this.alturaSolo(animal.x, animal.z);
    // Jacarés flutuam na lâmina d'água quando entram no canal
    animal.y = ficaNaAgua ? Math.min(soloY, this.nivelAgua + 1.5) : soloY;
  },

  // ==========================================
  // RENDERIZAÇÃO OTIMIZADA DA CENA 3D (NO STROKE)
  // ==========================================
  desenhar() {
    const t = millis() * 0.001;

    noStroke();
    background("#87ceeb");

    ambientLight(142, 148, 136);
    directionalLight(255, 246, 218, 0.48, 1, -0.35);

    // 1. Terreno (planície alagada e capões)
    this.desenharTerreno();

    // 2. Capim, taboas e pétalas de piúva em lote
    this.desenharElementosSolo();

    // 3. Passarelas de madeira sobre os alagados
    this.desenharPassarelas();

    // 4. Cardumes submersos (antes da água transparente) e aguapés flutuantes
    this.atualizarEDesenharCardumes(t);
    this.desenharAguapes(t);

    // 5. Flora: Carandás e árvores dos capões
    this.desenharFlora(t);

    // 6. Fauna: Tuiuiús (caminhando e voando) e Jacarés-do-pantanal
    this.atualizarEDesenharTuiuiusAndando(t);
    this.atualizarEDesenharTuiuiusVoando(t);
    this.atualizarEDesenharJacares(t);

    // 7. Lâmina d'água transparente por último
    this.desenharAguaTransparente(t);
  },

  desenharTerreno() {
    noStroke();
    beginShape(TRIANGLE_STRIP);
    for (let i = 0; i < this.verticesTerreno.length; i++) {
      const v = this.verticesTerreno[i];
      fill(v.r, v.g, v.b);
      vertex(v.x, v.y, v.z);
    }
    endShape();
  },

  desenharElementosSolo() {
    noStroke();

    if (this.verticesVegetacaoRasteira.length > 0) {
      beginShape(TRIANGLES);
      for (let i = 0; i < this.verticesVegetacaoRasteira.length; i++) {
        const v = this.verticesVegetacaoRasteira[i];
        fill(v.cor);
        vertex(v.x, v.y, v.z);
      }
      endShape();
    }

    if (this.verticesPetalas.length > 0) {
      beginShape(TRIANGLES);
      for (let i = 0; i < this.verticesPetalas.length; i++) {
        const v = this.verticesPetalas[i];
        fill(v.cor);
        vertex(v.x, v.y, v.z);
      }
      endShape();
    }
  },

  desenharPassarelas() {
    noStroke();
    const tonsMadeira = ["#6d4c41", "#5d4037", "#795548"];

    for (const p of this.passarelas) {
      const ehZ = p.orientacao === "Z";
      const inicio = ehZ ? p.zInicio : p.xInicio;
      const fim = ehZ ? p.zFim : p.xFim;
      const compTotal = fim - inicio;
      const numTabuas = Math.floor(compTotal / 12);
      const larguraTabua = p.meiaLargura * 1.85;

      // 1. Estacas de sustentação fincadas na água
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        const pos = inicio + t * compTotal;
        const u = t * 2 - 1;
        const py = lerp(p.yInicio, p.yFim, t) - Math.cos(u * HALF_PI) * p.alturaArco;
        const altEstaca = 28 - py;

        for (const lado of [-1, 1]) {
          push();
          if (ehZ) {
            translate(p.x + lado * (p.meiaLargura - 6), py + altEstaca * 0.5, pos);
          } else {
            translate(pos, py + altEstaca * 0.5, p.z + lado * (p.meiaLargura - 6));
          }
          fill("#3e2723");
          cylinder(4.2, altEstaca, 6, 1);
          pop();
        }
      }

      // 2. Tábuas do piso em arco
      for (let i = 0; i < numTabuas; i++) {
        const t = (i + 0.5) / numTabuas;
        const pos = inicio + t * compTotal;
        const u = t * 2 - 1;
        const py = lerp(p.yInicio, p.yFim, t) - Math.cos(u * HALF_PI) * p.alturaArco;

        push();
        if (ehZ) {
          translate(p.x, py + 1.2, pos);
          fill(tonsMadeira[i % tonsMadeira.length]);
          box(larguraTabua, 2.8, 9.5);
        } else {
          translate(pos, py + 1.2, p.z);
          fill(tonsMadeira[i % tonsMadeira.length]);
          box(9.5, 2.8, larguraTabua);
        }
        pop();
      }

      // 3. Postes e corrimãos laterais
      const numPostes = 7;
      const pontos = [];
      for (let i = 0; i < numPostes; i++) {
        const t = i / (numPostes - 1);
        const pos = inicio + t * compTotal;
        const u = t * 2 - 1;
        const py = lerp(p.yInicio, p.yFim, t) - Math.cos(u * HALF_PI) * p.alturaArco;
        pontos.push({ pos, y: py });
      }

      for (const lado of [-1, 1]) {
        const offLateral = lado * (p.meiaLargura - 4);

        for (const pt of pontos) {
          push();
          if (ehZ) {
            translate(p.x + offLateral, pt.y - 13, pt.pos);
          } else {
            translate(pt.pos, pt.y - 13, p.z + offLateral);
          }
          fill("#4e342e");
          box(4, 28, 4);
          pop();
        }

        for (let i = 0; i < pontos.length - 1; i++) {
          const a = pontos[i];
          const b = pontos[i + 1];
          const mPos = (a.pos + b.pos) * 0.5;
          const mY = (a.y + b.y) * 0.5;
          const seg = Math.hypot(b.pos - a.pos, b.y - a.y);
          const ang = Math.atan2(b.y - a.y, b.pos - a.pos);

          push();
          if (ehZ) {
            translate(p.x + offLateral, mY - 25, mPos);
            rotateX(-ang);
            fill("#6d4c41");
            box(3.5, 3.2, seg + 2);
          } else {
            translate(mPos, mY - 25, p.z + offLateral);
            rotateZ(ang);
            fill("#6d4c41");
            box(seg + 2, 3.2, 3.5);
          }
          pop();
        }
      }
    }
  },

  desenharFlora(t) {
    noStroke();

    // 1. Carandás (palmeiras esbeltas pantaneiras)
    for (const c of this.carandas) {
      const vento = Math.sin(t * 1.8 + c.faseVento) * 0.032;

      push();
      translate(c.x, c.y + 3, c.z);
      rotateY(c.rotY);
      rotateZ(vento);

      // Tronco alto e fino
      push();
      translate(0, -c.altura * 0.5, 0);
      fill("#795548");
      cylinder(c.raioTronco, c.altura, 7, 1);
      pop();

      // Coroa característica em leque/esfera aberta do Carandá
      translate(0, -c.altura, 0);
      fill(c.corCopa);
      for (let f = 0; f < 6; f++) {
        push();
        rotateY((f * TWO_PI) / 6);
        rotateZ(0.72 + Math.sin(t * 2.6 + c.faseVento + f) * 0.06);
        translate(0, -24, 0);
        ellipsoid(11, 28, 3.5, 6, 4);
        pop();
      }
      pop();
    }

    // 2. Piúvas e Figueiras nos capões
    for (const a of this.arvoresCapao) {
      const balanco = Math.sin(t * 1.5 + a.faseVento) * 0.022;

      push();
      translate(a.x, a.y + 4, a.z);
      rotateY(a.rotY);

      // Tronco robusto
      push();
      translate(0, -a.altura * 0.5, 0);
      fill("#4e342e");
      cylinder(a.raioTronco, a.altura, 7, 1);
      pop();

      // Copa articulada no topo
      translate(0, -a.altura, 0);
      rotateZ(balanco);
      fill(a.corCopa);
      ellipsoid(a.raioCopa, a.raioCopa * 0.62, a.raioCopa * 0.92, 8, 6);

      translate(a.raioCopa * 0.22, -a.raioCopa * 0.28, -a.raioCopa * 0.1);
      fill(a.corCopaSec);
      ellipsoid(a.raioCopa * 0.65, a.raioCopa * 0.45, a.raioCopa * 0.62, 7, 5);
      pop();
    }
  },

  desenharAguapes(t) {
    noStroke();
    for (const ag of this.aguapes) {
      const ondaY = Math.sin(t * 2.2 + ag.fase) * 0.6;

      push();
      translate(ag.x, this.nivelAgua - 0.5 + ondaY, ag.z);
      rotateY(ag.fase);

      // Folhas arredondadas flutuantes
      fill("#2e7d32");
      cylinder(ag.raio, 1.8, 10, 1);
      fill("#43a047");
      translate(ag.raio * 0.35, -0.4, ag.raio * 0.2);
      cylinder(ag.raio * 0.65, 1.8, 8, 1);

      // Espiga floral lilás típica do aguapé
      if (ag.temFlorLilas) {
        translate(-ag.raio * 0.2, -5.5, -ag.raio * 0.1);
        fill("#9c27b0");
        ellipsoid(3.2, 6.5, 3.2, 6, 4);
        translate(0, -2.5, 0);
        fill("#ce93d8");
        sphere(2.2, 5, 4);
      }
      pop();
    }
  },

  atualizarEDesenharCardumes(t) {
    noStroke();
    for (const cardume of this.cardumes) {
      cardume.angulo += cardume.vel;
      const bx = cardume.cx + Math.cos(cardume.angulo) * cardume.rx;
      const bz = cardume.cz + Math.sin(cardume.angulo) * cardume.rz;

      const proxX = cardume.cx + Math.cos(cardume.angulo + cardume.vel) * cardume.rx;
      const proxZ = cardume.cz + Math.sin(cardume.angulo + cardume.vel) * cardume.rz;
      const rotY = Math.atan2(proxX - bx, proxZ - bz);

      for (const p of cardume.membros) {
        const px = bx + p.offX + Math.sin(t * 2 + p.fase) * 4;
        const pz = bz + p.offZ;
        const py = this.nivelAgua + p.offY;

        push();
        translate(px, py, pz);
        rotateY(rotY);

        fill(cardume.paleta.corpo);
        ellipsoid(p.tamanho * 0.34, p.tamanho * 0.48, p.tamanho, 6, 4);

        translate(0, 0, -p.tamanho * 0.9);
        rotateY(Math.sin(t * 10 + p.fase) * 0.35);
        fill(cardume.paleta.barbatana);
        cone(p.tamanho * 0.34, p.tamanho * 0.6, 5);
        pop();
      }
    }
  },

  desenharModeloTuiuiu(cicloAsa, pernasEstendidas, cicloPasso) {
    // Corpo branco ovalado
    fill("#f8fafc");
    ellipsoid(8.5, 9.5, 16, 9, 7);

    // Asa dobrada nas laterais (quando está caminhando)
    if (!pernasEstendidas) {
      fill("#e2e8f0");
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 7.8, -1, -2);
        ellipsoid(2.6, 6.5, 13, 6, 5);
        pop();
      }
    }

    // Cauda curta
    push();
    translate(0, -1, -15);
    rotateX(HALF_PI - 0.2);
    fill("#e2e8f0");
    cone(4.5, 10, 6);
    pop();

    // Base do pescoço vermelha (papo inflável característico do Tuiuiú)
    push();
    translate(0, -4, 13);
    fill("#d32f2f");
    sphere(6.2, 8, 6);

    // Pescoço longo preto
    translate(0, -11, 2);
    rotateX(pernasEstendidas ? 0.65 : 0.12);
    fill("#18181b");
    cylinder(3.2, 20, 7, 1);

    // Cabeça preta e bico grande levemente curvado para cima
    translate(0, -10, 1);
    rotateX(pernasEstendidas ? -0.65 : -0.12);
    sphere(4.8, 7, 5);

    translate(0, 0.8, 9.5);
    rotateX(HALF_PI - 0.12);
    cone(2.6, 16, 6);
    pop();

    // Asas abertas (quando está voando)
    if (pernasEstendidas) {
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 6, -3, 1);
        rotateZ(lado * cicloAsa);
        translate(lado * 18, 0, -1);
        fill("#ffffff");
        box(34, 1.4, 13);

        // Pontas das penas escuras
        translate(lado * 14, 0, -1.5);
        fill("#1e293b");
        box(8, 1.5, 11);
        pop();
      }
    }

    // Pernas longas e finas
    const patas = [
      { x: -3.8, fase: 0 },
      { x: 3.8, fase: PI }
    ];
    fill("#1e293b");
    for (const p of patas) {
      push();
      if (pernasEstendidas) {
        translate(p.x, 2, -14);
        rotateX(HALF_PI);
        translate(0, -12, 0);
        cylinder(1.3, 24, 5, 1);
      } else {
        translate(p.x, 7, 0);
        rotateX(Math.sin(cicloPasso + p.fase) * 0.42);
        translate(0, 13, 0);
        cylinder(1.4, 26, 5, 1);
      }
      pop();
    }
  },

  atualizarEDesenharTuiuiusAndando(t) {
    noStroke();
    for (const tui of this.tuiuiusAndando) {
      this.atualizarMovimentoAnimal(tui, t, 20, 1.15, false);

      const ciclo = t * 5.6 + tui.fasePasso;
      const balanco = Math.abs(Math.sin(ciclo)) * 1.4;

      push();
      translate(tui.x, tui.y - 32 - balanco, tui.z);
      rotateY(tui.rotY);
      this.desenharModeloTuiuiu(0, false, ciclo);
      pop();
    }
  },

  atualizarEDesenharTuiuiusVoando(t) {
    noStroke();
    for (const tui of this.tuiuiusVoando) {
      tui.angulo += tui.velocidade;

      const x = tui.centroX + Math.cos(tui.angulo) * tui.raioOrbitaX;
      const z = tui.centroZ + Math.sin(tui.angulo) * tui.raioOrbitaZ;
      const y = tui.altura + Math.sin(t * 1.8 + tui.faseAsa) * 9;

      const proxX = tui.centroX + Math.cos(tui.angulo + tui.velocidade) * tui.raioOrbitaX;
      const proxZ = tui.centroZ + Math.sin(tui.angulo + tui.velocidade) * tui.raioOrbitaZ;
      const rotY = Math.atan2(proxX - x, proxZ - z);
      const batidaAsa = Math.sin(t * 7.5 + tui.faseAsa) * 0.55;

      push();
      translate(x, y, z);
      rotateY(rotY);
      rotateZ(tui.velocidade > 0 ? -0.18 : 0.18);
      this.desenharModeloTuiuiu(batidaAsa, true, 0);
      pop();
    }
  },

  atualizarEDesenharJacares(t) {
    noStroke();
    for (const jac of this.jacares) {
      this.atualizarMovimentoAnimal(jac, t, 26, 1.05, true);

      const nado = Math.sin(t * 4.2 + jac.faseCauda);

      push();
      translate(jac.x, jac.y - 4.5, jac.z);
      rotateY(jac.rotY + nado * 0.06);

      // Tronco largo e achatado de dorso escuro
      fill("#263228");
      ellipsoid(11, 5.5, 22, 9, 6);

      // Ventre claro amarelado
      translate(0, 2.5, 0);
      fill("#d7ccc8");
      ellipsoid(9.5, 3.8, 19, 8, 5);
      translate(0, -2.5, 0);

      // Cristas dorsais serrilhadas
      fill("#1b241d");
      for (let c = -14; c <= 12; c += 6.5) {
        push();
        translate(-3.5, -5.2, c);
        box(2.2, 2.4, 3.2);
        translate(7, 0, 0);
        box(2.2, 2.4, 3.2);
        pop();
      }

      // Cabeça e focinho longo característico do jacaré
      push();
      translate(0, -1.2, 22);
      fill("#2e3b30");
      ellipsoid(7.5, 4.4, 9, 7, 5);

      // Olhos salientes no topo da cabeça (ficam acima da linha d'água)
      fill("#fbc02d");
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 4.2, -4.2, 1);
        sphere(1.8, 5, 4);
        pop();
      }

      // Focinho alongado
      translate(0, 0.8, 11);
      fill("#263228");
      ellipsoid(5.2, 3.0, 11, 7, 5);
      pop();

      // Cauda longa articulada ondulando
      push();
      translate(0, 0, -20);
      rotateY(nado * 0.35);
      rotateX(HALF_PI);
      translate(0, -15, 0);
      fill("#263228");
      cone(6.5, 30, 7);
      pop();

      // 4 patas curtas laterais
      const patas = [
        { x: -10, z: 12, fase: 0 },
        { x: 10, z: 12, fase: PI },
        { x: -10, z: -11, fase: PI },
        { x: 10, z: -11, fase: 0 }
      ];
      fill("#2e3b30");
      for (const p of patas) {
        push();
        translate(p.x, 2, p.z);
        rotateY(Math.sin(t * 4.2 + jac.faseCauda + p.fase) * 0.35);
        ellipsoid(4.5, 2.4, 3.2, 5, 4);
        pop();
      }

      pop();
    }
  },

  desenharAguaTransparente(t) {
    noStroke();
    const lim = this.limiteMundo;
    const passo = 100;

    // Lâmina d'água única cobrindo toda a planície no nível y = 4
    for (let z = -lim; z < lim; z += passo) {
      beginShape(TRIANGLE_STRIP);
      for (let x = -lim; x <= lim; x += passo) {
        const onda1 = Math.sin(x * 0.02 + z * 0.02 - t * 2.2) * 0.7;
        const onda2 = Math.sin(x * 0.02 + (z + passo) * 0.02 - t * 2.2) * 0.7;

        fill(24, 146, 142, 138);
        vertex(x, this.nivelAgua + onda1, z);
        vertex(x, this.nivelAgua + onda2, z + passo);
      }
      endShape();
    }
  }
};