const CenaPampa = {
  ombus: [],
  corticeiras: [],
  pedras: [],
  colisores: [],
  cardumes: [],
  emas: [],
  graxains: [],
  queroQueros: [],

  // Buffers pré-compilados para renderização em lote (1 draw call cada)
  verticesTerreno: [],
  verticesCapimCampo: [],
  verticesMacela: [],

  limiteMundo: 1200,
  nivelAgua: 4,

  ponte: {
    x: 160,
    z: 160,
    meioComprimento: 135,
    meiaLargura: 36,
    alturaArco: 15,
    yEsq: -11,
    yDir: -13
  },

  // Traçado sinuoso do arroio ao longo do eixo Z
  centroArroioX(z) {
    return Math.sin(z * 0.0025) * 180 + 90;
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

  // Relevo esculpido do Pampa: coxilhas (colinas suaves) e calha do arroio
  alturaSolo(x, z) {
    const distArroio = Math.abs(x - this.centroArroioX(z));

    if (distArroio < 95) {
      const t = distArroio / 95;
      const perfil = Math.cos(t * HALF_PI);
      return 18 * perfil - 1.5 * (1 - perfil);
    }

    const fatorMargem = Math.min(1, (distArroio - 95) / 180);

    const coxilhaNoroeste = -58 * Math.exp(-((x + 480) ** 2 + (z + 420) ** 2) / 190000);
    const coxilhaNordeste = -64 * Math.exp(-((x - 560) ** 2 + (z + 360) ** 2) / 210000);
    const coxilhaSudoeste = -52 * Math.exp(-((x + 520) ** 2 + (z - 450) ** 2) / 185000);
    const coxilhaSudeste = -60 * Math.exp(-((x - 540) ** 2 + (z - 420) ** 2) / 195000);
    const coxilhaCentral = -38 * Math.exp(-((x + 260) ** 2 + (z - 40) ** 2) / 130000);
    const ondulacao =
      -14 * (Math.sin(x * 0.0042) * Math.cos(z * 0.0042) + 1) * 0.5;

    return (
      (coxilhaNoroeste +
        coxilhaNordeste +
        coxilhaSudoeste +
        coxilhaSudeste +
        coxilhaCentral +
        ondulacao) *
      fatorMargem
    );
  },

  alturaTerreno(x, z) {
    const solo = this.alturaSolo(x, z);
    if (this.estaSobrePonte(x, z)) {
      return Math.min(solo, this.alturaPonte(x));
    }
    return solo;
  },

  iniciar() {
    this.ponte.x = this.centroArroioX(this.ponte.z);
    this.ponte.yEsq = this.alturaSolo(this.ponte.x - this.ponte.meioComprimento, this.ponte.z);
    this.ponte.yDir = this.alturaSolo(this.ponte.x + this.ponte.meioComprimento, this.ponte.z);

    this.ombus = [];
    this.corticeiras = [];
    this.pedras = [];
    this.colisores = [];
    this.cardumes = [];
    this.emas = [];
    this.graxains = [];
    this.queroQueros = [];
    this.verticesTerreno = [];
    this.verticesCapimCampo = [];
    this.verticesMacela = [];

    this.construirMalhaTerreno();
    this.popularFlora();
    this.popularArroio();
    this.popularFauna();
  },

  construirMalhaTerreno() {
    const lim = this.limiteMundo;
    const passo = 60;
    const verts = [];

    const criarVertice = (x, z) => {
      const y = this.alturaSolo(x, z);
      const distArroio = Math.abs(x - this.centroArroioX(z));

      let r, g, b;
      if (y > this.nivelAgua + 1.5) {
        // Fundo arenoso e pedregoso do arroio
        r = 168; g = 152; b = 120;
      } else if (distArroio < 118) {
        // Margem úmida verde-escura
        r = 72; g = 122; b = 54;
      } else if (y < -36) {
        // Topo iluminado das coxilhas com gramíneas douradas
        r = 136; g = 172; b = 68;
      } else {
        // Tapete verde-campestre típico do Pampa
        const manchaCampo = Math.sin(x * 0.0045) * Math.cos(z * 0.0045);
        if (manchaCampo > 0.35) {
          r = 118; g = 162; b = 62;
        } else {
          r = 96; g = 148; b = 56;
        }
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

  pertoDeAcessoPonte(x, z) {
    return (
      Math.abs(x - this.ponte.x) < this.ponte.meioComprimento + 75 &&
      Math.abs(z - this.ponte.z) < this.ponte.meiaLargura + 65
    );
  },

  popularFlora() {
    const lim = this.limiteMundo - 100;
    let tentativas = 0;

    // 1. Ombus (árvores emblemáticas isoladas nas coxilhas abertas)
    while (this.ombus.length < 18 && tentativas < 1400) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distArroio = Math.abs(x - this.centroArroioX(z));

      if (distArroio < 165) continue;
      if (Math.hypot(x - 0, z - 380) < 120) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;
      // Grande espaçamento para preservar o horizonte aberto característico do Pampa
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 185)) continue;

      const altura = random(115, 150);
      const raioBase = random(20, 28);
      const raioCopa = random(78, 108);

      this.ombus.push({
        x,
        y: this.alturaSolo(x, z),
        z,
        altura,
        raioBase,
        raioCopa,
        corCopa: random(["#2e7d32", "#388e3c", "#256d27"]),
        corCopaSec: random(["#43a047", "#4caf50", "#388e3c"]),
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI)
      });

      this.colisores.push({
        x,
        z,
        raio: raioBase + 12
      });
    }

    // 2. Corticeiras-do-banhado (próximas às margens do arroio, com flores vermelhas)
    tentativas = 0;
    while (this.corticeiras.length < 22 && tentativas < 1500) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distArroio = Math.abs(x - this.centroArroioX(z));

      if (distArroio < 108 || distArroio > 240) continue;
      if (Math.hypot(x - 0, z - 380) < 105) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 95)) continue;

      const altura = random(95, 130);
      const raioTronco = random(9, 13);
      const raioCopa = random(46, 66);

      // Cachos de flores vermelho-carmim da corticeira
      const flores = [];
      for (let f = 0; f < 10; f++) {
        const ang = (f * TWO_PI) / 10 + random(-0.2, 0.2);
        const distF = raioCopa * random(0.45, 0.88);
        flores.push({
          x: Math.cos(ang) * distF,
          y: -altura + random(-14, 10),
          z: Math.sin(ang) * distF,
          r: random(6, 10),
          cor: random(["#c62828", "#d32f2f", "#e53935"])
        });
      }

      this.corticeiras.push({
        x,
        y: this.alturaSolo(x, z),
        z,
        altura,
        raioTronco,
        raioCopa,
        flores,
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI)
      });

      this.colisores.push({
        x,
        z,
        raio: raioTronco + 10
      });
    }

    // 3. Pequenos afloramentos rochosos no campo
    for (let i = 0; i < 14; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distArroio = Math.abs(x - this.centroArroioX(z));
      if (distArroio < 105 || Math.hypot(x - 0, z - 380) < 95) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 70)) continue;

      const raio = random(16, 26);
      this.pedras.push({
        x,
        y: this.alturaSolo(x, z),
        z,
        raio,
        rotY: random(TWO_PI)
      });
      this.colisores.push({ x, z, raio: raio * 0.85 });
    }

    // 4. Tapete denso de capim-forquilha e flechilha compilado em 1 lote (1 draw call)
    const coresCapim = ["#7cb342", "#8bc34a", "#9ccc65", "#afb42b", "#689f38"];
    for (let i = 0; i < 280; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      if (Math.abs(x - this.centroArroioX(z)) < 98) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;

      const y = this.alturaSolo(x, z);
      const h = random(14, 24);
      const cor = coresCapim[i % coresCapim.length];

      for (let b = 0; b < 3; b++) {
        const ang = (b * TWO_PI) / 3 + i * 0.31;
        const dx = Math.cos(ang) * 4.5;
        const dz = Math.sin(ang) * 4.5;
        const tipX = Math.cos(ang) * 10;
        const tipZ = Math.sin(ang) * 10;

        this.verticesCapimCampo.push(
          { x: x - dx, y: y + 1, z: z - dz, cor },
          { x: x + dx, y: y + 1, z: z + dz, cor },
          { x: x + tipX, y: y - h, z: z + tipZ, cor }
        );
      }
    }

    // 5. Touceiras de flores amarelas de Macela compiladas em 1 lote (1 draw call)
    const coresMacela = ["#fdd835", "#fbc02d", "#ffee58"];
    for (let i = 0; i < 95; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      if (Math.abs(x - this.centroArroioX(z)) < 105) continue;
      if (this.pertoDeAcessoPonte(x, z)) continue;

      const y = this.alturaSolo(x, z) - 4;
      const r = random(3.5, 5.5);
      const cor = coresMacela[i % coresMacela.length];

      this.verticesMacela.push(
        { x: x - r, y, z, cor },
        { x, y: y - r * 0.8, z: z - r, cor },
        { x: x + r, y, z, cor },
        { x: x - r, y, z, cor },
        { x: x + r, y, z, cor },
        { x, y: y - r * 0.8, z: z + r, cor }
      );
    }
  },

  popularArroio() {
    const paletas = [
      { corpo: "#cfd8dc", barbatana: "#ef5350" },
      { corpo: "#ffe082", barbatana: "#fb8c00" }
    ];

    for (let c = 0; c < 2; c++) {
      const membros = [];
      for (let p = 0; p < 6; p++) {
        membros.push({
          offX: random(-16, 16),
          offY: random(6, 12),
          offZ: random(-22, 22),
          tamanho: random(6, 8.5),
          fase: random(TWO_PI)
        });
      }

      this.cardumes.push({
        z: -600 + c * 750,
        direcao: c % 2 === 0 ? 1 : -1,
        deslocX: random(-24, 24),
        velocidade: random(1.0, 1.4),
        paleta: paletas[c % paletas.length],
        membros
      });
    }
  },

  popularFauna() {
    // 1. Emas caminhando pelas coxilhas abertas
    const rotasEmas = [
      { centroX: -260, centroZ: 180, raioX: 165, raioZ: 155, vel: 0.0052 },
      { centroX: -340, centroZ: -220, raioX: 180, raioZ: 165, vel: -0.0048 },
      { centroX: 460, centroZ: -140, raioX: 170, raioZ: 160, vel: 0.005 }
    ];

    for (const r of rotasEmas) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.emas.push({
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

    // 2. Graxains-do-campo patrulhando os campos sulinos
    const rotasGraxains = [
      { centroX: -190, centroZ: 340, raioX: 150, raioZ: 130, vel: -0.0062 },
      { centroX: 450, centroZ: 290, raioX: 160, raioZ: 145, vel: 0.0058 }
    ];

    for (const r of rotasGraxains) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.graxains.push({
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

    // 3. Quero-queros sobrevoando as coxilhas
    for (let i = 0; i < 8; i++) {
      this.queroQueros.push({
        centroX: random(-320, 320),
        centroZ: random(-320, 320),
        raioOrbitaX: random(250, 440),
        raioOrbitaZ: random(230, 410),
        altura: random(-185, -135),
        angulo: (i * TWO_PI) / 8,
        velocidade: random(0.0085, 0.013) * (i % 2 === 0 ? 1 : -1),
        faseAsa: random(TWO_PI)
      });
    }
  },

  // ==========================================
  // COLISÃO FÍSICA (JOGADOR, PONTE E ANIMAIS)
  // ==========================================
  resolverColisoes(pos, raioJogador = 34) {
    for (let iter = 0; iter < 3; iter++) {
      // 1. Árvores e pedras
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

      // 2. Emas e graxains-do-campo
      for (const ema of this.emas) {
        const dx = pos.x - ema.x;
        const dz = pos.z - ema.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 28;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          pos.x += (dx / dist) * (minDist - dist);
          pos.z += (dz / dist) * (minDist - dist);
        }
      }

      for (const grx of this.graxains) {
        const dx = pos.x - grx.x;
        const dz = pos.z - grx.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 24;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          pos.x += (dx / dist) * (minDist - dist);
          pos.z += (dz / dist) * (minDist - dist);
        }
      }
    }

    // 3. Impede entrar na água profunda do arroio (exceto sobre a ponte)
    if (!this.estaSobrePonte(pos.x, pos.z)) {
      const hChao = this.alturaSolo(pos.x, pos.z);
      if (hChao > this.nivelAgua + 2) {
        const centroX = this.centroArroioX(pos.z);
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

  atualizarMovimentoAnimal(animal, t, raioAnimal, velocidadeMax) {
    const alvoX = animal.centroX + Math.cos(animal.angulo) * animal.raioX;
    const alvoZ = animal.centroZ + Math.sin(animal.angulo) * animal.raioZ;
    let dirX = alvoX - animal.x;
    let dirZ = alvoZ - animal.z;
    const distAlvo = Math.hypot(dirX, dirZ) || 1;

    animal.angulo += distAlvo < 75 ? animal.vel * 2.4 : animal.vel * 0.45;
    dirX /= distAlvo;
    dirZ /= distAlvo;

    let desvioX = 0;
    let desvioZ = 0;
    let pertoObstaculo = false;

    for (const obs of this.colisores) {
      const dx = animal.x - obs.x;
      const dz = animal.z - obs.z;
      const distSq = dx * dx + dz * dz;
      const margem = obs.raio + raioAnimal + 52;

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

    if (!pertoObstaculo && Math.sin(t * 0.4 + animal.fasePasso) > 0.96) {
      animal.ladoDesvio *= -1;
    }

    // Mantém os animais terrestres fora do arroio
    const cxArroio = this.centroArroioX(animal.z);
    const distArroio = Math.abs(animal.x - cxArroio);
    if (distArroio < 115) {
      const lado = animal.x >= cxArroio ? 1 : -1;
      desvioX += lado * ((115 - distArroio) / 22);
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

    if (Math.hypot(animal.vx, animal.vz) > 0.12) {
      const angVel = Math.atan2(animal.vx, animal.vz);
      const diff = Math.atan2(
        Math.sin(angVel - animal.rotY),
        Math.cos(angVel - animal.rotY)
      );
      animal.rotY += diff * 0.08;
    }

    animal.y = this.alturaSolo(animal.x, animal.z);
  },

  // ==========================================
  // RENDERIZAÇÃO OTIMIZADA DA CENA 3D (NO STROKE)
  // ==========================================
  desenhar() {
    const t = millis() * 0.001;

    noStroke();
    background("#8ecae6");

    ambientLight(148, 152, 138);
    directionalLight(255, 246, 214, 0.5, 1, -0.35);

    // 1. Coxilhas e calha do arroio
    this.desenharTerreno();

    // 2. Capim nativo, macelas e pedras
    this.desenharElementosSolo();

    // 3. Ponte de madeira sobre o arroio
    this.desenharPonte();

    // 4. Cardumes submersos (antes da água transparente)
    this.atualizarEDesenharCardumes(t);

    // 5. Flora: Ombus e Corticeiras-do-banhado
    this.desenharFlora(t);

    // 6. Fauna: Emas, Graxains-do-campo e Quero-queros
    this.atualizarEDesenharEmas(t);
    this.atualizarEDesenharGraxains(t);
    this.atualizarEDesenharQueroQueros(t);

    // 7. Arroio semitransparente
    this.desenharArroioTransparente(t);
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

    if (this.verticesCapimCampo.length > 0) {
      beginShape(TRIANGLES);
      for (let i = 0; i < this.verticesCapimCampo.length; i++) {
        const v = this.verticesCapimCampo[i];
        fill(v.cor);
        vertex(v.x, v.y, v.z);
      }
      endShape();
    }

    if (this.verticesMacela.length > 0) {
      beginShape(TRIANGLES);
      for (let i = 0; i < this.verticesMacela.length; i++) {
        const v = this.verticesMacela[i];
        fill(v.cor);
        vertex(v.x, v.y, v.z);
      }
      endShape();
    }

    fill("#78909c");
    for (const p of this.pedras) {
      push();
      translate(p.x, p.y - p.raio * 0.3, p.z);
      rotateY(p.rotY);
      ellipsoid(p.raio, p.raio * 0.56, p.raio * 0.84, 8, 6);
      pop();
    }
  },

  desenharPonte() {
    noStroke();
    const { x: cx, z: cz, meioComprimento: meioC, meiaLargura: meioL } = this.ponte;
    const totalTabuas = 24;
    const larguraPiso = meioL * 1.85;

    // 1. Estacas de sustentação
    for (const u of [-0.78, -0.26, 0.26, 0.78]) {
      const px = cx + u * meioC;
      const pyTopo = this.alturaPonte(px) + 2;
      const altEstaca = 30 - pyTopo;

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
    const numPostes = 6;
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

    // 1. Ombus (base retorcida volumosa + copa ampla de sombra)
    for (const o of this.ombus) {
      const balanco = Math.sin(t * 1.4 + o.faseVento) * 0.018;

      push();
      translate(o.x, o.y + 4, o.z);
      rotateY(o.rotY);

      // Tronco robusto com raizame largo típico do Ombu
      fill("#6d5c50");
      push();
      translate(0, -o.altura * 0.45, 0);
      cylinder(o.raioBase * 0.65, o.altura * 0.9, 8, 1);
      pop();

      for (let r = 0; r < 5; r++) {
        push();
        rotateY((r * TWO_PI) / 5);
        translate(o.raioBase * 0.55, -18, 0);
        rotateZ(-0.28);
        ellipsoid(o.raioBase * 0.42, 24, o.raioBase * 0.36, 6, 5);
        pop();
      }

      // Copa larga em guarda-chuva
      translate(0, -o.altura * 0.88, 0);
      rotateZ(balanco);
      fill(o.corCopa);
      ellipsoid(o.raioCopa, o.raioCopa * 0.46, o.raioCopa * 0.95, 9, 6);

      translate(o.raioCopa * 0.2, -o.raioCopa * 0.22, -o.raioCopa * 0.1);
      fill(o.corCopaSec);
      ellipsoid(o.raioCopa * 0.65, o.raioCopa * 0.34, o.raioCopa * 0.62, 8, 5);
      pop();
    }

    // 2. Corticeiras-do-banhado (tronco tortuoso + copa verde + flores vermelhas)
    for (const c of this.corticeiras) {
      const balanco = Math.sin(t * 1.7 + c.faseVento) * 0.025;

      push();
      translate(c.x, c.y + 3, c.z);
      rotateY(c.rotY);
      rotateZ(balanco);

      push();
      translate(0, -c.altura * 0.5, 0);
      fill("#5d4037");
      cylinder(c.raioTronco, c.altura, 7, 1);
      pop();

      push();
      translate(0, -c.altura, 0);
      fill("#388e3c");
      ellipsoid(c.raioCopa, c.raioCopa * 0.55, c.raioCopa * 0.9, 8, 5);
      pop();

      for (let i = 0; i < c.flores.length; i++) {
        const f = c.flores[i];
        push();
        translate(f.x, f.y, f.z);
        fill(f.cor);
        ellipsoid(f.r, f.r * 0.7, f.r, 6, 4);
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

      const baseX = this.centroArroioX(cardume.z) + cardume.deslocX;
      const proxZ = cardume.z + cardume.direcao * 12;
      const proxX = this.centroArroioX(proxZ) + cardume.deslocX;
      const rotY = Math.atan2(proxX - baseX, proxZ - cardume.z);

      for (const p of cardume.membros) {
        const px = baseX + p.offX + Math.sin(t * 2.2 + p.fase) * 3.5;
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

  atualizarEDesenharEmas(t) {
    noStroke();
    for (const ema of this.emas) {
      this.atualizarMovimentoAnimal(ema, t, 24, 1.6, false);

      const ciclo = t * 6.8 + ema.fasePasso;
      const balanco = Math.abs(Math.sin(ciclo)) * 1.8;

      push();
      translate(ema.x, ema.y - 34 - balanco, ema.z);
      rotateY(ema.rotY);

      // Corpo volumoso de plumagem cinza-acastanhada
      fill("#78716c");
      ellipsoid(11, 11.5, 17, 9, 7);

      // Camada superior de penas mais escuras no dorso
      translate(0, -3.5, -1);
      fill("#57534e");
      ellipsoid(9.8, 8.5, 14.5, 8, 6);
      translate(0, 3.5, 1);

      // Cauda fofa caída típica da ema
      push();
      translate(0, 1, -16);
      rotateX(0.45);
      fill("#a8a29e");
      ellipsoid(8, 7, 8, 7, 5);
      pop();

      // Pescoço longo e cabeça pequena
      push();
      translate(0, -9, 13);
      rotateX(-0.18 + Math.sin(t * 2.4 + ema.fasePasso) * 0.12);
      fill("#d6d3d1");
      cylinder(3.1, 24, 7, 1);

      // Cabeça e bico achatado
      translate(0, -13, 2);
      rotateX(0.18);
      fill("#78716c");
      ellipsoid(3.6, 3.4, 5.5, 6, 5);

      translate(0, 0.5, 4.8);
      fill("#d97706");
      ellipsoid(2.4, 1.4, 4.2, 5, 4);
      pop();

      // 2 pernas longas articuladas
      const pernas = [
        { x: -4.8, fase: 0 },
        { x: 4.8, fase: PI }
      ];
      fill("#a8a29e");
      for (const p of pernas) {
        push();
        translate(p.x, 8, 0);
        rotateX(Math.sin(ciclo + p.fase) * 0.52);
        translate(0, 13, 0);
        cylinder(1.8, 26, 6, 1);
        pop();
      }

      pop();
    }
  },

  atualizarEDesenharGraxains(t) {
    noStroke();
    for (const grx of this.graxains) {
      this.atualizarMovimentoAnimal(grx, t, 22, 1.75, false);

      const ciclo = t * 8.4 + grx.fasePasso;
      const salto = Math.abs(Math.sin(ciclo)) * 1.4;

      push();
      translate(grx.x, grx.y - 16 - salto, grx.z);
      rotateY(grx.rotY);

      // Tronco ágil cinza-amarronzado
      fill("#78716c");
      ellipsoid(6.8, 7.2, 17, 8, 6);

      // Cabeça, focinho afilado e orelhas grandes alaranjadas
      push();
      translate(0, -4.5, 16);
      fill("#9a7b56");
      ellipsoid(4.8, 4.6, 7.5, 7, 5);

      // Focinho afilado
      translate(0, 0.8, 6);
      fill("#d6ccc2");
      ellipsoid(2.4, 2.2, 4.8, 6, 4);
      fill("#1c1917");
      translate(0, -0.5, 2.6);
      sphere(1.1, 5, 4);

      // Orelhas triangulares grandes
      fill("#b45309");
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 3.4, -5.2, -4.2);
        rotateZ(lado * 0.25);
        cone(2.1, 6.5, 5);
        pop();
      }
      pop();

      // Cauda peluda com ponta escura
      push();
      translate(0, -1, -16);
      rotateY(Math.sin(t * 4.5 + grx.fasePasso) * 0.38);
      rotateX(HALF_PI + 0.4);
      translate(0, -9, 0);
      fill("#78716c");
      cylinder(2.6, 16, 6, 1);
      translate(0, -9.5, 0);
      fill("#1c1917");
      cone(2.6, 6, 5);
      pop();

      // 4 patas articuladas
      const patas = [
        { x: -4.2, z: 10, fase: 0 },
        { x: 4.2, z: 10, fase: PI },
        { x: -4.2, z: -10, fase: PI },
        { x: 4.2, z: -10, fase: 0 }
      ];
      fill("#9a7b56");
      for (const p of patas) {
        push();
        translate(p.x, 3, p.z);
        rotateX(Math.sin(ciclo + p.fase) * 0.55);
        translate(0, 6.5, 0);
        cylinder(1.8, 13, 5, 1);
        pop();
      }

      pop();
    }
  },

  atualizarEDesenharQueroQueros(t) {
    noStroke();
    for (const qq of this.queroQueros) {
      qq.angulo += qq.velocidade;

      const x = qq.centroX + Math.cos(qq.angulo) * qq.raioOrbitaX;
      const z = qq.centroZ + Math.sin(qq.angulo) * qq.raioOrbitaZ;
      const y = qq.altura + Math.sin(t * 2.4 + qq.faseAsa) * 8;

      const proxX = qq.centroX + Math.cos(qq.angulo + qq.velocidade) * qq.raioOrbitaX;
      const proxZ = qq.centroZ + Math.sin(qq.angulo + qq.velocidade) * qq.raioOrbitaZ;
      const rotY = Math.atan2(proxX - x, proxZ - z);
      const batidaAsa = Math.sin(t * 10.5 + qq.faseAsa) * 0.65;

      push();
      translate(x, y, z);
      rotateY(rotY);
      rotateZ(qq.velocidade > 0 ? -0.22 : 0.22);

      // Corpo cinza-acastanhado com ventre branco e faixa peitoral preta
      fill("#8d8278");
      ellipsoid(4.4, 4.2, 10.5, 7, 5);

      push();
      translate(0, 1.4, -1);
      fill("#ffffff");
      ellipsoid(3.8, 2.8, 8.5, 6, 4);
      translate(0, -0.4, 5.2);
      fill("#18181b");
      ellipsoid(4.1, 3.2, 2.8, 6, 4);
      pop();

      // Cabeça cinza, bico avermelhado e penacho característico
      push();
      translate(0, -2.5, 9);
      fill("#a8a29e");
      sphere(3.5, 6, 5);

      // Penacho fino voltado para trás
      push();
      translate(0, -3.2, -3.5);
      rotateX(-1.15);
      fill("#18181b");
      cylinder(0.6, 7.5, 4, 1);
      pop();

      // Bico
      translate(0, 0.5, 3.6);
      fill("#e53935");
      rotateX(HALF_PI + 0.15);
      cone(1.3, 3.8, 5);
      pop();

      // Cauda branca com ponta preta
      push();
      translate(0, -0.6, -13);
      rotateX(HALF_PI);
      fill("#18181b");
      cone(2.6, 11, 5);
      pop();

      // Asas em padrão cinza, branco e preto característico do Quero-quero
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 3.4, -1.6, 1);
        rotateZ(lado * batidaAsa);

        push();
        translate(lado * 9.5, 0, -1);
        fill("#8d8278");
        box(18, 1.1, 8);
        pop();

        push();
        translate(lado * 13, -0.1, 1.5);
        fill("#ffffff");
        box(10, 1.2, 3.5);
        pop();

        push();
        translate(lado * 19, -0.1, -1.5);
        fill("#18181b");
        box(6, 1.2, 7.5);
        pop();

        pop();
      }

      pop();
    }
  },

  desenharArroioTransparente(t) {
    noStroke();
    const lim = this.limiteMundo;
    const passoZ = 75;
    const larguraMeia = 98;
    const fatiasX = 6;

    for (let z = -lim; z < lim; z += passoZ) {
      const cx1 = this.centroArroioX(z);
      const cx2 = this.centroArroioX(z + passoZ);

      beginShape(TRIANGLE_STRIP);
      for (let i = 0; i <= fatiasX; i++) {
        const u = (i / fatiasX) * 2 - 1;
        const x1 = cx1 + u * larguraMeia;
        const x2 = cx2 + u * larguraMeia;

        const onda1 = Math.sin(z * 0.03 - t * 2.8 + u * 2.2) * 1.0;
        const onda2 = Math.sin((z + passoZ) * 0.03 - t * 2.8 + u * 2.2) * 1.0;

        const alfa = 115 + (1 - Math.abs(u)) * 45;
        fill(28, 148, 162, alfa);
        vertex(x1, this.nivelAgua + onda1, z);
        vertex(x2, this.nivelAgua + onda2, z + passoZ);
      }
      endShape();
    }
  }
};