/* A Maré — escala longitudinal em metros fictícios. A câmera muda de lado
   ao correr: a montanha sai de vista, mas a sombra e a espuma a denunciam. */
const MARE_FIM=252;
const CANAIS=[
  // início, comprimento, centro lateral, meia largura; centro livre nos extremos.
  [29,68,-.69,.37],[60,29,0,.34],[102,12,.52,.22],
  [134,31,0,.35],[157,69,.69,.37],[215,20,-.35,.19]
];
// Largura visual do ferro (~54 px) + meia largura do astronauta (~12 px),
// na escala de 415 px por unidade lateral: .16, com uma pequena tolerancia.
const FERROS=[[50,.05],[85,-.65],[113,.25],[151,.60],[190,.05],[224,-.58]];
const novaMare=()=>({fase:'escuta',espera:0,x:0,d:0,t:0,onda:-54,penalidade:0,ferros:new Set(),partes:0});
function iniciarFuga(m){if(m.fase==='escuta'){m.fase='fuga';m.onda=-54+3.8*m.espera;}}
function aguaProfundaMare(m){return CANAIS.some(([a,n,x,l])=>m.d>=a&&m.d<a+n&&Math.abs(m.x-x)<l);}
function passoMare(m,dt,lado){
  if(m.fase==='escuta'){
    m.espera=Math.min(12,m.espera+dt);
    m.partes=m.espera>=9?3:m.espera>=5?2:m.espera>=1?1:0;
    if(m.espera>=12)iniciarFuga(m);
    return;
  }
  if(m.fase!=='fuga')return;
  m.t+=dt;m.x=Math.max(-1,Math.min(1,m.x+lado*1.4*dt));
  const fundo=aguaProfundaMare(m);
  const velha=m.d;
  m.d=Math.min(MARE_FIM,m.d+dt*(m.penalidade>0?2:fundo?5.6:11.8));
  m.penalidade=Math.max(0,m.penalidade-dt);
  FERROS.forEach(([z,x],i)=>{
    if(!m.ferros.has(i)&&velha<=z+1&&m.d>=z-1&&Math.abs(m.x-x)<.17){
      m.ferros.add(i);m.penalidade=1.7;
    }
  });
  m.onda+=11.45*dt;
  if(m.onda>=m.d)m.fase='resgate';
  else if(m.d>=MARE_FIM&&Math.abs(m.x)<=.13)m.fase='embarque';
}
function horasDaMare(m){return Math.round(2+2*m.espera+m.t*.25);}
function feedbackDaMare(m){
  const profunda=aguaProfundaMare(m);
  const aviso=m.d>=MARE_FIM?'escotilha':m.penalidade>0?'impacto':m.d-m.onda<9?'espuma':'rota';
  let mensagem=aviso==='escotilha'?'Você chegou à nave. Mova-se até o centro para alcançar a escotilha.':aviso==='impacto'?'Impacto. Afaste-se dos destroços.':aviso==='espuma'?'A espuma já alcança seus pés. Procure água clara.':'Corra até a nave. Use ← →, A/D ou segure um dos lados da tela.';
  if(profunda)mensagem=(aviso==='rota'?'':mensagem+' ')+'Água profunda — movimento reduzido.'+(aviso==='rota'?' Procure água clara.':'');
  return {aviso,profunda,mensagem};
}
const textosSinal=['Sinal fraco. Aguarde até três fragmentos, mas a onda se aproxima. A fuga começa sozinha ao fim da escuta; você pode correr antes.',
  'I · Chuva no vidro. A frequência é a do seu Jardim.',
  'II · Dois toques metálicos. Você reconhece a redoma.',
  'III · A imagem se abre: sua rosa, depois da partida. A montanha está vindo. Corra para a nave!'];

