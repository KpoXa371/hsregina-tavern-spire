// События ядра воспроизводятся над предыдущим кадром. Изменения шкал не меняют сохранение.
import {fxRatio} from './display-budget.mjs'
import {combatPulse,heavyImpact} from './haptics.mjs'
import {CARDS,STATUS} from './content.mjs'
import {icon,spiritArt} from './art.mjs'
import {mangaPortrait} from './comic.mjs'

const TAU=Math.PI*2
const $=selector=>document.querySelector(selector)
const by=id=>document.getElementById(id)
const clamp=(t,min=0,max=1)=>Math.max(min,Math.min(max,t))
const smooth=t=>t*t*(3-2*t)
const lerp=(a,b,t)=>a+(b-a)*t
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const gold='#ffce4d',sky='#62e0ff',violet='#ca8cff',red='#ff725e',green='#a4fa55',jade='#54ffda'
const hasImpact=e=>e.type==='damage'||e.type==='lightning'||e.type==='shield'||e.type==='block'&&e.value<0
const enemyPause=125
const enemyDuration=swings=>620+110*Math.max(0,swings-1)
const revivalLead=175,revivalGlow=805,bossImpact=235
const hitStop=45,recovery=90
const basicStrikes={chronoStrike:'clockblade',alchemistStrike:'sickle',mechStrike:'wrench',packStrike:'hunter',pirateStrike:'sabre',murlocStrike:'trident'}
const basicGuards={chronoGuard:'clock',alchemistGuard:'thorns',mechGuard:'plate',packGuard:'paw',pirateGuard:'bulwark',murlocGuard:'carapace'}
const needsTime=e=>!['draw','drone','relic','gold','shard','victory'].includes(e.type)
let active=null,guide=null,memoTimer

import {flashPhase} from './flight.mjs'
const layers=new Map()
function surface(stage,name){
 const rect=stage.getBoundingClientRect()
 const canvas=layers.get(name)||document.createElement('canvas'),ratio=fxRatio()
 layers.set(name,canvas)
 canvas.hidden=false
 canvas.className=name
 const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 canvas.setAttribute('aria-hidden','true')
 stage.append(canvas)
 const g=canvas.getContext('2d')
 g.setTransform(ratio,0,0,ratio,0,0)
 return {g,canvas,width:rect.width,height:rect.height,left:rect.left,top:rect.top}
}
function release(surface){
 clear(surface)
 surface.canvas.hidden=true
 surface.canvas.remove()
}
function clear(surface){surface.g.clearRect(0,0,surface.width,surface.height)}

