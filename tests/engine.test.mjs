import {createHash} from 'node:crypto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,potionSlots,canShard,canChoose,canPlay,intent,cardInfo,score,makeMap,HEROES,CARDS,EVENTS,POTIONS,RELICS,ENEMIES,STATUS} from '../docs/js/engine.mjs'
import {decide,decideSecret} from './simulate_balance.mjs'
import {secretSeeds} from './secret-seeds.mjs'

const run=(hero='keeper',opts={})=>createRun({runId:'engine-check',seed:'cafe',date:'2026-01-02',hero,...opts})
const card=(id,gold=false,uid=1000)=>({id,gold,uid})
const node=(s,type=undefined)=>act(s,{type:'node',id:available(s).find(n=>!type||type===n.type).id})
const battle=(hero='keeper',extra={})=>{
  const s=Object.assign(run(hero),extra)
  node(s)
  return s
}
function finite(v){
  if(typeof v==='number')assert(Number.isFinite(v))
  if(typeof v==='object'&&v!==null)Object.values(v).forEach(finite)
}
function withCard(s,c){
  const b=s.battle
  b.energy=12
  b.hand.unshift(c)
  return act(s,{type:'play',index:0,target:0})
}

test('Все карты и улучшения исполнимы, описания и численные эффекты различаются',()=>{
  assert.ok(Object.keys(CARDS).length>=336)
  const rarities=new Set()
  for(const d of Object.values(CARDS)){
    rarities.add(d.rarity)
    const simple=cardInfo(card(d.id)),gold=cardInfo(card(d.id,true))
    assert.ok(simple.desc!==gold.desc||simple.cost!==gold.cost,d.id)
    assert.ok(!simple.desc.includes('undefined')&&!gold.desc.includes('NaN'))
    for(const upgraded of [false,true]){
      const s=battle(d.hero==='all'?'keeper':d.hero)
      const b=s.battle
      Object.assign(b.enemies[0],{hp:750,maxHp:750,status:{poison:6}})
      b.block=3;b.status={str:1,dex:1,weak:2,vuln:2,thorns:2}
      const c=card(d.id,upgraded)
      withCard(s,c)
      assert.equal(s.stats.cardsPlayed,1)
      if(d.type==='power')assert.ok(b.powers.includes(c))
      else if(d.exhaust)assert.ok(b.exhaust.includes(c))
      else assert.ok(b.discard.includes(c))
      act(s,{type:'end'})
      finite(s)
      assert.equal(b.turn,2)
    }
  }
  assert.equal(rarities.size,4)
})

test('У всех врагов проверены все намерения, фазы, баффы и точность урона',()=>{
  assert.ok(Object.keys(ENEMIES).length>=20)
  for(const e of Object.values(ENEMIES)){
    for(const [phase,seq] of [[1,e.seq],[2,e.second]]){
      if(!seq)continue
      const s=battle('chrono',{hp:5000,maxHp:5000})
      const b=s.battle,t=b.enemies[0]
      delete t.attackLimit // Изолированная проверка исходной формулы для каждого приёма.
      Object.assign(t,{id:e.id,phase,hp:500,maxHp:500,status:{weak:1,str:2,ritual:1},scale:1.75})
      for(const [i,code] of seq.entries()){
        b.status.vuln=1
        assert.equal(t.step,i)
        const plan=intent(s,t),hp=s.hp,poison=b.status.poison||0
        const curses=b.hand.filter(c=>c.id==='scam'&&!c.gold).length*3
        assert.ok(plan.label&&plan.desc)
        if(code.startsWith('a')){
          const [n,hits=1]=code.slice(1).split('x').map(Number)
          const base=Math.round(n*t.scale)+(t.status.str||0)+(t.status.ritual||0)
          assert.equal(plan.damage,Math.floor(base*(t.status.weak?0.75:1)*1.5))
          assert.equal(plan.hits,hits)
        }
        act(s,{type:'end'})
        if(plan.type==='attack')assert.equal(hp-s.hp,plan.damage*plan.hits+poison+curses)
        if(plan.type==='block')assert.equal(t.block,plan.block)
        if(plan.type==='curse')assert.ok([...b.discard,...b.draw,...b.hand].some(c=>c.id===plan.card))
        if(plan.type==='buff')assert.ok(t.status[plan.status]>=plan.value)
        finite(s)
      }
    }
    if(e.second){
      const s=battle('chrono',{hp:1000,maxHp:1000})
      const t=s.battle.enemies[0]
      Object.assign(t,{id:e.id,hp:51,maxHp:100,status:{poison:2}})
      const next=intent(s,t)
      act(s,{type:'end'})
      assert.equal(t.phase,2)
      assert.equal(1000-s.hp,next.damage*next.hits)
      assert.equal(t.hp,49)
    }
  }
})

