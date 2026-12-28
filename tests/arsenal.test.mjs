import test from 'node:test'
import assert from 'node:assert/strict'
import {arsenal,equipment,brews,builds} from '../docs/js/arsenal.mjs'
import {classLoot,createRun,act,available,cardInfo,CARDS,RELICS,HEROES,POTIONS,potionOptions,potionPool} from '../docs/js/engine.mjs'

const drawCard=(id,gold=false)=>({id,gold})
function setup(hero='keeper',relics=[],observe=()=>{}){
  const s=createRun({runId:'arsenal-test',date:'2026-12-26',seed:'workbench',hero})
  s.relics.push(...relics.filter(id=>!s.relics.includes(id)))
  observe(act(s,{type:'node',id:available(s)[0].id}))
  const b=s.battle
  b.enemies=[{id:'goblin',hp:5000,maxHp:5000,block:0,status:{},step:0,phase:1,scale:1}]
  return s
}
function cast(s,id,gold=false){
  const b=s.battle
  b.hand.unshift({...drawCard(id,gold),uid:b.nextUid++})
  b.energy=Math.max(b.energy,cardInfo(b.hand[0],s).cost)
  return act(s,{type:'play',index:0,target:0})
}
function drink(s,id,choice){
  s.potions=[id]
  return act(s,{type:'potion',index:0,target:0,choice})
}
const foe=s=>s.battle.enemies[0]
const end=s=>act(s,{type:'end'})

test('У каждого архетипа есть свои карты. Все новые версии ★ меняют эффект или цену и разыгрываются',()=>{
  assert.equal(Object.keys(builds).length,40)
  assert(Object.keys(CARDS).length>=336)
  assert(Object.values(arsenal).filter(c=>c.hero==='mech').length>=24)
  for(const key of Object.keys(builds))assert(Object.values(arsenal).filter(c=>c.build===key).length>=4,key)
  for(const c of Object.values(arsenal)){
    assert(c.lore.length>12)
    assert(c.cost!==c.better||c.ops.some(([,n,v])=>v!==n),c.id)
    assert(cardInfo(c.id).desc!==cardInfo(drawCard(c.id,true)).desc||c.cost!==c.better,c.id)
    for(const gold of [false,true]){
      const s=setup(c.hero)
      const b=s.battle
      Object.assign(b.status,{str:3,dex:2,thorns:3,echo:1,shield:1,duplicate:1})
      b.block=5
      b.discard.push({...drawCard('supper'),uid:b.nextUid++})
      foe(s).status={vuln:1,poison:8}
      const before=structuredClone(s)
      const v=cardInfo(drawCard(c.id,gold),s)
      assert.equal(v.parts.map(p=>p.text).join(''),v.desc)
      assert.doesNotMatch(v.desc,/undefined|NaN/)
      assert.deepEqual(s,before,c.id)
      cast(s,c.id,gold)
      end(s)
      assert.equal(b.turn,2,c.id)
      assert.equal(s.stats.cardsPlayed,1)
      JSON.stringify(s,(_,value)=>{
        if(typeof value==='number')assert(Number.isFinite(value),c.id)
        return value
      })
    }
  }
})

test('Бастион переносит только остаток блока. Залп учитывает свой собственный блок до обоих ударов',()=>{
  const s=setup()
  const b=s.battle
  cast(s,'buttress')
  b.block=22
  end(s)
  assert.equal(b.block,8)
  b.status.dex=2
  const next=cardInfo('rampart',s)
  const gained=CARDS.rampart.ops[0][1]+2
  const damage=CARDS.rampart.ops[1][1]+Math.floor((8+gained)/2)
  assert(next.desc.includes('+'+gained+' Блока'))
  assert(next.desc.includes('Всем '+damage+' урона'))
  const hp=foe(s).hp
  cast(s,'rampart')
  assert.equal(foe(s).hp,hp-damage)
  assert.equal(b.block,8+gained)
  b.block=4
  end(s)
  assert.equal(b.block,4)
})

