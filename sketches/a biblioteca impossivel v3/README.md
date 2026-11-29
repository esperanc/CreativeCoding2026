---
title: A Biblioteca Impossível - V3
tags: [generative, AI, Claude, Monks, Escher, Geometry, Penrose, Multiverse, Feromone, Illusion, Traffic, Shadows, Sound, Hysteresis, V3]
collection: projeto final/Diogo dos Santos Machado Vieira/3
---

# Biblioteca impossível — versão 3

Uma escada de Penrose construída com geometria 3D **real e descontínua**, habitada por monges que sobem e descem sem fim. Feita em p5.js 2.0.3 (WEBGL) como trabalho final de disciplina de programação criativa.

A peça junta três camadas que se explicam entre si:

1. **Uma ilusão de percepção:** o anel parece fechar só de um ponto de vista exato.
2. **Um sistema de agentes:** 40 monges com regras locais, sem coordenação global.
3. **Emergência medida:** faixas de circulação e trilhas surgem sozinhas, e um painel mostra números.

### Controles

| Controle | O que faz |
|---|---|
| Arrastar | Gira a câmera (elevação limitada) |
| `P` | Alterna projeção ortogonal e perspectiva |
| `R` | Volta ao ponto ideal da ilusão |
| `T` | Alterna a vizinhança dos agentes entre "mundo" e "tela" |
| Slider **Revelar** | Separa os quatro lances e os pinta de cores diferentes |
| Slider **Viés à direita** | Liga uma regra explícita de manter a direita |
| Slider **Feromônio** | Liga a estigmergia nos degraus |
| Slider **Leitura** | Probabilidade de um monge parar diante do livro dourado |
| Slider **Contágio** | Quanto ver outros monges lendo aumenta a chance de parar |
| Slider **Desgaste** | Quanto cada leitura gasta o livro dourado (gasto, ele renasce em outro bloco) |
| Slider **Migração** | Chance de um monge atravessar a emenda para um anel do fundo |
| `H` | Varredura de histerese: o contágio sobe de 0 a 100% e desce de volta (simulação ×3) |
| `K` | Mostra as faixas detectadas no piso |
| `S` | Liga e desliga as sombras projetadas |
| `N` | Congela ou retoma o ciclo de dia e noite |
| `M` ou botão **Som** | Liga o som |
| `E` | Baixa o histórico das métricas em CSV (e o laço de histerese, se houver; só nos arquivos locais) |
| `F` | Abre o painel do diagrama de fases |
| Sliders **az** e **el** | Ajuste fino (±3°) do ponto ideal |

## Concepção

### A ideia

A escada de Penrose (Penrose e Penrose, 1958), popularizada por Escher em *Ascendente e Descendente* (1960), é um objeto que não existe: um circuito de degraus que sobe o tempo todo e volta ao ponto de partida. Em vez de desenhar a ilusão em 2D, o projeto a constrói em 3D de verdade. Uma peça de geometria real, com a trapaça escondida em um único deslocamento, e que se desfaz quando a câmera sai do lugar certo.

O ponto de partida foi escolher algo em que os conceitos de 3D da disciplina fossem **necessários** para a ilusão funcionar, e não enfeite. Por isso a lista de coisas deixadas de fora de propósito: sem partículas decorativas, sem `noise()`, sem áudio. Existe um objeto só, e tudo que se acrescentou serve a ele. (Na v3 o som entrou, mas só como consequência dos agentes: cada passo, página e murmúrio vem de um monge.)

### Por que a ilusão funciona

O circuito não é fechado. É uma espiral de quatro lances (10, 10, 6 e 6 degraus) ligados por quatro patamares de canto, com 36 blocos no total (32 degraus e 4 patamares). Ao fim da volta, o último patamar fica deslocado do início em:

```
D = (4s, 4s, 32h)
```

onde `h` é a subida de um degrau e `s` é o seu passo. A diferença entre os lances (10 contra 6 degraus) é o que dá o deslocamento horizontal `4s`, e os 32 degraus dão a subida `32h`.

