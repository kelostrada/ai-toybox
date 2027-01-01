import { repertoire, allLessons, byId, percent, total, statsFor, recommended, mastered, rotation, curriculum, cleanCount, lessons, followUps } from './training.js'
import { language, t, count } from './i18n.js'
import { color, playing, describe, instruction, notation, drillLabel } from './chess-text.js'
import { mistakes } from './drills.js'
import { icon } from './icons.js'
import { why } from './coaching.js'
import { completed, levelCount, levelResult, levels, xp } from './puzzle-model.js'
import { lesson, say } from './puzzle-lessons.js'
import { plans, planProgress, planPick } from './plans.js'
import { lineTitle, planName } from './plan-picker.js'

const tiers = ['','starter','intermediate','advanced']
const sides = ['w','b']
const numbered = (move,ply) => (Math.floor(ply/2)+1)+(ply%2?'…':'. ')+notation(move.san)

function spotsFor(line,side,stats) {
  return line.plies.flatMap((move,ply) => {
    if (ply%2!==Number(side==='b')) return []
    const result = stats?.spots['m'+Math.floor(ply/2)]
    const missed = result ? result.mistakes+(result.guidedErrors||0) : 0
    const hints = result?.hints || 0
    return [{move,ply,missed,hints,result}]
  })
}

function suggestion(profile,preference,track) {
  const {line,side} = track ? {line:planPick(track,profile,[],()=>.5),side:track.side} : recommended(profile,preference)
  const stats=statsFor(profile,line,side)
  const toughest = spotsFor(line,side,stats).sort((a,b) => b.missed+b.hints-a.missed-a.hints)[0]
  const {move,ply,missed,hints} = toughest
  const info = describe(line)
  const reason = missed+hints
    ? t('revisit',numbered(move,ply),count(missed,'mistake'),count(hints,'hint'))+' '+why(line,ply)
    : stats?.learned && !stats.tests ? t('nowRecall')
    : stats?.tests ? t('refresh')
    : line.fork!==undefined && line.responding===side ? t('newBranch',Math.floor(line.fork/2)+1)
    : line.parent ? t('keepGoing',line.prefix/2,line.moves.length/2)
    : t('begin',count(line.moves.length/2,'move'))
  const attrs = `data-pick="${line.id}" data-side="${side}"`+(track?' data-plan="'+track.id+'"':'')
  return `<section class="focus">
    <div><div class="eyebrow">${icon('compass')} ${t('suggestion')}</div>
    <h2>${info.name} <span>${playing(side)}</span></h2>
    <strong>${info.variation}</strong><p>${reason}</p></div>
    <div class="focusActions"><button ${attrs} data-mode="learn" class="soft">${icon('book')}${t('learn')}</button>
    <button ${attrs} data-mode="recall" class="primary">${t('recall')} ${icon('arrow')}</button></div>
  </section>`
}

function planReport(profile,current) {
  return '<section class="studyReport"><h2>'+t('planTitle')+'</h2>'+
    Object.values(plans).map(plan=>{
      const {side}=plan
      const {clean}=planProgress(plan,profile)
      const rows=plan.lines.map(l=>{
        const stats=statsFor(profile,l,side)
        const result=stats?.tests?percent(stats.first,stats.tests):stats?.learned?t('guided'):'—'
        return '<details><summary>'+lineTitle(plan,l)+' · '+result+'</summary>'+
          '<div class="details"><p>'+describe(l).idea+'</p>'+detailsFor(l,side,profile)+
          '<button class="study" data-pick="'+l.id+'" data-mode="recall" data-side="'+side+'">'+icon('repeat')+t('recall')+'</button></div></details>'
      }).join('')
      return '<details data-route="'+plan.id+'"><summary>'+(current===plan?icon('target')+' ':'')+planName(plan)+' · '+color(side)+
        '<small>'+t('planScore',clean,plan.lines.length)+'</small></summary>'+rows+'</details>'
    }).join('')+'</section>'
}

