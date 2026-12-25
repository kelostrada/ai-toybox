(()=>{
'use strict';
// Stage coordinates use CSS pixels. A character's origin stays between its feet.
const $ = id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const {sin,cos,abs,min,max,PI,hypot,sqrt,floor,random,atan2,exp}=Math, TAU=2*PI;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)), mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>clamp(x)**2*(3-2*clamp(x)), arch=x=>x>0&&x<1?sin(PI*x):0;
const rnd=(a,b)=>a+(b-a)*random(), pick=a=>a[floor(random()*a.length)];
let W,H,U,tall,dpr,time=0,dt=0,quiet=false,rest=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function at(x,y,r=0,s=1,sy=s) { c.save(); c.translate(x,y); if(r)c.rotate(r); if(s!==1||sy!==1)c.scale(s,sy) }
function end(){c.restore()}
function stops(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function linear(x,y,u,v,...colors){return stops(c.createLinearGradient(x,y,u,v),colors)}
function grad(y,v,...colors){return linear(0,y,0,v,...colors)}
function ball(x,y,r,...colors){return stops(c.createRadialGradient(x,y,0,x,y,r),colors)}
function oval(x,y,w,h,fill,r=0,line=null,l=1){
  c.beginPath();c.ellipse(x,y,max(.01,w),max(.01,h),r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=l;c.strokeStyle=line;c.stroke()}
}
function halo(x,y,w,h,color){at(x,y,0,w,h);oval(0,0,1,1,ball(0,0,1,color,color.slice(0,7)+'00'));end()}
const paths=new Map();
function shape(path,fill,line,l=1){
  let p=path;
  if(typeof p==='string'){
    if(!paths.has(p))paths.set(p,new Path2D(p));
    p=paths.get(p);
  }
  if(fill){c.fillStyle=fill;c.fill(p,'evenodd')}
  if(line){c.strokeStyle=line;c.lineWidth=l;c.stroke(p)}
  return p;
}
function stroke(path,line,l){shape(path,null,line,l)}
function curve(x,y,u,v,a,b,line,width){
  c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(u,v,a,b); c.lineWidth=width; c.strokeStyle=line; c.stroke();
}
function star(x,y,r,color,rot=0){
  at(x,y,rot,r);
  shape('M0 -1.35 Q.11 -.1 .94 0 Q.1 .12 0 1.35 Q-.12 .1 -.94 0 Q-.13 -.1 0 -1.35',color);
  end();
}
const pollen=['#ffdd55','#ff8061','#ffbad3','#fff7cc','#70f4de'];
function flower(x,y,s,r=0,color='#ff7053'){
  at(x,y,r,s);
  const petal=grad(-15,0,'#fff6b8',color,'#e84a34');
  for(let i=0;i<5;i++){
    oval(0,-8,6.6,8.5,petal,0,'#bf522e75',.8);
    oval(-2,-12,1,2.4,'#fff8c299',.35);
    c.rotate(TAU/5)
  }
  oval(0,0,6,6,ball(-2,-3,8,'#ffffac','#ffcb21','#eb762b'),'0','#a85227aa',.8);
  end()
}
function leaf(x,y,s,r=0){
  at(x,y,r,s);
  shape('M0 0 Q-2 -26 33 -20 Q29 4 0 0',linear(0,-20,5,0,'#e0f64f','#7bcc3a','#199860'),'#256549',2);
  stroke('M0 0Q10 -12 23 -15','#348741',2); end()
}
function print(x,y,s,r,col){
  at(x,y,r,s);
  shape('M-12 5Q-11 0 -6 -3Q0 -7 6 -3Q13 1 12 7C11 15 -13 15 -12 5Z',col);
  for(let i=-1;i<=1;i++)oval(11*i,-12+5*abs(i),4.2,6.8,col,i*.51);
  end();
}
// Hand-lettered sign. Each letter can jump independently.
const letters = {
  D:'M4 6 Q5 1 23 1 C54 -1 68 13 68 40 Q68 82 12 79 Q4 79 4 73Z M29 24 L29 56 Q43 55 43 40 Q43 23 29 24Z',
  I:'M5 8 Q5 2 11 2 L27 1 Q34 1 33 9 L32 72 Q32 79 25 79 L10 79 Q3 79 4 72Z',
  N:'M4 9 Q4 2 11 2 L21 1 Q27 1 30 7 L45 37 L43 7 Q43 1 50 1 L62 1 Q68 1 68 7 L67 72 Q67 79 60 79 L49 79 Q43 79 40 73 L25 43 L27 72 Q27 79 21 79 L10 79 Q4 79 4 73Z',
  O:'M2 41 C2 12 15 0 37 0 C60 0 72 16 72 40 C72 68 58 80 37 80 C14 80 2 66 2 41Z M28 40 C28 64 46 64 46 40 C46 15 28 15 28 40Z',
  E:'M4 9 Q4 2 10 2 L55 1 Q61 0 61 6 L60 17 Q60 22 54 22 L29 22 L29 31 L48 30 Q53 30 53 35 L53 44 Q53 49 48 49 L29 49 L29 58 L55 57 Q61 57 61 63 L61 73 Q61 79 55 79 L10 79 Q4 79 4 72Z',
  C:'M63 14 L56 26 Q54 30 48 27 C23 11 20 68 48 54 Q54 50 57 55 L63 66 Q65 72 57 76 C31 89 2 74 2 41 C2 5 31 -8 57 4 Q67 8 63 14Z',
  H:'M4 7 Q4 1 10 1 H23 Q29 1 29 7 L29 29 H43 V7 Q43 1 49 1 H63 Q69 1 69 7 L68 73 Q68 79 62 79 H49 Q43 79 43 73 V50 H29 L29 73 Q29 79 23 79 H10 Q4 79 4 73Z'
};
let logo={x:0,y:0,s:1}, chime=-10;
function sign(){
  const {x,y,s}=logo; at(x,y,0,s);
  const gold=grad(2,80,'#ffffb1','#ffd453','#ff9921'), mint=grad(0,80,'#edffb1','#91efab','#37cdac');
  const word='DINOECHO', widths=[69,37,71,74,63,66,72,74];
  for(let pass=0;pass<4;pass++){
    let left=-282;
    for(let i=0;i<8;i++){
      const n=widths[i],mid=left+n/2,k=mid/270;
      const wave=arch((time-chime-i*.07)/.48);
      at(mid,12*k*k-14-wave*25,k*.125+[-.08,.04,-.05,.05,-.05,.04,.01,.095][i] +wave*.12);
      c.translate(-n/2,-40);
      const path=letters[word[i]];
      if(pass===0){c.translate(0,7);shape(path,'#114845','#114845',15)}
      if(pass===1)shape(path,'#23675b','#215a51',14);
      if(pass===2){c.translate(0,4);shape(path,i<4?'#b8571d':'#127872')}
      if(pass===3){
        const p=shape(path,i<4?gold:mint,'#fffcca',2.4);
        c.clip(p,'evenodd');
        oval(14,9,7,3,'#ffffece0',-.23);
        oval(24,7,1.8,1.7,'#ffffdf');
        oval(10,65,4.7,4.3,'#a6481926');
        oval(17,70,2,2,'#a6481926');
      }
      end();left+=n+(i===3?26:2);
    }
  }
  leaf(-34,-55,1.07,-.44);leaf(-40,-56,.76,-1.7);flower(10,-11,.82,time*.15,'#ff8366');
  end()
}

// The puppets face right in local coordinates. The head, chest, tail, arms,
// legs, eyelids and mouth all have their own pivots and follow-through.
const paints=[
  ['#fff8a0','#9defbc','#35c3a6','#078e87','#18666e','#2a8e93','#fff6ae','#e5c565'],
  ['#fff595','#ffca45','#ff9027','#e65a20','#9c4022','#e95828','#fff4ac','#fbbe51'],
  ['#ffdaff','#d9affb','#aa7adb','#7551b5','#563679','#7847ad','#ffe7cb','#f1b1a3'],
  ['#ffebb0','#ffb8a0','#ff7685','#d84861','#923953','#d34862','#fff2c3','#ffc385'],
  ['#fffda0','#c9ed56','#85cb3c','#4f9b3c','#38683e','#69a33e','#fffac2','#edc657']
];
const warmWhite='#fff8dc';
function skin(p,x,y,r){return ball(x,y,r,p[0],p[1],p[2],p[2],p[3])}
function horn(x,y,r,s){
  at(x,y,r,s);
  shape('M-16 0 Q-17 -21 1 -47 Q7 -54 8 -44 Q9 -25 16 -4 C24 12 -14 14 -16 0',linear(-10,-25,19,-12,'#fffced','#ffecb6','#da915c'),'#934d4f',2.4);
  stroke('M-10 -9 Q-7 -26 2 -39','#fffff8',3);end()
}
function eye(x,y,f,pose,side){
  const {p,blink,joy,lookX,lookY,sleep,surprise}=pose;
  at(x,y,side*.018,f);
  const a=clamp(1-blink-sleep),brow=-36-7*surprise+7*sleep;
  curve(-12,brow+side*2,0,brow-7,10,brow-side*3,p[4],4.6);
  if(a<.14){
    curve(-17,5,0,joy>.25?-11:20,16,5,'#402334',5);
    end();return
  }
  at(0,5*(1-a),0,1,a*(1+surprise*.07));
  oval(0,2,23.5,29,'#7c3a302f');oval(0,0,22.3,27.5,grad(-24,20,'#ead4c0','#fffdef','#fffdf3'),0,'#59312e',2.9);
  stroke('M-21 -10 Q-14 -30 3 -27 Q17 -26 22 -6','#422031',3.3);
  if(pose.kind===0||pose.kind===3){
    curve(15*side,-21,23*side,-21,26*side,-29,'#422031',3.3)
  }
  at(lookX*5-side*2,clamp(lookY*5,-5,4)-1);
  oval(0,0,16.9,22.2,grad(-16,21,'#2d1e2c','#482833','#af6030'),0,'#261e2b',1.8);
  oval(0,-2,14.7,18.3,grad(-17,17,'#271b30','#1d1422'));
  oval(-6*pose.dir,-10,6.6,6.4,'#fffef9');oval(6*pose.dir,7,3.2,3.2,'#fff6d8');oval(-3,17,4.7,1.3,'#ffb052ac',.2);
  end();end();end()
}
function grin(pose,y,w){
  const {open,sleep,kind,joy}=pose;
  at(10,y,0,w/42,1);
  if(sleep>.6){
    oval(0,2,6+sin(time*2),4+sin(time*2),'#603038'); end();return
  }
  const h=3+open*29+joy*5;
  const m=new Path2D();m.moveTo(-41,-4);m.bezierCurveTo(-24,10,19,10,41,-5);
  m.bezierCurveTo(25,7+h,-16,12+h,-41,-4);
  c.save();
  shape(m,'#542132','#542132',3.4);c.clip(m);
  oval(0,10+h*.85,25,11,'#ff7474');
  oval(-6,6+h*.85,10,4,'#ff9892');
  if(kind===1||kind===4){
    for(let i of [-1,1]){at(i*26,1);shape('M-7 -3 Q-4 23 5 9 L8 -5','#fff9d7');end()}
  }
  end();
  curve(-44,0,-44,-6,-37,-6,'#642f34',3.3);
  curve(39,-7,44,-6,44,-1,'#642f34',3.3);
  if(kind===1 && open<.4)shape('M-30 2 Q-25 20 -17 6',warmWhite,'#9b5039',1.5);
  end()
}
function crest(p,k){
  if(k===2){
    // Six petals make a protective, scalloped frill.
    at(-13,-12,-.1);
    for(let i=-3;i<=3;i++){
      at(0,0,i*.53);
      if(abs(i)<3) horn(0,-128,-.06,.53);
      end()
    }
    const shield=shape('M-86 49 Q-147 47 -130 -10 C-157 -36 -142 -79 -111 -80 Q-114 -133 -55 -121 Q-8 -171 37 -126 Q90 -140 102 -91 Q146 -82 127 -35 Q152 5 101 38 L0 68Z',linear(-50,-129,30,30,'#f9b7ed','#bb83e8','#7954b2','#562c89'),p[4],3);
    c.save(); c.clip(shield);
    for(let i=-3;i<=3;i++){
      at(-7,1,i*.53);
      const y=abs(i)===3?-115:abs(i)===2?-125:-133;
      at(0,y);
      shape('M-29 12 Q-3 -8 28 11 Q25 35 -3 56 Q-30 37 -29 12',grad(2,56,'#ffa595','#f36391','#ac3b80'),'#a14384',2);
      oval(0,18,8,7,'#ffe7a7'); oval(-13,15,3.4,3.4,'#ffe7a7'); oval(12,15,3.4,3.4,'#ffe7a7');
      end();end();
    }
    end();
    stroke('M-125 -60 Q-119 -68 -102 -68 Q-103 -117 -53 -109 Q-18 -152 34 -115','#ffe0ff9c',5);
    end()
  } else if(k===1){
    for(let i=0;i<4;i++){
      at(-89+27*i,-54-17*i+2*i*i,-.98+.24*i,1-i*.045);
      shape('M-20 1 C-28 -27 -36 -45 -22 -44 C2 -42 21 -20 20 1Z',grad(-45,0,'#ffbd50','#ff6840','#ce3422'),'#b14923',2.6);
      stroke('M-22 -37 Q-8 -35 2 -23','#ffdf74',4); end()
    }
  } else if(k===0){
    for(let j=0;j<3;j++){
      at(-67+j*22,-63-j*7,-.97+.39*j);
      shape('M-14 3 C-26 -34 4 -48 14 -8 L12 9',grad(-30,8,'#a4e793','#3eb49b','#277d8b'),p[4],2.5);
      end()
    }
  }
}
function face(pose){
  const {kind:k,p,joy,surprise,open,sleep}=pose;
  crest(p,k);
  const dome='M-105 24 C-124 -45 -86 -92 -29 -97 C-2 -101 21 -95 36 -90 C87 -82 102 -56 102 -12 C136 42 79 87 5 85 C-49 86 -99 72 -105 24Z';
  shape(dome,skin(p,-32*pose.dir,-88,187),p[4],2.7);
  stroke('M-99 -23 Q-85 -84 -20 -90',p[0]+'89',5.3);
  // Fine scales, freckles, cheek glow.
  for(const [x,y,a] of [[-90,-34,6],[-84,-51,4],[-95,-18,3.7],[-25,-80,5],[-10,-83,3],[8,-79,6],[23,-76,3]])
    oval(x,y,a,.75*a,p[5]+'73',-.2);
  for(const side of [-1,1]){
    const x=side*71+3;
    halo(x,24,31,18,'#ff615697');
    oval(x,25,15,7,'#ff796983',-.2*side);
    for(let i=-1;i<=1;i++)oval(x+i*7,19+abs(i)*3,2.4,2.1,'#fff8d5be');
  }
  const eyeY=k===1?-20:-17;
  eye(-48,eyeY,k===2?1.06:1,pose,-1);
  eye(55,eyeY-1,.92,pose,1);
  if(k===2){
    horn(-66,-59,-.34,.99);horn(59,-61,.21,.9)
  }
  if(k===3){beak(pose);return}
  at(3,-open*2);
  // A soft muzzle mixes the skin colour into the vanilla chin.
  const pad='M-66 37 C-64 10 -35 4 -7 5 Q6 3 22 5 C55 3 85 11 85 38 C84 65 52 83 9 83 Q-53 83 -66 48Z';
  shape(pad,grad(5,86,p[1],p[6],p[6],p[7]));
  stroke('M-53 23 Q-44 10 -20 11','#fffbe883',4);
  for(let i of [-1,1]){
    oval(10+i*20,24,5,4,'#fff5b4',.2*i);
    oval(10+i*20,22,5.1,3.8,p[4],.34*i)
  }
  if(k===2)horn(10,18,.1,.76);
  grin(pose,39,k===1?45:k===0?36:39);
  end();
  if(k===0){leaf(-83,-52,.98,-2.16);flower(-86,-56,1.58,.22+joy*.7,'#ff8369')}
  if(k===4){
    leaf(-13,-90,1.1,-.28+joy*.24);leaf(-6,-91,.85,-1.69);
    shape('M-54 -84 Q-54 -126 -11 -125 Q33 -128 50 -92 L19 -95 L4 -79 L-16 -96 L-34 -80Z',
      grad(-122,-86,'#fffdf2','#ffe8b9','#eac283'),'#874128',3);
    oval(-9,-115,9,7,'#88bd4d');oval(28,-105,6,6,'#88bd4d')
  }
}
function tail(p,k,wag){
  at(-47,-88,wag);
  const tip='M12 38 C-58 52 -146 22 -154 -47 C-155 -58 -145 -59 -139 -50 Q-99 -3 -12 -36Z';
  if(k===1){
    for(let i=0;i<4;i++){
      at(-116+25*i,-28+3*sin(i),-.75+i*.16,.58+.12*i);
      shape('M-16 2 Q-19 -21 -7 -28 Q3 -32 18 2L8 16Z',grad(-28,3,'#ffb345','#f05831'),'#ae4528',3);end()
    }
  }
  shape(tip,grad(-49,31,p[1],p[2],p[2],p[3]),p[4],2.6);
  for(let i=0;i<3;i++)oval(-119+i*24,-12+i*4,4+2*i,4+1.6*i,p[5],.3);
  stroke('M-141 -41 Q-124 -15 -95 -12',p[0]+'91',4);
  end()
}
function leg(p,x,y,r,far,big){
  at(x,y,r,big?1.12:.9,1);
  const form='M-33 -69 Q-34 -103 0 -105 Q34 -104 30 -66 L26 -28 Q50 -17 43 -2 Q40 4 -23 2 Q-39 1 -36 -15Z';
  shape(form,linear(-33,-39,40,-23,far?p[3]:p[2],far?p[2]:p[1],far?p[3]:p[2],p[3]),p[4],2.6);
  if(!far){
    oval(-5,-52,25,27,ball(-2,-49,26,p[0]+'64',p[0]+'00'));
    stroke('M-30 -64 Q-31 -86 -17 -95',p[0]+'9d',4);
    for(const [x,y,a] of [[-21,-67,4],[-14,-75,6],[-8,-63,3]])
      oval(x,y,a,a*.82,p[5]+'73',-.2);
    curve(-23,-24,-11,-20,1,-23,p[4]+'44',2)
  }
  for(let i=0;i<3;i++){
    at(1+i*14,-2+sin(i)*1.3,0,1-.08*i);
    shape('M-8 0C-8 -18 7 -16 8 -1Q3 2 -8 0',grad(-13,1,warmWhite,p[7]),p[4]+'aa',1.5);
    end()
  }
  if(far)shape(form,'#442e511e');
  end()
}
function arm(p,x,y,r,far){
  at(x,y,r,far?.86:1);
  shape('M-15 -1 C-16 19 -3 47 20 49 Q31 50 30 39 Q44 36 37 26 Q41 14 29 13 L18 13 Q13 -16 1 -16',linear(-8,-5,14,47,far?p[3]:p[2],far?p[2]:p[1],p[3]),p[4],2.4);
  curve(13,25,27,18,31,26,p[4],2);curve(19,34,25,30,31,39,p[4],2);end()
}
function trunk(p,k){
  if(k===1){
    shape('M-74 -114 Q-58 -196 12 -201 C75 -203 103 -110 75 -58 Q55 -12 -11 -25 Q-90 -28 -74 -114',skin(p,-20,-155,158),p[4],3);
    shape('M37 -168 C79 -170 92 -91 65 -52 Q37 -16 -12 -35 C-63 -56 -28 -149 37 -168',linear(0,-145,27,-26,p[7],p[6],p[7]));
    for(let i=0;i<4;i++)curve(-20,-103+i*15,17,-83+i*15,65,-97+i*14,'#dc82352f',2.8);
  } else {
    oval(-18,-87,102,72,skin(p,-41,-156,149),0,p[4],2.7);
    oval(-7,-57,72,38,grad(-100,-22,p[2],p[6],p[7]));
  }
  let x=k===1?-62:-100;
  for(let i=0;i<6;i++)oval(x+i*10,(k===1?-109:-102)+sin(i*4)*10,5+(i%3)*1.6,5+(i%3),p[5]+'94');
}
function longNeck(p,x,y){
  const outer=new Path2D();
  outer.moveTo(-38,-94); outer.bezierCurveTo(9,-133,x-74,y+78,x-53,y-2);
  outer.lineTo(x+34,y); outer.bezierCurveTo(x+50,y+97,85,-91,53,-62);
  shape(outer,linear(-4,-192,72,-179,p[2],p[1],p[3]),p[4],2.6);
  const bib=new Path2D();
  bib.moveTo(-1,-55);bib.bezierCurveTo(39,-129,x-31,y+60,x+5,y+22);bib.lineTo(x+33,y+1);
  bib.bezierCurveTo(x+45,y+78,84,-98,50,-61);bib.quadraticCurveTo(26,-32,-1,-55);
  shape(bib,grad(y,-37,p[7],p[6],p[6],p[7]));
  c.save();c.clip(bib);
  for(let i=0;i<6;i++)curve(-20,y+94+16*i,32,y+118+16*i,81,y+98+16*i,'#d99b4452',2);
  end();
}


// Interpolation is by elapsed time, so even a stop halfway through a loop survives.
function pointAt(a,t){
  const pts=a.pts;
  if(!pts.length)return {x:0,y:0};
  let i=1;
  while(i<pts.length&&pts[i].t<t)i++;
  if(i===pts.length)return pts[i-1];
  const p=pts[i-1],q=pts[i],u=clamp((t-p.t)/max(.001,q.t-p.t));
  return {x:mix(p.x,q.x,u),y:mix(p.y,q.y,u)};
}
function gesture(a,t){
  const q=pointAt(a,t),f=min(2.4,152/a.extent)*(1-ease((t-a.length)/.46));
  return {x:q.x*f,y:q.y*f};
}
const homeX=[37,21,30,18,18],homeY=[-303,-231,-157,-165,-163],headScale=[.88,1,.95,.8,.86];
function poseFor(d){
  if(d.move&&time-d.move.start>(d.move.a.length||0)+1.4)d.move=null;
  const k=d.id,m=d.move,a=m?.a,age=m?time-m.start:100,dance=a?.draw;
  const sleeping=d.sleep, dir=d.dir,p=paints[k],phase=k*1.83;
  const breath=sin(time*(sleeping?2:2.9)+phase);
  d.nap=mix(d.nap,+sleeping,1-exp(-dt*7));
  const nap=d.nap, f=(1-nap)*(reduce?.52:1);
  const twist=sin(time*1.85+phase)*f;
  let bob=0,bend=0,tilt=0,foot=0,jump=0,dx=0,dy=0,wag=0,wave=0,squish=0;
  let joy=0,open=.06,surprise=0;
  if(m&&age>=0&&!sleeping){
    const t=age, power=(k===0?.85:k===2?.94:k===3?.58:k===4?1.26:1)*(m.direct?1:1.04);
    const pop=arch(t/.33),pre=arch(t/.14);
    joy=arch(t/.65);surprise=pop;
    if(dance){
      const q=gesture(a,t);
      dx=q.x*dir;dy=q.y;
      tilt=dx*.003+dy*.0009;wave=.8*arch(t/(a.length+.37)); wag=.002*dy;
      joy=wave;open=.08+wave*.74;
    }else if(a.type===0){
      const lift=arch(t/.32),land=arch((t-.30)/.2),spring=arch((t-.43)/.28);
      foot=lift*52; tilt=lift*.14-land*.14; bend=lift*13;
      squish=land*.15-lift*.055-spring*.04;open=lift*.54+land;
      wave=lift;wag=lift*.32-land*.29;
    }else if(a.type===1){
      jump=arch((t-.12)/.51)*88*power;foot=-jump*.19;
      squish=pre*.16+arch((t-.59)/.19)*.17-jump*.001;
      tilt=-jump*.0025;wave=jump*.017;open=joy*.76;wag=-pop*.27;
    }else if(a.type===2){
      const shake=sin(15*t)*arch(t/.84);
      bend=shake*43; tilt=shake*.39;wag=.6*shake;wave=1.5*joy;
      squish=.07*pop;open=.52*joy;foot=shake*19;
    }else{
      const dip=arch(t/.85);
      bob=61*dip;tilt=.46*dip;bend=-30*dip;
      wave=1.95*dip;wag=.52*dip;open=.15+dip*.8;squish=.13*dip;foot=23*dip;
    }
  }
  if(age>1.3&&(!dance||age>a.length))open=[.16,.36,.065,.22,.38][k]+.035*breath;
  const wind=arch((time-d.achoo)/.3),sneeze=arch((time-d.achoo-.29)/.37);
  const bonk=arch((time-d.catchAt)/.32),chew=arch((time-d.chomp)/1.2);
  if(!sleeping){
    bob+=35*bonk+61*sneeze-23*wind;
    tilt+=sneeze*.35-wind*.31;
    squish+=bonk*.05+sneeze*.055;
    wave+=wind+sneeze;joy+=sneeze+chew;
    open=max(open,wind*.86,sneeze,chew*(.47+.4*cos(25*time)));
    if(fruit?.target===d&&fruit.hops===2)open=max(open,ease((time-fruit.t-.45)/.28))
  }
  const ground=sin(phase+time*2)*f;
  const low=nap*(k===0?103:k===1?52:24);
  const hx=homeX[k]+twist*4+bend*f*.62+dx*f*(k===0?.64:.3);
  const hy=homeY[k]+breath*4+low+bob*f+dy*f*(k===0?.39:.18);
  const cx=(bend*.55+dx*(k===0?.19:.42))*f+ground*2.7;
  const cy=-jump*f+dy*f*.3+(1+breath)*1.5;
  const sx=1+squish*f*.66+nap*.055,sy=1-squish*f-nap*.11;
  const blink=max(arch(((time+phase)%4.15)/.165),bonk*1.7,sneeze*2,chew*1.2);
  const px=d.x+(cx+hx*sx)*d.s*dir,py=d.y+(cy+hy*sy)*d.s;
  const look=getFocus(d);
  const pose={dir,p,kind:k,sleep:nap,blink,joy,open:clamp(open),surprise,
    lookX:clamp((look.x-px)/(d.s*153),-1,1)*dir,lookY:clamp((look.y-py)/(d.s*192),-1,1),
    hx,hy,px,py,cx,cy,sx,sy,foot:foot*f,tilt:twist*.051+tilt*f+nap*.19,
    wag:twist*.11+wag*f-nap*.24,wave:ground*.12+wave*f,head:headScale[k],jump};
  d.pose=pose;
  return pose
}
function shade(d){
  const p=d.pose;
  at(d.x,d.y,0,d.s*d.dir,d.s);
  c.globalAlpha*=1-p.jump*.004;
  halo(10,4,187,37,'#72342375');halo(0,0,124,19,'#77331eaa');
  if(p.jump<20){
    c.globalAlpha*=1-p.jump/20;
    for(const x of (d.id===1?[-37,45]:[-84,26,63])){
      if(x<40&&p.foot>6)continue;
      halo(x,0,54,10,'#752d20a3')
    }
  }
  end()
}
function puppet(d){
  const k=d.id,po=d.pose,{p,dir,hx,hy,cx,cy,sx,sy,foot,wave,tilt,wag}=po;
  if(k===3){flyer(d);return}
  at(d.x,d.y,0,d.s*dir,d.s);
  at(cx,cy-5,0,sx,sy);
  tail(p,k,wag);
  if(k===4)plates(p,wag);
  const tallBody=k===1;
  leg(p,tallBody?38:-69,-4+min(0,foot),.035,true,tallBody);
  if(!tallBody)leg(p,61,-4+min(0,foot),.08,true,false);
  if(tallBody)arm(p,66,-132,-.68-wave,true);
  trunk(p,k);
  if(k===0)longNeck(p,hx,hy);
  leg(p,tallBody?-37:-87,-max(0,foot),-.04+foot*.005,false,tallBody);
  if(!tallBody)leg(p,21,-max(0,foot),.02+foot*.006,false,false);
  if(tallBody)arm(p,-26,-139,-wave*.96,false);
  halo(hx,hy+po.head*68,87*po.head,30,'#50242365');
  at(hx,hy,tilt,po.head);
  face(po);
  end();end();end();
}
function hitPuppet(d,x,y){
  const po=d.pose,dx=(x-d.x)/d.s*d.dir,dy=(y-d.y)/d.s;
  if(!po)return false;
  if(d.id===3&&abs(dx)<202&&abs(dy+112)<67)return true;
  return ((po.px-x)/(d.s*123))**2+((po.py-y)/(d.s*121))**2<1 ||
    ((dx-po.cx+9)/119)**2+((dy-po.cy+91)/106)**2<1 ||
    (d.id===0&&abs(dx-23)<51&&dy>-293&&dy<-65)||
    (dx<-65&&dx>-200&&abs(dy+90)<42)
}

// Touch-driven foley. No recordings, steady beat or backing track.
const sound=(()=>{
  let ac,out,noise,limiter,muted=false;
  function channel(){
    out=ac.createGain();out.gain.value=muted?0:.78;out.connect(limiter)
  }
  function enable(){
    if(!window.AudioContext&&!window.webkitAudioContext)return;
    try{
      if(!ac||ac.state==='closed'){
        ac=new (window.AudioContext||window.webkitAudioContext)();
        limiter=ac.createDynamicsCompressor();
        limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=5;
        limiter.attack.value=.003;limiter.release.value=.15;
        limiter.connect(ac.destination);
        channel();
        noise=ac.createBuffer(1,ac.sampleRate*.65,ac.sampleRate);
        const data=noise.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=random()*2-1;
        const prime=ac.createBufferSource();
        prime.buffer=ac.createBuffer(1,1,ac.sampleRate);prime.connect(out);prime.start();
      }
      if(ac.state!=='running')ac.resume().catch(()=>{});
    }catch{}
  }
  function volume(mute){
    muted=mute;
    if(out)hush()
  }
  function voice(hz,to,dur,vol,x=.5,wait=0,type='sine',attack=.009){
    if(!ac||muted||!out)return;
    const t=ac.currentTime+wait;
    const v=ac.createGain(),p=v.gain;
    p.setValueAtTime(.00001,t);p.exponentialRampToValueAtTime(max(.0001,vol),t+attack);
    p.exponentialRampToValueAtTime(.00001,t+dur);
    if(ac.createStereoPanner){
      const pan=ac.createStereoPanner();pan.pan.value=clamp(x*1.25-.625,-1,1);v.connect(pan);pan.connect(out)
    }else v.connect(out);
    if(type==='air'){
      const src=ac.createBufferSource(),filter=ac.createBiquadFilter();filter.type='bandpass';
      src.buffer=noise;filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(to,t+dur);
      src.connect(filter);filter.connect(v);src.start(t);src.stop(t+dur);
    }else{
      const osc=ac.createOscillator();osc.type=type;
      osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(to,t+dur*.54);
      osc.connect(v);osc.start(t);osc.stop(t+dur+.02);
    }
  }
  // The pitches share a pentatonic set. Each animal has its own resonances.
  const scale=[196,220,261.63,329.63,392,440,523.25,659.26,784,880,1046.5];
  function chirp(i,type,x,g=1){
    const freq=scale[[3,0,2,6,5][i]+type];
    // Each gesture gets the same pitch relationships on the way back,
    // voiced as a whistle, a hollow knock, a coo, a trill, or a squeak.
    const f=freq*(i===2?.75:1);
    if(i===0){
      voice(f*.79,f,.56,.14*g,x,0,'sine',.045);
      voice(f*1.4,f*2,.31,.043*g,x,.026);
      voice(f*2.8,f*1.2,.39,.042*g,x,0,'air',.047);
    }else if(i===1){
      voice(f*1.1,f,.31,.19*g,x);
      voice(f*2.62,f*2,.18,.074*g,x,0,'triangle');
      voice(1270,340,.125,.11*g,x,0,'air');
    }else if(i===2){
      voice(f*1.52,f,.53,.18*g,x,0,'sine',.025);
      voice(f*2.5,f*1.5,.39,.054*g,x,.082,'triangle');
    }else if(i===3){
      voice(f*.82,f*1.17,.23,.076*g,x);
      voice(f*1.19,f*1.5,.24,.051*g,x,.09);
    }else{
      voice(f*.63,f*1.08,.24,.12*g,x,0,'triangle');
      voice(f*1.1,f*.75,.18,.092*g,x,.096);
    }
    if(type===2)voice(f*1.8,f*1.36,.25,.055*g,x,.133);
    if(type===1)voice(f,f*2,.45,.065*g,x,.025,'sine',.04);
  }
  function step(x,g=1){
    voice(137,46,.55,.44*g,x,0,'sine',.005);
    voice(280,76,.28,.13*g,x,0,'triangle');
    voice(1100,110,.31,.25*g,x,0,'air');
    voice(740,152,.24,.055*g,x,.068,'air');
  }
  function plip(ix,x=.5,g=1){
    const f=scale[clamp(ix,0,10)];
    voice(f*.95,f,.54,.11*g,x);
    voice(f*2.5,f*2,.21,.03*g,x);
  }
  function bubbles(x,g=1){
    for(let i=0;i<4;i++){const f=rnd(220,650);voice(f,f*2.5,.16,g*.065,x,i*.035)}
  }
  function hush(){
    if(!ac||!out)return;
    const old=out;
    old.gain.cancelScheduledValues(ac.currentTime);old.gain.setTargetAtTime(0,ac.currentTime,.015);
    // Disconnect scheduled tails too. A new tap gets a fresh channel immediately.
    channel();
    setTimeout(()=>old.disconnect(),160);
  }
  return {enable,volume,chirp,plip,bubbles,step,hush,voice,get muted(){return muted}};
})();

const particles=[],ripples=[],traces=[];
let vent={x:0,y:0,s:1},hic=-10;
const inks=['#188a82','#ef7928','#9150b9','#ea5367','#61953a'];
function scatter(x,y,n,what='dust',force=1,ink){
  const count=reduce?Math.ceil(n*.38):n;
  for(let i=0;i<count;i++){
    const floral=what==='flower';
    const speed=force*rnd(.65,1.3);
    particles.push({x,y,vx:rnd(-165,165)*speed*U,vy:-rnd(floral?175:55,floral?430:235)*speed*U,
      g:(floral?518:480)*U,s:rnd(.53,1.27)*U*sqrt(force),r:rnd(0,TAU),w:rnd(-6,6),age:0,
      life:rnd(.65,1.18)*(floral?2.45:1),what,ink:ink||pick(pollen)})
  }
  if(particles.length>390)particles.splice(0,particles.length-390)
}
function ring(x,y,r=1,col='#fffeed',flat=false){
  ripples.push({x,y,r:r*U,col,t:time,flat});
}
function floaters(){
  for(let i=ripples.length-1;i>=0;i--){
    const o=ripples[i],p=(time-o.t)/.72;
    if(p>=1){ripples.splice(i,1);continue}
    const r=o.r*(13+94*sqrt(p));
    at(o.x,o.y,0,1,o.flat?.22:1);c.globalAlpha=(1-p)**2;
    oval(0,0,r,r,null,0,o.col,6*U);end()
  }
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i],a=p.age+=dt;
    if(a>=p.life){particles.splice(i,1);continue}
    p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*p.w;
    const f=clamp(3-3*a/p.life);
    at(p.x,p.y,p.r,p.s*f);c.globalAlpha*=f;
    if(p.what==='flower')flower(0,0,1,0,p.ink);
    else if(p.what==='dust')oval(0,0,13,9,ball(0,0,14,'#fffadaea','#f7bc8300'));
    else if(p.what==='water'){
      oval(0,0,6,9,'#73deedc9',0,'#e1ffff',1.8);oval(-1,-3,2,2,'#fff')
    }else if(p.what==='leaf')leaf(0,0,.7);
    else if(p.what==='heart')shape('M0 13 C-37 -9 -7 -23 0 -8 C11 -25 32 -9 0 13','#ff7685','#fff5c3',2);
    else star(0,0,11,p.ink);
    end()
  }
}
function puff(x,y,s){
  at(x,y,0,s);c.globalAlpha*=.78;
  halo(0,0,36,23,'#fffcedf7');
  for(let i=-1;i<=1;i++)oval(15*i,-7+abs(i)*6,12,10,'#fff6deca');
  end()
}
function mountains(){
  const T=time*.8,age=time-hic;
  const {x,y,s}=vent;
  const power=arch(age/.24),f=arch((age-.18)/.52);
  at(x,y,0,s);
  const a=T*.58%1,b=(a+.5)%1;
  for(const u of [a,b]){
    c.save();c.globalAlpha=sin(u*PI)*.69;
    puff(38*u+sin(u*13)*8,-15-87*u,u+.46);end()
  }
  // The volcano has been practising its very serious face.
  at(0,85+power*7-f*8,0,1+power*.18,1-power*.24);
  for(let j of [-1,1]){
    halo(j*53,6,18,8,'#ff8368b9');
    curve(j*34-9,-14,j*34,-17,j*34+9,-14,'#6e463d',3);
    if(f>.1||T%5>4.8||quiet)curve(j*35-8,-2,j*35,8,j*35+8,-2,'#5b3738',4);
    else {
      oval(j*35,0,5.3,7.3,'#553336');
      oval(j*35-1,-3,1.9,1.9,'#fffadd')
    }
  }
  if(f>0)oval(0,7,8*f+3,9*f+1,'#753539');
  else curve(-8,8,0,10,8,8,'#5a3736',3);
  end();end();
  const lake=tall?.457:.587,falls=tall?.774:.826;
  for(let i=0;i<55;i++){
    const u=(i*.382+.04+T*.004)%.89+.047;
    const y=lake+sin(i*35+T*.59)*(tall?.022:.021);
    const alpha=sin(2*T+i*23)**6;
    if(alpha>.03){
      c.globalAlpha=alpha*.94;
      oval(u*W,y*H,(3+alpha*8)*U,1.1*U,'#ffffeb');
      if(i%5===1)star(u*W,y*H,6*U,'#fffce7')
    }
  }
  c.globalAlpha=1;
  for(let i=0;i<23;i++){
    const u=(T*(1.14+i%4*.11)+i*.63)%1;
    const x=(falls+(tall?.041:.03)*(1-u)+.023*sin(i*34))*W;
    const y=(lake-(tall?.119:.164)+(tall?.098:.148)*u)*H;
    c.globalAlpha=.5*arch(u);
    oval(x,y,1.7*U,7*U,'#f1ffff',.34);
  }
  c.globalAlpha=1;
  for(let i=0;i<26;i++){
    const x=(.5+.47*sin(i*14+T*.065))*W,y=(.42+.32*cos(i*3+T*.11))*H;
    const bright=.5+.5*sin(i+T*1.52);
    c.globalAlpha=bright*.87;
    halo(x,y,9*U,9*U,'#fffeca9a');oval(x,y,2*U,2*U,'#fffacf')
  }
  c.globalAlpha=1
}
function erupt(n=20){
  hic=time;
  scatter(vent.x,vent.y,n,'flower',1.08);scatter(vent.x,vent.y,12,'star',1.2);
  sound.voice(175,76,.47,.29,.34,0,'triangle');
  sound.voice(220,670,.26,.16,.34,.105);
  sound.bubbles(.32,.68)
}
function ribbon(points,col,alpha=1){
  if(points.length<2)return;
  c.save();
  c.globalAlpha*=alpha;
  c.beginPath();for(const p of points)c.lineTo(p.x,p.y);
  c.lineWidth=12*U;c.strokeStyle='#fffbda';c.stroke();c.lineWidth=6*U;c.strokeStyle=col;c.stroke();
  const last=points[points.length-1];
  star(last.x,last.y,18*U,'#fff8c6',time*3);
  oval(last.x,last.y,5*U,5*U,col);
  end()
}
// Each friend draws an exact, scaled copy. Fit the whole gesture into
// a patch of air above the eyes. Screen orientation never changes its shape.
function echoRibbon(d,a){
  let xmin=0,xmax=0,ymin=0,ymax=0;
  for(const p of a.pts){
    xmin=min(xmin,p.x);xmax=max(xmax,p.x);ymin=min(ymin,p.y);ymax=max(ymax,p.y)
  }
  const scale=d.s*min(3,180/max(1,xmax-xmin),116/max(1,ymax-ymin));
  const top=(d.pose?.py??d.y)-[99,116,146,73,109][d.id]*d.s;
  const x=d.x+homeX[d.id]*d.s*d.dir-(xmin+xmax)*.5*scale;
  const y=max(U*25-ymin*scale,top-ymax*scale-10*U);
  traces.push({a,start:time,x,y,scale,col:inks[d.id]})
}
function trails(){
  for(let i=traces.length-1;i>=0;i--){
    const r=traces[i],u=time-r.start;
    if(u>r.a.length+.72){traces.splice(i,1);continue}
    const points=[];
    for(const p of r.a.pts){
      if(p.t>u)break;
      points.push({x:r.x+p.x*r.scale,y:r.y+p.y*r.scale})
    }
    const p=pointAt(r.a,u);
    points.push({x:r.x+p.x*r.scale,y:r.y+p.y*r.scale});
    ribbon(points,r.col,1-ease((u-r.a.length)/.72))
  }
  for(const ptr of fingers.values())if(ptr.a.draw)ribbon(ptr.a.pts.map(p=>({x:ptr.x+p.x*U,y:ptr.y+p.y*U})),inks[ptr.a.lead])
}
function zeds(d){
  const po=d.pose;
  for(let i=0;i<3;i++){
    const u=(time*.44+i/3)%1;
    at(po.px+(77+21*sin(u*6))*d.s,po.py-(40+139*u)*d.s,.27-.42*u,(.5+u)*d.s);
    c.globalAlpha=sin(u*PI);
    stroke('M-8 -10 H9 L-9 10 H9','#424466',9);stroke('M-8 -10 H9 L-9 10 H9','#ffefc0',4);end()
  }
}
function landscapeHit(x,y){
  if(abs(x-logo.x)<300*logo.s&&abs(y-logo.y)<61*logo.s)return 'title';
  if(abs(x-vent.x)<127*vent.s&&abs(y-vent.y-55*vent.s)<101*vent.s)return 'crater';
  const edge=tall?.057:.097;
  if(x/W<edge||x/W>1-edge)return 'bush';
  if(abs(y/H-(tall?.456:.587))<.035 || x/W>.72&&x/W<.92 && y/H>(tall?.317:.39)&&y/H<.56)return 'water';
  if(x/W<.122||x/W>.88)return 'bush';
  if(y/H<(tall?.45:.56))return 'sky';
  return 'sand'
}
function touchWorld(key,x,y){
  if(key==='crater'){erupt();say('hic')}
  if(key==='title'){
    chime=time;scatter(x,y,10,'leaf');say('title');
    for(let i=0;i<8;i++)later(.07*i,()=>sound.plip((i+2)%8+1,.32+i*.05,.54),'gag')
  }
  if(key==='bush'){
    playFern(x,y);scatter(x,y,10,'flower',.7);say('flowers');
    if(++shells%2===1){
      serve(x,y);say('catch')
    }else {
      const d=dinos[x<W/2?0:2];d.hat={start:time,fromX:x,fromY:y};say('crown')
    }
  }
  if(key==='water'){
    scatter(x,y,15,'water');sound.bubbles(x/W);ring(x,y,1.3,'#ccfffd',true);say('water');
    leap(x,3);bubble(x,y,4)
  }
  if(key==='sky'){
    scatter(x,y,9,'star');say('sky');
    if(!reduce&&!show)flyTo(x,y)
  }
  if(key==='sand'){putFoot(x,y,rnd(-.43,.43));scatter(x,y,9);ring(x,y,1,'#fff0c4',true);say('sand')}
  sound.plip(floor(9-7*y/H),x/W)
}
function drawTrack(){
  const {x,y,u}=track;
  at(x,y,0,u);
  const n=memory.length;
  bloomBadge();
  for(let i=0;i<8;i++){
    const pos=(i-3.5)*43,y=i%2?7:-5,col=i<n?inks[memory[i].lead]:'#a75a31';
    const beat=memory[i]&&memory[i]===pulse?arch((time-pulsed)/.47):0;
    if(beat)halo(pos,y-11*beat,34*beat,34*beat,'#fffcdfff');
    at(pos,y-12*beat,i%2?1.82:1.26,.87+beat*.4);
    c.globalAlpha=n<=i?.23:1;
    print(0,2,1.08,0,'#fff3c9');
    print(0,0,1,0,col);
    if(memory[i]?.draw)stroke('M-6 4Q-4 -1 0 4T6 4','#fffbda',2.4);
    end()
  }
  if(n){
    at(205,0,-.08,.96+.05*sin(time*4));
    oval(0,3,26,26,'#984d27');
    oval(0,0,26,26,grad(-24,22,'#ffeb89','#ffb523','#f68124'),0,'#fff3bb',3);
    shape('M-7 -12 Q-9 -13 -9 -9 L-9 10 Q-9 14 -5 12 L13 2 Q16 0 13 -2Z','#77401f');
    end()
  }
  end()
}

