---
title: Reconstituição
tags: [AI, Claude, fracture, shape-matching, inverse-problem, cycle-consistency, geometry, generative, p5js]
collection: projeto final/ARTUR TABOADA DIOS CARVALHO/2
---

# Reconstituição — segunda etapa

**Dois** objetos do mesmo material e do mesmo tamanho são atingidos. Eles trincam, os cacos dos dois se misturam na mesma mesa, alguns somem — e então o programa remonta os dois olhando **apenas para o formato das bordas quebradas**. A partir do momento em que os cacos se separam, o solucionador não sabe mais de onde veio nenhum deles: não recebe posição, não recebe rotação, não recebe vizinhança, e **não é informado de quantos objetos há**. Recebe um saco de contornos.

A tese continua a da etapa 1: a informação que permite remontar um objeto quebrado não está em lugar nenhum além da **aspereza da fratura**. O que mudou é que agora essa informação, sozinha, não basta.

## O que mudou da etapa 1

Na etapa 1 havia um objeto só, nada faltava, e cada casamento era julgado isoladamente. Pôr dois objetos na mesa quebra isso de um jeito que eu não tinha previsto e que foi a lição da semana: **os dois discos têm o mesmo raio**, de modo que um arco de borda de um encaixa num arco de borda do outro. E não é um que encaixa — são vários, e todos concordam entre si, porque superpor duas circunferências iguais é um movimento rígido perfeitamente legítimo. A primeira versão desta etapa fundia os dois discos num só, em todas as execuções. A redundância, que deveria ser prova, virou cúmplice.

Daí as três exigências novas, todas de natureza diferente da aspereza — e é essa diferença que as torna úteis, porque um engano que engana a aspereza não engana a física.

**Física: dois cacos não podem ocupar o mesmo lugar.** Cada caco carrega sondas, pontos bem dentro dele; se alguma cai dentro de outro caco, o encaixe é recusado. É barato e é decisivo: um disco posto em cima de outro acende dezenas de sondas de uma vez, enquanto dois vizinhos encostados não acendem nenhuma. É a diferença entre tocar e ocupar.

**Topologia: os ciclos passaram a ser fechados e conferidos.** Na etapa 1 um par que fecharia ciclo era recusado sem ser olhado — a montagem era uma árvore. Isso jogava fora a evidência mais forte que existe: se A encaixa em B, B em C e C em A, os três movimentos têm de se cancelar ao dar a volta. Numa quebra típica, 1.175 ciclos fecham e 330 não fecham; esses 330 são casamentos que passaram por todas as peneiras anteriores e só são pegos aqui.

**Redundância, onde mais importa.** Juntar dois grupos é a decisão mais perigosa que o programa toma, porque errar ali não desloca um caco, desloca vinte. Então a ponte não decide sozinha: procuram-se as outras pontes já conhecidas entre os mesmos dois grupos, e a fusão só acontece se a maioria pedir o mesmo movimento. Uma ponte sem nenhum apoio só passa se for excepcionalmente justa — o limite saiu de medir 110 fusões, não de chute, e está contado abaixo.

Além disso, a quebra ficou mais variada: **três materiais** e **peças que somem** antes de a remontagem começar, até 10% delas. Numa bancada de restauro a peça chegar incompleta é a regra, não a exceção, e o buraco precisa continuar sendo buraco: tapá-lo com o pedaço mais parecido é exatamente o erro que a conferência procura.

Os três materiais são três geometrias de ruptura, não três ajustes do mesmo molde. O **vidro** reparte-se num leque regular, com cacos miúdos no centro e grandes na periferia. A **cerâmica** tem um anel só: as radiais correm do miolo pulverizado até a borda, em poucas cunhas longas. O **gelo** tem muitos anéis e trincas arqueadas, lascando em concha. O solucionador não é informado do material e não precisa ser: ele não olha o padrão, olha a aspereza, que é a mesma coisa nos três.

## O que a tela precisava mostrar

Três coisas estavam no código e não estavam na imagem, e as três foram corrigidas olhando a tela, não o código.

**As peças que somem precisavam ser vistas sumindo.** Antes elas eram simplesmente retiradas da lista antes de a mesa ser arrumada, e o resultado era pior do que não ter o recurso: o disco aparecia inteiro, a remontagem terminava com um buraco, e quem assistia não tinha como saber se aquilo era intenção do programa ou defeito dele. Agora o caco perdido não é removido — ele é marcado, quebra junto com os outros e, no espalhamento, sai da mesa pela direção em que foi arremessado, girando e apagando enquanto atravessa a borda da tela. O buraco do fim passa a ter uma causa que o espectador viu acontecer.

