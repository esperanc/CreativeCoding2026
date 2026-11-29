
/*
 OS DEZ SELOS ARCANOS
 PARTE 2
 p5.js 2D / p5front
*/

const SPELLS = [
  {
    id:"IGNIS",name:"Chama Primordial",
    path:[1,3,5,1],color:[255,110,55],
    hints:[
      "Três vértices alimentam uma chama.",
      "Forme um triângulo e retorne ao início.",
      "1 → 3 → 5 → 1"
    ]
  },
  {
    id:"AEGIS",name:"Escudo Astral",
    path:[1,3,5,7,1],color:[90,205,255],
    hints:[
      "Quatro pilares sustentam a proteção.",
      "Forme um quadrado usando runas alternadas.",
      "1 → 3 → 5 → 7 → 1"
    ]
  },
  {
    id:"UMBRA",name:"Véu das Sombras",
    path:[1,5,3,7],color:[160,135,225],
    hints:[
      "A sombra atravessa o coração do círculo.",
      "Cruze dois diâmetros sem fechar o selo.",
      "1 → 5 → 3 → 7"
    ]
  },
  {
    id:"FULMEN",name:"Tempestade Rúnica",
    path:[1,4,7,2,5,8],color:[255,220,95],
    hints:[
      "O relâmpago salta entre runas distantes.",
      "Avance três posições a cada conexão.",
      "1 → 4 → 7 → 2 → 5 → 8"
    ]
  },
  {
    id:"VORTEX",name:"Portal do Vazio",
    path:[1,3,6,8,2,4,7,1],color:[180,115,255],
    hints:[
      "O vazio nasce de caminhos irregulares.",
      "Visite sete runas diferentes e retorne à origem.",
      "1 → 3 → 6 → 8 → 2 → 4 → 7 → 1"
    ]
  },
  {
    id:"VITA",name:"Florescimento Vital",
    path:[1,3,5,7,1,5,3,7],color:[110,250,170],
    hints:[
      "A vida retorna a caminhos percorridos.",
      "Desenhe um quadrado e cruze seu interior.",
      "1 → 3 → 5 → 7 → 1 → 5 → 3 → 7"
    ]
  },
  {
    id:"FROST",name:"Coroa do Inverno",
    path:[1,4,6,8,3,5,7,2,1],color:[145,230,255],
    hints:[
      "O inverno une oito cristais.",
      "Percorra todas as runas em uma ordem irregular.",
      "1 → 4 → 6 → 8 → 3 → 5 → 7 → 2 → 1"
    ]
  },
  {
    id:"ARCANUM",name:"Convergência Arcana",
    path:[1,4,7,2,5,8,3,6,1],color:[255,175,235],
    hints:[
      "Oito forças convergem em um único selo.",
      "Avance três posições e feche a estrela.",
      "1 → 4 → 7 → 2 → 5 → 8 → 3 → 6 → 1"
    ]
  },
  {
    id:"ECLIPSE",name:"Eclipse Eterno",
    path:[1,5,2,6,3,7,4,8,1,3,5,7,1],
    color:[255,105,170],
    hints:[
      "A luz e a sombra cruzam-se repetidamente.",
      "Desenhe quatro diâmetros e depois um quadrado.",
      "1 → 5 → 2 → 6 → 3 → 7 → 4 → 8 → 1 → 3 → 5 → 7 → 1"
    ]
  },
  {
    id:"CHAOS",name:"O Selo do Caos",
    path:[1,5,3,7,2,6,4,8,1,4,7,2,5,8,3,6,1],
    color:[255,65,145],
    hints:[
      "O Caos desafia as leis dos nove selos.",
      "Atravesse quatro opostos e trace a estrela.",
      "1 → 5 → 3 → 7 → 2 → 6 → 4 → 8 → 1 → 4 → 7 → 2 → 5 → 8 → 3 → 6 → 1"
    ]
  }
];

const GOLD=[221,185,122];
const BLUE=[105,195,210];
const PINK=[255,65,145];
const PURPLE=[165,80,225];

let found=Array(10).fill(false);
let hintLevel=Array(10).fill(0);
let engrave=Array(10).fill(0);
let sealReveal=Array(10).fill(0);

let selected=0;
let activeTab="investigate";
let sequence=[];
let historyLog=[];
let buttons=[];
let runes=[];
let particles=[];
let waves=[];

let currentEffect=-1;
let effectAge=0;
let autoTest=null;
let casting=null;

let chaosUnlockedFlag=false;
let chaosUnlockAnimation=null;
let chaosCorruption=0;
let chaosCorruptionStarted=false;

let sceneW=800,bookW=360;
let cx=400,cy=350,R=190;
let tick=0,shake=0,flash=0;
let notice="CLIQUE NAS RUNAS PARA FORMAR UM SELO";

function setup(){
  createCanvas(windowWidth,windowHeight);
  pixelDensity(1);
  frameRate(60);
  textFont("Georgia");
  layoutScene();
}

function windowResized(){
  resizeCanvas(windowWidth,windowHeight);
  layoutScene();
}

function layoutScene(){
  bookW=Math.min(390,Math.max(285,width*0.31));
  sceneW=width-bookW;
  cx=sceneW/2;
  let topY=105;
  let bottomY=height-133;
  cy=(topY+bottomY)/2;
  R=Math.max(40,Math.min(
    sceneW*0.265,(bottomY-topY)*0.43,215
  ));
  runes=[];
  for(let i=0;i<8;i++){
    let ang=-HALF_PI+i*TWO_PI/8;
    runes.push({
      x:cx+cos(ang)*R,
      y:cy+sin(ang)*R,
      glow:0
    });
  }
}

function cap(v,a,b){
  return Math.max(a,Math.min(b,v));
}

function mixColor(a,b,t){
  return a.map((v,i)=>v+(b[i]-v)*t);
}

function label(s,x,y,maxWidth,size=13,minimum=8){
  push();
  textAlign(CENTER,CENTER);
  textStyle(NORMAL);
  textSize(size);
  while(textWidth(s)>maxWidth&&size>minimum){
    size-=0.5;
    textSize(size);
  }
  text(s,x,y);
  pop();
}

function linesText(s,x,y,w,size=11,lineHeight=17,maxLines=5){
  push();
  textSize(size);
  textAlign(CENTER,CENTER);
  let rows=[];
  let current="";
  for(let word of s.split(" ")){
    let next=current?current+" "+word:word;
    if(current&&textWidth(next)>w){
      rows.push(current);
      current=word;
    }else{
      current=next;
    }
  }
  if(current)rows.push(current);
  rows=rows.slice(0,maxLines);
  rows.forEach((str,i)=>{
    text(str,x,y+(i-(rows.length-1)/2)*lineHeight);
  });
  pop();
}

function pathText(path,x,y,w){
  linesText(path.join(" → "),x,y,w,10,16,5);
}

function ring(x,y,d,c,opacity=160,weight=1){
  noFill();
  stroke(c[0],c[1],c[2],cap(opacity,0,255));
  strokeWeight(weight);
  circle(x,y,d);
}

function polygonShape(n,r,offset=0){
  beginShape();
  for(let i=0;i<n;i++){
    let ang=offset+i*TWO_PI/n;
    vertex(cos(ang)*r,sin(ang)*r);
  }
  endShape(CLOSE);
}

function glow(x,y,d,c,intensity=1){
  noStroke();
  for(let i=5;i>=1;i--){
    fill(c[0],c[1],c[2],(6-i)*2.4*intensity);
    circle(x,y,d+i*13);
  }
}

function message(s){notice=s;}
function countFound(){
  return found.slice(0,9).filter(Boolean).length;
}
function chaosUnlocked(){return chaosUnlockedFlag;}
function isBusy(){
  return !!autoTest||!!casting||!!chaosUnlockAnimation;
}

function spawn(x,y,c,n=15,kind="normal"){
  for(let i=0;i<n;i++){
    if(particles.length>450)particles.shift();
    let ang=random(TWO_PI);
    let speed=random(0.5,3.2);
    let lifetime=random(28,75);
    particles.push({
      x,y,
      vx:cos(ang)*speed,
      vy:sin(ang)*speed,
      life:lifetime,
      maxLife:lifetime,
      c,kind,
      size:random(1.5,4)
    });
  }
}

function pulse(x,y,c,radius){
  waves.push({x,y,c,r:4,max:radius});
}

function updateParticles(){
  noStroke();
  for(let i=particles.length-1;i>=0;i--){
    let p=particles[i];
    p.x+=p.vx;
    p.y+=p.vy;
    p.vx*=0.985;
    p.vy*=0.985;
    if(p.kind==="fire")p.vy-=0.085;
    if(p.kind==="chaos"){
      p.vx+=random(-0.13,0.13);
      p.vy+=random(-0.13,0.13);
    }
    p.life--;
    if(p.life<=0){
      particles.splice(i,1);
      continue;
    }
    fill(...p.c,210*p.life/p.maxLife);
    circle(p.x,p.y,p.size*p.life/p.maxLife+1);
  }
}

function updateWaves(){
  for(let i=waves.length-1;i>=0;i--){
    let w=waves[i];
    w.r+=3.8;
    ring(w.x,w.y,w.r*2,w.c,
      180*(1-w.r/w.max),2);
    if(w.r>=w.max)waves.splice(i,1);
  }
}

// RECONHECIMENTO

function equivalentPaths(path){
  if(path[0]!==path[path.length-1]){
    return [path,path.slice().reverse()];
  }
  let base=path.slice(0,-1);
  let variants=[];
  for(let i=0;i<base.length;i++){
    let a=base.slice(i).concat(base.slice(0,i));
    variants.push(a.concat(a[0]));
    let b=a.slice().reverse();
    variants.push(b.concat(b[0]));
  }
  return variants;
}

function findSpell(path){
  let limit=chaosUnlocked()?10:9;
  for(let i=0;i<limit;i++){
    for(let v of equivalentPaths(SPELLS[i].path)){
      if(v.length===path.length&&
        v.every((n,j)=>n===path[j]))return i;
    }
  }
  return -1;
}

function possibleSpell(path){
  if(!path.length)return -1;
  let limit=chaosUnlocked()?10:9;
  for(let i=0;i<limit;i++){
    for(let v of equivalentPaths(SPELLS[i].path)){
      if(path.length<=v.length&&
        path.every((n,j)=>n===v[j]))return i;
    }
  }
  return -1;
}

function runeHit(x,y){
  for(let i=0;i<8;i++){
    if(dist(x,y,runes[i].x,runes[i].y)<31)
      return i+1;
  }
  return -1;
}

function addRune(n,fromAuto=false){
  if(casting||chaosUnlockAnimation)return;
  if(autoTest&&!fromAuto)return;
  if(sequence.length>=30)return;
  if(sequence[sequence.length-1]===n)return;

  sequence.push(n);
  runes[n-1].glow=1.5;
  spawn(runes[n-1].x,runes[n-1].y,
    chaosCorruptionStarted?PINK:BLUE,10);

  if(findSpell(sequence)>=0)
    message("SELO COMPLETO — CONJURE!");
  else if(possibleSpell(sequence)>=0)
    message("RESSONÂNCIA ARCANA DETECTADA");
  else
    message("CAMINHO DESCONHECIDO");
}

// TESTE AUTOMÁTICO

function beginAuto(){
  if(isBusy())return;
  if(selected===9&&!chaosUnlocked())return;
  if(hintLevel[selected]<3&&!found[selected])return;

  sequence=[];
  autoTest={
    path:SPELLS[selected].path.slice(),
    at:0,wait:0
  };
  message("TESTE AUTOMÁTICO INICIADO");
}

function updateAuto(){
  if(!autoTest||casting)return;
  autoTest.wait++;
  if(autoTest.wait<13)return;
  autoTest.wait=0;
  if(autoTest.at<autoTest.path.length){
    addRune(autoTest.path[autoTest.at],true);
    autoTest.at++;
  }else{
    autoTest=null;
    cast();
  }
}

// CONJURAÇÃO

function cast(){
  if(isBusy())return;
  if(sequence.length<3){
    message("CONECTE PELO MENOS TRÊS RUNAS");
    return;
  }
  casting={
    path:sequence.slice(),
    idx:findSpell(sequence),
    progress:0
  };
  message("CANALIZANDO ENERGIA ARCANA...");
}

function updateCasting(){
  if(!casting)return;
  casting.progress+=0.075;
  let total=casting.path.length-1;
  if(casting.progress<total+0.5)return;

  let idx=casting.idx;
  casting=null;
  sequence=[];

  if(idx<0){
    message("RITUAL FALHOU — SELO DESCONHECIDO");
    historyLog.unshift("✕ SELO DESCONHECIDO");
    historyLog=historyLog.slice(0,9);
    spawn(cx,cy,[120,145,175],45);
    return;
  }

  let first=!found[idx];
  found[idx]=true;
  selected=idx;
  activeTab="investigate";
  currentEffect=idx;
  effectAge=0;
  sealReveal[idx]=1;

  historyLog.unshift("✓ "+SPELLS[idx].id);
  historyLog=historyLog.slice(0,9);
  message((first?"NOVA MAGIA: ":"CONJURAÇÃO: ")+
    SPELLS[idx].id);

  spawn(cx,cy,SPELLS[idx].color,90,
    idx===9?"chaos":"normal");
  pulse(cx,cy,SPELLS[idx].color,R*1.35);

  if(first){
    engrave[idx]=0.001;
    let p=wallPosition(idx);
    spawn(p.x,p.y,SPELLS[idx].color,35);
  }

  if(first&&idx!==9&&countFound()===9&&
    !chaosUnlockedFlag)startChaosUnlock();

  if(first&&idx===9)startChaosCorruption();
}

