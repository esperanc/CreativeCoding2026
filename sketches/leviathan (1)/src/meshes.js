/**
 * Construção das malhas estáticas (buildGeometry) e dos modelos-base usados
 * pela DynamicMesh. Todas as malhas da criatura estão em espaço LOCAL:
 *   +X = direita, -Y = cima, +Z = frente (direção de nado).
 */
const Meshes = {
  /** Constrói todas as malhas estáticas. Chamar uma única vez no setup(). */
  build() {
    const W = CONFIG.world;
    return {
      skull: buildMesh(skullMesh),
      jaw: buildMesh(jawMesh),
      vertebra: buildMesh(vertebraMesh),
      ribPair: buildMesh(ribPairMesh),
      pectoralFin: buildMesh(pectoralFinMesh),
      tailFluke: buildMesh(tailFlukeMesh),
      dome: buildMesh(() => domeMesh(W.domeRadius), { normals: false }),
      seabed: buildMesh(() => seabedMesh(W.seabedRadius, W.floorY)),
      vents: buildMesh(() => ventsMesh(W.ventCount, W.ventRing, W.floorY)),
      snow: buildMesh(() => marineSnowMesh(W.snowCount, W.floorY - W.ceilingY + 400), { normals: false })
    };
  }
};

/* ------------------------------ Leviathan ------------------------------- */

function skullMesh() {
  const v = (x, y, z) => createVector(x, y, z);
  const hornTip = v(0, -4, 68);
  const snoutL = v(-18, 2, 32), snoutR = v(18, 2, 32);
  const browTop = v(0, -18, 16);
  const cheekL = v(-28, 6, -4), cheekR = v(28, 6, -4);
  const crestL = v(-34, -24, -26), crestR = v(34, -24, -26), crestM = v(0, -32, -32);
  const base = v(0, 10, -18);

  beginShape(TRIANGLES);
  addTriangle(snoutL, hornTip, browTop);
  addTriangle(hornTip, snoutR, browTop);
  addTriangle(cheekL, snoutL, browTop);
  addTriangle(snoutR, cheekR, browTop);
  addTriangle(crestL, cheekL, browTop);
  addTriangle(cheekR, crestR, browTop);
  addTriangle(crestL, browTop, crestM);
  addTriangle(browTop, crestR, crestM);
  addTriangle(snoutR, hornTip, snoutL);
  addTriangle(cheekL, base, snoutL);
  addTriangle(snoutR, base, cheekR);
  addTriangle(snoutL, base, snoutR);
  addTriangle(crestL, base, cheekL);
  addTriangle(cheekR, base, crestR);
  addTriangle(crestM, base, crestL);
  addTriangle(crestR, base, crestM);
  endShape();
}

function jawMesh() {
  const v = (x, y, z) => createVector(x, y, z);
  const chin = v(0, 4, 48);
  const jawL = v(-16, 0, 20), jawR = v(16, 0, 20);
  const hingeL = v(-22, -2, -6), hingeR = v(22, -2, -6);
  const throat = v(0, 12, 8);

  beginShape(TRIANGLES);
  addTriangle(jawL, chin, throat);
  addTriangle(chin, jawR, throat);
  addTriangle(hingeL, jawL, throat);
  addTriangle(jawR, hingeR, throat);
  addTriangle(jawL, hingeL, jawR);
  addTriangle(hingeL, hingeR, jawR);
  addTriangle(jawL, jawR, chin);

  // Presas: pirâmides triangulares apontando para cima
  for (const [x, y, z] of [[-10, 0, 32], [10, 0, 32], [-15, -1, 14], [15, -1, 14]]) {
    const tip = v(x * 1.05, y - 12, z + 4);
    const b1 = v(x - 2.5, y, z - 2.5);
    const b2 = v(x + 2.5, y, z - 2.5);
    const b3 = v(x, y, z + 3.5);
    addTriangle(b1, b2, tip);
    addTriangle(b2, b3, tip);
    addTriangle(b3, b1, tip);
  }
  endShape();
}

