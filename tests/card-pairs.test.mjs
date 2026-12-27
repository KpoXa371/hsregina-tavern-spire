import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,cardInfo,CARDS,playCost} from '../docs/js/engine.mjs'
import {cardTerms,terms} from '../docs/js/glossary.mjs'
import {handState} from '../docs/js/hand.mjs'
import {cardBranches} from '../docs/js/synergy.mjs'

const foe=()=>({id:'rat',status:{str:3,shield:2},hp:200,maxHp:200,block:12,phase:1,step:0,scale:1})
function start(hero,id,gold=false,mode='normal'){
  const s=createRun({hero,mode,seed:'pairs',runId:'duos',date:'2026-12-27'})
  act(s,{type:'node',id:available(s)[0].id})
  const b=s.battle
  Object.assign(b,{hand:[{id,gold,uid:b.nextUid++}],draw:[],discard:[],status:{},drones:[],block:0,enemies:[foe(),foe()]})
  return s
}
const play=s=>act(s,{type:'play',index:0,target:1})
const deal=(b,...ids)=>b.draw=ids.map(id=>({id,uid:b.nextUid++}))
const brief=v=>v.briefParts.map(p=>p.text).join('')

test('Газуем! даёт энергию, а Розыгрыш выбирает платную карту уже после добора и только на этот ход',()=>{
  assert.equal(CARDS.sprint.rarity,'epic')
  assert.equal(CARDS.raffle.rarity,'rare')
  for(const gold of [false,true]){
    const sprint=start('keeper','sprint',gold),sb=sprint.battle,energy=sb.energy
    deal(sb,'guard','guard','guard')
    play(sprint)
    assert.equal(sb.energy,energy+(gold?2:1))
    assert.equal(sb.hand.length,gold?3:2)
    assert.equal(sb.exhaust[0].id,'sprint')

    const s=start('keeper','raffle',gold),b=s.battle
    deal(b,'guard','dagger','allin')
    assert.equal(cardInfo(b.hand[0],s).cost,0)
    play(s)
    assert.equal(b.energy,energy)
    assert.equal(b.hand.length,2)
    assert.equal(b.exhaust[0].id,'raffle')
    assert.equal(playCost(b.hand[0],s),gold?0:2)
    assert.equal(playCost(b.hand[1],s),0)
    assert.equal(b.draw.length,1)
    b.turn++
    assert.equal(playCost(b.hand[0],s),3)
  }
})

test('Розыгрыш не расходует случайное число без платных карт и учитывает уже действующие скидки',()=>{
  const s=start('keeper','raffle'),b=s.battle,random=b.random
  deal(b,'dagger','guard')
  b.status.nextFree=1
  play(s)
  assert.equal(b.random,random)
  assert.equal(b.status.nextFree,1)
  assert.deepEqual(b.hand.map(c=>playCost(c,s)),[0,0])

  const t=start('keeper','raffle'),a=t.battle
  a.discount=true
  deal(a,'haymaker','dagger')
  assert.equal(playCost(a.draw[0],t),1)
  play(t)
  assert.equal(playCost(a.hand.find(c=>c.id==='haymaker'),t),0)
  assert.equal(a.discount,true)
})

test('Розыгрыш выбирает ровно одного победителя и воспроизводится после загрузки в обоих режимах',()=>{
  for(const mode of ['normal','daily']){
    const s=start('keeper','raffle',false,mode),b=s.battle
    b.hand.push({id:'haymaker',uid:b.nextUid++})
    deal(b,'allin','strike')
    const copy=JSON.parse(JSON.stringify(s))
    play(s)
    play(copy)
    assert.deepEqual(b.hand,copy.battle.hand)
    assert.deepEqual(b.hand.map(c=>CARDS[c.id].cost-playCost(c,s)).sort(),[0,0,1])
  }
})

test('Записка даёт два заряда Парадокса сразу, а Калька срабатывает только при повторе атаки',()=>{
  for(const gold of [false,true]){
    const s=start('chrono','echoNote',gold),b=s.battle
    b.status.paradoxWall=3
    deal(b,'guard')
    const dart={id:'rewoundDart',uid:b.nextUid++}
    b.hand.push(dart)
    assert.equal(playCost(b.hand[0],s),gold?0:1)
    play(s)
    assert.equal(b.status.echo,1)
    assert.equal(b.status.paradox,2)
    assert.equal(b.hand.length,1)
    assert.equal(b.block,0)
    play(s)
    assert.equal(b.status.paradox,3)
    assert.equal(b.block,3)
  }
})

