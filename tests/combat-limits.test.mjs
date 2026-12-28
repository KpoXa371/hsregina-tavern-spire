import test from 'node:test'
import assert from 'node:assert/strict'
import {act,cardInfo} from '../docs/js/engine.mjs'
import {battle,stressBuilds} from './stress-builds.mjs'
import {restoreLimits} from '../docs/js/combat-limits.mjs'
import {terms} from '../docs/js/glossary.mjs'

const card=(b,id,gold=false)=>({id,gold,uid:b.nextUid++})
function play(s,id,gold=false,spirit=0){
  s.battle.hand.unshift(card(s.battle,id,gold))
  return act(s,{type:'play',index:0,target:0,spirit})
}

for(const gold of [false,true]){
  const mark=gold?' ★':''
  test('Кристаллизация'+mark+' усиливает камни линейно при повторе и даёт готовые Самоцветы ★',()=>{
    const s=battle('alchemist'),b=s.battle,p=b.status
    const n=gold?4:3
    p.enrich=12
    p.duplicate=1
    assert.match(cardInfo({id:'crystal',gold}).desc,new RegExp('Огранку на '+n))
    play(s,'crystal',gold)
    assert.equal(p.enrich,12+2*n)
    assert.equal(b.hand.filter(c=>c.id==='gem'&&c.gold).length,gold?4:2)
    assert.equal(b.exhaust.filter(c=>c.id==='crystal').length,1)
    const snapshot=structuredClone(s)
    const preview=cardInfo({id:'gem',gold:true},s)
    assert.deepEqual(s,snapshot)
    const boost=2+p.enrich
    assert(preview.parts.some(v=>v.change>0&&v.text===String(p.enrich)))
    play(s,'gem',true)
    assert.deepEqual([p.str,p.dex??0,b.block],[boost,0,7+p.enrich])
    assert.doesNotMatch(terms.enrich.desc,/предел/i)
  })

  test('Багровая призма'+mark+' реагирует на первый Самоцвет раз за ход, в том числе из Алого залпа',()=>{
    const s=battle('alchemist'),b=s.battle,p=b.status,n=gold?2:1
    play(s,'prism',gold)
    play(s,'gem')
    assert.deepEqual([p.str,p.dex??0,p.enrich,b.block],[1,0,n,5])
    play(s,'gem')
    assert.deepEqual([p.str,p.dex??0,p.enrich,b.block],[2+n,0,n,10+n])
    act(s,{type:'end'})
    b.hand=[card(b,'gem'),card(b,'gem')]
    play(s,'rubySalvo')
    assert.equal(p.enrich,2*n)
    assert.deepEqual([p.str,p.dex??0,b.block],[4+3*n,0,10+3*n])
    assert.match(terms.prism.desc,/первый Самоцвет/)
  })

  test('Пульс рубина'+mark+' даёт карту за первые '+(gold?3:2)+' камня и энергию только за второй, в том числе при Алом залпе',()=>{
    const s=battle('alchemist'),b=s.battle,limit=gold?3:2
    play(s,'gemPulse',gold)
    const first=b.energy
    play(s,'gem')
    assert.equal(b.energy,first)
    const cost=cardInfo('rubySalvo',s).cost
    const draw=b.draw.length
    b.hand.push(...Array.from({length:4},()=>card(b,'gem')))
    play(s,'rubySalvo')
    assert.equal(b.gems,6)
    assert.equal(b.pulses,limit)
    assert.equal(b.energy,first-cost+1)
    assert.equal(b.draw.length,draw-limit+1)
    play(s,'gem')
    assert.equal(b.gems,7)
    assert.equal(b.draw.length,draw-limit+1)
    act(s,{type:'end'})
    assert.equal(b.pulses,0)
    const next=b.energy
    play(s,'gem')
    play(s,'gem')
    assert.equal(b.pulses,2)
    assert.equal(b.energy,next+1)
    assert.match(cardInfo({id:'gemPulse',gold}).desc,new RegExp('первые '+limit+' Самоцвета'))
  })
}

test('Призма и Пульс помнят порядковый номер камня при поздней и повторной активации',()=>{
  const s=battle('alchemist'),b=s.battle
  play(s,'gem')
  play(s,'prism')
  play(s,'gemPulse',true)
  play(s,'gemPulse')
  const first=b.energy,draw=b.draw.length
  for(let i=0;i<5;i++)play(s,'gem')
  assert.equal(b.status.enrich??0,0)
  assert.equal(b.status.gemPulse,3)
  assert.equal(b.draw.length,draw-2)
  assert.equal(b.energy,first+1)
})

test('Дроны · Перегрев, Магнетизм и повторное слияние работают выше старых границ',()=>{
  const s=battle('mech'),b=s.battle
  b.status.overheat=30
  b.drones=[]
  play(s,'gunboat',true)
  assert.deepEqual(b.drones.map(d=>d.power),[33,33,33])
  assert.match(cardInfo('moduleFusion',s).desc,/мощностью 66/)
  play(s,'moduleFusion')
  play(s,'moduleFusion')
  b.drones.push({type:'energy',power:2},{type:'shield',power:15})
  play(s,'lodestone',true)
  assert.equal(b.drones[0].mega,true)
  assert.deepEqual(b.drones.map(d=>d.power),[101,3,17])
  b.drones[0].power=998
  play(s,'lodestone',true)
  assert.equal(b.drones[0].power,999)
})

