---
title: Biomas Brasileiros
tags: [AI, gemini, 2d, 3d]
collection: projeto final/Nick Correa/3
---

## Projeto Biomas Brasileiros

### Contexto Socioambiental: Por que esse tema?

Mais do que um exercício de computação gráfica, a construção digital desses ambientes nasce como um registro visual e instrumento de sensibilização diante da crise socioambiental enfrentada pelo Brasil:

- **Queimadas e Devastação na Amazônia:** O avanço contínuo de queimadas criminosas e do desmatamento tem transformado vastas áreas de floresta tropical em cinzas, comprometendo a biodiversidade, destruindo corredores ecológicos e alterando o regime de chuvas (os "rios voadores") que abastece outras regiões do país, como o Cerrado e o Pantanal.
- **Exploração Predatória e Perda de Terras Raras Naturais:** A corrida global por minerais estratégicos e **terras raras**, somada ao garimpo ilegal e à mineração sem controle ambiental, pressiona áreas de preservação permanente e unidades de conservação. Essa exploração acelera a supressão da vegetação nativa, contamina bacias hidrográficas com metais pesados e degrada solos que levaram milênios para se formar.
- **Chacinas e Violência contra os Povos Indígenas:** Os povos originários são os principais guardiões da integridade desses biomas — especialmente na Amazônia e no Cerrado. No entanto, comunidades indígenas enfrentam invasões constantes de seus territórios por grileiros, madeireiros e garimpeiros, resultando em conflitos fundiários, contaminação de rios, expulsão de suas terras e chacinas brutais.

Ao permitir que o usuário caminhe virtualmente por representações de cada bioma, o projeto busca dar visibilidade à riqueza natural e cultural que está sob ameaça direta, reforçando que a preservação da floresta e dos campos é indissociável da proteção à vida e à demarcação das terras indígenas.

---

### Ideia Geral do Projeto

O projeto propõe uma experiência visual em **p5.js v2 (WebGL)** dividida em duas formas de navegação:

1. **Mapa Cartográfico Interativo (2D):** Na tela inicial, o usuário visualiza o mapa do Brasil dividido nas seis regiões de biomas, diferenciadas por cores e acompanhadas de legenda interativa. Ao passar o cursor e clicar sobre qualquer região, o sistema identifica o polígono correspondente e carrega a sub-cena daquele ecossistema.
2. **Exploração Imersiva em Primeira Pessoa (3D):** Dentro de cada bioma, o ambiente é renderizado em 3D com relevo esculpido, água semitransparente, fauna animada com desvio de obstáculos e colisão física. Ao entrar na cena, o cursor é automaticamente capturado (*Pointer Lock*) para controle fluido da câmera em 360°.
3. **Biovisor — Scanner Ecológico de Espécies:** Inspirado em jogos de exploração como *Subnautica* e *No Man's Sky*, o jogador conta com uma mira central que detecta organismos à sua frente por *raycasting 3D*. Ao pressionar `C`, o visor trava no alvo (acompanhando o animal mesmo em movimento) e exibe um painel holográfico com nome popular, nome científico, classificação, estado de conservação e curiosidades ecológicas.

---

### Biomas e Espécies Implementadas

Cada ecossistema possui relevo, vegetação e fauna próprias, com movimentação autônoma e detecção pelo Biovisor:

| Bioma | Flora Representada | Fauna Animada | Destaques do Cenário |
| :--- | :--- | :--- | :--- |
| **Amazônia** | Castanheiras/árvores emergentes e Vitórias-régias | Onça-pintada, Araras e cardumes de peixes | Rio sinuoso transparente, ponte de madeira e dossel denso |
| **Cerrado** | Ipê-amarelo, Jatobá e árvores de troncos/galhos retorcidos | Veado-campeiro e Capivara | Relevo de chapadas, capim dourado, pétalas no solo e lagoa de vereda |
| **Caatinga** | Mandacaru e Juazeiro | Tatu-bola-da-caatinga e Asa-branca | Serras semiáridas, lajedos rochosos e leito seco de riacho intermitente |
| **Mata Atlântica** | Araucária, Quaresmeira, Palmito-juçara e Bromélias | Mico-leão-dourado, Tucanos e lambaris | Encostas da Serra do Mar, riacho cristalino e ponte rústica |
| **Pantanal** | Carandá, Piúva (ipê-roxo) e Aguapé | Tuiuiú, Jacaré-do-pantanal e cardumes | Planície alagada com *capões* (ilhas secas) conectados por passarelas de madeira |
| **Pampa** | Ombu, Corticeira-do-banhado e Macela | Ema, Graxaim-do-campo, Quero-quero e peixes | *Coxilhas* (colinas suaves), campos nativos abertos e arroio com ponte |

---

### Controles da Exploração 3D

A interface exibe um painel lateral fixo com os comandos disponíveis durante a exploração:

- **`W` `A` `S` `D` / `Setas`:** Caminhar pelo bioma
- **`Mouse`:** Olhar ao redor em 360° (cursor travado automaticamente na cena)
- **`Shift`:** Correr
- **`Espaço`:** Pular
- **`C`:** Analisar espécie na mira com o Biovisor
- **`X`:** Fechar ficha da espécie analisada
- **`M`:** Retornar ao mapa cartográfico 2D

---

### Arquitetura e Otimização Gráfica

A estrutura do projeto separa o núcleo de navegação e o sistema de escaneamento dos seis módulos independentes de biomas:

```text
├── index.html          # Estrutura HTML, HUD de controles, mira e pop-up do Biovisor
├── sketch.js           # Mapa 2D, controlador em primeira pessoa (Pointer Lock) e loop principal
├── scanner.js          # Raycasting 3D e banco de dados socioambiental das espécies
├── amazonia.js         # Sub-cena 3D do bioma Amazônia
├── cerrado.js          # Sub-cena 3D do bioma Cerrado
├── caatinga.js         # Sub-cena 3D do bioma Caatinga
├── mata_atlantica.js   # Sub-cena 3D do bioma Mata Atlântica
├── pantanal.js         # Sub-cena 3D do bioma Pantanal
└── pampa.js            # Sub-cena 3D do bioma Pampa
