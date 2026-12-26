import test from 'node:test'
import assert from 'node:assert/strict'
import {CARDS,cardInfo,act,available,createRun} from '../docs/js/engine.mjs'
import {cardTerms,terms} from '../docs/js/glossary.mjs'
import {cardArt} from '../docs/js/art.mjs'
import {cardLore} from '../docs/js/lore.mjs'
import {forecast} from '../docs/js/forecast.mjs'
const ids=["gateCrash","goldRain","silentStorm","roseQueen","twinPoles","arcBank","ironSun","spiritFeast","royalCache","starMap"]
function game(id,gold=false){
 const hero=CARDS[id].hero==='all'?'keeper':CARDS[id].hero
 const s=createRun({hero,seed:'legends',runId:'legends',date:'2026-12-27'})
 act(s,{type:'node',id:available(s)[0].id})
 const b=s.battle
 Object.assign(b.enemies[0],{hp:500,maxHp:500,block:0,status:{}})
 b.hand[0]={id,gold,uid:b.nextUid++}
 b.energy=5
 return s
}
const play=s=>act(s,{type:'play',index:0,target:0})

const variants=[false,true]
const invalid=/undefined|NaN|\.{2}|#/
const improved=parts=>parts.filter(v=>v.change>0).map(v=>Number(v.text))
const damage=events=>events.filter(v=>v.type==='damage').map(v=>v.value)

// И полная карта, и миниатюра в руке показывают итог с тем же направлением подсветки.
function preview(s,...expected){
 const b=s.battle,c=b.hand[0],before=structuredClone(s)
 const info=cardInfo(c,s,0)
 assert.deepEqual(cardInfo(c,s,b.enemies[0]),info)
 assert.deepEqual(s,before,c.id)
 assert.doesNotMatch(info.desc,invalid)
 assert.doesNotMatch(info.briefParts.map(p=>p.text).join(''),invalid)
 for(const parts of [info.parts,info.briefParts]){
  assert.deepEqual(improved(parts).slice(0,expected.length),expected,c.id+' '+info.desc)
 }
 return info
}
function pair(b){
 b.enemies.push(structuredClone(b.enemies[0]))
 b.enemies[1].status.vuln=1
}

test('Десять новых легендарок имеют иллюстрации, лор, осмысленные теги, усиления ★ и чистую оценку Триплета',()=>{
 const art=new Set()
 for(const id of ids){
  const c=CARDS[id],svg=cardArt(id)
  assert.equal(c.rarity,'legendary')
  assert.ok(!c.token&&!c.unlock)
  assert.ok(cardLore[id].length>20)
  assert.match(svg,/^<svg.*<path/s)
  assert.doesNotMatch(svg,/NaN|undefined/)
  art.add(svg.replace(/\d+_/g,'_'))
  assert.notEqual(cardInfo(id).desc,cardInfo({id,gold:true}).desc)
  for(const entry of [{id},{id,gold:true},{id,gold:true,triplet:true,temp:true}]){
   const s=game(id),b=s.battle
   Object.assign(b.hand[0],entry)
   const before=structuredClone(s)
   for(const info of [cardInfo(entry),cardInfo(b.hand[0],s,0)]){
    assert.doesNotMatch(info.desc,invalid)
    assert.equal(info.parts.map(p=>p.text).join(''),info.desc)
   }
   const tags=cardTerms(entry,s.hero)
   assert.ok(tags.length>=2,id)
   for(const key of tags)assert.ok(terms[key]?.desc&&terms[key]?.example,id+' '+key)
   assert.deepEqual(s,before)
  }
 }
 assert.equal(art.size,ids.length)
})

test('Ходячая крепость. Удар учитывает только что добавленный Блок, Стойкость сохраняет его',()=>{
 for(const gold of variants){
  const s=game('gateCrash',gold),b=s.battle
  b.block=4;b.status.dex=3;b.status.str=2
  const armor=gold?18:13,hit=4+armor+2+(gold?12:8)
  preview(s,armor,hit)
  assert.deepEqual(damage(play(s)),[hit])
  assert.equal(b.block,4+armor)
  assert.equal(b.status.hold,1)
  b.skip=1
  act(s,{type:'end'})
  assert.equal(b.block,4+armor)
 }
})

test('Золотой ливень. Учитывает карты ★ и Триплеты, наносит массовый урон и улучшает только руку',()=>{
 for(const gold of variants){
  const s=game('goldRain',gold),b=s.battle
  pair(b)
  s.deck[0].gold=s.deck[1].gold=true
  b.merges=2
  const hit=(gold?16:10)+4+10
  preview(s,hit)
  assert.deepEqual(damage(play(s)),[hit,Math.floor(hit*1.5)])
  assert.deepEqual(b.hand.map(c=>!!c.gold),[true,true,false,false])
  assert.equal(s.deck.filter(c=>c.gold).length,2)
 }
})

