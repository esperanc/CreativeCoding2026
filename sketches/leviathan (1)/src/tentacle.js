/**
 * Tentáculo/filamento sensorial com integração de Verlet 3D.
 *
 * Cada nó guarda posição atual e anterior; a velocidade é implícita
 * (pos - oldPos). O primeiro nó é preso a um ponto local de uma vértebra e o
 * restante é arrastado pela inércia, pelo arrasto da água e por uma correnteza
 * leve. Restrições de distância (relaxação iterativa) mantêm o comprimento.
 */
class VerletTentacle {
  constructor(spec, spine) {
    this.spec = spec;
    this.spine = spine;
    this.anchor = createVector();
    this.tmp = createVector();
    this.phase = spec.offset[0] * 0.1; // dessincroniza as correntezas

    this.computeAnchor();
    this.nodes = Array.from({ length: spec.nodes }, (_, i) => {
      // Começa estendido para trás da âncora
      const f = spine[spec.seg].forward;
      const p = this.anchor.copy().sub(p5.Vector.mult(f, i * spec.segLen));
      return { pos: p, old: p.copy() };
    });
  }

  get tip() {
    return this.nodes[this.nodes.length - 1].pos;
  }

  computeAnchor() {
    const [ox, oy, oz] = this.spec.offset;
    localToWorld(this.anchor, this.spine[this.spec.seg], ox, oy, oz);
  }

  step(time) {
    const C = CONFIG.tentacles;
    const floor = CONFIG.world.floorY - C.floorClearance;
    const { segLen } = this.spec;
    const nodes = this.nodes;

    this.computeAnchor();
    nodes[0].pos.set(this.anchor);
    nodes[0].old.set(this.anchor);

    // 1) Integração de Verlet: inércia com arrasto + correnteza + flutuabilidade
    for (let i = 1; i < nodes.length; i++) {
      const n = nodes[i];
      const vx = (n.pos.x - n.old.x) * C.drag;
      const vy = (n.pos.y - n.old.y) * C.drag;
      const vz = (n.pos.z - n.old.z) * C.drag;
      n.old.set(n.pos);
      const driftX = Math.sin(time * 5.0 + i * 0.4 + this.phase) * 0.18;
      const driftY = Math.cos(time * 4.0 + i * 0.3) * 0.12 + 0.04;
      n.pos.x += vx + driftX;
      n.pos.y += vy + driftY;
      n.pos.z += vz;
    }

    // 2) Relaxação das restrições de comprimento
    for (let iter = 0; iter < C.constraintIterations; iter++) {
      nodes[0].pos.set(this.anchor);
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i].pos, b = nodes[i + 1].pos;
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 1e-4) continue;
        const err = (dist - segLen) / dist;
        if (i === 0) {
          // A âncora é fixa: só o segundo nó se move
          b.x -= dx * err; b.y -= dy * err; b.z -= dz * err;
        } else {
          const h = err * 0.5;
          a.x += dx * h; a.y += dy * h; a.z += dz * h;
          b.x -= dx * h; b.y -= dy * h; b.z -= dz * h;
        }
        if (b.y > floor) b.y = floor;
      }
    }
  }

  /**
   * Escreve o tentáculo na DynamicMesh como uma fita afilada voltada para a
   * câmera (billboard), com gradiente de quitina escura até a ponta luminosa.
   */
  render(mesh, eye, glowColor) {
    const P = CONFIG.palette;
    const nodes = this.nodes;
    const last = nodes.length - 1;
    const col = [0, 0, 0];
    const left = [], rightSide = [], cols = [];

    for (let i = 0; i <= last; i++) {
      const p = nodes[i].pos;
      const q = nodes[Math.min(i + 1, last)].pos;
      const o = nodes[Math.max(i - 1, 0)].pos;
      // Direção ao longo do tentáculo e direção para a câmera
      const dx = q.x - o.x, dy = q.y - o.y, dz = q.z - o.z;
      const vx = eye.x - p.x, vy = eye.y - p.y, vz = eye.z - p.z;
      let px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx;
      const len = Math.hypot(px, py, pz) || 1;
      const u = i / last;
      const w = this.spec.width * (1 - u * 0.85);
      px *= w / len; py *= w / len; pz *= w / len;
      left.push([p.x + px, p.y + py, p.z + pz]);
      rightSide.push([p.x - px, p.y - py, p.z - pz]);
      cols.push(mixColor(P.tentacleBase, glowColor, u * u, [0, 0, 0]));
    }

    for (let i = 0; i < last; i++) {
      const [a, b, c, d] = [left[i], rightSide[i], rightSide[i + 1], left[i + 1]];
      mesh.color(...cols[i]);     mesh.vertex(...a); mesh.vertex(...b);
      mesh.color(...cols[i + 1]); mesh.vertex(...c);
      mesh.color(...cols[i]);     mesh.vertex(...a);
      mesh.color(...cols[i + 1]); mesh.vertex(...c); mesh.vertex(...d);
    }

    // Bulbo luminoso na ponta
    mixColor(glowColor, [255, 255, 255], 0.35, col);
    mesh.color(...col);
    const t = this.tip, s = 3.4;
    for (let i = 0; i < OCTA_TRIANGLES.length; i += 3) {
      mesh.vertex(t.x + OCTA_TRIANGLES[i] * s, t.y + OCTA_TRIANGLES[i + 1] * s, t.z + OCTA_TRIANGLES[i + 2] * s);
    }
  }
}
