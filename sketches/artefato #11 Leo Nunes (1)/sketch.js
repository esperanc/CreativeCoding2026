
let canvas;
let activeScreen;

// Tutorial content
let currentPage = 0;

// ---------- INITIALIZATION ----------

function setup() {
  document.body.style.margin = "0";
  document.body.style.background = "#000";
  document.body.style.fontFamily = "monospace";

  canvas = createCanvas(windowWidth, windowHeight, WEBGL);

  canvas.style("position", "fixed");
  canvas.style("inset", "0");
  canvas.style("z-index", "0");

  noStroke();

  showHome();
}

// ---------- 3D BACKGROUND ----------



function draw() {
  background(5);

  ambientLight(65);

  directionalLight(
    220, 230, 255,
    0.5, 0.5, -1
  );

  pointLight(100, 160, 255, 200, -200, 300);
  pointLight(255, 255, 255, -200, 150, 200);

  let t = frameCount * 0.012;

  // Overall sculpture rotation
  push();

  rotateY(frameCount * 0.002);
  rotateX(sin(t * 0.3) * 0.2);

  const linkCount = 16;
  const radius = 155;

  for (let i = 0; i < linkCount; i++) {

    let angle = TWO_PI * i / linkCount;

    // Organic movement
    let wave1 = sin(t + angle * 2);
    let wave2 = cos(t * 0.7 + angle * 3);

    let x = cos(angle) * radius;
    let y = sin(angle) * radius;

    let z = wave1 * 38 + wave2 * 18;

    // Independent link movement
    let tilt = sin(t + angle * 2) * 0.35;
    let twist = cos(t * 0.8 + angle * 3) * 0.3;

    push();

    translate(x, y, z);

    rotateZ(angle + HALF_PI + tilt);
    rotateY(HALF_PI + twist);
    rotateX(i % 2 === 0 ? 0.7 : -0.7);

    // Alternate metallic tones
    if (i % 2 === 0) {
      specularMaterial(190, 210, 235);
    } else {
      specularMaterial(90, 125, 175);
    }

    shininess(120);

    // Chain link
    torus(42, 12, 48, 24);

    pop();
  }

  pop();

  noStroke();
}


// ---------- OPTIONAL: ANIMATION SETTINGS ----------

function keyPressed() {

  if (key === ' ') {
    noLoop();
  }

  if (key === 'r' || key === 'R') {
    loop();
  }
}



function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ---------- SCREEN SYSTEM ----------

function createScreen(title, subtitle = "") {

  if (activeScreen) {
    activeScreen.remove();
  }

  activeScreen = createDiv();

  activeScreen.style("position", "fixed");
  activeScreen.style("inset", "0");
  activeScreen.style("z-index", "2");

  activeScreen.style("display", "flex");
  activeScreen.style("align-items", "center");
  activeScreen.style("justify-content", "center");

  activeScreen.style("overflow-y", "auto");
  activeScreen.style("padding", "20px");
  activeScreen.style("box-sizing", "border-box");

  // Transparent black overlay
  activeScreen.style(
    "background",
    "rgba(0, 0, 0, 0.65)"
  );

  const panel = createDiv();

  panel.parent(activeScreen);

  panel.style("width", "100%");
  panel.style("max-width", "520px");
  panel.style("box-sizing", "border-box");

  panel.style("padding", "30px");
  panel.style("border", "1px solid rgba(255,255,255,0.2)");
  panel.style("background", "rgba(0,0,0,0.55)");
  panel.style("color", "#fff");

  const heading = createElement("h1", title);

  heading.parent(panel);

  heading.style("font-size", "24px");
  heading.style("letter-spacing", "3px");
  heading.style("margin", "0 0 12px 0");

  if (subtitle) {

    const description = createDiv(subtitle);

    description.parent(panel);

    description.style("color", "#aaa");
    description.style("font-size", "12px");
    description.style("line-height", "1.7");
    description.style("margin-bottom", "25px");
  }

  return panel;
}

// ---------- UI HELPERS ----------

function addButton(parent, label, callback, secondary = false) {

  const button = createButton(label);

  button.parent(parent);
  button.mousePressed(callback);

  button.style("display", "block");
  button.style("width", "100%");
  button.style("padding", "14px");
  button.style("margin-top", "12px");

  button.style(
    "border",
    secondary ? "1px solid #555" : "1px solid #fff"
  );

  button.style(
    "background",
    secondary ? "transparent" : "#fff"
  );

  button.style(
    "color",
    secondary ? "#fff" : "#000"
  );

  button.style("font-family", "monospace");
  button.style("font-size", "12px");
  button.style("cursor", "pointer");

  return button;
}

function addText(parent, content) {

  const paragraph = createDiv(content);

  paragraph.parent(parent);

  paragraph.style("color", "#ccc");
  paragraph.style("font-size", "13px");
  paragraph.style("line-height", "1.8");
  paragraph.style("margin", "20px 0");

  return paragraph;
}

// ---------- HOME ----------

function showHome() {

  const panel = createScreen(
    "BEM VINDOS À OBJKT",
    "UM GUIA PARA SUA ARTE NO UNIVERSO DIGITAL"
  );

  addButton(
    panel,
    "O QUE É OBJKT, BLOCKCHAIN E TEZOS",
    () => showIntroduction(0)
  );

  addButton(
    panel,
    "COMO EXPOR SUA ARTE NA OBJKT",
    () => showTutorial(0)
  );

  addButton(
    panel,
    "SOBRE ESTE ARTEFATO",
    showAbout,
    true
  );

  addButton(
    panel,
    "SHOW BACKGROUND",
    showBackground,
    true
  );
}

