(function(W) {
  'use strict';
  const {ctx:c,TAU,grad,glow,begin,end,oval,dot,path,line,star,bloom,leaf,shade,colors,
    clamp,mix,spline}=W;
  const {sin,cos,min,max,abs,PI,round,sqrt,pow}=Math;
  const cache=new WeakMap(), pitch=.207;
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));

  // Paint a lit surface once per profile. Its normal depends on both the
  // slope at this height and the longitude around the wheel. The dark lower
  // curve, warm bounce from the bench and white window appear in the glaze.
  function skin(p,small,moving) {
    const scale=small?.43:moving?.46:1.55, R=Math.ceil(max(...p.r))+1, H=p.h+pitch*p.r.at(-1)+4;
    const prev=cache.get(p);
    if(prev && prev.revision===p.revision && prev.color===p.color && prev.scale===scale)return prev;
    const pix=moving&&prev?.scale===scale?prev.pix:document.createElement('canvas');
    const w=pix.width=Math.ceil(2*R*scale), h=pix.height=Math.ceil(H*scale);
    let grain=15;
    const bc=pix.getContext('2d'), data=bc.createImageData(w,h), out=data.data;
    const palette=colors[p.color], [base,light,dark,deep]=palette.map(rgb);
    const radii=[],slopes=[],count=300;
    for(let i=0;i<=count;i++) {
      const t=i/count;
      radii[i]=spline(p.r,t);
      slopes[i]=(spline(p.r,t+.018)-spline(p.r,t-.018))/(p.h*.036);
    }
    const last=p.r.at(-1);
    for(let y=0;y<h;y++) {
      const Y=H*y/h;
      const r0=radii[min(count,round(Y/p.h*count))], rim=Y>p.h?min(r0,sqrt(max(0,last*last-((Y-p.h)/pitch)**2))):r0;
      for(let x=0;x<w;x++){
        const X=(x+.5)/w*2*R-R;
        if(abs(X)>rim+3)continue;
        let r=r0,i=0;
        for(let k=0;k<2;k++){
          i=clamp(round((Y-pitch*sqrt(max(0,r*r-X*X)))/p.h*count),0,count);
          r=radii[i];
        }
        const u=clamp(X/max(r,abs(X)),-1,1), v=sqrt(1-u*u), s=slopes[i];
        const diff=(-.57*u+.54*s+.62*v)/sqrt(1+s*s);
        const t=i/count;
        const f=clamp(.17+.85*diff-.13*t+.009*sin(t*132)+.009*sin(t*76+u*.3));
        const hi=clamp((f-.62)/.38), lo=clamp(f/.64);
        const k1=clamp(1-abs(u+.55)*7), k2=clamp(1-abs(u+.76)*14);
        const pane=clamp(1-abs(u+.51)*9)*clamp(1-abs(t-.282)*15);
        const sheen=.54*k1*k1+.44*k2*k2+.34*pane;
        const lamp=sheen*clamp(1-abs(s-.49)*1.5)*clamp(1.38-t*2);
        // Faint flecks of mineral and concentric throwing marks in the clay.
        grain=(Math.imul(grain,1664525)+1013904223)>>>0;
        const fleck=small||moving?0:(grain>>>25)*.052-3.1+(grain<15000000?-17:0);
        const fresnel=pow(1-v,2)*.75+.17*clamp((u-.71)*6);
        const d=clamp((t-.856)*6)*.61+clamp(.097-t)*2.12;
        const index=(y*w+x)*4;
        for(let j=0;j<3;j++){
          const a=mix(mix(dark[j],base[j],lo),light[j],hi);
          const b=mix(a,deep[j],d);
          out[index+j]=mix(mix(b,j===0?255:j===1?204:135,fresnel),255,lamp)+fleck;
        }
        out[index+3]=255;
      }
    }
    bc.putImageData(data,0,0);
    const res={revision:p.revision,color:p.color,scale,pix,R,H};
    cache.set(p,res);
    return res;
  }
  function section(p) {
    c.beginPath(); c.moveTo(-p.r[0],-p.h);
    for(let i=0;i<p.r.length;i++)c.lineTo(-p.r[i],-p.h+i*p.h/(p.r.length-1));
    const foot=p.r.at(-1);
    c.ellipse(0,0,foot,foot*pitch,0,PI,0,true);
    for(let i=p.r.length-1;i>=0;i--)c.lineTo(p.r[i],-p.h+i*p.h/(p.r.length-1));
    c.closePath();
  }
  function pos(p,t,u) {
    const r=spline(p.r,t);
    return [r*sin(u),p.h*(t-1)+r*cos(u)*pitch];
  }
  // Two sides of a ribbon laid on the pot. The paint is stored as angular
  // samples, so it travels all the way around and survives reshaping.
  function band(p,t,size,col,fn) {
    const a=[],b=[];
    for(let i=-24;i<=24;i++) {
      const u=i*PI/48,v=fn?fn(u):t;
      a.push(...pos(p,v-size/2,u)); b.unshift(...pos(p,v+size/2,u));
    }
    line(a.concat(b),null,0,col);
  }
  // A swipe leaves its exact finger trace. Carry both ends around the
  // unpainted side until they meet, even on a very short stroke.
  const drying=new WeakMap();
  function finishStripe(stroke,time) {
    const d=stroke.points;
    let lo=0,hi=0;
    for(let i=2;i<d.length;i+=2){
      if(d[i]<d[lo])lo=i;
      if(d[i]>d[hi])hi=i;
    }
    if(d[hi]-d[lo]<TAU-.03){
      stroke.returnArc=[d[hi],d[hi+1],d[lo]+TAU,d[lo+1]];
      drying.set(stroke,time);
    }
  }
  function ribbon(p,s,turn,time) {
    const d=s.points;
    c.lineCap=c.lineJoin='round';
    const w=s.width*p.h;
    const [main,light,dark]=colors[s.color];
    let active=false;
    c.beginPath();
    function point(a,y) {
      a+=turn;
      if(cos(a)<-.025){active=false;return}
      const [x,Y]=pos(p,y,a);
      if(!active)c.moveTo(x,Y);
      c.lineTo(x+.01,Y);active=true;
    }
    for(let j=0;j<d.length;j+=2)point(d[j],d[j+1]);
    if(s.returnArc){
      const [a,u,b,v]=s.returnArc;
      const f=clamp((time-(drying.get(s)??-1))*1.6);
      const n=Math.ceil((b-a)*12);
      active=false;
      for(let j=0;j<=n;j++){
        const t=j/n;
        if(t>f*.5&&t<1-f*.5){active=false;continue}
        point(mix(a,b,t),mix(u,v,t*t*(3-2*t)));
      }
    }
    const R=max(...p.r);
    c.strokeStyle=dark+'80';c.lineWidth=w+1.5;c.stroke();
    c.strokeStyle=grad(-R,0,R,0,main,light,main,main,dark);c.lineWidth=w;c.stroke();
  }
  function decorate(p,a,small,time) {
    const bright=p.color===5?'#31548d':'#fff4cd', gold=colors[p.color][4], red=p.color===0?'#69324a':'#ed6143';
    const tile=(t,n,size,draw)=>{
      const r=spline(p.r,t);
      for(let i=0;i<n;i++) {
        const az=TAU*i/n+a, z=cos(az);
        if(z<.02)continue;
        const [x,y]=pos(p,t,az);
        const s=min(size*p.h,r*PI/n*.91);
        begin(x,y,0,s,s);c.transform(z,-sin(az)*pitch,0,1,0,0);draw(i);end();
      }
    };
    if(p.pattern!==4) {
      band(p,.885,.025,bright);
      band(p,.923,.012,gold);
      band(p,.088,.015,bright);
      if(!small)band(p,.114,.009,gold);
    }
    if(p.pattern===0) {
      tile(.751,18,.095,i=>{
        if(i%2) {
          leaf(-.05,.46,-.69,1.05,bright); leaf(.04,.61,.62,1.05,bright);
          dot(0,-.55,.18,gold);
        } else bloom(0,0,1,bright,gold,7,i*.4);
      });
      tile(.17,24,.023,()=>dot(0,0,1,gold));
    }else if(p.pattern===1){
      band(p,0,.026,bright,u=>.74+.05*cos((u-a)*11));
      tile(.743,22,.046,i=>dot(0,i%2?1.1:-1.1,1,gold));
      tile(.156,22,.031,()=>path('M-1 0L0 -1.3L1 0L0 1.3Z',bright));
    }else if(p.pattern===2) {
      band(p,.757,.177,bright);
      tile(.755,16,.077,i=>bloom(0,0,.96,i%2?red:colors[p.color][2],gold,5,i));
      tile(.18,22,.033,()=>star(0,0,1.4,bright));
    }else if(p.pattern===3){
      tile(.75,15,.082,i=>star(0,0,1,i%2?gold:bright,i*.3));
      tile(.154,20,.022,()=>dot(0,0,1,bright));
      band(p,.22,.025,gold,u=>.186+.035*sin(10*(u-a)));
    }
    for(const s of p.strokes)ribbon(p,s,a,time);
  }
  function ear(p,dir,wiggle) {
    const [base,light,dark,deep]=colors[p.color], start=spline(p.r,.26), bottom=spline(p.r,.7);
    const R=max(...p.r), reach=min(52,p.h*.21);
    begin(start*dir,-p.h*.74,wiggle*dir,dir,1);
    c.translate(-start,0);
    const curve='M'+(start-13)+' 4 C '+(R+reach*1.41)+' '+(-p.h*.19)+' '+(R+reach*1.25)+' '+(p.h*.39)+' '+(bottom-13)+' '+(p.h*.46);
    const w=min(27,p.h*.12);
    path(curve,null,deep,w+3);
    path(curve,null,grad(0,-w,0,p.h*.44,light,base,dark),w);
    begin(0,-w*.22);
    path(curve,null,grad(0,-w,0,p.h*.4,'#fffadaec',light,'#fff3d530'),w*.23);
    end();end();
  }
  function face(p,a,t,look,action,song) {
    const [x,y]=pos(p,.432,a);
    const r=spline(p.r,.432), s=min(p.h/258,r/116,1.19);
    begin(x,y,-sin(a)*.11,s,s);
    const ink='#402033',pink='#ff9577',blink=sin(t*2.65+p.h)>.984;
    for(let dir of [-1,1]) {
      begin(47*dir,0,0,dir,1);
      oval(14,18,19,10,pink);
      oval(8,15,7,2.4,'#ffdbab',null,0,-.15);
      if(blink||action==='giggle'||p.face===1||song>.55) {
        path('M-13 3 Q0 -16 13 3',null,ink,6);
      }else if(p.face===2){
        path('M-12 -2 Q0 11 12 -2L17 -6',null,ink,5);
      }else{
        begin(look.x*dir*4,look.y*4);
        oval(0,0,12,16,ink);
        dot(-dir*3,-6,4.7,'#fff9d6');dot(dir*4,5,2.2,'#d99e9a');
        end();
        if(p.face===3)path('M6 -9l7 -6 M10 -4l8 -3',null,ink,3.8);
      }
      if(p.face!==2)path('M-8 -25Q-1 -30 6 -27',null,'#472233aa',3.3);
      if(p.face===3)oval(0,0,23,23,null,'#7c3a2f',5);
      end();
    }
    if(p.face===3)path('M-24 -2Q0 -11 24 -2',null,'#7c3a2f',5);
    if(action==='ooh'||song>.05||p.face===2) {
      oval(0,14,9+song*7,8+14*song,ink);
      oval(0,18+song*10,5+song*4,3+song*2,'#ff9880');
    }else if(p.face===1||action==='giggle'){
      path('M-21 7 Q0 13 21 7 C19 40 -18 40 -21 7',ink);
      oval(0,23,10,5,'#ff8864');
    }else path('M-16 9C-11 24 11 24 16 9',null,ink,6);
    end();
  }
  function drawPot(p,x,y,k,opt={}) {
    const {small=false,turn=0,time=0,wiggle=0,action='',song=0,moving=false,
      tilt=0,squash=0,look={x:0,y:0}}=opt;
    const [base,light,dark,deep,accent]=colors[p.color], foot=p.r.at(-1), rim=p.r[0], h=p.h;
    const toes=p.feet?min(26,h*.106):0;
    begin(x,y,tilt,k*(1+squash),k*(1-squash));
    if(p.feet)for(const dir of [-1,1]){
      const len=min(foot*.41,34);
      begin(foot*.59*dir,-toes*.45-abs(wiggle)*9,dir*(.12+wiggle*.78),dir,1);
      const shoe=p.feet===1?colors[1]:colors[0];
      oval(0,-6,len*.78,toes,shoe[2]);
      oval(6,0,len,toes*.72,grad(0,-toes*.9,0,toes*.7,shoe[1],shoe[0],shoe[2]),shoe[3],1);
      oval(15,-toes*.28,len*.28,2.3,'#fff2c3');
      end();
    }
    c.translate(0,-foot*pitch-toes);
    if(p.ears)ear(p,1,wiggle*.23);
    if(p.ears===2)ear(p,-1,wiggle*.23);
    if(p.ears===1) {
      begin(-rim,-h,0,min(1,h/212));
      path('M12 0Q-25 2 -53 -10Q-36 29 24 58',grad(0,-10,0,55,light,base,dark),dark,2);
      path('M-52 -9Q-25 -16 6 -4Q-23 5 -52 -9',deep,light,4);end();
    }
    oval(0,0,foot*.98,foot*pitch+3,deep);
    const {pix,R,H}=skin(p,small,moving);
    begin(); section(p); c.clip();
    c.fillStyle=dark;c.fillRect(-R,-h,2*R,H);
    c.drawImage(pix,-R,-h,R*2,H);
    decorate(p,turn,small,time);
    if(!small) {
      c.fillStyle=grad(-R,0,R,0,'#ffefa73a','#fff3b300','#feffd000','#35134037','#ffd28d29');
      c.fillRect(-R,-h,2*R,H);
      // A broken reflection from the studio window follows the shoulder.
      const pt=(t,u)=>pos(p,t,u);
      const m=pt(.282,-.86);
      oval(...m,6,12,'#fffde5ae',null,0,.47);dot(...pt(.349,-.91),3.7,'#fffad9a0');
      dot(...pt(.306,-1.03),2.6,'#fff2dfa2');
      const shine=clamp((sin(time*2.7)+sin(time*1.7)-1.44)*2);
      if(shine)star(...pt(.261,-.87),shine*15,'#fffde2',.2);
      const streak=[];
      for(let j=0;j<20;j++)streak.push(...pt(.233+j*.012,-1.17-.09*sin(j*.1)));
      line(streak,'#fffae078',2);
      for(let i=0;i<4;i++) {
        const a=-1.38+.09*i;
        oval(...pt(.585-.09*i,a),1.4,2.4,'#fffce355');
      }
    }
    face(p,.124*sin(turn),time,look,action,song);
    end();
    const lip=min(13,rim*.19);
    oval(0,-h+lip*.62,rim+lip*.54,rim*pitch+lip*.68,grad(-rim,0,rim,0,base,light,base,dark,deep));
    oval(0,-h,rim+lip*.58,rim*pitch+lip*.56,grad(0,-h-rim*pitch,0,-h+rim*pitch,light,base,light));
    oval(0,-h,rim-lip*.52,rim*pitch-lip*.24,grad(0,-h-rim*pitch,0,-h+rim*pitch,deep,dark,base),dark,1.6);
    c.beginPath(); c.ellipse(0,-h,rim,rim*pitch,0,PI*.56,PI*1.21);
    c.strokeStyle='#fff9d3e6'; c.lineWidth=lip*.32;c.stroke();
    oval(rim*.35,-h-rim*pitch,lip,lip*.12,'#fff9d9');
    if(!small){
      const glint=clamp((cos(time*2.4)-.91)*11.2);
      if(glint)star(-rim*.68,-h+rim*pitch*.73,glint*13,'#fffbd9',.29);
    }
    end();
  }
  Object.assign(W,{drawPot,pitch,pos,finishStripe});
})(Pots);
