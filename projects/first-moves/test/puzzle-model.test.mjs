import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {Chess} from 'chess.js'
import {choosePuzzle, earned, levels, mixedLevel, nextLevel, passed, puzzleStats, resumeLevel, xp} from '../src/puzzle-model.js'
import {lesson} from '../src/puzzle-lessons.js'
import {explain, highlights} from '../src/puzzle-coach.js'
import {setLanguage} from '../src/i18n.js'

const pack = n=>JSON.parse(readFileSync(new URL('../../../public/first-moves/puzzles/L'+n+'.json',import.meta.url)))
const event = (line,preview='clean')=>({line,preview})

test('queued results progress once after acknowledgement and revisit the last unfinished level',()=>{
  const stats=puzzleStats()
  assert.equal(nextLevel(stats),1)
  const pending=puzzleStats(stats,[event('L15:abcde','wrong'),event('L15:abcde','solved'),event('L15:abcde')])
  assert.equal(resumeLevel(pending),15)
  assert.equal(earned(pending,15),1)
  assert.equal(xp(pending),15)
  assert.deepEqual(pending.review,[])
  assert.deepEqual(stats,puzzleStats())
  const more=puzzleStats(pending,Array.from({length:5},(_,i)=>event('L15:pos'+i)))
  assert.ok(passed(more,15))
  assert.equal(resumeLevel(more),16)
  assert.equal(more.streak,6)
  assert.equal(more.best,6)
  const retry=puzzleStats(more,[event('L16:item1','hint'),event('L16:item1','wrong')])
  assert.equal(retry.streak,0)
  assert.deepEqual(retry.review,['L16:item1'])
  assert.deepEqual(puzzleStats(retry,[]),retry)
})

test('tactics get harder after clean solves and draw again after a pack is complete',()=>{
  const records=pack(15)
  const ids=Object.keys(records).sort((a,b)=>records[a][3]-records[b][3])
  const highest=()=>.99999
  for(const [count,max] of [[0,59],[3,119],[6,179],[9,239]]){
    const s=puzzleStats(undefined,ids.slice(0,count).map(id=>event('L15:'+id)))
    assert.equal(choosePuzzle(15,records,s,[],highest),ids[max])
  }
  const done=puzzleStats(undefined,ids.map(id=>event('L15:'+id)))
  assert.equal(choosePuzzle(15,records,done,['L15:'+ids.at(-1)],highest),ids.at(-2))
  assert.equal(choosePuzzle(1,pack(1),puzzleStats(),['L1:r00']),'r03')
})

test('mixed training introduces new motifs and does not draw the current level twice',()=>{
  const stats=puzzleStats()
  assert.equal(mixedLevel(stats,null,()=>0),12)
  assert.equal(mixedLevel(stats,12,()=>0),13)
  assert.equal(mixedLevel(stats,12,()=>.99999),15)
  const learned=puzzleStats(stats,Array.from({length:6},(_,i)=>event('L12:pos'+i)))
  assert.equal(mixedLevel(learned,12,()=>.99999),16)
  const advanced=puzzleStats(learned,[event('L33:pos44')])
  assert.equal(mixedLevel(advanced,13,()=>.99999),33)
})

test('each stop has original coaching in English and Polish',()=>{
  for(const n of levels){
    setLanguage('pl')
    const pl=lesson(n)
    setLanguage('en')
    const en=lesson(n)
    for(const field of ['title','cue','detail']){
      assert.ok(pl[field].length && en[field].length)
      assert.notEqual(pl[field],en[field])
    }
  }
})

test('analysis draws the attack and the piece behind a pin, and both arms of a fork',()=>{
  const pin = new Chess('4k3/4n3/8/8/8/8/8/R5K1 w - - 0 1').move('a1e1')
  const fork = new Chess('4k3/7q/8/8/4N3/8/8/5K2 w - - 0 1').move('e4f6')
  assert.deepEqual(highlights({level:16},pin),[
    {from:'e1',to:'e7',kind:'attack'},{from:'e7',to:'e8',kind:'behind'}])
  assert.match(explain({level:16},pin),/e7.*e8/)
  assert.deepEqual(highlights({level:15},fork).map(l=>l.to),['e8','h7'])
  assert.match(explain({level:15},fork),/e8.*h7/)
})
