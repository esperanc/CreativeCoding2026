/* =========================================================================
   RECONSTITUIÇÃO                               projeto final — segunda etapa
   Artur Taboada Dios Carvalho

   DOIS objetos do mesmo material e do mesmo tamanho são atingidos. Eles
   trincam, os cacos de ambos se misturam na mesma mesa, alguns somem — e
   então o programa remonta os dois olhando APENAS para o formato das bordas
   quebradas. A partir do momento em que os cacos se separam, o solucionador
   não sabe mais de onde veio nenhum deles: não recebe posição, não recebe
   rotação, não recebe vizinhança e NÃO É INFORMADO DE QUANTOS OBJETOS HÁ.
   Recebe um saco de contornos. Que ele separe os dois é metade do assunto
   desta etapa.

   A tese continua a mesma: a informação que permite remontar um objeto
   quebrado não está em lugar nenhum além da ASPEREZA DA FRATURA. Uma
   superfície de ruptura frágil não é lisa — ela é rugosa, e a rugosidade é a
   MESMA dos dois lados da quebra, porque os dois lados eram o mesmo lugar um
   instante antes. É por isso que um restaurador diz que dois cacos eram
   vizinhos sem nunca ter visto a peça inteira. Tirada a aspereza, não sobra
   nada: duas bordas lisas de mesmo comprimento são indistinguíveis, e por
   isso a borda original do disco — que é lisa, porque não é uma quebra —
   nunca casa com coisa alguma. Isso não é um caso especial tratado à parte
   no código; cai fora sozinho.

   O QUE MUDOU DA ETAPA 1

   Na etapa 1 havia um objeto só, nada faltava, e cada casamento era julgado
   sozinho. Com dois objetos na mesa tudo isso quebra, e de um jeito
   instrutivo: os dois discos têm o mesmo raio, de modo que um arco de borda
   de um encaixa num arco de borda do outro — e vários encaixam, e todos
   concordam entre si, porque superpor duas circunferências iguais é um
   movimento rígido perfeitamente legítimo. A primeira versão desta etapa
   fundia os dois discos num só, sempre.

   Daí as três exigências novas, todas de natureza diferente da aspereza:

     FÍSICA — dois cacos não podem ocupar o mesmo lugar. Cada caco carrega
     sondas, pontos bem dentro dele; se alguma cai dentro de outro caco, o
     encaixe é recusado. Desligando essa regra, a medição dá 1,93 grupos por
     quebra com grupos misturados e 89,9% dos cacos no lugar; ligando-a, dá
     exatamente 2 grupos, nenhum misturado e 99,5%.

     TOPOLÓGICA — os ciclos agora são fechados e CONFERIDOS. Na etapa 1 um
     par que fecharia ciclo era recusado sem ser olhado, o que jogava fora a
     evidência mais forte que existe: se A encaixa em B, B em C e C em A, os
     três movimentos têm de se cancelar ao dar a volta.

     REDUNDÂNCIA — juntar dois grupos é a decisão mais perigosa do programa,
     porque errar ali não desloca um caco, desloca vinte. Uma ponte entre
     dois grupos só vale se as OUTRAS pontes conhecidas entre eles pedirem o
     mesmo movimento, ou se ela for excepcionalmente justa.

   COMO A PEÇA É QUEBRADA

   Não com Voronoi, que é o atalho de sempre e dá um padrão que não se parece
   com nada quebrado. O padrão aqui é o do impacto em placa frágil: trincas
   RADIAIS partindo do ponto atingido e trincas CIRCUNFERENCIAIS ligando
   radiais vizinhas, com os anéis cada vez mais espaçados à medida que se
   afastam — cacos miúdos perto da pancada, cacos grandes na periferia. É o
   desenho que qualquer um reconhece num para-brisa. Três materiais mudam a
   conta: vidro reparte-se num leque regular, cerâmica racha em poucas cunhas
   grandes, gelo se estilhaça em muitos pedaços miúdos.

   Cada trinca é áspera. A rugosidade é gerada como uma soma de harmônicos
   cuja amplitude cai com a frequência segundo um expoente — o jeito usual de
   escrever uma curva auto-afim. Em fratura frágil esse expoente ronda 0,8,
   e é medido assim em vidro, metal e rocha.

   COMO O SOLUCIONADOR TRABALHA

     1. Reamostra cada contorno a passo constante e guarda, para cada ponto,
        quanto a tangente girou desde o início — um número que não muda se o
        caco for girado ou arrastado.
     2. PENEIRA: para cada par de cacos, procura trechos em que esse giro
        acumulado corre junto nos dois, um deles lido ao contrário.
     3. CONFERE: em cada trecho candidato, acha por mínimos quadrados o
        movimento rígido que põe uma borda sobre a outra e mede o que sobra,
        em pixels. Depois estica o trecho pelas pontas até as duas bordas se
        afastarem — e é aí que a vizinhança ganha um fim preciso.
     4. DESAMBIGUA: trechos rivais pela mesma beirada se anulam, a não ser que
        um se destaque por ser bem mais longo ou bem mais justo.
     5. MONTA, agora de forma incremental: as peças ganham posição à medida
        que são aceitas, os ciclos são conferidos em vez de recusados, e todo
        encaixe passa pela prova física de não ocupar lugar já ocupado.

   Não há nenhuma etapa de achar cantos, e não é por economia: eu tentei, e a
   medição derrubou a ideia. Nos cantos verdadeiros a curva vira em média 88
   graus, mas os mais fracos viram 5, enquanto a aspereza no meio de uma
   trinca chega a virar 42. As duas populações se sobrepõem e não existe
   limiar que as separe. O canto aparece sozinho no passo 3, como a posição
   em que duas bordas param de concordar.

   Para que o problema não seja de brincadeira, cada caco sofre um DESGASTE
   independente antes de ser entregue: um amassado suave no contorno, do tipo
   que lascar uma beirada produz. Sem isso, dois cacos vizinhos teriam a borda
   idêntica ao bit e o casamento seria exato — o que não acontece com nada que
   se quebra de verdade.

   O QUE SE VÊ NO FIM

   Os dois objetos voltam a ficar inteiros, lado a lado, mas TORTOS e cada um
   por sua conta. Encaixe é informação relativa: os cacos sabem quem era
   vizinho de quem, e não sabem que lado era para cima — nem qual dos dois
   grupos ficava à esquerda. A reconstituição só é correta a menos de um
   movimento rígido por grupo, e a inclinação com que cada um termina é essa
   ignorância aparecendo. O que sobrar boiando são os cacos que sumiram da
   conta ou os miúdos demais para serem identificados.

   TECLAS
     R ............. quebra dois objetos novos
     espaço ........ pausa
     A ............. avança para a próxima fase
     T ............. quebra duas placas de vidro temperado: o caso que o
                     método ainda não resolve, por causa dos lados retos
     E ............. acende ou apaga os trechos casados
     D ............. mostra a conferência: grupos, acertos e recusas
     S ............. salva a imagem num arquivo PNG
   ========================================================================= */

// ------------------------------------------------------------------ ajustes

/*  Três materiais, que são três jeitos de uma placa ceder: o vidro reparte-se
    num leque regular, a cerâmica racha em poucas cunhas grandes, o gelo se
    estilhaça em muitos pedaços miúdos. O que muda entre eles é só a geometria
    — quantas trincas radiais partem do impacto, quantos anéis as cruzam, quão
    depressa os anéis se afastam e quanta rugosidade cabe em cada trinca.

    O solucionador não é informado do material, e não precisa ser: ele não
    olha o padrão da quebra, olha a aspereza, que é a mesma coisa nos três.  */
const MATERIAIS = [
  /*  Cada material tem a sua cor, e não é enfeite: sem ela não dava para
      saber, olhando, qual estava na tela. O vidro é frio e translúcido; a
      cerâmica é quente e opaca, com o enchimento bem mais forte, porque
      cerâmica não deixa passar luz; o gelo é o mais claro e o mais
      transparente de todos. Os DOIS objetos de uma mesma quebra continuam
      idênticos entre si — é entre quebras que a cor muda.                  */
  // vidro comum: leque regular, cacos miúdos no centro e grandes na periferia
  { nome: 'vidro', forma: 'disco', raios: [7, 10], aneis: 3,
    miolo: 0.13, cresce: 1.75, funde: 0.22, aspereza: 0.050,
    cor: { corpo: [150, 180, 236], borda: [198, 216, 252], enchimento: 32, halo: [32, 42, 80] } },
  // cerâmica: um anel só, as radiais correm do miolo até a borda em cunhas longas
  { nome: 'ceramica', forma: 'disco', raios: [6, 9], aneis: 1,
    miolo: 0.14, cresce: 2.00, funde: 0.12, aspereza: 0.042,
    cor: { corpo: [214, 170, 132], borda: [246, 220, 190], enchimento: 72, halo: [66, 46, 34] } },
  // gelo: muitos anéis e trincas arqueadas, lascando em concha
  { nome: 'gelo', forma: 'disco', raios: [9, 12], aneis: 3,
    miolo: 0.10, cresce: 1.45, funde: 0.12, aspereza: 0.062, concha: 0.16,
    cor: { corpo: [104, 226, 210], borda: [188, 252, 242], enchimento: 24, halo: [20, 66, 62] } },
];

/*  O VIDRO TEMPERADO ficou de fora da roda, e o motivo é a parte mais
    interessante desta entrega. Ele está implementado — é uma placa quadrada
    com malha cartesiana, que é mesmo outro mecanismo: temperado está sob
    tensão interna, cede por inteiro de uma vez e se estilhaça em grãos
    pequenos e parecidos, sem leque nenhum em torno do impacto.

    O problema não é a malha, é a BORDA. A borda lisa de um disco é um arco,
    que só desliza sobre si mesmo girando em torno de um centro; a borda lisa
    de uma placa é um SEGMENTO RETO, e dois segmentos retos encaixam em
    qualquer posição ao longo um do outro. Medindo: com os lados retos, 55,6%
    dos cacos voltam ao lugar; asperando os mesmos lados e mudando mais nada,
    90,2%. É a reta, e só ela.

    Deixar este material no sorteio seria entregar um caso quebrado; escondê-lo
    seria pior. Ele está na tecla T, como exibição do limite do método, e
    resolvê-lo é objetivo declarado da etapa 3.                             */
const TEMPERADO = { nome: 'vidro temperado', forma: 'placa', celulas: [4, 6],
  funde: 0.10, aspereza: 0.055,
  cor: { corpo: [196, 164, 234], borda: [236, 218, 252], enchimento: 38, halo: [54, 38, 74] } };
const FALTAM = 0.10;          // até quanto dos cacos some antes de começar
const AMOSTRAS = 40;          // pontos em que cada trinca é desenhada
const HARMONICOS = 40;        // quantos termos na soma que faz a aspereza
const HURST = 0.8;            // expoente de rugosidade da fratura frágil