// DESBLOQUEIO DO CHAOS

function startChaosUnlock(){
  chaosUnlockAnimation={frame:0,duration:390};
  selected=9;
  activeTab="investigate";
  sequence=[];
  autoTest=null;
  shake=0;
  flash=0;
  message("AS NOVE MAGIAS RESPONDEM AO CHAMADO...");
}

function updateChaosUnlock(){
  if(!chaosUnlockAnimation)return;
  let anim=chaosUnlockAnimation;
  anim.frame++;
  let f=anim.frame;

  if(f===1)
    message("OS NOVE SELOS ESTÃO RESSONANDO...");

  if(f>=20&&f<125&&f%8===0){
    for(let i=0;i<9;i++){
      let p=wallPosition(i);
      spawn(p.x,p.y,SPELLS[i].color,5);
    }
  }

  if(f===130)message("AS ENERGIAS CONVERGEM...");

  if(f>=135&&f<245){
    shake=Math.max(shake,1.8);
    if(f%12===0)pulse(cx,cy,PINK,R*1.15);
  }

  if(f===250){
    message("O DÉCIMO SELO ESTÁ SE ROMPENDO!");
    flash=170;
    shake=10;
    spawn(cx,cy,PINK,110,"chaos");
    pulse(cx,cy,PINK,R*1.5);
  }

  if(f===285){
    chaosUnlockedFlag=true;
    selected=9;
    hintLevel[9]=0;
    sealReveal[9]=0;
    message("CHAOS — O DÉCIMO SELO FOI LIBERADO!");
    flash=90;
    spawn(cx,cy,PINK,75,"chaos");
    let p=wallPosition(9);
    spawn(p.x,p.y,PINK,40);
  }

  if(f>=anim.duration){
    chaosUnlockAnimation=null;
    message("CHAOS LIBERADO — INVESTIGUE O DÉCIMO SELO");
  }
}

function drawChaosUnlockEffects(){
  if(!chaosUnlockAnimation)return;
  let f=chaosUnlockAnimation.frame;

  push();

  if(f<130){
    let intensity=cap(f/120,0,1);
    for(let i=0;i<9;i++){
      let p=wallPosition(i);
      let c=SPELLS[i].color;
      let rr=36+10*sin(tick*0.13+i);
      glow(p.x,p.y,rr,c,intensity*1.3);
      ring(p.x,p.y,rr*1.4,c,
        intensity*190,2);
    }
  }

  if(f>=120&&f<270){
    let arrival=cap((f-120)/110,0,1);
    let fade=f>245?
      cap((270-f)/25,0,1):1;

    for(let i=0;i<9;i++){
      let p=wallPosition(i);
      let c=SPELLS[i].color;
      let tx=p.x+(cx-p.x)*arrival;
      let ty=p.y+(cy-p.y)*arrival;

      stroke(...c,55*fade);
      strokeWeight(10);
      line(p.x,p.y,tx,ty);

      stroke(...c,220*fade);
      strokeWeight(2);
      line(p.x,p.y,tx,ty);
      glow(tx,ty,13,c,fade);

      if(f%5===0)spawn(tx,ty,c,2);
    }
    glow(cx,cy,45+arrival*60,PINK,arrival);
  }

  if(f>=225){
    let revealOpacity=cap((f-225)/55,0,1);
    if(f>345)
      revealOpacity*=cap((390-f)/45,0,1);

    push();
    translate(cx,cy);
    rotate(tick*0.008);
    stroke(255,65,145,220*revealOpacity);
    strokeWeight(2);
    noFill();
    polygonShape(9,R*0.47,-HALF_PI);

    rotate(-tick*0.019);
    stroke(175,100,245,220*revealOpacity);
    polygonShape(5,R*0.34,-HALF_PI);
    pop();
  }
  pop();
}

// CORRUPÇÃO PERMANENTE

function startChaosCorruption(){
  chaosCorruptionStarted=true;
  chaosCorruption=0.001;
  shake=9;
  flash=120;
  message("CHAOS DESPERTOU — O CÍRCULO ESTÁ SENDO CORROMPIDO!");
  spawn(cx,cy,PINK,120,"chaos");
  pulse(cx,cy,PINK,R*1.5);
}

function updateChaosCorruption(){
  if(!chaosCorruptionStarted)return;
  if(chaosCorruption<1){
    chaosCorruption=Math.min(
      1,chaosCorruption+0.003
    );
    if(tick%20===0){
      spawn(cx+random(-R*0.6,R*0.6),
        cy+random(-R*0.6,R*0.6),
        PINK,8,"chaos");
      pulse(cx,cy,PINK,R*1.1);
    }
  }
}

// CENÁRIO DE PEDRA

function drawStoneWall(){
  background(10,15,20);
  noStroke();

  for(let row=0,y=-50;y<height+90;row++,y+=79){
    for(let x=-110+(row%2)*56;
      x<sceneW+110;x+=112){
      let v=(row*19+Math.floor(x/10)*7)%13;
      fill(4,8,12);
      rect(x,y,111,78,3);
      fill(29+v,37+v,44+v);
      rect(x+4,y+4,103,70,2);
      stroke(75,85,89,65);
      strokeWeight(1);
      line(x+7,y+6,x+105,y+6);
      noStroke();
    }
  }

  let cc=mixColor(
    [50,105,120],[135,45,105],chaosCorruption
  );

  for(let j=12;j>=1;j--){
    fill(...cc,1.7);
    circle(cx,cy,R*2+j*33);
  }

  for(let i=0;i<95;i++){
    let px=((i*131+37)/Math.max(1,sceneW));
    px=(px-Math.floor(px))*sceneW;
    let py=(i*89+23)%Math.max(1,height);
    fill(150,190,205,
      14+12*sin(tick*0.017+i));
    circle(px,py,1.1);
  }
}

// SÍMBOLOS DA PAREDE

function wallPosition(i){
  let topY=115;
  let bottomY=Math.max(topY+70,height-165);
  let hh=bottomY-topY;
  let side=Math.min(76,Math.max(34,sceneW*0.09));
  let positions=[
    [side,topY+hh*0.09],
    [sceneW-side,topY+hh*0.09],
    [side,topY+hh*0.34],
    [sceneW-side,topY+hh*0.34],
    [side,topY+hh*0.59],
    [sceneW-side,topY+hh*0.59],
    [side,topY+hh*0.85],
    [sceneW-side,topY+hh*0.85],
    [sceneW*0.30,topY],
    [sceneW*0.70,topY]
  ];
  return {
    x:positions[i][0],
    y:positions[i][1]
  };
}

function emblem(i,r){
  noFill();

  if(i===0){
    beginShape();
    vertex(0,-r);vertex(r*0.6,r*0.3);
    vertex(0,r);vertex(-r*0.6,r*0.3);
    endShape(CLOSE);
    beginShape();
    vertex(0,-r*0.35);vertex(r*0.22,r*0.25);
    vertex(0,r*0.6);vertex(-r*0.22,r*0.25);
    endShape(CLOSE);
  }else if(i===1){
    beginShape();
    vertex(-r*0.8,-r*0.7);
    vertex(r*0.8,-r*0.7);
    vertex(r*0.65,r*0.2);
    vertex(0,r);
    vertex(-r*0.65,r*0.2);
    endShape(CLOSE);
    line(-r*0.4,0,0,r*0.35);
    line(0,r*0.35,r*0.5,-r*0.4);
  }else if(i===2){
    ellipse(0,0,r*1.8,r*0.8);
    circle(0,0,r*0.6);
  }else if(i===3){
    beginShape();
    vertex(r*0.2,-r);
    vertex(-r*0.5,0);
    vertex(0,0);
    vertex(-r*0.2,r);
    vertex(r*0.65,-r*0.2);
    endShape(CLOSE);
  }else if(i===4){
    beginShape();
    for(let j=0;j<65;j++){
      let ang=j*0.22+tick*0.002;
      let rr=r*j/65;
      vertex(cos(ang)*rr,sin(ang)*rr);
    }
    endShape();
  }else if(i===5){
    for(let j=0;j<5;j++){
      push();
      rotate(j*TWO_PI/5);
      ellipse(0,-r*0.45,r*0.45,r);
      pop();
    }
    circle(0,0,r*0.2);
  }else if(i===6){
    for(let j=0;j<6;j++){
      push();
      rotate(j*TWO_PI/6);
      line(0,0,0,-r);
      line(0,-r*0.65,-r*0.23,-r*0.43);
      line(0,-r*0.65,r*0.23,-r*0.43);
      pop();
    }
  }else if(i===7){
    polygonShape(8,r*0.8,PI/8);
    polygonShape(4,r*0.75,PI/4);
    polygonShape(4,r*0.75);
  }else if(i===8){
    circle(0,0,r*1.7);
    circle(0,0,r*2.05);
    arc(r*0.15,0,r*1.55,r*1.55,
      -HALF_PI,HALF_PI);
  }else{
    beginShape();
    for(let j=0;j<18;j++){
      let ang=-HALF_PI+j*PI/9;
      let rr=j%2===0?r:r*0.34;
      vertex(cos(ang)*rr,sin(ang)*rr);
    }
    endShape(CLOSE);
    circle(0,0,r*0.3);
  }
}

function drawWallSymbols(){
  for(let i=0;i<10;i++){
    if(!found[i])continue;

    let p=wallPosition(i);
    let c=SPELLS[i].color;
    engrave[i]=Math.min(1,engrave[i]+0.007);
    let progress=engrave[i];
    let pulseAmount=0.82+
      0.18*sin(tick*0.035+i);
    let rr=Math.min(21,Math.max(12,sceneW*0.026));

    push();
    translate(p.x,p.y);
    let crack=cap(progress*4,0,1);
    stroke(4,7,10,180*crack);
    strokeWeight(2);

    for(let j=0;j<7;j++){
      let ang=j*TWO_PI/7+i;
      line(
        cos(ang)*rr*0.5,
        sin(ang)*rr*0.5,
        cos(ang+0.12)*rr*1.4*crack,
        sin(ang+0.12)*rr*1.4*crack
      );
    }

    let formed=cap((progress-0.1)/0.62,0,1);
    if(formed>0){
      push();
      scale(0.3+formed*0.7);
      glow(0,0,rr*1.5,c,
        formed*0.5*pulseAmount);
      fill(9,13,18,175*formed);
      stroke(8,9,12,180*formed);
      strokeWeight(3);
      circle(0,0,rr*2.65);
      ring(0,0,rr*2.3,c,
        145*formed*pulseAmount,1.5);
      stroke(0,0,0,160*formed);
      strokeWeight(4);
      emblem(i,rr*0.75);
      stroke(...c,220*formed*pulseAmount);
      strokeWeight(1.6);
      emblem(i,rr*0.75);
      pop();
    }
    pop();

    if(progress<1&&tick%4===0)
      spawn(p.x+random(-rr,rr),
        p.y+random(-rr,rr),c,2);
  }
}

// VELAS

function drawCandles(){
  let positions=[
    [sceneW*0.03,82],
    [sceneW*0.97,82],
    [sceneW*0.03,height-164],
    [sceneW*0.97,height-164]
  ];

  for(let i=0;i<positions.length;i++){
    let px=positions[i][0];
    let py=positions[i][1];
    let flame=mixColor(
      [255,135,60],PINK,chaosCorruption
    );
    let flicker=sin(tick*0.12+i*1.7)*2;
    glow(px,py-42,17,flame,0.5);

    noStroke();
    fill(0,0,0,70);
    ellipse(px+2,py+11,34,9);

    fill(115,86,48);
    stroke(170,125,65);
    ellipse(px,py+7,29,8);

    noStroke();
    fill(110,80,45);
    rect(px-3,py-9,6,17);
    ellipse(px,py-9,23,7);

    fill(215,198,166);
    rect(px-7,py-36,14,26,3);
    fill(245,225,190);
    ellipse(px,py-36,14,5);

    stroke(35,27,22);
    strokeWeight(2);
    line(px,py-38,px,py-44);
    noStroke();

    push();
    translate(px+flicker*0.5,py-44);
    fill(...flame,190);
    triangle(-4,3,flicker*0.5,-19,4,3);
    fill(255,200,100,220);
    triangle(-2,2,0,-12,2,2);
    fill(255,245,195);
    triangle(-1,2,0,-7,1,2);
    pop();
  }
}

// CÍRCULO ARCANO ORIGINAL

