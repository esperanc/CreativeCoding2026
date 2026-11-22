---
title: Laços — compor com a fita
tags: [AI, Claude, música, som, Web Audio, música generativa, fita magnética, Brian Eno, Pachelbel, Beethoven, Gilberto Gil, Pink Floyd, Gravity Falls, multitrack, microfone, interativo, grade, nós]
collection: projeto final/João Galetti/2
---

# Laços — compor com a fita

*Música para fitas que não terminam, 2ª entrega.*

Na primeira entrega montei na tela um estúdio de laços de fita à moda de
*Music for Airports*, de Brian Eno: cada faixa do gravador lê um laço que
dá a volta em pedestais, e como **numa fita tempo é distância**, o
comprimento do laço é o seu período. Dava para ouvir e arrastar pedestais,
mas a música em si (as marcas na fita) vinha pronta.

Nesta entrega o estúdio vira um lugar de trabalho:

- **ferramentas** para escrever notas, apagar, cortar e emendar ao
  contrário, laçar a fita em pedestais, dar **nós** e gravar a própria voz
  na fita;
- os pedestais encaixam numa **grade alinhada às cabeças de leitura**, e
  as fitas se **entrelaçam**: passam por cima e por baixo umas das outras,
  como num tecido;
- **tudo é personalizável**: quantas faixas há, o nome, o timbre, a oitava,
  o volume e cada nota de cada faixa, além da escala e da transposição;
- uma **mesa de gravação multitrack**: grava o que está tocando como uma
  *track*, toca as tracks de volta (inclusive enquanto grava outra por
  cima) e baixa cada uma, ou a mix, em `.wav`;
- **sessões salvas** no navegador e cinco **sessões especiais** com
  músicas de verdade (Pachelbel, Beethoven, Gilberto Gil, Pink Floyd e o
  tema de *Gravity Falls*), montadas só com laços de fita, nós e ganchos.

> Clique para ligar o gravador. Fones ou caixas de som ajudam. Para gravar
> a voz, o navegador pede permissão para usar o microfone.

## A grade e os nós

O chão da sala é uma placa furada. As colunas de furos caem **exatamente
sobre a cabeça de leitura de cada faixa** e no meio entre duas cabeças (a
meia faixa), e uma linha de giz sobe de cada cabeça. As linhas sobem a
partir do chão logo acima do gravador, com passo quase igual ao das
colunas. Todo pedestal mora num furo: arrastado, criado com duplo clique
ou nascido do gancho, ele encaixa no furo livre mais perto. Os caminhos
das fitas ficam simétricos e fáceis de planejar. Uma fita que sobe da
cabeça até o furo logo acima dela é uma torre reta, e duas faixas vizinhas
que se inclinam uma para a cabeça da outra formam uma trança.

Formas que aparecem nas sessões (e que dá para construir à mão):

- **torre**: um pedestal na coluna da própria cabeça;
- **oito**: primeiro um pedestal à esquerda e depois um à direita, mais
  alto; as duas pernas da fita se cruzam;
- **trança**: duas faixas vizinhas, cada uma presa sobre a cabeça da
  outra, em X;
- **asas**: dois laços espelhados presos ao mesmo gancho;
- **nó**: a fita dá uma volta inteira num pedestal.

**Nós.** Com o gancho, puxar a fita até um pedestal por onde ela já passa
faz a fita **dar uma volta inteira nele**. Ela dobra para o lado contrário
e dá a volta, e o laço cresce o perímetro do pedestal. Puxar de novo
**solta** a fita do pedestal. Na geometria, o pedestal com volta inverte o
lado da curva (as tangentes vizinhas viram cruzadas) e ganha um arco a
mais de 360°.

**Trama.** Onde duas fitas de faixas diferentes se cruzam, elas se
**alternam**: num cruzamento uma passa por cima, no seguinte por baixo,
como num tecido. As fitas são desenhadas na ordem das faixas. Nos
cruzamentos em que a de baixo deve ficar por cima, um pedacinho dela (com
as marcas) é redesenhado ali, recortado num círculo e com sombra. Os
cruzamentos são calculados por blocos de caixas envolventes e só são
refeitos quando alguma geometria muda.

