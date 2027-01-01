import { repertoire, percent, color, instruction, total, statsFor, recommended, mastered, rotation, curriculum, cleanCount, lessons, followUps } from './training.js'
import { icon } from './icons.js'
import { why } from './coaching.js'

const tiers = ['','Starter','Intermediate','Advanced']
const sides = ['w','b']
const count = (n,word,plural = word+'s') => n+' '+(n===1?word:plural)
const numbered = (move,ply) => (Math.floor(ply/2)+1)+(ply%2?'…':'. ')+move.san

function spotsFor(line,side,stats) {
  return line.plies.flatMap((move,ply) => {
    if (ply%2!==Number(side==='b')) return []
    const result = stats?.spots['m'+Math.floor(ply/2)]
    const missed = result ? result.mistakes+(result.guidedErrors||0) : 0
    const hints = result?.hints || 0
    return [{move,ply,missed,hints,result}]
  })
}

function suggestion(profile,preference) {
  const {line,side,stats} = recommended(profile,preference)
  const toughest = spotsFor(line,side,stats).sort((a,b) => b.missed+b.hints-a.missed-a.hints)[0]
  const {move,ply,missed,hints} = toughest
  const reason = missed+hints
    ? 'Revisit '+numbered(move,ply)+' · '+count(missed,'mistake')+' and '+count(hints,'hint')+'. '+why(line,ply)
    : stats?.learned && !stats.tests ? 'You’ve walked through this side. Test it from memory.'
    : stats?.tests ? 'Time for a refresher. See if you can finish without a hint.'
    : line.fork!==undefined && line.responding===side ? 'Watch what changes on move '+(Math.floor(line.fork/2)+1)+'. Practice your reply to a different continuation.'
    : line.parent ? 'You know the first '+line.prefix/2+' moves. Play the same start, then keep going to move '+line.moves.length/2+'.'
    : 'Start with a guided walkthrough, then try these '+line.moves.length/2+' moves from memory.'
  const attrs = `data-pick="${line.id}" data-side="${side}"`
  return `<section class="focus">
    <div><div class="eyebrow">${icon('compass')} Suggested for you</div>
    <h2>${line.name} <span>as ${color(side)}</span></h2>
    <strong>${line.variation}</strong><p>${reason}</p></div>
    <div class="focusActions"><button ${attrs} data-mode="learn" class="soft">${icon('book')}Learn</button>
    <button ${attrs} data-mode="recall" class="primary">Recall ${icon('arrow')}</button></div>
  </section>`
}

function detailsFor(line,side,profile) {
  const s = statsFor(profile,line,side)
  const quality = !s?.tests ? s?.learned?'Guided':'Unrated' : mastered(s)?'Mastered':'In practice'
  const head = `<div class="detailHeading"><b>${color(side)}</b><span>${quality}</span></div>`
  const practice = `<button data-pick="${line.id}" data-mode="learn" data-side="${side}" class="study">${icon('book')}Learn as ${color(side)}</button>`
  if (!s) return `<section>${head}<small>No moves played as ${color(side)} yet.</small>${practice}</section>`
  const decisions = spotsFor(line,side,s).map(({move,ply,missed,hints,result}) => {
    if (!result) return ''
    const trouble = missed+hints>0
    const last = result.lastMiss?.match(/([a-h][1-8])([a-h][1-8])$/)
    const accuracy = result.tests ? result.first+'/'+result.tests+' first try' : 'Guided'
    const note = trouble ? `<small>${count(missed,'mistake')} · ${count(hints,'hint')}${last ? ' · Last miss '+last[1]+' → '+last[2] : ''}</small>
      <strong>${instruction(move)}</strong>` : ''
    return `<li class="${trouble?'trouble':''}"><div><b>${numbered(move,ply)}</b><span>${accuracy}</span></div>${note}</li>`
  }).join('')
  return `<section>${head}
    <small>${s.correct} correct · ${count(s.mistakes+(s.guidedErrors||0),'mistake')} · ${count(s.hints,'hint')}</small>
    <small>${s.completed} completed · ${s.clean} clean · ${s.learned||0} guided</small>
    <ul>${decisions}</ul>${practice}</section>`
}