**O material precisava ter cor.** Três geometrias de ruptura diferentes não bastam para quem olha: o vidro e o gelo têm padrões parecidos à distância, e sem cor a variedade da quebra parecia ruído. Cada material ganhou paleta própria — o vidro em azul-pervinca frio e translúcido, a cerâmica em terracota quente e bem mais opaca, porque cerâmica não deixa passar luz, e o gelo no mais claro e mais transparente dos três, verde-água. A cor atravessa tudo o que pertence ao objeto: o enchimento, o fio da borda, o halo do fundo e a luz das trincas no instante da pancada. Não atravessa o que pertence ao programa — o fio da comparação, o pisca das tentativas e o dourado dos encaixes continuam iguais nos quatro materiais, porque são o olhar do solucionador, que não sabe de que é feito o que está remontando. O nome do material fica no canto inferior direito.

**Houve uma tecla para pular a busca, e ela saiu.** Vale ficar registrado porque o caminho até a decisão foi o mais instrutivo da semana. Ela quebrou três vezes, cada uma por um motivo de natureza diferente. Primeiro a conta de parada: a varredura é repartida por quadro segundo o **relógio**, para durar os mesmos 4,5 s em qualquer máquina, e pular chamava o avanço num laço fechado — cada chamada consultava o relógio, via que ainda não era hora e devolvia sem fazer nada, de modo que pedir pressa fazia a função não andar. Depois o caminho do evento: num quadro embutido numa página, **o teclado só chega ao sketch depois que alguém clica dentro dele**, e quem abria a página e apertava a tecla estava entregando-a à página — defeito que não aparece para quem escreveu o código, porque quem testa clica. Por último, e o mais interessante, o custo do quadro: o trabalho por quadro estava limitado a 25 ms *para a página continuar respondendo*, mas numa máquina em que desenhar a mesa custa 150 ms o quadro inteiro leva 175 ms e entrega 25 ms de busca. Freando a CPU do navegador em 4× de propósito, o pulo levava **20,7 s** — para quem olha, "não acontece nada". A pergunta certa não era quanto trabalho cabe num quadro, e sim **quanto do quadro sobra para trabalhar**.

A correção funcionava, e custava apagar a mesa da tela enquanto corria, porque desenhá-la era justamente o que impedia o pulo de ser rápido. Ou seja: para pular a busca depressa era preciso parar de mostrar a busca. Nesta peça a varredura não é a espera antes do resultado, é o trabalho em si — então a tecla saiu, e com ela o botão, a barra de progresso e o estado de pressa. O que ficou dela no código é o que valia por si: o `tabindex` e o foco devolvido pelo clique, sem os quais **nenhuma** tecla funciona num quadro embutido.

## Como o sketch funciona

**A quebra não é Voronoi.** O padrão é o do impacto em placa frágil: trincas radiais partindo do ponto atingido e trincas circunferenciais ligando radiais vizinhas, com os anéis cada vez mais largos conforme se afastam — cacos miúdos perto da pancada, grandes na periferia. Algumas circunferenciais não vão até o fim, e onde falham dois cacos saem grudados num só. Cada trinca é áspera, com a rugosidade escrita como soma de harmônicos de amplitude caindo com a frequência: uma curva auto-afim, que é o que superfícies de fratura frágil são, com expoente em torno de 0,8 medido em vidro, metal e rocha.

**O desgaste existe para o problema não ser de brincadeira.** Depois de separado, cada caco é amassado por conta própria, de modo que duas bordas vizinhas deixam de ser idênticas e passam a ser apenas parecidas.

**O que o solucionador recebe** é uma lista de polilinhas fechadas, em ordem sorteada, cada uma centrada no próprio centroide e girada por um ângulo aleatório. A linha que faz essa entrega está escrita para ser auditável: `comecarBusca(sacola.contornos, sacola.ordem)`, e nada mais atravessa.

**Como ele trabalha:**

