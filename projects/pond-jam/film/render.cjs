const path = require('node:path');
const {pathToFileURL} = require('node:url');
process.chdir(path.join(__dirname, '..', 'build'));
const {chromium}=require('playwright-core'),fs=require('fs'),{spawn}=require('child_process');
(async()=>{
let html=fs.readFileSync('Pond-Jam.html','utf8');
html=html.replace(/  let active=hover>[\s\S]*?pop\(\);pop\(\)\n\}/,'  pop()\n}');
const start=html.indexOf('\nresize();');
if(start<0) throw new Error('Could not find application entry point in Pond-Jam.html');
html=html.slice(0,start)+'\n'+fs.readFileSync(path.join(__dirname,'show.js'),'utf8')+'\n<\/script></body></html>';
fs.writeFileSync('show.html',html);
let b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-timer-throttling']});
try {
 let p=await b.newPage({viewport:{width:1200,height:840}});p.on('pageerror',err=>console.log(err.stack));p.on('console',m=>console.log(m.text()));
 await p.goto(pathToFileURL(path.resolve('show.html')).href);
 if(process.argv[2]==='audio'){let buf=await p.evaluate('soundtrack()');fs.writeFileSync('soundtrack.pcm',Buffer.from(buf,'base64'));return}
 let total=await p.evaluate('Math.round(VFPS*duration)');console.log('Frames',total);
 if(process.argv[2]==='stills'){
  for(let n=0;n<13;n++){
   let f=await p.evaluate(j=>filmFrame((j*72+8)/30),n);fs.writeFileSync('snap'+n+'.jpg',Buffer.from(f,'base64'));
  }
  return
 }
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-r','30','-vcodec','mjpeg','-i','-','-f','s16le','-ar','48000','-ac','2','-i','soundtrack.pcm','-c:v','libx264','-preset','faster','-tune','animation','-crf','20','-metadata','title=Pond Jam — Moonlit Hop','-pix_fmt','yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:a','aac','-b:a','224k','-movflags','+faststart','show.mp4'],{stdio:['pipe','inherit','inherit']});
 let end=new Promise((ok,fail)=>ff.on('close',code=>code===0?ok():fail(code)));
 let begin=Date.now();
 for(let n=0;n<total;n++){
    let f=await p.evaluate(j=>filmFrame(j/30),n);
    if(!ff.stdin.write(Buffer.from(f,'base64')))await new Promise(r=>ff.stdin.once('drain',r));
    if(n%120===119)console.log(n+1,Math.round((Date.now()-begin)/1000));
 }
 ff.stdin.end();await end;
}finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