test('Проверка всех зелий и пояса',()=>{
  assert.ok(Object.keys(POTIONS).length>=26)
  for(const id of Object.keys(POTIONS)){
    const hero=POTIONS[id].hero
    const s=battle(hero==='all'?'keeper':hero,{potions:[id],hp:35})
    s.battle.enemies[0].hp=120
    act(s,{type:'potion',index:0,target:0})
    assert.equal(s.potions.length,0)
    finite(s)
    assert.throws(()=>act(s,{type:'potion',index:0,target:0}))
  }
  const s=run()
  s.potions=['mana','divine','rage']
  s.phase='reward';s.reward={lostPotion:'life'}
  act(s,{type:'discardPotion',index:1})
  assert.deepEqual(s.potions,['mana','rage','life'])
})

test('Срабатывают все реликвии, включая магазин, привал и эффекты вне боя',()=>{
  const seen=new Set()
  const check=(s,a)=>{
    const event=act(s,a)
    for(const e of event)if(e.type==='relic')seen.add(e.id)
    finite(s)
  }
  const go=(s)=>check(s,{type:'node',id:available(s)[0].id})
  const ids=Object.keys(RELICS)
  assert.ok(ids.length>=158)
  // Щитовой дрон в полной коллекции всегда выдаёт блок раньше Колокольчика.
  const bells=battle('keeper',{relics:['bell','glassBell']})
  const rat=bells.battle.enemies[0]
  Object.assign(rat,{hp:80,maxHp:80,id:'rat',status:{},step:0})
  bells.battle.status.shield=1
  check(bells,{type:'end'})
  assert.equal(rat.hp,72)
  assert.ok(seen.has('bell')&&seen.has('glassBell'))
  for(const id of ['anvil','ruby','potionBag','cashTag']){
    const s=run()
    s.phase='shop';s.shop={items:[{type:'relic',id,price:1,sold:false}]}
    check(s,{type:'buy',index:0})
    if(id==='potionBag')assert.equal(s.potions.length,2)
    if(id==='ruby')assert.equal(s.hp,HEROES.keeper.hp+10)
    if(id==='anvil')assert.equal(s.deck.filter(c=>c.gold).length,2)
  }
  const pack=run('pack')
  pack.relics=ids.filter(id=>RELICS[id].set==='pack')
  go(pack)
  pack.battle.hand.unshift(card('feastSpirit',false,pack.battle.nextUid++))
  check(pack,{type:'play',index:0,spirit:0,target:0})
  pack.battle.status.barrow=3
  pack.battle.hand.unshift(card('ghostWolf',false,pack.battle.nextUid++))
  pack.battle.energy=3
  check(pack,{type:'play',index:0,target:0})
  check(pack,{type:'end'})
  const murloc=run('murloc')
  murloc.relics=ids.filter(id=>RELICS[id].set==='murloc')
  go(murloc)
  const reef=murloc.battle
  Object.assign(reef.enemies[0],{hp:1200,maxHp:1200,status:{}})
  reef.hand.unshift(card('reedRod',false,reef.nextUid++))
  check(murloc,{type:'play',index:0,choice:0})
  check(murloc,{type:'play',index:reef.hand.findIndex(c=>c.temp&&c.handBuff),target:0})
  check(murloc,{type:'play',index:0,target:0})
  check(murloc,{type:'end'})
  const dragon=run('dragon')
  dragon.relics=ids.filter(id=>RELICS[id].set==='dragon')
  go(dragon)
  const nest=dragon.battle
  Object.assign(nest.enemies[0],{hp:1200,maxHp:1200,status:{}})
  nest.hand=['drakeCall','auroraWing','nestEgg'].map(id=>card(id,false,nest.nextUid++))
  check(dragon,{type:'play',index:0,target:0})
  check(dragon,{type:'play',index:0})
  check(dragon,{type:'end'})
  assert.equal(nest.hand[0].age,2) // Первая смена Облика с Сумкой наседки и конец хода.
  // Личные реликвии проверяем в подходящем классе с нужным ресурсом.
  for(const [hero,plays] of Object.entries({
    keeper:['tapUp','singAlong','strike','strike','strike'],chrono:['sift','tick','replay','chronoStrike'],
    alchemist:['retort'],mech:['moduleFusion','scrapJet','powerbank'],pack:['ashBird','funeralPyre'],
    pirate:['prizeRaid','pirateStrike','smugglersCove','pocketMarket','inkBolt']
  })){
    const run37=run(hero)
    run37.hp=Math.floor(run37.maxHp/2)
    run37.relics.push(...ids.filter(id=>RELICS[id].set===hero))
    go(run37)
    const b=run37.battle
    Object.assign(b.enemies[0],{hp:3000,maxHp:3000,id:'rat',status:{},step:0,scale:1})
    for(const id of plays){
      b.hand=[card(id,false,b.nextUid++),card('guard',false,b.nextUid++)]
      b.energy=8
      check(run37,{type:'play',index:0,choice:id==='retort'?0:undefined,target:0,spirit:hero==='pack'?b.pack.length-1:0})
    }
    check(run37,{type:'end'})
  }
  const duel=battle('keeper',{relics:['trailRibbon','laurel','pageTab']})
  const round=duel.battle
  round.type='elite'
  round.enemies.push(structuredClone(round.enemies[0]))
  for(const target of [0,1]){
    round.hand.unshift(card('strike',false,round.nextUid++))
    check(duel,{type:'play',index:0,target})
  }
  round.energy=0
  check(duel,{type:'end'})
  round.enemies.forEach(e=>e.hp=1)
  duel.potions=['thunder']
  check(duel,{type:'potion',index:0})
  const s=run()
  s.relics=ids.filter(id=>RELICS[id].set!=='pack')
  s.hp=10
  available(s)[0].type='elite'
  go(s)
  const b=s.battle
  Object.assign(b.enemies[0],{hp:2000,maxHp:2000,id:'goblin',scale:1})
  for(const [i,id] of ['mantle','lunge','twins','haymaker','guard','guard','guard'].entries()){
    b.hand.unshift(card(id,true,100+i));b.energy=20
    check(s,{type:'play',index:0,target:0})
  }
  check(s,{type:'end'})
  b.block=0;b.status={}
  check(s,{type:'end'})
  b.status={};b.enemies[0].step=2;b.enemies[0].scale=50;b.block=4;s.hp=5
  check(s,{type:'end'})
  assert.ok(!s.relics.includes('bone'))
  assert.ok(s.hp>0)
  for(let i=0;i<32&&!seen.has('clover');i++){
    const r=run('keeper',{seed:'loot'+i});r.relics=ids.slice()
    go(r)
    r.battle.enemies[0].hp=1
    r.potions=['fire']
    check(r,{type:'potion',index:0,target:0})
    check(r,{type:'leave'})
    go(r)
    check(r,{type:'leave'})
    go(r)
    check(r,{type:'rest'})
  }
  assert.deepEqual(ids.filter(id=>!seen.has(id)),[])
})

