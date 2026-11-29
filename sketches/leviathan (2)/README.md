---
title: Leviathan Abissal e Cinemática Procedural - Etapa 3 (final)
tags: [AI, Gemini, Claude, WebGL, Shaders, GLSL, buildGeometry, ProceduralAnimation, InverseKinematics, Verlet, Boids, FSM, Camera, spotLight, WebAudio, ProceduralAudio]
collection: projeto final/Thalisson Braga/3
---

# Leviathan Abissal e Cinemática Procedural (Etapa 3 / 3 — versão final)

Simulação interativa de uma criatura abissal colossal (um Leviathan biomecânico de quitina) que nada e caça num cardume, no fundo de uma fossa oceânica. Tudo é procedural: as malhas, a animação, a IA, a água e o som. Nenhum arquivo de modelo, textura ou áudio é carregado. Feito no modo WebGL do p5.js v2.

![thumbnail](thumbnail.png)

## Controles

| Entrada | Ação |
|---|---|
| **C** | troca a câmera: **livre → dorsal → ROV** (com transição suave) |
| Arrastar o mouse / roda | gira a câmera / zoom (no ROV, arrastar move o olhar) |
| **W A S D** (ou setas), **Q / E** | pilotam o ROV; Q sobe e E desce |
| **L** | liga e desliga o holofote do ROV |
| Duplo clique ou **M** | alterna entre o modo **autônomo** (caça ao cardume) e o modo **isca** (persegue a isca sob o cursor) |
| **N** | liga e desliga o som (o áudio começa no primeiro clique ou tecla, por regra dos navegadores) |
| **P** / espaço | pausa |
| **R** | recentraliza a câmera ou o ROV |
| **H** | oculta o painel |
| **T** | salva o quadro como `thumbnail.png` |

## O que foi implementado na Etapa 3

### 1. Shaders da água abissal (`shaders.js`)
Em vez de escrever um shader do zero, que desligaria as luzes do p5, usei a API de *hooks* do p5 v2 (`baseMaterialShader().modify()` e `baseColorShader().modify()`). Ela injeta GLSL nos shaders padrão. `ambientLight`, `pointLight` e `spotLight` continuam funcionando, e o meio aquático é aplicado por cima, por pixel, em coordenadas do mundo:

- **Neblina por absorção espectral (*depth fog*):** a transmitância é `exp(-distância × coeficiente)` com um coeficiente diferente para cada canal. Como na água de verdade, o vermelho some primeiro. Objetos distantes perdem o calor da cor e se fundem num azul-petróleo escuro.
- **Cor da água pela direção do olhar:** mais clara quando se olha para cima (resto de luz da superfície) e quase preta quando se olha para o fundo.
- **Cáusticas:** "redes" de luz animadas (senoides deformadas por outras senoides e elevadas a uma potência), projetadas só nas faces voltadas para cima e mais fortes perto do teto.
- **Luz volumétrica do holofote:** o raio de cada pixel é percorrido em 14 passos (*ray marching*). Cada passo dentro do cone soma a luz espalhada pelas partículas da água, o que forma os feixes visíveis no escuro. Um deslocamento aleatório por pixel elimina o bandeamento.
- **Acabamento de câmera submarina:** vinheta e grão fino.
- A bioluminescência (olhos, fotóforos, peixes e tentáculos) usa uma neblina mais fraca, então a luz própria "atravessa" melhor a água.

### 2. Sistema de câmeras (`camera.js`)
- **Livre:** órbita com `orbitControl`, como nas etapas anteriores.
- **Dorsal (perseguição):** a câmera fica atrás e acima do crânio. Ela persegue a criatura com suavização exponencial e olha à frente da cabeça, então dá para "montar" no Leviathan durante a caça.
- **ROV (submarino pilotado):** movimento com inércia e arrasto da água. Um **holofote `spotLight`** sai do casco na direção do olhar. Nesse modo, a luz ambiente da fossa cai para 35%, então é o holofote do jogador que revela a cena.
- A troca de modo interpola posição e alvo durante 0,8 s (smoothstep), sem corte seco. Ao entrar no ROV, ele assume a posição e a direção da câmera anterior.
- A isca continua sob o cursor em todos os modos, porque o cursor é projetado no mundo por um raio da câmera.

