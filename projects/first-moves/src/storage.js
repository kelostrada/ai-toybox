import { empty } from './training.js'

// A separate local record per event lets two tabs queue attempts without overwriting each other.
const memory = new Map()
const namespace = 'first-moves:v1:'
export const identity = namespace+'name'
export const modePref = name=>namespace+'mode:'+encodeURIComponent(name)
export const colorPref = namespace+'side'
export const autoPref = namespace+'auto'
export const soundPref = namespace+'sound'
export const languagePref = namespace+'language'
export const activityPref = namespace+'activity'
export const planPref = name=>namespace+'plan:'+encodeURIComponent(name)
export function get(key) {
  try { return memory.get(key) ?? localStorage.getItem(key) } catch { return memory.get(key) }
}
export function set(key,value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key,value)
    memory.delete(key)
  } catch {
    if (value === null) memory.delete(key)
    else memory.set(key,value)
  }
}

export function session(name, onChange) {
  const prefix = namespace+encodeURIComponent(name)+':'
  const cache = prefix+'profile'
  const outbox = prefix+'event:'
  let profile = empty()
  try {
    const saved = JSON.parse(get(cache))
    if (saved?.lines && Number.isInteger(saved.rating)) profile = saved
  } catch { /* A damaged summary can be reloaded from the server. */ }
  let busy = false, retry, closed = false, failures = 0

  function pending() {
    const keys = new Set(memory.keys())
    try { for (const key of Object.keys(localStorage)) keys.add(key) } catch {}
    return [...keys].filter(k => k.startsWith(outbox)).sort()
      .map(k => ({key:k,event:JSON.parse(get(k))})).filter(item => item.event)
  }

  async function sync() {
    if (closed || busy) return
    clearTimeout(retry)
    busy = true
    const saved = pending().slice(0,64)
    const abort = new AbortController()
    const timeout = setTimeout(()=>abort.abort(),8000)
    onChange(profile, 'saving')
    try {
      const response = await fetch('./api.php',{
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name, events:saved.map(({event:{preview,...move}})=>move)}),
        signal:abort.signal, keepalive:true
      })
      if (!response.ok) throw Error('sync')
      const data = await response.json()
      if (typeof data.rating !== 'number' || !data.lines) throw Error('sync')
      for (const item of saved) set(item.key,null)
      if (data.revision >= profile.revision) {
        profile = data
        set(cache,JSON.stringify(profile))
      }
      failures = 0
      if (!closed) {
        onChange(profile,'saved')
        if (pending().length) retry = setTimeout(sync,0)
      }
    } catch {
      if (!closed) {
        onChange(profile,memory.size ? 'volatile' : 'queued')
        retry = setTimeout(sync, Math.min(30000, 1200*2**failures++))
      }
    } finally {
      clearTimeout(timeout)
      busy = false
    }
  }

  function record(event) {
    set(outbox+event.round+':'+String(event.seq).padStart(10,'0'), JSON.stringify(event))
    sync()
  }
  const pendingPuzzles = () => pending().map(item=>item.event).filter(e=>e.mode==='puzzle')
  return {sync, record, pendingPuzzles, close:()=>{closed=true; clearTimeout(retry)}}
}
