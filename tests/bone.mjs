import test from 'node:test'
import assert from 'node:assert/strict'
import {act,available,createRun,EVENTS,intent} from '../docs/js/engine.mjs'
import {choreography} from '../docs/js/combat-fx.mjs'

const enemy=(id='goblin',scale=4)=>({id,step:0,hp:60,maxHp:60,status:{},phase:1,scale,block:0})
function enter(type='fight',hero='keeper'){
  const s=createRun({hero,seed:'bone',runId:'bone',date:'2026-03-19'})
  const node=available(s)[0]
  node.type=type
  act(s,{type:'node',id:node.id})
  if(type==='event')s.event.id='library'
  else Object.assign(s.battle,{status:{},block:0,enemies:[enemy()]})
  s.hp=3
  s.relics.push('bone')
  return s
}

function rescue(s,action={type:'end'}){
  const before=structuredClone(s)
  const fx=act(s,action),amount=Math.ceil(s.maxHp*.3)
  assert.equal(s.hp,amount)
  assert(!s.relics.includes('bone'))
  assert(s.log.includes('Заговорённая кость спасла от гибели! +'+amount+' ХП'))
  assert.deepEqual(fx.filter(e=>e.type==='revive'),[{type:'revive',target:'hero',value:amount,id:'bone',hp:amount}])
  assert.equal(fx.filter(e=>e.type==='relic'&&e.id==='bone').length,1)
  const losses=fx.filter(e=>e.type==='damage'&&e.target==='hero')
  assert.equal(losses.at(-1).hp,0)
  if(action.type==='choose'){
    assert.equal(s.phase,'event')
    assert(s.event.outcome.includes('Заговорённая кость спасла вас от гибели! +'+amount+' ХП'))
    assert.deepEqual(s.event.loot.filter(item=>item.id==='bone'),[{type:'relic',id:'bone',change:'removed'}])
    return fx
  }
  assert.equal(s.phase,'battle')
  assert.equal(s.battle.turn,before.battle.turn+1)
  assert(!s.battle.boneWard)
  assert(s.battle.hand.length>0&&s.battle.energy>0)
  const snapshot=structuredClone(fx)
  const plan=choreography({before,action,fx})
  assert.deepEqual(fx,snapshot)
  const events=plan.segments.flatMap(step=>step.timed)
  const revive=events.find(e=>e.type==='revive')
  const hit=events.find(e=>e.type==='damage'&&e.hp===0&&e.target==='hero')
  assert(revive.time-hit.time>=100)
  assert(plan.duration-revive.time>=700)
  for(const later of events.slice(events.indexOf(revive)+1))assert(later.time-revive.time>=700)
  return events
}

test('Кость спасает от одного удара ровно один раз и снимает защиту до следующей волны',()=>{
  const s=enter()
  rescue(s)
  assert.equal(s.hp,19)
  s.battle.enemies=[enemy()]
  const fx=act(s,{type:'end'})
  assert.equal(s.phase,'result')
  assert.equal(s.hp,0)
  assert(!fx.some(e=>e.type==='revive'))
})

test('Кость при 25 × 3 сохраняет 30% ХП, все замахи и ответ Шипами',()=>{
  const s=enter()
  s.battle.status.thorns=2
  s.battle.enemies=[enemy('raven',5)]
  assert.equal(intent(s,s.battle.enemies[0]).label,'25 × 3')
  const events=rescue(s)
  assert.equal(events.filter(e=>e.type==='swing').length,3)
  assert.equal(events.filter(e=>e.type==='damage'&&e.target==='hero').length,1)
  assert.equal(s.battle.enemies[0].hp,54)
})

test('Кость защищает от второго врага и Яда в начале хода, оба врага ходят',()=>{
  const s=enter()
  s.battle.enemies.push(enemy())
  s.battle.status.poison=22
  rescue(s)
  assert.deepEqual(s.battle.enemies.map(e=>e.step),[1,1])
  assert.equal(s.battle.status.poison,21)
})

for(const [cause,setup] of [
  ['Яд',b=>{b.skip=1;b.status.poison=30}],
  ['Кровотечение',b=>{b.status.bleed=8}],
  ['Скам',b=>{b.hand[0]={id:'scam',uid:200};b.status.bleed=30}]
]){
  test('Кость защищает от смертельного эффекта «'+cause+'» и последующего урона',()=>{
    const s=enter()
    setup(s.battle)
    rescue(s)
    s.battle.enemies=[enemy()]
    act(s,{type:'end'})
    assert.equal(s.phase,'result')
  })
}

test('Кость не расходуется, если удар полностью приняли щит, Блок или дух',()=>{
  for(const mode of ['shield','block','pack']){
    const s=enter('fight',mode==='pack'?'pack':'keeper')
    s.hp=1
    if(mode==='shield')s.battle.status.shield=1
    if(mode==='block')s.battle.block=100
    if(mode==='pack')s.battle.enemies=[enemy('rat',.25)]
    const fx=act(s,{type:'end'})
    assert(s.relics.includes('bone'))
    assert(!fx.some(e=>e.type==='revive'))
    assert.equal(s.hp,1)
    if(mode==='pack')assert(fx.some(e=>e.type==='intercept'))
  }
})

test('В Архиве клипов Кость спасает, исчезает из инвентаря и не отменяет награду',()=>{
  const s=enter('event')
  const size=s.deck.length
  rescue(s,{type:'choose',index:0})
  assert.equal(s.deck.length,size+1)
})

test('Два списания здоровья одного события не обходят защиту Кости',t=>{
  const s=enter('event')
  const option=EVENTS.library.options[0],original=option.effect
  t.after(()=>{option.effect=original})
  option.effect='hurt5 hurt40 cash7'
  const gold=s.gold
  const fx=rescue(s,{type:'choose',index:0})
  assert.equal(s.gold,gold+7)
  assert.equal(fx.filter(e=>e.type==='damage').length,1)
})