function libraryRow(line,profile,open,label) {
  const button = side => {
    const s = statsFor(profile,line,side)
    const score = s?.tests ? percent(s.first,s.tests) : 'Try'
    return `<button data-line="${line.id}" data-side="${side}" aria-label="Recall ${line.name}, ${line.variation}, as ${color(side)}. ${score}">
      ${mastered(s)?icon('star'):''}${score}${icon('arrow')}</button>`
  }
  const expanded = open.has(line.id)
  return `<article>
    <div class="row"><button class="lineTitle" data-expand="${line.id}" aria-expanded="${expanded}" aria-controls="details-${line.id}">
      ${icon('down')}<span><strong>${line.parent?line.variation:line.name}</strong><small>${label}</small></span>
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
    title:(a,b)=>a.name.localeCompare(b.name,'en')
  }
  if (order!=='course') items.sort(compare[order])
  const rows = items.map(line=>{
    const clean = cleanCount(profile,line)
    const label = active.includes(line) ? (clean>=2?'Ready':clean+'/2 clean') : tiers[line.level]
    const prefix = order!=='course' ? '' : line===active[0] ? '<h3>In practice</h3>' :
      line===items[active.length] ? '<h3>Explore any time</h3>' : ''
    return prefix+libraryRow(line,profile,open,line.variation+' · '+label)
  })
  return `<div class="row"><b>Opening</b><b>White</b><b>Black</b></div>${rows.join('')}`
}

function extensions(base,profile,open) {
  if (base.parent || !followUps(base).length) return ''
  const rows = followUps(base).map(line=>{
    const ready = sides.filter(side=>lessons(profile,base,side).includes(line)).map(color)
    const fork = line.fork
    const note = fork===undefined ? 'Continuation' :
      'After '+numbered(line.plies[fork],fork)
    const label = note+' · '+line.moves.length/2+' moves'+(ready.length?' · Ready as '+ready.join(' & '):'')
    return libraryRow(line,profile,open,label)
  })
  return `<div class="extensions"><h4>Play further</h4>
    <small>Two clean finishes as one color bring in longer practice for that side. ${rows.length>1?'Finish the continuation cleanly to mix in new replies. ':''}You can try any line now.</small>
    ${rows.join('')}</div>`
}

function details(line,profile,open) {
  return `<p>${line.idea}</p>`+sides.map(side=>detailsFor(line,side,profile)).join('')+extensions(line,profile,open)
}

export function report(root,train) {
  let profile, preference, order = 'course'
  const open = new Set()

  function render(next,side) {
    if (profile?.revision===next.revision && preference===side) return
    preference = side
    profile = next
    const summary = [
      [profile.rating,'Practice Elo'],
      [total(profile,'completed'),'Completed'],
      [percent(total(profile,'first'),total(profile,'tests')),'First try'],
      [total(profile,'clean'),'Clean lines']
    ]
    const plan = rotation(profile)
    const advance = plan.next ? `<div class="course">
      <div><b>${plan.active.length} openings in practice</b><span>${plan.count}/${plan.target} ready</span></div>
      <progress value="${plan.count}" max="${plan.target}" aria-label="Openings ready"></progress>
      <p>Finish ${plan.target} different openings twice without hints or mistakes to add <b>${plan.next.name}</b>. Either color counts.</p>
    </div>` : '<p>All openings are in practice. Keep working on your weakest moves.</p>'
    const masteredCount = Object.values(profile.lines).filter(mastered).length
    const counters = [
      total(profile,'correct')+' correct moves',
      count(total(profile,'mistakes')+total(profile,'guidedErrors'),'mistake'),
      count(total(profile,'hints'),'hint'),
      total(profile,'learned')+' guided lines',
      'Mastered '+masteredCount+'/'+repertoire.length*2
    ]
    const helpOpen = root.querySelector('details')?.open
    const focusId = root.contains(document.activeElement) ? document.activeElement?.dataset.expand : null
    root.innerHTML = `<div class="eyebrow">Practice report</div><h1>Your progress</h1>
      <div class="summary">${summary.map(([n,title])=>'<div><b>'+n+'</b>'+title+'</div>').join('')}</div>
      <div class="counts">${counters.map(c=>'<span>'+c+'</span>').join('')}</div>
      <details ${helpOpen?'open':''}><summary>How are these calculated?</summary>
        <p>Practice Elo starts at 300 and estimates opening recall only. First tries raise or lower the estimate based on difficulty. Each position counts once. In longer lines only the new moves affect your mastery of the continuation. A clean finish adds a small bonus.</p>
        <p>Correct moves include free choices and guided play. Free choices and Learn don’t affect first-try accuracy or Elo. Legal moves outside the named line count as mistakes, including retries. Illegal moves are ignored. A hint counts once at each position.</p>
        <p>Finish twice without hints or mistakes and keep recent accuracy high to master a side. A star marks mastery. We’ll still bring it back for occasional review.</p>
      </details>
      ${suggestion(profile,preference)}
      <div class="libraryTop"><h2>Opening library</h2>
      <select aria-label="Sort openings">${[['course','Practice order'],['recent','Recent first'],['level','By level'],['title','A to Z']].map(([value,label]) =>
        `<option value="${value}" ${order===value?'selected':''}>${label}</option>`).join('')}</select></div>
      ${advance}
      <p>Open a name for details and longer lines. Choose White or Black to practice. Percentages show first-try accuracy.</p>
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
    const {line,pick,expand,mode,side} = target.dataset
    const selected = repertoire.find(l=>l.id===(line||pick||expand))
    if (expand) {
      const content = root.querySelector('#details-'+expand)
      const show = content.hidden
      if (show) open.add(expand)
      else open.delete(expand)
      target.setAttribute('aria-expanded',show)
      content.hidden = !show
      content.innerHTML = show ? details(selected,profile,open) : ''
    } else train(mode||'recall',selected,side)
  }
  return {render,reset(){profile=null;open.clear();order='course';root.replaceChildren()}}
}
