import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRun,makeMap,act,bossFor,canTarget,targetIndices,ENEMIES,intent} from '../docs/js/engine.mjs'
import {bossPools,newcomers} from '../docs/js/foes.mjs'
import {forecast,planFor} from '../docs/js/forecast.mjs'
import {heroArt,enemyArt} from '../docs/js/art.mjs'

const run=seed=>createRun({runId:'tactics',seed,date:'2026-03-20',hero:'keeper'})
function room(seed,chapter,type){
 const s=run(seed)
 s.act=chapter
 makeMap(s)
 const node=s.map.find(v=>v.y===(type==='boss'?15:8))
 node.type=type
 s.path=[s.map.find(v=>v.next.includes(node.id)).id]
 act(s,{type:'node',id:node.id})
 return s
}
const cache=new Map()
function find(id){
 const def=ENEMIES[id]
 if(!cache.has(id)){
  for(let n=0;n<750&&!cache.has(id);n++){
   const s=room('encounter-'+n,def.act,def.type)
   for(const e of s.battle.enemies)cache.set(e.id,s)
  }
 }
 assert.ok(cache.has(id),id+' не встретился')
 return structuredClone(cache.get(id))
}
function card(s,id,idx=0){
 s.battle.energy=8
 s.battle.hand.unshift({id,uid:s.battle.nextUid++})
 return act(s,{type:'play',index:0,target:idx})
}
const pass=s=>act(s,{type:'end'})

