import test from 'node:test'
import assert from 'node:assert/strict'
import {act,createRun,makeMap,ENEMIES,HEROES,intent} from '../docs/js/engine.mjs'
import {CLASSIC} from '../docs/js/biomes.mjs'
import {readyEnemy,updateClock} from '../docs/js/foes.mjs'

test('Отсчёт до залпа или побега совпадает с реальным ходом на каждом шаге обеих фаз',()=>{
 for(const foe of Object.values(ENEMIES)){
  if(!foe.clock&&foe.id!=='pickpocket')continue
  for(const [phase,script] of [[1,foe.seq],[2,foe.second]]){
   if(!script)continue
   const e={phase,step:0,status:{}}
   readyEnemy(e,foe)
   for(;e.step<script.length*3;e.step++){
    updateClock(e,foe)
    const now=e.step%script.length, t=e.status.timer
    assert.ok(t>=1&&t<=script.length,foe.id)
    const next=[...script.slice(now),...script.slice(0,now)]
    assert.match(next[t-1],/^[qx]/,foe.id)
    assert.ok(next.slice(0,t-1).every(move=>!/^[qx]/.test(move)),foe.id)
   }
  }
 }
})

test('Одна серия босса не отнимает всё максимальное здоровье ни у одного героя на 0–XV',()=>{
 for(const hero of Object.keys(HEROES))for(let ascension=0;ascension<=15;ascension++){
  for(const foe of Object.values(ENEMIES).filter(e=>e.type==='boss')){
   const id=foe.id
   const s=createRun({runId:'audit',seed:'boss-pressure',date:'2026-12-27',hero,ascension})
   s.act=foe.act
   s.biomes=CLASSIC.map((id,i)=>i===s.act-1?foe.biome:id)
   makeMap(s)
   const node=s.map.at(-1)
   node.bossId=id
   if(node.y>1)s.path=[s.map.find(n=>n.next.includes(node.id)).id]
   act(s,{type:'node',id:node.id})
   const e=s.battle.enemies[0]
   assert.equal(e.id,id)
   // Проверяем максимально опасный случай, когда уже есть и усиление, и Уязвимость.
   s.battle.status.vuln=2
   e.status.str=15
   for(const [phase,script] of [[1,foe.seq],[2,foe.second]]){
    e.phase=phase
    if(phase===2)Object.assign(e.status,foe.phaseTraits)
    let attacks=0
    for(e.step=0;e.step<script.length;e.step++){
     const plan=intent(s,e)
     if(plan.type!=='attack')continue
     attacks++
     assert.ok(plan.damage*plan.hits<s.maxHp,[hero,ascension,id,phase,e.step].join(' · '))
    }
    assert.ok(attacks>0,id)
   }
  }
 }
})
