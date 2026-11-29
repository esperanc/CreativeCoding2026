const COMPOSTOS = [
  { id: 'co2',           nome: 'CO₂',           unidade: 'ppm',            pre: 280,  hoje: 425,  pior: 1100, casas: 0 },
  { id: 'microplastico', nome: 'Microplástico', unidade: 'tri. partículas', pre: 0,    hoje: 170,  pior: 600,  casas: 0 },
  { id: 'desmatamento',  nome: 'Desmatamento',  unidade: 'M ha/ano',       pre: 0,    hoje: 10,   pior: 25,   casas: 1 },
  { id: 'lixoEspacial',  nome: 'Lixo espacial', unidade: 'mil objetos',    pre: 0,    hoje: 36.5, pior: 150,  casas: 1 },
  { id: 'nh3',           nome: 'NH₃',           unidade: 'zonas mortas',   pre: 0,    hoje: 400,  pior: 1200, casas: 0 },
  { id: 'so2',           nome: 'SO₂',           unidade: 'Mt/ano',         pre: 0,    hoje: 75,   pior: 200,  casas: 0 },
  { id: 'pfas',          nome: 'PFAS',          unidade: '% pessoas',      pre: 0,    hoje: 98,   pior: 100,  casas: 0 },
];

function porcentagemDe(c, valor) {
  return Math.round(((valor - c.pre) / (c.pior - c.pre)) * 100);
}
function valorDe(c, pct) {
  return c.pre + (pct / 100) * (c.pior - c.pre);
}
function formatarValor(c, pct) {
  return `${valorDe(c, pct).toFixed(c.casas)} ${c.unidade}`;
}

// Textos da janela "Sobre os compostos". A autora revisa; os números batem com COMPOSTOS.
const SOBRE = {
  co2: {
    oQueE: 'Gás carbônico: o gás que sai quando se queima carvão, petróleo e gás natural. Fica na atmosfera e segura o calor do sol.',
    deOndeVem: 'Usinas de energia, carros e aviões, fábricas e queimadas.',
    oQueFaz: 'Aquece o planeta: o gelo dos polos derrete, o mar sobe e engole a costa, florestas secam, lagos somem, nuvens ficam pesadas.',
    dado: 'Antes da indústria eram ~280 ppm. Hoje, ~425 ppm. No pior cenário do IPCC, ~1100 ppm em 2100.',
    fonte: 'NOAA (Mauna Loa) · IPCC AR6',
  },
  microplastico: {
    oQueE: 'Pedacinhos de plástico menores que 5 mm, invisíveis na água.',
    deOndeVem: 'Embalagens que se desfazem, roupas sintéticas na máquina de lavar, pneus, cosméticos.',
    oQueFaz: 'Bichos confundem com comida e morrem; a água perde o azul vivo. Entra na cadeia alimentar até chegar na gente.',
    dado: 'Cerca de 170 trilhões de partículas boiando nos oceanos em 2019; pode mais que dobrar até 2040 se nada mudar.',
    fonte: 'Eriksen et al., PLOS ONE, 2023',
  },
  desmatamento: {
    oQueE: 'Corte de florestas para virar pasto, plantação, madeira ou cidade.',
    deOndeVem: 'Pecuária, soja, mineração, expansão urbana, incêndios.',
    oQueFaz: 'Árvores somem e a cidade cresce no lugar. Sem floresta, os bichos perdem casa e o carbono guardado volta para o ar.',
    dado: 'Cerca de 10 milhões de hectares por ano entre 2015 e 2020 — uma Islândia a cada 12 meses.',
    fonte: 'FAO, Global Forest Resources Assessment 2020',
  },
  lixoEspacial: {
    oQueE: 'Satélites mortos, pedaços de foguete e cacos de colisões girando em volta da Terra.',
    deOndeVem: 'Cada lançamento deixa restos; cada batida gera milhares de cacos novos.',
    oQueFaz: 'Satélites viram uma nuvem de detritos. Com muito lixo, voar fica perigoso: aviões e novos satélites somem.',
    dado: 'Cerca de 36 500 objetos maiores que 10 cm rastreados, mais ~1 milhão entre 1 e 10 cm.',
    fonte: 'ESA, Space Environment Report',
  },
  nh3: {
    oQueE: 'Amônia: um composto de nitrogênio usado em fertilizante e produzido pela criação de animais.',
    deOndeVem: 'Adubo que escorre da lavoura, esgoto, fazendas de gado e aves.',
    oQueFaz: 'O excesso de nutriente faz algas explodirem na costa; quando elas morrem, acabam com o oxigênio da água. Vira uma zona morta: nada vive ali.',
    dado: 'Mais de 400 zonas mortas costeiras identificadas, dobrando a cada década desde os anos 1960.',
    fonte: 'Diaz & Rosenberg, Science, 2008',
  },
  so2: {
    oQueE: 'Dióxido de enxofre: um gás que sai da queima de carvão e de refinarias.',
    deOndeVem: 'Usinas a carvão, metalurgia, navios, vulcões.',
    oQueFaz: 'Na nuvem vira ácido e cai como chuva ácida: florestas ficam cinza, lagos e rios perdem a vida. O mar, grande demais, quase não sente.',
    dado: 'Pico de ~150 Mt/ano nos anos 1980; hoje ~75 Mt/ano, graças a filtros e leis — prova de que dá para voltar.',
    fonte: 'CEDS · Our World in Data',
  },
  pfas: {
    oQueE: '"Químicos eternos": uma família de substâncias que não grudam, não molham e não se degradam nunca.',
    deOndeVem: 'Panelas antiaderentes, roupas impermeáveis, embalagens de comida, espuma de incêndio.',
    oQueFaz: 'Ficam na água e no sangue para sempre. Rios e lagos ficam leitosos; os bichos adoecem antes de sumir.',
    dado: 'Detectados no sangue de ~98 % das pessoas testadas nos Estados Unidos.',
    fonte: 'CDC, NHANES',
  },
};

