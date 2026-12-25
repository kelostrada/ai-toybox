// Render each Web Audio voice into memory at phone and desktop sample rates.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
const browser=await chromium.launch({headless:true,args:['--mute-audio']});
try {
  const page=await browser.newPage();
  await page.evaluate(()=>{window.RT={};});
  const script=fileURLToPath(new URL('../../public/root-and-toot/sound.js',import.meta.url));
  for(const [index,voice] of [0,1,2,3,4,5,6,'water','dig','together'].entries()){
    await page.addScriptTag({path:script});
    const result=await page.evaluate(async({voice,rate})=>{
      const offline=new OfflineAudioContext(1,rate,rate);
      window.AudioContext=function(){return offline;};
      RT.sound.unlock();
      const parts=voice==='together'?[0,1,2,3,4,5,6,'water','dig']:[voice];
      parts.forEach((v,i)=>RT.sound.play(v,(i+2)%8));
      const data=(await offline.startRendering()).getChannelData(0);
      let energy=0,peak=0,tail=0;
      for(let j=0;j<data.length;j++){
        energy+=data[j]**2;
        peak=Math.max(peak,Math.abs(data[j]));
        if(j>rate*.98)tail=Math.max(tail,Math.abs(data[j]));
      }
      return {peak,rms:Math.sqrt(energy/data.length),tail};
    },{voice,rate:index%2?48000:44100});
    assert.ok(result.peak>0.005 && result.peak<1,voice+' has a missing or clipped peak');
    assert.ok(result.rms>.0005 && result.rms<.24,voice+' has an unexpected level');
    assert.ok(result.tail<.001,voice+' rings indefinitely');
    console.log(voice,'peak',result.peak.toFixed(3),'RMS',result.rms.toFixed(4));
  }
} finally { await browser.close(); }
