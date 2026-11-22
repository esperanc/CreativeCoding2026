---
title: O poema que se escreve sozinho
tags: [AI, Claude, poema, soneto, partículas, tipografia, emergência, textToPoints, projeto final]
collection: projeto final/Gabriela Oliveira de Alcantara/1
---

# O poema que se escreve sozinho

Projeto final de Programação Criativa 2026 — **1ª entrega**.

> **O poema é de autoria própria de Gabriela Oliveira de Alcantara.**
> Os versos não foram escritos por nenhuma IA nem tirados de outra obra: são originais e fazem parte da ideia do trabalho.

## O que acontece

Folhas (partículas) vagam pela tela. A cada verso, algumas delas se reúnem e desenham o texto da esquerda para a direita, como se o poema estivesse sendo escrito à mão. Quando a estrofe termina, um vento varre a tela e leva as letras de volta a ser folhas. Então começa a próxima estrofe. Ao fim do soneto, tudo recomeça.

A ideia vem do próprio poema: uma árvore fala com o passarinho que nasceu em seus galhos. O texto é feito de coisas que se juntam e se dispersam, como a vida contada nos versos.

## O poema

> Em meus galhos te dei um doce ninho,  
> Vi-te eclodir, frágil, para a vida;  
> Jornada breve, tão corrida,  
> Mas em mim coube inteira, passarinho.
>
> Ao teu primeiro voo pelo espaço,  
> A achar a tua amada com primor;  
> E juntos construíram, com amor,  
> Mais um berço de palha em meu abraço.
>
> Mas ao sentir teu bater derradeiro,  
> Que dor imensa de ser imortal,  
> Chorando a teu destino passageiro.
>
> Mas o tempo não dita o que é vital:  
> Te amei, meu pequenino companheiro,  
> E sei que tu me amaste até o final.
>
> — Gabriela Oliveira de Alcantara

## Como funciona

- **Texto em pontos:** `font.textToPoints()` transforma cada verso em pontos sobre o contorno das letras, como na semana de tipografia.
- **Agentes:** cada ponto do texto é "adotado" por uma partícula livre (a mais próxima entre algumas sorteadas). A partícula usa o comportamento *arrive*: vai em direção ao alvo e desacelera ao chegar, em vez de parar de uma vez.
- **Escrita da esquerda para a direita:** cada partícula espera um tempo proporcional à posição horizontal do seu ponto antes de partir, então o verso parece ser escrito.
- **Vento:** ao fim da estrofe, cada partícula é solta em um instante que também depende de sua posição horizontal, e ganha um empurrão. Depois disso ela segue um campo de vento suave feito com `sin` e `cos`.
- **Pool fixo de partículas:** o mesmo conjunto de partículas escreve todas as estrofes. As que não estão no texto ficam à deriva.
- **Roteiro:** uma pequena máquina de estados controla o tempo (início → escrevendo → leitura → vento → pausa).
- **Telas estreitas:** em celulares na vertical, cada verso é dividido em duas linhas para o texto ficar maior e legível.
- **Acessibilidade:** o poema completo está na descrição do canvas (`describe()`), e o movimento do texto é reduzido quando o sistema pede `prefers-reduced-motion`.

## Como usar

Abra o `index.html` (ou carregue o zip no p5Front). Não precisa fazer nada: o poema se escreve sozinho.

- Tecla **S**: salva o quadro atual como `thumbnail.png`.

## Uso de IA

O código do sketch foi desenvolvido com apoio da IA **Claude** (Anthropic), a partir da ideia escolhida entre algumas propostas. **O poema é integralmente de autoria própria.**

## Ideias para o projeto final

O que pretendo acrescentar até a 3ª entrega:

- **2ª entrega:** entrada de texto, para a pessoa digitar uma palavra ou frase e vê-la se formar em partículas; e interação com o mouse/toque, para o cursor funcionar como vento e desfazer as letras, que depois se recompõem.
- **3ª entrega:** sequência de cenas com transições entre elas (por exemplo, a árvore e o ninho surgindo das mesmas partículas), o "passarinho" como uma partícula especial que atravessa o texto, e ajuste fino de ritmo, cores e thumbnail.

## Detalhes técnicos

- p5.js 2.3.4, carregado por CDN (a biblioteca não está no zip).
- Fonte **Young Serif**, carregada por CDN a partir do pacote `@expo-google-fonts/young-serif` (licença SIL Open Font License). Nenhum arquivo de fonte está no zip.
- Arquivos: `index.html`, `sketch.js`, `README.md`, `thumbnail.png`.
