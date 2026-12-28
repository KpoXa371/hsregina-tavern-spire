import {styles} from './season.mjs'
import {buildAffinity} from './draft.mjs'
import {CARDS,RELICS,ENEMIES} from './content.mjs'
import {heroBuilds,cardBranches} from './synergy.mjs'
import {heroIds,migrateLadder} from './limits.mjs'
export {remote,summary,moscowDay,daily,record,localTop}

// Совпадает с правилами spire_submit. Переносы, табы и невидимые знаки недопустимы.
const letters=/[A-Za-zА-Яа-яЁё0-9]/u
export function normalizeHeroName(raw){
 if(typeof raw!=='string'||/[^A-Za-zА-Яа-яЁё0-9_ @-]/u.test(raw))return ''
 const name=raw.replace(/^ *@? */,'').replace(/ +$/,'').replace(/ +/g,' ')
 if(name.length<2||name.length>24||!letters.test(name)||/@|http/i.test(name))return ''
 return name
}

const titles=['Страж','Капитан','Чародей','Рыцарь','Певец','Мастер','Вестник','Летописец','Хранитель','Гроза','Фея','Леди']
const lands=['Лунной бухты','Вьюги','Семи морей','Очага','Хрусталя','Таверны','Шпиля','Искр','Золотой стаи','Сумерек','Драконов','Рассвета']
export function randomHeroName(){
 const [a,b]=crypto.getRandomValues(new Uint32Array(2))
 return titles[a%titles.length]+' '+lands[b%lands.length]
}

export function recordName(row,local,profileName){
 if(local)return normalizeHeroName(profileName)||'Странник'
 return row.name?.startsWith('@')?'Странник':normalizeHeroName(row.name)||'Странник'
}

