import test from 'node:test'
import assert from 'node:assert/strict'
import {remote,summary,localTop} from '../docs/js/records.mjs'
import {createRun,score} from '../docs/js/engine.mjs'
import {writeCloud} from '../docs/js/cloud.mjs'

const guest='spire.game.v2.guest',key='spire.game.v2.tg.731'
const epoch='v5.3-clean',legacy='a'.repeat(64)
const old=()=>({
 version:2,epoch,revision:9,updatedAt:123,playerKey:legacy,guest:true,
 profile:{name:'Морской Волк',named:true,runs:7,wins:4,best:9800,unlocks:['pirate'],cards:[],achievements:['peak'],heroAscension:{pirate:15}},
 history:[{hero:'pirate',mode:'normal',ascension:15,win:true,runId:'old',name:'@old_login',score:9800,floor:46}],
 run:createRun({hero:'pirate',runId:'saved',seed:'pre-upgrade'}),queue:[],unlocked:[]
})

function backend(){
 const calls=[]
 let server=null
 const request=async(url,params)=>{
  const v=JSON.parse(params.body)
  assert.equal(new URL(url).pathname,'/functions/v1/verify-telegram-score')
  assert.equal(v.initData,'signed')
  assert(!('p_player_key' in v))
  calls.push(v)
  if(v.action==='load_account')return Response.json(server?{found:true,...server}:{found:false,revision:0,updatedAt:0,payload:null})
  if(v.action==='save_account'){
   const {payload,revision,updatedAt,baseRevision,baseUpdatedAt}=v
   if(server&&(server.revision!==baseRevision||server.updatedAt!==baseUpdatedAt))return Response.json({ok:false,stale:true,server})
   server={payload,revision,updatedAt}
   return Response.json({ok:true,revision})
  }
  if(v.p_run)return Response.json({ok:true,score:v.p_run.score})
  return Response.json({date:'2026-01-01',items:[]})
 }
 return {request,calls,get data(){return server},set data(v){server=v}}
}

let instance=0
async function browser(t,{initData='signed',id=731,host='play.example',files=new Map(),api=backend(),ready=()=>true}={}){
 const window=new EventTarget(),document=new EventTarget(),events=[],telegram={},warnings=[]
 window.location={protocol:'https:',hostname:host}
 window.Telegram={WebApp:{initData,initDataUnsafe:{user:{id,username:'real_login',first_name:'real_first'}},onEvent:(k,f)=>telegram[k]=f}}
 for(const name of ['spire-sync','spire-conflict','spire-auth'])window.addEventListener(name,()=>events.push(name))
 const storage={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v),removeItem:k=>files.delete(k)}
 for(const [k,value] of Object.entries({window,document,localStorage:storage,fetch:api.request})){
  const prev=Object.getOwnPropertyDescriptor(globalThis,k)
  Object.defineProperty(globalThis,k,{configurable:true,value})
  t.after(()=>{if(prev)Object.defineProperty(globalThis,k,prev);else delete globalThis[k]})
 }
 const client=await import('../docs/js/client.mjs?account-test='+instance++)
 await client.restore(text=>warnings.push(text),()=>{},ready)
 return {client,api,files,window,document,telegram,events,warnings}
}

test('Вне Telegram нет гостевого сохранения и отправки очков, локальная игра остаётся автономной',async t=>{
 for(const options of [{initData:''},{id:'731'},{host:'localhost.example',id:0}]){
  const {client,files,api}=await browser(t,options)
  assert.equal(client.telegramRequired,true)
  assert.equal(client.isTelegramSession(),false)
  client.persist()
  assert.equal(files.size,0)
  assert.equal(api.calls.length,0)
  await assert.rejects(client.start({mode:'daily'}))
 }
 for(const host of ['localhost','127.0.0.1']){
  const {client,files,api}=await browser(t,{host,initData:'',id:null})
  assert(!client.telegramRequired)
  assert(files.has(guest))
  assert(!client.board.canSubmit&&!client.board.ready)
  assert.equal(api.calls.length,0)
 }
})