test('Щит срабатывает на ударе и при ручном разбитии. Звон не пропадает при смене хода',()=>{
  const s=setup('keeper',['glassBell'])
  const b=s.battle
  cast(s,'backflash')
  cast(s,'resonance')
  const hp=foe(s).hp
  end(s)
  assert.equal(s.hp,s.maxHp)
  const broken=8+CARDS.backflash.ops[0][1]
  assert.equal(foe(s).hp,hp-broken)
  assert.equal(b.energy,4)
  assert.equal(b.hand.length,6)
  cast(s,'bubble')
  const energy=b.energy
  cast(s,'flare')
  assert.equal(foe(s).hp,hp-2*broken-CARDS.flare.ops[0][1])
  assert.equal(b.energy,energy+1)
  assert(!b.status.shield)
  assert.match(cardInfo('flare',s).desc,/всем 0 урона/)
})

test('Скидка Джекпота от золота и триплетов суммируется до нуля, не расходуя Остановку',()=>{
  const s=setup()
  const b=s.battle
  s.deck[0].gold=s.deck[1].gold=true
  assert.equal(cardInfo('fortune',s).cost,2)
  for(let i=0;i<6;i++)cast(s,'guard')
  assert.equal(b.merges,2)
  assert.equal(cardInfo('fortune',s).cost,0)
  assert.match(cardInfo('prospect',s).desc,/21 урона/)
  b.status.nextFree=1
  cast(s,'fortune')
  assert.equal(b.status.nextFree,1)
})

test('Бесплатные карты разгоняют напряжение в течение хода. Сжигания статусов и самой чистки дают награды',()=>{
  const s=setup('chrono')
  const b=s.battle
  cast(s,'staticLoop')
  for(let k=1;k<=3;k++){
    assert(cardInfo('dagger',s).desc.includes('Разряд наносит всем '+k+' урона'))
    const fx=cast(s,'dagger')
    assert(fx.some(e=>e.type==='lightning'&&e.value===k))
  }
  end(s)
  assert.equal(b.zero,0)
  const t=setup('chrono')
  cast(t,'ashWard');cast(t,'flux');cast(t,'wisp')
  const a=t.battle
  a.hand=[drawCard('scam'),drawCard('blank'),drawCard('strike')]
  const energy=a.energy
  cast(t,'sift')
  assert.deepEqual(a.exhaust.map(c=>c.id),['scam','blank','sift'])
  assert.equal(a.block,18)
  assert.equal(a.energy,energy+3)
  assert.equal(a.hand.filter(c=>c.temp&&CARDS[c.id].rarity==='rare'&&CARDS[c.id].type==='skill').length,3)
})

test('Отложенные заклинания срабатывают отдельными импульсами только раз. Лучшая карта получает временную скидку',()=>{
  const s=setup('chrono')
  const b=s.battle
  cast(s,'omen',true);cast(s,'pendulum')
  const fx=end(s)
  assert.equal(fx.filter(e=>e.type==='lightning'&&e.value===6).length,4)
  assert.equal(b.block,10)
  assert(!b.status.delayedGuard&&!b.status.delayedBolt)
  b.discard=[drawCard('strike',true),drawCard('epoch'),drawCard('cloak')]
  cast(s,'salvage')
  const best=b.hand.find(c=>c.id==='epoch')
  assert.equal(cardInfo(best,s).cost,0)
  end(s)
  assert.equal(cardInfo(best,s).cost,2)
})

test('Яд распространяется после гибели. Вечнозелёная плесень удерживает стаки после урона',()=>{
  const s=setup('alchemist',['evergreen'])
  const b=s.battle
  b.enemies.push(structuredClone(foe(s)))
  foe(s).status.poison=7
  foe(s).hp=1
  cast(s,'carrier');cast(s,'dagger')
  const spread=7+CARDS.carrier.ops[0][1]+2*CARDS.carrier.ops[1][1]
  assert.equal(b.enemies[1].status.poison,spread)
  const hp=b.enemies[1].hp
  end(s)
  assert.equal(b.enemies[1].hp,hp-spread-1) // Перенесённый Яд и Шип ступки
  assert.equal(b.enemies[1].status.poison,spread)
})

test('Огранка усиливает Силу и мгновенный Блок. Реактор тратит здоровье сквозь щиты, Цветение лечит',()=>{
  const s=setup('alchemist')
  const b=s.battle
  cast(s,'cut')
  assert.equal(cardInfo('gem',s).desc,'+1 Силы до конца боя. +1 Силы до конца хода. +6 Блока. Сжигание.')
  cast(s,'crystal')
  assert.equal(cardInfo('gem',s).desc,'+1 Силы до конца боя. +4 Силы до конца хода. +9 Блока. Сжигание.')
  cast(s,'prism');cast(s,'gem')
  assert.equal(b.status.str,5)
  assert.equal(b.status.dex??0,0)
  assert.match(cardInfo('gem',s).desc,/\+5 Силы до конца хода/)
  b.status.shield=1
  cast(s,'briarSong')
  const hp=s.hp
  cast(s,'redline')
  assert.equal(s.hp,hp-4)
  assert.equal(b.status.shield,1)
  const target=foe(s).hp
  end(s)
  assert.equal(s.hp,hp-4+CARDS.briarSong.ops[1][1])
  assert.equal(foe(s).hp,target-1-CARDS.briarSong.ops[0][1])
})