function drawNormalCircle(){
  push();
  translate(cx,cy);

  let c=BLUE;
  let possible=possibleSpell(sequence);
  if(possible>=0)c=SPELLS[possible].color;

  glow(0,0,R*1.5,c,0.4);
  fill(10,20,32);
  stroke(85,100,105);
  strokeWeight(5);
  circle(0,0,R*2.3);

  ring(0,0,R*2.22,GOLD,190,2.5);
  ring(0,0,R*2.12,BLUE,100,1);
  ring(0,0,R*2.03,GOLD,180,2);
  ring(0,0,R*1.94,c,150,1.5);

  push();
  rotate(tick*0.0015);
  for(let i=0;i<128;i++){
    let ang=i*TWO_PI/128;
    let major=i%16===0;
    stroke(
      major?230:145,
      major?190:170,
      135,
      major?190:90
    );
    strokeWeight(major?2:1);
    let innerRadius=R*(
      major?0.84:i%4===0?0.89:0.925
    );
    line(
      cos(ang)*innerRadius,
      sin(ang)*innerRadius,
      cos(ang)*R*0.965,
      sin(ang)*R*0.965
    );
  }
  pop();

  push();
  rotate(-tick*0.002);
  ring(0,0,R*1.7,BLUE,125);
  ring(0,0,R*1.48,BLUE,100);
  for(let i=0;i<40;i++){
    let ang=i*TWO_PI/40;
    push();
    translate(
      cos(ang)*R*0.79,
      sin(ang)*R*0.79
    );
    rotate(ang+HALF_PI);
    stroke(165,225,210,145);
    strokeWeight(1);
    line(-4,3,0,-5);
    line(0,-5,4,3);
    pop();
  }
  pop();

  push();
  rotate(tick*0.001);
  ring(0,0,R*1.3,BLUE,95);
  ring(0,0,R*1.1,BLUE,90);
  stroke(95,165,180,110);
  for(let i=0;i<8;i++){
    let ang=-HALF_PI+i*TWO_PI/8;
    let nextAng=ang+TWO_PI*3/8;
    line(
      cos(ang)*R*0.65,
      sin(ang)*R*0.65,
      cos(nextAng)*R*0.65,
      sin(nextAng)*R*0.65
    );
  }
  pop();

  push();
  rotate(-tick*0.006);
  stroke(...GOLD,180);
  polygonShape(8,R*0.25,-HALF_PI);
  pop();

  glow(0,0,35,c,1);
  ring(0,0,38+sin(tick*0.05)*4,
    BLUE,200,2);

  push();
  rotate(tick*0.01);
  stroke(225,190,130);
  polygonShape(8,14);
  pop();
  pop();
}

// CÍRCULO DO CAOS

function drawChaosCircle(){
  push();
  translate(cx,cy);
  let pulseAmount=sin(tick*0.035);

  glow(0,0,R*1.8,PINK,
    0.65+pulseAmount*0.12);

  fill(19,8,24);
  stroke(100,38,75);
  strokeWeight(6);
  circle(0,0,R*2.3);

  ring(0,0,R*2.22,PINK,
    165+45*pulseAmount,3);
  ring(0,0,R*2.12,[120,55,165],190,2);

  push();
  rotate(tick*0.0035);
  ring(0,0,R*2.04,PINK,170,1.5);
  ring(0,0,R*1.84,PINK,140,1.5);
  for(let i=0;i<48;i++){
    let ang=i*TWO_PI/48;
    stroke(235,70,155,145);
    strokeWeight(1.5);
    line(
      cos(ang)*R*0.91,
      sin(ang)*R*0.91,
      cos(ang)*R*0.97,
      sin(ang)*R*0.97
    );
  }
  pop();

  push();
  rotate(-tick*0.005);
  ring(0,0,R*1.65,PURPLE,170,1.4);
  ring(0,0,R*1.43,PURPLE,170,1.4);
  pop();

  push();
  rotate(tick*0.0018);
  stroke(255,75,145,140);
  strokeWeight(1.6);
  for(let i=0;i<8;i++){
    let ang=-HALF_PI+i*TWO_PI/8;
    let nextAng=ang+TWO_PI*3/8;
    line(
      cos(ang)*R*0.65,
      sin(ang)*R*0.65,
      cos(nextAng)*R*0.65,
      sin(nextAng)*R*0.65
    );
  }
  pop();

  push();
  rotate(-tick*0.009);
  stroke(255,75,155,230);
  strokeWeight(2);
  polygonShape(9,R*0.3,-HALF_PI);
  rotate(tick*0.018);
  stroke(175,90,245,220);
  polygonShape(5,R*0.22,-HALF_PI);
  pop();

  glow(0,0,45+pulseAmount*8,PINK,1.3);
  fill(10,3,20);
  noStroke();
  circle(0,0,48);
  ring(0,0,40+pulseAmount*5,PINK,220,2.5);

  push();
  rotate(tick*0.013);
  stroke(255,160,210,230);
  strokeWeight(2);
  emblem(9,16);
  pop();
  pop();
}

// TRANSIÇÃO PARA O CAOS
// CORREÇÃO: crackLength substitui length

function drawArcaneCircle(){
  if(!chaosCorruptionStarted){
    drawNormalCircle();
    return;
  }

  if(chaosCorruption>=1){
    drawChaosCircle();
    return;
  }

  drawNormalCircle();

  let crack=cap(chaosCorruption/0.4,0,1);

  push();
  translate(cx,cy);

  for(let i=0;i<14;i++){
    let ang=i*TWO_PI/14;
    let crackLength=R*(0.12+crack*0.72);

    stroke(8,2,15,220*crack);
    strokeWeight(5);
    line(
      cos(ang)*R*0.25,
      sin(ang)*R*0.25,
      cos(ang+0.09)*crackLength,
      sin(ang+0.09)*crackLength
    );

    stroke(255,65,145,210*crack);
    strokeWeight(1.5);
    line(
      cos(ang)*R*0.25,
      sin(ang)*R*0.25,
      cos(ang+0.09)*crackLength,
      sin(ang+0.09)*crackLength
    );
  }
  pop();

  let emergence=cap(
    (chaosCorruption-0.38)/0.62,0,1
  );

  if(emergence>0){
    push();
    drawingContext.globalAlpha=emergence;
    drawChaosCircle();
    drawingContext.globalAlpha=1;
    pop();
  }
}

// CONEXÕES DAS RUNAS

function drawLinks(){
  if(sequence.length<2)return;

  let idx=possibleSpell(sequence);
  let c=idx>=0?
    SPELLS[idx].color:
    chaosCorruptionStarted?PINK:BLUE;

  for(let i=0;i<sequence.length-1;i++){
    let a=runes[sequence[i]-1];
    let b=runes[sequence[i+1]-1];

    stroke(...c,28);
    strokeWeight(13);
    line(a.x,a.y,b.x,b.y);

    stroke(...c,140);
    strokeWeight(4);
    line(a.x,a.y,b.x,b.y);

    stroke(240,255,245,190);
    strokeWeight(1);
    line(a.x,a.y,b.x,b.y);
  }

  if(casting){
    let progress=casting.progress;
    let path=casting.path;
    for(let i=0;i<path.length-1;i++){
      if(i>progress)break;
      let a=runes[path[i]-1];
      let b=runes[path[i+1]-1];
      let fraction=cap(progress-i,0,1);
      let px=a.x+(b.x-a.x)*fraction;
      let py=a.y+(b.y-a.y)*fraction;
      stroke(255,240,200,200);
      strokeWeight(4);
      line(a.x,a.y,px,py);
      glow(px,py,12,c,1.2);
    }
  }
}

function drawRunes(){
  for(let i=0;i<8;i++){
    let rune=runes[i];
    let n=i+1;
    let chosen=sequence.includes(n);
    let hover=!chaosUnlockAnimation&&
      runeHit(mouseX,mouseY)===n;
    let possible=possibleSpell(sequence);

    let c=chosen?
      (possible>=0?SPELLS[possible].color:BLUE):
      mixColor(BLUE,PINK,chaosCorruption);

    rune.glow=Math.max(0,rune.glow-0.045);

    push();
    translate(rune.x,rune.y);
    scale(1+(hover?0.05:0)+rune.glow*0.09);

    glow(0,0,chosen?30:20,c,
      chosen?1.2:0.4);

    fill(
      chaosCorruption>0?26:13,
      chaosCorruption>0?13:29,39
    );
    stroke(
      chaosCorruption>0?205:195,
      chaosCorruption>0?95:157,
      chaosCorruption>0?160:95
    );
    strokeWeight(2.5);
    circle(0,0,60);
    ring(0,0,52,c,140,1);

    fill(23,40,56);
    stroke(...c,chosen?240:130);
    strokeWeight(chosen?2:1);
    circle(0,0,46);

    noStroke();
    fill(245,220,175);
    label(""+n,0,-4,45,26,19);

    stroke(...c,200);
    strokeWeight(1);
    line(-5,14,0,20);
    line(0,20,5,14);
    pop();
  }
}

// EFEITOS DAS DEZ MAGIAS

function drawMagicEffect(){
  if(currentEffect<0)return;
  effectAge++;

  let t=effectAge;
  let idx=currentEffect;
  let c=SPELLS[idx].color;
  let fade=cap((210-t)/40,0,1);

  if(t>210){
    currentEffect=-1;
    return;
  }

  push();
  translate(cx,cy);
  noFill();

  if(idx===0){
    for(let i=0;i<12;i++){
      let ang=i*TWO_PI/12;
      stroke(255,80+i*9,35,180*fade);
      strokeWeight(3);
      line(
        cos(ang)*40,sin(ang)*40,
        cos(ang)*70,sin(ang)*70-35
      );
    }
    if(t%2===0)
      spawn(cx+random(-45,45),
        cy+random(-30,30),c,5,"fire");
  }

  else if(idx===1){
    for(let i=0;i<4;i++){
      push();
      rotate(t*0.005*(i%2?1:-1));
      stroke(90,205,255,(200-i*35)*fade);
      strokeWeight(3);
      polygonShape(6,45+i*23,PI/6);
      pop();
    }
  }

  else if(idx===2){
    noStroke();
    for(let i=6;i>=0;i--){
      fill(6,3,20,(23+i*5)*fade);
      circle(0,0,40+i*20);
    }
    stroke(160,135,225,150*fade);
    for(let i=0;i<8;i++){
      let ang=i*TWO_PI/8+t*0.009;
      line(
        cos(ang)*20,sin(ang)*20,
        cos(ang+0.5)*110,
        sin(ang+0.5)*110
      );
    }
  }

  else if(idx===3){
    for(let i=0;i<6;i++){
      let ang=i*TWO_PI/6+t*0.016;
      let px=0,py=0;
      stroke(255,220,95,215*fade);
      strokeWeight(2);
      for(let j=1;j<=7;j++){
        let nx=cos(ang)*j*15+random(-8,8);
        let ny=sin(ang)*j*15+random(-8,8);
        line(px,py,nx,ny);
        px=nx;py=ny;
      }
    }
  }

  else if(idx===4){
    for(let i=0;i<5;i++){
      stroke(180,115,255,(180-i*20)*fade);
      strokeWeight(2);
      beginShape();
      for(let j=0;j<65;j++){
        let ang=j*0.18+t*0.05+i*TWO_PI/5;
        vertex(cos(ang)*j*1.4,
          sin(ang)*j*1.4);
      }
      endShape();
    }
    noStroke();
    fill(5,2,18,220*fade);
    circle(0,0,40);
  }

  else if(idx===5){
    for(let i=0;i<12;i++){
      let ang=i*TWO_PI/12+t*0.012;
      push();
      translate(cos(ang)*55,sin(ang)*55);
      rotate(ang+HALF_PI);
      noStroke();
      fill(110,250,170,120*fade);
      ellipse(0,-13,14,28);
      pop();
    }
    if(t%3===0)
      spawn(cx+random(-50,50),
        cy+random(-50,50),c,3);
  }

  else if(idx===6){
    for(let i=0;i<8;i++){
      push();
      rotate(i*TWO_PI/8+t*0.003);
      stroke(145,230,255,210*fade);
      strokeWeight(2);
      line(0,0,0,-105);
      for(let j=1;j<=4;j++){
        let yy=-j*22;
        line(0,yy,-11,yy+12);
        line(0,yy,11,yy+12);
      }
      pop();
    }
    ring(0,0,R*1.8,c,100*fade,2);
  }

  else if(idx===7){
    for(let i=0;i<5;i++){
      push();
      rotate(t*0.008*(i%2?1:-1));
      stroke(255,175,235,(210-i*30)*fade);
      strokeWeight(2);
      polygonShape(8,35+i*22);
      pop();
    }
  }

  else if(idx===8){
    glow(0,0,130,c,fade);
    noStroke();
    fill(255,185,110,230*fade);
    circle(0,0,140);
    fill(9,7,25,245*fade);
    circle(20+sin(t*0.018)*12,-8,133);
    ring(0,0,165,c,200*fade,3);
  }

  else if(idx===9){
    for(let i=0;i<7;i++){
      push();
      rotate(t*0.01*(i%2?1:-1)+i*0.4);
      stroke(
        i%2?255:170,
        i%2?65:115,
        190,
        (200-i*17)*fade
      );
      strokeWeight(2);
      polygonShape(8,35+i*19);
      pop();
    }
    if(t%3===0)
      spawn(cx,cy,c,8,"chaos");
  }
  pop();
}

// BOTÕES

