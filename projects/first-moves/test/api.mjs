import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { repertoire } from '../src/training.js'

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
  const plies = repertoire.find(l=>l.id===line).plies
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
