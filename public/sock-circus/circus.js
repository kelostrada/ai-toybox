const $=id=>document.getElementById(id)
const {min,max,sin,cos,abs,PI,exp,sqrt,hypot,random,floor}=Math
const TAU=2*PI, clamp=(x,a,b)=>max(a,min(x,b)), mix=(x,y,u)=>x+(y-x)*u
const V=new URL(import.meta.url).search
const load=name=>import('./'+name+'.js'+V)
const picture=async name=>{
  const img=new Image()
  img.src='./'+name+'.webp'+V
  await img.decode()
  return img
}
const [pen,{setPieces},{Foley},{acts:choreograph,pairs,bubble},{neighbours},room,loft,props,wool]=await Promise.all([
  load('puppets'),load('set'),load('foley'),load('acts'),load('room'),picture('sunroom'),picture('loft'),picture('props'),picture('knit'),
  document.fonts.load('700 82px Fredoka')
])
const {oval,line,shine,star,tailor,cast}=pen
const canvas=$('ring'), c=canvas.getContext('2d',{alpha:false})
const art={room,loft,props}, painted=document.createElement('canvas')
const set=setPieces(c,art,pen), actor=tailor(c,wool)
const stage=choreograph(c,pen,wool)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const saved=(key,value)=>{
  try {
    if(value===undefined) return localStorage.getItem('sock-circus-'+key)
    localStorage.setItem('sock-circus-'+key,value)
  } catch {}
}
const sound=new Foley(saved('quiet')==='1')
let pl=/^pl/i.test(new URLSearchParams(location.search).get('lang')||saved('lang')||navigator.language)
let W,U,L,t=0,last=0,frame=0,capUntil=0,words,lead,seats,acts,hold,hot,press,pegs,ripples,
    bits,bubbles,turns,ring,signTime,landTime,still,hitAreas,dragNote,seen,duo,parade,pending,solos,surprises,drums,hats,strums,lastPeg,cheer,tugStart
