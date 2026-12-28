import test from 'node:test'
import assert from 'node:assert/strict'
import {act,CARDS,cardInfo,cardOptions,pool} from '../docs/js/engine.mjs'
import {expansionCards,expansionCommons} from '../docs/js/expansion.mjs'
import {cardBranches,heroBuilds} from '../docs/js/synergy.mjs'
import {cardLore} from '../docs/js/lore.mjs'
import {cardTerms,terms} from '../docs/js/glossary.mjs'
import {retained} from '../docs/js/dragon.mjs'
import {forecast} from '../docs/js/forecast.mjs'
import {handState} from '../docs/js/hand.mjs'
import {battle} from './stress-builds.mjs'

const ids=new Set([...expansionCards.flatMap(([,,rows])=>rows),...expansionCommons].map(([id])=>id))
const tiers=['common','rare','epic','legendary']

test('У каждой ветки есть новые гибриды и все четыре редкости до первой победы',()=>{
  assert.equal(ids.size,112)
  assert.equal(expansionCards.length,35)
  assert.deepEqual(expansionCommons.map(([id])=>CARDS[id].rarity),tiers)
  for(const [hero,keys] of Object.entries(heroBuilds)){
    const offers=tiers.flatMap(tier=>pool({hero,mode:'normal',unlocks:[]},tier))
    const fresh=offers.filter(c=>ids.has(c.id)||c.hero==='murloc')
    const hybrids=fresh.filter(c=>cardBranches(c.id,hero).length===2)
    assert.equal(fresh.filter(c=>c.hero==='all').length,4)
    for(const key of keys){
      const count=hero==='murloc'?(key==='catch'?13:14):['forms','hoard','cinders'].includes(key)?4:3
      assert.equal(fresh.filter(c=>c.build===key).length,count,key)
      assert.deepEqual(new Set(offers.filter(c=>c.build===key).map(c=>c.rarity)),new Set(tiers),key)
      assert(hybrids.some(c=>cardBranches(c.id,hero).includes(key)),key)
    }
  }
  for(const id of ids){
    const c=CARDS[id]
    assert.equal(Object.values(CARDS).filter(other=>other.name===c.name).length,1,id)
    assert(cardLore[id].length>12,id)
    assert.equal(Object.values(cardLore).filter(lore=>lore===cardLore[id]).length,1,id)
    for(const key of cardTerms({id},c.hero))assert(terms[key]?.example&&terms[key].icon,id+' '+key)
  }
})

test('Словарь не переносит на новые карты дополнительные эффекты старых карт',()=>{
  for(const [id,original,extra,shared] of [
    ['quicksilver','silentStorm','draw','all'],
    ['boltPocket','cloudBank','nextEnergy','storm'],
    ['echoStorm','timeReverb','duplicate','paradox'],
    ['quenchBath','gearTracks','botGuard','overheat']
  ]){
    const tags=cardTerms({id},CARDS[id].hero)
    assert(tags.includes(shared),id)
    assert(!tags.includes(extra),id+' '+extra)
    assert(cardTerms({id:original},CARDS[original].hero).includes(extra),original)
  }
})

