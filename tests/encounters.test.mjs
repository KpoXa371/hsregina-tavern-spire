import {biomeKeys,CLASSIC} from '../docs/js/biomes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {eventAt,createRun,EVENTS,HEROES,CARDS,ENEMIES,RELICS,act,canChoose,eventTargets} from '../docs/js/engine.mjs'
import {bossChapter,script,track,storyState,allChapters} from '../docs/js/story.mjs'
import {eventPool} from '../docs/js/events.mjs'
import {newEncounters,newVoyages} from '../docs/js/expansion-events.mjs'
import {eventArt} from '../docs/js/event-art.mjs'
import {bossLore} from '../docs/js/lore.mjs'
const encounter=(id,hero='keeper')=>{
 const s=createRun({seed:'bench',hero})
 s.phase='event'
 s.event={id,outcome:null}
 return s
}

test('В каждом акте свой набор встреч без повторов и с редкими сюжетами',()=>{
 const gallery=new Set()
 for(const chapter of [1,2,3]){
  const pool=eventPool(EVENTS,{act:chapter,biomes:CLASSIC})
  assert.equal(pool.length,28)
  assert.equal(pool.filter(e=>e.rare).length,8)
  for(const event of pool){
   const s=encounter(event.id)
   s.act=chapter
   s.hp=1;s.gold=0;s.potions=[]
   const index=event.options.findIndex(o=>!o.effect)
   assert(index>=0&&canChoose(s,index),event.id)
   act(s,{type:'choose',index})
   assert.equal(s.hp,1)
   assert.deepEqual(s.event.loot,[])
   const image=eventArt(event.id)
   assert(image.startsWith('<svg')&&!image.includes('undefined'))
   assert(event.lore.length>25)
   gallery.add(image.replaceAll(/evt\d+-/g,'evt-'))
  }
  const seen=new Set()
  let rare=0
  for(let n=0;n<100;n++){
   const seed='test'+n,run=new Set()
   for(let floor=2;floor<=13;floor++){
    const id=eventAt({seed,act:chapter,floor,biomes:CLASSIC})
    assert.equal(EVENTS[id].act,chapter)
    assert.equal(eventAt({seed,act:chapter,floor,biomes:CLASSIC,hero:'mech',gold:0}),id)
    run.add(id);seen.add(id)
    if(EVENTS[id].rare)rare++
   }
   assert.equal(run.size,12)
  }
  assert.equal(seen.size,pool.length)
  assert(rare>=100&&rare<300)
 }
 assert.equal(gallery.size,84)
})

test('Сохранение до ротации биомов продолжает прежнюю последовательность встреч',()=>{
 const expected=[
  'chute mirrorHall barter frog exchange cheeseVault chalk cellarBells fortune coupon wheel caskRace',
  'contract press glassOrchard blueprint blackMarket drone auction magnet jukebox quill library spareHeart',
  'firstMatch snowglobe thaw lastTrain pawn cocoaFinal ice obelisk puppet sub whiteStag compass'
 ]
 for(const [index,rooms] of expected.entries()){
  const s={seed:'legacy-rooms',layout:5,act:index+1}
  assert.equal(eventPool(EVENTS,s).length,24)
  assert.deepEqual(Array.from({length:12},(_,i)=>eventAt({...s,floor:i+2})),rooms.split(' '))
 }
})

test('В 20 новых встречах есть безопасная награда даже при 1 ХП. У каждого героя свой ответ',()=>{
 const entries=[...newEncounters.map(row=>EVENTS[row[2]]),...Object.values(newVoyages).flat().map(row=>EVENTS[row[1]])]
 assert.equal(new Set(entries).size,20)
 const answers=[]
 for(const {id,act:chapter,options} of entries){
  answers.push(...options.filter(o=>o.hero).map(o=>o.hero))
  assert.equal(options.at(-1).effect,'')
  for(const hero in HEROES){
   const s=encounter(id,hero)
   Object.assign(s,{act:chapter,gold:0,hp:1,potions:[],deck:[{id:'gem',gold:true}]})
   const index=options.findIndex((o,i)=>!o.hero&&/^(?:cash|heal|max)\d+(?: (?:cash|heal|max)\d+)*$/.test(o.effect)&&canChoose(s,i))
   assert(index>=0,id)
   act(s,{type:'choose',index})
   assert(s.phase==='event'&&(s.hp>1||s.gold>0),id)
  }
 }
 assert.deepEqual(answers.sort(),Object.keys(HEROES).sort())
})