test('Старое сохранение не теряет уже набранные характеристики при восстановлении боя',()=>{
  const b={block:1450,energy:12,status:{str:330,dex:310,enrich:78,microbots:26},growth:86,
    enemies:[{status:{poison:1234,burn:108,corrosion:47}}],
    drones:[{type:'attack',mega:true,power:120},{type:'shield',power:56}],
    pack:[{kind:'frog',hp:327,jumps:21,bonus:78}],pulses:2}
  const before=structuredClone(b)
  restoreLimits(undefined)
  restoreLimits(b)
  assert.deepEqual(b,before)
  b.energy=45;b.pulses=12;b.growth=1500;b.block=20000
  b.drones.push({type:'energy',power:15})
  b.enemies[0].status.poison=12000
  restoreLimits(b)
  assert.deepEqual([b.energy,b.pulses,b.growth,b.block,b.drones.at(-1).power,b.enemies[0].status.poison],
    [15,3,999,9999,3,9999])
  const snapshot=structuredClone(b)
  restoreLimits(b)
  assert.deepEqual(b,snapshot)
})

test('Уже накопленная Ловкость сохраняется и усиливает Блок камня. Потраченную энергию снова можно получить',()=>{
  const s=battle('alchemist'),b=s.battle
  b.block=149
  Object.assign(b.status,{enrich:11,str:79,dex:75})
  const preview=cardInfo({id:'gem',gold:true},s)
  assert.match(preview.desc,/\+2 Силы до конца боя\. \+11 Силы до конца хода\. \+93 Блока/)
  assert.match(preview.briefParts.map(p=>p.text).join(''),/\+2 Силы\. \+11 на ход\. \+93 Блока/)
  play(s,'gem',true)
  assert.deepEqual([b.block,b.status.str,b.status.dex],[242,92,75])
  b.energy=14
  s.potions=['mana','mana']
  act(s,{type:'potion',index:0})
  assert.equal(b.energy,15)
  play(s,'guard')
  assert.equal(b.energy,14)
  act(s,{type:'potion',index:0})
  assert.equal(b.energy,15)
  b.block=9998
  play(s,'guard')
  assert.equal(b.block,9999)
})

test('Плавка даёт энергию за порождение Уловителя искр, но замкнуть цикл им нельзя',()=>{
  const s=battle('chrono'),b=s.battle
  b.status.wisp=1
  b.status.flux=1
  b.energy=6
  play(s,'delay')
  assert.equal(b.hand.length,1)
  const first=b.hand[0],energy=b.energy
  assert(first.temp&&first.fromWisp)
  play(s,'fuelBolt')
  assert(b.exhaust.includes(first))
  assert.equal(b.energy,Math.min(15,energy+3))
  assert.equal(b.hand.length,1,'Только новая «Растопка» дала навык')
  assert(b.hand[0].fromWisp)
})

test('Новый этаж · добор сохраняется, а на шестом уровне циклическая перетасовка прекращается',()=>{
  const s=battle('keeper'),b=s.battle
  b.status.tavernLevel=3
  play(s,'tapUp')
  assert.equal(b.status.tavernLevel,5)
  assert.equal(b.discard.at(-1).id,'tapUp')
  assert.match(cardInfo('tapUp',s).desc,/Сжигание/)
  play(s,'tapUp')
  play(s,'tapUp')
  assert.equal(b.status.tavernLevel,6)
  assert.equal(b.exhaust.filter(c=>c.id==='tapUp').length,2)
  assert.equal(b.draw.length,12)
})

test('Яд · перенос и зелья могут превысить 150. Учитывается только прирост на конкретной цели',()=>{
  const s=battle('alchemist'),b=s.battle,first=b.enemies[0],second=structuredClone(first)
  b.enemies.push(second)
  first.status.poison=160
  second.status.poison=10
  assert.doesNotMatch(terms.poison.desc+cardInfo('catalyst').desc,/до 150|9999/)
  s.potions=['catalysis','poison']
  const potion=act(s,{type:'potion',index:0,target:0})
  assert.equal(potion.find(f=>f.type==='poison').value,80)
  assert.equal(first.status.poison,240)
  assert.equal(second.status.poison,10)
  first.hp=1
  b.status.carrier=5
  play(s,'dagger')
  assert.equal(second.status.poison,255)
  second.status.poison=9998
  const fx=act(s,{type:'potion',index:0,target:1})
  assert.equal(fx.find(f=>f.type==='poison').value,1)
  assert.equal(second.status.poison,9999)
})

test('Каждый новый микробот и заряд Коррозии усиливает колоду выше прежних порогов',()=>{
  const s=battle('mech'),b=s.battle
  b.status.microbots=16
  play(s,'sparkNest')
  assert(b.status.microbots>16)
  const acid=battle('alchemist'),enemy=acid.battle.enemies[0]
  enemy.status.corrosion=8
  play(acid,'acidTip')
  assert(enemy.status.corrosion>8)
})

test('Стая · усиленное Эхо развивает духов выше прежних ограничений прыжков, роста и ХП',()=>{
  const s=battle('pack'),b=s.battle
  play(s,'packLeader',true)
  play(s,'echoAltar',true)
  play(s,'echoAltar',true)
  play(s,'leapSpirit',true)
  play(s,'boneBear')
  play(s,'longLeap',true,1)
  for(let i=0;i<3;i++)play(s,'deathChoir',true)
  assert(b.growth>40&&b.growth<=999)
  assert(b.pack.some(d=>d.hp>80))
  assert(b.pack.some(d=>d.jumps>8))
  assert(b.pack.every(d=>d.hp<=999))
  play(s,'ghostWolf')
  assert.equal(b.pack.at(-1).bonus,b.growth)
})

test('Все 40 веток · три первых хода с концентрированными обычными и золотыми колодами',()=>{
  const report=stressBuilds()
  assert.equal(report.normal.battles,2800)
  assert.equal(report.extraEnergy.battles,80)
})
