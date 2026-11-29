/*
  ==============================================================================
  "17 DE NOVEMBRO"
  ==============================================================================
  Autor: Gabriel Rodrigues da Silva  |  EEL880 - Programação Criativa  |  Entrega Final
*/

// ---------------------------------------------------------------------------
// CONFIGURAÇÃO (nenhum número solto no código)
// ---------------------------------------------------------------------------
const CFG = {
  // --- jogo (tempos em segundos) ---
  autoRecInicial: false,   // autorrecuperação começa desligada (botão no canto superior direito)
  pausaRestauro: 3,        // segundos entre uma restauração automática e a próxima
  regen: 0.025,            // recuperação de saúde por segundo, quando ligada
  atrasoRegen: 8,          // espera depois de um golpe para começar a recuperar
  // --- som ---
  somMestre: 0.8,          // volume geral (0 a 1)
  somFade: 2.5,            // segundos para uma música entrar ou sair (troca suave)
  somRespiro: 0.7,         // segundos de queda de volume antes/depois do ponto de loop (esconde a emenda)
  afetadaLimite: 0.70,     // uma instalação abaixo disso conta como "afetada"
  estagioTensaAbaixo: 0.6, // uma instalação abaixo desta fração conta como 'em baixa' para a música
  estagioTensaQtd: 3,      // mais que N instalações em baixa: a música vira tensa
  estagioCaos: 6,          // com N instalações derrubadas (0%), a música vira caos
  duracaoProtecao: 6,      // quanto dura a equipe de plantão nos parceiros
  limiarIoC: 0.12,         // dano mínimo para "vazar" os indícios aos parceiros
  acaoIntervalo: 1.0,      // pausa mínima entre dois ataques
  pausaCompra: 6,          // segundos parado ao comprar uma carga
  recuperaCompra: 0.04,    // as defesas recuperam isto (saúde base) enquanto você espera
  reativaSaude: 0.40,      // saúde com que uma infraestrutura perdida volta ao comprar carga
  apagadoLimite: 0.20,     // saúde efetiva abaixo disso = "apagado"
  variacao: 0.15,          // acaso estruturado: +-15% no dano
  contagioMax: 0.10,       // um ataque tira de 0 a 10% (sorteado) de quem depende do alvo
  curvaAfin: 0.45,         // < 1 suaviza a eficácia: alvos 'pouco eficazes' ainda machucam um pouco
  danoEscala: 1.1,         // multiplica o dano de todos os ataques (muito eficaz = no máximo 40%)
  passosDependencia: 6,

  // --- cidade (unidades: tiles) ---
  colunas: 6,              // o mapa é um campo de N x M quarteirões
  linhas: 5,
  ruaPasso: 5.4,             // uma rua a cada 5 tiles
  ruaLarg: 1.4,
  rodoviaLarg: 1.9,        // rodovias: o contorno do mapa e duas avenidas principais
  rotacao: 0,              // graus: giro da maquete (0 = isométrico clássico)
  faseAmarelo: 1.1,
  faseTodoVermelho: 0.8,
  terreno: 0.6,            // borda de grama em volta
  espessuraSolo: 0.7,
  predioMeio: 1.35,        // meia-largura do terreno de cada infraestrutura
  carros: 33,
  carroComp: 0.6,
  carroLarg: 0.3,
  carroAlt: 0.19,
  faixa: 0.32,             // deslocamento da faixa em relação ao eixo da rua
  velBase: 0.011,
  folga: 0.95,
  distParada: 1.0,
  linhaParada: 0.5,
  raioCruz: 0.4,
  faseLuz: 4,               // segundos de cada fase do semáforo
  esperaMin: 40,
  esperaMax: 130,
  povoAguaMax: 12,         // pessoas indo buscar água quando a Água falha
  povoMercadoMax: 16,      // pessoas correndo aos mercados quando energia, finanças ou comunicações falham
  povoVel: 0.028,          // velocidade a pé
  povoCadencia: 26,        // a cada N quadros nasce mais uma pessoa, enquanto faltar gente para a demanda
  povoAtend: 0.012,        // chance por quadro de o primeiro da fila ser atendido (vezes a saúde do serviço)
  filaPasso: 0.3,          // distância entre pessoas na fila do mercado
  filaPorLinha: 6,         // pessoas por linha da fila
  pacientesMax: 18,
  cadenciaPaciente: 45,
  atendimento: 0.008,
  capacidade: 7,
  pacienteVel: 0.03,
  ondaIntervalo: 110,
  ondaVel: 0.02,
  ondaAlcance: 3.2,
  protestoSaude: 0.3,      // com a Saúde até este nível, a multidão em frente ao hospital está no máximo (e o protesto toca, uma vez)
  apagaoInicio: 0.85,      // efeito de apagão (pós-processamento): começa quando o país funciona menos que isto
  apagaoGrao: 0.14,        // força máxima do ruído de TV
  apagaoLinhas: 0.30,      // força máxima das linhas de varredura
  apagaoFantasma: 0.20,    // força máxima da aberração (cópias deslocadas da imagem)
  apagaoDeslocamento: 7,   // deslocamento máximo (px) da aberração
  segredoLado: 16,         // lado (px) do quadradinho escondido no canto inferior direito
  segredoSeg: 2,           // segundos segurando para abrir o menu secreto
  protestoSom: 0.5,        // com a Saúde abaixo deste nível, o som do protesto toca (uma vez)
  incendio: ['ENERGIA'],   // instalações que soltam fumaça/fogo quando danificadas
  fumacaMax: 220,
  noticiasMax: 5,          // no máximo N notícias de última hora por partida
  noticiaSeg: 12,          // segundos que a faixa de notícia fica na tela
  noticiaIntervalo: 30,    // segundos de jogo entre uma notícia e outra
  aviaoSeg: 8,             // duração da queda do avião (e do som do avião)
  aviaoAtraso: 10,         // o avião só começa a cair N segundos depois da colisão dos trens
  trem2Vagoes: 4,          // vagões do trem da segunda linha (reta, de ponta a ponta do mapa)
  trem2Fade: 3,            // tiles de 'sumir/aparecer' nas bordas do mapa
  trem2Pausa: 10,          // tiles de espera (trem fora do mapa) entre uma passagem e outra
  colMinSeg: 6,            // duração mínima (s) da corrida até a colisão (o avião cai junto, em até 8 s)
  geradorSeg: 3.5,         // segundos de espera (trens parados, luzes acesas) mostrando que o gerador de emergência ligou
  acidenteRaio: 1.5,       // raio (em TW) em volta de um acidente onde os balões ficam quase transparentes
  balaoAlphaAcidente: 0.12,
  acidenteSeg: 10,         // por quanto tempo (s) os balões ficam transparentes depois de um acidente
  trenFolga: 1.0,          // distância (tiles) de folga em volta do cruzamento para os trens não se atravessarem
  colGeradorFator: 1.6,    // multiplicador da velocidade normal dos trens quando os geradores os religam
  colVel: 5,               // velocidade (tiles/s) dos trens desgovernados antes da colisão
  trenVel: 1.3,            // tiles por segundo (trem no viaduto que corta o mapa)
  viaAltura: 1.0,          // altura do viaduto
  zoomMin: 1,
  zoomMax: 2.4,
  ambMin: 0.30,            // luz ambiente sem energia
  ambMax: 0.85,            // luz ambiente com energia

  // --- variedade do mapa ---
  trilhoLado: 2,           // o trem contorna um quadrado de N x N quarteirões (2 x 2 = 4)
  piscaLento: 3,           // as luzes piscam N vezes mais devagar
  piscaVel: 0.04 / 9,      // velocidade do tremor elétrico (gerador falhando)
  piscaForca: 0.35,        // fração das luzes que falha de cada vez (instabilidade elétrica)
  probRuaSome: 0.62,       // chance de uma rua comum entre dois quarteirões deixar de ser asfalto
  probTerra: 0.5,          // das ruas que somem, quantas viram estrada de terra
  terraLarg: 0.5,          // largura da estrada de terra
  anexoMax: 4,             // quantas infraestruturas podem ocupar duas células ligadas
  anexoProb: 0.7,          // chance de cada uma tentar
  anexoAlt: 1.3,           // altura (para o clique) do anexo
  vagaLarg: 0.62,          // largura de uma vaga de estacionamento

  // --- interface ---
  teclasMax: 6
};

const PALETA = {
  ceuTopo:   [12, 17, 40],
  ceuBase:   [40, 52, 92],
  grama:     [78, 132, 100],
  gramaEsc:  [66, 116, 90],
  solo:      [92, 66, 52],
  rua:       [74, 80, 96],
  calcada:   [150, 156, 170],
  faixaRua:  [230, 215, 140],
  patio:     [112, 120, 138],
  parede:    [238, 228, 205],
  janela:    [255, 208, 120],
  janelaOff: [28, 36, 58],
  agua:      [80, 160, 240],
  sinal:     [130, 255, 210],
  alerta:    [255, 90, 80],
  bom:       [100, 225, 150],
  medio:     [250, 200, 70],
  escudo:    [110, 175, 255],
  texto:     [232, 238, 250],
  suave:     [150, 164, 195],
  painel:    [12, 16, 30],
  cartao:    [24, 32, 54],
  destaque:  [255, 200, 80],
  fogo:      [255, 150, 40],
  terra:     [160, 128, 90],
  terraEsc:  [132, 104, 72]
};

const TELHADOS = [[205, 92, 70], [86, 128, 196], [228, 184, 74], [96, 172, 124], [170, 110, 180]];
const CARROS_PARADOS = [[224, 128, 84], [90, 130, 200], [206, 208, 214], [170, 72, 72], [60, 66, 80], [226, 190, 80]];
const USOS_EXTRA = ['casas', 'casas', 'casas', 'parque', 'comercial', 'vazio', 'condominio'];
const CARRO_COMUM = [224, 128, 84], CARRO_POLICIA = [34, 52, 108], CARRO_AMBULANCIA = [244, 244, 248];

// ---------------------------------------------------------------------------
// DADOS: setores, parceiros (quem recebe os IoCs) e ataques
// ---------------------------------------------------------------------------
// dep      = quanto o setor perde quando aquela dependência falha
// parceiros = quem fica protegido quando este setor é atingido
// (a posição de cada setor no mapa é sorteada: nunca encostam em quarteirões vizinhos)
const SETORES = [
  { id: 'ENERGIA',      nome: 'Energia',      alt: 2.4, dep: { NUCLEAR: 0.25 },                          parceiros: ['NUCLEAR', 'AGUA', 'TRANSPORTE'] },
  { id: 'NUCLEAR',      nome: 'Nuclear',      alt: 2.8, dep: { ENERGIA: 0.30 },                          parceiros: ['ENERGIA', 'SAUDE'] },
  { id: 'GOVERNO',      nome: 'Governo',      alt: 2.95, dep: { COMUNICACOES: 0.40, ENERGIA: 0.30 },      parceiros: ['FINANCAS', 'COMUNICACOES', 'DEFESA'] },
  { id: 'COMUNICACOES', nome: 'Comunicações', alt: 3.9, dep: { ENERGIA: 0.50 },                          parceiros: ['GOVERNO', 'FINANCAS', 'TRANSPORTE'] },
  { id: 'SAUDE',        nome: 'Saúde',        alt: 1.7, dep: { ENERGIA: 0.50, AGUA: 0.20, COMUNICACOES: 0.10 }, parceiros: ['GOVERNO', 'AGUA'] },
  { id: 'FINANCAS',     nome: 'Finanças',     alt: 4.0, dep: { COMUNICACOES: 0.40, ENERGIA: 0.30 },      parceiros: ['GOVERNO', 'COMUNICACOES'] },
  { id: 'AGUA',         nome: 'Águas',         alt: 1.7, dep: { ENERGIA: 0.50 },                          parceiros: ['SAUDE', 'ENERGIA'] },
  { id: 'TRANSPORTE',   nome: 'Transportes',   alt: 1.3, dep: { ENERGIA: 0.40, COMUNICACOES: 0.30 },      parceiros: ['COMUNICACOES', 'FINANCAS'] },
  { id: 'DEFESA',       nome: 'Defesa',       alt: 2.0, dep: { COMUNICACOES: 0.40, ENERGIA: 0.30 },      parceiros: ['GOVERNO', 'COMUNICACOES'] }
];
const SETOR = {};
for (const s of SETORES) SETOR[s.id] = s;

// quanto cada setor pressiona o hospital quando está ruim
const PRESSAO_SAUDE = { base: 0.15, NUCLEAR: 0.45, AGUA: 0.25, ENERGIA: 0.15 };

// afin     = eficácia do ataque em cada setor (acaso estruturado vem em cima disso)
// cargas   = quantas vezes dá para usar antes de precisar comprar uma carga
// danoMax   = teto de dano de um golpe (as quatro primeiras técnicas nunca passam de 20%)
// contagia  = só estas técnicas, ao atingir a ENERGIA, prejudicam os setores que dependem dela
// exige     = expertise (combinações ataque x alvo já testadas) para liberar a técnica
// Não há descrição: o jogador descobre onde cada ataque funciona testando.
const ATAQUES = [
  { id: 'SOCIAL',    nome: 'Engenharia social',      dano: 0.16, danoMax: 0.20, cargas: 7, afinPadrao: 0.5,
    afin: { GOVERNO: 1, FINANCAS: 1, SAUDE: 0.9, COMUNICACOES: 0.6, DEFESA: 0.5 } },
  { id: 'SOBRECARGA', nome: 'Sobrecarga de acessos', dano: 0.22, danoMax: 0.20, cargas: 5, exige: 2, afinPadrao: 0.45,
    afin: { COMUNICACOES: 1, FINANCAS: 1, GOVERNO: 1, TRANSPORTE: 0.7, ENERGIA: 0.6, SAUDE: 0.5, DEFESA: 0.5 } },
  { id: 'FRAUDE',    nome: 'Fraude de dados',        dano: 0.22, danoMax: 0.20, cargas: 5, exige: 4, afinPadrao: 0.35,
    afin: { FINANCAS: 1, SAUDE: 1, AGUA: 1, GOVERNO: 0.7, TRANSPORTE: 0.5, ENERGIA: 0.3 } },
  { id: 'SEQUESTRO', nome: 'Sequestro de dados',     dano: 0.22, danoMax: 0.20, cargas: 4, exige: 6, afinPadrao: 0.5,
    afin: { GOVERNO: 1, SAUDE: 1, FINANCAS: 1, TRANSPORTE: 1, COMUNICACOES: 0.6, ENERGIA: 0.7, NUCLEAR: 0.5, AGUA: 0.5, DEFESA: 0.5 } },
  { id: 'INVASAO',   nome: 'Invasão silenciosa',     dano: 0.38, danoMax: 0.40, cargas: 5, exige: 9, afinPadrao: 0.5,
    afin: { DEFESA: 1, COMUNICACOES: 1, ENERGIA: 1, GOVERNO: 0.8, NUCLEAR: 0.8, FINANCAS: 0.7, TRANSPORTE: 0.4, AGUA: 0.4 } },
  { id: 'SABOTAGEM', nome: 'Sabotagem industrial',   dano: 0.38, danoMax: 0.40, cargas: 6, exige: 12, contagia: true, afinPadrao: 0.4,
    afin: { ENERGIA: 1, AGUA: 1, NUCLEAR: 1, TRANSPORTE: 0.7, SAUDE: 0.4, DEFESA: 0.4, COMUNICACOES: 0.3 } },
  { id: 'SINAL',     nome: 'Interferência de sinal', dano: 0.38, danoMax: 0.40, cargas: 5, exige: 15, contagia: true, afinPadrao: 0.4,
    afin: { COMUNICACOES: 1, TRANSPORTE: 1, DEFESA: 1, GOVERNO: 0.5, SAUDE: 0.3, FINANCAS: 0.3 } },
  // CORINGA do fim de jogo: apaga dados de verdade (como o NotPetya, que parecia ransomware mas só destruía).
  // Funciona em tudo e atravessa a equipe de plantão.
  { id: 'WIPER',     nome: 'Malware destrutivo',     dano: 0.34, cargas: 4, exige: 20, contagia: true, afinPadrao: 1, ignoraPlantao: true, afin: {} }
];

// explicação de cada técnica (aparece ao passar o mouse no (i) do cartão). Em linguagem simples, com um exemplo do mundo real.
// Não diz onde a técnica funciona melhor: isso o jogador continua descobrindo testando.
const INFO_TECNICAS = {
  SOCIAL:     'Engana pessoas em vez de máquinas: uma mensagem, e-mail ou ligação falsa convence alguém a entregar uma senha ou abrir uma porta. É a técnica mais comum do mundo real, porque o elo mais fraco costuma ser o ser humano.',
  SOBRECARGA: 'Milhares de computadores acessam o mesmo serviço ao mesmo tempo até ele travar. No mundo real, se chama ataque DDoS.',
  FRAUDE:     'Falsifica ou altera informações para que os sistemas tomem decisões erradas.',
  SEQUESTRO:  'Criptografa os arquivos da vítima e cobra um resgate para devolvê-los. Enquanto isso, as operações ficam paralisadas ou atrasadas.',
  INVASAO:    'O atacante entra por uma brecha e fica escondido, só observando, antes de agir. É difícil de notar e o estrago costuma ser grande.',
  SABOTAGEM:  'Ataca os sistemas que controlam sistemas industriais, como válvulas, geradores e bombas.',
  SINAL:      'Emite ruído ou sinais falsos na mesma frequência de rádios, GPS e redes sem fio, e os equipamentos deixam de se entender.',
  WIPER:      'Parece um sequestro de dados, mas não devolve nada: apaga tudo de verdade.'
};

function textoInfo(a) { return INFO_TECNICAS[a.id] || ''; }

// ---------------------------------------------------------------------------
// 1) MODELO - saúde base, efetiva e dependências
// ---------------------------------------------------------------------------
let estado;
let eff = {};
let pulsos = [];       // indícios (IoC) viajando entre setores
let flutuantes = [];   // textos que sobem ("-45%", "Muito eficaz!")

function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }
function hash(a, b) { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }

// A saúde efetiva é a própria saúde do prédio. As dependências agem como CONTÁGIO sorteado a cada ataque (ver executarAtaque).
function calcularEfetivas(base) {
  return Object.assign({}, base);
}

function baseDe() {
  const b = {};
  for (const s of SETORES) b[s.id] = estado.setores[s.id].base;
  return b;
}

function mediaPais(e) {
  let t = 0;
  for (const s of SETORES) t += e[s.id];
  return t / SETORES.length;
}

function contarApagados() {
  let n = 0;
  for (const s of SETORES) if (eff[s.id] < CFG.apagadoLimite) n++;
  return n;
}

// ---------------------------------------------------------------------------
// 2) JOGO - ataques, proteção, recuperação (tudo em segundos reais)
// ---------------------------------------------------------------------------
let ataqueSel = -1;
let banner = { texto: '', t0: -99 };
let diario = [];       // registro das ações, em blocos (a mais nova primeiro)

// titulo: uma palavra em maiúsculas; linhas: detalhes curtos
// ---------------------------------------------------------------------------
// SOM: arquivos mp3 na raiz do projeto (no mesmo nível deste sketch.js).
// Cada som é uma linha da tabela abaixo. Só toca se 'ativo: true' (assim um arquivo que ainda não existe não gera erro).
//   inicio  = segundo em que o som começa (pula silêncio/introdução); nos loops, é para onde ele volta
//   fim     = segundo em que o loop volta ao 'inicio' (0 = fim do arquivo)
//   volume  = volume máximo deste som (0 a 1)
// tipos: 'musica' (uma por estágio de tensão, com troca suave), 'ambiente' (loop que depende do estado) e 'efeito' (toca uma vez)
// ---------------------------------------------------------------------------
const SOM_LIGADO = true;   // chave geral: false desliga TODO o áudio (útil para testar se um problema vem do som)
const PASTA_SONS = '';   // se os mp3 ficarem numa subpasta, escreva aqui, por exemplo 'sons/'
const SONS = {
  calma:      { ativo: true,  tipo: 'musica',   arquivo: 'calma.mp3',      estagio: 0, inicio: 0, fim: 146.0, volume: 0.55 },  // nenhuma instalação perdida
  tensa:      { ativo: true,  tipo: 'musica',   arquivo: 'tensa.mp3',      estagio: 1, inicio: 0, fim: 0,     volume: 0.33 },  // 1ª instalação perdida
  caos:       { ativo: true,  tipo: 'musica',   arquivo: 'caos.mp3',       estagio: 2, inicio: 0, fim: 0,     volume: 0.715 },  // 6 instalações derrubadas
  // sons de EFEITO por instalação. 'eventos': 'ataque' = toca sempre que QUALQUER ataque é usado contra ela (acertando, barrado ou repetido);
  //                                          'queda'  = toca quando ela chega a 0%. 'setor: *' vale para as que não têm som dedicado (reserva).
  alertaNuclear: { ativo: true, tipo: 'efeito', arquivo: 'alerta-nuclear.mp3',      setor: 'NUCLEAR',      eventos: ['ataque'], inicio: 0, duracao: 1.2, volume: 0.32 },
  sireneNuclear: { ativo: true, tipo: 'efeito', arquivo: 'sirene-nuclear.mp3',      setor: 'NUCLEAR',      eventos: ['queda'],           inicio: 0, volume: 0.6 },
  barulhoAgua:   { ativo: true, tipo: 'efeito', arquivo: 'barulho-agua.mp3',        setor: 'AGUA',         eventos: ['ataque'],          inicio: 0.3, volume: 0.8 },
  sonarCom:      { ativo: true, tipo: 'efeito', arquivo: 'sonar-comunicacao.mp3',   setor: 'COMUNICACOES', eventos: ['ataque'],          inicio: 0, volume: 0.8 },
  sinalCom:      { ativo: true, tipo: 'efeito', arquivo: 'sinal-comunicacao.mp3',   setor: 'COMUNICACOES', eventos: ['queda'], comGenerico: true,           inicio: 0, volume: 0.8 },
  choqueEnergia: { ativo: true, tipo: 'efeito', arquivo: 'choque-energia.mp3',      setor: 'ENERGIA',      eventos: ['ataque'],          inicio: 0, volume: 0.8 },
  explosaoEnergia:{ ativo: true, tipo: 'efeito', arquivo: 'explosao-energia.mp3',   setor: 'ENERGIA',      eventos: ['queda'],           inicio: 0, volume: 0.9 },
  alertaHospital:{ ativo: true, tipo: 'efeito', arquivo: 'alerta-hospital.mp3',     setor: 'SAUDE',        eventos: ['queda'],           inicio: 0, volume: 0.14 },
  ataqueSaude:     { ativo: true, tipo: 'efeito', arquivo: 'bipe-hospital.mp3',     setor: 'SAUDE',      eventos: ['ataque'], inicio: 0, volume: 0.32 },
  ataqueTransporte:{ ativo: true, tipo: 'efeito', arquivo: 'som-trem.mp3', setor: 'TRANSPORTE', eventos: ['ataque'], inicio: 0, volume: 0.56 },
  ataqueFinancas:  { ativo: true, tipo: 'efeito', arquivo: 'moeda-futurista.mp3', setor: 'FINANCAS',   eventos: ['ataque'], inicio: 0, volume: 0.8 },
  ataqueDefesa:    { ativo: true, tipo: 'efeito', arquivo: 'som-arma.mp3', setor: 'DEFESA',     eventos: ['ataque'], inicio: 0, volume: 0.2 },
  // perdas com VÁRIOS sons juntos ('comGenerico': toca também o genérico de queda; 'duracao': corta o som, em segundos)
  somMetal:        { ativo: true, tipo: 'efeito', arquivo: 'som-metal.mp3',          setor: 'AGUA',       eventos: ['queda'], comGenerico: true, inicio: 0, fadeOut: 1.0, volume: 0.1 },
  anuncioTrem:     { ativo: true, tipo: 'efeito', arquivo: 'anuncio-trem.mp3',       setor: 'TRANSPORTE', eventos: ['queda'], comGenerico: true, fadeGenerico: 1.2, fadeOut: 1.2, inicio: 0, volume: 0.56 },
  falatorioEstacao:{ ativo: true, tipo: 'efeito', arquivo: 'falatorio-estacao.mp3',  setor: 'TRANSPORTE', eventos: ['queda'], duracao: 12, fadeOut: 2.0, inicio: 0, volume: 0.42 },
  quedaFinancas:   { ativo: true, tipo: 'efeito', arquivo: 'queda-financas.mp3',     setor: 'FINANCAS',   eventos: ['queda'], comGenerico: true, duracao: 1.3, inicio: 0, volume: 0.56 },
  quedaGoverno:    { ativo: true, tipo: 'efeito', arquivo: 'queda-governo.mp3',      setor: 'GOVERNO',    eventos: ['queda'], inicio: 0, volume: 0.512 },
  maydayDefesa:    { ativo: true, tipo: 'efeito', arquivo: 'mayday-defesa.mp3',      setor: 'DEFESA',     eventos: ['queda'], comGenerico: true, inicio: 0, volume: 0.64 },
  // eventos especiais
  boomCrash:       { ativo: true, tipo: 'efeito', arquivo: 'boom-crash.mp3',        inicio: 0, volume: 0.9 },   // trens colidindo e avião caindo (juntos)
  somAviao:        { ativo: true, tipo: 'efeito', arquivo: 'som-aviao.mp3',         inicio: 0, duracao: 8, volume: 0.8 },   // avião em queda (no máximo 8 s)
  // sons ESPORÁDICOS: tocam de tempos em tempos enquanto a instalação está abaixo do limite e AINDA em pé
  // (quanto pior ela estiver, mais frequentes). esporadico: { setor, abaixo (saúde), min e max (segundos entre um som e outro) }
  buzinaCarro:   { ativo: true,  tipo: 'efeito', arquivo: 'buzina-carro.mp3',     esporadico: { setor: 'TRANSPORTE',   abaixo: 0.6, min: 16, max: 34 }, inicio: 0, volume: 0.4 },
  sireneAmbul:   { ativo: false, tipo: 'efeito', arquivo: 'sirene-ambulancia.mp3', esporadico: { setor: 'SAUDE',        abaixo: 0.60, min: 9, max: 20 }, inicio: 0, volume: 0.4 },
  faiscaEletrica:{ ativo: false, tipo: 'efeito', arquivo: 'faisca-eletrica.mp3',   esporadico: { setor: 'ENERGIA',      abaixo: 0.65, min: 5, max: 13 }, inicio: 0, volume: 0.5 },
  estaticaRadio: { ativo: false, tipo: 'efeito', arquivo: 'estatica-radio.mp3',    esporadico: { setor: 'COMUNICACOES', abaixo: 0.60, min: 6, max: 14 }, inicio: 0, volume: 0.4 },
  gotejar:       { ativo: false, tipo: 'efeito', arquivo: 'gotejar.mp3',           esporadico: { setor: 'AGUA',         abaixo: 0.60, min: 5, max: 12 }, inicio: 0, volume: 0.5 },
  geiger:        { ativo: false, tipo: 'efeito', arquivo: 'geiger.mp3',            esporadico: { setor: 'NUCLEAR',      abaixo: 0.55, min: 6, max: 14 }, inicio: 0, volume: 0.5 },
  alarmeDefesa:  { ativo: false, tipo: 'efeito', arquivo: 'alarme-defesa.mp3',     esporadico: { setor: 'DEFESA',       abaixo: 0.50, min: 10, max: 22 }, inicio: 0, volume: 0.4 },
  erroBanco:     { ativo: false, tipo: 'efeito', arquivo: 'erro-banco.mp3',        esporadico: { setor: 'FINANCAS',     abaixo: 0.60, min: 7, max: 16 }, inicio: 0, volume: 0.5 },
  ataqueGenerico:{ ativo: true, tipo: 'efeito', arquivo: 'ataque-generico.mp3',     setor: '*',            eventos: ['ataque'],          inicio: 0, volume: 0.7 },   // reserva: golpe negativo "tumm"
  quedaGenerica: { ativo: true, tipo: 'efeito', arquivo: 'queda-generica.mp3',      setor: '*',            eventos: ['queda'],           inicio: 0, volume: 0.8 },   // reserva: instalação desligando
  fimDeJogo:  { ativo: true, tipo: 'efeito', arquivo: 'fim-de-jogo.mp3', inicio: 0, volume: 1.35 },   // apagão total: o 'tumm' final
  protesto:   { ativo: true, tipo: 'efeito', arquivo: 'protesto.mp3', inicio: 0, fim: 0, volume: 0.18 },   // multidão protestando (12 s): toca UMA vez, baixinho, quando a multidão em frente ao hospital chega ao máximo
  barrado:    { ativo: false, tipo: 'efeito',   arquivo: 'barrado.mp3',    inicio: 0, volume: 0.6 },
  desbloqueio:{ ativo: false, tipo: 'efeito',   arquivo: 'desbloqueio.mp3', inicio: 0, volume: 0.6 },
  compra:     { ativo: false, tipo: 'efeito',   arquivo: 'compra.mp3',     inicio: 0, volume: 0.6 }
};

// O áudio usa a Web Audio API (e não a tag <audio>): cada mp3 é baixado e decodificado uma vez, na memória.
// Assim o 'inicio' funciona em qualquer servidor, o loop não tem emenda e o volume muda sem estalos.
let audioCtx = null;
const SOM = { volMusica: 1, volEfeito: 1, mudo: false, estagio: 0, canais: {}, ultimo: {}, problema: '' };

function somCarregar() {
  if (!SOM_LIGADO) return;
  try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { SOM.problema = 'áudio indisponível'; return; }
  for (const id in SONS) {
    const d = SONS[id];
    if (!d.ativo) continue;
    const c = { id, d, buffer: null, ok: true, vol: 0, fonte: null, ganho: null, t0: 0 };
    SOM.canais[id] = c;
    fetch(PASTA_SONS + d.arquivo)
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(dados => audioCtx.decodeAudioData(dados))
      .then(buf => { c.buffer = buf; })
      .catch(err => { c.ok = false; SOM.problema = d.arquivo; console.warn('Som: não consegui carregar "' + PASTA_SONS + d.arquivo + '". O mp3 está na mesma pasta do sketch?', err); });
  }
  document.addEventListener('visibilitychange', () => {     // aba em segundo plano: silêncio
    if (!audioCtx) return;
    if (document.hidden) audioCtx.suspend(); else audioCtx.resume();
  });
}

