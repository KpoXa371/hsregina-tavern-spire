import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,cardInfo,classLoot,potionPool,CARDS,STATUS,HEROES,POTIONS,RELICS} from '../docs/js/engine.mjs'
import {builds} from '../docs/js/arsenal.mjs'
import {forecast} from '../docs/js/forecast.mjs'
import {pirateDraft,pirateRating,piratePartners} from './pirate-bot.mjs'
import {trophyGold} from '../docs/js/pirate.mjs'

const foe=()=>({id:'rat',status:{},hp:1000,maxHp:1000,block:0,phase:1,step:0,scale:1})
function battle(...relics){
 const s=createRun({hero:'pirate',seed:'fleet-test',date:'2026-12-26',runId:'ship'})
 s.relics.push(...relics)
 act(s,{type:'node',id:available(s)[0].id})
 s.battle.enemies=[foe()]
 return s
}
const use=(s,id,gold=false,target=0)=>{
 const b=s.battle
 b.hand.unshift({id,gold,uid:b.nextUid++})
 b.energy=Math.max(b.energy,3)
 return act(s,{type:'play',index:0,target})
}
const drink=(s,id)=>{s.potions=[id];return act(s,{type:'potion',index:0})}
const has=(fx,id)=>fx.some(f=>f.type==='relic'&&f.id===id)
const cards=Object.values(CARDS).filter(c=>c.hero==='pirate')
test('Капитан. Пять веток, Контрабанда, стартовая пара и девять реликвий с аксессуарами',()=>{
 const s=battle(),h=HEROES.pirate
 assert.equal(h.name,'Капитан Золотого Флота')
 assert.deepEqual(s.deck.map(c=>c.id),[...Array(4).fill('pirateStrike'),...Array(4).fill('pirateGuard'),'prizeRaid','pocketMarket'])
 assert.equal(h.relic,'tideCompass')
 assert.deepEqual(s.potions,['seaRum'])
 assert.equal(cards.filter(c=>c.basic&&c.token).length,2)
 const marked=cards.filter(c=>c.build==='blackMark')
 assert.equal(marked.length,6)
 assert(marked.every(c=>c.lore.length>12&&!c.token))
 for(const key of ['bounty','broadside','boarding','flagship']){
  assert(builds[key]&&piratePartners[key]?.length)
  const set=cards.filter(c=>c.build===key)
  assert.equal(set.filter(c=>!c.token).length,key==='bounty'?9:8)
  const tokens=set.filter(c=>c.token)
  assert.equal(tokens.length,1)
  assert(tokens[0].exhaust&&tokens[0].cost===0)
  for(const c of set){
   assert(c.lore.length>12)
   if(!c.token)assert(Number.isFinite(pirateDraft(s,c.id)),c.id)
  }
 }
 const list=Object.values(RELICS).filter(r=>r.set==='pirate')
 for(const [tier,n] of Object.entries({starter:1,normal:3,small:3,large:2}))assert.equal(list.filter(r=>r.tier===tier).length,n)
 for(const hero of Object.keys(HEROES)){
  const normal=classLoot({hero}).filter(id=>RELICS[id].set==='pirate')
  const own=potionPool({hero}).filter(id=>POTIONS[id].hero==='pirate')
  assert.equal(normal.length,hero==='pirate'?3:0)
  assert.equal(own.length,hero==='pirate'?3:0)
  if(hero==='pirate')assert.deepEqual(own.map(id=>POTIONS[id].rarity).sort(),['common','epic','rare'])
 }
 for(const key of ['doubloons','salvo','smuggling','kegs'])assert(STATUS[key].example&&STATUS[key].icon)
})
test('Каждая карта Капитана и её ★. Числа, повтор, сохранение, точный прогноз с учётом щита и брони',()=>{
 for(const def of cards){
  const base=cardInfo(def.id),star=cardInfo({id:def.id,gold:true})
  assert(base.cost!==star.cost||base.desc!==star.desc,def.id)
  for(const gold of [false,true]){
   const s=battle('brassFuse','pirateHook','admiralHat','anchorChain','redSash','silverScale'),b=s.battle
   Object.assign(b,{doubloons:8,spentDoubloons:3,salvos:1,kegs:2})
   b.enemies.push(foe())
   b.enemies[0].block=4
   Object.assign(b.enemies[0].status,{vuln:1,str:2})
   b.enemies[1].status.shield=1
   Object.assign(b.status,{str:2,weak:1,dex:3,echo:1,duplicate:1})
   const c={id:def.id,gold,uid:b.nextUid++}
   b.hand.unshift(c)
   const before=structuredClone(s),info=cardInfo(c,s,b.enemies[0])
   assert.doesNotMatch(info.desc,/NaN|undefined|\.\./,def.id)
   assert(Number.isFinite(pirateRating(s,c,b.enemies[0],14)))
   const predictions=forecast(s,0,-1,0)
   assert.deepEqual(s,before,def.id)
   const reload=JSON.parse(JSON.stringify(s)),action={type:'play',index:0,target:0}
   const effects=act(s,action)
   assert.deepEqual(effects,act(reload,action))
   assert.deepEqual(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(reload)),def.id)
   for(const [i,t] of b.enemies.entries()){
    assert.equal(predictions[i].remaining,t.hp,def.id)
    assert.equal(predictions[i].damage,1000-t.hp,def.id)
   }
   assert(b.doubloons>=0&&b.spentDoubloons>=3)
  }
 }
})
test('Залп. Динамическая цена платится один раз за всех врагов, при Эхе не уходит в минус',()=>{
 const s=battle('brassFuse'),b=s.battle
 b.doubloons=4
 b.enemies.push(foe())
 b.hand=[{id:'grapeshot',uid:b.nextUid++}]
 b.status.echo=1
 const info=cardInfo(b.hand[0],s)
 assert.match(info.desc,/13 → 9/)
 assert.match(info.desc,/Залп наносит всем 7 урона/)
 const fx=act(s,{type:'play',index:0})
 assert.equal(b.doubloons,1)
 assert.equal(b.spentDoubloons,4)
 assert.equal(b.salvos,1)
 assert.equal(b.kegs,1)
 assert.equal(b.block,3)
 assert.deepEqual(b.enemies.map(t=>t.hp),[971,971])
 assert(has(fx,'tideCompass')&&has(fx,'brassFuse'))
 assert.equal(fx.filter(f=>f.type==='salvo').length,1)
 use(s,'ironclad')
 assert.equal(b.block,3+7+3)
 assert.equal(b.spentDoubloons,5)
 assert.equal(b.doubloons,0)
})
test('Контрабанда. Возврат денег и энергии один раз за ход, полная рука защищает от лишних трат',()=>{
 const s=battle('silverScale','tinSpyglass'),b=s.battle
 assert(b.hand.some(c=>c.temp&&c.gold))
 use(s,'quartermaster')
 b.hand=[];b.doubloons=10
 const fx=use(s,'smugglersCove',true)
 const goods=b.hand.filter(c=>c.temp)
 assert.equal(new Set(goods.map(c=>c.id)).size,4)
 assert(goods.every(c=>cardInfo(c,s).cost===0&&c.gold))
 assert.equal(b.hand.length,6)
 assert.equal(b.doubloons,7)
 assert.equal(b.energy,4)
 assert(has(fx,'silverScale'))
 const second=use(s,'pocketMarket',true)
 assert(!has(second,'silverScale'))
 assert.equal(b.doubloons,5)
 assert.equal(b.energy,3)
 assert.equal(b.hand.length,8)
 use(s,'smugglersCove',true)
 assert.equal(b.hand.length,10)
 assert.equal(b.doubloons,3)
 const next=b.hand.findIndex(c=>c.id==='spareDagger')
 act(s,{type:'play',index:next,target:0})
 assert(b.exhaust.some(c=>c.id==='spareDagger'))
 assert(!s.deck.some(c=>c.temp))
})
test('Пушки и Приказ. Платные залпы дополняются автоматическим. Взрыв не дублируется в конце хода',()=>{
 const s=battle('brassFuse','admiralHat','anchorChain'),b=s.battle
 b.doubloons=4
 use(s,'admiralOrder')
 use(s,'guncrew')
 const hp=b.enemies[0].hp
 use(s,'powderCharge',true)
 assert.equal(b.salvos,3)
 assert.equal(b.block,15)
 assert.equal(b.kegs,3)
 assert.equal(b.enemies[0].hp,hp-9-3*(7+5+4))
 assert.match(cardInfo('deckArmor',s).desc,/17 Блока/)
 assert.match(cardInfo('mortarVolley',s).desc,/16 урона/)
 assert.match(cardInfo('seaStorm',s).desc,/32 урона/)
 const firing=use(s,'fireTrail')
 assert.equal(b.kegs,0)
 assert(has(firing,'anchorChain'))
 assert.equal(b.block,24)
 const after=b.enemies[0].hp
 const crew=act(s,{type:'end'}).filter(f=>f.type==='detonate')
 // Сработали только три новые бочки экипажа, уже потраченный запас не взорвался повторно.
 assert.deepEqual(crew.map(f=>f.value),[15])
 assert.equal(b.enemies[0].hp,after-15)
 assert.equal(b.spentDoubloons,4)
})
test('Абордаж. Кражи блока и Силы предшествуют попаданию, вымпел срабатывает на карту, а не на удар',()=>{
 const s=battle('pirateHook','redSash'),b=s.battle,t=b.enemies[0]
 t.block=6;t.status.str=3
 use(s,'redFlag')
 const one=use(s,'hookSwipe')
 assert(has(one,'redSash'))
 assert.equal(b.doubloons,4)
 assert.equal(b.block,6)
 assert.equal(t.block,0)
 assert.equal(t.hp,992)
 assert.match(cardInfo({id:'deckDuel',gold:true},s,t).desc,/18 урона/)
 const two=use(s,'deckDuel',true)
 assert(has(two,'pirateHook'))
 assert.equal(t.hp,974)
 assert.equal(t.status.str,1)
 assert.equal(b.status.str,3)
 assert.equal(b.block,11)
 use(s,'cutlassDance')
 assert.equal(t.hp,953)
 assert.equal(b.status.str,3)
 use(s,'captainsMark')
 assert.match(cardInfo('plankWalk',s,t).desc,/34 урона/)
 use(s,'plankWalk')
 assert.equal(t.hp,919)
 assert.equal(b.status.str,4)
})
test('Флагман. Бочки с активного приказа пугают врага до хода. Следующие загружаются к новому ходу',()=>{
 const s=battle(),b=s.battle
 use(s,'goldenFleet');use(s,'signalFlags')
 use(s,'powderKeg');use(s,'powderKeg')
 assert.equal(b.kegs,7)
 const fx=act(s,{type:'end'})
 assert(fx.findIndex(f=>f.type==='detonate')<fx.findIndex(f=>f.type==='enemy'))
 assert.equal(b.enemies[0].hp,965)
 assert.equal(b.kegs,2)
 use(s,'barrelRoll')
 assert.equal(b.enemies[0].hp,946)
})
test('Классовые зелья. Бесплатные покупки и добивание второстепенной цели автоматическим залпом',()=>{
 const s=battle(),b=s.battle
 drink(s,'seaRum')
 assert.equal(b.doubloons,6)
 assert.equal(b.block,8)
 b.hand=[]
 drink(s,'liquidGold')
 assert.equal(b.doubloons,7)
 assert.equal(b.hand.length,3)
 assert(b.hand.every(c=>c.gold&&c.temp))
 assert.equal(b.energy,4)
 b.enemies.push({...foe(),hp:6})
 b.hand.unshift({id:'roundShot',uid:b.nextUid++})
 const hits=forecast(s,0,-1,0)
 assert(hits[1].lethal)
 act(s,{type:'play',index:0,target:0})
 assert.equal(b.enemies[1].hp,0)
 b.kegs=2
 s.potions=['blackPowder']
 assert.equal(forecast(s,-1,0)[0].damage,50)
 drink(s,'blackPowder')
 assert.equal(b.enemies[0].hp,925)
})
test('Трофеи не подменяют золото. В зачёт идут добытые, а не оставшиеся Дублоны, максимум 12 за бой',()=>{
 const win=n=>{
  const s=battle(),b=s.battle,coins=s.gold
  b.earnedDoubloons=n;b.doubloons=0;b.attacks=1
  assert.equal(trophyGold(b),Math.min(12,Math.floor(n/3)))
  b.enemies[0].hp=1
  use(s,'pirateStrike')
  assert.equal(s.phase,'reward')
  assert.equal(s.gold-coins,s.reward.gold)
  return s.reward.gold
 }
 const baseline=win(0)
 for(const n of [1,3,7,30,36,1000])assert.equal(win(n),baseline+Math.min(12,Math.floor(n/3)))
})

