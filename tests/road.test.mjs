import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,CARDS,HEROES,POTIONS,potionSlots} from '../docs/js/engine.mjs'
import {sendFeedback} from '../docs/js/telegram.mjs'

const run=(options={})=>createRun({hero:'keeper',seed:'parcel',runId:'g',date:'2026-12-27',...options})

test('У новичка и в ежедневной игре нет гостинцев. Начальные карта и маршруты не зависят от льготы',()=>{
 const first=run(),later=run({roadGift:true})
 assert.equal(first.phase,'map')
 assert.deepEqual(run({mode:'daily',roadGift:true}),run({mode:'daily'}))
 assert.throws(()=>act(first,{type:'gift',index:0}))
 assert.deepEqual(later.map,first.map)
 assert.deepEqual(later.deck,first.deck)
 assert.deepEqual(available(later),[])
 assert.throws(()=>act(later,{type:'node',id:available(first)[0].id}))
 assert.throws(()=>act(later,{type:'gift',index:3}))
 assert.equal(later.phase,'gift')
})

test('Все семь подарков работают для каждого героя, сохраняются при перезагрузке и не дублируются',()=>{
 for(const hero of Object.keys(HEROES)){
  const seen=new Set()
  for(let i=0;i<30;i++){
   const options={hero,roadGift:true,seed:'road-'+i,ascension:i%2?15:0}
   const s=run(options)
   assert.equal(s.roadGifts.length,3)
   assert.deepEqual(s.roadGifts,run(options).roadGifts)
   for(const [index,g] of s.roadGifts.entries()){
    seen.add(g.kind)
    const t=JSON.parse(JSON.stringify(s))
    act(t,{type:'gift',index})
    assert.equal(t.phase,'map')
    assert.equal(t.roadGift,g.kind)
    assert.equal(t.roadGifts,undefined)
    assert.equal(t.totalFloor,0)
    assert.equal(t.hp>0&&t.hp<=t.maxHp,true)
    assert.equal(t.deck.length,s.deck.length+Number(g.kind==='rare'))
    if(g.kind==='health')assert.deepEqual([t.hp,t.maxHp],[s.hp+4,s.maxHp+4])
    if(g.kind==='gold')assert.equal(t.gold,s.gold+20)
    if(g.kind==='potion'){
     const p=POTIONS[g.id]
     assert.equal(t.potions.at(-1),g.id)
     assert.equal(p.rarity,'common')
     assert([hero,'all'].includes(p.hero)&&t.potions.length<=potionSlots(t))
    }
    if(g.kind==='credit')assert.deepEqual([t.gold,t.maxHp],[s.gold+50,s.maxHp-4])
    if(g.kind==='rare'){
     assert.equal(t.hp,s.hp-5)
     assert.equal(t.deck.at(-1).id,g.id)
     assert.equal(CARDS[g.id].hero,hero)
     assert.equal(CARDS[g.id].rarity,'rare')
    }
    if(g.kind==='trade'){
     assert(CARDS[g.from].basic)
     assert.equal(CARDS[g.id].hero,hero)
     assert.equal(t.deck[g.index].id,g.id)
     assert(!CARDS[g.id].token)
     assert.equal(t.starterSlots[g.index],undefined)
    }
    if(g.kind==='polish'){
     assert(!CARDS[g.id].basic&&HEROES[hero].deck.includes(g.id))
     assert.deepEqual(t.deck[g.index],{id:g.id,gold:true})
    }
    assert.throws(()=>act(t,{type:'gift',index}))
   }
  }
  assert.equal(seen.size,7,hero)
 }
})

test('Старое сохранение, босс первого акта, ранняя сдача и новый старт обновляют право на гостинец',async t=>{
 const key='spire.game.v2.guest',events={addEventListener(){}}
 const files=new Map(),storage={getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}
 for(const [name,value] of Object.entries({window:events,document:events,localStorage:storage})){
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,name)
  Object.defineProperty(globalThis,name,{value,configurable:true})
  t.after(()=>{if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name]})
 }
 storage.setItem(key,JSON.stringify({version:2,epoch:'v5.3-clean',revision:42,updatedAt:Date.now(),playerKey:'0'.repeat(64),
   queue:[],run:null,history:[{floor:15,win:false}],profile:{runs:1,wins:0,unlocks:[],cards:[],achievements:[]}}))
 const client=await import('../docs/js/client.mjs?parcels')
 client.board.canSubmit=false
 await client.restore(msg=>assert.fail(msg),()=>{})
 const next=async(mode='normal')=>createRun(await client.start({mode,hero:'keeper',ascension:0}))
 assert.equal((await next('daily')).phase,'map')
 const s=await next()
 assert.equal(s.phase,'gift')
 act(s,{type:'gift',index:0})
 s.totalFloor=14
 client.save(s)
 assert.equal((await next()).phase,'map')
 s.totalFloor=15
 client.save(s)
 const later=await next()
 assert.equal(later.phase,'gift')
 act(later,{type:'surrender'})
 client.save(later)
 assert.equal((await next()).phase,'map')
 assert.equal(JSON.parse(storage.getItem(key)).epoch,'v5.3-clean')
})

test('Отзыв и баг открывают бота в Telegram и в изолированной вкладке при недоступном API',()=>{
 const link='https://t.me/hsregina_spire_bot?start=feedback'
 const calls=[],open=(...args)=>calls.push(args)
 sendFeedback({Telegram:{WebApp:{openTelegramLink:open}},open})
 sendFeedback({open})
 sendFeedback({open,Telegram:{WebApp:{openTelegramLink(){throw Error('старый SDK')}}}})
 assert.deepEqual(calls,[[link],[link,'_blank','noopener,noreferrer'],[link,'_blank','noopener,noreferrer']])
})
