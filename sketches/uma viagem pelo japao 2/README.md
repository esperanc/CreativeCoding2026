---
title: Uma viagem pelo Japão
tags: [ai, generative, claude]
collection: projeto final/Rafaella Lenzi/2
---

Autora: Rafaella Lenzi Romano

# Uma viagem pelo Japão

Um curta feito em p5.js sobre a minha viagem ao Japão. Uma viajante passa por Tokyo, Kyoto, Nara, Osaka e Hiroshima, e cada cidade tem a sua música. No fim, ela senta num banco à beira do rio em Hiroshima.

## As cidades

- **Tokyo:** uma rua com neon à noite, cheia de gente, máquinas de venda, postes com fios, um trem passando no viaduto e a Tokyo Tower no fim
- **Kyoto:** o túnel de torii do Fushimi Inari e depois uma rua de casas machiya, com pessoas de quimono, até a pagoda Yasaka
- **Nara:** lanternas de pedra, cervos, ginkgos, o lago com o reflexo da pagoda, o Nandaimon e o Todai-ji
- **Osaka:** o canal de Dotonbori, com os letreiros refletidos na água, um polvo gigante, um maneki-neko acenando e um barco passando
- **Hiroshima:** o Parque da Paz no fim de tarde, com a Cúpula da Bomba Atômica do outro lado do rio, lanternas flutuando e o Cenotáfio

## Como assistir

- **Clique ou espaço:** começa o filme, depois pausa e continua
- **Arrastar o mouse:** gira a câmera em volta da personagem
- **Roda do mouse:** aproxima ou afasta
- **R:** volta a câmera para trás dela
- **C:** troca para a câmera automática, com planos já definidos para cada cidade
- **F:** tela cheia

O filme se ajusta ao tamanho da janela e, quando termina, volta para a tela inicial.

## Escolhendo o trecho de cada música

Cada cidade toca só um trecho da sua música (normalmente o refrão), e a cidade dura o tempo desse trecho. Os tempos ficam na tabela `SONGS`, no topo do arquivo.

Para escolher os tempos, mude `TUNE` para o nome de uma cidade (por exemplo, `const TUNE = 'Osaka';`). Isso abre uma tela com a onda da música, onde dá para marcar o início (I) e o fim (O), ouvir como vai ficar no filme (P) e copiar a linha para a tabela `SONGS` (C). No final, volte `TUNE` para `null`.

## O que mudou desde a primeira entrega

- Paisagens mais detalhadas, principalmente em Kyoto e Nara, e mais elementos em Tokyo
- Hiroshima como quinta cidade, com o final dela sentada no banco
- Tudo na escala certa em relação à personagem e aos pedestres
- Uma caminhada nova, com os pés firmes no chão, quadril e braços acompanhando o passo e o cabelo balançando
- Transições sem engasgos: o cenário que não se mexe é preparado uma vez só e a música fica sincronizada com a imagem
- Câmera controlada pelo mouse, além dos planos automáticos
- Tela adaptável, pausa e volta automática para o início

## Para a próxima entrega

- Ainda não estou 100% satisfeita com o detalhamento das paisagens
- Poderia ter como avançar o filme na hora que pausa e ir direto para outra cidade
- Vir com alguns tipos de interação - talvez em vez de somente um video ser um mini mundo (só uma ideia)
- Seguindo com a ideia acima seria legal, por exemplo, usar a vending machine em tokyo
- Na hora de recomeçar o video, está indo para um angulo estranho - tem que ser corrigido

## Músicas

- Tokyo: Meiko, "Fantasy"
- Kyoto: Narpy, "Cherry Blossoms"
- Nara: "Always With Me" (A Viagem de Chihiro)
- Osaka: Miki Matsubara, "Stay With Me"
- Hiroshima: Ryuichi Sakamoto, "Merry Christmas, Mr. Lawrence"

Os arquivos mp3 não estão incluídos no projeto. Eles precisam ficar ao lado do sketch com os nomes `tokyo.mp3`, `kyoto.mp3`, `nara.mp3`, `osaka.mp3` e `hiroshima.mp3`.
