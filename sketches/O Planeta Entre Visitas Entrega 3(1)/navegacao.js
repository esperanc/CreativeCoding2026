// Roteiro por enquadramentos: a visita é conduzida pelo leitor, não pelo relógio.
const PARADAS=[
  ['A rosa','Sob o vidro, a rosa espera. Abrir a redoma deixa a chuva alcançá-la.',[118,-158,228,31,-90,27]],
  ['O avesso','A árvore cresce para baixo. Aqui o avesso do planeta também é paisagem.',[-128,218,285,0,141,0]],
  ['O céu','Cada estrela guarda um gesto. Termine o passeio e toque numa delas para seguir seu fio até o chão.',[215,-140,890,-40,-18,0]]
];
let paradaAtual=-1, poseAnterior=null, voo=null, alvosCeu=[], toqueInicial=null;
let orientacaoInicialConfigurada=false, ultimaOrientacaoUI='';
// O núcleo decide o estado da primeira visita. Aqui só apresentamos a dica,
// sem consultar o histórico nem repetir os anúncios do status principal.
function atualizarOrientacaoInicial(){
  const dica=$id('orientacao-inicial');
  if(!dica)return;
  const guia=typeof obterOrientacaoInicial==='function'?obterOrientacaoInicial():null;
  const alvo=['aproximar','vista'].includes(guia?.alvo)?guia.alvo:null;
  const chave=guia?JSON.stringify([guia.fase,guia.texto,alvo]):'';
  if(chave===ultimaOrientacaoUI)return;
  ultimaOrientacaoUI=chave;
  dica.hidden=!guia;
  if(guia){dica.dataset.fase=guia.fase;dica.textContent=guia.texto;}
  else{delete dica.dataset.fase;dica.textContent='';}
  for(const id of ['aproximar','vista']){
    const botao=$id(id),ativo=id===alvo;
    botao.classList.toggle('acao-orientada',ativo);
    const descricoes=new Set((botao.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));
    descricoes.delete('orientacao-inicial');
    if(ativo)descricoes.add('orientacao-inicial');
    if(descricoes.size)botao.setAttribute('aria-describedby',[...descricoes].join(' '));
    else botao.removeAttribute('aria-describedby');
  }
}
function iniciarOrientacaoInicial(){
  if(!orientacaoInicialConfigurada){
    orientacaoInicialConfigurada=true;
    const observarMundos=new MutationObserver(atualizarOrientacaoInicial);
    document.querySelectorAll('dialog').forEach(d=>observarMundos.observe(d,{attributes:true,attributeFilter:['open']}));
    window.addEventListener('blur',atualizarOrientacaoInicial);
    window.addEventListener('focus',atualizarOrientacaoInicial);
    document.addEventListener('visibilitychange',atualizarOrientacaoInicial);
  }
  atualizarOrientacaoInicial();
}
function cameraDoPasseio(manual,dt){
  const alvo=paradaAtual<0?manual:PARADAS[paradaAtual][2];
  if(!voo){poseAnterior=alvo.slice();return poseAnterior;}
  voo.t=Math.min(1,voo.t+dt/1.15);
  const k=voo.t*voo.t*(3-2*voo.t);
  poseAnterior=alvo.map((v,i)=>voo.inicio[i]+(v-voo.inicio[i])*k);
  if(voo.t===1)voo=null;
  return poseAnterior;
}
function mudarParada(i){
  paradaAtual=i;
  voo=poseAnterior&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches?{inicio:poseAnterior.slice(),t:0}:null;
  $id('rota').hidden=i<0;
  $id('passeio').textContent=i<0?'Percorrer o planeta':i===2?'Concluir passeio':'Próxima parada';
  if(i>=0)$id('parada').textContent=(i+1)+'/3 · '+PARADAS[i][0]+' — '+PARADAS[i][1];
  atualizarOrientacaoInicial();
}
function mapearEstrelas(pose){
  alvosCeu=[];
  if(paradaAtual>=0||imaginarAusencia)return;
  const lista=memoriasNaCena();
  for(let i=Math.max(0,lista.length-MAX_ESTRELAS_VISIVEIS);i<lista.length;i++){
    for(const p of geometriaDaEstrela(lista[i]).centros){
      const v=p.map((x,j)=>x-pose[j]),d2=v.reduce((s,x)=>s+x*x,0);
      if(d2<1||v.reduce((s,x,j)=>s+x*(pose[j+3]-pose[j]),0)<=0)continue;
      const t=Math.max(0,Math.min(1,-v.reduce((s,x,j)=>s+x*pose[j],0)/d2));
      if(Math.hypot(...v.map((x,j)=>pose[j]+t*x))<RAIO)continue;
      const q=worldToScreen(...p);
      if(q.x>=0&&q.x<=width&&q.y>=0&&q.y<=height)alvosCeu.push({i,x:q.x,y:q.y,d2});
    }
  }
}
function estrelaEm(x,y,raio){
  let melhor=null,dist=raio;
  for(const a of alvosCeu){
    const d=Math.hypot(x-a.x,y-a.y);
    if(d<dist||(d===dist&&(!melhor||a.d2<melhor.d2))){melhor=a;dist=d;}
  }
  return melhor;
}
let roteiroConfigurado=false;
function iniciarRoteiro(){
  iniciarOrientacaoInicial();
  if(roteiroConfigurado)return;roteiroConfigurado=true;
  const btn=$id('passeio');
  btn.disabled=false;
  btn.onclick=()=>{
    if((indiceArquivo!==null||imaginarAusencia)&&!confirmarSaidaModo())return;
    mudarParada(paradaAtual===2?-1:paradaAtual+1);
  };
  $id('sair-rota').onclick=()=>{mudarParada(-1);btn.focus();};
  for(const id of ['aproximar','vista','arquivo','intervalo','redoma','chover'])
    $id(id).addEventListener('click',()=>{if(paradaAtual>=0)mudarParada(-1);},true);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&paradaAtual>=0&&!document.querySelector('dialog[open]'))$id('sair-rota').click();
  });
}
function iniciarNavegacao(){
  iniciarRoteiro();
  const c=tela.elt;
  c.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0){toqueInicial=null;return;}
    if(paradaAtual>=0){mudarParada(-1);toqueInicial=null;return;}
    toqueInicial={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  c.addEventListener('pointermove',e=>{
    if(toqueInicial&&Math.hypot(e.clientX-toqueInicial.x,e.clientY-toqueInicial.y)>7)toqueInicial=null;
    if(e.pointerType==='mouse'&&!e.buttons){
      const r=c.getBoundingClientRect();
      c.style.cursor=estrelaEm((e.clientX-r.left)*width/r.width,(e.clientY-r.top)*height/r.height,16)?'pointer':'grab';
    }
  });
  c.addEventListener('pointercancel',()=>{toqueInicial=null;});
  c.addEventListener('lostpointercapture',()=>{toqueInicial=null;});
  window.addEventListener('blur',()=>{toqueInicial=null;});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)toqueInicial=null;});
  c.addEventListener('pointerup',e=>{
    const origem=toqueInicial;toqueInicial=null;
    if(!origem||origem.id!==e.pointerId||imaginarAusencia||Math.hypot(e.clientX-origem.x,e.clientY-origem.y)>7)return;
    const r=c.getBoundingClientRect(),a=estrelaEm((e.clientX-r.left)*width/r.width,(e.clientY-r.top)*height/r.height,e.pointerType==='touch'?23:16);
    if(!a)return;
    mostrarArquivo(a.i);atualizarModos();
    $id('estado').textContent='Siga o fio da estrela até a marca que aquele gesto deixou.';
  });
  c.addEventListener('wheel',()=>{if(paradaAtual>=0)mudarParada(-1);});
}
