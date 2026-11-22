---
title: Catálogo do que Não Existe - Sala 1
collection: projeto final/Nicole Cardozo/2
tags: [AI, Claude, WebGL, modelagem, gramática generativa, museu, galeria 3D, primeira pessoa, catalogação, ciência da informação, texto generativo, projeto final]
---
author: Nicole Cardozo dos Santos
description: Um museu de objetos impossíveis, agora com uma galeria navegável. O visitante anda entre pedestais, lê as fichas catalográficas e doa novos objetos, que o museu modela em 3D e expõe.
keywords: [AI, Claude, WebGL, modelagem, gramática generativa, museu, galeria 3D, primeira pessoa, catalogação, ciência da informação, texto generativo, projeto final]
collections: ["projeto final/Nicole Cardozo/2"]
thumbnail: thumbnail.png

# Catálogo do que Não Existe — Sala 1

**Projeto final · parte 2 de 3: a exposição** · feito com auxílio de AI (Claude)

Um museu de objetos impossíveis. Cada objeto foi "doado" por alguém que descreveu **para que ele serve**: medir a saudade, esperar o fim da chuva, consertar uma amizade rachada. O museu fabrica o objeto em 3D, dá a ele pelo menos uma **contradição** que o torna inutilizável e o cataloga com uma **ficha catalográfica**.

Na parte 1, os objetos eram vistos um de cada vez. Na parte 2, o acervo virou uma **exposição**: uma sala em que o visitante caminha entre os pedestais.

## O que mudou da parte 1 para a parte 2

### A galeria
- **Sala navegável em primeira pessoa.** Os objetos ficam em pedestais alternados dos dois lados de um corredor. A sala cresce conforme o acervo cresce.
- **Ficha por proximidade.** Ao parar diante de um pedestal, a ficha daquele objeto aparece na coluna da direita. Longe de tudo, aparece o guia da sala.
- **Modo exame.** Diante de um objeto, Enter (ou o botão na ficha) troca para uma câmera que gira em volta dele. Esc volta à galeria.
- **Fichário como mapa.** Clicar numa aba leva o visitante caminhando até o pedestal correspondente.
- **Etiquetas nos pedestais.** Cada pedestal tem uma etiqueta com tombo, classificação, denominação, material e época. Ela é desenhada uma vez num `createGraphics` e aplicada como textura.
- **Vitrines.** Objetos frágeis (de vidro, papel ou cera, ou com conservação "frágil") ficam numa caixa de vidro.
- **Sombras de contato.** Uma mancha difusa sob cada objeto, feita como textura radial, para que ele pareça pousado no pedestal.
- **Iluminação de museu.** Um foco (`spotLight`) do teto sobre cada um dos quatro pedestais mais próximos do visitante, mais luz ambiente baixa. A placa da sala fica na parede do fundo.
- **Doações entram na sala.** Um objeto doado ganha um pedestal novo no fim do corredor, "cresce" sobre ele, e a câmera leva o visitante até lá.

### A gramática dos objetos
- **Três verbos novos**, cada um com sua estrutura:
  - *consertar* → sargento em C com fuso rosqueado apertando um remendo mal encaixado;
  - *esperar* → ampulheta torneada entre dois tampos, com um fio de areia parado no ar;
  - *dividir* → balança de dois pratos que nunca se equilibra.
- **Duas contradições novas:** uma *haste transversal* que atravessa o objeto sem fixação e uma peça *montada ao contrário*.
- **As palavras do complemento agora mudam a forma.** Antes, o complemento só alterava a semente. Agora algumas palavras deixam marcas visíveis, registradas também nas notas da ficha:
  - água (*chuva, mar, lágrima, rio...*) → gotas de vidro penduradas que nunca caem;
  - luz (*sol, manhã, agosto, verão...*) → hastes finas irradiando do topo;
  - tempo (*saudade, infância, domingo, férias...*) → pátina esverdeada sobre o metal.
- **O tamanho do complemento estica o objeto.** Frases longas geram objetos mais altos; frases curtas, objetos mais baixos.

## Interação

| ação | efeito |
|---|---|
| **W A S D** ou **↑ ↓** | andar |
| arrastar o mouse / **← →** | olhar e girar |
| roda do mouse | avançar / recuar (no exame: zoom) |
| **Enter** diante de um objeto | modo exame (girar em volta) |
| **Esc** | voltar à galeria |
| **N** / **P** | ir ao próximo / anterior objeto |
| **E** | voltar à entrada |
| abas do fichário | caminhar até o pedestal |
| **＋ Doar um objeto** | termo de doação (o objeto entra na sala) |

## O que pretendo acrescentar na parte 3: o sistema de informação

- **Busca no acervo** por verbo, material, época, assunto e doador, como num catálogo de biblioteca. Os resultados acendem os pedestais correspondentes na sala.
- **Índice de assuntos navegável.** Clicar em "Saudade — Medição" na ficha mostra todos os objetos ligados à saudade.
- **"Ver também".** Relações entre objetos com palavras em comum no complemento, ou com o mesmo verbo ou material.
- **Exportação.** Baixar a ficha como imagem e o objeto em **STL**, para que o "objeto que não existe" possa ser impresso em 3D.
- **Segunda sala** (se der tempo), organizada pela CDI: cada classe da Classificação Decimal do Inexistente numa ala própria.

## Técnica

- p5.js **2.x** carregado via CDN (jsDelivr). A biblioteca não está incluída no zip.
- Modo `WEBGL`. Modelagem por gramática de peças: primitivas, tubos ao longo de curvas de Bézier, cilindros orientados entre dois pontos com `rotate(ângulo, eixo)` e sólidos de revolução montados vértice a vértice como `p5.Geometry`.
- Câmera própria em primeira pessoa (`camera()` com yaw e pitch, colisão com pedestais e paredes) e câmera orbital no modo exame.
- `createGraphics` + `texture()` para etiquetas, placa da sala e sombras de contato. `spotLight`, `pointLight`, `directionalLight`, `specularMaterial`, transparência nas vitrines.
- Gerador pseudoaleatório com semente (mulberry32): o mesmo termo de doação sempre gera o mesmo objeto e a mesma ficha. As doações ficam salvas no navegador (`localStorage`).
- Arquivos: `objeto.js` (gramática, contradições, motivos e desenho das peças), `ficha.js` (textos e catalogação), `sketch.js` (galeria, câmera, acervo e interface).

## Uso de IA

Este projeto foi feito com auxílio de AI (**Claude**, da Anthropic). A IA ajudou a desenvolver o conceito e escreveu o código das partes 1 e 2.
