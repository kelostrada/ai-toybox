import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import { repertoire, pick, priority, compatible, empty, mastered, recommended, rotation, curriculum } from '../src/training.js'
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
test('five simple openings dominate early practice, with only short previews', () => {
  const profile = empty()
  const plan = rotation(profile)
  assert.deepEqual(plan.active.map(l=>l.id),['italian','four','london','queens','french'])
  assert.ok(plan.active.every(l=>l.moves.length<=8))
  for (const side of ['w','b']) {
    const seen = new Set()
    let surprises = 0
    for (let i=0;i<1000;i++) {
      const draws = [(i+.5)/1000,(i%100+.5)/100]
      const line = pick(repertoire,profile,side,[],()=>draws.shift())
      assert.ok(line.level===1 && line.moves.length<=8)
      if (!plan.active.includes(line)) surprises++
      else seen.add(line.id)
    }
    assert.equal(surprises,100)
    assert.equal(seen.size,5)
    assert.ok(plan.active.includes(pick(repertoire,profile,side,['scandi'],()=>0)))
    assert.notEqual(pick(repertoire,profile,side,['italian'],()=>.1).id,'italian')
  }
})
test('new openings need breadth, not a high rating or repeated wins in a favorite', () => {
  const profile = {rating:1800,lines:{'scotch.w':ready,'italian.w':{...ready,clean:100}}}
  assert.equal(rotation(profile).active.length,5)
  assert.equal(recommended(profile,'b').side,'b')
  profile.lines['four.b']=ready
  profile.lines['london.w']=ready
  profile.lines['queens.w']={...ready,clean:1}
  assert.equal(rotation(profile).active.length,5)
  profile.lines['queens.b']={...ready,clean:1}
  assert.equal(rotation(profile).active.length,6)
  assert.equal(rotation(profile).next.id,'scotch')
  delete profile.lines['scotch.w']
  for(let i=4; i<curriculum.length; i++) {
    profile.lines[curriculum[i].id+'.w']=ready
    assert.equal(rotation(profile).active.length, Math.min(i+3,curriculum.length))
  }
  assert.equal(rotation(profile).next,undefined)
})
test('weak and overdue positions get priority, with occasional mastered review', () => {
  const profile={lines:{'italian.w':weak,'four.w':ready,'london.w':{...weak,strength:.75}}}
  assert.equal(mastered(ready),true)
  assert.equal(mastered(weak),false)
  assert.ok(priority(weak)>priority(null))
  assert.ok(priority({...weak,last:today-5*86400})>priority(weak))
  assert.equal(recommended(profile).line.id,'italian')
  assert.equal(recommended(profile).side,'w')
  const seen={italian:0,four:0,london:0}
  const pool=curriculum.slice(0,3)
  for(let i=0;i<1000;i++) {
    const timers = [(i+.5)/1000,(i%100+.5)/100]
    const line=pick(pool,profile,'w',[],()=>timers.shift())
    seen[line.id]++
  }
  assert.equal(seen.four,100)
  assert.ok(seen.italian>seen.london*3 && seen.london>0)
  assert.equal(pick(pool,profile,'b',[],()=>.5).id,'four')
  assert.equal(pick([pool[1]],profile,'w',['four']).id,'four')
})
