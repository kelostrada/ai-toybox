/* A little workshop by the sea. Plaster, wood and tiles are drawn just once
   each time the window changes size. The sunshine and its visitors keep moving. */
(function(W) {
  'use strict';
  const {ctx:c,TAU,seed,grad,glow,begin,end,oval,dot,box,path,line,star,bloom,leaf,shade,colors,
    clamp,mix,layer}=W;
  const {sin,cos,min,max,PI,floor}=Math;
  function layout(w,h) {
    const tall=w/h<1.26,
      S=tall?w/clamp(w/h*1110,630,1030):min(w/1120,h/754),
      X=w/S,Y=h/S, x=X*(tall?.5:.476),y=tall?Y-clamp(177+Y*.151,305,370):Y*.648;
    const shelfW=tall?X*.555:min(463,X-x-256);
    const shelfX=tall?X-shelfW-18:min(x+270,X-shelfW-27);
    const shelfY=tall?clamp(Y*.187,180,270):y-266;
    const cols=tall && X<790?3:floor(shelfW/112);
    const rows=tall && Y<1165?1:2, unit=shelfW/cols,slots=[];
    for(let i=0;i<rows*cols;i++){
      slots.push({x:shelfX+unit*(i%cols+.5),y:shelfY+156*floor(i/cols),unit});
    }
    const k=tall?min((y-shelfY-(rows-1)*156-99)/372,1.29,(X-62)/420):min(1.075,(X*.47-244)/224);
    const winW=tall?X*.43:min(x-166,610),winX=tall?-winW*.14:x-winW-209, winY=tall?34:27;
    const winH=(tall?min(y-72,winW*1.77+winY,X<740?shelfY+156*(rows-1)+89:Y):y-72)-winY, wall=y-45;
    const skyX=winX+winW*.47,skyY=winY+min(winW*.43,winH*.31);
    const buttons=[], add=(id,x,y,r,n=0)=>buttons.push({id,x,y,r,n});
    const toolX=shelfX+shelfW/2, by=Y-80;
    const u=tall?min((X-24)/6,110):min(96,(shelfW-48)/3.3);
    const tools=['ears','feet','face','pattern'];
    if(tall) {
      ['surprise',...tools,'save'].forEach((id,i)=>add(id,x+u*(i-2.5),Y-202,id==='save'?u*.468:u*.41));
    }else{
      const ex=toolX-60;
      tools.forEach((id,i)=>add(id,ex+u*(i%2-.5),y+68+floor(i/2)*u,u*.431));
      add('save',toolX+98,y+117,59);
      add('surprise',max(108,x-382),Y-101,53);
    }
    const g=tall?min(103,(X-36)/6):88;
    for(let i=0;i<6;i++)add('ink',x+g*(i-2.5),by+(i===0||i===5?4:-3),g*.448,i);
    const cx=max(88,x-507);
    const brushX=tall?max(60,(x-243*k)*.4):max(100,min(cx,x-winW*.27-356));
    const brush=tall?min(.77,(x-242*k)/183):1;
    const snailX=tall?max(54,x-219*k):min(x-238*k-71,brushX+162);
    const snailY=y+(tall?96:72);
    const mr=tall?38:34;
    add('music',shelfX+shelfW-mr,shelfY+(rows-1)*156+51,mr);
    const capY=tall?52:50;
    const r=tall?30:clamp(17/S,24,34);
    ['reset','sound','lang'].forEach((id,i)=>add(id,X-24-r-(2-i)*(r*2+12),r+18,r));
    return {S,X,Y,x,y,k,tall,winX,winY,winW,winH,wall,skyX,skyY,shelfX,shelfY,shelfW,
      slots,rows,cols,buttons,capY,g,toolX,brushX,brush,snailX,snailY,items:Object.fromEntries(buttons.map(b=>[b.id,b]))};
  }
  function frame(winX,winY,winW,winH,d) {
    const x=winX-d,y=winY-d,w=winW+2*d,h=winH+d;
    return new Path2D('M'+x+' '+(y+h)+'V'+(y+w/2)+'a'+w/2+' '+w/2+' 0 0 1 '+w+' 0V'+(y+h)+'Z');
  }
  function village(c,L,rnd) {
    const {winX:x,winY:y,winW:w,winH:h}=L;
    begin();c.clip(frame(x,y,w,h,0));
    begin(x,y,0,w/410,h/410);
    box(-1,-1,412,412,0,grad(0,0,0,302,'#59c9d6','#a2e8de','#fff5ba'));
    for(let [a,b,s] of [[48,163,1.1],[291,113,.69],[372,209,1.3],[157,206,.46]]){
      begin(a,b,0,s);path('M-80 5Q-77 -5 -41 -4C-32 -33 -11 -28 -6 -22C12 -67 62 -51 59 -12Q96 -20 100 5Z','#fffbe1d8');end();
    }
    path('M-10 289 Q10 214 66 242T173 269Q203 249 241 264Q293 249 328 227Q363 206 426 222V336H-10Z','#9cd1b8');
    path('M-10 238 Q44 214 117 268T202 288Q240 270 278 282Q365 219 440 225V339H-10Z','#52b2a1');
    box(-4,296,420,118,0,grad(0,290,0,405,'#92e2da','#34b8c2','#2189ac'));
    for(let i=0;i<85;i++)box(rnd()*410,298+rnd()*104,5+rnd()*29,1+rnd()*2,1,'#fffae675');
    for(let [x,y,a] of [[219,327,1],[170,308,.43]]){
      begin(x,y,0,a);
      path('M-18 0H19L11 7H-11Z','#ce5a34');
      path('M-1 -3H-18L-1 -37ZM2 -3L13 -3L2 -29Z','#fff8dc');end();
    }
    for(let j=0;j<2;j++){
      begin(j?409:0,j?60:34,0,j?-1:1,1);
      path('M-30 215 Q60 219 177 320 Q140 344 102 380 H-30Z',j?'#338f7d':'#7eaf58');
      for(let i=0;i<7;i++){
        const a=12+rnd()*122, b=238+a*.41, l=22+rnd()*66;
        oval(a,b,6+rnd()*7,l,i%2?'#347f68':'#227367',null,0,rnd()*.12);
      }
      for(let i=0;i<7;i++){
        begin(i*20+rnd()*12,214+i*14+(rnd()-.5)*17,0,.7+rnd()*.52);
        box(-23,0,53,58,1,'#ffefbf');box(12,0,18,58,0,'#efa480');
        box(-11,11,8,15,3,'#377b87');box(2,11,7,15,2,'#326376');
        path('M-30 0L-5 -23H21L37 1Z','#ce6147');
        path('M-30 0L-5 -24L17 0Z','#f78c50');end();
      }
      for(let i=0;i<28;i++)dot(150*rnd(),341+rnd()*43,13+rnd()*27,['#368468','#8faf45','#599a46','#b7c64a'][i%4]);
      end();
    }
    end();end();
  }
  function sprig(x,y,k,flip,rnd) {
    begin(x,y,0,k*flip,k);
    for(let j=0;j<3;j++){
      begin(j*31,-43,0,1,[.88,.5,1.25][j]);
      path('M0 0Q-16 82 9 166Q23 189 7 231',null,'#3f7137',4);
      for(let i=0;i<11;i++){
        let a=i%2?1:-1,l=48-i*1.6+rnd()*10;
        const u=(i<5?-6:11)+sin(i*2)*3;
        leaf(u,i*21,a*(1.71+rnd()*1.05),l,['#1e7759','#92b63b','#5d9836','#215f47'][floor(rnd()*4)],'#a5c54d');
        if(rnd()<.18)bloom(u+17*a,i*21+12,13,'#fff0bd','#eb782b',5);
      }
      end();
    }
    end();
  }
  function shelf(c,x,y,w,rnd) {
    begin(x,y);
    box(1,10,w+14,38,10,grad(0,10,0,48,'#8138229c','#b0491c00'));
    for(let i of [24,w-56]){
      box(i,6,30,58,12,grad(i,0,i+30,0,'#974827','#cf6d2d','#854022'));
      dot(i+15,49,6,'#733421');dot(i+14,47,5,'#ffc450');
    }
    box(-9,-7,w+18,33,7,grad(0,-7,0,26,'#ffca65','#d17831','#af4f27','#8c3d27'));
    box(-9,-8,w+18,16,6,grad(0,-7,0,9,'#feae52','#ffda7c','#ffc068'));
    for(let j=0;j<17;j++){
      const a=rnd()*(w-70),b=10+rnd()*12;
      oval(a+32,b,20+12*rnd(),.7,'#97401d5c');
    }
    end();
  }
  function background(L,quality) {
    return layer(L.X,L.Y,quality,bc=>{
      const rnd=seed(2911);
      const {X,Y,x,y,wall,winX:wx,winY:wy,winW:ww,winH:wh,tall}=L;
      box(0,0,X,Y,0,grad(0,0,X,wall,'#fdc778','#ffe2a0','#f7bc73','#e18c54'));
      box(0,0,X,wall,0,glow(x-136,129,540,'#fff8c4ac','#f9d38205'));
      for(let i=0;i<2400;i++){
        const a=rnd()*X,b=rnd()*wall;
        oval(a,b,rnd()*7+1,rnd()*4+1,i%3?'#ae57200a':'#fffee81a');
      }
      for(let i=0;i<30;i++){
        const a=rnd()*X,b=rnd()*wall;
        box(a,b,17+rnd()*48,13+rnd()*8,6,'#cc5b2713');
      }
      const tile=68;
      box(0,wall-tile-10,X,tile+10,0,'#a45232');
      box(0,wall-tile-8,X,6,0,'#ffc572');
      for(let a=-12;a<X+tile;a+=tile){
        begin(a+tile/2,wall-tile/2);
        box(-33,-33,65,66,3,grad(0,-30,0,30,'#ffdf9c','#eca96d'));
        for(let i=0;i<4;i++) {
          bc.rotate(PI/2);leaf(0,-6,0,22,'#bb573c9e');
          dot(23,22,4,'#c36a42');
        }
        dot(0,0,5,'#cb6245');end();
      }
      for(const [d,color] of [[29,'#ffe9ae'],[24,'#cb6537'],[15,'#ed9350'],[11,'#97412c'],[5,'#703431']]){
        bc.fillStyle=color;bc.fill(frame(wx,wy,ww,wh,d));
      }
      village(bc,L,rnd);
      const sill=wy+wh;
      box(wx-24,sill,ww+54,29,9,grad(0,sill,0,sill+28,'#fff0ae','#ed9c42','#ad532d'));
      box(wx-30,sill-6,ww+64,10,5,'#ffe3a2');
      for(let i=0;i<43;i++) {
        const a=wx+ww*.83+rnd()*ww*.18,b=sill-8;
        leaf(a,b,-.72+rnd()*1.4,22+rnd()*71,['#276649','#54883c','#92b73d'][i%3],'#b4ce6e');
        if(i%4===0)bloom(a,b-36-rnd()*53,12+rnd()*9,i%8?'#fb5941':'#fff4bf','#ffae24',6);
      }
      sprig(max(wx+12,2),-4,tall?.52:1,1,rnd);
      sprig(X-1,tall?240:30,tall?.51:.71,-1,rnd);
      for(let i=0;i<L.rows;i++)shelf(bc,L.shelfX,L.shelfY+i*156,L.shelfW,rnd);
      // Floorboards of the worktop, with little knots and a pool of sunlight.
      box(0,wall,X,Y-wall,0,grad(0,wall,0,Y,'#ed9852','#ffbd62','#ed944e','#c46b38'));
      box(0,wall,X,14,0,grad(0,wall,0,wall+13,'#94402896','#ec8e3f00'));
      for(let b=wall+62;b<Y;b+=97){
        line([0,b,X,b-6],'#983b2777',3);line([0,b+2,X,b-4],'#ffe18c98',2);
      }
      for(let i=0;i<255;i++){
        const a=rnd()*X,b=wall+rnd()*(Y-wall);
        oval(a,b,12+rnd()*90,.45+rnd()*1.25,i%3?'#93412529':'#fff5b33b',null,0,-.006);
        if(i%21===0){
          oval(a,b,27,5,null,'#a7462433',2);oval(a,b,14,2,'#923a2833');
        }
      }
      for(const [u,v] of [[.06,.53],[.57,.96]]){
        const left=wx+u*ww,right=wx+v*ww;
        line([left,wy+90,right,wy+140,right+X*.5,Y,left+X*.3,Y],null,0,grad(0,wy,0,Y,'#fff5a700','#fff9bd4a','#fff3a511'));
      }
      // Slanted stripes of sunshine on the table.
      for(let j=0;j<3;j++) {
        const a=wx+ww*j*.32,b=ww*.218,slant=(Y-wall)*.57;
        line([a,wall,a+b,wall,a+b+slant,Y,a+slant,Y],null,0,grad(0,wall,0,Y,'#fff4ad52','#ffeca637','#ffd18a00'));
      }
      box(0,0,X,Y,0,grad(0,0,0,Y,'#ab432008','#df874000','#e77e2900','#a345241f'));
      // A woven runner under the six glaze pots.
      const rw=L.g*6.37,yy=Y-106;
      begin(x,yy,-.019);
      box(-rw/2+5,5,rw,151,22,'#7c301f77');
      box(-rw/2,0,rw,151,20,'#fff0c2');
      bc.save();bc.clip();
      for(let i=-16;i<=16;i++)box(i*28,-6,12,195,0,'#ef695468');
      for(let i=0;i<6;i++)box(-rw/2,i*28+6,rw,13,0,'#e9654859');
      bc.restore();end();
      // Fine pigment flecks, baked into the static drawing.
      for(let j=0;j<12500;j++) {
        bc.fillStyle=j%2?'#61201914':'#fff8cf44';bc.fillRect(rnd()*X,rnd()*Y,1.3,1.1);
      }
    });
  }
  function sun(x,y,r,time,pulse) {
    begin(x,y,.06*sin(time)+pulse*.27,r*(1+pulse*.09));
    dot(0,0,2.1,glow(0,0,2.1,'#fff78cfa','#fff5a9a0','#ffed8300'));
    begin(0,0,time*.11);
    for(let i=0;i<13;i++) {c.rotate(TAU/13);oval(0,-1.34,.073,.19+.045*sin(time*3+i),'#fffbb0')}
    end();
    dot(0,0,1,grad(0,-1,0,1,'#ffef62','#ffb332'),'#fffbac',.07);
    for(const dir of [-1,1]){
      begin(dir*.37,0);
      if(pulse||sin(time*2)>.98)path('M-.12 0Q0 -.14 .12 0',null,'#a65724',.07);
      else oval(0,0,.063,.1,'#a65724');
      oval(dir*.13,.2,.16,.08,'#ff8561');end();
    }
    path('M-.12 .2Q0 .39 .12 .2',null,'#aa4a28',.055);end();
  }
  function sky(L,t,rain,gleam) {
    const {winX:x,winY:y,winW:w,winH:h}=L;
    begin();c.clip(frame(x,y,w,h,0));
    if(rain>0) {
      begin(x+w*.49,y+h*.727,0,w/400,h/410);
      c.globalAlpha=rain*.81;
      for(let i=0;i<6;i++) {
        c.beginPath();c.arc(0,0,180-9*i,PI+.06,PI+.06+(PI-.12)*rain);
        c.strokeStyle=['#fa6947','#ffab49','#fff783','#87d373','#4eb4ec','#bc88e5'][i];c.lineWidth=9.6;c.stroke();
      }
      end();
    }
    for(let i=0;i<3;i++){
      const f=((t*.047+.62+i*.067)%1.3)-.14;
      begin(x+w*f,y+h*(.456+.035*sin(t*.71+i*4)),.1,min(1,w/380));
      const u=-7+5*sin(5*t+i);
      path('M-13 '+u+'Q-3 -5 0 0Q3 -6 15 '+u,null,'#3b817997',2.4);end();
    }
    end();
    begin();
    const glowTime=gleam||0;
    for(let i=0;i<25;i++){
      const q=t*.29+i*2.7;
      const a=x+w*(.51+.61*sin(q*.28+12*i)),
        b=y+h*((.8+i*7.75+t*.035)%1.16);
      const power=clamp(sin(q)+.21);
      c.globalAlpha=.73*power;
      if(i%4||power<.8)dot(a,b,1.8*power,'#fff9c1');
      else star(a,b,5.9*power,'#fff8cd',q);
    }
    c.globalAlpha=1;
    if(glowTime){
      const size=glowTime*max(w,h)*1.6;
      dot(L.skyX,L.skyY,size,glow(L.skyX,L.skyY,size,'#fff3a243','#fff6ae00'));
    }
    end();
  }
  function wheel(L,turn,kick) {
    const {x,y,k}=L;
    begin(x,y,0,k);
    shade(34,90,281,73,.56);
    oval(0,86,186,46,'#68302a');
    box(-186,40,372,48,13,'#66352a');
    oval(0,79,186,45,'#21505b');
    box(-186,20,372,60,7,grad(-187,0,186,0,'#246076','#4b9b9c','#215067','#183c55'));
    oval(0,59,186,46,grad(-187,0,186,0,'#246076','#458e91','#215067','#183c55'));
    for(let i=0;i<11;i++) {
      const u=i*.274-1.37;
      oval(184*sin(u),72+42*cos(u),6*cos(u),5,'#103d50');
      oval(184*sin(u),70+42*cos(u),5*cos(u),4,'#ffb74b');
    }
    oval(0,31,201,57,'#572a25');
    begin(0,-kick*5);
    for(const [ay,col] of [[24,'#813524'],[18,'#d76f2c'],[12,'#ffc150'],[7,'#ba522d']]){
      oval(0,ay,216,57,col);
      box(-216,ay-7,432,8,0,col);
    }
    oval(0,0,216,57,grad(0,-57,0,57,'#c87239','#ffcb79','#ffe5a0'),'#ffefb0',3);
    for(let r=34;r<=210;r+=23)oval(0,0,r,r*.255,null,'#bf652e80',2);
    for(let i=0;i<14;i++){
      const a=turn*2+i*TAU/14;
      oval(203*sin(a),52*cos(a),5,1.8,'#fff6ca');
    }
    end();end();
  }
  Object.assign(W,{layout,background,wheel,sun,sky});
})(Pots);
