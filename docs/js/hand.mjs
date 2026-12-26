import {canPlay,cardInfo,cardOptions} from './engine.mjs'

// Разыгрывать разрешает только движок. Цвет цены зависит от реальной стоимости
// этой версии карты, включая скидки и бесплатный розыгрыш в текущем ходу.
export function handState(s,index,target=null){
 const b=s.battle,info=cardInfo(b.hand[index],s,target)
 const available=canPlay(s,index),shortage=b.energy<info.cost
 const className='handcard'+(available?'':' tired')+(shortage?' no-mana':'')
 let reason=''
 if(!available){
  if(shortage)reason='Мало энергии'
  else if(info.spirit&&!b.pack?.length)reason='Нет духов'
  else if(cardOptions(s,index)?.items.length===0)reason='Нет цели'
  else reason='Лимит хода'
 }
 return {info,available,className,reason}
}
