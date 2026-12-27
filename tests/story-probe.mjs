import {createHash} from 'node:crypto'
import {Worker,parentPort,workerData} from 'node:worker_threads'
import {createRun,act,HEROES} from '../docs/js/engine.mjs'
import {invite,storyState,script,chooseStory} from '../docs/js/story.mjs'
import {decide,decideSecret} from './simulate_balance.mjs'

// Контроль на той же версии движка. В старом сценарии заменяем только величину
// выдачи. До изменения полный пояс всегда давал +2 к максимуму здоровья.
const previousGold={enter1:8,mid1:10,enter2:18,enter3:20,mid3:16}
function answer(s,key,option,previous=false){
 const t=storyState()
 invite(t,key,s.hero,s)
 t.current.page=script(key,s.hero).findIndex(p=>p.options?.length)
 const {gold,maxHp,potions}=s,items=potions.length
 if(!chooseStory(t,s,option))throw Error(key+' '+s.hero)
 if(!previous)return
 const flask=(key==='mid2'&&option===0)||(key==='enter3'&&option===1)
 if(flask&&items!==s.potions.length)return
 const coins=flask?0:s.gold!==gold?previousGold[key]:0
 s.stats.goldEarned+=gold+coins-s.gold
 s.gold=gold+coins
 if(s.maxHp!==maxHp||flask){
  const previousMax=maxHp+(key==='enter2'?0:2)
  s.hp+=previousMax-s.maxHp
  s.maxHp=previousMax
 }
}
// В IV акте обе награды проверяем из одной позиции перед Архонтом.
// Используем первые 200 сидов тайного маршрута без подарков предыдущих глав.
function lastChoice(hero){
 const counts={runs:200,reached:0,first:0,second:0,full:0}
 for(let i=0;i<counts.runs;i++){
  const seed=createHash('sha256').update('tavern-test-'+(2000+i)).digest('hex')
  const s=createRun({runId:String(i),seed,date:'2026-01-01',hero,mode:'normal',ascension:0,roadGift:i%4>=2,unlocks:[]})
  let steps=0
  while(s.phase!=='result'&&s.act!==4){
   if(++steps>5500)throw Error('Длинный поход к Архонту '+hero+' '+i)
   act(s,decideSecret(s))
  }
  if(s.act!==4)continue
  counts.reached++
  for(const option of [0,1]){
   const copy=structuredClone(s)
   answer(copy,'enter4',option)
   if(option===1&&copy.potions.length===s.potions.length)counts.full++
   while(copy.phase!=='result'){
    if(++steps>6500)throw Error('Длинный бой с Архонтом '+hero+' '+i)
    act(copy,decideSecret(copy))
   }
   counts[option?'second':'first']+=Number(copy.trueEnding)
  }
 }
 return counts
}
const chapters=['enter1','mid1','enter2','mid2','enter3','mid3']
function runHero(hero,n){
 const trials={runs:n,auto:0,previous:0,manual:0,pairs:{},alternatives:{}}
 for(let i=0;i<n;i++){
  const seed=createHash('sha256').update('story-pair-'+i).digest('hex')
  const settings={runId:'tale-'+i,seed,hero,date:'2026-01-01',mode:'normal',ascension:0,roadGift:i%4>=2,unlocks:i%2?[hero]:[]}
  const mask=i*37+Math.floor(i/64)
  // На каждой развилке сохраняем состояние до ответа. Меняем только один выбор
  // и доигрываем обе версии, включая все поздние броски, по обычным правилам.
  function play(s,mode,seen=0){
   let steps=0
   while(s.phase!=='result'){
    if(++steps>5500)throw Error('Длинный поход '+hero+' '+i)
    if(mode!=='auto'&&s.phase==='map'&&(s.floor===0||s.floor===7)){
     const pos=2*(s.act-1)+Number(s.floor===7),key=chapters[pos]
     if(!(seen&(1<<pos))){
      seen|=1<<pos
      const option=(mask>>pos)&1
      if(mode==='manual'){
       const alternate=structuredClone(s)
       answer(alternate,key,1-option)
       const choices=trials.pairs[key]??=[0,0]
       choices[option]++
       const wins=trials.alternatives[key]??=[0,0]
       wins[1-option]+=play(alternate,'alternate',seen)
      }
      answer(s,key,option,mode==='previous')
     }
    }
    act(s,decide(s))
   }
   const won=Number(s.won)
   if(mode==='manual')for(let pos=0;pos<chapters.length;pos++){
    if(seen&(1<<pos))trials.alternatives[chapters[pos]][(mask>>pos)&1]+=won
   }
   return won
  }
  for(const mode of ['auto','previous','manual'])trials[mode]+=play(createRun(settings),mode)
 }
 trials.last=lastChoice(hero)
 return trials
}
export async function storyProbe(n=128){
 const rows=await Promise.all(Object.keys(HEROES).map(hero=>new Promise((resolve,reject)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{storyHero:hero,n}})
  w.once('message',data=>resolve([hero,data]))
  w.once('error',reject)
  w.once('exit',code=>{if(code)reject(Error(hero+' · '+code))})
 })))
 return Object.fromEntries(rows)
}
if(workerData?.storyHero)parentPort.postMessage(runHero(workerData.storyHero,workerData.n))
