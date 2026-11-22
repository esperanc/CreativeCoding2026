---
title: Kintsugi Generativo — cacos
author: PATRICK MUCIO RODRIGUES PEREIRA
tags: [AI, Claude, kintsugi, emergência, cerâmica, fissuras, cacos, som, generative-art, interativo]
collection: projeto final/PATRICK MUCIO RODRIGUES PEREIRA/2
---

# Kintsugi Generativo — o que quebra, brilha (parte 2)

**Nome:** PATRICK MUCIO RODRIGUES PEREIRA
**Projeto final — parte 2 (2ª entrega)**

*Kintsugi* (金継ぎ, "emenda de ouro") é a técnica japonesa de consertar cerâmica
quebrada com laca e pó de ouro. A rachadura não é escondida: ela vira parte
da história do objeto.

Na **parte 1**, um prato de cerâmica gerado por código trincava a cada clique, e o
ouro escorria pelas fissuras. Na **parte 2** o prato **quebra de verdade**:
as fissuras fecham regiões, essas regiões viram **cacos** que se espalham pela mesa,
e é preciso **remontar o prato** para que o ouro apareça. O ouro passou a ser
uma recompensa pelo reparo, e não algo automático.

## O ciclo

1. **Trincar:** cada clique no prato é um impacto. As fissuras nascem, se ramificam
   e param ao encontrar a borda ou outra fissura (o mesmo sistema emergente da parte 1).
2. **Estilhaçar (`Q`):** o prato se separa nos cacos formados pelas fissuras. Os cacos
   deslizam pela mesa, para longe do último impacto. Os grandes (pesados) quase não se
   movem e as lascas pequenas voam longe.
3. **Remontar:** arraste cada caco de volta ao contorno do prato (a roda do mouse gira o
   caco). Quando chega perto do lugar certo, ele **se encaixa** sozinho com um "clique".
   O `R` remonta todos de uma vez, um de cada vez, do maior para o menor.
4. **Ouro:** com o prato inteiro de novo, o ouro escorre por todas as emendas, cada uma
   com um som de sino.

## O que há de novo na parte 2

- **Cacos de verdade, sem desenhar polígonos à mão.** A grade de ocupação das fissuras
  (320×320) é usada como um mapa: um **flood fill** (preenchimento por inundação, com
  4 vizinhos) rotula cada região fechada pelas fissuras. As lascas minúsculas são
  absorvidas pelos vizinhos, e as células da própria fissura são divididas entre os
  cacos dos dois lados.
- **Recorte por máscara.** Cada caco é uma "foto" recortada das camadas do prato
  (esmalte + fissuras + ouro): a máscara do caco é desenhada na resolução da grade,
  ampliada com suavização e aplicada com `globalCompositeOperation = "destination-in"`.
- **Física simples de mesa.** Velocidade inicial para longe do impacto, atrito, giro e
  ricochete nas bordas da tela. A sombra fica maior quando o caco está "levantado".
- **Encaixe com animação** (*ease in-out*) que corrige a posição e o ângulo.
- **Som sintetizado com a Web Audio API**, sem nenhuma biblioteca e sem arquivos de áudio:
  - estalo da trinca: ruído filtrado + tilintares de porcelana;
  - estilhaço: ruído longo + ~26 "pings" agudos aleatórios;
  - encaixe: clique curto;
  - ouro: sino suave numa escala pentatônica.
  (O áudio só começa depois do primeiro clique ou tecla, como exigem os navegadores.)
- **Modo automático completo:** o prato trinca, estilhaça, se remonta, recebe o ouro e
  dá lugar a um novo prato, sozinho.
- **Painel "Como jogar"** com as teclas desenhadas como botões, mudando conforme a fase, e o próximo passo sugerido piscando em dourado.
- Mensagens na tela (por exemplo: "as trincas ainda não separaram o prato — quebre mais").

## Controles

| Ação | Efeito |
|---|---|
| Clique no prato | impacto (trinca) |
| `Q` | estilhaçar o prato em cacos |
| Arrastar um caco | levar o caco de volta ao lugar |
| Roda do mouse sobre um caco | girar o caco |
| `R` | remontar tudo / aplicar o ouro |
| `ESPAÇO` | impacto aleatório |
| `N` | novo prato |
| `H` | mostrar/esconder o painel "Como jogar" |
| `A` | liga/desliga o modo automático |
| `M` | liga/desliga o som |
| `S` | salvar PNG |

## Técnico

- p5.js **2.4.0** carregado por CDN (jsDelivr). A biblioteca **não** está no zip.
- Sem imagens, fontes ou arquivos de som: tudo é desenhado e sintetizado por código.
- Canvas do tamanho da janela (`windowWidth`/`windowHeight`). Ao redimensionar, o prato,
  as fissuras e os cacos são refeitos no novo tamanho.
- Feito com auxílio de IA (**Claude**, Anthropic) para a ideia, o código e os testes.

## Ideias para a etapa final (3ª entrega)

1. **3D / WebGL:** levar o prato para uma tigela em WebGL, com iluminação, emendas
   douradas em relevo e cacos que caem com gravidade de verdade.
2. **Microfone:** um som alto (palma, grito) gera um impacto no prato.
3. **Tipografia no ouro:** o usuário escreve uma lembrança ou "algo que se quebrou" e o
   texto é gravado ao longo das linhas de ouro.
4. **Galeria de reparos:** guardar os pratos consertados (semente + impactos) numa
   coleção, com um cartão de cada peça.
5. **Desafio de remontagem:** cacos que chegam girados e precisam ser girados até o
   ângulo certo para encaixar, com um placar de tempo.
