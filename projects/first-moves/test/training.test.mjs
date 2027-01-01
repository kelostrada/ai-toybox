import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import { repertoire, pick, priority, compatible, empty, mastered, recommended, unlocked } from '../src/training.js'
import { why } from '../src/coaching.js'

const book = JSON.parse(readFileSync(new URL('../../../public/first-moves/book.json',import.meta.url)))
const today = Date.now()/1000
const weak = {tests:4,first:1,strength:.15,clean:0,last:today}
const ready = {tests:8,first:8,strength:.97,clean:2,last:today}

test('book, move cues and coach lines stay in sync', () => {
  assert.equal(repertoire.length,24)
  for(const line of repertoire) {
    const chess = new Chess()
    for (const [ply,m] of line.plies.entries()) {
      assert.ok(why(line,ply),line.id+' '+m.san)
      assert.ok(compatible(chess).includes(line))
      assert.equal(book[line.id].plies[ply].uci,m.lan)
      assert.equal(chess.move(m.san,{strict:true}).lan,m.lan)
    }
  }
})
test('discovery respects supported starts on either side, even for an advanced-only reply', () => {
  const chess = new Chess()
  assert.deepEqual(new Set(compatible(chess).map(line=>line.moves[0])),new Set(['e4','d4','c4','Nf3']))
  chess.move('d4')
  assert.deepEqual(new Set(compatible(chess).map(line=>line.moves[1])),new Set(['d5','f5','Nf6']))
  chess.move('f5')
  assert.equal(pick(compatible(chess),empty(),'b').id,'dutch')
  chess.undo()
  chess.move('h6')
  assert.deepEqual(compatible(chess),[])
})
test('clean finishes unlock levels without forcing a repeat', () => {
  for(const [clean,level] of [[0,1],[2,1],[3,2],[11,2],[12,3]]) {
    const profile={lines:{'scotch.w':{...weak,clean}}}
    assert.equal(unlocked(profile),level)
    const options=new Set(Array.from({length:300},(_,i)=>pick(repertoire,profile,'w',['italian'],()=>i/300)))
    assert.equal(Math.max(...[...options].map(line=>line.level)),level)
    assert.ok(![...options].some(line=>line.id==='italian'))
  }
})
test('weak and overdue positions get priority, with occasional mastered review', () => {
  const profile={lines:{'italian.w':weak,'four.w':ready,'scotch.w':{...weak,strength:.75}}}
  assert.equal(mastered(ready),true)
  assert.equal(mastered(weak),false)
  assert.ok(priority(weak)>priority(null))
  assert.ok(priority({...weak,last:today-5*86400})>priority(weak))
  assert.equal(recommended(profile).line.id,'italian')
  assert.equal(recommended(profile).side,'w')
  const seen={italian:0,four:0,scotch:0}
  const pool=repertoire.slice(0,3)
  for(let i=0;i<1000;i++) {
    const timers = [(i+.5)/1000,(i%100+.5)/100]
    const line=pick(pool,profile,'w',[],()=>timers.shift())
    seen[line.id]++
  }
  assert.equal(seen.four,100)
  assert.ok(seen.italian>seen.scotch*3 && seen.scotch>0)
  assert.equal(pick(pool,profile,'b',[],()=>.5).id,'four')
  assert.equal(pick([pool[1]],profile,'w',['four']).id,'four')
})
