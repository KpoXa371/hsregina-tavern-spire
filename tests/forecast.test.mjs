import {test} from 'node:test'
import assert from 'node:assert/strict'
import {act,createRun,CARDS,POTIONS,STATUS,cardInfo} from '../docs/js/engine.mjs'
import {terms,battleTerms,cardTerms,mechanics} from '../docs/js/glossary.mjs'
import {forecast,planFor} from '../docs/js/forecast.mjs'
import {playerName} from '../docs/js/records.mjs'

const battle=(hero='keeper')=>{
 const s=createRun({hero,seed:'forecast-v2',runId:'preview',date:'2026-01-02'})
 act(s,{type:'node',id:'a1f1x0'})
 s.battle.energy=5
 return s
}
const equip=(s,id,gold=false)=>Object.assign(s.battle.hand[0],{id,gold})
test('Каждый статус и все описания карт раскрываются через словарь',()=>{
 for(const id of Object.keys(STATUS))assert.ok(terms[id],id)
 for(const t of Object.values(terms))for(const field of ['desc','example','name','icon'])assert(t[field]?.length,field+' '+t.name)
 for(const [id,v] of Object.entries(CARDS)){
  for(const gold of [true,false]){
   const keys=cardTerms({id,gold},v.hero)
   for(const name of keys)assert(terms[name],id+' '+name)
  }
 }
 for(const hero of Object.keys(mechanics)){
  const s=battle(hero),b=s.battle
  b.status={...b.status,echo:2};b.block=9;b.enemies[0].status={poison:5}
  const index=battleTerms(s)
  assert.equal(index.mechanic,mechanics[hero])
  assert(index.statuses.flatMap(v=>v.values).some(([k,n])=>k==='block'&&n===9))
  assert(index.statuses.flatMap(v=>v.values).some(([k,n])=>k==='poison'&&n===5))
  assert.equal(index.foes[0].plan.label,planFor(s,b.enemies[0]).label)
 }
})
test('Прогноз учитывает баффы, защиту, многократные удары, отравление и добивание',()=>{
 const s=battle(),b=s.battle,e=b.enemies[0]
 b.status={str:4,weak:2}
 Object.assign(e,{status:{vuln:1},block:5,hp:27})
 equip(s,'strike')
 assert.equal(forecast(s,0)[0].damage,6)
 assert.equal(forecast(s,0)[0].absorbed,5)
 e.status.shield=1
 assert.equal(forecast(s,0)[0].damage,0)
 assert.equal(forecast(s,0)[0].shield,1)
 equip(s,'twins')
 assert.equal(forecast(s,0)[0].damage,5)
 b.status.echo=1
 const prev=forecast(s,0)[0]
 assert.equal(prev.damage,25)
 e.hp=24
 assert(forecast(s,0)[0].lethal)
 s.potions=['fire']
 const old=structuredClone(s)
 assert.equal(forecast(s,-1,0)[0].damage,0)
 assert.deepEqual(s,old)
 delete e.status.shield
 e.block=0
 assert.equal(forecast(s,-1,0)[0].damage,24)
 assert(forecast(s,-1,0)[0].lethal)
 s.potions=['poison']
 assert.equal(forecast(s,-1,0)[0].poison,12)
 assert(!forecast(s,-1,0)[0].lethal)
})
test('Первая фаза босса не помечена добиванием до реальной смерти',()=>{
 const s=battle(),b=s.battle,e=b.enemies[0]
 Object.assign(e,{id:'keeperVoid',hp:5,maxHp:12,phase:1,status:{poison:8}})
 assert.notEqual(planFor(s,e).type,'poison')
 equip(s,'strike',true)
 const predicted=forecast(s,0)[0]
 assert.equal(predicted.damage,4)
 assert(!predicted.lethal)
 assert.equal(predicted.phase,2)
 e.phase=2
 assert.equal(planFor(s,e).type,'poison')
 assert(forecast(s,0)[0].lethal)
 b.skip=1
 assert.equal(planFor(s,e).type,'skip')
})
test('Предпросмотр совпадает с настоящим розыгрышем всех вариантов карт и всех зелий по двум целям',()=>{
 for(const hero of Object.keys(mechanics)){
  const seed=battle(hero)
  seed.battle.enemies.push({...structuredClone(seed.battle.enemies[0]),block:4,status:{vuln:2}})
  seed.battle.enemies[0].status={poison:1,shield:1}
  seed.battle.status={echo:1,str:2,thorns:3}
  seed.battle.chain=2
  for(const id of [...Object.keys(CARDS),...Object.keys(POTIONS).map(v=>'potion/'+v)]){
   const drink=id.startsWith('potion/')
   for(const gold of drink?[false]:[false,true]){
    const s=structuredClone(seed)
    // Даже у чужого героя проверяем активацию Хрипа на реальной цели.
    if(!s.battle.pack&&CARDS[id]?.hero==='pack'){
     s.potions=['rivender']
     act(s,{type:'potion',index:0})
    }
    if(drink)s.potions=[id.slice(7)]
    else equip(s,id,gold)
    const snapshot=structuredClone(s)
    const info=drink?POTIONS[s.potions[0]]:cardInfo(s.battle.hand[0],s)
    const loose=forecast(s,drink?-1:0,drink?0:-1)
    for(const target of info.target?[0,1]:[undefined]){
     const prediction=forecast(s,drink?-1:0,drink?0:-1,target)
     const actual=structuredClone(s),foes=actual.battle.enemies
     act(actual,{type:drink?'potion':'play',index:0,target})
     for(let i=0;i<2;i++){
      assert.equal(prediction[i].remaining,foes[i].hp,id)
      assert.equal(prediction[i].lethal,foes[i].hp===0,id)
      if(!info.target||i===target)assert.deepEqual(prediction[i],loose[i])
     }
    }
    assert.deepEqual(s,snapshot)
   }
  }
 }
})
test('Для профиля берём ник, иначе имя без управляющих символов и фамилии',()=>{
 assert.equal(playerName({username:'tavern_guest',first_name:'Хроно'}),'@tavern_guest')
 assert.equal(playerName({first_name:'  Звезда\u202e   чата  ',last_name:'private'}),'Звезда чата')
 assert.equal(playerName(null),'Гость')
 assert.equal(playerName({id:9}),'Странник Таверны')
})