// o navegador só libera áudio depois de um clique ou tecla: o primeiro gesto destrava
function somDestravar() { if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); }
function somPronto() { return !!audioCtx && audioCtx.state === 'running'; }

function afetadas() { return SETORES.filter(q => eff[q.id] < CFG.afetadaLimite).length; }

// estágio da música: 0 calma, 1 tensa, 2 caos (com histerese, para não ficar trocando na beira do limite)
function estagioTensao() {
  const perdidas = SETORES.filter(q => estado.setores[q.id].derrubado).length;   // instalações em 0%
  if (perdidas >= CFG.estagioCaos) return 2;   // 6 instalações caíram: caos
  const emBaixa = SETORES.filter(q => eff[q.id] < CFG.estagioTensaAbaixo).length;
  return (perdidas >= 1 || emBaixa > CFG.estagioTensaQtd) ? 1 : 0;   // a primeira que cai, ou mais de 3 abaixo de 60%: tensa
}

function somTocar(id, fator, atraso, fadeForcado) {      // efeito pontual
  const c = SOM.canais[id];
  if (!c || !c.ok || !c.buffer || SOM.volEfeito <= 0 || !somPronto()) return;
  if (relogio - (SOM.ultimo[id] || -9) < 0.08) return;
  SOM.ultimo[id] = relogio;
  const g = audioCtx.createGain(), f = audioCtx.createBufferSource();
  g.gain.value = limitar(c.d.volume * (fator === undefined ? 1 : fator) * SOM.volEfeito * CFG.somMestre, 0, 1);
  f.buffer = c.buffer;
  f.connect(g); g.connect(audioCtx.destination);
  const t0 = audioCtx.currentTime + (atraso || 0), ini = Math.min(c.d.inicio || 0, c.buffer.duration - 0.01);
  const dur = c.d.duracao > 0 ? Math.min(c.d.duracao, c.buffer.duration - ini) : c.buffer.duration - ini;   // quanto do som vai tocar
  const fade = fadeForcado > 0 ? Math.min(fadeForcado, dur) : c.d.fadeOut > 0 ? Math.min(c.d.fadeOut, dur) : (c.d.duracao > 0 ? Math.min(0.12, dur / 2) : 0);   // 'fadeOut' (s): some devagar no fim; com 'duracao', ao menos um fade curto
  if (fade > 0) { g.gain.setValueAtTime(g.gain.value, t0 + dur - fade); g.gain.linearRampToValueAtTime(0, t0 + dur); }
  if (c.d.duracao > 0) f.start(t0, ini, dur); else f.start(t0, ini);
}

// toca o som da instalação para um evento ('ataque' ou 'queda'). Se ela não tem som dedicado, usa o genérico (setor '*').
// 'evitar' = canal que já tocou agora (para não repetir o mesmo arquivo). Devolve o canal usado, ou null.
function somEvento(evento, id, atraso, evitar) {
  const achados = []; let reserva = null, junto = false;
  for (const k in SOM.canais) {
    const c = SOM.canais[k];
    if (!c.ok || !c.d.eventos || c.d.eventos.indexOf(evento) < 0) continue;
    if (c.d.setor === id) { achados.push(k); if (c.d.comGenerico) junto = true; } else if (c.d.setor === '*') reserva = k;
  }
  let usado = null;
  for (const k of achados) if (k !== evitar) { somTocar(k, 1, atraso); usado = k; }          // a instalação pode ter vários sons
  if (!achados.length && reserva && reserva !== evitar) { somTocar(reserva, 1, atraso); usado = reserva; }   // sem som próprio: o genérico
  if (achados.length && reserva && junto) somTocar(reserva, 1, atraso, Math.max(0, ...achados.map(k => SOM.canais[k].d.fadeGenerico || 0)));                    // 'comGenerico': o genérico também
  return achados[0] || reserva;
}

// começa um loop (música ou ambiente) a partir de 'inicio'; ao chegar em 'fim' o próprio navegador volta a 'inicio', sem emenda
function somIniciarLoop(c) {
  const d = c.d, dur = c.buffer.duration;
  c.ganho = audioCtx.createGain();
  c.ganho.gain.value = 0;
  c.ganho.connect(audioCtx.destination);
  c.fonte = audioCtx.createBufferSource();
  c.fonte.buffer = c.buffer;
  c.fonte.loop = true;
  c.fonte.loopStart = Math.min(d.inicio || 0, dur - 0.1);
  c.fonte.loopEnd = d.fim > 0 ? Math.min(d.fim, dur) : dur;
  c.fonte.connect(c.ganho);
  c.fonte.start(0, c.fonte.loopStart);
  c.t0 = audioCtx.currentTime;
}
function somPararLoop(c) {
  if (!c.fonte) return;
  try { c.fonte.stop(); } catch (e) { /* já parou */ }
  c.fonte.disconnect(); c.ganho.disconnect();
  c.fonte = null; c.ganho = null;
}

// sons esporádicos de cada instalação: só enquanto ela está ruim e ainda não caiu
function somEsporadicos() {
  for (const id in SOM.canais) {
    const c = SOM.canais[id], e = c.d.esporadico;
    if (!e || !c.ok) continue;
    const st = estado.setores[e.setor];
    if (fase !== 'jogo' || estado.zerou || st.derrubado || eff[e.setor] >= e.abaixo) { c.proximo = null; continue; }
    const gravidade = 1 - eff[e.setor] / e.abaixo;                  // 0 = no limite, 1 = quase caindo
    const escala = 1 - 0.55 * gravidade;                            // pior = intervalos menores
    if (c.proximo == null) c.proximo = estado.tempo + random(e.min, e.max) * escala;
    else if (estado.tempo >= c.proximo) { somTocar(id, 0.6 + 0.4 * gravidade); c.proximo = estado.tempo + random(e.min, e.max) * escala; }
  }
}

function somAtualizar(dt) {
  if (!audioCtx) return;
  somEsporadicos();
  const silencio = fase === 'jogo' && estado.zerou;                 // apagão total: silêncio
  SOM.estagio = fase === 'jogo' ? estagioTensao() : 0;
  // quais músicas existem? se a do estágio não existe, usa a mais intensa que exista abaixo dele
  let musica = null;
  for (let e = SOM.estagio; e >= 0 && !musica; e--) for (const id in SOM.canais) { const c = SOM.canais[id]; if (c.d.tipo === 'musica' && c.d.estagio === e && c.ok) musica = id; }
  const pronto = somPronto();
  const trocou = fase === 'jogo' && !silencio && SOM.musicaAtual && musica && musica !== SOM.musicaAtual;   // calma→tensa→caos: troca imediata, sem fade
  SOM.musicaAtual = (fase === 'jogo' && !silencio) ? musica : null;
  for (const id in SOM.canais) {
    const c = SOM.canais[id], d = c.d;
    if (d.tipo === 'efeito' || !c.ok || !c.buffer) continue;
    let alvo = 0;
    if (!silencio) {
      if (d.tipo === 'musica') alvo = (id === musica && fase === 'jogo') ? d.volume * SOM.volMusica : 0;   // a música só começa ao clicar em Iniciar
      else if (fase === 'jogo') {
        // (sem sons de ambiente no momento)
      }
    }
    if (!pronto) continue;                                          // contexto ainda bloqueado: espera o primeiro clique (a música então entra suave)
    const taxa = (silencio ? 3 : 1) * d.volume / CFG.somFade;       // o silêncio final entra mais rápido
    if (trocou && d.tipo === 'musica') c.vol = alvo;
    else c.vol += limitar(alvo - c.vol, -taxa * dt, taxa * dt);
    if (c.vol < 0.002 && alvo === 0) { somPararLoop(c); continue; }
    if (!pronto) continue;
    if (!c.fonte) somIniciarLoop(c);
    // respiro: o volume cai um instante em volta do ponto de loop (esconde o fade-out do arquivo)
    let respiro = 1;
    if (d.tipo === 'musica') {
      const ini = c.fonte.loopStart, fim = c.fonte.loopEnd, comp = fim - ini;
      const pos = ((audioCtx.currentTime - c.t0) % comp);          // segundos desde 'inicio' dentro do loop
      respiro = limitar((comp - pos) / CFG.somRespiro, 0, 1) * limitar(pos / CFG.somRespiro + 0.001, 0, 1);
    }
    c.ganho.gain.setTargetAtTime(limitar(c.vol * CFG.somMestre * respiro, 0, 1), audioCtx.currentTime, 0.05);
  }
}

function registrar(titulo, linhas, cor) {
  diario.unshift({ t: estado.tempo, titulo, linhas: linhas || [], cor: cor || PALETA.texto });
  if (diario.length > 80) diario.pop();
}

function nivelDe(mult) { return mult >= 0.9 ? 'muito eficaz' : (mult >= 0.45 ? 'eficaz' : 'pouco eficaz'); }

// recomeça de verdade: gera outro mapa aleatório e volta ao início
function reiniciar() {
  noiseSeed(Math.floor(random(100000)));
  construirCidade();
  cidade.trem = 0; cidade.trem2 = 0; cidade.colisao = null; cidade.aviao = null; noticia = { aberta: false, def: null, botao: null, t0: 0 };
  zoom = 1; pan = { x: 0, y: 0 };
  cacheChave = ''; chaveVin = '';
  novoJogo();
}

function novoJogo() {
  const setores = {};
  for (const s of SETORES) setores[s.id] = { base: 1, protecao: 0, desdeGolpe: 99, tremor: 0, recuperando: false, derrubado: false, adapt: {} };
  const cargas = {};
  for (const a of ATAQUES) cargas[a.id] = a.cargas;
  estado = { tempo: 0, setores, cargas, acaoEm: 0, ordemQueda: [], flags: {}, zerou: false, mostrarFim: false, tempoZerou: 0, ataques: 0, dica: true, autoRec: CFG.autoRecInicial, descobertas: {} };
  eff = calcularEfetivas(baseDe());
  pulsos = [];
  flutuantes = [];
  ataqueSel = -1;
  banner = { texto: '', t0: -99 };
  diario = [];
  registrar('OPERAÇÃO', ['Escolha um ataque e um alvo.'], PALETA.suave);
}

function alternarAutoRec() {
  estado.autoRec = !estado.autoRec;
  registrar('RECUPERAÇÃO', [estado.autoRec ? 'Ligada' : 'Desligada'], PALETA.suave);
}

function flutuar(texto, cor, u, v, z) {
  flutuantes.push({ texto, cor, u, v, z, t0: estado.tempo });
}

function avisar(texto) { banner = { texto, t0: estado.tempo }; }

function contarDescobertas() {
  let n = 0;
  for (const k in estado.descobertas) n += Object.keys(estado.descobertas[k]).length;
  return n;
}

const CHEATS = { hitkill: false, liberar: false, cargas: false, apagao: true };   // menu secreto
function liberado(a) { return CHEATS.liberar || !a.exige || contarDescobertas() >= a.exige; }
// só as técnicas já liberadas aparecem na barra: as outras ficam escondidas até a expertise chegar
function visiveis() { return ATAQUES.map((a, i) => i).filter(i => liberado(ATAQUES[i])); }

function anunciarLiberacoes(antes) {
  const agora = contarDescobertas();
  for (const a of ATAQUES) {
    if (a.exige && antes < a.exige && agora >= a.exige) {
      avisar('Nova técnica liberada: ' + a.nome);
      somTocar('desbloqueio');
      registrar('EXPERTISE', [a.nome, 'liberada'], PALETA.bom);
    }
  }
}

// sem cargas: dá para comprar UMA, mas o preço é alto: você fica parado, as defesas se recuperam
// e o alvo perdido mais recente volta com saúde mínima
function comprarCarga(a) {
  if (estado.mostrarFim || estado.acaoEm > 0 || !liberado(a)) return;
  if (estado.cargas[a.id] > 0) { ataqueSel = ATAQUES.indexOf(a); return; }
  estado.cargas[a.id] = 1;
  estado.compras = (estado.compras || 0) + 1;
  somTocar('compra');
  estado.dica = false;
  estado.acaoEm = CFG.pausaCompra;
  registrar('CARGA COMPRADA', [a.nome, 'defesas se recuperam'], PALETA.medio);
  avisar('Carga comprada: as equipes de defesa aproveitaram a espera.');
  for (const q of SETORES) { const st = estado.setores[q.id]; if (!st.derrubado) st.base = Math.min(1, st.base + CFG.recuperaCompra); }
  const perdidos = estado.ordemQueda.filter(id => estado.setores[id].derrubado);
  if (perdidos.length) {
    const id = perdidos[perdidos.length - 1], st = estado.setores[id], pos = cidade.pos[id];
    st.derrubado = false; st.base = CFG.reativaSaude; st.adapt = {}; st.desdeGolpe = 0; st.protecao = 0;
    estado.ordemQueda = estado.ordemQueda.filter(q => q !== id);
    flutuar('REATIVADA', PALETA.bom, pos.u, pos.v, SETOR[id].alt + 1.0);
    registrar(SETOR[id].nome.toUpperCase(), ['reativada', Math.round(CFG.reativaSaude * 100) + '% de saúde'], PALETA.bom);
  }
  ataqueSel = ATAQUES.indexOf(a);
}

function executarAtaque(a, id) {
  if (!liberado(a)) return;
  const st = estado.setores[id], pos = cidade.pos[id], alt = SETOR[id].alt;
  if (st.derrubado) { flutuar('já está fora de serviço', PALETA.suave, pos.u, pos.v, alt + 0.6); return; }
  if (estado.acaoEm > 0) return;
  if (estado.cargas[a.id] <= 0) { flutuar('sem cargas: clique na ferramenta para comprar', PALETA.medio, pos.u, pos.v, alt + 0.6); return; }
  if (!CHEATS.cargas) estado.cargas[a.id]--;
  if (estado.cargas[a.id] <= 0) ataqueSel = -1;
  estado.acaoEm = CFG.acaoIntervalo;
  estado.ataques++;
  estado.dica = false;

  // equipe de plantão presente: o ataque é barrado (e a carga já foi gasta)
  if (st.protecao > 0 && !a.ignoraPlantao && !CHEATS.hitkill) {
    somEvento('ataque', id);                // cada instalação tem o seu som a cada ataque usado contra ela (ou o genérico)
    somTocar('barrado');
    flutuar('Equipe de plantão barrou o ataque', PALETA.escudo, pos.u, pos.v, alt + 0.6);
    registrar(SETOR[id].nome.toUpperCase(), [a.nome, 'barrado pelo plantão'], PALETA.escudo);
    return;
  }

  const mult = a.afin[id] !== undefined ? a.afin[id] : a.afinPadrao;
  const nivel = nivelDe(mult);
  if (!estado.descobertas[a.id]) estado.descobertas[a.id] = {};
  const antesDesc = contarDescobertas();
  estado.descobertas[a.id][id] = nivel;
  anunciarLiberacoes(antesDesc);                 // o jogador vai descobrindo onde cada ataque funciona
  const repeticoes = st.adapt[a.id] || 0;               // o alvo já conhece este ataque: dano zero, carga gasta
  st.adapt[a.id] = repeticoes + 1;
  if (repeticoes > 0 && !CHEATS.hitkill) {
    somEvento('ataque', id);
    flutuar('O alvo já conhece este ataque', PALETA.suave, pos.u, pos.v, alt + 0.6);
    registrar(SETOR[id].nome.toUpperCase(), [a.nome, '0% (alvo já conhece)'], PALETA.suave);
    return;
  }
  let dano = a.dano * CFG.danoEscala * Math.pow(mult, CFG.curvaAfin) * (1 + random(-CFG.variacao, CFG.variacao));
  if (a.danoMax) dano = Math.min(dano, a.danoMax);
  if (CHEATS.hitkill) dano = st.base;                  // menu secreto: derruba de uma vez
  dano = Math.min(dano, st.base);
  st.base -= dano;
  st.desdeGolpe = 0;
  st.tremor = 1;
  const vaiCair = st.base <= 0.001;
  const ultima = vaiCair && SETORES.every(q => q.id === id || estado.setores[q.id].derrubado);   // a última a cair: só toca o som de fim de jogo
  if (!vaiCair) somEvento('ataque', id);    // se a instalação cai, toca só o som da queda (não o do golpe)

  const rotulo = mult >= 0.9 ? 'Muito eficaz!' : (mult >= 0.45 ? 'Eficaz' : 'Pouco eficaz');
  const cor = mult >= 0.9 ? PALETA.alerta : (mult >= 0.45 ? PALETA.medio : PALETA.suave);
  const pct = Math.round(dano * 100);
  flutuar(rotulo, cor, pos.u, pos.v, alt + 0.6);
  flutuar('-' + pct + '%', PALETA.texto, pos.u, pos.v, alt + 0.1);
  registrar(SETOR[id].nome.toUpperCase(), [a.nome, '-' + pct + '% (' + nivel + ')'], cor === PALETA.suave ? PALETA.texto : cor);

  if (st.base <= 0.001) {
    st.base = 0; st.derrubado = true; estado.ordemQueda.push(id);
    if (!ultima) somEvento('queda', id);      // som da perda, no lugar do som do golpe
    flutuar('FORA DE SERVIÇO', PALETA.alerta, pos.u, pos.v, alt + 1.1);
    registrar(SETOR[id].nome.toUpperCase(), ['FORA DE SERVIÇO'], PALETA.alerta);
  }

  // contágio: quem depende deste setor perde de 0 a 10% (sorteado), sem cair por isso.
  // Ataques à Energia só contagiam com as técnicas avançadas (sabotagem em diante)
  if (dano > 0 && (id !== 'ENERGIA' || a.contagia)) {
    const afetados = [];
    for (const q of SETORES) {
      const setQ = estado.setores[q.id];
      if (q.id === id || q.dep[id] === undefined || setQ.derrubado) continue;
      const perda = Math.min(random(0, CFG.contagioMax), Math.max(0, setQ.base - 0.05));
      if (perda < 0.01) continue;
      setQ.base -= perda;
      setQ.afetadoPor = { id, t: estado.tempo };
      afetados.push(q.nome + ' -' + Math.round(perda * 100) + '%');
      pulsos.push({ de: id, para: q.id, t0: estado.tempo, cascata: true });
    }
    if (afetados.length) registrar('EFEITO CASCATA', [afetados.join(', '), 'dependem de ' + SETOR[id].nome], PALETA.alerta);
  }

  // indícios vazam: os parceiros ficam com equipe de plantão (invulneráveis) por um tempo
  if (dano >= CFG.limiarIoC) {
    const avisados = [];
    for (const p of SETOR[id].parceiros) {
      if (estado.setores[p].derrubado) continue;
      avisados.push(SETOR[p].nome);
      estado.setores[p].protecao = Math.max(estado.setores[p].protecao, CFG.duracaoProtecao);
      pulsos.push({ de: id, para: p, t0: estado.tempo });
    }
    if (avisados.length) registrar('PLANTÃO', [avisados.join(', ')], PALETA.escudo);
  }
}

function atualizarModelo(dt) {
  estado.tempo += dt;
  estado.acaoEm = Math.max(0, estado.acaoEm - dt);
  // autorrecuperação ligada, tudo de pé em 100% e alguma instalação perdida: restaura uma a uma
  if (estado.autoRec && estado.ordemQueda.some(id => estado.setores[id].derrubado)) {
    const todos100 = SETORES.every(q => estado.setores[q.id].derrubado || estado.setores[q.id].base >= 0.999);
    if (todos100) {
      estado.restauraEm = (estado.restauraEm === undefined ? 0 : estado.restauraEm) - dt;
      if (estado.restauraEm <= 0) {
        const id = estado.ordemQueda.find(q => estado.setores[q].derrubado);
        const st = estado.setores[id], pos = cidade.pos[id];
        st.derrubado = false; st.base = 0.05; st.adapt = {}; st.desdeGolpe = 99; st.protecao = 0;
        estado.ordemQueda = estado.ordemQueda.filter(q => q !== id);
        flutuar('RESTAURANDO', PALETA.bom, pos.u, pos.v, SETOR[id].alt + 1.0);
        registrar(SETOR[id].nome.toUpperCase(), ['em restauração'], PALETA.bom);
        estado.restauraEm = CFG.pausaRestauro;
      }
    }
  }
  for (const s of SETORES) {
    const st = estado.setores[s.id];
    st.tremor = Math.max(0, st.tremor - dt * 2.5);
    st.recuperando = false;
    if (st.derrubado) { st.base = 0; st.protecao = 0; continue; }   // perdido para sempre
    st.desdeGolpe += dt;
    const protAntes = st.protecao;
    st.protecao = Math.max(0, st.protecao - dt);
    if (protAntes > 0 && st.protecao <= 0) registrar(s.nome.toUpperCase(), ['plantão dispensado'], PALETA.suave);
    if (estado.autoRec && st.desdeGolpe > CFG.atrasoRegen && st.base < 1) {
      st.base = Math.min(1, st.base + CFG.regen * dt);
      st.recuperando = true;
    }
  }
  eff = calcularEfetivas(baseDe());
  if (eff.SAUDE < CFG.protestoSom && !estado.flags.protesto && !estado.setores.SAUDE.derrubado) { estado.flags.protesto = true; somTocar('protesto'); }   // multidão no máximo: o protesto toca uma vez
  if (eff.SAUDE < 0.5 && !estado.flags.lotacao) { estado.flags.lotacao = true; registrar('SAÚDE', ['Superlotação'], PALETA.alerta); }
  if (eff.AGUA < 0.4 && !estado.flags.alagou) { estado.flags.alagou = true; registrar('ÁGUA', ['Alagamento ao redor'], PALETA.alerta); }
  if (!estado.zerou && SETORES.every(q => estado.setores[q.id].derrubado)) {   // apagão total: TODAS em 0%
    estado.zerou = true; estado.duracao = estado.tempo;
    somTocar('fimDeJogo');
    registrar('APAGÃO', ['Todas as infraestruturas fora do ar'], PALETA.alerta);
    estado.mostrarFim = true;
    estado.tempoZerou = estado.tempo;
  }
}

// ---------------------------------------------------------------------------
// 3) CIDADE - mundo em tiles (u,v), reage a eff[]
// ---------------------------------------------------------------------------
let cidade;

