---
title: Reconstituição
tags: [AI, Claude, fracture, shape-matching, inverse-problem, 3D, WebGL, rigid-registration, geometry, generative, p5js]
collection: projeto final/ARTUR TABOADA DIOS CARVALHO/3
---

# Reconstituição — terceira etapa: sair do plano

Duas **cascas finas curvas** — calotas esféricas — do mesmo material e do mesmo tamanho são atingidas. Elas trincam, os cacos das duas se misturam no mesmo espaço, alguns somem, e o programa remonta as duas olhando **apenas para o formato das bordas quebradas**. A partir do instante em que os cacos se separam, o solucionador não sabe mais de onde veio nenhum deles: não recebe posição, não recebe orientação, não recebe vizinhança e **não é informado de quantos objetos há**. Recebe um saco de contornos.

Nas etapas 1 e 2 isso acontecia no plano. Esconder a posição de um caco era esconder um ângulo; aqui são três. O encaixe tem seis graus de liberdade em vez de três, e a borda deixa de ser uma curva plana: vira uma curva no espaço, com torção além de curvatura.

Era esta a promessa escrita na etapa 1, com estas palavras: *"Etapa 3 — sair do plano e fechar o argumento."*

**Em 84 quebras e 2.572 cacos: 90,1% dos cacos colocados, 89,8% no lugar certo, nenhum par de vizinhança errado em 2.532, 3,2 partes remontadas por quebra e nenhuma parte misturando os dois objetos.**

## O que muda quando se sai do plano

A estratégia continua a mesma de sempre — peneirar por um invariante, conferir por resíduo, montar com restrições físicas. **Nenhuma peça dela sobrevive inteira à passagem.**

**O invariante.** No plano era o giro acumulado da tangente: um número por ponto, invariante por rotação e translação. No espaço isso não basta, porque duas curvas podem ter a mesma curvatura e torções diferentes. A generalização óbvia seria curvatura *e* torção, mas torção é terceira derivada e no discreto é quase só ruído. O que eu medi funcionar são dois invariantes por escala, que se completam: a **distância de corda** `|p(i+d) − p(i)|`, que não tem derivada nenhuma e por isso não amplifica ruído, e o **giro acumulado da tangente dentro da janela**, que distingue o que a corda confunde.

Medidos contra a verdade, nas três escalas usadas (4, 10 e 20 amostras, ou 3,6 / 9 / 18 px de borda):

| | d=4 | d=10 | d=20 |
|---|---|---|---|
| corda, entre vizinhos de verdade (mediana) | 0,015 px | 0,026 px | 0,041 px |
| corda, entre vizinhos de verdade (p95) | 0,22 px | 0,30 px | 0,44 px |
| corda, entre pontos ao acaso (mediana) | 0,14 px | 0,57 px | 1,91 px |
| giro, entre vizinhos de verdade (p95) | 0,40 rad | 0,43 rad | 0,51 rad |
| giro, entre pontos ao acaso (mediana) | 0,21 rad | 0,50 rad | 0,80 rad |

Duas bordas que foram a mesma trinca concordam a **três centésimos de pixel**. As tolerâncias do programa são o p95 medido, não um palpite — e mesmo assim, no limiar, de um quarto a dois terços das amostras ao acaso passam. O descritor sozinho quase não separa; o que separa é concordar **em sequência**, e é por isso que o crivo procura corridas e não votos.

**O encaixe.** No plano, o movimento rígido ótimo saía de uma fórmula fechada de três linhas. No espaço é o autovetor principal de uma matriz 4×4 simétrica montada da covariância cruzada — o método de Horn —, resolvido por Jacobi, sem SVD e sem biblioteca. A vantagem sobre montar a rotação na mão não é detalhe: ele devolve **sempre uma rotação própria, nunca uma reflexão**. Um caco espelhado é fisicamente impossível e, pior, seria um casamento falso com resíduo perfeito. Conferido: em 2.000 casos aleatórios o ajuste recupera a pose com erro de 2·10⁻¹² px e determinante 1 ± 2·10⁻¹⁵.

