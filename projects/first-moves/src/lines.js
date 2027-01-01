import { continuations } from './continuations.js'

// Stable ids and ply numbers are part of the save format. Add lines, never reorder their moves.
export const lines = [
  ['italian', 'Italian Game', 'Giuoco Piano', 1,
    'e4 e5 Nf3 Nc6 Bc4 Bc5',
    'Both bishops aim at the pawns beside the enemy king. Those pawns start with only the king defending them.'],
  ['four', 'Four Knights Game', 'Classical setup', 1,
    'e4 e5 Nf3 Nc6 Nc3 Nf6',
    'Knights first. All four jump toward the center before either bishop comes out.'],
  ['scotch', 'Scotch Game', 'Schmidt variation', 1,
    'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6',
    'White opens the center early and recaptures with a knight. Black brings out a knight to attack e4.'],
  ['london', 'London System', 'Accelerated setup', 1,
    'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5',
    'Bring the dark-squared bishop outside the pawn chain before playing e3. Black challenges d4 from the side.'],
  ['queens', 'Queen’s Gambit', 'Declined', 1,
    'd4 d5 c4 e6 Nc3 Nf6',
    'White offers the c-pawn to pull Black away from the center. Black holds d5 with a pawn instead.'],
  ['french', 'French Defense', 'Advance variation', 1,
    'e4 e6 d4 d5 e5 c5',
    'White gains space by pushing past d5. Black attacks the base of the pawn chain on d4.'],
  ['caro', 'Caro-Kann Defense', 'Advance variation', 1,
    'e4 c6 d4 d5 e5 Bf5',
    'Black prepares d5 with the c-pawn, leaving a clear path for the light-squared bishop.'],
  ['sicilian', 'Sicilian Defense', 'Open Sicilian', 1,
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6',
    'Black trades a side pawn for a central pawn. White gets active pieces and Black pressures e4.'],
  ['scandi', 'Scandinavian Defense', 'Queen to a5', 1,
    'e4 d5 exd5 Qxd5 Nc3 Qa5',
    'White brings out a knight with an attack on the queen. The queen slides to the edge, eyeing the king.'],
  ['spanish', 'Ruy Lopez', 'Closed variation', 2,
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7',
    'White pressures the knight guarding e5 and then castles. Black develops while asking the bishop to retreat.'],
  ['english', 'English Opening', 'Symmetrical variation', 1,
    'c4 c5 Nc3 Nc6 g3 g6',
    'Mirror the c-pawn, knight and g-pawn. Both sides are ready to put a bishop on a long diagonal.'],
  ['reti', 'Réti Opening', 'Gambit accepted', 1,
    'Nf3 d5 c4 dxc4 e3 Nf6',
    'White invites Black to take on c4 and clears a path for the bishop to win the pawn back.'],
  ['vienna', 'Vienna Game', 'Stanley variation', 1,
    'e4 e5 Nc3 Nf6 Bc4 Nc6',
    'The queen’s knight guards e4 first, leaving the f-pawn free to move. The bishop bears down on f7.'],
  ['petrov', 'Petrov’s Defense', 'Main line', 2,
    'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4',
    'Black counterattacks e4. Chase the white knight away with the d-pawn before taking the pawn back.'],
  ['slav', 'Slav Defense', 'Quiet variation', 2,
    'd4 d5 c4 c6 Nf3 Nf6 e3 Bf5',
    'The c-pawn backs up d5 while the light-squared bishop has room to escape before e6.'],
  ['dutch', 'Dutch Defense', 'Kingside fianchetto', 2,
    'd4 f5 g3 Nf6 Bg2 g6 Nf3 Bg7 O-O O-O',
    'Black grabs control of e4 with the f-pawn. Both sides tuck a bishop beside their king and castle.'],
  ['pirc', 'Pirc Defense', 'Classical setup', 2,
    'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O',
    'White builds a broad center. Black aims a bishop at it from g7 and castles early.'],
  ['kings', 'King’s Gambit', 'Accepted · Traditional', 2,
    'e4 e5 f4 exf4 Nf3 g5 Bc4 Bg7',
    'White offers the f-pawn for speed and space. Black protects the extra pawn and develops the bishop.'],
  ['accepted', 'Queen’s Gambit', 'Accepted', 2,
    'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5',
    'Black takes on c4. White opens the bishop’s diagonal with e3, then recovers the pawn.'],
  ['nimzo', 'Nimzo-Indian Defense', 'Classical defense', 2,
    'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5',
    'The bishop on b4 pins the knight to the king. White develops quietly while Black challenges the center.'],
  ['kid', 'King’s Indian Defense', 'Orthodox variation', 3,
    'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6',
    'White claims space with three pawns. Black castles behind the bishop and strikes back with e5.'],
  ['grunfeld', 'Grünfeld Defense', 'Exchange variation', 3,
    'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7',
    'Black invites a large pawn center and then eyes d4 with the bishop on g7.'],
  ['dragon', 'Sicilian Defense', 'Dragon variation', 3,
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7',
    'Black’s bishop takes the long diagonal. White guards the central knight and prepares to bring out the queen.'],
  ['najdorf', 'Sicilian Defense', 'Najdorf · English Attack', 3,
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6',
    'Black takes away b5 before advancing in the center. The knight retreats to b3, leaving both bishops active.'],
].map(([id, name, variation, level, moves, idea]) => ({
  id, name, variation, level, moves: moves.split(' '), idea
}))

// Share the exact opening prefix, but give each continuation its own history.
// Keep the two previously published Sicilian IDs and all their moves unchanged.
for (const [parent,entries] of Object.entries(continuations)) {
  const base = lines.find(line=>line.id===parent)
  for (const [i,[slug,variation,tail,idea,cues]] of entries.entries()) {
    const moves = [...base.moves, ...tail.split(' ')]
    lines.push({id:parent+'-'+slug, name:base.name, parent, variation,
      level:i===0?2:3, moves, idea, cues, prefix:base.moves.length})
  }
}
for (const id of ['dragon','najdorf']) {
  const line = lines.find(l=>l.id===id)
  line.parent = 'sicilian'
  line.prefix = lines.find(l=>l.id==='sicilian').moves.length
}

// A branch can share additional moves with the first continuation. Its first
// different move tells us which color must respond and where review ends.
for (const line of lines.filter(l=>l.parent && l.level===3)) {
  const main = lines.find(l=>l.parent===line.parent && l.level===2)
  line.fork = line.moves.findIndex((san,ply)=>main.moves[ply]!==san)
  if (line.fork<line.prefix || line.fork>=main.moves.length) throw Error('Invalid branch: '+line.id)
  line.responding = line.fork%2===1 ? 'w' : 'b'
}