function button(x,y,w,h,title,action,
  enabled=true,index=-1){

  buttons.push({
    x,y,w,h,action,enabled,index
  });

  let hover=mouseX>=x&&mouseX<=x+w&&
    mouseY>=y&&mouseY<=y+h;

  stroke(
    enabled?(hover?225:128):70,
    enabled?(hover?185:101):70,
    enabled?(hover?120:74):70
  );
  strokeWeight(1.2);
  fill(
    enabled?(hover?72:36):24,
    enabled?(hover?57:40):27,
    enabled?(hover?42:34):32
  );
  rect(x,y,w,h,4);
  noStroke();
  fill(
    enabled?235:100,
    enabled?205:100,
    enabled?160:105
  );
  label(title,x+w/2,y+h/2,w-10,11,8);
}

// MINIATURA DOS SELOS

function drawMiniSeal(x,y,r,idx,progress=1){
  let sp=SPELLS[idx];
  push();
  translate(x,y);
  ring(0,0,r*2.3,sp.color,145,1.2);

  for(let i=0;i<8;i++){
    let ang=-HALF_PI+i*TWO_PI/8;
    noStroke();
    fill(210,175,125);
    circle(cos(ang)*r,sin(ang)*r,3);
  }

  let count=(sp.path.length-1)*progress;

  for(let i=0;i<sp.path.length-1;i++){
    let fraction=cap(count-i,0,1);
    if(fraction<=0)continue;

    let angA=-HALF_PI+
      (sp.path[i]-1)*TWO_PI/8;
    let angB=-HALF_PI+
      (sp.path[i+1]-1)*TWO_PI/8;

    stroke(...sp.color,230);
    strokeWeight(2);
    line(
      cos(angA)*r,
      sin(angA)*r,
      (cos(angA)+
        (cos(angB)-cos(angA))*fraction)*r,
      (sin(angA)+
        (sin(angB)-sin(angA))*fraction)*r
    );
  }
  pop();
}

function drawSealedChaos(x,y,r){
  push();
  translate(x,y);
  ring(0,0,r*2.35,GOLD,100,2);
  ring(0,0,r*1.95,GOLD,65,1);
  noStroke();
  fill(14,10,17);
  circle(0,0,r*1.8);

  for(let side of [-1,1]){
    push();
    rotate(side*PI/4);
    for(let j=-3;j<=3;j++){
      noFill();
      stroke(145,112,85,160);
      strokeWeight(2);
      ellipse(j*r*0.27,0,
        r*0.24,r*0.13);
    }
    pop();
  }

  noStroke();
  fill(200,165,125);
  label("?",0,-2,r,33,23);
  pop();
}

function drawUnlockingChaos(x,y,r,progress){
  if(progress<0.55){
    drawSealedChaos(x,y,r);
    if(progress>0.2)
      glow(x,y,r*1.4,PINK,
        (progress-0.2)*2);
  }else{
    let reveal=cap(
      (progress-0.55)/0.45,0,1
    );
    drawMiniSeal(x,y,r,9,reveal);
    glow(x,y,r,PINK,1-reveal);
  }
}

// GRIMÓRIO

function drawGrimoire(){
  let x=sceneW,w=bookW;

  noStroke();
  fill(4,4,5,150);
  rect(x-6,0,6,height);

  fill(45,32,25);
  rect(x,0,w,height);

  fill(104,74,44);
  rect(x,0,8,height);

  fill(61,47,35);
  rect(x+16,13,w-32,height-26,7);

  fill(230,194,135);
  label("GRIMÓRIO",x+w/2,35,w-55,24,15);

  fill(180,155,120);
  label("REGISTRO DOS DEZ SELOS",
    x+w/2,63,w-55,12,9);
  label("DESCOBERTAS: "+countFound()+" / 9",
    x+w/2,86,w-55,12,9);

  noStroke();
  fill(25,22,22);
  rect(x+42,105,w-84,7,4);
  fill(110,210,175);
  rect(x+42,105,
    (w-84)*countFound()/9,7,4);

  let panelH=Math.min(
    340,Math.max(245,height*0.43)
  );
  let panelY=height-panelH-13;
  let listY=124;
  let rowH=(panelY-listY-12)/10;

  for(let i=0;i<10;i++){
    let yy=listY+i*rowH;
    let bx=x+25,bw=w-50;
    let bh=Math.max(9,rowH-3);
    let sp=SPELLS[i];
    let locked=i===9&&!chaosUnlocked();
    let active=selected===i;

    buttons.push({
      x:bx,y:yy,w:bw,h:bh,
      action:"select",
      enabled:!chaosUnlockAnimation,
      index:i
    });

    noStroke();
    fill(
      active?69:i%2?44:50,
      active?52:37,
      active?41:32
    );
    rect(bx,yy,bw,bh,3);

    if(active){
      noFill();
      stroke(
        locked?165:sp.color[0],
        locked?125:sp.color[1],
        locked?95:sp.color[2],220
      );
      strokeWeight(1.8);
      rect(bx,yy,bw,bh,3);
    }

    ring(
      bx+18,yy+bh/2,
      Math.min(14,bh*0.65),
      locked?GOLD:sp.color,
      found[i]?210:95,1.5
    );

    if(found[i]){
      noStroke();
      fill(...sp.color);
      circle(bx+18,yy+bh/2,5);
    }

    push();
    textAlign(LEFT,CENTER);
    textStyle(BOLD);
    textSize(Math.min(14,
      Math.max(10,rowH*0.46)));
    fill(225,196,156);
    text(locked?"???":sp.id,
      bx+35,yy+bh/2);
    pop();

    let status=found[i]?"FEITO":
      locked?"SELADO":
      i===9?"LIBERADO":"???";

    push();
    textAlign(RIGHT,CENTER);
    textSize(9);
    fill(
      found[i]?120:165,
      found[i]?220:145,
      found[i]?170:120
    );
    text(status,bx+bw-10,yy+bh/2);
    pop();
  }

  fill(30,25,24);
  stroke(170,135,83);
  strokeWeight(1.5);
  rect(x+24,panelY,w-48,panelH,6);

  let tabW=(w-76)/2;

  button(x+38,panelY-12,tabW,29,
    "INVESTIGAR","investigate");

  button(x+38+tabW,panelY-12,tabW,29,
    "HISTÓRICO","history");

  if(activeTab==="history")
    drawHistory(x,panelY,panelH);
  else
    drawInvestigation(x,panelY,panelH);
}

// INVESTIGAÇÃO

function drawInvestigation(x,y,h){
  let w=bookW;
  let mid=x+w/2;
  let sp=SPELLS[selected];
  let locked=selected===9&&!chaosUnlocked();
  let known=found[selected];
  let level=hintLevel[selected];
  let inner=w-85;

  fill(225,190,140);
  label(
    locked?"SELO DESCONHECIDO":sp.name,
    mid,y+43,inner,18,10
  );

  let sy=y+h*0.32;
  let rr=Math.min(34,h*0.11);

  if(selected===9&&chaosUnlockAnimation){
    let progress=cap(
      chaosUnlockAnimation.frame/
      chaosUnlockAnimation.duration,0,1
    );
    drawUnlockingChaos(mid,sy,rr,progress);

    fill(225,145,185);
    label("O SELO ESTÁ DESPERTANDO...",
      mid,y+h*0.56,inner,12,9);

    fill(185,145,165);
    linesText(
      "As energias das nove magias estão rompendo o selo proibido.",
      mid,y+h*0.72,inner,11,18
    );
    return;
  }

  if(locked){
    drawSealedChaos(mid,sy,rr);
    fill(190,155,145);
    linesText(
      "Descubra as nove primeiras magias para liberar o selo secreto.",
      mid,y+h*0.62,inner,12,20
    );
    fill(145,110,100);
    label(countFound()+" / 9 SELOS DESCOBERTOS",
      mid,y+h*0.79,inner,11,9);
    return;
  }

  if(known||level===3){
    sealReveal[selected]=Math.min(
      1,sealReveal[selected]+0.02
    );
    drawMiniSeal(
      mid,sy,rr,selected,sealReveal[selected]
    );
  }else{
    ring(mid,sy,rr*2.3,GOLD,95,1.5);
    fill(175,145,110);
    noStroke();
    label("?",mid,sy,65,36,22);
  }

  let iy=y+h*0.53;

  if(known||level===3){
    fill(120,225,170);
    label(
      known?"MAGIA DESCOBERTA":"SELO REVELADO",
      mid,iy,inner,12,9
    );

    fill(220,200,170);
    pathText(sp.path,mid,iy+37,inner);

    button(
      x+47,y+h-57,w-94,38,
      isBusy()?"RITUAL EM ANDAMENTO":
        "TESTAR SELO",
      "test",!isBusy()
    );
    return;
  }

  fill(205,180,145);
  label("PISTAS REVELADAS: "+level+" / 3",
    mid,iy,inner,12,9);

  fill(225,200,165);
  linesText(
    level===0?
      "Investigue para descobrir o primeiro indício.":
      sp.hints[level-1],
    mid,iy+37,inner,11,17,4
  );

  button(
    x+47,y+h-57,w-94,38,
    "INVESTIGAR PISTA","hint",!isBusy()
  );
}

// HISTÓRICO

function drawHistory(x,y,h){
  let w=bookW;
  let mid=x+w/2;

  fill(225,190,135);
  label("REGISTRO DE RITUAIS",
    mid,y+43,w-75,16,10);

  fill(180,155,125);
  label("Últimas conjurações realizadas",
    mid,y+66,w-75,11,9);

  if(!historyLog.length){
    label("Nenhum ritual registrado",
      mid,y+h*0.52,w-80,12,9);
    return;
  }

  for(let i=0;i<historyLog.length;i++){
    let yy=y+87+i*Math.min(
      38,(h-100)/historyLog.length
    );
    noStroke();
    fill(53,42,35);
    rect(x+38,yy,w-76,31,3);

    let success=historyLog[i].startsWith("✓");
    fill(success?125:230,
      success?220:130,170);
    label(historyLog[i],
      mid,yy+15,w-95,12,9);
  }
}

// CONTROLES

function drawControls(){
  let yy=height-114;
  fill(5,10,16,240);
  stroke(120,100,72,140);
  strokeWeight(1);
  rect(17,yy,sceneW-34,96,5);

  noStroke();
  fill(
    chaosCorruption>0?245:175,
    chaosCorruption>0?155:210,
    chaosCorruption>0?190:205
  );
  label(notice,cx,yy+19,
    sceneW-55,12,8);

  let gap=9;
  let bw=Math.min(137,(sceneW-74)/3);
  let total=bw*3+gap*2;
  let bx=cx-total/2;
  let busy=isBusy();

  button(bx,yy+43,bw,39,
    "DESFAZER","undo",!busy);

  button(bx+bw+gap,yy+43,bw,39,
    "LIMPAR","clear",!busy);

  button(bx+2*(bw+gap),yy+43,bw,39,
    busy?"CONJURANDO":"CONJURAR",
    "cast",!busy);

  if(autoTest||casting){
    let progress=autoTest?
      autoTest.at/autoTest.path.length:
      casting.progress/
        (casting.path.length-1);

    noStroke();
    fill(90,65,45);
    rect(bx,yy+86,total,3);
    fill(120,215,190);
    rect(bx,yy+86,
      total*cap(progress,0,1),3);
  }
}

// CABEÇALHO

function drawHeader(){
  fill(
    chaosCorruption>0?245:225,
    chaosCorruption>0?160:192,
    chaosCorruption>0?195:135
  );

  label("OS DEZ SELOS ARCANOS",
    cx,31,sceneW-25,23,13);

  fill(
    chaosCorruption>0?230:145,
    chaosCorruption>0?120:195,
    chaosCorruption>0?170:200
  );

  let subtitle=chaosCorruptionStarted?
    "O CÍRCULO DO CAOS DESPERTOU":
    chaosUnlockAnimation?
      "O DÉCIMO SELO ESTÁ DESPERTANDO":
      chaosUnlocked()?
        "O DÉCIMO SELO FOI LIBERADO":
        "O GRIMÓRIO DOS RITUAIS ESQUECIDOS";

  label(subtitle,cx,56,
    sceneW-25,11,8);
}

function drawRitualFlash(){
  if(flash<=0)return;
  noStroke();
  fill(255,135,205,flash);
  rect(0,0,sceneW,height);
  flash*=0.84;
  if(flash<0.5)flash=0;
}

// INTERAÇÃO

function mousePressed(){
  for(let i=buttons.length-1;i>=0;i--){
    let b=buttons[i];

    if(
      mouseX<b.x||
      mouseX>b.x+b.w||
      mouseY<b.y||
      mouseY>b.y+b.h
    )continue;

    if(!b.enabled)return false;

    if(b.action==="select"){
      if(!isBusy())selected=b.index;
    }
    else if(b.action==="investigate"){
      activeTab="investigate";
    }
    else if(b.action==="history"){
      activeTab="history";
    }
    else if(b.action==="hint"){
      if(!found[selected]&&
        hintLevel[selected]<3){
        hintLevel[selected]++;
        if(hintLevel[selected]===3){
          sealReveal[selected]=0;
          message("O DESENHO DO SELO FOI REVELADO!");
        }else{
          message("NOVA PISTA REVELADA");
        }
      }
    }
    else if(b.action==="test"){
      beginAuto();
    }
    else if(b.action==="undo"){
      if(sequence.length){
        sequence.pop();
        message("ÚLTIMA RUNA REMOVIDA");
      }
    }
    else if(b.action==="clear"){
      sequence=[];
      message("SEQUÊNCIA LIMPA");
    }
    else if(b.action==="cast"){
      cast();
    }
    return false;
  }

  if(isBusy())return false;
  let n=runeHit(mouseX,mouseY);
  if(n>0)addRune(n);
  return false;
}