1. Reamostra cada contorno a passo constante e guarda, em cada ponto, quanto a tangente girou desde ali — um número que não muda se o caco for girado ou arrastado.
2. **Peneira:** para cada par de cacos, procura trechos em que esse giro acumulado corre junto nos dois, um deles lido ao contrário.
3. **Confere:** acha por mínimos quadrados o movimento rígido que põe uma borda sobre a outra e mede o que sobra, em pixels; depois estica o trecho pelas pontas até as duas bordas se afastarem. É aí que a vizinhança ganha um fim preciso — o canto aparece sozinho, sem ser procurado.
4. **Desambigua:** trechos rivais pela mesma beirada se anulam, a não ser que um se destaque por ser bem mais longo ou bem mais justo. É aqui que a borda lisa do disco cai fora sozinha, sem que nenhuma linha do código fale em aro: um trecho áspero casa com um caco só, um trecho liso casa com todo mundo.
5. **Monta, agora de forma incremental:** as peças ganham posição à medida que são aceitas, os ciclos são conferidos em vez de recusados, e todo encaixe passa pela prova de não ocupar lugar já ocupado.

**A busca acontece na tela.** Ela é a terceira fase da animação, não um congelamento antes dela: um fio liga o par que está sendo comparado naquele instante e cada trecho dado por coincidente pisca em azul e some. São as tentativas, centenas delas, contra as poucas dezenas que sobrevivem às peneiras e acendem em dourado no encaixe.

## O material que derrubou o método

O quarto material não entrou no sorteio, e o motivo é a parte mais útil desta etapa. **Vidro temperado** não racha em cunhas: ele se estilhaça de uma vez inteira, em grãos pequenos e parecidos entre si, e no sketch ele é uma placa quadrada picada em células. Posto para o solucionador, o resultado é pior do que ele desistir: em 10 quebras e 406 cacos, ele coloca **todos** eles e acerta o lugar de **29,1%**. Ele não trava nem recusa — monta com confiança uma coisa que não é a placa.

A tentação era culpar o tamanho dos cacos, que são pequenos, ou a semelhança entre eles. Montei um teste controlado que separa as hipóteses, porque muda uma variável só: a mesma placa, as mesmas células, o mesmo número de cacos, **apenas amassando os quatro lados externos** com a mesma rugosidade que as trincas internas já têm. De **29,1% para 89,1%** no lugar certo (10 quebras, 430 cacos). Não é o tamanho, não é a quantidade, não é a semelhança: **é a reta**. Um segmento reto encaixa em qualquer outro segmento reto, em qualquer posição ao longo dele — a borda reta não carrega informação nenhuma sobre onde ela estava, e o método inteiro vive de a borda ser única.

Isso rendeu uma regra nova que acabou valendo para todos os materiais. Em vez de tratar aro e lado como casos especiais, pergunta-se de cada trecho candidato se ele **desliza sobre si mesmo**: refaz-se o encaixe com uma das bordas deslocada alguns passos e vê-se se piora. Numa fratura, deslizar destrói o acordo; num trecho liso, não muda nada. Círculo e reta são as duas únicas curvas que deslizam sobre si mesmas, e são justamente as bordas que não são quebra — o critério as elimina sem que nenhuma linha do código fale em círculo ou em reta. Na cerâmica, ligar esse teste levou os cacos no lugar de 95,2% para 98,4% e zerou os pares errados.

Mesmo assim ele não salva o vidro temperado. Deixar o material no sorteio seria entregar um caso quebrado; escondê-lo seria pior. Ele ficou na tecla `T`, como exibição honesta do limite do método, e resolvê-lo é objetivo declarado da etapa 3.

## O que foi medido

Quarenta quebras seguidas, em navegador, com o material sorteado a cada uma, somando 1.412 cacos de 80 discos:

| | |
|---|---|
| cacos por quebra | 35 em média |
| cacos colocados | **98,7%** |
| cacos no lugar certo | **96,5%** |
| pares de vizinhança aceitos | 2.051 |
| pares aceitos que estavam errados | 3 |
| grupos remontados por quebra | 2,1 (o certo é 2) |
| quebras em que um grupo **misturou** os dois discos | 2 de 40 |
| ciclos que fecharam / que não fecharam | 738 / 168 |
| encaixes barrados por ocuparem lugar alheio | 3 |
| quebras resolvidas sem defeito algum | 22 de 40 |
| tempo para resolver uma quebra | 1,3 s, repartidos por ~4,5 s de animação |
| tempo do arranque, antes do primeiro quadro | cerca de 25 ms |

