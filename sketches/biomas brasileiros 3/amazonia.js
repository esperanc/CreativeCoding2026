const CenaAmazonia = {
  arvores: [],
  arbustos: [],
  pedras: [],
  colisores: [],
  vitoriasRegias: [],
  cardumes: [],
  araras: [],
  oncas: [],
  malhaTerreno: [], 
  texturaOnca: null,
  limiteMundo: 1200,
  nivelAgua: 6,
  
  ponte: {
    x: 150,
    z: 160,
    meioComprimento: 195, // Comprimento total: 390 (apoia nas duas margens)
    meiaLargura: 40,      // Largura total: 80
    alturaArco: 22,
    yEsq: -2,
    yDir: -2
  },
  
  // Traçado sinuoso do rio ao longo do eixo Z
  centroRioX(z) {
    return Math.sin(z * 0.0028) * 190 + Math.cos(z * 0.0014) * 70;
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

  // Relevo esculpido determinístico (Y negativo = acima, Y positivo = abaixo)
  // Relevo do solo/leito do rio sem a ponte
  alturaSolo(x, z) {
    const distRio = Math.abs(x - this.centroRioX(z));

    if (distRio < 145) {
      const t = distRio / 145;
      const perfilCalha = Math.cos(t * Math.PI * 0.5);
      return 32 * perfilCalha - 2 * (1 - perfilCalha);
    }

    const fatorMargem = Math.min(1, (distRio - 145) / 220);

    const morroNoroeste = -78 * Math.exp(-((x + 560) ** 2 + (z + 480) ** 2) / 145000);
    const morroNordeste = -68 * Math.exp(-((x - 660) ** 2 + (z + 360) ** 2) / 135000);
    const morroSudoeste = -72 * Math.exp(-((x + 520) ** 2 + (z - 460) ** 2) / 150000);
    const morroSudeste = -62 * Math.exp(-((x - 680) ** 2 + (z - 420) ** 2) / 130000);
    const ondulacao =
      -14 * (Math.sin(x * 0.0055) * Math.cos(z * 0.0055) + 1) * 0.5;

    return (morroNoroeste + morroNordeste + morroSudoeste + morroSudeste + ondulacao) * fatorMargem;
  },

  // Altura caminhável (considera o tabuleiro da ponte quando o jogador está sobre ela)
  alturaTerreno(x, z) {
    const solo = this.alturaSolo(x, z);
    if (this.estaSobrePonte(x, z)) {
      return Math.min(solo, this.alturaPonte(x));
    }
    return solo;
  },

  iniciar() {
    this.ponte.x = this.centroRioX(this.ponte.z);
    this.ponte.yEsq = this.alturaSolo(this.ponte.x - this.ponte.meioComprimento, this.ponte.z);
    this.ponte.yDir = this.alturaSolo(this.ponte.x + this.ponte.meioComprimento, this.ponte.z);
    
    if (!this.texturaOnca) {
      this.criarTexturaOnca();
    }
    
    this.arvores = [];
    this.arbustos = [];
    this.pedras = [];
    this.colisores = [];
    this.vitoriasRegias = [];
    this.cardumes = [];
    this.araras = [];
    this.oncas = [];

    this.construirMalhaTerreno();
    this.popularFloresta();
    this.popularRio();
    this.popularFauna();
  },

  construirMalhaTerreno() {
    this.malhaTerreno = [];
    const lim = this.limiteMundo;
    const passo = 50;

    for (let z = -lim; z < lim; z += passo) {
      const faixa = [];
      for (let x = -lim; x <= lim; x += passo) {
        for (const pz of [z, z + passo]) {
          const py = this.alturaSolo(x, pz);
          const distRio = Math.abs(x - this.centroRioX(pz));

          let r, g, b;
          if (py > this.nivelAgua + 2) {
            // Fundo arenoso/barrento do rio
            r = 112; g = 92; b = 60;
          } else if (distRio < 168) {
            // Margem úmida
            r = 66; g = 88; b = 46;
          } else if (py < -38) {
            // Topo das colinas iluminado
            r = 52; g = 104; b = 42;
          } else {
            // Solo denso da floresta
            r = 35; g = 74; b = 33;
          }

          faixa.push({ x, y: py, z: pz, r, g, b });
        }
      }
      this.malhaTerreno.push(faixa);
    }
  },
  criarTexturaOnca() {
    const tam = 128;
    const g = createGraphics(tam, tam);
    g.noStroke();

    // Base dourada da pelagem
    g.background("#d88c22");

    // Textura sutil de pelos
    for (let i = 0; i < 450; i++) {
      g.fill(random() > 0.5 ? "rgba(255, 224, 150, 0.14)" : "rgba(120, 65, 10, 0.14)");
      g.rect(random(tam), random(tam), 3, 1.2);
    }

    // Rosetas típicas da onça-pintada (com repetição nas bordas para emendar perfeitamente)
    const numRosetas = 26;
    for (let i = 0; i < numRosetas; i++) {
      const rx = random(tam);
      const ry = random(tam);
      const raio = random(6.5, 10.5);
      const temPontoCentral = random() > 0.45;

      // Desenha nas 9 cópias vizinhas para o padrão ser contínuo (tileable)
      for (const ox of [-tam, 0, tam]) {
        for (const oy of [-tam, 0, tam]) {
          const cx = rx + ox;
          const cy = ry + oy;
          if (cx < -20 || cx > tam + 20 || cy < -20 || cy > tam + 20) continue;

          // Miolo âmbar mais escuro da roseta
          g.fill("#b56812");
          g.circle(cx, cy, raio * 1.45);

          // Anel irregular de manchas pretas ao redor
          g.fill("#23150d");
          const petalas = 5;
          for (let p = 0; p < petalas; p++) {
            const ang = (p * TWO_PI) / petalas + (i * 0.7);
            const px = cx + Math.cos(ang) * (raio * 0.78);
            const py = cy + Math.sin(ang) * (raio * 0.78);
            g.ellipse(px, py, raio * 0.72, raio * 0.52);
          }

          // Pintinha interna característica da onça-pintada
          if (temPontoCentral) {
            g.circle(cx, cy, raio * 0.38);
          }
        }
      }
    }

    // Pequenas pintas pretas sólidas entre as rosetas
    g.fill("#23150d");
    for (let i = 0; i < 32; i++) {
      const sx = random(tam);
      const sy = random(tam);
      const sr = random(2.2, 3.8);
      for (const ox of [-tam, 0, tam]) {
        for (const oy of [-tam, 0, tam]) {
          g.circle(sx + ox, sy + oy, sr);
        }
      }
    }

    this.texturaOnca = g;
  },
  popularFloresta() {
    const lim = this.limiteMundo - 80;
    let tentativas = 0;

    // 1. Árvores densas (Sumaúmas, Copas Estratificadas e Palmeiras)
    while (this.arvores.length < 115 && tentativas < 2000) {
      tentativas++;
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distRio = Math.abs(x - this.centroRioX(z));

      // Mantém leito do rio livre e garante área de nascimento limpa perto de (0, 380)
      if (distRio < 152) continue;
      if (
        Math.abs(x - this.ponte.x) < this.ponte.meioComprimento + 75 &&
        Math.abs(z - this.ponte.z) < this.ponte.meiaLargura + 65
      ) {
        continue;
      }
      if (Math.hypot(x - 0, z - 380) < 95) continue;

      // Evita sobreposição entre troncos
      if (this.colisores.some((c) => Math.hypot(c.x - x, c.z - z) < 55)) continue;

      const y = this.alturaTerreno(x, z);
      const pertoRio = distRio < 215;
      const tipo = pertoRio && random() < 0.45 ? "palmeira" : random() < 0.35 ? "sumauma" : "copa";

      const raioTronco = tipo === "palmeira" ? random(6, 9) : tipo === "sumauma" ? random(16, 23) : random(11, 16);
      const altura = tipo === "palmeira" ? random(130, 195) : tipo === "sumauma" ? random(220, 310) : random(150, 235);

      this.arvores.push({
        x,
        y,
        z,
        tipo,
        raioTronco,
        altura,
        raioCopa: random(62, 108),
        corCopa: random(["#1b5e20", "#256d27", "#2e7d32", "#1e4d23", "#33691e"]),
        corCopaSec: random(["#388e3c", "#43a047", "#2e7d32"]),
        faseVento: random(TWO_PI),
        amplitudeVento: random(0.025, 0.055)
      });

      this.colisores.push({
        x,
        z,
        raio: raioTronco + 14
      });
    }

    // 2. Pedras musgosas e arbustos rasteiros (samambaias)
    for (let i = 0; i < 65; i++) {
      const x = random(-lim, lim);
      const z = random(-lim, lim);
      const distRio = Math.abs(x - this.centroRioX(z));
      if (distRio < 138 || Math.hypot(x - 0, z - 380) < 80) continue;

      const y = this.alturaTerreno(x, z);
      if (i < 22) {
        const raio = random(18, 32);
        this.pedras.push({ x, y, z, raio, rotY: random(TWO_PI) });
        this.colisores.push({ x, z, raio: raio * 0.85 });
      } else {
        this.arbustos.push({
          x,
          y,
          z,
          tamanho: random(18, 34),
          cor: random(["#2e7d32", "#388e3c", "#558b2f"]),
          fase: random(TWO_PI)
        });
      }
    }
  },

  popularRio() {
    // 1. Vitórias-régias flutuando nas áreas mais calmas perto das margens
    for (let i = 0; i < 28; i++) {
      const z = random(-1050, 1050);
      const lado = random() < 0.5 ? -1 : 1;
      const x = this.centroRioX(z) + lado * random(38, 92);

      this.vitoriasRegias.push({
        x,
        z,
        raio: random(16, 28),
        temFlor: random() < 0.45,
        corFlor: random(["#fff5f7", "#f8bbd0", "#ffffff"]),
        fase: random(TWO_PI)
      });
    }

    // 2. Cardumes de peixes nadando dentro do rio
    const coresCardumes = [
      { corpo: "#d4af37", barbatana: "#e65100" }, // Dourado / Tucunaré
      { corpo: "#90caf9", barbatana: "#ef5350" }, // Tetra / Piaba
      { corpo: "#80cbc4", barbatana: "#ffca28" }, // Acará / Lambari
      { corpo: "#cfd8dc", barbatana: "#d84315" }  // Piraputanga
    ];

    for (let c = 0; c < 4; c++) {
      const zInicial = -800 + c * 480;
      const direcao = c % 2 === 0 ? 1 : -1;
      const deslocX = random(-45, 45);
      const membros = [];

      for (let p = 0; p < 8; p++) {
        membros.push({
          offX: random(-26, 26),
          offY: random(10, 21),
          offZ: random(-34, 34),
          tamanho: random(7, 11),
          fase: random(TWO_PI)
        });
      }

      this.cardumes.push({
        z: zInicial,
        direcao,
        deslocX,
        velocidade: random(1.1, 1.8),
        paleta: coresCardumes[c % coresCardumes.length],
        membros
      });
    }
  },

  popularFauna() {
    // 1. Araras voando acima das copas e do rio
    const tiposArara = [
      { corpo: "#d32f2f", asa: "#1565c0", detalhe: "#fbc02d" }, // Arara-vermelha
      { corpo: "#0277bd", asa: "#0288d1", detalhe: "#fdd835" }  // Arara-canindé
    ];

    for (let i = 0; i < 8; i++) {
      const estilo = tiposArara[i % 2];
      this.araras.push({
        centroX: random(-350, 350),
        centroZ: random(-450, 450),
        raioOrbitaX: random(220, 420),
        raioOrbitaZ: random(200, 380),
        altura: random(-225, -165),
        angulo: random(TWO_PI),
        velocidade: random(0.008, 0.014) * (i % 2 === 0 ? 1 : -1),
        faseAsa: random(TWO_PI),
        estilo
      });
    }

    // 2. Onças-pintadas patrulhando as margens da floresta
    const rotasOncas = [
      { centroX: -320, centroZ: 120, raioX: 140, raioZ: 170, vel: 0.006 },
      { centroX: 430, centroZ: -140, raioX: 130, raioZ: 160, vel: -0.0055 },
      { centroX: -360, centroZ: -380, raioX: 120, raioZ: 130, vel: 0.0065 }
    ];

    for (const r of rotasOncas) {
      const ang = random(TWO_PI);
      const x = r.centroX + Math.cos(ang) * r.raioX;
      const z = r.centroZ + Math.sin(ang) * r.raioZ;
      this.oncas.push({
        ...r,
        angulo: ang,
        x,
        y: this.alturaTerreno(x, z),
        z,
        rotY: 0,
        fasePasso: random(TWO_PI)
      });
    }
  },

  // ==========================================
  // COLISÃO COM OBJETOS, ANIMAIS E RIO FUNDO
  // ==========================================
  // Substitua o método resolverColisoes completo:
  resolverColisoes(pos, raioJogador = 34) {
    // 3 iterações evitam atravessar um tronco ao escorregar por outro próximo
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

      // 2. Onças em movimento
      for (const onca of this.oncas) {
        const dx = pos.x - onca.x;
        const dz = pos.z - onca.z;
        const distSq = dx * dx + dz * dz;
        const minDist = raioJogador + 38;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const empurrao = minDist - dist;
          pos.x += (dx / dist) * empurrao;
          pos.z += (dz / dist) * empurrao;
        }
      }
    }

    // 3. Impede entrar na água profunda (exceto ao atravessar sobre a ponte)
    if (!this.estaSobrePonte(pos.x, pos.z)) {
      const hChao = this.alturaSolo(pos.x, pos.z);
      if (hChao > this.nivelAgua + 2) {
        const centroX = this.centroRioX(pos.z);
        const lado = pos.x >= centroX ? 1 : -1;
        const profundidadeExtra = hChao - (this.nivelAgua + 2);
        pos.x += lado * Math.min(14, profundidadeExtra * 1.4);
      }
    }

    // 4. Guarda-corpos laterais da ponte (impede cair no rio ou atravessar pela lateral)
    const dxPonte = Math.abs(pos.x - this.ponte.x);
    const dzPonte = pos.z - this.ponte.z;
    if (dxPonte < this.ponte.meioComprimento - 10) {
      const limiteInternoZ = this.ponte.meiaLargura - 16;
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
  desenharPonte() {
    noStroke();
    const { x: cx, z: cz, meioComprimento: meioC, meiaLargura: meioL } = this.ponte;
    const totalTabuas = 34;
    const larguraPiso = meioL * 1.85;

    // 1. Estacas verticais fincadas no leito do rio e nas margens
    for (const u of [-0.82, -0.5, -0.17, 0.17, 0.5, 0.82]) {
      const px = cx + u * meioC;
      const pyTopo = this.alturaPonte(px) + 2;
      const alturaEstaca = 46 - pyTopo;

      for (const lado of [-1, 1]) {
        push();
        translate(px, pyTopo + alturaEstaca / 2, cz + lado * (meioL - 6));
        fill("#3e2723");
        cylinder(4.8, alturaEstaca);
        pop();
      }
    }

    // 2. Tabuleiro de tábuas de madeira acompanhando a curvatura do arco
    const tonsMadeira = ["#6d4c41", "#5d4037", "#795548", "#654321"];
    for (let i = 0; i < totalTabuas; i++) {
      const t = (i + 0.5) / totalTabuas;
      const px = cx - meioC + t * (meioC * 2);
      const py = this.alturaPonte(px);

      // Inclinação local da rampa/arco
      const pyAnt = this.alturaPonte(px - 4);
      const pyProx = this.alturaPonte(px + 4);
      const inclinacaoZ = Math.atan2(pyProx - pyAnt, 8);

      push();
      translate(px, py + 1.5, cz);
      rotateZ(inclinacaoZ);
      fill(tonsMadeira[i % tonsMadeira.length]);
      box(10.2, 3.2, larguraPiso);
      pop();
    }

    // 3. Longarinas inferiores e corrimãos laterais (postes + travessas)
    const numPostes = 9;
    const posPostes = [];
    for (let i = 0; i < numPostes; i++) {
      const px = cx - meioC + (i / (numPostes - 1)) * (meioC * 2);
      posPostes.push({ x: px, y: this.alturaPonte(px) });
    }

    for (const lado of [-1, 1]) {
      const pz = cz + lado * (meioL - 4);

      // Postes verticais do guarda-corpo
      for (const p of posPostes) {
        push();
        translate(p.x, p.y - 14, pz);
        fill("#4e342e");
        box(4.5, 30, 4.5);
        pop();
      }

      // Travessas entre postes (longarina da base, travessa média e corrimão superior)
      for (let i = 0; i < posPostes.length - 1; i++) {
        const p1 = posPostes[i];
        const p2 = posPostes[i + 1];
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5;
        const distSeg = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const angSeg = Math.atan2(p2.y - p1.y, p2.x - p1.x);

        // Longarina estrutural sob as tábuas
        push();
        translate(mx, my + 4.2, cz + lado * (meioL - 9));
        rotateZ(angSeg);
        fill("#3e2723");
        box(distSeg + 2, 4.5, 5);
        pop();

        // Corrimão superior
        push();
        translate(mx, my - 27, pz);
        rotateZ(angSeg);
        fill("#6d4c41");
        box(distSeg + 3, 3.5, 4);
        pop();

        // Travessa intermediária
        push();
        translate(mx, my - 14, pz);
        rotateZ(angSeg);
        fill("#5d4037");
        box(distSeg + 2, 2.6, 3);
        pop();
      }
    }
  },
  // ==========================================
  // RENDERIZAÇÃO DA CENA 3D (NO STROKE)
  // ==========================================
  desenhar() {
    const t = millis() * 0.001;

    noStroke();
    background("#7ec4a8");

    // Iluminação tropical úmida
    ambientLight(125, 138, 128);
    directionalLight(255, 246, 224, 0.45, 1, -0.35);
    directionalLight(110, 175, 155, -0.5, 0.4, 0.5);

    // 1. Terreno com relevo e leito do rio
    this.desenharTerreno();

    // 2. Cardumes de peixes (desenhados ANTES da água transparente para serem visíveis)
    this.atualizarEDesenharCardumes(t);

    // 3. Vitórias-régias na superfície do rio
    this.desenharVitoriasRegias(t);

    // 4. Pedras e arbustos rasteiros com balanço de vento
    this.desenharPedrasEArbustos(t);
    this.desenharPonte();
    // 5. Mata densa com movimento de vento
    this.desenharMataDensa(t);

    // 6. Fauna animada: Onças e Araras
    this.atualizarEDesenharOncas(t);
    this.atualizarEDesenharAraras(t);

    // 7. Elementos translúcidos por último: Água do rio e Ondinhas brancas do vento
    this.desenharRioTransparente(t);
  },

  desenharTerreno() {
    noStroke();
    for (const faixa of this.malhaTerreno) {
      beginShape(TRIANGLE_STRIP);
      for (const v of faixa) {
        fill(v.r, v.g, v.b);
        vertex(v.x, v.y, v.z);
      }
      endShape();
    }
  },

  desenharPedrasEArbustos(t) {
    noStroke();
    for (const p of this.pedras) {
      push();
      translate(p.x, p.y - p.raio * 0.35, p.z);
      rotateY(p.rotY);
      fill("#607d8b");
      ellipsoid(p.raio, p.raio * 0.65, p.raio * 0.85);
      // Musgo no topo da pedra
      translate(0, -p.raio * 0.35, 0);
      fill("#4a7c36");
      ellipsoid(p.raio * 0.72, p.raio * 0.25, p.raio * 0.62);
      pop();
    }

    for (const arb of this.arbustos) {
      const vento = Math.sin(t * 2.2 + arb.fase + arb.x * 0.005) * 0.08;
      push();
      translate(arb.x, arb.y, arb.z);
      rotateZ(vento);
      fill(arb.cor);
      for (let f = 0; f < 5; f++) {
        push();
        rotateY((f * TWO_PI) / 5);
        rotateX(0.45);
        translate(0, -arb.tamanho * 0.45, 0);
        ellipsoid(arb.tamanho * 0.22, arb.tamanho * 0.55, arb.tamanho * 0.12);
        pop();
      }
      pop();
    }
  },

  desenharMataDensa(t) {
    noStroke();
    for (const a of this.arvores) {
      // Onda de vento viajando pela floresta
      const rajada =
        Math.sin(t * 1.7 + a.x * 0.0035 + a.z * 0.0035 + a.faseVento) *
        a.amplitudeVento;
      const rajadaLateral =
        Math.cos(t * 1.3 + a.z * 0.004 + a.faseVento) * (a.amplitudeVento * 0.6);

      push();
      translate(a.x, a.y + 4, a.z);

      if (a.tipo === "palmeira") {
        // Tronco fino inclinado suavemente com o vento
        rotateZ(rajada * 1.4);
        rotateX(rajadaLateral * 1.4);
        translate(0, -a.altura / 2, 0);
        fill("#6d4c41");
        cylinder(a.raioTronco, a.altura);

        // Coroa de folhas de palmeira balançando
        translate(0, -a.altura / 2, 0);
        fill("#2e7d32");
        for (let f = 0; f < 7; f++) {
          push();
          rotateY((f * TWO_PI) / 7);
          rotateZ(0.85 + Math.sin(t * 3 + a.faseVento + f) * 0.08);
          translate(0, -28, 0);
          ellipsoid(8, 34, 4);
          pop();
        }
      } else {
        // Tronco firme com raízes sapopemas na base
        fill("#4e342e");
        push();
        translate(0, -a.altura / 2, 0);
        cylinder(a.raioTronco, a.altura);
        pop();

        // Raízes na base
        for (let r = 0; r < 4; r++) {
          push();
          rotateY((r * HALF_PI) + 0.4);
          translate(a.raioTronco * 0.8, -16, 0);
          rotateZ(-0.35);
          box(a.raioTronco * 0.9, 34, 6);
          pop();
        }

        // Copa articulada no topo que balança com o vento
        translate(0, -a.altura, 0);
        rotateZ(rajada);
        rotateX(rajadaLateral);

        fill(a.corCopa);
        ellipsoid(a.raioCopa, a.raioCopa * 0.68, a.raioCopa * 0.95);

        // Camada superior de folhagem
        translate(a.raioCopa * 0.22, -a.raioCopa * 0.32, -a.raioCopa * 0.12);
        fill(a.corCopaSec);
        ellipsoid(a.raioCopa * 0.68, a.raioCopa * 0.48, a.raioCopa * 0.65);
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

      const baseX = this.centroRioX(cardume.z) + cardume.deslocX;
      // Tangente do rio para orientar os peixes na direção do nado
      const proxZ = cardume.z + cardume.direcao * 12;
      const proxX = this.centroRioX(proxZ) + cardume.deslocX;
      const anguloNado = Math.atan2(proxX - baseX, proxZ - cardume.z);

      for (const peixe of cardume.membros) {
        const px = baseX + peixe.offX + Math.sin(t * 2.2 + peixe.fase) * 6;
        const pz = cardume.z + peixe.offZ;
        const py = this.nivelAgua + peixe.offY + Math.sin(t * 3 + peixe.fase) * 1.5;
        const nadoCauda = Math.sin(t * 11 + peixe.fase) * 0.38;

        push();
        translate(px, py, pz);
        rotateY(anguloNado);

        // Corpo do peixe
        fill(cardume.paleta.corpo);
        ellipsoid(peixe.tamanho * 0.36, peixe.tamanho * 0.48, peixe.tamanho);

        // Cauda articulada
        translate(0, 0, -peixe.tamanho * 0.95);
        rotateY(nadoCauda);
        fill(cardume.paleta.barbatana);
        cone(peixe.tamanho * 0.36, peixe.tamanho * 0.65);
        pop();
      }
    }
  },

  desenharVitoriasRegias(t) {
    noStroke();
    for (const vr of this.vitoriasRegias) {
      const ondaY = Math.sin(t * 2.4 + vr.z * 0.03 + vr.fase) * 1.1;

      push();
      translate(vr.x, this.nivelAgua - 0.8 + ondaY, vr.z);
      rotateY(vr.fase + Math.sin(t * 0.6 + vr.fase) * 0.12);

      // Disco verde da vitória-régia
      fill("#2e7d32");
      cylinder(vr.raio, 2.2);

      // Borda elevada característica
      fill("#558b2f");
      rotateX(HALF_PI);
      torus(vr.raio - 1, 1.8, 16, 6);

      // Flor amazônica opcional sobre a folha
      if (vr.temFlor) {
        rotateX(-HALF_PI);
        translate(vr.raio * 0.25, -3.5, 0);
        fill(vr.corFlor);
        sphere(4.2);
        fill("#fbc02d");
        translate(0, -2.5, 0);
        sphere(2);
      }
      pop();
    }
  },

  desenharRioTransparente(t) {
    noStroke();
    const lim = this.limiteMundo;
    const passoZ = 60;
    const larguraMeia = 148;
    const fatiasX = 8;

    // 1. Lâmina d'água semitransparente com ondulação
    for (let z = -lim; z < lim; z += passoZ) {
      const cx1 = this.centroRioX(z);
      const cx2 = this.centroRioX(z + passoZ);

      beginShape(TRIANGLE_STRIP);
      for (let i = 0; i <= fatiasX; i++) {
        const u = (i / fatiasX) * 2 - 1; // -1 a +1
        const x1 = cx1 + u * larguraMeia;
        const x2 = cx2 + u * larguraMeia;

        const onda1 =
          Math.sin(z * 0.035 - t * 3.0 + u * 2.5) * 1.4 +
          Math.cos(z * 0.02 + t * 2.0) * 0.7;
        const onda2 =
          Math.sin((z + passoZ) * 0.035 - t * 3.0 + u * 2.5) * 1.4 +
          Math.cos((z + passoZ) * 0.02 + t * 2.0) * 0.7;

        // Mais transparente nas margens rasas e mais denso no centro
        const alfa = 115 + (1 - Math.abs(u)) * 55;
        fill(16, 132, 122, alfa);
        vertex(x1, this.nivelAgua + onda1, z);
        vertex(x2, this.nivelAgua + onda2, z + passoZ);
      }
      endShape();
    }

    // 2. Reflexos claros de correnteza deslizando sobre a água
    for (let i = 0; i < 24; i++) {
      const zCorrente = (((i * 105 + t * 85) % (lim * 2)) + lim * 2) % (lim * 2) - lim;
      const offsetLateral = Math.sin(i * 2.3) * 85;
      const xCorrente = this.centroRioX(zCorrente) + offsetLateral;

      push();
      translate(xCorrente, this.nivelAgua - 1.3, zCorrente);
      fill(224, 247, 250, 95);
      ellipsoid(6 + Math.sin(t * 3 + i) * 2, 0.5, 26);
      pop();
    }
  },

  atualizarEDesenharOncas(t) {
    noStroke();
    const raioOnca = 26;

    for (const onca of this.oncas) {
      if (onca.vx === undefined) {
        onca.vx = 0;
        onca.vz = 0;
        onca.ladoDesvio = 1;
      }

      // 1. Ponto alvo da rota (avança mais devagar enquanto contorna algo)
      const alvoX = onca.centroX + Math.cos(onca.angulo) * onca.raioX;
      const alvoZ = onca.centroZ + Math.sin(onca.angulo) * onca.raioZ;
      let dirX = alvoX - onca.x;
      let dirZ = alvoZ - onca.z;
      const distAlvo = Math.hypot(dirX, dirZ) || 1;

      onca.angulo += distAlvo < 80 ? onca.vel * 2.5 : onca.vel * 0.45;

      dirX /= distAlvo;
      dirZ /= distAlvo;

      // 2. Desvio tangencial suave ao redor de troncos e pedras
      let desvioX = 0;
      let desvioZ = 0;
      let pertoDeObstaculo = false;

      for (const obs of this.colisores) {
        const dx = onca.x - obs.x;
        const dz = onca.z - obs.z;
        const d = Math.hypot(dx, dz) || 0.001;
        const margem = obs.raio + raioOnca + 55;

        if (d < margem) {
          pertoDeObstaculo = true;
          const forca = Math.pow((margem - d) / margem, 1.5);
          const tangX = (-dz / d) * onca.ladoDesvio;
          const tangZ = (dx / d) * onca.ladoDesvio;
          desvioX += ((dx / d) * 1.1 + tangX * 1.6) * forca;
          desvioZ += ((dz / d) * 1.1 + tangZ * 1.6) * forca;
        }
      }

      if (!pertoDeObstaculo && Math.sin(t * 0.4 + onca.fasePasso) > 0.96) {
        onca.ladoDesvio *= -1;
      }

      const cxRio = this.centroRioX(onca.z);
      const distRio = Math.abs(onca.x - cxRio);
      if (distRio < 170) {
        const lado = onca.x >= cxRio ? 1 : -1;
        desvioX += lado * ((170 - distRio) / 30);
      }

      // 3. Inércia na velocidade para eliminar qualquer vibração
      let desejadoX = dirX + desvioX;
      let desejadoZ = dirZ + desvioZ;
      const magDesejado = Math.hypot(desejadoX, desejadoZ) || 1;
      const velocidadeOnca = 1.5;

      desejadoX = (desejadoX / magDesejado) * velocidadeOnca;
      desejadoZ = (desejadoZ / magDesejado) * velocidadeOnca;

      onca.vx += (desejadoX - onca.vx) * 0.08;
      onca.vz += (desejadoZ - onca.vz) * 0.08;

      onca.x += onca.vx;
      onca.z += onca.vz;

      // 4. Colisão rígida com obstáculos
      for (let iter = 0; iter < 3; iter++) {
        for (const obs of this.colisores) {
          const dx = onca.x - obs.x;
          const dz = onca.z - obs.z;
          const d = Math.hypot(dx, dz) || 0.001;
          const minDist = raioOnca + obs.raio;
          if (d < minDist) {
            onca.x += (dx / d) * (minDist - d);
            onca.z += (dz / d) * (minDist - d);
          }
        }
      }

      // 5. Rotação acompanhando a velocidade suavizada
      if (Math.hypot(onca.vx, onca.vz) > 0.15) {
        const anguloVel = Math.atan2(onca.vx, onca.vz);
        const diffAng = Math.atan2(
          Math.sin(anguloVel - onca.rotY),
          Math.cos(anguloVel - onca.rotY)
        );
        onca.rotY += diffAng * 0.08;
      }
      onca.y = this.alturaTerreno(onca.x, onca.z);

      const ciclo = t * 6.5 + onca.fasePasso;
      const balancoCorpo = Math.abs(Math.sin(ciclo)) * 1.8;

      push();
      translate(onca.x, onca.y - 21 - balancoCorpo, onca.z);
      rotateY(onca.rotY);

      // Tronco musculoso com textura de rosetas
      push();
      rotateX(HALF_PI);
      texture(this.texturaOnca);
      ellipsoid(11, 26, 10);
      pop();
      // Cabeça com textura e focinho liso
      push();
      translate(0, -6, 26);
      rotateY(Math.sin(t * 1.8 + onca.fasePasso) * 0.22);
      texture(this.texturaOnca);
      sphere(9.5);

      // Focinho claro (o fill() desativa a textura automaticamente)
      translate(0, 2, 7.5);
      fill("#f3d5a5");
      ellipsoid(5.2, 4.2, 5);

      // Nariz
      fill("#212121");
      translate(0, -1.5, 4.5);
      sphere(1.6);
      pop();

      // Orelhas
      fill("#23150d");
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 6.5, -14, 24);
        sphere(2.5);
        pop();
      }

      // 4 patas articuladas com textura de pelagem
      // 4 patas articuladas conectadas ao tronco com ombros/quadris
      const patas = [
        { x: -5.8, z: 13.5, fase: 0 },
        { x: 5.8, z: 13.5, fase: PI },
        { x: -5.8, z: -13.5, fase: PI },
        { x: 5.8, z: -13.5, fase: 0 }
      ];
      for (const p of patas) {
        push();
        translate(p.x, 3, p.z);
        texture(this.texturaOnca);

        // Articulação do ombro/quadril fundida ao tronco
        sphere(4.3);

        // Perna articulada descendo até o chão (y = 3 + 18 = 21)
        rotateX(Math.sin(ciclo + p.fase) * 0.48);
        translate(0, 9, 0);
        cylinder(3.2, 18);
        pop();
      }

      // Cauda longa articulada com textura e ponta escura
      push();
      translate(0, -2, -22);
      rotateY(Math.sin(t * 4.5 + onca.fasePasso) * 0.45);
      rotateX(HALF_PI + 0.35);
      translate(0, -14, 0);
      texture(this.texturaOnca);
      cylinder(2.1, 28);

      translate(0, -14, 0);
      fill("#23150d");
      
      sphere(2.2);
      pop();
      pop();
    }
  },

  atualizarEDesenharAraras(t) {
    noStroke();
    for (const arara of this.araras) {
      const angAnterior = arara.angulo;
      arara.angulo += arara.velocidade;

      const x = arara.centroX + Math.cos(arara.angulo) * arara.raioOrbitaX;
      const z = arara.centroZ + Math.sin(arara.angulo) * arara.raioOrbitaZ;
      const y = arara.altura + Math.sin(t * 2 + arara.faseAsa) * 10;

      const proxX = arara.centroX + Math.cos(arara.angulo + arara.velocidade) * arara.raioOrbitaX;
      const proxZ = arara.centroZ + Math.sin(arara.angulo + arara.velocidade) * arara.raioOrbitaZ;
      const rotY = Math.atan2(proxX - x, proxZ - z);
      const batidaAsa = Math.sin(t * 10 + arara.faseAsa) * 0.68;

      push();
      translate(x, y, z);
      rotateY(rotY);
      // Inclinação lateral na curva
      rotateZ(arara.velocidade > 0 ? -0.25 : 0.25);

      // Corpo e peito colorido
      fill(arara.estilo.corpo);
      ellipsoid(5.5, 5, 14);
      translate(0, 2, 2);
      fill(arara.estilo.detalhe);
      ellipsoid(4.8, 3.8, 10);

      // Cabeça e bico curvo
      push();
      translate(0, -3, 12);
      fill(arara.estilo.corpo);
      sphere(4.6);
      translate(0, 1, 4.5);
      fill("#263238");
      rotateX(HALF_PI + 0.3);
      cone(2.2, 5);
      pop();

      // Cauda longa
      push();
      translate(0, -1, -22);
      rotateX(HALF_PI);
      fill(arara.estilo.asa);
      cone(3, 24);
      pop();

      // Asas esquerda e direita batendo
      for (const lado of [-1, 1]) {
        push();
        translate(lado * 4, -2, 2);
        rotateZ(lado * batidaAsa);
        translate(lado * 14, 0, -2);
        fill(arara.estilo.asa);
        box(26, 1.4, 11);
        pop();
      }

      pop();
    }
  }
};