test('Все ветки и варианты событий, траты и доходы',()=>{
  const all=Object.values(EVENTS)
  assert.ok(all.length>=45)
  for(const event of all){
    for(const [index,option] of event.options.entries()){
      const outcomes=new Set()
      for(let j=0;j<40;j++){
        const s=run(option.hero||'keeper',{seed:'events-'+j})
        s.act=event.act;s.floor=4
        s.deck.push(card('debt'));s.gold=300;s.hp=32
        s.phase='event';s.event={id:event.id,outcome:null}
        assert.ok(canChoose(s,index),event.id)
        act(s,{type:'choose',index})
        if(/duel|challenge/.test(option.effect)){
          assert.equal(s.phase,'battle')
          assert.ok(s.battle.gladiator)
          s.battle.enemies[0].hp=1
          s.battle.enemies[0].status={}
          s.potions=['fire']
          act(s,{type:'potion',index:0,target:0})
          assert.equal(s.phase,'event')
        }
        assert.ok(s.event.outcome)
        outcomes.add(s.event.outcome)
        assert.ok(!canChoose(s,index))
        assert.ok(s.hp>0&&s.gold>=0&&s.potions.length<=potionSlots(s))
        act(s,{type:'continue'})
        assert.equal(s.phase,'map')
        finite(s)
        if(outcomes.size>=option.effect.split('|').length)break
      }
      assert.ok(outcomes.size>=option.effect.split('|').length)
    }
  }
})

