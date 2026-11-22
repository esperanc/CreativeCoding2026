---
title: O planeta que cria raízes
tags: [AI, ChatGPT, p5.js, WEBGL, 3D, memória, transformação, constelação, interação, persistência, natureza]
collection: projeto final/Henrique Kezen V. H. Leite/2
---

# O planeta que cria raízes

**Autor:** Henrique Kezen V. H. Leite  
**Produzido com auxílio de AI — ChatGPT.**

## Conceito

Na primeira etapa, o planeta transformava ações em estrelas e guardava a relação apenas no céu. Nesta segunda entrega, a memória passa a modificar também a matéria. Cada encontro deixa duas marcas simultâneas: uma estrela na constelação e uma forma de vida ou de erosão sobre o planeta.

- uma **visita** acende uma estrela branca e faz nascer um líquen;
- observar a rosa acende uma estrela rosada e rompe o solo com um broto;
- abrir a redoma acende uma estrela dourada e espalha uma raiz;
- liberar a chuva acende uma estrela azul e grava um veio de água no planeta.

A inspiração continua vindo da ideia de “cativar” de *O Pequeno Príncipe*, sem reproduzir personagens ou cenas do livro. O vínculo deixa de ser apenas lembrança: ele passa a ter consequências visíveis, permanentes e diferentes conforme a maneira como o visitante se relaciona com o pequeno mundo.

## O que foi acrescentado na segunda entrega

A base técnica da primeira etapa foi reaproveitada e refatorada, mantendo planeta, rosa, redoma, chuva, câmera, shader e memória persistente. Todo o conceito visual da etapa, os textos, o README, os metadados e a thumbnail foram produzidos novamente.

O principal acréscimo é um sistema procedural de transformação da superfície. As marcas não são imagens ou modelos: são construídas em tempo real com cilindros, toros, elipsoides e esferas do p5.js. Suas posições são derivadas deterministicamente de cada memória, portanto o mesmo histórico sempre produz o mesmo planeta.

As transformações crescem diante do visitante quando uma ação acontece:

1. a estrela surge no espaço;
2. a ligação com a estrela anterior é desenhada;
3. a consequência correspondente se espalha pela superfície;
4. ao atualizar ou reabrir a página, céu e matéria reaparecem no mesmo estado.

O número visual de marcas de cada tipo é limitado para manter a composição legível e o desempenho estável. O histórico completo continua preservado.

## Interação

- **Arrastar:** gira a câmera ao redor do planeta.
- **Roda do mouse ou pinça:** aproxima e afasta a câmera.
- **Aproximar-se da rosa:** enquadra a redoma. Observar por cerca de dois segundos cria uma memória rosada e um broto.
- **Abrir/fechar redoma:** retira ou devolve a proteção. A primeira abertura da visita cria uma estrela e uma raiz douradas.
- **Deixar chover:** libera as gotas suspensas. A primeira chuva da visita cria uma estrela azul e um veio azul-turquesa. A rosa só desperta quando a redoma está aberta.
- **Ver o planeta:** retorna ao enquadramento geral para observar a constelação e as marcas.
- **Recomeçar o planeta:** após confirmação, apaga a memória local e reinicia a experiência.

Cada ação gera no máximo uma memória por visita. Uma nova visita só é reconhecida depois de aproximadamente 30 minutos; atualizar a página não duplica estrelas nem transformações.

## Persistência e privacidade

O estado existe apenas no `localStorage` do navegador. Nenhum dado é enviado a servidores. São preservados a sessão atual, o horário da última visita, a sequência cronológica das memórias, as posições 3D e as ações já realizadas.

Os dados carregados são validados antes do uso. Conteúdo ausente, incompatível ou corrompido é substituído por um estado válido sem interromper o sketch. Se o armazenamento local estiver bloqueado, a experiência ainda funciona durante a sessão e informa que as mudanças não poderão ser guardadas.

## Construção técnica

