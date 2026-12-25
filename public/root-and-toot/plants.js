(function(G){
  'use strict';
  const {ctx,put,pop,oval,dot,shape,line,stroke,rect,grad,ball,clamp,pulse,spark,face,leaf,flower,TAU}=G.brush;
  const {sin,cos,min,max,exp,abs,PI}=Math;
  const dark='#722838';
  function tuft(i,t){
    if(i===1){
      for(let j=-2;j<=2;j++){
        put(0,0,1,.36*j+.06*sin(t+j));
        const h=123-15*abs(j);
        stroke('#307837',6,0,0,-5,-h*.5,0,-h);
        for(let k=1;k<=4;k++){
          for(const d of [-1,1])leaf(0,-k*h/5,51-4*k,d*.8,+(j<0),.66,true);
        }
        pop();
      }
    }else if(i===2){
      line('M-3 15 Q-39 -40 5 -72 C50 -108 79 -58 56 -52 Q37 -50 45 -68 M4 -9 C83 -85 96 -20 68 -14 Q56 -15 64 -26','#42692b',5);
      leaf(-4,-14,105,-.94,1,1.22);
      leaf(-7,-41,88,.13,2,1.26);
      leaf(12,-18,80,1.12,2,1.2);
      flower(34,-85,1.15,'#fffbee',5,t*.2);
    }else{
      const k=i===3;
      for(let j=-2;j<=2;j++){
        const a=j*.56+.1*sin(t*1.6+j);
        const h=120-23*abs(j)+11*sin(i+j);
        put(0,0,1,a);
        stroke(k?'#bd415a':'#468231',7,0,6,0,-36);
        leaf(0,-14,h,0,k?3:+(j%2===0),k?.98:1.04,!k);
        if(k) line('M0 5 Q-4 -46 0 -79 M-2 -42 L-16 -57 M-2 -54 L11 -67','#f55770',3.3);
        pop();
      }
    }
  }
  function radish(t,p,j){
    shape('M-4 -48 C-80 -69 -91 16 -45 39 Q-9 58 -3 73 Q31 48 53 24 C95 -29 34 -68 -4 -48Z',
      ball(-28,-28,103,'#ff8366','#ff3548','#cc123f','#872341'),dark,3.8);
    shape('M-47 35 Q-18 25 6 31 Q30 37 50 26 Q21 52 4 61 Q-6 69 -2 83 Q-14 72 -9 63 Q-32 49 -47 35',
      grad(0,28,8,66,'#fffad4','#fff2c6','#edb184'));
    line('M-54 -17 Q-49 -36 -30 -38','#ffc6a5',7);
    dot(-56,-6,3,'#ffbd91');
    line('M26 41 L36 37 M-30 41 L-17 44','#db906e',2.4);
    face(1,-5,1.36,t,p,j,1,'#50162b','#ffac75');
  }
  function carrot(t,p,j){
    shape('M-5 -44 C-52 -56 -64 -13 -39 31 Q-24 63 -7 99 Q2 116 11 97 C23 60 54 3 48 -20 Q42 -53 -5 -44Z',
      ball(-22,-19,115,'#ffdd55','#ff9717','#f4630e','#d84019'),'#9f391f',3.5);
    line('M-41 -17 Q-39 -31 -26 -33 M-32 26 L-28 35','#ffed95',5.5);
    line('M25 -21 L42 -23 M34 -13 L44 -13 M-40 15 L-25 18 M18 36 L32 33 M-20 62 L-5 63 M7 81 L14 79','#c64a16',3.2);
    line('M-38 20 L-28 22 M20 40 L30 37 M-17 66 L-9 67','#ffd763',2.7);
    face(1,2,1.24,t+.8,p,j,-1);
  }
  function pod(t,p,j,age,trick){
    put(1,24,1,.16);
    shape('M-14 -73 C-69 -52 -47 76 17 102 Q51 79 48 17 C47 -28 30 -69 -14 -73Z',
      grad(-40,0,35,0,'#4ab83c','#a0e44a','#56ac2d','#158057'),'#266339',3.5);
    shape('M-12 -63 C-63 -16 -22 76 18 89 Q68 -6 -12 -63','#236e42');
    for(let k=0;k<3;k++){
      const dt=age-k*.115;
      const hop=dt>0&&dt<.8?sin(dt*PI/.8)*sin(dt*PI/.8):0;
      put(-9+8*k+hop*(k%2?34:-40),-29+41*k-hop*23,1,-.16+hop*.55);
      dot(0,0,25,ball(-9,-12,34,'#eeff79','#aadd30','#60b52f','#278139'),'#32712d',2.4);
      line('M-15 -12 Q-12 -17 -7 -17','#fffbb0',3.7);
      face(1,1,.63,t+1.6+k*.36,hop||p,j+k,0,'#214431','#ff8a58');
      if(trick>0)flower(-12,-15,trick*.83,['#ff6c48','#f54f9f','#fffceb'][k],6,t*3);
      pop();
    }
    line('M-9 -68 Q-51 -23 -25 44','#defa60',4);
    line('M33 -22 Q60 55 18 96','#94de36',7);
    pop();
  }
  function beet(t,p,j){
    shape('M0 -43 C-46 -54 -74 -22 -59 17 Q-48 53 -12 66 Q7 73 4 86 Q35 71 53 32 C84 -17 47 -54 0 -43Z',
      ball(-18,-31,109,'#f28ce0','#cd4cb5','#952678','#621451'),'#632043',3.8);
    line('M-50 -13 Q-43 -31 -20 -31','#ffbae5',6);
    line('M-41 37 Q-8 54 32 41 M-26 52 Q-5 65 21 55 M25 -22 Q41 -22 51 -17','#f88cc89c',3.8);
    face(1,0,1.4,t+2.35,p,j,-1,'#441333','#ffaea5');
  }
  const vegetables=[radish,carrot,pod,beet];
  function plant(root,i,t,s,parade=0){
    const age=t-root.hit, p=max(0,1-age*1.5), w=pulse(age);
    const a=sin(t*1.8+i*4)*.03 + w*.22;
    put(root.x,root.y-parade*s*103,s*(1+w*.19),a+parade*sin(t*5+i)*.15,s*(1-w*.18));
    put(0,-36,1,sin(t*1.3+i)*.044);
    tuft(i,t);
    pop();
    if(parade>.01){
      for(const d of [-1,1]) {
        put(42*d,9,parade*d,.4*sin(t*6+i)*d,parade);
        line('M0 0 Q28 -2 37 -31','#547a28',8);
        leaf(30,-23,48,.85,0);
        pop();
      }
    }
    const u=t-root.trick, trick=root.taps%2===0?clamp(u*6)*clamp(3.7-u):0;
    vegetables[i](t,p,root.count%3,age,trick);
    if(trick>0&&i!==2){
      if(i===0){
        put(0,9,trick,cos(t*6)*.16);
        shape('M0 0 C-11 -21 -24 9 -34 -3 Q-30 19 0 7 Q29 20 34 -3 C22 8 11 -21 0 0','#602337','#35182c',2);
        pop();
      }else if(i===1){
        put(0,1,trick,.15);
        line('M-38 -5 H38','#2e1b34',5);
        for(const d of [-1,1]){
          oval(19*d,0,15,12,grad(0,-10,0,12,'#3a7294','#271635'),'#271636',3);
          stroke('#a2f5ff',3,19*d,-6,19*d-6,1);
        }
        pop();
      }else{
        put(0,-39,trick,.17);
        shape('M0 0 C-41 -33 -43 23 -4 6 Q31 27 33 4 Q35 -22 0 0',grad(0,-16,0,14,'#ffef87','#ffb823','#ef7a0a'),'#9c491b',3);
        dot(0,3,9,'#ff9251','#8c3424',2.4);pop();
      }
    }
    pop();
  }
  function bloom(x,y,s,i,t,k,count,W){
    if(k<=0)return;
    put(x,y,s);
    const side=i===1?-1:1,top=-166*k;
    const goal=[.215,.31,.694,.925][i]*W;
    const dx=(clamp((goal-x)/s,-122,128)+sin(t*2+i)*7)*k;
    for(const [col,w] of [['#277346',9],['#bde63e',4]]) stroke(col,w,0,0,side*150*k,-40*k,dx,top);
    leaf((dx+150*k*side)*.46,top*.45,k*57,side*1.04,3);
    put(dx,top,k,sin(t*2+i)*.23);
    const type=(i+count)%4;
    if(type===0){
      flower(0,0,2.96,'#ff9b0e',12);
      flower(0,0,2.5,'#ffce17',10,.23);
      dot(0,0,21,'#883c2e','#fff279',3);
      face(0,1,.57,t,1,1,1,'#fff1c1');
    }else if(type===1){
      for(const side of [-1,1]){
        put(0,0,side,0,1);
        oval(18,0,24,18,'#fff6b8','#d38952',2.5,-.4);
        line('M10 6 Q23 6 34 -6','#ffaa61',3);
        pop();
      }
      dot(0,0,27,ball(-9,-13,36,'#ffe184','#ff6953','#bf3051'),dark,2.5);
      leaf(0,-23,35,.76,1);
      face(0,0,.8,t,1);
    }else if(type===2){
      for(let k=-1;k<=1;k++){
        put(k*15,-8+abs(k)*15,.85,k*.97);
        shape('M-7 12 Q-4 -22 -31 -36 L31 -36 Q6 -20 7 12Z',grad(-20,0,20,0,'#cb5409','#ffdd30','#ffa020'),'#a36113',3);
        oval(0,-36,32,12,'#9b3b14','#ffe978',6);
        pop();
      }
    }else{
      flower(0,0,3.2,'#ff81b0',9);
      flower(0,0,2.58,'#ffe1ce',9,.25);
      dot(0,0,20,'#ffe04c','#ed9c23',3);
      face(0,0,.64,t,1);
      line('M-3 5 Q-13 -2 -17 8 Q-9 13 -3 5 Q6 13 14 8 Q10 -2 -3 5','#472131',4);
    }
    pop(); pop();
    if(k>.3)return {x:x+s*dx,y:y+s*top};
  }
  G.plants={plant,bloom};
})(globalThis.RT);
