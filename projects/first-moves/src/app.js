import { Chess } from 'chess.js'
import { repertoire, pick, compatible, empty, color, instruction, rotation, followUps, followUp, statsFor, opening } from './training.js'
import { session, get, set, identity, pref, colorPref, autoPref } from './storage.js'
import { symbols } from './pieces.js'
import { icons, icon } from './icons.js'
import { board } from './board.js'
import { why } from './coaching.js'
import { report } from './progress.js'

const $ = selector => document.querySelector(selector)
const standalone = matchMedia('(display-mode: standalone)')
function displayMode() {
  document.documentElement.classList.toggle('standalone', standalone.matches || navigator.standalone===true)
}
displayMode()
standalone.addEventListener('change',displayMode)
icons()
symbols()
const ui = board($('#board'), tryMove)
let name, store, profile = empty(), recent = [], game, onProgress = false
const pause = ms => new Promise(resolve => setTimeout(resolve,ms))
const modes = ['discover','learn','recall']
let advanceTimer
const progress = report($('#progress'), (mode,line,side)=>{
  view(false)
  start(mode,line,side)
})

function feedback(text, type='info') {
  const box = $('#feedback')
  box.className = type
  box.innerHTML = icon(type)+'<span></span>'
  box.lastElementChild.textContent = text
  box.scrollTop = 0
}

function showLogin() {
  clearTimeout(advanceTimer)
  store?.close()
  store = game = null
  recent = []
  progress.reset()
  onProgress = false
  profile = empty()
  $('#practice').classList.add('welcome')
  $('#practice').hidden = $('#welcome').hidden = $('.home').hidden = false
  $('#progress').hidden = $('#trainer').hidden = $('#account').hidden = $('nav').hidden = $('#sync').hidden = true
  document.querySelectorAll('.player').forEach(el => el.hidden=true)
  ui.setup(new Chess(),'w')
  $('#name').value = ''
}

async function login(value) {
  name = value
  const submit = $('#welcome button')
  submit.disabled = true
  submit.textContent = 'Loading progress…'
  if (!$('#board').children.length) ui.setup(new Chess(),'w')
  set(identity,name)
  $('.self .avatar').textContent = $('#account b').textContent = [...name][0].toUpperCase()
  $('#account span').textContent = $('#player').textContent = name
  store = session(name, (updated,status) => {
    profile = updated
    $('#rating').textContent = '· '+profile.rating+' practice Elo'
    if (status!=='saving') {
      $('#sync').hidden = status==='saved'
      $('#sync').textContent = status==='volatile'
        ? 'Save pending. Keep this page open · Retry' : 'Offline · Saved on this device · Retry'
    }
    if (onProgress) progress.render(profile,get(colorPref))
    if (game?.finished && status==='saved') finishAction(game)
  })
  // Wait for this player's history on a new device. Fall back to the cache on a slow link.
  await Promise.race([store.sync(),pause(2500)])
  recent = [...new Set(Object.entries(profile.lines).sort(([,a],[,b])=>b.last-a.last)
    .map(([key])=>key.split('.')[0]))].slice(0,3)
  submit.disabled = false
  submit.innerHTML = 'Start training '+icon('arrow')
  $('#practice').classList.remove('welcome')
  $('#welcome').hidden = $('.home').hidden = true
  $('#trainer').hidden = $('#account').hidden = $('nav').hidden = false
  document.querySelectorAll('.player').forEach(el => el.hidden=false)
  view(false)
  start(modes.includes(get(pref)) ? get(pref) : 'discover')
}

function view(stats) {
  onProgress = stats
  $('#practice').hidden = stats
  $('#progress').hidden = !stats
  $('#statsNav').setAttribute('aria-current',stats?'page':'false')
  $('#trainNav').setAttribute('aria-current',stats?'false':'page')
  if (stats) {progress.render(profile,get(colorPref)); store.sync()}
  if (game?.finished) autoAdvance(game)
  $('main').scrollTop = 0
  window.scrollTo(0,0)
}

function nextSide() {
  const choice = get(colorPref)
  return choice==='w' || choice==='b' ? choice : Math.random()<.5?'w':'b'
}

function autoAdvance(g, seconds=6) {
  clearTimeout(advanceTimer)
  if (g!==game || !g?.finished) return
  const allowed = get(autoPref)==='yes' && !document.hidden && !onProgress && !$('dialog[open]')
  if (allowed && !seconds) return start(g.mode)
  $('#next').innerHTML = allowed ? 'Next line · '+seconds : 'Next line '+icon('arrow')
  if (allowed) advanceTimer = setTimeout(()=>autoAdvance(g,seconds-1),1000)
}