test('Матрица карты, детерминизм суточных наград и независимость от истории',()=>{
  for(let i=0;i<64;i++){
    const seed='map-'+i,s=run('keeper',{mode:'daily',seed}),t=run('keeper',{mode:'daily',seed,unlocks:['keeper']})
    for(let n=1;n<=3;n++){
      s.act=t.act=n;makeMap(s);makeMap(t)
      assert.deepEqual(s.map,t.map)
      for(const u of s.map){
        if(u.y<15)assert.ok(u.next.length)
        if(u.y>1)assert.ok(s.map.some(v=>v.y===u.y-1&&v.next.includes(u.id)))
        assert.equal(u.type==='boss',u.y===15)
        assert.ok(u.next.every(id=>s.map.some(v=>v.id===id&&v.y===u.y+1)))
      }
    }
    s.act=t.act=1;makeMap(s);makeMap(t)
    node(s);node(t)
    assert.deepEqual(s.battle,t.battle)
    for(const state of [s,t]){
      state.battle.enemies[0].hp=1
      state.potions=['fire']
      act(state,{type:'potion',index:0,target:0})
      act(state,{type:'leave'})
    }
    assert.equal(s.gold,t.gold)
    node(s,'shop')
    const relics=state=>state.shop.items.filter(x=>x.type==='relic')
    const [taken]=relics(s)
    t.relics.push(taken.id)
    node(t,'shop')
    const stock=state=>state.shop.items.map(x=>x.type==='relic'?x.type:x.id)
    assert.deepEqual(stock(s),stock(t))
    assert.equal(relics(t).length,2)
    assert(relics(t).every(x=>!x.sold&&!t.relics.includes(x.id)))
  }
})

