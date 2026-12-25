'use strict';
// Sometimes a distant ray comes very close to the glass. Its shadow moves
// over the sand even before it banks and comes into view.
const ray={x:0,y:0,s:0,born:0,turn:-20,direction:1,peeks:0};
const clam={u:.5,born:-20,pop:-20,n:0};
function resetVisitors(){
 Object.assign(ray,{born:T+11,turn:-20,s:0,direction:1,peeks:0});
 Object.assign(clam,{born:-20,pop:-20,n:0})
}
function rayScene(){
 if(quiet){ray.s=0;return}
 const age=T-ray.born,p=age/15;
 if(age>35){ray.born=T;ray.direction*=-1;ray.peeks=0}
 if(p<0||p>=1){ray.s=0;return}
 const x=ray.x=mix(-160*U,W+160*U,ray.direction===1?p:1-p);
 const peek=sin(PI*clamp((T-ray.turn)/4.3));
 const bank=ease((p-.27)/.19)*(1-ease((p-.53)/.22));
 const s=ray.s=U*(.7+bank*.18+peek*.56);
 const y=ray.y=H*(tall?.128:.171)+sin(p*9)*19*U+peek*H*.088;
 const wave=sin(clock*2.7)*.23+peek*.29;
 // A long soft ellipse, broken by the moving ripples in the water.
 fade(.52,()=>shadow(x-82*U,H*.911,s*215,U*34));
 fade(.19+.12*bank+.65*peek,()=>{
  pose(x,y,s*ray.direction,-.08+.07*cos(clock),()=>{
   bend(-29,0,-94,-5,-127,18*sin(clock*3),-169,6,'#12558b',3);
   pose(-12,-14,1,wave,()=>{
    line('M-28 7Q-32 -22 -74 -48Q-55 -55 0 -29L58 0Z','#145591')
   });
   line('M-63 2C-31 -26 18 -37 59 -17Q68 -17 78 -26Q83 -16 65 -9Q81 -8 91 -14Q82 4 57 3Q6 35 -63 2',
    wash(-24,43,'#094777','#255b98','#8beaeb'));
   pose(-8,8,1,-wave,()=>{
    line('M-40 -9Q-41 20 -97 39Q-45 54 50 -11',wash(-8,51,'#13507f','#184781','#4c8eb7'))
   });
   for(let i=0;i<8;i++)dot(-39+i*9,-3-15*sin(PI*i/9),i%3+1.6,'#b8f5fe9b');
   eye(45,-10,8,ray.direction,1,T-ray.turn<.33?1:0);
   mouth(57,-3,.51,peek>.2);
   if(peek>.1)letter(6,-26,.65,-.13,ray.peeks%4)
  },s)
 })
}
function summonRay(x){
 if(!ray.s||abs(x-ray.x)>max(74,118*U)){
  ray.direction=x<W/2?1:-1;
  const p=clamp((x+160*U)/(W+320*U),.12,.88);
  ray.born=T-15*(ray.direction===1?p:1-p)
 }
 ray.turn=T;ray.peeks++;
 audio.pluck(2,x,.9);audio.pop(x,5,.45);
 say(['A shadow with a smile.','Uśmiechnięty cień.'])
}
function onRay(x,y){
 return ray.s&&abs(x-ray.x)<99*ray.s&&abs(y-ray.y)<54*ray.s
}
// A little scallop in the sand. Tap its pearl and listen for the echo.
function shellPoint(){
 const s=max(.61,U);
 return {x:clam.u*W,y:H*.906-9*s,s}
}
function shellScene(){
 const age=T-clam.born,after=T-clam.pop;
 if(age>=7||quiet)return;
 const {x,y,s}=shellPoint();
 const scale=ease(age/.31)*(1-ease((age-5.8)/1.2));
 const up=ease((age-.19)/.32)*(1-ease((age-5.4)/.53));
 const hop=after<1.37?abs(sin(after*PI*2.23))*75*(1-after/1.37):0;
 shadow(x,y+9*s,54*s*scale,9*s);
 if(scale===0)return;
 pose(x,y,s*scale,0,()=>{
  pose(0,0,1,0,()=>{
   for(let i=-3;i<=3;i++)pose(0,0,1,i*.38,()=>{
    oval(0,-18,8.5,23,wash(-41,40,'#fff6c1','#ff989b','#a34279'),'#b45478',1.55)
   });
   oval(0,-4,30,9,'#752d64')
  },.13+.87*up);
  pose(0,-6-12*up-hop,1+.2*wob(after),0,()=>{
   halo(0,0,38,'#fff7b5d4');
   dot(0,0,17,ball(-7,-8,24,'#ffffff','#fff6cb','#f2caef','#8abadf'),cream,1.3);
   for(const k of [-1,1])eye(k*6,-1,3.8,0,-.8,hop>9||age<.59?1:0);
   mouth(0,5,.44,hop>5)
  });
  line('M-35 -4Q0 1 35 -4Q6 24 -35 -4',wash(-6,18,'#fffad3','#f69b95','#e85e7a'),'#b4515b',2)
 })
}
function dig(x){
 if(T-clam.born<5.4&&abs(x-clam.u*W)<max(30,53*U)){
  clam.pop=T;clam.n++;
  audio.pluck(8+clam.n%4,x);audio.pluck(5+clam.n%4,x,.37,.31);
  const p=shellPoint();burst(p.x,p.y-21*p.s,8,clam.n%4);
  if(clam.n%3===0)passHat(p,'turtle','crown',post.pic)
 }else{
  clam.born=T;clam.pop=-20;clam.u=clamp(x/W,.13,.87);clam.n=0;
  audio.pop(x,4);audio.pluck(9,x,.62,.34);
  say(['Peek-a-pearl!','A kuku, perełko!'])
 }
}
