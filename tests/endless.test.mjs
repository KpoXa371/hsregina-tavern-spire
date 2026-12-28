import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,makeMap,available,act,score,exitScore,endlessRules,canShard,bossFor,eventAt,EVENTS,RELICS,canChoose,rerollPrice} from '../docs/js/engine.mjs'
import {biomeForEndless,biomeId,biomeKeys} from '../docs/js/biomes.mjs'
import {lastFloor,migrateLadder,heroIds} from '../docs/js/limits.mjs'
import {facetIds} from '../docs/js/archon.mjs'

const run=(opts={})=>createRun({mode:'endless',seed:'tower-1',hero:'keeper',...opts})
function room(s,level,type='boss'){
 s.act=level;s.floor=0;s.path=[];s.phase='map'
 s.totalFloor=15*(level-1)+Number(level>3)
 s.map=[]
 makeMap(s)
 const n=s.map.find(v=>v.type===type)??s.map[0]
 n.type=type
 if(n.y>1)s.path=[s.map.find(v=>v.next.includes(n.id)).id]
 s.totalFloor+=n.y-1
 act(s,{type:'node',id:n.id})
}
function win(s){
 for(const e of s.battle.enemies){
  e.phase=2;e.hp=1;e.block=0;e.status={poison:5}
 }
 act(s,{type:'end'})
}

test('Вершина открывается отдельно по победам на XV, включая историю прежней версии',()=>{
 const profile={heroAscension:{chrono:15}}
 const history=[{hero:'keeper',win:true,ascension:15,mode:'normal'},{hero:'chrono',win:false,ascension:15,mode:'normal'},
  {hero:'pack',win:true,ascension:15,mode:'daily'},{hero:'mech',win:true,ascension:14,mode:'normal'}]
 migrateLadder(profile,history)
 migrateLadder(profile)
 assert.deepEqual(heroIds.filter(id=>profile.heroPeak[id]),['keeper'])
 assert.equal(profile.heroAscension.keeper,15)
})
test('Маршрут XV совпадает до третьего акта. В каждом цикле семь разных биомов',()=>{
 for(let i=0;i<20;i++){
  const seed='test'+i,s=run({seed}),base=run({seed,mode:'normal',ascension:15})
  assert.equal(s.endless,true)
  assert.equal(s.ascension,15)
  assert.equal(lastFloor(s),'∞')
  assert.equal(lastFloor(base),46)
  assert.equal(canShard(s,'elite'),false)
  assert.deepEqual(s.map,base.map)
  const sequence=Array.from({length:105},(_,i)=>biomeForEndless(seed,i+1))
  assert.deepEqual(sequence.slice(0,3),base.biomes)
  for(let n=0;n<sequence.length;n+=7)assert.deepEqual(sequence.slice(n,n+7).sort(),[...biomeKeys].sort())
  assert(sequence.every((id,i)=>id!==sequence[i-1]&&biomeId(s,i+1)===id))
 }
})
test('Два босса III акта, награда, перевал и безопасный выход после полного акта',()=>{
 const s=run()
 assert.throws(()=>act(s,{type:'exit'}))
 room(s,3)
 s.stats.bosses=2
 const first=s.battle.enemies[0].id
 win(s)
 assert.equal(s.phase,'map')
 act(s,{type:'node',id:available(s)[0].id})
 assert.notEqual(s.battle.enemies[0].id,first)
 win(s)
 assert.equal(s.phase,'reward')
 act(s,{type:'take',index:0})
 assert.equal(s.phase,'interlude')
 assert.equal(s.totalFloor,46)
 s.hp=10
 const hp=s.hp+Math.ceil((s.maxHp-s.hp)*.35)
 act(s,{type:'climb'})
 assert.equal(s.hp,hp)
 assert.equal(s.act,4)
 assert.equal(s.map.at(-1).y,15)
 assert.equal(available(s)[0].y,1)
 assert.equal(s.biomes[3],biomeForEndless(s.seed,4))
 room(s,4)
 assert.notEqual(s.battle.enemies[0].id,'archon')
 win(s)
 act(s,{type:'leave'})
 assert.equal(s.phase,'interlude')
 const points=score(s)
 assert.equal(exitScore(s),Math.floor(points*1.25))
 act(s,{type:'exit'})
 assert.equal(score(s),Math.floor(points*1.25))
 assert.equal(s.phase,'result')
 assert(s.exitedSafely&&s.won&&!s.trueEnding)
 assert.throws(()=>act(s,{type:'exit'}))
})
test('Бонус за Грань начисляется ровно один раз после победы, гибель не даёт бонус выхода',()=>{
 const s=run()
 room(s,6)
 assert.equal(bossFor(s),'archon')
 assert(facetIds.includes(s.battle.enemies[0].facet))
 assert.equal(s.totalFloor,91)
 s.stats={...s.stats,bosses:6,fights:36,elites:7,perfect:11}
 const before=score(s)
 win(s)
 assert.equal(s.phase,'reward')
 assert.equal(score(s)-before,500+200+20+30*(s.stats.perfect-11))
 act(s,{type:'leave'})
 act(s,{type:'climb'})
 act(s,{type:'node',id:available(s)[0].id})
 s.hp=1;s.battle.status={poison:10};s.battle.enemies[0].hp=3000
 act(s,{type:'end'})
 assert.equal(s.phase,'result')
 assert.equal(s.won,false)
 assert.equal(s.exitedSafely,false)
 assert.equal(s.totalFloor,92)
 assert.equal(score(s),50*92+100*7+20*37+70*7+200*7+30*s.stats.perfect+500)
})
test('Этажи после 47, пересборка карты, Грани и события вплоть до сотого акта',()=>{
 const s=run(),seen=new Set()
 for(let n=4;n<=100;n++){
  room(s,n)
  const e=s.battle.enemies[0]
  assert.equal(e.id==='archon',n%3===0)
  if(e.id==='archon')seen.add(e.facet)
  assert(Number.isFinite(e.maxHp)&&Number.isFinite(e.scale))
  assert.equal(s.totalFloor,n*15+1)
  assert.equal(e.id,bossFor(s))
  for(let floor=2;floor<=13;floor++){
   const id=eventAt({...s,floor})
   assert(EVENTS[id])
  }
 }
 assert.deepEqual(seen,new Set(facetIds))
})
test('Профиль глубины задаёт лечение, стартовую защиту, Силу и цены',()=>{
 assert.deepEqual([2,3,4,5,6,7,8,9,55].map(n=>endlessRules(n).heal),[45,40,35,30,25,20,15,15,15])
 const s=run()
 room(s,5,'shop')
 assert(s.shop.items.every(g=>g.price===Math.floor(g.base*115*1.2/100)))
 assert.equal(rerollPrice(s),24)
 room(s,5,'elite')
 const rules=endlessRules(5)
 assert.equal(rules.str,1)
 assert(s.battle.enemies.every(e=>e.block>=16&&e.status.str>=1))
 room(s,5,'fight')
 assert(s.battle.enemies.every(e=>e.block>=8))
})
test('Исчерпанные реликвии заменяет Осколок Бесконечности',()=>{
 const s=run()
 s.obtainedRelics=Object.keys(RELICS)
 room(s,5,'boss')
 const {gold,maxHp}=s
 win(s)
 assert.equal(s.reward.infinityShard,true)
 assert.equal(s.maxHp,maxHp+8)
 assert.equal(s.gold,gold+s.reward.gold+75)
 s.phase='event'
 for(const e of Object.values(EVENTS)){
  s.event={id:e.id,outcome:null}
  assert(e.options.some((_,i)=>canChoose(s,i)),e.id)
 }
})

