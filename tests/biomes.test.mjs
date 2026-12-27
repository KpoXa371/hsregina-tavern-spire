import test from 'node:test'
import assert from 'node:assert/strict'
import {BIOMES,biomeKeys,biomeFor,biomeId,biomeScale} from '../docs/js/biomes.mjs'
import {ENEMIES,HEROES,MAP_LAYOUT,act,available,bossFor,createRun,encounterPace,enemyTuning,intent,makeMap} from '../docs/js/engine.mjs'
import {daily} from '../docs/js/records.mjs'

const regions=['cellar','forge','citadel','harbor','greenhouse','hearth','library']
const chapters=[1,2,3]
const run=(seed,options={})=>createRun({hero:'keeper',seed,...options})
const reload=s=>JSON.parse(JSON.stringify(s))

function stage(seed,chapter,ascension=0){
 const s=run(seed,{ascension})
 s.act=chapter
 makeMap(s)
 return s
}
function enter(s,node){
 s.path=[s.map.find(n=>n.next.includes(node.id)).id]
 s.totalFloor=(s.act-1)*15+node.y-1
 s.floor=node.y-1
 act(s,{type:'node',id:node.id})
 return s.battle.enemies
}

test('Сид задаёт три разных биома независимо от героя, гостинца и Возвышения. IV акт всегда в Зале',()=>{
 assert.equal(MAP_LAYOUT,6)
 assert.deepEqual(new Set(biomeKeys),new Set(regions))
 // Фиксируем изолированный поток seed + "/biomes".
 assert.deepEqual(run('isles/9').biomes,['citadel','library','harbor'])
 const seen=chapters.map(()=>new Set())
 for(let i=0;i<100;i++){
  const seed='isles/'+i,s=run(seed)
  assert.equal(s.layout,6)
  assert.equal(s.biomes.length,3)
  assert.equal(new Set(s.biomes).size,3)
  assert.deepEqual(run(seed,{hero:'dragon',ascension:15,roadGift:true}).biomes,s.biomes)
  const copy=reload(s)
  for(const chapter of chapters){
   const biome=biomeFor(copy,chapter)
   assert.equal(biome.id,s.biomes[chapter-1])
   seen[chapter-1].add(biome.id)
  }
  assert.equal(biomeId(s,4),'vault')
  assert.equal(bossFor(s,4),'archon')
 }
 for(const ids of seen)assert.deepEqual(ids,new Set(regions))
})

test('У разных участников Забега дня один маршрут и те же боссы во всех актах',async()=>{
 const {dailyHero:hero,dailySeed:seed,date}=await daily('2026-12-27')
 const options={hero,date,mode:'daily'}
 const a=run(seed,{...options,runId:'one'}),b=run(seed,{...options,runId:'two',ascension:15})
 assert.deepEqual(a.biomes,run(seed).biomes)
 assert.deepEqual(a.biomes,b.biomes)
 for(const chapter of chapters){
  a.act=b.act=chapter
  makeMap(a);makeMap(b)
  assert.deepEqual(a.map,b.map)
  assert.equal(ENEMIES[bossFor(a)].biome,a.biomes[chapter-1])
 }
})

test('Сохранение v5.3.1 без biomes сохраняет раскладку 5, старых боссов и классический маршрут',()=>{
 // Снимки комнат до ротации. Каждая группа — один этаж слева направо.
 const rooms=[
  'fff/sf?/rs??/?fff/eff/frf/s?f?/efff/sef/fef/??f/sef?/fee/rr/b',
  'fff/ffff/srf/fff/?fef/f?r?/r?f/fere/eff/fer/?ef?/f?er/efs/rr/b',
  'ffff/fff/ff?/fff/sfe/srf/?fs/?fs/fffe/fe?/rf?/e?f/feee/rr/b'
 ]
 const old=run('isles/9',{ascension:13})
 delete old.biomes
 old.layout=5
 delete old.map
 let s=reload(old)
 for(const chapter of chapters){
  assert.equal(s.act,chapter)
  assert.equal(biomeId(s),regions[chapter-1])
  if(chapter===1)makeMap(s)
  const nodes=Array.from({length:15},(_,j)=>s.map.filter(n=>n.y===j+1)
   .map(n=>n.type==='event'?'?':n.type[0]).join('')).join('/')
  assert.equal(nodes,rooms[chapter-1])
  assert.ok(!s.map.some(n=>n.hazard))
  const id=['dealer','midnight','glassQueen'][chapter-1]
  assert.equal(s.map.at(-1).bossId,id)
  const [e]=enter(s,s.map.at(-1))
  assert.equal(e.id,id)
  assert.equal(e.support,undefined)
  if(chapter===3)break
  defeat(s)
  s=reload(s)
  act(s,{type:'leave'})
  assert.equal(s.layout,5)
  assert.ok(!('biomes' in s))
 }
})

test('У старого похода остаются коэффициенты v5.3.1 для всех героев на 0, V, X, XV',()=>{
 const original={
  keeper:[[.989,.949],[.94,.914],[.986,.943],[1.01,.98]],
  chrono:[[.982,.963],[.92,.919],[.952,.951],[1,.966]],
  alchemist:[[1.007,.966],[1.035,.989],[.9,.9],[.9,.9]],
  mech:[[.989,1.077],[1.085,1.044],[1.1,1.072],[1.1,1.1]],
  pack:[[.935,.926],[.946,.94],[.97,.952],[.99,.969]],
  pirate:[[1.093,1.055],[1.1,1.1],[.975,.937],[.997,.961]],
  dragon:[[1.066,1.041],[1.093,1.047],[1.07,1.015],[1.092,1.038]]
 }
 for(const hero of Object.keys(HEROES))for(const act of [1,2,3,4])for(const ascension of [0,5,10,15]){
  const old={version:3,layout:5,hero,act,ascension}
  assert.deepEqual(encounterPace(old),act===1||act===4?[1,1]:original[hero][ascension/5])
 }
})