test('Семь новых сцен на акт. У каждого героя свой ответ и выбор без золота и зелий',()=>{
 const groups=[
  ['guildSign','cheeseVault','batPost','sap','chalk','cellarBells','caskRace'],
  ['spareHeart','glassOrchard','switchyard','sparring','blueprint','mute','nightShift'],
  ['thaw','whiteStag','lastTrain','polarDuel','mailBag','iceRoses','firstMatch']
 ]
 for(const key of ['name','desc','lore']){
  const texts=Object.values(EVENTS).map(e=>e[key])
  assert.equal(new Set(texts).size,texts.length,key)
 }
 for(const [index,ids] of groups.entries()){
  const scenes=ids.map(id=>EVENTS[id]),answers=[]
  assert(scenes.every(e=>e.act===index+1))
  assert.equal(scenes.filter(e=>e.rare).length,2)
  assert(scenes.some(e=>e.options.filter(o=>o.effect&&!o.hero).length>=3))
  for(const key of ['specialize','upgrade','drink','twin','classloot','brew','challenge']){
   assert(scenes.some(e=>e.options.some(o=>o.effect.split(' ').includes(key))),key)
  }
  for(const {id,options} of scenes){
   assert.equal(options.at(-1).effect,'')
   assert(options.filter(o=>o.effect&&!o.hero).length>=2)
   assert.equal(new Set(options.map(o=>o.label)).size,options.length)
   answers.push(...options.filter(o=>o.hero).map(o=>o.hero))
   for(const hero in HEROES){
    const s=encounter(id,hero)
    s.act=index+1
    s.deck.push({id:'scam',gold:false})
    for(const [i,opt] of options.entries()){
     if(!opt.hero)continue
     const eligible=opt.hero===hero
     assert.equal(canChoose(s,i),eligible,id+' · '+hero)
     if(!eligible)assert.equal(eventTargets(s,i),null)
    }
    s.gold=0;s.hp=1
    s.deck=[{id:'gem',gold:true}]
    for(const potions of [[],['life','mana','fire']]){
     s.potions=potions
     const safe=options.findIndex((o,i)=>o.effect&&!o.hero&&!/hurt|challenge|duel/.test(o.effect)&&canChoose(s,i))
     assert(safe>=0,id+' · '+hero)
     const run=structuredClone(s)
     act(run,{type:'choose',index:safe})
     assert(run.hp>0&&run.phase==='event'&&run.event.outcome)
     assert(canChoose(s,options.length-1))
    }
   }
  }
  assert.deepEqual(answers.sort(),Object.keys(HEROES).sort())
 }
})

test('Зеркальный зал сохраняет звезду. Трансмутатор меняет именно две отмеченные карты',()=>{
 for(const hero of Object.keys(HEROES)){
  const s=encounter('mirrorHall',hero)
  s.deck[9].gold=true
  act(s,{type:'choose',index:0,targets:[9]})
  assert.deepEqual(s.deck.at(-1),s.deck[9])
  assert.notEqual(s.deck.at(-1),s.deck[9])
  const t=encounter('transmute',hero)
  const keep=t.deck.filter((_,i)=>![8,2].includes(i))
  assert.equal(eventTargets(t,1).count,2)
  for(const targets of [[8,8],[1],[2,50],[-1,8],[],[2,'1']]){
   const original=structuredClone(t)
   assert.throws(()=>act(t,{type:'choose',index:1,targets}))
   assert.deepEqual(t,original)
  }
  act(t,{type:'choose',index:1,targets:[8,2]})
  assert.deepEqual(t.deck.slice(0,-2),keep)
  assert.deepEqual(t.event.loot.map(x=>x.change),['removed','removed','added','added'])
  assert(t.deck.slice(-2).every(c=>CARDS[c.id].rarity==='rare'&&!c.gold))
  assert.notEqual(t.deck.at(-1).id,t.deck.at(-2).id)
 }
})
test('Горн принимает только проклятие. Обмен не может повторно забрать стартовую реликвию',()=>{
 const s=encounter('forgeFire')
 s.deck.push({id:'blank',gold:false})
 assert(!canChoose(s,0))
 s.deck.push({id:'scam',gold:true})
 assert.deepEqual(eventTargets(s,0).indices,[11])
 act(s,{type:'choose',index:0,targets:[11]})
 assert.equal(s.event.loot[0].change,'removed')
 assert.equal(s.event.loot[1].type,'relic')
 assert(s.deck.some(c=>c.id==='blank'))
 for(const h of Object.values(HEROES)){
  const t=encounter('exchange',h.id)
  act(t,{type:'choose',index:0})
  assert(!t.relics.includes(h.relic))
  assert.equal(RELICS[t.relics[0]].tier,'boss')
  t.event={id:'exchange',outcome:null}
  assert(!canChoose(t,0))
 }
})
test('Арена занимает один этаж и даёт двойное золото. Выход после награды одноразовый',()=>{
 const s=encounter('gladiator')
 s.history=[{id:'a1f4x0',type:'event'}]
 s.floor=s.totalFloor=4
 act(s,{type:'choose',index:0})
 assert(s.history[0].gladiator&&s.battle.gladiator)
 const restored=structuredClone(s)
 for(const target of [s,restored]){
  delete target.battle.enemies[0].status.shield
  target.battle.enemies[0].hp=1
  target.potions=['fire']
  act(target,{type:'potion',index:0,target:0})
  assert.equal(target.phase,'event')
  assert.equal(target.totalFloor,4)
  assert.equal(target.stats.fights,1)
  assert.equal(target.stats.goldEarned%2,0)
  assert(target.stats.goldEarned>=32&&target.stats.goldEarned<=58)
  assert.equal(target.event.loot.filter(i=>i.type==='card').length,2)
  assert.equal(target.event.loot[0].change,'removed')
  assert(!canChoose(target,0))
 }
 assert.deepEqual(s,restored)
 act(s,{type:'continue'})
 assert.equal(s.phase,'map')
})
test('Босс, его глава и послесловие совпадают для всех героев. Старое сохранение пополняет список событий',()=>{
 for(const {id,act:part} of Object.values(ENEMIES).filter(e=>e.type==='boss')){
  assert(bossLore[id])
  for(const hero of Object.keys(HEROES)){
   const t=storyState(),s=encounter('gladiator',hero)
   delete t.events
   track(t,s,{bosses:0,phase:'map',act:1},{})
   assert.deepEqual(t.events,['gladiator'])
   s.event=null
   s.act=part;s.phase='battle';s.battle={enemies:[{id}],type:'boss'}
   track(t,s,{bosses:0,phase:'map',act:part},{})
   const check=key=>{
    assert.equal(t.current.key,key)
    const page=script(key,hero)[0]
    assert.equal(page.boss,id)
    assert(page.lines.every(l=>l.text.length>15))
    assert(allChapters.includes(key+'-'+hero))
   }
   check(bossChapter('before',part,id))
   t.current=null
   s.battle=null;s.phase='reward';s.stats.bosses=1
   track(t,s,{bosses:0,phase:'battle',act:part},{})
   check(bossChapter('after',part,id))
   assert.deepEqual(t.bosses,[id])
  }
 }
})