- p5.js **2.2.3** carregado por CDN; a biblioteca não está incluída no ZIP;
- `createCanvas(..., WEBGL)` para toda a cena tridimensional;
- primitivas do p5.js para planeta, árvore, rosa, redoma, gotas, estrelas e transformações;
- `buildGeometry()` para reunir as geometrias estáticas;
- shader de vértices para mover milhares de gotas com baixo custo;
- `camera()` e `perspective()` para a câmera orbital;
- posições determinísticas derivadas de cada memória;
- interpolação sobre a esfera para raízes e veios acompanharem a curvatura do planeta;
- `localStorage` com validação e recuperação segura;
- suporte a mouse, toque, pinça e telas compactas.

O sketch não carrega imagens, texturas ou modelos externos.

## Caminho para a terceira entrega

Na etapa final, pretendo transformar a passagem do tempo real em parte da obra. Períodos de ausência poderão modificar a umidade, a cor e a postura da vegetação sem apagar as marcas construídas. Diferentes combinações de chuva, abertura e observação deverão produzir trajetórias visuais mais distintas, fazendo cada histórico resultar em um planeta particular.

Também pretendo refinar a integração entre constelação e superfície, iluminação, materiais, transições, desempenho e, se o ambiente de entrega permitir, uma paisagem sonora discreta. Não haverá placar, vitória ou derrota: a versão final continuará sendo um retrato da relação criada.

## Arquivos

- `index.html`: estrutura da experiência e carregamento do p5.js por CDN;
- `style.css`: identidade visual e adaptação para telas pequenas;
- `sketch.js`: cena WEBGL, memória, constelação e transformação procedural;
- `thumbnail.png`: captura representativa desta segunda etapa;
- `README.md`: conceito, instruções, planejamento e prompt.

## Validação

- `sketch.js` passou na análise sintática com `node --check`;
- a cena foi executada em Chromium com WebGL por software e p5.js 2.2.3;
- visita, observação, abertura e chuva foram acionadas na mesma sessão;
- o contador chegou a quatro memórias sem duplicação;
- líquen, broto, raiz e veio apareceram junto à constelação;
- a cópia local do p5.js usada apenas no teste foi removida antes do empacotamento;
- o ZIP final contém somente os cinco arquivos descritos acima.

## Prompt da segunda entrega

```markdown
Crie a segunda entrega do projeto final de programação criativa, em p5.js versão 2 e WEBGL, evoluindo o código da primeira entrega “O planeta que se lembra de você”. O novo trabalho deve se chamar “O planeta que cria raízes”.

Reaproveite a base técnica útil da etapa anterior — planeta 3D, rosa, redoma, chuva, câmera orbital, shader, constelação e persistência —, mas produza uma nova etapa com novo conceito visual, novos textos, novo README, novos metadados e nova thumbnail. A coleção deve ser `projeto final/Henrique Kezen V. H. Leite/2`. O README deve identificar o uso de AI e ChatGPT.

O céu já se lembra das ações; agora a matéria do planeta deve responder. Cada memória persistente deve produzir também uma transformação procedural na superfície: visita gera líquen, observação da rosa gera broto, abertura da redoma gera raiz dourada e chuva gera veio azul. A estrela e a transformação devem nascer de forma gradual e permanecer iguais depois de atualizar a página.

As marcas precisam acompanhar a curvatura do planeta, ter posições determinísticas derivadas das memórias e ser construídas apenas com código e primitivas do p5.js, sem imagens, texturas ou modelos. Preserve a regra de uma ação de cada tipo por visita, o intervalo de 30 minutos para uma nova visita, a validação do localStorage e o comando de reinicialização com confirmação.

Mantenha a atmosfera contemplativa inspirada na ideia de cativar de O Pequeno Príncipe, sem reproduzir personagens ou cenas. Evite gamificação, placares, barras, aparência de painel tecnológico e condições de vitória. A transformação deve ser percebida diretamente na paisagem.

Use p5.js 2.2.3 hospedado em CDN e não inclua a biblioteca no ZIP. Garanta funcionamento responsivo com mouse e toque. Entregue somente `index.html`, `style.css`, `sketch.js`, `README.md` e `thumbnail.png`, empacotados em um novo arquivo ZIP independente da primeira entrega.
```
