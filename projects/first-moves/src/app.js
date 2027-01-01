import { Chess } from 'chess.js'
import { repertoire, pick, compatible, empty, rotation, followUps, followUp, statsFor, opening } from './training.js'
import { mistakes, nextMistake, drillPosition } from './drills.js'
import { session, get, set, identity, modePref, colorPref, autoPref, languagePref, activityPref, planPref } from './storage.js'
import { language, preferredLanguage, setLanguage, t, count } from './i18n.js'
import { color, playing, describe, instruction, notation, drillLabel } from './chess-text.js'
import { symbols } from './pieces.js'
import { icons, icon } from './icons.js'
import { board } from './board.js'
import { setupSounds } from './sound.js'
import { why } from './coaching.js'
import { report } from './progress.js'
import { puzzleMode } from './puzzles.js'
import { puzzleStats } from './puzzle-model.js'
import { plans, planPick, decision, londonReplies, replyStep, nextReply } from './plans.js'
import { planName, planPicker } from './plan-picker.js'

const $ = selector => document.querySelector(selector)
const standalone = matchMedia('(display-mode: standalone)')
function displayMode() {
  document.documentElement.classList.toggle('standalone', standalone.matches || navigator.standalone===true)
}
displayMode()
standalone.addEventListener('change',displayMode)
icons()
symbols()
setupSounds($('#sound'))
const ui = board($('#board'), tryMove)
let name, store, profile = empty(), recent = [], game, plan, onProgress = false, onPuzzles = false
const puzzles = puzzleMode($('#puzzles'),()=>puzzleStats(profile.puzzles,store?.pendingPuzzles()),event=>store.record(event))
const pause = ms => new Promise(resolve => setTimeout(resolve,ms))
const modes = ['discover','learn','recall','drill']
let advanceTimer, syncStatus = 'saved'
const progress = report($('#progress'), (mode,line,side,drill,track)=>{
  view(false)
  if(track) return choosePlan(track,mode,line)
  start(mode,line,side,drill)
}, review=>{
  view(false,true)
  if(review) puzzles.review()
  else puzzles.backToMap()
})
const openPlan = planPicker($('#planDialog'),choosePlan)
function choosePlan(track,mode,line,reply=false) {
  plan=track
  set(planPref(name),plan?.id||'mix')
  set(modePref(name),mode)
  recent=[]
  view(false)
  start(mode,line,plan?.side,null,plan,reply)
}
function showProgress() {
  progress.render(profile,get(colorPref),plan)
}

function showSync() {
  $('#rating').textContent = t('rating',profile.rating)
  $('#sync').hidden = syncStatus==='saved'
  $('#sync').textContent = t(syncStatus==='volatile'?'pending':'offline')
}

// Repaint text in place. Switching language must not play another coach move,
// start a new round, clear a selection, or submit the same hint twice.
function showLanguage() {
  document.documentElement.lang = language
  document.title = t('title')
  $('meta[name=description]').content = t('description')
  const manifest = $('link[rel=manifest]')
  const href = language==='pl' ? 'manifest.pl.webmanifest' : 'manifest.webmanifest'
  if (manifest.getAttribute('href')!==href) manifest.setAttribute('href',href)
  for (const el of document.querySelectorAll('[data-i18n]')) el.innerHTML = t(el.dataset.i18n)
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label',t(el.dataset.label))
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed',b.dataset.lang===language)
  $('#name').placeholder = t('placeholder')
  $('#name').setCustomValidity('')
  $('#playerPlan').innerHTML = icon('map')+planName(plan)+icon('right')
  if ($('#welcome button').disabled) $('#welcome button span').textContent = t('loading')
  ui.relabel()
  if (game) {
    showSync()
    render(game)
    if (onPuzzles) puzzles.show()
    if (onProgress) showProgress()
  }
}

