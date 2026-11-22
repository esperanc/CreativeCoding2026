---
title: Banco de ensaio — Parte 2
tags: [AI, ChatGPT, Codex, DeepSeek, Hermes, Claude, Opus, p5.js, WebGL, motor, simulação, áudio, fluido dinâmica]
collection: projeto final/Samuel Vitor/2
---

# Banco de ensaio — Projeto final, parte 2

**Samuel Vitor** · Programação Criativa

## O que mudou nesta etapa

A bancada alterna entre **Otto de quatro tempos**, **dois tempos com janelas**, **Wankel** e **Diesel de quatro tempos**. Nos motores a pistão de quatro tempos, o gráfico mostra o levante das válvulas em milímetros ao longo de 720°. No dois-tempos, mostra a abertura das janelas em porcentagem ao longo de 360°. O pistão descobre primeiro a janela de escape e depois a de transferência. A alimentação pelo cárter é aproximada por uma fonte de pressão variável.

No **Wankel**, o rotor triangular se move dentro de uma carcaça epitrocoidal. A cada volta do rotor, o eixo completa três voltas. As três câmaras variam de volume conforme a geometria, e o gráfico mostra a pressão e a área de passagem de cada porta ao longo de 1080° do eixo. É possível escolher um ou dois rotores. A vista em corte mostra as carcaças lado a lado para facilitar a comparação. [Referência técnica da Mazda](https://filecache.mediaroom.com/mr5mr_mazdaca/210703/download/Mazda_Rotary%20Press_Information%202017.pdf)

No **Diesel**, o pedal varia a quantidade injetada e o ar entra sem ser dosado pela borboleta. A taxa de compressão e o instante de injeção são ajustáveis. A combustão depende da temperatura calculada no fim da compressão. [Ignição por compressão no Departamento de Energia dos EUA](https://afdc.energy.gov/vehicles/how-do-diesel-cars-work)

No quatro-tempos, o cabeçote mostra dois eixos de comando, com admissão em azul e escape em laranja. Os eixos dão uma volta a cada duas voltas do virabrequim. O perfil dos ressaltos acompanha os ajustes de duração e levante. O corte isola os tuchos, as molas, os assentos e as válvulas, e o painel mostra os ângulos de abertura e fechamento e o cruzamento. A folga indicada usa um pistão de topo plano.

O som é sintetizado em tempo real a partir da pressão e da vazão calculadas nos dutos. Cada cilindro entra no seu ângulo de ignição. As vias de admissão e escape têm níveis separados, atraso conforme o comprimento dos dutos e ressonâncias aproximadas. A rotação e os pulsos acompanham a carga da simulação, inclusive no modo Veículo.

Separei a posição do pedal da abertura da borboleta. A borboleta acompanha o pedal com atraso, e a curva pode ficar mais ou menos sensível no começo do curso. O painel mostra a abertura em graus e a pressão na admissão, junto dos gráficos de pressão por cilindro e torque.

O sketch abre agora conta com o modo **Veículo**, que usa o torque calculado no motor para mover uma moto em uma reta, com massa ajustável, câmbio manual de seis marchas, embreagem automática, freio, resistência ao rolamento e arrasto. O painel mostra a marcha, a velocidade, a distância, o combustível gasto em litros, a vazão em L/h e a média do trajeto em km/L.

## Como usar

- Em **Ajustes → motor**, escolha o ciclo e a arquitetura. Em **Comando**, escolha o cilindro ou a câmara e arraste **Ângulo** para pausar e avançar pelo ciclo. **Isolar cabeçote** abre a vista de válvulas no Otto e no Diesel de quatro tempos. **Retomar vista** volta a animar o motor.
- Ajuste o pedal no controle **Acelerador**. Com o foco na cena, segure **Espaço** para acelerar a fundo. Em **Admissão**, experimente mudar **Curva pedal** mantendo a mesma rotação.
- Arraste para girar o motor e use a roda do mouse para aproximar. **Varredura** mede torque e potência ao longo da faixa de rotação. **Ligar som** ativa o áudio. Em **Vista**, ajuste os níveis de admissão e escape para ouvir cada lado.
- No modo **Veículo**, com o foco na cena, segure **Espaço** para acelerar, **B** para frear e use **↑/↓** para trocar de marcha. Os botões na tela fazem as mesmas ações. **Zerar trajeto** reinicia a distância e o gasto acumulados. A massa pode ser ajustada em **Ajustes → veículo**. Clique em **Veículo** para alternar entre dirigir e usar a bancada.

## Até a 3ª entrega

Quero usar o veículo para comparar, no mesmo percurso, a aceleração e o consumo em marcha fixa e com trocas de marcha. Pretendo acrescentar mais veículos e um percurso, registrar velocidade e consumo ao longo do tempo e comparar as curvas do motor de quatro tempos com as do motor do jogo. Também quero refinar a resposta das válvulas quando a rotação sobe e da rotação puramente baseada aumentando o momento de inércia..

