import {moscowDay} from './records.mjs'

export function isWinterHoliday(dateStr=moscowDay()){
 return /^\d{4}-(12|01)-\d{2}$/.test(dateStr)
}

export function mountGarlands(stage){
 const current=stage.querySelector('.garlands')
 if(!isWinterHoliday()){current?.remove();return}
 if(current)return
 const colors=['#ffc244','#ff4964','#29e8a4','#82dfff']
 const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
 const strand=parity=>repeat(7,i=>{
  const k=2*i+parity
  return `<use href="#winter-bulb" x="8" y="${26+64*k}" fill="${colors[k%4]}"/>`
 })
 stage.insertAdjacentHTML('beforeend',`<svg class="garlands" aria-hidden="true" viewBox="0 0 400 880" preserveAspectRatio="none">
  <defs>
   <g id="winter-sprig">
    <path d="M1 0Q15 16 6 35T1 64" stroke="#382733" fill="none" stroke-width="3"/>
    <path d="M1 0Q15 16 6 35T1 64" stroke="#c28e49" fill="none"/>
    <path d="M0 5 7 11 4 3 12 16 9 15 14 22 3 16 5 20 0 17ZM0 28 3 39 8 34 6 43 15 39 8 49 12 48 0 58Z" fill="#165143"/>
    <path d="M0 7 7 13 3 6 13 19M0 54 11 43M4 50 6 38M1 48 0 36" stroke="#62bb85" fill="none" stroke-width="1.25"/>
    <path d="M6 17H10V22H6ZM9 56l1-3 1 3 3 1-3 1-1 3-1-3-3-1Z" fill="#f3bf67"/>
    <circle cx="4" cy="40" r="2" fill="#e24f55"/>
   </g>
   <g id="winter-bulb">
    <circle r="8" opacity=".16"/><circle r="5.6" opacity=".3"/>
    <path d="M-2-5H2Q7 1 0 6Q-7 1-2-5Z" stroke="#ffe8b4" stroke-width=".7"/>
    <path d="M-1-3Q-3 0 0 2Q2 0 1-3Z" fill="#fffad5"/>
   </g>
   <g id="winter-wire">${repeat(14,i=>`<use href="#winter-sprig" y="${64*i}"/>`)}</g>
   <g id="winter-even">${strand(0)}</g><g id="winter-odd">${strand(1)}</g>
  </defs>
  <use href="#winter-wire"/><use href="#winter-wire" transform="translate(400 0) scale(-1 1)"/>
  <g class="winter-lights"><use href="#winter-even"/><use href="#winter-odd" transform="translate(400 0) scale(-1 1)"/></g>
  <g class="winter-lights"><use href="#winter-odd"/><use href="#winter-even" transform="translate(400 0) scale(-1 1)"/></g>
 </svg>`)
}
