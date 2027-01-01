import { byId, statsFor, priority, mastered } from './training.js'
import { routes, shared } from './study-lines.js'

export const plans = Object.fromEntries(Object.entries(routes).map(([id,ids])=>{
  const side=id==='solid'?'b':'w'
  const lines=ids.map(key=>byId.get(key))
  return [id,{id,side,lines}]
}))

// The first two lessons show the foundation. Completing another lesson
// unassisted (or walking through it twice) introduces one more reply.
// Studying a distant branch manually never drops the earlier lessons.
export function planProgress(plan,profile) {
  const {lines,side}=plan
  const confident=line=>statsFor(profile,line,side)?.clean>0
  let size=2
  for(let i=0;i<size && size<lines.length;i++) {
    if(confident(lines[i]) || statsFor(profile,lines[i],side)?.learned>=2) size++
  }
  return {active:lines.slice(0,size),clean:lines.filter(confident).length}
}

export function planPick(plan,profile,recent=[],random=Math.random) {
  const {active}=planProgress(plan,profile)
  const stats=line=>statsFor(profile,line,plan.side)
  const pool=active.filter(l=>l.id!==recent[0])
  const learning=pool.filter(l=>!mastered(stats(l)))
  const review=pool.filter(l=>mastered(stats(l)))
  const options=review.length && (!learning.length || random()<.1)?review:learning
  // Introduce new replies in teaching order. Keep returning to difficult
  // positions between new branches, especially when several are in play.
  const untried=options.find(l=>!stats(l)?.completed)
  if(untried && (!recent.length || random()<.7)) return untried
  const weights=options.map(l=>priority(stats(l))*(recent.includes(l.id)?.5:1))
  let draw=random()*weights.reduce((sum,w)=>sum+w,0)
  return options.find((l,i)=>(draw-=weights[i])<=0) || options.at(-1)
}

// The longest familiar prefix may end at the end of a shorter lesson.
// Only signal a change when the opponent really plays a different move.
export function decision(plan,line) {
  const before=plan.lines.slice(0,plan.lines.indexOf(line))
  let fork=-1,previous
  for(const other of before) {
    const common=shared(line.moves,other.moves)
    if(common>fork || (common===fork && !previous)) {
      fork=common
      previous=other.moves[common]
    }
  }
  return {fork:Math.max(fork,0),previous}
}
