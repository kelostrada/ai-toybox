import { language, t } from './i18n.js'
import { polishLine } from './openings.pl.js'

export const describe = line => language==='pl' ? polishLine(line) : line
export const color = side => t(side==='w'?'white':'black')
export const playing = side => t(side==='w'?'asWhite':'asBlack')

// Keep canonical SAN for the engine and UCI for storage. Only localize the display.
const initials = {N:'S', B:'G', R:'W', Q:'H'}
export function notation(san) {
  return language==='pl' ? san.replace(/[NBRQ]/g,letter=>initials[letter]) : san
}

const pieces = {
  en:{p:'pawn', n:'knight', b:'bishop', k:'king', q:'queen', r:'rook'},
  pl:{p:'pion', n:'skoczek', b:'goniec', k:'król', q:'hetman', r:'wieża'}
}
export function squareLabel(key,piece) {
  if (!piece) return key
  const role = pieces[language][piece.type]
  let shade = color(piece.color)
  if (language==='pl') shade = (piece.color==='w'?'biał':'czarn')+(piece.type==='r'?'a':'y')
  return key+' '+shade+' '+role
}
export function instruction(move) {
  const role = pieces[language][move.piece]
  const label = move.san.startsWith('O-O') ? (language==='pl'?'Roszada · Król':'Castle · King') :
    role[0].toUpperCase()+role.slice(1)
  return label+' '+move.from+' → '+move.to
}
