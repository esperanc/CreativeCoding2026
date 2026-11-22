---
title: Panorama · fase 2, a vida
tags: [AI, Claude, panorama, 360, rio-de-janeiro, historia, brasil, agentes, boids, astronomia, web-audio]
collection: projeto final/Henrique Almico Dias da Silva/2
---

Em 1888, Victor Meirelles e o belga Henri Langerock pintaram o
*Panorama do Rio de Janeiro*: uma tela circular de 360°, vista do alto do
Morro de Santo Antônio numa tarde de abril e montada dentro de uma
rotunda. O público subia a uma plataforma no centro e ficava cercado pela
cidade. O panorama foi exibido em Bruxelas, em Paris (1889) e no Rio, a
partir de 1891. A tela se perdeu.

O projeto final reconstrói essa experiência em três etapas. Na primeira,
a baía de Guanabara era pintada por código, pincelada a pincelada, diante
de quem olha. **Nesta segunda, a pintura ganha tempo e vida.**

- **O céu é calculado.** Sol, lua e estrelas estão nas posições reais
  para o Rio de Janeiro em 26 de abril de 1888, e o relógio anda. O sol
  se põe atrás da Tijuca; a lua, quase cheia, nasce sobre Niterói e risca
  a água de prata; o Cruzeiro do Sul e a Via Láctea giram em torno do
  polo sul celeste. As nuvens passam devagar e mudam de cor com a hora. O
  céu fica dourado, depois rosado do lado oposto ao poente, azul e, por
  fim, noite.
- **A luz da tela muda com a hora.** A pintura recebe a cor da tarde, do
  poente, do crepúsculo e da noite. Com o escuro, acendem-se as janelas
  (cada casa a seu tempo, e algumas de madrugada), os lampiões a gás do
  cais, em onda, de uma ponta à outra, e as luzes de Niterói, com o
  reflexo trêmulo na água.
- **A baía se move.** Barcas a vapor de rodas, com o balancim subindo e
  descendo, cruzam para Niterói, apitam ao atracar e deixam fumaça e
  esteira. Faluas de vela latina bordejam em zigue-zague, botes a remo
  andam perto do cais e um vapor grande entra pela barra, fundeia e
  depois sai. Gaivotas voam em bando atrás dos barcos, urubus sobem nas
  térmicas dos morros, tesourões planam muito alto. À noite, vaga-lumes
  piscam nas encostas de Santa Teresa e da Providência.
- **O Largo da Carioca, ao pé do morro.** Fica o chafariz de 35 bicas
  (demolido em 1926), com a fila dos aguadeiros esperando a vez de encher
  o barril. Passa gente de cartola, de chapéu de palha e de sombrinha, e
  uma quitandeira vende frutas no tabuleiro. Bondes puxados por burros
  param no ponto, recolhem e deixam passageiros e às vezes empacam. Há
  tílburis, pombos que levantam voo juntos quando o bonde se aproxima ou
  quando uma criança corre atrás deles, e um cachorro que persegue o
  bonde latindo. Ao anoitecer vem o acendedor de lampiões, que corre
  quando se atrasa; morcegos rondam a luz e um guarda-noturno faz a ronda
  com a lanterna. De dia, cada figura tem a sua sombra comprida, que gira
  com o sol.