Em projeção **ortogonal**, quaisquer pontos que diferem por um vetor paralelo à direção de visão caem no mesmo lugar da tela. Então basta que `D` seja paralelo à câmera. Isso fixa a geometria:

- Azimute da câmera: 45° (porque `Dx = Dy`).
- Elevação: `tan(el) = 32h / (√2 · 4s)`. Com a razão `s/h = 8/√6`, isso dá `tan(el) = √3`, ou seja, **60°**.

Por isso a escada tem degraus rasos (passo cerca de 3,3 vezes a subida): é o custo de manter degraus contínuos e a emenda fechando exatamente a 60°. Na projeção em **perspectiva**, a profundidade denuncia o deslocamento e a ilusão quebra. O projeto usa essa quebra de propósito (tecla `P`).

### A regra de cor da costura

O fim do circuito, mais perto da câmera, mostra a parede lateral do último patamar por cima do primeiro degrau. Para essa costura não aparecer, o **primeiro degrau** (piso e lateral visível) recebe o mesmo tom da parede lateral do último patamar, sem degradê. É a mesma lógica de Escher: duas superfícies a profundidades diferentes só lêem como uma se tiverem o mesmo tom. Essa regra veio de uma observação sua durante o desenvolvimento.

### Geometria

- `blocos()` gera a lista de blocos do circuito (degraus e patamares) e o primeiro degrau "virtual" do próximo ciclo.
- `fita(a, B)` transforma **cada lance em um sólido só**: um perfil em dente de serra extrudado pela largura, montado à mão em um `p5.Geometry` (vértices, faces e normais). A primeira versão usava uma caixa por degrau, e as laterais liam como tijolos separados. A fita deixa a lateral uma faixa contínua.
- Os quatro lances são geometrias separadas. Isso permite deslocá-los no modo revelação e é o que o deslocamento `D` faz de fato.

### Shader

Um shader GLSL próprio (`VERT` e `FRAG`) substitui as luzes do p5. Ele calcula o tom por **orientação da face** a partir da normal: topo claro, uma lateral média, a outra escura. Como duas faces iguais têm o mesmo tom, mesmo em posições diferentes, a emenda desaparece. A cor de vértice (RGB) leva dois usos:

- o **degradê dos pisos** (mais escuros junto ao espelho do degrau), que é a única pista de onde cada degrau começa;
- a **cor dos livros**, multiplicada pelo tom do carvalho.

### Câmera

Órbita própria com `camera()` e elevação limitada. Perto do ponto ideal (menos de cerca de 6°), a câmera encaixa sozinha com easing. O modelo é construído com Z para cima, e uma `rotateX(HALF_PI)` o converte para o Y para baixo do p5.

### Modo revelação

O slider afasta os quatro lances na vertical, pinta cada um de uma cor (`TINTS`) e recua a câmera. Dá para girar e ver que se trata de uma espiral, não de um anel. O encaixe da câmera fica desligado enquanto o slider está fora de zero.

## O sistema de agentes

Quarenta monges, vinte subindo e vinte descendo, caminham pelo circuito. Cada um tem posição ao longo do caminho (`s`), posição lateral (`l`), velocidade e direção. As regras são **só locais**:

- anda na própria velocidade preferida;
- freia se há alguém à frente, na mesma faixa lateral, dentro do alcance de visão;
- desvia lateralmente para o lado com mais espaço;
- tem um pequeno ruído lateral, para quebrar a simetria.

Quando um monge completa a volta, a posição salta em `D`. Na tela esse salto não aparece, e é isso que faz a caminhada parecer infinita. O caminho dos agentes usa uma normal lateral com quina (miter) nos cantos e muda de altura exatamente na borda entre blocos, para não haver saltos.

### Emergência medida

O painel mostra quatro números, atualizados a cada 20 quadros:

| Medida | Como é calculada |
|---|---|
| Fluxo | Travessias da emenda nos últimos 10 s |
| Velocidade média | Média das velocidades dos 40 agentes |
| Segregação em faixas | Distância lateral entre o centro de quem sobe e o de quem desce, como porcentagem do máximo |
| Sobreposições | Pares de monges fisicamente no mesmo lugar |

A pergunta que o painel permite responder é: **faixas de circulação surgem sem que nenhuma regra as mencione?** Compare a segregação com tudo desligado, com o viés à direita (uma regra explícita) e com o feromônio.

### Estigmergia (slider Feromônio)

Cada monge deposita feromônio na célula (bloco) e na faixa lateral (esquerda, centro, direita) onde está, em campos separados por população. O feromônio evapora com constante de tempo de cerca de 6 s. Com o slider ligado, o monge olha a célula à frente e vai para a faixa com mais rastro da própria população, evitando o rastro da outra. O feromônio aparece como marcas translúcidas sobre os pisos.

### Percepção pela tela (tecla T)

No modo "mundo", o monge vê quem está à frente no caminho. No modo "tela", só vê quem também está perto dele **na projeção 2D**. No ponto ideal isso não muda nada, porque a emenda não aparece na projeção. Fora dele, o anel se abre na tela, quem está do outro lado da emenda deixa de ser visto, e as sobreposições tendem a subir. É o ponto em que a ilusão de percepção e o sistema de agentes se encontram.

## Estilo: biblioteca

- **Paleta:** pisos em carvalho, fundo de pergaminho no tema claro e madeira escura no tema escuro.
- **Estantes baixas:** livros em pé nas bordas externas dos degraus e dos patamares (e na frente dos patamares de canto). O padrão e a cor de cada livro dependem só do índice do bloco, então o bloco virtual 36 equivale ao 0 e a emenda continua invisível.
- **Monges:** feitos de primitivas (hábito em dois cilindros, cordão, capuz, rosto e mãos), virados para o sentido da caminhada. Quem sobe usa hábito escuro e quem desce usa hábito claro, como os dois grupos da litografia de Escher.

## O fundo: outras realidades

Ao longe, em névoa, aparecem silhuetas de outras estruturas impossíveis, como se fossem outras realidades onde a mesma ilusão acontece:

- **Anéis de Penrose com outras proporções** (8/4, 9/3, 14/6 e 7/5 degraus por lance). Cada um recebe a razão passo/subida `s = 2(n1+n3)h / (√6 (n1−n3))`, que faz o seu deslocamento ficar paralelo à mesma visão ideal.
- **Triângulos de Penrose**, feitos de três barras (x, y, z) cujo fim fica deslocado em `(L, L, √6·L)`, o mesmo princípio da escada.
- **Uma torre**, com o anel principal empilhado duas vezes.

Todas fecham no mesmo ponto de vista e **se desfazem juntas** quando a câmera sai dele. Elas ficam em posições de tela fixadas no ponto ideal e em profundidades diferentes, então ao girar aparece paralaxe. A névoa é um uniform do shader (`uFog` e `uFogCol`): quanto mais longe, mais a cor se aproxima da cor do fundo, e a estrutura interna vira só um traço de tom. Em perspectiva, o afastamento também as diminui.

## Versão 2: o que mudou

A versão 2 implementa as quatro "ideias para continuar" da versão 1 e faz uma limpeza.

