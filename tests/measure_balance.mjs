// Контрольная версия зафиксирована до правок. При пересчёте меняем только текущие серии.
import {parentPort, Worker, workerData} from 'node:worker_threads'
import {readFileSync, writeFileSync} from 'node:fs'
import {draftProbe} from './draft_report.mjs'
import {storyProbe} from './story-probe.mjs'
import {probeEvents} from './event_probe.mjs'
import {audit} from './audit_balance.mjs'
import {probeCards} from './card_probe.mjs'
import {pairedEconomy} from './economy_probe.mjs'
import {stressBuilds} from './stress-builds.mjs'

// Парные проверки не зависят друг от друга и используют разные экземпляры движка.
const probes={events:probeEvents,cards:probeCards,economy:()=>pairedEconomy(40)}
if(workerData?.probe)parentPort.postMessage(probes[workerData.probe]())
function collect(probe){
 return new Promise((resolve,reject)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{probe}})
  w.once('message',resolve)
  w.once('error',reject)
  w.once('exit',code=>{if(code)reject(Error(probe+' · '+code))})
 })
}
export async function measurements(){
 const before=JSON.parse(readFileSync(new URL('./reference-v52.json',import.meta.url)))
 const after={audit:await audit({plain:500,secret:200,high:200,daily:80,build:350,summit:350})}
 const [events,cards,economy,story]=await Promise.all([collect('events'),collect('cards'),collect('economy'),storyProbe()])
 Object.assign(after,{events,draft:draftProbe(),story,cards,economy,stress:stressBuilds()})
 writeFileSync(new URL('./build-stress.json',import.meta.url),JSON.stringify(after.stress,null,2)+'\n')
 return {before,after}
}