/*  Uma trinca vai quase reta e é áspera de perto: o desvio grande é pequeno e
    o detalhe miúdo é o que sobra. Com poucos harmônicos o primeiro domina e a
    trinca serpenteia feito rio — na tela virava peça de quebra-cabeça, não
    vidro partido. Com muitos, o desenho fica certo E o casamento fica mais
    fácil, porque a informação que identifica uma borda está no número de
    ondulações independentes, não no tamanho delas. A aspereza real é de
    alguns décimos por cento; aqui está exagerada para poder ser vista. O
    valor em si vem do material.                                             */

/*  O desgaste é o que impede o casamento de ser exato. Cada caco é amassado
    por conta própria depois de separado, de modo que duas bordas vizinhas
    deixam de ser idênticas e passam a ser apenas parecidas.                 */
const DESGASTE = 0.0012;       // em fração do raio do disco

const FUNDO   = [13, 14, 19];
const CASADO  = [255, 206, 128];
const TENTATIVA = [120, 214, 236];

// ------------------------------------------------------------------ estado
let Rd, Cx, Cy;                    // raio de um disco e centro da tela
let material = MATERIAIS[0];
let discos = [];                   // os objetos na mesa: centro e ponto atingido
let trincas = [];                  // as polilinhas das trincas, para a animação
let cacos = [];
let sumiram = 0;                   // quantos cacos foram retirados da mesa
let naMesa = [];                   // os índices dos cacos que restaram
let conferencia = null;
let fase = 0, marco = 0, parado = false;
let trabalho = null;               // a busca em andamento
let brilhos = [];                  // trechos recém-testados, apagando
let verPares = true, verDados = false;

/*  A fase 3 é a busca, e não tem duração fixa: ela acaba quando a varredura
    acaba, o que depende do número de cacos e da máquina. O valor abaixo é só
    o tempo mínimo que ela fica na tela, para a varredura não passar voando
    numa máquina rápida.                                                     */
const DURACAO = [800, 1700, 1500, 2600, 2300, 1500];
//                 0      1     2      3      4      5
//              intacto trinca parte procura monta repousa

let tela;                          // o canvas, guardado para poder receber foco

function setup() {
  tela = createCanvas(windowWidth, windowHeight);
  /*  Sem isto o quadro não é focalizável, e sem foco ele não recebe tecla
      nenhuma quando está embutido numa página: rodando dentro de um quadro,
      o teclado só chega ao sketch depois que alguém clica dentro dele. Por
      isso o clique, além de quebrar os objetos, devolve o foco — sem isso
      as teclas simplesmente não valem até que se clique uma primeira vez. */
  tela.elt.setAttribute('tabindex', '0');
  tela.elt.style.outline = 'none';
  focar();
  dimensionar();
  novo();
}

// devolve o teclado ao sketch; falha em silêncio se o navegador não deixar
function focar() {
  try {
    if (tela && tela.elt) tela.elt.focus({ preventScroll: true });
    window.focus();
  } catch (e) { /* sem foco, resta o clique, que é o que importa */ }
}

function dimensionar() {
  Cx = width / 2;
  Cy = height / 2;
  /*  Dois discos lado a lado precisam caber na largura antes da pancada, e os
      cacos precisam caber espalhados depois dela. O raio sai da mais apertada
      das duas exigências.                                                   */
  Rd = min(width * 0.20, height * 0.34);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  dimensionar();
  novo();
}

function novo(forcado) {
  quebrar(forcado);
  espalhar();

  /*  A linha abaixo é o compromisso do projeto, e está escrita assim de
      propósito: o solucionador recebe uma lista de contornos e MAIS NADA.
      Não recebe os cacos, não recebe suas posições, não recebe a ordem em
      que foram criados — a lista é embaralhada antes de entrar.

      A busca NÃO é feita aqui. Resolver uma quebra inteira de uma vez levava
      um quarto de segundo na minha máquina e bem mais numa lenta, e isso
      aparecia como uma tela branca no começo: o navegador não desenha quadro
      nenhum enquanto uma função não devolve. A busca passou a ser feita aos
      poucos, alguns pares por quadro, durante a fase em que ela é mostrada.
      Não é só conserto de desempenho: ela é a parte mais interessante do
      programa e estava acontecendo escondida.                               */
  const sacola = embaralhar(naMesa.map((i) => cacos[i].local));
  trabalho = comecarBusca(sacola.contornos, sacola.ordem.map((k) => naMesa[k]));
  conferencia = null;
  brilhos = [];

  fase = 0;
  marco = millis();
}

/* =========================================================================
   PARTE 1 — QUEBRAR
   ========================================================================= */

/*  Uma curva áspera com as duas pontas presas. Soma de meias-ondas: sin(k·π·t)
    vale zero em t=0 e em t=1 para todo k inteiro, então a soma começa e
    termina exatamente onde deve, sem precisar corrigir as pontas depois. A
    amplitude de cada termo cai com a frequência elevada a -(H+1/2), que é a
    forma de escrever um perfil auto-afim de expoente H.                     */
function perfilAspero(n, amplitude, quantos) {
  const H = quantos || HARMONICOS;
  const a = [], f = [];
  let soma = 0;
  for (let k = 1; k <= H; k++) {
    const peso = pow(k, -(HURST + 0.5)) * random(0.55, 1.45);
    a.push(peso * (random() < 0.5 ? -1 : 1));
    f.push(k);
    soma += peso * peso;
  }
  const escala = amplitude / sqrt(soma / 2);
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    let v = 0;
    for (let k = 0; k < H; k++) v += a[k] * sin(Math.PI * f[k] * t);
    out.push(v * escala);
  }
  return out;
}

/*  Uma curvatura constante somada à trinca, em meia-onda: é o que faz a
    fratura do gelo sair em lasca de concha, encurvada, em vez de seguir o
    anel. Vale só para as trincas circunferenciais, e só nesse material.    */
function arquear(pts, amplitude) {
  if (!amplitude) return pts;
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const d = amplitude * sin(Math.PI * t);
    const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const m = sqrt(tx * tx + ty * ty) || 1;
    out.push([pts[i][0] - (ty / m) * d, pts[i][1] + (tx / m) * d]);
  }
  return out;
}

// desloca cada ponto de uma polilinha na direção perpendicular a ela
function asperar(pts, amplitude, quantos) {
  const d = perfilAspero(pts.length, amplitude, quantos);
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const m = sqrt(tx * tx + ty * ty) || 1;
    out.push([pts[i][0] - (ty / m) * d[i], pts[i][1] + (tx / m) * d[i]]);
  }
  return out;
}

// caminho entre dois pontos dados em polares em torno do impacto de um disco
function caminhoPolar(D, a1, r1, a2, r2, n) {
  let d = a2 - a1;
  while (d > Math.PI) d -= TWO_PI;
  while (d < -Math.PI) d += TWO_PI;
  const ox = D.centro[0] + D.imp[0], oy = D.centro[1] + D.imp[1];
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const ang = a1 + d * t, rr = r1 + (r2 - r1) * t;
    out.push([ox + cos(ang) * rr, oy + sin(ang) * rr]);
  }
  return out;
}

// distância do impacto até a borda do disco, na direção de ângulo `ang`
function ateABorda(D, ang) {
  const ux = cos(ang), uy = sin(ang);
  const b = D.imp[0] * ux + D.imp[1] * uy;
  const c = D.imp[0] * D.imp[0] + D.imp[1] * D.imp[1] - Rd * Rd;
  return -b + sqrt(max(0, b * b - c));
}

/*  Agora há mais de um objeto na mesa, e eles são do mesmo material, do mesmo
    tamanho e quebrados do mesmo jeito — de propósito. Separá-los a olho é
    impossível, e o solucionador não é avisado de quantos são. Que ele os
    separe sozinho é metade do assunto desta etapa.                          */
function quebrar(forcado) {
  material = forcado || MATERIAIS[floor(random(MATERIAIS.length))];
  const quantos = 2;

  discos = [];
  for (let k = 0; k < quantos; k++) {
    const cx = (k - (quantos - 1) / 2) * Rd * 2.45;
    const da = random(TWO_PI), dr = random(Rd * 0.42);
    discos.push({ centro: [cx, 0], imp: [cos(da) * dr, sin(da) * dr], forma: material.forma });
  }

  cacos = [];
  trincas = [];
  proximaTrinca = 0;
  for (let k = 0; k < quantos; k++) quebrarUm(discos[k], k);

  /*  E alguns cacos somem antes de a remontagem começar. Numa bancada de
      restauro isso é a regra, não a exceção: a peça chega incompleta. Para o
      programa, um caco que sumiu é um buraco que precisa ficar sendo buraco —
      a tentação de tapá-lo com o pedaço mais parecido é exatamente o erro que
      a conferência procura.

      Eles são MARCADOS, não removidos. A primeira versão os tirava da lista
      aqui, e o efeito na tela era absurdo: o objeto aparecia já incompleto
      antes de ser atingido. Um caco só pode sumir depois de existir — então
      ele é desenhado inteiro, trinca junto com os outros, e só se apaga no
      momento em que os cacos se espalham pela mesa.                        */
  sumiram = floor(random(0, FALTAM * cacos.length + 1));
  for (const i of mexer(cacos.map((_, i) => i)).slice(0, sumiram)) cacos[i].sumiu = true;
  naMesa = cacos.map((_, i) => i).filter((i) => !cacos[i].sumiu);
}

let proximaTrinca = 0;             // numeração global das trincas