function curve(a,m,b,t){
 const u=1-t
 return {x:a.x*u*u+2*u*t*m.x+b.x*t*t,y:a.y*u*u+2*u*t*m.y+b.y*t*t}
}
// Два плоских полупрозрачных слоя вместо прохода размытия каждой линии.
function glow(g,color,size,x=0,y=0){
 g.save()
 g.fillStyle=color
 for(const radius of [size*3.4,size*2.1]){
  g.globalAlpha*=.25
  g.beginPath();g.arc(x,y,radius,0,TAU);g.fill()
 }
 g.restore()
}
function line(g,points,color,width){
 g.beginPath()
 for(const p of points)g.lineTo(p.x,p.y)
 g.lineWidth=width;g.lineCap='round';g.lineJoin='round'
 g.strokeStyle=color;g.stroke()
}
function ring(g,x,y,r,color,width,start=0,end=TAU){
 g.beginPath();g.arc(x,y,Math.max(0,r),start,end);g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function star(g,x,y,size,color){
 g.fillStyle=color;g.beginPath()
 for(let i=0;i<8;i++){
  const a=i*TAU/8,r=i%2?size*.22:size
  g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
 }
 g.closePath();g.fill()
}
export function clearAim(){
 if(guide)release(guide)
 guide=null
}
// Входные координаты принадлежат окну. На ПК игровая сцена центрирована.
export function aim(x1,y1,x2,y2,locked=false){
 const stage=by('stage')
 if(!stage)return
 if(!guide)guide=surface(stage,'bfx-guide')
 const {g,left,top,width,height}=guide
 const a={x:x1-left,y:y1-top},b={x:x2-left,y:y2-top}
 clear(guide)
 const length=Math.hypot(b.x-a.x,b.y-a.y)
 if(length<11)return
 const side=a.x+b.x>width?-1:1, bend=clamp(length*.28,20,105)
 const m={x:clamp((a.x+b.x)/2+side*bend,8,width-8),y:clamp((a.y+b.y)/2-bend*.42,0,height)}
 const tone=locked?gold:'#a777ff'
 const arc=(color,thick)=>{
  g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(m.x,m.y,b.x,b.y)
  g.strokeStyle=color;g.lineWidth=thick;g.stroke()
 }
 g.save();g.lineCap='round'
 arc('#1d0b38c7',10);arc(tone+'40',15);arc(tone,6)
 g.setLineDash([9,12]);g.lineDashOffset=reduced()?0:-performance.now()*.065
 arc('#fffbcd',2.4);g.setLineDash([])
 for(let i=1;i<5;i++){
  const p=curve(a,m,b,i/5)
  star(g,p.x,p.y,5,'#fffbe6')
 }
 // Не перекрываем прогноз и цифры здоровья яркой линией наведения.
 g.save()
 g.globalCompositeOperation='destination-out'
 g.fillStyle='rgba(0,0,0,.88)'
 for(const el of stage.querySelectorAll('.preview-note,.lifebar b,.foename,.self>b,.actionbar')){
  const r=el.getBoundingClientRect()
  g.fillRect(r.left-left-2,r.top-top,r.width+4,r.height)
 }
 g.restore()
 g.translate(b.x,b.y);g.rotate(Math.atan2(b.y-m.y,b.x-m.x))
 if(locked){
  ring(g,0,0,24,'#fff5b0',2)
  for(let i=0;i<4;i++){g.rotate(Math.PI/2);line(g,[{x:20,y:0},{x:31,y:0}],gold,3)}
 }
 g.beginPath();g.moveTo(5,0);g.lineTo(-18,-12);g.lineTo(-12,0);g.lineTo(-18,12);g.closePath()
 g.strokeStyle=tone;g.lineWidth=5;g.stroke();g.fillStyle='#fffbda';g.fill()
 g.restore()
}

// Карты могут вызвать несколько платежей и залпов подряд. При длинных
// сериях сокращаем промежутки, не меняя порядок записей и точные суммы.
function cueLabel({type,value:n}){
 switch(type){
  case 'doubloons':return (n<0?'−':'+')+Math.abs(n)+' Дубл.'
  case 'kegs':return '+'+n+' боч.'
  case 'magnet':return n>0?'Магнит +'+n:''
  case 'salvo':return 'Залп!'
  case 'detonate':return 'Взрыв бочек!'
  default:return ''
 }
}
function resourceBeat(events,start,base,enemies,attack){
 const count=events.filter(cueLabel).length
 const firstHit=attack?events.findIndex(hasImpact):-1
 const lead=firstHit>=0&&firstHit<events.findIndex(cueLabel)?90:0
 const duration=Math.max(base,Math.min(530,lead+230+100*(count-1)))
 const gap=(duration-lead-230)/Math.max(1,count-1)
 const cueAt=i=>i>=count?start+duration:start+12+lead+i*gap
 const alive=new Set(enemies.flatMap((e,i)=>e.hp>0?[i]:[]))
 let index=0,stamp=start+12+lead
 const timed=events.map((e,i)=>{
  const label=cueLabel(e)
  if(label){
   stamp=cueAt(index++)
   const blast=e.type==='salvo'||e.type==='detonate'
   const cue={...e,time:stamp,label,span:blast?215:205}
   if(blast){
    cue.victims=[...alive]
    // Числа урона и обновление ХП появляются при контакте с целью.
    stamp=Math.min(stamp+99,cueAt(index))
   }
   return cue
  }
  if(i===firstHit)stamp=Math.min(cueAt(index),Math.max(stamp,start+140))
  if(e.type==='death')alive.delete(e.target)
  if(e.type==='block'&&e.target==='hero'&&e.value>0&&index)stamp=Math.min(stamp+7,cueAt(index))
  return {...e,time:stamp}
 })
 return {duration,timed}
}

// У Стаи одна серия может включать несколько смертей, возрождений и
// передач Хрипа. Время рассчитываем по порядку событий, до сдвига ячеек.
function packBeat(events,start,{direct=false,swing=null,opening=false}){
 const gaps={summon:94,intercept:53,rattle:65,jump:133,rebirth:113,depart:42,hunt:90,bless:53}
 let cursor=swing?0:direct?144:36,origin=null
 const timed=events.map(event=>{
  const e={...event}
  // Шипы отвечают после перехвата, потери щита и проходящего сквозь блок урона.
  if(swing&&e.thorns)cursor+=48
  e.time=cursor
  if(e.target==='pack'){
   if(e.type==='intercept'&&swing)swing.caught=e.sid
   origin=e.type==='hunt'||e.type==='rattle'?e.sid:null
   cursor+=gaps[e.type]||35
  }else if(hasImpact(e)&&typeof e.target==='number'&&!e.thorns){
   if(origin!=null)e.fromSpirit=origin
   if(e.type==='damage'||e.type==='shield')cursor+=28
  }else if(swing&&e.type==='block'&&e.value<0)cursor+=22
  return e
 })
 // Не сжимаем первый замах из-за длинного Хрипа в конце серии.
 const span=cursor+(swing?24:165)
 const duration=swing?swing.window:clamp(span,290,opening?530:1080)
 const rate=Math.min(1,duration/span)
 for(const e of timed){
  e.time=start+e.time*rate
  if(e.target==='pack')e.rate=rate
  if(swing&&e.thorns)e.returnTime=48*rate
 }
 return {timed,duration}
}

// Каждый взмах получает свой отрезок для перехвата, ответного Хрипа и Шипов.
// Привязка к фактическим взмахам важна, если Шипы убили противника на полпути.
function enemyBeat(beat,start,swings){
 const {events,plan}=beat
 const duration=enemyDuration(swings)
 const first=246,step=Math.min(215,(duration-first-244)/Math.max(1,swings-1))
 const timed=[],positions=[]
 for(let i=0;i<events.length;i++){
  const e=events[i]
  if(e.type==='swing')positions.push(i)
  if(positions.length)continue
  const k=!plan||e.type==='poison'||e.type==='phase' ? .13 : e.type==='curse' ? .84 : .46
  // До атаки яд может вызвать переход в новую фазу и связанное с ней проклятие.
  const at=Math.max(timed.at(-1)?.time??start,start+(swings?Math.min(158,duration*k):duration*k))
  timed.push({...e,time:at})
 }
 for(const [i,index] of positions.entries()){
  const time=start+first+i*step
  const last=i===swings-1
  const swing={...events[index],time,windup:i?step*.5:232,recovery:last?225:step*.5,
   window:last?start+duration-time-42:step-8}
  const group=events.slice(index+1,positions[i+1])
  timed.push(swing,...packBeat(group,time,{swing}).timed)
 }
 return {...beat,start,duration,arrows:[],swings,offense:false,timed}
}

// Удары одного существа остаются в пределах его такта. Яд действует раньше выпада,
// ответные шипы принадлежат тому же удару. Начало хода героя идёт отдельным тактом.
export function choreography({before,action,fx}){
 const segments=[]
 function segment(kind,source='hero',plan=null){
  const next={kind,source,plan,events:[]}
  segments.push(next)
  return next
 }
 const play=action.type==='play'
 const card=play?before.battle.hand[action.index]:null
 const potion=action.type==='potion'?before.potions[action.index]:null
 let part=segment(action.type==='end'?'opening':'hero')
 for(const e of fx){
  if(e.type==='enemy')part=segment('enemy',e.target,e.plan)
  else if(e.type==='nextTurn')part=segment('turn')
  else if(e.type==='cleared')part=segment('reward')
  else part.events.push(e)
 }
 const schedule=[]
 let elapsed=0
 function enqueue(step){
  // Одно кольцо на всю руку. Прилив имеет приоритет над отдельными усилениями.
  if(before.hero==='murloc'){
   const ripple=step.timed.find(e=>e.type==='tide'&&!e.id)||step.timed.find(e=>e.type==='tide')
   if(ripple){
    ripple.label=ripple.id==='wave'?'Волна '+ripple.value:ripple.id?'Усиление +'+ripple.value:'Прилив!'
    ripple.span=Math.min(210,step.start+step.duration-ripple.time)
   }
  }
  // Разводим по времени падение до нуля, спасение и продолжение серии.
  // Сдвигаем только копии для показа, в том числе при Кровотечении и Яде.
  const index=step.timed.findIndex(e=>e.type==='revive')
  if(index>=0){
   const pause=revivalLead+revivalGlow
   step.timed[index].time+=revivalLead
   for(let i=index+1;i<step.timed.length;i++)step.timed[i].time+=pause
   step.duration+=pause
  }
  schedule.push(step)
  elapsed+=step.duration
 }
 for(const beat of segments){
  const {events,source,kind}=beat
  const hero=kind==='hero',enemy=kind==='enemy'
  const swings=events.filter(e=>e.type==='swing').length
  if(enemy){
   const prev=schedule.at(-1)
   if(prev?.kind==='enemy'&&prev.source!==source)elapsed+=enemyPause
   enqueue(enemyBeat(beat,elapsed,swings))
   continue
  }
  const spell=CARDS[card?.id]
  const spirits=events.some(e=>e.target==='pack')?packBeat(events,elapsed,{direct:hero&&spell?.type==='attack',opening:kind==='opening'}):null
  const targets=[...new Set((spirits?.timed||events).filter(e=>e.fromSpirit==null&&typeof e.target==='number'&&(hasImpact(e)||e.type==='poison')).map(e=>e.target))]
  if(hero&&action.target!=null&&!targets.includes(action.target)&&(!spirits||spell?.type==='attack'))targets.unshift(action.target)
  const cue=events.some(cueLabel)
  const artillery=events.some(e=>e.type==='salvo'||e.type==='detonate')
  const offense=hero&&targets.length>0&&(!artillery||spell?.type==='attack')
  const arrows=targets.map(target=>{
   const own=events.filter(e=>e.target===target)
   const poison=own.some(e=>e.type==='poison')
   const electric=own.some(e=>e.type==='lightning')
   let style='slash'
   if(before.hero==='dragon'&&events.some(e=>e.type==='breath'))style='dragonBreath'
   else if(spell?.hero==='dragon'&&spell.type==='attack')style='emberClaw'
   else if(basicStrikes[card?.id]&&target===(action.target??targets[0]))style=basicStrikes[card.id]
   else if(before.hero==='pirate'&&spell?.build==='broadside'&&!artillery)style='cannon'
   else if(spell?.hero==='pirate'&&spell.type==='attack')style='sabre'
   else if(spell?.hero==='murloc'&&spell.type==='attack'&&!poison)style='trident'
   else if(potion==='fire')style='fire'
   else if(spell?.hero==='pack'&&spell.type==='attack')style='talons'
   else if(electric||before.hero==='chrono'&&spell?.type==='attack'||['thunder','liquidSecond','stormHeart'].includes(potion))style='bolt'
   else if(poison||potion==='caustic'||potion==='nightshade'||['flask','plague','sting','catalyst','mist','distill'].includes(card?.id))style='flask'
   else if(!own.some(hasImpact))style='hex'
   return {target,style,gold:!!card?.gold}
  })
  if(spirits){
   enqueue({...beat,start:elapsed,arrows,swings,offense,...spirits})
   continue
  }
  const hitCount=hero?Math.max(1,...targets.map(id=>events.filter(e=>e.target===id&&(e.type==='damage'||e.type==='shield')).length)):swings
  const duration=hero?(events.some(e=>e.type==='breath')?440:offense?320:230)+Math.min(3,hitCount-1)*38:
   kind==='reward'?255:events.some(needsTime)?190:0
  if(cue){
   enqueue({...beat,start:elapsed,arrows:offense?arrows:[],swings,offense,
    ...resourceBeat(events,elapsed,duration,before.battle.enemies,offense)})
   continue
  }
  const index={},lastImpact={}
  const timed=events.map(e=>{
   let t=.42
   if(hero){
    if(e.type==='breath'||e.type==='aspect')t=.18
    else if(e.type==='curse')t=.89
    else if(e.type==='phase'||e.type==='death')t=.44+.26*Math.max(0,(index[e.target]||1)-1)/Math.max(1,hitCount-1)
    else if(e.type==='lightning')t=.53
    else if(e.type==='damage'||e.type==='shield'){
     const n=index[e.target]||0
     index[e.target]=n+1
     t=.44+.26*n/Math.max(1,hitCount-1)
    }else if(e.type==='block'&&e.value<0)t=.43+.26*(index[e.target]||0)/Math.max(1,hitCount-1)
    else if(e.target!=='hero')t=.48
   }else t=kind==='reward' ? .18 : .24
   // Эхо и триплет могут чередовать молнии, обычные удары, щиты и смену фаз.
   // Шкалы одного участника никогда не возвращаются к более старому состоянию.
   if(e.hp!=null||e.block!=null||e.type==='death'||e.type==='shield'){
    t=Math.max(t,lastImpact[e.target]||0)
    lastImpact[e.target]=t
   }
   const wardStyle=hero&&e.target==='hero'&&e.type==='block'&&e.value>0&&basicGuards[card?.id]
   return {...e,time:elapsed+duration*t,...(wardStyle?{wardStyle}:{})}
  })
  timed.sort((a,b)=>a.time-b.time)
  enqueue({...beat,start:elapsed,duration,arrows,swings,offense,timed})
 }
 // Только настоящая победа. Последний удар может прийтись на Яд, Шипы или
 // Хрип в середине чужого хода. Волна идёт параллельно существующему такту награды.
 const boss=before.battle.type==='boss'
 let bossAt
 if((boss||before.battle.type==='elite')&&fx.some(e=>e.type==='cleared')){
  let final,death
  for(const beat of schedule)for(const e of beat.timed){
   if(e.type==='death'){final=beat;death=e}
  }
  if(death){
   death.finisher=true
   if(boss){death.bossFinish=bossImpact;bossAt=death.time}
   final.finisher=death
  }
 }
 const stops=[],combo=play?(before.battle.plays||0)+1:1
 for(const beat of schedule){
  // Массовый разряд звучит один раз на все цели. Одновременные повторы
  // разводим по звуку, не сдвигая события в боевом журнале.
  const series=new Map()
  for(const e of beat.timed){
   e.combo=combo
   if(e.type==='lightning'||e.type==='rattle'||e.type==='salvo'){
    const key=e.type==='lightning'?e.target:e.type
    const prev=series.get(key)
    if(prev){
     e.combo=prev.combo+1
     e.delay=clamp(prev.time+(prev.delay||0)+40-e.time,0,120)
    }
    series.set(key,e)
   }
   if(!heavyImpact(e))continue
   // Плотная серия получает общую паузу с приоритетом добивания.
   if(e.finisher&&e.time-stops.at(-1)<hitStop+recovery)stops.pop()
   if(!stops.length||e.time-stops.at(-1)>=hitStop+recovery)stops.push(e.time)
  }
 }
 return {segments:schedule,duration:elapsed,stops,bossAt}
}

// На 45 мс оставляем кадр контакта. Отскок наверстывает паузу внутри
// текущего такта, поэтому управление и награды доступны в прежний момент.
export function combatTime({timeline,speed,eco,reduced},now){
 if(speed!==1||eco||reduced||now>=timeline.duration)return now
 for(const time of timeline.stops){
  if(now<time)break
  if(now<=time+hitStop)return time
  const end=Math.min(time+hitStop+recovery,timeline.duration)
  if(now<end)return now-hitStop*(end-now)/(end-time-hitStop)
 }
 return now
}

export function reaction(fx){
 const remaining=fx.find(e=>e.type==='cleared')?.hp
 if(remaining>0&&remaining<=5)return ['shock','На тоненького!','💧']
 if(fx.some(e=>e.type==='phase'))return ['rage','Вторая фаза!','💢']
 if(fx.some(e=>e.type==='triplet'))return ['victory-wheel','Золотой триплет!','✨']
 if(fx.some(e=>e.target!=='hero'&&!e.thorns&&(e.type==='damage'||e.type==='lightning')&&e.value>=25))return ['smug','Вот это удар!','❗']
 return null
}
function comment(ctx){
 const {stage,says,actors}=ctx
 if(!says||ctx.spoken)return
 ctx.spoken=true
 const [pose,text,badge]=says
 if(pose!=='smug')ctx.sound('mascot',pose)
 const box=document.createElement('aside')
 box.className='bfx-comment'
 box.setAttribute('role','status')
 box.innerHTML='<div class="bfx-face">'+mangaPortrait(pose,badge,'face')+'</div><b>'+text+'</b>'
 const enemy=actors[0]||actors[1]
 if(enemy)box.style.setProperty('--reaction-y',Math.max(85,enemy.y-56)+'px')
 if(actors[0]&&actors[1])box.classList.add('bfx-pair')
 box.style.setProperty('--reaction-heading',ctx.headerBottom+12+'px')
 stage.querySelector('.bfx-comment')?.remove()
 stage.append(box)
 clearTimeout(memoTimer);memoTimer=setTimeout(()=>box.remove(),1800)
}
export function rush(){
 if(active){active.speed=4;active.shake?.cancel()}
}

// Росчерк строится в системе координат от замаха к точке удара. Две дуги
// с общими концами дают сужающуюся к краям кромку.
function blade(g,from,to,t,claws,bright,wild=false,tint=null){
 if(t<0||t>1)return
 const angle=Math.atan2(to.y-from.y,to.x-from.x), len=Math.hypot(to.x-from.x,to.y-from.y)
 const tone=tint||(wild?jade:claws?'#ff4468':bright?'#ffb300':'#ffce64')
 g.save()
 g.translate(to.x,to.y);g.rotate(angle)
 g.globalAlpha=clamp((1-t)*2.1)
 g.scale(.35+.65*smooth(clamp(t*2.35)),1)
 glow(g,tone,12)
 const reach=Math.min(len*.85,210)
 const n=claws?3:1
 for(let i=0;i<n;i++){
  const y=(i-(n-1)/2)*17,thickness=claws?10:21
  g.save();g.translate(0,y);g.rotate((i-(n-1)/2)*.07)
  g.beginPath()
  g.moveTo(-reach,24)
  g.quadraticCurveTo(-reach*.34,-90,57,9)
  g.quadraticCurveTo(-reach*.25,-90+thickness*2,-reach,24)
  const edge=g.createLinearGradient(-reach,0,55,0)
  edge.addColorStop(0,'#ffffff00');edge.addColorStop(.28,tone)
  edge.addColorStop(.68,'#fff8dd');edge.addColorStop(.87,tone);edge.addColorStop(1,'#ffeecc')
  g.fillStyle=edge;g.fill()
  g.beginPath();g.moveTo(-reach,24);g.quadraticCurveTo(-reach*.34,-90,57,9)
  g.lineWidth=claws?2:3;g.strokeStyle='#fffbec';g.stroke()
  if(!claws){
   g.beginPath();g.moveTo(-reach*.86,-5);g.quadraticCurveTo(-reach*.42,-92,25,-25)
   g.lineWidth=1.6;g.strokeStyle=tint||'#ffca64';g.stroke()
   star(g,14,-14,20,'#fff9d1')
  }
  g.restore()
 }
 g.restore()
}

// Символы оружия и брони читаются в движении даже на узкой сцене.
function clockFace(g,r,t){
 ring(g,0,0,r,sky,2)
 g.save()
 for(let i=0;i<12;i++){
  const major=i%3===0
  g.fillStyle=major?gold:'#f0ffff'
  g.fillRect(-1.3,-r+1,2.6,major?r*.22:r*.12)
  g.rotate(TAU/12)
 }
 g.rotate(smooth(clamp(t*1.6))*Math.PI*.78)
 line(g,[{x:0,y:-r*.74},{x:0,y:0},{x:r*.42,y:-r*.28}],'#edffff',2.8)
 star(g,0,0,6,gold)
 g.restore()
}
function paw(g,r){
 g.save();g.scale(r/20,r/20)
 g.fillStyle='#ffeab1'
 for(const [x,y,a] of [[-13,-5,-.4],[-5,-12,-.1],[5,-12,.1],[13,-5,.4]]){
  g.beginPath();g.ellipse(x,y,3.8,5.6,a,0,TAU);g.fill()
 }
 g.beginPath();g.moveTo(-11,6)
 g.quadraticCurveTo(0,-12,11,6);g.quadraticCurveTo(19,19,0,14)
 g.quadraticCurveTo(-19,19,-11,6);g.fill()
 g.restore()
}
function classStrike(g,a,b,t,style,bright){
 if(t<0||t>=1)return
 const tone=bright?gold:style==='clockblade'?sky:style==='sickle'?green:style==='hunter'||style==='trident'?jade:'#ffa547'
 if(style!=='wrench'&&style!=='trident')blade(g,a,b,t,false,bright,false,tone)
 const strike=smooth(clamp(t/.39))
 g.save();g.translate(b.x,b.y);g.globalAlpha=Math.min(1,t*8,(1-t)*2.2)
 glow(g,tone,8)
 if(style==='clockblade'){
  clockFace(g,15+25*strike,t)
  ring(g,0,0,46,gold,2,t*6,t*6+Math.PI*.9)
 }else if(style==='sickle'){
  g.rotate(2.6*strike)
  g.beginPath();g.moveTo(-41,12)
  g.bezierCurveTo(-40,-63,47,-46,43,9)
  g.bezierCurveTo(23,-22,-12,-35,-41,12)
  g.fillStyle='#deff93';g.fill();g.strokeStyle=tone;g.lineWidth=2;g.stroke()
  if(t>.38)scatter(g,{x:0,y:0},(t-.38)/.62,green,'drop')
 }else if(style==='wrench'){
  // Тяжёлая стальная головка с открытой пастью и искрами в момент контакта.
  g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  g.translate(-63*(1-strike),0);g.rotate(-1.18*(1-strike)+.47*t)
  g.fillStyle='#50567c';g.strokeStyle='#fff4c4';g.lineWidth=3
  g.beginPath();g.moveTo(-65,-6);g.lineTo(-18,-6)
  g.quadraticCurveTo(-3,-29,17,-12);g.lineTo(-1,-10)
  g.lineTo(-6,0);g.lineTo(-1,10);g.lineTo(17,12)
  g.quadraticCurveTo(-3,29,-18,6);g.lineTo(-65,6)
  g.quadraticCurveTo(-75,0,-65,-6);g.closePath();g.fill();g.stroke()
  line(g,[{x:-63,y:0},{x:-32,y:0}],tone,4)
  for(let i=0;i<9;i++){
   const r=20+52*Math.max(0,t-.35)
   g.rotate(TAU/9)
   line(g,[{x:r,y:0},{x:r+9+i%3*6,y:0}],i%2?tone:'#ffe79c',2)
  }
 }else if(style==='trident'){
  g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  g.translate(-94*(1-strike),0)
  line(g,[{x:-65,y:0},{x:19,y:0}],gold,5)
  for(const i of [-1,0,1]){
   const x=i?14:28,y=i*15
   line(g,[{x:-24,y:0},{x:-14,y},{x,y}],tone,4)
   line(g,[{x:x-8,y:y-4},{x,y},{x:x-8,y:y+4}],'#edfffc',3)
  }
  if(t>.38)scatter(g,{x:0,y:0},(t-.38)/.62,jade,'drop')
 }else if(style==='hunter'){
  g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
  g.translate(-85*(1-strike),0)
  g.beginPath();g.moveTo(-42,10);g.lineTo(38,-13);g.lineTo(-31,-7)
  g.lineTo(-42,-3);g.closePath();g.fillStyle='#cffff4';g.fill()
  line(g,[{x:-45,y:-12},{x:-38,y:14}],gold,4)
  line(g,[{x:-42,y:3},{x:-61,y:8}],jade,5)
  g.translate(7,-7);g.rotate(.66);paw(g,16*strike)
 }
 g.restore()
}

function bolt(g,a,b,t){
 if(t<0||t>1)return
 g.save();g.globalAlpha=Math.min(1,(1-t)*3)
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy))
 const ph=Math.floor(t*6),points=[]
 for(let i=0;i<=12;i++){
  const k=i/12
  const w=Math.sin(k*Math.PI)*(Math.sin(i*17+ph*38)*19+Math.sin(i*73+ph*8)*10)
  points.push({x:a.x+dx*k-dy*w/len,y:a.y+dy*k+dx*w/len})
 }
 line(g,points,'#8162ff55',19)
 for(const i of [3,5,8,9]){
  const side=i%3===0?1:-1
  const branch=[points[i]]
  for(let j=1;j<=4;j++){
   const k=j/4,w=side*(k*52+Math.sin(j*12.3+ph+i)*9)
   branch.push({x:points[i].x+dx*k*.19-dy*w/len,y:points[i].y+dy*k*.19+dx*w/len})
  }
  line(g,branch,'#7257ed',4);line(g,branch,'#affaff',1.8)
 }
 line(g,points,'#6841ed',11);line(g,points,'#78d8ff',6);line(g,points,'#fbffff',2.4)
 star(g,b.x,b.y,10+Math.abs(Math.sin(t*18))*24,'#edffff')
 g.restore()
}

