import {createRun,makeMap,act} from '../docs/js/engine.mjs'

// Генерируем настоящий узел на указанном этаже. Состав и очередность задаёт движок.
export function room(chapter,type,index,{hero='keeper',ascension=0,y=8,empowered=false,mode='normal'}={}){
 const s=createRun({runId:'trios',seed:'squad-'+index,mode,date:'2026-12-27',hero,ascension})
 s.act=chapter
 makeMap(s)
 const node=s.map.find(v=>v.y===y)
 node.type=type
 s.path=y===1?[]:[s.map.find(v=>v.next.includes(node.id)).id]
 s.floor=y-1
 s.totalFloor=15*(chapter-1)+s.floor
 act(s,{type:'node',id:node.id,empowered})
 return s
}

export function squad(chapter,type,size,options,match=()=>true){
 for(let i=0;i<500;i++){
  const s=room(chapter,type,i,options)
  if(s.battle.enemies.length===size&&match(s.battle))return s
 }
 throw Error('Нет встречи '+[chapter,type,size].join('/'))
}
