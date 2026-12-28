import {biomeFoes} from '../docs/js/biome-foes.mjs'
import {CLASSIC} from '../docs/js/biomes.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRun,makeMap,act,bossFor,canTarget,targetIndices,ENEMIES,intent} from '../docs/js/engine.mjs'
import {bossPools,newcomers,enemyStatuses} from '../docs/js/foes.mjs'
import {terms,battleTerms,statusValue,enemyStatusHint} from '../docs/js/glossary.mjs'
import {forecast,planFor} from '../docs/js/forecast.mjs'
import {heroArt,enemyArt,icon} from '../docs/js/art.mjs'

const run=seed=>createRun({runId:'tactics',seed,date:'2026-03-20',hero:'keeper'})
function room(seed,chapter,type,biome=CLASSIC[chapter-1]){
 const s=run(seed)
 s.act=chapter
 s.biomes=CLASSIC.map((id,i)=>i===chapter-1?biome:id)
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
   const s=room('encounter-'+n,def.act,def.type,def.biome)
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
 for(const def of [...newcomers,...biomeFoes]){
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
 assert.equal(images.size,newcomers.length+biomeFoes.length)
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

const additions=[
 ['vatGuard','yeastMouse','barleyMoth','cupMimic','cloveCrow','taxFerret','sodaGiant','cooper','ledger'],
 ['riveter','windKey','steamCrab','wireAsp','opticDrone','ironHarp','slagOwl','loom','crucible'],
 ['iceSquire','lampKeeper','iceStoat','snowglass','mistHare','throneLynx','lensKnight','falconer','glassQueen']
]

test('В каждом акте появились дуэт, три одиночных врага, две элиты и два босса с неповторяющимися силуэтами',()=>{
 const portraits=new Set()
 const signs=['leadAttack','reserveTax','leadSkill','ventSteam','diveHunt','shardStorm','str','star'].map(icon)
 assert.equal(new Set(signs).size,signs.length)
 for(const [a,ids] of additions.entries()){
  for(const [i,id] of ids.entries()){
   const def=ENEMIES[id]
   assert.equal(def.act,a+1)
   assert.equal(def.type,i<5?'fight':i<7?'elite':'boss')
   assert.equal(!!def.second,i>=7)
   const portrait=enemyArt(id).replaceAll(/av\d+-/g,'')
   assert(!portraits.has(portrait),id)
   assert.doesNotMatch(portrait,/NaN|undefined/)
   portraits.add(portrait)
   const s=find(id)
   const st=s.battle.enemies.find(v=>v.id===id).status
   for(const k of Object.keys(st)){
    assert(terms[k]?.desc&&terms[k].example&&terms[k].icon,id+' '+k)
   }
  }
  const s=find(ids[1]),[guard,ally]=s.battle.enemies
  assert.deepEqual([guard.id,ally.id],ids.slice(0,2))
  assert.deepEqual(targetIndices(s),[0])
  assert.equal(planFor(s,ally).ally,0)
  guard.hp=0
  assert.deepEqual(targetIndices(s),[1])
  assert.equal(planFor(s,ally).ally,1)
 }
})
test('Каждый из шести боссов меняет фазу на половине здоровья. Прогноз по Яду показывает новую серию и приём Возвышения IV',()=>{
 for(const id of additions.flatMap(row=>row.slice(-2))){
  const s=find(id),e=s.battle.enemies[0],def=ENEMIES[id]
  e.scale=1;e.attackLimit=999
  e.hp=201;e.maxHp=400
  e.step=1
  s.hp=s.maxHp=600
  s.ascension=4
  assert.equal(e.phase,1)
  e.status.poison=1
  const projected=planFor(s,e)
  assert.equal(e.phase,1)
  assert(projected.rider,id)
  assert.equal(projected.extras[0].effect,projected.rider.status)
  const turn=pass(s).find(f=>f.type==='enemy')
  assert.equal(e.phase,2)
  assert.equal(e.step,1)
  assert.equal(e.hp,200)
  assert.equal(turn.plan.damage,projected.damage,id)
  assert.equal(turn.plan.hits,projected.hits,id)
  assert.deepEqual(turn.plan.extras,projected.extras,id)
  const [key,val]=Object.entries(def.phaseTraits)[0]
  assert.equal(e.status[key],val,id)
  assert.notDeepEqual(def.seq,def.second)
 }
})
test('Контригра снижает реальный урон каждого усиленного приёма даже при лимите серии',()=>{
 for(const id of additions.flatMap(row=>row.slice(-2))){
  const s=find(id),b=s.battle,e=b.enemies[0],def=ENEMIES[id]
  for(const [phase,seq] of [[1,def.seq],[2,def.second]]){
   e.phase=phase
   if(phase===2)Object.assign(e.status,def.phaseTraits)
   for(const [step,code] of seq.entries()){
    if(!/^[aq]/.test(code)||id==='crucible'&&code[0]!=='q')continue
    e.step=step
    Object.assign(b,{plays:id==='crucible'?0:4,attacks:0,energy:0,openingType:'power'})
    const danger=planFor(s,e)
    Object.assign(b,{plays:2,attacks:1,energy:1,openingType:id==='loom'?'skill':'attack'})
    const countered=planFor(s,e)
    assert(countered.damage<danger.damage,id+' · '+phase+' · '+code)
   }
  }
 }
})
test('Первая карта определяет размах и нить. Зелье не считается, в следующем ходу можно сменить тактику',()=>{
 for(const [id,first,other,k] of [['cooper','strike','guard','leadAttack'],['loom','guard','strike','leadSkill']]){
  const s=find(id),e=s.battle.enemies[0]
  e.scale=1
  s.potions=['fire']
  const high=intent(s,e).damage
  act(s,{type:'potion',index:0,target:0})
  assert.equal(intent(s,e).damage,high)
  const wrong=structuredClone(s)
  card(wrong,other);card(wrong,first)
  assert.equal(intent(wrong,0).damage,high)
  card(s,first);card(s,other)
  assert.equal(intent(s,0).damage,high-e.status[k])
  pass(s)
  assert.equal(s.battle.openingType,undefined)
  e.step=0
  assert.equal(intent(s,e).damage,high)
 }
})
test('Порог энергии, охота, осколки и пар сразу меняют замах, урон после «Конца хода» совпадает',()=>{
 for(const id of ['ledger','crucible','falconer','glassQueen']){
  const s=find(id),b=s.battle,e=b.enemies[0]
  Object.assign(e,{scale:1,attackLimit:99,hp:500,maxHp:500})
  s.hp=s.maxHp=600
  if(id==='crucible')e.step=3
  const initial=planFor(s,e).damage
  if(id==='ledger'){
   b.energy=0
   assert.equal(intent(s,e).damage,initial+5)
   b.energy=1
   assert.equal(intent(s,e).damage,initial)
  }
  if(id==='crucible'){
   card(s,'strike');assert.equal(intent(s,e).damage,initial-10)
   card(s,'guard');card(s,'strike');assert.equal(intent(s,e).damage,initial-20)
  }
  if(id==='falconer'){
   card(s,'guard');assert.equal(intent(s,e).damage,initial)
   card(s,'strike');assert.equal(intent(s,e).damage,initial-6)
  }
  if(id==='glassQueen'){
   for(let i=1;i<=5;i++){
    card(s,'guard')
    assert.equal(intent(s,e).damage,initial+5*Math.max(0,Math.min(2,i-2)))
   }
  }
  const plan=planFor(s,e)
  assert.equal(pass(s).find(v=>v.type==='enemy').plan.damage,plan.damage,id)
 }
})

const districts=[
 ['corkKnight','flagTotem','bottleImp','fuseGoblin','tavernBailiff','cellarOgre','dealer'],
 ['slagHound','coilPilot','reagentGolem','sparkLeech','manaDiver','rackWarden','smelter'],
 ['iceHerald','frostMage','bellBat','sleetCat','winterDame','avalanche','bellringer']
]
test('В каждом классическом биоме шесть боссов и новые тактические пары. Старая вершина остаётся на карте',()=>{
 assert.equal(Object.keys(ENEMIES).length,164)
 assert.equal(ENEMIES.prism.type,'companion')
 assert.equal(Object.values(ENEMIES).filter(e=>e.type==='boss').length,27)
 for(const [actIx,row] of districts.entries()){
  const chapter=actIx+1
  assert.equal(bossPools[chapter].length,6)
  for(const [i,id] of row.entries()){
   assert.equal(ENEMIES[id].act,chapter)
   assert.equal(ENEMIES[id].type,i<4?'fight':i<6?'elite':'boss')
  }
  const s=find(row[6])
  s.map.at(-1).bossId=bossPools[chapter][1]
  assert.equal(bossFor(structuredClone(s)),s.map.at(-1).bossId)
 }
 const prev=find('bellringer')
 prev.ascension=15
 prev.map.at(-1).bossId='oracle'
 prev.phase='map';prev.floor=15
 makeMap(prev)
 assert.notEqual(bossFor(prev),'oracle')
 assert.equal(prev.map[0].bossId,bossFor(prev))
})
test('Щит союзнику. Смена цели после гибели провокатора, пропуск хода и отсутствие лишней Силы',()=>{
 for(const [id,partner] of districts){
  const s=find(id),b=s.battle,[guard,ally]=b.enemies
  assert.equal(ally.id,partner)
  assert.deepEqual(targetIndices(s),[0])
  ally.step=ENEMIES[ally.id].seq.indexOf('g1')
  const shown=planFor(s,ally)
  assert.equal(shown.gift,'shield')
  assert.equal(shown.symbol,'shield')
  assert.equal(shown.ally,0)
  const solo=structuredClone(s)
  solo.battle.enemies[0].hp=0
  assert.equal(planFor(solo,solo.battle.enemies[1]).ally,1)
  pass(solo)
  assert.equal(solo.battle.enemies[1].status.shield,1)
  const shields=guard.status.shield||0
  b.skip=1
  pass(s)
  assert.equal(guard.status.shield||0,shields)
  const fx=pass(s)
  assert.equal(guard.status.shield,shields+1)
  assert(!guard.status.str)
  assert(fx.some(f=>f.type==='divine'&&f.target===0))
 }
})
test('Крупье учитывает только потраченную энергию. Перетасовка сохраняет каждую карту и добавляет один Скам',()=>{
 const s=find('dealer'),b=s.battle,e=b.enemies[0]
 card(s,'haymaker')
 assert.equal(e.block,6)
 b.status.nextFree=1
 card(s,'fervor')
 assert.equal(e.block,6)
 assert.equal(b.energy,8)
 const before=[...b.draw,...b.discard].map(c=>c.uid)
 e.hp=Math.floor(e.maxHp/2)+1
 e.block=0
 b.hand.unshift({id:'dagger',uid:b.nextUid++})
 const pred=forecast(s,0)[0],copy=structuredClone(s)
 assert.equal(pred.phase,2)
 assert.equal(e.phase,1)
 for(const state of [s,copy])act(state,{type:'play',index:0,target:0})
 assert.deepEqual(copy,s)
 assert.equal(e.hp,pred.remaining)
 assert.deepEqual(b.draw.filter(c=>c.id!=='scam').map(c=>c.uid).sort(),before.sort())
 assert.equal(b.draw.filter(c=>c.id==='scam').length,1)
 assert.equal(b.discard.length,1)
})
test('Пресс реагирует на повторы типа, ограничен девятью зарядами и сбрасывает жар только после удара',()=>{
 const s=find('smelter'),b=s.battle,e=b.enemies[0]
 e.phase=2
 e.step=1
 card(s,'guard')
 card(s,'strike')
 assert.equal(e.status.storedHeat,undefined)
 card(s,'strike')
 assert.equal(e.status.storedHeat,3)
 assert.equal(e.block,8)
 card(s,'mantle')
 card(s,'strike')
 assert.equal(e.status.storedHeat,3)
 for(let i=0;i<5;i++)card(s,'guard')
 assert.equal(e.status.storedHeat,9)
 pass(s)
 assert.equal(e.status.storedHeat,9)
 assert.equal(e.status.pressDie,undefined)
 e.scale=1
 assert.equal(planFor(s,e).damage,28)
 const events=pass(s)
 assert.equal(events.find(x=>x.type==='enemy').plan.damage,28)
 assert.equal(e.status.storedHeat,undefined)
})
test('Для тишины нужны навык и атака. Вторая фаза от Яда даёт щит, если звон не остановили',()=>{
 const s=find('bellringer'),e=s.battle.enemies[0]
 e.hp=Math.ceil(e.maxHp/2)+1
 e.status.poison=3
 e.scale=1
 Object.assign(s,{hp:600,maxHp:600})
 const active=structuredClone(s)
 const plan=planFor(s,e)
 assert.equal(plan.damage,14)
 assert.equal(plan.bellShield,1)
 pass(s)
 assert.equal(s.hp,600-28)
 assert.equal(e.phase,2)
 assert.equal(e.status.shield,1)
 const boss=active.battle.enemies[0]
 card(active,'guard');card(active,'strike')
 assert.equal(planFor(active,boss).damage,8)
 assert.equal(planFor(active,boss).bellShield,undefined)
 pass(active)
 assert.equal(boss.status.shield,undefined)
})
test('Урон новых элит, колокола, подрывника и охотников меняется в плане до нажатия «Конец хода»',()=>{
 for(const id of ['bottleImp','cellarOgre','sparkLeech','manaDiver','bellBat','sleetCat','winterDame','avalanche','rackWarden','fuseGoblin']){
  const s=find(id),b=s.battle,e=b.enemies.find(t=>t.id===id),st=e.status
  b.enemies=[e]
  Object.assign(e,{step:ENEMIES[id].seq.findIndex(x=>x.startsWith(st.shortFuse?'q':'a')),scale:1,hp:500,maxHp:500,attackLimit:99})
  s.hp=s.maxHp=999
  b.energy=3
  const p=planFor(s,e)
  if(st.bottleTax)act(s,{type:'potion',index:0})
  if(st.drainCell){b.energy=1;act(s,{type:'play',index:(b.hand.push({id:'strike',uid:b.nextUid++})-1),target:0})}
  if(st.bellTone||st.unguarded)card(s,'guard')
  if(st.shortFuse||st.bellTone)card(s,'strike')
  const latest=planFor(s,e)
  assert.ok(latest.damage<p.damage,id)
  const fx=pass(s)
  assert.equal(fx.find(f=>f.type==='enemy').plan.damage,latest.damage,id)
 }
})
test('Общие подсказки статусов не привязаны к одному противнику и не содержат кодов стойки',()=>{
 for(const [key,,desc] of enemyStatuses){
  assert.equal(terms[key].desc,desc)
  assert.ok(terms[key].example?.trim(),key)
  assert.doesNotMatch(desc+' '+terms[key].example,/рыси|шаман|крупье|дуэлянт|голем|оракул|телохранител|навык добора|[12] —/i,key)
 }
 assert.equal(terms.unguarded.desc,'Враг наносит больше урона каждым ударом, если за этот ход вы не сыграли ни одной карты типа „Навык“.')
 assert.equal(terms.unguarded.example,'Чтобы закрыть брешь и убрать бонус урона врага, сыграйте любую карту с типом „Навык“ — даже если она не даёт Блок, а просто берёт карты.')
})
test('Открытая брешь на двух разных врагах закрывается даже картой без Блока',()=>{
 for(const id of ['cellarOgre','sleetCat']){
  const s=find(id),b=s.battle,e=b.enemies.find(v=>v.id===id)
  const hint=()=>enemyStatusHint('unguarded',e.status.unguarded,b)
  assert.match(hint(),/Брешь открыта/)
  const before=b.block
  card(s,'raffle')
  assert.equal(b.block,before)
  assert.equal(b.skills,1)
  assert.match(hint(),/Брешь закрыта/)
  assert.equal(statusValue('unguarded',e.status.unguarded),id==='cellarOgre'?4:6)
 }
})
test('Тип карты в подсказке совпадает с запомненной картой. Талант и смена хода сбрасывают только пресс',()=>{
 for(const [id,key] of [['mirrorGolem','mirror'],['smelter','pressDie']]){
  const s=find(id),e=s.battle.enemies[0]
  const label=()=>statusValue(key,e.status[key])
  card(s,'strike')
  assert.equal(label(),'Атака')
  assert.match(enemyStatusHint(key,e.status[key],s.battle),/сыграть Навык/)
  card(s,'mantle')
  assert.equal(label(),id==='smelter'?'':'Атака')
  card(s,'guard')
  assert.equal(label(),'Навык')
  assert.match(enemyStatusHint(key,e.status[key],s.battle),/сыграть Атаку/)
  pass(s)
  assert.equal(label(),id==='smelter'?'':'Навык')
 }
})
test('Все новые боевые правила есть в словаре, активные статусы имеют примеры и иконки',()=>{
 for(const id of districts.flat()){
  const s=find(id),enemy=s.battle.enemies.find(e=>e.id===id)
  if(id==='smelter'){card(s,'guard');card(s,'guard')}
  const notes=battleTerms(s)
  for(const key in enemy.status){
   const t=terms[key]
   assert.ok(t.name&&t.desc&&t.example&&t.icon,key)
   assert(notes.statuses.some(row=>row.values.some(([v])=>v===key)),key)
  }
 }
})

test('Восемь новых боссов · Яд переводит во вторую фазу до первого особого приёма IV',()=>{
 for(const def of biomeFoes.filter(v=>v.type==='boss')){
  const s=find(def.id),e=s.battle.enemies[0]
  s.ascension=4
  s.hp=s.maxHp=500
  e.hp=Math.floor(e.maxHp/2)+1
  e.status.poison=1
  const projected=planFor(s,e)
  assert.ok(projected.rider,def.id)
  assert.equal(e.phase,1)
  const turn=pass(s).find(f=>f.type==='enemy')
  assert.equal(e.phase,2)
  assert.notDeepEqual(def.seq,def.second,def.id)
  for(const field of ['damage','hits','extras'])assert.deepEqual(turn.plan[field],projected[field],def.id)
 }
})

test('Контригра у каждого нового босса отражается в намерениях и статусах',()=>{
 for(const [id,prepare,respond] of [
  ['tideQueen',s=>{s.battle.energy=0},s=>{s.battle.energy=1}],
  ['leviathan',s=>{s.battle.enemies[0].step=3},s=>{s.battle.attacks=2}],
  ['briarDuchess',s=>{s.potions=['fire']},s=>{s.potions=[]}],
  ['goldSmith',s=>{s.battle.openingType='attack'},s=>{s.battle.openingType='skill'}]
 ]){
  const s=find(id),e=s.battle.enemies[0]
  prepare(s)
  const before=planFor(s,e)
  respond(s)
  assert.ok(before.damage>planFor(s,e).damage,id)
 }
 const hunter=find('orchidHunter')
 hunter.battle.block=500
 pass(hunter)
 assert.equal(hunter.battle.enemies[0].status.str,2)
 card(hunter,'strike')
 pass(hunter)
 assert.equal(hunter.battle.enemies[0].status.str,2)
 const phoenix=find('emberPhoenix'),e=phoenix.battle.enemies[0]
 e.phase=2
 e.hp=1
 phoenix.battle.hand=[{id:'strike',uid:phoenix.battle.nextUid++}]
 assert.equal(forecast(phoenix,0)[0].revived,true)
 act(phoenix,{type:'play',index:0,target:0})
 assert.equal(e.status.revive,undefined)
 assert.equal(e.hp,Math.ceil(e.maxHp/5))
 const judge=find('inkJudge')
 card(judge,'strike')
 assert.equal(judge.battle.enemies[0].block,0)
 card(judge,'haymaker')
 assert.equal(judge.battle.enemies[0].block,8)
 const reader=find('lastReader')
 card(reader,'strike')
 card(reader,'guard')
 card(reader,'strike')
 assert.equal(reader.battle.enemies[0].block,0)
 card(reader,'strike')
 assert.equal(reader.battle.enemies[0].block,9)
})