// In nap mode even the volcano dozes off. The fireflies never make a sound.
function evening(){
  rest=mix(rest,quiet?1:0,1-exp(-dt*(quiet?1.65:4)));
  if(rest<.01)return;
  c.save();
  c.globalAlpha=rest;
  c.fillStyle=grad(0,H,'#261755ac','#62346774','#33205791');
  c.fillRect(0,0,W,H);
  for(let i=0;i<42;i++){
    const u=time*.45+i*78.23,amp=.5+.5*sin(u*3.4);
    const x=(.5+.49*sin(1.38*i+.11*sin(u)))*W;
    const y=(.46+.36*cos(12*i+.15*sin(u*2)))*H;
    c.globalAlpha=rest*amp;
    halo(x,y,22*U,22*U,'#ffe4679c');
    oval(x,y,3.8*U,3.8*U,'#ffec7f');oval(x,y,2*U,2*U,'#fffde2')
  }
  end()
}

// Shells and young performers share their position, colour and hit target.
function positionChicks(){
  for(const d of dinos.slice(3)){
    const flying=d.id===3;
    const age=time-d.born;
    const rise= d.egg ? 0 : ease(age/(flying?1.12:.45));
    d.nestX=W*(flying?(tall?.864:.854):(tall?.137:.146));
    d.nestY=H*(tall?.771:.866);
    d.nestS=U*(tall?1.18:1.04);
    let x,y;
    if(flying){
      const glide=reduce||d.sleep?0:1;
      x=W*((tall?.715:.735)+glide*.034*sin(time*.95));
      y=H*(tall?.352:.286)+13*U*glide*sin(time*3.1);
      if(d.sleep){
        x=mix(x,d.nestX,d.nap);
        y=mix(y,d.nestY,d.nap);
      }
    }else{
      x=W*(tall?.165:.14);
      y=H*(tall?.79:.894);
    }
    d.x=mix(d.nestX,x,rise);
    d.y=mix(d.nestY,y,rise)-(reduce?0:arch(rise))*U*(flying?72:112);
    d.s=U*(flying?.56:.59)*(.78+rise*.22);
    if(flying&&rise>0&&rise<1)d.x-=sin(rise*PI)*.084*W;
  }
}
function drawEgg(d){
  const k=d.id,p=paints[k],u=d.nestS;
  const age=time-d.crack,wiggle=quiet?0:arch((time+k*4.8)%6/.88)*sin(time*19);
  const hop=arch(age/.55);
  const birth=d.egg?0:ease((time-d.born)/.75);
  if(birth>=1)return;
  at(d.nestX,d.nestY,0,u);
  c.globalAlpha=1-birth;
  halo(0,0,99,19,'#7136238a');
  for(const side of [-1,1]){
    at(0,0,0,side,1);
    leaf(20,-12,1.44,.14+wiggle*.06);
    leaf(25,1,1.4,-.54+wiggle*.12);end()
  }
  oval(0,-12,62,18,grad(-28,3,'#c57632','#864228'),'0','#6d492a',2);
  if(d.egg){
    at(0,-8-hop*15,wiggle*.14+hop*sin(age*34)*.3,1+hop*.09,1-hop*.07);
    const shell='M-42 -34 C-42 -69 -18 -103 0 -103 C22 -103 42 -68 42 -34 C42 16 -42 16 -42 -34Z';
    const cut=shape(shell,ball(-14,-83,90,'#fffef2','#fff6cf','#ffdea0','#df975b'),'#854732',2.8);
    c.save();c.clip(cut);
    for(const [x,y,s] of [[-25,-64,10],[14,-83,8],[36,-46,10],[-5,-41,12],[-34,-20,8],[16,-6,9],[7,-62,3]])
      oval(x,y,s*.94,s*1.1,p[2],.4);
    end();
    stroke('M-27 -77Q-17 -96 -5 -97','#fffdf2',5);
    if(d.crack>=0)stroke('M-39 -45 L-22 -36 L-14 -52 L5 -35 L21 -46 L28 -37 L40 -51','#7c492c',3.3);
    const glint=arch((time*.65+k*.55)%2);
    star(24,-87,glint*13,'#fffef4',time);
    end()
  }
  for(let i=0;i<4;i++){
    const y=-15+4*i;
    curve(-53-i*2,y,0,15+i*3,53+i*2,y-1,i%2?'#96582b':'#e09a47',6);
    curve(-51-i*2,y-2,0,13+i*3,54+i*2,y-3,'#ffd678',2)
  }
  leaf(-31,5,.9,2.95);leaf(21,8,.95,.3);
  flower(-40,1,.75,-.3,p[1]);flower(38,1,.63,.1);
  end()
}
function crack(d){
  if(!d.egg)return;
  if(time-d.crack<.65){hatch(d);return}
  d.crack=time;
  sound.voice(940,270,.1,.23,d.x/W,0,'triangle');
  sound.voice(690,420,.15,.13,d.x/W,.157,'triangle');
  scatter(d.x,d.y-65*d.nestS,9,'star',.72);
  later(.52,()=>hatch(d),'birth');
}
function hatch(d){
  if(!d.egg)return;
  d.egg=false;d.sleep=false;d.born=time;quiet=false;
  scatter(d.x,d.y-25*d.s,15,'flower',.68);
  scatter(d.x,d.y-40*d.s,13,'star',1);
  sound.bubbles(d.x/W,.84);sound.chirp(d.id,1,d.x/W);
  if(!show)say(d.id===3?'fly':'tiny');
  attend(d.x,d.y-70*d.s);
  labels();placePerformer(d)
}
function wing(side,po){
  const {p,wave,sleep,joy}=po;
  const fold=.36*sin(time*13)+.18*joy+wave*.33;
  at(41*side,-100,side*(fold*(1-sleep)+1.2*sleep-.17),side,1);
  shape('M-8 -8 Q54 -80 155 -35 Q109 -19 106 29 Q74 15 64 53 Q29 34 8 68Z',
    linear(10,-61,30,54,'#fff1c8','#ffac6e','#ff7991'),p[4],3.7);
  stroke('M2 -12 Q53 -64 150 -35 M49 -31 Q69 -7 64 50 M70 -35 Q95 -24 106 25',p[3],5);
  stroke('M0 -14 Q46 -68 143 -39',p[1],9);
  for(let i=0;i<4;i++)oval(40+i*18,-39-(i%3)*3,6,3,'#fffae7',-.17);
  end()
}
function flyer(d){
  const po=d.pose,{p,wave,tilt,dir,cx,cy,sx,sy,foot,hx,hy}=po;
  at(d.x,d.y,0,d.s*dir,d.s);
  at(cx,cy,tilt*.3,sx,sy);
  for(const side of [-1,1]){
    wing(side,po);at(side*25,-20+side*.42*foot,-side*.27,.57*side,.61);
    leg(p,0,44,0,false,false);end()
  }
  oval(0,-77,65,66,skin(p,-26,-123,114),0,p[4],3);
  oval(8,-66,46,49,grad(-119,-9,'#ffcc7b','#fff5cd','#ffcc7b'));
  at(hx,hy,tilt,po.head);
  shape('M-6 -57 Q-97 -146 -157 -101 Q-118 -77 -77 -9Z',linear(-60,-127,-133,-57,'#ffed93','#ff8281','#d1375a'),p[4],4);
  face(po);
  end();end();end()
}
function beak(po){
  at(10,14,.03);
  shape('M-49 14 Q-11 60 81 27 L45 7Z','#f2932e','#9e4639',3.8);
  shape('M-41 19 Q17 51 77 25Z','#7e2a35');
  at(-44,15,-.2*po.open);
  shape('M-6 0 Q29 -52 127 8 Q133 16 117 17 C57 23 -19 19 -6 0Z',grad(-17,20,'#fff6aa','#ffc436','#ed762b'),'#a44332',3);
  oval(36,-4,5,3,'#ac512c');oval(66,-3,4,2.5,'#ac512c');
  end();end()
}
function plates(p,wag){
  for(let i=0;i<5;i++){
    at(-152+21*i,-104-24*sin(i*.52)-i*8,-1.15+i*.16+wag*.35,.67+.10*i);
    shape('M-21 1 Q-30 -30 -4 -59 Q9 -65 25 -17 L22 8Z',grad(-56,4,'#ffee63','#ff8641','#e54842'),'#953e29',3);
    stroke('M-12 -21Q-13 -38 -3 -48','#ffef96',4);end()
  }
}

