import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,canChoose,eventTargets,EVENTS,HEROES,CARDS,RELICS,POTIONS,potionPool,intent} from '../docs/js/engine.mjs'
import {potionArt} from '../docs/js/art.mjs'
import {forecast} from '../docs/js/forecast.mjs'
const heroes=Object.keys(HEROES)
const run=(hero,ascension=0)=>createRun({hero,ascension,seed:'tasting',mode:'normal',date:'2026-03-19'})
const fight=hero=>{
 const s=run(hero)
 act(s,{type:'node',id:available(s)[0].id})
 for(const e of s.battle.enemies)Object.assign(e,{id:'rat',status:{},hp:500,maxHp:500})
 return s
}
function drink(s,id=s.potions[0]){
 s.potions=[id]
 const original=structuredClone(s),expected=forecast(s,-1,0)
 assert.deepEqual(s,original)
 const hp=s.battle.enemies[0].hp
 act(s,{type:'potion',index:0})
 assert.equal(s.potions.length,0)
 assert.equal(hp-s.battle.enemies[0].hp,expected[0].damage)
}
test('Восемь стартовых бутылок, три редкости каждого класса и уникальные силуэты',()=>{
 const art=new Set()
 for(const hero of heroes){
  const first=HEROES[hero].potion
  for(const a of [0,5,10,15])assert.deepEqual(run(hero,a).potions,[first])
  const allowed=potionPool({hero})
  const own=allowed.map(id=>POTIONS[id]).filter(p=>p.hero!=='all')
  assert.deepEqual(own.map(p=>p.rarity).sort(),['dragon','murloc'].includes(hero)?['common','epic','rare','rare']:['common','epic','rare'])
  assert(own.every(p=>p.hero===hero))
  assert.equal(own.find(p=>p.rarity==='common').id,first)
  for(const p of own){
   const image=potionArt(p.id).replace(/av\d+-/g,'')
   assert(!image.includes('undefined')&&image.startsWith('<svg'))
   art.add(image)
  }
  assert(allowed.includes('fire'))
 }
 assert.equal(art.size,26)
})
test('Эль пропускает мусор и ★, сохраняет постоянную колоду. Роса даёт щиты',()=>{
 const s=fight('keeper'),b=s.battle,deck=structuredClone(s.deck)
 b.hand=[{id:'scam',gold:false},{id:'strike',gold:true},{id:'guard',gold:false}]
 drink(s)
 assert.deepEqual(b.hand.map(c=>c.gold),[false,true,true])
 assert.equal(b.block,10)
 b.hand.push({id:'toast',gold:false});drink(s,'crownDew')
 assert(b.hand.every(c=>c.gold));assert.equal(b.status.shield,2)
 assert.deepEqual(s.deck,deck)
})
test('Класс Хрономанта замыкает цикл и не теряет накопленные звенья',()=>{
 const s=fight('chrono'),b=s.battle
 b.chain=2;const size=b.hand.length
 drink(s)
 assert.equal(b.chain,0);assert.equal(b.circuits,1);assert.equal(b.hand.length,size+1)
 assert.equal(b.enemies[0].hp,488)
 b.chain=2;drink(s,'stormHeart')
 assert.equal(b.chain,2);assert.equal(b.circuits,2)
 assert.equal(b.status.nextFree,2);assert.equal(b.status.storm,4)
 assert.equal(b.enemies[0].hp,480)
})
test('Реактив и Цветок ночи действуют по всему полю, лечение ограничено максимумом',()=>{
 const s=fight('alchemist'),b=s.battle
 b.enemies.push(structuredClone(b.enemies[0]))
 s.hp-=4
 drink(s)
 assert(b.enemies.every(e=>e.status.poison===9))
 assert.equal(b.hand.at(-1).id,'gem')
 drink(s,'nightshade')
 assert(b.enemies.every(e=>e.status.poison===19))
 assert.equal(b.status.thorns,6)
 assert.equal(s.hp,s.maxHp)
})
test('Масло усиливает орбиту. Динамо проводит вылет и восстанавливает энергию',()=>{
 const s=fight('mech'),b=s.battle
 drink(s)
 assert.deepEqual(b.drones.map(d=>d.power),[4,4])
 assert.equal(b.status.shield,1)
 drink(s,'dynamoBrew')
 assert.equal(b.enemies[0].hp,488);assert.equal(b.energy,5)
 assert.equal(b.status.shield,2)
})
test('Отвар на пустом поле создаёт Волка. Последний гон оставляет защитника даже после жертвы',()=>{
 const s=fight('pack'),b=s.battle
 b.pack=[]
 drink(s);assert.equal(b.rattles,1);assert.equal(b.pack[0].hp,11)
 drink(s,'emberFeather')
 assert.equal(b.pack[0].hp,16);assert(b.pack[1].reborn)
 b.hand.unshift({id:'lastChorus',uid:b.nextUid++})
 const pred=forecast(s,0),hp=b.enemies[0].hp
 act(s,{type:'play',index:0,target:0})
 assert.equal(b.rattles,3);assert.equal(hp-b.enemies[0].hp,pred[0].damage)
 assert.equal(b.pack.at(-1).kind,'wolf');assert.equal(b.pack.at(-1).hp,9)
 assert.equal(b.rebirths,1)
})
test('Четыре флакона Владыки переключают Облик, ускоряют Выдержку и подрывают Ожог в нужном порядке',()=>{
 const s=fight('dragon'),b=s.battle,e=b.enemies[0]
 b.hand=[{id:'nestEgg',uid:b.nextUid++}]
 drink(s)
 assert.equal(b.form,'scale')
 assert.equal(e.status.burn,5)
 assert.equal(b.breathMeter,1)
 drink(s,'nestMilk')
 assert.equal(b.hand[0].age,2)
 const hp=e.hp
 drink(s,'echoWine')
 assert.equal(b.cries,2)
 assert.equal(b.breathMeter,0)
 assert.equal(b.hand.length,2)
 assert.equal(hp-e.hp,8+5*2)
 drink(s,'sunFlask')
 assert.equal(hp-e.hp,8+5*2+8+10*2)
 assert(!e.status.burn)
})
test('Старый бой сохраняет общие карты и огненное зелье, а исходный урон не пересчитывается задним числом',()=>{
 for(const hero of heroes){
  const s=fight(hero)
  s.potions=['fire']
  const foe=s.battle.enemies[0]
  delete foe.attackLimit
  foe.scale=20
  s.deck=[{id:'guard',gold:false},{id:'strike',gold:true}]
  s.battle.hand=s.deck.map((c,i)=>({...c,uid:i}))
  const copy=JSON.parse(JSON.stringify(s))
  assert.equal(intent(copy,0).damage,120)
  act(copy,{type:'potion',target:0,index:0})
  act(copy,{type:'play',index:0})
  assert.equal(copy.battle.block,5)
  assert.equal(copy.battle.enemies[0].hp,475)
  assert.equal(copy.battle.hand[0].id,'strike')
 }
})