test('Дополнительный эффект не делает новую карту безусловной заменой старой в той же редкости',()=>{
  // Обычная проверка доминирования сравнивает одинаковые цепочки операций.
  // Здесь ищем ещё и случаи, когда одна карта даёт все эффекты другой плюс новый.
  const cards=Object.values(CARDS).filter(c=>!c.token)
  const conflicts=[]
  for(const a of cards)for(const b of cards){
    if(!ids.has(a.id)&&!ids.has(b.id)||a.ops.length<=b.ops.length)continue
    if(a.hero!==b.hero&&a.hero!=='all'&&b.hero!=='all')continue
    if(a.rarity!==b.rarity||a.type!==b.type||a.exhaust!==b.exhaust||retained(a.id)!==retained(b.id))continue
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

test('Прогноз 112 карт для двух целей совпадает с розыгрышем, в том числе для ★ с повтором',()=>{
  for(const id of ids)for(const gold of [false,true]){
    const hero=CARDS[id].hero,s=battle(hero==='all'?'keeper':hero),b=s.battle
    b.enemies.push(structuredClone(b.enemies[0]))
    Object.assign(b.enemies[1],{block:8,status:{vuln:1,poison:5,burn:2,shield:1}})
    Object.assign(b.status,{str:3,dex:2,shield:1,duplicate:Number(gold)})
    if(hero==='pirate')Object.assign(b,{doubloons:5,kegs:2,spentDoubloons:3})
    const c={id,gold,uid:b.nextUid++}
    if(retained(id))c.age=2
    b.hand.push(c,{id:'guard',uid:b.nextUid++})
    const before=structuredClone(s),info=cardInfo(c,s,1)
    const brief=info.briefParts.map(p=>p.text).join('')
    assert(brief.length>1&&brief.length<=54,id+' '+brief)
    assert.doesNotMatch(brief+info.desc,/undefined|NaN|Infinity|#|@|\.\./,id)
    const option=cardOptions(s,0)
    const choice=option?.items.length?option.items.length-1:undefined
    const projection=forecast(s,0,-1,1,0,choice)
    assert.deepEqual(s,before,id)
    act(s,{type:'play',index:0,target:1,spirit:0,choice})
    for(const [i,e] of b.enemies.entries()){
      assert.equal(projection[i].remaining,e.hp,id)
      assert.equal(projection[i].poison,(e.status.poison||0)-(before.battle.enemies[i].status.poison||0),id)
    }
  }
})

test('Обе новые микстуры показывают название сыгранной карты и применяют выбранный эффект',()=>{
  for(const id of ['lilyVial','brewerMoon']){
    const s=battle('alchemist'),b=s.battle
    b.hand=[{id,uid:b.nextUid++}]
    const {id:title,kind,items}=cardOptions(s,0)
    assert.equal(title,id)
    assert.equal(kind,'mixture')
    assert.equal(items.length,3)
    const before=b.energy,cost=cardInfo(id,s).cost
    act(s,{type:'play',index:0,target:0,choice:1})
    assert.equal(b.mixtures,1)
    if(id==='lilyVial')assert.equal(b.energy,before-cost+1)
    else assert.equal(b.enemies[0].status.poison,4+CARDS[id].ops[2][1])
  }
})

test('Подсветка учитывает два заряда Дыхания и вытеснение дрона Батареей роя',()=>{
  const dragon=battle('dragon'),d=dragon.battle
  d.hand.push({id:'wingFlick',uid:d.nextUid++})
  assert.equal(handState(dragon,0).combo,false)
  d.breathMeter=1
  assert.equal(handState(dragon,0).combo,true)
  act(dragon,{type:'play',index:0})
  assert.equal(d.breathMeter,0)
  const mech=battle('mech'),b=mech.battle
  b.hand.push({id:'swarmCell',uid:b.nextUid++})
  b.drones=Array.from({length:4},()=>({type:'shield',power:3}))
  assert.equal(handState(mech,0).combo,false)
  b.drones.push({type:'shield',power:3})
  assert.equal(handState(mech,0).combo,true)
  act(mech,{type:'play',index:0})
  assert.equal(b.status.microbots,CARDS.swarmCell.ops[0][1]+1)
})

test('Медовый улей сохраняет выбранного духа и при полной Стае',()=>{
  const s=battle('pack'),b=s.battle
  function play(id){
    b.hand.unshift({id,uid:b.nextUid++})
    act(s,{type:'play',index:0,spirit:0,target:0})
  }
  for(let i=0;i<3;i++)play('ghostWolf')
  const chosen=b.pack[0]
  assert.equal(b.pack.length,4)
  play('honeyHive')
  assert(b.pack.includes(chosen)&&chosen.reborn&&chosen.fused&&chosen.gold)
  assert.equal(b.pack.length,4)
})

test('Миниатюры учитывают предельный уровень Таверны и отсутствие щита',()=>{
  const s=battle('keeper')
  const brief=id=>cardInfo({id},s,0).briefParts.map(p=>p.text).join('')
  for(const id of ['newTables','galaFloor'])assert.match(brief(id),/Таверна \+1/)
  s.battle.status.tavernLevel=6
  for(const id of ['newTables','galaFloor'])assert.doesNotMatch(brief(id),/Таверна \+1/)
  assert.match(brief('sunLadle'),/Нет щита/)
  s.battle.status.shield=1
  assert.match(brief('sunLadle'),/всем \d+/)
})

test('Подсказки не обещают разборку пустой орбиты, лишнюю бочку и потерю последнего ХП',()=>{
  const mech=battle('mech'),alchemist=battle('alchemist')
  mech.battle.drones=[]
  const brief=(s,id)=>cardInfo({id},s,0).briefParts.map(p=>p.text).join('')
  for(const id of ['slagRake','dustDrill','quenchBath']){
    assert.match(brief(mech,id),/Нет дрона/)
    assert.doesNotMatch(cardInfo({id},mech,0).desc,/Разбирает/)
  }
  mech.battle.drones.push({type:'attack',power:3})
  assert.match(brief(mech,'dustDrill'),/Разборка/)
  assert.doesNotMatch(cardInfo('pitchTorch').desc,/включая новую/)
  for(const [hp,price] of [[1,0],[2,1],[9,3]]){
    alchemist.hp=hp
    for(const id of ['cutGlass','redNettle']){
      const loss=Math.min(price,id==='cutGlass'?3:2)
      assert.ok(brief(alchemist,id).startsWith('−'+loss+' ХП'))
      assert.ok(cardInfo({id},alchemist,0).desc.startsWith('Вы теряете '+loss+' ХП'))
    }
  }
})
