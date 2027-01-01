// Each group starts with a short extension. Later rows branch from that
// extension when the coach chooses a different move. Keep published IDs stable.
export const continuations = {
  italian: [
    ['quiet','Pianissimo','c3 Nf6 d3 d6',
      'The c-pawn prepares d4, but the knight on f6 attacks e4. Support e4 first and save the central push for later.',
      ['Prepare a pawn push to d4.', 'Attack e4 before White can build a big center.',
       'Support e4 and open the diagonal for the other bishop.', 'Protect e5 and let the bishop on c8 out.']],
    ['counters','Early …d6','c3 d6 d4 exd4 cxd4 Bb6 Nc3 Nf6',
      'Black spent a move on d6 instead of attacking e4. White can build a pawn center immediately and gain time against the bishop.',
      ['Prepare to challenge e5 with your d-pawn.', 'Support e5 and free your light-squared bishop.',
       'With no knight attacking e4, push d4 and hit the bishop.', 'Exchange before White can push past you.',
       'Recapture with the pawn and attack the bishop again.', 'Keep the bishop on the diagonal toward f2.',
       'Develop the knight to back up e4.', 'Bring out a knight and challenge e4.']],
    ['open','Open center','c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5',
      'White pushes d4 instead of defending e4. Black exchanges in the center and gives check before striking at both the bishop and the e-pawn.',
      ['Prepare d4 with the c-pawn.', 'Challenge e4 with the knight.',
       'Open the center by attacking e5 and the bishop.', 'Take the pawn while it attacks your bishop.',
       'Recapture toward the center with tempo.', 'Save the bishop by giving check.',
       'Block the check and offer a bishop trade.', 'Exchange bishops with another check.',
       'Recapture with the b-knight so both knights are active.', 'Fork the bishop on c4 and the pawn on e4.']]
  ],
  four: [
    ['double','Double Spanish','Bb5 Bb4 O-O O-O',
      'Both bishops pressure a knight that guards a central pawn. Both kings can now castle without disturbing the pawn structure.',
      ['Aim at the knight defending e5.', 'Mirror the pressure against the knight defending e4.',
       'Move your king to safety and bring the rook closer.', 'Castle before the center opens.']],
    ['rubinstein','Rubinstein counterattack','Bb5 Nd4 Nxd4 exd4 e5 dxc3 exf6 Qxf6 dxc3 Bc5',
      'Black jumps to d4 instead of copying the bishop move. After the knight trade, White can attack the f6-knight instead of immediately saving the one on c3.',
      ['Pressure the knight guarding e5.', 'Counterattack the bishop and knight from d4.',
       'Remove the knight that attacks two pieces.', 'Recapture and threaten the knight on c3.',
       'Counterattack the other knight before yours falls.', 'Take the knight before your own knight is taken.',
       'Take on f6 to balance the knight trades.', 'Recover the pawn and develop the queen.',
       'Clear the intruding pawn and open the d-file.', 'Aim at f2 and make castling possible.']],
    ['scotch','Scotch variation','d4 exd4 Nxd4 Bb4 Nxc6 bxc6 Bd3 d5',
      'White opens the center with d4. Black pins the c3-knight so it cannot easily defend e4, then uses the new c6-pawn to support d5.',
      ['Challenge e5 directly with a pawn.', 'Exchange pawns to open the center.',
       'Recapture with the knight that can reach d4.', 'Pin the knight that guards e4.',
       'Trade off the knight guarding the center.', 'Recapture toward the center and cover d5.',
       'Use the bishop to protect e4.', 'Attack e4 with a pawn backed by c6.']]
  ],
  london: [
    ['triangle','Pawn triangle','c3 Nc6 Nbd2 Bd6',
      'White’s pawns on c3 and e3 support d4. Black develops against d4 and offers to trade the active London bishop.',
      ['Complete the pawn triangle that supports d4.', 'Bring another attacker to d4.',
       'Use the b-knight to support the knight on f3.', 'Challenge White’s active bishop on f4.']],
    ['queen','Queen to b6','c3 Qb6 Qb3 Nc6 Nbd2 Be7',
      'The queen attacks b2 as soon as the bishop has left c1. White can defend that pawn and offer a queen trade in one move.',
      ['Use the c-pawn to secure d4.', 'Attack the b-pawn that the bishop left behind.',
       'Protect b2 and meet the queen on the same file.', 'Increase the pressure on d4.',
       'Move the b-knight toward the center.', 'Clear the last square needed for castling.']],
    ['capture','White takes on c5','dxc5 Bxc5 Bd3 O-O O-O Nc6',
      'White trades the d-pawn instead of building the triangle. Black can recapture with a bishop and finish development quickly.',
      ['Trade the d-pawn for Black’s c-pawn.', 'Win the pawn back while developing your bishop.',
       'Point the bishop at h7 and prepare to castle.', 'Secure your king behind its pawns.',
       'Castle before opening any more lines.', 'Bring your last knight toward the center.']]
  ],
  queens: [
    ['pin','Bishop pin','Bg5 Be7 e3 O-O',
      'The bishop on g5 pins the knight to Black’s queen. Black puts a bishop in the way and prepares to castle.',
      ['Pin the f6-knight to the queen.', 'Break the pin with your dark-squared bishop.',
       'Support d4 and free the light-squared bishop.', 'Castle while the center is still closed.']],
    ['cambridge','Cambridge Springs','Bg5 Nbd7 e3 c6 Nf3 Qa5 Nd2 Bb4',
      'The b-knight supports f6. The c-pawn then clears a path for the black queen to a5, where it pins the knight on c3.',
      ['Pin the knight on f6.', 'Defend f6 with the b-knight.',
       'Support d4 and open your bishop’s diagonal.', 'Make room for the queen to reach a5.',
       'Reinforce d4 with a developing move.', 'Pin the knight on c3 to the king.',
       'Block the pin on c3 with your f-knight.', 'Add pressure to the knight on c3.']],
    ['exchange','Exchange variation','cxd5 exd5 Bg5 c6 e3 Be7 Bd3 O-O',
      'White exchanges before placing the bishop on g5. Black restores the center with a pawn and backs it up with c6.',
      ['Exchange your c-pawn for the central pawn.', 'Recapture with a pawn to keep a foothold on d5.',
       'Pin the f6-knight to the queen.', 'Reinforce the new pawn on d5.',
       'Open the diagonal for the light-squared bishop.', 'Break the pin and clear the way to castle.',
       'Aim at h7 with your bishop.', 'Move the king to safety.']]
  ],
  french: [
    ['pressure','Pressure on d4','c3 Nc6 Nf3 Qb6 Be2 cxd4',
      'Black builds pressure on d4 with the c-pawn, knight and queen. White supports the pawn with c3 and Nf3, then prepares to castle.',
      ['Defend d4 with the c-pawn.', 'Bring another attacker to d4.',
       'Use your knight to defend d4 and e5.', 'Attack b2 and look down the diagonal toward d4.',
       'Prepare to castle while keeping d4 defended.', 'Exchange the c-pawn while the queen backs up d4.']],
    ['euwe','Euwe variation','c3 Nc6 Nf3 Bd7 Be2 Nge7 O-O Nf5',
      'Black develops the bishop instead of sending the queen to b6. The second knight can join the attack on d4 by way of e7 and f5.',
      ['Support the base of your pawn chain.', 'Add pressure to the pawn on d4.',
       'Bring a knight to the defense of d4.', 'Develop the light-squared bishop and connect the queenside pieces.',
       'Clear the way to castle while Black develops.', 'Start the g-knight’s journey to f5.',
       'Castle before Black attacks d4 again.', 'Bring the second knight into the attack on d4.']],
    ['space','Queenside expansion','c3 Nc6 Nf3 Qb6 a3 Bd7 b4 cxd4 cxd4 Rc8',
      'White prepares b4 to drive back the c-pawn. Black exchanges on d4 and puts a rook on the newly opened c-file.',
      ['Hold d4 with your c-pawn.', 'Add a second attacker to d4.',
       'Back up the center with your knight.', 'Pressure b2 and d4 from the side.',
       'Prepare b4 with a pawn to support it.', 'Free c8 for the rook before the c-file opens.',
       'Gain space and attack the c5-pawn.', 'Trade the threatened pawn for a central one.',
       'Rebuild the chain with a pawn on d4.', 'Put the rook on the open c-file.']]
  ],
  scotch: [
    ['pin','Pin on c3','Nxc6 bxc6 Bd3 d5 Nc3 Bb4',
      'The exchange puts a black pawn on c6 to support d5. White develops two defenders of e4, but Black can pin the knight.',
      ['Exchange knights before Black challenges yours.', 'Recapture toward the center.',
       'Support e4 and prepare to castle.', 'Challenge e4 with the pawn now backed by c6.',
       'Attack d5 and protect e4 at the same time.', 'Pin the knight that attacks your central pawn.']]
  ],
  caro: [
    ['short','Short variation','Nf3 e6 Be2 c5 O-O Nc6',
      'White develops quietly behind the advanced pawn on e5. Black challenges d4, the base of the chain.',
      ['Protect both central pawns with one knight.', 'Support the d5-pawn after developing your bishop.',
       'Make room for your king to castle.', 'Attack the base of the white pawn chain.',
       'Get your king away from the center.', 'Put a second attacker on d4.']]
  ],
  scandi: [
    ['classic','Knight outpost','d4 Nf6 Nf3 Bf5 Ne5 c6',
      'The d-pawn gives the knight a central outpost. Black opens a retreat from a5 to c7 while taking b5 away from White.',
      ['Claim the center with your remaining center pawn.', 'Bring out a knight to control e4.',
       'Develop your knight to support d4.', 'Bring the bishop outside before playing e6.',
       'Jump to the square supported by d4.', 'Cover b5 and free a retreat square for the queen.']]
  ],
  sicilian: [
    ['classic','Classical · Richter-Rauzer','Nc3 Nc6 Bg5 e6',
      'White guards e4, then attacks the knight on f6. Compare the Dragon and Najdorf replies to Nc3.',
      ['Reinforce e4 with your second knight.', 'Challenge the central knight on d4.',
       'Attack the knight on f6 before the bishop comes out.', 'Control d5 and clear e7 for your bishop.']]
  ],
  vienna: [
    ['bishops','Attack the bishop','d3 Bc5 Nf3 d6 Na4 Bb6',
      'The bishop on c5 is aiming at f2. White can use the c3-knight to chase it and try to trade for it.',
      ['Secure e4 and let your other bishop out.', 'Aim at the weak f2-pawn.',
       'Develop the knight toward the center.', 'Support e5 and open the c8-bishop’s diagonal.',
       'Send the c3-knight to attack the bishop.', 'Retreat while staying on the diagonal toward f2.']]
  ],
  english: [
    ['castle','Symmetrical · Castling','Bg2 Bg7 Nf3 Nf6 O-O O-O',
      'Both sides develop a bishop along a long diagonal. The knights then move toward the center to clear the way for castling.',
      ['Put the bishop on the long diagonal.', 'Use the square you cleared for the bishop.',
       'Control d4 and make room to castle.', 'Develop your remaining knight toward the center.',
       'Castle behind the bishop on g2.', 'Castle behind the bishop on g7.']]
  ],
  reti: [
    ['recover','Win the pawn back','Bxc4 e6 O-O c5 d4 Nc6',
      'The bishop wins back the pawn. White castles before occupying the center, then Black puts pressure on d4.',
      ['Recover the pawn while developing your bishop.', 'Clear the way for your dark-squared bishop.',
       'Place your king safely behind its pawns.', 'Use the c-pawn to control d4.',
       'Occupy d4 now that your king is safe.', 'Bring another attacker to d4.']]
  ],
  petrov: [
    ['classic','Classical attack','d4 d5 Bd3 Bd6 O-O O-O',
      'Black supports the central knight with d5. Both bishops point toward the kingside before the kings castle.',
      ['Control e5 and free your dark-squared bishop.', 'Anchor your knight on e4.',
       'Attack the knight and aim along the diagonal to h7.', 'Develop your bishop toward h2.',
       'Secure the king before challenging the knight again.', 'Move the king to safety and activate the rook.']]
  ],
  slav: [
    ['exchange','Amsterdam variation','cxd5 cxd5 Nc3 e6 Ne5 Nfd7',
      'White establishes a knight on e5. The f6-knight can challenge it from d7 while keeping the b8-knight free to go to c6.',
      ['Exchange the c-pawn for the pawn on d5.', 'Use your c-pawn to restore the center.',
       'Increase the pressure on d5.', 'Support d5 and free your other bishop.',
       'Settle the f3-knight on a square backed by d4.', 'Challenge e5 with the knight from f6.']]
  ],
  kings: [
    ['pawns','Challenge the pawn chain','h4 h6 d4 d6 Nc3 Nc6',
      'White attacks the pawn on g5 that protects Black’s extra pawn. Black backs it up and both sides develop in the center.',
      ['Attack the pawn that holds f4.', 'Support g5 so the pawn chain stays intact.',
       'Build a broad center with a second pawn.', 'Control e5 and free your light-squared bishop.',
       'Develop the knight to support e4.', 'Challenge the d4-pawn with your knight.']]
  ]
}