A distância entre as duas primeiras linhas é a parte que interessa: quase todo caco é colocado, e quase todo caco colocado está certo, mas os 2,2 pontos de diferença **não estão espalhados** — são as duas quebras em que um grupo misturou os dois discos. Misturar custa caro porque não erra um caco, erra um grupo inteiro de uma vez: as peças ficam certas umas em relação às outras e o conjunto inteiro no disco errado. É a falha que sobrou, é a mesma que originou as três exigências novas desta etapa, e é o que a etapa 3 tem de atacar.

E, para saber se as exigências novas servem para alguma coisa, desligar cada uma e medir de novo:

| | cacos no lugar | pares errados | misturados |
|---|---|---|---|
| tudo ligado (24 quebras) | **98,2%** | 1 / 1.241 | 1 |
| sem a prova física (14 quebras) | 85,6% | 2 / 569 | 2 |
| sem a exigência de redundância (14) | 96,0% | 1 / 785 | 1 |
| sem o teste de deslizamento | na cerâmica, 95,2% em vez de 98,4% |  |  |

A prova física é a que mais pesa, e pesa justamente onde eu não esperava: sem ela não é que apareçam muitos pares errados, é que os poucos que aparecem são catastróficos, porque juntam discos inteiros.

## O que não volta

Quase tudo volta. O que sobra boiando é de dois tipos, e os dois são honestos. Os cacos **perdidos**, que o espectador vê saindo da tela no momento do espalhamento, deixam buracos que continuam buracos — o programa não tenta tapá-los. E os **miúdos do centro**, pulverizados pela pancada, às vezes não têm borda longa o bastante para serem identificados: uma borda curta carrega poucas ondulações, e poucas ondulações não identificam ninguém. É a mesma caixinha de lascas sem destino que fica ao lado de qualquer peça remontada numa bancada de restauro.

E os dois objetos voltam **tortos, e cada um por sua conta**. Encaixe é informação relativa: os cacos sabem quem era vizinho de quem, não sabem que lado era para cima, e muito menos qual dos dois ficava à esquerda. A reconstituição só é correta a menos de um movimento rígido *por grupo*.

## Inspiração

A referência direta continua sendo a bancada de restauro arqueológico, e nesta etapa ela ficou mais literal: o problema real de quem trabalha com cerâmica escavada não é remontar um vaso, é remontar uma caixa com os cacos de vários vasos, alguns deles faltando. A segunda referência é o *kintsugi*, pela ideia de que a linha da quebra pode ser o que há de mais informativo numa peça — daí os trechos casados acenderem em dourado no momento do encaixe, e só então.

## O que vem na entrega final

**Resolver a borda reta.** O vidro temperado está implementado e derruba o método, e a causa está medida: segmentos retos encaixam em qualquer posição. É um problema bem posto, com um critério de sucesso claro, e é o primeiro item da lista. A direção provável é deixar de julgar cada trecho isoladamente também aqui — num encaixe correto entre duas peças de uma mesma placa, os lados retos das duas ficam alinhados e formam um lado maior, o que é uma condição global que um par solto não consegue falsificar.

**Sair do plano.** A remontagem passa a ser de uma casca fina curva, quebrada em três dimensões. As bordas viram curvas no espaço, o casamento passa a comparar torção além de curvatura, o encaixe vira um movimento rígido de seis graus de liberdade, e a prova física vira colisão em 3D — a mesma ideia desta etapa, com uma dimensão a mais. A câmera orbita, e a peça remontada pode ser olhada de qualquer lado.

**Acabar com a mistura.** Em 2 quebras de 40 um grupo junta cacos dos dois discos, e esse é hoje o defeito mais caro que resta, porque erra um conjunto inteiro de uma vez. As pontes redundantes reduziram muito o problema mas não o eliminaram; a saída provável é a mesma da borda reta — uma condição global, do tipo "um disco fechado tem perímetro externo de comprimento conhecido", que nenhuma ponte isolada consegue falsificar.

**Inferir o caco que falta.** Esta etapa criou os buracos; a próxima tenta fechá-los. Terminada a remontagem, o buraco que sobra tem um contorno inteiramente conhecido, e dele se deduz a forma exata da peça perdida — que é literalmente o que um restaurador faz quando modela a reposição. A peça inferida seria exportável, e a conferência ganharia uma pergunta nova e fácil de medir: o caco deduzido se parece com o caco que foi retirado?

## Sobre o uso de IA

