import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { plans, decision, planProgress, planPick, londonReplies, replyStep, nextReply } from '../src/plans.js'
import { allLessons, byId, empty, repertoire } from '../src/training.js'
import { setLanguage } from '../src/i18n.js'
import { describe } from '../src/chess-text.js'
import { why } from '../src/coaching.js'
import { mistakes, drillPosition } from '../src/drills.js'

const book=JSON.parse(readFileSync(new URL('../../../public/first-moves/book.json',import.meta.url)))
const courses=Object.values(plans)

test('plans reuse existing lesson IDs and have bilingual teaching notes for every move',()=>{
  assert.equal(repertoire.length,49)
  assert.equal(allLessons.length,103)
  assert.equal(byId.size,allLessons.length)
  assert.deepEqual(Object.keys(book),allLessons.map(line=>line.id))
  assert.deepEqual(courses.map(p=>[p.id,p.side,p.lines.length]),[['london','w',36],['italian','w',10],['solid','b',17]])
  const all=courses.flatMap(plan=>plan.lines)
  assert.equal(new Set(all).size,63)
  assert.equal(all.filter(l=>repertoire.includes(l)).length,9)
  for(const line of all) {
    for(const lang of ['en','pl']) {
      setLanguage(lang)
      const {name,variation,idea}=describe(line)
      assert.ok(name && variation && idea,line.id)
      for(const [ply,move] of line.plies.entries()) {
        assert.ok(why(line,ply),line.id+' '+lang+' '+move.san)
        const entry=book[line.id].plies[ply]
        assert.equal(entry.uci,move.lan)
        if(line.study) assert.equal(entry.reviewLevel,ply<line.review?1:undefined)
      }
    }
  }
})

test('in each plan the opponent determines every fork, even across transpositions',()=>{
  for(const plan of courses) {
    const choices=new Map()
    for(const line of plan.lines) {
      const {fork,previous}=decision(plan,line)
      if(previous) {
        assert.notEqual(fork%2,Number(plan.side==='b'),line.id)
        assert.notEqual(previous,line.moves[fork])
      }
      const chess=new Chess()
      for(const san of line.moves) {
        if(chess.turn()===plan.side) {
          const key=chess.fen().split(' ').slice(0,4).join(' ')
          if(choices.has(key)) assert.equal(san,choices.get(key),line.id+' '+key)
          choices.set(key,san)
        }
        assert.equal(chess.move(san,{strict:true}).san,san)
      }
    }
  }
  for(const l of plans.london.lines) assert.deepEqual([l.moves[0],l.moves[2]],['d4','Bf4'])
  for(const l of plans.italian.lines) assert.deepEqual(l.moves.slice(0,5),['e4','e5','Nf3','Nc6','Bc4'])
  assert.deepEqual(new Set(plans.solid.lines.map(l=>l.moves[0])),new Set(['e4','d4','c4','Nf3','g3']))
  for(const l of plans.solid.lines) assert.deepEqual([l.moves[1],l.moves[3]].sort(),['c6','d5'])
})

test('each plan introduces one reply at a time and stays on the chosen side',()=>{
  for(const plan of courses) {
    const profile=empty(), {lines,side,initial}=plan
    assert.equal(initial,plan.id==='london'?7:2)
    assert.equal(planPick(plan,profile),lines[0])
    profile.lines[lines[0].id+'.'+(side==='w'?'b':'w')]={clean:3}
    profile.lines[lines.at(-1).id+'.'+side]={clean:1}
    profile.lines[lines[0].id+'.'+side]={learned:1}
    assert.deepEqual(planProgress(plan,profile).active,lines.slice(0,initial))
    assert.equal(planPick(plan,profile,[lines[0].id]),lines[1])
    for(let i=0;i<lines.length-initial;i++){
      profile.lines[lines[i].id+'.'+side]=i%2?{clean:1}:{learned:2}
      const {active}=planProgress(plan,profile)
      assert.deepEqual(active,lines.slice(0,i+initial+1))
      for(const n of [0,.5,.75,.99]){
        const next=planPick(plan,profile,[lines[i].id],()=>n)
        assert.ok(active.includes(next))
        assert.notEqual(next,lines[i])
      }
    }
  }
})

test('London varies early even on a fresh profile and can start at the photographed position',()=>{
  const {london}=plans, profile=empty()
  const {active}=planProgress(london,profile)
  assert.deepEqual(new Set(active.map(l=>l.moves[3])),new Set(['Nf6','Nc6','Bf5','Bg4','c5','e6']))
  const knight=planPick(london,profile,['london'],()=>.99)
  assert.equal(knight,londonReplies.get('Nc6')[0])
  assert.deepEqual(knight.moves.slice(0,8),['d4','d5','Bf4','Nc6','e3','f5','Nf3','e6'])
  const alternatives=london.lines.filter(l=>l.moves[1]==='d5' && l.moves[3]==='Nc6')
  assert.deepEqual(new Set(alternatives.map(l=>l.moves[5])),new Set(['f5','Nf6','Bf5','e6','e5']))
  for(const n of [0,.5,.75,.99]){
    const recent=[]
    for(let i=0;i<12;i++){
      const line=planPick(london,profile,recent.map(l=>l.id),()=>n)
      assert.ok(!recent.some(last=>last.moves[3]===line.moves[3]))
      recent.unshift(line)
      recent.length=Math.min(3,recent.length)
    }
  }
})

test('only approved London replies are direct guided starts, with specific answers to threats',()=>{
  assert.equal(londonReplies.size,12)
  assert.equal(Object.values(book).filter(l=>l.guidedStart).length,20)
  for(const [san,group] of londonReplies){
    const replies=plans.london.lines.filter(l=>l.moves[1]==='d5' && l.moves[3]===san)
    assert.deepEqual(group.map(l=>l.moves[5]),[...new Set(replies.map(l=>l.moves[5]))])
    for(const [i,line] of group.entries()){
      assert.deepEqual(line.moves.slice(0,replyStep*2),['d4','d5','Bf4',san])
      assert.equal(book[line.id].guidedStart,2)
      assert.equal(nextReply(line),group[i+1])
      assert.equal(line.moves[4],({Bg4:'Nf3',g5:'Bxg5',e5:'Bxe5'})[san]||'e3')
    }
  }
  const chess=new Chess()
  for(const san of ['d4','d5','Bf4','Nc6']) chess.move(san)
  assert.equal(chess.fen().split(' ')[0],'r1bqkbnr/ppp1pppp/2n5/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR')
  assert.deepEqual(chess.attackers('d4','b'),['c6'])
  assert.deepEqual(chess.attackers('d4','w'),['d1'])
  chess.move('e3')
  assert.deepEqual(chess.attackers('d4','w').sort(),['d1','e3'])
})

test('a shared London mistake is grouped, a different position is playable as a single move',()=>{
  const entry=(move,lastMiss)=>({errors:{[move]:1},lastMiss,tests:1,first:0,streak:0})
  const items=mistakes({drills:{
    'london.w.1':entry('c2c4',1),'lon-take.w.1':entry('c2c4',2),'lon-take.w.3':entry('g1f3',3)
  }})
  assert.equal(items.length,2)
  assert.equal(items[0].misses,2)
  const {chess,miss}=drillPosition(items[1])
  assert.equal(miss,'Nf3')
  assert.equal(chess.move('exd4').lan,'e3d4')
})
