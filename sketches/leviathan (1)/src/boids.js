/**
 * Cardume de peixes abissais (Boids 3D de Reynolds) com evasão de predador.
 *
 * Otimizações em relação à versão anterior:
 *  - Grade espacial uniforme: cada peixe só testa vizinhos das 27 células
 *    ao redor, em vez de todos os N (O(N) em vez de O(N²)).
 *  - Toda a matemática do laço interno usa escalares; nenhum vetor é alocado
 *    por quadro.
 */

class SpatialGrid {
  constructor(cellSize) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  key(ix, iy, iz) {
    // Empacota 3 inteiros (faixa ±512) em um número
    return ((ix + 512) * 1024 + (iy + 512)) * 1024 + (iz + 512);
  }

  rebuild(items) {
    for (const bucket of this.cells.values()) bucket.length = 0;
    const s = this.cellSize;
    for (const it of items) {
      const k = this.key(Math.floor(it.pos.x / s), Math.floor(it.pos.y / s), Math.floor(it.pos.z / s));
      let bucket = this.cells.get(k);
      if (!bucket) this.cells.set(k, (bucket = []));
      bucket.push(it);
    }
  }

  /** Chama fn(item) para todos os itens nas células vizinhas de pos. */
  forEachNear(pos, fn) {
    const s = this.cellSize;
    const cx = Math.floor(pos.x / s), cy = Math.floor(pos.y / s), cz = Math.floor(pos.z / s);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = this.cells.get(this.key(cx + dx, cy + dy, cz + dz));
          if (bucket) for (const it of bucket) fn(it);
        }
  }
}

class Boid {
  constructor() {
    this.pos = createVector();
    this.vel = createVector();
    this.acc = createVector();
    this.panic = 0;      // 0 = calmo, 1 = em pânico (acelera e muda de cor)
    this.respawn();
  }

  /** Reaparece na borda da fossa, opcionalmente longe de `avoid`. */
  respawn(avoid = null) {
    const C = CONFIG.boids;
    let a = random(TWO_PI);
    if (avoid) a = atan2(-avoid.z, -avoid.x) + random(-0.8, 0.8); // lado oposto
    const r = random(C.swimRadius * 0.45, C.swimRadius * 0.9);
    this.pos.set(cos(a) * r, random(-190, 190), sin(a) * r);
    this.vel.set(p5.Vector.random3D().mult(random(2.5, 4.0)));
    this.acc.set(0, 0, 0);
    this.panic = 0;
  }
}

class School {
  constructor(count) {
    this.boids = Array.from({ length: count }, () => new Boid());
    this.grid = new SpatialGrid(CONFIG.boids.perception);
  }