test('Триплет, разряд, самоцветы, магнетизм, Облики, Прилив, перемотка и предел хода',()=>{
  for(const hero of Object.keys(HEROES)){
    const s=battle(hero),b=s.battle
    for(let i=0;i<3;i++)withCard(s,card('guard',false,120+i))
    if(hero==='keeper'){
      assert.ok(b.status.shield)
      assert.ok(b.hand.some(c=>c.temp&&c.gold))
    }else if(hero==='chrono'){
      assert.equal(b.status.nextFree,1)
      assert.equal(cardInfo('guard',s).cost,0)
      assert.equal(cardInfo('strike',s).cost,1)
      withCard(s,card('rewind',true))
      assert.equal(b.energy,b.initialEnergy+1)
      assert.deepEqual(b.hand.map(c=>c.uid),b.initial)
    }else if(hero==='alchemist'){
      assert.ok(b.hand.some(c=>c.id==='gem'))
      const block=b.block
      const bonus=Number(cardInfo('gem',s).desc.match(/\+(\d+) Блока/)[1])
      withCard(s,card('gem'))
      assert.equal(b.status.str,1)
      assert.equal(b.status.dex??0,0)
      assert.ok(bonus>0)
      assert.equal(b.block,block+bonus)
    }else if(hero==='pack'){
      assert.equal(b.pack[0].kind,'wolf')
    }else if(hero==='pirate'){
      assert.equal(b.doubloons,2)
      withCard(s,card('prizeRaid'))
      assert.equal(b.doubloons,5)
    }else if(hero==='murloc'){
      assert.equal(b.tide,0)
      assert.equal(b.tides,1)
      assert.equal(b.hand[0].handBuff,4)
    }else if(hero==='dragon'){
      assert.equal(b.form,'fire')
      withCard(s,card('auroraWing'))
      assert.equal(b.shifts,3)
      assert.equal(b.form,'scale')
      assert.equal(b.breathMeter,0)
      assert.equal(b.status.shield,1)
    }else{
      assert.equal(hero,'mech')
      assert.ok(b.drones.some(d=>d.type==='attack'))
      const powers=b.drones.map(d=>d.power)
      withCard(s,card('lodestone'))
      assert.deepEqual(b.drones.map(d=>d.power),powers.map(n=>n+1))
      assert.equal(b.status.shield,1)
    }
    b.plays=60
    assert.ok(!canPlay(s,0))
    act(s,{type:'end'})
    assert.equal(b.plays,0)
  }
})

test('Сохранение и восстановление каждого шага настоящего забега',()=>{
  for(const hero of Object.keys(HEROES)){
    let s=run(hero,{mode:'daily'})
    let n=0
    while(s.phase!=='result'){
      assert(++n<=5500)
      const copy=JSON.parse(JSON.stringify(s)),action=decide(s)
      assert.deepEqual(act(s,action),act(copy,action))
      assert.deepEqual(s,copy)
      finite(s)
      s=copy
    }
    assert.ok(score(s)>0)
  }
})

test('Отказ в недопустимых действиях не ломает состояние',()=>{
  const s=battle('keeper')
  s.potions=['fire']
  for(const action of [{type:'play',index:-1},{type:'potion',index:0,target:18},{type:'node',id:'a4f15x2'},{type:'buy',index:0}]){
    const old=structuredClone(s)
    assert.throws(()=>act(s,action))
    assert.deepEqual(s,old)
  }
  assert.equal(STATUS.shield.name,'Божественный щит')
  const b=s.battle,t=b.enemies[0]
  Object.assign(t,{id:'rat',status:{},step:0})
  b.status={shield:1};b.block=9
  const hp=s.hp
  act(s,{type:'end'})
  assert.equal(s.hp,hp)
  assert.ok(!b.status.shield)
  t.block=40;t.status.poison=3
  const before=t.hp
  act(s,{type:'end'})
  assert.equal(t.hp,before-3)
  assert.equal(t.status.poison,2)
})

test('Возвышения и открытие легендарных карт',()=>{
  for(const hero of Object.keys(HEROES)){
    const wins=[]
    for(let ascension=0;ascension<=5;ascension++){
      let total=0
      // Сравниваем крайние ступени на большей парной выборке.
      const trials=ascension===0||ascension===5?400:80
      for(let i=0;i<trials;i++){
        const s=run(hero,{seed:'asc-'+i,ascension,unlocks:[hero]})
        assert.ok(!s.deck.some(c=>['debt','crownBurden'].includes(c.id)))
        let actions=0
        while(s.phase!=='result'){
          assert(++actions<=5500)
          act(s,decide(s))
        }
        total+=Number(s.won)
      }
      assert.ok(total>0,hero+' · '+ascension)
      wins.push(total)
    }
    assert.ok(wins[5]<wins[0],`${hero} · 0 и V из 400 походов — ${wins[0]} и ${wins[5]}`)
  }
})

