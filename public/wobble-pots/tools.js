(function(W) {
  'use strict';
  const {ctx:c,TAU,grad,glow,begin,end,oval,dot,box,path,line,star,bloom,leaf,shade,colors}=W;
  const {sin,cos,min,max,PI}=Math;
  const ink='#64382b',cream='#fff0bb';
  function paintPot(n,selected,hit,t) {
    const [base,light,dark,deep]=colors[n];
    shade(9,27,51,13,.63);
    begin(0,-hit*12,sin(t*6)*hit*.12);
    if(selected){
      oval(0,20,45,19,'#fffed9','#d59438',2);
      star(-30,-31,10+sin(t*7)*2,'#fffdda',.2);star(28,-35,7,'#fff9c5');
    }
    path('M-34 -11Q-36 29 -21 29Q0 37 21 29Q35 26 34 -11Z',grad(-33,0,33,0,'#efa856','#ffeab4','#fdd391','#c0713a','#9a4a2d'),'#93452c',1.8);
    path('M-34 -14L-34 2Q-22 8 -21 15C-20 23 -10 23 -10 13Q-10 5 1 7Q24 8 26 14Q32 17 34 3L34 -14Z',grad(-36,0,35,0,base,light,base,dark));
    oval(0,-11,39,19,deep);
    oval(0,-15,39,18,grad(0,-31,0,2,'#ffe9b0','#ffcc7b','#f4ac63'));
    oval(0,-15,33,14,grad(0,-29,0,0,deep,base,light));
    oval(1,-13,31,11,grad(-30,-10,25,-20,light,base,base));
    oval(-16,-17,9,2.4,'#fffdf5bd',null,0,-.17);
    dot(-5,-19,1.9,'#fffae5');oval(26,-6,5,1.4,'#fff6bd',null,0,-.49);
    dot(-17,11,2.5,'#fff6c690');
    end();
  }
  function badge(id,r,state,t) {
    const {mute,lang,choir}=state;
    const green=id==='save', orange=id==='music'||id==='surprise';
    const a=green?'#41cc8b':orange?'#ffcd42':'#fff9d8',
      b=green?'#008275':orange?'#f67b2f':'#ffce87',
      edge=green?'#116052':orange?'#b74822':'#be6c36';
    begin(0,0,0,r/44);
    shade(4,11,56,48,.46);
    dot(0,5,44,edge,'#7c38255e',2);
    dot(0,0,44,grad(0,-44,0,44,a,b),green?'#ffef9f':'#ffedb9',3);
    dot(0,1,37,null,green?'#bbffd081':'#b248242e',2);
    oval(-12,-37,11,1.65,'#fff6d8',null,0,-.28);
    if(id==='face'){
      dot(0,1,26,'#ffbf3b','#ca6329',2);
      for(const d of [-1,1]){
        oval(d*11,-2,3,5,ink);oval(d*16,6,6,3,'#ff6f52');
      }
      path('M-7 6Q0 17 7 6',null,ink,3.8);
    }
    if(id==='pattern'){
      leaf(2,20,1.14,25,'#348c65');leaf(-1,17,-1,24,'#72b44a');
      bloom(0,-4,25,'#e95639','#ffcb2f',7,.21);
      dot(-2,-6,3,'#fff7ab');
    }
    if(id==='ears'){
      for(const d of [-1,1]){
        begin(0,0,0,d,1);
        path('M10 -9C32 -27 39 5 12 11',null,'#9b3b22',9);
        path('M10 -11C32 -29 39 3 12 9',null,'#ee6d35',7);
        end();
      }
      path('M-14 -15C-18 -6 -24 9 -10 21L10 21C24 9 18 -6 14 -15Z',grad(-18,0,18,0,'#18908a','#48c7ab','#117589'));
      oval(0,-14,18,6,'#174856','#2fae9f',4);
      path('M-13 9Q0 14 13 9',null,cream,3);
    }
    if(id==='feet'){
      for(let d of [-1,1]){
        begin(d*11,5,d*.18,d,1);
        path('M-7 -16H5V0Q24 -2 17 13Q9 18 -7 14Z',grad(0,-7,0,14,'#ffac29','#e6562e'),'#ad4426',2);
        oval(10,4,5,2,'#ffce73');end();
      }
      path('M-23 -22Q0 -13 23 -22L16 -9Q0 0 -16 -9Z','#278f97');
    }
    if(id==='surprise'){
      line([-17,20,6,-6],'#793252',10);line([-15,17,6,-6],'#8c58a6',7);
      line([-6,6,2,-3],cream,4);star(10,-11,22,'#fff9d1',.33);
      star(-18,-11,10,'#fffac9');star(17,14,8,'#fffac9');
    }
    if(id==='music'){
      begin(0,0,choir?.14*sin(t*12):-.09);
      path('M-11 13V-14L17 -20V7',null,'#853048',6);
      path('M-11 -7L17 -13',null,'#853048',6);
      for(let d of [-1,1])oval(d*14-3,13-d*3,10,7.8,'#853048',null,0,-.26);
      star(-24,-15,8,cream);end();
    }
    if(id==='save'){
      begin(0,-1.7*sin(t*3));
      path('M-22 18Q-1 16 -1 -18 M-15 -6L-1 -20L13 -6',null,'#fffee2',8);
      path('M5 22Q20 21 24 11',null,'#ffe57b',4);
      star(21,-21,8,'#fff4a8');end();
    }
    if(id==='page')path('M10 -17L-9 0L10 17',null,ink,8);
    if(id==='lang'){
      c.font='900 34px ui-rounded, system-ui, sans-serif';c.textAlign='center';c.fillStyle=ink;c.fillText(lang==='en'?'PL':'EN',0,12);
    }
    if(id==='reset')path('M-20 -6A21 21 0 1 1-17 13M-21 -23V-5H-5',null,ink,7);
    if(id==='sound'){
      path('M-24 -8H-16L-3 -19V20L-16 9H-24Z',ink,ink,4);
      path(mute?'M9 -7L23 7M23 -7L9 7':'M7 -10Q17 0 7 10M16 -18Q33 0 16 18',null,ink,5);
    }
    end();
  }
  function tools(L,s,t,hit) {
    for(const btn of L.buttons) {
      const {x,y,id,n,r}=btn,h=hit(id+n);
      if(id==='ink'){
        begin(x,y,0,r/39);
        paintPot(n,s.ink===n,h,t);end();
      }else{
        begin(x,y+4*h,-.09*h,1-.08*h);
        badge(id,r,s,t);end();
      }
    }
  }
  function brushes(x,y,k,t,hit) {
    begin(x,y,0,k);
    shade(14,3,97,26,.42);
    oval(0,-99,56,15,'#713323','#f8bd5e',5);
    for(let i=0;i<5;i++){
      const n=[0,2,1,3,4][i];
      begin(0,-32,(i-2)*.215+hit*.3*sin(t*11+i),1,[.93,1.09,.82,1,.87][i]);
      box(-6,-146,12,145,6,grad(-6,0,6,0,'#81351d','#efb059','#a84723'));
      box(-9,-166,18,33,4,grad(-9,0,9,0,'#607781','#fff4ba','#99a5a8','#53495b'));
      for(let j=0;j<3;j++)line([-7,-142+j*3,7,-142+j*3],'#78533f',1);
      path('M-8 -164C-27 -192 2 -195 -4 -215C3 -201 22 -187 8 -164Z',grad(0,-186,0,-164,'#d9893e','#783428'));
      path('M-12 -182Q-10 -190 -4 -215Q5 -200 10 -188Q1 -181 -12 -182',colors[n][0]);
      oval(-4,-192,2,6,'#fff4c489',null,0,.4);end();
    }
    path('M-54 -99L-43 -11Q-42 9 0 9Q42 9 43 -11L54 -99Z',grad(-54,0,54,0,'#c64925','#ff9e38','#e55228','#ac3222'));
    path('M-54 -99 Q0 -76 54 -99 V-86 H-54Z','#f3ac4e');
    path('M-57 -99Q0 -81 57 -99L56 -87Q0 -66 -56 -87Z','#ed7330');
    path('M-56 -100Q0 -79 56 -100',null,'#ffcb71',5);
    path('M-47 -27Q0 -12 47 -27',null,cream,4);
    for(let i=-1;i<=1;i++)bloom(i*35,-48-Math.abs(i)*3,i?11:18,cream,'#ffc01b',6);
    end();
  }
  Object.assign(W,{tools,brushes,badge});
})(Pots);