test('Отклонённая подпись Telegram закрывает вход, новый клиент без сети не создаёт профиль',async t=>{
 const files=new Map()
 const bad={request:async()=>Response.json({error:'invalid'},{status:401})}
 const {client}=await browser(t,{api:bad,files})
 assert.equal(client.telegramRequired,true)
 assert.equal(files.size,0)
 await assert.rejects(browser(t,{api:{request:async()=>{throw new TypeError('network')}},files}))
 assert.equal(files.size,0)
})

test('Привязка старого гостя и профиля Telegram переносит поход, XV и имя без личных данных и повторной привязки',async t=>{
 for(const source of [guest,key]){
  const state=old()
  state.profile.username='real_login'
  state.profile.first_name='real_first'
  const files=new Map([[source,JSON.stringify(state)]])
  const {client,api}=await browser(t,{files})
  assert.equal(api.calls[0].action,'load_account')
  assert.equal(api.calls[0].legacyPlayerKey,legacy)
  assert.equal(client.account.telegramBound,true)
  assert.equal(client.account.profile.heroPeak.pirate,true)
  assert.equal(client.account.run.runId,'saved')
  assert.equal(client.syncLabel(),'Аккаунт Telegram синхронизирован')
  assert.equal(api.data.payload.profile.name,'Морской Волк')
  assert.doesNotMatch(JSON.stringify(api.data),/playerKey|real_login|real_first|old_login|initData|731-user|legacyPlayerKey/)
  assert.doesNotMatch(files.get(key),/real_login|real_first|old_login/)
  assert(!files.has(guest))
  api.calls.length=0
  const other=await browser(t,{api})
  assert.equal(other.client.account.profile.runs,7)
  assert.deepEqual(other.client.account.run,client.account.run)
  assert.equal(other.client.account.profile.name,'Морской Волк')
  assert.equal(other.client.account.telegramBound,true)
  await browser(t,{api,files})
  assert(!api.calls.some(call=>call.legacyPlayerKey))
 }
})

test('Старое облако Telegram переносится даже при пустом localStorage на новом устройстве',async t=>{
 const cloud={}
 const app={initData:'signed',CloudStorage:{
  getKeys:done=>done(null,Object.keys(cloud)),
  getItem:(k,done)=>done(null,cloud[k]),
  getItems:(keys,done)=>done(null,Object.fromEntries(keys.map(k=>[k,cloud[k]]))),
  setItem:(k,v,done)=>{cloud[k]=v;done(null,true)},
  removeItems:(keys,done)=>{for(const k of keys)delete cloud[k];done(null,true)}
 }}
 const previous=globalThis.Telegram
 globalThis.Telegram={WebApp:app}
 t.after(()=>{if(previous)globalThis.Telegram=previous;else delete globalThis.Telegram})
 assert(await writeCloud(old()))
 const {client,api}=await browser(t)
 assert.equal(api.calls[0].legacyPlayerKey,legacy)
 assert.equal(client.account.profile.name,'Морской Волк')
 assert.equal(api.data.payload.profile.heroPeak.pirate,true)
 assert.equal(api.data.payload.run.runId,'saved')
 // На ПК уже есть облачная копия, а в браузере телефона остался другой гостевой ключ.
 const phone=old()
 phone.playerKey='b'.repeat(64)
 phone.history[0].runId='local'
 phone.profile.cards=['line']
 const files=new Map([[guest,JSON.stringify(phone)]])
 await browser(t,{files,api})
 assert(api.calls.some(c=>c.action==='load_account'&&c.legacyPlayerKey===phone.playerKey))
 assert(api.data.payload.profile.cards.includes('line'))
 assert.equal(api.data.payload.history.length,2)
 assert(!files.has(guest))
})

