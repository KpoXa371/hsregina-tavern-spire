import test from 'node:test'
import assert from 'node:assert/strict'
import {daily,record} from '../docs/js/records.mjs'
import {createRun,act,available,canChoose,EVENTS,RELICS,CARDS,HEROES,restAmount,score} from '../docs/js/engine.mjs'
import {rules,rulesFor,owned,look,styles} from '../docs/js/season.mjs'
import {migrateLadder,rank,trials,lastFloor} from '../docs/js/limits.mjs'
import {cardTerms,terms} from '../docs/js/glossary.mjs'
import {cardArt} from '../docs/js/art.mjs'
import {cardLore} from '../docs/js/lore.mjs'
import {storyState,track} from '../docs/js/story.mjs'
import {scoreFor} from '../docs/js/music.mjs'
const enter=s=>act(s,{type:'node',id:available(s)[0].id})
test('Каждый день один подарок и одно испытание. Все 32 правила встречаются и сохраняются',async()=>{
 const seen=new Set(),heroes=new Set()
 for(let n=0;n<128;n++){
  const d=await daily(new Date(Date.UTC(2026,0,n+1)).toISOString().slice(0,10))
  const ticket={mode:'daily',seed:d.dailySeed,hero:d.dailyHero,date:d.date,ascension:15}
  const a=createRun(ticket),b=createRun({...ticket,unlocks:Object.keys(HEROES)})
  assert.deepEqual(a.map,b.map);assert.deepEqual(a.rules,rulesFor(d.dailySeed))
  assert.equal(a.rules.length,2);assert.equal(new Set(a.rules).size,2);assert.equal(a.ascension,0)
  assert.deepEqual(a.rules,b.rules);assert.deepEqual(a.deck,b.deck)
  assert.equal(restAmount(a),Math.ceil(a.maxHp*(a.rules.includes('camp')?20:30)/100))
  enter(a);enter(b);assert.deepEqual(a.battle,b.battle)
  const p=a.battle.status
  for(const id of a.rules){
   assert(rules[id].desc.length>12)
   seen.add(id)
   if(id==='fullHouse')assert(p.echo&&p.shield)
   if(id==='orchid')assert(a.battle.enemies.every(e=>e.status.poison>=5))
   if(id==='bastion')assert(a.battle.enemies.every(e=>e.block>=8))
   if(id==='castle')assert(a.battle.block>=5)
   if(id==='spring')assert.equal(a.battle.hand.length,6+Number(a.hero==='keeper'&&a.battle.hand.slice(0,6).some(c=>CARDS[c.id].type==='curse')))
   if(id==='mercury')assert(a.battle.energy>=5)
   if(id==='cauldron')assert.equal(a.potions.length,3)
   if(id==='engrave')assert.deepEqual(a.deck.filter(c=>c.gold).map(c=>c.id),
    HEROES[a.hero].deck.filter(id=>CARDS[id].basic!==true))
  }
  heroes.add(a.hero)
 }
 assert.equal(seen.size,32);assert.deepEqual(seen,new Set(Object.keys(rules)));assert.deepEqual(heroes,new Set(['keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc']))
})
test('Восемь стартовых пар с собственными иллюстрациями, эффектами ★ и записями в Кодексе',()=>{
 const basics=Object.values(CARDS).filter(c=>c.basic===true)
 assert.equal(basics.length,16)
 assert.equal(new Set(basics.map(c=>c.name)).size,16)
 assert.equal(new Set(basics.map(c=>cardArt(c.id).replaceAll(/av\d+-/g,'av-'))).size,16)
 for(const hero in HEROES){
  const pair=basics.filter(c=>c.hero===hero)
  assert.equal(pair.length,2)
  const attack=pair.find(c=>c.type==='attack'),defense=pair.find(c=>c.type==='skill')
  assert.deepEqual(attack.ops,[['hit',6,10]])
  assert.deepEqual(defense.ops,[['block',5,9]])
  const s=createRun({hero,seed:'start'})
  const tale=storyState()
  track(tale,s)
  assert.equal(s.deck.length,10)
  assert(s.deck.every(c=>CARDS[c.id].hero===hero))
  for(const c of pair){
   assert(c.token&&c.cost===1&&c.better===1)
   assert.equal(s.deck.filter(x=>x.id===c.id).length,c===attack||!['pack','dragon'].includes(hero)?4:3)
   assert(tale.cards.includes(c.id)&&cardLore[c.id]?.length>16)
  }
 }
 assert.equal(CARDS.strike.hero,'keeper')
 assert.equal(CARDS.guard.hero,'keeper')
})

test('Золотой час оставляет базовые карты обычными у всех восьми героев',()=>{
 const seed=Array.from({length:256},(_,i)=>'engrave-'+i).find(x=>rulesFor(x).includes('engrave'))
 assert(seed)
 for(const hero in HEROES){
  const s=createRun({mode:'daily',hero,seed})
  for(const c of s.deck.slice(0,10))assert.equal(c.gold,!CARDS[c.id].basic,c.id)
  assert.equal(s.deck.filter(c=>c.gold).length,['pack','dragon'].includes(hero)?3:2)
 }
})

