// The puzzle compiler uses python-chess. Independently verify all shipped
// moves, acceptable alternatives, and legal choices with the app's engine.
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { Chess } from 'chess.js'
import { unpack } from '../src/puzzle-model.js'
import { explain, highlights } from '../src/puzzle-coach.js'
import { setLanguage } from '../src/i18n.js'

let count=0, decisions=0, mates=0
const positions = new Set()
for (let level=1;level<=36;level++) {
  const data = JSON.parse(await readFile(new URL('../../../public/first-moves/puzzles/L'+level+'.json',import.meta.url)))
  assert.equal(Object.keys(data).length,level<=11?12:240)
  let white=0
  for (const [id,[fen,lead,moves,rating,steps]] of Object.entries(data)) {
    const key = level+':'+id
    const puzzle=unpack(level,id,data[id])
    const game = new Chess(fen)
    if (lead) game.move(lead)
    assert.equal(puzzle.side,game.turn())
    if (game.turn()==='w') white++
    assert.equal(rating>0,level>11)
    assert.equal(game.isGameOver(),false,key)
    const start = game.fen().split(' ').slice(0,4).join(' ')
    assert.ok(!positions.has(start),key)
    positions.add(start)
    const solution=moves.split(' ')
    assert.equal(steps.length*2-1,solution.length,key)
    count++
    for (const [i,lan] of solution.entries()) {
      if (i%2===0) {
        const [legal,answers]=steps[i/2]
        const options=game.moves({verbose:true})
        assert.equal(legal,options.map(m=>m.lan).sort().join(' '),key)
        assert.equal(answers.split(' ')[0],lan,key)
        assert.ok(!game.isGameOver(),key)
        const valid = options.filter(m=>level===7 ? /[+#]/.test(m.san) :
          level===8 || m.san.endsWith('#') || m.lan===lan)
        if(level===8) assert.ok(game.inCheck())
        assert.deepEqual(new Set(answers.split(' ')),new Set(valid.map(m=>m.lan)),key)
        if(level>11 && valid.length>1) mates++
        decisions++
      }
      const m = game.move(lan)
      assert.equal(m.lan,lan,key)
      for (const {from,to,kind} of highlights(puzzle,m)) {
        assert.notEqual(from,to,key)
        if(kind==='attack') {
          assert.equal(game.get(to).color,game.turn(),key)
          assert.ok(game.attackers(to,m.color).includes(from),key)
        }
      }
      if(i%2===0) for(const language of ['en','pl']) {
        setLanguage(language)
        const note=explain(puzzle,m)
        assert.ok(note.length,key)
        assert.doesNotMatch(note,/undefined|NaN/,key)
      }
      if(level===9) assert.match(m.san,/^O-O/)
      if(level===10) assert.equal(m.promotion,'q')
      if(level===11) assert.ok(m.isEnPassant())
    }
    const distance = [12,18,24,35].indexOf(level)
    if(distance>=0) {
      assert.equal(steps.length,distance+1,key)
      assert.ok(game.isCheckmate(),key)
    }
  }
  assert.equal(white,Object.keys(data).length/2)
}
console.log('Verified',count,'unique positions,',decisions,'decisions and',mates,'cases with alternate mates.')
