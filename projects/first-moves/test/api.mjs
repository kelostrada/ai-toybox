import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { repertoire,byId } from '../src/training.js'
import { plans, londonReplies } from '../src/plans.js'

const url = 'http://127.0.0.1:18731/first-moves/api.php'
const id = () => randomBytes(16).toString('hex')
async function send(name,events=[],status=200) {
  const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({name,events})})
  const data = await response.json()
  assert.equal(response.status,status,JSON.stringify(data))
  return data
}
function round(line='italian',side='w',mode='recall',extras={}) {
  const plies = byId.get(line).plies
  const common = {round:id(),line,side,mode,lead:side==='b'?plies[0].lan:''}
  return plies.filter((_,i)=>i%2===Number(side==='b')).flatMap((ply,step) =>
    [...(extras[step]||[]),ply.lan].map(move => ({...common,step,move}))
  ).map((event,seq)=>({...event,seq}))
}

test('no bulk profile reads, empty keys or arbitrary counters', async()=>{
  assert.equal((await fetch(url)).status,405)
  assert.equal((await fetch(url,{method:'POST',body:'{}'})).status,415)
  for(const name of ['','  ','a'.repeat(33),[],null,'x\n']) await send(name,[],422)
  const n = id()
  await send(n,[{rating:2000}],422)
  assert.deepEqual((await send(n)).lines,{})
  assert.equal((await send(n)).rating,300)
  assert.equal((await send('Łódź ♞ '+id().slice(0,8))).rating,300)
})

test('commit, retry, and concurrent batches cannot lose or duplicate attempts',async()=>{
  const n = id()
  const a = round(), b = round('four','b')
  await send(n,a.slice(0,1))
  const p = await send(n,a)
  assert.equal(p.revision,3)
  assert.equal(p.lines['italian.w'].clean,1)
  await Promise.all([send(n,a),send(n,b),send(n,b),send(n,[...a,...b])])
  const final = await send(n)
  assert.equal(final.revision,6)
  assert.equal(final.lines['four.b'].first,3)
  assert.equal(final.lines['italian.w'].completed,1)
  assert.equal(final.lines['four.b'].completed,1)
  assert.equal((await send(id())).revision,0)
})

test('out-of-order, changed-side, fake illegal, malformed and post-completion events roll back',async()=>{
  const n = id(), moves = round()
  const [a,b,c] = moves
  await send(n,[a,c],422)
  await send(n,[a,{...b,side:'b'}],422)
  await send(n,[a,{...b,line:'four'}],422)
  await send(n,[{...a,move:'illegal:e2e4'}],422)
  await send(n,[{...a,move:'a1h7'}],422)
  await send(n,[...moves,{...c,seq:3,step:3}],422)
  await send(n,Array(65).fill(a),422)
  assert.equal((await send(n)).revision,0)
})

test('slips queued by older clients leave the first legal move and clean finish intact',async()=>{
  const n = id()
  const events = round('italian','w','recall',{0:['illegal:e2e6','illegal:b1b4'],1:['illegal:g1g3'],2:['illegal:f1c5']})
  const pending = await send(n,events.slice(0,2))
  assert.equal(pending.rating,300)
  assert.deepEqual(pending.lines,{})
  const saved = await send(n,events)
  assert.deepEqual(await send(n,events),saved)
  const baseline = await send(id(),round())
  assert.equal(saved.rating,baseline.rating)
  const {last,...actual} = saved.lines['italian.w']
  const {last:time,...expected} = baseline.lines['italian.w']
  assert.deepEqual(actual,expected)
  assert.equal(actual.clean,1)
  assert.equal(actual.first,3)
})

test('an illegal move cannot hide a real mistake or reset a hint',async()=>{
  const n = id(), events = round('italian','w','recall',{0:['d2d4','illegal:e2e6','hint'],1:['hint','illegal:g1g3']})
  const loss = await send(n,events.slice(0,1))
  assert.ok(loss.rating<300)
  const retry = await send(n,events.slice(0,4))
  assert.equal(loss.rating,retry.rating)
  const s = (await send(n,events)).lines['italian.w']
  assert.equal(s.first,1)
  assert.equal(s.tests,3)
  assert.equal(s.correct,3)
  assert.equal(s.hints,2)
  assert.equal(s.mistakes,1)
  assert.equal(s.clean,0)
  assert.equal(s.completed,1)
  assert.equal(s.spots.m0.lastMiss,'d2d4')
  assert.equal(s.spots.m0.mistakes,1)
})

