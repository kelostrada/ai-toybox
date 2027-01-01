// Explanations for the plans. A square pair sometimes serves different
// purposes in different pawn structures, especially c3, c6 and d5.
const tips = {
  c2c3:['Use the c-pawn to reinforce d4.','Podeprzyj d4 pionem z linii c.'],
  b1d2:['Support the knight on f3 and control e4.','Obroń skoczka z f3 i kontroluj e4.'],
  f8d6:['Challenge the bishop on f4.','Zaatakuj gońca z f4.'],
  f4g3:['The bishop on d6 attacks yours. Retreat to g3 to keep control of e5.','Goniec z d6 atakuje Twojego gońca. Po odwrocie na g3 nadal kontrolujesz e5.'],
  b7b6:['Make room for your bishop on b7.','Zrób miejsce dla gońca na b7.'],
  c8b7:['Use the long diagonal toward the center.','Skieruj gońca na długą przekątną w stronę centrum.'],
  b8d7:['Develop the second knight and support f6.','Wyprowadź drugiego skoczka i wesprzyj f6.'],
  e3d4:['Recapture with the e-pawn to keep a pawn on d4 and control e5.','Odbij pionem z e3. Zachowasz piona na d4 i kontrolę nad e5.'],
  d8b6:['Attack b2 while the bishop is away from c1.','Goniec opuścił c1. Zaatakuj piona na b2.'],
  d1b3:['Defend b2 and offer to exchange queens.','Obroń b2 i zaproponuj wymianę hetmanów.'],
  c8g4:['Pin the knight on f3 to the queen.','Zwiąż skoczka z f3 z hetmanem.'],
  h2h3:['Attack the bishop on g4 with a pawn.','Zaatakuj gońca z g4 pionem.'],
  f5d3:['Exchange bishops before White takes on f5.','Wymień gońce, zanim białe zbiją na f5.'],
  d1d3:['Recapture while keeping your pawns in place.','Odbij hetmanem i zachowaj układ pionów.'],
  d2d3:['Defend e4 and open a path for the bishop on c1.','Obroń e4 i otwórz drogę gońcowi z c1.'],
  f1e1:['Bring the rook to the file of the e4-pawn.','Ustaw wieżę za pionem e4, żeby go broniła.'],
  c6a5:['Chase the bishop away from c4.','Przegoń gońca z c4.'],
  g4h5:['Retreat and keep the knight pinned.','Wycofaj gońca i utrzymaj związanie.'],
  a2a4:['Control b5 to slow down the queenside pawns.','Kontroluj b5 i utrudnij marsz pionów na skrzydle.'],
  a7a5:['Gain space on the queenside.','Zyskaj przestrzeń na skrzydle hetmańskim.'],
  c4b3:['Pull the bishop back along the diagonal to f7.','Wycofaj gońca, zachowując nacisk na f7.'],
  h7h6:['Give your bishop a safe retreat on h7.','Zostaw gońcowi bezpieczny odwrót na h7.'],
  c6d5:['Recapture with the c-pawn and free c6 for a knight.','Odbij pionem z c6 i zwolnij to pole dla skoczka.'],
  d5e4:['Exchange on e4 so your bishop can attack the knight after it recaptures.','Wymień piony na e4. Po odbiciu zaatakujesz skoczka gońcem.'],
  c3e4:['Recover the pawn with a centralized knight.','Odzyskaj piona i ustaw skoczka w centrum.'],
  e4g3:['Save your knight and attack the bishop.','Ocal skoczka, atakując gońca.'],
  f5g6:['Retreat along the diagonal and keep control of e4.','Cofnij gońca po przekątnej. Nadal kontroluje e4.'],
  h2h4:['Prepare to chase the bishop with h5.','Przygotuj h5 z atakiem na gońca.'],
  g4f3:['Trade the bishop for a knight that controls d4.','Wymień gońca na skoczka, który kontroluje d4.'],
  d1f3:['Recapture without exposing your king.','Odbij hetmanem, zachowując osłonę króla.'],
  e4d5:['Exchange central pawns on d5.','Wymień piony w centrum na d5.'],
  f1d3:['Aim the bishop toward the kingside and prepare to castle.','Skieruj gońca na skrzydło królewskie i przygotuj roszadę.'],
  e7e6:['Control d5 and clear the way for the bishop on f8.','Kontroluj d5 i otwórz drogę gońcowi z f8.'],
  b8c6:['Develop the knight toward d4 and e5.','Wyprowadź skoczka, żeby kontrolował d4 i e5.'],
  c7c6:['Support the central square d5 with a pawn.','Podeprzyj pole d5 pionem z c7.'],
  d7d6:['Control e5 and open the diagonal for the bishop on c8.','Kontroluj e5 i otwórz przekątną gońca z c8.'],
  a7a6:['Control b5 and make a retreat square on a7.','Kontroluj b5 i zwolnij pole a7.'],
  c1f4:['Develop the bishop outside the pawn chain.','Wyprowadź gońca przed łańcuch pionów.'],
  f1c4:['Aim your bishop at f7.','Skieruj gońca na f7.'],
  c2c4:['Control the central square d5.','Przejmij kontrolę nad d5.']
}