test('Веер Капитана. 39 пар коротких текстов, пересчёт урона и блока, цена и ближайший залп',()=>{
 const s=battle('redSash'),b=s.battle
 const description=c=>cardInfo(c,s,b.enemies[0]).briefParts.map(p=>p.text).join('')
 for(const gold of [false,true])for(const amount of [0,1,3,8]){
  Object.assign(b,{doubloons:amount,spentDoubloons:3,salvos:3,kegs:amount})
  for(const def of cards){
   const c={id:def.id,gold}
   b.hand=[c]
   const text=description(c)
   assert(text.length>4&&text.length<=40,def.id+' · '+text)
   assert.doesNotMatch(text,/undefined|NaN|→|#|…|\.\./)
  }
 }
 b.status.str=4
 b.enemies[0].status.vuln=1
 const shot=cardInfo('roundShot',s,b.enemies[0])
 assert(shot.briefParts.some(p=>p.text==='33'&&p.change===1))
 assert.match(description('roundShot'),/3 Дублона.*Залп/)
 assert.match(description('pirateStrike'),/2 Дублона/)
 b.status.dex=2
 assert.match(description('ironclad'),/18 Блока/)
 delete b.status.str
 delete b.enemies[0].status.vuln
 b.status.weak=1
 assert(cardInfo('pirateStrike',s).briefParts.some(p=>p.text==='4'&&p.change===-1))
})

test('Команда тратит два Дублона только после атаки и при достаточном запасе',()=>{
 for(const [card,start,spent,damage] of [['pirateStrike',2,2,15],['pirateStrike',0,0,0],['pirateGuard',3,0,0]]){
  const s=battle(),b=s.battle
  b.doubloons=start
  use(s,card)
  const before=b.doubloons
  const fx=act(s,{type:'end'})
  assert.equal(b.doubloons,before-spent)
  assert.equal(b.spentDoubloons,spent)
  assert.equal(fx.find(f=>f.type==='detonate')?.value??0,damage)
  assert.equal(has(fx,'tideCompass'),!!spent)
 }
})

test('Платные эффекты сами считают трату. Тексты показывают реальную покупку и нехватку Дублонов',()=>{
 const s=battle(),b=s.battle
 for(const [id,value] of [['roundShot','15 урона'],['ironclad','13 Блока'],['grapeshot','11 урона']]){
  assert.match(cardInfo(id).desc,/Тратит до 3 Дублонов/)
  const before=structuredClone(s),detail=cardInfo(id,s)
  assert.ok(detail.desc.includes(value),detail.desc)
  assert.match(detail.desc,/Тратит 2 Дублона/)
  assert.doesNotMatch(detail.desc,/Потратьте|Потратить/)
  assert.deepEqual(s,before)
 }
 assert.match(cardInfo('pocketMarket',s).desc,/1 карту Контрабанды за 1 Дублон/)
 assert.match(cardInfo('smugglersCove',s).desc,/2 карты Контрабанды ★ за 2 Дублона/)
 b.doubloons=0
 assert.match(cardInfo('powderCharge',s).desc,/Для залпа нужно 2 Дублона/)
 assert.match(cardInfo('repairCrew',s).desc,/Для Божественного щита нужно 2 Дублона/)
 assert.match(cardInfo('pocketMarket',s).desc,/нужен Дублон/)
 assert.doesNotMatch(cardInfo('roundShot',s).desc,/Тратит/)
 b.kegs=3
 assert.match(cardInfo('fireTrail',s).desc,/каждому врагу 30 урона/)
 assert.match(cardInfo({id:'fireTrail',gold:true},s).desc,/каждому врагу 45 урона/)
 assert.equal(b.kegs,3)
})
