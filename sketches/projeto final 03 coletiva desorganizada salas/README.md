---
title: Coletiva Desorganizada: as Salas
tags: [AI, Claude, WEBGL, 3D, galeria, museu, salas, didático, história da arte digital, shader, tipografia, imagem, pixel sorting, campo de fluxo, agentes, emergência, voronoi, noise, generative, homenagem]
collection: projeto final/VICTOR HUGO FIGUEIREDO PEREIRA DA SILVA/3
---

# Coletiva Desorganizada: as Salas

**Autor:** Victor Hugo Figueiredo Pereira da Silva

**Projeto final, parte 3** (última das três entregas).

Feito com o auxílio de IA (**AI**, **Claude**).

![thumbnail](thumbnail.png)

## Cada quadro é uma porta

Na parte 1, nove artistas digitais dividiam uma folha rasgada. Na parte 2 a
folha virou o piso de uma galeria sem paredes, com as obras em cavaletes de
vidro como os do MASP. Na parte 3 a exposição ficou **didática**: cada quadro
é uma porta. **Clicando na obra**, a visita entra na **sala do artista**, uma
sala de museu que também é uma aula sobre ele.

Cada sala tem quatro paredes, e a câmera passa por cinco estações:

| estação | parede | o que mostra |
|---|---|---|
| 1 · a obra | fundo | a obra grande, o nome do artista pintado na parede e a ficha (de onde ele é, a obra de referência, a marca dele e a aula da disciplina) |
| 2 · a ideia | esquerda | o conceito em uma frase e em dois parágrafos, para quem nunca ouviu falar do artista |
| 3 · no código | direita | **o mecanismo ao vivo** (o que a obra esconde, animado) e as características do código, com um trecho dele |
| 4 · onde e quando | da porta | onde o artista ganhou relevância e uma linha do tempo |
| 5 · nos slides | da porta | os slides da disciplina em que o assunto aparece (aula e título do slide), com os links |

Depois da última estação, a visita sai pela porta e volta para a galeria,
parada em frente ao mesmo quadro.

## As nove salas

| sala | obra de referência | o mecanismo ao vivo (parede "no código") | slides citados |
|---|---|---|---|
| **Tyler Hobbs** | *Fidenza* (2021) | as setas do campo de `noise()`, as fitas crescendo e a grade de ocupação que as faz parar | aula 1 «A programação criativa hoje» e «Experimento com AI:»; aula 4 «Campos de fluxo» e «`noiseSeed()`» |
| **Dmitri Cherniak** | *Ringers* (2021) | pinos que se mexem e o barbante recalculado: tangente externa ou interna conforme o lado (um pino troca de lado a cada 3 s) | aula 3 «Coordenadas polares», «O caminho de volta: cartesiano → polar» e «Direção» |
| **Manolo Gamboa Naon** | *cllm* (2020) | o histograma de `random()` contra `pow(random(), 1.8)` e a curva do raio que diminui | aula 1; aula 4 «Moldando a distribuição»; aula 3 «Distribuindo pontos num círculo»; aula 5 «Empacotamento» |
| **Zach Lieberman** | *Chrome Waves* (2023) | as mesmas três ondas desenhadas do jeito normal e no modo `screen` | aula 1 (openFrameworks); aula 3 «Coordenadas polares»; aula 2 «Cores»; aula 7 «`blendMode()`» |
| **Jared Tarbell** | *Substrate* (2003) | a grade que guarda o ângulo de cada rachadura (a cor é a direção) e o renascimento a 90° | aula 1; aula 5 «Ingredientes», «Ler o próprio rastro» e «Os ângulos possíveis» |
| **Casey Reas** | série *Process* (2004–2010) | lado a lado: os círculos invisíveis com as linhas do encontro e o rastro que eles deixam | aula 1 (Processing); aula 2 «Processing e seus derivados»; aula 5 «Emergência por deposição» e «Mostrar o mecanismo» |
| **Ryoji Ikeda** | *test pattern* (2008–) | a fileira de barras com as larguras, o deslocamento `x0 = −(t · vel mod total)` e os dígitos pseudo-aleatórios | aula 4 «Pseudo-aleatório»; aula 5 «Módulo, em uma linha»; aula 6 «O texto como material» |
| **Refik Anadol** | *Unsupervised* (2022) | o próprio shader em três etapas: só o fbm, o fbm entortado uma vez e a obra | aula 1; aula 10 «O laço que não existe» e «O que pedir»; aula 4 «Oitavas» |
| **Kim Asendorf** | *ASDFPixelSort* (2010) | uma coluna da foto ampliada, o brilho de cada pixel, o limiar e o `sort` acontecendo troca a troca | aula 7 «`loadImage()` é assíncrono», «O array `pixels`», «De cor para brilho» e «Escrevendo em `pixels`» |