O artefato foi desenvolvido com auxílio do Claude (AI), a partir da minha escolha de tema e de muitas rodadas de medição em navegador. Desta vez o trabalho foi menos de escrever código e mais de **derrubar ideias minhas com medição** — quatro delas, e nenhuma teria caído só olhando a tela.

**A ideia central da etapa quase não serviu para nada.** Eu tinha prometido, no README da etapa 1, usar redundância para recuperar os cacos pequenos: duas pistas fracas que apontam para o mesmo lugar deixam de ser fracas. Implementei a coisa inteira — votação, agrupamento de poses concordantes, fusão de grupos por acordo — e instrumentei para contar quantas vezes ela agia. **Zero**, em toda execução. Investigando caco por caco, os que sobravam ou não tinham candidato nenhum (bordas curtas demais para a busca sequer gerar um) ou tinham só candidatos de borda lisa, que a peneira corta. Não havia duas pistas para concordarem. Apaguei a etapa inteira, e o que ficou da ideia foi aplicá-la onde há mesmo pistas de sobra: na fusão de grupos.

**Tentei resolver o problema do aro contando pretendentes, e destruí o resultado.** Se um trecho liso casa com todo mundo, pensei, basta descartar os trechos cobiçados por três ou mais parceiros. Medindo: a proporção de cacos colocados caiu de 98,7% para **16,7%**. Afrouxando para seis pretendentes, ainda só 50%. A ideia está certa como descrição e é inútil como critério, porque num monte de cacos quase todo trecho tem vários pretendentes plausíveis.

**Tentei o oposto: dispensar a peneira heurística e deixar só as duas restrições duras trabalharem.** Seria elegante — trocar margens ajustadas à mão por física e topologia. Foi catastrófico: todas as 12 quebras fundiram os dois discos, 8.934 ciclos deixaram de fechar e 314 encaixes foram barrados por invasão, e ainda assim o suficiente passou. Restrições duras não substituem a peneira; elas limpam o que sobra depois dela.

**O que finalmente funcionou veio de medir, não de pensar.** Registrei todas as fusões de 24 quebras e separei as certas das erradas pela verdade que o programa não vê. As corretas tinham resíduo entre 0,03 e 0,34 px; as erradas, entre 0,34 e 0,70 — e **toda fusão errada era de ponte única, sem nenhuma outra apoiando**. As duas populações quase não se tocam. A regra saiu pronta dessa tabela: uma ponte sem apoio só vale se for excepcionalmente justa.

Vale registrar também o que continua errado: em cerca de cem discos, **um** acabou misturado com o outro. Não escondi o caso na contagem, e é ele que a etapa 3 herda junto com o resto.

## Autor

Artur Taboada Dios Carvalho

## Como visualizar este projeto

**Usando o ambiente online (p5front)**

1. Acesse o ambiente de desenvolvimento utilizado na disciplina: [https://esperanc.github.io/p5front/](https://esperanc.github.io/p5front/).
2. Copie todo o conteúdo do arquivo `sketch.js` deste zip e cole na área de edição de código do site.
3. O resultado será renderizado na tela de visualização após o botão "Run" ser clicado. Cada ciclo leva cerca de quinze segundos e tem seis tempos: os dois objetos inteiros; as trincas correndo a partir dos pontos atingidos; os cacos dos dois se misturando na mesa; **a busca**, em que um fio liga o par que está sendo comparado e cada trecho tentado pisca em azul; a remontagem, com os trechos que sobreviveram acendendo em dourado; e o repouso, com os dois objetos lado a lado. Vale esperar o ciclo todo pelo menos uma vez, e vale olhar com atenção a quarta parte, que é onde o programa decide tudo. Cada clique na tela — ou a tecla `R` — quebra dois objetos novos, de um material sorteado; o primeiro clique também é o que entrega o teclado ao sketch.

### Controles

| tecla / gesto | ação |
|---|---|
| clique na tela ou `R` | quebra dois objetos novos — e o clique devolve o teclado ao sketch, que num quadro embutido não recebe tecla antes disso |
| `espaço` | pausa |
| `A` | avança para a próxima fase |
| `T` | quebra duas placas de vidro temperado — o caso difícil |
| `E` | acende ou apaga os trechos casados |
| `D` | mostra a conferência: material, grupos, acertos, ciclos coerentes, encaixes barrados e fusões recusadas |
| `S` | salva a imagem num PNG |

Nenhuma biblioteca externa além do p5.js é necessária, e o sketch não carrega nenhum arquivo: toda a geometria nasce em código.
