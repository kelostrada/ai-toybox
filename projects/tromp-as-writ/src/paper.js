/* Blue laid paper: faint mould lines, wider chain lines, and flecks of the rags it was made from. */
function laidPaper(){
  const c=document.createElement('canvas'), n=c.width=c.height=780, g=c.getContext('2d');
  let seed=7; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let y=0;y<n;y+=4){ g.fillStyle=`rgba(10,22,40,${.018+.022*R()})`; g.fillRect(0,y,n,1); g.fillStyle=`rgba(255,255,255,${.018+.020*R()})`; g.fillRect(0,y+2,n,1); }
  for(let x=60;x<n;x+=120){ g.fillStyle='rgba(10,22,40,.045)'; g.fillRect(x,0,1.4,n); g.fillStyle='rgba(255,255,255,.04)'; g.fillRect(x+2,0,1.4,n); }
  const im=g.getImageData(0,0,n,n), d=im.data;
  for(let i=0;i<d.length;i+=4) if(R()<.5&&d[i+3]<40){ d[i]=d[i+1]=d[i+2]=R()<.5?0:255; d[i+3]=Math.max(d[i+3],R()*9); }
  g.putImageData(im,0,0);
  for(let i=0;i<150;i++){ // rag fibres, wrapped so the tile repeats without a seam
    const x=R()*n, y=R()*n, a=R()*6.28, l=2+R()*R()*13; g.lineWidth=.4+R()*.5;
    g.strokeStyle=['rgba(12,26,52,.22)','rgba(245,240,228,.24)','rgba(30,60,120,.24)','rgba(120,40,40,.14)'][R()*4|0];
    for(const ox of [-n,0,n]) for(const oy of [-n,0,n]){ const X=x+ox, Y=y+oy; if(X<-20||X>n+20||Y<-20||Y>n+20) continue;
      g.beginPath(); g.moveTo(X,Y); g.quadraticCurveTo(X+Math.cos(a)*l*.5+3,Y+Math.sin(a)*l*.5-2,X+Math.cos(a)*l,Y+Math.sin(a)*l); g.stroke(); }
  }
  return c;
}
