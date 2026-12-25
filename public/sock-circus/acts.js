// Special acts share the room and the normal flight solver. Each vignette
// returns its last pose, so both acrobats can leap straight into their bows.
const {sin,cos,min,max,PI,abs,floor}=Math
const TAU=2*PI
const clip=u=>max(0,min(1,u))
const smooth=u=>clip(u)**2*(3-2*clip(u))
const mix=(a,b,u)=>a+(b-a)*u
const arc=u=>4*clip(u)*(1-clip(u))
export const pairs={
  '01': ['Little Pip, big spring!','Mała Pchełka, wielki skok!'],
  '23': ['Two little planets of soap.','Dwie mydlane planety.'],
  '04': ['A rainbow, stitch by stitch.','Tęcza, oczko po oczku.'],
  '14': ['Smaller and smaller… BOING!','Coraz mniejsi… HOP!']
}

// A transparent bubble has a thin bright rim and a reflected window.
export function bubble(c,pen,x,y,r) {
  if(r<=.5) return
  const g=c.createRadialGradient(x-.15*r,y-.14*r,.46*r,x,y,r)
  g.addColorStop(0,'#c7fcff12');g.addColorStop(.68,'#feeaff54')
  g.addColorStop(.94,'#82e5ffbd');g.addColorStop(1,'#fff8dfde')
  pen.oval(c,x,y,r,r,g)
  pen.line(c,'#fffef3cf',max(1,r*.015),()=>c.arc(x,y,r,0,TAU))
  pen.oval(c,x-r*.37,y-r*.73,r*.23,r*.08,'#fffdf3da',-.55)
  pen.oval(c,x+r*.47,y+r*.65,r*.24,r*.1,'#ffb8d7af',-.65)
  pen.oval(c,x-r*.73,y-r*.38,r*.075,r*.11,'#ffffffcd',.47)
}

