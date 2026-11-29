const MATRIX = { duracao: 1600, fontePx: 18, rastro: 14, velMin: 0.35, velMax: 0.9, cor: [60, 255, 90] };
const CARACTERES = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789NOSTRADAMUS<>=+-*/%';

let matrixCanvas = null, matrixCtx = null, matrixColunas = [], matrixInicio = 0, matrixMeio = null, matrixUltimo = 0;

function garantirMatrix() {
  if (matrixCanvas) return;
  matrixCanvas = document.createElement('canvas');
  matrixCanvas.id = 'matrix';
  document.body.appendChild(matrixCanvas);
  matrixCtx = matrixCanvas.getContext('2d');
}

function iniciarMatrix(aoMeio) {
  garantirMatrix();
  matrixCanvas.width = window.innerWidth;
  matrixCanvas.height = window.innerHeight;
  matrixCanvas.style.display = 'block';
  const n = Math.ceil(matrixCanvas.width / MATRIX.fontePx);
  matrixColunas = Array.from({ length: n }, () => ({
    y: -Math.random() * matrixCanvas.height,
    vel: MATRIX.velMin + Math.random() * (MATRIX.velMax - MATRIX.velMin),
    letras: Array.from({ length: MATRIX.rastro }, () => CARACTERES[Math.floor(Math.random() * CARACTERES.length)]),
  }));
  matrixInicio = performance.now();
  matrixUltimo = matrixInicio;
  matrixMeio = aoMeio;
  requestAnimationFrame(desenharMatrix);
}

function desenharMatrix(agora) {
  const t = (agora - matrixInicio) / MATRIX.duracao;
  if (t >= 1) {
    matrixCanvas.style.display = 'none';
    if (matrixMeio) { matrixMeio(); matrixMeio = null; }
    return;
  }
  if (matrixMeio && t >= 0.5) { matrixMeio(); matrixMeio = null; }

  const passo = Math.min(3, (agora - matrixUltimo) / (1000 / 60)); // em frames de 60 fps
  matrixUltimo = agora;
  const envelope = Math.min(1, t * 5, (1 - t) * 3);
  const ctx = matrixCtx, w = matrixCanvas.width, h = matrixCanvas.height, f = MATRIX.fontePx;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.75 * envelope})`;
  ctx.fillRect(0, 0, w, h);
  ctx.font = `${f}px "Pixelify Sans", monospace`;
  ctx.textBaseline = 'top';
  const [r, g, b] = MATRIX.cor;
  matrixColunas.forEach((c, i) => {
    c.y += c.vel * f * passo;
    if (c.y - MATRIX.rastro * f > h) c.y = -Math.random() * h * 0.5;
    if (Math.random() < 0.3) c.letras[Math.floor(Math.random() * MATRIX.rastro)] = CARACTERES[Math.floor(Math.random() * CARACTERES.length)];
    for (let k = 0; k < MATRIX.rastro; k++) {
      const y = c.y - k * f;
      if (y < -f || y > h) continue;
      const alfa = envelope * (k === 0 ? 1 : (1 - k / MATRIX.rastro) * 0.8);
      ctx.fillStyle = k === 0 ? `rgba(220, 255, 220, ${alfa})` : `rgba(${r}, ${g}, ${b}, ${alfa})`;
      ctx.fillText(c.letras[k], i * f, y);
    }
  });
  requestAnimationFrame(desenharMatrix);
}