**A prova física.** No plano era ponto-dentro-de-polígono: um caco não pode ocupar a área de outro. No espaço, duas cascas finas não se sobrepõem em área nenhuma — elas **se atravessam**. A pergunta vira de distância: alguma sonda de volume de uma peça está a menos de uma espessura da superfície de outra? Isso é distância de ponto a triângulo, com poda por esfera envolvente.

**O ciclo.** Fechar uma volta de encaixes devia devolver a identidade. No espaço a composição de rotações não comuta e a incoerência tem duas naturezas, um ângulo residual e um deslocamento residual, medidos separadamente.

**E uma coisa que só existe no espaço.** Uma casca quebrada e remontada tem de voltar **lisa** através da trinca, e não com uma dobra. No plano essa restrição não existe, porque todas as normais de um plano são iguais. Aqui ela é quase de graça e é forte, porque obriga o ajuste rígido a alinhar ao mesmo tempo uma curva *e* um campo de direções ao longo dela.

**E um refino que o plano não precisava.** Cada encaixe de par traz o seu errinho: o desgaste faz o ajuste cair no meio do caminho entre as duas bordas, 0,016 rad e 0,52 px de mediana. Numa montagem gulosa esses erros se somam ao longo da cadeia, e em 3D isso arruína o fechamento de ciclos. Entre as rodadas da montagem entra um Gauss-Seidel que reajusta cada peça contra todos os vizinhos ao mesmo tempo.

## A borda que não é quebra

Esta é a descoberta principal do trabalho, e ela não veio de nenhuma medição. Veio de rodar o programa e reparar numa coisa: *"às vezes ele não junta todos os pedaços que parecem que podem ser juntados."*

O programa achava 44,5% das vizinhanças e entregava 4 partes onde deviam ser 2. Seguindo cada vizinhança **verdadeira** pela máquina, 33 de 130 das que têm borda longa morriam na prova da superfície — com uma dobra enorme, de uns 77 graus, e um resíduo de encaixe espetacular, de 0,009 px. Encaixe perfeito e casca virada do avesso. A pose saía **180 graus girada** em relação à verdadeira.

A causa demorou a aparecer porque eu procurei no lugar errado três vezes.

Medindo o que a pose achada fazia de fato, veio a resposta: as duas peças casavam a 0,6 px num lugar que, no objeto original, ficava a **123 px de distância**. O trecho casado não era a trinca que as une. Era o **bordo da calota** — que não foi quebrado, foi cortado, e é um círculo liso. Dois trechos quaisquer de um círculo são congruentes entre si. Duas peças que não têm nada a ver uma com a outra apresentam, nessa borda, oitenta amostras que casam a menos de um pixel, e essa corrida espúria é mais longa do que a corrida verdadeira — de modo que ela ganhava, levava a pose consigo, e o par inteiro se perdia junto.

É a "borda lisa" das etapas anteriores, que eu tinha registrado como problema em aberto, aparecendo com outra roupa.

O solucionador não é informado de qual parte do contorno é bordo, e não precisa: **o bordo se denuncia por ser liso.** Mede-se em cada amostra a *agitação* — o desvio-padrão do giro discreto numa janela de dezessete amostras —, que num arco de círculo é zero e numa trinca é a assinatura da fratura:

| | mediana | p10 | p90 |
|---|---|---|---|
| amostras do bordo da calota (4.526) | 0,0024 | — | 0,309 |
| amostras de trinca (20.577) | 0,198 | 0,107 | — |

Com limiar 0,03 caem **80% das amostras de bordo e nenhuma — 0,0% — das amostras de trinca**. Os 20% de bordo que sobram são os pedacinhos junto das quinas, onde a janela já pega trinca, e são curtos demais para formar corrida. Uma amostra lisa passa a não casar com nada: não é que ela case mal, é que ela casa com *tudo*, e casar com tudo não é evidência de coisa nenhuma.