for (const button of document.querySelectorAll('[data-lang]')) {
  button.onclick = ()=>{
    set(languagePref,button.dataset.lang)
    if (language===button.dataset.lang) return
    setLanguage(button.dataset.lang)
    showLanguage()
  }
}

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
  puzzles.reset()
  $('#puzzles').hidden = true
  onPuzzles = onProgress = false
  profile = empty()
  $('#practice').classList.add('welcome')
  $('#practice').hidden = $('#welcome').hidden = $('#welcomeLanguage').hidden = $('.home').hidden = false
  $('#progress').hidden = $('#trainer').hidden = $('#account').hidden = $('nav').hidden = $('#sync').hidden = true
  document.querySelectorAll('.player').forEach(el => el.hidden=true)
  ui.setup(new Chess(),'w')
  $('#name').value = ''
  $('main').scrollTop = 0
}

async function login(value) {
  name = value
  const savedPlan = get(planPref(name))
  plan=savedPlan==='mix' ? undefined : plans[savedPlan] || plans.london
  if (!savedPlan) {
    set(planPref(name),plan.id)
    set(modePref(name),'learn')
  }
  const submit = $('#welcome button')
  submit.disabled = true
  $('#welcome button span').textContent = t('loading')
  syncStatus = 'saved'
  if (!$('#board').children.length) ui.setup(new Chess(),'w')
  set(identity,name)
  $('.self .avatar').textContent = $('#account b').textContent = [...name][0].toUpperCase()
  $('#account span').textContent = $('#player').textContent = name
  store = session(name, (updated,status) => {
    profile = updated
    if (status!=='saving') syncStatus = status
    showSync()
    if (onPuzzles && status==='saved') puzzles.refresh()
    if (onProgress) showProgress()
    if (game?.finished && status==='saved') finishAction(game)
    if (status==='saved' && $('#noMistakes').open && mistakes(profile).length) {
      $('#noMistakes').close()
      start('drill')
    }
  })
  // Wait for this player's history on a new device. Fall back to the cache on a slow link.
  await Promise.race([store.sync(),pause(2500)])
  recent = [...new Set(Object.entries(profile.lines).sort(([,a],[,b])=>b.last-a.last)
    .map(([key])=>key.split('.')[0]))].slice(0,3)
  submit.disabled = false
  $('#welcome button span').textContent = t('start')
  $('#practice').classList.remove('welcome')
  $('#welcome').hidden = $('#welcomeLanguage').hidden = $('.home').hidden = true
  $('#trainer').hidden = $('#account').hidden = $('nav').hidden = false
  document.querySelectorAll('.player').forEach(el => el.hidden=false)
  const entry = new URL(location.href)
  const puzzlesLink = entry.searchParams.get('mode')==='puzzles'
  const reply=londonReplies.get(entry.searchParams.get('london'))?.[0]
  if(reply && !puzzlesLink) {
    entry.searchParams.delete('london')
    history.replaceState(history.state,'',entry)
    return choosePlan(plans.london,'learn',reply,true)
  }
  if(puzzlesLink) {
    entry.searchParams.delete('mode')
    history.replaceState(history.state,'',entry)
  }
  view(false,puzzlesLink || get(activityPref+':'+encodeURIComponent(name))==='puzzles')
  // The first guided round starts with the foundation even if an existing
  // player already has progress in this opening from mixed practice.
  if (!savedPlan) return start('learn',plan.lines[0],plan.side,null,plan)
  const mode = get(modePref(name))
  const valid = modes.includes(mode) && (mode!=='drill' || mistakes(profile).length) && (!plan || mode!=='discover')
  start(valid ? mode : plan?'learn':'discover')
}

function view(stats,playPuzzles=false) {
  if (onPuzzles && !playPuzzles) puzzles.leave()
  onPuzzles = playPuzzles
  onProgress = stats
  $('#practice').hidden = stats || playPuzzles
  $('#progress').hidden = !stats
  $('#puzzles').hidden = !playPuzzles
  $('#puzzlesNav').setAttribute('aria-current',playPuzzles?'page':'false')
  $('#statsNav').setAttribute('aria-current',stats?'page':'false')
  $('#trainNav').setAttribute('aria-current',stats || playPuzzles?'false':'page')
  if (!stats) set(activityPref+':'+encodeURIComponent(name),playPuzzles?'puzzles':null)
  if (playPuzzles) puzzles.show()
  if (stats) {showProgress(); store.sync()}
  if (game?.finished) autoAdvance(game)
  $('main').scrollTop = 0
  window.scrollTo(0,0)
}

