---
title: Panorama · fase 3, a rotunda e a cidade de hoje
tags: [AI, Claude, panorama, 360, rio-de-janeiro, historia, brasil, webgl, 3d, agentes, astronomia, web-audio, antes-e-depois]
collection: projeto final/Henrique Almico Dias da Silva/3
---

Em 1885, Victor Meirelles subiu ao Morro de Santo Antônio para fazer os
estudos de uma vista circular do Rio de Janeiro num entardecer de abril.
No ano seguinte, com o belga Henri Langerock, pintou em Ostende, na
Bélgica, o *Panorama do Rio de Janeiro*. Era uma tela de 360° montada
dentro de uma rotunda: o público subia por uma escada escura até uma
plataforma no centro e ficava cercado pela cidade. O panorama foi
inaugurado em Bruxelas em 1887, levado à Exposição Universal de Paris em
1889 e mostrado no Rio em 1891, no antigo Largo do Paço. Doado ao
governo em 1902, perdeu-se nos depósitos do Museu Nacional. Restam alguns
estudos.

O projeto final reconstrói essa experiência em três etapas, inspirada
nesse panorama perdido. Na primeira, a tela era pintada por código,
pincelada a pincelada, diante de quem olha. Na segunda, ganhou céu
calculado, relógio e vida. **Nesta terceira e última etapa, a tela volta
para dentro do seu edifício, e a vista de 1885 pode se dissolver na
cidade de hoje.**

## O que há de novo

### A rotunda, em corte

Ao abrir, o programa mostra o edifício do panorama em 3D (WEBGL), com
uma fatia retirada, como nas gravuras do século XIX que explicavam a
ilusão. Dá para girar em volta dele e aproximar. Rótulos numerados (tecla
L) apontam as partes:

1. a **clarabóia**, que deixava a luz do dia cair sobre a tela;
2. o **velário**, o grande guarda-chuva de pano sobre a plataforma, que
   escondia a clarabóia e a borda de cima da pintura;
3. a **plataforma**, a 4,6 m do chão, com visitantes de 1891 que andam e
   param para olhar;
4. a **escada em caracol**, por onde se subia no escuro;
5. o **falso terreno**: terra, capim, pedras, palmeiras, lampiões e
   telhados de verdade, em 3D, entre a plataforma e a tela, continuando o
   que está pintado atrás;
6. **a tela**, de 360°, cerca de 113 × 15 m;
7. **o tanque do chafariz**, em 3D, na frente do chafariz pintado.

A tela é a própria pintura viva das etapas anteriores, usada como
textura: os barcos andam, as nuvens passam, as luzes acendem. Enquanto a
pintura não termina, um andaime sobre rodas percorre a tela
acompanhando o pincel. Por fora, a rotunda tem pilastras, frontão com a
placa "PANORAMA DO RIO DE JANEIRO", postes e árvores, e o céu e a luz mudam com a hora.

### A subida à plataforma

Pronta a pintura (ou com a tecla V), a câmera voa num movimento
contínuo: entra pelo corte, passa ao lado do mastro central, sobe à
plataforma e para diante da tela. Nesse instante, a imagem 3D se
dissolve na vista pintada da plataforma, a mesma das etapas anteriores,
agora em alta resolução. Com V de novo, o visitante dá um passo para o
lado do mastro e a câmera recua até ver a rotunda por fora. Pelo folheto
(F), um clique numa faixa do horizonte faz o visitante subir já virando a
cabeça para aquele ponto.

### 1885 ↔ hoje (tecla E)

A tecla E dissolve a vista de 1885 na mesma vista de hoje, como as
"vistas dissolventes" das lanternas mágicas da época. A cidade de hoje é
uma segunda pintura feita por código sobre uma cópia da primeira, e
quase tudo muda:

- **o que sumiu:** o Morro do Castelo, arrasado em 1922, com a igreja e o
  observatório (no lugar, a água, os morros de Niterói ao fundo e uma
  esplanada de torres); o chafariz da Carioca e os seus quiosques; os
  veleiros e vapores fundeados; boa parte do Morro de Santo Antônio, de
  onde se vê a cena, desmontado no século XX (no lugar, as torres da
  Av. Chile);
