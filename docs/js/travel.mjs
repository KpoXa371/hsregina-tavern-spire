import {icon,cardArt,potionArt,relicArt} from './art.mjs'
import {eventTargets,CARDS} from './engine.mjs'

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
 for(let i=0;i<20;i++){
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
function workbench(l,s,action,erase){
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
 if(erase){
  const split='54% 0,43% 29%,56% 37%,41% 61%,52% 66%,39% 100%'
  for(const side of [-1,1]){
   const half=piece()
   half.style.clipPath='polygon('+(side===1?'100%':'0')+' 0,'+split+','+(side===1?'100%':'0')+' 100%)'
   move(half,[{opacity:1,transform:'none'},{offset:.39,opacity:.95,filter:'brightness(1.4)',transform:'translateX('+side*15+'px) rotate('+side*4+'deg)'},
    {opacity:0,filter:'brightness(2) blur(4px)',transform:'translate('+side*79+'px,57px) rotate('+side*28+'deg) scale(.55)'}],491)
  }
  burst(l,pos,'flake',51)
  return 490
 }
 const item=piece(),head={x:pos.x+10,y:pos.y-54}
 item.querySelector('.card').classList.add('golden')
 move(item,[{filter:'saturate(.25)',transform:'none'},{offset:.31,filter:'saturate(.25)',transform:'none'},
  {offset:.37,filter:'brightness(2.4)',transform:'scale(.91) rotate(-3deg)'},
  {offset:.49,filter:'brightness(1.13)',transform:'scale(1.05) rotate(2deg)'},
  {filter:'brightness(1.08)',transform:'none'}],640,0,'linear')
 const tool=l.put('hammer',{x:head.x+28,y:head.y-14},125,hammer)
 move(tool,[{opacity:0,transform:'translate(58px,-80px) rotate(97deg)'},{offset:.18,opacity:1},
  {offset:.37,opacity:1,transform:'rotate(-19deg)'},{offset:.51,opacity:1,transform:'translate(22px,-34px) rotate(8deg)'},
  {opacity:0,transform:'translate(103px,-113px) rotate(48deg)'}],577,0,'linear')
 const panel=$('#overlay.open')||$('#game')
 move(panel,[0,1,-1,.6,-.4,.15,0].map(n=>({transform:'translate('+(5*n)+'px,'+(8*n)+'px)'})),180,216,'linear')
 flash(l,head,202)
 burst(l,head,'star',211)
 return 640
}
export async function beforeTravel(s,action){
 if(!enabled())return
 const eventRemoval=action.type==='choose'&&['cull','cleanse','cleanbad'].includes(eventTargets(s,action.index)?.kind)
 if(!eventRemoval&&!['forge','remove','node','rest'].includes(action.type))return
 const l=layer()
 let time=0
 try{
  if(action.type==='node')time=trail(l,s,action)
  else if(action.type==='rest'){
   const pos=l.point($('.encounter .sceneicon'))
   burst(l,pos,'heal')
   ring(l,pos)
   time=493
  }else time=workbench(l,s,action,action.type!=='forge')
  // Во время сворачивания WebView Web Animations могут не прислать finish.
  if(time)await new Promise(resolve=>setTimeout(resolve,time))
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
export function afterTravel(before,s,action){
 if(!before||!enabled()||!$('.hud'))return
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
  if(el)move(el,[{filter:'brightness(1)'},{filter:'brightness(2.7)'},{filter:'brightness(1)'}],370,time-82)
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
