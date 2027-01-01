import { Chess } from 'chess.js'
import { repertoire, opening } from './training.js'

// A short line and its extensions can ask the exact same question. Count
// those misses together, but keep different answers at a fork separate.
export function mistakes(profile) {
  const groups = new Map()
  for (const [id,stats] of Object.entries(profile.drills || {})) {
    const [lineId,side,step] = id.split('.')
    const line = repertoire.find(l=>l.id===lineId)
    const ply = Number(step)*2+Number(side==='b')
    if (!line?.plies[ply]) continue
    const key = opening(line).id+' '+line.moves.slice(0,ply+1).join(' ')
    const item = groups.get(key) || {key,side,ply,errors:{},misses:0,tests:0,first:0}
    // Play the variation the player most recently missed, in its original color.
    if (!item.line || stats.lastMiss > item.lastMiss) {
      Object.assign(item,{line,lastMiss:stats.lastMiss,streak:stats.streak})
    }
    for (const [move,n] of Object.entries(stats.errors)) {
      item.errors[move] = (item.errors[move] || 0)+n
      item.misses += n
    }
    item.tests += stats.tests
    item.first += stats.first
    groups.set(key,item)
  }
  return [...groups.values()].sort((a,b)=>b.misses-a.misses || b.lastMiss-a.lastMiss)
}

export function nextMistake(items, recent=[], preference) {
  const preferred = items.filter(item=>item.side===preference)
  const pool = preferred.length ? preferred : items
  // Rotate through the five most frequent misses. Two unassisted answers
  // make room for the next position without losing any of the player's history.
  const rest = recent.slice(0,Math.min(4,Math.max(0,pool.length-1)))
  const available = pool.filter(item=>!rest.includes(item.key))
  return available.find(item=>item.streak<2) || available[0] || pool[0]
}

export function drillPosition({line,ply,errors}) {
  const chess = new Chess()
  for (const move of line.moves.slice(0,ply)) chess.move(move)
  const [wrong,times] = Object.entries(errors).sort((a,b)=>b[1]-a[1])[0]
  const miss = chess.moves({verbose:true}).find(m=>m.lan===wrong)?.san
  return {chess,miss,times}
}
