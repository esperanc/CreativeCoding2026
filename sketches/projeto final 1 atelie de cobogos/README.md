---
title: Ateliê de Cobogós
tags: [AI, Claude, projeto final, WebGL, 3D, shader, cobogó, editor vetorial, Bézier, simetria, STL, impressão 3D, luminária, paramétrico]
collection: projeto final/Ian Coelho/1
---

# Ateliê de Cobogós

Um ateliê para **desenhar o próprio cobogó** e transformá-lo numa luminária que pode ser impressa em 3D. Você desenha o vazado de um módulo, curva os lados, escolhe uma simetria, e o desenho vira na hora uma luminária acesa numa sala à noite, com a luz passando pelos furos e projetando o padrão nas paredes. Quando gostar do resultado, baixa a peça em **STL**, pronta para o fatiador da impressora.

Feito com p5.js 2 no modo `WEBGL`. É a primeira etapa do projeto final e parte da Luminária Cobogó do artefato da semana 10, que só oferecia desenhos prontos.

## A ideia

O cobogó é o bloco vazado da arquitetura brasileira, criado em Recife na década de 1920. Ele deixa passar o ar e a luz e filtra o sol, e a sombra que desenha faz parte da arquitetura. Na Luminária Cobogó, a luz passou a vir de dentro, e o cobogó desenha a sombra na sala em volta.

O projeto final dá o próximo passo: em vez de escolher entre desenhos prontos, **a pessoa cria o cobogó**. O ciclo completo de um objeto de design fica num lugar só: desenhar, ver como a peça se comporta com a luz e fabricar.

## O que esta etapa acrescenta

### 1. Editor de cobogó

No desenho **✎ Meu desenho** aparece um editor quadrado, que é um módulo do cobogó. Ele funciona como um pequeno editor vetorial:

- **Desenhar**: clique fora dos vazados para começar um vazado novo e continue clicando para marcar os cantos. Para fechar, clique no primeiro ponto (ou dê dois cliques, ou use **Fechar vazado**).
- **Selecionar**: clique dentro de um vazado. Ele fica azul e mostra os pontos de edição.
- **Mover cantos**: arraste os **pontos brancos**. Dois cliques num canto o apagam.
- **Curvar lados**: cada lado tem um **ponto azul** no meio. Arrastá-lo transforma o lado numa curva que passa por ali, para dentro (côncava) ou para fora (convexa). Dois cliques no ponto azul endireitam o lado. É assim que se desenham pétalas, gotas, folhas e estrelas de lados côncavos.
- **Apagar vazado**, **Desfazer** (com histórico de até 60 passos) e **Limpar**.
- **Simetria**: nenhuma, espelho, giro de 180° (×2), giro de 90° (×4) ou caleidoscópio (×8). Um único vazado vira uma flor, uma estrela ou um cata-vento.
- **Grade**: os pontos encaixam numa grade 12 × 12, o que ajuda a fazer formas regulares e a alinhar módulos vizinhos.
- A linha tracejada é a moldura do cobogó. O que passa dela é trazido para dentro, para a peça não perder a estrutura.
- O editor **avisa quando dois vazados se cruzam** ou quando um vazado se cruza sozinho (teste de interseção de segmentos e de ponto dentro de polígono), porque isso deixaria a malha com falhas.

Cada mudança refaz a luminária, as sombras na sala e a estimativa de material, tempo e preço. Durante um arraste, a luminária é refeita no máximo a cada 120 ms, para a interação não travar.

**Como as curvas funcionam.** Cada lado guarda dois números: o quanto o ponto da curva se desloca ao longo do lado e o quanto se afasta dele, os dois em frações do comprimento do lado. Por serem relativos, a curva acompanha o lado quando um canto é movido. Na hora de montar a peça, cada lado curvo vira uma **Bézier quadrática** cujo controle é calculado para que a curva passe exatamente pelo ponto azul (no meio da curva, `B(½) = ¼A + ½C + ¼B`, então `C = 2K − (A + B)/2`). A curva é então dividida em 10 segmentos de reta.

**Um detalhe que custou um bug:** o p5 só recorta um furo com `beginContour()` quando os pontos do furo estão no sentido contrário ao do contorno externo. Os desenhos prontos já vinham em sentido horário, mas quem desenha clica em qualquer ordem. Por isso o sketch calcula a área com sinal de cada vazado (fórmula do laço) e inverte os que estão no sentido anti-horário.

### 2. Exportar STL

O botão **Baixar STL para imprimir** converte a malha da luminária num STL binário:

