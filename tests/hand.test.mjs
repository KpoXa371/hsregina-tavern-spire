import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,canPlay,CARDS,HEROES} from '../docs/js/engine.mjs'
import {handState} from '../docs/js/hand.mjs'
import {cardTypeArt} from '../docs/js/art.mjs'

test('У каждого типа карт свой силуэт, в том числе у Статуса и Проклятия',()=>{
 const kinds=new Set(Object.values(CARDS).map(card=>card.type))
 assert.deepEqual(kinds,new Set(['attack','skill','power','status','curse']))
 const glyphs=[...kinds].map(cardTypeArt)
 assert.equal(new Set(glyphs).size,kinds.size)
 for(const svg of glyphs){
  assert.match(svg,/^<svg .*viewBox="0 0 24 24".*currentColor.*<path .*<\/svg>$/)
  assert.doesNotMatch(svg,/undefined|NaN|<image|<text/)
 }
})

function fight(hero,ids){
 const s=createRun({hero,seed:'hand-test',date:'2026-03-19',runId:'hand'})
 act(s,{type:'node',id:available(s)[0].id})
 s.battle.hand=ids.map(id=>({id,gold:false,uid:s.battle.nextUid++}))
 return s
}

test('Веер. Цвет цены зависит от фактической скидки, усиленные цифры не снимают недоступность',()=>{
 const s=fight('keeper',['strike','allin','fervor','guard','dagger'])
 const b=s.battle
 b.hand[1].gold=true
 b.energy=0
 b.discount=true
 b.status={str:4,weak:1,dex:3,nextFree:1}
 const before=structuredClone(s)
 const [strike,allin,fervor,guard,dagger]=b.hand.map((_,i)=>handState(s,i))
 assert.deepEqual(s,before)
 assert.equal(allin.info.baseCost,3)
 assert.equal(allin.info.cost,2)
 for(const state of [strike,allin]){
  assert.equal(state.className,'handcard tired no-mana')
  assert.equal(state.reason,'Мало энергии')
  assert(state.info.parts.some(p=>p.change!==0))
 }
 for(const state of [fervor,guard,dagger]){
  assert.equal(state.info.cost,0)
  assert.equal(state.className,'handcard')
  assert.equal(state.reason,'')
 }
 b.energy=2
 assert.equal(handState(s,1).className,'handcard')
 b.discount=false
 assert.equal(handState(s,1).className,'handcard tired no-mana')
 b.hand[1].freeTurn=b.turn
 assert.equal(handState(s,1).className,'handcard')
})

test('Нет духа, цели в руке или ход исчерпан. Доступную по энергии цену не красим',()=>{
 const s=fight('pack',['falseDeath','secondSpring','blank','scam'])
 const b=s.battle
 b.pack=[]
 b.energy=3
 for(const i of [0,1]){
  assert.equal(handState(s,i).className,'handcard tired')
  assert.equal(handState(s,i).reason,'Нет духов')
 }
 // Сыграть статус или проклятие за его цену можно, если это разрешает движок.
 for(const i of [2,3])assert.equal(handState(s,i).className,'handcard')
 b.plays=60
 for(const i of [2,3])assert.equal(handState(s,i).className,'handcard tired')
 b.energy=0
 for(const i of [0,1,2,3])assert.equal(handState(s,i).className,'handcard tired no-mana')
 const alone=fight('chrono',['fuelBolt'])
 assert.equal(handState(alone,0).className,'handcard tired')
 assert.equal(handState(alone,0).reason,'Нет цели')
})

test('Веер совпадает с canPlay и стоимостью каждой карты при пустом и полном запасе энергии',()=>{
 for(const def of Object.values(CARDS)){
  const s=fight(HEROES[def.hero]?def.hero:'keeper',[def.id])
  const b=s.battle,c=b.hand[0]
  for(const [gold,triplet] of [[false,false],[true,false],[true,true]])for(const energy of [0,3]){
   Object.assign(c,{gold,triplet})
   b.energy=energy
   const {info,className}=handState(s,0)
   assert.equal(className.includes('tired'),!canPlay(s,0),def.id)
   assert.equal(className.includes('no-mana'),energy<info.cost,def.id)
  }
 }
})