**Afinadores.** Os pedestais **dourados** correm num **trilho** (um
rasgo no chão ao longo de uma linha ou coluna da grade). Com a mão, eles
deslizam sem pular de furo, com um ímã leve em cada furo, e servem para
afinar o comprimento de um laço continuamente.

## Sessões especiais

No botão de sessões, ao lado do título, há cinco músicas montadas em
laços. Em todas, cada faixa é um laço com um número exato de tempos, e o
**crédito da música original** aparece no canto de cima, à direita. As
faixas entram (e às vezes saem) uma a uma, como num arranjo.

**★ Cânone em Ré · Johann Pachelbel (c. 1680, domínio público).** Um baixo
de 8 notas (Ré Lá Si Fá♯ Sol Ré Sol Lá) num laço curto com um nó no alto,
e três vozes com a mesma melodia, cada uma dois compassos atrás da outra.
O gancho delas **corre num trilho vertical** e afina a 2ª voz, que sobe
reta até ele e dá uma volta. A 1ª e a 3ª voz são asas espelhadas, cada
uma com seu afinador num trilho baixo.

**★ Für Elise · Ludwig van Beethoven (1810, domínio público).** A parte A,
que volta ao começo pela anacruse Mi–Ré♯ e por isso já é um laço. Cada mão
é um **oito**, com um nó no pedestal de fora, e os dois oitos são
espelhados e **dividem o mesmo afinador**, no meio. Como o desenho é
simétrico, as duas mãos têm sempre o mesmo comprimento. Fita a
**76 cm/s** (30 polegadas por segundo, a velocidade mais alta de estúdio).

**♪ Palco · Gilberto Gil (1981, álbum *Luar*).** A harmonia da introdução
em Mi (E6 · E7sus4 E7 · A7M · Am7) num laço de 4 compassos de baixo, ganzá
e teclado. O baixo e o ganzá formam uma **trança**, e o teclado é uma torre
com nó. Voz e coro, em laços de 8 compassos, ficam presos no gancho do
palco. *A harmonia vem de cifras publicadas; a melodia foi escrita de
memória e é uma aproximação.*

**♪ Time · Pink Floyd (1973, *The Dark Side of the Moon*).** A introdução
de relógios: dois relógios que batem a cada 4 e a cada 5 colcheias, em
dois **oitos** que se cruzam, e só se alinham a cada 20 colcheias. Depois
vem o despertador (um acorde que cresce **ao contrário** e então toca),
que sai quando a banda entra: baixo, órgão e voz num laço de 16 compassos,
com a estrofe em Fá♯ menor (F♯m · E) e o refrão (D7M · A7M), os três
presos no gancho da torre. *Tonalidade e acordes conferidos em análise
publicada; a melodia da voz foi escrita de memória e é uma aproximação.*

**♪ Gravity Falls · tema de abertura · Brad Breeck (2012).** Ré menor, a
harmonia Dm · F · B♭ C · A. Cravo e baixo são dois oitos espelhados com um
afinador comum, a frase da introdução é uma torre com nó que **sai**
quando entra o assobio, e o assobio, num laço de 12 compassos, e os sinos
ao contrário ficam no gancho do pinheiro. *As notas do assobio e da
introdução vêm de uma transcrição publicada em letras; o ritmo é
aproximado.*

As três últimas estão aqui com fim educativo e apenas em trechos e
melodias. Os créditos ficam na tela enquanto a sessão está aberta, e as
partes aproximadas podem ser corrigidas nota a nota pelo painel da faixa.

**Como uma peça cabe na sala.** O caminho de cada fita está escrito na
grade, na ordem em que a fita passa: pedestais relativos à própria cabeça
(`[dc, altura]`), ganchos e trilhos comuns (`"@nome"`, com `!` para dar a
volta) e um afinador num trilho. Ao abrir, o sketch procura o andamento:

1. uma busca ampla pela linha de cada gancho e pela altura das faixas
   penduradas nele;
2. um ajuste passo a passo, que sobe ou desce os pedestais de uma faixa ou
   um gancho até todos os laços caberem no andamento pedido;
3. o afinamento: cada afinador corre no trilho (por busca binária) até o
   laço ter o período exato, e os trilhos comuns são afinados primeiro;
4. a escolha entre as **variantes** de caminho de uma faixa e uma última
   correção, para nenhuma fita passar por cima de um pedestal alheio e
   nenhum pedestal encostar em outro.

Como os períodos ficam em proporção exata, os laços nunca saem de fase.

Cada peça pode ser aberta pela URL (`?sessao=canone`, `elise`, `palco`,
`time` ou `gravity`) e depois mexida à vontade. A sessão fica marcada como
"(alterada)" e pode ser salva como uma versão sua.

**Notação das peças.** As notas de cada faixa ficam no código como texto,
por exemplo `"E5 D#5/2 . C4+E4+G4/4 ~A5"`: o nome e a oitava da nota, `/d`
para a duração em unidades, `.` para pausa, `+` para acorde e `~` para uma
marca ao contrário. Escrever uma peça nova é acrescentar uma entrada a
`PRESETS`.

## As ferramentas

| ferramenta | tecla | o que faz |
|---|---|---|
| **mão** | M | arrasta pedestais de furo em furo (os dourados correm no trilho); clique numa fita liga/desliga a faixa; duplo clique num furo vazio cria um pedestal (num pedestal livre, tira) |
| **lápis** | L | escreve notas na fita com lápis de cera |
| **borracha** | B | apaga as marcas que ela esfrega |
| **tesoura** | T | corta um trecho e emenda de volta ao contrário |
| **gancho** | G | puxa a fita até um pedestal: engancha; de novo, dá uma volta (nó); de novo, solta. Num furo vazio, nasce um pedestal |
| **microfone** | V | grava a sua voz na fita |

**Lápis.** Como a fita não para enquanto se escreve, segurar o lápis
parado sobre ela faz a marca crescer, como uma caneta encostada numa
esteira. A altura vem de fichas no alto da tela com as notas da escala, ou
do *acaso*. Nas faixas de ataque (piano, sino, corda), o lápis deixa um X
e, se você o segura, uma fileira de ataques.

**Tesoura.** O trecho escolhido é cortado, virado e emendado de volta,
com duas emendas prateadas. Tudo ali passa a soar ao contrário: as notas
longas crescem devagar e cortam seco, os ataques crescem pela curva do
próprio decaimento até o estalo, e a voz gravada toca de trás para frente.

**Gancho.** A fita é uma correia: segue os pedestais na ordem e dobra em
cada um para o lado em que o caminho vira. O pedestal novo entra no
trecho de onde a fita foi puxada. Por isso a ordem em que se engancha
desenha oitos, zigue-zagues e tranças, e o nó inverte o lado de um
pedestal.

**Microfone.** Segure sobre uma fita (ou sobre a faixa no gravador) e
cante. A voz é escrita no trecho que passa pela cabeça, aparece como forma
de onda na fita e muda de tom junto com a velocidade dela. O sketch estima
a nota cantada e a põe na partitura.

**Z** desfaz a última edição (até 60).

## Personalizar as faixas

**Clique no rótulo de fita crepe de uma faixa** (ou no timbre embaixo do
VU) e abre o painel dela:

- **nome**: clique no título do painel (ou no ✎) e digite; Enter
  confirma, Esc cancela. O nome aparece no rótulo de fita crepe;
- **timbre**: voz, sopro, órgão (notas longas) ou piano, sino, corda
  (ataques). Trocar de família converte as marcas: nota longa vira ataque
  e ataque vira nota longa;