function nextSide() {
  const choice = get(colorPref)
  return choice==='w' || choice==='b' ? choice : Math.random()<.5?'w':'b'
}

function advance(g) {
  if(g.single) return start('recall',g.line,g.side)
  if(g.nextReply) return start('learn',g.nextReply,g.side,null,g.track,true)
  start(g.mode)
}

function nextLabel(g) {
  if(g.nextReply) return t('moreAfter',notation(g.line.moves[3]))
  if(g.drill) return t('nextMove')
  if(g.finished) return t('next')
  return t(g.track?'planAnother':'newLine')
}

function autoAdvance(g, seconds=6) {
  clearTimeout(advanceTimer)
  if (g!==game || !g?.finished || g.single) return
  const allowed = get(autoPref)==='yes' && !document.hidden && !onProgress && !onPuzzles && !$('dialog[open]')
  if (allowed && !seconds) return advance(g)
  $('#next').innerHTML = nextLabel(g)+(allowed ? ' · '+seconds : ' '+icon('arrow'))
  if (allowed) advanceTimer = setTimeout(()=>autoAdvance(g,seconds-1),1000)
}

function start(mode, line, side, drill, track, reply=false) {
  clearTimeout(advanceTimer)
  if (!line && plan && (mode==='learn' || mode==='recall')) {
    track = plan
    if(game?.track===plan) recent=[game.line.id,...recent.filter(id=>id!==game.line.id)].slice(0,3)
    line=planPick(plan,profile,recent)
    side=plan.side
  }
  const seen = game?.seen || []
  if (mode==='drill') {
    drill ??= nextMistake(mistakes(profile),seen,get(colorPref))
    if (!drill) {
      $('#noMistakes').showModal()
      store.sync()
      return
    }
    line = drill.line
    side = drill.side
  }
  side ??= nextSide()
  if (!line && game && !game.finished && !game.drill) {
    recent = [(game.line||game.suggested).id,...recent].slice(0,3)
  }
  const suggested = line || pick(repertoire,profile,side,recent)
  const g = game = {
    round:crypto.randomUUID().replaceAll('-',''), seq:0, mode, side, suggested,
    line:mode==='discover'?null:suggested, chess:new Chess(), ply:0, lead:'',
    mistakes:0, hints:0, shown:false, rejected:null, finished:false, drill, track,
    change:track?decision(track,line):null, reply
  }
  // Set up the board without recording four fictitious moves. Switching
  // to Recall or replaying the lesson always starts from the initial board.
  if(reply) {
    g.ply=replyStep*2
    g.nextReply=nextReply(line)
    for(const san of line.moves.slice(0,g.ply)) g.chess.move(san)
  }
  if (drill) {
    Object.assign(g,drillPosition(drill))
    g.ply = drill.ply
    g.lead = side==='b' ? line.plies[0].lan : ''
    g.seen = [drill.key,...seen.filter(key=>key!==drill.key)].slice(0,4)
    g.single = nextMistake(mistakes(profile),g.seen,get(colorPref))?.key===drill.key
  }
  ui.setup(g.chess,side,line?.plies[g.ply-1])
  $('#discover').hidden=!!plan
  for (const id of modes) $('#'+id).setAttribute('aria-pressed',mode===id)
  tick(g)
}

function record(g,move) {
  store.record({round:g.round,seq:g.seq++,mode:g.mode,side:g.side,line:g.line?.id || '',
    step:Math.floor(g.ply/2),lead:g.lead,move})
}