function missedMoves(items,expanded) {
  if (!items.length) return ''
  const tests = items.reduce((sum,item)=>sum+item.tests,0)
  const first = items.reduce((sum,item)=>sum+item.first,0)
  const rows = items.slice(0,expanded?items.length:3).map(({line,ply,side,misses,tests,first},index)=>{
    const turn = t('moveNumber',Math.floor(ply/2)+1)
    const name = describe(line).name
    const info = color(side)+' · '+turn+' · '+drillLabel(line)
    return `<button data-drill="${index}" aria-label="${t('practiceMove')} · ${name} · ${info} · ${count(misses,'mistake')}">
      <span class="pieceColor ${side}" aria-hidden="true"></span>
      <span><strong>${name}</strong><small>${info}</small></span>
      <span class="missCount">${count(misses,'mistake')}${tests?'<small>'+t('positionAccuracy',first,tests)+'</small>':''}</span>
      ${icon('arrow')}</button>`
  })
  return `<section class="missed">
    <div class="eyebrow">${icon('target')} ${t('drill')}</div>
    <h2>${t('frequent')}</h2>
    <p>${t('drillTip')}</p>
    ${tests?'<strong class="drillScore">'+t('drillScore',first,tests)+'</strong>':''}
    <div id="missedRows">${rows.join('')}</div>
    ${items.length>3?`<button id="allMisses" aria-expanded="${expanded}" aria-controls="missedRows">
      ${t(expanded?'fewerMistakes':'moreMistakes',items.length)}${icon('down')}</button>`:''}
  </section>`
}

function detailsFor(line,side,profile) {
  const s = statsFor(profile,line,side)
  const quality = t(!s?.tests ? s?.learned?'guided':'unrated' : mastered(s)?'mastered':'practicing')
  const head = `<div class="detailHeading"><b>${color(side)}</b><span>${quality}</span></div>`
  const practice = `<button data-pick="${line.id}" data-mode="learn" data-side="${side}" class="study">${icon('book')}${t('learnAs',playing(side))}</button>`
  if (!s) return `<section>${head}<small>${t('noMoves',playing(side))}</small>${practice}</section>`
  const decisions = spotsFor(line,side,s).map(({move,ply,missed,hints,result}) => {
    if (!result) return ''
    const trouble = missed+hints>0
    const last = result.lastMiss?.match(/([a-h][1-8])([a-h][1-8])$/)
    const accuracy = result.tests ? t('positionAccuracy',result.first,result.tests) : t('guided')
    const note = trouble ? `<small>${count(missed,'mistake')} · ${count(hints,'hint')}${last ? ' · '+t('lastMiss')+' '+last[1]+' → '+last[2] : ''}</small>
      <strong>${instruction(move)}</strong>` : ''
    return `<li class="${trouble?'trouble':''}"><div><b>${numbered(move,ply)}</b><span>${accuracy}</span></div>${note}</li>`
  }).join('')
  return `<section>${head}
    <small>${count(s.correct,'correct')} · ${count(s.mistakes+(s.guidedErrors||0),'mistake')} · ${count(s.hints,'hint')}</small>
    <small>${t('totals',s.completed,s.clean,s.learned||0)}</small>
    <ul>${decisions}</ul>${practice}</section>`
}

function libraryRow(line,profile,open,label) {
  const info = describe(line)
  const button = side => {
    const s = statsFor(profile,line,side)
    const score = s?.tests ? percent(s.first,s.tests) : t('try')
    return `<button data-line="${line.id}" data-side="${side}" aria-label="${t('recallAs',info.name,info.variation,playing(side),score)}">
      ${mastered(s)?icon('star'):''}${score}${icon('arrow')}</button>`
  }
  const expanded = open.has(line.id)
  return `<article>
    <div class="row"><button class="lineTitle" data-expand="${line.id}" aria-expanded="${expanded}" aria-controls="details-${line.id}">
      ${icon('down')}<span><strong>${line.parent?info.variation:info.name}</strong><small>${label}</small></span>
    </button>${button('w')}${button('b')}</div>
    <div class="details" id="details-${line.id}" ${expanded?'':'hidden'}>${expanded ? details(line,profile,open):''}</div>
  </article>`
}