// Eight prints make the valley bloom. Each cue refers back to one actual
// gesture in the child's phrase. The rainbow grows a flower for that gesture.
let show=null,earned=false,rumble=-100;
function arrange(notes){
  let offset=0;
  return notes.map((a,i)=>{
    const prev=notes[i-1];
    // Long breaks between separate sessions of play can be hours apart.
    if(i)offset+=min(1.38+prev.length,max(0,a.t-prev.t));
    return {a,offset}
  })
}
function clearShow(){
  show=null;
  for(let i=jobs.length-1;i>=0;i--)if(jobs[i].tag==='bloom')jobs.splice(i,1)
}
function sprout(){
  if(!memory.length||show)return;
  stopEcho();phrase.length=0;earned=true;
  fruit=bug=null;
  const cues=arrange(memory.slice().sort((a,b)=>a.t-b.t));
  const lead=1.2;
  const length=max(...cues.map(({a,offset})=>offset+a.length))+lead+.92;
  show={start:time,length,cues,beat:-1,hit:-10};
  setQuiet(false);
  say('bloom',length);
  for(const d of dinos)if(d.egg)crack(d);
  chime=time;
  erupt(26);
  for(const [i,{a,offset}] of cues.entries()){
    later(lead+offset,()=>{
      show.beat=i;show.hit=time;
      echoMove(a,'bloom');
      const pin=garland(i);
      scatter(pin.x,pin.y,6,'star',.81,inks[a.lead]);
      scatter(vent.x,vent.y,7,'flower',1.18);hic=time;
      const x=(i%2?.91:.09)*W;
      scatter(x,H*(tall?.45:.58),12,'water',1.64);
      sound.plip([3,5,4,8,7][a.lead],pin.x/W,.85);
    },'bloom')
  }
  later(length,()=>{
    say('together',2.4);chime=time;
    for(const d of dinos){
      if(d.sleep)continue;
      // The smallest foot gives the others a very big lift.
      const stomp=d.id===4;
      later(stomp?0:.19+d.id*.06,()=>move(d,{type:stomp?0:1,draw:false},false,'bloom'),'bloom')
    }
    later(.33,()=>{
      rumble=time;erupt(45);
      for(const x of [.09,.26,.50,.74,.91])scatter(x*W,H*.64,16,'flower',1.47);
      for(const x of [.18,.82])scatter(x*W,H*.41,15,'heart',1.27)
    },'bloom')
  },'bloom');
  later(length+2.55,()=>{
    show=null;lastInput=time;say('encore');
    if(phrase.length)echoAt=time+.4;
    labels()
  },'bloom');
  labels()
}
function garland(i){
  const u=(i+.55)/8.1;
  return {x:W*(.5-.47*cos(u*PI)),y:H*((tall?.5:.621)-(tall?.284:.39)*sin(u*PI))}
}
function bigBloom(){
  if(!show)return;
  const t=time-show.start,progress=clamp(t/1.26),peak=arch((time-show.hit)/.65);
  const height=H*(tall?.5:.621),rise=H*(tall?.284:.39);
  const fade=1-ease((t-show.length-1.42)/1.13);
  at(0,0);c.globalAlpha=fade*progress;
  // Broad coloured bands, and two tails of star-dust joining over the volcano.
  for(const side of [-1,1]){
    at(W*.5,height,0,side,1);
    for(const [j,color] of ['#ff6d8d','#ff9d55','#ffdf55','#94ef84','#78e7f2','#a49df8'].entries()){
      const delta=(3.8-j)*U*10;
      c.beginPath();c.ellipse(0,0,.47*W+delta,rise+delta,0,-1.58*progress,.02);
      c.lineWidth=12*U;c.strokeStyle=color+'e8';c.stroke()
    }
    const a=progress*1.57;
    star(.47*W*cos(a),-rise*sin(a),23*U,'#ffffe8',time*3);
    end()
  }
  for(const [i,cue] of show.cues.entries()){
    const age=t-1.2-cue.offset;
    if(age<0)continue;
    const pos=garland(i);
    const scale=U*(1.74+.3*sin(age*4)+.74*arch(age/.62));
    at(pos.x,pos.y,age*.5,scale);
    leaf(4,4,.9,1.3);
    flower(0,0,1.03,i*.5,inks[cue.a.lead]);end()
  }
  for(let i=0;i<34;i++){
    const u=(t*.247+i*.117)%1, a=i*.76+u*5;
    const x=(.5+.47*sin(27*i))*W+cos(a)*U*38;
    const y=H*(u-.03);
    const s=U*(.7+.3*sin(i)+peak*.21);
    if(i%3)flower(x,y,s,a,pollen[i%5]);
    else star(x,y,15*s,'#fffeca',a)
  }
  end()
}
function bloomBadge(){
  if(!earned)return;
  at(-207,0,sin(time*1.6)*.11);
  halo(0,0,49,49,'#fffbd8fc');
  leaf(-7,15,.91,2.38);leaf(4,20,.85,.39);
  flower(0,0,1.96+.12*sin(time*4),-.14,'#ff6771');
  star(16,-12,6*(sin(time*4)+1),'#fffce7',.3);
  end()
}