function vertebraMesh() {
  const r = 14, len = 14;
  const v = (x, y, z) => createVector(x, y, z);
  const fTop = v(0, -r, len), fBot = v(0, r * 0.8, len), fL = v(-r * 1.2, 0, len), fR = v(r * 1.2, 0, len);
  const bTop = v(0, -r * 0.85, -len), bBot = v(0, r * 0.7, -len), bL = v(-r, 0, -len), bR = v(r, 0, -len);
  const keel = v(0, -r * 2.7, -len * 0.6); // quilha dorsal

  beginShape(TRIANGLES);
  addQuad(fTop, fR, bR, bTop);
  addQuad(fR, fBot, bBot, bR);
  addQuad(fBot, fL, bL, bBot);
  addQuad(fL, fTop, bTop, bL);
  addTriangle(fTop, fR, keel);
  addTriangle(fL, fTop, keel);
  addTriangle(bR, bTop, keel);
  addTriangle(bTop, bL, keel);
  endShape();
}

function ribPairMesh() {
  const steps = 7;
  beginShape(TRIANGLES);
  for (const side of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const ring = (t) => {
        const a = map(t, 0, 1, -0.2, PI * 0.78);
        const rad = 26 * sin(t * PI * 0.85) + 10;
        const thick = (1 - t * 0.75) * 3.8;
        const cx = side * sin(a) * rad, cy = -cos(a) * rad + 6, cz = -t * 10;
        return [createVector(cx, cy, cz + thick), createVector(cx, cy, cz - thick)];
      };
      const [p1, p4] = ring(i / steps);
      const [p2, p3] = ring((i + 1) / steps);
      // Costelas são lâminas finas: desenha as duas faces
      addQuad(p1, p2, p3, p4);
      addQuad(p4, p3, p2, p1);
    }
  }
  endShape();
}

function pectoralFinMesh() {
  const v = (x, y, z) => createVector(x, y, z);
  const rootF = v(10, 2, 10), rootB = v(10, 2, -14);
  const ridge = v(58, 6, -12), tip = v(115, 16, -42);
  const trail1 = v(72, 12, -38), trail2 = v(38, 8, -28);

  beginShape(TRIANGLES);
  addDoubleSidedTriangle(rootF, tip, ridge);
  addDoubleSidedTriangle(ridge, tip, trail1);
  addDoubleSidedTriangle(rootB, ridge, trail2);
  addDoubleSidedTriangle(ridge, trail1, trail2);
  endShape();
}

function tailFlukeMesh() {
  const v = (x, y, z) => createVector(x, y, z);
  const base = v(0, 0, 8), notch = v(0, 0, -32);
  const tipL = v(-34, 0, -46), tipR = v(34, 0, -46);
  const top = v(0, -5, -12), bot = v(0, 5, -12);

  beginShape(TRIANGLES);
  addTriangle(base, tipL, top);
  addTriangle(tipL, notch, top);
  addTriangle(notch, tipR, top);
  addTriangle(tipR, base, top);
  addTriangle(tipL, base, bot);
  addTriangle(notch, tipL, bot);
  addTriangle(tipR, notch, bot);
  addTriangle(base, tipR, bot);
  endShape();
}

/* ------------------------------- Cenário -------------------------------- */

/** Esfera com gradiente vertical por vértice (desenhada sem iluminação). */
function domeMesh(r) {
  const latSteps = 16, lonSteps = 28;
  // Topo levemente azulado (luz residual), fundo quase preto
  const colorAt = (u) => color(lerp(2, 10, u), lerp(4, 38, u * u), lerp(9, 68, pow(u, 1.6)));

  beginShape(TRIANGLES);
  for (let i = 0; i < latSteps; i++) {
    const lat1 = map(i, 0, latSteps, -HALF_PI, HALF_PI);
    const lat2 = map(i + 1, 0, latSteps, -HALF_PI, HALF_PI);
    const c1 = colorAt(1 - i / latSteps);
    const c2 = colorAt(1 - (i + 1) / latSteps);
    for (let j = 0; j < lonSteps; j++) {
      const lon1 = map(j, 0, lonSteps, 0, TWO_PI);
      const lon2 = map(j + 1, 0, lonSteps, 0, TWO_PI);
      const p = (lat, lon) => [r * cos(lat) * cos(lon), r * sin(lat), r * cos(lat) * sin(lon)];
      const [a, b, c, d] = [p(lat1, lon1), p(lat1, lon2), p(lat2, lon2), p(lat2, lon1)];
      fill(c1); vertex(...a); vertex(...b);
      fill(c2); vertex(...c);
      fill(c1); vertex(...a);
      fill(c2); vertex(...c); vertex(...d);
    }
  }
  endShape();
}

