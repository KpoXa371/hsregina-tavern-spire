import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,draft,canReroll,rerollPrice,goldenWindow,classLoot,potionPool,playCost,CARDS,RELICS,HEROES} from '../docs/js/engine.mjs'
import {rules,rulesFor} from '../docs/js/season.mjs'
import {textTerms} from '../docs/js/glossary.mjs'

const reload=s=>JSON.parse(JSON.stringify(s))
const run=(seed='market',hero='keeper',mode='normal')=>createRun({hero,seed,mode,runId:'market52',date:'2026-12-27'})
const shop=s=>enter(s,'shop')
function enter(s,type='fight'){
 const node=available(s)[0]
 node.type=type
 act(s,{type:'node',id:node.id})
 return s
}
const roll=s=>act(s,{type:'reroll'})
const buy=(s,index)=>act(s,{type:'buy',index})
const freeze=(s,index)=>act(s,{type:'freeze',index})
const leave=s=>act(s,{type:'leave'})
const end=s=>act(s,{type:'end'})
const key=g=>g.type+'/'+g.id
const section=(s,type)=>s.shop.items.filter(g=>g.type===type)
const seedFor=(...ids)=>{
 for(let i=0;i<10000;i++){
  const seed='p'+i,active=rulesFor(seed)
  if(ids.every(k=>active.includes(k)))return seed
 }
 throw new Error('Не найдена пара правил дня')
}

test('Цены 20, 35, 50. Ролл не сбрасывает услуги, осколок и не тратит лишние монеты',()=>{
 const s=shop(run())
 s.gold=500
 act(s,{type:'remove',index:0})
 act(s,{type:'shard'})
 for(const price of [20,35,50]){
  assert.equal(rerollPrice(s),price)
  assert(canReroll(s))
  const before=s.gold
  assert.deepEqual(roll(s).filter(e=>e.type==='gold').map(e=>e.value),[-price])
  assert.equal(s.gold,before-price)
  assert.equal(s.shop.removal,null)
  assert.equal(s.removals,1)
  assert.deepEqual(s.shards,['shop'])
  assert.throws(()=>act(s,{type:'remove',index:0}))
  assert.throws(()=>act(s,{type:'shard'}))
 }
 assert.equal(s.shop.rerolls,3)
 s.gold=64
 const before=structuredClone(s)
 assert(!canReroll(s))
 assert.throws(()=>roll(s))
 assert.deepEqual(s,before)
 leave(s)
 assert(!canReroll(s))
 assert.throws(()=>roll(s))
 shop(s)
 assert.equal(rerollPrice(s),20)
 assert.equal(s.shop.removal,65)
 assert.equal(s.shop.rerolls,0)
})

for(const mode of ['normal','daily'])test(mode+' · обновляются только свободные места, с сохранением редкости секций и Заморозки',()=>{
 for(const hero in HEROES)for(let i=0;i<10;i++){
  const s=shop(run('row'+i,hero,mode))
  s.gold=1000
  s.potions=[]
  freeze(s,i)
  const sold=(i+1)%10
  buy(s,sold)
  const before=reload(s),copy=reload(s)
  roll(s)
  roll(copy)
  assert.deepEqual(reload(s),copy)
  assert.deepEqual(s.frozenShopItem,before.frozenShopItem)
  assert.equal(s.shop.items.length,10)
  assert.equal(new Set(s.shop.items.map(key)).size,10)
  for(const [j,g] of s.shop.items.entries()){
   assert.equal(g.type,before.shop.items[j].type)
   if(j===i||j===sold){
    assert.deepEqual(g,before.shop.items[j])
    continue
   }
   assert(!before.shop.items.some(x=>key(x)===key(g)))
   assert.equal(g.sold,false)
   if(g.type==='relic'){
    assert(!before.seenShopRelics.includes(g.id))
    assert(!s.obtainedRelics.includes(g.id))
    assert(classLoot(s).includes(g.id))
   }
   if(g.type==='potion')assert(potionPool(s).includes(g.id))
   if(g.type==='card'){
    assert(['all',s.hero].includes(CARDS[g.id].hero))
    assert((j<2?['common','rare']:j<4?['rare','epic']:['epic','legendary']).includes(CARDS[g.id].rarity))
   }
  }
  assert.throws(()=>buy(s,sold))
  leave(s);shop(s)
  assert.equal(key(s.shop.items.find(g=>g.reserved)),key(before.frozenShopItem))
 }
})

