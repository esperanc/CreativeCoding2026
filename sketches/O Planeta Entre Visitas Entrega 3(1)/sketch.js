/* O PLANETA ENTRE VISITAS — ENTREGA 3
 * Henrique Kezen Vieira Hardman Leite — p5.js 2.2.3 / WEBGL
 * A memória da primeira etapa permanece no céu, mas agora cada ação também
 * deixa uma consequência material persistente sobre o pequeno planeta.
 * Todas as formas nascem de primitivas; não há imagens nem modelos externos.
 * +Y aponta para baixo. O planeta fica na origem e a árvore cresce em +Y.
 */
const RAIO = 80;
const CHAVE_MEMORIA = 'henrique-planeta-memoria-v1';
const VERSAO_MEMORIA = 1;
const INTERVALO_NOVA_VISITA = 30 * 60 * 1000;
const MAX_ESTRELAS_VISIVEIS = 36;
const MAX_MARCAS_POR_TIPO = 7;
const CORES_MEMORIA = {
  sinal:[185,156,242],
  dobra:[255,173,131],
  areia:[243,207,118],
  visita:[232,227,216], observacao:[217,143,163],
  abertura:[216,173,98], chuva:[105,191,207]
};
const gotas = [], reservadas = [], impactos = [];
let mundo, arvore, agua, aguaReservada, estrelas, shaderAgua, tela, tempo = 0;
let ciclo = null, pronto = false, modoAlternativo = false, controlesJardim = false;
let etapaRosa = -1, tempoVidaRosa = 0, rosaAtiva = false, estadoAntesDeRecomecar = null;
let redomaAberta = false, aberturaRedoma = 0, rosaCongelada = null;
let memoria, armazenamentoDisponivel = true, novaVisita = false;
let podeGravar=false, avisoRecuperacao='';
// Uma aba mantém a posse da gravação durante a visita. As demais podem jogar
// sobre uma cópia privada sem regravar o histórico, mesmo no heartbeat.
function obterPermissaoDeGravacao(){
  return new Promise(resolve=>{
    // Um iframe sem Web Locks ainda pode oferecer localStorage. O professor
    // precisa de uma visita individual funcional, não de uma trava obrigatória.
    try {
      const locks=navigator.locks;
      if(!locks||typeof locks.request!=='function'){resolve(true);return;}
      locks.request(CHAVE_MEMORIA,{ifAvailable:true},lock=>{
        resolve(!!lock);
        if(lock)return new Promise(()=>{}); // libera ao destruir a página
      }).catch(()=>resolve(true));
    } catch(e){resolve(true);}
  });
}
let tempoObservandoRosa = 0, familiaridade = 0;
const nascimentosMemoria = new Map();
const POSICAO_ROSA = {x: 31, y: -70, z: 27};
const vista = { azimute:.34, elevacao:-.13, distancia:820, foco:0 };
const dedos = new Map();
let gesto = null, compacto = false;
// A descoberta inicial vive só nesta sessão. O histórico continua sendo a
// única fonte de verdade: quem já tem um olhar registrado não repete a dica.
let observacaoNoHistorico=false, rosaVisivelInicial=false, descobertaInicial=null;
const DURACAO_DESCOBERTA_INICIAL=8;
function contextoDaOrientacaoInicial(){
  return pronto&&memoria&&!visitaPausada()&&!document.querySelector('dialog[open]')&&
    indiceArquivo===null&&!imaginarAusencia&&paradaAtual<0&&!voo;
}
function obterOrientacaoInicial(){
  if(!contextoDaOrientacaoInicial())return null;
  if(!observacaoNoHistorico)return rosaVisivelInicial
    ?{fase:'observar',texto:'Permaneça um instante olhando a rosa.',alvo:null}
    :{fase:'aproximar',texto:'Comece pela rosa: aproxime-se e permaneça um instante.',alvo:'aproximar'};
  if(!descobertaInicial)return null;
  if(vista.foco>.01)return {fase:'voltar',texto:'Seu olhar deixou uma marca. Use “Ver o planeta” para descobri-la.',alvo:'vista'};
  const texto=!descobertaInicial.estrelaVisivel
    ?'Sua estrela está fora da vista. Arraste o planeta para encontrá-la.'
    :!descobertaInicial.brotoVisivel
      ?'Seu broto ainda não está à vista. Arraste o planeta para encontrá-lo.'
      :'Seu olhar virou uma estrela e um broto. O fio liga os dois.';
  return {fase:'descoberta',texto,alvo:null};
}
function notificarOrientacaoInicial(){
  if(typeof atualizarOrientacaoInicial==='function')atualizarOrientacaoInicial();
}
function descobertaInicialAtiva(){
  return !!descobertaInicial&&contextoDaOrientacaoInicial()&&vista.foco<=.01;
}
function atualizarDescobertaInicial(dt,estrelaVisivel,brotoVisivel,apresentacaoVisivel=true){
  if(descobertaInicial){
    descobertaInicial.estrelaVisivel=!!estrelaVisivel;
    descobertaInicial.brotoVisivel=!!brotoVisivel;
    descobertaInicial.apresentacaoVisivel=!!apresentacaoVisivel;
    if(descobertaInicialAtiva()&&estrelaVisivel&&brotoVisivel&&apresentacaoVisivel){
      descobertaInicial.restante=Math.max(0,descobertaInicial.restante-Math.max(0,dt));
      if(descobertaInicial.restante===0)descobertaInicial=null;
    }
  }
  notificarOrientacaoInicial();
}
function destacarEstrelaInicial(m){
  return descobertaInicialAtiva()&&descobertaInicial.id===m.id&&descobertaInicial.estrelaVisivel;
}
function destacarBrotoInicial(m){
  return descobertaInicialAtiva()&&descobertaInicial.id===m.id&&descobertaInicial.brotoVisivel;
}
function ligarDescobertaInicial(m){return destacarEstrelaInicial(m)&&destacarBrotoInicial(m);}
// Rolar a página ou cobrir a cena com um painel não gasta a descoberta. Esse
// teste de apresentação não muda a dica geométrica de girar o planeta.
function pontosDaDescobertaExpostos(canvas,pontos,largura,altura){
  const r=canvas?.getBoundingClientRect();
  if(!r||r.width<=0||r.height<=0||largura<=0||altura<=0)return false;
  const paineis=[...document.querySelectorAll('.identidade,.legenda,.acoes,footer,#aviso-sessao,#aviso-render')]
    .filter(el=>!el.hidden).map(el=>el.getBoundingClientRect()).filter(p=>p.width>0&&p.height>0);
  return pontos.every(([x,y])=>{
    const px=r.left+x*r.width/largura,py=r.top+y*r.height/altura;
    return Number.isFinite(px)&&Number.isFinite(py)&&px>=8&&py>=8&&
      px<=window.innerWidth-8&&py<=window.innerHeight-8&&
      !paineis.some(p=>px>=p.left&&px<=p.right&&py>=p.top&&py<=p.bottom);
  });
}
// A obra pausa suas animacoes locais quando o visitante sai da janela.
// O clima de longo prazo continua baseado no instante real da ultima chuva.
let focoSuspenso=false, quadroJardimPausado=false, retomarJardim=0;
function visitaPausada(){return document.hidden||focoSuspenso;}
function marcarPausa(dlg){dlg.toggleAttribute('data-pausado',visitaPausada());}
// noLoop evita que o p5/WebGL continue atualizando o renderer quando outra
// paisagem esta aberta. Duas RAFs antes de retomar deixam o ultimo quadro
// pendente do p5 terminar, inclusive em fechar/reabrir muito rapidamente.
function atualizarLoopJardim(){
  if(!pronto||modoAlternativo||typeof isLooping!=='function')return;
  cancelAnimationFrame(retomarJardim);retomarJardim=0;
  if(visitaPausada()||document.querySelector('dialog[open]')){
    quadroJardimPausado=true;if(isLooping())noLoop();return;
  }
  if(!isLooping())retomarJardim=requestAnimationFrame(()=>{
    retomarJardim=requestAnimationFrame(()=>{
      retomarJardim=0;
      if(!visitaPausada()&&!document.querySelector('dialog[open]')&&!isLooping())loop();
    });
  });
}
function avisarPausa(){
  if(visitaPausada()){dedos.clear();gesto=null;tempoObservandoRosa=0;quadroJardimPausado=true;}
  document.querySelectorAll('dialog[open]').forEach(marcarPausa);
  atualizarLoopJardim();
  notificarOrientacaoInicial();
}
window.addEventListener('blur',()=>{focoSuspenso=true;avisarPausa();});
window.addEventListener('focus',()=>{focoSuspenso=false;avisarPausa();});
document.addEventListener('visibilitychange',avisarPausa);