  /**
   * Um passo de simulação.
   * @param {{head: p5.Vector, spine: Array}} predator
   */
  step(predator) {
    const C = CONFIG.boids;
    const W = CONFIG.world;
    const per2 = C.perception * C.perception;
    const sep2 = C.separationDist * C.separationDist;
    this.grid.rebuild(this.boids);

    for (const b of this.boids) {
      let sx = 0, sy = 0, sz = 0, sepN = 0;
      let ax = 0, ay = 0, az = 0;
      let cx = 0, cy = 0, cz = 0, n = 0;

      this.grid.forEachNear(b.pos, (o) => {
        if (o === b) return;
        const dx = b.pos.x - o.pos.x, dy = b.pos.y - o.pos.y, dz = b.pos.z - o.pos.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 <= 0 || d2 >= per2) return;
        ax += o.vel.x; ay += o.vel.y; az += o.vel.z;
        cx += o.pos.x; cy += o.pos.y; cz += o.pos.z;
        n++;
        if (d2 < sep2) { sx += dx / d2; sy += dy / d2; sz += dz / d2; sepN++; } // peso 1/d
      });

      b.acc.set(0, 0, 0);
      if (sepN > 0) this.addSteer(b, sx, sy, sz, C.maxSpeed, C.maxForce * 1.6, C.weights.separation);
      if (n > 0) {
        this.addSteer(b, ax, ay, az, C.maxSpeed, C.maxForce, C.weights.alignment);
        this.addSteer(b, cx / n - b.pos.x, cy / n - b.pos.y, cz / n - b.pos.z, C.maxSpeed, C.maxForce * 0.9, C.weights.cohesion);
      }

      this.addFlee(b, predator);

      addContainment(b.acc, b.pos, C.swimRadius, W.ceilingY, W.floorY - C.floorClearance, 80, C.maxForce * 4);

      // Integração
      b.vel.add(b.acc);
      b.vel.limit(C.maxSpeed + b.panic * C.flee.panicBoost);
      b.pos.add(b.vel);

      this.enforceBounds(b);
    }
  }

  /**
   * Limite rígido: mesmo em pânico o peixe não sai da fossa. Se passar da
   * borda, volta para ela e a componente de velocidade para fora é refletida.
   */
  enforceBounds(b) {
    const W = CONFIG.world;
    const maxR = CONFIG.boids.swimRadius + 60;
    const r = Math.hypot(b.pos.x, b.pos.z);
    if (r > maxR) {
      const nx = b.pos.x / r, nz = b.pos.z / r;
      b.pos.x = nx * maxR; b.pos.z = nz * maxR;
      const out = b.vel.x * nx + b.vel.z * nz;
      if (out > 0) { b.vel.x -= 1.5 * out * nx; b.vel.z -= 1.5 * out * nz; }
    }
    const top = W.ceilingY - 40, floor = W.floorY - 50;
    if (b.pos.y < top) { b.pos.y = top; if (b.vel.y < 0) b.vel.y *= -0.5; }
    if (b.pos.y > floor) { b.pos.y = floor; if (b.vel.y > 0) b.vel.y *= -0.5; }
  }

  /** Steering de Reynolds: desejado (com módulo maxSpeed) - velocidade, limitado. */
  addSteer(b, dx, dy, dz, speed, maxForce, weight) {
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    let fx = (dx / len) * speed - b.vel.x;
    let fy = (dy / len) * speed - b.vel.y;
    let fz = (dz / len) * speed - b.vel.z;
    const f = Math.hypot(fx, fy, fz);
    if (f > maxForce) { const k = maxForce / f; fx *= k; fy *= k; fz *= k; }
    b.acc.x += fx * weight; b.acc.y += fy * weight; b.acc.z += fz * weight;
  }

  /** Foge da cabeça (raio grande) e do corpo (raio menor) do Leviathan. */
  addFlee(b, predator) {
    const F = CONFIG.boids.flee;
    const C = CONFIG.boids;
    const headR = F.radiusHead;

    let threatX = 0, threatY = 0, threatZ = 0, threatened = false;
    const consider = (p, radius) => {
      const dx = b.pos.x - p.x, dy = b.pos.y - p.y, dz = b.pos.z - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < radius * radius && d2 > 1e-6) {
        const w = 1 - Math.sqrt(d2) / radius; // mais perto = mais urgente
        threatX += dx * w; threatY += dy * w; threatZ += dz * w;
        threatened = true;
      }
    };
    consider(predator.head, headR);
    for (let i = 4; i < predator.spine.length; i += 4) consider(predator.spine[i].pos, F.radiusBody);

    if (threatened) {
      this.addSteer(b, threatX, threatY, threatZ, C.maxSpeed * F.speedMul, C.maxForce * F.forceMul, 1);
      b.panic += (1 - b.panic) * 0.25;
    } else {
      b.panic *= 0.95;
    }
  }

  nearestTo(pos, maxDist) {
    let best = null, bestD2 = maxDist * maxDist;
    for (const b of this.boids) {
      const d2 = (b.pos.x - pos.x) ** 2 + (b.pos.y - pos.y) ** 2 + (b.pos.z - pos.z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = b; }
    }
    return best;
  }

  /** Escreve todos os peixes na DynamicMesh (passe sem iluminação). */
  render(mesh, frameScratch) {
    const P = CONFIG.palette;
    const col = [0, 0, 0];
    const fr = frameScratch;
    const T = FISH_TRIANGLES;

    for (const b of this.boids) {
      fr.forward.set(b.vel).normalize();
      updateFrame(fr);
      const r = fr.right, u = fr.up, f = fr.forward;
      mixColor(P.fishCalm, P.fishPanic, b.panic, col);
      mesh.color(col[0], col[1], col[2]);

      // Transforma cada vértice local -> mundo: pos + r*x + (-u)*y + f*z
      // (no espaço local -Y é cima, então o eixo Y local acompanha -up)
      for (let i = 0; i < T.length; i += 3) {
        const lx = T[i], ly = -T[i + 1], lz = T[i + 2];
        mesh.vertex(
          b.pos.x + r.x * lx + u.x * ly + f.x * lz,
          b.pos.y + r.y * lx + u.y * ly + f.y * lz,
          b.pos.z + r.z * lx + u.z * ly + f.z * lz
        );
      }
    }
  }
}