test('Последние реликвии и старый формат Лавки. Ни повтора потраченной Кости, ни оплаты за пустой ролл',()=>{
 const s=shop(run())
 s.gold=500
 delete s.shop.rerolls
 delete s.seenShopRelics
 const first=section(s,'relic').map(g=>g.id)
 const last=classLoot(s).find(id=>!first.includes(id)&&id!=='bone')
 s.obtainedRelics.push(...classLoot(s).filter(id=>id!==last&&!first.includes(id)))
 assert.equal(rerollPrice(s),20)
 roll(s)
 assert.equal(s.shop.rerolls,1)
 assert.deepEqual(section(s,'relic').map(g=>g.id),[last,first[1]])
 assert.deepEqual(new Set(s.seenShopRelics),new Set([...first,last]))
 const rows=structuredClone(section(s,'relic'))
 roll(s)
 assert.deepEqual(section(s,'relic'),rows)
 s.shop.items.forEach(g=>{g.sold=g.type!=='relic'})
 const before=structuredClone(s)
 assert.equal(canReroll(s),false)
 assert.throws(()=>roll(s))
 assert.deepEqual(s,before)
})

test('Скидки и сборы действуют на новый товар, но не на цену обновления. Поток следующей Лавки изолирован',()=>{
 const s=run()
 s.relics.push('coin')
 s.rules=['patron','toll']
 s.ascension=9
 const t=reload(s)
 shop(s);shop(t)
 roll(s)
 assert.equal(s.gold,80)
 for(const g of s.shop.items)assert.equal(g.price,Math.floor(g.base*.75*.8*115/100)+15)
 leave(s);leave(t)
 shop(s);shop(t)
 for(const type of ['potion','card'])assert.deepEqual(section(s,type),section(t,type))
 assert.deepEqual(section(s,'relic').map(g=>g.price),section(t,'relic').map(g=>g.price))
})

test('Свойство дня даёт ★ при первой покупке карты, но не расходуется на заморозку, зелье или ролл',()=>{
 const s=shop(run(seedFor('goldenWindow'),'chrono','daily'))
 s.gold=900
 s.potions=[]
 freeze(s,0)
 buy(s,8)
 roll(s)
 assert(goldenWindow(s))
 buy(s,0)
 assert(s.deck.at(-1).gold)
 assert(s.shop.items[0].gold)
 assert(!goldenWindow(s))
 roll(s)
 buy(s,1)
 assert.equal(s.deck.at(-1).gold,false)
 leave(s);shop(s)
 assert(goldenWindow(s))
 buy(s,0)
 assert(s.deck.at(-1).gold)
})

test('Первый ролл за счёт Боба работает с нулевым кошельком один раз за визит',()=>{
 const s=shop(run(seedFor('freeRoll'),'mech','daily'))
 s.gold=0
 assert(canReroll(s))
 assert.equal(rerollPrice(s),0)
 const fx=roll(s)
 assert(!fx.some(e=>e.type==='gold'))
 assert.equal(s.gold,0)
 assert.equal(rerollPrice(s),35)
 assert(!canReroll(s))
 leave(s);shop(s)
 assert.equal(rerollPrice(s),0)
})

test('Дополнительный малый аксессуар привязан к классу и не лишает штатного выбора на седьмом этаже',()=>{
 for(const hero in HEROES){
  const seed=seedFor('pocketCharm')
  const s=run(seed,hero,'daily'),id=s.relics[1]
  assert.equal(id,run(seed,hero,'daily').relics[1])
  assert.equal(RELICS[id].tier,'small')
  assert.equal(RELICS[id].set,hero)
  assert(s.obtainedRelics.includes(id))
  Object.assign(s,{phase:'rest',floor:7,hp:3})
  act(s,{type:'rest'})
  assert.equal(s.phase,'accessory')
  assert.equal(s.accessory.options.length,4)
  assert(!s.accessory.options.includes(id))
 }
})

