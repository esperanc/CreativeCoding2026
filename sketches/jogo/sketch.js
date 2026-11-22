function setup(){
    createCanvas(800, 600);
    

    
}

function draw(){
    background(color('lime'));
    translate(400,300);
    rotate(mouseMoved());
    
    player();
}

function player(){
    push();
    fill(color('red'))
    triangle(-16,-24,32,0,-16,24)
    pop()
}

function bullet(){
    push();
    fill("black");
    circle(32,0,5);
    pop()
}



function mouseMoved(){
    return mouseX >= 400 ? Math.atan((mouseY - 300)/(mouseX - 400)) : PI + Math.atan((mouseY - 300)/(mouseX - 400))
    
} // direcao que o player aponta

function mouseClicked(){
    vector_size = sqrt((mouseX-400)**2 + (mouseY-300)**2)
    dir = crateVector((mouseX - 400)/vector_size, (mouseY - 300)/vector_size)
    return dir
    
}