function options(g) {
  const {active} = rotation(profile)
  const starts = compatible(g.chess).filter(line=>active.includes(line))
  return [...new Set([g.suggested,...starts].map(line=>notation(line.moves[g.ply])))]
}
function showHint(g) {
  const line = g.line || g.suggested
  const m = line.plies[g.ply]
  ui.hint(m)
  feedback(instruction(m)+'. '+why(line,g.ply), 'bulb')
}
function hint() {
  const g = game
  if (g.finished && g.drill) return start('drill',null,null,g.drill)
  if (g.follow) return start('learn',g.follow,g.side)
  if (g.finished || g.mode==='learn') return start('recall',g.line,g.side,null,g.track)
  if (g.busy) return
  g.rejected = null
  if (!g.shown) {
    g.shown = true
    if (g.line) g.hints++
    record(g,'hint')
  }
  showHint(g)
}

function showRejection(g) {
  const move = notation(g.rejected)
  if (g.rejected==='Nc3' && g.track===plans.london && g.ply===4 && g.line.moves[3]==='Nc6') {
    return feedback(t('londonKnight'),'x')
  }
  feedback(g.line ? t('wrong',move,instruction(g.line.plies[g.ply])) :
    t('outside',move,options(g).join(', ')),'x')
}

// A Black finish can render before the server acknowledges the final move.
// Check again on sync so the next lesson appears at the right moment.
function finishAction(g) {
  if (g.drill || g.track || g.line.study || g.mode==='learn' || g.mistakes || g.hints) return
  const next = followUp(profile,g.line,g.side)
  if (!next || statsFor(profile,next,g.side)?.completed) return
  g.follow = next
  const branch = next.fork!==undefined
  $('#hint').innerHTML = icon('book')+t(branch?'branch':'deeper')
  feedback(!branch ? t('extend',next.moves.length/2,playing(g.side)) :
    next.responding===g.side ? t('differentReply') : t('newReply',describe(next).variation),'star')
}

function renderDrill(g) {
  const {drill,line,side,finished} = g
  const turn = Math.floor(drill.ply/2)+1
  const clean = !g.mistakes && !g.hints
  $('#status').textContent = finished ? t(clean?'firstSuccess':'corrected') :
    color(side)+' · '+t('moveNumber',turn)
  $('#subtitle').textContent = finished && g.miss ? t('commonMiss',notation(g.miss),g.times) : drillLabel(line)
  $('#meter').replaceChildren()
  $('#hint').innerHTML = finished ? icon('repeat')+t('replay') : icon('bulb')+t('hint')
  $('#next').innerHTML = g.single ? t('fullLine')+' '+icon('arrow') :
    finished ? t('nextMove')+' '+icon('arrow') : t('skip')+' '+icon('skip')
  if (finished) {
    const number = turn+(side==='w'?'. ':'…')
    feedback(number+notation(line.moves[drill.ply])+' · '+why(line,drill.ply),clean?'star':'check')
  } else if (g.rejected) showRejection(g)
  else if (g.shown) showHint(g)
  else feedback(t('drillPrompt',count(drill.misses,'mistake')),'target')
}

