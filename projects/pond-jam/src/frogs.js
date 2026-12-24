/* Each frog is attached to one key, voice and score row. */
const cast=[
  // name, key, hat, body, light, shade, tummy, pad, accent, width, height, pitch
  ['Ozzy','Q','wizard','#ae8cf6','#e4c0ff','#7454bc','#ffe3cc',0,'#c7a2ff',.96,1.00,60],
  ['Petal','W','flower','#ff8a98','#ffc1b7','#d55070','#ffe3ae',1,'#ff95a8',1.04,.99,62],
  ['Bean','E','bud','#ffd84d','#fff590','#ea9636','#fff4ba',0,'#ffdc59',.98,.97,65],
  ['Dot','R','specs','#58dac1','#a6f7ce','#1e9d8e','#ecffbd',2,'#62e3cd',1.04,1.07,67],
  ['Bass','A','shades','#4894de','#85d7fc','#2b5db3','#a6eef2',2,'#66b8ff',1.10,.96,41],
  ['King Pea','S','crown','#98db42','#d4fc69','#49a644','#fff7a4',0,'#aff052',1.03,1.03,48],
  ['Mango','D','phones','#ff9943','#ffcf69','#e05b37','#ffe396',1,'#ffa64c',1.01,1.02,53],
  ['Morel','F','mushroom','#d990d8','#ffbde1','#a659af','#ffe3ca',2,'#f1a9e3',.96,.97,57]
].map(([name,key,hat,body,light,shade,belly,pad,color,w,h,midi],i)=>({
  name,key,hat,body,light,shade,belly,pad,color,w,h,midi,i,
  at:-1e4,nextBlink:1.8+i*1.77,blink:-100,hover:0,down:0,level:0
}));
const greens=[
 ['#63bb48','#b3e565','#348540','#236139','#cdf887'],
 ['#4fb969','#a0e576','#29885c','#146150','#c8f594'],
 ['#30aa81','#84dc91','#1e7a65','#135852','#a9f6ad']
];
function arrangeFrogs(){
  const positions=narrow ? [
    [152,397,.88],[411,349,.91],[663,398,.90],[286,655,.95],
    [551,665,.915],[149,918,.88],[410,973,.94],[678,942,.85]
  ] : [
    [224,351,.81],[471,318,.78],[716,320,.79],[951,335,.81],
    [183,560,.95],[463,618,1.02],[749,617,1.01],[1029,594,.926]
  ];
  cast.forEach((f,i)=>{[f.x,f.y,f.z]=positions[i]})
}
function pad(f,t,react) {
  const [base,shine,dark,under,vein]=greens[f.pad];
  const a=f.i%2?1:-1;
  place(0,0,a,1);
  oval(0,21,148,42,'#001c376b');
  oval(-6,29,116,29,'#0125386e');
  oval(0,19,162+sin(t*1.65+f.i)*3,44,null,'#86faeb54',2.4);
  path('M-159 43 Q-122 64 -60 65 M65 66 Q95 64 116 57',null,'#8eecca75',2);
  if(react>.01){
    c.globalAlpha=react*.8;
    oval(0,14,164+(1-react)*56,45+(1-react)*29,null,f.light,3);
    halo(0,4,181,f.light,.7,.5);c.globalAlpha=1;
  }
  const d='M-81 29 C-154 18 -146 -17 -91 -33 C-27 -50 73 -41 113 -23 C174 3 107 41 13 40 C-8 40 -27 39 -44 36 L-22 12 Z';
  place(0,9);path(d,under,'#082e36',3.8);pop();
  path('M-103 18 L-80 29 L-20 11 L-22 19 L-45 44 L-45 35Z',dark)
  path(d,grad(-34,37,shine,base,base),dark,3.8);
  path('M-127 -7 C-106 -39 -23 -40 8 -40 Q86 -39 115 -20',null,vein,3.3);
  path('M-122 9 Q-113 19 -90 23 M72 31 Q107 24 118 16 M-30 34 L-14 35',null,shine,3.6);
  path('M-60 12 L-94 15 M-62 8 L-110 1 M45 11 L75 26 M55 8 L107 10 M-26 7 L-65 27 M9 17 L25 33',null,dark+'aa',2.6);
  oval(-5,1,93,19,'#123b3984');
  oval(105,-6,5.7,3.9,'#b2ffe8',dark,1.6);dot(103,-7,1.8,'#fff');
  oval(115,-1,2.7,2,'#c5ffeb');oval(-104,5,4,2.8,vein);
  pop()
}
function hand(f){
  path('M47 -58 Q58 -47 57 -22 C59 -15 72 -14 69 -6 Q67 0 57 -4 C60 6 46 8 44 0 C36 9 26 1 32 -9 Q37 -21 29 -41',
    grad(-46,5,f.body,f.body,f.light),ink,4.2);
  path('M45 -37 Q49 -27 46 -20',null,f.light,3.6);
}
function leg(f){
  path('M65 -51 C87 -71 111 -55 98 -27 L88 -16 Q107 -21 106 -10 Q106 -4 96 -3 Q90 4 82 0 Q74 6 61 -4 L39 -10Z',
    grad(-62,0,f.light,f.body,f.shade),ink,4.7);
  path('M82 -49 Q92 -55 94 -44',null,f.light,4.8);
  path('M66 -13 Q76 -20 88 -16',null,ink,3.5)
}
const tummy='M-67 -28 C-63 -65 -56 -86 0 -87 C56 -86 63 -65 67 -28 C58 12 -52 10 -67 -28Z';
const frogShape='M0 -139 Q14 -139 24 -145 C37 -172 85 -172 85 -129 C96 -111 95 -88 84 -73 C84 -33 81 0 0 0 C-81 0 -84 -33 -84 -73 C-95 -88 -96 -111 -85 -129 C-85 -172 -37 -172 -24 -145 Q-14 -139 0 -139Z';
function eyes(f,side,close,smile,dx,dy){
  place(52*side,-130,side,1);
  if(f.hat==='shades'){
    place(-2,3);
    path('M-47 -10 Q-7 -26 39 -12 Q44 -7 38 -3 L34 1 C31 32 -17 34 -29 17 L-40 -2 L-51 -3Z',ink,ink,3);
    path('M-31 -6 Q-9 -16 29 -9 Q29 18 2 17 Q-19 20 -31 -6','#182f56');
    path('M-18 7 L-3 -9 L8 -9 L-13 12 Z M-7 14 L15 -8 L21 -8 L-1 15Z','#70dced');
    glint(20,1,6,'#efffff');
    pop();pop();return;
  }
  if(close>.91 || smile){
    const curve=f.i%3===0?'M-15 -1 Q0 16 15 -1':'M-14 5 Q0 -11 15 5';
    path(curve,null,ink,6);
  } else {
    place(0,0,1,1-close);
    dot(0,0,22,'#fff8df',ink,4.4);
    let ex=-2.2+dx*side,ey=2+dy;
    if(f.hat==='specs'){ex-=.5;ey+=1}
    dot(ex,ey,f.i===2?12.6:14.6,ink);
    dot(ex-side*4,ey-5,4.05,'#fffefd');
    dot(ex+side*4,ey+3,1.95,'#bcdde5');
    pop()
  }
  if(f.hat==='specs'){
    dot(0,2,31,'#b3f4ff20',ink,4.7);
    path('M-19 -14 Q-11 -24 2 -23',null,'#fff6',3.5);
    path('M30 -1 L40 -6',null,ink,5.7);
  }
  pop()
}
function face(f,sing,close,dx,dy,hover){
  const pink=(f.i===1 || f.i===6)?'#ed5362':'#ff7977';
  for(let side of [-1,1]){
    place(0,0,side,1);
    oval(63,-85+sing*4,14+hover*2,8.7,pink+'dc',null,0,.03);
    path('M58 -87 L55 -83 M65 -87 L62 -83',null,'#ffce99bd',2);
    oval(7.5,-111,2.6,3.7,ink+'cc',null,0,-.21);
    pop()
  }
  let smile=sing>.47 && [0,1,2,5,6].includes(f.i);
  eyes(f,-1,close,smile,dx,dy);eyes(f,1,close,smile,dx,dy);
  if(f.hat==='specs')path('M-20 -126 Q0 -136 20 -126',null,ink,4.6);
  place(0,-91);
  let length=[28,33,25,24,36,39,32,28][f.i];
  if(sing>.036){
    let w=length*(1+.07*sing);
    if([0,2,3].includes(f.i)){
      let rx=w*(1-.38*sing),ry=2+22*sing;
      oval(0,5,rx,ry,'#67264a',ink,4.5);
      if(sing>.35){c.save();c.clip();oval(0,ry+5,rx*.83,ry*.45,'#ff777a');pop()}
    }else{
      let h=sing*37;
      c.beginPath();c.moveTo(-w,-3);
      c.bezierCurveTo(-w*.68,2-sing*10,w*.77,4-sing*10,w,-3);
      c.bezierCurveTo(w,11+h,-w,11+h,-w,-3);
      finish('#642145',ink,4.7);
      c.save();c.clip();oval(2,10+h*.76,w*.72,5+sing*10,'#ff7b82');pop();
    }
  }else if(f.hat==='bud'||f.hat==='mushroom'){
    path('M-24 0 Q-12 13 0 3 Q12 13 24 0',null,ink,4.7)
  }else{
    let off=(f.i===4?6:f.i===3?-1:3);
    c.beginPath();c.moveTo(-length,-off);c.bezierCurveTo(-length*.6,10+hover*5,length*.45,11+hover*4,length,f.i===4?-9:-off);finish(null,ink,4.8)
  }
  pop()
}
function star(x,y,r,col,angle=0) {
  c.beginPath();for(let i=0;i<10;i++){
    let a=-PI/2+i*PI*.2+angle,rr=i%2?r*.46:r;
    c.lineTo(x+cos(a)*rr,y+sin(a)*rr)
  } c.closePath();finish(col)
}
function costume(f,t,sing,under){
  let sway=.036*sin(t*2.7+f.i)+.12*sing;
  if(under){
    if(f.hat==='phones'){
      path('M-97 -95 C-108 -220 108 -220 97 -95',null,ink,18);
      path('M-97 -95 C-108 -220 108 -220 97 -95',null,'#55dacf',10)
    }
    if(f.hat==='mushroom'){
      oval(1,-145,119,35,'#ffd3a0',ink,5);
      for(let k=-4;k<=4;k++)line(k*13,-150,k*24,-127+abs(k)*2,'#de8762',3.6)
    }
    return
  }
  switch(f.hat){
    case 'crown':
      place(-4,-146,.93,.93,-.105+sway);
      path('M-29 1 L-47 -48 L-16 -32 L-2 -64 L15 -32 L46 -50 L31 1 Q0 -6 -29 1Z',grad(-53,2,'#fff37c','#ffc826','#ff9533'),ink,5);
      path('M-35 -31 L-27 -12 M-3 -47 L-6 -38',null,'#fff49a',4.4);
      for(let [x,y] of [[-47,-49],[-2,-64],[46,-51]])dot(x,y,7.2,'#ffec6e',ink,4.2);
      path('M0 -29 L8 -20 L1 -12 L-7 -20Z','#ff6569',ink,3.4);
      pop();break
    case 'phones':
      for(let side of [-1,1]){
        place(side*96,-96,side,1,.09*side);
        rect(-12,-32,23,66,ink,11);
        rect(-3,-25,19,51,'#48cfe4',9,ink,4);
        rect(4,-17,5,21,'#b3fff0',2.4);
        pop()
      }break
    case 'wizard':
      place(-34,-155,.91,.91,-.22+sway);
      path('M-57 -10 C-25 -53 -43 -93 20 -92 Q43 -91 50 -75 C8 -88 32 -55 49 -6Z',grad(-91,0,'#8058ce','#493795','#382e74'),ink,5.6);
      path('M-41 -30 Q-10 -25 39 -36 L47 -16 L-48 -10Z','#eb6a77',ink,3);
      rect(-13,-34,22,18,'#ffdb5e',4,ink,3.8);
      path('M-69 4 C-95 -9 -43 -22 5 -19 C42 -18 88 -10 69 3 C40 13 -48 14 -69 4Z','#6351c1',ink,5);
      path('M-59 -6 Q-25 -15 5 -12',null,'#9985ec',4.6);
      star(-11,-57,12,'#ffec84',-.11);glint(8,-72,6,'#ffe97c');dot(16,-43,3.1,'#ffdd74');
      pop();break
    case 'flower':
      place(74,-166,1,1,sway*2);
      for(let j=0;j<7;j++){
        place(0,0,1,1,j*TAU/7);oval(0,-18,11.3,17,'#fff4d8',ink,3.8);pop()
      }
      dot(0,0,14,'#ffc043',ink,3.8);dot(-4,-5,4,'#ffea8b');pop();break
    case 'bud':
      place(0,-141,1,1,-.13+sway*1.6);
      path('M-2 0 Q1 -16 -4 -39',null,ink,9.5);
      path('M-2 0 Q1 -16 -4 -39',null,'#77c345',4);
      path('M-3 -27 Q-48 -20 -47 -60 Q-8 -63 -3 -27','#8cda4c',ink,4.7);
      path('M-3 -36 Q6 -73 46 -65 Q40 -25 -3 -36','#b4ea5a',ink,4.8);
      path('M-5 -29 L-28 -46 M0 -37 L26 -52',null,'#489444',3.7);
      pop();break
    case 'mushroom':
      place(0,-149,1,1,.068+sway*.5);
      path('M-118 6 C-125 -20 -66 -85 -9 -88 C49 -92 109 -44 119 -5 Q124 11 109 11 C52 -1 -43 4 -106 13 Q-118 14 -118 6Z',grad(-85,12,'#ff885c','#fa5b53','#c43c58'),ink,5.4);
      for(let [x,y,rx,ry,r] of [[-70,-31,17,14,-.6],[-12,-64,21,13,-.1],[12,-24,14,10,.08],[62,-39,18,14,.61],[94,-10,8,6,.22],[-33,-18,7,5,-.4]])
        oval(x,y,rx,ry,'#fff0c3',null,0,r);
      path('M-97 -23 Q-79 -50 -51 -60',null,'#ffbd91',5);pop();break
  }
}
function drawFrog(f,t,now){
  const age=now-f.at;
  let sing=age<0?0:clamp(age/.045)*exp(-pow(age/(.175+f.level*.087),2));
  if(f.down)sing=max(sing,.41+.05*sin(t*27));
  let bounce=age<0?0:sin(min(PI,age*10.8))*exp(-age*2.1);
  let hover=f.hover;
  if(now>f.nextBlink){f.blink=now;f.nextBlink=now+2.2+Math.random()*5}
  const close=clamp(1-abs(now-f.blink-.092)/.08);
  const idle=sin(t*2+f.i*6.92),bob=idle*2.5;
  let dy=6*hover+bounce*(23+10*f.level);
  let pointerX=clamp((look.x-f.x)/135,-1,1)*(look.active?4:.7);
  let pointerY=clamp((look.y-f.y+80)/145,-1,1)*(look.active?3:.6);
  place(f.x,f.y+bob,f.z);
  pad(f,t,clamp((1-age/1.05)*f.level));
  place(0,-dy,f.w*(1+.024*hover-.049*bounce),f.h*(1+.036*hover+.095*bounce+.01*idle),.011*idle+(.023+.021*sin(f.i*6))*bounce*(f.i%2?1:-1));
  for(let side of [-1,1]){place(0,0,side,1);leg(f);pop()}
  costume(f,t,sing,true);
  path(frogShape,grad(-166,-10,f.light,[.27,f.body],[.77,f.body],f.shade),ink,5.2);
  path('M-77 -132 Q-73 -153 -56 -153 M31 -140 Q44 -162 65 -153',null,f.light,5);
  for(let side of [-1,1]){
    place(0,0,side,1);
    dot(75,-64,5.2,f.shade+'a8');dot(65,-61,3.1,f.shade+'b5');
    dot(35,-102,2.4,f.light);dot(27,-106,1.9,f.light);
    pop()
  }
  place(0,-3,.94+sing*.1,.89+sing*.13);
  path(tummy,grad(-79,0,f.belly,'#fff4c0',f.belly));
  path('M-34 -21 Q-22 -13 3 -14',null,'#fffef79e',4)
  pop();
  for(let side of [-1,1]){place(0,0,side,1);hand(f);pop()}
  face(f,sing,close,pointerX,pointerY,hover);
  costume(f,t,sing,false);pop();
  let active=hover>.34||sing>.08;
  place(0,35,small?1.26:1);
  rect(-22,-17,44,37,active?f.color:'#112b3d',12,active?ink:'#a8dcca',2.5);
  c.textAlign='center';c.textBaseline='middle';c.font='900 24px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';
  c.fillStyle=active?ink:'#fff8d4';c.fillText(f.key,0,3);
  pop();pop()
}
