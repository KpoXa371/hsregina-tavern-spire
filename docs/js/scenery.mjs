import {compact,sceneryRatio} from './display-budget.mjs'

// Внешний SVG не наследует палитру сцены. Задаём цвета и размер до загрузки в Image.
function loadScene(svg,room,width,height){
 const style=getComputedStyle(room)
 const source=svg.replace('width="100%" height="100%"',`width="${width}" height="${height}"`)
  .replace(/var\((--\w+),([^)]+)\)/g,(_,name,base)=>style.getPropertyValue(name).trim()||base)
 return new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=reject
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source)
 })
}
export function mountScenery(){
 const svg=tavern()
 const room=document.getElementById('room')
 const walls=document.getElementById('walls')
 const stage=document.getElementById('stage')
 const root=document.documentElement
 let current='',pending
 async function sync(){
  if(!compact.matches){
   if(walls.firstElementChild)return
   pending=null;current=''
   room.innerHTML=svg
   walls.innerHTML=svg.replaceAll('id="','id="wide-').replaceAll('url(#','url(#wide-').replaceAll('href="#','href="#wide-')
   return
  }
  if(walls.firstElementChild){walls.replaceChildren();room.replaceChildren()}
  const w=room.clientWidth,h=room.clientHeight,scale=sceneryRatio()
  if(!w||!h)return
  const key=[stage.dataset.climate||'0',root.dataset.biome,w,h,scale].join(':')
  // Храним только видимый холст. До замены не убираем его со сцены.
  if(current===key){pending=null;return}
  if(pending?.key===key)return
  const job=pending={key}
  const width=Math.round(w*scale),height=Math.round(h*scale)
  try{
   const image=await loadScene(svg,room,width,height)
   if(pending!==job)return
   const canvas=document.createElement('canvas')
   canvas.className='scenery-baked'
   canvas.width=width;canvas.height=height
   canvas.getContext('2d').drawImage(image,0,0)
   room.replaceChildren(canvas)
   current=key
  }catch{
   // Если WebView не поддерживает растеризацию SVG, оставляем градиент сцены.
   if(pending!==job)return
   room.replaceChildren();current=''
  }
  pending=null
 }
 const colors=new MutationObserver(changes=>{
  if(changes.some(c=>c.oldValue!==c.target.getAttribute(c.attributeName)))sync()
 })
 colors.observe(stage,{attributeFilter:['data-climate'],attributeOldValue:true})
 colors.observe(root,{attributeFilter:['data-biome'],attributeOldValue:true})
 if(typeof ResizeObserver==='function')new ResizeObserver(sync).observe(room)
 window.addEventListener('resize',sync)
 document.addEventListener('spire-power',sync)
 compact.addEventListener('change',sync)
 // Первый экран задаёт биом в конце текущей задачи. Не запекаем промежуточную палитру.
 queueMicrotask(sync)
}

