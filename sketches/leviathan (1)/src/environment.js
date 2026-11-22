/**
 * Cenário abissal: cúpula, leito oceânico, chaminés hidrotermais com bocas
 * incandescentes e neve marinha que afunda continuamente.
 */
class Environment {
  constructor(meshes) {
    this.meshes = meshes;
    const W = CONFIG.world;
    this.vents = Array.from({ length: W.ventCount }, (_, i) => {
      const v = ventLayout(i, W.ventCount, W.ventRing);
      return { x: v.x, y: W.floorY - v.h, z: v.z, seed: i * 1.7 };
    });
    this.snowSpan = W.floorY - W.ceilingY + 400;
  }

  /** Passe com iluminação: leito e chaminés. */
  renderLit() {
    noStroke();
    fill(26, 34, 44);
    specularMaterial(12, 18, 26);
    shininess(8);
    model(this.meshes.seabed);

    fill(30, 30, 34);
    specularMaterial(120, 90, 70);
    shininess(25);
    model(this.meshes.vents);
  }

  /** Passe sem iluminação: cúpula, bocas das chaminés e neve marinha. */
  renderUnlit(time) {
    noStroke();
    model(this.meshes.dome);

    // Bocas incandescentes das chaminés (cintilam)
    const E = CONFIG.palette.ember;
    for (const v of this.vents) {
      const flicker = 0.75 + 0.25 * Math.sin(time * 6 + v.seed) * Math.sin(time * 2.3 + v.seed * 2);
      fill(E[0] * flicker, E[1] * flicker, E[2] * flicker);
      push();
      translate(v.x, v.y, v.z);
      sphere(16, 8, 6);
      pop();
    }

    // Neve marinha: duas cópias empilhadas para um laço contínuo sem "salto"
    const offset = (time * CONFIG.world.snowFallSpeed) % this.snowSpan;
    fill(70, 190, 210);
    push();
    rotateY(time * 0.03);
    for (const k of [0, -1]) {
      push();
      translate(0, offset + k * this.snowSpan, 0);
      model(this.meshes.snow);
      pop();
    }
    pop();
  }

  /** Luz quente das chaminés (a mais próxima da cabeça do Leviathan). */
  nearestVent(pos) {
    let best = this.vents[0], bestD = Infinity;
    for (const v of this.vents) {
      const d = (v.x - pos.x) ** 2 + (v.z - pos.z) ** 2;
      if (d < bestD) { bestD = d; best = v; }
    }
    return best;
  }
}

/**
 * Explosões de partículas bioluminescentes (feedback visual da mordida).
 */
class Effects {
  constructor() {
    this.particles = [];
  }

  burst(pos, color, count = 36) {
    for (let i = 0; i < count; i++) {
      const v = p5.Vector.random3D().mult(random(1.5, 5.5));
      this.particles.push({ pos: pos.copy(), vel: v, life: 1, color: color.slice() });
    }
  }

  step(dt) {
    for (const p of this.particles) {
      p.pos.add(p.vel);
      p.vel.mult(0.92);
      p.pos.y -= 0.15;      // bolhas sobem
      p.life -= dt * 1.1;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  render(mesh) {
    for (const p of this.particles) {
      const k = p.life;
      mesh.color(p.color[0] * k + 255 * (1 - k) * 0.2, p.color[1] * k, p.color[2] * k);
      const s = 1.2 + 2.5 * k;
      for (let i = 0; i < OCTA_TRIANGLES.length; i += 3) {
        mesh.vertex(p.pos.x + OCTA_TRIANGLES[i] * s, p.pos.y + OCTA_TRIANGLES[i + 1] * s, p.pos.z + OCTA_TRIANGLES[i + 2] * s);
      }
    }
  }
}