O efeito é grande, e em recall, não em precisão:

| | candidatos certos | candidatos errados | precisão |
|---|---|---|---|
| sem máscara, sem a prova da superfície | 640 | 9.700 | 6,2% |
| sem máscara, **com** a prova da superfície | 640 | 0 | 100% |
| **com máscara**, sem a prova da superfície | 741 | 3 | 99,6% |
| **com máscara, com a prova da superfície** | **741** | **1** | **99,9%** |

A máscara **acha 16% mais vizinhanças verdadeiras** e, sozinha, elimina 99,97% dos candidatos falsos. A prova da superfície, que na primeira versão era o que salvava o método, hoje é quase redundante com ela — desligada, o resultado final não muda. Mantive-a ligada porque custa nada, porque é o argumento conceitual desta etapa, e porque a primeira linha da tabela mostra o que acontece sem nenhuma das duas.

### O caminho errado que eu tomei primeiro

Antes de entender que o problema era o bordo, eu tratei o sintoma: se a pose sai girada de meia volta, ponha a **normal dentro do ajuste** — some a cada ponto um ponto fantasma deslocado ao longo da normal, e o giro deixa de ser congruência. Funciona, no sentido estreito: as dobras reprovadas caem de 33 para 2.

E destrói o programa: **34 pares errados e 23 partes misturadas em 30 quebras**, contra zero e zero. A razão é óbvia depois de medida, e vale como regra: se o ajuste é escolhido para alinhar as normais, a dobra fica pequena **por construção**, e a prova da superfície deixa de ser uma prova. Não se pode usar a mesma informação para montar a hipótese e para julgá-la.

Depois tentei a saída honesta da mesma ideia — tratar o giro como uma segunda hipótese discreta, construída pela geometria do trecho e julgada pela prova intacta. Essa funciona e está no código, **desligada**: depois que a máscara entrou, ela não dispara uma vez sequer em 84 quebras. Eu a tinha escrito para o sintoma, e o sintoma tinha outra causa.

## O encaixe medido até o fio, e refinado

Duas correções menores do mesmo tipo, ambas achadas pelo funil.

**O resíduo medido até o fio.** Os dois lados de uma trinca são reamostrados cada um por conta própria, a um passo de 0,9 px, e as duas grades não começam no mesmo ponto. Medindo ponto contra ponto, esse meio passo vira 0,44 px de resíduo em todo casamento verdadeiro — e como os falsos vinham com 0,47 px, o resíduo parava de dizer qualquer coisa. Medindo a distância do ponto ao **fio** do outro contorno, ao segmento e não ao vértice, o deslocamento tangencial desaparece.

**O ajuste refinado.** O resíduo já era medido até o fio, mas o *ajuste* que o produzia ainda amarrava a amostra *t* de um lado à amostra *t* do outro. O descasamento de fase entrava no ajuste como se fosse erro a corrigir, e a pose saía torcida para compensar um deslocamento que não existe. Duas voltas de ICP contra o fio resolvem — e quem ganha com isso é só o casamento verdadeiro, porque num par que não é vizinho não há fio nenhum por perto para projetar. Medido sozinho, isso levou a colocação de 86,8% para 88,1% e as partes de 4,0 para 3,7.

## O que foi medido

A bateria tem 84 quebras: 30 com material sorteado, em três séries de sementes diferentes, mais 18 de cada material forçado. Os parâmetros foram ajustados na série A; todo o resto foi só medido.

| | série A | série B | série C | somado |
|---|---|---|---|---|
| cacos | 385 | 235 | 339 | 959 |
| cacos colocados | 86,2% | 91,1% | 91,2% | **89,2%** |
| cacos no lugar certo | 85,7% | 91,1% | 90,9% | **88,8%** |
| vizinhanças encontradas pelo crivo | 50,4% | 53,0% | 53,6% | **52,1%** |
| pares de vizinhança aceitos | 372 | 225 | 336 | 933 |
| **pares aceitos que estavam errados** | 0 | 0 | 0 | **0** |
| partes remontadas por quebra (o certo é 2) | 3,8 | 3,1 | 3,6 | **3,5** |
| partes que misturaram os dois objetos | 0 | 0 | 0 | **0 em 30** |
| tempo de solução por quebra | 1,53 s | 0,97 s | 1,60 s | 1,37 s |

