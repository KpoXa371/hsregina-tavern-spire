import test from 'node:test'
import assert from 'node:assert/strict'
import {act,createRun,available,ENEMIES} from '../docs/js/engine.mjs'
import {defenseForecast,planFor} from '../docs/js/forecast.mjs'
import {spirits} from '../docs/js/pack.mjs'

const foe=(id='goblin',step=2,scale=2)=>({
 id,step,scale,hp:220,maxHp:220,block:0,phase:1,status:{...ENEMIES[id].traits}
})
function battle(hero='keeper',enemy=foe()){
 const s=createRun({hero,seed:'defense',runId:'ui-coverage',date:'2026-12-27'})
 act(s,{type:'node',id:available(s)[0].id})
 Object.assign(s.battle,{enemies:[enemy],status:{},block:0})
 return s
}
const play=(s,id)=>{
 Object.assign(s.battle.hand[0],{id,gold:false})
 act(s,{type:'play',index:0,target:0})
}

// Два одинаковых прогноза не должны расходовать колоду, генератор, ХП или реликвии.
function check(s,expected){
 const before=structuredClone(s)
 const forecast=defenseForecast(s)
 assert.deepEqual(defenseForecast(s),forecast)
 assert.deepEqual(s,before)
 for(const [key,value] of Object.entries(expected))assert.deepEqual(forecast[key],value,key)
}

test('Удар на 20. Точный порог Блока и Божественный щит',()=>{
 const s=battle(),b=s.battle
 assert.equal(planFor(s,b.enemies[0]).damage,20)
 b.block=19
 check(s,{defended:false,attackDamage:1})
 b.block=20
 check(s,{defended:true,hits:1,blocked:20,attackDamage:0})
 b.block=0;b.status.shield=1
 check(s,{defended:true,shields:1,blocked:0})
})

test('Удары 14 × 2 и следующий противник проверяют оставшуюся защиту отдельно',()=>{
 const s=battle('keeper',foe('gear',2,2)),b=s.battle
 b.status.shield=1
 check(s,{defended:false,hits:2,shields:1,attackDamage:14})
 b.block=14
 check(s,{defended:true,blocked:14})
 b.enemies.push(foe('rat',0,1))
 check(s,{defended:false,hits:3,attackDamage:6})
 b.block+=6
 check(s,{defended:true,blocked:20})
 // Часть Блока даёт реликвия при разрушении щита.
 b.block-=4
 s.relics.push('haloChime')
 check(s,{defended:true,blocked:20})
})

test('Стая перехватывает удар до Блока, Хрип Медведя защищает от остатка',()=>{
 const s=battle('pack'),b=s.battle
 b.pack[0].hp=4
 b.block=12 // Остальные 4 даёт Фонарь при первом Хрипе.
 check(s,{defended:true,intercepted:4,blocked:16})
 b.block--
 check(s,{defended:false,attackDamage:1})
 b.pack[0].kind='bear'
 b.block=20-4-4-spirits.bear.power // Перехват, Фонарь и Хрип Медведя.
 check(s,{defended:true,intercepted:4,blocked:16})
 b.block--
 check(s,{defended:false,attackDamage:1})
 b.status.shield=1
 check(s,{defended:true,intercepted:0,blocked:0,shields:1})
 b.status={};b.block=0;b.pack[0].hp=21
 check(s,{defended:true,intercepted:20,blocked:0})
})

test('Щитовой дрон, команда Капитана и Колокол дают Блок в конце хода',()=>{
 const mech=battle('mech')
 mech.battle.drones=[{type:'shield',power:20}]
 check(mech,{defended:true,blocked:20})
 for(const chapter of [1,2,3,4]){
  const captain=battle('pirate')
  captain.act=chapter
  const crew=4*chapter
  Object.assign(captain.battle,{attacks:1,compassTurn:1,block:20-crew})
  check(captain,{defended:true,blocked:20})
  captain.battle.attacks=0
  check(captain,{defended:false,attackDamage:crew})
 }
 const bell=battle('chrono',foe('rat',0,1))
 bell.relics.push('bell')
 check(bell,{defended:true,blocked:6})
})

