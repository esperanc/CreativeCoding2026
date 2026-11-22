---
title: Simulador de Ataque a Infraestruturas Críticas
tags: [interactive, ai, gemini, claude, game, simulation, isometric, critical infrastructures]
collection: projeto final/Gabriel Rodrigues da Silva/1
---

Projeto final de Programação Criativa (EEL880), primeira entrega.

Autor: Gabriel Rodrigues da Silva
DRE: 121044858

## A ideia

Nessa semana, surgiram uns boatos na internet dizendo que no dia 17 de novembro iria acontecer um apagão mundial. Esse trabalho simula tal cenário sob a perspectiva de um ataque cibernético coordenado contra algumas infraestruturas críticas de um país.

A inspiração veio do Exercício Guardião Cibernético 8.0, um treinamento nacional de defesa cibernética coordenado pelo Exército Brasileiro. Em vez de ficar do lado de quem defende, o jogador assume o papel de atacante e precisa derrubar, uma a uma, as 9 infraestruturas de um país fictício (Energia, Nuclear, Água, Comunicações, Saúde, Transportes, Finanças, Governo e Defesa), vendo a cidade reagir em tempo real.

## Como jogar

- A cidade é uma maquete isométrica, sorteada de novo a cada partida.
- Na barra de baixo estão as técnicas de ataque. No começo só a Engenharia social está liberada. As outras aparecem bloqueadas, com um contador de expertise, e vão sendo liberadas conforme o jogador testa combinações diferentes de técnica e alvo.
- Escolha uma técnica (clique ou tecla do número) e depois clique em um prédio.
- Cada técnica tem cargas limitadas. Quando acabam, você pode "comprar carga", mas isso tem um custo: uma instalação derrubada volta com 40% de saúde e as outras se recuperam um pouco. A ideia é incentivar o jogador a jogar de novo e tentar não precisar disso.
- Atacar um alvo faz uma equipe de plantão ser acionada, e reforça os parceiros dele, que ficam invulneráveis por alguns segundos (o quadrado da base pulsa em azul). Repetir a mesma técnica no mesmo alvo não causa dano e gasta a carga.
- O objetivo final, opcional, é o APAGÃO TOTAL: levar as 9 infraestruturas a 0% de saúde.
- Botão Reiniciar (ou tecla R) gera um novo mapa. A autorrecuperação é opcional (botão no canto superior direito) e começa desligada.

## O que acontece na cidade (comportamentos visuais)

Cada efeito é uma consequência direta da saúde de uma infraestrutura:

- **Energia baixa:** postes e janelas oscilam, luzes apagam e o trem para.
- **Comunicações baixas:** surgem glitches na tela, fora da maquete.
- **Água baixa:** a área ao redor da estação alaga.
- **Saúde baixa:** uma multidão se forma na frente do hospital.
- **Nuclear baixo:** surge material radioativo verde escorrendo.
- **Instalação em 0%:** fica vermelha e fora de serviço.
- **Transporte:** semáforos, carros comuns, viaturas de polícia e ambulâncias, e um trem elevado que contorna 4 quarteirões.

## Elementos criativos

- **Geração procedural do mapa:** a malha de ruas, as rodovias, os quarteirões e a posição das 9 instalações são sorteados em cada partida, com regras (Nuclear e Água sempre em cantos diferentes, cercados por áreas verdes; algumas instalações ocupam duas células; supermercado, teatro, shopping, condomínio, lago e lagoa para variar).
- **Agentes:** carros, viaturas, ambulâncias, trem, barcos, patos e pessoas se movem sozinhos, seguindo regras simples.
- **Emergência:** o modelo de dependências entre as instalações produz efeitos em cadeia que o jogador não programa diretamente.
- **Ruído e aleatoriedade:** a instabilidade elétrica, o glitch e o dano de cada golpe usam sorteios e `noise`.
- **Projeção isométrica própria:** as funções `X(u,v)` e `Y(u,v,z)` convertem o mundo em tiles para a tela, com ordenação de profundidade para desenhar tudo na ordem certa.
- **Desempenho:** o chão e o céu são desenhados uma vez em um buffer e reaproveitados.

## Como foi feito (uso de IA)

Usei o **Gemini 4 Hydrogen** para organizar as ideias do jogo (tema, regras e estrutura das dependências) e o **Claude Sonnet 5.5** para escrever e refinar o código, num total de 28 versões incrementais. 

## Plano até a entrega final

- Pensar em melhorias no balanceamento do jogo, sem deixar muito fácil ou muito difícil.
- Adicionar **sons**: zumbido elétrico, sirenes, alarmes e um silêncio ao final.
- Adicionar músicas de fundo, dependendo do estado e quantidade de instalações afetadas. 
- Dar mais polimento visual: fumaça, fogo e mais animações nas instalações atingidas.
- Aprofundar a **emergência** com mais agentes (pessoas indo atrás de água, filas nos mercados, etc.) reagindo ao estado da cidade.
- Pensar em textos mais claros para o público que não é totalmente da área de TI
- Talvez pensar em um modo defensor, invertendo os papéis.
