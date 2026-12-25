// The cross-section is painted once per size. Little flecks are stable while the garden moves.
(function(G){
  'use strict';
  const {ctx,put,pop,seed,oval,dot,shape,line,stroke,rect,grad,ball,leaf,flower,TAU}=G.brush;
  const {sin,cos,PI,max,min,floor}=Math;
  function hills(W,Y,s,r){
    const c=ctx();
    for(let i=0; i<3; i++){
      const colour=[['#93dca5','#9cd795'],['#c4e872','#84bd43'],['#d8ec5a','#76b83d']][i];
      const y=x=>Y+s*(-118+32*i+sin(x/(146*s)+3*i)*22+sin(x/(77*s)+i)*10);
      c.beginPath(); c.moveTo(-2,Y);
      for(let x=-2;x<=W+16;x+=12)c.lineTo(x,y(x));
      c.lineTo(W+16,Y); c.fillStyle=grad(0,Y-(141-i*30)*s,0,Y,...colour); c.fill();
      for(let j=0;j<W/(7*s);j++){
        const x=r(0,W);
        oval(x,y(x)+r(4,26)*s,r(1,10)*s,r(.5,2)*s,j%2?'#fff5a05c':'#2e985f2b');
      }
      if(i===1){
        // A lane disappearing among the orchards.
        const x=W*.258;
        put(x,y(x),s);
        shape('M-3 0 Q103 14 29 30 Q-21 43 90 61 L38 83 Q-53 40 14 28 Q78 15 -3 0','#ffe395ad');
        pop();
      }
      if(i===0)for(let x=0;x<W;x+=r(17,100)*s){
        const h=r(10,44)*s;
        stroke('#7e9c5e',4*s,x,y(x),x,y(x)-h);
        const width=h*.33+4*s;
        oval(x,y(x)-h,width,h*.72,grad(x,y(x)-h*2,x,y(x),'#b5df7a','#42a479'));
        stroke('#348d6944',1.8*s,x,y(x)-2*s,x,y(x)-h*1.29);
        for(let j=0;j<4;j++){
          const side=(j%2?1:-1), yy=y(x)-h*(.6+j*.19);
          stroke('#38876366',s,x,yy,x+side*width*.58,yy-h*.18);
          oval(x+side*width*.64,yy-h*.19,width*.23,width*.12,'#d7f49980',null,0,-side*.75);
        }
      }
    }
  }
  function fence(W,Y,s,r) {
    put(0,Y,s);
    for(let j=0;j<2;j++){
      const y=-43+j*26;
      rect(-5,y,W/s+10,13,2,grad(0,y,0,y+13,'#fff5bc','#efbf76','#bc8147'));
    }
    for(let x=-20;x<W/s+70;x+=53){
      put(x,8,1,r(-.075,.075));
      shape('M-13 0 L-13 -68 Q0 -88 13 -68 L13 0Z',grad(-10,-50,13,-50,'#fff4c9','#ffde96','#e6ac68'),'#cd914e',1.8);
      line('M-9 -12V-65L0 -73','#fffbda',3);
      line('M-5 -56 Q1 -49 -2 -38 M6 -64 Q3 -62 7 -55 M9 -36 Q6 -29 8 -21','#ca7a395c',1.3);
      dot(4,-42,2.8,'#b77543'); dot(4,-43,1.3,'#ffd899');
      pop();
    }
    pop();
  }
  function pebble(x,y,size,a,col){
    put(x,y,size,a);
    shape('M-1 .18 Q-1.1 -.38 -.45 -.57 Q.29 -.87 .84 -.29 Q1.29 .15 .57 .58 Q-.51 .89 -1 .18',col,'#35172a70',.14);
    line('M-.68 -.23 Q-.23 -.57 .2 -.45','#ffdfab47',.15);
    pop();
  }
  function earth(W,H,Y,s,r){
    const c=ctx();
    c.fillStyle=grad(0,Y,0,H,'#aa5431','#83402b','#642933','#452033','#32192b');
    c.fillRect(0,Y,W,H-Y);
    for(let k=0;k<8;k++){
      c.beginPath(); c.moveTo(-20,H);
      const y=Y+13*s+k*(H-Y)/8;
      for(let x=-20;x<W+31;x+=27)c.lineTo(x,y+(sin(x*.011+k*5)*17+cos(x*.021)*7+r(-4,4))*s);
      c.lineTo(W+20,H); c.fillStyle=k%2?'#ff8b4220':'#31142b30'; c.fill();
    }
    // The topsoil catches flecks of yellow light. Crumbly lower strata cool down.
    for(let i=0;i<4;i++){
      const x=W*(.135+.243*i),z=182*s;
      c.save();c.beginPath();c.rect(0,Y,W,H-Y);c.clip();
      dot(x,Y,z,ball(x,Y,z,'#ffb63552','#e85b3000'));c.restore();
    }
    const colours=['#ffae633b','#ef894537','#ffcc7b38','#310e2450','#360e2866'];
    for(let j=0;j<3500;j++){
      const x=r(0,W), y=r(Y,H), k=r(1,3)*s;
      oval(x,y,k*r(.6,2.5),k*r(.3,.96),colours[j%5],null,0,r(-.5,.5));
    }
    for(let j=0;j<157;j++){
      pebble(r(0,W),r(Y,H),s*r(4,15),r(-.6,.6),['#874248','#592433','#ad5734','#6e3231','#9d633e'][j%5]);
    }
    // Threads of fine mycelium.
    for(let i=0;i<36;i++){
      put(r(0,W),r(Y+25,H),r(.3,1.3)*s,r(-1.6,1.6));
      line('M0 0 Q4 15 16 19 T24 47 M14 19 Q10 26 15 32 T7 53 M17 33 Q24 40 14 47','#ffc68247',1.3);
      pop();
    }
    for(let x=-5;x<W;x+=r(8,19)*s){
      const size=r(8,24)*s, y=Y+r(1,12)*s;
      oval(x,y,size*1.6,size,'#682821');
      oval(x,y-size*.31,size*1.5,size*.97,'#a85e30');
      oval(x,y-size*.6,size*1.4,size*.86,'#da8734');
      dot(x-4*s,y+size*.7,s*2.8,'#ffb24c');
    }
    for(let x=0;x<W;x+=r(30,75)*s){
      put(x,Y+6*s,r(.4,1.1)*s,r(-.35,.35));
      line('M0 0 Q-3 15 7 28 T10 55 Q5 62 12 82 M8 29 Q-9 37 -6 57 M12 52 Q30 60 28 72','#efad5f99',2);
      pop();
    }
  }
  function grass(W,Y,s,r){
    for(let x=-20;x<W+24;x+=r(4,13)*s){
      const k=r(.24,.92)*s;
      put(x,Y-3*s,k,r(-.8,.8));
      shape('M-8 0 Q-12 -36 -22 -52 Q-4 -46 7 0Z',grad(0,0,0,-52,'#469625','#b7df34'));
      pop();
    }
    for(let x=0;x<W;x+=s*r(13,29)){
      oval(x,Y-4*s,24*s,r(6,16)*s,'#47812b');
      oval(x,Y-10*s,21*s,r(7,15)*s,'#94cc2e');
      dot(x-3*s,Y-14*s,s*4,'#e1ef58');
      if(r()>.3)leaf(x,Y,r(16,45)*s,r(-1.35,1.35),floor(r(0,3)));
    }
    for(let x=16;x<W;x+=r(15,77)*s){
      const h=r(20,59)*s;
      stroke('#3a8131',3*s,x,Y-3*s,x-10*s,Y-h*.6,x,Y-h);
      flower(x,Y-h,r(.3,.98)*s,['#fffef1','#ffbc0a','#fff7cc','#ff7961'][floor(r(0,4))],6,r());
    }
  }
  function den(x,y,s,i,r){
    put(x,y,s);
    dot(0,-10,194,ball(0,-10,194,'#f7863570','#ff93332e','#ffad3700'));
    const cave='M-141 21 C-151 -20 -121 -70 -85 -74 C-66 -111 -15 -122 29 -104 Q97 -105 115 -56 C156 -28 158 39 115 73 Q76 98 -24 91 Q-133 97 -141 21Z';
    shape(cave,grad(0,-107,0,100,'#361324','#431828','#8f4129','#b56639'),'#401623',15);
    line(cave,'#b4643577',5);
    dot(0,-8,122,ball(0,-6,122,'#ffb6368f','#fb7d313e','#f7832200'));
    oval(0,69,115,22,'#4617249e');
    oval(0,67,109,17,grad(0,50,0,82,'#e18d43','#ab562f'));
    for(let j=0;j<35;j++)oval(r(-102,102),r(60,77),r(1,5),r(.6,1.6),'#ffc5568c');
    for(let j=0;j<23;j++){
      const a=j*.136;
      pebble(147*cos(a),96*sin(a)+7,r(4,11),r(-.8,.8),['#843433','#aa5331','#ce7732'][j%3]);
    }
    for(let j=0;j<6;j++){
      const xx=-119+j*48;
      const yy=-108+xx*xx*.0032;
      stroke('#5b2426',2.5,xx,yy,xx+9,yy+9,xx+3,yy+r(12,30));
    }
    for(let j=0;j<35;j++)dot(r(-119,119),r(-65,58),r(.45,1.8),'#ffb35066');
    for(let j=0;j<2;j++){
      const sign=j*2-1;
      for(let k=0;k<4;k++)leaf((95+k*5)*sign,66,r(17,38),sign*r(-.5,1.4),i===2?3:1);
    }
    pop();
  }
  function meadow(l){
    const {W,H,Y,s,band,m}=l,r=seed(6289),c=ctx();
    c.fillStyle=grad(0,0,0,Y,'#49bee8','#8ee4f3','#fff5ba'); c.fillRect(0,0,W,Y);
    for(let i=0;i<12;i++){
      const x=r(0,W),y=r(Y*.12,Y*.65);
      oval(x,y,r(32,112)*s,4*s,'#fffdee59');
      oval(x-19*s,y-5*s,r(10,41)*s,6*s,'#fffdee59');
    }
    hills(W,Y,s,r);
    fence(W,Y,s,r);
    earth(W,H,Y,s,r);
    grass(W,Y,s,r);
    band.forEach(({x,y},i)=>den(x,y,m,i,r));
    c.fillStyle=grad(0,0,W,0,'#2d102c4a','#40112600','#310d2400','#51142000','#36132740');
    c.fillRect(0,Y+12*s,W,H-Y);
    // Small airborne seeds far above the reachable flowers.
    for(let i=0;i<78;i++){
      const x=r(0,W), y=r(0,Y*.62);
      oval(x,y,s*r(.8,2.6),s*r(.5,1.8),'#fffddf70',null,0,r(-.65,.32));
    }
    c.fillStyle=grad(0,H*.79,0,H,'#200e2600','#23102533','#1d1025d6');
    c.fillRect(0,H*.79,W,H*.21);
  }
  G.meadow=meadow;
})(globalThis.RT);
