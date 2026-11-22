---
title: Coletiva Desorganizada: a Galeria
tags: [AI, Claude, WEBGL, 3D, galeria, museu, MASP, shader, tipografia, textToPoints, imagem, pixel sorting, campo de fluxo, agentes, emergência, voronoi, noise, generative, homenagem]
collection: projeto final/VICTOR HUGO FIGUEIREDO PEREIRA DA SILVA/2
---

# Coletiva Desorganizada: a Galeria

**Autor:** Victor Hugo Figueiredo Pereira da Silva

**Projeto final, parte 2** (segunda de três entregas).

Feito com o auxílio de IA (**AI**, **Claude**).

![thumbnail](thumbnail.png)

## Da folha para o salão

Na parte 1, sete artistas digitais dividiam uma folha de papel rasgada em
territórios: uma exposição coletiva que não coube nas paredes. Na parte 2 eu
tirei as paredes. As obras agora ficam em **cavaletes de vidro** espalhados por
um salão, como os que a Lina Bo Bardi criou para o MASP: uma lâmina de vidro
fincada num bloco de concreto, a obra parecendo flutuar e a etiqueta **atrás**
dela (primeiro a gente olha, depois dá a volta e descobre de quem é). É uma
galeria sem ordem de visita, que combina com o título.

O programa é uma **visita guiada**: a câmera sai da entrada, voa até cada
cavalete, para na frente da obra, chega um passo mais perto e segue para a
próxima. Cada obra explora uma parte diferente da programação criativa que
vimos na disciplina.

O que veio da parte 1 e o que é novo:

- **A folha virou o piso.** Os territórios (melhor candidato de Mitchell,
  Voronoi e bordas rasgadas com `noise()`) são a planta baixa do salão. Cada
  cavalete fica em pé no seu território e as *invasões* dos artistas agora
  vazam pelo chão. A tecla `V` sobe a câmera para mostrar a planta.
- **As obras saíram da folha.** Cada artista pinta ao vivo na sua tela, que
  vira a textura de um plano em 3D.
- **Dois artistas novos:** Refik Anadol, pintado por um *shader*, e Kim
  Asendorf, que ordena os pixels de uma foto.
- **O título é uma obra de tipografia:** os pontos das letras viram confete
  suspenso no ar, que só forma "COLETIVA DESORGANIZADA" para quem olha da
  entrada.

## As nove obras

Nenhuma obra é copiada. De cada artista eu peguei só a **marca registrada** e
reescrevi do zero com o que vimos nas aulas.

