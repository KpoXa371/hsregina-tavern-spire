import {createHash} from 'node:crypto'
import {act,available,createRun,draft,makeMap} from '../docs/js/engine.mjs'
import {cardBranches} from '../docs/js/synergy.mjs'

// Сопоставляем одни и те же броски. Сравнение двух вариантов с четырьмя
// картами изолирует повтор «Кристаллизации» при неизменном весе ветки.
const samples=[
  [],['cut','bloodshot'],['cut','bloodshot','prism','gemPulse'],
  ['cut','bloodshot','prism','crystal'],['cut','bloodshot','prism','gemPulse','cut'],
  ['cut','bloodshot','broth','pestle']
]
const hero='alchemist'
const hasBlood=id=>cardBranches(id,hero).includes('blood')
const hasPlague=id=>cardBranches(id,hero).includes('plague')

export function draftProbe(n=2000){
  return samples.map(cards=>{
    const row={cards,n,fight:0,elite:0,boss:0,shop:0,reroll:0,cut:0,crystal:0,plague:0}
    for(let i=0;i<n;i++){
      const seed='offers-531-'+i
      const s=createRun({hero,seed})
      s.act=2
      makeMap(s)
      s.deck.push(...cards.map(id=>({id,gold:false})))
      for(const source of ['fight','elite','boss']){
        const bytes=createHash('sha256').update(seed+'/'+source).digest()
        let pos=0
        const offered=draft(s,()=>bytes.readUInt32LE(4*pos++)/4294967296,3,source)
        if(offered.some(hasBlood))row[source]++
        if(source==='boss'&&offered.includes('crystal'))row.crystal++
        if(source==='fight'){
          if(offered.includes('cut'))row.cut++
          if(offered.some(hasPlague))row.plague++
        }
      }
      const room=available(s)[0]
      room.type='shop'
      act(s,{type:'node',id:room.id})
      const match=item=>item.type==='card'&&hasBlood(item.id)
      if(s.shop.items.some(match))row.shop++
      act(s,{type:'reroll'})
      if(s.shop.items.some(match))row.reroll++
    }
    return row
  })
}
