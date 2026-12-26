import test from 'node:test'
import assert from 'node:assert/strict'
import {act,canChoose,classLoot,createRun,HEROES,RELICS} from '../docs/js/engine.mjs'

const run=(mode,hero='keeper')=>createRun({mode,hero,seed:'relic-history'})
const reload=s=>JSON.parse(JSON.stringify(s))
const unique=ids=>assert.equal(new Set(ids).size,ids.length,ids.join(', '))
const rows=s=>s.shop.items.filter(i=>i.type==='relic')

// Намеренно возвращаемся в тот же узел. Генератор этажа один и тот же,
// поэтому отличия витрин зависят именно от истории вещей.
function enter(s,type){
  const node=s.map.find(v=>v.type===type)
  s.path=[s.map.find(n=>n.next.includes(node.id)).id]
  s.floor=s.totalFloor=node.y-1
  act(s,{type:'node',id:node.id})
}
function shop(s,count=2){
  enter(s,'shop')
  const offers=rows(s),ids=offers.map(i=>i.id)
  assert.equal(offers.length,count)
  unique(ids)
  assert.ok(offers.every(item=>!item.sold&&classLoot(s).includes(item.id)))
  assert.ok(ids.every(id=>!s.obtainedRelics?.includes(id)&&!s.relics.includes(id)))
  return ids
}
function kill(s){
  assert.equal(s.battle.enemies.length,1)
  Object.assign(s.battle.enemies[0],{hp:1,phase:2,status:{},block:0})
  s.potions=['fire']
  act(s,{type:'potion',index:0,target:0})
}
function event(s,id){
  s.phase='event'
  s.event={id,outcome:null}
}
function choose(s,id,index=0){
  event(s,id)
  assert.ok(canChoose(s,index),id)
  act(s,{type:'choose',index})
  if(s.phase==='battle')kill(s)
  assert.equal(s.phase,'event')
  return s.event.loot.filter(r=>r.type==='relic'&&r.change==='added').map(r=>r.id)
}
// Все остальные уже выпадали, но сейчас отсутствуют в инвентаре.
function leaveOnly(s,free){
  s.obtainedRelics=[...new Set([...s.obtainedRelics,...classLoot(s).filter(id=>!free.includes(id))])]
}