- **Sombras de contato:** as lombadas dos livros ficam mais escuras embaixo, e uma faixa escura no piso acompanha cada estante, com degradê que some em direção ao centro. É geometria com cor de vértice, sem sombra projetada.
- **Luminárias:** uma a cada quatro blocos, no lugar de um livro da estante externa, e uma em cada patamar. A cabeça da luminária brilha por ter cor de vértice maior que 1 (o shader multiplica a cor, então o valor passa de 1 e satura), e uma poça de luz (leque de triângulos com brilho no centro) ilumina o piso.
- **Estantes na borda interna:** elas já existiam nos degraus desde a v1. Nos patamares a borda interna fica aberta de propósito, porque é por ali que o lance seguinte sai.
- **Livro dourado e regra de leitura:** seis blocos (`LEIT`) têm um livro dourado, mais alto, com uma lâmpada de leitura em cima e uma poça de luz dourada no piso. Com o slider **Leitura** acima de zero, um monge que **entra** em um desses blocos decide uma vez se para. Se parar, vai até o ponto diante do livro, no lado externo, lê por 3 a 8 s com um livro aberto nas mãos e depois fica 20 s sem poder parar de novo. No máximo dois monges leem em cada livro, lado a lado. Quem vem atrás desacelera e se acumula, o que gera engarrafamentos emergentes. Nenhuma regra fala de fila. Há também uma repulsão de contato e todo mundo para diante de quem está parado, em qualquer sentido, para ninguém atravessar ninguém.
- **Métricas novas:** *retidos* (monges com menos de 35% da velocidade preferida) e *lendo*.
- **Gráfico no canto da tela:** uma amostra por segundo (as últimas 180), com a segregação e a porcentagem de retidos. Faixas coloridas atrás das linhas mostram quando o feromônio (verde), o viés à direita (âmbar) e a leitura (roxo) estavam ligados, então dá para ler o efeito de cada um direto no gráfico.
- **Exportar CSV (`E`):** baixa o mesmo histórico, para fazer o gráfico final no trabalho.
- **Monges mais naturais:** o giro nas quinas é suave, em vez de brusco.
- **Shader limpo:** removi a função de hachura e os uniforms que sobraram da primeira versão.

### Roteiro de experimento (para o trabalho)

1. Deixe tudo em zero por cerca de 60 s e observe a segregação de base (o "ruído" do sistema).
2. Suba o **Feromônio** para o máximo por 60 s. A segregação sobe sozinha?
3. Zere o feromônio e ligue o **Viés à direita** por 60 s, para comparar com uma regra explícita.
4. Zere tudo e suba a **Leitura**. Observe *retidos* e *lendo*: filas atrás de cada livro dourado?
5. Aperte `E` e leve o CSV para a análise.

## Evolução: uma ideia por vez

A partir da versão 2, cada ideia é implementada isoladamente e, ao fim, uma nova ideia entra na lista "Ideias para continuar".

### Ideia 1: contágio da leitura (v2.1)

- **Regra:** quando um monge entra no bloco de um livro dourado, a chance de parar é `leitura × 0,7 × (1 + 2 × contágio × min(leitores à vista, 3) / 3)`. Com o contágio no máximo e três leitores à vista, a chance triplica. Um leitor "à vista" é quem está lendo parado a até 105 unidades no caminho. No modo `T` (vizinhança pela tela), só conta quem está perto na projeção 2D.
- **Por que pode gerar uma transição de fase:** cada livro aceita no máximo dois leitores. Com contágio fraco, os leitores são raros e a circulação flui. Com contágio forte, um leitor atrai outros, os livros enchem e quem está atrás fica retido. Em algum valor intermediário a biblioteca passa de fluida a travada.
- **Como observar:** coloque a **Leitura** em cerca de 30% e compare 60 s com **Contágio** em 0 e 60 s com **Contágio** em 100%. No gráfico, as faixas roxa (leitura) e rosa (contágio) marcam os trechos, e a curva de retidos mostra a diferença. O CSV agora tem a coluna `contagio`.
- **Pergunta aberta:** existe um valor de contágio em que o sistema salta de fluido para travado, ou a passagem é gradual? Responder isso é a próxima ideia da fila (o diagrama de fases).

## Versão 3: emergência e agentes, imagem e som

A versão 3 implementa todas as ideias dos tópicos **Emergência e agentes** e **Imagem e som** da lista anterior.

### Emergência e agentes

