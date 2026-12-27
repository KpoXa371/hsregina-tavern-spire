import assert from 'node:assert/strict'
import test from 'node:test'
import {act,createRun,CARDS,HEROES,score} from '../docs/js/engine.mjs'
import {migrateStreak,record} from '../docs/js/records.mjs'
import {builds} from '../docs/js/arsenal.mjs'
import {heroBuilds} from '../docs/js/synergy.mjs'
import {challengeFriend,challengeURL} from '../docs/js/telegram.mjs'

const run=(runId,hero='keeper',ascension=0)=>createRun({
 hero,ascension,runId,mode:'normal',date:'2026-12-27',seed:'c'.repeat(64)
})
const history=[true,true,false,true,true,true,false].map((win,i)=>({runId:'old'+i,win}))

test('Серия восстанавливается от самых новых результатов, игнорируя дубликаты и неполный хвост рекордов',()=>{
 assert.deepEqual(migrateStreak({},[history[0],...history]),{streak:2,bestStreak:3})
 assert.deepEqual(migrateStreak({},[{win:false},...history]),{streak:0,bestStreak:3})
 assert.deepEqual(migrateStreak({},[]),{streak:0,bestStreak:0})
 const partial=Array.from({length:110},(_,i)=>({win:i>96}))
 const profile=migrateStreak({runs:234},partial)
 assert.equal(profile.bestStreak,3)
 migrateStreak(profile,[{win:true}])
 assert.equal(profile.streak,0)
 assert.equal(profile.bestStreak,3)
 assert.equal(migrateStreak({streak:6,bestStreak:1},[]).bestStreak,6)
})

test('Серия общая для героев и режима дня, поражение сбрасывает только текущую серию',()=>{
 const p={runs:0,wins:0,best:0,unlocks:[],achievements:[],cards:[]}
 for(const [id,hero,mode,won,streak,best] of [
  ['1','keeper','normal',true,1,1],
  ['2','dragon','daily',true,2,2],
  ['3','pack','normal',false,0,2],
  ['4','pirate','daily',true,1,2]
 ]){
  const s=Object.assign(run(id,hero),{mode,won})
  record(p,s,score(s))
  assert.deepEqual([p.streak,p.bestStreak],[streak,best])
 }
})

test('Сохранение v5.0, дубли итогов, перезапуск, сдача и замена незавершённого похода',async t=>{
 const key='spire.game.v2.guest',events={addEventListener(){}}
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 for(const [k,value] of Object.entries({window:events,document:events,localStorage:storage})){
  const prev=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{configurable:true,value})
  t.after(()=>{if(prev)Object.defineProperty(globalThis,k,prev);else delete globalThis[k]})
 }
 const open=async key=>{
  const client=await import('../docs/js/client.mjs?social-'+key)
  client.board.canSubmit=false
  await client.restore(msg=>assert.fail(msg),()=>{})
  return client
 }
 const old={version:2,epoch:'v5.3-clean',revision:42,updatedAt:Date.now(),playerKey:'0'.repeat(64),
  queue:[],run:run('a'),history,profile:{runs:7,wins:5,best:8000,unlocks:['keeper'],cards:[],achievements:[]}}
 storage.setItem(key,JSON.stringify(old))
 const first=await open('first')
 assert.deepEqual([first.account.profile.streak,first.account.profile.bestStreak],[2,3])
 const victory=Object.assign(first.account.run,{phase:'result',won:true})
 first.save(victory)
 first.save(victory)
 const saved=JSON.parse(storage.getItem(key))
 assert.equal(saved.epoch,old.epoch)
 assert.equal(saved.profile.streak,3)
 assert.equal(saved.history.length,8)
 const next=await open('replay')
 next.save(next.account.run)
 const p=next.account.profile,s=run('b')
 next.save(s)
 assert.equal(p.streak,3)
 act(s,{type:'surrender'})
 next.save(s)
 assert.deepEqual([p.streak,p.bestStreak],[0,3])
 next.save(Object.assign(run('c'),{phase:'result',won:true}))
 next.save(run('d'))
 assert.equal(p.streak,1)
 next.save(run('e'))
 assert.deepEqual([p.streak,p.bestStreak],[0,3])
 assert.equal(next.account.history.length,10)
})

test('Вызов другу содержит только публичный адрес, результат, героя, ветку и серию на двух строках',()=>{
 for(const [hero,branches] of Object.entries(heroBuilds))for(const build of branches){
  const s=Object.assign(run('private-id',hero,15),{won:true,trueEnding:true,act:4,totalFloor:47})
  s.deck.push(...Object.values(CARDS).filter(c=>c.hero===hero&&c.build===build&&!c.token).map(c=>({id:c.id})))
  const before=structuredClone(s),link=new URL(challengeURL(s,3))
  assert.equal(link.origin+link.pathname,'https://t.me/share/url')
  assert.equal(link.searchParams.get('url'),'https://t.me/hsregina_spire_bot/game')
  const text=link.searchParams.get('text')
  assert.equal(text.split('\n').length,2)
  for(const label of [HEROES[hero].name,builds[build],'Истинный финал','Возвышение XV','Серия побед — 3',score(s)])
   assert.ok(text.includes(label),text)
  assert.doesNotMatch(text,/undefined|NaN|private-id/)
  assert.deepEqual(s,before)
 }
 const s=run('d')
 s.totalFloor=7
 assert.match(decodeURIComponent(challengeURL(s)),/Этаж 7 · Возвышение 0/)
 s.won=true
 const text=new URL(challengeURL(s,1)).searchParams.get('text')
 assert.match(text,/Победа/)
 assert.doesNotMatch(text,/Серия|«/)
})

test('Вызов открывает Telegram или новую безопасную вкладку, в том числе при отказе SDK',()=>{
 const actions=[],s=run('b'),link=challengeURL(s)
 const host={open:(...args)=>actions.push(args)}
 const browser=[link,'_blank','noopener,noreferrer']
 challengeFriend(s,0,host)
 host.Telegram={WebApp:{openTelegramLink:href=>actions.push(href)}}
 challengeFriend(s,0,host)
 host.Telegram.WebApp.openTelegramLink=()=>{throw new Error('SDK unavailable')}
 challengeFriend(s,0,host)
 assert.deepEqual(actions,[browser,link,browser])
})
