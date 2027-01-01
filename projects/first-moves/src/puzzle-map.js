// The map uses a 420 × 510 design space. The extended horizon keeps the
// landscape continuous on wider screens without stretching the trail.
import { icon } from './icons.js'
import { piece } from './pieces.js'
import { lesson } from './puzzle-lessons.js'
import { earned, passed, quota } from './puzzle-model.js'

const points = [[172,445],[282,377],[218,295],[119,235],[195,166],[269,101]]
const path = 'M50 720 L80 540 Q77 487 172 445 C219 422 282 428 282 377 S265 328 218 295 S108 276 119 235 S166 199 195 166 S207 112 269 101 Q305 97 312 77'
const use = (id,x,y,s=1) => `<use href="#fm-${id}" transform="translate(${x} ${y}) scale(${s})"/>`
const repeat = (items,fn) => items.map(fn).join('')
const items = (name,list) => repeat(list,([x,y,s])=>use(name,x,y,s))
const gradient = (name,a,b) => `<linearGradient id="fm-${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`

// One original illustration, six palettes. Colors run from distant haze to
// the deepest shadow and the two leaf highlights.
const skies=[
  ['#86d8e6','#fff0bd','#759fa6','#b5d877','#55a46b','#245e50','#419654','#87c44e','#d1e772'],
  ['#6cc6e6','#fff5d5','#769ebb','#9edbb2','#40968b','#1d5556','#26876d','#67b975','#c6eb8a'],
  ['#ffb48b','#ffe4a3','#b47a75','#ecd57d','#b9824b','#673e45','#ab593a','#e77938','#ffd35d'],
  ['#8c8ed1','#ffcab4','#756890','#c0b1c2','#62769c','#374064','#62558f','#a776b1','#ffc3c0'],
  ['#79b6cf','#fff1e0','#8aa0bb','#edfbf6','#8abad2','#1e4763','#317386','#70acbb','#edfaff'],
  ['#1a245b','#cd94b1','#4d477e','#67689d','#323664','#222249','#3d4980','#5174a0','#76ccd0']
]
export function landscape(chapter) {
  const [sky,haze,mountain,grass,shade,dark,leaf,light,lime] = skies[chapter]
  const grove = (x,y,size=1) => `<g transform="translate(${x} ${y}) scale(${size})">
    ${use('pine',-17,-14,.84)}${use('tree',13,-6,.88)}${use('pine',-6,9,1.1)}${use('bush',17,12,.85)}
  </g>`
  return `<svg class="valley" viewBox="0 0 420 510" aria-hidden="true">
  <defs>
    ${gradient('sky',sky,haze)}${gradient('hill',grass,shade)}
    ${gradient('tree-top',lime,light)}${gradient('water','#71dfcf','#349db1')}
    ${gradient('trunk','#a26a43','#774933')}${gradient('leaves',light,leaf)}
    ${gradient('roof','#e97742','#ad4034')}${gradient('wall','#fff4d1','#dfb384')}
    <pattern id="fm-check" patternUnits="userSpaceOnUse" width="72" height="42" patternTransform="rotate(-6)">
      <path d="M0 21 36 0 72 21 36 42Z" fill="#ffffcf" opacity=".055"/>
    </pattern>
    <g id="fm-cloud">
      <path d="M0 0Q1-8 12-7Q13-18 25-16C34-34 61-28 62-10Q74-15 80-5Q87-6 92 0Z" fill="#fffbed" opacity=".83"/>
      <path d="M15 5h61m9 0h9" stroke="#fffbed" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g id="fm-pine">
      <ellipse cx="1" cy="-2" rx="19" ry="6" fill="${dark}" opacity=".28"/>
      <path d="M-3-22H3L4-2Q0 1-4-2Z" fill="url(#fm-trunk)"/>
      <path d="M0-66Q8-52 13-38L9-39L18-22L13-23L21-10Q0 1-21-10L-13-24L-17-23L-9-40L-13-39Z" fill="${dark}"/>
      <path d="M-19-13L-8-30L4-32L13-14L1-17L-4-11Z" fill="${leaf}"/>
      <path d="M-17-24L0-56L14-27Q2-21-17-24" fill="url(#fm-leaves)"/>
      <path d="M0-66L12-39L2-42L-2-38L-12-39Z" fill="${light}"/>
      <path d="M0-66L-12-39L-3-45ZM-8-37L-17-24L-8-28Z" fill="${lime}"/>
    </g>
    <g id="fm-tree">
      <ellipse cy="-2" rx="25" ry="8" fill="${dark}" opacity=".28"/>
      <path d="M-5-3L-2-29L-16-41L-11-43L1-34L10-47L14-44L4-28L5-2Z" fill="url(#fm-trunk)"/>
      <path d="M-3-2L-2-28" stroke="#cf9260" stroke-width="2"/>
      <path d="M-29-39Q-31-54-18-58Q-13-83 9-74Q24-71 23-53C42-33 20-20 7-25Q-5-18-16-26Q-30-25-29-39" fill="${dark}"/>
      <circle cx="10" cy="-45" r="20" fill="${leaf}"/><circle cx="-11" cy="-44" r="19" fill="url(#fm-leaves)"/>
      <circle cx="0" cy="-59" r="18" fill="url(#fm-tree-top)"/>
      <path d="M-15-61Q-14-73 1-74M-25-48L-21-53" fill="none" stroke="${lime}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M1-36l5-3m-23 0 3-2m24-10 5-2" stroke="${light}" stroke-width="3" stroke-linecap="round"/>
    </g>
    <g id="fm-bush">
      <ellipse rx="23" ry="5" fill="${dark}" opacity=".26"/>
      <path d="M-20 0Q-26-12-13-13Q-7-32 8-20Q16-18 15-11Q25-10 21 0Q-4 5-20 0" fill="url(#fm-leaves)"/>
      <path d="M-12-12Q-10-25 3-20Q-6-18-12-12M-20-5Q-20-12-13-10Z" fill="${lime}"/>
    </g>
    <g id="fm-flowers">
      <path d="M-6 2l-6-5 7 3 2-8 2 10 5-5v5l8-6-4 8" fill="${leaf}"/>
      <circle cx="-7" cy="-5" r="3" fill="#fffde3"/><circle cx="-7" cy="-5" r="1.25" fill="#ffa62b"/>
      <circle cx="1" cy="-9" r="2.8" fill="#ffce3c"/><circle cx="9" cy="-3" r="2.5" fill="#fff9cd"/>
    </g>
    <g id="fm-stone">
      <ellipse cy="1" rx="14" ry="4" fill="${dark}" opacity=".24"/>
      <path d="M-12 0l3-9 12-4 8 7 1 6-14 3Z" fill="#c6c6ab"/>
      <path d="M-1 3L1-5 11-6 12 0Z" fill="#858e84"/><path d="M-9-9L3-13 9-8 1-5Z" fill="#e1dfc5"/>
    </g>
    <g id="fm-spire">
      <path d="M-12 0V-40H12V0" fill="url(#fm-wall)"/>
      <path d="M5-39H12V0H5Z" fill="#bc8e70"/>
      <path d="M-16-37L0-70 16-37Z" fill="url(#fm-roof)"/>
      <path d="M0-70L16-37H7Z" fill="#923c36"/>
      <path d="M-7-18V-27Q-4-33-1-27V-18Z" fill="#815446"/>
      <path d="M0-69V-86" stroke="#704742" stroke-width="1.7"/>
      <path class="flag" d="M0-86Q7-90 12-85T23-84L17-78Q10-81 0-77Z" fill="#ff6543"/>
      <circle cy="-85" r="2" fill="#ffdf61"/>
    </g>
    <g id="fm-castle">
      ${use('spire',-25,-6,.84)}${use('spire',0,-16,1.14)}${use('spire',25,-6,.91)}
      <path d="M-30 0V-31h8v6h8v-6h8v6H6v-6h8v6h8v-6h8V0Z" fill="url(#fm-wall)"/>
      <path d="M-8 0V-11Q0-25 8-11V0Z" fill="#804737"/><path d="M0-16V0" stroke="#552e2a"/>
      <path d="M-17-18v6m34-6v6" stroke="#744938" stroke-width="4"/>
    </g>
    <g id="fm-house">
      <ellipse cy="-3" rx="45" ry="11" fill="${dark}" opacity=".24"/>
      <path d="M-28-3V-38L2-61 33-38V-3L0 3Z" fill="url(#fm-wall)"/>
      <path d="M3 2V-46H33V-4Z" fill="#c68858"/>
      <path d="M14-43V-69H24V-43" fill="#b66146"/><path d="M12-67H26" stroke="#ffdaa6" stroke-width="6"/>
      <path d="M-36-35L-10-66 16-34H39L18-66H-10" fill="url(#fm-roof)"/>
      <path d="M-34-35L-10-63 14-34H38" stroke="#733f32" stroke-width="6" fill="none" stroke-linejoin="round"/>
      <path d="M-34-38L-10-66 14-37" fill="none" stroke="#ffb169" stroke-width="3"/>
      <path d="M-18 0V-20Q-11-30-4-20V1Z" fill="#714433"/>
      <path d="M14-26H25V-13H14Z" fill="#ffe482" stroke="#75412d" stroke-width="3"/>
      <circle cx="-10" cy="-40" r="6" stroke="#904733" stroke-width="3" fill="#ffdb6b"/>
      <g fill="#fffef0" opacity=".8" class="smoke"><circle cx="19" cy="-79" r="4"/><circle cx="25" cy="-89" r="6"/><circle cx="31" cy="-100" r="7"/></g>
    </g>
    <g id="fm-sail">
      <path d="M0 0V-41" stroke="#724330" stroke-width="3"/>
      <path d="M1-41H12L10-10H1Z" stroke="#b37c4a" stroke-width="1.3" fill="#fff7d9"/>
      <path d="M1-33H11M1-25H10M1-17H10" stroke="#e0b57d" stroke-width="1.5"/>
    </g>
  </defs>
  <rect x="-300" y="-350" width="1020" height="510" fill="${sky}"/>
  <rect x="-300" y="350" width="1020" height="510" fill="${shade}"/>
  <path fill="url(#fm-sky)" d="M-300-10H720V102H-300Z"/>
  <circle cx="306" cy="39" r="37" fill="#fff6c1" opacity=".33"/>
  <circle cx="306" cy="39" r="24" fill="#fff4b7"/>
  ${chapter===5?'<circle cx="297" cy="31" r="23" fill="#514074"/>':''}
  <g class="clouds">${items('cloud',[[-35,35,.93],[159,29,.63],[352,22,.86],[469,39,.63]])}</g>
  <path d="M-300 85L-90 10L32 80L64 57L99 70L163 17L217 61L235 43L281 87L372 29L466 75L525 7L720 86V180H-300" fill="${mountain}"/>
  <path d="M163 17L217 61L183 51L174 72L154 51ZM372 29L466 75L404 85Z" fill="${haze}" opacity=".38"/>
  <path d="M122 51L163 17L207 53L177 39L173 51L155 35L143 46L145 39ZM338 51L372 29L421 53L388 46L376 52L369 39Z" fill="#fff7e2"/>
  <path d="M214 21q6-1 9 5q2-6 8-7m8 13q4-1 7 3q2-5 6-5" fill="none" stroke="${dark}" stroke-linecap="round" stroke-width="2"/>
  <path d="M-300 79Q-100 35 50 83T251 84T440 67L720 87V150H-300" fill="${leaf}"/>
  <path d="M-300 96Q-65 68 70 106Q140 126 237 88T430 97L720 74V540H-300Z" fill="url(#fm-hill)"/>
  <path d="M-300 180Q0 272 174 170T720 126V550H-300Z" fill="${shade}" opacity=".26"/>
  <path d="M-300 345Q-55 244 124 302T387 315T720 412V530H-300Z" fill="url(#fm-hill)"/>
  <path d="M-300 100H720V540H-300Z" fill="url(#fm-check)"/>
  <path d="M377 82C315 119 475 110 390 150S270 235 390 266S491 346 407 377S349 431 436 449S523 502 460 556H720V498C599 414 391 441 539 381S576 251 438 233S334 181 427 156S355 107 387 82Z"
    fill="url(#fm-water)" stroke="#fae699" stroke-width="5"/>
  <g fill="none" stroke="#d0fff2" stroke-width="2.4" stroke-linecap="round" opacity=".79" class="ripples">
    <path d="M367 177h21m5-4h13m-61 37h15m24 13h21m2 32h14m-27 159h20m-16-9h9m8-17h11"/>
  </g>
  ${items('pine',[[27,108,.61],[110,105,.48],[153,110,.38],[324,105,.45],[348,105,.37],[317,103,.39],[330,118,.57]])}
  ${use('castle',75,125,.98)}
  ${items('bush',[[39,124,.74],[94,127,.56],[110,128,.44],[121,126,.38]])}
  <path d="M-300 180Q2 91 135 139T300 154L285 188Q102 153-300 262Z" fill="${grass}" opacity=".49"/>
  ${grove(15,176,1.04)}${grove(375,142,.76)}${grove(434,172,.91)}${grove(-48,220,1.1)}
  ${items('tree',[[305,200,.79],[330,198,.61],[52,192,.8],[148,142,.48]])}
  ${items('bush',[[310,205,.74],[336,204,.49],[290,211,.64],[36,203,.75],[73,202,.55]])}
  ${use('house',334,284,.84)}
  ${grove(388,302,1.12)}${grove(33,258,1.1)}
  ${items('bush',[[321,286,.59],[352,289,.68],[256,265,.55],[80,296,.52]])}
  ${items('stone',[[282,203,.72],[271,207,.43],[333,218,.6],[69,273,.82],[82,276,.54],[368,394,.86],[357,403,.6],[370,412,.52],[130,337,.82]])}
  <g stroke-linecap="round" fill="none">
    <path d="${path}" stroke="${dark}" opacity=".24" stroke-width="27" transform="translate(0 3)"/>
    <path d="${path}" stroke="#e3ac63" stroke-width="25"/>
    <path d="${path}" stroke="#f8d990" stroke-width="21"/>
    <path d="${path}" stroke="#fff2b0" stroke-dasharray="3 15" stroke-width="4"/>
  </g>
  ${items('flowers',[[123,161,.83],[251,179,.63],[71,217,.81],[273,242,.85],[88,276,.65],[139,317,.92],[317,315,1.05],[224,381,.8],[344,365,.9],[204,480,1],[259,456,.87],[233,125,.71],[177,224,.8],[296,407,.9]])}
  <g transform="translate(65 382) scale(1.12)">
    <ellipse rx="44" ry="10" fill="${dark}" opacity=".32"/>
    <path d="M-23 0L-14-60H14L23 0Q0 10-23 0" fill="url(#fm-wall)"/>
    <path d="M14-60L23 0L8 4L6-60" fill="#cb956c"/>
    <path d="M-21-55Q-14-77 0-79Q14-77 21-55Z" fill="url(#fm-roof)"/>
    <path d="M-6 3V-10Q0-19 6-10V3Z" fill="#814332"/>
    <circle cy="-31" r="4.3" fill="#885038"/>
    <g transform="translate(0 -56)"><g class="rotor">
      ${[0,90,180,270].map(a=>`<use href="#fm-sail" transform="rotate(${a})"/>`).join('')}
      <circle r="6" fill="#843727"/><circle r="3" fill="#ffd675"/>
    </g></g>
  </g>
  ${grove(7,404,1.05)}${use('bush',96,388,.86)}${use('flowers',90,392,1.18)}
  ${grove(383,373,1.04)}${grove(386,484,1.39)}${grove(303,504,1.06)}
  ${grove(47,472,1.12)}${grove(0,527,1.5)}${grove(431,535,1.32)}
  ${grove(-102,397,1.56)}${grove(-52,496,1.48)}${grove(510,406,1.33)}
  ${items('bush',[[125,408,.7],[116,415,.73],[69,483,1.1],[317,458,1.12],[350,500,1.34],[225,527,1.65],[256,513,1.2],[11,312,.81],[191,374,.68],[307,303,.69]])}
  ${items('flowers',[[105,421,1.06],[142,495,.96],[206,396,.73],[268,468,1.32],[368,494,1.3],[70,485,1.05],[202,227,.66],[29,274,.98]])}
  <g fill="#fffbd0">${Array.from({length:36},(_,i)=>`<circle class="glint" r="${i%3*.55+1}" cx="${(83*i+19)%420}" cy="${(173*i+131)%509}" style="animation-delay:-${i*.63}s"/>`).join('')}</g>
  </svg>`
}

export function marker(level) {
  const [x,y]=points[(level-1)%6]
  return `left:${x/420*100}%;top:${y/510*100}%`
}
export function trailNodes(chapter,stats) {
  return points.map((_,i)=>{
    const n=chapter*6+i+1, done=passed(stats,n)
    const label=n+'. '+lesson(n).title+' · '+earned(stats,n)+'/'+quota(n)
    return `<button class="stop${done?' passed':''}" data-stop="${n}" style="${marker(n)}" aria-label="${label}">
      <span>${n}</span>${done?'<i>'+icon('check')+'</i>':''}</button>`
  }).join('')+`<div class="traveler" aria-hidden="true">${piece('wn')}</div>`
}
