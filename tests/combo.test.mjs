import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,canPlay,CARDS} from '../docs/js/engine.mjs'
import {handState} from '../docs/js/hand.mjs'

const foe=()=>({id:'rat',status:{},hp:200,maxHp:200,block:0,phase:1,step:0,scale:1})
function fight(hero,...cards){
 const s=createRun({hero,seed:'combo',date:'2026-12-27',runId:'combo'})
 act(s,{type:'node',id:available(s)[0].id})
 const b=s.battle
 b.enemies=[foe()]
 b.energy=15
 b.hand=cards.map(id=>({id,uid:b.nextUid++}))
 return s
}
function ready(s,i=0,target=null){
 const state=handState(s,i,target)
 assert.equal(typeof state.combo,'boolean')
 assert.equal(state.className.includes('combo-ready'),state.combo)
 assert.ok(!state.combo||state.available)
 return state.combo
}
const play=(s,index=0)=>act(s,{type:'play',index,target:0})

test('Прилив · деления, Усиление, Косяк и пробитие Блока',()=>{
 const s=fight('murloc','murlocStrike','quickFin','scoutRush','coralFang','mantaSkin'),b=s.battle
 assert.deepEqual(b.hand.map((_,i)=>ready(s,i)),[false,false,true,false,false])
 b.tide=1
 assert(ready(s,1))
 b.tide=2
 assert(ready(s))
 b.tide=0
 b.hand[3].handBuff=2
 b.hand[4].handBuff=2
 assert(!ready(s,3))
 assert(ready(s,4))
 b.enemies[0].block=10
 assert(ready(s,3))
})

test('Полный заказ · светится завершающий тип, второй заказ за ход не обещаем',()=>{
 const s=fight('keeper','strike','guard','openMic','feast')
 assert(!ready(s,2))
 play(s)
 assert(!ready(s,1))
 play(s)
 assert(ready(s))
 play(s)
 assert.equal(s.battle.orderTurn,s.battle.turn)
 assert(!ready(s))
})

test('Третья метка и Триплет загораются только при доступной цене',()=>{
 const s=fight('keeper','strike'),b=s.battle
 b.triplets.strike=1
 assert(!ready(s))
 b.hand[0].gold=true
 assert(ready(s))
 play(s)
 assert(b.hand[0].triplet)
 assert(ready(s))
 b.energy=0
 assert(!ready(s))
 assert.match(handState(s,0).className,/tired no-mana/)
})

test('Цепь до и после разряда, дополнительные звенья и отложенные эффекты',()=>{
 const s=fight('chrono','chronoGuard','circuitRun','chronoGuard','dueNow'),b=s.battle
 assert(!ready(s,1))
 play(s)
 assert(ready(s))
 assert(!ready(s,1))
 play(s,1)
 assert(ready(s,1))
 play(s)
 assert(!ready(s))
 b.status.delayedGuard=1
 assert(ready(s))
 b.plays=60
 assert(!ready(s))
})

test('Алхимик · живая допустимая цель, провокация, массовый эффект и защита от Коррозии',()=>{
 const s=fight('alchemist','catalyst','sting','feverBurst','bileShell','acidTip','outbreak')
 const [a]=s.battle.enemies,b=foe()
 s.battle.enemies.push(b)
 b.status.poison=3
 for(const i of [0,1,2]){
  assert(ready(s,i))
  assert(!ready(s,i,0))
  assert(ready(s,i,b))
 }
 a.status.taunt=1
 assert(!ready(s))
 assert(!ready(s,0,1))
 assert(ready(s,3,0))
 assert(ready(s,5,0))
 a.status.shield=1
 assert(ready(s,4))
 a.status.evade=1
 assert(!ready(s,4))
 b.hp=0
 assert(!ready(s,3))
 assert(!ready(s,5))
})

test('Пират · уязвимость, слабость, серии ударов, Дублоны и премии за Метку',()=>{
 const s=fight('pirate','pirateStrike','boardingParty','plankWalk','lastVerdict','doubleCross','roundShot'),b=s.battle
 const [a]=b.enemies
 b.doubloons=0
 assert(!ready(s,5))
 assert(!ready(s,1))
 play(s)
 assert(ready(s,0))
 assert(ready(s,4))
 assert(!ready(s,1))
 for(const key of ['weak','vuln']){
  a.status={[key]:1}
  assert(ready(s,1))
  assert(!ready(s,2))
 }
 a.status={blackMark:1}
 assert(ready(s,2))
 assert(ready(s,3))
})

test('Три вида снятия защиты · не путать Блок с Божественным щитом',()=>{
 const s=fight('pirate','chainShot','hookSwipe','glareWing','emp')
 const [a]=s.battle.enemies
 a.status.shield=1
 assert.deepEqual([0,1,2,3].map(i=>ready(s,i)),[false,false,true,false])
 a.block=4
 assert.deepEqual([0,1,2,3].map(i=>ready(s,i)),[true,true,true,true])
})

test('Облик, Выдержка, Ожог, порог Дыхания и Пикирование при половине ХП',()=>{
 const s=fight('dragon','dragonStrike','dragonGuard','galeNote','flipWing','nestEgg','fireTongue','cliffDrop','hotBellows'),b=s.battle
 const [a]=b.enemies
 assert(ready(s,0))
 assert(!ready(s,1))
 b.form='scale'
 assert(ready(s,1))
 for(const i of [0,2,3,4,5,6,7])assert(!ready(s,i))
 b.hand[4].age=1
 b.breathMeter=2
 a.status.burn=1
 a.hp=100
 for(const i of [2,3,4,5,6,7])assert(ready(s,i))
 assert(!ready(s,0))
 a.hp++
 assert(!ready(s,6))
 play(s,2)
 assert.equal(b.breathMeter,0)
 assert(!ready(s,2))
})

test('Дроны и Стая · запас, разборка, Перерождение, Эхо и пустое поле',()=>{
 const m=fight('mech','reserveCell','scrapJet','arcWelder')
 assert(ready(m,1))
 m.battle.drones=[]
 for(const i of [0,1,2])assert(!ready(m,i))
 m.battle.status.nextEnergy=2
 assert(ready(m,0))
 assert(ready(m,2))
 assert(!ready(m,1))
 const s=fight('pack','falseDeath','funeralPyre','rakingClaw')
 assert(!ready(s))
 s.battle.pack[0].reborn=true
 assert(ready(s,1))
 s.battle.status.rattleEcho=1
 assert(ready(s))
 play(s)
 assert(ready(s,1))
 s.battle.pack=[]
 assert(!ready(s))
})

test('Подсветка всех карт не меняет ни бой, ни журнал, ни генератор',()=>{
 for(const card of Object.values(CARDS)){
  const s=fight(card.hero==='all'?'keeper':card.hero,card.id,'guard')
  s.battle.enemies.push(foe())
  s.battle.enemies[1].status={burn:1,corrosion:2,blackMark:1}
  const before=structuredClone(s)
  assert.equal(handState(s,0).available,canPlay(s,0))
  for(const target of [0,1,null])ready(s,0,target)
  assert.deepEqual(s,before,card.id)
 }
})