test('Одинаковые предложения и трофеи при разных пройденных маршрутах Забега дня',()=>{
  for(const hero of Object.keys(HEROES)){
    const left=run(hero,{mode:'daily'}),right=run(hero,{mode:'daily',unlocks:[hero]})
    for(const s of [left,right]){
      // Воспроизводим вход в один узел с разными кошельками, колодами и реликвиями.
      const elite=s.map.find(v=>v.type==='elite')
      assert.ok(elite)
      s.path=[s.map.find(v=>v.next.includes(elite.id)).id];s.totalFloor=elite.y-1
      if(s===right){
        s.deck.reverse()
        s.gold+=100
        s.relics.push('ring','thorn','moon')
      }
      node(s,'elite')
      assert.equal(s.battle.type,'elite')
      s.battle.enemies[0].hp=1
      s.potions=['fire']
      act(s,{type:'potion',index:0,target:0})
    }
    assert.deepEqual(left.reward,right.reward)
  }
})

test('Триплет удваивает эффект ★ при одной плате и сжигается. Обычные ★ срабатывают один раз',()=>{
  const s=battle('keeper')
  const b=s.battle,e=b.enemies[0]
  Object.assign(e,{hp:600,maxHp:600})
  withCard(s,card('strike',true,201))
  assert.equal(e.hp,590)
  assert.equal(b.triplets.strike,2)
  withCard(s,card('strike',false,202))
  assert.equal(e.hp,584)
  assert.equal(b.status.shield,1)
  const triple=b.hand.find(c=>c.triplet)
  assert.ok(triple.gold&&triple.temp)
  const info=cardInfo(triple,s)
  assert.match(info.desc,/×2/)
  assert.equal(info.cost,2)
  const before=b.energy
  act(s,{type:'play',index:b.hand.indexOf(triple),target:0})
  assert.equal(b.energy,before-2)
  assert.equal(e.hp,564)
  assert.equal(b.triplets.strike,0)
  assert.ok(b.exhaust.includes(triple))
  withCard(s,card('guard',true,203))
  withCard(s,card('guard',true,204))
  assert.equal(b.status.shield,1)
  const guard=b.hand.find(c=>c.triplet)
  const block=b.block
  act(s,{type:'play',index:b.hand.indexOf(guard)})
  assert.equal(b.block-block,18)
  assert.equal(b.triplets.guard,1)
  assert.equal(cardInfo({...card('allin',true),triplet:true}).cost,3)
})

test('Удвоенные таланты, добор, копии, Эхо и ограничение руки',()=>{
  const s=battle('keeper')
  const b=s.battle,e=b.enemies[0]
  Object.assign(e,{hp:600,maxHp:600})
  const copy=id=>({...card(id,true,b.nextUid++),triplet:true,temp:true})
  const power=copy('applause')
  withCard(s,power)
  assert.equal(b.status.str,4)
  assert.equal(b.status.dex,8)
  assert.ok(b.exhaust.includes(power))
  b.status.echo=1
  withCard(s,copy('strike'))
  assert.equal(e.hp,600-4*(10+4))
  assert.ok(!b.status.echo)
  const surge=copy('sprint')
  withCard(s,surge)
  assert.equal(b.energy,12-1+2)
  assert.equal(b.hand.length,10)
  assert.ok(b.exhaust.includes(surge))
  b.hand=[card('strike',true,205)]
  withCard(s,copy('retinue'))
  const copies=b.hand.filter(c=>c.temp)
  assert.equal(copies.length,4)
  assert.ok(copies.every(c=>c.gold&&!c.triplet))
  assert.equal(new Set(copies.map(c=>c.uid)).size,4)
  const hp=e.hp
  act(s,{type:'play',index:b.hand.indexOf(copies[0]),target:0})
  assert.equal(hp-e.hp,10+4)
  assert.equal(b.triplets.strike,undefined)
  act(s,{type:'end'})
  assert.equal(b.status.str,4)
})

test('Остановка Хрономанта не удешевляет атаки и истекает в конце хода',()=>{
  const s=battle('chrono'),b=s.battle
  for(let i=0;i<3;i++)withCard(s,card('guard',false,300+i))
  assert.equal(cardInfo('guard',s).cost,0)
  assert.equal(cardInfo('strike',s).cost,1)
  act(s,{type:'end'})
  assert.ok(!b.status.nextFree)
  assert.equal(cardInfo('guard',s).cost,1)
})