| artista | a marca dele | como aparece na galeria | parte da disciplina |
|---|---|---|---|
| [Tyler Hobbs](https://www.tylerxhobbs.com/words/fidenza) (*Fidenza*) | fitas que seguem um campo de fluxo sem se tocar | fitas em trechos de cor, com grade de ocupação | `noise()` e campo de fluxo (aula 4) |
| [Dmitri Cherniak](https://www.dmitricherniak.com/) (*Ringers*) | um barbante esticado em volta de pinos | o barbante é esticado trecho a trecho e depois ganha cor | vetores, `atan2`, tangentes (aula 3) |
| [Manolo Gamboa Naon](https://www.behance.net/manoloide) | excesso de círculos saturados | anéis, rodas raiadas e colares de pontos | acaso moldado com `pow(random())` (aula 4) |
| [Zach Lieberman](https://www.instagram.com/zach.lieberman/) | ondas de luz em degradê | 64 faixas em seno somadas em `screen`; a onda anda | seno, cor e mistura aditiva (aulas 2 e 3) |
| [Jared Tarbell](http://www.complexification.net/gallery/machines/substrate/) (*Substrate*) | rachaduras com aquarela de areia | agentes que anotam o ângulo numa grade e renascem perpendiculares | agente que lê o próprio rastro (aula 5) |
| [Casey Reas](https://reas.com/) (*Process*) | linhas que nascem do encontro de círculos | círculos invisíveis andam; quando se tocam, uma linha liga os centros | emergência: regra local, forma global (aula 5) |
| [Ryoji Ikeda](https://www.ryojiikeda.com/) (*test pattern*) | código de barras em preto e branco | as fileiras correm para os lados e os números piscam | dado que vira tipografia e imagem (aulas 6 e 7) |
| [Refik Anadol](https://refikanadol.com/) (*Machine Hallucinations*) | "pigmento de dados" que não para de se mexer | tinta calculada pixel a pixel na placa de vídeo | *shader*: fbm com *domain warping* (aula 10) |
| [Kim Asendorf](https://kimasendorf.com/) | *pixel sorting*: a foto que derrete | os trechos claros de cada coluna têm os pixels ordenados; um scanner varre a foto | imagem: ler e ordenar pixels (aula 7) |

O salão inteiro é a parte de **3D** (aula 8), o título é a de **tipografia**
(aula 6) e o confete dele é guardado em `p5.Geometry` (aula 9). A legenda de
cada parada diz o artista, a marca e a aula de onde veio o conceito.

## Parte técnica

### O salão em WEBGL

- **Medidas em centímetros.** A folha tem 28 m por 20 m e o centro de cada obra
  fica a 1,60 m do chão, que é também a altura dos olhos da câmera. No WEBGL do
  p5 o eixo `y` aponta para baixo, então altura é `y` negativo.
- **Tela vira textura.** Cada obra é uma `p5.Image` (`createImage`) em que os
  artistas desenham direto pelo contexto 2D do canvas. No salão ela é a
  `texture()` de um `plane()`. Só mando a tela de novo para a placa de vídeo
  quando ela muda (`setModified(true)`).
- **Mipmap feito à mão.** De longe uso uma cópia da tela com um terço do
  tamanho. Sem isso as linhas finas do Tarbell e do Ikeda cintilam quando a
  câmera anda.
- **Reflexo no chão.** Desenho o piso, apago a profundidade com `clearDepth()`
  e desenho a cena de novo de cabeça para baixo (`scale(1, -1, 1)`) e quase
  transparente. Depois vem a cena de verdade.
- **Vidro.** O que é transparente é desenhado por último, do cavalete mais
  longe para o mais perto.
- **Luz.** Só os blocos de concreto recebem `ambientLight` e
  `directionalLight`. As telas ficam sem luz (`noLights()`), como caixas de
  luz, para as cores não mudarem.

### O shader do Anadol

Não existe tela: cada pixel é calculado no *fragment shader*. A base é o
`fbm` (cinco camadas de ruído, cada uma com o dobro do detalhe e metade da
força). O truque é o *domain warping*: em vez de olhar o ruído no ponto `p`,
olho em `p + fbm(p + fbm(p))`. O ruído entorta o próprio ruído e aparecem as
dobras de tinta. As cores são as três primeiras da paleta e o relevo é uma luz
falsa, calculada comparando a altura do ponto com a de dois vizinhos.

### O pixel sorting do Asendorf

A foto vem do [picsum.photos](https://picsum.photos) por URL (a semente
escolhe entre seis) num elemento de imagem com `crossOrigin`, que é o que
permite ler os pixels. Em cada coluna procuro os trechos em que o brilho passa
de um limiar, ordeno os pixels do trecho do mais escuro para o mais claro e
devolvo só aquelas duas colunas com `putImageData`. O limiar muda de coluna
para coluna com `noise()`, por isso o derretido fica irregular. Sem rede, o
modelo é uma paisagem desenhada no próprio programa.

### O título em confete (anamorfose)

`fonte.textToPoints()` dá os pontos do contorno das letras (fonte Space Mono,
também por URL). Cada ponto é colocado num plano em frente à câmera da entrada
e depois empurrado para mais perto ou mais longe **ao longo da linha que o liga
ao olho**, com um tamanho proporcional à distância. Da entrada todos se
alinham e o título aparece. De qualquer outro lugar é uma nuvem desorganizada,
e a câmera voa por dentro dela. Os quadradinhos são guardados em `p5.Geometry`
(`buildGeometry`), um por cor.

### A visita

- **Roteiro:** saindo da entrada, vou sempre ao cavalete mais próximo que
  ainda não visitei. A ordem é a dos números pintados no chão.
- **Curadoria:** depois de sorteado o ângulo de um cavalete, o programa confere
  se algum vizinho tapa a vista de quem para na frente dele; se tapar, gira
  mais um pouco.
- **Câmera:** cada parada é uma pose (posição, giro e inclinação). A viagem
  interpola as poses com uma curva suave, sobe acima dos cavaletes no meio do
  caminho e vira a cabeça antes de o corpo chegar.
- **Pintura ao vivo:** cada artista é uma função geradora (`function*`). A
  obra em frente à câmera fica pronta em uns 10 segundos; as outras continuam
  devagar, lá no fundo.
- **Mesma semente, mesma exposição:** cada tela tem o seu gerador de números
  aleatórios, então o resultado não depende de quem pintou primeiro.

### Harmonia e desordem

- **Harmonia:** uma semente, uma paleta e um campo de ruído. O mesmo campo guia
  as fitas do Hobbs, gira os cavaletes e rasga as bordas do piso. Cada tela é
  uma lupa sobre esse campo no lugar em que o cavalete está.
- **Desordem** (tecla `D`): *arrumado* (três fileiras viradas para a entrada,
  bordas retas, sem invasões), *desorganizado* (cavaletes espalhados e girados
  pelo campo) e *caos* (viram para qualquer lado, ficam tortos e as invasões
  dobram).

## O que a semente sorteia

- a paleta (Risografia, Itacoatiara, Madrugada ou Feira) e a ordem das cores;
- a posição e o ângulo dos nove cavaletes e qual artista fica em cada um;
- o campo de ruído, o rasgo das bordas e as invasões no piso;
- tudo dentro de cada tela, a tinta do shader e a foto do Asendorf;
- em que profundidade fica cada pedaço de confete do título.

A semente aparece na legenda. `?semente=913` na URL repete uma exposição.

## Controles

| ação | efeito |
|---|---|
| clique ou `→` | vai para a próxima obra |
| `←` | volta para a obra anterior |
| `1` a `9` | vai direto à obra com esse número no chão |
| mouse | vira a cabeça para olhar em volta |
| `ESPAÇO` | pausa e continua a visita |
| `V` | vista aérea: a planta do salão |
| `R` | repinta do começo a obra que está na frente |
| `F` | termina todas as pinturas de uma vez |
| `D` | nível de desordem: arrumado, desorganizado, caos |
| `N` | nova exposição (nova semente) |
| `H` | mostra ou esconde as legendas |
| `S` | salva um PNG com a semente no nome |

Sem tocar em nada, a visita anda sozinha: depois da última obra a câmera volta
à entrada, o confete forma o título de novo e a exposição é remontada com
outra semente.

## O plano da parte 1, conferido

| o que eu prometi para a 2ª entrega | o que foi feito |
|---|---|
| Refik Anadol com shader | feito: fbm com domain warping |
| tipografia com `textToPoints` | feito de outro jeito: em vez do nome de cada artista, o título da exposição em confete |
| foto vinda por URL | feito de outro jeito: em vez de todos interpretarem a foto, ela é o modelo do Asendorf |
| invasor que adota a técnica do invadido | ficou para a 3ª entrega; por enquanto as invasões vazam para o piso |

Duas ideias que eram da 3ª entrega vieram antes, porque o pedido desta etapa
foi uma galeria para percorrer: o **3D** (que agora é o salão inteiro) e a
**visita guiada**.

## Ideias para o projeto final e o que pretendo acrescentar até a 3ª entrega

A ideia do projeto é uma exposição coletiva que resume a disciplina: cada
conceito aparece como a marca de um artista, e a exposição inteira é gerada
por uma semente. A parte 1 fez a folha, a parte 2 fez o salão. Para a
3ª entrega:

- **Passeio livre:** andar pelo salão em primeira pessoa (teclado e mouse),
  sem atravessar os cavaletes. A visita guiada continua como modo padrão.
- **Curadoria com o mouse:** na vista aérea, arrastar um cavalete. O Voronoi é
  recalculado e o piso é repintado na hora.
- **Visitantes:** silhuetas que andam pelo salão, param na frente das obras e
  desviam umas das outras. São agentes com regras locais; o que emerge são as
  rodinhas em volta de algumas obras.
- **Uma escultura:** a décima obra, em 3D de verdade, à maneira de Manfred
  Mohr (arestas de cubos), modelada com `p5.Geometry` sobre um pedestal.
- **O verso explica a obra:** a câmera dá a volta no cavalete e o verso mostra
  o mecanismo (o campo de fluxo, a grade de ocupação, os círculos invisíveis
  do Reas).
- **Invasões em 3D:** o invasor adota a técnica do invadido e as obras vazam
  para fora da moldura.
- **Acabamento:** filtro final em shader (grão e vinheta) e luz própria para
  cada obra.

## Como executar

Abra o `index.html` em um navegador, ou carregue o zip no
[p5Front](https://esperanc.github.io/p5front/). O p5.js 2 vem por CDN
(`cdn.jsdelivr.net/npm/p5@2.2.3`). A fonte do título e a foto também vêm por
URL; não há imagens nem bibliotecas no zip. Sem rede para a fonte ou para a
foto o programa continua funcionando: o título é montado lendo os pixels de um
texto escrito num canvas, e o Asendorf usa a paisagem desenhada.

## Prompt utilizado

**Plano de desenvolvimento** criado a partir desse pedido:

1. **O conceito.** A parte 1 era uma exposição que não coube nas paredes;
   então a galeria da parte 2 não tem paredes. As obras ficam em cavaletes de
   vidro, à maneira dos do MASP, com a etiqueta no verso.
2. **A folha vira piso.** Reaproveitar Mitchell, Voronoi e o rasgo com
   `noise()` da parte 1, agora em centímetros, para decidir onde fica cada
   cavalete. Pintar a folha numa textura (territórios, borda rasgada, número e
   sobrenome de cada obra, invasões) e deitá-la no chão.
3. **As telas.** Portar os sete pintores da parte 1 para telas próprias
   (`p5.Image`) usadas como textura. Trocar o `random()` global por um gerador
   por tela, para a mesma semente repetir a mesma exposição.
4. **Obras que se mexem.** Lieberman e Ikeda passam a ser redesenhados a cada
   quadro enquanto a câmera está na frente deles.
5. **Dois artistas novos.** Anadol num fragment shader (fbm com domain
   warping) e Asendorf com pixel sorting sobre uma foto por URL, com uma
   paisagem desenhada como reserva.
6. **O título.** `textToPoints` com fonte por URL; os pontos viram confete em
   anamorfose, legível só da entrada. Reserva sem fonte: ler os pixels de um
   texto escrito num canvas.
7. **O salão.** Câmera e perspectiva, piso com reflexo (cena espelhada depois
   de `clearDepth()`), blocos de concreto com luz, vidro transparente
   desenhado por último e cópia pequena das telas para ver de longe.
8. **A visita.** Roteiro pelo vizinho mais próximo, poses de câmera
   interpoladas com curva suave, voo por cima dos cavaletes, parada com passo
   à frente, mouse para olhar em volta, vista aérea e legenda com o artista e
   a parte da disciplina.
9. **Desordem.** A tecla `D` da parte 1 continua: arrumado, desorganizado e
   caos mudam a planta, o ângulo dos cavaletes e as invasões.
10. **Teste.** Rodar no Chrome com a mesma captura de mensagens do p5Front
    (console, erros e promessas rejeitadas), percorrer as nove obras, testar
    todas as teclas, o redimensionamento da janela e o caso sem rede; depois
    importar o zip no próprio p5Front e conferir o console.
11. **Entrega.** p5.js versão 2 por CDN, sem biblioteca no zip; código e
    comentários em português; `index.html`, `sketch.js`, `README.md` e
    `thumbnail.png` direto na raiz do zip.

## Arquivos

- `index.html`: página que carrega o p5.js 2 e o sketch
- `sketch.js`: o código, comentado em português
- `thumbnail.png`: a vista da entrada (semente 913), com as pinturas prontas
- `README.md`: este arquivo
