/**
 * Câmera orbital + projeção do cursor no mundo 3D.
 *
 * A versão anterior mapeava mouseX/mouseY direto para X/Y do mundo, o que
 * quebrava assim que a câmera era girada. Aqui lançamos um raio da câmera
 * pelo pixel do cursor e o intersectamos com o plano que passa pelo centro
 * da órbita, de frente para a câmera: a isca fica sempre "sob" o cursor.
 */
class OrbitCamera {
  constructor() {
    this.cam = createCamera();
    setCamera(this.cam); // no p5 2.0.0 createCamera() não ativa a câmera sozinho
    this.reset();
    this._ray = createVector();
  }

  reset() {
    const C = CONFIG.camera;
    this.cam.camera(...C.eye, ...C.center, 0, 1, 0);
    this.applyPerspective();
  }

  applyPerspective() {
    const C = CONFIG.camera;
    this.cam.perspective(radians(C.fovDeg), width / height, C.near, C.far);
  }

  update() {
    orbitControl(...CONFIG.camera.orbitSensitivity);
  }

  get eye() {
    return createVector(this.cam.eyeX, this.cam.eyeY, this.cam.eyeZ);
  }

  /** Ponto do mundo sob o cursor, no plano de frente para a câmera pelo centro da órbita. */
  screenToWorld(sx, sy, out) {
    const c = this.cam;
    const eye = createVector(c.eyeX, c.eyeY, c.eyeZ);
    const center = createVector(c.centerX, c.centerY, c.centerZ);
    const fwd = p5.Vector.sub(center, eye).normalize();
    // Vetor "up" da câmera no p5 aponta para baixo na tela (+Y)
    const down = createVector(c.upX, c.upY, c.upZ);
    down.sub(p5.Vector.mult(fwd, down.dot(fwd))).normalize();
    const right = p5.Vector.cross(fwd, down).normalize();

    const tanHalf = Math.tan(radians(CONFIG.camera.fovDeg) / 2);
    const nx = (sx / width) * 2 - 1;
    const ny = (sy / height) * 2 - 1;
    const ray = this._ray.set(fwd)
      .add(p5.Vector.mult(right, nx * tanHalf * (width / height)))
      .add(p5.Vector.mult(down, ny * tanHalf))
      .normalize();

    // Interseção raio x plano (normal = fwd, passando por center)
    const denom = ray.dot(fwd);
    const dist = p5.Vector.sub(center, eye).dot(fwd) / (denom || 1e-6);
    return out.set(eye).add(ray.mult(dist));
  }
}
