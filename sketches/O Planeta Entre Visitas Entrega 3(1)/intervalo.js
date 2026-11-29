/* O tempo fora do quadro. Compartilha o histórico da etapa 2 na mesma origem. */
const HORA = 3600000;
const NOMES_DO_RASTRO = {
  areia:'Uma gota desapareceu no deserto. Fora da redoma, nasceu uma flor cor de areia.',
  dobra:'Duas ruas se encontraram no olhar. Gire o Jardim: as duas luzes podem parecer uma só.',
  sinal:'Um sinal da Maré atravessou o intervalo até o Jardim.',
  visita:'Uma chegada deixou um líquen.',
  observacao:'Um olhar demorado fez nascer um broto.',
  abertura:'A redoma aberta deixou uma raiz dourada.',
  chuva:'A água escreveu um veio sobre o chão.'
};
let imaginarAusencia = false, indiceArquivo = null, recorteArquivo = null;
let umidadeVisivel = .24, climaExibido = '', agoraClimatico = 0;
let ultimaPresenca = 0, cacheMemorias = null;
const $id = id => document.getElementById(id);

function umidadeNoInstante(agora, ultimaChuva, intensidade=.90){
  const horas=Math.max(0,(agora-ultimaChuva)/HORA);
  return ultimaChuva>0 ? .08+(intensidade-.08)*Math.exp(-horas/18) : .24;
}

function restaurarClima(agora){
  const horas=memoria.horasDesdeAgua;
  memoria.horasDesdeAgua=Number.isFinite(horas)?Math.max(0,Math.min(2000,horas)):0;
  ultimaPresenca=Math.min(agora,Number.isFinite(memoria.ultimaPresenca)?memoria.ultimaPresenca:memoria.ultimaVisitaEm);
  if(!Number.isFinite(memoria.ultimaChuva)){
    const chuva=memoria.memorias.findLast(m=>m.tipo==='chuva');
    memoria.ultimaChuva=chuva?.instante || 0;
  }
  if(!Number.isFinite(memoria.intensidade))memoria.intensidade=.90;
  memoria.intensidade=Math.min(.98,Math.max(.08,memoria.intensidade));
  memoria.ultimaPresenca=agora;
}

function registrarPresenca(){
  if(!memoria || document.visibilityState==='hidden')return;
  const agora=Date.now();
  if(agora-memoria.ultimaPresenca>=INTERVALO_NOVA_VISITA){
    memoria.sessaoId=String(agora);
    memoria.sessaoIniciadaEm=agora;
    memoria.acoesSessao={};
    memoria.visitas+=1;
    memoria.ultimaVisitaEm=agora;
    memoria.ultimaPresenca=agora;
    tempoObservandoRosa=0;
    registrarMemoria('visita');
    if(indiceArquivo===null&&!imaginarAusencia)$id('estado').textContent='O planeta reconhece que você voltou.';
  }else{
    memoria.ultimaPresenca=agora;
    salvarMemoria();
  }
}

function memoriasNaCena(){
  return recorteArquivo ?? memoria.memorias;
}

function catalogoPorTipo(){
  const lista=memoriasNaCena();
  if(cacheMemorias?.lista!==lista || cacheMemorias.total!==lista.length){
    const grupos={visita:[],observacao:[],abertura:[],chuva:[],sinal:[],dobra:[],areia:[]};
    for(let i=lista.length-1;i>=0;i--){
      const m=lista[i], grupo=grupos[m.tipo];
      if(grupo.length<MAX_MARCAS_POR_TIPO)grupo.unshift(m);
      if(Object.values(grupos).every(g=>g.length===MAX_MARCAS_POR_TIPO))break;
    }
    cacheMemorias={lista,total:lista.length,grupos};
  }
  return cacheMemorias.grupos;
}

function pintarClima(dt){
  agoraClimatico=Date.now();
  let instante=agoraClimatico+(imaginarAusencia?48*HORA:0);
  let chuva=memoria.ultimaChuva, intensidade=memoria.intensidade;
  if(recorteArquivo){
    instante=recorteArquivo.at(-1).instante;
    chuva=recorteArquivo.findLast(m=>m.tipo==='chuva')?.instante || 0;
    intensidade=.90;
  }
  const horasViagem=recorteArquivo?0:(memoria.horasDesdeAgua||0);
  const alvo=chuva?umidadeNoInstante(instante+horasViagem*HORA,chuva,intensidade):.08+.16*Math.exp(-horasViagem/18);
  // Antes da primeira chuva, a reserva inicial também diminui no ensaio.
  const destino=!chuva&&imaginarAusencia?.08+.16*Math.exp(-(48+horasViagem)/18):alvo;
  umidadeVisivel+=(destino-umidadeVisivel)*(1-Math.exp(-dt*2.8));
  const nome=destino>.65?'Chão recém-molhado':destino>.30?'Umidade entre as pedras':destino>.16?'Terra em repouso':'Terra seca, memória intacta';
  if(climaExibido!==nome){
    climaExibido=nome;
    $id('pulso').textContent=nome;
  }
  $id('experiencia').style.setProperty('--seco',(.64*(1-umidadeVisivel)).toFixed(2));
}

