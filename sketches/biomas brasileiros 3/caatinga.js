const CenaCaatinga = {
  mandacarus: [],
  juazeiros: [],
  lajedos: [],
  colisores: [],
  tatusBola: [],
  asasBrancas: [],

  // Buffers pré-compilados para renderização em lote (1 draw call cada)
  verticesTerreno: [],
  verticesVegetacaoRasteira: [],

  limiteMundo: 1200,

  // Traçado sinuoso do leito seco de riacho intermitente
  centroRiachoSecoX(z) {
    return Math.sin(z * 0.0026) * 210 - 120;
  },

  // Relevo esculpido da Caatinga: serras suaves e leito seco arenoso
  alturaTerreno(x, z) {
    const distRiacho = Math.abs(x - this.centroRiachoSecoX(z));
    let depressaoRiacho = 0;

    if (distRiacho < 115) {
      const t = distRiacho / 115;
      depressaoRiacho = 11 * Math.cos(t * HALF_PI);
    }

    const fatorMargem = Math.min(1, Math.max(0, (distRiacho - 80) / 220));

    const serraNoroeste = -76 * Math.exp(-((x + 620) ** 2 + (z + 520) ** 2) / 165000);
    const serraNordeste = -68 * Math.exp(-((x - 640) ** 2 + (z + 460) ** 2) / 155000);
    const serraSudoeste = -62 * Math.exp(-((x + 560) ** 2 + (z - 540) ** 2) / 150000);
    const serraSudeste = -72 * Math.exp(-((x - 610) ** 2 + (z - 480) ** 2) / 160000);
    const ondulacao =
      -10 * (Math.sin(x * 0.0052) * Math.cos(z * 0.0052) + 1) * 0.5;

    return (
      depressaoRiacho +
      (serraNoroeste + serraNordeste + serraSudoeste + serraSudeste + ondulacao) *
        fatorMargem
    );
  },

  iniciar() {
    this.mandacarus = [];
    this.juazeiros = [];
    this.lajedos = [];
    this.colisores = [];
    this.tatusBola = [];
    this.asasBrancas = [];
    this.verticesTerreno = [];
    this.verticesVegetacaoRasteira = [];

    this.construirMalhaTerreno();
    this.popularFloraERochas();
    this.popularFauna();
  },

  construirMalhaTerreno() {
    const lim = this.limiteMundo;
    const passo = 60;
    const verts = [];

    const criarVertice = (x, z) => {
      const y = this.alturaTerreno(x, z);
      const distRiacho = Math.abs(x - this.centroRiachoSecoX(z));

      let r, g, b;
      if (distRiacho < 95) {
        // Areia clara e cascalho do leito seco do riacho
        r = 206; g = 186; b = 148;
      } else if (y < -42) {
        // Solo pedregoso acinzentado no alto das serras
        r = 162; g = 152; b = 138;
      } else {
        // Solo típico da Caatinga: alternância entre terra ocre-avermelhada e solo esbranquiçado
        const padraoSolo = Math.sin(x * 0.0058) * Math.cos(z * 0.0058);
        if (padraoSolo > 0.25) {
          r = 186; g = 128; b = 82;
        } else {
          r = 198; g = 168; b = 126;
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

  criarSegmentoMadeira(x1, y1, z1, x2, y2, z2, r1, r2, cor) {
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
      comp: comp * 1.15,
      raio: (r1 + r2) * 0.5,
      cor
    };
  },

  gerarEstruturaJuazeiro() {
    const segmentos = [];
    const copas = [];
    const frutos = [];

    const alturaBase = random(135, 180);
    const raioTronco = random(11, 15);

    // Tronco principal levemente tortuoso
    let px = 0;
    let py = 0;
    let pz = 0;
    let dirX = random(-0.15, 0.15);
    let dirZ = random(-0.15, 0.15);

    for (let i = 0; i < 3; i++) {
      const frac = i / 3;
      const passoY = -(alturaBase * 0.52) / 3;
      dirX += random(-0.22, 0.22);
      dirZ += random(-0.22, 0.22);

      const nx = px + dirX * Math.abs(passoY);
      const ny = py + passoY;
      const nz = pz + dirZ * Math.abs(passoY);

      segmentos.push(
        this.criarSegmentoMadeira(
          px, py, pz, nx, ny, nz,
          raioTronco * (1 - frac * 0.28),
          raioTronco * (1 - ((i + 1) / 3) * 0.28),
          "#5d4a3e"
        )
      );
      px = nx;
      py = ny;
      pz = nz;
    }

    // Galhos abertos formando a copa densa sempre-verde do Juazeiro
    const numGalhos = 4;
    const angBase = random(TWO_PI);

    for (let g = 0; g < numGalhos; g++) {
      const ang = angBase + (g * TWO_PI) / numGalhos + random(-0.3, 0.3);
      const compGalho = alturaBase * random(0.3, 0.38);
      const gx = px + Math.cos(ang) * compGalho * 0.85;
      const gy = py - compGalho * random(0.55, 0.75);
      const gz = pz + Math.sin(ang) * compGalho * 0.85;

      segmentos.push(
        this.criarSegmentoMadeira(
          px, py, pz, gx, gy, gz,
          raioTronco * 0.5, raioTronco * 0.32,
          "#6d584a"
        )
      );

      copas.push({
        x: gx,
        y: gy - 10,
        z: gz,
        rx: random(44, 60),
        ry: random(26, 36),
        rz: random(44, 60),
        cor: random(["#2e7d32", "#388e3c", "#256d27"])
      });

      // Pequenos frutos amarelos (juás) sob a copa
      if (random() < 0.65) {
        frutos.push({
          x: gx + random(-18, 18),
          y: gy + 10,
          z: gz + random(-18, 18)
        });
      }
    }

    // Copa central volumosa
    copas.push({
      x: px,
      y: py - 34,
      z: pz,
      rx: 64,
      ry: 34,
      rz: 64,
      cor: "#1b5e20"
    });

    return { raioTronco, segmentos, copas, frutos };
  },

  gerarEstruturaMandacaru() {
    const altura = random(95, 165);
    const raio = random(7.5, 11);
    const numBracos = random([2, 3, 4]);
    const bracos = [];
    const angBase = random(TWO_PI);

    for (let i = 0; i < numBracos; i++) {
      const ang = angBase + (i * TWO_PI) / numBracos + random(-0.35, 0.35);
      const alturaOrigem = altura * random(0.32, 0.64);
      const alcance = random(20, 32);
      const alturaPonta = random(32, 58);
      const rBraco = raio * random(0.68, 0.82);

      // Ponto do cotovelo e ponta vertical do braço
      const cx = Math.cos(ang) * alcance;
      const cy = -alturaOrigem - 6;
      const cz = Math.sin(ang) * alcance;

      const px = cx + Math.cos(ang) * 3;
      const py = cy - alturaPonta;
      const pz = cz + Math.sin(ang) * 3;

      const sortOrnamento = random();
      const ornamento =
        sortOrnamento < 0.35 ? "flor" : sortOrnamento < 0.6 ? "fruto" : null;

      bracos.push({
        baseSeg: this.criarSegmentoMadeira(
          0, -alturaOrigem, 0,
          cx, cy, cz,
          rBraco, rBraco,
          "#3b7a37"
        ),
        topoSeg: this.criarSegmentoMadeira(
          cx, cy, cz,
          px, py, pz,
          rBraco, rBraco * 0.92,
          "#43883e"
        ),
        cotovelo: { x: cx, y: cy, z: cz, r: rBraco * 0.98 },
        ponta: { x: px, y: py, z: pz, r: rBraco * 0.92 },
        ornamento
      });
    }

    return { altura, raio, bracos };
  },

  popularFloraERochas() {
    const lim = this.limiteMundo - 95;
    let tentativas = 0;

    // 1. Mandacarus (Flora 1)
    while (this.mandacarus.length < 48 && tentativas < 1600) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);

      // Evita o centro do riacho seco e a área inicial do jogador (0, 380)
      if (Math.abs(x - this.centroRiachoSecoX(z)) < 85) continue;
      if (Math.hypot(x - 0, z - 380) < 105) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 75)) continue;

      const estrutura = this.gerarEstruturaMandacaru();
      const y = this.alturaTerreno(x, z);

      this.mandacarus.push({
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
        raio: estrutura.raio + 16
      });
    }

    // 2. Juazeiros (Flora 2)
    tentativas = 0;
    while (this.juazeiros.length < 30 && tentativas < 1400) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);

      if (Math.abs(x - this.centroRiachoSecoX(z)) < 105) continue;
      if (Math.hypot(x - 0, z - 380) < 120) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 95)) continue;

      const estrutura = this.gerarEstruturaJuazeiro();
      const y = this.alturaTerreno(x, z);

      this.juazeiros.push({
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
        raio: estrutura.raioTronco + 12
      });
    }

    // 3. Lajedos e matacões rochosos característicos do sertão
    for (let i = 0; i < 24; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      if (Math.hypot(x - 0, z - 380) < 95) continue;
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 62)) continue;

      const y = this.alturaTerreno(x, z);
      const raio = random(20, 36);
      this.lajedos.push({ x, y, z, raio, rotY: random(TWO_PI) });
      this.colisores.push({ x, z, raio: raio * 0.88 });
    }

    // 4. Vegetação rasteira seca (macambiras e capim seco) compilada em 1 lote
    const coresRasteiras = ["#b89f5d", "#9e8c52", "#7c8b4e", "#c4ab68"];
    for (let i = 0; i < 150; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      if (Math.abs(x - this.centroRiachoSecoX(z)) < 75) continue;

      const y = this.alturaTerreno(x, z);
      const h = random(12, 22);
      const cor = coresRasteiras[i % coresRasteiras.length];

      for (let b = 0; b < 3; b++) {
        const ang = (b * TWO_PI) / 3 + i * 0.41;
        const dx = Math.cos(ang) * 4;
        const dz = Math.sin(ang) * 4;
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

  popularFauna() {
    // 1. Tatus-bola (Animal 1) patrulhando o solo entre os mandacarus e lajedos
    const rotasTatus = [
      { centroX: 160, centroZ: 150, raioX: 150, raioZ: 140, vel: 0.0065 },
      { centroX: -280, centroZ: 210, raioX: 160, raioZ: 150, vel: -0.006 },
      { centroX: 340, centroZ: -250, raioX: 170, raioZ: 150, vel: 0.0058 },
      { centroX: -390, centroZ: -280, raioX: 160, raioZ: 160, vel: -0.0062 }
    ];

    for (const r of rotasTatus) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.tatusBola.push({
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

    // 2. Asas-brancas (Animal 2) voando em bandos sobre a Caatinga
    const centrosBandos = [
      { cx: -120, cz: 60 },
      { cx: 220, cz: -180 }
    ];

    for (let i = 0; i < 10; i++) {
      const bando = centrosBandos[i % 2];
      const direcao = i % 2 === 0 ? 1 : -1;
      this.asasBrancas.push({
        centroX: bando.cx + random(-90, 90),
        centroZ: bando.cz + random(-90, 90),
        raioOrbitaX: random(240, 410),
        raioOrbitaZ: random(210, 370),
        altura: random(-205, -145),
        angulo: (i * TWO_PI) / 5 + random(-0.2, 0.2),
        velocidade: random(0.0085, 0.013) * direcao,
        faseAsa: random(TWO_PI)
      });
    }
  },

  // ==========================================
  // COLISÃO FÍSICA (JOGADOR E TATUS-BOLA)
  // ==========================================
  resolverColisoes(pos, raioJogador = 34) {
    for (let iter = 0; iter < 3; iter++) {
      // 1. Mandacarus, juazeiros e lajedos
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

      // 2. Tatus-bola em movimento
      for (const tatu of this.tatusBola) {
        const dx = pos.x - tatu.x;
        const dz = pos.z - tatu.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 24;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const empurrao = minDist - dist;
          pos.x += (dx / dist) * empurrao;
          pos.z += (dz / dist) * empurrao;
        }
      }
    }
  },

  atualizarMovimentoTatu(tatu, t) {
    const raioTatu = 20;
    const velocidadeMax = 1.35;

    const alvoX = tatu.centroX + Math.cos(tatu.angulo) * tatu.raioX;
    const alvoZ = tatu.centroZ + Math.sin(tatu.angulo) * tatu.raioZ;
    let dirX = alvoX - tatu.x;
    let dirZ = alvoZ - tatu.z;
    const distAlvo = Math.hypot(dirX, dirZ) || 1;

    tatu.angulo += distAlvo < 70 ? tatu.vel * 2.4 : tatu.vel * 0.45;
    dirX /= distAlvo;
    dirZ /= distAlvo;

    let desvioX = 0;
    let desvioZ = 0;
    let pertoObstaculo = false;

    for (const obs of this.colisores) {
      const dx = tatu.x - obs.x;
      const dz = tatu.z - obs.z;
      const distSq = dx * dx + dz * dz;
      const margem = obs.raio + raioTatu + 46;

      if (distSq < margem * margem) {
        const d = Math.sqrt(distSq) || 0.001;
        pertoObstaculo = true;
        const forca = Math.pow((margem - d) / margem, 1.5);
        const tangX = (-dz / d) * tatu.ladoDesvio;
        const tangZ = (dx / d) * tatu.ladoDesvio;
        desvioX += ((dx / d) * 1.1 + tangX * 1.6) * forca;
        desvioZ += ((dz / d) * 1.1 + tangZ * 1.6) * forca;
      }
    }

    if (!pertoObstaculo && Math.sin(t * 0.4 + tatu.fasePasso) > 0.96) {
      tatu.ladoDesvio *= -1;
    }

    let desejadoX = dirX + desvioX;
    let desejadoZ = dirZ + desvioZ;
    const mag = Math.hypot(desejadoX, desejadoZ) || 1;
    desejadoX = (desejadoX / mag) * velocidadeMax;
    desejadoZ = (desejadoZ / mag) * velocidadeMax;

    tatu.vx += (desejadoX - tatu.vx) * 0.08;
    tatu.vz += (desejadoZ - tatu.vz) * 0.08;

    tatu.x += tatu.vx;
    tatu.z += tatu.vz;

    for (let iter = 0; iter < 2; iter++) {
      for (const obs of this.colisores) {
        const dx = tatu.x - obs.x;
        const dz = tatu.z - obs.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioTatu + obs.raio;
        if (distSq < minDist * minDist) {
          const d = Math.sqrt(distSq) || 0.001;
          tatu.x += (dx / d) * (minDist - d);
          tatu.z += (dz / d) * (minDist - d);
        }
      }
    }

    if (Math.hypot(tatu.vx, tatu.vz) > 0.12) {
      const angVel = Math.atan2(tatu.vx, tatu.vz);
      const diff = Math.atan2(
        Math.sin(angVel - tatu.rotY),
        Math.cos(angVel - tatu.rotY)
      );
      tatu.rotY += diff * 0.08;
    }

    tatu.y = this.alturaTerreno(tatu.x, tatu.z);
  },

  // ==========================================
  // RENDERIZAÇÃO DA CENA 3D (NO STROKE)
  // ==========================================
  desenhar() {
    const t = millis() * 0.001;

    noStroke();
    background("#9ad1e8");

    // Iluminação intensa do semiárido nordestino
    ambientLight(152, 142, 126);
    directionalLight(255, 244, 212, 0.52, 1, -0.35);

    // 1. Terreno e leito seco do riacho
    this.desenharTerreno();

    // 2. Lajedos e vegetação rasteira seca
    this.desenharElementosSolo();

    // 3. Flora: Mandacarus e Juazeiros
    this.desenharMandacarus(t);
    this.desenharJuazeiros(t);

    // 4. Fauna: Tatus-bola e Asas-brancas
    this.atualizarEDesenharTatusBola(t);
    this.atualizarEDesenharAsasBrancas(t);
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

    fill("#8c837a");
    for (const ped of this.lajedos) {
      push();
      translate(ped.x, ped.y - ped.raio * 0.28, ped.z);
      rotateY(ped.rotY);
      ellipsoid(ped.raio, ped.raio * 0.52, ped.raio * 0.84, 8, 6);
      pop();
    }
  },

  desenharMandacarus(t) {
    noStroke();
    for (const m of this.mandacarus) {
      const est = m.estrutura;
      const balanco = Math.sin(t * 1.4 + m.faseVento) * 0.016;

      push();
      translate(m.x, m.y + 3, m.z);
      rotateY(m.rotY);
      rotateZ(balanco);

      // Coluna central com quinas verticais características do Mandacaru
      push();
      translate(0, -est.altura * 0.5, 0);
      fill("#3b7a37");
      cylinder(est.raio, est.altura, 8, 1);

      fill("#4f9446");
      box(est.raio * 2.18, est.altura * 0.98, est.raio * 0.42);
      rotateY(HALF_PI);
      box(est.raio * 2.18, est.altura * 0.98, est.raio * 0.42);
      pop();

      // Topo arredondado da coluna principal
      push();
      translate(0, -est.altura, 0);
      fill("#4f9446");
      sphere(est.raio * 0.96, 7, 5);
      pop();

      // Braços articulados do Mandacaru
      for (const b of est.bracos) {
        // Trecho horizontal saindo do tronco
        push();
        translate(b.baseSeg.mx, b.baseSeg.my, b.baseSeg.mz);
        rotateY(b.baseSeg.yaw);
        rotateX(b.baseSeg.tilt);
        fill(b.baseSeg.cor);
        cylinder(b.baseSeg.raio, b.baseSeg.comp, 7, 1);
        pop();

        // Cotovelo arredondado
        push();
        translate(b.cotovelo.x, b.cotovelo.y, b.cotovelo.z);
        fill("#3b7a37");
        sphere(b.cotovelo.r, 6, 5);
        pop();

        // Trecho vertical ascendente
        push();
        translate(b.topoSeg.mx, b.topoSeg.my, b.topoSeg.mz);
        rotateY(b.topoSeg.yaw);
        rotateX(b.topoSeg.tilt);
        fill(b.topoSeg.cor);
        cylinder(b.topoSeg.raio, b.topoSeg.comp, 7, 1);
        pop();

        // Ponta do braço + flor branca ou fruto vermelho
        push();
        translate(b.ponta.x, b.ponta.y, b.ponta.z);
        fill("#4f9446");
        sphere(b.ponta.r, 6, 5);

        if (b.ornamento === "flor") {
          translate(0, -b.ponta.r - 2.5, 0);
          fill("#fffdf0");
          ellipsoid(4.8, 3.2, 4.8, 6, 4);
          translate(0, -1.2, 0);
          fill("#fbc02d");
          sphere(1.8, 5, 4);
        } else if (b.ornamento === "fruto") {
          translate(b.ponta.r * 0.7, -1, 0);
          fill("#c62828");
          ellipsoid(2.6, 3.6, 2.6, 5, 4);
        }
        pop();
      }

      pop();
    }
  },

  desenharJuazeiros(t) {
    noStroke();
    for (const j of this.juazeiros) {
      const balanco = Math.sin(t * 1.6 + j.faseVento) * 0.024;

      push();
      translate(j.x, j.y + 3, j.z);
      rotateY(j.rotY);
      rotateZ(balanco);

      const segs = j.estrutura.segmentos;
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

      const copas = j.estrutura.copas;
      for (let i = 0; i < copas.length; i++) {
        const c = copas[i];
        push();
        translate(c.x, c.y, c.z);
        fill(c.cor);
        ellipsoid(c.rx, c.ry, c.rz, 8, 6);
        pop();
      }

      const frutos = j.estrutura.frutos;
      if (frutos.length > 0) {
        fill("#fdd835");
        for (let i = 0; i < frutos.length; i++) {
          const f = frutos[i];
          push();
          translate(f.x, f.y, f.z);
          sphere(2.4, 5, 4);
          pop();
        }
      }

      pop();
    }
  },

  atualizarEDesenharTatusBola(t) {
    noStroke();
    for (const tatu of this.tatusBola) {
      this.atualizarMovimentoTatu(tatu, t);

      const ciclo = t * 10.5 + tatu.fasePasso;
      const gingado = Math.sin(ciclo) * 0.06;

      push();
      translate(tatu.x, tatu.y - 9.5, tatu.z);
      rotateY(tatu.rotY);
      rotateZ(gingado);

      // Carapaça principal arredondada
      fill("#5c4d42");
      ellipsoid(9.2, 8.2, 13.5, 10, 7);

      // Três cintas móveis características do tatu-bola
      fill("#8d7b6d");
      for (const offsetZ of [-2.4, 0, 2.4]) {
        push();
        translate(0, -0.4, offsetZ);
        ellipsoid(9.5, 8.4, 1.1, 10, 6);
        pop();
      }

      // Cabeça e focinho afilado
      push();
      translate(0, 1.5, 13);
      fill("#7a685b");
      ellipsoid(4.2, 3.8, 6.5, 7, 5);

      // Ponta do focinho
      translate(0, 0.8, 5);
      fill("#4a3d34");
      sphere(1.6, 5, 4);

      // Orelhas grandes voltadas para trás
      fill("#6b5a4e");
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 3.4, -3.8, -4.5);
        rotateZ(lado * 0.35);
        rotateX(-0.3);
        ellipsoid(1.3, 3.4, 1.0, 5, 4);
        pop();
      }
      pop();

      // Cauda cônica curta
      push();
      translate(0, 2.5, -13);
      rotateX(HALF_PI + 0.35);
      translate(0, -4.5, 0);
      fill("#6b5a4e");
      cone(2.2, 9, 6);
      pop();

      // 4 patas curtas correndo
      const patas = [
        { x: -5.2, z: 6.5, fase: 0 },
        { x: 5.2, z: 6.5, fase: PI },
        { x: -5.2, z: -6.5, fase: PI },
        { x: 5.2, z: -6.5, fase: 0 }
      ];
      fill("#4a3d34");
      for (const p of patas) {
        push();
        translate(p.x, 4.5, p.z);
        rotateX(Math.sin(ciclo + p.fase) * 0.55);
        translate(0, 3, 0);
        cylinder(1.9, 6, 5, 1);
        pop();
      }

      pop();
    }
  },

  atualizarEDesenharAsasBrancas(t) {
    noStroke();
    for (const ave of this.asasBrancas) {
      ave.angulo += ave.velocidade;

      const x = ave.centroX + Math.cos(ave.angulo) * ave.raioOrbitaX;
      const z = ave.centroZ + Math.sin(ave.angulo) * ave.raioOrbitaZ;
      const y = ave.altura + Math.sin(t * 2.2 + ave.faseAsa) * 8;

      const proxX =
        ave.centroX + Math.cos(ave.angulo + ave.velocidade) * ave.raioOrbitaX;
      const proxZ =
        ave.centroZ + Math.sin(ave.angulo + ave.velocidade) * ave.raioOrbitaZ;
      const rotY = Math.atan2(proxX - x, proxZ - z);
      const batidaAsa = Math.sin(t * 11 + ave.faseAsa) * 0.65;

      push();
      translate(x, y, z);
      rotateY(rotY);
      rotateZ(ave.velocidade > 0 ? -0.22 : 0.22);

      // Corpo acinzentado com peito lilás-suave
      fill("#786c70");
      ellipsoid(4.4, 4.0, 11.5, 7, 5);
      translate(0, 1.4, 1.5);
      fill("#9e8f94");
      ellipsoid(3.8, 3.0, 8.5, 6, 4);

      // Cabeça e bico
      push();
      translate(0, -2.5, 9.5);
      fill("#786c70");
      sphere(3.5, 6, 5);
      translate(0, 0.6, 3.5);
      fill("#292524");
      rotateX(HALF_PI + 0.2);
      cone(1.4, 3.8, 5);
      pop();

      // Cauda
      push();
      translate(0, -0.8, -15);
      rotateX(HALF_PI);
      fill("#4a4448");
      cone(2.8, 14, 5);
      pop();

      // Asas articuladas com a faixa branca característica (asa-branca)
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 3.2, -1.6, 1.5);
        rotateZ(lado * batidaAsa);

        // Parte principal da asa
        push();
        translate(lado * 10.5, 0, -1.2);
        fill("#63585c");
        box(20, 1.1, 8.5);
        pop();

        // Faixa branca visível na borda da asa
        push();
        translate(lado * 11.5, -0.2, 2.4);
        fill("#ffffff");
        box(18, 1.2, 2.4);
        pop();

        pop();
      }

      pop();
    }
  }
};