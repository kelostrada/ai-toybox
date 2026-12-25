// The puppets are sewn from curved paths. The free ankle lags behind the
// cuff and the toe has its own joint. All lengths are in puppet space.
const {sin,cos,PI}=Math
const TAU=2*PI, ink='#38202a', cream='#fff8dc', poppy='#ef3837', lagoon='#008f96', gold='#ffbd28'
export const cast=[
  // bottom of foot, colour, trim, toe, heel
  [263,poppy,lagoon,gold,lagoon],
  [185,'#ff84a9',cream,'#f34d70','#ee395d'],
  [248,'#173f93','#ffb332','#f75045','#f75045'],
  [225,gold,'#e3472e',lagoon,'#fff0c1'],
  [279,'#0eb195','#692b78','#ae4c86',gold]
]
export function oval(c,x,y,rx,ry,col,angle=0) {
  c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); c.fillStyle=col; c.fill()
}
export function line(c,col,w,draw) {
  c.beginPath(); draw(); c.strokeStyle=col; c.lineWidth=w
  c.lineCap=c.lineJoin='round'; c.stroke()
}
export function rounded(c,x,y,w,h,r,col) {
  c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=col; c.fill()
}
export function star(c,x,y,r,col,angle=0,n=5) {
  c.beginPath()
  for(let i=0;i<2*n;i++) {
    const a=angle+i*PI/n, d=r*(i%2?.48:1)
    c.lineTo(x+d*sin(a),y-d*cos(a))
  }
  c.closePath(); c.fillStyle=col; c.fill()
}
export function shine(c,x,y,r,col) {
  const spot=c.createRadialGradient(x,y,0,x,y,r)
  spot.addColorStop(0,col); spot.addColorStop(1,col.slice(0,7)+'00')
  oval(c,x,y,r,r,spot)
}
export function fade(c,x,y,X,Y,...colors) {
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
export function stitch(c,col,w,fn) {
  c.setLineDash([w*1.6,w*1.45]); line(c,col,w,fn); c.setLineDash([])
}
export function face(c,mood,blink,gaze,t) {
  for (const k of [-1,1]) {
    const x=k*25
    // Tiny blush stitches and polished button eyes.
    oval(c,k*39,11,11,7,'#ed4b54aa',-k*.17)
    oval(c,k*39-2,9,4,1.9,'#ffdbb877',-.31)
    if (blink || mood==='laugh') {
      line(c,ink,5,()=>{c.moveTo(x-9,1); c.quadraticCurveTo(x,-11,x+9,1)})
    } else {
      const px=x+gaze*3
      oval(c,px,1,8.5,11,'#8e483d77')
      oval(c,px,0,8,10.4,fade(c,px,-10,px+4,10,'#542c25','#1c111c','#341629'))
      oval(c,px-2.7,-4.8,2.85,3.2,'#fffdf1')
      oval(c,px+4,4,1.4,1.55,'#ffdbab')
      if(mood==='ooh' || mood==='high') line(c,ink,3.2,()=>{
        c.moveTo(x-7,-15); c.quadraticCurveTo(x,-22,x+7,-17)
      })
    }
  }
  c.save(); c.translate(0,12)
  if (mood==='ooh') oval(c,0,2,6,8+sin(t*12),ink)
  else if (mood==='high'||mood==='laugh') {
    c.beginPath(); c.moveTo(-14,-3); c.bezierCurveTo(-12,19,12,19,14,-3)
    c.quadraticCurveTo(0,0,-14,-3); c.fillStyle=ink; c.fill(); c.clip()
    oval(c,3,13,11,7,'#ff7574')
  } else {
    line(c,ink,4.5,()=>{c.moveTo(-11,-1); c.bezierCurveTo(-6,9,6,9,11,-2)})
    oval(c,-11,-1,2.7,2.7,ink); oval(c,11,-2,2.7,2.7,ink)
  }
  c.restore()
}

export function tailor(c,wool) {
  const knit=c.createPattern(wool,'repeat')
  knit.setTransform(new DOMMatrix().scale(.4))
  function texture(x,y,w,h,power=.86) {
    c.save(); c.globalCompositeOperation='multiply'; c.globalAlpha=power
    c.fillStyle=knit; c.fillRect(x,y,w,h); c.restore()
  }
  function cuff(i,col) {
    oval(c,1,35,56,11,'#61262b44')
    c.save()
    c.beginPath(); c.moveTo(-61,3); c.quadraticCurveTo(-64,-8,-51,-9)
    c.quadraticCurveTo(-2,-5,51,-10); c.quadraticCurveTo(64,-10,62,4)
    c.lineTo(61,27); c.quadraticCurveTo(61,37,51,38)
    c.quadraticCurveTo(-1,46,-53,38); c.quadraticCurveTo(-62,38,-62,29)
    c.closePath(); c.fillStyle=col; c.fill(); c.clip()
    for (let x=-58;x<62;x+=7) {
      line(c,'#591e282b',2.2,()=>{c.moveTo(x,-9);c.lineTo(x,45)})
      line(c,'#fffffb42',2.3,()=>{c.moveTo(x+2.5,-9);c.lineTo(x+2.5,45)})
    }
    texture(-66,-10,136,65)
    c.fillStyle=fade(c,-63,0,63,0,'#4e1b284f','#ffedd93d','#ffffff05','#46192717','#35152466')
    c.fillRect(-65,-14,130,61)
    c.fillStyle=fade(c,0,-10,0,41,'#fffff473','#fff6c900','#51171b47')
    c.fillRect(-65,-11,130,55)
    stitch(c,'#ffffd99e',1.8,()=>{c.moveTo(-59,29); c.quadraticCurveTo(0,37,59,28)})
    c.restore()
    if (i===1) {
      for (let k=-4;k<=4;k++) oval(c,13*k,35-k*k*.21,10,10,cream)
      for (const k of [-1,1]) oval(c,28+k*11,14,15,10,'#dd214c',-k*.36)
      oval(c,28,14,7,8,'#ff7690')
    }
    if (i===2 || i===0) {
      star(c,33,16,16,'#71192063',.22)
      star(c,33,14,15,i===0?gold:cream,.22)
      star(c,33,13,10,i===0?'#ffe779':'#ffce5f',.22)
    }
    if(i===3) for(let j=-2;j<=2;j++) oval(c,j*21,14,5,5,'#fff59b')
    if(i===4) {
      oval(c,-40,14,12,12,'#fccc49')
      for(let j=0;j<4;j++) oval(c,-40+4*sin(PI*j/2),14+4*cos(PI*j/2),1.6,1.6,ink)
    }
  }

  return function puppet(id,p,t) {
    const [base,col,trim,toe,heel]=cast[id]
    const b=p.bend||0, L=base+(p.extend||0), a=L-48
    const kick=p.kick||0, dx=b*.78, tip=id===1?82:118
    // Translate the foot's local seam into leg space at the ankle joint.
    const foot=(x,y)=>[dx+x*cos(kick)-y*sin(kick),a+x*sin(kick)+y*cos(kick)]
    const path=new Path2D()
    path.moveTo(-54,15)
    path.bezierCurveTo(-58,83,-50+b*.45,a-52,dx-56,a-14)
    path.bezierCurveTo(dx-66,a+29,...foot(-26,58),...foot(17,45))
    path.quadraticCurveTo(...foot(44,40),...foot(tip-4,38))
    path.bezierCurveTo(...foot(tip+54,40),...foot(tip+61,-42),...foot(tip-2,-43))
    const instep=a-66+Math.min(kick*55,0)
    path.bezierCurveTo(...foot(tip-34,-45),dx+56,instep+28,dx+55,instep)
    path.bezierCurveTo(55+b*.28,Math.max(51,instep-28),58,54,54,14)
    path.closePath()
    c.save(); c.translate(p.x,p.y); c.rotate(p.r||0)
    const s=p.s||1, stretch=p.squash||1
    c.scale(s*(p.dir||1)/Math.sqrt(stretch),s*stretch)
    c.translate(0,-(p.pivot||0))
    c.save()
    c.shadowColor='#4920264d'; c.shadowBlur=6*s; c.shadowOffsetY=3*s
    c.fillStyle=col; c.fill(path); c.restore()
    c.save(); c.clip(path); c.fillStyle=col; c.fill(path)
    if(id===0) {
      c.fillStyle=cream
      // The bands stretch together. Keep the wide face stripe intact.
      const band=(L-146)/4.3
      for (let j=0;j<3;j++) {
        const y=j===0?53:106+(2*j-1)*band
        const h=j===0?53:band
        c.beginPath(); c.moveTo(-100,y-12); c.quadraticCurveTo(-1,y+12,100,y-12)
        c.lineTo(100,y+h-12); c.quadraticCurveTo(2,y+h+12,-100,y+h-12)
        c.fill()
      }
    } else {
      for(let n=0;n<6;n++) for(let m=-2;m<5;m++) {
        const x=28*m+(n%2)*14-7, y=123+n*30
        if(id===1) oval(c,x,y,6,6,cream)
        if(id===2) star(c,x,y,9,n%2?gold:cream,x*.03)
        if(id===3) oval(c,x,y,9,9,m%2?'#ff6835':cream)
        if(id===4) {
          line(c,n%2?'#fffbd9':'#00787c',10,()=>{c.moveTo(x-14,y-6);c.lineTo(x,y+5);c.lineTo(x+14,y-6)})
        }
      }
      if(id===2) oval(c,0,79,56,31,'#eef8ff')
    }
    c.save(); c.translate(dx,a); c.rotate(kick)
    oval(c,-53,33,56,54,heel)
    oval(c,tip+25,-2,50,59,toe)
    stitch(c,'#fffcdeb5',2.4,()=>c.arc(tip+25,-2,47,PI*.61,PI*1.39))
    stitch(c,'#fff8dab5',2.4,()=>c.arc(-53,33,53,-PI*.58,.5))
    shine(c,tip+3,-22,50,'#fff5b47a')
    shine(c,-30,3,47,'#ffffff3d')
    c.fillStyle=fade(c,0,-43,0,47,'#fffdd000','#ffeabf20','#70242b00','#410f2750')
    c.fillRect(-88,-43,300,102)
    c.restore()
    texture(-117,0,360,L+110)
    // A soft edge inside the silhouette rounds every joint, even in a kick.
    for(const width of [39,24,14,7,3]) {
      c.lineWidth=width; c.strokeStyle='#47102914';c.stroke(path)
    }
    const left=()=>{c.moveTo(-38,30); c.bezierCurveTo(-41,83,-36+b*.45,a-52,dx-40,a+3)}
    const right=()=>{c.moveTo(46,27); c.bezierCurveTo(51,77,46+b*.5,a-89,dx+46,instep)}
    for(const width of [45,33,23,12,6]) {
      line(c,'#fff1c914',width,left)
      line(c,'#370f2813',width,right)
    }
    line(c,'#fff7dd80',3,()=>{
      c.moveTo(-51,38);c.bezierCurveTo(-54,83,-46+b*.45,a-52,dx-52,a-14)
    })
    shine(c,-19,71,81,'#ffffe41c')
    shine(c,dx+62,instep+27,36,'#53123642')
    c.fillStyle=fade(c,0,32,0,61,'#3c17257d','#611c301c','#531f2800')
    c.fillRect(-75,30,150,35)
    c.restore()
    c.save(); c.setLineDash([1.2,2,2.4,1.3,1,.9])
    c.strokeStyle='#ffedb87a'; c.lineWidth=2.3; c.stroke(path); c.restore()
    cuff(id,trim)
    c.save(); c.translate(.1*b,76); c.rotate(-b*.0028)
    face(c,p.mood,(t+1.6+id*1.36)%3.87<.115,p.look||0,t)
    c.restore(); c.restore()
  }
}
