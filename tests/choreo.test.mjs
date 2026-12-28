import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,ENEMIES,CARDS,POTIONS} from '../docs/js/engine.mjs'
import {choreography,combatTime,reaction} from '../docs/js/combat-fx.mjs'

const foe=(id,step=0)=>({id,step,hp:200,maxHp:200,status:{},phase:1,scale:1,block:0})
function enter(...enemies){return enterAs('keeper',...enemies)}
function enterAs(hero,...enemies){
 const run=createRun({runId:'combat-motion',seed:'motion-check',hero,date:'2026-03-19'})
 act(run,{type:'node',id:available(run)[0].id})
 run.battle.enemies=enemies.length?enemies:[foe('rat')]
 run.battle.energy=10
 run.battle.status={}
 return run
}
function move(after,action={type:'end'}){
 const before=structuredClone(after)
 const fx=act(after,action)
 const checksum=JSON.stringify({before,after,fx})
 const plan=choreography({before,after,action,fx})
 assert.equal(JSON.stringify({before,after,fx}),checksum)
 const {segments,duration}=plan
 const enemies=segments.filter(q=>q.kind==='enemy')
 const maxTurn=530+1080+Math.max(0,enemies.length-1)*140+
  enemies.reduce((sum,q)=>sum+680+120*Math.max(0,q.swings-1),0)
 assert(Number.isFinite(duration)&&duration>=0&&duration<=maxTurn)
 let cursor=0,previous
 for(const segment of segments){
  const gap=segment.start-cursor
  if(segment.kind==='enemy'&&previous?.kind==='enemy'&&segment.source!==previous.source){
   assert(gap>=110&&gap<=140,'Пауза между врагами '+gap)
  }else assert.equal(gap,0)
  if(segment.kind==='enemy'){
   const extra=Math.max(0,segment.swings-1)
   assert(segment.duration>=560+90*extra&&segment.duration<=680+120*extra)
   assert.deepEqual(segment.timed.map(e=>[e.type,e.target,e.hp,e.block,e.sid]),
                    segment.events.map(e=>[e.type,e.target,e.hp,e.block,e.sid]))
  }
  cursor=segment.start+segment.duration
  previous=segment
  assert(segment.start>=0&&cursor<=duration)
  let time=segment.start
  for(const event of segment.timed){
   assert(event.time>=time&&event.time<=cursor)
   time=event.time
  }
 }
 assert.equal(cursor,duration)
 return {...plan,fx,reaction:reaction(fx)}
}
const play=(s,id,spirit=0)=>{
 s.battle.hand[0]={id,gold:false,uid:200}
 return move(s,{type:'play',index:0,target:0,spirit})
}

test('Враги действуют строго по одному. Каждое попадание в журнале сохраняет шкалу после щита и блока',()=>{
 const s=enter(foe('rat',1),foe('goblin'))
 s.battle.block=2
 Object.assign(s.battle.status,{thorns:3,shield:1})
 const {segments}=move(s)
 const [first,second]=segments.filter(b=>b.kind==='enemy')
 assert.deepEqual([first.source,second.source],[0,1])
 assert.equal(first.swings,2)
 assert.equal(second.swings,1)
 assert(second.start>first.start+first.duration)
 assert(first.duration-second.duration>=90&&first.duration-second.duration<=120)
 const hits=first.timed.filter(e=>e.type==='swing')
 assert(hits[0].time<hits[1].time)
 assert.deepEqual(first.events.filter(e=>e.thorns).map(e=>e.hp),[197,194])
 assert.equal(first.events.filter(e=>e.type==='shield').length,1)
 assert.equal(first.events.find(e=>e.type==='block').block,0)
 assert.equal(first.events.find(e=>e.target==='hero'&&e.type==='damage').hp,s.maxHp-1)
 assert.equal(second.events.find(e=>e.target==='hero'&&e.type==='damage').hp,s.maxHp-8)
 assert.equal(s.hp,s.maxHp-8)
})

test('Убитый ядом враг не начинает замах, второй сохраняет настоящее намерение и адрес проклятия',()=>{
 const s=enter(foe('rat'),foe('imp'))
 Object.assign(s.battle.enemies[0],{hp:2,status:{poison:3}})
 const {segments}=move(s)
 const [a,b]=segments.filter(q=>q.kind==='enemy')
 assert(!a.plan)
 assert.equal(a.swings,0)
 assert.equal(a.events.find(q=>q.type==='poison').hp,0)
 assert.equal(b.plan.type,'curse')
 const curse=b.events.find(q=>q.type==='curse')
 assert.deepEqual([curse.id,curse.target,curse.pile],['blank',1,'discard'])
 assert.equal(s.hp,s.maxHp)
 s.battle.skip=1
 const skip=move(s)
 assert.equal(skip.segments.filter(q=>q.kind==='enemy').length,0)
 assert(skip.fx.some(q=>q.type==='skip'))
})