test('Рост ХП и урона сохраняет защиту от первого удара и прогноз давления',async()=>{
 const {intent}=await import('../docs/js/engine.mjs')
 const {defenseForecast}=await import('../docs/js/forecast.mjs')
 const s=run()
 room(s,9,'fight')
 const b=s.battle,e=b.enemies[0],rules=endlessRules(s.act)
 assert.equal(rules.hp,1+.34*6+.075*36)
 assert.equal(rules.damage,1+.20*6+.025*36)
 assert.equal(rules.pressure,9)
 assert.equal(endlessRules(6).pressure,0)
 b.enemies=[{...e,id:'goblin',phase:1,step:0,status:{},scale:100}]
 const monster=b.enemies[0]
 assert(intent(s,monster).damage<s.maxHp)
 b.turn=2
 assert(intent(s,monster).damage>s.maxHp)
 b.status.shield=10;b.block=200
 assert.equal(defenseForecast(s).directDamage,0)
 b.turn=3
 assert.equal(defenseForecast(s).losses.pressure,9)
 const hp=s.hp
 act(s,{type:'end'})
 assert.equal(s.hp,hp-9)
 assert.equal(defenseForecast(s).losses.pressure,18)
})

test('Обычный IV акт остаётся финалом, Архонт не появляется на обычных этажах Грани',()=>{
 const s=run({mode:'normal',ascension:15})
 room(s,4)
 assert.equal(s.map.length,1)
 assert.equal(s.battle.enemies[0].id,'archon')
 win(s)
 assert(s.trueEnding&&s.won&&!s.exitedSafely)
 const deep=run()
 room(deep,9,'fight')
 assert.notEqual(deep.battle.enemies[0].id,'archon')
 assert.equal(deep.battle.enemies[0].facet,undefined)
})

test('Восстановление с перевала сохраняет выбор и даёт ту же карту и Грань',()=>{
 const s=run()
 room(s,5)
 win(s)
 act(s,{type:'leave'})
 const reloaded=JSON.parse(JSON.stringify(s))
 for(const obj of [s,reloaded])act(obj,{type:'climb'})
 assert.equal(s.act,6)
 assert.equal(s.facet,reloaded.facet)
 assert.deepEqual(s.map,reloaded.map)
 assert.equal(s.map.at(-1).bossId,'archon')
})

test('С V акта Ракушка Вождя получает по три дополнительных очка за акт',()=>{
 for(const level of [4,5,8,11]){
  const s=run({hero:'murloc'})
  room(s,level,'fight')
  const hand=s.battle.hand.filter(c=>c.id!=='crownBurden')
  for(const [i,c] of hand.entries())assert.equal(c.handBuff,9+3*(level-4)+(i<2?2:0))
 }
})
