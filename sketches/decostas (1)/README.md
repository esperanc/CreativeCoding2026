---
title: De costas
tags: [AI, Claude, jogo, salões, Poolrooms, labirinto, primeira pessoa, WebGL, geração procedural, espaços não euclidianos, portais, toro, Möbius, quarta dimensão, framebuffer, shaders, p5.Geometry, fatias 4D, texturas procedurais, parallax, espaços liminares, Backrooms, Web Audio]
collection: projeto final/Murilo Jorge de Figueiredo/2
---

# De costas

**Autor:** Murilo Jorge de Figueiredo

![thumbnail](thumbnail.png)

## De onde vem a ideia

O ponto de partida foi um jogo que eu comecei a fazer quando era criança, num
curso de jogos em Unity para crianças, e que **nunca terminei**. Era um labirinto
em que o ponto de vista mudava o que de fato acontecia: um corredor todo branco
em que não se vê nada, um corredor que já é outra coisa quando você se vira para
olhar, um corredor que se encaixa em outro.

Este projeto não é aquele jogo. Ele partiu dessa lembrança, mas virou outro jogo:
um labirinto de ilusões de espaço, com portais, espelhos, um lugar maior por
dentro e uma sala em quatro dimensões, num clima de espaço liminar. O corredor
branco ficou para trás; o que sobrou do jogo antigo foi a vontade de fazer um
labirinto que engana quem anda nele.

## A ideia

Um labirinto em primeira pessoa feito de **ilusões de espaço**, em que o próprio
labirinto tem **quatro dimensões**. Você só enxerga e anda numa fatia 3D dele, e
pode girar essa fatia: corredores esticam, se fundem e se abrem, paredes
aparecem do nada, e o caminho até a saída passa por uma direção que não dá para
apontar. Somam-se a isso passagens que continuam em outro lugar, uma que vira o
mundo do avesso, um mundo sem borda e paredes que mudam quando você não está
olhando. O labirinto é gerado proceduralmente a cada partida e **sempre tem
saída**, por mais que mude.

O clima é o dos **espaços liminares** e das *Backrooms*: corredores de escritório
vazios, papel de parede amarelo manchado de umidade, carpete úmido, forro de
placas e luminárias fluorescentes que zumbem e, raramente, piscam. É um lugar de
passagem que parece familiar e não é de ninguém, sem nenhuma ameaça visível. O
desconforto vem só do espaço: ele se repete, não tem fim e não obedece à
geometria. As placas de **SAÍDA** apontam o caminho de verdade, mas uma em cada
cinco mente. Os bilhetes colados nas paredes dizem "não olhe para trás" e "você
já passou aqui", e o labirinto faz isso ser verdade.

## O que esta versão explora

Esta entrega experimenta várias ideias de uma vez. Cada uma está funcionando,
mas em forma de esboço; o acabamento fica para as próximas etapas.

- **O labirinto em quatro dimensões.** O labirinto é uma grade de células em x,
  z e **w** (a quarta dimensão), todas do mesmo tamanho e com o mesmo número em
  cada direção (6 × 6 × 6 no primeiro nível). As paredes são caixas 4D em três
  orientações: as que separam vizinhas em x, em z e em w.
  - Você nunca vê o 4D inteiro, só uma **fatia 3D**: a vertical mais duas das
    três direções do "chão" 4D. Isso dá **três orientações**, escolhidas com as
    teclas **1**, **2** e **3**:
    1. **x–z**, o labirinto "normal";
    2. **w–z**, em que a direção da frente (x) vira w;
    3. **x–w**, em que a direção do lado (z) vira w.
  - Cada orientação mostra um **labirinto inteiro diferente**, do mesmo tamanho,
    ocupando o mesmo lugar. Trocar não é mudar de andar: é trocar o labirinto em
    volta de você por outro, sem sair do lugar. Como você continua no mesmo
    ponto, cada labirinto que passa por você muda conforme você anda: são 6
    labirintos x–z (um para cada w), 6 w–z (um para cada x) e 6 x–w (um para
    cada z).
  - Ao trocar, a fatia **gira** até a nova orientação, em meio segundo (a
    mecânica de *Miegakure* e *4D Miner*). No meio do giro os corredores
    **esticam, se fundem e se abrem**, e aparecem as paredes "de w". Entre 2 e 3 a fatia passa pela 1. A troca **nunca é recusada**: as fatias são
    labirintos separados, ligados pela célula em que se está, e o giro é só a
    animação da troca (com um chiado de fita no meio dela). Durante o giro, a
    coordenada que está ficando escondida desliza para dentro da célula dela
    (até 60 unidades, para longe das divisas, onde ficam as paredes). Antes o
    giro era tratado como físico: quem trocava parado numa passagem deixava
    essa coordenada na divisa de duas células; a fatia seguinte cortava as
    paredes da divisa (um labirinto que não era o da célula) e a próxima troca
    era desfeita.
  - Andar é sempre andar na fatia: na orientação 2, ir em frente é ir pela
    quarta dimensão; na 3, ir para o lado.
  - Embaixo da tela, as três orientações; a atual fica acesa.
  - **Cada camada é um nível comum.** Uma camada é uma orientação e a célula
    do eixo escondido (w na 1, x na 2, z na 3). Ela é um labirinto como
    qualquer outro, montado com as mesmas regras: as paredes e os caminhos vêm
    do labirinto 4D (que, como o vemos, é um labirinto 3D de camadas), e a
    estrutura 4D serve só para **ligar as camadas** e para o efeito do giro.
    Tudo o que fica dentro de uma camada é gerado para ela, na grade 2D dela, a
    partir de uma semente do nível (voltar a uma camada a mostra igual):
    - as **luminárias**, então toda camada tem luz. Antes elas eram objetos 4D
      finos no eixo escondido, e em cerca de metade das posições a fatia não
      cortava nenhuma: a camada inteira ficava escura;
    - as **placas** nas paredes, do tamanho de sempre, com a seta de SAÍDA
      apontando o caminho dentro da camada. Antes, como objetos 4D finos, elas
      podiam aparecer esticadas;
    - a **porta de saída**, nas camadas que contêm a célula da saída, de frente
      para a passagem em w por onde se chega a ela (na orientação 1, essa célula
      é fechada). Antes ela só aparecia inteira se você estivesse a menos de
      64 unidades do meio da célula no eixo escondido.

    Todas as paredes são iguais, seja qual for o eixo 4D delas, e as juntas do
    forro seguem a grade da tela. Durante o giro, placas e porta somem, a luz das
    duas camadas se mistura e a névoa chega mais perto.
