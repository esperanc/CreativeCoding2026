---
title: Kintsugi Generativo — o que quebra, brilha
tags: [AI, Claude, kintsugi, emergência, cerâmica, fissuras, cacos, tipografia, webgl, 3D, física, som, microfone, generative-art, interativo]
collection: projeto final/PATRICK MUCIO RODRIGUES PEREIRA/3
---

# Kintsugi Generativo — o que quebra, brilha

**Nome:** PATRICK MUCIO RODRIGUES PEREIRA
**Projeto final — 3ª entrega (versão final)**

*Kintsugi* (金継ぎ, "emenda de ouro") é a técnica japonesa de consertar cerâmica
quebrada com laca e pó de ouro. A rachadura não é escondida: ela vira parte da
história do objeto e o torna mais valioso.

O projeto transforma essa ideia num ciclo interativo: **escolher → quebrar →
estilhaçar → remontar → dourar → escrever → contemplar → envelhecer → colecionar**.
Cada prato é gerado por código e não existem dois iguais.

## Abertura

Ao abrir o sketch, um prato **já restaurado gira em 3D**, com ouro em relevo e um
verso gravado nas emendas, sob o título. Depois de alguns segundos a câmera desce
até a vista de cima e o prato "pousa" na mesa, onde o jogo começa. Basta clicar ou
apertar uma tecla para pular a abertura.

## Como usar

Tudo fica numa **única coluna à esquerda**: o **seletor de prato** no topo e, abaixo
dele, o painel **"COMO JOGAR"** com a instrução da fase atual, os **botões de todas as
ações** (os mesmos das teclas) e as teclas extras. O próximo passo sugerido pisca em dourado.
O prato **nunca reinicia sozinho**: o seu trabalho fica na tela até você pedir um prato novo.

| Botão / tecla | Efeito |
|---|---|
| Seletor (topo da coluna) | escolher o esmalte (6) e a decoração (pétalas, ondas, escamas) antes de quebrar |
| Clique no prato | impacto: as fissuras nascem e se ramificam |
| **Estilhaçar** `Q` | o prato se separa nos cacos formados pelas fissuras |
| **Quebrar em 3D** `Q` (na vista 3D) | os cacos **saltam e caem na mesa em 3D**, com gravidade e giro |
| Arrastar um caco | levá-lo de volta (perto do lugar certo ele se encaixa) |
| Roda do mouse / `←` `→` | girar o caco |
| **Restaurar / Remontar** `R` | remontar tudo sozinho / aplicar o ouro |
| **Escrever no ouro** `T` | uma frase sua fica gravada ao longo das emendas |
| **Ver em 3D** `3` | o prato em 3D, com **ouro em relevo** e reflexo metálico (arraste para girar) |
| **Envelhecer** `E` | o tempo passa: manchas de chá, craquelê e desgaste do esmalte |
| **Galeria** `G` | pratos restaurados, com miniatura, data e frase |
| **Desafio** `D` | os cacos chegam girados e o tempo é cronometrado (com recorde) |
| **Microfone** `V` | uma palma ou um grito quebram o prato |
| **Mesa** `L` | troca a mesa: linho, madeira ou pedra |
| **Modo noite** `X` | a sala escurece e o ouro brilha sozinho |
| **Novo prato** `N` | um prato novo com o mesmo esmalte e decoração |
| `ESPAÇO` · `A` · `M` · `S` · `H` | impacto aleatório · modo automático · som · salvar PNG · esconder instruções |

O **modo automático** (tecla `A`, desligado por padrão) faz o ciclo inteiro sozinho:
trinca, estilhaça, remonta, doura, escreve um verso no ouro e guarda o prato na galeria.
Ele só age em pratos que você não tocou, então nunca apaga um trabalho seu.

## Como funciona

- **Prato generativo:** 6 esmaltes (celadon, porcelana azul, tenmoku, terracota, shino,
  índigo) e 3 decorações pintadas com "tremor de pincel" (ruído de Perlin), além de
  pintas e brilho especular.
- **Fissuras emergentes:** cada fissura é um agente que anda em passos curtos, com desvio
  gaussiano e leve atração para a borda. Ela se ramifica com uma pequena probabilidade e
  para ao encontrar a borda ou outra fissura (grade de ocupação de 320×320). O desenho
  final dos cacos **emerge** dessas regras locais.
- **Cacos:** um *flood fill* (4 vizinhos) sobre a grade rotula as regiões fechadas pelas
  fissuras. Cada caco é um recorte das camadas do prato feito com máscara
  (`destination-in`).
- **Física 2D** (cacos deslizando na mesa) e **física 3D** (salto, gravidade, quique,
  atrito e giro nos três eixos). No 3D todos os cacos ficam numa única textura (*atlas*,
  montado com empacotamento em prateleiras). Quando os cacos assentam, a câmera desce até
  a vista de cima e a cena continua em 2D, sem corte.
- **Ouro:** só aparece depois do reparo e escorre segmento por segmento, com brilho. No 3D
  cada emenda vira um **filete elevado** (duas faixas inclinadas formando uma crista),
  com normais próprias e `specularMaterial`, para refletir a luz como metal.