test('Триплет, 25 урона, фаза босса и победа на 1–5 здоровья запускают разные реакции',()=>{
 const s=enter()
 s.battle.triplets.strike=2
 const triple=play(s,'strike')
 assert.equal(triple.reaction[1],'Золотой триплет!')
 assert(triple.fx.some(q=>q.type==='divine'))
 const boss=enter(foe('lich'))
 boss.potions=['fire']
 boss.battle.enemies[0].hp=105
 const phase=move(boss,{type:'potion',index:0,target:0})
 assert.equal(phase.reaction[1],'Вторая фаза!')
 assert.equal(phase.fx.find(e=>e.type==='curse').pile,'draw')
 const fire=enter()
 fire.potions=['fire']
 const direct=move(fire,{type:'potion',index:0,target:0})
 assert.equal(direct.reaction[1],'Вот это удар!')
 const thin=enter()
 thin.hp=5
 thin.relics.push('rose')
 thin.battle.enemies[0].hp=4
 const win=play(thin,'strike')
 assert.equal(thin.hp,9)
 assert.equal(win.reaction[1],'На тоненького!')
 assert.equal(reaction([{target:'hero',type:'damage',value:25}]),null)
})

test('Пауза при контакте занимает 45 мс внутри такта и пропускается при ускорении и экономии',()=>{
 const before=enter(),action={type:'play',index:0}
 const plan=(...fx)=>choreography({before,action,fx})
 const impact={type:'damage',target:0,value:22,hp:3}
 const simple=plan({...impact,value:21})
 assert.deepEqual(simple.stops,[])
 for(const event of [impact,{...impact,type:'lightning'},{type:'shield',target:0},{type:'triplet',target:'hero'}]){
  const timeline=plan(event)
  const ctx={timeline,speed:1}
  const time=timeline.segments[0].timed[0].time
  assert.deepEqual(timeline.stops,[time])
  assert.equal(combatTime(ctx,time-1),time-1)
  assert.equal(combatTime(ctx,time+45),time)
  assert(combatTime(ctx,time+46)>time)
  assert.equal(combatTime(ctx,time+135),time+135)
  assert.equal(combatTime(ctx,timeline.duration),timeline.duration)
  for(const setting of [{speed:4},{eco:true},{reduced:true}]){
   assert.equal(combatTime({...ctx,...setting},time+10),time+10)
  }
 }
 const both=plan(impact,{...impact,target:1})
 assert.equal(both.stops.length,1)
 assert.equal(both.duration,simple.duration)
})

test('В серии растёт тон каждой молнии, Хрипа и залпа. Две цели одной молнии звучат вместе',()=>{
 const before=enter(foe('rat'),foe('goblin'))
 before.battle.plays=1
 const fx=[
  {type:'lightning',target:0},{type:'lightning',target:1},
  {type:'lightning',target:0},{type:'lightning',target:1},{type:'lightning',target:1}
 ]
 const series=fx=>choreography({before,action:{type:'play',index:0},fx}).segments[0].timed
 assert.deepEqual(series(fx).map(e=>e.combo),[2,2,3,3,4])
 assert.deepEqual(series(fx).map(e=>e.delay||0),[0,0,40,40,80])
 for(const type of ['rattle','salvo']){
  const target=type==='rattle'?'pack':'hero'
  assert.deepEqual(series([{type,target},{type,target}]).map(e=>e.combo),[2,3])
 }
 before.battle.plays=0
 assert.equal(series(fx)[0].combo,1)
})

test('Для каждой карты, каждого зелья и всех фаз противника составляется конечная последовательность',()=>{
 for(const card of Object.keys(CARDS))play(enterAs(CARDS[card].hero==='all'?'keeper':CARDS[card].hero),card)
 for(const id of Object.keys(POTIONS)){
  const s=enterAs(POTIONS[id].hero==='all'?'keeper':POTIONS[id].hero)
  s.potions=[id]
  move(s,{type:'potion',index:0,target:0})
 }
 for(const def of Object.values(ENEMIES)){
  for(const [phase,seq] of [[1,def.seq],[2,def.second]]){
   for(let i=0;i<(seq?.length||0);i++){
    const s=enter({...foe(def.id,i),phase})
    const {segments}=move(s)
    const beat=segments.find(z=>z.kind==='enemy')
    assert(beat.plan)
    if(beat.plan.type==='block')assert.equal(beat.events.find(e=>e.type==='block').block,beat.plan.block)
   }
  }
 }
 const styles=['strike','spark','flask'].map(id=>play(enter(),id).segments[0].arrows[0].style)
 assert.deepEqual(styles,['slash','bolt','flask'])
})