/** Disco do leito oceânico com relevo determinístico (ondulações de sedimento). */
function seabedMesh(radius, y0) {
  const rings = 14, sectors = 40;
  const height = (x, z) => {
    const d = Math.hypot(x, z);
    const dunes = sin(x * 0.012) * cos(z * 0.015) * 14 + sin((x + z) * 0.03) * 4;
    const trench = map(constrain(d, 0, radius), 0, radius, 0, -160); // borda sobe (paredes da fossa)
    return y0 + dunes * (d > 200 ? 1 : d / 200) + trench * (d / radius);
  };
  const pt = (ring, sec) => {
    const rr = (ring / rings) * radius;
    const a = (sec / sectors) * TWO_PI;
    const x = cos(a) * rr, z = sin(a) * rr;
    return createVector(x, height(x, z), z);
  };

  beginShape(TRIANGLES);
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sectors; j++) {
      const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j);
      // Ordem escolhida para as normais apontarem para cima (-Y)
      addTriangle(a, d, c);
      if (i > 0) addTriangle(a, c, b); // no anel central a e b coincidem
    }
  }
  endShape();
}

/** Chaminés hidrotermais (troncos de pirâmide hexagonais) em anel. */
function ventsMesh(count, ringR, baseY) {
  const sides = 6, rBase = 55, rTop = 18;
  beginShape(TRIANGLES);
  for (let i = 0; i < count; i++) {
    const { x: cx, z: cz, h } = ventLayout(i, count, ringR);
    for (let s = 0; s < sides; s++) {
      const a1 = (TWO_PI / sides) * s, a2 = (TWO_PI / sides) * (s + 1);
      const b1 = createVector(cx + cos(a1) * rBase, baseY, cz + sin(a1) * rBase);
      const b2 = createVector(cx + cos(a2) * rBase, baseY, cz + sin(a2) * rBase);
      const t1 = createVector(cx + cos(a1) * rTop, baseY - h, cz + sin(a1) * rTop);
      const t2 = createVector(cx + cos(a2) * rTop, baseY - h, cz + sin(a2) * rTop);
      addQuad(t1, t2, b2, b1);
    }
  }
  endShape();
}

/** Posição e altura da i-ésima chaminé (compartilhado com o brilho das bocas). */
function ventLayout(i, count, ringR) {
  const a = (TWO_PI / count) * i;
  return { x: cos(a) * ringR, z: sin(a) * ringR, h: 180 + (i % 3) * 95 };
}

/** Partículas de neve marinha distribuídas numa faixa vertical de altura `span`. */
function marineSnowMesh(count, span) {
  beginShape(TRIANGLES);
  for (let i = 0; i < count; i++) {
    const a = radians(i * 137.5); // ângulo áureo: distribuição uniforme
    const r = 120 + (i * 37) % 760;
    const x = cos(a) * r, z = sin(a) * r;
    const y = ((i * 73) % span) - span / 2;
    const s = 1.6 + (i % 3) * 1.0;
    // Pequeno losango com 2 triângulos
    vertex(x, y - s, z); vertex(x + s, y, z); vertex(x, y + s, z);
    vertex(x, y - s, z); vertex(x, y + s, z); vertex(x - s, y, z);
  }
  endShape();
}

/* ------------------- Modelos-base para a DynamicMesh -------------------- */

/** Triângulos do peixe em espaço local, como lista plana [x,y,z, x,y,z, ...]. */
const FISH_TRIANGLES = (() => {
  const nose = [0, 0, 11], tailBase = [0, 0, -7];
  const tailTop = [0, -5, -13], tailBot = [0, 5, -13];
  const dorsal = [0, -4.5, 1], belly = [0, 3.5, 1];
  const left = [-3.2, 0, 2], right = [3.2, 0, 2];
  return [
    nose, left, dorsal, nose, dorsal, right, nose, belly, left, nose, right, belly,
    tailBase, dorsal, left, tailBase, right, dorsal, tailBase, left, belly, tailBase, belly, right,
    tailBase, tailTop, tailBot
  ].flat();
})();

/** Octaedro unitário (bulbos luminosos e partículas). */
const OCTA_TRIANGLES = (() => {
  const px = [1, 0, 0], nx = [-1, 0, 0], py = [0, 1, 0], ny = [0, -1, 0], pz = [0, 0, 1], nz = [0, 0, -1];
  return [
    px, py, pz, py, nx, pz, nx, ny, pz, ny, px, pz,
    py, px, nz, nx, py, nz, ny, nx, nz, px, ny, nz
  ].flat();
})();
