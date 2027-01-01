import { Chess } from 'chess.js'
import { repertoire, pick, compatible, empty, statsFor, total, percent, color, instruction, mastered, unlocked } from './training.js'
import { session, get, set, identity, pref } from './storage.js'
import { symbols } from './pieces.js'
import { icons, icon } from './icons.js'
import { board } from './board.js'

const $ = selector => document.querySelector(selector)
icons()
symbols()
const ui = board($('#board'), tryMove)
let name, store, profile = empty(), recent = [], game, onProgress = false
const pause = ms => new Promise(resolve => setTimeout(resolve,ms))

function feedback(text, type='info') {
  const box = $('#feedback')
  box.className = type
  box.innerHTML = icon(type)+'<span></span>'
  box.lastElementChild.textContent = text
}

function showLogin() {
  store?.close()
  store = game = null
  recent = []
  onProgress = false
  profile = empty()
  $('#practice').classList.add('welcome')
  $('#practice').hidden = $('#welcome').hidden = $('.home').hidden = false
  $('#progress').hidden = $('#trainer').hidden = $('#account').hidden = $('nav').hidden = $('#sync').hidden = true
  document.querySelectorAll('.player').forEach(el => el.hidden=true)
  ui.setup(new Chess(),'w')
  $('#name').value = ''
}

function login(value) {
  name = value
  set(identity,name)
  $('#practice').classList.remove('welcome')
  $('#welcome').hidden = $('.home').hidden = true
  $('#trainer').hidden = $('#account').hidden = $('nav').hidden = false
  document.querySelectorAll('.player').forEach(el => el.hidden=false)
  $('.self .avatar').textContent = $('#account b').textContent = [...name][0].toUpperCase()
  $('#account span').textContent = $('#player').textContent = name
  store = session(name, (updated,status) => {
    profile = updated
    if (status!=='saving') {
      $('#sync').hidden = status==='saved'
      $('#sync').textContent = status==='volatile'
        ? 'Save pending. Keep this page open · Retry' : 'Offline · Saved on this device · Retry'
    }
    if (onProgress) progress()
  })
  store.sync()
  view(false)
  start(get(pref)==='recall'?'recall':'discover')
}

function view(stats) {
  onProgress = stats
  $('#practice').hidden = stats
  $('#progress').hidden = !stats
  $('#statsNav').setAttribute('aria-current',stats?'page':'false')
  $('#trainNav').setAttribute('aria-current',stats?'false':'page')
  if (stats) {progress(); store.sync()}
  window.scrollTo(0,0)
}

function start(mode, line, side = Math.random()<.5?'w':'b') {
  const suggested = line || pick(repertoire,profile,side,recent)
  const g = game = {
    round:crypto.randomUUID().replaceAll('-',''), seq:0, mode, side, suggested,
    line:mode==='discover'?null:suggested, chess:new Chess(), ply:0, lead:'',
    mistakes:0, hints:0, shown:false, finished:false
  }
  ui.setup(g.chess,side)
  $('#discover').setAttribute('aria-pressed',mode==='discover')
  $('#recall').setAttribute('aria-pressed',mode==='recall')
  $('.opponent .side').textContent = color(side==='b'?'w':'b')
  $('.self .side').textContent = color(side)
  tick(g)
}

function record(g,move) {
  store.record({round:g.round,seq:g.seq++,mode:g.mode,side:g.side,line:g.line?.id || '',
    step:Math.floor(g.ply/2),lead:g.lead,move})
}

function options(g) {
  return [...new Set(compatible(g.chess).map(line=>line.moves[g.ply]))]
}
function hint() {
  const g = game
  if (g.finished) return start('recall',g.line,g.side)
  if (g.busy || g.shown) return
  const m = (g.line || g.suggested).plies[g.ply]
  ui.hint(m)
  g.shown = true
  if (g.line) g.hints++
  record(g,'hint')
  feedback(instruction(m), 'bulb')
}

function render(g) {
  const {line,side,ply,finished} = g
  const done = Math.floor((ply+(side==='w'?1:0))/2)
  const length = line?.moves.length/2
  const clean = !g.mistakes && !g.hints
  $('#status').textContent = finished ? (clean?'Clean finish':'Line complete') :
    color(side)+(line?' · Move '+Math.min(done+1,length)+' of '+length:' · Free choice')
  $('#title').textContent = line?.name || (side==='w'?'Your first move':'Your first reply')
  $('#subtitle').textContent = line ? line.variation :
    'Choose a move below to find a matching opening.'
  $('#meter').innerHTML = line ? Array.from({length},(_,i)=>`<span class="${i<done?'filled':''}"></span>`).join(''):''
  $('#history').innerHTML = g.chess.history().map((san,i)=>
    (i%2===0?'<b>'+(1+i/2)+'.</b>':'')+'<span>'+san+'</span>').join('')
  const mine = !g.busy && !finished
  ui.enable(mine)
  $('.opponent .turn').textContent = finished?'':mine?'':'Thinking…'
  $('.self .turn').textContent = finished?'Complete':mine?'Your turn':''
  $('#hint').innerHTML = finished ? icon('repeat')+'Replay' : icon('bulb')+'Hint'
  $('#hint').disabled = !finished && !mine
  $('#next').innerHTML = finished ? 'Next line '+icon('arrow') : 'New line '+icon('skip')
  $('#next').classList.toggle('primary',finished)
  if (finished) feedback(line.idea,clean?'star':'check')
  else if (!line && mine) feedback('Try '+options(g).join(', ')+'. Tap a piece, then a marked square.','compass')
  else if (!mine) feedback('Watch the reply. You’re playing '+color(side)+'.')
  else feedback(line.idea, 'book')
}

