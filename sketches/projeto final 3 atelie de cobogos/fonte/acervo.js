// acervo.js — cobogós do Nordeste redesenhados para o ateliê (JavaScript puro, sem p5)
//
// Módulos redesenhados a partir dos estudos de caso de Araújo e Engler (2025), "Design e
// modernidade de cobogós na arquitetura do Nordeste" (Revista Arquitetura e Lugar, v. 3, n. 11).
// São redesenhos livres: os módulos reais medem de 12 a 50 cm, e aqui viram módulos de 3,4 a
// 6 cm numa luminária. Cada cobogó entra no editor como ponto de partida e pode ser modificado.
// Um cobogó tem de 1 a 4 módulos ({ polys, sim }) e a trama em que eles se repetem.

const Acervo = (() => {
  const quadrado = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const reto = (p) => ({ p, c: p.map(() => null) });
  const triPraCima = (cx, cy, s) => [[cx - s, cy - s * 0.8], [cx + s, cy - s * 0.8], [cx, cy + s]];
  // Frisos de Athos Bulcão: três fendas paralelas, deitadas (h) ou em pé (v), numa região do módulo
  const frisos = (dir, x0, y0, x1, y1) => [0, 1, 2].map((k) => (dir === "h"
    ? quadrado(x0, y0 + k * 0.12, x1, y0 + k * 0.12 + 0.06)
    : quadrado(x0 + k * 0.12, y0, x0 + k * 0.12 + 0.06, y1)));

  const COBOGOS = {
    olinda: {
      nome: "Caixa d'Água de Olinda",
      onde: "Olinda (PE), 1936", autor: "Luiz Nunes",
      material: "Cimento, cascalho e areia, pintado de cal", funcao: "Proteção solar e ventilação",
      nota: "Um dos primeiros cobogós da arquitetura moderna, base da fachada da Caixa d'Água, tombada pelo IPHAN. Módulo de 50 × 50 × 7 cm com furos quadriculares de 3 × 3 cm. Aqui, com menos furos, para caber na escala da luminária.",
      // Um quadrante de 2 × 2 quadradinhos; o giro de 90° completa a grade 4 × 4
      modulos: [{ polys: [quadrado(0.525, 0.525, 0.6825, 0.6825), quadrado(0.7325, 0.525, 0.89, 0.6825), quadrado(0.525, 0.7325, 0.6825, 0.89), quadrado(0.7325, 0.7325, 0.89, 0.89)].map(reto), sim: "rot4" }],
      trama: "igual",
    },
    ufrn: {
      nome: "Faculdade de Odontologia da UFRN",
      onde: "Natal (RN), 1965", autor: "Moacyr Gomes",
      material: "Concreto moldado no local", funcao: "Segunda pele e proteção solar (fachadas oeste e sul)",
      nota: "Trama que imita tijolinhos alternados, em faixas de cerca de 60 cm que ocupam o pé-direito inteiro e reforçam a verticalidade.",
      modulos: [{
        polys: [0, 1, 2, 3].flatMap((k) => {
          const y0 = 0.11 + 0.21 * k, y1 = y0 + 0.15;
          return k % 2 ? [quadrado(0.11, y0, 0.26, y1), quadrado(0.32, y0, 0.68, y1), quadrado(0.74, y0, 0.89, y1)] : [quadrado(0.11, y0, 0.47, y1), quadrado(0.53, y0, 0.89, y1)];
        }).map(reto),
        sim: "nenhuma",
      }],
      trama: "igual",
    },
    caicara: {
      nome: "Edifício Caiçara",
      onde: "São Luís (MA), 1967", autor: "Construtora Caiçara",
      material: "Concreto", funcao: "Privacidade, luz e ventilação na circulação interna",
      nota: "Primeiro edifício residencial moderno de São Luís. O cobogó tem um furo circular de cerca de 20 cm. Repare no aviso de impressão: o alto de um círculo grande é um teto quase plano.",
      // Losango de lados curvos: com o ponto da curva a 0,207 do lado, vira quase um círculo
      modulos: [{ polys: [{ p: [[0.5, 0.16], [0.84, 0.5], [0.5, 0.84], [0.16, 0.5]], c: [[0, 0.207], [0, 0.207], [0, 0.207], [0, 0.207]] }], sim: "nenhuma" }],
      trama: "igual",
    },
    osorio: {
      nome: "Edifício Osório de Carvalho",
      onde: "Salvador (BA), 1968", autor: "Paulo Ormindo David de Azevedo",
      material: "Concreto", funcao: "Proteção solar e privacidade (fachada poente)",
      nota: "Faixa vertical de cobogós triangulares de abertura pequena no eixo da fachada. Com a ponta para cima, o triângulo se sustenta sozinho na impressão.",
      modulos: [{ polys: [triPraCima(0.32, 0.31, 0.13), triPraCima(0.68, 0.31, 0.13), triPraCima(0.32, 0.67, 0.13), triPraCima(0.68, 0.67, 0.13)].map(reto), sim: "nenhuma" }],
      trama: "igual",
    },
    ufcg: {
      nome: "Bloco administrativo CM da UFCG",
      onde: "Campina Grande (PB), 1977", autor: "Tertuliano Dionísio",
      material: "Concreto aparente", funcao: "Peitoril ventilado (fachadas norte e sul)",
      nota: "Módulo em H de 12 × 12 × 5 cm, assentado alternadamente na horizontal e na vertical: é a trama em xadrez girado 90°. Quatro módulos formam a trama que se repete no painel.",
      modulos: [{ polys: [quadrado(0.36, 0.6, 0.64, 0.89)].map(reto), sim: "rot2" }],
      trama: "xadrez",
    },
    fiep: {
      nome: "Sede da FIEP (cobogós de Athos Bulcão)",
      onde: "Campina Grande (PB), 1978", autor: "Athos Bulcão, com Cydno da Silveira, Amélia Gama e Mônica Vertes",
      material: "Cerâmica natural", funcao: "Segunda pele com ventilação cruzada",
      nota: "Athos Bulcão desenhou quatro módulos de 30 × 30 × 10 cm com linhas retas paralelas e perpendiculares, articulados num efeito rendado. Aqui são quatro módulos de frisos, montados na trama de quatro módulos em 2 × 2.",
      modulos: [
        { polys: [...frisos("h", 0.14, 0.56, 0.44), ...frisos("v", 0.56, 0.14, 0.86, 0.44)].map(reto), sim: "nenhuma" },
        { polys: [...frisos("v", 0.56, 0.56, 0.86, 0.86), ...frisos("h", 0.14, 0.14, 0.44)].map(reto), sim: "nenhuma" },
        { polys: [quadrado(0.14, 0.47, 0.44, 0.53), quadrado(0.56, 0.47, 0.86, 0.53), quadrado(0.47, 0.14, 0.53, 0.41), quadrado(0.47, 0.59, 0.53, 0.86)].map(reto), sim: "nenhuma" },
        { polys: [...frisos("v", 0.32, 0.2, 0.68, 0.8)].map(reto), sim: "nenhuma" },
      ],
      trama: "quatro",
    },
  };

  return { COBOGOS };
})();

if (typeof module === "object" && module.exports) module.exports = Acervo;
