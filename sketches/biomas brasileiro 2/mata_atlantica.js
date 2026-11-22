const CenaMataAtlantica = {
  araucarias: [],
  quaresmeiras: [],
  palmitos: [],
  pedras: [],
  colisores: [],
  cardumes: [],
  micosLeoes: [],
  tucanos: [],

  // Buffers pré-compilados para renderização em lote (1 draw call cada)
  verticesTerreno: [],
  verticesVegetacaoRasteira: [],
  verticesPetalas: [],

  limiteMundo: 1200,
  nivelAgua: 4,

  ponte: {
    x: 122,
    z: 180,
    meioComprimento: 155,
    meiaLargura: 36,
    alturaArco: 16,
    yEsq: -3,
    yDir: -6
  },

  // Traçado sinuoso do riacho da Serra do Mar ao longo do eixo Z
  centroRiachoX(z) {
    return Math.sin(z * 0.003) * 160 + 40;
  },

  estaSobrePonte(x, z) {
    return (
      Math.abs(x - this.ponte.x) <= this.ponte.meioComprimento &&
      Math.abs(z - this.ponte.z) <= this.ponte.meiaLargura
    );
  },

  alturaPonte(x) {
    const u = constrain((x - this.ponte.x) / this.ponte.meioComprimento, -1, 1);
    const t = (u + 1) * 0.5;
    const baseLinear = lerp(this.ponte.yEsq, this.ponte.yDir, t);
    const arco = Math.cos(u * HALF_PI) * this.ponte.alturaArco;
    return baseLinear - arco;
  },

  // Relevo esculpido: morros da Serra do Mar + calha do riacho
  alturaSolo(x, z) {
    const distRiacho = Math.abs(x - this.centroRiachoX(z));

    if (distRiacho < 115) {
      const t = distRiacho / 115;
      const perfil = Math.cos(t * HALF_PI);
      return 22 * perfil - 1.5 * (1 - perfil);
    }

    const fatorMargem = Math.min(1, (distRiacho - 115) / 210);

    const morroNoroeste = -95 * Math.exp(-((x + 620) ** 2 + (z + 520) ** 2) / 160000);
    const morroNordeste = -88 * Math.exp(-((x - 650) ** 2 + (z + 480) ** 2) / 165000);
    const morroSudoeste = -75 * Math.exp(-((x + 580) ** 2 + (z - 520) ** 2) / 150000);
    const morroSudeste = -82 * Math.exp(-((x - 620) ** 2 + (z - 490) ** 2) / 155000);
    const ondulacao =
      -12 * (Math.sin(x * 0.005) * Math.cos(z * 0.005) + 1) * 0.5;

    return (morroNoroeste + morroNordeste + morroSudoeste + morroSudeste + ondulacao) * fatorMargem;
  },

  alturaTerreno(x, z) {
    const solo = this.alturaSolo(x, z);
    if (this.estaSobrePonte(x, z)) {
      return Math.min(solo, this.alturaPonte(x));
    }
    return solo;
  },

  iniciar() {
    this.ponte.x = this.centroRiachoX(this.ponte.z);
    this.ponte.yEsq = this.alturaSolo(this.ponte.x - this.ponte.meioComprimento, this.ponte.z);
    this.ponte.yDir = this.alturaSolo(this.ponte.x + this.ponte.meioComprimento, this.ponte.z);

    this.araucarias = [];
    this.quaresmeiras = [];
    this.palmitos = [];
    this.pedras = [];
    this.colisores = [];
    this.cardumes = [];
    this.micosLeoes = [];
    this.tucanos = [];
    this.verticesTerreno = [];
    this.verticesVegetacaoRasteira = [];
    this.verticesPetalas = [];

    this.construirMalhaTerreno();
    this.popularFlora();
    this.popularRiacho();
    this.popularFauna();
  },

  construirMalhaTerreno() {
    const lim = this.limiteMundo;
    const passo = 60;
    const verts = [];

    const criarVertice = (x, z) => {
      const y = this.alturaSolo(x, z);
      const distRiacho = Math.abs(x - this.centroRiachoX(z));

      let r, g, b;
      if (y > this.nivelAgua + 1.5) {
        // Fundo de cascalho e seixos claros do riacho da serra
        r = 128; g = 126; b = 114;
      } else if (distRiacho < 135) {
        // Margem úmida musgosa
        r = 58; g = 96; b = 46;
      } else if (y < -48) {
        // Encosta alta iluminada da Serra do Mar
        r = 46; g = 104; b = 42;
      } else {
        // Solo rico em serrapilheira da Mata Atlântica
        r = 34; g = 78; b = 34;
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

  criarSegmentoPreCalculado(x1, y1, z1, x2, y2, z2, raio, cor) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const comp = Math.hypot(dx, dy, dz);
    const horiz = Math.hypot(dx, dz);

    return {
      mx: (x1 + x2) * 0.5,
      my: (y1 + y2) * 0.5,
      mz: (z1 + z2) * 0.5,
      yaw: Math.atan2(dx, dz),
      tilt: Math.atan2(horiz, dy),
      comp: comp * 1.12,
      raio,
      cor
    };
  },

  gerarAraucaria() {
    const altura = random(185, 250);
    const raioTronco = random(11, 15);
    const galhos = [];
    const discosCopa = [];

    // Dois andares de galhos curvados para cima em candelabro
    const andares = [
      { yBase: -altura * 0.78, num: 4, alcance: random(48, 62), subida: random(26, 36) },
      { yBase: -altura * 0.92, num: 5, alcance: random(58, 76), subida: random(22, 32) }
    ];

    andares.forEach((andar, idxAndar) => {
      const fase = random(TWO_PI);
      for (let i = 0; i < andar.num; i++) {
        const ang = fase + (i * TWO_PI) / andar.num + random(-0.2, 0.2);
        const mx = Math.cos(ang) * (andar.alcance * 0.55);
        const my = andar.yBase + 4;
        const mz = Math.sin(ang) * (andar.alcance * 0.55);

        const px = Math.cos(ang) * andar.alcance;
        const py = andar.yBase - andar.subida;
        const pz = Math.sin(ang) * andar.alcance;

        galhos.push(
          this.criarSegmentoPreCalculado(0, andar.yBase, 0, mx, my, mz, 3.4, "#5d4037"),
          this.criarSegmentoPreCalculado(mx, my, mz, px, py, pz, 2.8, "#5d4037")
        );

        discosCopa.push({
          x: px,
          y: py - 3,
          z: pz,
          rx: random(24, 34),
          ry: random(7, 10),
          rz: random(24, 34),
          cor: idxAndar === 0 ? "#1b5e20" : "#2e7d32"
        });
      }
    });

    // Disco central no ápice da araucária
    discosCopa.push({
      x: 0,
      y: -altura - 6,
      z: 0,
      rx: 32,
      ry: 9,
      rz: 32,
      cor: "#256d27"
    });

    return { altura, raioTronco, galhos, discosCopa };
  },

  pertoDeAcessoPonte(x, z) {
    return (
      Math.abs(x - this.ponte.x) < this.ponte.meioComprimento + 75 &&
      Math.abs(z - this.ponte.z) < this.ponte.meiaLargura + 65
    );
  },

  popularFlora() {
    const lim = this.limiteMundo - 90;
    let tentativas = 0;

    // 1. Araucárias (Pinheiro-do-Paraná)
    while (this.araucarias.length < 34 && tentativas < 1600) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distRiacho = Math.abs(x - this.centroRiachoX(z));

      if (distRiacho < 132) continue;
      if (Math.hypot(x - 0, z - 380) < 105) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 82)) continue;

      const estrutura = this.gerarAraucaria();
      const y = this.alturaSolo(x, z);

      this.araucarias.push({
        x,
        y,
        z,
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI),
        estrutura
      });

      this.colisores.push({
        x,
        z,
        raio: estrutura.raioTronco + 11
      });
    }

    // 2. Quaresmeiras (floração roxo-violeta característica da Mata Atlântica)
    tentativas = 0;
    while (this.quaresmeiras.length < 34 && tentativas < 1600) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distRiacho = Math.abs(x - this.centroRiachoX(z));

      if (distRiacho < 130) continue;
      if (Math.hypot(x - 0, z - 380) < 100) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 78)) continue;

      const altura = random(125, 175);
      const raioTronco = random(10, 14);
      const raioCopa = random(54, 78);
      const y = this.alturaSolo(x, z);

      // Pétalas roxas caídas no solo compiladas em 1 lote
      for (let p = 0; p < 12; p++) {
        const ang = random(TWO_PI);
        const distP = random(14, 52);
        const px = x + Math.cos(ang) * distP;
        const pz = z + Math.sin(ang) * distP;
        if (Math.abs(px - this.centroRiachoX(pz)) < 118) continue;

        const py = this.alturaSolo(px, pz) - 0.5;
        const r = random(5, 8.5);
        const cor = random(["#7b1fa2", "#9c27b0", "#ab47bc", "#8e24aa"]);

        this.verticesPetalas.push(
          { x: px - r, y: py, z: pz, cor },
          { x: px, y: py, z: pz - r, cor },
          { x: px + r, y: py, z: pz, cor },
          { x: px - r, y: py, z: pz, cor },
          { x: px + r, y: py, z: pz, cor },
          { x: px, y: py, z: pz + r, cor }
        );
      }

      this.quaresmeiras.push({
        x,
        y,
        z,
        altura,
        raioTronco,
        raioCopa,
        corCopa: random(["#6a1b9a", "#7b1fa2", "#8e24aa"]),
        corCopaSec: random(["#9c27b0", "#ab47bc", "#ba68c8"]),
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI)
      });

      this.colisores.push({
        x,
        z,
        raio: raioTronco + 10
      });
    }

    // 3. Palmitos-juçara esbeltos nas áreas mais úmidas próximas ao riacho
    tentativas = 0;
    while (this.palmitos.length < 36 && tentativas < 1400) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distRiacho = Math.abs(x - this.centroRiachoX(z));

      if (distRiacho < 125 || distRiacho > 460) continue;
      if (Math.hypot(x - 0, z - 380) < 95) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 58)) continue;

      const altura = random(115, 165);
      const raioTronco = random(5, 7.5);

      this.palmitos.push({
        x,
        y: this.alturaSolo(x, z),
        z,
        altura,
        raioTronco,
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI)
      });

      this.colisores.push({
        x,
        z,
        raio: raioTronco + 8
      });
    }

    // 4. Pedras musgosas com bromélias vermelhas/laranjas
    for (let i = 0; i < 22; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distRiacho = Math.abs(x - this.centroRiachoX(z));

      if (distRiacho < 110 || Math.hypot(x - 0, z - 380) < 90) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 55)) continue;

      const raio = random(18, 30);
      this.pedras.push({
        x,
        y: this.alturaSolo(x, z),
        z,
        raio,
        rotY: random(TWO_PI),
        temBromelia: random() < 0.7,
        corBromelia: random(["#e53935", "#fb8c00", "#d81b60"])
      });

      this.colisores.push({
        x,
        z,
        raio: raio * 0.85
      });
    }

    // 5. Samambaias e folhagens de sub-bosque compiladas em 1 lote (1 draw call)
    const coresSubBosque = ["#2e7d32", "#388e3c", "#43a047", "#558b2f"];
    for (let i = 0; i < 180; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      if (Math.abs(x - this.centroRiachoX(z)) < 116) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;

      const y = this.alturaSolo(x, z);
      const h = random(16, 28);
      const cor = coresSubBosque[i % coresSubBosque.length];

      for (let b = 0; b < 3; b++) {
        const ang = (b * TWO_PI) / 3 + i * 0.37;
        const dx = Math.cos(ang) * 4.5;
        const dz = Math.sin(ang) * 4.5;
        const tipX = Math.cos(ang) * 10;
        const tipZ = Math.sin(ang) * 10;

        this.verticesVegetacaoRasteira.push(
          { x: x - dx, y: y + 1, z: z - dz, cor },
          { x: x + dx, y: y + 1, z: z + dz, cor },
          { x: x + tipX, y: y - h, z: z + tipZ, cor }
        );
      }
    }
  },

  popularRiacho() {
    // Cardumes de lambaris nadando no riacho cristalino da serra
    const paletas = [
      { corpo: "#cfd8dc", barbatana: "#ef5350" },
      { corpo: "#90caf9", barbatana: "#ffb300" },
      { corpo: "#b0bec5", barbatana: "#ff7043" }
    ];

    for (let c = 0; c < 3; c++) {
      const membros = [];
      for (let p = 0; p < 7; p++) {
        membros.push({
          offX: random(-20, 20),
          offY: random(8, 15),
          offZ: random(-26, 26),
          tamanho: random(6, 9),
          fase: random(TWO_PI)
        });
      }

      this.cardumes.push({
        z: -750 + c * 620,
        direcao: c % 2 === 0 ? 1 : -1,
        deslocX: random(-32, 32),
        velocidade: random(1.1, 1.6),
        paleta: paletas[c % paletas.length],
        membros
      });
    }
  },

  popularFauna() {
    // 1. Micos-leões-dourados explorando as clareiras da Mata Atlântica
    const rotasMicos = [
      { centroX: -180, centroZ: 190, raioX: 135, raioZ: 145, vel: 0.0068 },
      { centroX: 340, centroZ: 90, raioX: 140, raioZ: 150, vel: -0.0062 },
      { centroX: -240, centroZ: -260, raioX: 145, raioZ: 135, vel: 0.0065 }
    ];

    for (const r of rotasMicos) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.micosLeoes.push({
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

    // 2. Tucanos sobrevoando o dossel e o riacho
    const tiposTucano = [
      { bico: "#ff8f00", pontaBico: "#1c1917", peito: "#fffde7", papo: "#ff6f00" }, // Tucano-toco
      { bico: "#43a047", pontaBico: "#fdd835", peito: "#fdd835", papo: "#e53935" }  // Tucano-de-bico-verde
    ];

    for (let i = 0; i < 8; i++) {
      this.tucanos.push({
        centroX: random(-280, 280),
        centroZ: random(-320, 320),
        raioOrbitaX: random(230, 420),
        raioOrbitaZ: random(210, 390),
        altura: random(-215, -155),
        angulo: (i * TWO_PI) / 8,
        velocidade: random(0.0075, 0.012) * (i % 2 === 0 ? 1 : -1),
        faseAsa: random(TWO_PI),
        estilo: tiposTucano[i % 2]
      });
    }
  },

  // ==========================================
  // COLISÃO FÍSICA (JOGADOR, PONTE E ANIMAIS)
  // ==========================================
  resolverColisoes(pos, raioJogador = 34) {
    for (let iter = 0; iter < 3; iter++) {
      // 1. Árvores, palmitos e pedras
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

      // 2. Micos-leões-dourados
      for (const mico of this.micosLeoes) {
        const dx = pos.x - mico.x;
        const dz = pos.z - mico.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 24;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          pos.x += (dx / dist) * (minDist - dist);
          pos.z += (dz / dist) * (minDist - dist);
        }
      }
    }

    // 3. Impede entrar na água profunda (exceto ao atravessar sobre a ponte)
    if (!this.estaSobrePonte(pos.x, pos.z)) {
      const hChao = this.alturaSolo(pos.x, pos.z);
      if (hChao > this.nivelAgua + 2) {
        const centroX = this.centroRiachoX(pos.z);
        const lado = pos.x >= centroX ? 1 : -1;
        const profundidadeExtra = hChao - (this.nivelAgua + 2);
        pos.x += lado * Math.min(14, profundidadeExtra * 1.4);
      }
    }

    // 4. Guarda-corpos laterais da ponte
    const dxPonte = Math.abs(pos.x - this.ponte.x);
    const dzPonte = pos.z - this.ponte.z;
    if (dxPonte < this.ponte.meioComprimento - 8) {
      const limiteInternoZ = this.ponte.meiaLargura - 14;
      const limiteExternoZ = this.ponte.meiaLargura + raioJogador;

      if (Math.abs(dzPonte) <= this.ponte.meiaLargura) {
        if (dzPonte > limiteInternoZ) pos.z = this.ponte.z + limiteInternoZ;
        if (dzPonte < -limiteInternoZ) pos.z = this.ponte.z - limiteInternoZ;
      } else if (Math.abs(dzPonte) < limiteExternoZ) {
        const sinal = dzPonte >= 0 ? 1 : -1;
        pos.z = this.ponte.z + sinal * limiteExternoZ;
      }
    }
  },

  atualizarMovimentoMico(mico, t) {
    const raioMico = 20;
    const velocidadeMax = 1.65;

    const alvoX = mico.centroX + Math.cos(mico.angulo) * mico.raioX;
    const alvoZ = mico.centroZ + Math.sin(mico.angulo) * mico.raioZ;
    let dirX = alvoX - mico.x;
    let dirZ = alvoZ - mico.z;
    const distAlvo = Math.hypot(dirX, dirZ) || 1;

    mico.angulo += distAlvo < 70 ? mico.vel * 2.4 : mico.vel * 0.45;
    dirX /= distAlvo;
    dirZ /= distAlvo;

    let desvioX = 0;
    let desvioZ = 0;
    let pertoObstaculo = false;

    for (const obs of this.colisores) {
      const dx = mico.x - obs.x;
      const dz = mico.z - obs.z;
      const distSq = dx * dx + dz * dz;
      const margem = obs.raio + raioMico + 48;

      if (distSq < margem * margem) {
        const d = Math.sqrt(distSq) || 0.001;
        pertoObstaculo = true;
        const forca = Math.pow((margem - d) / margem, 1.5);
        const tangX = (-dz / d) * mico.ladoDesvio;
        const tangZ = (dx / d) * mico.ladoDesvio;
        desvioX += ((dx / d) * 1.1 + tangX * 1.6) * forca;
        desvioZ += ((dz / d) * 1.1 + tangZ * 1.6) * forca;
      }
    }

    if (!pertoObstaculo && Math.sin(t * 0.4 + mico.fasePasso) > 0.96) {
      mico.ladoDesvio *= -1;
    }

    // Mantém os micos-leões fora do riacho
    const cxRiacho = this.centroRiachoX(mico.z);
    const distRiacho = Math.abs(mico.x - cxRiacho);
    if (distRiacho < 135) {
      const lado = mico.x >= cxRiacho ? 1 : -1;
      desvioX += lado * ((135 - distRiacho) / 25);
    }

    let desejadoX = dirX + desvioX;
    let desejadoZ = dirZ + desvioZ;
    const mag = Math.hypot(desejadoX, desejadoZ) || 1;
    desejadoX = (desejadoX / mag) * velocidadeMax;
    desejadoZ = (desejadoZ / mag) * velocidadeMax;

    mico.vx += (desejadoX - mico.vx) * 0.08;
    mico.vz += (desejadoZ - mico.vz) * 0.08;

    mico.x += mico.vx;
    mico.z += mico.vz;

    for (let iter = 0; iter < 2; iter++) {
      for (const obs of this.colisores) {
        const dx = mico.x - obs.x;
        const dz = mico.z - obs.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioMico + obs.raio;
        if (distSq < minDist * minDist) {
          const d = Math.sqrt(distSq) || 0.001;
          mico.x += (dx / d) * (minDist - d);
          mico.z += (dz / d) * (minDist - d);
        }
      }
    }

    if (Math.hypot(mico.vx, mico.vz) > 0.12) {
      const angVel = Math.atan2(mico.vx, mico.vz);
      const diff = Math.atan2(
        Math.sin(angVel - mico.rotY),
        Math.cos(angVel - mico.rotY)
      );
      mico.rotY += diff * 0.08;
    }

    mico.y = this.alturaSolo(mico.x, mico.z);
  },

  // ==========================================
  // RENDERIZAÇÃO OTIMIZADA DA CENA 3D (NO STROKE)
  // ==========================================
  desenhar() {
    const t = millis() * 0.001;

    noStroke();
    background("#7cc6d6");

    ambientLight(132, 146, 134);
    directionalLight(255, 246, 224, 0.45, 1, -0.35);

    // 1. Relevo da Serra do Mar e calha do riacho
    this.desenharTerreno();

    // 2. Sub-bosque, pétalas roxas de quaresmeira e pedras com bromélias
    this.desenharElementosSolo();

    // 3. Ponte de madeira sobre o riacho
    this.desenharPonte();

    // 4. Cardumes submersos (antes da água transparente)
    this.atualizarEDesenharCardumes(t);

    // 5. Flora: Araucárias, Quaresmeiras e Palmitos-juçara
    this.desenharFlora(t);

    // 6. Fauna: Micos-leões-dourados e Tucanos
    this.atualizarEDesenharMicosLeoes(t);
    this.atualizarEDesenharTucanos(t);

    // 7. Riacho cristalino semitransparente
    this.desenharRiachoTransparente(t);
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

    for (const p of this.pedras) {
      push();
      translate(p.x, p.y - p.raio * 0.3, p.z);
      rotateY(p.rotY);
      fill("#607d8b");
      ellipsoid(p.raio, p.raio * 0.58, p.raio * 0.84, 8, 6);

      // Bromélia colorida sobre a pedra musgosa
      if (p.temBromelia) {
        translate(0, -p.raio * 0.52, 0);
        fill("#2e7d32");
        for (let f = 0; f < 5; f++) {
          push();
          rotateY((f * TWO_PI) / 5);
          rotateZ(0.65);
          translate(0, -5, 0);
          box(2.2, 10, 1.2);
          pop();
        }
        translate(0, -3, 0);
        fill(p.corBromelia);
        cone(3.2, 8, 5);
      }
      pop();
    }
  },

  desenharPonte() {
    noStroke();
    const { x: cx, z: cz, meioComprimento: meioC, meiaLargura: meioL } = this.ponte;
    const totalTabuas = 28;
    const larguraPiso = meioL * 1.85;

    // 1. Estacas de sustentação
    for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const px = cx + u * meioC;
      const pyTopo = this.alturaPonte(px) + 2;
      const altEstaca = 34 - pyTopo;

      for (const lado of [-1, 1]) {
        push();
        translate(px, pyTopo + altEstaca * 0.5, cz + lado * (meioL - 6));
        fill("#3e2723");
        cylinder(4.2, altEstaca, 6, 1);
        pop();
      }
    }

    // 2. Tábuas do piso em arco
    const tonsMadeira = ["#6d4c41", "#5d4037", "#795548"];
    for (let i = 0; i < totalTabuas; i++) {
      const t = (i + 0.5) / totalTabuas;
      const px = cx - meioC + t * (meioC * 2);
      const py = this.alturaPonte(px);
      const pyAnt = this.alturaPonte(px - 4);
      const pyProx = this.alturaPonte(px + 4);
      const inc = Math.atan2(pyProx - pyAnt, 8);

      push();
      translate(px, py + 1.4, cz);
      rotateZ(inc);
      fill(tonsMadeira[i % tonsMadeira.length]);
      box(9.8, 3, larguraPiso);
      pop();
    }

    // 3. Postes e corrimãos laterais
    const numPostes = 7;
    const posPostes = [];
    for (let i = 0; i < numPostes; i++) {
      const px = cx - meioC + (i / (numPostes - 1)) * (meioC * 2);
      posPostes.push({ x: px, y: this.alturaPonte(px) });
    }

    for (const lado of [-1, 1]) {
      const pz = cz + lado * (meioL - 4);

      for (const p of posPostes) {
        push();
        translate(p.x, p.y - 13, pz);
        fill("#4e342e");
        box(4, 28, 4);
        pop();
      }

      for (let i = 0; i < posPostes.length - 1; i++) {
        const p1 = posPostes[i];
        const p2 = posPostes[i + 1];
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5;
        const distSeg = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const angSeg = Math.atan2(p2.y - p1.y, p2.x - p1.x);

        push();
        translate(mx, my - 25, pz);
        rotateZ(angSeg);
        fill("#6d4c41");
        box(distSeg + 2, 3.2, 3.5);
        pop();
      }
    }
  },

  desenharFlora(t) {
    noStroke();

    // 1. Araucárias
    for (const a of this.araucarias) {
      const est = a.estrutura;
      const balanco = Math.sin(t * 1.4 + a.faseVento) * 0.018;

      push();
      translate(a.x, a.y + 4, a.z);
      rotateY(a.rotY);
      rotateZ(balanco);

      // Tronco colunar alto
      push();
      translate(0, -est.altura * 0.5, 0);
      fill("#4e342e");
      cylinder(est.raioTronco, est.altura, 7, 1);
      pop();

      // Galhos curvos em candelabro
      for (let i = 0; i < est.galhos.length; i++) {
        const g = est.galhos[i];
        push();
        translate(g.mx, g.my, g.mz);
        rotateY(g.yaw);
        rotateX(g.tilt);
        fill(g.cor);
        cylinder(g.raio, g.comp, 5, 1);
        pop();
      }

      // Discos horizontais de folhagem
      for (let i = 0; i < est.discosCopa.length; i++) {
        const d = est.discosCopa[i];
        push();
        translate(d.x, d.y, d.z);
        fill(d.cor);
        ellipsoid(d.rx, d.ry, d.rz, 7, 4);
        pop();
      }

      pop();
    }

    // 2. Quaresmeiras (copa roxo-violeta)
    for (const q of this.quaresmeiras) {
      const balanco = Math.sin(t * 1.6 + q.faseVento) * 0.024;

      push();
      translate(q.x, q.y + 4, q.z);
      rotateY(q.rotY);

      push();
      translate(0, -q.altura * 0.5, 0);
      fill("#5d4037");
      cylinder(q.raioTronco, q.altura, 7, 1);
      pop();

      translate(0, -q.altura, 0);
      rotateZ(balanco);
      fill(q.corCopa);
      ellipsoid(q.raioCopa, q.raioCopa * 0.65, q.raioCopa * 0.92, 8, 6);

      translate(q.raioCopa * 0.22, -q.raioCopa * 0.28, -q.raioCopa * 0.12);
      fill(q.corCopaSec);
      ellipsoid(q.raioCopa * 0.65, q.raioCopa * 0.45, q.raioCopa * 0.62, 7, 5);
      pop();
    }

    // 3. Palmitos-juçara (tronco esbelto + palmito vermelho no topo + folhas penadas)
    for (const p of this.palmitos) {
      const vento = Math.sin(t * 1.9 + p.faseVento) * 0.035;

      push();
      translate(p.x, p.y + 3, p.z);
      rotateY(p.rotY);
      rotateZ(vento);

      push();
      translate(0, -p.altura * 0.5, 0);
      fill("#6d4c41");
      cylinder(p.raioTronco, p.altura, 6, 1);
      pop();

      // Palmito avermelhado característico do Euterpe edulis
      translate(0, -p.altura, 0);
      fill("#b71c1c");
      cylinder(p.raioTronco * 1.05, 16, 6, 1);

      translate(0, -8, 0);
      fill("#2e7d32");
      for (let f = 0; f < 6; f++) {
        push();
        rotateY((f * TWO_PI) / 6);
        rotateZ(0.85 + Math.sin(t * 2.8 + p.faseVento + f) * 0.07);
        translate(0, -24, 0);
        ellipsoid(7, 28, 3, 5, 4);
        pop();
      }
      pop();
    }
  },

  atualizarEDesenharCardumes(t) {
    noStroke();
    for (const cardume of this.cardumes) {
      cardume.z += cardume.velocidade * cardume.direcao;
      if (cardume.z > 1100) cardume.z = -1100;
      if (cardume.z < -1100) cardume.z = 1100;

      const baseX = this.centroRiachoX(cardume.z) + cardume.deslocX;
      const proxZ = cardume.z + cardume.direcao * 12;
      const proxX = this.centroRiachoX(proxZ) + cardume.deslocX;
      const rotY = Math.atan2(proxX - baseX, proxZ - cardume.z);

      for (const p of cardume.membros) {
        const px = baseX + p.offX + Math.sin(t * 2.2 + p.fase) * 4;
        const pz = cardume.z + p.offZ;
        const py = this.nivelAgua + p.offY;

        push();
        translate(px, py, pz);
        rotateY(rotY);

        fill(cardume.paleta.corpo);
        ellipsoid(p.tamanho * 0.34, p.tamanho * 0.46, p.tamanho, 6, 4);

        translate(0, 0, -p.tamanho * 0.9);
        rotateY(Math.sin(t * 11 + p.fase) * 0.35);
        fill(cardume.paleta.barbatana);
        cone(p.tamanho * 0.34, p.tamanho * 0.6, 5);
        pop();
      }
    }
  },

  atualizarEDesenharMicosLeoes(t) {
    noStroke();
    for (const mico of this.micosLeoes) {
      this.atualizarMovimentoMico(mico, t);

      const ciclo = t * 9.5 + mico.fasePasso;
      const salto = Math.abs(Math.sin(ciclo)) * 2.2;

      push();
      translate(mico.x, mico.y - 14 - salto, mico.z);
      rotateY(mico.rotY);

      // Tronco ágil de pelagem dourado-alaranjada
      fill("#f57c00");
      ellipsoid(6.5, 6.2, 13.5, 8, 6);

      // Juba volumosa característica do mico-leão-dourado
      push();
      translate(0, -4.5, 11);
      fill("#ff9800");
      sphere(7.6, 8, 6);

      // Face escura emoldurada pela juba
      translate(0, 0.5, 5.2);
      fill("#3e2723");
      ellipsoid(3.8, 3.6, 3.2, 6, 5);

      // Focinho claro
      translate(0, 1.1, 2.2);
      fill("#8d6e63");
      sphere(1.6, 5, 4);
      pop();

      // Cauda longa e arqueada
      push();
      translate(0, -2, -12);
      rotateY(Math.sin(t * 5 + mico.fasePasso) * 0.4);
      rotateX(HALF_PI - 0.45);
      translate(0, -13, 0);
      fill("#ef6c00");
      cylinder(1.5, 26, 5, 1);
      pop();

      // 4 patas ágeis
      const patas = [
        { x: -4.2, z: 7.5, fase: 0 },
        { x: 4.2, z: 7.5, fase: PI },
        { x: -4.2, z: -7.5, fase: PI },
        { x: 4.2, z: -7.5, fase: 0 }
      ];
      fill("#e65100");
      for (const p of patas) {
        push();
        translate(p.x, 3, p.z);
        rotateX(Math.sin(ciclo + p.fase) * 0.58);
        translate(0, 5.5, 0);
        cylinder(1.8, 11, 5, 1);
        pop();
      }

      pop();
    }
  },

  atualizarEDesenharTucanos(t) {
    noStroke();
    for (const tuc of this.tucanos) {
      tuc.angulo += tuc.velocidade;

      const x = tuc.centroX + Math.cos(tuc.angulo) * tuc.raioOrbitaX;
      const z = tuc.centroZ + Math.sin(tuc.angulo) * tuc.raioOrbitaZ;
      const y = tuc.altura + Math.sin(t * 2.1 + tuc.faseAsa) * 9;

      const proxX = tuc.centroX + Math.cos(tuc.angulo + tuc.velocidade) * tuc.raioOrbitaX;
      const proxZ = tuc.centroZ + Math.sin(tuc.angulo + tuc.velocidade) * tuc.raioOrbitaZ;
      const rotY = Math.atan2(proxX - x, proxZ - z);
      const batidaAsa = Math.sin(t * 9.5 + tuc.faseAsa) * 0.65;

      push();
      translate(x, y, z);
      rotateY(rotY);
      rotateZ(tuc.velocidade > 0 ? -0.22 : 0.22);

      // Corpo preto lustroso
      fill("#18181b");
      ellipsoid(5.2, 5.0, 12.5, 7, 5);

      // Peito amarelo/branco com borda vermelha/laranja
      push();
      translate(0, 1.2, 6.5);
      fill(tuc.estilo.peito);
      ellipsoid(4.6, 4.2, 6.5, 6, 5);
      translate(0, 1.8, -3.5);
      fill(tuc.estilo.papo);
      ellipsoid(4.7, 2.2, 3.2, 6, 4);
      pop();

      // Cabeça e o grande bico colorido característico do tucano
      push();
      translate(0, -2.5, 11);
      fill("#18181b");
      sphere(4.4, 6, 5);

      // Bico longo e leve
      translate(0, 0.5, 9.5);
      fill(tuc.estilo.bico);
      ellipsoid(2.6, 3.4, 9.5, 6, 5);

      // Ponta escura/colorida do bico
      translate(0, 0.2, 7.5);
      fill(tuc.estilo.pontaBico);
      sphere(2.2, 5, 4);
      pop();

      // Cauda preta
      push();
      translate(0, -1, -17);
      rotateX(HALF_PI);
      fill("#18181b");
      cone(2.8, 16, 5);
      pop();

      // Asas pretas batendo
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 4, -1.8, 1.5);
        rotateZ(lado * batidaAsa);
        translate(lado * 13, 0, -1.5);
        fill("#27272a");
        box(24, 1.2, 10);
        pop();
      }

      pop();
    }
  },

  desenharRiachoTransparente(t) {
    noStroke();
    const lim = this.limiteMundo;
    const passoZ = 75;
    const larguraMeia = 118;
    const fatiasX = 6;

    for (let z = -lim; z < lim; z += passoZ) {
      const cx1 = this.centroRiachoX(z);
      const cx2 = this.centroRiachoX(z + passoZ);

      beginShape(TRIANGLE_STRIP);
      for (let i = 0; i <= fatiasX; i++) {
        const u = (i / fatiasX) * 2 - 1;
        const x1 = cx1 + u * larguraMeia;
        const x2 = cx2 + u * larguraMeia;

        const onda1 = Math.sin(z * 0.03 - t * 3.0 + u * 2.2) * 1.1;
        const onda2 = Math.sin((z + passoZ) * 0.03 - t * 3.0 + u * 2.2) * 1.1;

        const alfa = 110 + (1 - Math.abs(u)) * 45;
        fill(24, 152, 168, alfa);
        vertex(x1, this.nivelAgua + onda1, z);
        vertex(x2, this.nivelAgua + onda2, z + passoZ);
      }
      endShape();
    }
  }
};