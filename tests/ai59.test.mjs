import test from 'node:test'
import assert from 'node:assert/strict'
import {act,available,createRun,intent,makeMap} from '../docs/js/engine.mjs'
import {facets} from '../docs/js/archon.mjs'
import {decideSecret} from './simulate_balance.mjs'

function fight(facet,...ids){
 const s=createRun({hero:'keeper',seed:'ai59',runId:'bot',date:'2026-12-27'})
 s.act=4;s.totalFloor=45;s.shards=['rest','shop','elite'];s.facet=facet
 makeMap(s)
 act(s,{type:'node',id:available(s)[0].id})
 s.potions=[]
 const b=s.battle
 b.hand=ids.map(id=>({id,uid:b.nextUid++}))
 b.energy=1
 return s
}

test('Бот завершает старый бой Хаоса «Черпаком монет» вместо обычного удара',()=>{
 const s=fight('chaos','strike','coinLadle'),boss=s.battle.enemies[0]
 delete s.facet
 delete boss.facet
 Object.assign(boss,{phase:2,hp:14})
 const move=decideSecret(s)
 assert.equal(s.battle.hand[move.index].id,'coinLadle')
 act(s,move)
 assert.ok(s.trueEnding&&s.won)
})

test('Бот завершает пару Зеркала только при угрозе щита',()=>{
 const s=fight('mirror','strike','guard'),b=s.battle,boss=b.enemies[0]
 b.mirrorLast='attack'
 b.block=100
 assert.equal(intent(s,boss).mirrorShield,1)
 const counter=decideSecret(s)
 assert.equal(counter.index,1)
 boss.step=facets.mirror.seq.findIndex(move=>move.startsWith('b'))
 assert.equal(intent(s,boss).type,'block')
 assert.equal(decideSecret(s).index,0)
})

test('В ход залпа Часов бот тратит третью энергию и ослабляет удар',()=>{
 const s=fight('clock','strike','dagger'),b=s.battle,boss=b.enemies[0]
 b.spent=2
 assert.equal(decideSecret(s).index,1)
 boss.step=2
 boss.status.timer=1
 const full=intent(s,boss)
 assert.equal(full.disarmed,false)
 act(s,decideSecret(s))
 assert.equal(b.spent,3)
 assert.ok(intent(s,boss).damage<full.damage)
})

test('Бот переключается с Призмы на Архонта, если Яд уже добивает спутника',()=>{
 const s=fight('prisms','strike'),prism=s.battle.enemies[1]
 assert.equal(decideSecret(s).target,1)
 prism.status.poison=prism.hp
 assert.equal(decideSecret(s).target,0)
})

test('Бот добивает Архонта, даже когда Призма жива',()=>{
 const s=fight('prisms','doorKick'),b=s.battle
 b.energy=2
 Object.assign(b.enemies[0],{phase:2,hp:19})
 const move=decideSecret(s)
 assert.equal(move.target,0)
 act(s,move)
 assert.ok(s.trueEnding&&s.won)
})