function example(kind,hero){
 for(const e of Object.values(EVENTS)){
  const index=e.options.findIndex(o=>(!o.hero||o.hero===hero)&&o.effect.split(' ').includes(kind))
  if(index<0)continue
  const s=run(hero);s.phase='event';s.act=e.act;s.floor=5;s.totalFloor=15*(e.act-1)+5
  s.history=[{id:'test',type:'event'}]
  s.gold=350;s.event={id:e.id,outcome:null}
  return {s,index}
 }
 throw new Error('Нет встречи для '+hero+' / '+kind)
}
test('Классовые ответы запрещены другим героям. Во всех комнатах есть выход даже при нехватке ресурсов',()=>{
 for(const e of Object.values(EVENTS))for(const hero of heroes){
  const s=run(hero)
  s.phase='event';s.event={id:e.id,outcome:null}
  for(const [index,o] of e.options.entries())if(o.hero&&o.hero!==hero){
   const before=structuredClone(s)
   assert(!canChoose(s,index));assert.throws(()=>act(s,{type:'choose',index}))
   assert.deepEqual(s,before)
  }
  s.potions=[];s.gold=0;s.deck.forEach(c=>c.gold=true)
  assert(e.options.some((_,i)=>canChoose(s,i)),e.id)
 }
})
test('Прицельная трансформация сохраняет ★ и позицию карты во всех 40 ветках. Подмена параметров не тратит ресурсы',()=>{
 for(const hero of heroes){
  const {s,index}=example('specialize',hero)
  const spec=eventTargets(s,index)
  assert.equal(spec.builds.length,5)
  assert.equal(new Set(spec.builds).size,5)
  const slot=spec.indices[1]
  s.deck[slot].gold=true
  const before=structuredClone(s)
  for(const change of [{build:'forged',targets:[slot]},{targets:[9]}]){
   assert.throws(()=>act(s,{type:'choose',index,...change}))
   assert.deepEqual(s,before)
  }
  for(const build of spec.builds){
   const x=structuredClone(s)
   act(x,{type:'choose',index,targets:[slot],build})
   assert.equal(x.deck.length,s.deck.length)
   const card=x.deck[slot],def=CARDS[card.id]
   assert.equal(def.hero,hero);assert.equal(def.build,build)
   assert(!def.token&&card.gold)
   assert.deepEqual(x.event.loot.filter(r=>r.type==='card').map(r=>[r.change,r.gold]),[['removed',true],['added',true]])
  }
 }
})
test('Обмен флакона выполняется с выбранным индексом, без списания при отмене или ошибке',()=>{
 const {s,index}=example('drink','keeper')
 s.potions.push('fire','life')
 const before=structuredClone(s)
 for(const potionIndex of [-1,3,'1']){
  assert.throws(()=>act(s,{type:'choose',index,potionIndex}))
  assert.deepEqual(s,before)
 }
 act(s,{type:'choose',index,potionIndex:1})
 assert.equal(s.potions[0],HEROES.keeper.potion)
 assert.equal(s.potions[1],'life')
 assert(s.event.loot.some(item=>item.change==='removed'&&item.id==='fire'))
})
test('Парные сундуки и классовые находки не создают дубликатов, не используют чужой пул',()=>{
 for(const hero of heroes)for(const kind of ['twin','classloot','brew']){
  const {s,index}=example(kind,hero)
  act(s,{type:'choose',index})
  const loot=s.event.loot,rs=loot.filter(r=>r.type==='relic'&&r.change==='added')
  if(kind==='twin'){
   assert.equal(new Set(rs.map(r=>r.id)).size,2)
   assert(loot.some(r=>r.type==='card'&&CARDS[r.id].type==='curse'))
  }
  if(kind==='classloot')assert.equal(RELICS[rs[0].id].set,hero)
  if(kind==='brew'){
   const brew=POTIONS[s.potions.at(-1)]
   assert.equal(brew.hero,hero)
   assert(['rare','epic'].includes(brew.rarity))
  }
 }
})
