import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeHeroName,recordName,remote} from '../docs/js/records.mjs'
import {act,createRun} from '../docs/js/engine.mjs'

test('Имя героя · допустимые символы, границы длины, ссылки и невидимые знаки',()=>{
 assert.equal(normalizeHeroName('  @  Ёж   Гроза-7_A  '),'Ёж Гроза-7_A')
 for(const good of ['Ты','A'.repeat(24),'Мастер_3','Свет-Тень'])assert.equal(normalizeHeroName(good),good)
 for(const bad of [null,12,'','а','   ','@a','@ @имя','x'.repeat(25),'--','🗡️','<x>','http','hTTps','t.me','@x@x','А\nА','Т\u200bень','З\u202eло','Ли\u00a0са','a\tb']){
  assert.equal(normalizeHeroName(bad),'',String(bad))
 }
})

test('Клиент читает только id, переименовывает историю и очередь и подписывает забег игровым именем',async t=>{
 const key='spire.game.v2.tg.12345',storage=new Map(),events={addEventListener(){}}
 const user=new Proxy({id:12345,username:'PersonalLogin',first_name:'PrivateName',last_name:'PrivateSurname'},{
  get(obj,k){assert.equal(k,'id');return obj[k]}
 })
 for(const [k,value] of Object.entries({
  window:{...events,Telegram:{WebApp:{initDataUnsafe:{user}}}},document:events,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
 })){
  const prev=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{configurable:true,value})
  t.after(()=>{if(prev)Object.defineProperty(globalThis,k,prev);else delete globalThis[k]})
 }
 const client=await import('../docs/js/client.mjs?guestbook')
 const old=structuredClone(client.account)
 old.profile.name='PersonalLogin'
 old.history=[{name:'PrivateName',hero:'keeper',score:40,floor:1,me:true}]
 old.queue=[{displayName:'PersonalLogin'}]
 storage.set(key,JSON.stringify(old))
 client.board.canSubmit=false
 await client.restore(msg=>assert.fail(msg),()=>{})
 assert.equal(client.account.profile.named,false)
 assert.equal(client.account.profile.name,'Странник')
 assert(!client.setHeroName('не<т>'))
 for(const name of ['Леди Севера','Тихий Ветер']){
  assert(client.setHeroName(' @'+name+' '))
  const stored=JSON.parse(storage.get(key))
  assert.equal(stored.profile.named,true)
  assert.equal(stored.profile.name,name)
  assert.equal(stored.history[0].name,name)
  assert.equal(stored.queue[0].displayName,name)
  assert.equal((await client.top('all',true)).items[0].name,name)
 }
 const loaded=await import('../docs/js/client.mjs?named')
 loaded.board.canSubmit=false
 await loaded.restore(msg=>assert.fail(msg),()=>{})
 assert.equal(loaded.account.profile.name,'Тихий Ветер')
 assert.equal(loaded.account.profile.named,true)
 const s=createRun({runId:'new',seed:'stream-safe',hero:'keeper'})
 act(s,{type:'surrender'})
 loaded.save(s)
 const entry=loaded.account.queue.at(-1)
 assert.equal(entry.displayName,'Тихий Ветер')
 assert.equal(loaded.account.history[0].name,entry.displayName)
 assert.doesNotMatch(storage.get(key),/PersonalLogin|PrivateName|PrivateSurname/)
 for(const verify of [true,false]){
  const api=remote({url:'https://test.supabase.co',key:'sb_publishable_test',verify},'launch-ticket',async(url,params)=>{
   const data=JSON.parse(params.body)
   assert.equal(data.p_run.displayName,'Тихий Ветер')
   assert.doesNotMatch(params.body,/PersonalLogin|PrivateName|PrivateSurname/)
   return {ok:true,json:async()=>({ok:true,score:entry.score})}
  })
  await api.submit(loaded.account.playerKey,entry)
 }
})

test('Общий рейтинг использует серверное имя героя, личный — выбранное в профиле',()=>{
 for(const me of [true,false]){
  const row={me,name:'Имя от сервера'}
  assert.equal(recordName(row,false,'Мой профиль'),row.name)
  assert.equal(recordName(row,true,'Мой профиль'),'Мой профиль')
  assert.equal(recordName({name:'@old_login'},false),'Странник')
 }
})