- **Desgaste dos livros (slider Desgaste):** cada leitura concluída soma `desgaste × 0,15` ao uso do livro dourado. A lombada escurece de dourado para marrom e a lâmpada de leitura e a poça de luz enfraquecem junto. Com uso 1, o livro "se esgota": vira um livro comum escuro e mais baixo (a marca fica, e escurece a cada novo esgotamento no mesmo bloco) e o livro dourado renasce em outro bloco, de preferência um menos gasto e nunca vizinho de outro livro dourado. O ponto de parada migra e o engarrafamento anda junto. Os livros que podem virar dourados (`CAND`: degraus sem luminária, fora do primeiro degrau, que é a costura) são desenhados à parte, fora da fita, para que a troca não exija reconstruir a geometria. A métrica *livros gastos* conta os esgotamentos.
- **Histerese (tecla `H`):** se a Leitura estiver em zero, ela vai para 35%. O contágio sobe de 0 a 100% em 150 s de simulação e desce de volta no mesmo tempo, com a simulação acelerada três vezes. Um painel no canto direito desenha retidos × contágio, com a subida em vermelho e a descida em verde. Ao fim, o painel diz em que contágio a biblioteca trava na subida (retidos ≥ 25%), em que contágio destrava na descida e a área entre os dois ramos. Área perto de zero quer dizer transição reversível; área grande quer dizer que o sistema tem memória. Mexer no slider de contágio interrompe a varredura. `E` também baixa `histerese.csv`.
- **Detecção automática de faixas:** em cada lance, as posições laterais dos monges passam por um k-means 1D com k de 1 a 4. Para não ver faixas onde não existem, a silhueta de cada k é comparada com o percentil 95 da silhueta de multidões uniformes do mesmo tamanho (uma referência do acaso, calculada uma vez por tamanho). Vence o k que mais supera o acaso; se nenhum supera, é uma faixa só. O painel mostra o número de faixas (mediana dos lances) e a *pureza*: a fração de monges que estão numa faixa dominada pelo próprio sentido. A pureza aparece no gráfico como linha tracejada. Com `K`, as faixas aparecem no piso, escuras quando dominadas por quem sobe e claras quando por quem desce. Em testes com posições sintéticas, o detector acerta "uma faixa" em cerca de 85 a 95% das multidões uniformes e acerta duas ou três faixas bem separadas a partir de 10 monges por lance.
- **Migração entre realidades (slider Migração):** quando um monge cruza a emenda, ele pode atravessar para um dos anéis do fundo (8/4, 9/3, 14/6, 7/5 ou a torre). Lá caminha sozinho, pequeno e enevoado, por uma ou duas voltas, e volta pela emenda da biblioteca. Um anel de luz marca a passagem. Cada anel do fundo agora tem o seu próprio caminho (`caminho()`), calculado com a sua razão passo/subida. Os migrantes saem das métricas enquanto estão fora, e o painel mostra quantos estão *em outras realidades*. A ilusão passa a ter consequência: quem migra deixa de ocupar a fila.

### Imagem e som

