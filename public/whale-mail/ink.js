// Drawing vocabulary. Each puppet is drawn about its own pivot in local units.
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('reef'), g = canvas.getContext('2d');
const {PI, sin, cos, pow, exp, hypot, sqrt, abs, sign, min, max, floor, round, random} = Math;
const tau=2*PI, mix=(a,b,u)=>a+(b-a)*u, clamp=(a,b=0,c=1)=>max(b,min(c,a));
const ease=u=>clamp(u)**2*(3-2*clamp(u)), rand=(a,b)=>mix(a,b,random());
const wob=(t,speed=14)=>t<0?0:sin(t*speed)*exp(-t*3.4);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W,H,U,K,base,tall,T=0,clock=0,dusk=0;
function pose(x,y,s,r,fn,sy=s){
 g.save();g.translate(x,y);if(r)g.rotate(r);g.scale(s,sy);fn();g.restore();
}
function fade(a,fn){if(a<=.001)return;const before=g.globalAlpha;g.globalAlpha*=clamp(a);fn();g.globalAlpha=before}
function gradient(gr,cc){cc.forEach((v,i)=>gr.addColorStop(i/(cc.length-1),v));return gr}
const wash=(y,h,...cc)=>gradient(g.createLinearGradient(0,y,0,y+h),cc);
const ball=(x,y,r,...cc)=>gradient(g.createRadialGradient(x,y,0,x,y,r),cc);
function fill(f,s,w,p){
 if(f){g.fillStyle=f;p?g.fill(p):g.fill()}
 if(s){g.strokeStyle=s;g.lineWidth=w;p?g.stroke(p):g.stroke()}
}
const paths=new Map();
function line(d,f,s,w=2){
 if(!paths.has(d)) paths.set(d,new Path2D(d));
 fill(f,s,w,paths.get(d));
}
function oval(x,y,a,b,f,s,w=1,r=0){
 g.beginPath();g.ellipse(x,y,max(.01,a),max(.01,b),r,0,tau);fill(f,s,w)
}
function dot(x,y,a,f,s,w){oval(x,y,a,a,f,s,w)}
function bend(x,y,a,b,c,d,e,h,s,w=2){
 g.beginPath();g.moveTo(x,y);g.bezierCurveTo(a,b,c,d,e,h);fill(null,s,w)
}
function arc(x,y,r,a,b,s,w){g.beginPath();g.arc(x,y,r,a,b);fill(null,s,w)}
function halo(x,y,r,c){dot(x,y,r,ball(x,y,r,c,c.slice(0,7)+'00'))}
function shadow(x,y,a,b){pose(x,y,a,0,()=>dot(0,0,1,ball(0,0,1,'#153f63a6','#2742665c','#13225a00')),b)}
function shine(x,y,r,c='#fffce5'){
 pose(x,y,r,0,()=>line('M0 -1.3Q.1 -.13 .94 0Q.1 .12 0 1.3Q-.12 .15 -.94 0Q-.12 -.14 0 -1.3',c))
}
const ink='#1c2447', cream='#fff8dc';
function eye(x,y,r,dx,dy,lid=0){
 pose(x,y,r,0,()=>{
  if(lid>.8){bend(-.8,0,-.55,lid>1.5?.6:-.65,.55,lid>1.5?.6:-.65,.8,0,ink,.24);return}
  oval(.04,.12,1,1.08,'#43285155');
  oval(0,0,1,1.08,wash(-1,2,'#fffada','#fffef6','#cbecf3'),ink,.085);
  let a=dx*.28,b=dy*.29;
  dot(a,b,.72,wash(-.7,1.4,'#281839','#1f2947','#276882'));
  dot(a,b-.04,.57,'#151931');dot(a-.23,b-.33,.235,'white');dot(a+.25,b+.19,.096,'#c7fcff');
 })
}
function mouth(x,y,s,open=0){
 pose(x,y,s,0,()=>{
  if(open>0) {
   line('M-9 -2 Q0 1 9 -2 C8 11 -7 11 -9 -2',ink,ink,1.4);
   line('M-5 5Q0 1 5 5Q0 10 -5 5','#ff8a85');
  } else bend(-8,-2,-5,5,5,5,8,-2,ink,2.4)
 })
}
function cheeks(x,y,w=6){for(const i of [-1,1]) oval(x*i,y,w,w*.52,'#f6576188',null,0,-.12*i)}
const stampColors=['#ed4264','#ffaf16','#7160d9','#1fa990'];
const stampPapers=['#ffe2de','#fff1ad','#e6e2ff','#c8f6df'];
function picture(i,x,y,s,r=0){
 pose(x,y,s,r,()=>{
  if(i===0){
   line('M0 13C-4 9 -19 -1 -12 -10Q-6 -16 0 -8Q6 -16 12 -10C19 -1 4 9 0 13',wash(-13,24,'#ff7381','#f33259','#c11b47'),'#c02b48',1.25);
   oval(-7,-7,3,1.6,'#ffd9b5',null,0,-.6);
  }else if(i===1){
   for(let j=0;j<8;j++) pose(0,0,1,j*PI/4,()=>oval(0,-12.7,1.65,3.8,'#ff9516'));
   dot(0,0,9,wash(-9,18,'#fff058','#ffb10f'),'#e8860c',1.3);
   for(const a of [-1,1]) dot(a*3.9,-1,1.25,'#69333e');
   mouth(0,3,.32);
  }else if(i===2){
   line('M5 -14C-8 -8 -2 6 13 3C10 17 -8 18 -13 5Q-19 -12 5 -14',wash(-12,23,'#b576fd','#6852c9','#364cae'),'#503f9a',1);
   shine(9,-7,4.6,'#ec9420');dot(2,-3,1.4,'#fcb43a');
  }else{
   for(let j=0;j<6;j++)pose(0,0,1,j*PI/3,()=>oval(0,-8,5,7,wash(-14,9,'#41e8b3','#008d82'),'#087c7f',1));
   dot(0,0,5,'#ffcb45','#fff7a1',1.3);
  }
 })
}
function stamp(i,x,y,size,rot=0){
 pose(x,y,size/44,rot,()=>{
  g.beginPath();for(let j=0;j<4;j++){g.save();g.rotate(j*PI/2);for(let n=-18;n<=18;n+=6){
   g.moveTo(n,-20);g.arc(n,-20,3.1,0,tau)
  }g.restore()}
  g.rect(-20,-20,40,40);g.fillStyle='#fffbdd';g.fill();
  g.fillStyle=stampPapers[i];g.fillRect(-18,-18,36,36);
  g.strokeStyle=stampColors[i];g.lineWidth=1;g.strokeRect(-18,-18,36,36);
  picture(i,0,0,.99);
 })
}
function letter(x,y,s,r=0,i=0,sealed=true){
 pose(x,y,s,r,()=>{
  line('M-29 -19H29Q32 -19 32 -16V18Q32 21 29 21H-29Q-32 21 -32 18V-16Q-32 -19 -29 -19',wash(-19,40,'#fffdeb','#ffe4a0'),'#a85238',1.65);
  line('M-31 19L-5 -2H6L31 19','#fff1bf','#eaac5c',1.5);
  line('M-31 -17L-3 3Q0 5 3 3L31 -17','#fffce4','#df9957',1.6);
  if(sealed) picture(i,0,2,.69);
 })
}
function soap(x,y,r,t=0,bright=false){
 pose(x,y,r/50,.09*sin(t),()=>{
  if(bright)halo(0,0,84,'#ecffad8a');
  dot(0,0,48,ball(-10,-13,62,'#ffffff28','#9ff8ff21','#6cffff35','#86d3ffe6'),wash(-50,100,'#ffffe8','#abffff','#e8b7ff','#faffff'),bright?2.45:1.55);
  arc(0,0,43,-2.61,-1.69,'#ffffffbc',3.3);arc(0,0,42,.49,1.33,'#fff5b4cb',3);
  oval(-25,-30,10.8,4.8,'#fffef2',null,0,-.64);
  dot(-35,-17,2.9,'#fff');oval(14,39,6,2.8,'#fcfff5',null,0,-.43);
  if(bright)shine(32,-33,6+sin(t*5)*2);
 },r/50*(1+.045*sin(t*4)))
}
