---
title: Ateliê de Cobogós
tags: [AI, Claude, projeto final, p5.js, WebGL, 3D, shader, cobogó, arquitetura moderna, brutalismo, urban jungle, Nordeste, Athos Bulcão, editor vetorial, Bézier, simetria, trama, malha estanque, earcut, STL, impressão 3D, PLA translúcido, luminária, paramétrico, design de produto]
collection: projeto final/Ian Coelho/3
---

# Ateliê de Cobogós

Um ateliê para **desenhar o próprio cobogó** e transformá-lo numa luminária que pode ser impressa em 3D. A pessoa desenha os vazados de um módulo, ou parte de um cobogó histórico da arquitetura do Nordeste, curva os lados, escolhe a simetria e a trama, e pode combinar até quatro módulos diferentes, como Athos Bulcão. O desenho vira na hora uma luminária acesa numa casa brutalista cheia de plantas, que tem uma parede feita do mesmo cobogó: à noite, a luz da luminária passa pelos vazados, que têm a profundidade de um cobogó de barro, ou atravessa a parede de PLA translúcido; de dia, o sol atravessa a parede de cobogó e desenha o mesmo padrão no piso, no sofá e nas plantas. O ateliê confere se a peça pode ser impressa, garante que a malha é estanque, guarda o desenho inteiro no endereço da página e baixa o **STL**, pronto para o fatiador.

Feito com p5.js 2 no modo `WEBGL`. Esta é a **terceira e última etapa** do projeto final. O mesmo ateliê também funciona na **loja da BRALMA**, onde a peça desenhada pode ser encomendada.

## Como usar

1. Em **O cobogó**, escolha um desenho pronto, comece de um cobogó do **Acervo do Nordeste** ou use **✎ Meu desenho**.
2. No editor:
   - Clique fora dos vazados para começar um vazado novo; clique no primeiro ponto (ou dê dois cliques) para fechá-lo.
   - Clique num vazado para editá-lo: os **pontos brancos** movem os cantos, e os **azuis** curvam os lados. Dois cliques num ponto apagam o canto ou endireitam o lado.
   - **Simetria** (×2, ×4, ×8, espelho), **Grade**, **Desfazer**, **Apagar vazado** e **Limpar**.
3. Em **Trama dos módulos**, escolha como o módulo se repete. Com **Quatro módulos em 2 × 2**, as abas **A B C D** escolhem qual módulo está sendo desenhado. A miniatura ao lado mostra a trama.
4. Em **A peça**: formato, tamanho, profundidade da parede, material (opaco ou PLA branco leitoso), uso (mesa ou pendente), cor e acabamento.
5. **Arraste a sala** para girar a câmera e use a roda do mouse para aproximar. **Ver de dia / à noite**: de dia, o sol atravessa a parede de cobogó da casa, que tem o mesmo desenho da luminária. **Surpreenda-me**, **Salvar imagem** (ou tecla **S**).
6. Confira a seção **Impressão** do resumo e baixe o STL. **Copiar link** manda a luminária para alguém: quem abre o link vê o mesmo desenho.

## A ideia original e o que foi realizado

A ideia, escrita na primeira entrega, era fechar num lugar só o ciclo de um objeto de design: **desenhar** o cobogó, **ver** como a peça se comporta com a luz e **fabricar**. A Luminária Cobogó (artefato 10) já mostrava a luz de desenhos prontos. O projeto final queria que a pessoa criasse o cobogó.

### O que foi prometido ao longo das três entregas

| Prometido | Onde | Situação |
|---|---|---|
| Editor de cobogó com simetria | etapa 1 | ✓ Feito na etapa 1 |
| Exportar STL | etapa 1 | ✓ Feito na etapa 1, e na etapa 3 ficou **estanque** |
| Curvas no editor (Bézier) | roteiro da etapa 1 | ✓ Antecipado para a etapa 1 |
| Checagem de impressão (pontes e tetos) | roteiro da etapa 1 | ✓ Etapa 2 |
| Malha estanque, sem junções em "T" | roteiros das etapas 1 e 2 | ✓ Etapa 3, verificada por código em toda peça |
| Vários módulos na trama (como Athos Bulcão) | roteiro da etapa 2 | ✓ Etapa 3: até quatro módulos, e a FIEP com quatro módulos de verdade |
| PLA translúcido | roteiro da etapa 2 | ✓ Etapa 3, calibrado com as medidas de Wang e Zhou (2023) |
| Link compartilhável (galeria) | roteiros das etapas 1 e 2 | ✓ Etapa 3: o desenho inteiro vai no endereço. Uma galeria com vários desenhos salvos não foi feita |
| Do ateliê para a loja | roteiros das etapas 1 e 2 | ✓ Etapa 3: o ateliê está na página da luminária, e o servidor recalcula o preço do desenho |
| Imprimir uma luminária e comparar com a simulação | roteiro da etapa 2 | ✗ **Não feito.** Nenhuma peça foi impressa até esta entrega |
| Unir vazados que se tocam (união booleana) | roteiro da etapa 1 | ✗ Não feito: o editor avisa, mas não une |
| Composição: várias luminárias na sala | roteiro da etapa 1 | ✗ Não feito |
| Luz animada (dimmer, temperatura de cor, vela) | roteiro da etapa 1 | ✗ Não feito |
| Inserir cantos no meio de um lado; mover o vazado inteiro | roteiro da etapa 2 | ✗ Não feito |

