window.SistemaScanner = {
  alvoEscaneando: null,
  progresso: 0,
  escaneando: false,
  alvoAtual: null,
  especieExibida: null,
  tempoExibicao: 0,

  bancoEspecies: {
    // AMAZÔNIA
    onca_pintada: {
      nome: "Onça-pintada",
      cientifico: "Panthera onca",
      categoria: "Fauna • Mamífero",
      status: "Quase Ameaçada",
      ameacada: true,
      descricao:
        "Maior felino das Américas e predador de topo da Amazônia. Excelente nadadora, utiliza suas rosetas exclusivas para camuflagem na mata fechada."
    },
    arara_amazonia: {
      nome: "Arara-vermelha / Arara-canindé",
      cientifico: "Ara chloropterus / Ara ararauna",
      categoria: "Fauna • Ave",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Psitacídeo de grande porte fundamental na dispersão de sementes de palmeiras e árvores emergentes da floresta tropical."
    },
    vitoria_regia: {
      nome: "Vitória-régia",
      cientifico: "Victoria amazonica",
      categoria: "Flora • Planta Aquática",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Planta aquática símbolo da Amazônia cujas folhas circulares de bordas erguidas podem ultrapassar 2 metros de diâmetro em águas calmas."
    },
    arvore_amazonia: {
      nome: "Castanheira / Árvore Emergente",
      cientifico: "Bertholletia excelsa",
      categoria: "Flora • Dossel Amazônico",
      status: "Vulnerável",
      ameacada: true,
      descricao:
        "Árvore gigante do dossel amazônico que pode viver mais de 500 anos e depende de abelhas de grande porte para polinização."
    },

    // CERRADO
    veado_campeiro: {
      nome: "Veado-campeiro",
      cientifico: "Ozotoceros bezoarticus",
      categoria: "Fauna • Mamífero",
      status: "Vulnerável",
      ameacada: true,
      descricao:
        "Cervídeo adaptado aos campos abertos e savanas do Cerrado, reconhecido pela agilidade e pela pelagem caramelo."
    },
    capivara: {
      nome: "Capivara",
      cientifico: "Hydrochoerus hydrochaeris",
      categoria: "Fauna • Mamífero",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Maior roedor do mundo. Vive em grupos próximos a lagoas de vereda e rios, utilizando a água como refúgio contra predadores."
    },
    ipe_amarelo: {
      nome: "Ipê-amarelo-do-cerrado",
      cientifico: "Handroanthus ochraceus",
      categoria: "Flora • Árvore Nativa",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Perde todas as folhas na estação seca para cobrir-se de flores amarelo-ouro, atraindo abelhas e beija-flores."
    },
    jatoba: {
      nome: "Jatobá-do-cerrado",
      cientifico: "Hymenaea stigonocarpa",
      categoria: "Flora • Árvore Nativa",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Árvore de casca espessa e madeira resistente que produz vagens lenhosas com polpa farinácea consumida pela fauna silvestre."
    },
    arvore_retorcida: {
      nome: "Pequizeiro / Árvore Tortuosa",
      cientifico: "Caryocar brasiliense",
      categoria: "Flora • Savana",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Seu tronco retorcido e casca suberosa grossa funcionam como isolamento térmico natural contra as queimadas sazonais do Cerrado."
    },

    // CAATINGA
    tatu_bola: {
      nome: "Tatu-bola-da-caatinga",
      cientifico: "Tolypeutes tricinctus",
      categoria: "Fauna • Mamífero Endêmico",
      status: "Em Perigo",
      ameacada: true,
      descricao:
        "Espécie exclusivamente brasileira capaz de fechar completamente sua carapaça articulada em formato de esfera para se proteger."
    },
    asa_branca: {
      nome: "Asa-branca",
      cientifico: "Patagioenas picazuro",
      categoria: "Fauna • Ave",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Ave migratória símbolo do sertão nordestino, identificada pela faixa branca nas asas visível durante o voo."
    },
    mandacaru: {
      nome: "Mandacaru",
      cientifico: "Cereus jamacaru",
      categoria: "Flora • Cactácea",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Cacto colunar que armazena grande volume de água em seus tecidos e abre suas flores brancas apenas durante a noite."
    },
    juazeiro: {
      nome: "Juazeiro",
      cientifico: "Ziziphus joazeiro",
      categoria: "Flora • Árvore Perene",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Graças às raízes profundas que alcançam lençóis freáticos, permanece verde mesmo nos períodos mais severos de seca."
    },

    // MATA ATLÂNTICA
    mico_leao_dourado: {
      nome: "Mico-leão-dourado",
      cientifico: "Leontopithecus rosalia",
      categoria: "Fauna • Primata Endêmico",
      status: "Em Perigo",
      ameacada: true,
      descricao:
        "Primata endêmico da Mata Atlântica fluminense e símbolo mundial da conservação da biodiversidade brasileira."
    },
    tucano: {
      nome: "Tucano-toco / Tucano-de-bico-verde",
      cientifico: "Ramphastos toco / R. dicolorus",
      categoria: "Fauna • Ave",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Seu grande bico oco e vascularizado ajuda a alcançar frutos nas pontas dos galhos e atua na regulação térmica do corpo."
    },
    araucaria: {
      nome: "Araucária (Pinheiro-do-Paraná)",
      cientifico: "Araucaria angustifolia",
      categoria: "Flora • Conífera Nativa",
      status: "Em Perigo",
      ameacada: true,
      descricao:
        "Árvore emblemática das regiões serranas e planaltos do Sul e Sudeste, produtora do pinhão essencial para a fauna."
    },
    quaresmeira: {
      nome: "Quaresmeira",
      cientifico: "Tibouchina granulosa",
      categoria: "Flora • Árvore Nativa",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Árvore pioneira da Serra do Mar que colore as encostas com intensa floração roxo-violeta entre o verão e o outono."
    },
    palmito_jucara: {
      nome: "Palmito-juçara",
      cientifico: "Euterpe edulis",
      categoria: "Flora • Palmeira Nativa",
      status: "Vulnerável",
      ameacada: true,
      descricao:
        "Espécie-chave da Mata Atlântica: seus frutos alimentam dezenas de aves e mamíferos, como tucanos e jacutingas."
    },

    // PANTANAL
    tuiuiu: {
      nome: "Tuiuiú (Jaburu)",
      cientifico: "Jabiru mycteria",
      categoria: "Fauna • Ave Símbolo",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Ave-símbolo do Pantanal com até 1,60 m de altura. Alimenta-se de peixes e moluscos nas águas rasas da planície alagada."
    },
    jacare_pantanal: {
      nome: "Jacaré-do-pantanal",
      cientifico: "Caiman yacare",
      categoria: "Fauna • Réptil",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Fundamental para o equilíbrio dos rios e baías pantaneiras, controlando populações de peixes como as piranhas."
    },
    caranda: {
      nome: "Carandá",
      cientifico: "Copernicia alba",
      categoria: "Flora • Palmeira",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Palmeira resistente às cheias periódicas que forma extensas paisagens homogêneas conhecidas como carandazais."
    },
    piuva: {
      nome: "Piúva (Ipê-roxo-pantaneiro)",
      cientifico: "Handroanthus impetiginosus",
      categoria: "Flora • Árvore Nativa",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Cresce nos capões (porções mais altas e secas) do Pantanal, destacando-se pela floração rosada na estação seca."
    },
    aguape: {
      nome: "Aguapé",
      cientifico: "Eichhornia crassipes",
      categoria: "Flora • Planta Aquática",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Planta flutuante de raízes submersas densas que servem de berçário e abrigo para alevinos e invertebrados aquáticos."
    },

    // PAMPA
    ema: {
      nome: "Ema",
      cientifico: "Rhea americana",
      categoria: "Fauna • Ave Corredora",
      status: "Quase Ameaçada",
      ameacada: true,
      descricao:
        "Maior ave das Américas. Embora não voe, utiliza suas asas abertas para manter o equilíbrio em corridas rápidas nas coxilhas."
    },
    graxaim: {
      nome: "Graxaim-do-campo",
      cientifico: "Lycalopex gymnocercus",
      categoria: "Fauna • Mamífero",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Canídeo silvestre típico dos campos sulinos com dieta onívora, atuando também como dispersor de sementes nativas."
    },
    quero_quero: {
      nome: "Quero-quero",
      cientifico: "Vanellus chilensis",
      categoria: "Fauna • Ave Sentinela",
      status: "Pouco Preocupante",
      ameacada: false,
      descricao:
        "Ave símbolo do Rio Grande do Sul, famosa pelo canto estridente de alerta e pela defesa territorial de seus ninhos no solo."
    },
    ombu: {
      nome: "Ombu",
      cientifico: "Phytolacca dioica",
      categoria: "Flora • Árvore Campestre",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Árvore de tronco esponjoso e copa ampla que oferece sombra isolada na imensidão aberta das coxilhas do Pampa."
    },
    corticeira: {
      nome: "Corticeira-do-banhado",
      cientifico: "Erythrina crista-galli",
      categoria: "Flora • Árvore Nativa",
      status: "Nativa",
      ameacada: false,
      descricao:
        "Cresce próximo a arroios e banhados, produzindo cachos de flores vermelho-carmim muito visitadas por beija-flores."
    }
  },

  // Coleta as entidades escaneáveis presentes no bioma ativo
  coletarAlvosDoBioma(biomaId, bioma) {
    const alvos = [];
    const add = (lista, tipoId, offsetY, raio, obterPos) => {
      if (!Array.isArray(lista)) return;
      for (let i = 0; i < lista.length; i++) {
        const item = lista[i];
        const p = obterPos ? obterPos(item) : item;
        if (!p || p.x === undefined || p.z === undefined) continue;
        const baseY = p.y !== undefined ? p.y : (bioma.alturaTerreno ? bioma.alturaTerreno(p.x, p.z) : 0);
        alvos.push({
          x: p.x,
          y: baseY + offsetY,
          z: p.z,
          raio,
          tipoId
        });
      }
    };

    if (biomaId === "amazonia") {
      add(bioma.oncas, "onca_pintada", -20, 38);
      add(bioma.araras, "arara_amazonia", 0, 32, (a) => ({
        x: a.centroX + Math.cos(a.angulo) * a.raioOrbitaX,
        y: a.altura,
        z: a.centroZ + Math.sin(a.angulo) * a.raioOrbitaZ
      }));
      add(bioma.vitoriasRegias, "vitoria_regia", 0, 28, (v) => ({
        x: v.x,
        y: bioma.nivelAgua || 6,
        z: v.z
      }));
      add(bioma.arvores, "arvore_amazonia", -75, 42);
    } else if (biomaId === "cerrado") {
      add(bioma.veados, "veado_campeiro", -24, 34);
      add(bioma.capivaras, "capivara", -14, 30);
      if (Array.isArray(bioma.arvores)) {
        for (const a of bioma.arvores) {
          alvos.push({
            x: a.x,
            y: a.y - 60,
            z: a.z,
            raio: 38,
            tipoId: a.tipo === "ipe_amarelo" ? "ipe_amarelo" : a.tipo === "jatoba" ? "jatoba" : "arvore_retorcida"
          });
        }
      }
    } else if (biomaId === "caatinga") {
      add(bioma.tatusBola, "tatu_bola", -10, 28);
      add(bioma.asasBrancas, "asa_branca", 0, 32, (a) => ({
        x: a.centroX + Math.cos(a.angulo) * a.raioOrbitaX,
        y: a.altura,
        z: a.centroZ + Math.sin(a.angulo) * a.raioOrbitaZ
      }));
      add(bioma.mandacarus, "mandacaru", -55, 32);
      add(bioma.juazeiros, "juazeiro", -65, 42);
    } else if (biomaId === "mata_atlantica") {
      add(bioma.micosLeoes, "mico_leao_dourado", -16, 28);
      add(bioma.tucanos, "tucano", 0, 32, (t) => ({
        x: t.centroX + Math.cos(t.angulo) * t.raioOrbitaX,
        y: t.altura,
        z: t.centroZ + Math.sin(t.angulo) * t.raioOrbitaZ
      }));
      add(bioma.araucarias, "araucaria", -85, 40);
      add(bioma.quaresmeiras, "quaresmeira", -65, 40);
      add(bioma.palmitos, "palmito_jucara", -60, 28);
    } else if (biomaId === "pantanal") {
      add(bioma.tuiuiusAndando, "tuiuiu", -30, 32);
      add(bioma.tuiuiusVoando, "tuiuiu", 0, 36, (t) => ({
        x: t.centroX + Math.cos(t.angulo) * t.raioOrbitaX,
        y: t.altura,
        z: t.centroZ + Math.sin(t.angulo) * t.raioOrbitaZ
      }));
      add(bioma.jacares, "jacare_pantanal", -5, 36);
      add(bioma.carandas, "caranda", -65, 28);
      add(bioma.arvoresCapao, "piuva", -65, 42);
      add(bioma.aguapes, "aguape", 0, 26, (ag) => ({
        x: ag.x,
        y: bioma.nivelAgua || 4,
        z: ag.z
      }));
    } else if (biomaId === "pampa") {
      add(bioma.emas, "ema", -32, 34);
      add(bioma.graxains, "graxaim", -16, 28);
      add(bioma.queroQueros, "quero_quero", 0, 32, (q) => ({
        x: q.centroX + Math.cos(q.angulo) * q.raioOrbitaX,
        y: q.altura,
        z: q.centroZ + Math.sin(q.angulo) * q.raioOrbitaZ
      }));
      add(bioma.ombus, "ombu", -55, 48);
      add(bioma.corticeiras, "corticeira", -50, 36);
    }

    return alvos;
  },

  // Raycast a partir da posição e direção da câmera do jogador
  detectarAlvoNaMira(controlador, biomaId, bioma) {
    const camX = controlador.pos.x;
    const camY = controlador.pos.y;
    const camZ = controlador.pos.z;

    const dirX = Math.cos(controlador.pitch) * Math.cos(controlador.yaw);
    const dirY = -Math.sin(controlador.pitch);
    const dirZ = Math.cos(controlador.pitch) * Math.sin(controlador.yaw);
    
    const alvos = this.coletarAlvosDoBioma(biomaId, bioma);
    const alcanceMax = 680;
    let melhorAlvo = null;
    let menorDist = alcanceMax;

    for (let i = 0; i < alvos.length; i++) {
      const alvo = alvos[i];
      const vx = alvo.x - camX;
      const vy = alvo.y - camY;
      const vz = alvo.z - camZ;

      const proj = vx * dirX + vy * dirY + vz * dirZ;
      if (proj < 25 || proj > menorDist) continue;

      const perpSq = vx * vx + vy * vy + vz * vz - proj * proj;
      const raioTolerancia = alvo.raio + proj * 0.035;

      if (perpSq <= raioTolerancia * raioTolerancia) {
        menorDist = proj;
        melhorAlvo = alvo;
      }
    }

    return melhorAlvo;
  },

  atualizar(controlador, biomaId, bioma) {
    const miraEl = document.getElementById("mira-scanner");
    const alertaEl = document.getElementById("scanner-alerta-mira");
    const barraEl = document.getElementById("scanner-barra-progresso");
    if (!miraEl) return;

    this.alvoAtual = this.detectarAlvoNaMira(controlador, biomaId, bioma);

    // Mantém o alvo travado durante a análise, mesmo que o animal se mova para fora da mira
    const alvoEmFoco = this.escaneando ? this.alvoEscaneando : this.alvoAtual;

    if (alvoEmFoco) {
      const dados = this.bancoEspecies[alvoEmFoco.tipoId];
      miraEl.classList.add("alvo-detectado");
      if (alertaEl && dados) {
        alertaEl.textContent = this.escaneando
          ? `Analisando ${dados.nome}...`
          : `[C] Analisar: ${dados.nome}`;
      }
    } else {
      miraEl.classList.remove("alvo-detectado");
    }

    if (this.escaneando && this.alvoEscaneando) {
      miraEl.classList.add("escaneando");
      this.progresso += deltaTime || 16.6;
      const pct = Math.min(100, (this.progresso / 650) * 100);
      if (barraEl) barraEl.style.width = `${pct}%`;

      if (this.progresso >= 650) {
        const tipoFinalizado = this.alvoEscaneando.tipoId;
        this.escaneando = false;
        this.alvoEscaneando = null;
        this.progresso = 0;
        miraEl.classList.remove("escaneando");
        if (barraEl) barraEl.style.width = "0%";
        this.exibirFicha(tipoFinalizado);
      }
    } else {
      miraEl.classList.remove("escaneando");
      if (barraEl) barraEl.style.width = "0%";
    }
  },

  iniciarScan() {
    if (!this.alvoAtual) return;
    this.alvoEscaneando = this.alvoAtual;
    this.escaneando = true;
    this.progresso = 0;
  },

  exibirFicha(tipoId) {
    const dados = this.bancoEspecies[tipoId];
    const popup = document.getElementById("popup-scanner");
    if (!dados || !popup) return;

    document.getElementById("scanner-categoria").textContent = dados.categoria;
    document.getElementById("scanner-nome").textContent = dados.nome;
    document.getElementById("scanner-cientifico").textContent = dados.cientifico;
    document.getElementById("scanner-descricao").textContent = dados.descricao;

    const statusEl = document.getElementById("scanner-status");
    statusEl.textContent = dados.status;
    statusEl.classList.toggle("ameacada", Boolean(dados.ameacada));

    popup.classList.remove("visivel");
    void popup.offsetWidth; // Reinicia animação de entrada
    popup.classList.add("visivel");
    this.especieExibida = tipoId;
  },

  fecharFicha() {
    this.escaneando = false;
    this.alvoEscaneando = null;
    this.progresso = 0;
    const popup = document.getElementById("popup-scanner");
    if (popup) popup.classList.remove("visivel");
    const miraEl = document.getElementById("mira-scanner");
    if (miraEl) miraEl.classList.remove("alvo-detectado", "escaneando");
  }
};