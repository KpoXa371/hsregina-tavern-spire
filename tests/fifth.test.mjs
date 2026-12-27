import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,cardInfo,CARDS,RELICS,intent} from '../docs/js/engine.mjs'
import {forecast,planFor} from '../docs/js/forecast.mjs'
import {cardBranches,relicBranches} from '../docs/js/synergy.mjs'
import {fifthBuilds,fifthCards,fifthGear} from '../docs/js/fifth.mjs'
import {cardTerms,textTerms,terms} from '../docs/js/glossary.mjs'
import {cardArt,relicArt} from '../docs/js/art.mjs'
import {cardLore,relicLore} from '../docs/js/lore.mjs'

const foe=()=>({id:'rat',status:{},hp:2000,maxHp:2000,block:0,phase:1,step:0,scale:1})
function start(hero){
 const s=createRun({hero,seed:'fifth',runId:'tavern-v',date:'2026-12-27'})
 act(s,{type:'node',id:available(s)[0].id})
 const b=s.battle
 b.enemies=[foe()]
 b.hand=[]
 b.energy=50
 return s
}
const deal=(s,...ids)=>s.battle.hand=ids.map(id=>({id,uid:s.battle.nextUid++}))
const play=(s,index=0,target=0)=>act(s,{type:'play',index,target})
function cast(s,id,target=0){
 s.battle.hand.unshift({id,uid:s.battle.nextUid++})
 return play(s,0,target)
}

