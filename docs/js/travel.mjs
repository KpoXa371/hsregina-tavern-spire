import {icon,cardArt,potionArt,relicArt} from './art.mjs'
import {eventTargets,CARDS} from './engine.mjs'
import {once} from './flight.mjs'

const $=q=>document.querySelector(q)
const enabled=()=>!document.hidden&&typeof Element.prototype.animate==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const ease='cubic-bezier(.15,.55,.31,1)'
const hammer='<svg viewBox="0 0 125 135" xmlns="http://www.w3.org/2000/svg"><g stroke="#281332" stroke-width="4" stroke-linejoin="round"><path fill="#9d4e39" d="M37 46 84 130 102 121 51 39Z"/><path fill="#ffd451" d="M73 109 88 100 102 121 85 130Z M24 26 38 16 66 64 49 73Z"/><path fill="#acc6ef" d="M6 48 73 9 89 13 106 40 101 54 34 94 18 89 2 62Z"/><path fill="#6c5087" d="M25 51 42 79 34 94 18 89 2 62 6 48Z"/><path fill="#ffb950" d="M34 32 59 17 87 63 61 78Z"/><path fill="#fff292" d="M60 29 73 41 65 61 50 47Z"/></g><path stroke="#fff9d1" stroke-width="4" d="M12 49 31 39 M70 20 85 15 91 24"/></svg>'
function layer(){
 const element=document.createElement('div')
 element.className='way-fx'
 element.setAttribute('aria-hidden','true')
 $('#stage').append(element)
 const {x,y,width,height}=element.getBoundingClientRect()
 function point(node){
  const rect=node?.getBoundingClientRect()
  if(!rect?.width||!rect.height)return {x:width/2,y:height*.46}
  return {x:clamp(rect.left-x+rect.width/2,18,width-18),y:clamp(rect.top-y+rect.height/2,18,height-18)}
 }
 function put(cls,pos,size,content=''){
  const obj=document.createElement('span')
  obj.className='way-'+cls
  obj.style.left=pos.x-size/2+'px';obj.style.top=pos.y-size/2+'px'
  obj.innerHTML=content
  element.append(obj)
  return obj
 }
 return {element,put,point,width,height}
}
function move(el,frames,duration,delay=0,easing=ease){
 return el.animate(frames,{duration,delay,easing,fill:'both'})
}
function ring(l,pos,delay=0){
 move(l.put('ring',pos,44),[{opacity:1,transform:'scale(.42)'},{opacity:0,transform:'scale(1.61)'}],387,delay)
}
function burst(l,pos,kind,delay=0){
 const heal=kind==='heal'
 for(let i=0;i<(heal?7:20);i++){
  const angle=2.39996*i
  const side=Math.sin(angle)
  const dist=52+(i%7)*12
  const x=side*dist
  const y=heal?-dist-40:Math.cos(angle)*dist
  const obj=l.put(kind,{x:pos.x+(heal?side*54:0),y:pos.y},kind==='heal'?18:17)
  if(kind==='flake')obj.style.backgroundColor=['#fff5cd','#ff695d','#bf85ff'][i%3]
  move(obj,[{opacity:0,transform:'scale(.1)'},{offset:.24,opacity:1},
   {offset:.56,opacity:.91,transform:'translate('+x*.75+'px,'+y*.75+'px) rotate('+(heal?0:x*1.52)+'deg) scale('+(i%2?.58:1)+')'},
   {opacity:0,transform:'translate('+x+'px,'+y+'px) scale(.1)'}],heal?450:393,delay+i*(heal?7:2))
 }
}
function flash(l,pos,delay){
 move(l.put('flare',pos,246),[{opacity:0,transform:'scale(.1)'},{offset:.19,opacity:1,transform:'scale(1.1)'},{opacity:0,transform:'scale(1.4)'}],341,delay)
 ring(l,pos,delay)
}
function trail(l,s,action){
 const button=$('[data-a="node:'+action.id+'"]')||$('[data-a="nodeInfo:'+action.id+'"]')
 const edge=$('.roads [data-path-to="'+action.id+'"][data-path-from="'+s.path.at(-1)+'"]')
 const pos=l.point(button),delay=edge?196:0
 if(edge){
  const trace=edge.cloneNode(false),length=edge.getTotalLength()
  trace.setAttribute('class','way-glow')
  trace.removeAttribute('data-path-from');trace.removeAttribute('data-path-to')
  trace.style.strokeDasharray=length+' '+length
  edge.parentNode.append(trace)
  move(trace,[{strokeDashoffset:length},{strokeDashoffset:0}],235,0,'ease-in-out')
  setTimeout(()=>trace.remove(),445)
 }
 ring(l,pos,delay)
 move(l.put('flare',pos,246),[{opacity:0,transform:'scale(.05)'},{opacity:.69,transform:'scale(.5)'},{opacity:0,transform:'scale(.64)'}],188,Math.max(0,delay-48))
 return 176+delay*.76
}
function eraseCard(l,s,action){
 const node=$('#overlay .card.full')
 const box=node?.getBoundingClientRect()
 const index=action.targets?.[0]??action.index
 const card=s.deck[index]
 if(!card)return 0
 const width=Math.min(box?.width||202,l.width*.75),height=box?.height||264
 const pos=node?l.point(node):{x:l.width*.5,y:l.height*.48}
 pos.y=clamp(pos.y,141,l.height-145)
 const body=node?.outerHTML||'<div class="card full"><div class="illustration">'+cardArt(card.id)+'</div><div class="card-title">'+CARDS[card.id].name+'</div></div>'
 const piece=()=>{
  const part=l.put('item',pos,width,body)
  Object.assign(part.style,{top:pos.y-height/2+'px',width:width+'px',height:height+'px'})
  return part
 }
 if(node)node.style.visibility='hidden'
 const split='54% 0,43% 29%,56% 37%,41% 61%,52% 66%,39% 100%'
 const halves=[]
 for(const side of [-1,1]){
  const half=piece()
  half.classList.add('torn-card')
  half.style.clipPath='polygon('+(side===1?'100%':'0')+' 0,'+split+','+(side===1?'100%':'0')+' 100%)'
  halves.push(new Promise(resolve=>once(half,[{opacity:1,transform:'none'},
   {offset:.39,opacity:.95,transform:'translateX('+side*15+'px) rotate('+side*4+'deg)'},
   {opacity:0,transform:'translate('+side*79+'px,57px) rotate('+side*28+'deg) scale(.55)'}],491,0,resolve)))
 }
 burst(l,pos,'flake',51)
 return Promise.all(halves)
}
// Наковальня остаётся под картой при любом размере экрана.
const anvil=`<svg viewBox="0 0 360 112" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="forge-steel" x2="0" y2="1"><stop stop-color="#aa79a2"/><stop offset=".25" stop-color="#594368"/><stop offset=".72" stop-color="#231c3d"/><stop offset="1" stop-color="#352546"/></linearGradient>
  <linearGradient id="forge-rim"><stop stop-color="#ff8341"/><stop offset=".5" stop-color="#fff5a6"/><stop offset="1" stop-color="#ff8744"/></linearGradient>
 </defs>
 <ellipse cx="180" cy="99" rx="131" ry="10" fill="#08051b" opacity=".8"/>
 <g stroke="#1b102a" stroke-width="4" stroke-linejoin="round">
  <path d="M92 27 H270 C231 39 223 73 253 77 L277 84 281 99H79L83 84 106 77Q147 66 92 27" fill="url(#forge-steel)"/>
  <path d="M7 16 70 13 83 4H333L348 18 337 37 276 39 251 54H113L89 40Q34 43 7 16Z" fill="url(#forge-steel)"/>
  <path d="M8 16 70 13 84 4H333L348 18 86 21Z" fill="url(#forge-rim)"/>
  <path d="M73 15 84 35 108 44H252L277 31 282 18" fill="#312241"/>
  <path d="M116 46H244L221 77H139Z" fill="#27172b"/>
  <path d="M84 83H275L280 99H79Z" fill="#36294b"/>
  <path d="M106 36 154 42 180 72 206 42 254 36 214 55 180 88 146 55Z" fill="#cc7038"/>
  <path d="M180 20 206 47 180 77 154 47Z" fill="url(#forge-rim)"/>
  <path d="m180 28 5 13 12 6-12 5-5 15-6-15-12-5 12-6Z" fill="#fff1a7" stroke="#993b29" stroke-width="2"/>
 </g>
 <path fill="none" stroke="url(#forge-rim)" stroke-width="3" d="M10 15H345 M84 85H276 M105 32H255 M94 92H113 M247 92H266"/>
</svg>`
const forgeDial=`<svg viewBox="-200 -200 400 400" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor">
 <circle r="193"/><circle r="185" stroke-dasharray="2 7" stroke-width="4"/><circle r="174" stroke-width="1.5"/><circle r="157"/>
 ${Array.from({length:16},(_,i)=>'<path transform="rotate('+i*22.5+')" d="M-31 -154 0 -171 31 -154M-6 -162 0 -179 6 -162 0 -142Z"/>').join('')}
</svg>`
// Позиция бойка задаётся относительно центра карты. Рисунок, звук и
// вибрация используют одну шкалу, в том числе в коротком спокойном режиме.
const blows=[
 {at:215,calm:0,side:1,x:24,y:-58,cue:'right'},
 {at:525,calm:170,side:-1,x:-24,y:-38,cue:'left'},
 {at:855,calm:340,side:0,x:0,y:-48,cue:'center'}
]
const finalAt=blows.at(-1).at,revealAt=1240,sparksEnd=1980