### Análise

**O ciclo foi fechado nas três pontas, com uma ressalva importante na última.** Desenhar ficou mais rico do que o planejado: além do editor vetorial com curvas e simetria, há o acervo de cobogós históricos e a trama de até quatro módulos, que nasceram da leitura de Araújo e Engler (2025) e não estavam na ideia original. Ver a luz também foi além: a parede ganhou a profundidade do cobogó de barro (cada vazado é um túnel, e a sombra muda com o ângulo do raio) e um material translúcido, e a sala virou uma casa com uma parede do mesmo cobogó, por onde o sol desenha de dia o padrão que a luminária desenha à noite. Fabricar é a ponta mais forte do ponto de vista técnico e a mais fraca do ponto de vista da prova: o STL é estanque, com volume e orientação conferidos por código, a checagem avisa pontes finas e tetos que precisariam de suporte, e o ateliê chegou à loja. Mas **nenhuma luminária foi impressa**. A simulação da luz, a transmitância e as estimativas de massa e tempo continuam sem comparação com uma peça real. Esse é o principal limite do trabalho.

**O que ficou de fora** é o que menos servia ao ciclo: compor várias luminárias e animar a luz ampliariam a cena, mas não mudam a peça. A união booleana de vazados e a edição fina de cantos melhorariam o editor. Preferi gastar a última etapa em garantir que o que existe funciona: a malha estanque e uma bateria de testes encontraram sete bugs reais (descritos abaixo), um deles sério, que fazia peças grandes não aparecerem.

**O que mudou no caminho.** A etapa 2 trocou o rumo planejado (curvas e galeria) pelas leituras: o artigo sobre cobogós do Nordeste trouxe o acervo, a trama e a ideia de cheios e vazios, e o artigo sobre PLA trouxe a checagem e o material translúcido. O projeto ficou mais ligado à arquitetura brasileira e ao processo real de fabricação da oficina da BRALMA do que a primeira ideia, que era sobretudo um editor.

## Como funciona

### Arquitetura

O código é dividido em duas camadas, carregadas pelo `index.html` nesta ordem:

| Arquivo | O que faz | Usa p5? |
|---|---|---|
| `desenhos.js` | geometria 2D: desenhos prontos, curvas, simetria, testes de polígonos, distâncias, tetos, taxa de vazado | não |
| `acervo.js` | os seis cobogós do Nordeste redesenhados | não |
| `peca.js` | a luminária: opções, medidas, trama, preço, checagem de impressão, transmitância | não |
| `malha.js` | a malha estanque (tela e STL), a verificação e o arquivo STL | não |
| `link.js` | o desenho no endereço da página, com validação | não |
| `sala.js` | a casa (concreto, grelha, móveis, plantas, jardim, parede de cobogó) e o shader da luz | sim |
| `editor.js` | o editor de cobogó (desenha num canvas 2D) | sim, para os elementos |
| `painel.js` | o painel, o resumo e a ficha de impressão | sim |
| `sketch.js` | estado, montagem, desenho, link e STL | sim |

O `index.html` carrega os arquivos nessa ordem. O editor do p5.js, porém, usa o `index.html` dele, que só carrega o `sketch.js`. Por isso o `setup` é assíncrono (o p5 2 permite) e, antes de começar, confere cada arquivo e carrega sozinho o que faltar, inclusive o earcut. Se algum arquivo não estiver no projeto, a página diz quais faltam, em vez de quebrar.

Os cinco arquivos do modelo não usam nenhuma função do p5, só `Math`, e cada um fica num espaço de nomes próprio (`Desenhos`, `Acervo`, `Peca`, `Malha`, `Link`), para não colidir com os nomes globais do p5. Isso teve duas consequências práticas: os mesmos arquivos rodam no servidor da loja, para recalcular o preço de um desenho, e eles não correm o risco de passar ao p5 valores que a validação dele recusa (veja os testes).