### 3. Áudio procedural (`audio.js`)
Tudo é sintetizado com a Web Audio API, sem nenhum arquivo de som:
- **Hidrofone:** dois osciladores dente-de-serra muito graves e levemente desafinados (batimento lento), mais ruído marrom, passando por um filtro passa-baixa com LFO lento (as "correntes").
- **Deslocamento de água:** ruído num filtro passa-banda. A frequência e o volume seguem a **velocidade da cabeça** do Leviathan. O som tem posição em estéreo (*panning*) e é atenuado pela **distância até a câmera**.
- **Sonar com eco físico:** o atraso do eco é `2 × distância / velocidade do som`, ou seja, o tempo de ida e volta até a criatura. O ping fica mais frequente durante a caça.
- **Chamado do Leviathan:** um gemido grave que desliza de tom quando ele começa a caçar.
- **Mordida:** pancada grave e estalo filtrado no momento da captura.
- **Reverberação da fossa:** um `ConvolverNode` com resposta ao impulso **gerada proceduralmente** (ruído com decaimento exponencial), e um compressor na saída.

### 4. Correções e robustez (encontradas testando)
- **11 mil avisos no console:** o validador de parâmetros do p5 2.0.0 (*Friendly Error System*) acusa por engano `createVector(x, y, z)` com a mensagem "Expected at most 1 argument". Esses avisos aparecem no p5.js não minificado e em ferramentas como o p5Front, mas o `p5.min.js` e o editor os escondem. Também descobri que `createVector()` sem argumentos cria um vetor **2D** no p5 2.0. Todas as chamadas passaram para um helper `newVec()` (`new p5.Vector(x, y, z)`), e o console ficou zerado.
- **`keyIsDown(87)` não funciona no p5 2.0.0:** a função passou a indexar as teclas por `KeyboardEvent.key`/`.code`, e não pelo código numérico. Os controles do ROV agora rastreiam as teclas físicas pelo `KeyboardEvent.code`. Isso independe da versão do p5, do layout do teclado e do Caps Lock, e limpa as teclas quando a janela perde o foco, para nenhuma ficar "presa".
- O olhar do ROV mede o arrasto entre quadros, em vez de depender de `movedX`/`movementX`, que nem todo ambiente fornece.
- Espaço e setas não rolam mais a página quando o sketch roda dentro de um iframe.
- Um favicon embutido elimina o erro 404 de `favicon.ico`.

### Como foi testado
- Chrome *headless* automatizado (Puppeteer) na GPU real, carregando o **p5.js 2.0.0 não minificado** (com o Friendly Error System ligado, para ver as mesmas mensagens que o p5Front mostra). O roteiro percorre os três modos de câmera, liga e desliga o holofote, troca isca/autônomo por tecla e por duplo clique, pilota o ROV com WASD/QE e com o mouse, testa pausa, mudo, R, H e T (salvar), redimensiona a janela de 640×400 para 1024×600 e roda 45 s seguidos.
- Resultado: **0 mensagens no console** (sem erros nem avisos), shaders compilando, áudio em estado `running`, nenhuma posição `NaN` na simulação, 8 presas capturadas em ~58 s de simulação e cerca de 75 FPS em 1280×720 (Radeon RX 6600), igual nos três modos.
- O teste com folha de contato dos quadros revelou um bug visual: o feixe volumétrico aparecia "solto" fora do modo ROV. Ele foi corrigido; o feixe agora só existe quando o holofote está ativo no ROV.

## Análise: ideia original × o que foi realizado

A proposta, desde a Etapa 1, era **uma criatura abissal colossal com anatomia e movimento críveis, um ecossistema que reagisse a ela e uma ambientação (luz, água e som) que transmitisse escala e profundidade**. O plano foi dividido em três semanas:

| Planejado | Situação |
|---|---|
| **Etapa 1:** cinemática vertebral, morfologia com `buildGeometry`, bioluminescência, cenário abissal | ✅ Concluído |
| **Etapa 2:** tentáculos de Verlet, cardume de Boids com fuga, IA por máquina de estados, bote da mandíbula | ✅ Concluído, com refatoração modular, física em passo fixo e o custo por quadro de ~21 ms para ~8 ms |
| **Etapa 3:** shader de cáusticas + neblina abissal | ✅ Concluído, e além do plano: absorção **espectral** por canal, cor da água pela direção do olhar e **luz volumétrica** do holofote |
| **Etapa 3:** câmeras livre, dorsal e ROV com `spotLight` | ✅ Concluído, com transições suaves e ROV com inércia |
| **Etapa 3:** áudio procedural (graves hidrofônicos, sonar, deslocamento de água pela velocidade) | ✅ Concluído, mais reverb por convolução, eco do sonar pela distância real, chamado de caça, som da mordida e estéreo pela posição |

