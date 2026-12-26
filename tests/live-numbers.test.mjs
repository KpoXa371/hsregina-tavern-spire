import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,cardInfo,CARDS} from '../docs/js/engine.mjs'

const card=(id,gold=false)=>({id,gold,uid:700})
function game(hero='keeper',relics=[]){
  const s=createRun({seed:'numbers',hero})
  s.relics.push(...relics)
  act(s,{type:'node',id:available(s)[0].id})
  s.battle.energy=8
  Object.assign(s.battle.enemies[0],{hp:900,maxHp:900})
  return s
}
function cast(s,c,target=0){
  s.battle.hand[0]=c
  return act(s,{type:'play',index:0,target})
}
const colored=info=>info.parts.filter(p=>p.change).map(({text,change})=>[text,change])
function amounts(fx,type,target=0){
  return fx.filter(e=>e.type===type&&e.target===target).map(e=>e.value)
}

test('Вне боя остаются базовые формулы, скидки относятся к текущей версии карты',()=>{
  const s=game('keeper',['ratchet'])
  assert.match(cardInfo('bash').desc,/текущий Блок/)
  assert.match(cardInfo('supernova').desc,/за каждую единицу энергии/)
  for(const [c,baseCost,cost] of [[card('stew'),2,1],[card('stew',true),1,1],[card('allin'),3,2]]){
    const info=cardInfo(c,s)
    assert.equal(info.baseCost,baseCost)
    assert.equal(info.cost,cost)
    assert.equal(cardInfo(c).cost,baseCost)
  }
  s.battle.status.nextFree=1
  assert.equal(cardInfo('guard',s).cost,0)
  assert.equal(cardInfo('hammer',s).cost,1)
  assert.equal(cardInfo('guard',s).baseCost,1)
  assert.deepEqual(colored(cardInfo('guard',s)),[])
})

test('Урон и блок подсвечиваются независимо, округление и бонусы совпадают с движком',()=>{
  const s=game('keeper',['ring','needle'])
  const b=s.battle
  assert.deepEqual(colored(cardInfo('lunge',s)),[['6',1],['5',1]])
  b.status.weak=1
  const info=cardInfo('lunge',s)
  assert.deepEqual(colored(info),[['4',-1],['5',1]])
  const fx=cast(s,card('lunge'))
  assert.deepEqual(amounts(fx,'damage'),[4])
  assert.deepEqual(amounts(fx,'block','hero'),[5])
  delete b.status.weak
  cast(s,card('applause',true))
  assert.deepEqual(colored(cardInfo('lunge',s)),[['8',1],['9',1]])
  assert.deepEqual(colored(cardInfo(card('lunge',true),s)),[['11',1],['11',1]])
})

test('Прицел применяет Уязвимость и Яд только выбранной цели. Блок и щит меняют потерю ХП, не силу удара',()=>{
  const s=game()
  const b=s.battle,first=b.enemies[0]
  first.status={vuln:2,poison:5,shield:1}
  first.block=22
  assert.deepEqual(colored(cardInfo('strike',s)),[['9',1]])
  const second=structuredClone(first)
  second.status={poison:2}
  b.enemies.push(second)
  assert.deepEqual(colored(cardInfo('strike',s)),[])
  assert.deepEqual(colored(cardInfo('strike',s,0)),[['9',1]])
  assert.deepEqual(colored(cardInfo('strike',s,second)),[])
  assert.deepEqual(colored(cardInfo('sting',s)),[])
  assert.deepEqual(colored(cardInfo('sting',s,first)),[['16',1]])
  assert.deepEqual(colored(cardInfo('sting',s,1)),[['8',1]])
  assert.deepEqual(colored(cardInfo('slice',s)),[])
  assert.deepEqual(colored(cardInfo('slice',s,0)),[['10',1]])
  second.hp=0
  assert.deepEqual(colored(cardInfo('slice',s)),[['10',1]])
})