const configError=()=>{
 const err=new Error('Проверьте публичные параметры Supabase в js/config.js')
 err.status=400
 return err
}
function publicKey(key){
 if(/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))return true
 try{
  const [,part]=key.split('.')
  return JSON.parse(atob(part.replaceAll('-','+').replaceAll('_','/'))).role==='anon'
 }catch{return false}
}
function validEntry(row,endless){
 return row && typeof row.name==='string' && row.name.length<=100 &&
  heroIds.includes(row.hero) && Number.isSafeInteger(row.floor) &&
  row.floor>=0 && Number.isSafeInteger(row.score) && row.score>=0 &&
  (endless?row.floor<=9999&&row.score<=5000000&&Number.isInteger(row.act)&&row.act>0&&row.act<=667&&typeof row.exitedSafely==='boolean':
   row.mode!=='endless'&&row.floor<=47&&row.score<=32500)
}
function remote({url,key,verify},initData,request=fetch){
 url=url.trim().replace(/\/+$/,'');key=key.trim()
 const ready=!!(url&&key)
 const signed=verify&&!!initData
 async function rpc(name,player,payload){
  if(verify&&!signed)throw new Error('Войдите через Telegram')
  if(!/^https:\/\/[a-z0-9][a-z0-9-]*\.supabase\.co$/i.test(url)||!publicKey(key))throw configError()
  const headers={'Content-Type':'application/json',apikey:key}
  if(!key.startsWith('sb_publishable_'))headers.Authorization='Bearer '+key
  const path=signed?'functions/v1/verify-telegram-score':'rest/v1/rpc/'+name
  const body=signed?{initData,...payload}:{p_player_key:player,...payload}
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),9000)
  try{
   const res=await request(`${url}/${path}`,{
    method:'POST',headers,body:JSON.stringify(body),cache:'no-store',
    referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal
   })
   const data=await res.json().catch(()=>null)
   if(!res.ok||!data)throw Object.assign(new Error('Рейтинг временно недоступен'),{status:data?.code==='PT429'?429:res.status})
   return data
  }finally{clearTimeout(timer)}
 }
 return {
  ready,
  canSubmit:ready&&(!verify||signed),
  loadAccount:async legacyPlayerKey=>{
   if(!signed)throw configError()
   return rpc(null,null,{action:'load_account',legacyPlayerKey})
  },
  saveAccount:async(payload,baseRevision,baseUpdatedAt,legacyPlayerKey)=>{
   if(!signed)throw configError()
   const {revision,updatedAt,epoch}=payload
   return rpc(null,null,{action:'save_account',revision,updatedAt,epoch,payload,legacyPlayerKey,baseRevision,baseUpdatedAt})
  },
  submit:async(player,run)=>{
   if(verify&&!signed)throw new Error('Войдите через бот, чтобы участвовать в рейтинге')
   const result=await rpc('submit_run_score',player,{p_run:run})
   if(result.ok!==true||result.score!==run.score)throw new Error('Не получено подтверждение результата')
   return result
  },
  top:async(player,period)=>{
   const data=await rpc('get_leaderboard',player,{p_period:period})
   if(!Array.isArray(data.items)||!/^\d{4}-\d\d-\d\d$/.test(data.date))throw new Error('Некорректный рейтинг')
   const endless=period==='endless'
   const items=data.items.filter(row=>validEntry(row,endless)).slice(0,50)
   return {date:data.date,items:endless?items.map(row=>({...row,mode:'endless'})):items,local:false}
  }
 }
}
// Для рейтинга достаточно четырёх разных карт. Не передаём полную колоду,
// историю ходов, временные поля экземпляров карт или внутренние данные профиля.
const grades={common:0,rare:1,epic:2,legendary:3}
const titleField=title=>typeof title==='string'&&Object.hasOwn(styles,title)?{title}:{}
export function runLoadout(run,title='classic'){
 const {hero,deck,relics}=run
 if(!heroIds.includes(hero)||!Array.isArray(deck)||!Array.isArray(relics))return null
 const [lead,second]=Object.entries(buildAffinity(run)).sort((a,b)=>b[1]-a[1])
 // При двух сопоставимых активных ветках оставляем подпись «Смешанная сборка».
 const build=lead[1]>=2&&(second[1]<2||lead[1]>=1.25*second[1])?lead[0]:null
 const value=c=>Number(!!c.triplet)*10+Number(!!c.gold)*3+grades[CARDS[c.id].rarity]*2+
   Number(cardBranches(c.id,hero).includes(build))-Number(!!CARDS[c.id].basic)*2
 const best=new Map()
 for(const c of deck){
  if(!Object.hasOwn(CARDS,c.id)||['status','curse'].includes(CARDS[c.id].type))continue
  if(!best.has(c.id)||value(c)>value(best.get(c.id)))best.set(c.id,c)
 }
 const cards=[...best.values()].sort((a,b)=>value(b)-value(a)).slice(0,4)
  .map(({id,gold,triplet})=>({id,gold:!!gold,triplet:!!triplet}))
 return {...titleField(title),build,deckSize:deck.length,cards,relics:relics.filter(id=>Object.hasOwn(RELICS,id)).slice(0,24)}
}