- **o que apareceu:** as torres do Centro, mais densas onde a cidade
  cresceu; o Cristo no Corcovado (1931); o bondinho do Pão de Açúcar
  (1912); a Catedral Metropolitana (1964–1979), um cone com quatro
  vitrais; a torre do relógio da Central do Brasil; a Ponte
  Rio–Niterói (1974); o aterro da Glória e do Flamengo, com palmeiras; o
  Aeroporto Santos Dumont, sobre aterro (1936); prédios brancos em
  Niterói e o museu em forma de disco; petroleiros fundeados,
  rebocadores, plataformas de petróleo em reparo na baía e, às vezes, um
  navio de cruzeiro;
- **o largo:** o chão de terra batida vira pedra portuguesa clara, com
  ondas de pedra escura; no lugar do chafariz, a entrada do metrô; no
  lugar dos quiosques, bancas de jornal; no lugar dos lampiões a gás,
  postes altos de luz branca; as árvores cresceram;
- **a vida também troca de época:** a barca de rodas vira catamarã, a
  falua vira veleiro, o bote a remo vira lancha e o vapor vira
  cargueiro de contêineres, sem fumaça. Aviões pousam no Santos Dumont
  vindos do norte, por cima da baía, e decolam para o sul, rumo ao Pão
  de Açúcar, com faróis e luzes piscando à noite (o aeroporto fecha de
  madrugada). O bonde de burro vira o VLT, comprido e sem fios por cima;
  o tílburi vira um entregador de bicicleta, com a caixa nas costas;
- **a gente:** as mesmas pessoas, nos mesmos lugares, trocam a cartola e
  o chapéu de palha por boné, fone de ouvido e mochila, e quase metade
  anda olhando o celular, que à noite acende uma luzinha no rosto. O
  aguadeiro da fila da bica vira um passageiro na fila do metrô. A
  quitandeira do tabuleiro vira um camelô sentado num banquinho de
  plástico, com o pano no chão e o guarda-sol listrado. O acendedor de
  lampiões não vem mais, porque os postes acendem sozinhos. Em 1885,
  quem carregava água e vendia na rua era, muitas vezes, gente
  escravizada; hoje, no mesmo chão, estão o camelô e o entregador. A
  dissolução mostra uma figura virando a outra, no mesmo lugar;
- **a noite:** o céu fica alaranjado perto do horizonte, com o halo das
  lâmpadas de sódio, mais forte sobre o Centro. A Via Láctea e as
  estrelas fracas somem, e os vaga-lumes dos morros também. Acendem-se
  milhares de janelas nas torres (brancas nos escritórios, amareladas
  nos apartamentos), as luzes da ponte, da pista e do aterro, e também
  as do casario antigo que resistiu;
- **o som:** sob o mar, os sinos e as gaivotas, entra o rumor do
  trânsito, e o ronco dos jatos cresce quando um avião passa perto. Os
  grilos quase somem.

