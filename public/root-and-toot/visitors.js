(function(G){
  'use strict';
  const {ctx,put,pop,dot,oval,line,shape,stroke,grad,rect,ball,clamp,spark,pulse,face,leaf,flower,TAU}=G.brush;
  const {sin,cos,PI,max,min,abs,round}=Math;
  const ink='#50263b';
  const words=[
    ['Buzz brought a spoonful of honey.','Bzyk niesie łyżeczkę miodu.'],
    ['Mum! We’ve forgotten our boots!','Mamo! Zapomnieliśmy kaloszy!'],
    ['A flutter of flower dust!','Motylek sypie pyłkiem!'],
    ['Where are those ants taking lunch?','Dokąd mrówki niosą obiad?']
  ];
  function bee(t,flap){
    for(let i=0;i<2;i++){
      oval(-14*i-3,-22,11,22,'#fffdf3e6','#4693a6',2,-.25-.82*i+.27*sin(t*24+i));
    }
    shape('M-25 -5L-43 0L-25 5',ink);
    oval(-9,0,26,19,ball(-16,-9,30,'#fff756','#ffca1c','#f8930c'),ink,3.2);
    line('M-23 -14 Q-30 -2 -21 14 M-9 -16 Q-15 -1 -7 16',ink,6);
    for(let i=0;i<2;i++){
      stroke(ink,3,12+12*i,-14,5+29*i,-33);
      dot(5+29*i,-33,4,ink);
    }
    dot(18,-2,21,ball(12,-11,28,'#fff49a','#ffc729','#f08d0c'),ink,2.7);
    face(20,0,.63,t,flap,0,1.3);
    stroke(ink,3,9,16,6,26,20,20);
    stroke(ink,3,18,18,21,27,42,8);
    oval(46,4,7,10,'#ffc01b',ink,2,.75);
    if(flap)flower(-32,14,1.12,'#fc5c47',6,t);
  }
  function duck(t,flap){
    for(let j=0;j<2;j++){
      put(j*18-12,7,1,.6*sin(t*14+j*PI));
      line('M0 0 V18 L8 20','#d56726',6);pop();
    }
    shape('M-19 -9 Q-35 2 -38 -11 C-49 14 -14 22 4 19 Q30 18 32 -14 Q37 -45 11 -43 Q-6 -43 -6 -16Z',
      grad(-16,-40,6,21,'#fff790','#ffd53d','#ffac18'),ink,3);
    oval(20,-25,4,5,ink);dot(21,-26,1.6,'#fff');
    oval(32,-17,13,5,'#ff8728',ink,2,.13);
    oval(10,-16,6,3,'#ff9663');
    put(2,-2,1,flap+sin(t*8)*.25);
    oval(-14,0,19,10,'#fff0a0','#ec9c2a',2,.18);pop();
    if(flap){
      shape('M5 -45 Q14 -65 21 -49 Q19 -73 31 -48 Q44 -58 36 -46Z','#f84f47',ink,2);
    }
  }
  function butterfly(t,flap){
    for(const d of [-1,1]){
      put(0,0,d*(.7+.3*sin(t*17)),.08*sin(t*5),1);
      oval(18,12,16,23,'#f3718e',ink,3,-.67);
      dot(24,18,7,'#ffc460');
      shape('M2 -1 C7 -32 48 -54 46 -20 Q44 12 4 12Z',grad(0,-29,8,7,'#ff864b','#ffcb2b','#ff7442'),ink,3);
      dot(31,-16,9,ink);dot(33,-17,5,'#fafabe');dot(16,-9,4,'#fff4c2');pop();
      stroke(ink,3,0,-13,4*d,-33,16*d,-35);dot(d*16,-35,3.3,ink);
    }
    oval(0,8,7,19,'#6c2d4d',ink,2.4);
    dot(0,-10,13,'#622c4d',ink,2);
    face(1,-9,.32,t,flap,0,0,'#fff9cb','#ee597e');
  }
  function ant(t,flap){
    for(let j=-1;j<=1;j++){
      const dx=6*sin(t*21+j*PI);
      stroke(ink,3,9*j,0,9*j+dx,16);
      stroke(ink,3,9*j+dx,16,9*j+dx+5,16);
    }
    oval(-16,-5,13,10,'#893a43',ink,3);dot(0,-4,9,ink);
    dot(14,-12,13,'#813444',ink,3);
    dot(20,-14,4,'#fffed9');dot(21,-14,2,ink);
    line('M16 -6 Q21 -4 23 -6','#ffc29b',2);
    stroke(ink,2,16,-24,24,-33);
    dot(24,-33,3,ink);
    line('M-3 -5 L-18 -26 M4 -6 L2 -29',ink,3);
    put(-10,-40-8*flap,1,sin(t*7)*.15);
    shape('M-20 1 L9 -16 L23 -10 L24 9 L-19 10Z','#ffcf33','#973f2a',2.6);
    dot(7,3,4,'#ed8626');dot(15,-9,3,'#ed8626');pop();
  }
  function bring(kind,t,l,dir=1){
    return {kind,dir,born:t,hit:-99,x:dir>0?-90:l.W+90,y:0,followers:0};
  }
  function show(guest,t,l){
    const {born,kind,hit,dir}=guest,age=t-born,h=t-hit;
    const airborne=kind===0||kind===2;
    const f=age/(airborne?13:18);
    const s=min(l.W/1050,1)*1.02;
    const x=(dir>0?f:1-f)*(l.W+240*s)-120*s;
    const y=airborne ? l.Y*(.46+.127*sin(t*1.11)+.077*sin(t*2.39)) : l.Y-22*s-abs(sin(t*7))*5*s;
    const at=max(0,1-h/2.5);
    guest.x=x;guest.y=y-at*38*s;guest.s=s;
    const tail=kind===3?3:guest.followers;
    for(let j=tail;j>=0;j--){
      const size=s*(j?.68:1);
      put(x-j*dir*57*s,guest.y+(j?6*s:0)+pulse(h-.1*j)*-51*s,
        dir*size,airborne?.13*sin(t*4)+pulse(h)*1.12:0,size);
      [bee,duck,butterfly,ant][kind](t-j*.105,at);
      pop();
    }
    if(f>1.17)guest.finished=true;
  }
  function hit(guest,p){
    if(!guest?.s)return false;
    const {x,y,s,kind,dir,followers}=guest;
    const dx=(p.x-x)*dir/s;
    return abs(p.y-y)<54*s&&dx<55&&dx>-(kind===3?3:followers)*57-51;
  }
  // An arc visible behind, and never across the faces of, the weather.
  function rainbow(l,q){
    if(q<=0)return;
    put(l.W/2,l.Y*1.04,l.W*.47,0,l.Y*.96);
    ctx().globalAlpha=clamp(q)*.8;
    const hues=['#fc5863','#ff9e1d','#fff379','#91f173','#4edaef','#927bff'];
    for(let i=0;i<6;i++){
      ctx().beginPath();
      ctx().arc(0,0,1.025-i*.043,PI,TAU);
      ctx().strokeStyle=hues[i];ctx().lineWidth=.049;ctx().stroke();
    }
    pop();
  }
  function parade(l,t,age,turn){
    if(age<0||age>5.6)return;
    const s=l.s,step=94*s;
    const k=clamp(age*2)*clamp((5.6-age)*2);
    for(let x=-step+(age*117*s)%step,j=0;x<l.W+step;x+=step,j++){
      const b=j-Math.floor(age*117*s/step),u=t*11+b*1.7,jump=abs(sin(u));
      put(x,l.Y-(10+jump*14)*s*k,s*k,.21*sin(u));
      for(const d of [-1,1]){
        stroke(ink,4,d*6,7,d*12+sin(u)*d*10,19);
        oval(d*12+sin(u)*d*10,19,6,3,ink);
      }
      const colors=['#ff4549','#ffc218','#87c833','#dc56b5'];
      dot(0,-3,20,ball(-6,-11,28,'#ffeda1',colors[(turn+b+512)%4]),ink,2.5);
      leaf(0,-20,22,.86,0);
      leaf(0,-20,19,-.84,1);
      face(0,-3,.61,t+b,jump,1,2);
      if(b%2===0){
        line('M5 2 L27 -7','#7f4611',5);
        shape('M15 -2 L28 -16 L37 3Z','#ffbf1b','#a35a19',2);
      }
      pop();
    }
  }
  function lights(l,t,age){
    for(const b of l.band){
      const on=b.awake>t;
      put(b.x,b.y,l.m);
      if(on){
        dot(0,0,136,ball(0,0,136,'#ffba357d','#ffc72600'));
        if(age<5.5){
          ctx().globalAlpha=.18;
          for(const d of [-1,1]){
            put(d*78,-76,1,d*.4+sin(t*5)*.23);
            shape('M0 0 L58 169 H-52Z',grad(0,0,0,169,'#fffdec','#ffc83400'));pop();
          }
          ctx().globalAlpha=1;
        }
      }
      for(const d of [-1,1]){
        const a=t*3+2*d,p=1+sin(a)*.09;
        put(d*109,-50,1,sin(a*.81)*.14);
        stroke('#633329',3,0,-13,0,19);
        dot(0,13,28,ball(0,13,28,on?'#ffeb5ce3':'#ffa33377','#ffa33300'));
        oval(0,14,7*p,10*p,on?'#ffffa6':'#ffc348','#b96927',2);
        oval(-2,11,2,4,'#fffdec');
        rect(-6,1,12,7,3,'#975639',ink,1.7);
        pop();
      }
      pop();
    }
  }
  G.visitors={words,bring,hit,show,rainbow,parade,lights};
})(globalThis.RT);
