/* Ambiência original sintetizada. Nenhum arquivo de áudio ou biblioteca extra.
 * O AudioContext só nasce dentro do clique explícito no botão de som.
 */
"use strict";

class Soundscape {
  constructor(button) {
    this.button = button;
    this.context = null;
    this.enabled = false;
    this.busy = false;
    this.played = new Set();
    this.lastDistance = 0;
    this.lastUpdate = -1;
    this.button.addEventListener("click", () => this.toggle());
    window.addEventListener("pagehide", () => {
      if (this.context) this.context.close().catch(() => {});
    });
  }

  async toggle() {
    if (this.busy) return;
    this.busy = true;
    try {
      if (!this.context) this.build();
      await this.context.resume();
      this.enabled = !this.enabled;
      this.master.gain.setTargetAtTime(this.enabled && !document.hidden ? 0.32 : 0, this.context.currentTime, 0.15);
      this.button.setAttribute("aria-pressed", String(this.enabled));
      this.button.querySelector("span").textContent = this.enabled ? "Som ligado" : "Ativar som";
    } catch {
      this.enabled = false;
      if (this.context) this.context.close().catch(() => {});
      this.context = null;
      this.button.disabled = true;
      this.button.querySelector("span").textContent = "Som indisponível";
    } finally {
      this.busy = false;
    }
  }

  build() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw new Error("Web Audio indisponível");
    const ctx = new Context();
    this.context = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -24;
    compressor.ratio.value = 4;
    this.master.connect(compressor).connect(ctx.destination);

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 8147, low = 0;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      low = low * 0.96 + (seed / 2147483647 * 2 - 1) * 0.04;
      data[i] = low;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = "lowpass";
    this.windFilter.frequency.value = 850;
    this.wind = ctx.createGain();
    this.wind.gain.value = 0.45;
    noise.connect(this.windFilter).connect(this.wind).connect(this.master);
    noise.start();
    this.voices = [130.81, 196, 261.63, 329.63].map((frequency, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = frequency;
      osc.detune.value = i % 2 ? 3 : -3;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      osc.connect(gain).connect(this.master);
      osc.start();
      return { osc, gain };
    });
    document.addEventListener("visibilitychange", () => {
      if (this.context) this.master.gain.setTargetAtTime(this.enabled && !document.hidden ? 0.32 : 0, ctx.currentTime, 0.2);
    });
  }

  chime(frequency, volume, pan) {
    const ctx = this.context;
    const at = ctx.currentTime;
    const position = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (position) {
      position.pan.value = pan;
      position.connect(this.master);
    }
    // Um harmônico curto dá ataque à nota. A fundamental fica no ar.
    let sounding = 2;
    for (const [ratio, level, decay] of [[1, volume, 1.8], [3, volume * 0.14, 0.52]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(level, at + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      osc.connect(gain).connect(position || this.master);
      osc.start(at);
      osc.stop(at + decay + 0.05);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
        if (--sounding === 0 && position) position.disconnect();
      };
    }
  }

  update(state) {
    const previous = this.lastDistance;
    if (state.elapsed - this.lastUpdate < 0.1) return;
    this.lastDistance = state.distance;
    this.lastUpdate = state.elapsed;
    if (!this.context || !this.enabled || document.hidden) return;
    const now = this.context.currentTime;
    const lift = state.orb.active ? Math.sin(Math.min(1, state.orb.t) * Math.PI / 2) : 0;
    this.windFilter.frequency.setTargetAtTime(450 + state.daylight * 600 + state.speed * 1.5, now, 0.6);
    this.wind.gain.setTargetAtTime(0.35 + state.speed / 700, now, 0.6);
    for (let i = 0; i < this.voices.length; i++) {
      this.voices[i].gain.gain.setTargetAtTime((i < 2 ? 0.012 : 0.002) + lift * (i < 2 ? 0.025 : 0.04), now, 0.9);
    }
    if (state.scene && state.scene.z > -500 && !this.played.has(state.scene.id)) {
      this.played.add(state.scene.id);
      const index = state.scene.index;
      const notes = [261.63, 293.66, 392, 220, 246.94, 329.63, 392, 523.25];
      this.chime(notes[index], 0.055, state.scene.side * 0.36);
    }
    // A resposta, a suspensão e a chegada ao céu têm marcas próprias.
    // Ligar o som no meio do percurso toca apenas os gestos que ainda vêm.
    for (const [at, note, volume, pan] of state.cues) {
      if (previous < at && state.distance >= at) this.chime(note, volume, pan);
    }
  }
}
