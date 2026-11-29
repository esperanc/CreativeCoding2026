/**
 * Utilitários matemáticos e de renderização compartilhados.
 */

// "Cima" no mundo. No p5 WEBGL o eixo +Y aponta para baixo, então cima = -Y.
const WORLD_UP = Object.freeze({ x: 0, y: -1, z: 0 });

/**
 * Cria um vetor 3D. Equivale a createVector(x, y, z), mas o validador de
 * parâmetros do p5 2.0.0 acusa por engano "Expected at most 1 argument" em
 * createVector com 3 argumentos (milhares de avisos no console, e lentidão).
 * Além disso, createVector() sem argumentos cria um vetor 2D no p5 2.0.
 */
function newVec(x = 0, y = 0, z = 0) {
  return new p5.Vector(x, y, z);
}

/** Interpola duas cores [r,g,b] (0..255). Escreve em `out` para não alocar. */
function mixColor(a, b, t, out = [0, 0, 0]) {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
}

/** out = a × b (sem alocação). */
function crossInto(out, a, b) {
  return out.set(
    a.y * b.z - a.z * b.y,
    a.z * b.x - a.x * b.z,
    a.x * b.y - a.y * b.x
  );
}

/**
 * Atualiza uma base ortonormal {forward, right, up} a partir de `forward`.
 * Quando forward fica quase vertical o produto vetorial degenera; nesse caso
 * mantemos o `right` anterior em vez de saltar para um eixo arbitrário,
 * o que evita "giros" bruscos de 180°.
 */
function updateFrame(frame) {
  const f = frame.forward;
  const rx = f.y * WORLD_UP.z - f.z * WORLD_UP.y;
  const ry = f.z * WORLD_UP.x - f.x * WORLD_UP.z;
  const rz = f.x * WORLD_UP.y - f.y * WORLD_UP.x;
  const len = Math.hypot(rx, ry, rz);
  if (len > 1e-3) frame.right.set(rx / len, ry / len, rz / len);
  crossInto(frame.up, frame.right, f).normalize();
}

/**
 * Aplica uma base como matriz de rotação do p5 (colunas = eixos locais).
 * As malhas foram modeladas na convenção do p5 (-Y local = cima), por isso o
 * eixo Y local é mapeado para "baixo" (-up). A versão anterior mapeava Y para
 * "up" e desenhava a criatura de cabeça para baixo (quilha virada ao chão).
 */
function applyFrame(r, u, f) {
  applyMatrix(
    r.x, r.y, r.z, 0,
    -u.x, -u.y, -u.z, 0,
    f.x, f.y, f.z, 0,
    0,   0,   0,   1
  );
}

/** Converte um ponto local (convenção das malhas) para o mundo. */
function localToWorld(out, frame, lx, ly, lz) {
  const { pos: p, right: r, up: u, forward: f } = frame;
  return out.set(
    p.x + r.x * lx - u.x * ly + f.x * lz,
    p.y + r.y * lx - u.y * ly + f.y * lz,
    p.z + r.z * lx - u.z * ly + f.z * lz
  );
}

function createFrame() {
  return {
    pos: newVec(0, 0, 0),
    forward: newVec(0, 0, 1),
    right: newVec(1, 0, 0),
    up: newVec(0, -1, 0)
  };
}

/**
 * Força de contenção suave dentro de um cilindro (raio horizontal + teto/chão).
 * Soma em `out` e devolve `out`. Zero quando o ponto está longe das bordas.
 */
function addContainment(out, pos, radius, top, bottom, margin, strength) {
  const horiz = Math.hypot(pos.x, pos.z);
  if (horiz > radius - margin) {
    const k = Math.min((horiz - (radius - margin)) / margin, 3) * strength;
    out.x -= (pos.x / horiz) * k;
    out.z -= (pos.z / horiz) * k;
  }
  if (pos.y < top + margin) out.y += Math.min((top + margin - pos.y) / margin, 3) * strength;
  if (pos.y > bottom - margin) out.y -= Math.min((pos.y - (bottom - margin)) / margin, 3) * strength;
  return out;
}

/* ------------------------------------------------------------------------ *
 * Helpers para construir malhas dentro de buildGeometry()
 * ------------------------------------------------------------------------ */

function addTriangle(a, b, c) {
  vertex(a.x, a.y, a.z);
  vertex(b.x, b.y, b.z);
  vertex(c.x, c.y, c.z);
}

function addQuad(a, b, c, d) {
  addTriangle(a, b, c);
  addTriangle(a, c, d);
}

/** Triângulo visível pelos dois lados (para membranas finas). */
function addDoubleSidedTriangle(a, b, c) {
  addTriangle(a, b, c);
  addTriangle(a, c, b);
}

function buildMesh(builder, { normals = true } = {}) {
  const geom = buildGeometry(builder);
  if (normals) geom.computeNormals();
  return geom;
}

/* ------------------------------------------------------------------------ *
 * DynamicMesh
 *
 * Malha de topologia fixa cujos vértices/cores são reescritos a cada quadro
 * e enviados à GPU com uma única chamada model(). É ~10x mais rápido que
 * beginShape()/vertex()/fill() em modo imediato do p5 v2, e é usado para
 * tudo que muda a cada quadro: cardume, tentáculos e partículas.
 * Destina-se ao passe sem iluminação (cores = brilho final).
 * ------------------------------------------------------------------------ */
class DynamicMesh {
  constructor(maxTriangles) {
    this.capacity = maxTriangles * 3;
    this.geom = buildGeometry(() => {
      noStroke(); // sem arestas: senão o p5 recalcula as linhas a cada reenvio
      beginShape(TRIANGLES);
      fill(0);
      // Posições distintas para o p5 não fundir vértices iguais.
      for (let i = 0; i < this.capacity; i++) vertex(i, 0, 0);
      endShape();
    });
    this.count = 0;
    this.lastCount = this.capacity;
    this.col = [0, 0, 0];
  }

  begin() {
    this.count = 0;
  }

  /** Define a cor (0..255) dos próximos vértices. */
  color(r, g, b) {
    this.col[0] = r / 255;
    this.col[1] = g / 255;
    this.col[2] = b / 255;
  }

  vertex(x, y, z) {
    if (this.count >= this.capacity) return;
    const i = this.count++;
    const v = this.geom.vertices[i];
    v.x = x; v.y = y; v.z = z;
    const c = this.geom.vertexColors;
    c[i * 4] = this.col[0];
    c[i * 4 + 1] = this.col[1];
    c[i * 4 + 2] = this.col[2];
    c[i * 4 + 3] = 1;
  }

  draw() {
    // Colapsa os vértices não usados neste quadro em triângulos degenerados.
    for (let i = this.count; i < this.lastCount; i++) {
      const v = this.geom.vertices[i];
      v.x = 0; v.y = 0; v.z = 0;
    }
    this.lastCount = this.count;
    freeGeometry(this.geom); // força o reenvio dos buffers
    model(this.geom);
  }
}