const home=neighbours(c,pen,wool,bubble,{speak,spray,soap,sound,pluck,cordY,tent:()=>{pending=true}})
const intro=['Pull a sock and let go!','Pociągnij skarpetkę i puść!']
const names=[['Stripes','Paseczek'],['Pip','Pchełka'],['Midnight','Nocka'],['Pickle','Groszek'],['Zigzag','Zygzak']]
const sayings=[
  ['Longer than the line!','Dłuższy niż sznurek!'],
  ['The littlest leap? Wheee!','Taki mały skok? Fiuuu!'],
  ['A star fell into the wash.','Gwiazdka wpadła do prania.'],
  ['Boing! A bouncing bean!','Hop! Skacząca fasolka!'],
  ['Two toes in a twist!','Supeł na paluszku!']
]
function speak(pair,duration=2.6) {
  words=pair; capUntil=t+duration
  $('caption').textContent=words[+pl]
}
function labels() {
  document.documentElement.lang=pl?'pl':'en'
  document.title=pl?'Cyrk Skarpetek':'Sock Circus'
  $('lang').textContent=pl?'EN':'PL'
  const hints={
    restart:['Play again (R)','Od nowa (R)'],lang:['Polski','English'],
    mute:sound.muted?['Turn on sound (M)','Włącz dźwięk (M)']:['Mute (M)','Wycisz (M)'],
    magic:['Surprise (S)','Niespodzianka (S)'],
    ring:['Tap or pull the sock. Space to jump, 1–4 for partners, arrows to pluck.','Dotknij lub pociągnij skarpetkę. Spacja to skok, 1–4 to para, strzałki grają.']
  }
  for(const [key,pair] of Object.entries(hints)){
    $(key).setAttribute('aria-label',pair[+pl])
    if(key!=='ring') $(key).title=pair[+pl]
  }
  $('mute').setAttribute('aria-pressed',String(sound.muted))
  if(words && t<capUntil) $('caption').textContent=words[+pl]
}
const beat=(age,hz=18,decay=6)=>age<0||age>2?0:sin(age*hz)*exp(-age*decay)
function reset() {
  lead=0; seats=[2,1,3,4]; acts=[]; hold=null; hot=-1
  press=[-10,-10,-10]; pegs=[-10,-10,-10,-10]; ripples=[]
  bits=[]; bubbles=[]; turns=0; ring=-10; signTime=-10; landTime=-10; still=t
  hitAreas=[]; seen=new Set();duo=null;parade=null;pending=false
  solos=0;surprises=0;drums=0;hats=[0,0,0,0,0]
  strums=0;lastPeg=-1;cheer=-10;tugStart=-10
  home.reset(t)
  speak(intro,6.5)
}
function resize() {
  const box=canvas.getBoundingClientRect()
  if(!box.height) return
  const old=W
  W=box.width*900/box.height
  const factor=min(devicePixelRatio||1,2.4,sqrt(2400000/(box.width*box.height)))
  U=box.height*factor/900
  canvas.width=painted.width=Math.round(W*U)
  canvas.height=painted.height=Math.round(900*U)
  const narrow=W<755, rw=narrow?W:max(W,min(W*1.115,1170))
  const bw=min(W*(narrow?.348:.307),393), dw=min(W*.257,242)
  L={rw,rx:(W-rw)/2,narrow,bw,dw,base:narrow?818:850,
     centres:[min(.235*W,max(.193*W,W*.5-bw*1.15)),0,W/2],
     size:min(1.09,.61+W*.00046,W/365),
     pegSize:clamp(W/1100,.57,1.04), pin:narrow?312:305,
     logo:min(pl?656:555,W*(narrow?.72:.51)),logoY:narrow?133:100}
  L.centres[1]=W-L.centres[0]
  if(old && old!==W) {
    hold=null
    for(const a of acts) {
      a.from.x*=W/old; if(a.from!==a.to) a.to.x*=W/old
      a.trail=[]
    }
    if(duo) for(const p of Object.values(duo.origins))p.x*=W/old
    for (const q of bubbles) q.x*=W/old
  }
  home.tick(t,W,L,false)
  const b=painted.getContext('2d')
  b.scale(U,U); setPieces(b,art,pen).backdrop(W,L,pl)
  c.setTransform(U,0,0,U,0,0)
}
const dim=id=>L.size*(id===1?.83:1)
const performing=id=>!!(parade || duo?.ids.includes(id) || flying(id))
function tip() {
  const idle=sin(t*2.7)*3+(reduced?0:7*max(0,sin((t-still)*2.1))**8)
  const dx=hold?.dx||0,dy=hold?.dy||0
  return {x:W*.5+dx,y:L.pin+dy+idle+beat(t-ring,19,4)*38}
}
function cordY(x) {
  const p=tip(),end=L.narrow?217:165
  const u=x<p.x?x/p.x:(W-x)/(W-p.x)
  const bend=hold?min(1,abs(hold.dy)/108):0
  let y=mix(end,p.y,u*(1+(1-u)*(.91-.78*bend)))
  for(const r of ripples) {
    const d=abs(x-r.x)/1100, age=t-r.time-d*.4
    y+=beat(age,31,5)*r.power*exp(-2*d)
  }
  return y
}
function seatAt(slot) {
  const i=slot>>1,d=slot%2?1:-1
  const s=min(.96,L.bw/326), x=L.centres[i]+d*L.bw*.193
  const h=L.bw*354/758
  const y=L.base-.69*h-136*s+sin(t*3.1+slot*7)*4
  return {x,y,s}
}
function location(id) {
  const pivot=cast[id][0]*.5
  const p=id===lead?{...tip(),s:dim(id)}:seatAt(seats.indexOf(id))
  if(id===lead) {
    const draw=(hold?.dy||0)/180, r=.12+.075*sin(t*2.24)
    return {x:p.x-sin(r)*pivot*p.s,y:p.y+cos(r)*pivot*p.s*(1+.082*draw),s:p.s,r,
      extend:id===0?65*draw:0,squash:1+.082*draw}
  }
  return {x:p.x,y:p.y+p.s*pivot,s:p.s,r:(seats.indexOf(id)%2?1:-1)*.2}
}
const flying=id=>acts.find(a=>a.id===id)
const side=i=>i===0?1:-1
function spray(x,y,count=12,style='stars') {
  const colours=['#ff5140','#ffbe22','#fffcc9','#038f94','#ff96ac']
  for(let i=0;i<count && bits.length<175;i++) {
    const a=TAU*random(), v=80+random()*260
    bits.push({x,y,vx:cos(a)*v,vy:-180+sin(a)*v,born:t,life:.52+random()*.5,
      color:colours[i%5],s:6+random()*10,style})
  }
}
function soap(x,y,n=4) {
  for(let i=0;i<n && bubbles.length<28;i++) {
    bubbles.push({x:x+random()*31-15,y,dx:(random()-.5)*140,dy:50+random()*100,
      r:14+random()*29,born:t})
  }
}
function pluck(x,strength=1) {
  const key=clamp(floor(10*x/W),0,9)
  ripples.push({x,time:t,power:25*strength})
  if(ripples.length>9) ripples.shift()
  sound.play('pluck',key,strength)
  spray(x,cordY(x),4)
  dragNote=key
  if(++strums%8===0) {
    cheer=t; sound.play('roll');soap(x,cordY(x),4)
    speak(['The pegs know that one!','Klamerki to znają!'])
  }
}
function clap(i) {
  if(i===lastPeg) {
    cheer=t; sound.play('roll')
    speak(['An electric little clothesline!','Sznurek aż podskakuje!'])
  }
  lastPeg=i
  pegs[i]=t; sound.play('peg',i)
  sound.play('pluck',i*2,.68)
  const x=W*[.153,.325,.675,.847][i]
  spray(x,cordY(x)-35,6)
}
function thump(i) {
  press[i]=t
  sound.play(i===2?'drum':'land',i+1)
  spray(L.centres[i],L.base-(i===2?L.dw*.43:L.bw*.33),10)
}
function parabola(a,from,to,top,speed,phase) {
  // A single gravity, solved for the two different heights on either side of the apex.
  const g=1720*speed*speed, vy=-sqrt(2*g*max(1,from.y-top))
  const duration=(-vy+sqrt(2*g*max(1,to.y-top)))/g
  Object.assign(a,{from,to,g,vy,duration,start:t,phase})
}
function launch(id,target,power=.65,from=location(id),solo=false) {
  const s=dim(id),h=cast[id][0], dir=target===2?(turns%2?1:-1):side(target)
  const x=L.centres[target]-dir*min(31*s,L.bw*.092)
  const surface=L.base-(target===2?L.dw*.43:L.bw*.33)
  const invert=solo && id!==2 && id!==3 && turns%3===0 && target!==2
  const a={id,target,dir,invert,spin:[1,3,1,2,2][id],boost:0,passes:id===3?1:0,trail:[]}
  const top=max(h*s*.54+20,305-142*power-(id===1?46:0))
  parabola(a,from,{x,y:surface-h*.5*s,s},top,[1,1.23,.83,1.12,.98][id],'fly')
  acts.push(a); seen.add(id)
  sound.play('jump',id)
  return a
}
function jump(power=.65,target=[0,1,2][turns%3]) {
  if(parade) return encore(lead)
  if(duo) return finishDuet()
  if(++solos>=6) pending=true
  const a=flying(lead)
  if(a) return extra(a)
  launch(lead,target,power,location(lead),true)
  turns++; hold=null; ring=t; still=t
  if(turns%2) speak(sayings[lead])
  else speak([names[lead][0]+' goes head over heels!',names[lead][1]+' fika koziołka!'])
}
function partner(slot) {
  const id=seats[slot], old=lead
  if(parade) return encore(id)
  if(duo) return finishDuet()
  if(flying(id)) return extra(flying(id))
  const ids=[id,old].sort(), key=ids.join('')
  if(pairs[key] && !acts.length) {
    duo={key,ids,slot,old,id,start:t,beat:-1,origins:{[old]:location(old),[id]:location(id)}}
    seats[slot]=old; lead=id; hold=null; ring=t; turns++
    speak(pairs[key],3.4); sound.play('roll'); return
  }
  const from=location(id)
  if(!flying(old)) launch(old,slot>>1,.9)
  seats[slot]=old; lead=id; hold=null
  const previous=flying(old)
  if(previous?.phase==='back') {
    const p=pose(previous)
    parabola(previous,p,location(old),min(p.y-40,315),1.3,'back')
  }
  launch(id,1-(slot>>1),1,from)
  ring=t; turns++; still=t
  speak([names[old][0]+' & '+names[id][0]+'!',names[old][1]+' i '+names[id][1]+'!'])
}
function finishDuet() {
  // Two fingers can reach the same puppet before the next animation frame.
  if(!duo) return
  const d=duo
  const p=stage.duet(d,t-d.start,W,L)
  duo=null
  launch(d.old,d.slot>>1,.67,p[d.old])
  launch(d.id,1-(d.slot>>1),.83,p[d.id])
  spray(p[d.id].x,p[d.id].y,27)
  if(d.key==='23') {
    sound.play('fizz')
    for(const id of d.ids) soap(p[id].x,p[id].y,6)
  }
}
function extra(a) {
  const p=pose(a)
  spray(p.x,p.y,13)
  if(t-a.start<.13) return
  const goal=a.phase==='fly'?a.to:location(a.id)
  parabola(a,p,goal,max(125,min(p.y-40,200)),1.12,a.phase==='fly'?'fly':'back')
  a.boost++; a.spin=1+a.boost%2; sound.play('honk',a.id)
  speak(['One more turn!','Jeszcze jeden obrót!'])
}
function pose(a) {
  const dt=t-a.start, u=clamp(dt/a.duration,0,1),v=sin(PI*u)
  const {id,from,to,dir}=a
  let x=mix(from.x,to.x,u),y=from.y+a.vy*dt+.5*a.g*dt*dt
  const pivot=cast[id][0]*.5,s=mix(from.s,to.s,u)
  const big=a.phase==='fly', roll=u*u*(3-2*u)
  const flipped=a.invert?PI:0
  const startAngle=from.r==null?(big?0:flipped):Math.atan2(sin(from.r),cos(from.r))
  let r=mix(startAngle,big?flipped:0,roll)+(big?-dir:dir)*TAU*roll*(big?a.spin:1)
  if(id===1) x+=v*24*sin(4*PI*u)
  if(id===2) {r=sin(TAU*u)*.31; x+=v*45*sin(u*TAU)}
  if(id===3) x+=v*22*sin(3*PI*u)
  if(id===4) r+=sin(u*3*PI)*.91
  if(a.phase==='skip') r=-2*PI*roll*dir
  if(a.phase==='land') {
    const bounce=sin(u*PI)
    return {x:from.x,y:from.y+55*s*bounce,s,pivot,r:flipped+dir*bounce*(a.invert?.19:.42),
      dir,bend:dir*30*bounce,kick:a.invert?.4*sin(4*PI*u):-.38*bounce,
      squash:1-.39*bounce,mood:a.invert&&u<.55?'ooh':'laugh'}
  }
  return {x,y,r,s,pivot,dir,bend:38*sin(PI*u*3)*v,kick:.53*v*sin(5*PI*u),
    extend:id===0?(from.extend||0)*(1-u)+38*v+50*v*sin(3*PI*u):0,
    squash:mix(from.squash||1,1,u)+.16*sin(TAU*u)*v,
    mood:v>.7?'laugh':u<.26?'ooh':'high'}
}
function advance() {
  home.tick(t,W,L,!parade&&!duo&&!hold&&!reduced&&!acts.length)
  ripples=ripples.filter(r=>t-r.time<1.6)
  bubbles=bubbles.filter(b=>t-b.born<9&&b.y>-70)
  bits=bits.filter(b=>t-b.born<b.life)
  if(t>capUntil && $('caption').textContent) $('caption').textContent=''
  if(duo) {
    const age=t-duo.start, beat=floor((age-.48)/.51)
    if(beat>duo.beat) {
      duo.beat=beat; sound.play(duo.key==='23'?'pop':'honk',beat+1,.7)
      pegs.fill(t)
      const p=stage.duet(duo,age,W,L)[duo.id]
      spray(p.x,p.y+35,7)
    }
    if(age>=2.36) finishDuet()
  }
  if(seen.size>=3) pending=true
  if(pending&&!duo&&!acts.length&&!hold&&!parade) startParade()
  if(parade) paradeTick()
  for(const a of [...acts]) {
    if(a.id===4 && t<a.start+a.duration) {
      const p=pose(a)
      a.trail.push({x:p.x,y:p.y})
      if(a.trail.length>11) a.trail.shift()
    }
    if(t<a.start+a.duration) continue
    if(a.phase==='fly' || a.phase==='skip') {
      thump(a.target)
      if(a.id===2) soap(a.to.x,a.to.y,5)
      if(a.invert) {
        speak(['Bottoms up!','Do góry nogami!'],1.6)
        sound.play('honk',a.id,.69)
      }
      if(!a.passes) hats[a.id]=(hats[a.id]+1)%5
      Object.assign(a,{phase:'land',start:t,duration:a.invert?.49:a.id===3?.17:.295,from:a.to})
      landTime=t; pegs.fill(t)
    } else if(a.phase==='land') {
      if(a.passes>0){
        a.passes--
        a.target=a.target===2?turns%2:2
        a.dir=a.target===2?-a.dir:side(a.target)
        const surface=L.base-(a.target===2?L.dw*.43:L.bw*.33)
        const to={x:L.centres[a.target],y:surface-cast[a.id][0]*.5*dim(a.id),s:dim(a.id)}
        parabola(a,a.from,to,312,1.52,'skip')
        sound.play('jump',6)
        continue
      }
      const goal=location(a.id)
      parabola(a,a.from,goal,min(goal.y-75,316),1.24,'back')
      sound.play('jump',a.id,.5)
    } else {
      acts.splice(acts.indexOf(a),1)
      if(a.id===lead) ring=t
      sound.play('peg',a.id,.65)
    }
  }
}
function showBaskets() {
  for(const i of [0,1,2]) {
    set.prop(i,L.centres[i],L.base,i===2?L.dw:L.bw,beat(t-press[i],21,5),i===2?null:(w,h)=>{
      for(let j=2*i;j<2*i+2;j++) {
        const id=seats[j]
        if(performing(id)) continue
        const {x,y,s}=seatAt(j)
        const bounce=beat(t-press[i],16,4)
        const r=(j%2?1:-1)*(.20+.32*bounce)+.072*sin(t*3+j*4)
        actor(id,{x:x-L.centres[i],y:y-L.base-34*bounce,s,r,dir:side(i),look:1,
          mood:t-landTime<.55?'laugh':acts.length||duo?'ooh':''},t)
        hitAreas.push({x,y:y+64*s,rx:max(w*.11,26),ry:max(s*79,42),slot:j})
      }
    })
  }
}
function showRope() {
  const {x,y}=tip()
  set.cord(W,cordY)
  for(const [i,u] of [.153,.325,.675,.847].entries()){
    const X=W*u, Y=cordY(X), ang=Math.atan((cordY(X+1)-Y))+.13*sin(t*2+i)
    const clap=max(0,1-(t-pegs[i])*.82), leapU=clamp((t-cheer-.107*i)/.54,0,1)
    const leap=sin(leapU*PI)*64*L.pegSize
    set.peg(X,Y-leap,ang+clap*.25*sin(t*19)+leapU*TAU,L.pegSize,clap,t)
    hitAreas.push({peg:i,x:X,y:Y-leap-16*L.pegSize,rx:max(27,L.pegSize*31),ry:53*L.pegSize})
  }
  if(!performing(lead)) {
    const s=dim(lead), h=cast[lead][0]
    const tug=(hold?.dy||0)/180, r=.075*sin(t*2.24)+.12+beat(t-ring,14,4)*.26
    const p={x,y:y+3,r,s,bend:10*sin(t*2.6)+(hold?.dx||0)*.16,
      kick:sin(3*t)*.105-.06,extend:lead===0?tug*65:0,squash:1+.082*tug,
      mood:hold?'ooh':t-ring<.5?'high':'',look:cos(t*1.3)}
    actor(lead,p,t)
    hitAreas.push({x:x+12*s,y:y+h*s*.52,rx:s*93,ry:s*h*.63,hero:true})
    hitAreas.push({x:x+77*s,y:y+h*s*.81,rx:s*89,ry:s*60,hero:true})
    if(!turns && !hold && !reduced) {
      c.save(); c.globalAlpha=.5+.4*sin(5*t)
      const cy=y+h*s+23+7*sin(5*t)
      for(let k=0;k<2;k++){
        line(c,'#a14822aa',8,()=>{c.moveTo(x-15,cy+14*k);c.lineTo(x,cy+10+14*k);c.lineTo(x+15,cy+14*k)})
        line(c,'#fff7dd',5,()=>{c.moveTo(x-15,cy+14*k);c.lineTo(x,cy+10+14*k);c.lineTo(x+15,cy+14*k)})
      }
      c.restore()
    }
  }
  set.peg(x,y,-.09+.1*sin(t*2),L.pegSize*1.07,0,t,true)
}
function dust() {
  for (let i=0;i<42;i++) {
    const y=(i*67+(t*9))%762, x=(i*167+11*sin(t*.76+i))%W
    oval(c,x,y,1.8+i%3,1.8+i%3,'#fffddc66')
  }
}
function effects() {
  for(const b of bits) {
    const d=t-b.born,u=d/b.life
    const x=b.x+b.vx*d,y=b.y+b.vy*d+334*d*d
    if(b.style==='confetti'){
      c.save();c.translate(x,y+128*d);c.rotate(b.x+d*6)
      pen.rounded(c,-b.s/2,-b.s/4,b.s,b.s/1.5,2,b.color);c.restore()
    } else star(c,x,y,b.s*(1-u),b.color,d*5+b.x)
  }
  for(const b of bubbles) {
    const {x,y,r}=bubbleAt(b)
    bubble(c,pen,x,y,r)
  }
}
function bubbleAt(b) {
  const dt=t-b.born
  return {x:b.x+sin(t*2+b.y)*21+b.dx*dt*.61,y:b.y-dt*b.dy,r:b.r*min(1,dt*6)}
}
function draw() {
  const phase=parade?'parade':duo?'duet':hold?'pull':flying(lead)?.phase||'ready'
  if(canvas.dataset.phase!==phase) canvas.dataset.phase=phase
  hitAreas=[]
  c.drawImage(painted,0,0,W,900)
  home.details();dust()
  if(parade) festival()
  set.sign(W,L,pl,beat(t-signTime,18,4)*.14)
  if(hold) { showBaskets();showRope() }
  else { showRope();showBaskets() }
  if(parade) march()
  if(duo) {
    const poses=stage.duet(duo,t-duo.start,W,L)
    stage.duetTrim(duo,poses,t-duo.start,W)
    for(const id of duo.ids) {
      const p=poses[id]
      actor(id,p,t)
      if(p.radius>0) bubble(c,pen,p.x,p.y,p.radius)
      hitAreas.push({x:p.x,y:p.y,rx:102*p.s,ry:136*p.s,duet:true})
    }
  }
  for (const a of acts) {
    const p=pose(a)
    if(a.id===4) stage.trail(a.trail)
    c.save()
    if((a.target!==2 && a.phase==='land') || (a.phase==='back' && a.id!==lead)) {
      // The arriving sock slips behind the near edge of the wicker liner.
      const i=a.phase==='land'?a.target:seats.indexOf(a.id)>>1
      const x=L.centres[i], y=L.base-L.bw*(.32-.06*beat(t-press[i],21,5))
      c.beginPath();c.rect(-5,-5,W+10,y-2)
      c.moveTo(x-L.bw*.45,y-12); c.quadraticCurveTo(x,y+15,x+L.bw*.45,y-12)
      c.clip()
    }
    actor(a.id,p,t)
    if(a.id===2 && a.phase==='fly') bubble(c,pen,p.x,p.y,169*p.s*min(1,(t-a.start)*4))
    if(hats[a.id] && (a.phase==='land'&&!a.invert||a.phase==='back')) stage.hat(hats[a.id],a.id,p,t)
    c.restore()
    hitAreas.push({x:p.x,y:p.y,rx:103*p.s,ry:136*p.s,a})
  }
  home.flurry()
  home.guests(hitAreas)
  effects()
}
function inside(x,y) {
  return hitAreas.findLast(p=>((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<1)
}
function magic() {
  signTime=t; soap(W/2,L.base-L.dw*.45,11)
  if(parade) {encore(floor(random()*5));return}
  if(++surprises%3===0) {pending=true; sound.play('roll');return}
  if(surprises%3===2) return home.visit(floor(surprises/3)%3)
  const choice=seats.findIndex(id=>pairs[[lead,id].sort().join('')]&&!performing(id))
  if(choice>=0 && !duo && !acts.length) return partner(choice)
  const free=seats.map((id,i)=>flying(id)?-1:i).filter(i=>i>=0)
  if(free.length) partner(free[floor(random()*free.length)])
  else jump()
  sound.play('fizz')
}
function point(e) {
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*900/r.height}
}
function down(e) {
  if(e.button!==0) return
  e.preventDefault(); sound.unlock()
  // A tap can arrive between orientationchange and the first resize paint.
  if(abs(W-900*canvas.clientWidth/canvas.clientHeight)>1) relayout()
  const {x,y}=point(e), id=e.pointerId
  canvas.setPointerCapture(id)
  const h=inside(x,y)
  if(h?.visitor) return home.tickle(h.visitor)
  const b=bubbles.find(v=>{const p=bubbleAt(v);return hypot(x-p.x,y-p.y)<p.r+9})
  if(b) {
    bubbles.splice(bubbles.indexOf(b),1);spray(x,y);sound.play('pop',floor(random()*9))
    if(!h?.hero && h?.slot==null) return
  }
  if(h?.march!=null) return encore(h.march)
  if(h?.duet && duo) return finishDuet()
  if(h?.a) return extra(h.a)
  if(h?.slot!=null) return partner(h.slot)
  if(h?.hero && flying(lead)) return extra(flying(lead))
  if(!performing(lead) && (h?.hero || (abs(x-W/2)<62 && abs(y-tip().y)<62))) {
    if(!hold) {hold={x,y,id,dx:0,dy:0};tugStart=t}
    sound.play('peg',lead); return
  }
  if(h?.peg!=null) {hot=id;dragNote=floor(10*x/W);return clap(h.peg)}
  if(abs(y-cordY(x))<48) {hot=id;pluck(x);return}
  if(abs(x-W*.5)<L.logo*.62 && abs(y-L.logoY)<70) return magic()
  for(let i=0;i<3;i++) {
    const w=i===2?L.dw:L.bw
    if(abs(x-L.centres[i])<w*.54 && y>L.base-w*.53 && y<L.base+24) {
      thump(i)
      if(parade) return encore(floor(random()*5))
      if(i===2 && ++drums>=3) pending=true
      if(!hold) jump(.88,i)
      else soap(x,y)
      return
    }
  }
  if(home.background(x,y)) return
  soap(x,y); spray(x,y,5); sound.play('pop',floor(x/W*9))
}
function move(e) {
  const {x,y}=point(e)
  if(hold?.id===e.pointerId) {
    const old=hold.dy
    hold.dy=clamp(y-hold.y,-75,184)
    hold.dx=clamp(x-hold.x,-W*.27,W*.27)
    if(floor(old/37)!==floor(hold.dy/37)) sound.play('pluck',clamp(7-floor(hold.dy/37),1,9),.43)
    return
  }
  if(hot===e.pointerId) {
    if(clamp(floor(10*x/W),0,9)!==dragNote) pluck(clamp(x,0,W),.88)
  } else if(e.pointerType==='mouse') canvas.style.cursor=inside(x,y)?.hero?'grab':'pointer'
}
function up(e) {
  // The end of a touch is the first allowed audio gesture on some phones.
  sound.unlock()
  if(hold?.id===e.pointerId) {
    const {dx,dy}=hold
    const power=dy>15?clamp(.24+dy/175,.32,1.24):clamp(.78+(t-tugStart)*.29,.78,1.14)
    const target=abs(dx)>W*.048?+(dx<0):dy>65?2:undefined
    jump(power,target)
    hold=null
  }
  if(hot===e.pointerId) hot=-1
}
function cancel() {hold=null; hot=-1}
function toggle() {
  sound.setMute(!sound.muted); saved('quiet',sound.muted?'1':'0'); labels(); sound.play('pluck',3)
}
function restart() {reset(); draw(); sound.play('roll')}
function lang() {
  pl=!pl; saved('lang',pl?'pl':'en'); labels(); relayout()
  if(t>=capUntil) speak(intro)
}
for (const [id,fn] of Object.entries({lang,restart,mute:toggle,magic})) {
  $(id).onclick=()=>{if(id!=='mute')sound.unlock();fn()}
}
canvas.onpointerdown=down; canvas.onpointermove=move; canvas.onpointerup=up; canvas.onpointercancel=cancel
canvas.oncontextmenu=e=>e.preventDefault()
window.onblur=cancel
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat) return
  if(e.target.tagName==='BUTTON' && [' ','Enter'].includes(e.key)) return
  const key=e.key.toLowerCase()
  if(key!=='m') sound.unlock()
  if(key==='m') toggle()
  else if(key==='r') restart()
  else if(key==='s') magic()
  else if(['1','2','3','4'].includes(key)) partner(+key-1)
  else if(key===' ' || key==='enter') jump()
  else if(key.startsWith('arrow')) pluck(W*(key==='arrowleft'?.2:key==='arrowright'?.8:.5))
  else return
  e.preventDefault()
})
function loop(now) {
  if(document.hidden) return
  // A lower idle frame rate keeps the hand-sewn movement and saves power.
  const playing=hold||acts.length||parade||duo||ripples.length||bits.length
  if(now-last>1000/(playing?32:22)) {
    t+=min(.066,(now-last)/1000); last=now
    advance(); draw()
  }
  frame=requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(frame); cancel(); sound.hush(document.hidden)
  if(!document.hidden){last=performance.now();frame=requestAnimationFrame(loop)}
})
function relayout() {resize();draw()}
window.addEventListener('resize',relayout)
labels();reset();relayout()
canvas.dataset.ready='true'
frame=requestAnimationFrame(loop)