// Из старых или более новых версий рейтинга показываем только известные
// предметы. Не используем произвольные строки из сети как HTML или команды.
export function readLoadout(data,hero){
 if(!heroIds.includes(hero)||!data||!Number.isInteger(data.deckSize)||data.deckSize<0||data.deckSize>999||
    !Array.isArray(data.cards)||!Array.isArray(data.relics)||data.cards.length>4||
    data.cards.length>data.deckSize||data.relics.length>24)return null
 const known=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id)
 const cards=data.cards.filter(c=>c&&known(CARDS,c.id)&&typeof c.gold==='boolean'&&typeof c.triplet==='boolean')
   .map(({id,gold,triplet})=>({id,gold,triplet}))
 return {...titleField(data.title),deckSize:data.deckSize,build:heroBuilds[hero]?.includes(data.build)?data.build:null,cards,
  relics:data.relics.filter(id=>known(RELICS,id))}
}
function summary(run,score,title){
 const {runId,mode,date,seed,hero,ascension,act,totalFloor,won,startedAt}=run
 const {fights,elites,bosses,perfect}=run.stats
 const result={runId,mode,date,seed,hero,ascension,act,totalFloor,won,startedAt,score,loadout:runLoadout(run,title),shards:run.shards||[],trueEnding:!!run.trueEnding,stats:{fights,elites,bosses,perfect}}
 if(mode==='endless')Object.assign(result,{exitedSafely:!!run.exitedSafely,shards:[],trueEnding:false})
 return result
}
function moscowDay(now=Date.now()){return new Date(now+10800000).toISOString().slice(0,10)}
async function daily(date=moscowDay()){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(date))
 const dailySeed=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
 const index=new DataView(bytes).getUint32(0,false)%heroIds.length
 return {date,dailySeed,dailyHero:heroIds[index]}
}
// В истории сначала идут последние походы. Если она уже сокращена, после
// первой сотни лежат только рекорды, между которыми могли быть поражения.
export function migrateStreak(p,history=[]){
 const valid=n=>Number.isSafeInteger(n)&&n>=0
 if(!valid(p.streak)||!valid(p.bestStreak)){
  let latest=0,best=0,chain=0,atStart=true
  const seen=new Set()
  for(const entry of p.runs>history.length?history.slice(0,100):history){
   if(entry?.runId&&seen.has(entry.runId))continue
   if(entry?.runId)seen.add(entry.runId)
   if((entry?.win??entry?.won)===true){
    chain++
    if(atStart)latest++
    best=Math.max(best,chain)
   }else{
    chain=0
    atStart=false
   }
  }
  if(!valid(p.streak))p.streak=latest
  if(!valid(p.bestStreak))p.bestStreak=best
 }
 p.bestStreak=Math.max(p.bestStreak,p.streak)
 return p
}
// Не храним вторую копию сборки в облаке. Журнал читает последние 15
// локальных результатов до сортировки, обрезки и глобальных значков рейтинга.
export const JOURNAL_LIMIT=15
export function journalEntries(history){
 return history.filter(row=>row&&heroIds.includes(row.hero)&&Number.isSafeInteger(row.floor)&&Number.isSafeInteger(row.score)).slice(0,JOURNAL_LIMIT)
}

export function journalOutcome(t){
 if(t.mode==='endless'&&t.exitedSafely)return 'Вышел с трофеем'
 if(t.win)return t.crown?'Истинный финал':'Победа'
 if(t.foe==='surrender')return 'Поход завершён досрочно'
 const causes={event:'Ловушка события',poison:'Яд',bleed:'Кровотечение',scam:'Скам',debt:'Долг трактиру',bloodOath:RELICS.bloodOath?.name,pressure:'Давление глубины'}
 if(Object.hasOwn(causes,t.foe))return 'Причина поражения · '+causes[t.foe]
 return Object.hasOwn(ENEMIES,t.foe)?'Последний удар · '+ENEMIES[t.foe].name:'Поражение'
}