test('Мультиудар меняет каждое попадание. Молния игнорирует модификаторы обычной атаки',()=>{
  const s=game('chrono')
  const b=s.battle
  b.status={str:4,weak:2}
  b.enemies[0].status.vuln=1
  const info=cardInfo('jolt',s)
  assert.match(info.desc,/11 × 2 урона/)
  assert.match(info.desc,/Молния наносит всем 5 урона/)
  assert.deepEqual(colored(info),[['11',1]])
  const fx=cast(s,card('jolt'))
  assert.deepEqual(amounts(fx,'damage'),[11,11])
  assert.deepEqual(amounts(fx,'lightning'),[5])
})

test('Переменные атаки используют блок, золотые карты, энергию до оплаты, сыгранные карты, Шипы и Яд',()=>{
  for(const [id,value] of [['bash',20],['crown',20],['supernova',30],['lag',15],['pike',18],['sting',12]]){
    const s=game()
    const b=s.battle
    b.block=13;b.energy=4;b.plays=3;b.status={str:2,thorns:5}
    b.enemies[0].status.poison=4
    s.deck[0].gold=s.deck[1].gold=true
    const info=cardInfo(id,s)
    assert.deepEqual(colored(info),[[String(value),1]],id)
    assert.deepEqual(amounts(cast(s,card(id)),'damage'),[value],id)
  }
})

test('При повторах учитывается порядок получения Силы, Уязвимости и Слабости при доборе',()=>{
  const examples=[
    [card('haymaker'),[15,22]],
    [card('tongs'),[8,9]],
    [card('arc'),[5,3]],
    [{...card('tongs',true),temp:true,triplet:true},[12,14,16,18]]
  ]
  for(const [c,values] of examples){
    const s=game('chrono',['mirror'])
    const b=s.battle
    b.hand[0]=c
    b.draw.push(card('frostbite'))
    const before=structuredClone(s)
    const info=cardInfo(c,s)
    assert.deepEqual(s,before)
    assert(info.desc.includes(values.join(' → ')),info.desc)
    assert.deepEqual(amounts(cast(s,c),'damage'),values)
  }
})

test('Дополнительные эффекты дают отдельные числа один раз за розыгрыш',()=>{
  const s=game('alchemist',['needle','leaf','flute'])
  const b=s.battle
  b.status.acid=3
  b.skills=2
  const c=card('gem',true)
  const info=cardInfo(c,s)
  assert.deepEqual(colored(info),[['9',1],['5',1],['4',1],['3',1]])
  const fx=cast(s,c)
  assert.deepEqual(amounts(fx,'block','hero'),[5,4])
  assert.deepEqual(amounts(fx,'damage'),[9])
  assert.deepEqual(amounts(fx,'poison'),[3])
  assert.deepEqual(colored(cardInfo('lunge',s)),[['7',1],['7',1]])
  assert.deepEqual(colored(cardInfo(c,s)),[['4',1],['3',1]])
  const chrono=game('chrono',['fang'])
  chrono.battle.chain=2
  chrono.battle.status.venom=3
  assert.deepEqual(colored(cardInfo('strike',chrono)),[['5',1],['4',1]])
  const result=cast(chrono,card('strike'))
  assert.deepEqual(amounts(result,'poison'),[5])
  assert.deepEqual(amounts(result,'lightning'),[4])
})

