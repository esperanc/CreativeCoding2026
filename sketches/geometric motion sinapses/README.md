---
title: Geometric Motion II — Sinapses

---

# Geometric Motion II — Sinapses

**Collection:** `projeto final/JULIA VILELA/3`

**Tags:** `AI` `Claude` `p5.js` `arte generativa` ...

## A ideia

A etapa anterior, *Geometric Motion*, era um grafo que cresce aos poucos: bolinhas nascem uma a uma, ricocheteiam nas paredes e umas nas outras, e linhas se estendem entre as que estão próximas. A proposta desta etapa final era manter essa mesma linhagem visual (verde sobre preto, nascimento progressivo, física simples) e dar ao grafo um comportamento próprio, para que ele deixasse de ser só uma malha de ligações e passasse a parecer um organismo que conduz algo.

A metáfora escolhida foi a de uma rede de neurônios. Cada bolinha é uma célula, cada linha é uma sinapse e, de tempos em tempos, uma célula dispara um pulso de luz que corre pelas ligações e pode reacender as vizinhas. Além disso, sempre que três bolinhas estão todas ligadas entre si, o triângulo que elas formam é preenchido, revelando a estrutura geométrica escondida no grafo.

## Como usar

| Comando | Efeito |
|---|---|
| Clique | Cria uma bolinha no ponto clicado; ela dispara um pulso quando amadurece |
| ESPAÇO | Pausa e retoma |
| R | Recomeça com uma composição nova |
| S | Salva o quadro atual em PNG |
| T | Mostra ou oculta os triângulos |
| P | Dispara um pulso numa bolinha aleatória |

Todos os parâmetros ficam no objeto `CONFIG`, no topo do arquivo. Os mais interessantes para experimentar são `distMax` (densidade da malha), `probPropagar` e `maxGeracao` (o alcance das cascatas de pulsos), `refratario` (quanto tempo uma bolinha descansa depois de disparar) e `semente` (para repetir exatamente a mesma composição).

## O que foi implementado

O sketch preserva tudo o que funcionava na etapa anterior: o nascimento com anel e o leve "salto" de escala, o movimento retilíneo com ricochete, o choque elástico entre bolinhas de mesma massa com clarão de impacto, as linhas que crescem a partir da bolinha mais antiga e se recolhem quando o par se afasta, e o ciclo que apaga a cena e recomeça sozinho.

Sobre essa base entraram três camadas novas.

**Pulsos.** Um disparo envia um pulso por cada ligação completa da bolinha. O pulso é desenhado como uma cabeça clara com um rastro curto, e a linha por onde ele passa engrossa e acende. Ao chegar, ele pode fazer a vizinha disparar também, com uma probabilidade e um número máximo de saltos configuráveis. Um período refratário impede que a mesma bolinha dispare repetidamente, o que é o que faz as cascatas se espalharem como uma onda em vez de entrarem em loop. Se a ligação se desfaz no meio do caminho porque as bolinhas se afastaram, o pulso se apaga junto com ela.

**Triângulos.** A cada quadro o programa monta a vizinhança das ligações completas e procura todos os triângulos do grafo, contando cada um uma única vez pela ordem dos identificadores. A opacidade depende da área (triângulos pequenos e apertados ficam mais densos), o preenchimento surge aos poucos quando o triângulo se fecha e pisca quando um pulso passa por um de seus vértices.

**Interação.** O clique cria uma bolinha nova com um anel que se fecha como contagem regressiva; quando o anel some, ela dispara. Isso permite "cutucar" a rede e ver a onda se propagar a partir de um ponto escolhido.

Uma mudança estrutural importante foi trocar a chave das ligações. Na versão anterior a chave era calculada a partir das posições das bolinhas no array (`i * 10000 + j`), o que funciona enquanto nenhuma bolinha muda de posição na lista, mas quebraria com bolinhas criadas pelo mouse ou removidas. Agora cada bolinha recebe um `id` fixo ao nascer e a ligação guarda referências diretas às duas bolinhas.

## Análise frente à ideia original

A ideia central se realizou: a rede tem um comportamento reconhecível de "sistema nervoso", com ondas que nascem num ponto, se espalham pelos aglomerados e morrem nas bordas onde a malha é esparsa. Isso cria um efeito interessante que eu não tinha planejado: como as bolinhas continuam se movendo, a topologia muda o tempo todo, e o mesmo disparo atinge regiões diferentes dependendo do momento. Os triângulos também funcionaram melhor do que eu esperava visualmente, porque transformam aglomerados densos em superfícies e deixam as ligações longas e isoladas como fios, o que dá mais profundidade à composição.

Algumas coisas ficaram aquém ou exigiram concessões. Em aglomerados muito densos os triângulos se sobrepõem e a transparência se acumula, deixando manchas mais claras que não correspondem a nada no grafo; reduzi o `alfaTriangulo` para atenuar isso, mas a solução correta seria uma triangulação sem sobreposição (Delaunay), que ficou fora do escopo. A detecção de ligações e colisões ainda compara todos os pares a cada quadro, o que é rápido o bastante para algumas dezenas de bolinhas, mas não escala para centenas sem uma grade espacial. Também pensei em associar um som a cada disparo, o que reforçaria muito a metáfora, mas preferi não depender de bibliotecas extras. Por fim, o modo `ESTATICO` mudou de sentido: antes o desenho congelava quando o grafo ficava completo; agora as bolinhas param, mas a rede continua pulsando, porque congelar o quadro apagaria justamente a parte nova do trabalho.

## Testes

O sketch foi rodado num navegador sem interface com o p5.js 1.9.4 e o 2.1.2, nas versões completas da biblioteca, que mostram as mensagens do Friendly Error System. Foram exercitados todos os comandos de teclado, cliques com o botão esquerdo e direito, redimensionamento da janela, o modo `ESTATICO`, o salvamento de PNG e o ciclo completo de apagar e recomeçar.

O teste com o p5 2.x encontrou um problema que o 1.x deixava passar em silêncio: chamadas de `min()` e `max()` com três argumentos geravam um aviso a cada quadro. Elas foram reescritas com dois argumentos aninhados. Pelo mesmo motivo, a verificação do botão do mouse deixou de usar a constante `LEFT`, que tem comportamento diferente nas duas versões, e passou a ler o evento do navegador diretamente. Depois disso, nenhuma das duas versões reporta erros ou avisos.

