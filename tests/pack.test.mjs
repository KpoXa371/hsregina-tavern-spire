import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRun,act,available,canPlay,cardInfo,CARDS,RELICS,HEROES,POTIONS,intent} from '../docs/js/engine.mjs'
import {spirits,echoFactor,huntPower,leaps,spiritPower,spiritInfo} from '../docs/js/pack.mjs'
import {forecast} from '../docs/js/forecast.mjs'
import {cardTerms,terms} from '../docs/js/glossary.mjs'
import {spiritLore,cardLore,relicLore} from '../docs/js/lore.mjs'
const enter=(relics=[])=>{
 const s=createRun({hero:'pack',seed:'lantern',date:'2026-12-26',runId:'pack-check'})
 s.relics.push(...relics)
 act(s,{type:'node',id:available(s)[0].id})
 const b=s.battle
 b.enemies=[{id:'goblin',hp:10000,maxHp:10000,status:{},scale:1,step:0,phase:1,block:0}]
 b.hand=[];b.energy=12
 return s
}
const equip=(s,id,gold=false)=>s.battle.hand.unshift({id,gold,uid:s.battle.nextUid++})
const play=(s,id,spirit=0,gold=false)=>{
 equip(s,id,gold)
 return act(s,{type:'play',index:0,spirit,target:0})
}
const end=s=>act(s,{type:'end'})
const drink=s=>{s.potions=['rivender'];return act(s,{type:'potion',index:0})}
const roundTrip=s=>JSON.parse(JSON.stringify(s))
test('Пятая школа. 75 карт, 5 ветвей, персональные предметы и открываемые записи',()=>{
 assert.equal(HEROES.pack.deck.length,10)
 const cards=Object.values(CARDS).filter(c=>c.hero==='pack')
 assert.equal(cards.length,75)
 const branches=cards.filter(c=>!c.basic)
 assert.equal(branches.length,73)
 assert(branches.every(c=>c.build))
 assert.equal(new Set(branches.map(c=>c.build)).size,5)
 for(const c of cards){
  assert(cardLore[c.id]?.length>16)
  for(const key of cardTerms(c,'pack'))assert(terms[key]?.example)
 }
 const pack=Object.values(RELICS).filter(v=>v.set==='pack')
 assert.equal(pack.length,11)
 for(const v of pack)assert(relicLore[v.id].length>12)
 assert.equal(POTIONS.rivender.hero,'pack')
 assert.deepEqual(Object.keys(spirits).sort(),Object.keys(spiritLore).sort())
})
test('Щит, один перехват, Хрип перед Блоком, прямой урон проходит мимо зверя',()=>{
 const s=enter(),b=s.battle,wolf=b.pack[0]
 play(s,'boneBear')
 b.status.shield=1;b.status.bleed=2
 const before=s.hp
 end(s)
 assert.equal(s.hp,before-2)
 assert.equal(wolf.hp,spirits.wolf.hp)
 assert(!b.rattles)
 b.enemies[0].step=2;b.enemies[0].scale=2
 const damage=intent(s,0).damage
 const effects=end(s)
 assert.equal(effects.filter(e=>e.type==='intercept').length,1)
 assert.equal(s.hp,before-3-(damage-spirits.wolf.hp-4))
 assert.equal(b.pack[0].hp,spirits.bear.hp)
 assert.equal(b.status.packPower,2)
 assert.equal(b.rattles,1)
})
test('Первый Хрип раунда даёт ровно одну вспышку фонаря, повторный Хрип не расходует жизнь',()=>{
 const s=enter(),b=s.battle
 play(s,'rebirth')
 play(s,'echoAltar')
 play(s,'echoAltar')
 play(s,'echoAltar')
 assert.equal(echoFactor(b),3)
 const fx=play(s,'falseDeath',0,true)
 assert.equal(fx.filter(f=>f.id==='soulLantern').length,1)
 assert.equal(b.rattles,6)
 assert.equal(b.block,4)
 assert.equal(b.pack[0].reborn,true)
 assert.equal(b.status.packPower,7)
 play(s,'soulChime')
 assert.equal(b.block,4)
 end(s)
 play(s,'falseDeath')
 assert.equal(b.block,4)
})
test('Подрыв Феникса и второй удар. Воскрешение сохраняет место, повторно метка не выдаётся',()=>{
 const s=enter(),b=s.battle
 play(s,'ashBird')
 const bird=b.pack[1]
 b.enemies.push(structuredClone(b.enemies[0]))
 const fx=play(s,'feastSpirit',1)
 assert.equal(b.pack[1],bird)
 assert.equal(bird.hp,1)
 assert(!bird.reborn)
 assert(fx.some(e=>e.type==='rebirth'))
 assert.equal(b.energy,13)
 assert.equal(b.hand.length,2)
 for(const e of b.enemies)assert.equal(e.hp,10000-spirits.phoenix.power)
 play(s,'feastSpirit',1)
 assert.equal(b.pack.length,1)
 play(s,'spiritRecall')
 const gold=b.pack[1]
 assert(gold.gold&&gold.reborn)
 assert.equal(gold.hp,spirits.phoenix.hp*2)
 assert.equal(spiritPower(b,gold),spirits.phoenix.power*2+b.status.packPower)
})
test('Прыжки передаются однократно, а Эхо повторяет родной Хрип. Рост будущих духов',()=>{
 const s=enter(),b=s.battle
 play(s,'packLeader')
 play(s,'echoAltar')
 play(s,'leapSpirit')
 play(s,'boneBear')
 const [wolf,frog,bear]=b.pack
 const hp=bear.hp
 const fx=play(s,'falseDeath',1)
 assert.equal(fx.find(e=>e.type==='jump').to,bear.sid)
 assert.equal(bear.hp,hp+2*spirits.frog.power)
 assert.equal(leaps(bear),2)
 play(s,'falseDeath',2)
 assert.equal(leaps(frog),3)
 assert.equal(leaps(bear),0)
 assert.equal(b.status.thorns,4)
 assert.equal(b.rattles,6)
 assert.equal(b.growth,6)
 assert.equal(wolf.bonus,0)
 play(s,'ghostWolf')
 assert.equal(b.pack[3].hp,spirits.wolf.hp+6)
 assert.equal(huntPower(b,b.pack[3])-huntPower(b,wolf),6)
 for(let i=1;i<=8;i++){
   b.energy=3
   play(s,'deathChoir')
   assert.equal(b.pack.reduce((total,d)=>total+leaps(d),0),3+2*i)
 }
 assert.equal(leaps(bear),18)
 assert.deepEqual(s,roundTrip(s))
})
test('Настойка действует при перехвате и истекает до нового хода. Эхо не сбрасывается',()=>{
 const s=enter(['moonTotem']),b=s.battle
 play(s,'echoAltar')
 play(s,'greenTide')
 play(s,'ghostWolf')
 play(s,'boneBear')
 const fx=drink(s)
 assert.equal(b.pack.length,4)
 assert(b.pack.slice(-2).every(d=>d.reborn))
 assert.equal(echoFactor(b),4)
 assert(fx.some(e=>e.type==='rattle'&&e.value===4))
 b.enemies[0].scale=12
 assert(intent(s,0).damage>=b.pack[0].hp)
 const next=end(s)
 assert(next.some(f=>f.type==='rattle'&&f.value===4))
 assert.equal(echoFactor(b),3)
})
test('Выбор цели до оплаты, пустая Стая, повтор с той же жертвой и отсутствие мутаций в прогнозе',()=>{
 const s=enter(),b=s.battle
 equip(s,'feastSpirit')
 const save=roundTrip(s)
 assert.throws(()=>act(s,{type:'play',index:0,spirit:2}))
 assert.deepEqual(s,save)
 b.status.duplicate=1
 act(s,{type:'play',index:0,spirit:0})
 assert.equal(b.energy,14)
 assert.equal(b.rattles,1)
 equip(s,'falseDeath')
 assert(!canPlay(s,0))
 assert.deepEqual(forecast(s,0),[])
 assert.throws(()=>act(s,{type:'play',index:0}))
})
test('Когти, прыгающая атака и засада показывают урон после Силы, Слабости и Уязвимости',()=>{
 const s=enter(),b=s.battle,e=b.enemies[0]
 play(s,'leapSpirit')
 play(s,'falseDeath',1)
 Object.assign(b.status,{str:4,weak:2})
 e.status.vuln=2
 for(const id of ['rakingClaw','leapFang','nightHunt']){
  const buff=id==='rakingClaw'?2*b.rattles:id==='leapFang'?3*b.pack.reduce((n,d)=>n+leaps(d),0):b.status.packPower+2*b.pack.length
  const n=CARDS[id].ops[0][1]
  const expected=Math.floor((n+buff+4)*.75*1.5)
  const desc=cardInfo(id,s,0).desc
  assert(desc.startsWith(expected+' урона.'),desc)
  assert.equal(play(s,id).find(f=>f.type==='damage').value,expected)
  if(id==='leapFang'){
   assert.match(desc,/Призывает Прыгучего Духа/)
   assert.equal(b.pack[2].kind,'frog')
  }
 }
})
test('Добивание Хрипом учитывает выбранного духа, щит и блок при двух живых целях',()=>{
 const s=enter(),b=s.battle
 play(s,'ashBird');play(s,'boneBear');play(s,'echoAltar')
 b.enemies.push({...b.enemies[0],status:{shield:1},block:2,hp:9})
 equip(s,'falseDeath')
 const saved=roundTrip(s)
 const bear=forecast(s,0,-1,null,2),bird=forecast(s,0,-1,null,1)
 assert.deepEqual(s,saved)
 assert(!bear[1].lethal&&bird[1].lethal)
 assert.deepEqual([bird[1].absorbed,bird[1].shield],[2,1])
 act(s,{type:'play',index:0,spirit:1})
 assert.equal(b.enemies[1].hp,0)
 assert(b.pack[1].reborn)
})
test('Большая серия Хрипов и перезагрузка сохраняют порядок, Перерождение, Жертву и весь журнал эффектов',()=>{
 const s=enter(['greenCollar','emberPlume','forestCrown'])
 play(s,'leapSpirit');play(s,'ashBird');play(s,'echoAltar');play(s,'moonRite')
 const copy=roundTrip(s)
 for(const op of [drink,s=>play(s,'deathChoir'),s=>play(s,'lastChorus'),end]){
  assert.deepEqual(op(s),op(copy))
  assert.deepEqual(s,copy)
 }
})