function library(profile,order,open) {
  const items = [...curriculum]
  const {active} = rotation(profile)
  const recent = line => Math.max(...[line,...followUps(line)].flatMap(l=>sides.map(side=>statsFor(profile,l,side)?.last||0)))
  const compare = {
    level:(a,b) => a.level-b.level,
    recent:(a,b) => recent(b)-recent(a),
    title:(a,b)=>describe(a).name.localeCompare(describe(b).name,language)
  }
  if (order!=='course') items.sort(compare[order])
  const rows = items.map(line=>{
    const clean = cleanCount(profile,line)
    const label = active.includes(line) ? (clean>=2?t('ready'):t('cleanProgress',clean)) : t(tiers[line.level])
    const prefix = order!=='course' ? '' : line===active[0] ? '<h3>'+t('practicing')+'</h3>' :
      line===items[active.length] ? '<h3>'+t('explore')+'</h3>' : ''
    return prefix+libraryRow(line,profile,open,describe(line).variation+' · '+label)
  })
  return `<div class="row"><b>${t('opening')}</b><b>${color('w')}</b><b>${color('b')}</b></div>${rows.join('')}`
}

function extensions(base,profile,open) {
  if (base.parent || !followUps(base).length) return ''
  const rows = followUps(base).map(line=>{
    const ready = sides.filter(side=>lessons(profile,base,side).includes(line))
    const fork = line.fork
    const note = fork===undefined ? t('continuation') : t('after',numbered(line.plies[fork],fork))
    const label = note+' · '+count(line.moves.length/2,'move')+(ready.length?' · '+t('readyAs',
      ready.length===2?t('both'):playing(ready[0])):'')
    return libraryRow(line,profile,open,label)
  })
  return `<div class="extensions"><h4>${t('further')}</h4>
    <small>${t('extendHelp')} ${rows.length>1?t('replyHelp')+' ':''}${t('anyLine')}</small>
    ${rows.join('')}</div>`
}

function details(line,profile,open) {
  return `<p>${describe(line).idea}</p>`+sides.map(side=>detailsFor(line,side,profile)).join('')+extensions(line,profile,open)
}

function puzzleReport(stats) {
  if (!stats) return ''
  const progress = levels.filter(n=>levelResult(stats,n)).map(n=>{
    const level=levelResult(stats,n)
    return `<li><strong>${n}. ${lesson(n).title}</strong>
      <small>${say('Completed','Rozwiązane')} · ${level.solved}　${say('Clean','Bez błędu')} · ${level.clean}
      <br>${count(level.mistakes,'mistake')} · ${count(level.hints,'hint')}</small></li>`
  }).join('')
  return `<section class="puzzleReport">
    <div class="eyebrow">${icon('puzzle')}${t('puzzles')} · ${xp(stats)} XP</div>
    <h2>${say('Levels completed','Ukończone poziomy')} · ${completed(stats)}/${levelCount}</h2>
    <p>${say('Solved','Rozwiązane')} · ${stats.solved}　${say('Clean','Bez błędu')} · ${stats.clean}
    <br>${say('Clean streak','Seria bez błędów')} · ${stats.streak}　${say('Best','Rekord')} · ${stats.best}</p>
    <details><summary>${say('Results by level','Wyniki według poziomu')}</summary><ul>${progress}</ul></details>
    <button class="soft" data-puzzles="map">${icon('map')}${say('Map','Mapa')}</button>
    ${stats.review.length?`<button class="primary" data-puzzles="review">${icon('repeat')}${say('Review','Powtórki')} · ${stats.review.length}</button>`:''}
  </section>`
}

