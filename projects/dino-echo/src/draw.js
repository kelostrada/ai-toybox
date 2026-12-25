// Stage coordinates use CSS pixels. A character's origin stays between its feet.
const $ = id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const {sin,cos,abs,min,max,PI,hypot,sqrt,floor,random,atan2,exp}=Math, TAU=2*PI;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)), mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>clamp(x)**2*(3-2*clamp(x)), arch=x=>x>0&&x<1?sin(PI*x):0;
const rnd=(a,b)=>a+(b-a)*random(), pick=a=>a[floor(random()*a.length)];
let W,H,U,tall,dpr,time=0,dt=0,quiet=false,rest=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function at(x,y,r=0,s=1,sy=s) { c.save(); c.translate(x,y); if(r)c.rotate(r); if(s!==1||sy!==1)c.scale(s,sy) }
function end(){c.restore()}
function stops(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function linear(x,y,u,v,...colors){return stops(c.createLinearGradient(x,y,u,v),colors)}
function grad(y,v,...colors){return linear(0,y,0,v,...colors)}
function ball(x,y,r,...colors){return stops(c.createRadialGradient(x,y,0,x,y,r),colors)}
function oval(x,y,w,h,fill,r=0,line=null,l=1){
  c.beginPath();c.ellipse(x,y,max(.01,w),max(.01,h),r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=l;c.strokeStyle=line;c.stroke()}
}
function halo(x,y,w,h,color){at(x,y,0,w,h);oval(0,0,1,1,ball(0,0,1,color,color.slice(0,7)+'00'));end()}
const paths=new Map();
function shape(path,fill,line,l=1){
  let p=path;
  if(typeof p==='string'){
    if(!paths.has(p))paths.set(p,new Path2D(p));
    p=paths.get(p);
  }
  if(fill){c.fillStyle=fill;c.fill(p,'evenodd')}
  if(line){c.strokeStyle=line;c.lineWidth=l;c.stroke(p)}
  return p;
}
function stroke(path,line,l){shape(path,null,line,l)}
function curve(x,y,u,v,a,b,line,width){
  c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(u,v,a,b); c.lineWidth=width; c.strokeStyle=line; c.stroke();
}
function star(x,y,r,color,rot=0){
  at(x,y,rot,r);
  shape('M0 -1.35 Q.11 -.1 .94 0 Q.1 .12 0 1.35 Q-.12 .1 -.94 0 Q-.13 -.1 0 -1.35',color);
  end();
}
const pollen=['#ffdd55','#ff8061','#ffbad3','#fff7cc','#70f4de'];
function flower(x,y,s,r=0,color='#ff7053'){
  at(x,y,r,s);
  const petal=grad(-15,0,'#fff6b8',color,'#e84a34');
  for(let i=0;i<5;i++){
    oval(0,-8,6.6,8.5,petal,0,'#bf522e75',.8);
    oval(-2,-12,1,2.4,'#fff8c299',.35);
    c.rotate(TAU/5)
  }
  oval(0,0,6,6,ball(-2,-3,8,'#ffffac','#ffcb21','#eb762b'),'0','#a85227aa',.8);
  end()
}
function leaf(x,y,s,r=0){
  at(x,y,r,s);
  shape('M0 0 Q-2 -26 33 -20 Q29 4 0 0',linear(0,-20,5,0,'#e0f64f','#7bcc3a','#199860'),'#256549',2);
  stroke('M0 0Q10 -12 23 -15','#348741',2); end()
}
function print(x,y,s,r,col){
  at(x,y,r,s);
  shape('M-12 5Q-11 0 -6 -3Q0 -7 6 -3Q13 1 12 7C11 15 -13 15 -12 5Z',col);
  for(let i=-1;i<=1;i++)oval(11*i,-12+5*abs(i),4.2,6.8,col,i*.51);
  end();
}
// Hand-lettered sign. Each letter can jump independently.
const letters = {
  D:'M4 6 Q5 1 23 1 C54 -1 68 13 68 40 Q68 82 12 79 Q4 79 4 73Z M29 24 L29 56 Q43 55 43 40 Q43 23 29 24Z',
  I:'M5 8 Q5 2 11 2 L27 1 Q34 1 33 9 L32 72 Q32 79 25 79 L10 79 Q3 79 4 72Z',
  N:'M4 9 Q4 2 11 2 L21 1 Q27 1 30 7 L45 37 L43 7 Q43 1 50 1 L62 1 Q68 1 68 7 L67 72 Q67 79 60 79 L49 79 Q43 79 40 73 L25 43 L27 72 Q27 79 21 79 L10 79 Q4 79 4 73Z',
  O:'M2 41 C2 12 15 0 37 0 C60 0 72 16 72 40 C72 68 58 80 37 80 C14 80 2 66 2 41Z M28 40 C28 64 46 64 46 40 C46 15 28 15 28 40Z',
  E:'M4 9 Q4 2 10 2 L55 1 Q61 0 61 6 L60 17 Q60 22 54 22 L29 22 L29 31 L48 30 Q53 30 53 35 L53 44 Q53 49 48 49 L29 49 L29 58 L55 57 Q61 57 61 63 L61 73 Q61 79 55 79 L10 79 Q4 79 4 72Z',
  C:'M63 14 L56 26 Q54 30 48 27 C23 11 20 68 48 54 Q54 50 57 55 L63 66 Q65 72 57 76 C31 89 2 74 2 41 C2 5 31 -8 57 4 Q67 8 63 14Z',
  H:'M4 7 Q4 1 10 1 H23 Q29 1 29 7 L29 29 H43 V7 Q43 1 49 1 H63 Q69 1 69 7 L68 73 Q68 79 62 79 H49 Q43 79 43 73 V50 H29 L29 73 Q29 79 23 79 H10 Q4 79 4 73Z'
};
let logo={x:0,y:0,s:1}, chime=-10;
function sign(){
  const {x,y,s}=logo; at(x,y,0,s);
  const gold=grad(2,80,'#ffffb1','#ffd453','#ff9921'), mint=grad(0,80,'#edffb1','#91efab','#37cdac');
  const word='DINOECHO', widths=[69,37,71,74,63,66,72,74];
  for(let pass=0;pass<4;pass++){
    let left=-282;
    for(let i=0;i<8;i++){
      const n=widths[i],mid=left+n/2,k=mid/270;
      const wave=arch((time-chime-i*.07)/.48);
      at(mid,12*k*k-14-wave*25,k*.125+[-.08,.04,-.05,.05,-.05,.04,.01,.095][i] +wave*.12);
      c.translate(-n/2,-40);
      const path=letters[word[i]];
      if(pass===0){c.translate(0,7);shape(path,'#114845','#114845',15)}
      if(pass===1)shape(path,'#23675b','#215a51',14);
      if(pass===2){c.translate(0,4);shape(path,i<4?'#b8571d':'#127872')}
      if(pass===3){
        const p=shape(path,i<4?gold:mint,'#fffcca',2.4);
        c.clip(p,'evenodd');
        oval(14,9,7,3,'#ffffece0',-.23);
        oval(24,7,1.8,1.7,'#ffffdf');
        oval(10,65,4.7,4.3,'#a6481926');
        oval(17,70,2,2,'#a6481926');
      }
      end();left+=n+(i===3?26:2);
    }
  }
  leaf(-34,-55,1.07,-.44);leaf(-40,-56,.76,-1.7);flower(10,-11,.82,time*.15,'#ff8366');
  end()
}
