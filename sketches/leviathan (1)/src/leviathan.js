/**
 * Leviathan: cinemática de cadeia vertebral + IA por máquina de estados.
 *
 * Fluxo de um passo de simulação:
 *   1. A FSM escolhe o alvo, a velocidade e a agilidade de curva.
 *   2. A cabeça é guiada até o alvo (steering) com ondulação natatória e
 *      contenção suave dentro da fossa.
 *   3. As vértebras seguem a anterior com distância fixa + onda muscular.
 *   4. Mandíbula (mola amortecida), tentáculos e cor de agressividade reagem.
 */

/* ----------------------------- Estados (FSM) ---------------------------- */
// Cada estado tem update(lev, ctx) que define lev.target e pode devolver o
// nome do próximo estado. Parâmetros numéricos ficam em CONFIG.leviathan.states.
const LEVIATHAN_STATES = {
  PATROL: {
    aggro: 0,
    update(lev, ctx) {
      const t = ctx.time;
      lev.target.set(
        Math.sin(t * 1.04) * 380,
        Math.sin(t * 2.1) * 120 + Math.cos(t * 0.7) * 40,
        Math.cos(t * 1.04) * 350
      );
      if (lev.mode === "lure") return "HUNT";
      if (lev.stateTime > CONFIG.leviathan.preySearchCooldown) {
        const prey = ctx.school.nearestTo(lev.head, CONFIG.leviathan.preySearchRadius);
        if (prey) {
          lev.prey = prey;
          return "HUNT";
        }
      }
    }
  },

  HUNT: {
    aggro: 0.35,
    update(lev, ctx) {
      const S = CONFIG.leviathan.states.HUNT;
      if (!lev.trackTarget(ctx)) return "PATROL";
      if (lev.mode === "auto" && lev.stateTime > S.giveUpAfter) return "PATROL";
      if (lev.distToTarget() < S.lungeDist) return "LUNGE";
    }
  },

  LUNGE: {
    aggro: 1,
    update(lev, ctx) {
      const S = CONFIG.leviathan.states.LUNGE;
      if (!lev.trackTarget(ctx)) return "RECOVER";
      if (lev.distToTarget() < S.biteDist) {
        lev.bite(ctx);
        return "RECOVER";
      }
      if (lev.stateTime > S.giveUpAfter) return "RECOVER";
    }
  },

  // Pausa curta após o bote: desacelera, fecha a boca e esfria a cor.
  RECOVER: {
    aggro: 0.5,
    update(lev) {
      lev.target.set(lev.headVel).mult(30).add(lev.head);
      if (lev.stateTime > CONFIG.leviathan.states.RECOVER.duration) {
        return lev.mode === "lure" ? "HUNT" : "PATROL";
      }
    }
  }
};

class Leviathan {
  constructor(meshes) {
    const L = CONFIG.leviathan;
    this.meshes = meshes;

    this.spine = Array.from({ length: L.segments }, (_, i) => {
      const fr = createFrame();
      fr.pos.set(0, 0, -i * L.spacing);
      return fr;
    });
    this.head = this.spine[0].pos;
    this.headVel = createVector(0, 0, 4.5);

    // Escala de cada vértebra (corpo fusiforme). Calculada uma única vez.
    this.bodyScale = this.spine.map((_, i) => {
      const u = i / (L.segments - 1);
      return Math.sin(Math.pow(1 - u, 0.75) * PI * 0.85) * 1.15 + 0.18;
    });

    this.tentacles = CONFIG.tentacles.specs.map((s) => new VerletTentacle(s, this.spine));

    // IA
    this.mode = "auto";          // "auto" (caça o cardume) | "lure" (segue a isca)
    this.state = "PATROL";
    this.stateTime = 0;
    this.prey = null;
    this.target = createVector(0, 0, 150);
    this.lure = createVector(0, 0, 150);
    this.aggro = 0;              // 0 = ciano calmo, 1 = carmesim de ataque
    this.preyEaten = 0;

    // Mandíbula (mola amortecida) — 0 = fechada
    this.jaw = { open: 0.1, vel: 0, snapTimer: 0 };

    // Vetores de trabalho (evitam alocação por quadro)
    this._desired = createVector();
    this._side = createVector();
    this._dir = createVector();
    this._glow = [0, 0, 0];
  }

