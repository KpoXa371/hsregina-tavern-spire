import {stream} from './stream.mjs'

// География похода не зависит от героев, карт и бросков на других этажах.
export const CLASSIC=Object.freeze(['cellar','forge','citadel'])
export const BIOMES={
 cellar:{name:'Погреба Забытых Роллов',homeAct:1,detail:'Под бочками прячут несыгранные партии, чужие долги и краденую удачу.'},
 forge:{name:'Завод Меха-Барона',homeAct:2,detail:'Механические зрители на конвейере хлопают в ладоши строго по расписанию.'},
 citadel:{name:'Цитадель Зимнего Покрова',homeAct:3,detail:'Во льду хранятся лучшие вечера Таверны. В одном из окон ещё горит свет.'},
 harbor:{name:'Затопленный Причал',homeAct:2,detail:'Под фундаментом Шпиля швартуются лодки без флагов. В тумане слышен звон трюмного золота.'},
 greenhouse:{name:'Оранжерея Шипов',homeAct:2,detail:'Под стеклянным сводом зреют зелья. Стоит задеть одну лозу, и проснётся весь сад.'},
 hearth:{name:'Пепельное Горнило',homeAct:2,detail:'Здесь под очагом Таверны кузнецы вплавляют звёзды в золотые карты.'},
 library:{name:'Забытый Архив',homeAct:2,detail:'В башне старых турниров ещё спорят о правилах. Иногда за перо берутся сами чернила.'}
}
export const biomeKeys=Object.keys(BIOMES)
for(const id of biomeKeys)BIOMES[id].id=id
const vault={id:'vault',name:'Зал Ста Вероятностей',homeAct:4}
export function biomeId(s,act=s.act){
 if(s.mode==='endless')return s.biomes?.[act-1]??biomeForEndless(s.seed,act)
 if(act===4)return vault.id
 const id=s.biomes?.[act-1]
 return Object.hasOwn(BIOMES,id)?id:CLASSIC[act-1]
}
export const biomeFor=(s,act=s.act)=>BIOMES[biomeId(s,act)]||vault
export function rotateBiomes(random){
 const choices=biomeKeys.slice()
 return Array.from({length:3},()=>choices.splice(Math.floor(random()*choices.length),1)[0])
}

// Первые три биома совпадают с обычной картой. Перестановка в начале
// цикла не меняет последний биом, поэтому достаточно двух соседних циклов.
export function biomeForEndless(seed,act){
 const size=biomeKeys.length,cycle=Math.floor((act-1)/size),index=(act-1)%size
 function order(n){
  const r=stream(seed+'/biomes'+(n?'/'+n:'')),choices=biomeKeys.slice()
  return Array.from({length:size},()=>choices.splice(Math.floor(r()*choices.length),1)[0])
 }
 const ids=order(cycle)
 if(cycle&&index<2&&ids[0]===order(cycle-1).at(-1))return ids[1-index]
 return ids[index]
}

// Опорные величины до модификаторов боя. У боссов иной рост ХП, чем у обычных отрядов.
// В родном акте всегда используется исходная запись, включая округление урона.
const health={fight:[33,52,67],elite:[76,101,141],boss:[123,197,294]}
const force={fight:[4.6,6.6,8.2],elite:[6.1,7.6,9.3],boss:[6.1,8.6,9.1]}
export function biomeScale(enemy,act){
 const {homeAct,type}=enemy
 if(homeAct===act||act===4||!homeAct)return {hp:1,damage:1,support:1}
 const ratio=levels=>levels[act-1]/levels[homeAct-1]
 return {hp:ratio(health[type]),damage:ratio(force[type]),support:ratio([8,13,18])}
}
