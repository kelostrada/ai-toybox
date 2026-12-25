// Things a gardener never expects to dig up.
(function(G){
  'use strict';
  const {ctx,put,pop,dot,oval,line,shape,stroke,grad,rect,ball,clamp,spark,pulse,face,flower,TAU}=G.brush;
  const {sin,cos,PI,max,min,abs,exp}=Math;
  const ink='#511f31';
  const tales=[
    [['A fossil? Oh, it’s moving!','Skamielina? Ojej, rusza się!'],['A snail at full speed.','Ślimak pędzi co sił.']],
    [['Quick! Time for a polka!','Prędko! Czas na polkę!'],['A slow dance for sleepy feet.','Wolny taniec dla śpioszków.'],['Tick, tock, back on track.','Tik-tak, znów w rytmie!']],
    [['The soil is full of little bells.','W ziemi dzwonią dzwoneczki.'],['A pocketful of starlight.','Kieszonka pełna gwiazd.']],
    [['One freshly hatched dinosaur.','Dinozaur prosto z jajka.'],['A sneeze full of daisies!','Apsik! Cały w stokrotkach!']],
    [['A whale in a teacup!','Wieloryb w filiżance!'],['The tea has sprung a leak!','Herbatka tryska fontanną!']],
    [['A hat for each mushroom.','Każdy grzybek ma kapelusz.'],['Three hats, one hop!','Trzy kapelusze, jeden skok!']],
    [['The little night lights are on.','Zapalamy małe lampki.'],['Glow right down to your toes!','Świecimy aż po paluszki!']]
  ];
  function places(l,old){
    const points=l.tall?
      [[.089,.443,.88],[.193,.755,1.09],[.499,.367,.86],[.821,.781,1.12],[.913,.452,.9],[.264,.395,.85],[.706,.454,.78]]:
      [[.052,.531,.88],[.344,.734,.97],[.507,.442,.87],[.658,.785,1.01],[.944,.549,1],[.257,.389,.79],[.752,.41,.78]];
    return points.map(([x,y,s],i)=>({hit:-100,count:0,...old?.[i],x:x*l.W,y:y*l.H,s:s*l.s}));
  }
  function snail(t,k,p,n){
    put(0,0,n%2?-1:1,0,1);
    put(-1,17,k);
    shape('M-51 -6 Q-25 5 17 -16 Q18 -56 37 -47 Q54 -51 47 -22 Q47 9 23 10 Q-34 14 -51 -6',grad(0,-38,0,11,'#ffee83','#ffb632','#f06615'),ink,3);
    for(const d of [-1,1]){
      stroke(ink,3,33+d*7,-44,34+d*9,-59);
      dot(34+d*9,-59,5,'#fff9c9',ink,2);
      dot(35+d*9,-58,2,ink);
    }
    line('M32 -36 Q36 -30 40 -36',ink,2.4);pop();
    put(-6*k,-7*k,1,p*.6);
    dot(0,0,29,ball(-8,-8,40,'#ffecbb','#df8c4b','#8e412b'),ink,3);
    line('M22 17 C2 40 -35 19 -21 -7 C-11 -29 25 -17 13 3 C7 16 -10 8 -5 0','#9e5031',7);
    line('M22 14 C2 37 -35 16 -21 -10 C-11 -32 25 -20 13 0 C7 13 -10 5 -5 -3','#ffe49a',4);
    for(let i=0;i<8;i++){
      const a=i*.46+2.7;
      stroke('#ffcc86',2,22*cos(a),22*sin(a),27*cos(a),27*sin(a));
    }
    pop();pop();
  }
  function clock(t,k,p,n){
    put(0,0,1,-.28+.28*k+p*.58);
    for(const d of [-1,1]){
      stroke('#ffb336',6,11*d,15,23*d,30);
      put(21*d,-24-k*6,1,d*.67);
      shape('M-14 3 Q-12 -17 0 -16 Q13 -16 15 3Z',grad(-10,0,15,0,'#ff9b08','#ffec76','#ffc336'),ink,3);
      dot(0,-16,3,'#ea7034');pop();
    }
    dot(0,0,33,ball(-6,-18,53,'#ffab5d','#e94c36','#ac262f'),ink,3);
    dot(0,0,25,'#fff5ba',ink,2.6);
    for(let i=0;i<12;i++)dot(cos(i*PI/6)*21,sin(i*PI/6)*21,1.6,'#a76437');
    put(0,0,1,.6+t*.16+6*k*(t%100)*.001+n*.74+p*2.7);
    line('M0 -16 V0 L11 4',ink,3.8);pop();
    dot(0,0,3.7,'#eb5833');
    if(k>.25)face(0,7,.54,t,k,0,1);
    pop();
  }
  function crystal(t,k,p,n){
    const palette=[['#96fff3','#12b6c8','#245080'],['#ffb8ed','#ed549f','#91246e'],['#eee5ff','#b3a5ff','#6249cc']][n%3];
    for(let i=-1;i<=1;i++){
      const h=abs(i)? .74:1;
      put(i*14,15,h*(1+k*.45+sin(t*3+i)*k*.15),i*.56-.08+sin(t+i)*.04);
      shape('M-11 0 V-34 L2 -53 L13 -35 L11 0Z',grad(2,-50,0,1,...palette),ink,3);
      shape('M-11 -34 L2 -53 L-1 -30 L-10 -25Z','#fffce9ba');
      shape('M0 -30 L13 -35 L10 -1 L4 -2','#46257855');
      line('M-8 -5 L-8 -30 L1 -46','#ffffde',2.2);
      spark(-4,-33,4+sin(t*4+i)*3,'#fffdf1');pop();
    }
  }
  function hatch(t,k,p,n){
    put(0,0,1,.19+p*.59);
    const shell=grad(-16,-25,19,26,'#fffed4','#ffcb88','#e07e50');
    if(k<.1)shape('M-26 0 Q-31 -26 -7 -42 Q16 -48 25 -10 L25 0Z',shell,ink,3);
    put(0,-29*k,k);
    const hide=n%2?'#79d961':'#5ce8cd';
    for(let i=0;i<3;i++)dot(-22,-17+13*i,7,'#ff5432',ink,2);
    oval(-3,-8,24,24,hide,ink,3);
    oval(18,1,20,13,hide,ink,3);
    rect(11,10,5,8,2,'#fffac5',ink,1.4);
    dot(0,-16,7,'#fff9d8',ink,2);dot(2,-15,3.8,ink);dot(28,-3,2,ink);
    line('M10 3 Q16 10 24 6',ink,2.7);
    if(!(n%2))flower(-17,-31,.9,'#ffed68',7,t);
    pop();
    put(0,-k*50,1,-1.1*k);
    shape('M-26 -5 Q-17 -49 5 -43 Q23 -36 26 -6 L12 -12 L4 -3 L-8 -13Z',shell,ink,2.5);
    dot(-7,-27,6,'#d6753c');dot(13,-18,3,'#d6753c');pop();
    shape('M-26 -6 L-8 -13 L4 -3 L12 -12 L26 -6 Q30 28 -3 25 Q-27 21 -26 -6Z',shell,ink,3);
    dot(14,6,6,'#cc6635');dot(-10,2,4,'#e57934');
    pop();
  }
  function cup(t,k,p,n){
    put(0,3,1,.25-k*.25+p*.5);
    oval(30,-3,14,13,null,ink,10);
    oval(30,-3,14,13,null,'#f8eab9',5);
    oval(0,-14,31,11,'#1c689e','#ffeabf',4);
    put(0,-15-k*24,k);
    shape('M-27 7 C-43 -28 0 -42 14 -14 Q24 4 29 -15 Q16 -23 22 -33 Q31 -34 35 -27 Q48 -33 50 -26 Q50 -18 37 -15 Q43 28 -27 7',
      ball(-14,-18,48,'#70e1ff','#3697df','#22529e'),ink,2.8);
    dot(-13,-12,4,ink);dot(-14,-13,1.6,'#fff');
    line('M-26 -6 Q-21 -2 -16 -4',ink,2);
    for(const d of [-1,1]){
      stroke('#83efff',4,-4,-27,-4,-50,12*d,-43);
      dot(16*d,-42-6*sin(t*7+d),4,'#a0f1ff');
    }
    pop();
    shape('M-33 -14 Q-29 23 -6 22 Q30 27 33 -14 Q-3 -3 -33 -14',grad(-28,0,27,0,'#ffd57c','#fffedc','#e3b483'),ink,2.7);
    line('M-28 1 Q1 13 27 1','#389dbf',5);
    flower(0,4,.72,'#fb5048');
    pop();
  }
  function caps(t,k,p,n,i){
    for(let j=-1;j<=1;j++){
      put(j*25,22-(j?0:4)-abs(p*21),j?.65:1,.45*j+sin(t*4+j)*k*.35);
      const h=31+26*k+9*k*sin(t*4+j);
      rect(-12,-h,24,h,10,'#ffe9b7',ink,2.8);
      face(0,-h+16,.39,t+j,k,0,0);
      if(k>0)dot(0,-h,46,ball(0,-h,46,'#fff88e88','#ffc84200'));
      put(0,-h-abs(26*p));
      shape('M-29 2 Q-32 -19 -5 -23 Q21 -30 30 -1 Q21 10 -29 2',i===5?'#ff5740':'#36d5bc',ink,2.7);
      dot(-13,-11,5,'#fffabd');dot(4,-16,4,'#fffed9');dot(17,-6,3,'#fffabd');
      pop();pop();
    }
  }
  function draw(props,t){
    props.forEach((b,i)=>{
      const age=t-b.hit,k=clamp(7-age)*clamp(age*5),p=pulse(age);
      put(b.x,b.y,b.s);
      oval(0,15,46,21,'#40192794');
      dot(0,0,74,ball(0,0,74,k?'#ffcd4769':'#ffb14026','#ffc35000'));
      put(0,-10*k,1+.32*k+p*.2);
      [snail,clock,crystal,hatch,cup,caps,caps][i](t,k,p,b.count,i);pop();
      for(let j=-2;j<=2;j++){
        const y=22-abs(j)*4+k*11;
        oval(j*19,y,12,7,'#692b2b');
        oval(j*19,y-2,10,5,'#a85836');
        oval(j*19-3,y-4,4,1.6,'#e08a45');
      }
      if(!k)spark(23, -32+sin(t+i)*5,max(0,sin(2.2*t+3*i))*7,'#fff4a8');
      pop();
    });
  }
  G.neighbours={places,draw,tales};
})(globalThis.RT);
