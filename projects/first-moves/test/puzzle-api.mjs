import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

const url = 'http://127.0.0.1:18731/first-moves/api.php'
const id = () => randomBytes(16).toString('hex')
const pack = level => JSON.parse(readFileSync(new URL('../../../public/first-moves/puzzles/L'+level+'.json',import.meta.url)))
async function send(name,events=[],status=200) {
  const response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({name,events})})
  const data = await response.json()
  assert.equal(response.status,status,JSON.stringify(data))
  return data
}
function solve(level,alternate=false) {
  const [key,[fen,lead, , ,turns]] = Object.entries(pack(level)).find(([,row])=>!alternate || row[4].at(-1)[1].includes(' '))
  const side = (fen.split(' ')[1]==='w')!==!!lead?'w':'b'
  const common = {mode:'puzzle',round:id(),line:'L'+level+':'+key,side,lead:''}
  return turns.map(([,answers],step)=>({...common,seq:step,step,move:answers.split(' ').at(alternate?-1:0)}))
}

test('puzzles have their own results, streak and review list, never changing opening stats',async()=>{
  const player=id()
  const opening={mode:'recall',line:'italian',side:'w',move:'d2d4',lead:'',round:id(),step:0,seq:0}
  const before=await send(player,[opening])
  const [a]=solve(1)
  const events=[{...a,move:'a1b1'},{...a,seq:1,move:'hint'},{...a,seq:2}]
  const p=await send(player,events)
  assert.deepEqual(await send(player,events),p)
  assert.equal(p.revision,4)
  for(const field of ['drills','rating','lines']) assert.deepEqual(p[field],before[field])
  assert.deepEqual(p.puzzles.review,[a.line])
  assert.deepEqual(p.puzzles.levels.L1,{solved:1,clean:0,hints:1,mistakes:1,correct:1,seen:['r00']})
  const more=await send(player,[...solve(1),...solve(12,true),...solve(18)])
  assert.equal(more.puzzles.streak,3)
  assert.equal(more.puzzles.solved,4)
  assert.deepEqual(more.puzzles.levels.L1.seen,['r00'])
  assert.deepEqual(more.puzzles.review,[])
  const miss=await send(player,[{...a,round:id(),move:'a1b1'}])
  assert.equal(miss.puzzles.streak,0)
  assert.equal(miss.puzzles.best,3)
  assert.equal((await send(id())).puzzles,undefined)
})

test('puzzle packs validate sides, promotion, turns and legal alternatives, including retries',async()=>{
  const player=id()
  const [first,second]=solve(18)
  for(const override of [{side:first.side==='b'?'w':'b'},{step:1},{move:'illegal:a1a8'},
    {move:'a1a1'},{line:'../L2:r00'},{line:'L1:notid'},{line:'L99:r00'},{lead:'e2e4'}]){
    await send(player,[{...first,...override}],422)
  }
  await send(player,[second],422)
  await send(player,[first,{...second,line:'L1:r01'}],422)
  await send(player,[first,second,{...second,seq:2,step:2}],422)
  assert.equal((await send(player)).revision,0)
  const [promotion]=solve(10)
  const p=await send(player,[{...promotion,move:'e7e8r'},{...promotion,seq:1},...solve(11)])
  assert.equal(p.puzzles.mistakes,1)
  assert.equal(p.puzzles.solved,2)
  assert.equal(p.puzzles.clean,1)
  const events=[first,second,...solve(35)]
  await Promise.all([send(player,events),send(player,events)])
  const goal=await send(player)
  assert.equal(goal.puzzles.solved,4)
  assert.equal(goal.puzzles.correct,8)
})

test('every level can finish and save, including castling and multiple moves',async()=>{
  const player=id()
  for(let level=1;level<=36;level++){
    const p=await send(player,solve(level))
    assert.equal(p.puzzles.solved,level)
    assert.equal(p.puzzles.levels['L'+level].seen.length,1)
    assert.equal(p.puzzles.streak,level)
    assert.deepEqual(p.lines,{})
  }
})