- **Tipografia no ouro:** a frase é distribuída letra a letra ao longo das emendas mais
  longas (comprimento de arco acumulado + tangente suavizada).
- **3D (WebGL):** o prato é uma superfície de revolução (fundo + aba), com a vista de cima
  (esmalte, envelhecimento, fissuras, ouro e frase) aplicada como textura.
- **Envelhecimento:** com o tempo (ou com `E`) surgem marcas geradas por um gerador
  pseudoaleatório próprio, para poderem ser redesenhadas iguais ao redimensionar:
  anéis de chá irregulares, redes de craquelê (trincas superficiais, que não soltam
  cacos) e manchas foscas de desgaste.
- **Ambientes:** mesa de linho, de madeira (veios com ruído) ou de pedra. No modo noite,
  uma camada escura cobre a cena e o ouro é redesenhado em modo aditivo (`blendMode(ADD)`),
  brilhando no escuro. No 3D a iluminação também muda.
- **Som 100% sintetizado (Web Audio API):** estalo da trinca (ruído filtrado + tilintar
  de porcelana), estilhaço, clique do encaixe e sinos pentatônicos quando o ouro escorre.
  Cheguei a fazer uma trilha de fundo generativa, mas tirei: ela cansava e competia com
  os sons de quebra, que são o que importa. O **microfone** usa um `AnalyserNode` (volume RMS) e ignora o próprio som do sketch.
- **Galeria:** miniaturas salvas no `localStorage` (até 12 pratos).

## Técnico

- p5.js **2.4.0** por CDN (jsDelivr). A biblioteca **não** está no zip.
- Sem imagens, fontes ou sons externos: tudo é gerado por código.
- Canvas do tamanho da janela (`windowWidth`/`windowHeight`). Ao redimensionar, tudo é
  refeito no novo tamanho (os dados ficam em coordenadas normalizadas).
- Testado no Chrome simulando o ciclo completo: abertura, cliques nos botões e no
  seletor, trincar, estilhaçar em 2D e em 3D (até a volta para 2D), arrastar e encaixar,
  desafio, remontagem, ouro, escrita pelo teclado, relevo em 3D, envelhecimento, mesas,
  modo noite e galeria. Nenhuma mensagem de erro.
- Feito com auxílio de IA (**Claude**, Anthropic) na ideia, no código e nos testes.

## Análise: o que foi realizado frente à ideia original

A ideia da 1ª entrega era um prato que trinca e recebe ouro, com o tema
**"reparo: transformar a quebra em algo belo"**. Na parte 1 listei seis metas:

| Meta da parte 1 | Resultado |
|---|---|
| 1. Cacos de verdade, que se separam, caem e são remontados | **Feito.** Na parte 2 os cacos deslizam na mesa e podem ser arrastados de volta. Na versão final eles também **caem em 3D** com gravidade e voltam para a mesa 2D sem corte. |
| 2. Som e microfone | **Feito.** Efeitos sintetizados para cada ação (trinca, estilhaço, encaixe, ouro) e microfone. Usei a Web Audio API direto, sem p5.sound. Testei uma trilha de fundo, mas tirei porque cansava. |
| 3. Tigela em 3D / WebGL com emendas em relevo | **Feito.** O prato em 3D tem iluminação e **ouro em relevo** com reflexo metálico, e abre o sketch numa animação de entrada. |
| 4. Tipografia (frase gravada no ouro) | **Feito.** A frase segue as emendas. Em vez de `textToPoints` com fonte de CDN, girei cada letra pela tangente, o que ficou mais legível. |
| 5. Galeria de reparos | **Feito.** |
| 6. Envelhecimento (manchas, desgaste com o tempo) | **Feito na versão final:** manchas de chá, craquelê e desgaste, aparecendo com o tempo ou com `E`. |

Além das metas, entraram coisas que não estavam no plano: **escolher o prato** antes de
quebrar, **modo desafio** com cronômetro, **mesas diferentes** e **modo noite**, os
**botões na tela** reunidos com as instruções numa única coluna (depois de notar que,
sem eles, quem abria o sketch não sabia o que fazer), e a decisão de **não reiniciar o
prato sozinho**, porque o reinício automático apagava o trabalho de quem parava para ler.

**O que deu mais certo:** a emergência. As mesmas regras simples geram rachaduras
diferentes a cada clique, e é delas que saem os cacos, a forma do ouro (inclusive o
relevo 3D) e o caminho da frase. Tudo nasce da mesma estrutura de dados.

**O que foi mais difícil:**
- fechar as regiões para o *flood fill*;
- passar dos cacos 2D para 3D e de volta (atlas de texturas e correspondência entre a
  rotação 3D e a 2D);
- um bug sutil do p5 v2: ao misturar `drawingContext.save()/restore()` com `fill()`, o p5
  guarda a cor em cache e não a reaplica, e algumas manchas saíam brancas;
- evitar que o microfone reagisse ao próprio som do sketch.

**O que ainda dá para melhorar:** sombras projetadas de verdade no 3D, cacos que
também caiam em 3D com espessura, e salvar o prato restaurado como arquivo 3D.