function embaralhar(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// sorteia a posição (coluna, linha) de cada infraestrutura: duas nunca encostam em
// quarteirões vizinhos (nem pelos lados, nem pelas diagonais)
// 9 instalações em 6 x 5 quarteirões, nunca vizinhas (nem na diagonal): só cabem em uma treliça 3 x 3.
// O sorteio escolhe qual treliça e quem fica onde; a usina nuclear vai sempre para um dos quatro cantos.
function posicionarSetores() {
  const NX = CFG.colunas, NY = CFG.linhas;
  const trio = (n) => {                       // três posições com distância >= 2 entre n casas
    const op = [];
    for (let a = 0; a < n; a++) for (let b = a + 2; b < n; b++) for (let c = b + 2; c < n; c++) op.push([a, b, c]);
    return op[Math.floor(random(op.length))];
  };
  const cs = trio(NX), rs = trio(NY), cel = [];
  for (const r of rs) for (const c of cs) cel.push([c, r]);
  const cantos = cel.filter(q => (q[0] === 0 || q[0] === NX - 1) && (q[1] === 0 || q[1] === NY - 1));
  const nuc = cantos[Math.floor(random(cantos.length))];
  const aguaOp = cantos.filter(q => q !== nuc);            // a estação de água também fica isolada, em outro canto
  const agua = aguaOp[Math.floor(random(aguaOp.length))];
  const resto = embaralhar(cel.filter(q => q !== nuc && q !== agua));
  const sol = { NUCLEAR: nuc, AGUA: agua };
  SETORES.filter(s => s.id !== 'NUCLEAR' && s.id !== 'AGUA').forEach((s, i) => { sol[s.id] = resto[i]; });
  return sol;
}

function construirCidade() {
  const P = CFG.ruaPasso, GU = CFG.colunas * P, GV = CFG.linhas * P;
  const xs = [], ys = [];
  for (let k = 0; k <= CFG.colunas; k++) xs.push(k * P);
  for (let k = 0; k <= CFG.linhas; k++) ys.push(k * P);
  CU0 = GU / 2; CV0 = GV / 2;
  // rodovias: o contorno de todo o mapa + UMA rodovia central (vertical ou horizontal, no miolo)
  const NX = CFG.colunas, NY = CFG.linhas;
  const vertical = random() < 0.5;
  const centro = vertical ? 2 + Math.floor(random(NX - 3)) : 2 + Math.floor(random(NY - 3));
  const artX = vertical ? centro : -1, artY = vertical ? -1 : centro;
  const larX = xs.map((_, k) => (k === 0 || k === NX || k === artX) ? CFG.rodoviaLarg : CFG.ruaLarg);
  const larY = ys.map((_, k) => (k === 0 || k === NY || k === artY) ? CFG.rodoviaLarg : CFG.ruaLarg);

  const lugar = posicionarSetores();
  const donos = {};
  for (const id in lugar) donos[lugar[id][0] + ',' + lugar[id][1]] = id;

  // instalações de duas células: algumas infraestruturas ganham um ANEXO num quarteirão vizinho (sem rua no meio)
  const temSetor = (c, r) => !!donos[c + ',' + r];
  const comum = (l) => l <= CFG.ruaLarg + 0.1;
  const anexoDe = {}, anexos = [], semRua = new Set();
  for (const id of embaralhar(SETORES.map(q => q.id))) {
    if (anexos.length >= CFG.anexoMax || random() > CFG.anexoProb) continue;
    const sc = lugar[id][0], sr = lugar[id][1];
    for (const d of embaralhar([[1, 0], [-1, 0], [0, 1], [0, -1]])) {
      const ac = sc + d[0], ar = sr + d[1];
      if (ac < 0 || ac >= NX || ar < 0 || ar >= NY || donos[ac + ',' + ar] || anexoDe[ac + ',' + ar]) continue;
      if (!comum(d[0] !== 0 ? larX[Math.max(sc, ac)] : larY[Math.max(sr, ar)])) continue;   // nunca atravessa uma rodovia
      let livre = true;                                      // o anexo não pode encostar em outra instalação
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const k = (ac + a) + ',' + (ar + b);
        if ((donos[k] && donos[k] !== id) || (anexoDe[k] && anexoDe[k] !== id)) livre = false;
      }
      if (!livre) continue;
      anexoDe[ac + ',' + ar] = id;
      anexos.push({ id, c: ac, r: ar });
      semRua.add(d[0] !== 0 ? 'V' + Math.max(sc, ac) + ',' + sr : 'H' + Math.max(sr, ar) + ',' + sc);
      break;
    }
  }

  // malha de ruas: tudo começa asfaltado; o contorno e a rodovia central ficam. Muitas ruas comuns somem:
  // metade vira estrada de terra (terreno vazio), metade vira só grama. Cada instalação mantém pelo menos 2 lados asfaltados.
  const segH = [], segV = [], terraH = [], terraV = [];
  for (let r = 0; r <= NY; r++) { segH.push(new Array(NX).fill(true)); terraH.push(new Array(NX).fill(false)); }
  for (let c = 0; c <= NX; c++) { segV.push(new Array(NY).fill(true)); terraV.push(new Array(NY).fill(false)); }
  semRua.forEach(k => {
    const q = k.slice(1).split(',').map(Number);
    if (k[0] === 'V') segV[q[0]][q[1]] = false; else segH[q[0]][q[1]] = false;
  });
  const importante = (c, r) => !!donos[c + ',' + r] || !!anexoDe[c + ',' + r];
  const ladosAsfalto = (c, r) => [segH[r][c], segH[r + 1][c], segV[c][r], segV[c + 1][r]].filter(Boolean).length;
  const cand = [];
  for (let r = 1; r < NY; r++) if (comum(larY[r])) for (let c = 0; c < NX; c++) if (!semRua.has('H' + r + ',' + c)) cand.push({ h: true, r, c });
  for (let c = 1; c < NX; c++) if (comum(larX[c])) for (let r = 0; r < NY; r++) if (!semRua.has('V' + c + ',' + r)) cand.push({ h: false, r, c });
  for (const t of embaralhar(cand)) {
    if (random() >= CFG.probRuaSome) continue;
    const arr = t.h ? segH[t.r] : segV[t.c], i = t.h ? t.c : t.r;
    arr[i] = false;
    const cels = t.h ? [[t.c, t.r - 1], [t.c, t.r]] : [[t.c - 1, t.r], [t.c, t.r]];
    if (cels.some(q => importante(q[0], q[1]) && ladosAsfalto(q[0], q[1]) < 2)) { arr[i] = true; continue; }
    if (random() < CFG.probTerra) (t.h ? terraH[t.r] : terraV[t.c])[i] = true;
  }
  const juncao = [];
  for (let r = 0; r <= NY; r++) {
    juncao.push([]);
    for (let c = 0; c <= NX; c++) {
      const h = (segH[r][c - 1] ? 1 : 0) + (segH[r][c] ? 1 : 0), v = (segV[c][r - 1] ? 1 : 0) + (segV[c][r] ? 1 : 0);
      juncao[r].push(h > 0 && v > 0 && h + v >= 3);
    }
  }

  // cada quarteirão livre recebe UM uso. A lista tem prioridade (um de cada tipo especial primeiro), depois completa com sorteio
  const livres = [], perto = new Set();
  for (let r = 0; r < CFG.linhas; r++) for (let c = 0; c < CFG.colunas; c++) if (!donos[c + ',' + r] && !anexoDe[c + ',' + r]) livres.push(c + ',' + r);
  for (const id of ['NUCLEAR', 'AGUA']) {       // em volta da usina e da estação de água (inclusive nas diagonais): só parque, terreno vazio ou lagoa
    const nc = lugar[id];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) perto.add((nc[0] + dc) + ',' + (nc[1] + dr));
  }
  const calmos = ['parque', 'vazio', 'lagoa', 'parque'];
  const prioridade = ['supermercado', 'teatro', 'shopping', 'lago', 'lagoa', 'condominio', 'condominio', 'parque', 'mercado', 'comercial', 'comercial', 'casas', 'casas', 'parque', 'casas', 'vazio'];
  const resto = embaralhar(livres.filter(k => !perto.has(k)));
  while (prioridade.length < resto.length) prioridade.push(USOS_EXTRA[Math.floor(random(USOS_EXTRA.length))]);
  const usoDe = {};
  resto.forEach((k, i) => { usoDe[k] = prioridade[i]; });
  for (const k of livres) if (perto.has(k)) usoDe[k] = calmos[Math.floor(random(calmos.length))];

  const pos = {}, casas = [], arvores = [], postes = [], blocos = [], comerciais = [], bancas = [], bancos = [], extras = [];
  for (let r = 0; r < CFG.linhas; r++) {
    for (let c = 0; c < CFG.colunas; c++) {
      // o quarteirão só recua da rua nos lados em que a rua existe
      const bu0 = xs[c] + (segV[c][r] ? larX[c] / 2 : 0) + 0.28, bu1 = xs[c + 1] - (segV[c + 1][r] ? larX[c + 1] / 2 : 0) - 0.28;
      const bv0 = ys[r] + (segH[r][c] ? larY[r] / 2 : 0) + 0.28, bv1 = ys[r + 1] - (segH[r + 1][c] ? larY[r + 1] / 2 : 0) - 0.28;
      const w = Math.min(bu1 - bu0, bv1 - bv0), mu = (bu0 + bu1) / 2, mv = (bv0 + bv1) / 2;
      const u0 = mu - w / 2, v0 = mv - w / 2;
      const dono = donos[c + ',' + r], ax = anexoDe[c + ',' + r];
      const tipo = dono ? 'setor' : (ax ? 'anexo' : usoDe[c + ',' + r]);
      const bl = { u: u0, v: v0, w, setor: dono || ax || null, tipo, seed: random(100) };
      blocos.push(bl);
      if (dono) pos[dono] = { u: mu, v: mv };
      if (ax) Object.assign(anexos.find(q => q.c === c && q.r === r), { u: u0, v: v0, w, cu: mu, cv: mv, m: Math.min(w / 2 - 0.15, CFG.predioMeio + 0.2), alt: CFG.anexoAlt });
      for (let i = 0; i < 2; i++) {            // postes só nos cantos do quarteirão
        const t = u0 + w * i;
        postes.push({ u: t, v: v0 - 0.05, lim: hash(t, v0) * 0.9 });
        postes.push({ u: t, v: v0 + w + 0.05, lim: hash(t + 3, v0 + w) * 0.9 });
      }
      if (dono || ax) continue;
      const cu = u0 + w / 2, cv = v0 + w / 2;

      if (tipo === 'casas') {
        const slots = embaralhar([0, 1, 2, 3]).slice(0, 1 + Math.floor(random(3)));   // 1 a 3 casas
        for (const sl of slots) {
          const su = u0 + (sl % 2 + 0.5) * w / 2, sv = v0 + (Math.floor(sl / 2) + 0.5) * w / 2;
          const du = random(0.85, 1.15), dv = random(0.85, 1.15);
          casas.push({
            u: su - du / 2 + random(-0.12, 0.12), v: sv - dv / 2 + random(-0.12, 0.12), du, dv,
            h: random(0.55, 1.0), roofH: random(0.3, 0.45), roof: TELHADOS[Math.floor(random(TELHADOS.length))],
            lim: limitar((noise(su * 0.3 + 7, sv * 0.3) - 0.25) * 1.6 + random(-0.05, 0.05), 0, 0.98),
            seed: random(100)
          });
          if (random() < 0.6) arvores.push({ u: su + random(0.5, 0.8), v: sv + random(-0.6, 0.6), r: random(0.28, 0.4), tom: random() });
        }
      } else if (tipo === 'comercial') {
        const du = random(1.7, 2.2), dv = random(1.4, 1.9);
        comerciais.push({
          u: cu - du / 2, v: cv - dv / 2, du, dv, h: random(1.2, 1.9), seed: random(100),
          cor: [[196, 204, 220], [222, 208, 178], [204, 176, 168]][Math.floor(random(3))],
          toldo: TELHADOS[Math.floor(random(TELHADOS.length))],
          lim: limitar((noise(cu * 0.3 + 7, cv * 0.3) - 0.25) * 1.6, 0, 0.98)
        });
      } else if (tipo === 'parque') {
        for (let i = 0; i < 8; i++) {
          const tu = u0 + random(0.3, w - 0.3), tv = v0 + random(0.3, w - 0.3);
          if (Math.abs(tu - cu) < 0.45 || Math.abs(tv - cv) < 0.45) continue;      // deixa as alamedas livres
          if (Math.hypot(tu - (u0 + w * 0.28), tv - (v0 + w * 0.28)) < 0.8) continue;   // e a lagoa
          arvores.push({ u: tu, v: tv, r: random(0.3, 0.45), tom: random() });
        }
        for (const o of [[0.55, 0.12], [0.12, 0.62], [0.82, 0.38]]) bancos.push({ u: u0 + w * o[0], v: v0 + w * o[1] });
      } else if (tipo === 'mercado') {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 2; j++) {
            bancas.push({ u: u0 + 0.35 + i * (w - 0.7) / 3, v: v0 + 0.5 + j * (w - 1.3), cor: TELHADOS[Math.floor(random(TELHADOS.length))] });
          }
        }
      } else if (tipo === 'supermercado' || tipo === 'shopping') {              // loja grande + estacionamento na frente
        const n = Math.max(2, Math.floor((w - 0.6) / CFG.vagaLarg));
        bl.est = { u: cu - n * CFG.vagaLarg / 2, passo: CFG.vagaLarg, n, v0: v0 + w * 0.6, v1: v0 + w - 0.18 };
        extras.push({ kind: tipo === 'shopping' ? 'shopping' : 'super', u: u0, v: v0, w, cu, cv, seed: random(100), cor: TELHADOS[Math.floor(random(TELHADOS.length))] });
        for (let i = 0; i < n; i++) if (random() < 0.55) extras.push({ kind: 'carroP', cu: bl.est.u + (i + 0.5) * CFG.vagaLarg, cv: (bl.est.v0 + bl.est.v1) / 2, cor: CARROS_PARADOS[Math.floor(random(CARROS_PARADOS.length))] });
      } else if (tipo === 'teatro') {
        extras.push({ kind: 'teatro', u: u0, v: v0, w, cu, cv, seed: random(100) });
        arvores.push({ u: u0 + 0.35, v: v0 + w - 0.35, r: 0.32, tom: random() }, { u: u0 + w - 0.35, v: v0 + w - 0.35, r: 0.32, tom: random() });
      } else if (tipo === 'condominio') {                                        // 2 ou 3 torres de apartamentos, gramado e piscina
        const nT = 2 + Math.floor(random(2)), du = limitar((w - 0.7) / nT - 0.15, 0.7, 1.0), gap = (w - 0.6 - nT * du) / Math.max(1, nT - 1);
        const cores = [[228, 214, 196], [210, 218, 226], [226, 200, 190], [214, 226, 208]];
        for (let i = 0; i < nT; i++) {
          const tu = u0 + 0.3 + i * (du + gap), tv = v0 + 0.3;
          extras.push({ kind: 'torre', u: tu, v: tv, du, dv: du, cu: tu + du / 2, cv: tv + du / 2, h: random(1.6, 2.6), cor: cores[Math.floor(random(cores.length))], seed: random(100) });
        }
        bl.piscina = { u: u0 + w * 0.2, v: v0 + w * 0.62, du: w * 0.45, dv: w * 0.26 };
        arvores.push({ u: u0 + w - 0.4, v: v0 + w - 0.45, r: 0.34, tom: random() }, { u: u0 + 0.4, v: v0 + w - 0.4, r: 0.3, tom: random() });
      } else if (tipo === 'lago') {                                              // lago grande com barcos
        bl.raio = w * 0.4;
        for (let i = 0; i < 2; i++) extras.push({ kind: 'barco', cu, cv, R: w * 0.26, ph: random(6.28), vel: random(0.22, 0.38) * (i ? -1 : 1), cor: TELHADOS[Math.floor(random(TELHADOS.length))] });
        for (const o of [[0.14, 0.14], [0.86, 0.12], [0.88, 0.88], [0.12, 0.86]]) arvores.push({ u: u0 + w * o[0], v: v0 + w * o[1], r: random(0.28, 0.4), tom: random() });
      } else if (tipo === 'lagoa') {                                             // lagoa natural com patos e árvores em volta
        bl.lagoa = { u: cu + (random() - 0.5) * 0.2 * w, v: cv + (random() - 0.5) * 0.2 * w, r: w * 0.27 };
        for (let i = 0; i < 3; i++) extras.push({ kind: 'pato', cu: bl.lagoa.u, cv: bl.lagoa.v, R: bl.lagoa.r * 0.6, ph: random(6.28), vel: random(0.15, 0.3) * (random() < 0.5 ? 1 : -1) });
        for (let i = 0; i < 12 && arvores.length < 9999; i++) {
          const tu = u0 + random(0.3, w - 0.3), tv = v0 + random(0.3, w - 0.3);
          if (Math.hypot(tu - bl.lagoa.u, tv - bl.lagoa.v) < bl.lagoa.r + 0.4) continue;
          arvores.push({ u: tu, v: tv, r: random(0.28, 0.42), tom: random() });
        }
      } else {                                                                   // terreno vazio com poucas árvores
        for (let i = 0; i < 3; i++) arvores.push({ u: u0 + random(0.4, w - 0.4), v: v0 + random(0.4, w - 0.4), r: random(0.3, 0.42), tom: random() });
      }
    }
  }

  for (const a of anexos) {
    const m0 = pos[a.id], horiz = Math.abs(m0.u - a.cu) > Math.abs(m0.v - a.cv), mid = horiz ? (m0.v + a.cv) / 2 : (m0.u + a.cu) / 2;
    a.ponte = horiz ? [Math.min(m0.u, a.cu), mid - 0.45, Math.max(m0.u, a.cu), mid + 0.45] : [mid - 0.45, Math.min(m0.v, a.cv), mid + 0.45, Math.max(m0.v, a.cv)];
  }
  const semaforos = [];
  for (let r = 0; r < ys.length; r++) {
    semaforos.push([]);
    for (let c = 0; c < xs.length; c++) semaforos[r].push({ lim: random(0, 0.75) });
  }

  const carros = [];
  for (let i = 0; i < CFG.carros; i++) carros.push(novoCarro(i, GU, GV, larX, larY, segH, segV));
  const multidao = [];                          // pessoas que lotam a frente do hospital
  for (let i = 0; i < 46; i++) {
    const frente = random() < 0.6;
    multidao.push(frente ? { du: random(-1.5, 1.65), dv: random(1.4, 1.95), ph: random(100) } : { du: random(1.4, 1.95), dv: random(-0.9, 1.35), ph: random(100) });
  }

  const circ = escolherCircuito();
  const anel = { u0: xs[circ.xa], u1: xs[circ.xb], v0: ys[circ.ya], v1: ys[circ.yb] };
  // SEGUNDA LINHA: reta de ponta a ponta do mapa, pela rua do meio do circuito, cruzando um dos lados do anel
  const eixo = random() < 0.5 ? 'h' : 'v', lado = 1, Wa = anel.u1 - anel.u0, Ha = anel.v1 - anel.v0;
  const um = xs[circ.xa + 1], vm = ys[circ.ya + 1];
  const linha2 = eixo === 'h'
    ? { eixo, pos: vm, comp: GU, cruz: { u: lado ? anel.u1 : anel.u0, v: vm, sRing: lado ? Wa + (vm - anel.v0) : 2 * Wa + Ha + (anel.v1 - vm), sLinha: lado ? anel.u1 : anel.u0 } }
    : { eixo, pos: um, comp: GV, cruz: { u: um, v: lado ? anel.v1 : anel.v0, sRing: lado ? Wa + Ha + (anel.u1 - um) : um - anel.u0, sLinha: lado ? anel.v1 : anel.v0 } };
  anel.linha = linha2;
  cidade = { anel, linha2, trem2: 0, colisao: null, viaduto: construirViaduto(anel), xs, ys, larX, larY, artX, artY, segH, segV, terraH, terraV, anexos, extras, juncao, multidao, GU, GV, blocos, casas, arvores, postes, comerciais, bancas, bancos, pos, semaforos, carros, pacientes: [], povo: [], aviao: null, ondas: [], fumaca: [], filaTotal: 0, demanda: 0, trem: 0 };
}

// eixo 'h' anda ao longo de u (numa rua de v fixo); eixo 'v' anda ao longo de v
function novoCarro(i, GU, GV, larX, larY, segH, segV) {
  const tipo = i < 5 ? 'policia' : (i < 9 ? 'ambulancia' : 'comum');
  const c = {
    dir: random() < 0.5 ? 1 : -1, v: 0, vmul: random(0.8, 1.2) * (tipo === 'comum' ? 1 : 1.1),
    espera: 0, aguarda: false, ok: -1, seed: random(10), tipo,
    cor: tipo === 'policia' ? CARRO_POLICIA : (tipo === 'ambulancia' ? CARRO_AMBULANCIA : CARRO_COMUM)
  };
  colocarCarro(c, larX, larY, segH, segV);
  return c;
}

// sorteia um trecho de rua que existe e põe o carro nele
function colocarCarro(c, larX, larY, segH, segV) {
  const P = CFG.ruaPasso, opc = [];
  segH.forEach((row, r) => row.forEach((ok, k) => { if (ok) opc.push(['h', r, k]); }));
  segV.forEach((row, k) => row.forEach((ok, r) => { if (ok) opc.push(['v', k, r]); }));
  const o = opc[Math.floor(random(opc.length))];
  c.eixo = o[0]; c.linha = o[1];
  c.t = (o[2] + random(0.1, 0.9)) * P;
  c.rl = c.eixo === 'h' ? larY[c.linha] : larX[c.linha];
  const rodovia = c.rl > CFG.ruaLarg + 0.1;
  c.pista = rodovia && random() < 0.5 ? 1 : 0;
  c.off = rodovia ? (c.pista ? 0.78 : 0.4) : CFG.faixa;
  c.v = 0; c.aguarda = false; c.ok = -1;
}

function posCarro(c) {
  if (c.eixo === 'h') return { u: c.t, v: cidade.ys[c.linha] + c.dir * c.off };
  return { u: cidade.xs[c.linha] - c.dir * c.off, v: c.t };
}

let relogio = 0;   // segundos desde que a página abriu (os semáforos andam até na tela inicial)

// 'H' / 'V' = verde para o eixo u / v; 'Hy' / 'Vy' = amarelo; 'T' = todos vermelhos; 'X' = apagado
function estadoLuz(r, c) {
  const lim = cidade.semaforos[r][c].lim;
  const d = eff.ENERGIA - lim;
  if (d < 0) return 'X';
  if (d < 0.05 && noise(r * 9, c * 9, frameCount * 0.02) < 0.45) return 'X';
  const G = CFG.faseLuz, A = CFG.faseAmarelo, T = CFG.faseTodoVermelho, meio = G + A + T, ciclo = 2 * meio;
  const t = (relogio + ((r * 3 + c * 5) % 7) * 1.7) % ciclo;
  const k = t % meio, h = t < meio;
  if (k < G) return h ? 'H' : 'V';
  if (k < G + A) return h ? 'Hy' : 'Vy';
  return 'T';
}

function cruzamentoLivre(c, r, col) {
  const cu = cidade.xs[col], cv = cidade.ys[r], raio = c.rl / 2 - 0.3;   // zona ocupada: menor que a linha de parada de quem espera
  for (const o of cidade.carros) {
    if (o === c || o.eixo === c.eixo) continue;
    if (c.eixo === 'h') { if (o.linha !== col) continue; if (Math.abs(o.t - cv) < raio) return false; }
    else { if (o.linha !== r) continue; if (Math.abs(o.t - cu) < raio) return false; }
  }
  return true;
}

function atualizarCarro(c, k) {
  const cruz = c.eixo === 'h' ? cidade.xs : cidade.ys;
  const limite = c.eixo === 'h' ? cidade.GU : cidade.GV;
  const fatorTransp = 0.25 + 0.75 * eff.TRANSPORTE;
  let alvo = CFG.velBase * c.vmul * fatorTransp;

  let prox = -1, d = 99;
  for (let j = 0; j < cruz.length; j++) {
    const dd = (cruz[j] - c.t) * c.dir;
    if (dd > 0.01 && dd < d) { d = dd; prox = j; }
  }
  if (prox >= 0) {
    const larCruz = c.eixo === 'h' ? cidade.larX[prox] : cidade.larY[prox];
    const linhaP = Math.max(0.4, larCruz / 2 - 0.2), distP = linhaP + 0.5;   // a linha de parada fica antes da rua que cruza
    const rr = c.eixo === 'h' ? c.linha : prox, cc = c.eixo === 'h' ? prox : c.linha;
    const temCruz = c.eixo === 'h' ? (cidade.segV[cc][rr - 1] || cidade.segV[cc][rr]) : (cidade.segH[rr][cc - 1] || cidade.segH[rr][cc]);
    if (d < distP && temCruz) {
      const r = rr, col = cc;
      const chave = r * 100 + col;
      const luz = estadoLuz(r, col);
      const freio = limitar((d - linhaP) / (distP - linhaP), 0, 1);
      if (luz === 'X') {
        // cruzamento sem semáforo: para, espera um tempo e só entra se estiver livre
        if (c.ok !== chave) {
          alvo *= freio;
          if (d <= linhaP + 0.06) {
            if (!c.aguarda) { c.aguarda = true; c.espera = Math.floor(random(CFG.esperaMin, CFG.esperaMax)); }
            c.espera -= k;
            alvo = 0;
            if (c.espera <= 0 && cruzamentoLivre(c, r, col)) { c.ok = chave; c.aguarda = false; }
          }
        }
      } else {
        const meu = c.eixo === 'h';
        const verde = meu ? luz === 'H' : luz === 'V';
        const amarelo = meu ? luz === 'Hy' : luz === 'Vy';
        const passa = verde || (amarelo && d < linhaP + 0.15);   // no amarelo só passa quem já não consegue parar
        if (!passa && d > 0.08) alvo *= freio;
      }
    }
  }

  // não bater no carro da frente (na mesma pista)
  for (const o of cidade.carros) {
    if (o === c || o.eixo !== c.eixo || o.linha !== c.linha || o.dir !== c.dir || o.pista !== c.pista) continue;
    const folgaAtual = (o.t - c.t) * c.dir;   // distância até o carro da frente (não usar o nome dist: é uma função do p5)
    if (folgaAtual > 0 && folgaAtual < CFG.folga) alvo = Math.min(alvo, folgaAtual < CFG.folga * 0.55 ? 0 : alvo * 0.3);
  }

  c.v += (alvo - c.v) * 0.1 * k;
  c.t += c.v * c.dir * k;
  if (c.t > limite + 0.5) c.t = -0.5;
  if (c.t < -0.5) c.t = limite + 0.5;
  // fim de rua (o trecho à frente não existe): o carro some e reaparece em outra rua
  const seg = limitar(Math.floor((c.t + c.dir * 0.03) / CFG.ruaPasso), 0, (c.eixo === 'h' ? CFG.colunas : CFG.linhas) - 1);
  if (!(c.eixo === 'h' ? cidade.segH[c.linha][seg] : cidade.segV[c.linha][seg])) colocarCarro(c, cidade.larX, cidade.larY, cidade.segH, cidade.segV);
}

function atualizarPacientes() {
  const hp = cidade.pos.SAUDE;
  const demanda = limitar(PRESSAO_SAUDE.base
    + PRESSAO_SAUDE.NUCLEAR * (1 - eff.NUCLEAR)
    + PRESSAO_SAUDE.AGUA * (1 - eff.AGUA)
    + PRESSAO_SAUDE.ENERGIA * (1 - eff.ENERGIA), 0, 1);
  const alvoQtd = Math.round(demanda * CFG.pacientesMax);
  const Pc = cidade.pacientes;

  if (Pc.length < alvoQtd && frameCount % CFG.cadenciaPaciente === 0 && cidade.casas.length) {
    const h = cidade.casas[Math.floor(random(cidade.casas.length))];
    Pc.push({ u: h.u + h.du / 2, v: h.v + h.dv + 0.1, vu: 0, vv: 0, fila: false, ang: random(Math.PI * 2), raio: random(1.9, 2.7) });
  }
  for (let i = Pc.length - 1; i >= 0; i--) {
    const p = Pc[i];
    if (!p.fila) {
      const dx = hp.u - p.u, dy = hp.v - p.v;
      const dd = Math.hypot(dx, dy) || 1;
      p.vu += (dx / dd * CFG.pacienteVel - p.vu) * 0.08;
      p.vv += (dy / dd * CFG.pacienteVel - p.vv) * 0.08;
      p.u += p.vu; p.v += p.vv;
      if (dd < p.raio) p.fila = true;
    } else {
      const n = noise(p.ang * 5, frameCount * 0.01 + i);
      const a = p.ang + (n - 0.5) * 0.6;
      p.u = hp.u + Math.cos(a) * p.raio;
      p.v = hp.v + Math.sin(a) * p.raio;
      if (random() < CFG.atendimento * eff.SAUDE) Pc.splice(i, 1);
    }
  }
  cidade.demanda = demanda;
  cidade.filaTotal = Pc.filter(p => p.fila).length;
}

// ---------------------------------------------------------------------------
// POVO (emergência): ninguém manda essas pessoas saírem de casa. Elas reagem ao estado da cidade.
//  - Água ruim: filas com galões em volta da estação de água; quem é atendido volta para casa com o galão cheio.
//  - Energia, finanças ou comunicações ruins: corrida aos supermercados (como nas correntes de WhatsApp), com fila na porta.
// ---------------------------------------------------------------------------
function lojasDe() { return cidade.extras.filter(o => o.kind === 'super' || o.kind === 'shopping'); }
function portaLoja(o) {
  if (o.kind === 'super') return { u: o.u + 0.3 + (o.w - 0.6) / 2, v: o.v + 0.3 + o.w * 0.4 + 0.45 };
  return { u: o.u + 0.25 + (o.w - 0.5) / 2, v: o.v + 0.25 + o.w * 0.5 + 0.5 };
}
function vagaPovo(p, rank) {
  if (p.tipo === 'mercado') return { u: p.porta.u + (rank % CFG.filaPorLinha) * CFG.filaPasso, v: p.porta.v + Math.floor(rank / CFG.filaPorLinha) * CFG.filaPasso };
  const ag = cidade.pos.AGUA, ang = rank * 0.85 + 0.6, raio = 2.0 + 0.32 * Math.floor(rank / 7);
  return { u: ag.u + Math.cos(ang) * raio, v: ag.v + Math.sin(ang) * raio };
}

function atualizarPovo(k) {
  const P = cidade.povo, lojas = lojasDe();
  const dAgua = limitar((0.8 - eff.AGUA) / 0.6, 0, 1);
  const pior = Math.max(1 - eff.ENERGIA, 0.8 * (1 - eff.FINANCAS), 0.6 * (1 - eff.COMUNICACOES));
  let dMerc = lojas.length ? limitar((pior - 0.15) / 0.6, 0, 1) : 0;
  if (estado.flags.panico && lojas.length) dMerc = Math.max(dMerc, 0.8);                // boato espalhado: corrida aos mercados
  const qAgua = P.filter(p => p.tipo === 'agua' && p.fase !== 'volta').length;
  const qMerc = P.filter(p => p.tipo === 'mercado' && p.fase !== 'volta').length;
  if (frameCount % CFG.povoCadencia === 0 && cidade.casas.length) {
    const nova = (tipo, porta) => {
      const h = cidade.casas[Math.floor(random(cidade.casas.length))];
      const casa = { u: h.u + h.du / 2, v: h.v + h.dv + 0.1 };
      P.push({ tipo, fase: 'ida', u: casa.u, v: casa.v, casa, porta, id: cidade.povoSeq = (cidade.povoSeq || 0) + 1, cor: Math.floor(random(ROUPAS.length)) });
    };
    if (qAgua < Math.round(dAgua * CFG.povoAguaMax)) nova('agua', null);
    if (qMerc < Math.round(dMerc * CFG.povoMercadoMax)) nova('mercado', portaLoja(lojas[Math.floor(random(lojas.length))]));
  }
  // fila de cada destino: a ordem de nascimento define o lugar
  const filas = {};
  for (const p of P) if (p.fase !== 'volta') { const ch = p.tipo + (p.porta ? p.porta.u.toFixed(1) + p.porta.v.toFixed(1) : ''); (filas[ch] = filas[ch] || []).push(p); }
  const serv = { agua: eff.AGUA, mercado: Math.min(eff.ENERGIA, eff.FINANCAS) };
  for (const ch in filas) {
    filas[ch].sort((a, b) => a.id - b.id).forEach((p, rank) => {
      const alvo = vagaPovo(p, rank), dx = alvo.u - p.u, dy = alvo.v - p.v, dd = Math.hypot(dx, dy);
      if (dd > 0.08) { const vel = Math.min(CFG.povoVel * k, dd); p.u += dx / dd * vel; p.v += dy / dd * vel; p.fase = dd > 0.3 ? 'ida' : 'fila'; }
      else p.fase = 'fila';
      if (rank === 0 && p.fase === 'fila' && random() < CFG.povoAtend * serv[p.tipo] * k) p.fase = 'volta';
    });
  }
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    if (p.fase !== 'volta') continue;
    const dx = p.casa.u - p.u, dy = p.casa.v - p.v, dd = Math.hypot(dx, dy);
    if (dd < 0.15) { P.splice(i, 1); continue; }
    const vel = CFG.povoVel * k; p.u += dx / dd * vel; p.v += dy / dd * vel;
  }
  if (!estado.flags.filaAgua && P.filter(p => p.tipo === 'agua' && p.fase === 'fila').length >= 3) {
    estado.flags.filaAgua = true; registrar('CIDADE', ['Filas por água se formam'], PALETA.medio);
  }
  if (!estado.flags.filaMercado && P.filter(p => p.tipo === 'mercado' && p.fase === 'fila').length >= 3) {
    estado.flags.filaMercado = true; registrar('CIDADE', ['Corrida aos supermercados'], PALETA.medio);
  }
}

// ---------------------------------------------------------------------------
// TRENS: o do circuito (4 quarteirões) e o da segunda linha, reta, que some e aparece nas bordas do mapa.
// Se Transporte E Comunicações caem, os trens ficam sem controle e se chocam no cruzamento das duas linhas.
// ---------------------------------------------------------------------------
function pontoLinha(s) { const L = cidade.linha2; return L.eixo === 'h' ? { u: s, v: L.pos, h: true } : { u: L.pos, v: s, h: false }; }
const resto = (a, n) => ((a % n) + n) % n;

function moverTrens(dt, livre) {
  const col = cidade.colisao, L2 = cidade.linha2, ciclo = L2.comp + CFG.trem2Vagoes * 0.82 + CFG.trem2Pausa;
  const f = livre ? 1 : limitar((Math.min(eff.TRANSPORTE, eff.ENERGIA) - 0.15) / 0.5, 0, 1);   // sem energia ou transporte, os trens param
  if (col && col.fase === 'batida') return;
  if (col && col.fase === 'aprox') {
    col.t += dt;
    const tm = col.t - col.espera;                       // antes disso: gerador ligando, trens ainda parados
    if (tm < 0) return;
    if (!col.avisou) { col.avisou = true; avisar('Os trens ficaram sem controle!'); }
    const kR = col.dR > 0 ? limitar((tm - (col.T - col.dR / col.vel)) / (col.dR / col.vel), 0, 1) : 1;   // os dois andam na mesma velocidade;
    const kL = col.dL > 0 ? limitar((tm - (col.T - col.dL / col.vel)) / (col.dL / col.vel), 0, 1) : 1;   // o mais próximo do cruzamento sai depois
    cidade.trem = col.r0 + col.dR * kR; cidade.trem2 = resto(col.l0 + col.dL * kL, ciclo);
    if (tm >= col.T) baterTrens();
    return;
  }
  // operação normal: um trem espera o outro passar pelo cruzamento (nunca se atravessam)
  const C = L2.cruz, A = cidade.anel, Lr = 2 * ((A.u1 - A.u0) + (A.v1 - A.v0)), m = CFG.trenFolga;
  const emR = h => { const a = resto(C.sRing - h + Lr / 2, Lr) - Lr / 2; return a <= m && a >= -4 * 0.82 - m; };
  const emL = p => { const a = C.sLinha - p; return a <= m && a >= -(CFG.trem2Vagoes - 1) * 0.82 - m; };
  const nR = cidade.trem + CFG.trenVel * f * dt, nL = (cidade.trem2 + CFG.trenVel * 1.15 * f * dt) % ciclo;
  const seguraL = emL(nL) && !emL(cidade.trem2) && emR(cidade.trem), seguraR = emR(nR) && !emR(cidade.trem) && emL(cidade.trem2);
  if (!seguraR) cidade.trem = nR;
  if (!seguraL) cidade.trem2 = nL;
}

function iniciarColisao() {
  const A = cidade.anel, L2 = cidade.linha2, C = L2.cruz, Lr = 2 * ((A.u1 - A.u0) + (A.v1 - A.v0));
  const ciclo = L2.comp + CFG.trem2Vagoes * 0.82 + CFG.trem2Pausa, recuo = 0.5;
  const dR = resto(C.sRing - recuo - cidade.trem, Lr), dL = resto(C.sLinha - recuo - cidade.trem2, ciclo);
  cidade.colisao = { fase: 'aprox', t: 0, r0: cidade.trem, l0: cidade.trem2, dR, dL, T: 0, vel: CFG.colVel, espera: 0 };
  estado.flags.colisao = true;
  cidade.colisao.geradores = eff.ENERGIA < 0.3;
  const vel = cidade.colisao.geradores ? CFG.trenVel * CFG.colGeradorFator : CFG.colVel;   // com geradores, os trens andam em velocidade normal
  cidade.colisao.vel = vel;
  cidade.colisao.T = Math.max(CFG.colMinSeg, Math.max(dR, dL) / vel);
  cidade.colisao.espera = cidade.colisao.geradores ? CFG.geradorSeg : 0;
  // sem energia na rede: os geradores de emergência religam os trens
  if (cidade.colisao.geradores) abrirNoticia({ texto: 'Geradores de emergência são acionados para manter a ferrovia em funcionamento.' });
  if (cidade.colisao.geradores) registrar('TRANSPORTE', ['geradores de emergência religaram os trens', 'sem comunicação, ficaram sem controle'], PALETA.alerta);
  else registrar('TRANSPORTE', ['sem comunicação, os trens ficaram sem controle'], PALETA.alerta);
  if (cidade.colisao.geradores) avisar('Os geradores de emergência foram ligados!');
  else { cidade.colisao.avisou = true; avisar('Os trens ficaram sem controle!'); }
}

