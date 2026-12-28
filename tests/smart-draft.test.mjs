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
  const cards=Object.values(CARDS).filter(c=>c.build===branch&&!c.token&&!c.unlock&&c.rarity!=='legendary').slice(0,n)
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

test('Обе активные ветки получают умеренную поддержку. Нейтральные карты сохраняют вес',()=>{
  const first=invest(run('keeper'),'tavern',2)
  assert.equal(draftWeights(first).factors.tavern,1.45)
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
  assert.equal(w.weight(CARDS.goldleaf),1.65)
  assert.equal(w.weight(CARDS.bubble),1.53)
  assert.equal(w.weight(CARDS.crown),1.65)
  assert.equal(w.weight(CARDS.tapUp),.82)
  assert.equal(w.weight(CARDS.sprint),1)
  assert.equal(w.weight(CARDS.tray),1)
  invest(s,'rush')
  assert.equal(draftWeights(s).weight(CARDS.goldleaf),1.85)
  const t=run('pirate')
  t.relics.push('brassFuse','admiralHat')
  assert(draftWeights(t).active.includes('broadside'))
})

test('Повтор легендарной и третья копия младших редкостей. Для Триплетов младшие редкости сохраняют полный вес',()=>{
  for(const hero in HEROES)for(const rarity of ['common','rare','epic','legendary']){
    const s=run(hero),c=Object.values(CARDS).find(c=>c.hero==='all'&&!c.token&&c.rarity===rarity)
    assert.equal(draftWeights(s).weight(c),1)
    s.deck.push(card(c.id,true))
    assert.equal(draftWeights(s).weight(c),rarity==='legendary'?.35:1)
    s.deck.push(card(c.id))
    assert.equal(draftWeights(s).weight(c),rarity==='legendary'?.35:hero==='keeper'?1:.4)
  }
  const s=invest(run('alchemist'),'blood')
  assert.equal(draftWeights(s).weight(CARDS.crystal),1.65)
  s.deck.push(card('crystal'))
  assert.equal(draftWeights(s).weight(CARDS.crystal),1.85*.35)
})

test('Выбор карты по весу использует единственный бросок',()=>{
  let calls=0
  assert.equal(weightedPick([1,3],x=>x,()=>{calls++;return .26}),3)
  assert.equal(calls,1)
})

test('Даже без активной ветки «Ва-банк» реже выпадает повторно в походе и Забеге дня',()=>{
  for(const mode of ['normal','daily']){
    const s=run('keeper',mode,'only-neutral')
    const count=()=>{
      const r=random()
      let n=0
      for(let i=0;i<512;i++)if(draft(s,r,3,'boss').includes('allin'))n++
      return n
    }
    const first=count()
    s.deck.push(card('allin',true))
    assert.deepEqual(draftWeights(s).active,[])
    const next=count()
    assert(next>0&&next<first*.7)
  }
})

test('Свободный старт на восьми героях. Все пять направлений доступны без явного перекоса',()=>{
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

test('Все 40 веток. Сравнение одних и тех же бросков с тремя картами сборки и без них',()=>{
  for(const [hero,keys] of Object.entries(heroBuilds))for(const branch of keys){
    const initial=run(hero)
    initial.act=2
    const active=invest(structuredClone(initial),branch)
    const count=(s,n,source)=>{
      const r=random(91)
      let hits=0
      for(let i=0;i<300;i++){
        const ids=draft(s,r,n,source)
        assert.equal(new Set(ids).size,n)
        if(ids.some(id=>cardBranches(id,hero).includes(branch)))hits++
      }
      return hits
    }
    for(const [source,n] of [['fight',3],['elite',3],['shop',5]]){
      const base=count(initial,n,source),boost=count(active,n,source)
      const message=[branch,source,base,boost].join(' · ')
      assert(boost>=base+24,message)
      assert(boost<285,message)
    }
  }
})

test('Начальная витрина и повторные броски допускают выбор без попадания в активную ветку',()=>{
  for(const mode of ['normal','daily']){
    const hits=[0,0,0]
    for(let i=0;i<64;i++){
      const s=invest(run('alchemist',mode,'shop-'+i),'blood')
      s.gold=250
      const node=available(s)[0]
      node.type='shop'
      act(s,{type:'node',id:node.id})
      for(let j=0;j<hits.length;j++){
        if(j)act(s,{type:'reroll'})
        const cards=s.shop.items.filter(g=>g.type==='card')
        assert.equal(cards.length,5)
        if(cards.some(c=>cardBranches(c.id,s.hero).includes('blood')))hits[j]++
      }
    }
    for(const n of hits)assert(n>0&&n<64,mode+' '+n)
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