test('До выбора ветки бесплатный аксессуар и другие находки не меняют первые предложения дня',()=>{
 const seed=seedFor('pocketCharm')
 for(const hero in HEROES){
  const first=run(seed,hero,'daily'),other=reload(first)
  other.deck.reverse()
  other.relics.push(...classLoot(other).filter(id=>RELICS[id].set===hero))
  for(const kind of ['fight','elite','shop'])for(let i=0;i<20;i++){
   const roll=()=>(i+.5)/20
   assert.deepEqual(draft(first,roll,3,kind),draft(other,roll,3,kind))
  }
 }
})

test('Джокер добавляется только в первом ходу, получает цену 0 и не попадает в постоянную колоду',()=>{
 for(const hero in HEROES){
  const seed=seedFor('wildTicket','camp')
  const s=enter(run(seed,hero,'daily')),b=s.battle
  const joker=b.hand.find(c=>c.temp)
  assert.equal(CARDS[joker.id].hero,hero)
  assert.equal(CARDS[joker.id].rarity,'rare')
  assert.equal(playCost(joker,s),0)
  assert.equal(joker.freeTurn,1)
  assert(!s.deck.some(c=>c.temp))
  assert.equal(joker.id,enter(run(seed,hero,'daily')).battle.hand.find(c=>c.temp).id)
  end(s)
  assert.equal([...b.hand,...b.draw,...b.discard,...b.exhaust].filter(c=>c.temp).length,1)
 }
})

test('Удвоение и налог срабатывают на третьем ходу. Чётные ходы добавляют помеху или уменьшают добор',()=>{
 const s=enter(run(seedFor('encore','turnTax'),'keeper','daily'))
 const b=s.battle
 assert.equal(b.energy,3)
 end(s)
 assert.equal(b.energy,3)
 assert(!b.status.duplicate)
 end(s)
 assert.equal(b.energy,2)
 assert.equal(b.status.duplicate,1)
 b.hand=[{id:'guard',uid:b.nextUid++}]
 b.block=0
 act(s,{type:'play',index:0})
 assert.equal(b.block,10)
 assert(!b.status.duplicate)
 for(const id of ['shortHand','deadRoll']){
  const t=enter(run(seedFor('goldenWindow',id),'chrono','daily'))
  assert.equal(t.battle.hand.length,5)
  end(t)
  assert.equal(t.battle.hand.length,id==='shortHand'?4:6)
  assert.equal(t.battle.hand.filter(c=>c.id==='blank').length,id==='shortHand'?0:1)
 }
})

test('Колючий букет, Вход по крови, Мелкий шрифт и Заслон в нужных актах',()=>{
 const seed=seedFor('thicket','wounds')
 for(const type of ['fight','elite','boss']){
  const s=enter(run(seed,'keeper','daily'),type)
  const p=s.battle.status
  assert.equal(p.regen,1)
  assert.equal(p.thorns,2)
  assert.equal(p.bleed||0,type==='fight'?0:2)
 }
 const t=run(seedFor('freeRoll','openTab'),'mech','daily')
 assert.equal(t.gold,120)
 assert.equal(t.deck.at(-1).id,'scam')
 for(const act of [1,2,3]){
  const game=run(seedFor('freeRoll','smokeScreen'),'pack','daily')
  game.act=act
  enter(game)
  for(const e of game.battle.enemies)assert.equal(e.status.evade||0,act===1?0:1)
 }
})

test('У всех двенадцати новых аномалий заполнены подсказки, у обычного похода этих эффектов нет',()=>{
 for(const id of ['goldenWindow','freeRoll','pocketCharm','encore','thicket','wildTicket','turnTax','deadRoll','openTab','wounds','smokeScreen','shortHand']){
  assert(textTerms(rules[id].desc).length,id)
  const s=run(seedFor(id))
  assert.deepEqual(s.rules,[])
  assert.equal(s.relics.length,1)
  assert.equal(s.gold,100)
  assert.equal(s.deck.length,10)
 }
})
