/* Painted scenery. All distances in the pond use a 1200-unit drawing surface. */
const $ = id => document.getElementById(id);
const TAU = Math.PI*2, {sin,cos,abs,sqrt,pow,floor,round,min,max,exp,PI} = Math;
const clamp = (x,a=0,b=1) => max(a,min(b,x));
let c, W=1200, H=700, water=210, narrow=false, small=false, density=1;
function randomSource(seed) {
  return () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
let rand=randomSource(213);
const range=(low,high)=> low+(high-low)*rand(), choice=a=>a[floor(rand()*a.length)];
const ink='#102337', cream='#fff4c4';
function place(x=0,y=0,sx=1,sy=sx,angle=0) {
  c.save(); c.translate(x,y); if(angle)c.rotate(angle); c.scale(sx,sy);
}
function pop(){c.restore()}
function finish(f,s,w) {
  if(f){c.fillStyle=f;c.fill()}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
}
function rect(x,y,w,h,f,r=0,s=null,l=2){
  if (!r){c.fillStyle=f;c.fillRect(x,y,w,h);return}
  c.beginPath();c.roundRect(x,y,w,h,r); finish(f,s,l)
}
function oval(x,y,rx,ry,f,s=null,w=2,a=0){
  c.beginPath(); c.ellipse(x,y,rx,ry,a,0,TAU); finish(f,s,w)
}
function dot(x,y,r,f,s=null,w=2){oval(x,y,r,r,f,s,w)}
const pathCache=new Map();
function path(d,f=null,s=null,w=2){
  let p=pathCache.get(d);
  if(!p) {p=new Path2D(d); if(pathCache.size<900)pathCache.set(d,p)}
  if(f){c.fillStyle=f;c.fill(p)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
  return p;
}
function line(x1,y1,x2,y2,s,w=2){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);finish(null,s,w)
}
function grad(y,ey,...colours){
  let g=c.createLinearGradient(0,y,0,ey);
  colours.forEach((v,i)=>Array.isArray(v)?g.addColorStop(v[0],v[1]):g.addColorStop(i/(colours.length-1),v));
  return g;
}
function halo(x,y,r,col,alpha=1,sy=1) {
  place(x,y,1,sy); c.globalAlpha*=alpha;
  let g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,col);g.addColorStop(1,col+'00');rect(-r,-r,r*2,r*2,g);pop()
}
function glint(x,y,r,col='#fff8c4',wide=0.76,rot=0) {
  place(x,y,r*wide,r,rot);
  path('M0 -1 Q.1 -.15 1 0 Q.13 .08 0 1 Q-.12 .13 -1 0 Q-.12 -.1 0 -1',col);pop()
}
function note(x,y,z,col,angle=0,doubled=false){
  place(x,y,z,z,angle);
  if(doubled){
    path('M-8 5 L-8 -9 L8 -13 L8 2 M-8 -6 L8 -10',null,col,3.8);
    oval(-11.5,5,5.7,4.1,col,null,0,-.4);oval(4.5,2,5.7,4.1,col,null,0,-.4);
  }else{
    path('M1 6 L1 -12 C4 -7 12 -9 9 -2 Q7 -5 1 -5',col,col,3.4);
    oval(-3.3,6.4,6.6,4.8,col,null,0,-.42)
  }pop()
}
function mountain(x,y,z,col){
  place(x,y,z,z);
  c.beginPath(); c.moveTo(-2,2);
  for(const a of [-1,1]){
    let side=a<0?[.8,.58,.36,.15]:[.15,.36,.58,.8];
    if(a>0)c.lineTo(0,-100);
    side.forEach((n)=>{
      if(a<0){c.lineTo(a*(n*22+range(-1,4)),n*100-89);c.lineTo(a*(n*10),n*100-116)}
      else {c.lineTo(a*(n*10),n*100-116);c.lineTo(a*(n*22+range(-1,4)),n*100-89)}
    })
  }
  c.lineTo(2,2);finish(col);pop()
}
function farShore(i,clr) {
  let ridge=x=>water-36+i*16-(12+9*i)*pow(abs(x-W*.6)/(W*.55),1.6)+
      sin(x*.007+i*2)*(19-5*i)+sin(x*.016+i*5)*(7-2*i);
  c.beginPath();c.moveTo(-2,water+5)
  for(let x=-2;x<=W+4;x+=2)c.lineTo(x,ridge(x)+range(-.65,.65))
  c.lineTo(W+3,water+5); finish(clr);
  if(i===0)return;
  for(let x=-8;x<W+12;x+=range(3,10)){
    let height=(i===1?.32:.44)*(.28+pow(abs(x-W*.62)/(W*.54),1.6)+.13*sin(x*.057));
    if(i===2 && abs(x-W*.6)<110)height*=.45;
    mountain(x,ridge(x)+2,height*range(.28,1.55),clr)
  }
}
function cloud(x,y,z,clr){
  place(x,y,z,z);path('M-98 5 Q-72 0 -56 0 Q-44 -9 -27 -7 Q-11 -24 12 -12 Q35 -14 48 -2 Q55 -4 73 1 L106 4 Q67 9 -31 7Z',clr);
  oval(57,12,23,1.1,clr);oval(-57,10,18,.9,clr);pop()
}
function leaf(x,y,angle,z,clr,vein){
  place(x,y,z,z,angle);
  path('M0 0 C-9 -5 -18 -31 0 -57 C5 -43 25 -17 0 0',clr);
  if(vein)path('M0 -2 Q2 -19 0 -41',null,vein,1.8);
  pop()
}
function reed(x,y,h,dx,w,clr,bud,lit) {
  c.beginPath();c.moveTo(x-w/2,y);
  c.quadraticCurveTo(x+dx*.17-w*.6,y-h*.68,x+dx,y-h);
  c.quadraticCurveTo(x+dx*.47+w*.4,y-h*.56,x+w/2,y);
  finish(clr,clr,1)
  if(bud){
    place(x+dx,y-h,1,1,Math.atan2(dx*.74,h*.42));
    let r=w*.88,l=r*5.5;
    rect(-1.5,-l-6,3,l+12,clr,1.4);
    rect(-r,-l,r*2,l,bud,r);
    if(lit)rect(-r*.57,-l+3,r*.48,l*.55,lit,r*.23);
    pop()
  }
}
function tuft(x,y,h,w,col,num=14) {
  for(let j=0;j<num;j++)reed(x+range(-.43,.43)*w,y,h*range(.32,1.04),range(-.6,.6)*w,range(1.7,6),choice(col));
}
function waterlily(x,y,z,shade=0){
  place(x,y,z,z);
  const a=shade?['#ec7053','#ffa85b','#ffe39c']:['#bf4181','#ff7ba0','#ffc0b5'];
  halo(0,-5,40,a[1],.21);
  oval(0,0,28,5,'#082e432f');
  for(let i of [0,-1,1,-2,2,-3,3]){
    place(0,0,1,1,i*.408)
    path('M0 0 C-11 -4 -9 -16 0 -24 C8 -16 10 -5 0 0',grad(0,-23,a[0],a[1],a[2]));pop();
  }
  oval(0,-7,7,3,'#ffec82');
  path('M0 1 Q-16 0 -21 -7 Q-4 -9 0 1 Q6 -10 23 -7 Q13 3 0 1',a[1]);pop()
}
function littlePad(x,y,w,pal,flower=0){
  let [base,high,shade]=pal;
  place(x,y,w,(rand()>.5?1:-1)*w,range(-.16,.16));
  if(flower){} // the flower is painted upright below
  oval(0,0,1,.34,shade);
  path('M.83 .22 C.34 .41 -.91 .37 -1 0 C-.94 -.4 .9 -.52 1 .01 L.25 .02Z',base);
  path('M-.88 -.06 Q-.61 -.27 .03 -.295',null,high,.045);
  pop();
  if(flower)waterlily(x,y-1,w/43,flower-1)
}
const padFar=['#368e88','#72c099','#0e5969'],padMid=['#29876f','#6bba76','#064451'], padClose=['#136559','#48a86a','#073444'];
let staticStars=[], bugs=[], shimmer=[], moonX, moonY;
function scenery(){
  rand=randomSource(946);
  staticStars=[];bugs=[];shimmer=[];
  moonX=W*(narrow?.697:.615);moonY=water*(narrow?.524:.41);
  const r=narrow?45:49;
  rect(0,0,W,water+12,grad(0,water+2,'#192550',[.28,'#393c87'],[.56,'#8461a5'],[.78,'#e5859d'],'#ffc181'));
  halo(moonX,moonY,r*5,'#ffc794',.4,.74);
  for(let j=0;j<125;j++){
    let x=range(3,W-3),y=range(4,water*.76);
    if((x-moonX)**2+(y-moonY)**2<(r+5)**2)continue;
    if(j%9===1)staticStars.push([x,y,range(2,6),range(0,6)]);
    else dot(x,y,range(.45,1.85),choice(['#ffd9a3','#fff6c09c','#b6c1ff7f','#fffad5d4']));
  }
  for(let j=3;j>0;j--)dot(moonX,moonY,r*(1+j*.29),'#ffdf9610');
  halo(moonX,moonY,r*1.7,'#fff8b6',.63);
  dot(moonX,moonY,r,grad(moonY-r,moonY+r,'#fffddd','#fff3b1','#ffd485'));
  for(let [x,y,a] of [[-.31,.19,.16],[-.61,-.22,.08],[.48,-.4,.14],[.31,-.58,.04],[.48,.46,.085],[-.13,.53,.06],[-.52,.1,.049]])
    dot(moonX+x*r,moonY+y*r,r*a,'#f9b97948');
  cloud(W*.528,water*.53,.69,'#ffe0ae80');cloud(W*.77,water*.45,.68,'#ffccc365');
  cloud(W*.363,water*.638,.91,'#ffc6ac70');cloud(W*.93,water*.61,1.08,'#ffac9980');
  cloud(W*.106,water*.56,.90,'#e98cb571');cloud(W*.699,water*.726,.65,'#ffeeac6b');
  farShore(0,'#80588e');farShore(1,'#474478');farShore(2,'#1b3859');
  rect(0,water,W,H-water,grad(water,H,'#f5a68e',[.025,'#9886ad'],[.108,'#3f7ca1'],[.29,'#1b6883'],[.55,'#135368'],[.84,'#09394b'],'#062836'));
  halo(moonX,water+50,240,'#ffc391',.43,.87);
  for(let i=0;i<270;i++){
    let y=water+pow(rand(),1.42)*(H-water), depth=(y-water)/(H-water);
    oval(range(0,W),y,range(7,78)*(1+depth*.45),range(.4,2.4),choice(['#c1f3fe17','#197a881e','#021c451a','#a4ffc712','#49276912']));
  }
  for(let i=0;i<70;i++){
    let d=pow(rand(),1.6),hw=range(5,36)*(1.08-d*.42);
    let x=moonX+sin(i*101)*rand()*(40+d*159),y=water+3+d*340;
    if(i%3==0)shimmer.push([x,y,hw,d,rand()*TAU]);
    else{c.globalAlpha=.76*(1-d);oval(x,y,hw,range(.54,2.3),'#ffdb98');c.globalAlpha=1}
  }
  for(const side of [0,1]){
    place(side?W:0,water,side?-1:1,1);
    let w=W*(side?.313:.427);
    for(let i=0;i<2;i++){
      let color=i?'#0c3948':'#135363';
      oval(w*.27,5+i*14,w*.78,11+i*5,color);
      for(let j=0;j<58;j++){
        let x=range(-7,w),h=(1-x/w)*(i?55:82)+10;
        oval(x,10+i*8,range(8,28),range(5,h*.62),color);
        if(j%3==0)tuft(x,9+i*9,h,42,[color],9);
      }
      w*=.74;
    }
    for(let i=0;i<14;i++){
      let x=rand()*w;
      oval(x,range(29,55),range(8,70),range(.8,2.1),'#193f5f75')
    }
    tuft(48,85,128,124,['#092e43','#115262','#0c464d'],30)
    for(let j=0;j<11;j++)reed(range(-9,69),80,range(62,140),range(8,63),range(4,7),'#163850','#472e4b','#b46159');
    oval(32,85,99,16,'#10394a')
    for(let j=0;j<16;j++)leaf(range(-15,69),85,range(-1,1.42),range(.48,1.65),choice(['#145a58','#08706a','#0d3d51']),'#3385678a')
    pop()
  }
  for(let i=0;i<75;i++){
    let y=range(water+17,H),d=(y-water)/(H-water);
    let x=rand()*W;
    if(d>.15 && x>80 && x<W-79 && rand()>.18)continue;
    littlePad(x,y,range(8,34)*(.71+d),d>.61?padClose:d>.26?padMid:padFar);
  }
  for(let i=0;i<65;i++) {
    let x=rand()*W,y=range(water+15,H);
    if(rand()>.24)oval(x,y,range(2.5,8),range(.7,1.9),choice(['#81bfa676','#a1bdf875','#93e1cb62']));
    else oval(x,y,range(2,5),1.8,'#ff9b83ca',null,0,rand()*PI);
  }
  for(const side of [0,1]){
    place(side?W:0,0,side?-1:1,1);
    let y=H-(narrow?439:315)+(side?21:0);
    littlePad(77,y+4,38,padMid,side?2:1);littlePad(27,y-6,19,padMid);littlePad(118,y+15,16,padMid);
    littlePad(60,water+109,29,padMid,side?1:2);
    littlePad(side?139:125,water+77,23,padFar);
    littlePad(164,H-41,44,padClose,side?1:2);
    littlePad(217,H-25,24,padClose)
    pop()
  }
  // Fireflies favor the shadows on the banks.
  for(let j=0;j<49;j++){
    let x=rand()*W,y=range(water-70,H-25);
    if(j%3===0){x=rand()*165; if(j%2)x=W-x}
    bugs.push([x,y,rand()*TAU,range(.55,1.85),range(.32,.91)])
  }
}
function foreground(){
  rand=randomSource(94);
  for(const side of [0,1]){
    place(side?W:0,H, (narrow?.71:1)*(side?-1:1),narrow?.75:1)
    for(let j=0;j<25;j++)reed(range(-6,52),12,range(70,220),range(-32,48),range(3,12),choice(['#0b4144','#175e54','#0d4947']));
    for(const [x,h,d] of [[20,220,10],[14,145,35],[0,238,-18],[61,59,25]]){
      reed(x,9,h*(side?.92:1),d,10,'#092937','#8f4a44','#f49659')
    }
    for(let j=0;j<20;j++){
      let x=range(-16,128);
      leaf(x,7,range(-.91,1.59),range(.76,2.41)-x/120,choice(['#107160','#105553','#073743']),'#39a7798c');
    }
    for(let j=0;j<9;j++)leaf(range(-2,63),24,range(-.2,1.68),range(1.6,2.7),'#072937','#124551')
    for(let j=0;j<6;j++){
      let x=range(35,128);
      dot(x,-range(11,50),range(2.5,4.8),'#f8a371')
    }
    pop()
  }
  rect(0,H-52,W,52,grad(H-52,H,'#061f3000','#061f30a6'));
}
function ambient(t){
  for(const [x,y,r,p] of staticStars){
    c.globalAlpha=.72+.27*sin(t*1.77+p);glint(x,y,r,cream,.74,p*.03)
  }
  for(const [x,y,w,d,k] of shimmer){
    c.globalAlpha=(.57+.4*sin(t*1.4+k))*(1-d);
    oval(x+sin(t+k)*4,y,w*(.8+.2*sin(t*.99+k)),1.6,'#ffe5a7')
  }
  for(const [x,y,p,r,v] of bugs){
    let xx=x+14*sin(t*v+p),yy=y+13*cos(t*v*.85+p*2)+sin(t*1.1+p)*5;
    c.globalAlpha=.46+.44*sin(1.73*t+p*3);
    halo(xx,yy,r*10,'#f3ed55',.42);dot(xx,yy,r,'#fff88e');
  }
  c.globalAlpha=1;
}
/* Hand-lettered sign, cut from seven shapes. */
const logoLetters=[
[2,5,-.095,'M2 68 L1 13 Q1 3 11 2 L30 1 C68 -2 65 50 32 51 L24 51 L24 69 Q24 77 13 77 Q2 77 2 68Z M23 19 L23 33 Q37 34 37 25 Q37 16 23 19Z'],
[62,0,.064,'M0 39 C0 -11 64 -17 65 37 C66 87 -1 95 0 39Z M23 39 C23 64 43 62 42 37 C42 13 23 14 23 39Z'],
[132,2,-.04,'M1 68 L1 12 Q1 1 11 1 L15 1 Q23 0 27 9 L43 39 L42 10 Q42 0 53 0 Q64 -1 64 9 L64 65 Q64 77 54 77 L50 77 Q42 78 38 70 L22 40 L23 68 Q23 77 12 77 Q1 77 1 68Z'],
[202,-1,.064,'M1 66 L1 12 Q1 1 11 1 L24 0 C75 -3 77 78 26 77 L11 77 Q1 77 1 66Z M24 20 L24 57 C45 56 44 19 24 20Z'],
[285,2,-.033,'M3 48 Q13 42 19 51 C25 62 34 58 34 44 L34 21 L24 21 Q15 21 15 11 Q15 1 24 1 L49 1 Q58 1 58 11 L58 46 C58 87 11 86 1 60 Q-2 52 3 48Z'],
[347,-2,.052,'M0 65 L18 10 Q21 1 31 1 L38 1 Q48 1 51 10 L69 64 Q72 74 61 77 Q50 80 46 69 L44 62 L24 62 L22 70 Q19 80 8 77 Q-3 74 0 65Z M28 46 L40 46 L34 23Z'],
[422,2,.099,'M0 65 L5 11 Q6 0 18 1 Q29 0 32 9 L42 34 L53 8 Q57 0 68 1 Q79 2 79 12 L84 67 Q84 77 73 77 Q62 78 61 68 L60 42 L52 61 Q48 69 42 69 Q35 69 31 62 L24 43 L22 68 Q21 78 10 77 Q-2 76 0 65Z']
];
function signature(){
  place(narrow?38:52,narrow?62:58,narrow?.71:.839,narrow?.77:.87,-.055);
  for(const [dy,col,str,w] of [[8,'#17224a','#17224a',12],[5,'#ffb46a','#ffb46a',3],[0,'#fff3c1','#fff3c1',1.7]]){
    for(const [x,y,a,d] of logoLetters){
      place(x+31,y+38+dy,1,1,a);
      c.translate(-31,-38);
      const p=path(d);
      c.strokeStyle=str;c.lineWidth=w;c.stroke(p);
      c.fillStyle=col;c.fill(p,'evenodd');pop()
    }
  }
  glint(264,2,12,'#ffd663');glint(-15,49,9,'#ffde6f');
  note(537,18,1.56,'#ffcd5c',.19,true);
  note(563,62,1.05,'#ff987c',.22);
  glint(475,-14,9,'#fff1c1');
  pop()
}
function paper(surface) {
  let a=surface.getContext('2d'), data=a.createImageData(surface.width,surface.height), px=data.data;
  let noise=randomSource(934);
  for(let i=0;i<px.length;i+=4){
    let n=noise()<.5?0:255;
    px[i]=px[i+1]=px[i+2]=n;px[i+3]=floor(noise()*16)
  }
  a.putImageData(data,0,0)
}