  /* ------------------------------ Controle ------------------------------ */

  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.prey = null;
    this.changeState(mode === "lure" ? "HUNT" : "PATROL");
  }

  changeState(name) {
    this.state = name;
    this.stateTime = 0;
    if (name === "PATROL") this.prey = null;
  }

  /** Atualiza this.target com a isca ou a presa. Devolve false se perdeu o alvo. */
  trackTarget() {
    if (this.mode === "lure") {
      this.target.set(this.lure);
      return true;
    }
    if (!this.prey) return false;
    // Desiste de presas que fugiram para muito longe
    const far = CONFIG.leviathan.preySearchRadius * 1.8;
    if (p5.Vector.dist(this.head, this.prey.pos) > far) return false;
    this.target.set(this.prey.pos);
    return true;
  }

  distToTarget() {
    return p5.Vector.dist(this.head, this.target);
  }

  bite(ctx) {
    this.jaw.snapTimer = 0.28;
    if (this.mode === "auto" && this.prey) {
      ctx.onCapture(this.prey.pos.copy(), this.glowColor());
      this.prey.respawn(this.head);
      this.prey = null;
      this.preyEaten++;
    } else {
      ctx.onCapture(this.lure.copy(), this.glowColor());
    }
  }

  glowColor() {
    const P = CONFIG.palette;
    return mixColor(P.calmGlow, P.attackGlow, this.aggro, this._glow);
  }

  /* ------------------------------ Simulação ----------------------------- */

  step(ctx) {
    const dt = ctx.dt;
    this.stateTime += dt;

    const state = LEVIATHAN_STATES[this.state];
    const next = state.update(this, ctx);
    if (next && next !== this.state) this.changeState(next);

    const S = CONFIG.leviathan.states[this.state];
    this.steerHead(ctx.time, S.speed, S.turn);
    this.followChain(ctx.time);
    this.updateJaw(dt);

    this.aggro += (LEVIATHAN_STATES[this.state].aggro - this.aggro) * 0.08;

    for (const t of this.tentacles) t.step(ctx.time);
  }

  steerHead(time, speed, turn) {
    const L = CONFIG.leviathan;
    const W = CONFIG.world;
    const d = this._desired.set(this.target).sub(this.head);
    if (d.magSq() > 1) d.normalize();
    else d.set(this.headVel).normalize();

    // Ondulação natatória lateral da cabeça
    const lunging = this.state === "LUNGE";
    const freq = lunging ? L.swimWave.freqLunge : L.swimWave.freqCalm;
    const side = this._side.set(-d.z, 0, d.x);
    if (side.magSq() > 1e-3) {
      side.normalize().mult(Math.sin(time * freq) * L.swimWave.amp);
      d.add(side).normalize();
    }
    d.mult(speed);

    // Contenção suave: curva para dentro antes de bater no teto, chão ou paredes
    const floor = W.floorY - L.floorClearance;
    addContainment(d, this.head, W.swimRadius, W.ceilingY, floor - 90, 150, L.containStrength * speed);

    this.headVel.lerp(d, turn);
    this.head.add(this.headVel);

    // Limite rígido de segurança
    if (this.head.y > floor) {
      this.head.y = floor;
      if (this.headVel.y > 0) this.headVel.y *= -0.2;
    }
  }

  followChain(time) {
    const L = CONFIG.leviathan;
    const W = L.bodyWave;
    const floor = CONFIG.world.floorY - 30;
    const n = this.spine.length;
    const waveSpeed = this.state === "LUNGE" ? W.speedLunge : W.speedCalm;

    this.spine[0].forward.set(this.headVel).normalize();
    updateFrame(this.spine[0]);

    for (let i = 1; i < n; i++) {
      const prev = this.spine[i - 1];
      const curr = this.spine[i];
      const amp = map(i, 0, n, W.ampHead, W.ampTail);
      const lateral = Math.sin(time * waveSpeed - i * W.phasePerSeg) * amp;

      const dir = this._dir.set(prev.pos).sub(curr.pos);
      dir.x += prev.right.x * lateral;
      dir.y += prev.right.y * lateral;
      dir.z += prev.right.z * lateral;
      if (dir.magSq() > 1e-4) dir.normalize();
      else dir.set(prev.forward);

      curr.pos.set(prev.pos).sub(dir.x * L.spacing, dir.y * L.spacing, dir.z * L.spacing);
      if (curr.pos.y > floor) curr.pos.y = floor;
      curr.forward.set(dir);
      updateFrame(curr);
    }
  }

  updateJaw(dt) {
    const J = CONFIG.leviathan.jaw;
    const jaw = this.jaw;
    let goal;
    if (jaw.snapTimer > 0) {
      jaw.snapTimer -= dt;
      goal = J.closedAngle; // fecha com força no bote
    } else if (this.state === "PATROL" || this.state === "RECOVER") {
      goal = 0.14;
    } else {
      // Abre conforme se aproxima do alvo, e mais ainda durante o bote
      const d = constrain(this.distToTarget(), 40, 260);
      goal = map(d, 40, 260, 0.78, 0.18) + this.aggro * 0.22;
    }
    const k = jaw.snapTimer > 0 ? J.stiffness * 2.5 : J.stiffness;
    jaw.vel = (jaw.vel + (goal - jaw.open) * k) * J.damping;
    jaw.open = constrain(jaw.open + jaw.vel, 0, J.maxAngle);
  }

  /* ----------------------------- Renderização --------------------------- */

  /** Posição da vértebra iluminada pelo pulso neural que percorre a espinha. */
  pulseNode(time) {
    const idx = Math.floor(time * (16 + this.aggro * 16)) % this.spine.length;
    return this.spine[idx].pos;
  }

  withNode(i, s, fn) {
    const node = this.spine[i];
    push();
    translate(node.pos.x, node.pos.y, node.pos.z);
    applyFrame(node.right, node.up, node.forward);
    if (s !== 1) scale(s);
    fn();
    pop();
  }

  /** Passe com iluminação: carapaça, costelas, barbatanas e mandíbula. */
  renderBody(time) {
    const M = this.meshes;
    const n = this.spine.length;
    const finSpeed = 7.6 + this.aggro * 6;
    noStroke();

    // Agrupa por material para evitar trocas de estado
    Materials.chitin("carapace");
    this.withNode(0, 1, () => model(M.skull));
    for (let i = 1; i < n; i++) this.withNode(i, this.bodyScale[i], () => model(M.vertebra));

    Materials.chitin("jaw");
    this.withNode(0, 1, () => {
      translate(0, 8, -5);
      rotateX(-this.jaw.open);
      model(M.jaw);
    });

    Materials.chitin("ribs");
    for (let i = 2; i <= 24; i++) this.withNode(i, this.bodyScale[i], () => model(M.ribPair));

    Materials.chitin("fin");
    for (const [i, finScale] of [[3, 1.35], [14, 0.78]]) {
      const flap = Math.sin(time * finSpeed - i * 0.4) * 0.38;
      this.withNode(i, this.bodyScale[i], () => {
        for (const side of [-1, 1]) {
          push();
          scale(side * finScale, finScale, finScale);
          rotateZ(-flap);
          model(M.pectoralFin);
          pop();
        }
      });
    }
    this.withNode(n - 1, this.bodyScale[n - 1] * 2.4, () => model(M.tailFluke));
  }

  /** Passe sem iluminação: olhos e fotóforos (órgãos luminosos laterais). */
  renderGlow(time) {
    const P = CONFIG.palette;
    const glow = this.glowColor();
    const n = this.spine.length;
    noStroke();

    // 3 pares de olhos
    const eye = mixColor([0, 255, 230], [255, 65, 30], this.aggro, [0, 0, 0]);
    fill(eye[0], eye[1], eye[2]);
    this.withNode(0, 1, () => {
      for (let e = 0; e < 3; e++) {
        const ex = 19 + e * 3.5, ey = -6 - e * 2.5, ez = 18 - e * 10, r = 3.6 - e * 0.5;
        push(); translate(ex, ey, ez); sphere(r, 8, 6); pop();
        push(); translate(-ex, ey, ez); sphere(r, 8, 6); pop();
      }
    });

    // Linha lateral de fotóforos com pulso viajando da cabeça à cauda
    const pulseSpeed = 15 + this.aggro * 10;
    const dim = mixColor(P.tentacleBase, glow, 0.45, [0, 0, 0]);
    const c = [0, 0, 0];
    for (let i = 1; i < n - 1; i++) {
      const wave = Math.pow(Math.max(0, Math.sin(time * pulseSpeed - i * 0.45)), 3);
      mixColor(dim, glow, wave, c);
      mixColor(c, [255, 255, 255], wave * 0.35, c);
      fill(c[0], c[1], c[2]);
      const r = 2.6 + wave * 2.2;
      this.withNode(i, this.bodyScale[i], () => {
        push(); translate(15.5, 3, 0); sphere(r, 6, 4); pop();
        push(); translate(-15.5, 3, 0); sphere(r, 6, 4); pop();
      });
    }
  }

  /** Tentáculos vão para a DynamicMesh compartilhada. */
  renderTentacles(mesh, eye) {
    const glow = this.glowColor();
    for (const t of this.tentacles) t.render(mesh, eye, glow);
  }
}

/** Materiais de quitina (passe com iluminação). */
const Materials = {
  chitin(part) {
    const m = {
      carapace: { fill: [34, 62, 82], spec: [130, 220, 245], shine: 60 },
      jaw:      { fill: [48, 70, 86], spec: [180, 235, 255], shine: 80 },
      ribs:     { fill: [58, 92, 112], spec: [110, 210, 235], shine: 50 },
      fin:      { fill: [22, 96, 122], spec: [90, 255, 240], shine: 40 }
    }[part];
    fill(m.fill[0], m.fill[1], m.fill[2]);
    specularMaterial(m.spec[0], m.spec[1], m.spec[2]);
    shininess(m.shine);
  }
};