function render(g) {
  const {line,side,ply,finished} = g
  const done = Math.floor((ply+(side==='w'?1:0))/2)
  const length = line?.moves.length/2
  const clean = !g.mistakes && !g.hints
  const guided = g.mode==='learn'
  $('.opponent .side').textContent = color(side==='b'?'w':'b')
  $('.self .side').textContent = color(side)
  $('#title').textContent = line ? describe(line).name : t(side==='w'?'firstMove':'firstReply')
  $('#notes').hidden = !line && ply===0
  $('#notes').setAttribute('aria-label',t('review'))
  $('#notes span').textContent = ply && !finished ? notation(g.chess.history().at(-1)) : t('moves')
  $('#history').innerHTML = g.chess.history().map((san,i)=>
    (i%2===0?'<b>'+(1+i/2)+'.</b>':'')+'<span>'+notation(san)+'</span>').join('')
  const mine = !g.busy && !finished
  ui.enable(mine)
  $('.opponent .turn').textContent = finished || mine ? '' : t('thinking')
  $('.self .turn').textContent = finished?t('complete'):mine?t('yourTurn'):''
  $('#hint').disabled = !finished && !mine
  $('#next').classList.toggle('primary',finished)
  if (g.drill) return renderDrill(g)

  $('#status').textContent = finished ? t(guided?'walkthroughDone':clean?'clean':'finished') :
    color(side)+' · '+(g.busy?t('coachTurn'):line?t('yourTurn')+' · '+(done+1)+'/'+length:t('free'))
  const fork = g.change?.fork ?? line?.fork
  const reaction = (g.track ? g.change.previous : line?.responding===side) && ply===fork+1
  const changed = reaction ? t('changed',notation(line.moves[fork]),notation(g.change?.previous || followUps(line)[0].moves[fork]))+' ' : ''
  const firstNew = g.change || line?.parent ? Math.ceil(((fork??line.prefix)-Number(side==='b'))/2) : -1
  const awaitingReply = line?.responding===side && ply<=line.fork && g.mode==='discover'
  $('#subtitle').textContent = !line ? t('choose') :
    awaitingReply ? describe(opening(line)).variation+' · '+t('watch') : describe(line).variation
  if (g.track) {
    const watching = g.change.previous && ply<=fork
    const variation=watching ? t('planIntro') : describe(line).variation
    if (watching || !ply) $('#title').textContent=planName(g.track)
    $('#subtitle').textContent = reaction ? t('changed',notation(line.moves[fork]),notation(g.change.previous)) :
      watching ? variation : t('focusLine',g.track.lines.indexOf(line)+1,variation)
    if(g.reply && ply===replyStep*2) {
      const group=londonReplies.get(line.moves[3])
      const number=group.length>1?' · '+t('replyNumber',group.indexOf(line)+1,group.length):''
      $('#subtitle').textContent=notation('1.d4 d5 2.Bf4 '+line.moves[3])+number
    }
  }
  $('#meter').innerHTML = line ? Array.from({length},(_,i)=>
    `<span class="${i<done?'filled':''} ${i && i===firstNew?'newMoves':''}"></span>`).join(''):''
  $('#hint').innerHTML = guided ? icon('repeat')+t('tryRecall') : finished ? icon('repeat')+t('replay') : icon('bulb')+t('hint')
  $('#next').innerHTML = nextLabel(g)+' '+icon(finished?'arrow':'skip')
  if (finished) {
    if (g.track) {
      feedback(describe(line).idea,clean && !guided?'star':'check')
      return
    }
    const result = count(g.mistakes,'mistake')+' · '+count(g.hints,'hint')
    feedback(guided ? t('walkthroughTip') :
      clean ? t('perfect',length) : result+'. '+t('retry'),clean && !guided?'star':'check')
    finishAction(g)
  } else if (g.rejected) showRejection(g)
  else if (g.shown) showHint(g)
  else if (!line && mine) feedback(t('chooseMove',options(g).join(t('or'))),'compass')
  else if (!mine) feedback(t('wait',color(side),playing(side)))
  else if (guided) {
    ui.hint(line.plies[ply])
    feedback((g.track?'':changed)+instruction(line.plies[ply])+'. '+why(line,ply),'bulb')
  } else if (reaction) {
    feedback((g.track?'':changed)+(g.mode==='discover'?why(line,ply):t('respond')),'compass')
  } else if (g.mode==='discover') feedback(why(line,ply),'book')
  else if (ply) feedback(t('whatNext',notation(line.moves[ply-1])), 'repeat')
  else feedback(t('recallTip'), 'repeat')
}

