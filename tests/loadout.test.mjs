import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as nextTick} from 'node:timers/promises'
import {act,createRun,CARDS,RELICS,score} from '../docs/js/engine.mjs'
import {heroBuilds} from '../docs/js/synergy.mjs'
import {runLoadout,readLoadout,summary,remote,moscowDay} from '../docs/js/records.mjs'

const periods=['day','week','all']
const idPattern=/^[A-Za-z0-9_]{1,40}$/
const create=(hero='keeper')=>createRun({hero,mode:'normal',seed:'f'.repeat(64),date:'2026-01-03',runId:'4'.repeat(32)})
const card=(id,gold=false,triplet=false)=>({id,gold,triplet})

test('Все 40 веток определяются по колоде и реликвиям. Итог не меняет забег',()=>{
 let checked=0
 for(const [hero,builds] of Object.entries(heroBuilds))for(const build of builds){
  const run=create(hero)
  run.startedAt=1767430800000
  const pool=Object.values(CARDS).filter(c=>c.hero===hero&&c.build===build&&!c.token)
  run.deck.push(...pool.map((c,i)=>({id:c.id,gold:i===1,uid:300+i,freeTurn:2})))
  run.relics.push(...Object.keys(RELICS).filter(id=>RELICS[id].set===hero&&RELICS[id].build===build))
  act(run,{type:'surrender'})
  const saved=structuredClone(run)
  const snapshot=runLoadout(run)
  assert.equal(snapshot.build,build)
  assert.equal(snapshot.deckSize,run.deck.length)
  assert.equal(snapshot.cards.length,4)
  assert.equal(new Set(snapshot.cards.map(c=>c.id)).size,4)
  assert.deepEqual(snapshot.relics,run.relics.slice(0,24))
  for(const c of snapshot.cards){
   assert.match(c.id,idPattern)
   assert.deepEqual(c,card(c.id,!!c.gold,!!c.triplet))
  }
  for(const id of snapshot.relics)assert.match(id,idPattern)
  const result=summary(run,score(run))
  assert.deepEqual(result.loadout,snapshot)
  assert.deepEqual(readLoadout(JSON.parse(JSON.stringify(snapshot)),hero),snapshot)
  for(const field of ['deck','relics','battle','history','log','playerKey','profile'])assert(!Object.hasOwn(result,field))
  assert(Buffer.byteLength(JSON.stringify(result))<4096)
  assert.deepEqual(run,saved)
  checked++
 }
 assert.equal(checked,40)
})

test('Ранняя и смешанная сборки без ярлыка. Профильная реликвия помогает выделить ветку',()=>{
 const run=create()
 assert.equal(runLoadout(run).build,null)
 run.deck.push(card('flare'))
 assert.equal(runLoadout(run).build,null)
 run.relics.push('glassBell')
 assert.equal(runLoadout(run).build,'ward')
 run.deck.push(card('tapUp'),card('houseDraft'),card('highTable'))
 assert.equal(runLoadout(run).build,null)
 run.deck.push(card('sixStars',true))
 assert.equal(runLoadout(run).build,'tavern')
})

test('Лучшие четыре карты учитывают ★ и Триплет, пропускают проклятия и статусы. До 24 реликвий',()=>{
 const run=create()
 run.deck.push({id:'bubble'},{id:'bubble',gold:true},card('crownBurden',true),card('scam'),
  card('frostbite'),card('blank'),card('oath'),card('crown'),card('strike',true,true))
 const ids=Object.keys(RELICS).slice(0,30)
 run.relics=['unknown',...ids]
 const snapshot=runLoadout(run)
 assert.equal(snapshot.deckSize,run.deck.length)
 assert.deepEqual(snapshot.cards[0],card('strike',true,true))
 assert.deepEqual(new Set(snapshot.cards.map(c=>c.id)),new Set(['strike','bubble','oath','crown']))
 assert.deepEqual(snapshot.cards.find(c=>c.id==='bubble'),card('bubble',true))
 assert.deepEqual(snapshot.relics,ids.slice(0,24))
 run.deck.length=0
 run.relics.length=0
 assert.equal(snapshot.cards.length,4)
 assert.equal(snapshot.relics.length,24)
})

test('Старые и некорректные результаты безопасны. Неизвестные карты и реликвии отбрасываются',()=>{
 const valid={build:null,deckSize:4,cards:[card('oath')],relics:['bone']}
 for(const row of [null,undefined,{},false,...[
  {deckSize:0},{deckSize:1000},{deckSize:-1},{deckSize:1.5},{deckSize:'1'},
  {cards:{}},{relics:Array(25).fill('bone')},{deckSize:6,cards:Array(5).fill(card('oath'))}
 ].map(change=>({...valid,...change}))])assert.equal(readLoadout(row,'keeper'),null)
 const damaged={build:'broadside',deckSize:4,cards:[
   {...card('oath'),secret:'x'},card('constructor'),card('<svg>'),{id:'flare',triplet:false,gold:'true'}
 ],relics:['bone','__proto__','futureRelic','<svg>',42],extra:true}
 assert.deepEqual(readLoadout(damaged,'keeper'),valid)
 assert.equal(runLoadout({hero:'keeper'}),null)
})