function baterTrens() {
  const C = cidade.linha2.cruz;
  cidade.colisao.fase = 'batida'; cidade.colisao.tImpacto = estado.tempo;
  somTocar('boomCrash');
  for (let i = 0; i < 46; i++) cidade.fumaca.push({ u: C.u + random(-0.4, 0.4), v: C.v + random(-0.4, 0.4), z: CFG.viaAltura + random(0.2, 0.7), vu: random(-0.06, 0.06), vv: random(-0.06, 0.06), vz: random(0.03, 0.11), idade: 0, vida: random(40, 75), tipo: 'vidro' });
  registrar('ACIDENTE', ['dois trens se chocaram', 'fogo e destroços na ferrovia'], PALETA.alerta);
  avisar('Houve uma colisão de trens!');
  agendarNoticia({ texto: 'Equipes de emergência são enviadas à ferrovia.' }, 2.5);
}

// ---------------------------------------------------------------------------
// AVIÃO: surge do nada (nenhum aviso). Se os voos foram noticiados e Transporte e Comunicações caem,
// um avião sem controle aéreo cai numa área sem construções.
// ---------------------------------------------------------------------------
function iniciarAviao() {
  // só terreno seco e sem construções: lotes vazios (ou, na falta deles, parques). Nada de lagos nem lagoas.
  const vazios = cidade.blocos.filter(b => !b.setor && b.tipo === 'vazio'), parques = cidade.blocos.filter(b => !b.setor && b.tipo === 'parque');
  let livres = vazios.length ? vazios : parques;
  const visiveis = livres.filter(b => !atrasDeBalao(X(b.u + b.w / 2, b.v + b.w / 2), Y(b.u + b.w / 2, b.v + b.w / 2, 0.6), TW * CFG.acidenteRaio));
  if (visiveis.length) livres = visiveis;       // prefere um lote que nenhum balão cubra
  const b = livres.length ? livres[Math.floor(random(livres.length))] : { u: cidade.GU * 0.5, v: cidade.GV * 0.5, w: 2 };
  const alvo = { u: b.u + b.w / 2, v: b.v + b.w / 2 }, ang = random(Math.PI * 2), distancia = 16;
  cidade.aviao = { fase: 'voo', t: 0, alvo, ang, distancia, seg: CFG.aviaoSeg };
  estado.flags.aviao = true;
  if (SOM.canais.somAviao) SOM.canais.somAviao.d.duracao = Math.min(8, CFG.aviaoSeg);
  somTocar('somAviao');
  registrar('AVIÃO', ['sem controle aéreo, um avião perdeu o rumo'], PALETA.alerta);
}

function posAviao() {
  const a = cidade.aviao, k = limitar(a.t / a.seg, 0, 1), falta = (1 - k) * (1 - k * 0.4);
  return { u: a.alvo.u + Math.cos(a.ang) * a.distancia * falta, v: a.alvo.v + Math.sin(a.ang) * a.distancia * falta, z: 0.2 + 9 * (1 - k) * (1 - k) };
}

function atualizarAviao(dt) {
  if (!cidade.aviao && estado.flags.aviaoPendente && !estado.flags.aviao && cidade.colisao && cidade.colisao.fase === 'batida') {
    cidade.colisao.tBatida = (cidade.colisao.tBatida === undefined ? estado.tempo : cidade.colisao.tBatida);
    if (estado.tempo - cidade.colisao.tBatida >= CFG.aviaoAtraso) iniciarAviao();       // acontece depois, não junto com os trens
  }
  const a = cidade.aviao;
  if (!a) return;
  if (a.fase === 'voo') {
    a.t += dt;
    const q = posAviao();
    if (random() < 0.6) emitir(q.u, q.v, q.z, 'fumaca');                           // rastro de fumaça
    if (a.t >= a.seg) {
      a.fase = 'caiu'; a.tCaiu = estado.tempo;
      somTocar('boomCrash');
      agendarNoticia({ texto: 'Equipes de emergência são enviadas a uma área afastada da cidade.' }, 2.5);
      registrar('ACIDENTE', ['o avião caiu numa área sem construções', 'fogo e fumaça no local'], PALETA.alerta);
      avisar('Houve a queda de um avião!');
    }
  } else {
    if (random() < 0.45) emitir(a.alvo.u + random(-0.5, 0.5), a.alvo.v + random(-0.5, 0.5), random(0.1, 0.5), 'fogo');
    if (random() < 0.25) emitir(a.alvo.u + random(-0.4, 0.4), a.alvo.v + random(-0.4, 0.4), random(0.5, 1.0), 'fumaca');
  }
}

function desenharAviao() {
  const a = cidade.aviao;
  if (!a || a.fase !== 'voo') return;
  const q = posAviao(), x = X(q.u, q.v), y = Y(q.u, q.v, q.z), x2 = X(q.u - Math.cos(a.ang) * 0.3, q.v - Math.sin(a.ang) * 0.3), y2 = Y(q.u - Math.cos(a.ang) * 0.3, q.v - Math.sin(a.ang) * 0.3, q.z * 0.97);
  let dx = x2 - x, dy = y2 - y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;      // direção do voo na tela (do avião para frente)
  const T = TW * 0.5;
  fe([0, 0, 0], 60); ellipse(X(q.u, q.v), Y(q.u, q.v, 0), TW * 0.5, TW * 0.25);           // sombra no chão
  const lum = 0.25 + 0.75 * AMB; se([236 * lum, 238 * lum, 244 * lum]); strokeWeight(TW * 0.1); line(x - dx * T * 0.6, y - dy * T * 0.6, x + dx * T * 0.6, y + dy * T * 0.6);   // fuselagem
  strokeWeight(TW * 0.06); line(x - dy * T * 0.7, y + dx * T * 0.7, x + dy * T * 0.7, y - dx * T * 0.7);                       // asas
  strokeWeight(TW * 0.035); line(x - dx * T * 0.6 - dy * T * 0.25, y - dy * T * 0.6 + dx * T * 0.25, x - dx * T * 0.6 + dy * T * 0.25, y - dy * T * 0.6 - dx * T * 0.25);   // cauda
  noStroke();
  if (AMB < 0.6 && frameCount % 40 < 20) { fe([255, 60, 60], 230); ellipse(x - dy * T * 0.7, y + dx * T * 0.7, TW * 0.07); }   // luz de posição piscando no escuro
}

function atualizarOndas() {
  const t = cidade.pos.COMUNICACOES;
  if (frameCount % CFG.ondaIntervalo === 0 && random() < eff.COMUNICACOES) cidade.ondas.push({ r: 0.3 });
  for (let i = cidade.ondas.length - 1; i >= 0; i--) {
    cidade.ondas[i].r += CFG.ondaVel;
    if (cidade.ondas[i].r > CFG.ondaAlcance) cidade.ondas.splice(i, 1);
  }
  return t;
}

// partículas: fumaça/vapor (só enquanto a usina funciona), "dados" (ataque) e fogo (só nuclear)
function emitir(u, v, z, tipo) {
  if (cidade.fumaca.length > CFG.fumacaMax) return;
  const vida = tipo === 'dados' ? random(50, 80) : (tipo === 'fogo' ? random(26, 44) : random(90, 150));
  cidade.fumaca.push({ u: u + random(-0.08, 0.08), v: v + random(-0.08, 0.08), z, vz: tipo === 'fogo' ? 0.02 : (tipo === 'dados' ? 0.014 : 0.006), vu: random(-0.001, 0.002), vv: random(-0.002, 0.001), idade: 0, vida, tipo, ch: random() < 0.5 ? '0' : '1' });
}

function atualizarParticulas() {
  const fontes = {
    NUCLEAR: [[-0.75, -0.7, 1.8], [0.55, -0.8, 1.8]]
  };
  for (const id in fontes) {
    const p = cidade.pos[id];
    for (const f of fontes[id]) {
      if (random() < 0.05 * eff[id] * eff[id]) emitir(p.u + f[0], p.v + f[1], f[2], id === 'NUCLEAR' ? 'vapor' : 'fumaca');
    }
  }
  for (const s of SETORES) {
    const st = estado.setores[s.id], p = cidade.pos[s.id];
    const comFogo = CFG.incendio.includes(s.id);                // só pega fogo/solta fumaça o que faz sentido (ex.: usina de energia)
    const dano = 1 - st.base;                                   // quanto mais danificada, mais fumaça sobe do prédio
    const ax = () => p.u + random(-0.6, 0.6), ay = () => p.v + random(-0.5, 0.5);
    if (st.derrubado) {                                         // fora de serviço: incêndio e fumaça escura
      if (comFogo && random() < 0.12) emitir(ax(), ay(), s.alt * 0.5, 'fogo');
      if (comFogo && random() < 0.2) emitir(ax(), ay(), s.alt * 0.7, 'fumaca');
      continue;
    }
    if (comFogo && dano > 0.3 && random() < 0.16 * dano) emitir(ax(), ay(), s.alt * 0.8, 'fumaca');
    if (comFogo && dano > 0.55 && random() < 0.07 * dano) emitir(ax(), ay(), s.alt * 0.45, 'fogo');
    // só no nuclear, o colapso total pode virar emergência com fogo
    if (s.id === 'NUCLEAR' && st.base < 0.15 && random() < 0.08) emitir(p.u + random(-0.6, 0.6), p.v + random(-0.5, 0.5), s.alt * 0.4, 'fogo');
  }
  if (cidade.colisao && cidade.colisao.fase === 'batida') {          // destroços pegando fogo
    const C = cidade.linha2.cruz, z = CFG.viaAltura + 0.45;
    if (random() < 0.5) emitir(C.u + random(-0.5, 0.5), C.v + random(-0.5, 0.5), z, 'fogo');
    if (random() < 0.25) emitir(C.u + random(-0.4, 0.4), C.v + random(-0.4, 0.4), z + 0.3, 'fumaca');
  }
  for (let i = cidade.fumaca.length - 1; i >= 0; i--) {
    const q = cidade.fumaca[i];
    q.idade++; q.u += q.vu; q.v += q.vv; q.z += q.vz;
    if (q.tipo === 'vidro') { q.vz -= 0.006; if (q.z < 0.02) { q.z = 0.02; q.vz = 0; q.vu *= 0.3; q.vv *= 0.3; } }
    if (q.idade > q.vida) cidade.fumaca.splice(i, 1);
  }
}

function atualizarCidade() {
  const k = limitar(deltaTime / 16.7, 0.2, 3);   // independe da taxa de quadros
  for (const c of cidade.carros) atualizarCarro(c, k);
  atualizarPacientes();
  if (fase === 'jogo') atualizarPovo(k);
  atualizarOndas();
  atualizarParticulas();
}

// ---------------------------------------------------------------------------
// PROJEÇÃO ISOMÉTRICA E PRIMITIVAS
// ---------------------------------------------------------------------------
let TW = 40, OX = 0, OY = 0;     // largura do tile e origem da tela
let barraH = 90, topoH = 54;
let AMB = 0.8;                   // luz ambiente (escala as cores do mundo)

// a maquete é girada em torno do centro do mapa; RC/RS são cos/sin do ângulo
let CU0 = 0, CV0 = 0, RC = 1, RS = 0;
function aplicarRotacao() { const a = CFG.rotacao * Math.PI / 180; RC = Math.cos(a); RS = Math.sin(a); }
function X(u, v) { return OX + TW / 2 * ((RC - RS) * (u - CU0) - (RC + RS) * (v - CV0) + CU0 - CV0); }
function Y(u, v, z) { return OY + TW / 4 * ((RC + RS) * (u - CU0) + (RC - RS) * (v - CV0) + CU0 + CV0) - (z || 0) * TW * 0.5; }
function K(u, v) { return (RC + RS) * (u - CU0) + (RC - RS) * (v - CV0) + CU0 + CV0; }   // profundidade (maior = mais perto)
function inverso(mx, my, z) {   // da tela para o mundo (u, v) numa altura z
  const A = (mx - OX) / (TW / 2) - (CU0 - CV0), S = (my - OY + (z || 0) * TW * 0.5) / (TW / 4) - (CU0 + CV0);
  const a = RC - RS, b = RC + RS, D = a * a + b * b;
  return { u: CU0 + (A * a + S * b) / D, v: CV0 + (S * a - A * b) / D };
}

let _cf = 'rgb(0,0,0)';   // última cor de preenchimento (usada pelos polígonos rápidos)
function pintar(r, g, b, a) {
  _cf = a >= 255 ? 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')' : 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + (a / 255).toFixed(3) + ')';
  fill(r, g, b, a);
}
let tingir = false;       // liga enquanto se desenha uma infraestrutura fora de serviço: tudo vira vermelho
function fa(c, k, a) {   // preenche com a cor do mundo, escurecida pela luz ambiente
  let m = AMB * (k === undefined ? 1 : k), r = c[0], g = c[1], b = c[2];
  if (tingir) {
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    r = l * 0.75 + 95; g = l * 0.16; b = l * 0.16;
    m = Math.max(m, 0.55 * (k === undefined ? 1 : k));
  }
  pintar(Math.min(255, r * m), Math.min(255, g * m), Math.min(255, b * m), a === undefined ? 255 : a);
}
function misturar(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
// pulso vermelho dos objetos ligados a uma infraestrutura afetada (0 = normal)
function pulsoRel(id) {
  const d = 1 - eff[id];
  if (d < 0.12) return 0;
  return limitar((d - 0.1) * 2.2, 0, 1) * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(frameCount * 0.14)));
}
let INST = 0;   // instabilidade elétrica: luzes que ainda estão ligadas piscam (gerador falhando)
function fe(c, a) { pintar(c[0], c[1], c[2], a === undefined ? 255 : a); }     // emissiva (não escurece)
function se(c, a) { stroke(c[0], c[1], c[2], a === undefined ? 255 : a); }

function poli(p) {        // direto no canvas: muito mais rápido que beginShape do p5
  const c = drawingContext;
  c.fillStyle = _cf;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fill();
}
function quadUV(u0, v0, u1, v1, z) {
  poli([X(u0, v0), Y(u0, v0, z), X(u1, v0), Y(u1, v0, z), X(u1, v1), Y(u1, v1, z), X(u0, v1), Y(u0, v1, z)]);
}
function elipseChao(u, v, r, z) { ellipse(X(u, v), Y(u, v, z), r * 1.414 * TW, r * 1.414 * TW / 2); }

function caixa(u, v, du, dv, h, z0, cor, kTopo, kEsq, kDir) {
  const z1 = z0 + h, u1 = u + du, v1 = v + dv;
  fa(cor, kEsq || 0.9);
  poli([X(u, v1), Y(u, v1, z0), X(u1, v1), Y(u1, v1, z0), X(u1, v1), Y(u1, v1, z1), X(u, v1), Y(u, v1, z1)]);
  fa(cor, kDir || 0.68);
  poli([X(u1, v), Y(u1, v, z0), X(u1, v1), Y(u1, v1, z0), X(u1, v1), Y(u1, v1, z1), X(u1, v), Y(u1, v, z1)]);
  fa(cor, kTopo || 1.12);
  quadUV(u, v, u1, v1, z1);
}

function telhado(u, v, du, dv, z, rh, cor) {
  const u1 = u + du, v1 = v + dv, ax = X(u + du / 2, v + dv / 2), ay = Y(u + du / 2, v + dv / 2, z + rh);
  fa(cor, 0.95);
  poli([X(u, v1), Y(u, v1, z), X(u1, v1), Y(u1, v1, z), ax, ay]);
  fa(cor, 0.66);
  poli([X(u1, v), Y(u1, v, z), X(u1, v1), Y(u1, v1, z), ax, ay]);
}

function cilindro(u, v, r, h, z0, cor, rTopo, semBase) {
  const rt = rTopo || r;
  const xb = X(u, v), yb = Y(u, v, z0), yt = Y(u, v, z0 + h);
  const rx = r * TW * 0.707, ry = r * TW * 0.354, rxt = rt * TW * 0.707, ryt = rt * TW * 0.354;
  fa(cor, 0.78);
  if (!semBase) ellipse(xb, yb, rx * 2, ry * 2);
  poli([xb - rx, yb, xb + rx, yb, xb + rxt, yt, xb - rxt, yt]);
  fa(cor, 0.6);
  poli([xb, yb + ry, xb + rx, yb, xb + rxt, yt, xb, yt + ryt]);
  fa(cor, 1.12);
  ellipse(xb, yt, rxt * 2, ryt * 2);
}

// janelas em fita (um andar inteiro): apagam de cima para baixo conforme a saúde cai, sem piscar
function fitas(face, a, b, larg, h, z0, andares, seed, e) {
  for (let j = 0; j < andares; j++) {
    const t0 = z0 + h * (j + 0.2) / andares, t1 = z0 + h * (j + 0.7) / andares;
    const ligado = e > (andares - 1 - j) / andares * 0.9 + hash(seed, j) * 0.1 && !(INST > 0 && noise(seed * 3 + j * 7, frameCount * CFG.piscaVel) < INST * CFG.piscaForca);
    if (ligado) fe(PALETA.janela, 225); else fa(PALETA.janelaOff, 1, 255);
    if (face === 'v') poli([X(a + larg * 0.06, b), Y(a + larg * 0.06, b, t0), X(a + larg * 0.94, b), Y(a + larg * 0.94, b, t0), X(a + larg * 0.94, b), Y(a + larg * 0.94, b, t1), X(a + larg * 0.06, b), Y(a + larg * 0.06, b, t1)]);
    else poli([X(a, b + larg * 0.06), Y(a, b + larg * 0.06, t0), X(a, b + larg * 0.94), Y(a, b + larg * 0.94, t0), X(a, b + larg * 0.94), Y(a, b + larg * 0.94, t1), X(a, b + larg * 0.06), Y(a, b + larg * 0.06, t1)]);
  }
}

function janelaLigada(e, lim, id) {
  const d = e - lim;
  if (d <= 0) return false;
  if (INST > 0 && noise(id * 3.1 + 7, frameCount * CFG.piscaVel) < INST * CFG.piscaForca) return false;   // pisca como num gerador instável
  return d > 0.05 || noise(id * 3.1, frameCount * CFG.piscaVel * 0.375) > 0.4;
}

// janelas numa face: 'v' = face voltada para +v (esquerda); 'u' = face +u (direita)
function janelas(face, a, b, larg, h, z0, cols, rows, seed, e) {
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const s0 = (i + 0.22) / cols, s1 = (i + 0.78) / cols, t0 = z0 + h * (j + 0.25) / rows, t1 = z0 + h * (j + 0.75) / rows;
      const lim = hash(seed + i * 7.1, j * 3.3 + 1);
      if (janelaLigada(e, lim, i + j * cols + seed)) fe(PALETA.janela, 235); else fa(PALETA.janelaOff, 1, 255);
      if (face === 'v') poli([X(a + larg * s0, b), Y(a + larg * s0, b, t0), X(a + larg * s1, b), Y(a + larg * s1, b, t0), X(a + larg * s1, b), Y(a + larg * s1, b, t1), X(a + larg * s0, b), Y(a + larg * s0, b, t1)]);
      else poli([X(a, b + larg * s0), Y(a, b + larg * s0, t0), X(a, b + larg * s1), Y(a, b + larg * s1, t0), X(a, b + larg * s1), Y(a, b + larg * s1, t1), X(a, b + larg * s0), Y(a, b + larg * s0, t1)]);
    }
  }
}

// ---------------------------------------------------------------------------
// DESENHO DOS PRÉDIOS (um por infraestrutura)
// ---------------------------------------------------------------------------
// torre de transmissão em treliça (como as de Furnas)
function torreTransmissao(u, v, e) {
  const h = 2.3;
  se([196, 202, 216], 255 * AMB); strokeWeight(Math.max(1, TW * 0.035));
  for (const o of [[-0.28, -0.28], [0.28, -0.28], [0.28, 0.28], [-0.28, 0.28]]) line(X(u + o[0], v + o[1]), Y(u + o[0], v + o[1], 0), X(u, v), Y(u, v, h));
  strokeWeight(Math.max(1, TW * 0.025));
  for (const zz of [1.65, 2.05]) line(X(u - 0.7, v + 0.7), Y(u - 0.7, v + 0.7, zz), X(u + 0.7, v - 0.7), Y(u + 0.7, v - 0.7, zz));
  noStroke();
}

// ponto sobre o circuito retangular do trem (u0,v0)-(u1,v1); h = anda ao longo de u
function pontoAnel(s, A) {
  const W = A.u1 - A.u0, H = A.v1 - A.v0, L = 2 * (W + H);
  s = ((s % L) + L) % L;
  if (s < W) return { u: A.u0 + s, v: A.v0, h: true };
  s -= W;
  if (s < H) return { u: A.u1, v: A.v0 + s, h: false };
  s -= H;
  if (s < W) return { u: A.u1 - s, v: A.v1, h: true };
  s -= W;
  return { u: A.u0, v: A.v1 - s, h: false };
}

function carroTrem(p, i, e, corCab) {
  const du = p.h ? 0.72 : 0.38, dv = p.h ? 0.38 : 0.72, z0 = CFG.viaAltura + 0.13;
  caixa(p.u - du / 2, p.v - dv / 2, du, dv, 0.42, z0, i === 0 ? (corCab || [215, 75, 70]) : [236, 238, 244]);
  if (p.h) janelas('v', p.u - du / 2, p.v + dv / 2, du, 0.3, z0 + 0.1, 3, 1, 20 + i, e);
  else janelas('u', p.u + du / 2, p.v - dv / 2, dv, 0.3, z0 + 0.1, 3, 1, 30 + i, e);
}

// viaduto elevado sobre as ruas: pilares no canteiro central e tabuleiro com trilhos
function construirViaduto(A) {
  const peças = [], z = CFG.viaAltura;
  const lado = (u, v, du, dv) => {
    const comp = du > 0 ? du : dv;
    for (let t = 0; t < comp - 0.001; t += 1) {
      const len = Math.min(1, comp - t);
      const pu = du > 0 ? u + t : u, pv = dv > 0 ? v + t : v;
      const w = du > 0 ? len : 0.5, d = du > 0 ? 0.5 : len;
      const cu = du > 0 ? pu : pu - 0.25, cv = du > 0 ? pv - 0.25 : pv;
      peças.push({
        k: K(cu + w / 2, cv + d / 2) + 0.05,
        f: () => {
          caixa(cu, cv, w, d, 0.13, z, [176, 180, 192]);
          if (Math.round(t) % 3 === 0) cilindro(cu + w / 2, cv + d / 2, 0.1, z, 0, [150, 154, 168]);
          se([84, 90, 106], 255 * AMB); strokeWeight(Math.max(1, TW * 0.025));
          if (du > 0) for (const o of [0.15, 0.35]) line(X(cu, cv + o), Y(cu, cv + o, z + 0.14), X(cu + w, cv + o), Y(cu + w, cv + o, z + 0.14));
          else for (const o of [0.15, 0.35]) line(X(cu + o, cv), Y(cu + o, cv, z + 0.14), X(cu + o, cv + d), Y(cu + o, cv + d, z + 0.14));
          noStroke();
        }
      });
    }
  };
  lado(A.u0, A.v0, A.u1 - A.u0, 0);
  lado(A.u0, A.v1, A.u1 - A.u0, 0);
  lado(A.u0, A.v0, 0, A.v1 - A.v0);
  lado(A.u1, A.v0, 0, A.v1 - A.v0);
  if (A.linha) { if (A.linha.eixo === 'h') lado(0, A.linha.pos, A.linha.comp, 0); else lado(A.linha.pos, 0, 0, A.linha.comp); }   // segunda linha, reta
  return peças;
}

// circuito do trem: um quadrado de 4 quarteirões (2 x 2) em posição aleatória
function escolherCircuito() {
  const xa = Math.floor(random(CFG.colunas - CFG.trilhoLado + 1)), ya = Math.floor(random(CFG.linhas - CFG.trilhoLado + 1));
  return { xa, xb: xa + CFG.trilhoLado, ya, yb: ya + CFG.trilhoLado };       // 2 x 2 = 4 quarteirões
}

// retângulos verticais: face voltada para +v (retV, a = faixa em u) e face +u (retU, b = faixa em v)
function retV(a0, a1, b, z0, z1) { poli([X(a0, b), Y(a0, b, z0), X(a1, b), Y(a1, b, z0), X(a1, b), Y(a1, b, z1), X(a0, b), Y(a0, b, z1)]); }
function retU(a, b0, b1, z0, z1) { poli([X(a, b0), Y(a, b0, z0), X(a, b1), Y(a, b1, z0), X(a, b1), Y(a, b1, z1), X(a, b0), Y(a, b0, z1)]); }
// cúpula: meia esfera sobre uma base circular (lado direito mais escuro)
function cupula(u, v, r, z, hz, cor) {
  const xb = X(u, v), yb = Y(u, v, z), rx = r * TW * 0.707, hp = hz * TW * 0.5, n = 8;
  for (let lado = 0; lado < 2; lado++) {
    fa(cor, lado ? 0.66 : 1.0);
    const q = [xb, yb];
    for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * (lado ? 1 - i / n : 1 + i / n); q.push(xb + rx * Math.cos(a), yb - hp * Math.sin(a)); }
    poli(q);
  }
}

