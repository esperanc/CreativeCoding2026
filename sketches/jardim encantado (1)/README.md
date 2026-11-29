---
title: Jardim Encantado
tags: [garden, music, abc music, AI]
collection: Trabalho final/Taísa Evangelista de Oliveira Martello/3
---

# O Jardim
Cada flor representa uma única nota da frase musical: as 7 espécies translúcidas e suas cores correspondem às notas (`C` a `B`), a altura do caule acompanha a oitava e a amplitude do balanço reflete a duração do tempo. Para manter o visual leve e orgânico, o jardim floresce uma frase por vez (até 12 notas) com transições suaves, conectando as notas consecutivas por rastros dourados de luz e permitindo tocar cada flor individualmente com um clique.

# O que mudou desde a primeira entrega

* **Identidade visual e estética botânica:** Evoluiu para um jardim noturno com 7 espécies de flores translúcidas (uma para cada nota de `C` a `B`), vaga-lumes e rastros dourados que conectam visualmente as notas consecutivas de uma mesma frase.
* **Regra "1 flor = 1 nota" sem poluição visual:** Em vez de exibir todas as notas da música de uma vez ou reutilizar flores fixas para notas diferentes, o jardim passou a florescer uma frase musical por vez (até 12 notas) com transições suaves de entrada e saída.
* **Parser completo de notação ABC:** Ganhou suporte a armaduras de clave (`K:`), acidentes dentro do compasso (`^`, `_`, `=`), oitavas, pausas (`z`), repetições (`|: ... :|`), ligaduras de prolongamento (`-`) e andamentos com frações (`Q: 1/8=116`).
* **Qualidade sonora e musicalidade (Web Audio API):** Incorporou filtro passa-baixa para um timbre mais aveludado, *legato* entre notas, reverberação suave, dinâmica nos tempos fortes e acompanhamento harmônico em arpejo adaptado à tonalidade de cada música.
* **Interface e repertório:** Ganhou uma barra flutuante minimalista com gaveta retrátil para editar ou colar novas partituras (`✎ ABC`) e uma biblioteca curada com peças que valorizam a estética do jardim (*Vitrine*, *Liebesleid*, *Für Elise*, *Asa Branca*, *Carinhoso*, *Brilha, Brilha, Estrelinha*, *Minueto em Sol* e *Ode à Alegria*).

# Uso de inteligência artificial

Durante o desenvolvimento deste projeto, a inteligência artificial (Gemini) foi utilizada como ferramenta de apoio técnico e criativo nas seguintes etapas:

* **Refatoração e arquitetura de código:** Estruturação do agrupamento por frases musicais para manter o princípio de "1 flor = 1 nota" sem poluição visual, além das transições suaves entre trechos.
* **Expansão do parser de notação ABC:** Implementação de suporte a armaduras de clave (`K:`), acidentes ocorrentes no compasso, ligaduras de prolongamento (`-`), repetições e cálculos de andamento com frações (`Q:`).
* **Síntese sonora e Web Audio API:** Refinamento do timbre com filtro passa-baixa, *legato* entre notas, reverberação acústica e acompanhamento harmônico adaptado à tonalidade de cada peça.
* **Curadoria e transcrição de partituras:** Adaptação, limpeza de cifras e composição de trechos em notação ABC para o repertório do jardim (incluindo *Vitrine*, *Liebesleid*, *Für Elise*, *Asa Branca*, *Carinhoso* e *Brilha, Brilha, Estrelinha*).

Link do chat: https://share.gemini.google/Dj92dkHLueNa