Material forçado, 18 quebras de cada:

| | vidro | cerâmica | gelo |
|---|---|---|---|
| cacos por quebra | 31 | 12 | 47 |
| cacos colocados | 88,9% | 90,1% | 91,9% |
| cacos no lugar certo | 88,7% | 89,2% | 91,7% |
| pares aceitos errados | 0 em 527 | 0 em 161 | 0 em 911 |
| partes por quebra | 3,0 | 2,7 | 3,4 |
| partes misturadas (em 18) | 0 | 0 | 0 |

Somadas as duas baterias — 84 quebras, 2.572 cacos: **90,1% colocados, 89,8% no lugar certo, 0 pares errados em 2.532, 3,20 partes por quebra, 0 partes misturadas.**

Esta etapa teve duas versões. Os mesmos números, medidos na primeira — antes dos consertos que as duas seções seguintes contam —, eram: 86,8% no lugar certo, 7 pares errados em 1.376 (0,5%), 4,0 partes por quebra e 5 partes misturadas em 54 quebras. **As partes caíram um quinto e os erros desapareceram.** Sempre que este README disser "a primeira versão", é a esta que ele se refere.

### O defeito que sobra, e por que ele sobra

Ainda são 3,2 partes onde deviam ser 2. Cada parte que o programa entrega está, por si, certa — zero pares errados em 2.532 — mas ele não consegue *provar* que duas delas são o mesmo objeto. A tela diz isso com essas palavras, "2 objetos quebrados → 3 partes remontadas", justamente para não afirmar que eram três.

A causa é uma só: **o crivo acha 52% das vizinhanças.** Seguindo cada vizinhança verdadeira pela máquina — 285 delas em quatro quebras —, o funil é este:

| onde ela morre | com a máscara de liso | sem a máscara |
|---|---|---|
| nem chega a formar corrida | 21 | 22 |
| corrida curta demais | 51 | 51 |
| resíduo acima do limite | 28 | 28 |
| dobra acima do limite | 1 | 27 |
| **encontradas** | **184 (65%)** | **157 (55%)** |

As 72 primeiras são físicas: dois cacos que só se tocam por um canto não têm borda em comum para comparar, e nenhuma esperteza tira informação de onde não há. As 28 que morrem no resíduo são o que ainda dá para empurrar.

### O que foi medido e descartado

| sobre a configuração entregue (84 quebras) | no lugar certo | partes | pares errados | misturadas |
|---|---|---|---|---|
| **como entregue** | **89,8%** | **3,20** | **0 em 2.532** | **0** |
| − sem a revisão final | 88,3% | 3,04 | 1 em 2.556 | 1 |
| − sem a prova da superfície | 89,8% | 3,24 | 0 em 2.529 | 0 |
| − sem a máscara de liso | 87,7% | 3,82 | 0 em 2.214 | 0 |
| + desambiguação (da etapa 1) | 70,1% | 6,50 | 1 em 1.300 | 1 |
| + teste de deslizamento (da etapa 2) | 89,8% | 3,20 | 0 em 2.532 | 0 |
| + costura entre partes | 89,8% | 3,20 | 0 em 2.532 | 0 |

Lê-se assim. A máscara de liso vale 0,6 parte por quebra e dois pontos de colocação. A desambiguação continua destruindo o resultado. O teste de deslizamento não faz nada — e agora sabe-se por quê: a máscara de liso é a forma correta e local dele, aplicada amostra a amostra em vez de corrida a corrida. A costura também não faz mais nada, porque os grupos já vêm grandes. E a **revisão final**, que na primeira versão eu tinha medido como beco sem saída e deixado desligada, passou a valer: com as poses dez vezes mais precisas, refazer a pergunta no fim — *com a pose definitiva, este par ainda casa?* — custa 0,16 parte por quebra e elimina o último par errado e a última mistura. **Ela mudou de lado porque o programa embaixo dela mudou.**