async function tick(g) {
  if (g!==game) return
  g.finished = g.drill ? g.ply===g.drill.ply+1 : g.ply===g.line?.moves.length
  g.busy = !g.finished && g.chess.turn()!==g.side
  if (g.finished && !g.drill) {
    recent = [g.line.id,...recent.filter(id=>id!==g.line.id)].slice(0,3)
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
  if (!g.line) {
    const pool = compatible(g.chess).filter(line=>line.moves[g.ply]===m.san)
    if (pool.length) g.line = pool.includes(g.suggested) ? g.suggested : pick(pool,profile,g.side,recent)
  }
  record(g,m.lan)
  if (!g.line || g.line.moves[g.ply]!==m.san) {
    if (g.line) g.mistakes++
    g.rejected = m.san
    g.busy = true
    ui.enable(false)
    ui.reject(from,to,dragged)
    showRejection(g)
    await pause(500)
    if (game!==g) return
    g.busy = false
    render(g)
    if (g.line) ui.hint(g.line.plies[g.ply])
    return
  }
  g.chess.move(m.san)
  g.ply++
  g.shown = false
  g.rejected = null
  ui.move(m,dragged)
  tick(g)
}

$('#welcome').onsubmit = e => {
  e.preventDefault()
  if ($('#welcome button').disabled) return
  const n = $('#name').value.trim()
  if (!n || /[\p{C}\p{Zl}\p{Zp}]/u.test(n)) {
    $('#name').setCustomValidity(t(n?'invalidName':'requiredName'))
    return $('#name').reportValidity()
  }
  login(n)
}
$('#name').oninput = () => $('#name').setCustomValidity('')
$('#name').oninvalid = () => {
  if ($('#name').validity.valueMissing) $('#name').setCustomValidity(t('requiredName'))
}
$('#hint').onclick = hint
$('#next').onclick = ()=>advance(game)
for (const mode of modes) $('#'+mode).onclick = ()=>{
  if (game.mode===mode) return
  if (mode!=='discover' && mode!=='drill' && game.line && !game.drill) start(mode,game.line,game.side,null,game.track)
  else start(mode)
  if (game.mode===mode) set(modePref(name),mode)
}
$('#notes').onclick = () => {
  const {line,chess,finished,mode} = game
  const played = chess.history()
  const moves = mode==='learn' ? line.moves : played
  const steps = moves.map((san,i) => {
    const number = (Math.floor(i/2)+1)+(i%2?'…':'.')
    const m = line?.plies[i]
    return `<li><b>${number} ${notation(san)}</b><span>${m ? instruction(m)+'. '+why(line,i) : t('whiteStart')}</span></li>`
  })
  const blind=game.change?.previous && game.ply<=game.change.fork && mode!=='learn'
  const info = blind ? {name:planName(game.track),variation:t('planIntro')} : line && describe(line)
  $('#recapBody').innerHTML = `<h2 id="recapTitle">${info?.name || t('first')}</h2>
    <p>${game.drill && !finished ? drillLabel(line) : info ? info.variation : t('discoverReply')}</p>
    ${finished || mode==='learn' ? '<p>'+info.idea+'</p>' : ''}
    ${steps.length ? '<ul>'+steps.join('')+'</ul>' : '<p>'+t('emptyHistory')+'</p>'}
    ${finished ? '<button class="soft" id="replay">'+t(game.drill?'fullLine':'replayLine')+'</button>' : ''}`
  if (finished) $('#replay').onclick = () => {
    $('#recap').close()
    start('recall',line,game.side,null,game.track)
  }
  $('#recap').showModal()
  $('#recap').scrollTop = 0
}
$('.brand').onclick = e=>{
  e.preventDefault()
  if (onProgress || onPuzzles) view(false)
}
$('#trainNav').onclick = ()=>view(false)
$('#puzzlesNav').onclick = ()=>view(false,true)
$('#statsNav').onclick = ()=>view(true)
$('#plan').onclick = ()=>openPlan(plan,profile)
$('#playerPlan').onclick = ()=>{
  $('#menu').close()
  openPlan(plan,profile)
}
function showColor(value) {
  for (const button of document.querySelectorAll('[data-color]')) {
    button.setAttribute('aria-pressed',button.dataset.color===value)
  }
}
$('#account').onclick = ()=>{
  $('#mixedColor').hidden=!!plan
  $('#playerPlan').innerHTML=icon('map')+planName(plan)+icon('right')
  showColor(get(colorPref)||'random')
  $('#auto').checked = get(autoPref)==='yes'
  $('#menu').showModal()
  autoAdvance(game)
}
$('#colors').onclick = e=>{
  const choice = e.target.closest('[data-color]')?.dataset.color
  if (choice) {set(colorPref,choice);showColor(choice)}
  if (choice && onProgress) showProgress()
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
setLanguage(preferredLanguage(get(languagePref),navigator.language))
showLanguage()
if (get(identity)) login(get(identity))
else showLogin()