test('Все типы дронов усиливаются Магнетизмом. Энергодрон одноразовый, орбита ограничена пятью слотами',()=>{
  const s=setup('mech')
  const b=s.battle
  assert.deepEqual(b.drones,[{type:'attack',power:3}])
  cast(s,'hullbot');cast(s,'powerbank');cast(s,'lodestone')
  assert.deepEqual(b.drones.map(d=>d.power),[4,4,2])
  assert.equal(b.status.shield,1)
  assert.match(cardInfo('rail',s).desc,/18 урона/)
  const hp=foe(s).hp
  const effects=end(s)
  assert.equal(foe(s).hp,hp-4)
  assert(effects.some(e=>e.type==='block'&&e.value===4))
  assert.equal(b.energy,5)
  assert.equal(b.drones.length,2)
  cast(s,'airship',true)
  assert.equal(b.drones.length,5)
  assert(new Set(b.drones.map(d=>d.type)).size===2)
  const budget=b.energy
  cast(s,'powerbank',true);cast(s,'fuse')
  assert.equal(b.energy,budget+3)
  assert(!b.drones.some(d=>d.type==='energy'))
})

test('Все новые пассивные предметы действительно срабатывают, отражаются в ленте боя и доступны подходящим героям',()=>{
  assert(Object.keys(RELICS).length>=158)
  const ids=Object.keys(equipment),seen=new Set()
  for(const id of ids){
    const relic=RELICS[id]
    assert(relic.lore.length>10)
    const observe=effects=>{for(const e of effects)if(e.type==='relic')seen.add(e.id)}
    const s=setup(relic.set||'keeper',[id],observe)
    const b=s.battle
    b.draw.push(drawCard('scam'))
    b.energy=20
    if(s.hero==='pack')observe(cast(s,'ghostWolf'))
    if(id==='boneChime')observe(cast(s,'feastSpirit'))
    if(id==='graveLantern'){b.status.barrow=3;observe(cast(s,'ghostWolf'))}
    if(id==='skyPrism')b.status.echo=1
    if(id==='acidSpur')foe(s).status.corrosion=2
    if(id==='signalRocket')observe(cast(s,'inkBolt'))
    if(id==='houseTray')observe(cast(s,'singAlong'))
    if(id==='trailRibbon'){
      b.enemies.push(structuredClone(foe(s)))
      b.hand.unshift({...drawCard('strike'),uid:b.nextUid++})
      observe(act(s,{type:'play',index:0,target:1}))
    }
    if(id==='cashTag'){
      s.phase='shop';s.shop={items:[{type:'card',id:'strike',price:1}]}
      observe(act(s,{type:'buy',index:0}));continue
    }
    if(id==='trailTent'){s.phase='rest';observe(act(s,{type:'rest'}));continue}
    if(id==='laurel'){b.type='elite';foe(s).hp=1;observe(drink(s,'fire'));continue}
    if(s.hero==='murloc'){
      observe(cast(s,'reedRod'))
      observe(act(s,{type:'play',index:b.hand.findIndex(c=>c.temp),target:0}))
    }
    if(s.hero==='dragon'){
      observe(cast(s,'drakeCall'))
      observe(cast(s,'auroraWing'))
      b.hand.push({...drawCard('nestEgg'),uid:b.nextUid++})
    }
    if(s.hero==='pirate')for(const card of ['prizeRaid','pocketMarket','roundShot','powderKeg'])observe(cast(s,card))
    if(id==='sunFur'||id==='memoryKnot'){observe(cast(s,'rebirth'));observe(cast(s,'feastSpirit'))}
    if(id==='thornHeart')s.hp=Math.floor(s.maxHp/2)
    if(id==='viperFang')foe(s).status.poison=3
    if(id==='towerKey'||id==='tripleStamp'||id==='brassLadle')b.triplets.strike=1
    if(id==='copperStill'||id==='etchedSpoon')observe(cast(s,'retort'))
    if(id==='slagTongs'||id==='ingotMould')observe(cast(s,'scrapJet'))
    if(id==='weldMask')observe(cast(s,'moduleFusion'))
    if(id==='flywheel')observe(cast(s,'powerbank'))
    observe(cast(s,'strike',true))
    observe(cast(s,'bubble'))
    observe(cast(s,'flare'))
    observe(cast(s,'lodestone'))
    observe(cast(s,'redline'))
    observe(drink(s,'mana'))
    if(id==='pageTab')b.energy=0
    observe(end(s))
    observe(end(s))
  }
  assert.deepEqual(ids.filter(id=>!seen.has(id)),[])
  for(const hero of Object.keys(HEROES)){
    for(const tier of ['small','large']){
      assert(Object.values(equipment).filter(e=>e.tier===tier&&(!e.set||e.set===hero)).length>=4)
    }
    const ids=potionPool({hero})
    assert(ids.every(id=>POTIONS[id].hero==='all'||POTIONS[id].hero===hero))
    assert(ids.some(id=>POTIONS[id].hero===hero))
  }
})