### A comparação com o plano

| | no plano (etapa 3) | no espaço |
|---|---|---|
| cacos colocados | 98,2% | 90,1% |
| cacos no lugar certo | 98,2% | 89,8% |
| pares aceitos errados | 0 em 3.314 | 0 em 2.532 |
| partes remontadas por quebra | 2,13 | 3,20 |
| vizinhanças encontradas pelo crivo | ~98% | 52% |
| tempo por quebra | 1,3 s | 1,3 s |

**O mesmo método, uma dimensão acima, perde oito pontos de colocação correta e entrega o objeto em três pedaços em vez de dois — e não perde precisão nenhuma.** O que a terceira dimensão custa é recall, e a razão é geométrica: no plano, a borda compartilhada entre dois cacos vizinhos é quase sempre uma trinca inteira; no espaço, com o mesmo padrão de impacto levantado para uma calota, um quarto dos pares vizinhos divide menos de 27 px de borda.

## Três erros que a tela mostrou e a medição confirmou

Esta seção conta o que havia de errado na primeira versão desta etapa. Ela fica no README porque é o que explica os dois conjuntos de números da seção "O que foi medido": por que o programa passou de 86,8% para 89,8% de cacos no lugar certo, e de 4,0 para 3,2 partes por quebra.

O essencial é este: **a primeira versão tinha uma tabela de resultados perfeitamente apresentável, e ela media um programa com três bugs.** Os números não estavam inventados; estavam certos a respeito de um programa errado. E nenhum dos três bugs foi descoberto medindo — todos apareceram quando alguém rodou o programa e disse que a superfície dos discos não parecia lisa.

### 1. A fratura, que nunca foi uma fratura

Cada trinca é uma linha deslocada perpendicularmente por um perfil de rugosidade. O código fazia isso num laço só, **lendo e escrevendo o mesmo vetor**: a tangente no ponto *i* saía de um ponto *i−1* já deslocado e de um ponto *i+1* ainda intacto. Essa base mista encolhe — de 2,5 px para 0,31 px no pior caso — enquanto o deslocamento continua com 8 px. Dividir 8 por 0,31 arremessa o ponto.

| | antes | depois |
|---|---|---|
| comprimento de arco de uma trinca ÷ sua corda | 3,2 a 6,2× | 1,2× |
| maior salto entre amostras vizinhas (passo nominal 1,4 px) | 15 a 20 px | 2,6 px |
| compacidade do contorno de um caco (`4πA/P²`, mediana) | 0,028 | 0,600 |

Compacidade 0,028 quer dizer que o contorno tinha seis vezes o perímetro que devia ter para a área que cercava: ele **cruzava a si mesmo**, muitas vezes. No plano, as etapas 1 e 2 fazem a mesma conta com dois vetores e estão certas; o erro nasceu na transcrição para o espaço, e passou despercebido porque em 2D uma borda muito rabiscada ainda parece uma fratura áspera — em 3D, levantada para uma superfície, vira uma peça furada e espetada.

### 2. As normais da superfície, que eram ruído

A normal de cada amostra da borda é o que a prova da superfície compara. Ela nasce no sistema da calota; o contorno é levado ao mundo pela pose da casca e só depois ao sistema local do caco, e **a normal estava pulando a primeira dessas duas voltas**.

| | desvio mediano | p99 |
|---|---|---|
| como estava | 54,7° | 88,9° |
| corrigida a volta que faltava | 2,8° | 12,9° |
| corrigida também a corda longa | **0,4°** | **1,9°** |