const PREDIOS = {
  ENERGIA(cu, cv, e) {
    // subestação limpa: pátio cercado, galpão com telhado em serra, casa de controle, 3 transformadores em fila e UMA torre de alta tensão
    fa([112, 116, 126], 1);
    quadUV(cu - 1.42, cv - 1.42, cu + 1.42, cv + 1.42, 0.012);
    const cerca = (a, b) => line(X(cu + a[0], cv + a[1]), Y(cu + a[0], cv + a[1], 0.3), X(cu + b[0], cv + b[1]), Y(cu + b[0], cv + b[1], 0.3));
    se([176, 182, 196], 200 * AMB); strokeWeight(Math.max(1, TW * 0.02));
    cerca([-1.42, -1.42], [1.42, -1.42]); cerca([-1.42, -1.42], [-1.42, 1.42]);
    noStroke();
    caixa(cu - 1.3, cv - 1.3, 1.6, 0.85, 0.8, 0, [138, 144, 156]);                  // galpão de máquinas
    for (let i = 0; i < 3; i++) telhado(cu - 1.3 + i * 1.6 / 3, cv - 1.3, 1.6 / 3, 0.85, 0.8, 0.26, [88, 96, 112]);
    caixa(cu + 0.7, cv - 1.25, 0.6, 0.6, 0.55, 0, [200, 200, 206]);                  // casa de controle
    janelas('v', cu + 0.7, cv - 0.65, 0.6, 0.55, 0.05, 2, 1, 14, e);
    torreTransmissao(cu + 1.1, cv + 0.15, e);                                       // a única torre
    if (e > 0.1) {
      se(PALETA.janela, 130 * e); strokeWeight(Math.max(1, TW * 0.02));
      line(X(cu + 1.1, cv + 0.15), Y(cu + 1.1, cv + 0.15, 2.3), X(cu + 1.0, cv - 0.65), Y(cu + 1.0, cv - 0.65, 0.55));
      line(X(cu + 1.1, cv + 0.15), Y(cu + 1.1, cv + 0.15, 2.3), X(cu + 0.2, cv - 0.5), Y(cu + 0.2, cv - 0.5, 0.8));
      noStroke();
    }
    for (let i = 0; i < 3; i++) {                                                   // transformadores
      const u = cu - 1.25 + i * 0.85, v = cv + 0.65;
      caixa(u, v, 0.6, 0.5, 0.5, 0, [82, 98, 118]);
      for (let k = 0; k < 3; k++) cilindro(u + 0.12 + k * 0.18, v + 0.25, 0.04, 0.28, 0.5, [236, 236, 240]);
      if (e > 0.2 && Math.floor(frameCount / (30 * CFG.piscaLento) + i) % 3 !== 0) { fe(PALETA.bom, 255); circle(X(u + 0.3, v + 0.5), Y(u + 0.3, v + 0.5, 0.2), TW * 0.06); }
    }
  },
  NUCLEAR(cu, cv, e) {
    for (const t of [[-0.75, -0.7], [0.55, -0.8]]) {
      cilindro(cu + t[0], cv + t[1], 0.62, 0.9, 0, [208, 210, 216], 0.42);
      cilindro(cu + t[0], cv + t[1], 0.42, 0.9, 0.9, [208, 210, 216], 0.52, true);
    }
    caixa(cu - 0.9, cv + 0.15, 1.5, 1.1, 0.7, 0, [190, 196, 206]);
    janelas('v', cu - 0.9, cv + 1.25, 1.5, 0.7, 0, 4, 1, 3, e);
    cilindro(cu + 0.85, cv + 0.7, 0.5, 0.55, 0, [200, 205, 216]);
    cilindro(cu + 0.85, cv + 0.7, 0.5, 0.3, 0.55, [200, 205, 216], 0.14, true);
  },
  AGUA(cu, cv, e) {
    // estação de tratamento: casa de controle, decantadores redondos e tanques de filtragem
    const nivel = 0.1 + 0.09 * e;
    caixa(cu - 1.3, cv - 1.3, 1.5, 0.9, 0.7, 0, [186, 198, 216]);
    janelas('v', cu - 1.3, cv - 0.4, 1.5, 0.7, 0, 4, 1, 11, e);
    telhado(cu - 1.3, cv - 1.3, 1.5, 0.9, 0.7, 0.25, [96, 128, 190]);
    const redondo = (u, v) => {
      cilindro(u, v, 0.55, 0.22, 0, [198, 202, 210]);
      fa(PALETA.agua, 0.55 + 0.7 * e, 240); elipseChao(u, v, 0.46, nivel + 0.04);
      if (e > 0.05) {                                  // braço raspador do decantador
        const a = frameCount * 0.02 * e;
        se([235, 240, 250], 230 * AMB); strokeWeight(Math.max(1, TW * 0.03));
        line(X(u, v), Y(u, v, nivel + 0.06), X(u + Math.cos(a) * 0.42, v + Math.sin(a) * 0.42), Y(u + Math.cos(a) * 0.42, v + Math.sin(a) * 0.42, nivel + 0.06));
        noStroke();
      }
    };
    redondo(cu + 0.7, cv - 0.7);
    for (let i = 0; i < 3; i++) {                      // tanques retangulares de filtragem
      caixa(cu - 1.3 + i * 0.62, cv + 0.2, 0.52, 1.05, 0.17, 0, [198, 202, 210]);
      fa(PALETA.agua, 0.55 + 0.7 * e, 240);
      quadUV(cu - 1.3 + i * 0.62 + 0.06, cv + 0.26, cu - 1.3 + i * 0.62 + 0.46, cv + 1.19, nivel + 0.05);
    }
    redondo(cu + 0.75, cv + 0.5);
    se([150, 160, 182], 255 * AMB); strokeWeight(Math.max(1.5, TW * 0.06));   // tubulação
    line(X(cu + 0.7, cv - 0.15), Y(cu + 0.7, cv - 0.15, 0.1), X(cu + 0.75, cv + 0.0), Y(cu + 0.75, cv + 0.0, 0.1));
    line(X(cu + 0.2, cv + 0.75), Y(cu + 0.2, cv + 0.75, 0.1), X(cu + 0.28, cv + 0.6), Y(cu + 0.28, cv + 0.6, 0.1));
    noStroke();
  },
  COMUNICACOES(cu, cv, e) {
    caixa(cu + 0.7, cv + 0.7, 0.7, 0.6, 0.4, 0, [180, 186, 200]);
    const topo = [cu, cv, 3.4];
    se([200, 205, 220], 255 * AMB);
    strokeWeight(Math.max(1, TW * 0.035));
    for (const o of [[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]]) line(X(cu + o[0], cv + o[1]), Y(cu + o[0], cv + o[1], 0), X(topo[0], topo[1]), Y(topo[0], topo[1], topo[2]));
    strokeWeight(Math.max(1, TW * 0.02));
    for (const zz of [0.8, 1.6, 2.4]) {
      const k = 1 - zz / 3.4, a = 0.55 * k;
      beginShape(); noFill();
      vertex(X(cu - a, cv - a), Y(cu - a, cv - a, zz)); vertex(X(cu + a, cv - a), Y(cu + a, cv - a, zz));
      vertex(X(cu + a, cv + a), Y(cu + a, cv + a, zz)); vertex(X(cu - a, cv + a), Y(cu - a, cv + a, zz));
      endShape(CLOSE);
    }
    noStroke();
    if (e > 0.2 && frameCount % (60 * CFG.piscaLento) < 30 * CFG.piscaLento) { fe(PALETA.alerta, 255); circle(X(cu, cv), Y(cu, cv, 3.45), TW * 0.14); fe(PALETA.alerta, 60); circle(X(cu, cv), Y(cu, cv, 3.45), TW * 0.4); }
  },
  SAUDE(cu, cv, e) {
    caixa(cu - 1.3, cv - 0.8, 2.6, 1.3, 1.0, 0, [242, 242, 248]);
    janelas('v', cu - 1.3, cv + 0.5, 2.6, 1.0, 0, 6, 2, 4, e);
    janelas('u', cu + 1.3, cv - 0.8, 1.3, 1.0, 0, 3, 2, 5, e);
    caixa(cu - 1.3, cv + 0.5, 1.1, 0.7, 0.6, 0, [232, 236, 244]);
    fe(PALETA.alerta, 255 * Math.max(AMB, 0.6));
    quadUV(cu - 0.5, cv - 0.3, cu + 0.5, cv - 0.1, 1.003);
    quadUV(cu - 0.1, cv - 0.65, cu + 0.1, cv + 0.25, 1.004);
    if (cidade.filaTotal > CFG.capacidade * Math.max(eff.SAUDE, 0.2) && frameCount % (24 * CFG.piscaLento) < 12 * CFG.piscaLento) { fe(PALETA.alerta, 255); circle(X(cu + 1.0, cv + 0.7), Y(cu + 1.0, cv + 0.7, 0.75), TW * 0.16); }
    else if (cidade.filaTotal > 0 && frameCount % (24 * CFG.piscaLento) >= 12 * CFG.piscaLento) { fe([90, 150, 255], 255); circle(X(cu + 1.0, cv + 0.7), Y(cu + 1.0, cv + 0.7, 0.75), TW * 0.12); }
  },
  TRANSPORTE(cu, cv, e) {
    // estação de metrô e pátio ferroviário
    fa([120, 124, 134], 1);
    quadUV(cu - 1.35, cv - 1.35, cu + 1.35, cv + 1.35, 0.012);
    se([96, 102, 118], 255 * AMB); strokeWeight(Math.max(1, TW * 0.035));          // pátio de manobras
    for (const dv of [0.45, 0.8, 1.15]) for (const o of [-0.08, 0.08]) line(X(cu - 1.35, cv + dv + o), Y(cu - 1.35, cv + dv + o, 0.02), X(cu + 1.35, cv + dv + o), Y(cu + 1.35, cv + dv + o, 0.02));
    se([70, 62, 56], 200 * AMB); strokeWeight(Math.max(1, TW * 0.05));
    for (let t = -1.3; t <= 1.3; t += 0.3) line(X(cu + t, cv + 0.32), Y(cu + t, cv + 0.32, 0.015), X(cu + t, cv + 1.28), Y(cu + t, cv + 1.28, 0.015));
    noStroke();
    caixa(cu - 1.3, cv - 1.3, 2.6, 1.0, 0.85, 0, [176, 182, 198]);                  // saguão
    janelas('v', cu - 1.3, cv - 0.3, 2.6, 0.85, 0, 6, 1, 6, e);
    janelas('u', cu + 1.3, cv - 1.3, 1.0, 0.85, 0, 3, 1, 7, e);
    caixa(cu - 1.4, cv - 1.4, 2.8, 1.2, 0.07, 0.85, [150, 160, 186]);               // cobertura
    fe(PALETA.escudo, 255); circle(X(cu + 1.3, cv - 0.3), Y(cu + 1.3, cv - 0.3, 0.55), TW * 0.4);
    fe(PALETA.painel, 255); textAlign(CENTER, CENTER); textSize(Math.max(8, TW * 0.26)); text('M', X(cu + 1.3, cv - 0.3), Y(cu + 1.3, cv - 0.3, 0.55));
  },
  FINANCAS(cu, cv, e) {
    // sede do Banco Central em Brasília: base larga, lâmina alta de vidro escuro, coroa técnica
    caixa(cu - 1.3, cv - 1.0, 2.6, 2.0, 0.45, 0, [196, 200, 210]);
    fitas('v', cu - 1.3, cv + 1.0, 2.6, 0.3, 0.08, 1, 5, e);
    caixa(cu - 0.95, cv - 0.4, 1.9, 0.8, 2.9, 0.45, [78, 92, 112]);
    fitas('v', cu - 0.95, cv + 0.4, 1.9, 2.6, 0.62, 9, 7, e);
    fitas('u', cu + 0.95, cv - 0.4, 0.8, 2.6, 0.62, 9, 8, e);
    caixa(cu - 0.6, cv - 0.2, 1.2, 0.4, 0.22, 3.35, [150, 158, 172]);
    se([210, 215, 230], 255 * AMB); strokeWeight(Math.max(1, TW * 0.025));
    line(X(cu, cv), Y(cu, cv, 3.57), X(cu, cv), Y(cu, cv, 3.9));
    noStroke();
  },
  GOVERNO(cu, cv, e) {
    // Congresso Nacional: laje baixa, duas torres gêmeas de escritórios ligadas por passarelas,
    // a cúpula do Senado (virada para baixo) e a tigela da Câmara (virada para cima), espelho d'água na frente
    const branco = [244, 244, 248];
    fa([90, 150, 100], 1); quadUV(cu - 1.4, cv - 1.4, cu + 1.4, cv + 1.4, 0.012);   // gramado
    fa(PALETA.agua, 1, 235); quadUV(cu - 0.95, cv + 0.82, cu + 0.95, cv + 1.3, 0.02);   // espelho d'água
    caixa(cu - 1.35, cv - 0.6, 2.7, 1.25, 0.22, 0, [226, 224, 216]);                  // laje
    [-0.5, 0.12].forEach((du, i) => {                                               // torres gêmeas
      caixa(cu + du, cv - 0.85, 0.38, 0.85, 2.5, 0.22, [232, 234, 240]);
      fitas('v', cu + du, cv, 0.38, 2.3, 0.4, 9, 20 + i, e);
      fitas('u', cu + du + 0.38, cv - 0.85, 0.85, 2.3, 0.4, 9, 30 + i, e);
    });
    for (const z of [1.5, 2.1]) caixa(cu - 0.12, cv - 0.55, 0.24, 0.3, 0.14, z, [210, 214, 222]);   // passarelas
    cilindro(cu - 0.72, cv + 0.12, 0.48, 0.1, 0.22, branco);                        // Senado: cúpula
    cupula(cu - 0.72, cv + 0.12, 0.46, 0.32, 0.62, branco);
    cilindro(cu + 0.72, cv + 0.12, 0.3, 0.3, 0.22, branco, 0.52);                   // Câmara: tigela
    fa([54, 60, 76], 1); elipseChao(cu + 0.72, cv + 0.12, 0.43, 0.525);
    if (e > 0.2 && frameCount % (50 * CFG.piscaLento) < 25 * CFG.piscaLento) for (const du of [-0.31, 0.31]) { fe(PALETA.alerta, 255); circle(X(cu + du, cv - 0.42), Y(cu + du, cv - 0.42, 2.8), TW * 0.07); }
    cilindro(cu + 1.15, cv + 1.05, 0.025, 1.0, 0, [210, 212, 220]);                 // mastro e bandeira
    fa([80, 180, 110], 1);
    const w = Math.sin(frameCount * 0.1) * TW * 0.03;
    poli([X(cu + 1.15, cv + 1.05), Y(cu + 1.15, cv + 1.05, 1.0), X(cu + 1.15, cv + 1.05) + TW * 0.26, Y(cu + 1.15, cv + 1.05, 1.0) + w, X(cu + 1.15, cv + 1.05), Y(cu + 1.15, cv + 1.05, 0.82)]);
  },
  DEFESA(cu, cv, e) {
    // base militar: muro, hangar camuflado, alojamentos, heliponto, blindados, lançador de mísseis,
    // torre de controle, tanques de combustível, sacos de areia e torres de vigia
    fa([88, 100, 80], 1);
    quadUV(cu - 1.42, cv - 1.42, cu + 1.42, cv + 1.42, 0.012);
    caixa(cu - 1.42, cv - 1.42, 2.84, 0.1, 0.3, 0, [126, 130, 122]);               // muros dos fundos
    caixa(cu - 1.42, cv - 1.32, 0.1, 2.74, 0.3, 0, [126, 130, 122]);
    fa([72, 76, 86], 1); elipseChao(cu + 0.65, cv + 0.7, 0.45, 0.02);                // heliponto
    se([236, 236, 242], 230 * AMB); strokeWeight(Math.max(1.5, TW * 0.035));
    const hu = cu + 0.65, hv = cv + 0.7;
    line(X(hu - 0.14, hv - 0.2), Y(hu - 0.14, hv - 0.2, 0.025), X(hu - 0.14, hv + 0.2), Y(hu - 0.14, hv + 0.2, 0.025));
    line(X(hu + 0.14, hv - 0.2), Y(hu + 0.14, hv - 0.2, 0.025), X(hu + 0.14, hv + 0.2), Y(hu + 0.14, hv + 0.2, 0.025));
    line(X(hu - 0.14, hv), Y(hu - 0.14, hv, 0.025), X(hu + 0.14, hv), Y(hu + 0.14, hv, 0.025));
    noStroke();
    caixa(cu - 1.2, cv - 1.15, 1.5, 0.95, 0.55, 0, [98, 110, 88]);                  // hangar
    telhado(cu - 1.25, cv - 1.2, 1.6, 1.05, 0.55, 0.3, [66, 76, 60]);
    fa([46, 52, 44], 1); retV(cu - 0.85, cu - 0.1, cv - 0.2, 0, 0.42);
    fa([120, 110, 76], 1);                                                         // manchas de camuflagem
    poli([X(cu + 0.3, cv - 0.9), Y(cu + 0.3, cv - 0.9, 0.35), X(cu + 0.3, cv - 0.5), Y(cu + 0.3, cv - 0.5, 0.45), X(cu + 0.3, cv - 0.4), Y(cu + 0.3, cv - 0.4, 0.2), X(cu + 0.3, cv - 0.8), Y(cu + 0.3, cv - 0.8, 0.1)]);
    for (const t of [[0.4, -1.1], [0.4, -0.6]]) {                                   // blindados
      caixa(cu + t[0], cv + t[1], 0.5, 0.3, 0.12, 0, [68, 80, 60]);
      cilindro(cu + t[0] + 0.25, cv + t[1] + 0.15, 0.1, 0.08, 0.12, [76, 88, 66]);
      se([60, 70, 54], 255 * AMB); strokeWeight(Math.max(1.5, TW * 0.035));
      line(X(cu + t[0] + 0.25, cv + t[1] + 0.15), Y(cu + t[0] + 0.25, cv + t[1] + 0.15, 0.24), X(cu + t[0] + 0.62, cv + t[1] + 0.15), Y(cu + t[0] + 0.62, cv + t[1] + 0.15, 0.24));
      noStroke();
    }
    caixa(cu + 1.05, cv - 1.2, 0.28, 0.28, 0.95, 0, [120, 124, 114]);               // torre de controle
    caixa(cu + 0.97, cv - 1.28, 0.44, 0.44, 0.22, 0.95, [104, 112, 100]);
    fa([96, 156, 176], 1); retV(cu + 1.01, cu + 1.37, cv - 0.84, 1.0, 1.12);
    if (e > 0.2 && frameCount % (50 * CFG.piscaLento) < 25 * CFG.piscaLento) { fe(PALETA.alerta, 255); circle(X(cu + 1.19, cv - 1.06), Y(cu + 1.19, cv - 1.06, 1.3), TW * 0.09); }
    caixa(cu + 0.98, cv - 0.4, 0.42, 0.75, 0.12, 0, [96, 106, 84]);                 // lançador de mísseis
    for (const uu of [1.08, 1.3]) {
      se([188, 196, 176], 255 * AMB); strokeWeight(Math.max(3, TW * 0.1));
      line(X(cu + uu, cv - 0.3), Y(cu + uu, cv - 0.3, 0.2), X(cu + uu, cv + 0.25), Y(cu + uu, cv + 0.25, 0.8));
      noStroke();
      fe([240, 240, 244], 255); circle(X(cu + uu, cv + 0.25), Y(cu + uu, cv + 0.25, 0.82), TW * 0.075);
      fe([226, 70, 56], 255); circle(X(cu + uu, cv + 0.25), Y(cu + uu, cv + 0.25, 0.82), TW * 0.04);
    }
    caixa(cu - 1.2, cv + 0.15, 1.1, 0.5, 0.4, 0, [150, 140, 106]);                  // alojamentos
    janelas('v', cu - 1.2, cv + 0.65, 1.1, 0.4, 0.02, 4, 1, 10, e);
    caixa(cu - 1.2, cv + 0.9, 1.1, 0.4, 0.35, 0, [150, 140, 106]);
    janelas('v', cu - 1.2, cv + 1.3, 1.1, 0.35, 0.02, 4, 1, 12, e);
    for (const t of [0.4, 0.95]) cilindro(cu + t, cv + 1.25, 0.2, 0.32, 0, [190, 76, 62]);   // tanques de combustível
    caixa(cu - 1.1, cv + 1.34, 0.8, 0.09, 0.1, 0, [182, 166, 124]);                 // sacos de areia
    for (const t of [[-1.4, 1.2], [1.2, 1.2]]) {                                    // torres de vigia
      caixa(cu + t[0], cv + t[1], 0.22, 0.22, 0.8, 0, [120, 124, 114]);
      caixa(cu + t[0] - 0.05, cv + t[1] - 0.05, 0.32, 0.32, 0.1, 0.8, [78, 88, 70]);
    }
    cilindro(cu - 0.15, cv + 1.3, 0.025, 1.0, 0, [210, 212, 220]);                  // mastro da bandeira
    fa([190, 60, 50], 1);
    const w = Math.sin(frameCount * 0.1) * TW * 0.03;
    poli([X(cu - 0.15, cv + 1.3), Y(cu - 0.15, cv + 1.3, 1.0), X(cu - 0.15, cv + 1.3) + TW * 0.24, Y(cu - 0.15, cv + 1.3, 1.0) + w, X(cu - 0.15, cv + 1.3), Y(cu - 0.15, cv + 1.3, 0.82)]);
  }
};

function desenharSetor(s) {
  const p = cidade.pos[s.id], st = estado.setores[s.id], e = eff[s.id];
  push();
  if (st.tremor > 0) translate(Math.sin(frameCount * 2.3) * st.tremor * TW * 0.06, 0);
  tingir = st.derrubado;
  fa(PALETA.patio, 1);   // pátio
  quadUV(p.u - CFG.predioMeio - 0.1, p.v - CFG.predioMeio - 0.1, p.u + CFG.predioMeio + 0.1, p.v + CFG.predioMeio + 0.1, 0.005);
  PREDIOS[s.id](p.u, p.v, e);
  tingir = false;
  if (st.protecao > 0) {   // equipe de plantão: a base do prédio pulsa em azul
    const k = 0.5 + 0.5 * Math.sin(estado.tempo * 4.2), r = CFG.predioMeio + 0.1;
    fe(PALETA.escudo, 55 + 85 * k);
    quadUV(p.u - r, p.v - r, p.u + r, p.v + r, 0.02);
    se(PALETA.escudo, 150 + 100 * k); noFill(); strokeWeight(Math.max(2, TW * 0.06));
    const a = [[-r, -r], [r, -r], [r, r], [-r, r]];
    beginShape(); for (const q of a) vertex(X(p.u + q[0], p.v + q[1]), Y(p.u + q[0], p.v + q[1], 0.03)); endShape(CLOSE);
    noStroke();
  }
  if (st.derrubado) {
    se(PALETA.alerta, 230); strokeWeight(Math.max(2, TW * 0.08));
    const cx = X(p.u, p.v), cy = Y(p.u, p.v, s.alt * 0.45), r = TW * 0.35;
    line(cx - r, cy - r, cx + r, cy + r); line(cx - r, cy + r, cx + r, cy - r);
    noStroke();
  }
  pop();
}

// ANEXOS: a segunda célula de algumas instalações. m = meia-largura útil
const ANEXOS = {
  ENERGIA(cu, cv, m, e) {              // usina solar
    const n = 3, pw = (2 * m - 0.3) / n - 0.18;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = cu - m + 0.15 + i * (pw + 0.18), v = cv - m + 0.2 + j * (2 * m - 0.4) / n;
      caixa(u, v, pw, 0.42, 0.05, 0.2, [44, 74, 142], 1.35);
      caixa(u + pw / 2 - 0.03, v + 0.18, 0.06, 0.06, 0.2, 0, [150, 156, 170]);
    }
  },
  NUCLEAR(cu, cv, m, e) {              // lagoa de resfriamento e tanques
    fa([76, 150, 200], 1, 240); elipseChao(cu - m * 0.15, cv + m * 0.15, m * 0.62, 0.02);
    fa([120, 190, 225], 1, 200); elipseChao(cu - m * 0.15, cv + m * 0.15, m * 0.4, 0.024);
    for (const t of [[0.55, -0.55], [0.6, -0.1]]) cilindro(cu + m * t[0], cv + m * t[1], 0.3, 0.55, 0, [208, 210, 216], 0.26);
    caixa(cu + m * 0.35, cv + m * 0.5, 0.7, 0.4, 0.35, 0, [190, 196, 206]);
  },
  GOVERNO(cu, cv, m, e) {              // esplanada dos ministérios
    fa([92, 152, 102], 1); quadUV(cu - m, cv - m, cu + m, cv + m, 0.012);
    fa(PALETA.agua, 1, 235); quadUV(cu - 0.35, cv - m + 0.2, cu + 0.35, cv + m - 0.2, 0.02);
    const L = 2 * m - 0.4;
    for (const du of [-m + 0.05, m - 0.6]) {
      caixa(cu + du, cv - m + 0.2, 0.55, L, 0.6, 0, [236, 230, 214]);
      janelas('u', cu + du + 0.55, cv - m + 0.2, L, 0.6, 0.05, 7, 1, 40 + du, e);
      janelas('v', cu + du, cv - m + 0.2 + L, 0.55, 0.6, 0.05, 2, 1, 44 + du, e);
    }
  },
  COMUNICACOES(cu, cv, m, e) {         // campo de antenas parabólicas
    caixa(cu + m * 0.4, cv + m * 0.45, 0.6, 0.5, 0.35, 0, [180, 186, 200]);
    [[-0.5, -0.5], [0.25, -0.55], [-0.45, 0.25]].forEach((o, i) => {
      const u = cu + m * o[0], v = cv + m * o[1], x = X(u, v), y = Y(u, v, 0.55);
      cilindro(u, v, 0.07, 0.4, 0, [190, 195, 205]);
      fa([208, 214, 228], 1); ellipse(x, y, TW * 0.62, TW * 0.36);
      fa([140, 148, 168], 1); ellipse(x + TW * 0.03, y + TW * 0.02, TW * 0.4, TW * 0.22);
      if (e > 0.2 && (frameCount + i * 20) % 60 < 30) { fe(PALETA.bom, 255); circle(x + TW * 0.12, y - TW * 0.15, TW * 0.05); }
    });
  },
  SAUDE(cu, cv, m, e) {                // estacionamento de ambulâncias e heliponto
    fa([72, 76, 86], 1); elipseChao(cu + m * 0.4, cv - m * 0.4, 0.55, 0.02);
    se([236, 236, 242], 230 * AMB); strokeWeight(Math.max(1.5, TW * 0.035));
    const hu = cu + m * 0.4, hv = cv - m * 0.4;
    line(X(hu - 0.16, hv - 0.22), Y(hu - 0.16, hv - 0.22, 0.025), X(hu - 0.16, hv + 0.22), Y(hu - 0.16, hv + 0.22, 0.025));
    line(X(hu + 0.16, hv - 0.22), Y(hu + 0.16, hv - 0.22, 0.025), X(hu + 0.16, hv + 0.22), Y(hu + 0.16, hv + 0.22, 0.025));
    line(X(hu - 0.16, hv), Y(hu - 0.16, hv, 0.025), X(hu + 0.16, hv), Y(hu + 0.16, hv, 0.025));
    for (let i = 0; i <= 4; i++) { const uu = cu - m + 0.2 + i * 0.5; line(X(uu, cv + 0.2), Y(uu, cv + 0.2, 0.02), X(uu, cv + m - 0.2), Y(uu, cv + m - 0.2, 0.02)); }
    noStroke();
    for (let i = 0; i < 4; i++) {
      const u = cu - m + 0.45 + i * 0.5, v = cv + 0.5 + (i % 2) * 0.05;
      caixa(u - 0.14, v, 0.28, 0.55, 0.14, 0, i % 3 === 2 ? [90, 130, 200] : [244, 244, 248]);
      if (i % 3 !== 2) { fa([230, 70, 64], 1); quadUV(u - 0.14, v + 0.2, u + 0.14, v + 0.3, 0.145); }
    }
  },
  FINANCAS(cu, cv, m, e) {             // praça com chafariz e pavilhões de vidro
    fa([214, 208, 194], 1); quadUV(cu - m, cv - m, cu + m, cv + m, 0.012);
    fa([188, 182, 168], 1); quadUV(cu - m + 0.2, cv - 0.15, cu + m - 0.2, cv + 0.15, 0.014);
    fa([226, 230, 238], 1); elipseChao(cu, cv, 0.55, 0.02);
    fa(PALETA.agua, 1.2, 235); elipseChao(cu, cv, 0.4, 0.03);
    for (const o of [[-0.7, -0.6], [0.35, -0.6]]) {
      caixa(cu + m * o[0], cv + m * o[1], 0.9, 0.6, 0.5, 0, [120, 140, 170]);
      fitas('v', cu + m * o[0], cv + m * o[1] + 0.6, 0.9, 0.4, 0.05, 1, 52 + o[0], e);
    }
    cilindro(cu + m * 0.5, cv + m * 0.5, 0.07, 0.85, 0, [210, 170, 60]);
  },
  AGUA(cu, cv, m, e) {                 // reservatório e torre d'água
    cilindro(cu - m * 0.1, cv + m * 0.1, m * 0.62, 0.5, 0, [198, 202, 210]);
    fa(PALETA.agua, 0.55 + 0.7 * e, 240); elipseChao(cu - m * 0.1, cv + m * 0.1, m * 0.52, 0.04 + 0.4 * (0.25 + 0.75 * e));
    cilindro(cu + m * 0.6, cv - m * 0.6, 0.12, 0.9, 0, [186, 198, 216]);
    cilindro(cu + m * 0.6, cv - m * 0.6, 0.32, 0.4, 0.9, [160, 190, 230], 0.28);
  },
  TRANSPORTE(cu, cv, m, e) {           // vias extras, plataforma e trens parados
    se([96, 102, 118], 255 * AMB); strokeWeight(Math.max(1, TW * 0.035));
    for (const dv of [-0.7, -0.35, 0]) for (const o of [-0.07, 0.07]) line(X(cu - m, cv + dv + o), Y(cu - m, cv + dv + o, 0.02), X(cu + m, cv + dv + o), Y(cu + m, cv + dv + o, 0.02));
    noStroke();
    caixa(cu - m, cv + 0.35, 2 * m, 0.3, 0.08, 0, [180, 184, 196]);
    caixa(cu - m + 0.2, cv - 0.82, m * 1.3, 0.34, 0.36, 0.02, [214, 90, 72]);
    caixa(cu + 0.1, cv - 0.47, m * 0.9, 0.34, 0.36, 0.02, [176, 184, 204]);
  },
  DEFESA(cu, cv, m, e) {               // pista de pouso, caça e torre
    fa([60, 64, 72], 1); quadUV(cu - m, cv - 0.3, cu + m, cv + 0.5, 0.014);
    se([236, 236, 242], 220 * AMB); strokeWeight(Math.max(1.5, TW * 0.03));
    drawingContext.setLineDash([TW * 0.2, TW * 0.2]);
    line(X(cu - m + 0.1, cv + 0.1), Y(cu - m + 0.1, cv + 0.1, 0.016), X(cu + m - 0.1, cv + 0.1), Y(cu + m - 0.1, cv + 0.1, 0.016));
    drawingContext.setLineDash([]);
    noStroke();
    caixa(cu - m + 0.1, cv - m + 0.15, 1.2, 0.7, 0.45, 0, [98, 110, 88]);       // hangar
    telhado(cu - m + 0.05, cv - m + 0.1, 1.3, 0.8, 0.45, 0.26, [66, 76, 60]);
    caixa(cu + m - 0.5, cv - m + 0.2, 0.3, 0.3, 0.9, 0, [130, 134, 124]);         // torre de controle (no fundo)
    caixa(cu + m - 0.58, cv - m + 0.12, 0.46, 0.46, 0.2, 0.9, [104, 112, 100]);
    if (e > 0.2 && frameCount % (50 * CFG.piscaLento) < 25 * CFG.piscaLento) { fe(PALETA.alerta, 255); circle(X(cu + m - 0.35, cv - m + 0.35), Y(cu + m - 0.35, cv - m + 0.35, 1.3), TW * 0.08); }
    caixa(cu - 0.45, cv - 0.02, 0.9, 0.2, 0.12, 0.03, [150, 156, 166]);           // caça
    caixa(cu - 0.1, cv - 0.38, 0.26, 0.9, 0.03, 0.07, [136, 142, 152]);
    caixa(cu - 0.45, cv + 0.02, 0.14, 0.12, 0.2, 0.12, [120, 126, 136]);
  }
};

function desenharAnexo(a) {
  const st = estado.setores[a.id];
  push();
  tingir = st.derrubado;
  ANEXOS[a.id](a.cu, a.cv, a.m, eff[a.id]);
  tingir = false;
  pop();
}

// objetos soltos dos quarteirões especiais (lojas, torres de apartamento, barcos, patos, carros parados)
function posExtra(o) {
  if (o.kind === 'barco' || o.kind === 'pato') {
    const a = relogio * o.vel + o.ph;
    return { u: o.cu + o.R * Math.cos(a), v: o.cv + o.R * 0.8 * Math.sin(a) };
  }
  return { u: o.cu, v: o.cv };
}

