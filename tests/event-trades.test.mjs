import test from 'node:test'
import {tradeCaption} from '../docs/js/words.mjs'
import assert from 'node:assert/strict'
import {CARDS,EVENTS,HEROES,POTIONS,act,createRun,eventQuote,eventTargets,canChoose} from '../docs/js/engine.mjs'

const card=(id,gold=false,triplet=false)=>({id,gold,triplet})
function event(id,hero='keeper'){
 const s=createRun({seed:'sale-'+id,hero})
 Object.assign(s,{phase:'event',act:EVENTS[id].act,event:{id,outcome:null},hp:1,gold:100})
 return s
}
function trade(s,index,targets,potionIndex=0){
 const before=structuredClone(s)
 const q=eventQuote(s,index,targets,potionIndex)
 if(q.label)assert.equal(tradeCaption(q.label),'→ Получите: '+q.label)
 assert.deepEqual(s,before)
 act(s,{type:'choose',index,targets,potionIndex})
 return q
}
test('Все продажи и трансмутации отклоняют проклятия и статусы до списания ресурсов',()=>{
 for(const def of Object.values(EVENTS))for(const [index,opt] of def.options.entries()){
  if(!/cull|convert/.test(opt.effect))continue
  const s=event(def.id,opt.hero)
  const bad=Object.values(CARDS).filter(c=>['curse','status'].includes(c.type))
  const start=s.deck.length
  s.deck.push(...bad.flatMap(c=>[card(c.id),card(c.id,true)]))
  const spec=eventTargets(s,index)
  assert(spec.indices.every(i=>i<start))
  const snapshot=structuredClone(s)
  for(let i=start;i<s.deck.length;i++){
   const targets=spec.count===2?[0,i]:[i]
   assert.throws(()=>act(s,{type:'choose',index,targets}),def.id)
   assert.deepEqual(s,snapshot)
  }
  s.deck=s.deck.slice(start)
  assert.equal(canChoose(s,index),false)
 }
})
test('Оценка колоды · пять ступеней стоимости, ★, Триплет и полное исцеление',()=>{
 const ids=['strike',...['common','rare','epic','legendary'].map(r=>Object.values(CARDS).find(c=>c.hero==='all'&&!c.token&&c.rarity===r).id)]
 for(const [rank,id] of ids.entries()){
  for(const name of ['barter','blueprint','tornStub','pawn','stewPot','oddsDesk','whaleBank','redIndex','waxPact']){
   const index=EVENTS[name].options.findIndex(o=>/cull/.test(o.effect))
   let last=0
   for(const c of [card(id),card(id,true),card(id,true,true)]){
    const s=event(name,EVENTS[name].options[index].hero)
    s.deck[0]=c
    const cap=s.maxHp
    const q=trade(s,index,[0])
    assert.equal(s.deck.length,9)
    assert.equal(s.event.loot[0].change,'removed')
    assert.equal(!!s.event.loot[0].triplet,c.triplet)
    assert(q.label)
    if(['stewPot','oddsDesk','redIndex','waxPact'].includes(name)){
     assert.equal(s.hp,1+q.hp)
     assert.equal(s.maxHp,cap+q.maxHp)
     if(name==='stewPot'||name==='redIndex'){
      if(rank===4){assert.equal(s.hp,s.maxHp);assert(q.maxHp>=3)}
      else if(!c.gold)assert.equal(q.hp,[4,8,14,22][rank])
     }
    }else{
     assert.equal(s.gold,100+q.cash)
     if(!c.gold)assert.equal(q.cash,[7,21,38,58,86][rank])
    }
    const gain=q.cash||q.hp
    assert(gain>last)
    last=gain
   }
  }
 }
 const s=event('stewPot')
 s.hp=s.maxHp-1
 assert.equal(trade(s,0,[0]).hp,1)
 assert.equal(s.hp,s.maxHp)
})
test('Результат сделки подписан даже при выборе между картами одной редкости',()=>{
 const s=event('salvage')
 s.deck=[card('sprint'),card('raffle'),card('strike'),card('guard')]
 assert.equal(tradeCaption(eventQuote(s,0,[0,1]).label),'→ Получите: Эпическая карта ★')
 assert.equal(tradeCaption(eventQuote(s,0,[2,3]).label),'→ Получите: Редкая карта')
 assert.equal(tradeCaption(''),'')
})
test('Пресс и театр · точное качество показанной награды и её тип для семи классов',()=>{
 for(const hero in HEROES)for(const [name,materials,rarity,gold] of [
  ['salvage',[card('strike'),card('guard')],'rare',false],
  ['salvage',[card('strike',true),card('guard')],'epic',false],
  ['salvage',[card('raffle'),card('sprint')],'epic',true],
  ['puppet',[card('guard')],'rare',false],
  ['puppet',[card('guard',true)],'epic',false],
  ['puppet',[card('raffle')],'epic',true],
  ['silverShears',[card('strike'),card('guard')],'rare',false],
  ['silverShears',[card('raffle'),card('sprint')],'epic',true],
  ['diceGate',[card('guard')],'rare',false],
  ['diceGate',[card('raffle')],'epic',true]
 ]){
  const s=event(name,hero)
  s.deck.push(...materials)
  const q=trade(s,0,materials.map((_,i)=>10+i))
  assert.equal(q.rarity,rarity)
  assert.equal(q.gold,gold)
  const added=s.event.loot.at(-1),d=CARDS[added.id]
  assert.equal(added.change,'added')
  assert.equal(d.rarity,rarity)
  assert.equal(added.gold,gold)
  if(name==='puppet'||name==='diceGate')assert.equal(d.type,'attack')
  assert.equal(added.id,s.deck.at(-1).id)
 }
})
test('Доплата за реликвию зависит от выбранного флакона. Ошибка не меняет пояс',()=>{
 for(const id of ['cellarBells','thaw','waxPact','skyRoot']){
  const s=event(id)
  const index=EVENTS[id].options.findIndex(o=>o.effect==='drink classloot')
  const rare=Object.keys(POTIONS).find(id=>POTIONS[id].rarity==='rare')
  s.potions=['fire']
  s.gold=11
  assert(!canChoose(s,index))
  s.potions.push(rare)
  assert(canChoose(s,index))
  const snapshot=structuredClone(s)
  assert.throws(()=>act(s,{type:'choose',index,potionIndex:0}))
  assert.deepEqual(s,snapshot)
  assert.equal(trade(s,index,[],1).fee,0)
  assert.equal(s.gold,11)
  assert.deepEqual(s.potions,['fire'])
  snapshot.gold=12
  assert.equal(trade(snapshot,index,[],0).fee,12)
  assert.equal(snapshot.gold,0)
  assert.deepEqual(snapshot.potions,[rare])
 }
})