// As gotas estáticas são reunidas em uma malha. Este pequeno shader move
// seus vértices na GPU: cada posição recebe uma fase diferente, sem milhares
// de chamadas de desenho por quadro. A deformação de cada gota é mínima.
const VERTICE_AGUA = `
precision highp float;
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aVertexColor;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mat3 uNormalMatrix;
uniform float uTempo;
varying vec3 vNormal;
varying vec3 vVista;
varying vec4 vCor;
void main(){
 vec3 p=aPosition;
 p.x+=1.7*sin(uTempo*.47+p.y*.025+p.z*.013);
 p.y+=2.2*sin(uTempo*.55+p.x*.022+p.z*.018);
 p.z+=1.5*cos(uTempo*.41+p.y*.021+p.x*.014);
 vec4 pos=uModelViewMatrix*vec4(p,1.0);
 vNormal=normalize(uNormalMatrix*aNormal);
 vVista=-pos.xyz;
 vCor=aVertexColor;
 gl_Position=uProjectionMatrix*pos;
}`;
const FRAGMENTO_AGUA = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vVista;
varying vec4 vCor;
void main(){
 vec3 n=normalize(vNormal),v=normalize(vVista);
 vec3 l=normalize(vec3(-.6,-.8,1.0));
 float dif=max(dot(n,l),0.0);
 float rim=pow(1.0-max(dot(n,v),0.0),3.0);
 float brilho=pow(max(dot(n,normalize(l+v)),0.0),35.0);
 vec3 cor=vCor.rgb*(.35+.65*dif)+vec3(.38,.56,.58)*brilho*.65+vec3(.08,.17,.19)*rim;
 gl_FragColor=vec4(cor,1.0);
}`;

// A memória usa apenas dados pequenos e locais. Validar o conteúdo impede que
// um JSON antigo ou editado manualmente interrompa toda a experiência.
function estadoMemoriaVazio(agora=Date.now()){
  return {versao:VERSAO_MEMORIA,sessaoId:String(agora),sessaoIniciadaEm:agora,
    ultimaVisitaEm:0,visitas:0,acoesSessao:{},memorias:[]};
}

function memoriaValida(dado){
  if(!dado||dado.versao!==VERSAO_MEMORIA||!Array.isArray(dado.memorias))return false;
  if(!Number.isFinite(dado.sessaoIniciadaEm)||!Number.isFinite(dado.visitas))return false;
  if(!dado.acoesSessao||typeof dado.acoesSessao!=='object'||Array.isArray(dado.acoesSessao))return false;
  if(typeof dado.sessaoId!=='string'||!Number.isFinite(dado.ultimaVisitaEm)||!Number.isInteger(dado.visitas)||dado.visitas<0)return false;
  if(dado.memorias.length===0&&(dado.visitas!==0||dado.acoesSessao.visita))return false;
  if(Object.entries(dado.acoesSessao).some(([tipo,valor])=>!Object.hasOwn(CORES_MEMORIA,tipo)||typeof valor!=='boolean'||valor&&!dado.memorias.some(m=>m?.tipo===tipo)))return false;
  if(new Set(dado.memorias.map(m=>m?.id)).size!==dado.memorias.length)return false;
  return dado.memorias.every(m=>m&&typeof m.id==='string'&&Object.hasOwn(CORES_MEMORIA,m.tipo)&&
    Number.isFinite(m.instante)&&Math.abs(m.instante)<=8.64e15&&Number.isFinite(m.tamanho)&&m.tamanho>0&&m.tamanho<=100&&
    m.posicao&&['x','y','z'].every(k=>Number.isFinite(m.posicao[k])&&Math.abs(m.posicao[k])<=10000));
}

function testarArmazenamento(){
  try{
    const chave=CHAVE_MEMORIA+'-teste';
    localStorage.setItem(chave,'1');localStorage.removeItem(chave);return true;
  }catch(e){console.warn('Memória local indisponível.',e);return false;}
}

function atualizarAvisoSessao(){
  const aviso=document.getElementById('aviso-sessao');
  const temporaria=!podeGravar||!armazenamentoDisponivel;
  aviso.hidden=!temporaria&&!avisoRecuperacao;
  const texto=!podeGravar?'Visita temporária: outra aba está usando o Jardim. Feche as outras abas e recarregue para tentar salvar.':'O armazenamento local está indisponível. As marcas funcionam nesta visita, mas não serão preservadas ao recarregar. Para salvar, execute a obra onde o navegador permita armazenamento local.';
  aviso.textContent=[temporaria?texto:'',avisoRecuperacao].filter(Boolean).join(' ');
  document.getElementById('apagar').disabled=!controlesJardim||temporaria;
}
function salvarMemoria(){
  if(!podeGravar||!armazenamentoDisponivel)return;
  try{localStorage.setItem(CHAVE_MEMORIA,JSON.stringify(memoria));}
  catch(e){armazenamentoDisponivel=false;atualizarAvisoSessao();console.warn('Não foi possível preservar a memória.',e);}
}

function carregarMemoria(){
  armazenamentoDisponivel=podeGravar&&testarArmazenamento();
  const agora=Date.now();let carregada=null,bruto=null;avisoRecuperacao='';
  try{bruto=localStorage.getItem(CHAVE_MEMORIA);carregada=JSON.parse(bruto||'null');}
  catch(e){console.warn('Memória anterior não pôde ser lida.',e);}
  const valida=memoriaValida(carregada);
  // Nunca sobrescrever um histórico inválido sem preservar o original.
  if(bruto!==null&&!valida&&armazenamentoDisponivel){
    try{
      localStorage.setItem(CHAVE_MEMORIA+'-recuperacao',bruto);
      avisoRecuperacao='O histórico anterior estava inconsistente. Uma cópia de recuperação foi preservada; este Jardim começa de novo.';
    }catch(e){armazenamentoDisponivel=false;avisoRecuperacao='O histórico anterior está inconsistente e não pôde ser copiado. Ele não será sobrescrito.';}
  }
  memoria=valida?carregada:estadoMemoriaVazio(agora);
  observacaoNoHistorico=memoria.memorias.some(m=>m.tipo==='observacao');
  descobertaInicial=null;
  // Normaliza campos opcionais de versões antigas sem perder marcas válidas.
  for(const m of memoria.memorias)if(m.tipo==='sinal'&&(!Number.isInteger(m.fragmentos)||m.fragmentos<1||m.fragmentos>3))delete m.fragmentos;
  restaurarClima(agora);
  if(agora-(ultimaPresenca||memoria.sessaoIniciadaEm)>=INTERVALO_NOVA_VISITA){
    memoria.sessaoId=String(agora);memoria.sessaoIniciadaEm=agora;memoria.acoesSessao={};
    novaVisita=true;
  }else novaVisita=memoria.visitas===0;
  if(!memoria.acoesSessao.visita){
    memoria.visitas+=1;memoria.ultimaVisitaEm=agora;
    registrarMemoria('visita',true);
  }else salvarMemoria();
  atualizarFamiliaridade();
}

function sementeTexto(texto){
  let h=2166136261;
  for(let i=0;i<texto.length;i++){h^=texto.charCodeAt(i);h=Math.imul(h,16777619);}
  return h>>>0;
}

function aleatorioSemente(estado){
  estado.valor=(Math.imul(1664525,estado.valor)+1013904223)>>>0;
  return estado.valor/4294967296;
}

// As coordenadas são salvas, mas também nascem de uma semente determinística.
// O viés para z positivo mantém as primeiras memórias visíveis na câmera inicial.
function posicaoDaMemoria(id,indice){
  const primeiras=[
    {x:-260,y:-160,z:250}, // visita: arco superior esquerdo
    {x:-40,y:45,z:360},    // observação: abaixo e à esquerda
    {x:120,y:30,z:330},    // abertura: continua o arco
    {x:190,y:-130,z:350}   // chuva: fecha a primeira constelação
  ];
  if(indice<primeiras.length)return primeiras[indice];
  const r={valor:sementeTexto(id+'-'+indice)};
  const angulo=-2.35+indice*2.399963+aleatorioSemente(r)*.32;
  const raio=360+aleatorioSemente(r)*145;
  const y=-265+aleatorioSemente(r)*525;
  return {x:Math.cos(angulo)*raio*.7,y,z:245+Math.sin(angulo)*raio*.48+aleatorioSemente(r)*90};
}

function atualizarFamiliaridade(){
  familiaridade=1-Math.exp(-memoriasNaCena().length/8);
  const contador=document.getElementById('quantidade-memorias');
  if(contador)contador.textContent=String(memoriasNaCena().length);
  const rotulo=document.getElementById('rotulo-memorias');
  if(rotulo)rotulo.textContent=memoriasNaCena().length===1?' marca entre céu e chão':' marcas entre céu e chão';
}

function registrarMemoria(tipo,aoCarregar=false,detalhes={}){
  if(!Object.hasOwn(CORES_MEMORIA,tipo)||(tipo!=='sinal'&&memoria.acoesSessao[tipo]))return false;
  const primeiroOlhar=tipo==='observacao'&&!observacaoNoHistorico;
  const instante=Date.now(),indice=memoria.memorias.length;
  const id=`${memoria.sessaoId}-${tipo}-${indice}`;
  memoria.memorias.push({id,tipo,instante,posicao:posicaoDaMemoria(id,indice),
    tamanho:tipo==='visita'?(memoria.visitas>1?9:7.6):6.4,...(tipo==='sinal'&&Number.isInteger(detalhes.fragmentos)&&detalhes.fragmentos>=1&&detalhes.fragmentos<=3?{fragmentos:detalhes.fragmentos}:{})});
  memoria.acoesSessao[tipo]=true;
  nascimentosMemoria.set(id,aoCarregar?0:tempo);
  if(tipo==='observacao')observacaoNoHistorico=true;
  if(primeiroOlhar)descobertaInicial={id,restante:DURACAO_DESCOBERTA_INICIAL,estrelaVisivel:false,brotoVisivel:false};
  salvarMemoria();atualizarFamiliaridade();
  if(indiceArquivo!==null)document.getElementById('posterior').disabled=indiceArquivo>=memoria.memorias.length-1;
  notificarOrientacaoInicial();
  return true;
}

function apagarMemoria(){
  if(!podeGravar||!armazenamentoDisponivel)return;
  if(!confirm('Apagar a constelação, as raízes e todas as marcas deste planeta?'))return;
  try{localStorage.removeItem(CHAVE_MEMORIA+'-recuperacao');localStorage.removeItem(CHAVE_MEMORIA);}catch(e){console.warn(e);document.getElementById('estado').textContent='Não foi possível apagar o histórico.';return;}
  podeGravar=false; // pagehide não deve regravar a cópia que acabou de ser apagada
  location.reload();
}

// O desenho e o clique compartilham os centros reais das luzes, inclusive
// quando a entrada, a pulsação ou o destaque do arquivo muda sua separação.
function geometriaDaEstrela(m){
  const escalaEspaco=compacto?.58:1;
  const nasceu=recorteArquivo?undefined:nascimentosMemoria.get(m.id);
  const idade=nasceu===undefined?99:Math.max(0,tempo-nasceu);
  const entrada=Math.min(1,Math.max(0,idade/1.1));
  const pulso=1+.13*Math.sin(tempo*1.6+sementeTexto(m.id)%17);
  const brilho=idade<2?1.35-.2*idade:1;
  const escala=Math.max(.02,entrada)*pulso*brilho*(recorteArquivo?.at(-1)===m?1.42:1);
  const centro=['x','y','z'].map(k=>m.posicao[k]*escalaEspaco);
  const centros=m.tipo==='dobra'
    ?[-1,1].map(lado=>[centro[0],centro[1],centro[2]+lado*13*escala])
    :[centro];
  return {centros,escala};
}

function desenharConstelacao(){
  const visiveis=memoriasNaCena().slice(-MAX_ESTRELAS_VISIVEIS);
  if(!visiveis.length)return;
  const escalaEspaco=compacto?.58:1;
  push();
  noFill();strokeWeight(1.05);
  for(let i=1;i<visiveis.length;i++){
    const anterior=visiveis[i-1],atual=visiveis[i];
    const nasceu=recorteArquivo?undefined:nascimentosMemoria.get(atual.id);
    const progresso=nasceu===undefined?1:constrain((tempo-nasceu-.25)/1.25,0,1);
    if(progresso<=0)continue;
    const fim={x:lerp(anterior.posicao.x,atual.posicao.x,progresso)*escalaEspaco,
      y:lerp(anterior.posicao.y,atual.posicao.y,progresso)*escalaEspaco,
      z:lerp(anterior.posicao.z,atual.posicao.z,progresso)*escalaEspaco};
    const cor=CORES_MEMORIA[atual.tipo];stroke(cor[0],cor[1],cor[2],108);
    line(anterior.posicao.x*escalaEspaco,anterior.posicao.y*escalaEspaco,
      anterior.posicao.z*escalaEspaco,fim.x,fim.y,fim.z);
  }
  noStroke();
  for(const m of visiveis){
    const cor=CORES_MEMORIA[m.tipo],{centros,escala}=geometriaDaEstrela(m);
    push();
    fill(...cor);emissiveMaterial(...cor);
    for(const centro of centros){
      push();translate(...centro);scale(escala);
      if(m.tipo==='dobra')scale(.85,1,.5);
      sphere(m.tamanho,8,6);pop();
    }
    pop();
    if(destacarEstrelaInicial(m))for(const centro of centros)haloDaDescobertaInicial(centro,m.tamanho*1.9);
  }
  pop();
}

let sessaoPreparada;
function prepararSessao(){
  return sessaoPreparada??=iniciarSessao();
}
async function iniciarSessao(){
  podeGravar=await obterPermissaoDeGravacao();
  carregarMemoria();
  atualizarAvisoSessao();
}
async function setup(){
  await prepararSessao();
  if(modoAlternativo){noLoop();return;}
  const canvas = document.createElement('canvas');
  let motivoContexto = '';
  canvas.addEventListener('webglcontextcreationerror', evento => {
    motivoContexto = evento.statusMessage || 'O navegador recusou o contexto gráfico.';
  });
  try {
    const host=document.getElementById('universo');
    compacto=host.clientWidth<650;
    tela=createCanvas(host.clientWidth,host.clientHeight,WEBGL,canvas);
    tela.parent(host);pixelDensity(1);frameRate(40);noStroke();
    randomSeed(91);noiseSeed(91);
    mundo=buildGeometry(construirPlaneta);
    arvore=buildGeometry(construirArvore);
    construirGotas(compacto?1500:2300);
    agua=buildGeometry(()=>{
      for(const g of gotas){
        if(g.reservada)continue;
        push();translate(g.x,g.y,g.z);fill(...g.cor);
        ellipsoid(g.r,g.r*1.52,g.r,6,4);pop();
      }
    });
    aguaReservada=buildGeometry(()=>{
      for(const g of reservadas){
        push();translate(g.x,g.y,g.z);fill(...g.cor);
        ellipsoid(g.r,g.r*1.52,g.r,6,4);pop();
      }
    });
    estrelas=buildGeometry(()=>{
      for(let i=0;i<115;i++){
        const direcao=p5.Vector.random3D().mult(random(1200,1800));
        push();translate(direcao);fill(random(110,190),random(140,185),190);
        sphere(random(.6,1.8),4,3);pop();
      }
    });
    shaderAgua=createShader(VERTICE_AGUA,FRAGMENTO_AGUA);
    tela.elt.addEventListener('webglcontextlost', () => {
      cancelAnimationFrame(retomarJardim);
      noLoop();
      iniciarJardimAlternativo('A conexão com o WebGL foi interrompida. O Jardim continua em projeção 2D.');
    }, {once: true});
    configurarInteracao();
    configurarJardim();
    iniciarNavegacao();
    pronto=true;
    const observarMundos=new MutationObserver(atualizarLoopJardim);
    document.querySelectorAll('dialog').forEach(d=>observarMundos.observe(d,{attributes:true,attributeFilter:['open']}));
    atualizarLoopJardim();
    describe('Um pequeno planeta vivo em três dimensões. Visitas formam líquens, olhares fazem brotos, abrir a redoma cria raízes douradas e a chuva grava veios azuis. As mesmas ações também permanecem como uma constelação colorida.');
  }catch(e){
    const falhaDeContexto = !tela && motivoContexto;
    console.warn('Falha ao iniciar o Jardim WebGL.', falhaDeContexto || e);
    noLoop();
    await iniciarJardimAlternativo(falhaDeContexto
      ? 'Este navegador não disponibilizou WebGL. O Jardim está em projeção alternativa.'
      : 'A cena WebGL não terminou de iniciar. O Jardim está em projeção alternativa.');
  }
}

function configurarJardim(){
  if(controlesJardim)return;
  controlesJardim=true;
  const el=id=>document.getElementById(id);
  for(const id of ['aproximar','redoma','vista','viajar','ir-orbita','ir-areia'])el(id).disabled=false;
  el('chover').onclick=iniciarChuva;
  el('vista').onclick=()=>{if(!confirmarSaidaModo())return;restaurarVista();};
  el('aproximar').onclick=focarRosa;
  el('redoma').onclick=alternarRedoma;
  el('apagar').onclick=apagarMemoria;
  el('chover').disabled=false;
  rosaCongelada=estadoVisualRosa();
  atualizarBotaoRedoma();configurarIntervalo();atualizarAvisoSessao();
  el('estado').textContent=armazenamentoDisponivel?(novaVisita?'O planeta percebe uma presença. Um líquen começa a nascer.':'Céu e matéria preservaram o que aconteceu nesta visita.'):'A visita transforma o planeta agora, mas as marcas desta aba não serão salvas.';
}
function construirPlaneta(){
  fill('#957655');sphere(RAIO,28,18);
  const cores=['#9d8262','#b09570','#786d50','#aa8b62','#737659'];
  for(let i=0;i<95;i++){
    const d=p5.Vector.random3D();
    if(d.y<-.52)continue;
    const r=random(6,16);
    push();translate(d.copy().mult(RAIO-r*.25));rotateX(random(TWO_PI));rotateZ(random(TWO_PI));
    fill(random(cores));ellipsoid(r,r*.65,r*1.15,7,5);pop();
  }
  for(let i=0;i<32;i++){
    const a=random(TWO_PI), y=random(-.25,.68);
    const d=createVector(cos(a)*sqrt(1-y*y),y,sin(a)*sqrt(1-y*y));
    push();translate(d.mult(RAIO+1));fill(random(['#7c8460','#6c7858','#93936b']));
    sphere(random(3,7),6,4);pop();
  }
}

// Na segunda entrega, a constelação deixa de ser apenas um arquivo no céu.
// Cada memória reaparece sobre a matéria: visita vira líquen, observação vira
// broto, abertura vira raiz e chuva vira veio mineral. Como tudo é derivado da
// lista persistida, atualizar a página conserva exatamente o mesmo planeta.
function memoriasDoTipo(tipo){
  return catalogoPorTipo()[tipo];
}

function progressoDaMarca(m, atraso=0){
  if(recorteArquivo)return 1;
  const nasceu=nascimentosMemoria.get(m.id);
  if(nasceu===undefined)return 1;
  return suavizar(atraso,atraso+2.4,Math.max(0,tempo-nasceu));
}

function pontoEsferico(latitude,longitude,altura=2){
  const r=RAIO+altura, c=cos(latitude);
  return createVector(r*c*sin(longitude),r*sin(latitude),r*c*cos(longitude));
}

function orientarEixoY(normal){
  const n=normal.copy().normalize();
  const eixo=createVector(n.z,0,-n.x);
  if(eixo.mag()>.0001)rotate(acos(constrain(n.y,-1,1)),eixo);
  else if(n.y<0)rotateX(PI);
}

function desenharTrilhaSuperficie(pontos,cor,espessura,progresso){
  if(progresso<=0||pontos.length<2)return;
  const total=pontos.length-1, alcance=progresso*total;
  for(let i=0;i<Math.ceil(alcance)&&i<total;i++){
    const fracao=constrain(alcance-i,0,1);
    const fim=p5.Vector.lerp(pontos[i],pontos[i+1],fracao);
    galho(pontos[i],fim,espessura*(.82+.18*fracao),cor);
  }
}

function caminhoEntreDirecoes(inicio,fim,desvio,passos=15){
  const pontos=[];
  for(let j=0;j<=passos;j++){
    const t=j/passos;
    const d=p5.Vector.lerp(inicio,fim,t).normalize();
    const ondulacao=sin(t*PI)*sin(t*PI*3+desvio)*.055;
    d.x+=ondulacao*cos(desvio);d.z+=ondulacao*sin(desvio);d.normalize();
    pontos.push(d.mult(RAIO+2.1));
  }
  return pontos;
}

function desenharLiquens(){
  const marcas=memoriasDoTipo('visita');
  for(let i=0;i<marcas.length;i++){
    const m=marcas[i], s={valor:sementeTexto(m.id+'liquen')};
    const lat=-.15+aleatorioSemente(s)*.72;
    const lon=-.72+aleatorioSemente(s)*1.18;
    const p=pontoEsferico(lat,lon,2.5), n=p.copy().normalize();
    const crescer=progressoDaMarca(m,i*.08);
    fioDaMemoria(m,p);
    push();translate(p);orientarEixoY(n);scale(max(.01,crescer));
    rotateY(aleatorioSemente(s)*TWO_PI);
    noStroke();fill(...mesclarCor([164,142,92],[133,182,103],umidadeVisivel));
    rotateX(HALF_PI);
    torus(4.5+aleatorioSemente(s)*3.2,.66,12,4);
    fill(121,148,94);torus(2.2,.46,10,4);
    noStroke();pop();
  }
}

function desenharRaizes(){
  const marcas=memoriasDoTipo('abertura');
  const inicio=createVector(POSICAO_ROSA.x,POSICAO_ROSA.y,POSICAO_ROSA.z).normalize();
  for(let i=0;i<marcas.length;i++){
    const m=marcas[i], s={valor:sementeTexto(m.id+'raiz')};
    const lat=-.28+aleatorioSemente(s)*.82;
    const lon=-.82+aleatorioSemente(s)*1.35;
    const fim=pontoEsferico(lat,lon,0).normalize();
    const crescer=progressoDaMarca(m,.15), cor=[194,151,76,225];
    const fase=sementeTexto(m.id)%13;
    const principal=caminhoEntreDirecoes(inicio,fim,fase*.9+.3,16);
    fioDaMemoria(m,principal.at(-1));
    frutoDaRaiz(principal.at(-1),crescer);
    desenharTrilhaSuperficie(principal,cor,1.15,crescer);
    const ramifica=principal[6+fase%5].copy().normalize();
    const lado=ramifica.copy().add(createVector((fase%2?-.22:.22),.13,.04)).normalize();
    desenharTrilhaSuperficie(caminhoEntreDirecoes(ramifica,lado,fase+1.8,7),[156,125,69,195],.68,max(0,(crescer-.42)/.58));
  }
}

function desenharVeiosDeChuva(){
  const marcas=memoriasDoTipo('chuva');
  for(let i=0;i<marcas.length;i++){
    const m=marcas[i], s={valor:sementeTexto(m.id+'veio')};
    const a=pontoEsferico(-.58+aleatorioSemente(s)*.25,-.55+aleatorioSemente(s)*1.0,0).normalize();
    const b=pontoEsferico(.28+aleatorioSemente(s)*.38,-.72+aleatorioSemente(s)*1.35,0).normalize();
    const crescer=progressoDaMarca(m,.35);
    const trilha=caminhoEntreDirecoes(a,b,sementeTexto(m.id)%17+2.1,18);
    fioDaMemoria(m,trilha[11]);
    desenharTrilhaSuperficie(trilha,mesclarCor([89,89,101],[68,201,220],umidadeVisivel),.85+umidadeVisivel,crescer);
    if(crescer>.55){
      const brilho=.45+.25*sin(tempo*1.15+i);
      const p=p5.Vector.lerp(a,b,.62).normalize().mult(RAIO+2.8);
      push();translate(p);emissiveMaterial(75,148,157);sphere(1.2+brilho,7,5);pop();
    }
  }
}

function geometriaDoBroto(m){
  const s={valor:sementeTexto(m.id+'broto')};
  const lat=-.36+aleatorioSemente(s)*.78,lon=-.65+aleatorioSemente(s)*1.12;
  const base=pontoEsferico(lat,lon,2.2),n=base.copy().normalize();
  const crescer=progressoDaMarca(m,.55),altura=(7+aleatorioSemente(s)*5)*crescer;
  const topo=p5.Vector.add(base,n.copy().mult(altura*(.48+.8*umidadeVisivel)));
  topo.y+=altura*(1-umidadeVisivel)*.38;
  return {base,n,crescer,topo};
}
function pontoDaDescobertaVisivel(p,pose){
  const v=p.map((x,j)=>x-pose[j]),d2=v.reduce((s,x)=>s+x*x,0);
  if(d2<1||v.reduce((s,x,j)=>s+x*(pose[j+3]-pose[j]),0)<=0)return false;
  const t=Math.max(0,Math.min(1,-v.reduce((s,x,j)=>s+x*pose[j],0)/d2));
  if(Math.hypot(...v.map((x,j)=>pose[j]+t*x))<RAIO)return false;
  const q=worldToScreen(...p);
  return Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=8&&q.x<=width-8&&q.y>=8&&q.y<=height-8;
}
function atualizarDescobertaWebGL(pose,dt){
  const m=descobertaInicial&&memoria.memorias.find(m=>m.id===descobertaInicial.id);
  if(!m){notificarOrientacaoInicial();return;}
  const estrela=geometriaDaEstrela(m).centros[0],{topo,crescer}=geometriaDoBroto(m);
  const broto=[topo.x,topo.y,topo.z],estrelaVisivel=pontoDaDescobertaVisivel(estrela,pose),brotoVisivel=crescer>.01&&pontoDaDescobertaVisivel(broto,pose);
  const expostos=estrelaVisivel&&brotoVisivel&&pontosDaDescobertaExpostos(tela.elt,[estrela,broto].map(p=>{const q=worldToScreen(...p);return[q.x,q.y];}),width,height);
  atualizarDescobertaInicial(dt,estrelaVisivel,brotoVisivel,expostos);
}
// Anéis estáticos voltados para a câmera: nenhum pulso, voo ou movimento novo.
function haloDaDescobertaInicial(p,raio){
  if(!poseAnterior)return;
  const normal=createVector(poseAnterior[0]-p[0],poseAnterior[1]-p[1],poseAnterior[2]-p[2]).normalize();
  const eixo=createVector(-normal.y,normal.x,0);
  push();translate(...p);
  if(eixo.mag()>.0001)rotate(acos(constrain(normal.z,-1,1)),eixo);
  else if(normal.z<0)rotateX(PI);
  noFill();stroke(255,221,190,235);strokeWeight(1.5);ellipse(0,0,raio*2,raio*2);pop();
}
function desenharBrotos(){
  const marcas=memoriasDoTipo('observacao');
  for(let i=0;i<marcas.length;i++){
    const m=marcas[i],{base,n,crescer,topo}=geometriaDoBroto(m);
    fioDaMemoria(m,base);
    if(crescer<=.001)continue;
    galho(base,topo,.72,[91,137,86,235]);
    push();translate(topo);scale(max(.01,crescer));
    fill(205,126,148);emissiveMaterial(134,55,78);sphere(2.2,8,6);
    for(let j=0;j<4;j++){
      push();rotate(j*HALF_PI,n);translate(2.1,0,0);fill(221,149,164);ellipsoid(2.8,1.25,1.8,7,5);pop();
    }
    pop();
    if(destacarBrotoInicial(m))haloDaDescobertaInicial([topo.x,topo.y,topo.z],8);
  }
}

function desenharTransformacoes(){
  push();
  for(const m of memoriasDoTipo('dobra')){
    const p=pontoEsferico(-.55,.58,3);fioDaMemoria(m,p);
    push();translate(p);orientarEixoY(p);emissiveMaterial(212,143,112);
    for(const l of [-1,1]){push();translate(3*l,1,0);rotateZ(l*.32);box(2,8,2);pop();}pop();
  }
  for(const m of memoriasDoTipo('areia')){
    const s={valor:sementeTexto(m.id)},p=pontoEsferico(-.82,-.4+.65*aleatorioSemente(s),4);
    fioDaMemoria(m,p);push();translate(p);orientarEixoY(p);fill(122,137,83);cylinder(.8,8,6,1);
    translate(0,5,0);for(let i=0;i<5;i++){push();rotateY(i*TWO_PI/5);translate(2,0,0);emissiveMaterial(239,193,103);ellipsoid(2.6,.9,1.5);pop();}pop();
  }
  for(const m of memoriasDoTipo('sinal')){
    const s={valor:sementeTexto(m.id+'farol')};
    const p=pontoEsferico(-.44+.5*aleatorioSemente(s),-.4+aleatorioSemente(s),3);
    fioDaMemoria(m,p);
    push();translate(p);orientarEixoY(p);
    fill(111,95,136);cylinder(1.3,7,8,1);
    translate(0,4,0);emissiveMaterial(171,139,213);sphere(1.65,8,6);pop();
  }
  desenharLiquens();
  desenharRaizes();
  desenharVeiosDeChuva();
  desenharBrotos();
  pop();
}

function galho(a,b,raio,cor){
  const vetor=p5.Vector.sub(b,a), comprimento=vetor.mag();
  const direcao=vetor.copy().normalize();
  const eixo=createVector(direcao.z,0,-direcao.x);
  push();translate(p5.Vector.add(a,b).mult(.5));
  if(eixo.mag()>0.0001)rotate(acos(constrain(direcao.y,-1,1)),eixo);
  else if(direcao.y<0)rotateX(PI);
  if(Array.isArray(cor))fill(...cor);else fill(cor);
  cylinder(raio,comprimento,8,1);pop();
}

function construirArvore(){
  const base=createVector(0,76,0), junta=createVector(3,110,0);
  for(let i=0;i<7;i++){
    const a=i*TWO_PI/7;
    galho(createVector(cos(a)*28,74,sin(a)*28),junta,2.4,'#66513b');
  }
  galho(base,createVector(8,141,0),6,'#70523a');
  galho(createVector(8,138,0),createVector(-3,180,4),4.2,'#846044');
  const pontas=[];
  for(let i=0;i<9;i++){
    const a=i*2.39996;
    const de=createVector(5,130+i*4,1);
    const meio=createVector(cos(a)*24,168+i*3,sin(a)*24);
    const fim=createVector(cos(a)*43,192+i*2,sin(a)*38);
    galho(de,meio,2.7,'#806045');galho(meio,fim,1.6,'#97754e');
    pontas.push(fim);
  }
  const paleta=['#829582','#657f71','#a3ad87','#b8b98d','#738b79'];
  for(const p of pontas){
    for(let j=0;j<5;j++){
      push();translate(p.x+random(-13,13),p.y+random(-7,18),p.z+random(-12,12));
      rotateY(random(TWO_PI));rotateZ(random(-.5,.5));fill(random(paleta));
      ellipsoid(random(9,17),random(9,15),random(7,13),8,6);pop();
    }
  }
  for(const p of [pontas[1],pontas[4],pontas[7]]){
    push();translate(p.x,p.y+19,p.z+7);fill('#cf9c56');sphere(3.2,8,6);pop();
  }
}

function construirGotas(quantidade){
  for(let i=0;i<quantidade;i++){
    const u=(i+.5)/quantidade, t=PI*u, a=i*2.399963;
    const raio=235*sin(t)*(.52+.62*u)+random(-5,5)*sin(t);
    const g={x:cos(a)*raio,y:-330+640*u,z:sin(a)*raio,
      r:random(.85,2.05),fase:random(TWO_PI),reservada:false,
      cor:random([[69,126,144],[93,154,165],[124,175,177],[57,107,128],[158,192,185]])};
    if(g.y<-100&&g.y>-250&&g.z>5&&abs(g.x)<80&&reservadas.length<110){
      g.reservada=true;reservadas.push(g);
    }
    gotas.push(g);
  }
}

function restaurarVista(){
  vista.azimute=.34;vista.elevacao=-.13;vista.distancia=820;vista.foco=0;tempoObservandoRosa=0;
  document.getElementById('estado').textContent='O céu se lembra. No chão, cada encontro continua crescendo.';
  rosaVisivelInicial=false;notificarOrientacaoInicial();
}
function focarRosa(){
  vista.azimute=.42;vista.elevacao=-.37;vista.distancia=345;vista.foco=1;
  tempoObservandoRosa=0;
  document.getElementById('estado').textContent=memoria.acoesSessao.observacao
    ?'A rosa já reconhece este olhar.':'Permaneça por um instante. A rosa percebe quem a observa.';
  rosaVisivelInicial=false;notificarOrientacaoInicial();
}
function atualizarBotaoRedoma(){
  const botao=document.getElementById('redoma');
  if(botao)botao.textContent=redomaAberta?'Fechar redoma':'Abrir redoma';
}
function alternarRedoma(){
  if(redomaAberta)rosaCongelada=estadoVisualRosa();
  redomaAberta=!redomaAberta;
  atualizarBotaoRedoma();
  if(redomaAberta){
    const nasceu=registrarMemoria('abertura');
    if(ciclo&&!ciclo.rosaMolhada){molharRosa();document.getElementById('estado').textContent='A redoma se abre durante a chuva. A água alcança a rosa.';return;}
    if(nasceu)document.getElementById('estado').textContent='Uma estrela se acende; uma raiz dourada atravessa a matéria.';
    else if(!rosaAtiva)document.getElementById('estado').textContent='A redoma foi aberta. Agora a chuva pode tocar a rosa.';
    else document.getElementById('estado').textContent='A redoma foi aberta. A rosa volta a sentir o tempo.';
  }else{
    document.getElementById('estado').textContent='A redoma foi fechada. A rosa fica preservada no estado em que está.';
  }
}

function iniciarChuva(){
  if(ciclo||!pronto)return;
  memoria.ultimaChuva=Date.now();
  memoria.horasDesdeAgua=0;
  memoria.intensidade=redomaAberta?.95:.69;
  salvarMemoria();
  const nasceu=registrarMemoria('chuva');
  ciclo={inicio:tempo,rosaMolhada:false};
  for(const g of reservadas){
    g.atraso=random(0,1.5);g.duracao=random(1.3,2.3);g.atingiu=false;
    g.origem=createVector(g.x+1.7*sin(tempo*.47+g.y*.025+g.z*.013),
      g.y+2.2*sin(tempo*.55+g.x*.022+g.z*.018),g.z+1.5*cos(tempo*.41+g.y*.021+g.x*.014));
    g.alvo=g.origem.copy().normalize().mult(RAIO+1);
  }
  if(redomaAberta){
    molharRosa();
    document.getElementById('estado').textContent=nasceu
      ?'A chuva grava um veio azul no planeta. A rosa começa a despertar.'
      :'A chuva toca a rosa aberta. Ela começa a despertar.';
  }else{
    document.getElementById('estado').textContent=nasceu
      ?'A chuva grava o solo em azul, mas a redoma impede que alcance a rosa.'
      :'A chuva cai do lado de fora, mas a redoma fechada impede qualquer mudança na rosa.';
  }
  document.getElementById('chover').disabled=true;
}

function molharRosa(){
  if(ciclo)ciclo.rosaMolhada=true;
  estadoAntesDeRecomecar=estadoRosa();tempoVidaRosa=0;rosaAtiva=true;etapaRosa=0;
  memoria.intensidade=.95;salvarMemoria();
}
function rosaNoEnquadramento(pose,projetar,largura,altura){
  if(vista.foco<=.92||vista.distancia>=520||paradaAtual>=0||voo)return false;
  const normal=[31,-70,27].map(v=>v/Math.hypot(31,70,27));
  const centro=normal.map(v=>v*102);
  const linha=normal.reduce((s,v,i)=>s+v*(pose[i]-centro[i]),0);
  if(linha<=12)return false;
  const q=projetar(...centro);
  return Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=12&&q.x<=largura-12&&q.y>=12&&q.y<=altura-12;
}
function atualizarSimulacao(dt,rosaVisivel){
  rosaVisivelInicial=!!rosaVisivel;
  tempo+=dt;pintarClima(dt);
  const modoLeitura=indiceArquivo!==null||imaginarAusencia;
  aberturaRedoma+=(Number(redomaAberta)-aberturaRedoma)*Math.min(1,dt*8);
  if(!modoLeitura&&rosaAtiva&&redomaAberta)tempoVidaRosa+=dt;
  if(!modoLeitura&&paradaAtual<0&&rosaVisivel&&!memoria.acoesSessao.observacao){
    tempoObservandoRosa+=dt;
    if(tempoObservandoRosa>=2&&registrarMemoria('observacao'))document.getElementById('estado').textContent='O olhar permanece: uma estrela nasce e um pequeno broto rompe o chão.';
  }else tempoObservandoRosa=0;
  if(ciclo&&tempo-ciclo.inicio>10){
    ciclo=null;atualizarModos();
    if(!modoLeitura)document.getElementById('estado').textContent=redomaAberta?'A chuva já passou.':'A chuva passou. A rosa segue preservada sob a redoma fechada.';
  }
  if(rosaAtiva&&redomaAberta&&!modoLeitura){
    const etapa=tempoVidaRosa>=29?3:tempoVidaRosa>=17?2:tempoVidaRosa>=2?1:0;
    if(etapa>etapaRosa){etapaRosa=etapa;document.getElementById('estado').textContent=['','A rosa desabrocha dentro do pequeno mundo.','O tempo passa. Com a redoma aberta, a rosa começa a murchar.','A rosa secou. Talvez outra chuva a faça recomeçar.'][etapa];}
  }
}
function draw(){
  if(!pronto||modoAlternativo)return;
  if(document.querySelector('dialog[open]')||visitaPausada()){quadroJardimPausado=true;return;}
  const dt=quadroJardimPausado?0:min(deltaTime,250)/1000;quadroJardimPausado=false;
  clear();
  const alvoX=lerp(compacto?0:-100,POSICAO_ROSA.x,vista.foco);
  const alvoY=lerp(compacto?-18:-10,POSICAO_ROSA.y-24,vista.foco);
  const alvoZ=lerp(0,POSICAO_ROSA.z,vista.foco);
  const distancia=vista.distancia*(compacto?1.12:1);
  // A faixa de controles agora fica fora da cena; a lente um pouco mais fechada
  // preserva o tamanho do planeta em desktop sem encobrir a árvore.
  perspective(compacto?PI/3:PI/4,width/height,10,5000);
  const pose=cameraDoPasseio([alvoX+distancia*cos(vista.elevacao)*sin(vista.azimute),
    alvoY+distancia*sin(vista.elevacao),alvoZ+distancia*cos(vista.elevacao)*cos(vista.azimute),
    alvoX,alvoY,alvoZ],dt);
  camera(...pose,0,1,0);
  atualizarSimulacao(dt,rosaNoEnquadramento(pose,(x,y,z)=>worldToScreen(x,y,z),width,height));
  mapearEstrelas(pose);
  atualizarDescobertaWebGL(pose,dt);
  noStroke();
  push();emissiveMaterial(160);model(estrelas);pop();
  ambientLight(80,90,103);
  directionalLight(245,173+38*umidadeVisivel,117+56*umidadeVisivel,-.5,.5,-1);
  directionalLight(80,104+72*umidadeVisivel,110+104*umidadeVisivel,.8,-.1,.4);
  pointLight(160,183,183,-170,-160,240);
  desenharConstelacao();
  push();shininess(8);model(mundo);model(arvore);pop();
  desenharTransformacoes();
  desenharRosaNaRedoma();
  push();shader(shaderAgua);shaderAgua.setUniform('uTempo',tempo);model(agua);
  if(!ciclo)model(aguaReservada);
  pop();resetShader();
  if(ciclo)desenharReservadas();
  desenharImpactos();

}

function desenharReservadas(){
  const decorrido=ciclo?tempo-ciclo.inicio:0;
  for(const g of reservadas){
    let x=g.x+1.7*sin(tempo*.47+g.y*.025+g.z*.013);
    let y=g.y+2.2*sin(tempo*.55+g.x*.022+g.z*.018);
    let z=g.z+1.5*cos(tempo*.41+g.y*.021+g.x*.014), tamanho=1;
    if(ciclo){
      const queda=(decorrido-g.atraso)/g.duracao;
      if(queda>=0&&queda<1){
        const p=p5.Vector.lerp(g.origem,g.alvo,queda*queda);x=p.x;y=p.y;z=p.z;
      }else if(queda>=1){
        if(!g.atingiu){g.atingiu=true;impactos.push({p:g.alvo.copy(),inicio:tempo});}
        tamanho=constrain((decorrido-6)/4,0,1);
        tamanho=tamanho*tamanho*(3-2*tamanho);
        if(tamanho<=.01)continue;
      }
    }
    push();translate(x,y,z);fill(...g.cor);specularMaterial(165,209,215);shininess(40);
    ellipsoid(g.r*tamanho,g.r*1.52*tamanho,g.r*tamanho,6,4);pop();
  }
}

function desenharImpactos(){
  for(let i=impactos.length-1;i>=0;i--){
    const impacto=impactos[i], idade=tempo-impacto.inicio;
    if(idade>1.15){impactos.splice(i,1);continue;}
    const n=impacto.p.copy().normalize(), eixo=createVector(-n.y,n.x,0);
    push();translate(n.copy().mult(RAIO+1.5));
    if(eixo.mag()>.0001)rotate(acos(constrain(n.z,-1,1)),eixo);
    else if(n.z<0)rotateX(PI);
    fill(126,183,177);ambientMaterial(126,183,177);
    torus(1+idade*9,max(.08,.65*(1-idade/1.15)),12,4);pop();
  }
}

function suavizar(a,b,t){
  const v=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return v*v*(3-2*v);
}
function estadoRosa(){
  if(!rosaAtiva)return {crescer:0, abrir:0, secar:0, perder:0};
  const idade=tempoVidaRosa;
  const atual={
    crescer:suavizar(.6,5.2,idade),
    abrir:suavizar(2.0,6.3,idade),
    secar:suavizar(17,29,idade),
    perder:suavizar(22,30,idade)
  };
  if(estadoAntesDeRecomecar && idade<1.3){
    const p=suavizar(0,1.3,idade);
    for(const k of Object.keys(atual)) atual[k]=estadoAntesDeRecomecar[k]+(atual[k]-estadoAntesDeRecomecar[k])*p;
  }
  return atual;
}
function mesclarCor(saudavel,seca,t){
  return saudavel.map((v,i)=>lerp(v,seca[i],t));
}

function desenharRosaNaRedoma(){
  const normal=createVector(POSICAO_ROSA.x,POSICAO_ROSA.y,POSICAO_ROSA.z).normalize();
  const eixo=createVector(-normal.z,0,normal.x);
  push();
  translate(normal.copy().mult(RAIO+2));
  rotate(acos(constrain(-normal.y,-1,1)),eixo);
  push();translate(0,-1,0);fill(78,64,49);cylinder(25,3,28,1);pop();
  push();translate(0,-3,0);rotateX(HALF_PI);fill(177,138,85);torus(23.3,1.35,30,6);pop();
  desenharFlor();
  desenharRedomaMovel();
  pop();
}

function estadoVisualRosa(){
  const estado=estadoRosa();
  return {...estado,vivo:Math.max(estado.crescer,familiaridade*.34+umidadeVisivel*.27),abertura:Math.max(estado.abrir,familiaridade*.13),familiaridade,idade:tempoVidaRosa};
}
function visualRosaAtual(){return redomaAberta||!rosaCongelada?estadoVisualRosa():rosaCongelada;}
function desenharFlor(){
  const estado=visualRosaAtual(),{vivo,abertura}=estado,seco=estado.secar;
  // A familiaridade não vira um nível visível: ela aparece na postura. O
  // movimento é limitado e interpolado para a rosa nunca parecer um ponteiro.
  const movimento=redomaAberta?1:0;
  push();
  rotateZ(Math.sin(tempo*.55)*.035*estado.familiaridade*movimento);
  const haste=11+23*vivo-6*seco;
  const curvatura=9*seco;
  const base=createVector(0,-4,0);
  const meio=createVector(1.3+curvatura*.24,-4-haste*.52,0);
  const topo=createVector(curvatura,-4-haste+6*seco,0);
  const caule=mesclarCor([88,126,82],[113,95,67],seco);
  galho(base,meio,1.15+vivo*.32,caule);
  galho(meio,topo,.9+vivo*.15,caule);
  for(let i=0;i<2;i++){
    push();
    translate(lerp(base.x,meio.x,.65),lerp(base.y,meio.y,.65),0);
    rotateY(i*PI+(.35*sin(estado.idade*.35)));
    rotateZ((i===0?-.7:.7)+seco*.75);
    fill(...mesclarCor([101,146,99],[131,111,74],seco));
    translate(3.3+vivo*1.7,0,0);
    ellipsoid((4+vivo*2)*(1-.35*seco),1.15,2.6,10,6);
    pop();
  }
  push();translate(topo);rotateZ(-.8*seco);
  const corPetala=mesclarCor([201,82,102],[113,83,77],seco);
  const corInterna=mesclarCor([239,147,133],[148,104,92],seco);
  const tamanho=.32+.68*vivo;
  scale(tamanho);
  fill(...mesclarCor([74,112,71],[106,93,64],seco));
  push();translate(0,2,0);cone(4.2,7,8,1);pop();
  for(let i=0;i<5;i++){
    const perda=suavizar(.21+i*.14,.47+i*.14,estado.perder);
    if(perda>.995)continue;
    push();rotateY(TWO_PI*i/5+.24);
    translate(2.3+4.5*abertura,-1-1.6*abertura,0);
    rotateZ(-.15-.7*abertura-.4*seco);
    fill(...corPetala,255*(1-perda));
    ellipsoid(2.7+2.4*abertura,5.6+1.7*abertura,2.8+2*abertura,10,8);
    pop();
  }
  for(let i=0;i<4;i++){
    push();rotateY(TWO_PI*i/4+.6);
    translate(1+2.7*abertura,-1.2,0);
    rotateZ(-.15-.38*abertura+.4*seco);
    fill(...corInterna);
    ellipsoid(2.05+abertura,4.15+abertura,2.1+abertura,9,7);pop();
  }
  push();translate(0,-2.3,0);
  fill(...mesclarCor([230,180,108],[98,91,75],seco));
  sphere(1.9,10,7);pop();
  pop();
  if(estado.perder>.22){
    const d=suavizar(.22,.93,estado.perder);
    push();translate(8*d,-25+21*d,5*d);
    rotateZ(d*2.8);rotateY(d*2.3);
    fill(...mesclarCor([206,91,101],[129,92,76],seco));
    ellipsoid(2.1,4,1.15,9,6);pop();
  }
  pop();
}

function desenharRedomaMovel(){
  const abrir=aberturaRedoma;
  push();
  translate(-17*abrir,-24*abrir,9*abrir);
  rotateZ(-.55*abrir);
  desenharCampanula();
  pop();
}

function desenharCampanula(){
  push();
  fill(106,171,184,23);
  translate(0,-23,0);
  cylinder(21.5,38,28,1,false,false);
  pop();
  fill(121,183,193,23);
  const partes=6, passos=26, raio=21.5;
  for(let j=0;j<partes;j++){
    const t0=HALF_PI*j/partes, t1=HALF_PI*(j+1)/partes;
    beginShape(TRIANGLE_STRIP);
    for(let i=0;i<=passos;i++){
      const a=TWO_PI*i/passos;
      for(const t of [t0,t1]){
        const s=sin(t),c=cos(t);
        normal(s*cos(a),-c,s*sin(a));
        vertex(raio*s*cos(a),-42-raio*c,raio*s*sin(a));
      }
    }
    endShape();
  }
  push();translate(0,-4.5,0);rotateX(HALF_PI);fill(183,142,87);torus(21.7,.85,30,5);pop();
  push();translate(0,-42,0);rotateX(HALF_PI);fill(154,191,194,90);torus(21.5,.42,30,5);pop();
  noFill();strokeWeight(1);
  for(const ang of [.3,.67,2.85]){
    stroke(196,232,232,ang===.3?120:44);
    beginShape();
    for(let j=0;j<=15;j++){
      const altura=j/15;
      const arco=altura<.65?0:(altura-.65)/.35;
      const r=altura<.65?22:22*cos(arco*HALF_PI);
      const y=altura<.65?-4-altura/.65*38:-42-22*sin(arco*HALF_PI);
      vertex(r*sin(ang),y,r*cos(ang));
    }
    endShape();
  }
  noStroke();
  push();translate(0,-64,0);fill(193,157,102);sphere(2.4,10,8);pop();
}

function configurarInteracao(){
  const c=tela.elt;
  function referencia(){
    const p=[...dedos.values()];
    if(p.length===1)return{x:p[0].x,y:p[0].y,n:1};
    if(p.length>=2)return{d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),n:2};
    return null;
  }
  c.addEventListener('pointerdown',e=>{if(visitaPausada()||(e.pointerType==='mouse'&&e.button!==0))return;dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});c.setPointerCapture(e.pointerId);gesto=referencia();});
  c.addEventListener('pointermove',e=>{
    if(!dedos.has(e.pointerId))return;
    dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});const novo=referencia();
    if(gesto&&novo&&gesto.n===novo.n){
      if(novo.n===1){vista.azimute-=(novo.x-gesto.x)*.006;vista.elevacao=constrain(vista.elevacao-(novo.y-gesto.y)*.005,-1.1,1.1);}
      else if(novo.d>0)vista.distancia=constrain(vista.distancia*gesto.d/novo.d,vista.foco?230:620,1400);
    }
    gesto=novo;
  });
  for(const evento of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(evento,e=>{dedos.delete(e.pointerId);gesto=referencia();});
  c.addEventListener('wheel',e=>{e.preventDefault();vista.distancia=constrain(vista.distancia*exp(e.deltaY*.001),vista.foco?230:620,1400);},{passive:false});
  c.addEventListener('contextmenu',e=>e.preventDefault());
}
function windowResized(){
  if(modoAlternativo||!tela||!pronto)return;
  const host=document.getElementById('universo');compacto=host.clientWidth<650;
  resizeCanvas(host.clientWidth,host.clientHeight);
}