function malhaDisco(D) {
  const NRAIOS = floor(random(material.raios[0], material.raios[1] + 1));
  const NA = material.aneis;

  /*  Os nós da fratura. Nó (i, j) é o cruzamento da trinca radial i com o
      anel j. O anel 0 é o pequeno contorno em volta do ponto atingido, onde
      o material se pulveriza; o anel NA é a borda do disco, que não é trinca
      nenhuma. Os raios dos anéis crescem em progressão geométrica, que é o
      que faz os cacos aumentarem de tamanho conforme se afastam.            */
  const r0 = Rd * material.miolo;
  const passo = [];
  for (let j = 0; j <= NA; j++) {
    passo.push((pow(material.cresce, j) - 1) / (pow(material.cresce, NA) - 1));
  }

  const no = [], angBase = [];
  for (let i = 0; i < NRAIOS; i++) {
    angBase.push((i * TWO_PI) / NRAIOS + random(-0.33, 0.33) / NRAIOS * TWO_PI);
  }
  angBase.sort((p, q) => p - q);

  for (let i = 0; i < NRAIOS; i++) {
    const linha = [];
    // a trinca radial não sai reta: o ângulo vagueia um pouco ao se afastar
    const desvio = perfilAspero(NA + 1, 0.055);
    const alcance = ateABorda(D, angBase[i] + desvio[NA]);
    for (let j = 0; j <= NA; j++) {
      const ang = angBase[i] + desvio[j];
      let r = r0 + (alcance - r0) * passo[j];
      if (j > 0 && j < NA) r *= 1 + random(-0.07, 0.07);
      if (j === NA) r = ateABorda(D, ang);
      linha.push({ ang, r });
    }
    no.push(linha);
  }

  /*  As arestas. Uma aresta é uma trinca inteira entre dois nós, e é o objeto
      que o solucionador vai tentar casar mais adiante. Cada uma é criada UMA
      vez e usada pelos dois cacos que ela separa — com o sentido invertido
      de um lado. É nisso que está a aspereza compartilhada. A numeração é
      global, para que dois cacos de discos diferentes nunca possam parecer
      vizinhos quando a conferência for medir o acerto.                      */
  const arestas = [];
  const novaAresta = (pts, borda) => {
    arestas.push({ pts, borda, id: proximaTrinca++ });
    return arestas.length - 1;
  };

  const ox = D.centro[0] + D.imp[0], oy = D.centro[1] + D.imp[1];
  const radial = [], anel = [], aro = [];
  for (let i = 0; i < NRAIOS; i++) {
    radial.push([]);
    anel.push([]);
    for (let j = 0; j < NA; j++) {
      const A = no[i][j], B = no[i][j + 1];
      const base = caminhoPolar(D, A.ang, A.r, B.ang, B.r, AMOSTRAS);
      const corda = dist(base[0][0], base[0][1], base[AMOSTRAS - 1][0], base[AMOSTRAS - 1][1]);
      radial[i].push(novaAresta(asperar(base, corda * material.aspereza), false));
    }
    for (let j = 0; j <= NA; j++) {
      const k = (i + 1) % NRAIOS;
      const A = no[i][j], B = no[k][j];
      if (j === NA) {
        // a borda do disco: um arco de circunferência, liso, que não é quebra
        const a1 = atan2(oy + sin(A.ang) * A.r - D.centro[1], ox + cos(A.ang) * A.r - D.centro[0]);
        const a2 = atan2(oy + sin(B.ang) * B.r - D.centro[1], ox + cos(B.ang) * B.r - D.centro[0]);
        let d = a2 - a1;
        while (d <= 0) d += TWO_PI;
        const pts = [];
        for (let s = 0; s < AMOSTRAS; s++) {
          const t = s / (AMOSTRAS - 1);
          pts.push([D.centro[0] + cos(a1 + d * t) * Rd, D.centro[1] + sin(a1 + d * t) * Rd]);
        }
        aro.push(novaAresta(pts, true));
      } else {
        const base = caminhoPolar(D, A.ang, A.r, B.ang, B.r, AMOSTRAS);
        const corda = dist(base[0][0], base[0][1], base[AMOSTRAS - 1][0], base[AMOSTRAS - 1][1]);
        const arco = arquear(base, corda * (material.concha || 0));
        anel[i].push(novaAresta(asperar(arco, corda * material.aspereza), false));
      }
    }
  }

  /*  As células. Cada uma é uma volta fechada escrita como lista de arestas
      com sentido: +1 percorre a aresta como ela foi criada, -1 ao contrário.
      Escrever assim, e não como lista de pontos, é o que permite dissolver
      uma trinca depois sem precisar recalcular geometria nenhuma.           */
  const celulas = [];
  const miolo = [];
  for (let i = 0; i < NRAIOS; i++) miolo.push([anel[i][0], 1]);
  celulas.push(miolo);

  for (let i = 0; i < NRAIOS; i++) {
    const k = (i + 1) % NRAIOS;
    for (let j = 0; j < NA; j++) {
      const deCima = j + 1 === NA ? aro[i] : anel[i][j + 1];
      celulas.push([
        [anel[i][j], -1],
        [radial[i][j], 1],
        [deCima, 1],
        [radial[k][j], -1],
      ]);
    }
  }

  return { celulas, arestas };
}

/* =========================================================================
   VIDRO TEMPERADO — uma placa que se estilhaça em grãos quase iguais

   Este é outro mecanismo, não outro ajuste do mesmo. Vidro temperado está
   sob tensão interna: quando cede, cede por inteiro e quase ao mesmo tempo,
   e o que sobra não é um leque em torno do ponto atingido, mas uma porção de
   grãos pequenos e parecidos espalhados por toda a peça. A malha aqui é
   cartesiana, não polar: uma grade de quadriláteros com os nós sacudidos de
   lugar, numa placa quadrada em vez de um disco.

   Para o solucionador, isso troca um problema por outro mais difícil. A
   borda lisa de um disco é um arco, que só encaixa noutro arco de mesmo
   raio; a borda lisa de uma placa é um segmento RETO, e dois segmentos retos
   de mesmo comprimento encaixam sempre, em qualquer posição ao longo deles.
   A peneira de ambiguidade é a mesma e continua dando conta, mas a prova é
   mais dura — e é por isso que valia a pena implementar este material.
   ========================================================================= */
function malhaPlaca(D) {
  const NX = floor(random(material.celulas[0], material.celulas[1] + 1));
  const NY = floor(random(material.celulas[0], material.celulas[1] + 1));
  const lado = Rd * 1.72;
  const px = -lado / 2 + D.centro[0], py = -lado / 2 + D.centro[1];
  const dx = lado / NX, dy = lado / NY;

  // nós sacudidos, menos nos lados da placa, que são retos
  const no = [];
  for (let i = 0; i <= NX; i++) {
    const col = [];
    for (let j = 0; j <= NY; j++) {
      const naBorda = i === 0 || i === NX;
      const naBase = j === 0 || j === NY;
      col.push([
        px + i * dx + (naBorda ? 0 : random(-0.26, 0.26) * dx),
        py + j * dy + (naBase ? 0 : random(-0.26, 0.26) * dy),
      ]);
    }
    no.push(col);
  }

  const arestas = [];
  const novaAresta = (pts, borda) => {
    arestas.push({ pts, borda, id: proximaTrinca++ });
    return arestas.length - 1;
  };
  const liga = (A, B, borda) => {
    const base = [];
    for (let s = 0; s < AMOSTRAS; s++) {
      const t = s / (AMOSTRAS - 1);
      base.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]);
    }
    if (borda) return novaAresta(base, true);
    const corda = dist(A[0], A[1], B[0], B[1]);
    return novaAresta(asperar(base, corda * material.aspereza), false);
  };

  const H = [], V = [];
  for (let i = 0; i <= NX; i++) { H.push([]); V.push([]); }
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j <= NY; j++) H[i][j] = liga(no[i][j], no[i + 1][j], j === 0 || j === NY);
  }
  for (let i = 0; i <= NX; i++) {
    for (let j = 0; j < NY; j++) V[i][j] = liga(no[i][j], no[i][j + 1], i === 0 || i === NX);
  }

  const celulas = [];
  for (let i = 0; i < NX; i++) {
    for (let j = 0; j < NY; j++) {
      celulas.push([
        [H[i][j], 1],
        [V[i + 1][j], 1],
        [H[i][j + 1], -1],
        [V[i][j], -1],
      ]);
    }
  }
  return { celulas, arestas };
}

/*  O que é comum aos dois mecanismos: dissolver algumas trincas, para os
    cacos não saírem todos do mesmo tamanho, e transformar as voltas de
    arestas em contornos de pontos.                                         */
function quebrarUm(D, origem) {
  const { celulas, arestas } = D.forma === 'placa' ? malhaPlaca(D) : malhaDisco(D);

  /*  Nem toda trinca vai até o fim: onde ela falha, dois cacos que seriam
      separados saem grudados num só. É o que tira a regularidade da malha e
      dá tamanhos irregulares. Duas trincas que se encontram num mesmo nó
      nunca são dissolvidas juntas, para que todo nó continue sendo um canto
      de verdade.                                                            */
  const dono = new Map();
  for (let c = 0; c < celulas.length; c++) {
    for (const [e] of celulas[c]) {
      if (dono.has(e)) dono.get(e).push(c); else dono.set(e, [c]);
    }
  }
  const nosGastos = new Set();
  const internas = [...dono.keys()].filter((e) => dono.get(e).length === 2);
  const vivo = celulas.map((b) => b);
  const paraOnde = celulas.map((_, i) => i);
  const raiz = (i) => (paraOnde[i] === i ? i : (paraOnde[i] = raiz(paraOnde[i])));

  for (const e of mexer(internas)) {
    if (random() > material.funde) continue;
    const a = arestas[e].pts[0].join(), b = arestas[e].pts[AMOSTRAS - 1].join();
    if (nosGastos.has(a) || nosGastos.has(b)) continue;
    const p = raiz(dono.get(e)[0]), q = raiz(dono.get(e)[1]);
    if (p === q) continue;
    // no disco, a célula 0 é o miolo pulverizado; fundi-la a um setor produzia
    // cacos em forma de haltere, com um pescoço fino que não parece quebra
    if (D.forma !== 'placa' && (p === 0 || q === 0)) continue;
    const juntos = fundir(vivo[p], vivo[q], e);
    if (!juntos) continue;
    nosGastos.add(a);
    nosGastos.add(b);
    vivo[p] = juntos;
    paraOnde[q] = p;
  }

  // transforma as voltas de arestas em contornos de pontos
  const sobreviventes = new Set();
  for (let i = 0; i < celulas.length; i++) {
    if (raiz(i) !== i) continue;
    const pts = [], ids = [];
    for (const [e, s] of vivo[i]) {
      ids.push(arestas[e].id);
      if (!arestas[e].borda) sobreviventes.add(e);
      const seq = s > 0 ? arestas[e].pts : [...arestas[e].pts].reverse();
      for (let k = 0; k < seq.length - 1; k++) pts.push([seq[k][0], seq[k][1]]);
    }
    if (pts.length < 12) continue;
    cacos.push(montarCaco(pts, ids, origem));
  }

  // as trincas que a dissolução apagou não chegaram a correr: não se desenham
  for (const e of sobreviventes) trincas.push({ pts: arestas[e].pts, disco: origem });
}