test('Удаление базовой карты не забирает ★ и особые карты героя, включая старые колоды',()=>{
 const event=Object.values(EVENTS).find(e=>e.options.some(o=>o.effect==='trim'))
 const index=event.options.findIndex(o=>o.effect==='trim')
 for(const hero in HEROES){
  const ids=Object.values(CARDS).filter(c=>c.basic&&(c.hero===hero||c.hero==='keeper')).map(c=>c.id)
  for(const id of ids){
   const s=createRun({hero,seed:'eraser'})
   s.phase='event';s.event={id:event.id,outcome:null}
   s.deck=s.deck.filter(c=>!CARDS[c.id].basic)
   s.deck.push({id,gold:true})
   assert.equal(canChoose(s,index),false)
   const keep=structuredClone(s.deck)
   s.deck.push({id,gold:false})
   const restored=JSON.parse(JSON.stringify(s))
   assert.equal(canChoose(restored,index),true)
   act(restored,{type:'choose',index})
   assert.deepEqual(restored.deck,keep)
   assert.deepEqual(restored.event.loot,[{type:'card',id,change:'removed',gold:false}])
  }
 }
})

test('Старая рука за любого героя разыгрывает кружку и крышку с исходными числами',()=>{
 for(const hero in HEROES){
  const s=createRun({hero,seed:'before-37'})
  enter(s)
  s.battle.enemies=[{id:'goblin',hp:50,maxHp:50,status:{},block:0,step:0,phase:1,scale:1}]
  s.battle.hand=[{id:'strike',gold:true,uid:0},{id:'guard',gold:false,uid:1}]
  const restored=JSON.parse(JSON.stringify(s)),b=restored.battle,start=b.block
  act(restored,{type:'play',index:0,target:0})
  act(restored,{type:'play',index:0})
  assert.equal(b.enemies[0].hp,hero==='dragon'?38:40)
  assert.equal(b.block,start+5)
 }
})

test('Выбор из четырёх аксессуаров сохраняется и не повторяется в одном акте',()=>{
 const seen=new Set()
 for(let n=0;n<15;n++)for(const hero in HEROES){
  const s=createRun({hero,seed:'jewels'+n})
  for(const level of [1,2]){
   Object.assign(s,{phase:'rest',act:level,floor:7,hp:3})
   act(s,{type:'rest'})
   assert.equal(s.phase,'accessory')
   const saved=JSON.parse(JSON.stringify(s)),opts=s.accessory.options
   assert.equal(new Set(opts).size,4)
   for(const id of opts){
    seen.add(id)
    assert.equal(RELICS[id].tier,level===1?'small':'large')
    assert(!RELICS[id].set||RELICS[id].set===hero)
   }
   for(let index=0;index<4;index++){
    const t=structuredClone(saved)
    act(t,{type:'accessory',index})
    assert.equal(t.phase,'map')
    assert.equal(t.relics.at(-1),opts[index])
   }
   act(s,{type:'accessory',index:0})
   s.phase='rest';s.hp=2;act(s,{type:'rest'})
   assert.equal(s.phase,'map')
  }
 }
 assert.equal(seen.size,Object.values(RELICS).filter(v=>['small','large'].includes(v.tier)).length)
})
test('Миграция профиля v2, раздельные ступени и награда за Вершину',()=>{
 const p={wins:3,runs:12,ascension:4,achievements:[],cards:[],unlocks:['keeper','chrono'],best:0}
 migrateLadder(p)
 assert.deepEqual(p.heroAscension,{keeper:4,chrono:4,alchemist:0,mech:0,pack:0,pirate:0,dragon:0,murloc:0})
 assert.equal(rank.length,16);assert.equal(trials.length,16)
 assert.equal(look(p,'back'),'classic')
 assert.equal(owned(p,'peak'),false)
 for(let level=0;level<=15;level++){
   const run=createRun({seed:'peak',hero:'mech',ascension:level})
   run.won=true;run.totalFloor=lastFloor(run)
   assert.equal(score(run),Math.floor((run.totalFloor*50+1000)*(100+level*10)/100))
   record(p,run,score(run))
   assert.equal(p.heroAscension.mech,Math.min(15,level+1))
   assert.equal(p.heroAscension.keeper,4)
   assert.equal(owned(p,'peak'),level===15)
 }
 assert.equal(styles.peak[1],'Легенда XV')
 assert.equal(lastFloor({act:4,ascension:15}),47)
 p.back='peak';p.title='trio'
 assert.equal(look(p,'title'),'trio');assert.equal(look(p,'back'),'peak')
})
test('Глоссарий охватывает все эффекты. Инженер получил собственную тему',()=>{
 assert.notEqual(scoreFor({hero:'mech'}).theme,scoreFor({hero:'keeper'}).theme)
 for(const c of Object.values(CARDS))for(const id of cardTerms(c,c.hero)){
  assert(terms[id]?.desc&&terms[id]?.example,c.id+': '+id)
 }
})

