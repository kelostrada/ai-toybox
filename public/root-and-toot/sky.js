(function(G){
  'use strict';
  const {ctx,put,pop,dot,oval,line,shape,stroke,grad,rect,ball,clamp,spark,pulse,face,TAU}=G.brush;
  const {sin,cos,PI,max,min}=Math;
  function sun(b,t){
    const age=t-b.hit,w=pulse(age);
    put(b.x,b.y,1+.12*w);
    dot(0,0,132,ball(0,0,132,'#ffec5ca8','#ffe77d44','#fff7a600'));
    put(0,0,1,t*.13+w*.27);
    for(let i=0;i<16;i++){
      ctx().rotate(TAU/16);
      oval(0,-62,5,10+sin(2*t+i)*3,'#fff797');
    }
    pop();
    dot(0,0,48,ball(-10,-19,69,'#fff479','#ffd933','#ffae16'),'#fffca1',4);
    face(0,1,1.22,t,clamp(1-age),0,1,'#823627');
    if(b.count%2){
      line('M-42 -6 H41','#472342',5);
      for(const d of [-1,1]){
        oval(d*19,-2,16,14,grad(0,-16,0,10,'#4e6880','#221331'),'#3a1c33',3);
        stroke('#80e7fa',3,d*19,-11,d*19-9,1);
      }
    }
    pop();
  }
  function cloud(b,t){
    const age=t-b.hit,w=pulse(age);
    put(b.x,b.y+sin(t*1.7)*5,1+w*.12,sin(t*1.1)*.025,1-w*.1);
    const shapeD='M-81 32 C-124 30 -126 -26 -80 -28 C-63 -66 -33 -59 -20 -53 C13 -94 56 -60 59 -36 C113 -48 125 22 80 28 Q26 46 -81 32Z';
    shape(shapeD,grad(0,-51,0,42,'#fffdf0','#fffefd','#e4faff','#acf1ff'),'#428fb8',3);
    line('M-103 -4 Q-96 -22 -74 -22 Q-65 -50 -38 -48 M-17 -46 Q6 -73 33 -51','#ffffff',8);
    face(-3,-8,1.59,t,clamp(1-age),1,0,'#2c4762','#ff8a87');
    for(let i=-1;i<=1;i++){
      const n=(t*.68+i*4+10)%1;
      put(i*39,48+n*18, .66+.14*cos(t*4+i));
      ctx().globalAlpha*=1-n*.8;
      drop(0,0,1);pop();
    }
    pop();
  }
  function drop(x,y,s,a=0){
    put(x,y,s,a);
    shape('M0 -19 Q-4 -11 -10 -4 A12 12 0 1 0 10 -4 Q4 -11 0 -19Z',ball(-3,4,17,'#98fcff','#28dafe','#1689ee','#196ccd'),'#e5ffff',2.4);
    oval(-4,1,2.4,4.7,'#fff',null,0,.5);dot(5,8,2,'#9bfeff');pop();
  }
  function mill(b,t){
    const a=t*.22+min(1,(t-b.hit)*.35)*TAU*1.5;
    put(b.x,b.y);
    shape('M-36 88 L-22 -13 H23 L37 88Z',grad(-28,0,30,0,'#ffdda0','#fff3c9','#f1b878'),'#ae7345',2);
    shape('M-34 -8 L0 -44 L34 -8Z','#ec5944','#bc4931',3);
    rect(-8,41,17,36,7,'#ab5c31');
    put(0,0,1,a);
    for(let j=0;j<4;j++){
      ctx().rotate(PI/2);line('M0 0 L0 -78','#965933',5);
      shape('M2 -74 H18 L13 -25 H2Z','#fff2c2','#ca7849',2);
      line('M2 -63 H15 M2 -51 H14 M2 -38 H13','#ef9f60',2);
    }
    dot(0,0,9,'#feae25','#b35d33',3);pop();pop();
  }
  function weather(l,t){
    for(const [i,b] of l.sky.entries()){
      put(b.x,b.y,b.s); [sun,cloud,mill][i]({...b,x:0,y:0},t);pop();
    }
  }
  G.sky={drop,weather};
})(globalThis.RT);
