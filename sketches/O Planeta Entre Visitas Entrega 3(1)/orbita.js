// Projeção ortográfica inclinada: os extremos têm profundidades e alturas
// diferentes. A passagem depende de suas coordenadas projetadas, não do tempo.
(()=>{
  const id=k=>document.getElementById(k),dlg=id('orbita'),cv=id('orb-cena'),g=cv.getContext('2d');
  const A=[0,0,64], B=[0,-57.6,-64], sair=id('orb-sair'), cruzar=id('orb-cruzar');
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ang,modo,t,frame,anterior,ponteiro,ultimaX,memoriaNova=false,viagens=0,estavel=0,ultimoQuadro='';
  function proj([x,y,z]){
    const c=Math.cos(ang),s=Math.sin(ang);
    return [x*c+z*s,(z*c-x*s)*.45-y];
  }
  function linha(a,b,cor,w=1){g.strokeStyle=cor;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();}
  function face(v,cor){g.beginPath();v.forEach((p,i)=>i?g.lineTo(...proj(p)):g.moveTo(...proj(p)));g.closePath();g.fillStyle=cor;g.fill();}
  function bloco(x,y,z,w,h,d,cores){
    const a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+d],e=[x,y,z+d],up=p=>[p[0],p[1]+h,p[2]];
    const side=ang>0?[a,e]:[b,c];
    face([side[0],side[1],up(side[1]),up(side[0])],cores[0]);
    face([e,c,up(c),up(e)],cores[1]);face([up(a),up(b),up(c),up(e)],cores[2]);
  }
  function luz(p,r,col){g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fillStyle=col;g.fill();}
  function rua(z,y,x1,x2){
    bloco(x1,y-6,z-6,x2-x1,6,12,['#554c53','#8c6e67','#f7d79c']);
    linha(proj([x1,y+1,z]),proj([x2,y+1,z]),'#fff2b8',2);
  }
  function predio(x,y,z,w,h,d,rosa=false){
    bloco(x,y,z,w,h,d,['#505367','#84777a','#d2aa93']);
    for(let i=4;i<w-2;i+=8)for(let j=7;j<h-2;j+=10){
      const p=proj([x+i,y+j,z+d]);g.fillStyle=(i+j)%3?'#bca99a':'#ffe7a6';g.fillRect(p[0],p[1],3,4);
    }
    if(rosa){const p=proj([x+w*.5,y+11,z+d+.2]);g.fillStyle='#322f45';g.fillRect(p[0]-7,p[1]-11,14,16);
      linha([p[0],p[1]+4],[p[0],p[1]-4],'#acbd83',1.8);for(const [dx,dy] of [[-2,-5],[2,-6],[0,-8]])luz([p[0]+dx,p[1]+dy],2.6,'#ff9ca5');}
  }
  function figura(p,sombra){
    if(sombra){g.fillStyle='#493a4c';g.beginPath();g.ellipse(p[0],p[1]-1,10,2.2,-.13,0,7);g.fill();}
    else{linha(p,[p[0]-1,p[1]-8],'#f4c185',4);luz([p[0]-1,p[1]-11],3.3,'#fff0c4');}
  }
  function desenhar(){
    const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(devicePixelRatio,2);
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    g.setTransform(dpr,0,0,dpr,0,0);
    const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#27334a');bg.addColorStop(.68,'#ac8986');bg.addColorStop(1,'#f4c7a1');g.fillStyle=bg;g.fillRect(0,0,w,h);
    for(let i=0;i<65;i++)luz([((i*167)%499)/499*w,((i*79)%193)/193*h*.7],i%4?.6:1.3,'#e3d8cb');
    luz([w*.75,h*.23],h*.115,'#ecd1af');
    for(let i=0;i<36;i++){let x=w*i/35,y=h*(.73+.13*Math.sin(i*2.2));g.fillStyle='#67647b66';g.fillRect(x,y,w/32,h-y);}
    const k=Math.min(w/410,h/238);g.translate(w/2,h*.48);g.scale(k,k);
    // Bairro distante, com a torre horizontal apoiada na sacada.
    bloco(88,-78,-89,73,20,48,['#53505f','#756574','#c39c88']);
    predio(99,-58,-82,23,52,23);predio(112,-39,-76,60,21,24,true);
    rua(-64,-57.6,0,137);
    // Plataforma próxima e a praça da estação.
    bloco(-162,-17,44,74,17,40,['#4b5060','#806b69','#cba482']);
    predio(-148,0,45,25,44,16);predio(-119,0,47,20,29,13);
    rua(64,0,-134,0);
    for(const p of [A,B])luz(proj(p),3.3,modo==='girar'?'#ffd99d':'#fff5ca');
    function caminho(f){
      return f<.5?proj([-95+190*f,0,64]):proj([(f-.5)*226,-57.6,-64]);
    }
    let sf=modo==='girar'?0:modo==='sombra'?Math.min(t/1.25,1):1;
    figura(caminho(sf),true);
    figura(caminho(modo==='travessia'?Math.min(t/1.55,1):modo==='fim'?1:0),false);
    if(modo==='fim'){const p=proj([142,-28,-52]);for(let i=0;i<3;i++){g.strokeStyle='rgba(255,231,166,'+(.4-i*.1)+')';g.lineWidth=1;g.beginPath();g.arc(p[0],p[1],8+i*5+Math.sin(t*2)*2,0,Math.PI*2);g.stroke();}}
    if(modo==='girar'){const a=proj(A),b=proj(B);g.setLineDash([2,4]);linha(a,b,'#ffedb4aa');g.setLineDash([]);}

  }
  function fase(n){
    modo=n;t=0;
    id('orb-etapa').textContent={girar:'I　/　A ESTAÇÃO',sombra:'II　/　O OUTRO LADO',pronta:'II　/　O OUTRO LADO',travessia:'III　/　A JANELA',fim:'III　/　A JANELA'}[n];
    id('orb-msg').textContent={girar:'Da estação, você vê uma rosa na janela. Arraste a cidade ou use as setas para aproximar as duas pontas iluminadas.',sombra:'A rua continua por um instante. Sua sombra percebe primeiro.',pronta:'Sua sombra está do outro lado. Agora é sua vez.',travessia:'Por onde havia um vão, passam dois passos.',fim:memoriaNova?'Na janela, a rosa do Jardim. No céu de casa, duas luzes guardam este encontro.':'Você reencontrou a rosa. As duas luzes da dobra já guardam esta visita.'}[n];
    cruzar.disabled=n!=='pronta'&&n!=='fim';cruzar.textContent=n==='fim'?'Voltar ao Jardim':'Atravessar';
    id('orb-esq').disabled=id('orb-dir').disabled=n!=='girar';
    sair.hidden=n==='fim';
  }
  function separacao(){const a=proj(A),b=proj(B);return Math.hypot(a[0]-b[0],a[1]-b[1]);}
  function alinhada(){return separacao()<8;}
  function girar(delta){
    if(modo!=='girar'||visitaPausada())return;
    const antes=separacao();ang=Math.max(-1.05,Math.min(1.05,ang+delta));estavel=0;
    const depois=separacao(),mensagem=alinhada()?'As luzes coincidem. Mantenha a perspectiva por um instante.':depois<antes?'As pontas se aproximaram. Continue até as luzes coincidirem.':'As pontas se afastaram. Experimente o outro sentido.';
    if(id('orb-msg').textContent!==mensagem)id('orb-msg').textContent=mensagem;
    ultimoQuadro='';
  }
  function anim(ts){
    if(!dlg.open)return;
    if(visitaPausada()){anterior=0;frame=requestAnimationFrame(anim);return;}
    const dt=Math.min(.08,(ts-(anterior||ts))/1000);t+=dt;
    anterior=ts;
    if(modo==='girar'){estavel=alinhada()?estavel+dt:0;if(estavel>=.45){ang=0;fase('sombra');}}
    if(modo==='sombra'&&(reduced()||t>=1.25)){fase('pronta');cruzar.focus();}
    if(modo==='travessia'&&(reduced()||t>=1.55)){memoriaNova=registrarMemoria('dobra');fase('fim');cruzar.focus();}
    const chave=[modo,ang,cv.clientWidth,cv.clientHeight,devicePixelRatio].join(':');
    if(chave!==ultimoQuadro||['sombra','travessia','fim'].includes(modo)){desenhar();ultimoQuadro=chave;}
    frame=requestAnimationFrame(anim);
  }
  id('ir-orbita').onclick=()=>{
    if(dlg.open||!confirmarSaidaModo())return;
    cancelAnimationFrame(frame);ultimoQuadro='';memoriaNova=false;estavel=0;ang=(viagens++%2?1:-1)*.82;anterior=0;ponteiro=null;fase('girar');dlg.showModal();marcarPausa(dlg);desenhar();id('orb-dir').focus();frame=requestAnimationFrame(anim);
  };
  id('orb-esq').onclick=()=>girar(-.10);id('orb-dir').onclick=()=>girar(.10);
  dlg.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();girar(e.key==='ArrowLeft'?-.1:.1);}});
  cv.onpointerdown=e=>{if(visitaPausada()||ponteiro!==null||(e.pointerType==='mouse'&&e.button!==0))return;ponteiro=e.pointerId;ultimaX=e.clientX;cv.setPointerCapture(ponteiro);};
  cv.onpointermove=e=>{if(e.pointerId!==ponteiro)return;girar((e.clientX-ultimaX)*3/cv.clientWidth);ultimaX=e.clientX;};
  cv.onlostpointercapture=()=>{ponteiro=null;};
  const limparEntrada=()=>{anterior=0;ponteiro=null;estavel=0;};
  document.addEventListener('visibilitychange',limparEntrada);
  window.addEventListener('blur',limparEntrada);
  window.addEventListener('focus',limparEntrada);
  cruzar.onclick=()=>{if(modo==='pronta')fase('travessia');else if(modo==='fim')dlg.close();};
  sair.onclick=()=>dlg.close();
  dlg.onclose=()=>{if(dlg.open)return;cancelAnimationFrame(frame);ponteiro=null;if(!document.querySelector('dialog[open]'))id('ir-orbita').focus();id('estado').textContent=modo==='fim'?(memoriaNova?'Duas luzes cor de cobre guardam a travessia no Jardim.':'Você reencontrou a dobra; a memória já estava no céu.'):'Você voltou da Órbita antes da travessia. Nenhuma marca nova.';};
})();
