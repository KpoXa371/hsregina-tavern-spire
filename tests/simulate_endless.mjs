import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {act,createRun,endlessRules,exitScore,HEROES,score} from '../docs/js/engine.mjs'
import {decide} from './simulate_balance.mjs'

// У каждого героя одни и те же карты маршрута. Бот не знает будущих наград.
// Все забеги начинаются на первом этаже. На перевалах бот всегда идёт выше.
const runs=1000
const result={runs,heroes:{}}
for(const hero of Object.keys(HEROES)){
 const t=result.heroes[hero]={acts:0,floors:0,maxAct:0,maxFloor:0,depths:{},maxTurns:0,topScore:0}
 for(let i=0;i<runs;i++){
  const seed=createHash('sha256').update('endless-'+i).digest('hex')
  const s=createRun({mode:'endless',hero,seed,unlocks:[hero]})
  let steps=0
  while(s.phase!=='result'){
   assert(++steps<100000,hero+' · '+i+' · '+s.act+'.'+s.floor)
   if(s.battle){
    const b=s.battle
    t.maxTurns=Math.max(t.maxTurns,b.turn)
    assert(b.turn<1000&&Number.isFinite(s.hp)&&b.energy>=0&&b.energy<=15)
    for(const enemy of b.enemies)assert(Number.isFinite(enemy.hp)&&Number.isFinite(enemy.scale))
   }
   if(s.phase==='interlude'){
    assert.equal(s.totalFloor,s.act*15+Number(s.act>=3))
    assert.equal(exitScore(s),Math.floor(score(s)*1.25))
    const {heal}=endlessRules(s.act+1),expected=s.hp+Math.ceil((s.maxHp-s.hp)*heal/100)
    act(s,{type:'climb'})
    assert.equal(s.hp,expected)
   }else act(s,decide(s))
  }
  assert.equal(s.hp,0)
  assert(!s.won&&!s.exitedSafely)
  assert(Number.isSafeInteger(score(s)))
  t.acts+=s.act;t.floors+=s.totalFloor
  t.maxAct=Math.max(t.maxAct,s.act)
  t.maxFloor=Math.max(t.maxFloor,s.totalFloor)
  t.depths[s.act]=(t.depths[s.act]||0)+1
  t.topScore=Math.max(t.topScore,score(s))
 }
 assert(t.maxAct>=4,hero)
 console.log(hero,JSON.stringify(t))
}
writeFileSync(new URL('./endless.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