test('Звериный Триплет · слияние сохраняет ХП и прыжки, удваивает Хрип до Эха, не убивает донора',()=>{
 const s=enter(),b=s.battle
 play(s,'leapSpirit')
 play(s,'echoAltar')
 const mergedHp=b.pack[0].hp+b.pack[1].hp
 play(s,'twinSpirit')
 assert.equal(b.pack.length,1)
 const d=b.pack[0]
 assert(d.gold&&d.fused&&d.reborn)
 assert.equal(d.hp,mergedHp);assert.equal(leaps(d),1)
 assert.equal(b.rattles,0)
 const fx=play(s,'funeralPyre')
 assert.equal(fx.find(e=>e.type==='rattle').value,5)
 assert.equal(b.rattles,6)
 assert.equal(leaps(d),1) // Без соседа прыжок остаётся у духа.
 assert.equal(d.hp,1);assert(!d.reborn)
 assert.equal(b.rebirths,1)
 assert.equal(b.pack[0],d)
 assert(cardInfo('sunriseFang',s).desc.includes((CARDS.sunriseFang.ops[0][1]+7+3)+' урона'))
})
test('Усиленное Перерождение, мгновенный Натиск и выбор духа после восстановления сохранения',()=>{
 const s=enter()
 play(s,'boneBear')
 play(s,'secondSpring',1,true)
 const copy=roundTrip(s)
 const b=copy.battle
 play(copy,'funeralPyre',1)
 const boost=CARDS.secondSpring.ops[0][2]
 assert.equal(b.pack[1].hp,1+boost)
 assert.equal(b.pack[1].bonus,boost)
 assert.equal(b.pack[0].kind,'wolf')
 play(copy,'moonPact')
 assert.equal(b.pack.length,3)
 assert(b.pack[2].gold&&b.pack[2].fused&&b.pack[2].reborn)
 play(copy,'goldDen')
 const total=b.pack.reduce((n,d)=>n+huntPower(b,d),0),hp=b.enemies[0].hp
 assert.match(cardInfo('stampede',copy).desc,/Атака всей Стаи/)
 play(copy,'stampede')
 assert.equal(hp-b.enemies[0].hp,total)
 assert.equal(b.turn,1)
})
test('Через ручей · обычная и золотая версии прибавляют по 4 и 6 прыжков обоим духам',()=>{
 for(const gold of [false,true]){
  const s=enter(),b=s.battle,n=gold?6:4
  play(s,'longLeap',0,gold)
  assert.equal(leaps(b.pack[0]),n)
  play(s,'leapSpirit')
  const hp=b.pack[0].hp
  for(let i=1;i<=3;i++){
   play(s,'longLeap',1,gold)
   assert.deepEqual(b.pack.map(leaps),[(1+i)*n,1+i*n])
   assert.equal(b.pack[0].hp,hp+2*i*n)
  }
  play(s,'falseDeath',0)
  assert.deepEqual(b.pack.map(leaps),[0,1+7*n])
 }
})

