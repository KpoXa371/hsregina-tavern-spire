import test from 'node:test'
import assert from 'node:assert/strict'
import {ENEMIES,HEROES,act,intent} from '../docs/js/engine.mjs'
import {squads,squadElites} from '../docs/js/foes.mjs'
import {planFor,forecast,defenseForecast} from '../docs/js/forecast.mjs'
import {enemyArt} from '../docs/js/art.mjs'
import {squad,room} from './squad-cases.mjs'

test('Тройки встречаются только с пятого этажа и составляют около 14% поздних боёв каждого акта',()=>{
 for(let chapter=1;chapter<=3;chapter++){
  for(let y=1;y<=4;y++)for(let i=0;i<40;i++)assert(room(chapter,'fight',i,{y}).battle.enemies.length<3)
  const seen=new Set(),total=1200
  let count=0
  for(let i=0;i<total;i++){
   const s=room(chapter,'fight',i,{y:5+i%9})
   const b=s.battle
   if(b.enemies.length<3)continue
   count++
   seen.add(b.squad)
   assert.equal(new Set(b.enemies.map(e=>e.id)).size,3)
   assert(b.enemies.every(e=>ENEMIES[e.id].act===chapter&&ENEMIES[e.id].type==='fight'))
   for(let j=0;j<3;j++){
    assert.equal(b.enemies.filter(e=>intent(s,e).type==='attack').length,2,b.squad)
    b.enemies.forEach(e=>e.step++)
   }
  }
  assert.deepEqual(seen,new Set(squads[chapter].fight.map(([name])=>name)))
  assert(Math.abs(count/total-.14)<.03,chapter+' · '+count/total)
 }
})