// LOOP PRINCIPAL

function draw(){
  tick++;
  buttons=[];

  updateAuto();
  updateCasting();
  updateChaosUnlock();
  updateChaosCorruption();

  shake*=0.86;
  drawStoneWall();

  push();
  if(shake>0.2){
    translate(
      random(-shake,shake),
      random(-shake,shake)
    );
  }

  drawWallSymbols();
  drawCandles();
  drawArcaneCircle();
  drawLinks();
  drawRunes();
  drawMagicEffect();
  drawChaosUnlockEffects();
  updateWaves();
  updateParticles();
  pop();

  drawRitualFlash();
  drawGrimoire();
  drawControls();
  drawHeader();
}
// ==========================================
// OS DEZ SELOS ARCANOS — PARTE 3
// Complemento da versão 2
// ==========================================

const v3OriginalDraw = draw;
const v3OriginalMouse = mousePressed;
const v3OriginalWall = drawStoneWall;
const v3OriginalCircle = drawArcaneCircle;
const v3OriginalCandles = drawCandles;
const v3OriginalBook = drawGrimoire;

const v3Paths = SPELLS.map(sp =>
  equivalentPaths(sp.path)
);

let v3ResetConfirm = false;
let v3VictoryClosed = false;
let v3Texture = null;
let v3TextureW = 0;
let v3TextureH = 0;
let v3Ambient = [];

// Reconhecimento otimizado

findSpell = function(path) {
  const limit = chaosUnlocked() ? 10 : 9;

  for (let i = 0; i < limit; i++) {
    for (const variant of v3Paths[i]) {
      if (
        variant.length === path.length &&
        variant.every((n, j) => n === path[j])
      ) {
        return i;
      }
    }
  }

  return -1;
};

possibleSpell = function(path) {
  if (!path.length) return -1;

  const limit = chaosUnlocked() ? 10 : 9;

  for (let i = 0; i < limit; i++) {
    for (const variant of v3Paths[i]) {
      if (
        path.length <= variant.length &&
        path.every((n, j) => n === variant[j])
      ) {
        return i;
      }
    }
  }

  return -1;
};

// Textura permanente das pedras

function v3BuildTexture() {
  v3TextureW = Math.ceil(sceneW);
  v3TextureH = height;

  v3Texture = createGraphics(
    v3TextureW,
    v3TextureH
  );

  v3Texture.pixelDensity(1);
  v3Texture.clear();

  for (let i = 0; i < 8500; i++) {
    const px = random(v3TextureW);
    const py = random(v3TextureH);

    v3Texture.noStroke();

    if (i % 2 === 0) {
      v3Texture.fill(0, 0, 0, random(8, 38));
    } else {
      v3Texture.fill(
        160, 175, 180, random(5, 23)
      );
    }

    v3Texture.ellipse(
      px, py,
      random(1, 5),
      random(1, 3)
    );
  }

  for (let row = 0; row < height / 79 + 2; row++) {
    for (
      let px = -110 + (row % 2) * 56;
      px < sceneW + 110;
      px += 112
    ) {
      const py = -50 + row * 79;

      v3Texture.stroke(0, 0, 0, 65);
      v3Texture.strokeWeight(1);

      for (let j = 0; j < 5; j++) {
        const xx = px + random(10, 100);
        const yy = py + random(10, 65);

        v3Texture.line(
          xx, yy,
          xx + random(-12, 12),
          yy + random(-6, 6)
        );
      }

      v3Texture.stroke(160, 170, 175, 25);
      v3Texture.line(
        px + 8, py + 9,
        px + 101, py + 9
      );
    }
  }
}

drawStoneWall = function() {
  v3OriginalWall();

  if (
    !v3Texture ||
    v3TextureW !== Math.ceil(sceneW) ||
    v3TextureH !== height
  ) {
    v3BuildTexture();
  }

  push();
  image(v3Texture, 0, 0);

  noStroke();

  for (let i = 0; i < 18; i++) {
    fill(0, 0, 0, 4);

    rect(
      0, i * 4,
      sceneW, 4
    );

    rect(
      0, height - i * 4 - 4,
      sceneW, 4
    );
  }

  pop();
};

// Partículas ambientais

function v3DrawAmbient() {
  if (!v3Ambient.length) {
    for (let i = 0; i < 45; i++) {
      v3Ambient.push({
        px: random(),
        py: random(),
        phase: random(TWO_PI),
        speed: random(0.0002, 0.0007),
        size: random(1, 2.8)
      });
    }
  }

  push();
  noStroke();

  const cc = mixColor(
    BLUE, PINK, chaosCorruption
  );

  for (const p of v3Ambient) {
    p.py -= p.speed;

    if (p.py < 0) {
      p.py = 1;
      p.px = random();
    }

    const xx =
      p.px * sceneW +
      sin(tick * 0.012 + p.phase) * 12;

    const yy = p.py * height;

    const opacity =
      25 + 20 * sin(tick * 0.025 + p.phase);

    fill(...cc, opacity);
    circle(xx, yy, p.size);
  }

  pop();
}

// Ornamentação do círculo arcano

drawArcaneCircle = function() {
  v3OriginalCircle();

  push();
  translate(cx, cy);

  const cc = mixColor(
    GOLD, PINK, chaosCorruption
  );

  noFill();

  ring(
    0, 0, R * 2.39,
    cc, 90, 1
  );

  ring(
    0, 0, R * 2.46,
    cc, 45, 1
  );

  for (let i = 0; i < 24; i++) {
    const ang = i * TWO_PI / 24;

    push();
    rotate(ang);

    stroke(...cc, 100);
    strokeWeight(1);

    line(
      -3, -R * 1.18,
      0, -R * 1.23
    );

    line(
      0, -R * 1.23,
      3, -R * 1.18
    );

    pop();
  }

  // Pequenos pontos de energia orbitando

  for (let i = 0; i < 8; i++) {
    const ang =
      i * TWO_PI / 8 +
      tick * 0.004;

    const rr = R * 0.72;

    const xx = cos(ang) * rr;
    const yy = sin(ang) * rr;

    glow(xx, yy, 5, cc, 0.4);

    noStroke();
    fill(...cc, 180);
    circle(xx, yy, 3);
  }

  pop();
};

// Iluminação e detalhes das velas

drawCandles = function() {
  const positions = [
    [sceneW * 0.03, 82],
    [sceneW * 0.97, 82],
    [sceneW * 0.03, height - 164],
    [sceneW * 0.97, height - 164]
  ];

  const flameColor = mixColor(
    [255, 145, 65],
    PINK,
    chaosCorruption
  );

  push();
  noStroke();

  for (let i = 0; i < positions.length; i++) {
    const px = positions[i][0];
    const py = positions[i][1];

    const flicker =
      0.85 + 0.15 * sin(tick * 0.08 + i);

    for (let j = 10; j >= 1; j--) {
      fill(...flameColor, 2.8 * flicker);

      circle(
        px, py - 43,
        j * 20
      );
    }
  }

  pop();

  v3OriginalCandles();

  push();

  for (const pos of positions) {
    const px = pos[0];
    const py = pos[1];

    noStroke();
    fill(230, 215, 185, 210);

    rect(px - 6, py - 35, 3, 14, 2);
    rect(px + 3, py - 34, 3, 19, 2);

    stroke(210, 165, 95, 180);
    strokeWeight(1);

    line(
      px - 10, py - 8,
      px + 10, py - 8
    );
  }

  pop();
};

// Ornamentação do grimório

drawGrimoire = function() {
  v3OriginalBook();

  push();

  noFill();
  stroke(185, 140, 82, 110);
  strokeWeight(1);

  rect(
    sceneW + 19,
    16,
    bookW - 38,
    height - 32,
    5
  );

  for (let i = 0; i < 4; i++) {
    const xx = i % 2 === 0
      ? sceneW + 23
      : width - 23;

    const yy = i < 2
      ? 20
      : height - 20;

    push();
    translate(xx, yy);
    rotate(PI / 4);

    fill(155, 110, 65);
    stroke(220, 175, 105);

    rect(-4, -4, 8, 8);

    pop();
  }

  // Indicador de progresso total

  const total = found.filter(Boolean).length;

  const px = sceneW + 42;
  const py = 115;
  const ww = bookW - 84;

  noStroke();
  fill(22, 18, 20);
  rect(px, py, ww, 4, 2);

  const cc = found[9]
    ? PINK
    : GOLD;

  fill(...cc);
  rect(px, py, ww * total / 10, 4, 2);

  pop();
};

// Reiniciar ritual

function v3ResetRitual() {
  found.fill(false);
  hintLevel.fill(0);
  engrave.fill(0);
  sealReveal.fill(0);

  selected = 0;
  activeTab = "investigate";

  sequence = [];
  historyLog = [];
  particles = [];
  waves = [];

  currentEffect = -1;
  effectAge = 0;

  autoTest = null;
  casting = null;

  chaosUnlockedFlag = false;
  chaosUnlockAnimation = null;
  chaosCorruption = 0;
  chaosCorruptionStarted = false;

  v3VictoryClosed = false;
  v3ResetConfirm = false;

  shake = 0;
  flash = 0;

  for (const rune of runes) {
    rune.glow = 0;
  }

  message("UM NOVO RITUAL COMEÇA");
}

// Botão de reinício

function v3ResetButton() {
  const xx = 12;
  const yy = 12;
  const ww = 100;
  const hh = 25;

  push();

  const hovered =
    mouseX >= xx &&
    mouseX <= xx + ww &&
    mouseY >= yy &&
    mouseY <= yy + hh;

  stroke(...GOLD, hovered ? 220 : 100);
  strokeWeight(1);

  fill(
    hovered ? 65 : 25,
    hovered ? 42 : 23,
    hovered ? 32 : 25
  );

  rect(xx, yy, ww, hh, 4);

  noStroke();
  fill(...GOLD);

  label(
    "REINICIAR",
    xx + ww / 2,
    yy + hh / 2,
    ww - 8,
    10
  );

  pop();
}

// Janela de confirmação

function v3DrawResetConfirm() {
  push();

  noStroke();
  fill(0, 0, 0, 205);
  rect(0, 0, width, height);

  const ww = Math.min(400, width - 30);
  const hh = 190;

  const xx = width / 2 - ww / 2;
  const yy = height / 2 - hh / 2;

  fill(29, 22, 25);
  stroke(...GOLD);
  strokeWeight(2);
  rect(xx, yy, ww, hh, 8);

  noStroke();
  fill(...GOLD);

  label(
    "REINICIAR O RITUAL?",
    width / 2,
    yy + 35,
    ww - 30,
    22
  );

  fill(220, 200, 180);

  linesText(
    "Todas as magias descobertas e pistas serão perdidas.",
    width / 2,
    yy + 85,
    ww - 50,
    13,
    20,
    3
  );

  const bw = (ww - 50) / 2;

  button(
    xx + 20,
    yy + 135,
    bw,
    35,
    "CANCELAR",
    "v3cancel"
  );

  button(
    xx + 30 + bw,
    yy + 135,
    bw,
    35,
    "CONFIRMAR",
    "v3reset"
  );

  pop();
}

// Tela final dos dez selos

function v3DrawVictory() {
  push();

  noStroke();
  fill(5, 2, 12, 215);
  rect(0, 0, width, height);

  const ww = Math.min(530, width - 30);
  const hh = 365;

  const xx = width / 2 - ww / 2;
  const yy = height / 2 - hh / 2;

  fill(24, 12, 30);
  stroke(...PINK, 210);
  strokeWeight(2);
  rect(xx, yy, ww, hh, 8);

  noFill();
  stroke(...GOLD, 110);
  strokeWeight(1);
  rect(xx + 8, yy + 8, ww - 16, hh - 16, 5);

  noStroke();
  fill(...GOLD);

  label(
    "RITUAL COMPLETO",
    width / 2,
    yy + 40,
    ww - 35,
    29
  );

  fill(230, 180, 220);

  label(
    "OS DEZ SELOS FORAM DOMINADOS",
    width / 2,
    yy + 73,
    ww - 35,
    13
  );

  push();

  translate(width / 2, yy + 168);

  glow(0, 0, 100, PINK, 1.5);

  ring(0, 0, 150, PINK, 200, 2);
  ring(0, 0, 136, GOLD, 120, 1);

  rotate(tick * 0.006);

  stroke(...PINK, 220);
  strokeWeight(2);
  emblem(9, 52);

  pop();

  for (let i = 0; i < 10; i++) {
    const xx2 =
      width / 2 +
      (i - 4.5) * (ww - 80) / 10;

    const yy2 = yy + 263;

    glow(
      xx2, yy2, 10,
      SPELLS[i].color, 0.5
    );

    noStroke();
    fill(...SPELLS[i].color);
    circle(xx2, yy2, 8);
  }

  fill(225, 195, 220);

  label(
    "10 / 10 MAGIAS DESCOBERTAS",
    width / 2,
    yy + 287,
    ww - 35,
    14
  );

  button(
    xx + 40,
    yy + 312,
    ww - 80,
    32,
    "CONTINUAR EXPLORANDO",
    "v3continue"
  );

  pop();
}