test('Безмолвная гроза. Считает предыдущие бесплатные карты, не расходует энергию и добирает две',()=>{
 for(const gold of variants){
  const s=game('silentStorm',gold),b=s.battle
  pair(b)
  b.zero=3
  const hit=(gold?10:6)+12
  assert.equal(preview(s,hit).cost,0)
  assert.deepEqual(damage(play(s)),[hit,Math.floor(hit*1.5)])
  assert.equal(b.zero,4)
  assert.equal(b.energy,5)
  assert.equal(b.hand.length,6)
  assert.equal(b.exhaust.at(-1).id,'silentStorm')
 }
})

test('Сердце шиповника. Сначала Шипы, затем удар и лечение до предела',()=>{
 for(const gold of variants){
  const s=game('roseQueen',gold),b=s.battle
  s.hp=20;b.status.thorns=4
  const thorns=4+(gold?8:5),hit=(gold?12:8)+thorns*2
  preview(s,hit)
  assert.deepEqual(damage(play(s)),[hit])
  assert.equal(b.status.thorns,thorns)
  assert.equal(s.hp,20+(gold?9:6))
 }
})

test('Полярная звезда. Магнетизм усиливает орбиту, новый щит добавляет урон этой же атаке',()=>{
 for(const gold of variants){
  const s=game('twinPoles',gold),b=s.battle
  b.drones.push({type:'shield',power:5})
  b.status.shield=1
  const amount=gold?3:2,hit=(gold?16:10)+12
  preview(s,hit)
  assert.deepEqual(damage(play(s)),[hit])
  assert.deepEqual(b.drones.map(d=>d.power),[3+amount,5+amount])
  assert.equal(b.status.shield,2)
 }
})

test('Грозовой накопитель. Новые энергодроны появляются после расчёта Блока и не тратят Запас',()=>{
 for(const gold of variants){
  const s=game('arcBank',gold),b=s.battle
  b.status.nextEnergy=2;b.status.dex=1
  b.drones.push({type:'energy',power:3})
  const armor=(gold?12:8)+4*(2+3)+1
  preview(s,armor)
  play(s)
  assert.equal(b.block,armor)
  assert.equal(b.status.nextEnergy,2)
  assert.deepEqual(b.drones.filter(d=>d.type==='energy').map(d=>d.power),gold?[3,1,1]:[3,1])
 }
})

test('Железное солнце. Следующий удар Эха использует Перегрев от первого удара',()=>{
 for(const gold of variants){
  const s=game('ironSun',gold),b=s.battle
  b.status.overheat=3;b.status.echo=1
  const hit=(gold?19:13)+15
  const info=preview(s,hit)
  assert.deepEqual(improved(info.parts),[hit,hit+10])
  assert.deepEqual(damage(play(s)),[hit,hit+10])
  assert.equal(b.status.overheat,7)
 }
})

test('Пир духов. Удар зависит от прежних Хрипов, затем вся Стая срабатывает без гибели',()=>{
 for(const gold of variants){
  const s=game('spiritFeast',gold),b=s.battle
  b.rattles=3
  b.pack.push({...b.pack[0],kind:'bear',sid:2,hp:11})
  const hit=(gold?17:11)+6
  preview(s,hit)
  const predicted=forecast(s,0)[0].damage,beasts=structuredClone(b.pack)
  const events=play(s)
  assert.equal(damage(events)[0],hit)
  assert.equal(500-b.enemies[0].hp,predicted)
  assert.ok(predicted>hit)
  assert.equal(b.rattles,5)
  assert.deepEqual(b.pack,beasts)
  assert.equal(b.status.thorns,2)
 }
})

test('Клад контрабандиста. Компас даёт Блок, покупка Контрабанды ★ ограничена кошельком',()=>{
 for(const gold of variants)for(const coins of [0,1,4]){
  const s=game('royalCache',gold),b=s.battle
  b.doubloons=coins;b.status.dex=2
  const armor=(gold?15:10)+2,spent=Math.min(coins,gold?3:2)
  preview(s,armor)
  play(s)
  assert.equal(b.block,armor+(spent?3:0))
  assert.equal(b.doubloons,coins-spent)
  const bought=b.hand.filter(c=>c.temp)
  assert.equal(bought.length,spent)
  assert.ok(bought.every(c=>c.gold&&cardInfo(c,s).cost===0))
 }
})

test('Атлас созвездий. Возвращает самые редкие карты из сброса бесплатно на этот ход',()=>{
 for(const gold of variants){
  const s=game('starMap',gold),b=s.battle
  b.status.dex=2
  b.discard=['strike','crownBurden','allin','raffle'].map(id=>({id,uid:b.nextUid++}))
  const armor=(gold?16:11)+2
  preview(s,armor)
  play(s)
  assert.equal(b.block,armor)
  const free=b.hand.filter(c=>c.freeTurn===b.turn)
  assert.deepEqual(free.map(c=>c.id),gold?['allin','raffle']:['allin'])
  assert.ok(free.every(c=>cardInfo(c,s).cost===0))
  assert.ok(b.discard.some(c=>c.id==='crownBurden'))
 }
})