- **Um labirinto aberto.** A árvore gerada é um labirinto "perfeito" (um só
  caminho entre duas células, corredores estreitos e muitos becos), e nos
  níveis maiores isso ficava apertado e cansativo. Depois da árvore, o
  labirinto é aberto em três etapas: **salas** de 2×2 a 4×4 células numa
  camada (em qualquer uma das três orientações, sem se sobrepor e com parede
  entre elas), a eliminação da maioria dos **becos sem saída** (cada um ganha
  uma segunda passagem) e **laços** (13% das paredes de x e z e 6% das de w
  que sobraram viram passagem). A célula da saída fica intocada, trancada em
  3D. Medido em 12 labirintos por nível: os becos caíram de 5–12% para 1–4% das
  células; a área que se percorre sem trocar de orientação cresceu de 7–9 para
  13–90 células, conforme o nível; e a saída continua pedindo de 1 a 4 passagens
  por w no caminho mais curto (antes, de 2 a 7). As placas de SAÍDA e o próximo
  passo seguem o labirinto aberto (com as portas instáveis contadas como
  fechadas), e não mais só a árvore, que nos níveis grandes dava uma volta de
  quase 180 células onde havia um caminho de 10.
- **Salões.** Além das salas, cada nível tem lugares grandes e diferentes do
  resto, cada um numa camada só (as camadas são labirintos separados), com uma
  célula de folga em volta e uma luminária em cada célula, todas no mesmo
  sentido, como a grade de um escritório grande. São 4 × 4 células (3 × 3 num
  eixo de 4 células, e nos níveis 1 e 2):
  - o **salão de pilares**: sem paredes por dentro, com uma coluna em cada
    quina de dentro da grade, como as salas clássicas dos *Backrooms*;
  - os **cubículos**: um escritório abandonado. Em cada quina de dentro da
    grade, um grupo de quatro baias (uma cruz de divisórias de 140 de altura,
    que se vê por cima), cada uma com mesa e gaveteiro e, quase sempre, uma
    cadeira. Entre os grupos sobram corredores de 150 nas linhas do meio das
    células, para atravessar o salão em linha reta;
  - o **salão escuro**: as luminárias apagadas, só a do meio acesa, e ela
    falha bem mais que as outras; a luz ambiente também cai;
  - a **piscina** (as *Poolrooms*): azulejo branco de 25 no chão, nas paredes
    de dentro e no forro, com rejunte cinza, a luz um pouco mais fria e uma
    lâmina d'água de 16 transparente, que ondula e brilha com as luminárias;
    no fundo, as manchas de luz da água (cáusticas) se mexem. Os passos ali
    viram chapes na água;
  - o **corredor comprido**: uma fileira inteira de uma camada, de ponta a
    ponta do eixo, sem paredes no caminho e com as luminárias em fila. Como o
    eixo dá a volta no toro, ele não termina: some na névoa. Os lados são
    fechados onde a parede não é da árvore (o labirinto continua ligado);
  - o **poço** (do nível 3 em diante, na orientação 1): no meio do salão, um
    buraco no chão e no forro, com mureta e guarda-corpo, e por ele se veem
    **dois andares para baixo e dois para cima**, cada um com o seu próprio
    poço, até o fundo escuro. É o mesmo labirinto repetido em altura (um andar
    a cada 360: o pé-direito de 300 e uma laje de 60).

  Quantos: no nível 1, um salão de pilares; no 2, um salão (pilares, cubículos
  ou escuro); do 3 em diante, um de cada, mais o corredor. Nos níveis 1 e 2 os
  salões só cabem na orientação 1 (w tem 2 células), a mesma dos portais, e
  por isso são menores e só um; do 3 em diante, os salões e o corredor ficam
  nas orientações 2 e 3, e a 1 fica com o poço, as salas e os portais (medido
  em 30 labirintos por nível: o número de portais quase não mudou).

  A piscina e o salão escuro mudam o material e a luz no shader: os salões da
  camada vão para ele como retângulos (até quatro), repetidos a cada período do
  toro. As colunas, as divisórias, as mesas e o buraco do poço só existem na
  camada do salão, então quem chega a eles por outra orientação é empurrado
  para a borda mais perto (onde caiba) no fim do giro; a troca continua nunca
  sendo recusada. O poço só aparece com as três orientações liberadas: assim,
  toda passagem que o buraco tapa na camada dele continua visível em outra
  orientação, e o labirinto continua com solução. A dica sabe disso: se o
  próximo passo cruza o buraco, ela manda trocar para a outra orientação que
  tem aquele eixo.
- **Dificuldade aos poucos.** Os primeiros níveis são pequenos, com a saída
  perto, e apresentam uma coisa de cada vez:

  | nível | tamanho (x × z × w) | orientações | saída a (pela árvore) |
  |---|---|---|---|
  | 1 | 4 × 4 × 2 | 1 e 2 | cerca de 8 células |
  | 2 | 6 × 6 × 2 | 1 e 2 | cerca de 12 |
  | 3 | 6 × 6 × 4 | 1, 2 e 3 (a 3 é anunciada na tela) | cerca de 16 |
  | 4 | 6 × 6 × 6 | todas | a mais longe possível |
  | 5 em diante | cresce 2 em cada direção a cada nível | todas | a mais longe |

  Como a orientação 2 já anda em w, as orientações 1 e 2 bastam para chegar a
  qualquer lugar; a 3 é um atalho, que muda o jeito de pensar o labirinto.
- **Dica** (tecla H). Liga e desliga duas ajudas: o **caminho mais curto** até a
  saída, desenhado em **verde** nos dois mapas, e uma linha na tela com o **próximo
  passo**: "siga em frente", "vire à direita", "vire à esquerda", "volte" ou
  "troque para a orientação 2", com quantas células faltam. Como o caminho é
  calculado nas três direções, a dica sabe quando o próximo passo é numa
  direção que a fatia atual não mostra, e qual orientação a mostra.
- **A saída trancada em 3D.** A saída fica em outra camada de w, numa célula sem
  nenhuma passagem em x ou z. Só se chega nela pela quarta dimensão, como a casa
  trancada de *Miegakure*. Ela é uma **porta 4D**: um batente quadrado em x e z,
  fino em w, com luz no vão e a placa de SAÍDA em cima. Como se chega a ela
  andando em w, ela aparece de frente nas orientações 2 e 3; um pouco para o
  lado, a fatia corta só o batente, e a porta aparece de lado, como uma placa
  escura. Ao passar por ela, um labirinto novo e maior é gerado.
- **Labirinto sempre resolvível.** O labirinto é cavado como uma **árvore**
  (busca em profundidade a partir da entrada, com seis vizinhas por célula):
  existe exatamente um caminho entre quaisquer duas células, então existe caminho
  até a saída. As seis direções têm o mesmo peso no sorteio. As passagens da árvore nunca se fecham.
