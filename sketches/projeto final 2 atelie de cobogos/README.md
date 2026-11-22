---
title: Ateliê de Cobogós
tags: [AI, Claude, projeto final, WebGL, 3D, shader, cobogó, arquitetura moderna, Nordeste, editor vetorial, Bézier, simetria, trama, STL, impressão 3D, luminária, paramétrico]
collection: projeto final/Ian Coelho/2
---

# Ateliê de Cobogós

Um ateliê para **desenhar o próprio cobogó** e transformá-lo numa luminária que pode ser impressa em 3D. Você desenha o vazado de um módulo, ou parte de um cobogó histórico da arquitetura do Nordeste. Depois curva os lados, escolhe a simetria e a trama dos módulos, e o desenho vira na hora uma luminária acesa numa sala à noite, com a luz passando pelos furos e projetando o padrão nas paredes. O ateliê confere se a peça pode ser impressa e baixa o **STL**, pronto para o fatiador.

Feito com p5.js 2 no modo `WEBGL`. Esta é a **segunda etapa** do projeto final. A primeira criou o editor de cobogó e a exportação em STL, a partir da Luminária Cobogó do artefato da semana 10.

## A ideia

O cobogó é o bloco vazado da arquitetura brasileira, criado em 1929, em Pernambuco. O nome junta as iniciais dos inventores: Amadeu Oliveira **Co**imbra, Ernest August **Bo**eckmann e Antonio de **Gó**is. Ele deixa passar o ar e a luz e filtra o sol, e a sombra que desenha faz parte da arquitetura. Na Luminária Cobogó, a luz passou a vir de dentro, e o cobogó desenha a sombra na sala em volta.

O projeto final dá o passo seguinte: **a pessoa cria o cobogó**. O ciclo de um objeto de design fica num lugar só: desenhar, ver como a peça se comporta com a luz, conferir se ela pode ser fabricada e baixar o arquivo.

Nesta etapa, o projeto se apoiou em duas leituras:

- **Araújo e Engler (2025)**, sobre cobogós da arquitetura moderna do Nordeste. Daí vieram o acervo, a trama de módulos e a relação entre cheios e vazios.
- **Wang e Zhou (2023)**, sobre impressão de luminárias em PLA. Daí vieram a ficha de impressão e o argumento para checar a peça antes de imprimir.

## O que esta etapa acrescenta

### 1. Paredes grossas: o cobogó de barro

Os cobogós de verdade têm corpo. O da Caixa d'Água de Olinda tem 7 cm de espessura para 50 cm de lado, e o da UFCG tem 5 cm para 12 cm. Agora a parede da luminária tem três **profundidades**: fina (3,5 mm, a da etapa 1), média (6 mm) e **cobogó de barro (10 mm, o padrão)**. Também há uma cor nova, **barro cru**.

Com a parede grossa, cada vazado vira um **pequeno túnel reto**, e isso aparece também na luz:

- A face de dentro tem os furos na **mesma altura** dos de fora. Só fica um pouco mais estreita, porque o prisma de dentro é menor.
- O shader da sala agora testa o raio da lâmpada nas **duas faces**: ele consulta a máscara do desenho onde o raio cruza a face de fora e onde cruza a de dentro, e só ilumina se os dois pontos estiverem num furo.
- O resultado é o de um cobogó real com a luz dentro. Os vazados na altura da lâmpada deixam passar manchas inteiras, e os mais altos e mais baixos, atingidos por raios inclinados, deixam passar só uma fresta, porque a luz bate na parede do túnel.

### 2. Acervo de cobogós do Nordeste

Um menu traz seis cobogós redesenhados a partir dos estudos de caso de Araújo e Engler (2025). Cada um entra no editor como **ponto de partida** (com desenho, simetria e trama) e pode ser modificado. Cada um tem também uma **ficha** com obra, cidade, ano, autor, material e função:

| Cobogó | Obra | Redesenho no ateliê |
|---|---|---|
| Caixa d'Água de Olinda (PE), 1936, Luiz Nunes | um dos primeiros cobogós modernos, módulo de 50 × 50 cm com furos de 3 × 3 cm | grade de quadradinhos (giro de 90°) |
| Faculdade de Odontologia, UFRN, Natal, 1965, Moacyr Gomes | "tijolinhos alternados" | fileiras desencontradas de frestas |
| Edifício Caiçara, São Luís, 1967 | furo circular de cerca de 20 cm | círculo feito de quatro lados curvos |
| Edifício Osório de Carvalho, Salvador, 1968, Paulo Ormindo David de Azevedo | triângulos de abertura pequena | quatro triângulos com a ponta para cima |
| Bloco CM, UFCG, Campina Grande, 1977, Tertuliano Dionísio | módulo em H de 12 × 12 cm, alternado na horizontal e na vertical | H com a trama em **xadrez girado 90°** |
| Sede da FIEP, Campina Grande, 1978, **Athos Bulcão** | quatro módulos de linhas retas articulados num efeito rendado | módulo de frisos com a trama em **giro 2 × 2** |

São **redesenhos livres**: os módulos reais medem de 12 a 50 cm, e na luminária viram módulos de 3,4 a 6 cm.

