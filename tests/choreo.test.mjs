import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,ENEMIES,CARDS,POTIONS} from '../docs/js/engine.mjs'
import {choreography,reaction} from '../docs/js/combat-fx.mjs'

const foe=(id,step=0)=>({id,step,hp:200,maxHp:200,status:{},phase:1,scale:1,block:0})
function enter(...enemies){
 const run=createRun({runId:'combat-motion',seed:'motion-check',hero:'keeper',date:'2026-03-19'})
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
 assert(Number.isFinite(duration)&&duration>=0&&duration<=2200)
 for(const segment of segments){
  assert(segment.start>=0&&segment.start+segment.duration<=duration)
  for(const event of segment.timed){
   assert(event.time>=segment.start&&event.time<=segment.start+segment.duration)
  }
 }
 return {...plan,fx,reaction:reaction(fx)}
}
const play=(s,id)=>{
 s.battle.hand[0]={id,gold:false,uid:200}
 return move(s,{type:'play',index:0,target:0})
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
 assert.equal(first.start+first.duration,second.start)
 for(const step of [first,second])assert(step.duration>=320&&step.duration<=420)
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
 boss.battle.enemies[0].hp=105
 const phase=move(boss,{type:'potion',index:0,target:0})
 assert.equal(phase.reaction[1],'Вторая фаза!')
 assert.equal(phase.fx.find(e=>e.type==='curse').pile,'draw')
 const direct=move(enter(),{type:'potion',index:0,target:0})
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

test('Для каждой карты, каждого зелья и всех фаз противника составляется конечная последовательность',()=>{
 for(const card of Object.keys(CARDS))play(enter(),card)
 for(const id of Object.keys(POTIONS)){
  const s=enter()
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
