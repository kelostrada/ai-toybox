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
