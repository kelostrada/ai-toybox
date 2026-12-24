const path = require('node:path');
const {pathToFileURL} = require('node:url');
process.chdir(path.join(__dirname, '..', 'build'));
const {webkit,chromium,devices}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
async function test(which,mode){
 const engine=which==='wk'?webkit:chromium;
 const b=await engine.launch({headless:true,...(engine===webkit?{}:{executablePath:process.env.CHROME_PATH})});
 const errors=[];
 try{
 let p=await b.newPage({...devices['iPhone 14']}),f=p;
 p.setDefaultTimeout(5500);
 p.on('pageerror',err=>{errors.push(err.message);console.log('Error',err.stack)});
 p.on('console',m=>{if(m.type()!=='log')console.log(m.text().substring(0,200))});
 if(mode==='legacy')await p.addInitScript(()=>{Object.defineProperty(navigator,'audioSession',{value:undefined})});
 if(mode==='refused')await p.addInitScript(()=>{HTMLMediaElement.prototype.play=()=>Promise.reject(new Error('blocked'))});
 if(mode==='embedded'){
    await p.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style><iframe sandbox="allow-scripts" style="border:0;width:390px;height:680px"></iframe>');
    await p.locator('iframe').evaluate((node,contents)=>{node.srcdoc=contents},fs.readFileSync('Pond-Jam.html','utf8'));
    f=p.frames()[1]; await f.waitForSelector('#voiceQ')
 }else{await p.goto(pathToFileURL(path.resolve('Pond-Jam.html')).href)}
 const wait=n=>p.waitForTimeout(n);
 const tap=s=>f.locator(s).tap();
 const st=async ()=>f.evaluate(()=>({mode:navigator.audioSession?.type,ios:appleTouch,pref:preferMedia,media:!!mediaRoute,player:mediaRoute?.player.paused,ready:mediaRoute?.player.readyState,active:mediaRoute?.node.stream.active,ctx:live?.ctx.state,time:live?.ctx.currentTime,step:currentStep,status:$('toast').textContent}));
 await wait(340);
 console.log(which,mode,'load',await st());
 await tap('#play');await wait(520);
 const state=await st();console.log(which,mode,'playing',state);
 assert(state.time>0&&state.step>=0);
 if(mode!=='legacy'&&mode!=='embedded'&&which==='wk')assert.equal(state.mode,'playback');
 if(mode!=='legacy'&&mode!=='embedded'&&which==='wk'){
  assert.equal(state.pref,false);
  await tap('#help');await wait(240);
  await p.screenshot({path:'ioshelp-'+mode+'.png'});
  await tap('#route');await wait(600)
 }
 let test=await st();console.log(which,mode,'route',test);
 if(mode==='refused'){assert(!test.media&&!test.pref);assert.equal(test.ctx,'running');return}
 assert(test.media&&test.active&&!test.player&&test.ready>=2);
 // Measure the media stream itself, downstream of the mixer.
 await f.evaluate(()=>{
   let ctx=live.ctx;
   let input=ctx.createMediaStreamSource(mediaRoute.node.stream);
   let a=ctx.createAnalyser();a.fftSize=2048;input.connect(a);window.peak=0;let samples=new Float32Array(2048);
   let gate=ctx.createGain();gate.gain.value=0;a.connect(gate);gate.connect(ctx.destination);
   window.meter=setInterval(()=>{a.getFloatTimeDomainData(samples);window.peak=Math.max(window.peak,...samples)},23);
   window.clean=()=>{clearInterval(window.meter);input.disconnect();a.disconnect();gate.disconnect()}
 });
 await wait(870);
 let peak=await f.evaluate(()=>window.peak);console.log(which,mode,'media peak',peak);
 await f.evaluate(()=>window.clean());
 await tap('#help');await wait(230);await tap('#route');await wait(300);const restored=await st();
 assert(!restored.media&&!restored.pref&&restored.ctx==='running');
 await tap('#play');await wait(95);await tap('#voiceW');await wait(140);
 assert((await st()).time>restored.time);
 assert.equal(errors.length,0);
 assert(peak>.02);
 console.log('PASS',which,mode)
 }finally{await b.close()}
}
(async()=>{for(const t of process.argv.slice(2)){const [browser,mode]=t.split('-');try{await test(browser,mode)}catch(err){console.error(t,err.stack);process.exitCode=1}}})()
