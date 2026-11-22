---
title: Automato Celular Organico - Parte 2
tags: [AI, Gemini, automato-celular, ecossistema, simulacao, p5js]
collection: projeto final/Arthur Cury Sampaio/2
---

# Automato Celular Organico - Parte 2

Nessa segunda entrega eu evolui a ideia da parte 1 ( onde tinha so um tipo de celula envelhecendo ) pra transformar a grid num ecossistema com tres especies interagindo e uma camada de nutrientes no fundo.

O que entrou de novo nessa versao:
- **Tres especies na mesma grid:** agora tem a Flora em ciano/verde que nasce onde o solo ta mais fertil, os Herbivoros em laranja que vao atras da flora pra comer e se multiplicar, e os Predadores em magenta que cacam os herbivoros e gastam energia bem mais rapido.
- **Mapa de nutrientes dinamico:** usei uma camada de Perlin Noise em 3D que vai mudando bem devagar ao longo do tempo pra criar zonas mais ferteis e zonas mais pobres no mapa, fazendo as colonias migrarem.
- **Rastros de energia ( bioluminescencia ):** mantive a ideia visual da primeira entrega onde cada celula deixa um rastro colorido conforme se movimenta ou morre, variando a cor pela especie e pela energia.
- **Controles basicos pra teste:** da pra apertar `1`, `2` ou `3` pra escolher qual especie desenhar com o mouse na tela, `Espaco` pra pausar e `R` pra gerar um mapa novo.

## O que pretendo acrescentar ate a 3a entrega:

Pra fechamento do projeto na semana que vem eu quero focar na parte de controle e eventos do ambiente:
- Montar uma interface na tela com sliders e botoes pra mexer nos parametros da simulacao em tempo real ( velocidade, taxa de reproducao de cada especie, gasto de energia e fertilidade do solo ) sem precisar editar o codigo.
- Criar novos modos pro pincel do mouse, tipo poder desenhar paredes/obstaculos onde nenhuma especie consegue passar ou jogar um pulso de calor/mutacao numa area especifica.
- Colocar um mini grafico ou contador na tela mostrando o equilibrio da populacao entre flora, herbivoros e predadores ao longo do tempo.

Usei IA ( Gemini ) pra ajudar a balancear os valores de ganho e perda de energia entre as tres especies pra populacao nao zerar rapido demais e pra estruturar a movimentacao aleatoria na matriz.
