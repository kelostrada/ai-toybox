import { Chess } from 'chess.js'
import { board } from './board.js'
import { icon } from './icons.js'
import { piece } from './pieces.js'
import { color, notation, instruction } from './chess-text.js'
import { t } from './i18n.js'
import { lesson, chapterName, say } from './puzzle-lessons.js'
import { goal, explain, highlights, wrongNote, promotionName } from './puzzle-coach.js'
import { chapterOf, choosePuzzle, earned, levels, levelResult, mixedLevel, nextLevel, passed, perChapter, quota, resumeLevel, unpack, xp } from './puzzle-model.js'
import { landscape, marker, trailNodes } from './puzzle-map.js'

const packs = new Map()
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms))
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const levelName = n=>say('Level ','Poziom ')+n
const iconButton = (id,path,label,disabled=false) =>
  `<button id="${id}" aria-label="${label}" ${disabled?'disabled':''}>${icon(path)}</button>`
const counter = (s,n)=>earned(s,n)+'/'+quota(n)
const reviewLabel = stats=>say('Review','Powtórki')+' · '+stats.review.length

function rows(n,stats) {
  const start = chapterOf(n)*perChapter
  return levels.slice(start,start+perChapter).map(i=>`
    <button data-stop="${i}" aria-pressed="${n===i}">
      <b>${passed(stats,i)?icon('check'):i}</b>
      <span>${lesson(i).title}</span><small>${counter(stats,i)}</small>
    </button>`).join('')
}

