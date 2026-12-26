import test from 'node:test'
import assert from 'node:assert/strict'
import {arsenal,equipment,brews,builds} from '../docs/js/arsenal.mjs'
import {createRun,act,available,cardInfo,CARDS,RELICS,HEROES,POTIONS,potionOptions,potionPool} from '../docs/js/engine.mjs'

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
  assert.equal(Object.keys(builds).length,15)
  assert(Object.keys(CARDS).length>=130)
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
  assert.match(next.desc,/\+10 блока/)
  assert.match(next.desc,/Всем 15 урона/)
  const hp=foe(s).hp
  cast(s,'rampart')
  assert.equal(foe(s).hp,hp-15)
  assert.equal(b.block,18)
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
  assert.equal(foe(s).hp,hp-18)
  assert.equal(b.energy,4)
  assert.equal(b.hand.length,6)
  cast(s,'bubble')
  const energy=b.energy
  cast(s,'flare')
  assert.equal(foe(s).hp,hp-18-8-10-12)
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
    assert(cardInfo('dagger',s).desc.includes('Разряд '+k+' всем'))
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
  assert.equal(a.block,15)
  assert.equal(a.energy,energy+3)
  assert.equal(a.hand.filter(c=>c.temp&&CARDS[c.id].rarity==='rare'&&CARDS[c.id].type==='skill').length,3)
})

test('Отложенные заклинания срабатывают отдельными импульсами только раз. Лучшая карта получает временную скидку',()=>{
  const s=setup('chrono')
  const b=s.battle
  cast(s,'omen',true);cast(s,'pendulum')
  const fx=end(s)
  assert.equal(fx.filter(e=>e.type==='lightning'&&e.value===6).length,3)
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
  assert.equal(b.enemies[1].status.poison,11)
  const hp=b.enemies[1].hp
  end(s)
  assert.equal(b.enemies[1].hp,hp-11)
  assert.equal(b.enemies[1].status.poison,11)
})

test('Огранка растёт с +1/+1 до +4/+4. Реактор тратит здоровье сквозь щиты, Цветение лечит',()=>{
  const s=setup('alchemist')
  const b=s.battle
  cast(s,'cut')
  assert.equal(cardInfo('gem',s).desc,'Сила 2. Ловкость 2. +4 блока. Сжигание.')
  cast(s,'crystal')
  assert.equal(cardInfo('gem',s).desc,'Сила 4. Ловкость 4. +4 блока. Сжигание.')
  cast(s,'prism');cast(s,'gem')
  assert.equal(b.status.str,4)
  assert.equal(b.status.dex,4)
  assert.match(cardInfo('gem',s).desc,/Сила 5/)
  b.status.shield=1
  cast(s,'briarSong')
  const hp=s.hp
  cast(s,'redline')
  assert.equal(s.hp,hp-4)
  assert.equal(b.status.shield,1)
  const target=foe(s).hp
  end(s)
  assert.equal(s.hp,hp-3)
  assert.equal(foe(s).hp,target-3)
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
  assert(Object.keys(RELICS).length>=75)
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
    observe(cast(s,'strike',true))
    observe(cast(s,'bubble'))
    observe(cast(s,'flare'))
    observe(cast(s,'lodestone'))
    observe(cast(s,'redline'))
    observe(drink(s,'mana'))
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