- Em **milímetros**, com o **Z para cima** e a placa apoiada na mesa da impressora. A luminária pendente sai de cabeça para baixo, com o tampo na mesa.
- As trocas de eixo são rotações, não espelhamentos, para a peça não sair invertida.
- O lado de fora de cada triângulo é conferido com as normais da malha. Se a ordem dos vértices aponta para dentro, ela é invertida.

## Como funciona (herdado do artefato 10)

- **A peça** é uma única malha feita com `buildGeometry()`. Cada face do prisma é um retângulo com uma grade de vazados (`beginContour()`), levado ao lugar com `applyMatrix()`. Uma face interna dá 3,5 mm de espessura, e paredes ligam as duas faces em cada furo.
- **As sombras** vêm de um shader próprio. Para cada ponto da sala, ele traça o raio da lâmpada, descobre por qual face da luminária o raio sai e consulta uma máscara do desenho para saber se ali há furo (luz) ou cerâmica (sombra). O aparador também faz sombra.
- **Os números**: a área e o volume viram gramas de PLA, horas de impressão e um preço, com os custos de uma oficina de impressão 3D real (parte deles ainda é estimativa).

## Interação

- **Arrastar a sala**: gira a câmera. **Roda do mouse**: aproxima. **Botão direito**: desloca.
- **Ver de dia / Ver à noite**, **Surpreenda-me** e **Salvar imagem** (ou tecla **S**).
- **Baixar STL para imprimir**.
- O painel é dividido em *O cobogó* e *A peça*, e pode ser recolhido no botão **–** para ver a sala inteira.
- No celular, o painel fica embaixo, e um toque nele não gira mais a câmera.

## Testes

Testado com a versão completa do p5 (`p5.js`, não a `.min`), que mostra as mensagens do *Friendly Error System* (🌸 p5.js says) no console.

- **Mensagens do p5 que os testes revelaram e foram corrigidas:**
  - `perspective()` recebia uma proporção inválida quando a janela ainda não tinha altura (aba escondida). Esse problema vinha do artefato 10. Agora a altura usada é no mínimo 1.
  - `constrain()` e `round()` recebiam `NaN` quando chegava um evento ao editor escondido (largura zero). Agora o editor ignora esses eventos.
- **Montagem à prova de falha:** se a montagem da peça falhar no meio, o p5 2 fica "construindo uma geometria" para sempre e nada mais funciona. O sketch fecha a geometria pelo renderizador e mantém a peça anterior na tela. Testado forçando uma falha.
- **Teste automático do editor:** 100 rodadas com combinações sorteadas de formato, desenho, tamanho, escala, uso, cor, acabamento e simetria. Em cada rodada, 6 ações aleatórias no editor: cliques, arrastes de cantos e de curvas, fechar, desfazer e apagar, inclusive com o editor escondido. Resultado: nenhum erro e nenhuma mensagem do p5 no console.
- **Teste manual com o mouse:** selecionar, curvar, mover canto com a grade, endireitar, apagar canto, desenhar, apagar vazado e desfazer até o início.
- **Celular** (375 px): o painel fica embaixo, sem rolagem lateral.
- **STL** conferido para uma luminária M de mesa e uma P pendente (240 mm e 180 mm de altura, apoiadas em z = 0), e também com lados curvos.
- **Limitação conhecida:** a triangulação do p5 deixa junções em "T" nas faces (um vértice no meio da aresta do triângulo vizinho). Os fatiadores costumam consertar isso sozinhos, mas a malha ainda não é estanque. Isso é o primeiro item da próxima etapa.

## Para as próximas etapas

**Etapa 2**
- **Malha estanque**: triangular cada face módulo a módulo, sem junções em "T", para o STL abrir sem reparo em qualquer fatiador.
- **Inserir cantos** no meio de um lado e **mover o vazado inteiro** de uma vez.
- **Unir vazados que se tocam** (união booleana de polígonos) em vez de só avisar.
- **Checagem de impressão**: pontes finas demais para o bico de 0,4 mm e partes do vazado que precisariam de suporte (o topo dos furos impresso "no ar").

**Etapa 3**
- **Galeria compartilhável**: o desenho inteiro guardado no endereço da página, para mandar a luminária por link.
- **Composição**: mais de uma luminária na sala, e a luz de uma passando pelos vazados da outra.
- **Luz animada**: dimmer, temperatura de cor e uma vela que tremula.
- **Do editor para a loja**: levar o desenho criado direto para a página da Luminária Cobogó na loja da BRALMA, onde a peça pode ser encomendada.

Feito com auxílio de AI (Claude).