// Fontes dos dados, para a janela do Disco Rígido.
const FONTES = [
  { nome: 'NOAA Global Monitoring Laboratory — CO₂ em Mauna Loa', url: 'https://gml.noaa.gov/ccgg/trends/' },
  { nome: 'IPCC AR6 WG1 — cenários de emissão (SSP)', url: 'https://www.ipcc.ch/report/ar6/wg1/' },
  { nome: 'Eriksen et al. (2023), "A growing plastic smog", PLOS ONE', url: 'https://doi.org/10.1371/journal.pone.0281596' },
  { nome: 'FAO — Global Forest Resources Assessment 2020', url: 'https://www.fao.org/forest-resources-assessment' },
  { nome: 'ESA — Space Environment Report', url: 'https://www.esa.int/Space_Safety/Space_Debris' },
  { nome: 'Diaz & Rosenberg (2008), "Spreading dead zones", Science', url: 'https://doi.org/10.1126/science.1156401' },
  { nome: 'CEDS — Community Emissions Data System (SO₂)', url: 'https://github.com/JGCRI/CEDS' },
  { nome: 'CDC — PFAS no sangue (NHANES)', url: 'https://www.cdc.gov/biomonitoring/PFAS_FactSheet.html' },
];

// Cenários prontos do menu Mundo. Níveis em % da barra (null = valor de "hoje").
// Os de 2100 são chutes informados pelos cenários do IPCC (SSP1-2.6 / SSP5-8.5): a autora revisa.
const CENARIOS = [
  { nome: 'Antes da indústria', ano: 2026, niveis: { co2: 0, microplastico: 0, desmatamento: 0, lixoEspacial: 0, nh3: 0, so2: 0, pfas: 0 } },
  { nome: 'Hoje', ano: 2026, niveis: null },
  { nome: '2100, melhor caso', ano: 2100, niveis: { co2: 20, microplastico: 15, desmatamento: 5, lixoEspacial: 25, nh3: 20, so2: 5, pfas: 95 } },
  { nome: '2100, pior caso', ano: 2100, niveis: { co2: 100, microplastico: 100, desmatamento: 100, lixoEspacial: 100, nh3: 100, so2: 100, pfas: 100 } },
];

// Quiz "Qual é o seu mundo?": uma pergunta por composto. Cada resposta soma `delta` pontos
// percentuais à barra daquele composto a partir de "hoje". O resultado abre o Nostradamus
// em 2100 com as barras do quiz. Textos da autora para revisar.
const QUIZ = [
  { composto: 'co2', pergunta: 'Como você se desloca no dia a dia?', opcoes: [
    { texto: 'A pé, de bicicleta ou transporte público', delta: -25 },
    { texto: 'Carona, ônibus, às vezes carro', delta: 0 },
    { texto: 'Carro próprio todo dia', delta: 25 },
  ] },
  { composto: 'microplastico', pergunta: 'Água e roupa:', opcoes: [
    { texto: 'Garrafa reutilizável e roupa de algodão ou linho', delta: -25 },
    { texto: 'Mistura: às vezes compro garrafinha', delta: 0 },
    { texto: 'Garrafa descartável e roupa sintética', delta: 25 },
  ] },
  { composto: 'desmatamento', pergunta: 'Carne no prato (pasto é quem mais derruba floresta):', opcoes: [
    { texto: 'Raramente ou nunca', delta: -25 },
    { texto: 'Algumas vezes por semana', delta: 0 },
    { texto: 'Todo dia', delta: 25 },
  ] },
  { composto: 'lixoEspacial', pergunta: 'Uma lei obrigaria todo satélite a ter plano de descarte. A internet ficaria um pouco mais cara.', opcoes: [
    { texto: 'Apoio, mesmo pagando mais', delta: -25 },
    { texto: 'Depende de quanto', delta: 0 },
    { texto: 'Sou contra', delta: 25 },
  ] },
  { composto: 'nh3', pergunta: 'Horta, jardim ou comida:', opcoes: [
    { texto: 'Compostagem, adubo orgânico, feira local', delta: -25 },
    { texto: 'Não penso nisso', delta: 0 },
    { texto: 'Fertilizante químico, sempre', delta: 25 },
  ] },
  { composto: 'so2', pergunta: 'Energia em casa:', opcoes: [
    { texto: 'Solar, ou escolho fornecedor de energia limpa', delta: -25 },
    { texto: 'A da rede, sem escolher', delta: 0 },
    { texto: 'Gerador a diesel ou aquecimento a carvão', delta: 25 },
  ] },
  { composto: 'pfas', pergunta: 'Na cozinha e no armário:', opcoes: [
    { texto: 'Panela de ferro ou inox, roupa sem impermeabilizante', delta: -25 },
    { texto: 'Um pouco de cada', delta: 0 },
    { texto: 'Antiaderente e impermeável em tudo', delta: 25 },
  ] },
];