test('И открытый RPC, и Edge сохраняют сборку в заявке и возвращают записи со сборкой и без неё',async()=>{
 const run=create('pirate')
 run.startedAt=1767430800000
 act(run,{type:'surrender'})
 const result=summary(run,score(run))
 const entry={hero:run.hero,score:result.score,floor:run.totalFloor,name:'Игрок'}
 const items=[{...entry,loadout:result.loadout},entry,{...entry,loadout:null}]
 const player='0'.repeat(64)
 for(const verify of [true,false]){
  const calls=[]
  const api=remote({url:'https://example.supabase.co',key:'sb_publishable_test',verify},'signed-launch',
   async (url,{body})=>{
    const params=JSON.parse(body)
    const rpc=params.p_run?'submit_run_score':'get_leaderboard'
    assert.equal(new URL(url).pathname,verify?'/functions/v1/verify-telegram-score':'/rest/v1/rpc/'+rpc)
    assert.equal(params.p_player_key,verify?undefined:player)
    assert.equal(params.initData,verify?'signed-launch':undefined)
    calls.push(params)
    return Response.json(params.p_run?{ok:true,score:params.p_run.score}:{date:run.date,items})
   })
  await api.submit(player,result)
  assert.deepEqual(calls[0].p_run.loadout,result.loadout)
  for(const period of periods){
   const rows=(await api.top(player,period)).items
   assert.equal(calls.at(-1).p_period,period)
   assert.deepEqual(rows.map(row=>readLoadout(row.loadout,row.hero)),[result.loadout,null,null])
  }
 }
})

test('Сохранение, очередь и повторная отправка после перезагрузки не теряют сборку или старые рекорды',async t=>{
 t.mock.method(Date,'now',()=>1767430800000)
 const key='spire.game.v2.guest',values=new Map()
 const events={addEventListener(){}}
 const localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}
 for(const [k,value] of Object.entries({window:events,document:events,localStorage})){
  const old=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]})
 }
 const warnings=[]
 const init=client=>client.restore(text=>warnings.push(text),()=>{})
 const first=await import('../docs/js/client.mjs?loadout-pending')
 first.board.canSubmit=false
 await init(first)
 assert(first.setHeroName('Старый гость'))
 const legacy={runId:'old',hero:'keeper',mode:'daily',date:moscowDay(),score:70,time:1,floor:1}
 first.account.history.push(legacy)
 const ticket=await first.start({mode:'daily'})
 const run=createRun(ticket)
 run.startedAt=ticket.startedAt
 first.save(run)
 assert.equal(first.account.history.length,1)
 act(run,{type:'surrender'})
 const wanted=runLoadout(run)
 const sent=[]
 let release
 const wait=new Promise(resolve=>{release=resolve})
 first.board.canSubmit=true
 first.board.submit=async (player,entry)=>{sent.push({player,entry});await wait}
 first.save(run)
 first.save(run)
 const pending=localStorage.getItem(key)
 const saved=JSON.parse(pending)
 assert.equal(saved.epoch,'v5.3-clean')
 assert.equal(saved.history.length,2)
 assert.deepEqual(saved.history[0].loadout,wanted)
 assert.deepEqual(saved.history[1],legacy)
 assert.equal(saved.queue.length,1)
 assert.deepEqual(saved.queue[0].loadout,wanted)
 assert.deepEqual(sent,[{player:saved.playerKey,entry:saved.queue[0]}])
 release()
 await nextTick()
 assert.equal(first.account.queue.length,0)

 // Другое окно читает состояние, записанное до подтверждения сервера.
 localStorage.setItem(key,pending)
 const next=await import('../docs/js/client.mjs?loadout-resume')
 next.board.canSubmit=true
 next.board.submit=async (player,entry)=>{sent.push({player,entry})}
 await init(next)
 await nextTick()
 assert.equal(sent.length,2)
 assert.deepEqual(sent[0],sent[1])
 assert.deepEqual(JSON.parse(localStorage.getItem(key)).queue,[])
 for(const period of periods){
  const {items}=await next.top(period,true)
  assert.equal(items.length,2)
  assert.deepEqual(items.find(v=>v.runId===run.runId).loadout,wanted)
  assert.equal(readLoadout(items.find(v=>v.runId===legacy.runId).loadout,'keeper'),null)
 }
 assert.deepEqual(warnings,[])
})
