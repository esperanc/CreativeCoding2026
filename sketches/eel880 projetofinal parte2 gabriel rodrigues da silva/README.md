---
title: Simulador de Ataque a Infraestruturas Críticas
tags: [interactive, AI, gemini, claude, game, simulation, isometric, critical infrastructures]
collection: projeto final/Gabriel Rodrigues da Silva/2
---

Projeto final de Programação Criativa (EEL880), segunda entrega.

Autor: Gabriel Rodrigues da Silva
DRE: 121044858

## O que há de novo nesta entrega
- Sons por instalação: cada ataque toca o som da instalação atacada, e cada queda (0%) toca um som de destruição próprio. As instalações sem som dedicado usam um som genérico de golpe e outro de queda, pois ainda não pensei em sons para todos. 
- Música que acompanha a tensão: calma no início, tensa quando a primeira instalação cai e caos quando 6 caem. No apagão total a música some e toca só o som de fim de jogo.
- Protesto: quando a Saúde cai abaixo de 50%, toca um som de multidão protestando (uma vez). A multidão em frente ao hospital cresce até o máximo.
- Controles de volume deslizantes, separados para música e efeitos.
- Fumaça e fogo na Energia danificada.
- Áudio: os mp3 ficam na raiz do projeto e são configurados na tabela SONS (início, duração, volume).

## Como foi feito (uso de IA)

Usei o Gemini 4 Hydrogen para organizar as ideias e o Claude Sonnet 5.5 para escrever e refinar o código, em uma conversa iterativa: eu testava no navegador e devolvia observações (por exemplo, volumes de cada som e quando cada música deve entrar).

## Créditos de áudio

Músicas e efeitos sonoros do Pixabay (Pixabay Content License).

## Plano para a 3ª entrega
- Shader de apagão (escurecimento, ruído e distorção conforme o país cai).
- Textos mais claros para quem não é de TI e revisão do equilíbrio do jogo.
- Talvez um modo defensor, invertendo os papéis.
- Pensar em melhorias no balanceamento do jogo, sem deixar muito fácil ou muito difícil.
- Aprofundar a **emergência** com mais agentes (pessoas indo atrás de água, filas nos mercados, etc.) reagindo ao estado da cidade.
- Pensar em textos mais claros para o público que não é totalmente da área de TI
- Pensar se mantenho ou não um modo defensor, invertendo os papéis de atacante e defensor.