test('Для всех карт и улучшений текст склеивается из частей и не меняет состояние, добор или журнал боя',()=>{
  const s=game()
  const b=s.battle
  b.enemies.push(structuredClone(b.enemies[0]))
  b.enemies[0].status={vuln:2,poison:5}
  b.status={str:1,dex:3,weak:1,echo:1}
  const actions=cast(s,card('guard')),journal=structuredClone(actions),before=structuredClone(s)
  for(const id of Object.keys(CARDS)){
    for(const c of [card(id),card(id,true),{...card(id,true),triplet:true,temp:true}]){
      for(const info of [cardInfo(c),cardInfo(c,s),cardInfo(c,s,0),cardInfo(c,s,b.enemies[1])]){
        assert.equal(info.desc,info.description)
        assert.equal(info.parts.map(p=>p.text).join(''),info.desc)
        assert.doesNotMatch(info.desc,/NaN|undefined|Infinity|<[^>]+>|\.\.|#/,id)
        assert.match(info.desc,/\S\.$/,id)
        if(info.briefParts){
          const brief=info.briefParts.map(p=>p.text).join('')
          assert.ok(brief.trim(),id)
          assert.doesNotMatch(brief,/NaN|undefined|Infinity|<[^>]+>|\.\.|#/,id)
        }
        for(const p of info.parts){
          assert([0,1,-1].includes(p.change))
          if(p.change)assert.match(p.text,/^\d+$/)
        }
      }
    }
  }
  assert.deepEqual(s,before)
  assert.deepEqual(actions,journal)
})

test('Обычная карта, ★ и Триплет дают чистый текст в руке своего героя даже на замороженном состоянии',()=>{
  function freeze(obj){
    if(!obj||typeof obj!=='object'||Object.isFrozen(obj))return obj
    Object.freeze(obj)
    Object.values(obj).forEach(freeze)
    return obj
  }
  const fights=new Map()
  assert.ok(Object.keys(CARDS).length>=257)
  for(const {id,hero} of Object.values(CARDS)){
    const owner=hero==='all'?'keeper':hero
    if(!fights.has(owner)){
      const s=game(owner),b=s.battle
      Object.assign(b.status,{str:3,dex:2,weak:1,thorns:3,delayedDraw:2,delayedGuard:1,storm:2,nextEnergy:2})
      Object.assign(b.enemies[0].status,{vuln:2,poison:5})
      if(owner==='pirate')b.doubloons=5
      fights.set(owner,freeze(s))
    }
    const s=fights.get(owner)
    for(const c of [card(id),card(id,true),{...card(id,true),triplet:true,temp:true}]){
      const state=freeze({...s,battle:{...s.battle,hand:[c,...s.battle.hand]}})
      const info=cardInfo(c,state,state.battle.enemies[0])
      assert.equal(info.parts.map(p=>p.text).join(''),info.desc,id)
      for(const parts of [info.parts,info.briefParts??info.parts]){
        for(const p of parts){
          assert.equal(typeof p.text,'string',id)
          assert.ok([-1,0,1].includes(p.change),id)
        }
        assert.doesNotMatch(parts.map(p=>p.text).join(''),/NaN|undefined|Infinity|\.\.|#/,id)
      }
      assert.deepEqual(cardInfo(c,state,0),info,id)
    }
  }
})

test('Описания объясняют срок, источник карт и порядок применения эффекта',()=>{
  const base=id=>cardInfo(id).desc
  const gold=id=>cardInfo(card(id,true)).desc
  for(const id of ['omen','pendulum','backbeat']){
    for(const text of [base(id),gold(id)]){
      assert.match(text,/В начале следующего хода/)
      assert.doesNotMatch(text,/через ход/i)
    }
  }
  assert.match(base('retinue'),/временную копию случайной карты из руки/)
  assert.match(gold('retinue'),/2 временные копии/)
  assert.match(gold('goldleaf'),/★ 2 карты в руке на этот бой/)
  assert.match(base('hour'),/враги пропускают следующий ход/)
  assert.match(gold('hour'),/следующие 2 хода/)
  assert.match(base('sift'),/до 3 проклятий и статусов в руке/)
  assert.match(gold('salvage'),/из сброса 2 самые редкие карты.*стоят 0/)
  assert.match(base('supernova'),/до оплаты карты/)
  assert.match(base('outbreak'),/сразу срабатывает 1 раз/)
  assert.match(gold('outbreak'),/сразу срабатывает 2 раза/)
  const s=game('mech')
  const compact=()=>cardInfo('reserveCell',s).briefParts.map(p=>p.text).join('')
  assert.equal(compact(),'+2 карты без щита')
  s.battle.status.nextEnergy=3
  assert.equal(compact(),'+5 карт и щит за Запас')
  assert.match(cardInfo('reserveCell',s).desc,/Божественный щит.*5 карт/)
})