function desenharExtra(o) {
  const e = eff.ENERGIA;
  if (o.kind === 'carroP') {
    caixa(o.cu - 0.14, o.cv - 0.25, 0.28, 0.5, 0.13, 0, o.cor);
    caixa(o.cu - 0.12, o.cv - 0.14, 0.24, 0.26, 0.1, 0.13, misturar(o.cor, [230, 236, 244], 0.5));
  } else if (o.kind === 'barco') {
    const q = posExtra(o);
    fa([240, 240, 246], 1); caixa(q.u - 0.2, q.v - 0.09, 0.4, 0.18, 0.1, 0.02, [236, 232, 224]);
    fa(o.cor, 1); poli([X(q.u - 0.12, q.v), Y(q.u - 0.12, q.v, 0.12), X(q.u + 0.14, q.v), Y(q.u + 0.14, q.v, 0.12), X(q.u - 0.02, q.v), Y(q.u - 0.02, q.v, 0.66)]);
    se([200, 204, 214], 255 * AMB); strokeWeight(Math.max(1, TW * 0.015)); line(X(q.u - 0.02, q.v), Y(q.u - 0.02, q.v, 0.12), X(q.u - 0.02, q.v), Y(q.u - 0.02, q.v, 0.7)); noStroke();
  } else if (o.kind === 'pato') {
    const q = posExtra(o), x = X(q.u, q.v), y = Y(q.u, q.v, 0.04);
    fa([250, 250, 252], 1); ellipse(x, y, TW * 0.11, TW * 0.06);
    circle(x + TW * 0.05, y - TW * 0.035, TW * 0.05);
    fa([240, 170, 60], 1); circle(x + TW * 0.085, y - TW * 0.03, TW * 0.025);
  } else if (o.kind === 'super') {
    const u = o.u, v = o.v, w = o.w, dv = w * 0.4, du = w - 0.6, vf = v + 0.3 + dv;
    caixa(u + 0.3, v + 0.3, du, dv, 0.95, 0, [234, 228, 212]);
    janelas('v', u + 0.3, vf, du, 0.55, 0.06, 5, 1, o.seed, e);
    janelas('u', u + 0.3 + du, v + 0.3, dv, 0.55, 0.06, 2, 1, o.seed + 3, e);
    caixa(u + 0.25, vf, du + 0.1, 0.2, 0.1, 0.64, o.cor);                              // toldo
    caixa(u + 0.5, v + 0.45, 1.3, 0.1, 0.36, 0.95, o.cor);                             // letreiro no telhado
    if (e > 0.25) fe([255, 250, 232], 235); else fa(PALETA.janelaOff, 1, 255);
    retV(u + 0.6, u + 1.7, v + 0.55, 1.03, 1.25);
    caixa(u + w - 1.1, v + 0.5, 0.45, 0.4, 0.18, 0.95, [150, 156, 170]);
  } else if (o.kind === 'shopping') {
    const u = o.u, v = o.v, w = o.w, dv = w * 0.5, du = w - 0.5, vf = v + 0.25 + dv;
    caixa(u + 0.25, v + 0.25, du, dv, 1.2, 0, [176, 196, 214]);
    fitas('v', u + 0.25, vf, du, 1.1, 0.05, 2, o.seed, e);
    fitas('u', u + 0.25 + du, v + 0.25, dv, 1.1, 0.05, 2, o.seed + 3, e);
    caixa(u + 0.25 + du * 0.38, vf, du * 0.24, 0.38, 0.06, 0.62, [214, 74, 62]);        // marquise da entrada
    caixa(u + 0.8, v + 0.3, du * 0.5, 0.1, 0.45, 1.2, [226, 78, 64]);                  // letreiro
    if (e > 0.25) fe([255, 240, 200], 235); else fa(PALETA.janelaOff, 1, 255);
    retV(u + 0.9, u + 0.7 + du * 0.5, v + 0.4, 1.3, 1.56);
  } else if (o.kind === 'teatro') {
    const du = 2.0, dv = 1.5, u = o.cu - du / 2, v = o.cv - dv / 2 - 0.15, fv = v + dv, creme = [238, 224, 200], marmore = [250, 246, 236];
    caixa(u, v, du, dv, 1.0, 0, creme);
    caixa(u + 0.4, v + 0.1, du - 0.8, dv - 0.3, 0.55, 1.0, [214, 200, 176]);          // caixa de palco
    janelas('u', u + du, v, dv, 0.7, 0.12, 3, 1, o.seed, e);
    if (e > 0.2) fe([255, 214, 120], 225); else fa(PALETA.janelaOff, 1, 255);          // painel iluminado
    retV(u + 0.4, u + du - 0.4, fv, 0.5, 0.8);
    caixa(u + 0.05, fv, du - 0.1, 0.3, 0.1, 0, [220, 214, 200]);                       // degraus
    for (let i = 0; i < 6; i++) cilindro(u + 0.18 + i * (du - 0.36) / 5, fv + 0.15, 0.065, 0.9, 0.1, marmore);
    caixa(u - 0.05, fv, du + 0.1, 0.3, 0.08, 1.0, marmore);                            // entablamento
    fa(marmore, 1); poli([X(u - 0.05, fv + 0.3), Y(u - 0.05, fv + 0.3, 1.08), X(u + du + 0.05, fv + 0.3), Y(u + du + 0.05, fv + 0.3, 1.08), X(u + du / 2, fv + 0.3), Y(u + du / 2, fv + 0.3, 1.45)]);
  } else if (o.kind === 'torre') {
    caixa(o.u, o.v, o.du, o.dv, o.h, 0, o.cor);
    const an = Math.round(o.h * 3.2);
    fitas('v', o.u, o.v + o.dv, o.du, o.h - 0.15, 0.1, an, o.seed, e);
    fitas('u', o.u + o.du, o.v, o.dv, o.h - 0.15, 0.1, an, o.seed + 4, e);
    caixa(o.u + o.du * 0.25, o.v + o.dv * 0.25, o.du * 0.4, o.dv * 0.4, 0.14, o.h, [150, 156, 170]);
  }
}

function desenharCasa(h) {
  const e = eff.ENERGIA;
  caixa(h.u, h.v, h.du, h.dv, h.h, 0, PALETA.parede);
  telhado(h.u - 0.05, h.v - 0.05, h.du + 0.1, h.dv + 0.1, h.h, h.roofH, h.roof);
  // uma janela em cada face visível
  const lim = h.lim;
  const l1 = janelaLigada(e, lim, h.seed), l2 = janelaLigada(e, lim, h.seed + 1);
  const hz = h.h * 0.55, ez = 0.14;
  if (l1) fe(PALETA.janela, 235); else fa(PALETA.janelaOff);
  poli([X(h.u + h.du * 0.3, h.v + h.dv), Y(h.u + h.du * 0.3, h.v + h.dv, hz), X(h.u + h.du * 0.7, h.v + h.dv), Y(h.u + h.du * 0.7, h.v + h.dv, hz), X(h.u + h.du * 0.7, h.v + h.dv), Y(h.u + h.du * 0.7, h.v + h.dv, hz + ez), X(h.u + h.du * 0.3, h.v + h.dv), Y(h.u + h.du * 0.3, h.v + h.dv, hz + ez)]);
  if (l2) fe(PALETA.janela, 235); else fa(PALETA.janelaOff);
  poli([X(h.u + h.du, h.v + h.dv * 0.3), Y(h.u + h.du, h.v + h.dv * 0.3, hz), X(h.u + h.du, h.v + h.dv * 0.7), Y(h.u + h.du, h.v + h.dv * 0.7, hz), X(h.u + h.du, h.v + h.dv * 0.7), Y(h.u + h.du, h.v + h.dv * 0.7, hz + ez), X(h.u + h.du, h.v + h.dv * 0.3), Y(h.u + h.du, h.v + h.dv * 0.3, hz + ez)]);
}

function desenharComercial(b) {
  const e = eff.ENERGIA;
  caixa(b.u, b.v, b.du, b.dv, b.h, 0, b.cor);
  janelas('v', b.u, b.v + b.dv, b.du, b.h * 0.7, 0.2, 4, 2, b.seed, e);
  janelas('u', b.u + b.du, b.v, b.dv, b.h * 0.7, 0.2, 3, 2, b.seed + 5, e);
  caixa(b.u - 0.05, b.v + b.dv, b.du + 0.1, 0.16, 0.09, 0.12, b.toldo);              // toldo da loja
  caixa(b.u + b.du * 0.6, b.v + b.dv * 0.2, 0.4, 0.4, 0.2, b.h, [150, 156, 170]);    // ar-condicionado no telhado
}

function desenharBanca(b) {
  caixa(b.u, b.v, 0.6, 0.42, 0.26, 0, [206, 176, 128]);
  telhado(b.u - 0.05, b.v - 0.05, 0.7, 0.52, 0.26, 0.16, b.cor);
}

function desenharBanco(b) {
  caixa(b.u, b.v, 0.4, 0.16, 0.12, 0, [140, 100, 70]);
}

function desenharArvore(a) {
  fa([60, 40, 30], 1);
  cilindro(a.u, a.v, 0.05, 0.3, 0, [100, 70, 50]);
  const g = 0.8 + 0.4 * a.tom;
  fa([60 * g, 140 * g, 90 * g], 0.9);
  ellipse(X(a.u, a.v), Y(a.u, a.v, 0.55), a.r * TW * 1.4, a.r * TW * 1.5);
  fa([80 * g, 165 * g, 110 * g], 1.05);
  ellipse(X(a.u, a.v) - a.r * TW * 0.15, Y(a.u, a.v, 0.62), a.r * TW * 0.9, a.r * TW);
}

function desenharPoste(p) {
  const ligado = eff.ENERGIA - p.lim > 0.04 && !(INST > 0 && noise(p.u * 7.3 + p.v * 3.1, frameCount * CFG.piscaVel) < INST * CFG.piscaForca);
  fa([60, 66, 80], 1);
  rect(X(p.u, p.v) - 1, Y(p.u, p.v, 0.38), 2, TW * 0.19);
  if (ligado) {
    fe(PALETA.janela, 255); circle(X(p.u, p.v), Y(p.u, p.v, 0.4), TW * 0.1);
  } else { fa([90, 96, 110], 1); circle(X(p.u, p.v), Y(p.u, p.v, 0.4), TW * 0.08); }
}

function desenharSemaforo(r, c) {
  if (!cidade.juncao[r][c]) return;
  const luz = estadoLuz(r, c);
  const hw = cidade.larX[c] / 2 + 0.14, hh = cidade.larY[r] / 2 + 0.14;
  const pisca = luz === 'X' && noise(r * 5, c * 5, frameCount * 0.03) > 0.82;
  for (const sx of [-1, 1]) {
    {
      const sy = 1, u = cidade.xs[c] + sx * hw, v = cidade.ys[r] + sy * hh;   // dois postes por cruzamento, um para cada eixo
      // cada poste mostra o sinal de um dos eixos
      const eixoH = sx * sy > 0;
      let ver = false, ama = false, vd = false;
      if (luz === 'T') ver = true;
      else if (luz === 'H' || luz === 'V') { vd = (luz === 'H') === eixoH; ver = !vd; }
      else if (luz === 'Hy' || luz === 'Vy') { ama = (luz === 'Hy') === eixoH; ver = !ama; }
      const x = X(u, v), y0 = Y(u, v, 0), y1 = Y(u, v, 0.62);
      fa([46, 50, 62], 1);
      rect(x - 1, y1, 2, y0 - y1);                                  // haste
      const cw = Math.max(5, TW * 0.1), ch = Math.max(12, TW * 0.26);
      rect(x - cw / 2, y1 - ch + 2, cw, ch, 2);                      // caixa do semáforo
      const ld = cw * 0.55, cx0 = x, cy0 = y1 - ch + 2 + ch * 0.2;
      const lamp = (k, cor, on) => { if (on) fe(cor, 255); else fa([70, 74, 86], 1); circle(cx0, cy0 + k * ch * 0.3, ld); };
      lamp(0, PALETA.alerta, ver);
      lamp(1, PALETA.medio, ama || pisca);
      lamp(2, PALETA.bom, vd);
      if (ver || vd || ama) { fe(ver ? PALETA.alerta : (vd ? PALETA.bom : PALETA.medio), 40); circle(cx0, cy0 + (ver ? 0 : (ama ? 1 : 2)) * ch * 0.3, ld * 2.6); }
    }
  }
}

function desenharCarro(c) {
  const p = posCarro(c);
  const horiz = c.eixo === 'h';
  const comp = c.tipo === 'ambulancia' ? 0.74 : CFG.carroComp;
  const du = horiz ? comp : CFG.carroLarg, dv = horiz ? CFG.carroLarg : comp;
  const cor = c.cor;
  const alt = CFG.carroAlt;
  caixa(p.u - du / 2, p.v - dv / 2, du, dv, alt, 0.02, cor);
  // cabine mais escura (vidros) sobre o corpo
  const cu = horiz ? du * 0.46 : du * 0.8, cv = horiz ? dv * 0.8 : dv * 0.46;
  caixa(p.u - cu / 2, p.v - cv / 2, cu, cv, 0.08, alt + 0.02, misturar(cor, [30, 40, 60], 0.5));
  const zt = alt + 0.1;
  if (c.tipo === 'policia' || c.tipo === 'ambulancia') {
    const fase = Math.floor(frameCount / 9 + c.seed) % 2;
    const so = (horiz ? 0 : 1);
    const du2 = horiz ? 0.07 : 0, dv2 = horiz ? 0 : 0.07;
    if (c.tipo === 'ambulancia') {
      fe([220, 40, 40], 255); quadUV(p.u - 0.07, p.v - 0.02, p.u + 0.07, p.v + 0.02, zt + 0.001); quadUV(p.u - 0.02, p.v - 0.07, p.u + 0.02, p.v + 0.07, zt + 0.002);   // cruz vermelha
    }
    const cs = [fase ? [255, 50, 50] : [60, 90, 120], fase ? [60, 90, 120] : [70, 130, 255]];
    const a = [p.u - du2, p.v - dv2], b = [p.u + du2, p.v + dv2];
    const luzes = c.tipo === 'policia' ? [[a, cs[0]], [b, cs[1]]] : [[a, fase ? [255, 50, 50] : [120, 40, 40]], [b, fase ? [120, 40, 40] : [255, 50, 50]]];
    for (const l of luzes) {
      fe(l[1], 255); circle(X(l[0][0], l[0][1]), Y(l[0][0], l[0][1], zt + 0.03), TW * 0.07);
      if (l[1][0] > 200 || l[1][2] > 200) { fe(l[1], 60); circle(X(l[0][0], l[0][1]), Y(l[0][0], l[0][1], zt + 0.03), TW * 0.28); }
    }
  }
  if (c.v < CFG.velBase * 0.1) {   // lanterna de freio quando parado
    fe(PALETA.alerta, 230);
    const bu = horiz ? p.u - c.dir * du / 2 : p.u, bv = horiz ? p.v : p.v - c.dir * dv / 2;
    circle(X(bu, bv), Y(bu, bv, 0.11), TW * 0.06);
  } else if (AMB < 0.7) {
    fe(PALETA.janela, 90);
    const fu = horiz ? p.u + c.dir * (du / 2 + 0.25) : p.u, fv = horiz ? p.v : p.v + c.dir * (dv / 2 + 0.25);
    ellipse(X(fu, fv), Y(fu, fv, 0.02), TW * 0.35, TW * 0.15);
  }
}

function desenharPaciente(p) {
  const pr = pulsoRel('SAUDE');
  fe([0, 0, 0], 70);
  ellipse(X(p.u, p.v), Y(p.u, p.v, 0), TW * 0.14, TW * 0.07);
  fe(p.fila ? PALETA.alerta : misturar([245, 245, 250], [235, 40, 40], pr), 255);
  circle(X(p.u, p.v), Y(p.u, p.v, 0.17), TW * 0.1);
  rect(X(p.u, p.v) - TW * 0.025, Y(p.u, p.v, 0.12), TW * 0.05, TW * 0.08);
}

const ROUPAS = [[220, 90, 80], [90, 140, 220], [235, 200, 90], [240, 240, 245], [110, 190, 140], [170, 110, 190]];
// multidão na porta do hospital: só aparece quando a Saúde está comprometida
function desenharPovo(p) {
  const x = X(p.u, p.v), caminhando = p.fase !== 'fila', bob = caminhando ? Math.abs(Math.sin(frameCount * 0.3 + p.id)) * TW * 0.012 : 0;
  fe([0, 0, 0], 70); ellipse(x, Y(p.u, p.v, 0), TW * 0.14, TW * 0.07);
  fe(ROUPAS[p.cor % ROUPAS.length]); rect(x - TW * 0.03, Y(p.u, p.v, 0.14) - bob, TW * 0.06, TW * 0.1);
  fe([236, 200, 170]); circle(x, Y(p.u, p.v, 0.2) - bob, TW * 0.075);
  if (p.tipo === 'agua') { fe(p.fase === 'volta' ? [70, 150, 240] : [170, 190, 215]); rect(x + TW * 0.035, Y(p.u, p.v, 0.1) - bob, TW * 0.05, TW * 0.07, 1); }      // galão (cheio na volta)
  else if (p.fase === 'volta') { fe([206, 150, 96]); rect(x + TW * 0.03, Y(p.u, p.v, 0.12) - bob, TW * 0.06, TW * 0.08, 1); }                                            // sacola de compras
}

function desenharPessoa(q, i) {
  const h = cidade.pos.SAUDE;
  const u = h.u + q.du + (noise(q.ph, frameCount * 0.012) - 0.5) * 0.3, v = h.v + q.dv + (noise(q.ph + 50, frameCount * 0.012) - 0.5) * 0.3;
  const x = X(u, v);
  fe([0, 0, 0], 70); ellipse(x, Y(u, v, 0), TW * 0.14, TW * 0.07);
  fe(ROUPAS[i % ROUPAS.length]); rect(x - TW * 0.03, Y(u, v, 0.14), TW * 0.06, TW * 0.1);
  fe([236, 200, 170]); circle(x, Y(u, v, 0.2), TW * 0.075);
}

// ---------------------------------------------------------------------------
// CENA
// ---------------------------------------------------------------------------
let colW = 0;
let zoom = 1, pan = { x: 0, y: 0 };
function calcularLayout() {
  colW = width >= 900 ? limitar(width * 0.19, 190, 250) : 0;
  barraH = width < 700 ? 122 : limitar(height * 0.16, 80, 112);
  topoH = 78;
  const GU = cidade.GU, GV = cidade.GV, T = CFG.terreno, esp = CFG.espessuraSolo;
  // o mapa ocupa todo o espaço livre; o topo e o diário podem ficar sobre os cantos vazios do losango
  const dispW = width - colW - 14, dispH = height - barraH - 8;
  // caixa que envolve o terreno girado (em unidades de TW = 1)
  const cantos = [[-T, -T], [GU + T, -T], [GU + T, GV + T], [-T, GV + T]];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const c of cantos) {
    const ax = ((RC - RS) * (c[0] - CU0) - (RC + RS) * (c[1] - CV0) + CU0 - CV0) / 2;
    const by = ((RC + RS) * (c[0] - CU0) + (RC - RS) * (c[1] - CV0) + CU0 + CV0) / 4;
    x0 = Math.min(x0, ax); x1 = Math.max(x1, ax); y0 = Math.min(y0, by - 1.1); y1 = Math.max(y1, by + esp * 0.5);
  }
  const TW0 = Math.min(dispW / (x1 - x0), dispH / (y1 - y0));
  const cx = (width - colW) / 2, cy = 4 + dispH / 2;
  const OX0 = cx - (x0 + x1) / 2 * TW0;
  const OY0 = 4 + (dispH - (y1 - y0) * TW0) / 2 - y0 * TW0;
  const mx = (zoom - 1) * Math.max(width, height) * 0.5 + 40;
  pan.x = limitar(pan.x, -mx, mx); pan.y = limitar(pan.y, -mx, mx);
  TW = TW0 * zoom;
  OX = cx + (OX0 - cx) * zoom + pan.x;
  OY = cy + (OY0 - cy) * zoom + pan.y;
}

// céu e chão quase não mudam: ficam em cache e só são redesenhados quando a luz ambiente muda de degrau
let cacheFundo = null, cacheChave = '';
function desenharFundo() {
  const cv = drawingContext.canvas, chave = width + 'x' + height + '|' + TW.toFixed(1) + '|' + Math.round(OX) + ',' + Math.round(OY) + '|' + Math.round(AMB * 40);
  if (chave !== cacheChave) {
    desenharCeu();
    desenharChao();
    if (!cacheFundo) cacheFundo = document.createElement('canvas');
    cacheFundo.width = cv.width; cacheFundo.height = cv.height;
    cacheFundo.getContext('2d').drawImage(cv, 0, 0);
    cacheChave = chave;
  } else {
    drawingContext.save();
    drawingContext.setTransform(1, 0, 0, 1, 0, 0);
    drawingContext.drawImage(cacheFundo, 0, 0);
    drawingContext.restore();
  }
}

function desenharCeu() {
  const g = drawingContext.createLinearGradient(0, 0, 0, height);
  const k = 0.6 + 0.4 * AMB;
  g.addColorStop(0, 'rgb(' + Math.round(PALETA.ceuTopo[0] * k) + ',' + Math.round(PALETA.ceuTopo[1] * k) + ',' + Math.round(PALETA.ceuTopo[2] * k) + ')');
  g.addColorStop(1, 'rgb(' + Math.round(PALETA.ceuBase[0] * k) + ',' + Math.round(PALETA.ceuBase[1] * k) + ',' + Math.round(PALETA.ceuBase[2] * k) + ')');
  drawingContext.fillStyle = g;
  drawingContext.fillRect(0, 0, width, height);
}

function desenharChao() {
  const GU = cidade.GU, GV = cidade.GV, T = CFG.terreno, LU = GU + T, LV = GV + T;
  noStroke();
  // laterais do solo (espessura)
  fa(PALETA.solo, 0.8);
  poli([X(-T, LV), Y(-T, LV, 0), X(LU, LV), Y(LU, LV, 0), X(LU, LV), Y(LU, LV, -CFG.espessuraSolo), X(-T, LV), Y(-T, LV, -CFG.espessuraSolo)]);
  fa(PALETA.solo, 0.55);
  poli([X(LU, -T), Y(LU, -T, 0), X(LU, LV), Y(LU, LV, 0), X(LU, LV), Y(LU, LV, -CFG.espessuraSolo), X(LU, -T), Y(LU, -T, -CFG.espessuraSolo)]);
  // grama com variação por tile (hash, estática)
  for (let i = -1; i < GU + 1; i++) {
    for (let j = -1; j < GV + 1; j++) {
      fa(PALETA.grama, 0.92 + 0.16 * hash(i, j));
      quadUV(i, j, i + 1, j + 1, 0);
    }
  }
  // ruas e rodovias, trecho a trecho: calçada, asfalto, canteiro central nas rodovias, faixas
  const NX = CFG.colunas, NY = CFG.linhas, hw = (l) => l / 2, rod = (l) => l > CFG.ruaLarg + 0.1;
  const noV = (c, r) => !!(cidade.segV[c][r - 1] || cidade.segV[c][r]);   // o cruzamento (c, r) tem rua vertical?
  const noH = (c, r) => !!(cidade.segH[r][c - 1] || cidade.segH[r][c]);
  const trechosH = [], trechosV = [];
  for (let r = 0; r <= NY; r++) for (let c = 0; c < NX; c++) if (cidade.segH[r][c]) trechosH.push({ r, c, a: cidade.xs[c] - (noV(c, r) ? hw(cidade.larX[c]) : 0), b: cidade.xs[c + 1] + (noV(c + 1, r) ? hw(cidade.larX[c + 1]) : 0) });
  for (let c = 0; c <= NX; c++) for (let r = 0; r < NY; r++) if (cidade.segV[c][r]) trechosV.push({ r, c, a: cidade.ys[r] - (noH(c, r) ? hw(cidade.larY[r]) : 0), b: cidade.ys[r + 1] + (noH(c, r + 1) ? hw(cidade.larY[r + 1]) : 0) });
  for (const t of trechosH) { const y = cidade.ys[t.r], h = hw(cidade.larY[t.r]); fa(PALETA.calcada, 1); quadUV(t.a, y - h - 0.25, t.b, y + h + 0.25, 0.004); }
  for (const t of trechosV) { const x = cidade.xs[t.c], h = hw(cidade.larX[t.c]); fa(PALETA.calcada, 1); quadUV(x - h - 0.25, t.a, x + h + 0.25, t.b, 0.004); }
  for (const t of trechosH) { const y = cidade.ys[t.r], h = hw(cidade.larY[t.r]); fa(rod(cidade.larY[t.r]) ? [66, 68, 80] : PALETA.rua, 1); quadUV(t.a, y - h, t.b, y + h, 0.006); }
  for (const t of trechosV) { const x = cidade.xs[t.c], h = hw(cidade.larX[t.c]); fa(rod(cidade.larX[t.c]) ? [66, 68, 80] : PALETA.rua, 1); quadUV(x - h, t.a, x + h, t.b, 0.006); }
  fa([150, 152, 160], 1);
  for (const t of trechosH) if (rod(cidade.larY[t.r])) quadUV(t.a, cidade.ys[t.r] - 0.09, t.b, cidade.ys[t.r] + 0.09, 0.008);
  for (const t of trechosV) if (rod(cidade.larX[t.c])) quadUV(cidade.xs[t.c] - 0.09, t.a, cidade.xs[t.c] + 0.09, t.b, 0.008);
  drawingContext.setLineDash([TW * 0.25, TW * 0.25]);
  se(PALETA.faixaRua, 120 * AMB);
  strokeWeight(Math.max(1, TW * 0.02));
  noFill();
  for (const t of trechosH) { const y = cidade.ys[t.r]; for (const o of (rod(cidade.larY[t.r]) ? [-0.58, 0.58] : [0])) line(X(t.a, y + o), Y(t.a, y + o, 0.009), X(t.b, y + o), Y(t.b, y + o, 0.009)); }
  for (const t of trechosV) { const x = cidade.xs[t.c]; for (const o of (rod(cidade.larX[t.c]) ? [-0.58, 0.58] : [0])) line(X(x + o, t.a), Y(x + o, t.a, 0.009), X(x + o, t.b), Y(x + o, t.b, 0.009)); }
  drawingContext.setLineDash([]);
  noStroke();
  // estradas de terra (no lugar das ruas que sumiram)
  const tl = CFG.terraLarg / 2;
  for (let r = 0; r <= NY; r++) for (let c = 0; c < NX; c++) if (cidade.terraH[r][c]) {
    const y = cidade.ys[r], a = cidade.xs[c], b = cidade.xs[c + 1];
    fa(PALETA.terra, 1); quadUV(a, y - tl, b, y + tl, 0.005);
    fa(PALETA.terraEsc, 1); quadUV(a, y - 0.12, b, y - 0.06, 0.006); quadUV(a, y + 0.06, b, y + 0.12, 0.006);
  }
  for (let c = 0; c <= NX; c++) for (let r = 0; r < NY; r++) if (cidade.terraV[c][r]) {
    const x = cidade.xs[c], a = cidade.ys[r], b = cidade.ys[r + 1];
    fa(PALETA.terra, 1); quadUV(x - tl, a, x + tl, b, 0.005);
    fa(PALETA.terraEsc, 1); quadUV(x - 0.12, a, x - 0.06, b, 0.006); quadUV(x + 0.06, a, x + 0.12, b, 0.006);
  }
  // quarteirões: cada tipo tem seu piso
  for (const b of cidade.blocos) {
    const cu = b.u + b.w / 2, cv = b.v + b.w / 2;
    if (b.tipo === 'setor' || b.tipo === 'anexo') { fa(PALETA.patio, 0.9); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01); continue; }
    if (b.tipo === 'parque') {
      fa([96, 156, 108], 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);
      fa([196, 180, 146], 1);
      quadUV(cu - 0.2, b.v, cu + 0.2, b.v + b.w, 0.012);        // alamedas em cruz
      quadUV(b.u, cv - 0.2, b.u + b.w, cv + 0.2, 0.012);
      fa(PALETA.agua, 1, 235); elipseChao(b.u + b.w * 0.28, b.v + b.w * 0.28, 0.5, 0.014);   // lagoa
      fa([226, 230, 238], 1); elipseChao(cu, cv, 0.38, 0.016);                                  // fonte
      fa(PALETA.agua, 1.2, 235); elipseChao(cu, cv, 0.25, 0.018);
    } else if (b.tipo === 'mercado') {
      fa([158, 146, 128], 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);                      // praça de terra batida
      fa([140, 128, 110], 1); quadUV(b.u + 0.2, cv - 0.15, b.u + b.w - 0.2, cv + 0.15, 0.012);
    } else if (b.tipo === 'comercial') {
      fa(PALETA.calcada, 0.95); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);
    } else if (b.tipo === 'supermercado' || b.tipo === 'shopping') {          // estacionamento com vagas pintadas
      fa([84, 88, 100], 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);
      se([220, 222, 230], 150 * AMB); strokeWeight(Math.max(1, TW * 0.02));
      for (let i = 0; i <= b.est.n; i++) { const uu = b.est.u + i * b.est.passo; line(X(uu, b.est.v0), Y(uu, b.est.v0, 0.012), X(uu, b.est.v1), Y(uu, b.est.v1, 0.012)); }
      noStroke();
    } else if (b.tipo === 'teatro') {
      fa([206, 196, 176], 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);
      fa([188, 178, 158], 1); quadUV(cu - 0.3, b.v + b.w * 0.6, cu + 0.3, b.v + b.w, 0.012);
    } else if (b.tipo === 'condominio') {
      fa([98, 156, 110], 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);
      fa([200, 190, 160], 1); quadUV(cu - 0.15, b.v + 0.3, cu + 0.15, b.v + b.w, 0.012);
      fa([226, 222, 210], 1); quadUV(b.piscina.u - 0.15, b.piscina.v - 0.15, b.piscina.u + b.piscina.du + 0.15, b.piscina.v + b.piscina.dv + 0.15, 0.013);
      fa(PALETA.agua, 1, 240); quadUV(b.piscina.u, b.piscina.v, b.piscina.u + b.piscina.du, b.piscina.v + b.piscina.dv, 0.016);
    } else if (b.tipo === 'lago') {
      fa([200, 186, 142], 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);           // areia em volta
      fa(PALETA.agua, 0.95, 245); elipseChao(cu, cv, b.raio, 0.014);
      fa(PALETA.agua, 0.8, 255); elipseChao(cu, cv, b.raio * 0.72, 0.016);
      fa([140, 104, 72], 1); quadUV(cu - 0.12, cv + b.raio * 0.7, cu + 0.12, cv + b.raio * 1.2, 0.02);   // deque
    } else if (b.tipo === 'lagoa') {
      fa([90, 150, 102], 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);
      fa([70, 118, 84], 1); elipseChao(b.lagoa.u, b.lagoa.v, b.lagoa.r * 1.18, 0.012);   // margem de lama
      fa(PALETA.agua, 0.95, 245); elipseChao(b.lagoa.u, b.lagoa.v, b.lagoa.r, 0.014);
    } else {
      fa(PALETA.gramaEsc, 1); quadUV(b.u, b.v, b.u + b.w, b.v + b.w, 0.01);
    }
  }
  fa(PALETA.patio, 0.9);                                                           // ligação entre a instalação e o anexo
  for (const a of cidade.anexos) quadUV(a.ponte[0], a.ponte[1], a.ponte[2], a.ponte[3], 0.012);
}

