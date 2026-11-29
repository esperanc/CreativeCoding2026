(()=>{
  const el=k=>document.getElementById(k),dlg=el('areia'),cv=el('deserto'),g=cv.getContext('2d'),btn=el('passo');
  let fase,n,total,pedra,desvio,t,batidas,alvo,frame,inicio,pausa,marca,memoriaNova=false,ultimoQuadro='';
  let larguraCena=800;
  const agora=()=>((pausa??performance.now())-inicio)/1000;
  function ajustarPausa(){
    if(!dlg.open)return;
    if(visitaPausada())pausa??=performance.now();
    else if(pausa!=null){inicio+=performance.now()-pausa;pausa=null;}
  }
  document.addEventListener('visibilitychange',ajustarPausa);
  window.addEventListener('blur',ajustarPausa);
  window.addEventListener('focus',ajustarPausa);
  function aviso(s){el('aviso-areia').textContent=s;}
  function mudar(f,msg){
    fase=f;aviso(msg);el('trecho').textContent=({escola:'I　/　O PRIMEIRO ECO',rota:'II　/　A BIFURCAÇÃO',trilha:desvio?'II　/　PELAS PEDRAS':'II　/　AREIA ABERTA',raiz:'III　/　A RAIZ',fim:'IV　/　O RETORNO'})[f];
    btn.textContent=({raiz:'Derramar a gota',fim:'Retornar ao Jardim'})[f]||'Dar um passo';
    btn.hidden=btn.disabled=f==='rota';
    el('atalho').hidden=el('desvio').hidden=f!=='rota';
    if(f==='rota')el('atalho').focus();else if(dlg.open)btn.focus();
  }
  function rota(longa){desvio=longa;total=longa?20:14;n=pedra=0;batidas=[];alvo=null;marca=-2;mudar('trilha',longa?'Da rocha que você alcançou, um novo trecho começa. Outra pedra divide a travessia. Alterne pausas.':'Da rocha que você alcançou, começa o atalho exposto. Alterne pausas.');cv.classList.remove('novo-trecho');void cv.offsetWidth;cv.classList.add('novo-trecho');}
  function agir(){
    if(fase==='rota'||visitaPausada())return;
    t=agora();
    if(fase==='fim'){dlg.close();return;}
    if(fase==='raiz'){memoriaNova=registrarMemoria('areia');mudar('fim',memoriaNova?'A água some na fissura. Uma flor nascerá no Jardim.':'A água some na fissura. A flor desta visita já vive no Jardim.');return;}
    if(t-marca<.16)return;marca=t;
    if(alvo&&n+1===alvo.n&&Math.abs(t-alvo.quando)<=alvo.folga&&fase==='trilha'&&!(desvio&&n+1===10)&&n+1!==total){
      n=pedra;batidas=[];alvo=null;aviso('A areia se abriu onde seu pé ia cair. Você voltou à última pedra. Varie as pausas.');return;
    }
    n++;batidas.push(t);batidas=batidas.slice(-4);
    if(!alvo)aviso(fase==='escola'?'Passo '+n+'/'+total+' · experimente três intervalos iguais, depois uma pausa longa.':'Passo '+n+'/'+total+' · alterne pausas curtas e longas.');
    if(n===total){alvo=null;batidas=[];if(fase==='escola')mudar('rota','Você chegou à rocha. O rastro segue ritmos regulares: varie o tempo entre os passos. Escolha uma rota.');else mudar('raiz','Uma raiz seca atravessa a pedra. Você ainda tem a gota do Jardim.');return;}
    if(desvio&&n===10){pedra=n;alvo=null;batidas=[];aviso('Rocha firme. Mesmo se a areia alcançar você, a volta será até aqui.');return;}
    if(alvo&&n>=alvo.n){alvo=null;batidas=[t];aviso('O rastro perdeu seu passo.');}
    if(!alvo&&batidas.length===4){
      const ds=batidas.slice(1).map((v,i)=>v-batidas[i]),media=ds.reduce((a,b)=>a+b)/3;
      if(Math.max(...ds)-Math.min(...ds)<media*.34){
        alvo={n:n+1,inicio:t,quando:t+media,folga:Math.min(.4,media*.35)};
        aviso('A criatura aprendeu seu ritmo. Espere a crista passar ou mude a duração da pausa!');}
    }
  }
  const xCena=x=>x*larguraCena/800;
  const pos=i=>[xCena(56+690*i/total),195+17*Math.sin(i/total*5)+(desvio?35*Math.sin(i/total*Math.PI):0)];
  function oval(x,y,rx,ry,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();}
  function draw(ts){
    if(!dlg.open)return;
    frame=requestAnimationFrame(draw);if(visitaPausada())return;t=agora();
    if(alvo&&t>alvo.quando+alvo.folga+.5){alvo=null;batidas=[];aviso('O rastro passou à sua frente. A areia volta a assentar.');}
    const w=cv.clientWidth,h=cv.clientHeight,r=Math.min(devicePixelRatio,2);
    const chave=[fase,n,desvio,total,w,h,r,!!alvo,t-marca<.6].join(':');
    if(chave===ultimoQuadro&&!alvo&&t-marca>=.6)return;
    ultimoQuadro=chave;
    if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r);}
    // A altura mantém a escala dos objetos; só sua distribuição horizontal
    // acompanha a largura da tela. Sol, personagem e pedras não se deformam.
    const escala=cv.height/280;
    larguraCena=cv.width/escala;
    g.setTransform(escala,0,0,escala,0,0);
    let grad=g.createLinearGradient(0,0,0,280);grad.addColorStop(0,'#553f50');grad.addColorStop(.55,'#ffc993');grad.addColorStop(1,'#c9844c');g.fillStyle=grad;g.fillRect(0,0,larguraCena,280);
    const solX=xCena(fase==='escola'||fase==='rota'?605:485);
    const luaX=Math.max(xCena(fase==='escola'||fase==='rota'?650:530),solX+42);
    oval(solX,61,31,31,'#ffe4a4');oval(luaX,43,7,7,'#dfc3a4');
    for(let j=0;j<5;j++){g.fillStyle=['#9e7373','#c28870','#ad6c51','#e4aa69','#eab87a'][j];g.beginPath();g.moveTo(0,280);for(let x=0;x<=800;x+=4)g.lineTo(xCena(x),104+j*22+20*Math.sin(x*.009+j*2)+7*Math.sin(x*.021+j));g.lineTo(larguraCena,280);g.fill();}
    for(let i=0;i<220;i++){const x=(i*191)%799,y=209+(i*43)%71;g.fillStyle='#bb804f66';g.fillRect(xCena(x),y,2+i%6,.8);}
    if(desvio){for(let i=1;i<total;i++){const [x,y]=pos(i);oval(x,y+6,13,2.5,'#d8ac7d');}}
    for(const i of [0,...(desvio?[10]:[]),total]){const [x,y]=pos(i);g.fillStyle='#634941';g.beginPath();g.moveTo(x-17,y+3);g.lineTo(x-9,y-8);g.lineTo(x+8,y-11);g.lineTo(x+19,y+3);g.fill();}
    if(['trilha','raiz','fim'].includes(fase)){const [x,y]=pos(total);g.strokeStyle='#704c37';g.lineWidth=3;g.beginPath();g.moveTo(x,y-6);g.lineTo(x+2,y-18);g.lineTo(x-6,y-26);g.moveTo(x+2,y-18);g.lineTo(x+11,y-23);g.stroke();}
    for(let i=1;i<=n;i++){let [x,y]=pos(i);oval(x-4,y+(i%2?2:-2),4,1.6,'#99603f');}
    if(alvo){let [x,y]=pos(alvo.n),u=(t-alvo.inicio)/(alvo.quando-alvo.inicio);for(let i=0;i<9;i++){let v=Math.min(1.5,u)-i*.055;if(v<0)continue;oval(x+(1-v)*xCena(100),y-(1-v)*56,17-i,5-i*.3,'#74412e');oval(x+(1-v)*xCena(100),y-(1-v)*56-2,12-i*.7,2,'#ffe0a6');}}
    let [x,y]=pos(n);if(t-marca<.6){g.strokeStyle='#fff0bc';g.beginPath();g.ellipse(x,y,5+(t-marca)*31,2+(t-marca)*8,0,0,7);g.stroke();}
    oval(x+4,y+1,9,2,'#975f40');g.fillStyle='#394049';g.beginPath();g.moveTo(x,y-19);g.lineTo(x-6,y);g.lineTo(x+6,y);g.fill();oval(x,y-20,4,4,'#493e39');oval(x+3,y-11,2,3,'#98cfca');
  }
  el('ir-areia').onclick=()=>{if(dlg.open||!confirmarSaidaModo())return;cancelAnimationFrame(frame);ultimoQuadro='';memoriaNova=false;
    cv.classList.remove('novo-trecho');t=n=pedra=0;marca=-2;total=8;batidas=[];desvio=false;alvo=null;mudar('escola','Leve uma gota até a raiz. Toque ou use Espaço no botão. Dê passos em intervalos variados: por exemplo, uma pausa curta e outra longa. Experimente também três intervalos iguais para ver a criatura, sem perigo neste trecho.');
    dlg.showModal();marcarPausa(dlg);btn.focus();inicio=performance.now();pausa=null;ajustarPausa();draw(inicio);};
  el('atalho').onclick=()=>{rota(false);btn.focus();};
  btn.onclick=agir;cv.onclick=()=>{if(['escola','trilha'].includes(fase))agir();};
  dlg.addEventListener('keydown',e=>{if(e.repeat&&[' ','Enter'].includes(e.key))e.preventDefault();});
  el('desvio').onclick=()=>{rota(true);btn.focus();};el('sair-areia').onclick=()=>dlg.close();dlg.onclose=()=>{if(dlg.open)return;cancelAnimationFrame(frame);if(!document.querySelector('dialog[open]'))el('ir-areia').focus();el('estado').textContent=fase==='fim'?(memoriaNova?'Fora da redoma, uma flor cor de areia nasceu no Jardim.':'Você voltou da areia. A flor desta visita já existe.'):'Você voltou da areia antes de entregar a gota. Nenhuma marca nova.';};
})();