// embaralha uma lista, devolvendo uma cópia
function mexer(v) {
  const out = [...v];
  for (let i = out.length - 1; i > 0; i--) {
    const j = floor(random(i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/*  Funde duas voltas que compartilham a aresta `e`: tira a aresta das duas e
    emenda o que sobra. Se elas dividirem mais de uma aresta, a fusão deixaria
    um contorno quebrado em dois pedaços, e por isso é recusada.             */
function fundir(P, Q, e) {
  if (P.filter(([x]) => x === e).length !== 1) return null;
  if (Q.filter(([x]) => x === e).length !== 1) return null;
  const comuns = P.filter(([x]) => Q.some(([y]) => y === x)).length;
  if (comuns !== 1) return null;
  const ip = P.findIndex(([x]) => x === e);
  const iq = Q.findIndex(([x]) => x === e);
  const depois = (L, i) => [...L.slice(i + 1), ...L.slice(0, i)];
  return [...depois(P, ip), ...depois(Q, iq)];
}

/*  Monta o caco: guarda a verdade (onde ele estava) e produz o contorno LOCAL,
    que é o único dado que o solucionador vai receber. O contorno local é
    centrado no próprio centroide e girado por um ângulo sorteado, para que
    nem por acidente sobre uma orientação comum de que se possa tirar
    proveito. Depois disso ele é desgastado por conta própria.               */
function montarCaco(pts, ids, origem) {
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; }
  cx /= pts.length; cy /= pts.length;

  const giro = random(TWO_PI);
  const co = cos(-giro), si = sin(-giro);
  let local = pts.map(([x, y]) => {
    const dx = x - cx, dy = y - cy;
    return [dx * co - dy * si, dx * si + dy * co];
  });
  local = asperar(fecharSuave(local), Rd * DESGASTE, 5);
  local.pop();                      // tira o ponto duplicado do fechamento

  return {
    local,
    ids,                            // quais trincas formam a borda: a verdade
    origem,                         // de que disco veio: só para conferir depois
    casadas: [],
    verdade: { ang: giro, x: cx, y: cy },
    espalhado: null,
    solucao: null,
    colocado: false,
  };
}

/*  O desgaste é aplicado ao contorno inteiro, que é fechado; `asperar` prende
    as duas pontas em zero, e num contorno fechado as duas pontas são o mesmo
    ponto. Sem isso haveria um degrau exatamente ali. Duplicar o primeiro
    ponto no fim resolve: o degrau cai sobre um ponto que não existe.        */
function fecharSuave(pts) {
  return [...pts, [pts[0][0], pts[0][1]]];
}

/* =========================================================================
   PARTE 2 — ESPALHAR
   ========================================================================= */

/*  Espalha os cacos pela tela. A grade sozinha não basta: os cacos têm
    tamanhos muito diferentes e os grandes invadem a casa dos vizinhos. Depois
    da grade vem um afastamento — cada par que se sobrepõe empurra um ao outro
    algumas vezes, até ninguém encostar em ninguém. É o mesmo gesto de quem
    espalha os cacos na mesa antes de começar a remontar.                    */
function espalhar() {
  /*  Quem foi retirado ganha uma rota de fuga: sai da mesa pela borda da
      tela, no rumo que já tinha em relação ao próprio objeto, e sai ANTES
      dos outros se espalharem. Antes eles apenas se apagavam no lugar, e o
      efeito era nenhum — ninguém via peça nenhuma sumir, e no fim aparecia
      um buraco sem explicação. Uma peça que falta precisa ser vista indo
      embora, senão o buraco no fim parece defeito do programa.             */
  const longe = sqrt(width * width + height * height) * 0.75;
  for (const c of cacos) {
    c.espalhado = c.verdade;
    if (!c.sumiu) continue;
    const D = discos[c.origem];
    let dx = c.verdade.x - D.centro[0], dy = c.verdade.y - D.centro[1];
    const m = sqrt(dx * dx + dy * dy) || 1;
    dx /= m; dy /= m;
    c.fuga = { ang: c.verdade.ang + random(-1.4, 1.4),
               x: c.verdade.x + dx * longe, y: c.verdade.y + dy * longe };
  }
  const raio = cacos.map((c) => {
    let r = 0;
    for (const p of c.local) r = max(r, sqrt(p[0] * p[0] + p[1] * p[1]));
    return r;
  });

  const colunas = ceil(sqrt(naMesa.length * (width / height)));
  const linhas = ceil(naMesa.length / colunas);
  const ordem = mexer(naMesa.slice());
  const pos = cacos.map(() => [0, 0]);
  for (let k = 0; k < ordem.length; k++) {
    const i = ordem[k];
    pos[i] = [((k % colunas) + 0.5) / colunas - 0.5, (floor(k / colunas) + 0.5) / linhas - 0.5];
    pos[i] = [pos[i][0] * width * 0.9 + random(-12, 12), pos[i][1] * height * 0.86 + random(-12, 12)];
  }

  const limX = width * 0.47, limY = height * 0.45;
  for (let it = 0; it < 320; it++) {
    for (const i of naMesa) {
      for (const j of naMesa) {
        if (j <= i) continue;
        const dx = pos[j][0] - pos[i][0], dy = pos[j][1] - pos[i][1];
        const d = sqrt(dx * dx + dy * dy) || 0.01;
        const quer = (raio[i] + raio[j]) * 1.02;
        if (d >= quer) continue;
        const e = ((quer - d) / d) * 0.5;
        pos[i][0] -= dx * e; pos[i][1] -= dy * e;
        pos[j][0] += dx * e; pos[j][1] += dy * e;
      }
    }
    for (const i of naMesa) {
      pos[i][0] = constrain(pos[i][0], -limX + raio[i], limX - raio[i]);
      pos[i][1] = constrain(pos[i][1], -limY + raio[i], limY - raio[i]);
    }
  }

  for (const i of naMesa) {
    cacos[i].espalhado = { ang: random(TWO_PI), x: pos[i][0], y: pos[i][1] };
  }
}

// entrega os contornos em ordem sorteada, e guarda a ordem para conferir depois
function embaralhar(contornos) {
  const ordem = mexer(contornos.map((_, i) => i));
  return { contornos: ordem.map((i) => contornos[i]), ordem };
}

/* =========================================================================
   PARTE 3 — O SOLUCIONADOR
   A partir daqui nada sabe de disco, de impacto nem de vizinhança. A única
   entrada é `contornos`: uma lista de polilinhas fechadas.

   A primeira versão disto procurava os CANTOS de cada caco, para cortar o
   contorno em arestas e comparar aresta com aresta. Medindo, a ideia caiu:
   nos cantos verdadeiros a curva vira em média 88 graus, mas os mais fracos
   viram só 5, enquanto a aspereza, no meio de uma trinca, chega a virar 42.
   As duas populações se sobrepõem e não existe limiar que as separe. Canto,
   aqui, não é uma coisa que dê para achar.

   O que está no lugar não precisa de canto nenhum: procurar, entre dois
   cacos, o TRECHO MAIS LONGO em que as duas rugosidades coincidem. Cada
   contorno é reamostrado a passo constante e vira uma sequência de curvaturas
   — quanto a curva vira a cada passo —, que não muda se o caco for girado ou
   arrastado. Dois cacos vizinhos têm, em algum ponto, uma corrida longa de
   curvaturas iguais, uma delas lida ao contrário. Onde essa corrida acaba é
   onde a vizinhança acaba, e isso dá o canto de graça, sem procurá-lo.
   ========================================================================= */

const PASSO = 0.0025;      // reamostragem do contorno, em fração do raio
const SUAVE = 2;          // meia-janela da suavização da curvatura
const TRECHO = 0.10;     // corrida mínima aceita, em fração do raio

/*  Prepara a busca sem executá-la: reamostra os contornos, monta as somas de
    giro e enfileira todos os pares a comparar. Nada de caro acontece aqui.  */
function comecarBusca(contornos, ordem) {
  const d = Rd * PASSO;
  const preparar = (p) => {
    const k = curvaturas(p);
    /*  Sondas: alguns pontos bem dentro da peça, usados depois para saber se
        dois cacos foram parar um em cima do outro. O centroide sozinho não
        serve, porque num caco em forma de L ele cai fora da própria peça.  */
    let cx = 0, cy = 0;
    for (const q of p) { cx += q[0]; cy += q[1]; }
    cx /= p.length; cy /= p.length;
    const sondas = [[cx, cy]];
    for (let t = 0; t < 6; t++) {
      const q = p[floor((t * p.length) / 6)];
      sondas.push([cx + (q[0] - cx) * 0.45, cy + (q[1] - cy) * 0.45]);
    }
    let raio = 0;
    for (const q of p) raio = max(raio, dist(cx, cy, q[0], q[1]));
    /*  O contorno é fechado, então uma corrida pode passar pelo ponto onde a
        lista começa. Dobrar a sequência antes de somar deixa o acumulado ser
        lido por diferença em qualquer trecho, inclusive nos que dão a volta. */
    const soma = [0];
    for (let i = 0; i < 2 * k.length; i++) soma.push(soma[i] + k[i % k.length]);
    return { p, k, soma, sondas, centro: [cx, cy], raio };
  };
  const frente = contornos.map((pts) => preparar(uniformizar(pts, d)));
  const verso = frente.map((f) => preparar([...f.p].reverse()));

  const fila = [];
  for (let i = 0; i < frente.length; i++) {
    for (let j = i + 1; j < frente.length; j++) fila.push([i, j]);
  }

  return {
    frente, verso, ordem, fila,
    minimo: max(8, floor((Rd * TRECHO) / d)),
    passo: 0,
    brutos: [],
    atual: null,
    inicio: 0,
    pronto: false,
  };
}

/*  Avança a busca alguns pares, respeitando um teto de tempo para que uma
    máquina lenta apenas demore mais, em vez de engasgar o quadro.           */
/*  O ritmo é dado pelo RELÓGIO, não por um número de pares por quadro. A
    primeira versão repartia a fila por um número fixo de quadros, e o efeito
    era que a mesma busca levava dois segundos numa máquina rápida e nove
    numa lenta, ou numa quebra com mais cacos. Agora olha-se quanto do tempo
    previsto já passou e faz-se a fração correspondente da fila. O teto por
    quadro continua existindo para a animação não engasgar: numa máquina que
    não dê conta, a busca simplesmente demora mais do que o previsto.       */
const ALVO = 4500;        // quanto a varredura deve durar, em milissegundos

function avancarBusca() {
  const t = trabalho;
  if (!t || t.pronto) return;
  if (!t.inicio) t.inicio = millis();
  const devia = ceil((t.fila.length * (millis() - t.inicio)) / ALVO);
  const ate = millis() + 9;
  while (t.passo < devia && t.passo < t.fila.length && millis() < ate) {
    const [i, j] = t.fila[t.passo++];
    const achados = procurar(t.frente[i], t.verso[j], t.minimo);
    for (const r of achados) t.brutos.push({ i, j, ...r });
    t.atual = { i, j };
    for (const r of achados) {
      brilhos.push({ caco: t.ordem[i], pts: fatia(t.frente[i].p, r.a, r.L), nasceu: millis() });
      brilhos.push({ caco: t.ordem[j], pts: fatia(t.verso[j].p, r.b, r.L), nasceu: millis() });
    }
  }
  if (t.passo >= t.fila.length) { terminarBusca(); t.pronto = true; }
}

function terminarBusca() {
  const t = trabalho;
  const { frente, verso, brutos, ordem } = t;
  const solucao = fechar(frente, verso, brutos);
  acomodar(solucao, ordem);
  conferencia = conferir(solucao, ordem);
}

/*  Com todos os trechos na mão, decide quais valem, aceita os pares e encaixa.
    Esta parte é barata: o caro era a varredura.                             */
/* =========================================================================
   DOIS CACOS NÃO PODEM OCUPAR O MESMO LUGAR

   Esta é a restrição física que a etapa 1 não usava, e com ela o resto fica
   possível. O teste é barato: cada caco carrega algumas SONDAS, pontos bem
   dentro dele, e invadir é ter sonda caindo dentro de outro caco. Um disco
   posto em cima de outro acende dezenas de sondas de uma vez; dois vizinhos
   encostados, nenhuma — é a diferença entre tocar e ocupar.
   ========================================================================= */

// a sonda está dentro do contorno? conta cruzamentos de uma semirreta
function dentroDoContorno(x, y, pts) {
  let dentro = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > y) !== (b[1] > y) &&
        x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) dentro = !dentro;
  }
  return dentro;
}

