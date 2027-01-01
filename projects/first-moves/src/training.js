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
export const total = (profile, field) => Object.values(profile.lines).reduce((sum,s) => sum+s[field],0)
export const percent = (hits, tests) => tests ? Math.round(100*hits/tests)+'%' : '—'
export const statsFor = (profile,line,side) => profile.lines[line.id+'.'+side]
export const mastered = s => s && s.clean >= 2 && s.strength >= .82
export const unlocked = p => total(p, 'clean') >= 12 ? 3 : total(p, 'clean') >= 3 ? 2 : 1

export function pick(pool, profile, side, recent = [], random = Math.random) {
  const unlockedPool = pool.filter(line => line.level <= unlocked(profile))
  const options = unlockedPool.length ? unlockedPool : pool
  const weights = options.map(line => {
    const s = statsFor(profile, line, side)
    const days = s ? Math.max(0, Date.now()/1000-s.last)/86400 : 0
    const weight = !s ? 1 : mastered(s) ? .09 : .25 + 4*(1-s.strength)**2
    const again = recent.indexOf(line.id)
    return (weight + Math.min(.65, days/10)) * (again === 0 ? .08 : again > 0 ? .5 : 1)
  })
  let ticket = random() * weights.reduce((sum,n) => sum+n, 0)
  return options.find((line,i) => (ticket -= weights[i]) <= 0) || options.at(-1)
}

export function compatible(chess) {
  const played = chess.history()
  return repertoire.filter(line => played.every((san,i) => line.moves[i] === san))
}

export const roles = {p:'pawn', n:'knight', b:'bishop', k:'king', q:'queen', r:'rook'}
export const color = side => side === 'w' ? 'White' : 'Black'
export const instruction = move => move.san.startsWith('O-O')
  ? 'Castle by moving your king from '+move.from+' to '+move.to+'. The rook follows.'
  : (move.san.includes('x')?'Capture with':'Move')+' the '+roles[move.piece]+' from '+move.from+' to '+move.to+'.'
