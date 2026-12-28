import assert from 'node:assert/strict'
import {act,available,canPlay,CARDS,createRun} from '../docs/js/engine.mjs'
import {builds} from '../docs/js/arsenal.mjs'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

// Большой запас здоровья у обычной цели позволяет проверить все три хода.
export function battle(hero,seed=hero,deck){
  const s=createRun({hero,seed:'limits-'+seed,date:'2026-12-27',runId:'limits-test'})
  if(deck)s.deck=deck
  act(s,{type:'node',id:available(s)[0].id})
  const b=s.battle
  b.enemies=[{id:'goblin',hp:100000,maxHp:100000,block:0,status:{},step:0,phase:1,scale:1}]
  if(!deck){
    b.hand=[]
    b.energy=12
    b.draw=Array.from({length:15},()=>({id:'guard',uid:b.nextUid++}))
  }
  return s
}

const max=(row,key,n)=>{if(n>(row[key]||0))row[key]=n}

// В нагрузочных боях с манекеном измеряем пики ресурсов и длину цепочек.
// В каждом бою две копии каждой карты одной ветки и первая доступная карта из руки.
function sample(b,label,row){
  assert(b.plays<60,label+' · срабатывает крайний ограничитель розыгрышей')
  assert(b.block>=0&&b.block<=9999,label)
  assert(b.energy>=0&&b.energy<=15,label)
  assert((b.status.str??0)<=999&&(b.status.dex??0)<=999,label)
  assert((b.status.enrich??0)<=999&&(b.pulses??0)<=3,label)
  assert((b.growth??0)<=999,label)
  for(const name of ['plays','block','energy','pulses','growth','doubloons','kegs','breathMeter','tide','wave']){
    assert(Number.isSafeInteger(b[name]??0),label+' · '+name)
    max(row,name,b[name])
  }
  for(const card of b.hand)if(card.age){
    assert(card.age<=3,label+' · '+card.id)
    max(row,'age',card.age)
  }
  for(const card of b.hand)if(card.handBuff){
    assert(Number.isSafeInteger(card.handBuff)&&card.handBuff>0&&card.handBuff<=999,label+' · '+card.id)
    max(row,'handBuff',card.handBuff)
  }
  // Накопительные счётчики боя отделены от доступных прямо сейчас ресурсов.
  for(const name of ['merges','circuits','gems','mixtures','rattles','rebirths','salvos','cries','shifts','tides','catches'])max(row,name,b[name])
  for(const [name,n] of Object.entries(b.status)){
    assert(n<=999,label+' · '+name)
    max(row,name,n)
  }
  for(const d of b.pack||[]){
    assert(d.hp<=999,label)
    max(row,'spiritHp',d.hp)
    max(row,'jumps',d.jumps+Number(d.kind==='frog'))
  }
  for(const e of b.enemies){
    assert((e.status.poison??0)<=9999,label)
    max(row,'enemyPoison',e.status.poison)
    max(row,'enemyBurn',e.status.burn)
  }
  for(const d of b.drones||[]){
    assert(d.power<=(d.type==='energy'?3:999),label)
    max(row,d.mega?'megaPower':'dronePower',d.power)
  }
}

export function stressBuilds(){
  const branches=Object.keys(builds)
  assert.equal(branches.length,40)
  const trials=['',...Array.from({length:35},(_,i)=>String(i))]
  const normal={battles:0,peak:{},branch:{}},extraEnergy={battles:0,peak:{},branch:{}}
  for(const key of branches){
    const cards=Object.values(CARDS).filter(c=>c.build===key&&!c.token)
    const hero=cards[0].hero
    for(const gold of [false,true])for(const trial of trials){
      const group=trial?normal:extraEnergy
      const row=group.branch[key]??={}
      const deck=[...cards,...cards].map(c=>({id:c.id,gold}))
      const s=battle(hero,key+trial,deck),b=s.battle
      group.battles++
      for(let turn=1;turn<=3;turn++){
        const label=key+(gold?' ★':'')+' · ход '+turn+' · '+(trial||'12 энергии')
        assert.equal(b.turn,turn,label)
        if(!trial)b.energy=12
        sample(b,label,row)
        for(;;){
          const index=b.hand.findIndex((_,i)=>canPlay(s,i))
          if(index<0)break
          act(s,{type:'play',index,target:0,spirit:0})
          sample(b,label,row)
        }
        if(turn<3)act(s,{type:'end'})
      }
    }
  }
  for(const group of [normal,extraEnergy])for(const row of Object.values(group.branch)){
    for(const [name,n] of Object.entries(row))max(group.peak,name,n)
  }
  return {builds:branches.length,turns:3,normal,extraEnergy}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const report=stressBuilds()
  writeFileSync(new URL('./build-stress.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  for(const {battles,peak} of [report.normal,report.extraEnergy]){
    const {plays,energy,block,str,dex,enemyPoison}=peak
    console.log({battles,plays,energy,block,str,dex,enemyPoison})
  }
}