test('Возврат с другого устройства обновляет активный поход, конфликт записи требует одного подтверждения',async t=>{
 const {client,api,events,files}=await browser(t,{files:new Map([[key,JSON.stringify(old())]])})
 const change=name=>{
  const data=api.data
  data.payload.profile.name=name
  data.revision=data.payload.revision=data.revision+1
  data.updatedAt=data.payload.updatedAt=data.updatedAt+10
 }
 change('Имя с телефона')
 await client.syncFromServer()
 assert.equal(client.account.profile.name,'Имя с телефона')
 assert.deepEqual(events,['spire-sync'])
 change('Второй ход')
 client.account.profile.name='Ход на ПК'
 await client.saveBeforeUpdate()
 assert.equal(client.serverConflict,true)
 assert.equal(events.at(-1),'spire-conflict')
 assert.equal(client.account.profile.name,'Ход на ПК')
 assert.equal(api.data.payload.profile.name,'Второй ход')
 client.acceptServer()
 assert.equal(events.at(-1),'spire-sync')
 assert.equal(client.serverConflict,false)
 assert.equal(client.account.profile.name,'Второй ход')
 assert.equal(JSON.parse(files.get(key+'.backup')).profile.name,'Ход на ПК')
 assert.equal(client.syncLabel(),'Аккаунт Telegram синхронизирован')
})

test('Когда идёт ход, фоновая проверка не заменяет состояние без подтверждения',async t=>{
 const {client,api,events}=await browser(t,{files:new Map([[key,JSON.stringify(old())]]),ready:()=>false})
 api.data.revision=++api.data.payload.revision
 api.data.payload.profile.name='Телефон'
 await client.syncFromServer()
 assert.equal(client.account.profile.name,'Морской Волк')
 assert.equal(events.at(-1),'spire-conflict')
 client.acceptServer()
 assert.equal(client.account.profile.name,'Телефон')
})

test('Старое устройство дополняет профиль ПК без потери уже начатого похода и повторного учёта побед',async t=>{
 for(const hasRun of [false,true]){
  const {api}=await browser(t)
  const current=api.data.payload
  if(hasRun){
   Object.assign(current.profile,{name:'Игрок с ПК',named:true,runs:1,wins:1,unlocks:['mech'],achievements:['elite']})
   current.profile.heroAscension.mech=6
   current.history.push({hero:'mech',runId:'other',win:true,floor:45,score:3400,mode:'normal'})
   current.run=createRun({hero:'mech',runId:'active',seed:'from-pc'})
  }
  const phone=old()
  phone.profile.cards=['line']
  const previous=JSON.stringify(phone)
  const files=new Map([[key,previous]])
  const {client}=await browser(t,{api,files})
  const {profile,history,run}=client.account
  assert.equal(profile.name,hasRun?'Игрок с ПК':'Морской Волк')
  assert.deepEqual(history.map(r=>r.runId).sort(),hasRun?['old','other']:['old'])
  assert.equal(run.runId,hasRun?'active':'saved')
  assert.equal(profile.heroPeak.pirate,true)
  assert.equal(profile.heroAscension.mech,hasRun?6:0)
  assert(profile.cards.includes('line'))
  assert(profile.unlocks.includes('pirate'))
  assert.equal(profile.unlocks.includes('mech'),hasRun)
  assert.equal(api.data.payload.profile.heroPeak.pirate,true)
  assert.equal(api.data.payload.profile.heroAscension.pirate,15)
  const copy=await browser(t,{api,files:new Map([[key,previous]])})
  assert.equal(copy.client.account.profile.wins,profile.wins)
  assert.equal(copy.client.account.history.length,history.length)
 }
})

