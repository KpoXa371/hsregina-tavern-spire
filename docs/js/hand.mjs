import {canPlay,cardInfo,cardOptions} from './engine.mjs'
import {comboReady} from './combo.mjs'

// Разыгрывать разрешает только движок. Цвет цены зависит от реальной стоимости
// этой версии карты, включая скидки и бесплатный розыгрыш в текущем ходу.
export function handState(s,index,target=null,slot=0){
 const b=s.battle,info=cardInfo(b.hand[index],s,target,slot)
 const available=canPlay(s,index),shortage=b.energy<info.cost
 const combo=available&&comboReady(s,b.hand[index],info,target)
 const className='handcard'+(available?'':' tired')+(shortage?' no-mana':'')+(combo?' combo-ready':'')
 let reason=''
 if(!available){
  if(shortage)reason='Мало энергии'
  else if(info.spirit&&!b.pack?.length)reason='Нет духов'
  else if(cardOptions(s,index)?.items.length===0)reason='Нет цели'
  else reason='Лимит хода'
 }
 return {info,available,combo,className,reason}
}
