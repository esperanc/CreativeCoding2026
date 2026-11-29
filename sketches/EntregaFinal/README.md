---
title: Quilômetros Depois
tags: [AI, ChatGPT, p5.js, WebGL, narrativa, estrada, 3D]
collection: projeto final/ARTHUR FREITAS RAMOS/1
---

# Quilômetros Depois

**Arthur Freitas Ramos · Creative Coding · Entrega 3 de 3 · versão final**

Uma estrada. Dois viajantes. Algo que ainda não se revela.

## Conceito

Uma narrativa tridimensional em que o tempo é medido pela distância. O observador avança por uma estrada e encontra os mesmos dois personagens, em momentos diferentes, junto de uma caixa laranja. Os trechos vazios entre os encontros deixam espaço para imaginar o que aconteceu fora de campo.

A estrada retoma um motivo dos primeiros exercícios da disciplina e o transforma no eixo temporal da história. Não se pode voltar ao que já passou. O cenário tem aparência de maquete geométrica: árvores facetadas, montanhas de poucos polígonos, personagens montados com primitivas e materiais de cores sólidas. A intenção é despertar curiosidade e mistério.

## Cenário preservado e ampliado

A paisagem refinada na Entrega 1 é preservada: um vale com colinas trianguladas, bosques e três camadas de montanhas. A distribuição dos elementos varia entre execuções, mantendo clareiras nos encontros para preservar a leitura dos personagens e da caixa.

- Pinheiros, árvores de copa arredondada e árvores alongadas, em verdes e tons dourados.
- Arbustos, pedras, tufos de capim e pequenas flores claras e amarelas no acostamento.
- Cercas de madeira em trechos alternados, bordas de cascalho e balizadores com refletores noturnos.
- Nuvens facetadas com deslocamento lento, halo solar, aves ao longe e pequenos pontos de luz na vegetação durante a noite.
- Copas e capim com movimentos discretos de vento.
- Paleta de céu e vegetação refinada, com névoa para separar os planos da paisagem.

O relevo e os elementos se reciclam ao longo do caminho. A altura de cada árvore e arbusto é calculada sobre os mesmos triângulos do terreno, mantendo as bases apoiadas nas encostas. As geometrias compostas são construídas com `buildGeometry()` e reutilizadas com `model()`; os trechos de relevo descartados liberam seus buffers antes da substituição. Elementos distantes usam menos detalhes de composição para controlar o custo de renderização.

Na segunda entrega, o ciclo de luz se estende para acompanhar outro dia. Depois da primeira noite, o céu volta gradualmente ao amanhecer e chega a um pôr do sol na disputa. O transporte ocorre sob a luz do fim do dia, e o acidente leva a paisagem à hora azul. As mudanças são orientadas pela distância, mantendo a iluminação ligada à dramaturgia.

As aves também passam a ser agentes de um pequeno bando: cada uma se afasta das vizinhas muito próximas, acompanha a direção média do grupo e se aproxima do centro dos vizinhos. Essas regras locais de separação, alinhamento e coesão geram movimentos coletivos sem mudar a ordem da história.

## Narrativa completa

1. **O encontro, na margem direita:** ao amanhecer, o viajante azul vira a cabeça para a caixa antes de apontar. O viajante creme segue o gesto com o olhar à distância. Curiosidade e cautela se expressam pela posição e pela inclinação dos corpos.
2. **A investigação, na margem esquerda:** durante o dia, os dois se aproximam do objeto. O azul testa a tampa, que não abre. O outro examina a caixa. Uma linha muito discreta na tampa antecipa o próximo encontro.
3. **O primeiro brilho, na margem direita:** ao anoitecer, a caixa pulsa. Os viajantes recuam, um deles junto de uma placa, e continuam observando. A caixa ilumina o chão e interfere nos materiais próximos.
4. **A disputa, na margem esquerda:** no pôr do sol seguinte, os viajantes puxam a caixa em direções opostas. O azul puxa primeiro. O creme cede um passo, firma os pés e responde. A caixa muda de direção entre as mãos dos dois.
5. **O transporte, na margem direita:** a caixa está sobre um carrinho improvisado de madeira, com quatro rodas. O viajante azul puxa e o creme empurra. Seus passos e esforços não coincidem, deixando visível uma cooperação ainda desajeitada.
6. **O acidente, na margem esquerda:** o carrinho reaparece tombado, com uma roda solta e uma peça quebrada. O azul cai e fica sentado no chão. A câmera acompanha o creme desde o carrinho até o azul. As mãos se encontram antes que o azul comece a se levantar.