async function tick(g) {
  if (g!==game) return
  g.finished = g.ply === g.line?.moves.length
  g.busy = !g.finished && g.chess.turn()!==g.side
  if (g.finished) {
    recent.unshift(g.line.id)
    recent = recent.slice(0,3)
  }
  render(g)
  if (!g.busy) return
  await pause(500)
  if (game!==g) return
  const move = g.chess.move((g.line || g.suggested).moves[g.ply++])
  if (g.ply===1) g.lead = move.lan
  ui.move(move)
  await pause(185)
  tick(g)
}

async function tryMove(from,to,dragged) {
  const g = game
  if (!g || g.busy || g.finished) return
  const m = g.chess.moves({square:from,verbose:true}).find(m=>m.to===to)
  if (!m) {
    g.busy = true
    ui.enable(false)
    ui.reject(from,to)
    feedback('That piece can’t move there. Tap it to see its legal moves.','x')
    await pause(500)
    if (game===g) { g.busy = false; ui.enable(true) }
    return
  }
  let message
  if (!g.line) {
    const pool = compatible(g.chess).filter(line=>line.moves[g.ply]===m.san)
    if (!pool.length) message = m.san+' is legal but outside this set. Try '+options(g).join(', ')+'. No penalty.'
    else g.line = pool.includes(g.suggested) ? g.suggested : pick(pool,profile,g.side,recent)
  } else if (g.line.moves[g.ply]!==m.san) {
    g.mistakes++
    message = m.san+' is legal, but this line goes another way. '+instruction(g.line.plies[g.ply])
  }
  record(g,m.lan)
  if (message) {
    g.busy = true
    ui.enable(false)
    ui.reject(from,to)
    feedback(message,'x')
    await pause(500)
    if (game!==g) return
    g.busy = false
    ui.enable(true)
    if (g.line) ui.hint(g.line.plies[g.ply])
    return
  }
  g.chess.move(m.san)
  g.ply++
  g.shown = false
  ui.move(m,dragged)
  tick(g)
}

function progress() {
  const summary = [
    [profile.rating,'Practice Elo'],
    [total(profile,'completed'),'Completed'],
    [percent(total(profile,'first'),total(profile,'tests')),'First try'],
    [total(profile,'clean'),'Clean lines']
  ]
  const rows = repertoire.map(line=>{
    const button = side => {
      const s = statsFor(profile,line,side)
      const score = s?.tests ? percent(s.first,s.tests) : 'Try'
      return `<button data-line="${line.id}" data-side="${side}" aria-label="Practice ${line.name} as ${color(side)}">
        ${mastered(s)?icon('star'):''}${score}${icon('arrow')}</button>`
    }
    return `<div class="row"><div><strong>${line.name}</strong><small>${line.variation}</small></div>${button('w')}${button('b')}</div>`
  })
  $('#progress').innerHTML = `<div class="eyebrow">Practice report</div><h1>Your progress</h1>
    <div class="summary">${summary.map(([n,title])=>'<div><b>'+n+'</b>'+title+'</div>').join('')}</div>
    <p>Practice Elo estimates opening recall only. Your first try counts once per position. Free choices don’t affect accuracy.</p>
    <h2>Opening library</h2><p>First-try accuracy by side. Pick a side to practice any opening.</p>
    <div class="library"><div class="row"><b>Opening</b><b>White</b><b>Black</b></div>${rows.join('')}</div>`
}
$('#progress').onclick = e => {
  const target = e.target.closest('[data-line]')
  if (!target) return
  view(false)
  start('recall',repertoire.find(l=>l.id===target.dataset.line),target.dataset.side)
}
$('#welcome').onsubmit = e => {
  e.preventDefault()
  const n = $('#name').value.trim()
  if (!n || /[\p{C}\p{Zl}\p{Zp}]/u.test(n)) {
    $('#name').setCustomValidity('Please enter a name without control characters.')
    return $('#name').reportValidity()
  }
  login(n)
}
$('#name').oninput = () => $('#name').setCustomValidity('')
$('#hint').onclick = hint
$('#next').onclick = ()=>start(game.mode)
for (const mode of ['discover','recall']) $('#'+mode).onclick = ()=>{
  if (game.mode!==mode) {set(pref,mode);start(mode)}
}
$('#trainNav').onclick = ()=>view(false)
$('#statsNav').onclick = ()=>view(true)
$('#account').onclick = ()=>$('#menu').showModal()
$('#about').onclick = ()=>$('#help').showModal()
for (const el of document.querySelectorAll('dialog')) {
  el.querySelector('.close').onclick = ()=>el.close()
}
$('#switch').onclick = ()=>{
  $('#menu').close()
  set(identity,null)
  showLogin()
}
$('#sync').onclick = ()=>store?.sync()
window.addEventListener('online',()=>store?.sync())
document.addEventListener('visibilitychange',()=>{if (!document.hidden) store?.sync()})
if (get(identity)) login(get(identity))
else showLogin()
