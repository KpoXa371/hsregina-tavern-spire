import test from 'node:test'
import assert from 'node:assert/strict'
import {act,available,canTarget,createRun,ENEMIES,intent,makeMap} from '../docs/js/engine.mjs'
import {facetFor,facets} from '../docs/js/archon.mjs'
import {defenseForecast,forecast,planFor} from '../docs/js/forecast.mjs'

const seeds={chaos:'a',mirror:'b',clock:'c',prisms:'f'}
function gate(facet,ascension=0){
 const s=createRun({seed:seeds[facet],hero:'keeper',ascension,runId:'facet-test',date:'2026-01-02'})
 s.act=4;s.totalFloor=ascension===15?46:45;s.shards=['rest','shop','elite']
 makeMap(s)
 return s
}
function enter(s){
 act(s,{type:'node',id:available(s)[0].id})
 return s
}
function play(s,id,target=0){
 const b=s.battle
 b.hand.unshift({id,uid:b.nextUid++})
 return act(s,{type:'play',index:0,target})
}
function next(s){
 s.battle.block=500
 return act(s,{type:'end'}).find(f=>f.type==='enemy'&&f.target===0).plan
}
const reload=s=>JSON.parse(JSON.stringify(s))

test('Один сид даёт общую Грань всем героям, в том числе в Забеге дня',()=>{
 assert.deepEqual(Object.keys(facets).sort(),Object.keys(seeds).sort())
 for(const [facet,seed] of Object.entries(seeds)){
  const normal=gate(facet)
  assert.equal(normal.facet,facet)
  for(const hero of ['chrono','pack','dragon']){
   const daily=createRun({seed,hero,mode:'daily',date:'2026-01-02'})
   assert.equal(facetFor(daily),facet)
  }
  const copy=enter(reload(normal))
  assert.equal(copy.battle.enemies[0].id,'archon')
  assert.equal(copy.battle.enemies[0].facet,facet)
  assert.equal(facetFor(reload(copy)),facet)
  assert.deepEqual(copy,enter(normal))
 }
})

test('Старый поход и старый бой без Грани сохраняют классический цикл Хаоса',()=>{
 const old=gate('prisms')
 delete old.facet
 assert.equal(facetFor(old),'chaos')
 enter(old)
 assert.equal(old.battle.enemies.length,1)
 const classic=reload(old)
 delete old.battle.enemies[0].facet
 assert.equal(facetFor(old),'chaos')
 for(const phase of [1,2]){
  for(const s of [old,classic])Object.assign(s.battle.enemies[0],{phase,step:0})
  const cycle=phase===1?ENEMIES.archon.seq:ENEMIES.archon.second
  for(let i=0;i<cycle.length;i++)assert.deepEqual(next(old),next(classic))
 }
})

test('Все Грани сохраняют слои, молнию, Сбой вероятности и переход в фазу II',()=>{
 for(const facet in seeds){
  const s=enter(gate(facet,4)),b=s.battle,e=b.enemies[0]
  assert.equal(intent(s,0).rider.name,'Сбой вероятности')
  assert.equal(intent(s,0).rider.status,'poison')
  const amount=Math.ceil(.016*e.maxHp)
  b.energy=12
  for(let i=0;i<4;i++)play(s,'guard')
  assert.equal(e.block,amount)
  s.potions=['thunder']
  act(s,{type:'potion',index:0})
  assert.equal(e.block,0)
  assert.equal(e.maxHp-e.hp,16)
  e.hp=Math.floor(e.maxHp/2)+1
  play(s,'strike')
  assert.equal(e.phase,2)
  assert.equal(e.status.shield,1)
  assert.equal(e.status.ritual,2)
  assert.equal(e.layers,1)
  const copy=reload(s)
  for(const current of [s,copy]){
   play(current,'guard');play(current,'guard')
   assert.equal(current.battle.interference,1)
   assert.equal(current.battle.enemies[0].block,amount)
  }
  assert.deepEqual(s,copy)
 }
})

test('Зеркало снимает бонус за Атаку рядом с Навыком в любом порядке, но не через Талант',()=>{
 for(const pair of [['strike','guard'],['guard','strike'],['strike','fervor','guard'],['guard','guard']]){
  const s=enter(gate('mirror')),b=s.battle,e=b.enemies[0]
  const counter=pair.length===2&&pair[0]!==pair[1]
  b.energy=5
  assert.equal(planFor(s,e).mirrorShield,1)
  for(const id of pair)play(s,id)
  const plan=planFor(s,e)
  assert.equal(plan.mirrorBroken,counter)
  assert.equal(plan.extras.some(extra=>extra.effect==='shield'),!counter)
  assert.equal(next(s).label,plan.label)
  assert.equal(!!e.status.shield,!counter)
  assert.equal(b.mirrorLast,undefined)
  assert.equal(!!b.mirrorBroken,false)
 }
})