- **O folheto do visitante (tecla F)** é a "chave" que se entregava na
  rotunda, refeita à maneira de 1891, com a ortografia da época
  (Nictheroy, Pão d'Assucar, Morro do Castello, Santa Thereza) e
  tipografia de cartaz do século XIX. Traz a silhueta do horizonte
  gravada a traço, em duas faixas de 180°, com os marcos numerados e um
  dedo (☞) que mostra para onde o visitante está olhando. Um clique numa
  faixa vira a vista para aquele ponto. No pé, as "advertências", no tom
  ufanista dos anúncios da época, prometem água abundante, bondes
  pontuais e gás em todas as ruas. Lá embaixo, no largo, os aguadeiros
  fazem fila no chafariz, a mula empaca e o acendedor corre atrasado.
- **O binóculo (tecla B)**, recomendado pelo próprio folheto, aproxima o
  ponto sob o mouse, porque no panorama a vida é miúda, como de fato se
  vê do alto de um morro.
- **O som (tecla S):** o mar, os sinos que batem as horas (às seis da
  tarde, as Ave-Marias), gaivotas, grilos à noite, a sineta do bonde, os
  latidos e o apito das barcas. Tudo é sintetizado na hora, sem arquivos
  de áudio.

A data do céu é a de uma tarde de abril de 1888, como a do panorama, a
dezessete dias da Lei Áurea. A geografia continua aproximada, e nada
copia a tela original: a obra é uma reinvenção.

Interação:
- arrastar (ou ← →) gira a vista, com inércia. Arrastar na vertical (ou
  ↑ ↓) olha para o céu, até o zênite, ou debruça sobre o parapeito para
  ver o largo. A roda do mouse aproxima e afasta;
- B: binóculo · F: folheto · L: legendas com os nomes de hoje · H: ajuda;
- T: velocidade do tempo (parado, devagar, depressa, muito depressa);
  [ e ]: uma hora para trás ou para a frente;
- S: liga e desliga o som;
- enquanto a tela é pintada, a vista acompanha o pincel, e um clique (ou
  a tecla P) apressa o pintor. O relógio só começa a andar quando a
  pintura termina;
- R pinta outra tarde; espaço liga e desliga o giro automático;
- **no celular** (ou tablet), sem teclado:
  - arrastar com um dedo gira a vista e, na vertical, olha o céu ou
    debruça no parapeito;
  - a pinça com dois dedos aproxima e afasta;
  - um toque na tela apressa o pintor;
  - o parapeito ganha uma fileira de botões de latão que fazem o papel
    das teclas: folheto, binóculo, tempo, +1 hora, som, nomes e ajuda;
  - com o binóculo ligado, arrastar o dedo leva a lente;
  - com o celular em pé, a janela da rotunda fica mais alta que larga,
    com mais céu e mais cidade.

O canvas é quadrado e se adapta à janela. As fontes (IM Fell English,
Abril Fatface, Old Standard TT) vêm do Google Fonts por link.

Técnicas usadas:
- **a terra sem céu:** a pintura da fase 1 continua sendo feita aos
  poucos num `createGraphics` de 5400 × 1100 (360° a 15 px por grau), mas
  agora o céu fica transparente. A cada quadro, o pedaço visível é
  recortado para um canvas de palco, multiplicado pela cor da hora
  (`globalCompositeOperation = "multiply"`), recortado de novo pela
  transparência da pintura (`"destination-in"`) e coberto por uma névoa
  (`"source-atop"`), com um gradiente rosado no lado oposto ao sol perto
  do poente. Na emenda dos 360°, o recorte vem em dois pedaços e passa
  antes por uma máscara;
- **céu por pixel:** um canvas pequeno, de 440 × 130 (os 360° mais 80°
  repetidos, para nunca partir em dois), é recalculado com `ImageData`
  quando o sol ou a lua andam. Cada pixel mistura o horizonte e o zênite
  da hora (quadros-chave interpolados pela altura do sol), o brilho em
  volta do sol pelo cosseno do ângulo até ele, o horizonte mais quente do
  lado do sol e mais frio do outro, o arco rosado e a sombra da Terra
  opostos ao poente e o clarão da lua. Depois é ampliado com
  `drawImage`, e uma textura de pinceladas aplicada em `"soft-light"` o
  devolve à pintura;
- **astronomia:** posições do sol e da lua pelas fórmulas de baixa
  precisão do *Astronomical Almanac*, com refração perto do horizonte e a
  fase da lua pela elongação; tempo sideral local a partir do dia
  juliano; cerca de 60 estrelas brilhantes por ascensão reta e
  declinação, mais um campo de estrelas fracas e a Via Láctea (pontos no
  equador galáctico convertidos para coordenadas equatoriais, com a fenda
  escura), todos convertidos para altura e azimute a cada quadro. Acima
  da tela pintada o céu continua, comprimido até o zênite;
- **nuvens:** cada forma é pintada uma vez com pinceladas translúcidas em
  três paletas (dia, poente, noite), com o mesmo desenho, e as três se
  misturam com `globalAlpha` conforme a altura do sol e a distância até
  ele;
- **luzes da noite:** ao pintar, cada casa, lampião, navio e ilha guarda
  as suas luzes (cerca de 3 mil), cada uma com a sua hora de acender e
  de apagar. As luzes ficam separadas por grau, para que só as visíveis
  sejam desenhadas, com sprites de gradiente radial em `"lighter"` e
  reflexos alongados na água;
- **agentes:**
  - **gaivotas:** bando com separação, alinhamento e coesão, mais a
    atração pelo barco em movimento mais próximo;
  - **pessoas:** um plano de passos (atravessar, ir ao quiosque, esperar
    o bonde, entrar na fila da bica), busca do alvo em metros, com o chão
    encurtado pela perspectiva, separação, desvio do chafariz, dos
    quiosques e do bonde que vem;
  - **fila da bica:** cada um ocupa o seu lugar e o primeiro enche o
    barril;
  - **bondes:** máquina de estados (fora, andando, parado, empacado), com
    embarque e desembarque;
  - **pombos:** pousados, levantam voo juntos quando alguém se aproxima;
  - **barcas e o vapor da barra:** máquinas de estados de viagem e
    atracação, com partículas de fumaça levadas pelo vento e esteiras;
  - **o acendedor:** visita os lampiões pendentes, do mais próximo ao mais
    distante.

  A quantidade de gente muda com a hora;
- **desenho dos vivos:** tudo é desenhado com o `drawingContext` nativo,
  sem chamadas do p5 nos laços de cada quadro, com as cores já tingidas
  pela hora (com cache por quadro) e aquecidas pela luz dos lampiões
  próximos. No largo, os vivos são ordenados pela profundidade a cada
  quadro;
- **o binóculo** é uma segunda câmera: a mesma função que desenha a cena
  inteira (céu, terra tingida, vida, luzes, grão) é chamada de novo com
  outro campo de visão, recortada em dois círculos;
- **o folheto** é desenhado uma vez num canvas próprio (papel manchado,
  molduras, letras espaçadas à mão, hachuras das montanhas lidas dos
  perfis de elevação) e só o dedo, o campo de visão e a hora são
  redesenhados a cada quadro;
- **som:** Web Audio sem bibliotecas: ruído marrom filtrado para o mar,
  sinos com parciais inarmônicas, gaivotas com vibrato, grilos picotados
  por osciladores lentos;
- **toque:** no p5.js 2.x, mouse e dedo chegam pelos mesmos eventos
  (pointer events). Cada evento traz o `pointerId`, então só o primeiro
  dedo gira a vista. Com dois dedos, a distância entre eles (`touches`)
  vira zoom. Os botões agem ao soltar o dedo, que é quando o navegador
  do celular libera o áudio. O `style.css` desliga a rolagem da página
  sobre o canvas (`touch-action: none`), e o `index.html` ganhou a meta
  `viewport`;
- **cuidados com o p5.js 2.x:** nenhum laço longo (o trabalho pesado
  continua em tarefas de poucos milissegundos), nenhum nome que colida
  com funções do p5, e consultas a `noise()` trocadas por tabelas
  pré-calculadas durante a animação.

## O projeto final: o que vem na última etapa

3. **A rotunda (terceira entrega).** A tela, com o céu e a vida desta
   etapa, vira a textura interna de um cilindro em WEBGL. O visitante
   fica na plataforma no centro, sob o velário, e pode descer até o
   "falso terreno", os objetos em 3D do primeiro plano que se fundiam com
   a pintura nos panoramas do século XIX (telhados, o chafariz, um
   lampião ao alcance da mão). Um controle "1888 ↔ hoje" mostra o que a
   cidade perdeu: o Morro do Castelo, o chafariz, o casario baixo.

Fontes e inspirações:
- sobre o panorama de Meirelles e Langerock, a experiência imersiva de
  360° no Rio do fim do século XIX:
  https://www.proceedings.blucher.com.br/article-details/an-immersive-360-experience-in-rio-de-janeiro-in-the-late-19th-century-the-panorama-of-victor-meirelles-and-henri-langerock-34347
- o ponto de vista (Morro de Santo Antônio) e a hora (entardecer de
  abril):
  https://pdf.blucher.com.br/designproceedings/sigradi2020/78.pdf
- a reconstrução digital do panorama, pesquisa do LAURD/PROURB da
  FAU-UFRJ:
  https://www.proceedings.blucher.com.br/article-details/a-360-history-of-the-city-the-digital-reconstruction-of-the-rio-de-janeiro-panorama-by-victor-meirelles-and-henri-langerock-from-the-end-of-the-19th-century-35486
  e https://www.laurd.prourb.fau.ufrj.br/?p=1385
- o chafariz do Largo da Carioca (35 bicas, demolido em 1926):
  https://artsandculture.google.com/story/LgVRKAe4vlgsSg

Autor: Henrique Almico Dias da Silva
