// The stationary part of the room is painted once per resize.
export function setPieces(c,art,pen) {
  const {oval,rounded,line,stitch,shine,star,fade,face}=pen
  const {sin,cos,min,max,PI}=Math
  const colours=['#ee4539','#ffb526','#079891','#276c94','#f77875']
  function backdrop(w,L,pl) {
    const {rw,rx}=L
    if(L.narrow) {
      // Preserve the appliance proportions. Extend the bare foreground for
      // the pop-up baskets without stretching the little washer.
      const {loft}=art, split=1442, y=638
      c.drawImage(loft,0,0,loft.width,split,0,0,w,y)
      c.drawImage(loft,0,split,loft.width,loft.height-split,0,y-.6,w,901-y)
    } else c.drawImage(art.room,rx,0,rw,900)
    // Keep a garland just inside the proscenium.
    const n=2*Math.ceil(w/188), gap=w/n, height=w<780?78:69
    const Y=u=>-24+height*4*u*(1-u)
    line(c,'#804420',5,()=>{c.moveTo(0,-24); c.quadraticCurveTo(w/2,2*height-24,w,-24)})
    line(c,'#ffecb3',3,()=>{c.moveTo(0,-25); c.quadraticCurveTo(w/2,2*height-25,w,-25)})
    for(let i=0;i<n;i++) {
      let u=(i+.5)/n
      if(Math.abs(u-.5)*w<L.logo*.47) continue
      c.save(); c.translate(u*w,Y(u)); c.rotate(Math.atan(4*height*(1-2*u)/w))
      c.scale(gap/100,gap/100)
      c.beginPath(); c.moveTo(-44,-1); c.lineTo(42,-1); c.lineTo(5,76); c.closePath()
      c.fillStyle=colours[(i*3)%5]; c.shadowColor='#65220f52'; c.shadowOffsetY=3; c.shadowBlur=6;c.fill(); c.shadowColor='transparent'
      stitch(c,'#ffe9b6ab',2,()=>{c.moveTo(-36,4); c.lineTo(4,67); c.lineTo(36,4)})
      star(c,0,23,11,'#fff0c1',.12); c.restore()
    }
  }
  function sign(w,L,pl,tilt) {
    const word=pl?'Cyrk Skarpetek':'Sock Circus'
    c.save()
    c.font='700 100px Fredoka, sans-serif'; c.textAlign='center'; c.textBaseline='middle'
    c.lineJoin='round'
    const widths=Array.from(word,x=>c.measureText(x).width), width=widths.reduce((a,b)=>a+b)
    const s=L.logo/width
    c.translate(w*.5,L.logoY); c.rotate(tilt); c.scale(s,s)
    for (let pass=0;pass<3;pass++) {
      let x=-width/2
      for(let i=0;i<word.length;i++) {
        const letter=word[i], center=x+widths[i]*.5, u=center/width
        x+=widths[i]
        if(letter===' ') continue
        c.save(); c.translate(center,u*u*80-6+3*sin(i*7.9)); c.rotate(.28*u+sin(i*4.3)*.068)
        if(pass===0){
          c.shadowOffsetY=4; c.shadowBlur=5; c.shadowColor='#68272055'
          c.strokeStyle='#93451d'; c.lineWidth=17; c.strokeText(letter,0,4)
        } else if(pass===1) {
          c.strokeStyle='#fff7d5'; c.lineWidth=17; c.strokeText(letter,0,0)
        } else {
          c.fillStyle='#883321'; c.fillText(letter,.5,2.4)
          c.fillStyle=['#e83630','#008e91','#f4a012','#205980','#ea4236'][i%5]
          c.fillText(letter,0,0)
        }
        c.restore()
      }
    }
    for (const k of [-1,1]) {
      star(c,k*(width*.5+41),11,27,'#ad491f',k*.3); star(c,k*(width*.5+41),8,27,'#fffbd9',k*.3)
      star(c,k*(width*.5+41),8,20,'#ffb717',k*.3)
    }
    c.restore()
  }
  function cord(w,yAt) {
    function trace(){
      c.moveTo(-5,yAt(0))
      for(let x=0;x<w+10;x+=5)c.lineTo(x,yAt(x))
    }
    c.save()
    c.translate(0,3); line(c,'#66281046',11,trace); c.translate(0,-3)
    line(c,'#864123',10,trace); line(c,'#e3a34d',8,trace)
    c.translate(0,-1.7); line(c,'#ffe5a0',4,trace); c.restore()
    for(let x=3;x<w;x+=9) {
      const y=yAt(x)
      line(c,'#925026ae',1.8,()=>{c.moveTo(x-3,y+3.4); c.lineTo(x+2,y-3.4)})
    }
  }
  function peg(x,y,r,s,clap,t,center=false) {
    c.save(); c.translate(x,y); c.rotate(r); c.scale(s,s)
    const v=clap*Math.abs(sin(t*24))
    const grain=fade(c,-16,0,16,0,'#a94b1c','#ffbe65','#ffe298','#ffb04e','#ba5424')
    c.save(); c.rotate(.16+v*.32)
    rounded(c,-13,-62,21,91,5,grain); c.restore()
    c.save(); c.rotate(-.08-v*.18)
    c.shadowColor='#4a1f1866'; c.shadowBlur=3; c.shadowOffsetY=3
    rounded(c,-15,-64,28,95,5,grain); c.shadowColor='transparent'
    line(c,'#fff2bbce',2,()=>{c.moveTo(-10,-60); c.lineTo(-11,24)})
    line(c,'#9b4a1c88',1,()=>{c.moveTo(8,-59); c.lineTo(7,24)})
    if(!center) {
      c.save(); c.translate(-1,-33); c.scale(.265,.29)
      face(c,v>.1?'laugh':'',sin(t*3+x)>.986,0,t); c.restore()
    }
    oval(c,-1,-10,8,8,'#774029')
    oval(c,-1,-10,6,6,fade(c,-3,-16,2,-5,'#fff2ae','#9a6850','#472d2a'))
    oval(c,-1,-10,2.5,2.5,'#3a1c23')
    if(center) star(c,-2,-40,10,'#da3520',.18)
    c.restore(); c.restore()
  }
  function shade(x,y,r,h,amt=.72) {
    c.save(); c.translate(x,y); c.scale(1,h/r); c.globalAlpha=amt
    shine(c,0,0,r,'#632400cf');c.restore()
  }
  function prop(i,x,bottom,width,press,people) {
    const drum=i===2
    const box=drum?[270,493,998,505]:[i?777:4,90,758,354]
    const [u,v,a,b]=box.map(n=>n*art.props.width/1536)
    const h=width*b/a
    shade(x+width*.038,bottom-13,width*.71,h*.32)
    c.save(); c.translate(x,bottom); c.scale(1+press*.07,1-press*.2)
    const draw=()=>c.drawImage(art.props,u,v,a,b,-width/2,-h,width,h)
    draw()
    if(people) {
      c.save()
      c.beginPath();c.rect(-width*.73,-h-300,width*1.46,300+h*.47);c.clip()
      people(width,h)
      c.restore()
      c.beginPath();c.moveTo(-width/2,-h*.78)
      c.bezierCurveTo(-width*.43,-h*.64,width*.37,-h*.59,width/2,-h*.78)
      c.lineTo(width/2,0); c.lineTo(-width/2,0); c.closePath()
      c.clip();draw()
    }
    c.restore()
  }
  return {backdrop,sign,cord,peg,shade,prop}
}
