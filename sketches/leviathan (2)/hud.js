/**
 * Painel de informações em HTML sobreposto ao canvas.
 * (DOM é mais barato e mais nítido que texto em WEBGL, que exigiria carregar fonte.)
 */
const STATE_LABELS = {
  PATROL: ["Patrulha", "#4fe3ff"],
  HUNT: ["Caçando", "#ffc04d"],
  LUNGE: ["Bote!", "#ff5a3c"],
  RECOVER: ["Recuperando", "#9fb3c8"]
};

class Hud {
  constructor() {
    this.el = document.getElementById("hud");
    this.stateEl = this.el.querySelector("[data-state]");
    this.modeEl = this.el.querySelector("[data-mode]");
    this.eatenEl = this.el.querySelector("[data-eaten]");
    this.fpsEl = this.el.querySelector("[data-fps]");
    this.camEl = this.el.querySelector("[data-camera]");
    this.audioEl = this.el.querySelector("[data-audio]");
    this.rovKeysEl = this.el.querySelector("[data-rov-keys]");
    this.pausedEl = document.getElementById("paused");
    this.last = {};
  }

  toggle() {
    this.el.classList.toggle("hidden");
  }

  /** Só toca no DOM quando o valor muda. */
  set(key, el, text, color) {
    if (this.last[key] === text) return;
    this.last[key] = text;
    el.textContent = text;
    if (color) el.style.color = color;
  }

  update(lev, paused, camera, audio) {
    const [label, color] = STATE_LABELS[lev.state];
    this.set("state", this.stateEl, label, color);
    this.set("mode", this.modeEl, lev.mode === "lure" ? "Isca (cursor)" : "Autônomo (cardume)");
    this.set("eaten", this.eatenEl, String(lev.preyEaten));
    const spot = camera.mode === "rov" ? (camera.spot.on ? " · luz ligada" : " · luz desligada") : "";
    this.set("camera", this.camEl, camera.label + spot);
    this.set("audio", this.audioEl, audio.status);
    this.rovKeysEl.classList.toggle("hidden", camera.mode !== "rov");
    if (frameCount % 15 === 0) this.set("fps", this.fpsEl, frameRate().toFixed(0));
    this.pausedEl.classList.toggle("hidden", !paused);
  }
}