test('Архонт, эхо и триплет не обращают время вспять при чередовании молний и ударов',()=>{
 const s=enter(foe('archon'))
 s.battle.enemies[0].hp=116
 s.battle.status.echo=1
 s.battle.hand[0]={id:'spark',gold:true,uid:300,triplet:true,temp:true}
 const {segments,fx}=move(s,{type:'play',index:0,target:0})
 const health=events=>events.filter(e=>e.hp!==undefined&&e.target===0).map(e=>e.hp)
 const actual=health(fx),shown=health(segments[0].timed)
 assert(actual.length>4)
 assert.deepEqual(shown,actual)
 assert.equal(shown.at(-1),s.battle.enemies[0].hp)
 const paired=enter(foe('slime'),foe('boar'))
 paired.battle.status.evade=1
 const turns=move(paired).segments.filter(e=>e.kind==='enemy')
 assert.equal(turns[0].plan.evaded,true)
 assert(!turns[1].plan.evaded)
 assert.equal(paired.battle.status.vuln,1)
})

test('Охота идёт до замаха. Хрип и Перерождение возвращают Феникса под второй удар',()=>{
 const s=enterAs('pack',foe('rat',1))
 const w=s.battle.pack[0]
 play(s,'feastSpirit')
 const born=play(s,'ashBird').segments[0].timed.find(e=>e.type==='summon')
 assert.equal(born.id,'phoenix')
 assert.notEqual(w.sid,born.sid)
 assert(born.reborn)
 // Первый удар крысы убивает призванного духа независимо от баланса базовых ХП.
 s.battle.pack[0].hp=2
 const {segments}=move(s)
 const opening=segments.find(b=>b.kind==='opening')
 const enemy=segments.find(b=>b.kind==='enemy')
 assert(opening.timed.some(e=>e.type==='hunt'&&e.sid===born.sid))
 assert(opening.timed.some(e=>e.fromSpirit===born.sid&&e.target===0))
 const swings=enemy.timed.filter(e=>e.type==='swing')
 assert.equal(swings.length,2)
 assert(swings.every(e=>e.caught===born.sid))
 const spirits=enemy.timed.filter(e=>e.target==='pack')
 assert.deepEqual(spirits.map(e=>e.type),['intercept','rattle','rebirth','intercept','rattle','depart'])
 assert(spirits.every((e,i)=>e.sid===born.sid&&(i===0||e.time>spirits[i-1].time)))
 assert(spirits[2].time<swings[1].time)
 assert.equal(spirits[2].hp,1)
 assert.equal(s.battle.pack.length,0)
})

test('Прыжки Хрипа привязаны к духам, а не к опустевшим местам в строю',()=>{
 const s=enterAs('pack')
 s.potions=['rivender']
 const born=move(s,{type:'potion',index:0}).segments[0].timed.filter(e=>e.type==='summon')
 assert.deepEqual(born.map(e=>e.id),['wolf','frog'])
 assert(born[0].time<born[1].time)
 play(s,'boneBear')
 const frog=s.battle.pack[2].sid,bear=s.battle.pack[3].sid
 const falseDeath=play(s,'falseDeath',2).segments[0]
 assert.equal(falseDeath.offense,false)
 assert.equal(falseDeath.arrows.length,0)
 assert(!falseDeath.timed.some(e=>e.type==='depart'||e.type==='rebirth'))
 const jump=falseDeath.timed.find(e=>e.type==='jump')
 assert.deepEqual([jump.sid,jump.to],[frog,bear])
 assert.equal(jump.after,s.battle.pack[3].hp)
 const release=play(s,'lastChorus').segments[0]
 assert.equal(release.arrows[0].style,'talons')
 const sequence=release.timed.filter(e=>e.target==='pack')
 assert(sequence.some(e=>e.type==='jump'&&e.sid===frog&&e.to===bear&&e.slot!==2))
 assert(sequence.every((e,i)=>i===0||e.time>sequence[i-1].time))
 assert.equal(release.timed.filter(e=>e.type==='rattle').length,4)
})


