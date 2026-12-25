const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const local=pathToFileURL(path.resolve(__dirname,'../../public/pancake-express/index.html')).href;
const target=process.env.TOY||local;
(async()=>{
  const browser=await chromium.launch({args:['--mute-audio','--disable-gpu']});
  try {
    const page=await browser.newPage({deviceScaleFactor:1});
    page.on('pageerror', e=>console.error(e));page.on('console',e=>{if(e.type()==='error')console.error(e.text());});
    await page.goto(target+'?test');
    await page.waitForFunction(()=>window.breakfast&&breakfast().objects.length>15,null,{timeout:4000});
    await page.evaluate(()=>document.fonts.ready);
    for(const size of process.argv.slice(2)){
      const [width,height]=size.split('x').map(Number);
      await page.setViewportSize({width,height});
      await page.waitForTimeout(170);
      await page.screenshot({path:'build/'+size+'.png'});
    }
  }finally{await browser.close();}
})();