test('free moves and guided practice do not earn rating or incur penalties',async()=>{
  const n = id()
  const events = round('italian','b','discover',{0:['d7d6','hint','illegal:e7e4']})
  for(const e of events.slice(0,3)) e.line=''
  const p = await send(n,events.slice(0,4))
  assert.equal(p.rating,300)
  assert.equal(p.explored,2)
  assert.equal(p.choices,1)
  const b = (await send(n,events)).lines['italian.b']
  assert.equal(b.tests,2)
  assert.equal(b.first,2)
  assert.equal(b.clean,1)
  const guided = await send(id(),round('italian','w','learn',{0:['d2d4','illegal:e2e6'],1:['illegal:g1g3']}))
  const s = guided.lines['italian.w']
  assert.equal(guided.rating,300)
  assert.equal(s.completed,1)
  assert.equal(s.learned,1)
  assert.equal(s.tests,0)
  assert.equal(s.clean,0)
  assert.equal(s.guidedErrors,1)
  assert.equal(s.spots.m0.lastMiss,'d2d4')
})

test('all plans save clean finishes, share existing results and keep individual mistakes',async()=>{
  const name=id()
  await send(name,round('london','w','learn'))
  for(const plan of Object.values(plans)) for(const line of plan.lines) {
    const events=round(line.id,plan.side)
    const saved=await send(name,events)
    const s=saved.lines[line.id+'.'+plan.side]
    assert.equal(s.first,events.length,line.id)
    assert.equal(s.clean,1)
  }
  const events=round('lon-take','w','recall',{3:['g1f3']})
  const saved=await send(name,events)
  assert.deepEqual(await send(name,events),saved)
  assert.equal(Object.keys(saved.lines).length,63)
  assert.equal(saved.lines['london.w'].learned,1)
  assert.equal(saved.lines['london.w'].completed,2)
  assert.equal(saved.drills['lon-take.w.3'].errors.g1f3,1)
})

test('London shortcuts store actual guided answers and never skip scored moves',async()=>{
  const name=id()
  const from=(line,step,mode='learn')=>round(line,'w',mode).slice(step).map((event,seq)=>({...event,seq}))
  for(const line of [...londonReplies.values()].flat()) {
    const events=from(line.id,2)
    const p=await send(name,events)
    assert.deepEqual(await send(name,events),p)
    const stats=p.lines[line.id+'.w']
    assert.equal(p.rating,300)
    assert.equal(stats.tests,0)
    assert.equal(stats.clean,0)
    assert.equal(stats.learned,1)
    assert.equal(stats.correct,line.moves.length/2-2)
    assert.deepEqual(Object.keys(stats.spots),events.map(e=>'m'+e.step))
  }
  const key=londonReplies.get('Nc6')[0].id
  for(const mode of ['recall','discover']) await send(name,from(key,2,mode),422)
  for(const start of [1,3,4]) await send(name,from(key,start),422)
  await send(name,from('italian',2),422)
  const [a,b]=from(key,2)
  await send(name,[a,{...b,step:4}],422)
  const retry=await send(name,[{...a,move:'g1f3'},{...a,seq:1}])
  assert.equal(retry.drills[key+'.w.2'].errors.g1f3,1)
})

test('complete all line/color combinations on a single shared profile',async()=>{
  const n = id()
  let expected = 0, last
  for(const line of repertoire) for(const side of ['w','b']) {
    const events = round(line.id,side)
    last = await send(n,events)
    const s = last.lines[line.id+'.'+side]
    assert.equal(s.correct,events.length)
    assert.equal(s.first,events.length)
    assert.equal(s.clean,1)
    expected += events.length
  }
  assert.equal(last.revision,expected)
  assert.equal(Object.keys(last.lines).length,repertoire.length*2)
})

test('repeating the familiar opening cannot inflate continuation strength or rewrite the short line',async()=>{
  const player=id()
  const original=await send(player,[...round(),...round()])
  const main=round('italian-quiet','w','recall',{3:['hint'],4:['hint']})
  const halfway=await send(player,main.slice(0,3))
  assert.equal(halfway.lines['italian-quiet.w'].strength,.45)
  assert.equal(halfway.lines['italian-quiet.w'].first,3)
  const final=await send(player,main)
  assert.deepEqual(final.lines['italian.w'],original.lines['italian.w'])
  assert.ok(final.lines['italian-quiet.w'].strength < .3)
  assert.equal(final.lines['italian-quiet.w'].clean,0)
})