### 3. Trama dos módulos e taxa de vazado

A UFCG alterna o mesmo módulo girado, e Athos Bulcão articula vários módulos. Agora a face da luminária pode ter uma **trama**, e não só repetir o módulo:

- **Repetir o módulo**.
- **Xadrez girado 90°**: casas alternadas giram um quarto de volta.
- **Espelho alternado**: colunas alternadas espelhadas.
- **Giro em 2 × 2**: as quatro casas de cada bloco giram 0°, 90°, 270° e 180°, formando um desenho maior que o módulo.

A trama vale para qualquer desenho, inclusive os prontos.

O painel também mostra a **taxa de vazado**, a fração do módulo que é furo. Armando de Holanda, citado no artigo, pede que se estude "a relação dos cheios e vazios" em função da luz desejada. Abaixo de 15% o cobogó é fechado (mais privacidade e sombras pequenas). Acima de 35% é aberto (muita luz e sombras grandes).

### 4. Checagem de impressão

Antes de baixar o STL, o painel confere duas coisas, em milímetros, a partir do tamanho real do módulo:

- **Ponte mais fina**: a menor faixa de material entre dois vazados ou entre módulos vizinhos (a borda de um mais a do outro). Com bico de 0,4 mm, menos de 0,8 mm (2 linhas) não sai, e até 1,2 mm (3 linhas) fica frágil. A distância entre polígonos é calculada de ponto a segmento, e um vazado dentro de outro ou cruzando outro conta como zero.
- **Maior teto de vazado**: a luminária é impressa em pé, então o alto de cada vazado é feito "no ar". O sketch percorre o contorno de cada vazado e soma os trechos em que a **normal para fora do vazado aponta para cima** (há material em cima) e a inclinação é menor que 45°. Até 8 mm fecha sem suporte, até 20 mm sai como ponte, e acima disso pode precisar de suporte. A luminária pendente é impressa de cabeça para baixo, e a checagem inverte o desenho. A trama também conta, porque um módulo girado tem tetos diferentes.

O acervo mostra a diferença na prática. Os **triângulos com a ponta para cima** do Osório de Carvalho têm teto zero, enquanto o **círculo grande** do Caiçara tem um teto de cerca de 22 mm, porque o alto do círculo é quase plano.

Uma **ficha de impressão** acompanha o STL: PLA, bico de 0,4 mm, camada de 0,2 mm, 210 °C, 3 paredes, 15% de preenchimento e a orientação da peça. Para quem quiser luz difusa através da parede, a ficha lembra o resultado de Wang e Zhou (2023): PLA branco leitoso e parede fina.

## O que veio da etapa 1

- **Editor de cobogó.** É um pequeno editor vetorial:
  - Clicar fora dos vazados começa um vazado novo, e clicar num vazado o seleciona.
  - Os **pontos brancos** movem os cantos, e dois cliques apagam um canto.
  - Os **pontos azuis** curvam os lados, e dois cliques endireitam o lado.
  - Tem simetria (nenhuma, espelho, ×2, ×4, ×8), grade de encaixe, Desfazer com histórico, e um aviso quando vazados se cruzam.
- **Curvas.** Cada lado curvo é uma Bézier quadrática que passa pelo ponto azul: `C = 2K − (A + B)/2`.
- **STL.** Exportado em mm, com o Z para cima e a placa na mesa da impressora. As trocas de eixo são rotações, e a orientação de cada triângulo é conferida com as normais da malha.
- **A peça e a sala.** A malha é feita com `buildGeometry()` e `beginContour()`, e as sombras vêm de um shader próprio com uma máscara do desenho. O material, o tempo e o preço são estimados com custos de uma oficina de impressão 3D real.

## Interação

- **Arrastar a sala**: gira a câmera. **Roda do mouse**: aproxima. **Botão direito**: desloca.
- O painel tem duas seções, *O cobogó* (acervo, desenho, editor, trama, escala) e *A peça* (formato, tamanho, profundidade, uso, cor, acabamento), além da checagem de impressão e da ficha. O botão **–** recolhe o painel.
- **Ver de dia / Ver à noite**, **Surpreenda-me** (sorteia também a trama e a profundidade), **Salvar imagem** (ou tecla **S**) e **Baixar STL para imprimir**.

## Testes

Testado com a versão completa do p5 (`p5.js`), que mostra as mensagens do *Friendly Error System* (🌸 p5.js says) no console, sempre numa aba nova, para o console não misturar testes anteriores.

- **Dois bugs antigos (vindos do artefato 10), achados e corrigidos nesta etapa**, ambos sobre os vazados no corpo da luminária:
  - **Corpo liso em 8 dos 12 desenhos prontos.** O p5 2 só recorta um furo com `beginContour()` quando os pontos estão no sentido horário. Círculo, losango, quadras, ondas, arco, cata-vento, meia-lua, gota e ogivas vinham no sentido contrário. A sombra na sala mostrava o desenho, porque ela vem da máscara, mas a peça saía sem furos. Agora todo vazado passa pela fórmula do laço (área com sinal) e é invertido quando necessário.
  - **Vazados quase invisíveis à noite.** O lado de fora só recebia a luz ambiente, e o interior não brilhava o bastante para aparecer pelos furos. Uma segunda luz no ponto da lâmpada reforça o interior, e uma luz fraca vinda da sala simula a luz rebatida pelas paredes. Agora os vazados se destacam, com as paredes do túnel brilhando. Também alinhei a orientação da face interna com a da externa (as duas matrizes passaram a espelhar o plano).
  - Para achar o segundo problema, tirei as faces da frente da luminária num teste e olhei o interior direto. Ele estava iluminado: o que faltava era contraste.
