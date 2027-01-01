import { piece } from './pieces.js'
import { squareLabel } from './chess-text.js'
import { soundOnLanding } from './sound.js'

const files = 'abcdefgh'
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export function board(el, play) {
  let cells = {}, chess, side, enabled, selected, drag
  const square = (x,y) => files[side==='w'?x:7-x]+(side==='w'?8-y:y+1)
  function setup(game, orientation, last) {
    unselect()
    chess = game
    side = orientation
    enabled = false
    el.classList.remove('interactive')
    el.replaceChildren()
    cells = {}
    for (let y=0;y<8;y++) for(let x=0;x<8;x++) {
      const key = square(x,y), cell = document.createElement('button')
      cell.type = 'button'
      cell.className = 'square '+((x+y)%2 ? 'dark' : 'light')
      cell.dataset.square = key
      if (x===0) cell.dataset.rank = key[1]
      if (y===7) cell.dataset.file = key[0]
      cell.tabIndex = x===4 && y===6 ? 0 : -1
      cells[key] = cell
      el.append(cell)
    }
    draw(last)
  }
  function draw(last) {
    el.querySelector('.guide')?.remove()
    el.querySelector('.analysis')?.remove()
    for (const [key,cell] of Object.entries(cells)) {
      const p = chess.get(key)
      cell.classList.toggle('last', last?.from===key || last?.to===key)
      cell.classList.remove('hinted','target','wrong')
      const code = p ? p.color+p.type : ''
      if (cell.dataset.piece !== code) {
        cell.dataset.piece = code
        cell.innerHTML = code ? piece(code) : ''
      }
      cell.setAttribute('aria-label',squareLabel(key,p))
    }
  }
  function relabel() {
    for (const [key,cell] of Object.entries(cells)) cell.setAttribute('aria-label',squareLabel(key,chess.get(key)))
  }
  function animate(from,to,back=false,dragged=false) {
    if (reduced.matches) return
    const node = cells[back?from:to].firstElementChild
    const a = cells[from].getBoundingClientRect(), b = cells[to].getBoundingClientRect()
    const offset = 'translate('+(a.left-b.left)*(back?-1:1)+'px,'+(a.top-b.top)*(back?-1:1)+'px)'
    const start = { transform:'translate(0,0)',zIndex:5 }
    const end = { transform:offset,zIndex:5 }
    const bounce = dragged ? [end,end,start] : [start,end,end,start]
    return node?.animate(back ? bounce : [end,start],
      {duration:back?490:205,easing:'ease-in-out'})
  }
  function move(m,dragged=false) {
    unselect()
    draw(m)
    const motion = !dragged && animate(m.from,m.to)
    if (m.san.startsWith('O-O')) {
      const rank = m.to[1]
      animate((m.to[0]==='g'?'h':'a')+rank,(m.to[0]==='g'?'f':'d')+rank)
    }
    soundOnLanding(m,cells[m.to],motion)
  }
  function reject(from,to,dragged) {
    unselect()
    cells[to].classList.add('wrong')
    animate(from,to,true,dragged)
    const cell = cells[to]
    setTimeout(()=>cell.classList.remove('wrong'),590)
  }
  function position(sq) {
    const i = Object.keys(cells).indexOf(sq)
    return [(i%8)*10+5,Math.floor(i/8)*10+5]
  }
  // Keep the centers of the target squares clear so the player can see
  // the attacked pieces, even when two arrows meet at the same square.
  function trace(lines) {
    el.querySelector('.analysis')?.remove()
    if (!lines.length) return
    const paths=lines.map(({from,to,kind})=>{
      const [x,y]=position(from), [u,v]=position(to)
      const dx=u-x,dy=v-y
      const knight=kind==='move' && Math.abs(dx*dy)===200
      const a=knight && Math.abs(dx)===20?u:x, b=knight && Math.abs(dy)===20?v:y
      const angle=Math.atan2(v-b,u-a)*180/Math.PI
      const length=Math.hypot(u-a,v-b)
      return `<g class="${kind}">
        ${knight?`<path d="M${x} ${y}L${a} ${b}"/>`:''}
        <g transform="translate(${a} ${b}) rotate(${angle})">
          <path d="M${knight?0:3.3} 0H${length-3.6}"/>
          <path d="M${length-5.2} -1.6l1.6 1.6-1.6 1.6"/>
        </g>
        ${kind==='move'?'':`<circle cx="${u}" cy="${v}" r="4.48"/>`}
      </g>`
    }).join('')
    el.insertAdjacentHTML('beforeend',`<svg class="analysis" viewBox="0 0 80 80" aria-hidden="true">${paths}</svg>`)
  }
  function hint(m) {
    el.querySelector('.guide')?.remove()
    cells[m.from].classList.add('hinted')
    if (!m.to) return
    cells[m.to].classList.add('target')
    const [x,y] = position(m.from), [endX,endY] = position(m.to)
    const length = Math.hypot(endX-x,endY-y)
    const angle = Math.atan2(endY-y,endX-x)*180/Math.PI
    el.insertAdjacentHTML('beforeend', `<svg class="guide" aria-hidden="true" viewBox="0 0 80 80">
      <path transform="translate(${x} ${y}) rotate(${angle})" d="M3 0H${length-1}m-2 -2 2 2-2 2"/>
    </svg>`)
  }
  function unselect() {
    cancelDrag()
    if (selected) cells[selected].removeAttribute('aria-pressed')
    selected = null
    for (const c of Object.values(cells)) c.classList.remove('selected','legal','capture')
  }
  function select(key) {
    unselect()
    selected = key
    cells[key].setAttribute('aria-pressed','true')
    cells[key].classList.add('selected')
    for (const m of chess.moves({square:key,verbose:true})) {
      cells[m.to].classList.add(m.captured?'capture':'legal')
    }
  }
  function choose(key) {
    if (!enabled) return
    if (chess.get(key)?.color===side) return key===selected ? unselect() : select(key)
    if (selected) {
      const from = selected
      unselect()
      play(from,key,false)
    }
  }
  function cancelDrag() {
    if (!drag) return
    drag.node.removeAttribute('style')
    drag.hover?.classList.remove('hover')
    drag = null
  }
  el.onpointerdown = e => {
    if (!enabled || !e.isPrimary || e.button!==0) return
    const cell = e.target.closest('.square')
    if (!cell) return
    e.preventDefault()
    const key = cell.dataset.square
    if (chess.get(key)?.color!==side) return choose(key)
    const again = key===selected
    select(key)
    el.setPointerCapture(e.pointerId)
    drag = {key,node:cell.firstElementChild,again,x:e.clientX,y:e.clientY,id:e.pointerId}
  }
  el.onpointermove = e => {
    if (!drag || drag.id!==e.pointerId) return
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y
    if (!drag.active && Math.hypot(dx,dy)<5) return
    drag.active = true
    const hover = document.elementFromPoint(e.clientX,e.clientY)?.closest('.square')
    if (hover!==drag.hover) {
      drag.hover?.classList.remove('hover')
      hover?.classList.add('hover')
      drag.hover = hover
    }
    drag.node.style.cssText = `z-index:9;transform:translate(${dx}px,${dy}px) scale(1.13);cursor:grabbing`
  }
  el.onpointerup = e => {
    if (!drag || drag.id!==e.pointerId) return
    const {key,active,again} = drag
    cancelDrag()
    if (!active) { if (again) unselect(); return }
    const target = document.elementFromPoint(e.clientX,e.clientY)?.closest('.square')?.dataset.square
    unselect()
    if (target && key!==target && chess.get(target)?.color!==side) play(key,target,true)
  }
  el.onlostpointercapture = el.onpointercancel = cancelDrag
  el.onclick = e => {
    if (e.detail===0 && e.target.dataset.square) choose(e.target.dataset.square)
  }
  el.onkeydown = e => {
    if (e.key==='Escape') unselect()
    const d = {ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key]
    if (!d) return
    e.preventDefault()
    const next = Object.values(cells)[Object.values(cells).indexOf(e.target)+d]
    if (next) {e.target.tabIndex=-1;next.tabIndex=0;next.focus()}
  }
  return {setup,move,reject,hint,trace,relabel,enable(value){enabled=value;el.classList.toggle('interactive',value)}}
}