test('Два гостевых ключа в любом порядке дают один профиль с именем, походом и комиксом по updatedAt',async t=>{
 for(const reverse of [false,true]){
  const phone=old(),pc=old()
  phone.updatedAt=300
  phone.revision=2
  phone.run.runId='phone'
  Object.assign(phone.profile,{best:6500,bestStreak:7,heroAscension:{pirate:15,mech:3},cards:['line'],achievements:['peak','first']})
  phone.story={seen:['prologue','phone'],cards:['line'],choices:{first:1},current:{key:'enter1',hero:'pirate'}}
  pc.playerKey='b'.repeat(64)
  pc.run=createRun({hero:'keeper',seed:'pc',runId:'pc'})
  pc.updatedAt=100
  pc.revision=98
  Object.assign(pc.profile,{name:'Страж',bestStreak:4,unlocks:['keeper'],cards:['guard'],achievements:['peak','elite'],
    heroAscension:{keeper:15,mech:8},heroPeak:{keeper:true}})
  pc.story={seen:['prologue','pc'],cards:['guard'],choices:{first:0,other:1},current:{key:'enter1',hero:'keeper'}}
  pc.history=[{mode:'normal',hero:'keeper',ascension:15,win:true,runId:'pc-win',time:42}]
  for(const device of [phone,pc])device.history.push({hero:'mech',mode:'normal',win:false,runId:'shared',time:24})
  const pair=reverse?[pc,phone]:[phone,pc]
  const api=backend()
  for(const device of pair){
   const files=new Map([[key,JSON.stringify(device)]])
   const {client}=await browser(t,{files,api})
   assert.equal(client.syncLabel(),'Аккаунт Telegram синхронизирован')
   assert.equal(JSON.parse(files.get(key)).telegramBound,true)
  }
  assert.deepEqual(api.calls.filter(c=>c.action==='load_account').map(c=>c.legacyPlayerKey),pair.map(d=>d.playerKey))
  const {profile,story,run,history}=api.data.payload
  assert.equal(profile.name,phone.profile.name)
  assert.equal(run.runId,'phone')
  assert.equal(story.current.hero,'pirate')
  assert.deepEqual(story.choices,{first:1,other:1})
  assert.deepEqual(story.seen.sort(),['pc','phone','prologue'])
  assert.deepEqual(story.cards.sort(),['guard','line'])
  assert.deepEqual(profile.cards.sort(),['guard','line'])
  assert.deepEqual(profile.unlocks.sort(),['keeper','pirate'])
  assert.deepEqual(profile.achievements.sort(),['armada','elite','first','hotStreak','peak'])
  assert.deepEqual([profile.best,profile.bestStreak,profile.heroAscension.mech],[9800,7,8])
  assert(profile.heroPeak.keeper&&profile.heroPeak.pirate)
  assert.deepEqual(history.map(r=>r.runId).sort(),['old','pc-win','shared'])
  const {client}=await browser(t,{api})
  assert.equal(client.account.run.runId,'phone')
  assert.equal(client.account.profile.name,phone.profile.name)
 }
})

test('Привязка второго ключа завершается только после подтверждения записи объединённого профиля',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const api=backend(),request=api.request
 const pc=old()
 pc.playerKey='b'.repeat(64)
 pc.profile.cards=['guard']
 await browser(t,{api,files:new Map([[key,JSON.stringify(pc)]])})
 let offline=true
 api.request=(url,params)=>offline&&JSON.parse(params.body).action==='save_account'?Response.json({error:'offline'},{status:503}):request(url,params)
 const phone=old()
 phone.profile.cards=['line']
 const files=new Map([[key,JSON.stringify(phone)]])
 const {client}=await browser(t,{api,files})
 assert.equal(JSON.parse(files.get(key)).telegramBound,false)
 assert.deepEqual(api.data.payload.profile.cards,['guard'])
 offline=false
 await client.syncFromServer()
 assert.equal(JSON.parse(files.get(key)).telegramBound,true)
 assert.deepEqual(api.data.payload.profile.cards.sort(),['guard','line'])
 assert.equal(client.syncLabel(),'Аккаунт Telegram синхронизирован')
})

test('Первый вход с двух устройств объединяет прежний профиль с походом, который ПК успел сохранить первым',async t=>{
 const api=backend(),request=api.request
 const pc=await browser(t)
 const snapshot=pc.api.data
 snapshot.payload.run=createRun({hero:'keeper',seed:'pc',runId:'pc'})
 api.request=(url,params)=>{
  if(JSON.parse(params.body).action==='save_account'&&!api.data)api.data=snapshot
  return request(url,params)
 }
 const files=new Map([[key,JSON.stringify(old())]])
 const {client,events}=await browser(t,{api,files})
 assert(!client.serverConflict)
 assert.deepEqual(events,[])
 assert.equal(api.data.payload.run.runId,'pc')
 assert.equal(api.data.payload.profile.heroPeak.pirate,true)
 assert.deepEqual(api.data.payload.history.map(r=>r.runId),['old'])
 assert.equal(JSON.parse(files.get(key+'.backup')).run.runId,'saved')
 assert.equal(client.syncLabel(),'Аккаунт Telegram синхронизирован')
})