test('Раскопка возвращает фиксированную тройку редких карт. Перековка принимает только уникальные индексы',()=>{
  const s=setup('mech')
  s.potions=['discover','reforge']
  const choices=potionOptions(s,0)
  assert.equal(new Set(choices.map(c=>c.id)).size,3)
  assert(choices.every(c=>CARDS[c.id].rarity==='rare'&&cardInfo(c,s).cost===0))
  const before=structuredClone(s)
  assert.deepEqual(potionOptions(s,0),choices)
  assert.throws(()=>act(s,{type:'potion',index:0,choice:3}))
  assert.throws(()=>act(s,{type:'potion',index:1,choice:[0,0]}))
  assert.deepEqual(s,before)
  act(s,{type:'potion',index:0,choice:2})
  assert.equal(s.battle.hand.at(-1).id,choices[2].id)
  const hand=s.battle.hand.slice()
  act(s,{type:'potion',index:0,choice:[3,0]})
  assert.deepEqual(s.battle.discard,[hand[0],hand[3]])
  assert.equal(s.battle.hand.length,hand.length)
  assert.equal(s.battle.hand[0],hand[1])
})

test('Зелья усиливают руку до конца боя, умножают Яд и удваивают следующую карту однократно',()=>{
  assert(Object.keys(POTIONS).length>=26)
  const s=setup('chrono')
  drink(s,'gild')
  assert(s.battle.hand.every(c=>c.gold))
  assert(s.deck.every(c=>!c.gold))
  foe(s).status.poison=5
  drink(s,'catalysis')
  assert.equal(foe(s).status.poison,8)
  drink(s,'double')
  cast(s,'guard')
  assert.equal(s.battle.block,10)
  cast(s,'guard')
  assert.equal(s.battle.block,15)
  for(const {hero,id} of Object.values(brews)){
    const state=setup(hero==='all'?'keeper':hero)
    drink(state,id)
    assert.equal(state.potions.length,0,id)
  }
})

import {buildEffects} from '../docs/js/builds.mjs'
import {expansionCards} from '../docs/js/expansion.mjs'
import {cards59} from '../docs/js/cards-v59.mjs'
import {fifthBuilds} from '../docs/js/fifth.mjs'
import {cardOptions} from '../docs/js/engine.mjs'
import {forecast} from '../docs/js/forecast.mjs'
import {cardTerms,terms} from '../docs/js/glossary.mjs'
import {cardLore,relicLore} from '../docs/js/lore.mjs'
import {cardArt} from '../docs/js/art.mjs'

