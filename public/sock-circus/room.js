// The visitors travel across the same stage as the actors. A spool rolls on
// the actual curve of the washing line, including during a pull or a pluck.
const {PI,abs,sin,cos,min,max,exp,random,floor}=Math
const TAU=2*PI, ink='#392332',white='#fffbeb',red='#f34a43',gold='#feb629',blue='#0c9398'
const clip=x=>max(0,min(1,x))
const rise=u=>4*clip(u)*(1-clip(u))
export function neighbours(c,pen,wool,bubble,events) {
  const {oval,rounded,line,stitch,shine,fade,face,star}=pen
  const {speak,spray,soap,sound,pluck,cordY}=events
  const yarn=c.createPattern(wool,'repeat')
  yarn.setTransform(new DOMMatrix().scale(.2))
  const names=[
    ['A mouse on a spool!','Mysz na szpulce!'],
    ['A hankie with wings!','Chusteczka ma skrzydła!'],
    ['Someone forgot to rinse the duck.','Kto wypłucze kaczkę?']
  ]
  const tricks=[
    [['A hat trick!','Sztuczka z kapeluszem!'],['A mouse on tiptoe.','Mysz na paluszkach.']],
    [['Tickly wings!','Ale łaskocze!'],['A shower of petals.','Deszcz płatków.']],
    [['Quack!','Kwa!'],['A bath in the air!','Kąpiel w powietrzu!']]
  ]
  function soft(x,y,w,h,col,ang=0) {
    c.save();c.translate(x,y);c.rotate(ang)
    oval(c,0,0,w,h,col);c.clip();c.globalAlpha=.6
    c.fillStyle=yarn;c.globalCompositeOperation='multiply';c.fillRect(-w,-h,2*w,2*h)
    c.globalCompositeOperation='source-over'
    c.fillStyle=fade(c,-w,-h,w,h,'#fffada99','#ffffff00','#55213977')
    c.fillRect(-w,-h,2*w,2*h);c.restore()
  }
  function eye(x,y,closed=false) {
    if(closed) {
      line(c,ink,3.8,()=>{c.moveTo(x-6,y);c.quadraticCurveTo(x,y-8,x+6,y)})
      return
    }
    oval(c,x,y,5.5,7,ink); oval(c,x-1.6,y-2.7,1.8,2.1,white)
  }
  function mouse(t,spin,h,side) {
    c.save();c.translate(0,-29);c.rotate(spin)
    oval(c,0,0,31,31,'#894321')
    oval(c,0,0,29,29,'#eda14e')
    oval(c,0,0,25,25,'#f8ca75')
    oval(c,0,0,9,9,'#8e491e')
    for(let i=0;i<5;i++){
      const a=i*TAU/5;oval(c,17*cos(a),17*sin(a),3,3,'#b4562b')
    }
    c.restore()
    c.save(); c.translate(0,-56-h*57);c.scale(side,1)
    line(c,'#e4787c',5,()=>{c.moveTo(-18,-16);c.bezierCurveTo(-75,-25,-60,15,-75,-12+sin(7*t)*8)})
    soft(0,-21,23,29,'#958690');soft(5,-21,13,22,'#fff0cf')
    for(const k of [-1,1]) {
      soft(k*12,-1,12,6,'#ef9388')
      soft(k*29,-76,20,20,'#a39195')
      soft(k*29,-76,14,14,'#f7a395')
    }
    soft(1,-55,36,32,'#b8a2a3')
    soft(6,-44,25,15,white)
    for(const k of [-1,1]) {
      eye(k*17+6,-59,h>.4)
      for(let j=0;j<2;j++)line(c,ink,1.45,()=>{c.moveTo(6+k*19,-43);c.lineTo(6+k*47,-49+10*j)})
    }
    oval(c,8,-49,7,5,ink);oval(c,6,-51,2,1.4,white)
    c.save();c.translate(-1,-82-36*h);c.rotate(h*TAU)
    rounded(c,-17,-30,34,32,5,'#2c3153');rounded(c,-26,-4,52,7,4,ink)
    rounded(c,-17,-13,34,9,1,red);star(c,0,-8,7,gold);c.restore()
    for(const k of [-1,1]) oval(c,k*9,-28,11,7,red,k*.36)
    oval(c,0,-28,5,5,gold)
    c.restore()
  }
  function moth(t,h) {
    c.save(); c.rotate(TAU*h);c.translate(0,-15*h)
    for(const k of [-1,1]) {
      c.save();c.scale(k*(.62+.37*sin(t*16)),1)
      c.rotate(.14*sin(t*6))
      c.beginPath();c.moveTo(1,-6);c.quadraticCurveTo(85,-99,91,-38)
      c.quadraticCurveTo(94,-13,58,4);c.quadraticCurveTo(79,35,52,44)
      c.quadraticCurveTo(26,52,1,18);c.fillStyle='#ff805c';c.fill();c.clip()
      c.globalCompositeOperation='multiply';c.globalAlpha=.9;c.fillStyle=yarn;c.fillRect(0,-90,105,145)
      c.globalCompositeOperation='source-over';c.globalAlpha=1
      for(let j=-1;j<5;j++) {
        line(c,'#fff7e988',8,()=>{c.moveTo(j*20,-69);c.lineTo(j*20+33,60)})
        line(c,'#fff7e977',7,()=>{c.moveTo(0,j*20-46);c.lineTo(99,j*20-64)})
      }
      star(c,61,-22,16,'#a12e26');star(c,61,-24,14,'#ffe54b')
      c.restore()
      line(c,ink,3,()=>{c.moveTo(k*8,-23);c.quadraticCurveTo(k*9,-51,k*28,-46+5*sin(t*6))})
      oval(c,k*28,-46+5*sin(t*6),5,5,gold)
    }
    soft(0,14,17,28,'#5b3739');soft(0,-12,28,26,'#ffde69')
    c.save();c.translate(0,-13);c.scale(.48,.48);face(c,h>.45?'laugh':'',false,0,t);c.restore()
    c.restore()
  }
  function duck(t,h,dir) {
    c.save();c.scale(dir,1);c.rotate(.14*sin(t*5)+h*.38)
    const rubber=fade(c,-40,-49,40,47,'#ffff94','#ffcd19','#ef8b0a')
    oval(c,-43,12,27,13,rubber,.89)
    oval(c,-4,19,56,35,rubber)
    oval(c,19,-15,36,34,rubber)
    eye(34,-24,h>.5);oval(c,17,-12,8,5,'#ff9166')
    oval(c,59,-5+h*8,18,6,'#ee5b20');oval(c,60,-11,21,8,'#ff8427')
    soft(-21,21-h*24,26,15,'#ffdf31',.2+h)
    oval(c,3,-35,11,6,'#ffffb3',-.5)
    for(let i=0;i<5;i++) oval(c,i*12-18,-44-10*sin(i*.87),11,11,white)
    c.restore()
  }

  // A shirt and a pair of bloomers, for the drawers and the marching band.
  function linen(id,t) {
    const shirt=id%2===0
    const path=new Path2D(shirt?
      'M -38 -57 L -85 -25 L -65 8 L -42 -3 L -44 58 Q 0 64 44 58 L 42 -3 L 65 8 L 85 -25 L 38 -57 Z':
      'M -74 -44 Q 0 -33 74 -44 L 64 31 L 10 54 L 0 24 L -10 54 L -64 31 Z')
    c.fillStyle=shirt?blue:red;c.fill(path)
    c.save();c.clip(path)
    for(let j=-1;j<3;j++){
      if(shirt) line(c,'#fffae4',13,()=>{c.moveTo(-85,j*24-1);c.quadraticCurveTo(0,j*24+5,85,j*24-1)})
      else for(let i=-3;i<4;i++)oval(c,19*i+(j%2)*6,19*j+3,4,4,'#ffe88d')
    }
    c.globalCompositeOperation='multiply';c.fillStyle=yarn;c.fillRect(-87,-60,174,128)
    c.globalCompositeOperation='source-over'
    if(shirt) oval(c,0,-58,26,16,gold)
    else rounded(c,-75,-47,150,19,6,white)
    c.restore()
    oval(c,0,0,33,23,'#fff0d6')
    c.save();c.translate(0,-3);c.scale(.55,.55);face(c,'laugh',false,0,t);c.restore()
  }

  let visitors,bits,next,kind,cycle,counts,drum,flower,jar,weather,drawers
  let W,L,t
  function reset(time) {
    visitors=[];bits=[];next=time+8;kind=0;cycle=0
    counts={wash:0,flowers:0,drawer:0,towels:0}
    drum=flower=jar=weather=-20;drawers=[-20,-20,-20]
  }
  function visit(id,announce=true) {
    const old=visitors.find(v=>v.id===id)
    if(old) {tickle(old);return}
    const dir=(id+cycle)%2?-1:1
    // Even a second tap before the next paint has a spot to emit stars from.
    visitors.push({id,start:t,dir,x:dir>0?0:W,y:320,hit:-20,n:0,duration:id===0?10:8})
    next=t+16;cycle++
    if(announce) {speak(names[id]);sound.play(id===0?'squeak':id===1?'flutter':'honk',id+2)}
  }
  function tickle(v) {
    const id=v.id
    v.hit=t;v.n++
    speak(tricks[id][(v.n-1)%2])
    if(id===0) pluck(v.x)
    if(id===2) soap(v.x,v.y,8)
    if(id===1) flowers(v.x,v.y)
    spray(v.x,v.y,15)
    sound.play(['squeak','flutter','honk'][id],(v.n+id)%6)
  }
  function tick(time,width,layout,quiet) {
    t=time;W=width;L=layout
    if(t>next && quiet) {
      visit(kind++%3,false)
      next=t+16+random()*5
    }
    bits=bits.filter(b=>t-b.start<b.life)
    visitors=visitors.filter(v=>t-v.start<v.duration)
  }
  function guests(hit) {
    for(const v of visitors) {
      const dt=t-v.start,k=v.id,s=min(1,W/755+.14)
      const u=dt/v.duration, dir=v.dir, p=dir===1?u:1-u
      const x=p*(W+180*s)-90*s
      const h=rise((t-v.hit)/.72)
      let y
      if(k===0) {
        y=cordY(x)
        const roll=x/(30*s)
        c.save();c.translate(x,y);c.rotate(Math.atan((cordY(x+2)-y)*.5))
        c.scale(s,s);mouse(t,roll,h,dir);c.restore()
        y-=(71+h*55)*s
      } else {
        y=k===1?418+92*sin(dt*2.7):617-193*sin(u*PI)+43*sin(dt*4)
        c.save();c.translate(x,y);c.scale(s,s)
        if(k===1) moth(t,h)
        else {duck(t,h,dir);bubble(c,pen,0,0,79+h*15)}
        c.restore()
      }
      v.x=x;v.y=y
      hit.push({visitor:v,x,y,rx:75*s,ry:81*s})
    }
  }
  function flowers(x,y){
    for(let i=0;i<15;i++) toss('daisy',i,x,y)
  }
  function toss(type,i,x,y) {
    if(bits.length>=60) return
    const big=type==='linen'
    bits.push({type,i,x,y,start:t,life:big?1.67:1.55+random()*.9,
      dx:(W*.5-x)*(big?.91:.58)+(random()-.5)*(big?274:395),dy:big?688:146+random()*392})
  }
  function band(i) {
    if(i%3===0) toss('linen',i,L.centres[i%2],L.base-L.bw*.32)
  }
  function flurry() {
    for (const b of bits) {
      const d=t-b.start,u=d/b.life,k=1-u**6
      const x=b.x+b.dx*u, y=b.y-b.dy*d+(b.dy/b.life+65)*d*d
      c.save();c.translate(x,y);c.scale(k,k);c.rotate(u*TAU*(b.i%2?-1:1))
      if(b.type==='linen') {
        const s=min(.83,W/860)
        c.scale(s,s);linen(b.i,t)
      } else if(b.type==='button'){
        oval(c,0,0,15,15,'#6d3329')
        oval(c,-1,-2,14,14,[blue,gold,red][b.i%3])
        for(let k=0;k<4;k++) oval(c,cos(k*PI/2)*5,sin(k*PI/2)*5-1,2.2,2.2,ink)
      } else {
        for(let k=0;k<7;k++) oval(c,11*cos(k*TAU/7),11*sin(k*TAU/7),10,5,white,k*TAU/7)
        oval(c,0,0,8,8,gold)
      }
      c.restore()
    }
  }
  function centre() {
    const tall=L.narrow
    return tall?{x:W*.15,y:572,w:W*.051,h:21,fx:W*.84,fy:489}:
      {x:L.rx+L.rw*.066,y:551,w:L.rw*.04,h:63,fx:L.rx+L.rw*.919,fy:331}
  }
  function details() {
    const {x,y,w,h,fx,fy}=centre(), elapsed=t-drum
    c.save(); c.translate(x,y); c.scale(w/75,h/75)
    c.beginPath(); c.arc(0,0,75,0,TAU);c.clip()
    if(elapsed<3.75) {
      const k=clip(min(elapsed*6,(3.75-elapsed)*3))
      c.globalAlpha=k
      c.fillStyle='#1f526b';c.fillRect(-77,-77,154,154)
      c.save();c.rotate(16*elapsed-1.85*elapsed*elapsed)
      for(let i=0;i<6;i++) {
        c.rotate(TAU/6)
        rounded(c,-24,-66,48,29,14,[gold,blue,white,red,'#f785a1','#9d84ed'][i])
      }
      c.restore()
      for(let i=0;i<15;i++) oval(c,64*sin(i*7),52+12*sin(i+elapsed*11),13,13,'#cbf3f8dc')
      c.save();c.scale(.93,.93);face(c,'laugh',false,0,t);c.restore()
    }
    c.rotate(-.77);oval(c,6,-45,31,6,'#ffffff2a');c.restore()
    const wink=sin(t*1.63)>.92
    if(wink) star(c,x-w,y-h*.51,L.narrow?5:12,'#fffad3',t,4)
    if(t-flower<1.6) {
      const s=L.narrow?.37:1
      for(let j=0;j<5;j++){
        const d=t-flower,x=fx+s*(j-2)*37,y=fy+sin(j*3.4)*14-61*rise(d/1.6)*s
        c.save();c.translate(x,y);c.rotate(d*3+j);c.scale(s,s)
        for(let i=0;i<8;i++) oval(c,21*cos(i*PI/4),21*sin(i*PI/4),16,9,white,i*PI/4)
        oval(c,0,0,15,15,gold);c.restore()
      }
    }
    for(let i=0;i<3;i++) {
      const d=t-drawers[i],u=rise(d/1.1)
      if(!u) continue
      const width=(L.narrow?W*.095:L.rw*.061)*(i===2?2.16:1),height=L.narrow?24:78
      const cx=L.narrow?W*[.797,.905,.85][i]:L.rx+L.rw*[.892,.966,.93][i]
      const cy=L.narrow?[559,559,595][i]:[521,521,615][i]
      c.save(); c.translate(cx,cy);c.globalAlpha=clip(u*6)
      rounded(c,-width/2,-height/2,width,height,5,'#674621')
      c.translate(-width*.085*u,height*.18*u)
      rounded(c,-width/2,-height/2,width,height,6,fade(c,0,-height*.5,0,height*.5,'#d7e4a5','#94a672'))
      oval(c,0,0,16*height/72,9*height/72,'#b2692b')
      c.restore()
    }
    if(!L.narrow) {
      for(let i=0;i<2;i++){
        const X=L.rx+L.rw*(.9+.062*i),Y=64+i*43
        star(c,X,Y,(4+7*max(0,sin(t*2.3+i))**9)*(t-jar<1?2:1),'#fff7e2',t,4)
      }
    }
    if(t-weather<2.1) {
      const age=t-weather
      for(let k=0;k<7;k++) {
        const x=W*(age*.68-k*.08)
        const y=L.narrow?193+k*46:128+k*51
        line(c,'#ffffef99',3,()=>{c.moveTo(x,y); c.quadraticCurveTo(x-57,y+21,x-137,y-4)})
      }
    }
  }
  function background(x,y) {
    const u=(x-L.rx)/L.rw
    const {x:wx,y:wy,fx,fy}=centre()
    const tall=L.narrow
    if(tall ? u<.27&&y>500&&y<638:u<.147&&y>361&&y<699) {
      drum=t; soap(wx,wy,9);sound.play('swish')
      const n=counts.wash++%3
      if(n===0) visit(2)
      if(n===1) {speak(['Round and round go the pants!','Majtki w kółko!']);toss('linen',1,wx,wy)}
      if(n===2) {speak(['The wash is full of mice!','Myszy w praniu!']);visit(0,false)}
    } else if(tall?u>.7&&y>526&&y<633:u>.845&&y>453&&y<711) {
      const i=y>(tall?578:565)?2:+(u>(tall?.85:.929))
      drawers[i]=t
      const n=counts.drawer++
      toss('linen',n,x,y);sound.play('creak',i)
      speak(n%2?['Flying bloomers!','Latające gatki!']:['A shirt wants a turn!','Koszulka też chce!'])
    } else if(tall?u>.725&&y>450&&y<528:u>.838&&y>255&&y<=453) {
      flower=t;flowers(fx,fy);sound.play('flutter')
      if(counts.flowers++%2===0) visit(1)
      else speak(['Petals for the performers!','Kwiatki dla artystów!'])
    } else if(!tall && u>.86 && y<210) {
      jar=t; sound.play('pop',6)
      for(let i=0;i<17;i++) toss('button',i,x,y)
      speak(['It’s raining buttons!','Deszcz guzików!'])
    } else if(tall?u<.25&&y>453&&y<=505:u<.148&&y>227&&y<=361) {
      sound.play('flutter');weather=t
      if(counts.towels++%2) events.tent()
      else {visit(1,false);speak(['The towels are learning to fly.','Ręczniki uczą się latać.'])}
    } else if((tall?(u<.11||u>.89):(u>.15&&u<.27||u>.738&&u<.843))&&y<(tall?450:600)){
      weather=t;sound.play('flutter')
      pluck(x);visit(0)
    } else return false
    return true
  }
  return {reset,tick,visit,guests,details,background,tickle,band,flurry}
}
