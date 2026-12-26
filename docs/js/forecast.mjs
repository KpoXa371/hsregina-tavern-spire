import {act,cardInfo,canPlay,POTIONS,ENEMIES,intent,canTarget} from './engine.mjs'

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
  const copy=typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s))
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

// Иконка, текст в подсказке и словарь показывают одно и то же намерение.
export function planFor(s,e){
 if(s.battle.skip)return {type:'skip',label:'Пропуск',symbol:'clock',desc:'Враги пропустят ход. Их яд пока не сработает.'}
 if(e.status.poison>=e.hp&&!e.status.revive&&!(e.phase===1&&ENEMIES[e.id].second))
  return {type:'poison',label:'Смерть от яда',symbol:'poison',desc:'Яд пройдёт сквозь блок и убьёт врага до действия.'}
 const plan=intent(s,e)
 const st=e.status
 if(st.wager)plan.desc+=' Карта за 2 или больше энергии даст противнику '+st.wager+' блока.'
 if(st.pressDie)plan.desc+=' Следующую '+(st.pressDie===1?'атаку':'карту навыка')+' лучше сыграть после карты другого типа.'
 if(st.storedHeat)plan.desc+=' Заряд пресса сейчас '+st.storedHeat+'.'
 if(st.shortFuse&&st.timer>1)plan.desc+=' До залпа осталось действий с учётом этого — '+st.timer+'.'
 const symbol=plan.status||({attack:'sword',block:'block',curse:'skull',escape:'gold',aid:plan.gift==='shield'?'shield':plan.gift==='heal'?'hp':'sword'})[plan.type]||'up'
 return {...plan,symbol}
}