export function tavern(){
 function copies(n,f){return Array.from({length:n},(_,i)=>f(i)).join('')}
 let seed=5
 function rnd(){return (seed=(seed*16807)%2147483647)/2147483647}
 const lamps=(x,y,n=1)=>`<g transform="translate(${x} ${y})scale(${n})">
 <path d="M0 -480V-37" stroke="#1d1025" stroke-width="6" stroke-dasharray="9 3"/>
 <ellipse rx="138" ry="157" fill="url(#fire)"/>
 <path d="M-19-19 0-46 19-19 12 23 0 34-12 23Z" fill="#db853d" stroke="#201126" stroke-width="6"/>
 <path d="M-12-15 0-23 12-15 7 15 0 23-7 15Z" fill="#fff394"/>
 <path d="M0-24V26M-20-20 0-26 20-20M-14 17 0 24 14 17" stroke="#81352a" fill="none" stroke-width="3"/>
 <circle r="53" fill="url(#fire)"/></g>`
 const side=`<path fill="#130f22" d="M0 690V0H490Q90 164 160 690Z"/>
 <path d="M-39 860 42 308 372 0M79 788 143 327Q165 190 420-10" fill="none" stroke="#4d2840" stroke-width="35"/>
 <path d="M-23 860 58 308 389 0M93 788 157 327Q179 190 437-10" fill="none" stroke="#8b4946" stroke-width="4"/>
 <path d="M0 493H169V658H0" fill="#26142b"/>
 ${copies(3,k=>`<g transform="translate(0 ${410+k*76})">
 <path d="M0 0H182L167 14H0Z" fill="#613447" stroke="#170e21" stroke-width="5"/>
 <path d="M0 0H180" stroke="#b36148" stroke-width="3"/>
 ${copies(8,i=>`<g transform="translate(${i*21+8} -3)scale(${.68+rnd()*.41})">
 <path d="M-4-48H4V-32Q11-26 9-18L8 0H-8L-10-19Q-10-28-4-32Z" fill="${['#613655','#264352','#344264','#7a3a43'][i%4]}" stroke="#1c1329" stroke-width="3"/>
 <path d="M-4-44H4M-5-23V-11" stroke="#d88d58" stroke-width="2"/></g>`)}</g>`)}
 <path fill="#231329" stroke="#0f0b1c" stroke-width="9" d="M-20 620 228 578 245 661-20 750Z"/>
 <path d="M0 640 240 589M0 655 242 604" stroke="#643046" stroke-width="8"/>
 ${copies(5,i=>`<g transform="translate(${25+i*32} ${632-i*6})"><path d="M-4 0V-${18+i*4}H4V0Z" fill="#ffb663"/><path d="M0-${22+i*4}q-6-4 1-13q5 11-1 13" fill="#fffca3"/><circle cy="-${25+i*4}" r="43" fill="url(#fire)"/></g>`)}
 ${lamps(100,270,1.3)}${lamps(172,370,.8)}`
 const trees=copies(18,i=>{let x=160+i*40,y=535-rnd()*76,n=1+rnd()*3;return`<path transform="translate(${x} ${y})scale(${n})" fill="#211935" d="M0-65-9-39-5-41-15-21-9-23-21 0H21L9-23 15-21 5-41 9-39Z"/>`})
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid slice">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#161330"/><stop offset=".35" style="stop-color:var(--sky,#4d447c)"/><stop offset=".53" style="stop-color:var(--sunset,#ed906e)"/><stop offset=".64" stop-color="#482846"/><stop offset="1" stop-color="#100e20"/></linearGradient>
 <radialGradient id="fire"><stop stop-color="#fff5a4" stop-opacity=".85"/><stop offset=".25" style="stop-color:var(--lamp,#ff973c)" stop-opacity=".42"/><stop offset="1" stop-color="#ff5d21" stop-opacity="0"/></radialGradient>
 <radialGradient id="haze"><stop stop-color="#f8d185" stop-opacity=".57"/><stop offset="1" stop-color="#c083bb" stop-opacity="0"/></radialGradient>
 <linearGradient id="arch" x2="1" y2=".5"><stop stop-color="#181422"/><stop offset=".7" stop-color="#3b1e33"/><stop offset="1" style="stop-color:var(--arch,#68394a)"/></linearGradient>
 <g id="wall">${side}</g>
 <g id="col">
 <path d="M265 562V235Q265 129 500 22V-40H145L135 566Z" fill="#180e20"/>
 <path d="M325 566V274Q325 153 500 66" fill="none" stroke="#160e22" stroke-width="86"/>
 <path d="M320 563V272Q320 142 500 57" fill="none" stroke="url(#arch)" stroke-width="62"/>
 <path d="M349 573V271Q349 162 500 84" stroke="#95524b" stroke-width="5" fill="none"/>
 <path d="M300 573V271Q300 138 500 36" stroke="#7d4352" stroke-width="6" fill="none"/>
 <path d="M274 244H366L344 272H281ZM275 523H359L387 596H253Z" fill="#47243d" stroke="#190f23" stroke-width="7"/>
 <path d="M283 249H357M281 528H355" stroke="#cb8250" stroke-width="3"/>
 <path d="M382 465V298Q381 218 500 128" stroke="#efaf7566" stroke-width="4" fill="none"/>
 ${lamps(323,306,.97)}${lamps(246,397,.64)}
 </g></defs>
 <rect width="1000" height="900" fill="url(#sky)"/>
 <circle cx="500" cy="320" r="205" fill="url(#haze)"/>
 <circle cx="500" cy="308" r="118" fill="none" stroke="#fdd892" opacity=".39" stroke-width="2"/>
 <circle cx="500" cy="308" r="108" fill="none" stroke="#ffefb6" opacity=".48" stroke-dasharray="2 12" stroke-width="4"/>
 ${copies(122,()=>`<circle cx="${280+rnd()*440}" cy="${72+rnd()*400}" r="${.5+rnd()*1.4}" fill="#ffeac1" opacity="${rnd()}"/>`)}
 <path d="M103 481 307 354 387 414 428 366 536 444 590 381 621 400 672 363 890 524V595H103Z" fill="#48305a"/>
 <path d="M190 523 333 405 422 473 506 423 561 455 655 412 763 505V618H190Z" fill="#382448"/>
 ${trees}
 <path d="M0 500H1000V900H0Z" fill="#20162c"/>
 <g stroke="#402339" stroke-width="5">${copies(12,i=>`<path d="M${i*91} 510L${(i-5)*800+100} 897"/>`)}${copies(7,i=>`<path d="M0 ${510+i*i*10}h1000"/>`)}</g>
 <use href="#col"/><use href="#col" transform="translate(1000 0)scale(-1 1)"/>
 <use href="#wall"/><use href="#wall" transform="translate(1000 0)scale(-1 1)"/>
 <ellipse cx="500" cy="505" rx="162" ry="24" fill="url(#haze)"/>
 </svg>`
 return svg
}
