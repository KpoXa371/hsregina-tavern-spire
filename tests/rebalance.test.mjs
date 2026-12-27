import test from 'node:test'
import assert from 'node:assert/strict'
import {HEROES,act,cardInfo,encounterPace,intent} from '../docs/js/engine.mjs'
import {battle} from './stress-builds.mjs'

test('Все ступени и классы · одинаковый Архонт и отклонения во II и III актах в пределах 10%',()=>{
 for(const hero in HEROES)for(let ascension=0;ascension<=15;ascension++)for(let act=1;act<=4;act++){
  const pair=encounterPace({hero,ascension,act,version:3})
  if(act===1||act===4)assert.deepEqual(pair,[1,1])
  for(const factor of pair)assert(factor>=.9&&factor<=1.1,hero+' · '+ascension)
 }
})

function use(s,id){
 const b=s.battle
 b.hand=[{id,uid:b.nextUid++}]
 const before=structuredClone(s)
 const info=cardInfo(b.hand[0],s,b.enemies[0])
 assert.deepEqual(s,before)
 act(s,{type:'play',index:0,target:0})
 return info
}
test('Копирование в одном раунде учитывает новый Блок, Яд и Ожог ровно один раз',()=>{
 const keeper=battle('keeper')
 keeper.battle.block=100
 use(keeper,'doubleWall')
 assert.equal(keeper.battle.block,203)
 assert.match(use(keeper,'doubleWall').desc,/Копирует 103 Блока/)
 assert.equal(keeper.battle.block,309)
 const alchemist=battle('alchemist'),target=alchemist.battle.enemies[0]
 target.status.poison=20
 use(alchemist,'catalyst')
 assert.equal(target.status.poison,54)
 use(alchemist,'catalyst')
 assert.equal(target.status.poison,95)
 act(alchemist,{type:'end'})
 const next=target.status.poison
 use(alchemist,'catalyst')
 assert.equal(target.status.poison,(next+7)*2)
 const dragon=battle('dragon'),foe=dragon.battle.enemies[0]
 foe.status.burn=20
 use(dragon,'hotBellows')
 assert.equal(foe.status.burn,45)
 use(dragon,'hotBellows')
 assert.equal(foe.status.burn,75)
})

test('У Звонаря звучащий колокол возвращает щит после разрушения, но не копит бесконечный запас',()=>{
 const s=battle('keeper'),e=s.battle.enemies[0]
 Object.assign(e,{id:'bellringer',phase:2,status:{bellTone:6}})
 assert.equal(intent(s,e).bellShield,1)
 e.status.shield=1
 assert.equal(intent(s,e).bellShield,undefined)
 act(s,{type:'end'})
 assert.equal(e.status.shield,1)
 delete e.status.shield
 assert.equal(intent(s,e).bellShield,1)
})
