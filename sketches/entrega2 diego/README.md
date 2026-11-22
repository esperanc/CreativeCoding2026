---
tags: [AI, Gemini, WebGL, Interativo, ArteGerativa, SinteseVetorial, PatchCables, Wavefolder, ProjetoFinal]
collection: projeto final/DIEGO D ORSI DUARTE/2
---

# Sintetizador Vetorial Modular & Câmara de Interferência 3D (Entrega 2)

**Coleção:** `projeto final/DIEGO D ORSI DUARTE/2`  
**Tags:** `AI`, `Gemini`, `WebGL`, `Interativo`, `ArteGerativa`, `SinteseVetorial`, `PatchCables`, `Wavefolder`  
**Autor:** DIEGO D ORSI DUARTE 

---

## 1. Conceito e Visão Geral do Projeto
O **Sintetizador Vetorial Modular 3D** é uma escultura audiovisual interativa inspirada em sintetizadores analógicos modulares (padrão Eurorack/Buchla) e osciloscópios vetoriais XY. Desenvolvido em **p5.js (versão 2)** com renderização **WebGL**, o projeto transforma equações de síntese de sinais (modulação de fase, dobramento de onda e modulação em anel) em formas luminosas tridimensionais suspensas dentro de um rack eletromecânico iluminado.

---

## 2. Novidades Implementadas nesta 2ª Entrega (Semana 2)
Em relação à primeira entrega, foram adicionados os seguintes sistemas interativos e geométricos:

1. **Sistema de Cabos Físicos Catenários 3D (`Patch Cables`):**
   - Curvas tridimensionais suspensas em frente ao rack com simulação de gravidade e balanço harmônico suave, conectando os conectores *jack* de saída dos 4 módulos (`OSC_X`, `OSC_Y`, `OSC_Z`, `MOD_FM`) às 8 portas de modulação do barramento inferior.
   - **Pulsos Luminosos de Sinal:** Esferas emissivas percorrem cada cabo em tempo real na frequência do módulo de origem, indicando visualmente o fluxo de dados e energia.
   - **Conectores P2 Físicos:** Portas ocupadas exibem pinos metálicos coloridos encaixados nos soquetes sextavados.

2. **Roteamento Interativo por Clique no Painel 3D (Projeção 3D $\rightarrow$ 2D):**
   - Clique em um *jack* de saída superior (ele acende um halo seletor branco) e depois clique em qualquer *jack* inferior para conectar um novo cabo e alterar imediatamente o comportamento da escultura central.
   - Clique diretamente sobre qualquer **potenciômetro (knob)** para avançar seu multiplicador de frequência, ou sobre os **4 botões luminosos** na base da câmara para alternar o motor de síntese.
   - Separação inteligente entre **clique** (`dist < 6px`) e **arraste orbital** (`orbitControl`), evitando alterações acidentais ao girar a câmera.

3. **4 Motores de Síntese e Distorção Harmônica (`modoDistorcao`):**
   - **Modo 0 — Interferência FM Pura:** Trajetórias de Lissajous 3D com modulação cruzada de fase.
   - **Modo 1 — Wavefolder Analógico:** Dobramento trigonométrico não-linear do sinal, criando pétalas e dobras cristalinas de alta simetria.
   - **Modo 2 — Ring Modulator (Modulação em Anel):** Multiplicação entre portadoras e modulador, gerando envelopes trançados de bandas laterais.
   - **Modo 3 — Quantizador Geométrico:** Discretização espacial da curva em degraus escalonados.

4. **Presets Harmônicos Curados (`Tecla P`) & Sorteio Aleatório (`Tecla R`):**
   - Quatro configurações matemáticas pré-programadas (*Harmonia Áurea*, *Cristal Wavefolder*, *Modulação em Anel* e *Arquitetura Quantizada*), além do modo gerativo aleatório.

---

## 3. Controles Interativos
- **Arrastar com Botão Esquerdo / Scroll:** Orbitar a câmera 3D e aplicar zoom no rack.
- **Clique nos Jacks (Superior $\rightarrow$ Inferior):** Cria ou substitui conexões de cabos catenários.
- **Clique nos Knobs ou Teclas `1`–`4`:** Ajusta o multiplicador de frequência de cada módulo (`OSC_X`, `OSC_Y`, `OSC_Z`, `MOD_FM`).
- **Clique nos Botões da Câmara ou Tecla `M`:** Alterna entre os 4 motores de síntese (*FM*, *Wavefolder*, *Ring Mod*, *Quantizador*).
- **Clique no Fundo ou Tecla `P`:** Avança entre os 4 presets harmônicos curados.
- **Tecla `R`:** Gera um *patch* completamente aleatório (frequências, cabos e motor).
- **Tecla `C` / `X`:** Adiciona um cabo aleatório (`C`) ou remove o último cabo (`X`).
- **Tecla `Espaço`:** Congela/retoma a evolução temporal da fase para inspeção detalhada.

---

## 4. Planejamento para a Etapa Final — 3ª Entrega (`projeto final/DIEGO D ORSI DUARTE/3`)
Para a versão final do projeto na próxima semana, serão acrescentados:
1. **Síntese Sonora em Tempo Real (Web Audio API):** Conexão direta dos parâmetros dos 4 osciladores (`OSC_X`, `OSC_Y`, `OSC_Z`, `MOD_FM`), dos cabos ativos e do motor de distorção (*Wavefolder* / *Ring Modulator*) a osciladores de áudio reais (com botão de ativar/silenciar som), fazendo com que o usuário ouça a exata harmonia matemática que está esculpindo em 3D.
2. **Persistência Luminosa de Fósforo (Phosphor Trail):** Efeito óptico de rastro gradual na câmara vetorial para simular tubos de raios catódicos (CRT) clássicos.
3. **Painel HUD Minimalista Opcional (Tecla `H`):** Sobreposição limpa exibindo o nome do preset atual, razão de frequências (ex.: `3:4:5`), motor ativo e mapa rápido de atalhos.