function flask(g,a,b,t,fire=false,orb=false){
 if(t<0||t>1)return
 const m={x:lerp(a.x,b.x,.48)+(a.x<b.x?55:-40),y:Math.min(a.y,b.y)-35}
 const color=orb?violet:fire?'#ffa03e':green
 const point=curve(a,m,b,t)
 g.save()
 for(let i=1;i<=8;i++){
  const p=curve(a,m,b,Math.max(0,t-i*.046))
  g.globalAlpha=.72-i*.077
  g.beginPath();g.arc(p.x,p.y,Math.max(1,12-i),0,TAU);g.fillStyle=color;g.fill()
 }
 g.globalAlpha=1
 g.translate(point.x,point.y);g.rotate(t*5-.65)
 glow(g,color,15)
 if(orb){
  ring(g,0,0,14,color,4);star(g,0,0,13,'#fff')
 }else{
  g.beginPath();g.moveTo(-6,-19);g.lineTo(-6,-12)
  g.bezierCurveTo(-29,4,-12,21,0,19);g.bezierCurveTo(12,21,29,4,6,-12);g.lineTo(6,-19);g.closePath()
  g.fillStyle=fire?'#60192f':'#14333d';g.lineWidth=3;g.strokeStyle='#faf2cc';g.fill();g.stroke()
  g.beginPath();g.arc(0,3,13,0,Math.PI);g.lineTo(11,-3);g.closePath()
  g.fillStyle=color;g.fill();g.fillStyle='#ffbd60';g.fillRect(-7,-24,14,7)
  line(g,[{x:-9,y:-16},{x:9,y:-16}],'#ffeec7',2)
  star(g,-10,-6,6,'#fff')
 }
 g.restore()
}

