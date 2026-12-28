import test from 'node:test'
import assert from 'node:assert/strict'
import {act,available,canPlay,CARDS,cardInfo,cardOptions,createRun,HEROES,POTIONS,RELICS} from '../docs/js/engine.mjs'
import {murlocBuilds} from '../docs/js/murloc.mjs'
import {cardBranches,heroBuilds} from '../docs/js/synergy.mjs'
import {relicCategory} from '../docs/js/build-summary.mjs'
import {cardLore,relicLore} from '../docs/js/lore.mjs'
import {heroArt,cardArt,potionArt,relicArt} from '../docs/js/art.mjs'
import {forecast,handForecast} from '../docs/js/forecast.mjs'
import {heroGuides,heroBuildTips} from '../docs/js/hero-guide.mjs'
import {fireside,script} from '../docs/js/story.mjs'
import {scoreFor} from '../docs/js/music.mjs'
import {migrateLadder} from '../docs/js/limits.mjs'
import {battle} from './stress-builds.mjs'

const hero='murloc'
const run=()=>createRun({hero,seed:'tide-test'})
const cards=Object.values(CARDS).filter(c=>c.hero===hero)
const brews=Object.values(POTIONS).filter(r=>r.hero===hero)
const gear=Object.values(RELICS).filter(r=>r.set===hero)
const play=(s,index=0,choice)=>act(s,{type:'play',index,target:0,choice})
function hand(s,...items){
 const b=s.battle
 return b.hand=items.map(v=>({uid:b.nextUid++,...(typeof v==='string'?{id:v}:v)}))
}
const mini=info=>info.briefParts.map(p=>p.text).join('')

test('Эхо пересчитывает Косяк после добора и Прилив после деления, но само даёт только один розыгрыш',()=>{
 for(const [id,expected,total] of [['scoutRush','14 → 16',30],['surgeRide','18 → 21',39]]){
  const s=battle(hero),b=s.battle
  b.status.echo=1
  b.tide=2
  const [c]=hand(s,{id,handBuff:3},'murlocGuard')
  const info=cardInfo(c,s)
  assert.ok(info.desc.includes(expected),info.desc)
  assert.equal(forecast(s,0)[0].damage,total)
  play(s)
  assert.equal(b.enemies[0].hp,100000-total)
  assert.equal(b.tides,1)
  assert.equal(b.tide,id==='scoutRush'?0:2)
 }
})

test('Усиление общего Навыка без базовой защиты видно на миниатюре и в полном описании',()=>{
 for(const id of ['wildTicket','mintTea','brassToken','bellRope','raffle','charm','shout','sprint']){
  const s=battle(hero),[c]=hand(s,{id,handBuff:7})
  const info=cardInfo(c,s)
  assert.match(mini(info),/Блок 7|7 Блока/,id)
  assert.match(info.desc,/7 Блока/)
  play(s)
  assert.equal(s.battle.block,7)
 }
})

test('Подсказки учитывают Усиление, эффект первой волны Прилива и условие пробития',()=>{
 const s=battle(hero),b=s.battle
 b.tide=2
 const [c]=hand(s,{id:'acidFin',handBuff:4},'murlocGuard')
 const info=cardInfo(c,s)
 assert.match(info.desc,/10 Яда/)
 assert.doesNotMatch(info.desc,/плюс Усиление/)
 assert.match(info.desc,/Прилив/)
 assert.match(info.desc,/4 Блока/)
 assert.equal(handForecast(s,0).get(b.hand[1].uid),2)
 play(s)
 assert.equal(b.enemies[0].status.poison,10)
 assert.equal(b.block,4)
 b.enemies[0].block=3
 const [fang]=hand(s,{id:'coralFang',handBuff:1})
 assert.match(cardInfo(fang,s).desc,/3 Блока/)
 assert.equal(forecast(s,0)[0].damage,17)
})