test('Хор фонарей · прыжки переходят между духами, бонусы выдаются максимум дважды за ход',()=>{
 const s=enter(),b=s.battle
 play(s,'soulChoir');play(s,'leapSpirit')
 play(s,'longLeap',1)
 assert.deepEqual(b.pack.map(leaps),[4,5])
 const before=b.energy,hand=b.hand.length
 play(s,'falseDeath',1,true)
 assert.equal(b.energy,before)
 assert.equal(b.hand.length,hand+1)
 assert.deepEqual(b.pack.map(leaps),[10,1])
 play(s,'falseDeath',0,true)
 assert.deepEqual(b.pack.map(leaps),[0,11])
 assert.equal(b.energy,before)
 assert.equal(b.hand.length,hand+2)
 assert.equal(b.choirPaid,2)
 end(s)
 assert.equal(b.choirPaid,0)
})

test('Логово сразу защищает даже без духов. Описание и живые числа учитывают Ловкость',()=>{
 for(const gold of [false,true]){
  const s=enter(),b=s.battle
  b.pack=[]
  b.status.dex=2
  const info=cardInfo({id:'goldDen',gold},s)
  const defense=CARDS.goldDen.ops[1][gold?2:1]+2,boost=gold?4:2
  const brief=info.briefParts.map(p=>p.text).join('')
  assert.match(brief,new RegExp('Блок '+defense))
  assert.ok(brief.endsWith('+'+boost))
  const before=b.block
  play(s,'goldDen',0,gold)
  assert.equal(b.block-before,defense)
  assert.equal(b.status.goldDen,boost)
 }
})

test('Подсказки Стаи различают первое Перерождение, возврат духа ★ и унаследованные прыжки',()=>{
 const s=enter(),b=s.battle
 assert.match(cardInfo('ashNest').desc,/первому духу без этой метки/)
 assert.match(cardInfo({id:'ashNest',gold:true}).desc,/первым двум духам без этой метки/)
 assert(cardInfo('spiritRecall',s).desc.includes('Волка с '+spirits.wolf.hp+' ХП'))
 play(s,'leapSpirit')
 play(s,'falseDeath',1)
 assert.match(spiritInfo(b,b.pack[0]),/прыгающий Хрип и даёт ему 2 ХП/)
 play(s,'falseDeath',1)
 assert.match(spiritInfo(b,b.pack[0]),/2 прыгающих Хрипа/)
 play(s,'feastSpirit',1)
 const before=structuredClone(s)
 assert(cardInfo('spiritRecall',s).desc.includes('Прыгучего Духа ★ с '+2*spirits.frog.hp+' ХП'))
 assert.equal(spiritInfo(b,b.pack[0]).includes('3 прыгающих Хрипа'),true)
 assert.deepEqual(s,before)
})