test('Каждый биом встречается в I–III. Враги всех рангов берутся из его пула и масштабируются по акту',()=>{
 for(const def of Object.values(ENEMIES)){
  assert.equal(def.homeAct,def.act)
  assert.equal(def.homeAct,def.biome==='vault'?4:BIOMES[def.biome].homeAct)
  assert.deepEqual(biomeScale(def,def.homeAct),{hp:1,damage:1,support:1})
  if(def.biome==='vault')continue
  const [early,mid,late]=chapters.map(n=>biomeScale(def,n))
  for(const k of ['hp','damage','support'])assert.ok(early[k]<mid[k]&&mid[k]<late[k],def.id+' '+k)
 }
 for(const chapter of chapters){
  const found=new Set()
  for(let i=0;i<100&&found.size<7;i++){
   const s=stage('isles/'+i,chapter),id=biomeId(s)
   if(found.has(id))continue
   found.add(id)
   for(const type of ['fight','elite','boss']){
    const node=s.map.find(n=>n.type===type&&n.y>=5)
    const group=enter(reload(s),node)
    assert.ok(group.length>0&&group.length<=3)
    const [health,damage]=encounterPace(s)
    const regular=type==='fight'
    for(const enemy of group){
     const def=ENEMIES[enemy.id],scale=biomeScale(def,chapter)
     assert.equal(def.biome,id)
     assert.equal(def.type,type)
     if(type==='boss')assert.equal(enemy.id,node.bossId)
     const share=group.length===3?.45:group.length===2?(regular?.68:.66):1
     const power=group.length===3?.47:group.length===2?(regular?.72:.70):1
     const hp=enemyTuning.hp[chapter-1]*health*scale.hp*def.hp*[2,2.4,2.55][chapter-1]*share
     const hit=enemyTuning.damage[chapter-1]*damage*scale.damage*power*(def.id==='bouncer'?.85:1)*[2.2,2.65,2.85][chapter-1]
     assert.equal(enemy.maxHp,Math.round(hp),def.id)
     assert.ok(Math.abs(enemy.scale-hit)<1e-10,def.id)
     assert.equal(enemy.support??1,scale.support)
    }
   }
  }
  assert.deepEqual(found,new Set(regions))
 }
})

test('Страж и сигнальщик в каждом акте. Фактические Блок, лечение, урон и Сила совпадают с намерениями',()=>{
 for(const [chapter,seed,armor,heal,str] of [[1,14,7,7,1],[2,40,11,12,2],[3,69,15,17,3]]){
  const s=stage('dock/'+seed,chapter)
  s.hp=s.maxHp=150 // Лимит удара по маленькому запасу ХП не скрывает рост урона.
  const [guard,lamp]=enter(s,s.map.find(n=>n.y===8))
  assert.deepEqual([guard.id,lamp.id],['wharfGuard','fogLamp'])
  guard.hp-=20
  lamp.step=2
  assert.equal(intent(s,guard).block,armor)
  assert.equal(intent(s,lamp).value,heal)
  act(s,{type:'end'})
  assert.equal(guard.block,armor)
  assert.equal(guard.hp,guard.maxHp-20+heal)
  const attack=intent(s,guard)
  assert.equal(attack.damage,Math.min(guard.attackLimit,Math.round(12*guard.scale)))
  assert.equal(intent(s,lamp).value,str)
  act(s,{type:'end'})
  assert.equal(s.hp,s.maxHp-attack.damage)
  assert.equal(guard.status.str,str)
 }
})

test('При переходе во вторую фазу Меха-Барон получает Блок, Лич получает щиты по текущему акту',()=>{
 for(const [id,seeds,expected] of [['baron',[35,78,38],[12,20,28]],['lich',[21,16,72],[1,1,2]]]){
  for(const [i,n] of seeds.entries()){
   const s=stage('crown/'+n,i+1)
   const [e]=enter(s,s.map.at(-1))
   assert.equal(e.id,id)
   e.hp=Math.floor(e.maxHp/2)+1
   s.potions=['fire']
   act(s,{type:'potion',index:0,target:0})
   assert.equal(e.phase,2)
   assert.equal(id==='baron'?e.block:e.status.shield,expected[i])
  }
 }
})

function defeat(s){
 Object.assign(s.battle.enemies[0],{hp:1,phase:2,status:{},block:0})
 s.potions=['fire']
 act(s,{type:'potion',index:0,target:0})
}

test('XV. У каждого из семи биомов два разных босса своей вершины, включая перезагрузку между боями',()=>{
 const tested=new Set()
 for(let n=0;n<100&&tested.size<7;n++){
  const s=stage('isles/'+n,3,15),id=s.biomes[2]
  if(tested.has(id))continue
  tested.add(id)
  const [first]=enter(s,s.map.at(-1))
  assert.equal(ENEMIES[first.id].biome,id)
  s.hp=22
  defeat(s)
  const back=reload(s)
  makeMap(back)
  assert.deepEqual(back.map,s.map)
  assert.equal(available(back).length,1)
  const [next]=available(back)
  assert.equal(next.y,16)
  act(back,{type:'node',id:next.id})
  assert.equal(back.hp,22)
  const second=back.battle.enemies[0]
  assert.notEqual(second.id,first.id)
  assert.equal(second.id,next.bossId)
  assert.equal(ENEMIES[second.id].biome,id)
  defeat(back)
  assert.ok(back.won)
  assert.equal(back.totalFloor,46)
 }
 assert.deepEqual(tested,new Set(regions))
})