test('Сюжетные встречи дают особые ответы, реальные предметы для осмотра и гарантированный выбор',()=>{
 const replies=new Set()
 const cases=[
  ['tornStub','read'],['chute','supper'],['brassTube','sprint'],
  ['cheerReel','raffle'],['cocoaFinal','mantle'],['oddsDesk','charm']
 ]
 for(const [i,[id,preview]] of cases.entries()){
  const e=EVENTS[id]
  assert.equal(e.act,1+Math.floor(i/2))
  assert(e.options.some(o=>o.hero))
  for(const hero of Object.keys(HEROES)){
   const s=encounter(id,hero)
   s.act=e.act
   for(const [j,o] of e.options.entries()){
    if(o.hero)replies.add(o.hero)
    const expected=!o.hero||o.hero===hero
    assert.equal(canChoose(s,j),expected,id+' '+hero+' '+o.effect)
    if(!expected)continue
    const copy=structuredClone(s)
    act(copy,{type:'choose',index:j})
    assert(copy.event.outcome)
    if(j===0){
     assert(o.effect.split(' ').includes(preview))
     assert(copy.event.loot.some(item=>item.change==='added'&&item.type==='card'&&item.id===preview),id)
    }
   }
   s.gold=0;s.hp=1;s.potions=[]
   assert(e.options.some((o,j)=>!o.hero&&o.effect&&canChoose(s,j)))
  }
 }
 assert.deepEqual([...replies].sort(),Object.keys(HEROES).sort())
})

test('Встречи следуют за биомом, общие сцены остаются в своём акте, повторов в походе нет',()=>{
 const pictures=new Set(),lines=new Set()
 for(const biome of biomeKeys){
  const local=Object.values(EVENTS).filter(e=>e.biome===biome)
  assert.equal(local.length,6)
  assert.equal(local.filter(e=>e.rare).length,2)
  if(!CLASSIC.includes(biome)){
   for(const e of local){
    assert(e.lore.length>25&&e.pose&&e.aside.length>15)
    assert(e.options.length>=3&&e.options.some(o=>!o.effect))
    lines.add(e.aside)
    pictures.add(eventArt(e.id).replaceAll(/evt\d+-/g,'evt-'))
   }
  }
  for(const act of [1,2,3]){
   const biomes=biomeKeys.filter(k=>k!==biome).slice(0,2)
   biomes.splice(act-1,0,biome)
   const pool=eventPool(EVENTS,{biomes,act})
   assert.equal(pool.length,22+local.length)
   assert.equal(pool.filter(e=>e.rare).length,8)
   assert(pool.every(e=>e.biome?e.biome===biome:e.act===act))
   assert(local.every(e=>pool.includes(e)))
   for(const ascension of [0,15]){
    const seen=new Set()
    for(let chapter=1;chapter<=3;chapter++)for(let floor=2;floor<=13;floor++){
     const s={biomes,ascension,act:chapter,floor,seed:'event-routes',mode:'daily'}
     const id=eventAt(s)
     assert.equal(id,eventAt({...s,hero:'pack',gold:100}))
     assert(!seen.has(id),id)
     seen.add(id)
     if(chapter===act)assert(pool.includes(EVENTS[id]))
    }
   }
  }
 }
 assert.equal(lines.size,24)
 assert.equal(pictures.size,24)
})