/*  Quantas sondas de `moveis` caem dentro de alguma peça de `firmes`. As
    sondas são levadas para o sistema local da peça testada em vez de o
    contorno dela ser levado para o mundo: é a mesma conta ao contrário, e
    poupa transformar centenas de pontos para testar meia dúzia.            */
function invasoes(F, moveis, firmes, limite) {
  let n = 0;
  for (const u of moveis) {
    const A = F[u.k];
    for (const v of firmes) {
      if (u.k === v.k) continue;
      const B = F[v.k];
      const cxA = u.pose.x + A.centro[0] * cos(u.pose.ang) - A.centro[1] * sin(u.pose.ang);
      const cyA = u.pose.y + A.centro[0] * sin(u.pose.ang) + A.centro[1] * cos(u.pose.ang);
      const cxB = v.pose.x + B.centro[0] * cos(v.pose.ang) - B.centro[1] * sin(v.pose.ang);
      const cyB = v.pose.y + B.centro[0] * sin(v.pose.ang) + B.centro[1] * cos(v.pose.ang);
      if (dist(cxA, cyA, cxB, cyB) > A.raio + B.raio) continue;
      const atras = inv(v.pose);
      const ca = cos(u.pose.ang), sa = sin(u.pose.ang);
      const cb = cos(atras.ang), sb = sin(atras.ang);
      for (const q of A.sondas) {
        const wx = u.pose.x + q[0] * ca - q[1] * sa;
        const wy = u.pose.y + q[0] * sa + q[1] * ca;
        const lx = atras.x + wx * cb - wy * sb;
        const ly = atras.y + wx * sb + wy * cb;
        if (dentroDoContorno(lx, ly, B.p)) { n++; if (n >= limite) return n; }
      }
    }
  }
  return n;
}

const INVASAO = 3;        // a partir de quantas sondas um encaixe é recusado
const MAIORIA = 0;        // quantas pontes discordantes a mais ainda se toleram
const FIANCA = 0.0015;    // resíduo máximo de uma ponte sem apoio, em fração do raio

/* =========================================================================
   MONTAGEM

   Na etapa 1 a montagem era uma árvore: um par que fecharia ciclo era
   recusado sem ser olhado. Isso jogava fora a evidência mais forte que
   existe. Se A encaixa em B, B em C e C em A, os três movimentos têm de se
   cancelar ao dar a volta, e um casamento falso quase nunca passa nesse
   teste. Agora o ciclo é fechado e CONFERIDO: quando fecha, confirma os
   outros dois; quando não fecha, o par é descartado por incoerência, mesmo
   tendo parecido bom sozinho.

   A montagem também virou incremental, com as peças ganhando posição à
   medida que são aceitas, porque sem posição não há como aplicar a outra
   restrição nova: a de que duas peças não podem ocupar o mesmo lugar.
   ========================================================================= */
function fechar(frente, verso, brutos) {
  const planos = desambiguar(brutos, frente.map((f) => f.p.length));
  // corrida mais longa primeiro: é a evidência mais forte de vizinhança
  planos.sort((u, v) => v.L - u.L || u.erro - v.erro);

  const pose = frente.map(() => null);
  const grupo = frente.map(() => -1);
  const membros = new Map();
  const aceitos = [];
  let ciclosOk = 0, ciclosRuins = 0, barrados = 0, incoerentes = 0, solitarias = 0;
  let proximo = 0;

  const colocar = (k, p, g) => {
    pose[k] = p; grupo[k] = g;
    if (!membros.has(g)) membros.set(g, []);
    membros.get(g).push(k);
  };
  const postos = (g) => membros.get(g).map((k) => ({ k, pose: pose[k] }));

  for (const c of planos) {
    // movimento que leva o sistema local de j para o de i
    const T = encaixar(fatia(verso[c.j].p, c.b, c.L), fatia(frente[c.i].p, c.a, c.L));
    const pi = pose[c.i], pj = pose[c.j];

    if (!pi && !pj) {
      const g = proximo++;
      colocar(c.i, { ang: 0, x: 0, y: 0 }, g);
      colocar(c.j, T, g);
      aceitos.push(c);
      continue;
    }

    if (pi && !pj) {
      const nova = comp(pi, T);
      if (invasoes(frente, [{ k: c.j, pose: nova }], postos(grupo[c.i]), INVASAO) >= INVASAO) {
        barrados++; continue;
      }
      colocar(c.j, nova, grupo[c.i]);
      aceitos.push(c);
      continue;
    }

    if (!pi && pj) {
      const nova = comp(pj, inv(T));
      if (invasoes(frente, [{ k: c.i, pose: nova }], postos(grupo[c.j]), INVASAO) >= INVASAO) {
        barrados++; continue;
      }
      colocar(c.i, nova, grupo[c.j]);
      aceitos.push(c);
      continue;
    }

    if (grupo[c.i] === grupo[c.j]) {
      // ciclo: o par é testado contra as posições que já existem
      if (concordam(comp(pi, T), pj)) { ciclosOk++; aceitos.push(c); }
      else ciclosRuins++;
      continue;
    }

    /*  Dois grupos distintos: a ponte propõe mover um grupo inteiro sobre o
        outro, e é a decisão mais perigosa que o programa toma — errar aqui
        não desloca um caco, desloca vinte. Por isso a ponte não decide
        sozinha: procuram-se as OUTRAS pontes já conhecidas entre os mesmos
        dois grupos e pergunta-se se elas pedem o mesmo movimento. Uma que
        discorde basta para recusar. É a mesma exigência de redundância que
        vale para o resto, aplicada onde mais importa.                       */
    const M = comp(pi, comp(T, inv(pj)));
    const gb = grupo[c.j], ga = grupo[c.i];
    let aFavor = 0, discorda = 0;
    for (const o of planos) {
      if (o === c) continue;
      const gi = grupo[o.i], gj = grupo[o.j];
      if (!pose[o.i] || !pose[o.j]) continue;
      if (!((gi === ga && gj === gb) || (gi === gb && gj === ga))) continue;
      const To = encaixar(fatia(verso[o.j].p, o.b, o.L), fatia(frente[o.i].p, o.a, o.L));
      const Mo = comp(pose[o.i], comp(To, inv(pose[o.j])));
      if (concordam(gi === ga ? Mo : inv(Mo), M)) aFavor++; else discorda++;
    }
    if (discorda > aFavor + MAIORIA) { incoerentes += discorda; continue; }
    /*  E uma ponte sozinha, sem nenhuma outra apoiando, só serve se for
        excepcionalmente justa. Medindo 110 fusões, as corretas tinham
        resíduo entre 0,03 e 0,34 px e as erradas entre 0,34 e 0,70 — e toda
        fusão errada era de ponte única. Juntas, as duas condições separam
        as duas populações quase sem se tocarem.                            */
    if (aFavor < 1 && c.erro > FIANCA * Rd) { solitarias++; continue; }
    if (window.__fusoes) window.__fusoes.push({ i: c.i, j: c.j, aFavor, discorda, L: c.L, erro: c.erro });
    const moveis = membros.get(gb).map((k) => ({ k, pose: comp(M, pose[k]) }));
    if (invasoes(frente, moveis, postos(ga), INVASAO) >= INVASAO) { barrados++; continue; }
    for (const m of moveis) { pose[m.k] = m.pose; grupo[m.k] = ga; membros.get(ga).push(m.k); }
    membros.delete(gb);
    aceitos.push(c);
  }

  const contas = { ciclosOk, ciclosRuins, barrados, incoerentes, solitarias };

  // os trechos casados, em coordenadas locais, só para poderem ser acesos
  const marcas = frente.map(() => []);
  for (const c of aceitos) {
    marcas[c.i].push(fatia(frente[c.i].p, c.a, c.L));
    marcas[c.j].push(fatia(verso[c.j].p, c.b, c.L));
  }

  return { pose, grupo, aceitos, marcas, contas };
}

/* =========================================================================
   FERRAMENTAS DE POSE

   Uma pose é um movimento rígido: gira por `ang` e desloca por (x, y). Quase
   tudo nesta etapa é feito compondo e invertendo poses — colocar uma peça,
   mover um grupo inteiro, perguntar se dois caminhos diferentes chegam ao
   mesmo lugar.
   ========================================================================= */

const TOLP = 0.03;        // o quanto duas poses podem discordar, em fração do raio

// compõe dois movimentos rígidos: aplica Q e depois P
function comp(P, Q) {
  const c = cos(P.ang), s = sin(P.ang);
  return { ang: P.ang + Q.ang, x: P.x + Q.x * c - Q.y * s, y: P.y + Q.x * s + Q.y * c };
}

function inv(P) {
  const c = cos(P.ang), s = sin(P.ang);
  return { ang: -P.ang, x: -(P.x * c + P.y * s), y: -(-P.x * s + P.y * c) };
}

/*  Duas poses concordam quando levariam um mesmo ponto quase ao mesmo lugar.
    Comparar os três números soltos seria errado: meio grau de diferença não
    é nada perto da origem e é muito longe dela. O que se compara é o
    deslocamento que a discordância produz à distância de um raio.          */
function concordam(A, B) {
  let da = A.ang - B.ang;
  while (da > Math.PI) da -= TWO_PI;
  while (da < -Math.PI) da += TWO_PI;
  return dist(A.x, A.y, B.x, B.y) + Rd * abs(da) < Rd * TOLP;
}


