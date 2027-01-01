import { test, afterEach } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { preferredLanguage, setLanguage, t, count, messages } from '../src/i18n.js'
import { notation, instruction, squareLabel, describe } from '../src/chess-text.js'
import { repertoire } from '../src/training.js'
import { why } from '../src/coaching.js'

afterEach(()=>setLanguage('en'))

test('saved language wins, otherwise use Polish for Polish browsers and English elsewhere',()=>{
  assert.equal(preferredLanguage('en','pl-PL'),'en')
  assert.equal(preferredLanguage('pl','en-GB'),'pl')
  assert.equal(preferredLanguage(null,'pl-PL'),'pl')
  assert.equal(preferredLanguage('invalid','pl'),'pl')
  assert.equal(preferredLanguage(null,'de-DE'),'en')
  assert.equal(preferredLanguage(null,'please'),'en')
})

test('translated page controls, Polish plurals and positional arguments',async()=>{
  const html = await readFile(new URL('../../../public/first-moves/index.html',import.meta.url),'utf8')
  for (const [,key] of html.matchAll(/data-(?:label|i18n)="([^"]+)"/g)) assert.ok(messages[key],key)
  for(const [key,pair] of Object.entries(messages)) {
    assert.equal(pair.length,2,key)
    assert.ok(pair.every(text=>text.trim()),key)
  }
  assert.equal(count(1,'move'),'1 move')
  assert.equal(count(2,'move'),'2 moves')
  setLanguage('pl')
  assert.deepEqual([0,1,2,5,12,22,101,112].map(n=>count(n,'mistake')),
    ['0 błędów','1 błąd','2 błędy','5 błędów','12 błędów','22 błędy','101 błędów','112 błędów'])
  assert.equal(count(1,'hint'),'1 podpowiedź')
  assert.equal(count(4,'different'),'4 różne debiuty')
  assert.equal(t('extend',5,'czarnymi'),'Zagraj czarnymi aż do ruchu nr 5.')
})

test('Polish installation keeps the same home screen app, launch URL, scope and icons',async()=>{
  const load = async file=>JSON.parse(await readFile(new URL('../../../public/first-moves/'+file,import.meta.url),'utf8'))
  const en = await load('manifest.webmanifest')
  const pl = await load('manifest.pl.webmanifest')
  setLanguage('pl')
  assert.deepEqual(pl,{...en,lang:'pl',description:t('description')})
})

test('localize piece names and notation without changing squares, disambiguation, captures or checks',()=>{
  const moves = ['Nf3','Nbxd2','Bxd2+','Qb6','Rfe1','Kf2','O-O','O-O-O','exd4','e8=Q#']
  assert.deepEqual(moves.map(notation),moves)
  setLanguage('pl')
  assert.deepEqual(moves.map(notation),['Sf3','Sbxd2','Gxd2+','Hb6','Wfe1','Kf2','O-O','O-O-O','exd4','e8=H#'])
  assert.equal(instruction({piece:'k',san:'O-O',from:'e1',to:'g1'}),'Roszada · Król e1 → g1')
  assert.equal(squareLabel('e2',{type:'p',color:'w'}),'e2 biały pion')
  assert.equal(squareLabel('a8',{type:'r',color:'b'}),'a8 czarna wieża')
  assert.equal(squareLabel('g1',{type:'n',color:'w'}),'g1 biały skoczek')
  assert.equal(squareLabel('d8',{type:'q',color:'b'}),'d8 czarny hetman')
  assert.equal(squareLabel('f1',{type:'b',color:'w'}),'f1 biały goniec')
  assert.equal(squareLabel('e8',{type:'k',color:'b'}),'e8 czarny król')
})

test('Polish gambit names and numbered moves match the taught side and position',()=>{
  setLanguage('pl')
  const lesson = id => describe(repertoire.find(line=>line.id===id))
  assert.equal(lesson('queens').name,'Gambit hetmański')
  assert.equal(lesson('accepted').name,'Gambit hetmański')
  assert.equal(lesson('kings').name,'Gambit królewski')
  assert.equal(lesson('london-queen').variation,'Wariant z 5…Hb6')
  for (const line of repertoire) {
    const {variation,idea} = describe(line)
    const text = [variation,idea,...line.plies.map((_,ply)=>why(line,ply))].join(' ')
    for (const [label,number,separator,san] of text.matchAll(/(\d+)([.…])([a-zA-Z0-9+#-]+)/g)) {
      const ply = (Number(number)-1)*2 + Number(separator==='…')
      assert.equal(san,notation(line.moves[ply]),line.id+' '+label)
    }
  }
})

test('each opening, branch and coached move is available in both languages and keeps its canonical moves',()=>{
  const book = JSON.stringify(repertoire)
  for (const line of repertoire) {
    setLanguage('en')
    const cues = line.plies.map((_,ply)=>why(line,ply))
    assert.equal(describe(line),line)
    setLanguage('pl')
    const info = describe(line)
    assert.ok(info.name && info.variation && info.idea,line.id)
    assert.notEqual(info.name,line.name,line.id)
    assert.notEqual(info.idea,line.idea,line.id)
    assert.equal(info.cues?.length,line.cues?.length,line.id)
    for (const [ply,move] of line.plies.entries()) {
      const key = line.id+' '+move.san
      assert.ok(why(line,ply)?.trim(),key)
      assert.notEqual(why(line,ply),cues[ply],key)
      assert.doesNotMatch(instruction(move)+why(line,ply),/undefined|\b(?:pawn|king|queen|bishop|rook|knight)\b/i,key)
    }
  }
  assert.equal(JSON.stringify(repertoire),book)
})
