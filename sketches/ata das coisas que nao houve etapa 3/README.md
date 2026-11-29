---
title: Ata das Coisas que Não Houve - O direito de não apagar
tags: [AI, ChatGPT, generative-art, interactive, simulation, emergence, genealogy, sound, memoria, algorithmic-archive]
collection: projeto final/PAULO VITOR COUTO DOEDERLEIN/3
---

# Ata das Coisas que Não Houve
## O direito de não apagar

**Paulo Vitor Couto Doederlein** · Programação Criativa 2026 · Projeto final, etapa 3

### Proposta

Uma instituição consegue rever uma decisão sem apagar a evidência de que errou? Este cartório imaginário guarda dois caminhos em cada ato: o que se tornou oficial e o que foi recusado. Quando um ato é rasurado, a alternativa pode voltar a escrever. O documento original continua no arquivo com o registro de quem interveio. A auditoria também pode decidir pela abstenção e expõe a medida que sustenta essa decisão.

### Uma maneira de ler a obra

Importe o ZIP no p5Front e clique em **Run**. A simulação começa de imediato. Em telas pequenas, use **View** para ver a folha ampliada.

1. Aguarde os primeiros quadrados, que representam atos registrados. Clique em um deles ou use **A** para abrir um processo.
2. Em um ato vigente, use **C** para contestá-lo. A linha ciano mostra a alternativa que voltou a circular.
3. Aguarde o primeiro documento da alternativa, depois pressione **F** para abri-lo. Use **P** para retornar ao ato rasurado e conferir sua autoria.
4. Use **E** para voltar ao arquivo. A barra superior indica quando ocorre a próxima auditoria. No rodapé, compare a concentração observada com o limiar exigido para rasurar.

| Controle | Ação |
| --- | --- |
| A ou clique em um ato | Abrir processo |
| C | Contestar ato vigente |
| P / F / N | Origem / filho, com prioridade para a resposta à rasura / próximo irmão |
| E ou Esc | Voltar ao arquivo |
| 1 / 2 / 3 | Arquivo / memória oficial / memória clandestina |
| Espaço / H | Pausar / abrir ajuda, que também suspende a simulação |
| V | Reduzir a velocidade a 30% |
| M / + / − | Alternar som / ajustar volume |
| S / X | Salvar imagem / exportar atos e auditorias em JSON |
| R | Iniciar nova sessão |

### O que observar

Fitas em âmbar e coral são trajetórias oficiais. Pontilhados ciano são alternativas. Quadrados representam atos e traços violetas marcam rasuras. Na consulta a uma família, as ligações mostram descendência. As ligações ciano identificam respostas diretas a rasuras, e a intervenção mais recente do visitante recebe um rastro destacado. Os rótulos tentam posições alternativas para reduzir a sobreposição.

O arquivo usa dois campos vetoriais que recebem depósitos das trajetórias, difundem memória entre células vizinhas e a perdem em ritmos diferentes. A cada 540 passos de simulação, a auditoria examina os atos vigentes entre os **180 mais recentes**, alternando entre direção dominante, em oito setores, e família dominante. A intervenção exige pelo menos 24 atos vigentes e concentração de pelo menos 30% por direção ou 22% por família. A auditoria rasura até seis atos. O painel exibe o resultado, e o histórico exportado guarda a amostra, os limiares e os IDs rasurados. O primeiro ato de uma alternativa promovida é registrado após 42 passos de simulação.

O capítulo altera o ritmo de reposição dos agentes oficiais. O áudio, desligado na abertura, usa eventos do próprio arquivo: um registro produz um clique tonal, uma rasura tem um pulso grave e uma abstenção tem um tom mais alto. A leitura visual funciona em silêncio.

### Análise da proposta original

| Ideia da primeira etapa | Resultado na entrega final |
| --- | --- |
| Um arquivo que preserva a direção recusada em cada ato | Os agentes escrevem decisões e alternativas, e a rasura promove uma alternativa a autora de novos atos. |
| Grafo para rastrear as influências e as consequências de uma decisão | O grafo registra descendência direta e identifica qual ato nasceu como resposta a uma rasura. As influências indiretas entre trajetórias ficam distribuídas nos campos de memória. |
| Memória oficial e clandestina reveladas por um fragment shader | Os dois campos estão acessíveis em camadas vetoriais selecionáveis. Eu deixei o shader fora para dedicar mais tempo à leitura do processo e à navegação entre atos. |
| Capítulos e paisagem sonora de arquivo | Os capítulos respondem à amostra e às auditorias, modulando a população oficial. Fiz três sinais sintéticos para distinguir registro, rasura e abstenção. A ideia inicial de uma paisagem de papel e máquina de escrever ficou parcialmente realizada. |

A proposta começou como uma “máquina que se arrepende”. Durante o desenvolvimento, o problema mais interessante passou a ser como tornar uma intervenção verificável. Na primeira etapa, o sistema rasurava parte da direção dominante. Na versão final, dominância por si só é insuficiente: a auditoria pode manter todos os atos em vigor e expõe a regra que usou. Os limiares são escolhas artísticas. Uma família numerosa pode ter razões legítimas para crescer, e o procedimento pode ser questionado mesmo quando é seguido corretamente.

A parte mais bem resolvida, para mim, é o caminho de ida e volta entre o ato contestado e a resposta. É ali que a ideia de memória deixa de depender da descrição e vira uma ação. Na visão geral, a obra ainda se parece com outros campos generativos de trajetórias. A especificidade do cartório aparece quando se consegue ler a autoria da rasura, seguir a alternativa e voltar ao documento original. Famílias longas ainda podem ficar densas, e a sessão exportada serve como registro para leitura posterior, sem reconstrução da animação.

### Implementação, referências e uso de IA

Canvas 2D em p5.js 2.3.4, carregado por CDN, e som por Web Audio. O passo de simulação é fixo. A janela gráfica mostra até 180 atos recentes, enquanto o histórico preserva até 6.000 por sessão. Ao atingir esse limite, a simulação para e mantém a exportação disponível. Redimensionar recompõe os rastros e os campos, preservando os documentos e suas relações.

A tag `AI` registra a assistência de ChatGPT/Codex no desenvolvimento, na revisão do código, na documentação e nos testes. A simulação executa regras explícitas de movimento, memória e auditoria.

- [p5.js — saveCanvas](https://p5js.org/reference/p5/saveCanvas/)
- [MDN — AudioContext](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext)

### Verificação

Testes automatizados da lógica cobriram a abertura do arquivo, contestação em pausa, registro da resposta em 42 passos, navegação entre origem e resposta, troca de camadas, redimensionamento, auditorias que rasuram ou se abstêm, exportação e reinício.