test('Три врага, тройной удар, Божественный щит и Шипы имеют отдельные такты, со Стаей и без неё',()=>{
 for(const hero of ['keeper','pack']){
  const s=enterAs(hero,foe('engineer',1),foe('goblin'),foe('imp'))
  Object.assign(s.battle.status,{shield:1,thorns:3})
  s.battle.block=2
  const wolf=s.battle.pack?.[0]
  if(wolf)Object.assign(wolf,{hp:1,reborn:true,spring:2})
  const {segments}=move(s)
  const [triple,single,curse]=segments.filter(b=>b.kind==='enemy')
  assert.deepEqual([triple.swings,single.swings,curse.swings],[3,1,0])
  assert.equal(curse.plan.type,'curse')
  assert(triple.duration-single.duration>=180&&triple.duration-single.duration<=240)
  const hits=triple.timed.filter(e=>e.type==='swing')
  const thorns=triple.timed.filter(e=>e.thorns)
  assert.equal(thorns.length,3)
  assert.equal(hits[0].time,triple.timed.find(e=>e.type==='shield').time)
  for(const [i,hit] of hits.entries()){
   assert(hit.time-hit.windup>=triple.start)
   assert(hit.time+hit.recovery<=triple.start+triple.duration)
   assert(thorns[i].time>hit.time)
   if(i<2){
    assert(hits[i+1].time-hit.time>=140)
    assert(hit.time+hit.recovery<=hits[i+1].time-hits[i+1].windup)
    assert(thorns[i].time<hits[i+1].time)
   }
  }
  if(wolf){
   assert.deepEqual(hits.map(e=>e.caught),[undefined,wolf.sid,wolf.sid])
   const rebirth=triple.timed.find(e=>e.type==='rebirth')
   assert.equal(rebirth.hp,3)
   assert(rebirth.time>hits[1].time&&rebirth.time<hits[2].time)
   assert.equal(triple.timed.find(e=>e.type==='depart').sid,wolf.sid)
   assert.equal(s.battle.pack.length,0)
  }
 }
})

test('Убийство Шипами прерывает серию после реального удара',()=>{
 const s=enter(foe('engineer',1),foe('goblin'))
 s.battle.status.thorns=3
 s.battle.enemies[0].hp=2
 const [first,second]=move(s).segments.filter(q=>q.kind==='enemy')
 assert.equal(first.plan.hits,3)
 assert.equal(first.swings,1)
 assert.equal(first.duration,second.duration)
 assert.equal(first.timed.find(e=>e.thorns).hp,0)
})

test('Базовые атаки и заслоны сохраняют темп героя и выдают свой эффект',()=>{
 const strikes=new Set(),wards=new Set()
 for(const hero of ['keeper','chrono','alchemist','mech','pack','pirate','murloc']){
  const strike=play(enterAs(hero),hero==='keeper'?'strike':hero+'Strike').segments[0]
  assert.equal(strike.duration,320)
  strikes.add(strike.arrows[0].style)
  const s=enterAs(hero)
  s.battle.hand[0]={id:hero==='keeper'?'guard':hero+'Guard',gold:true,uid:209}
  const guard=move(s,{type:'play',index:0}).segments[0]
  assert.equal(guard.duration,230)
  wards.add(guard.timed.find(e=>e.type==='block').wardStyle||'shield')
 }
 assert.deepEqual([...strikes],['slash','clockblade','sickle','wrench','hunter','sabre','trident'])
 assert.deepEqual([...wards],['shield','clock','thorns','plate','paw','bulwark','carapace'])
})

test('Одна вспышка на всю руку при усилении карт и при полном Приливе',()=>{
 const s=enterAs('murloc'),b=s.battle
 const [{timed}]=move(s,{type:'potion',index:0}).segments
 assert.equal(timed.filter(e=>e.type==='tide').length,5)
 assert.deepEqual(timed.filter(e=>e.label).map(e=>e.label),['Усиление +3'])
 b.tide=2
 const [beat]=play(s,'murlocStrike').segments
 assert.deepEqual(beat.timed.filter(e=>e.label).map(e=>e.label),['Прилив!'])
 const ripple=beat.timed.find(e=>e.label)
 assert(ripple.span>0&&ripple.time+ripple.span<=beat.duration)
 b.wave=6
 const enemy=move(s).segments.find(e=>e.kind==='enemy')
 assert.deepEqual(enemy.timed.filter(e=>e.label).map(e=>e.label),['Волна 6'])
})

