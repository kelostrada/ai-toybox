const score=[
'AD  -   F   Q    SW  -   F   -',
'AD  -   R   E    SQ  -   F   Q',
'A   A   -   S    A   -   S   -',
'D   F   -   F    D   -   F   D',
'Q   W   -   Q    W   -   Q   -',
'R   E   -   E    R   -   E   R',
'AW  -   E   W    SD  -   Q   F',
'AQ  F   D   -    SQ  -   F   Q',
'-   -   -   -    -   -   -   -',
'AD  F   Q   W    SE  -   F   -',
'AF  -   R   E    SQ  -   W   F',
'AQ  F   DW  R    SQ  F   D   S',
'ADEQ -  -   -    F    -   -   -'
].map(s=>s.trim().split(/\s+/));
const VFPS=30, BAR=2.4, zero=.13333333333, duration=BAR*13+.2;
const events=[];
for(let m=0;m<score.length;m++)for(let j=0;j<8;j++){
  const time=zero+m*BAR+j*.3+(j%2===1?.036:0);
  for(const key of score[m][j]){
    if(keys.includes(key))events.push({time,index:keys.indexOf(key),level:j%2===0?1:.86})
  }
}
async function soundtrack(){
 const sr=48000, frames=Math.round(sr*duration), ctx=new OfflineAudioContext(2,frames,sr);
 const studio=makeStudio(ctx,makeBank(ctx));
 for(let {time,index,level} of events)
   studio.sing(index,time,level*(index===4?1.09:1));
 function bell(t,n,vel,dur=1,pan=0){
   const attack=.011, f=hz(n);
   let panNode=ctx.createStereoPanner();panNode.pan.value=pan;panNode.connect(studio.volume);
   for(const [a,v,l] of [[1,1,dur],[1.003,.49,dur*.96],[2,.45,dur*.63],[3.001,.13,dur*.54],[4.01,.035,dur*.35]]){
     let src=ctx.createOscillator(),gain=ctx.createGain();
     src.frequency.value=f*a;
     gain.gain.setValueAtTime(0,t);
     gain.gain.linearRampToValueAtTime(vel*v,t+attack);
     gain.gain.exponentialRampToValueAtTime(.00001,t+l+.12);
     src.connect(gain);gain.connect(panNode);src.start(t);src.stop(t+l+.13)
   }
 }
 let chord=[[41,53,60,65,69],[48,55,60,64,69],[53,57,60,69,72],[41,53,60,65,69],[50,53,57,62,69],[48,55,60,64,69],[50,53,57,62,69],[48,55,60,64,69],[],[41,53,60,65,69],[50,53,57,62,69],[48,55,60,64,67],[41,48,53,57,60,65]];
 for(let m=0;m<score.length;m++){
   const t=zero+m*BAR;
   if(m===8){
     for(const [i,n] of [65,69,72,74,77,79,81,84,86,89,86,84,81,79,77,74].entries()){
       bell(t+i*.137,n,.071-i*.0015,1.26,sin(i*.49)*.63);
       bell(t+i*.137+.25,n,.021,1.66,-sin(i*.49)*.61)
     }
     continue
   }
   const final=m===12;
   for(let j=0;j<8;j++){
     let at=t+j*.3+(j%2?.036:0);
     if(!j||(!final&&(j===5||m>8&&j===3)))studio.hit(0,at,!j?.85:.56);
     if(final)break;
     if(j===2||j===6)studio.hit(1,at,.7,j===6?1.04:.95);
     if((m===11&&j>=5)||j===7&&m%2===1){studio.hit(3,at,.28,j===7?1.05:.83);studio.hit(2,at+.135,.31,1.08)}
     if(j%2||m>=9)studio.hit(2,at,j%2?.45:.19,.94+(j%5)*.045)
   }
   if(m>1){
     let pitches=chord[m];
     for(let [j,n] of pitches.entries()){
       let gain=j===0?.062:.023;
       bell(t+.011*j,n,gain,j===0?2.45:2.86,(j-2)*.19);
       if(!final&&j>0)bell(t+1.53+j*.011,n,gain*.87,1.57,(j-2)*-.18)
     }
   }
   if([1,6,9,10].includes(m)){
     for(let j of [3,5,7]){
       let n=chord[m][j===3?3:j===5?4:2];
       bell(t+j*.3+.036,n+12,.027,.93,cos(j)*.42)
     }
   }
 }
 let result=await ctx.startRendering(),raw=new ArrayBuffer(frames*4),d=new DataView(raw), peak=.1;
 let lr=[result.getChannelData(0),result.getChannelData(1)];
 for(let plane of lr)for(let y of plane)peak=max(peak,abs(y));
 for(let j=0;j<frames;j++)for(let ch=0;ch<2;ch++)d.setInt16(j*4+ch*2,round(30200*lr[ch][j]/peak),true);
 return new Promise(ok=>{let r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(new Blob([raw]))})
}
const out=document.createElement('canvas'),vx=1920,vy=1080;
out.width=vx;out.height=vy;const movie=out.getContext('2d',{alpha:false});
narrow=false;small=false;W=1200;H=711;water=213;density=2.45;
arrangeFrogs();
useLayer('scene');scenery();
useLayer('frame');foreground();
useLayer('grain');paper($('grain'));
let nEvent=0,random=randomSource(719);Math.random=random;
cast.forEach((f,i)=>{f.nextBlink=3.36+i%3*3.2+i*.381});
const glitter=Array.from({length:85},()=>[random()*1200,5+random()*347,random()*2*PI,random()*1.7+.61]);
const flares=Array.from({length:145},()=>[random()*1200,random()*320,random()*6.28,random()*1.5+.61,random()*3.17]);
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
let shots=[
 [600,350,1200],[600,350,1200],
 [310,519,619],[886,498,628],
 [351,249,566],[836,247,558],
 [600,349,1200],[600,349,1200],
 [738,88,308],
 [600,350,1200],[600,350,1200],[600,350,1200],[600,350,1200]
];
function filmFrame(now){
 const t=(now-zero)/BAR,m=clamp(floor(t),0,12),u=clamp(t-m);
 while(nEvent<events.length&&events[nEvent].time<=now+.006){
   let e=events[nEvent++]; if(now-e.time<.95)animateNote(cast[e.index],e.level,e.time)
 }
 let [x,y,w]=shots[m];
 let swoop=sin(u*PI),h=w*9/16;
 if(m===8){
   w-=26*smooth(u);y+=2*sin(PI*u);
 }else if(m>=2&&m<6){
   w-=swoop*15;
   x+=(m%2===0?10:-10)*swoop;
   y+=cos(u*PI*4)*2;
 }else if(m===6||m===7){w-=15*smooth((m-6+u)*.5)}
 else if(m===9||m===10){w-=19*sin((m-9+u)*PI*.5)}
 else if(m===11){w-=9*pow(sin(u*PI*4),2)}
 let fac=vx/w;
 c=movie;
 c.setTransform(fac,0,0,fac,vx/2-x*fac,vy/2-y*fac);c.lineJoin=c.lineCap='round';
 c.drawImage($('scene'),0,0,W,H);
 ambient(now);
 if(m<2||t>=11.87){
   let a=t<2?0:1-clamp((t-11.87)*5);
   place(0,-a*153);signature();pop()
 }
 const sprout=(t>=6&&m<=8||t>=9&&t<12);
 if(sprout){
    for(let [x0,y0,ph,r] of glitter){
      let xx=(x0+now*11)%1200,yy=y0*.44;
      c.globalAlpha=.72*(.56+.44*sin(3*now+ph));
      glint(xx,yy,r*2.35,'#fff6b8')
    }c.globalAlpha=1;
 }
 if(m===8||m===12||m===9){
   let age=now-zero-(m===12?12:8)*BAR;
   if(m===8||m===12||age<3){
    place(moonX,moonY);
    let wave=m===8?sin(age*8*PI/BAR)*.6:0;
    c.globalAlpha=m===9?clamp((3-age)*2):1;
    oval(-25,7,6,3.8,'#ffb185');oval(25,7,6,3.8,'#ffb185');
    if(u<.16&&m===8){
       dot(-16,-4,3.1,'#975032');dot(16,-4,3.1,'#975032')
    } else {
      path('M-22 -4 Q-16 -13 -10 -4 M10 -4 Q16 -13 22 -4',null,'#934b31',3.3);
    }
    if(m===8&&u<.86){
      oval(0,7,5.9+wave*1.6,6+wave*4,'#a04c3a');
      dot(-1,9,2.4,'#f59671');
    }else path('M-8 5 Q0 16 8 5',null,'#934b31',3.5);
    pop()
   }
   if(m===8){
     for(let i=0;i<16;i++){
       let a=age-i*.137;if(a<0||a>1.09)continue;
       let dir=i%2===0?1:-1;
       let xx=moonX+dir*(45+81*a),yy=moonY+14-a*94-6*sin(i);
       c.globalAlpha=sin(a*PI/1.09);
       note(xx,yy,.53*min(1,a*8),i%3===0?'#ffcd6a':'#fff7b4',.4*sin(8*a),i%3===0);
       glint(xx-dir*14,yy+11,3.6,'#ffe381')
     }
     c.globalAlpha=1
   }
 }
 if(m>=8&&m<=10){
   for(let [x0,y0,ph,r,offset] of flares){
     let a=now-zero-8*BAR-offset;
     if(a<0||a>2.65)continue;
     let xx=(x0+a*237)%1200,yy=y0+a*126-112;
     c.globalAlpha=sin(a*PI/2.65)*.75;
     line(xx-23,yy-12,xx,yy,'#ffef944f',r);
     glint(xx,yy,r*4.8,cream,.7,ph+a);
   }c.globalAlpha=1
 }
 let prior=events[max(0,nEvent-1)];
 look.x=m===8?moonX:cast[prior.index].x;look.y=m===8?moonY:cast[prior.index].y-116;look.active=true;
 for(let f of cast){
   if(m===8)continue;
   if(m>=2&&m<6&&floor(f.i/2)!==[2,3,0,1][m-2])continue;
   if(m<2||m>=6||abs(f.x-x)<w/2+205){
     let pulse=now<zero+12*BAR?pow(cos((now-zero)*PI/.6),6):0;
     f.hover=.28*pulse;
     place(f.x,f.y,1,1,sin((now-zero)*PI/.6)*.035*(f.i%2?1:-1));
     c.translate(-f.x,-f.y);drawFrog(f,now,now);pop()
   }
 }
 drawParticles(now);
 c.drawImage($('frame'),0,0,W,H);
 c.globalCompositeOperation='overlay';c.globalAlpha=.07;c.drawImage($('grain'),0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 return out.toDataURL('image/jpeg',.965).split(',')[1]
}
