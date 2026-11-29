---
title: O planeta entre visitas
tags: [AI, ChatGPT, p5.js, WEBGL, programação criativa, memória, tempo, interação, constelação]
collection: projeto final/HENRIQUE KEZEN VIEIRA HARDMAN LEITE/3
---

# O planeta entre visitas

**Henrique Kezen Vieira Hardman Leite** · Programação Criativa · Projeto final, etapa 3.

O que muda quando ninguém está olhando? Neste pequeno Jardim, observar uma rosa deixa um broto no chão e uma estrela no céu. Quando o visitante volta, o solo pode estar seco. O broto ainda está lá.

## Da ideia original ao resultado

Na primeira etapa, a proposta era guardar os gestos de cada visitante numa constelação. Na segunda, cada gesto ganhou um vestígio material: o olhar fez nascer um broto, a abertura da redoma deixou uma raiz e a chuva abriu um veio no solo. Para a última etapa, estavam previstos o efeito da ausência sobre a vegetação e a possibilidade de revisitar essas marcas. Os dois entraram na obra. Depois de uma chuva, a umidade diminui com as horas que passam entre visitas. Ao selecionar uma estrela, o arquivo mostra o que já existia naquele ponto da história e liga o gesto à sua marca no chão.

A proposta inicial previa uma experiência contemplativa, sem vitória nem derrota. O Jardim conservou essa característica. A mudança aconteceu nas viagens: na Maré, escutar a transmissão por mais tempo deixa a onda chegar mais perto; na Areia, uma sequência regular de passos pode atrair a criatura. Esses desfechos dão consequências à decisão de permanecer ouvindo e ao ritmo de caminhar. Um resgate pode custar a gravação daquela viagem, mas as raízes e as estrelas que já estavam em casa continuam lá. A Órbita explora outro caminho: a passagem só aparece do ponto de vista em que duas ruas coincidem.

A ideia de uma paisagem sonora ficou concentrada nos sinais da Maré. Já o arquivo guarda a sequência dos gestos e permite relê-los; ele não reproduz exatamente o clima, a posição da redoma ou cada gota de uma visita passada. Essa diferença aparece ao chover duas vezes na mesma visita: o solo volta a ficar molhado, enquanto a constelação conserva uma única estrela de chuva.