test('Фокус, visible и activated объединяются в одну проверку за три секунды',async t=>{
 let now=Date.now()
 t.mock.method(Date,'now',()=>now)
 const {client,api,document,window,telegram}=await browser(t)
 api.calls.length=0
 const visible=()=>document.dispatchEvent(new Event('visibilitychange'))
 document.hidden=false
 for(const activate of [visible,()=>window.dispatchEvent(new Event('focus')),telegram.activated]){
  const count=api.calls.length
  now+=3100
  activate()
  visible();telegram.activated()
  await client.syncFromServer()
  assert.equal(api.calls.length,count+1)
  assert.equal(api.calls.at(-1).action,'load_account')
 }
})

test('Устаревший результат не отправляется раньше разрешения конфликта аккаунта',async t=>{
 const {client,api}=await browser(t,{files:new Map([[key,JSON.stringify(old())]])})
 api.data.revision=++api.data.payload.revision
 Object.assign(client.account.run,{phase:'result',won:true,totalFloor:45,act:3})
 client.save(client.account.run)
 await client.syncFromServer()
 assert(client.serverConflict)
 assert.equal(client.account.queue.length,1)
 assert(!api.calls.some(r=>r.p_run))
 client.acceptServer()
 assert.equal(client.account.queue.length,0)
 assert(!api.calls.some(r=>r.p_run))
})

test('Кэш подтверждённого профиля работает без сети. После подключения отправляется локальная ревизия',async t=>{
 const {api,files}=await browser(t,{files:new Map([[key,JSON.stringify(old())]])})
 let offline=true
 const device=await browser(t,{api:{request:(...args)=>{if(offline)throw new TypeError('offline');return api.request(...args)}},files})
 const {client}=device
 assert.equal(client.account.profile.name,'Морской Волк')
 assert.equal(client.syncLabel(),'Нет сети · сохранено локально')
 client.account.profile.name='Имя без сети'
 await client.saveBeforeUpdate()
 assert.equal(client.syncLabel(),'Нет сети · сохранено локально')
 assert.equal(api.data.payload.profile.name,'Морской Волк')
 offline=false
 await client.syncFromServer()
 assert.equal(api.data.payload.profile.name,'Имя без сети')
 assert.equal(client.syncLabel(),'Аккаунт Telegram синхронизирован')
})

test('Бесконечный рейтинг отделён от обычных рекордов. За героя без победы на XV вход закрыт',async t=>{
 const {client}=await browser(t,{host:'localhost',initData:'',id:null,files:new Map([[guest,JSON.stringify(old())]])})
 await assert.rejects(client.start({hero:'chrono',mode:'endless',ascension:15}))
 const ticket=await client.start({hero:'pirate',mode:'endless'})
 assert.equal(ticket.ascension,15)
 assert.equal(ticket.roadGift,false)
 const run=Object.assign(createRun(ticket),{mode:'endless',act:6,totalFloor:91,phase:'result',won:true,exitedSafely:true})
 assert.equal(summary(run,score(run)).exitedSafely,true)
 const best=client.account.profile.best
 client.save(run)
 assert.equal(client.account.profile.best,best)
 assert.equal(client.account.profile.bestEndless,score(run))
 const history=client.account.history
 for(const period of ['day','week','all'])assert(!localTop(history,period).items.some(r=>r.mode==='endless'))
 const {items}=localTop(history,'endless')
 assert.equal(items.length,1)
 assert.equal(items[0].act,6)
 assert(items[0].exitedSafely)
 const api=remote({url:'https://test.supabase.co',key:'sb_publishable_test',verify:true},'signed',
  async()=>Response.json({date:'2026-01-01',items}))
 assert.equal((await api.top(null,'all')).items.length,0)
 assert.deepEqual((await api.top(null,'endless')).items,items)
})
