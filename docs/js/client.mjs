import {SUPABASE_URL,SUPABASE_ANON_KEY,VERIFY_TELEGRAM} from './config.js'
import {hasCloud,readCloud,writeCloud} from './cloud.mjs'
import {look} from './season.mjs'
import {remote,summary,moscowDay,daily,record,localTop,normalizeHeroName,migrateStreak,migrateWardrobe,mergeLegacyAccount,JOURNAL_LIMIT} from './records.mjs'
import {heroIds,migrateLadder} from './limits.mjs'
import {score} from './engine.mjs'
import {restoreLimits} from './combat-limits.mjs'
import {createHaptics} from './haptics.mjs'
export {telegram,nav} from './telegram.mjs'
export {account,persist,restore,save,start,top,syncLabel,refreshDay,board}

const tg=window.Telegram?.WebApp
const user=tg?.initDataUnsafe?.user?.id
export function isTelegramSession(){
 return !!tg?.initData&&Number.isSafeInteger(user)&&user>0
}
const site=window.location||globalThis.location
// В модульных тестах нет Location. На опубликованном сайте доступ открывает только Telegram.
const localOnly=!site||site.protocol==='file:'||['localhost','127.0.0.1'].includes(site.hostname)
export let telegramRequired=!localOnly&&!isTelegramSession()
const board=remote({url:localOnly||telegramRequired?'':SUPABASE_URL,key:SUPABASE_ANON_KEY,verify:VERIFY_TELEGRAM},tg?.initData)
const guestKey='spire.game.v2.guest',key=user?'spire.game.v2.tg.'+user:guestKey
const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')
const badges={
 armada:'Адмирал Золотого Флота',drake:'Хозяин Гнезда',surf:'Уха на всю Таверну',hotStreak:'Трижды Топ-1',
 trueEnd:'По ту сторону броска',first:'Первый тост',elite:'Не по зубам',clean:'Без царапин',boss:'Этажом выше',
 gold:'Всё блестит',collector:'Полная стойка',daily:'На связи',win:'Топ-1!',trio:'Золотой триплет',squad:'За одним столом',fellowship:'Пятый стул',seven:'Семеро у огня',summit:'Выше звёзд',peak:'Вершина Шпиля'
}
const challenges={
 armada:'Победить за Капитана Золотого Флота',drake:'Победить за Владыку Драконов и Пламени',surf:'Победить за Вождя Мурлоков и Прибоя',hotStreak:'Одержать три победы подряд',
 trueEnd:'Разбить Печать и победить Архонта',first:'Завершить первый поход',elite:'Победить элиту',clean:'Трижды победить без потери здоровья за один забег',
 boss:'Одолеть первого босса',gold:'Закончить забег с пятью золотыми картами',collector:'Собрать десять реликвий за забег',
 daily:'Завершить забег дня',win:'Покорить Шпиль',trio:'Победить тремя разными героями',squad:'Победить четырьмя разными героями',
 fellowship:'Победить пятью разными героями',seven:'Победить семью разными героями',summit:'Победить на Возвышении V',peak:'Победить на Возвышении XV'
}
const SAVE_EPOCH='v5.3-clean'
const isPreReset=v=>!!v&&v.epoch!==SAVE_EPOCH
let currentLocal=false,previousSettings=null,resetCloud=false
// До первой синхронизации выбираем настройки из более свежего старого снимка.
// Его ревизия нужна только для безопасной публикации новой эпохи.
function resetFrom(v){
 if(!currentLocal&&(!previousSettings||newer(v,previousSettings))){
  account.profile.powerSaving=v.profile?.powerSaving===true
  account.profile.haptics=v.profile?.haptics!==false
  previousSettings={revision:v.revision,updatedAt:v.updatedAt}
 }
 account.revision=Math.max(account.revision,v.revision+1)
 account.updatedAt=Math.max(Date.now(),account.updatedAt,v.updatedAt+1)
}
const account=telegramRequired?{}:{
 version:2,epoch:SAVE_EPOCH,revision:0,updatedAt:0,playerKey:randomHex(32),guest:!user,
 run:null,history:[],queue:[],unlocked:[],profile:{
  name:'Странник',named:false,powerSaving:false,haptics:true,runs:0,wins:0,best:0,streak:0,bestStreak:0,ascension:0,unlocks:[],cards:[],achievements:[],badges,challenges
 }
}
export const buzz=createHaptics({enabled:()=>!telegramRequired&&account.profile.haptics!==false,app:()=>tg})
let message=()=>{},refresh=()=>{},cloudTimer,retryTimer,writing=null,sending=false,readyForCloud=false,localOK=true,synced=-1
let ready=false,canReplace=()=>true,checking=null,offline=false,pending=null,legacyPlayerKey
export let serverConflict=false
function valid(v){
 return v?.version===2&&Number.isSafeInteger(v.revision)&&v.revision>=0&&Number.isSafeInteger(v.updatedAt)&&v.updatedAt>=0&&/^[a-f0-9]{64}$/.test(v.playerKey)&&
  v.profile&&typeof v.profile==='object'&&!Array.isArray(v.profile)&&Array.isArray(v.history)&&Array.isArray(v.queue)&&(!v.run||Array.isArray(v.run.deck))
}
function adopt(v){
 // Данные старого SDK и ключ установки не должны попадать в профиль на сервере.
 for(const field of ['version','revision','updatedAt','playerKey','telegramBound','serverRevision','serverUpdatedAt','profile','run','queue','history','story','unlocked'])account[field]=v[field]
 restoreLimits(account.run?.battle)
 account.epoch=SAVE_EPOCH
 account.profile.badges=badges;account.profile.challenges=challenges
 account.guest=!user
 applyHeroName(account.profile.named===true&&!account.profile.name?.includes?.('@')?normalizeHeroName(account.profile.name):'')
 account.profile.powerSaving=account.profile.powerSaving===true
 account.profile.haptics=account.profile.haptics!==false
}
function applyHeroName(name){
 const profile=account.profile
 profile.named=!!name
 profile.name=name||'Странник'
 for(const entry of account.history)if(entry&&typeof entry==='object')entry.name=profile.name
 for(const entry of account.queue)if(entry&&typeof entry==='object')entry.displayName=profile.name
}
export function setHeroName(raw){
 if(telegramRequired)return false
 const name=normalizeHeroName(raw)
 if(!name)return false
 applyHeroName(name)
 persist(true)
 void sendScores()
 return true
}
function newer(a,b){return a.revision>b.revision||a.revision===b.revision&&a.updatedAt>b.updatedAt}
function gameData(field,value){
 if(/^(user(?:_?id|name)?|(?:first|last)_?name|photo_?url|initData(?:Unsafe)?|(?:telegram|tg)(?:_?id)?|(?:legacy|tg)player_?key|__proto__)$/i.test(field))return undefined
 return value
}
function cache(){
 try{localStorage.setItem(key,JSON.stringify(account));localOK=true}
 catch{localOK=false;message('Устройство не смогло записать сохранение. Проверьте свободное место.')}
}
function syncLabel(){
 if(telegramRequired)return 'Вход через Telegram'
 if(serverConflict)return 'На другом устройстве есть новое сохранение'
 if(!localOnly){
  if(offline)return localOK?'Нет сети · сохранено локально':'Не удалось сохранить'
  if(account.queue.length&&!dirty())return 'Результат ожидает отправки'
  return account.telegramBound&&!dirty()?'Аккаунт Telegram синхронизирован':'Синхронизация с Telegram…'
 }
 if(!localOK&&synced!==account.revision)return 'Не удалось сохранить'
 if(account.queue.length)return 'Результат ожидает отправки'
 if(!hasCloud())return 'Сохранено на устройстве'
 return synced===account.revision?'Сохранено в Telegram':'Сохранено локально · синхронизация'
}
async function recoverCloud(remember){
 const raw=await readCloud()
 const state=raw&&JSON.parse(JSON.stringify(raw),gameData)
 if(state&&!valid(state))throw new Error('Несовместимая версия')
 if(isPreReset(state)){
  resetCloud=true
  resetFrom(state)
  readyForCloud=true
  return
 }
 if(state)remember(state)
 if(state&&(!currentLocal||newer(state,account))){
  if(currentLocal&&account.revision>0&&account.run?.runId!==state.run?.runId)backup()
  adopt(state)
  currentLocal=true
 }
 if(state&&state.revision===account.revision&&state.updatedAt===account.updatedAt)synced=account.revision
 readyForCloud=true
}
function migrate(){
 migrateLadder(account.profile,account.history)
 migrateStreak(account.profile,account.history)
 migrateWardrobe(account.profile)
 // Сохраняем право на подарок только от непосредственно предыдущего похода.
 account.profile.reachedBoss=account.run?account.run.totalFloor>=15:
  (account.profile.reachedBoss??(account.history[0]?.floor>=15))
}
function notify(name){
 if(ready)window.dispatchEvent?.(new Event(name))
}
function serverState(row){
 const payload=row?.payload
 const state={...payload,playerKey:account.playerKey,telegramBound:true,serverRevision:row?.revision,serverUpdatedAt:row?.updatedAt}
 if(!valid(state)||isPreReset(state)||state.revision!==row.revision||state.updatedAt!==row.updatedAt)throw Error('Некорректное сохранение')
 return state
}
function backup(){
 try{localStorage.setItem(key+'.backup',JSON.stringify(account))}catch{}
}
function conflict(state){
 clearTimeout(cloudTimer)
 pending=state
 serverConflict=true
 notify('spire-conflict')
}
function replaceState(state){
 adopt(state)
 migrate()
 cache()
 refresh()
 notify('spire-sync')
}
export function acceptServer(){
 if(!pending)return
 backup()
 const state=pending
 pending=null
 serverConflict=false
 replaceState(state)
 void sendScores()
}
function failed(err){
 if(err.status===401||err.status===403){
  telegramRequired=true
  notify('spire-auth')
 }else offline=true
 refresh()
}
function dirty(){
 return account.revision!==account.serverRevision||account.updatedAt!==account.serverUpdatedAt
}
async function loadServer(legacy=[]){
 try{
  for(const old of legacy)if(old.playerKey!==legacyPlayerKey)await board.loadAccount(old.playerKey)
  const row=await board.loadAccount(legacyPlayerKey)
  offline=false
  if(row.found===false){
   // Создание с нулевой базой не заменит снимок, который успело отправить второе устройство.
   account.telegramBound=!legacy.length
   account.serverRevision=account.serverUpdatedAt=0
   for(const old of legacy)if(old.playerKey!==account.playerKey)mergeLegacyAccount(account,old)
   if(legacy.length>1)applyHeroName(account.profile.named?normalizeHeroName(account.profile.name):'')
   if(!account.revision){account.revision=1;account.updatedAt=Date.now()}
   return
  }
  if(row.found!==true)throw Error('Некорректный ответ')
  const state=serverState(row)
  if(legacy.length){
   backup()
   for(const old of legacy)mergeLegacyAccount(state,old)
  }else if(account.telegramBound||ready){
   // При обрыве связи во время переноса объединённый снимок ещё ждёт записи.
   if(!dirty()&&!newer(state,account))return
   if(dirty()){
    if(state.revision===account.revision&&state.updatedAt===account.updatedAt)return
    if(state.revision===account.serverRevision&&state.updatedAt===account.serverUpdatedAt)return
    return conflict(state)
   }
  }
  if(ready&&!canReplace())return conflict(state)
  legacyPlayerKey=undefined
  replaceState(state)
 }catch(err){
  failed(err)
  if(!ready&&!telegramRequired&&!account.telegramBound)throw Error('Не удалось загрузить аккаунт Telegram')
 }
}
export async function syncFromServer(){
 if(localOnly||telegramRequired||serverConflict||!ready)return
 if(writing)await writing
 if(serverConflict||telegramRequired)return
 if(!checking)checking=loadServer().finally(()=>{checking=null;refresh()})
 await checking
 if(!offline&&dirty())await sendCloud()
}
async function publishServer(){
 const {version,epoch,revision,updatedAt,run,history,profile,story,queue,unlocked,serverRevision,serverUpdatedAt}=account
 const {badges,challenges,...progress}=profile
 const payload={version,epoch,revision,updatedAt,telegramBound:true,profile:progress,run,history,story,queue,unlocked}
 try{
  const result=await board.saveAccount(payload,serverRevision,serverUpdatedAt,legacyPlayerKey)
  offline=false
  if(result.stale)return conflict(serverState(result.server))
  if(result.ok!==true||result.revision!==revision)throw Error('Нет подтверждения записи')
  account.telegramBound=true
  account.serverRevision=revision
  account.serverUpdatedAt=updatedAt
  legacyPlayerKey=undefined
  cache()
 }catch(err){failed(err)}
 finally{
  writing=null
  refresh()
  if(!serverConflict&&!telegramRequired){
   if(hasCloud()&&account.revision===revision)void writeCloud(account,{resetCloud}).catch(()=>{})
   if(dirty())cloudTimer=setTimeout(sendCloud,offline?15000:850)
   else if(!retryTimer)void sendScores()
  }
 }
}
function sendCloud(){
 clearTimeout(cloudTimer)
 if(telegramRequired||writing||checking||serverConflict||!ready)return
 if(!localOnly){
  if(!dirty())return
  writing=publishServer()
  return writing
 }
 if(!hasCloud()||synced===account.revision)return
 writing=publishCloud()
 return writing
}
async function publishCloud(){
 let rev=account.revision
 let delay=850
 try{
  if(!readyForCloud){
   const state=await readCloud()
   if(state&&!valid(state))throw Object.assign(new Error(),{code:'CLOUD_STALE'})
   if(isPreReset(state)){
    resetCloud=true
    resetFrom(state)
    rev=account.revision;cache()
   }else if(state&&(newer(state,account)||state.playerKey!==account.playerKey))throw Object.assign(new Error(),{code:'CLOUD_STALE'})
   readyForCloud=true
  }
  if(await writeCloud(account,{resetCloud})){synced=rev;resetCloud=false}
 }catch(err){
  if(err.code==='CLOUD_STALE'){
   const state=await readCloud().catch(()=>null)
   if(valid(state)&&!isPreReset(state))conflict(state)
   else delay=15000
  }else delay=15000
 }finally{
  writing=null;refresh()
  if(!serverConflict&&synced!==account.revision)cloudTimer=setTimeout(sendCloud,delay)
 }
}
function persist(immediate=false){
 if(telegramRequired||!ready)return
 currentLocal=true
 account.revision++;account.updatedAt=Math.max(Date.now(),account.updatedAt+1);cache()
 if(!localOnly||hasCloud()){
  clearTimeout(cloudTimer)
  if(immediate)void sendCloud()
  else cloudTimer=setTimeout(sendCloud,850)
 }
 refresh()
}
export async function saveBeforeUpdate(){
 if(serverConflict)return
 // Если Telegram ещё пишет предыдущий снимок, отправим новый сразу после него.
 const previous=writing
 persist(true)
 if(!writing)return
 const latest=previous?previous.then(sendCloud):writing
 let timer
 try{
  await Promise.race([latest,new Promise(resolve=>{timer=setTimeout(resolve,700)})])
 }finally{clearTimeout(timer)}
}
async function sendScores(){
 clearTimeout(retryTimer);retryTimer=null
 if(!ready||telegramRequired||serverConflict||!account.profile.named||sending||!board.canSubmit||!account.queue.length)return
 // При конфликте двух устройств в рейтинг должен попасть результат подтверждённого похода.
 if(!localOnly&&dirty())return
 sending=true
 let delay=6000
 const entry=account.queue[0]
 try{
  await board.submit(account.playerKey,entry)
  if(account.queue[0]===entry){account.queue.shift();persist(!localOnly)}
 }catch(err){
  if(!localOnly&&[401,403].includes(err.status))failed(err)
  else if([400,403,409,422].includes(err.status)&&account.queue[0]===entry){
   account.queue.shift();persist()
   message('Рейтинг отклонил результат. Он сохранён на устройстве.')
  }else{
   delay=err.status===429?7000:30000
   message('Результат сохранён. Повторю отправку позже.')
  }
 }finally{
  sending=false;refresh()
  if(!telegramRequired&&account.queue.length)retryTimer=setTimeout(sendScores,delay)
 }
}
async function refreshDay(){
 const date=moscowDay()
 Object.assign(account,await daily(date))
}
async function restore(warn,changed,canAdopt=()=>true){
 if(telegramRequired)return
 message=warn;refresh=changed;canReplace=canAdopt
 const legacy=new Map()
 const remember=state=>{
  if(localOnly||state.telegramBound===true)return
  const prev=legacy.get(state.playerKey)
  if(!prev||newer(state,prev))legacy.set(state.playerKey,state)
 }
 try{
  const local=JSON.parse(localStorage.getItem(key),gameData)
  if(valid(local)){
   if(isPreReset(local))resetFrom(local)
   else {currentLocal=true;remember(local);adopt(local)}
  }
  const backup=localStorage.getItem(key+'.backup')
  if(backup&&isPreReset(JSON.parse(backup)))localStorage.removeItem(key+'.backup')
 }catch{}
 let guest=false
 if(!localOnly&&!currentLocal)try{
  const old=JSON.parse(localStorage.getItem(guestKey),gameData)
  if(valid(old)&&!isPreReset(old)&&old.telegramBound!==true){remember(old);adopt(old);currentLocal=guest=true}
 }catch{}
 if(hasCloud()&&(localOnly||!account.telegramBound)){
  try{await recoverCloud(remember)}catch{if(localOnly)message('Telegram CloudStorage недоступно. Загружено локальное сохранение.')}
 }
 const sources=[...legacy.values()].sort((a,b)=>b.updatedAt-a.updatedAt)
 if(!localOnly){
  legacyPlayerKey=sources[0]?.playerKey
  await loadServer(sources)
  if(telegramRequired)return
 }
 migrate()
 await refreshDay()
 // До первого хода можно повторить перенос поверх снимка, который успел
 // создать второй клиент. Для последующих конфликтов нужен выбор игрока.
 if(legacy.size&&!offline&&dirty()){
  await publishServer()
  if(telegramRequired)return
  if(pending){
   for(const old of sources)mergeLegacyAccount(pending,old)
   acceptServer()
  }
 }
 ready=true
 cache()
 if(guest&&localOK)try{localStorage.removeItem(guestKey)}catch{}
 if(!localOnly){
  if(!offline&&dirty())await sendCloud()
 }else if(hasCloud()&&readyForCloud&&account.revision!==synced&&account.revision>0)void sendCloud()
 void sendScores()
}
async function start({mode,hero,ascension}){
 if(telegramRequired||!ready)throw Error('Войдите через Telegram')
 if(serverConflict)throw Object.assign(new Error('Примите новое сохранение, чтобы продолжить.'),{status:409})
 if(!['normal','daily','endless'].includes(mode))throw Error('Неизвестный режим')
 if(mode!=='daily'&&!heroIds.includes(hero))throw Error('Неизвестный герой')
 if(mode==='endless'){
  if(account.profile.heroPeak[hero]!==true)throw Error('Сначала победите на Возвышении XV за этого героя')
  ascension=15
 }
 if(mode==='normal'&&(!Number.isInteger(ascension)||ascension<0||ascension>account.profile.heroAscension[hero]))throw Error('Возвышение пока закрыто')
 const startedAt=Date.now(),date=moscowDay(startedAt)
 if(mode==='daily'){
  Object.assign(account,await daily(date))
  hero=account.dailyHero;ascension=0
 }
 return {startedAt,roadGift:mode==='normal'&&account.profile.reachedBoss===true,runId:randomHex(16),seed:mode==='daily'?account.dailySeed:randomHex(32),date,hero,mode,ascension}
}
function save(run){
 if(!ready||telegramRequired)return
 // Смена похода через «Новый забег» равна сдаче для серии, но в рейтинг не идёт.
 if(account.run&&account.run.phase!=='result'&&account.run.runId!==run.runId)account.profile.streak=0
 account.run=run
 account.profile.reachedBoss=run.totalFloor>=15
 const finished=run.phase==='result'
 if(finished&&!account.history.some(v=>v.runId===run.runId)){
  const points=score(run),time=Date.now()
  account.unlocked=record(account.profile,run,points)
  const result=summary(run,points,look(account.profile,'title'))
  const item={loadout:result.loadout,runId:run.runId,hero:run.hero,name:account.profile.name,mode:run.mode,
   ...(run.mode==='endless'?{exitedSafely:result.exitedSafely}:{}),
   act:run.act,biomes:run.biomes,streak:account.profile.streak,foe:run.won?null:run.foe||null,
   ...(run.relics.length>24?{relicCount:run.relics.length}:{}),
   peak:account.profile.achievements.includes('peak'),ascension:run.ascension,crown:!!run.trueEnding,score:points,win:run.won,floor:run.totalFloor,date:run.mode==='daily'?run.date:moscowDay(time),time,me:true}
  account.history.unshift(item)
  // Когда запись выходит из журнала, её сборка по-прежнему нужна личному рейтингу.
  const older=account.history[JOURNAL_LIMIT]
  if(older)for(const field of ['foe','streak','act','biomes','relicCount'])if(field!=='act'||older.mode!=='endless')delete older[field]
  // Храним последние походы и лучшие 50 результатов для каждого периода.
  const retain=new Set(['all','day','week','endless'].flatMap(p=>localTop(account.history,p).items.map(v=>v.runId)))
  account.history=account.history.filter((v,i)=>i<100||retain.has(v.runId))
  if(board.canSubmit){
   result.displayName=account.profile.name
   account.queue.push(result)
   if(account.queue.length>50)account.queue.shift()
  }
 }
 persist(finished)
 if(finished)void sendScores()
}
async function top(period,personal=false){
 if(telegramRequired||!ready)throw Error('Войдите через Telegram')
 if(!personal&&board.ready){
  try{
   if(!localOnly&&writing)await writing
   if(sending)await new Promise(r=>setTimeout(r,350))
   return await board.top(account.playerKey,period)
  }catch(err){
   if(!localOnly&&[401,403].includes(err.status))failed(err)
   else message('Общий рейтинг недоступен. Показываю личные результаты.')
  }
 }
 const local=localTop(account.history,period)
 const crown=account.profile.achievements.includes('trueEnd')
 local.items=local.items.map(v=>({...v,name:account.profile.name,peak:account.profile.achievements.includes('peak')||v.peak,crown:crown||v.crown}))
 return local
}
let lastFocus=-Infinity
function resume(){
 if(!ready||telegramRequired||document.hidden||Date.now()-lastFocus<3000)return
 lastFocus=Date.now()
 void refreshDay()
 void syncFromServer()
 void sendScores()
}
function flush(){void sendCloud();void sendScores()}
if(!localOnly){
 window.addEventListener('focus',resume)
 tg?.onEvent?.('activated',resume)
}
window.addEventListener('online',()=>{if(localOnly)flush();else {void syncFromServer();void sendScores()}})
window.addEventListener('pagehide',flush)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)flush()
 else resume()
})
window.addEventListener('storage',e=>{
 if(!ready||e.key!==key||!e.newValue)return
 try{
  const v=JSON.parse(e.newValue,gameData)
  if(valid(v)&&!isPreReset(v)&&newer(v,account)){
   if(!localOnly){
    if(v.serverRevision===v.revision)void syncFromServer()
    return
   }
   conflict(v)
  }
 }catch{}
})