test('У каждого нового противника есть встреча, рисунок и читаемые намерения',()=>{
 assert.ok(Object.keys(ENEMIES).length>=52)
 const images=new Set()
 for(const def of newcomers){
  const s=find(def.id),e=s.battle.enemies.find(v=>v.id===def.id)
  for(const [phase,seq] of [[1,def.seq],[2,def.second]]){
   if(!seq)continue
   e.phase=phase
   for(let i=0;i<seq.length;i++){
    e.step=i
    const plan=intent(s,e)
    assert.ok(plan.label&&plan.desc&&Number.isFinite(plan.value),def.id)
    assert.doesNotMatch(plan.label+plan.desc,/NaN|undefined/)
   }
  }
  images.add(enemyArt(def.id).replaceAll(/av\d+-/g,''))
 }
 assert.equal(images.size,newcomers.length)
 assert.notEqual(heroArt('mech').replaceAll(/av\d+-/g,''),heroArt('keeper').replaceAll(/av\d+-/g,''))
})
test('Выбранный по сиду босс совпадает с вершиной и боем, сохранения v2 оставляют старых боссов',()=>{
 for(let chapter=1;chapter<=3;chapter++){
  const seen=new Set()
  for(let n=0;n<60;n++){
   const s=room('boss-'+n,chapter,'boss')
   const id=bossFor(s)
   assert.equal(s.map.at(-1).bossId,id)
   assert.equal(s.battle.enemies[0].id,id)
   assert.equal(bossFor({...s,path:[],hero:'mech'}),id)
   seen.add(id)
   delete s.version
   makeMap(s)
   assert.equal(s.map.at(-1).bossId,undefined)
   assert.equal(bossFor(s),bossPools[chapter][0])
  }
  assert.deepEqual(seen,new Set(bossPools[chapter]))
 }
})
test('Провокация защищает поддержку от направленных карт и зелий, но площадь поражает обоих',()=>{
 for(const id of ['bodyguard','bastion','mammoth']){
  const s=find(id),b=s.battle,[guard,ally]=b.enemies
  assert.equal(ally.id,ENEMIES[id].pair)
  b.hand=[{id:'strike',uid:55}]
  s.potions=['fire']
  const before=structuredClone(s)
  assert.deepEqual(targetIndices(s),[0])
  assert.equal(forecast(s,0)[1],undefined)
  assert.equal(forecast(s,-1,0)[1],undefined)
  assert.throws(()=>act(s,{type:'play',index:0,target:1}))
  assert.throws(()=>act(s,{type:'potion',index:0,target:1}))
  assert.deepEqual(s,before)
  card(s,'slice')
  assert.ok(ally.hp<ally.maxHp&&guard.hp<guard.maxHp)
  const buff=intent(s,ally)
  pass(s)
  assert.equal(guard.status.str,buff.value)
  guard.hp=1;guard.block=0
  card(s,'strike')
  assert.ok(canTarget(s,1))
  assert.deepEqual(targetIndices(s),[1])
  ally.step=2
  const p=intent(s,ally)
  assert.equal(p.ally,1)
  pass(s)
  assert.equal(ally.hp,ally.maxHp)
 }
})
test('Карманник крадёт только при пробитии. Третье действие — побег без наград',()=>{
 const s=find('pickpocket'),e=s.battle.enemies[0]
 s.gold=42
 s.battle.block=200
 pass(s)
 assert.equal(s.gold,42)
 pass(s)
 assert.equal(s.gold,30)
 assert.equal(e.status.stolen,12)
 assert.equal(intent(s,e).type,'escape')
 const saved=structuredClone(s)
 pass(s)
 assert.equal(s.gold,30)
 assert.equal(s.stats.fights,1)
 assert.equal(s.stats.kills,0)
 assert.deepEqual(s.reward,{cards:[],gold:0,escaped:true})
 saved.battle.enemies[0].hp=1
 card(saved,'strike')
 assert.equal(saved.gold,50+saved.reward.gold)
 assert.equal(saved.reward.recovered,20)
})
test('Мимик просыпается один раз. Голем реагирует на повторы типа',()=>{
 const m=find('mimic')
 card(m,'strike');card(m,'guard');card(m,'guard')
 assert.equal(m.battle.enemies.find(e=>e.id==='mimic').status.str,2)
 const s=find('mirrorGolem'),e=s.battle.enemies[0]
 card(s,'strike')
 assert.equal(e.status.mirror,1)
 card(s,'strike')
 assert.equal(e.block,9)
 card(s,'guard')
 assert.equal(e.status.mirror,2)
 card(s,'guard')
 assert.equal(e.status.str,2)
})
test('Таймер залпа учитывает пропуск. Возрождение отменяет добивание и смерть от яда',()=>{
 const s=find('bombardier'),e=s.battle.enemies.find(e=>e.id==='bombardier')
 s.hp=s.maxHp=999
 s.battle.skip=1
 pass(s)
 assert.equal(e.status.timer,3)
 pass(s);pass(s)
 assert.equal(e.status.timer,1)
 assert.match(intent(s,e).label,/Залп/)
 pass(s)
 assert.equal(e.status.timer,3)
 const r=find('revenant'),z=r.battle.enemies[0]
 z.hp=1;z.status.poison=3
 r.battle.hand=[{id:'strike',uid:33}]
 const preview=forecast(r,0)[0]
 assert.equal(preview.lethal,false)
 assert.equal(preview.damage,0)
 assert.equal(preview.revived,true)
 assert.notEqual(planFor(r,z).type,'poison')
 pass(r)
 assert.equal(z.hp,Math.ceil(z.maxHp*.2))
 assert.equal(z.status.revive,undefined)
})
test('Божественный щит и счётчики брони активируются ровно на нужной карте',()=>{
 const s=find('beetle'),i=s.battle.enemies.findIndex(e=>e.id==='beetle'),e=s.battle.enemies[i]
 card(s,'strike',i)
 assert.equal(e.status.shield,undefined)
 assert.equal(e.hp,e.maxHp)
 card(s,'strike',i)
 assert.ok(e.hp<e.maxHp)
 for(const id of ['magnet','oracle','conductor']){
  const t=find(id),enemy=t.battle.enemies.find(e=>e.id===id),def=ENEMIES[id]
  const move=()=>card(t,def.charge==='attack'?'strike':'guard')
  for(let pos=1;pos<def.limit;pos++)move()
  assert.equal(enemy.block,0)
  assert.equal(enemy.status.shield,undefined)
  move()
  if(id==='oracle')assert.equal(enemy.status.shield,1)
  else assert.equal(enemy.block,def.plating)
 }
})