function start(mode, line, side = nextSide()) {
  clearTimeout(advanceTimer)
  if (!line && game && !game.finished) {
    recent = [(game.line||game.suggested).id,...recent].slice(0,3)
  }
  const suggested = line || pick(repertoire,profile,side,recent)
  const g = game = {
    round:crypto.randomUUID().replaceAll('-',''), seq:0, mode, side, suggested,
    line:mode==='discover'?null:suggested, chess:new Chess(), ply:0, lead:'',
    mistakes:0, hints:0, shown:false, finished:false
  }
  ui.setup(g.chess,side)
  for (const id of modes) $('#'+id).setAttribute('aria-pressed',mode===id)
  $('.opponent .side').textContent = color(side==='b'?'w':'b')
  $('.self .side').textContent = color(side)
  tick(g)
}

function record(g,move) {
  store.record({round:g.round,seq:g.seq++,mode:g.mode,side:g.side,line:g.line?.id || '',
    step:Math.floor(g.ply/2),lead:g.lead,move})
}

function options(g) {
  const {active} = rotation(profile)
  const starts = compatible(g.chess).filter(line=>active.includes(line))
  return [...new Set([g.suggested,...starts].map(line=>line.moves[g.ply]))]
}
function hint() {
  const g = game
  if (g.follow) return start('learn',g.follow,g.side)
  if (g.finished || g.mode==='learn') return start('recall',g.line,g.side)
  if (g.busy) return
  const m = (g.line || g.suggested).plies[g.ply]
  ui.hint(m)
  if (!g.shown) {
    g.shown = true
    if (g.line) g.hints++
    record(g,'hint')
  }
  feedback(instruction(m)+'. '+why(g.line || g.suggested,g.ply), 'bulb')
}

// A Black finish can render before the server acknowledges the final move.
// Check again on sync so the next lesson appears at the right moment.
function finishAction(g) {
  if (g.mode==='learn' || g.mistakes || g.hints) return
  const next = followUp(profile,g.line,g.side)
  if (!next || statsFor(profile,next,g.side)?.completed) return
  g.follow = next
  const branch = next.fork!==undefined
  $('#hint').innerHTML = icon('book')+(branch?'New reply':'Go deeper')
  feedback(!branch ? 'Ready to play through move '+next.moves.length/2+' as '+color(g.side)+'?' :
    next.responding===g.side ? 'Try a different reply from the coach.' : 'Try a new reply in the '+next.variation+'.','star')
}