function wardrobeWins(p){
 return {armada:p.unlocks?.includes('pirate'),drake:p.unlocks?.includes('dragon'),surf:p.unlocks?.includes('murloc'),hotStreak:p.bestStreak>=3}
}
export function migrateWardrobe(p){
 p.achievements??=[]
 for(const [id,earned] of Object.entries(wardrobeWins(p))){
  if(earned&&!p.achievements.includes(id))p.achievements.push(id)
 }
 return p
}
// На новом устройстве уже могли начать поход до переноса старого профиля.
export function mergeLegacyAccount(state,old){
 const current=migrateLadder(state.profile,state.history),previous=migrateLadder(old.profile,old.history)
 // Ревизии двух установок независимы. При равном времени оставляем серверный вариант.
 const fresher=old.updatedAt>state.updatedAt
 const union=(a,b)=>[...new Set([...(a||[]),...(b||[])])]
 const known=new Set(state.history.map(r=>r.runId))
 const pending=new Set(state.queue.map(r=>r.runId))
 for(const r of old.queue)if(!pending.has(r.runId)&&!known.has(r.runId))state.queue.push(r)
 for(const row of old.history)if(row.runId&&!known.has(row.runId)){
  known.add(row.runId);state.history.push(row)
 }
 state.history.sort((a,b)=>(b.time||0)-(a.time||0))
 // История ограничена, и два устройства могут содержать одни и те же победы.
 current.runs=Math.max(current.runs||0,previous.runs||0,state.history.length)
 current.wins=Math.max(current.wins||0,previous.wins||0,state.history.filter(r=>r.win??r.won).length)
 for(const field of ['best','bestStreak','bestEndless'])current[field]=Math.max(current[field]||0,previous[field]||0)
 for(const field of ['cards','unlocks','achievements'])current[field]=union(current[field],previous[field])
 for(const hero of heroIds){
  if(current.heroAscension[hero]<previous.heroAscension[hero]){
   current.heroAscension[hero]=previous.heroAscension[hero]
   current.selectedAscension[hero]=previous.selectedAscension[hero]
  }
  if(previous.heroPeak[hero])current.heroPeak[hero]=true
 }
 if(previous.named&&(fresher||!current.named)){current.name=previous.name;current.named=true}
 const takeRun=old.run&&!known.has(old.run.runId)&&(fresher||!state.run||state.run.phase==='result')
 if(takeRun){
  state.run=old.run
  current.streak=previous.streak
  current.tutorial=previous.tutorial
  if(!old.story&&state.story)state.story.current=null
 }
 if(old.story){
  const active=takeRun||!state.story||(!state.run&&fresher)?old.story:state.story
  const other=active===old.story?state.story:old.story
  if(other){
   for(const k of ['seen','events','cards','relics','bosses','potions','spirits'])active[k]=union(active[k],other[k])
   for(const k of ['routes','choices','openings'])active[k]={...other[k],...active[k]}
  }
  state.story=active
 }
 state.revision++
 state.updatedAt=Math.max(Date.now(),state.updatedAt+1,old.updatedAt+1)
 state.telegramBound=false
}
function record(p,run,points){
 migrateLadder(p)
 migrateStreak(p)
 const t=run.stats
 p.runs++
 if(run.mode==='endless')p.bestEndless=Math.max(p.bestEndless||0,points)
 else p.best=Math.max(p.best,points)
 p.streak=run.won?p.streak+1:0
 p.bestStreak=Math.max(p.bestStreak,p.streak)
 if(run.won){
  p.wins++
  if(!p.unlocks.includes(run.hero))p.unlocks.push(run.hero)
  if(run.mode==='normal'){
    if(run.ascension===15)p.heroPeak[run.hero]=true
    const next=Math.min(15,run.ascension+1)
    if(next>p.heroAscension[run.hero]){
      run.openedAscension=next
      p.heroAscension[run.hero]=next
      p.selectedAscension[run.hero]=next
    }
    p.ascension=Math.max(p.ascension,next)
  }
 }
 p.cards=[...new Set([...p.cards,...run.deck.map(c=>c.id)])]
 const winners=heroIds.filter(id=>p.unlocks.includes(id)).length
 const conditions={
   ...wardrobeWins(p),
   trueEnd:!!run.trueEnding,first:true,elite:t.elites>0,clean:t.perfect>=3,boss:t.bosses>0,
   gold:run.deck.filter(c=>c.gold).length>=5,collector:run.relics.length>=10,daily:run.mode==='daily',
   win:run.won,trio:winners>=3,squad:winners>=4,fellowship:winners>=5,seven:winners>=7,
   summit:run.won&&run.ascension>=5,peak:run.won&&run.mode==='normal'&&run.ascension===15
 }
 const unlocked=Object.keys(conditions).filter(k=>conditions[k]&&!p.achievements.includes(k))
 p.achievements.push(...unlocked)
 return unlocked
}
function localTop(history,period,date=moscowDay()){
 const weekday=new Date(date+'T00:00:00Z').getUTCDay()
 const monday=new Date(Date.parse(date)-((weekday+6)%7)*86400000).toISOString().slice(0,10)
 const items=history.filter(r=>period==='endless'?r.mode==='endless':r.mode!=='endless'&&
   (period==='all'||(period==='week'?r.date>=monday&&r.date<=date:r.mode==='daily'&&r.date===date)))
   .sort((a,b)=>b.score-a.score||a.time-b.time).slice(0,50)
 return {date,items,local:true}
}

