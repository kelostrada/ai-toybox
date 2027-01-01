import move from './sounds/move.wav'
import capture from './sounds/capture.wav'
import check from './sounds/check.wav'
import { get, set, soundPref } from './storage.js'

const clips = {move,capture,check}
const ios = 'standalone' in navigator || /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1)
let enabled, context, samples, resumed, player, sessionChanged
const playing = new Set()

// On iOS an ambient AudioContext can be running but inaudible with the
// ringer off. Use the media channel and release it on mute or background.
function mediaSession(active) {
  try {
    const session = navigator.audioSession
    if (!ios || !session) return
    if (active && session.type==='auto') {
      session.type = 'playback'
      sessionChanged = true
    } else if (!active && sessionChanged) {
      session.type = 'auto'
      sessionChanged = false
    }
  } catch { /* Older WebKit versions don't expose a writable session. */ }
}

function reset() {
  context?.close().catch(()=>{})
  context = samples = resumed = null
  playing.clear()
}

// Start Web Audio inside a gesture, including the first tap after returning
// to an installed app. Decode each bundled clip only once per context.
function unlock(event) {
  if (!enabled || document.hidden) return
  if (event && !event.target.closest?.('#board,#trainer,#puzzles,#welcome button,#progress button')) return
  mediaSession(true)
  if (context?.state==='running') return
  if (context?.state==='interrupted') reset()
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
  player?.pause()
  if (ios) reset()
  else context?.suspend().catch(()=>{})
  mediaSession(false)
}

// Use the very same local WAV through the browser's media player when
// Web Audio is unavailable or cannot decode a sample.
const urls = {}
function playMedia(kind) {
  if (!enabled || document.hidden) return
  player ??= new Audio()
  urls[kind] ??= URL.createObjectURL(new Blob([clips[kind]],{type:'audio/wav'}))
  player.src = urls[kind]
  player.play().catch(()=>{})
}

async function play(kind) {
  const requested = performance.now()
  if (!samples) return playMedia(kind)
  const active = context
  const buffer = await samples[kind]
  if (context!==active || !enabled || document.hidden) return
  if (!buffer) return playMedia(kind)
  // A phone can take a moment to resume. Never replay a stale sound if it
  // kept audio blocked until a later interaction.
  if (context.state!=='running') await Promise.race([resumed,new Promise(resolve=>setTimeout(resolve,130))])
  if (context!==active || !enabled || document.hidden || performance.now()-requested>350) return
  if (context.state!=='running') return playMedia(kind)
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(context.destination)
  source.onended = ()=>playing.delete(source)
  source.start()
  playing.add(source)
}

export function setupSounds(control) {
  if (!control) return // A cached page may still have the older menu.
  const test = document.getElementById('testSound')
  function sync() {
    enabled = control.checked = get(soundPref)!=='no'
    if (test) test.disabled = !enabled
    if (!enabled) silence()
  }
  sync()
  if (test) test.onclick = ()=>{
    silence()
    if (context) reset()
    unlock()
    play('check')
  }
  control.onchange = ()=>{
    set(soundPref,control.checked?'yes':'no')
    sync()
    if (enabled) {unlock(); play('move')}
  }
  window.addEventListener('storage',e=>{if (e.key===soundPref) sync()})
  window.addEventListener('pagehide',silence)
  document.addEventListener('visibilitychange',()=>{if (document.hidden) silence()})
  for (const event of ['pointerdown','pointerup','touchend','keydown','click']) {
    document.addEventListener(event,unlock,{capture:true,passive:true})
  }
}

// The opening trainer can also move while the map or progress page is open.
// Check the destination both now and when the animation actually lands.
export function soundOnLanding(m,square,animation) {
  const visible = ()=>enabled && !document.hidden && square.isConnected && !square.closest('[hidden]')
  if (!visible()) return
  const kind = /[+#]$/.test(m.san) ? 'check' : m.captured ? 'capture' : 'move'
  // The eased slide takes 205 ms. Start the audio just before landing, even
  // if the browser coalesces the last animation frame with the next move.
  if (animation) setTimeout(()=>{if (visible()) play(kind)},175)
  else play(kind)
}
