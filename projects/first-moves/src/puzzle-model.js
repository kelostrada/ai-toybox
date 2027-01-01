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

// A pending puzzle can open the next level even on a delayed connection.
// Always project onto the last server snapshot. Discard local previews as
// soon as the server acknowledges the queue, including after reload.
export function puzzleStats(saved,events=[]) {
  const stats = saved ? structuredClone(saved) :
    {solved:0,clean:0,correct:0,mistakes:0,hints:0,streak:0,best:0,review:[],levels:{}}
  for(const {line,preview} of events) {
    const [key,id] = line.split(':')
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
  const choices = fresh.length && level>11 ? pool.filter(id=>all.indexOf(id)<60*band) : pool
  const options = choices.length ? choices : pool.length ? pool : all
  return options[Math.floor(random()*options.length)]
}

export function unpack(level,key,record) {
  const [fen,lead,line,rating,decisions] = record
  const side = (fen.split(' ')[1]==='w')!==!!lead?'w':'b'
  return {level, key, id:'L'+level+':'+key, fen, lead, moves:line.split(' '), rating, side,
    answers:decisions.map(([,valid])=>valid.split(' '))}
}