- **vogal** da voz: a, e, i, o, u (filtros de formantes diferentes);
- **oitava** (de −2 a +2) e **volume** da faixa;
- **notas na fita**: cada marca aparece como uma ficha. Escolha uma e
  suba ou desça um grau da escala (ou um semitom, na voz gravada), sorteie,
  apague ou vire ao contrário. A marca escolhida pisca na fita;
- **sortear notas**, **limpar a fita** e **remover faixa**.

O **+ faixa** ao lado da última faixa acrescenta uma faixa (até 8,
conforme a largura da tela), já com uma torre no furo acima da cabeça
dela. No alto, **escala ◂ ▸** troca a escala (as marcas vão para a nota
mais próxima) e **transp. ◂ ▸** transpõe tudo por semitom.

## A mesa de gravação (tracks)

À esquerda do gravador há uma mesa com dois carretéis:

- **●** (ou **R**) grava uma *track* com tudo o que os laços estão tocando,
  e o mesmo botão para a gravação. A track vai para a lista com a forma de
  onda;
- cada track tem **▶** para ouvir, **♪** para marcá-la como parte da mix,
  **⬇** para baixar um `.wav` (estéreo, 16 bits) e **×** para apagar (com
  confirmação);
- **as tracks marcadas com ♪ tocam junto quando você grava uma nova**,
  começando no mesmo instante da gravação, com precisão de amostra (o
  início é agendado no relógio do áudio). Elas não entram na track nova:
  cada track guarda só o que foi tocado ao vivo naquela passada, como num
  gravador multipista;
- **▶** da mesa (ou **P**) toca juntas as tracks com ♪, e **⬇** baixa a
  mix delas num `.wav`;
- soltar um arquivo de áudio na página o transforma numa track.

As tracks ficam guardadas no navegador (IndexedDB) e continuam lá depois
de recarregar a página.

## Sessões

O botão ao lado do título abre as sessões: as cinco **sessões especiais**,
uma **nova sessão ao acaso** (N) e **salvar a sessão atual**, que guarda
pedestais (com trilhos), faixas, nomes, nós, timbres, oitavas, volumes,
marcas, emendas e até as vozes gravadas com o microfone. As sessões salvas
aparecem na mesma lista, para abrir ou apagar.

Uma sessão ao acaso desenha o caminho de cada faixa na grade a partir da
própria cabeça (torre, oito, bandeira, trança ou zigue-zague, às vezes com
um nó), escolhido entre dezenas de sorteios pelo período (de 14 a 46 s),
por evitar proporções simples com os outros laços e por **quanto ele se
entrelaça** com as fitas que já existem. Faixas que caem no mesmo furo
dividem o pedestal.

## Como funciona

**Geometria.** Cada laço é uma lista ordenada de nós (dois roletes e
quantos pedestais forem). Em cada nó a fita dobra para o lado da curva do
caminho, ou para o contrário se ali há um nó. Entre dois nós ela é a
tangente comum, externa ou cruzada. Os arcos e tangentes são reamostrados
a passo constante, e o perímetro dá o período.

**Marcas como material.** As marcas vivem na coordenada do material da
fita (a distância até a emenda original), não no espaço da sala. Por isso
cortar e virar um trecho é espelhar as marcas dentro dele, e uma voz
gravada pode ser cortada e virada várias vezes sem perder o pedaço certo
do som.

**Som (Web Audio, sem bibliotecas).**

- **Timbres.**
  - Voz: dentes-de-serra com filtros de formantes, vibrato e respiração.
  - Sopro: senoides com ar filtrado.
  - Órgão: seis registros senoidais com tremolo.
  - Piano e sino: parciais senoidais (as do sino inarmônicas) que se
    apagam cada uma no seu tempo.
  - Corda: Karplus-Strong, um buffer por altura, com a afinação corrigida
    pelo `detune`.
- **Velocidade da fita.** Um único nó controla a velocidade e desafina
  todas as vozes juntas, como num gravador, com *wow*, *flutter* e chiado.
