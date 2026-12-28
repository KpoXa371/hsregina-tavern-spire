import test from 'node:test'
import assert from 'node:assert/strict'
import {act,CARDS,cardInfo,cardOptions,pool} from '../docs/js/engine.mjs'
import {cards59,commons59} from '../docs/js/cards-v59.mjs'
import {heroBuilds,cardBranches} from '../docs/js/synergy.mjs'
import {cardLore} from '../docs/js/lore.mjs'
import {cardTerms,terms} from '../docs/js/glossary.mjs'
import {retained} from '../docs/js/dragon.mjs'
import {forecast} from '../docs/js/forecast.mjs'
import {handState} from '../docs/js/hand.mjs'
import {battle} from './stress-builds.mjs'

const ids=new Set([...cards59.flatMap(([,,rows])=>rows),...commons59].map(([id])=>id))
const brief=v=>v.briefParts.map(p=>p.text).join('')
const give=(b,id,gold=false)=>{
  const c={id,gold,uid:b.nextUid++}
  b.hand.push(c)
  return c
}
const play=(s,choice)=>act(s,{type:'play',index:0,target:0,spirit:0,choice})
const value=(id,op,gold)=>CARDS[id].ops.find(([key])=>key===op)[gold?2:1]

test('Второе дыхание · по три роли в 35 ветках, два моста на ветку и 14 общих карт',()=>{
  assert.equal(ids.size,119)
  assert.deepEqual(cards59.map(([hero,key])=>[hero,key]),Object.entries(heroBuilds).filter(([hero])=>hero!=='murloc').flatMap(([h,keys])=>keys.map(k=>[h,k])))
  const tiers=['common','rare','epic','legendary']
  assert.deepEqual(tiers.map(tier=>commons59.filter(([id])=>CARDS[id].rarity===tier).length),[4,4,4,2])
  for(const [hero,keys] of Object.entries(heroBuilds)){
    const offers=tiers.flatMap(tier=>pool({hero,mode:'normal',unlocks:[]},tier)).filter(c=>ids.has(c.id))
    assert.equal(offers.filter(c=>c.hero==='all').length,14)
    const own=offers.filter(c=>c.hero===hero)
    if(hero==='murloc'){
      assert.equal(own.length,0) // Вождь появился после набора v5.9.
      continue
    }
    assert.equal(own.length,15)
    assert.deepEqual(new Set(own.map(c=>c.cost)),new Set([0,1,2,3]),hero)
    assert.deepEqual(new Set(own.map(c=>c.type)),new Set(['attack','skill','power']),hero)
    const bridges=[]
    for(const [,key,rows] of cards59.filter(([h])=>h===hero)){
      assert.equal(rows.length,3,key)
      const [bridge,tactic,finisher]=rows.map(([id])=>CARDS[id])
      assert(['common','rare'].includes(bridge.rarity),bridge.id)
      assert(['rare','epic'].includes(tactic.rarity),tactic.id)
      assert(['epic','legendary'].includes(finisher.rarity),finisher.id)
      const branches=cardBranches(bridge.id,hero)
      assert.equal(branches.length,2,bridge.id)
      assert(branches.includes(key),bridge.id)
      bridges.push(...branches)
      for(const c of [bridge,tactic,finisher]){
        assert.equal(c.hero,hero,c.id)
        assert.equal(c.build,key,c.id)
      }
    }
    for(const key of keys)assert.equal(bridges.filter(k=>k===key).length,2,key)
  }
  for(const id of ids){
    const c=CARDS[id]
    assert.equal(Object.values(CARDS).filter(other=>other.name===c.name).length,1,id)
    assert(cardLore[id]?.length>12,id)
    assert.equal(Object.values(cardLore).filter(lore=>lore===cardLore[id]).length,1,id)
    for(const term of cardTerms({id},c.hero))assert(terms[term]?.example&&terms[term].icon,id+' '+term)
    assert.notEqual(cardInfo(id).desc,cardInfo({id,gold:true}).desc,id)
  }
})

