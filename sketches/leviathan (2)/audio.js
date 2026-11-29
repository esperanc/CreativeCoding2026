/**
 * Áudio procedural do abismo (Etapa 3) — 100% sintetizado com a Web Audio API,
 * sem nenhum arquivo de som.
 *
 * Grafo de áudio:
 *
 *   drone (2 osc. graves + ruído marrom) ─┐
 *   água (ruído → passa-banda)  ─ panner ─┤
 *   chamado do Leviathan ──────── panner ─┼─► seco ───────────────┐
 *   mordida (pancada + ruído) ─── panner ─┤                       ├─► compressor ─► master ─► saída
 *   sonar (ping → eco) ───────────────────┴─► reverb (convolução) ┘
 *
 *  - Hidrofone (drone): dois osciladores dente-de-serra muito graves e
 *    levemente desafinados (batimento lento) + ruído marrom, num passa-baixa.
 *  - Deslocamento de água: ruído branco num passa-banda cuja frequência e
 *    volume acompanham a velocidade da cabeça do Leviathan; o som é
 *    posicionado em estéreo e atenuado pela distância até a câmera.
 *  - Sonar: "ping" senoidal com eco. O atraso do eco é proporcional à
 *    distância câmera ↔ Leviathan (como um sonar de verdade: ida e volta),
 *    e o ping acelera quando ele caça.
 *  - Chamado: gemido grave que desliza de tom quando o Leviathan começa a caçar.
 *  - Mordida: pancada grave + estalo de ruído no momento da captura.
 *  - Reverberação: resposta ao impulso gerada proceduralmente (ruído com
 *    decaimento exponencial) num ConvolverNode — a "acústica" da fossa.
 *
 * Os navegadores só permitem iniciar áudio após um gesto do usuário, então o
 * AudioContext é criado no primeiro clique/tecla (ver start()).
 */
class AbyssAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.available = !!(window.AudioContext || window.webkitAudioContext);
    this.nextPing = 0;
    this.lastState = null;
  }

  get status() {
    if (!this.available) return "indisponível";
    if (!this.ctx) return "clique para ativar";
    if (this.ctx.state !== "running") return "aguardando clique";
    return this.muted ? "mudo (N)" : "ligado (N muda)";
  }

  /** Chamado em gestos do usuário. Cria o grafo na primeira vez. */
  start() {
    if (!this.available) return;
    try {
      if (!this.ctx) this.build();
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch (err) {
      console.warn("Áudio desativado:", err);
      this.available = false;
    }
  }

  toggleMute() {
    if (!this.ctx) { this.start(); return; }
    this.muted = !this.muted;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : CONFIG.audio.master, t, 0.1);
  }

  build() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = (this.ctx = new Ctx());
    const A = CONFIG.audio;

    // Saída: compressor evita estouros quando vários sons coincidem
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.gain.setTargetAtTime(A.master, ctx.currentTime, 1.5); // entra devagar
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    comp.connect(this.master).connect(ctx.destination);

    this.dry = ctx.createGain();
    this.dry.connect(comp);
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(4.5, 2.6);
    const wet = ctx.createGain();
    wet.gain.value = A.reverbMix;
    this.reverb.connect(wet).connect(comp);

    this.noiseBuffer = this.makeNoise(2);
    this.brownBuffer = this.makeBrownNoise(4);

    this.buildDrone();
    this.buildWater();
  }

  /* -------------------------- Geradores de buffer -------------------------- */

  makeNoise(seconds) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Ruído marrom (integral do branco): energia concentrada nos graves. */
  makeBrownNoise(seconds) {
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    return buf;
  }

  /** Resposta ao impulso estéreo: ruído com decaimento exponencial. */
  makeImpulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  loopSource(buffer) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    return src;
  }

  /* ---------------------------- Camadas contínuas --------------------------- */

  buildDrone() {
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 160;
    lp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.value = 0.32;
    lp.connect(g);
    g.connect(this.dry);
    g.connect(this.reverb);

    for (const [freq, detune] of [[41.2, -7], [55, 6]]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = freq;
      o.detune.value = detune;
      const og = ctx.createGain();
      og.gain.value = 0.18;
      o.connect(og).connect(lp);
      o.start();
    }
    // Movimento lento do filtro (as "correntes" da fossa)
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 60;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();

    const rumble = this.loopSource(this.brownBuffer);
    const rg = ctx.createGain();
    rg.gain.value = 0.55;
    rumble.connect(rg).connect(lp);
  }

  buildWater() {
    const ctx = this.ctx;
    this.waterFilter = ctx.createBiquadFilter();
    this.waterFilter.type = "bandpass";
    this.waterFilter.frequency.value = 300;
    this.waterFilter.Q.value = 0.9;
    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0;
    this.creaturePan = ctx.createStereoPanner();
    this.loopSource(this.noiseBuffer).connect(this.waterFilter);
    this.waterFilter.connect(this.waterGain).connect(this.creaturePan);
    this.creaturePan.connect(this.dry);
    this.creaturePan.connect(this.reverb);
  }

  /* ------------------------------ Por quadro ------------------------------- */

  /**
   * Atualiza os parâmetros contínuos a partir da cena.
   * @param {{leviathan, camera, time: number, paused: boolean}} scene
   */
  update(scene) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const { leviathan: lev, camera } = scene;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const A = CONFIG.audio;

    // Distância e lado (estéreo) da cabeça em relação à câmera
    const c = camera.cam;
    const eye = camera.eye;
    const toHead = p5.Vector.sub(lev.head, eye);
    const dist = toHead.mag();
    const fwd = newVec(c.centerX - c.eyeX, c.centerY - c.eyeY, c.centerZ - c.eyeZ).normalize();
    const right = p5.Vector.cross(fwd, newVec(0, 1, 0)).normalize();
    const pan = dist > 1 ? constrain(-toHead.dot(right) / dist, -1, 1) : 0;
    const near = 1 / (1 + (dist / A.distanceFalloff) ** 2);
    this.proximity = near;

    // Deslocamento de água: mais rápido = mais agudo e mais alto
    const speed = scene.paused ? 0 : lev.headVel.mag();
    const sNorm = constrain(speed / CONFIG.leviathan.states.LUNGE.speed, 0, 1);
    this.waterFilter.frequency.setTargetAtTime(180 + sNorm * sNorm * 1400, t, 0.15);
    this.waterGain.gain.setTargetAtTime((0.04 + sNorm * 0.5) * near, t, 0.15);
    this.creaturePan.pan.setTargetAtTime(pan * 0.85, t, 0.1);

    if (scene.paused) return;

    // Chamado ao começar a caçar
    if (lev.state !== this.lastState) {
      if (lev.state === "HUNT" && this.lastState === "PATROL") this.call(pan, near);
      this.lastState = lev.state;
    }

    // Sonar: intervalo menor durante a caça
    if (t >= this.nextPing) {
      this.ping(dist);
      const hunting = lev.state === "HUNT" || lev.state === "LUNGE";
      this.nextPing = t + (hunting ? A.pingIntervalHunt : A.pingIntervalCalm);
    }
  }

  /* ------------------------------- Eventos -------------------------------- */

  /** Ping com eco: atraso = ida e volta do som até o Leviathan (escalado). */
  ping(dist) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.02;
    const A = CONFIG.audio;

    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(1180, t);
    o.frequency.exponentialRampToValueAtTime(1020, t + 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(A.pingVolume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g);
    g.connect(this.dry);
    g.connect(this.reverb);

    // Eco que "volta" do corpo do Leviathan
    const echoDelay = ctx.createDelay(2);
    echoDelay.delayTime.value = constrain((2 * dist) / A.soundSpeed, 0.08, 1.8);
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = "lowpass";
    echoFilter.frequency.value = 900;
    const echoGain = ctx.createGain();
    echoGain.gain.value = 0.45;
    g.connect(echoDelay).connect(echoFilter).connect(echoGain);
    echoGain.connect(this.dry);
    echoGain.connect(this.reverb);

    o.start(t);
    o.stop(t + 1);
    o.onended = () => {
      // Libera os nós depois que o eco termina
      setTimeout(() => { g.disconnect(); echoGain.disconnect(); }, 2500);
    };
  }

  /** Gemido grave do Leviathan: desliza de tom, com vibrato lento. */
  call(pan, near) {
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.02;
    const dur = 2.6;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(128, t + dur * 0.55);
    o.frequency.exponentialRampToValueAtTime(82, t + dur);
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.5;
    const vibG = ctx.createGain();
    vibG.gain.value = 3;
    vib.connect(vibG).connect(o.frequency);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 520;
    const g = ctx.createGain();
    const peak = 0.12 + 0.35 * near;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = ctx.createStereoPanner();
    p.pan.value = pan * 0.8;
    o.connect(lp).connect(g).connect(p);
    p.connect(this.dry);
    p.connect(this.reverb);
    o.start(t); vib.start(t);
    o.stop(t + dur + 0.1); vib.stop(t + dur + 0.1);
  }

  /** Mordida: pancada grave + estalo filtrado. */
  bite() {
    if (!this.ctx || this.ctx.state !== "running") return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.01;
    const near = this.proximity ?? 0.5;

    const thump = ctx.createOscillator();
    thump.type = "sine";
    thump.frequency.setValueAtTime(110, t);
    thump.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.exponentialRampToValueAtTime(0.25 + 0.5 * near, t + 0.008);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    thump.connect(tg);
    tg.connect(this.dry);
    tg.connect(this.reverb);
    thump.start(t);
    thump.stop(t + 0.5);

    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 1.2;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, t);
    cg.gain.exponentialRampToValueAtTime(0.2 * (0.4 + near), t + 0.005);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    crack.connect(bp).connect(cg);
    cg.connect(this.dry);
    cg.connect(this.reverb);
    crack.start(t, Math.random());
    crack.stop(t + 0.2);
  }
}