test('Фартук накладывает Коррозию вместе с Самоцветом, Железное перо снимает защиту и даёт Клич',()=>{
  for(const gold of [false,true])for(const id of ['acidApron','ironFeather']){
    const acid=id==='acidApron',s=start(acid?'alchemist':'dragon',id,gold),b=s.battle
    const grade=gold?2:1,n=CARDS[id].ops[acid?1:2][grade]
    assert.equal(handState(s,0,1).combo,true)
    assert.equal(cardInfo(b.hand[0],s).target,true)
    play(s)
    const [other,enemy]=b.enemies
    assert.deepEqual(other,foe())
    assert.equal(b.block,CARDS[id].ops[0][grade]+(acid?0:CARDS.ironFeather.ops[1][grade]))
    if(acid){
      assert.deepEqual(b.hand.map(c=>c.id),['gem'])
      assert.equal(enemy.status.corrosion,n)
      assert.equal(enemy.status.shield,1)
      assert.equal(enemy.block,12-4*n)
    }else{
      assert.equal(b.hand.length,0)
      assert.equal(b.cries,1)
      assert.equal(b.breathMeter,1)
      assert.equal(enemy.status.str,3-n)
      assert.equal(enemy.status.shield,undefined)
      assert.equal(enemy.block,0)
    }
  }
})

test('Медное облако выпускает Рой до запуска щитового дрона, при вытеснении сразу стреляет',()=>{
  for(const gold of [false,true])for(const full of [false,true]){
    const s=start('mech','copperCloud',gold),b=s.battle
    const grade=gold?2:1,n=CARDS.copperCloud.ops[1][grade]
    b.enemies.forEach(e=>{e.status={};e.block=0})
    if(full)b.drones=Array.from({length:5},()=>({type:'shield',power:3}))
    assert.equal(handState(s,0).combo,full)
    play(s)
    assert.equal(b.drones.length,full?5:1)
    assert.equal(b.drones.at(-1).type,'shield')
    assert.equal(b.block,CARDS.copperCloud.ops[0][grade]+(full?3+Math.min(4,n):0))
    assert.equal(b.status.microbots,n+Number(full))
    assert(b.enemies.every(e=>e.hp===200-(full?n:0)))
  }
})

test('Верная стража жертвует частью урона Шага вперёд ради Блока',()=>{
  for(const gold of [false,true])for(const id of ['lunge','warden']){
    const s=start('keeper',id,gold),b=s.battle,enemy=b.enemies[1]
    Object.assign(enemy,{block:0,status:{}})
    assert.equal(playCost(b.hand[0],s),1)
    play(s)
    const attack=id==='lunge'
    assert.equal(200-enemy.hp,attack?(gold?8:5):(gold?7:4))
    assert.equal(b.block,attack?(gold?6:4):(gold?12:7))
  }
})

test('Читать чат даёт карты сразу, Изоляция усиливает защиту и готовит следующий ход',()=>{
  assert(cardBranches('cloak','chrono').includes('loop'))
  for(const gold of [false,true])for(const id of ['cloak','read']){
    const s=start('chrono',id,gold),b=s.battle,n=gold?2:1,delay=id==='cloak'
    deal(b,...Array(10).fill('dagger'))
    play(s)
    assert.equal(b.block,delay?(gold?11:7):(gold?8:5))
    assert.equal(b.hand.length,delay?0:n)
    assert.equal(b.status.delayedDraw||0,delay?n:0)
    act(s,{type:'end'})
    assert.equal(b.hand.length,delay?5+n:5)
    assert.equal(b.status.delayedDraw,undefined)
  }
  const s=start('chrono','cloak',true),b=s.battle
  b.hand.push({id:'dueNow',uid:b.nextUid++})
  deal(b,'guard','strike')
  play(s)
  assert.equal(handState(s,0).combo,true)
  play(s)
  assert.equal(b.status.delayedDraw,undefined)
  assert.equal(b.hand.length,2)
})

test('В руке и в Словаре видны все новые свойства и реальные числа обычных карт и ★',()=>{
  for(const [id,keys,words] of [
    ['sprint',['energy','draw','exhaust'],/энерг|⚡/i],
    ['raffle',['draw','prizeCut','energy','exhaust'],/Случайн/],
    ['cloak',['block','draw','delayedDraw'],/следующий ход/],
    ['echoNote',['echo','paradox'],/Парадокс \+2/],
    ['acidApron',['block','corrosion','shield','gem'],/Коррозия \d+\. Самоцвет/],
    ['copperCloud',['block','botGuard','microbots'],/Рой \+/],
    ['ironFeather',['block','battlecry','rendWing','shield','str'],/−щит, −Блок, −\d+ Силы/]
  ])for(const gold of [false,true]){
    const hero=CARDS[id].hero==='all'?'keeper':CARDS[id].hero
    const s=start(hero,id,gold),c=s.battle.hand[0]
    s.battle.status.dex=2
    const before=structuredClone(s),v=cardInfo(c,s),tags=cardTerms(c,hero)
    assert.deepEqual(s,before)
    for(const k of keys)assert(tags.includes(k)&&terms[k]?.example,id+' '+k)
    assert.match(brief(v),words)
    if(keys.includes('block')){
      assert(v.briefParts.some(p=>p.change>0))
      assert(brief(v).includes(String(v.ops[0][gold?2:1]+2)))
    }
    if(id==='acidApron')assert(brief(v).includes('Коррозия '+v.ops[1][gold?2:1]))
    if(id==='copperCloud')assert(brief(v).includes('Рой +'+v.ops[1][gold?2:1]))
  }
})
