import {icon} from './art.mjs'

const $=q=>document.querySelector(q)
const play=()=>!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches
const center=el=>{
 const {left,top,width,height}=el.getBoundingClientRect()
 return [left+width/2,top+height/2]
}
function transient(parent,cls,body,keys,duration,delay=0){
 const node=document.createElement('span')
 node.className=cls;node.innerHTML=body;parent.append(node)
 const animation=node.animate(keys,{duration,delay,fill:'both',easing:'cubic-bezier(.22,.72,.24,1)'})
 animation.oncancel=animation.onfinish=()=>node.remove()
 return node
}
// Временные слои и счётчики принадлежат текущему экрану. Тап завершает
// эффект, но не перехватывает нажатие на кнопку под ним.
const effects=new Set()
export function finishEffects(){
 for(const finish of effects)finish()
}
const accents=()=>play()&&!document.documentElement.hasAttribute('data-power-saving')
export function once(el,frames,duration,delay=0,done,fill='backwards'){
 const animation=el.animate(frames,{duration,delay,fill,easing:'ease-out'})
 function finish(){
  if(!effects.delete(finish))return
  animation.cancel()
  done?.()
 }
 effects.add(finish)
 animation.onfinish=animation.oncancel=finish
}
function countScore(el,end){
 if(!end)return
 let frame,value=0
 const at=performance.now()
 el.textContent=0
 function finish(){
  cancelAnimationFrame(frame)
  el.textContent=end
  effects.delete(finish)
 }
 function tick(now){
  const t=Math.max(0,(now-at)/400)
  if(t>=1||!el.isConnected||!accents())return finish()
  const next=Math.round(end*(1-(1-t)**2))
  if(value!==next){value=next;el.textContent=next}
  frame=requestAnimationFrame(tick)
 }
 effects.add(finish)
 frame=requestAnimationFrame(tick)
}
export function showBiome({name,detail}){
 if(!accents())return
 const ribbon=document.createElement('div')
 ribbon.className='biome-ribbon'
 ribbon.setAttribute('role','status')
 ribbon.innerHTML='<strong>'+name+'</strong><span>'+detail.split('.')[0]+'.</span>'
 $('#stage').append(ribbon)
 once(ribbon,[{opacity:0,transform:'translateY(-9px)'},{opacity:1,transform:'none'}],180)
 once(ribbon,[{opacity:1},{opacity:0,transform:'translateY(-6px)'}],200,1000,()=>ribbon.remove(),'none')
}
export function flashFoil(card,delay=0){
 const foil=card.querySelector('.card-foil')
 if(!foil||foil.closest('.tired')||!accents())return
 const glint=document.createElement('span')
 glint.className='foil-flash'
 foil.append(glint)
 once(glint,[{opacity:0,transform:'translateX(-100%)'},{opacity:1,offset:.4},
  {opacity:0,transform:'translateX(100%)'}],550,delay,()=>glint.remove())
}
export function showRewards(){
 if(!accents())return
 for(const [i,row] of document.querySelectorAll('.prize .reward-row').entries()){
  once(row,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],230,45*i)
  flashFoil(row,90+45*i)
 }
}
export function showScore(points,celebrate){
 if(!accents())return
 const score=$('.results .metrics .yellow')
 countScore(score,points)
 if(celebrate){
  const target=$('.results .rise-toast b')||score
  once(target,[{transform:'scale(1)'},{transform:'scale(1.06)'},{transform:'scale(1)'}],260,270)
  const stars=document.createElement('span')
  stars.className='score-stars'
  stars.setAttribute('aria-hidden','true')
  stars.textContent='✦　　★　　✦'
  $('.results .metrics').append(stars)
  once(stars,[{opacity:0,transform:'scale(.7)'},{opacity:1,offset:.4},
   {opacity:0,transform:'translateY(-42px) scale(1.2)'}],360,180,()=>stars.remove())
 }
}
const banners={
 start:['sword','Начало боя'],boss:['crown','Босс акта!'],enemy:['skull','Ход врагов'],hero:['energy','Ваш ход']
}
export function flashPhase(kind){
 const stage=$('#stage')
 if(!stage||!play())return
 $('.phase-flash')?.remove()
 const [symbol,text]=banners[kind]
 transient(stage,'phase-flash '+kind,icon(symbol)+text,[
  {transform:'translateX(-12%) scale(.82)',opacity:0},{transform:'translateX(1%)',opacity:1,offset:.34},
  {transform:'translateX(-1%)',opacity:1,offset:.76},{transform:'translateX(12%) scale(.85)',opacity:0}
 ],kind==='enemy'?420:580)
}
// Сопоставление по uid сохраняет положение старых карт при дополнительном доборе.
export function deal(state,old,action){
 if(!play()||!state?.battle||!$('.battle'))return
 const pile=$('[data-a="pile:draw"] .cardback'),hand=state.battle.hand
 if(!pile)return
 const [x,y]=center(pile),stack=pile.cloneNode(true)
 const freshTurn=action?.type==='end'||!old
 if(freshTurn)flashPhase(old?'hero':state.battle.type==='boss'?'boss':'start')
 const start=freshTurn?new Set():new Set(old.hand.filter((_,i)=>!(action.type==='play'&&i===action.index)).map(c=>c.uid))
 let k=0
 for(const [i,c] of hand.entries()){
   if(start.has(c.uid)||freshTurn&&old&&c.age&&old.hand.some(h=>h.uid===c.uid))continue
   const dest=$('[data-hand="'+i+'"] .card')
   if(!dest)continue
   const [u,v]=center(dest),dx=x-u,dy=y-v,delay=51*k++
   const sleeve=stack.cloneNode(true)
   sleeve.classList.add('dealt-back')
   dest.append(sleeve)
   const frame=dest.animate([
    {transform:'translate('+dx+'px,'+dy+'px) rotate(-35deg) scale(.16)',opacity:.4},
    {transform:'translate('+dx*.45+'px,'+(dy*.32-48)+'px) rotate(7deg) scale(.76)',opacity:1,offset:.48},
    {transform:'translateY(-5px) rotateY(80deg)',offset:.7},
    {transform:'none',opacity:1}
   ],{duration:330,delay,fill:'backwards',easing:'ease-out'})
   sleeve.animate([{opacity:1},{opacity:1,offset:.59},{opacity:0,offset:.72},{opacity:0}],{duration:330,delay,fill:'both'})
   frame.onfinish=frame.oncancel=()=>sleeve.remove()
   flashFoil(dest,delay+240)
 }
}
export function clearCards(before,after,action,fx){
 if(!play())return
 const discard=$('[data-a="pile:discard"]'),stage=$('#stage')
 if(!discard||!stage)return
 const [x,y]=center(discard),{left,top}=stage.getBoundingClientRect()
 const next=after?.hand||[],remain=new Set(next.map(c=>c.uid)),burned=new Set((after?.exhaust||[]).map(c=>c.uid))
 const melted=fx.filter(e=>e.type==='exhaust').map(e=>e.id)
 const ending=action.type==='end'
 let seq=0
 for(const [i,c] of before.hand.entries()){
  const el=$('[data-hand="'+i+'"]')
  if(!el||remain.has(c.uid)&&(!ending||next.some(h=>h.uid===c.uid&&h.age)))continue
  const [u,v]=center(el),delay=seq++*23
  const used=action.type==='play'&&action.index===i
  const burn=burned.has(c.uid)||used&&melted.includes(c.id)
  if(!ending&&!used&&!burn&&action.type!=='potion'&&!after)continue
  if(burn){
   if(!accents())continue
   const face=el.querySelector('.card'),heat=document.createElement('span')
   heat.className='card-heat'
   face.append(heat)
   once(heat,[{opacity:0,transform:'translateY(20%)'},{opacity:1,transform:'none'}],180,delay,()=>heat.remove())
   face.style.opacity='0'
   once(face,[{opacity:1,transform:'none'},{opacity:1,offset:.42},
    {opacity:0,transform:'translateY(-22px) scale(.72)'}],284,delay)
   for(let j=0;j<7;j++){
    const dx=Math.cos(j*2.4)*35
    const ember=document.createElement('span')
    ember.className='exhaust-ember'
    ember.style.left=u-left+'px';ember.style.top=v-top+'px'
    stage.append(ember)
    once(ember,[{transform:'translate('+dx+'px,32px)',opacity:1},{transform:'translate('+dx*1.6+'px,'+(-72-j*6)+'px) scale(.15)',opacity:0}],265+j*11,delay+j*7,()=>ember.remove())
   }
  }else{
   const power=after?.powers?.some(v=>v.uid===c.uid)
   const [tx,ty]=power?center($('[data-a="pile:powers"]')):[x,y]
   const dx=tx-u,dy=ty-v
   el.animate([{translate:'0px 0px',opacity:1,scale:'1',rotate:'0deg'},
    {translate:(dx*.49)+'px '+(dy*.33-74)+'px',scale:'.68',rotate:'14deg',opacity:1,offset:.44},
    {translate:dx+'px '+dy+'px',opacity:0,rotate:'43deg',scale:'.1'}],{duration:247,delay,fill:'forwards',easing:'ease-in-out'})
  }
 }
}