### A malha estanque

Até a etapa 2, cada face era triangulada pelo p5 de uma vez (`beginContour()`), o que deixava junções em "T". Agora a malha é própria:

- Cada face é triangulada **casa por casa**. Cada casa da trama é um retângulo com os seus vazados, triangulado pelo **earcut** (Mapbox), que só usa os vértices dados. As faixas de cima e de baixo da face têm vértices exatamente nos cantos das casas. Assim, toda aresta é dividida igual dos dois lados.
- Os vazados ficam na mesma altura nas faces de fora e de dentro; as paredes de cada túnel ligam um contorno ao outro. Base (ou tampo), parede do furo do bocal e borda da ponta aberta fecham o sólido.
- **Dois detalhes que custaram bugs:** quando dois vazados têm lados na mesma reta (os quadradinhos de Olinda), o earcut gera triângulos de área zero sobrepostos. A solução foi deslocar cada canto por 0,1 micrômetro, de forma determinística, para desfazer o alinhamento exato, e manter os triângulos de área zero que costuram as arestas, decidindo a orientação pelo polígono inteiro.
- **Verificação:** toda aresta orientada A→B precisa de exatamente uma B→A. O painel mostra o resultado em cada peça ("✓ Malha estanque: 49.696 triângulos, toda aresta com par").
- O STL sai em milímetros, com z para cima e a placa na mesa da impressora. A luminária pendente sai de cabeça para baixo. As trocas de eixo são rotações, então a ordem dos vértices continua valendo.
- Na tela, os triângulos viram um `p5.Geometry` montado diretamente. `buildGeometry()` era 20 vezes mais lento e, numa peça grande, estourava a pilha do navegador dentro do p5.

### A casa

A sala foi inspirada em interiores brutalistas e modernistas com *urban jungle*: teto de concreto em grelha (caixotões), parede de concreto com marcas de fôrma, piso de tábuas, aparador de madeira de meados do século, prateleira com livros, sofá de veludo verde com manta xadrez, tapete de juta e plantas (costela-de-adão, ave-do-paraíso, jiboias pendentes).

A parede da esquerda é uma **parede de cobogó com o mesmo desenho e a mesma trama da luminária**, em escala de arquitetura: módulos de 24 cm e 7 cm de espessura. É a mesma representação repetida em duas escalas, a do objeto e a da casa. Atrás dela, um jardim visto pelos vazados. A parede é refeita sempre que o desenho muda (com o editor, o acervo ou a trama), mas não durante um arraste no editor. Como toda trama se repete a cada 2 × 2 casas, um bloco de 2 × 2 módulos é triangulado uma vez e copiado pela parede: triangular as 120 casas uma a uma levava mais de um segundo.

Tudo é geometria própria, com cor por vértice, montada direto num `p5.Geometry` (cerca de 13 mil triângulos na casa e até 100 mil na parede). As plantas são geradas com sorteio de semente fixa, então a casa sai sempre igual.

### A luz

- **Duas luzes desenham o mesmo cobogó.** À noite, a luminária. De dia, o **sol**: para cada ponto da sala, o shader traça o raio até o sol, cruza as duas faces da parede de cobogó e consulta uma máscara de 2 × 2 módulos (que cobre todas as tramas). O raio só passa se as duas faces estiverem num furo, como no túnel da luminária. À noite, um luar fraco entra pelo mesmo caminho. O jardim lá fora é marcado na cor do vértice (alfa 0,5) e o shader o trata como paisagem.
- O p5 não projeta sombras. A sala usa um **shader próprio**: para cada ponto, ele traça o raio da lâmpada, descobre por qual face o raio sai e consulta uma **máscara** do desenho. Com a parede grossa, o raio precisa atravessar o furo **nas duas faces**, como num túnel: os vazados na altura da lâmpada deixam passar manchas inteiras, e os mais altos e mais baixos, só uma fresta.
- **PLA translúcido.** Wang e Zhou (2023) mediram a transmitância do PLA branco leitoso: 65–73% com 0,8 mm, 50–65% com 1,6 mm e 30–45% com 2,4 mm. Um ajuste exponencial (lei de Beer–Lambert) aos pontos médios dá `T(e) = 0,975 · e^(−0,381·e)`, com `e` em mm. Com a casca fina de 1,6 mm, a parede deixa passar cerca de 53%; com 10 mm, só 2%. No shader, essa fração chega à sala como luz difusa (o PLA leitoso espalha cerca de 60% da luz), e o corpo da peça brilha com essa mesma fração.

