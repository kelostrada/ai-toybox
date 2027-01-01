import { language, t } from './i18n.js'
import { polishLine } from './openings.pl.js'

export const describe = line => language==='pl' ? polishLine(line) : line
export const color = side => t(side==='w'?'white':'black')
export const playing = side => t(side==='w'?'asWhite':'asBlack')

// Some lesson titles name the exact move. Give enough context to tell
// branches apart without printing the answer above the board.
const goals = {
  'london-queen':['Pressure on b2','Nacisk na b2'],
  'london-capture':['Queenside exchange','Wymiana na skrzydle hetmańskim'],
  'italian-counters':['Support the center','Wzmocnienie centrum'],
  'english-castle':['King safety','Bezpieczeństwo króla'],
  'french-pressure':['Pressure on the pawn chain','Nacisk na łańcuch pionów'],
  'scotch-pin':['Bishop pin','Związanie gońcem'],
  scandi:['Queen retreat','Odwrót hetmana'],
  caro:['Space in the center','Przestrzeń w centrum'],
  nimzo:['Classical setup','Ustawienie klasyczne']
}
export function drillLabel(line) {
  return goals[line.id]?.[language==='pl'?1:0] || describe(line).variation
}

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
