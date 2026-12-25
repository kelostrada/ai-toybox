// Short pieces of foley. No transport or backing track. Each gesture starts a
// new piece of vibrating string, wood, stretched skin or fizz.
export class Foley {
  constructor(muted) { this.muted = muted; this.ticks = new Map() }
  unlock() {
    if (this.muted) return
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    if (!this.ctx) {
      this.ctx = new Audio()
      this.master = this.ctx.createGain()
      this.master.gain.value = .52
      const limit = this.ctx.createDynamicsCompressor()
      this.master.connect(limit).connect(this.ctx.destination)
      this.air = this.ctx.createBuffer(1, this.ctx.sampleRate * .5, this.ctx.sampleRate)
      const wave = this.air.getChannelData(0)
      for (let i=0; i<wave.length; i++) wave[i] = Math.random()*2-1
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(()=>{})
  }
  setMute(value) {
    this.muted = value
    if (!value) this.unlock()
    if (this.master) this.master.gain.setTargetAtTime(value ? 0 : .52, this.ctx.currentTime, .008)
  }
  hush(hidden) {
    if (!this.ctx) return
    if (hidden) this.ctx.suspend().catch(()=>{})
    else if (!this.muted) this.unlock()
  }
  play(what, note=0, strength=1) {
    const a=this.ctx
    if (!a || this.muted || document.hidden) return
    const now=a.currentTime
    if (now-(this.ticks.get(what) ?? -1)<.032) return
    this.ticks.set(what,now)
    function hit(src,d,gain,delay) {
      const t=now+delay, v=a.createGain()
      v.gain.setValueAtTime(.0001,t)
      v.gain.exponentialRampToValueAtTime(gain*strength,t+.005)
      v.gain.exponentialRampToValueAtTime(.0001,t+d)
      v.connect(out)
      return [v,t]
    }
    const out=this.master
    function tone(f,to,d,gain,delay=0,shape='sine') {
      const o=a.createOscillator(), [v,t]=hit(o,d,gain,delay)
      o.type=shape
      o.frequency.setValueAtTime(f,t)
      o.frequency.exponentialRampToValueAtTime(to,t+d*.72)
      o.connect(v); o.start(t); o.stop(t+d+.01)
    }
    const noise=(hz,d,gain,delay=0)=>{
      const s=a.createBufferSource(), filter=a.createBiquadFilter(), [v,t]=hit(s,d,gain,delay)
      s.buffer=this.air; filter.type='bandpass'; filter.frequency.value=hz
      s.connect(filter).connect(v); s.start(t); s.stop(t+d+.01)
    }
    const f=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,784,880][note%10]
    switch(what) {
      case 'pluck':
        tone(f*1.01,f,.88,.25); tone(f*2.02,f*2,.24,.08,0,'triangle')
        noise(2200,.07,.07); break
      case 'roll':
        for (let i=0;i<4;i++) tone(160+i*20,80,.11,.14,i*.068,'triangle')
        break
      case 'peg':
        noise(1800,.065,.37); tone(810,490,.07,.1,0,'triangle')
        noise(980,.058,.33,.083); break
      case 'jump':
        tone(f*.56,f*2.5,.4,.21,0,'triangle'); noise(960,.3,.095)
        tone(f*.3,f*1.8,.29,.12,.028); break
      case 'land':
        tone(f*.9,f*.23,.26,.24,0,'triangle'); noise(490,.175,.42)
        tone(f*1.26,f*1.6,.15,.13,.09); break
      case 'drum':
        tone(155,57,.58,.52); tone(245,181,.25,.16); noise(1200,.145,.32); break
      case 'pop':
        tone(f*1.1,f*2.3,.145,.22); noise(2350,.073,.06); break
      case 'honk':
        tone(f*.8,f*.73,.28,.18,0,'triangle'); tone(f*1.22,f*1.12,.25,.1)
        tone(f*1.4,f*2,.225,.12,.163,'triangle'); break
      case 'flutter':
        for(let i=0;i<5;i++)noise(1640+i*70,.165,.18-i*.018,i*.085)
        break
      case 'swish':
        for(let i=0;i<6;i++) {
          noise(440+i*120,.345,.33-i*.024,i*.16)
          tone(136,226,.23,.087,i*.16)
        }
        break
      case 'squeak':
        tone(910,1580,.115,.11); tone(1420,910,.12,.08,.105)
        tone(940,1850,.122,.084,.229)
        break
      case 'creak':
        tone(250,534,.29,.135,0,'triangle')
        noise(801,.25,.19);noise(630,.092,.24,.21)
        break
      case 'fizz':
        noise(4200,.43,.27); noise(3400,.38,.21,.08)
        for(let i=0;i<4;i++) tone(f*(1+i*.25),f*(1.9+i*.4),.15,.095,.082*i)
        break
    }
  }
}
