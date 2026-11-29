---
title: Sistema em 60 Hz
tags: [AI, Claude, 2D, simulação, sistema elétrico, agentes, frequência, osciloscópio, shader, som]
collection: projeto final/Carolina Abdu/3
---

A obra é uma simulação interativa de um sistema elétrico em 2D, em que o mapa mostra o que acontece quando a demanda muda. Uma hidrelétrica, uma usina solar, uma eólica, uma bateria, três térmicas (A, B e uma turbina de pico) e três cargas (cidade, indústria e litoral) ficam ligadas por nove linhas. Cada usina é um agente: reage ao desvio de frequência, respeita uma rampa de subida e, no caso das térmicas, tem um tempo de partida visível na tela. A frequência vem de um balanço simples entre geração e carga e aparece num osciloscópio com persistência de fósforo, cuja senoide deriva e muda de cor quando se afasta de 60 Hz, junto de um histórico com faixas de alarme. Quando a demanda sobe, térmicas partem; quando cai muito, elas desligam, as renováveis são limitadas e a hidrelétrica verte água na barragem. O fluxo de potência é calculado nas linhas (aproximação DC), que mudam de verde para vermelho, brilham e vibram ao passar de 100% da capacidade, enquanto partículas mostram o sentido do fluxo.

O dia típico acorda a cidade pela manhã, deixa a solar sustentar o meio-dia e a perde no fim da tarde, e o gráfico da carga líquida mostra a curva do pato. A bateria carrega com a sobra de sol do meio-dia e descarrega no pico da noite, achatando a rampa e evitando térmicas; ela também responde à frequência em fração de segundo. O vento varia ao longo do dia, gira as turbinas e empurra as nuvens, que atravessam o mapa e só derrubam a solar quando a sombra passa de fato sobre a usina. O mapa tem relevo desenhado com ruído (curvas de nível, sombreamento e um trecho de mar), e o dia e a noite tingem a paisagem, com o laranja do nascer e do pôr do sol e as luzes da cidade acesas à noite.

Há três cenários prontos (dia comum, onda de calor e seca com reservatório baixo), botão para reiniciar, controle da hora, da velocidade e da demanda extra, e eventos sob comando: pico de demanda, nuvem e queda de linha. O caso estocástico liga falhas aleatórias de usinas e linhas, nuvens, calmarias e picos sem aviso, com uma dificuldade ajustável e um placar do tempo sem corte de carga. A contingência de linha (N-1) permite derrubar uma linha com um clique: o fluxo se redistribui e, com a proteção ligada, linhas sobrecarregadas desarmam e podem causar efeito cascata. Um shader (aula 10) dá o brilho das linhas, das usinas e do osciloscópio, e um zumbido de 120 Hz muda de tom com a frequência. Durante os eventos, mensagens curtas explicam o que está acontecendo, e há atalhos de teclado para todos os comandos.

A IA (Claude) foi utilizada como ferramenta de apoio no desenvolvimento do código em p5.js, auxiliando na modelagem da frequência, do despacho e da bateria, no cálculo do fluxo nas linhas, no shader de brilho e na organização do painel. A partir dessas sugestões, o código foi adaptado e refinado para alcançar o resultado visual desejado.

**Prompt sugestivo:**

> Crie um sketch em p5.js (versão 2, por CDN) de uma simulação didática de um sistema elétrico em 2D: um mapa com 6 barras e 9 linhas, uma hidrelétrica, uma usina solar, uma eólica, uma bateria, três térmicas e três cargas. A frequência (60 Hz) deve variar conforme o balanço entre geração e carga, e aparecer num osciloscópio com persistência e histórico. As usinas são agentes com rampa, controle por desvio de frequência e tempo de partida; a bateria carrega com a sobra de sol e descarrega no pico da noite. Calcule o fluxo nas linhas (fluxo DC) e mostre o carregamento por cor, brilho (shader de desfoque) e vibração. Desenhe o relevo com ruído, nuvens que o vento leva e que sombreiam a solar, e dia e noite marcados. Inclua um dia típico com gráfico de geração e carga líquida, cenários prontos (dia comum, onda de calor, seca), caso estocástico com placar, contingência N-1 com efeito cascata, um zumbido cujo tom segue a frequência, mensagens didáticas e atalhos de teclado.

**Como usar:**

- Espaço roda ou para o dia; 1, 2 e 3 escolhem o cenário; R reinicia.
- P pico de demanda, N nuvem, L derruba a linha mais carregada (ou clique numa linha do mapa para derrubá-la ou religá-la).
- E liga o caso estocástico, B a bateria, F a proteção das linhas e S o som.

**Projeto final:**

Esta é a 3ª entrega, que fecha o projeto final: sobre o núcleo da 1ª (frequência, despacho, fluxo nas linhas e curva do pato) e o caso estocástico e a contingência N-1 da 2ª, entram a eólica e a bateria, os cenários, o relevo e as nuvens, o brilho por shader, o som e as mensagens didáticas, com o painel redesenhado para que o sistema elétrico possa ser entendido só de olhar.
