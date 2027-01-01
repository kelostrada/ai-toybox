import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Chess } from 'chess.js'
import { repertoire } from '../src/training.js'
import { mistakes, nextMistake, drillPosition } from '../src/drills.js'
import { drillLabel } from '../src/chess-text.js'
import { setLanguage } from '../src/i18n.js'

const miss = (errors,lastMiss,streak=0) => ({errors,lastMiss,streak,tests:streak,first:streak})

test('rank real errors, group identical moves within one opening and keep different branches distinct',()=>{
  const drills = {
    'italian.w.1':miss({g1h3:1,d2d3:1},2),
    'italian-open.w.1':miss({g1h3:2},3,1),
    'italian-quiet.w.4':miss({d2d4:3},5),
    'italian-open.w.4':miss({d2d3:3},4),
    'italian.b.1':miss({g8f6:1},6)
  }
  assert.deepEqual(mistakes({}),[])
  assert.deepEqual(mistakes({drills:{}}),[])
  const items = mistakes({drills})
  assert.deepEqual(items.map(i=>[i.line.id,i.ply,i.misses]),[
    ['italian-open',2,4],['italian-quiet',8,3],['italian-open',8,3],['italian',3,1]
  ])
  assert.equal(items[0].first,1)
  assert.equal(items[0].tests,1)
  const {chess,miss:wrong,times} = drillPosition(items[0])
  assert.equal(wrong,'Nh3')
  assert.equal(times,3)
  assert.deepEqual(chess.history(),['e4','e5'])
  assert.equal(nextMistake(items),items[0])
  assert.equal(nextMistake(items,[],'b'),items[3])
  assert.equal(nextMistake(items,[items[0].key]),items[1])
  assert.equal(nextMistake(items.slice(0,1),[items[0].key]),items[0])
  assert.equal(nextMistake(items.slice(0,1),[],'b'),items[0])
  assert.equal(nextMistake([]),undefined)
})

test('rotate through the most frequent errors and bring up others as first tries improve',()=>{
  const items = Array.from({length:8},(_,key)=>({key,streak:0}))
  const recent = []
  for (let i=0;i<7;i++) {
    const current = nextMistake(items,recent)
    assert.equal(current.key,i%5)
    recent.unshift(current.key)
  }
  items[0].streak = 2
  items[1].streak = 2
  assert.equal(nextMistake(items).key,2)
  assert.equal(nextMistake(items,[2,3,4,5]).key,6)
  items.forEach(item=>item.streak=3)
  assert.equal(nextMistake(items).key,0)
})

test('every one-move setup preserves the side to move, exact board, castling rights and history',()=>{
  for (const line of repertoire) {
    const expected = new Chess()
    for (const [ply,move] of line.plies.entries()) {
      const wrong = expected.moves({verbose:true}).find(m=>m.lan!==move.lan)
      const {chess,miss} = drillPosition({line,ply,errors:{[wrong.lan]:1}})
      assert.equal(chess.fen(),expected.fen(),line.id+' '+ply)
      assert.deepEqual(chess.history(),line.moves.slice(0,ply))
      assert.equal(miss,wrong.san)
      assert.equal(chess.move(move.lan).san,move.san)
      expected.move(move.san)
      assert.equal(chess.fen(),expected.fen())
    }
  }
})

test('one-move titles do not spell out the destination in either language',()=>{
  for (const language of ['en','pl']) {
    setLanguage(language)
    for (const line of repertoire) {
      for (const move of line.plies) {
        assert.ok(!drillLabel(line).includes(move.to),line.id+' '+move.san+' '+drillLabel(line))
      }
    }
  }
  setLanguage('en')
})