test('Старый профиль сохраняет уровни. Вождь доступен сразу с одной Ухой, Ракушкой и десятью картами',()=>{
 const old={heroAscension:{dragon:8,chrono:4},unlocks:['dragon']}
 migrateLadder(old)
 assert.deepEqual([old.heroAscension.dragon,old.heroAscension.chrono,old.heroAscension.murloc,old.selectedAscension.murloc],[8,4,0,0])
 assert.deepEqual(old.unlocks,['dragon'])
 const s=run()
 assert.equal(s.hp,68)
 assert.equal(HEROES[hero].name,'Вождь Мурлоков и Прибоя')
 assert.deepEqual(s.deck.map(c=>c.id),[...Array(4).fill('murlocStrike'),...Array(4).fill('murlocGuard'),'baitTin','scoutRush'])
 assert.deepEqual(s.potions,['tideSoup'])
 assert.deepEqual(s.relics,['conch'])
 const before=structuredClone(s.deck)
 act(s,{type:'node',id:available(s)[0].id})
 assert.deepEqual(s.battle.hand.map(c=>c.handBuff||0),[2,2,0,0,0])
 const [first,second]=s.battle.hand
 act(s,{type:'potion',index:0})
 assert.deepEqual(s.battle.hand.map(c=>c.handBuff||0),[5,5,3,3,3,0])
 assert.equal(s.potions.length,0)
 const saved=JSON.parse(JSON.stringify(s))
 assert.deepEqual(saved.battle.hand.slice(0,2),[first,second])
 const b=saved.battle
 b.enemies=[{...b.enemies[0],id:'rat',status:{},hp:1,block:0}]
 b.hand.unshift({id:'murlocStrike',uid:b.nextUid++,handBuff:20})
 play(saved)
 assert.deepEqual(saved.deck,before)
 act(saved,{type:'leave'})
 const node=available(saved)[0]
 node.type='fight'
 act(saved,{type:'node',id:node.id})
 assert.deepEqual(saved.battle.hand.map(c=>c.handBuff||0),[2,2,0,0,0])
 assert.equal(saved.battle.tides,0)
})

test('Усиление остаётся на экземпляре в сбросе, после перемешивания и загрузки боя',()=>{
 const s=battle(hero),b=s.battle
 const [c]=hand(s,{id:'murlocGuard',handBuff:6})
 b.discard=[]
 b.draw=[]
 play(s)
 assert.equal(b.block,11)
 assert.equal(b.discard[0].handBuff,6)
 const loaded=JSON.parse(JSON.stringify(s))
 act(loaded,{type:'end'})
 const same=loaded.battle.hand.find(d=>d.uid===c.uid)
 assert.equal(same.handBuff,6)
 assert.equal(mini(cardInfo(same,loaded)),'Блок 11')
})

test('Прилив сохраняет деления между ходами. Помехи и проклятия не дают делений, Таланты дают',()=>{
 const s=battle(hero),b=s.battle
 hand(s,'blank','debt','murlocStrike','murlocGuard')
 for(let i=0;i<2;i++)play(s)
 assert.equal(b.tide,0)
 for(let i=0;i<2;i++)play(s)
 assert.equal(b.tide,2)
 act(s,{type:'end'})
 const [,status,curse,power,skill]=hand(s,'finDrum','blank','scam','plankton','murlocGuard','murlocStrike')
 const fx=play(s)
 assert.deepEqual([b.tide,b.tides,b.block,b.enemies[0].hp],[0,1,4,99985])
 assert.ok(fx.some(f=>f.type==='tide'&&f.uid===skill.uid))
 assert.equal(skill.handBuff,2)
 assert.equal(b.hand.at(-1).handBuff,undefined)
 act(s,{type:'potion',index:0})
 assert.deepEqual([status,curse,power].map(c=>c.handBuff),[undefined,undefined,undefined])
 assert.equal(skill.handBuff,5)
})

test('Откорм усиливает всю руку, переносит бонус на другую карту и удваивает его у финишера',()=>{
 const s=battle(hero),b=s.battle
 const [,,left,best]=hand(s,'codOil','splitPearl','murlocGuard',{id:'kitchenKnife',handBuff:5})
 play(s)
 assert.deepEqual([left.handBuff,best.handBuff],[3,8])
 play(s)
 assert.deepEqual([left.handBuff,best.handBuff],[14,8])
 assert.equal(forecast(s,1)[0].damage,28)
 play(s,1)
 assert.equal(b.enemies[0].hp,99972)
 assert.equal(left.handBuff,16)
})