test('У каждой элиты есть роль, рисунок и отдельный лимит. Одиночные элиты не попадают в отряды',()=>{
 const views=new Set()
 for(const act of [1,2,3])for(const size of [1,2,3]){
  const s=squad(act,'elite',size),b=s.battle
  assert.equal(!!b.squad,size>1)
  assert.equal(new Set(b.enemies.map(e=>e.step)).size,size)
  const cap=Math.min(s.maxHp-1,[39,66,73][act-1])
  for(const e of b.enemies){
   const def=ENEMIES[e.id]
   assert.equal(def.act,act)
   assert.equal(def.type,'elite')
   assert.equal(def.formation,[undefined,undefined,'duet','trio'][size])
   assert.equal(e.attackLimit,Math.floor(cap/size))
   if(size>1){
    const art=enemyArt(e.id).replaceAll(/av\d+-/g,'')
    assert.doesNotMatch(art,/undefined|NaN|url\(#@/)
    views.add(art)
   }
  }
 }
 assert.equal(views.size,15)
 assert.equal(squadElites.length,15)
})

test('Попарные и тройные циклы элиты расходятся даже при пропуске, Ритуале III и усилении за осколок',()=>{
 for(const chapter of [1,2,3])for(const size of [2,3])for(const ascension of [0,3,15]){
  const plain=squad(chapter,'elite',size,{ascension})
  const s=squad(chapter,'elite',size,{ascension,empowered:true}),b=s.battle
  assert.equal(s.seed,plain.seed)
  assert.deepEqual(b.enemies.map(e=>e.id),plain.battle.enemies.map(e=>e.id))
  assert.equal(b.enemies.filter(e=>e.status.ritual).length,Number(ascension>=3))
  for(const [i,e] of b.enemies.entries()){
   const baseline=plain.battle.enemies[i]
   assert(e.hp>baseline.hp)
   assert(Math.abs(e.scale/baseline.scale-1.1)<1e-8)
   assert.equal(e.attackLimit,baseline.attackLimit)
  }
  const cap=Math.min(s.maxHp-1,(ascension>=8?[39,70,76]:[39,66,73])[chapter-1])
  const steps=b.enemies.map(e=>e.step)
  b.skip=1
  act(s,{type:'end'})
  assert.deepEqual(b.enemies.map(e=>e.step),steps)
  for(let turn=0;turn<12;turn++){
   // Удерживаем бой, чтобы увидеть все циклы и повторные действия с Ритуалом.
   s.hp=s.maxHp
   b.hand=[]
   b.block=0
   const before=s.hp,plans=b.enemies.map(e=>planFor(s,e))
   const hits=plans.filter(p=>p.type==='attack')
   assert.equal(hits.length,size-1,b.squad+' '+turn)
   const damage=hits.reduce((sum,p)=>sum+p.damage*p.hits,0)
   assert(damage<cap)
   assert.equal(defenseForecast(s).attackDamage,damage)
   const frames=act(s,{type:'end'}).filter(f=>f.type==='enemy')
   assert.deepEqual(frames.map(f=>f.target),b.enemies.map((_,i)=>i))
   assert.deepEqual(frames.map(f=>f.plan.label),plans.map(p=>p.label))
   assert.equal(before-s.hp,damage)
   assert.equal(s.phase,'battle')
  }
 }
})

test('Массовый удар добивает отряд. На всех один выбор награды и один осколок, повтор после сохранения совпадает',()=>{
 for(const hero of Object.keys(HEROES))for(const size of [2,3]){
  const s=squad(2,'elite',size,{hero,ascension:15,empowered:true}),b=s.battle
  b.hand=[{id:'slice',uid:b.nextUid++}]
  for(const e of b.enemies)e.hp=1
  const other=JSON.parse(JSON.stringify(s)),before=structuredClone(s)
  assert.equal(forecast(s,0).filter(v=>v.lethal).length,size)
  assert.deepEqual(s,before)
  const action={type:'play',index:0}
  const out=act(s,action)
  assert.equal(s.phase,'reward')
  assert.equal(s.stats.elites,1)
  assert.equal(s.reward.shard,'elite')
  assert.equal(out.filter(f=>f.type==='shard').length,1)
  assert.equal(s.reward.cards.length,3)
  assert.deepEqual(s.shards,['elite'])
  act(other,action)
  assert.equal(JSON.stringify(s),JSON.stringify(other))
 }
})

test('Новые биомы в каждом акте дают две разные тройки, дуэт элит и Провокацию с поддержкой',()=>{
 for(const biome of ['harbor','greenhouse','hearth','library'])for(const chapter of [1,2,3]){
  const normals=new Map(),solos=new Set(),duets=new Set()
  let guarded=false
  for(let i=0;i<400;i++){
   const s=room(chapter,'fight',i,{biome,y:5}),b=s.battle
   for(const e of b.enemies)assert.equal(ENEMIES[e.id].biome,biome)
   if(b.enemies.length===3){
    normals.set(b.squad,b.enemies.map(e=>e.id).sort().join(','))
    for(let j=0;j<3;j++){
     assert.equal(b.enemies.filter(e=>intent(s,e).type==='attack').length,2,b.squad)
     b.enemies.forEach(e=>e.step++)
    }
   }else if(b.enemies[0].status.taunt){
    const [guard,support]=b.enemies
    assert.equal(ENEMIES[guard.id].pair,support.id)
    assert(ENEMIES[support.id].support)
    assert.equal(planFor(s,support).ally,0)
    guarded=true
   }
   const elite=room(chapter,'elite',i,{biome,ascension:15,empowered:true}),patrol=elite.battle
   assert(patrol.enemies.every(e=>ENEMIES[e.id].biome===biome))
   if(patrol.enemies.length===1)solos.add(patrol.enemies[0].id)
   else{
    assert.equal(patrol.enemies.length,2)
    duets.add(patrol.squad)
    for(let j=0;j<4;j++){
     assert.equal(patrol.enemies.filter(e=>intent(elite,e).type==='attack').length,1,patrol.squad)
     patrol.enemies.forEach(e=>e.step++)
    }
   }
   if(guarded&&normals.size===2&&solos.size===2&&duets.size)break
  }
  assert(guarded,biome)
  assert.deepEqual([normals.size,new Set(normals.values()).size,solos.size,duets.size],[2,2,2,1],biome)
 }
})
