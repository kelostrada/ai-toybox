import { Chess } from 'chess.js'
import { notation } from './chess-text.js'
import { lesson, say } from './puzzle-lessons.js'

const pieces = {
  p:['pawn','pion','piona'], n:['knight','skoczek','skoczka'], b:['bishop','goniec','gońca'],
  r:['rook','wieża','wieżę'], q:['queen','hetman','hetmana'], k:['king','król','króla']
}
const role = (type,accusative=false) => say(pieces[type][0],pieces[type][accusative?2:1])
const target = (type,square) => say('the '+role(type)+' on ',role(type,true)+' na ')+square
export const promotionName = type => role(type)

export function goal(puzzle,step=0) {
  const {level,moves,answers} = puzzle
  const to = moves[0].slice(2,4)
  if (level<=6) {
    if(level===5 && moves[0][0]===to[0]) return say('Move the pawn to ','Przesuń piona na ')+to+'.'
    const taker = ['','rook','bishop','queen','knight','pawn','king'][level]
    const withPiece = ['','wieżą','gońcem','hetmanem','skoczkiem','pionem','królem'][level]
    return say('Use your '+taker+' to capture ','Zbij '+withPiece+' ')+target([3,4].includes(level)?'r':'n',to)+'.'
  }
  if(level===7) return say('Give check with the rook.','Daj szacha wieżą.')
  if(level===8) return say('Get your king to safety.','Uratuj króla przed szachem.')
  if(level===9) return moves[0][2]==='g'?say('Castle kingside.','Zrób krótką roszadę.'):say('Castle queenside.','Zrób długą roszadę.')
  if(level===10) return say('Promote to a queen.','Zamień piona w hetmana.')
  if(level===11) return say('Capture en passant.','Zbij piona w przelocie.')
  const left=answers.length-step
  if([12,18,24,35,14].includes(level)) return left===1 ? say('Deliver checkmate.','Daj mata.') :
    say('Find the next move in the mating attack.','Znajdź kolejny ruch w ataku matowym.')
  return left===1 ? say('Find the decisive move.','Znajdź decydujący ruch.') :
    step ? say('Keep the combination going.','Dokończ kombinację.') : say('Find the best continuation.','Znajdź najlepszą kontynuację.')
}

const value = {k:50,q:9,r:5,b:3,n:3,p:1}

// Walk the ray past the first target to find the piece it shields. Only
// show a pin or skewer when the order and value of the two targets fit.
function alignment(level,m,board,targets) {
  if(![16,17].includes(level) || !'brq'.includes(m.promotion || m.piece)) return
  for(const front of targets) {
    const dx=Math.sign(front.square.charCodeAt(0)-m.to.charCodeAt(0))
    const dy=Math.sign(front.square[1]-m.to[1])
    let file=front.square.charCodeAt(0)+dx, rank=Number(front.square[1])+dy
    while(file>=97 && file<=104 && rank>=1 && rank<=8) {
      const square=String.fromCharCode(file)+rank
      const back=board.get(square)
      if(back) {
        const order=value[front.type]-value[back.type]
        if(back.color!==m.color && (level===16?order<0:order>0)) return {front,back:{...back,square}}
        break
      }
      file+=dx
      rank+=dy
    }
  }
}

function threats(puzzle,m,board) {
  const enemy=board.board().flat().filter(p=>p?.color===board.turn())
  const king=enemy.find(p=>p.type==='k')
  const checks=board.attackers(king.square,m.color)
  const targets=enemy.filter(p=>board.attackers(p.square,m.color).includes(m.to))
    .sort((a,b)=>value[b.type]-value[a.type])
  const pieces=targets.filter(p=>p.type!=='p')
  const ray=alignment(puzzle.level,m,board,targets)
  return {checks,king,targets:pieces,ray}
}

export function highlights(puzzle,m) {
  const move=[{from:m.from,to:m.to,kind:'move'}]
  if(m.isEnPassant()) return [...move,{from:m.to,to:m.to[0]+m.from[1],kind:'capture'}]
  if(m.isKingsideCastle() || m.isQueensideCastle()) {
    const [a,b]=m.isKingsideCastle()?['h','f']:['a','d']
    return [...move,{from:a+m.to[1],to:b+m.to[1],kind:'move'}]
  }
  if(puzzle.level<7) return move
  const board=new Chess(m.after)
  const {checks,king,targets,ray}=threats(puzzle,m,board)
  if(ray) return [{from:m.to,to:ray.front.square,kind:'attack'},{from:ray.front.square,to:ray.back.square,kind:'behind'}]
  if(checks.length && (board.isCheckmate() || checks.length>1 || !checks.includes(m.to) || targets.length<2)) {
    return checks.map(from=>({from,to:king.square,kind:'attack'}))
  }
  if(targets.length>=2) return targets.slice(0,2).map(p=>({from:m.to,to:p.square,kind:'attack'}))
  return move
}