export function studyCue(line,ply) {
  const {lan}=line.plies[ply]
  const london=line.study==='london'
  const last=line.moves[ply-1]
  if(london && lan==='e2e3' && last==='c5') return ['Black attacks d4 with c5. Defend it so you can recapture with the e-pawn.','Czarne atakują d4 pionem z c5. Podeprzyj d4, żeby w razie bicia móc odbić pionem z e3.']
  if(london && lan==='c2c4') return ['Black copied your bishop move. Challenge d5 before Black reinforces it with e6.','Czarne też wyprowadziły gońca. Zaatakuj d5, zanim czarne wzmocnią to pole ruchem e6.']
  if(lan==='f1d3' && line.id==='lon-nc6') return ['Challenge the bishop on f5. If it takes, recapture with the queen.','Zaatakuj gońca na f5. Jeśli zbije na d3, odbij hetmanem.']
  if(lan==='d2d3' && line.study==='italian' && last==='Nf6') return ['The knight attacks e4. Protect the pawn before preparing d4.','Skoczek z f6 atakuje e4. Najpierw obroń piona, dopiero potem przygotuj d4.']
  if(lan==='c7c6' && ply===1) return ['Prepare d5 and leave the way open for your bishop on c8.','Przygotuj d5 i zostaw wolną drogę gońcowi z c8.']
  if(lan==='d7d5' && last==='e4') return ['Challenge e4. The pawn on c6 can recapture if White takes.','Zaatakuj e4. Jeśli białe zbiją na d5, możesz odbić pionem z c6.']
  if(lan==='d2d3' && line.study==='solid') return ['Control e4 and free the bishop on c1.','Kontroluj e4 i otwórz drogę gońcowi z c1.']
  if(lan==='c2c3' && !london) return ['Prepare a later push to d4.','Przygotuj późniejsze d4.']
  if(lan==='c1f4' && london) return ['Get the bishop out before e3 shuts the door.','Wyprowadź gońca, zanim e3 zamknie mu drogę.']
  if(lan==='e2e3' && london) return ['Support d4 now that your bishop is outside the chain.','Goniec już wyszedł. Podeprzyj piona d4.']
  if(lan==='h2h3' && london) return ['Make a retreat on h2 for your bishop.','Zwolnij h2, żeby goniec miał dokąd wrócić.']
  if(lan==='f8d6' && line.id==='lon-nc6') return ['Develop the bishop and prepare to castle.','Wyprowadź gońca i przygotuj roszadę.']
  if(lan==='c8f5' && line.id==='solid-e4') return ['Attack the knight on e4 while developing your bishop.','Wyprowadź gońca z atakiem na skoczka z e4.']
  if(lan==='d7d5' && line.id==='solid-bishop') return ['Block the attack on f7 and attack the bishop.','Zasłoń f7 i zaatakuj gońca z c4.']
  if(lan==='c4b3' && line.id==='solid-bishop') return ['Save your bishop from the pawn on d5.','Wycofaj gońca przed atakiem piona z d5.']
  if(lan==='h7h6' && line.study==='italian') return ['Deny the white knight access to g5.','Odbierz białemu skoczkowi pole g5.']
  if(lan==='c8g4' && line.id==='solid-swap') return ['Develop the bishop and attack the queen on d1.','Wyprowadź gońca z atakiem na hetmana z d1.']
  return tips[lan]
}