const wardTones={clock:sky,thorns:green,plate:'#ffb657',paw:jade,bulwark:gold,carapace:jade}
function emblem(g,style,r,t){
 g.save()
 if(style==='clock'){
  clockFace(g,r*.9,t)
 }else if(style==='thorns'){
  for(const side of [1,-1]){
   g.save();g.scale(side,1)
   g.beginPath();g.moveTo(-8,r*.9);g.quadraticCurveTo(r*1.5,r*.46,r*.34,-r*.77)
   g.lineWidth=4;g.strokeStyle='#d9ff91';g.stroke()
   for(let i=0;i<6;i++){
    const a=1.36-i*.48
    g.save();g.rotate(a);g.translate(.72*r,0)
    g.beginPath();g.moveTo(-5,3);g.quadraticCurveTo(4,-11,16,-11)
    g.quadraticCurveTo(10,4,-5,3);g.fillStyle=i%2?'#b7fb6b':'#6ade7a';g.fill()
    g.restore()
   }
   g.restore()
  }
 }else if(style==='plate'){
  const points=Array.from({length:6},(_,i)=>({x:.9*r*Math.sin(i*TAU/6),y:.9*r*Math.cos(i*TAU/6)}))
  g.beginPath();for(const p of points)g.lineTo(p.x,p.y)
  g.closePath();g.fillStyle='#30295194';g.fill();g.strokeStyle='#ffdf99';g.lineWidth=4;g.stroke()
  for(const p of points)ring(g,p.x*.82,p.y*.82,2,'#edeaff',2.2)
  for(let i=-1;i<=1;i++){
   const y=i*7
   line(g,[{x:-11,y},{x:11,y}],i?'#85eeff':gold,3)
  }
 }else if(style==='carapace'){
  ring(g,0,0,r*.58,'#ffb187',5,Math.PI,TAU)
  for(let i=-2;i<=2;i++){
   const a=i*.68
   line(g,[{x:0,y:r*.5},{x:r*.55*Math.sin(a),y:-r*.55*Math.cos(a)}],i?jade:gold,3)
  }
 }else if(style==='bulwark'){
  glow(g,gold,6)
  for(let i=-1;i<=1;i++){
   g.fillStyle=i?'#9c4733':'#d18b44'
   g.fillRect(-r*.65,r*(i*.38-.18),r*1.3,r*.34)
   for(const side of [-1,1])star(g,side*r*.5,i*r*.38,3,gold)
  }
  ring(g,0,0,r*.3,gold,3)
 }else if(style==='paw'){
  g.translate(0,r*.63)
  g.beginPath();g.moveTo(-24,-17);g.lineTo(0,-23);g.lineTo(24,-17)
  g.lineTo(20,10);g.lineTo(0,23);g.lineTo(-20,10);g.closePath()
  g.fillStyle='#124847';g.fill();g.lineWidth=2;g.strokeStyle=jade;g.stroke()
  paw(g,17)
 }
 g.restore()
}
function ward(g,p,t,divine,style){
 if(t<0||t>=1)return
 const tone=divine?gold:wardTones[style]||sky,r=p.radius*(.73+.52*smooth(clamp(t*3)))
 g.save();g.translate(p.x,p.y);g.scale(.97,1.10)
 g.globalAlpha=Math.min(1,t*7,(1-t)*3.2)
 const lens=g.createRadialGradient(0,0,0,0,0,r)
 lens.addColorStop(0,tone+'06');lens.addColorStop(.67,tone+'1b')
 lens.addColorStop(.91,tone+'73');lens.addColorStop(1,'#fff6')
 g.fillStyle=lens;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()
 glow(g,tone,10);ring(g,0,0,r,tone,3.8);ring(g,0,0,r*.98,'#fffae5',1.8)
 for(let i=0;i<6;i++){
  const a=i*TAU/6+t*1.6
  ring(g,0,0,r+6,tone,2,a,a+.63)
  star(g,(r+5)*Math.cos(a),(r+5)*Math.sin(a),divine?8:4,'#fff9dd')
 }
 ring(g,0,0,r*.84,'#fffe',3,Math.PI*1.12,Math.PI*1.39)
 if(divine)star(g,0,-r,18,'#fff6af')
 else if(style)emblem(g,style,r,t)
 else{
  // Малый герб на нижнем крае сферы.
  g.translate(0,r*.7);g.beginPath();g.moveTo(0,-18);g.lineTo(14,-12)
  g.quadraticCurveTo(14,8,0,15);g.quadraticCurveTo(-14,8,-14,-12);g.closePath()
  g.fillStyle='#1f64ba';g.fill();g.lineWidth=2;g.strokeStyle='#b9ffff';g.stroke()
  star(g,0,-2,8,'#fff')
 }
 g.restore()
}

function curse(g,a,dest,t,count){
 if(t<0||t>1)return
 const m={x:dest.x<180?12:dest.x+14,y:a.y+24}
 g.save()
 for(let i=0;i<8;i++){
  const p=curve(a,m,dest,Math.max(0,t-i*.05))
  star(g,p.x,p.y,9-i,'#b669fc')
 }
 const p=curve(a,m,dest,t)
 g.translate(p.x,p.y)
 glow(g,'#994cff',13)
 g.rotate(.35+Math.sin(t*4)*.37)
 const scale=.62+Math.sin(Math.PI*t)*.67
 g.scale(scale,scale)
 for(let i=Math.min(count,2)-1;i>=0;i--){
  g.save()
  g.translate(-13*i,6*i);g.rotate(-.27*i)
  g.fillStyle='#1b0c32';g.fillRect(-19,-28,38,56)
  g.lineWidth=3;g.strokeStyle='#cd8bff';g.strokeRect(-19,-28,38,56)
  g.lineWidth=1;g.strokeStyle='#7735a4';g.strokeRect(-15,-24,30,48)
  g.fillStyle='#f1d8ff';g.beginPath();g.arc(0,-3,10,0,TAU);g.fill();g.fillRect(-6,2,12,8)
  g.fillStyle='#340e5b'
  for(const x of [-4,4]){g.beginPath();g.arc(x,-3,3,0,TAU);g.fill()}
  for(const x of [-2,1])g.fillRect(x,6,1,6)
  star(g,0,-18,4,gold);star(g,0,17,4,gold)
  g.restore()
 }
 g.restore()
}

// Выбросы привязаны к месту соприкосновения, чтобы повторный замах не тянул их за собой.
function scatter(g,p,t,tone,shape){
 if(t<0||t>1)return
 const broken=shape==='shard',slime=shape==='drop',n=broken?24:14
 g.save();g.globalAlpha=1-t*t
 g.translate(p.x,p.y)
 for(let i=0;i<n;i++){
  const a=i*2.39996,r=(broken?35:10)+t*(52+Math.sin(i*74)*34)
  g.save()
  g.translate(Math.cos(a)*r,Math.sin(a)*r-t*38+t*t*55)
  g.rotate(a+t*(i%2?7:-7))
  const size=(1-t*.6)*(3+i%6)
  g.fillStyle=i%4?tone:'#ffffdf'
  if(slime){
   g.beginPath();g.arc(0,0,size*.74,0,TAU);g.fill();g.lineWidth=1;g.strokeStyle='#f4ffce';g.stroke()
  }else if(broken){
   g.beginPath();g.moveTo(-size,0);g.lineTo(size*.66,-size*.7)
   g.lineTo(size*1.8,.12*size);g.lineTo(0,size*.43);g.closePath()
   g.fill();g.lineWidth=1;g.strokeStyle='#eeffff';g.stroke()
  }else star(g,0,0,size,g.fillStyle)
  g.restore()
 }
 if(t<.63)star(g,0,0,(1-t/.63)*31,'#fffbe6')
 g.restore()
}