test('У новых карт нет повторов наборов эффектов или прямых замен старых карт, включая v5.8',()=>{
  const cards=Object.values(CARDS).filter(c=>!c.token)
  const conflicts=[]
  const signatures=new Map(cards.map(c=>[c,c.ops.map(([key])=>key).sort().join('/')]))
  for(const a of cards)for(const b of cards){
    if(a===b||!ids.has(a.id)&&!ids.has(b.id))continue
    if(signatures.get(a)===signatures.get(b))conflicts.push(a.id+' = '+b.id)
    if(a.hero!==b.hero&&a.hero!=='all'&&b.hero!=='all')continue
    if(a.ops.length<=b.ops.length||a.type!==b.type||a.exhaust!==b.exhaust||retained(a.id)!==retained(b.id))continue
    for(const [index,price] of [[1,'cost'],[2,'better']]){
      if(a[price]>b[price]||a.ops.some(([key])=>key==='price'))continue
      let next=0
      for(const row of a.ops){
        const op=b.ops[next]
        if(op&&row[0]===op[0]&&row[index]>=op[index])next++
      }
      if(next===b.ops.length)conflicts.push(a.id+' > '+b.id+(index===2?' ★':''))
    }
  }
  assert.deepEqual(conflicts,[])
})

test('Прогноз 119 карт и их версий ★ с повтором совпадает с розыгрышем на двух целях',()=>{
  for(const id of ids)for(const gold of [false,true]){
    const hero=CARDS[id].hero,s=battle(hero==='all'?'keeper':hero),b=s.battle
    b.enemies.push(structuredClone(b.enemies[0]))
    Object.assign(b.enemies[1],{block:8,status:{vuln:1,poison:5,burn:2,shield:1}})
    Object.assign(b.status,{str:3,dex:2,shield:1,duplicate:Number(gold)})
    if(hero==='pirate')Object.assign(b,{doubloons:5,kegs:2,spentDoubloons:3})
    const c=give(b,id,gold)
    if(retained(id))c.age=2
    give(b,'guard')
    const before=structuredClone(s),info=cardInfo(c,s,1),short=brief(info)
    assert(short.length>1&&short.length<=54,id+' '+short)
    assert.doesNotMatch(short+info.desc,/undefined|NaN|Infinity|#|@|\.\./,id)
    const option=cardOptions(s,0)
    const choice=option?.items.length?option.items.length-1:undefined
    const projection=forecast(s,0,-1,1,0,choice)
    assert.deepEqual(s,before,id)
    act(s,{type:'play',index:0,target:1,spirit:0,choice})
    for(const [i,e] of b.enemies.entries()){
      assert.equal(projection[i]?.remaining,e.hp,id)
      assert.equal(projection[i].poison,(e.status.poison||0)-(before.battle.enemies[i].status.poison||0),id)
    }
  }
})

test('Две тени не перезапускают Уловитель искр через копию временного Навыка',()=>{
  for(const copyFromWisp of [false,true]){
    const s=battle('chrono'),b=s.battle
    b.status.wisp=1
    const original=give(b,'guard')
    const copy=give(b,'twinSundial')
    Object.assign(copyFromWisp?copy:original,{temp:true,fromWisp:true})
    play(s)
    play(s)
    assert.equal(b.hand[0].id,'guard')
    assert.equal(b.hand[0].fromWisp,true)
    const size=b.hand.length
    play(s)
    assert.equal(b.hand.length,size-1)
  }
})

test('Четыре микстуры принимают все три варианта, а эффекты действуют с первого выбора',()=>{
  for(const id of ['thornCup','rustVial','spiralStill','acidFountain'])for(const gold of [false,true])for(const choice of [0,1,2]){
    const s=battle('alchemist'),b=s.battle,c=give(b,id,gold)
    const option=cardOptions(s,0)
    assert.equal(option.id,id)
    assert.equal(option.kind,'mixture')
    const retort=CARDS[id].ops.some(([op])=>op==='retort')
    assert.deepEqual(option.items.map(o=>o.key),retort?['str','poisonAll','dex']:['block','energy','draw'])
    const {key,n}=option.items[choice],cost=cardInfo(c,s).cost,energy=b.energy,thorns=b.status.thorns||0
    play(s,choice)
    assert.equal(b.mixtures,1,id)
    if(key==='energy')assert.equal(b.energy,energy-cost+n)
    if(key==='draw')assert.equal(b.hand.length,n)
    if(key==='block')assert.equal(b.block,n)
    if(key==='str'||key==='dex')assert.equal(b.status[key],n)
    const extra=id==='acidFountain'?value(id,'nightBrew',gold):0
    assert.equal(b.enemies[0].status.poison||0,(key==='poisonAll'?n:0)+extra)
    assert.equal((b.status.thorns||0)-thorns,retort?value(id,'retort',gold):extra)
    if(id==='rustVial')assert.equal(b.enemies[0].status.corrosion,value(id,'corrosion',gold))
  }
})

test('Две тени дают добор без образца и копируют предыдущую карту, не замещая её',()=>{
  for(const sample of [false,true]){
    const s=battle('chrono'),b=s.battle
    if(sample){give(b,'blueFuse',true);play(s)}
    const previous=b.previous
    give(b,'twinSundial')
    play(s)
    assert.deepEqual(b.previous,previous)
    assert.equal(b.hand.length,1)
    assert.equal(b.hand[0].id,sample?'blueFuse':'guard')
    if(sample){
      assert.equal(b.hand[0].gold,true)
      assert.equal(b.hand[0].temp,true)
      assert.equal(cardInfo(b.hand[0],s).cost,0)
    }
  }
})

test('Выдержка сохраняет обе новые карты в руке и усиливает первый удар или Блок до розыгрыша',()=>{
  for(const gold of [false,true]){
    const s=battle('dragon'),b=s.battle
    const spur=give(b,'goldSpur',gold),shell=give(b,'rubyShell',gold)
    act(s,{type:'end'})
    for(const c of [spur,shell]){
      assert(retained(c.id)&&b.hand.includes(c),c.id)
      assert.equal(c.age,1)
    }
    const hp=b.enemies[0].hp
    const damage=value(spur.id,'hit',gold)+5+2
    assert(brief(cardInfo(spur,s)).includes(String(damage)))
    play(s)
    assert.equal(hp-b.enemies[0].hp,damage)
    assert.equal(shell.age,2)
    const amount=value(shell.id,'block',gold)+8
    assert(brief(cardInfo(shell,s)).includes(String(amount)))
    play(s)
    assert.equal(b.block,amount)
    assert.equal(b.status.shield,1)
  }
})

test('Гремящая палуба усиливает уже первые залпы и показывает реальный Блок и урон всех повторов',()=>{
  for(const duplicate of [0,1]){
    const s=battle('pirate'),b=s.battle,c=give(b,'thunderDeck')
    b.doubloons=9
    b.status.duplicate=duplicate
    const before=structuredClone(s),{desc}=cardInfo(c,s)
    assert.deepEqual(s,before)
    const hits=play(s).filter(f=>f.type==='salvo').map(f=>f.value)
    for(const amount of new Set(hits))assert(desc.includes(String(amount)),desc)
    assert(desc.includes('+'+b.block+' Блока'),desc)
  }
})

test('У каждой тактической карты есть проверяемое условие в бою, включая ★',()=>{
  const ready={
    doorKick:b=>b.block+=9, shardFan:b=>b.broken=2, coinLadle:b=>give(b,'guard',true),
    floorLift:b=>b.status.tavernLevel=5, lastChair:b=>b.status.inspiration=2,
    blueFuse:b=>b.zero=2, coalDial:b=>give(b,'blank'), lateTrain:b=>b.discard.push({id:'clockGarden'}),
    thunderStep:b=>b.circuits=2, twinSundial:b=>b.previous={id:'blueFuse'},
    ivyDart:b=>b.enemies[0].status.weak=1, rubyChisel:b=>b.gems=2,
    rootSaw:b=>b.status.thorns=4, spiralStill:b=>b.mixtures=2, saltDagger:b=>b.enemies[0].status.poison=5,
    watchEye:b=>b.drones.push({type:'attack',power:5}), steelFork:b=>b.status.shield=1,
    arcSaw:b=>b.spent=3, redTongs:b=>b.drones[0].power+=5, swarmSpear:b=>b.status.microbots=4,
    smokePaw:b=>b.rattles=2, moonPool:b=>b.pack[0].jumps=2, swiftFang:b=>b.status.packPower=3,
    silverPelt:b=>b.pack[0].gold=true, duskBow:b=>b.status.barrow=2,
    paidBoarding:b=>b.doubloons=3, sternGun:b=>b.spentDoubloons=5, boardingStep:b=>b.enemies[0].status.weak=1,
    kegShield:b=>b.salvos=2, squidKnife:b=>b.enemies[0].status.blackMark=1,
    peakEcho:b=>b.cries=3, crosswind:b=>b.shifts=2, emberJaw:b=>b.enemies[0].status.burn=5,
    goldSpur:b=>b.hand[0].age=1, cliffSpear:b=>b.enemies[0].hp=b.enemies[0].maxHp/2
  }
  for(const [hero,,[,[id]]] of cards59)for(const gold of [false,true]){
    const results=[false,true].map(active=>{
      const s=battle(hero),b=s.battle
      give(b,id,gold)
      if(active)ready[id](b)
      const {info,combo}=handState(s,0)
      if(['coalDial','lateTrain','twinSundial'].includes(id))assert.equal(combo,active,id)
      const mini=brief(info),fx=play(s)
      if(id==='coalDial')return b.block
      if(id==='lateTrain'||id==='twinSundial')return Number(b.hand[0]?.freeTurn===b.turn)
      const type=CARDS[id].type==='attack'?'damage':'block'
      const amount=fx.find(event=>event.type===type)?.value
      assert(mini.includes(String(amount)),id+' · '+mini+' · '+amount)
      return amount
    })
    assert(results[1]>results[0],id+' · '+results)
  }
})

test('Урон за золото и сброс, Блок за зелья меняются без расходования ресурсов',()=>{
  for(const [id,basis,bonus] of [['looseChange','gold',2],['grandAuction','gold',2],
    ['backPocket','discard',3],['mirrorKnife','discard',3],['potionHolster','potions',8],['deepPockets','potions',8]]){
    const s=battle('keeper'),b=s.battle,c=give(b,id)
    s.gold=0;s.potions=[];b.discard=[]
    const first=value(id,{gold:'tillHit',discard:'discardHit',potions:'flaskWall'}[basis])
    if(basis==='gold')s.gold=59
    if(basis==='discard')b.discard=[{id:'guard'},{id:'blank'},{id:'strike'}]
    if(basis==='potions')s.potions=['fireTea','seaRum']
    const amount=first+bonus
    assert(brief(cardInfo(c,s)).includes(String(amount)),id)
    const fx=play(s)
    assert.equal(fx.find(f=>f.type===(basis==='potions'?'block':'damage')).value,amount,id)
    assert.equal(s.gold,basis==='gold'?59:0)
    assert.equal(s.potions.length,basis==='potions'?2:0)
  }
})

test('При повторе Лапы из дыма число Хрипов зависит от выбранного духа',()=>{
  const s=battle('pack'),b=s.battle,c=give(b,'smokePaw')
  b.status.duplicate=1
  b.pack.push({...b.pack[0],sid:b.nextSpirit++,fused:true,gold:true})
  const before=structuredClone(s),n=value(c.id,'claw')
  for(const slot of [0,1]){
    const {desc}=cardInfo(c,s,0,slot)
    assert(desc.includes(n+' → '+(n+2*(slot+1))),desc)
    const projection=forecast(s,0,-1,0,slot)
    const copy=structuredClone(s)
    act(copy,{type:'play',index:0,target:0,spirit:slot})
    assert.equal(projection[0].remaining,copy.battle.enemies[0].hp)
  }
  assert.deepEqual(s,before)
})

test('Плата за трап учитывает реальную трату, залп и Блок за четвёртый залп',()=>{
  const s=battle('pirate'),b=s.battle,c=give(b,'paidBoarding')
  Object.assign(b,{doubloons:2,spentDoubloons:3,salvos:3})
  const info=cardInfo(c,s)
  assert.match(brief(info),/2 Дублона.*Залп/)
  const gains=play(s).filter(f=>f.type==='block'&&f.target==='hero').map(f=>f.value)
  assert.equal(b.salvos,4)
  assert.equal(b.doubloons,0)
  assert(info.desc.includes('+'+(b.block-gains[0])+' Блока'),info.desc)
})

test('Удвоенная микстура учитывает при втором ударе Шипы, Силу и число приготовленных смесей',()=>{
  const s=battle('alchemist'),b=s.battle,c=give(b,'spiralStill')
  b.status.duplicate=1
  const info=cardInfo(c,s)
  const hits=play(s).filter(f=>f.type==='damage').map(f=>f.value)
  assert.equal(hits.length,2)
  assert(info.desc.includes(hits.join(' → ')),info.desc)
})