// Projeção perspectivada compartilhada pelo terreno, pelos obstáculos e pela nave.
function quadroMare(m,t){
  const fuga=m.fase!=='escuta', h=242, per=z=>1/(1+Math.max(-4,z)/22);
  const pos=(z,x)=>{const k=per(z);return [500+x*k*415,h+235*k,k]};
  const el=(x,y,rx,ry,c,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" opacity="'+o+'"/>';
  const poly=(pts,c,o=1)=>'<polygon points="'+pts.map(p=>p.slice(0,2).join(',')).join(' ')+'" fill="'+c+'" opacity="'+o+'"/>';
  const luz=fuga?Math.max(0,1-(m.d-m.onda)/35):m.espera/12;
  let s='<defs><linearGradient id="ceu" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#142d40"/><stop offset=".7" stop-color="#648b91"/><stop offset="1" stop-color="#f6cda0"/></linearGradient><linearGradient id="agua" x2="0" y2="1"><stop stop-color="#d1d2ac"/><stop offset=".22" stop-color="#78a8a4"/><stop offset="1" stop-color="#164353"/></linearGradient><linearGradient id="muralha" x2=".12" y2="1"><stop stop-color="#bfd5ca"/><stop offset=".13" stop-color="#679b9a"/><stop offset="1" stop-color="#284958"/></linearGradient></defs><rect width="1000" height="252" fill="url(#ceu)"/>';
  for(let i=0;i<55;i++)s+=el((i*173)%991,(i*47)%178,1,.8,'#ebf5dd',.55);
  s+=el(717,135,41,41,'#efdbad',.91);
  if(!fuga){
    const altura=33+132*(m.espera/12)**1.5;
    const topo=Array.from({length:81},(_,i)=>[i*12.5,h-altura*(.60+.29*Math.sin(i*.068)+.10*Math.cos(i*.21)) + 2*Math.sin(i*1.8+t)]);
    s+=poly([[0,h+3],...topo,[1000,h+3]],'url(#muralha)');
    for(const [x,y] of topo)s+=el(x,y,7,1.7,'#e7f7e8',.8);
  }
  if(fuga&&m.fase==='fuga'){
    // A parede permanece atrás da câmera; o pequeno visor mostra sua aproximação.
    const altura=13+62*luz,topo=Array.from({length:41},(_,i)=>[24+i*5.4,117-altura*(.72+.18*Math.sin(i*.29+t*.35))]);
    s+='<rect x="18" y="18" width="230" height="117" rx="8" fill="#102b38" stroke="#b0d0cd" stroke-width="1.5" opacity=".92"/>';
    s+=poly([[24,117],...topo,[240,117]],'url(#muralha)');
    for(const [x,y] of topo)s+=el(x,y,4,1.5,'#d5eee3',.8);
    s+='<text x="28" y="36" fill="#e1eed8" font-size="13" font-family="system-ui" letter-spacing="2">ATRÁS · ONDA</text>';
  }
  s+='<rect y="242" width="1000" height="408" fill="url(#agua)"/>';
  for(let i=0;i<75;i++){let v=((i/75+(fuga?m.d*.0007:t*.003))%1)**2;
    s+=el((i*193+20*Math.sin(t*.4+i))%1030,h+v*410,3+v*35,.4+v*1.1,'#c3e1d4',.48);}
  if(!fuga){
    s+='<path d="M500 325v-39m-12 27h24l-3 13h-18z" fill="#bd673d" stroke="#372f30" stroke-width="3"/>'+el(500,284,4,4,'#ffcb82');
    for(let i=0;i<3;i++)s+='<ellipse cx="500" cy="327" rx="'+(10+(t*14+i*20)%62)+'" ry="'+(2+(t*2.8+i*4)%12.4)+'" fill="none" stroke="#e2ead3" opacity=".62"/>';
    if(m.partes===3)s+='<g transform="translate(640 282)" stroke="#b8e6cb"><rect width="83" height="65" rx="4" fill="#15343c"/><path d="M39 56q6-17 1-32m2 15 13-10" fill="none"/><g fill="#d997af" stroke="none"><ellipse cx="39" cy="23" rx="10" ry="6"/><ellipse cx="45" cy="20" rx="7" ry="4"/></g></g>';
    return s;
  }
  for(const [a,n,x,l] of CANAIS){if(a+n<m.d-4)continue;
    s+=poly([pos(a+n-m.d,x-l),pos(a+n-m.d,x+l),pos(a-m.d,x+l),pos(a-m.d,x-l)],'#245763',.85);}
  function nave(z){const [x,y,k]=pos(z,0),q=.45+1.7*k;
    return '<g transform="translate('+x+' '+y+') scale('+q+')"><ellipse rx="44" ry="5" fill="#3c6669"/><path d="M-54 -4 -26 -15 -12 -30 12 -28 29 -12 54 -4 18 0 -17 0Z" fill="#e4d9c5" stroke="#424e52" stroke-width="2"/><path d="M-13 -24 9 -24 16 -16 -21 -16Z" fill="#396174"/><path d="M-24 -3v8m47-8v8" stroke="#424e52" stroke-width="3"/></g>';}
  s+=nave(MARE_FIM-m.d);
  if(m.d>=MARE_FIM-30&&m.fase==='fuga'){const [x,y,k]=pos(MARE_FIM-m.d,0);s+=el(x,y+10,53*k,7*k,'#f8e3a1',.6);}
  for(const [z,l] of FERROS.slice().reverse()){if(z<m.d-3)continue;const [x,y,k]=pos(z-m.d,l);
    s+=poly([[x-51*k,y],[x-39*k,y-15*k],[x+12*k,y-25*k],[x+54*k,y-6*k],[x+45*k,y]],'#465253');
    s+=poly([[x-39*k,y-15*k],[x+12*k,y-25*k],[x+6*k,y-19*k]],'#e2ac77');}
  const sombra=630-360*luz;
  s+=poly([[0,sombra],[1000,sombra-65],[1000,650],[0,650]],'#122d40',.35+.22*luz);
  const px=pos(0,m.x)[0],py=478+Math.sin(t*13)*2;
  if(m.fase==='fuga')s+=el(px,py+2,22,4,'#d0ebe2',.82)+'<g transform="translate('+px+' '+py+')"><path d="M-8 -17l-4 16m20-16 4 15" stroke="#39464c" stroke-width="7"/><rect x="-12" y="-36" width="24" height="22" rx="5" fill="#ecded0"/><rect x="-10" y="-31" width="20" height="15" rx="2" fill="#c2764e"/><circle cy="-42" r="10" fill="#f2e6cd"/><path d="M-8 -44h16" stroke="#536770" stroke-width="4"/></g>';
  // A água encobre parte das pernas e forma um rastro largo enquanto reduz o passo.
  if(m.fase==='fuga'&&aguaProfundaMare(m))s+='<g data-agua-profunda="true" aria-hidden="true" transform="translate('+px+' '+py+')">'+el(0,-5,28,8,'#174651',.9)+'<path d="M-30 -5q30 15 60 0M-21 -11q21 10 42 0" fill="none" stroke="#d0ebe2" stroke-width="2" opacity=".85"/></g>';
  if(m.fase==='embarque')s+='<g transform="translate(500 448)"><circle r="16" fill="#d7e9ca" opacity=".45"/><circle r="5" fill="#f8f5c6"/></g>';
  if(m.fase==='resgate')s+='<g transform="translate('+px+' '+py+')"><ellipse rx="34" ry="8" fill="#d1e5d6"/><rect x="-27" y="-43" width="54" height="43" rx="19" fill="#dfd7c6" stroke="#324a55" stroke-width="4"/><ellipse cy="-27" rx="17" ry="12" fill="#426275"/><circle cy="-28" r="5" fill="#f3d9ac"/><path d="M-20 -7h40" stroke="#c2754c" stroke-width="5"/></g>';
  if(luz>.48&&m.fase!=='embarque'){const y=625-148*luz;
    for(let i=0;i<44;i++)s+=el(i*24,y+6*Math.sin(i*.6+t*3),17,2.8,'#edf3dc',.84);}
  return s;
}

function guardarRetorno(m){
  if(m.guardado||!['embarque','resgate'].includes(m.fase))return;
  m.guardado=true;
  if(!memoria)carregarMemoria();
  memoria.horasDesdeAgua=Math.min(2000,(Number(memoria.horasDesdeAgua)||0)+horasDaMare(m));
  if(m.fase==='embarque'&&m.partes){
    registrarMemoria('sinal',false,{fragmentos:m.partes});
  }
  salvarMemoria();
}

function montarMare(){
  const el=id=>document.getElementById(id),dlg=el('oceano'),svg=el('panorama'),btn=el('partir-mar'),leme=el('leme');
  const passoBotao=.18; // 0,252 lateral: menor que a largura de 0,26 da escotilha.
  let m, quadro=0,anterior=0,anim=0,chaves=new Set(),toques=new Map(),teclasBotao=new Map(),pulsoBotao=null,ultima='',som=null,audivel=false,revSom=0,notasAtivas=new Set();
  const podeDirigir=()=>dlg.open&&m?.fase==='fuga'&&!visitaPausada();
  function soltarComandos(){chaves.clear();toques.clear();teclasBotao.clear();pulsoBotao=null;}
  function nota(hz){
    if(!audivel||!som||som.state!=='running'||visitaPausada()||!dlg.open)return;
    const osc=som.createOscillator(),gain=som.createGain(),t=som.currentTime;
    osc.frequency.value=hz;gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.038,t+.045);gain.gain.exponentialRampToValueAtTime(.0001,t+.65);
    osc.connect(gain);gain.connect(som.destination);notasAtivas.add(osc);osc.onended=()=>{notasAtivas.delete(osc);osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+.7);
  }
  function atualizarBotaoSom(){const controle=el('som-mar');controle.textContent='Som: '+(audivel?'ligado':'desligado');controle.setAttribute('aria-pressed',String(audivel));}
  async function sincronizarSom(tocar=false){
    const rev=++revSom;if(!som)return;
    const deve=audivel&&dlg.open&&!visitaPausada();
    try{
      if(deve)await som.resume();
      else{for(const osc of notasAtivas){try{osc.stop();}catch{}}notasAtivas.clear();if(som.state!=='closed')await som.suspend();}
      if(rev===revSom&&deve&&tocar)nota(261.6);
    }catch{if(rev===revSom){audivel=false;atualizarBotaoSom();el('som-mar').textContent='Áudio indisponível';}}
  }
  el('som-mar').onclick=()=>{
    try{som??=new AudioContext();audivel=!audivel;atualizarBotaoSom();sincronizarSom(audivel);}
    catch{audivel=false;atualizarBotaoSom();el('som-mar').textContent='Áudio indisponível';}
  };
  function texto(){
    const fase=m.fase,ganhou=fase==='embarque',fim=ganhou||fase==='resgate';
    const feedback=fase==='fuga'?feedbackDaMare(m):null;
    const chave=fase+':'+(fase==='escuta'?m.partes:fase==='fuga'?feedback.aviso+':'+feedback.profunda:'');
    const distancia=el('distancia-mar');distancia.hidden=fase!=='fuga';
    if(fase==='fuga'){const texto=m.d>=MARE_FIM?'Nave alcançada · alinhe-se ao centro.':'Nave a '+Math.ceil(MARE_FIM-m.d)+' m · '+(m.d-m.onda<9?'onda muito próxima':m.d-m.onda<20?'onda próxima':'onda atrás de você');if(distancia.textContent!==texto)distancia.textContent=texto;}
    if(chave===ultima)return;
    ultima=chave;btn.hidden=fase==='fuga';leme.hidden=fase!=='fuga';el('sair-mar').hidden=fim;
    el('canal').textContent=fase==='escuta'?'CANAL 07 · SINAL DO JARDIM':fase==='fuga'?'RETORNO · DIREÇÃO MANUAL':ganhou?'ESCOTILHA SELADA':'CÁPSULA DE EMERGÊNCIA';
    el('mensagem-mar').textContent=fase==='escuta'?textosSinal[m.partes]:fase==='fuga'?
      feedback.mensagem:
      (ganhou?(m.partes?'A bordo. A gravação voltou com você.':'A bordo. Você saiu antes de captar a transmissão.'):(m.partes?'A onda levou a gravação. A cápsula trouxe você de volta.':'A onda alcançou você antes de voltar à nave. A cápsula trouxe você de volta.'))+' No Jardim passaram '+horasDaMare(m)+' horas ficcionais.';
    btn.textContent=fim?'Retornar ao Jardim':'Correr para a nave';
    if(fase==='escuta'&&m.partes)nota([0,220,294,392][m.partes]);
    if(fim){guardarRetorno(m);soltarComandos();btn.focus();nota(ganhou?440:147);}
  }
  function frame(ts){
    if(!dlg.open)return;
    if(visitaPausada()){anterior=0;anim=requestAnimationFrame(frame);return;}
    const dt=anterior?Math.min(.09,(ts-anterior)/1000):0;anterior=ts;
    const vals=[...toques.values()],botoes=[...teclasBotao.values()];
    for(const controle of botoes)controle.duracao+=dt;
    let dir=vals.length?vals.at(-1):botoes.length?botoes.at(-1).lado:Number(chaves.has('d')||chaves.has('arrowright'))-Number(chaves.has('a')||chaves.has('arrowleft'));
    // Um clique sem ponteiro dá um passo curto; manter Enter/Espaço mantém a direção.
    if(pulsoBotao){
      if(!vals.length&&!botoes.length&&!chaves.size)dir=pulsoBotao.lado*(dt?Math.min(1,pulsoBotao.restante/dt):1);
      pulsoBotao.restante-=dt;if(pulsoBotao.restante<=0)pulsoBotao=null;
    }
    passoMare(m,dt,dir);
    if(ts-quadro>32){svg.innerHTML=quadroMare(m,m.espera+m.t);quadro=ts;}
    texto();
    if(m.guardado){svg.innerHTML=quadroMare(m,m.espera+m.t);return;}
    anim=requestAnimationFrame(frame);
  }
  el('viajar').onclick=()=>{
    if(dlg.open||!confirmarSaidaModo())return;
    cancelAnimationFrame(anim);m=novaMare();ultima='';anterior=0;quadro=0;soltarComandos();dlg.showModal();marcarPausa(dlg);sincronizarSom();svg.innerHTML=quadroMare(m,0);texto();btn.focus();anim=requestAnimationFrame(frame);
  };
  btn.onclick=()=>{if(m.fase==='escuta'){iniciarFuga(m);texto();}else if(m.guardado)dlg.close();};
  el('sair-mar').onclick=()=>dlg.close();
  dlg.addEventListener('close',()=>{if(dlg.open)return;cancelAnimationFrame(anim);soltarComandos();sincronizarSom();
    if(m?.guardado){el('estado').textContent=m.fase==='embarque'&&m.partes?'Um sinal violeta agora pertence ao céu do Jardim.':'Você voltou. O solo sentiu a passagem do tempo.';}
    else el('estado').textContent='Você voltou da Maré antes do desfecho. Nenhuma hora ou marca nova foi registrada.';
    if(!document.querySelector('dialog[open]'))el('viajar').focus();});
  const teclas=['arrowleft','arrowright','a','d'];
  // Segurar uma direção não deve acionar outro botão quando o foco mudar.
  dlg.addEventListener('keydown',e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();});
  for(const ev of ['keydown','keyup'])document.addEventListener(ev,e=>{
    const k=e.key.toLowerCase();if(!podeDirigir()||!teclas.includes(k))return;
    e.preventDefault();if(ev==='keydown'){pulsoBotao=null;chaves.add(k);}else chaves.delete(k);
  });
  for(const alvo of leme.querySelectorAll('button')){
    const lado=Number(alvo.dataset.lado);
    alvo.addEventListener('keydown',e=>{
      if(!['Enter',' '].includes(e.key)||!podeDirigir())return;
      e.preventDefault();
      if(!e.repeat&&!teclasBotao.has(e.key)){pulsoBotao=null;teclasBotao.set(e.key,{alvo,lado,duracao:0});}
    });
    alvo.addEventListener('blur',()=>{for(const [k,controle] of teclasBotao)if(controle.alvo===alvo)teclasBotao.delete(k);});
    alvo.addEventListener('click',e=>{if(e.detail===0&&podeDirigir())pulsoBotao={lado,restante:passoBotao};});
  }
  document.addEventListener('keyup',e=>{
    const controle=teclasBotao.get(e.key);if(!controle)return;
    teclasBotao.delete(e.key);e.preventDefault();
    const restante=passoBotao-controle.duracao;
    if(restante>0&&podeDirigir()&&!teclasBotao.size&&!toques.size&&!chaves.size)pulsoBotao={lado:controle.lado,restante};
  });
  for(const alvo of [svg,...leme.querySelectorAll('button')]){
    alvo.addEventListener('pointerdown',e=>{
      if(!podeDirigir())return;
      pulsoBotao=null;
      const r=svg.getBoundingClientRect();
      toques.set(e.pointerId,Number(alvo.dataset.lado)||(e.clientX<r.left+r.width/2?-1:1));alvo.setPointerCapture(e.pointerId);
    });
    for(const ev of ['pointerup','lostpointercapture','pointercancel'])alvo.addEventListener(ev,e=>toques.delete(e.pointerId));
  }
  const limparEntrada=()=>{soltarComandos();anterior=0;sincronizarSom();};
  window.addEventListener('blur',limparEntrada);
  window.addEventListener('focus',limparEntrada);
  document.addEventListener('visibilitychange',limparEntrada);
}
if(typeof document!=='undefined'){montarMare();prepararSessao();}