test('Осколки лавки и привала имеют цену и доступны только один раз',()=>{
  const s=run()
  assert.deepEqual(s.shards,[])
  assert.equal(s.trueEnding,false)
  assert.throws(()=>act(s,{type:'shard'}))
  assert.throws(()=>act(s,{type:'node',id:available(s)[0].id,empowered:true}))
  assert.equal(s.totalFloor,0)
  node(s)
  while(s.phase==='battle')act(s,decide(s))
  act(s,{type:'leave'})
  node(s,'shop')
  s.gold=59
  assert.ok(!canShard(s))
  assert.throws(()=>act(s,{type:'shard'}))
  s.gold=200
  assert.ok(canShard(s))
  act(s,{type:'shard'})
  assert.equal(s.gold,140)
  assert.equal(s.phase,'shop')
  assert.throws(()=>act(s,{type:'shard'}))
  assert.equal(s.gold,140)
  act(s,{type:'leave'})
  node(s,'rest')
  const deck=structuredClone(s.deck)
  s.hp=10
  assert.ok(canShard(s))
  act(s,{type:'shard'})
  assert.equal(s.phase,'map')
  assert.deepEqual(s.shards,['shop','rest'])
  assert.deepEqual(s.deck,deck)
  assert.equal(s.hp,10)
  assert.throws(()=>act(s,{type:'forge',index:0}))
})

test('Усиление доступно только до победы над усиленной элитой. При поражении осколка нет',()=>{
  const s=run(),elite=s.map.find(v=>v.type==='elite')
  const prev=s.map.find(v=>v.next.includes(elite.id))
  s.path=[prev.id];s.floor=prev.y;s.totalFloor=prev.y
  const normal=structuredClone(s),old=structuredClone(s)
  delete old.shards
  act(normal,{type:'node',id:elite.id})
  act(s,{type:'node',id:elite.id,empowered:true})
  const e=s.battle.enemies[0],n=normal.battle.enemies[0]
  assert.equal(e.id,n.id)
  assert.ok(e.hp>n.hp&&e.scale>n.scale)
  assert.equal(s.history.at(-1).empowered,true)
  assert.equal(s.battle.empowered,true)
  assert.equal(s.shards.length,0)
  const lost=structuredClone(s)
  lost.hp=1
  for(let turn=0;turn<8&&lost.phase==='battle';turn++)act(lost,{type:'end'})
  assert.equal(lost.phase,'result')
  assert.equal(lost.shards.length,0)
  act(old,{type:'node',id:elite.id,empowered:true})
  for(const x of [normal,s,old]){
    x.battle.enemies[0].hp=1
    x.potions=['fire']
    act(x,{type:'potion',index:0,target:0})
    assert.equal(x.stats.elites,1)
  }
  assert.equal(s.reward.relic,null)
  assert.equal(s.reward.shard,'elite')
  assert.equal(s.relics.length,1)
  assert.deepEqual(s.shards,['elite'])
  assert.deepEqual(old.shards,['elite'])
  assert.ok(normal.reward.relic)
  assert.equal(normal.relics.length,2)
  assert.equal(normal.shards.length,0)
  act(s,{type:'leave'})
  assert.equal(canShard(s,'elite'),false)
})

