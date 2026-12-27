import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available} from '../docs/js/engine.mjs'
import {decide} from './simulate_balance.mjs'

const cards=ids=>ids.map(id=>({id}))
function fight(hero,...ids){
  const s=createRun({hero,seed:'pairs',runId:'duos',date:'2026-12-27'})
  act(s,{type:'node',id:available(s)[0].id})
  s.potions=[]
  const b=s.battle
  b.hand=ids.map(id=>({id,uid:b.nextUid++}))
  b.enemies=[{id:'rat',status:{},hp:100,maxHp:200,block:0,phase:1,step:0,scale:1}]
  return s
}

test('Бот выбирает защищённую цель для Коррозии и Срыва защиты, учитывая провокацию',()=>{
  for(const [hero,id] of [['alchemist','acidApron'],['dragon','ironFeather']]){
    const s=fight(hero,id), enemies=s.battle.enemies
    enemies.push({...enemies[0],hp:150,block:8,status:{str:2,shield:1}})
    assert.equal(decide(s).target,1)
    enemies[0].status.taunt=1
    assert.equal(decide(s).target,0)
  }
})

test('Бот учитывает размер скидки Розыгрыша, Парадокс и полную орбиту',()=>{
  const s=fight('keeper','sprint','raffle','fervor')
  s.battle.energy=0
  assert.equal(decide(s).index,0)
  s.battle.hand[1].gold=true
  assert.equal(decide(s).index,1)
  const chrono=fight('chrono','rewoundDart','echoNote')
  assert.equal(decide(chrono).index,1)
  const mech=fight('mech','hullbot','copperCloud')
  mech.battle.drones=Array.from({length:5},()=>({type:'guard',power:2}))
  assert.equal(decide(mech).index,1)
})

test('Бот предпочитает Записку из завтра при наличии атаки от Парадокса',()=>{
  const s={phase:'reward',hero:'chrono',reward:{cards:cards(['replay','echoNote'])},deck:[],relics:[]}
  assert.deepEqual(decide(s),{type:'take',index:0})
  s.deck.push({id:'rewoundDart'})
  assert.deepEqual(decide(s),{type:'take',index:1})
})
