const paths = {
  puzzle:'M4 4h6a2.5 2.5 0 1 1 5 0h5v6a2.5 2.5 0 1 0 0 5v5h-6a2.5 2.5 0 1 0-5 0H4v-6a2.5 2.5 0 1 1 0-5Z',
  back:'M20 12H4m7 7-7-7 7-7',
  left:'M15 5l-7 7 7 7',
  right:'M9 5l7 7-7 7',
  list:'M9 6h12M9 12h12M9 18h12M3 6h.5M3 12h.5M3 18h.5',
  play:'M6 4v16l13-8Z',
  pause:'M8 5v14m8-14v14',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  fire:'M12 2c1 6-5 6-4 12-2-1-2-4-2-4C0 20 12 26 18 19c4-5 1-12-6-17Zm0 19c-3-1-3-5 0-7 3 2 3 6 0 7Z',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  board:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2z M9 3v18m6-18v18M3 9h18M3 15h18',
  grid:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  chart:'M5 20V10m7 10V4m7 16v-7',
  down:'M6 9l6 6 6-6',
  bot:'M12 3v4m-2-4h4M7 7h10q4 0 4 4v5q0 4-4 4H7q-4 0-4-4v-5q0-4 4-4Z M9 12v3m6-3v3',
  info:'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20z M12 11v5m0-9v.4',
  compass:'M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20z M16 8l-2.5 5.5L8 16l2.5-5.5z',
  book:'M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14',
  bulb:'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9z M10 21h4',
  skip:'M5 5v14l11-7z M19 5v14',
  x:'M6 6l12 12M6 18 18 6',
  check:'M4 13l5 5L20 6',
  repeat:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.1',
  star:'m12 2 3.2 6.3 6.8 1-5 5 1.2 6.7-6.2-3.1L5.8 21 7 14.3l-5-5 6.8-1z'
}
export const icon = key => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${key==='chart'?3:1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
export function icons() {
  document.querySelectorAll('[data-icon]').forEach(n => n.outerHTML=icon(n.dataset.icon))
}
