import test from 'node:test'
import assert from 'node:assert/strict'
import {decide} from './simulate_balance.mjs'
import {squad} from './squad-cases.mjs'
import {act,createRun,available,HEROES,intent} from '../docs/js/engine.mjs'

test('Бот фокусирует атакующего, а при наличии массовой атаки бьёт весь отряд',()=>{
 const s=squad(1,'elite',3),b=s.battle
 s.potions=[]
 for(const e of b.enemies)Object.assign(e,{hp:60,maxHp:60,status:{},block:0})
 b.enemies.reverse()
 const attacks=()=>b.enemies.map(e=>intent(s,e).type==='attack')
 const support=attacks().indexOf(false)
 assert(support>=0)
 b.enemies.unshift(...b.enemies.splice(support,1))
 b.hand=[{id:'strike',gold:false,uid:0}]
 const first=decide(s)
 assert.equal(first.type,'play')
 assert(attacks()[first.target])
 b.hand.push({id:'slice',gold:false,uid:1})
 assert.equal(decide(s).index,1)
})

test('Бот выбирает гостинец, платит за ролл из излишка и бережёт последние монеты',()=>{
 for(const hero in HEROES){
  const s=createRun({hero,seed:'roadBot',roadGift:true})
  const action=decide(s)
  assert.equal(action.type,'gift')
  act(s,action)
  const n=available(s)[0]
  n.type='shop'
  act(s,{type:'node',id:n.id})
  for(const slot of s.shop.items)slot.sold=true
  s.shop.items.find(g=>g.type==='potion').sold=false
  s.gold=20
  assert.notEqual(decide(s).type,'reroll')
  s.gold=180
  assert.equal(decide(s).type,'reroll')
  act(s,decide(s))
  assert.equal(s.gold,160)
 }
})