// Единственный проход измерений до первого кадра. Затем читаем только журнал событий.
function place(ctx,element){
 const r=element.getBoundingClientRect()
 return {x:r.x-ctx.left+r.width*.5,y:r.y-ctx.top+r.height*.46,
  radius:clamp(Math.min(r.width,r.height)*.48,34,72)}
}
function actor(ctx,who,model){
 const root=who==='hero'?$('.player'):by('foe'+who)
 if(!root)return
 const sprite=root.querySelector(who==='hero'?'#fighter':'.creature')
 const bar=root.querySelector('.lifebar')
 const at=place(ctx,sprite)
 if(who==='hero')ctx.cueTop=bar.getBoundingClientRect().top-ctx.top-47
 ctx.actors[who]={...at,who,sprite,root,bar,at,hp:model.hp,max:model.maxHp,
  fill:bar.querySelector('i'),label:bar.querySelector('b'),guard:bar.querySelector('.barblock')}
}
function setBlock(p,n){
 if(!n){p.guard?.remove();p.guard=null;return}
 if(!p.guard){
  p.guard=document.createElement('span')
  p.guard.className='stat barblock'
  p.guard.innerHTML='<span class="ico">'+icon('block')+'</span>0'
  p.bar.append(p.guard)
 }
 p.guard.lastChild.textContent=String(n)
}
function setLife(ctx,p,hp){
 const trail=p.bar.querySelector('.health-trail')
 if(trail)trail.style.width=clamp(hp/p.max)*100+'%'
 p.hp=hp
 p.label.textContent=hp+' / '+p.max
 p.fill.style.width=clamp(hp/p.max)*100+'%'
 if(p.who==='hero'&&ctx.health)ctx.health.textContent=String(hp)
}
// Общая строка над героем сохраняет порядок команды, не закрывая шкалу ХП.
function resourceLabel(ctx,text,color){
 const row=ctx.cues??=document.createElement('div')
 if(!row.isConnected){
  row.className='bfx-resources'
  row.style.top=ctx.cueTop+'px'
  row.setAttribute('aria-hidden','true')
  ctx.stage.append(row)
 }
 if(row.childElementCount===4)row.firstElementChild.remove()
 const node=document.createElement('span')
 node.className='bfx-resource'
 node.textContent=text
 node.style.color=color
 row.append(node)
 setTimeout(()=>{node.remove();if(!row.childElementCount)row.remove()},340)
}
function label(ctx,p,text,color,accent=false){
 if(!p||!text)return
 const node=document.createElement('span')
 const slot=ctx.offset[p.who]||0
 ctx.offset[p.who]=slot+1
 const edge=Math.min(ctx.width*.43,Math.max(47,text.length*(accent?13:10)))
 const x=clamp(p.x+((slot%3===0?0:slot%3===1?1:-1)*36),edge,ctx.width-edge)
 node.className='bfx-number'+(accent?' bfx-emphasis':'')+(p.node?' bfx-pack-label':'')
 node.setAttribute('aria-hidden','true')
 node.style.cssText='left:'+x+'px;top:'+(p.y-12+slot%3*17)+'px;color:'+color
 node.textContent=text
 ctx.stage.append(node)
 setTimeout(()=>node.remove(),740)
}

