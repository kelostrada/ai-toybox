/* Kropka on the sill and Pikuś the glaze bird. They stay in world space so
   the same gesture which touches a feather or bell also works in portrait. */
(function(W) {
  'use strict';
  const {ctx:c,TAU,clamp,mix,grad,glow,begin,end,oval,dot,path,line,star,bloom,leaf,shade,colors,audio}=W;
  const {sin,cos,min,max,abs,PI,floor,hypot,exp}=Math;
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  const cream='#fff2cb',coal='#442335';
  function kitten(x,y,k,t,show,look,action,choir) {
    const {skit,age}=action;
    const wave=sin(age*16)*exp(-age*3.1),music=choir?sin(t*12):0;
    const tickle=skit===1&&age<1.38, hat=skit===2&&age<4.2,sneeze=skit===0&&age<1.94;
    const nip=sneeze?sin(PI*clamp(age/.41))-.7*sin(PI*clamp((age-.41)/.54)):0;
    const shy=ease((1-show)*1.12);
    begin(x,y,0,k,k);
    shade(7,3,84,11,.5*show);
    begin(0,-2+min(1,show)*3,.01,1,.6+.4*show);
    // Tail curls and uncurls behind the right shoulder.
    begin(36,-13,.17*sin(2*t)+wave*.32+music*.083);
    const tail='M-14 -1C38 6 46 -20 36 -39C23 -61 36 -81 52 -72';
    path(tail,null,'#b65127',24);
    path(tail,null,grad(0,-78,0,0,'#ffc056','#ed742d'),20);
    path('M33 -13L39 -24M31 -47L30 -52',null,'#cc5422',19);
    path('M37 -71Q43 -75 52 -72',null,cream,19);
    end();
    end();
    const stretch=tickle?abs(sin(t*11))*7:0;
    begin(0,0,0,1.015-.027*sin(t*3),.97+.026*sin(t*3)+wave*.068+music*.03);
    oval(0,-32,45,33,grad(0,-60,0,0,'#e56f28','#ffbd5b'));
    oval(0,-25,28,21,cream);
    path('M-42 -53Q-12 -20 20 -22L45 -51Z','#0a7976');
    path('M-42 -53Q-12 -29 25 -31L41 -49Z','#40bab0');
    dot(0,-24,8,'#cc542a');dot(0,-26,7,'#ffb717');dot(-2,-29,2.4,'#fff5b3');
    begin(0,-80+shy*55+13*nip-stretch,.057*sin(t*1.7)+.21*wave+music*.074);
    for(const dir of [-1,1]){
      begin(dir*33,-22,dir*(.14*sin(3*t+dir)+.17*wave),dir,1);
      path('M-26 -7Q-12 -23 10 -36Q19 -38 21 5L17 24Z','#d45723');
      path('M-22 -8Q-15 -19 9 -34Q17 -34 18 2L15 23Z','#ffb54d');
      path('M-14 -6L8 -26Q13 -16 11 4Z','#f67656');end();
    }
    oval(0,1,55,43,grad(-27,-41,18,40,'#ffcf6a','#ffac3e','#eb7227'));
    for(let i=-1;i<=1;i++)oval(i*13,-32,4,i?8:12,'#d75a24',null,0,-i*.27);
    path('M-51 15Q-44 35 -13 21Q-1 16 1 11Q16 32 51 15Q40 44 0 45Q-37 43 -51 15',cream);
    for(const dir of [-1,1]){
      begin(dir*23,2,0,dir,1);
      for(let j=0;j<2;j++)oval(25,j*10-8,8,2.6,'#cb5428',null,0,.24-j*.27);
      oval(5,12,10,5,'#fc7a5a');
      if(tickle||sneeze||sin(t*2.7+.3)>.987)path('M-8 1Q0 -9 8 1',null,coal,3.8);
      else {
        begin(look.x*dir*2.5,look.y*2.5);
        oval(0,0,7,9,coal);
        dot(-dir*2,-3,2.7,'#fffbea');end();
      }
      for(let j=0;j<2;j++)line([10,16+j*4,40+j*2,14+j*11],'#7a3b2e',1.45);
      end();
    }
    for(let d of [-1,1])oval(d*7,16,11,8,cream);
    path('M-6 10Q0 6 6 10L0 16Z',coal,coal,2);
    if((sneeze&&age>.38&&age<.8)||tickle||music>.4)oval(0,21,6,6,'#9b3940');
    else path('M-10 18Q-4 23 0 16Q4 23 10 18',null,coal,2.3);
    if(hat) {
      begin(-6,-40-33*(1-ease(age*2))-.2*stretch,-.2+wave*.49);
      path('M-32 0Q-27 -29 -16 -30H16Q27 -29 32 0Z',grad(-28,0,31,0,'#196783','#46cfc4','#1d7794'));
      oval(0,-30,18,4,'#13768d','#64edd6',3);
      path('M-33 0Q0 9 33 0',null,'#efca57',7);
      bloom(0,-13,10,cream,'#ffb52e',6);end();
    }
    end();
    for(let d of [-1,1]) {
      begin(27*d,-4-(tickle&&d===1?abs(sin(age*8))*23:0),d*.07);
      oval(0,0,17,12,'#934024');oval(0,-2,17,12,cream);
      for(let j of [-1,1])oval(j*5,5,1.25,4,'#e6a368');end();
    }
    end();end();
  }
  function swallow(x,y,k,t,flap,sing,dir) {
    begin(x,y,-.04+.095*sin(t*6),k*dir,k);
    for(let i=0;i<2;i++){
      path(i?'M17 -26L60 -29Q43 -16 15 -14Z':'M10 -28L50 -45Q48 -36 21 -20Z',i?'#293766':'#1c7d9d');
      line([-7+i*14,-12,-6+i*14,-2,-12+i*14,-1],'#a54323',3.3);
    }
    oval(4,-27,31,22,grad(0,-43,0,-7,'#2cbad2','#24689c','#213766'));
    oval(-7,-23,19,16,'#ffe297');oval(-13,-40,24,23,grad(-25,-60,0,-21,'#61cdda','#228fbc','#175d92'));
    path('M-37 -36Q-25 -45 -16 -34Q-3 -23 -6 -11Q-27 -11 -37 -36',cream);
    begin(2,-28,.24-flap*(1.15+.93*sin(31*t)));
    path('M-4 -1C4 -29 23 -4 39 -12C33 10 13 19 -4 -1Z','#184f80');
    path('M-4 -1Q3 -20 20 -9L32 -10Q14 5 -4 -1Z','#39b1bd');end();
    begin(-34,-37);
    path('M0 -7L-18 2L0 3Z','#ffb21e');path('M-1 2L-16 2L-1 9Z','#d74822');
    if(sing)path('M0 1L-14 3L0 5Z',coal);
    end();
    dot(-22,-45,6,coal);dot(-24,-47,2.2,cream);
    oval(-13,-34,6,3.6,'#f57852');
    path('M-9 -61Q-5 -74 6 -69M-16 -60Q-17 -73 -12 -73',null,'#18698f',4);
    end();
  }
  function bell(x,y,i,turn,k,active) {
    const [main,light,dark,deep]=colors[[0,2,1][i]];
    begin(x,y,turn,k);
    line([0,0,0,38],'#783926',2.4);
    dot(0,12,5,'#ffba3e','#a54e23',1.5);
    dot(0,31,6,main,deep,1.5);
    dot(-sin(turn)*13,60,7,'#c1641e',deep,1);
    dot(-sin(turn)*13-1,59,5,'#ffcf49');
    path('M-20 56C-11 50 -20 34 0 31C20 34 11 50 20 56Z',grad(-18,0,19,0,main,light,main,dark),dark,1);
    path('M-20 56Q0 61 20 56',null,deep,5);
    path('M-19 54Q0 58 19 54',null,light,3);
    for(let n=-1;n<=1;n++)dot(n*9,n?46:47,n?2:3,cream);
    if(active)star(24,41,12*active,cream,.21);
    end();
  }
  function snail(x,y,k,t,age,n) {
    const [main,light,dark,deep]=colors[[0,3,7,4,2][n%5]];
    const hop=sin(PI*clamp(age/.59)), peek=sin(PI*clamp((age-.06)/.83));
    const stretch=.5+.5*sin(t*2.7), trail=34+22*stretch;
    shade(x,y,79*k,13*k,.4);
    begin(x,y,0,k);
    for(let i=0;i<5;i++){
      const a=i/5, tick=(a+t*.23)%1;
      oval(-trail-25-57*tick,-3+7*sin(tick*9),8-6*tick,3-2*tick,main+'c4');
    }
    begin(0,-29*hop,hop*.1,1+stretch*.056,.95+hop*.18);
    path('M-65 -3Q-65 -8 -46 -10C-18 -14 -18 -27 13 -25Q56 -27 58 -8Q41 6 -65 -3Z',grad(0,-26,0,0,'#ffec8c','#ffc23b','#da6a26'),'#b45429',1.8);
    begin(38,-13,-.04-.08*sin(t*3)-peek*.31);
    for(let d of [-1,1]){
      begin(d*11,-24,.11*sin(t*3+d)+d*.29);
      line([0,5,0,-25],'#dc6624',4);dot(0,-25,5,deep);dot(-1,-26,2,cream);end();
    }
    oval(0,-16,23,23,grad(-16,-37,19,3,'#fff190','#ffbe3c','#f89328'));
    for(let d of [-1,1]){
      oval(d*9,-19,3.8,peek>.2?1.6:5.4,coal);
      if(peek<.2)dot(d*9-1,-21,1.6,cream);
      oval(d*13,-11,5,2.4,'#ff7451');
    }
    path('M-4 -11Q1 -6 6 -11',null,coal,2.1);
    end();
    begin(-20,-37,.065*sin(t*3.1)+hop*.34);
    dot(0,0,33,glow(-12,-19,57,light,main,dark,deep),deep,1.4);
    const spiral=[];
    for(let i=0;i<64;i++){
      const a=i/63*TAU*1.82,r=2+24*i/63;
      spiral.push(r*cos(a),r*sin(a));
    }
    line(spiral,deep,6);line(spiral,'#fff2bb',4);
    oval(-18,-20,9,3,'#fffceaab',null,0,-.7);
    if(n%2)bloom(15,-25,15,cream,'#f7982e',6);
    end();end();end();
  }
  function friends({again,ago,hit,say,bubbles,sing,whirl}) {
    const taps={cat:0,bird:0,sun:0,snail:0}, zones={};
    let visit=5.1,exit=0,flight=0;
    const strikes=[-100,-100,-100];
    function callBird(t) {
      if(t>exit)visit=t;
      exit=t+8;
    }
    function draw(L,s,t) {
      const wy=L.winY+L.winH, k=min(1,L.winW/372),wx=min(L.x-250*L.k,L.winX+L.winW*.73);
      const age=ago('cat');
      const napping=t%27>19&&age>7&&!s.choir;
      const duck=napping?ease((t%27-19)*1.8)*ease(27-t%27):0;
      const catX=L.tall?L.winX+L.winW*.571:wx;
      zones.cat={x:catX,y:wy-52*k+duck*30*k,r:75*k};
      kitten(catX,wy-5,k,t,1-duck,s.look,{skit:taps.cat%3,age},s.choir);
      const count=L.slots.length,more=s.saved.length>count;
      const oy=L.shelfY+156*(L.rows-1)+18;
      const kBell=min(1,L.shelfW/340);
      for(let i=0;i<3;i++){
        const x=L.shelfX+L.shelfW*(more?[.162,.317,.65][i]:[.228,.423,.617][i]);
        const age=t-strikes[i],auto=s.choir?sin(t*9+i*2)*.32:0;
        const turn=.067*sin(t*2+i)+sin(age*15)*exp(-age*3)*.95+auto;
        const sc=kBell*[.92,1.12,.85][i];
        bell(x,oy,i,turn,sc,clamp(1-age*2.4));
        zones['bell'+i]={x:x-39*sin(turn),y:oy+41*sc,r:30};
      }
      if(!exit&&t>visit)exit=t+7.5;
      if(t>exit&&exit){
        exit=0;visit=t+8+Math.random()*9;
      }
    }
    function little(L,s,t) {
      const k=L.tall?.73:clamp((L.snailX-L.brushX)/147,.69,.97);
      const age=ago('snail');
      const x=L.snailX+13*sin(.75*t),y=L.snailY;
      zones.snail={x,y:y-30*k,r:56*k};
      snail(x,y,k,t,age,taps.snail);
    }
    function bird(L,s,t) {
      if(!exit||t<visit) {delete zones.bird;return}
      const p=s.pot,k=clamp(L.X/1190,.78,1.05),radius=p.r[0]*L.k;
      const track=ease((t-visit)/1.58)*ease((exit-t)/1.49);
      const from=L.winX+L.winW*.21, atX=L.x-radius*.69;
      const perchY=L.y-W.height(p)*L.k-radius*.145;
      const rest=perchY<91||s.pour||s.flight||s.drag?.mode==='rim'||s.drag?.mode==='shape'||s.choir;
      flight=mix(flight,rest?1:0,.14);
      const atY=mix(perchY,L.winY+L.winH-9,flight);
      const a=ago('bird'),hop=sin(PI*clamp(a*1.9));
      const x=mix(from,mix(atX,L.winX+L.winW*.23,flight),track);
      const y=mix(L.winY+L.winH*.51,atY,track)-62*sin(PI*track)+sin(PI*track*4)*18-47*hop;
      const size=k*(.28+track*.72);
      zones.bird={x,y:y-35*size,r:43*size};
      swallow(x,y,size,t,track<.999||hop>0?1:0,hit('bird')||sin(t*4)>.7,exit-t<1.49?1:-1);
    }
    function ring(i,t){
      if(t-strikes[i]<.13)return;
      strikes[i]=t;
      const b=zones['bell'+i];
      audio.chime(i*2);bubbles(b.x,b.y,colors[[0,2,1][i]][2],2,'note',.56);
    }
    function tap(id,s,t){
      const {x,y}=zones[id];
      if(id.startsWith('bell')){ring(+id.at(-1),t);return}
      taps[id]++;again(id);
      if(id==='cat'){
        const v=taps.cat%3;
        if(v===0){
          audio.hiss(4510,.34,.29,.41);audio.thud(.4,.42);
          bubbles(x,y,cream,22,'bloom');
          say('Achoo! Flower dust!','Apsik! Pyłek z kwiatków!');
        }else if(v===1){
          audio.meow();callBird(t+.45);say('Purr, purr, purr…','Mrrr, mrrr, mrrr…');
        }else{
          audio.chime(1);audio.pop(5,.25);bubbles(x,y-48,null,14);
          say('A bowl for a hat!','Miseczka zamiast czapki!');
        }
      }
      if(id==='snail'){
        const v=taps.snail%3;
        audio.pop(1+v);audio.pop(4+v,.2);bubbles(x,y,colors[s.pot.color][0],9,'drop',.6);
        if(v===2)whirl();
        if(v===0)sing(s.pot,x,y,0);
        say(['I can sing too!','A new shell!','Faster than a snail!'][v],['Też umiem śpiewać!','Nowa muszelka!','Ale pędzę!'][v]);
      }
      if(id==='bird'){
        exit=t+5;
        const v=taps.bird%3;
        audio.chirp(v);bubbles(x,y,null,10,v===0?'bloom':'note',.68);
        if(v===1)sing(s.pot,x,y+34,3);
        if(v===2)whirl();
        say(['Petal shower!','Your turn to whistle!','Flap and spin!'][v],['Deszczyk z płatków!','Teraz ty zagwiżdż!','Fru i w kółko!'][v]);
      }
    }
    function find(x,y){
      return ['bird','cat','snail','bell0','bell1','bell2'].find(key=>{
        const z=zones[key];
        return z&&hypot(z.x-x,z.y-y)<z.r*1.14;
      });
    }
    function reset(t){
      visit=t+5;exit=0;flight=0;
      for(const key in taps)taps[key]=0;
    }
    return {draw,little,bird,find,tap,callBird,reset,zones};
  }
  W.friends=friends;
})(Pots);
