import {poisonTick} from './fifth.mjs'
import {act,cardInfo,canPlay,POTIONS,ENEMIES,intent,canTarget} from './engine.mjs'

const copyRun=s=>typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s))

// Никакой второй формулы урона. Разыгрываем действие на независимой копии
// с теми же счётчиками карт, реликвиями, фазой босса и генератором случайных чисел.
export function forecast(s,index=-1,potion=-1,locked=null,spirit=0,choice=undefined){
 const b=s?.battle
 if(s?.phase!=='battle'||!b)return []
 const drink=potion>=0
 if(!drink&&!canPlay(s,index))return []
 const item=drink?POTIONS[s.potions[potion]]:cardInfo(b.hand[index],s)
 if(!item)return []
 const impacts=[]
 const targets=b.enemies.flatMap((e,i)=>e.hp>0?[i]:[])
 const choices=!item.target?[undefined]:targets.filter(i=>(locked==null||i===locked)&&canTarget(s,i))
 for(const target of choices){
  const copy=copyRun(s)
  // При добивании движок открывает комнату наград и освобождает copy.battle.
  const final=copy.battle.enemies
  const fx=act(copy,{type:drink?'potion':'play',index:drink?potion:index,target,spirit,choice})
  for(const i of targets){
   if(item.target&&locked==null&&target!==i)continue
   const e=b.enemies[i],after=final[i]
   const absorbed=fx.reduce((sum,f)=>sum+(f.type==='block'&&f.target===i&&f.value<0?-f.value:0),0)
   const shield=fx.filter(f=>f.type==='shield'&&f.target===i).length
   const poison=(after.status.poison||0)-(e.status.poison||0)
   impacts[i]={damage:Math.max(0,e.hp-after.hp),remaining:after.hp,lethal:after.hp===0,absorbed,shield,poison,phase:after.phase}
   if(e.status.revive&&after.hp&&!after.status.revive)impacts[i].revived=true
  }
 }
 return impacts
}

// Для меток в руке достаточно одной легальной цели. Усиление от выбора врага не зависит.
export function handForecast(s,index=-1,potion=-1,choice){
 const changed=new Map(),b=s?.battle
 if(s?.hero!=='murloc'||s.phase!=='battle'||!b)return changed
 const drink=potion>=0
 if(drink?!s.potions[potion]:!canPlay(s,index))return changed
 const copy=copyRun(s),hand=copy.battle
 const target=b.enemies.findIndex((_,i)=>canTarget(s,i))
 act(copy,{type:drink?'potion':'play',index:drink?potion:index,target,choice})
 for(const c of hand.hand)if(c.handBuff&&c.handBuff!==b.hand.find(d=>d.uid===c.uid)?.handBuff)changed.set(c.uid,c.handBuff)
 return changed
}

// Разыгрываем саму Рыбалку, чтобы учесть потраченные повторы и Прилив на находке.
// У копий «Старика удильщика» нет скидки на этот ход, даже если совпало название.
export function fishingForecast(s,index,target,choice){
 const copy=copyRun(s),b=copy.battle,next=b.nextUid
 act(copy,{type:'play',index,target,choice})
 if(copy.phase!=='battle')return null
 const found=c=>c.uid>=next&&c.temp&&c.freeTurn===b.turn
 const hand=b.hand.filter(found),discard=b.discard.filter(found)
 const card=hand[0]||discard[0]
 return {hand,discard,card,info:cardInfo(card,copy)}
}

// Прогноз на случай, если закончить ход прямо сейчас. Считаем только
// состоявшиеся удары. Духи и дроны могут ещё до них победить противника.
// Сравнивать начальные и конечные ХП нельзя из-за лечения и воскрешения.
export function defenseForecast(s){
 const result={defended:false,hits:0,shields:0,blocked:0,intercepted:0,attackDamage:0,directDamage:0,lethalDirect:false,losses:{}}
 if(s?.phase!=='battle'||!s.battle)return result
 const threatened=s.battle.enemies.some(e=>e.hp>0&&planFor(s,e).type==='attack')
 const copy=copyRun(s)
 for(const f of act(copy,{type:'end'})){
  if(f.type==='swing')result.hits++
  if(f.type==='intercept')result.intercepted+=f.value
  if(f.target!=='hero')continue
  if(f.type==='shield')result.shields++
  if(f.type==='block'&&f.value<0)result.blocked-=f.value
  if(f.type!=='damage')continue
  if(f.direct){
   if(f.hp===0&&copy.hp===0)result.lethalDirect=true
   result.directDamage+=f.lost
   result.losses[f.direct]=(result.losses[f.direct]||0)+f.lost
  }else result.attackDamage+=f.value
 }
 const protectedHit=result.shields+result.blocked+result.intercepted>0
 result.defended=threatened&&result.hits>0&&protectedHit&&result.attackDamage===0
 return result
}

// Дополнительные значки относятся только к действию, которое состоится.
// При пропуске или смертельном Яде заменяем весь план, включая кражу и щиты.
function shownPlan(plan,symbol){
 const main=plan.primaryLabel??plan.label
 return {...plan,symbol,mainLabel:plan.extras?main.replace(' × ','×'):main,extras:plan.extras??[]}
}
export function planFor(s,e){
 if(s.battle.skip)return shownPlan({type:'skip',label:'Пропуск',desc:'Враги пропустят ход. Их яд пока не сработает.'},'clock')
 if(e.id==='prism'){
  const boss=s.battle.enemies[0]
  if(boss.phase===2&&poisonTick(boss.status)>=boss.hp)
   return shownPlan({type:'skip',label:'Исчезнет',desc:'Яд убьёт Архонта до его хода. Призма исчезнет.'},'poison')
 }
 if(poisonTick(e.status)>=e.hp&&!e.status.revive&&!(e.phase===1&&ENEMIES[e.id].second))
  return shownPlan({type:'poison',label:'Смерть от яда',desc:'Яд пройдёт сквозь блок и убьёт врага до действия.'},'poison')
 const plan=intent(s,e)
 const st=e.status
 if(st.wager)plan.desc+=' Карта за 2 или больше энергии даст противнику '+st.wager+' блока.'
 if(st.pressDie)plan.desc+=' Следующую '+(st.pressDie===1?'атаку':'карту навыка')+' лучше сыграть после карты другого типа.'
 if(st.storedHeat)plan.desc+=' Заряд пресса сейчас '+st.storedHeat+'.'
 if(st.shortFuse&&st.timer>1)plan.desc+=' До залпа осталось действий с учётом этого — '+st.timer+'.'
 const symbol=plan.status||({attack:'sword',block:'block',curse:'skull',escape:'gold',aid:plan.gift==='block'?'block':plan.gift==='shield'?'shield':plan.gift==='heal'?'hp':'sword'})[plan.type]||'up'
 return shownPlan(plan,symbol)
}
