import move from './sounds/move.wav'
import capture from './sounds/capture.wav'
import check from './sounds/check.wav'
import { get, set, soundPref } from './storage.js'

let enabled, context, samples, resumed
const playing = new Set()

// Start Web Audio inside a gesture, including the first tap after returning
// to an installed app. Decode each bundled clip only once per context.
function unlock() {
  if (!enabled || document.hidden || context?.state==='running') return
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  try {
    if (!context || context.state==='closed') {
      context = new Audio({latencyHint:'interactive'})
      const decode = bytes=>context.decodeAudioData(bytes.slice().buffer).catch(()=>null)
      samples = {move:decode(move), capture:decode(capture), check:decode(check)}
    }
    if (context.state!=='running') resumed = context.resume().catch(()=>{})
  } catch { /* The board also works when the device denies audio. */ }
}

function silence() {
  for (const source of playing) source.stop()
  playing.clear()
  context?.suspend().catch(()=>{})
}

async function play(kind) {
  const requested = performance.now()
  const buffer = await samples?.[kind]
  if (!buffer) return
  // A phone can take a moment to resume. Never replay a stale sound if it
  // kept audio blocked until a later interaction.
  if (context.state!=='running') await resumed
  if (!enabled || document.hidden || context.state!=='running' || performance.now()-requested>250) return
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(context.destination)
  source.onended = ()=>playing.delete(source)
  source.start()
  playing.add(source)
}

export function setupSounds(control) {
  if (!control) return // A cached page may still have the older menu.
  function sync() {
    enabled = control.checked = get(soundPref)!=='no'
    if (!enabled) silence()
  }
  sync()
  control.onchange = ()=>{
    set(soundPref,control.checked?'yes':'no')
    sync()
    if (enabled) {unlock(); play('move')}
  }
  window.addEventListener('storage',e=>{if (e.key===soundPref) sync()})
  document.addEventListener('visibilitychange',()=>{if (document.hidden) silence()})
  for (const event of ['pointerdown','touchend','keydown','click']) {
    document.addEventListener(event,unlock,{capture:true,passive:true})
  }
}

// The opening trainer can also move while the map or progress page is open.
// Check the destination both now and when the animation actually lands.
export function soundOnLanding(m,square,animation) {
  const visible = ()=>enabled && !document.hidden && square.isConnected && !square.closest('[hidden]')
  if (!visible()) return
  const kind = /[+#]$/.test(m.san) ? 'check' : m.captured ? 'capture' : 'move'
  if (animation) animation.onfinish = ()=>{if (visible()) play(kind)}
  else play(kind)
}
