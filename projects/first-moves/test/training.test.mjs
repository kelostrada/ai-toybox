import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Chess } from 'chess.js'
import { readFileSync } from 'node:fs'
import { repertoire, pick, priority, compatible, empty, mastered, recommended, rotation, curriculum, lessons, followUp, followUps, opening } from '../src/training.js'
import { why } from '../src/coaching.js'

const book = JSON.parse(readFileSync(new URL('../../../public/first-moves/book.json',import.meta.url)))
const today = Date.now()/1000
const weak = {tests:4,first:1,strength:.15,clean:0,last:today}
const ready = {tests:8,first:8,strength:.97,clean:2,last:today}

test('book, move cues and coach lines stay in sync', () => {
  assert.equal(repertoire.length,49)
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

test('every short line has a longer lesson with an identical prefix and separate scores',()=>{
  const keys = new Set()
  for (const root of curriculum) {
    const paths = followUps(root)
    if (root.moves.length<=8) assert.ok(paths.length,root.id)
    for (const line of [root,...paths]) {
      assert.ok(!keys.has(line.id))
      keys.add(line.id)
      assert.equal(opening(line),root)
      if (line===root) continue
      assert.equal(line.prefix,root.moves.length)
      assert.deepEqual(line.moves.slice(0,line.prefix),root.moves)
      assert.ok(line.moves.length>=root.moves.length+4)
      for (const [ply,move] of book[line.id].plies.entries()) {
        assert.equal(move.reviewLevel,ply<line.prefix?root.level:ply<line.fork?2:undefined)
        if (ply<line.prefix) assert.equal(why(line,ply),why(root,ply))
      }
      if (line.cues) assert.equal(line.cues.length,line.moves.length-line.prefix)
    }
  }
  assert.equal(keys.size,repertoire.length)
  assert.match(why(repertoire.find(l=>l.id==='najdorf'),9),/b5/)
  assert.match(why(repertoire.find(l=>l.id==='najdorf'),11),/knight/)
})

test('learn the same side in stages and face the changed opponent reply',()=>{
  for (const root of curriculum.slice(0,5)) for (const side of ['w','b']) {
    const key=root.id+'.'+side
    const p={lines:{[key]:{...ready,clean:1}}}
    const other=side==='w'?'b':'w'
    assert.deepEqual(lessons(p,root,side),[root])
    p.lines[key]=ready
    const next=followUp(p,root,side)
    assert.equal(next,followUps(root)[0])
    assert.deepEqual(lessons(p,root,other),[root])
    assert.deepEqual(lessons(p,root,side),[root,next])
    assert.equal(recommended(p,side).line,next)
    p.lines[next.id+'.'+side]={...ready,clean:1}
    const variation=followUp(p,next,side)
    assert.ok(variation.fork>=root.moves.length)
    assert.equal(variation.responding,side)
    assert.equal(variation.fork%2,side==='w'?1:0)
    assert.notEqual(variation.moves[variation.fork],next.moves[variation.fork])
    assert.ok(variation.plies[variation.fork+1])
    assert.deepEqual(lessons(p,root,side),[root,next,variation])
    assert.equal(recommended(p,side).line,variation)
    p.lines[key]={...ready,strength:.3}
    assert.deepEqual(lessons(p,root,side),[root])
  }
})

test('a different continuation does not bypass the cooldown on the same opening',()=>{
  const p={lines:{'italian.w':ready,'italian-quiet.w':ready}}
  for(let i=0;i<100;i++) {
    const choose = ()=>(i+.5)/100
    assert.notEqual(opening(pick(repertoire,p,'w',['italian-counters'],choose)).id,'italian')
    assert.ok(!pick(repertoire,p,'b',[],choose).parent)
  }
})

test('ordinary suggestions mix in the longer line, then a different coach reply for the trained side',()=>{
  const p={lines:{'italian.w':ready}}
  function draws(side) {
    const seen = new Set()
    for (let i=0;i<200;i++) {
      const choices = [.5,.5,(i+.5)/200]
      seen.add(pick(repertoire,p,side,[],()=>choices.shift()).id)
    }
    return [...seen].filter(id=>id.startsWith('italian-'))
  }
  assert.deepEqual(draws('w'),['italian-quiet'])
  p.lines['italian-quiet.w']={...ready,clean:1,strength:.55}
  assert.deepEqual(draws('w'),['italian-quiet'])
  p.lines['italian-quiet.w']=ready
  assert.deepEqual(draws('w'),['italian-counters'])
  assert.deepEqual(draws('b'),[])
  p.lines['italian.b']=p.lines['italian-quiet.b']=ready
  assert.deepEqual(draws('b'),['italian-open'])
})
