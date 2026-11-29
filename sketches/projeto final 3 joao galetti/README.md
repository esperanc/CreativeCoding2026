---
title: Laços, música para fitas que não terminam
tags: [AI, Claude, música, som, Web Audio, música generativa, fita magnética, Brian Eno, Music for Airports, laços de fita, multitrack, microfone, interativo, Pachelbel, Beethoven, Gilberto Gil, Pink Floyd, Gravity Falls]
collection: projeto final/João Galetti/3
---

# Laços

*Música para fitas que não terminam. Entrega final.*

Em 1978, para *Music for Airports*, Brian Eno gravou notas cantadas em
pedaços de fita magnética, fechou cada pedaço num laço e pôs todos para
tocar juntos. Como os laços tinham comprimentos diferentes, as notas se
encontravam em combinações que quase nunca se repetiam.

Laços é esse estúdio na tela. Cada faixa do gravador lê um laço que sai
dos roletes, dá a volta em pedestais e volta. **Numa fita, tempo é
distância**: um laço mais comprido demora mais para passar de novo pela
cabeça de leitura. As notas são marcas de lápis de cera na fita, e o
comprimento da marca é a duração da nota. Arrastar um pedestal muda o
comprimento dos laços que passam por ele, e com isso muda a música.

> Clique para ligar o gravador. Fones ou caixas de som ajudam.

## Como usar

1. Clique em qualquer lugar: o gravador liga e a fita começa a correr.
2. Em **sessão ▾** (no alto) estão as cinco peças escritas para laços, uma
   sessão nova ao acaso e as sessões que você salvar.
3. Arraste os pedestais com a mão. Enquanto você arrasta, uma etiqueta
   mostra o período de cada laço que passa por ali.
4. Escolha uma ferramenta na bandeja verde, à direita do gravador:

   | ferramenta | tecla | o que faz |
   |---|---|---|
   | mão | M | arrasta pedestais; clique numa fita liga ou desliga a faixa; duplo clique põe ou tira um pedestal |
   | lápis | L | segure sobre uma fita: quanto mais tempo, mais longa a nota. A nota sai das fichas que aparecem no alto |
   | borracha | B | esfregue sobre as marcas para apagá-las |
   | tesoura | T | arraste ao longo de uma fita: o trecho volta emendado ao contrário e passa a soar de trás para frente |
   | gancho | G | puxe uma fita até um pedestal: engancha; de novo, dá um nó; de novo, solta. No chão vazio, nasce um pedestal |
   | microfone | V | segure sobre uma fita e cante: a voz fica gravada nela |

5. Clique no rótulo de fita crepe de uma faixa para abrir o painel dela:
   nome, timbre (voz, sopro, órgão, piano, sino, corda), vogal, oitava,
   volume e cada nota da fita. O **+ faixa** acrescenta uma faixa.
6. A mesa de tracks, à esquerda, grava o que os laços estão tocando
   (● ou R), toca as tracks de volta (▶ ou P) e baixa cada uma, ou a mix,
   em `.wav`. As tracks marcadas com ♪ tocam junto enquanto você grava a
   próxima, como num gravador multipista.
7. No alto ficam o transporte (parar/soltar a fita), a velocidade (mais
   devagar soa mais grave, como num gravador de verdade), a escala e a
   transposição. O botão **?** mostra todos os atalhos.

## O que mudou nesta entrega

Na 2ª entrega o estúdio ganhou ferramentas, painéis, mesa de tracks e as
peças. Nesta entrega final não entrou nenhuma ferramenta nova. O trabalho
foi polir: revisei cada tela e cada interação em navegador (Playwright),
corrigi o que estava confuso e tirei o que não ajudava. Repeti a revisão
até não achar mais nada.

**Mais claro**

- O cabeçalho foi reorganizado em três linhas fixas: sessão e crédito da
  peça; transporte, velocidade, escala e transposição; a ferramenta atual
  com uma dica curta. Antes, o texto passava por cima dos pedestais e
  saía da tela em janelas de 1024 px.
- A velocidade virou um controle visível (◂ 19,0 cm/s ▸) com botão de
  parar/soltar. Antes só existia no teclado e na rolagem do mouse.
- As duas linhas de atalhos no canto viraram um cartão (?), com uma
  explicação de três linhas sobre como os laços funcionam.
- O gravador começa parado e dá a partida no primeiro clique. Antes a
  fita já corria em silêncio e a partitura registrava notas que ninguém
  ouvia.
- Retorno durante os gestos: o lápis mostra a nota e a duração, o
  microfone mostra "gravando · solte para parar", arrastar um pedestal
  mostra o período dos laços, e o pedestal dourado avisa que é um
  afinador que corre no trilho.
- Nas peças, as faixas que ainda vão entrar mostram "entra em 7 s".
- Ligar ou desligar uma faixa mostra um aviso; com a mão, a fita sob o
  cursor se destaca antes do clique.