- **Mixagem.**
  - Cada faixa tem seu próprio ganho e pan, e há reverberação por
    convolução.
  - As notas são compensadas pela altura: uma nota grave soa mais baixo
    (até cerca de −9 dB nas mais graves), para não encobrir as agudas.
  - Na saída, um corte abaixo de 38 Hz, menos grave (−5 dB abaixo de
    170 Hz), um pouco mais de brilho (+2,5 dB acima de 2,8 kHz) e um
    compressor no fim.

**Gravação.** Um `AudioWorklet` criado a partir de um Blob, sem arquivo
extra, faz dois serviços. Ele recebe o microfone e entrega blocos de
amostras para a fita. Ele também copia a saída do compressor, marcando
cada bloco com o número do quadro de áudio, e é isso que permite alinhar
a track nova com as tracks que tocam junto. O `.wav` é montado à mão (PCM
16 bits).

## Outras teclas

- **↑ ↓** ou **rolagem**: velocidade da fita, de semitom em semitom; **0** volta ao normal
- **espaço**: para ou solta a fita
- **1–8**: liga/desliga cada faixa
- **R**: gravar track · **P**: tocar tracks · **N**: nova sessão · **S**: salvar imagem · **Esc**: fecha painéis / volta para a mão
- `?seed=N` fixa uma sessão ao acaso; `?sessao=canone` (ou `elise`, `palco`, `time`, `gravity`) abre uma sessão especial

## Detalhes técnicos

- p5.js v2 via CDN (jsDelivr), modo 2D; nada da biblioteca no zip. Fontes
  IBM Plex e Caveat via Google Fonts.
- O microfone e a gravação de tracks precisam de página segura (https ou
  localhost). Sem eles o resto funciona, e um aviso explica o motivo.
- Testado em navegador headless (Playwright, Chromium com microfone
  simulado), com o console sem erros:
  - **Sessões especiais.** As cinco foram testadas em 1024×680, 1280×720,
    1366×768, 1400×860 e 1920×1080.
    - Os períodos batem exatamente em todos os tamanhos.
    - Em todos os tamanhos, menos 1024×680, nenhuma fita passa por cima
      de um pedestal alheio e nenhum pedestal encosta em outro. Em
      1024×680, no Cânone, uma fita encosta num dos nós da 2ª voz.
    - O andamento fica no pedido, salvo pequenos desvios em algumas
      telas, e o Cânone em 1024×680 fica cerca de 17% mais lento (a sala
      é pequena demais).
  - **Grade, nós e nome.**
    - Arrastar um pedestal encaixa num furo, e um afinador corre no
      trilho.
    - O gancho faz o ciclo enganchar → nó → soltar.
    - Renomear uma faixa funciona, e digitar o nome não aciona os atalhos.
  - **Painel, mesa e sessões.**
    - O painel das faixas funciona: timbre, conversão das marcas, oitava,
      notas e volume.
    - A mesa gravou uma track com outra tocando junto e baixou a mix em
      `.wav`, lida de volta com o módulo `wave` do Python.
    - Salvar e reabrir uma sessão funciona, e as cinco peças abrem pelo
      menu.
  - **Interações aleatórias.** Foram 150, incluindo cliques nos botões da
    interface.

## O que vem na 3ª entrega

- **Frippertronics**: dois gravadores com a mesma fita passando de um
  para o outro, criando eco que se repete e decai. A distância entre a
  cabeça de gravação e a de leitura é o tempo do eco.
- **Fase à la Steve Reich**: duplicar um laço e deixar as duas cópias em
  velocidades ligeiramente diferentes, que se defasam devagar. Os trilhos
  afinadores já são o mecanismo para isso.
- Uma vista **3D (WEBGL)** do estúdio, com as fitas em alturas diferentes
  e a câmera passeando entre os pedestais; na grade, os nós e a trama
  ganhariam profundidade de verdade.
- Escrever peças novas direto na tela (a notação de texto num painel) e
  **compartilhar uma sessão** por arquivo ou por link.

Autor: **João Galetti**. Feito com o auxílio de AI (Claude, da Anthropic),
com verificação visual e do sinal de áudio de cada iteração via Playwright.
