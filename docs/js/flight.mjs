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
   el.animate([{filter:'brightness(1)',clipPath:'inset(0 0 0 0)'},{filter:'brightness(2) sepia(1) saturate(7)',offset:.38,clipPath:'inset(0 0 23% 0)'},{filter:'brightness(4)',clipPath:'inset(0 0 100% 0)'}],{duration:284,delay,fill:'forwards'})
   for(let j=0;j<15;j++){
    const dx=Math.cos(j*2.4)*35
    const ember=transient(stage,'exhaust-ember','',[{transform:'translate('+dx+'px,32px)',opacity:1},{transform:'translate('+dx*1.6+'px,'+(-72-j*6)+'px) scale(.15)',opacity:0}],265+j*11,delay+j*7)
    ember.style.left=u-left+'px';ember.style.top=v-top+'px'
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

