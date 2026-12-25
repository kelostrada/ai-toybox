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
