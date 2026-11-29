---
title: Simulador de Ataque a Infraestruturas Críticas
tags: [interactive, ai, gemini, claude, game, simulation, isometric, critical infrastructures]
collection: projeto final/Gabriel Rodrigues da Silva/3
---

Projeto final de Programação Criativa (EEL880), terceira e última entrega.

Autor: Gabriel Rodrigues da Silva
DRE: 121044858

## A ideia

Circula uma corrente de WhatsApp dizendo que no dia 17 de novembro vai acontecer um apagão mundial: sem energia, sem internet, sem água. Este trabalho questiona: **e se alguém realmente tentasse?**

A inspiração veio do Exercício Guardião Cibernético 8.0, um treinamento nacional de defesa cibernética. Em vez de ficar do lado de quem defende, o jogador assume o papel de **atacante** de um país fictício e precisa derrubar 9 infraestruturas (Energia, Nuclear, Águas, Comunicações, Saúde, Transportes, Finanças, Governo e Defesa), vendo a cidade reagir em tempo real. A ideia é mostrar como essas estruturas dependem umas das outras e como ataques simples podem ter efeitos em cadeia.

## Como jogar

- A cidade é uma maquete isométrica, sorteada de novo a cada partida.
- Na barra de baixo estão as **técnicas de ataque**. No começo só a *Engenharia social* está liberada. As outras são liberadas conforme você testa combinações diferentes de técnica e alvo (**expertise**). Passe o mouse no **(i)** de uma técnica para saber mais sobre ela.
- Escolha uma técnica e clique em um prédio. Passando o mouse em um prédio, você vê o que ele faz e de quem ele depende.
- Cada técnica tem **cargas limitadas**. Quando acabam, dá para "comprar carga", mas as defesas se recuperam e uma instalação perdida volta.
- Atacar um alvo faz a **equipe de plantão** reforçar os parceiros dele, que ficam invulneráveis por alguns segundos. Repetir a mesma técnica no mesmo alvo não causa dano.
- O objetivo final é o **APAGÃO TOTAL**: levar as 9 infraestruturas a 0%. A tela final mostra o tempo, os ataques e a ordem da queda.
- Durante o jogo, uma **faixa de NOTÍCIAS** (vermelha, na largura da tela, logo acima da barra de ataques) comenta o que está acontecendo, como um telejornal. Ela só informa e o jogador continua jogando.
- **Reiniciar** (tecla R) gera um novo mapa. A **autorrecuperação** é opcional. Dois controles deslizantes ajustam o volume da música e dos efeitos.

## O que muda na cidade

- **Energia baixa:** luzes oscilam e apagam, os trens param; a usina pega fogo e solta fumaça quando está danificada.
- **Transportes e Comunicações caem juntos:** os trens ficam sem controle e **colidem** no cruzamento das duas linhas, com fogo e vidro voando. Se a energia também caiu, aparece a história do **gerador de emergência**, que religa os trens por um tempo, o bastante para causar o desastre. Algum tempo depois, **um avião cai**.
- **Comunicações baixas:** falhas coloridas na tela (glitch).
- **Água baixa:** a área ao redor da estação alaga e **pessoas formam filas com galões** para buscar água.
- **Energia, Finanças ou Comunicações baixas:** **corrida aos supermercados**, com fila na porta.
- **Saúde baixa:** pacientes e uma multidão se formam na frente do hospital.
- **Nuclear baixo:** material radioativo escorre.
- **O país como um todo:** quanto mais cai, mais a imagem ganha **ruído de TV, linhas de varredura, imagem fantasma e piscadas** (efeito de apagão).
- **Som:** cada instalação tem seu som de ataque e de destruição, a música muda de calma para tensa (primeira instalação perdida, ou mais de 3 instalações abaixo de 60%) e para caos (6 perdidas). Um protesto toca quando o hospital está quase lotado e, no apagão total, só resta o som de fim de jogo.

## Elementos de programação

- **Geração procedural do mapa:** ruas, rodovias, quarteirões e a posição das 9 instalações são sorteados em cada partida, com regras.
- **Agentes e emergência:** carros, viaturas, ambulâncias, dois trens, barcos, patos e pessoas se movem sozinhos. As filas de água e de mercado e a multidão no hospital **não são programadas por evento**: surgem da regra "cada pessoa reage ao estado da cidade", e o modelo de dependências produz efeitos em cadeia que o jogador não controla diretamente.
- **Ruído e aleatoriedade:** instabilidade elétrica, glitch, dano de cada golpe, ruído de TV.
- **Máquina de estados de eventos:** a colisão dos trens (aproximação, espera do gerador, batida) e a queda do avião são sequências com tempo próprio, e as notícias aparecem de acordo com o estado da cidade.
- **Pós-processamento do apagão:** feito direto no canvas 2D (ruído, linhas de varredura, aberração por cópias deslocadas e rasgos), com intensidade ligada ao estado do país.
- **Áudio com Web Audio API:** os mp3 são carregados uma vez, com loop, início, duração e volume configuráveis por som, transição imediata entre as músicas por estado do jogo e volumes separados.
- **Responsivo e organizado:** o canvas se ajusta à janela e as constantes ficam em `CFG`, sem números mágicos.

## Como foi feito (uso de IA)

Usei o **Gemini 4 Hydrogen** para organizar as ideias do jogo (tema, regras, dependências) e o **Claude Sonnet 5.5** para escrever e refinar o código, em uma conversa longa e iterativa. Eu testava no navegador e devolvia observações (volumes, quando cada música entra, textos, comportamentos), e cada versão resolvia um grupo de pedidos.

## Créditos de áudio

Músicas e efeitos sonoros baixados do pixabay.com, usados conforme a *Pixabay Content License* (uso livre, sem exigir atribuição). 

## O que surgiu além da ideia original

- A faixa de **NOTÍCIAS**, a **colisão de trens** com a história do gerador e a **queda do avião**.

**O que ficou de fora**

- **Modo defensor:** o jogo ficou só com o modo atacante.

## Curiosidades

Para quem leu até o final, aqui estão alguns segredos do jogo:

- **Existe um menu secreto de cheats.** No canto inferior direito, logo acima da barra de ataques, tem um quadradinho cinza quase transparente. **Segure o botão do mouse sobre ele por 2 segundos** que vai abrir uma tela escondida.
- Lá dentro você pode ligar e desligar:
  - **Derrubar com um golpe (hit kill):** qualquer ataque derruba a instalação na hora.
  - **Liberar todas as técnicas:** sem precisar descobrir combinações.
  - **Cargas infinitas:** os ataques nunca acabam.
  - **Efeito visual de apagão:** liga e desliga o ruído, as linhas de varredura e as piscadas.
