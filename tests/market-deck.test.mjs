import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,cardInfo,CARDS,HEROES,classLoot} from '../docs/js/engine.mjs'
import {deckView} from '../docs/js/deck-view.mjs'

const reload=s=>JSON.parse(JSON.stringify(s))
function shop(s,floor=2){
 const n=s.map.find(v=>v.y===floor)
 n.type='shop'
 s.path=[s.map.find(x=>x.next.includes(n.id)).id]
 act(s,{type:'node',id:n.id})
 return s.shop.items
}
const index=(s,type)=>s.shop.items.findIndex(g=>g.type===type)
const freeze=(s,index)=>act(s,{type:'freeze',index})
const leave=s=>act(s,{type:'leave'})
const buy=(s,index)=>act(s,{type:'buy',index})
const key=g=>g.type+':'+g.id
function setup(mode='normal',hero='keeper'){
 const s=createRun({mode,hero,seed:'held-'+hero,runId:'bar',ascension:9})
 shop(s)
 return s
}

test('Снежинка бесплатна, повторный тап снимает лёд, выбор переносится, покупка его сбрасывает',()=>{
 const s=setup()
 const saved=reload(s)
 freeze(s,0)
 assert.equal(s.frozenShopItem.id,s.shop.items[0].id)
 freeze(s,0)
 assert.deepEqual(reload(s),saved)
 const i=index(s,'potion')
 freeze(s,1);freeze(s,i)
 assert.equal(key(s.frozenShopItem),key(s.shop.items[i]))
 assert.equal(s.gold,saved.gold)
 assert.throws(()=>freeze(s,-1))
 assert.throws(()=>freeze(s,99))
 assert.throws(()=>freeze(s,undefined))
 buy(s,i)
 assert.equal(s.frozenShopItem,null)
 assert.throws(()=>freeze(s,i))
 freeze(s,0)
 assert.throws(()=>buy(s,4))
 assert.equal(s.frozenShopItem.id,s.shop.items[0].id)
 leave(s)
 assert.throws(()=>freeze(s,2))
})
for(const mode of ['normal','daily']){
 test(mode+' · отложенный товар переживает сохранение и меняет только одно место на следующей витрине',()=>{
  for(const hero in HEROES){
   const initial=setup(mode,hero)
   for(let i=0;i<initial.shop.items.length;i++){
    let s=reload(initial)
    const control=reload(s)
    const held=s.shop.items[i]
    freeze(s,i)
    leave(s);leave(control)
    s=reload(s)
    const original=shop(control,5),items=shop(s,5)
    assert.equal(items.length,10)
    assert.equal(new Set(items.map(key)).size,items.length)
    const reserved=items.find(g=>g.reserved)
    assert.equal(key(reserved),key(held))
    assert.equal(reserved.price,held.price)
    assert.equal(reserved.sold,false)
    assert.equal(s.frozenShopItem,null)
    assert.deepEqual(items.filter(x=>!x.reserved),original.filter((_,j)=>!items[j].reserved))
    assert.ok(['epic','legendary'].includes(CARDS[items[4].id].rarity))
    assert.deepEqual(new Set(s.seenShopRelics),new Set([...initial.seenShopRelics,...items.filter(g=>g.type==='relic').map(g=>g.id)]))
    const copy=reload(initial)
    freeze(copy,i);leave(copy)
    assert.deepEqual(shop(copy,5),items)
    freeze(s,items.indexOf(reserved));leave(s)
    assert.equal(key(shop(s,9).find(g=>g.reserved)),key(held))
   }
  }
 })
}
test('Совпавший товар не дублируется. Цена учитывает Монету, пошлину, скидку и Возвышение IX',()=>{
 const s=setup()
 delete s.frozenShopItem
 const card=s.shop.items[0]
 delete card.base
 freeze(s,0)
 const base=s.frozenShopItem.base
 leave(s)
 s.relics.push('coin')
 s.rules=['patron','toll']
 const again=shop(s)
 assert.equal(again.filter(x=>x.id===card.id).length,1)
 assert.equal(again[0].price,Math.floor(base*.75*.8*1.15)+15)
 assert.ok(again[0].reserved)
 s.gold=2000
 freeze(s,0);buy(s,0)
 assert.equal(s.frozenShopItem,null)
 assert.equal(s.deck.at(-1).id,card.id)
})
test('Если реликвия выпала и была израсходована до следующей Лавки, повторно она не продаётся',()=>{
 const s=setup('daily')
 freeze(s,index(s,'relic'))
 const {id}=s.frozenShopItem
 leave(s)
 s.obtainedRelics.push(id)
 const offers=shop(s,5)
 assert.equal(offers.filter(x=>x.type==='relic').length,2)
 assert.ok(!offers.some(x=>x.reserved||x.id===id))
 assert.equal(s.frozenShopItem,null)
})
test('Заморозка последней доступной реликвии сохраняет базовую цену',()=>{
 const s=setup(),i=index(s,'relic')
 freeze(s,i)
 const {id,base}=s.frozenShopItem
 leave(s)
 s.obtainedRelics.push(...classLoot(s).filter(k=>k!==id))
 const relics=shop(s,5).filter(x=>x.type==='relic')
 assert.deepEqual(relics.map(x=>[x.id,x.base,x.reserved]),[[id,base,true]])
})
test('Фильтры колоды учитывают обе помехи и при осмотре сохраняют исходные индексы',()=>{
 const deck=['toast','scam','strike','toast','fervor','blank','guard'].map((id,i)=>({id,gold:i===3}))
 const original=reload(deck)
 const view=deckView(deck)
 assert.deepEqual(view.counts,{all:7,attack:1,skill:3,power:1,junk:2})
 assert.deepEqual(view.rows.map(r=>r.i),[0,1,2,3,4,5,6])
 assert.deepEqual(deckView(deck,'junk').rows.map(r=>r.i),[1,5])
 assert.deepEqual(deckView(deck,'skill','cost').rows.map(r=>r.i),[3,6,0])
 for(const filter of ['all','attack','skill','power','junk']){
  const {rows,counts}=deckView(deck,filter,'cost')
  assert.equal(rows.length,counts[filter])
  rows.forEach(({c,i,cost},j)=>{
   assert.equal(c,deck[i])
   assert.equal(cost,cardInfo(c).cost)
   if(j)assert.ok(cost>=rows[j-1].cost)
  })
 }
 assert.deepEqual(deck,original)
 assert.equal(deckView([]).counts.junk,0)
})