/*  A segunda peneira, e a mais importante — é aqui que a tese do trabalho
    vira código.

    Mediu-se que a corrida falsa mais longa ficava INTEIRA sobre o aro do
    disco: o raio dos seus pontos variava entre 228 e 230 num disco de 231, e
    o resíduo do encaixe era de um pixel e pouco, igual ao de um encaixe
    verdadeiro. Não há erro nisso. Duas partes do mesmo círculo encaixam
    mesmo, porque um círculo girado sobre si próprio continua sendo ele. O
    que falta ao aro não é semelhança: é informação.

    E a falta de informação tem uma marca que dá para medir sem saber o que é
    um círculo. Um trecho áspero de fratura casa com UM caco só — o que
    estava do outro lado. Um trecho liso casa com todo mundo que também tenha
    um trecho liso, porque não tem o que os distinga. Então basta olhar quais
    trechos de cada caco são reivindicados por mais de um parceiro, e jogar
    fora todos eles: uma borda que diz a mesma coisa para vários não está
    dizendo nada. Nenhuma linha aqui fala em círculo, em aro ou em borda
    original; o aro cai fora sozinho, por não ter o que dizer.               */
const FOLGA = 1.15;       // o quanto a vencedora precisa ser mais longa
const PRECISA = 0.75;     // ou o quanto precisa ser mais justa
const SOBRE = 0.65;       // a partir de quanta sobreposição duas viram rivais

function desambiguar(brutos, tamanhos) {
  // cada corrida, anotada nos dois cacos, em índices do próprio contorno
  const porCaco = tamanhos.map(() => []);
  brutos.forEach((r, id) => {
    porCaco[r.i].push({ id, parceiro: r.j, de: r.a, L: r.L, erro: r.erro, n: tamanhos[r.i], deTras: false });
    porCaco[r.j].push({ id, parceiro: r.i, de: r.b, L: r.L, erro: r.erro, n: tamanhos[r.j], deTras: true });
  });

  /*  Dois trechos que se sobrepõem no mesmo caco são reivindicações rivais
      pela mesma beirada, e no máximo uma pode ser verdadeira. Derrubar as
      duas seria fácil e está errado: mediu-se que uma corrida falsa encostada
      numa verdadeira levava a verdadeira junto, e sobravam sete de oitenta.

      A regra é de FOLGA: a reivindicação vence quando se destaca, e todas
      caem quando nenhuma se destaca. É assim que o aro se elimina sozinho —
      lá as rivais são muitas e todas empatadas, porque um arco liso serve
      igualmente bem a qualquer outro.

      Destacar-se é de dois jeitos, e comparar só o primeiro foi um erro que
      custou caro. Ser bem MAIS LONGA é um. Ser bem MAIS JUSTA é o outro, e é
      a evidência melhor: uma borda que foi mesmo a mesma encaixa a um pixel,
      e uma que só se parece encaixa a três. Comparando só comprimento, esta
      peneira jogava fora nove de cada dez corridas, e os cacos que sobravam
      boiando no fim eram quase todos mortos aqui — tinham vizinhos
      verdadeiros de borda longa, e perdiam para uma rival um pouco maior e
      muito pior. Com o resíduo entrando na conta, a proporção de cacos
      devolvidos ao lugar subiu de 93% para 99%, sem um único par errado a
      mais.                                                                  */
  const reclamado = new Set();
  for (const lista of porCaco) {
    for (const u of lista) {
      const meus = new Set();
      for (let t = 0; t < u.L; t++) meus.add(indice(u.de + t, u.n, u.deTras));
      for (const v of lista) {
        if (v.id === u.id || v.parceiro === u.parceiro) continue;
        let comum = 0;
        for (let t = 0; t < v.L; t++) if (meus.has(indice(v.de + t, v.n, v.deTras))) comum++;
        if (comum <= SOBRE * min(u.L, v.L)) continue;
        if (u.L >= FOLGA * v.L) continue;                 // bem mais longa: vence
        if (u.erro <= PRECISA * v.erro) continue;         // bem mais justa: vence
        reclamado.add(u.id);
        break;
      }
    }
  }
  return brutos.filter((_, id) => !reclamado.has(id));
}

/*  Reamostra um contorno fechado a passo constante. É o que torna as duas
    sequências comparáveis termo a termo: sem isso, um caco com a borda
    descrita por muitos pontos e outro por poucos nunca se alinhariam.       */
function uniformizar(pts, d) {
  const n = pts.length, out = [];
  let resto = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const L = dist(a[0], a[1], b[0], b[1]);
    if (L < 1e-9) continue;
    let s = resto;
    while (s < L) {
      const t = s / L;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      s += d;
    }
    resto = s - L;
  }
  return out;
}

/*  Quanto a curva vira a cada passo. Como o passo é constante, isto é a
    curvatura a menos de uma constante — e, por ser uma diferença de ângulos,
    não muda se o caco for girado nem se for arrastado, que é a condição do
    problema. A média sobre uma janela pequena existe porque as duas
    reamostragens caem em pontos ligeiramente diferentes da mesma borda, e
    sem suavizar essa defasagem apareceria como ruído.                       */
function curvaturas(p) {
  const n = p.length, bruto = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    let g = atan2(c[1] - b[1], c[0] - b[0]) - atan2(b[1] - a[1], b[0] - a[0]);
    while (g > Math.PI) g -= TWO_PI;
    while (g < -Math.PI) g += TWO_PI;
    bruto.push(g);
  }
  const k = [];
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = -SUAVE; j <= SUAVE; j++) s += bruto[(i + j + n) % n];
    k.push(s / (2 * SUAVE + 1));
  }
  return k;
}

/*  A corrida mais longa em que duas bordas coincidem. São duas etapas, e
    as duas foram necessárias.

    A PENEIRA compara o GIRO ACUMULADO: quanto a tangente girou desde o começo
    da corrida. Não se compara curvatura contra curvatura porque curvatura é
    uma segunda derivada e fica ruidosa demais — as duas reamostragens caem
    em pontos ligeiramente diferentes da mesma borda, e só essa defasagem já
    produz uma discordância do tamanho do sinal; medindo, havia pares de
    vizinhos verdadeiros cuja corrida dava zero. O giro acumulado é uma soma,
    e somar alisa o ruído em vez de amplificá-lo. A folga cresce com a raiz do
    comprimento porque é assim que cresce o desvio de uma soma de erros
    independentes.

    Mas a peneira sozinha mente, e isto também foi medido: entre cacos que
    não eram vizinhos apareciam corridas de cento e poucos passos, mais longas
    que a mediana dos vizinhos de verdade. O motivo é que quase toda borda de
    caco é suavemente convexa, e dois arcos suaves acompanham um ao outro por
    muito tempo dentro de qualquer folga razoável. O giro acumulado não vê o
    detalhe fino: vê só a tendência.

    A CONFERÊNCIA olha o detalhe. Para cada candidato, acha-se por mínimos
    quadrados o movimento rígido que põe uma borda sobre a outra e mede-se a
    distância que sobra, em pixels. Aí não há como disfarçar: duas bordas que
    foram a mesma ficam a um pixel e pouco uma da outra — a distância do
    desgaste —, e duas bordas quaisquer ficam a dezenas. É a mesma conta que
    o encaixe final usa, aplicada antes, como prova.                         */
const TOL = 0.14;         // folga fixa do giro acumulado, em radianos
const DERIVA = 0.028;     // o quanto a folga cresce por raiz de passo
const PERTO = 0.005;      // distância aceita na conferência, em fração do raio
const DESLIZE = 14;       // de quantos passos é o teste de deslizamento
const NITIDEZ = 2.5;      // quanto o encaixe precisa piorar ao deslizar
/*  A peneira devolve milhares de corridas, e no começo eu conferia só as
    mais longas. Era justamente o erro: as corridas falsas são longas — é por
    isso que a peneira sozinha não serve —, de modo que a verdadeira era
    descartada antes de ser conferida. Em vez de cortar por comprimento, as
    corridas são agrupadas pelo DESLOCAMENTO entre as duas bordas: todas as
    que começam no mesmo descompasso são a mesma corrida vista de pontos de
    partida diferentes, e basta guardar a maior de cada grupo. Sobram algumas
    centenas, e todas vão à conferência.                                     */

function procurar(A, B, minimo) {
  const m = A.k.length, n = B.k.length;

  /*  ----- peneira
      Comparar todo ponto de uma borda com todo ponto da outra custa caro: com
      as bordas reamostradas fino, a varredura cega levava dois segundos por
      quebra, o que trava a animação. O conserto é indexar. De cada ponto
      guarda-se uma etiqueta — quanto a tangente gira nos dezesseis passos
      seguintes, arredondada —, e os pontos da segunda borda vão para baldes
      segundo essa etiqueta. Aí cada ponto da primeira só é comparado com os
      poucos que têm etiqueta parecida, em vez de com todos.                 */
  const JANELA = 16, GRAO = 0.05;
  const balde = new Map();
  for (let b = 0; b < n; b++) {
    const q = round((B.soma[b + JANELA] - B.soma[b]) / GRAO);
    const lista = balde.get(q);
    if (lista) lista.push(b); else balde.set(q, [b]);
  }

  const porDiagonal = new Map();
  const teto = min(m, n);
  for (let a = 0; a < m; a += 2) {
    const q = round((A.soma[a + JANELA] - A.soma[a]) / GRAO);
    for (let dq = -1; dq <= 1; dq++) {
      const lista = balde.get(q + dq);
      if (!lista) continue;
      for (const b of lista) {
        let L = 0;
        while (L < teto) {
          const d = (A.soma[a + L + 1] - A.soma[a]) - (B.soma[b + L + 1] - B.soma[b]);
          if (abs(d) > TOL + DERIVA * sqrt(L + 1)) break;
          L++;
        }
        if (L < minimo) continue;
        const chave = a - b;
        const atual = porDiagonal.get(chave);
        if (!atual || L > atual.L) porDiagonal.set(chave, { a, b, L });
      }
    }
  }
  if (!porDiagonal.size) return [];
  const lista = [...porDiagonal.values()].sort((u, v) => v.L - u.L).slice(0, 150);

  // ----- conferência
  const limite = Rd * PERTO;
  const bons = [];
  for (const cand of lista) {
    const { a, b } = cand;
    let L = cand.L;
    const pose = encaixar(fatia(B.p, b, L), fatia(A.p, a, L));
    if (afastamento(A.p, a, B.p, b, L, pose) > limite) continue;

    /*  Passada a conferência, a corrida é esticada pelas duas pontas usando
        a distância, e não mais o giro. É aqui que a vizinhança ganha um fim
        preciso: ela acaba onde as duas bordas deixam de estar juntas, que é
        onde ficava o canto que não foi preciso procurar.                    */
    let ini = a, fim = b;
    while (L < teto && umPonto(A.p, ini - 1, B.p, fim - 1, pose) < limite) { ini--; fim--; L++; }
    while (L < teto && umPonto(A.p, ini + L, B.p, fim + L, pose) < limite) L++;
    /*  E o trecho precisa ter o que DIZER. Desliza-se uma borda alguns passos
        sobre a outra e refaz-se o encaixe: numa fratura, deslizar destrói o
        acordo, porque a aspereza de um lugar não é a de outro. Num trecho
        liso, deslizar não muda nada — e é exatamente por isso que um trecho
        liso não serve para remontar coisa alguma.

        Nenhuma linha aqui fala em círculo ou em reta, mas são as duas únicas
        curvas que deslizam sobre si mesmas, e são justamente as bordas que
        não são quebra: o aro do disco e o lado da placa. O teste nasceu
        porque a placa de vidro temperado quebrou o programa — com lados
        retos, que deslizam ainda melhor que um arco, a montagem caía para
        24% dos cacos no lugar.                                             */
    const base = afastamento(A.p, ini, B.p, fim, L, pose);
    let desliza = Infinity;
    for (const d of [-DESLIZE, DESLIZE]) {
      const q = encaixar(fatia(B.p, fim + d, L), fatia(A.p, ini, L));
      desliza = min(desliza, afastamento(A.p, ini, B.p, fim + d, L, q));
    }
    if (desliza < NITIDEZ * max(base, Rd * 0.0015)) continue;

    bons.push({ a: ((ini % m) + m) % m, b: ((fim % n) + n) % n, L, erro: base });
  }

  /*  Dois cacos podem se tocar em mais de um lugar, e — o que importa mais —
      podem coincidir num trecho de fratura E num trecho liso ao mesmo tempo.
      Devolver só a corrida mais longa era um erro grave: nos pares que eram
      mesmo vizinhos, a mais longa costumava ser a do aro, e o trecho de
      fratura, que é o que presta, ficava de fora. Devolvem-se todos os
      trechos que não se sobrepõem, do maior para o menor.                   */
  bons.sort((u, v) => v.L - u.L);
  const usadoA = new Uint8Array(m), usadoB = new Uint8Array(n);
  const out = [];
  for (const r of bons) {
    let choqueA = 0, choqueB = 0;
    for (let t = 0; t < r.L; t++) {
      choqueA += usadoA[(r.a + t) % m];
      choqueB += usadoB[(r.b + t) % n];
    }
    if (choqueA > 0.3 * r.L || choqueB > 0.3 * r.L) continue;
    for (let t = 0; t < r.L; t++) { usadoA[(r.a + t) % m] = 1; usadoB[(r.b + t) % n] = 1; }
    out.push(r);
    if (out.length >= 6) break;
  }
  return out;
}