7. **A reconciliação, na margem direita:** os viajantes descansam lado a lado sobre a caixa. O viajante creme se vira primeiro e pousa a mão no ombro do azul. O azul responde ao olhar, relaxa os ombros e os dois voltam a observar a paisagem. O objeto deixa de separá-los.
8. **A abertura, na margem esquerda:** os dois erguem juntos a tampa. O forro revela um sol gravado. Uma esfera dourada surge entre as mãos, paira por um instante e ganha altura. A câmera acompanha o rastro até a luz se firmar no céu. O céu clareia, as estrelas desaparecem e o vale recebe uma nova manhã.

A mesma esfera acompanha toda a transformação: ela sai da caixa e permanece no céu depois que passamos pelo último encontro. Os créditos entram à esquerda. O horizonte continua visível enquanto a estrada avança sob o novo amanhecer. A caixa só revela seu conteúdo quando os viajantes deixam de disputá-la e agem juntos.

As cenas não têm títulos na tela nem diálogos. Os nomes acima são apenas documentação do roteiro.

## Como experimentar

- A viagem começa automaticamente ao abrir a página.
- **Mova o mouse** para olhar suavemente para os lados e um pouco para cima ou para baixo.
- Não é preciso interagir para acompanhar a história. A câmera sugere a direção dos encontros, preservando uma pequena margem de olhar.
- A viagem passa rapidamente pelos quadros: cerca de 5 segundos na faixa principal de cada cena, com aproximadamente 6 segundos para o acidente e também para a abertura. A subida da esfera continua depois que passamos pela caixa. A desaceleração é breve e a velocidade aumenta logo após o encontro. O avanço nunca é interrompido pelo usuário.
- Manter o olhar perto dos personagens e da caixa provoca uma resposta discreta no olhar dos viajantes e no brilho do objeto. Essa atenção enriquece o encontro, mas não é necessária para ativar, concluir ou compreender nenhuma cena.
- **Ativar som** liga uma ambiência original de vento, notas que soam do lado de cada encontro e uma harmonia que cresce com a esfera. No desfecho, três notas acompanham o surgimento da luz, sua suspensão e a chegada ao céu. O botão também desliga o som. A viagem começa e termina normalmente em silêncio.
- Nos créditos, **Percorrer de novo** faz uma transição suave antes de reiniciar; também é possível recarregar a página.
- A atenção acumulada pelo olhar deixa o rastro final um pouco mais rico. Nenhum acontecimento depende dessa participação.

A experiência visual não possui comandos de teclado, pontuação nem botão de início. Os únicos botões são o som opcional e a repetição ao final. O ritmo acelerado solicitado pelo autor foi preservado; o desfecho ganha tempo pelo movimento da luz, sem longas pausas diante de quadros estáticos.

## Executar localmente

Abra um terminal nesta pasta e execute:

```sh
python3 -m http.server 8000
```