// alagamento: água sobre as ruas e os quarteirões num raio de 1 célula em volta da estação de água
function desenharAlagamento() {
  const f = limitar((0.4 - eff.AGUA) / 0.35, 0, 1);
  if (f <= 0.01) return;
  const P = CFG.ruaPasso, p = cidade.pos.AGUA, passo = 0.6, R = 1.55 * P;
  noStroke();
  const ua = Math.max(-0.3, p.u - R), ub = Math.min(cidade.GU + 0.3, p.u + R), va = Math.max(-0.3, p.v - R), vb = Math.min(cidade.GV + 0.3, p.v + R);
  for (let u = Math.floor(ua / passo) * passo; u < ub; u += passo) {
    for (let v = Math.floor(va / passo) * passo; v < vb; v += passo) {
      const cu = u + passo / 2, cv = v + passo / 2;
      const d = Math.max(Math.abs(cu - p.u), Math.abs(cv - p.v)) / P;
      const lim = 0.45 + f * 1.15 + (noise(cu * 0.8, cv * 0.8) - 0.5) * 0.5;
      if (d > lim || d > 1.55) continue;
      const ond = 0.5 + 0.5 * Math.sin(relogio * 1.6 + cu * 1.7 + cv * 1.3);
      fa([58, 120, 196], 1 + 0.25 * ond, 120 + 50 * ond);
      quadUV(u, v, u + passo, v + passo, 0.03);
    }
  }
}

// material radioativo verde escorrendo da usina: poças no quarteirão e fios que passam um pouco para a rua
function desenharRadioativo() {
  const f = limitar((0.65 - eff.NUCLEAR) / 0.5, 0, 1);
  if (f <= 0.02) return;
  const p = cidade.pos.NUCLEAR;
  noStroke();
  for (let i = 0; i < 16; i++) {                                   // poças
    const u = p.u + (hash(i, 1) - 0.5) * 3.6, v = p.v + (hash(i, 2) - 0.5) * 3.6;
    const r = (0.14 + 0.32 * hash(i, 3)) * (0.35 + 0.65 * f), pulso = 0.75 + 0.25 * Math.sin(relogio * 2 + i);
    fe([60, 255, 90], 55 * f); elipseChao(u, v, r * 1.5, 0.035);
    fe([120, 255, 110], 150 * f * pulso); elipseChao(u, v, r, 0.04);
  }
  for (let i = 0; i < 7; i++) {                                    // filetes que escorrem para as ruas (lados da frente)
    const lado = i % 2, t = (i + 0.5) / 7;
    const u0 = lado ? p.u + 1.45 : p.u - 1.3 + t * 2.6, v0 = lado ? p.v - 1.3 + t * 2.6 : p.v + 1.45;
    const L = (0.25 + 0.5 * hash(i, 5)) * f, du = lado ? L : 0, dv = lado ? 0 : L;
    se([110, 255, 100], 170 * f); strokeWeight(Math.max(2, TW * 0.07));
    line(X(u0, v0), Y(u0, v0, 0.04), X(u0 + du, v0 + dv), Y(u0 + du, v0 + dv, 0.04));
    noStroke();
    const q = (relogio * 0.35 + hash(i, 6)) % 1;                    // gota que escorre
    fe([220, 255, 200], 230 * f); circle(X(u0 + du * q, v0 + dv * q), Y(u0 + du * q, v0 + dv * q, 0.05), TW * 0.07);
  }
}

function coletarDesenhaveis() {
  const lista = [];
  for (const h of cidade.casas) lista.push({ k: K(h.u + h.du / 2, h.v + h.dv / 2), f: () => desenharCasa(h) });
  for (const a of cidade.arvores) lista.push({ k: K(a.u, a.v), f: () => desenharArvore(a) });
  for (const b of cidade.comerciais) lista.push({ k: K(b.u + b.du / 2, b.v + b.dv / 2), f: () => desenharComercial(b) });
  for (const b of cidade.bancas) lista.push({ k: K(b.u, b.v) + 0.5, f: () => desenharBanca(b) });
  for (const b of cidade.bancos) lista.push({ k: K(b.u, b.v), f: () => desenharBanco(b) });
  for (const p of cidade.postes) lista.push({ k: K(p.u, p.v), f: () => desenharPoste(p) });
  for (const c of cidade.carros) { const p = posCarro(c); lista.push({ k: K(p.u, p.v), f: () => desenharCarro(c) }); }
  for (const p of cidade.pacientes) lista.push({ k: K(p.u, p.v), f: () => desenharPaciente(p) });
  for (const p of cidade.povo) lista.push({ k: K(p.u, p.v), f: () => desenharPovo(p) });
  const lot = Math.round(limitar((0.8 - eff.SAUDE) / (0.8 - CFG.protestoSaude), 0, 1) * cidade.multidao.length), hp = cidade.pos.SAUDE;
  for (let i = 0; i < lot; i++) { const q = cidade.multidao[i]; lista.push({ k: K(hp.u + q.du, hp.v + q.dv), f: () => desenharPessoa(q, i) }); }
  for (let r = 0; r < cidade.ys.length; r++) {
    for (let c = 0; c < cidade.xs.length; c++) if (cidade.juncao[r][c]) lista.push({ k: K(cidade.xs[c], cidade.ys[r]) + 0.2, f: () => desenharSemaforo(r, c) });
  }
  for (const q of cidade.viaduto) lista.push(q);
  for (let i = 0; i < 5; i++) {
    const q = pontoAnel(cidade.trem - i * 0.82, cidade.anel);
    lista.push({ k: K(q.u, q.v) + 0.65, f: () => { tingir = !!(cidade.colisao && cidade.colisao.fase === 'batida'); carroTrem(q, i, cidade.colisao && cidade.colisao.geradores ? 1 : eff.ENERGIA); tingir = false; } });
  }
  const L2 = cidade.linha2;
  for (let i = 0; i < CFG.trem2Vagoes; i++) {                         // segunda linha: some e aparece nas bordas do mapa
    const sv = cidade.trem2 - i * 0.82;
    if (sv < 0 || sv > L2.comp) continue;
    const al = limitar(Math.min(sv, L2.comp - sv) / CFG.trem2Fade, 0, 1);
    if (al < 0.03) continue;
    const q = pontoLinha(sv);
    lista.push({ k: K(q.u, q.v) + 0.65, f: () => {
      drawingContext.globalAlpha = al; tingir = !!(cidade.colisao && cidade.colisao.fase === 'batida');
      carroTrem(q, i, cidade.colisao && cidade.colisao.geradores ? 1 : eff.ENERGIA, [70, 120, 200]); tingir = false; drawingContext.globalAlpha = 1;
    } });
  }
  for (const s of SETORES) { const p = cidade.pos[s.id]; lista.push({ k: K(p.u, p.v) + 0.6, f: () => desenharSetor(s) }); }
  for (const a of cidade.anexos) lista.push({ k: K(a.cu, a.cv) + 0.6, f: () => desenharAnexo(a) });
  for (const o of cidade.extras) { const q = posExtra(o); lista.push({ k: K(q.u, q.v) + (o.kind === 'carroP' ? 0.1 : 0.3), f: () => desenharExtra(o) }); }
  lista.sort((a, b) => a.k - b.k);
  return lista;
}

function desenharEfeitos() {
  noStroke();
  // fumaça, vapor e fogo
  for (const q of cidade.fumaca) {
    const t = q.idade / q.vida, x = X(q.u, q.v), y = Y(q.u, q.v, q.z);
    if (q.tipo === 'fogo') {
      fe(PALETA.fogo, 230 * (1 - t)); circle(x, y, TW * (0.22 - 0.12 * t));
      fe([255, 230, 120], 200 * (1 - t)); circle(x, y, TW * (0.1 - 0.06 * t));
    } else if (q.tipo === 'vidro') {
      fe([200, 235, 255], 230 * (1 - t * t)); rect(x, y, TW * 0.05, TW * 0.05);
    } else if (q.tipo === 'vapor') {
      fe([235, 240, 250], 110 * (1 - t)); circle(x, y, TW * (0.2 + 0.5 * t));
    } else {
      fe([120, 124, 140], 110 * (1 - t)); circle(x, y, TW * (0.18 + 0.45 * t));
    }
  }
  // ondas do rádio saindo do topo da torre
  const t = cidade.pos.COMUNICACOES;
  noFill();
  for (const o of cidade.ondas) {
    const pc = pulsoRel('COMUNICACOES'), cs = pc > 0 ? misturar(PALETA.sinal, [240, 40, 40], pc) : PALETA.sinal;
    se(cs, (170 * (1 - o.r / CFG.ondaAlcance)) * eff.COMUNICACOES + 15);
    strokeWeight(Math.max(1, TW * 0.04));
    ellipse(X(t.u, t.v), Y(t.u, t.v, 3.4), o.r * 1.414 * TW, o.r * 1.414 * TW / 2);
  }
  noStroke();
}

// geometria do balão de uma instalação (usada para desenhar e para saber o que ele esconde)
function geometriaBalao(s) {
  const p = cidade.pos[s.id], x = X(p.u, p.v), yb = Y(p.u, p.v, s.alt + 0.3), fs = limitar(TW * 0.23, 10, 14);
  textSize(fs);
  const w = Math.max(textWidth(s.nome) + textWidth('100%') + 26, TW * 1.6), h = fs + 14;
  return { x, fs, w, h, top: yb - h - 7 };
}
// o círculo (centro na tela, raio) fica atrás de algum balão?
function atrasDeBalao(cx, cy, r) {
  for (const s of SETORES) {
    const g = geometriaBalao(s);
    const px = limitar(cx, g.x - g.w / 2, g.x + g.w / 2), py = limitar(cy, g.top, g.top + g.h + 7);
    if (Math.hypot(cx - px, cy - py) < r) return true;
  }
  return false;
}
// locais de acidente ativos (na tela): os balões que cobrem esses pontos ficam quase transparentes
function locaisAcidente() {
  const l = [];
  if (cidade.colisao && cidade.colisao.fase === 'batida' && estado.tempo - cidade.colisao.tImpacto < CFG.acidenteSeg) { const C = cidade.linha2.cruz; l.push({ x: X(C.u, C.v), y: Y(C.u, C.v, CFG.viaAltura + 0.5), r: TW * CFG.acidenteRaio }); }
  if (cidade.aviao && cidade.aviao.fase === 'caiu' && estado.tempo - cidade.aviao.tCaiu < CFG.acidenteSeg) { const A = cidade.aviao.alvo; l.push({ x: X(A.u, A.v), y: Y(A.u, A.v, 0.6), r: TW * CFG.acidenteRaio }); }
  return l;
}