function mostrarArquivo(indice){
  indiceArquivo=Math.max(0,Math.min(memoria.memorias.length-1,indice));
  recorteArquivo=memoria.memorias.slice(0,indiceArquivo+1);
  const m=recorteArquivo.at(-1);
  if(!m){indiceArquivo=null;recorteArquivo=null;atualizarModos();return;}
  const data=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(m.instante);
  $id('ficha').textContent=NOMES_DO_RASTRO[m.tipo]+(m.tipo==='sinal'?(Number.isInteger(m.fragmentos)?' Fragmentos: '+m.fragmentos+'/3.':' Fragmentos não registrados nesta memória.'):'')+' '+data;
  $id('anterior').disabled=indiceArquivo===0;
  $id('posterior').disabled=indiceArquivo===memoria.memorias.length-1;
  atualizarFamiliaridade();
}

function atualizarModos(){
  const arquivo=indiceArquivo!==null, bloqueado=arquivo||imaginarAusencia;
  $id('leitura').hidden=!arquivo;
  $id('aproximar').disabled=bloqueado;
  $id('redoma').disabled=bloqueado;
  $id('chover').disabled=bloqueado||!!ciclo;
  $id('intervalo').setAttribute('aria-pressed',String(imaginarAusencia));
  $id('arquivo').setAttribute('aria-pressed',String(arquivo));
  $id('intervalo').textContent=imaginarAusencia?'Voltar ao presente':'Imaginar 48 h de ausência';
  $id('arquivo').textContent=arquivo?'Fechar arquivo':'Revisitar uma memória';
  notificarOrientacaoInicial();
}

function confirmarSaidaModo(){
  if(indiceArquivo!==null||imaginarAusencia){
    if(!window.confirm('Voltar ao presente e encerrar '+(imaginarAusencia?'o ensaio de ausência':'a leitura da memória')+'?'))return false;
    indiceArquivo=null;recorteArquivo=null;imaginarAusencia=false;atualizarFamiliaridade();atualizarModos();
    $id('estado').textContent='Você voltou ao presente.';
  }
  if(paradaAtual>=0)mudarParada(-1);
  return true;
}
function configurarIntervalo(){
  $id('intervalo').disabled=false;
  $id('arquivo').disabled=false;
  $id('intervalo').onclick=()=>{
    imaginarAusencia=!imaginarAusencia;
    indiceArquivo=null;recorteArquivo=null;
    restaurarVista();atualizarFamiliaridade();atualizarModos();
    $id('estado').textContent=imaginarAusencia?'Ensaio de 48 horas. O planeta real não foi alterado.':'Você voltou ao presente.';
  };
  $id('arquivo').onclick=()=>{
    imaginarAusencia=false;
    restaurarVista();
    if(indiceArquivo===null)mostrarArquivo(memoria.memorias.length-1);
    else{indiceArquivo=null;recorteArquivo=null;atualizarFamiliaridade();}
    atualizarModos();
    $id('estado').textContent=indiceArquivo!==null?'As estrelas posteriores se apagam só nesta leitura.':'A constelação voltou ao presente.';
  };
  $id('anterior').onclick=()=>{if(indiceArquivo!==null)mostrarArquivo(indiceArquivo-1);};
  $id('posterior').onclick=()=>{if(indiceArquivo!==null)mostrarArquivo(indiceArquivo+1);};
  const registrarSaida=()=>{if(memoria){memoria.ultimaPresenca=Date.now();salvarMemoria();}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)registrarSaida();else registrarPresenca();});
  window.addEventListener('pagehide',()=>{if(document.visibilityState==='visible')registrarSaida();});
  setInterval(registrarPresenca,60000);
}

function fioDaMemoria(m,p){
  if((indiceArquivo===null||recorteArquivo.at(-1)!==m)&&!ligarDescobertaInicial(m))return;
  const cor=CORES_MEMORIA[m.tipo], escala=compacto?.58:1;
  const estrela=createVector(m.posicao.x*escala,m.posicao.y*escala,m.posicao.z*escala);
  const meio=p5.Vector.lerp(p,estrela,.5);meio.y-=30;
  push();noFill();stroke(...cor,210);strokeWeight(1.6);
  beginShape();for(let i=0;i<=24;i++){
    const t=i/24, u=1-t;
    vertex(u*u*p.x+2*u*t*meio.x+t*t*estrela.x,u*u*p.y+2*u*t*meio.y+t*t*estrela.y,u*u*p.z+2*u*t*meio.z+t*t*estrela.z);
  }
  endShape();pop();
}

// Água e aberturas juntas permitem que frutos de âmbar surjam nas raízes.
function frutoDaRaiz(p,crescer){
  if(!catalogoPorTipo().chuva.length||crescer<.65)return;
  const v=umidadeVisivel*4+.45,n=p.copy().normalize();
  push();translate(p5.Vector.add(p,n.mult(v)));
  fill(...mesclarCor([163,110,83],[243,175,82],umidadeVisivel));
  ellipsoid(v*.8,v*1.15,v*.8,9,6);pop();
}
