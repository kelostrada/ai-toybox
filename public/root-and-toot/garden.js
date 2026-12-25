(function(G){
  'use strict';
  const {min,max,sin,cos,hypot,PI,floor,random,abs,round}=Math;
  const {paper,put,pop,dot,oval,ball,clamp,spark,stroke,shape,pulse,leaf,flower,TAU}=G.brush;
  const {track,along,nearest,curve,mix,distance,connect}=G.water;
  const {play}=G.sound, $=id=>document.getElementById(id);
  const canvas=$('garden'),c=canvas.getContext('2d',{alpha:false});
  const landscape=document.createElement('canvas'),back=landscape.getContext('2d',{alpha:false});
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const store=(key,value)=>{
    try{
      if(value===undefined)return localStorage.getItem('root-toot:'+key);
      localStorage.setItem('root-toot:'+key,value);
    }catch{}
  };
  let pl=/^pl/i.test(new URLSearchParams(location.search).get('lang')||store('lang')||navigator.language);
  let muted=store('mute')==='yes';
  const hints=[
    ['Tap a root or draw in the soil.','Dotknij korzonka albo rysuj w ziemi.'],
    ['A little rain, please, Cloud!','Chmurko, poproszę o deszczyk!'],
    ['Who’s playing under the garden?','Kto gra pod grządką?'],
    ['Draw a tunnel for a drop.','Narysuj tunel dla kropelki.'],
    ['Brush the leaves to play them.','Muśnij listki, żeby zagrały.'],
    ['Hold a player for a little nap.','Przytrzymaj muzyka, a zdrzemnie się.']
  ];
  const lines=[
    [['A radish with a rumbling tummy!','Rzodkiewka burczy w brzuszku!'],['Toot if you love mud!','Kto lubi błotko, ten trąbi!']],
    [['Carrot’s toes are dancing.','Marchewka tańczy na paluszkach.'],['What a curly carrot!','Ale zakręcona marchewka!']],
    [['Three peas, three tiny whistles.','Trzy groszki, trzy gwizdki.'],['Peas on the loose!','Groszki na gigancie!']],
    [['A beet with a bell inside.','Dzwonek w buraczku.'],['A little purple thunder!','Mała fioletowa burza!']],
    [['Mr Mole blows a golden bubble.','Pan Kret dmucha złotą bańkę.'],['A big toot for a tiny mole!','Mały krecik, wielkie trąbienie!']],
    [['A very stretchy trombone.','Puzon się przeciąga.'],['That tickles my elbows!','To łaskocze mnie w łokcie!']],
    [['Two acorns and a beetle.','Dwa żołędzie i chrząszcz.'],['Rat-a-tat on my little hats!','Bęc, bęc po czapeczkach!']]
  ];
  let caption=hints[0],lastSay=0;
  let t=0,last=0,l,scaleX,scaleY,harvest=-100,turn=0,rains=0,beat=0,nextBeat=0;
  let roots,band,sky,routes,drops,particles,tasks,drawn,props,tempo=.24;
  const V=G.visitors;
  let guest,visitorNo=0,visitAt=0;
  const hands=new Map();
  function say(pair){
    caption=pair;lastSay=t;
    $('words').textContent=pair[+pl];
    $('words').classList.remove('arrive');
    void $('words').offsetWidth;
    $('words').classList.add('arrive');
  }
  // Keep the touch surface continuous. The same objects are buttons for Tab,
  // Enter and screen readers, with the focus ring drawn around the illustration.
  function keys(){
    if(!l)return;
    const items=[
      [sky[1],112*sky[1].s,'Rain cloud','Deszczowa chmurka',rain],
      [sky[0],110*sky[0].s,'Sun','Słońce',()=>tap(sky[0])],
      [sky[2],120*sky[2].s,'Windmill','Wiatrak',()=>tap(sky[2])],
      ...roots.map((b,i)=>[b,139*l.s,['Radish','Carrot','Peas','Beet'][i],
        ['Rzodkiewka','Marchewka','Groszek','Burak'][i],()=>pluck(i)]),
      ...band.map((b,i)=>[b,190*l.m,['Mole on tuba','Worm on trombone','Beetle on drums'][i],
        ['Kret gra na tubie','Dżdżownica gra na puzonie','Chrząszcz gra na bębnach'][i],()=>solo(i)]),
      ...props.map((b,i)=>[b,90*b.s,['Fossil','Alarm clock','Crystals','Egg','Teacup','Red caps','Mint caps'][i],
        ['Skamielina','Budzik','Kryształy','Jajko','Filiżanka','Czerwone grzybki','Miętowe grzybki'][i],()=>find(i,true)])
    ];
    items.forEach(([b,size,en,polish,fn],i)=>{
      const key=$('keys').children[i]||document.createElement('button');
      if(!key.parentElement)$('keys').append(key);
      key.setAttribute('aria-label',pl?polish:en);
      Object.assign(key.style,{left:b.x/l.W*100+'%',top:b.y/l.H*100+'%',width:size*scaleX+'px'});
      key.onclick=()=>{G.sound.unlock();fn();};
    });
  }
  function labels(){
    keys();
    document.documentElement.lang=pl?'pl':'en';
    $('lang').textContent=pl?'EN':'PL';
    $('sound').setAttribute('aria-pressed',String(muted));
    const pairs={surprise:['A surprise (S)','Niespodzianka (S)'],sound:muted?['Sound on (M)','Włącz dźwięk (M)']:['Mute (M)','Wycisz (M)'],
      reset:['A fresh patch (R)','Nowa grządka (R)'],lang:['Po polsku','In English'],
      garden:['Tap vegetables or draw waterways. Keys 1–7 play, Space rains.','Dotknij warzyw lub rysuj tunele. Klawisze 1–7 grają, spacja to deszcz.']};
    for(const k in pairs){
      const title=pairs[k][+pl];$(k).setAttribute('aria-label',title);if(k!=='garden')$(k).title=title;
    }
  }
  const actor=()=>({hit:-100,count:0,awake:0,bud:-100,voice:0,sleep:0,trick:-100,taps:0,tune:null});
  function reset(){
    G.sound.silence();
    roots=Array.from({length:4},actor);
    band=Array.from({length:3},actor);
    sky=Array.from({length:3},actor);
    guest=null;visitorNo=0;visitAt=t+1.5;
    props=null;tempo=.24;
    hands.clear();drawn=[];particles=[];drops=[];tasks=[];
    harvest=-100;turn=0;rains=0;beat=0;nextBeat=t+.24;
    layout();
    say(hints[0]);
  }
  function layout(){
    const w=innerWidth,h=innerHeight;
    if(!w||!h)return;
    const W=max(760,800*w/h),H=W*h/w,tall=H>W*1.12;
    const Y=H*(tall?.255:.302);
    const s=min(1.13,W/(tall?890:1210),H/820);
    const m=tall?min(1.19,H/1350):min(1.12,W/1120,H/766);
    const pixel=min(devicePixelRatio||1,2.4,Math.sqrt(2350000/(w*h)));
    const ow=l?.W || W,oh=l?.H||H;
    scaleX=w/W;scaleY=h/H;
    canvas.width=landscape.width=round(w*pixel);
    canvas.height=landscape.height=round(h*pixel);
    for(const surface of [c,back]) {
      surface.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      surface.lineCap=surface.lineJoin='round';
    }
    roots.forEach((b,i)=>Object.assign(b,{x:W*(.135+.243*i),y:Y+40*s}));
    band.forEach((b,i)=>Object.assign(b,{
      x:W*(tall?[.254,.5,.746]:[.191,.5,.809])[i],
      y:H*(tall?[.59,.773,.59]:[.724,.757,.724])[i]
    }));
    Object.assign(sky[0],{x:.085*W+(tall?31:0),y:Y*.326,s:min(W/1040,1.08)});
    Object.assign(sky[1],{x:W*.5,y:Y*.361,s:min(W/922,1.13)});
    Object.assign(sky[2],{x:.766*W,y:Y-(tall?154:121)*s,s:.92*s});
    l={W,H,Y,s,m,band,roots,sky,tall};
    props=G.neighbours.places(l,props);
    keys();
    paper(back);G.meadow(l);paper(c);
    // Keep an existing tangle when a phone is turned.
    if(W!==ow||H!==oh){
      drawn=drawn.map(r=>track(r.path.map(p=>({x:p.x*W/ow,y:p.y*H/oh})),{dug:true}));
      hands.clear(); drops=[]; particles=[];
    }
    routes=[];
    for(const [i,b] of roots.entries()){
      const a={x:b.x,y:b.y+33*s};
      const targets=[[0],[0,1],[1,2],[2]][i];
      for(const to of targets){
        const z=band[to],dir=z.x>b.x?1:-1;
        const end={x:z.x-dir*49*m,y:z.y-62*m};
        const mid=mix(a,end,.49);
        mid.x-=33*s*dir;
        let path=curve(a,{x:a.x-38*dir*s,y:a.y+72*s},{x:mid.x+68*dir*s,y:mid.y-32*s},mid,18)
          .concat(curve(mid,{x:mid.x-71*dir*s,y:mid.y+39*s},{x:end.x+61*dir*s,y:end.y-81*s},end,22));
        if(tall && to===1){
          // Run down the aisle, clear of the two upper stages.
          const lane={x:W*.5-dir*18*s,y:band[0].y-110*m};
          path=curve(a,{x:a.x+dir*94*s,y:a.y+96*s},{x:lane.x-dir*86*s,y:lane.y-89*s},lane)
            .concat(curve(lane,{x:lane.x+dir*29*s,y:lane.y+104*s},
              {x:end.x-dir*2*s,y:end.y-105*s},end));
        }
        routes.push(track(path,{from:i,to}));
      }
    }
    rebuild();
  }
  function rebuild(added=null){
    for(const r of drawn)r.song=G.water.melody(r,l.Y,l.H,l.W);
    connect(routes.concat(drawn),13*l.s,added);
  }
  function later(delay,fn){tasks.push({when:t+delay,fn});}
  const colors=['#ff7155','#ffdb52','#a6f05b','#ff96de','#ffd449','#7ff6f9','#ff8758'];
  function scatter(x,y,n,type=0,col='#ffde62',force=1){
    const s=l.s;
    for(let i=0;i<n;i++){
      const angle=random()*TAU;
      particles.push({x,y,vx:sin(angle)*(50+random()*90)*s*force,
        vy:-(random()*175+36)*s*force,size:(5+random()*7)*s,age:0,
        life:.6+random()*.47,type,col,angle});
    }
    if(particles.length>220)particles.splice(0,particles.length-220);
  }
  function celebrate(){
    if(t-harvest<5)return;
    harvest=t;turn++;
    guest=null;visitAt=t+6.6;
    say(['Harvest parade! Everybody toot!','Wielkie zbiory! Trąbimy razem!']);
    for(let i=0;i<7;i++)later(.67+i*.31,()=>find(i,false));
    band.forEach((b,i)=>{b.awake=t+8;b.voice=b.tune?.offset??(turn+i)%4;});
    for(let i=0;i<4;i++)later(.17*i,()=>{
      const b=roots[i];
      b.bud=t;b.count++;b.hit=t;
      scatter(b.x,b.y-80*l.s,25,3,colors[i],1.6);
      play(i,[0,4,2,7][i]);
    });
    for(let j=0;j<10;j++)later(.37*j,()=>{
      const x=l.W*(.1+.8*random());
      scatter(x,l.Y*(.42+.5*random()),14,j%2?3:0,colors[(turn+j)%7],1.4);
    });
  }
  function find(i,manual){
    const b=props[i];
    if(!manual&&t-b.hit<1)return;
    const tales=G.neighbours.tales[i];
    b.hit=t;b.count++;
    if(manual||(t-harvest>5&&t-lastSay>3))say(tales[(b.count-1)%tales.length]);
    scatter(b.x,b.y-23*b.s,12,i===4?2:i===3?3:0,colors[(i+2)%7],.89);
    const notes=[[4,2,1],[0,2,0],[1,3,5,7],[3,4,0],[2,5,4],[1,2,3],[4,2,0]][i];
    if(i===1&&(manual||t-harvest>5)){
      tempo=[.24,.19,.31][b.count%3];
      band.forEach((b,j)=>{b.awake=t+7;b.voice=j;});
    }
    for(const [k,n] of notes.entries())later(k*.124,()=>play([1,6,3,5,'water',1,2][i],n,.84));
  }
  function note(i,manual=true){
    const b=band[i];
    b.hit=t;b.count++;
    b.sleep=0;
    const n=b.tune?b.tune.notes[(beat+b.voice)%8]:[0,2,3,4,5,7][(b.voice+(manual?b.count:beat>>1))%6];
    play(i+4,i===2?b.count:n,manual?1:.63);
    const m=l.m,x=b.x+[88,74,45][i]*m, y=b.y-[68,50,43][i]*m;
    scatter(x,y,manual?4:1,1,colors[4+i],.71);
    if(manual){
      b.awake=t+8.4;
      b.voice=(b.voice+1)%5;
      if(t-harvest>5)say(lines[4+i][(b.count>>1)%2]);
    }
  }
  function solo(i){
    const b=band[i];
    b.taps++;b.trick=t;
    note(i);
  }
  function tickle(i,from=-1,tune=null){
    const b=band[i];
    if(b.sleep>t)return;
    if(tune)b.tune=tune;
    b.voice=b.tune?.offset??(from<0?drawn.length:from);
    note(i);
    scatter(b.x,b.y-58*l.m,10,2,'#83ecff');
    const which=from>=0?from:[0,1,3][i];
    const root=roots[which];
    if(t-root.bud<.45)return;
    // A reply races back up the vein to the new flower.
    const vine=routes.find(r=>r.to===i&&r.from===which)||routes.find(r=>r.from===which);
    vine.reply=t;
    later(.41,()=>{
      root.bud=t;
      scatter(root.x,root.y-109*l.s,7,3,colors[which],.64);
      if(roots.every(r=>t-r.bud<13)&&t-harvest>9)celebrate();
    });
  }
  function send(r,from=-1,start=0,power=2,seen=[r],then=null,song=null){
    if(drops.length>=32)return;
    drops.push({r,d:start,from,power,seen,then,wet:new Set(),song:r.song??song,pitch:-1});
  }
  function leap(a,b,done,from=-1){
    const h=min(distance(a,b)*.46,136*l.s);
    send(track(curve(a,{x:a.x,y:a.y-h},{x:b.x,y:b.y-h},b)),from,0,0,[],done);
  }
  function closest(p,things){
    return things.map((b,i)=>({i,b,gap:distance(b,p)})).sort((a,b)=>a.gap-b.gap)[0];
  }
  function moveWater(dt){
    const current=drops; drops=[];
    for(const d of current){
      const old=d.d,r=d.r, v=clamp(r.length/1.26,242*l.s,540*l.s);
      d.d+=dt*v;
      const p=along(r,d.d);
      for(const f of r.forks){
        if(f.d<old||f.d>=d.d||!d.power||d.seen.includes(f.to))continue;
        d.seen.push(f.to);d.power--;
        send(f.to,f.to.from??d.from,f.start,d.power,d.seen,null,d.song);
        scatter(p.x,p.y,5,2,'#a8feff',.6);
        play('water',3,.52);
      }
      if(r.dug){
        const index=min(7,floor(8*d.d/max(.1,r.length)));
        if(d.pitch!==index){
          d.pitch=index;
          if(index%2===0&&d.power===2)play(3,d.song.notes[index],.47);
        }
        for(const [i,b] of props.entries())if(distance(p,b)<57*b.s&&!d.wet.has(b)){
          d.wet.add(b);find(i,false);
        }
        for(const [i,b] of band.entries())if(distance(p,b)<101*l.m&&!d.wet.has(i)){
          d.wet.add(i);tickle(i,d.from,d.song);
        }
      }
      if(d.d<r.length){drops.push(d);continue;}
      if(d.then)d.then();
      else if(r.dug){
        const {i,b}=closest(p,band);
        if(!d.wet.has(i))leap(p,b,()=>tickle(i,d.from,d.song));
      }else tickle(r.to,d.from,d.song);
    }
    drops=drops.slice(-32);
  }
  function pluck(i,loud=true){
    const b=roots[i],n=[0,2,3,5,4][b.count%5];
    b.hit=t;b.count++;
    if(loud){b.taps++;b.trick=t;}
    play(i,n);
    if(i===2)for(let k=1;k<3;k++)later(k*.115,()=>play(2,n+k));
    scatter(b.x,b.y-30*l.s,11,0,colors[i]);
    if(loud&&t-harvest>5)say(lines[i][(b.count-1)%2]);
    for(const r of routes)if(r.from===i)send(r,i);
  }
  function rain(){
    sky[1].hit=t;sky[1].count++;rains++;
    say(['A shower for the band!','Prysznic dla orkiestry!']);
    play('water',5);
    const start=()=>({x:sky[1].x,y:sky[1].y+37*sky[1].s});
    for(const [k,r] of drawn.slice(-4).reverse().entries())later(k*.17,()=>{
      if(drawn.includes(r))leap(start(),r.path[0],()=>send(r));
    });
    for(let k=0;k<4;k++)later(.21*k,()=>{
      const i=(k+rains*3)%4;
      leap(start(),roots[i],()=>pluck(i,false),i);
    });
  }
  function surprise(){
    if(t-harvest>5)celebrate();
    else rain();
  }
  function visit(){
    guest=V.bring(visitorNo%4,t,l,visitorNo%3===1?-1:1);
    visitorNo++;
  }
  function greet(p){
    const i=guest.kind;
    guest.hit=t;
    guest.followers=i===1?(guest.followers%4)+1:0;
    say(V.words[i]);
    scatter(p.x,p.y,15,i===1?2:3,colors[i]);
    play([1,5,3,6][i],3);
    if(i===0||i===2){
      const which=closest(p,roots).i;
      leap(p,roots[which],()=>pluck(which,false),which);
    }else{
      for(let j=0;j<3;j++)later(.12*j,()=>{band[j].awake=t+5;note(j,false);});
    }
  }
  function tap(p){
    if(V.hit(guest,p)){greet(p);return;}
    for(const [i,b] of roots.entries()){
      if(!b.flower||distance(p,b.flower)>46*l.s)continue;
      scatter(p.x,p.y,15,3,colors[i],.94);
      b.count++;b.bud=t-.22;
      play(3,i+2);later(.14,()=>play(2,i+4));
      say([['Another petal, another tune!','Nowy płatek, nowa piosenka!'],
        ['A little more sunshine, please.','Jeszcze odrobinę słońca!']][b.count%2]);
      return;
    }
    if(t-harvest<5.6&&abs(p.y-l.Y)<26*l.s){
      scatter(p.x,p.y,14,3,colors[turn%7]);
      play(2,round(p.x/l.W*7));return;
    }
    for(const [i,b] of sky.entries()){
      if(abs(p.x-b.x)>(i===1?116:79)*b.s||abs(p.y-b.y)>75*b.s)continue;
      if(i===1){rain();return;}
      b.count++;b.hit=t;
      play(3,i+4);
      scatter(b.x,b.y,13,0,'#fffaae');
      if(i===0)say(b.count%2?['Sunny puts on her shades.','Słonko wkłada okulary.']:['Hello, freckles!','Witajcie, piegi!']);
      else{
        visit();
        say(['Even the mill spins to the beat.','Wiatrak też tańczy!']);
        band.forEach((b,i)=>later(i*.18,()=>{b.awake=t+6;note(i,false);}));
      }
      return;
    }
    if(p.y<l.Y-136*l.s&&t-harvest>5){rain();return;}
    const q=closest(p,props);
    if(q.gap<(t-q.b.hit<7?87:58)*q.b.s){find(q.i,true);return;}
    const r=closest(p,roots);
    const channel=drawn.concat(routes).map(r=>({r,...nearest(r,p)})).sort((a,b)=>a.gap-b.gap)[0];
    if(p.y<l.Y+113*l.s && r.gap<187*l.s && !(channel.r.dug&&channel.gap<14*l.s)){
      pluck(r.i);return;
    }
    const a=closest(p,band);
    if(a.gap<137*l.m){solo(a.i);return;}
    play('water',2);
    scatter(p.x,p.y,7,2,'#70e4ff');
    if(channel.gap<32*l.s)send(channel.r,channel.r.from,channel.d);
    else leap(p,a.b,()=>tickle(a.i));
  }
  function point(e){
    return {x:clamp(e.clientX/scaleX,0,l.W),y:clamp(e.clientY/scaleY,0,l.H)};
  }
  canvas.onpointerdown=e=>{
    if(e.button>0)return;
    // Touch only grants transient activation at pointerup.
    if(e.pointerType==='mouse')G.sound.unlock();
    canvas.setPointerCapture(e.pointerId);
    const p=point(e);
    hands.set(e.pointerId,{start:p,path:[{...p}],chip:t-.1,down:t,leaves:new Set()});
    scatter(p.x,p.y,4,p.y<l.Y?0:2,'#ffec92',.4);
  };
  function brushLeaves(hand,p){
    // Touch moves can be coalesced, particularly in WebKit. Include every tuft
    // crossed since the previous event, in the order the finger met them.
    const a=hand.lastLeaf||hand.start;
    hand.lastLeaf=p;
    const dx=p.x-a.x;
    const order=dx>=0?[0,1,2,3]:[3,2,1,0];
    let strummed=false;
    for(const i of order){
      if(hand.leaves.has(i))continue;
      const b=roots[i],u=dx?clamp((b.x-a.x)/dx):1;
      const pt=mix(a,p,u);
      if(abs(pt.x-b.x)>93*l.s || pt.y<l.Y-143*l.s)continue;
      hand.leaves.add(i);pluck(i);strummed=true;
    }
    if(!strummed && p.y<l.Y*.5 && t-hand.chip>.046){
      play('water',floor(p.x/l.W*7),.58);
      scatter(p.x,p.y,5,0,colors[floor(p.x/l.W*6)],.44);
      hand.chip=t;
    }
  }
  canvas.onpointermove=e=>{
    const hand=hands.get(e.pointerId);
    const p=point(e);
    if(!hand){
      if(e.pointerType==='mouse'){
        const target=p.y<l.Y+115*l.s || V.hit(guest,p) ||
          band.some(b=>distance(b,p)<140*l.m) || props.some(b=>distance(b,p)<61*b.s);
        canvas.style.cursor=target?'pointer':'crosshair';
      }
      return;
    }
    if(!hand.drag&&distance(hand.start,p)*scaleX<7)return;
    if(hand.rest)return;
    if(p.y<l.Y&&!hand.drag){brushLeaves(hand,p);return;}
    if(!hand.drag)hand.path[0].y=max(l.Y,hand.start.y);
    hand.drag=true;p.y=max(l.Y,p.y);
    const path=hand.path;
    if(distance(path.at(-1),p)<7*l.s)return;
    path.push(p);
    if(path.length>280)hand.path=path.filter((_,i)=>!(i%2));
    if(t-hand.chip>.07){
      play('dig',floor(random()*5));hand.chip=t;
      scatter(p.x,p.y,4,4,'#e28d4c',.48);
    }
  };
  canvas.onpointerup=e=>{
    const hand=hands.get(e.pointerId);if(!hand)return;
    G.sound.unlock();hands.delete(e.pointerId);
    if(hand.rest)return;
    const up=point(e);
    if(!hand.drag&&up.y<l.Y&&distance(hand.start,up)*scaleX>=7)brushLeaves(hand,up);
    if(!hand.drag||hand.path.length<2){
      if(!hand.leaves.size)tap(hand.start);
      else play('water',hand.leaves.size);
      return;
    }
    // Do not lose the last point when a very fast drag lifts between events.
    const tip=point(e);tip.y=max(l.Y,tip.y);
    if(distance(hand.path.at(-1),tip)>1)hand.path.push(tip);
    const r=track(hand.path,{dug:true});
    drawn.push(r);if(drawn.length>9)drawn.shift();
    rebuild(r);send(r);play('water',2);
    say(['Here comes the trickle!','Płynie strużka!']);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>hands.delete(e.pointerId);
  canvas.oncontextmenu=e=>e.preventDefault();
  $('sound').onclick=()=>{
    muted=!muted;G.sound.mute(muted);store('mute',muted?'yes':'no');
    labels();play(3,3);
  };
  $('reset').onclick=()=>{G.sound.unlock();reset();play('water',0);};
  $('surprise').onclick=()=>{G.sound.unlock();surprise();};
  $('lang').onclick=()=>{pl=!pl;store('lang',pl?'pl':'en');labels();say(caption);};
  addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.tagName==='BUTTON'&&e.key===' ')return;
    const k=e.key.toLowerCase(),i=Number(k)-1;
    if(['m','s','r',' '].includes(k)||i>=0&&i<7){
      e.preventDefault();G.sound.unlock();
      if(k===' ')rain();
      else if(k==='m')$('sound').click();
      else if(k==='s')surprise();
      else if(k==='r')$('reset').click();
      else if(i<4)pluck(i);else solo(i-4);
    }
  });
  function route(path,dug){
    const s=l.s;
    c.beginPath();c.moveTo(path[0].x,path[0].y);
    for(let i=1;i<path.length;i++)c.lineTo(path[i].x,path[i].y);
    for(const [w,col] of dug?[[35,'#3b132b77'],[29,'#c27a44'],[24,'#34172a'],[17,'#193648'],[10,'#146680'],[4,'#48bdc9']]:
      [[13,'#713329'],[8,'#da854c'],[5,'#ffdb8d']]){
      c.strokeStyle=col;c.lineWidth=s*w;c.stroke();
    }
  }
  function tunnel(r){
    const s=l.s;
    route(r.path,true);
    c.setLineDash([6*s,61*s]);c.lineDashOffset=-t*65*s;
    c.lineWidth=3*s;c.strokeStyle='#c2fbf9';c.stroke();c.setLineDash([]);
    for(let i=16;i<r.length;i+=33*s){
      const p=along(r,i),q=along(r,i-4);
      const n=(sin(i*29)>.1?-1:1)*s;
      const a=Math.atan2(p.y-q.y,p.x-q.x);
      oval(p.x-15*n*sin(a),p.y+15*n*cos(a),s*(2+abs(sin(i))*4),3*s,
        '#dc8c4c','#572030',1.2,a);
    }
    const p=r.path[0], e=r.path.at(-1);
    dot(p.x,p.y,13*s,'#29526a','#ebac65',3*s);
    dot(p.x,p.y,(6+sin(t*5)*2)*s,'#57ddee');
    dot(e.x,e.y,9*s,'#358a97','#8febf3',2*s);
    for(const f of r.forks){
      const v=along(r,f.d);
      dot(v.x,v.y,8*s,'#bcfff5b0');
      spark(v.x,v.y,8*s,'#eaffe3',t);
    }
  }
  function lift(i){
    const u=t-harvest-.17*i;
    return clamp(u*2.5)*clamp((4.3-u)*1.75)*(1+.1*sin(t*7+i));
  }
  function waterway(){
    const s=l.s;
    for(const [i,b] of roots.entries()){
      const height=lift(i)*103*s;
      if(!height)continue;
      for(const [col,w] of [['#713329',13],['#da854c',8],['#ffdb8d',5]]){
        stroke(col,w*s,b.x,b.y+33*s,b.x-17*s,b.y,b.x+25*s,b.y-height*.53,b.x,b.y-height);
      }
    }
    for(const r of routes){
      route(r.path,false);
      for(let d=40;d<r.length-13;d+=43){
        const a=along(r,d),b=along(r,d+6),k=sin(d+r.from*13)>0?1:-1;
        put(a.x,a.y,s,Math.atan2(b.y-a.y,b.x-a.x));
        stroke('#f9bc73',2,0,0,12,k*24,25,k*8,34,k*23);
        dot(34,k*23,2,'#ffe9ac');pop();
      }
      const reply=t-(r.reply??-100);
      if(reply<.45){
        const p=along(r,(1-reply/.45)*r.length);
        dot(p.x,p.y,36*s,ball(p.x,p.y,36*s,'#feff60d9','#ff9c2400'));
        spark(p.x,p.y,13*s,'#ffffb3',t*2);
      }
      const a=along(r,(t*.29+r.from*.32)%1*r.length);
      dot(a.x,a.y,4*s,'#fff3b7');
    }

  }
  function displayDrops(){
    for(const d of drops){
      const p=along(d.r,d.d),q=along(d.r,d.d-6),a=Math.atan2(q.x-p.x,p.y-q.y);
      for(let j=6;j>=1;j--){
        const v=along(d.r,d.d-j*8*l.s);
        dot(v.x,v.y,(9-j)*l.s,'#6cf9ffb5');
      }
      dot(p.x,p.y,36*l.s,ball(p.x,p.y,36*l.s,'#5cf5ffe6','#5cf5ff00'));
      G.sky.drop(p.x,p.y,1.19*l.s,a);
    }
  }
  function motes(dt){
    for(const b of particles){
      b.age+=dt;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      b.vy+=(b.type===1?-30:268)*l.s*dt;
      const q=clamp(1-b.age/b.life),r=b.size*q;
      if(q<=0)continue;
      if(b.type===0)spark(b.x,b.y,r,b.col,b.angle+b.age*2);
      if(b.type===1){
        put(b.x,b.y,r*.14,sin(t*4+b.angle)*.26);
        shape('M0 0 V-20 L10 -15 V-9 L3 -13 V0 M0 -3 C-12 -8 -13 8 -4 5 Q1 4 3 0Z',b.col,'#64223c',1);
        pop();
      }
      if(b.type===2)dot(b.x,b.y,r*.65,'#71e6ff99','#e7ffff',1.2);
      if(b.type===3)flower(b.x,b.y,r*.112,b.col,6,b.angle+t*2);
      if(b.type===4)oval(b.x,b.y,r*.7,r*.48,b.col);
    }
    particles=particles.filter(b=>b.age<b.life);
  }
  function render(dt){
    c.drawImage(landscape,0,0,l.W,l.H);
    const s=l.s,age=t-harvest;
    V.rainbow(l,max(clamp(age*2)*clamp(5.5-age),.8*clamp(4-(t-sky[0].hit))));
    G.sky.weather(l,t);
    waterway();
    for(const r of drawn)tunnel(r);
    G.neighbours.draw(props,t);
    for(const hand of hands.values())if(hand.drag)route(hand.path,true);
    V.lights(l,t,age);
    for(const [i,b] of band.entries())G.bandmate(b,i,t,l.m);
    for(const [i,b] of roots.entries()){
      const u=t-b.bud;
      const k=clamp(u*2.7)*clamp((12-u)*1.6);
      b.flower=G.plants.bloom(b.x,b.y-36*s,s,i,t,k,b.count,l.W);
    }
    for(const [i,b] of roots.entries()){
      G.plants.plant(b,i,t,s,lift(i));
    }
    V.parade(l,t,age,turn);
    if(guest)V.show(guest,t,l);
    displayDrops();motes(dt);
  }
  function update(dt){
    t+=dt;
    for(const h of hands.values()){
      if(h.drag||h.rest||h.leaves.size||t-h.down<.62)continue;
      const {b,gap}=closest(h.start,band);
      if(gap<108*l.m){
        h.rest=true;b.sleep=t+6;b.awake=t;b.tune=null;
        say(['A wee nap between notes.','Mała drzemka między nutkami.']);
        play(0,0,.49);
      }
    }
    if(guest?.finished){guest=null;visitAt=t+2.6;}
    if(!guest&&t>=visitAt)visit();
    const pending=tasks; tasks=[];
    for(const q of pending)if(q.when<=t)q.fn();else tasks.push(q);
    if(t>=nextBeat){
      nextBeat+=tempo;beat++;
      for(const [i,b] of band.entries()){
        if(t<b.awake&&t-b.hit>.18&&[0b00010001,0b01001010,0b10100100][i]&(1<<((beat+b.voice)%8)))note(i,false);
      }
    }
    moveWater(dt);
    if(t-lastSay>7.5)say(hints[floor(t/7.5)%hints.length]);
  }
  function loop(now){
    requestAnimationFrame(loop);
    if(document.hidden)return;
    const active=hands.size||drops.length||particles.length||tasks.length||t-harvest<6;
    if(now-last<(calm.matches?40:active?16:32))return;
    const dt=min(.056,(now-last)/1000);
    last=now;update(dt);render(dt);
  }
  let resize;
  addEventListener('resize',()=>{cancelAnimationFrame(resize);resize=requestAnimationFrame(layout);});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){hands.clear();G.sound.silence();}
    last=performance.now();
  });
  if(muted)G.sound.mute(true);
  G.brush.grain();labels();reset();render(0);requestAnimationFrame(loop);
})(globalThis.RT);