test('Усиление прибавляется к каждому удару и к каждой цели. Шипы рифа и щит зависят от бонуса',()=>{
 const s=battle(hero),b=s.battle
 b.enemies.push(structuredClone(b.enemies[0]))
 hand(s,{id:'eelTwins',handBuff:3},{id:'whaleTail',handBuff:4},'mantaSkin',{id:'mantaSkin',handBuff:1})
 assert.equal(forecast(s,0)[0].damage,18)
 play(s)
 assert.deepEqual(forecast(s,0).map(e=>e.damage),[38,38])
 play(s)
 assert.deepEqual(b.enemies.map(e=>e.hp),[99944,99962])
 play(s)
 assert.ok(!b.status.shield)
 play(s)
 assert.equal(b.status.shield,1)
})

test('Рыбалка даёт три разные находки, округляет половину вниз и не расходует выбор при прогнозе',()=>{
 const s=battle(hero),b=s.battle
 hand(s,{id:'reedRod',handBuff:15},{id:'murlocStrike',handBuff:7})
 const saved=structuredClone(s)
 const {items}=cardOptions(s,0)
 assert.equal(new Set(items.map(c=>c.id)).size,3)
 for(const c of items){
  assert.ok(c.temp&&c.freeTurn===b.turn&&c.handBuff===4)
  assert.ok(!CARDS[c.id].ops.some(([k])=>['fishing','fishCopy'].includes(k)))
 }
 assert.deepEqual(cardOptions(s,0).items,items)
 forecast(s,0,-1,0,0,2)
 assert.deepEqual(s,saved)
 play(s,0,2)
 const found=b.hand.at(-1)
 assert.equal(found.id,items[2].id)
 assert.equal(cardInfo(found,s).cost,0)
 const energy=b.energy
 play(s,b.hand.length-1)
 assert.equal(b.energy,energy)
 assert.equal(b.catches,1)
 assert.ok(b.exhaust.includes(found))
})

test('Копия наследует ★ и бонус сильнейшей карты без скидки. Временная копия не копирует себя',()=>{
 const s=battle(hero),b=s.battle
 hand(s,'scaleCopy',{id:'scaleCopy',gold:true,handBuff:7,freeTurn:b.turn},{id:'murlocStrike',handBuff:3})
 play(s)
 const copy=b.hand.at(-1)
 assert.deepEqual([copy.id,copy.gold,copy.temp,copy.handBuff],['scaleCopy',true,true,9])
 assert.equal(cardInfo(copy,s).cost,CARDS.scaleCopy.better)
 assert.match(mini(cardInfo(copy,s)),/Без копии/)
 play(s,b.hand.length-1)
 assert.equal(b.hand.length,2)
 assert.equal(b.catches,1)
})

test('Швартовка оставляет сильнейшую карту на один ход, Волна отвечает даже за Божественным щитом',()=>{
 const s=battle(hero),b=s.battle
 b.enemies[0].id='rat'
 const [,weak,strong]=hand(s,'kelpKnot',{id:'murlocStrike',handBuff:1},{id:'murlocGuard',handBuff:3})
 play(s)
 assert.ok(strong.moored&&!weak.moored)
 assert.equal(strong.handBuff,4)
 s.potions=['foamDraft','pearlRoe','reefSpore']
 for(let i=0;i<2;i++)act(s,{type:'potion',index:0})
 assert.deepEqual([b.block,b.wave,b.status.adaptation,b.status.shield],[16,12,2,1])
 act(s,{type:'end'})
 assert.equal(b.enemies[0].hp,99988)
 assert.equal(b.wave,0)
 assert.ok(!b.status.shield)
 assert.ok(b.hand.includes(strong)&&!strong.moored)
 act(s,{type:'potion',index:0})
 assert.deepEqual([b.enemies[0].status.poison,b.enemies[0].status.vuln],[10,2])
 play(s,b.hand.indexOf(strong))
 assert.equal(b.enemies[0].status.poison,12)
})

