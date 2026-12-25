// Small brush kit for the garden. All measurements are in illustration coordinates.
(function(G){
  'use strict';
  let c;
  const {PI, sin, cos, min, max, abs} = Math, TAU=2*PI;
  const ctx=()=>c;
  function paper(context){
    c=context;
    c.lineCap=c.lineJoin='round';
  }
  function seed(n){
    return (lo=0, hi=1) => {
      n=(Math.imul(1664525,n)+1013904223)>>>0;
      return lo+(hi-lo)*n/4294967296;
    };
  }
  function put(x=0,y=0,s=1,a=0,sy=s){
    c.save(); c.translate(x,y);
    if(a) c.rotate(a);
    c.scale(s,sy);
  }
  const pop=()=>c.restore();
  function ink(fill, stroke, w, p){
    if(fill) { c.fillStyle=fill; p ? c.fill(p) : c.fill(); }
    if(stroke) { c.strokeStyle=stroke; c.lineWidth=w; p ? c.stroke(p) : c.stroke(); }
  }
  function oval(x,y,rx,ry,col,edge,w=2,angle=0){
    c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,TAU); ink(col,edge,w);
  }
  function dot(x,y,r,col,edge,w=2){ oval(x,y,r,r,col,edge,w); }
  const paths=new Map();
  function shape(d,fill,edge,w=2){
    let p=paths.get(d);
    if(!p) {
      p=new Path2D(d);
      if(paths.size<450) paths.set(d,p);
    }
    ink(fill,edge,w,p);
  }
  const line=(d,col,w=2)=>shape(d,null,col,w);
  function stroke(col,w,x,y,...p){
    c.beginPath(); c.moveTo(x,y);
    if(p.length===2)c.lineTo(...p);
    else if(p.length===4)c.quadraticCurveTo(...p);
    else c.bezierCurveTo(...p);
    ink(null,col,w);
  }
  function rect(x,y,w,h,r,col,edge,lw=2){
    c.beginPath(); c.roundRect(x,y,w,h,r); ink(col,edge,lw);
  }
  function fade(g,tones) {
    tones.forEach((v,i)=>g.addColorStop(i/(tones.length-1),v));
    return g;
  }
  const grad=(x,y,u,v,...tones)=>fade(c.createLinearGradient(x,y,u,v),tones);
  const ball=(x,y,r,...tones)=>fade(c.createRadialGradient(x,y,0,x,y,r),tones);
  const clamp=(x,l=0,h=1)=>max(l,min(x,h));
  const pulse=(age,f=14,k=4)=>age>0 ? sin(age*f)*Math.exp(-k*age) : 0;
  function spark(x,y,r,col='#fff8b7',angle=0){
    put(x,y,r,angle);
    shape('M0 -1.3 Q.13 -.16 .91 0 Q.13 .16 0 1.3 Q-.13 .16 -.91 0 Q-.13 -.16 0 -1.3',col);
    pop();
  }
  // The plants, the weather and even the little peas have their own expressions.
  function face(x,y,s,t,joy=0,mood=0,look=0,col='#482037',blush='#fc5868'){
    put(x,y,s);
    const blink=t%4.73<.14, smile=joy>.24;
    for(const i of [-1,1]){
      oval(i*23,6,8.5,4.7,blush+'99');
      if(blink || (smile && mood!==2)){
        stroke(col,3.8,16*i-5,0,16*i,-8,16*i+5,0);
      }else{
        oval(i*16+look,-2,4.4,6.1,col);
        dot(i*16-1+look,-4.5,1.65,'#fff6d8');
      }
    }
    if(smile && mood===1){
      oval(0,7,5.6,6+joy*3,col);
      oval(1,10,3.2,2,'#ff9b84');
    }else if(smile){
      shape('M-8 4 Q0 6 8 4 C7 18 -7 18 -8 4',col,col,1.6);
      oval(0,11,4.7,2.7,'#ff9c86');
    }else{
      line('M-5 5 Q0 12 5 5',col,2.6);
    }
    pop();
  }
  const greens=[
    ['#e7f477','#8dcc34','#269345','#126440'],
    ['#aedf52','#5eb441','#24804c','#145738'],
    ['#d4f576','#85ca39','#258846','#215f34'],
    ['#9de29c','#49bc73','#128767','#165853']
  ];
  function leaf(x,y,h,a,type=0,width=1,scallop=false){
    const [light,mid,dark,edge]=greens[type%4];
    put(x,y,h/100,a); c.scale(width,1);
    shape(scallop?
      'M0 0 Q-36 -14 -23 -32 Q-48 -57 -24 -60 Q-38 -82 -14 -81 Q-13 -104 2 -102 Q28 -101 19 -76 Q44 -79 27 -53 Q50 -40 24 -29 Q33 -14 0 0Z':
      'M0 0 C-35 -22 -43 -72 -1 -100 C34 -75 39 -29 0 0Z',
      grad(-15,-100,16,0,light,mid,dark),edge,2.6);
    shape('M0 0 Q-2 -51 1 -94 C21 -70 36 -29 0 0','#165e3936');
    line('M0 1 Q-5 -43 1 -91 M-2 -28 Q-12 -40 -22 -41 M-2 -39 Q13 -55 20 -56 M-2 -55 Q-11 -67 -19 -69 M-1 -65 L12 -76',light+'cc',2.4);
    line('M-21 -55 Q-24 -71 -9 -84','#fffbd683',3);
    pop();
  }
  function flower(x,y,s,col='#fffbda',n=7,angle=0){
    put(x,y,s,angle);
    for(let i=0;i<n;i++){
      c.rotate(TAU/n);
      oval(0,-7,4.4,7,col,'#b3532726',.7);
    }
    dot(0,0,5,'#ff9a08','#b75d1a',1);
    dot(-1,-1.7,3,'#ffdb3a');
    pop();
  }
  // A single, stationary paper grain over all layers, including the moving ones.
  function grain(){
    const tile=document.createElement('canvas'), noise=seed(81316);
    tile.width=tile.height=128;
    const surface=tile.getContext('2d'),grain=surface.createImageData(128,128);
    for(let i=0;i<grain.data.length;i+=4){
      const color=noise()>.53?255:0;
      grain.data[i]=grain.data[i+1]=grain.data[i+2]=color;
      grain.data[i+3]=noise(0,14);
    }
    surface.putImageData(grain,0,0);
    document.body.style.setProperty('--grain','url('+tile.toDataURL()+')');
  }
  G.brush={grain,ctx,paper,put,pop,seed,oval,dot,shape,line,stroke,rect,grad,ball,clamp,pulse,spark,face,leaf,flower,TAU};
})(globalThis.RT ||= {});