test('Золотой удар завершает только настоящий бой с боссом, включая Яд и Шипы, без задержки награды',()=>{
 const finalHits=plan=>plan.segments.flatMap(b=>b.timed.filter(e=>e.bossFinish))
 const next=()=>enter({...foe('lich'),hp:1,phase:2})
 for(const method of ['strike','poison','thorns']){
  const run=next()
  run.battle.type='boss'
  if(method==='poison')run.battle.enemies[0].status.poison=3
  if(method==='thorns'){
   run.battle.enemies[0].step=ENEMIES.lich.second.findIndex(v=>/^a/.test(v))
   run.battle.status.thorns=4
  }
  const plan=method==='strike'?play(run,'strike'):move(run)
  const hits=finalHits(plan)
  assert.equal(hits.length,1,method)
  const [hit]=hits
  assert.equal(hit.type,'death')
  assert.equal(hit.target,0)
  assert.deepEqual(plan.stops,[hit.time])
  assert.equal(plan.bossAt,hit.time)
  assert(hit.bossFinish>=200&&hit.bossFinish<=250)
  assert(hit.time+hit.bossFinish<=plan.duration)
  const ordinary=choreography({before:{battle:{type:'fight',hand:[]}},action:{type:method==='strike'?'play':'end'},fx:plan.fx})
  assert.equal(ordinary.duration,plan.duration)
  assert.equal(finalHits(ordinary).length,0)
  assert.deepEqual(ordinary.stops,[])
  const elite=choreography({before:{battle:{type:'elite',hand:[]}},action:{type:method==='strike'?'play':'end'},fx:plan.fx})
  assert.deepEqual(elite.stops,[hit.time])
  assert.equal(elite.bossAt,undefined)
 }
 const phase=next()
 phase.battle.type='boss'
 phase.battle.enemies[0].phase=1
 assert.equal(finalHits(play(phase,'strike')).length,0)
 const revive=next()
 revive.battle.type='boss'
 revive.battle.enemies[0].status.revive=1
 const plan=play(revive,'strike')
 assert(plan.fx.some(v=>v.hp===0))
 assert.equal(finalHits(plan).length,0)
})

test('Авторасход команды. Подписи идут по порядку, ядра и пламя достигают обеих целей до хода врагов',()=>{
 const s=enterAs('pirate',foe('rat'),foe('goblin'))
 Object.assign(s.battle,{attacks:1,doubloons:2,spentDoubloons:2})
 const [opening,next]=move(s).segments
 assert.equal(opening.kind,'opening')
 const cues=opening.timed.filter(e=>e.label)
 assert.deepEqual(cues.map(e=>e.label),['−2 Дубл.','+2 боч.','Залп!','Взрыв бочек!'])
 cues.forEach((e,i)=>{
  assert(e.span>=180&&e.span<=340&&e.time+e.span<=next.start)
  if(i)assert(cues[i-1].time<e.time)
 })
 for(const cue of cues.slice(2)){
  assert.deepEqual(cue.victims,[0,1])
  const impacts=opening.timed.filter(e=>e.type==='damage'&&e.value===cue.value)
  assert.equal(impacts.length,2)
  assert(impacts.every(e=>e.time>cue.time&&e.time<cue.time+cue.span))
 }
})

test('Усиление дронов и получение щита читаются как один импульс',()=>{
 const s=enterAs('mech')
 s.potions=['oil']
 const [{timed}]=move(s,{type:'potion',index:0}).segments
 const cue=timed.find(e=>e.type==='magnet')
 assert.equal(cue.label,'Магнит +2')
 assert(cue.span>=180&&cue.span<=340)
 assert.equal(timed.find(e=>e.type==='divine').time,cue.time)
})

test('Эхо порохового заряда. Даже длинная серия не меняет порядок попаданий и помещается в один такт',()=>{
 const s=enterAs('pirate',foe('rat'),foe('goblin'),foe('barrel'))
 const b=s.battle
 Object.assign(b,{doubloons:11,spentDoubloons:2})
 b.status.echo=1
 b.hand[0]={id:'powderCharge',gold:true,uid:b.nextUid++}
 const {segments,fx}=move(s,{type:'play',index:0})
 const cues=segments[0].timed.filter(e=>e.label)
 assert(cues.length>5)
 assert.equal(cues.filter(e=>e.type==='salvo').length,fx.filter(e=>e.type==='salvo').length)
 assert(cues.every(e=>e.time+e.span<=segments[0].duration))
 assert(segments[0].duration<=530)
})