for(const mode of ['normal','daily']){
  test(mode+' · Старт, покупки и неповторяющиеся витрины после сохранения у всех героев',()=>{
    for(const hero of Object.keys(HEROES)){
      const s=run(mode,hero)
      assert.deepEqual(s.obtainedRelics,[HEROES[hero].relic])
      assert.deepEqual(s.seenShopRelics,[])
      const shown=shop(s)
      assert.deepEqual(new Set(s.seenShopRelics),new Set(shown))
      s.gold=500
      act(s,{type:'buy',index:s.shop.items.indexOf(rows(s)[0])})
      assert.ok(s.relics.includes(shown[0])&&s.obtainedRelics.includes(shown[0]))
      assert.ok(!s.obtainedRelics.includes(shown[1]))
      act(s,{type:'leave'})
      for(let n=0;n<3;n++){
        const saved=reload(s),offers=shop(s)
        assert.deepEqual(shop(saved),offers)
        assert.deepEqual(saved.shop,s.shop)
        shown.push(...offers)
        unique(shown)
        act(s,{type:'leave'})
      }
      unique(s.obtainedRelics)
      unique(s.seenShopRelics)
    }
  })

  test(mode+' · Сохранение внутри старой Лавки. Нельзя повторно заплатить за уже полученный товар',()=>{
    const s=run(mode),shown=shop(s)
    delete s.seenShopRelics
    delete s.obtainedRelics
    s.gold=500
    s.relics.push(shown[0])
    const before=structuredClone(s)
    assert.throws(()=>act(s,{type:'buy',index:s.shop.items.indexOf(rows(s)[0])}))
    assert.deepEqual(s,before)
    act(s,{type:'leave'})
    assert.ok(shop(reload(s)).every(id=>!shown.includes(id)))
  })

  test(mode+' · В конце круга сначала показывается последний новый товар, затем возвращаются пропущенные',()=>{
    const s=run(mode)
    const shown=shop(s)
    act(s,{type:'leave'})
    const next=shop(reload(s))[0]
    leaveOnly(s,[...shown,next])
    const offers=shop(s)
    assert.ok(offers.includes(next)&&offers.some(id=>shown.includes(id)))
    act(s,{type:'leave'})
    leaveOnly(s,[next])
    assert.deepEqual(shop(s,1),[next])
    const other=s.shop.items.filter(i=>i.type!=='relic')
    act(s,{type:'leave'})
    leaveOnly(s,[])
    shop(s,0)
    assert.deepEqual(s.shop.items,other)
  })

  test(mode+' · Показанные товары доступны в событиях. Полученные не возвращаются даже после потери',()=>{
    const s=run(mode),shown=shop(s)
    act(s,{type:'leave'})
    leaveOnly(s,shown)
    assert.deepEqual(new Set(choose(s,'cellarBells')),new Set(shown))
    for(const id of shown){
      assert.ok(s.relics.includes(id)&&s.obtainedRelics.includes(id))
      s.relics.splice(s.relics.indexOf(id),1)
    }
    for(const [id,index] of [['cellarBells',0],['blackMarket',1],['spareHeart',0],['chalk',0]]){
      event(s,id)
      assert.equal(canChoose(s,index),false,id)
    }
    unique(s.obtainedRelics)
  })

  test(mode+' · Сохранение без истории. Кость исчезает после спасения, стартовая реликвия после обмена',()=>{
    const s=run(mode),starter=s.relics[0]
    s.relics.push('bone')
    delete s.obtainedRelics
    delete s.seenShopRelics
    s.hp=1
    choose(s,'coins')
    assert.ok(s.hp>0&&!s.relics.includes('bone'))
    const [gift]=choose(s,'exchange')
    assert.equal(RELICS[gift].tier,'boss')
    assert.deepEqual(s.relics,[gift])
    assert.deepEqual(new Set(s.obtainedRelics),new Set([starter,'bone',gift]))
    act(s,{type:'continue'})
    leaveOnly(s,['bone'])
    shop(reload(s),0)
  })

  test(mode+' · Трофеи элиты и босса, обычная и классовая награды, испытание и оба аксессуара',()=>{
    const s=run(mode)
    const acquired=[...s.relics]
    const [personal]=choose(s,'spareHeart')
    assert.equal(RELICS[personal].set,s.hero)
    acquired.push(personal)
    for(const [eventId,index] of [['blackMarket',1],['chalk',0]]){
      const ids=choose(s,eventId,index)
      assert.equal(ids.length,1)
      acquired.push(...ids)
    }
    act(s,{type:'continue'})
    for(const type of ['elite','boss']){
      enter(s,type)
      kill(s)
      assert.ok(s.reward.relic)
      acquired.push(s.reward.relic)
      act(s,{type:'leave'})
    }
    for(const actNumber of [1,2]){
      Object.assign(s,{phase:'rest',floor:7,act:actNumber})
      act(s,{type:'rest'})
      const options=s.accessory.options
      assert.ok(options.every(id=>!s.obtainedRelics.includes(id)))
      act(s,{type:'accessory',index:1})
      acquired.push(options[1])
    }
    unique(acquired)
    unique(s.obtainedRelics)
    assert.deepEqual(new Set(s.relics),new Set(acquired))
    assert.deepEqual(new Set(s.obtainedRelics),new Set(acquired))
  })

  test(mode+' · Уже полученный трофей заменяется, при полностью исчерпанном пуле бой всё равно завершается',()=>{
    for(const type of ['elite','boss']){
      const s=run(mode)
      enter(s,type)
      const before=reload(s)
      kill(s)
      const old=s.reward.relic
      assert.ok(old)
      before.obtainedRelics.push(old)
      const empty=reload(before)
      kill(before)
      assert.ok(before.reward.relic&&before.reward.relic!==old)
      leaveOnly(empty,[])
      kill(empty)
      assert.ok(!empty.reward.relic)
      assert.ok(empty.reward.cards.length>=3&&empty.reward.gold>0)
    }
  })
}

test('День · После полного круга доступны даже оставшиеся суточные трофеи. Соседние витрины не пересекаются',()=>{
  const s=run('daily'),all=classLoot(s)
  let previous=[]
  const seen=new Set()
  for(let i=0;i<all.length;i++){
    const offers=shop(s)
    assert.ok(offers.every(id=>!previous.includes(id)))
    const absent=offers.filter(id=>!seen.has(id))
    assert.equal(absent.length,Math.min(2,all.length-seen.size))
    offers.forEach(id=>seen.add(id))
    previous=offers
    act(s,{type:'leave'})
  }
  assert.deepEqual(seen,new Set(all))
  unique(s.seenShopRelics)
})
