---
title: Leviathan
tags: [AI, Gemini, Claude, WebGL, buildGeometry, ProceduralAnimation, InverseKinematics, Verlet, Boids, FSM]
collection: projeto final/Thalisson Braga/2
---

# Leviathan Abissal e Cinemática Procedural (Etapa 2 / 3)

Este projeto final desenvolve, ao longo de três semanas, uma simulação interativa de uma criatura abissal colossal (Leviathan biomecânico/quitinoso) nadando em uma fossa oceânica profunda no modo WebGL do p5.js v2.

## Etapa 1 (concluída)
- **Locomoção vertebral por cinemática de cadeia (32 segmentos)** com base ortonormal (*Forward*, *Up*, *Right*) por vértebra e onda muscular hidrodinâmica.
- **Morfologia quitinosa com `buildGeometry()`**: crânio, mandíbula, vértebras com quilha dorsal, costelas, barbatanas peitorais e leque caudal.
- **Bioluminescência progressiva** ao longo do corpo.
- **Ecossistema abissal**: cúpula oceânica, chaminés hidrotermais e neve marinha.

## O que foi implementado nesta Etapa 2
- **Tentáculos com física de Verlet 3D** (`src/tentacle.js`): 4 filamentos na coroa do crânio e 2 fitas sensoriais nas barbatanas, com inércia, arrasto da água, correnteza e restrições de comprimento por relaxação iterativa. Pontas com bulbo luminoso.
- **Cardume de Boids 3D** (`src/boids.js`): 90 peixes com separação, alinhamento e coesão, evasão da cabeça **e do corpo** do Leviathan e estado de pânico (aceleram e mudam de cor). Vizinhança calculada com **grade espacial** (O(N) em vez de O(N²)).
- **IA por máquina de estados** (`src/leviathan.js`): `PATROL → HUNT → LUNGE → RECOVER`. O Leviathan patrulha em oito, escolhe a presa mais próxima, dá o bote e, ao capturar, a presa reaparece do lado oposto da fossa com uma explosão de partículas.
- **Bote da mandíbula**: a mandíbula é uma mola amortecida que abre conforme a cabeça se aproxima do alvo e fecha com força na mordida.
- **Cor de agressividade**: olhos, fotóforos e tentáculos passam do ciano calmo ao carmesim durante a caça.

### Melhorias técnicas em relação à versão inicial
- **Código modular**: o `sketch.js` único de ~1100 linhas foi dividido em módulos com responsabilidade clara (ver abaixo) e todos os números mágicos foram para `src/config.js`.
- **Física em passo fixo (60 Hz)**: o comportamento é igual em monitores de 30, 60 ou 144 Hz.
- **Desempenho**: cardume, tentáculos e partículas são escritos em malhas dinâmicas (`DynamicMesh`) enviadas com uma única chamada `model()`; o laço dos Boids não aloca vetores. No mesmo navegador, o custo do quadro (simulação + renderização) caiu de ~21 ms para ~8 ms, mesmo com mais peixes e cenário.
- **Correções de bugs**:
  - a criatura era desenhada de cabeça para baixo (quilha virada para o chão, mandíbula em cima);
  - o Leviathan e os peixes escapavam da fossa (a cabeça chegava a `y = -945`); agora há contenção suave + limite rígido no teto, no chão e nas paredes;
  - a isca não seguia o cursor depois de girar a câmera; agora o cursor é projetado no mundo por um raio da câmera;
  - a neve marinha "saltava" a cada ciclo; agora o laço é contínuo;
  - o corpo quase não aparecia por falta de luz; iluminação e materiais foram rebalanceados e os elementos luminosos são desenhados num passe sem iluminação.
- **Painel (HUD)** com estado da IA, modo, presas capturadas e FPS.

## Estrutura dos arquivos
| Arquivo | Responsabilidade |
|---|---|
| `sketch.js` | `setup`/`draw`, laço de passo fixo, passes de renderização e entrada |
| `src/config.js` | todos os parâmetros ajustáveis |
| `src/util.js` | bases ortonormais, contenção, helpers de malha e `DynamicMesh` |
| `src/meshes.js` | malhas procedurais (`buildGeometry`) |
| `src/boids.js` | cardume (Boids 3D + grade espacial) |
| `src/tentacle.js` | tentáculos (Verlet 3D) |
| `src/leviathan.js` | criatura: cinemática vertebral, FSM, mandíbula e renderização |
| `src/environment.js` | cenário e partículas de captura |
| `src/camera.js` | câmera orbital e projeção do cursor |
| `src/hud.js` | painel HTML |

## Controles
- **Arrastar com o mouse**: gira a câmera (`orbitControl`); **roda do mouse**: zoom.
- **Duplo clique** ou **`M`**: alterna entre o **modo autônomo** (caça ao cardume) e o **modo isca** (o Leviathan persegue a isca bioluminescente sob o cursor).
- **`P`** ou **espaço**: pausa. **`R`**: recentra a câmera. **`H`**: oculta o painel.
- **`S`**: salva um frame como `thumbnail.png` para validação no p5Front.

## Planejamento da Etapa 3 (Semana 3) - Shaders, Câmeras e Áudio
- **Shader customizado de cáusticas submarinas e neblina abissal (*depth fog*)** para reforçar a escala colossal.
- **Modos de câmera**: livre (`orbitControl`), dorsal (atrás do crânio) e submarino/ROV com holofote `spotLight` controlado pelo jogador.
- **Áudio procedural via Web Audio API**: reverberações graves hidrofônicas, estalos de sonar e deslocamento de água proporcional à velocidade da criatura.