- O menu de sessões foi dividido em "peças escritas para laços" e
  "salvas neste navegador".
- A grafia das notas segue a escala: Sol♯ em Mi maior, Lá♭ na escala
  "aeroporto", Dó♯ (a sensível) em Ré menor. Antes era sempre a mesma
  tabela, e Mi maior aparecia com Lá♭.
- Os trilhos dos afinadores parecem sulcos no chão, não linhas soltas.
- Os avisos ficam numa faixa própria, entre o cabeçalho e a sala, e não
  cobrem mais o painel da faixa.

**Mais seguro**

- Trocar de sessão com mudanças não salvas pede confirmação (aperte N de
  novo, ou clique de novo no item do menu). Antes, um N sem querer
  apagava o trabalho sem volta.
- A rolagem do mouse não muda mais a velocidade. Num trackpad, um único
  gesto de rolar mudava vários semitons de uma vez. Agora ela só rola a
  lista de tracks.

**Corrigido**

- Nas peças, uma faixa que entrava não saía mais na hora marcada: o
  despertador de Time e a introdução de Gravity Falls tocavam para
  sempre, por cima da banda e do assobio.
- A caixa de renomear uma faixa abria no lugar errado do painel.
- Textos que vazavam do painel da faixa e da mesa; o rótulo "faixa" do
  botão + que encostava na borda; a cor creme de uma faixa que sumia no
  rótulo (agora tem contorno); a duração "0:00" de tracks curtas.
- Volumes: Für Elise e Gravity Falls soavam cerca de 10 dB acima das
  outras peças. Agora o nível médio fica parecido entre todas.
- As peças em telas de tamanhos diferentes. O Cânone em 1024×680 tocava
  cerca de 20% mais devagar e com fitas passando sobre pedestais alheios;
  o Palco ficava 11% mais lento num notebook comum (1366×657, a tela
  menos a barra do navegador); Time ficava 5% mais rápido em 1920×1080.
  Agora o baixo do Cânone é escrito duas vezes num laço mais longo, e
  algumas faixas ganharam variantes de caminho: o nó da 2ª voz muda de
  lugar, o baixo e o ganzá do Palco viram torres quando a trança não
  cabe. As variantes vêm em ordem de preferência, e a primeira que fecha
  o período exato encerra a busca: nos testes, cada peça abriu em até
  0,25 s.
- Em telas baixas, a partitura e o gravador encolhem um pouco para a sala
  ter mais altura.

**Retirado**

- Soltar um arquivo de áudio na página para virar track: era um recurso
  escondido, que só aparecia num texto da mesa vazia.
- A rolagem como controle de velocidade (veja acima).
- O código de compatibilidade com sessões da 1ª entrega.

## As peças

Cada peça é escrita para laços: cada faixa tem um número exato de tempos,
e os afinadores dourados correm no trilho até o laço ter o período certo.
Como os períodos ficam em proporção exata, os laços nunca saem de fase. O
crédito da música original fica no alto enquanto a peça está aberta.

- **Cânone em Ré**, Johann Pachelbel (c. 1680, domínio público). O baixo
  numa torre com um nó; as três vozes presas num gancho comum, entrando a
  cada dois compassos.
- **Für Elise**, Ludwig van Beethoven (1810, domínio público). A parte A,
  uma fita para cada mão. As duas mãos são oitos espelhados que dividem o
  mesmo afinador, e por isso têm sempre o mesmo comprimento.
- **Palco**, Gilberto Gil (1981). A harmonia da introdução em Mi, com
  baixo, ganzá e teclado; a voz e o coro entram depois.
- **Time**, Pink Floyd (1973). Dois relógios em 4 contra 5, o despertador
  e depois a banda.
- **Gravity Falls**, tema de abertura, Brad Breeck (2012). Cravo e baixo,
  a introdução que sai quando entra o assobio, e sinos ao contrário.

As três últimas estão em trechos, com fim educativo. Nelas a melodia foi
escrita de memória ou a partir de transcrições, e é uma aproximação. Cada
peça também abre pela URL: `?sessao=canone`, `elise`, `palco`, `time` ou
`gravity`. Uma sessão ao acaso abre com `?seed=N`.

## Como funciona

**Geometria.** Cada laço é uma correia: segue os roletes e os pedestais
na ordem e, entre dois deles, é a tangente comum (externa ou cruzada). Num
pedestal com nó a fita dobra para o outro lado e dá uma volta inteira. O
caminho é reamostrado a passo constante, e o perímetro dá o período. Onde
duas fitas se cruzam elas se alternam por cima e por baixo, como num
tecido.

**Marcas como material.** As marcas vivem na coordenada da fita (a
distância até a emenda), não no espaço da sala. Cortar e virar um trecho é
espelhar as marcas dentro dele, e uma voz gravada pode ser virada várias
vezes sem perder o pedaço certo do som.

