import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,canChoose,EVENTS,RELICS,CARDS,canPlay,cardInfo} from '../docs/js/engine.mjs'

function encounter(id,n=0,special){
  const hero=special||['keeper','chrono','alchemist','mech','pack','pirate'][n%6]
  const s=createRun({runId:'event-'+n,date:'2026-12-26',seed:'event-loot-'+n,hero})
  const node=available(s)[0]
  node.type='event'
  act(s,{type:'node',id:node.id})
  assert.equal(s.event.outcome,null)
  assert.deepEqual(s.event.loot??[],[])
  s.event.id=id
  s.hp=42
  s.deck.push({id:'scam',gold:n%2===0})
  return s
}
const entry=(c,change)=>({type:'card',id:c.id,change,gold:c.gold})
const reload=s=>JSON.parse(JSON.stringify(s))

// Независимо от описания события сравниваем предметы по ссылкам карт,
// чтобы различить улучшение экземпляра, удаление и повторную выдачу.
function choose(s,index){
  const context=s.event.id+' '+index+' '+s.seed
  assert(canChoose(s,index),context)
  const before=new Map(s.deck.map(c=>[c,c.gold]))
  const oldPotions=s.potions.slice(),oldRelics=s.relics.slice()
  act(s,{type:'choose',index})
  if(s.phase==='battle'){
    const challenge=EVENTS[s.event.id].options[index].effect.includes('challenge')
    if(!challenge)assert.equal(s.event.id,'gladiator')
    assert(s.battle.gladiator)
    assert.equal(s.battle.enemies.length,1)
    assert(s.history.at(-1).gladiator)
    s.battle.status.str=250
    for(let n=0;s.phase==='battle'&&n<5;n++){
      const index=s.battle.hand.findIndex((c,j)=>canPlay(s,j)&&cardInfo(c).type==='attack')
      act(s,index<0?{type:'end'}:{type:'play',index,target:0})
    }
    assert.equal(s.phase,'event')
    assert.equal(s.stats.fights,1)
    const added=s.event.loot.filter(item=>item.change==='added')
    const expected=challenge?['card','relic']:['card','card']
    if(added[1]?.id==='potionBag')expected.push('potion')
    assert.deepEqual(added.map(item=>item.type),expected,context)
  }
  const {loot,outcome}=s.event
  assert(Array.isArray(loot),context)
  assert(outcome.length>0,context)
  const upgraded=[],changes=[]
  for(const [c,gold] of before){
    if(!s.deck.includes(c))changes.push(entry({id:c.id,gold},'removed'))
    else if(!gold&&c.gold)upgraded.push(entry(c,'upgraded'))
  }
  for(const c of s.deck)if(!before.has(c))changes.push(entry(c,'added'))
  const relics=s.relics.filter(id=>!oldRelics.includes(id)).map(id=>({type:'relic',id,change:'added'}))
  const removed=oldRelics.filter(id=>!s.relics.includes(id)).map(id=>({type:'relic',id,change:'removed'}))
  const spent=EVENTS[s.event.id].options[index].effect.includes('drink')?1:0
  const kept=oldPotions.slice(spent)
  const potions=oldPotions.slice(0,spent).map(id=>({type:'potion',id,change:'removed'}))
  potions.push(...s.potions.slice(kept.length).map(id=>({type:'potion',id,change:'added'})))
  assert.deepEqual(s.potions.slice(0,kept.length),kept)
  const normalize=list=>list.map(x=>JSON.stringify([x.type,x.id,x.change,x.gold])).sort()
  assert.deepEqual(normalize(loot),normalize([...removed,...relics,...upgraded,...changes,...potions]),context)
  const start=loot.findIndex(x=>x.change==='upgraded'),stop=start+upgraded.length
  if(upgraded.length&&relics.length===0){
    assert(outcome.includes(loot.slice(start,stop).map(x=>CARDS[x.id].name).join(', ')),context)
  }
  return loot
}

test('Добыча совпадает с инвентарём во всех событиях, включая развилки, отказ, потерю предмета и пустую награду',()=>{
  for(const {id,options} of Object.values(EVENTS)){
    for(const [i,opt] of options.entries()){
      const paths=new Set()
      for(let n=0;n<24;n++){
        const s=encounter(id,n,opt.hero)
        const loot=choose(s,i)
        if(!opt.effect)assert.deepEqual(loot,[])
        paths.add(JSON.stringify([s.gold,s.hp,s.maxHp,loot.map(x=>x.type+x.change)]))
      }
      if(opt.effect.includes('|'))assert(paths.size>=2,id+' '+i)
    }
  }
})

test('Наковальня улучшает только доступные карты, оба Инея остаются в списке после реликвии',()=>{
  for(const count of [0,1,2]){
    const s=encounter('ice')
    s.relics=Object.keys(RELICS).filter(id=>id!=='anvil')
    s.deck.forEach((c,i)=>c.gold=i>=count)
    const frost=entry({id:'frostbite',gold:false},'added')
    assert.deepEqual(choose(s,0),[
      {type:'relic',id:'anvil',change:'added'},
      ...Array.from({length:count},()=>entry({id:'strike',gold:true},'upgraded')),
      frost,frost
    ])
  }
})

test('Перезагрузка до и после выбора сохраняет порядок добычи. Нельзя повторно выбрать даже другой вариант',()=>{
  for(const {id,options} of Object.values(EVENTS)){
    for(const i of options.keys()){
      const s=encounter(id,i,options[i].hero),other=reload(s)
      const loot=choose(s,i)
      assert.deepEqual(choose(other,i),loot)
      const restored=reload(s)
      assert.deepEqual(restored.event,s.event)
      for(const index of options.keys()){
        assert.equal(canChoose(restored,index),false)
        assert.throws(()=>act(restored,{type:'choose',index}))
      }
      assert.deepEqual(restored,s)
      act(restored,{type:'continue'})
      assert.equal(restored.event,null)
      assert.equal(restored.phase,'map')
    }
  }
})

test('Недоступная покупка не показывает добычу и не выдаёт первую часть награды',()=>{
  const s=encounter('auction')
  s.potions=['mana','life','fire']
  const before=reload(s)
  assert.equal(canChoose(s,0),false)
  assert.throws(()=>act(s,{type:'choose',index:0}))
  assert.deepEqual(s,before)
  assert.deepEqual(choose(s,1),[])
})

test('Меловая кость расходуется раньше выдачи карты, смертельная потеря без неё завершает забег',()=>{
  const s=encounter('library')
  s.hp=3
  const mortal=reload(s)
  s.relics.push('bone')
  act(s,{type:'choose',index:0})
  assert(s.hp>0&&!s.relics.includes('bone'))
  assert.equal(CARDS[s.deck.at(-1).id].rarity,'epic')
  assert.deepEqual(s.event.loot,[{type:'relic',id:'bone',change:'removed'},entry(s.deck.at(-1),'added')])
  const count=mortal.deck.length
  act(mortal,{type:'choose',index:0})
  assert.equal(mortal.phase,'result')
  assert.equal(mortal.event,null)
  assert.equal(mortal.deck.length,count)
})