test('Часы считают действия врага. Пропуск замораживает отсчёт. Три потраченные энергии ослабляют залп',()=>{
 const s=enter(gate('clock')),b=s.battle,e=b.enemies[0]
 assert.equal(e.status.timer,3)
 assert.equal(planFor(s,e).timer,3)
 b.skip=1
 assert.equal(planFor(s,e).type,'skip')
 act(s,{type:'end'})
 assert.equal(e.status.timer,3)
 next(s)
 assert.equal(planFor(s,e).timer,2)
 next(s)
 assert.equal(planFor(s,e).timer,1)
 b.energy=5
 play(s,'guard');play(s,'strike')
 const full=planFor(s,e)
 assert.equal(full.disarmed,false)
 assert.match(full.label,/Залп/)
 play(s,'guard')
 const reduced=planFor(s,e)
 assert.equal(reduced.disarmed,true)
 assert.ok(reduced.damage<=full.damage*.6&&reduced.damage>0)
 assert.equal(b.energy,2)
 const before=reload(s)
 const predicted=defenseForecast(s)
 assert.deepEqual(s,before)
 const attack=act(s,{type:'end'}).find(f=>f.type==='enemy').plan
 assert.equal(attack.label,reduced.label)
 assert.equal(predicted.attackDamage+predicted.blocked,reduced.damage*reduced.hits)
 assert.equal(e.status.timer,3)
})

test('Смена фазы от Яда заранее меняет прогноз Зеркала и ускоряет Часы',()=>{
 for(const facet in seeds){
  const s=enter(gate(facet)),b=s.battle,e=b.enemies[0]
  e.hp=Math.floor(e.maxHp/2)+1
  e.status.poison=2
  const old=reload(s)
  const plan=planFor(s,e)
  assert.deepEqual(s,old)
  assert.equal(next(s).label,plan.label)
  assert.equal(e.phase,2)
  if(facet==='mirror'){
   assert.equal(plan.mirrorShield,undefined)
   assert.equal(e.status.shield,1)
  }
  if(facet==='clock'){
   assert.equal(plan.timer,2)
   assert.equal(planFor(s,e).timer,1)
   assert.equal(e.status.timer,1)
  }
  if(facet==='prisms')assert.equal(b.enemies.length,3)
 }
})

test('Прогноз показывает каждое действие полного цикла в обеих фазах',()=>{
 for(const facet in seeds){
  const s=enter(gate(facet,4)),b=s.battle,e=b.enemies[0]
  for(const key of ['seq','second']){
   if(key==='second'){
    e.hp=Math.floor(e.maxHp/2)+1
    delete e.status.shield
    s.potions=['thunder']
    act(s,{type:'potion',index:0})
    assert.equal(e.phase,2)
   }
   const cycle=facets[facet][key]||ENEMIES.archon[key]
   for(const [i,move] of cycle.entries()){
    const plan=planFor(s,e)
    assert.equal(!!plan.rider,i===0)
    assert.doesNotMatch(plan.label+plan.desc,/NaN|undefined/)
    if(facet==='clock'){
     assert.equal(plan.timer,e.status.timer)
     assert.equal(plan.timer===1,move.startsWith('q'))
    }
    const actual=next(s)
    assert.equal(actual.label,plan.label)
    assert.equal(actual.damage,plan.damage)
    if(plan.type==='block')assert.equal(e.block,plan.block)
   }
  }
 }
})

test('Призма добавляет Блок Архонту. Гибель даёт один Запас и снимает один щит',()=>{
 const s=enter(gate('prisms')),b=s.battle,[boss,prism]=b.enemies
 const classic=enter(gate('chaos')).battle.enemies[0]
 for(const key of ['maxHp','attackLimit','scale'])assert.equal(boss[key],classic[key])
 assert.equal(prism.id,'prism')
 assert.equal(ENEMIES.prism.type,'companion')
 const plan=planFor(s,prism)
 assert.equal(plan.gift,'block')
 assert.equal(plan.ally,0)
 assert.equal(plan.symbol,'block')
 next(s)
 assert.equal(boss.block,plan.value)
 boss.status.shield=2
 prism.hp=4
 b.hand[0]={id:'strike',uid:b.nextUid++}
 const copy=reload(s)
 assert.ok(forecast(s,0,-1,1)[1].lethal)
 assert.deepEqual(s,copy)
 act(s,{type:'play',index:0,target:1})
 assert.equal(boss.status.shield,1)
 assert.equal(b.status.nextEnergy,1)
 assert(!canTarget(s,1))
 next(s)
 assert.equal(b.energy,4)
 assert.equal(boss.block,0)
})

test('Архонт вызывает вторую Призму после удара. Победа не требует добивать спутников',()=>{
 const s=enter(gate('prisms')),b=s.battle,[boss,first]=b.enemies
 boss.hp=Math.floor(boss.maxHp/2)+1
 s.potions=['thunder']
 act(s,{type:'potion',index:0})
 const second=b.enemies[2]
 assert.equal(second.id,'prism')
 assert.equal(first.hp,first.maxHp-16)
 assert.equal(second.hp,second.maxHp)
 assert.equal(boss.phase,2)
 boss.hp=1;delete boss.status.shield
 const kills=s.stats.kills
 play(s,'strike')
 assert.equal(first.hp+second.hp,0)
 assert.equal(s.stats.kills,kills+1)
 assert.equal(b.status.nextEnergy,undefined)
 assert.ok(s.trueEnding&&s.won)
})

test('Смертельный Яд на Архонте отменяет намерения обеих Призм',()=>{
 const s=enter(gate('prisms')),b=s.battle,boss=b.enemies[0]
 boss.hp=Math.floor(boss.maxHp/2)+1
 play(s,'strike')
 boss.hp=2
 boss.status.poison=3
 assert.equal(planFor(s,boss).type,'poison')
 assert.deepEqual(b.enemies.slice(1).map(e=>planFor(s,e).type),['skip','skip'])
 const effects=act(s,{type:'end'})
 assert.deepEqual(effects.filter(f=>f.type==='enemy').map(f=>f.target),[0])
 assert.equal(b.status.nextEnergy,undefined)
 assert.ok(s.trueEnding&&s.won)
})