- **O mundo é um toro em três direções.** Não há borda em x, z nem w: quem sai
  pelo leste entra pelo oeste, quem sai pelo sul entra pelo norte, e o mesmo em
  w. O labirinto é desenhado repetido em volta de si mesmo, e um corredor que
  atravessa a "borda" continua sem emenda.
- **Portas instáveis.** Algumas paredes fora da árvore ora são parede, ora são
  passagem. Elas só trocam de estado depois de você ter passado perto e quando
  saem da sua vista: fora do campo de visão, ou **fora da fatia**. Você olha um
  corredor, gira a fatia ou se vira, volta a olhar, e ele já não é o mesmo. Como
  só criam ou desfazem atalhos, o labirinto continua resolvível.
- **Portais.** Até quatro duplas de passagens comuns são ligadas entre si,
  sempre **na mesma camada**: mudar de camada (de w) é só trocando de
  orientação, nunca por um portal. Na orientação 1, atravessar uma leva à
  outra, girado do jeito que for preciso para o corredor continuar: quem anda
  reto continua andando reto, mas em outro lugar da mesma camada. Pela
  passagem se vê o destino, desenhado em tempo real. Nas outras orientações (e
  durante o giro), o portal **some**, e a passagem leva à vizinha de sempre:
  girar a fatia desfaz o atalho. Só vira portal a passagem que fica num trecho
  reto de parede: nas duas pontas, a parede **alinhada** com ela existe e é
  firme, e nenhuma porta instável encosta nas quinas. Se a parede da quina
  sumisse, através do portal apareceria a ponta da parede do outro lado, como um
  poste solto no meio do chão; e a luz do portal (abaixo) usa o plano da boca,
  que assim fica dentro da parede fora da abertura. (Nos níveis menores, às
  vezes nenhuma passagem cumpre isso, e não há portal.)
- **O portal espelhado.** Uma das duplas (lilás no mapa) é uma **reflexão**, não
  uma rotação: quem passa sai **espelhado**, como numa fita de Möbius. O mundo
  inteiro troca de mão, e uma segunda travessia desfaz. Pela passagem já se vê o
  outro lado refletido, e "SAÍDA" aparece escrito ao contrário. Na tela, o
  espelho é a imagem refletida, e os controles também se invertem para continuar
  fazendo sentido. O aparelho e o corpo são montados espelhados também: virados
  duas vezes, continuam do mesmo lado (o aparelho na mão direita), sem pular de
  lado na travessia.
- **Menu e telas.** O jogo abre num **menu** (começar, continuar do nível mais
  alto alcançado, escolher nível, como jogar, opções), com o labirinto girando
  devagar atrás. As **opções** são sensibilidade do mouse, volume, campo de
  visão, inverter o olhar vertical, dica ligada ao começar, mapa ao começar e
  um modo leve (menos pixels). Esc (ou P) **pausa**: continuar, voltar à
  entrada, outro labirinto, opções, menu. Cada nível abre com um **cartão**
  (nível, tamanho e a novidade, como a orientação 3 no nível 3). Ao achar a
  saída, um **clarão** e a tela da saída: tempo (com ★ quando é o melhor do
  nível), células andadas, caminho mais curto, trocas de orientação, o
  aproveitamento, e o que vem no próximo nível. Opções, nível alcançado e
  melhores tempos ficam guardados no navegador (`localStorage`). As fontes das
  telas (Special Elite e Courier Prime) vêm do Google Fonts, por CDN.
- **O aparelho de mão.** O mapa não fica mais solto no canto da tela: é a tela
  de um **computador portátil dos anos 90** que o jogador levanta com M (e
  guarda de novo no fim das páginas). Ele é desenhado dentro da cena, preso à
  câmera, no canto inferior direito, ocupando cerca de 60% da altura da tela
  e virado um pouco para o centro da visão; sobe e desce com uma animação curta e
  balança com os passos; por estar na cena, também sai "filmado" pela fita VHS.
  Caixa de plástico cinza, moldura escura, botões, antena, um LED que pisca e
  uma tela de tubo verde, com linhas de varredura e uma barra clara que desce.
  A tela mostra os mapas descritos abaixo e, ao lado, uma leitura: orientação,
  posição, saída, nível e o tempo. (A tela é um `createGraphics` 2D usado como
  textura; o aparelho são quadriláteros montados a partir do olho da câmera,
  desenhados depois de limpar o buffer de profundidade, sem luz na tela.)
- **O corpo e as mãos.** Olhando para baixo (agora dá para inclinar mais a
  câmera), o jogador vê o próprio corpo: a jaqueta com o zíper, os braços, as
  pernas e os sapatos, presos à posição dele e não à inclinação da câmera. As
  pernas balançam em oposição, no ritmo dos passos. A mão direita segura o
  aparelho; a esquerda entra pela esquerda e **aperta os botões** dele com o
  indicador: os três de orientação (uma luz verde marca a atual) e o vermelho,
  do mapa. O botão afunda no aperto. Trocar de orientação com o aparelho
  guardado o faz subir sozinho por um instante, numa página que mostra as três
  orientações, a de destino acesa, e "girando a fatia"; depois ele desce. Tudo
  é feito de barras (caixas entre dois pontos), no estilo de poucos polígonos.
