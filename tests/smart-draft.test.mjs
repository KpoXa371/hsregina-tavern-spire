import test from 'node:test'
import assert from 'node:assert/strict'
import {CARDS,RELICS,HEROES,act,createRun,available,buildAffinity,draft,draftWeights,weightedPick,
  cardOptions,potionOptions,playCost,cardInfo} from '../docs/js/engine.mjs'
import {builds} from '../docs/js/arsenal.mjs'
import {heroBuilds,cardBranches,relicBranches} from '../docs/js/synergy.mjs'

const run=(hero,mode='normal',seed='synergy')=>createRun({hero,mode,seed,runId:'draft',date:'2026-12-26'})
const card=(id,gold=false)=>({id,gold})
function random(seed=71){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function invest(s,branch,n=3){
  const cards=Object.values(CARDS).filter(c=>c.build===branch&&!c.token).slice(0,n)
  assert.equal(cards.length,n)
  s.deck.push(...cards.map(c=>card(c.id)))
  return s
}

test('В Коллекции остаются исходные ветки. Подбор знает классовые карты и профильные реликвии',()=>{
  assert.deepEqual(Object.keys(heroBuilds).sort(),Object.keys(HEROES).sort())
  assert.deepEqual(Object.values(heroBuilds).flat().sort(),Object.keys(builds).sort())
  for(const [hero,keys] of Object.entries(heroBuilds)){
    assert.equal(keys.length,5)
    for(const c of Object.values(CARDS)){
      const links=cardBranches(c.id,hero)
      if(c.hero!==hero||c.basic)assert.equal(links.length,0,c.id)
      else if(c.build)assert(links.includes(c.build),c.id)
      for(const k of links)assert(keys.includes(k))
    }
    for(const [id,r] of Object.entries(RELICS)){
      const links=relicBranches(id,hero)
      if(r.starter||r.set&&r.set!==hero)assert.equal(links.length,0,id)
      else if(keys.includes(r.build))assert(links.includes(r.build),id)
    }
  }
  for(const [id,branch] of Object.entries({bash:'bastion',barricade:'bastion',goldleaf:'rush',bubble:'ward',
    pulse:'zero',hour:'ether',stasis:'loop',coil:'tempest',flask:'plague',harvest:'blood',hedge:'thorn'})){
    assert(cardBranches(id,CARDS[id].hero).includes(branch),id)
    if(id==='hour')assert.equal(CARDS[id].build,'loop')
    else assert(!CARDS[id].build,id)
  }
  for(const [hero,id,branch] of [['keeper','towerKey','tavern'],['chrono','chainCoil','zero'],
    ['alchemist','fang','plague'],['mech','slagTongs','foundry'],['pack','boneWhistle','leap'],['pirate','brassFuse','broadside']]){
    const s=run(hero),before=buildAffinity(s)
    s.relics.push(id)
    assert.equal(Math.round((buildAffinity(s)[branch]-before[branch])*100),150)
  }
})

test('Учитываются именно выбранные карты. Удаление, копия, ковка и старые сохранения',()=>{
  const s=run('alchemist')
  assert.deepEqual(buildAffinity(s),{plague:.35,blood:0,thorn:.35,synthesis:0,mutagen:0})
  s.deck.forEach(c=>c.gold=true)
  assert.equal(buildAffinity(s).plague,.35)
  s.deck.push(card('flask'))
  assert.equal(buildAffinity(s).plague,1.35)
  s.deck.push({...card('flask'),triplet:true})
  assert.equal(buildAffinity(s).plague,2.75)
  const legacy=structuredClone(s)
  delete legacy.starterSlots
  const saved=structuredClone(legacy)
  assert.deepEqual(buildAffinity(legacy),buildAffinity(s))
  assert.deepEqual(legacy,saved)
  for(const state of [s,legacy]){
    const n=available(state)[0]
    state.gold=1000
    n.type='shop'
    act(state,{type:'node',id:n.id})
    act(state,{type:'remove',index:0})
    assert.equal(buildAffinity(state).plague,2.75)
    act(state,{type:'leave'})
    const next=available(state)[0]
    next.type='shop'
    act(state,{type:'node',id:next.id})
    const index=state.deck.findIndex(c=>c.id==='flask')
    act(state,{type:'remove',index})
    const after=JSON.parse(JSON.stringify(state))
    assert.equal(buildAffinity(after).plague,2.4)
    assert.equal(buildAffinity(after).thorn,.35)
  }
})

test('Порог 2, гибрид, свободный старт, пустые ветки и потолок веса',()=>{
  const s=run('keeper')
  s.deck.push(card('bubble',true))
  assert.deepEqual(draftWeights(s).active,[])
  s.deck.push(card('oath'))
  assert.deepEqual(draftWeights(s).active,['ward'])
  assert.equal(draftWeights(s).weight(CARDS.tapUp),1)
  s.act=2
  invest(s,'rush')
  const w=draftWeights(s)
  assert.deepEqual(w.active,['rush','ward'])
  assert(w.supported)
  assert(w.weight(CARDS.goldleaf)>=2.5)
  assert(w.weight(CARDS.bubble)>1)
  assert(w.weight(CARDS.crown)<=3)
  assert.equal(w.weight(CARDS.tapUp),.6)
  assert.equal(w.weight(CARDS.sprint),1)
  assert.equal(w.weight(CARDS.tray),1)
  invest(s,'rush')
  assert(draftWeights(s).weight(CARDS.goldleaf)<=3)
  const t=run('pirate')
  t.relics.push('brassFuse','admiralHat')
  assert.equal(draftWeights(t).supported,false)
  assert(draftWeights(t).active.includes('broadside'))
})

test('Две копии уменьшают шанс третьей, кроме Триплетов Хранительницы',()=>{
  for(const [hero,id,other] of [['keeper','bubble','oath'],['alchemist','mist','flask']]){
    const s=run(hero)
    s.deck.push(card(id),card(id,true))
    const {weight}=draftWeights(s)
    assert.equal(weight(CARDS[id]),weight(CARDS[other])*(hero==='keeper'?1:.55))
  }
  let calls=0
  assert.equal(weightedPick([1,3],x=>x,()=>{calls++;return .26}),3)
  assert.equal(calls,1)
})

test('Свободный старт на семи героях. Все пять направления доступны без явного перекоса',()=>{
  for(const [hero,keys] of Object.entries(heroBuilds)){
    const s=run(hero),r=random(),w=draftWeights(s)
    assert.deepEqual(w.active,[])
    for(const k of keys)assert.equal(w.factors[k],1)
    const totals=Object.fromEntries(keys.map(k=>[k,0]))
    let count=0
    for(let i=0;i<1200;i++)for(const id of draft(s,r,3)){
      const links=cardBranches(id,hero)
      if(!links.length)continue
      count++
      for(const k of links)totals[k]+=1/links.length
    }
    for(const [k,n] of Object.entries(totals)){
      const share=n/count
      assert(Math.abs(share-1/keys.length)<=.06,hero+' '+k+' '+share)
    }
  }
})

test('У всех 35 сборок профильная ветка встречается как минимум вдвое чаще пустых. Слот в награде и Лавке',()=>{
  for(const [hero,keys] of Object.entries(heroBuilds))for(const branch of keys){
    const s=invest(run(hero,'daily'),branch),r=random(91)
    s.act=2
    const counts=Object.fromEntries(keys.map(k=>[k,0]))
    let misses=0
    for(let i=0;i<700;i++){
      const n=i%2?3:5
      const ids=draft(s,r,n,i%7===0)
      assert.equal(new Set(ids).size,n)
      if(!ids.some(id=>cardBranches(id,hero).includes(branch))){
        misses++
        const tiers=ids.map(id=>CARDS[id].rarity)
        assert(!Object.values(CARDS).some(c=>!c.token&&tiers.includes(c.rarity)&&cardBranches(c.id,hero).includes(branch)),branch)
      }
      for(const id of ids){
        const links=cardBranches(id,hero)
        for(const k of links)counts[k]+=1/links.length
      }
    }
    assert(misses<14,branch+' '+misses)
    for(const k of keys)if(k!==branch)assert(counts[branch]>2*counts[k],branch+' '+JSON.stringify(counts))
  }
})

test('Сид, сохранение, доступные карты и число вызовов генератора сохраняются в обоих режимах',()=>{
  for(const mode of ['normal','daily'])for(const [hero,keys] of Object.entries(heroBuilds)){
    const s=invest(run(hero,mode),keys[0])
    const copy=JSON.parse(JSON.stringify(s)),r=random(44),other=random(44)
    let calls=0
    for(let i=0;i<50;i++){
      const ids=draft(s,()=>{calls++;return r()},5,i%2===0)
      assert.deepEqual(ids,draft(copy,other,5,i%2===0))
      assert(ids.every(id=>{
        const c=CARDS[id]
        return !c.token&&(c.hero==='all'||c.hero===hero)&&(!c.unlock||mode==='daily')
      }))
    }
    assert.equal(calls,500)
    assert.deepEqual(s,copy)
    for(const state of [s,copy]){
      const node=available(state)[0]
      node.type='shop'
      act(state,{type:'node',id:node.id})
    }
    assert.deepEqual(s.shop,copy.shop)
    const plain=run(hero,mode)
    const first=available(plain)[0]
    first.type='shop'
    act(plain,{type:'node',id:first.id})
    assert.deepEqual(plain.shop.items.slice(5),s.shop.items.slice(5))
  }
})

test('Раскопки в бою сохраняют редкость и не расходуют случайность при просмотре',()=>{
  const s=invest(run('keeper'),'ward')
  act(s,{type:'node',id:available(s)[0].id})
  s.battle.hand[0]=card('houseDraft')
  s.potions=['discover']
  for(const [level,tier] of [[1,'rare'],[2,'epic'],[6,'legendary']]){
    s.battle.status.tavernLevel=level
    const snapshot=structuredClone(s)
    const picks=cardOptions(s,0)
    assert.deepEqual(cardOptions(s,0),picks)
    assert.equal(new Set(picks.items.map(c=>c.id)).size,3)
    for(const c of picks.items){
      assert.notEqual(c.id,'houseDraft')
      assert.equal(CARDS[c.id].rarity,tier)
      assert.equal(c.gold,level===6)
      assert(c.temp&&c.freeTurn===s.battle.turn)
    }
    const pot=potionOptions(s,0)
    assert.deepEqual(potionOptions(s,0),pot)
    assert.equal(new Set(pot.map(c=>c.id)).size,3)
    for(const c of pot)assert.equal(CARDS[c.id].rarity,'rare')
    for(const c of s.battle.hand)assert.equal(playCost(c,s),cardInfo(c,s).cost)
    assert.deepEqual(s,snapshot)
  }
})