// A butterfly can ride a nose. A ripe mango bounces between friends.
// Points on a puppet follow the head even in the middle of a jump.
let bug=null,fruit=null,nextVisit=3.3,shells=0;
const fish=[],bubbles=[],sand=[],bells=Array(8).fill(-10);
function perch(d,where='crown'){
  const po=d.pose,r=po.tilt;
  const [x,y]=where==='nose'?[12,-2]:where==='mouth'?[13,47]:
    [0,[-102,-120,-156,-96,-125][d.id]];
  const z=po.head*d.s;
  return {x:po.px+(x*cos(r)-y*sin(r))*z*d.dir,y:po.py+(y*cos(r)+x*sin(r))*z}
}
function wipeVisitors(){
  fruit=bug=null;fish.length=bubbles.length=sand.length=0;
  nextVisit=time+4;shells=0;bells.fill(-10);
  for(const d of dinos){d.achoo=d.catchAt=d.chomp=-20;d.hat=null}
}
function flyTo(x,y,target=null){
  bug={x,y,fromX:x,fromY:y,start:time,target};
  nextVisit=time+rnd(12,21)
}
function wingPair(x,y,s,r,flap){
  at(x,y,r,s);
  for(const side of [-1,1]){
    at(0,0,0,side*(.56+.42*flap),1);
    shape('M1 0 C22 -53 57 -38 33 -9 Q52 11 22 17 Q8 21 1 4Z',linear(2,-11,42,-5,'#b0fbe8','#27cdee','#3857d4'),'#313263',3.6);
    stroke('M2 -1 Q21 -14 33 -9 M0 3L24 9','#274694',2.5);
    oval(26,-20,6.8,5.3,'#fff6bb',-.44);
    oval(19,5,4,3,'#ffe898');
    curve(0,-8,-2,-19,8,-20,'#382039',2.4);
    end()
  }
  oval(0,0,4.7,13,'#362242');oval(0,-9,6.1,6.2,'#432346');
  oval(-2,-11,1.8,1.8,'#ffffcd');end()
}
function flutter(){
  if(quiet||show||reduce)return;
  if(!bug&&time>=nextVisit)flyTo(-40*U,.26*H);
  if(!bug)return;
  const b=bug,t=time-b.start;
  let u,resting=false;
  if(b.target&&!b.target.sleep&&!b.target.egg&&b.target.pose){
    const p=perch(b.target,'nose');
    u=clamp(t/1.26);
    b.x=mix(b.fromX,p.x,ease(u))+32*U*sin(t*9)*arch(u);
    b.y=mix(b.fromY,p.y,ease(u))-U*130*arch(u);
    resting=u===1;
    if(resting&&t>2.23){
      const d=b.target;
      d.achoo=time;
      sound.voice(290,655,.35,.08,d.x/W,0,'sine',.16);
      later(.29,()=>{
        if(d.sleep||d.egg)return;
        const nose=perch(d,'nose');
        scatter(nose.x,nose.y,14,'flower',.8);
        sound.voice(3710,610,.5,.28,d.x/W,0,'air',.02);
        sound.voice(668,234,.26,.12,d.x/W);
        if(!show)say('sneeze');
      },'gag');
      b.target=null;b.start=time;b.fromX=b.x;b.fromY=b.y;
    }
  }else{
    u=clamp(t/9);
    const route=tall?.19:.235;
    b.x=mix(b.fromX,W+40*U,u)+U*34*sin(t*3);
    b.y=mix(b.fromY,route*H,ease(u*4))+(sin(t*3.1)+sin(t*1.6))*25*U;
    if(t>=9){bug=null;return}
  }
  wingPair(b.x,b.y,U*(tall?1.15:.94),.25*sin(t*2),cos(time*(resting?6:23)))
}
function catchButterfly(x,y){
  const friends=dinos.filter(d=>!d.sleep&&!d.egg&&d!==bug?.target);
  const target=pick(friends)||dinos[1];
  flyTo(x,y,target);
  say('butterfly');
  sound.voice(680,1340,.32,.068,x/W);sound.voice(880,1390,.24,.048,x/W,.15)
}
function serve(x,y,from){
  const opts=dinos.filter(d=>d!==from&&!d.sleep&&!d.egg&&d.id!==3);
  const target=opts.sort((l,r)=>abs(l.x-x)-abs(r.x-x))[0]||from;
  if(!target)return;
  fruit={x,y,x0:x,y0:y,target,t:time,hops:0};
  sound.voice(335,690,.27,.11,x/W)
}
function mango(){
  if(!fruit||show||quiet)return;
  const a=fruit,d=a.target;
  if(d.sleep||d.egg||!d.pose){fruit=null;return}
  const swallow=a.hops>=2;
  const p=perch(d,swallow?'mouth':'crown');
  const endY=p.y-(swallow?0:24*U),u=clamp((time-a.t)/.87);
  a.x=mix(a.x0,p.x,u);
  a.y=mix(a.y0,endY,u)-4*u*(1-u)*min(U*198,min(a.y0,endY)*.71);
  const drop=swallow?1-.6*ease((u-.83)/.17):1;
  at(a.x,a.y,(u-.72)*5,U*drop);
  oval(0,0,27,34,ball(-10,-20,51,'#ffee83','#ffbf1b','#fb6723','#d73e2e'),-.32,'#893a2c',2.7);
  oval(-10,-16,10,5,'#fffaafae',-.54);
  leaf(-7,-30,1.03,.82);end();
  if(u===1){
    d.catchAt=time;
    if(swallow){
      d.chomp=time;fruit=null;
      scatter(p.x,p.y,6,'heart',.73);sound.bubbles(a.x/W,.85);
      if(!show)say('munch');
    }else{
      const options=dinos.filter(o=>o!==d&&!o.sleep&&!o.egg&&o.id!==3);
      a.x0=a.x;a.y0=a.y;a.t=time;a.target=pick(options)||d;a.hops++;
      sound.voice(179,513,.23,.17,a.x/W);
      scatter(a.x,a.y,6,'star',.68)
    }
  }
}
function leap(x,howMany=1){
  for(let i=0;i<howMany;i++){
    const dir=x>W*.5?-1:1;
    fish.push({x,y:(tall?.469:.598)*H,t:time+i*.2,dir,
      s:U*rnd(.76,1.08),dist:rnd(85,170)*U*dir,high:rnd(82,154)*U,col:pick(['#ff8b38','#ff6880','#e4c037','#65deba'])})
  }
  if(fish.length>10)fish.splice(0,fish.length-10)
}
function bubble(x,y,n=4){
  for(let i=0;i<n;i++)bubbles.push({x,y,t:time+i*.16,s:rnd(20,37)*U,r:rnd(-1,1)});
  if(bubbles.length>14)bubbles.splice(0,bubbles.length-14)
}
function splash(){
  for(let i=fish.length-1;i>=0;i--){
    const f=fish[i],u=(time-f.t)/1.01;
    if(u<0)continue;
    const x=f.x+u*f.dist,y=f.y-4*u*(1-u)*f.high;
    if(u>=1){
      fish.splice(i,1);ring(x,f.y,.83,'#fcfff2',true);scatter(x,f.y,6,'water',.68);sound.bubbles(x/W,.28);continue
    }
    f.tx=x;f.ty=y;
    at(x,y,0,f.dir*f.s,f.s);
    c.rotate(atan2((u-.5)*8*f.high,abs(f.dist)));
    const paint=grad(-15,19,'#fff5b4',f.col,'#cf453c');
    at(-22,0,sin(u*33)*.58);
    shape('M0 0Q-25 -37 -18 -1Q-26 30 0 0',paint,'#9b4533',2);end();
    oval(0,0,26,17,paint,0,'#9b4533',2.3);
    curve(-11,-13,-2,2,-13,13,'#ffedac',5);
    oval(11,-4,6,6,'#361c35');oval(9,-6,2,2,'#fff');
    curve(13,5,18,10,23,4,'#893539',2.1);
    end()
  }
}
function drifting(){
  for(let i=bubbles.length-1;i>=0;i--){
    const b=bubbles[i],u=(time-b.t)/4.3;
    if(u<0)continue;
    if(u>=1){bubbles.splice(i,1);continue}
    const x=b.x+(sin(u*9)*32+b.r*u*164)*U,y=b.y-u*410*U;
    b.tx=x;b.ty=y;
    const s=b.s*clamp(u*11)*clamp((1-u)*6);
    at(x,y,0,s);
    oval(0,0,1,1,linear(-.7,-1,.6,1,'#ffead69d','#e3ffff28','#5adceb8b','#ffc7fead'),0,'#eaffff',.065);
    stroke('M-.81 -.21 Q-.7 -.67 -.31 -.77','#fff',.14);
    oval(.43,.58,.21,.08,'#fff5bc',-.61);
    end()
  }
}
function guestAt(x,y){
  const near=(a,b,r)=>hypot(a-x,b-y)<max(21,U*r);
  for(const b of bubbles)if(near(b.tx,b.ty,39))return {type:'pop',item:b};
  if(bug&&!show&&!quiet&&!reduce&&near(bug.x,bug.y,47))return {type:'butterfly'};
  if(fruit&&!show&&near(fruit.x,fruit.y,42))return {type:'mango'};
  for(const f of fish)if(near(f.tx,f.ty,38))return {type:'fish',item:f};
  return null
}
function greet(guest,x,y){
  if(guest.type==='butterfly'){catchButterfly(x,y);return}
  if(guest.type==='mango'){serve(x,y,fruit.target);say('catch');return}
  if(guest.type==='pop'){
    bubbles.splice(bubbles.indexOf(guest.item),1);say('pop');
    scatter(x,y,7,'star',.65);
    sound.voice(430,1046,.16,.17,x/W)
  }else{
    fish.splice(fish.indexOf(guest.item),1);
    say('fish');bubble(x,y,4);leap(x,2);sound.bubbles(x/W)
  }
}
function playFern(x,y){
  const side=x>W/2?1:0,ix=clamp(floor(4*(y/H-.38)/.46),0,3)+4*side;
  if(time-bells[ix]>.15){
    bells[ix]=time;
    sound.plip([8,6,4,2,9,7,5,3][ix],x/W);
    scatter(x,y,6,'leaf',.77);
  }
}
function fiddleheads(){
  for(let i=0;i<8;i++){
    const age=time-bells[i];
    if(age>2.8)continue;
    const side=i>3?-1:1;
    const grow=ease(age/.18)*(1-ease((age-2)/.8));
    at(side===1?0:W,(.47+i%4*.11)*H,side*(sin(age*14)*.19-.26),U*side*grow,U*grow);
    const line='M-10 38 Q57 -44 90 -21 C126 0 82 32 77 5 Q76 -5 89 -4';
    stroke(line,'#236847',15);stroke(line,'#a2db50',8);
    leaf(20,5,1.06,1.03);leaf(43,-12,.89,-.83);
    flower(93,-5,1.31+sin(age*9)*.13,age*.54,pollen[i%5]);end()
  }
}
function putFoot(x,y,r=0){
  sand.push({x,y,r,t:time});
  if(sand.length>45)sand.shift()
}
function footprints(){
  while(sand.length&&time-sand[0].t>5.3)sand.shift();
  for(const o of sand){
    const age=time-o.t;
    at(o.x,o.y,o.r,U*(1+.25*arch(age/.22)));
    c.globalAlpha=.53*(1-ease((age-2.85)/2.45));
    print(0,3,1.18,0,'#fffbc2');print(0,0,1.15,0,'#a45429');end()
  }
}

