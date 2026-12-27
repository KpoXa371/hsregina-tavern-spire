import test from 'node:test'
import assert from 'node:assert/strict'
import {CARDS,HEROES,cardInfo,pool} from '../docs/js/engine.mjs'
import {retained} from '../docs/js/dragon.mjs'

// Редкость и ветка не меняют действие карты. Порядок эффектов важен,
// например Яд до удара. Цена и возврат энергии сравниваются раздельно.
function profile(id,gold){
 const {type,exhaust,ops,cost,target,spirit}=cardInfo({id,gold})
 const signature=[type,exhaust,target,spirit,retained(id)]
 const values=[-cost,0]
 for(const [key,base,star] of ops){
  const n=gold?star:base
  if(key==='energy'){values[1]+=n;continue}
  signature.push(key)
  values.push(key==='price'?-n:n)
 }
 return {id,key:signature.join('/'),values}
}

const atLeastAsGood=(a,b)=>a.values.every((v,i)=>v>=b.values[i])

function conflicts(cards,poolOf=()=>'mixed'){
 const found=[]
 for(const gold of [false,true]){
  const groups=new Map()
  for(const card of cards){
   const a=profile(card.id,gold),key=poolOf(card)+'/'+a.key
   if(!groups.has(key))groups.set(key,[])
   const peers=groups.get(key)
   for(const b of peers){
    const ab=atLeastAsGood(a,b),ba=atLeastAsGood(b,a)
    if(ab||ba)found.push(`${gold?'★':'Обычная'} · ${key} · ${a.id} ${ab&&ba?'=':ab?'>':'<'} ${b.id}`)
   }
   peers.push(a)
  }
 }
 return found
}

test('В наградах каждого из героев общие и классовые карты сравниваются вместе по всем редкостям',()=>{
 const tiers=new Set(Object.values(CARDS).filter(c=>!c.token).map(c=>c.rarity))
 const checked=new Set()
 for(const hero of Object.keys(HEROES)){
  const s={hero,mode:'normal',unlocks:[hero]}
  const offers=[...tiers].flatMap(tier=>pool(s,tier))
  assert(offers.some(c=>c.hero==='all')&&offers.some(c=>c.hero===hero),hero)
  for(const c of offers)checked.add(c.id)
  assert.deepEqual(conflicts(offers),[],hero)
 }
 assert.deepEqual(checked,new Set(Object.values(CARDS).filter(c=>!c.token).map(c=>c.id)))
})

test('У каждого класса дополнительно проверены именные стартовые карты вне драфта',()=>{
 // Общий пул all и отдельный пул каждого героя включают все разблокировки.
 // Именные стартовые карты тоже участвуют, даже если их нет в наградах.
 const cards=Object.values(CARDS).filter(c=>!c.basic&&(!c.token||HEROES[c.hero]?.deck.includes(c.id)))
 assert.deepEqual(conflicts(cards,c=>c.hero),[])
})
