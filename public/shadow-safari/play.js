(() => {
  'use strict';
  const { pen, PI, TAU, sin, cos, abs, atan2, exp, hypot, min, max, mix, clamp, smooth, bounce, seed, foley }=Fort;
  const $=id=>document.getElementById(id);
  const c=$('show').getContext('2d',{alpha:false}), p=pen(c), things=Fort.objects();
  const { path, line, oval, box, star, place, end, glow, ramp, radial }=p;
  const actions=[
    ['A comb with a grin!','Grzebień z uśmiechem!','Say aaah!','Powiedz aaa!','King of the sock drawer.','Król szuflady ze skarpetkami.'],
    ['A sock with two ears!','Skarpetka z uszami!','Someone packed a carrot.','Ktoś spakował marchewkę.','Look at those ears go!','Ależ te uszy latają!'],
    ['A little more tea?','Jeszcze herbatki?','Tiptoe, little teapot.','Na paluszkach, słoniku.','A crown for the cup!','Korona dla filiżanki!'],
    ['A fan of feathers!','Wachlarz z piórek!','A very fancy bow.','Jaki piękny ukłon!','Fold up the rainbow.','Zwijamy tęczę.'],
    ['A ball of yarn takes a walk.','Kłębek idzie na spacer.','Eyes this way, please!','Oczka w tę stronę!','The queen of slow.','Królowa ślimaków.']
  ];
  const labels={language:['Polski','English'],sound:['Mute','Wycisz'],again:['Play again','Od początku'],lucky:['Surprise','Niespodzianka'],parade:['Shadow parade','Parada cieni']};
  const names=[['Comb','Grzebień'],['Sock','Skarpetka'],['Cup','Filiżanka'],['Whisk','Trzepaczka'],['Ball of yarn','Kłębek']];
  const intro=['Shine a light on a little treasure.','Poświeć na mały skarb.'];
  const paradeLine=['Make way for the shadow parade!','Miejsce dla parady cieni!'];
  const random=Math.random, key='shadow-safari-';
  function recall(k) { try{return localStorage.getItem(key+k);}catch{return null;} }
  function keep(k,v) { try{localStorage.setItem(key+k,v);}catch{} }
  let lang=/^pl/i.test(new URLSearchParams(location.search).get('lang')||recall('lang')||navigator.language)?1:0;
  let muted=recall('mute')==='1', caption=intro, t=0, L,scene,cast=[],focus=2,beam,gesture,particles=[],march=null,last=0;
  let story=null,preview=true;
  let moth={x:0,y:0,hit:-20}, visit=12, torchHit=-3, count=0;
  const taps=names.map(()=>-9), tricks=names.map(()=>0);
  const dust=Array.from({length:80},(_,i)=>{const r=seed(i*512);return [r(),r(),r(),r()];});
  function say(en,pl) {
    caption=[en,pl]; $('words').textContent=caption[lang];
  }
  function translate() {
    document.documentElement.lang=lang?'pl':'en';
    $('language').textContent=lang?'EN':'PL';
    $('sound').setAttribute('aria-pressed',muted);
    labels.sound=muted?['Sound on','Włącz dźwięk']:['Mute','Wycisz'];
    for(const [k,v] of Object.entries(labels)){
      $(k).title=v[lang]; $(k).setAttribute('aria-label',v[lang]);
    }
    names.forEach((v,i)=>$('thing'+i).setAttribute('aria-label',v[lang]));
    say(...caption);
  }
  function layout() {
    const w=innerWidth,h=innerHeight,unit=min(h/800,w/760), W=w/unit,H=h/unit;
    const small=W/H<.93,d=min(2,unit*(devicePixelRatio||1),Math.sqrt(2350000/(W*H)));
    const base=H*(small?.60:.69),top=H*(small?.129:.116);
    const scale=small?min(1.32,W/648,H/1230):min(1.18,W/1020),mid=(top+base)*.50;
    const spots=names.map((_,i)=>{
      const [x,y]=small?[[.18,.676],[.32,.81],[.50,.675],[.82,.676],[.68,.81]][i]:
        [[.124,.804],[.308,.79],[.5,.779],[.688,.783],[.867,.795]][i];
      const px=W/2+(x-.5)*min(W,small?W:2050);
      const el=$('thing'+i);
      Object.assign(el.style,{left:(px-97*scale)*unit+'px',top:(y*H-73*scale)*unit+'px',width:194*scale*unit+'px',height:146*scale*unit+'px'});
      return {x:px,y:y*H};
    });
    L={W,H,unit,d,base,small,top,mid,scale,spots,tx:small?W*.112:W*.063,ty:H*(small?.865:.909)};
    c.canvas.width=Math.round(W*d); c.canvas.height=Math.round(H*d);
    c.setTransform(d,0,0,d,0,0);c.lineJoin=c.lineCap='round';
    scene=Fort.scenery(L);
    gesture=null;particles=[];
    cast.forEach(a=>a.x=null);
  }
  function actor(id,age=0) {
    return {id,born:t-age,hit:t-age,act:tricks[id]%3,x:null,y:null,s:0};
  }
  function reset(open=false) {
    story=null;preview=open;
    tricks.fill(0);taps.fill(-9);cast=open?[actor(2,4)]:[];
    focus=open?2:-1;beam={x:.5,y:.5,X:.5,Y:.5};march=null;count=0;
    particles=[];gesture=null;visit=t+11;moth.hit=-9;
    $('parade').setAttribute('aria-pressed',false);
    say(...intro);
  }
  function scatter(x,y,n=11,kind='star') {
    for(let i=0;i<n;i++) {
      const a=random()*TAU,r=40+random()*108;
      particles.push({x,y,vx:r*cos(a),vy:r*sin(a)-86,born:t,size:3+random()*10,kind,life:.85+random()*.62});
    }
    particles=particles.slice(-135);
  }
  function solo(id) {
    const pal=cast.find(a=>a.id===id);
    if(!pal||march)return;
    cast=[pal];story=null;focus=id;preview=false;
    beam.X=beam.Y=.5;
    scatter(pal.x,pal.y,24,'heart');
    foley.effect('flit');
    say('Just you and me.','Tylko ty i ja.');
  }
  function wake(id,again=true,fromShadow=false) {
    if(march) { const finger=gesture;reset();gesture=finger; }
    if(preview && !fromShadow) cast=[];
    preview=false;
    const a=cast.find(o=>o.id===id);
    focus=id;
    if(a) {
      if(again) a.act=(++tricks[id])%3;
      a.hit=t;
    } else {
      if(cast.length===3) cast.shift();
      cast.push(actor(id));
      story=cast.length>1 ? Fort.pair(cast,t):null;
    }
    const j=2*(tricks[id]%3);
    if(!a && story) say(...story.caption);
    else say(...actions[id].slice(j,j+2));
    taps[id]=t;
    const spot=L.spots[id];
    beam.X=.5+(spot.x/L.W-.5)*.24;beam.Y=.5;
    scatter(spot.x,spot.y-35,12);
    if(a && a.x!=null) scatter(a.x,a.y-23,13,id===2?'bubble':'star');
    foley.effect(id,j/2);
  }
  function parade() {
    if(march) { reset();foley.effect('tap');return; }
    beam.X=beam.Y=.5;
    story=null;preview=false;
    march={start:t,step:-1};focus=-1;
    cast=[0,1,2,3,4].map(i=>actor(i,.22));
    $('parade').setAttribute('aria-pressed',true);
    say(...paradeLine);
  }
  function surprise() {
    if(march) reset();
    const id=(focus+1+Math.floor(random()*4))%5;
    preview=false;
    wake(id);
    if(++count%3===0) parade();
    else { moth.hit=t; scatter(L.W*.5,L.mid,34,'heart'); }
  }
  function fire(id) {
    if(id==='sound') {muted=!muted;keep('mute',+muted);foley.mute(muted);translate();return;}
    foley.unlock();
    if(id==='language') {lang=1-lang;keep('lang',lang?'pl':'en');translate();foley.effect('pop');}
    if(id==='lucky') surprise();
    if(id==='parade') parade();
    if(id==='again') {reset();foley.effect('tap');}
  }
  function aim(x,y) {
    beam.X=clamp(x/L.W,.09,.91);
    beam.Y=clamp((y-L.top)/(L.base-L.top),0,1);
  }
  function nearest(x,y) {
    return L.spots.findIndex(o=>hypot((x-o.x)/(111*L.scale),(y-o.y)/(85*L.scale))<1);
  }
  function tap(x,y) {
    const id=nearest(x,y);
    gesture.over=gesture.target=id;
    if(id!==-1) { wake(id);return; }
    if(hypot(x-L.tx,y-L.ty)<77 || (x<L.tx && y>L.ty)) {
      torchHit=t;
      if(focus<0) wake(2); else {beam.Y=beam.Y>.45?.16:.86;foley.effect('pop');}
      scatter(L.tx,L.ty,16);return;
    }
    if(hypot(x-moth.x,y-moth.y)<56) {
      moth.hit=t;scatter(x,y,18,'heart');foley.effect('flit');say('Tickly wings!','Skrzydełka łaskoczą!');return;
    }
    const bulb=scene.bulbs.find(o=>hypot(x-o.x,y-o.y-13)<44);
    const cord=scene.cords.find(o=>abs(x-o.x)<54 && y>o.y-46 && y<o.y+139);
    if(bulb||cord){
      (bulb||cord).hit=t;scatter(x,y);
      foley.effect(bulb?'lamp':'tap',scene.bulbs.indexOf(bulb));
      say(...(bulb?['A little sun!','Małe słoneczko!']:['Wiggle, tassel!','Tańcz, frędzelku!']));
      return;
    }
    if(story?.token) {
      const o=story.token;
      if(hypot(x-o.x,y-o.y)<max(o.r,42)) {
        story.hit=t;story.spinAt=t-story.start;
        scatter(x,y,16,story.key==='12'?'bubble':'heart');
        for(const a of cast) {a.hit=t; a.act=(a.act+1)%3;}
        say(...story.caption);foley.effect('flit');return;
      }
    }
    const pal=[...cast].reverse().find(a=>a.x!=null&&hypot((x-a.x)/155,(y-a.y)/118)<a.s);
    if(pal) {
      if(march) { pal.hit=t; pal.act=(pal.act+1)%3;foley.effect(pal.id);scatter(x,y); }
      else {gesture.target=pal.id; wake(pal.id,true,true);}
      return;
    }
    aim(x,y);
    scatter(x,y,12); foley.effect('pop',count%4);
    if(!cast.length) say(...intro);
  }
  c.canvas.addEventListener('pointerdown',e=>{
    e.preventDefault();foley.unlock();
    const x=e.clientX/L.unit,y=e.clientY/L.unit;
    c.canvas.setPointerCapture(e.pointerId);
    gesture={id:e.pointerId,x,y,over:-1,target:-1,start:t,lastX:x,lastY:y};
    tap(x,y);
  });
  c.canvas.addEventListener('pointermove',e=>{
    if(!gesture || gesture.id!==e.pointerId) return;
    const x=e.clientX/L.unit,y=e.clientY/L.unit;
    if(!gesture.moved && hypot(x-gesture.x,y-gesture.y)<10)return;
    gesture.moved=true;
    const {lastX,lastY}=gesture;
    // A quick swipe can cross several objects between two browser events.
    const steps=max(1,Math.ceil(hypot(x-lastX,y-lastY)/(68*L.scale)));
    for(let i=1;i<=steps;i++) {
      const X=mix(lastX,x,i/steps),Y=mix(lastY,y,i/steps);
      const id=nearest(X,Y);
      if(id<0) aim(X,Y);
      else if(id!==gesture.over) wake(id,false);
      gesture.over=id;
    }
    gesture.lastX=x;gesture.lastY=y;
    if(random()<.22) scatter(x,y,1);
  });
  for (const event of ['pointerup','lostpointercapture','pointercancel']) c.canvas.addEventListener(event,e=>{if(gesture?.id===e.pointerId)gesture=null;});
  names.forEach((_,i)=>{
    const b=document.createElement('button');b.id='thing'+i;
    b.onclick=e=>{foley.unlock();wake(i);if(e.shiftKey) solo(i);};$('keys').appendChild(b);
  });
  Object.keys(labels).forEach(id=>$(id).onclick=()=>fire(id));
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    const b={m:'sound',s:'lucky',p:'parade',r:'again',l:'language'}[e.key.toLowerCase()];
    if(b) fire(b);
    if(/^Digit[1-5]$/.test(e.code)) {const i=+e.code[5]-1;foley.unlock();wake(i);if(e.shiftKey)solo(i);}
    if(e.key.startsWith('Arrow')) {
      e.preventDefault();
      beam.X=clamp(beam.X+({ArrowLeft:-.15,ArrowRight:.15}[e.key]||0));
      beam.Y=clamp(beam.Y+({ArrowUp:-.23,ArrowDown:.23}[e.key]||0));
    }
  });
  function flutter(x,y,size) {
    place(x,y,.23*sin(t*3),size);
    glow(0,0,66,59,'#ffec9cca','#ffae4919','#ffdf5600');
    for(let i of [-1,1]) {
      place(0,0,0,i*(.73+.26*cos(t*16)),1);
      path('M0 4 Q3 -12 23 -19 Q42 -11 17 2 Q26 16 15 14 Q7 13 0 4','#ffcb67','#532441',2.4);
      path('M2 3 Q6 -10 23 -16 Q23 -3 2 3','#fffad1');
      oval(19,-9,4,4,'#e57555'); line('M0 -3 Q6 -17 10 -16','#42203f',2); end();
    }
    oval(0,2,4,11,'#4b2542');
    end();
  }
  function extras(bx,by,r) {
    const {W,base,small,H,mid}=L,age=t-moth.hit;
    moth.x=clamp(bx+r*.82+40*sin(t*1.6)+90*bounce(age,6,1),.115*W,.88*W);
    moth.y=clamp(by-r*.43+39*sin(t*2.7)-115*bounce(age,5,1.3),L.top+51,base-70);
    flutter(moth.x,moth.y,small?1.18:.87);
    if(t>visit) visit=t+14+random()*15;
    if(visit-t<7) {
      const k=(visit-t)/7;
      for(let j=0;j<3;j++) flutter(W*(1-k)-j*46-60,mid+sin(t*3+j)*46+30*j,.56+.15*j);
    }
    for(const [x,y,a,s] of dust) {
      const X=x*W+15*cos(t*a),Y=(y*base-t*(8+s*14))%base;
      const flux=(1+sin(t*(1+a)+s*33))*.5;
      if(Y>L.top) { c.globalAlpha=flux;
        star(X,Y,1.2+4*s,'#fff8c3',4,t*a,.26); }
    }
    c.globalAlpha=1;
  }
  function friends(dt,bx,by,r) {
    const {W,H,base,mid,top,small}=L;
    const many=cast.length,beat=t*9.817, span=base-top;
    const age=march?t-march.start:0;
    if(march && Math.floor(age/.32)>march.step) {
      const i=++march.step;
      if(i<26){
        const id=i%5; taps[id]=t;
        if(i%2===0)foley.effect('tap');else foley.effect('lamp',id);
        scatter(L.spots[id].x,L.spots[id].y-51,9);
      }
    }
    const play=story && Fort.blocking(story,L,cast,t,bx,by);
    if(play){
      Fort.sceneProp(p,play,things,story,false);
      const landing=Math.floor(play.a/PI);
      if(landing>story.landed && play.age<8 && ['01','02','03','moon'].includes(play.key)){
        story.landed=landing;
        scatter(story.token.x,story.token.y,5);
        foley.effect('pop',landing%4);
      }
    }
    cast.forEach((a,i)=>{
      let k=min(span/322,W/545)*(.88+beam.y*.33),X=bx,Y=mid+(by-mid)*.54;
      const pose=play?.positions[a.id];
      if(pose) ({k,X,Y}=pose);
      if(march) {
        const pos=((i*1.2+age*.82)%6-1)/4.2;
        if(a.x!=null && a.x-pos*W>W*.65) a.x=pos*W;
        k=min(span/390,W/1160);
        X=pos*W; Y=mid+span*.096+sin(t*3+i*1.3)*41-abs(sin(beat))*.08*span;
      } else if(!pose) {
        k*=[.95,.83,.97,.94,.98][a.id];
        X=clamp(X,W*.1+163*k,W*.90-163*k);
        Y+=k*[13,25,5,14,9][a.id];
        Y=clamp(Y,top+(a.id===1?202:146)*k,base-k*119-3);
      }
      const elapsed=t-a.hit, life=t-a.born;
      const wig=bounce(elapsed,14,2.8),u=smooth(0,.35,elapsed)*(1-smooth(1.05,1.78,elapsed));
      const m=smooth(.28,1.05,life)*(march?1-smooth(7.7,8.5,age):1);
      const n=1-exp(-dt*9);
      if(a.x==null){
        const fresh=life<.2 && !march;
        a.x=fresh?mix(X,L.spots[a.id].x,.51):X;
        a.y=fresh?base-k*76:Y;
        a.s=k*(fresh?.49:1);
      }
      a.x=mix(a.x,X,n);a.y=mix(a.y,Y,n);a.s=mix(a.s,k,n);
      const s=a.s*(1+.07*wig),jump=abs(wig)*13+(a.id===1?27:13)*u;
      const walk=march?1:gesture?.over===-1?.74:.13;
      const y=a.y+s*(3*cos(3*t+a.id)-jump);
      const tilt=(beam.x-.5)*.37+.04*sin(t*2+i)+.10*wig+(pose?.lean||0);
      const dir=pose?.flip?-1:1;

      glow(a.x,y+[85,116,112,102,97][a.id]*s,125*s,13*s,'#5b222966','#64212a00');
      place(a.x,y,tilt,dir*s*(1-wig*.08),s*(1+wig*.12));
      const look=story?.token||moth;
      const toMoth=dir*(look.x-a.x)/s;
      if(march)c.globalAlpha=1-smooth(8.42,9,age);
      c.shadowColor='#531c427d';c.shadowBlur=6*L.d*s;c.shadowOffsetX=4*L.d*(.5-beam.x);c.shadowOffsetY=3*L.d;
      Fort.puppet(c,a.id,{m,t,u,wig,act:a.act,walk,beat,lookX:clamp(toMoth/160,-1,1),lookY:clamp((look.y-y)/(s*160),-1,1),blink:(t*1.12+i*1.8)%4.8<.14,squint:wig<-.28});
      c.shadowColor='transparent';
      if(a.id===2 && m>.5 && !march && !story) {
        for(let j=0;j<8;j++){
          const f=(t*.29+j*.125)%1;
          const x=168-123*f+12*sin(f*PI*3+j), yy=-89-66*f-15*sin(f*PI);
          c.globalAlpha=sin(f*PI)**.7;
          if(j%2) {
            oval(x,yy,7+j,7+j,'#fff4d63b',0,'#a74638',1.8);
            oval(x-2,yy-5,2.2,2.2,'#fffef3');
          } else star(x,yy,8+j,'#9b3b37',5,f*PI*2);
        }
      }
      end();
    });
    if(play) Fort.sceneProp(p,play,things,story,true);
    if(march&&age>=9) {reset();say('All tucked in.','Wszyscy pod kocykiem.');}
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const step=now-last;
    if(step<(gesture?15:31)) return;
    const dt=min(.064,step*.001);last=now;t+=dt;
    const {W,H,d,base,mid,tx,ty,scale,small}=L;
    if(gesture && !gesture.moved && gesture.target>=0 && t-gesture.start>.65) {
      solo(gesture.target);gesture.target=-1;
    }
    beam.x=mix(beam.x,beam.X,1-exp(-dt*13));beam.y=mix(beam.y,beam.Y,1-exp(-dt*13));
    const bx=beam.x*W+sin(t*.72)*5,by=mid+(beam.y-.5)*(base-L.top)*.69+5*cos(t*.62);
    const r=min(W*.47,(base-L.top)*(.517+.144*beam.y))*(1+.013*sin(t*1.83));
    c.drawImage(scene.back,0,0,W,H);
    glow(bx,by,r*1.47,r*1.47,'#ffeda1','#ffdc7f8e','#ff8e3500');
    glow(bx,by,r*1.04,r,'#fff6bfdb',[.64,'#ffedabcf'],[.885,'#ffe085ab'],[.936,'#ffe59680'],[.965,'#ffd48434'],'#ffb54400');
    if(cast.length>1) glow(W*.5,mid,W*.54,r*1.20,'#fff6b8bf','#ffe88795','#ffe49700');
    friends(dt,bx,by,r);
    c.drawImage(scene.front,0,0,W,H);
    Fort.trim(p,scene,t,march);
    const rot=atan2(bx-tx,ty-by),len=hypot(tx-bx,ty-by);
    place(tx,ty,rot);
    const width=r*.91;
    path('M-42 0 L-'+width+' -'+len+' H'+width+' L42 0Z',ramp(0,0,0,-len,'#ffed9ebd','#ffcd5629','#ffdd7800'));
    end();
    extras(bx,by,r);
    L.spots.forEach(({x,y},i)=>{
      const action=t-taps[i], w=bounce(action,16,3.8);
      const selected=i===focus;
      glow(x,y+17,153*scale,110*scale,selected?'#ffcd57b0':'#ffb9493d','#ea713800');
      glow(x,y+48*scale,111*scale,25*scale,'#080629e6','#0c062988','#0e061f00');
      const s=scale*(1+.12*w+(selected?.062:0));
      place(x,y-(selected?8+3*sin(t*3):0)-abs(w)*19,w*.37,s);
      c.shadowColor='#170c29ce';c.shadowBlur=9*d;c.shadowOffsetY=8*d;
      c.drawImage(things[i],-126,-91,252,182);end();
      if(selected) {
        for(let j=0;j<3;j++) star(x+(j-1)*79*scale,y+(-69+11*sin(t*4+j))*scale,scale*(6+4*sin(t*3+j)),'#fff1a7',4,t*.23,.32);
      }
    });
    if(gesture && !gesture.moved && gesture.target>=0 && t-gesture.start>.17) {
      const age=t-gesture.start;
      c.beginPath(); c.arc(gesture.x,gesture.y,49,-PI/2,-PI/2+TAU*(age-.17)/.48);
      c.strokeStyle='#fff7af';c.lineWidth=5;c.stroke();
    }
    Fort.torch(p,tx,ty,rot,small?1.12:1,exp(-abs(t-torchHit)*5));
    particles=particles.filter(a=>t-a.born<a.life);
    for(let a of particles) {
      const age=t-a.born,f=age/a.life,s=a.size*(1-f**3);
      place(a.x+age*a.vx,a.y+a.vy*age+(a.kind==='bubble'?-23:102)*age*age,f*3,s);
      if(a.kind==='heart') path('M0 1 Q-2 -.8 -.8 -1 Q-.3 -1 0 -.5 C1 -1.6 2 -.6 0 1','#ff9562','#fff6a6',.18);
      else if(a.kind==='bubble') oval(0,0,1.3,1.3,'#fff9c03d',0,'#fff8ba',.16);
      else star(0,0,1,'#fff4b1',5);
      end();
    }
  }
  addEventListener('resize',layout);
  addEventListener('visibilitychange',()=>{last=performance.now();gesture=null;});
  if(muted)foley.mute(true);
  layout();reset(true);translate();requestAnimationFrame(frame);
})();