function crown(d){
  const age=time-d.hat.start;
  if(age>8.6){d.hat=null;return}
  const dest=perch(d),u=ease(age/.77);
  const x=mix(d.hat.fromX,dest.x,u),y=mix(d.hat.fromY,dest.y,u)-arch(u)*112*U;
  const s=d.s*d.pose.head*(1-ease((age-8)/.6));
  at(x,y,d.pose.tilt*d.dir+(1-u)*PI,s);
  for(let i=-2;i<=2;i++){
    leaf(i*25,i*i*4,.71,i*.5);
    flower(i*25,i*i*4,i===0?1.32:1,i*.7,[pollen[1],pollen[0],pollen[2],pollen[0],pollen[1]][i+2])
  }
  end()
}
function trick(d,a){
  if(d.count<3||d.count%2===0)return;
  const count=d.count;
  // A repeated poke gets a small skit. A sweep still gets the stage to itself.
  later(.16,()=>{
    if(a.draw||d.sleep||show||!d.pose)return;
    const start=perch(d);
    const skill=(d.id+floor((count-3)/2))%5;
    if(skill===0){
      const other=dinos.find(o=>o!==d&&!o.sleep&&!o.egg);
      if(other){
        other.hat={start:time,fromX:start.x,fromY:start.y};
        scatter(start.x,start.y,8,'flower',.75);say('crown')
      }
    }else if(skill===1){
      serve(start.x,start.y,d);say('catch')
    }else if(skill===2){
      const nose=perch(d,'nose');
      bubble(nose.x,nose.y,7);sound.bubbles(d.x/W);say('bubbles')
    }else if(skill===3&&!reduce){
      flyTo(start.x,start.y,d);say('butterfly')
    }else{
      const side=d.dir===1?.06:.94;
      for(let j=0;j<4;j++)later(.105*j,()=>playFern(W*side,H*(.79-.11*j)),'gag');
      leap(side*W,2);say('fish')
    }
  },'gag')
}

