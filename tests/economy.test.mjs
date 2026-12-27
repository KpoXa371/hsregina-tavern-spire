import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,CARDS,POTIONS,canChoose} from '../docs/js/engine.mjs'

const run=(options={})=>createRun({hero:'keeper',seed:'economy',date:'2026-12-27',runId:'econ53',...options})
function enter(s,type){
 const node=available(s)[0]
 node.type=type
 act(s,{type:'node',id:node.id})
 return s
}
function battle(...relics){
 const s=run()
 s.relics=relics
 enter(s,'fight')
 s.battle.enemies=[{id:'rat',status:{},hp:500,maxHp:500,block:0,phase:1,step:0,scale:1}]
 return s
}
function drink(s,id){
 s.potions=[id]
 act(s,{type:'potion',index:0,target:0})
 assert.deepEqual(s.potions,[])
}

test('Возвращение даёт страховку в первый ход и при бесполезном сбросе, но не суммирует её с возвратом',()=>{
 for(const id of [null,'scam','guard']){
  const s=battle(),b=s.battle
  const n=b.hand.length,energy=b.energy
  if(id)b.discard.push({id,gold:false,uid:b.nextUid++})
  drink(s,'recovery')
  assert.equal(b.hand.length,n+1)
  if(id==='guard'){
   assert.equal(b.energy,energy)
   assert.equal(b.hand.at(-1).freeTurn,b.turn)
   assert.equal(b.discard.length,0)
  }else{
   assert.equal(b.energy,energy+1)
   if(id)assert.equal(b.discard[0].id,id)
  }
 }
 const s=battle(),b=s.battle
 const energy=b.energy
 while(b.hand.length<10)b.hand.push({id:'guard',uid:b.nextUid++})
 b.discard=[{id:'guard',uid:b.nextUid++}]
 drink(s,'recovery')
 assert.deepEqual([b.hand.length,b.discard.length,b.energy],[10,1,energy+1])
})

test('Катализатор подходит для первой дозы, Роса защищает и без дебаффов, Гром снимает доспех до удара',()=>{
 const s=battle(),b=s.battle,t=b.enemies[0]
 drink(s,'catalysis')
 assert.equal(t.status.poison,5)
 drink(s,'catalysis')
 assert.equal(t.status.poison,8)
 drink(s,'purity')
 assert.deepEqual([b.status.evade,b.block],[2,4])
 drink(s,'growth')
 assert.deepEqual([b.status.regen,b.status.dex],[4,2])
 t.block=40
 drink(s,'shockwave')
 assert.deepEqual([t.block,t.hp],[0,476])
})

test('Клятва крови оставляет последнее ХП и продолжает Ритуал. Лёгкое чередует полный и сокращённый добор',()=>{
 const s=battle('bloodOath','ironLung'),b=s.battle
 s.hp=2
 b.skip=3
 assert.deepEqual([b.hand.length,b.energy,b.status.str],[5,4,1])
 for(const hand of [4,5,4]){
  act(s,{type:'end'})
  assert.equal(s.phase,'battle')
  assert.equal(s.hp,1)
  assert.deepEqual([b.hand.length,b.energy,b.status.str],[hand,4,1+2*(b.turn-1)])
 }
})

test('Базовые цены зелий зависят от редкости и учитывают скидку при входе и обновлениях',()=>{
 const tiers=new Set()
 for(const coin of [false,true])for(const ascension of [0,9]){
  const s=run({ascension})
  if(coin)s.relics.push('coin')
  s.gold=1000
  enter(s,'shop')
  for(let i=0;i<5;i++){
   if(i)act(s,{type:'reroll'})
   const belt=s.shop.items.filter(g=>g.type==='potion')
   assert.equal(belt.length,3)
   for(const g of belt){
    const rarity=POTIONS[g.id].rarity,base=rarity==='common'?24:29
    tiers.add(rarity)
    assert.equal(g.base,base)
    assert.equal(g.price,Math.floor(base*(coin?.75:1)*(ascension?1.15:1)))
   }
  }
 }
 assert.deepEqual([...tiers].sort(),['common','epic','rare'])
})

test('Уже показанный до обновления гостинец выдаётся на старых условиях',()=>{
 for(const item of [{kind:'credit',amount:50,cost:5},{kind:'rare',id:'bash',cost:8},{kind:'gold',amount:16}]){
  const state=run({roadGift:true})
  state.roadGifts[0]=item
  const s=JSON.parse(JSON.stringify(state))
  act(s,{type:'gift',index:0})
  assert.equal(s.gold,state.gold+(item.amount||0))
  assert.equal(s.maxHp,state.maxHp-(item.kind==='credit'?5:0))
  assert.equal(s.hp,state.hp-(item.cost||0))
 }
})

test('Сделки событий проверяют доступность, плату и весь состав награды',()=>{
 for(const [id,index,price,hp,rarity,gold,curse] of [
  ['barter',1,12,0,'rare',true],['brewer',0,15,4],['ice',1,0,-3,'rare',false],
  ['snowglobe',0,0,0,'epic',true,'frostbite'],['cheerReel',2,16,0,'epic',true,'scam']
 ]){
  const s=run()
  s.phase='event'
  s.event={id,outcome:null}
  const n=s.deck.length
  s.hp=30
  if(price){
   s.gold=price-1
   assert.equal(canChoose(s,index),false,id)
  }
  s.gold=price
  assert.ok(canChoose(s,index),id)
  act(s,{type:'choose',index})
  assert.deepEqual([s.gold,s.hp],[0,30+hp],id)
  if(rarity){
   assert.equal(CARDS[s.deck[n].id].rarity,rarity,id)
   assert.equal(s.deck[n].gold,gold,id)
   assert.equal(s.deck.length,n+1+Number(!!curse),id)
   if(curse)assert.equal(s.deck[n+1].id,curse,id)
  }else assert.deepEqual(s.event.loot.map(x=>x.id),s.potions.slice(1))
 }
})
