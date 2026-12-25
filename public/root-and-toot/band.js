// The acorn band. Mouths, bells, mallets and bows move on the same attacks as the notes.
(function(G){
  'use strict';
  const {ctx,put,pop,oval,dot,shape,line,stroke,rect,grad,ball,clamp,pulse,spark,face,leaf,TAU}=G.brush;
  const {sin,cos,min,max,exp,abs,PI}=Math;
  const ink='#391829',rim='#9c4219',pink='#f99a92';
  const brass=(x,y,u,v)=>grad(x,y,u,v,'#c8640e','#ffbc16','#fff492','#ffbb17','#d67606');
  function pipe(path,w){
    line(path,'#70321b',w+4);
    line(path,'#eba21b',w);
    put(-1,-1.7);
    line(path,'#fff484',w*.32);
    pop();
  }
  function bell(x,y,s,a){
    put(x,y,s,a);
    shape('M-8 9 C-8 -30 -19 -45 -39 -57 L39 -57 Q7 -41 8 9Z',brass(-28,-26,23,-26),rim,2.4);
    line('M-8 -20 Q-10 -40 -22 -51','#fffaff',3.3);
    oval(0,-57,41,17,grad(0,-74,0,-40,'#ffb22e','#fff690','#e9870b'),rim,3);
    oval(0,-58,36,12,grad(0,-71,0,-45,'#5d2220','#ac4515','#ff9708'));
    line('M-30 -48 Q0 -36 32 -49','#fff897',3.4);
    pop();
  }
  function bow(x,y,s,a){
    put(x,y,s,a);
    shape('M0 0 Q-28 -22 -21 0 Q-27 21 0 4 Q26 20 21 0 Q26 -21 0 0',grad(0,-13,0,13,'#ff7552','#ef2e34','#bc1943'),ink,2.4);
    dot(0,0,6,'#ffbb36',ink,2);
    pop();
  }
  function lid(x,y,s,a,p,cap){
    put(x,y,s,a);
    if(cap){
      shape('M-32 0 Q-41 -27 -3 -28 Q29 -28 30 0Z',grad(0,-28,3,1,'#52ddeb','#2588ba','#164475'),ink,3);
      dot(-2,-30,5,'#ffbf2c',ink,2);
      line('M-4 -26 Q13 -22 15 -7 M-6 -26 Q-18 -21 -16 -6','#8bdeff',1.8);
      rect(-29,-9,59,12,5,'#0e4360',ink,2);
      oval(22,0,29,6,'#389eb9',ink,3,-.05);
      dot(4,-4,4,'#ffe161');
    }else{
      rect(-20,-33,40,37,12,grad(-20,-20,20,-20,'#613245','#341f37','#23142c'),ink,3);
      rect(-20,-13,40,9,2,brass(0,-14,0,-4),ink,1.8);
      oval(0,-1,33,6,'#422338',ink,3);
      line('M-14 -21 Q-15 -28 -6 -28','#ffca988c',3);
    }
    pop();
  }
  function mole(t,p,w,n,sleep,trick){
    const fur=ball(-52,-49,84,'#8e6474','#58384c','#331e36');
    for(let i=0;i<2;i++){
      oval(-54+46*i,59,24,12,'#8b4e47',ink,3);
      for(let j=0;j<3;j++)oval(-52+46*i+j*7,61,3,6,'#ffc399',null,0,.4);
    }
    oval(-34,23,46,41,grad(-56,-11,-30,64,'#64d8d0','#139697','#09556b'),ink,3.8);
    line('M-72 24 Q-41 37 -9 23 M-67 40 Q-43 50 -11 37','#f2eec4',5);
    put(-36,-21-w*10,1+.07*w,.06*sin(t*3)+w*.07);
    oval(0,0,50,45,fur,ink,3.5);
    oval(-39,-17,13,16,'#744152',ink,3);
    oval(-39,-17,8,11,'#e99888');
    oval(17,12,35,23,grad(0,-9,3,31,'#ffebc1','#e6ac8a'));
    oval(37,13,16,14,'#f9d29d');
    for(let i=0;i<3;i++)stroke('#ffe2bb',1.8,6,9+i*5,-17,8+i*8);
    oval(-11,6,10,5,'#f98987');
    for(const x of [-10,26]){
      if(p>.2 || sleep || t%5<.16)stroke(ink,4,x-5,-8,x,-16,x+5,-8);
      else {oval(x,-9,5.1,7,'#210f25'); dot(x+1,-12,2.2,'#fff6d8');}
    }
    oval(42,1,13,9,ball(37,-3,15,'#ffbda0','#ff7a7a','#b5344e'),ink,2.4);
    line('M18 18 Q24 22 32 17',ink,3);
    lid(-12,-37-trick*22,.94,-.2-w*.22-trick*.14,p,true);
    if(trick>0){
      put(-5,-41,trick,.14);
      dot(0,-1,12,'#ffcb13',ink,2);
      dot(-2,-3,2,ink);dot(6,-3,2,ink);
      oval(5,2,6,2.4,'#ff6331');
      pop();
    }
    pop();
    bow(-17,15,.8,w*.5);
    // The tuba curls back around the player.
    put(32,13-p*4,1,-.04+w*.19);
    pipe('M-34 -12 H4 Q24 -12 24 11 C24 52 -31 46 -20 11 Q-18 -2 0 -2 H16',8);
    pipe('M5 -12 V16 Q5 43 33 41 Q56 40 56 13 Q56 -7 48 -22',16);
    for(let i=0;i<3;i++){
      const y=(n%3===i?6*p:0);
      rect(-8+i*11,-10+y,7,30,3,brass(-8+i*11,0,-1+i*11,0),rim,1.5);
      rect(-10+i*11,-15+y,11,6,2,'#ffe778',rim,1.5);
    }
    bell(48,-23,1+p*.14,.19);
    pop();
    oval(-39,27,17,15,'#59354b',ink,2);
    oval(-26,22,17,12,pink,ink,2.6,.24);
    for(let i=0;i<3;i++)oval(-21,15+6*i,10,3.4,'#ffd3ab',ink,1.3,-.12);
  }
  function worm(t,p,w,n,sleep,trick){
    const skin=ball(-6,-9,30,'#ffce99','#ff8666','#e64b58');
    for(let i=0;i<14;i++){
      let x=-82+93*i/14,y=55-sin(i*PI/14)*19;
      if(i>8) {x=-29+sin(i*.51+t*2)*9; y=37-(i-8)*11;}
      put(x,y-p*max(0,i-8)*2);
      const r=min(21,8+i*2.7);
      dot(0,0,r,skin,'#8b303c',2.4);
      line('M-9 -5 L-7 -8','#ffe0b0',3); pop();
    }
    put(-29,-28-p*10,1,.075*sin(t*2.7)+w*.1);
    oval(0,0,40,35,ball(-11,-15,54,'#ffd3ac','#ff9874','#ff5458'),'#832637',3);
    lid(-6,-29-p*12,.83,-.16+sin(t*3)*.07,p,false);
    face(3,-1,1.04,sleep?.04:t,p,0,1.5);
    if(trick>0){
      put(2,-3,trick);
      for(const d of [-1,1]){
        dot(17*d,0,14,'#347b99a6',ink,3.8);
        stroke('#c1f6fc',3,17*d,-8,17*d-7,-1);
      }
      line('M-3 -1 Q0 -4 3 -1',ink,3.8);
      pop();
    }
    bow(-6,35,.95,.07+w*.38+trick*t*5);
    // A sliding trombone.
    put(10,11,1,-.14-w*.22);
    const slide=10+32*p+5*sin(t*2.1);
    pipe('M-3 -1 H64 M34 17 H67',6);
    put(slide,0);
    pipe('M28 -1 H81 C96 -1 96 17 81 17 H28',5);
    rect(43,-5,6,26,2,brass(43,0,50,0),rim,1);
    pop();
    pipe('M38 17 C12 17 9 -21 33 -21 H60',7);
    bell(50,-22,.64,PI/2);
    oval(-4,0,4,9,'#ffdc62',rim,2);
    const hand=43+slide;
    stroke('#8b303c',12,-6,38,26,66,hand,17);
    stroke('#ff8c70',8,-6,38,26,66,hand,17);
    dot(hand,17,9,'#ffa17b','#8b303c',2.3);
    dot(19,2,10,'#ffa17b','#8b303c',2.3);
    pop(); pop();
  }
  function beetle(t,p,w,n,sleep,trick){
    put(0,-1-6*p,1,w*.15);
    for(const d of [-1,1]){
      put(0,0,d,-p*.23,1);
      oval(43,3,36,50,ball(51,-19,64,'#ffa071','#fa4738','#9e1940'),ink,3.3,-.44);
      for(const [x,y,r] of [[48,-25,7],[64,0,9],[42,16,7]]) dot(x,y,r,ink);
      line('M56 -32 Q74 -21 76 -7','#ffdc9b',3);
      pop();
    }
    oval(0,14,39,44,grad(0,-20,0,60,'#2cb0ae','#136e80','#11354f'),ink,3);
    put(0,-28,1,sin(t*3)*.08-w*.26);
    for(const d of [-1,1]){
      stroke(ink,5,d*21,-21,d*17,-49,d*44,-48);
      dot(d*44,-48,7,'#fdb315',ink,3);
      dot(d*43,-50,3,'#fff381');
    }
    oval(0,0,48,38,ball(-16,-28,70,'#44cfca','#107086','#172341'),ink,3.7);
    for(const i of [-1,1]){
      oval(i*18,-3,13,16,'#fffbdf',ink,2.2);
      if(p>.15 || sleep || t%4<.16)stroke(ink,4,i*18-6,0,i*18,-9,i*18+6,0);
      else {oval(i*18-1,-1,6,9,ink);dot(i*18-2,-4,2.7,'#fff9e8');}
      oval(i*32,10,7,4,'#ff8773');
    }
    shape('M-9 13 Q0 16 9 13 Q1 32 -9 13',ink);
    if(trick>0){
      put(0,-34,trick,-.22);
      shape('M-21 0 L-29 -27 L-11 -15 L-2 -37 L10 -17 L30 -28 L22 0Z',brass(-28,0,28,0),ink,2.6);
      rect(-22,-6,45,10,4,'#ffa820',ink,2.6);
      dot(0,-7,5,'#ff433d',ink,2.4);pop();
    }
    bow(0,36,.94,w*.5);
    pop(); pop();
    for(const d of [-1,1]){
      put(33*d,34,1,d*.08);
      shape('M-31 0 Q-31 40 0 40 Q31 39 31 0Z',brass(-28,0,32,0),ink,3);
      shape('M-27 6 L-19 25 L-9 9 L0 30 L11 8 L20 25 L27 4Z','#ce3640');
      oval(0,0,33,12,'#ffe5ae',ink,3);
      oval(0,2,30,9,'#fff8d8','#ce7c38',1.7);
      pop();
      const xx=d*(67-24*(n%2===(d>0?1:0)?p:0)),yy=-32+(n%2===(d>0?1:0)?p:0)*57;
      stroke(ink,9,39*d,9,92*d,38,89*d,11);
      stroke(ink,7,89*d,11,xx,yy);
      stroke('#ffcf7e',4,89*d,11,xx,yy);
      dot(89*d,11,8,'#27465e',ink,2.4);
      dot(xx,yy,10,'#ffb62e',ink,2.4);
      dot(xx-2,yy-3,4,'#fff393');
    }
  }
  function bandmate(b,i,t,s){
    const age=t-b.hit,p=clamp(1-age*3.5), w=pulse(age);
    put(b.x,b.y,s);
    oval(0,66,89,13,'#4317248f');
    put(0,-abs(w)*9,1+.035*w,.025*sin(t*2+i),1+.024*sin(t*2.77+i)-w*.055);
    const u=t-b.trick, nap=b.sleep>t, trick=b.taps%2===0&&!nap?clamp(u*6)*clamp(4-u):0;
    [mole,worm,beetle][i](t+i,p,w,b.count,nap,trick);
    if(nap){
      for(let j=0;j<3;j++){
        const f=(t*.63+j/3)%1;
        const x=(i===0?37:80)+f*17, y=-33-f*73;
        dot(x,y,4+10*f,'#98eaff42','#e2ffff',1.8);
        dot(x-2-3*f,y-1-f*4,2,'#ffffe9');
      }
    }else if(u<1.6){
      for(let j=0;j<4;j++){
        const a=u-.16*j;
        if(a<=0||a>1)continue;
        put([78,65,57][i]+sin(a*8+j)*19,[-75,-40,-40][i]-78*a,
          sin(a*PI)*(.6+j*.11),sin(t*3)*.26);
        if(i===2){
          shape('M-7 6 Q-21 -10 -4 -10 Q7 -27 13 -6 Q23 10 5 11Z','#fff2c0','#bd6521',2);
          dot(1,2,4,'#ffbd12');
        }else{
          dot(0,0,15,i?'#ff8fc699':'#ffce4177',i?'#ffddf7':'#fff79d',2);
          line('M-10 -3 Q-9 -9 -4 -10','#fffbe7',3.3);
          if(b.taps%3===0)face(0,0,.4,t,1);
        }
        pop();
      }
    }
    pop();pop();
  }
  G.bandmate=bandmate;
})(globalThis.RT);