test('В пяти ветках по 14 наград, у всех 72 карт есть лор, рисунок, две версии и проверяемый прогноз',()=>{
 assert.equal(cards.length,72)
 assert.equal(cards.filter(c=>c.basic).length,2)
 assert.equal(new Set(cards.map(c=>cardArt(c.id))).size,72)
 assert.deepEqual(heroBuilds[hero],Object.keys(murlocBuilds))
 for(const build of heroBuilds[hero]){
  const own=cards.filter(c=>c.build===build)
  assert.deepEqual(['common','rare','epic','legendary'].map(r=>own.filter(c=>c.rarity===r).length),[4,4,4,2])
  assert.ok(own.some(c=>cardBranches(c.id,hero).length>1))
  assert.ok(heroBuildTips[build])
 }
 for(const def of cards){
  assert.ok(cardLore[def.id])
  assert.notDeepEqual(cardInfo(def.id),{...cardInfo({id:def.id,gold:true}),gold:false},def.id)
  for(const gold of [false,true]){
   const s=battle(hero),b=s.battle
   b.enemies.push(structuredClone(b.enemies[0]))
   const [c]=hand(s,{id:def.id,gold,handBuff:def.type==='power'?0:5},{id:'murlocGuard',handBuff:3})
   const before=structuredClone(s),i=cardInfo(c,s),short=mini(i)
   assert.ok(short.length&&short.length<=54&&canPlay(s,0),def.id)
   assert.doesNotMatch(short+i.desc,/undefined|NaN|Infinity/,def.id)
   const result=forecast(s,0,-1,0)
   assert.deepEqual(s,before,def.id)
   play(s)
   for(const [index,e] of b.enemies.entries()){
    assert.equal(result[index].remaining,e.hp,def.id)
    assert.equal(result[index].poison,e.status.poison||0,def.id)
   }
  }
 }
})

test('У Вождя 11 реликвий и четыре зелья с уникальным артом. Категории совпадают с ветками',()=>{
 assert.deepEqual(['starter','normal','small','large'].map(t=>gear.filter(r=>r.tier===t).length),[1,5,3,2])
 assert.deepEqual(new Set(gear.filter(r=>r.tier==='normal').map(r=>r.build)),new Set(heroBuilds[hero]))
 for(const r of gear){
  assert.ok(relicLore[r.id]&&murlocBuilds[r.build],r.id)
  assert.equal(relicCategory(r),murlocBuilds[r.build])
 }
 assert.equal(new Set(gear.map(r=>relicArt(r.id))).size,11)
 assert.equal(brews.length,4)
 assert.equal(new Set(brews.map(p=>potionArt(p.id))).size,4)
 assert.doesNotMatch(heroArt(hero),/feDropShadow|feGaussianBlur/)
})

test('Ракушка Вождя усиливает руку в начале каждого хода с учётом акта',()=>{
 for(const [i,bonus] of [0,5,8,9].entries()){
  const s=battle(hero)
  s.act=i+1
  act(s,{type:'end'})
  assert.ok(s.battle.hand.every(c=>(c.handBuff||0)===bonus))
 }
})

test('Глава, беседа и музыкальная тема принадлежат Вождю',()=>{
 assert.equal(heroGuides[hero].steps.length,3)
 for(const act of [1,2,3]){
  assert.equal(fireside(hero,act).length,2)
  assert.notDeepEqual(fireside(hero,act),fireside('dragon',act))
 }
 assert.match(script('enter1',hero)[0].lines[1].text,/Ракушку Вождя/)
 assert.match(script('secret',hero)[0].lines[1].text,/уха/)
 assert.equal(scoreFor({place:'home',hero}).theme,'reef')
})

test('Описание временной карты показывает только доступные бонусы реликвий',()=>{
 const s=battle(hero),b=s.battle
 s.relics.push('brassHook','glassFloat','toxicComb')
 const [first,second]=hand(s,...Array(2).fill({id:'murlocStrike',temp:true,handBuff:1}))
 const info=cardInfo(first,s)
 assert.match(info.desc,/7 Блока/)
 assert.match(info.desc,/1 энергии/)
 assert.match(info.desc,/3 Яда/)
 play(s)
 assert.deepEqual([b.block,b.energy,b.enemies[0].status.poison],[7,12,3])
 const next=cardInfo(second,s)
 assert.match(next.desc,/7 Блока/)
 assert.doesNotMatch(next.desc,/1 энергии|3 Яда/)
})

test('Зеркальная чешуя предупреждает, если в руке некого копировать',()=>{
 const s=battle(hero)
 const [c]=hand(s,'scaleCopy','scam','plankton')
 assert.match(cardInfo(c,s).desc,/Нет карты для копии/)
 assert.match(mini(cardInfo(c,s)),/Без копии/)
 play(s)
 assert.ok(!s.battle.hand.some(d=>d.temp))
})