// Interação adicional

mousePressed = function() {
  const victoryActive =
    found[9] &&
    chaosCorruption >= 1 &&
    !v3VictoryClosed;

  if (v3ResetConfirm || victoryActive) {
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];

      if (
        mouseX < b.x ||
        mouseX > b.x + b.w ||
        mouseY < b.y ||
        mouseY > b.y + b.h
      ) {
        continue;
      }

      if (b.action === "v3cancel") {
        v3ResetConfirm = false;
        return false;
      }

      if (b.action === "v3reset") {
        v3ResetRitual();
        return false;
      }

      if (b.action === "v3continue") {
        v3VictoryClosed = true;
        return false;
      }
    }

    return false;
  }

  if (
    mouseX >= 12 &&
    mouseX <= 112 &&
    mouseY >= 12 &&
    mouseY <= 37
  ) {
    if (!isBusy()) {
      v3ResetConfirm = true;
    }

    return false;
  }

  return v3OriginalMouse();
};

// Loop principal ampliado

draw = function() {
  v3OriginalDraw();

  v3DrawAmbient();
  v3ResetButton();

  if (v3ResetConfirm) {
    buttons = [];
    v3DrawResetConfirm();
  } else if (
    found[9] &&
    chaosCorruption >= 1 &&
    !v3VictoryClosed
  ) {
    buttons = [];
    v3DrawVictory();
  }
};
// =====================================================
// OS DEZ SELOS ARCANOS
// PARTE 3 — EXPANSÃO VISUAL
// =====================================================

let artWall = null;
let artWallWidth = 0;
let artWallHeight = 0;
let artCracks = [];
let artDust = [];
let artBookTexture = null;

const artBaseCircle = drawArcaneCircle;
const artBaseRunes = drawRunes;
const artBaseBook = drawGrimoire;
const artBaseMagic = drawMagicEffect;
const artBaseDraw = draw;

// =====================================================
// UTILIDADES VISUAIS
// =====================================================

function artNoise(a, b) {
  const n = Math.sin(a * 127.1 + b * 311.7)
    * 43758.5453;

  return n - Math.floor(n);
}

function artPalette() {
  return mixColor(
    [224, 183, 105],
    [255, 35, 135],
    chaosCorruption
  );
}

function artLight(x, y, radius, rgb, strength) {
  push();
  noStroke();

  for (let i = 18; i >= 1; i--) {
    const k = i / 18;

    fill(
      rgb[0],
      rgb[1],
      rgb[2],
      strength * (1 - k) * 0.11
    );

    circle(x, y, radius * k * 2);
  }

  pop();
}

function artStar(x, y, radius, rgb, opacity) {
  push();
  translate(x, y);

  stroke(...rgb, opacity);
  strokeWeight(1);

  line(-radius, 0, radius, 0);
  line(0, -radius, 0, radius);

  stroke(...rgb, opacity * 0.4);

  line(
    -radius * 0.45,
    -radius * 0.45,
    radius * 0.45,
    radius * 0.45
  );

  line(
    radius * 0.45,
    -radius * 0.45,
    -radius * 0.45,
    radius * 0.45
  );

  pop();
}

function artPolygon(n, radius, angle = 0) {
  beginShape();

  for (let i = 0; i < n; i++) {
    const a = angle + i * TWO_PI / n;

    vertex(
      cos(a) * radius,
      sin(a) * radius
    );
  }

  endShape(CLOSE);
}

function artGlyph(index, size) {
  const s = size;

  switch (index % 8) {
    case 0:
      line(0, -s, 0, s);
      line(0, -s, s * 0.7, -s * 0.3);
      line(0, 0, s * 0.6, s * 0.5);
      break;

    case 1:
      line(0, -s, 0, s);
      line(0, -s, -s * 0.7, 0);
      line(-s * 0.7, 0, 0, s);
      line(0, -s, s * 0.7, 0);
      line(s * 0.7, 0, 0, s);
      break;

    case 2:
      line(-s * 0.7, -s, s * 0.7, s);
      line(s * 0.7, -s, -s * 0.7, s);
      line(0, -s, 0, s);
      break;

    case 3:
      line(-s * 0.7, s, 0, -s);
      line(0, -s, s * 0.7, s);
      line(-s * 0.45, s * 0.2, s * 0.45, s * 0.2);
      break;

    case 4:
      line(0, -s, 0, s);
      line(-s * 0.8, -s * 0.4, s * 0.8, -s * 0.4);
      line(-s * 0.5, s * 0.4, s * 0.5, s * 0.4);
      break;

    case 5:
      line(-s * 0.7, -s, -s * 0.7, s);
      line(s * 0.7, -s, s * 0.7, s);
      line(-s * 0.7, -s, s * 0.7, s);
      break;

    case 6:
      line(-s * 0.7, -s, s * 0.7, -s);
      line(s * 0.7, -s, -s * 0.7, s);
      line(-s * 0.7, s, s * 0.7, s);
      break;

    case 7:
      line(0, -s, 0, s);
      line(0, -s, -s * 0.7, -s * 0.2);
      line(0, -s, s * 0.7, -s * 0.2);
      line(0, s, -s * 0.7, s * 0.2);
      line(0, s, s * 0.7, s * 0.2);
      break;
  }
}

// =====================================================
// PAREDE DE PEDRA — TEXTURA PRÉ-RENDERIZADA
// =====================================================

function artBuildWall() {
  artWallWidth = Math.ceil(sceneW);
  artWallHeight = Math.ceil(height);

  if (artWall) {
    artWall.remove();
  }

  artWall = createGraphics(
    artWallWidth,
    artWallHeight
  );

  artWall.pixelDensity(1);
  artWall.background(9, 11, 16);

  const bw = 118;
  const bh = 76;

  for (let row = -1; row < height / bh + 1; row++) {
    for (
      let col = -1;
      col < sceneW / bw + 1;
      col++
    ) {
      const xx =
        col * bw + (row % 2) * bw / 2;

      const yy = row * bh;

      const tone =
        25 + artNoise(row, col) * 17;

      artWall.noStroke();
      artWall.fill(5, 7, 10);

      artWall.rect(
        xx + 1,
        yy + 1,
        bw - 2,
        bh - 2,
        5
      );

      artWall.fill(
        tone,
        tone + 2,
        tone + 7
      );

      artWall.rect(
        xx + 4,
        yy + 4,
        bw - 8,
        bh - 8,
        4
      );

      for (let j = 0; j < 14; j++) {
        artWall.fill(
          145,
          150,
          160,
          9 * (1 - j / 14)
        );

        artWall.rect(
          xx + 5,
          yy + 5 + j,
          bw - 10,
          1
        );
      }

      artWall.stroke(0, 0, 0, 130);
      artWall.strokeWeight(3);

      artWall.line(
        xx + 5,
        yy + bh - 6,
        xx + bw - 5,
        yy + bh - 6
      );

      artWall.line(
        xx + bw - 6,
        yy + 7,
        xx + bw - 6,
        yy + bh - 6
      );

      artWall.stroke(125, 130, 145, 35);
      artWall.strokeWeight(1);

      artWall.line(
        xx + 6,
        yy + 6,
        xx + bw - 7,
        yy + 6
      );

      artWall.line(
        xx + 6,
        yy + 6,
        xx + 6,
        yy + bh - 7
      );

      // Poros e irregularidades da pedra

      for (let i = 0; i < 105; i++) {
        const px = xx + random(8, bw - 8);
        const py = yy + random(8, bh - 8);

        artWall.noStroke();

        if (i % 3 === 0) {
          artWall.fill(160, 165, 175, random(5, 30));
        } else {
          artWall.fill(0, 0, 0, random(15, 65));
        }

        artWall.ellipse(
          px,
          py,
          random(1, 6),
          random(1, 3)
        );
      }

      // Fissuras individuais

      if (artNoise(row + 5, col + 9) > 0.48) {
        let px = xx + random(20, bw - 20);
        let py = yy + 5;

        for (let j = 0; j < 5; j++) {
          const nx = px + random(-12, 12);
          const ny = py + random(5, 12);

          artWall.stroke(0, 0, 0, 100);
          artWall.strokeWeight(1.4);
          artWall.line(px, py, nx, ny);

          artWall.stroke(100, 110, 120, 30);
          artWall.strokeWeight(0.7);
          artWall.line(px + 1, py, nx + 1, ny);

          px = nx;
          py = ny;
        }
      }
    }
  }

  // Desgaste e manchas de umidade

  artWall.noStroke();

  for (let i = 0; i < 140; i++) {
    artWall.fill(
      0,
      0,
      0,
      random(4, 18)
    );

    artWall.ellipse(
      random(sceneW),
      random(height),
      random(15, 120),
      random(10, 70)
    );
  }

  // Rachaduras sobrenaturais

  artCracks = [];

  for (let i = 0; i < 20; i++) {
    const points = [];

    let px = random(sceneW);
    let py = random(height);

    for (let j = 0; j < 8; j++) {
      points.push({ x: px, y: py });

      px += random(-28, 28);
      py += random(-30, 30);
    }

    artCracks.push(points);
  }
}

drawStoneWall = function() {
  if (
    !artWall ||
    artWallWidth !== Math.ceil(sceneW) ||
    artWallHeight !== Math.ceil(height)
  ) {
    artBuildWall();
  }

  push();

  image(artWall, 0, 0);

  // Iluminação central

  artLight(
    cx,
    cy,
    R * 2.1,
    mixColor(
      [65, 130, 160],
      [155, 20, 95],
      chaosCorruption
    ),
    34
  );

  // Iluminação durante as conjurações

  if (currentEffect >= 0) {
    const spell = SPELLS[currentEffect];

    if (spell) {
      artLight(
        cx,
        cy,
        R * 2.5,
        spell.color,
        25 + 15 * sin(tick * 0.07)
      );
    }
  }

  // Vinheta

  noStroke();

  for (let i = 0; i < 25; i++) {
    fill(0, 0, 0, 5);

    rect(0, i * 4, sceneW, 4);

    rect(
      0,
      height - i * 4 - 4,
      sceneW,
      4
    );

    rect(i * 3, 0, 3, height);

    rect(
      sceneW - i * 3 - 3,
      0,
      3,
      height
    );
  }

  // Corrupção permanente da parede

  if (chaosCorruption > 0) {
    for (let i = 0; i < artCracks.length; i++) {
      const points = artCracks[i];

      const intensity =
        chaosCorruption *
        (0.65 + 0.35 * sin(tick * 0.025 + i));

      noFill();

      for (let layer = 3; layer >= 0; layer--) {
        stroke(
          255,
          15,
          125,
          intensity * (layer === 0 ? 180 : 15)
        );

        strokeWeight(1 + layer * 3);

        beginShape();

        for (const p of points) {
          vertex(p.x, p.y);
        }

        endShape();
      }
    }
  }

  pop();
};

// =====================================================
// VELAS — CHAMAS, CERA E FUMAÇA
// =====================================================

function artCandle(x, y, scaleFactor, phase) {
  push();
  translate(x, y);
  scale(scaleFactor);

  const flameRGB = mixColor(
    [255, 142, 45],
    [255, 35, 155],
    chaosCorruption
  );

  const sway =
    sin(tick * 0.095 + phase) * 3;

  const flameHeight =
    31 + sin(tick * 0.13 + phase) * 4;

  artLight(
    0,
    -70,
    110,
    flameRGB,
    52
  );

  // Sombra projetada

  noStroke();
  fill(0, 0, 0, 85);
  ellipse(8, 4, 72, 16);

  // Suporte metálico

  fill(24, 20, 18);
  ellipse(0, 0, 46, 12);

  fill(93, 64, 35);
  ellipse(0, -3, 43, 9);

  fill(161, 119, 60);
  ellipse(0, -5, 34, 5);

  fill(47, 32, 21);
  rect(-7, -16, 14, 13, 3);

  fill(114, 77, 39);
  ellipse(0, -17, 30, 8);

  // Corpo de cera

  for (let i = 0; i < 22; i++) {
    const shade =
      135 + 92 * sin(i / 21 * PI);

    stroke(
      shade,
      shade * 0.91,
      shade * 0.72
    );

    strokeWeight(1.1);

    line(
      -11 + i,
      -58,
      -11 + i,
      -19
    );
  }

  noStroke();

  fill(240, 221, 178);
  ellipse(0, -58, 22, 8);

  fill(125, 91, 51);
  ellipse(0, -58, 12, 4);

  // Gotas de cera

  fill(229, 210, 170);

  rect(-9, -57, 5, 22, 3);
  rect(4, -57, 4, 15, 2);
  rect(-2, -56, 3, 9, 2);

  fill(247, 232, 197);
  ellipse(-6.5, -35, 5, 5);
  ellipse(6, -42, 4, 4);

  // Pavio

  stroke(29, 19, 15);
  strokeWeight(2);
  line(0, -58, 1, -65);

  noStroke();

  // Chama externa

  fill(...flameRGB, 60);

  beginShape();

  for (let i = 0; i <= 24; i++) {
    const a = i * TWO_PI / 24;
    const v = (1 - cos(a)) / 2;

    vertex(
      sin(a) * 10 * (1 - v * 0.75)
        + sway * v,
      -63 - v * flameHeight
    );
  }

  endShape(CLOSE);

  // Chama principal

  fill(...flameRGB, 220);

  beginShape();

  for (let i = 0; i <= 24; i++) {
    const a = i * TWO_PI / 24;
    const v = (1 - cos(a)) / 2;

    vertex(
      sin(a) * 6 * (1 - v * 0.7)
        + sway * v,
      -63 - v * flameHeight * 0.88
    );
  }

  endShape(CLOSE);

  // Núcleo branco

  fill(255, 240, 180, 245);

  ellipse(
    sway * 0.3,
    -71,
    6,
    17
  );

  fill(255, 255, 235, 230);
  ellipse(0, -67, 3, 8);

  // Fumaça

  for (let i = 0; i < 10; i++) {
    const life =
      ((tick * 0.014 + i / 10 + phase) % 1 + 1) % 1;

    const xx =
      sin(life * 7 + tick * 0.015 + phase)
      * life * 12;

    const yy = -95 - life * 60;

    fill(
      170,
      165,
      180,
      (1 - life) * 15
    );

    ellipse(
      xx,
      yy,
      3 + life * 15,
      5 + life * 9
    );
  }

  // Brasas

  for (let i = 0; i < 4; i++) {
    const life =
      (tick * 0.018 + i * 0.25) % 1;

    fill(
      ...flameRGB,
      (1 - life) * 180
    );

    circle(
      sin(life * 6 + phase) * 10,
      -90 - life * 45,
      2 * (1 - life)
    );
  }

  pop();
}

