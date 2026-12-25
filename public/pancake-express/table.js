// The cloth, wood and railway are painted once per layout. Distances are
// measured along the track, not on the screen, even for the short sleepers.
(function(root) {
'use strict';
const {floor,cos,sin,PI,abs,min,max}=Math;
const clamp=(x,a,b)=>max(a,min(x,b));
function layout(w,h,foot) {
  const portrait=h>=w;
  const scale=portrait?min(w/934,(h-foot)/1312):min(w/1548,(h-foot)/712);
  const W=w/scale,H=h/scale,U=(h-foot)/scale;
  const sx=min(portrait?1.55:1.37,W/(portrait?960:1600));
  const sy=min(portrait?1.39:1.69,U/(portrait?1480:809));
  const ox=(W-sx*(portrait?960:1600))/2,oy=(U-sy*(portrait?1480:809))/2;
  const X=x=>ox+sx*x,Y=y=>oy+sy*y;
  const map=PancakeRails.railway(portrait,sx,sy);
  for(const rail of map.flat()){
    const raw=rail.at;
    rail.at=d=>{
      const p=raw(d);
      p.x+=ox; p.y+=oy;
      return p;
    };
    rail.path.forEach(p=>{p.u=p.x+ox;p.v=p.y+oy;});
  }
  const pos=(x,y)=>({x:X(x),y:Y(y)});
  const stops=map.filter(a=>a.length===2).flat().map(r=>r.at(r.length/2));
  const switches=(portrait?[[620,1262],[858,481],[103,614]]:[[1120,649],[1040,151],[453,166]]).map(p=>pos(...p));
  const plate=portrait?pos(480,717):pos(800,537);
  const size=portrait?clamp(sx*.91,.86,1.08):clamp(sy,.85,1.12);
  return {W,H,U,sx,sy,scale,portrait,ox,oy,X,Y,map,stops,switches,plate,size};
}
function ellipse(g,x,y,w,h,fill) {
  g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill();
}
function shadow(g,x,y,w,h,o=.52) {
  g.save();g.translate(x,y);g.scale(w,h);
  const fade=g.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,'rgba(63,22,6,'+o+')');fade.addColorStop(.59,'rgba(85,28,8,'+o*.68+')');fade.addColorStop(1,'rgba(101,35,5,0)');
  g.fillStyle=fade;g.fillRect(-1,-1,2,2);
  g.restore();
}
function rounded(g,x,y,w,h,r,c) {
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function wood(g,L) {
  const {W,H,U,portrait:p}=L;
  let seed=2178;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
  g.fillStyle='#e2a563';g.fillRect(0,0,W,H);
  g.save();g.translate(-200,-240);g.rotate(-.048);
  const width=W+600;
  for(let y=0;y<H+600;){
    const len=185+rand()*117;
    const base=g.createLinearGradient(0,y,0,y+len);
    const v=floor(rand()*11);
    base.addColorStop(0,'#ffdb98');base.addColorStop(.08,'rgb(240,'+(179+v)+',113)');
    base.addColorStop(.62,'rgb(249,'+(193+v)+',133)');base.addColorStop(.986,'#eeb475');base.addColorStop(1,'#c4854a');
    g.fillStyle=base;g.fillRect(0,y,width,len);
    const knots=[rand()*width,rand()*width], ky=[rand()*len,rand()*len];
    for(let i=0;i<330;++i){
      const offset=rand()*len,phase=rand()*3, amp=rand()**3*3;
      const start=rand()*(width+400)-400,end=start+70+rand()**3*width;
      g.beginPath();
      for(let x=start;x<end;x+=24){
        let curve=amp*sin(x/183+phase)+1.4*sin(x/66+offset*.05)+.37*rand();
        for(let k=0;k<2;k++){
          const dy=offset-ky[k];
          curve+=dy*.62*Math.exp(-((x-knots[k])**2/27000+dy*dy/990));
        }
        g.lineTo(x,y+offset+curve);
      }
      g.strokeStyle=i%2?'#9b4b1b16':'#fff6bc35';g.lineWidth=.25+rand()**4*2.9;g.stroke();
    }
    for(let j=0;j<1750;j++){
      g.fillStyle=rand()<.52?'#a2632619':'#fff1c344';
      g.fillRect(rand()*width,y+rand()*len,rand()*7+.7,rand()*.95+.25);
    }
    g.fillStyle='#9e57269a';g.fillRect(0,y+len-2,width,2.4);
    g.fillStyle='#fff0c994';g.fillRect(0,y+len,width,1.5);
    y+=len;
  }
  g.restore();
  function cloth(x,y,w,h,a,c,trim){
    g.save();g.translate(x,y);g.rotate(a);
    g.shadowColor='#823d20a6';g.shadowBlur=10*L.scale;g.shadowOffsetY=6*L.scale;
    rounded(g,-w/2,-h/2,w,h,14,'#fff6d8');g.shadowColor='transparent';
    g.clip();g.globalAlpha=.46;
    g.fillStyle=c;
    for(let i=-w/2;i<w/2;i+=62)g.fillRect(i,-h/2,31,h);
    for(let i=-h/2;i<h/2;i+=45)g.fillRect(-w/2,i,w,22.5);
    g.globalAlpha=.105;
    for(let i=-w/2;i<w/2;i+=2.4)g.fillRect(i,-h/2,1.1,h);
    for(let i=-h/2;i<h/2;i+=2)g.fillRect(-w/2,i,w,.9);
    g.globalAlpha=.73;
    g.strokeStyle=trim;g.lineWidth=2;g.setLineDash([6,4]);g.strokeRect(-w/2+9,-h/2+9,w-18,h-18);
    g.restore();
  }
  cloth(33,18,p?383:594,p?435:362,-.219,'#e7392c','#fff7cc');
  cloth(W+40,-30,p?443:690,p?467:450,.28,'#138b96','#fff9da');
  cloth(W+95,H+101,p?496:755,p?903:628,-.29,'#dd3426','#fffdd9');
  if(p)cloth(-164,U-142,528,721,.22,'#1da5ac','#fffdd9');
  // Sun from the left, broken by the mullions of the kitchen window.
  const sun=g.createLinearGradient(0,0,W,H*.86);
  for(const [t,col] of [[0,'#fff6c65e'],[.212,'#ffeeb33a'],[.265,'#a354291e'],[.29,'#9049181b'],[.33,'#fff8bc38'],[.61,'#fff7ab20'],[.665,'#b266281f'],[.711,'#a55b2b1d'],[.778,'#ffdf9228'],[1,'#95461956']])sun.addColorStop(t,col);
  g.fillStyle=sun;g.fillRect(0,0,W,H);
  let shade=g.createRadialGradient(W/2,U*.5,W*.18,W/2,U*.5,Math.hypot(W,H)*.577);
  shade.addColorStop(0,'#ffeaae00');shade.addColorStop(.7,'#ad420509');shade.addColorStop(1,'#6631065e');
  g.fillStyle=shade;g.fillRect(0,0,W,H);
}
// Rail profiles are projected in the same 3:4 view used for the rolling stock.
function tracks(g,L) {
  const lines=L.map.flat();
  g.save();g.scale(1,.6);
  g.lineJoin=g.lineCap='round';
  function drawPath(r,off,dy,width,c){
    g.beginPath();g.lineWidth=width;g.strokeStyle=c;
    for(let j=0;j<r.path.length;j++){
      const p=r.path[j],a=r.path[max(0,j-1)],b=r.path[min(j+1,r.path.length-1)];
      const dx=b.u-a.u,dy2=(b.v-a.v)/.6,d=Math.hypot(dx,dy2);
      g.lineTo(p.u-dy2*off/d,(p.v+dy)/.6+dx*off/d);
    }
    g.stroke();
  }
  const ties=[];
  for(const r of lines){
    drawPath(r,1,6,78,'#6d330c1c');
    drawPath(r,-3,11,69,'#75340c17');
    const n=Math.round(r.length/39);
    for(let i=0;i<n;++i){
      const at=r.at((i+.5)*r.length/n);
      if(ties.some(t=>Math.hypot(t.x-at.x,(t.y-at.y)/.6)<30))continue;
      ties.push(at);
    }
  }
  ties.forEach(({x,y,angle},i)=>{
    for(let j=0;j<4;j++){
      g.save();g.translate(x,y/.6+[12,7,2,0][j]);g.rotate(angle);
      const c=['#71331654','#764121','#965025',['#bc7239','#c87c44','#b36635','#c98047'][i%4]][j];
      rounded(g,-10,-44,20,88,4,c);
      if(j===3){
        rounded(g,-9,-44,2.5,85,1.1,'#ffcb8d98');
        rounded(g,3,-41,1.2,79,.6,'#65371866');
        for (const k of [-37,37]){
          ellipse(g,0,k+1,3.8,4,'#653815');ellipse(g,0,k,3,3,'#e8ae60');ellipse(g,-1,k-1,1.6,1.6,'#ffed97');
        }
      }
      g.restore();
    }
  });
  for(const [d,w,c] of [[2,11,'#4e2818'],[-2,10.5,'#663919'],[-5,9,'#744024'],[-6,7.3,'#c79558'],[-7,5.6,'#edc586'],[-8.3,1.8,'#ffecb3']]){
    for (const r of lines) for (const edge of [-25.5,25.5]) drawPath(r,edge,d,w,c);
  }
  g.restore();
}
function linkages(g,L) {
  g.save();
  for(let i=0;i<3;i++){
    const sw=L.switches[i], r=L.map[i*2+1][0].at(0);
    const dx=r.x-sw.x,dy=r.y-sw.y, len=Math.hypot(dx,dy);
    const x=r.x-dx*25/len, y=r.y-dy*25/len;
    g.lineCap='round';
    for (const [w,oy,c] of [[17,6,'#67311d33'],[13,2,'#693715'],[10,-1,'#c78126'],[4,-4,'#ffe395']]){
      g.beginPath();g.moveTo(sw.x,sw.y+oy);g.lineTo(x,y+oy);g.lineWidth=w;g.strokeStyle=c;g.stroke();
    }
    ellipse(g,x,y,15,12,'#703508');ellipse(g,x,y-4,14,10,'#ffc75e');
    ellipse(g,x,y-5,8,6,'#916438');ellipse(g,x-1,y-7,7,5,'#ffecb3');
  }
  g.restore();
}
function crumbs(g,L) {
  let seed=547;
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  const {X,Y,portrait}=L;
  for(const [u,v] of portrait?[[75,238],[334,132],[572,363],[555,862],[364,1033],[554,1195],[224,888],[832,272],[872,1143]]:
    [[125,197],[364,106],[562,129],[704,83],[1311,187],[1573,586],[67,678],[244,513],[525,623],[1092,385],[894,619],[520,429],[356,442]]){
    for(let n=0;n<19;n++){
      const a=2*PI*random(), r=16+random()**1.6*56;
      const x=X(u)+r*cos(a)*1.34,y=Y(v)+r*sin(a)*.7,s=.65+random()**3*3.1;
      ellipse(g,x+1,y+s*.72,s*1.35,s,'#71361362');
      ellipse(g,x,y,s,s*.8,random()<.3?'#b3571d':'#dc8e39');
      ellipse(g,x-.4,y-.5,s*.8,s*.55,'#ffdc84');
    }
  }
}
function bake(L,ratio) {
  const canvas=document.createElement('canvas'),s=L.scale*ratio;
  canvas.width=Math.ceil(L.W*s);canvas.height=Math.ceil(L.H*s);
  const g=canvas.getContext('2d',{alpha:false});
  g.scale(s,s);wood(g,L);crumbs(g,L);tracks(g,L);linkages(g,L);
  return canvas;
}
root.Bakery={layout,ellipse,shadow,rounded,bake,clamp};
})(window);
