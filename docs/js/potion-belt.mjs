import {POTIONS,potionSlots} from './engine.mjs'
import {icon,potionArt} from './art.mjs'

export function fullBelt(s){
 const total=potionSlots(s)
 return s.potions.length<total?'':'<div class="belt-warning"><span aria-hidden="true">⚠️</span> ПОЯС ЗЕЛИЙ ПОЛОН ('+s.potions.length+' / '+total+')</div>'
}

export function potionReward(s){
 const {lostPotion,potion,bagPotion}=s.reward
 const gift=bagPotion?`<div class="bag-gift" role="status">${potionArt(bagPotion)}
  <div class="grow"><small>Подарок из сумки</small><b>${POTIONS[bagPotion].name}</b>
  <p>${POTIONS[bagPotion].desc}</p></div></div>`:''
 if(!lostPotion){
  if(!potion)return gift
  return gift+'<div class="brew-received" role="status">'+potionArt(potion)+
   '<div><b>'+POTIONS[potion].name+'</b><small>Зелье добавлено на пояс</small></div>'+icon('check')+'</div>'
 }
 const found=POTIONS[lostPotion]
 return gift+`<section class="lost-potion" aria-label="Замена зелья">
  ${fullBelt(s)}
  <div class="new-brew">${potionArt(lostPotion)}<div class="grow"><h3>${found.name}</h3><p>${found.desc}</p></div></div>
  <div class="swap-label">Выберите зелье с пояса для замены</div>
  <div class="swap-options">${s.potions.map((id,i)=>{
   const name=POTIONS[id].name
   // В WebView может не быть русского словаря переносов. В озвучке оставляем полное название.
   const label=name.replace(/Божест|Катали|возвра|Концен/g,'$&\u00ad')
   return `<div class="swap-choice">
    <button data-a="potion:${i}" class="swap-inspect" aria-label="Осмотреть зелье «${name}»">${potionArt(id)}<span>${label}</span>${icon('search')}</button>
    <button data-a="discardPotion:${i}" class="swap-now" aria-label="Заменить «${name}» на «${found.name}»">Заменить</button>
   </div>`
  }).join('')}</div>
 </section>`
}