- **Mensagem que só o p5front mostrou**: "Expected at most 2 arguments, but received more in `min()`". O `min()` do p5 aceita dois números (ou uma lista), e a checagem de impressão o chamava com 3 e com 5. Na mesma versão do p5 (2.3.4), rodando fora do p5front, essa chamada passava sem aviso, então o p5front pegou um erro que o teste local deixava passar. As duas chamadas viraram `Math.min`. Depois disso, o p5front ainda acusou "Expected number at the first parameter in `min()`": as distâncias da checagem começam em `Infinity` (módulo sem vazados ou com um só), e o p5 não aceita `Infinity` como número. Toda a checagem de impressão passou a usar `Math.min`/`Math.max`. No teste local, nenhum desses dois casos gerava aviso.
- **Armadilha nas funções do p5**: no teste automático, `min`, `max`, `constrain` e `round` foram substituídos (com `Object.defineProperty`, porque o p5 2 protege as funções globais contra reatribuição) por versões que registram qualquer chamada com argumentos demais ou com algo que não seja um número finito. A armadilha foi conferida com uma chamada proposital, e em 102 rodadas não registrou nenhuma violação. O teste também registra erros dentro dos eventos de mouse. Ele achou um caso: o editor quebrava se o vazado selecionado deixasse de existir. Pelos botões isso não acontece, mas o editor agora se protege.
- **Carregamento**: nenhuma mensagem no console.
- **Teste automático**: 102 rodadas com combinações sorteadas de formato, desenho, tamanho, escala, trama, profundidade, uso, cor e acabamento. Uma em cada três rodadas carrega um cobogó do acervo, e todas fazem cinco ações aleatórias no editor (cliques, arrastes de cantos e curvas, fechar, desfazer, apagar) e trocam a simetria de tempos em tempos. Resultado: nenhum erro, nenhum número inválido e nenhuma mensagem do p5.
- **Acervo**: os seis cobogós sem vazados que se cruzam. Os números foram conferidos com a geometria. Por exemplo, Olinda tem pontes de 2,1 mm (o espaço entre os quadradinhos) e tetos de 7,3 mm (o lado do quadradinho), e o Osório de Carvalho tem teto zero.
- **Pelo menu**: escolher o cobogó da UFCG carrega o H, a simetria, a trama em xadrez e a ficha.
- **STL** com a parede de barro: 160 × 185 × 240 mm na M, apoiada em z = 0, de mesa ou pendente. A parede de 10 mm quase dobra o material em relação à de 3,5 mm (639 g contra 367 g na M).
- **Limitação conhecida**: a triangulação do p5 deixa junções em "T" nas faces. Os fatiadores costumam consertar isso sozinhos, mas o STL ainda não foi aberto num fatiador.

## Para a etapa final (3ª entrega)

- **Imprimir de verdade**: abrir o STL no Bambu Studio, imprimir uma luminária P e comparar a luz real com a simulação, sobretudo o efeito de túnel da parede grossa. A foto e as medidas entram no README.
- **Malha estanque**: triangular cada face módulo a módulo, sem junções em "T".
- **Vários módulos na trama**: hoje a trama gira ou espelha um só módulo. Athos Bulcão usou quatro desenhos diferentes. A ideia é poder desenhar até quatro módulos e montar a trama com eles.
- **PLA translúcido**: simular a parede de PLA branco leitoso brilhando, com a transmitância medida por Wang e Zhou (65–73% a 0,8 mm, 50–65% a 1,6 mm, 30–45% a 2,4 mm).
- **Link compartilhável**: o desenho inteiro guardado no endereço da página.
- **Do ateliê para a loja**: levar o desenho criado para a página da Luminária Cobogó na loja da BRALMA, onde a peça pode ser encomendada.

## Referências

- ARAÚJO, Adriana Castelo Branco Ponte de; ENGLER, Rita de Castro. Design e modernidade de cobogós na arquitetura do Nordeste: exemplares de um patrimônio construtivo regional. *Revista Arquitetura e Lugar*, Campina Grande, v. 3, n. 11, p. 19–35, 2025.
- WANG, Chen; ZHOU, Zhi-yi. Optical properties and lampshade design applications of PLA 3D printing materials. *BioResources*, v. 18, n. 1, p. 1545–1553, 2023. DOI: 10.15376/biores.18.1.1545-1553.
- HOLANDA, Armando de. *Roteiro para construir no Nordeste*. Recife: UFPE/MDU, 1976 (citado por Araújo e Engler).

Feito com auxílio de AI (Claude).
