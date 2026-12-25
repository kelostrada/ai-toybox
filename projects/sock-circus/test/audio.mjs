import assert from 'node:assert/strict'
import {play} from './stage.mjs'

// Render a short sample of every effect to memory. This test never opens
// an audio device. Test the actual published module with its cache tag.
await play({width:480,height:270},async page=>{
  const levels=await page.evaluate(async()=>{
    const url=new URL(document.querySelector('script[type=module]').src)
    const {Foley}=await import('./foley.js'+url.search)
    const out={}
    for(const key of ['pluck','roll','peg','jump','land','drum','pop','honk','flutter','swish','squeak','creak','fizz','muted']){
      const f=new Foley(false), a=new OfflineAudioContext(1,22050,22050)
      window.AudioContext=class {constructor(){return a}}
      f.unlock()
      if(key==='muted') f.setMute(true)
      f.play(key==='muted'?'drum':key,2)
      const wave=(await a.startRendering()).getChannelData(0)
      let peak=0
      for(const sample of wave)peak=Math.max(peak,Math.abs(sample))
      out[key]=peak
    }
    return out
  })
  for(const [name,v] of Object.entries(levels)) {
    assert.ok(Number.isFinite(v) && v<.95 && (name==='muted'?v===0:v>.003),name+' peak '+v)
  }
  console.log('Peak samples at 22.05 kHz',levels)
})