export function puzzleMode(root,getStats,record) {
  const $ = sel=>root.querySelector(sel)
  const modal = document.querySelector('#puzzleDialog'), body=document.querySelector('#puzzleBody')
  let selected, game, ui, showing, loading, recent=[], playback, run='trail'
  const close=()=>modal.close()
  function dialog(title,content) {
    body.innerHTML='<h2 id="puzzleDialogTitle">'+title+'</h2>'+content
    modal.showModal()
    modal.scrollTop=0
  }
  function allLevels() {
    const stats=getStats()
    dialog(say('All levels','Wszystkie poziomy'),`
      <button id="mixPuzzles" class="primary">${icon('puzzle')}${say('Endless mix','Miks bez końca')}${icon('arrow')}</button>
      <p>${say('Mix starts with simple tactics and adds new themes as you improve. You can also pick any level and keep playing after earning its check mark.',
        'W miksie zaczynasz od prostych zadań taktycznych. Z czasem dochodzą kolejne motywy. Możesz też wybrać dowolny poziom i ćwiczyć dalej po jego ukończeniu.')}</p>
      ${stats.review.length?'<button id="reviewMisses" class="soft">'+icon('repeat')+reviewLabel(stats)+'</button>':''}
      ${Array.from({length:6},(_,c)=>`<h3>${chapterName(c)}</h3><div class="trailRows">${rows(c*6+1,stats)}</div>`).join('')}`)
    for(const b of body.querySelectorAll('[data-stop]')) b.setAttribute('aria-pressed',+b.dataset.stop===selected)
  }
  function details() {
    const {puzzle:p}=game
    const l=lesson(p.level)
    dialog(l.title,`<div class="lessonMark">${icon('book')}${levelName(p.level)}</div>
      <p><b>${l.cue}</b></p><p>${l.detail}</p>
      ${p.rating?`<small>${say('Puzzle rating','Trudność zadania')} · ${p.rating} ·
        ${game.finished?`<a href="https://lichess.org/training/${p.key}" target="_blank" rel="noopener noreferrer">Lichess #${p.key}</a>`:'Lichess (CC0)'}</small>`:''}
      <button class="primary" id="understood">${say('Got it','Rozumiem')}${icon('check')}</button>`)
  }
  function promote(moves) {
    dialog(say('Choose a piece','Wybierz figurę'),`<div class="promotions">${['q','r','b','n'].map(type=>
      `<button data-promote="${type}">${piece(game.puzzle.side+type)}${promotionName(type)}</button>`).join('')}</div>`)
    const current=game
    for(const b of body.querySelectorAll('[data-promote]')) b.onclick=()=>{
      if(game!==current) return
      close()
      submit(moves.find(m=>m.promotion===b.dataset.promote),false)
    }
  }
  body.onclick=e=>{
    const button=e.target.closest('button')
    if(!button) return
    if(button.id==='understood') close()
    if(button.dataset.stop) {close();map(+button.dataset.stop)}
    if(button.id==='reviewMisses') {close();review()}
    if(button.id==='mixPuzzles') {close();run='mix';begin(mixedLevel(getStats()))}
  }
  function map(n,from) {
    stopReplay()
    root.removeAttribute('aria-busy')
    loading=game=ui=null
    run='trail'
    const stats=getStats()
    selected=n || resumeLevel(stats)
    const chapter=chapterOf(selected)
    root.className='trail'
    root.innerHTML=`
      <div class="trailTop">
        <button id="allLevels">${icon('list')}${say('Levels','Poziomy')}</button>
        <div class="trailTotals"></div>
      </div>
      <div class="landscape" data-chapter="${chapter}">
        <div class="land">
          ${landscape(chapter)}
          <div class="stops">${trailNodes(chapter,stats)}</div>
        </div>
      </div>
      <div class="trailChapter">
        ${iconButton('prevLand','left',say('Previous chapter','Poprzednia kraina'),chapter===0)}
        <div><small>${say('Chapter ','Kraina ')}${chapter+1} / 6</small><h2>${chapterName(chapter)}</h2></div>
        ${iconButton('nextLand','right',say('Next chapter','Następna kraina'),chapter===5)}
      </div>
      <div class="trailRows"></div>
      <div class="trailFooter"></div>`
    updateMap(stats)
    if(from && chapterOf(from)===chapter && from!==selected && !reduce.matches) {
      const traveler=$('.traveler')
      traveler.style.cssText=marker(from)
      traveler.getBoundingClientRect()
      traveler.style.cssText=marker(selected)
    }
  }
  function updateMap(stats) {
    const n=selected, title=lesson(n).title, done=passed(stats,n)
    const s=levelResult(stats,n)
    $('.trailTotals').innerHTML=`<span aria-label="${say('Solved','Rozwiązane')}">${icon('check')}${stats.solved}</span>
      <span aria-label="${say('Clean streak','Seria bez błędów')}">${icon('fire')}${stats.streak}</span>
      <span>${icon('star')}${xp(stats)} XP</span>`
    $('.trailRows').innerHTML=rows(n,stats)
    for(const b of root.querySelectorAll('.stop')) {
      const i=+b.dataset.stop
      b.setAttribute('aria-pressed',i===n)
      b.classList.toggle('passed',passed(stats,i))
      if(passed(stats,i) && !b.querySelector('i')) b.insertAdjacentHTML('beforeend','<i>'+icon('check')+'</i>')
    }
    $('.traveler').style.cssText=marker(n)
    $('.trailFooter').innerHTML=`
      <div class="trailChoice">
        <div><small>${levelName(n)}${done?' · '+say('Complete','Ukończono'):''}</small><h2>${title}</h2></div>
        <div class="stopScore" style="--pct:${100*earned(stats,n)/quota(n)}%"><b>${done?icon('check'):counter(stats,n)}</b></div>
      </div>
      ${done?'<small>'+say('Solved','Rozwiązane')+' · '+s.solved+'　'+say('Clean','Bez błędu')+' · '+s.clean+'</small>':
        '<p class="trailCue">'+lesson(n).cue+'</p>'}
      <div class="startButtons">
        ${stats.review.length?`<button class="soft" id="reviewPuzzles">${reviewLabel(stats)}</button>`:''}
        <button class="primary" id="playPuzzle">${done?say('Keep playing','Graj dalej'):say('Solve a puzzle','Rozwiąż zadanie')}${icon('arrow')}</button>
      </div>`
  }

  async function begin(n,key) {
    stopReplay()
    const load=loading={}
    if(!packs.has(n)) {
      try {
        root.setAttribute('aria-busy','true')
        ui?.enable(false)
        const response=await fetch('./puzzles/L'+n+'.json',{signal:AbortSignal.timeout(10000)})
        if(!response.ok) throw Error()
        const pack=await response.json()
        packs.set(n,pack)
      } catch {
        if(loading!==load || !showing) return
        loading=null
        if(game) paint()
        dialog(say('Couldn’t load the lesson','Nie udało się wczytać lekcji'),`
          <p>${say('Check your connection. Your progress is safe.','Sprawdź połączenie. Twoje postępy są zapisane.')}</p>
          <button class="primary" id="loadAgain">${say('Try again','Spróbuj ponownie')}</button>`)
        body.querySelector('#loadAgain').onclick=()=>{close();begin(n,key)}
        return
      } finally {
        if(!loading || loading===load) root.removeAttribute('aria-busy')
      }
    }
    if(!showing || loading!==load) return
    loading=null
    root.removeAttribute('aria-busy')
    const pack=packs.get(n)
    const stats=getStats()
    key ??=choosePuzzle(n,pack,stats,recent)
    const p=unpack(n,key,pack[key])
    recent=[p.id,...recent.filter(id=>id!==p.id)].slice(0,8)
    selected=n
    const g=game={puzzle:p,round:crypto.randomUUID().replaceAll('-',''),seq:0,chess:new Chess(p.fen),
      history:[],errors:0,help:0,hint:0,busy:!!p.lead,earned:earned(stats,n),finished:false}
    root.className='task'
    root.innerHTML=`
      <div class="taskTop">
        <button id="puzzleBack">${icon('back')}${say('Map','Mapa')}</button>
        <span id="puzzleLevel"></span>
        <button id="puzzleInfo">${icon('book')}<span></span></button>
      </div>
      <div class="taskStage"><div class="chessboard" id="puzzleBoard" role="group"></div></div>
      <section class="taskPanel">
        <div id="taskStatus" class="eyebrow"></div>
        <h1 id="taskTitle"></h1>
        <div id="taskMeter"></div>
        <div id="taskNote" aria-live="polite"></div>
        <div class="taskActions"></div>
      </section>`
    ui=board($('#puzzleBoard'),play)
    ui.setup(g.chess,p.side)
    paint()
    if(p.lead) {
      await wait(reduce.matches?0:280)
      if(game!==g) return
      const previous=g.chess.move(p.lead)
      ui.move(previous)
      await wait(reduce.matches?0:215)
      if(game!==g) return
      g.busy=false
      paint()
    }
  }
  function review() {
    const items=getStats().review
    if(!items.length) return map(selected)
    run='review'
    const id=items.find(id=>!recent.includes(id)) || items.find(id=>id!==recent[0]) || items[0]
    const [level,key]=id.split(':')
    return begin(+level.slice(1),key)
  }
  function log(g,move,preview) {
    record({mode:'puzzle',round:g.round,seq:g.seq++,line:g.puzzle.id,side:g.puzzle.side,
      lead:'',move,step:g.history.length/2,preview})
  }
  function play(from,to,dragged) {
    if(!game || game.busy || game.finished || loading) return
    const options=game.chess.moves({square:from,verbose:true}).filter(m=>m.to===to)
    if (!options.length) return
    if(options.length>1) return promote(options)
    submit(options[0],dragged)
  }
  async function submit(m,dragged) {
    const g=game,p=g.puzzle
    if (g.busy || g.finished) return
    g.busy=true
    ui.enable(false)
    if(!p.answers[g.history.length/2].includes(m.lan)) {
      log(g,m.lan,'wrong')
      g.errors++
      g.rejected=m
      ui.reject(m.from,m.to,dragged)
      paint()
      await wait(reduce.matches?150:500)
      if(game!==g) return
      g.busy=false
      paint()
      return
    }
    const last=g.history.length+1===p.moves.length
    const clean=!g.errors && !g.help
    log(g,m.lan,last?(clean?'clean':'solved'):'right')
    g.rejected=null
    g.hint=0
    g.history.push(g.chess.move(m.lan))
    ui.move(m,dragged)
    if(last) {
      g.busy=false
      g.finished=true
      g.advanced=g.earned<quota(p.level) && passed(getStats(),p.level)
      paint()
      celebrate(g.advanced)
      return
    }
    paint()
    await wait(reduce.matches?100:690)
    if(game!==g) return
    const reply=g.chess.move(p.moves[g.history.length])
    g.history.push(reply)
    ui.move(reply)
    await wait(reduce.matches?0:215)
    if(game!==g) return
    g.busy=false
    paint()
  }
  function hint() {
    const g=game
    if(!g || g.busy || g.finished || loading) return
    g.rejected=null
    if(!g.hint) {g.help++;log(g,'hint','hint')}
    g.hint=Math.min(g.hint+1,2)
    const next=g.puzzle.moves[g.history.length]
    ui.hint({from:next.slice(0,2),to:g.hint===2?next.slice(2,4):null})
    paint()
  }
  function celebrate(levelUp) {
    if(reduce.matches) return
    const stage=$('.taskStage')
    const burst=document.createElement('div')
    burst.className='burst'
    burst.setAttribute('aria-hidden','true')
    for(let i=0;i<(levelUp?42:22);i++) {
      const spark=document.createElement('i')
      spark.style.cssText=`--flight:${(Math.random()-.5)*95}%;--rise:${25+Math.random()*65}%;--delay:${Math.random()*.16}s`
      burst.append(spark)
    }
    stage.append(burst)
    setTimeout(()=>burst.remove(),1600)
  }
  function showStep(index) {
    const g=game
    const p=g.puzzle
    index=Math.min(g.history.length,Math.max(0,index))
    const last=g.history[index-1]
    if(index===g.frame+1) {
      g.replay.move(last.lan)
      ui.move(last)
    } else {
      g.replay=new Chess(index?last.after:p.fen)
      const lead=!index && p.lead?g.replay.move(p.lead):null
      ui.setup(g.replay,p.side,last || lead)
    }
    g.frame=index
    if(index===g.history.length) stopReplay()
    paint()
  }
  function stopReplay() {
    clearInterval(playback)
    playback=null
  }
  function runReplay() {
    if(playback) {stopReplay();paint();return}
    $('.burst')?.remove()
    if(!game.frame || game.frame===game.history.length) showStep(0)
    playback=setInterval(()=>showStep(game.frame+1),1800)
    paint()
  }
  function reviewNote(g) {
    if(!g.frame) return lesson(g.puzzle.level).cue
    const m=g.history[g.frame-1]
    if(m.color===g.puzzle.side) return notation(m.san)+' · '+explain(g.puzzle,m)
    const prefix=say('Opponent plays ','Rywal gra ')+notation(m.san)+'. '
    if(m.san.includes('+')) return prefix+say('Your king is in check.','Twój król jest szachowany.')
    if(m.captured) return prefix+say('Look for a reply after the capture on ','Poszukaj odpowiedzi po biciu na ')+m.to+'.'
    return prefix+goal(g.puzzle,g.frame/2)
  }
  function showLevel(stats) {
    const label=run==='review'?say('Review','Powtórka'):run==='mix'?say('Mix','Miks'):levelName(selected)
    $('#puzzleLevel').textContent=label+' · '+counter(stats,selected)
  }
  function paint() {
    const g=game,p=g.puzzle,n=p.level
    const l=lesson(n), stats=getStats(), clean=!g.errors && !g.help
    const replay=g.frame!==undefined
    const done=g.finished
    const total=p.answers.length
    const step=Math.floor(g.history.length/2)
    ui.enable(!done && !g.busy && !loading)
    const shown=replay?g.history[g.frame-1]:done || g.history.length%2?g.history.at(-1):null
    if(shown) ui.trace(highlights(p,shown))
    $('#puzzleBack').innerHTML=icon('back')+say('Map','Mapa')
    $('#puzzleInfo span').textContent=say('Lesson','Lekcja')
    showLevel(stats)
    $('#puzzleBoard').setAttribute('aria-label',t('board'))
    const status=$('#taskStatus')
    status.innerHTML=replay?icon('play')+say('Solution','Rozwiązanie')+' · '+g.frame+'/'+g.history.length :
      done?icon(clean?'star':'check')+say('Solved','Rozwiązane')+' · +'+(clean?10:5)+' XP' :
      color(p.side)+' · '+(g.busy && !g.rejected?t('coachTurn'):t('yourTurn'))+(total>1?' · '+Math.min(step+1,total)+'/'+total:'')
    const title=$('#taskTitle')
    title.textContent=done && !replay && g.advanced?say('Level complete!','Poziom ukończony!'):l.title
    const meter=$('#taskMeter')
    meter.innerHTML=total>1 ? Array.from({length:total},(_,i)=>
      '<span class="'+(2*i<(replay?g.frame:g.history.length)?'filled':'')+'"></span>').join(''):''
    const note=$('#taskNote')
    let heading='',text='',kind=''
    if(replay) {
      text=reviewNote(g)
    } else if(done) {
      kind='win'
      const last=g.history.at(-1)
      heading=notation(last.san)+' · '+(clean?say('First try!','Za pierwszym razem!'):say('Correct!','Dobrze!'))
      text=explain(p,last)
    } else if(g.rejected) {
      kind='miss'
      heading=notation(g.rejected.san)+' · '+say('Try again','Spróbuj ponownie')
      text=wrongNote(p,g.rejected)
    } else if(g.hint) {
      kind='hint'
      const next=p.moves[g.history.length]
      const move=g.chess.moves({square:next.slice(0,2),verbose:true}).find(m=>m.lan===next)
      heading=g.hint===1?say('Start on ','Zacznij z pola ')+move.from:instruction(move)+(move.promotion?' · '+promotionName(move.promotion):'')
      text=g.hint===1?l.cue:explain(p,move)
    } else if(g.history.length%2) {
      heading=notation(g.history.at(-1).san)+' · '+say('Correct!','Dobrze!')
      text=explain(p,g.history.at(-1))
    } else {
      const last=g.history.at(-1)
      heading=last?say('Reply','Odpowiedź')+' · '+notation(last.san)+'. '+goal(p,step):goal(p)
      text=last ? explain(p,g.history.at(-2)) : l.cue
    }
    note.className=kind
    note.innerHTML=(heading?'<strong>'+heading+'</strong>':'')+'<span>'+text+'</span>'
    note.scrollTop=0
    const actions=$('.taskActions')
    const main=(id,label)=>`<button class="primary" id="${id}">${label}${icon('arrow')}</button>`
    if(replay) {
      actions.innerHTML=`
        ${iconButton('replayPrev','left',say('Back one move','Poprzedni ruch'),!g.frame)}
        ${iconButton('replayPlay',playback?'pause':'play',playback?say('Pause','Pauza'):say('Play','Odtwórz'))}
        ${iconButton('replayNext','right',say('Forward one move','Kolejny ruch'),g.frame===g.history.length)}
        <button id="reviewDone" class="soft">${t('done')}</button>`
    } else if(done) {
      const next=(run==='review' && !stats.review.length || run==='trail' && g.advanced) ? say('Map','Mapa') : t('nextMove')
      actions.innerHTML=`${iconButton('retryPuzzle','repeat',say('Try this position again','Powtórz pozycję'))}
        <button id="puzzleReview" class="soft">${icon('play')}${say('Solution','Rozwiązanie')}</button>
        ${main('puzzleNext',next)}`
    } else {
      actions.innerHTML=`<button class="soft" id="puzzleHint" ${g.busy?'disabled':''}>${icon('bulb')}${g.hint===1?say('Show move','Pokaż ruch'):t('hint')}</button>
        <button id="puzzleSkip">${t('skip')}${icon('skip')}</button>`
    }
  }

  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b || b.disabled || b.dataset.square) return
    if(loading && b.id!=='puzzleBack') return
    if(b.dataset.stop) {
      const n=+b.dataset.stop
      if(n===selected) return begin(n)
      selected=n
      updateMap(getStats())
      return
    }
    const p=game?.puzzle
    switch(b.id) {
      case 'prevLand':
      case 'nextLand': {
        const c=chapterOf(selected)+(b.id==='nextLand'?1:-1)
        const first=c*6+1
        return map(levels.find(n=>chapterOf(n)===c && !passed(getStats(),n)) || first)
      }
      case 'playPuzzle': return begin(selected)
      case 'allLevels': return allLevels()
      case 'reviewPuzzles': return review()
      case 'puzzleBack': return map(game.advanced?nextLevel(getStats(),selected):selected,selected)
      case 'puzzleInfo': return details()
      case 'puzzleHint': return hint()
      case 'retryPuzzle': return begin(p.level,p.key)
      case 'puzzleSkip':
      case 'puzzleNext':
        if(run==='review') return review()
        if(run==='mix') return begin(mixedLevel(getStats(),p.level))
        if(game.advanced) return map(nextLevel(getStats(),selected),selected)
        return begin(p.level)
      case 'puzzleReview': return runReplay()
      case 'replayPlay': return runReplay()
      case 'replayPrev': stopReplay();return showStep(game.frame-1)
      case 'replayNext': stopReplay();return showStep(game.frame+1)
      case 'reviewDone':
        stopReplay()
        delete game.frame
        ui.setup(game.chess,p.side,game.history.at(-1))
        return paint()
    }
  }
  function show() {
    showing=true
    if(game) {ui.relabel();paint()}
    else map(selected)
  }
  function leave() {
    showing=false
    loading=null
    root.removeAttribute('aria-busy')
    stopReplay()
  }
  function reset() {
    leave()
    selected=ui=game=null
    recent=[]
    root.replaceChildren()
    if(modal.open) close()
    body.replaceChildren()
  }
  function refresh() {
    if(!showing || loading) return
    if(game) showLevel(getStats())
    else updateMap(getStats())
  }
  return {show,leave,reset,refresh,review,backToMap:()=>map(selected)}
}
