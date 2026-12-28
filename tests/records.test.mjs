import assert from 'node:assert/strict'
import test from 'node:test'
import {daily,record,remote} from '../docs/js/records.mjs'
import {heroIds,migrateLadder} from '../docs/js/limits.mjs'
import {look,styles} from '../docs/js/season.mjs'

const v3=()=>({
 runs:12,wins:4,best:4500,ascension:15,unlocks:['keeper','chrono','alchemist','mech'],
 heroAscension:{keeper:7,chrono:15,alchemist:1,mech:3},
 selectedAscension:{keeper:2,chrono:0,alchemist:1,mech:2},
 achievements:['win','squad','trio','peak'],cards:['strike'],back:'squad'
})

test('Контрольные даты ежедневного героя совпадают с API и SQL',async()=>{
 assert.deepEqual(heroIds,['keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc'])
 for(const [day,id] of [[1, 'dragon'], [2, 'pack'], [3, 'keeper'], [4, 'mech'], [6, 'chrono'], [10, 'murloc'], [20, 'pirate'], [26, 'alchemist']]){
  assert.equal((await daily('2026-01-'+String(day).padStart(2,'0'))).dailyHero,id)
 }
})

test('Лестница v3 и ранее выбранные уровни сохраняются, Пятый стул выдаётся один раз',()=>{
 const p=migrateLadder(v3())
 assert.deepEqual(p.heroAscension,{...v3().heroAscension,pack:0,pirate:0,dragon:0,murloc:0})
 assert.deepEqual(p.selectedAscension,{...v3().selectedAscension,pack:0,pirate:0,dragon:0,murloc:0})
 assert.equal(look(p,'back'),'squad')
 const run={hero:'pack',mode:'daily',ascension:0,won:true,deck:[],relics:[],
  stats:{bosses:3,elites:0,perfect:0}}
 assert.ok(record(p,run,4200).includes('fellowship'))
 assert.equal(p.heroAscension.pack,0)
 assert.equal(p.selectedAscension.pack,0)
 p.back='fellowship'
 assert.equal(look(p,'back'),'fellowship')
 assert.equal(styles.fellowship[2],'pack')
 assert.ok(!record(p,{...run,mode:'normal'},4300).includes('fellowship'))
 migrateLadder(p)
 assert.deepEqual(p.heroAscension,{...v3().heroAscension,pack:1,pirate:0,dragon:0,murloc:0})
 assert.deepEqual(p.selectedAscension,{...v3().selectedAscension,pack:1,pirate:0,dragon:0,murloc:0})
 assert.equal(p.ascension,15)
})

test('Рейтинг принимает pack и murloc, отбрасывает неизвестных героев и сохраняет отметку XV',async()=>{
 const result={name:'Странник',hero:'pack',ascension:15,peak:true,floor:47,score:12250}
 const chief={...result,hero:'murloc'}
 const rpc=remote({url:'https://example.supabase.co',key:'sb_publishable_test'},null,async()=>
  Response.json({date:'2026-01-01',items:[result,chief,{...result,hero:'missing'}]}))
 assert.deepEqual((await rpc.top(null,'all')).items,[result,chief])
})

test('Миграция профиля без списка побед не выдаёт достижений и сохраняет прогресс Вождя при повторе',()=>{
 const p=v3()
 delete p.unlocks
 migrateLadder(p)
 assert.deepEqual(p.unlocks,[])
 assert.equal(p.heroAscension.murloc,0)
 p.heroAscension.murloc=8
 p.selectedAscension.murloc=4
 migrateLadder(p)
 assert.equal(p.heroAscension.murloc,8)
 assert.equal(p.selectedAscension.murloc,4)
 assert.deepEqual(p.achievements,v3().achievements)
})

test('Восстановление localStorage добавляет pack и murloc без потери активного забега и истории текущей эпохи',async t=>{
 const key='spire.game.v2.guest'
 const old={version:2,epoch:'v5.3-clean',revision:21,updatedAt:1234,playerKey:'0'.repeat(64),profile:v3(),
  run:{hero:'mech',phase:'battle',deck:[{id:'strike'}]},history:[{hero:'keeper',name:'Странник',score:4200}],queue:[]}
 const values=new Map([[key,JSON.stringify(old)]])
 const events={addEventListener(){}}
 for(const [id,value] of Object.entries({window:events,document:events,
   localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}})){
  const prev=Object.getOwnPropertyDescriptor(globalThis,id)
  Object.defineProperty(globalThis,id,{configurable:true,value})
  t.after(()=>{if(prev)Object.defineProperty(globalThis,id,prev);else delete globalThis[id]})
 }
 const {restore,start}=await import('../docs/js/client.mjs')
 await restore(m=>assert.fail(m),()=>{})
 const next=JSON.parse(values.get(key))
 for(const field of ['run','history','playerKey','revision'])assert.deepEqual(next[field],old[field])
 assert.deepEqual(next.profile.heroAscension,{...old.profile.heroAscension,pack:0,pirate:0,dragon:0,murloc:0})
 assert.deepEqual(next.profile.selectedAscension,{...old.profile.selectedAscension,pack:0,pirate:0,dragon:0,murloc:0})
 assert.equal(next.profile.badges.fellowship,'Пятый стул')
 assert.equal((await start({mode:'normal',hero:'pack',ascension:0})).hero,'pack')
 await assert.rejects(start({mode:'normal',hero:'pack',ascension:1}),/закрыто/)
 assert.deepEqual(next.profile.unlocks,old.profile.unlocks)
 assert.equal((await start({mode:'normal',hero:'murloc',ascension:0})).hero,'murloc')
 await assert.rejects(start({mode:'normal',hero:'murloc',ascension:1}),/закрыто/)
})
