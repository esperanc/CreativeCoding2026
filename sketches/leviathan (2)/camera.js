/**
 * Sistema de câmeras (Etapa 3) + projeção do cursor no mundo 3D.
 *
 * Modos (tecla C alterna):
 *  - "free":  câmera orbital livre (orbitControl), como nas etapas anteriores.
 *  - "chase": câmera dorsal que persegue o Leviathan por trás e por cima do
 *             crânio, com atraso suavizado (mola criticamente amortecida),
 *             olhando um pouco à frente da cabeça.
 *  - "rov":   submarino/ROV pilotado pelo jogador. Arrastar o mouse gira a
 *             vista; W/A/S/D move, Q/E sobe/desce. Um holofote (spotLight)
 *             sai do ROV na direção do olhar; L liga/desliga o holofote.
 *
 * A troca de modo é suavizada: a câmera interpola da posição anterior para a
 * nova durante ~0,8 s em vez de "cortar" de forma brusca.
 */
const CAMERA_MODES = ["free", "chase", "rov"];
const CAMERA_LABELS = { free: "Livre (órbita)", chase: "Dorsal (perseguição)", rov: "ROV + holofote" };

class CameraRig {
  constructor() {
    this.cam = createCamera();
    setCamera(this.cam); // no p5 2.0.0 createCamera() não ativa a câmera sozinho
    this.mode = "free";

    // Estado da câmera dorsal (posição/alvo suavizados)
    this.chaseEye = newVec();
    this.chaseLook = newVec();

    // Estado do ROV
    this.rov = { pos: newVec(), yaw: 0, pitch: 0, vel: newVec() };
    this.spot = {
      on: true,        // preferência do usuário (tecla L)
      active: false,   // on E no modo ROV: é o que os shaders e as luzes usam
      pos: newVec(),
      dir: newVec(0, 0, -1),
      angle: radians(CONFIG.rov.spotAngleDeg),
      color: CONFIG.rov.spotColor
    };

    // Transição entre modos
    this.blend = 1;
    this.fromEye = newVec();
    this.fromLook = newVec();

    this._eye = newVec();
    this._look = newVec();
    this._ray = newVec();

    // Teclas físicas pressionadas (KeyboardEvent.code). Rastreamos nós mesmos
    // porque no p5 2.0.0 keyIsDown(87) não funciona mais com códigos numéricos,
    // e .code não depende do layout do teclado nem do Shift/Caps Lock.
    this.keys = new Set();
    window.addEventListener("keydown", (e) => this.keys.add(e.code));
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear()); // evita tecla "presa"
    this.lastMouse = { x: 0, y: 0 };
    this.wasDragging = false;
    this.reset();
  }

  get label() {
    return CAMERA_LABELS[this.mode];
  }

  reset() {
    const C = CONFIG.camera;
    if (this.mode === "rov") this.resetRov();
    else this.cam.camera(...C.eye, ...C.center, 0, 1, 0);
    this.blend = 1;
    this.applyPerspective();
  }

  resetRov() {
    const R = CONFIG.rov;
    this.rov.pos.set(...R.start);
    this.rov.vel.set(0, 0, 0);
    this.rov.yaw = Math.PI;      // olhando para -Z (centro da fossa)
    this.rov.pitch = -0.12;
  }

  applyPerspective() {
    const C = CONFIG.camera;
    this.cam.perspective(radians(C.fovDeg), width / height, C.near, C.far);
  }

  cycleMode() {
    const i = CAMERA_MODES.indexOf(this.mode);
    this.setMode(CAMERA_MODES[(i + 1) % CAMERA_MODES.length]);
  }

  setMode(mode, leviathan) {
    if (mode === this.mode) return;
    const c = this.cam;
    // Guarda de onde estamos vindo para a transição suave
    this.fromEye.set(c.eyeX, c.eyeY, c.eyeZ);
    this.fromLook.set(c.centerX, c.centerY, c.centerZ);
    this.blend = 0;

    if (mode === "rov") {
      // O ROV "assume" de onde a câmera está, olhando para onde ela olhava
      const d = p5.Vector.sub(this.fromLook, this.fromEye).normalize();
      this.rov.pos.set(this.fromEye);
      this.clampRov();
      this.rov.yaw = Math.atan2(d.x, d.z);
      this.rov.pitch = Math.asin(constrain(-d.y, -1, 1));
      this.rov.vel.set(0, 0, 0);
    } else if (mode === "chase") {
      this.chaseEye.set(this.fromEye);
      this.chaseLook.set(this.fromLook);
    }
    this.mode = mode;
  }

  /** Atualiza a câmera do quadro. dt em segundos. */
  update(dt, leviathan) {
    if (this.mode === "free") {
      // Durante a transição o orbitControl esperaria a câmera "parada"
      if (this.blend >= 1) orbitControl(...CONFIG.camera.orbitSensitivity);
      else this.blendTo(dt, ...CONFIG.camera.eye, ...CONFIG.camera.center);
    } else if (this.mode === "chase") {
      this.updateChase(dt, leviathan);
    } else {
      this.updateRov(dt);
    }
    this.updateSpot();
  }

  /** Câmera dorsal: alvo atrás/acima do crânio, perseguido com suavização exponencial. */
  updateChase(dt, lev) {
    const C = CONFIG.chase;
    const head = lev.spine[0];
    const neck = lev.spine[C.anchorSeg];
    // Ponto desejado: atrás da vértebra-âncora, acima da quilha
    const eye = this._eye.set(neck.pos)
      .add(p5.Vector.mult(neck.forward, -C.back))
      .add(p5.Vector.mult(neck.up, C.up));
    // Olha à frente da cabeça (para onde ela vai)
    const look = this._look.set(head.pos).add(p5.Vector.mult(head.forward, C.lookAhead));

    // Mantém a câmera dentro da fossa (nunca abaixo do leito)
    eye.y = Math.min(eye.y, CONFIG.world.floorY - 60);

    const k = 1 - Math.exp(-C.stiffness * dt);
    this.chaseEye.lerp(eye, k);
    this.chaseLook.lerp(look, Math.min(1, k * 1.6));
    this.blendTo(dt, this.chaseEye.x, this.chaseEye.y, this.chaseEye.z,
      this.chaseLook.x, this.chaseLook.y, this.chaseLook.z);
  }

  /** ROV: movimento com inércia (arrasto da água) e olhar com o mouse. */
  updateRov(dt) {
    const R = CONFIG.rov;
    const rov = this.rov;

    // Olhar: arrastar o mouse gira yaw/pitch. O deslocamento é medido entre
    // quadros (movedX depende de movementX, que nem todo ambiente fornece).
    const dragging = mouseIsPressed && this.pointerOnCanvas();
    if (dragging && this.wasDragging) {
      rov.yaw -= (mouseX - this.lastMouse.x) * R.lookSensitivity;
      rov.pitch = constrain(rov.pitch - (mouseY - this.lastMouse.y) * R.lookSensitivity, -1.35, 1.35);
    }
    this.wasDragging = dragging;
    this.lastMouse.x = mouseX;
    this.lastMouse.y = mouseY;

    const fwd = this.rovForward(this._look);
    const right = newVec(-Math.cos(rov.yaw), 0, Math.sin(rov.yaw)); // direita da tela
    const thrust = newVec();
    const K = this.keys;
    if (K.has("KeyW") || K.has("ArrowUp")) thrust.add(fwd);
    if (K.has("KeyS") || K.has("ArrowDown")) thrust.sub(fwd);
    if (K.has("KeyD") || K.has("ArrowRight")) thrust.add(right);
    if (K.has("KeyA") || K.has("ArrowLeft")) thrust.sub(right);
    if (K.has("KeyQ")) thrust.y -= 1;           // sobe (-Y)
    if (K.has("KeyE")) thrust.y += 1;           // desce
    if (thrust.magSq() > 0) thrust.normalize().mult(R.thrust * dt);

    rov.vel.add(thrust).mult(Math.exp(-R.drag * dt));
    rov.pos.add(p5.Vector.mult(rov.vel, dt));
    this.clampRov();

    const target = p5.Vector.add(rov.pos, fwd);
    this.blendTo(dt, rov.pos.x, rov.pos.y, rov.pos.z, target.x, target.y, target.z);
  }

  rovForward(out) {
    const { yaw, pitch } = this.rov;
    // pitch > 0 = olhar para cima (-Y no p5)
    return out.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  }

  /** O ROV fica dentro da cúpula visível e acima do leito. */
  clampRov() {
    const W = CONFIG.world;
    const p = this.rov.pos;
    const maxR = CONFIG.rov.maxRadius;
    const r = Math.hypot(p.x, p.z);
    if (r > maxR) { p.x *= maxR / r; p.z *= maxR / r; }
    p.y = constrain(p.y, W.ceilingY - 250, W.floorY - 50);
  }

  /** Holofote: no ROV sai da câmera; nos outros modos fica desligado. */
  updateSpot() {
    const s = this.spot;
    s.active = this.mode === "rov" && s.on;
    if (!s.active) return;
    const c = this.cam;
    s.dir.set(c.centerX - c.eyeX, c.centerY - c.eyeY, c.centerZ - c.eyeZ).normalize();
    // Levemente abaixo da câmera (como um holofote no casco), para os feixes aparecerem
    s.pos.set(c.eyeX, c.eyeY + 14, c.eyeZ);
  }

  toggleSpot() {
    this.spot.on = !this.spot.on;
  }

  /**
   * Aplica a câmera, interpolando a partir da posição antiga durante as
   * transições entre modos (smoothstep).
   */
  blendTo(dt, ex, ey, ez, lx, ly, lz) {
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / CONFIG.camera.transitionSeconds);
      const t = this.blend * this.blend * (3 - 2 * this.blend);
      const e = this.fromEye, l = this.fromLook;
      ex = lerp(e.x, ex, t); ey = lerp(e.y, ey, t); ez = lerp(e.z, ez, t);
      lx = lerp(l.x, lx, t); ly = lerp(l.y, ly, t); lz = lerp(l.z, lz, t);
    }
    this.cam.camera(ex, ey, ez, lx, ly, lz, 0, 1, 0);
  }

  pointerOnCanvas() {
    return mouseX >= 0 && mouseY >= 0 && mouseX <= width && mouseY <= height;
  }

  get eye() {
    return newVec(this.cam.eyeX, this.cam.eyeY, this.cam.eyeZ);
  }

  /**
   * Ponto do mundo sob o cursor. Lança um raio da câmera pelo pixel do cursor
   * e o intersecta com o plano de frente para a câmera a `depth` unidades
   * (por padrão, a distância até o centro da órbita).
   */
  screenToWorld(sx, sy, out, depth = null) {
    const c = this.cam;
    const eye = newVec(c.eyeX, c.eyeY, c.eyeZ);
    const center = newVec(c.centerX, c.centerY, c.centerZ);
    const fwd = p5.Vector.sub(center, eye).normalize();
    // Vetor "up" da câmera no p5 aponta para baixo na tela (+Y)
    const down = newVec(c.upX, c.upY, c.upZ);
    down.sub(p5.Vector.mult(fwd, down.dot(fwd))).normalize();
    const right = p5.Vector.cross(fwd, down).normalize();

    const tanHalf = Math.tan(radians(CONFIG.camera.fovDeg) / 2);
    const nx = (sx / width) * 2 - 1;
    const ny = (sy / height) * 2 - 1;
    const ray = this._ray.set(fwd)
      .add(p5.Vector.mult(right, nx * tanHalf * (width / height)))
      .add(p5.Vector.mult(down, ny * tanHalf))
      .normalize();

    // Interseção raio x plano (normal = fwd)
    const planeDist = depth ?? p5.Vector.sub(center, eye).dot(fwd);
    const denom = ray.dot(fwd);
    return out.set(eye).add(ray.mult(planeDist / (denom || 1e-6)));
  }
}
