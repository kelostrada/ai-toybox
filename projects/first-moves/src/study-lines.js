import { lines } from './lines.js'
import { londonBranches } from './london.js'

// A bare ID reuses an existing lesson and its results. The other entries
// branch before the original course's fixed prefix. Keep their IDs stable.
const courses = {
  london: [
    'london',
    'london-triangle',
    ['lon-take','d4 d5 Bf4 c5 e3 cxd4 exd4 Nc6 c3 Nf6 Nf3 Bf5',
      'An early exchange on d4','Wczesne bicie na d4',
      'Black gives up the c-pawn for your d-pawn. Recapture with the e-pawn, then reinforce d4 with c3.',
      'Czarne wymieniają piona z c5 na Twojego piona z d4. Odbij pionem z e3 i podeprzyj go ruchem c3.'],
    ['lon-bishop','d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3 b6 O-O Bb7',
      'Keep the London bishop','Zachowaj gońca',
      'When the bishop on d6 challenges yours, retreat to g3. Develop the other bishop and castle.',
      'Goniec z d6 atakuje Twojego gońca. Wycofaj go na g3, wyprowadź drugiego i zrób roszadę.'],
    'london-queen',
    ['lon-early','d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3 Nc6 Nbd2 b6 O-O Bb7',
      'Early bishop trade offer','Wczesna propozycja wymiany',
      'Black attacks your bishop before playing c5. Save it first. You can finish the pawn triangle after the attack on d4.',
      'Czarne atakują gońca jeszcze przed c5. Najpierw go wycofaj. Trójkąt pionów domkniesz, kiedy zaatakują d4.'],
    ['lon-same','d4 d5 Bf4 Nf6 e3 Bf5 c4 e6 Nc3 c6 Nf3 Nbd7',
      'Matching bishops','Gońce naprzeciw siebie',
      'Black has copied your bishop move. Strike at d5 with c4 and add a knight on c3 to increase the pressure.',
      'Czarne też wyprowadziły gońca przed piony. Zaatakuj d5 pionem z c4 i dołącz do ataku skoczkiem z c3.'],
    ['lon-side','d4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 e6 Nf3 Nf6 Nbd2 Be7',
      'Early pressure on b2','Szybki atak na b2',
      'With c2 empty, your queen can defend b2 from b3. Offer the exchange before developing both knights.',
      'Po ruchu c3 hetman ma wolną drogę na b3. Stamtąd obroni b2 i zaproponuje wymianę. Potem wyprowadź skoczki.'],
    ['lon-knight','d4 Nf6 Bf4 d5 e3 c5 c3 Nc6 Nf3 Bg4 Nbd2 e6',
      'A pin on f3','Związanie na f3',
      'Black pins a knight to your queen. Put the other knight on d2 so it can recapture on f3.',
      'Goniec z g4 wiąże skoczka z hetmanem. Zagraj drugim skoczkiem na d2, żeby móc odbić na f3.'],
    ['lon-kingside','d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 O-O Nbd7',
      'Bishop on g7','Goniec na g7',
      'Black plays the bishop to g7 and keeps the d-pawn back. Use e2 for your bishop and castle early.',
      'Czarne ustawiają gońca na g7, a piona na d6. Wyprowadź gońca na e2 i szybko zrób roszadę.'],
    ['lon-grunfeld','d4 Nf6 Bf4 g6 e3 Bg7 Nf3 d5 Be2 O-O O-O c5 c3 Nc6',
      'Bishop on g7 and central pressure','Nacisk na centrum',
      'Watch for d5 and c5 after the bishop reaches g7. Castle first, then support your center with c3.',
      'Goniec trafia na g7, a czarne grają d5. Po roszadzie odpowiedz na c5, wzmacniając centrum ruchem c3.'],
    ['lon-queenside','d4 Nf6 Bf4 e6 e3 b6 Nf3 Bb7 h3 Be7 Bd3 O-O O-O c5',
      'A retreat square','Pole odwrotu',
      'The bishop on b7 points toward your king. Give your f4-bishop a retreat on h2 and get ready to castle.',
      'Goniec na b7 patrzy w stronę Twojego króla. Zostaw gońcowi z f4 drogę odwrotu na h2 i przygotuj roszadę.'],
    ['lon-nc6','d4 d5 Bf4 Nc6 e3 Bf5 Nf3 e6 Bd3 Bxd3 Qxd3 Nf6 O-O Bd6',
      'Trade on d3','Wymiana na d3',
      'Black blocks the c-pawn with a knight. Offer a bishop trade and recapture with the queen to keep your center intact.',
      'Czarne zablokowały własnego piona c7 skoczkiem. Zaproponuj wymianę gońców i odbij hetmanem, zachowując piony w centrum.'],
    ['lon-center','d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 cxd4 exd4 Bd6 Bg3 O-O Bd3 b6 O-O Bb7',
      'A late exchange on d4','Późna wymiana na d4',
      'After the knights come out, Black trades on d4. Your e-pawn takes over on d4 and your c-pawn still protects it.',
      'Po wyjściu skoczków czarne biją na d4. Odbij pionem z e3. Pion z c3 wciąż broni d4.'],
    ['lon-g6','d4 g6 Bf4 Bg7 e3 d6 Nf3 Nf6 Be2 O-O O-O Nbd7',
      'Early fianchetto','Wczesne fianchetto',
      'Black prepares a bishop on g7 immediately. Use the same first four moves, develop your bishop to e2 and castle.',
      'Czarne od razu szykują miejsce dla gońca na g7. Zachowaj pierwsze cztery ruchy, potem wyprowadź gońca na e2 i zrób roszadę.'],
    ['lon-e6','d4 e6 Bf4 d5 e3 Nf6 Nf3 Bd6 Bg3 O-O Bd3 c5',
      'A different move order','Inna kolejność ruchów',
      'After e6, d5 and the knight move you reach familiar ground. Keep an eye on Black’s bishop coming to d6.',
      'Po e6, d5 i wyjściu skoczka powstaje znana pozycja. Uważaj na atak gońca z d6.'],
    ...londonBranches,
  ],
  italian: [
    'italian',
    'italian-quiet',
    ['ita-knights','e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 c3 d6 O-O O-O Re1 a6',
      'Two Knights Defense','Obrona dwóch skoczków',
      'The knight on f6 immediately attacks e4. Defend it with d3 first. Play c3 once the bishop arrives on c5.',
      'Skoczek na f6 od razu atakuje e4. Zacznij od obrony ruchem d3. Gdy goniec pojawi się na c5, zagraj c3.'],
    ['ita-safe','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6',
      'Castle and support e4','Roszada i obrona e4',
      'After castling, the rook on f1 has a clear path to e1. Support your central pawn before making another pawn move.',
      'Po roszadzie droga wieży z f1 na e1 jest wolna. Podeprzyj centralnego piona, zanim ruszysz kolejnym.'],
    ['ita-defend','e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3 Na5',
      'Two Knights with a quiet bishop','Spokojny rozwój czarnych',
      'After you defend e4, Black plays the bishop to e7. Castle, then use your rook to support the e-pawn.',
      'Po obronie e4 czarne wyprowadzają gońca na e7. Zrób roszadę i wesprzyj piona e4 wieżą.'],
    ['ita-pin','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 Bg4 Nbd2 a6 h3 Bh5',
      'Challenge the pin','Przegoń gońca',
      'The bishop on g4 pins a knight to your queen. Support the knight first. Ask the bishop to move with h3.',
      'Goniec z g4 wiąże skoczka z hetmanem. Najpierw obroń skoczka, potem zaatakuj gońca ruchem h3.'],
    ['ita-slow','e4 e5 Nf3 Nc6 Bc4 Be7 d3 d6 a4 Nf6 O-O O-O c3 a5',
      'Hungarian Defense','Obrona węgierska',
      'The bishop stays back on e7. With no immediate threat to e4, you have time to discourage b5 before castling.',
      'Goniec został na e7. Ponieważ e4 jest bezpieczne, możesz przed roszadą utrudnić czarnym zagranie b5.'],
    ['ita-pawn','e4 e5 Nf3 Nc6 Bc4 d6 d3 Be7 a4 Nf6 O-O O-O c3 a5',
      'The d-pawn moves first','Najpierw pion na d6',
      'Black supports e5 with d6. Keep your center compact and control b5 so your bishop has room on the queenside.',
      'Czarne bronią e5 ruchem d6. Wzmocnij centrum i przejmij kontrolę nad b5, żeby zachować miejsce dla gońca.'],
    'italian-counters',
    ['ita-retreat','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 O-O O-O d6 Re1 a5 Bb3 h6',
      'Queenside space','Miejsce na skrzydle',
      'Black pushes the a-pawn. Tuck your bishop away on b3. It still points at f7 from a safer distance.',
      'Czarne ruszają pionem z linii a. Wycofaj gońca na b3. Nadal patrzy na f7 i jest dalej od centrum.'],
  ],
  solid: [
    'caro',
    'slav',
    ['solid-swap','e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4',
      'Exchange on d5','Wymiana na d5',
      'White takes on d5. Recapture with the c-pawn, freeing c6 for a knight. Your bishop can still reach g4.',
      'Białe biją na d5. Odbij pionem z c6 i wykorzystaj zwolnione pole dla skoczka. Goniec wciąż ma drogę na g4.'],
    ['solid-d4','d4 d5 Bf4 c6 e3 Bf5 Nf3 e6 Bd3 Bxd3 Qxd3 Nf6',
      'Against the London','Przeciwko systemowi londyńskiemu',
      'White plays the bishop to f4. Support d5 with c6 and bring your own bishop out to f5 before closing the diagonal.',
      'Białe wyprowadzają gońca na f4. Podeprzyj d5 pionem z c6 i wyprowadź swojego gońca na f5 przed ruchem e6.'],
    ['solid-e4','e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6',
      'Classical Caro-Kann','Wariant klasyczny',
      'White defends e4 with a knight. Exchange on e4, attack the knight with your bishop, then make an escape square on h7.',
      'Białe bronią e4 skoczkiem. Wymień piony na e4, zaatakuj skoczka gońcem i przygotuj gońcowi odwrót na h7.'],
    ['solid-trade','d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Bf4 Nc6 e3 Bf5',
      'Exchange Slav','Wariant wymienny',
      'White trades early. Recapture on d5 with your c-pawn and develop your knights. The pawn structure stays symmetrical.',
      'Po wczesnej wymianie odbij na d5 pionem z c6. Wyprowadź oba skoczki. Piony obu stron stoją symetrycznie.'],
    'caro-short',
    ['solid-reti','Nf3 d5 d4 c6 c4 Nf6 Nc3 e6 e3 Nbd7 Bd3 Be7',
      'The knight comes first','Najpierw skoczek',
      'White starts with a knight. Occupy d5 and support it with c6. After c4 you reach the same center as against the queen’s pawn.',
      'Białe zaczynają skoczkiem. Zajmij d5 i podeprzyj je pionem z c6. Po c4 masz takie samo centrum jak po otwarciu pionem hetmańskim.'],
    ['solid-english','c4 c6 Nf3 d5 d4 Nf6 Nc3 e6 e3 Nbd7 Bd3 Be7',
      'White starts on the wing','Początek na skrzydle',
      'White starts with c4. Prepare d5 with c6. If White plays d4, the next moves follow the familiar Slav setup.',
      'Po c4 przygotuj d5 ruchem c6. Gdy białe zagrają d4, wracasz do znanego ustawienia z obrony słowiańskiej.'],
    ['solid-late','d4 d5 Nf3 c6 Bf4 Bf5 e3 e6 Bd3 Bxd3 Qxd3 Nf6 O-O Be7 Nbd2 O-O',
      'London with a knight first','Londyn po ruchu skoczka',
      'A later bishop move to f4 changes little. Exchange on d3, develop the other bishop and castle.',
      'Goniec białych trafia na f4 dopiero po ruchu skoczka. Zachowaj plan, wymień gońce na d3 i przygotuj roszadę.'],
    ['solid-semi','d4 d5 c4 c6 Nc3 Nf6 Nf3 e6 e3 Nbd7 Bd3 Be7 O-O O-O',
      'The pawn triangle','Trójkąt pionów',
      'Both white knights develop early. Support d5 with e6, then put the queen’s knight on d7 and castle after developing your bishop.',
      'Białe szybko wyprowadzają oba skoczki. Wzmocnij d5 pionem z e6 i ustaw skoczka na d7. Wyprowadź gońca i zrób roszadę.'],
    ['solid-ft','e4 c6 Nf3 d5 exd5 cxd5 d4 Nf6 Bd3 Nc6 O-O Bg4',
      'Early knight and exchange','Skoczek i wymiana',
      'The knight comes out before White trades pawns. Take back on d5 and develop both knights before pinning the knight on f3.',
      'Białe wyprowadzają skoczka przed wymianą pionów. Odbij na d5 i rozwiń oba skoczki, zanim zwiążesz skoczka na f3.'],
    ['solid-bishop','e4 c6 Bc4 d5 exd5 cxd5 Bb3 Nc6 Nf3 Nf6',
      'An early bishop on c4','Wczesny goniec na c4',
      'The bishop is looking at f7. Push d5 with support from c6. You block the bishop and attack it at the same time.',
      'Goniec z c4 patrzy na f7. Pion na c6 pozwala zagrać d5. Jednym ruchem zasłaniasz przekątną i atakujesz gońca.'],
    ['solid-g3','g3 d5 Bg2 c6 Nf3 Nf6 O-O Bf5 d3 e6 Nbd2 h6',
      'The long diagonal','Długa przekątna',
      'White prepares a bishop on g2. Build the same center and leave h7 free for your bishop if a knight chases it.',
      'Białe szykują gońca na g2. Zbuduj znane centrum. Zostaw swojemu gońcowi pole h7 na wypadek ataku skoczka.'],
    ['solid-two','e4 c6 Nf3 d5 Nc3 Bg4 h3 Bxf3 Qxf3 e6 d4 Nf6',
      'Two Knights Attack','Atak dwóch skoczków',
      'White develops both knights before playing d4. Pin the knight on f3, then trade it when White attacks your bishop.',
      'Białe wyprowadzają oba skoczki przed ruchem d4. Zwiąż skoczka z f3 i wymień go, gdy białe zaatakują Twojego gońca.'],
    ['solid-wings','c4 c6 g3 d5 Bg2 Nf6 Nf3 Bf5 O-O e6 d3 Be7',
      'Bishop behind the c-pawn','Goniec na g2 po c4',
      'White delays d4. Set up on c6 and d5, get the bishop out to f5 and prepare to castle.',
      'Białe zwlekają z d4. Ustaw piony na c6 i d5, wyprowadź gońca na f5 i przygotuj roszadę.'],
    ['solid-english-e4','c4 c6 e4 d5 exd5 cxd5 d4 Nf6 Nc3 e6',
      'From c4 to e4','Z c4 do e4',
      'White adds e4 to c4. Challenge the center with d5, recapture with the c-pawn and protect d5 with the knight.',
      'Po c4 białe idą też pionem na e4. Zagraj d5, odbij pionem z c6 i obroń d5 skoczkiem.'],
  ],
}