test('Обычная победа, переход в четвёртый акт, поражение и очки',()=>{
  for(const shards of [[],['elite','shop'],['rest','elite','shop']]){
    const s=run()
    s.shards=shards;s.act=3;s.floor=14;s.totalFloor=44;s.stats.bosses=2
    makeMap(s)
    s.path=[s.map.find(n=>n.y===14).id]
    node(s,'boss')
    const e=s.battle.enemies[0]
    e.hp=1;e.phase=2;e.status={}
    s.potions=['fire']
    act(s,{type:'potion',index:0,target:0})
    assert.equal(s.trueEnding,false)
    assert.equal(s.stats.bosses,3)
    if(shards.length!==3){
      assert.ok(s.won)
      assert.equal(s.phase,'result')
      assert.equal(s.totalFloor,45)
      continue
    }
    assert.equal(s.phase,'map')
    assert.equal(s.floor,0)
    assert.equal(s.act,4)
    assert.equal(s.totalFloor,45)
    assert.deepEqual(s.path,[])
    assert.equal(available(s).length,1)
    assert.equal(available(s)[0].id,'a4f1x2')
    const before=score(s),lost=structuredClone(s)
    act(lost,{type:'surrender'})
    assert.ok(!lost.won&&!lost.trueEnding)
    assert.equal(lost.stats.bosses,3)
    node(s,'boss')
    assert.equal(s.totalFloor,46)
    assert.equal(s.floor,1)
    const dead=structuredClone(s)
    for(let i=0;i<20&&dead.phase==='battle';i++)act(dead,{type:'end'})
    assert.equal(dead.phase,'result')
    assert.ok(!dead.won&&!dead.trueEnding)
    assert.equal(dead.stats.bosses,3)
    const archon=s.battle.enemies[0]
    assert.equal(archon.id,'archon')
    archon.phase=2;archon.hp=1
    withCard(s,card('strike'))
    assert.ok(s.won&&s.trueEnding)
    assert.equal(score(s)-before,50+20+200+30+1000)
  }
})

test('Слои Архонта, молния, смена фазы и помеха воспроизводятся после перезапуска',()=>{
  const s=run('chrono')
  s.shards=['rest','shop','elite'];s.act=4;s.totalFloor=45
  makeMap(s)
  node(s,'boss')
  const e=s.battle.enemies[0]
  const layer=Math.ceil(e.maxHp*.016)
  for(let i=0;i<4;i++)withCard(s,card('guard',false,120+i))
  assert.equal(e.block,layer)
  const hp=e.hp
  s.potions=['thunder']
  act(s,{type:'potion',index:0})
  assert.equal(e.block,0)
  assert.equal(hp-e.hp,16)
  e.hp=Math.floor(e.maxHp/2)+1
  withCard(s,card('strike'))
  assert.equal(e.phase,2)
  assert.equal(e.status.shield,1)
  assert.equal(e.status.ritual,2)
  const saved=JSON.parse(JSON.stringify(s))
  for(const x of [s,saved]){
    for(let i=0;i<3&&!x.battle.interference;i++)withCard(x,card('guard',false,130+i))
    assert.equal(x.battle.enemies[0].block,layer)
    assert.ok(['blank','scam','frostbite'].includes(x.battle.discard.at(-1).id))
  }
  assert.deepEqual(saved,s)
})

test('Все восемь героев добираются до истинной победы без правок забега',()=>{
  assert.deepEqual(Object.keys(secretSeeds).sort(),Object.keys(HEROES).sort())
  for(const [hero,id] of Object.entries(secretSeeds)){
    const seed=createHash('sha256').update('tavern-test-'+id).digest('hex')
    const s=run(hero,{seed})
    let moves=0
    while(s.phase!=='result'){
      assert.ok(++moves<=5500)
      act(s,decideSecret(s))
      if(s.act===4)finite(s)
    }
    assert.ok(s.trueEnding&&s.won,hero)
    assert.equal(s.totalFloor,46)
    assert.equal(s.stats.bosses,4)
    assert.equal(s.history.length,46)
    assert.equal(s.history.filter(n=>n.empowered).length,1)
    assert.deepEqual(new Set(s.shards),new Set(['elite','rest','shop']))
  }
})

test('Предел урона делится между ударами и совпадает с намерением. Старый бой не меняется',()=>{
  const s=battle('chrono'),e=s.battle.enemies[0],before=s.hp
  Object.assign(e,{id:'engineer',step:1,scale:20,status:{}})
  const legacy=structuredClone(s)
  delete legacy.battle.enemies[0].attackLimit
  assert.equal(intent(legacy,legacy.battle.enemies[0]).damage,100)
  const plan=intent(s,e)
  assert.equal(plan.damage,13)
  assert.equal(plan.hits,3)
  act(s,{type:'end'})
  assert.equal(s.hp,before-39)
})
