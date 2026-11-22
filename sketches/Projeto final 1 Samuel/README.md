---
title: Banco de ensaio
tags: [AI, Deepseek, Hermes, Claude, Opus, motor, fluidodinâmica, simulacao, instrumento]
collection: projeto final/Samuel Vitor/1
---

# Banco de ensaio — projeto final, parte 1

**Samuel Vitor** · Programação Criativa

Um banco de ensaio para motores: à esquerda o motor em corte esquemático: quatro cilindros, pistões, bielas, manivela e válvulas. à direita o diagrama de pressão por ângulo da manivela dos quatro cilindros, o torque médio e a rotação.

A simulação é um **port de bolso** do engine sim do jogo, escrito em JavaScript puro: cinemática exata de biela-manivela, quatro tempos com compressão politrópica, liberação de calor por Wiebe, comando de válvulas e enchimento volumétrico por rotação. Calibrado contra o motor do jogo: 63 Nm a 10.500 rpm e 101 cv a 11.600, contra 64 Nm a 10.500 e 102 cv a 12.000 do Honda CB 600F do jogo.

O ponteiro é o mouse: a posição horizontal acelera o motor. O movimento é retardado.

Não sei se conta como repetição do meu artefato 6, já que o nível de complexidade é extremamente maior, espero que não conte.

## Ideias para o projeto final

O motor de verdade vive dentro do jogo, mas ninguém nunca o viu: só se ouve. O projeto final é a visualização desse simulador: o instrumento aberto, com o estado real do motor à vista.

- O corte em 3D do motor (malha própria, como no artefato 10), com o pistão e a biela pela cinemática do sim.
- As ondas de admissão e escape correndo pelos dutos, que é o que o sim calcula de fato.
- O torque e a ordem de ignição pulsando, e o som do próprio traço, com clique para ligar.
- O confronto entre o port de bolso e o sim do jogo, no mesmo gráfico.

## O que pretendo acrescentar até a 3ª entrega

- **2ª entrega:** Melhorar o port da sensibilidade da borboleta, interação e visualização dos comandos, maior personalização no intervalo e ciclos além do Otto (Motores 2 tempos, Wankel, Turbinas).
- **3ª entrega:** Integração com um ou mais veículos simples com peso e câmbio para demonstração visual dos motores, melhoria no port dos áudios através de alguma biblioteca pública ou repositório que dê pra importar. Talvez tipos de combustível e cálculo de atrito e deformidade dos materiais, e lubrificação, tudo simplificado, óbvio.

## Referências da semana

Ciclo de quatro tempos; modelagem por seções e revolução (aula 10); o engine sim do CorredorBXD como fonte de calibração e inspiração.