const words={
  hello:['Pokaż nam swój taniec!','Show us your dance!'],
  stomp:['Mała łapka. Wielkie TUP!','Tiny foot. BIG stomp!'],
  hop:['Kto połknął sprężynkę?','Who swallowed a spring?'],
  wag:['Ogonek też tańczy!','The tail knows this one!'],
  bow:['Kłaniam się… własnym stopom.','A bow for my toes!'],
  hic:['Hik! Znów te kwiatki.','Hic! Flowers again.'],
  title:['Echo, echo, echo…','Echo, echo, echo…'],
  flowers:['Paprocie mają łaskotki!','Ticklish ferns!'],
  sky:['Łapiemy iskierki!','Catch the sparkles!'],
  water:['Plusk do tańca!','A splash in the dance!'],
  sand:['O, tu było tupnięcie!','A stomp goes here!'],
  scribble:['Zakręćmy ogonkami!','Wiggle those tails!'],
  copy:['Teraz my!','Our turn!'],
  play:['Jeszcze raz!','One more time!'],
  held:['Ciii… mała drzemka.','Shh… a little nap.'],
  quiet:['Słodkich snów, maluchy.','Sweet dreams, little ones.'],
  wake:['A kuku!','Peekaboo!'],
  hint:['Narysuj palcem zawijasa.','Draw a squiggle with your finger.'],
  replay:['Ślady pamiętają twój taniec.','The tracks remember your dance.'],
  rest:['Przytul palcem do snu.','Hold a little one for a nap.'],
  mute:['Bez dźwięku','Mute'],lang:['English','Polski'],nap:['Drzemka','Nap'],reset:['Od nowa','Start over'],
  track:['Powtórz taniec','Replay the dance'],
  fly:['Piórko tańczy w powietrzu!','Flicker dances on air!'],
  tiny:['Okruszek już tupie!','Crumb can stomp!'],
  egg:['Kto tam puka?','Who’s knocking?'],
  butterfly:['Usiadł mi na nosie!','Right on my nose!'],
  sneeze:['A… a… psik!','Ah… ah… CHOO!'],
  catch:['Łap mango!','Catch the mango!'],
  munch:['Mniam. Jeszcze jedno?','Yum. Another one?'],
  fish:['Rybki też tańczą!','Dancing fish!'],
  pop:['Pyk!','Pop!'],
  crown:['Wianek dla ciebie!','A crown for you!'],
  bubbles:['Kto dmucha bańki?','Who’s blowing bubbles?'],
  eggs:[['Jajko w różowe kropki','Jajko w zielone kropki'],['Pink egg','Green egg']],
  bloom:['Cała dolina tańczy z tobą!','The valley knows your dance!'],
  together:['Okruszku… delikatnie!','Gently, Crumb!'],
  encore:['Kwiat prosi o bis!','Tap the flower for an encore!'],
  names:[['Fala','Tuptuś','Figa','Piórko','Okruszek'],['Wavy','Pip','Fig','Flicker','Crumb']]
};
let lang=0,captionKey='',captionUntil=0,focus=null,track,echoAt=0,answering=false;
let pulse=null,pulsed=0,lastInput=0,steps=0;
const fingers=new Map(), memory=[], phrase=[], jobs=[];
const dinos=[0,1,2,3,4].map(id=>({
  id,dir:id===2||id===3?-1:1,nap:0,sleep:false,count:0,move:null,
  egg:id>2,crack:-10,born:-10
}));
const backToFront=[dinos[0],dinos[2],dinos[1],dinos[4],dinos[3]];
const everybodyAsleep=()=>dinos.every(d=>d.egg||d.sleep);
function remember(key,val){try{localStorage.setItem('dino-'+key,val)}catch{}}
function read(key){try{return localStorage.getItem('dino-'+key)}catch{return null}}
function say(key,dur=2.3){
  captionUntil=time+dur;
  if(captionKey===key)return;
  captionKey=key;
  const text=$('caption');
  text.textContent=words[key][lang];
  text.classList.remove('pop');void text.offsetWidth;text.classList.add('pop')
}
function labels(){
  document.documentElement.lang=lang?'en':'pl';$('lang').textContent=lang?'PL':'EN';
  for(const name of ['lang','mute','nap','reset','track']){
    const b=$(name);b.title=words[name][lang];b.setAttribute('aria-label',b.title)
  }
  for(const d of dinos){
    d.key.setAttribute('aria-label',d.egg?words.eggs[lang][d.id-3]:words.names[lang][d.id]);
    d.key.setAttribute('aria-pressed',!d.egg&&!d.sleep);
  }
  $('mute').setAttribute('aria-pressed',sound.muted);
  $('nap').setAttribute('aria-pressed',quiet);
  $('track').disabled=!memory.length;
  $('bloom').hidden=!earned;$('bloom').disabled=!!show;
  $('bloom').setAttribute('aria-label',words.encore[lang]);
}
function keyNode(id,act){
  const button=document.createElement('button');button.id=id;
  button.addEventListener('click',()=>{sound.enable();act()});
  $('keys').appendChild(button);return button
}
function place(button,x,y,w,h){
  Object.assign(button.style,{left:(x-w/2)+'px',top:(y-h/2)+'px',width:w+'px',height:h+'px'})
}
function placePerformer(d){
  if(d.egg)place(d.key,d.nestX,d.nestY-50*d.nestS,117*d.nestS,120*d.nestS);
  else place(d.key,d.x,d.y+homeY[d.id]*d.s*.66,204*d.s,234*d.s)
}
function resize(){
  W=window.innerWidth;H=window.innerHeight;tall=W<=H;
  dpr=min(window.devicePixelRatio||1,2,sqrt(3500000/(W*H)));
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
  U=tall?min(W/775,H/1355):min(W/1410,H/840);
  const layout=tall?[[.244,.62,.9],[.49,.795,1.08],[.756,.616,.89]]:[[.228,.751,.93],[.494,.804,1.11],[.773,.751,1]];
  positionChicks();
  for(const d of dinos){
    if(d.id<3){
      const [x,y,s]=layout[d.id];d.x=x*W;d.y=y*H;d.s=U*s;
    }
    placePerformer(d)
  }
  const inset=Math.max(0,$('left').getBoundingClientRect().top-18);
  logo={x:W*.5,y:tall?max(.125*H,77+inset):H*.115,s:tall?min(W/960,H/1300):min(W/1620,H/870)};
  vent={x:W*(tall?.327:.356),y:H*(tall?.25:.295),s:tall?min(W/685,H/1150):min(W/1560,H/830)};
  const margin=max(0,H-$('caption').getBoundingClientRect().bottom-.018*H);
  track={x:W*.5,y:H*(tall?.865:.875)-margin*.63,u:tall?min(W/555,H/970):min(W/1030,H/811)};
  place($('track'),track.x+20*track.u,track.y,400*track.u,65*track.u);
  place($('bloom'),track.x-207*track.u,track.y,68*track.u,68*track.u);
  traces.length=0;particles.length=0;ripples.length=0;
  cancelTouches();wipeVisitors();
}
function getFocus(d){
  if(fruit&&!show)return fruit;
  if(bug?.target&&!show)return bug;
  if(focus&&time-focus.t<2.3)return focus;
  if(time%9>6.8){
    const friend=dinos[d.id===1?((floor(time/9)%2)*2):1];
    return {x:friend.x,y:friend.y-190*friend.s}
  }
  return {x:d.x,y:d.y+homeY[d.id]*d.s}
}
function attend(x,y){focus={x,y,t:time}}
function later(delay,fn,tag='echo'){
  jobs.push({at:time+delay,fn,tag})
}
function stopEcho(){
  for(let i=jobs.length-1;i>=0;i--)if(jobs[i].tag==='echo')jobs.splice(i,1);
  echoAt=0;answering=false;traces.length=0
}
function setQuiet(value){
  quiet=value;
  for(const d of dinos){d.sleep=quiet;d.move=null}
  labels()
}
function cancelTouches(){fingers.clear()}
function reset(){
  jobs.length=memory.length=phrase.length=particles.length=traces.length=ripples.length=0;
  wipeVisitors();
  pulse=focus=null;steps=0;rest=0;hic=chime=rumble=-10;earned=false;clearShow();
  for(const d of dinos){d.count=0;d.egg=d.id>2;d.born=d.crack=-10;d.nap=0}
  positionChicks();for(const d of dinos)placePerformer(d);
  cancelTouches();stopEcho();setQuiet(false);sound.hush();say('hello');lastInput=time
}
function nap(){
  cancelTouches();stopEcho();clearShow();jobs.length=phrase.length=0;sound.hush();
  for(const d of dinos)if(d.egg)d.crack=-10;
  wipeVisitors();particles.length=ripples.length=0;
  setQuiet(!quiet);say(quiet?'quiet':'wake');lastInput=time
}
function land(d,a,level){
  if(d.sleep||d.egg||a.draw)return;
  if(d.id===3){scatter(d.x,d.y,5,'star',.57);return}
  if(d.id===4&&a.type===0){
    rumble=time;scatter(d.x,d.y,10,'leaf',.77);
    ring(d.x,d.y,2.4,'#fffae8',true);
  }
  const x=d.x-(d.id===1?19:31)*d.s*d.dir;
  sound.step(x/W,level*(d.id===1||d.id===4?1.12:.64));
  ring(x,d.y,1.38,'#fff6ce',true);
  scatter(x,d.y,level>.72?12:6,'dust',.9);
}
function move(d,a,direct=false,tag='echo'){
  if(d.sleep||d.egg)return;
  d.move={a,start:time,direct};
  const v=direct?.95:.53;
  sound.chirp(d.id,a.type,d.x/W,v);
  if(a.draw){
    echoRibbon(d,a);
  }else if(a.type<2){
    later(a.type===0?.31:.62,()=>land(d,a,v),direct?'direct':tag)
  }else if(!direct)scatter(d.x,d.y-235*d.s,4,'star',.72,inks[d.id]);
}
function echoMove(a,tag='echo'){
  pulse=a;pulsed=time;
  for(const d of dinos){
    const skew=[.048,0,.097,.022,.13][d.id];
    later(skew,()=>move(d,a,false,tag),tag)
  }
  if(a.draw)for(const p of a.tones)later(p.t,()=>sound.plip(p.n,.5,.75),tag)
}
function answer(sequence,replay=false){
  if(!sequence.length)return;
  stopEcho();
  if(everybodyAsleep())setQuiet(false);
  const cues=arrange([...sequence].sort((a,b)=>a.t-b.t));
  answering=true;
  if(replay||sequence.length>1)say(replay?'play':'copy');
  for(const {a,offset} of cues)later(offset,()=>echoMove(a));
  const finish=max(...cues.map(({a,offset})=>offset+a.length))+.92;
  later(finish,()=>{answering=false});
}
function replay(){
  if(!memory.length)return;
  cancelTouches();clearShow();phrase.length=0;lastInput=time;
  if(!earned&&memory.length===8)sprout();else answer(memory,true);
  labels()
}
function hit(x,y){
  for(let i=backToFront.length-1;i>=0;i--){
    const d=backToFront[i];
    if(d.egg){
      if(hypot(x-d.nestX,y-d.nestY+45*d.nestS)<max(30,d.nestS*64))return d
    }else if(hitPuppet(d,x,y))return d
  }
  return null
}
function onTrack(x,y){
  const a=(x-track.x)/track.u;
  return memory.length&&a>=-186&&a<250&&abs(y-track.y)<max(18,34*track.u)
}
function begin(id,x,y,selected){
  sound.enable();lastInput=time;
  if(!selected&&earned&&abs(x-track.x+207*track.u)<max(18,34*track.u)&&abs(y-track.y)<max(18,34*track.u)){
    if(show)replay();else sprout();
    return
  }
  if(!selected&&onTrack(x,y)){replay();return}
  if(!show)stopEcho();attend(x,y);
  const guest=!selected&&guestAt(x,y);
  const chosen=selected||(!guest&&hit(x,y)),d=chosen||dinos[x<W*.345?0:x>W*.655?2:1];
  const wake=d.sleep;
  d.sleep=false;quiet=false;
  let type=chosen?(d.count++ + [1,0,2,1,0][d.id])%4:(y>H*.66?0:1);
  if(chosen&&!d.egg&&d.id!==3&&y>d.y-52*d.s)type=0;
  const a={lead:d.id,t:time,type,draw:false,length:0,extent:1,pts:[{x:0,y:0,t:0}],tones:[]};
  fingers.set(id,{a,x,y,d,chosen,hold:false,noteAt:0,fxAt:0});
  ring(x,y,.62);
  if(d.egg){
    say('egg');crack(d)
  }else if(guest)greet(guest,x,y);
  else if(chosen){
    say(wake?'wake':['stomp','hop','wag','bow'][type]);
    scatter(x,y,5,'star',.67);
    if(!wake&&!show)trick(d,a)
  }else touchWorld(landscapeHit(x,y),x,y);
  move(d,a,true);labels()
}
function slide(id,x,y){
  const ptr=fingers.get(id);
  if(!ptr||ptr.hold)return;
  attend(x,y);lastInput=time;
  const {a}=ptr,q={x:(x-ptr.x)/U,y:(y-ptr.y)/U,t:time-a.t},delta=hypot(q.x,q.y);
  if(!a.draw&&delta*U<max(7,10*U))return;
  if(!a.draw){a.draw=true;say('scribble')}
  const prev=a.pts[a.pts.length-1];
  if(q.t>9||hypot(q.x-prev.x,q.y-prev.y)<1)return;
  if(q.t-prev.t<.009&&a.pts.length>1&&hypot(q.x-prev.x,q.y-prev.y)<12)a.pts.pop();
  if(a.pts.length>=1200)a.pts=a.pts.filter((_,i)=>!(i%2));
  a.extent=max(a.extent,delta);a.length=q.t;a.pts.push(q);
  if(time>=ptr.noteAt){
    const n=clamp(Math.round(9-y/H*7+x/W),1,10);
    a.tones.push({n,t:q.t});sound.plip(n,x/W,.79);ptr.noteAt=time+.093
  }
  if(time>=ptr.fxAt){
    const place=landscapeHit(x,y),water=place==='water',visit=guestAt(x,y);
    if(visit?.type==='pop')greet(visit,x,y);
    if(place==='bush')playFern(x,y);
    if(place==='sand'&&(!ptr.print||hypot(ptr.print.x-x,ptr.print.y-y)>37*U)){
      const bearing=atan2(q.y-prev.y,q.x-prev.x)+PI*.5;
      const side=sand.length%2?7:-7;
      putFoot(x+side*U*cos(bearing),y+side*U*sin(bearing),bearing);ptr.print={x,y}
    }
    scatter(x,y,2,water?'water':'star',.54);
    ptr.fxAt=time+.046
  }
}
function release(id,abort=false){
  const ptr=fingers.get(id);if(!ptr)return;
  fingers.delete(id);
  if(!abort&&!ptr.hold){
    const {a}=ptr;
    if(a.draw)traces.push({a,start:a.t,x:ptr.x,y:ptr.y,scale:U,col:inks[a.lead]});
    memory.push(a);phrase.push(a);
    if(memory.length>8)memory.shift();
    if(phrase.length>8)phrase.shift();
    pulse=a;pulsed=time;steps++;
    labels()
  }
  if(!fingers.size&&phrase.length)echoAt=time+.68
}
function tick(){
  for(const ptr of fingers.values()){
    const {a,d}=ptr;
    if(ptr.chosen&&!d.egg&&!ptr.hold&&!a.draw&&time-a.t>.74){
      d.sleep=true;ptr.hold=true;d.move=null;
      quiet=everybodyAsleep();labels();
      scatter(d.pose.px,d.pose.py-62*d.s,4,'heart',.6);
      say(quiet?'quiet':'held');
      sound.voice(319,129,.41,.13,d.x/W);
    }
    if(a.draw)a.length=min(9,time-a.t);
  }
  if(!show&&!fingers.size&&echoAt&&time>=echoAt){
    if(memory.length===8&&!earned)sprout();
    else answer(phrase);
    phrase.length=0
  }
  for(let i=0;i<jobs.length;){
    if(jobs[i].at>time){i++;continue}
    const item=jobs.splice(i,1)[0];item.fn()
  }
  if(captionUntil&&time>=captionUntil&&!fingers.size&&!answering&&!show){
    const help=steps===0?'hello':['hint','replay','rest'][(steps-1)%3];
    say(quiet?'quiet':help);captionUntil=0
  }
}
function init(){
  lang=Number(read('lang')==='1');sound.volume(read('mute')==='1');
  for(const d of dinos)d.key=keyNode('dino'+d.id,()=>{begin('key',d.x,d.y+d.s*homeY[d.id],d);release('key')});
  keyNode('track',replay);keyNode('bloom',sprout);
  $('lang').onclick=()=>{
    lang=1-lang;remember('lang',lang);labels();
    const key=captionKey;captionKey='';say(key)
  };
  $('mute').onclick=()=>{
    sound.enable();sound.volume(!sound.muted);remember('mute',+sound.muted);
    if(!sound.muted)sound.plip(5);
    labels()
  };
  $('reset').onclick=reset;$('nap').onclick=nap;
  window.addEventListener('pointerdown',sound.enable,{capture:true});
  // On iOS the trusted touchend is also an opportunity to resume an interrupted audio session.
  window.addEventListener('touchend',sound.enable,{passive:true,capture:true});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    begin(e.pointerId,e.clientX,e.clientY)
  });
  canvas.addEventListener('pointermove',e=>{
    if(fingers.has(e.pointerId))slide(e.pointerId,e.clientX,e.clientY);
    else if(e.pointerType==='mouse'){
      const x=e.clientX,y=e.clientY;
      canvas.style.cursor=hit(x,y)||onTrack(x,y)||guestAt(x,y)?'pointer':'crosshair';attend(x,y)
    }
  });
  canvas.addEventListener('pointerup',e=>release(e.pointerId));
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>release(e.pointerId,true));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelTouches();stopEcho();clearShow();phrase.length=jobs.length=0;
      for(const d of dinos)if(d.egg)d.crack=-10;
      sound.hush();labels()
    }
  });
  labels();say('hello');resize()
}
let previous=performance.now(),lastDraw=-1;
function frame(now){
  requestAnimationFrame(frame);
  const elapsed=max(0,(now-previous)/1000);
  previous=now;
  if(document.hidden)return;
  time+=min(elapsed,.25);
  const idle=!answering&&!fingers.size&&!jobs.length&&time-lastInput>4;
  if(time-lastDraw<(idle?(quiet?1/18:1/32):1/64))return;
  dt=min(.08,time-lastDraw);lastDraw=time;
  tick();
  c.clearRect(0,0,W,H);
  positionChicks();
  for(const d of dinos.slice(3))if(!d.egg&&document.activeElement===d.key)placePerformer(d);
  const shake=reduce?0:arch((time-rumble)/.45)*sin((time-rumble)*46)*5*U;
  at(0,shake);
  mountains();bigBloom();splash();footprints();sign();
  for(const d of backToFront)if(!d.egg){poseFor(d);if(d.id!==3)shade(d)}
  for(const d of backToFront){
    if(d.id>=3)drawEgg(d);
    if(!d.egg){puppet(d);if(d.sleep)zeds(d);if(d.hat)crown(d)}
  }
  end();
  fiddleheads();evening();drawTrack();trails();floaters();drifting();mango();flutter()
}
init();frame(performance.now());

})();
