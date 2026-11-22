---
title: "Projeto Final Parte 2: A Máscara da Morte Rubra"
tags: [AI, Claude, 2d, shader, filme, animação, música, teatro de varetas, papel recortado, Edgar Allan Poe]
collection: projeto final/Angel Mansilla/2
---

# A Máscara da Morte Rubra

Projeto final, parte 2  
Autor: Angel Mansilla  
DRE: 123691897

Eu gosto muito da obra do Edgar Allan Poe, então pro projeto final quis adaptar um conto dele que eu curto bastante, [A Máscara da Morte Rubra](https://pt.wikipedia.org/wiki/A_M%C3%A1scara_da_Morte_Rubra). Tentei trazer a visão que eu tenho desse conto: a peste matando os pobres lá embaixo, enquanto o príncipe e os amigos dele ficam trancados num castelo que ninguém consegue alcançar, fazendo um baile como se nada estivesse acontecendo, até a morte entrar mesmo assim. Fiz como um teatro de varetas, com bonecos de papel recortado que alguém segura por baixo do palco.

O filme tem 3 minutos e 10 segundos. Começa na vila morrendo da peste, daí a corte entra no castelo e vem o baile nas sete salas, o relógio de ébano que faz todo mundo parar, as doze badaladas da meia-noite e o mascarado, que vai dançando pelas salas até a sala preta, onde ele para o tempo e o príncipe e a corte morrem dançando com ele. De vez em quando a câmera desce pra baixo do palco, e quem segura os bonecos da realeza é o povo doente da vila.

## O que mudou nessa segunda entrega

- Embaixo do palco. A câmera desce algumas vezes e mostra quem segura as varetas: os camponeses doentes da vila, um por boneco, olhando pra cima. No baile um deles tosse, perde a força e fica pendurado nas varetas (o boneco lá em cima afunda junto), outro sobe do escuro, pega as varetas e o primeiro cai. Na meia-noite eles congelam junto com a corte, e na perseguição as varetas pretas do mascarado descem pro escuro sem ninguém segurando, e os camponeses se afastam delas.
- Quando a corte dança, cai poeira das frestas do palco em cima dos camponeses, e eles fecham os olhos. Na perseguição, um camponês com um toco de vela vai atrás das varetas do mascarado pra ver quem segura. Ele levanta a vela e não tem ninguém, a chama deita pro lado delas e apaga.
- Uma menina de lenço vermelho aparece na vila no começo, do lado do homem que estica o braço pro castelo. Quando ele cai, ela levanta o braço também. Lá embaixo do palco é ela quem segura o Próspero.
- O tempo para no final, mas devagar. Quando o punhal do Próspero tá a um palmo do rosto do mascarado, a cor vai sumindo, o som escorre e fica só um apito, e a câmera desce pro porão parado. Lá embaixo tá tudo congelado, a poeira fica parada no ar e só passa a barra de um manto entre as mãos dos camponeses, sem dar pra ver quem é. A única cor lá embaixo é o lenço da menina. A câmera sobe e lá em cima nada mudou. Quando o tempo volta ele segura o Próspero, e embaixo quem segura as varetas agora são mãos de osso: os camponeses sumiram e só sobraram os trapos no chão. A última valsa do Próspero e a dança macabra da corte são conduzidas por essas mãos, e quando elas se abrem todas juntas todo mundo cai, em todas as salas. No fim, depois da reverência e do manto vazio, a câmera desce até o chão do porão, a terra puxa as mãos de osso pra baixo e as varetas do mascarado, que ninguém segurava, caem no chão vazio, em cima do lenço dela.
- Depois que o véu passa lá embaixo, um preto começa a subir pelas varetas, como se estivesse contaminando elas. Primeiro nas do Próspero: ele sobe do porão até chegar nele bem na hora que ele cai. Depois nas de quem dança com o mascarado, um por um, até chegar em cada um quando as mãos de osso largam.
- O som acompanha isso: quando a câmera desce, a música e o relógio do palco ficam abafados, como se ouvisse pelo assoalho. Tem a tosse, a areia caindo, os passos do mascarado ouvidos pelo assoalho, a vela apagando, os ossos estalando, o pano passando no tempo parado e as varetas batendo na terra no final.
- Agora aparecem os braseiros. No conto não tem vela nem lustre nas salas, a luz vem de um braseiro num tripé atrás de cada vitral, então dá pra ver o fogo e o tripé pelo vidro escuro da parte de baixo da janela, e as chamas sobem por trás do vitral e acendem ele na cor de cada sala, soltando faísca. No final eles vão apagando um por um.
- Os bonecos viram a cabeça. Na badalada das dez todo mundo vira de uma vez pro relógio e congela assim, e quando o som acaba eles riem sem graça olhando um pro outro. Quando notam o mascarado, a notícia vai correndo de quem tá perto pra quem tá longe, cada um vira pra ele e se encolhe, e na perseguição as cabeças vão seguindo ele.
- A multidão abre caminho pro mascarado: quem tá no caminho dele é puxado pra trás, pro fundo do palco, e só volta depois que ele passa.
- Mudei a dança do mascarado na perseguição. Antes ele valsava com uma dama que só existia na sombra dele na parede, mas no palco parecia que ele tava só apontando, e a sombra ficava parada atrás dele. Agora ele dança sozinho: os braços abertos sobem e descem no ritmo da valsa, ele rodopia com os braços pro alto, cresce com os braços acima da cabeça e acena pra trás chamando o Próspero.
- Saíram uns pulos que tinham ficado no movimento: o braço do mascarado saltava no começo da última valsa e o tremor das mãos voltava de repente depois das badaladas.

## Como usar

Abre o `index.html` no navegador, ou carrega o ZIP no p5Front e aperta Run, daí é só clicar na cortina pra começar. Precisa de internet, porque o p5.js 2 (versão 2.3.4) vem do jsDelivr. O som é todo gerado no código, então não tem arquivo de áudio. Espaço pausa, as setas voltam ou avançam 5 segundos e R recomeça.

## Como fiz

Tudo é desenhado no canvas 2D. Cada peça de papel tem borda de tesoura, textura e uma sombra curta, e os bonecos são peças presas por tachinhas que giram em volta de um pivô. As partes com vareta seguem a dança e as soltas balançam atrasadas, então quando o relógio toca as mãos param e o resto ainda balança um pouco. Como os bonecos são chatos, pra virar a cabeça o rosto escorrega pro lado e as penas do chapéu vão pro outro.

Por cima de tudo tem um shader de filtro, feito com `createFilterShader()` da aula 10, que faz a luz colorida dos vitrais, o foco curto, o grão e a palidez nas badaladas, e os raios de luz que entram pelos vitrais são outro shader. O fogo dos braseiros é pintado a cada quadro com o próprio vidro clareado, e onde ele está atrás do vidro sai mais luz pros raios. A música, uma valsa e o Dies irae, é feita com Web Audio. Pro tempo parado o filme tem dois relógios, o do filme e o do mundo, que fica parado enquanto a câmera desce e o manto passa, e o cinza é feito com modos de mistura do canvas depois do shader. O porão é desenhado embaixo da imagem do palco: cada vareta que um boneco desenha fica anotada e continua lá embaixo até a mão de quem segura, e os braços dos camponeses dobram pra alcançar ela. Os braços de osso são montados osso por osso, cada um com o formato de osso de verdade, e a mão fechada passa os dedos na frente e por trás da vareta. O preto que sobe é uma camada de piche pintada por cima de cada vareta, da ponta de baixo até uma altura que depende do tempo, e no porão ela ganha um brilho do lado da luz pra não sumir no escuro. O código tá dividido em `papel.js` (as peças de papel), `bonecos.js`, `cenario.js` (as salas e os braseiros), `fora.js` (a vila e o rochedo), `porao.js` (embaixo do palco), `som.js` e `sketch.js`, que tem o roteiro.

## O que vem na entrega final

A história já está toda contada, então a terceira entrega é pra fechar o filme como uma apresentação de teatro de verdade:

- créditos no final feitos de papel recortado, como os bonecos, aparecendo na frente da cortina depois que ela fecha;
- legendas que dá pra desligar e um modo de tela cheia;
- um som baixinho de fogo nos braseiros, que hoje aparecem mas não fazem barulho;
- ajustar o volume dos sons entre o palco e o porão e melhorar o desempenho, porque as cenas embaixo do palco pesam mais e o filme tem que rodar liso num computador mais fraco.

## IA

Usei o Claude pra escrever o código e testar o filme. Eu dirigi: escolhi o conto, troquei o stop motion pelo teatro de varetas, desenhei a vila com o castelo inalcançável e fui pedindo e aprovando as mudanças. Nessa entrega o Claude fez os braseiros e os gestos que eu tinha planejado na parte 1, refez a dança do mascarado quando eu achei ela estranha e achou os pulos medindo o filme quadro a quadro. A ideia de parar o tempo no final foi minha. A primeira versão que o Claude fez, com fios e tesoura, eu achei explícita demais e sem mistério, então escolhi entre as ideias dele a de mostrar embaixo do palco quem segura a realeza: o povo da vila, que no final vira mãos de osso. O Claude fez essa parte e o som dela. Depois pedi mais novidades e escolhi três das ideias dele: a poeira, a vela e a menina do lenço. Depois pedi mãos de esqueleto com mais qualidade, e o Claude refez os ossos. Por último pedi um preto subindo pelas varetas depois que o véu passa, primeiro nas do príncipe e depois nas de quem dança, e o Claude fez.

## Créditos

- A Máscara da Morte Rubra (The Masque of the Red Death), de Edgar Allan Poe, 1842, domínio público: https://pt.wikipedia.org/wiki/A_M%C3%A1scara_da_Morte_Rubra
- Dies irae, canto medieval, domínio público: https://pt.wikipedia.org/wiki/Dies_irae
- Aula 10 - Shaders: https://github.com/esperanc/CreativeCoding2026/blob/main/10%20-%20Shaders/slides.md
- p5.js: https://p5js.org/
