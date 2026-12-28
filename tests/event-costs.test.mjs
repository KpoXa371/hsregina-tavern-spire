import test from 'node:test'
import assert from 'node:assert/strict'
import {EVENTS, HEROES, RELICS, act, canChoose, createRun, eventQuote, eventTargets} from '../docs/js/engine.mjs'

function visit(id,hero='keeper'){
 const s=createRun({seed:'event-costs',hero})
 s.act=EVENTS[id].act
 s.phase='event'
 s.event={id,outcome:null}
 return s
}

test('В каждом акте гарантированная реликвия требует оплаты или компромисса, а рискованные сделки сохраняют риск',()=>{
 for(const {id,options} of Object.values(EVENTS)){
  for(const {effect} of options){
   if(!/\b(?:relic|classloot)\b/.test(effect))continue
   const outcomes=effect.split('|')
   assert(outcomes.some(path=>/\b(?:hurt[1-9]\d*|pay[1-9]\d*|drink|debt|frostbite|scam)\b/.test(path)),id+' '+effect)
  }
 }
})

test('Цена персональных ответов совпадает с объявленной, предметы выдаются один раз',()=>{
 const heroes=new Set()
 for(const {id,options} of Object.values(EVENTS))for(const [index,opt] of options.entries()){
  if(!opt.hero)continue
  heroes.add(opt.hero)
  const s=visit(id,opt.hero),tag=id+' · '+opt.hero
  s.deck.push({id:'scam',gold:false})
  const payment=opt.effect.match(/^(pay|hurt|cull)([1-9]\d*)\b/)
  assert(payment,tag)
  const [,kind,amount]=payment,n=Number(amount)
  if(kind==='cull')continue // В этих сделках плата — выбранная карта.
  assert(opt.desc.includes(amount+(kind==='pay'?' монет':' здоровья')),tag)
  if(kind==='pay'){
   s.gold=n-1
   assert.equal(canChoose(s,index),false,tag)
   s.gold=n
  }
  assert(canChoose(s,index),tag)
  const hp=s.hp
  act(s,{type:'choose',index})
  if(kind==='pay')assert.equal(s.gold,0,tag)
  else assert.equal(s.hp,hp-n,tag)
  if(opt.effect.includes('classloot')){
   assert.equal(s.event.loot.length,1,tag)
   assert.equal(RELICS[s.event.loot[0].id].set,opt.hero,tag)
  }
  assert.equal(canChoose(s,index),false,tag)
 }
 assert.deepEqual(heroes,new Set(Object.keys(HEROES)))
})

test('Очищающий горн обжигает на 6 ХП за выбранное проклятие и реликвию',()=>{
 const s=visit('forgeFire'),hp=s.hp
 s.deck.push({id:'scam',gold:false},{id:'debt',gold:false})
 const target=s.deck.length-1
 assert.match(EVENTS.forgeFire.options[0].desc,/6 здоровья/)
 const before=structuredClone(s)
 assert.throws(()=>act(s,{type:'choose',index:0,targets:[0]}))
 assert.deepEqual(s,before)
 act(s,{type:'choose',index:0,targets:[target]})
 assert.equal(s.hp,hp-6)
 assert.equal(s.deck.at(-1).id,'scam')
 assert.deepEqual(s.event.loot.map(x=>[x.type,x.change]),[['card','removed'],['relic','added']])
 assert.equal(s.relics.at(-1),s.event.loot[1].id)
})

test('За классовую реликвию доплата 12 монет только при обмене обычного зелья',()=>{
 for(const id of ['cellarBells','thaw','waxPact','skyRoot']){
  const index=EVENTS[id].options.findIndex(o=>o.effect==='drink classloot')
  assert.match(EVENTS[id].options[index].desc,/обычное зелье доплатить 12 монет/)
  for(const [potion,fee] of [['fire',12],['discover',0],['double',0]]){
   const s=visit(id)
   s.potions=['fire',potion]
   s.gold=fee
   assert.equal(eventQuote(s,index,[],1).fee,fee)
   assert.deepEqual(eventTargets(s,index).potionIndices,fee?[0,1]:[1])
   if(!fee){
    const before=structuredClone(s)
    assert.throws(()=>act(s,{type:'choose',index,potionIndex:0}))
    assert.deepEqual(s,before)
   }else{
    s.gold=11
    assert(!canChoose(s,index))
    s.gold=12
   }
   act(s,{type:'choose',index,potionIndex:1})
   assert.equal(s.gold,0)
   assert.deepEqual(s.potions,['fire'])
   assert.deepEqual(s.event.loot.map(x=>[x.type,x.change]),[['potion','removed'],['relic','added']])
   assert.equal(s.event.loot[0].id,potion)
   assert.equal(RELICS[s.relics.at(-1)].set,s.hero)
  }
 }
})

test('За обмен обычного флакона на улучшение доплата не взимается',()=>{
 const s=visit('guildSign')
 s.gold=0;s.potions=['fire']
 const index=EVENTS.guildSign.options.findIndex(o=>o.effect==='drink upgrade')
 assert(canChoose(s,index))
 assert.equal(eventQuote(s,index,[0],0).fee,0)
 act(s,{type:'choose',index,potionIndex:0,targets:[0]})
 assert.equal(s.gold,0)
 assert.equal(s.deck[0].gold,true)
 assert.equal(s.potions.length,0)
})