**Som (Web Audio, sem bibliotecas).** Voz com filtros de formantes,
sopro, órgão de registros, piano e sino de parciais, corda Karplus-Strong.
Um único nó controla a afinação de todas as vozes, como a velocidade do
gravador, com *wow*, *flutter* e chiado. Reverberação por convolução,
compensação de altura (as notas graves soam um pouco mais baixo),
equalização e compressor na saída. Um `AudioWorklet` criado a partir de um
Blob recebe o microfone e copia a saída para a mesa de tracks, com
precisão de amostra; o `.wav` é montado à mão (PCM 16 bits).

**Montagem das peças.** O caminho de cada fita é escrito na grade, em
células relativas à própria cabeça de leitura. Ao abrir, o sketch busca a
altura dos ganchos e das faixas, afina cada trilho por busca binária e
escolhe, entre as variantes de caminho, a que fica no período exato, sem
fita sobre pedestal alheio e mais perto do andamento pedido.

## Análise: a ideia original e o resultado

Na 1ª entrega planejei três etapas. A segunda seria compor com a fita:
gravar a própria voz, escrever e apagar com lápis e borracha, cortar e
emendar ao contrário, laçar e soltar pedestais. Tudo isso foi feito, e
foi além do plano: nós nos pedestais, trama entre as fitas, grade
alinhada às cabeças, painel por faixa, mesa multitrack e cinco peças
montadas só com laços.

Para a terceira etapa eu tinha listado outros estúdios: Frippertronics
(dois gravadores com a mesma fita, criando eco), fase à la Steve Reich
(duas cópias de um laço em velocidades um pouco diferentes), uma vista
3D em WEBGL e exportar e compartilhar a sessão. Desses, a parte de
exportar ficou pronta: a mesa grava e baixa `.wav`, e as peças e as
sessões ao acaso abrem por link. Frippertronics, a fase de Reich e a
vista 3D não entraram. Na 2ª entrega o estúdio já tinha seis
ferramentas, painéis, mesa e peças. Mais um modo novo deixaria o
programa mais difícil de entender. Para o julgamento mais estrito desta
etapa, preferi gastar o tempo em deixar o que existe claro e confiável.
Mesmo assim, a fase de Reich ficou a um passo: os trilhos afinadores já
fazem dois laços terem comprimentos ligeiramente diferentes.

Acho que o que funcionou melhor é a ideia central: ver o tempo como
distância. Arrastar um pedestal e ver o período do laço crescer na
etiqueta enquanto o ritmo se alarga é, para mim, o que a peça de Eno
tinha de mais bonito, agora à mão. As peças especiais mostram que essa máquina também toca
música escrita (um cânone de verdade, com as vozes entrando em ordem, e
Für Elise com as duas mãos em fitas espelhadas). O ponto mais fraco são as
melodias aproximadas das três peças não clássicas, que escrevi de memória
e de transcrições. Elas podem ser corrigidas nota a nota pelo painel da
faixa.

## Detalhes técnicos e testes

- p5.js 2 via CDN (jsDelivr), modo 2D; nada da biblioteca no zip. Fontes
  IBM Plex e Caveat via Google Fonts. Sessões e tracks ficam no
  IndexedDB do navegador.
- O microfone e a gravação de tracks precisam de página segura (https ou
  localhost). Sem eles o resto funciona, e um aviso explica o motivo.
- Testado com Playwright (Chromium, microfone simulado), sem erros no
  console:
  - todas as ferramentas, o painel da faixa (timbre, oitava, volume,
    notas, renomear), a mesa (gravar com tracks tocando junto, tocar,
    baixar), salvar e reabrir sessões, as cinco peças e o
    redimensionamento da janela;
  - 750 interações aleatórias (teclas, botões, arrastes na fita e nos
    pedestais, duplo clique, rolagem e mudanças de tamanho) em três
    tamanhos de janela;
  - as cinco peças em 13 tamanhos de tela, de 1024×680 a 2560×1440,
    incluindo telas baixas (1280×600, 1366×600, 1366×657). Os períodos
    ficam exatos em todos. O andamento fica a até 3% do pedido, menos o
    Gravity Falls em telas de 600 px de altura (5 a 7% mais lento). Só
    num caso, o Cânone em 1280×600, uma fita encosta num pedestal alheio
    (nessa altura a sala só tem três linhas de furos);
  - o sinal de saída de cada peça, por 25 a 40 s: pico máximo abaixo de
    0,8, sem clipar.
- Feito para telas a partir de 1024×680. Em janelas menores tudo
  funciona, mas o gravador fica apertado.

Autor: **João Galetti**. Feito com o auxílio de AI (Claude, da
Anthropic), com verificação visual e do sinal de áudio de cada iteração
via Playwright.