const progress=(t,start,length)=>clamp((t-start)/length,0,1)
let skipForge=null
export function rushForge(){
 if(!skipForge)return false
 skipForge()
 return true
}

// Горящая кромка движется по настоящей карте. Искры летят с неё, затем
// сходятся на новой рамке. Случайные числа забега здесь не используются.
function forgeFire(canvas,w,h,eco,scaleCard){
 const scale=eco?1:Math.min(devicePixelRatio||1,1.5)
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 const ctx=canvas.getContext('2d')
 if(!ctx)return null
 ctx.scale(scale,scale)
 const palette=['#ff7839','#ffc648','#fff9c1','#ffb64e','#ff9841']
 const rays=Array.from({length:eco?42:120},(_,i)=>{
  const a=i*2.39996,r=60+(i*79%171)
  return {x:Math.cos(a),y:Math.sin(a),r,color:palette[i%5]}
 })
 function spark(x,y,dx,dy,size,color,alpha){
  ctx.globalAlpha=clamp(alpha,0,1)
  ctx.fillStyle=color
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-dx+size,y-dy-size)
  ctx.lineTo(x-dx*.65-size,y-dy+size);ctx.fill()
 }
 return (t,cx,cy,width,height,edge)=>{
  ctx.clearRect(0,0,w,h)
  ctx.globalCompositeOperation='lighter'
  if(edge){
   // Общая кромка для обрезки карты и жара. Короткие языки пламени
   // отделяются от неё по мере того, как рисунок прогорает.
   ctx.save()
   ctx.translate(cx-width/2,cy-height/2)
   ctx.lineJoin='round'
   ctx.beginPath()
   for(const [x,y] of edge)ctx.lineTo(x,y)
   for(const [line,color,alpha] of [[51,'#ff4210',.12],[24,'#ff5613',.28],[7,'#ff841f',.73],[2,'#fff79d',1]]){
    ctx.lineWidth=line;ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.stroke()
   }
   for(const [i,[x,y]] of edge.entries()){
    const flame=(1+Math.sin(i*17+t*.048))*.5
    const rise=6+flame*32
    spark(x,y-1,4,rise,2+flame*3,'#ff7b12',.42+flame*.31)
    spark(x,y-2,2,rise*.55,1.8,'#fff285',.78)
    spark(x+4,y-8-rise*1.3,1,6,1.2,'#ffd582',flame)
   }
   ctx.restore()
  }
  for(const [i,p] of rays.entries()){
   const {x,y,r,color}=p
   if(i%3===0){
    const lift=((i*43+t*.071)%h)
    spark((i*97)%w+x*14,h-lift,1,6,1.2,color,.68*Math.sin(lift/h*Math.PI))
   }
   for(const hit of blows){
    const first=hit.side!==0
    const impact=progress(t,hit.at+i%8,(first?194:280)+i%8*9)
    if(!impact||impact>=1||first&&i%2)continue
    // От боковых ударов искры летят поперёк карты. Третий разрывает оболочку по кругу.
    const vx=first?-hit.side*(.55+x*.53):x
    const vy=first?y*.69-.38:y
    const d=r*(1-(1-impact)**3),length=(first?22:30)*(1-impact*.86)
    spark(cx+hit.x*scaleCard+vx*d,cy+hit.y*scaleCard+vy*d+59*impact*impact,
     vx*length,vy*length,first?1.5:2.1,color,1-impact)
   }
   const u=(i*41%113)/113,spread=progress(t,finalAt+25+u*216,241+i%9*13)
   if(spread>0&&spread<1){
    const sx=cx+((i*37%101)/100-.5)*width+x*r*spread*.73
    const sy=cy+(u-.5)*height+(y*96-76)*spread+81*spread*spread
    const size=(i%5===1?10:4)*(1-spread)
    spark(sx,sy,(x-y)*size*2,(x+y)*size*2,size,color,1-spread*spread)
   }
   const join=progress(t,revealAt-206+i%51,188+i%16*6)
   if(join>0&&join<1){
    const d=1-join
    spark(cx+x*(width*.49+r*d),cy+y*(height*.49+r*d),-x*15,-y*15,1.7,color,Math.sin(join*Math.PI))
   }
   const glow=progress(t,revealAt+i%80,540+i%15*15)
   if(glow>0&&glow<1&&i%2===0){
    const d=1+glow*.63
    const sx=cx+x*width*.67*d,sy=cy+y*height*.66*d-32*glow
    spark(sx,sy,x*3,8,2,color,(1-glow)*.9)
   }
  }
 }
}

