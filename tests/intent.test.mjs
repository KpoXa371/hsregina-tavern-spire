import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,intent,ENEMIES} from '../docs/js/engine.mjs'
import {readyEnemy} from '../docs/js/foes.mjs'
import {planFor} from '../docs/js/forecast.mjs'
import {terms,intentTerms,battleTerms} from '../docs/js/glossary.mjs'

function combat(id,ascension=4){
 const s=createRun({hero:'keeper',seed:'intent',runId:'intent',ascension,date:'2026-12-27'})
 act(s,{type:'node',id:'a1f1x0'})
 const def=ENEMIES[id]
 const e={id,hp:def.hp,maxHp:def.hp,scale:1,step:0,phase:1,block:0,status:{}}
 readyEnemy(e,def)
 s.act=def.act
 Object.assign(s.battle,{enemies:[e],status:{},block:0})
 return {s,b:s.battle,e}
}

test('Адмирал и Карманник показывают только доступные монеты и сохраняют дополнительные эффекты',()=>{
 for(const [id,max] of [['corsair',10],['pickpocket',12]]){
  const {s,b,e}=combat(id,7)
  const rider=id==='corsair'?'vuln':'block'
  if(id==='pickpocket')e.step=1
  for(const amount of [100,4,1,0]){
   s.gold=amount
   const before=structuredClone(s)
   const p=planFor(s,e),coins=Math.min(max,amount)
   assert.equal(p.steal,coins)
   assert.equal(p.mainLabel,String(p.damage))
   assert.deepEqual(p.extras.map(v=>v.effect),amount?['gold',rider]:[rider])
   if(amount){
    assert.equal(p.extras[0].value,coins)
    assert.match(p.extras[0].label,/Кража .*монет/)
    assert.ok(p.desc.includes('украдёт '+coins+' '+(amount===1?'монету':amount===4?'монеты':'монет')+'.'))
   }else assert.doesNotMatch(p.desc+p.label,/монет|кража/i)
   const tags=intentTerms(p,e,b)
   assert.equal(tags.includes('stolen'),!!amount)
   assert.ok(tags.includes(rider)&&tags.includes('block')&&tags.includes('hit'))
   assert.deepEqual(battleTerms(s).foes[0].plan,p)
   assert.deepEqual(s,before)
  }
 }
})

test('Хорёк с таможни. Кража и бонус за потраченную энергию видны одновременно, защита сохраняет монеты',()=>{
 const {s,b,e}=combat('taxFerret',0)
 s.gold=12
 const pending=planFor(s,e)
 assert.deepEqual(pending.extras,[{effect:'gold',label:'Кража 12 монет',value:12}])
 assert(intentTerms(pending,e,b).includes('reserveTax'))
 assert(intentTerms(pending,e,b).includes('stolen'))
 b.energy=0
 const strike=planFor(s,e)
 assert.equal(strike.damage,pending.damage+5)
 const defended=structuredClone(s)
 defended.battle.block=strike.damage
 act(defended,{type:'end'})
 assert.equal(defended.gold,12)
 act(s,{type:'end'})
 assert.equal(s.gold,0)
 assert.equal(e.status.stolen,12)
 e.hp=1
 b.hand=[{id:'strike',uid:b.nextUid++}]
 act(s,{type:'play',index:0,target:0})
 assert.equal(s.reward.recovered,21)
})

test('Один непоглощённый урон запускает кражу, полный Блок или Божественный щит сохраняет золото',()=>{
 for(const defense of ['partial','block','shield']){
  const {s,b,e}=combat('corsair')
  const p=planFor(s,e),gold=s.gold
  if(defense==='shield')b.status.shield=1
  else b.block=p.damage-Number(defense==='partial')
  const action=act(s,{type:'end'}).find(f=>f.type==='enemy')
  assert.deepEqual(action.plan.extras,p.extras)
  assert.equal(gold-s.gold,defense==='partial'?10:0)
  assert.equal(b.status.vuln,1)
  assert.equal(s.log.some(line=>line.includes('Кража 10 монет · Уязвимость 1')),true)
 }
})

test('Звонарь показывает оба эффекта и теряет только щит при остановке звона',()=>{
 const {s,b,e}=combat('bellringer')
 e.phase=2
 const before=planFor(s,e)
 assert.equal(before.mainLabel,'14×2')
 assert.deepEqual(before.extras.map(({effect,value})=>[effect,value]),[['shield',1],['weak',2]])
 for(const key of ['pair','shield','weak','bellTone'])assert.ok(intentTerms(before,e,b).includes(key))
 b.attacks=b.skills=1
 const quiet=planFor(s,e)
 assert.deepEqual(quiet.extras.map(v=>v.effect),['weak'])
 assert.equal(quiet.mainLabel,'8×2')
 assert.ok(!intentTerms(quiet,e,b).includes('shield'))
 e.status.poison=e.hp
 const poisoned=planFor(s,e)
 assert.equal(poisoned.type,'poison')
 assert.deepEqual(poisoned.extras,[])
 b.skip=1
 const skip=planFor(s,e)
 assert.equal(skip.type,'skip')
 assert.deepEqual(skip.extras,[])
 assert.deepEqual(intentTerms(skip,e,b),['extra'])
})

test('Все фазы и серии противников дают полные подписи и теги реальных эффектов',()=>{
 const names={block:'Блок',weak:'Слабость',vuln:'Уязвимость',str:'Сила',poison:'Яд',shield:'Божественный щит',gold:'Кража'}
 const seen=new Set()
 for(const def of Object.values(ENEMIES)){
  const {s,b,e}=combat(def.id,15)
  for(const [phase,script] of [[1,def.seq],[2,def.second]]){
   if(!script)continue
   e.phase=phase
   // У обычных врагов цикл дополнительных приёмов длится четыре действия.
   for(e.step=0;e.step<script.length*4;e.step++){
    const p=planFor(s,e),tags=intentTerms(p,e,b)
    const hint=def.id+' '+phase+' '+e.step
    assert.equal(p.label,intent(s,e).label,hint)
    assert.doesNotMatch(p.label+p.desc,/мон\.|· (?:Бл|Сл|Уяз|Сил) |Щит\+|undefined|NaN/,hint)
    assert.ok(tags.length&&tags.every(k=>terms[k]?.desc&&terms[k].example),hint)
    assert.equal(new Set(tags).size,tags.length,hint)
    if(p.gift||p.status)assert.ok(tags.includes(p.gift||p.status),hint)
    if(p.card)assert.ok(tags.includes('discard')&&tags.includes(p.card==='scam'?'curse':'status'),hint)
    if(p.rider)assert.ok(p.extras.some(v=>v.effect===p.rider.status&&v.value===p.rider.value),hint)
    for(const {effect,label,value} of p.extras){
     seen.add(effect)
     assert.ok(label.includes(names[effect])&&label.includes(String(value)),hint)
     assert.ok(p.label.includes(label)&&tags.includes(effect==='gold'?'stolen':effect),hint)
    }
   }
  }
 }
 assert.deepEqual(seen,new Set(Object.keys(names)))
})
