function setup(){
    createCanvas(800, 600);
    bullets = []
    enemies = []
    play = false
    hover = false
    hoverTry = false
    counter = 0
    dead = false
    enemySpeed = 2
    bulletSpeed = 10
}

function draw(){
    if(!play){
        if  (200 < mouseX && mouseX < 600 &&
        200 < mouseY && mouseY < 400) {
            hover = true;
        } else {hover = false;}

        background("lime")
        translate(400,300)
        push()
        fill("magenta")
        textFont("Roboto Mono")

        textSize(150)
        text("Rounds",-220,-140)
        pop()
        push()

        if(hover){
            fill("white")
            quad(-200,-100,200,-100,200,100,-200,100)
            fill("red")
            textAlign(CENTER,CENTER)
            textSize(150)
            text("play",0,-10)

        } else {
            fill("gold")
            quad(-200,-100,200,-100,200,100,-200,100)
            fill("red")
            textAlign(CENTER,CENTER)
            textSize(150)
            text("play",0,-10)
        }

        pop()

        if(hover && mouseButton.left){ play = true }

    }

    if(play && dead){
        if  (300 < mouseX && mouseX < 500 &&
        450 < mouseY && mouseY < 500) {
            hoverTry = true;
        } else { hoverTry = false; }
        background("black")
        push()
        fill("gold")
        quad(200,200,600,200,600,400,200,400)
        if(hoverTry){fill("white")}
        quad(300,450,500,450,500,500,300,500)
        fill("red")
        textSize(100)
        text("kills: " + counter.toString(),230,340)
        textSize(30)
        text("try again?",335,485)

        if(hoverTry && mouseButton.left){ 
            dead = false
            play = false
            counter = 0
        }

    }

    if(play && !dead){
        background(color('lime'));
        translate(400,300);

        //line(0,0,mouseX-400,mouseY-300)

        dir = createVector(mouseX-400, mouseY-300);

        player(dir);

        if (Object.keys(bullets).length > 0) {
            for (i=0; i<Object.keys(bullets).length;i++){
                bullets[i].shoot()
                if(bullets[i].r>500){
                    bullets.splice(i, 1)
                    i--

                }
            }
        }   //cria as balas a cada clique


        if (random() < 0.05){
            if (random()<0.05){
                enemies.push(new Enemy(strafe = true))
            } else{
                enemies.push(new Enemy(strafe = false))
            }
        }   //cria inimigos


        if (Object.keys(enemies).length > 0) {
            for (i=0; i<Object.keys(enemies).length; i++){
                enemies[i].move()
                morreu = false

                if (Object.keys(bullets).length > 0) {
                    for (j=0; j<Object.keys(bullets).length;j++){
                        distancia = sqrt((enemies[i].x()-bullets[j].x())**2 +(enemies[i].y()-bullets[j].y())**2)

                        if (distancia < 17.5){
                            enemies.splice(i,1)
                            bullets.splice(j,1)
                            i--
                            morreu=true
                            counter++
                            break
                        }
                    }
                }

                if(!morreu){
                    if (enemies[i].r < 8){
                        enemies = []
                        bullets = []
                        enemySpeed = 2
                        bulletSpeed = 10
                        dead = true
                        break
                        
                    }
                }
            }
        }   //move os inimigos e executa a logica de colisao

    }
    if (frameCount>600){
        enemySpeed+=0.001
        bulletSpeed+=0.00001
    }
    
}

function player(dir){
    push();
    fill(color('red'))
    rotate(createVector(1,0).angleBetween(dir))
    triangle(-8,-12,16,0,-8,12)
    pop()
}   //end player


function mousePressed(){
    if (mouseButton.left){
        bullets.push(new Bullet());
        if (counter>10){
            vect = createVector(mouseX-400,mouseY-300).heading()
            bullets.push(new Bullet(vect + PI/12));
            bullets.push(new Bullet(vect - PI/12));        
        }
        if(counter>30){
            vect = createVector(mouseX-400,mouseY-300).heading()
            bullets.push(new Bullet(vect + PI/6));
            bullets.push(new Bullet(vect - PI/6));
        }
    }
}    //cria um objeto Bullet a cada clique

class Enemy{
    constructor(strafe = false, r=500, angle= p5.Vector.fromAngle(random(TWO_PI))){
        this.r=r
        this.angle=angle.heading()
        this.strafe = strafe
        this.strafeSpeed = random(0.001,0.01)
        this.strafeDir = random([true, false])
        this.speed = enemySpeed
    }

    x(){
        return this.r*cos(this.angle)
    }

    y(){
        return this.r*sin(this.angle)
    }

    move(){
        push()
        fill("#5e0707")
        circle(this.x(),this.y(),30)
        pop()
        this.r-= this.speed
        if (this.strafe){
            if (this.strafeDir){
                this.angle += this.strafeSpeed
            } else {
                this.angle -= this.strafeSpeed
            }
        }
    }
}


class Bullet{
    constructor(angle = createVector(mouseX-400,mouseY-300).heading()){
        this.r = 32;
        this.angle = angle;
        this.speed = bulletSpeed

    }

    x(){
        return this.r*cos(this.angle)
    }

    y(){
        return this.r*sin(this.angle)
    }

    shoot(){
        push()
        fill("black")
        circle(this.x(), this.y(), 5)
        pop()
        this.r+= this.speed
    }
}