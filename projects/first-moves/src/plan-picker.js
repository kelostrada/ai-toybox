import { Chess } from 'chess.js'
import { t, count, language } from './i18n.js'
import { plans, planProgress, decision, londonReplies } from './plans.js'
import { statsFor, byId } from './training.js'
import { describe, notation } from './chess-text.js'
import { icon } from './icons.js'

const text=(en,pl)=>language==='pl'?pl:en
export const planName=plan=>plan ? plan.side==='b'?t('solid'):describe(plan.lines[0]).name : t('mix')

// Show the actual position from a representative lesson, from the player's side.
function diagram(plan) {
  const chess=new Chess()
  const example=plan===plans.london?byId.get('london-triangle'):plan.side==='b'?byId.get('slav'):plan.lines[1]
  for(const san of example.moves) chess.move(san)
  const cells=chess.board().flat()
  if(plan.side==='b') cells.reverse()
  return '<svg class="planBoard" viewBox="0 0 64 64" aria-hidden="true">'+cells.map((p,i)=>{
    const x=i%8*8,y=Math.floor(i/8)*8
    return '<rect x="'+x+'" y="'+y+'" width="8" height="8" fill="'+((x+y)%16?'#789c72':'#f0ecd4')+'"/>'+
      (p?'<use href="#'+p.color+p.type+'" x="'+x+'" y="'+y+'" width="8" height="8"/>':'')
  }).join('')+'</svg>'
}

function aim(plan) {
  if(plan===plans.london) return [notation('1.d4 · 2.Bf4'),text(
    'Usually e3 comes next. First check whether Black threatens your bishop or queen.',
    'Zwykle grasz teraz e3. Najpierw sprawdź, czy Twój goniec i hetman są bezpieczni.')]
  if(plan===plans.italian) return [notation('1.e4 · 2.Nf3 · 3.Bc4'),text(
    'After 1…e5 and 2…Nc6, decide when to protect e4 and when to push d4.',
    'Po 1…e5 i 2…Sc6 naucz się rozpoznawać, kiedy bronić e4, a kiedy zagrać d4.')]
  return [text('Pawns on c6 and d5','Piony na c6 i d5'),text(
    'Meet e4 with c6 and d4 with d5. Keep the same center when White starts with a knight or flank pawn.',
    'Na e4 odpowiedz c6, na d4 zagraj d5. Podobne centrum zbudujesz też po c4, Sf3 i g3.')]
}

export function lineTitle(plan,line) {
  const info=describe(line)
  return plan.side==='b'?notation('1.'+line.moves[0])+' · '+info.variation:info.variation
}

function shortcuts() {
  const buttons=[...londonReplies.keys()].map(san=>
    '<button data-reply="'+san+'">2…'+notation(san)+'</button>').join('')
  return '<section class="londonReplies"><strong>'+text('What did Black play?','Co zagrały czarne?')+'</strong>'+
    '<p>'+text('After 1.d4 d5 2.Bf4, tap a reply to start there.',
      'Po 1.d4 d5 2.Gf4 wybierz ruch i ćwicz od tej pozycji.')+'</p><div>'+buttons+'</div></section>'
}

function choices(plan,profile) {
  const {active,clean}=planProgress(plan,profile)
  const [key,help]=aim(plan)
  const rows=plan.lines.map((l,i)=>{
    const s=statsFor(profile,l,plan.side)
    const {fork,previous}=decision(plan,l)
    const marker=previous && fork>0 && !describe(l).variation.includes(notation(l.moves[fork]))
      ? ' · '+(Math.floor(fork/2)+1)+(fork%2?'…':'.')+notation(l.moves[fork]):''
    const status=s?.clean?t('planMastered'):active.includes(l)?t('planNow'):''
    return '<button data-example="'+l.id+'"><b class="'+(s?.clean?'cleared':'')+'">'+(s?.clean?icon('check'):i+1)+'</b>'+
      '<span>'+lineTitle(plan,l)+'<small>'+count(l.moves.length/2,'move')+marker+(status?' · '+status:'')+'</small></span>'+icon('right')+'</button>'
  })
  return '<div class="planIntro">'+diagram(plan)+'<div><strong>'+key+'</strong><p>'+help+'</p></div></div>'+
    '<div class="planStart"><button class="primary" data-start="learn">'+icon('book')+t('learn')+'</button>'+
    '<button class="soft" data-start="recall">'+icon('repeat')+t('recall')+'</button></div>'+
    (plan===plans.london?shortcuts():'')+
    '<div class="planCount"><strong>'+t('planLines')+'</strong><span>'+t('planScore',clean,plan.lines.length)+'</span></div>'+
    '<progress value="'+clean+'" max="'+plan.lines.length+'" aria-label="'+t('planMastered')+'"></progress>'+
    '<p class="planHelp">'+t('planHelp')+'</p><div class="planRows">'+rows.join('')+'</div>'
}

export function planPicker(dialog,choose) {
  const body=dialog.querySelector('#planBody')
  let selected,white,profile
  function render() {
    const tab=(id,label,active)=>'<button data-track="'+id+'" aria-pressed="'+active+'">'+label+'</button>'
    body.innerHTML='<div class="modes" id="planSides">'+tab('white',t('white'),selected?.side==='w')+
      tab('solid',t('black'),selected?.side==='b')+tab('mix',t('mix'),!selected)+'</div>'+
      (selected?.side==='w'?'<div class="whiteChoices">'+['london','italian'].map(id=>tab(id,planName(plans[id]),selected.id===id)).join('')+'</div>':'')+
      (selected?choices(selected,profile):
      '<p>'+text('Practice different openings on both sides. Use Discover to pick your first move, or set a preferred color in the player menu.',
        'Ćwicz różne debiuty po obu stronach szachownicy. W trybie Odkrywaj samodzielnie wybierasz pierwszy ruch. Kolor możesz ustawić w menu gracza.')+'</p>'+
      '<button class="primary" data-start="discover">'+icon('compass')+t('useMix')+'</button>')
    dialog.scrollTop=0
  }
  body.onclick=e=>{
    const button=e.target.closest('button')
    if(!button) return
    const {track,start,example,reply}=button.dataset
    if(track) {
      selected=track==='white'?white:plans[track]
      if(selected?.side==='w') white=selected
      render()
      body.querySelector('[data-track="'+track+'"]').focus({preventScroll:true})
    } else if(reply) {
      dialog.close()
      choose(plans.london,'learn',londonReplies.get(reply)[0],true)
    } else if(start || example) {
      dialog.close()
      choose(selected,start||'learn',byId.get(example))
    }
  }
  return (plan,stats)=>{
    profile=stats
    selected=plan
    white=plan?.side==='w'?plan:plans.london
    render()
    dialog.showModal()
  }
}