Versões anteriores na galeria da disciplina: [Etapa 1 — O planeta que se lembra de você](https://esperanc.github.io/CreativeCoding2026/sketches/O%20planeta%20que%20se%20lembra%20de%20voce%20entrega%201/) · [Etapa 2 — O planeta que cria raízes](https://esperanc.github.io/CreativeCoding2026/sketches/O%20planeta%20que%20cria%20raizes%20entrega%202/).

## Como abrir e experimentar

1. No [p5front](https://esperanc.github.io/p5front/), use **Import…** e selecione o ZIP inteiro. **Run** executa a obra no painel do editor. Em telas estreitas, role o painel para alcançar os controles. Para ver o Jardim em uma janela maior, use **Stop** e depois **View**.
2. No Jardim, escolha **Aproximar-se da rosa** e observe por cerca de dois segundos. Use **Ver o planeta** para encontrar a estrela rosada e o broto. Arraste para girar e use a roda ou a pinça para ajustar a distância.
3. **Abrir redoma** cria uma raiz. **Deixar chover** cria um veio. Com a redoma aberta, a rosa recebe água e a umidade inicial é maior. Em **Imaginar 48 h de ausência**, observe o solo secar; **Voltar ao presente** encerra o ensaio sem gravar essa passagem de tempo.
4. Toque em uma estrela ou use **Revisitar uma memória**. **Anterior** e **Próxima** percorrem as fichas. **Percorrer o planeta** oferece três enquadramentos guiados: a rosa, a árvore invertida e o céu.

### As três viagens

- **A Maré** (*Interestelar*). A boia transmite até três fragmentos do Jardim. É possível partir cedo; aos 12 segundos, a fuga começa sozinha. Desvie do metal e da água profunda com **←/→**, **A/D**, os botões ou o toque em um lado do oceano. Ao chegar à nave, alinhe-se ao centro. Embarcar com um fragmento ou mais deixa uma estrela violeta e um farol; a ficha guarda o número de fragmentos. O resgate perde a gravação. Em ambos os finais, o Jardim sente horas ficcionais adicionais. O som é opcional.
- **Órbita Partida** (*A Origem*). Arraste a cidade ou use as setas para aproximar as duas pontas douradas. Mantenha-as alinhadas por cerca de meio segundo. A sombra cruza primeiro; então escolha **Atravessar** para chegar à rosa na janela. Em casa, a travessia fica registrada em duas luzes cor de cobre. Gire o Jardim para mudar a posição aparente de uma em relação à outra.
- **Areia que Escuta** (*Duna*). Cada toque no cenário ou em **Dar um passo** cria uma pegada. No primeiro trecho, experimente um ritmo regular e observe a previsão da criatura. Depois, alterne pausas. A rota aberta tem 14 passos; a rota pelas pedras tem 20 e oferece abrigo no décimo. Chegar à raiz e **Derramar a gota** faz nascer uma flor fora da redoma. Em caso de captura, a caminhada recomeça na última pedra.

É possível abandonar uma viagem pelo comando de saída ou por **Esc**. Sair antes do desfecho preserva o Jardim. A primeira chegada deixa um líquen. Outra chegada após pelo menos 30 minutos sem presença observada registra uma nova visita.

## Como a obra foi construída

O Jardim usa p5.js 2.2.3 e WebGL. A árvore invertida, o planeta e as gotas são construídos com primitivas reunidas em malhas reutilizáveis. Um shader desloca os vértices da água suspensa. A posição e o traçado de cada memória derivam de uma semente estável, para que uma marca continue reconhecível na volta. A Maré é desenhada em SVG. A Órbita usa Canvas 2D para projetar a cidade tridimensional; na Areia, o intervalo entre as pegadas determina a previsão da criatura.

A chuva grava um instante real. A umidade decai em direção a 0,08 com tempo característico de 18 horas; o valor inicial após a chuva é 0,95 com a redoma aberta e 0,69 com ela fechada. O ensaio de 48 horas é uma prévia visual. As horas ficcionais da Maré alteram a umidade sem reescrever as datas reais. A floração da rosa tem também um ciclo próprio durante a sessão.

As memórias ficam em `localStorage` no navegador. Reabrir a obra no mesmo perfil e origem permite recuperá-las. O desenho exibe até 36 estrelas e as sete marcas mais recentes de cada tipo; os registros anteriores continuam acessíveis no arquivo. Se o navegador impedir a gravação, a interface avisa que a visita é temporária. **Recomeçar o planeta** pede confirmação antes de apagar o histórico.

A entrada principal é `index.html`. Ela carrega a versão fixa de p5.js pela CDN jsDelivr. Se a biblioteca ou o WebGL ficar indisponível, o Jardim oferece uma projeção alternativa em Canvas 2D. Para uso local sem rede, extraia o ZIP inteiro, execute `python -m http.server 8000` na pasta e abra `http://localhost:8000/offline.html` para a versão 2D. A primeira abertura do próprio site p5front depende de rede. A miniatura na raiz representa os quatro ambientes.

## Uso de IA e registro dos pedidos

O projeto foi desenvolvido com auxílio de **ChatGPT**. Os pedidos abaixo orientaram a implementação da memória persistente, do ensaio de ausência e das interações dos destinos. O auxílio também incluiu revisão do código, testes no navegador e organização desta documentação. A relação entre a regra e a imagem pode ser examinada em `intervalo.js` (umidade e arquivo), `mare.js` (escuta e retorno), `orbita.js` (alinhamento) e `areia.js` (ritmo).

**Pedido principal registrado na etapa 3**

> A partir do ZIP da etapa 2, faça a terceira e última entrega de Programação Criativa. Mantenha a relação ação → estrela → marca e acrescente a passagem do tempo real: a umidade deve mudar na ausência sem remover o histórico. Use as escolhas de chuva e redoma para produzir paisagens distintas. Crie uma comparação de 48 horas que funcione sem esperar nem gravar valores fictícios, e um arquivo interativo que permita voltar às marcas antigas e ligar cada estrela escolhida à sua marca correspondente. Preserve a atmosfera contemplativa e evite placares. Mantenha p5.js v2 via CDN, a cena WEBGL, o suporte a mouse e toque e os dados exclusivamente no navegador. Entregue um ZIP independente, com thumbnail desta etapa e README que detalhe conceito, interação, algoritmo, limitações e a coleção /3.

**Pedido complementar de implementação:** integrar ao Jardim um segundo planeta inspirado em *Interestelar*, com escuta opcional de três fragmentos, fuga de uma onda, bifurcações, nave visível e retorno persistente por embarque ou resgate.

**Prompt de implementação da Órbita:** acrescente ao Jardim e à Maré um planeta-cidade inspirado em *A Origem*. Faça da perspectiva a mecânica: alinhar uma rua e uma sacada, ver a sombra cruzar e escolher atravessar. Sem perseguição. Ofereça controle por arraste, toque e teclado, saída livre e uma estrela dupla no Jardim.

**Prompt de implementação do deserto:** criar um quarto planeta inspirado em *Duna*, onde o visitante descobre que é a regularidade das pegadas que atrai a criatura. Ensinar a regra sem punição, oferecer duas rotas e ligar o gesto de regar uma raiz a uma flor persistente fora da redoma.