drawCandles = function() {
  const s = Math.max(
    0.65,
    Math.min(1.15, sceneW / 780)
  );

  artCandle(38, 165, s, 0);
  artCandle(sceneW - 38, 165, s, 1.7);

  artCandle(
    38,
    height - 135,
    s,
    3.2
  );

  artCandle(
    sceneW - 38,
    height - 135,
    s,
    4.8
  );
};

// =====================================================
// CÍRCULO ARCANO — GEOMETRIA ANIMADA
// =====================================================

drawArcaneCircle = function() {
  const rgb = artPalette();

  push();
  translate(cx, cy);

  artLight(
    0,
    0,
    R * 1.5,
    rgb,
    20
  );

  // Disco central de pedra

  noStroke();

  for (let i = 12; i >= 0; i--) {
    const d =
      R * 2.52 - i * R * 0.025;

    fill(
      8 + i * 0.8,
      12 + i * 0.8,
      19 + i
    );

    circle(0, 0, d);
  }

  // Borda metálica

  for (let i = 0; i < 6; i++) {
    ring(
      0,
      0,
      R * 2.51 - i * 2,
      rgb,
      35 + i * 12,
      1.4
    );
  }

  // Sulcos radiais

  for (let i = 0; i < 96; i++) {
    const a = i * TWO_PI / 96;

    push();
    rotate(a);

    stroke(
      ...rgb,
      i % 4 === 0 ? 150 : 55
    );

    strokeWeight(i % 4 === 0 ? 1.5 : 0.7);

    line(
      0,
      -R * 1.24,
      0,
      -R * (i % 4 === 0 ? 1.17 : 1.21)
    );

    pop();
  }

  pop();

  // Preserva toda a geometria original

  artBaseCircle();

  push();
  translate(cx, cy);

  // Anel externo de inscrições

  for (let i = 0; i < 32; i++) {
    const a =
      i * TWO_PI / 32 + tick * 0.001;

    push();
    rotate(a);
    translate(0, -R * 1.145);

    stroke(
      ...rgb,
      110 + 40 * sin(tick * 0.02 + i)
    );

    strokeWeight(1);
    noFill();

    artGlyph(i, R * 0.025);

    pop();
  }

  // Geometria interna rotativa

  push();
  rotate(tick * 0.002);

  noFill();
  stroke(...rgb, 50);
  strokeWeight(0.8);

  artPolygon(6, R * 0.69, -HALF_PI);
  artPolygon(6, R * 0.69, HALF_PI);

  pop();

  push();
  rotate(-tick * 0.0014);

  stroke(...rgb, 55);
  strokeWeight(0.8);
  noFill();

  artPolygon(4, R * 0.58, PI / 4);
  artPolygon(4, R * 0.58, 0);

  pop();

  // Órbitas de energia

  for (let orbit = 0; orbit < 3; orbit++) {
    const radius = R * (0.34 + orbit * 0.2);

    ring(
      0,
      0,
      radius * 2,
      rgb,
      35,
      0.8
    );

    for (let i = 0; i < 3; i++) {
      const a =
        tick * (0.008 + orbit * 0.002)
        * (orbit % 2 === 0 ? 1 : -1)
        + i * TWO_PI / 3;

      const px = cos(a) * radius;
      const py = sin(a) * radius;

      for (let j = 1; j <= 8; j++) {
        const tail = a - j * 0.025;

        noStroke();

        fill(
          ...rgb,
          80 * (1 - j / 9)
        );

        circle(
          cos(tail) * radius,
          sin(tail) * radius,
          3 * (1 - j / 10)
        );
      }

      artLight(px, py, 12, rgb, 35);

      noStroke();
      fill(255, 245, 220, 210);
      circle(px, py, 3);
    }
  }

  // Centro do selo

  ring(0, 0, R * 0.32, rgb, 100, 1);
  ring(0, 0, R * 0.36, rgb, 65, 1);

  for (let i = 0; i < 8; i++) {
    push();
    rotate(i * TWO_PI / 8);

    stroke(...rgb, 100);

    line(
      0,
      -R * 0.18,
      0,
      -R * 0.22
    );

    pop();
  }

  pop();
};

// =====================================================
// RUNAS — PEDRAS ENTALHADAS
// =====================================================

drawRunes = function() {
  const rgb = artPalette();

  for (let i = 0; i < runes.length; i++) {
    const rune = runes[i];

    const active = sequence.includes(i + 1);

    const hovered =
      dist(
        mouseX,
        mouseY,
        rune.x,
        rune.y
      ) < 27;

    const rr = Math.max(
      17,
      Math.min(26, R * 0.125)
    );

    const energy = active || hovered;

    push();
    translate(rune.x, rune.y);

    if (energy) {
      artLight(
        0,
        0,
        rr * 2.5,
        rgb,
        55
      );
    }

    // Sombra da pedra

    noStroke();
    fill(0, 0, 0, 160);
    ellipse(3, 5, rr * 2.3, rr * 2.3);

    // Corpo facetado

    fill(18, 21, 29);
    stroke(5, 6, 10);
    strokeWeight(3);

    artPolygon(8, rr * 1.1, PI / 8);

    fill(55, 57, 65);
    stroke(
      ...rgb,
      energy ? 230 : 105
    );

    strokeWeight(1.5);
    artPolygon(8, rr, PI / 8);

    fill(23, 27, 37);
    stroke(115, 120, 135, 85);

    artPolygon(8, rr * 0.78, PI / 8);

    // Marcas de desgaste

    for (let j = 0; j < 12; j++) {
      const a =
        artNoise(i, j) * TWO_PI;

      const d =
        rr * (0.75 + artNoise(j, i) * 0.18);

      stroke(170, 175, 185, 55);

      point(
        cos(a) * d,
        sin(a) * d
      );
    }

    // Símbolo individual entalhado

    push();
    translate(0, -rr * 0.18);

    noFill();

    stroke(0, 0, 0, 190);
    strokeWeight(3.5);

    artGlyph(i, rr * 0.34);

    stroke(
      ...rgb,
      energy ? 255 : 150
    );

    strokeWeight(1.5);
    artGlyph(i, rr * 0.34);

    pop();

    // Numeração preservada

    noStroke();

    fill(
      energy ? 255 : 195,
      energy ? 240 : 175,
      energy ? 210 : 140
    );

    textAlign(CENTER, CENTER);
    textSize(rr * 0.48);
    textStyle(BOLD);

    text(i + 1, 0, rr * 0.48);

    if (energy) {
      ring(
        0,
        0,
        rr * 2.55,
        rgb,
        110 + 50 * sin(tick * 0.08),
        1
      );
    }

    pop();
  }
};

// =====================================================
// GRIMÓRIO — COURO, METAL E PERGAMINHO
// =====================================================

function artBuildBook() {
  if (artBookTexture) {
    artBookTexture.remove();
  }

  artBookTexture = createGraphics(
    Math.ceil(bookW),
    Math.ceil(height)
  );

  artBookTexture.pixelDensity(1);
  artBookTexture.clear();
  artBookTexture.noStroke();

  for (let i = 0; i < 4500; i++) {
    const xx = random(bookW);
    const yy = random(height);

    if (i % 2 === 0) {
      artBookTexture.fill(
        0,
        0,
        0,
        random(5, 35)
      );
    } else {
      artBookTexture.fill(
        190,
        145,
        85,
        random(4, 18)
      );
    }

    artBookTexture.ellipse(
      xx,
      yy,
      random(1, 4),
      random(1, 3)
    );
  }
}

function artBookCorner(x, y, sx, sy) {
  push();

  translate(x, y);
  scale(sx, sy);

  fill(65, 42, 23);
  stroke(183, 135, 65);
  strokeWeight(1.5);

  beginShape();

  vertex(0, 0);
  vertex(35, 0);
  vertex(25, 8);
  vertex(13, 13);
  vertex(8, 25);
  vertex(0, 35);

  endShape(CLOSE);

  noFill();
  stroke(225, 180, 100, 180);

  arc(0, 0, 42, 42, 0, HALF_PI);

  fill(204, 156, 80);
  noStroke();

  circle(6, 6, 4);
  circle(23, 4, 3);
  circle(4, 23, 3);

  pop();
}

drawGrimoire = function() {
  artBaseBook();

  if (
    !artBookTexture ||
    artBookTexture.width !== Math.ceil(bookW) ||
    artBookTexture.height !== Math.ceil(height)
  ) {
    artBuildBook();
  }

  push();

  image(artBookTexture, sceneW, 0);

  // Lombada do livro

  noStroke();

  for (let i = 0; i < 12; i++) {
    fill(
      25 + i * 2,
      13 + i,
      10 + i
    );

    rect(sceneW + i, 0, 1, height);
  }

  // Costuras

  for (let yy = 30; yy < height - 20; yy += 18) {
    stroke(155, 111, 58, 130);
    strokeWeight(1);

    line(
      sceneW + 8,
      yy,
      sceneW + 12,
      yy + 5
    );
  }

  // Moldura de metal envelhecido

  noFill();

  stroke(86, 54, 28, 180);
  strokeWeight(4);

  rect(
    sceneW + 16,
    10,
    bookW - 26,
    height - 20,
    6
  );

  stroke(198, 150, 80, 160);
  strokeWeight(1);

  rect(
    sceneW + 18,
    12,
    bookW - 30,
    height - 24,
    5
  );

  artBookCorner(
    sceneW + 16,
    10,
    1,
    1
  );

  artBookCorner(
    width - 10,
    10,
    -1,
    1
  );

  artBookCorner(
    sceneW + 16,
    height - 10,
    1,
    -1
  );

  artBookCorner(
    width - 10,
    height - 10,
    -1,
    -1
  );

  pop();
};

// =====================================================
// EFEITOS MÁGICOS — EXPANSÃO INDIVIDUAL
// =====================================================

function artEffectIgnis(t, rgb) {
  for (let i = 0; i < 30; i++) {
    const phase = (t * 0.018 + i / 30) % 1;

    const a =
      i * 2.399 + phase * 1.5;

    const rr =
      R * (0.15 + phase * 0.85);

    const px = cos(a) * rr;

    const py =
      sin(a) * rr * 0.65
      - phase * R * 0.55;

    noStroke();

    fill(
      255,
      60 + 150 * (1 - phase),
      25,
      180 * (1 - phase)
    );

    ellipse(
      px,
      py,
      8 * (1 - phase) + 2,
      22 * (1 - phase) + 3
    );

    fill(
      255,
      230,
      140,
      150 * (1 - phase)
    );

    ellipse(px, py, 3, 8);
  }
}

function artEffectAegis(t, rgb) {
  for (let layer = 0; layer < 3; layer++) {
    push();

    rotate(
      t * 0.007 *
      (layer % 2 === 0 ? 1 : -1)
    );

    const rr = R * (0.65 + layer * 0.14);

    fill(...rgb, 8);
    stroke(...rgb, 100 - layer * 20);
    strokeWeight(1.5);

    artPolygon(6, rr);

    for (let i = 0; i < 6; i++) {
      push();
      rotate(i * TWO_PI / 6);

      artLight(
        rr,
        0,
        12,
        rgb,
        30
      );

      pop();
    }

    pop();
  }

  // Malha hexagonal do escudo

  for (let row = -2; row <= 2; row++) {
    for (let col = -2; col <= 2; col++) {
      const xx =
        col * R * 0.22
        + (row % 2) * R * 0.11;

      const yy = row * R * 0.19;

      if (Math.hypot(xx, yy) > R * 0.65) {
        continue;
      }

      push();
      translate(xx, yy);

      noFill();

      stroke(
        ...rgb,
        40 + 45 * sin(t * 0.07 + row + col)
      );

      artPolygon(6, R * 0.115);

      pop();
    }
  }
}

