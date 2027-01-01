import { language } from './i18n.js'
import { describe } from './chess-text.js'
import { purposePL, specialPL } from './coaching.pl.js'
import { studyCue } from './study-coaching.js'

// Memory cues describe the purpose of this move in these positions.
// Use a line-specific cue when the same pair of squares has a different story.
const purpose = {
  e2e4: 'Claim the center and open the diagonal for your bishop.',
  e7e5: 'Match White in the center and free your bishop.',
  g1f3: 'Develop a knight that controls d4 and e5.',
  b8c6: 'Bring out a knight to protect e5.',
  f1c4: 'Aim your bishop at f7, guarded only by the king.',
  f8c5: 'Point your bishop at f2, White’s vulnerable pawn.',
  b1c3: 'Use a knight to control d5 and e4.',
  g8f6: 'Bring out a knight to control e4 and d5.',
  d2d4: 'Take space and open the diagonal for your dark-squared bishop.',
  e5d4: 'Trade central pawns before yours gets taken.',
  f3d4: 'Recapture with a knight to put it in the center.',
  d7d5: 'Stake a claim in the center and control e4.',
  c1f4: 'Get the bishop out before your e-pawn blocks it in.',
  e2e3: 'Open the light-squared bishop’s diagonal.',
  e7e6: 'Back up d5 and make room for the dark-squared bishop.',
  c7c5: 'Challenge d4 from the side with a pawn.',
  c2c4: 'Put pressure on d5 from the side.',
  e4e5: 'Push past the pawn on d5 to gain space.',
  c7c6: 'Support d5 while keeping your light-squared bishop free.',
  c8f5: 'Get the bishop outside the pawn chain before playing e6.',
  d7d6: 'Guard e5 and open a path for your light-squared bishop.',
  c5d4: 'Trade a flank pawn for a central pawn.',
  e4d5: 'Take the pawn to tempt Black’s queen out early.',
  d8d5: 'Recover the pawn with your queen.',
  d5a5: 'Retreat the queen and put pressure on the knight on c3.',
  f1b5: 'Pressure the knight that protects e5.',
  a7a6: 'Use a pawn to chase the bishop off b5.',
  b5a4: 'Retreat one square and keep an eye on c6.',
  e1g1: 'Tuck the king away and bring the rook toward the center.',
  f8e7: 'Develop the bishop to make castling possible.',
  g2g3: 'Clear a square for your bishop on the long diagonal.',
  g7g6: 'Make room for a bishop beside your king.',
  d5c4: 'Accept the offered pawn. White will need time to regain it.',
  f3e5: 'Capture the undefended pawn with your knight.',
  e5f3: 'Return the knight to safety, ready to defend your king.',
  f6e4: 'Recover the pawn now that White’s knight has retreated.',
  f7f5: 'Control e4 with the pawn in front of your bishop.',
  f1g2: 'Put the bishop on the long diagonal toward a8.',
  f8g7: 'Aim your bishop down the long diagonal toward a1.',
  e8g8: 'Put the king behind its pawns and activate the rook.',
  f1e2: 'Clear the way to castle without exposing your bishop.',
  f2f4: 'Offer a pawn to draw Black away from the center.',
  e5f4: 'Accept the gambit by taking the offered pawn.',
  g7g5: 'Use a pawn to protect the extra pawn on f4.',
  f8b4: 'Pin the knight so it can’t move without exposing the king.',
  f1d3: 'Develop the bishop toward Black’s castled king.',
  c4d5: 'Use your c-pawn to remove a central pawn.',
  f6d5: 'Recapture with the knight and attack c3.',
  d5c3: 'Trade the threatened knight for White’s knight.',
  b2c3: 'Recapture toward the center to support d4.',
  c1e3: 'Support the knight on d4 and free the back rank.',
  d4b3: 'Retreat the attacked knight to the queenside.',
  c8e6: 'Develop the bishop and take control of d5.'
}
const special = {
  scotch: {4:'Break open the center with your d-pawn.'},
  petrov: {3:'Counterattack the pawn on e4 instead of defending e5.',5:'Drive the knight away before taking on e4.'},
  london: {4:'Build a solid chain behind the pawn on d4.'},
  english: {3:'Mirror the knight and take aim at d4.'},
  scandi: {4:'Attack the queen while developing a knight.'},
  queens: {3:'Decline the gambit by protecting your central pawn.'},
  french: {1:'Prepare to push the d-pawn, supported by the e-pawn.',5:'Attack the base of White’s pawn chain.'},
  accepted: {8:'Win the pawn back with your light-squared bishop.'},
  kid: {6:'Build a broad center with three pawns.',11:'Challenge d4 now that your king is safe.',13:'Add a second attacker to the fight for d4.'},
  grunfeld: {5:'Strike in the center before White plays e4.',8:'Chase away the knight on d5 with a pawn.'},
  najdorf: {9:'Stop a piece from landing on b5.',11:'Drive the knight away from d4.'}
}

export function why(line,ply) {
  if (line.study) {
    const cue = studyCue(line,ply)
    if (cue) return cue[language==='pl'?1:0]
  }
  if (line.cues && ply>=line.prefix) return describe(line).cues[ply-line.prefix]
  const overrides = language==='pl' ? specialPL : special
  const defaults = language==='pl' ? purposePL : purpose
  return overrides[line.id]?.[ply] ?? overrides[line.parent]?.[ply] ?? defaults[line.plies[ply].lan]
}