export function acts(c,pen,wool) {
  const {cast,oval,line,fade,star,shine,stitch,rounded}=pen
  const texture=c.createPattern(wool,'repeat')
  texture.setTransform(new DOMMatrix().scale(.29))
  const thread=['#f83639','#ffab27','#fff4ad','#25b9a2','#4869b8']
  function braid(draw,width=5) {
    for(let i=0;i<5;i++){
      c.save(); c.translate(0,width*(i-2)*.88)
      line(c,thread[i],width,draw); c.restore()
    }
    stitch(c,'#ffffff9e',width*.42,draw)
  }
  function trail(points) {
    if(points.length<2) return
    c.save(); c.globalAlpha=.78
    braid(()=>{
      c.moveTo(points[0].x,points[0].y)
      for(let j=1;j<points.length;j++) c.lineTo(points[j].x,points[j].y)
    },4.2)
    c.restore()
  }
  function duet(d,dt,W,L) {
    // All poses rotate around their centre of mass, in stage coordinates.
    const C=W/2, step=min(W*.221,242), scale=min(1,W/585)
    const u=smooth(dt/.48), k=max(0,dt-.48)
    const out={}
    for(const id of d.ids) {
      const first=id===d.ids[0], side=first?-1:1, pivot=cast[id][0]*.5
      const origin=d.origins[id], dir=-side
      let x=C+side*step, y=420, r=0, s=scale, kick=0, extend=0, bend=0
      let squash=1, mood='high', radius=0
      if(d.key==='01') {
        // Pip balances on the tip of a long sock. The last kick is much bigger.
        const bounce=k<.51?k/.51:k<1.02?(k-.51)/.51:(k-1.02)/.86
        const height=k<.51?67:k<1.02?101:197
        const hop=arc(bounce)
        const spring=sin(PI*clip((bounce-.72)/.28))*.72+max(0,1-bounce*5)*.8
        const big=scale*1.24, small=scale*.7, long=72+spring*55
        const top=395-130*scale, start=C-83*scale, base=top+(175+long)*big
        if(first) {
          x=start; y=top+pivot*big; s=big; extend=long
          kick=spring*.27-.20*hop; mood=spring>.3?'ooh':'laugh'
        } else {
          x=start+118*big; s=small; y=base-pivot*s-hop*height*scale+spring*30*scale
          r=TAU*smooth(bounce)*(k>1.02?2:1); mood=hop>.6?'laugh':'high'
        }
      } else if(d.key==='23') {
        const angle=smooth(k/1.82)*TAU
        x=C+side*step*cos(angle); y=419+side*172*sin(angle)
        s=scale*.82*(1+.1*sin(angle)*side)
        radius=s*174*smooth(k/.2); r=sin(k*5)*.32; mood=sin(k*7)>0?'ooh':'high'
      } else if(d.key==='04') {
        const angle=smooth(k/1.75)*TAU
        x=C+side*step*cos(angle); y=433+side*121*sin(angle*2)
        r=angle*side; kick=.44*sin(angle*2.5)
        bend=side*sin(k*7)*38; mood='laugh'
      } else if(d.key==='14') {
        const amount=smooth(k/1.24)-smooth((k-1.24)/.28)
        s=scale*(1-amount*.67+sin(PI*clip((k-1.39)/.44))*.33)
        y=603-s*pivot-abs(sin(k*PI*3))*55-242*arc((k-1.27)/.6)
        x=C+side*step*(1-amount*.38)
        squash=1-amount*.29; r=side*TAU*smooth((k-1.27)/.57)
        mood=amount>.65?'ooh':'high'
      }
      out[id]={x:mix(origin.x,x,u),y:mix(origin.y,y,u)-arc(u)*131,s:mix(origin.s,s,u),
        r:r+side*sin(u*PI)*.5,pivot,dir,squash,extend,kick,bend,mood,radius}
    }
    return out
  }
  function duetTrim(d,poses,dt,W) {
    const [a,b]=d.ids.map(id=>poses[id])
    if(d.key==='04') {
      const height=127*sin(dt*6)
      braid(()=>{c.moveTo(a.x,a.y); c.bezierCurveTo(W*.42,a.y+height,W*.58,b.y-height,b.x,b.y)},6)
    }
    if(d.key==='23') {
      for(let j=0;j<20;j++){
        const angle=j*TAU/20+dt*1.7
        star(c,W/2+min(W*.38,380)*cos(angle),415+205*sin(angle),9+3*sin(j+dt*5),
          j%2?'#fffbd9':'#ffc62c',angle)
      }
    }
  }

  // This big top is a striped bath towel. Each loop has a fleecy edge,
  // a stitch line and a gold bead, and catches light on a different fold.
  function canopy(W,L,t) {
    const height=L.narrow?217:179
    const n=max(5,2*floor(W/238)+1),w=W/n
    for(let i=0;i<n;i++) {
      const x=w*i, y=height+min(28,w*.21)*sin(i*.79+t*2)*.41-48*abs(2*(i+.5)/n-1)
      const red=i%2===0
      c.save()
      c.beginPath()
      c.moveTo(x-1,-12); c.lineTo(x+w+1,-12); c.lineTo(x+w+1,y-22)
      c.bezierCurveTo(x+w*.97,y+min(w*.39,52),x+w*.06,y+min(w*.39,52),x-1,y-22)
      c.closePath()
      c.fillStyle=red?'#fb4534':'#fff9dc'
      c.shadowColor='#8231217a'; c.shadowBlur=6;c.shadowOffsetY=6;c.fill(); c.shadowColor='transparent'
      c.clip()
      c.globalCompositeOperation='multiply'; c.fillStyle=texture;c.globalAlpha=.75
      c.fillRect(x-2,-12,w+4,height+72)
      c.globalCompositeOperation='source-over';c.globalAlpha=1
      c.fillStyle=fade(c,x,0,x+w,0,'#61142649','#ffebbb58','#ffffff08','#5f0e2056')
      c.fillRect(x-2,-12,w+4,height+72)
      stitch(c,red?'#fff4bf':'#ec7541',2,()=>{
        c.moveTo(x+7,y-32)
        c.bezierCurveTo(x+w*.07,y+min(w*.39,52)-12,x+w*.93,y+min(w*.39,52)-12,x+w-7,y-32)
      })
      c.restore()
      const Y=y+min(w*.27,33)
      line(c,'#f59626',4,()=>{c.moveTo(x+w*.5,Y-15); c.lineTo(x+w*.5,Y+9)})
      oval(c,x+w*.5,Y+11,10,11,'#ffbd23')
      oval(c,x+w*.5-3,Y+6,3,3,'#fff8bd')
    }
  }

  function hat(kind,id,p,t) {
    const s=p.s
    c.save();c.translate(p.x,p.y);c.rotate(p.r||0)
    c.scale(s*(p.dir||1)/sqrtSafe(p.squash),s*(p.squash||1))
    c.translate(0,-(p.pivot||0))
    c.translate(0,-6)
    if(kind===1) { // little ringmaster
      c.rotate(.18)
      rounded(c,-39,-58,78,59,11,fade(c,-38,0,38,0,'#12273d','#4b4c6b','#152239'))
      rounded(c,-39,-24,78,15,2,'#ee3632')
      rounded(c,-57,-11,114,14,7,'#162439')
      star(c,17,-16,13,'#ffce46',-.19)
    } else if(kind===2) {
      c.rotate(-.16)
      const draw=()=>{c.moveTo(-44,0);c.lineTo(3,-83);c.lineTo(42,0);c.closePath()}
      c.beginPath();draw();c.fillStyle=id%2?'#11aaaf':'#e94441';c.fill()
      c.save();c.clip()
      for(let i=-1;i<5;i++)line(c,'#fff1c1',10,()=>{c.moveTo(-62,-21*i); c.lineTo(58,-21*i+34)})
      c.restore()
      oval(c,3,-80,15,15,'#ffbd25')
      oval(c,0,-86,7,5,'#fff1a0')
    } else if(kind===3) {
      c.rotate(.11*sin(t*4))
      c.beginPath();c.moveTo(-40,0); c.lineTo(-53,-52); c.lineTo(-23,-28)
      c.lineTo(0,-65); c.lineTo(25,-28);c.lineTo(54,-52);c.lineTo(40,0)
      c.fillStyle='#ffbc22'; c.fill()
      for(let i=-1;i<2;i++) oval(c,i*52,i?-52:-65,8,8,'#ff7b32')
      for(let i=-1;i<2;i++) oval(c,i*27,-14,7,7,i?'#00a4a6':'#f03b54')
    } else {
      for(let j=-1;j<2;j++) {
        const x=38*j
        oval(c,x,0,22,18,'#fffce9')
        oval(c,x,-16,17,17,'#fffff6')
        oval(c,x-4,-23,8,4,'#a4e8f4')
      }
    }
    c.restore()
  }
  return {duet,duetTrim,trail,canopy,hat}
}
const sqrtSafe=k=>Math.sqrt(k||1)
