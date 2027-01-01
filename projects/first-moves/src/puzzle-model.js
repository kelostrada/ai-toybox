export const levelCount = 36
export const perChapter = 6
export const chapterOf = level => Math.floor((level-1)/perChapter)
export const quota = level => level<=11 ? 4 : 6
export const levelResult = (stats,level) => stats?.levels?.['L'+level]
export const earned = (stats,level) => Math.min(levelResult(stats,level)?.seen.length || 0,quota(level))
export const passed = (stats,level) => earned(stats,level) === quota(level)
export const levels = Array.from({length:levelCount},(_,i)=>i+1)
export const completed = stats => levels.filter(n=>passed(stats,n)).length
export const xp = stats => ((stats?.solved || 0)+(stats?.clean || 0))*5
export const nextLevel = (stats,after=0) =>
  [...levels.slice(after),...levels.slice(0,after)].find(n=>!passed(stats,n)) || levelCount
export const resumeLevel = stats => stats.latest && !passed(stats,stats.latest) ? stats.latest : nextLevel(stats,stats.latest)

// A pending puzzle can open the next level even on a delayed connection.
// Always project onto the last server snapshot. Discard local previews as
// soon as the server acknowledges the queue, including after reload.
export function puzzleStats(saved,events=[]) {
  const stats = saved ? structuredClone(saved) :
    {solved:0,clean:0,correct:0,mistakes:0,hints:0,streak:0,best:0,review:[],levels:{}}
  for(const {line,preview} of events) {
    const [key,id] = line.split(':')
    stats.latest=Number(key.slice(1))
    const item = stats.levels[key] ??= {solved:0,clean:0,correct:0,mistakes:0,hints:0,seen:[]}
    const field = preview==='hint'?'hints':preview==='wrong'?'mistakes':'correct'
    stats[field]++
    item[field]++
    if(field!=='correct') {
      stats.streak=0
      stats.review=[...new Set([...stats.review,line])].slice(-80)
    } else if (preview==='clean' || preview==='solved') {
      stats.solved++
      item.solved++
      if(!item.seen.includes(id)) item.seen.push(id)
      if(preview==='clean') {
        stats.clean++
        item.clean++
        stats.best=Math.max(stats.best,++stats.streak)
        stats.review=stats.review.filter(v=>v!==line)
      }
    }
  }
  return stats
}

export function choosePuzzle(level,pack,stats,recent=[],random=Math.random) {
  const s = levelResult(stats,level)
  const seen = new Set(s?.seen)
  const all = Object.keys(pack).sort((a,b)=>pack[a][3]-pack[b][3])
  const fresh = all.filter(id=>!seen.has(id))
  const pool = fresh.length ? fresh : all.filter(id=>!recent.includes('L'+level+':'+id))
  if (level<=11 && fresh.length) {
    // The first exercises teach the rule before adding harder cases.
    // Avoid showing a color mirror of the last exercise straight away.
    const order = [0,3,4,7,8,11,1,2,5,6,9,10].map(i=>'r'+String(i).padStart(2,'0'))
    return order.find(id=>!seen.has(id) && !recent.includes('L'+level+':'+id)) ||
      order.find(id=>!seen.has(id) && recent[0]!=='L'+level+':'+id) || order.find(id=>!seen.has(id))
  }
  // Prefer easier boards first. Unlock harder bands as unassisted solves
  // accumulate, and keep drawing from the entire pack once it is exhausted.
  const band = Math.min(4,1+Math.floor((s?.clean || 0)/3))
  const choices = fresh.length && level>11 ? all.slice(0,60*band).filter(id=>!seen.has(id)) : pool
  const unplayed = choices.filter(id=>!recent.includes('L'+level+':'+id))
  const options = unplayed.length ? unplayed : choices.length ? choices : pool.length ? pool : all
  return options[Math.floor(random()*options.length)]
}

// Endless practice begins with simple tactics. A new motif enters the draw
// after every six clean wins, or when the player studies it on the map.
export function mixedLevel(stats,previous,random=Math.random) {
  const wins=levels.slice(11).reduce((sum,n)=>sum+(levelResult(stats,n)?.clean || 0),0)
  let total=0
  const pool=levels.filter(n=>n>=12 && n!==previous && (n<=15+Math.floor(wins/6) || levelResult(stats,n)))
  const weights=pool.map(n=>{
    const {solved=0,clean=0,mistakes=0,hints=0}=levelResult(stats,n)||{}
    total+=1+(solved-clean+Math.min(solved+1,mistakes+hints))/(solved+1)
    return total
  })
  const draw=random()*total
  return pool[weights.findIndex(w=>draw<w)]
}

export function unpack(level,key,record) {
  const [fen,lead,line,rating,decisions] = record
  const side = (fen.split(' ')[1]==='w')!==!!lead?'w':'b'
  return {level, key, id:'L'+level+':'+key, fen, lead, moves:line.split(' '), rating, side,
    answers:decisions.map(([,valid])=>valid.split(' '))}
}