### Trama, cheios e vazios, impressão

- **Trama:** repetir, xadrez girado 90° (o módulo em H da UFCG), espelho alternado, giro em 2 × 2, ou **quatro módulos em 2 × 2** (a articulação de Athos Bulcão na FIEP).
- **Taxa de vazado:** a fração do módulo que é furo, a "relação dos cheios e vazios" de Armando de Holanda. Abaixo de 15% o cobogó é fechado; acima de 35%, aberto.
- **Checagem de impressão**, a partir do tamanho real do módulo: a **ponte mais fina** (com bico de 0,4 mm, menos de 0,8 mm não sai e até 1,2 mm fica frágil) e o **maior teto de vazado** (os trechos do contorno com material em cima e menos de 45° de inclinação, que a impressora faz no ar). A trama conta, porque um módulo girado tem tetos diferentes.
- **Massa e preço:** área e volume viram gramas de PLA, horas de impressão e preço, com custos de uma oficina real (parte deles ainda é estimativa). O volume estimado foi conferido com o volume da malha: 876,3 cm³ contra 876,4 cm³ numa luminária M de parede grossa.

### O link

O estado (opções e até quatro módulos, com curvas e simetria) vira um JSON compacto, com números arredondados, em base64url no `#d=` do endereço. Na volta, nada é aceito sem validação: chaves desconhecidas são ignoradas, números ficam entre limites, e as listas têm tamanho máximo.

### Na loja da BRALMA

O ateliê está na página da Luminária Cobogó do site da BRALMA (`/loja/luminaria-cobogo/`), embutido num iframe, com `?loja=1`. Nesse modo, ele esconde o botão de baixar o STL, já que a BRALMA vende a peça impressa, e avisa a página a cada mudança (`postMessage`). A página monta o pedido. O servidor recebe o desenho, valida com `link.js` e recalcula o preço com `peca.js`, os mesmos arquivos do ateliê. O pedido guarda o desenho, para a produção refazer exatamente a mesma peça.

## Testes

Todos os testes no navegador usaram a versão completa do p5 (`p5.js`), que mostra as mensagens do *Friendly Error System* no console.

- **Malha, no Node, sem navegador:** 64 casos fixos (todos os desenhos prontos, de mesa e pendentes; os seis cobogós do acervo; todos os formatos, tamanhos e paredes) e 150 desenhos aleatórios: todas as malhas estanques. No STL de três peças: volume positivo (normais para fora), igual ao estimado, e toda normal concordando com a ordem dos vértices (fora triângulos microscópicos, de menos de 0,005 mm², em que o float de 32 bits do STL não basta para recalcular a direção).
- **Link, no Node:** ida e volta idêntica com os quatro módulos da FIEP; lixo e valores fora dos limites recusados ou corrigidos.
- **No navegador, 102 rodadas aleatórias:** combinações sorteadas de todas as opções, um cobogó do acervo a cada três rodadas, troca de módulo na trama de quatro, cinco ações aleatórias no editor por rodada (cliques, arrastes de cantos e curvas, fechar, desfazer, apagar, simetria) e módulos esvaziados de vez em quando. Em cada rodada: malha estanque sempre que não há vazados cruzados, a geometria desenhada igual à malha, o link de ida e volta idêntico e o STL do tamanho certo. Resultado: nenhuma falha, nenhum erro em evento e o console vazio.
- **Armadilha nas funções do p5:** durante essas 102 rodadas, 24 funções do p5 (`min`, `max`, `constrain`, `round`, `random`, `fill`, `vertex`, `normal`, `translate`, `cylinder`, `sphere`, as luzes, `camera`, `perspective`, `background`, os materiais, `createGraphics` e outras) foram substituídas por versões que registram qualquer chamada com argumentos demais ou com valores não finitos. A substituição usa `Object.defineProperty`, porque o p5 2 protege as funções globais contra reatribuição. A armadilha foi conferida com uma chamada proposital e não registrou nenhuma violação. Foi assim que a etapa 2 achou os dois avisos que só o p5front mostrava (`min()` com três números e com `Infinity`).
- **No editor do p5.js:** ele mostrou "It seems that you may have accidentally written `Peca`", porque o `index.html` dele não carregava os outros arquivos. Com o carregamento automático, uma página igual à do editor (só o p5 e o `sketch.js`) abre o ateliê completo, com o console vazio; sem os arquivos no projeto, aparece a lista do que falta. A bateria de 102 rodadas foi repetida depois da mudança, sem falhas.
- **Link de verdade:** o endereço copiado, aberto numa aba nova, reabre exatamente o mesmo estado, com ficha e menus.
- **Na loja:** a página recebe o estado do ateliê, guarda o desenho no endereço, soma o frete e, ao recarregar, reabre o mesmo desenho; a função de pedido, testada com o Mercado Pago e o banco simulados, cobra o preço recalculado (e ignora o que o navegador manda), guarda o desenho e recusa desenhos inválidos.
- **Tempo:** a montagem durante um arraste leva de 40 a 180 ms, conforme o tamanho da peça. Trocar a cor leva cerca de 0,2 s; quando o desenho muda e a parede da casa é refeita, até 0,65 s (antes do bloco 2 × 2 copiado, 1,6 s). A verificação da malha roda logo depois de desenhar, para não travar a interface.
- **A casa nas 102 rodadas:** a parede de cobogó sempre presente e com uma cor por vértice; o sol testado de dia e de noite em rodadas alternadas.
- **Celular** (375 px): sem rolagem lateral; o painel fica embaixo, e a câmera sobe a luminária para ela não ficar escondida.

