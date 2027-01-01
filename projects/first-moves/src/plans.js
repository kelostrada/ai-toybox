import { byId, statsFor, priority, mastered } from './training.js'
import { routes, shared } from './study-lines.js'
import { londonBranches } from './london.js'

// Show six different second moves before repeating the basic setup in the
// longer triangle lesson. Weave further early replies into the old course.
const londonStart=['london','lon-knight-f5','lon-take','lon-mirror','lon-bg4','lon-quiet','london-triangle']
function londonOrder(ids) {
  const added=new Set(londonBranches.map(([id])=>id))
  const rest=ids.filter(id=>!londonStart.includes(id))
  const short=rest.filter(id=>added.has(id)), longer=rest.filter(id=>!added.has(id))
  return [...londonStart,...short.flatMap((id,i)=>longer[i]?[id,longer[i]]:[id]),...longer.slice(short.length)]
}

export const plans = Object.fromEntries(Object.entries(routes).map(([id,ids])=>{
  const side=id==='solid'?'b':'w'
  const lines=(id==='london'?londonOrder(ids):ids).map(key=>byId.get(key))
  return [id,{id,side,lines,initial:id==='london'?londonStart.length:2}]
}))

// Each shortcut starts after 1.d4 d5 2.Bf4 and a chosen Black reply.
// Cover each different third move once before returning to the full plan.
export const replyStep=2
export const londonReplies=new Map()
for(const line of plans.london.lines) {
  if(line.moves[1]!=='d5') continue
  const san=line.moves[3]
  if(!londonReplies.has(san)) londonReplies.set(san,[])
  const group=londonReplies.get(san)
  if(!group.some(l=>l.moves[5]===line.moves[5])) group.push(line)
}

export function nextReply(line) {
  const group=londonReplies.get(line.moves[3])
  const index=group?.indexOf(line)??-1
  if(index>=0) return group[index+1]
}

// The first lessons show the foundation. Completing another lesson
// unassisted (or walking through it twice) introduces one more reply.
// Studying a distant branch manually never drops the earlier lessons.
export function planProgress(plan,profile) {
  const {lines,side}=plan
  const confident=line=>statsFor(profile,line,side)?.clean>0
  let size=plan.initial
  for(let i=0;i<size && size<lines.length;i++) {
    if(confident(lines[i]) || statsFor(profile,lines[i],side)?.learned>=2) size++
  }
  return {active:lines.slice(0,size),clean:lines.filter(confident).length}
}

export function planPick(plan,profile,recent=[],random=Math.random) {
  const {active}=planProgress(plan,profile)
  const stats=line=>statsFor(profile,line,plan.side)
  let pool=active.filter(l=>l.id!==recent[0])
  if(plan===plans.london) {
    // Two different lines may start with the same four plies. Prefer a
    // fresh position before move three, even when skipping a lesson.
    const seen=recent.slice(0,3).map(id=>byId.get(id)).filter(Boolean)
    const varied=pool.filter(line=>!seen.some(last=>shared(last.moves,line.moves)>=4))
    if(varied.length) pool=varied
  }
  const learning=pool.filter(l=>!mastered(stats(l)))
  const review=pool.filter(l=>mastered(stats(l)))
  const options=review.length && (!learning.length || random()<.1)?review:learning
  // Introduce new replies in teaching order. Keep returning to difficult
  // positions between new branches, especially when several are in play.
  const untried=options.find(l=>!stats(l)?.completed)
  const firstAlternate=plan===plans.london && untried===plan.lines[1]
  if(untried && (!recent.length || firstAlternate || random()<.7)) return untried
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
