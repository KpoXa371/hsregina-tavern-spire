import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,cardInfo,CARDS,RELICS,HEROES,POTIONS,pool,classLoot,potionPool} from '../docs/js/engine.mjs'
import {defenseForecast,forecast} from '../docs/js/forecast.mjs'
import {cardBranches,relicBranches,heroBuilds} from '../docs/js/synergy.mjs'
import {dragonBuilds,dragonGear,dragonBrews,retained} from '../docs/js/dragon.mjs'
import {cardTerms,textTerms,terms} from '../docs/js/glossary.mjs'
import {cardArt,relicArt,potionArt} from '../docs/js/art.mjs'
import {cardLore,relicLore} from '../docs/js/lore.mjs'

const foe=()=>({id:'rat',status:{},hp:2000,maxHp:2000,block:0,phase:1,step:0,scale:1})
const run=(opts={})=>createRun({hero:'dragon',seed:'fitil',runId:'tavern-dragon',date:'2026-12-27',...opts})
function battle(...gear){
 const s=run()
 s.relics.push(...gear)
 act(s,{type:'node',id:available(s)[0].id})
 const b=s.battle
 b.enemies=[foe()]
 b.hand=[]
 b.energy=12
 return s
}
const deal=(s,...ids)=>s.battle.hand=ids.map(id=>({id,uid:s.battle.nextUid++}))
const play=(s,index=0,target=0)=>act(s,{type:'play',index,target})
function cast(s,id,gold=false,target=0){
 s.battle.hand.unshift({id,uid:s.battle.nextUid++,gold})
 return play(s,0,target)
}
function drink(s,id){
 s.potions=[id]
 const effects=act(s,{type:'potion',index:0})
 assert.deepEqual(s.potions,[])
 return effects
}
const end=s=>act(s,{type:'end'})
const dragonCards=Object.values(CARDS).filter(c=>c.hero==='dragon')
const dragons=s=>pool(s,'legendary').filter(c=>c.hero==='dragon')
const snapshot=obj=>JSON.parse(JSON.stringify(obj))

test('Фитиль · две базовые карты, пять направлений и седьмая легендарная за победу',()=>{
 const s=run()
 assert.equal(HEROES.dragon.name,'Владыка Драконов и Пламени')
 assert.deepEqual(s.deck.map(c=>c.id),[...Array(4).fill('dragonStrike'),...Array(3).fill('dragonGuard'),'drakeCall','shedScale','nestEgg'])
 assert.deepEqual(s.relics,['nestHeart'])
 assert.deepEqual(s.potions,['fireTea'])
 assert.equal(dragonCards.length,66)
 assert.equal(dragonCards.filter(c=>c.basic&&c.token).length,2)
 const builds=new Set(Object.keys(dragonBuilds))
 assert.equal(builds.size,5)
 assert.deepEqual(new Set(heroBuilds.dragon),builds)
 assert.deepEqual(new Set(dragons(s).map(c=>c.build)),builds)
 assert.equal(dragons(s).length,8)
 assert.equal(dragons(run({unlocks:['dragon']})).length,9)
 assert.equal(CARDS.firstDragon.unlock,'dragon')
 assert(dragons(run({mode:'daily'})).some(c=>c.id==='firstDragon'))
 const art=new Set()
 for(const c of dragonCards){
   if(!c.basic)assert(cardBranches(c.id,'dragon').includes(c.build),c.id)
   assert(cardLore[c.id]?.length>12,c.id)
   const image=cardArt(c.id).replaceAll(/av\d+-/g,'av-')
   assert(!art.has(image),c.id);art.add(image)
   for(const k of cardTerms(c,'dragon'))assert(terms[k]?.example&&terms[k].icon,c.id+' '+k)
   assert(cardTerms(c,'dragon').includes('forms'))
   assert.equal(cardTerms(c,'dragon').includes('mature'),retained(c.id)||c.ops.some(([key])=>key==='incubate'),c.id)
 }
})

