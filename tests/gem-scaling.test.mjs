import test from 'node:test'
import assert from 'node:assert/strict'
import {CARDS,act,cardInfo,available,createRun} from '../docs/js/engine.mjs'
import {restoreLimits} from '../docs/js/combat-limits.mjs'
import {battle} from './stress-builds.mjs'

const read=parts=>parts.map(p=>p.text).join('')
const give=(s,id,gold=false)=>({id,gold,uid:s.battle.nextUid++})
function inspect(s,c){
 const saved=structuredClone(s)
 const info=cardInfo(c,s,s.battle.enemies[0])
 assert.deepEqual(s,saved)
 assert.equal(read(info.parts),info.desc)
 return info
}
function cast(s,c){
 s.battle.hand.unshift(c)
 act(s,{type:'play',index:0,target:0})
}

test('Восстановление боя v5.3 · Огранка 28, ход 11 и 731 Ловкости не превращают помехи в источник брони',()=>{
 const old=battle('alchemist')
 old.battle.turn=11
 Object.assign(old.battle.status,{str:731,dex:731,enrich:28})
 for(const def of Object.values(CARDS)){
  if(!['status','curse'].includes(def.type)||!def.ops.some(([key])=>key==='block'))continue
  for(const gold of [false,true]){
   const s=JSON.parse(JSON.stringify(old)),b=s.battle
   restoreLimits(b)
   assert.deepEqual(b,old.battle)
   const card=give(s,def.id,gold),n=def.ops.find(([key])=>key==='block')[gold?2:1]
   const info=inspect(s,card)
   assert(info.desc.includes('+'+n+' Блока'))
   if(info.briefParts)assert(read(info.briefParts).includes('+'+n+' Блока'))
   assert(!info.parts.some(p=>p.change>0))
   cast(s,card)
   assert.equal(b.block,n)
   cast(s,give(s,'guard'))
   assert.equal(b.block,n+731+CARDS.guard.ops[0][1])
   assert.equal(b.status.dex,731)
  }
 }
})

test('20 Самоцветов с Огранкой 28 дают 590 Силы на ходу, но оставляют только 30 Силы и 0 Ловкости',()=>{
 const s=battle('alchemist'),b=s.battle
 b.status.enrich=28
 b.turn=11
 for(let i=0;i<20;i++){
  const gold=!!(i%2),c=give(s,'gem',gold)
  const info=inspect(s,c),base=gold?2:1,block=gold?35:33
  for(const text of [info.desc,read(info.briefParts)]){
   assert(text.includes('+'+base+' Силы'))
   assert(text.includes('+28 '))
   assert(text.includes('+'+block+' Блока'))
   assert.doesNotMatch(text,/Ловкост/)
  }
  assert(info.desc.includes('Силы до конца боя. +28 Силы до конца хода'))
  assert.deepEqual(info.parts.filter(p=>p.change>0).map(p=>Number(p.text)),[28,block])
  cast(s,c)
  assert.equal(b.status.dex??0,0)
 }
 assert.equal(b.status.str,590)
 assert.equal(b.block,680)
 assert.equal(b.gems,20)
 assert.equal(b.gemStrength,560)
 act(s,{type:'end'})
 assert.equal(b.status.str,30)
 assert.equal(b.gemStrength,undefined)
 assert.equal(b.block,0)
 assert.equal(b.status.enrich,28)
 assert.equal(b.status.dex??0,0)
 cast(s,give(s,'guard'))
 assert.equal(b.block,CARDS.guard.ops[0][1])
})

test('Алый залп учитывает Огранку после первого камня, Ловкость и разовый бонус реликвии',()=>{
 const s=battle('alchemist'),b=s.battle
 s.relics.push('keep')
 Object.assign(b.status,{enrich:28,prism:2,dex:3})
 b.hand=[give(s,'gem'),give(s,'gem',true),give(s,'gem')]
 const salvo=give(s,'rubySalvo')
 const expected=(5+28+3+4)+(7+30+3)+(5+30+3)
 assert(inspect(s,salvo).desc.includes('+'+expected+' Блока'))
 cast(s,salvo)
 assert.equal(b.block,expected)
 assert.equal(b.status.str,29+32+31)
 assert.equal(b.status.enrich,30)
 assert.equal(b.status.dex,3)
 assert.equal(b.gemStrength,88)
 act(s,{type:'end'})
 assert.equal(b.status.str,4)
 assert.equal(b.status.enrich,30)
})

test('Игровые повторы удваивают эффекты, помехи получают бонус Бастиона лишь однажды',()=>{
 for(const [id,n] of [['gem',2*(5+14+9)+4],['frostbite',2*2+4],['crownBurden',2*3+4]]){
  const s=battle('alchemist'),b=s.battle
  s.relics.push('keep')
  Object.assign(b.status,{enrich:14,dex:9,duplicate:1})
  const c=give(s,id),info=inspect(s,c)
  assert(info.desc.includes((n/2+2)+' → '+(n/2-2)),info.desc)
  cast(s,c)
  assert.equal(b.status.dex,9)
  if(id==='gem'){
   assert.equal(b.status.str,30)
   assert.equal(b.block,n)
   act(s,{type:'end'})
   assert.equal(b.status.str,2)
   continue
  }
  assert.equal(b.block,n)
 }
})

test('Огранка на 11-м ходу сохраняется при перезагрузке, но её Сила истекает даже при пропуске врагов',()=>{
 const s=battle('alchemist'),b=s.battle
 b.turn=11
 Object.assign(b.status,{enrich:28,str:9})
 const oldHit=()=>inspect(s,give(s,'strike')).desc
 const start=oldHit()
 cast(s,give(s,'gem',true))
 assert.notEqual(oldHit(),start)
 assert.equal(b.status.str,39)
 // Зелье после камня тоже должно остаться после смены хода.
 s.potions=['rage']
 act(s,{type:'potion',index:0})
 b.skip=1
 const restored=JSON.parse(JSON.stringify(s)),copy=restored.battle
 restoreLimits(copy)
 assert.equal(copy.gemStrength,28)
 assert.equal(copy.status.str,42)
 act(restored,{type:'end'})
 assert.equal(copy.status.str,14)
 assert.equal(copy.status.enrich,28)
 assert.equal(copy.turn,12)
 assert.equal(copy.gemStrength,undefined)
 cast(restored,give(restored,'gem'))
 assert.equal(copy.status.str,43)
 act(restored,{type:'end'})
 assert.equal(copy.status.str,15)
})

test('Гранатовый трон даёт золотой камень на первом и третьем ходу, не на втором',()=>{
 const s=createRun({hero:'alchemist',seed:'scarlet-gold'})
 s.relics.push('scarlet')
 act(s,{type:'node',id:available(s)[0].id})
 const b=s.battle
 b.enemies=[{id:'goblin',hp:10000,maxHp:10000,status:{},step:0,phase:1,scale:1,block:0}]
 assert.equal(b.status.prism,1)
 for(const turn of [1,2,3]){
  const gems=b.hand.filter(c=>c.id==='gem')
  assert.equal(gems.length,turn%2)
  if(gems.length){
   assert.equal(gems[0].gold,true)
   act(s,{type:'play',index:b.hand.indexOf(gems[0])})
  }
  act(s,{type:'end'})
 }
 assert.equal(b.status.str,4)
 assert.equal(b.status.enrich,2)
})
