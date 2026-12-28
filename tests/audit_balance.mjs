// Независимая диагностика. Отдельная серия для каждой заранее объявленной ветки.
// В ней нет подмены колоды, бесплатных карт и перезапуска неудачных походов.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {decide,decideSecret,value} from './simulate_balance.mjs'
import {createRun,act,canChoose,HEROES,CARDS,RELICS,EVENTS} from '../docs/js/engine.mjs'
import {heroBuilds,cardBranches} from '../docs/js/synergy.mjs'
const digest=text=>createHash('sha256').update(text).digest('hex')
const plus=(o,k,n=1)=>{o[k]=(o[k]||0)+n}
const row=(o,k)=>o[k]??={}
const stats=()=>({runs:0,wins:0,battles:0,turns:0,damage:0,block:0,str:0,permanentStr:0,dex:0,plays:0,energy:0,early:{}})
function sample(b,p){
 const v=b.status
 for(const [k,n] of [['str',v.str],['permanentStr',(v.str||0)-(b.gemStrength||0)],['dex',v.dex],['block',b.block],['plays',b.plays],['energy',b.energy]]){
  if(n>p[k])p[k]=n
  if(b.turn<=3&&n>(p.early[k]||0))p.early[k]=n
 }
}
function offered(s,a,branch){
 if(!branch)return a
 const held=new Set(s.deck.map(c=>c.id))
 const matches=id=>cardBranches(id,s.hero).includes(branch)
 const owned=[...held].filter(matches).length
 // Строим ядро из трёх разных карт. Выбор среди нескольких предложений
 // использует ту же оценку, что и у обычного бота. Не жертвуем удалением
 // проклятий или полезной реликвией ради покупки четвёртой копии.
 const preferred=offers=>offers.reduce((i,c,j)=>{
  if(!c||!matches(c.id)||held.has(c.id))return i
  return i<0||value(c,s)>value(offers[i],s)?j:i
 },-1)
 if(s.phase==='reward'){
  const i=preferred(s.reward.cards)
  if(i>=0&&s.deck.length<24){
   const rival=a.type==='take'?value(s.reward.cards[a.index],s):7
   if(owned<3||value(s.reward.cards[i],s)+2>=rival)return {type:'take',index:i}
  }
 }
 if(s.phase==='accessory'){
  const i=s.accessory.options.findIndex(id=>RELICS[id].build===branch)
  if(i>=0)return {type:'accessory',index:i}
 }
 if(s.phase==='shop'&&owned<3&&a.type!=='remove'&&s.shop.items[a.index]?.type!=='relic'){
  const i=preferred(s.shop.items.map(g=>g.type==='card'&&!g.sold&&g.price<=s.gold?g:null))
  if(i>=0&&s.deck.length<24)return {type:'buy',index:i}
 }
 return a
}
export function diagnose({hero,kind,n,branch,level=0,base=0}){
 const detail=!branch
 const report=stats(),opponents={},rooms={},choices={},shop={},rules={}
 const early=report.early
 for(let i=0;i<n;i++){
  const day=kind==='daily',secret=kind==='secret'||kind==='shards'
  let date='2026-01-01',seed
  if(day){
   let count=0
   for(let j=0;;j++){
    date=new Date(Date.UTC(2026,0,1+j)).toISOString().slice(0,10)
    seed=digest(date)
    if(Object.keys(HEROES)[parseInt(seed.slice(0,8),16)%Object.keys(HEROES).length]===hero&&count++===i+base)break
   }
  }else seed=digest('tavern-test-'+(base+i))
  const s=createRun({hero,seed,date,mode:day?'daily':'normal',runId:String(i),ascension:level,
    roadGift:i%4>=2,unlocks:secret?!level?[]:[hero]:i%2?[hero]:[]})
  const seen=new Set()
  let turns=0,p,focus=0
  function metric(id,yes=true,counter='picks'){
   const t=row(choices,id)
   plus(t,'offers')
   if(yes){plus(t,counter);seen.add(id)}
  }
  while(s.phase!=='result'){
   if(++turns>6000)throw Error([hero,i,kind,branch,s.phase,s.floor])
   const decision=secret?decideSecret(s):decide(s)
   const a=decision.type==='shard'?decision:offered(s,decision,branch)
   const b=s.battle
   if(a.type==='play'){
    const c=b.hand[a.index]
    if(branch&&cardBranches(c.id,hero).includes(branch))focus++
    if(detail)metric('played/'+c.id+(c.gold?'*':''),true,'plays')
   }
   if(detail){
    if(a.type==='gift')s.roadGifts.forEach((g,j)=>metric('gift/'+g.kind,j===a.index))
    if(a.type==='potion')metric('potion/'+s.potions[a.index],true,'uses')
    if(a.type==='forge')metric('forge/'+s.deck[a.index].id)
    if(a.type==='accessory')s.accessory.options.forEach((id,j)=>metric('accessory/'+id,j===a.index))
    if(a.type==='choose'){
     const event=s.event.id
     EVENTS[event].options.forEach((_,j)=>{if(canChoose(s,j))metric('event/'+event+'/'+j,a.index===j)})
    }
    if(s.phase==='reward')s.reward.cards.forEach((c,j)=>metric('card/'+c.id+(c.gold?'*':''),a.index===j))
    if(s.phase==='shop'){
     const v=row(shop,s.act)
     if(a.type==='buy'){
      const g=s.shop.items[a.index]
      plus(v,g.type);plus(v,'spend',g.price);metric('buy/'+g.id)
     }
     if(a.type==='leave'){plus(v,'visits');plus(v,'left',s.gold)}
     if(a.type==='reroll'||a.type==='remove'||a.type==='shard')plus(v,a.type)
    }
   }
   const shopBefore=s.shop,coins=s.gold,roomAct=s.act
   const fx=act(s,a)
   if(detail&&shopBefore&&coins>s.gold)plus(row(shop,s.act),'spentTotal',coins-s.gold)
   if(!b&&s.battle){
    p=stats()
    sample(s.battle,p)
    continue
   }
   if(!b)continue
   sample(b,p)
   let damage=0
   for(const e of fx)if(e.type==='damage'&&typeof e.target==='number')damage+=e.value
   p.damage=Math.max(p.damage,damage)
   if(s.battle===b&&s.phase==='battle')continue
   plus(report,'battles');plus(report,'turns',b.turn)
   for(const k of ['damage','block','str','permanentStr','dex','plays','energy'])plus(report,k,p[k])
   for(const k in p.early)early[k]=Math.max(early[k]||0,p.early[k])
   if(!detail)continue
   const lost=s.phase==='result'&&!s.won
   for(const t of [row(rooms,b.type+b.enemies.length+(b.empowered?'+':'')+'/'+roomAct),
     ...b.enemies.map(e=>row(opponents,e.id))]){
    plus(t,'fights');plus(t,'turns',b.turn)
    if(lost)plus(t,'losses')
   }
   if(lost&&b.enemies.some(e=>e.id===s.foe))plus(opponents[s.foe],'fatal')
  }
  if(detail){
   for(const id of s.obtainedRelics)metric('relic/'+id)
   for(const id of s.rules){const t=row(rules,id);plus(t,'runs');if(s.won)plus(t,'wins')}
   for(const id of seen){
    const t=choices[id]
    plus(t,'runs')
    if(s.won)plus(t,'wins')
   }
  }
  if(branch){
    if(focus>0)plus(report,'playedBranch')
    const have=new Set(s.deck.filter(c=>cardBranches(c.id,hero).includes(branch)).map(c=>c.id))
    plus(report,'distinct',have.size)
    if(have.size>=2)plus(report,'twoPlus')
  }
  plus(report,'runs');plus(report,'floor',s.totalFloor)
  if(s.won)plus(report,'wins')
  if(s.trueEnding)plus(report,'trueWins')
  if(s.act===4)plus(report,'reached')
 }
 return {hero,kind,branch,level,...report,...(detail?{rooms,opponents,choices,shop,rules}:{})}
}
export async function audit({plain=500,build=350,summit=0,secret=200,daily=80,high=200,heroes=Object.keys(HEROES)}={}){
 const jobs=[['plain',plain],['secret',secret],['high',high],['daily',daily]].flatMap(([kind,n])=>
   heroes.map(hero=>({kind,n,hero,level:kind==='high'?15:0,base:kind==='secret'?2000:0})))
 jobs.push(...heroes.flatMap(hero=>heroBuilds[hero].map(branch=>({kind:'branch',n:build,hero,branch,base:3000}))))
 if(summit)for(const [kind,level] of [['summit',15],['fifth',5],['tenth',10],['shards',0]]){
  jobs.push(...heroes.flatMap(hero=>heroBuilds[hero].map(branch=>({kind,level,n:summit,hero,branch,base:3000}))))
 }
 const out={},todo=jobs.filter(t=>t.n>0)
 for(const j of todo)(out[j.kind]??={})[j.branch||j.hero]=null
 async function run(){
  // Один импорт движка на рабочий поток. У каждой серии свои забеги и счётчики.
  const worker=new Worker(new URL(import.meta.url),{workerData:{audit:true}})
  try{
   while(todo.length){
    const t=todo.shift()
    const v=await new Promise((ok,no)=>{
     worker.once('message',ok)
     worker.once('error',no)
     worker.postMessage(t)
    })
    worker.removeAllListeners('error')
    out[t.kind][t.branch||t.hero]=v
    if(!process.env.QUIET)console.log(t.kind,t.branch||t.hero,v.runs,v.wins,v.trueWins||0)
   }
  }finally{await worker.terminate()}
 }
 await Promise.all(Array.from({length:Math.min(12,todo.length)},run))
 return out
}
if(!isMainThread&&workerData?.audit)parentPort.on('message',task=>parentPort.postMessage(diagnose(task)))
else if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const data=await audit(process.argv[3]?JSON.parse(process.argv[3]):{})
 writeFileSync(process.argv[2]||'tests/diagnostic.json',JSON.stringify(data)+'\n')
}
