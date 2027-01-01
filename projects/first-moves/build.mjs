import { build } from 'esbuild'
import { Chess } from 'chess.js'
import { readFile, writeFile, copyFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { lines } from './src/lines.js'
import { studyLines } from './src/study-lines.js'
import { londonReplies, replyStep } from './src/plans.js'
import { messages } from './src/i18n.js'

const dir = '../../public/first-moves/'
const book = {}
for (const { id, level, moves, parent, prefix, fork, review } of [...lines,...studyLines]) {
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
  if (review) for (const ply of plies.slice(0,review)) ply.reviewLevel = 1
  if (parent) {
    const base = book[parent]
    if (base.plies.length>=plies.length || base.plies.some((p,i)=>p.uci!==plies[i].uci)) throw Error('Prefix mismatch: '+id)
    for (let i=0;i<(fork??prefix);i++) plies[i].reviewLevel = i<prefix ? base.level : 2
  }
}
for(const group of londonReplies.values()) {
  for(const line of group) book[line.id].guidedStart=replyStep
}
await writeFile(dir+'book.json', JSON.stringify(book) + '\n')
await copyFile('node_modules/chess.js/LICENSE', dir+'chess-LICENSE.txt')
await copyFile('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-ext-wght-normal.woff2',dir+'dm-sans-latin-ext.woff2')
const fontLicense = await readFile('node_modules/@fontsource-variable/dm-sans/LICENSE','utf8')
await writeFile(dir+'dm-sans-OFL.txt',fontLicense.replace(/[ \t]+$/gm,''))
const manifest = JSON.parse(await readFile(dir+'manifest.webmanifest','utf8'))
await writeFile(dir+'manifest.pl.webmanifest', JSON.stringify({...manifest,lang:'pl',description:messages.description[1]},null,2)+'\n')
await build({entryPoints:['src/app.js'], outfile:dir+'trainer.js', bundle:true, format:'esm',
  loader:{'.wav':'binary'},
  target:'es2020', minify:true, banner:{js:'/*! First Moves · Includes chess.js (BSD-2-Clause), see chess-LICENSE.txt. */'}})
let html = await readFile(dir+'index.html','utf8')
for (const file of ['trainer.js','style.css']) {
  const hash = createHash('sha256').update(await readFile(dir+file)).digest('hex').slice(0,10)
  html = html.replace(new RegExp(file+'(\\?v=\\w+)?'), file+'?v='+hash)
}
await writeFile(dir+'index.html', html)
