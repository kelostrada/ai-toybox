import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.SITE||new URL('../../../public/dino-echo/index.html',import.meta.url).href;
const browser=await chromium.launch({args:['--mute-audio']});
try {
  const page=await browser.newPage({viewport:{width:840,height:480},hasTouch:true});
  // Observe only the strokes the real page sends to the canvas. No test hooks in the game.
  await page.addInitScript(()=>{
    const C=CanvasRenderingContext2D.prototype;
    const {lineTo,beginPath,stroke,fill,ellipse}=C;
    let points=[],glow=false,x=0;
    window.ribbons=[];window.prints=[];window.taps=[];
    C.beginPath=function(){points=[];glow=false;return beginPath.call(this)};
    C.lineTo=function(x,y){points.push([x,y]);return lineTo.call(this,x,y)};
    C.stroke=function(...args){
      if(points.length>=3&&['#188a82','#ef7928','#9150b9'].includes(this.strokeStyle)){
        window.ribbons.push({color:this.strokeStyle,points,at:performance.now()})
      }
      return stroke.apply(this,args)
    };
    C.ellipse=function(...args){
      if(args[2]===1&&args[3]===1){
        const m=this.getTransform();
        glow=m.f>390&&m.f<435&&m.e>280&&m.e<535&&m.a>0;x=m.e
      }
      return ellipse.apply(this,args)
    };
    C.fill=function(...args){
      if(glow&&this.fillStyle instanceof CanvasGradient)window.prints.push([x,performance.now()]);
      return fill.apply(this,args)
    };
    window.addEventListener('pointerdown',e=>{if(e.target instanceof HTMLCanvasElement)window.taps.push(performance.now())})
  });
  const wait=ms=>page.waitForTimeout(ms);
  await page.goto(url);await page.click('#mute');
  await page.touchscreen.tap(420,263);await wait(155);
  await page.touchscreen.tap(201,218);await wait(395);
  await page.touchscreen.tap(646,268);await wait(1610);
  const {taps,prints}=await page.evaluate(()=>({taps,prints}));
  const anchors=[0,1,2].map(n=>420+(n-3.5)*43*480/811);
  const echo=anchors.map(x=>prints.find(p=>p[1]-taps[2]>560&&Math.abs(p[0]-x)<.1)?.[1]);
  assert.ok(echo.every(Number.isFinite),'Every footprint should light up again');
  const gaps=a=>a.slice(1).map((v,i)=>Math.round(v-a[i]));
  console.log("Track pulse offsets",echo.map(e=>Math.round(e-taps[0])));
  assert.ok(gaps(echo).every((gap,i)=>Math.abs(gap-gaps(taps)[i])<70));
  console.log('Tap gaps in ms',gaps(taps),'muted echo',gaps(echo));
  await page.click('#reset');
  await page.mouse.move(212,202);await page.mouse.down();
  for(const [x,y] of [[266,135],[370,211],[422,124],[462,179],[389,230],[308,171]]) {
    await page.mouse.move(x,y,{steps:2});await wait(26)
  }
  await page.mouse.up();await wait(1370);
  const all=await page.evaluate(()=>window.ribbons);
  // Compare the sequence of visible corners regardless of translation or uniform scaling.
  function normal(points){
    const [[x,y]]=points;
    const span=Math.max(...points.map(([u,v])=>Math.hypot(u-x,v-y)));
    return points.map(([u,v])=>[(u-x)/span,(v-y)/span]).flat().map(x=>Math.round(x*1000))
  }
  const first=all.find(p=>p.points.length>=14);
  assert.ok(first);
  for(const color of ['#188a82','#ef7928','#9150b9']){
    const copy=all.find(p=>p.color===color&&p.at-first.at>650&&p.points.length===first.points.length);
    assert.ok(copy,'Missing path for '+color);
    assert.deepEqual(normal(copy.points),normal(first.points))
  }
  console.log('Three muted, time-separated copies of the original path passed');
}finally{await browser.close()}
