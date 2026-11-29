---
title: O Livro Monstruoso dos Monstros e o Retrato Vivo (Versão Final)
tags: [AI, Gemini, animacao, narrativa, HarryPotter, curta, rigging, responsividade]
collection: projeto final/Maria Eduarda Araújo/3
---

# Projeto Final: O Livro Monstruoso e o Retrato Vivo

**Autora:** Maria Eduarda Araújo  
**DRE:** 119054059  

---

## Sobre o Curta
Este projeto é um curta-metragem animado de cerca de 1 minuto e 15 segundos inspirado no universo de *Harry Potter* e naquela abertura clássica de livros dos filmes antigos da Disney. 

A história acontece toda em sequência, como um pequeno filme:
1. **O livro dormindo:** A cena começa bem de perto, na lateral do *Livro Monstruoso dos Monstros*, que está dormindo sobre uma mesa de madeira e preso por duas fivelas.
2. **O despertar:** A câmera sobe devagar para mostrar o livro de cima. Os 8 olhos de aranha vão abrindo aos poucos, olham para os lados e, de repente, encaram diretamente quem está assistindo.
3. **A fúria:** Irritado por estar sendo observado, o livro começa a tremer de raiva, coloca a língua para fora e luta contra as fivelas até arrebentá-las com faíscas mágicas.
4. **A abertura:** Depois de se acalmar, a capa se abre e 10 páginas diferentes vão virando no ar até revelar uma fotografia mágica na página direita.
5. **O Retrato Vivo:** A câmera dá um zoom na moldura da foto, mostrando o Salão Comunal da Grifinória. Harry, Rony e Hermione entram na cena, se aproximam e dão um abraço apertado.
6. **A despedida:** Depois do abraço, Hermione dá tchau para a câmera, anda até perto da borda da foto e chama os amigos. Harry e Rony olham para ela, dão tchau para a câmera e saem correndo atrás dela para fora do quadro — exatamente como nos retratos bruxos.
7. **O fechamento:** Com a foto vazia, a câmera se afasta, as páginas viram todas de volta e o livro se fecha. Os olhos vão pesando aos poucos até ele pegar no sono de novo, as fivelas voltam a se trancar e a câmera desce para a visão lateral do começo, fechando o ciclo.

### Atalhos para testar mais rápido
* **Clique na tela ou tecla `1`:** reinicia o curta do começo.
* **Tecla `M`:** muta ou ativa o som a qualquer momento.
* **Tecla `2`:** pula para o livro abrindo.
* **Tecla `3`:** pula para o zoom na foto e o abraço do Trio.
* **Tecla `4`:** pula para a Hermione chamando os amigos e a saída deles da foto.
* **Tecla `5`:** pula para o fechamento das páginas.
* **Tecla `6`:** pula para o finalzinho (olhos pegando no sono, fivelas trancando e câmera voltando).

---

## O que foi melhorado e finalizado nesta última entrega (Parte 3)
Para esta etapa final, além de criar toda a parte da saída dos personagens e o encerramento do curta, fiz vários ajustes visuais para deixar a animação mais natural e sem falhas:

* **Personagens de corpo inteiro e corrida mais natural:** Na parte 2 eles apareciam só da cintura para cima. Agora aparecem de corpo inteiro no tapete da Grifinória, com pernas, braços e capas se mexendo de verdade. Também diminui a velocidade da corrida para dar tempo de acompanhar o movimento.
* **Páginas que não se transformam:** Antes, a primeira e a última página mudavam de desenho do nada na hora de virar, e algumas folhas bugavam ao fechar. Agora cada uma das 10 folhas tem um desenho próprio na frente e no verso (com fases da lua, poções, mapas de estrelas, selos e textos) que continua igual enquanto ela vira no ar, tanto abrindo quanto fechando.
* **Remoção da faixa preta no meio do livro:** Tirei uma barra escura que aparecia na dobra central antes do livro abrir e atrapalhava a visão das páginas.
* **Final completo e tela adaptável:** Coloquei os olhos do livro fechando devagar como se estivesse pegando no sono e, só depois, as fivelas voltando a se trancar. Por fim, a câmera retorna para a posição inicial, o desenho se adapta a qualquer tamanho de tela e aparece um aviso discreto para clicar e assistir de novo.
* **Trilha de fundo na cena da foto:** Adicionei a introdução de *Hedwig's Theme* tocando apenas enquanto a fotografia mágica aparece na tela, surgindo aos poucos e sumindo aos poucos sem cortes secos, junto com um aviso discreto para ativar o som no clique.

---

## Comparação com a ideia original
Na primeira semana, a minha ideia era fazer um curta onde o Livro Monstruoso se mexesse até abrir no estilo dos filmes antigos da Disney, revelando uma foto viva onde o Trio de Ouro se abraçaria e sairia correndo para fora da folha — e eu queria muito que a qualidade do desenho fosse bem superior à do meu Artefato 5.

Olhando para o resultado final, consegui realizar 100% do que tinha imaginado. A cena ganhou a transição de câmera da lateral para cima, a atuação dos olhos encarando a câmera, a interação da Hermione chamando os amigos na borda e o fechamento completo do livro voltando a dormir. O maior desafio ao longo das três semanas foi ajustar o ritmo de cada cena e corrigir pequenos bugs de sobreposição (como a posição dos braços no abraço e a ordem das páginas virando), o que exigiu bastante teste no `p5front` até tudo ficar fluido e sem erros.
