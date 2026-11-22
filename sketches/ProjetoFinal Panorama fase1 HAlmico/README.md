---
title: Panorama · fase 1, a pintura
tags: [AI, Claude, panorama, 360, rio-de-janeiro, historia, brasil, pintura, paisagem, noise]
collection: projeto final/Henrique Almico Dias da Silva/1
---

Em 1888, Victor Meirelles e o belga Henri Langerock pintaram o
*Panorama do Rio de Janeiro*: uma tela circular de 360°, montada dentro
de uma rotunda. O público subia a uma plataforma no centro e ficava
cercado pela cidade, com um velário escondendo a borda de cima da tela e
um parapeito escondendo a de baixo, para que nada denunciasse a pintura.
O panorama foi exibido em Bruxelas, na Exposição Universal de Paris
(1889) e no Rio. A tela não sobreviveu; restaram estudos.

O projeto final reconstrói, à sua maneira, essa experiência, em três
etapas. **Nesta primeira, a pintura.** A baía de Guanabara do fim do
século XIX é pintada por código, aos poucos, diante de quem olha: o céu
e as nuvens, a Serra dos Órgãos ao longe, a água, Niterói, a entrada da
baía, o Pão de Açúcar, o Corcovado ainda sem o Cristo (que só viria em
1931), o Morro do Castelo (arrasado em 1922), o Mosteiro de São Bento, a
Candelária, o Outeiro da Glória, os Arcos da Lapa, o casario, as
palmeiras, os navios a vela e a vapor, os urubus. A luz é de fim de
tarde, vinda do oeste. Cada execução pinta uma tarde diferente. A
geografia é aproximada, como vista do centro da cidade, e nada copia a
tela original: ela se perdeu, e a obra é uma reinvenção.

A tela é vista como na rotunda: de dentro, por uma janela que gira, com
o velário em cima e o parapeito da plataforma embaixo.

Interação:
- arrastar (ou ← →) gira a vista, com inércia; a roda do mouse aproxima
  e afasta;
- enquanto a tela é pintada, a vista acompanha o pincel; um clique (ou a
  tecla P) apressa o pintor;
- L mostra e esconde as legendas (como a "chave" que se entregava ao
  visitante) e a rosa dos ventos;
- R pinta outra tarde; espaço para o giro automático.

O canvas é quadrado e se adapta à janela. Não há semente fixa de
aleatoriedade.

Técnicas usadas:
- a tela inteira (360° × 73°, 15 pixels por grau) é um `createGraphics`
  de 5400 × 1100. A vista mostra só um pedaço dela, recortado e ampliado
  com o `drawImage()` do canvas; quando a janela passa do fim da tela, o
  pedaço é desenhado em duas partes, e a faixa se fecha sem emenda;
- para a pintura também fechar sem emenda, todo `noise()` é lido num
  círculo (`noise(cos θ, sin θ)` vale o mesmo em 0° e em 360°), e toda
  pincelada perto da borda é repetida do outro lado;
- montanhas como perfis de elevação por azimute (gaussianas,
  superelipses e ruído), em três planos de distância. Quanto mais longe,
  mais a cor se mistura à bruma (perspectiva atmosférica). Com a luz da
  tarde, o que está do lado do sol fica em contraluz e o que está do
  outro lado fica dourado;
- céu, água e chão com gradientes desenhados pelo `drawingContext` do
  próprio buffer; nuvens, mata, rocha, marolas e fumaça feitas de
  milhares de pinceladas (elipses giradas, translúcidas, com cor
  variando);
- casario em fileiras, com escala que cresce com a proximidade e ruas e
  praças decididas por ruído; igrejas, São Bento, Candelária, Castelo,
  Glória e Arcos da Lapa com primitivas;
- "a mão do pintor": no fim, a tela pronta é lida pixel a pixel
  (`loadPixels`) e repintada com 90 mil pinceladas curtas na cor de cada
  ponto, deitadas no céu e na água e seguindo um campo de `noise()` na
  terra. É isso que dá o aspecto de óleo;
- grão de tela gerado com `pixels` e verniz amarelado por cima;
- o trabalho, inclusive o cálculo dos perfis das montanhas, é dividido
  em tarefas pequenas, e cada quadro executa só as que cabem em alguns
  milissegundos: a pintura vai aparecendo e o navegador não trava. As
  pinceladas são desenhadas direto no `drawingContext` do buffer, bem
  mais rápido do que milhares de chamadas a `push()`, `rotate()` e
  `ellipse()`;
- a moldura da rotunda (velário, franja, balaústres, placa de latão) é
  desenhada na tela principal, e os balaústres se deslocam com o giro
  (paralaxe).

## O projeto final: o que vem nas próximas etapas

2. **A vida (segunda entrega).** Sobre a mesma tela entram agentes: barcos
   e faluas cruzando a baía, gaivotas e urubus, bondes de burro, gente na
   praça e nos cais, fumaça dos vapores, com comportamentos de bando e
   desvio. As legendas viram um folheto de visita no estilo de 1891, com
   tipografia da época. A luz passa a mudar com a hora do dia.
3. **A rotunda (terceira entrega).** A tela pintada nas duas primeiras
   etapas vira a textura interna de um cilindro em WEBGL. O visitante
   fica na plataforma no centro, sob o velário, e pode descer até o
   "falso terreno", os objetos em 3D do primeiro plano que se fundiam com
   a pintura nos panoramas do século XIX. Um controle "1888 ↔ hoje"
   mostra o que a cidade perdeu, como o Morro do Castelo.

Fontes e inspirações:
- sobre o panorama de Meirelles e Langerock, a experiência imersiva de
  360° no Rio do fim do século XIX:
  https://www.proceedings.blucher.com.br/article-details/an-immersive-360-experience-in-rio-de-janeiro-in-the-late-19th-century-the-panorama-of-victor-meirelles-and-henri-langerock-34347
- a reconstrução digital do panorama, pesquisa do LAURD/PROURB da
  FAU-UFRJ, que inspirou a ideia de reconstruí-lo por código:
  https://www.proceedings.blucher.com.br/article-details/a-360-history-of-the-city-the-digital-reconstruction-of-the-rio-de-janeiro-panorama-by-victor-meirelles-and-henri-langerock-from-the-end-of-the-19th-century-35486
  e https://www.laurd.prourb.fau.ufrj.br/?p=1385

Autor: Henrique Almico Dias da Silva
