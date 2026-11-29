/**
 * Shaders da água abissal (Etapa 3).
 *
 * Em vez de escrever shaders do zero (e perder as luzes do p5), usamos a API
 * de "hooks" do p5 v2: baseMaterialShader().modify() e baseColorShader().modify()
 * injetam GLSL nos shaders padrão. Assim as luzes do p5 (ambientLight,
 * pointLight, spotLight...) continuam funcionando e só acrescentamos o meio
 * aquático por cima.
 *
 * Efeitos (todos calculados por pixel, em coordenadas do MUNDO):
 *  1. Absorção espectral (depth fog): a água absorve o vermelho muito mais
 *     rápido que o azul. A transmitância é exp(-distância * coeficiente) por
 *     canal, então objetos distantes perdem primeiro o vermelho e somem num
 *     azul-esverdeado escuro, como no oceano real.
 *  2. Cor da água dependente da direção do olhar: mais clara olhando para
 *     cima (resto de luz da superfície), quase preta olhando para o fundo.
 *  3. Cáusticas: padrão de "redes de luz" animado projetado nas superfícies
 *     voltadas para cima, mais forte perto do teto e fraco no leito.
 *  4. Luz volumétrica do holofote do ROV: o raio de cada pixel é amostrado em
 *     N passos; cada passo dentro do cone do holofote soma luz espalhada pelas
 *     partículas da água (os "feixes" visíveis no escuro).
 *  5. Vinheta + grão fino de filme (acabamento de câmera submarina).
 */

const ABYSS_GLSL = {
  // Uniforms e funções do fragment shader, comuns aos dois shaders (material e cor)
  common: `
precision highp float;
uniform vec3 uCamPos;
uniform float uTime;
uniform vec2 uScreenSize;
uniform vec3 uAbsorb;        // coeficientes de absorção por canal (1/unidade)
uniform vec3 uWaterTop;      // cor da água olhando para cima
uniform vec3 uWaterDeep;     // cor da água olhando para baixo
uniform float uFogScale;     // 1 = normal; <1 para objetos bioluminescentes
uniform float uSpotOn;
uniform vec3 uSpotPos;
uniform vec3 uSpotDir;
uniform float uSpotCos;      // cosseno do meio-ângulo do cone
uniform vec3 uSpotColor;
uniform float uVignette;

float abyssHash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 waterColor(vec3 dir) {
  float up = clamp(-dir.y * 0.5 + 0.5, 0.0, 1.0); // +Y do p5 aponta para baixo
  return mix(uWaterDeep, uWaterTop, up * up);
}

// Luz do holofote espalhada ao longo do raio câmera -> pixel.
vec3 spotScatter(vec3 worldPos) {
  if (uSpotOn < 0.5) return vec3(0.0);
  const int STEPS = 14;
  vec3 ray = worldPos - uCamPos;
  float len = min(length(ray), 1400.0);
  vec3 dir = normalize(ray);
  float stepLen = len / float(STEPS);
  // Deslocamento aleatório por pixel elimina o "bandeamento" dos passos
  float jitter = abyssHash(gl_FragCoord.xy + fract(uTime) * 17.0);
  float acc = 0.0;
  for (int i = 0; i < STEPS; i++) {
    float t = (float(i) + jitter) * stepLen;
    vec3 p = uCamPos + dir * t;
    vec3 toP = p - uSpotPos;
    float d = length(toP);
    float c = dot(toP / max(d, 1e-3), uSpotDir);
    float cone = smoothstep(uSpotCos, uSpotCos + 0.05, c);
    // Atenuação: distância ao holofote + absorção até a câmera
    acc += cone * exp(-d * 0.0022) * exp(-t * 0.0012);
  }
  return uSpotColor * acc * stepLen * 0.0024;
}

vec3 applyWater(vec3 color, vec3 worldPos, float fogScale) {
  vec3 ray = worldPos - uCamPos;
  float dist = length(ray);
  vec3 dir = ray / max(dist, 1e-3);
  vec3 transmittance = exp(-uAbsorb * dist * fogScale);
  vec3 c = color * transmittance + waterColor(dir) * (1.0 - transmittance);
  c += spotScatter(worldPos);
  return c;
}

vec3 cameraFinish(vec3 c) {
  vec2 uv = gl_FragCoord.xy / uScreenSize;
  vec2 q = uv - 0.5;
  float vig = 1.0 - dot(q, q) * uVignette;
  float grain = (abyssHash(gl_FragCoord.xy + uTime * 61.0) - 0.5) * 0.025;
  return max(c * vig + grain, 0.0);
}
`,

  // Passa posição e normal do mundo para o fragment shader
  vertexDecl: `OUT vec3 vWorldPos; OUT vec3 vWorldNormal;`,
  fragmentDecl: `IN vec3 vWorldPos; IN vec3 vWorldNormal;`,
  worldInputs: `(Vertex inputs) {
    vWorldPos = inputs.position;
    vWorldNormal = inputs.normal;
    return inputs;
  }`,

  caustics: `
uniform float uCaustics;
// Cáusticas: soma de ondas senoidais deformadas por outras ondas,
// elevada a uma potência para formar as "redes" finas de luz.
float causticPattern(vec2 p, float t) {
  vec2 q = p * 0.012;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 w = q * (1.0 + fi * 0.7) + vec2(t * (0.18 + fi * 0.05), -t * (0.13 + fi * 0.04));
    w += vec2(sin(w.y * 1.7 + t * 0.9), cos(w.x * 1.3 - t * 0.7)) * 0.6;
    c += abs(sin(w.x) * sin(w.y));
  }
  return pow(1.0 - c / 3.0, 6.0);
}
`
};