- **O mapa** (tecla M, que alterna entre sem mapa, mapa da fatia, mapa 3D e
  **os dois lado a lado**, do mesmo tamanho, para comparar o corte com o todo).
  - O **mapa da fatia** mostra o corte da fatia **dentro do labirinto**, visto
    de cima: só o que de fato existe nessa fatia, com os limites (tracejados,
    porque dão a volta) e o nome dos dois eixos nas bordas (x e z na orientação
    1, w e z na 2, x e w na 3). Paredes "de w" num tom frio, portas instáveis em
    vermelho e portais na cor do par (só na orientação 1). A **saída** aparece
    sempre, como um quadrado dourado: **cheio** onde ela está, quando a fatia
    corta a célula dela (em qualquer ponto dessa célula, contando a volta do
    toro); **tracejado** quando não corta, no ponto do corte mais perto dela, com
    a coordenada dela no eixo que falta (por exemplo "em w 2"). A posição é a da
    saída de verdade no corte, e não a da cópia do toro mais perto de você.
    Com a **dica** ligada, o caminho aparece em verde enquanto fica nesta fatia
    (dando a volta nas bordas); onde ele precisa sair dela, um **anel verde**
    com a orientação para a qual trocar ("→ 2"). Embaixo, a orientação
    e as coordenadas 4D, em células, suas e da saída (por exemplo "x 3 · z 5 ·
    w 2").
  - O **mapa 3D** mostra o labirinto inteiro em (x, z, w) como um cubo visto de
    fora, de um ângulo **isométrico fixo**, com w na vertical. No canto, três
    eixos dizem para onde x, z e w apontam no desenho. Cada passagem é uma linha entre
    os centros de duas células (clara em x e z, azul em w); você é o ponto azul,
    com uma **seta** para onde está olhando, a saída é o cubo dourado e a dica
    é a linha verde (desenhados por cima de tudo, para o plano da fatia não
    esconder). As cores são as mesmas nos dois mapas, e a legenda embaixo do
    mapa 3D as lembra: dourado é a saída, verde é a dica, azul é você. As
    células por onde você já passou ficam marcadas (o **rastro**), para não
    andar em círculos. Um **retângulo translúcido** mostra a fatia atual,
    recortada no cubo: é o mesmo corte do mapa 2D, e dentro dele aparecem
    **as mesmas paredes** do mapa 2D, nas mesmas cores (fora dele, as
    passagens). Ele passa por você, fica deitado na orientação 1, em pé nas 2 e
    3 e inclinado durante o giro. É o jeito mais direto de ver por
    que, para chegar à saída, é preciso trocar de orientação.

No thumbnail, o mesmo lugar duas vezes, sem sair do lugar. À esquerda, na
orientação 1, um corredor em x; à direita, na orientação 2, o corredor à frente
vai pela quarta dimensão. As paredes quase coincidem, mas as luminárias trocam
de lugar na emenda: são duas camadas diferentes.

**Testes.**
- **O labirinto 4D.** Em 60 labirintos gerados (níveis 1 a 3), todos têm saída
  alcançável, contando as portas instáveis como fechadas, e em todos ela está
  trancada em 3D (em 58, numa camada diferente da entrada; nos outros 2, de
  labirintos muito pequenos, na mesma). O caminho pela árvore até ela tem em
  média 12 células, 4 delas pela quarta dimensão.
- **A saída no mapa da fatia.** Em 40 labirintos, o jogador posto em 30 pontos
  ao acaso em cada orientação: nos 3600 casos, o quadrado da saída fica cheio
  exatamente quando a célula da saída tem a mesma coordenada do jogador no
  eixo fora da fatia (w na 1, x na 2, z na 3).
- **As telas.** Um passeio automático: menu → opções → como jogar → Enter
  começa (o cartão aparece) → P pausa e P continua → chegar à saída abre a
  tela da saída e libera o nível 2 → Enter vai ao nível 2 → menu mostra
  "continuar · nível 2" e a grade de níveis com o melhor tempo.
- **O visual realista.** Aberto direto do disco (`file://`, extraído do zip) e
  servido por HTTP, o jogo carrega as seis texturas, liga o filtro de câmera e
  roda (menu, andar, girar) sem nenhum erro no console; sem o script das
  texturas, segue com as do código, também sem erro. As comparações de antes e depois foram feitas com o mesmo labirinto e as
  mesmas posições.
- **A linha de visão das portas.** Em 11.425 comparações (posições e direções
  ao acaso, níveis 1 a 4, as três orientações), o raio pela grade deu o mesmo
  resultado que um segundo método, que anda o raio em passos de meia unidade:
  nenhuma diferença. Diante de cada boca de portal, em 67 casos de porta vista
  só através dele, com o prazo de troca vencido: nenhuma trocou; desligando a
  visão pelos portais, 62 trocavam.
- **A troca de orientação.** Partindo do meio de passagens abertas (na divisa
  de duas células), em 1.084 trocas: nenhuma recusada, nenhuma termina dentro
  de parede ou em outra célula, a coordenada escondida nunca fica na divisa e a
  fatia de chegada é sempre a da célula (as passagens abertas dela estão livres
  e as fechadas, fechadas); o maior deslize foi de 59 unidades. Na sequência do
  defeito (trocar parado numa passagem em x, andar até uma passagem em w,
  trocar de volta), a versão anterior recusava 1.130 de 1.191; agora, 0 de 1.249.
- **Gerar sem falhar.** 400 labirintos dos níveis 1 a 6 gerados em seguida,
  sem nenhum erro. Antes, em cerca de 3% dos labirintos do nível 1, a árvore
  saía sem nenhum beco que servisse de saída e o jogo travava; agora essa árvore
  é descartada e gerada de novo.
- **Andar na fatia.** Na orientação 2, andar em frente muda w e não muda x; na 3,
  andar para o lado muda w e não muda z. Nas duas, só se atravessa para a
  célula vizinha em w onde a parede de w está aberta. Na orientação 1, andar não
  muda w. Da orientação 2 para a 3, a fatia passa pela 1 e nunca tem os dois
  ângulos ao mesmo tempo.
- **Portais.** Em 30 labirintos, andamos através de cada portal: em 120
  travessias, o jogador sempre sai do lado certo do portal de destino, olhando
  na direção dele e na camada dele. As travessias espelhadas trocam a mão do
  mundo e as outras não. Com a fatia girada 3°, as mesmas 120 passagens levam à
  vizinha de sempre. Em 30 labirintos (níveis 1 a 4, 65 pares), nenhum
  portal liga camadas diferentes.
- **As quinas dos portais.** Em 40 labirintos (níveis 1 a 5, 216 bocas),
  contando de novo de forma independente as paredes que encostam em cada quina:
  nenhuma porta instável, nenhuma quina sem parede e nenhuma sem a parede
  alinhada. Sem a regra, os mesmos sorteios davam 133 encostos de porta instável
  e 10 quinas vazias.
- **Um passo para o lado.** Em 12 lugares do nível 3, a mesma vista e de novo
  40 unidades para o lado: a mudança no brilho médio da tela caiu de 6,3 para
  1,3 em média, e de 32,5 para 4,0 no pior caso (o que sobra é a perspectiva).
  O brilho médio ficou igual ao de antes (200), e a vista mais escura subiu de
  100 para 171: nenhuma camada fica apagada.
- **As camadas no escuro (antes).** Contando as luminárias 4D que a fatia
  cortava a até 2,5 células, em 300 posições ao acaso por orientação, nos
  níveis 3 e 4: em 52 a 54% delas, nenhuma, nas três orientações.
- **O loop do toro.** No nível 2 (w com 2 células), na orientação 2, olhando ao
  longo de w num corredor que dá a volta: antes, uma parede preta a umas 3
  células; agora, o corredor se repete até sumir na névoa. Blocos desenhados
  por quadro: até 12 nos níveis pequenos, 5 a 6 nos médios, 2 a 3 nos grandes.
- **A luz no portal.** Diante de cada ponta de um par: a linha de brilho no
  chão, na boca, some nas duas pontas.
- **Seguindo as dicas.** Um "jogador robô" que só faz o que a dica manda (trocar
  de orientação, virar e andar uma célula) chegou à saída em 20 de 20 labirintos
  dos níveis 1 a 4, e a palavra da dica ("frente", "direita"…) sempre bateu com
  o lado para onde era preciso virar.
- **Distância da saída.** Em 30 labirintos de cada nível, a saída ficou a 6–10
  células da entrada (pela árvore) no nível 1, a 10–14 no 2 e a 14–18 no 3. Nos
  labirintos pequenos, às vezes nenhum beco fica nessa distância: a árvore é
  gerada de novo, até 40 vezes, e fica a melhor.
- **Teclado e erros.** W A S D, setas, 1, 2, 3, M e H foram testados com o
  teclado de verdade, e o console não mostra erros.

## Como é feito

- **A fatia.** Na tela, a fatia tem dois eixos horizontais, s e t. Na
  orientação 2, s gira de x para w: s = x cos θ + w sen θ. Na 3, t gira de z para
  w: t = z cos φ + w sen φ. Só um dos dois ângulos é diferente de zero de cada
  vez. A fatia de uma caixa 4D [x0, x1] × [z0, z1] × [w0, w1] é sempre um
  retângulo em (s, t): numa direção ele vem direto da caixa; na outra é o
  intervalo em que a reta inclinada fica dentro do retângulo da caixa (o método
  das placas, o mesmo de raio contra caixa). O mundo é desenhado nas coordenadas
  (s, y, t), com a câmera em (s, t).
- **Fatia guardada.** Andar muda s e t, mas não o plano da fatia. Então as
  caixas da fatia são calculadas uma vez e viram `p5.Geometry` (uma malha por
  orientação de parede, para cada uma ter o seu tom, e malhas para placas e
  luminárias), feitas com `buildGeometry()`. Só se refaz tudo quando a fatia
  gira, quando uma porta instável muda, ou quando o jogador andou mais de uma
  célula. As malhas antigas são liberadas com `freeGeometry()`.
- **Andar, colidir e girar.** Andar move o jogador ao longo dos eixos da fatia,
  que viram passos em x, z e w. A colisão é um círculo em (s, t) contra as
  caixas da própria fatia. A cada quadro do giro, o novo ângulo só é aceito se o
  jogador não ficar dentro de uma parede.
- **O toro em 4D.** Cada caixa é fatiada em 3 × 3 × 3 cópias, em x, z e w:
  deslocar a caixa em k · largura é o mesmo que deslocar o jogador ao
  contrário, e o mesmo cálculo serve. Parada numa orientação, a fatia se
  repete com o período do toro nos dois eixos da tela, e a malha guardada cobre
  exatamente 3 períodos; o bloco inteiro é **desenhado de novo, deslocado de 3
  em 3 períodos**, até cobrir a distância de visão (do mais perto para o mais
  longe, e sem os que ficam inteiros atrás). Antes, num eixo curto, como o w de
  2 células, o corredor terminava num fundo preto depois de umas 3 células.
- **A névoa.** Longe, tudo escurece até a cor do fundo, aos poucos e sem
  começo nem fim marcados: a névoa segue 1 − e^(−(d/k)²), com d a distância
  vista do olho, e a 6600 unidades (22 células) já é 99,5% fundo, antes de onde
  o mundo deixa de ser desenhado. O corredor sem fim some no escuro em vez de
  acabar num corte. A distância é medida no espaço da câmera: medida pela
  posição no mundo, ela errava nas repetições do toro (desenhadas deslocadas),
  que ficavam sem névoa até o limite do desenho e terminavam num quadrado preto.
- **O desenho pelo ponto 4D.** Chão, forro e paredes são pintados por um único shader,
  feito com `baseMaterialShader().modify()`. Ele recebe como a fatia está no 4D
  (o ponto em que s = t = 0 e as direções de s e t) e, para cada pixel, volta das
  coordenadas da fatia ao ponto (x, z, w). A cor sai só desse ponto:
  - o carpete e a massa do forro são lidos da textura em (x + w, z + 2w), um
    padrão sólido em três direções; os coeficientes são inteiros, para o toro
    não ter emenda;
  - as juntas do forro, a cada 60 na grade da tela;
  - o papel de parede, ao longo da parede na tela (igual em todas);
  - no forro, os **painéis de luz** da camada, pintados pelo shader (um
    retângulo aceso com moldura em cada luminária); assim eles acompanham as
    cópias do toro e o giro sem malha nenhuma.

- **A luz, pelo lugar.** O p5 aceita poucas luzes por vez, e o jogo usava as
  quatro luminárias mais perto da câmera: um passo para o lado trocava uma delas
  e uma parede inteira clareava ou escurecia. Agora, no chão, no forro e nas
  paredes, a luz é calculada no próprio shader a partir do **lugar de cada
  pixel**, e não da câmera (a mesma ideia da "iluminação por agrupamento" dos
  motores de jogo, que dividem o espaço em células):
  - as luminárias da camada ficam numa textura pequena, um pixel por célula da
    grade dela (acesa, eixo, existe); as que piscam mudam a cada quadro;
  - cada pixel soma as luminárias das células até 3 de distância, com a queda
    de luz do p5 e o ângulo com a superfície; cada uma some suave entre 2 e 2,5
    células, para não haver degrau quando se muda de célula; no giro, soma as
    duas camadas (origem e destino) e mistura;
  - a soma é **comprimida** (1 − e^(−L)): perto de muitas luminárias a luz chega
    perto de um teto em vez de estourar, como acontecia num canto cheio delas;
  - tudo entra como luz ambiente do material (`ambientLight`/`ambientMaterial`
    do `baseMaterialShader`), com a parte difusa do p5 zerada.

  Placas e a porta ainda usam as luzes do p5 (as quatro luminárias da camada
  mais perto), mas são pequenas.
- **Sem emendas tremidas.** As paredes de cada orientação são um pouco mais
  curtas nas pontas que as da outra (0,5, 1 e 1,5 unidades): duas faces de
  paredes diferentes nunca caem no mesmo plano, e a placa de vídeo não fica
  alternando entre elas.
- **A saída.** A saída é uma folha da árvore numa camada diferente da entrada.
  Se ela se liga ao resto por x ou z, essa ligação é fechada e outra é aberta em
  w. Como continua sendo folha, a árvore continua árvore. Depois, algumas
  paredes de w a mais se abrem como atalhos (nunca as da saída).
- **Portais.** Cada ponta de portal ("boca") tem uma camada, um centro c, uma
  normal n e uma matriz M (2 × 2) que leva direções daqui para lá. M é uma
  rotação, ou uma reflexão no portal espelhado (F = 2nnᵀ − I aplicada depois da
  rotação). Um ponto p perto da boca corresponde a c' + M (p − c) do outro lado,
  na mesma camada (w não muda).
  - Os portais só valem na orientação 1 (parada), quando s = x, t = z e o
    desenho coincide com o mundo.
  - Atravessar é aplicar isso à posição e à direção do jogador.
  - Ver através é desenhar a fatia do outro lado, num `createFramebuffer()`, de
    um ponto de vista virtual: os olhos do jogador levados para lá.
  - Um `baseMaterialShader().modify()` acrescenta ao material padrão do p5 um
    plano de corte: os pixels do lado do olho virtual são descartados, para que
    nada entre ele e o portal de destino tampe a vista.
  - A boca é uma placa fina pintada por um segundo shader, que lê o framebuffer
    na mesma posição da tela (`gl_FragCoord`). Assim a imagem se encaixa pixel a
    pixel, de qualquer ângulo. No portal espelhado, a leitura é invertida na
    horizontal.
  - Por quadro, até dois portais visíveis são desenhados (os mais próximos).
  - **A luz atravessa a boca.** Com a luz pelo lugar, os dois lados de um
    portal têm luminárias diferentes, e o chão mudava de brilho na linha da
    boca. O shader recebe as bocas da camada (centro, normal, M, a outra ponta)
    e, perto de cada uma, faz a conta no espaço **colado**: as luminárias além do
    plano da boca, deste lado, saem, e as do outro lado, levadas para cá pela
    inversa de M, entram, com um peso que é 1 na frente da abertura e cai suave
    logo depois das quinas. Como o portal é uma isometria, os dois lados fazem
    exatamente a mesma conta, e a luz é contínua na boca. A textura muda ali, e
    deve: o outro lado é outro lugar do 4D.
- **As portas instáveis e a linha de visão.** Uma porta só muda quando não é
  vista. Parado numa orientação, "vista" é uma **linha de visão** de verdade na
  grade da camada: um raio sai do olho e anda de célula em célula (um DDA) até a
  porta; se cruza antes uma parede fechada, ela não é vista. Valem todas as
  cópias da porta no toro que estejam no campo de visão e dentro da névoa (com
  o corredor que se repete, dá para vê-la de longe), e três pontos ao longo
  dela. A porta também conta como vista **através de um portal**: para cada
  portal desenhado, o mesmo raio sai do olho virtual do outro lado, só vale se
  passa pela abertura da boca e começa nela; e um raio direto que entra numa
  boca não vê o que está atrás dela (ali aparece o outro lado). Antes, a
  checagem era só um cone a partir do jogador, e uma porta olhada por um portal
  podia trocar bem na frente dele. No meio do giro, vale o cone de antes.
- **As placas e os bilhetes** são desenhados pelo próprio sketch, em canvases 2D
  feitos com `createGraphics()`. A placa de SAÍDA é uma caixa de luz com 7 de
  fundo: moldura de metal gasta, parafusos, acrílico verde mais claro no meio,
  letras com halo e poeira e mosquitos mortos no fundo da caixa. Os bilhetes
  são de papel amarelado, com fibras, manchas de umidade, um vinco de dobra,
  pauta, margem e um pedaço de fita; ficam um pouco tortos na parede, com um
  canto de baixo descolando (a malha é dividida em 3 × 3 e o canto sai da
  parede). São oito bilhetes diferentes: frases ("não olhe para trás", "a porta
  muda de lugar", "não é o mesmo corredor"...), dias contados em riscos e um
  mapa rabiscado que não confere com nada. A letra é a Special Elite (Google
  Fonts); quando ela chega, os bilhetes são reescritos.
- **O som** usa a Web Audio API do navegador, misturando sons gravados e
  sintetizados, todos baixos em relação ao resto (o zumbido e os efeitos foram
  abaixados depois de testar):
  - o **zumbido** das luminárias, sintetizado: osciladores em 60 Hz e
    harmônicos, passando por um filtro; o volume sobe perto de uma luminária acesa;
  - os **passos**, gravados: passos de tecido, abafados por um filtro
    passa-baixa (900 Hz) para soarem no carpete, com velocidade um pouco
    diferente a cada passo, no ritmo do balanço da câmera;
  - o **chiado** de uma luminária com defeito (as que piscam), gravado: um
    zumbido elétrico em laço, grave e baixo, só perto dela e mudo quando ela apaga;
  - o **estalo** de uma luminária que pisca perto, sintetizado (um só por
    piscada, mesmo com tremidas);
  - o **baque** de uma parede instável que abre ou fecha, gravado (uma porta
    batendo, mais lenta e abafada), mais fraco e mais abafado com a distância.
    Não toca a cada troca: só a até 4 células, metade das vezes, e no máximo um
    a cada 12 s (as paredes continuam mudando do mesmo jeito);
  - um **eco** curto de sala (um convolver com 1,1 s de ruído decaindo) e um
    limitador na saída, para nada estourar.

  Os sons gravados ficam em `assets/sons.js`, em MP3 dentro do arquivo (como as
  texturas), todos CC0: os passos são de *Footsteps Leather, Cloth, Armor*
  (HaelDB, OpenGameArt), o chiado é o *Electric buzz* (OpenGameArt) e o baque é
  o `doorClose_4` do *RPG Audio* de Kenney (kenney.nl). Se eles não carregarem,
  os sintetizados ficam no lugar.
  Começa no primeiro clique ou tecla, como o navegador exige.
- As placas de SAÍDA usam a distância real de cada célula até a saída (busca em
  largura pelas paredes abertas, sem contar as portas instáveis): a seta aponta
  para o lado da parede em que fica o próximo passo do caminho, e 20% das placas
  são invertidas de propósito. Onde o próximo passo é pela quarta dimensão, a
  placa não tem para onde apontar, e no lugar dela vai um bilhete.

## O visual

Um primeiro passo para um visual realista, sem modelos 3D: texturas
fotográficas, sombra nos cantos e um tratamento de câmera. O que mais conta no
realismo dos Backrooms é o material, a luz e a imagem, e não a geometria.

- **Texturas fotográficas** do ambientCG (CC0, domínio público, sem exigência
  de crédito; ficam creditadas aqui mesmo assim): o forro de escritório
  *OfficeCeiling001*, o carpete *Carpet016* e o papel de parede *Wallpaper001A*
  (o relevo do papel, por baixo das listras amarelas, que continuam
  pintadas pelo código), com as manchas do *Wallpaper002B* usadas como mofo e
  umidade no carpete e no forro, em 1K (cor) e 512 (relevo). Ficam embutidas,
  em base64, num único script, `assets/texturas.js` (540 KB): um script
  carregado por `<script>` funciona até com o `index.html` aberto direto do
  disco, em que o navegador bloquearia imagens soltas, e imagens embutidas não
  são barradas no WebGL. O jogo começa na hora com as texturas feitas pelo
  código e troca para as fotos quando elas ficam prontas (logo depois do
  `setup`: disparado dentro dele, o carregamento do p5 2 ficava pendente).
  - Cada uma tem o **mapa de relevo** (normal map): o shader vira a normal da
    superfície conforme o mapa, e a luz das luminárias pega o relevo.
  - As escalas dividem a célula (300), para não haver emenda quando o toro "dá a
    volta": o forro tem 6 placas a cada 300 (placas de 50), o carpete e o relevo
    da parede repetem a cada 150. As luminárias ocupam 1 × 2 placas, alinhadas à
    grade, como as luminárias embutidas de escritório.
  - **As luminárias têm fundo.** São pintadas no forro pelo shader, mas como
    luminárias de embutir: uma moldura de metal rente ao forro e, 12 acima, o
    difusor. Para cada pixel da abertura, o raio do olho segue até o plano do
    difusor (o olho no mundo vem da câmera ativa, a do jogador ou a de um
    portal); se ele cai fora do difusor, o que se vê é a parede do vão, mais
    escura quanto mais funda. É a técnica de "parallax" de um interior falso:
    a profundidade muda com o ângulo, sem nenhuma geometria a mais. O acrílico
    tem as duas lâmpadas tubulares como faixas claras, as pontas mais escuras e
    a grade fina dos prismas.
- **Detalhes espalhados.** Cada camada sorteia (com um gerador próprio, para não
  mudar as placas) tomadas no padrão brasileiro, interruptores com a tecla
  encardida, grelhas de ventilação no rodapé e no forro, manchas de umidade
  (descendo do forro, com escorridos, ou subindo do chão, com mofo) e marcas de
  goteira em anéis no forro. São raros: de 4% a 7% das paredes cada um. Todos
  saem de um único atlas (`texDetalhes`, 512 × 512, desenhado pelo sketch) e
  vão numa só malha por fatia: uma chamada de desenho a mais. Tomadas e
  interruptores são caixinhas com 1,4 de fundo.
  - O p5 não gera **mipmaps** para texturas comuns, e uma foto repetida muitas
    vezes chiava à distância. Eles são gerados direto no WebGL, com filtragem
    anisotrópica (o chão fica nítido visto de lado).
  - Se o script das texturas faltar ou falhar, o jogo segue com as texturas
    feitas pelo código, sem erro.
  - **O limite de 16 texturas por shader.** As placas de vídeo aceitam 16
    texturas num shader (no Windows, pelo Direct3D), e o p5 já usa 3 por conta
    própria. A primeira versão deste visual chegava a 17 e dava tela preta em
    placas de verdade, embora passasse no renderizador por software dos testes
    (que aceita 32). Agora são 14: a cor do carpete e a do forro fotográficos
    entram nas mesmas entradas das texturas do código, e a variação do papel de
    parede vem da textura de mofo.
  - Um erro, se acontecer, aparece **na própria tela**, com o texto dele.
- **Sombra de contato nos cantos** (oclusão ambiente). Cada camada tem uma
  textura pequena com as paredes de cada célula, refeita a cada quadro (as
  portas instáveis abrem e fecham). O shader escurece o chão e o forro perto das
  paredes, e as paredes perto do chão, do forro e das quinas. As paredes contam
  como retângulos, então a sombra contorna as pontas delas; numa parede, só
  contam as que fazem quina do lado para onde ela está virada. No chão e no
  forro, só a parede mais próxima conta: multiplicando as sombras de todas,
  uma parede escondida atrás de outra aparecia como uma mancha "no nada". A
  sombra é larga e leve, para não virar uma faixa.
- **Tratamento de câmera**, um filtro sobre a imagem pronta
  (`createFilterShader`): uma curva de cor de câmera, um pouco quente; um pouco
  mais de contraste; uma leve separação de cor nas bordas; a vinheta; e a
  granulação, que muda a cada quadro. Andando, a cabeça **balança**, com a força
  da velocidade. Os dois se desligam nas opções ("efeitos de câmera").
- **Fita VHS** (outra opção, ligada de início), no mesmo filtro: cada linha
  treme um pouco para o lado; a cor fica borrada e deslocada em relação ao
  brilho (a fita guarda a cor com menos resolução); uma faixa de *tracking* sobe
  devagar pela imagem; as últimas linhas embaralham (a troca de cabeça do
  videocassete); linhas de varredura leves, preto que não é preto, cores um
  pouco lavadas e um risco branco de vez em quando. Por cima, a legenda de
  filmadora: PLAY ▶, a hora (o relógio anda com o tempo do nível, a partir das
  3:41 da madrugada) e a data, na fonte VT323 (Google Fonts, CDN).
- **Hospedagem.** O zip leva a pasta `assets` com o script das texturas; o jogo
  funciona aberto do disco ou servido por um site (como o da disciplina).

## Desempenho

- **Os andares do poço.** Desenhar os andares de cima e de baixo com o bloco
  inteiro do toro dobrava o custo do quadro na camada do poço. Agora:
  - eles usam uma fatia só da vizinhança do buraco (até 3 células da borda:
    paredes, chão, forro, placas e detalhes), montada uma vez por camada;
  - ela é desenhada só nas cópias do buraco que aparecem na tela (amostras do
    buraco projetadas no campo de visão), até 2600 de distância, e nas cópias
    além de 1300, só o primeiro andar de cada lado;
  - no shader, cada pixel desses andares só fica se o raio do olho até ele
    passa pelo buraco do andar do jogador (um "stencil" feito na conta, no
    começo do shader, antes da luz). O resto é descartado cedo.

  No renderizador por software dos testes, a camada do poço custa de 1,5 a 1,8
  vez uma camada comum (antes de otimizar, 2,1 vezes); numa placa de vídeo, a
  diferença é bem menor.

- **A porta de saída** era desenhada peça por peça, em todas as cópias do toro
  e em cada repetição do bloco do loop: numa camada com a saída, 617 chamadas de
  desenho por quadro, contra 140 numa camada comum, e a taxa de quadros caía.
  Agora ela é montada uma vez por fatia em quatro malhas (batente, luz, placa e
  letreiro): 167 chamadas.
- **As vistas dos portais** eram desenhadas na tela inteira, mesmo com a boca
  ocupando um pedaço dela. Agora cada vista só é desenhada no retângulo da boca
  na tela (os cantos projetados com `worldToScreen`, mais uma folga de 24 pixels
  e 20% do tamanho; com folga menor, a emenda do chão na boca aparecia), com o
  teste de recorte do WebGL (`gl.scissor`). A imagem fica idêntica, pixel a
  pixel, nas posições testadas. Um erro apareceu depois: o framebuffer do p5 é
  desenhado de cabeça para baixo em relação à tela, e o recorte usava a altura
  invertida. Olhando reto, a boca é simétrica e nada mudava; olhando para cima ou
  para baixo, parte da vista ficava preta (o forro além da boca sumia). Agora o
  recorte usa a linha de cima do retângulo, e o teste olha com a câmera inclinada.
  E mais dois: no **portal espelhado** a boca lê o framebuffer com x invertido,
  então o retângulo também tem de ser espelhado (sem isso, girando a câmera
  perto dele, uma faixa da vista ficava preta); e o teste de "canto atrás do
  olho" agora usa a profundidade de verdade, com a inclinação da câmera. O teste
  compara, em 70 posições aleatórias perto dos portais (ângulo, distância,
  inclinação), a imagem com recorte e sem recorte: todas idênticas.
- **A luz no shader** descarta antes as células fora do alcance e as sem
  luminária, sem ler a textura, e só faz as contas dos portais perto de uma boca.
- **Resolução dinâmica** (opção "resolução automática", ligada de início): a
  densidade de pixels cai 15% quando a média dos quadros passa de 1/40 s, até
  55%, e volta a subir quando sobra folga (abaixo de 1/57 s), medindo em tempo
  real.
- Medido no renderizador por software dos testes (só vale como proporção): a
  camada da saída ficou 18% mais rápida, e a orientação 1 com portais à vista,
  43%. Com o jogo rodando, a resolução dinâmica levou de 0,67 a 1,1–1,3 quadro
  por segundo nesse renderizador (numa placa de vídeo comum, os números são
  outros, e ela só deve agir em cenas pesadas).

O que mais pesava era **remontar a malha da fatia** com `buildGeometry()`: 39 ms
no primeiro nível e 91 ms no terceiro (medido no processador). Isso acontecia a
cada célula andada, a cada quadro do giro e a cada porta instável que mudava.
Para ficar leve:

- **Fatias guardadas.** Parada numa orientação, a fatia só depende da
  orientação e da camada. Ela é montada uma vez, com todas as cópias do toro, e
  guardada (no máximo seis). Andar não remonta nada, e as vistas pelos portais
  reaproveitam a mesma malha. Montar uma fatia nova custa de 56 a 126 ms, uma
  vez só por camada.
- **Portas instáveis à parte.** Cada porta tem a sua própria malha, desenhada só
  quando está fechada. Uma porta mudar não remonta a fatia.
- **Durante o giro, só o que está perto.** Enquanto a fatia gira, monta-se a
  cada quadro só o que está a até 4 células: de 12 a 17 ms por quadro, em vez de
  39 a 91.
- **Menos pixels em telas retina.** A densidade de pixels fica em no máximo 1,5
  (o padrão seria 2, com quatro vezes mais pixels para pintar).
- Os portais desenham a cena de novo num framebuffer, então só os dois mais
  perto e à vista são desenhados, e nenhum durante o giro.
- **A luz pelo lugar custa na placa de vídeo**: cada pixel de chão, forro e
  parede lê até 49 células da textura de luminárias (e mais 49 por boca de
  portal perto). Numa placa comum isso é barato; em máquinas fracas, o **modo
  leve** das opções diminui os pixels.

## O que pretendo acrescentar até a etapa final

1. **Subir por paredes e teto.** Um labirinto 3D de verdade para o jogador (com
   corredores também na vertical), que por baixo continua sendo 4D. A ideia é
   uma **gravidade presa à parede**: pular ou encostar numa parede faz ela virar
   o chão, como em *Manifold Garden*, começando por pontos específicos antes de
   deixar subir em qualquer superfície.
2. **O cubo com materiais fixos.** Um modo alternativo (ou uma fase especial) em
   que o labirinto (x, z, w) é visto como um cubo 3D com chão, teto e paredes de
   material fixo: as faces de w são carpete e forro, as de x e z, papel de
   parede. Trocar de orientação gira o mundo 90° em volta do jogador, o teto vira
   parede, e os buracos no chão e no teto mostram as passagens em w. Um protótipo
   já funciona; ficou de fora desta entrega porque a troca de dimensão com o teto
   fechado é mais estranha, e combina mais com o jogo.
3. **Mais puzzles em 4D.** Fantasmas discretos das paredes logo "ao lado" em w
   (como em *4D Golf*), para enxergar o que vai aparecer antes de girar. Níveis
   que introduzam o 4D aos poucos. Objetos 4D que é preciso girar até a fatia
   deles deixar uma fresta. Som como bússola, mudando com o ângulo da fatia.
4. **Maior por dentro.** Um beco sem saída que é um portal para um corredor
   comprido e um salão que não caberiam em lugar nenhum do labirinto. (Os
   salões de pilares e o poço, desta etapa, são o começo disso.)
5. **Portais mais estranhos.** Portais com escala (uma porta que leva a uma
   versão menor ou maior do mesmo corredor), portais que mudam de destino
   quando ninguém está olhando, um corredor que leva a ele mesmo por trás (você
   vê suas próprias costas, o que daria sentido ao nome do jogo), e portais
   vistos através de portais (recursão), que hoje mostram o lugar real.
6. **A casa-tesserato.** Oito salas cúbicas ligadas como as células de um
   hipercubo, em que cada porta leva a outra sala. É o conto *"—And He Built a
   Crooked House"*, de Robert Heinlein.
7. **Outras topologias.** Uma garrafa de Klein (o toro com uma das voltas
   espelhada, possível com o portal espelhado), um corredor em espiral que nunca
   sobe nem desce.
8. **Mais estranhamento liminar:** salas que se repetem idênticas, um corredor
   comprido demais (que se alonga enquanto se anda), luzes que se apagam atrás de
   você, passos no carpete que continuam um instante depois que você para.
9. **Acabamento:** transições entre níveis, uma sequência de níveis que apresente
   cada ilusão aos poucos, e uma pequena narrativa ou objetivo.

## Como jogar

Abra o `index.html` no navegador e escolha **começar** (ou Enter).

| Controle | Ação |
|---|---|
| **clique** | prende o mouse para olhar (Esc solta) |
| **mouse** (ou arrastar, ou ← →) | girar |
| **W A S D** (ou ↑ ↓) | andar |
| **1 / 2 / 3** | orientação da fatia: x–z (o labirinto normal), w–z (a frente vira w), x–w (o lado vira w) |
| **M** | levanta o aparelho com o mapa: fatia → 3D do labirinto inteiro → os dois lado a lado → guarda |
| **H** | dica: o caminho até a saída em verde nos mapas e o próximo passo na tela |
| **N** | liga e desliga o som |
| **R** | outro labirinto do mesmo nível |
| **Esc** ou **P** | pausa (no menu e nas telas: Enter confirma, Esc volta) |

Se o ambiente não deixar prender o mouse, arrastar com o botão pressionado
também gira a visão. O canvas usa `windowWidth` e `windowHeight`. O p5.js
(versão 2.3.4) é carregado de CDN e não está no zip. As texturas fotográficas
vêm de `assets/texturas.js`, ao lado do `index.html`; basta abrir o `index.html`.
