import test from 'node:test'
import assert from 'node:assert/strict'
import {act,available,canChoose,createRun,potionSlots,POTIONS} from '../docs/js/engine.mjs'
import {fullBelt,potionReward} from '../docs/js/potion-belt.mjs'

function enter(ascension,type='fight',free=false,seed='belt-2'){
  const s=createRun({hero:'keeper',seed,ascension,runId:'belt',date:'2026-12-26'})
  if(ascension===1)s.relics.push('potionBag')
  s.potions=['mana','divine','fire','life'].slice(0,potionSlots(s)-Number(free))
  const node=available(s)[0]
  node.type=type
  act(s,{type:'node',id:node.id})
  if(type==='fight'){
    s.battle.enemies[0].hp=1
    s.battle.hand[0]={id:'strike',gold:false,uid:s.battle.hand[0].uid}
    act(s,{type:'play',index:0,target:0})
    assert.equal(s.phase,'reward')
  }
  return s
}

function render(s,view=potionReward){
  const before=structuredClone(s)
  const html=view(s)
  assert.deepEqual(s,before,'Просмотр пояса изменил забег')
  return html
}

for(const [ascension,n] of [[0,3],[11,2],[1,4]]){
  test('Полный пояс '+n+'/'+n+' в награде. Осмотр и замена каждого слота ровно один раз',()=>{
    const s=enter(ascension)
    const {lostPotion:found,cards}=s.reward
    assert.ok(found&&!s.potions.includes(found))
    assert.equal(s.reward.potion,null)
    const html=render(s)
    assert.ok(html.includes('ПОЯС ЗЕЛИЙ ПОЛОН ('+n+' / '+n+')'))
    assert.ok(html.includes(POTIONS[found].name)&&html.includes(POTIONS[found].desc))
    assert.equal(html.match(/class="swap-choice"/g)?.length,n)
    for(const [index,id] of s.potions.entries()){
      assert.ok(html.includes('data-a="potion:'+index+'"'))
      assert.ok(html.includes('data-a="discardPotion:'+index+'"'))
      assert.ok(html.includes('Заменить «'+POTIONS[id].name+'» на «'+POTIONS[found].name+'»'))
      const copy=JSON.parse(JSON.stringify(s))
      act(copy,{type:'discardPotion',index})
      assert.deepEqual(copy.potions,[...s.potions.filter((_,i)=>i!==index),found])
      assert.equal(copy.reward.lostPotion,null)
      assert.equal(copy.reward.potion,found)
      assert.deepEqual(copy.reward.cards,cards)
      const done=render(copy)
      assert.ok(done.includes(POTIONS[found].name))
      assert.match(done,/Зелье добавлено на пояс/)
      assert.doesNotMatch(done,/lost-potion|discardPotion|belt-warning/)
      act(copy,{type:'take',index:0})
      assert.equal(copy.deck.at(-1).id,cards[0].id)
      assert.equal(copy.potions.filter(p=>p===found).length,1)
    }
  })

  test('Автоподбор в свободный слот и победа без зелья при лимите '+n,()=>{
    const s=enter(ascension,'fight',true)
    assert.equal(s.potions.length,n)
    assert.equal(s.potions.at(-1),s.reward.potion)
    assert.equal(s.reward.lostPotion,null)
    assert.match(render(s),/Зелье добавлено на пояс/)
    assert.equal(render(enter(ascension,'fight',false,'belt-1')),'')
  })

  for(const type of ['event','shop']){
    test((type==='event'?'Событие':'Лавка')+' при лимите '+n+'. Освобождение места снимает предупреждение',()=>{
      const s=enter(ascension,type)
      if(type==='event')s.event.id='coupon'
      const action=type==='event'?{type:'choose',index:1}:{type:'buy',index:s.shop.items.findIndex(g=>g.type==='potion')}
      if(type==='event')assert.equal(canChoose(s,1),false)
      assert.ok(render(s,fullBelt).includes('ПОЯС ЗЕЛИЙ ПОЛОН ('+n+' / '+n+')'))
      const before=structuredClone(s)
      assert.throws(()=>act(s,action))
      assert.deepEqual(s,before)
      act(s,{type:'discardPotion',index:0})
      assert.equal(render(s,fullBelt),'')
      if(type==='event')assert.equal(canChoose(s,1),true)
      act(s,action)
      assert.equal(s.potions.length,n)
      assert.match(render(s,fullBelt),/belt-warning/)
    })
  }
}