class AbyssShaders {
  constructor() {
    const G = ABYSS_GLSL;

    // Passe com iluminação: neblina + cáusticas sobre o resultado do Phong
    this.material = baseMaterialShader().modify({
      vertexDeclarations: G.vertexDecl,
      fragmentDeclarations: G.common + G.fragmentDecl + G.caustics,
      "Vertex getWorldInputs": G.worldInputs,
      "vec4 combineColors": `(ColorComponents components) {
        vec4 color = vec4(0.0);
        color.rgb += components.diffuse * components.baseColor;
        color.rgb += components.ambient * components.ambientColor;
        color.rgb += components.specular * components.specularColor;
        color.rgb += components.emissive;

        // Cáusticas só em faces voltadas para cima (-Y), mais fortes no alto.
        // É luz que chega à superfície: tinge de azul-esverdeado e realça a cor do material.
        float facingUp = clamp(-normalize(vWorldNormal).y, 0.0, 1.0);
        float depthFade = clamp(1.0 - (vWorldPos.y + 400.0) / 1300.0, 0.35, 1.0);
        float caustic = causticPattern(vWorldPos.xz, uTime) * facingUp * depthFade;
        color.rgb += (vec3(0.16, 0.42, 0.5) + components.baseColor) * caustic * uCaustics;

        color.a = components.opacity;
        return color;
      }`,
      "vec4 getFinalColor": `(vec4 color) {
        color.rgb = cameraFinish(applyWater(color.rgb, vWorldPos, uFogScale));
        return color;
      }`
    });

    // Passe sem iluminação (cúpula, peixes, fotóforos, tentáculos, partículas)
    this.color = baseColorShader().modify({
      vertexDeclarations: G.vertexDecl,
      fragmentDeclarations: G.common + G.fragmentDecl,
      "Vertex getWorldInputs": G.worldInputs,
      "vec4 getFinalColor": `(vec4 color) {
        color.rgb = cameraFinish(applyWater(color.rgb, vWorldPos, uFogScale));
        return color;
      }`
    });
  }

  /** Atualiza os uniforms dos dois shaders uma vez por quadro. */
  update({ time, camPos, spot }) {
    const S = CONFIG.water;
    for (const sh of [this.material, this.color]) {
      sh.setUniform("uCamPos", [camPos.x, camPos.y, camPos.z]);
      sh.setUniform("uTime", time);
      sh.setUniform("uScreenSize", [width * pixelDensity(), height * pixelDensity()]);
      sh.setUniform("uAbsorb", S.absorb);
      sh.setUniform("uWaterTop", S.top.map((v) => v / 255));
      sh.setUniform("uWaterDeep", S.deep.map((v) => v / 255));
      sh.setUniform("uFogScale", 1);
      sh.setUniform("uVignette", S.vignette);
      sh.setUniform("uSpotOn", spot.active ? 1 : 0);
      sh.setUniform("uSpotPos", [spot.pos.x, spot.pos.y, spot.pos.z]);
      sh.setUniform("uSpotDir", [spot.dir.x, spot.dir.y, spot.dir.z]);
      sh.setUniform("uSpotCos", Math.cos(spot.angle));
      sh.setUniform("uSpotColor", spot.color.map((v) => v / 255));
    }
    this.material.setUniform("uCaustics", S.caustics);
  }

  /** Objetos que emitem luz atravessam a água "melhor" (menos neblina). */
  useLit() {
    shader(this.material);
  }

  useUnlit(fogScale = 1) {
    this.color.setUniform("uFogScale", fogScale);
    shader(this.color);
  }
}
