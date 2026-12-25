(function(W) {
  'use strict';
  const {canvas,ctx:c,TAU,clamp,mix,spline,make,press,voice,reshape,shapes,colors,
    begin,end,oval,dot,path,line,star,bloom,leaf,shade,grad,glow,audio}=W;
  const {sin,cos,min,max,abs,PI,floor,random,exp,hypot}=Math;
  const caption=document.querySelector('#caption');
  const get=(k,fallback)=>{try{return JSON.parse(localStorage.getItem('wobble-pots:'+k))??fallback}catch{return fallback}};
  const keep=(k,v)=>{
    try{localStorage.setItem('wobble-pots:'+k,JSON.stringify(v));return true}
    catch{return false}
  };
  const pref=new URLSearchParams(location.search).get('lang')||get('lang',navigator.language);
  const first=[make(1,0,2,1,1,1),make(2,3,1,0,1,0),make(5,1,0,2,1,3),
    make(7,4,3,1,2,0),make(6,7,1,0,1,2),make(4,5,2,2,2,0),
    make(3,4,0,0,1,1),make(6,0,3,2,2,3)];
  const s=W.state={pot:get('clay',make()),saved:get('shelf',[]),page:0,ink:-1,mute:get('mute',false),lang:/^pl/i.test(pref)?'pl':'en',
    choir:false,pour:null,look:{x:0,y:0},turn:0,drag:null,dust:[],flight:null};
  let L,bg,now=0,last=0,spin=0,capUntil=0,choirAt=0,beat=0,nextSound=0,flags=0;
  const reactions={},voices=new WeakMap(),events=[],taps={};
  const next=(id,n)=>((taps[id]=(taps[id]||0)+1)-1)%n;
  const again=(id)=>{reactions[id]=now};
  const ago=id=>now-(reactions[id]??-100);
  const hit=id=>max(0,1-ago(id)*2.65);
  const wait=(d,fn)=>events.push({at:now+d,fn});
  const friends=W.friends({again,ago,hit,say,bubbles,sing,whirl:()=>{spin=5;again('wheel')}});
  function say(en,pl,secs=2.7){
    const t=s.lang==='pl'?pl:en;
    caption.textContent=t;caption.classList.add('show');
    capUntil=now+secs;
  }
  function language(){
    document.documentElement.lang=s.lang;
    canvas.setAttribute('aria-label',s.lang==='pl'?'Wobble Pots. Przesuń palcem po glinie.':'Wobble Pots. Slide a finger over the clay.');
  }
  function resize(){
    const w=innerWidth,h=innerHeight,ratio=min(devicePixelRatio||1,2,Math.sqrt(2950000/(w*h)));
    L=W.layout(w,h);s.layout=L;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.setTransform(canvas.width/L.X,0,0,canvas.height/L.Y,0,0);c.lineJoin=c.lineCap='round';
    bg=W.background(L,min(1.7,L.S*ratio));
    const {x,tall,S,X}=L;
    caption.style.left=(tall?(X-233)/2:x)*S+'px';
    caption.style.top=L.capY*S+'px';
    caption.style.width='max-content';caption.style.maxWidth=(tall?X-252:390)*S+'px';
    caption.style.fontSize=clamp((tall?23:19)*S,12,25)+'px';
    s.page=0;s.drag=null;s.pour=null;
  }
  function record(){keep('clay',s.pot)}
  function bubbles(x,y,col,n=10,type='spark',strength=1) {
    for(let i=0;i<n;i++)s.dust.push({x,y,col:col||['#fff4be','#ffba2c','#f56850','#46b396','#fff8d8'][i%5],
      type,born:now,life:.67+random()*.72,vx:(random()-.5)*318*strength,vy:-(57+random()*183)*strength,
      size:5+random()*9});
    if(s.dust.length>200)s.dust.splice(0,s.dust.length-200);
  }
  function particles(){
    s.dust=s.dust.filter(b=>now-b.born<b.life);
    for(const b of s.dust){
      const f=now-b.born,q=f/b.life;
      const r=b.size*(1-q*q);
      begin(b.x+b.vx*f,b.y+f*b.vy+(b.type==='note'?33:199)*f*f,f*(b.type==='note'?.32:3),r);
      if(b.type==='note') {
        oval(0,0,.8,.55,b.col,null,0,-.3);
        path('M.6 0V-2.5L1.56 -1.84',null,b.col,.34);
      }else if(b.type==='spark')star(0,0,1,b.col);
      else if(b.type==='bloom')bloom(0,0,1,b.col,'#ffc539',5);
      else {oval(0,0,.73,1,b.col);dot(-.2,-.4,.2,'#fffada')}
      end();
    }
  }
  function pals() {
    const n=L.slots.length, collection=s.saved.concat(first.slice(0,max(0,n-s.saved.length)));
    const from=s.page*n, count=Math.ceil(collection.length/n);
    return {pots:collection.slice(from,from+n),count};
  }
  function slotScale(p,slot) {
    return min(.338,slot.unit*.48/(max(...p.r)+(p.ears?50:6)),105/(p.h+45));
  }
  function sing(p,x,y,extra=0) {
    voices.set(p,{at:now,times:(voices.get(p)?.times||0)+1});
    audio.note(p,extra);
    bubbles(x,y,colors[p.color][3],2,'note',.51);
  }
  function pose(p) {
    const v=voice(p), event=voices.get(p),age=(now-(event?.at??-9))*v.bounce;
    const jump=sin(PI*clamp((age-.05)/.49)), wave=sin(age*18)*exp(-age*4.4);
    const song=clamp(1-age*1.85);
    return {jump,wave,song,tilt:wave*.16+.055*jump*((event?.times||1)%2?-1:1)};
  }
  function showShelf(){
    const {pots,count}=pals();
    for(let i=0;i<pots.length;i++){
      const p=pots[i], {x,y,unit}=L.slots[i], k=slotScale(p,L.slots[i]);
      const {jump,wave,song,tilt}=pose(p);
      if(s.flight?.p===p||s.pour?.p===p||(s.drag?.p===p&&s.drag.moved))continue;
      shade(x+4,y+1,unit*.5,10,.55-jump*.22);
      W.drawPot(p,x,y-24*jump,k,{small:true,time:now+i*2,song,wiggle:wave,tilt:tilt+.017*sin(now*1.83+i),squash:wave*.13,look:s.look,turn:p.strokes.length?now*.4+i:.24*sin(now+i)});
    }
    if(count>1){
      begin(L.shelfX+L.shelfW*.5,L.shelfY+L.rows*156-110);
      W.badge('page',29,s,now);
      end();
    }
  }
  function decant(p,i,origin) {
    if(s.flight||s.pour||p===s.pot)return;
    const slot=L.slots[i],k=slotScale(p,slot);
    s.pour={p,slot:i,origin:origin||{x:slot.x,y:slot.y,k},k,start:now,step:-1};
    audio.pop(7);
    if(!s.choir)say('A little sip of song!','Łyczek piosenki!',1.8);
  }
  function music(){
    s.choir=!s.choir;choirAt=now;beat=0;
    if(s.choir)say('Let’s sing together!','Zaśpiewajmy razem!');
    else {s.pour=null;audio.pop(1);say('A little rest.','Chwilka ciszy.')}
  }
  function chorus() {
    if(!s.choir||now<choirAt)return;
    const {pots}=pals(),n=pots.length;
    const j=beat%(n+1),p=pots[j]||s.pot,slot=j<n?L.slots[j]:null;
    const x=slot?.x??L.x,y=slot?slot.y-p.h*slotScale(p,slot):L.y-p.h*L.k;
    sing(p,x,y,[0,2,0,1,0,-1,2,0][beat%8]);
    if(beat===3||beat===19){
      const guest=pots.slice().sort((a,b)=>(a.ears===1?-1:0)-(b.ears===1?-1:0)||voice(a).weight-voice(b).weight)[0];
      if(guest&&!s.drag)decant(guest,pots.indexOf(guest));
    }
    if(beat%4===0){
      bubbles(x,y,null,9,'bloom');again('sun');
    }
    if(beat%8===7){
      for(const [i,pal] of pots.entries())if(i!==j)sing(pal,L.slots[i].x,L.slots[i].y-48,0);
      if(p!==s.pot)sing(s.pot,L.x,L.y-226);
      bubbles(L.x,L.y-197,null,35,'spark',1.8);
    }
    beat++;
    choirAt=now+(beat%8===0?.81:beat%2?.46:.34);
    if(beat>=32){
      s.choir=false;
      for(let j=0;j<4;j++)wait(j*.15,()=>{
        bubbles(L.X*(.1+.8*random()),L.Y*.33,null,29,'bloom',1.45);
        audio.pop(5+j);
      });
      say('A bow for the potters!','Ukłon dla garncarzy!');
    }
  }
  function takeOff(copy){
    if(s.flight)return;
    const p=s.pot;s.page=0;s.pour=null;
    s.saved.unshift(p);const kept=keep('shelf',s.saved);
    s.flight={p,start:now,from:s.turn};
    s.pot=copy?JSON.parse(JSON.stringify(copy)):make([1,2,6,5,7,0][s.saved.length%6],6,4,0,0,s.saved.length%3);
    s.ink=-1;s.turn=0;
    audio.pop(1);audio.pop(5,.11);audio.pop(8,.25);
    again('fresh');record();
    if(!kept)say('This shelf stays until you leave.','Ta półka zostanie do końca zabawy.');
    else if(copy)say('Back to the wheel!','Znowu na kole!');
    else say('A place on the shelf!','Hop, na półeczkę!');
  }
  function holdFriend() {
    const d=s.drag;
    if(d?.mode!=='friend'||d.moved)return;
    const duration=now-d.started;
    if(duration>.22){
      const seat=L.slots[d.i];
      c.beginPath();c.arc(seat.x,seat.y-43,seat.unit*.39,-PI*.5,TAU*clamp((duration-.22)/.58)-PI*.5);
      c.strokeStyle='#fffbc3';c.lineWidth=5;c.stroke();
    }
    if(duration>=.8&&!s.flight){
      s.drag=null;takeOff(d.p);
    }
  }
  function fly(){
    if(!s.flight)return;
    const {p,start,from}=s.flight;
    const v=clamp((now-start)/.81),t=v*v*(3-2*v);
    const dest=L.slots[0],x=mix(L.x,dest.x,t);
    const y=max((W.height(p)+p.r[0]*.2)*mix(L.k,slotScale(p,dest),t)+6,mix(L.y,dest.y,t)-sin(v*PI)*102);
    const k=mix(L.k,slotScale(p,dest),t);
    W.drawPot(p,x,y,k,{time:now,turn:from*(1-t),wiggle:sin(v*18),tilt:.28*sin(v*6.28),squash:.12*cos(v*9)*sin(v*PI)});
    if(v>=1){
      s.flight=null;audio.thud(voice(p).weight);sing(p,x,y-40);bubbles(x,y-20,null,18,'bloom');
      const other=pals().pots[1];
      if(other)wait(.38,()=>sing(other,L.slots[1].x,L.slots[1].y-37,1));
    }
  }
  function surprise() {
    const pick=n=>floor(random()*n);
    s.pot=make((s.pot.kind+1+pick(shapes.length-1))%shapes.length,pick(8),pick(4),pick(3),pick(3),pick(4));
    s.ink=-1;again('change');again('giggle');spin=3;
    bubbles(L.x,L.y-132,null,29,'bloom',1.6);audio.pop(3);audio.pop(5,.09);audio.pop(8,.19);
    say('Look who’s here!','Patrz, kto tu jest!');
    record();
  }
  function action(id,n=0) {
    const p=s.pot;
    again(id+n);
    if(id==='music')return music();
    if(id==='save')return takeOff();
    if(id==='surprise')return surprise();
    if(id==='sound'){
      s.mute=!s.mute;keep('mute',s.mute);audio.unlock(s.mute);audio.pop(4);
      return s.mute?say('Soft as a feather.','Cicho jak myszka.'):say('Hello, little sounds!','Słychać nas!');
    }
    if(id==='lang'){
      s.lang=s.lang==='pl'?'en':'pl';keep('lang',s.lang);language();audio.pop(6);
      return say('Hello, little potter!','Hej, mały garncarzu!');
    }
    if(id==='reset'){
      s.choir=false;s.page=0;s.ink=-1;s.turn=0;s.pot=make();s.flight=null;s.pour=null;spin=0;
      for(const key in taps)delete taps[key];
      for(const key in reactions)if(key!=='reset0'&&key!=='change')delete reactions[key];
      friends.reset(now);
      events.length=0;s.dust.length=0;again('change');audio.pop();record();
      return say('Fresh clay. Your shelf stays!','Nowa glina! Półka zostaje.');
    }
    if(id==='ink') {
      if(s.ink===n) {
        p.color=n;s.ink=-1;again('change');record();
        say('Dipped from head to toe!','Od stóp do głów!');
      } else {
        s.ink=n;
        say('Swipe to paint. Tap again to dip!','Maluj palcem. Dotknij farby drugi raz!');
      }
      bubbles(L.x,L.y-p.h*L.k,colors[n][0],10,'drop');
      audio.pop(2+n);return;
    }
    s.ink=-1;
    if(id==='shape'){
      reshape(p,(p.kind+1)%shapes.length);p.revision=(p.revision||0)+1;
      say('What a shape!','Ale kształt!');
    }
    if(id==='ears'){
      p.ears=(p.ears+1)%3;again('ears');
      say(['Where did my ears go?','A little pouring jug!','Two ticklish ears!'][p.ears],['Gdzie są moje uszka?','Dzbanuszek!','Dwa uszka z łaskotkami!'][p.ears]);
    }
    if(id==='feet'){
      p.feet=(p.feet+1)%3;again('feet');
      audio.thud(voice(p).weight,.15);audio.thud(voice(p).weight,.32);
      say('Tip tap, little toes!','Tup, tup, małe stópki!');
    }
    if(id==='face'){
      p.face=(p.face+1)%4;again('giggle');
      say(['Peekaboo!','Hee hee!','Just one more nap…','My new glasses!'][p.face],['A kuku!','Hi, hi!','Jeszcze chwilkę…','Moje okularki!'][p.face]);
    }
    if(id==='pattern'){
      p.pattern=(p.pattern+1)%5;spin=2.7;
      bubbles(L.x,L.y-100,null,10,'bloom');
      say('Round and round.','W kółko, w kółko.');
    }
    again('change');audio.note(p);record();
  }
  function wheelPoint(x,y) {
    const p=s.pot,dx=(x-L.x)/L.k,base=L.y/L.k-p.r.at(-1)*W.pitch-(p.feet?min(26,p.h*.106):0);
    const dy=y/L.k-base+p.h;
    let u=clamp(dy/p.h);
    for(let i=0;i<3;i++){
      const r=spline(p.r,u);
      u=clamp((dy-W.pitch*Math.sqrt(max(0,r*r-dx*dx)))/p.h);
    }
    const r=spline(p.r,u);
    return {dx,dy,u,r};
  }
  function dab(d,x,y) {
    const p=s.pot,{dx,u,r}=wheelPoint(x,y);
    const a=Math.asin(clamp(dx/r,-1,1))-s.turn;
    if(!d.stroke) {
      d.stroke={color:s.ink>=0?s.ink:(p.color===5?3:5),width:.066,points:[]};
      p.strokes.push(d.stroke);if(p.strokes.length>36)p.strokes.shift();
    }
    const arr=d.stroke.points;
    const prev=arr.at(-2)??a,v=arr.at(-1)??u,n=max(1,Math.ceil(hypot(a-prev,(v-u)*3)*12));
    if(arr.length&&hypot(a-prev,v-u)<.012)return;
    for(let i=1;i<=n;i++)arr.push(mix(prev,a,i/n),mix(v,u,i/n));
    if(arr.length>960)arr.splice(0,arr.length-960);
    s.contact={x,y};again('contact');
  }
  function down(x,y,e) {
    if(s.drag)return;
    audio.unlock(s.mute);
    const p=s.pot;
    for(let i=L.buttons.length-1;i>=0;i--){
      const b=L.buttons[i];
      if(hypot(x-b.x,y-b.y)<b.r*1.16){
        action(b.id,b.n);
        if(b.id==='ink'&&s.ink>=0){
          s.drag={mode:'dip',id:e.pointerId,x,y,lastX:x,lastY:y};
          canvas.setPointerCapture(e.pointerId);
        }
        return;
      }
    }
    const {pots,count}=pals();
    if(count>1&&hypot(x-L.shelfX-L.shelfW/2,y-L.shelfY-L.rows*156+110)<39){
      s.pour=null;s.page=(s.page+1)%count;audio.pop(3);return;
    }
    const visitor=friends.find(x,y);
    if(visitor){
      friends.tap(visitor,s,now);
      if(visitor.startsWith('bell')){
        s.drag={mode:'bells',id:e.pointerId,bell:visitor};
        canvas.setPointerCapture(e.pointerId);
      }
      return;
    }
    for(const [i,pal] of pots.entries()){
      const slot=L.slots[i];
      if(abs(x-slot.x)<slot.unit*.5&&y>slot.y-123&&y<slot.y+19){
        sing(pal,slot.x,slot.y-58);
        if(!s.flight&&!s.pour){
          s.drag={p:pal,i,k:slotScale(pal,slot),id:e.pointerId,mode:'friend',x,y,lastX:x,lastY:y,started:now};
          canvas.setPointerCapture(e.pointerId);
        }
        return;
      }
    }
    const {dx,dy,u,r}=wheelPoint(x,y),ax=abs(dx);
    if(ax<=max(...p.r)+66&&dy>=-55&&y<L.y+9){
      let part='body';
      if(ax>r+13&&p.ears&&(dx>0||p.ears===2)&&u>.11&&u<.79)part='ears';
      if(p.feet&&y>L.y-L.k*34)part='feet';
      if(u>.3&&u<.58&&ax<min(77,r*.63))part='face';
      s.drag={id:e.pointerId,x,y,lastX:x,lastY:y,part,dx,dy,u,side:dx<0?-1:1,r,
        h:p.h,mode:'pending',started:now};
      canvas.setPointerCapture(e.pointerId);
      again('contact');s.contact={x,y};audio.pop(1);
      return;
    }
    if(hypot(x-L.skyX,y-L.skyY)<min(83,L.winW*.28)){
      const act=next('sun',3);
      again('sun');again('beam');bubbles(x,y,null,23);
      if(act===0){
        audio.chime(1);audio.chime(3,.13);audio.chime(5,.25);again('rainbow');
        say('A ribbon of sunshine!','Słoneczna wstążka!');
      }else if(act===1){
        friends.callBird(now);audio.chirp(1);say('A visitor!','Mamy gościa!');
      }else{
        audio.chime(4);
        for(let i=0;i<5;i++)wait(.12*i,()=>bubbles(L.X*(.15+i*.17),L.winY+78,null,15,'bloom',.77));
        say('A shower of tiny flowers!','Padają kwiatuszki!');
      }
      return;
    }
    if(abs(x-L.x)<224*L.k&&y>L.y-40&&y<L.y+133*L.k) {
      spin=spin>2?.2:6;again('wheel');
      audio.thud(voice(p).weight);audio.hiss(1800,.5,.16);
      audio.pop(2,.13);audio.pop(4,.25);
      return;
    }
    if(L.brush>.52&&abs(x-L.brushX)<93*L.brush&&y>L.y+65-292*L.brush&&y<L.y+94){
      again('brushes');action('pattern');
      bubbles(x,y,colors[(p.pattern+1)%6][0],13,'drop');return;
    }
    if(x<L.winX+L.winW+22&&y<L.winY+L.winH+10){
      friends.callBird(now);
      audio.chirp(next('sky',3));bubbles(x,y,'#fff5b4',13,'spark');
      return;
    }
    if(x>L.shelfX&&x<L.shelfX+L.shelfW&&y<L.wall){
      pots.forEach((pal,j)=>wait(.09*j,()=>{
        const slot=L.slots[j];
        if(slot)sing(pal,slot.x,slot.y-41,j%2);
      }));
      return;
    }
    if(y>=L.wall){
      audio.thud(x/L.X);bubbles(x,y,colors[next('floor',6)][0],8,'drop',.51);
    }else{
      audio.pop(floor(x/L.X*7));bubbles(x,y,null,10,'bloom');again('sun');
    }
  }
  function move(x,y) {
    s.look={x:clamp((x-L.x)/180,-1,1),y:clamp((y-L.y+146)/155,-1,1)};
    const d=s.drag,p=s.pot;
    if(!d)return;
    if(d.mode==='bells'){
      const id=friends.find(x,y);
      if(id?.startsWith('bell')&&d.bell!==id){
        friends.tap(id,s,now);d.bell=id;
      }
      return;
    }
    const a=(x-d.x)/L.k,b=(y-d.y)/L.k;
    if(d.mode==='friend'){
      d.lastX=x;d.lastY=y;if(hypot(a,b)>11)d.moved=true;
      return;
    }
    if(d.mode==='dip'){
      d.lastX=x;d.lastY=y;
      const pt=wheelPoint(x,y);
      if(abs(pt.dx)>pt.r+7||pt.dy<0||y>L.y-p.r.at(-1)*L.k*.2)return;
      d.mode='paint';
    }
    if(d.mode==='pending'){
      if(hypot(a,b)<4)return;
      const edge=abs(d.dx)>d.r*.61;
      if(s.ink!==-1||(!edge&&abs(a)>abs(b)*.92))d.mode='paint';
      else if(d.dy<25&&abs(b)>abs(a))d.mode='rim';
      else d.mode='shape';
      if(d.mode==='paint')dab(d,d.x,d.y);
    }
    const {dx,u}=wheelPoint(x,y);
    if(d.mode==='paint') {
      spin=max(spin,1.43);dab(d,x,y);
    }else{
      if(d.mode==='rim')p.h=clamp(d.h-b,116,312);
      const target=d.r+a*d.side;
      const v=d.mode==='rim'?0:u;
      const n=max(1,Math.ceil(abs(v-d.u)*31));
      for(let i=1;i<=n;i++)press(p,mix(d.u,v,i/n),mix(d.prev??d.r,target,i/n),.86);
      d.prev=target;d.u=v;
      p.revision=(p.revision||0)+1;
      s.contact={x,y};again('contact');
    }
    if(now>nextSound){audio.brush(u,d.mode==='paint'?s.ink:1);nextSound=now+.068}
    d.lastX=x;d.lastY=y;
  }
  function release(cancel=false) {
    const d=s.drag;
    if(!d)return;
    s.drag=null;
    if(d.mode==='dip'||d.mode==='bells')return;
    if(d.mode==='friend'){
      if(cancel)return;
      const turns=voices.get(d.p)?.times||1;
      if(d.moved||d.p.ears===1||turns%3===2){
        decant(d.p,d.i,d.moved?{x:d.lastX,y:d.lastY+W.height(d.p)*d.k*.625,k:d.k*1.25}:null);
      }else if(turns%3===0) {
        pals().pots.forEach((pal,j)=>wait(.11*(j+1),()=>sing(pal,L.slots[j]?.x??L.x,L.slots[j]?.y-50||L.y,j%3)));
      }else wait(.32,()=>sing(s.pot,L.x,L.y-168,1));
      return;
    }
    if(!cancel&&d.mode==='pending'){
      if(s.ink>=0){
        const stroke={color:s.ink,width:.065,points:[]};
        for(let i=0;i<=100;i++)stroke.points.push(i/100*TAU,d.u);
        s.pot.strokes.push(stroke);
        if(s.pot.strokes.length>36)s.pot.strokes.shift();
        s.ink=-1;audio.pop(6);bubbles(d.x,d.y,colors[stroke.color][0],7,'drop');
      }else if(d.part==='body')action('shape');
      else if(d.part==='face')action('face');
      else {
        const turn=next(d.part,3);
        again(d.part);again('giggle');sing(s.pot,L.x,L.y-173,turn);
        if(d.part==='ears'){
          audio.chime(3+turn);bubbles(d.x,d.y,null,8,'bloom',.65);
          if(turn===1)friends.callBird(now);
          if(turn===2){again('rainbow');spin=4}
        }else{
          for(let i=0;i<turn+2;i++)wait(.16*i,()=>{
            again('feet');audio.thud(voice(s.pot).weight);
            bubbles(L.x+(i%2?-1:1)*54,L.y-8,null,4,'spark',.62);
          });
        }
      }
    }else if(!cancel) {
      if(d.mode==='paint') {
        W.finishStripe(d.stroke,now);spin=1.37;s.ink=-1;audio.pop(7);
      }
      else {again('change');audio.note(s.pot)}
    }
    record();
  }
  function frame(ms) {
    requestAnimationFrame(frame);
    const elapsed=ms-last;
    if(elapsed<(s.drag||s.flight||s.choir||s.pour?14:30))return;
    const dt=min(.055,elapsed*.001);last=ms;now+=dt;
    if(now>capUntil)caption.classList.remove('show');
    for(let i=events.length-1;i>=0;i--)if(events[i].at<=now)events.splice(i,1)[0].fn();
    spin*=exp(-dt*1.6);
    s.turn+=dt*(.36+spin+(s.drag?.mode==='paint'?1.9:0));
    if(s.drag?.mode==='paint')dab(s.drag,s.drag.lastX,s.drag.lastY);
    if(!s.drag)s.turn%=TAU;
    chorus();
    flags=clamp(flags+dt*(s.choir?1.8:-1.6));
    c.drawImage(bg,0,0,L.X,L.Y);
    const arch=ago('rainbow');
    W.sky(L,now,clamp(min(arch*1.6,(5-arch)*1.5)),clamp(1-ago('beam')*.65));
    W.sun(L.skyX,L.skyY,min(42,L.winW*.121),now,hit('sun'));
    W.garland(L,now,flags,beat);
    friends.draw(L,s,now);
    showShelf();
    if(L.brush>.52)W.brushes(L.brushX,L.y+65,L.brush,now,hit('brushes'));
    W.wheel(L,s.turn,hit('wheel'));
    const p=s.pot, {jump,wave,song,tilt}=pose(p);
    const fresh=clamp((ago('fresh')-.23)/.51),heel=hit('feet'),ear=hit('ears');
    const wobble=sin(ago('change')*23)*hit('change');
    const up=(s.pour?4:18)*jump+heel*abs(sin(ago('feet')*18))*33;
    shade(L.x+9,L.y+1,158*L.k,34*L.k,.64-jump*.25);
    if(fresh>0)W.drawPot(p,L.x,L.y-up,L.k*min(1.03,fresh*1.19),{
      time:now,turn:s.turn,tilt:tilt+heel*.18*sin(ago('feet')*25),
      squash:wave*(s.pour?.022:.127)+wobble*.11+(s.drag?0:.008*sin(now*2)),song,wiggle:wave+ear*sin(ago('ears')*27),
      action:hit('giggle')?'giggle':s.drag?'ooh':'',look:s.look,moving:s.drag?.mode==='shape'||s.drag?.mode==='rim'});
    friends.little(L,s,now);
    friends.bird(L,s,now);
    W.tools(L,s,now,hit);
    holdFriend();
    fly();
    W.pour(L,s,now,sing,bubbles);
    if(s.drag?.mode==='friend'&&s.drag.moved)W.held(s.drag,now);
    if(s.drag?.mode==='dip'&&s.ink>=0){
      const {lastX:x,lastY:y}=s.drag;
      oval(x,y,11,15,colors[s.ink][0],'#fff4c8',2);dot(x-3,y-6,3,'#fff6d7');
    }
    particles();
    if(hit('contact')&&s.contact) {
      const {x,y}=s.contact;
      dot(x,y,9+22*(1-hit('contact')),null,'#fff4c995',2);
    }
  }
  canvas.addEventListener('pointerdown',e=>down(e.clientX/L.S,e.clientY/L.S,e));
  canvas.addEventListener('pointermove',e=>{if(!s.drag||s.drag.id===e.pointerId)move(e.clientX/L.S,e.clientY/L.S)});
  canvas.addEventListener('pointerup',e=>{if(s.drag?.id===e.pointerId)release()});
  canvas.addEventListener('pointercancel',e=>{if(s.drag?.id===e.pointerId)release(true)});
  canvas.addEventListener('lostpointercapture',e=>{if(s.drag?.id===e.pointerId)release(true)});
  canvas.oncontextmenu=e=>e.preventDefault();
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    if(s.drag)return;
    const id={m:'sound',s:'surprise',r:'reset',l:'lang',p:'pattern',Enter:'save',' ':'music',ArrowRight:'shape'}[e.key.length===1?e.key.toLowerCase():e.key];
    if(id){e.preventDefault();audio.unlock(s.mute);action(id)}
  });
  addEventListener('resize',resize);
  addEventListener('pagehide',record);
  resize();language();
  say('Slide a finger up my side!','Pogłaszcz mnie po boczku!',5);
  requestAnimationFrame(frame);
})(Pots);