// Пока ядро уже сдвинуло строй, на экране остаётся предыдущий кадр.
// Привязываем события и перелёты к sid, закрепляя место до конца серии.
function placePack(ctx){
 const places=[...ctx.stage.querySelectorAll('.spirit-row .spirit-slot')].map(node=>{
  const at=place(ctx,node)
  return {...at,node,radius:21,who:'slot'+node.dataset.slot}
 })
 if(!places.length)return
 const lineup=places.map(p=>Number(p.node.dataset.spirit)||0)
 ctx.packSize=lineup.filter(Boolean).length
 ctx.sizeLabel=ctx.stage.querySelector('.spirit-stats > b')
 ctx.countLabel=ctx.stage.querySelector('.spirit-stats > span')?.lastChild
 const locate=sid=>places[lineup.indexOf(sid)]
 for(const beat of ctx.timeline.segments){
  for(const e of beat.timed){
   if(e.type==='summon'&&!locate(e.sid)){
    const spot=lineup[e.slot]===0?e.slot:lineup.indexOf(0)
    if(spot>=0)lineup[spot]=e.sid
   }
   if(e.target==='pack'){
    e.spot=locate(e.sid)
    if(e.to)e.endSpot=locate(e.to)
    if(e.type==='depart'&&e.spot)lineup[lineup.indexOf(e.sid)]=0
   }
   if(e.fromSpirit||e.caught)e.spot=locate(e.fromSpirit||e.caught)
  }
 }
}
function setSpiritLife(spot,hp){
 const value=spot.node.querySelector('.beast-hp')?.lastChild
 if(value)value.textContent=String(hp)
}
function spiritCue(ctx,e){
 const {spot,type:k,value:v}=e
 if(!spot||ctx.reduced)return
 const node=spot.node
 const badge='<span class="beast-reborn"><span class="ico">'+icon('reborn')+'</span></span>'
 if(k==='summon'||k==='depart'){
  ctx.packSize+=k==='summon'?1:-1
  if(ctx.sizeLabel)ctx.sizeLabel.textContent='Стая '+ctx.packSize+'/4'
 }
 if(k==='summon'){
  node.disabled=false
  node.dataset.spirit=String(e.sid)
  node.innerHTML=spiritArt(e.id,e.gold)+'<span class="beast-hp"><span class="ico">'+icon('hp')+'</span>'+e.hp+'</span>'+
   (e.reborn?badge:'')+(e.gold?'<b>★</b>':'')+(e.id==='frog'?'<i>↗1</i>':'')
 }else if(k==='depart'){
  delete node.dataset.spirit
  node.disabled=true
  node.replaceChildren()
  return
 }else if(k==='rebirth'){
   document.querySelector('.spirit-row.den-lit')?.classList.add('den-flash')
  node.querySelector('.beast-reborn')?.remove()
  label(ctx,spot,'↟ '+e.hp+' ХП',gold)
 }else if(k==='intercept'){
  label(ctx,spot,'−'+v,red)
 }else if(k==='bless'){
  if(e.reborn&&!node.querySelector('.beast-reborn'))node.insertAdjacentHTML('beforeend',badge)
  if(v)label(ctx,spot,'+'+v,green)
 }else if(k==='rattle'){
  if(ctx.countLabel)ctx.countLabel.textContent=e.count+' · ×'+v
  label(ctx,spot,'Хрип'+(v>1?' ×'+v:''),jade)
 }
 setSpiritLife(spot,e.hp)
 // Движение вычисляется по игровому времени, поэтому ускоряется вместе с боем.
 if(k!=='jump'){
  spot.action=e
  spot.sprite=node.querySelector(':scope > svg')
 }
}
function drawSpirit(ctx,e,age){
 const {spot:p,type:k,endSpot:q}=e,g=ctx.g
 if(!p||age<0)return
 const t=clamp(age/224),pulse=Math.sin(t*Math.PI),fire=k==='rebirth'
 if(k==='jump'&&q){
  const u=clamp(age/(125*e.rate))
  const arch={x:(p.x+q.x)/2,y:Math.min(p.y,q.y)-74}
  if(u<1){
   g.save()
   const point=curve(p,arch,q,u)
   glow(g,jade,10,point.x,point.y)
   for(let i=8;i>=0;i--){
    const v=curve(p,arch,q,Math.max(0,u-i*.043))
    star(g,v.x,v.y,12-i*1.3,i===0?'#ffffdd':i%2?green:jade)
   }
   g.restore()
  }else{
   if(!e.landed){
    e.landed=true
    // Ускоренная цепочка могла уже заменить получателя в той же ячейке.
    if(+q.node.dataset.spirit===e.to&&(!q.action||q.action.time<=e.time))setSpiritLife(q,e.after)
    label(ctx,q,'+'+e.value,green)
   }
   scatter(g,q,(age-125*e.rate)/190,green,'spark')
  }
  return
 }
 if(k==='depart'){scatter(g,p,age/216,jade,'spark');return}
 if(p.action===e&&p.sprite){
  const lift=k==='hunt'?-24:k==='intercept'?8:fire?-18:-10
  const scale=(k==='intercept'?-.25:.32)*pulse+(fire||k==='summon'?-.9*clamp(1-t*3):0)
  p.sprite.style.transform='translateY('+lift*pulse+'px) scale('+(1+scale)+')'
 }
 if(k==='hunt'||t>=1)return
 if(k==='intercept'){
  ward(g,p,t,false)
  scatter(g,p,t,sky,'shard')
  return
 }
 // Рунный круг схлопывается при призыве и распадается при Хрипе.
 const rise=k==='summon'||fire
 const r=rise?44-26*t:15+29*t
 const tint=fire?'#ff8745':k==='bless'?green:jade
 g.save();g.translate(p.x,p.y);g.globalAlpha=Math.min(1,(1-t)*2)
 glow(g,tint,10)
 ring(g,0,0,r,tint,2.4)
 for(let i=0;i<6;i++){
  const a=i*TAU/6+t*(rise?-1:1)
  ring(g,0,0,r+4,gold,2,a,a+.63)
  star(g,Math.cos(a)*r,Math.sin(a)*r,3+6*pulse,i%2?tint:'#ffefac')
 }
 if(fire){
  // Две дуги пламени расходятся от земли, между ними поднимается дух.
  for(const side of [-1,1]){
   g.save();g.scale(side,1)
   g.beginPath();g.moveTo(0,23)
   g.bezierCurveTo(41,21,24,1,33,-12-38*t)
   g.quadraticCurveTo(14,-4,18,3);g.quadraticCurveTo(13,-6,9,-7)
   g.quadraticCurveTo(15,17,0,23)
   g.fillStyle='#ff9849c9';g.fill();g.strokeStyle='#ffed87';g.lineWidth=2;g.stroke()
   star(g,22,10-65*t,10,jade)
   g.restore()
  }
 }
 if(k==='rattle')star(g,0,0,32*(1-t),'#fff4bf')
 g.restore()
}
function revive(ctx,p,amount){
 const note=document.createElement('aside')
 note.setAttribute('role','status')
 note.className='bfx-revive'
 const name=p.root.querySelector('.self>b').getBoundingClientRect()
 note.style.left=clamp(name.left-ctx.left+105,111,ctx.width-111)+'px'
 note.style.top=Math.max(ctx.headerBottom+50,name.top-ctx.top-4)+'px'
 note.innerHTML='<b>Воскрешение!</b><span>Заговорённая кость · +'+amount+' ХП</span>'
 ctx.stage.querySelector('.bfx-revive')?.remove()
 ctx.stage.append(note)
 setTimeout(()=>note.remove(),1200)
 ctx.sound('relic')
 ctx.buzz('success')
}
function trigger(ctx,beat,e){
 const nearFinish=beat.finisher&&Math.abs(beat.finisher.time-e.time)<70
 const pulse=combatPulse(e)
 if(pulse&&(!nearFinish||e.finisher))ctx.buzz(pulse)
 if(e.type==='drone')return
 const p=ctx.actors[e.target],k=e.type,v=e.value
 if(k==='aspect'||k==='breath'){
  const tone=k==='breath'?'dragonBreath':e.id==='scale'?'toScale':'toFlame'
  if(!beat.played.has(tone)){ctx.sound(tone,{combo:e.combo});beat.played.add(tone)}
  return
 }
 if(k==='revive'){
  setLife(ctx,p,e.hp)
  revive(ctx,p,v)
  return
 }
 if(e.target==='pack')spiritCue(ctx,e)
 if(k==='relic'){
  const relic=ctx.stage.querySelector('[data-relic="'+e.id+'"]')
  relic?.classList.add('flashed')
  ctx.relics.add(e.id)
  return
 }
 if(k==='swing'){
  // Повторный удар слышен отдельно. При ускорении избегаем наложения звуков.
  if(!ctx.reduced&&ctx.speed===1)beat.played.clear()
  return
 }
 if(k==='draw'&&beat.kind==='turn')return
 if(k==='skip'&&!ctx.reduced)label(ctx,p,'Перемотка',sky)
 if(k==='triplet'||k==='phase'||k==='victory'||p&&p.who!=='hero'&&v>=25&&hasImpact(e))comment(ctx)
 const sound=({divine:'block',triplet:'relic',curse:'draw',escape:'draw'})[k]||k
 const repeat=e.delay!=null&&ctx.speed===1&&!ctx.reduced
 const key=repeat?sound+e.combo:sound
 if(e.bossFinish){
  if(!ctx.reduced&&p){
   e.burstAt=p.at
   p.root.classList.add('boss-finish')
  }
 }else if(k!=='skip'&&!beat.played.has(key)&&!(k==='death'&&beat.played.has('damage'))&&
  !(beat.finisher?.bossFinish&&beat.finisher.target===e.target&&e.hp===0)){
  ctx.sound(sound,{combo:e.combo,value:v,delay:repeat?e.delay:0});beat.played.add(key)
 }
 if(p&&e.hp!=null)setLife(ctx,p,e.hp)
 if(p&&e.block!=null)setBlock(p,e.block)
 if(p&&!ctx.reduced){
  let text='',color=violet,big=false
  if(e.label){
   resourceLabel(ctx,e.label,k==='magnet'||k==='tide'?jade:k==='detonate'?'#ffb264':gold)
   if(k==='tide'&&!e.id){
    const meter=ctx.stage.querySelector('.tide-meter')
    if(meter)meter.lastChild.textContent='Прилив 3/3'
   }
  }
  if(k==='damage'||k==='lightning'||k==='poison'&&e.hp!=null){
   text='−'+v;color=k==='damage'?(e.thorns?green:red):k==='lightning'?sky:green;big=v>=18
  }else if(k==='poison'){text='Яд +'+v;color=green}
  else if(k==='heal'){text='+'+v;color='#70ffb3'}
  else if(k==='block'){text=(v>0?'+':'−')+Math.abs(v);color=sky}
  else if(k==='divine'||k==='shield'){text=k==='divine'?'Щит +'+v:'Щит!';color=gold}
  else if(k==='phase'){text='Фаза II';color=gold;big=true}
  else if(k==='gold'){text=(v<0?'−':'+')+Math.abs(v);color=gold}
  else if(k==='escape'){text='Ускользнул!';color=gold}
  else if(k==='curse'){
   const pile=ctx[e.pile]
   if(pile){
    pile.element.classList.add('bfx-pile')
    label(ctx,pile,'+'+v,violet)
   }
  }
  label(ctx,p,text,color,big)
 }
 const motion=!ctx.eco&&!ctx.reduced&&ctx.speed===1
 if(p&&(hasImpact(e)||k==='poison'&&e.hp!=null||motion&&(k==='triplet'||e.finisher))){
  const heavy=heavyImpact(e)
  if(heavy||p.recoil!==e.time){
   p.recoil=e.time
   p.kick=null
   if(heavy&&motion){
    const from=e.spot||ctx.actors[p.who==='hero'?beat.source:'hero']
    const dx=from&&from!==p?p.x-from.x:0,dy=from&&from!==p?p.y-from.y:k==='triplet'?-1:1
    const scale=56/(Math.hypot(dx,dy)||1)
    p.kick={x:dx*scale,y:dy*scale}
   }
  }
  if(!beat.buzzed&&!nearFinish){
   const accent=heavy||beat.events.some(q=>q.type==='death'||q.type==='phase')
   if(!pulse&&!beat.timed.some(q=>q.time>=e.time&&q.time-e.time<70&&heavyImpact(q)))ctx.buzz(accent?'heavy':'medium')
   if(motion&&accent){
    ctx.shake=$('#room>:is(svg,canvas,img)')?.animate([0,1,-1,.4,-.23,0].map(n=>({
     transform:'scale('+(1+.035*Math.abs(n))+') translate('+(n*3)+'px,'+(n*2)+'px)'
    })),{duration:160})
   }
   beat.buzzed=true
  }
 }
 if(k==='victory'&&!ctx.buzzedWin){ctx.buzzedWin=true;ctx.buzz(ctx.victoryPulse)}
 if(p&&k==='death')p.dead=e.time
}
function activate(ctx,beat){
 if(beat.arrows?.some(a=>a.style==='emberClaw'))ctx.sound('emberClaw',{combo:beat.timed[0]?.combo})
 if(!ctx.reduced&&beat.kind==='enemy'&&!ctx.phaseFlash){ctx.phaseFlash=true;flashPhase('enemy')}
 const {actors}=ctx
 const who=actors[beat.source]
 if(beat.kind==='enemy'&&who){
  who.root.classList.add('bfx-active')
  setBlock(who,0)
 }
 if(beat.kind==='turn'&&ctx.after.battle){
  const gained=beat.events.filter(e=>e.type==='block'&&e.target==='hero'&&e.value>0).reduce((n,e)=>n+e.value,0)
  setBlock(actors.hero,ctx.after.battle.block-gained)
 }
 beat.played=new Set()
}
function gesture(ctx,beat,t,now){
 const {actors}=ctx
 const source=actors[beat.source],hero=actors.hero
 const enemy=beat.kind==='enemy'
 const swing=enemy&&beat.timed.find(e=>e.type==='swing'&&now<=e.time+e.recovery)
 const to=enemy?swing?.spot||hero:actors[beat.arrows[0]?.target]
 for(const p of Object.values(actors)){
  let x=0,y=0,rotation=0,scale=1
  if(p===source&&beat.plan?.type==='escape'){
   const k=smooth(clamp((t-.18)/.77))
   y-=k*64;x+=k*24;rotation=17*k;scale-=k*.5
   p.sprite.style.opacity=String(1-k)
  }else if(p===source&&swing&&to){
   const dx=to.x-p.x,dy=to.y-p.y,dist=Math.hypot(dx,dy)||1
   const u=clamp(1+(now-swing.time)/swing.windup)
   const pull=smooth(clamp(u/.45)),jump=smooth(clamp((u-.45)/.55))
   const ease=1-smooth(clamp((now-swing.time)/swing.recovery))
   const follow=swing.value>1
   const back=follow?9:24,reach=clamp(dist*.43,42,99)*(follow ? .82 : 1)
   const travel=(-back*pull+(reach+back)*jump)*ease
   x=travel*dx/dist;y=travel*dy/dist-Math.sin(jump*Math.PI)*16
   rotation=Math.sign(dx||1)*(-18*pull+37*jump)*ease
   scale+=(-.10*pull+.24*jump)*ease
  }else if(p===source&&beat.offense&&to){
   const dx=to.x-p.x,dy=to.y-p.y,dist=Math.hypot(dx,dy)||1
   const first=beat.arrows[0]?.style==='talons'?beat.timed.find(e=>hasImpact(e)):null
   const u=first?t*beat.duration/(Math.max(1,first.time-beat.start)/.42):t
   const pull=clamp(u/.2),jump=smooth(clamp((u-.20)/.22)),fall=smooth(clamp((u-.43)/.49))
   const travel=(-16*pull+(clamp(dist*.35,36,82)+16)*jump)*(1-fall)
   x=travel*dx/dist;y=travel*dy/dist-Math.sin(jump*Math.PI)*12
   const side=dx>0?1:-1
   rotation=side*(-14*pull+28*jump)*(1-fall)
   scale+=(-.08*pull+.18*jump)*(1-fall)
  }else if(p===source&&['hero','enemy'].includes(beat.kind)&&(!enemy||beat.plan&&!beat.swings)){
   y-=Math.sin(Math.PI*t)*12;scale+=Math.sin(Math.PI*t)*.085
  }
  const age=now-p.recoil
  if(age>=0&&age<185){
   const z=age/185,shock=Math.sin(Math.PI*Math.sqrt(z))*(1-z)
   const side=p.who==='hero'?-1:1
   const kick=ctx.speed===1&&p.kick
   x+=(kick?kick.x:side*27)*shock;y+=(kick?kick.y:-side*39)*shock
   rotation+=side*16*shock
   scale-=.15*shock
  }
  if(p.dead!=null){
   const d=clamp((now-p.dead)/185)
   scale*=1-.48*d;y-=22*d;rotation+=24*d
   p.sprite.style.opacity=String(1-d)
  }
  p.at={x:p.x+x,y:p.y+y,radius:p.radius}
  p.sprite.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+rotation+'deg) scale('+scale+')'
 }
}
function fireStream(g,a,b,t){
 const time=clamp((t-.05)/.84)
 if(time<=0||time>=1)return
 g.save()
 g.translate(a.x,a.y)
 g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
 const distance=Math.hypot(b.x-a.x,b.y-a.y)
 g.globalAlpha=Math.min(1,time*7,4-4*time)
 g.globalCompositeOperation='lighter'
 for(let i=0;i<17;i++){
  const u=clamp(time*2.35-i*.055),x=distance*u,y=Math.sin(i*12+time*8)*u*24
  if(!u)continue
  const trail=Math.min(x,15+23*u)
  line(g,[{x:x-trail,y:y*.68},{x:x-trail*.48,y:y-5},{x,y}],i%3?'#d64515':'#ffa829',4+6*u)
  star(g,x+2,y,2+3*u,'#ffe071')
 }
 g.restore()
}
function cannon(g,a,b,t){
 if(t<=0||t>=1)return
 const u=clamp(t/.46),arc=k=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k)-Math.sin(k*Math.PI)*42})
 g.save()
 const q=arc(u)
 glow(g,gold,8,q.x,q.y)
 if(t<.46){
  line(g,[arc(Math.max(0,u-.22)),q],gold,6)
  g.fillStyle='#241831';g.beginPath();g.arc(q.x,q.y,9,0,TAU);g.fill()
  ring(g,q.x,q.y,9,'#ffec9c',2)
  star(g,a.x,a.y,18*(1-u),gold)
 }else{
  const v=(t-.46)/.54
  g.globalAlpha=1-v
  star(g,q.x,q.y,34+v*12,'#fff8c5')
  ring(g,q.x,q.y,49*v,'#ff823a',6)
  scatter(g,q,v,gold,'spark')
 }
 g.restore()
}
function drawAttack(ctx,beat,t){
 const {actors,g}=ctx,hero=actors.hero
 if(beat.kind==='enemy'){
  const p=actors[beat.source],plan=beat.plan
  if(!p||!plan)return
  if(plan.type==='attack'){
   for(const event of beat.timed){
    if(event.type!=='swing')continue
    const age=t*beat.duration-(event.time-beat.start)
    const lead=Math.min(77,event.windup*.56)
    blade(g,p,event.spot||hero.at,(age+lead)/(lead+Math.min(126,event.recovery)),true,false)
   }
  }
  if(plan.type==='buff'&&plan.status!=='shield')ward(g,p.at,(t-.1)/.8,true)
  if(plan.type==='aid'&&actors[plan.ally]){
   const target=actors[plan.ally].at
   const c=plan.gift==='str'?gold:green
   if(target!==p.at&&t<.67){
    const u=smooth(clamp(t/.64)),x=p.at.x+(target.x-p.at.x)*u,y=p.at.y+(target.y-p.at.y)*u
    star(g,x,y-Math.sin(Math.PI*u)*33,11,c)
   }
   scatter(g,target,(t-.48)/.54,c,'spark')
  }
  if(plan.type==='debuff')flask(g,p,hero,(t-.08)/.38,false,plan.status!=='poison')
 }else{
  for(const arrow of beat.arrows){
   const p=actors[arrow.target]
   if(!p)continue
   if(['clockblade','sickle','wrench','hunter','trident'].includes(arrow.style))classStrike(g,hero,p.at,(t-.20)/.62,arrow.style,arrow.gold)
   if(arrow.style==='bolt')bolt(g,hero.at,p.at,(t-.29)/.48)
   if(arrow.style==='dragonBreath')fireStream(g,hero.at,p.at,t)
   if(arrow.style==='emberClaw'){
    blade(g,hero,p.at,(t-.15)/.62,true,true,true,'#ff8531')
    if(t>.36&&t<.96)scatter(g,p.at,(t-.36)/.6,'#ff993b','spark')
   }
   if(arrow.style==='cannon')cannon(g,hero.at,p.at,t)
   if(arrow.style==='sabre'){
    blade(g,hero,p.at,(t-.15)/.56,false,true,false,gold)
    blade(g,hero,p.at,(t-.32)/.54,false,true,false,sky)
   }
   if(arrow.style==='slash')blade(g,hero,p.at,(t-.23)/.51,false,arrow.gold)
   if(arrow.style==='talons'){
    const hit=beat.timed.find(e=>e.target===arrow.target&&hasImpact(e))
    const age=t*beat.duration-((hit?.time??beat.start+145)-beat.start)
    blade(g,hero,p.at,(age+72)/181,true,arrow.gold,true)
   }
   if(['flask','fire','hex'].includes(arrow.style))flask(g,hero,p,(t-.04)/.43,arrow.style==='fire',arrow.style==='hex')
  }
 }
 for(const e of beat.timed){
  if(e.type==='curse'){
   const from=actors[e.target],pile=ctx[e.pile]
   const enemy=beat.kind==='enemy'
   const finish=enemy?(e.time-beat.start)/beat.duration:.86
   const start=enemy?Math.max(0,finish-.74):.46
   if(from&&pile)curse(g,from,pile,(t-start)/(finish-start),e.value)
  }
 }
}
// У колючек свой обратный след к противнику, пока он ещё находится в выпаде.
function returnThorns(g,from,to,age,travel){
 if(age< -travel||age>=100)return
 const dx=to.x-from.x,dy=to.y-from.y
 const u=clamp(1+age/travel)
 g.save();g.translate(from.x+dx*u,from.y+dy*u);g.rotate(Math.atan2(dy,dx))
 g.globalAlpha=clamp(1-age/100)
 for(let i=-1;i<=1;i++){
  const y=i*16,x=i?8:0
  g.beginPath();g.moveTo(-x,y)
  g.lineTo(-x-29,y+5);g.lineTo(-x-21,y);g.lineTo(-x-29,y-5)
  g.closePath()
  g.fillStyle='#73ec40';g.fill();g.lineWidth=1.6;g.strokeStyle='#e7ffd1';g.stroke()
 }
 g.restore()
}
// Золотой венец схлопывается в центре удара и разлетается расходящейся волной.
function bossWave(g,center,t,eco){
 if(t<0||t>=1)return
 const reach=1-(1-t)**2,r=14+125*reach,power=1-t*t
 g.save()
 g.translate(center.x,center.y)
 g.globalCompositeOperation='lighter'
 g.globalAlpha=power
 if(!eco)glow(g,'#ff912a',9)
 ring(g,0,0,r,gold,2+power*4)
 ring(g,0,0,r*.86,'#fff4c2',1.8)
 for(let i=0;i<8;i++){
  const a=TAU*i/8+t*.48
  ring(g,0,0,r*1.07,'#ffac34',2,a,a+.43)
  star(g,Math.cos(a)*r,Math.sin(a)*r,3+6*power,'#fff8cc')
 }
 for(let i=0;i<(eco?24:56);i++){
  const angle=i*2.39996,x=Math.cos(angle),y=Math.sin(angle)
  const d=9+(78+i*67%121)*reach,tail=d-(9+i%9*3)*power
  const drift=36*t*t-26*t
  line(g,[{x:x*tail,y:y*tail+drift},{x:x*d,y:y*d+drift}],i%3?'#ffc140':'#fff8db',1+i%3)
 }
 if(t<.68){
  const size=66*(1-t/.68)
  star(g,0,0,size,'#fff7b0')
  g.rotate(Math.PI/4)
  star(g,0,0,size*.72,'#ff973d')
 }
 g.restore()
}
function resourceEffect(ctx,e,at,t){
 if(t<=0||t>=1)return
 const g=ctx.g
 if(e.victims){
  for(const id of e.victims){
   const dest=ctx.actors[id]?.at
   if(!dest)continue
   if(e.type==='salvo')cannon(g,at,dest,t)
   else{
    const u=clamp(t/.46),point=curve(at,{x:(at.x+dest.x)*.5+32,y:dest.y},dest,u)
    g.save()
    g.globalAlpha=clamp(2-t*2)
    if(u<1){
     const tail=curve(at,{x:(at.x+dest.x)*.5+32,y:dest.y},dest,clamp(u-.35))
     line(g,[tail,point],'#ef5411bb',16);line(g,[tail,point],'#ffec8a',6)
     star(g,point.x,point.y,14,gold)
    }else{
     const fade=(t-.46)/.54
     ring(g,dest.x,dest.y,16+51*fade,'#ff5534',10)
     ring(g,dest.x,dest.y,12+45*fade,'#ffdb76',3)
     scatter(g,dest,fade,'#ff9944','spark')
    }
    g.restore()
   }
  }
  return
 }
 g.save()
 g.translate(at.x,at.y)
 g.globalAlpha=Math.min(1,t*8,(1-t)*4)
 const lift=Math.sin(t*Math.PI)
 if(e.type==='tide'){
  const radius=at.radius*(.65+t)
  ring(g,0,0,radius,jade,3)
  ring(g,0,0,radius*.81,'#efffff',2,.2,2.7)
  for(let i=0;i<8;i++){
   const a=i*TAU/8+t,r=radius+10+lift*(i%3)*6
   ring(g,r*Math.sin(a),r*Math.cos(a),2+(i%3)*lift,sky,2)
  }
 }else if(e.type==='magnet'){
  for(const side of [0,Math.PI]){
   const arc=side+4*t,r=at.radius+6+13*lift
   ring(g,0,0,r,'#168aff77',11,arc,arc+2.7)
   ring(g,0,0,r,jade,3,arc,arc+2.7)
   star(g,r*Math.cos(arc),r*Math.sin(arc),11,'#ebffff')
  }
 }else if(e.type==='doubloons'){
  for(let i=0;i<Math.min(3,Math.abs(e.value));i++){
   g.save()
   g.translate(7+t*34-i*15,3-36*lift+(e.value<0?22:-18)*t)
   g.scale(.35+.65*Math.abs(Math.cos(t*TAU)),1)
   g.beginPath();g.arc(0,0,10,0,TAU);g.fillStyle='#ffae18';g.fill()
   ring(g,0,0,10,'#fff2a3',2);ring(g,0,0,6,'#a85b15',2)
   star(g,6,-6,7*lift,'#fffdd6')
   g.restore()
  }
 }else if(e.type==='kegs'){
  g.translate(26,3-22*lift)
  g.rotate(-.25+lift*.48)
  g.fillStyle='#a9532e';g.strokeStyle='#ffce79';g.lineWidth=2
  g.beginPath();g.moveTo(-12,-16);g.quadraticCurveTo(-17,0,-12,16)
  g.lineTo(12,16);g.quadraticCurveTo(17,0,12,-16);g.closePath();g.fill();g.stroke()
  for(const y of [-10,10])line(g,[{x:-14,y},{x:14,y}],'#ccc8e5',4)
  line(g,[{x:0,y:-16},{x:3,y:-23},{x:10,y:-25}],gold,3)
  star(g,10,-25,7+6*lift,'#ffdf69')
  star(g,10,-25,5,'#fff')
 }
 g.restore()
}

