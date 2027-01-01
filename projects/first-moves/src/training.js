import { Chess } from 'chess.js'
import { lines } from './lines.js'

export const repertoire = lines.map(line => {
  const chess = new Chess()
  return {...line, plies: line.moves.map(san => {
    const { from, to, lan, piece } = chess.move(san)
    return { from, to, lan, piece, san }
  })}
})

export const empty = () => ({lines:{}, rating:300, revision:0})
export const total = (profile, field) => Object.values(profile.lines).reduce((sum,s) => sum+(s[field] || 0),0)
export const percent = (hits, tests) => tests ? Math.round(100*hits/tests)+'%' : '—'
export const statsFor = (profile,line,side) => profile.lines[line.id+'.'+side]
export const mastered = s => s && s.clean >= 2 && s.strength >= .82
// The sequence determines which opening joins next. It is independent of the
// order of the book, the player's rating and how often they repeat one line.
const sequence = [
  'italian', 'four', 'london', 'queens', 'french',
  'caro', 'scotch', 'scandi', 'sicilian', 'vienna', 'english', 'reti',
  'spanish', 'slav', 'petrov', 'accepted', 'pirc', 'nimzo', 'dutch', 'kings',
  'kid', 'grunfeld'
]
const byId = new Map(repertoire.map(line=>[line.id,line]))
export const curriculum = sequence.map(id=>byId.get(id))
export const opening = line => line.parent ? byId.get(line.parent) : line
export const familyId = id => byId.get(id)?.parent || id
const continuations = new Map()
for (const base of curriculum) {
  const paths = repertoire.filter(l=>l.parent===base.id).sort((a,b)=>a.level-b.level)
  continuations.set(base.id,paths)
}

export const followUps = line => continuations.get(opening(line).id)
export function lessons(profile,base,side) {
  const [main,...branches] = followUps(base)
  const basic = statsFor(profile,base,side)
  if (!main || !basic || basic.clean<2 || basic.strength<.70) return [base]
  const deeper = statsFor(profile,main,side)
  if (!deeper?.clean || deeper.strength<.60) return [base,main]
  // Prefer branches that change the opponent's move. The Sicilian alternatives
  // both change Black's fifth move, so Black practices those by name.
  const replies = branches.filter(line=>line.responding===side)
  return [base,main,...(replies.length ? replies : branches)]
}

export function followUp(profile,line,side) {
  const [base,main,...branches] = lessons(profile,opening(line),side)
  if (line===base) return main
  if (line===main) return branches.find(l=>!mastered(statsFor(profile,l,side))) || branches[0]
}

export const cleanCount = (profile,line) => ['w','b'].reduce(
  (sum,side)=>sum+(statsFor(profile,line,side)?.clean || 0),0)
export const starterCount = 5

export function rotation(profile) {
  const active = curriculum.slice(0,starterCount)
  const ready = line => cleanCount(profile,line)>=2
  let count = active.filter(ready).length
  // Count only openings already introduced. Manual picks can't skip the starters.
  while (count>=active.length-1 && active.length<curriculum.length) {
    const next = curriculum[active.length]
    active.push(next)
    if (ready(next)) count++
  }
  const next = curriculum[active.length]
  const previews = curriculum.slice(active.length,active.length+3)
    .filter(l=>l.level<=active.at(-1).level && l.level<3)
  return {active, count, next, previews, target:active.length-1}
}

export function priority(stats, now = Date.now()/1000) {
  if (!stats?.tests) return 1
  const age = Math.max(0, now - stats.last)/86400
  const due = Math.min(.8, age/10)
  return (mastered(stats) ? .08 : .25 + 4*(1-stats.strength)**2) + due
}

export function pick(pool, profile, side, recent = [], random = Math.random) {
  const {active,previews} = rotation(profile)
  const regular = active.filter(line=>pool.includes(line))
  const surprises = previews.filter(line=>pool.includes(line) && !recent.includes(line.id))
  // A requested first move outside the course is always playable. Start
  // with the shortest matching line rather than a difficult variation.
  if (!regular.length) return [...pool].sort((a,b)=>a.moves.length-b.moves.length || a.level-b.level)[0]
  if (surprises.length && !previews.some(l=>l.id===recent[0]) && random()<.10) {
    return surprises[Math.floor(random()*surprises.length)]
  }
  const mixed = regular.filter(line=>line.id!==familyId(recent[0]))
  const families = mixed.length ? mixed : regular
  const candidates = families.flatMap(base=>lessons(profile,base,side)).filter(line=>pool.includes(line))
  const reviews = candidates.filter(line => mastered(statsFor(profile,line,side)))
  const practice = candidates.filter(line => !reviews.includes(line))
  const options = reviews.length && (!practice.length || random() < .10) ? reviews : practice
  const weights = options.map(line => {
    const weight = priority(statsFor(profile, line, side))
    return weight * (recent.some(id=>familyId(id)===opening(line).id) ? .4 : 1)
  })
  let ticket = random() * weights.reduce((sum,n) => sum+n, 0)
  return options.find((line,i) => (ticket -= weights[i]) <= 0) || options.at(-1)
}

export function recommended(profile, colorPreference) {
  const sides = ['w','b'].includes(colorPreference) ? [colorPreference] : ['w','b']
  const {active} = rotation(profile)
  const options = active.flatMap(base => sides.flatMap(side =>
    lessons(profile,base,side).map(line=>({line,side,stats:statsFor(profile,line,side)}))))
  const known = options.filter(({stats}) => stats?.tests && !mastered(stats) && stats.first < stats.tests)
  const weak = known.sort((a,b) => priority(b.stats)-priority(a.stats))[0]
  if (weak && (weak.stats.strength < .8 || priority(weak.stats) > 1)) return weak
  const next = options.filter(({stats}) => !stats?.tests)
  return next.find(({stats})=>stats?.learned) || next.find(({line})=>line.parent) || next[0] || weak ||
    options.sort((a,b) => priority(b.stats)-priority(a.stats))[0]
}

export function compatible(chess) {
  const played = chess.history()
  return repertoire.filter(line => played.every((san,i) => line.moves[i] === san))
}

export const roles = {p:'pawn', n:'knight', b:'bishop', k:'king', q:'queen', r:'rook'}
export const color = side => side === 'w' ? 'White' : 'Black'
export const instruction = move => {
  const role = roles[move.piece]
  const label = move.san.startsWith('O-O') ? 'Castle · King' : role[0].toUpperCase()+role.slice(1)
  return label+' '+move.from+' → '+move.to
}