// distância média entre duas corridas depois de uma delas ser movida
function afastamento(P, a, Q, b, L, pose) {
  const m = P.length, n = Q.length;
  const co = cos(pose.ang), si = sin(pose.ang);
  let s = 0;
  for (let t = 0; t < L; t++) {
    const u = P[(((a + t) % m) + m) % m], v = Q[(((b + t) % n) + n) % n];
    const x = pose.x + v[0] * co - v[1] * si;
    const y = pose.y + v[0] * si + v[1] * co;
    s += dist(u[0], u[1], x, y);
  }
  return s / L;
}

function umPonto(P, a, Q, b, pose) {
  const m = P.length, n = Q.length;
  const u = P[((a % m) + m) % m], v = Q[((b % n) + n) % n];
  const co = cos(pose.ang), si = sin(pose.ang);
  return dist(u[0], u[1], pose.x + v[0] * co - v[1] * si, pose.y + v[0] * si + v[1] * co);
}

function fatia(p, de, L) {
  const n = p.length, out = [];
  for (let t = 0; t < L; t++) out.push(p[(((de + t) % n) + n) % n]);
  return out;
}



// o verso é o mesmo contorno lido ao contrário: o índice r vale n-1-r
function indice(i, n, deTras) {
  const j = ((i % n) + n) % n;
  return deTras ? n - 1 - j : j;
}

/*  Acha o giro e o deslocamento que levam a polilinha `movel` sobre `alvo`,
    por mínimos quadrados. Em duas dimensões a conta fecha sozinha: o ângulo
    sai de um arco-tangente entre a soma dos produtos cruzados e a soma dos
    produtos escalares dos pontos centrados, e a translação é o que falta
    para os dois centroides coincidirem depois do giro.                      */
function encaixar(movel, alvo) {
  const n = min(movel.length, alvo.length);
  let mx = 0, my = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) {
    mx += movel[i][0]; my += movel[i][1];
    ax += alvo[i][0];  ay += alvo[i][1];
  }
  mx /= n; my /= n; ax /= n; ay /= n;
  let cruz = 0, escal = 0;
  for (let i = 0; i < n; i++) {
    const px = movel[i][0] - mx, py = movel[i][1] - my;
    const qx = alvo[i][0] - ax,  qy = alvo[i][1] - ay;
    cruz += px * qy - py * qx;
    escal += px * qx + py * qy;
  }
  const ang = atan2(cruz, escal);
  return { ang, x: ax - (mx * cos(ang) - my * sin(ang)), y: ay - (mx * sin(ang) + my * cos(ang)) };
}

function aplicarPose(pts, pose) {
  const co = cos(pose.ang), si = sin(pose.ang);
  return pts.map(([x, y]) => [pose.x + x * co - y * si, pose.y + x * si + y * co]);
}

/* =========================================================================
   PARTE 4 — ACOMODAR E CONFERIR
   ========================================================================= */

/*  A solução vem em grupos, cada um no seu próprio sistema de coordenadas e
    com a inclinação que calhou — encaixe é informação relativa, e nenhum
    grupo sabe que lado era para cima. Aqui cada grupo com três cacos ou mais
    é tratado como um objeto remontado e recebe um lugar na mesa, em fila.
    O que sobrou solto fica onde estava, boiando, que é a resposta honesta.

    Os grupos NÃO são endireitados. A inclinação com que cada um termina é a
    parte da pergunta que não tem resposta, e tirá-la seria trapaça.        */
function acomodar(solucao, ordem) {
  const { pose, grupo } = solucao;

  for (let k = 0; k < ordem.length; k++) {
    const c = cacos[ordem[k]];
    c.colocado = false;
    c.grupo = -1;
    c.solucao = c.espalhado;
    c.casadas = solucao.marcas[k];
  }

  // junta as peças por grupo e mede o tamanho de cada um
  const membros = new Map();
  for (let k = 0; k < ordem.length; k++) {
    if (!pose[k]) continue;
    const g = grupo[k];
    if (!membros.has(g)) membros.set(g, []);
    membros.get(g).push(k);
  }
  const montados = [...membros.entries()].filter(([, v]) => v.length >= 3)
                     .sort((a, b) => b[1].length - a[1].length);
  if (!montados.length) return;

  const medida = montados.map(([, v]) => {
    let cx = 0, cy = 0;
    for (const k of v) { cx += pose[k].x; cy += pose[k].y; }
    cx /= v.length; cy /= v.length;
    let r = 0;
    for (const k of v) r = max(r, dist(cx, cy, pose[k].x, pose[k].y));
    return { cx, cy, r: r + Rd * 0.35 };
  });

  // põe os objetos remontados em fila, centrados, sem encostarem
  let largura = 0;
  for (const m of medida) largura += m.r * 2.15;
  const escala = min(1, (width * 0.92) / max(largura, 1));
  let x = -largura * escala / 2;
  for (let g = 0; g < montados.length; g++) {
    const m = medida[g];
    const alvoX = x + m.r * 1.075 * escala;
    x += m.r * 2.15 * escala;
    for (const k of montados[g][1]) {
      const c = cacos[ordem[k]];
      c.colocado = true;
      c.grupo = g;
      c.solucao = { ang: pose[k].ang, x: alvoX + (pose[k].x - m.cx), y: pose[k].y - m.cy };
    }
  }
}

/*  A conferência compara o resultado com a verdade, que o solucionador nunca
    viu. Como cada grupo só vale a menos de um movimento rígido, a comparação
    acha primeiro, para cada grupo, o melhor giro e deslocamento entre as
    posições achadas e as verdadeiras, e só então mede o que sobrou.

    Com dois objetos na mesa entra uma pergunta nova, que na etapa 1 não
    existia: algum grupo MISTUROU cacos de discos diferentes? Essa é a falha
    grave desta etapa — pior que deixar um caco de fora é juntar o que nunca
    esteve junto.                                                            */
function conferir(solucao, ordem) {
  const porGrupo = new Map();
  for (let k = 0; k < ordem.length; k++) {
    const c = cacos[ordem[k]];
    if (!c.colocado) continue;
    if (!porGrupo.has(c.grupo)) porGrupo.set(c.grupo, []);
    porGrupo.get(c.grupo).push(c);
  }

  let colocados = 0, noLugar = 0, soma = 0, misturados = 0;
  for (const [, v] of porGrupo) {
    colocados += v.length;
    if (new Set(v.map((c) => c.origem)).size > 1) misturados++;
    const A = v.map((c) => [c.solucao.x, c.solucao.y]);
    const B = v.map((c) => [c.verdade.x, c.verdade.y]);
    if (A.length < 2) continue;
    const posto = aplicarPose(A, encaixar(A, B));
    for (let i = 0; i < posto.length; i++) {
      const e = dist(posto[i][0], posto[i][1], B[i][0], B[i][1]);
      soma += e;
      if (e < Rd * 0.04) noLugar++;
    }
  }

  /*  Um par aceito está certo quando os dois cacos realmente dividiam uma
      trinca. Isso não é estimado por distância: cada caco guarda os números
      das trincas que formam a sua borda, e dois vizinhos de verdade têm um
      número em comum. Como a numeração é global, dois cacos de discos
      diferentes nunca podem ter um número em comum.                         */
  let certos = 0;
  for (const p of solucao.aceitos) {
    const ci = cacos[ordem[p.i]], cj = cacos[ordem[p.j]];
    if (ci.ids.some((e) => cj.ids.includes(e))) certos++;
  }

  return {
    total: naMesa.length,
    colocados,
    noLugar,
    grupos: porGrupo.size,
    discos: discos.length,
    misturados,
    sumiram,
    material: material.nome,
    erro: colocados ? soma / colocados : 0,
    pares: solucao.aceitos.length,
    paresCertos: certos,
    ciclosOk: solucao.contas.ciclosOk,
    ciclosRuins: solucao.contas.ciclosRuins,
    incoerentes: solucao.contas.incoerentes,
    barrados: solucao.contas.barrados,
    solitarias: solucao.contas.solitarias,
  };
}

/* =========================================================================
   PARTE 5 — DESENHO
   ========================================================================= */