test('Без реального удара нет подсветки, даже с защитой',()=>{
 assert.equal(defenseForecast(null).defended,false)
 const s=battle(),b=s.battle
 b.block=50
 for(const e of [foe('goblin',1),foe('cellarOgre',3),foe('rat',2),foe('keeperVoid',0)]){
  b.enemies=[e]
  check(s,{defended:false,hits:0})
 }
 b.enemies=[foe()]
 b.skip=1
 check(s,{defended:false,hits:0})
 b.skip=0
 b.enemies[0].status.poison=b.enemies[0].hp
 check(s,{defended:false,hits:0})
 b.enemies=[foe()]
 b.drones=[{type:'attack',power:5}]
 b.enemies[0].hp=3
 check(s,{defended:false,hits:0})
})

test('Брешь закрывается навыком, Утечка энергии ослабевает после траты маны',()=>{
 const s=battle('keeper',foe('cellarOgre',1,1))
 s.battle.block=7
 check(s,{defended:false,attackDamage:9})
 play(s,'guard')
 assert.equal(s.battle.block,12)
 check(s,{defended:true,blocked:12})
 const leech=battle('keeper',foe('sparkLeech',0,1))
 leech.battle.block=14
 check(leech,{defended:false,attackDamage:2})
 play(leech,'strike')
 check(leech,{defended:true,blocked:14})
})

test('Колокольный звон, зелья и Короткий запал пересчитываются сразу',()=>{
 const bat=battle('keeper',foe('bellBat',0,1))
 bat.battle.block=7
 play(bat,'guard')
 check(bat,{defended:false,attackDamage:8})
 play(bat,'strike')
 check(bat,{defended:true,blocked:12})
 const imp=battle('keeper',foe('bottleImp',0,1))
 imp.battle.block=6
 check(imp,{defended:false,attackDamage:2})
 act(imp,{type:'discardPotion',index:0})
 check(imp,{defended:true,blocked:6})
 const bomb=battle('keeper',foe('fuseGoblin',2,1))
 bomb.battle.block=3
 check(bomb,{defended:false,attackDamage:10})
 play(bomb,'strike')
 check(bomb,{defended:false,attackDamage:5})
 play(bomb,'strike')
 check(bomb,{defended:true,blocked:3})
})

test('Скам, Долг, Кровотечение, Клятва и Яд отделены от атак в обеих фазах',()=>{
 const s=battle(),b=s.battle
 b.hand=[{id:'scam'},{id:'scam',gold:true},{id:'debt'}]
 b.status={bleed:4,poison:5,shield:1}
 s.relics.push('bloodOath')
 check(s,{defended:true,attackDamage:0,directDamage:15,losses:{scam:3,debt:2,bleed:4,bloodOath:1,poison:5}})
 delete b.status.shield
 check(s,{defended:false,attackDamage:20,directDamage:15})
 b.skip=1
 check(s,{defended:false,attackDamage:0,directDamage:15})
 s.hp=2
 check(s,{defended:false,hits:0,directDamage:2,losses:{scam:2}})
})

test('Лечение и спасение Костью не маскируют удар по ХП',()=>{
 const s=battle()
 s.battle.block=19
 s.battle.status.regen=10
 check(s,{defended:false,attackDamage:1})
 const copy=structuredClone(s)
 act(copy,{type:'end'})
 assert.equal(copy.hp,s.hp)
 s.hp=1
 s.relics.push('bone')
 check(s,{defended:false,attackDamage:1})
 assert.ok(s.relics.includes('bone'))
})

test('Смертельный Яд после отражённой атаки отмечается отдельно, спасение Костью снимает предупреждение о гибели',()=>{
 const s=battle()
 s.hp=2
 s.battle.status={shield:1,poison:3}
 check(s,{defended:true,directDamage:2,lethalDirect:true})
 s.relics.push('bone')
 check(s,{defended:true,directDamage:2,lethalDirect:false})
 delete s.battle.status.shield
 s.battle.hand=[{id:'scam'}]
 check(s,{defended:false,directDamage:2,lethalDirect:false})
})