54,7° é o que se obtém comparando duas direções sorteadas: a prova estava recusando ao acaso. Foi por isso que, naquela entrega, eu precisei afrouxar o limiar da dobra três vezes para ela deixar passar os casamentos certos — eu estava compensando um erro com uma tolerância, e registrei isso no README como um ajuste bem-feito. A terceira linha é um segundo erro do mesmo tipo: a segunda direção do produto vetorial era uma corda longa, que numa casca curva mergulha para dentro da superfície e inclinava a normal de 6 a 13 graus nos cacos grandes.

### 3. A tela mostrava um programa e eu media outro

A busca na tela é repartida por quadro, e por isso tinha o seu próprio laço, copiado do laço que a medição usa. Cópia envelhece: quando acrescentei a busca da diagonal exata e a chave de duplicata, acrescentei só de um lado, e passei a medir um programa e mostrar outro — na mesma quebra, a tela entregava treze partes onde o medido entregava quatro. Agora os dois chamam a mesma função, `candidatasDoPar`.

### E o que caiu junto

Consertada a fratura, **todas as constantes do solucionador ficaram erradas de uma vez**, porque metade delas é contada em amostras de contorno e o contorno encurtou três vezes. Com as constantes antigas a colocação caiu de 92% para 33%. Refazê-las não foi afrouxar no escuro: cada uma tem uma distribuição medida por trás, e as duas que mais mudaram foram na direção da **precisão** — o resíduo máximo de um casamento foi de 1,0 px para 0,16 px, e o afastamento que encerra uma corrida, de 2,6 px para 0,7 px.

## Os caminhos que a medição derrubou

**O índice global.** A ideia era indexar todas as amostras de todos os cacos numa tabela pelo descritor quantizado, para o crivo deixar de ser quadrático no número de cacos. Morreu por dois motivos. Um de custo: o descritor de corda tem **entropia baixa** — num trecho liso o valor é quase exatamente `d·h` onde quer que se meça —, milhares de amostras caem na mesma gaveta e a consulta degenera em varredura: 70 s por quebra. O outro, fatal: mesmo votando só com as amostras mais dobradas, o voto não separa. Numa quebra, a faixa certa de um par vizinho recebeu 53 votos enquanto faixas de pares **não** vizinhos chegaram a 198.

O erro de fundo era o critério: contar *quantas* amostras concordam. Num descritor de entropia baixa, concordar é fácil. O que distingue é concordar **em sequência**. O que ficou é a varredura por par, de uma amostra em uma.

**A prova do contato, que na etapa 3 no plano tinha sido o achado.** No plano, "onde duas peças se tocam, elas casam" era uma contradição física utilizável, e foi o que achou 233 vizinhanças perdidas. No espaço ela é **vazia**: duas cascas finas de objetos diferentes se encostam sem se atravessarem, porque superfícies finas se tocam com facilidade.

**Os pontos fantasma no ajuste**, contados acima: resolvem o sintoma e destroem a prova que sustenta o método.

**A desambiguação, o teste de deslizamento, a costura entre partes e a segunda hipótese do giro**: os quatro estão medidos nas tabelas acima, os quatro estão no código, desligados, com o número ao lado.

## Análise: o que a ideia original prometia, e o que saiu

A ideia inicial era uma só: mostrar que **a informação que permite remontar um objeto quebrado não está em lugar nenhum além da aspereza da fratura**. Isso se sustentou do começo ao fim, e no espaço com a demonstração mais forte das três etapas: entre os candidatos que o crivo propõe sem nenhuma peneira, seis em cada cem são bons, e duas provas puramente geométricas separam esses seis de 9.700 impostores sem errar uma vez em 2.532.

E o conserto da borda lisa acrescentou o contrapositivo, que eu acho mais bonito do que a tese: **onde a borda não é fratura, não há informação nenhuma.** O bordo liso da calota não é uma dificuldade a vencer, é uma ausência a reconhecer — e reconhecê-la, por um critério local de três linhas, valeu mais do que qualquer outra coisa que eu tentei nesta etapa.

Sobre as promessas concretas, sem maquiagem:

**Sair do plano — cumprido.** Casca curva, bordas que são curvas no espaço, encaixe de seis graus de liberdade, colisão em 3D, câmera orbitando. E rendeu o que eu não esperava: uma restrição nova, a continuidade da superfície através da trinca, que não tem análogo no plano.

**Separar dois objetos misturados sem saber quantos são — cumprido.** Zero partes misturadas em 84 quebras.

**Remontar cada objeto numa peça só — parcial, e é o defeito que sobra.** 3,2 partes por quebra em vez de 2, por falta de recall, com o funil medido acima dizendo exatamente onde as vizinhanças se perdem.

**Inferir o caco que falta — cumprido no plano, não transposto.** A versão plana deduz a forma da peça perdida com 98% da área e 0,66 px de desvio mediano. No espaço isso exigiria achar os vazios sobre uma superfície curva reconstruída. Não fiz.

**Resolver a borda reta — continua não cumprido, mas agora com um candidato a cura.** A placa plana da etapa 2 falhava porque os quatro lados retos deslizam sobre si mesmos, e eu documentei o diagnóstico sem a cura: o teste de variável única — 32,8% para 89,4% só amassando os quatro lados retos — mostrava que o problema era a ausência de informação na borda lisa. O bordo circular da calota, aqui, tem exatamente o mesmo defeito, e a máscara de agitação resolve: ela reconhece a ausência em vez de tentar consertá-la. **Isso é uma medição no espaço, não no plano.** Eu não levei a máscara de volta à versão plana nem a medi lá, e seria desonesto dizer que a borda reta da etapa 2 está resolvida — o que posso dizer é que a mesma doença, no espaço, tem remédio de três linhas, e que levá-lo ao plano é a primeira coisa que eu faria em seguida.

Há uma última coisa a registrar, e é a que eu mais aprendi no projeto inteiro. A primeira versão desta etapa tinha uma tabela de resultados respeitável, e **cada número dela era verdadeiro a respeito de um programa errado**. Os erros não derrubaram nenhuma medição: foram medidos, compensados por tolerâncias afrouxadas e documentados como propriedades da terceira dimensão. "Em 3D o encaixe é mais impreciso" era a conclusão, e era mentira: a imprecisão era minha.

E nenhum dos quatro erros que este README conta foi achado medindo. Os três da seção acima apareceram porque alguém rodou o programa e disse que a superfície dos discos não parecia lisa. O quarto — o bordo liso, que é o maior de todos — apareceu porque alguém disse que havia pedaços que pareciam poder ser juntados e ficavam separados. Nos quatro casos a bateria de medições estava rodando, estava correta, e não acusava nada: ela comparava o programa com ele mesmo. As duas correções que de fato saíram de uma medição — o resíduo medido até o fio e o ajuste refinado por ICP — só foram encontradas porque essas duas frases me fizeram abrir o funil e olhar, uma por uma, onde as vizinhanças verdadeiras morriam.

## Como a quebra é feita

**O padrão é o mesmo das etapas anteriores, de propósito.** Ele é construído no mapa exponencial da calota em torno do ponto atingido, onde distância geodésica e ângulo formam um plano polar igual ao de antes — radiais, anéis em progressão geométrica, miolo pulverizado, algumas trincas que não vão até o fim e deixam dois cacos grudados num só. Só depois cada ponto é levantado para a esfera.

**E as bordas não viram curvas no espaço só por causa da curvatura da casca.** Se a trinca ficasse exatamente sobre a esfera, a torção dela seria inteiramente determinada pela superfície — informação velha, disfarçada de nova. Por isso a rugosidade da trinca tem duas componentes: uma tangente à casca e outra ao longo da **normal**, que dá à borda torção própria.

**O desgaste** é o que impede que duas bordas vizinhas sejam idênticas: cada caco é deslocado por um campo suave próprio, de 0,0012 do raio, nas três direções. É ele que põe o piso do resíduo em cerca de 0,4 px — dois cacos vizinhos nunca encaixam melhor do que isso.

## O que não volta

