// Original Staunton silhouettes, constructed on a 64-unit square.
// A single outline weight keeps small screens legible on either square color.
const foot = 'M15 49 Q10 51 9 57 Q9 59 12 59 H52 Q55 59 55 57 Q54 51 49 49 Z'
const collar = 'M17 49 Q14 46 18 44 H46 Q50 46 47 49 Z'
const trunk = 'M23 27 Q24 39 17 45 H47 Q40 39 41 27 Z'
const pieces = {
  p: [
    ['M25 29 A10.8 10.8 0 1 1 39 29 Q45 30 43 35 L40 36 Q40 44 47 50 H17 Q24 44 24 36 L21 35 Q19 30 25 29Z',
      'M18 49 Q13 50 12 56 Q12 58 15 58 H49 Q52 58 52 56 Q51 50 46 49 Z'],
    'M22 35 H42 M18 49 H46',
    'M38 18 Q43 26 32 28 Q37 25 38 18 M35 37 H38 Q38 43 43 47 H32 Z M17 54 H48 L49 56 H14 Z'],
  r: [
    ['M12 9 H21 V16 H27 V9 H37 V16 H43 V9 H52 V22 L46 28 L47 45 L51 50 H13 L17 45 L18 28 L12 22 Z',foot],
    'M16 22 H48 M19 28 H45 M18 44 H46 M15 50 H49',
    'M39 30 H44 L45 42 H37 Z M15 55 H51 L52 57 H12 Z'],
  n: [
    ['M17 48 Q18 41 27 35 Q35 30 35 23 Q31 29 24 30 L18 36 Q16 39 12 37 L7 33 Q6 31 8 28 L19 15 L19 6 L26 11 L34 5 L34 12 Q43 12 48 21 Q54 32 49 48 Z',foot],
    'M34 12 Q51 18 42 44 M16 49 H49 M20 20 L23 19 M12 31 L13 30',
    'M23 44 Q30 38 36 32 Q35 38 31 44 Z M45 21 Q54 34 47 46 H44 Q49 30 45 21 M13 56 Q16 53 24 55 H50 L52 57 H12 Z'],
  b: [
    [trunk,'M31 10 Q12 24 20 33 Q24 36 32 36 Q40 36 44 33 Q52 24 33 10 Z',
      'M27.8 9 A4.2 4.2 0 1 0 36.2 9 A4.2 4.2 0 1 0 27.8 9Z',collar,foot],
    'M24 18 L33 28 M23 32 H41 M19 45 H45 M15 50 H49',
    'M42 25 Q44 30 36 30 L38 21 Z M35 38 H39 L42 43 H34 Z M15 55 H51 L52 57 H12 Z'],
  q: [
    ['M10 19 L24 31 L20 13 L30 28 L32 9 L34 28 L44 13 L40 31 L54 19 L46 39 Q44 43 47 46 L49 50 H15 L17 46 Q20 42 18 39 Z',
      ...[[9,18],[19,12],[32,8],[45,12],[55,18]].map(([x,y]) => 'M'+(x-3.5)+' '+y+'a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z'),foot],
    'M18 39 Q32 35 46 39 M19 44 Q32 41 45 44 M16 50 H48',
    'M40 34 L49 26 L45 36 Z M16 55 H51 L52 57 H12 Z'],
  k: [
    ['M30 7 V4 H34 V8 H39 V12 H34 V19 H30 V12 H25 V8 H30 Z',
     'M17 39 C-2 23 16 13 27 24 Q26 17 32 16 Q38 17 37 24 C48 13 66 23 47 39 Q44 43 48 50 H16 Q20 43 17 39Z',foot],
    'M27 24 Q32 30 32 35 Q32 30 37 24 M17 39 Q32 34 47 39 M18 45 Q32 40 46 45 M16 50 H48',
    'M40 34 Q48 30 48 23 Q56 26 46 35 Z M16 55 H51 L52 57 H12 Z']
}

export function symbols() {
  let defs = ''
  for (const side of ['w','b']) {
    const white = side === 'w'
    const ink = '#182320'
    const detail = white ? ink : '#e5ece5'
    const colors = white ? ['#fffefa','#f7f5eb'] : ['#39433e','#17221f']
    defs += `<linearGradient id="fill-${side}" x2=".28" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>`
    for (const [type,[paths,inside,shadow]] of Object.entries(pieces)) {
      defs += `<symbol id="${side+type}" viewBox="0 0 64 64">
        <g stroke-linecap="round" stroke-linejoin="round" stroke-width="2.35" stroke="${ink}" fill="url(#fill-${side})">
          ${paths.map(d=>`<path d="${d}"/>`).join('')}
          <path stroke="none" fill="${white ? '#7d8b8b' : '#030706'}" opacity=".27" d="${shadow}"/>
          <path fill="none" stroke="${detail}" stroke-width="${type==='n'?2.4:1.75}" d="${inside}"/>
        </g></symbol>`
    }
  }
  document.querySelector('#symbols').innerHTML = defs
}

export function piece(code) {
  return `<svg class="piece" aria-hidden="true" viewBox="0 0 64 64"><use href="#${code}"/></svg>`
}