Cherniak e Ikeda não aparecem nos slides; a sala deles diz isso e aponta as
aulas em que está a matemática que eles usam. Cada título citado foi conferido
no `slides.md` da aula correspondente (o teste baixa os slides e procura o
título).

Nenhuma obra é copiada: de cada artista a exposição pega só a **marca
registrada** e a reescreve com o que vimos nas aulas.

## Parte técnica

### Só se desenha o que aparece

Foi o pedido principal desta etapa: as salas não podiam deixar o programa
pesado.

- **A sala substitui a galeria.** Com uma sala aberta, o `draw()` chama
  `cenaSala()` no lugar de `cena()`: o salão, os nove cavaletes, os reflexos e
  o confete do título nem são desenhados. Os outros oito artistas param de
  pintar; só o dono da sala continua.
- **Texturas sob demanda.** Os painéis de uma sala são pintados na hora em
  que se entra nela. As mesmas `p5.Image` servem para todas as salas: entrar
  em outra só repinta o que já existe, não cria memória nova.
- **Cone de visão.** `visivel(x, y, z, r)` testa se a esfera que envolve um
  objeto cai dentro do campo de visão da câmera: o ângulo entre a direção do
  olhar e a direção até o objeto precisa ser menor que meia diagonal da tela
  mais o tamanho angular da esfera. O que reprova é pulado. Vale para as
  paredes e as peças da sala e também para os cavaletes da galeria (de costas
  para o salão, nenhum é desenhado).
- **Mecanismo parado quando ninguém olha.** O mecanismo ao vivo só é
  redesenhado e reenviado para a placa de vídeo nos quadros em que a parede
  dele aparece. Na galeria, obra fora da vista não recebe textura nova.

O teste mede 60 fps na galeria e em todas as nove salas.

### O clique no quadro

Para saber em que quadro o mouse está, o programa faz a mesma conta de
perspectiva que a placa de vídeo faz. `mundoDoQuadro()` leva os quatro cantos
da obra para o mundo, repetindo as transformações do cavalete (`rotateZ`,
`rotateY`, `translate`) na ordem certa, e `naTela()` projeta cada canto na
janela: divide pela profundidade e multiplica pela tangente da abertura da
câmera. Se o mouse cai dentro do quadrilátero (a regra do raio, a mesma
`dentro()` da parte 1), o cursor vira a mãozinha e o clique abre a sala. A
conta foi conferida contra o `worldToScreen()` do p5. Clique fora de qualquer
quadro continua sendo "próxima obra", como na parte 2.

Na sala é igual: `naPeca()` projeta os cantos dos painéis. Clicar numa parede
leva até ela; clicar na porta (ou na placa SAÍDA) volta para a galeria.

### A sala

- **Medidas e paredes.** A sala tem 9 m por 10 m e 4,3 m de pé-direito. Cada
  parede é descrita por um centro e um giro; `naParede(parede, lx, y, fora)`
  dá o ponto do mundo que está a `lx` cm ao longo dela, na altura `y` e a
  `fora` cm para dentro da sala. Os painéis, a obra, a porta e as poses da
  câmera saem todos dessa função.
- **Luz.** As paredes, o chão e o teto recebem `ambientLight` e duas
  `pointLight` no teto, o que dá volume à sala. Os painéis e a obra ficam sem
  luz, como caixas de luz, para o texto e as cores não mudarem. A cor das
  paredes é a cor do território do artista na planta.
