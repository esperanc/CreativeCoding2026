---
title: Catálogo do que Não Existe
author: Nicole Cardozo dos Santos
description: Um museu de objetos impossíveis. O visitante doa um objeto dizendo para que ele serve, o museu o modela em 3D, o expõe numa galeria navegável e o cataloga num sistema de informação com busca, índice de assuntos, remissivas e exportação em STL.
tags: [AI, Claude, WebGL, modelagem, gramática generativa, museu, galeria 3D, catalogação, ciência da informação, sistema de informação, busca, STL, impressão 3D, texto generativo, projeto final]
collection: projeto final/Nicole Cardozo/3
---

# Catálogo do que Não Existe

**Projeto final · versão final (parte 3 de 3)** · feito com auxílio de AI (Claude)

Um museu de objetos impossíveis. Cada objeto do acervo foi "doado" por alguém que descreveu **para que ele serve**: medir a saudade, esperar o fim da chuva, consertar uma amizade rachada. O museu fabrica o objeto em 3D, dá a ele pelo menos uma **contradição** que o torna inutilizável, expõe-o numa sala e o **cataloga**.

A obra brinca com a distância entre o objeto e o documento que o descreve. A ficha é rigorosa: tombo, classificação, dimensões medidas na própria malha, procedência, assuntos e remissivas. O catálogo funciona como um sistema de informação de verdade, com busca, índice e "ver também". Mas tudo o que ele organiza é impossível. E o objeto pode até ser baixado e impresso em 3D: o que não existe ganha um arquivo STL.

## Como o projeto evoluiu

| parte | foco | o que entrou |
|---|---|---|
| 1 | **o objeto** | gramática de peças em 3D, contradições, ficha catalográfica, termo de doação, fichário |
| 2 | **a exposição** | galeria em primeira pessoa, pedestais com etiquetas, vitrines, sombras de contato, modo exame; 3 verbos novos; palavras do complemento mudando a forma |
| 3 | **o sistema de informação** | busca, índice de assuntos, "ver também", arranjos da sala, medição real, exportação da ficha (PNG) e do objeto (STL) |

## O que a versão final acrescenta

### Consulta ao catálogo (tecla **C** ou botão "Consultar o catálogo")
- **Busca.** Texto livre em todos os campos da ficha (denominação, notas, modo de uso, procedência, assuntos, doador, tombo) combinado com filtros por função, material e época. Os resultados aparecem como lista de registros, as abas do fichário correspondentes são marcadas e, **na própria sala**, os pedestais encontrados ficam com o tampo vermelho e um marcador girando sobre o objeto. Clicar num resultado leva o visitante caminhando até ele.
- **Índice de assuntos.** Os assuntos das fichas ("Saudade — Medição", "Fim da chuva — Espera"...) são agrupados por cabeçalho, em ordem alfabética e com a contagem de objetos. Clicar num cabeçalho, no índice ou nos assuntos da ficha, faz a busca por aquele assunto.
- **Arranjo da sala.** A mesma coleção pode ser exposta de quatro maneiras: ordem de entrada, classificação (CDI), material ou época. Ao trocar o arranjo, os objetos **deslizam até os pedestais novos**, e a placa da parede do fundo passa a indicar o arranjo em uso. Organizar um acervo é também uma forma de interpretá-lo.

### Ficha catalográfica
- **Ver também.** Remissivas para até três objetos relacionados, pontuados por vocabulário em comum no complemento (com um radical simples, para "chuva" encontrar "chuvas"), mesma função, mesmo material, mesma época ou mesmo motivo (água, luz, tempo). O motivo da relação aparece ao passar o mouse.
- **Dimensões medidas, não estimadas.** O museu mede a malha real do objeto, a mesma que vai para o STL. Altura, largura e profundidade da ficha batem com o arquivo.
- **Exportação.**
  - *ficha ↓ PNG*: a ficha é redesenhada como papel pautado, com tombo, campos e remissivas, e baixada como imagem;
  - *objeto ↓ STL*: o objeto é convertido numa única malha (`buildGeometry`) e salvo em STL binário, **em milímetros e com Z para cima**, pronto para abrir num fatiador de impressão 3D.

## Interação

| ação | efeito |
|---|---|
| **W A S D** ou **↑ ↓** | andar |
| arrastar o mouse / **← →** | olhar e girar |
| roda do mouse | avançar / recuar (no exame: zoom) |
| **Enter** diante de um objeto | modo exame (girar em volta) |
| **Esc** | voltar à galeria |
| **N** / **P** | próximo / anterior objeto |
| **E** | voltar à entrada |
| **C** | consultar o catálogo (busca, índice, arranjo) |
| abas do fichário | caminhar até o pedestal |
| links na ficha | assuntos → busca; "ver também" → caminhar até o objeto |
| **＋ Doar um objeto** | termo de doação (o objeto entra na sala, no lugar certo do arranjo) |

## Técnica

- p5.js **2.x** carregado via CDN (jsDelivr). A biblioteca não está incluída no zip.
- **Modelagem (WebGL):** gramática de peças com primitivas, tubos ao longo de curvas de Bézier, cilindros orientados entre dois pontos com `rotate(ângulo, eixo)` e sólidos de revolução montados vértice a vértice como `p5.Geometry`. `buildGeometry` junta tudo numa malha para medir o objeto e exportar o STL.
- **Cena:** câmera própria em primeira pessoa (yaw/pitch, colisão) e câmera orbital no modo exame. `spotLight` nos quatro pedestais mais próximos, `createGraphics` + `texture()` para etiquetas, placa e sombras, transparência nas vitrines.
- **Texto e dados:** gerador pseudoaleatório com semente (mulberry32), em que o mesmo termo de doação sempre gera o mesmo objeto e a mesma ficha. Doações salvas no navegador (`localStorage`). Busca com normalização de acentos, índice invertido de assuntos e pontuação de similaridade para o "ver também".
- **Arquivos:**
  - `objeto.js`: gramática, contradições, motivos e desenho das peças;
  - `ficha.js`: textos e catalogação;
  - `catalogo.js`: busca, índice, "ver também", arranjos, medição e exportação;
  - `sketch.js`: galeria, câmera, acervo e interface.

## Possíveis continuações

- Acervo compartilhado entre visitantes, para que as doações de pessoas diferentes formem o mesmo museu.
- Uma segunda sala organizada por classes da CDI, com uma ala para cada classe.

## Uso de IA

Este projeto foi feito com auxílio de AI (**Claude**, da Anthropic). A IA ajudou a desenvolver o conceito e escreveu o código das três partes.
