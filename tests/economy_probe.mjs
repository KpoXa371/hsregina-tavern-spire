// Срезы для анализа предметов. Это лабораторная проверка, отдельно от процента побед в походах.
// node tests/economy_probe.mjs [число сидов на класс] [файл JSON]
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRun,act,available,HEROES,POTIONS,RELICS} from '../docs/js/engine.mjs'
import {decide} from './simulate_balance.mjs'

const playUntil=(s,ready)=>{
 let actions=0,turns=0,potions=0
 while(s.phase!=='result'&&!ready(s)){
  if(++actions>2000)throw Error('Слишком долгий бой для '+s.hero+' на '+s.seed)
  const move=decide(s)
  if(move.type==='end')turns++
  if(move.type==='potion')potions++
  act(s,move)
 }
 return {hp:s.hp,gold:s.gold,alive:Number(s.phase!=='result'),turns,potions}
}

export function pairedEconomy(n=24){
 if(!Number.isSafeInteger(n)||n<1)throw Error('Нужно целое число сидов на класс')
 const out={perHero:n,byHero:{},pooled:{}}
 for(const [hero,h] of Object.entries(HEROES)){
  const group=out.byHero[hero]={}
  const record=(key,ref,trial)=>{
   for(const table of [group,out.pooled]){
    const c=table[key]??={n:0,alive:0,controlAlive:0,better:0,worse:0,hpDelta:0,goldDelta:0,turnDelta:0,uses:0}
    c.n++;c.alive+=trial.alive;c.controlAlive+=ref.alive
    c.better+=Number(trial.alive>ref.alive);c.worse+=Number(trial.alive<ref.alive)
    c.hpDelta+=trial.hp-ref.hp;c.goldDelta+=trial.gold-ref.gold
    c.turnDelta+=trial.turns-ref.turns;c.uses+=trial.potions
   }
  }
  for(let i=0;i<n;i++){
   const seed=createHash('sha256').update('tavern-economy-'+i).digest('hex')
   const ticket={seed,hero,date:'2026-12-27',runId:'probe-'+i}
   const state=createRun(ticket)
   const ready=s=>s.phase==='accessory'
   const first=playUntil(state,ready)
   const parcel=createRun({...ticket,roadGift:true})
   for(const [index,offer] of parcel.roadGifts.entries()){
    const s=structuredClone(parcel)
    act(s,{type:'gift',index})
    const result=playUntil(s,ready)
    record('gift/'+offer.kind,first,result)
    record('slot/'+index,first,result)
   }
   if(!first.alive||!state.relics.includes(h.relic))continue
   // Клон одного и того же достигнутого этажа. Противник на восьмом этаже
   // всегда элитный. В каждом повторе равные ХП и пустой пояс, кроме изучаемого флакона.
   delete state.accessory
   state.phase='map'
   state.hp=Math.ceil(state.maxHp*.7)
   state.potions=[]
   const node=available(state)[0]
   node.type='elite'
   const battle=(change=()=>{})=>{
    const s=structuredClone(state)
    change(s)
    act(s,{type:'node',id:node.id})
    return playUntil(s,t=>t.phase!=='battle')
   }
   const control=battle()
   const replace=(s,id)=>{
    s.relics=s.relics.filter(v=>v!==h.relic)
    if(id)s.relics.push(id)
   }
   record('starter/'+h.relic,battle(s=>replace(s)),control)
   for(const [id,r] of Object.entries(RELICS)){
    if(r.tier==='boss')record('swap/'+id,control,battle(s=>replace(s,id)))
    if(['small','large'].includes(r.tier)&&(!r.set||r.set===hero)){
     record(r.tier+'/'+id,control,battle(s=>s.relics.push(id)))
    }
   }
   for(const [id,p] of Object.entries(POTIONS)){
    if(p.hero==='all'||p.hero===hero){
     record('potion/'+id,control,battle(s=>s.potions.push(id)))
    }
   }
  }
 }
 return out
}

if(import.meta.url===pathToFileURL(process.argv[1]||'.').href){
 const report=JSON.stringify(pairedEconomy(Number(process.argv[2]||24)),null,2)
 if(process.argv[3])writeFileSync(process.argv[3],report+'\n')
 else console.log(report)
}
