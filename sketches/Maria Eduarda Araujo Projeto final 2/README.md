---
title: O Livro Monstruoso e o Retrato Vivo do Trio de Ouro (Parte 2)
tags: [AI, Gemini, animacao, narrativa, HarryPotter, curta]
collection: projeto final/Maria Eduarda Araújo/2
---

**Autora:** Maria Eduarda Araújo  
**DRE:** 119054059  

---

## 1. Ideia Geral do Projeto Final (Curta-Metragem em 3 Semanas)
O meu projeto final consiste em um curta-metragem animado inspirado no universo de *Harry Potter*, unindo a estética clássica de abertura de livros dos filmes da Disney e os princípios de animação expressiva da Pixar.

A narrativa é conduzida por uma linha do tempo (`millis()`) evoluindo ao longo de três semanas:
* **Etapa 1 (Entregue na Semana 1 — O Despertar do Livro Monstruoso):** O *Livro Monstruoso dos Monstros* começa visto de perfil, amarrado por duas fivelas laterais. A câmera sobe para a visão superior, seus 8 olhos de aranha abrem par por par, vigiam os lados e encaram a câmera. Irritado, ele treme de raiva, coloca a língua para fora, arrebenta as fivelas e abre-se folheando algumas páginas detalhadas em curvatura 3D.
* **Etapa 2 (Entrega Atual — O Zoom e a Coreografia no Retrato Vivo):** Assim que as páginas pousam, a câmera mergulha em um *zoom in* cinematográfico em direção à moldura dourada da página direita. Dentro da fotografia mágica (recortada com `drawingContext.clip()`), o Trio de Ouro (Rony, Harry e Hermione) entra caminhando no Salão Comunal da Grifinória, se aproxima no centro, troca um abraço coletivo animado e, por fim, se solta para acenar dando tchau diretamente para a câmera.
* **Etapa 3 (Próxima Semana — A Fuga para Fora do Quadro):** Na entrega final (3ª semana), após acenarem, os três personagens irão virar de perfil e correr articuladamente (com pernas, braços e capas em movimento) para fora do plano da folha, desaparecendo pela borda da moldura (`drawingContext.clip()`) como nos retratos bruxos, encerrando o curta com efeitos finais de magia.

---

## 2. O que foi acrescentado nesta 2ª Entrega
* **Zoom Cinematográfico no Retrato:** A partir dos 31.2s, a câmera realiza uma aproximação suave (`easeInOutCubic`) diretamente sobre a fotografia mágica na página direita.
* **Coreografia em 4 Fases com Braços Articulados:** Em vez de uma pose estática, implementei interpolação contínua de ombros, cotovelos e mãos (`desenharBracoArticulado`), permitindo que os personagens:
  1. **Apareçam na foto** entrando pelos lados com balanço de passos e braços se movendo;
  2. **Se aproximem** em direção ao centro;
  3. **Se abracem em camadas corretas:** os braços do Harry são desenhados em uma camada traseira (atrás dos troncos de Rony e Hermione), com suas mãos curvando-se sobre os ombros externos deles, enquanto Rony e Hermione fecham os braços pela frente, balançam juntos e sorriem de olhos fechados (`^ ^`);
  4. **Dêem tchau para a câmera**, soltando o abraço, levantando os braços com as mãos abertas e acenando em ritmos individuais.
