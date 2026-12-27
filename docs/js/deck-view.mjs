import {CARDS,cardInfo} from './engine.mjs'

// Индексы остаются индексами колоды, в том числе у двух разных версий одной карты.
export function deckView(deck,filter='all',order='deck'){
 const counts={all:deck.length,attack:0,skill:0,power:0,junk:0}
 const rows=[]
 deck.forEach((c,i)=>{
  const type=CARDS[c.id].type
  const group=type==='curse'||type==='status'?'junk':type
  counts[group]++
  if(filter==='all'||group===filter)rows.push({c,i})
 })
 if(order==='cost'){
  for(const row of rows)row.cost=cardInfo(row.c).cost
  rows.sort((a,b)=>a.cost-b.cost||a.i-b.i)
 }
 return {rows,counts}
}
