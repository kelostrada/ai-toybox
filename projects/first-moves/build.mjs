import { build } from 'esbuild'
import { Chess } from 'chess.js'
import { readFile, writeFile, copyFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { lines } from './src/lines.js'

const dir = '../../public/first-moves/'
const book = {}
for (const { id, level, moves, parent, prefix, fork } of lines) {
  if (book[id] || moves.length % 2 !== 0) throw Error(id)
  const chess = new Chess()
  const plies = moves.map(san => {
    const own = chess.board().flat().filter(p => p?.color === chess.turn()).map(p => p.square)
    const legal = chess.moves({ verbose: true }).map(m => m.lan)
    const move = chess.move(san, { strict: true })
    if (san !== move.san) throw Error(id + ' ' + san)
    return { san, uci: move.lan, legal, own }
  })
  book[id] = { level, plies }
  if (parent) {
    const base = book[parent]
    if (base.plies.length>=plies.length || base.plies.some((p,i)=>p.uci!==plies[i].uci)) throw Error('Prefix mismatch: '+id)
    for (let i=0;i<(fork??prefix);i++) plies[i].reviewLevel = i<prefix ? base.level : 2
  }
}
await writeFile(dir+'book.json', JSON.stringify(book) + '\n')
await copyFile('node_modules/chess.js/LICENSE', dir+'chess-LICENSE.txt')
await build({entryPoints:['src/app.js'], outfile:dir+'trainer.js', bundle:true, format:'esm',
  target:'es2020', minify:true, banner:{js:'/*! First Moves · Includes chess.js (BSD-2-Clause), see chess-LICENSE.txt. */'}})
let html = await readFile(dir+'index.html','utf8')
for (const file of ['trainer.js','style.css']) {
  const hash = createHash('sha256').update(await readFile(dir+file)).digest('hex').slice(0,10)
  html = html.replace(new RegExp(file+'(\\?v=\\w+)?'), file+'?v='+hash)
}
await writeFile(dir+'index.html', html)
