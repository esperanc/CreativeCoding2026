---
title: Automato Celular Organico - Parte 3 (Final)
tags: AI, Gemini, automato-celular, ecossistema, simulacao, p5js
collection: projeto final/Arthur Cury Sampaio/3
---

# Automato Celular Organico - Parte 3 (Final)

Essa e a terceira e ultima entrega do projeto final, fechando a evolucao do automato celular que comecou com uma especie so envelhecendo na parte 1 e virou um ecossistema com tres especies e camada de nutrientes na parte 2.

O que entrou de novo nessa versao final:
- **Painel de controle em tempo real:** coloquei sliders e botoes do lado direito da tela pra conseguir mexer na velocidade da simulacao, na fertilidade do solo e no gasto de energia dos bichos enquanto tudo ta rodando, sem precisar alterar o codigo.
- **Novos modos de pincel pro mouse:** alem de desenhar Flora ( `1` ), Herbivoros ( `2` ) e Predadores ( `3` ), agora da pra desenhar Barreiras/Rochas ( `4` ) que bloqueiam a passagem e o crescimento, e tambem jogar um Pulso de Nutrientes ( `5` ) pra deixar uma area do solo super fertil na hora.
- **Grafico de populacao ao vivo:** adicionei um grafico de linhas no painel lateral que mostra o historico da quantidade de Flora, Herbivoros e Predadores em tempo real pra dar pra acompanhar os ciclos de equilibrio e predacao.
- **Manutencao do ecossistema:** mantive o surgimento automatico de 1 herbivoro e 1 predador a cada 5 segundos ( quando nao esta pausado ) e o sistema de rastros bioluminescentes das entregas anteriores.

Usei IA ( Gemini ) pra ajudar a integrar os sliders e botoes do p5 junto com o layout do canvas e estruturar o grafico de historico populacional sem pesar na taxa de quadros.