test('Пятые ветки · драфт, личные аксессуары, глоссарий, лор и оригинальные иллюстрации',()=>{
 assert.equal(Object.keys(fifthBuilds).length,6)
 const arts=new Set()
 const art=svg=>{
   const normalized=svg.replaceAll(/av\d+-/g,'av-')
   assert(!arts.has(normalized))
   assert.doesNotMatch(normalized,/undefined|NaN|url\(#@/)
   arts.add(normalized)
 }
 for(const [hero,build,rows] of fifthCards){
   assert.equal(rows.length,6)
   const gear=fifthGear.find(row=>row[4]===build)[0]
   assert.equal(RELICS[gear].set,hero)
   assert.equal(RELICS[gear].tier,'small')
   assert(relicLore[gear].length>12)
   assert(textTerms(RELICS[gear].desc).length)
   assert(relicBranches(gear,hero).includes(build))
   art(relicArt(gear))
   const defs=rows.map(([id])=>CARDS[id])
   assert.deepEqual(new Set(defs.map(c=>c.rarity)),new Set(['common','rare','epic','legendary']))
   assert.equal(defs.filter(c=>c.rarity==='legendary'&&!c.unlock&&!c.token).length,1)
   for(const c of defs){
     assert(cardLore[c.id].length>12)
     assert(cardBranches(c.id,hero).includes(build))
     for(const key of cardTerms(c,hero))assert(terms[key]?.example,c.id+' '+key)
     art(cardArt(c.id))
   }
 }
 assert.equal(arts.size,42)
})

test('У всех 36 карт работают ★, Триплет, повтор, живые числа и независимый прогноз',()=>{
 for(const [hero,,rows] of fifthCards)for(const [id] of rows){
   const basic=cardInfo(id),star=cardInfo({id,gold:true})
   assert(basic.cost!==star.cost||basic.desc!==star.desc,id)
   for(const upgrade of [{},{gold:true},{gold:true,triplet:true}]){
     const s=start(hero),b=s.battle,e=b.enemies[0]
     const [c]=deal(s,id,'strike','guard','gem')
     Object.assign(c,upgrade)
     b.status.str=4;b.status.dex=2;b.status.duplicate=1
     e.status={vuln:2,shield:1,poison:5};e.block=11
     const snapshot=structuredClone(s)
     const view=cardInfo(c,s,e)
     const brief=view.briefParts.map(p=>p.text).join('')
     assert(brief.length>1&&brief.length<=38,id+' '+brief)
     assert.doesNotMatch(view.desc+brief,/undefined|NaN|Infinity|#|%|\.\./,id)
     const prediction=forecast(s,0,-1,0)[0]
     assert.deepEqual(s,snapshot,id)
     play(s)
     assert.equal(e.hp,prediction.remaining,id)
   }
 }
})

test('Полный заказ · один раз за ход, метка за каждое имя, скидка до конца хода',()=>{
 const s=start('keeper'),b=s.battle
 deal(s,'guard','guard','strike')
 cast(s,'tableRap');cast(s,'extraSeat')
 assert.equal(b.status.inspiration,1)
 cast(s,'singAlong')
 assert.equal(b.status.inspiration,4)
 assert.equal(b.triplets.guard,1)
 assert.equal(b.triplets.strike,1)
 assert.equal(cardInfo(b.hand[0],s).cost,0)
 assert.equal(cardInfo('tableRap',s).briefParts[0].text,'20')
 cast(s,'singAlong')
 assert.equal(b.status.inspiration,6)
 assert.equal(b.triplets.guard,1)
 const savedCard=b.hand[0]
 act(s,{type:'end'})
 assert.equal(cardInfo(savedCard,s).cost,1)
})

test('Парадокс · копия, повтор атаки, Удвоение и Эхо учитываются по одному разу',()=>{
 const s=start('chrono'),b=s.battle
 deal(s,'chronoGuard')
 cast(s,'clockTrace');cast(s,'doubleTake')
 assert.equal(b.status.paradox,2)
 assert.equal(b.block,10)
 cast(s,'mirrorPage')
 assert.equal(b.status.paradox,3)
 assert(b.hand.some(c=>c.temp&&c.id==='doubleTake'&&cardInfo(c,s).cost===0))
 b.status.echo=1;b.status.duplicate=1
 const hp=b.enemies[0].hp
 assert.match(cardInfo('rewoundDart',s).desc,/17 → 20 → 23 → 26/)
 cast(s,'rewoundDart')
 assert.equal(b.status.paradox,6)
 assert.equal(b.enemies[0].hp,hp-17-20-23-26)
})

test('Мутаген · снятие щита, броня, отравление, Шипы, перегонка Самоцветов',()=>{
 const s=start('alchemist'),b=s.battle,e=b.enemies[0]
 e.status.shield=1;e.block=7
 assert.equal(cardInfo('acidTip',s).briefParts.findLast(p=>p.change===1).text,'8')
 cast(s,'acidTip')
 assert(!e.status.shield);assert.equal(e.block,0);assert.equal(e.hp,1995)
 e.status.poison=3
 cast(s,'glassThorns')
 act(s,{type:'end'})
 assert.equal(e.hp,1995-4-5)
 assert.equal(e.status.corrosion,2)
 deal(s,'gem')
 cast(s,'rubyAlembic')
 assert.equal(e.status.corrosion,4)
 assert.equal(b.exhaust.filter(c=>c.id==='gem').length,2)
 e.hp=6
 assert.equal(planFor(s,e).type,'poison')
})

test('Микроботы · каждый вылет от вытеснения, разборки и перегрузки усиливает следующий',()=>{
 const s=start('mech'),b=s.battle,e=b.enemies[0]
 b.drones=Array.from({length:5},()=>({type:'shield',power:3}))
 cast(s,'sparkNest')
 assert.equal(b.block,3);assert.equal(e.hp,1999);assert.equal(b.status.microbots,2)
 cast(s,'swarmCutter')
 assert.equal(b.drones.length,4);assert.equal(e.hp,1999-13-2)
 assert.equal(b.status.overheat,1);assert.equal(b.status.microbots,3)
 cast(s,'orbitDump')
 assert.equal(b.drones.length,4);assert.equal(e.hp,1999-13-2-3-4)
 assert.equal(b.status.microbots,5)
})

test('Курган · Ложная смерть без следа, Феникс оставляет два, духи возвращаются в порядке гибели',()=>{
 const s=start('pack'),b=s.battle
 cast(s,'falseDeath')
 assert(!b.status.barrow)
 cast(s,'ashBird')
 cast(s,'lastChorus')
 assert.equal(b.status.barrow,2)
 assert.equal(b.pack[0].kind,'phoenix')
 cast(s,'feastSpirit')
 assert.equal(b.status.barrow,3)
 cast(s,'tracksHome')
 assert.equal(b.pack.at(-1).kind,'phoenix')
 assert(b.pack.at(-1).bonus>=3)
 cast(s,'ancientHunt')
 assert.deepEqual(b.pack.slice(-2).map(d=>[d.kind,d.gold]),[['phoenix',true],['phoenix',true]])
 assert.match(cardInfo('burialHill',s).desc,/12 Блока/)
})

test('Метка · одна цель, каждый удар и залп оплачены, урон намерения и добивания точны',()=>{
 const s=start('pirate'),b=s.battle,e=b.enemies[0]
 b.enemies.push(foe())
 cast(s,'watchBill',1)
 assert.equal(intent(s,1).damage,4)
 cast(s,'watchBill',0)
 assert.equal(intent(s,1).damage,6)
 assert.equal(intent(s,0).damage,4)
 cast(s,'bloodPrice')
 const coins=b.doubloons,guard=b.block
 cast(s,'doubleCross')
 assert.equal(b.doubloons,coins+3)
 assert.equal(b.block,guard+4)
 b.doubloons=2
 cast(s,'powderCharge')
 assert.equal(b.doubloons,2)
 assert.equal(b.block,guard+4+2+2+3)
 assert.match(cardInfo('lastVerdict',s,e).desc,/36 урона/)
 e.hp=1000
 assert.match(cardInfo('lastVerdict',s,e).desc,/54 урона/)
 cast(s,'lastVerdict')
 assert.equal(e.hp,946)
})

test('Премия за Чёрную метку оплачивает следом идущий Залп в рамках той же карты',()=>{
 const s=start('pirate'),b=s.battle,e=b.enemies[0]
 b.doubloons=1;e.status.blackMark=1
 const [c]=deal(s,'powderCharge')
 const before=structuredClone(s)
 const view=cardInfo(c,s)
 assert.match(view.desc,/Тратит 2 Дублона.*Залп наносит всем 7/)
 assert.match(view.briefParts.map(p=>p.text).join(''),/1 залп за 2 Дублона/)
 assert.deepEqual(s,before)
 play(s)
 assert.equal(b.salvos,1)
 assert.equal(e.hp,2000-6-7)
 assert.equal(b.doubloons,2)
})