- **Sombras projetadas de verdade (tecla `S`):** um `createFramebuffer` de 2048 × 2048 recebe um passo de profundidade vista da luz (shader próprio `VERT_P`/`FRAG_P`, profundidade empacotada em RGB). No passo principal, o shader compara a profundidade e faz PCF 3 × 3 para bordas macias. Monges, livros, luminárias e os próprios degraus projetam sombra. Duas decisões protegem a ilusão: a sombra só escurece faces voltadas para cima (pisos e topos), porque as laterais precisam manter o tom fixo por orientação; e só valem sombras de oclusores até 70 unidades acima, então o último patamar, 32 degraus acima do primeiro, não projeta nada na costura. A luz é direcional e gira com o dia (sol de dia, lua fraca à noite). Ela substitui as faixas de sombra de contato da v2.
- **Luz que responde ao fluxo e dia e noite (tecla `N`):** as luminárias saíram da fita e são desenhadas à parte. Cada uma tem um brilho que sobe rápido quando há monges no seu bloco ou nos vizinhos e cai devagar. A poça de luz cresce com o brilho. O dia dura 160 s: o fundo, as silhuetas das outras realidades, a cor dos monges e a luz geral (`uLuz`) escurecem à noite, e as luminárias passam a carregar a luz. O tema da página (claro ou escuro) acompanha. As poças de luz usam um modo do shader em que o brilho é somado ao piso, então a borda delas some em qualquer hora.
- **Som:** sintetizado com Web Audio, sem arquivos. Passos (ruído curto filtrado, um por passada, com posição estéreo pela tela e limite de cerca de 22 por segundo), murmúrio (ruído por três formantes que mudam ao acaso, como vozes baixas), páginas virando (quando um monge começa a ler e a cada poucos segundos de leitura), um coro grave que cresce com os leitores e um sino quando um livro se esgota ou um monge atravessa de realidade. Tudo passa por uma reverberação de nave de pedra. O volume dos passos segue o **fluxo** e o do murmúrio segue a **fila** (retidos + lendo). Usei Web Audio direto em vez de p5.sound porque o p5.sound para o p5 2.x é outra biblioteca, ainda em mudança, e o projeto não precisa de nada além de osciladores, filtros e ruído.
- **Passada:** os monges balançam levemente a cada passo, na mesma fase usada pelo som.

### Correção

- **`uTint` renomeado para `uMatiz`:** o p5 2.0 usa um uniform chamado `uTint` para `tint()` e escreve (255, 255, 255) nele a cada desenho. No modo revelação, isso deixava os lances brancos em vez de coloridos.

### Roteiro de experimento (v3)

1. **Desgaste:** Leitura em 40%, Desgaste em 100%. Observe o livro escurecer e o engarrafamento mudar de lugar quando ele se esgota. No gráfico, a curva de retidos deixa de ser estacionária.
2. **Histerese:** Leitura em 30 a 40%, aperte `H` e espere a volta completa (cerca de 100 s reais). Compare o ponto de travar e o de destravar.
3. **Faixas:** com `K` ligado, compare tudo em zero (1 faixa, pureza perto de 50%) com o Viés à direita e com o Feromônio. A pureza separa "faixas que existem" de "faixas organizadas por sentido".
4. **Migração:** com a Leitura alta, suba a Migração. Os retidos caem? A fuga para outras realidades alivia a fila?

## Conceitos da disciplina usados

| Conceito | Onde aparece |
|---|---|
| Projeção ortogonal e perspectiva | A própria ilusão, e sua quebra com `P` |
| Câmera (`camera`) e órbita | Controle do ponto de vista, com limites e encaixe |
| Geometria customizada (`p5.Geometry`) | A fita de cada lance e as estantes |
| Normais | Base do tom por face no shader |
| Transformações e hierarquia (`push`/`pop`, `translate`, `rotate`, `scale`) | Conversão Z para cima, monges, marcas de feromônio |
| Shader (GLSL) | Tom por face, degradê de piso, cores de livros e de lances |
| Atributos de vértice | Normais e cor de vértice no shader |
| Buffer de profundidade | Faz a peça mais próxima cobrir a mais distante, base da costura |
| Animação e easing | Encaixe da câmera, passos dos monges, giro suave nas quinas |
| Visualização de dados | Gráfico 2D (canvas) com o histórico das métricas e exportação em CSV |
| Experimento computacional | Varredura de parâmetros em lote e mapa de calor (diagrama de fases) |
| Agentes e emergência | Contrafluxo, faixas, estigmergia, vizinhança pela tela, desgaste, histerese e migração |
| Framebuffer e passos de renderização | Mapa de sombras (`createFramebuffer`, passo de profundidade e PCF) |
| Agrupamento (k-means) | Detecção de faixas comparada com uma referência do acaso |
| Som procedural | Web Audio: ruído filtrado, osciladores, envelope, panorâmica e reverberação |