Depois acesse [http://localhost:8000](http://localhost:8000) em um navegador de computador com WebGL habilitado. Encerre o servidor com `Ctrl+C` quando terminar.

Também é possível abrir `index.html` diretamente no navegador: não há recursos locais carregados por `fetch`. O servidor local é recomendado para desenvolvimento.

É necessária conexão com a internet para carregar **p5.js 2.2.3 pelo CDN jsDelivr**. A versão está fixada para evitar mudanças inesperadas. A biblioteca não é distribuída nesta pasta. Caso o CDN falhe, a página informa o problema de carregamento.

## Arquivos

Todos os arquivos de entrega ficam diretamente na raiz:

```text
index.html      página, metadados, introdução e créditos
style.css       apresentação, céu, tipografia e sobreposição de luz
sketch.js       mundo WebGL, oito cenas, câmera, personagens e luz final
audio.js        som procedural com Web Audio, ativado apenas por gesto do usuário
README.md       conceito, execução, processo e plano das três entregas
thumbnail.png   captura real do sketch em execução
```

Não foi gerado ZIP. Por decisão do autor, o projeto será desenvolvido de forma contínua e o empacotamento será feito por ele. O thumbnail será atualizado junto das futuras versões.

O campo `collection` permanece exatamente `projeto final/ARTHUR FREITAS RAMOS/1`, conforme a identificação indicada pelo autor. A etapa atual é a Entrega 3; o valor da coleção foi preservado deliberadamente.

## Tecnologias e conteúdos da disciplina

- **JavaScript e p5.js 2 / WebGL:** canvas tridimensional, perspectiva e câmera.
- **Transformações hierárquicas:** corpos articulados com quadris, joelhos, ombros e cotovelos, usando `push`, `pop`, translações e rotações.
- **Primitivas geométricas:** caixas, esferas facetadas, cones e elipses. Não há modelos 3D, texturas ou imagens de cenário externas.
- **Geometria procedural reutilizável:** `buildGeometry`, `model`, normais planas e malhas triangulares para árvores, vegetação, nuvens e relevo.
- **Luz e materiais:** luz ambiente e direcional, luz pontual na caixa, materiais emissivos para legibilidade noturna e sombras de contato simplificadas.
- **Interpolação de poses:** o mesmo sistema de personagem recebe parâmetros de corpo e membros para apontar, investigar, puxar, carregar, cair e ajudar. Transições graduais ligam essas ações, além das mudanças de cor, velocidade, direção de olhar e luz.
- **Emergência e agentes:** o bando usa separação, alinhamento e coesão calculados localmente. A variação ambiental permanece independente do roteiro principal.
- **Áudio procedural:** Web Audio API nativa, sem arquivos de música ou bibliotecas adicionais. Vento filtrado, osciladores, envelopes e controle de volume com compressor. O contexto de áudio é criado apenas ao ativar o som e é fechado ao sair da página.
- **Partículas e luz:** um conjunto fixo de 48 partículas fornece o rastro da esfera; a participação do observador regula apenas a quantidade visível.
- **Atenção do observador:** a direção do olhar controla pequenas respostas visuais, preservando o avanço automático e a história para quem apenas assiste.
- **Aleatoriedade com semente por sessão:** posicionamento da vegetação, pedras, montanhas e estrelas. A ordem da narrativa é fixa.
- **Movimento com `deltaTime`:** velocidade em unidades por segundo; limite de 50 ms por atualização evita saltos grandes ao retornar à aba.
- **Reciclagem:** um conjunto fixo de segmentos e elementos de terreno é reposicionado à frente do observador.
- **Composição e perspectiva:** estrada, faixas e balizadores sugerem profundidade; cada encontro possui uma clareira e espaço de observação.

O alvo desta etapa é computador. O canvas acompanha o tamanho da janela e seu redimensionamento; controles por toque e composição para celular não fazem parte do escopo atual.

## Organização para continuidade

O código permanece em um `sketch.js`, dividido em responsabilidades:

| Sistema | Responsabilidade |
| --- | --- |
| `CONFIG` e `PALETTE` | Escalas, velocidade, distâncias e cores |
| `RoadManager` | Desenho e reciclagem dos trechos de estrada |
| `StoryManager` / `StoryScene` | Encontros por distância, desaceleração e encerramento |
| `Character` e `makeTravelerModel` | Modelos facetados dos viajantes, peças articuladas e alcance das mãos até os pontos de contato |
| `POSES` / `interpolatePose` | Poses de esforço, queda, alcance e ajuda, com transições graduais |
| `Handcart` | Carrinho de quatro rodas, plataforma, puxadores e estado quebrado |
| `DayNightCycle` | Céu e iluminação sincronizados com o percurso |
| `CameraController` | Olhar pelo mouse, alvos locais e aproximação gradual do enquadramento |
| `Environment` | Bosques, flores, cercas, nuvens, agentes do bando, sol, lua e estrelas |
| `Terrain` | Colinas trianguladas, altura dos elementos e reciclagem das malhas |
| `SceneryAssets` | Geometrias compostas compartilhadas pelos elementos do cenário |
| `Interface` | Introdução, percurso, créditos e transição para repetir |
| `Soundscape` em `audio.js` | Vento sintetizado, notas dos encontros, harmonia final e controle do som |

O chão está em `y = 0`; valores negativos de `y` apontam para o céu. O caminho à frente usa `z` negativo. A câmera permanece perto da origem e o mundo se desloca em sua direção. Para posicionar uma cena, subtrai-se sua distância narrativa da distância percorrida. Apenas um quadro de personagens é desenhado por vez, evitando versões simultâneas dos viajantes.

## Evolução e plano das três entregas

A versão final continua a Entrega 2 com seus personagens refinados, pegas articuladas e enquadramentos locais. As seis cenas anteriores permanecem; reconciliação e abertura concluem a relação entre os viajantes. O ciclo passa a terminar no amanhecer produzido pela própria caixa, com som opcional, partículas, créditos finais e repetição por escolha do observador.

### Entrega 1 — O encontro · implementada

- Estrada contínua e reciclável; movimento automático com desacelerações.
- Maquete geométrica e personagens com identidade visual constante.
- Três cenas: encontro, investigação e primeiro brilho.
- Transição de amanhecer para dia, entardecer e noite.
- Olhar pelo mouse, introdução breve e encerramento aberto.
- Refinamento do cenário: vale, vegetação variada, flores, cercas, nuvens, aves e atmosfera noturna.

### Entrega 2 — A disputa · implementada

- Preservação das três primeiras cenas e do cenário ampliado.
- Personagens com articulações reutilizáveis e transições de poses mais expressivas.
- Três novas cenas: disputa pela caixa, transporte em carrinho e acidente seguido de ajuda.
- Carrinho de madeira com quatro rodas, movimento durante o transporte e estado quebrado no acidente.
- Novo ciclo de luz para acompanhar o segundo dia e a transformação da relação entre os viajantes.
- Bando de agentes com regras locais e resposta visual discreta à atenção pelo mouse.
- Novo encerramento após o gesto de cuidado, preparando a continuação da história.

### Entrega 3 — A abertura · implementada

- Preservação e revisão das seis cenas anteriores para uma história contínua.
- Reconciliação e abertura conjunta da caixa, com tampa articulada e mãos acompanhando a pega.
- Esfera luminosa que sobe, deixa um rastro e passa a iluminar o vale como novo sol.
- Estrada seguindo sob o amanhecer, créditos e repetição com transição.
- Áudio opcional sintetizado no navegador, partículas e atenção acumulada.
- Personagens, créditos e documentação consolidada do processo.

As três entregas estão implementadas na mesma base. A versão refinada da Entrega 2 foi preservada no commit `d4b1524` antes da conclusão. Os ZIPs preexistentes na pasta pertencem ao autor e não foram atualizados nem substituídos.

## Uso de IA

O projeto foi desenvolvido com auxílio do ChatGPT/Codex na ideação, no planejamento, na estruturação e implementação do código e na verificação técnica. Arthur Freitas Ramos definiu o conceito, a direção estética, a seleção da narrativa e o escopo das entregas, orientando e revisando o desenvolvimento.

## Referências

A direção artística parte do roteiro do autor e dos exercícios anteriores da disciplina, incluindo a estrada em perspectiva e a experiência de modelagem procedural “Arqueologia do Cursor”. A caixa laranja também retoma a necessidade de contraste e legibilidade aprendida nesse processo. Não foram usados modelos, imagens, músicas ou trabalhos de outros alunos como assets.

Referências técnicas consultadas:

- [Boas práticas de Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices): ativação por gesto explícito e controle do áudio pelo visitante. O áudio da obra é sintetizado pelo código e não usa gravações externas.

- [Documentação do p5.js](https://p5js.org/reference/): primitivas, transformações, câmera e execução do sketch.
- [Materiais no p5.js](https://p5js.org/examples/3D-Materials/): relação entre formas geométricas e iluminação.
- [Material emissivo](https://p5js.org/reference/p5/emissiveMaterial/): manter o objeto visível mesmo em uma cena noturna. O material por si só não ilumina outras formas; a cena combina esse material com uma luz pontual e elipses translúcidas no chão.
- [buildGeometry](https://p5js.org/reference/p5/buildGeometry/) e [clearColors](https://p5js.org/reference/p5.Geometry/clearColors/): construir formas compostas uma vez e reutilizá-las com materiais adequados ao horário da narrativa.

## Histórico de verificação — Entrega 1

Verificação realizada em 13/11/2026, no Google Chrome com WebGL, usando o p5.js real carregado pelo CDN:

- Percurso completo do início aos créditos sem mouse, teclado ou cliques; os três encontros ocorreram na ordem esperada. A estrada seguiu avançando após o encerramento.
- Console sem erros ou avisos durante o percurso e na inspeção visual da versão final.
- Aproximadamente 60 FPS no computador de teste; isso não constitui garantia de desempenho em todo equipamento.
- Movimento simulado a 30, 60 e 120 FPS com diferença inferior a 0,02 segundo até a mesma distância final; aproximadamente 15 segundos na faixa principal de leitura de cada encontro.
- Verificação da atualização de movimento com intervalos de 1 e 10 segundos: ambos limitados a 50 ms de avanço, sem saltar cenas. Intervalos negativos são tratados como zero.
- Movimento do mouse para os dois lados e redimensionamento em 1920 × 1080, 1440 × 900 e 1024 × 768.
- Número de segmentos e grupos de cenário permanece limitado: 16 segmentos de estrada, 16 trechos de relevo e 36 grupos recicláveis de vegetação e detalhes.
- Após o refinamento do cenário, o percurso completo foi repetido com os três encontros e créditos, mantendo aproximadamente 60 FPS no computador de teste e console sem erros ou avisos.
- A malha do relevo foi conferida contra a função de altura usada pelos objetos, sem diferença nos vértices; todas as normais do chão apontam para cima. Em uma verificação estendida até 24.000 unidades de percurso, o cache gráfico variou entre 64 e 73 geometrias, com liberação dos trechos substituídos.
- Capturas revisadas de encontro, investigação, brilho, reflexo final e créditos. `thumbnail.png` é uma captura da primeira cena renderizada pelo próprio sketch, sem interface do navegador.
- Mensagem de erro conferida com o carregamento do CDN bloqueado propositalmente.
- Abertura direta de `index.html` também conferida no Chrome.

A execução no p5Front e o empacotamento não foram realizados; ficam sob responsabilidade do autor, conforme o escopo combinado. Não foi testado em outros navegadores nem em celular.

## Histórico de verificação — Entrega 2

Verificação da versão inicial da Entrega 2, realizada em **20/11/2026**, no Google Chrome com WebGL e o p5.js 2.2.3 real pelo CDN, abrindo `index.html` diretamente. Os tempos e velocidades desta lista antecedem o ajuste de ritmo descrito abaixo:

- Percurso completo sem interação, com os seis encontros na ordem correta, margens alternadas e créditos após o acidente. O avanço se manteve positivo, entre 40 e 112 unidades por segundo. O roteiro funciona mesmo com atenção do observador igual a zero.
- Aproximadamente 205 segundos observados até os créditos e o trecho seguinte. A duração é resultado do percurso, não uma meta fixa.
- Média de **60,01 FPS** e mínimo amostrado de **59,52 FPS** no computador de teste; desempenho em outros equipamentos pode variar.
- Movimento simulado em 30, 60 e 120 FPS: diferença inferior a 0,02 segundo para alcançar a mesma distância, com cerca de 14,83 segundos na faixa principal de leitura de cada cena.
- Mouse para os dois lados e canvas em 1920 × 1080, 1440 × 900 e 1024 × 768.
- Atenção testada por movimento real do mouse: o valor subiu de 0 para aproximadamente 0,92, com a viagem seguindo normalmente. A velocidade no mesmo ponto foi idêntica com e sem atenção.
- Conjuntos estáveis durante a viagem: 16 segmentos de estrada, 36 grupos de cenário e 16 trechos de relevo.
- Capturas revisadas das seis cenas, além de três momentos do acidente: queda, aproximação e ajuda para levantar. As poses e os apoios foram refinados após essa revisão.
- Nenhum erro ou aviso no console e nenhum recurso com falha nos testes. A captura `thumbnail.png` corresponde à cena de transporte desta segunda entrega, renderizada pelo sketch.

A Entrega 1 com o cenário refinado está preservada no commit `f43d90c`, permitindo comparar a evolução sem perder a versão anterior. Os testes foram executados com ferramentas temporárias fora da pasta de entrega. Não foi criado ZIP nem realizada submissão ao p5Front. Naquela etapa, a abertura da caixa, a conclusão e o áudio ainda estavam reservados à Entrega 3, agora implementada.

### Ajuste de ritmo

Após a avaliação do autor, a viagem ficou mais rápida para reduzir o tempo diante de quadros relativamente estáticos:

- Velocidade nos intervalos: de 112 para 185 unidades por segundo.
- Velocidade nas cenas: de 40 para 115; no acidente, 95 para preservar a sequência de queda e ajuda.
- Faixa de desaceleração encurtada, com retomada mais cedo após cada encontro.
- Introdução começa a desaparecer aos 3,8 segundos, liberando a vista antes do primeiro encontro.
- Simulação até a entrada dos créditos: de aproximadamente 199 para **85,5 segundos**. A faixa principal de observação passa de 14,8 para cerca de **5 segundos**, ou **6 segundos no acidente**.
- Simulações em 30, 60 e 120 FPS diferiram menos de 0,03 segundo. Poses, iluminação e acontecimentos continuam sincronizados com a distância.
- O percurso acelerado foi conferido integralmente no Chrome: seis cenas em ordem, créditos alcançados, conjuntos de cenário estáveis e console sem erros ou avisos, com média aproximada de 60 FPS no computador de teste.

### Verificação do refinamento das seis cenas

A comparação usou a semente `117042` nas duas versões. Cada encontro foi registrado nas mesmas 85 posições do percurso, desde a aproximação até a saída. Nas amostras com a pega completa, todos os alvos da tampa, das alças, do carrinho e da ajuda ficaram ao alcance dos braços articulados.

No Chrome com WebGL, em 1440 × 900 e com o mouse parado, os créditos apareceram em **85,5 segundos** nas duas versões. A média medida foi de **60 FPS** no computador de teste, com os seis encontros em ordem e o console sem erros. O enquadramento também foi conferido em 1024 × 768, com o mouse deslocado para cada lateral.


## Verificação final — Entrega 3

Verificação realizada em **27/11/2026**, no Google Chrome com WebGL, abrindo os arquivos reais e carregando p5.js 2.2.3 pelo CDN:

- **Percurso autônomo completo:** oito encontros na ordem correta e créditos sob o novo sol. Sem cliques ou movimento do mouse, a história chegou ao fim em silêncio, com atenção acumulada igual a zero. A estrada continuou avançando depois dos créditos.
- **Ritmo:** simulação até os créditos em aproximadamente **118,5 segundos**; cerca de 5 segundos na faixa principal dos quadros e 6 segundos no acidente e na abertura. O movimento da esfera continua além desse último quadro. As simulações de 30, 60 e 120 FPS diferiram menos de 0,03 segundo.
- **Desempenho observado:** média aproximada de **59,98 FPS** e mínimo amostrado de **59,52 FPS** no computador de teste. Os conjuntos permaneceram limitados a 16 segmentos, 36 grupos de cenário, 16 trechos de relevo e 48 partículas disponíveis.
- **Revisão visual:** capturas das oito cenas e das fases de abertura, subida, novo sol e créditos. As mãos, a pose sentada, os materiais e a leitura do encerramento foram revisados.
- **Som:** contexto de áudio ausente antes do clique; início por botão, sinal sonoro medido e retorno ao silêncio ao desligar. A harmonia final e as notas dos encontros foram acionadas sem recursos de áudio externos.
- **Repetição:** o botão dos créditos foi testado até a navegação e o reinício. A nova viagem começou com distância inicial, créditos ocultos e áudio desligado.
- **Janela e controle:** mouse e canvas em 1920 × 1080, 1440 × 900 e 1024 × 768. As capturas finais foram revisadas após o acabamento visual.
- **Console:** nenhum erro ou aviso durante o percurso e na revisão das capturas finais. Sintaxe dos dois arquivos JavaScript e consistência do diff verificadas.
- **Thumbnail:** captura real da abertura da caixa nesta versão final, sem interface do navegador.

A validação local não inclui submissão ao p5Front; o empacotamento continua a cargo do autor. Os arquivos ZIP preexistentes não foram alterados. O alvo continua sendo computador; outros navegadores e celular não foram testados. O p5.js requer internet para carregar pelo CDN, e o áudio pode permanecer desligado sem comprometer a obra.

### Revisão do desfecho

A reconciliação, a abertura e o amanhecer foram comparados antes e depois com a semente `13707`, nos mesmos pontos da estrada. A revisão visual incluiu 1440 × 900 e 1024 × 768. O percurso autônomo passou pelos oito encontros e pelos créditos em silêncio, com cerca de 60 FPS no computador de teste. Com o som ligado, a nota do viajante creme veio da direita e as três notas da abertura avançaram da esquerda para o centro. O botão de repetição voltou ao início com o áudio desligado.