function render(g) {
  const {line,side,ply,finished} = g
  const done = Math.floor((ply+(side==='w'?1:0))/2)
  const length = line?.moves.length/2
  const clean = !g.mistakes && !g.hints
  const guided = g.mode==='learn'
  $('#status').textContent = finished ? (guided?'Walkthrough complete':clean?'Clean finish':'Line complete') :
    color(side)+' · '+(g.busy?'Coach moves':line?'Your turn · '+(done+1)+'/'+length:'Free choice')
  $('#title').textContent = line?.name || (side==='w'?'Your first move':'Your first reply')
  const reaction = line?.responding===side && ply===line.fork+1
  const changed = reaction ? 'Coach played '+line.moves[line.fork]+' instead of '+followUps(line)[0].moves[line.fork]+'. ' : ''
  const firstNew = line?.parent ? Math.ceil(((line.fork??line.prefix)-Number(side==='b'))/2) : -1
  const awaitingReply = line?.responding===side && ply<=line.fork && g.mode==='discover'
  $('#subtitle').textContent = !line ? 'Choose a starting move to find an opening.' :
    awaitingReply ? opening(line).variation+' · Watch the reply' : line.variation
  $('#notes').hidden = !line && ply===0
  $('#notes').setAttribute('aria-label','Review moves')
  $('#notes span').textContent = ply && !finished ? g.chess.history().at(-1) : 'Moves'
  $('#meter').innerHTML = line ? Array.from({length},(_,i)=>
    `<span class="${i<done?'filled':''} ${i===firstNew?'newMoves':''}"></span>`).join(''):''
  $('#history').innerHTML = g.chess.history().map((san,i)=>
    (i%2===0?'<b>'+(1+i/2)+'.</b>':'')+'<span>'+san+'</span>').join('')
  const mine = !g.busy && !finished
  ui.enable(mine)
  $('.opponent .turn').textContent = finished?'':mine?'':'Thinking…'
  $('.self .turn').textContent = finished?'Complete':mine?'Your turn':''
  $('#hint').innerHTML = guided ? icon('repeat')+'Try recall' : finished ? icon('repeat')+'Replay' : icon('bulb')+'Hint'
  $('#hint').disabled = !finished && !mine
  $('#next').innerHTML = finished ? 'Next line '+icon('arrow') : 'New line '+icon('skip')
  $('#next').classList.toggle('primary',finished)
  if (finished) {
    const result = g.mistakes+' mistake'+(g.mistakes===1?'':'s')+' · '+g.hints+' hint'+(g.hints===1?'':'s')
    feedback(guided ? 'You’ve seen every move. Try this side from memory.' :
      clean ? length+' of '+length+' moves without a mistake or hint.' : result+'. Replay to try for a clean finish.',clean && !guided?'star':'check')
    finishAction(g)
  } else if (!line && mine) feedback('Try '+options(g).join(' or ')+'. Tap a piece, then a marked square.','compass')
  else if (!mine) feedback('Watch the reply. You’re playing '+color(side)+'.')
  else if (guided) {
    ui.hint(line.plies[ply])
    feedback(changed+instruction(line.plies[ply])+'. '+why(line,ply),'bulb')
  } else if (reaction) {
    feedback(changed+(g.mode==='discover'?why(line,ply):'How do you respond?'),'compass')
  } else if (g.mode==='discover') feedback(why(line,ply),'book')
  else if (ply) feedback('Coach played '+line.moves[ply-1]+'. What comes next?', 'repeat')
  else feedback('Play this opening from memory. Learn will walk you through it.', 'repeat')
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
  if (g.finished) autoAdvance(g)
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
  // The board already released the piece. Leave the cue and first try intact.
  if (!m) return
  let message
  if (!g.line) {
    const pool = compatible(g.chess).filter(line=>line.moves[g.ply]===m.san)
    if (!pool.length) message = m.san+' is legal but outside this set. Try '+options(g).join(', ')+'. No penalty.'
    else g.line = pool.includes(g.suggested) ? g.suggested : pick(pool,profile,g.side,recent)
  } else if (g.line.moves[g.ply]!==m.san) {
    g.mistakes++
    message = m.san+' is legal, but this line needs '+instruction(g.line.plies[g.ply])+'.'
  }
  record(g,m.lan)
  if (message) {
    g.busy = true
    ui.enable(false)
    ui.reject(from,to,dragged)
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

$('#welcome').onsubmit = e => {
  e.preventDefault()
  if ($('#welcome button').disabled) return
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
for (const mode of modes) $('#'+mode).onclick = ()=>{
  if (game.mode===mode) return
  set(pref,mode)
  if (mode!=='discover' && game.line) start(mode,game.line,game.side)
  else start(mode)
}
$('#notes').onclick = () => {
  const {line,chess,finished,mode} = game
  const played = chess.history()
  const moves = mode==='learn' ? line.moves : played
  const steps = moves.map((san,i) => {
    const number = (Math.floor(i/2)+1)+(i%2?'…':'.')
    const m = line?.plies[i]
    return `<li><b>${number} ${san}</b><span>${m ? instruction(m)+'. '+why(line,i) : 'White’s opening move.'}</span></li>`
  })
  $('#recapBody').innerHTML = `<h2 id="recapTitle">${line?.name || 'First move'}</h2>
    <p>${line ? line.variation : 'Choose a reply to discover the opening.'}</p>
    ${finished || mode==='learn' ? '<p>'+line.idea+'</p>' : ''}
    ${steps.length ? '<ul>'+steps.join('')+'</ul>' : '<p>Your moves will appear here as you play.</p>'}
    ${finished ? '<button class="soft" id="replay">Replay this line</button>' : ''}`
  if (finished) $('#replay').onclick = () => {
    $('#recap').close()
    start('recall',line,game.side)
  }
  $('#recap').showModal()
  $('#recap').scrollTop = 0
}
$('.brand').onclick = e=>{
  e.preventDefault()
  if (onProgress) view(false)
}
$('#trainNav').onclick = ()=>view(false)
$('#statsNav').onclick = ()=>view(true)
function showColor(value) {
  for (const button of document.querySelectorAll('[data-color]')) {
    button.setAttribute('aria-pressed',button.dataset.color===value)
  }
}
$('#account').onclick = ()=>{
  showColor(get(colorPref)||'random')
  $('#auto').checked = get(autoPref)==='yes'
  $('#menu').showModal()
  autoAdvance(game)
}
$('#colors').onclick = e=>{
  const choice = e.target.closest('[data-color]')?.dataset.color
  if (choice) {set(colorPref,choice);showColor(choice)}
  if (choice && onProgress) progress.render(profile,choice)
}
$('#auto').onchange = e=>set(autoPref,e.target.checked?'yes':'no')
$('#done').onclick = ()=>$('#menu').close()
$('#about').onclick = ()=>$('#help').showModal()
for (const el of document.querySelectorAll('dialog')) {
  el.querySelector('.close').onclick = ()=>el.close()
  el.onclose = ()=>autoAdvance(game)
}
$('#switch').onclick = ()=>{
  $('#menu').close()
  set(identity,null)
  showLogin()
}
$('#sync').onclick = ()=>store?.sync()
window.addEventListener('online',()=>store?.sync())
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden) store?.sync()
  autoAdvance(game)
})
if (get(identity)) login(get(identity))
else showLogin()