const deal=(s,...ids)=>{
 const b=s.battle
 b.energy=12;b.hand=ids.map(id=>({...drawCard(id),uid:b.nextUid++}))
 return b
}
const use=(s,index=0,choice)=>act(s,{type:'play',index,target:0,choice})
test('Все 40 веток · 441 карта с артом, словарём и прогнозом обеих версий',()=>{
 const original=Object.keys(buildEffects).filter(id=>CARDS[id])
 const added=new Set([...expansionCards,...cards59].flatMap(([,,rows])=>rows.map(([id])=>id)))
 const cards=Object.values(arsenal).filter(c=>!added.has(c.id))
 const fleet=cards.filter(c=>c.hero==='pirate'&&!fifthBuilds[c.build]).map(c=>c.id)
 const extra=cards.filter(c=>fifthBuilds[c.build]).map(c=>c.id)
 const murloc=cards.filter(c=>c.hero==='murloc').map(c=>c.id)
 const dragon=cards.filter(c=>c.hero==='dragon').map(c=>c.id)
 assert.equal(original.length,54)
 assert.equal(fleet.length,37)
 assert.equal(extra.length,36)
 assert.equal(dragon.length,31)
 assert.equal(murloc.length,70)
 assert.equal(added.size,213)
 const ids=[...original,...fleet,...extra,...dragon,...murloc,...added]
 assert.equal(new Set(ids).size,441)
 assert.deepEqual(new Set(ids.map(id=>CARDS[id].build)),new Set(Object.keys(builds)))
 const art=new Set()
 for(const hero in HEROES){
   const pool=ids.filter(id=>CARDS[id].hero===hero)
   assert(pool.length>=9)
   assert.equal(new Set(pool.map(id=>CARDS[id].build)).size,5)
 }
 for(const id of ids){
   const def=CARDS[id]
   assert.equal(cardLore[id],def.lore)
   const image=cardArt(id).replaceAll(/av\d+-/g,'slug-')
   assert(image.startsWith('<svg')&&!art.has(image));art.add(image)
   for(const k of cardTerms({id},def.hero))assert(terms[k]?.icon&&terms[k].example,id+' '+k)
   for(const gold of [false,true]){
    const s=setup(def.hero),b=deal(s,id,'strike','guard','gem')
    b.hand[0].gold=gold
    b.status={...b.status,weak:2,str:4,dex:2,thorns:3,storm:2,overheat:3}
    b.block=9;b.enemies[0].status={poison:5,weak:1,vuln:2};b.enemies[0].block=4
    b.previous={id:'strike',gold:true}
    const snapshot=structuredClone(s)
    const v=cardInfo(b.hand[0],s,0)
    assert(v.briefParts?.length,id)
    assert.doesNotMatch(v.desc+v.briefParts.map(p=>p.text).join(''),/undefined|NaN|Infinity|#/,id)
    const options=cardOptions(s,0)
    const index=options?options.items.length-1:undefined
    const predicted=forecast(s,0,-1,0,0,index)[0]
    assert.deepEqual(s,snapshot,id)
    use(s,0,index)
    assert.equal(predicted.remaining,b.enemies[0].hp,id)
   }
 }
})
test('Текст карты показывает число шагов и зарядов, а теги поясняют особые случаи',()=>{
 const desc=(id,gold=false)=>cardInfo({id,gold}).desc
 for(const [id,base,star] of [
  ['circuitRun','1 дополнительный шаг','2 дополнительных шага'],
  ['retort','12 Шипов','16 Шипов'],
  ['emp','на 1 ход','на 2 хода'],
  ['longLeap','4 прыжка','6 прыжков'],
  ['funeralPyre','1 раз','2 раза'],
  ['reserveCell','2 карты','3 карты']
 ]){
  assert(desc(id).includes(base),desc(id))
  assert(desc(id,true).includes(star),desc(id,true))
 }
 assert.match(desc('doubleWall'),/Удваивает.*Блок.*3 Блока.*4 урона/)
 assert.match(desc('vaultRam'),/не тратя его/)
 assert.doesNotMatch(desc('sixStars'),/Дешевеет/)
 assert.match(desc('tapUp'),/Дешевеет/)
 assert.doesNotMatch(desc('dueNow'),/следующего хода/)
 assert.match(terms.soulChoir.desc,/ходу врага.*следующего хода/)
 assert.match(terms.moduleFusion.desc,/не хватает.*щитовые/)
 for(const {desc,example} of Object.values(buildEffects)){
  assert.doesNotMatch(desc+example,/undefined|NaN|#|\.\.|\bN\b/)
 }
})
test('Таверна · выбор карты не тратит энергию до подтверждения. Уровень меняет цену, стол и редкость раскопок',()=>{
 const s=setup(),b=deal(s,'signetMark','guard','tapUp','houseDraft')
 b.triplets.guard=1
 const original=structuredClone(s)
 assert.deepEqual(cardOptions(s,0).items.map(v=>v.id),['guard','tapUp','houseDraft'])
 assert.throws(()=>use(s,0,6))
 assert.deepEqual(s,original)
 use(s,0,0)
 assert.equal(b.status.tavernLevel,2)
 assert.equal(cardInfo(b.hand[1],s).cost,1)
 assert(b.hand.some(c=>c.id==='guard'&&c.triplet))
 use(s,1)
 assert.equal(b.status.tavernLevel,4)
 const choices=cardOptions(s,1)
 assert.deepEqual(cardOptions(s,1),choices)
 assert.equal(choices.items.length,3)
 assert(choices.items.every(v=>CARDS[v.id].rarity==='legendary'))
 use(s,1,2)
 const reward=b.hand.find(c=>c.id===choices.items[2].id)
 assert(reward.temp);assert.equal(cardInfo(reward,s).cost,0)
 cast(s,'tapUp',true);assert.equal(b.status.tavernLevel,6)
 const shield=b.status.shield
 cast(s,'highTable');assert.equal(b.status.shield,shield+1)
 assert.equal(b.block,18)
})
test('Крепость, рикошет и скидки · показанный Блок и контрудар совпадают с движком',()=>{
 const s=setup(),b=deal(s,'doubleWall','burnish','guard')
 b.block=9;b.status.dex=2;b.status.weak=1;foe(s).status.vuln=1
 const v=cardInfo(b.hand[0],s)
 assert.match(v.desc,/14 Блока.*30 урона/)
 use(s)
 assert.equal(b.block,23);assert.equal(foe(s).hp,4970)
 use(s)
 assert.equal(cardInfo(b.hand[0],s).cost,0)
 cast(s,'ricochetHalo');cast(s,'flare');cast(s,'bubble')
 const hp=foe(s).hp
 cast(s,'flare');assert.equal(b.broken,2);assert.equal(hp-foe(s).hp,18)
 assert.match(cardInfo('shardCount',s).desc,/16 урона/)
})
test('Хрономант · прицельное сжигание, досрочный Маятник, память атаки и Цепь',()=>{
 const s=setup('chrono'),b=deal(s,'fuelBolt','guard','scam')
 use(s,0,1)
 assert.deepEqual(b.exhaust.map(c=>c.id),['scam','fuelBolt'])
 assert.equal(b.energy,13)
 b.status.delayedBolt=2;b.status.delayedGuard=2;b.status.delayedDraw=2
 const before=foe(s).hp,hand=b.hand.length
 cast(s,'dueNow')
 assert.equal(before-foe(s).hp,18)
 assert.equal(b.block,10);assert.equal(b.hand.length,hand+2)
 assert(!Object.keys(b.status).some(k=>k.startsWith('delayed')))
 b.chain=0
 cast(s,'strike',true)
 const hp=foe(s).hp
 assert(cardInfo('dejaVu',s).target)
 cast(s,'dejaVu');assert.equal(hp-foe(s).hp,CARDS.strike.ops[0][2])
 cast(s,'liveWire');cast(s,'thunderCoil')
 b.discard.push({id:'guard',uid:b.nextUid++,playedFree:true})
 const storm=b.status.storm
 b.chain=1;cast(s,'circuitRun')
 assert.equal(b.chain,0);assert.equal(b.status.storm,storm+1)
 assert(b.hand.some(c=>c.id==='guard'&&c.freeTurn===b.turn))
})
test('Алхимик · микстура использует выбранный реагент, не расходует пояс и усиливает иглу',()=>{
 const s=setup('alchemist'),b=deal(s,'nightBrew','venomSpine','gemPulse','rubySalvo','gem')
 const belt=[...s.potions],old=foe(s).status.poison||0
 use(s,0,1)
 assert.equal(foe(s).status.poison,old+6)
 assert.equal(b.status.thorns,5);assert.deepEqual(s.potions,belt)
 assert.match(cardInfo(b.hand[0],s).desc,new RegExp((CARDS.venomSpine.ops[0][1]+5+old+6+4)+' урона'))
 use(s,1)
 const energy=b.energy
 use(s,1)
 assert.equal(b.gems,2);assert.equal(b.block,10)
 assert.equal(b.energy,energy)
 assert.equal(b.exhaust.filter(c=>c.id==='gem').length,2)
 s.hp=Math.floor(s.maxHp/2);foe(s).block=100
 const hp=foe(s).hp;cast(s,'thornLash')
 assert.equal(hp-foe(s).hp,10)
})
test('Инженер · суммарная мощность модуля, ЭМИ, запас, перегрев, вылет и цена плазмы',()=>{
 const s=setup('mech'),b=deal(s,'moduleFusion','emp','reserveCell','plasmaCut')
 b.drones=[{type:'attack',power:11},{type:'shield',power:10}]
 use(s)
 assert.deepEqual(b.drones,[{type:'attack',power:21,mega:true}])
 assert.equal(b.status.shield,1)
 foe(s).block=50
 use(s)
 assert.equal(foe(s).block,0);assert.equal(foe(s).status.weak,1)
 b.status.nextEnergy=2
 use(s)
 assert.equal(b.status.shield,2);assert(!b.status.nextEnergy)
 assert.equal(b.spent,3)
 const cut=CARDS.plasmaCut.ops[0][1]+3*(3+1)
 assert(cardInfo(b.hand[0],s).desc.includes(cut+' урона'))
 use(s)
 assert.equal(foe(s).hp,5000-cut)
 cast(s,'redTurbine');cast(s,'kilnDrone')
 const heat=CARDS.redTurbine.ops[1][1]+CARDS.kilnDrone.ops[0][1]
 assert.equal(b.drones[1].power,3+heat)
 const hp=foe(s).hp;cast(s,'scrapJet')
 assert.equal(hp-foe(s).hp,CARDS.scrapJet.ops[0][1]+2*21+heat+(3+heat))
 assert.equal(b.status.overheat,heat+2)
 assert.equal(b.drones.length,1)
})


// Общая проверка источников добычи. Старые предметы Стаи проходят через тот же пул.
const personal={
 keeper:['towerKey','haloChime','tripleStamp','brassLadle'],
 chrono:['stormFork','chainCoil','ashVial','skyPrism'],
 alchemist:['copperStill','viperFang','thornHeart','etchedSpoon'],
 mech:['slagTongs','weldMask','flywheel','ingotMould'],
 pack:['boneWhistle','greenCollar','sunFur','memoryKnot'], pirate:['silverScale','brassFuse','pirateHook','signalRocket'],
 murloc:['baitBox','schoolWhistle','toxicComb','brassHook','tideStone'],
 dragon:['roarPipe','coalTong','goldStraw','eggPouch']
}
const flashes=(events,id)=>events.filter(e=>e.type==='relic'&&e.id===id).length
const flashed=(s,events,id)=>{
 assert.equal(flashes(events,id),1,id)
 assert(s.log.includes('Реликвия · '+RELICS[id].name),id)
}
test('У Вождя пять обычных реликвий, у остальных по четыре. Чужих предметов, аксессуаров и босс-наград в пуле нет',()=>{
 assert.deepEqual(Object.keys(personal).sort(),Object.keys(HEROES).sort())
 for(const [hero,ids] of Object.entries(personal)){
  const pool=classLoot({hero})
  assert.deepEqual(pool.filter(id=>RELICS[id].set).sort(),[...ids].sort())
  for(const id of pool){
   const item=RELICS[id]
   assert(!item.starter&&(!item.tier||item.tier==='normal'))
   if(item.set){
    assert.equal(item.set,hero)
    assert.equal(item.tier,'normal')
    assert.equal(relicLore[id],item.lore)
    assert(item.lore.length>25)
    assert(Object.values(CARDS).some(c=>c.hero===hero&&c.build===item.build))
   }
  }
 }
})

test('Ключ, печать и подвеска учитывают реальное повышение уровня, первый Триплет за ход и снятие щита',()=>{
 const s=setup('keeper',personal.keeper),b=s.battle
 b.triplets.strike=2
 const before=b.energy,fx=cast(s,'strike')
 flashed(s,fx,'towerKey');flashed(s,fx,'tripleStamp')
 assert.equal(b.status.tavernLevel,2);assert.equal(b.block,5)
 assert.equal(b.energy,before)
 flashed(s,cast(s,'flare'),'haloChime')
 assert.equal(b.block,9);assert(!b.status.shield)
 assert.equal(flashes(cast(s,'flare'),'haloChime'),0)
 b.triplets.strike=2
 const second=cast(s,'strike')
 assert.equal(flashes(second,'towerKey')+flashes(second,'tripleStamp'),0)
 assert.equal(b.status.tavernLevel,3)
 end(s)
 flashed(s,cast(s,'tapUp',true),'towerKey')
 assert.equal(b.status.tavernLevel,6)
 end(s)
 b.triplets.strike=2
 const capped=cast(s,'strike')
 flashed(s,capped,'tripleStamp')
 assert.equal(flashes(capped,'towerKey'),0)
})

test('Камертон усиливает Цепь, кольцо даёт один Блок за ход, а пепел защищает на следующем',()=>{
 let opening
 const s=setup('chrono',personal.chrono,fx=>opening=fx),b=s.battle
 flashed(s,opening,'stormFork')
 assert.equal(b.status.storm,1)
 b.chain=2
 const fx=cast(s,'chronoStrike')
 flashed(s,fx,'chainCoil')
 assert.equal(fx.find(e=>e.type==='lightning').value,5)
 assert.equal(b.block,3)
 for(let i=0;i<2;i++)flashed(s,cast(s,'discharge'),'ashVial')
 assert.equal(b.status.delayedGuard,2)
 assert.equal(flashes(cast(s,'chronoStrike'),'chainCoil'),0)
 assert.equal(b.block,3)
 const hp=foe(s).hp
 end(s)
 assert.equal(foe(s).hp,hp-1)
 assert.equal(b.block,10)
 assert(!b.status.delayedGuard)
 b.chain=2
 flashed(s,cast(s,'chronoStrike'),'chainCoil')
})

test('Перегонник требует Микстуру, Клык проверяет наличие Яда, терновник просыпается на половине здоровья',()=>{
 const s=setup('alchemist',personal.alchemist),b=s.battle
 const hand=b.hand.length,block=b.block
 flashed(s,cast(s,'retort'),'copperStill')
 assert.equal(b.hand.length,hand+1);assert.equal(b.block,block+4)
 assert.equal(flashes(drink(s,'caustic'),'copperStill'),0)
 const spikes=b.status.thorns
 b.block=100;s.hp=Math.floor(s.maxHp/2)
 const next=end(s)
 flashed(s,next,'viperFang');flashed(s,next,'thornHeart')
 assert.equal(b.block,4);assert.equal(b.status.thorns,spikes+2)
 delete foe(s).status.poison
 b.block=100;s.hp=s.maxHp
 const healthy=end(s)
 assert.equal(flashes(healthy,'viperFang')+flashes(healthy,'thornHeart'),0)
})

test('Забрало вызывает импульс после слияния, Клещи проверяют наличие дрона, Маховик срабатывает на первом разряде',()=>{
 const s=setup('mech',personal.mech),b=deal(s,'moduleFusion')
 b.drones=[{type:'attack',power:5},{type:'shield',power:3}]
 const snapshot=structuredClone(s)
 assert.equal(forecast(s,0)[0].damage,8)
 assert.match(cardInfo(b.hand[0],s).desc,/Сразу наносит 8 урона/)
 assert.deepEqual(s,snapshot)
 const hp=foe(s).hp
 flashed(s,use(s),'weldMask')
 assert.equal(foe(s).hp,hp-8);assert.equal(b.drones[0].power,8)
 flashed(s,cast(s,'scrapJet'),'slagTongs')
 assert.equal(b.status.overheat,2);assert.equal(b.block,3+CARDS.scrapJet.ops[1][1])
 assert.equal(flashes(cast(s,'scrapJet'),'slagTongs'),0)
 b.drones=[{type:'energy',power:1},{type:'energy',power:1}]
 flashed(s,cast(s,'sortie'),'flywheel')
 assert.equal(b.status.nextEnergy,3)
 end(s)
 assert.equal(b.energy,6)
 b.drones=[{type:'shield',power:2},{type:'shield',power:4}]
 assert.match(cardInfo('moduleFusion',s).desc,/Сразу даёт 6 Блока/)
 flashed(s,cast(s,'moduleFusion'),'weldMask')
 assert.equal(b.block,6)
})

test('Золотое руно усиливает Перерождение обычного и золотого духа поверх Второй весны',()=>{
 const s=setup('pack',['sunFur']),b=s.battle
 cast(s,'secondSpring')
 const first=cast(s,'feastSpirit')
 flashed(s,first,'sunFur')
 assert.equal(first.find(e=>e.type==='rebirth').hp,1+CARDS.secondSpring.ops[0][1]+2)
 cast(s,'twinSpirit')
 assert(b.pack[0].gold)
 const second=cast(s,'feastSpirit')
 flashed(s,second,'sunFur')
 assert.equal(second.find(e=>e.type==='rebirth').hp,1+5)
 assert.equal(flashes(cast(s,'feastSpirit'),'sunFur'),0)
 assert.equal(b.pack.length,0)
})