test('У каждого зелья и личной реликвии есть значок, описание и правильный пул героя',()=>{
 const art=new Set()
 for(const [tier,gear] of Object.entries(dragonGear)){
   for(const [id] of gear){
     const relic=RELICS[id]
     assert.equal(relic.set,'dragon')
     assert.equal(relic.tier,tier)
     if(tier!=='starter')assert(relicBranches(id,'dragon').includes(relic.build))
     assert(relicLore[id]?.length>10)
     assert(textTerms(relic.desc).length)
     const image=relicArt(id).replaceAll(/av\d+-/g,'av-')
     assert(!art.has(image),id);art.add(image)
     for(const hero of Object.keys(HEROES))assert.equal(classLoot({hero}).includes(id),hero==='dragon'&&tier==='normal')
   }
 }
 assert.equal(art.size,8)
 assert.equal(dragonBrews.length,4)
 for(const [id] of dragonBrews){
   assert.equal(POTIONS[id].hero,'dragon')
   assert(textTerms(POTIONS[id].desc).length)
   const image=potionArt(id).replaceAll(/av\d+-/g,'av-')
   assert(!art.has(image),id);art.add(image)
   for(const hero of Object.keys(HEROES))assert.equal(potionPool({hero}).includes(id),hero==='dragon')
 }
})