**Em que ficou melhor que o plano.** Usar os *hooks* do p5 v2 em vez de um shader isolado manteve toda a iluminação do p5 e permitiu aplicar a água a **todos** os objetos (com e sem iluminação) de forma consistente. A absorção por canal e a luz volumétrica não estavam no plano e são o que mais transmite a sensação de "fundo do mar". No áudio, ligar os parâmetros à simulação (velocidade → água, distância → eco e volume, estado da IA → chamado e ritmo do sonar) faz o som contar o que está acontecendo, mesmo fora do campo de visão.

**Limitações e desvios honestos.**
- As **cáusticas** são uma aproximação artística (padrão procedural), não luz traçada fisicamente. A uma profundidade abissal real não haveria luz solar. Por isso elas são fracas no leito e mais fortes perto do teto.
- O p5 não tem **sombras**, então o holofote ilumina, mas não projeta a silhueta do Leviathan no leito.
- A IA da criatura **não reage ao ROV nem ao holofote**. Seria a extensão natural: atração pela luz ou ataque ao submarino.
- O áudio só começa após o primeiro clique ou tecla. Isso é uma regra dos navegadores, não uma escolha de design.
- A luz volumétrica custa 14 passos por pixel. Na GPU testada o custo não aparece, mas em máquinas sem aceleração gráfica (renderização por software) o sketch fica lento.

## Estrutura dos arquivos

| Arquivo | Responsabilidade |
|---|---|
| `sketch.js` | `setup`/`draw`, laço de passo fixo, passes de renderização e entrada |
| `config.js` | todos os parâmetros ajustáveis (mundo, IA, câmeras, água, áudio) |
| `util.js` | `newVec`, bases ortonormais, contenção, helpers de malha e `DynamicMesh` |
| `meshes.js` | malhas procedurais (`buildGeometry`) |
| `boids.js` | cardume (Boids 3D com grade espacial) |
| `tentacle.js` | tentáculos (Verlet 3D) |
| `leviathan.js` | criatura: cinemática vertebral, FSM, mandíbula e renderização |
| `environment.js` | cenário e partículas de captura |
| `shaders.js` | **[Etapa 3]** neblina espectral, cáusticas, luz volumétrica, vinheta |
| `camera.js` | **[Etapa 3]** câmeras livre, dorsal e ROV, holofote, projeção do cursor |
| `audio.js` | **[Etapa 3]** áudio procedural (Web Audio API) |
| `hud.js` | painel HTML |

## Resumo das etapas anteriores
- **Etapa 1:** locomoção por cadeia de 32 vértebras com base ortonormal (*forward*, *up*, *right*) e onda muscular; crânio, mandíbula, vértebras com quilha, costelas, barbatanas e leque caudal com `buildGeometry()`; fotóforos com pulso; cúpula oceânica, chaminés hidrotermais e neve marinha.
- **Etapa 2:** 6 tentáculos com Verlet 3D (inércia, arrasto, correnteza e restrições de comprimento); cardume de 90 Boids com grade espacial, fuga da cabeça e do corpo e estado de pânico; máquina de estados `PATROL → HUNT → LUNGE → RECOVER`; mandíbula como mola amortecida; cor de agressividade do ciano ao carmesim; física em passo fixo a 60 Hz; malhas dinâmicas desenhadas com uma única chamada `model()`.

## Uso de IA
- As etapas 1 e 2 foram desenvolvidas com apoio do **Gemini**.
- A etapa 3 (shaders, câmeras, áudio, testes automatizados e correções de compatibilidade com o p5 2.0.0) foi desenvolvida com apoio do **Claude** (Claude Code). Ele leu o código existente, consultou o código-fonte do p5 2.0.0 para usar a API de *hooks* de shader e montou o roteiro de testes no Chrome que encontrou os problemas descritos acima.
