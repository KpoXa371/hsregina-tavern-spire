import {SUPABASE_URL,SUPABASE_ANON_KEY,VERIFY_TELEGRAM} from './config.js'
import {hasCloud,readCloud,writeCloud} from './cloud.mjs'
import {remote,summary,moscowDay,daily,record,localTop,playerName,migrateStreak} from './records.mjs'
import {heroIds,migrateLadder} from './limits.mjs'
import {score} from './engine.mjs'
import {createHaptics} from './haptics.mjs'
export {telegram,nav} from './telegram.mjs'
export {account,persist,restore,save,start,top,syncLabel,refreshDay,board}

const tg=window.Telegram?.WebApp
const board=remote({url:SUPABASE_URL,key:SUPABASE_ANON_KEY,verify:VERIFY_TELEGRAM},tg?.initData)
const user=tg?.initDataUnsafe?.user?.id
const nickname=playerName(user?tg.initDataUnsafe.user:null)
const key='spire.game.v2.'+(user?'tg.'+user:'guest')
const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')
const badges={
 trueEnd:'По ту сторону броска',first:'Первый тост',elite:'Не по зубам',clean:'Без царапин',boss:'Этажом выше',
 gold:'Всё блестит',collector:'Полная стойка',daily:'На связи',win:'Топ-1!',trio:'Золотой триплет',squad:'За одним столом',fellowship:'Пятый стул',seven:'Семеро у огня',summit:'Выше звёзд',peak:'Вершина Шпиля'
}
const challenges={
 trueEnd:'Разбить Печать и победить Архонта',first:'Завершить первый поход',elite:'Победить элиту',clean:'Трижды победить без потери здоровья за один забег',
 boss:'Одолеть первого босса',gold:'Закончить забег с пятью золотыми картами',collector:'Собрать десять реликвий за забег',
 daily:'Завершить забег дня',win:'Покорить Шпиль',trio:'Победить тремя разными героями',squad:'Победить четырьмя разными героями',
 fellowship:'Победить пятью разными героями',seven:'Победить всеми семью героями',summit:'Победить на Возвышении V',peak:'Победить на Возвышении XV'
}
const SAVE_EPOCH='v4.0-clean'
const isPreReset=v=>!!(v&&v.updatedAt>=1700000000000&&v.epoch!==SAVE_EPOCH)
const account={
 version:2,epoch:SAVE_EPOCH,revision:0,updatedAt:0,playerKey:randomHex(32),guest:!user,
 run:null,history:[],queue:[],unlocked:[],profile:{
  name:nickname,powerSaving:false,haptics:true,runs:0,wins:0,best:0,streak:0,bestStreak:0,ascension:0,unlocks:[],cards:[],achievements:[],badges,challenges
 }
}
export const buzz=createHaptics({enabled:()=>account.profile.haptics!==false,app:()=>tg})
let message=()=>{},refresh=()=>{},cloudTimer,retryTimer,writing=false,sending=false,readyForCloud=false,blocked=false,localOK=true,synced=-1
function valid(v){
 return v?.version===2&&Number.isSafeInteger(v.revision)&&Number.isSafeInteger(v.updatedAt)&&/^[a-f0-9]{64}$/.test(v.playerKey)&&
  v.profile&&Array.isArray(v.history)&&Array.isArray(v.queue)&&(!v.run||Array.isArray(v.run.deck))
}
function adopt(v){
 Object.assign(account,v)
 account.epoch=SAVE_EPOCH
 account.profile.badges=badges;account.profile.challenges=challenges
 account.guest=!user
 account.profile.name=nickname
 account.profile.powerSaving=account.profile.powerSaving===true
 account.profile.haptics=account.profile.haptics!==false
}
function newer(a,b){return a.revision>b.revision||a.revision===b.revision&&a.updatedAt>b.updatedAt}
function cache(){
 try{localStorage.setItem(key,JSON.stringify(account));localOK=true}
 catch{localOK=false;message('Устройство не смогло записать сохранение. Проверьте свободное место.')}
}
function syncLabel(){
 if(blocked)return 'Есть более новое сохранение. Перезагрузите игру.'
 if(!localOK&&synced!==account.revision)return 'Не удалось сохранить'
 if(account.queue.length)return 'Результат ожидает отправки'
 if(!hasCloud())return 'Сохранено на устройстве'
 return synced===account.revision?'Сохранено в Telegram':'Сохранено локально · синхронизация'
}
async function recoverCloud(){
 const state=await readCloud()
 if(state&&!valid(state))throw new Error('Несовместимая версия')
 if(isPreReset(state)){
  account.profile.powerSaving=account.profile.powerSaving||state.profile?.powerSaving===true
  account.revision=Math.max(account.revision,state.revision+1)
  account.updatedAt=Math.max(Date.now(),state.updatedAt+1)
  readyForCloud=true
  return
 }
 if(state&&newer(state,account)){
  if(account.revision>0&&account.run?.runId!==state.run?.runId){
   try{localStorage.setItem(key+'.backup',JSON.stringify(account))}catch{}
  }
  adopt(state)
 }
 if(state&&state.revision===account.revision&&state.updatedAt===account.updatedAt)synced=account.revision
 readyForCloud=true
}
async function sendCloud(){
 clearTimeout(cloudTimer)
 if(!hasCloud()||writing||blocked||synced===account.revision)return
 writing=true
 let rev=account.revision
 let delay=850
 try{
  if(!readyForCloud){
   const state=await readCloud()
   if(state&&!valid(state))throw Object.assign(new Error(),{code:'CLOUD_STALE'})
   if(isPreReset(state)){
    if(account.revision<=state.revision){
     account.revision=state.revision+1
     account.updatedAt=Math.max(Date.now(),state.updatedAt+1)
     rev=account.revision;cache()
    }
   }else if(state&&(newer(state,account)||state.playerKey!==account.playerKey))throw Object.assign(new Error(),{code:'CLOUD_STALE'})
   readyForCloud=true
  }
  if(await writeCloud(account))synced=rev
 }catch(err){
  if(err.code==='CLOUD_STALE'){
   blocked=true
   message('В Telegram более новое сохранение. Перезагрузите игру.')
  }else delay=15000
 }finally{
  writing=false;refresh()
  if(!blocked&&synced!==account.revision)cloudTimer=setTimeout(sendCloud,delay)
 }
}
function persist(immediate=false){
 account.revision++;account.updatedAt=Date.now();cache()
 if(hasCloud()){
  clearTimeout(cloudTimer)
  if(immediate)void sendCloud()
  else cloudTimer=setTimeout(sendCloud,850)
 }
 refresh()
}
async function sendScores(){
 clearTimeout(retryTimer)
 if(sending||!board.canSubmit||!account.queue.length)return
 sending=true
 let delay=6000
 const entry=account.queue[0]
 try{
  await board.submit(account.playerKey,entry)
  account.queue.shift();persist()
 }catch(err){
  if([400,403,409,422].includes(err.status)){
   account.queue.shift();persist()
   message('Рейтинг отклонил результат. Он сохранён на устройстве.')
  }else{
   delay=err.status===429?7000:30000
   message('Результат сохранён. Повторю отправку позже.')
  }
 }finally{
  sending=false;refresh()
  if(account.queue.length)retryTimer=setTimeout(sendScores,delay)
 }
}
async function refreshDay(){
 const date=moscowDay()
 Object.assign(account,await daily(date))
}
async function restore(warn,changed){
 message=warn;refresh=changed
 try{
  const local=JSON.parse(localStorage.getItem(key))
  if(valid(local)){
   if(isPreReset(local)){
    account.profile.powerSaving=local.profile?.powerSaving===true
    account.revision=Math.max(account.revision,local.revision+1)
    account.updatedAt=Math.max(Date.now(),local.updatedAt+1)
    try{localStorage.removeItem(key+'.backup')}catch{}
   }else adopt(local)
  }
 }catch{}
 if(hasCloud()){
  try{await recoverCloud()}catch{message('Telegram CloudStorage недоступно. Загружено локальное сохранение.')}
 }
 migrateLadder(account.profile)
 migrateStreak(account.profile,account.history)
 await refreshDay()
 cache()
 if(hasCloud()&&readyForCloud&&account.revision!==synced&&account.revision>0)void sendCloud()
 void sendScores()
}
async function start({mode,hero,ascension}){
 if(blocked)throw Object.assign(new Error('Перезагрузите игру для синхронизации.'),{status:409})
 if(mode==='normal'&&!heroIds.includes(hero))throw Error('Неизвестный герой')
 if(mode==='normal'&&(!Number.isInteger(ascension)||ascension<0||ascension>account.profile.heroAscension[hero]))throw Error('Возвышение пока закрыто')
 const startedAt=Date.now(),date=moscowDay(startedAt)
 if(mode==='daily'){
  Object.assign(account,await daily(date))
  hero=account.dailyHero;ascension=0
 }
 return {startedAt,runId:randomHex(16),seed:mode==='daily'?account.dailySeed:randomHex(32),date,hero,mode,ascension}
}
function save(run){
 // Смена похода через «Новый забег» равна сдаче для серии, но в рейтинг не идёт.
 if(account.run&&account.run.phase!=='result'&&account.run.runId!==run.runId)account.profile.streak=0
 account.run=run
 const finished=run.phase==='result'
 if(finished&&!account.history.some(v=>v.runId===run.runId)){
  const points=score(run),time=Date.now()
  account.unlocked=record(account.profile,run,points)
  const result=summary(run,points)
  const item={loadout:result.loadout,runId:run.runId,hero:run.hero,name:account.profile.name,mode:run.mode,
   peak:account.profile.achievements.includes('peak'),ascension:run.ascension,crown:!!run.trueEnding,score:points,win:run.won,floor:run.totalFloor,date:run.mode==='daily'?run.date:moscowDay(time),time,me:true}
  account.history.unshift(item)
  // Храним последние походы и лучшие 50 результатов для каждого периода.
  const retain=new Set(['all','day','week'].flatMap(p=>localTop(account.history,p).items.map(v=>v.runId)))
  account.history=account.history.filter((v,i)=>i<100||retain.has(v.runId))
  if(board.canSubmit){
   if(user&&!VERIFY_TELEGRAM)result.displayName=nickname
   account.queue.push(result)
   if(account.queue.length>50)account.queue.shift()
  }
 }
 persist(finished)
 if(finished)void sendScores()
}
async function top(period,personal=false){
 if(!personal&&board.ready){
  try{
   if(sending)await new Promise(r=>setTimeout(r,350))
   return await board.top(account.playerKey,period)
  }catch{message('Общий рейтинг недоступен. Показываю личные результаты.')}
 }
 const local=localTop(account.history,period)
 const crown=account.profile.achievements.includes('trueEnd')
 local.items=local.items.map(v=>({...v,name:nickname,peak:account.profile.achievements.includes('peak')||v.peak,crown:crown||v.crown}))
 return local
}
function flush(){void sendCloud();void sendScores()}
window.addEventListener('online',flush)
window.addEventListener('pagehide',flush)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)flush()
 else {void refreshDay();void sendScores()}
})
window.addEventListener('storage',e=>{
 if(e.key!==key||!e.newValue)return
 try{
  const v=JSON.parse(e.newValue)
  if(valid(v)&&newer(v,account)){
   blocked=true
   message('Поход открыт в другом окне. Обновите страницу.')
  }
 }catch{}
})