test('Все обычные и золотые карты · прогноз двух целей, Повтор, сохранение и чистота cardInfo',()=>{
 for(const def of dragonCards){
   const basic=cardInfo(def.id),star=cardInfo({id:def.id,gold:true})
   assert(basic.cost!==star.cost||basic.desc!==star.desc,def.id)
   for(const gold of [false,true]){
     const s=battle('choirHorn','emberCradle'),b=s.battle
     b.enemies.push(foe())
     Object.assign(b.enemies[0].status,{burn:3,vuln:2,str:2})
     b.enemies[0].block=4
     b.enemies[1].status.shield=1
     Object.assign(b.status,{str:3,weak:2,dex:2,duplicate:1,echo:1})
     const [c]=deal(s,def.id,'oldCoin','nestEgg')
     c.gold=gold
     if(retained(def.id))c.age=2
     const before=structuredClone(s)
     const info=cardInfo(c,s,b.enemies[0])
     assert(info.briefParts?.length,def.id)
     const short=info.briefParts.map(p=>p.text).join('')
     assert.doesNotMatch(short+info.desc,/undefined|NaN|Infinity|#|\.\./,def.id)
     assert(short.length<=(def.ops.some(([op])=>op==='rendWing')?54:38),def.id)
     const predicted=forecast(s,0,-1,0)
     assert.deepEqual(s,before,def.id)
     const reload=snapshot(s)
     assert.deepEqual(play(s),play(reload),def.id)
     assert.deepEqual(snapshot(s),snapshot(reload),def.id)
     assert.equal(predicted[0].remaining,b.enemies[0].hp,def.id)
     assert.equal(predicted[1].remaining,b.enemies[1].hp,def.id)
   }
 }
})
test('Облики · Пламя усиливает удар, Чешуя укрепляет защиту, три переключения дают щит и энергию',()=>{
 const s=battle(),b=s.battle,e=b.enemies[0]
 assert.equal(b.form,'fire')
 assert.equal(cardInfo('dragonStrike',s).briefParts[0].text,'8')
 cast(s,'dragonStrike')
 assert.equal(e.hp,1992);assert.equal(e.status.burn,1)
 cast(s,'shedScale')
 assert.equal(b.block,CARDS.shedScale.ops[0][1]+6);assert.equal(b.form,'scale')
 assert.equal(cardInfo('dragonGuard',s).briefParts[0].text,'7')
 cast(s,'dragonGuard')
 assert.equal(b.block,CARDS.shedScale.ops[0][1]+6+7)
 cast(s,'flipWing')
 assert.equal(b.form,'fire');assert.equal(b.breathMeter,2)
 const energy=b.energy
 const fx=cast(s,'flipWing')
 assert.equal(b.status.shield,1);assert.equal(b.energy,energy)
 assert.equal(b.shifts,3);assert.equal(b.breathMeter,0);assert.equal(b.form,'scale')
 assert.equal(e.hp,1992-8-2);assert(!e.status.burn)
 assert(fx.some(f=>f.type==='relic'&&f.id==='nestHeart'))
 assert(fx.some(f=>f.type==='aspect'&&f.id==='scale'))
 assert(fx.some(f=>f.type==='breath'))
})

test('Дыхание · Клич и поворот делят счётчик. Прямой вызов не расходует его',()=>{
 const s=battle(),b=s.battle,e=b.enemies[0]
 b.enemies.push(foe())
 cast(s,'galeNote')
 cast(s,'coalShower')
 cast(s,'hotBellows')
 assert.equal(b.breathMeter,1)
 const burn=2*CARDS.coalShower.ops[0][1]+CARDS.hotBellows.ops[0][1]
 assert.deepEqual(b.enemies.map(t=>t.status.burn),[burn,burn])
 b.enemies[1].status.shield=1
 cast(s,'smokeRing')
 assert.equal(b.breathMeter,1)
 const breath=11+2*(burn+CARDS.smokeRing.ops[0][1])
 assert.deepEqual(b.enemies.map(t=>t.hp),[2000-2-breath,1998])
 assert(b.enemies.every(t=>!t.status.burn&&!t.status.shield))
 cast(s,'flipWing')
 const events=cast(s,'hushPups')
 assert.equal(events.filter(f=>f.type==='breath').length,1)
 assert.equal(b.breathMeter,0)
 assert.equal(b.cries,2)
 assert.equal(e.hp,2000-2-breath-8)
 assert(cardInfo('rumbleHall',s).desc.includes((CARDS.rumbleHall.ops[0][1]+2*2)+' урона'))
 assert(cardInfo('loopWing',s).desc.includes((CARDS.loopWing.ops[0][1]+3)+' урона'))
})

test('Повтор клича снаряжением и талантом ограничен тремя. Щипцы и Свисток срабатывают раз за ход',()=>{
 const s=battle('choirHorn','emberCradle','coalTong','roarPipe'),b=s.battle,e=b.enemies[0]
 assert.equal(b.status.choirDrake,1)
 assert.equal(b.status.smolder,7)
 cast(s,'twinThroat',true)
 const first=cast(s,'galeNote')
 assert.equal(b.cries,3)
 assert.equal(b.block,4)
 assert.equal(e.hp,2000-6-11-6);assert.equal(e.status.burn,7)
 assert.equal(first.filter(f=>f.id==='coalTong'&&f.type==='relic').length,1)
 cast(s,'galeNote')
 assert.equal(b.cries,6)
 assert.equal(b.block,4+3) // Свисток и первая вспышка четырёх Ожогов
 assert.equal(e.hp,2000-23-6-11-14)
 end(s)
 const second=cast(s,'galeNote')
 for(const id of ['coalTong','roarPipe'])assert.equal(second.filter(f=>f.id===id&&f.type==='relic').length,1)
})

test('Попутный ветер и Колокол срабатывают раз за ход, Рубиновая пряжка оставляет Резерв',()=>{
 const s=battle('skyBell','rubyClasp'),b=s.battle
 assert.equal(b.block,12)
 assert.equal(b.status.reserve,7)
 cast(s,'tailWind',true)
 const energy=b.energy
 cast(s,'flipWing')
 assert.equal(b.hand.length,3);assert.equal(b.energy,energy)
 assert.equal(b.block,22)
 cast(s,'flipWing')
 assert.equal(b.hand.length,4);assert.equal(b.energy,energy-1)
 assert.equal(b.block,22)
 end(s)
 assert.equal(b.block,7)
 const fx=cast(s,'flipWing')
 assert.equal(fx.filter(f=>f.type==='relic'&&f.id==='skyBell').length,1)
})

test('Выдержка · карты остаются в руке и растут до трёх раз. Розыгрыш сбрасывает возраст',()=>{
 const s=battle('goldStraw'),b=s.battle,e=b.enemies[0]
 cast(s,'goldNest')
 const [egg,coin,bank,flight]=deal(s,'nestEgg','oldCoin','agedGold','vaultFlight','dragonGuard')
 b.draw=Array.from({length:15},()=>({id:'dragonGuard',uid:b.nextUid++}))
 const before=structuredClone(s)
 assert(defenseForecast(s).defended)
 assert.deepEqual(s,before)
 const fx=end(s)
 assert(fx.some(f=>f.type==='relic'&&f.id==='goldStraw'))
 assert(fx.some(f=>f.type==='block'&&f.value===4*CARDS.goldNest.ops[0][1]+6))
 assert.deepEqual(b.hand.slice(0,4).map(c=>c.id),['nestEgg','oldCoin','agedGold','vaultFlight'])
 assert.equal(b.hand.length,9)
 assert(b.discard.some(c=>c.id==='dragonGuard'))
 assert.equal(cardInfo(bank,s).cost,1)
 assert.equal(cardInfo(flight,s).cost,2)
 assert.equal(cardInfo(egg,s).briefParts[0].text,String(CARDS.nestEgg.ops[0][1]+6+2))
 assert.equal(cardInfo(coin,s).briefParts[0].text,String(CARDS.oldCoin.ops[0][1]+5))
 drink(s,'nestMilk')
 assert.equal(b.block,12)
 cast(s,'hotVault',true)
 assert(b.hand.slice(0,4).every(c=>c.age===3))
 assert.equal(b.hand.length,10)
 assert.equal(cardInfo(flight,s).cost,0)
 assert.equal(cardInfo(bank,s).cost,0)
 const info=cardInfo(flight,s)
 const aged=CARDS.vaultFlight.ops[0][1]+3*10+2
 assert(info.parts.some(p=>p.text===String(aged)&&p.change===1))
 const startHp=e.hp
 play(s,b.hand.indexOf(flight))
 assert.equal(e.hp,startHp-aged)
 assert.equal(flight.age,undefined)
 assert.equal(b.discard.at(-1),flight)
 assert.equal(cardInfo(flight,s).cost,3)
})

test('Удержание не превышает лимит руки даже при десяти картах с Выдержкой',()=>{
 const s=battle(),b=s.battle
 const hand=deal(s,...Array(10).fill('nestEgg'))
 const draw=b.draw.length
 end(s)
 assert.deepEqual(b.hand.map(c=>c.uid),hand.map(c=>c.uid))
 assert.equal(b.draw.length,draw)
 assert(b.hand.every(c=>c.age===1))
})

test('Зелья · чаша переключает Облик, эхо даёт два клича, вспышка подрывает Ожог во всех актах',()=>{
 for(const actNumber of [1,2,3,4]){
   const s=battle(),b=s.battle
   s.act=actNumber
   const e=b.enemies[0]
   drink(s,'fireTea')
   assert.equal(e.status.burn,5);assert.equal(b.shifts,1)
   assert.equal(b.breathMeter,1);assert.equal(b.block,6)
   const extra=7*(actNumber-1)
   drink(s,'echoWine')
   assert.equal(b.block,16+3*actNumber);assert.equal(b.cries,2)
   assert.equal(b.breathMeter,0);assert.equal(b.hand.length,1)
   assert.equal(e.hp,2000-8-10-extra)
   drink(s,'sunFlask')
   assert.equal(e.hp,2000-18-28-2*extra)
   assert.equal(b.block,16+3*actNumber) // Блок за Ожог не повторяется в том же ходу
   assert(!e.status.burn)
 }
})

test('Алое Крыло · снимает защиту, уменьшает Силу без ухода в минус и добивает с учётом Блока',()=>{
 const s=battle(),b=s.battle,e=b.enemies[0]
 b.block=11;e.block=30;e.status.shield=2;e.status.str=5
 cast(s,'glareWing')
 assert.equal(e.hp,2000-CARDS.glareWing.ops[2][1]-2)
 assert.equal(e.block,0);assert(!e.status.shield)
 assert.equal(e.status.str,3)
 e.hp=1000
 const [c]=deal(s,'crimsonSky')
 const info=cardInfo(c,s,e)
 const damage=2*(CARDS.crimsonSky.ops[1][1]+Math.floor(b.block/2))+2
 assert(info.desc.includes(damage+' урона'))
 assert(info.parts.some(p=>p.change===1&&p.text===String(damage)))
 assert.equal(forecast(s,0)[0].damage,damage)
 play(s)
 assert.equal(e.hp,1000-damage);assert(!e.status.str)
})

test('Повторная атака пересчитывает Ожог, смену Облика и пересечение порога половины ХП',()=>{
 const fire=CARDS.fireTongue.ops[0][1]+2,turn=CARDS.turnTail.ops[0][1],dive=CARDS.cliffDrop.ops[0][1]
 for(const [id,expected] of [
   ['fireTongue',[fire,fire+CARDS.fireTongue.ops[1][1]+1]],
   ['turnTail',[turn+2,turn]],
   ['cliffDrop',[dive+2,2*dive+2]]
 ]){
   const s=battle(),b=s.battle,e=b.enemies[0]
   e.hp=109;e.maxHp=200
   b.status.echo=1
   const [c]=deal(s,id)
   const before=structuredClone(s)
   const v=cardInfo(c,s,e)
   assert.deepEqual(s,before)
   const fx=play(s)
   const hits=id==='fireTongue'?expected.flatMap(damage=>[damage,CARDS.fireTongue.ops[2][1]]):expected
   assert.deepEqual(fx.filter(f=>f.target===0&&f.type==='damage').map(f=>f.value),hits,id)
   assert(v.desc.includes(expected.join(' → ')),v.desc)
 }
})