// proteção: anel no chão + escudo com contagem regressiva; selo de saúde; indícios viajando
function desenharIndicadores() {
  const acidentes = locaisAcidente();
  for (const s of SETORES) {
    const st = estado.setores[s.id], p = cidade.pos[s.id], e = eff[s.id];

    // balão com o nome da instalação e a saúde efetiva (texto na cor da barra)
    const { x, fs, w, h, top } = geometriaBalao(s);
    const pct = Math.round(e * 100) + '%';
    const corSaude = st.derrubado ? PALETA.alerta : (e > 0.66 ? PALETA.bom : (e > 0.33 ? PALETA.medio : PALETA.alerta));
    const cobre = acidentes.some(q => { const px = limitar(q.x, x - w / 2, x + w / 2), py = limitar(q.y, top, top + h + 7); return Math.hypot(q.x - px, q.y - py) < q.r; });
    drawingContext.globalAlpha = cobre ? CFG.balaoAlphaAcidente : 1;      // não esconde o acidente
    fe(PALETA.painel, 230);
    rect(x - w / 2, top, w, h, 6);
    triangle(x - 5, top + h - 0.5, x + 5, top + h - 0.5, x, top + h + 6);
    textAlign(LEFT, TOP);
    fe(st.derrubado ? PALETA.alerta : PALETA.texto);
    text(s.nome, x - w / 2 + 8, top + 3);
    textAlign(RIGHT, TOP);
    fe(corSaude);
    text(pct, x + w / 2 - 8, top + 3);
    const bw = w - 14, by = top + h - 7;
    fe([40, 50, 78]); rect(x - bw / 2, by, bw, 3.5, 2);
    fe(corSaude);
    rect(x - bw / 2, by, Math.max(0, bw * e), 3.5, 2);
    if (st.recuperando) { fe(PALETA.bom, 230); triangle(x + w / 2 + 4, top + h / 2 + 4, x + w / 2 + 11, top + h / 2 + 4, x + w / 2 + 7.5, top + h / 2 - 3); }

    // contágio recente: etiqueta que some depois de 8 s
    if (!st.derrubado && st.afetadoPor && estado.tempo - st.afetadoPor.t < 8) {
      const k = limitar(8 - (estado.tempo - st.afetadoPor.t), 0, 1);
      const t = 'afetado por ' + SETOR[st.afetadoPor.id].nome.toLowerCase();
      textSize(limitar(fs * 0.8, 9, 12)); textAlign(CENTER, TOP);
      const tw = textWidth(t) + 12, ty = top + h + 9;
      fe(PALETA.alerta, 215 * k); rect(x - tw / 2, ty, tw, fs + 3, 8);
      fe([255, 255, 255], 255 * k); text(t, x, ty + 2);
    }
    drawingContext.globalAlpha = 1;
  }

  // indícios (IoC) viajando entre setores
  const dur = 1.9;
  for (let i = pulsos.length - 1; i >= 0; i--) {
    const q = pulsos[i], t = (estado.tempo - q.t0) / dur;
    if (t > 1) { pulsos.splice(i, 1); continue; }
    const a = cidade.pos[q.de], b = cidade.pos[q.para];
    const x0 = X(a.u, a.v), y0 = Y(a.u, a.v, SETOR[q.de].alt), x1 = X(b.u, b.v), y1 = Y(b.u, b.v, SETOR[q.para].alt);
    const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - TW * 1.6;
    const corP = q.cascata ? PALETA.alerta : PALETA.escudo;
    noFill(); se(corP, 130 * (1 - t)); strokeWeight(Math.max(1, TW * 0.03));
    beginShape();
    for (let k = 0; k <= 14; k++) { const s = k / 14; vertex((1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * cx + s * s * x1, (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * cy + s * s * y1); }
    endShape();
    noStroke();
    fe(q.cascata ? [255, 170, 160] : [200, 225, 255], 255);
    circle((1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1, Math.max(5, TW * 0.14));
  }
}

function desenharFlutuantes() {
  textAlign(CENTER, CENTER);
  textSize(limitar(TW * 0.36, 12, 20));
  for (let i = flutuantes.length - 1; i >= 0; i--) {
    const f = flutuantes[i], t = (estado.tempo - f.t0) / 2.6;
    if (t > 1) { flutuantes.splice(i, 1); continue; }
    fe([0, 0, 0], 160 * (1 - t));
    text(f.texto, X(f.u, f.v) + 1, Y(f.u, f.v, f.z) - t * TW * 0.9 + 1);
    fe(f.cor, 255 * (1 - t * t));
    text(f.texto, X(f.u, f.v), Y(f.u, f.v, f.z) - t * TW * 0.9);
  }
}

// vinheta cresce com o apagão; faixas deslocadas (glitch) quando as comunicações falham
let cacheVin = null, chaveVin = '';
function desenharVinheta() {
  const a = Math.round((0.10 + 0.5 * (1 - eff.ENERGIA)) * 40) / 40;
  const cv = drawingContext.canvas, chave = width + 'x' + height + '|' + a;
  if (chave !== chaveVin) {
    if (!cacheVin) cacheVin = document.createElement('canvas');
    cacheVin.width = cv.width; cacheVin.height = cv.height;
    const c = cacheVin.getContext('2d'), W = cv.width, H = cv.height;
    const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(2,4,14,0)');
    g.addColorStop(1, 'rgba(2,4,14,' + a.toFixed(3) + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    chaveVin = chave;
  }
  drawingContext.save();
  drawingContext.setTransform(1, 0, 0, 1, 0, 0);
  drawingContext.drawImage(cacheVin, 0, 0);
  drawingContext.restore();
}

// EFEITO DE APAGÃO (pós-processamento da imagem): quanto mais o país cai, mais a tela ganha
// ruído de TV, linhas de varredura, imagem "fantasma" (aberração), rasgos horizontais.
let texGrao = null, texLinhas = null;
function criarTexturasApagao() {
  const g = document.createElement('canvas'); g.width = g.height = 128;
  const c = g.getContext('2d'), im = c.createImageData(128, 128);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  c.putImageData(im, 0, 0); texGrao = g;
  const l = document.createElement('canvas'); l.width = 1; l.height = 3;
  const lc = l.getContext('2d'); lc.fillStyle = '#000'; lc.fillRect(0, 0, 1, 1); texLinhas = l;
}

function intensidadeApagao() {
  return estado.zerou ? 1 : limitar((CFG.apagaoInicio - mediaPais(eff)) / CFG.apagaoInicio, 0, 1);
}

function desenharApagao() {
  if (!CHEATS.apagao) return;
  const ap = intensidadeApagao();
  if (ap < 0.03) return;
  if (!texGrao) criarTexturasApagao();
  const ctx = drawingContext, cv = ctx.canvas, W = cv.width, H = cv.height, pd = W / width;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // 1) imagem fantasma: cópia da cena deslocada para o lado (como cores desalinhadas)
  if (ap > 0.2) {
    const dx = ap * CFG.apagaoDeslocamento * pd * (1 + 0.5 * Math.sin(relogio * 7));
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = CFG.apagaoFantasma * ap;
    ctx.drawImage(cv, (frameCount % 2 ? dx : -dx), 0);          // uma cópia por quadro, alternando o lado (barato e parece vibração)
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  // 2) rasgo horizontal ocasional (a imagem "escorrega" numa faixa)
  if (ap > 0.45 && Math.random() < (ap - 0.4) * 0.3) {
    const h = (6 + Math.random() * 28) * pd, y = Math.random() * (H - h), dx = (Math.random() - 0.5) * 60 * ap * pd;
    ctx.drawImage(cv, 0, y, W, h, dx, y, W, h);
  }
  // 3) ruído de TV: textura aleatória deslocada a cada quadro
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = CFG.apagaoGrao * ap;
  ctx.translate(-Math.random() * 128, -Math.random() * 128);
  ctx.fillStyle = ctx.createPattern(texGrao, 'repeat');
  ctx.fillRect(0, 0, W + 128, H + 128);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // 4) linhas de varredura
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = CFG.apagaoLinhas * ap;
  ctx.scale(1, pd);
  ctx.fillStyle = ctx.createPattern(texLinhas, 'repeat');
  ctx.fillRect(0, 0, W, H / pd);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.restore();
}

// glitch discreto, só na interface (nunca no mapa): poucos 0/1 e linhas finas e suaves
function intensidadeGlitch() {
  return limitar((0.7 - eff.COMUNICACOES) * 2.2, 0, 1) + (estado.zerou ? 0.4 : 0);
}

function foraDoMapa(x, y) {   // true se o ponto da tela está fora do losango da cidade
  if (colW > 0 && x > width - colW - 8 && y > topoH - 10) return false;   // não sobre o diário
  const q = inverso(x, y, 0), u = q.u, v = q.v;
  return u < -1 || u > cidade.GU + 1 || v < -1 || v > cidade.GV + 1;
}

// glitch nas bordas da tela (fora do mapa): só linhas finas coloridas, deslocadas. Nunca sobre a cidade.
function desenharGlitchUI() {
  const g = limitar(intensidadeGlitch(), 0, 1.5);
  if (g <= 0.05) return;
  const passo = Math.floor(frameCount / 7);
  const n = 3 + Math.floor(g * 7);
  for (let k = 0; k < n; k++) {
    const y = hash(passo, k + 1) * (height - barraH), w = 40 + hash(passo, k + 9) * 220 * (0.4 + g * 0.6);
    const x = hash(passo, k + 17) < 0.5 ? hash(passo, k + 3) * 160 : width - w - hash(passo, k + 5) * 160;
    if (!foraDoMapa(x + w / 2, y) || !foraDoMapa(x, y) || !foraDoMapa(x + w, y)) continue;
    const cor = hash(passo, k) < 0.4 ? [90, 220, 255] : (hash(passo, k) < 0.7 ? PALETA.alerta : [255, 90, 220]);
    fe(cor, 60 + 60 * Math.min(g, 1));
    rect(x, y, w, 1 + Math.floor(hash(passo, k + 30) * 3));
  }
}

// ---------------------------------------------------------------------------
// INTERFACE: topo mínimo, barra de ataques, dica e tela de final
// ---------------------------------------------------------------------------
let cartoes = [], infos = [];
let botaoAuto = null, botaoReiniciar = null, controlesSom = [], controleAtivo = null;

function desenharTopo() {
  noStroke();
  textAlign(LEFT, TOP);
  fe(PALETA.texto);
  textSize(16);
  text('17 DE NOVEMBRO', 14, 12);
  if (intensidadeGlitch() > 0.4) { fe([90, 220, 255], 55); text('17 DE NOVEMBRO', 15, 12); fe(PALETA.alerta, 40); text('17 DE NOVEMBRO', 13, 12); }
  const pct = Math.round(mediaPais(eff) * 100);
  fe(PALETA.suave);
  textSize(12);
  text('país funcionando: ' + pct + '%', 14, 32);
  botaoReiniciar = { x: 14, y: 52, w: 118, h: 22 };      // reinicia com um mapa novo
  const sobreR = dentro(botaoReiniciar, mouseX, mouseY);
  fe(sobreR ? [44, 60, 100] : PALETA.cartao); rect(14, 52, 118, 22, 11);
  fe(PALETA.texto); textAlign(CENTER, CENTER); textSize(11.5);
  text('↻ Reiniciar (R)', 14 + 59, 63.5);
  textAlign(LEFT, TOP); textSize(12); fe(PALETA.suave);
  textAlign(LEFT, TOP);
  // botão: ativar/desativar autorrecuperação
  const tw = 214, tx = width - tw - 14, ty = 12;     // (o botão de som, logo abaixo, mostra o nome de um mp3 que não carregou)
  botaoAuto = { x: tx, y: ty, w: tw, h: 22 };
  fe(PALETA.cartao); rect(tx, ty, tw, 22, 11);
  fe(estado.autoRec ? PALETA.bom : [90, 100, 130]); circle(tx + 13, ty + 11, 9);
  fe(PALETA.texto);
  textAlign(LEFT, CENTER);
  textSize(11.5);
  text('Autorrecuperação: ' + (estado.autoRec ? 'ligada' : 'desligada') , tx + 24, ty + 12);
  textAlign(LEFT, TOP);
  // controles deslizantes de volume: música e efeitos sonoros (se um mp3 não carregar, o nome dele aparece embaixo)
  const itens = [['Música', 'volMusica'], ['Efeitos', 'volEfeito']];
  controlesSom = [];
  itens.forEach((it, i) => {
    const y = ty + 28 + i * 28, x0 = tx + 66, x1 = tx + tw - 16;
    controlesSom.push({ k: it[1], x: tx, y: y, w: tw, h: 22, x0: x0, x1: x1 });
    fe(PALETA.cartao); rect(tx, y, tw, 22, 11);
    fe(PALETA.texto); textAlign(LEFT, CENTER); textSize(11.5);
    text(it[0], tx + 12, y + 12);
    fe([60, 72, 110]); rect(x0, y + 9, x1 - x0, 4, 2);                  // trilho
    fe(SOM[it[1]] > 0 ? PALETA.bom : [90, 100, 130]); rect(x0, y + 9, (x1 - x0) * SOM[it[1]], 4, 2);   // parte preenchida
    fe(PALETA.texto); circle(x0 + (x1 - x0) * SOM[it[1]], y + 11, 12);  // botão que desliza
  });
  if (SOM.problema) { fe(PALETA.alerta); textAlign(RIGHT, TOP); textSize(11); text('não achei ' + SOM.problema, width - 14, ty + 28 + 56); }
  textAlign(LEFT, TOP);
}

// ajusta o volume conforme a posição do mouse sobre o trilho
function ajustarVolume(c) {
  SOM[c.k] = limitar((mouseX - c.x0) / (c.x1 - c.x0), 0, 1);
}

function quebrar(txt, w) {
  const out = [];
  let cur = '';
  for (const pal of txt.split(' ')) {
    const t = cur ? cur + ' ' + pal : pal;
    if (textWidth(t) > w && cur) { out.push(cur); cur = pal; } else cur = t;
  }
  out.push(cur);
  return out;
}

// diário: coluna da direita; cada ação é um bloco (palavra-título, detalhes), as mais novas em cima
function desenharDiario() {
  if (colW <= 0) return;
  const x = width - colW - 8, y = topoH + 6, w = colW, h = height - barraH - y - 8;
  noStroke();
  fe(PALETA.suave); textAlign(LEFT, TOP); textSize(11);
  text('DIÁRIO', x + 12, y + 10);
  let yy = y + 30;
  for (let i = 0; i < diario.length; i++) {
    const d = diario[i];
    const larg = w - 36;
    textSize(12);
    const linhas = [];
    for (const l of d.linhas) for (const q of quebrar(l, larg - 8)) linhas.push(q);
    const hh = 22 + linhas.length * 14 + 4;
    if (yy + hh > y + h - 4) break;
    const a = i === 0 ? 255 : (i < 5 ? 235 : 170);
    fe(PALETA.cartao, a * 0.9); rect(x + 10, yy, larg + 6, hh - 4, 5);
    fe(d.cor, a); rect(x + 10, yy, 3, hh - 4, 2);
    textSize(11);
    text(d.titulo, x + 20, yy + 5);
    const seg = Math.floor(d.t), mm = String(Math.floor(seg / 60)).padStart(2, '0'), ss = String(seg % 60).padStart(2, '0');
    fe(PALETA.suave, a * 0.8); textAlign(RIGHT, TOP); textSize(10); text(mm + ':' + ss, x + w - 14, yy + 6); textAlign(LEFT, TOP);
    textSize(12);
    fe(PALETA.texto, a);
    linhas.forEach((l, k) => text(l, x + 20, yy + 20 + k * 14));
    yy += hh;
  }
}

function glifoAtaque(id, x, y, r, ativo) {
  push();
  translate(x, y);
  noFill(); se(PALETA.texto, ativo === false ? 110 : 255); strokeWeight(2);
  switch (id) {
    case 'SOCIAL': rect(-r, -r * 0.65, r * 2, r * 1.3, 2); line(-r, -r * 0.65, 0, r * 0.1); line(r, -r * 0.65, 0, r * 0.1); break;
    case 'SEQUESTRO': rect(-r * 0.9, -r * 0.8, r * 1.8, r * 1.6, 3); circle(0, -r * 0.2, r * 0.55); line(0, r * 0.07, 0, r * 0.5); line(-r * 0.9, r * 1.05, r * 0.9, r * 1.05); break;   // cofre de dados (diferente do cadeado das técnicas bloqueadas)
    case 'SOBRECARGA': for (let k = -1; k <= 1; k++) line(-r, k * r * 0.6, -r * 0.2, k * r * 0.2); circle(r * 0.3, 0, r * 0.9); break;
    case 'SABOTAGEM': circle(0, 0, r * 1.1); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); } break;
    case 'INVASAO': circle(-r * 0.45, 0, r * 0.9); line(-r * 0.05, 0, r, 0); line(r * 0.6, 0, r * 0.6, r * 0.4); line(r * 0.9, 0, r * 0.9, r * 0.4); break;
    case 'FRAUDE': rect(-r * 0.6, -r * 0.85, r * 1.2, r * 1.7, 2); line(-r * 0.3, -r * 0.4, r * 0.3, -r * 0.4); line(-r * 0.3, 0, r * 0.3, 0); line(-r * 0.3, r * 0.4, r * 0.05, r * 0.4); break;
    case 'WIPER': rect(-r * 0.9, -r * 0.7, r * 1.8, r * 1.4, 3); line(-r * 0.45, -r * 0.35, r * 0.45, r * 0.35); line(-r * 0.45, r * 0.35, r * 0.45, -r * 0.35); line(-r * 0.9, r * 0.05, -r * 0.55, r * 0.05); break;
    case 'SINAL': line(0, -r * 0.2, 0, r); arc(0, -r * 0.2, r * 1.0, r * 1.0, Math.PI * 1.1, Math.PI * 1.9); arc(0, -r * 0.2, r * 1.7, r * 1.7, Math.PI * 1.15, Math.PI * 1.85); line(-r * 0.7, r * 0.2, r * 0.7, -r * 0.6); break;
    case 'CADEADO': rect(-r * 0.7, -r * 0.1, r * 1.4, r * 0.95, 2); arc(0, -r * 0.1, r * 1.0, r * 1.2, Math.PI, 0); break;
  }
  pop();
}

function desenharBarra() {
  const y0 = height - barraH, descH = width < 700 ? 32 : 18;
  noStroke();
  fe(PALETA.painel, 245);
  rect(0, y0, width, barraH);
  fe([255, 255, 255], 18);
  rect(0, y0, width, 1);

  let foco = ataqueSel >= 0 ? ataqueSel : -1;
  const sobre = cartoes.find(c => dentro(c, mouseX, mouseY));
  if (sobre) foco = sobre.k;
  textAlign(CENTER, TOP);
  textSize(limitar(width * 0.012, 11, 14));
  const nd = contarDescobertas();
  if (foco >= 0 && !liberado(ATAQUES[foco])) {
    fe(PALETA.suave);
    text('Técnica avançada. É liberada com expertise: teste mais combinações de ataque e alvo (' + nd + '/' + ATAQUES[foco].exige + ').', 10, y0 + 6, width - 20, descH);
  } else if (foco >= 0 && estado.cargas[ATAQUES[foco].id] <= 0) {
    fe(PALETA.alerta);
    text('Sem cargas. Comprar uma custa ' + CFG.pausaCompra + ' s parado: as defesas se recuperam (+' + Math.round(CFG.recuperaCompra * 100) + '%) e uma infraestrutura perdida volta com ' + Math.round(CFG.reativaSaude * 100) + '% de saúde.', 10, y0 + 6, width - 20, descH);
  } else if (foco >= 0) {
    const a = ATAQUES[foco], d = estado.descobertas[a.id] || {};
    const achados = SETORES.filter(q => d[q.id]);
    if (!achados.length) { fe(PALETA.suave); text('Ainda não testado.', 10, y0 + 6, width - 20, descH); }
    else desenharChipsDescobertas(achados, d, y0);
  } else {
    fe(PALETA.suave);
    text(estado.acaoEm > 1.5 ? 'Comprando ferramentas... as defesas estão se recuperando.' : (estado.dica ? 'Escolha um ataque abaixo e depois clique em um prédio da cidade. As técnicas bloqueadas são liberadas conforme você testa combinações.' : (estado.autoRec ? 'O que não cai se recupera aos poucos. Uma infraestrutura em 0% está perdida.' : 'Autorrecuperação desligada: o estrago permanece.')), 10, y0 + 6, width - 20, descH);
  }

  const vis = ATAQUES.map((a, i) => i), n = vis.length, gap = 8, m = 10;
  const cw = Math.min(140, (width - 2 * m - (n - 1) * gap) / n);
  const ch = barraH - descH - 16;
  const x0 = (width - (cw * n + gap * (n - 1))) / 2;
  cartoes = []; infos = [];
  vis.forEach((k, idx) => {
    const x = x0 + idx * (cw + gap), y = y0 + descH + 8;
    cartoes.push({ x, y, w: cw, h: ch, k });
    const a = ATAQUES[k], sel = ataqueSel === k, lib = liberado(a);
    const cargas = estado.cargas[a.id];
    fe(sel ? [44, 60, 100] : PALETA.cartao, lib ? (cargas > 0 ? 255 : 200) : 150);
    rect(x, y, cw, ch, 8);
    if (sel) { noFill(); se(PALETA.destaque, 255); strokeWeight(2); rect(x, y, cw, ch, 8); noStroke(); }
    if (lib && cargas <= 0) { noFill(); se(PALETA.alerta, 150); strokeWeight(1.5); rect(x, y, cw, ch, 8); noStroke(); }
    if (lib && cargas <= 0) {          // sem carga: em vez do símbolo, a frase em vermelho
      fe(PALETA.alerta); textAlign(CENTER, CENTER); textSize(limitar(cw * 0.1, 9, 12)); textStyle(BOLD);
      text('comprar carga', x + cw / 2, y + ch * 0.32); textStyle(NORMAL);
    } else glifoAtaque(lib ? a.id : 'CADEADO', x + cw / 2, y + ch * 0.32, Math.min(ch * 0.19, 13), lib && cargas > 0);
    fe(!lib ? PALETA.suave : PALETA.texto, 255);
    textAlign(CENTER, TOP);
    textSize(limitar(cw * 0.1, 9, 12));
    text(!lib ? 'Bloqueada' : a.nome, x + 4, y + ch * 0.55, cw - 8, ch * 0.28);
    fe(PALETA.suave);
    textAlign(LEFT, TOP);
    textSize(10);
    text(String(k + 1), x + 6, y + 4);
    if (lib) {                           // (i): passe o mouse para ler a explicação da técnica
      const ib = { x: x + cw - 21, y: y + 4, w: 17, h: 17, k };
      infos.push(ib);
      const hv = dentro(ib, mouseX, mouseY);
      fe(hv ? PALETA.destaque : [60, 74, 112]); circle(ib.x + 8.5, ib.y + 8.5, 15);
      fe(hv ? [20, 24, 40] : PALETA.texto); textAlign(CENTER, CENTER); textSize(11); textStyle(BOLD);
      text('i', ib.x + 8.5, ib.y + 9); textStyle(NORMAL);
      textAlign(LEFT, TOP);
    }
    if (lib) {   // cargas restantes como bolinhas
      const r = 3.2, sp = 9, tot = a.cargas, x1 = x + cw / 2 - (tot - 1) * sp / 2;
      for (let i = 0; i < tot; i++) { fe(i < cargas ? PALETA.destaque : [50, 60, 90]); circle(x1 + i * sp, y + ch - 8, r * 2); }
    } else {
      textAlign(CENTER, TOP); textSize(9.5); fe(PALETA.suave);
      text('expertise ' + Math.min(nd, a.exige) + '/' + a.exige, x, y + ch - 17, cw, 12);
    }
  });
}

// cartões coloridos, só com o texto, acima da barra: COMUNICAÇÕES: EFICAZ | ENERGIA: POUCO EFICAZ
function desenharChipsDescobertas(achados, d, y0) {
  const cores = { 'muito eficaz': [214, 72, 72], 'eficaz': [232, 168, 48], 'pouco eficaz': [90, 104, 140] };
  const fs = limitar(width * 0.0095, 10, 12.5);
  textSize(fs);
  const itens = achados.map(q => ({ t: (q.nome + ': ' + d[q.id]).toUpperCase(), c: cores[d[q.id]] }));
  itens.forEach(i => { i.w = textWidth(i.t) + 18; });
  const maxW = width - 40, hh = fs + 10, gap = 6;
  const linhas = [[]];
  let acc = 0;
  for (const i of itens) {
    if (acc + i.w > maxW && linhas[linhas.length - 1].length) { linhas.push([]); acc = 0; }
    linhas[linhas.length - 1].push(i); acc += i.w + gap;
  }
  let y = y0 - 8 - linhas.length * (hh + 4);
  textAlign(CENTER, CENTER);
  for (const L of linhas) {
    const tot = L.reduce((a, i) => a + i.w + gap, -gap);
    let x = (width - tot) / 2;
    for (const i of L) {
      fe(i.c, 245); rect(x, y, i.w, hh, hh / 2);
      fe([255, 255, 255], 255); text(i.t, x + i.w / 2, y + hh / 2 + 0.5);
      x += i.w + gap;
    }
    y += hh + 4;
  }
}

function dentro(z, mx, my) { return mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h; }

function desenharInfoTecnica() {
  const ib = infos.find(i => dentro(i, mouseX, mouseY));
  if (!ib) return;
  const a = ATAQUES[ib.k];
  const pw = Math.min(340, width - 20), fs = 12.5;
  textWrap(WORD); textSize(fs);
  const linhas = [];
  textoInfo(a).split('\n').forEach(par => { if (!par) linhas.push(''); else quebrar(par, pw - 24).forEach(l => linhas.push(l)); });
  const h = 12 + 22 + linhas.length * (fs + 4) + 10;
  const x = limitar(ib.x + ib.w / 2 - pw / 2, 6, width - pw - 6), y = height - barraH - h - 6;
  noStroke();
  fe(PALETA.painel, 245); rect(x, y, pw, h, 8);
  noFill(); se(PALETA.destaque, 160); strokeWeight(1); rect(x, y, pw, h, 8); noStroke();
  textAlign(LEFT, TOP);
  fe(PALETA.destaque); textSize(13.5); textStyle(BOLD); text(a.nome, x + 12, y + 10); textStyle(NORMAL);
  textSize(fs); fe([210, 218, 238]);
  linhas.forEach((l, i) => text(l, x + 12, y + 34 + i * (fs + 4)));
}

function desenharBanner() {
  const t = estado.tempo - banner.t0;
  if (t > 4) return;
  const a = limitar(Math.min(t * 4, (4 - t) * 2), 0, 1);
  textSize(limitar(width * 0.014, 12, 16));
  textAlign(CENTER, CENTER);
  const w = Math.min(width - 20, textWidth(banner.texto) + 36);
  fe(PALETA.painel, 235 * a); rect(width / 2 - w / 2, topoH + 8, w, 32, 8);
  fe(PALETA.bom, 255 * a);
  text(banner.texto, width / 2, topoH + 24);
}

function desenharTooltip() {
  const id = setorSob(mouseX, mouseY);
  if (!id || mouseY > height - barraH) return;
  const st = estado.setores[id];
  const linhas = [];   // nome e porcentagem já aparecem no mapa
  if (st.derrubado) linhas.push('fora de serviço: perdido para sempre');
  if (st.protecao > 0) linhas.push('equipe de plantão: invulnerável por ' + Math.ceil(st.protecao) + ' s');
  if (st.recuperando) linhas.push('se recuperando');
  if (ataqueSel >= 0) { const nv = (estado.descobertas[ATAQUES[ataqueSel].id] || {})[id]; if (nv) linhas.push('este ataque aqui: ' + nv); }
  if (!linhas.length) return;
  textSize(12);
  textAlign(LEFT, TOP);
  let w = 0;
  for (const l of linhas) w = Math.max(w, textWidth(l));
  w += 16;
  const h = linhas.length * 16 + 8;
  const x = Math.min(mouseX + 14, width - w - 6), y = Math.max(6, mouseY - h - 8);
  fe(PALETA.painel, 235); rect(x, y, w, h, 5);
  linhas.forEach((l, i) => { fe(PALETA.suave); text(l, x + 8, y + 6 + i * 16); });
}

function textosFim() {
  return [
    'Em ' + estado.ataques + ' ataques, o país inteiro ficou no escuro. Energia, internet, água e hospitais foram juntos.',
    'Era só um boato, mas ninguém combinou isso com o atacante...'
  ];
}

// mesmo estilo da tela inicial: título, parágrafos à esquerda e a frase final centralizada, em destaque e com sarcasmo
function desenharFim() {
  noStroke();
  fe([2, 4, 12], 225);
  rect(0, 0, width, height);
  const pw = Math.min(width - 40, 760), x0 = (width - pw) / 2;
  const fsT = limitar(width * 0.07, 36, 84), fsB = limitar(width * 0.0155, 14, 19), fsE = fsB * 1.45;
  const txt = textosFim();
  textWrap(WORD);
  const ult = txt.length - 1;                       // o último bloco é a frase de destaque
  const blocos = txt.map((t, i) => { textSize(i === ult ? fsE : fsB); return quebrar(t, pw); });
  const hL = (i) => (i === ult ? fsE : fsB) * 1.5;
  const esp = (i) => fsB * (i === ult - 1 ? 1.6 : 0.8);
  const hCorpo = blocos.reduce((a, b, i) => a + b.length * hL(i) + esp(i), 0);
  let y = Math.max(30, (height - (fsT * 1.2 + hCorpo + 40)) / 2);
  textAlign(LEFT, TOP);
  fe(PALETA.alerta); textSize(fsT); textStyle(BOLD); textAlign(CENTER, TOP);
  text('APAGÃO TOTAL', x0 + pw / 2, y); textStyle(NORMAL); textAlign(LEFT, TOP); y += fsT * 1.2;
  blocos.forEach((ls, i) => {
    if (i === ult) {
      textAlign(CENTER, TOP); textSize(fsE); textStyle(BOLD); fe([255, 214, 150]);
      ls.forEach((l, j) => text(l, x0 + pw / 2, y + j * hL(i)));
      textStyle(NORMAL); textAlign(LEFT, TOP);
    } else {
      textAlign(CENTER, TOP); textSize(fsB); fe([196, 204, 226]);
      ls.forEach((l, j) => text(l, x0 + pw / 2, y + j * hL(i)));
    }
    y += ls.length * hL(i) + esp(i);
  });
  textAlign(CENTER, TOP); textSize(limitar(width * 0.0145, 12, 17)); fe(PALETA.suave);
  text('clique para continuar observando  ·  R para recomeçar', width / 2, y + 14);
}

// ---------------------------------------------------------------------------
// INTERAÇÃO
// ---------------------------------------------------------------------------
function setorSob(mx, my) {
  if (!cidade) return null;
  const alvos = SETORES.map(q => ({ id: q.id, u: cidade.pos[q.id].u, v: cidade.pos[q.id].v, m: CFG.predioMeio, alt: q.alt }))
    .concat(cidade.anexos.map(a => ({ id: a.id, u: a.cu, v: a.cv, m: a.m, alt: a.alt })));
  alvos.sort((a, b) => K(b.u, b.v) - K(a.u, a.v));
  for (const t of alvos) {
    for (let z = 0; z <= t.alt + 0.01; z += 0.35) {
      const q = inverso(mx, my, z);
      if (Math.abs(q.u - t.u) <= t.m && Math.abs(q.v - t.v) <= t.m) return t.id;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// NOTÍCIAS DE ÚLTIMA HORA: como um telejornal, o jogo é interrompido para anunciar o que está acontecendo.
// O jogador só lê e continua (o ponto de vista é do atacante). Algumas notícias já trazem consequências, sem aviso.
// 'quando' olha o estado da cidade; cada notícia aparece no máximo uma vez por partida.
// ---------------------------------------------------------------------------
function ajustar(id, d) { const st = estado.setores[id]; if (!st.derrubado) st.base = limitar(st.base + d, 0.03, 1); }    // nunca derruba: só desgasta
function reforcar(ids, seg) { for (const id of ids) { const st = estado.setores[id]; if (!st.derrubado) st.protecao = Math.max(st.protecao, seg); } }

const NOTICIAS = [
  { id: 'voos', quando: () => eff.TRANSPORTE < 0.75 || eff.COMUNICACOES < 0.75,
    texto: 'Autoridades monitoram o movimento de voos na região.',
    efeito: () => { estado.flags.aviaoPendente = true; } },
  { id: 'ambulancias', quando: () => eff.SAUDE < 0.55,
    texto: 'Hospitais relatam aumento na procura por atendimento.',
    som: 'protesto', efeito: () => { ajustar('SAUDE', -0.05); estado.flags.protesto = true; } },     // o protesto toca aqui (uma vez só)
  { id: 'saques', quando: () => eff.FINANCAS < 0.65,
    texto: 'Bancos registram instabilidade em algumas operações.',
    efeito: () => { estado.flags.panico = true; } },
  { id: 'reator', quando: () => eff.NUCLEAR < 0.6 && eff.ENERGIA < 0.75,
    texto: 'Técnicos acompanham de perto a operação da usina nuclear.',
    efeito: () => ajustar('NUCLEAR', -0.08) },
  { id: 'pronunciamento', quando: () => eff.GOVERNO < 0.65 && eff.COMUNICACOES < 0.75,
    texto: 'Governo faz reunião de emergência para avaliar a situação.',
    efeito: () => { estado.flags.panico = true; } },
  { id: 'agua', quando: () => eff.AGUA < 0.5,
    texto: 'Moradores relatam oscilação no abastecimento de água.',
    efeito: () => { ajustar('AGUA', -0.04); ajustar('SAUDE', -0.04); } },
  { id: 'autoria', quando: () => estado.ataques >= 14,
    texto: 'Autoridades investigam a origem das falhas.',
    efeito: () => reforcar(SETORES.map(q => q.id), 8) }
];

let noticia = { aberta: false, def: null, botao: null, t0: 0 };

// notícia de um evento que acabou de acontecer (aparece depois de alguns segundos, para dar tempo de ver a cena)
function agendarNoticia(def, atraso) {
  estado.filaNoticias = estado.filaNoticias || [];
  estado.filaNoticias.push({ def, em: estado.tempo + atraso });
}

function abrirNoticia(def) {
  noticia = { aberta: true, def, botao: null, t0: estado.tempo };
  registrar('NOTÍCIA', [def.texto], PALETA.alerta);
  if (def.som) somTocar(def.som);
  if (def.efeito) def.efeito();
}

function verificarNoticias() {
  if (noticia.aberta && estado.tempo - noticia.t0 > CFG.noticiaSeg) noticia.aberta = false;   // some sozinha
  if (noticia.aberta || estado.mostrarFim) return;
  const fila = estado.filaNoticias || [];
  if (fila.length && estado.tempo >= fila[0].em) { abrirNoticia(fila.shift().def); return; }
  if (estado.zerou) return;
  estado.noticiasFeitas = estado.noticiasFeitas || [];
  if (estado.noticiasFeitas.length >= CFG.noticiasMax) return;
  if (estado.ultimaNoticia !== undefined && estado.tempo - estado.ultimaNoticia < CFG.noticiaIntervalo) return;
  const n = NOTICIAS.find(q => estado.noticiasFeitas.indexOf(q.id) < 0 && q.quando());
  if (!n) return;
  estado.noticiasFeitas.push(n.id);
  estado.ultimaNoticia = estado.tempo;
  abrirNoticia(n);
}

// faixa única, na largura da tela, logo acima da barra de ataques: parte vermelha "NOTÍCIAS" e parte preta com uma frase.
// O jogo continua rodando; a faixa some sozinha (ou ao clicar nela).
function desenharNoticia() {
  const n = noticia.def, h = 34, y = height - barraH - h, tag = limitar(width * 0.1, 96, 150);
  const prog = limitar((estado.tempo - noticia.t0) / CFG.noticiaSeg, 0, 1);
  noStroke(); fe([6, 8, 16], 245); rect(0, y, width, h);
  fe(PALETA.alerta); rect(0, y, tag, h);
  fe([255, 255, 255], Math.sin(relogio * 6) > 0 ? 255 : 90); circle(14, y + h / 2, 8);
  fe([255, 255, 255]); textAlign(LEFT, CENTER); textSize(limitar(width * 0.011, 12, 15)); textStyle(BOLD); text('NOTÍCIAS', 28, y + h / 2 + 1); textStyle(NORMAL);
  textSize(limitar(width * 0.0125, 13, 16)); fe([226, 232, 246]); text(n.texto, tag + 16, y + h / 2 + 1);
  fe([255, 255, 255], 45); rect(tag, y + h - 2, (width - tag) * (1 - prog), 2);                // tempo restante
  noticia.rect = { x: 0, y, w: width, h };
  textAlign(LEFT, TOP);
}

// ---------------------------------------------------------------------------
// MENU SECRETO: um quadradinho quase transparente no canto inferior direito; segure 3 segundos
// ---------------------------------------------------------------------------
const segredo = { aberto: false, pressionando: false, t0: 0, itens: [], fechar: null };
const CHEATS_ITENS = [
  ['hitkill', 'Derrubar com um golpe (hit kill)'],
  ['liberar', 'Liberar todas as técnicas'],
  ['cargas',  'Cargas infinitas'],
  ['apagao',  'Efeito visual de apagão']
];
function botaoSegredo() { const t = CFG.segredoLado; return { x: width - t - 6, y: height - barraH - t - 6, w: t, h: t }; }   // logo acima da barra de ataques

function atualizarSegredo() {
  if (!segredo.pressionando) return;
  if (!mouseIsPressed || !dentro(botaoSegredo(), mouseX, mouseY)) { segredo.pressionando = false; return; }
  if (relogio - segredo.t0 >= CFG.segredoSeg) { segredo.aberto = true; segredo.pressionando = false; ataqueSel = -1; }
}

function desenharBotaoSegredo() {
  const b = botaoSegredo();
  const prog = segredo.pressionando ? limitar((relogio - segredo.t0) / CFG.segredoSeg, 0, 1) : 0;
  noStroke(); fe([150, 156, 172], 26 + 70 * prog);
  rect(b.x, b.y, b.w, b.h, 3);
}

function desenharSegredo() {
  noStroke(); fe([2, 4, 12], 240); rect(0, 0, width, height);
  textWrap(WORD);
  const bw = Math.min(width - 40, 420);
  textAlign(CENTER, TOP); textStyle(BOLD); fe([255, 214, 150]); textSize(limitar(width * 0.034, 22, 42));
  text('Ei, não era para você achar isso.', width / 2 - bw / 2, height * 0.22, bw);
  textStyle(NORMAL); fe(PALETA.suave); textSize(limitar(width * 0.0125, 12, 15));
  segredo.itens = [];
  let y = height * 0.22 + limitar(width * 0.034, 22, 42) * 2.7 + 50;
  const ih = 46;
  for (const it of CHEATS_ITENS) {
    const r = { x: width / 2 - bw / 2, y, w: bw, h: ih, k: it[0] };
    segredo.itens.push(r);
    const on = CHEATS[it[0]], hv = dentro(r, mouseX, mouseY);
    fe(hv ? [40, 54, 92] : PALETA.cartao); rect(r.x, r.y, r.w, r.h, 10);
    fe(PALETA.texto); textAlign(LEFT, CENTER); textSize(15); text(it[1], r.x + 16, r.y + ih / 2 + 1);
    fe(on ? PALETA.bom : [90, 100, 130]); rect(r.x + r.w - 62, r.y + 11, 46, 24, 12);
    fe([255, 255, 255]); circle(r.x + r.w - (on ? 27 : 51), r.y + 23, 18);
    y += ih + 10;
  }
  segredo.fechar = { x: width / 2 - 70, y: y + 14, w: 140, h: 38 };
  const hv = dentro(segredo.fechar, mouseX, mouseY);
  fe(hv ? [255, 120, 110] : PALETA.alerta); rect(segredo.fechar.x, segredo.fechar.y, 140, 38, 10);
  fe([255, 255, 255]); textAlign(CENTER, CENTER); textSize(15); text('Fechar', width / 2, segredo.fechar.y + 20);
  textAlign(LEFT, TOP);
  cursor(ARROW);
}

function tratarCliqueSegredo() {
  for (const r of segredo.itens) if (dentro(r, mouseX, mouseY)) { CHEATS[r.k] = !CHEATS[r.k]; return; }
  if (segredo.fechar && dentro(segredo.fechar, mouseX, mouseY)) segredo.aberto = false;
}

let arrasto = null;
function mousePressed() {
  somDestravar();
  if (fase === 'intro') { tratarCliqueIntro(); return; }
  if (segredo.aberto) { tratarCliqueSegredo(); return; }
  if (dentro(botaoSegredo(), mouseX, mouseY)) { segredo.pressionando = true; segredo.t0 = relogio; return; }
  if (noticia.aberta && noticia.rect && dentro(noticia.rect, mouseX, mouseY)) { noticia.aberta = false; return; }   // clicar na faixa a dispensa
  if (estado.mostrarFim) { estado.mostrarFim = false; return; }
  if (botaoReiniciar && dentro(botaoReiniciar, mouseX, mouseY)) { reiniciar(); return; }
  if (botaoAuto && dentro(botaoAuto, mouseX, mouseY)) { alternarAutoRec(); return; }
  for (const c of controlesSom) if (dentro(c, mouseX, mouseY)) { controleAtivo = c; ajustarVolume(c); return; }
  if (infos.some(i => dentro(i, mouseX, mouseY))) return;      // clicar no (i) não escolhe a técnica
  for (const c of cartoes) {
    if (dentro(c, mouseX, mouseY)) {
      const at = ATAQUES[c.k];
      if (!liberado(at)) avisar('Técnica bloqueada: teste mais combinações de ataque e alvo (' + contarDescobertas() + '/' + at.exige + ').');
      else if (estado.cargas[at.id] <= 0) comprarCarga(at);
      else ataqueSel = (ataqueSel === c.k) ? -1 : c.k;
      return;
    }
  }
  if (mouseY > height - barraH) return;
  arrasto = { x: mouseX, y: mouseY, px: pan.x, py: pan.y, moveu: false };
}

function mouseDragged() {
  if (segredo.aberto) return;
  if (controleAtivo) { ajustarVolume(controleAtivo); return; }
  if (fase === 'intro' || !arrasto) return;
  if (Math.hypot(mouseX - arrasto.x, mouseY - arrasto.y) > 6) arrasto.moveu = true;
  if (arrasto.moveu) { pan.x = arrasto.px + mouseX - arrasto.x; pan.y = arrasto.py + mouseY - arrasto.y; }
}

function mouseReleased() {
  segredo.pressionando = false;
  if (controleAtivo) { controleAtivo = null; return; }
  if (!arrasto) return;
  const a = arrasto;
  arrasto = null;
  if (a.moveu) return;
  const id = setorSob(mouseX, mouseY);
  if (id && ataqueSel >= 0) executarAtaque(ATAQUES[ataqueSel], id);
  else if (id) flutuar('escolha um ataque na barra', PALETA.suave, cidade.pos[id].u, cidade.pos[id].v, SETOR[id].alt + 0.5);
}

function mouseWheel(ev) {
  if (fase === 'intro' || segredo.aberto) return;
  if (mouseY > height - barraH || (colW > 0 && mouseX > width - colW - 8)) return;
  const q0 = inverso(mouseX, mouseY, 0), u0 = q0.u, v0 = q0.v;   // ponto do mundo sob o mouse
  zoom = limitar(zoom * Math.exp(-ev.delta * 0.0012), CFG.zoomMin, CFG.zoomMax);
  calcularLayout();
  pan.x += mouseX - X(u0, v0); pan.y += mouseY - Y(u0, v0, 0);
  calcularLayout();
  return false;
}

function keyPressed() {
  somDestravar();
  if (fase === 'intro') { if (key === 'Enter' || keyCode === 13 || key === ' ') iniciar(); return false; }
  if (segredo.aberto) { if (key === 'Escape' || keyCode === 27) segredo.aberto = false; return false; }
  if (key === 'r' || key === 'R') { reiniciar(); return; }
  if (key === '0') { zoom = 1; pan = { x: 0, y: 0 }; return; }
  if (key === 'Escape' || keyCode === 27) { ataqueSel = -1; return; }
  const k = parseInt(key, 10);
  if (k >= 1 && k <= ATAQUES.length) {
    const at = ATAQUES[k - 1];
    if (!liberado(at)) avisar('Técnica bloqueada: teste mais combinações de ataque e alvo (' + contarDescobertas() + '/' + at.exige + ').');
    else if (estado.cargas[at.id] <= 0) comprarCarga(at);
    else ataqueSel = (ataqueSel === k - 1) ? -1 : k - 1;
  }
}

// ---------------------------------------------------------------------------
// TELA INICIAL (protótipo): tom sensacionalista, com um pouco de sarcasmo
// ---------------------------------------------------------------------------
let fase = 'intro';      // 'intro' -> 'jogo'
let botaoIniciar = null;

const INTRO_TEXTOS = [
  'Correntes de WhatsApp garantem: hoje, 17 de novembro de 2026, um apagão mundial irá derrubar a energia, internet, água e até o setor de telecomunicações.',
  'Supermercados lotados! Velas esgotadas! Recomendaram comprar geradores, estocar galões de água e alimentos para vários dias.',
  'Mas calma, provavelmente é só mais um boato. Ninguém realmente vai derrubar tudo, certo?'
];

function iniciar() {
  fase = 'jogo';
  novoJogo();
}

function tratarCliqueIntro() {
  if (botaoIniciar && dentro(botaoIniciar, mouseX, mouseY)) iniciar();
}

function desenharIntro(dt) {
  noStroke();
  fe([3, 5, 14], 215); rect(0, 0, width, height);
  const pw = Math.min(width - 40, 760), x0 = (width - pw) / 2;
  const fsT = limitar(width * 0.07, 36, 84), fsB = limitar(width * 0.0155, 14, 19);
  const fsE = fsB * 1.45;
  const medir = (i) => { textSize(i === 2 ? fsE : fsB); return quebrar(INTRO_TEXTOS[i], pw); };
  const blocos = INTRO_TEXTOS.map((t, i) => medir(i));
  const hL = (i) => (i === 2 ? fsE : fsB) * 1.5;
  const hCorpo = blocos.reduce((a, b, i) => a + b.length * hL(i) + fsB * (i === 1 ? 1.6 : 0.8), 0);
  const total = fsT * 1.2 + hCorpo + 50 + 70;
  let y = Math.max(30, (height - total) / 2);

  textAlign(LEFT, TOP);
  fe(PALETA.texto); textSize(fsT); textStyle(BOLD);
  text('17 DE NOVEMBRO', x0, y); textStyle(NORMAL); y += fsT * 1.2;
  blocos.forEach((ls, i) => {
    if (i === 2) {                       // a frase final: centralizada e em destaque
      textAlign(CENTER, TOP); textSize(fsE); textStyle(BOLD); fe([255, 214, 150]);
      ls.forEach((l, j) => text(l, x0 + pw / 2, y + j * hL(i)));
      textStyle(NORMAL); textAlign(LEFT, TOP);
    } else {
      textAlign(CENTER, TOP); textSize(fsB); fe([196, 204, 226]);
      ls.forEach((l, j) => text(l, x0 + pw / 2, y + j * hL(i)));
    }
    y += ls.length * hL(i) + fsB * (i === 1 ? 1.6 : 0.8);
  });

  const bw = 200, bh = 50, bx = x0, by = y + 18;
  botaoIniciar = { x: bx, y: by, w: bw, h: bh };
  const sobre = dentro(botaoIniciar, mouseX, mouseY);
  fe(sobre ? [255, 120, 110] : PALETA.alerta); rect(bx, by, bw, bh, 10);
  fe([255, 255, 255]); textAlign(CENTER, CENTER); textSize(20); textStyle(BOLD);
  text('INICIAR', bx + bw / 2, by + bh / 2 + 1); textStyle(NORMAL);
  textAlign(LEFT, TOP); textSize(11.5); fe(PALETA.suave);
  text('Gabriel Rodrigues da Silva - Trabalho Final - Parte 3 / 3', x0, by + bh + 22);
  cursor(sobre ? HAND : ARROW);
}

function setup() {
  aplicarRotacao();
  pixelDensity(Math.min(window.devicePixelRatio || 1, 1.5));
  createCanvas(windowWidth, windowHeight);
  noiseSeed(Math.floor(random(100000)));
  textFont('sans-serif');
  somCarregar();
  construirCidade();
  cidade.trem = 0; cidade.trem2 = 0;
  novoJogo();      // o jogo só começa de fato quando a pessoa clica em INICIAR
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function draw() {
  const dt = Math.min(deltaTime, 50) / 1000;
  relogio += dt;
  if (fase === 'jogo') atualizarSegredo();
  if (fase === 'jogo' && !segredo.aberto) {
    atualizarModelo(dt);
    if (!estado.flags.colisao && estado.setores.TRANSPORTE.derrubado && estado.setores.COMUNICACOES.derrubado) iniciarColisao();
    moverTrens(dt, false);
    atualizarAviao(dt);
    verificarNoticias();
  } else if (fase === 'intro') moverTrens(dt, true);
  atualizarCidade();
  somAtualizar(dt);
  INST = limitar((0.92 - eff.ENERGIA) / 0.6, 0, 1);
  AMB += (CFG.ambMin + (CFG.ambMax - CFG.ambMin) * eff.ENERGIA - AMB) * 0.05;

  calcularLayout();
  noStroke();
  desenharFundo();
  desenharAlagamento();
  desenharRadioativo();
  for (const d of coletarDesenhaveis()) d.f();
  desenharEfeitos();
  desenharAviao();
  if (fase === 'intro') { desenharIntro(); return; }
  desenharIndicadores();
  desenharFlutuantes();
  desenharVinheta();
  desenharApagao();
  desenharTopo();
  desenharDiario();
  desenharBarra();
  desenharGlitchUI();
  desenharBanner();
  if (!estado.mostrarFim) desenharTooltip();
  desenharInfoTecnica();
  if (estado.mostrarFim) desenharFim();
  if (segredo.aberto) { desenharSegredo(); return; }
  if (noticia.aberta) desenharNoticia();
  desenharBotaoSegredo();
  const sob = setorSob(mouseX, mouseY);
  const bloqueado = ataqueSel >= 0 && sob && ((estado.setores[sob].protecao > 0 && !ATAQUES[ataqueSel].ignoraPlantao) || estado.setores[sob].derrubado);
  cursor(bloqueado ? 'not-allowed' : (ataqueSel >= 0 ? CROSS : ARROW));
}