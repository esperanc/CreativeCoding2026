---
title: Descanso à beira-mar
tags: [Generativo, Gemini Argon, Praia]
collection: projeto final/Luiz Henrique Pacheco/3
---

🌊🌊🌊🌊🌊 Orla da Praia Procedural🌊🌊🌊🌊🌊🌊

Uma experiência de arte generativa contemplativa que simula a visão aérea (top-down) de uma orla marítima. Projetado para proporcionar relaxamento visual, o sketch combina ruído de Perlin (Perlin Noise) e funções trigonométricas assimétricas para criar costas únicas e o movimento orgânico do quebrar das ondas na areia.

Funcionalidades Principais

- A cada execução (ou duplo clique), um novo recorte costeiro é gerado aleatoriamente com distribuição natural de guarda-sóis, esteiras, coqueiros que balançam ao vento e gaivotas sobrevoando a orla.

- Implementado o pomodoro de forma sutil. A cada 25min irá começar a chover na praia, simbolizando para o usuário que é hora de descansar. 

Ciclo de Iluminação em Tempo Real: O sketch lê automaticamente o relógio do sistema (hour()) para ajustar a paleta de cores e sombras sem necessidade de intervenção manual:

☀️ Dia (06h00 – 15h59): Sol Tropical — águas azul-turquesa vibrantes e areia clara.

🌅 Tarde (16h00 – 18h59): Entardecer Dourado — tons quentes de âmbar, sombras alongadas e reflexos dourados.

🌙 Noite (19h00 – 05h59): Luar Sereno — tons profundos de azul-noturno e reflexos prateados na água.
