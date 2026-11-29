/* Modo de contingência: projeção 3D em Canvas 2D, sem bibliotecas.
 * Os dados, os controles e as regras são os mesmos do Jardim WebGL.
 * Não substitui o renderizador artístico original quando ele está disponível. */
async function iniciarJardimAlternativo(motivo){
  if(modoAlternativo)return;
  modoAlternativo=true;pronto=false;
  await prepararSessao();
  const host=$id('universo');host.replaceChildren();
  const cv=document.createElement('canvas');cv.setAttribute('aria-label','Jardim em projeção alternativa. Arraste para girar; toque nas estrelas para abrir a memória.');host.append(cv);
  const g=cv.getContext('2d');if(!g){$id('estado').textContent='O navegador não oferece renderização Canvas. As viagens não estão disponíveis.';return;}
  const avisoRender = $id('aviso-render');
  if (motivo) avisoRender.textContent = motivo;
  avisoRender.hidden = false;
  configurarJardim();iniciarRoteiro();pronto=true;
  const rng={valor:91},random=()=>aleatorioSemente(rng);
  const fundo=Array.from({length:160},()=>[random(),random(),.35+random()*1.3]);
  const gotas2=Array.from({length:280},()=>{const y=random()*2-1,a=random()*Math.PI*2,r=160+random()*100;return [Math.cos(a)*Math.sqrt(1-y*y)*r,y*r,Math.sin(a)*Math.sqrt(1-y*y)*r,random()];});
  const terreno=Array.from({length:115},()=>{const y=random()*2-1,a=random()*Math.PI*2;return [80*Math.cos(a)*Math.sqrt(1-y*y),80*y,80*Math.sin(a)*Math.sqrt(1-y*y),2+random()*7,random()];});
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  let w,h,prev=0,alvos=[],drag=null,frame;
  const normal=[31,-70,27].map(x=>x/Math.hypot(31,-70,27));
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(x=>x/(Math.hypot(...a)||1));
  function posicaoDaMarca(m){
    const hash={valor:sementeTexto(m.id)},a=aleatorioSemente(hash)*Math.PI*2,y=aleatorioSemente(hash)*1.2-.55;
    return [83*Math.sin(a)*Math.sqrt(1-y*y),83*y,83*Math.cos(a)*Math.sqrt(1-y*y)];
  }
  function el(x,y,rx,ry,col,stroke){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,2*Math.PI);if(col){g.fillStyle=col;g.fill();}if(stroke){g.strokeStyle=stroke;g.stroke();}}
  function line(a,b,col,width=1){g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}
  function draw(ts){
    if(!modoAlternativo)return;
    frame=requestAnimationFrame(draw);
    const dpr=Math.min(devicePixelRatio,2);w=host.clientWidth;h=host.clientHeight;if(!w||!h)return;
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.width=w+'px';cv.style.height=h+'px';}
    compacto=w<650;
    if(visitaPausada()||document.querySelector('dialog[open]')){prev=0;return;}
    const dt=prev?Math.min(.1,(ts-prev)/1000):0;prev=ts;
    const angulo=[Math.cos(vista.elevacao)*Math.sin(vista.azimute),Math.sin(vista.elevacao),Math.cos(vista.elevacao)*Math.cos(vista.azimute)];
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
    for(const [x,y,r] of fundo)el(x*w,y*h,r,r,'#b1c2bf66');
    const target=[(compacto?0:-100)*(1-vista.foco)+31*vista.foco,-10-84*vista.foco,27*vista.foco],d=vista.distancia*(compacto?1.12:1);
    const pose=cameraDoPasseio([...target.map((x,i)=>x+d*angulo[i]),...target],dt);
    const camera=pose.slice(0,3),forward=unit(sub(pose.slice(3),camera)),right=unit(cross(forward,[0,1,0])),down=unit(cross(right,forward));
    // y positivo para baixo, como na cena WebGL.
    const f=h*.86;
    function proj(p){const v=sub(p,camera),z=dot(v,forward),k=f/Math.max(20,z);return [w/2+dot(v,right)*k,h*(compacto?.5:.37)+dot(v,down)*k,k,z];}
    atualizarSimulacao(dt,rosaNoEnquadramento(pose,(x,y,z)=>{const q=proj([x,y,z]);return {x:q[0],y:q[1]};},w,h));
    function visivel(p){return dot(p,camera)>RAIO*RAIO*.75;}
    const c=proj([0,0,0]),r=80*c[2],lista=memoriasNaCena().slice(-MAX_ESTRELAS_VISIVEIS);alvos=[];
    const estrelas=lista.map((m,i)=>({m,i:memoriasNaCena().length-lista.length+i,p:proj(['x','y','z'].map(k=>m.posicao[k]*(compacto?.58:1)))}));
    // A marca mantém sua posição original, mesmo no verso. Nesse caso a dica
    // pede um giro, e os oito segundos de descoberta permanecem disponíveis.
    if(descobertaInicial){
      const estrela=estrelas.find(e=>e.m.id===descobertaInicial.id);
      const dentro=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=8&&x<=w-8&&y>=8&&y<=h-8;
      const p=estrela?.p,xyz=estrela&&posicaoDaMarca(estrela.m),q=xyz&&proj(xyz);
      const estrelaVisivel=!!p&&p[3]>20&&dentro(p[0],p[1])&&!(Math.hypot(p[0]-c[0],p[1]-c[1])<r&&p[3]>c[3]);
      const brotoVisivel=!!q&&q[3]>20&&visivel(xyz)&&dentro(q[0],q[1]-9*q[2]);
      const expostos=estrelaVisivel&&brotoVisivel&&pontosDaDescobertaExpostos(cv,[[p[0],p[1]],[q[0],q[1]-9*q[2]]],w,h);
      atualizarDescobertaInicial(dt,estrelaVisivel,brotoVisivel,expostos);
    }else notificarOrientacaoInicial();
    // Fundo e chuva atrás do planeta, depois a superfície e as marcas.
    function desenharGotas(frente){for(const [x,y,z,s] of gotas2){const a=[x+Math.sin(tempo*.6+s*8)*2,y+Math.sin(tempo*.5+s*5)*3,z];if((dot(a,camera)>0)!==frente)continue;const p=proj(a);if(p[3]<20)continue;el(p[0],p[1],Math.max(.6,p[2]*1.5),Math.max(.8,p[2]*2.3),'rgba(137,193,198,'+(.28+s*.30)+')');}}
    desenharGotas(false);
    for(let i=1;i<estrelas.length;i++){const a=estrelas[i-1].p,b=estrelas[i].p;if(a[3]>20&&b[3]>20)line(a,b,'#b7b8bf55',1);}
    const shade=g.createRadialGradient(c[0]-r*.31,c[1]-r*.4,r*.1,c[0],c[1],r);shade.addColorStop(0,umidadeVisivel>.4?'#baa77b':'#c0a17a');shade.addColorStop(.7,'#907858');shade.addColorStop(1,'#3b4941');el(c[0],c[1],r,r,shade);
    for(const p of terreno){if(!visivel(p.slice(0,3)))continue;const a=proj(p.slice(0,3));el(a[0],a[1],p[3]*a[2],p[3]*a[2]*.6,p[4]>.6?'#718367':'#b49a74');}
    // Árvore invertida: galhos projetados espacialmente.
    for(let i=0;i<10;i++){const a=i*2.39996,root=proj([0,72,0]),mid=proj([Math.cos(a)*15,128,Math.sin(a)*15]),tip=proj([Math.cos(a)*42,190+i%3*4,Math.sin(a)*38]);line(root,mid,'#6f5940',Math.max(1,6*root[2]));line(mid,tip,'#79664c',Math.max(1,3*mid[2]));for(let j=0;j<4;j++)el(tip[0]+Math.cos(a+j)*7*tip[2],tip[1]+Math.sin(a+j)*8*tip[2],6*tip[2],9*tip[2],['#829582','#657f71','#a3ad87','#738b79'][j]);}
    // Mesmo catálogo do WebGL: as sete marcas mais recentes de cada tipo.
    const marcas=Object.values(catalogoPorTipo()).flat();
    for(const m of marcas){
      const xyz=posicaoDaMarca(m);if(!visivel(xyz))continue;
      const q=proj(xyz),cor='rgb('+CORES_MEMORIA[m.tipo].join(',')+')';
      if(m.tipo==='abertura'||m.tipo==='chuva')line(q,[q[0]+12*q[2],q[1]+4*q[2]],cor,Math.max(1,1.8*q[2]));
      else if(m.tipo==='areia'||m.tipo==='observacao'){
        line(q,[q[0],q[1]-9*q[2]],'#91aa73',2);el(q[0],q[1]-9*q[2],3.5*q[2],3*q[2],cor);
        if(destacarBrotoInicial(m))el(q[0],q[1]-9*q[2],Math.max(5,8*q[2]),Math.max(5,8*q[2]),null,'#ffddbe');
      }else el(q[0],q[1],4*q[2],3*q[2],cor);
      if(recorteArquivo?.at(-1)===m||ligarDescobertaInicial(m)){
        const star=estrelas.find(e=>e.m===m);if(star)line(q,star.p,cor,1.5);
      }
    }
    if(visivel(normal.map(x=>x*82))){const a=proj(normal.map(x=>x*82)),b=proj(normal.map(x=>x*(95+visualRosaAtual().vivo*23))),st=visualRosaAtual(),k=a[2];line(a,b,'#6caa78',2.4*k);for(let j=0;j<5;j++){const p=j*2*Math.PI/5;el(b[0]+Math.cos(p)*4*k*(.5+st.abertura),b[1]+Math.sin(p)*4*k*(.5+st.abertura),Math.max(.9,(2.5+st.vivo*3)*k),Math.max(.9,(2.5+st.vivo*2)*k),st.secar>.6?'#a07572':'#d77d93');}el(b[0],b[1],2*k,2*k,'#e3bd7a');const dx=-aberturaRedoma*23*k,dy=-aberturaRedoma*20*k;el(a[0]+dx,a[1]-21*k+dy,20*k,31*k,'#9ed3e216','#b4d9d99e');el(a[0]+dx,a[1]+dy,20*k,4*k,null,'#d1b486');}
    desenharGotas(true);
    if(ciclo){const t=tempo-ciclo.inicio;for(let i=0;i<38;i++){const a=i*2.39996,yy=Math.max(82,230-((t*72+i*15)%148)),p=proj([Math.sin(a)*yy*.7,-yy*.7,Math.cos(a)*yy*.7]);el(p[0],p[1],1.5,4,'#c4edf2aa');}}
    for (const {m, i, p} of estrelas) {
      const cor = CORES_MEMORIA[m.tipo].join(',');
      let pontos = [p];
      if (m.tipo === 'dobra') {
        const escala = compacto ? .58 : 1;
        const {x, y, z} = m.posicao;
        pontos = [-13, 13].map(deslocamento =>
          proj([x * escala, y * escala, z * escala + deslocamento])
        );
        pontos.sort((a, b) => b[3] - a[3]);
      }
      for (const ponto of pontos) {
        const [x, y, k, profundidade] = ponto;
        if (profundidade < 20 || (Math.hypot(x - c[0], y - c[1]) < r && profundidade > c[3])) continue;
        const raio = Math.max(3, m.tamanho * k * .65);
        el(x, y, raio * 2, raio * 2, 'rgba(' + cor + ',.12)');
        el(x, y, raio, raio, 'rgb(' + cor + ')');
        if (recorteArquivo?.at(-1) === m||destacarEstrelaInicial(m)) el(x, y, raio * 2.3, raio * 2.3, null, '#fff3c5');
        alvos.push({i, x, y});
      }
    }
  }
  const contatos=new Map();let pincha=null;
  const distanciaDedos=()=>{const a=[...contatos.values()];return a.length>=2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):null;};
  cv.addEventListener('pointerdown',e=>{
    if(visitaPausada()||(e.pointerType==='mouse'&&e.button!==0))return;
    contatos.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.setPointerCapture(e.pointerId);
    if(contatos.size===1){drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};if(paradaAtual>=0){mudarParada(-1);drag.moved=true;}}
    else{if(drag)drag.moved=true;drag=null;pincha=distanciaDedos();}
  });
  cv.addEventListener('pointermove',e=>{
    if(!contatos.has(e.pointerId))return;
    contatos.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(contatos.size>=2){const d=distanciaDedos();if(pincha>0&&d>0)vista.distancia=clamp(vista.distancia*pincha/d,vista.foco?230:620,1400);pincha=d;return;}
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>3||drag.moved){drag.moved=true;vista.azimute-=dx*.006;vista.elevacao=clamp(vista.elevacao-dy*.005,-1.1,1.1);drag.x=e.clientX;drag.y=e.clientY;}
  });
  function terminarToque(e,cancelado){
    if(!contatos.has(e.pointerId))return;
    const clicou=!cancelado&&contatos.size===1&&drag?.id===e.pointerId&&!drag.moved;
    contatos.delete(e.pointerId);pincha=null;drag=null;
    if(!clicou||imaginarAusencia||paradaAtual>=0)return;
    const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,a=alvos.map(a=>({...a,d:Math.hypot(a.x-x,a.y-y)})).sort((a,b)=>a.d-b.d)[0];
    if(a&&a.d<22){mostrarArquivo(a.i);atualizarModos();$id('estado').textContent='Siga o fio da estrela até a marca que aquele gesto deixou.';}
  }
  cv.addEventListener('pointerup',e=>terminarToque(e,false));
  for(const ev of ['pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>terminarToque(e,true));
  cv.addEventListener('wheel',e=>{e.preventDefault();if(paradaAtual>=0)mudarParada(-1);vista.distancia=clamp(vista.distancia*Math.exp(e.deltaY*.001),vista.foco?230:620,1400);},{passive:false});
  const limparGestos=()=>{drag=null;pincha=null;contatos.clear();prev=0;};
  window.addEventListener('blur',limparGestos);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)limparGestos();});
  frame=requestAnimationFrame(draw);
}
// O script da biblioteca é deferido antes deste; portanto p5 ausente aqui é uma falha real de carregamento.
if(typeof p5==='undefined')iniciarJardimAlternativo();
else window.addEventListener('load',()=>{setTimeout(()=>{if(!pronto)iniciarJardimAlternativo();},12000);},{once:true});