// The laundry goes on parade. A touch adds a flourish without interrupting
// the others. Even the last beat is playable.
function startParade(){
  pending=false;seen.clear();solos=0;drums=0
  parade={start:t,step:-1,hops:[-10,-10,-10,-10,-10]}
  speak(['Make way for the laundry parade!','Uwaga, pranie maszeruje!'],4.5)
  signTime=t; sound.play('roll');sound.play('fizz')
  for(let i=0;i<2;i++) soap(L.centres[i],L.base-L.bw*.37,7)
}
function paradeTick(){
  const age=t-parade.start,j=floor(age/.38)
  if(age>8.3) {
    parade=null; ring=t; pegs.fill(t); hats.fill(0);sound.play('peg')
    speak(['An encore?','Może bis?']);return
  }
  if(parade.step===j) return
  parade.step=j
  home.band(j)
  if(j===19) {sound.play('roll');spray(W/2,360,45);return}
  if(j>19)return
  pegs[j%4]=t;pegs[(j+2)%4]=t; press[j%3]=t
  if(j%2===0) sound.play('drum',1,.67)
  else sound.play('peg',0,.76)
  if(j%4===0) sound.play('honk',j%5,.55)
  spray(j%2?W*.8:W*.2,236,14,'confetti')
}
function encore(id){
  if(!parade)return
  parade.hops[id]=t
  sound.play('honk',id)
  const p=marching(id)
  spray(p.x,p.y,25);soap(p.x,p.y,4)
}
function marching(id) {
  const age=t-parade.start, home=location(id)
  const u=clamp(min(age/.89,(8.3-age)/1.08),0,1)
  const k=u*u*(3-2*u), arc=4*u*(1-u)
  const theta=(id/5+age/6.4)*TAU
  const depth=sin(theta)
  const scale=min(1.09,W/925+.17)*(.84+.19*depth)
  const leap=clamp((t-parade.hops[id])/.74,0,1)
  const step=(age/.38+id*.43)*PI
  const jump=abs(sin(step))*51+sin(leap*PI)*188
  const x=mix(home.x,W/2+cos(theta)*min(W*.355,600),k)
  const y=mix(home.y,497+depth*161-jump,k)-129*arc
  return {x,y,id,depth,s:mix(home.s,scale,k),pivot:cast[id][0]*.5,
    dir:depth>0?-1:1,squash:1-k*.09*cos(step*2),
    r:.18*sin(step)+TAU*leap*leap*(3-2*leap),kick:.42*sin(step),bend:sin(step)*21,
    mood:cos(step)>.2?'laugh':'high'}
}
function festival() {
  const age=t-parade.start
  const k=clamp(min(age/.7,(8.3-age)/.77),0,1)
  c.save(); c.globalAlpha=k
  c.fillStyle='#62235145'; c.fillRect(0,0,W,900)
  for(const s of [-1,1]) {
    const source=W*(s>0?.83:.17), foot=W*(.5+sin(t*1.6)*s*.23)
    c.beginPath(); c.moveTo(source,110); c.lineTo(foot-167,820); c.lineTo(foot+167,820)
    c.fillStyle=pen.fade(c,0,100,0,820,'#fff5b27d','#fffdd147','#fffacc03'); c.fill()
  }
  c.translate(0,-300*(1-k))
  stage.canopy(W,L,t)
  c.restore()
}
function march() {
  const row=cast.map((_,id)=>marching(id)).sort((a,b)=>a.depth-b.depth)
  for(const p of row) {
    set.shade(p.x,775+p.depth*34,134*p.s,23*p.s,.32)
    actor(p.id,p,t)
    stage.hat(1+p.id%4,p.id,p,t)
    hitAreas.push({x:p.x,y:p.y,rx:103*p.s,ry:173*p.s,march:p.id})
  }
}