export function report(root,train,puzzles) {
  let profile, preference, renderedLanguage, track, order = 'course', items = [], expanded = false
  const open = new Set()

  function render(next,side,current) {
    // A cached summary from before One move may be refreshed at the same revision.
    if (profile?.revision===next.revision && !!profile.drills===!!next.drills &&
        preference===side && track===current && renderedLanguage===language) return
    track=current
    renderedLanguage = language
    preference = side
    profile = next
    items = mistakes(profile)
    const summary = [
      [profile.rating,t('elo')],
      [total(profile,'completed'),t('completed')],
      [percent(total(profile,'first'),total(profile,'tests')),t('firstTry')],
      [total(profile,'clean'),t('cleanLines')]
    ]
    const plan = rotation(profile)
    const advance = plan.next ? `<div class="course">
      <div><b>${t('inRotation',count(plan.active.length,'openings'))}</b><span>${t('readyCount',plan.count,plan.target)}</span></div>
      <progress value="${plan.count}" max="${plan.target}" aria-label="${t('openingsReady')}"></progress>
      <p>${t('advance',count(plan.target,'different'),describe(plan.next).name)}</p>
    </div>` : '<p>'+t('allActive')+'</p>'
    const masteredCount = Object.values(profile.lines).filter(mastered).length
    const counters = [
      count(total(profile,'correct'),'correctMoves'),
      count(total(profile,'mistakes')+total(profile,'guidedErrors'),'mistake'),
      count(total(profile,'hints'),'hint'),
      count(total(profile,'learned'),'walkthrough'),
      t('mastered')+' '+masteredCount+'/'+(allLessons.length+repertoire.length)
    ]
    const helpOpen = root.querySelector('details')?.open
    const focusId = root.contains(document.activeElement) ? document.activeElement?.dataset.expand : null
    root.innerHTML = `<div class="eyebrow">${t('practiceReport')}</div><h1>${t('report')}</h1>
      <div class="summary">${summary.map(([n,title])=>'<div><b>'+n+'</b>'+title+'</div>').join('')}</div>
      <div class="counts">${counters.map(c=>'<span>'+c+'</span>').join('')}</div>
      <details ${helpOpen?'open':''}><summary>${t('scoring')}</summary>
        <p>${t('scoringElo')}</p>
        <p>${t('scoringMoves')}</p>
        <p>${t('scoringMastery')}</p>
        <p>${t('drillScoring')}</p>
      </details>
      ${suggestion(profile,preference,track)}
      ${planReport(profile,track)}
      ${puzzleReport(profile.puzzles)}
      ${missedMoves(items,expanded)}
      <div class="libraryTop"><h2>${t('mix')} · ${t('library')}</h2>
      <select aria-label="${t('sort')}">${['course','recent','level','title'].map(value =>
        `<option value="${value}" ${order===value?'selected':''}>${t(value==='title'?'titleOrder':value)}</option>`).join('')}</select></div>
      ${advance}
      <p>${t('libraryTip')}</p>
      <div class="library">${library(profile,order,open)}</div>`
    if (focusId) root.querySelector('[data-expand="'+focusId+'"]')?.focus({preventScroll:true})
  }

  root.onchange = event => {
    order = event.target.value
    root.querySelector('.library').innerHTML = library(profile,order,open)
  }
  root.onclick = event => {
    const target = event.target.closest('button')
    if (!target) return
    if (target.dataset.puzzles) return puzzles(target.dataset.puzzles==='review')
    if (target.id==='allMisses') {
      expanded = !expanded
      root.querySelector('.missed').outerHTML = missedMoves(items,expanded)
      if (!expanded) root.querySelector('.missed').scrollIntoView({block:'nearest'})
      root.querySelector('#allMisses').focus({preventScroll:true})
      return
    }
    if (target.dataset.drill!==undefined) return train('drill',null,null,items[target.dataset.drill])
    const {line,pick,expand,mode,side} = target.dataset
    const selected = byId.get(line||pick||expand)
    if (expand) {
      const content = root.querySelector('#details-'+expand)
      const show = content.hidden
      if (show) open.add(expand)
      else open.delete(expand)
      target.setAttribute('aria-expanded',show)
      content.hidden = !show
      content.innerHTML = show ? details(selected,profile,open) : ''
    } else train(mode||'recall',selected,side,null,plans[target.dataset.plan || target.closest('[data-route]')?.dataset.route])
  }
  return {render,reset(){profile=null;open.clear();order='course';items=[];expanded=false;root.replaceChildren()}}
}
