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
export const unlocked = p => total(p, 'clean') >= 12 ? 3 : total(p, 'clean') >= 3 ? 2 : 1

export function priority(stats, now = Date.now()/1000) {
  if (!stats?.tests) return 1
  const age = Math.max(0, now - stats.last)/86400
  const due = Math.min(.8, age/10)
  return (mastered(stats) ? .08 : .25 + 4*(1-stats.strength)**2) + due
}

export function pick(pool, profile, side, recent = [], random = Math.random) {
  const level = unlocked(profile)
  const unlockedPool = pool.filter(line => line.level <= level)
  // An explicit choice in Discover may only have advanced continuations.
  const eligible = unlockedPool.length ? unlockedPool : pool
  const mixed = eligible.filter(line => line.id !== recent[0])
  const candidates = mixed.length ? mixed : eligible
  const reviews = candidates.filter(line => mastered(statsFor(profile,line,side)))
  const practice = candidates.filter(line => !reviews.includes(line))
  const options = reviews.length && (!practice.length || random() < .10) ? reviews : practice
  const weights = options.map(line => {
    const weight = priority(statsFor(profile, line, side))
    return weight * (recent.includes(line.id) ? .4 : 1)
  })
  let ticket = random() * weights.reduce((sum,n) => sum+n, 0)
  return options.find((line,i) => (ticket -= weights[i]) <= 0) || options.at(-1)
}

export function recommended(profile) {
  const options = repertoire.flatMap(line => ['w','b'].map(side => ({
    line,side,stats:statsFor(profile,line,side)
  })))
  const known = options.filter(({stats}) => stats?.tests && !mastered(stats) && stats.first < stats.tests)
  const weak = known.sort((a,b) => priority(b.stats)-priority(a.stats))[0]
  if (weak && (weak.stats.strength < .8 || priority(weak.stats) > 1)) return weak
  const next = options.filter(({line,stats}) => line.level <= unlocked(profile) && !stats?.tests)
  return next.find(({stats})=>stats?.learned) || next[0] || weak ||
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