// ---------- INTRODUCTION ----------

const introductionPages = [

  {
    title: "O QUE É OBJKT?",
    text: "OBJKT é uma webgaleria onde artistas digitais publicam sua arte, compram e trocam-nas."
  },

  {
    title: "O QUE É BLOCKCHAIN?",
    text: "Blockchain é uma tecnologia de registro digital distribuído. Ela permite registrar informações e transações de maneira verificável. As artes estão registradas na Blockchain Tezos."
  },

  {
    title: "O QUE É TEZOS?",
    text: "Tezos é uma rede blockchain que possui seu próprio ecossistema de aplicações e ativos digitais."
  }

];

function showIntroduction(page) {

  currentPage = page;

  const content = introductionPages[page];

  const panel = createScreen(
    content.title,
    "INTRODUÇÃO // " + (page + 1) + " / " + introductionPages.length
  );

  addText(panel, content.text);

  if (page > 0) {
    addButton(
      panel,
      "BACK",
      () => showIntroduction(page - 1),
      true
    );
  }

  if (page < introductionPages.length - 1) {
    addButton(
      panel,
      "NEXT",
      () => showIntroduction(page + 1)
    );
  }

  addButton(panel, "HOME", showHome, true);
}

// ---------- TUTORIAL ----------

const tutorialPages = [

  {
    title: "01 // A CARTEIRA",
    text: "A primeira coisa necessária é uma carteira Tezos, você pode criar uma através de uma extensão do browser ou via app mobile, recomento a Temple Wallet. ATENÇÃO: Anote bem a sequência de palavras chave de sua conta, pois apenas com esta é possível recuperar a conta."
  },

  {
    title: "02 // CONECTE-SE",
    text: "Acesse OBJKT.com e entre com a sua nova carteira Tezos, siga as instruções e conecte-se à plataforma. Uma vez conectado você pode editar seu perfil. Nesse momento é interessante colocar alguns tezos na carteira para pagar as taxas que virão, alguns centavos bastam! (você pode usar a binance ou até mesmo a conta Google). Além disso com 1 ou mais tz você pode criar uma coleção que permite algumas funcionalidades a mais."
  },

  {
    title: "03 // CRIE & PUBLIQUE",
    text: "Com tudo armado, agora crie a sua arte digital, imagem, animação ou arte interativa. Vá em 'https://objkt.com/create/artwork' e submeta seu Artefato preenchendo o formulário. Com tudo preenchido corretamente agora termine o upload e faça o 'MINT' ou seja 'forge' a sua obra na blockchain, vão ser gerados a quantidade estipulada de NFTS preenchidas no formulário."
  },

  {
    title: "04 // COLOQUE PREÇO E EXPONHA SUA OBRA",
    text: "Uma vez 'mintada' sua obre é uma NFT(ou algumas NFTs), mas para vender falta um último passo: Lista-las, neste passo a quantidade de tokens à venda e o preço das obras pode ser estabelecido"
  },

  {
    title: "05 // DIVULGUE & VENDA SEU ARTEFATO",
    text: "Mesmo sem listar, qualquer um logado já pode ver sua arte em forma de NFT disponível, agora é divulgar e vender. Quem sabe não comprar e colecionar arte dos outros?"
  }

];

function showTutorial(page) {

  currentPage = page;

  const content = tutorialPages[page];

  const panel = createScreen(
    content.title,
    "COMO EXPOR SUA ARTE // " +
    (page + 1) + " / " + tutorialPages.length
  );

  addText(panel, content.text);

  if (page > 0) {
    addButton(
      panel,
      "BACK",
      () => showTutorial(page - 1),
      true
    );
  }

  if (page < tutorialPages.length - 1) {
    addButton(
      panel,
      "NEXT",
      () => showTutorial(page + 1)
    );
  }

  addButton(panel, "HOME", showHome, true);
}

// ---------- ABOUT ----------

function showAbout() {

  const panel = createScreen(
    "SOBRE ESTE ARTEFATO",
    "UMA OBRA INTERATIVA"
  );

  addText(
    panel,
    "Este artefato é uma experiência interativa criada para apresentar conceitos relacionados à arte digital e ao universo das galerias digitais."
  );

  addText(
    panel,
    "Explore os conteúdos, navegue pelas páginas e descubra as possibilidades de exposição da sua própria arte."
  );

  addText(
    panel,
    "Este artefato explica como ele mesmo foi submetido e exposto na galeria OBJKT.com"
  );

  addButton(panel, "HOME", showHome);
}

// ---------- BACKGROUND MODE ----------

function showBackground() {

  if (activeScreen) {
    activeScreen.remove();
  }

  activeScreen = createDiv();

  activeScreen.style("position", "fixed");
  activeScreen.style("inset", "0");
  activeScreen.style("z-index", "2");
  activeScreen.style("pointer-events", "none");

  const button = createButton("HOME");

  button.parent(activeScreen);

  button.mousePressed(showHome);

  button.style("position", "absolute");
  button.style("top", "25px");
  button.style("left", "25px");
  button.style("padding", "12px 25px");
  button.style("background", "#fff");
  button.style("color", "#000");
  button.style("border", "none");
  button.style("font-family", "monospace");
  button.style("cursor", "pointer");

  // Re-enable interaction on the button
  button.style("pointer-events", "auto");
}
