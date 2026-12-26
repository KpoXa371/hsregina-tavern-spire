import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {createRun,act,score,HEROES} from '../docs/js/engine.mjs'
import {remote,summary,moscowDay,daily,record,localTop} from '../docs/js/records.mjs'
import {track,storyState,invite,followUp,script,chapters,allChapters} from '../docs/js/story.mjs'
import {decideSecret} from './simulate_balance.mjs'

test('Режим без настроек Supabase не отправляет результаты',()=>{
 const api=remote({url:'',key:'',verify:false},null,()=>assert.fail('Запрос в локальном режиме'))
 assert.equal(api.ready,false); assert.equal(api.canSubmit,false)
})
test('Игровой день по Москве и герой совпадают с SHA256 даты',async()=>{
 assert.equal(moscowDay(Date.parse('2026-01-31T20:59:59Z')),'2026-01-31')
 assert.equal(moscowDay(Date.parse('2026-01-31T21:00:00Z')),'2026-02-01')
 for(let n=0;n<40;n++){
  const date=moscowDay(Date.now()+n*86400000)
  const d=await daily(date)
  const hash=createHash('sha256').update(date).digest()
  assert.equal(d.dailySeed,hash.toString('hex'))
  assert.equal(d.dailyHero,Object.keys(HEROES)[hash.readUInt32BE(0)%3])
 }
})
test('Упорядочение локальной истории и отбор по дням',()=>{
 const history=[['2026-12-19',99,'daily'],['2026-12-25',41,'daily'],['2026-12-26',83,'normal'],['2026-12-26',57,'daily']].map(([date,score,mode])=>({date,score,mode}))
 for(const [period,expected] of [['day',[57]],['week',[83,57,41]],['all',[99,83,57,41]]]){
  assert.deepEqual(localTop(history,period,'2026-12-26').items.map(i=>i.score),expected)
 }
})
test('Обычная RPC, проверенная Edge и защита от передачи initData третьей стороне',async()=>{
 const set={url:'https://example.supabase.co',key:'sb_publishable_'+randomBytes(16).toString('hex'),verify:false}
 const player=randomBytes(32).toString('hex'),initData=randomBytes(32).toString('hex')
 const calls=[]
 const fake=async(path,opt)=>{
  const body=JSON.parse(opt.body);calls.push({path,body})
  assert.equal(opt.method,'POST')
  assert.equal(opt.headers.apikey,set.key)
  assert.equal(opt.redirect,'error')
  return Response.json(body.p_run?{ok:true,score:body.p_run.score}:{date:'2026-12-26',items:[{name:'Тест',hero:'keeper',win:true,floor:46,score:5370,crown:true}]})
 }
 for(const verify of [false,true]){
  const api=remote({...set,verify},initData,fake)
  assert.equal((await api.top(player,'day')).items[0].crown,true)
  await api.submit(player,{score:125})
  const [get,post]=calls.splice(0,2)
  assert.equal(get.body.p_period,'day')
  assert.equal(post.path,set.url+(verify?'/functions/v1/verify-telegram-score':'/rest/v1/rpc/submit_run_score'))
  assert.equal(post.body.initData,verify?initData:undefined)
  assert.equal(post.body.p_player_key,verify?undefined:player)
 }
 const forbidden=remote({...set,verify:true,url:'https://example.test'},initData,fake)
 await assert.rejects(forbidden.top(player,'day'))
 const empty=remote({...set,verify:true},null,fake)
 assert(!empty.canSubmit)
 await assert.rejects(empty.submit(player,{}))
 assert.equal(calls.length,0)
 const busy=remote(set,null,async()=>Response.json({code:'PT429'},{status:429}))
 await assert.rejects(busy.submit(player,{}),e=>e.status===429)
})
test('Все главы, реплики героев, варианты и три слайда пролога доступны для повторного просмотра',()=>{
 assert.equal(script('prologue','keeper').length,3)
 for(const key of Object.keys(chapters)){
  const lines=new Set()
  for(const hero of Object.keys(HEROES)){
   const slides=script(key,hero)
   for(const scene of slides){
    assert(scene.lines.every(l=>typeof l.text==='string'&&l.text.length>15))
    assert.equal(scene.options.length,scene.outcomes.length)
    if(key.startsWith('before')||key.startsWith('after')){
     assert(scene.lines.some(l=>l.who==='boss'))
     assert.equal(scene.lines.length,3)
    }
    if(key!=='prologue')lines.add(scene.lines.find(l=>l.who==='hero').text)
   }
  }
  if(key!=='prologue')assert.equal(lines.size,3)
 }
 const s=storyState()
 invite(s,'enter1','keeper')
 assert(s.current)
 s.current=null
 invite(s,'enter1','keeper')
 assert.equal(s.current,null)
 invite(s,'enter1','chrono')
 assert(s.current)
 s.auto=false;s.current=null
 invite(s,'enter1','keeper')
 assert(s.current)
})
test('Сюжетные переходы и победы всеми героями. Корона остаётся после поражения',()=>{
 const tale=storyState()
 invite(tale,'prologue','keeper');tale.current=null
 const profile={runs:0,wins:0,best:0,ascension:0,unlocks:[],cards:[],achievements:[]}
 for(const [hero,id] of [['keeper',2000],['chrono',2002],['alchemist',2001]]){
  const run=createRun({runId:randomBytes(16).toString('hex'),hero,mode:'normal',date:moscowDay(),seed:createHash('sha256').update('tavern-test-'+id).digest('hex')})
  run.startedAt=Date.now()-400000
  track(tale,run,null)
  for(let n=0;run.phase!=='result';n++){
   assert(n<6000)
   tale.current=null
   const prev={act:run.act,phase:run.phase,bosses:run.stats.bosses}
   const action=decideSecret(run)
   act(run,action);track(tale,run,prev,action)
   if(tale.current?.key.startsWith('after')){tale.current=null;followUp(tale,run)}
  }
  assert(run.trueEnding)
  assert.deepEqual(new Set(run.shards),new Set(['shop','elite','rest']))
  assert.equal(tale.current.key,'secret')
  assert(tale.seen.includes('enter4-'+hero))
  const payload=summary(run,score(run))
  assert.equal(payload.totalFloor,46);assert.equal(payload.trueEnding,true)
  assert(!('deck' in payload)&&!('battle' in payload))
  record(profile,run,score(run))
  run.trueEnding=run.won=false
  record(profile,run,0)
  assert(profile.achievements.includes('trueEnd'))
 }
 assert(profile.achievements.includes('trio'))
 assert.equal(tale.bosses.length,4)
 assert.equal(profile.wins,3)
 assert.equal(tale.seen.length,allChapters.length-3)
})


test('У каждой карты, реликвии и каждого босса своя запись в Кодексе',async()=>{
 const {CARDS,RELICS,ENEMIES}=await import('../docs/js/content.mjs')
 const {cardLore,relicLore,bossLore}=await import('../docs/js/lore.mjs')
 const bosses=Object.values(ENEMIES).filter(e=>e.type==='boss').map(e=>e.id)
 const texts=new Set()
 for(const [keys,notes] of [[Object.keys(CARDS),cardLore],[Object.keys(RELICS),relicLore],[bosses,bossLore]]){
  assert.deepEqual(Object.keys(notes).sort(),keys.sort())
  for(const key of keys){
   const text=notes[key]
   assert.equal(typeof text,'string')
   assert(text.trim().length>15,key)
   assert(!texts.has(text),key)
   texts.add(text)
  }
 }
 assert.equal(texts.size+allChapters.length,159)
})