- **O chão** é o território do artista recortado da folha da parte 1.
- **Câmera.** Cada estação enquadra um retângulo da parede na distância em
  que ele cabe na janela (a mesma ideia de `o.dist` na galeria). A viagem de
  uma estação à outra usa as poses interpoladas com curva suave da parte 2; a
  cabeça vira antes de o corpo chegar. O mouse continua olhando em volta, mas
  com metade da força, para não atrapalhar a leitura.
- **Passagem.** Entre a galeria e a sala, uma cortina preta (um `div` com
  transparência) escurece, a troca acontece no escuro e a cortina clareia.

### Os painéis de texto

Cada painel é uma `p5.Image` pintada pelo contexto 2D do canvas, como as
telas dos artistas. O truque é `setTransform(L, 0, 0, L, 0, 0)`: com ele, uma
unidade do desenho vale 1 cm da parede, então os tamanhos de letra estão em
centímetros. A função `bloco()` quebra o texto em linhas medindo cada palavra
com `measureText`, e trechos entre crases saem em fonte de código, na cor de
destaque. `cabe()` procura o maior tamanho de letra com que o painel inteiro
cabe na altura: mede sem desenhar, diminui 6% e tenta de novo. A cor de
destaque vem da cor do território, escurecida até dar contraste com o papel.

Os textos de todos os artistas ficam num objeto só, `TEXTOS`, separados do
código que desenha.

### Os mecanismos ao vivo

Cada artista tem uma função `demo` que desenha num canvas o que a obra
esconde. Várias reaproveitam o código da própria obra: a do Cherniak usa a
mesma `tangentes()` do barbante (que saiu de dentro de `barbante()` para
isso), a do Asendorf usa o mesmo `modeloVivo()` e o mesmo limiar com
`noise()`, a do Ikeda usa a mesma conta dos dígitos. O Anadol não precisa de
canvas: o shader ganhou um `uniform uEtapa`, e a sala desenha três planos
com as etapas 0, 1 e 2 (na galeria a obra usa a etapa 3, a completa).

## O que a semente sorteia

O mesmo da parte 2: a paleta, a planta do salão, qual artista fica em cada
cavalete, tudo dentro de cada tela, a tinta do shader e a foto do Asendorf. Na
parte 3 a semente também decide a cor de cada sala (a cor do território), o
chão dela e o sorteio dos mecanismos ao vivo. `?semente=913` na URL repete
uma exposição.

## Controles

Na galeria:

| ação | efeito |
|---|---|
| clique no quadro | entra na sala do artista |
| `E` | entra na sala da obra da vez |
| clique fora ou `→` | vai para a próxima obra |
| `←` / `1` a `9` | obra anterior / vai direto à obra com esse número no chão |
| mouse | vira a cabeça para olhar em volta |
| `ESPAÇO` | pausa e continua a visita |
| `V` | vista aérea: a planta do salão |
| `R` / `F` | repinta a obra da frente / termina todas as pinturas |
| `D` / `N` | nível de desordem / nova exposição |
| `H` / `S` | legendas / salva um PNG |

Na sala:

| ação | efeito |
|---|---|
| clique numa parede | vai até ela |
| clique ou `→` | próxima parede (depois da última, volta à galeria) |
| `←` / `1` a `5` | parede anterior / vai direto à estação |
| clique na porta, `ESC` ou `G` | volta à galeria, em frente ao mesmo quadro |
| links no canto (parede dos slides) | abrem os slides da aula numa aba nova |
| `R`, `F`, `H`, `S` | como na galeria |

## O plano da parte 2, conferido

O pedido desta etapa foi deixar a exposição didática, com uma sala por
artista. Por isso as salas vieram antes de outras ideias prometidas.

| o que eu prometi para a 3ª entrega | o que foi feito |
|---|---|
| o verso do cavalete explica a obra | feito de outro jeito: a parede "no código" de cada sala mostra o mecanismo ao vivo |
| luz própria para cada obra | feito de outro jeito: cada sala tem a cor e a luz dela |
| passeio livre em primeira pessoa com colisão | não feito: a visita continua guiada, e nas salas anda-se por cliques |
| curadoria com o mouse na vista aérea | não feito |
| visitantes (agentes em silhueta) | não feito |
| escultura à maneira de Manfred Mohr | não feito |
| invasões em 3D e filtro final em shader | não feito |