Os cacos perdidos somem antes do espalhamento e não voltam. Os cacos que o crivo não alcança ficam numa bandeja escurecida logo abaixo do que foi remontado. E cada grupo remontado fica **torto por conta própria**: encaixe é informação relativa, os cacos sabem quem era vizinho de quem e não sabem para onde era para cima. A reconstituição só é correta a menos de um movimento rígido por grupo, e agora essa ignorância tem três graus em vez de um.

## Inspiração

A bancada de restauro arqueológico, como nas etapas anteriores, e o *kintsugi* — a linha dourada que marca a quebra em vez de escondê-la, que aqui é literalmente o que acende sobre cada vizinhança reconhecida.

## Sobre o uso de IA

O artefato foi desenvolvido com auxílio do **Claude (AI)**, a partir da minha escolha de tema e de muitas rodadas de medição. O solucionador inteiro foi escrito sem depender do p5 — só `Math` — justamente para poder ser medido em node, sem navegador, milhares de vezes; sem isso nada do que está nas tabelas acima teria sido possível de verificar.

O método foi o mesmo das três etapas: escrever a ideia, instrumentar, rodar e aceitar o que o número disser. E esta etapa acrescentou uma emenda a ele que vale mais do que ele: **medir não protege de estar medindo a coisa errada.** Os erros contados aqui sobreviveram a baterias inteiras de medição porque todas elas eram internamente consistentes. O que os matou foi olhar para a imagem — e, depois de olhar, ir atrás da causa do que a imagem mostrava em vez de tratar o sintoma. As duas vezes em que tratei o sintoma, piorei o programa, e aí sim a medição me disse.

## Autor

Artur Taboada Dios Carvalho

## Como visualizar este projeto

**Usando o ambiente online (p5front)**

1. Acesse `https://esperanc.github.io/p5front`.
2. Carregue o arquivo `sketch.js` desta pasta.
3. O resultado é renderizado após o botão "Run". Cada ciclo tem seis tempos: as duas cascas inteiras; as trincas correndo a partir dos polos; os cacos das duas se espalhando no espaço; **a busca**, em que um fio liga o par que está sendo comparado e cada trecho aceito acende em dourado; a remontagem; e o repouso. A câmera orbita o tempo todo, e isso não é enfeite — num problema cuja dificuldade nova é a terceira dimensão, uma imagem parada esconde justamente o que mudou.

### Controles

| tecla / gesto | ação |
|---|---|
| clique na tela ou `R` | quebra duas cascas novas — e o clique devolve o teclado ao sketch |
| `espaço` | pausa, inclusive a câmera |
| `A` | avança para a próxima fase |
| `E` | acende ou apaga os encaixes dourados |
| `D` | mostra a conferência: ciclos aceitos e recusados, encaixes barrados por travessia, fusões de grupo |
| `S` | salva a imagem num PNG |

Nenhuma biblioteca externa além do p5.js é necessária, e o sketch não carrega nenhum arquivo: toda a geometria nasce em código.

**Sobre o texto na tela:** em WEBGL o p5 só desenha texto com uma fonte carregada de arquivo `.ttf` ou `.otf`, e pedir uma fonte do sistema faz ele avisar isso a cada quadro. Carregar um arquivo de fonte sairia da regra deste projeto, que é não carregar arquivo nenhum, então o texto é desenhado numa camada 2D comum, fora da cena, e colado por cima como imagem — redesenhada só quando o texto muda.

**Testado** em Chromium a 1280×800, 900×700 e 640×480, ciclo completo e todas as teclas, com o console vigiado — **nenhum erro e nenhum aviso**. O trabalho de JavaScript por quadro fica entre 11,8 e 13,0 ms de mediana conforme o número de cacos, com um pico no primeiro quadro de cada quebra, que é quando as malhas são construídas. O contêiner de teste renderiza WebGL por software e por isso marca poucos quadros por segundo; esse é o teto dele e não do sketch. Em máquina com GPU não há nada disso.