test('a different coach reply starts measuring strength at the response, even after extra shared moves',async()=>{
  for (const [line,side,reviewed] of [['italian-counters','w',4],['italian-open','b',4],['french-euwe','w',5]]) {
    const player=id(), turns=round(line,side)
    const key=line+'.'+side
    const before=await send(player,turns.slice(0,reviewed))
    assert.equal(before.lines[key].strength,.45)
    const after=await send(player,[turns[reviewed]])
    assert.ok(after.lines[key].strength>.45)
  }
})

function drill(source, ...moves) {
  const key = id()
  return moves.map((move,seq)=>({...source,round:key,seq,mode:'drill',move}))
}

test('drills use real missed positions, count each wrong reply and isolate scores on both sides',async()=>{
  for (const [side,wrong,other] of [['w','g1h3','b1c3'],['b','g8f6','d7d6']]) {
    const n = id(), moves = round('italian',side,'recall',{0:['hint'],1:[wrong,wrong,other]})
    const before = await send(n,moves)
    const key = 'italian.'+side+'.1'
    assert.deepEqual(Object.keys(before.drills),[key])
    assert.deepEqual(before.drills[key].errors,{[wrong]:2,[other]:1})
    const source = moves.find(e=>e.step===1 && ![wrong,other].includes(e.move))
    const events = drill(source,other,'hint',source.move)
    const p = await send(n,events)
    assert.deepEqual(await send(n,events),p)
    assert.deepEqual(p.lines,before.lines)
    assert.equal(p.rating,before.rating)
    assert.equal(p.revision,before.revision+3)
    assert.deepEqual(p.drills[key],{...before.drills[key],tests:1,first:0,completed:1,mistakes:1,hints:1,streak:0})
    const fresh = await send(n,[...drill(source,source.move),...drill(source,source.move)])
    assert.deepEqual(fresh.drills[key],{...p.drills[key],tests:3,first:2,completed:3,streak:2})
    const again = await send(n,round('italian',side,'learn',{1:[wrong]}))
    assert.equal(again.drills[key].streak,0)
    assert.equal(again.drills[key].errors[wrong],3)
    assert.equal(again.drills[key].tests,3)
    assert.deepEqual((await send(id())).drills,{})
  }
})

test('drills reject invented mistakes, illegal moves, skipping steps, and continuing after a correct answer',async()=>{
  const n = id(), turns = round('italian','w','recall',{0:['illegal:e2e6'],1:['g1h3'],2:['f1b5']})
  const [a,b] = drill(turns[2],'hint','g1f3')
  await send(n,[a],422)
  const before = await send(n,turns)
  assert.deepEqual(Object.keys(before.drills),['italian.w.1','italian.w.2'])
  await send(n,[{...a,step:0}],422)
  await send(n,[{...a,move:'illegal:g1g3'}],422)
  await send(n,[{...a,move:'g1g3'}],422)
  await send(n,[a,{...b,step:2,move:'f1c4'}],422)
  await send(n,[a,{...b,mode:'recall'}],422)
  await send(n,[a,b,{...b,seq:2}],422)
  await send(n,[a,b,{...b,seq:2,step:2,move:'f1c4'}],422)
  assert.deepEqual(await send(n),before)
  const after = await send(n,[a,b])
  assert.equal(after.drills['italian.w.1'].first,0)
  assert.equal(after.drills['italian.w.1'].hints,1)
  assert.equal(after.drills['italian.w.1'].completed,1)
})

test('free exploration, slips and hints never create a drill, even before the first legal move',async()=>{
  const n = id(), moves = round('italian','w','discover',{0:['a2a3'],1:['illegal:g1g3','hint']})
  moves[0].line = ''
  const p = await send(n,moves)
  assert.deepEqual(p.drills,{})
  const first = round('london','w','recall',{0:['e2e4']})
  const [miss,right] = first
  const p2 = await send(n,[miss,...drill(right,right.move)])
  assert.equal(p2.drills['london.w.0'].first,1)
  assert.equal(p2.lines['london.w'].completed,0)
  assert.equal(p2.lines['london.w'].correct,0)
  assert.equal(p2.lines['london.w'].mistakes,1)
})