function draw() {
  background(FUNDO[0], FUNDO[1], FUNDO[2]);
  translate(Cx, Cy);

  // a busca roda durante a fase em que é mostrada, alguns pares por quadro
  if (fase === 3 && !parado) avancarBusca();

  /*  A fase 3 só termina quando a varredura termina. As outras passam pelo
      relógio. É isso que torna impossível entrar na montagem antes de haver
      o que montar, mesmo numa máquina muito lenta.                          */
  const acabou = fase === 3
    ? trabalho && trabalho.pronto && millis() - marco > DURACAO[3]
    : millis() - marco > DURACAO[fase];
  if (!parado && acabou) {
    fase = (fase + 1) % DURACAO.length;
    marco = millis();
    if (fase === 0) novo();
  }
  const t = constrain((millis() - marco) / DURACAO[fase], 0, 1);

  clarao();

  for (const c of cacos) desenharCaco(c, poseDe(c, t), t);

  if (fase === 1) desenharTrincas(suave(t));
  if (fase === 3) desenharBusca();
  if (verPares && fase >= 4) desenharPares(t);
  desenharMaterial();
  if (verDados) desenharDados();
}

/*  A busca, vista por fora. Cada quadro compara alguns pares de cacos, e o
    par em exame é ligado por um fio tênue — é o olhar do programa andando
    pela mesa. Quando um trecho de duas bordas é dado por coincidente, ele
    pisca e some em menos de um segundo: são as TENTATIVAS, e a maioria não
    vai sobreviver às peneiras seguintes. O que ficar aparece em dourado
    depois, no encaixe, e o contraste entre os muitos piscas e os poucos
    dourados é a melhor explicação que achei do que o programa faz.          */
function desenharBusca() {
  const t = trabalho;
  if (!t) return;

  if (t.atual && !t.pronto) {
    const A = cacos[t.ordem[t.atual.i]], B = cacos[t.ordem[t.atual.j]];
    stroke(130, 165, 196, 105);
    strokeWeight(1.2);
    line(A.espalhado.x, A.espalhado.y, B.espalhado.x, B.espalhado.y);
    for (const c of [A, B]) {
      push();
      translate(c.espalhado.x, c.espalhado.y);
      rotate(c.espalhado.ang);
      noFill();
      stroke(190, 218, 240, 95);
      strokeWeight(2);
      traco(c.local);
      pop();
    }
  }

  const agora = millis(), VIDA = 850;
  noFill();
  strokeWeight(2.2);
  for (let i = brilhos.length - 1; i >= 0; i--) {
    const b = brilhos[i];
    const idade = (agora - b.nasceu) / VIDA;
    if (idade >= 1) { brilhos.splice(i, 1); continue; }
    const c = cacos[b.caco];
    push();
    translate(c.espalhado.x, c.espalhado.y);
    rotate(c.espalhado.ang);
    stroke(TENTATIVA[0], TENTATIVA[1], TENTATIVA[2], 210 * (1 - idade) * (1 - idade));
    beginShape();
    for (const p of b.pts) vertex(p[0], p[1]);
    endShape();
    pop();
  }
}

// a pose de um caco em cada fase, com as transições suavizadas
function poseDe(c, t) {
  if (c.sumiu) {
    // sai de cena no começo da fase 2, antes de os outros se espalharem
    if (fase <= 1 || !c.fuga) return c.verdade;
    if (fase === 2) return entre(c.verdade, c.fuga, suave(min(1, t * 1.9)));
    return c.fuga;
  }
  if (fase <= 1) return c.verdade;
  if (fase === 2) return entre(c.verdade, c.espalhado, suave(t));
  if (fase === 3 || !c.solucao) return c.espalhado;
  if (fase === 4) return entre(c.espalhado, c.solucao, suave(t));
  return c.solucao;
}

function suave(t) {
  return t * t * (3 - 2 * t);
}

function entre(a, b, t) {
  let d = b.ang - a.ang;
  while (d > Math.PI) d -= TWO_PI;
  while (d < -Math.PI) d += TWO_PI;
  return { ang: a.ang + d * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/*  O vidro é desenhado duas vezes: um preenchimento quase transparente, que
    só acende onde dois cacos se sobrepõem, e um fio de luz na borda. É o fio
    que carrega a imagem — num caco de vidro sobre fundo escuro, o que se vê
    é a aresta.                                                              */
function desenharCaco(c, pose, t) {
  /*  Um caco retirado da mesa existe até o momento em que os outros se
      espalham: ele trinca junto, fica no lugar e some ali, deixando o buraco
      que a remontagem nunca vai preencher.                                  */
  let forca = 1;
  if (c.sumiu) {
    if (fase <= 1) forca = 1;
    else if (fase === 2) forca = 1 - suave(max(0, (t * 1.9 - 0.45) / 0.55));
    else return;
  } else if (fase >= 4 && !c.colocado) {
    forca = 0.35;
  }
  if (forca <= 0.01) return;

  push();
  translate(pose.x, pose.y);
  rotate(pose.ang);

  const K = material.cor;
  noStroke();
  fill(K.corpo[0], K.corpo[1], K.corpo[2], K.enchimento * forca);
  traco(c.local);

  // a aresta é desenhada duas vezes: um halo largo e fraco, e um fio fino e
  // forte por cima. É o que faz o contorno parecer luz presa no material.
  noFill();
  stroke(K.borda[0], K.borda[1], K.borda[2], 30 * forca);
  strokeWeight(4.5);
  traco(c.local);
  stroke(K.borda[0], K.borda[1], K.borda[2], 185 * forca);
  strokeWeight(1.1);
  traco(c.local);

  pop();
}

function traco(pts) {
  beginShape();
  for (const p of pts) vertex(p[0], p[1]);
  endShape(CLOSE);
}

/*  A fase da trinca: as fraturas aparecem conforme se afastam do ponto
    atingido, que é a ordem em que elas de fato correm. Cada ponto só é
    desenhado depois que a frente passou por ele.                           */
function desenharTrincas(t) {
  const frente = t * Rd * 1.45;
  const K = material.cor;
  stroke((255 + K.borda[0]) / 2, (255 + K.borda[1]) / 2, (255 + K.borda[2]) / 2, 215);
  strokeWeight(1.4);
  noFill();
  for (const linha of trincas) {
    const D = discos[linha.disco];
    const ix = D.centro[0] + D.imp[0], iy = D.centro[1] + D.imp[1];
    beginShape();
    let abriu = false;
    for (const p of linha.pts) {
      if (dist(p[0], p[1], ix, iy) > frente) break;
      vertex(p[0], p[1]);
      abriu = true;
    }
    if (abriu) endShape();
  }
  noStroke();
  fill(255, 255, 255, 190 * (1 - t));
  for (const D of discos) {
    circle(D.centro[0] + D.imp[0], D.centro[1] + D.imp[1], Rd * 0.1 * (1 - t) + 3);
  }
}

// um halo frio atrás do disco, para o vidro ter de onde pegar luz
function clarao() {
  noStroke();
  const onde = fase <= 1 ? discos.map((D) => D.centro) : [[0, 0]];
  const H = material.cor.halo;
  for (const c of onde) {
    for (let i = 9; i >= 1; i--) {
      fill(H[0], H[1], H[2], fase <= 1 ? 9 : 11);
      circle(c[0], c[1], Rd * (0.8 + i * 0.5) * (fase <= 1 ? 1 : 1.7));
    }
  }
}

/*  Os trechos que o solucionador deu por iguais, acesos sobre os cacos. São
    a prova visível: cada fio de luz é uma afirmação de que aquelas duas
    beiradas foram, um instante antes da pancada, o mesmo lugar. Acendem
    conforme as peças se encaixam e se apagam no repouso, para que a última
    imagem seja a do disco inteiro, sem anotação nenhuma.                    */
function desenharPares(t) {
  const forca = fase === 4 ? suave(t) : max(0, 1 - t / 0.45);
  if (forca <= 0.01) return;
  stroke(CASADO[0], CASADO[1], CASADO[2], 165 * forca);
  strokeWeight(1.6);
  noFill();
  for (const c of cacos) {
    if (!c.colocado) continue;
    const pose = poseDe(c, t);
    push();
    translate(pose.x, pose.y);
    rotate(pose.ang);
    for (const a of c.casadas) {
      beginShape();
      for (const p of a) vertex(p[0], p[1]);
      endShape();
    }
    pop();
  }
}

// o nome do material, discreto, no canto oposto
function desenharMaterial() {
  resetMatrix();
  push();
  noStroke();
  textFont('monospace');
  textSize(12);
  const K = material.cor;
  fill(K.borda[0], K.borda[1], K.borda[2], 140);
  textAlign(RIGHT, CENTER);
  text(material.nome, width - 18, height - 27);
  pop();
}

function desenharDados() {
  if (!conferencia) return;
  const k = conferencia;
  resetMatrix();
  noStroke();
  fill(230, 238, 246, 190);
  textFont('monospace');
  textSize(12);
  const linhas = [
    'material ............. ' + k.material,
    'objetos na mesa ...... ' + k.discos,
    'cacos ................ ' + k.total + '  (' + k.sumiram + ' retirados antes)',
    'grupos remontados .... ' + k.grupos + '  (' + k.misturados + ' misturando discos)',
    'cacos colocados ...... ' + k.colocados,
    'no lugar certo ....... ' + k.noLugar,
    'ciclos coerentes ..... ' + k.ciclosOk + ' de ' + (k.ciclosOk + k.ciclosRuins),
    'fusoes recusadas ..... ' + k.incoerentes + '  (pontes que discordavam)',
    'encaixes barrados .... ' + k.barrados + '  (dois cacos no mesmo lugar)',
    'pares aceitos ........ ' + k.pares + '  (' + k.paresCertos + ' corretos)',
    'erro medio ........... ' + nf(k.erro, 1, 2) + ' px',
  ];
  for (let i = 0; i < linhas.length; i++) text(linhas[i], 18, 26 + i * 16);
}

/* =========================================================================
   TECLAS
   ========================================================================= */

function keyPressed() {
  if (key === 'r' || key === 'R') novo();
  else if (key === 't' || key === 'T') novo(TEMPERADO);
  else if (key === ' ') parado = !parado;
  else if (key === 'a' || key === 'A') {
    fase = (fase + 1) % DURACAO.length;
    marco = millis();
    if (fase === 0) novo();
  } else if (key === 'e' || key === 'E') verPares = !verPares;
  else if (key === 'd' || key === 'D') verDados = !verDados;
  else if (key === 's' || key === 'S') {
    saveCanvas('reconstituicao-' + [hour(), minute(), second()].map((v) => nf(v, 2)).join(''), 'png');
  }
}

function mousePressed() {
  focar();                         // o clique é também o que traz o teclado
  novo();
  return false;
}