const names = {
  london:['London System','System londyński'], italian:['Italian Game','Partia włoska'],
  caro:['Caro-Kann Defense','Obrona Caro-Kann'], slav:['Slav Defense','Obrona słowiańska'],
  semi:['Semi-Slav Defense','Obrona półsłowiańska']
}
function identity(plan,moves) {
  if(plan!=='solid') return plan
  if(moves[0]==='e4') return 'caro'
  if(moves[0]==='d4' && moves[2]==='c4') return moves.includes('e6')?'semi':'slav'
}

export function shared(a,b) {
  let i=0
  while(i<a.length && i<b.length && a[i]===b[i]) i++
  return i
}

export const studyLines = []
export const routes = {}
for (const [plan,entries] of Object.entries(courses)) {
  const path = []
  for (const entry of entries) {
    if (typeof entry==='string') {
      path.push(lines.find(l=>l.id===entry))
      continue
    }
    const [id,san,variation,label,idea,description]=entry
    const moves=san.split(' ')
    const family=identity(plan,moves)
    const [name,polish]=names[family] || ['Against 1.'+moves[0],'Przeciwko 1.'+moves[0].replace('N','S')]
    const review=Math.max(0,...path.map(l=>shared(l.moves,moves)))
    const line={id,moves,name,variation,idea,pl:{name:polish,variation:label,idea:description},
      study:plan,family:family || plan,level:2,review}
    studyLines.push(line)
    path.push(line)
  }
  routes[plan]=path.map(l=>l.id)
}