function drawEvent(ctx,e,age){
 const p=ctx.actors[e.target],g=ctx.g
 if(e.target==='pack'){drawSpirit(ctx,e,age);return}
 if(!p)return
 if(e.fromSpirit&&e.spot)blade(g,e.spot,p.at,(age+70)/182,true,false,true)
 if(e.returnTime){
  if(age>=0)e.burstAt??=p.at
  returnThorns(g,ctx.actors.hero.at,e.burstAt||p.at,age,e.returnTime)
 }
 const k=e.type
 if(k==='aspect'&&age>=0&&age<185){
  const u=age/185,fire=e.id==='fire',tint=fire?'#ffa130':'#58eeff'
  g.save();g.globalAlpha=1-u*u
  ring(g,p.at.x,p.at.y,26+u*42,tint,3)
  for(let i=0;i<9;i++){
   const a=TAU*i/9+u*1.1,r=23+u*31
   star(g,p.at.x+Math.cos(a)*r,p.at.y+Math.sin(a)*r,5,tint)
  }
  g.restore()
 }
 if(k==='block'&&e.value>0||k==='divine'||k==='phase')ward(g,p.at,(age+70)/(e.wardStyle?201:283),k!=='block',e.wardStyle)
 if(age<0)return
 if(e.bossFinish){
  bossWave(g,e.burstAt||p.at,age/e.bossFinish,ctx.eco)
  return
 }
 if(k==='revive'){
  const t=age/revivalGlow
  ward(g,p.at,t,true)
  scatter(g,p,t*1.65,jade,'spark')
  g.save()
  glow(g,gold,9,p.x,p.y)
  g.globalAlpha=Math.sin(Math.PI*t)
  for(let i=0;i<14;i++){
   const x=p.x+Math.sin(i*3.8)*p.radius*1.12,y=p.y+p.radius*(1.1-t*2.35-(i%4)*.23)
   star(g,x,y,3+i%6,i%2?gold:'#f2ffdc')
  }
  g.restore()
  return
 }
 if(e.label){
  const progress=clamp(age/e.span)
  if(k==='magnet')for(const drone of ctx.drones)drone.style.scale=String(1+.36*Math.sin(progress*Math.PI))
  resourceEffect(ctx,e,p.at,progress)
 }
 if(k==='block'&&e.value<0)scatter(g,p,age/307,sky,e.block===0?'shard':'spark')
 else if(k==='shield')scatter(g,p,age/342,gold,'shard')
 else if(k==='poison'||k==='heal')scatter(g,p,age/290,green,'drop')
 else if(k==='damage'||k==='lightning'||k==='death'){
  const c=k==='lightning'?sky:e.thorns?green:e.target==='hero'?red:gold
  scatter(g,e.burstAt||p,age/279,c,'spark')
 }else if(k==='triplet'||k==='phase')scatter(g,p,age/339,gold,'spark')
}
function progress(ctx,elapsed){
 const {segments,duration,bossAt}=ctx.timeline
 if(bossAt!=null&&!ctx.bossCued&&(bossAt-elapsed)/ctx.speed<=110){
  ctx.bossCued=true
  ctx.sound('bossFinish',{lead:Math.max(0,(bossAt-elapsed)/ctx.speed)})
 }
 const now=combatTime(ctx,elapsed)
 if(ctx.last===now)return
 ctx.last=now
 if(!ctx.reduced)clear(ctx)
 for(const beat of segments){
  if(now<beat.start)break
  if(!beat.played)activate(ctx,beat)
  const t=beat.duration?(now-beat.start)/beat.duration:1
  for(const e of beat.timed){
   if(!e.done&&now>=e.time){e.done=true;trigger(ctx,beat,e)}
  }
  if(t>=1&&beat.kind==='enemy'){
   const p=ctx.actors[beat.source]
   p?.root.classList.remove('bfx-active')
   // Во время промежутка возвращаем позу в покой даже на редких кадрах WebView.
   if(!ctx.reduced&&now<beat.start+beat.duration+enemyPause)gesture(ctx,beat,1,now)
  }
  if(t<1&&!ctx.reduced){
   gesture(ctx,beat,t,now)
   drawAttack(ctx,beat,t)
   if(!beat.announced&&beat.plan?.gift==='str'&&t>=.55){
    beat.announced=true
    label(ctx,ctx.actors[beat.plan.ally],'Сила +'+beat.plan.value,gold)
    ctx.sound('click')
   }
   if(!beat.announced&&beat.plan?.status&&beat.plan.status!=='shield'&&t>=.44){
    beat.announced=true
    const plan=beat.plan
    if(plan.evaded)label(ctx,ctx.actors.hero,'Заслон!',gold)
    else label(ctx,ctx.actors[plan.type==='buff'?beat.source:'hero'],STATUS[plan.status].name+' '+plan.value,plan.status==='poison'?green:violet)
    ctx.sound(plan.evaded?'block':plan.status==='poison'?'poison':'click')
   }
  }
 }
 if(!ctx.reduced&&now<duration){
  for(const beat of segments)for(const e of beat.timed){
   const age=now-e.time
   if(age>=-70&&age<=(e.type==='revive'?revivalGlow:346))drawEvent(ctx,e,age)
  }
 }
}
function playback(ctx){
 return new Promise((resolve,reject)=>{
  let elapsed=0,previous=performance.now(),raf=0
  const stop=err=>{
   cancelAnimationFrame(raf)
   document.removeEventListener('visibilitychange',hidden)
   if(err)reject(err);else resolve()
  }
  const hidden=()=>{if(document.hidden)stop()}
  const frame=time=>{
   const step=Math.max(0,time-previous)
   elapsed+=step*ctx.speed;previous=Math.max(previous,time)
   try{progress(ctx,elapsed)}catch(err){stop(err);return}
   if(elapsed>=ctx.timeline.duration)stop()
   else raf=requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange',hidden)
  frame(previous)
 })
}

export async function animateCombat({before,after,action,fx,buzz,sound}){
 clearAim()
 if(document.hidden)return
 const stage=by('stage')
 const victoryPulse=before.battle.type==='boss'||after.relics.some(id=>!before.relics.includes(id))?'success':'heavy'
 const ctx={stage,after,victoryPulse,eco:document.documentElement.hasAttribute('data-power-saving'),actors:{},offset:{},relics:new Set(),speed:1,
  timeline:choreography({before,action,fx}),says:reaction(fx),reduced:reduced(),buzz,sound}
 if(ctx.reduced){
  const {left,top,width,height}=stage.getBoundingClientRect()
  Object.assign(ctx,{left,top,width,height})
 }
 else Object.assign(ctx,surface(stage,'bfx-surface'))
 active=ctx
 try{
  actor(ctx,'hero',before)
  ctx.drones=stage.querySelectorAll('#fighter .drone')
  before.battle.enemies.forEach((e,i)=>actor(ctx,i,e))
  if(!ctx.reduced&&before.battle.pack)placePack(ctx)
  ctx.headerBottom=($('.hud')?.getBoundingClientRect().bottom||ctx.top+80)-ctx.top
  ctx.health=Array.from($('.meters .health')?.childNodes||[]).find(node=>node.nodeType===3)
  for(const key of ['draw','discard']){
   const element=$('[data-a="pile:'+key+'"]')
   if(element)ctx[key]={...place(ctx,element),element,who:key}
  }
  stage.classList.add('bfx-running')
  if(ctx.reduced)progress(ctx,ctx.timeline.duration)
  else await playback(ctx)
  if(ctx.relics.size){
   // Панель реликвий пересобирается после анимации.
   requestAnimationFrame(()=>{
    for(const id of ctx.relics)stage.querySelector('[data-relic="'+id+'"]')?.classList.add('flashed')
   })
  }
 }finally{
  ctx.shake?.cancel()
  if(ctx.canvas)release(ctx)
  for(const drone of ctx.drones||[])drone.style.scale=''
  stage.classList.remove('bfx-running')
  for(const p of Object.values(ctx.actors)){
   p.root.classList.remove('bfx-active','boss-finish')
   p.sprite.style.transform=p.sprite.style.opacity=''
  }
  if(active===ctx)active=null
 }
}