A data muda para o ano corrente, no mesmo dia e na mesma hora. As
legendas (L) também trocam de época: em 1885 dizem o que se via e o que
aconteceu com cada lugar; hoje dizem o que mudou ("aqui era o Morro do
Castelo, arrasado em 1922").

### No celular

Os botões de latão do parapeito mudam com o lugar. Na rotunda são
plataforma, folheto, 1885/hoje, tempo, +1 hora, som, rótulos e ajuda. Na
plataforma são rotunda, folheto, binóculo, 1885/hoje, tempo, +1 hora,
som, nomes e ajuda. Os rótulos encolhem para caber em telas estreitas. Na
rotunda, um dedo gira em volta do edifício e a pinça aproxima. A ajuda
(H ou botão "ajuda") tem uma versão para cada lugar e para cada tipo de
tela.

## O que foi feito, frente à ideia original

Na primeira etapa, a promessa para esta era: *"A tela vira a textura
interna de um cilindro em WEBGL. O visitante fica na plataforma no
centro, sob o velário, e pode descer até o falso terreno (telhados, o
chafariz, um lampião ao alcance da mão). Um controle '1888 ↔ hoje'
mostra o que a cidade perdeu: o Morro do Castelo, o chafariz, o casario
baixo."*

**Cumprido, e um pouco além:**
- a tela viva é a textura de um cilindro em WEBGL, dentro de uma rotunda
  completa, com clarabóia, velário, plataforma, escada, visitantes e
  falso terreno com telhados, plantas, lampiões e o tanque do chafariz;
- o corte didático e os rótulos numerados não estavam no plano e
  acabaram sendo a melhor forma de explicar como a ilusão funcionava: o
  velário escondendo a clarabóia, o falso terreno escondendo a borda de
  baixo da tela;
- o controle de época mostra o que a cidade perdeu e também o que
  ganhou. Além da paisagem, mudam a vida, a luz da noite, o céu e o som.
  O que era uma troca de imagens virou uma dissolução contínua, em 2D e
  em 3D.

**Corrigido no caminho:** a ideia original falava em "1888", data que eu
tinha tirado de fontes secundárias. A pesquisa desta etapa (artigo da
revista da UFRJ, abaixo) mostrou que os estudos foram feitos em 1885 e
que a estreia foi em Bruxelas, em 1887. O céu agora é o do Rio em 29 de
abril de 1885, com a lua quase cheia ao anoitecer, e o controle virou
"1885 ↔ hoje". A frase da etapa anterior sobre a Lei Áurea saiu: em
1885, a abolição ainda estava a três anos.

**Feito de outro jeito:**
- *descer até o falso terreno:* o falso terreno existe e é visto de
  fora e durante o voo, mas o visitante não anda por ele. Na
  plataforma, a vista continua sendo a pintura em 2D, vista do centro,
  que é mais nítida e mais leve do que a textura 3D. O 3D aparece na
  chegada e na saída, e as duas imagens se fundem no momento da troca;
- *um lampião ao alcance da mão:* há lampiões e palmeiras em 3D no falso
  terreno, mas nada para tocar ou acender.

**Limites que ficaram:**
- a geografia continua aproximada. Os azimutes dos morros e dos marcos
  foram estimados, e a cidade de hoje é genérica: as torres são
  sorteadas (densas no Centro, raras em Santa Teresa). Só os marcos
  citados acima ficam nos seus lugares, e mesmo assim aproximados;
- o céu de "hoje" é o mesmo de 1885 (o mesmo sol e a mesma lua daquele
  29 de abril), porque trocar de céu no meio da dissolução faria a lua
  pular;
- a rotunda é a de 1891 nas duas épocas: os visitantes de cartola veem a
  cidade de hoje. É de propósito, mas vale dizer;
- os vivos são desenhados por cima da pintura. Quando algo deveria ficar
  atrás de um objeto pintado (um barco atrás das torres), uma camada só
  com as torres é redesenhada por cima. Isso resolve a baía, mas a
  bicicleta ainda passa por cima dos telhados das casas da frente, como
  o tílburi já passava;
- a rotunda em WEBGL precisa de placa de vídeo. Sem GPU, a 3D cai para
  poucos quadros por segundo, e a vista 2D continua fluida;
- o toque foi testado em celular emulado (em pé e deitado), não num
  aparelho de verdade.

## Interação

- **Na rotunda (3D):**
  - arrastar (ou ← →) gira em volta do edifício; arrastar na vertical
    (ou ↑ ↓) vê de mais alto ou de mais baixo; a roda do mouse (ou a
    pinça) aproxima e afasta;
  - V sobe à plataforma; L mostra e esconde os rótulos; espaço liga o
    balanço automático diante do corte.
- **Na plataforma (2D):**
  - arrastar (ou ← →) gira a vista, com inércia; arrastar na vertical
    (ou ↑ ↓) olha o céu ou debruça no parapeito para ver o largo; a roda
    aproxima;
  - V desce e volta à rotunda; B binóculo; L nomes; espaço: giro
    automático.
- **Nos dois lugares:**
  - E 1885 ↔ hoje; F folheto (um clique numa faixa olha para lá ou, na
    rotunda, sobe olhando para lá); H ajuda;
  - T velocidade do tempo; [ e ] uma hora para trás ou para a frente;
  - S som; R pinta outra tarde;
  - clique (ou P) apressa o pintor;
  - Esc fecha folheto, ajuda e binóculo.
- **No celular:** os botões do parapeito, descritos acima; um toque na
  tela apressa o pintor.

O canvas é quadrado (em pé, no celular, mais alto que largo) e se adapta
à janela. As fontes (IM Fell English, Abril Fatface, Old Standard TT)
vêm do Google Fonts por link; sem internet, o navegador usa a serifada
padrão.

## Técnicas usadas nesta etapa

- **Uma segunda instância do p5 para o 3D.** No p5.js 2.2.3, um
  `createGraphics(..., WEBGL)` não tem `camera()` nem `model()`. Por
  isso a rotunda vive numa instância própria do p5, em modo de
  instância, com um canvas WEBGL escondido. O `draw()` principal a
  comanda (`camera`, `perspective`, `texture`, `model`, luzes) e copia o
  resultado para o canvas 2D com `drawImage`.
- **A textura viva.** A mesma função que desenha a vista da plataforma
  (céu, terra tingida pela hora, vida, luzes, grão de tela) é chamada
  com uma "câmera" de 360° sobre um `p5.Graphics` de 3072 × 410, a cada
  dois quadros, e vira a textura do cilindro.
- **Geometria por vértice.** Cada peça do edifício (paredes, telhado,
  clarabóia, velário com franja, plataforma, escada, terreno com
  relevo, casas, plantas, visitantes) é um `p5.Geometry` feito com
  `buildGeometry`, com cor por vértice e normais calculadas. Cada peça
  existe em duas versões, inteira e cortada, e a cortada ganha as faces
  do corte. Como cada `vertex()` custa caro com o FES ligado, as peças
  são montadas aos poucos, uma tarefa de poucos milissegundos por
  quadro. Quando a câmera entra no cilindro, as peças cortadas dão lugar
  às inteiras.
- **O voo.** A câmera interpola posição, alvo e campo de visão com
  suavização. O olho faz uma curva de Bézier quadrática para passar ao
  lado do mastro central, e o campo de visão final é calculado para a
  textura 3D casar com a vista 2D na hora da fusão. Os rótulos 3D são
  projetados para a tela e afastados uns dos outros para não se
  sobreporem.
- **A cidade de hoje, pintada sobre a de 1885:**
  - a pintura de hoje é feita em tarefas sobre uma cópia da tela
    pronta, ao fundo (3 ms por quadro) ou com pressa quando se aperta E;
  - para tirar um navio, o chafariz, um quiosque ou um lampião, a região
    é lida com `getImageData` (num canvas marcado `willReadFrequently`)
    e cada linha é refeita interpolando as cores das duas bordas;
  - o chão do largo é recolorido pixel a pixel, mas só onde o pixel tem
    "cara de chão" (pardo, pouco saturado, nem claro nem escuro demais),
    o que preserva as casas da frente, as árvores e a sarjeta. As ondas
    da pedra portuguesa saem de um seno do azimute e da distância;
  - as torres são pintadas também numa camada própria. Depois que a vida
    da baía é desenhada, essa camada passa pelo mesmo caminho de tinta
    da terra (multiplicação pela cor da hora e máscara) e cobre os
    barcos e os aviões que estão atrás dela.
- **A dissolução:**
  - as duas pinturas são somadas com `globalCompositeOperation =
    "lighter"` e pesos complementares;
  - as luzes da noite ficam em duas listas (1885 e hoje), cada uma com o
    seu peso;
  - a vida é desenhada em dois passes, um por época, com
    `globalAlpha`. Cada agente guarda o seu "eu de hoje" (roupa, chapéu,
    celular, mochila), e o que não muda entre as épocas (aves, pombos, o
    cão, as esteiras) só é desenhado uma vez;
  - o céu de hoje soma ao cálculo por pixel um halo alaranjado de
    poluição luminosa, mais forte onde há mais torres, e apaga as
    estrelas fracas e a Via Láctea.
- **Os aviões** seguem uma trajetória paramétrica: aproximação, toque,
  corrida e frenagem no pouso; corrida, rotação e subida na decolagem.
  Têm trem de pouso, inclinação do nariz, sombra na água quando estão
  baixos e as luzes de navegação (farol de pouso, farol rotativo
  vermelho e estrobos).
- **Toque mais robusto.** O p5.js 2 só tira um dedo da lista `touches`
  no `pointerup`. Se o navegador cancela um toque (`pointercancel`), o
  dedo fantasma transformava o arrasto seguinte em pinça. O programa
  agora confere os dedos com uma lista própria, mantida por ouvintes de
  `pointerdown`, `pointerup` e `pointercancel`.
- **Som:** o rumor do trânsito é o mesmo ruído marrom do mar, tocado
  mais devagar e filtrado mais grave. O jato é ruído em passa-faixa, com
  volume e frequência que acompanham a distância do avião.

## Testes

O programa foi testado com o p5.js 2.2.3 de verdade, com o FES ligado,
servido por HTTP (o FES lê o próprio código-fonte):

- um navegador automatizado percorreu o roteiro inteiro, em janelas de
  900 × 900 e 1280 × 800: pintura vista da rotunda, entrada automática,
  vista 2D em várias horas, dissolução para hoje e de volta, binóculo,
  legendas, folheto, ajuda nos dois lugares, saída para a rotunda, subida
  pelo folheto, todas as teclas e uma nova pintura (R);
- um celular emulado, em pé (390 × 844) e deitado (844 × 390), usou
  toque, arrasto, pinça e todos os botões dos dois lugares;
- nenhum erro nem aviso do FES apareceu no console;
- uma varredura com um analisador de JavaScript comparou as cerca de
  3.000 declarações do programa (de qualquer escopo, inclusive
  parâmetros) com os 777 nomes do p5 e não achou colisão. Ela pegou uma
  variável local `sq` (o FES reclamava) e dois parâmetros, todos
  renomeados;
- nenhum laço fica solto sob `if`/`else`, e a tarefa mais demorada da
  pintura leva cerca de 35 ms, bem abaixo do limite da proteção contra laço
  infinito do editor do p5.

## Fontes e inspirações

- a história do panorama (estudos de 1885, Ostende, Bruxelas 1887, Paris
  1889, Rio 1891, doação em 1902, perda no Museu Nacional), em artigo da
  revista *Arte & Ensaios*, da UFRJ:
  https://revistas.ufrj.br/index.php/ae/article/download/51492/27880/144672
- a experiência imersiva de 360° do panorama de Meirelles e Langerock:
  https://www.proceedings.blucher.com.br/article-details/an-immersive-360-experience-in-rio-de-janeiro-in-the-late-19th-century-the-panorama-of-victor-meirelles-and-henri-langerock-34347
- o ponto de vista (Morro de Santo Antônio) e a hora (entardecer de
  abril): https://pdf.blucher.com.br/designproceedings/sigradi2020/78.pdf
- a reconstrução digital do panorama, pesquisa do LAURD/PROURB da
  FAU-UFRJ:
  https://www.proceedings.blucher.com.br/article-details/a-360-history-of-the-city-the-digital-reconstruction-of-the-rio-de-janeiro-panorama-by-victor-meirelles-and-henri-langerock-from-the-end-of-the-19th-century-35486
  e https://www.laurd.prourb.fau.ufrj.br/?p=1385
- o chafariz do Largo da Carioca (35 bicas, demolido em 1926):
  https://artsandculture.google.com/story/LgVRKAe4vlgsSg
- o Aeroporto Santos Dumont (aberto em 1936 sobre aterro, pistas 02/20,
  fechado das 23h às 6h): https://en.wikipedia.org/wiki/Santos_Dumont_Airport
- a Catedral Metropolitana (1964–1979, 75 m, quatro vitrais):
  https://en.wikipedia.org/wiki/Rio_de_Janeiro_Cathedral
- o VLT Carioca e a alimentação pelo solo, sem rede aérea:
  https://diariodotransporte.com.br/2026/04/07/vlt-carioca-utiliza-tecnologia-de-eletrificacao-pelo-solo-e-dispensa-rede-aerea/

Autor: Henrique Almico Dias da Silva
