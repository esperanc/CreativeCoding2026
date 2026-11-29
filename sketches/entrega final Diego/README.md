---
tags: [AI, Gemini, WebGL, WebAudio, Interativo, ArteGerativa, SinteseVetorial, PatchCables, Wavefolder, CRT, ProjetoFinal]
collection: projeto final/DIEGO D ORSI DUARTE/3
---

# Sintetizador Audiovisual Vetorial Modular 3D (Entrega Final)

**Coleção:** `projeto final/DIEGO D ORSI DUARTE/3`  
**Tags:** `AI`, `Gemini`, `WebGL`, `WebAudio`, `Interativo`, `ArteGerativa`, `SinteseVetorial`, `PatchCables`, `Wavefolder`, `CRT`  
**Autor:** DIEGO D ORSI DUARTE  

---

## 1. Visão Geral do Projeto
O **Sintetizador Audiovisual Vetorial Modular 3D** é uma escultura eletromecânica e sonora interativa desenvolvida em **p5.js (v2.0.0)** com renderização **WebGL** e síntese sonora nativa via **Web Audio API**. Inspirado nos sintetizadores modulares analógicos clássicos (Eurorack/Buchla) e nos osciloscópios vetoriais XY de tubos de raios catódicos (CRT), o sistema traduz razões harmônicas, modulação de frequência (FM), dobramento de onda (*wavefolding*) e roteamento físico por cabos em uma escultura luminosa tridimensional acompanhada de som sintetizado em tempo real.

---

## 2. Evolução das Três Etapas & Análise Crítica Frente à Ideia Original

### 2.1. O que foi concebido na Ideia Original
A proposta inicial partia de uma pergunta central: *como tornar visível e tátil a matemática invisível da síntese sonora modular dentro de um espaço 3D puro, sem depender de menus de texto ou interfaces 2D sobrepostas?*  
Desde o início, o projeto buscou reunir:
1. Um chassi modular tridimensional com quatro osciladores/moduladores acoplados (`OSC_X`, `OSC_Y`, `OSC_Z`, `MOD_FM`).
2. Uma câmara central de interferência vetorial capaz de desenhar curvas de Lissajous e esculturas paramétricas em 3D.
3. Um sistema de cabos de conexão (*patch cables*) que alterasse tanto a geometria visual quanto a resposta sonora do instrumento.

### 2.2. O que foi realizado e superado ao longo das 3 entregas
* **Entrega 1 (Arquitetura Visual & Matemática Vetorial 3D):** Estabelecemos o chassi metálico em WebGL, a iluminação multicamada (`ambientLight`, `directionalLight` e `pointLight` dinâmicos) e o núcleo de curvas vetoriais paramétricas sincronizadas com os indicadores de LED dos quatro módulos.
* **Entrega 2 (Física de Cabos Catenários, Roteamento Direto no Painel 3D e 4 Motores de Síntese):** Evoluímos de uma visualização passiva para um instrumento manipulável diretamente no espaço 3D. Implementamos projeção geométrica 3D $\rightarrow$ 2D sincronizada com a câmera orbital (`createCamera()`), permitindo clicar diretamente nos *jacks* superiores e inferiores para conectar cabos catenários com pulsos luminosos de sinal, girar os *knobs* de multiplicação harmônica e alternar entre quatro algoritmos de síntese (*FM Puro*, *Wavefolder Analógico*, *Ring Modulator* e *Quantizador Geométrico*).
* **Entrega 3 (Síntese Sonora em Tempo Real via Web Audio API & Persistência CRT):** Na etapa final, fechamos o ciclo audiovisual:
  * **Áudio em Tempo Real Acoplado ao Patch:** Implementamos um grafo completo na **Web Audio API** (`OscillatorNode`, `GainNode`, `WaveShaperNode`, `BiquadFilterNode` e `AnalyserNode`) acionado pela **chave física 3D no topo do rack** (ou tecla `S`). Cada mudança nos *knobs*, nos cabos conectados ou nos 4 botões de distorção recalcula instantaneamente as frequências portadoras, a profundidade de FM, a curva não-linear do *Wavefolder* e o corte do filtro ressonante.
  * **Retroalimentação Áudio $\rightarrow$ Visual (`AnalyserNode`):** A amplitude RMS calculada em tempo real pelo analisador de áudio modula a expansão radial, a espessura do feixe vetorial e o brilho dos nós luminosos na câmara central.
  * **Persistência Luminosa de Fósforo (CRT Trail):** Adicionamos um buffer temporal de trilhas com decaimento exponencial dentro da câmara 3D, conferindo profundidade óptica e sensação analógica de osciloscópio real.

### 2.3. Balanço Crítico (Conquistas vs. Limitações Conscientes)
* **Principais Conquistas:** A eliminação total de HUDs textuais 2D manteve a imersão tátil do hardware virtual — todo estado do sistema (frequência de cada módulo, motor ativo, cabos conectados, fluxo de sinal e estado ligado/desligado do som) é legível apenas pelos elementos luminosos e mecânicos do próprio rack. Além disso, o uso de Web Audio API nativa garante latência mínima e compatibilidade direta com o `p5.js v2.0.0` sem bibliotecas externas adicionais.
* **Limitações e Escolhas de Design:** Para manter 60 FPS estáveis em WebGL mesmo durante o arraste orbital contínuo, optou-se por limitar a resolução da curva vetorial a 260 vértices por camada e 6 camadas de persistência CRT, equilibrando fluidez visual e riqueza harmônica. Em dispositivos móveis sem mouse de três botões, a interação por toque prioriza o clique direto nos conectores e botões do painel.

---

## 3. Guia de Controles Interativos
* **Chave Superior Central do Rack ou Tecla `S`:** Liga / desliga o motor de síntese sonora em tempo real (**Web Audio API**).
* **Arrastar com Botão Esquerdo / Scroll:** Orbita a câmera 3D livremente e aplica zoom sobre o rack.
* **Clique nos Jacks (`Superior` $\rightarrow$ `Inferior`):** Seleciona uma saída de sinal (`OSC_X`, `OSC_Y`, `OSC_Z` ou `MOD_FM`) e conecta um cabo catenário 3D a uma das 8 portas de modulação inferiores (`FM_DEPTH`, `WAVEFOLD`, `RING_MOD`, `Z_WARP`, `PHASE_SYNC`, `HARMONIC_MUL`, `RADIAL_PULSE`, `CHAMBER_SPIN`).
* **Clique nos Knobs ou Teclas `1` a `4`:** Avança o multiplicador harmônico (1x a 8x) de cada módulo, alterando tanto a geometria quanto a afinação musical do oscilador correspondente.
* **Clique nos 4 Botões Luminosos da Câmara ou Tecla `M`:** Alterna entre os 4 motores de síntese (*FM Puro*, *Wavefolder*, *Ring Modulator* e *Quantizador*).
* **Tecla `P`:** Alterna entre os 4 presets harmônicos curados (*Harmonia Áurea*, *Cristal Wavefolder*, *Modulação em Anel* e *Arquitetura Quantizada*).
* **Tecla `R`:** Gera um *patch* audiovisual aleatório.
* **Teclas `C` / `X`:** Adiciona um novo cabo aleatório (`C`) ou desconecta o último cabo (`X`).
* **Tecla `Espaço`:** Congela / retoma a evolução temporal da fase.