// Use the played move (including any alternative solution), not the book's
// principal variation, to explain what actually changed on the board.
export function explain(puzzle,m) {
  const board = new Chess(m.after)
  const them = board.turn()
  const check = board.inCheck()
  if(board.isCheckmate()) return say('Checkmate! The king has no safe square and the check cannot be stopped.',
    'Mat! Król nie ma dokąd uciec, a szacha nie da się odeprzeć.')
  if(m.isEnPassant()) return say('The pawn lands on '+m.to+' and removes the pawn on ','Pion trafia na '+m.to+' i zbija piona na ')+m.to[0]+m.from[1]+'.'
  if(m.isKingsideCastle() || m.isQueensideCastle()) {
    const rook=(m.isKingsideCastle()?'f':'d')+m.to[1]
    return say('The king reaches '+m.to+' and the rook joins the game on ','Król trafia na '+m.to+', a wieża wchodzi do gry na ')+rook+'.'
  }
  if(m.promotion) return say('The pawn on '+m.to+' becomes a '+role(m.promotion)+'.','Na '+m.to+' pion zmienia się w '+role(m.promotion,true)+'.')+(check?say(' It gives check.',' Daje szacha.'):'')
  if(puzzle.level===7) return say('The line from '+m.to+' to the king is clear. The king is in check.',
    'Od '+m.to+' do króla nie ma żadnej przeszkody. To szach.')
  if(puzzle.level===8) return say('The rook can no longer reach your king on ','Wieża nie atakuje już Twojego króla na ')+m.to+'.'
  if(puzzle.level<=6) {
    if(puzzle.level===5) return m.captured ? say('The pawn captured diagonally on ','Pion zbił na skos na ')+m.to+'.' :
      Math.abs(m.from[1]-m.to[1])===2 ? say('Both squares were clear, so the first move could cover two squares.',
        'Oba pola były wolne, więc w pierwszym ruchu pion mógł iść o dwa pola.') :
        say('The pawn advanced one square without capturing.','Pion przesunął się prosto o jedno pole bez bicia.')
    const how = [
      '',say('along a straight line','w linii prostej'),say('on the diagonal','po przekątnej'),
      m.from[0]===m.to[0] || m.from[1]===m.to[1] ? say('like a rook','jak wieża') : say('like a bishop','jak goniec'),
      say('with an L-shaped jump','skokiem w kształcie litery L'),'',say('with one safe step','jednym bezpiecznym krokiem')
    ][puzzle.level]
    return say('You captured ','Udało się zbić ')+target(m.captured,m.to)+' '+how+'.'
  }
  const {targets,ray,checks}=threats(puzzle,m,board)
  if(ray) {
    const rear=target(ray.back.type,ray.back.square)
    return say('Moving the piece on '+ray.front.square+' would expose '+rear+'.',
      'Odejście z pola '+ray.front.square+' odsłoniłoby '+rear+'.')
  }
  if(checks.length>1) return say('Double check from ','Podwójny szach z pól ')+checks.join(say(' and ',' i '))+say('. Only a king move works.','. Tylko ruch króla może pomóc.')
  if(check && !checks.includes(m.to)) return say('Moving off '+m.from+' uncovers a check from ',
    'Odejście z '+m.from+' odsłania szacha z pola ')+checks[0]+'.'
  if(targets.length>=2) {
    const first = target(targets[0].type,targets[0].square), second=target(targets[1].type,targets[1].square)
    return say('From '+m.to+' you attack both '+first+' and '+second+'.',
      'Z pola '+m.to+' atakujesz jednocześnie '+first+' i '+second+'.')
  }
  if(check) {
    if (board.moves().length===1) return say('Check! There is just one legal reply.','Szach! Jest tylko jedna dozwolona odpowiedź.')
    return say('Check from '+m.to+'. The king must escape or the check must be stopped.',
      'Szach z '+m.to+'. Rywal musi teraz obronić króla.')
  }
  if(m.captured) {
    const loose = !board.isAttacked(m.to,them)
    return say('You capture ','Bijesz ')+target(m.captured,m.to)+'.'+(loose ? say(' The square is undefended.',' Rywal nie broni tego pola.'):'')
  }
  if(targets.length) return say('From '+m.to+' you attack ','Z pola '+m.to+' atakujesz ')+target(targets[0].type,targets[0].square)+'.'
  if(m.piece==='p') return say('The pawn on '+m.to+' now has fewer steps to promotion.','Z pola '+m.to+' pion ma bliżej do przemiany.')
  if(new Chess(m.before).inCheck()) return say('This move stops the check.','Ten ruch odpiera szacha.')
  return lesson(puzzle.level).cue
}

export function wrongNote(puzzle,m) {
  if (puzzle.level<=11) return goal(puzzle)
  const after = new Chess(m.after)
  if(after.isStalemate()) return say('Stalemate. The opponent has no move but is not in check.','Pat. Rywal nie ma ruchu, ale jego król nie jest szachowany.')
  if(after.inCheck() && !after.isCheckmate()) {
    const escape = after.moves({verbose:true}).find(reply=>reply.piece==='k') || after.moves({verbose:true})[0]
    return say('Check, but the opponent can play ','To szach, ale rywal może zagrać ')+notation(escape.san)+'.'
  }
  const reply=after.moves({verbose:true}).find(r=>r.to===m.to && r.captured)
  if(reply) return say('Check the possible reply ','Weź pod uwagę odpowiedź ')+notation(reply.san)+'.'
  return say('Try a different idea. ','Spróbuj inaczej. ')+lesson(puzzle.level).cue
}