function artEffectUmbra(t, rgb) {
  for (let i = 0; i < 14; i++) {
    const a =
      i * TWO_PI / 14 + t * 0.006;

    push();
    rotate(a);

    noFill();

    stroke(
      ...rgb,
      80
    );

    strokeWeight(2);

    beginShape();

    for (let j = 0; j <= 20; j++) {
      const k = j / 20;

      vertex(
        k * R,
        sin(k * 9 + t * 0.04 + i)
        * k * 18
      );
    }

    endShape();

    pop();
  }

  noStroke();
  fill(5, 2, 12, 220);
  ellipse(0, 0, R * 0.8, R * 0.32);

  fill(...rgb, 200);
  ellipse(0, 0, R * 0.24, R * 0.24);

  fill(0, 0, 0);
  ellipse(0, 0, R * 0.045, R * 0.21);
}

function artEffectFulmen(t, rgb) {
  for (let i = 0; i < 8; i++) {
    const a = i * TWO_PI / 8;

    push();
    rotate(a);

    for (let layer = 2; layer >= 0; layer--) {
      noFill();

      stroke(
        ...rgb,
        layer === 0 ? 240 : 25
      );

      strokeWeight(
        layer === 0 ? 1.5 : layer * 4
      );

      beginShape();

      for (let j = 0; j <= 9; j++) {
        const xx = j * R / 9;

        const yy =
          j === 0 || j === 9
            ? 0
            : (
              artNoise(
                i * 20 + j,
                Math.floor(t / 3)
              ) - 0.5
            ) * 35;

        vertex(xx, yy);
      }

      endShape();
    }

    pop();
  }

  artLight(
    0,
    0,
    R * 0.4,
    rgb,
    55
  );
}

function artEffectVortex(t, rgb) {
  for (let arm = 0; arm < 5; arm++) {
    noFill();

    stroke(
      ...rgb,
      140
    );

    strokeWeight(2);

    beginShape();

    for (let i = 0; i < 85; i++) {
      const k = i / 85;

      const a =
        k * TWO_PI * 1.8
        + arm * TWO_PI / 5
        - t * 0.025;

      const rr = k * R;

      vertex(
        cos(a) * rr,
        sin(a) * rr
      );
    }

    endShape();
  }

  noStroke();

  for (let i = 8; i >= 1; i--) {
    fill(10, 3, 20, 28);
    circle(0, 0, R * i * 0.055);
  }

  ring(
    0,
    0,
    R * 0.45,
    rgb,
    170,
    2
  );
}

function artEffectVita(t, rgb) {
  for (let i = 0; i < 8; i++) {
    push();
    rotate(i * TWO_PI / 8);

    stroke(65, 195, 105, 200);
    strokeWeight(2);
    noFill();

    beginShape();

    for (let j = 0; j <= 30; j++) {
      const k = j / 30;

      vertex(
        sin(k * 7 + t * 0.025) * 12 * k,
        -k * R
      );
    }

    endShape();

    for (let j = 1; j <= 5; j++) {
      const k = j / 6;

      const xx =
        sin(k * 7 + t * 0.025) * 12 * k;

      const yy = -k * R;

      push();
      translate(xx, yy);

      rotate(
        j % 2 === 0
          ? PI / 3
          : -PI / 3
      );

      noStroke();

      fill(85, 215, 125, 180);
      ellipse(0, -8, 8, 21);

      stroke(170, 255, 180, 150);
      line(0, 0, 0, -16);

      pop();
    }

    // Flores luminosas

    translate(0, -R);

    noStroke();

    for (let petal = 0; petal < 5; petal++) {
      push();
      rotate(petal * TWO_PI / 5);

      fill(180, 255, 190, 170);
      ellipse(0, -7, 8, 13);

      pop();
    }

    fill(255, 230, 125);
    circle(0, 0, 6);

    pop();
  }
}

function artEffectFrost(t, rgb) {
  for (let i = 0; i < 8; i++) {
    push();

    rotate(
      i * TWO_PI / 8 + t * 0.002
    );

    translate(0, -R * 0.65);

    stroke(...rgb, 190);
    strokeWeight(1.6);

    const size =
      R * (0.18 + 0.025 * sin(t * 0.05 + i));

    for (let j = 0; j < 6; j++) {
      push();
      rotate(j * TWO_PI / 6);

      line(0, 0, 0, -size);

      line(
        0,
        -size * 0.55,
        -size * 0.25,
        -size * 0.8
      );

      line(
        0,
        -size * 0.55,
        size * 0.25,
        -size * 0.8
      );

      pop();
    }

    artLight(
      0,
      0,
      size,
      rgb,
      25
    );

    pop();
  }
}

function artEffectArcanum(t, rgb) {
  for (let i = 0; i < 4; i++) {
    push();

    rotate(
      t * 0.008 *
      (i % 2 === 0 ? 1 : -1)
      + i * PI / 4
    );

    const rr =
      R * (0.35 + i * 0.18);

    noFill();

    stroke(...rgb, 140 - i * 15);
    strokeWeight(1.5);

    artPolygon(4, rr);
    artPolygon(4, rr, PI / 4);

    pop();
  }

  for (let i = 0; i < 8; i++) {
    const a = i * TWO_PI / 8;

    const rr =
      R * (1 - (t * 0.012 + i / 8) % 1);

    artStar(
      cos(a) * rr,
      sin(a) * rr,
      7,
      rgb,
      220
    );
  }
}

function artEffectEclipse(t, rgb) {
  const rr = R * 0.48;

  artLight(
    0,
    0,
    rr * 2,
    rgb,
    55
  );

  noStroke();

  fill(255, 100, 160, 190);
  circle(0, 0, rr * 2.15);

  fill(7, 3, 15);
  circle(0, 0, rr * 2);

  for (let i = 0; i < 48; i++) {
    const a = i * TWO_PI / 48;

    const raylength =
      rr * (
        0.2 + 0.25 *
        Math.abs(sin(i * 2.7 + t * 0.04))
      );

    stroke(
      ...rgb,
      80 + 80 * sin(i + t * 0.03)
    );

    strokeWeight(1.5);

    line(
      cos(a) * rr,
      sin(a) * rr,
      cos(a) * (rr + length),
      sin(a) * (rr + length)
    );
  }
}

function artEffectChaos(t, rgb) {
  for (let i = 0; i < 6; i++) {
    push();

    rotate(
      t * 0.012 *
      (i % 2 === 0 ? 1 : -1)
      + i
    );

    noFill();

    stroke(
      255,
      25 + i * 8,
      125 + i * 12,
      130 - i * 12
    );

    strokeWeight(1.5);

    beginShape();

    for (let j = 0; j < 90; j++) {
      const a = j * TWO_PI / 90;

      const rr =
        R * (0.25 + i * 0.13)
        + sin(a * 7 + t * 0.08 + i) * 13
        + sin(a * 11 - t * 0.04) * 7;

      vertex(
        cos(a) * rr,
        sin(a) * rr
      );
    }

    endShape(CLOSE);

    pop();
  }

  for (let i = 0; i < 24; i++) {
    const life =
      (t * 0.012 + i / 24) % 1;

    const a =
      i * 2.399 + life * 3;

    const rr = life * R * 1.25;

    push();

    translate(
      cos(a) * rr,
      sin(a) * rr
    );

    rotate(a + t * 0.03);

    fill(
      255,
      40,
      140,
      170 * (1 - life)
    );

    noStroke();

    artPolygon(
      3,
      3 + 8 * (1 - life)
    );

    pop();
  }

  artLight(
    0,
    0,
    R * 0.65,
    rgb,
    70
  );

  noStroke();
  fill(5, 0, 12);
  circle(0, 0, R * 0.25);
}

// =====================================================
// INTEGRAÇÃO COM OS EFEITOS ORIGINAIS
// =====================================================

drawMagicEffect = function() {
  artBaseMagic();

  if (
    currentEffect < 0 ||
    currentEffect >= SPELLS.length
  ) {
    return;
  }

  const rgb = SPELLS[currentEffect].color;
  const t = effectAge;

  push();
  translate(cx, cy);

  switch (currentEffect) {
    case 0:
      artEffectIgnis(t, rgb);
      break;

    case 1:
      artEffectAegis(t, rgb);
      break;

    case 2:
      artEffectUmbra(t, rgb);
      break;

    case 3:
      artEffectFulmen(t, rgb);
      break;

    case 4:
      artEffectVortex(t, rgb);
      break;

    case 5:
      artEffectVita(t, rgb);
      break;

    case 6:
      artEffectFrost(t, rgb);
      break;

    case 7:
      artEffectArcanum(t, rgb);
      break;

    case 8:
      artEffectEclipse(t, rgb);
      break;

    case 9:
      artEffectChaos(t, rgb);
      break;
  }

  pop();
};

// =====================================================
// PREPARAÇÃO VISUAL DA CONJURAÇÃO
// =====================================================

function artDrawChanneling() {
  if (!casting) return;

  const rgb = artPalette();

  push();
  translate(cx, cy);

  for (let i = 0; i < 3; i++) {
    const rr =
      R * (0.3 + i * 0.25);

    push();

    rotate(
      tick * 0.018 *
      (i % 2 === 0 ? 1 : -1)
    );

    noFill();
    stroke(...rgb, 130);
    strokeWeight(2);

    for (let j = 0; j < 4; j++) {
      const a = j * HALF_PI;

      arc(
        0,
        0,
        rr * 2,
        rr * 2,
        a,
        a + PI / 3
      );
    }

    pop();
  }

  for (let i = 0; i < 18; i++) {
    const life =
      (tick * 0.018 + i / 18) % 1;

    const a =
      i * 2.399 + life * 2;

    const rr = R * (1 - life);

    artStar(
      cos(a) * rr,
      sin(a) * rr,
      3 + life * 3,
      rgb,
      life * 220
    );
  }

  artLight(
    0,
    0,
    R * 0.3,
    rgb,
    45
  );

  pop();
}

// =====================================================
// POEIRA E ATMOSFERA DA MASMORRA
// =====================================================

function artDrawDust() {
  if (!artDust.length) {
    for (let i = 0; i < 65; i++) {
      artDust.push({
        x: random(),
        y: random(),
        speed: random(0.0001, 0.0005),
        phase: random(TWO_PI),
        size: random(0.7, 2.5)
      });
    }
  }

  const rgb = artPalette();

  push();
  noStroke();

  for (const p of artDust) {
    p.y -= p.speed;

    if (p.y < 0) {
      p.y = 1;
      p.x = random();
    }

    const xx =
      p.x * sceneW
      + sin(tick * 0.01 + p.phase) * 15;

    const yy = p.y * height;

    const opacity =
      25 + 30 *
      (0.5 + 0.5 * sin(tick * 0.03 + p.phase));

    fill(...rgb, opacity);
    circle(xx, yy, p.size);
  }

  pop();
}

// =====================================================
// LOOP PRINCIPAL — INTEGRAÇÃO FINAL
// =====================================================

draw = function() {
  artBaseDraw();

  if (
    typeof v3ResetConfirm !== "undefined" &&
    v3ResetConfirm
  ) {
    return;
  }

  if (
    found[9] &&
    chaosCorruption >= 1 &&
    typeof v3VictoryClosed !== "undefined" &&
    !v3VictoryClosed
  ) {
    return;
  }

  artDrawDust();
  artDrawChanneling();
};

// =====================================================
// VERSÃO 3 — CORREÇÃO DE POSICIONAMENTO E ECLIPSE
// =====================================================

// Reposicionamento das marcas dos selos na parede

wallPosition = function(i) {
  const sideMargin = Math.max(
    34,
    Math.min(65, sceneW * 0.075)
  );

  const upperLimit = 205;
  const lowerLimit = height - 245;

  const availableHeight =
    Math.max(60, lowerLimit - upperLimit);

  const positions = [
    [sideMargin, upperLimit],

    [sceneW - sideMargin, upperLimit],

    [sideMargin,
      upperLimit + availableHeight / 3],

    [sceneW - sideMargin,
      upperLimit + availableHeight / 3],

    [sideMargin,
      upperLimit + availableHeight * 2 / 3],

    [sceneW - sideMargin,
      upperLimit + availableHeight * 2 / 3],

    [sideMargin, lowerLimit],

    [sceneW - sideMargin, lowerLimit],

    [sceneW * 0.25, 108],

    [sceneW * 0.75, 108]
  ];

  return {
    x: positions[i][0],
    y: positions[i][1]
  };
};

// Efeito Eclipse corrigido

artEffectEclipse = function(t, rgb) {
  const rr = R * 0.48;

  artLight(
    0,
    0,
    rr * 2,
    rgb,
    55
  );

  noStroke();

  fill(255, 100, 160, 190);
  circle(0, 0, rr * 2.15);

  fill(7, 3, 15);
  circle(0, 0, rr * 2);

  for (let i = 0; i < 48; i++) {
    const a = i * TWO_PI / 48;

    const rayLength =
      rr * (
        0.2 + 0.25 *
        Math.abs(sin(i * 2.7 + t * 0.04))
      );

    stroke(
      ...rgb,
      80 + 80 * sin(i + t * 0.03)
    );

    strokeWeight(1.5);

    line(
      cos(a) * rr,
      sin(a) * rr,
      cos(a) * (rr + rayLength),
      sin(a) * (rr + rayLength)
    );
  }
};