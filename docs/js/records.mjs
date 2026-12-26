import {heroIds,migrateLadder} from './limits.mjs'
export {remote,summary,moscowDay,daily,record,localTop}

export function playerName(user){
 if(typeof user?.username==='string'&&/^[a-zA-Z0-9_]{1,32}$/.test(user.username))return '@'+user.username
 const first=typeof user?.first_name==='string'?user.first_name.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]/gu,'').replace(/\s+/g,' ').trim():''
 return [...first].slice(0,40).join('')||(user?'Странник Таверны':'Гость')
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
function validEntry(row){
 return row && typeof row.name==='string' && row.name.length<=100 &&
  heroIds.includes(row.hero) && Number.isSafeInteger(row.floor) &&
  row.floor>=0 && row.floor<=47 && Number.isSafeInteger(row.score) && row.score>=0
}
function remote({url,key,verify},initData,request=fetch){
 url=url.trim().replace(/\/+$/,'');key=key.trim()
 const ready=!!(url&&key)
 const signed=verify&&!!initData
 async function rpc(name,player,payload){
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
  submit:async(player,run)=>{
   if(verify&&!signed)throw new Error('Войдите через бот, чтобы участвовать в рейтинге')
   const result=await rpc('submit_run_score',player,{p_run:run})
   if(result.ok!==true||result.score!==run.score)throw new Error('Не получено подтверждение результата')
   return result
  },
  top:async(player,period)=>{
   const data=await rpc('get_leaderboard',player,{p_period:period})
   if(!Array.isArray(data.items)||!/^\d{4}-\d\d-\d\d$/.test(data.date))throw new Error('Некорректный рейтинг')
   return {date:data.date,items:data.items.filter(validEntry).slice(0,50),local:false}
  }
 }
}
function summary(run,score){
 const {runId,mode,date,seed,hero,ascension,act,totalFloor,won,startedAt}=run
 const {fights,elites,bosses,perfect}=run.stats
 return {runId,mode,date,seed,hero,ascension,act,totalFloor,won,startedAt,score,shards:run.shards||[],trueEnding:!!run.trueEnding,stats:{fights,elites,bosses,perfect}}
}
function moscowDay(now=Date.now()){return new Date(now+10800000).toISOString().slice(0,10)}
async function daily(date=moscowDay()){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(date))
 const dailySeed=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
 const index=new DataView(bytes).getUint32(0,false)%heroIds.length
 return {date,dailySeed,dailyHero:heroIds[index]}
}
function record(p,run,points){
 migrateLadder(p)
 const t=run.stats
 p.runs++;p.best=Math.max(p.best,points)
 if(run.won){
  p.wins++
  if(!p.unlocks.includes(run.hero))p.unlocks.push(run.hero)
  if(run.mode==='normal'){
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
   trueEnd:!!run.trueEnding,first:true,elite:t.elites>0,clean:t.perfect>=3,boss:t.bosses>0,
   gold:run.deck.filter(c=>c.gold).length>=5,collector:run.relics.length>=10,daily:run.mode==='daily',
   win:run.won,trio:winners>=3,squad:winners>=4,fellowship:winners>=5,
   summit:run.won&&run.ascension>=5,peak:run.won&&run.mode==='normal'&&run.ascension===15
 }
 const unlocked=Object.keys(conditions).filter(k=>conditions[k]&&!p.achievements.includes(k))
 p.achievements.push(...unlocked)
 return unlocked
}
function localTop(history,period,date=moscowDay()){
 const weekday=new Date(date+'T00:00:00Z').getUTCDay()
 const monday=new Date(Date.parse(date)-((weekday+6)%7)*86400000).toISOString().slice(0,10)
 const items=history.filter(r=>period==='all'||(period==='week'?r.date>=monday&&r.date<=date:r.mode==='daily'&&r.date===date))
   .sort((a,b)=>b.score-a.score||a.time-b.time).slice(0,50)
 return {date,items,local:true}
}