## O projeto inteiro

A ideia do projeto foi uma exposição coletiva que resume a disciplina, em que
cada conceito aparece como a marca de um artista e a exposição inteira sai de
uma semente.

- **Parte 1:** a folha rasgada em territórios (melhor candidato de Mitchell,
  Voronoi e `noise()`), com sete artistas pintando ao vivo e invadindo os
  vizinhos.
- **Parte 2:** a galeria em WEBGL, com cavaletes de vidro, reflexo no chão,
  dois artistas novos (shader e pixel sorting), o título em confete com
  `textToPoints` e a visita guiada.
- **Parte 3:** as salas, em que cada artista explica o próprio conceito, o
  código e a história, e manda o visitante de volta aos slides da disciplina.

## Como executar

Abra o `index.html` em um navegador, ou carregue o zip no
[p5Front](https://esperanc.github.io/p5front/). O p5.js 2 vem por CDN
(`cdn.jsdelivr.net/npm/p5@2.2.3`). A fonte do título e a foto também vêm por
URL; não há imagens nem bibliotecas no zip. Sem rede o programa continua
funcionando (título lido de um canvas, paisagem desenhada no lugar da foto);
só os links para os slides precisam de internet.

## Prompt utilizado

**Plano de desenvolvimento**

1. **Ler os slides.** Baixar o `slides.md` das aulas 1 a 10 e anotar, para
   cada artista, onde ele aparece (aula 1) e em que slides está a técnica que
   ele usa. Separar o que é fato dos slides do que vem dos sites dos artistas.
2. **Os textos.** Para cada artista: de onde é, a obra de referência, a ideia
   em uma frase e em dois parágrafos, três ou quatro características do
   código, um trecho curto, onde e quando ganhou relevância (linha do tempo) e
   os slides citados, com o motivo de cada um. Tudo num objeto `TEXTOS`.
3. **O clique.** Projetar os cantos de cada quadro na janela (`naTela`,
   `mundoDoQuadro`) e testar o mouse dentro do quadrilátero; conferir contra
   o `worldToScreen()` do p5. Cursor de mãozinha e legenda de convite.
4. **A sala.** Quatro paredes descritas por centro e giro, peças penduradas
   com `naParede()`, luz só nas paredes, chão recortado da folha da parte 1,
   cinco estações de câmera e a cortina preta na passagem.
5. **Só o que aparece.** A sala substitui a galeria no `draw()`, os outros
   artistas param de pintar, as texturas da sala são feitas na entrada e
   reaproveitadas, e um teste de cone de visão pula o que está fora da
   câmera, na sala e na galeria.
6. **Os painéis.** Texto com quebra de linha medida, trechos de código em
   outra fonte, tamanho de letra que se ajusta à altura e cor de destaque com
   contraste garantido.
7. **Os mecanismos ao vivo.** Uma função por artista mostrando o que a obra
   esconde, reaproveitando o código da obra sempre que possível; no Anadol, o
   shader em três etapas com um `uniform` novo.
8. **Teste.** No Chrome, com a mesma captura de mensagens do p5Front:
   entrar nas nove salas clicando no quadro, passar pelas cinco paredes,
   sair pela porta, pelo `ESC` e pela seta, clicar numa parede, redimensionar
   a janela, conferir que na sala só a obra dela é desenhada e que peças fora
   da vista são puladas, medir os fps, baixar os slides para conferir cada
   título citado e rodar de novo o teste completo da parte 2 (teclas,
   desordem, vista aérea, sem rede).
9. **Entrega.** p5.js versão 2 por CDN, código e comentários em português,
   `index.html`, `sketch.js`, `README.md` e `thumbnail.png` direto na raiz do
   zip.

## Arquivos

- `index.html`: página que carrega o p5.js 2 e o sketch
- `sketch.js`: o código, comentado em português (as salas estão no fim, a
  partir de "AS SALAS (parte 3)")
- `thumbnail.png`: dentro da sala do Zach Lieberman (semente 913), com a obra
  ao fundo e a parede do código à direita
- `README.md`: este arquivo