### Bugs que os testes encontraram nesta etapa

1. **Peças grandes não apareciam.** Numa luminária cilíndrica G de escala fina, `buildGeometry()` estourava a pilha do navegador dentro do p5. A proteção da etapa 2 mantinha a peça anterior na tela e só registrava um aviso, então o problema passava despercebido. Agora a geometria é montada diretamente.
2. **Malha "não estanque" por causa do zero negativo:** `toFixed()` escreve `-0.0000` para um zero negativo, e o mesmo canto virava dois vértices na verificação.
3. **Triângulos de área zero** sobrepostos entre vazados alinhados (veja a malha estanque).
4. **O botão de recolher o painel não escondia o editor**, porque o estilo direto no elemento vencia a regra do CSS (vinha da etapa 2).
5. **O sol não passava pela parede:** o p5 não percebia o redesenho de uma máscara que ele já tinha enviado ao shader, e a parede ficava sem furos para o sol. Para achar, troquei a máscara da parede pela da luminária num teste: com ela o sol passava, então a conta estava certa e o problema era a textura. Agora a máscara é recriada a cada desenho novo.
6. **No editor do p5.js, `Peca` não existia:** o editor carrega só o `sketch.js` (veja a arquitetura).
7. **Na loja, um conflito de nomes** na função de pedido (uma constante nova sombreava uma função antiga) foi pego pelo teste antes de ir para o ar.

## Limitações conhecidas

- **Nenhuma peça foi impressa.** A luz, a transmitância, a massa e o tempo de impressão são simulações e estimativas sem validação física.
- A transmitância de 3,5, 6 e 10 mm é extrapolada a partir de medidas de 0,8 a 2,4 mm, e o artigo mediu corpos de prova planos com 100% de preenchimento.
- O shader trata a luz como um ponto e não calcula reflexos entre as superfícies da sala; o brilho do interior e a luz rebatida são aproximações. Os móveis e as plantas não fazem sombra uns nos outros (só o aparador faz sombra da luminária), e o sol só entra pela parede de cobogó.
- A casa é estilizada, com geometria simples e sombreamento plano: é um cenário para ler a luz, não uma maquete realista.
- O editor avisa, mas não une, vazados que se cruzam; com eles, a malha não fica estanque (o painel avisa).
- Dentro do p5front, o link copiado é o do executor do p5front, e não um endereço público.
- Os custos e o frete da loja ainda são em parte estimativas.

## Referências

- ARAÚJO, Adriana Castelo Branco Ponte de; ENGLER, Rita de Castro. Design e modernidade de cobogós na arquitetura do Nordeste: exemplares de um patrimônio construtivo regional. *Revista Arquitetura e Lugar*, Campina Grande, v. 3, n. 11, p. 19–35, 2025.
- WANG, Chen; ZHOU, Zhi-yi. Optical properties and lampshade design applications of PLA 3D printing materials. *BioResources*, v. 18, n. 1, p. 1545–1553, 2023. DOI: 10.15376/biores.18.1.1545-1553.
- HOLANDA, Armando de. *Roteiro para construir no Nordeste*. Recife: UFPE/MDU, 1976 (citado por Araújo e Engler).
- earcut, biblioteca de triangulação de polígonos da Mapbox (licença ISC), carregada do jsDelivr.

Feito com auxílio de AI (Claude).
