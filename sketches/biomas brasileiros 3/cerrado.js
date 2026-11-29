const CenaCerrado = {
  arvores: [],
  pedras: [],
  colisores: [],
  veados: [],
  capivaras: [],

  // Buffers pré-calculados para renderização em lote (1 draw call cada)
  verticesTerreno: [],
  verticesCapim: [],
  verticesPetalas: [],

  limiteMundo: 1200,
  lagoa: {
    x: -230,
    z: -110,
    raioX: 165,
    raioZ: 135,
    nivelAgua: 4
  },

  // Relevo esculpido do Cerrado: chapadas suaves e depressão da lagoa de vereda
  alturaTerreno(x, z) {
    const dxLago = (x - this.lagoa.x) / this.lagoa.raioX;
    const dzLago = (z - this.lagoa.z) / this.lagoa.raioZ;
    const distNormLago = Math.hypot(dxLago, dzLago);

    if (distNormLago < 1.0) {
      const perfil = Math.cos(distNormLago * HALF_PI);
      return 24 * perfil - 1.5 * (1 - perfil);
    }

    const fatorMargem = Math.min(1, (distNormLago - 1.0) / 0.9);

    const chapadaNorte = -68 * Math.exp(-((x - 180) ** 2 + (z + 620) ** 2) / 180000);
    const chapadaOeste = -62 * Math.exp(-((x + 680) ** 2 + (z - 220) ** 2) / 160000);
    const chapadaLeste = -74 * Math.exp(-((x - 650) ** 2 + (z - 340) ** 2) / 170000);
    const morroSul = -48 * Math.exp(-((x + 420) ** 2 + (z + 560) ** 2) / 140000);
    const ondulacao =
      -12 * (Math.sin(x * 0.0048) * Math.cos(z * 0.0048) + 1) * 0.5;

    return (chapadaNorte + chapadaOeste + chapadaLeste + morroSul + ondulacao) * fatorMargem;
  },

  iniciar() {
    this.arvores = [];
    this.pedras = [];
    this.colisores = [];
    this.veados = [];
    this.capivaras = [];
    this.verticesTerreno = [];
    this.verticesCapim = [];
    this.verticesPetalas = [];

    this.construirMalhaTerreno();
    this.popularFlora();
    this.popularFauna();
  },

  construirMalhaTerreno() {
    const lim = this.limiteMundo;
    const passo = 60;
    const verts = [];

    const criarVertice = (x, z) => {
      const y = this.alturaTerreno(x, z);
      const distLago = Math.hypot(
        (x - this.lagoa.x) / this.lagoa.raioX,
        (z - this.lagoa.z) / this.lagoa.raioZ
      );

      let r, g, b;
      if (y > this.lagoa.nivelAgua + 1) {
        r = 122; g = 102; b = 72;
      } else if (distLago < 1.18) {
        r = 86; g = 124; b = 56;
      } else if (y < -42) {
        r = 196; g = 158; b = 68;
      } else {
        const manchaTerra = Math.sin(x * 0.006) * Math.cos(z * 0.006);
        if (manchaTerra > 0.45) {
          r = 168; g = 108; b = 58;
        } else {
          r = 182; g = 148; b = 62;
        }
      }
      return { x, y, z, r, g, b };
    };

    // Triângulos degenerados conectam todas as faixas em um único TRIANGLE_STRIP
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

  criarSegmentoPreCalculado(x1, y1, z1, x2, y2, z2, r1, r2, cor) {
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
      // +14% de comprimento cobre as juntas sem precisar de esferas extras
      comp: comp * 1.14,
      raio: (r1 + r2) * 0.5,
      cor
    };
  },

  gerarEsqueletoRetorcido(tipo) {
    const segmentos = [];
    const copas = [];
    const frutos = [];

    const ehJatoba = tipo === "jatoba";
    const ehIpe = tipo === "ipe_amarelo";

    const alturaBase = ehJatoba
      ? random(155, 200)
      : ehIpe
        ? random(120, 155)
        : random(82, 126);
    const raioTronco = ehJatoba
      ? random(13, 17)
      : ehIpe
        ? random(9.5, 13)
        : random(7.5, 11);

    // Tronco principal retorcido (3 segmentos pré-calculados)
    const numTrechos = 3;
    let px = 0;
    let py = 0;
    let pz = 0;
    let dirX = random(-0.2, 0.2);
    let dirZ = random(-0.2, 0.2);

    for (let i = 0; i < numTrechos; i++) {
      const frac = i / numTrechos;
      const passoY = -(alturaBase * 0.56) / numTrechos;
      dirX += random(-0.36, 0.36) * (ehJatoba ? 0.65 : 1.15);
      dirZ += random(-0.36, 0.36) * (ehJatoba ? 0.65 : 1.15);

      const nx = px + dirX * Math.abs(passoY);
      const ny = py + passoY;
      const nz = pz + dirZ * Math.abs(passoY);

      const r1 = raioTronco * (1 - frac * 0.3);
      const r2 = raioTronco * (1 - ((i + 1) / numTrechos) * 0.3);
      segmentos.push(
        this.criarSegmentoPreCalculado(px, py, pz, nx, ny, nz, r1, r2, "#4e342e")
      );

      px = nx;
      py = ny;
      pz = nz;
    }

    // Galhos primários e sub-galhos tortuosos
    const numGalhos = ehJatoba ? 4 : 3;
    const angBase = random(TWO_PI);

    for (let g = 0; g < numGalhos; g++) {
      const ang = angBase + (g * TWO_PI) / numGalhos + random(-0.35, 0.35);
      const abertura = ehJatoba ? random(0.58, 0.85) : random(0.68, 1.02);
      const compGalho1 = alturaBase * random(0.28, 0.36);

      const gx1 = px + Math.cos(ang) * compGalho1 * abertura;
      const gy1 = py - compGalho1 * random(0.55, 0.78);
      const gz1 = pz + Math.sin(ang) * compGalho1 * abertura;
      const rGalho1 = raioTronco * 0.46;

      segmentos.push(
        this.criarSegmentoPreCalculado(
          px, py, pz, gx1, gy1, gz1,
          rGalho1 * 1.1, rGalho1 * 0.8,
          "#5d4037"
        )
      );

      for (let s = 0; s < 2; s++) {
        const subAng = ang + (s === 0 ? -0.58 : 0.58) + random(-0.2, 0.2);
        const compSub = compGalho1 * random(0.62, 0.85);
        const gx2 = gx1 + Math.cos(subAng) * compSub * 0.92;
        const gy2 = gy1 - compSub * random(0.32, 0.58);
        const gz2 = gz1 + Math.sin(subAng) * compSub * 0.92;

        segmentos.push(
          this.criarSegmentoPreCalculado(
            gx1, gy1, gz1, gx2, gy2, gz2,
            rGalho1 * 0.75, rGalho1 * 0.44,
            "#6d4c41"
          )
        );

        if (ehIpe) {
          copas.push({
            x: gx2,
            y: gy2 - 6,
            z: gz2,
            rx: random(30, 44),
            ry: random(18, 26),
            rz: random(30, 44),
            cor: random(["#fdd835", "#fbc02d", "#ffeb3b", "#f9a825"])
          });
        } else if (ehJatoba) {
          copas.push({
            x: gx2,
            y: gy2 - 8,
            z: gz2,
            rx: random(40, 56),
            ry: random(24, 34),
            rz: random(40, 56),
            cor: random(["#1b5e20", "#2e7d32", "#33691e"])
          });
          if (random() < 0.45) {
            frutos.push({
              x: gx2 + random(-12, 12),
              y: gy2 + 11,
              z: gz2 + random(-12, 12)
            });
          }
        } else {
          copas.push({
            x: gx2,
            y: gy2 - 5,
            z: gz2,
            rx: random(26, 40),
            ry: random(15, 22),
            rz: random(26, 40),
            cor: random(["#689f38", "#7cb342", "#558b2f", "#8bc34a"])
          });
        }
      }
    }

    if (ehJatoba) {
      copas.push({ x: px, y: py - 32, z: pz, rx: 56, ry: 30, rz: 56, cor: "#256d27" });
    } else if (ehIpe) {
      copas.push({ x: px, y: py - 24, z: pz, rx: 38, ry: 22, rz: 38, cor: "#fdd835" });
    }

    return { raioTronco, segmentos, copas, frutos };
  },

  popularFlora() {
    const lim = this.limiteMundo - 90;
    let tentativas = 0;

    // 1. Ipês-amarelos, Jatobás e Árvores retorcidas
    while (this.arvores.length < 68 && tentativas < 1800) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);

      const distLago = Math.hypot(
        (x - this.lagoa.x) / this.lagoa.raioX,
        (z - this.lagoa.z) / this.lagoa.raioZ
      );
      if (distLago < 1.15) continue;
      if (Math.hypot(x - 0, z - 380) < 105) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 82)) continue;

      const sort = random();
      const tipo =
        sort < 0.26 ? "ipe_amarelo" : sort < 0.45 ? "jatoba" : "retorcida";
      const estrutura = this.gerarEsqueletoRetorcido(tipo);
      const y = this.alturaTerreno(x, z);

      // Pétalas amarelas pré-compiladas em triângulos para desenho em lote
      if (tipo === "ipe_amarelo") {
        for (let p = 0; p < 12; p++) {
          const ang = random(TWO_PI);
          const distP = random(14, 52);
          const px = x + Math.cos(ang) * distP;
          const pz = z + Math.sin(ang) * distP;
          const py = this.alturaTerreno(px, pz) - 0.5;
          const r = random(5, 9);
          const cor = random(["#fdd835", "#fbc02d", "#ffee58"]);

          // Losango (2 triângulos) plano no solo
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

      this.arvores.push({
        x,
        y,
        z,
        tipo,
        rotY: random(TWO_PI),
        faseVento: random(TWO_PI),
        estrutura
      });

      this.colisores.push({
        x,
        z,
        raio: estrutura.raioTronco + 10
      });
    }

    // 2. Afloramentos rochosos
    for (let i = 0; i < 18; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distLago = Math.hypot(
        (x - this.lagoa.x) / this.lagoa.raioX,
        (z - this.lagoa.z) / this.lagoa.raioZ
      );
      if (distLago < 1.12 || Math.hypot(x - 0, z - 380) < 95) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 55)) continue;

      const y = this.alturaTerreno(x, z);
      const raio = random(18, 30);
      this.pedras.push({ x, y, z, raio, rotY: random(TWO_PI) });
      this.colisores.push({ x, z, raio: raio * 0.85 });
    }

    // 3. Touceiras de capim dourado compiladas em uma única malha de triângulos
    const coresCapim = ["#d4a017", "#e0ac1b", "#c59b27", "#9e9d24"];
    for (let i = 0; i < 150; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distLago = Math.hypot(
        (x - this.lagoa.x) / this.lagoa.raioX,
        (z - this.lagoa.z) / this.lagoa.raioZ
      );
      if (distLago < 1.02) continue;

      const y = this.alturaTerreno(x, z);
      const h = random(16, 28);
      const cor = coresCapim[i % coresCapim.length];

      // 3 lâminas cruzadas por touceira
      for (let b = 0; b < 3; b++) {
        const ang = (b * TWO_PI) / 3 + (i * 0.37);
        const dx = Math.cos(ang) * 4.5;
        const dz = Math.sin(ang) * 4.5;
        const tipX = Math.cos(ang) * 9.5;
        const tipZ = Math.sin(ang) * 9.5;

        this.verticesCapim.push(
          { x: x - dx, y: y + 1, z: z - dz, cor },
          { x: x + dx, y: y + 1, z: z + dz, cor },
          { x: x + tipX, y: y - h, z: z + tipZ, cor }
        );
      }
    }
  },

  popularFauna() {
    // 1. Veados-campeiros circulando pelas áreas abertas
    const rotasVeados = [
      { centroX: 260, centroZ: 180, raioX: 180, raioZ: 160, vel: 0.0055, macho: true },
      { centroX: 340, centroZ: -260, raioX: 190, raioZ: 170, vel: -0.005, macho: false },
      { centroX: -480, centroZ: 340, raioX: 160, raioZ: 150, vel: 0.0052, macho: true }
    ];

    for (const r of rotasVeados) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.veados.push({
        ...r,
        angulo: ang,
        x,
        y: this.alturaTerreno(x, z),
        z,
        vx: 0,
        vz: 0,
        rotY: 0,
        ladoDesvio: 1,
        fasePasso: random(TWO_PI)
      });
    }

    // 2. Grupo de capivaras ao redor da lagoa de vereda
    for (let i = 0; i < 4; i++) {
      const ang = (i * TWO_PI) / 4 + 0.4;
      const raioOrbitaX = this.lagoa.raioX * random(0.88, 1.18);
      const raioOrbitaZ = this.lagoa.raioZ * random(0.88, 1.18);
      const x = this.lagoa.x + Math.cos(ang) * raioOrbitaX;
      const z = this.lagoa.z + Math.sin(ang) * raioOrbitaZ;

      this.capivaras.push({
        centroX: this.lagoa.x,
        centroZ: this.lagoa.z,
        raioX: raioOrbitaX,
        raioZ: raioOrbitaZ,
        vel: (i % 2 === 0 ? 1 : -1) * random(0.0032, 0.0045),
        angulo: ang,
        x,
        y: this.alturaTerreno(x, z),
        z,
        vx: 0,
        vz: 0,
        rotY: 0,
        ladoDesvio: 1,
        escala: random(0.88, 1.1),
        fasePasso: random(TWO_PI)
      });
    }
  },

  // ==========================================
  // COLISÃO FÍSICA (JOGADOR E ANIMAIS)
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

      // 2. Veados e capivaras
      for (const v of this.veados) {
        const dx = pos.x - v.x;
        const dz = pos.z - v.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 28;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          pos.x += (dx / dist) * (minDist - dist);
          pos.z += (dz / dist) * (minDist - dist);
        }
      }

      for (const cap of this.capivaras) {
        const dx = pos.x - cap.x;
        const dz = pos.z - cap.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 26;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          pos.x += (dx / dist) * (minDist - dist);
          pos.z += (dz / dist) * (minDist - dist);
        }
      }
    }

    // 3. Impede entrar na parte funda da lagoa
    const hChao = this.alturaTerreno(pos.x, pos.z);
    if (hChao > this.lagoa.nivelAgua + 2) {
      const dx = pos.x - this.lagoa.x;
      const dz = pos.z - this.lagoa.z;
      const d = Math.hypot(dx, dz) || 1;
      pos.x += (dx / d) * 10;
      pos.z += (dz / d) * 10;
    }
  },

  atualizarMovimentoAnimal(animal, t, raioAnimal, velocidadeMax, evitarLagoa) {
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
      const margem = obs.raio + raioAnimal + 50;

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

    if (evitarLagoa) {
      const distLago = Math.hypot(
        (animal.x - this.lagoa.x) / this.lagoa.raioX,
        (animal.z - this.lagoa.z) / this.lagoa.raioZ
      );
      if (distLago < 1.12) {
        const dx = animal.x - this.lagoa.x;
        const dz = animal.z - this.lagoa.z;
        const d = Math.hypot(dx, dz) || 1;
        desvioX += (dx / d) * 2.2;
        desvioZ += (dz / d) * 2.2;
      }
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

    animal.y = this.alturaTerreno(animal.x, animal.z);
  },

  // ==========================================
  // RENDERIZAÇÃO OTIMIZADA DA CENA 3D (NO STROKE)
  // ==========================================
  desenhar() {
    const t = millis() * 0.001;

    noStroke();
    background("#8ecae6");

    ambientLight(145, 138, 120);
    directionalLight(255, 242, 205, 0.5, 1, -0.35);

    // 1. Terreno completo em 1 única chamada
    this.desenharTerreno();

    // 2. Capim dourado, pétalas caídas e pedras
    this.desenharElementosSolo();

    // 3. Ipês-amarelos, Jatobás e Árvores retorcidas
    this.desenharArvores(t);

    // 4. Fauna: Veados e Capivaras
    this.atualizarEDesenharVeados(t);
    this.atualizarEDesenharCapivaras(t);

    // 5. Lagoa de vereda transparente
    this.desenharLagoaTransparente(t);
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

    // Todas as touceiras de capim dourado em 1 única chamada
    if (this.verticesCapim.length > 0) {
      beginShape(TRIANGLES);
      for (let i = 0; i < this.verticesCapim.length; i++) {
        const v = this.verticesCapim[i];
        fill(v.cor);
        vertex(v.x, v.y, v.z);
      }
      endShape();
    }

    // Todas as pétalas caídas dos ipês em 1 única chamada
    if (this.verticesPetalas.length > 0) {
      beginShape(TRIANGLES);
      for (let i = 0; i < this.verticesPetalas.length; i++) {
        const v = this.verticesPetalas[i];
        fill(v.cor);
        vertex(v.x, v.y, v.z);
      }
      endShape();
    }

    // Afloramentos rochosos (low-poly)
    fill("#78909c");
    for (const p of this.pedras) {
      push();
      translate(p.x, p.y - p.raio * 0.3, p.z);
      rotateY(p.rotY);
      ellipsoid(p.raio, p.raio * 0.58, p.raio * 0.82, 8, 6);
      pop();
    }
  },

  desenharArvores(t) {
    noStroke();
    for (const a of this.arvores) {
      const balanco = Math.sin(t * 1.7 + a.faseVento) * 0.028;

      push();
      translate(a.x, a.y + 3, a.z);
      rotateY(a.rotY);
      rotateZ(balanco);

      // Tronco e galhos retorcidos pré-calculados (low-poly, sem shader switch)
      const segs = a.estrutura.segmentos;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        push();
        translate(s.mx, s.my, s.mz);
        rotateY(s.yaw);
        rotateX(s.tilt);
        fill(s.cor);
        cylinder(s.raio, s.comp, 6, 1);
        pop();
      }

      // Copas (low-poly 7x5)
      const copas = a.estrutura.copas;
      for (let i = 0; i < copas.length; i++) {
        const c = copas[i];
        push();
        translate(c.x, c.y, c.z);
        fill(c.cor);
        ellipsoid(c.rx, c.ry, c.rz, 7, 5);
        pop();
      }

      // Vagens do Jatobá
      const frutos = a.estrutura.frutos;
      if (frutos.length > 0) {
        fill("#3e2723");
        for (let i = 0; i < frutos.length; i++) {
          const f = frutos[i];
          push();
          translate(f.x, f.y, f.z);
          ellipsoid(3.2, 7.5, 2.4, 5, 4);
          pop();
        }
      }

      pop();
    }
  },

  atualizarEDesenharVeados(t) {
    noStroke();
    for (const v of this.veados) {
      this.atualizarMovimentoAnimal(v, t, 22, 1.55, true);

      const ciclo = t * 7.2 + v.fasePasso;
      const salto = Math.abs(Math.sin(ciclo)) * 1.6;

      push();
      translate(v.x, v.y - 24 - salto, v.z);
      rotateY(v.rotY);

      // Tronco esguio
      fill("#c68642");
      ellipsoid(8.5, 9, 21, 10, 8);

      // Barriga clara
      translate(0, 3.5, 0);
      fill("#f3e5ab");
      ellipsoid(7.2, 6, 17, 8, 6);
      translate(0, -3.5, 0);

      // Pescoço erguido e cabeça alerta
      push();
      translate(0, -9, 17);
      rotateX(-0.32 + Math.sin(t * 2 + v.fasePasso) * 0.08);
      fill("#c68642");
      cylinder(4.2, 16, 7, 1);

      translate(0, -9, 4);
      rotateX(0.32);
      ellipsoid(4.8, 4.6, 8.5, 8, 6);

      // Focinho e nariz
      translate(0, 1, 6.5);
      fill("#e6ccb2");
      ellipsoid(3.2, 2.8, 4, 6, 5);
      fill("#212121");
      translate(0, -0.8, 3.2);
      sphere(1.3, 6, 5);

      // Orelhas
      fill("#b57332");
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 4.5, -5.5, -5.5);
        rotateZ(lado * 0.45);
        ellipsoid(1.6, 4.5, 1.2, 5, 4);
        pop();
      }

      // Galhadas nos machos
      if (v.macho) {
        fill("#ede0d4");
        for (const lado of [-1, 1]) {
          push();
          translate(lado * 2.4, -7.5, -5);
          rotateZ(lado * 0.25);
          cylinder(0.8, 12, 5, 1);
          translate(lado * 2, -2, 1.5);
          rotateZ(lado * 0.55);
          cylinder(0.6, 7, 5, 1);
          pop();
        }
      }
      pop();

      // Cauda curta
      push();
      translate(0, -3, -20);
      rotateX(-0.5);
      fill("#c68642");
      ellipsoid(2.2, 2.2, 5, 6, 5);
      translate(0, 1.2, 0);
      fill("#ffffff");
      ellipsoid(1.8, 1.4, 4.5, 6, 5);
      pop();

      // 4 pernas finas articuladas
      const patas = [
        { x: -4.8, z: 12, fase: 0 },
        { x: 4.8, z: 12, fase: PI },
        { x: -4.8, z: -12, fase: PI },
        { x: 4.8, z: -12, fase: 0 }
      ];
      fill("#c68642");
      for (const p of patas) {
        push();
        translate(p.x, 4, p.z);
        sphere(3.2, 6, 5);
        rotateX(Math.sin(ciclo + p.fase) * 0.52);
        translate(0, 10, 0);
        cylinder(2.1, 20, 6, 1);
        pop();
      }

      pop();
    }
  },

  atualizarEDesenharCapivaras(t) {
    noStroke();
    for (const cap of this.capivaras) {
      this.atualizarMovimentoAnimal(cap, t, 22, 0.95, false);

      const ciclo = t * 5.2 + cap.fasePasso;
      const gingado = Math.sin(ciclo) * 0.05;

      push();
      translate(cap.x, cap.y - 14 * cap.escala, cap.z);
      rotateY(cap.rotY);
      rotateZ(gingado);
      scale(cap.escala);

      // Corpo robusto
      fill("#795548");
      ellipsoid(11.5, 10.5, 20, 10, 8);

      // Cabeça romba
      push();
      translate(0, -5.5, 19);
      fill("#6d4c41");
      ellipsoid(7.2, 7.2, 10.5, 8, 6);

      translate(0, 0.5, 7.5);
      fill("#4e342e");
      ellipsoid(5.6, 5.5, 4.5, 7, 5);

      fill("#1c1917");
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 5.2, -5.5, -6);
        sphere(2, 5, 4);
        pop();
        push();
        translate(lado * 5.8, -3.2, -2);
        sphere(1.3, 5, 4);
        pop();
      }
      pop();

      // 4 patas curtas
      const patas = [
        { x: -6.5, z: 11, fase: 0 },
        { x: 6.5, z: 11, fase: PI },
        { x: -6.5, z: -11, fase: PI },
        { x: 6.5, z: -11, fase: 0 }
      ];
      fill("#6d4c41");
      for (const p of patas) {
        push();
        translate(p.x, 5, p.z);
        sphere(3.8, 6, 5);
        rotateX(Math.sin(ciclo + p.fase) * 0.35);
        translate(0, 5.5, 0);
        cylinder(3.1, 11, 6, 1);
        pop();
      }

      pop();
    }
  },

  desenharLagoaTransparente(t) {
    noStroke();
    const { x: lx, z: lz, raioX, raioZ, nivelAgua } = this.lagoa;
    const aneis = 4;
    const fatias = 22;

    for (let a = 0; a < aneis; a++) {
      const r1 = a / aneis;
      const r2 = (a + 1) / aneis;

      beginShape(TRIANGLE_STRIP);
      for (let f = 0; f <= fatias; f++) {
        const ang = (f / fatias) * TWO_PI;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        const x1 = lx + cosA * raioX * r1;
        const z1 = lz + sinA * raioZ * r1;
        const onda1 = Math.sin(r1 * 8 - t * 2.5 + ang * 2) * 0.8;

        const x2 = lx + cosA * raioX * r2;
        const z2 = lz + sinA * raioZ * r2;
        const onda2 = Math.sin(r2 * 8 - t * 2.5 + ang * 2) * 0.8;

        fill(28, 138, 142, 155 - r1 * 45);
        vertex(x1, nivelAgua + onda1, z1);
        fill(28, 138, 142, 155 - r2 * 45);
        vertex(x2, nivelAgua + onda2, z2);
      }
      endShape();
    }
  }
};