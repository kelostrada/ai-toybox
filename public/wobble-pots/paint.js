/* Shared brushes for the painted scenery and the moving parts. */
(function(W) {
  'use strict';
  const {sin,cos,PI}=Math, TAU=2*PI;
  const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  let c=ctx;
  function layer(width,height,scale,draw) {
    const sheet=document.createElement('canvas'), old=c;
    sheet.width=Math.ceil(width*scale); sheet.height=Math.ceil(height*scale);
    c=sheet.getContext('2d'); c.scale(scale,scale);
    c.lineJoin=c.lineCap='round';
    draw(c); c=old;
    return sheet;
  }
  function seed(n) {
    return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  }
  function stops(g,a) {
    a.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(a.length-1),v));
    return g;
  }
  const grad=(x,y,X,Y,...a)=>stops(c.createLinearGradient(x,y,X,Y),a);
  const glow=(x,y,r,...a)=>stops(c.createRadialGradient(x,y,0,x,y,r),a);
  function begin(x=0,y=0,turn=0,sx=1,sy=sx) {
    c.save(); c.translate(x,y); if(turn)c.rotate(turn); c.scale(sx,sy);
  }
  function end(){c.restore()}
  function finish(fill,stroke,w=1,p) {
    if(fill){c.fillStyle=fill; p?c.fill(p):c.fill()}
    if(stroke){c.lineWidth=w; c.strokeStyle=stroke; p?c.stroke(p):c.stroke()}
  }
  function oval(x,y,rx,ry,fill,stroke,w,turn=0) {
    c.beginPath(); c.ellipse(x,y,Math.abs(rx),Math.abs(ry),turn,0,TAU); finish(fill,stroke,w);
  }
  const dot=(x,y,r,fill,stroke,w)=>oval(x,y,r,r,fill,stroke,w);
  function box(x,y,a,b,r,fill,stroke,w) {
    c.beginPath(); c.roundRect(x,y,a,b,r); finish(fill,stroke,w);
  }
  function path(d,fill,stroke,w) {finish(fill,stroke,w,new Path2D(d))}
  function line(a,col,w=2,fill=null) {
    c.beginPath(); c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    finish(fill,col,w);
  }
  function star(x,y,r,col,angle=0) {
    begin(x,y,angle,r);
    path('M0 -1 Q.1 -.12 .77 0 Q.1 .12 0 1 Q-.1 .12 -.77 0 Q-.1 -.12 0 -1',col);
    end();
  }
  function bloom(x,y,r,col,core,n=7,a=0) {
    begin(x,y,a,r);
    for(let i=0;i<n;i++) {
      c.rotate(TAU/n);
      oval(0,-.57,2/n,.49,col);
    }
    dot(0,0,.32,core);
    end();
  }
  function leaf(x,y,angle,len,col,accent) {
    begin(x,y,angle,len);
    path('M0 0 Q-.66 -.52 .06 -1 Q.6 -.18 0 0',col);
    if(accent)path('M0 0 Q-.1 -.37 .04 -.82',null,accent,.043);
    end();
  }
  function shade(x,y,rx,ry,opacity=.4) {
    begin(x,y,0,rx,ry);
    dot(0,0,1,glow(0,0,1,'rgba(76,29,25,'+opacity+')','rgba(93,39,26,'+opacity*.67+')','#72341a00'));
    end();
  }
  const colors=[
    ['#f56745','#ffb76a','#b13132','#71182c','#ffda7c'],
    ['#ffb428','#ffe880','#d8681c','#973f20','#1e8988'],
    ['#20bcb5','#79f1dc','#117783','#10435c','#ffbd34'],
    ['#487dcc','#8ce3ff','#274290','#24245d','#ffbf41'],
    ['#b175cf','#ffc5da','#7145a0','#472764','#ffbc52'],
    ['#fff0c8','#fffff6','#e29e68','#944737','#e94a32'],
    ['#de783d','#ffbe77','#a14431','#742b28','#ffcd57'],
    ['#85b649','#e7ef7a','#368065','#194754','#ffc649']
  ];
  Object.assign(W,{TAU,canvas,ctx,layer,seed,grad,glow,begin,end,oval,dot,box,path,line,star,bloom,leaf,shade,colors});
})(Pots);