// При пропуске сначала показываем готовую карту. Повторный тап закрывает сцену.
export async function workbench(original,upgraded,sound,buzz){
 const {element,width,height}=layer()
 const calm=!enabled(),eco=document.documentElement.hasAttribute('data-power-saving')
 element.classList.add('forge-stage')
 element.removeAttribute('aria-hidden')
 element.setAttribute('role','dialog')
 element.setAttribute('aria-modal','true')
 element.setAttribute('aria-label','Ковка карты')
 element.innerHTML=`
  <div class="forge-work">
   <div class="forge-dial">${forgeDial}</div>
   <div class="forge-anvil">${anvil}</div>
   <div class="forge-raw">${original}</div>
   <div class="forge-result" aria-hidden="true">${upgraded}</div>
   <div class="forge-title" role="status">Ковка карты</div>
   ${calm?'':'<div class="way-hammer">'+hammer+'</div><div class="forge-flash"></div><div class="way-star"></div>'}
  </div>
  ${calm?'':'<canvas aria-hidden="true"></canvas>'}
  <div class="forge-actions">
   <small>Коснитесь экрана, чтобы пропустить</small>
   <button type="button" class="goldBtn forge-continue" hidden>Продолжить</button>
  </div>`
 const find=key=>element.querySelector('.'+key)
 const work=find('forge-work'),raw=find('forge-raw'),result=find('forge-result')
 const title=find('forge-title'),dial=find('forge-dial'),tool=find('way-hammer')
 const flash=find('forge-flash'),star=find('way-star')
 const actions=find('forge-actions'),proceed=find('forge-continue'),hint=element.querySelector('small')
 // Под картой оставляем место для наковальни и отдельную строку для действия.
 function fit(){
  const half=work.offsetHeight/2
  const size=Math.min(1,(actions.offsetTop-work.offsetTop-half)/(half+134))
  work.style.transform='scale('+size+')'
  return size
 }
 const size=fit()
 const box=work.getBoundingClientRect(),area=element.getBoundingClientRect()
 const cx=box.left+box.width/2-area.left,cy=box.top+box.height/2-area.top
 const canvas=element.querySelector('canvas')
 let fire=calm?null:forgeFire(canvas,width,height,eco,size)
 const reveal=calm?470:revealAt
 const end=calm?reveal+55:sparksEnd
 const sounds=[]
 let count=0,shown=false,frame=0,watcher,resize
 function cue(name,strength){
  const stop=sound('forge',name)
  if(typeof stop==='function')sounds.push(stop)
  buzz(strength)
 }
 function show(skipped=false){
  shown=true
  title.style.opacity=1
  title.textContent='Улучшено!'
  element.classList.add('forged')
  raw.setAttribute('aria-hidden','true')
  result.removeAttribute('aria-hidden')
  hint.hidden=true
  proceed.hidden=false
  proceed.focus({preventScroll:true})
  if(!skipped)cue('gold','success')
  // Системный жест «Назад» в браузерах с CloseWatcher. В Telegram его обрабатывает BackButton.
  if(typeof CloseWatcher==='function'&&!globalThis.Telegram?.WebApp?.initData){
   watcher=new CloseWatcher()
   watcher.onclose=rushForge
  }
 }
 function settle(){
  cancelAnimationFrame(frame)
  if(canvas){
   canvas.width=0
   canvas.remove()
  }
  fire=null
  raw.style.opacity=0
  result.style.opacity=1
  result.style.transform='none'
  fit()
  if(typeof ResizeObserver==='function'){
   resize=new ResizeObserver(fit)
   resize.observe(element)
   resize.observe(work)
  }
 }
 function draw(t){
  while(count<blows.length&&t>=(calm?blows[count].calm:blows[count].at)){
   const hit=blows[count++]
   element.dataset.hit=count
   // Не складываем пропущенные удары в один кадр при возврате из фона.
   if(t<(calm?hit.calm:hit.at)+145)cue(hit.cue,hit.side?'medium':'heavy')
  }
  if(!shown&&t>=reveal)show()
  if(calm){
   const blend=progress(t,reveal-55,110)
   raw.style.opacity=1-blend;result.style.opacity=blend
   return
  }
  // Убираем подпись до вертикального замаха. Его рукоять проходит над картой.
  if(!shown)title.style.opacity=1-progress(t,blows[1].at+21,82)
  const i=count&&t>=blows[count-1].at+105?Math.min(count,blows.length-1):Math.max(0,count-1)
  const hit=blows[i],side=hit.side,final=side===0
  const swing=progress(t,i?blows[i-1].at+105:0,i?hit.at-blows[i-1].at-105:hit.at)
  const bounce=progress(t,hit.at+24,81),lift=1-swing**3+bounce
  const x=hit.x+side*lift*54,y=hit.y-lift*(final?145:97)
  const angle=final?-150+lift*17:-73-lift*42
  // Третий удар приходится широкой гранью бойка точно в центр.
  tool.style.transform='translate3d('+x+'px,'+y+'px,0) scaleX('+(side||1)+')'+
   (final?' translate(51px,-27px) scale(1.22)':'')+' rotate('+angle+'deg)'
  tool.style.opacity=Math.min(swing*6,1-bounce)
  const last=blows[count-1],age=last?t-last.at:-1
  const quake=progress(age,0,156)
  const jolt=Math.sin(quake*Math.PI*5)*(1-quake)*(eco?.35:1)
  const dx=-jolt*(last?.side||0)*6,dy=jolt*(last?.side?4:9)
  work.style.transform='translate('+dx+'px,'+dy+'px) scale('+size+')'
  const heat=progress(t,finalAt+58,247)
  let edge=null
  if(heat>0&&heat<1){
   edge=Array.from({length:57},(_,i)=>[
    (i/56*1.1-.05)*box.width,
    heat*(box.height+54)-27+Math.sin(i*.27)*11+Math.cos(i*.83+.024*t)*4+Math.sin(i*3.47)*3
   ])
   raw.style.clipPath='polygon('+edge.map(([x,y])=>x/size+'px '+y/size+'px').join(',')+',108% 110%,-8% 110%)'
  }
  raw.style.opacity=heat===1?0:1
  const born=progress(t,revealAt-94,188)
  result.style.opacity=Math.min(1,born*1.85)
  result.style.transform='scale('+(1-.32*(1-born)**3+.055*Math.sin(Math.PI*born))+')'
  const impact=age<0?1:progress(age,0,177)
  const punch=last?.side?1:1.55
  const point='translate('+(last?.x||0)+'px,'+(last?.y||0)+'px)'
  star.style.opacity=1-impact
  star.style.transform=point+' scale('+(1+impact*4)*punch+') rotate('+impact*47+'deg)'
  const shine=progress(t,revealAt-122,241)
  flash.style.opacity=(shine?Math.sin(shine*Math.PI)*.92:Math.sin(impact*Math.PI)*.57*punch)*(eco?.65:1)
  flash.style.transform=shine?'scale('+(shine*1.8+.28)+')':point+' scale('+(impact+.23)*punch+')'
  if(!eco)dial.style.transform='rotate('+(t*.012+born*12)+'deg)'
  fire?.(t,cx+dx,cy+dy,box.width,box.height,edge)
 }
 try{
  await new Promise(resolve=>{
   const start=performance.now()
   const tick=()=>{
    const t=performance.now()-start
    draw(t)
    if(t>=end)settle()
    else frame=requestAnimationFrame(tick)
   }
   skipForge=()=>{
    for(const stop of sounds.splice(0))stop()
    if(shown)return resolve()
    element.classList.add('forge-skipped')
    settle()
    show(true)
   }
   // Прерываем замах при касании. Следующий за ним click относится к тому же жесту.
   let skippedOnPress=false
   element.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    skippedOnPress=!shown
    if(skippedOnPress)rushForge()
   }
   element.onpointercancel=()=>{skippedOnPress=false}
   element.onclick=e=>{
    e.stopPropagation()
    if(!skippedOnPress)rushForge()
    skippedOnPress=false
   }
   tick()
  })
 }finally{
  cancelAnimationFrame(frame)
  resize?.disconnect()
  watcher?.destroy()
  skipForge=null
  element.remove()
 }
}
export async function beforeTravel(s,action){
 if(!enabled())return
 const eventRemoval=action.type==='choose'&&['cull','cleanse','cleanbad'].includes(eventTargets(s,action.index)?.kind)
 if(!eventRemoval&&!['remove','node'].includes(action.type))return
 if(action.type!=='node'&&document.documentElement.hasAttribute('data-power-saving'))return
 const l=layer()
 try{
  if(action.type==='node'){
   const time=trail(l,s,action)
   await new Promise(resolve=>setTimeout(resolve,time))
  }else await eraseCard(l,s,action)
 }finally{
  const node=$('#overlay .card.full')
  if(node)node.style.visibility=''
  l.element.remove()
 }
}
function fly(l,from,to,content,coin,delay,bend){
 const obj=l.put(coin?'coin':'loot',from,coin?27:64,content)
 const x=to.x-from.x,y=to.y-from.y
 const duration=coin?461:588
 move(obj,[{opacity:0,transform:'scale(.42)'},{offset:.11,opacity:1},
  {offset:.48,opacity:1,transform:'translate('+(x*.45+bend)+'px,'+(y*.52-32)+'px) rotate('+(coin?160:12)+'deg) scale('+(coin?.98:1.13)+')'},
  {offset:.9,opacity:.98},{opacity:0,transform:'translate('+x+'px,'+y+'px) rotate('+(coin?360:0)+'deg) scale(.5)'}],duration,delay,'ease-in-out')
 return delay+duration
}
// Лента чисел движется целиком. В процессе лечения не меняем разметку по кадрам.
function healed(from,to){
 const hp=$('.meters .current-hp'),steps=Math.min(20,to-from)
 if(!hp||steps<=0)return
 const strip=document.createElement('span')
 strip.className='hp-strip'
 strip.setAttribute('aria-hidden','true')
 strip.textContent=Array.from({length:steps+1},(_,i)=>Math.round(from+(to-from)*i/steps)).join('\n')
 hp.setAttribute('aria-label',to)
 hp.replaceChildren(strip)
 once(strip,[{transform:'none',easing:'steps('+steps+',end)'},{transform:'translateY(-'+steps+'em)'}],350,0,()=>{
  hp.textContent=to
  hp.removeAttribute('aria-label')
 })
}
export function afterTravel(before,s,action){
 if(!before||!enabled()||!$('.hud'))return
 if(action.type==='rest'&&!document.documentElement.hasAttribute('data-power-saving')){
  const l=layer()
  l.element.classList.add('rest-glow')
  burst(l,{x:l.width/2,y:l.height*.6},'heal')
  once(l.element,[{opacity:0},{opacity:1,offset:.24},{opacity:0}],500,0,()=>l.element.remove())
  healed(before.hp,s.hp)
 }
 const relics=s.relics.filter(id=>!before.relics.includes(id))
 const oldPots=[...before.potions]
 const potions=s.potions.flatMap((id,index)=>{
  const prior=oldPots.indexOf(id)
  if(prior<0)return [{id,index}]
  oldPots.splice(prior,1)
  return []
 })
 const coins=s.gold-before.gold
 if(!coins&&!relics.length&&!potions.length)return
 const l=layer()
 const origin=action.type==='buy'?$('[data-a="item:'+action.index+'"]'):null
 const startOf=item=>{
  const pos=l.point(item?.querySelector('.mini')||item)
  if(pos.y<110||pos.y>l.height-54){pos.x=l.width*.5;pos.y=l.height*.47}
  return pos
 }
 const pos=startOf(origin)
 function source(type,id){
  const n=s.event?.loot?.findIndex(v=>v.type===type&&v.id===id)
  const drop=n>=0?$('[data-a="loot:'+n+'"]'):null
  const won=type==='relic'?$('.prize [data-a="relic:'+id+'"]'):$('.prize>.line')
  return startOf(origin||drop||won)
 }
 let end=0
 if(coins){
  const spot=l.point($('.meters .yellow'))
  const n=clamp(Math.ceil(Math.abs(coins)/10),3,8)
  for(let i=0;i<n;i++){
   const from=coins>0?pos:spot,to=coins>0?spot:pos
   end=fly(l,from,to,icon('gold'),true,i*44,Math.cos(i*2.39)*46)
  }
  ring(l,spot,coins>0?end-90:0)
 }
 let delay=coins?172:0
 function collect(el,art,point){
  const goal=l.point(el)
  const time=fly(l,point,goal,art,false,delay,point.x>l.width*.5?-45:45)
  ring(l,goal,time-103)
  if(el&&!document.documentElement.hasAttribute('data-power-saving'))
   once(el,[{transform:'none'},{transform:'scale(1.16)'},{transform:'none'}],260,time-82)
  end=Math.max(time,end);delay+=135
 }
 const belt=$('.belt .relics')
 for(const id of relics){
  const icon=$('.belt [data-relic="'+id+'"]')
  if(icon&&belt){
   const delta=icon.getBoundingClientRect().right-belt.getBoundingClientRect().right
   if(delta>0)belt.scrollLeft+=delta+6
  }
  collect(icon,relicArt(id),source('relic',id))
 }
 for(const {id,index} of potions)collect($('.potions [data-a="potion:'+index+'"]'),potionArt(id),source('potion',id))
 setTimeout(()=>l.element.remove(),end+420)
}