Observação: as luzes do p5 (`directionalLight` etc.) **não** são usadas, nem na v3: a luz das sombras e das luminárias também é calculada no shader próprio. O tom das faces é calculado no shader, de forma fixa por orientação, porque a ilusão exige que faces iguais tenham o mesmo tom em qualquer posição.

## Decisões e o que foi descartado

- **Terraços planos:** uma versão trazia terraços planos nos lances longos para fechar a conta. Eles quebravam a leitura de uma escada contínua, então foram trocados por lances só de degraus, com degraus mais rasos.
- **Hachura de gravura:** a primeira versão desenhava hachura nas laterais, como uma gravura. O olho a lia como textura de material e perdia o volume, então foi trocada por tons chapados.
- **Caixas por degrau:** foram trocadas pela fita contínua, pela razão já descrita.
- **Contorno por aresta:** foi removido, porque criava linhas de tijolo nas laterais.
- **Identificador de geometria único:** o p5 guarda os buffers das malhas por `gid`. Quando a escada principal e os anéis de fundo dividiam os mesmos nomes, a escada deixava de aparecer, sem nenhum erro. Hoje cada malha recebe um `gid` próprio (contador `gidN`).

## Ideias para continuar

**Emergência e agentes**
- ~~Desgaste dos livros~~, ~~histerese~~, ~~detecção automática de faixas~~ e ~~migração entre realidades~~: feitos na v3.
- **Leitura coletiva (nova):** quando dois monges leem o mesmo livro, os dois ficam até o mais lento terminar, e o livro se gasta mais devagar quando lido em par. Isso cria uma recompensa por ler junto, o oposto da fila, e pode fazer surgir "salas de leitura" que se mantêm sozinhas.
- **Memória dos migrantes (nova):** quem voltou de outra realidade lembra qual era o livro dourado na hora em que saiu e vai até ele, mesmo que ele já tenha migrado. A informação velha cria fluxos para lugares vazios.

**Percepção e ilusão**
- **Visualizar o deslocamento `D`:** no modo revelação, desenhar a seta de `D` e mostrar a conta na tela, com as contas `s/h` e a elevação.
- **Construtor de realidades:** sliders de `n1` e `n3` que recalculam `s`, a elevação ideal e reconstroem o anel, com o aviso de quando a conta não fecha.
- **Troca de realidade:** clicar em uma estrutura do fundo para trazê-la ao centro, com a câmera recalculando o ponto ideal dela.
- **Cores por profundidade:** no modo revelação, colorir pelo z-buffer real, para mostrar a distância que a ilusão esconde.

**Imagem e som**
- ~~Sombras projetadas~~, ~~luz que responde ao fluxo e dia e noite~~ e ~~som~~: feitos na v3.
- **Sombras das luminárias (nova):** hoje só a luz principal (sol ou lua) projeta sombra. Com um mapa de sombras por luminária próxima, à noite cada monge teria várias sombras curtas ao seu redor.
- **Som espacial pela ilusão (nova):** o som da emenda vem do lugar certo na tela, mas o eco poderia vir da distância real (32 degraus acima), denunciando a ilusão pelo ouvido quando a câmera está no ponto ideal.

**Ferramentas e entrega**
- **Exportar a escada em STL ou OBJ** para impressão 3D, com `saveStl`, ligando o projeto a outro conteúdo da disciplina.
- **Modo galeria:** gravar um loop de alguns segundos como GIF ou vídeo para a apresentação.
- **Acessibilidade:** modo sem movimento, descrição em texto do que acontece e controles por teclado em todos os sliders.

## Referências

- L. S. Penrose e R. Penrose, "Impossible objects: a special type of visual illusion", *British Journal of Psychology*, 1958.
- M. C. Escher, *Ascendente e Descendente* (litografia), 1960.
- P.-P. Grassé, sobre estigmergia (1959).
- D. Helbing e P. Molnár, modelo de forças sociais para o movimento de pedestres, 1995.
- Documentação do p5.js 2.0 (`p5.Geometry`, shaders, `camera`, `ortho`).
