---
title: Uma viagem pelo Japão
tags: [ai, generative, claude]
collection: projeto final/Rafaella Lenzi/3
---

Autora: Rafaella Lenzi Romano

# Uma viagem pelo Japão

Um curta feito em p5.js sobre a minha viagem ao Japão. Uma viajante passa por Tokyo, Kyoto, Nara, Osaka e Hiroshima, e cada cidade tem a sua música. No fim, ela senta num banco à beira do rio em Hiroshima.

Além de assistir, dá para parar o filme a qualquer momento e explorar a cidade: andar com a personagem pela rua e interagir com o que tem em volta.

## As cidades

- **Tokyo:** uma rua com neon à noite e chuva fina, o chão molhado refletindo os letreiros, lanternas de papel atravessando a rua, máquinas de venda, bicicletas estacionadas, postes com fios, um trem passando no viaduto e a Tokyo Tower no fim
- **Kyoto:** o túnel de torii do Fushimi Inari, com as raposas de pedra, e depois uma rua de casas machiya com cercas de bambu e folhas de bordo no chão, pessoas de quimono e uma barraca de omikuji, até a pagoda Yasaka
- **Nara:** lanternas de pedra, cervos, ginkgos com o chão coberto de folhas amarelas, pinheiros japoneses, o lago com o reflexo da pagoda, o Nandaimon e o Todai-ji
- **Osaka:** o canal de Dotonbori, com os letreiros refletidos na água, lanternas ao longo do canal, gente no calçadão, uma barraca de takoyaki, máquinas de gashapon, um polvo gigante, um maneki-neko acenando e um barco passando
- **Hiroshima:** o Parque da Paz no fim de tarde. A caminhada começa no Monumento da Paz das Crianças e segue à beira do rio, com a Cúpula da Bomba Atômica do outro lado, sebes de oleandro, lanternas flutuando e o Cenotáfio

## Como assistir

- **Clique ou espaço:** começa o filme, depois pausa e continua
- **1 a 5:** vai direto para uma cidade (também funciona na tela inicial)
- **← →:** cidade anterior ou próxima
- **Na pausa:** clicar na linha do tempo, embaixo, pula para aquele momento
- **Arrastar o mouse:** gira a câmera em volta da personagem
- **Roda do mouse:** aproxima ou afasta
- **R:** volta a câmera para trás dela
- **C:** troca para a câmera automática, com planos já definidos para cada cidade
- **E:** para o filme e entra no modo explorar
- **F:** tela cheia

O filme se ajusta ao tamanho da janela e, quando termina, volta para a tela inicial.

## Explorando as cidades

Com **E**, o filme congela e a personagem fica no mesmo lugar, mas agora quem controla é você. No lugar da música toca o som ambiente da cidade (chuva, vento, o rio, passarinhos), feito no próprio código. **E** de novo volta para o filme de onde ele parou.

- **W A S D ou setas:** andar e virar
- **Arrastar o mouse:** gira a câmera
- **Espaço:** interage com o que estiver perto (aparece uma dica na tela)
- **T:** tira uma foto, que vai para a pasta de downloads
- **1 a 5:** vai para outra cidade

O que dá para fazer em cada cidade:

- **Tokyo:** pegar um guarda-chuva transparente, comprar uma bebida na máquina de venda, beber e jogar a lata no lixo de recicláveis
- **Kyoto:** rezar no santuário das raposas (duas reverências, duas palmas e mais uma reverência), tirar a sorte na omikuji e amarrar o papel no varal
- **Nara:** comprar biscoitos, fazer uma reverência para os cervos (eles respondem), dar comida na mão e fazer carinho no cervo que passa a te seguir
- **Osaka:** comprar takoyaki e comer um por um, girar uma máquina de gashapon e abrir a cápsula
- **Hiroshima:** sentar em qualquer banco, soltar uma lanterna no rio, tocar o sino do Monumento da Paz das Crianças e deixar um tsuru de papel

## Escolhendo o trecho de cada música

Cada cidade toca só um trecho da sua música (normalmente o refrão), e a cidade dura o tempo desse trecho. Os tempos ficam na tabela `SONGS`, no topo do arquivo.

Para escolher os tempos, mude `TUNE` para o nome de uma cidade (por exemplo, `const TUNE = 'Osaka';`). Isso abre uma tela com a onda da música, onde dá para marcar o início (I) e o fim (O), ouvir como vai ficar no filme (P) e copiar a linha para a tabela `SONGS` (C). No final, volte `TUNE` para `null`.

Para ouvir o refrão em loop no modo explorar, em vez do som ambiente, mude `EXPLORE_MUSIC` para `true`.

## O que mudou nesta entrega

- Paisagens mais detalhadas em todas as cidades: chuva e reflexos em Tokyo, folhas no chão em Kyoto e Nara, cercas de bambu, pinheiros, lanternas, barracas, gente em Osaka e flores em Hiroshima
- Dá para pular para qualquer cidade ou momento do filme, pelo teclado ou clicando na linha do tempo durante a pausa
- O modo explorar, que transforma cada cidade num mini mundo com interações próprias, incluindo a máquina de venda de Tokyo
- Os pedestres desviam da personagem em vez de atravessá-la, e a rua de Tokyo ficou menos lotada
- Hiroshima começa mais para trás, com o Monumento da Paz das Crianças enquadrado
- A câmera não começa mais num ângulo estranho quando o filme recomeça, e agora acompanha a personagem quando ela vira

## Músicas

- Tokyo: Meiko, "Fantasy"
- Kyoto: Narpy, "Cherry Blossoms"
- Nara: "Always With Me" (A Viagem de Chihiro)
- Osaka: Miki Matsubara, "Stay With Me"
- Hiroshima: Ryuichi Sakamoto, "Merry Christmas, Mr. Lawrence"

Os arquivos mp3 não estão incluídos no projeto. Eles precisam ficar ao lado do sketch com os nomes `tokyo.mp3`, `kyoto.mp3`, `nara.mp3`, `osaka.mp3` e `hiroshima.mp3`.
