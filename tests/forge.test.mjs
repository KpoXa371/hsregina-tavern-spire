import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,cardInfo} from '../docs/js/engine.mjs'

function campfire(){
 const s=createRun({hero:'keeper',seed:'forge',date:'2026-12-27',runId:'forge'})
 s.path=['a1f1x0','a1f2x0']
 s.history=s.path.map(id=>({id,type:s.map.find(n=>n.id===id).type}))
 s.floor=s.totalFloor=2
 act(s,{type:'node',id:available(s).find(n=>n.type==='rest').id})
 assert.equal(s.phase,'rest')
 return s
}

test('Привал показывает обе версии без изменения колоды и сохраняет именно обещанное улучшение',()=>{
 const s=campfire(),index=s.deck.findIndex(c=>c.id==='toast')
 const before=structuredClone(s)
 const original=cardInfo(s.deck[index])
 const preview=cardInfo({...s.deck[index],gold:true})
 assert.deepEqual(s,before)
 assert.deepEqual([original.cost,original.desc],[2,'+7 Блока. +1 Силы.'])
 assert.deepEqual([preview.cost,preview.desc],[1,'+12 Блока. +2 Силы.'])
 act(s,{type:'forge',index})
 const saved=JSON.parse(JSON.stringify(s))
 assert.equal(saved.phase,'map')
 assert.deepEqual([saved.hp,saved.gold,saved.path],[before.hp,before.gold,before.path])
 before.deck[index].gold=true
 assert.deepEqual(saved.deck,before.deck)
 assert.deepEqual(cardInfo(saved.deck[index]),preview)
 assert.throws(()=>act(saved,{type:'forge',index}))
})

test('У одинаковых карт куется только выбранная копия, повторная ковка ★ недоступна',()=>{
 const s=campfire()
 assert.equal(s.deck[0].id,s.deck[1].id)
 act(s,{type:'forge',index:1})
 assert.equal(s.deck[0].gold,false)
 assert.equal(s.deck[1].gold,true)
 const next=campfire()
 next.deck=s.deck
 const before=structuredClone(next.deck)
 assert.throws(()=>act(next,{type:'forge',index:1}),/Выберите обычную карту/)
 assert.equal(next.phase,'rest')
 assert.deepEqual(next.deck,before)
})
