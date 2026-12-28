import test from 'node:test'
import './bone.mjs'
import assert from 'node:assert/strict'
import {treasures} from '../docs/js/treasures.mjs'
import {heroBuilds,relicBranches} from '../docs/js/synergy.mjs'
import {spirits} from '../docs/js/pack.mjs'
import {createRun,act,available,canShard,shardPrice,cardInfo,CARDS,RELICS,HEROES,POTIONS,classLoot,potionPool,potionSlots} from '../docs/js/engine.mjs'

// Сквозные сценарии через действия игры. В каждой группе проверяем и изменения
// состояния, и обратную связь. Идентификаторы сценариев сверяем с каталогом.
const checked=new Set()
function audit(ids,title,verify){
  const group=ids.split(' ')
  for(const id of group)checked.add(id)
  test(title,()=>{
    const seen=new Set()
    function step(s,a){
      const events=act(s,a)
      for(const event of events)if(event.type==='relic'){
        const id=event.id
        assert.ok(Object.hasOwn(RELICS,id),id)
        seen.add(id)
        if(id!=='bone')assert.ok(s.log.includes('Реликвия · '+RELICS[id].name),id)
      }
      return events
    }
    const start=(hero='keeper',relics=group,options={})=>{
      const s=createRun({hero,seed:'relic-audit',runId:'relic',date:'2026-12-26',...options})
      s.relics=[...relics]
      return s
    }
    const visit=(s,type='fight')=>{
      const node=available(s)[0]
      node.type=type
      return step(s,{type:'node',id:node.id})
    }
    function battle(hero,relics,options){
      const s=start(hero,relics,options)
      visit(s)
      s.battle.enemies=[{id:'rat',status:{},hp:1000,maxHp:1000,block:0,phase:1,step:0,scale:1}]
      return s
    }
    function cast(s,id,gold=false){
      const b=s.battle
      b.hand.unshift({id,uid:b.nextUid++,gold})
      b.energy=Math.max(b.energy,cardInfo(b.hand[0],s).cost)
      return step(s,{type:'play',index:0,target:0,spirit:0})
    }
    const drink=(s,id)=>{
      s.potions=[id]
      return step(s,{type:'potion',index:0,target:0})
    }
    verify({step,start,visit,battle,cast,drink,end:s=>step(s,{type:'end'})})
    for(const id of group)assert.ok(seen.has(id),'Нет срабатывания '+id)
  })
}
const activations=(events,id)=>events.filter(e=>e.type==='relic'&&e.id===id).length

audit('goblet sieve match','Кубок и Сито реагируют на одно проклятие. Уже сожжённый Скам не попадает в руку',({battle,drink})=>{
  const s=battle(),b=s.battle
  b.hand=[]
  b.draw=Array.from({length:10},(_,i)=>({id:i===9?'scam':'guard',uid:b.nextUid++}))
  const events=drink(s,'focus')
  assert.equal(activations(events,'goblet'),1)
  assert.equal(b.hand.length,6) // 4 − Скам + 2 от Сита + 1 от Кубка
  assert.deepEqual(b.exhaust.map(c=>c.id),['scam'])
  assert.equal(b.status.evade,1)
  assert.equal(b.status.nextFree,2)
  assert.equal(b.energy,4)
  b.draw.push({id:'debt',uid:b.nextUid++})
  const more=drink(s,'focus')
  assert.equal(activations(more,'sieve')+activations(more,'goblet'),0)
  assert.ok(b.hand.some(c=>c.id==='debt'))
})

audit('hourglass boots quartz ironLung blankSeal','Открывающие эффекты не повторяются, Кварц даёт энергию на третьем ходу',({battle,end})=>{
  const s=battle('chrono'),b=s.battle
  assert.equal(b.energy,5)
  assert.equal(b.hand.length,9)
  assert.deepEqual(b.discard.map(c=>c.id),['scam'])
  end(s)
  assert.equal(b.hand.length,6)
  assert.equal(b.energy,4)
  end(s)
  assert.equal(b.energy,5)
})

audit('feather ring needle thorn idol mirror salt key mortar torch','Стартовые статусы героя и врагов, лечение и Эхо первой атаки',({start,visit,cast,end})=>{
  const s=start('alchemist')
  s.hp-=10
  visit(s)
  const b=s.battle,e=b.enemies[0],p=b.status
  assert.equal(e.hp,e.maxHp-6)
  assert.equal(e.status.poison,2)
  assert.equal(e.status.weak,1)
  assert.equal(e.status.vuln,2)
  assert.equal(p.regen,3)
  assert.equal(p.str,1)
  assert.equal(p.dex,1)
  assert.equal(p.thorns,4)
  assert.equal(p.evade,2)
  assert.equal(p.echo,1)
  Object.assign(e,{hp:500,maxHp:500,block:0})
  cast(s,'strike')
  assert.equal(e.hp,480)
  assert.equal(p.echo,undefined)
  b.block=50
  end(s)
  assert.equal(s.hp,s.maxHp-7)
  assert.equal(p.regen,2)
})

audit('ruby anvil','При покупке Рубин лечит и расширяет максимум, Наковальня улучшает две разные карты',({start,step})=>{
  const s=start('keeper',[]),hp=s.maxHp
  s.hp-=12
  s.phase='shop'
  s.shop={items:['ruby','anvil'].map(id=>({id,type:'relic',price:1}))}
  step(s,{type:'buy',index:0})
  assert.equal(s.maxHp,hp+10)
  assert.equal(s.hp,hp-2)
  step(s,{type:'buy',index:1})
  assert.equal(s.deck.filter(c=>c.gold).length,2)
  assert.throws(()=>step(s,{type:'buy',index:1}))
})

audit('anchor buckler moon drum','Начальный блок, предел переноса, Барабан на чётном ходу',({battle,end})=>{
  const s=battle(),b=s.battle
  assert.equal(b.block,15)
  end(s)
  assert.equal(b.block,11) // Осталось 9, перенеслось 8, добавилось 3.
  assert.equal(b.enemies[0].hp,993)
  end(s)
  assert.equal(b.block,8)
  assert.equal(b.enemies[0].hp,993)
})

audit('fang buckle pin lens flute','Счётчики первой атаки, третьей атаки, третьего навыка и первого таланта независимы',({battle,cast,end})=>{
  const s=battle(),b=s.battle,e=b.enemies[0]
  cast(s,'twins')
  assert.equal(e.status.poison,2)
  assert.equal(b.block,3)
  cast(s,'strike')
  assert.equal(b.status.str,undefined)
  cast(s,'strike')
  assert.equal(e.status.poison,2)
  assert.equal(b.status.str,1)
  assert.equal(b.block,3)
  const hp=e.hp
  for(const id of ['guard','guard','capstan','capstan'])cast(s,id)
  assert.equal(e.hp,hp-9)
  b.hand=[]
  cast(s,'mantle')
  cast(s,'mantle')
  assert.equal(b.hand.length,2)
  end(s)
  const again=cast(s,'twins')
  assert.equal(activations(again,'fang'),1)
  assert.equal(activations(again,'buckle'),1)
})

audit('kettle pillow','Ковка даёт лечение Чайника, отдых — ещё и Подушки',({start,step,visit})=>{
  for(const forge of [true,false]){
    const s=start()
    s.hp=2
    visit(s,'rest')
    const events=step(s,forge?{type:'forge',index:0}:{type:'rest'})
    assert.equal(s.hp,8+(forge?0:Math.ceil(.45*s.maxHp)))
    assert.equal(activations(events,'pillow'),Number(!forge))
    assert.equal(s.deck[0].gold,forge)
  }
})

audit('purse rose die quill clover','Награда за победу, дополнительная карта, улучшение и именно удвоенное окно зелья',({battle,drink})=>{
  const win=(seed,ids)=>{
    const s=battle('keeper',ids,{seed})
    s.hp-=8
    s.battle.enemies[0].hp=1
    const events=drink(s,'fire')
    return {s,events}
  }
  let bonusDrops=0
  for(let i=0;i<32;i++){
    const seed='drops'+i,base=win(seed,[]).s.reward,{s,events}=win(seed)
    assert.equal(s.reward.cards.length,4)
    assert.deepEqual(s.reward.cards.map(c=>c.gold),[true,false,false,false])
    assert.equal(s.hp,s.maxHp-4)
    assert.equal(s.reward.gold,base.gold+12)
    if(base.potion)assert.equal(s.reward.potion,base.potion)
    if(s.reward.potion&&!base.potion)bonusDrops++
    assert.equal(activations(events,'clover'),Number(!!s.reward.potion&&!base.potion))
  }
  assert.ok(bonusDrops>0&&bonusDrops<32)
})

audit('coal bell','Уголёк и Колокольчик срабатывают только при остатке энергии и отсутствии блока соответственно',({battle,end})=>{
  const s=battle(),b=s.battle
  end(s)
  assert.equal(s.hp,s.maxHp)
  assert.equal(b.enemies[0].hp,988)
  b.block=1;b.energy=0
  const events=end(s)
  assert.equal(activations(events,'coal')+activations(events,'bell'),0)
  assert.equal(s.hp,s.maxHp-5)
})

audit('compass','Компас действует в каждом ходу элиты и босса, в обычном бою молчит',({start,visit,end})=>{
  for(const type of ['fight','elite','boss']){
    const s=start()
    visit(s,type)
    const b=s.battle,energy=type==='fight'?3:4
    assert.equal(b.energy,energy)
    b.skip=1
    end(s)
    assert.equal(b.energy,energy)
  }
})

audit('coin','Монета даёт скидку сразу после покупки, в том числе на удаление и Осколок, без повторного броска',({start,visit,step})=>{
  for(const ascension of [0,9]){
    const s=start('keeper',[],{ascension})
    visit(s,'shop')
    const goods=s.shop.items,stock=goods.map(i=>i.id)
    goods.push({id:'coin',type:'relic',price:1})
    step(s,{type:'buy',index:goods.length-1})
    assert.deepEqual(goods.slice(0,-1).map(i=>i.id),stock)
    const rate=ascension===9?1.15:1
    for(const item of goods.slice(0,-1))assert.equal(item.price,Math.floor(item.base*.75*rate))
    assert.equal(s.shop.removal,Math.floor(45*.75*rate))
    assert.equal(shardPrice(s),ascension===9?51:45)
    s.gold=shardPrice(s)-1
    assert.equal(canShard(s),false)
    s.gold++
    step(s,{type:'shard'})
    assert.equal(s.gold,0)
  }
})

audit('sun thornHeart','Солнце требует строго меньше половины, Сердце терновника работает и при равенстве',({start,visit})=>{
  for(const hp of [29,30,31]){
    const s=start('alchemist')
    s.maxHp=60;s.hp=hp
    visit(s)
    assert.equal(s.battle.energy,hp<30?4:3)
    assert.equal(s.battle.status.thorns||0,hp<=30?2:0)
  }
})

// Сложные случаи воскрешения и анимация дополнительно проверяются в bone.mjs.
audit('bone','Заговорённая кость исчезает после одного спасения и оставляет сообщение',({battle,end})=>{
  const s=battle()
  s.hp=1
  const events=end(s),n=Math.ceil(s.maxHp*.3)
  assert.equal(s.hp,n)
  assert.ok(!s.relics.includes('bone'))
  assert.ok(s.log.some(line=>line.includes('Заговорённая кость')&&line.includes('+'+n+' ХП')))
  assert.ok(events.some(e=>e.type==='revive'&&e.value===n))
  s.hp=1
  end(s)
  assert.equal(s.phase,'result')
})

audit('ratchet','Рукоять тратит скидку на дорогую карту только при розыгрыше',({battle,cast,end})=>{
  const s=battle(),price=()=>cardInfo('feast',s).cost
  assert.equal(price(),1)
  cast(s,'strike')
  assert.equal(price(),1)
  cast(s,'feast')
  assert.equal(price(),2)
  end(s)
  assert.equal(price(),1)
})

audit('tideCompass tinSpyglass silverScale redSash pirateHook','Дублоны за первую атаку и возврат за первую Контрабанду. Блок за трату и вторую атаку',({battle,cast})=>{
  const s=battle('pirate'),b=s.battle
  assert.equal(b.doubloons,2)
  assert.equal(b.hand.filter(c=>c.temp&&c.gold&&cardInfo(c,s).cost===0).length,1)
  const before=b.hand.length
  cast(s,'pocketMarket')
  assert.equal(b.doubloons,2)
  assert.equal(b.hand.length,before+2)
  assert.equal(b.block,10)
  const second=cast(s,'pocketMarket')
  assert.equal(activations(second,'silverScale')+activations(second,'tideCompass'),0)
  assert.equal(b.doubloons,1)
  assert.equal(b.block,17)
  cast(s,'pirateStrike')
  assert.equal(b.doubloons,3)
  cast(s,'pirateStrike')
  cast(s,'pirateStrike')
  assert.equal(b.doubloons,3)
  assert.equal(b.block,22)
})

audit('brassFuse admiralHat anchorChain','Два залпа подряд дают две бочки, каждая взорванная бочка даёт блок',({battle,cast})=>{
  const s=battle('pirate'),b=s.battle
  b.doubloons=2
  b.spentDoubloons=2
  const fire=cast(s,'powderCharge')
  assert.deepEqual(fire.filter(e=>e.type==='salvo').map(e=>e.value),[15,15])
  assert.equal(b.kegs,2)
  cast(s,'fireTrail')
  assert.equal(b.kegs,0)
  assert.equal(b.block,4)
})

audit('soulLantern boneWhistle greenCollar sunFur howlStone moonTotem emberPlume forestCrown',
  'Стая получает ХП, Эхо, Перерождение, Волка по нечётным ходам и бонус первого Хрипа',({battle,cast,end})=>{
  const s=battle('pack'),b=s.battle
  assert.match(RELICS.greenCollar.desc,/\+2 ХП/)
  assert.deepEqual(b.pack.map(d=>[d.kind,d.hp,d.reborn]),[
    ['wolf',spirits.wolf.hp+2,true],['frog',spirits.frog.hp+2+4,false],['wolf',spirits.wolf.hp+2,false]
  ])
  assert.equal(b.status.packPower,2)
  assert.equal(b.status.rattleEcho,1)
  cast(s,'falseDeath')
  assert.equal(b.rattles,2)
  assert.equal(b.status.packPower,5)
  assert.equal(b.block,4)
  cast(s,'feastSpirit')
  assert.equal(b.block,4)
  assert.equal(b.pack[0].reborn,false)
  assert.equal(b.pack[0].hp,3)
  b.skip=2
  assert.equal(activations(end(s),'forestCrown'),0)
  assert.equal(activations(end(s),'forestCrown'),1)
})

audit('porcupine glassBell haloChime','Щит, дух и блок не отнимают ХП. Панцирь растёт лишь после потери здоровья',({battle,end})=>{
  const s=battle('pack',['porcupine','glassBell','haloChime','soulLantern']),b=s.battle
  b.status.shield=1
  const hp=b.pack[0].hp
  const first=end(s)
  assert.equal(b.pack[0].hp,hp)
  assert.ok(first.some(e=>e.type==='lightning'&&e.value===8))
  assert.ok(first.some(e=>e.type==='block'&&e.value===4))
  assert.equal(b.status.thorns,6)
  assert.equal(s.hp,s.maxHp)
  end(s)
  assert.equal(b.pack[0].hp,hp-6)
  assert.equal(b.status.thorns,6)
  b.pack=[]
  b.enemies[0].step=0
  b.block=6
  end(s)
  assert.equal(b.status.thorns,6)
  assert.equal(s.hp,s.maxHp)
  assert.equal(activations(end(s),'porcupine'),2)
  assert.equal(b.status.thorns,10)
  assert.equal(s.hp,s.maxHp-6)
})

audit('towerKey tripleStamp mintPress leaf magpie stamp','Печать, золото, Триплет и Уровень Таверны. Повторный Триплет без повторного бонуса первого',({battle,cast})=>{
  const s=battle(),b=s.battle
  assert.equal(b.hand.filter(c=>c.gold).length,2)
  assert.equal(cardInfo({id:'guard',gold:true},s).cost,0)
  cast(s,'strike',true)
  assert.equal(b.energy,3)
  assert.equal(b.status.str,1)
  assert.equal(b.block,5)
  assert.equal(cardInfo({id:'guard',gold:true},s).cost,1)
  const hand=b.hand.length
  cast(s,'strike',true)
  assert.equal(b.energy,3)
  assert.equal(b.block,10)
  assert.equal(b.hand.length,hand+2)
  const events=cast(s,'strike',true)
  assert.equal(activations(events,'towerKey')+activations(events,'tripleStamp'),0)
  assert.equal(activations(events,'mintPress'),1)
  assert.equal(b.energy,2)
  assert.equal(b.status.str,1)
  assert.equal(b.merges,2)
})

audit('stormFork chainCoil ashVial incinerator escapement','Цепной разряд один раз даёт блок, каждый Сгоревший навык оставляет запас на следующий ход',({battle,cast,end})=>{
  const s=battle('chrono'),b=s.battle
  assert.equal(b.status.delayedBolt,2)
  assert.equal(b.status.storm,1)
  const fx=cast(s,'circuitRun',true)
  assert.ok(fx.some(e=>e.type==='lightning'&&e.value===5))
  assert.equal(b.block,7)
  const next=cast(s,'circuitRun',true)
  assert.equal(activations(next,'chainCoil'),0)
  assert.equal(b.block,11)
  assert.equal(b.status.delayedGuard,2)
  assert.equal(b.enemies[0].hp,980)
  const turn=end(s)
  assert.equal(turn.filter(e=>e.type==='lightning'&&e.value===6).length,2)
  assert.equal(b.block,10)
})

audit('copperStill viperFang spores lapidary nettles evergreen scarlet','Микстура, Шипы, Самоцветы, яд на старте и сохранение стаков',({start,visit,battle,cast,end})=>{
  const opening=start('alchemist',['evergreen','spores'])
  visit(opening)
  for(const enemy of opening.battle.enemies)assert.equal(enemy.status.poison,8+7)
  const s=battle('alchemist'),b=s.battle,e=b.enemies[0],p=b.status
  assert.equal(p.thorns,2)
  assert.equal(p.balm,1)
  assert.equal(p.enrich,1)
  assert.equal(p.prism,1)
  assert.deepEqual(b.hand.filter(c=>c.id==='gem').map(c=>c.gold),[true])
  assert.equal(b.block,4)
  const before=b.hand.length
  cast(s,'retort')
  assert.equal(b.hand.length,before+1)
  assert.equal(b.block,8)
  e.status.poison=6
  end(s)
  assert.equal(e.status.poison,6+7)
  // На чётном ходу камень даёт только Малый резец.
  assert.deepEqual(b.hand.filter(c=>c.id==='gem').map(c=>c.gold),[false])
  assert.equal(b.block,4)
})

audit('reactor satellite slagTongs weldMask magnetar horseshoe','Обычные и мега-дроны, импульс после слияния, первый Магнетизм и Перегрев',({battle,cast,end})=>{
  const solo=battle('mech',['magnetar'])
  assert.equal(solo.battle.drones.length,0)
  assert.equal(solo.battle.status.inductor,1)
  assert.equal(activations(end(solo),'magnetar'),1)
  assert.deepEqual(solo.battle.drones.map(d=>d.type),['attack'])
  assert.equal(activations(end(solo),'magnetar'),0)
  const s=battle('mech'),b=s.battle
  assert.deepEqual(b.drones.map(d=>d.type),['attack','shield'])
  assert.equal(b.status.inductor,1)
  const before=b.hand.length
  cast(s,'moduleFusion')
  assert.equal(b.enemies[0].hp,994)
  assert.equal(b.drones[0].power,6)
  assert.equal(b.block,3)
  assert.equal(b.hand.length,before+1)
  cast(s,'lodestone')
  assert.equal(b.block,3)
  cast(s,'scrapJet')
  assert.equal(b.status.overheat,2)
  assert.equal(b.block,3+3+CARDS.scrapJet.ops[1][1])
})

audit('flywheel dynamo generator carrierDock','Энергодроны срабатывают однократно, Маховик — на первую разрядку. Вылет на третьем ходу',({battle,cast,end})=>{
  const s=battle('mech'),b=s.battle
  assert.deepEqual(b.drones.map(d=>d.type),['attack','shield','energy','energy'])
  const events=cast(s,'sortie')
  assert.equal(activations(events,'flywheel'),1)
  assert.equal(b.status.nextEnergy,3)
  assert.equal(b.block,11)
  const next=end(s)
  assert.equal(activations(next,'dynamo'),0)
  assert.equal(b.energy,6)
  const third=end(s)
  assert.equal(activations(third,'carrierDock'),1)
  assert.equal(activations(third,'dynamo'),1)
  assert.equal(b.enemies[0].hp,988)
  assert.equal(b.drones.length,2)
})

audit('bottleRack masonry keep metronome trinity paladin','Резерв, первый блок с карты, зелье, каждая третья карта и щит на чётном ходу',({battle,cast,drink,end})=>{
  const s=battle(),b=s.battle
  assert.equal(b.status.reserve,23)
  assert.equal(b.block,5)
  const count=b.hand.length
  drink(s,'fire')
  assert.equal(b.hand.length,count+1)
  assert.equal(b.block,10)
  cast(s,'guard')
  assert.equal(b.block,19)
  cast(s,'guard')
  assert.equal(b.block,24)
  cast(s,'strike')
  assert.equal(b.block,29)
  assert.equal(b.energy,1)
  end(s)
  assert.equal(b.status.shield,1)
  assert.equal(b.block,23)
})

audit('sundial','Циферблат возвращает лучшую карту сброса бесплатно только на текущий ход',({battle,end})=>{
  const s=battle(),b=s.battle
  b.hand=[]
  b.discard=[{id:'strike',uid:b.nextUid++},{id:'feast',uid:b.nextUid++,gold:true}]
  end(s)
  assert.equal(b.hand[0].id,'feast')
  assert.equal(cardInfo(b.hand[0],s).cost,0)
  assert.equal(b.hand[0].freeTurn,b.turn)
})

audit('sunDebt frozenHeart brokenClock bloodOath rainCrown ironVeil','Сильные реликвии боссов сохраняют и цену силы, и бонусы',({battle,end})=>{
  const s=battle(),b=s.battle,p=b.status
  assert.equal(b.energy,3)
  assert.equal(p.weak,3)
  assert.equal(p.str,4)
  assert.equal(p.dex,3)
  assert.equal(p.vuln,2)
  assert.equal(p.ritual,2)
  assert.equal(b.block,8)
  const next=end(s)
  assert.ok(next.some(e=>e.type==='skip'))
  assert.equal(b.enemies[0].hp,992)
  assert.equal(b.energy,3)
  assert.equal(s.hp,s.maxHp-1)
  assert.equal(p.str,6)
  end(s)
  assert.equal(b.energy,4)
})

// В резерве остаётся только Сумка. Получение проходит через настоящий
// обработчик Лавки, события или боя без ручной выдачи реликвии.
function beforeBag(options={},extra=[]){
  const s=createRun({hero:'keeper',seed:'belt-2',runId:'bag-audit',date:'2026-12-27',...options})
  const pool=classLoot(s)
  assert.ok(pool.includes('potionBag'))
  s.obtainedRelics.push(...pool.filter(id=>id!=='potionBag'&&!extra.includes(id)))
  s.potions=['mana','divine','fire'].slice(0,potionSlots(s))
  s.gold=500
  return s
}
function enterBagRoom(s,type){
  const node=available(s)[0]
  node.type=type
  act(s,{type:'node',id:node.id})
}
function buyBag(s,step=act){
  const index=s.shop.items.findIndex(g=>g.type==='relic'&&g.id==='potionBag')
  assert.ok(index>=0)
  return step(s,{type:'buy',index})
}
function finishBagFight(s){
  const b=s.battle
  assert.equal(b.enemies.length,1)
  Object.assign(b.enemies[0],{hp:1,phase:2,status:{},block:0})
  b.hand[0]={id:'strike',gold:false,uid:b.hand[0].uid}
  return act(s,{type:'play',index:0,target:0})
}
function checkBag(s,before,events){
  assert.equal(activations(events,'potionBag'),1)
  for(const ids of [s.obtainedRelics,s.relics])assert.equal(ids.filter(id=>id==='potionBag').length,1)
  assert.equal(potionSlots(s),before.length+1)
  assert.equal(s.potions.length,potionSlots(s))
  assert.deepEqual(s.potions.slice(0,-1),before)
  assert.ok(potionPool(s).includes(s.potions.at(-1)))
}

audit('potionBag','Покупка Сумки расширяет даже полный пояс. На XI–XV лимит растёт с двух до трёх',({step})=>{
  for(const rank of [0,10,11,15]){
    const s=beforeBag({ascension:rank}),old=s.potions.slice()
    assert.equal(potionSlots(s),rank>=11?2:3)
    enterBagRoom(s,'shop')
    checkBag(s,old,buyBag(s,step))
    const copy=JSON.parse(JSON.stringify(s))
    assert.equal(potionSlots(copy),rank>=11?3:4)
    assert.throws(()=>buyBag(copy))
    const index=copy.shop.items.findIndex(g=>g.type==='potion')
    assert.throws(()=>step(copy,{type:'buy',index}))
    assert.deepEqual(copy,s)
    step(copy,{type:'discardPotion',index:old.length})
    assert.deepEqual(copy.potions,old)
    step(copy,{type:'buy',index})
    assert.equal(copy.potions.length,old.length+1)
  }
})

test('Сумка даёт одно воспроизводимое зелье из общего или своего классового пула. Разные сиды дают разные зелья',()=>{
  for(const hero of Object.keys(HEROES)){
    const gifts=new Set()
    for(let i=0;i<32;i++){
      const s=beforeBag({hero,seed:'bag-'+i,mode:i%2?'normal':'daily'})
      s.potions=[]
      enterBagRoom(s,'shop')
      const restored=JSON.parse(JSON.stringify(s))
      for(const run of [s,restored]){
        buyBag(run)
        assert.equal(run.potions.length,1)
        const id=run.potions[0]
        assert.ok(potionPool(run).includes(id))
        assert.ok([hero,'all'].includes(POTIONS[id].hero))
        gifts.add(id)
      }
      assert.deepEqual(s.potions,restored.potions)
    }
    assert.ok(gifts.size>1,hero)
  }
})

test('Элита и босс. Зелье из Сумки занимает новый слот, обычное боевое зелье по-прежнему можно забрать взамен',()=>{
  for(const mode of ['normal','daily'])for(const type of ['elite','boss']){
    const s=beforeBag({mode}),old=s.potions.slice()
    enterBagRoom(s,type)
    const control=structuredClone(s)
    control.obtainedRelics.push('potionBag')
    finishBagFight(control)
    assert.ok(control.reward.lostPotion)
    checkBag(s,old,finishBagFight(s))
    assert.equal(s.reward.relic,'potionBag')
    assert.equal(s.reward.bagPotion,s.potions.at(-1))
    assert.equal(s.reward.lostPotion,control.reward.lostPotion)
    assert.equal(s.reward.potion,null)
    act(s,{type:'discardPotion',index:old.length})
    assert.deepEqual(s.potions,[...old,control.reward.lostPotion])
    assert.equal(s.reward.lostPotion,null)
  }
})

test('Событие, двойной сундук и испытание показывают Сумку и зелье в списке находок',()=>{
  for(const [id,index] of [['blackMarket',1],['cellarBells',0],['chalk',0]]){
    const s=beforeBag({ascension:11},id==='cellarBells'?['rose']:[]),old=s.potions.slice()
    enterBagRoom(s,'event')
    s.event.id=id
    const events=act(s,{type:'choose',index})
    if(id==='chalk')events.push(...finishBagFight(s))
    assert.equal(s.phase,'event')
    checkBag(s,old,events)
    const loot=s.event.loot.filter(r=>r.change==='added')
    assert.equal(loot.filter(r=>r.type==='relic'&&r.id==='potionBag').length,1)
    assert.deepEqual(loot.filter(r=>r.type==='potion').map(r=>r.id),[s.potions.at(-1)])
  }
})

audit('nestHeart goldStraw skyBell rubyClasp choirHorn emberCradle roarPipe coalTong','Гнездо. Голоса, Выдержка, защита и третий поворот',({start,visit,cast,end})=>{
 const s=start('dragon')
 visit(s)
 const b=s.battle,e=b.enemies[0]
 Object.assign(e,{id:'rat',status:{},hp:500,maxHp:500,block:0,phase:1,step:0})
 assert.equal(b.status.choirDrake,1)
 assert.equal(b.status.smolder,7)
 assert.equal(b.status.reserve,7)
 assert.equal(b.block,12)
 cast(s,'drakeCall')
 assert.equal(b.cries,2)
 assert.equal(b.block,16)
 cast(s,'flipWing')
 // Облик Чешуи, первый звон за ход и сгорание 4 Ожогов при Дыхании.
 assert.equal(b.block,16+6+4+3*s.act)
 assert.equal(b.cinderTurn,b.turn)
 assert.equal(e.status.burn,7)
 b.energy=4
 const energy=b.energy
 cast(s,'flipWing')
 cast(s,'flipWing')
 assert.equal(b.status.shield,1)
 assert.equal(b.energy,energy-1)
 b.hand=[{id:'nestEgg',uid:b.nextUid++}]
 assert.equal(activations(end(s),'goldStraw'),1)
 assert.equal(b.hand[0].age,1)
})
audit('menuBell echoLens acidStopper hivePin boneChime inkMap','Профильные аксессуары пятых веток',({start,visit,cast})=>{
 for(const [hero,id,key] of [['keeper','menuBell','inspiration'],['chrono','echoLens','paradox'],['alchemist','acidStopper','corrosion'],['mech','hivePin','microbots'],['pirate','inkMap','blackMark']]){
  const s=start(hero,[id])
  visit(s)
  const b=s.battle
  assert.equal((['alchemist','pirate'].includes(hero)?b.enemies[0]:b).status[key],{pirate:1,keeper:2,chrono:5,alchemist:7,mech:3}[hero],id)
 }
 const s=start('pack',['boneChime','soulLantern'])
 visit(s)
 const before=s.battle.block
 cast(s,'feastSpirit')
 assert.equal(s.battle.block-before,9)
})

audit('brassLadle houseTray','Половник учитывает каждый новый уровень. Поднос открывает заказ без карт Завсегдатаев',({battle,cast})=>{
 const s=battle(),p=s.battle.status
 assert.match(cardInfo('tapUp',s).desc,/Воодушевление \+2/)
 cast(s,'tapUp')
 assert.equal(p.tavernLevel,3)
 assert.equal(p.inspiration,2)
 cast(s,'strike')
 assert(!p.shield)
 cast(s,'mantle')
 assert.equal(p.shield,1)
 assert.equal(p.inspiration,3)
 assert.equal(activations(cast(s,'mantle'),'houseTray'),0)
 p.tavernLevel=6
 assert.doesNotMatch(cardInfo('tapUp',s).desc,/Воодушевление/)
 assert.equal(activations(cast(s,'tapUp'),'brassLadle'),0)
})

audit('skyPrism stormJar','Повтор усиливает Грозу. Только первый Цепной разряд за ход откладывает удар',({battle,cast,end})=>{
 const s=battle('chrono'),b=s.battle,p=b.status
 cast(s,'replay',true)
 assert.match(cardInfo('chronoStrike',s).desc,/Гроза \+1/)
 cast(s,'chronoStrike')
 assert.doesNotMatch(cardInfo('chronoStrike',s).desc,/Гроза \+1/)
 cast(s,'chronoStrike')
 assert.equal(p.paradox,2)
 assert.equal(p.storm,1)
 assert.equal(p.delayedBolt,1)
 for(let i=0;i<3;i++)cast(s,'dagger')
 assert.equal(p.delayedBolt,1)
 const hp=b.enemies[0].hp
 end(s)
 assert.equal(b.enemies[0].hp,hp-7)
 assert(!p.delayedBolt)
})

audit('etchedSpoon acidSpur','Коррозия Микстуры снимает щит и Блок. Заслон защищает второго врага',({battle,cast,end})=>{
 const s=battle('alchemist'),b=s.battle,e=b.enemies[0]
 e.status.shield=1;e.block=12
 const other=structuredClone(e)
 other.status.evade=1
 b.enemies.push(other)
 cast(s,'retort')
 assert.equal(e.status.corrosion,2)
 assert(!e.status.shield)
 assert.equal(e.block,4)
 assert(!other.status.corrosion)
 assert.equal(other.block,12)
 const thorns=b.status.thorns
 end(s)
 assert.equal(b.status.thorns,thorns+3)
})

audit('ingotMould carbonBrush','Щётка запускает Рой, Изложница требует реальную разборку дрона',({battle,cast})=>{
 const s=battle('mech'),b=s.battle,p=b.status
 assert.equal(p.overheat,1)
 assert.equal(p.microbots,1)
 assert.equal(activations(cast(s,'scrapJet'),'ingotMould'),0)
 b.drones=[{type:'attack',power:5},{type:'attack',power:4}]
 assert.match(cardInfo('scrapJet',s).desc,/Микроботы \+2/)
 cast(s,'scrapJet')
 assert.doesNotMatch(cardInfo('scrapJet',s).desc,/Микроботы \+2/)
 assert.equal(p.microbots,4)
 assert.equal(activations(cast(s,'scrapJet'),'ingotMould'),0)
 assert.equal(p.microbots,5)
})

audit('memoryKnot graveLantern','Перерождение пополняет Курган и открывает вторую жизнь следующему духу',({battle,cast})=>{
 const early=battle('pack',['graveLantern'])
 early.battle.status.barrow=2
 cast(early,'ghostWolf')
 assert(!early.battle.pack.at(-1).reborn)
 const s=battle('pack'),b=s.battle
 cast(s,'ashBird')
 cast(s,'feastSpirit')
 assert.equal(b.rebirths,1)
 assert.equal(b.status.barrow,3)
 cast(s,'ghostWolf')
 assert(b.pack.at(-1).reborn)
 cast(s,'ghostWolf')
 assert(!b.pack.at(-1).reborn)
})

audit('signalRocket powderHorn','Чёрная метка приносит бочку. Только первый взрыв за ход даёт Дублоны',({battle,cast,drink,end})=>{
 const s=battle('pirate'),b=s.battle
 assert(!b.kegs)
 cast(s,'watchBill');end(s)
 assert.equal(b.kegs,1)
 drink(s,'blackPowder')
 assert.equal(b.kegs,0)
 assert.equal(b.doubloons,2)
 assert.equal(activations(drink(s,'blackPowder'),'powderHorn'),0)
 assert.equal(b.doubloons,2)
})

audit('eggPouch scaleWall','Первая смена Облика ускоряет Выдержку. Щит учитывает все карты в гнезде',({battle,cast,end})=>{
 const s=battle('dragon'),b=s.battle
 assert.equal(b.block,3)
 b.hand=[{id:'nestEgg',uid:b.nextUid++},{id:'nestEgg',uid:b.nextUid++}]
 cast(s,'flipWing');cast(s,'flipWing')
 assert.deepEqual(b.hand.slice(0,2).map(c=>c.age),[1,1])
 b.hand.length=2
 end(s)
 assert.deepEqual(b.hand.slice(0,2).map(c=>c.age),[2,2])
 assert.equal(b.status.reserve,4)
})

audit('snowshoe glassSpur trailRibbon','Снегоступы и Шпоры задают стартовые условия. Лента требует двух разных целей',({battle,cast,step,end})=>{
 const s=battle(),b=s.battle
 assert.equal(b.block,5)
 assert.equal(b.status.reserve,2)
 assert.equal(b.status.str,3)
 assert.equal(b.status.vuln,2)
 b.enemies.push(structuredClone(b.enemies[0]))
 cast(s,'strike');cast(s,'strike')
 assert.equal(b.block,5)
 b.hand.unshift({id:'dagger',uid:b.nextUid++})
 assert.doesNotMatch(cardInfo(b.hand[0],s,0).desc,/Лента/)
 assert.match(cardInfo(b.hand[0],s,1).desc,/Лента даёт \+4 Блока/)
 step(s,{type:'play',index:0,target:1})
 assert.equal(b.block,9)
 assert.equal(activations(cast(s,'dagger'),'trailRibbon'),0)
 end(s)
 assert.equal(activations(cast(s,'dagger'),'trailRibbon'),0)
})

audit('quenchCup spareWheel','Зелье даёт энергию при каждом использовании. Колесо срабатывает на первое перемешивание',({battle,drink})=>{
 const s=battle(),b=s.battle
 b.hand=[];b.draw=[]
 b.discard=[{id:'strike',uid:b.nextUid++}]
 drink(s,'focus')
 assert.equal(b.energy,5)
 b.discard=b.hand;b.hand=[]
 assert.equal(activations(drink(s,'focus'),'spareWheel'),0)
 assert.equal(b.energy,6)
})

audit('ashTinder pageTab','Сжигание и пустая шкала энергии дают дополнительный добор на следующий ход',({battle,cast,end})=>{
 const s=battle(),b=s.battle
 cast(s,'stew')
 assert.equal(activations(cast(s,'stew'),'ashTinder'),0)
 assert.equal(b.status.delayedDraw,2)
 assert.equal(b.energy,0)
 end(s)
 assert.equal(b.hand.length,9)
 assert(!b.status.delayedDraw)
 end(s)
 assert.equal(b.hand.length,5)
})

audit('trailTent cashTag','На каждом привале платят за ночлег. Лавка возвращает монеты лишь за первую покупку',({start,visit,step})=>{
 for(const type of ['forge','rest']){
  const s=start(),gold=s.gold
  visit(s,'rest')
  step(s,{type,index:type==='forge'?0:undefined})
  assert.equal(s.gold,gold+28)
 }
 const s=start()
 s.gold=1000
 visit(s,'shop')
 const prices=s.shop.items.map(g=>g.price)
 step(s,{type:'buy',index:0})
 assert.equal(s.gold,1020-prices[0])
 assert.equal(activations(step(s,{type:'buy',index:1}),'cashTag'),0)
 assert.equal(s.gold,1020-prices[0]-prices[1])
})

audit('laurel','Венок лечит только после победы над элитой',({start,visit,drink})=>{
 for(const type of ['fight','elite']){
  const s=start()
  visit(s,type)
  s.hp=20
  for(const e of s.battle.enemies){e.hp=1;e.status={}}
  drink(s,'thunder')
  assert.equal(s.hp,type==='elite'?30:20)
 }
})

audit('redBeacon opalMask','Маяк и Маска усиливают первые два хода ценой добора и Слабости',({battle,end})=>{
 const s=battle(),b=s.battle
 assert.equal(b.energy,5);assert.equal(b.hand.length,4)
 assert.equal(b.status.weak,2);assert.equal(b.status.shield,1)
 end(s)
 assert.equal(b.energy,5);assert.equal(b.hand.length,4)
 assert.equal(b.status.weak,1);assert.equal(b.status.shield,1)
 assert.equal(activations(end(s),'opalMask'),0)
 assert.equal(b.energy,3);assert.equal(b.hand.length,5)
 assert(!b.status.weak)
})

audit('borrowedBell siegeRam','Колокол добавляет Долг и удваивает карту. Таран усиливает врага и наращивает Шипы',({start,visit,cast,end})=>{
 const s=start()
 visit(s)
 const b=s.battle,e=b.enemies[0]
 assert.deepEqual(b.discard.map(c=>c.id),['debt'])
 assert.equal(e.status.str,1)
 assert.equal(b.status.thorns,4)
 assert.equal(b.status.duplicate,1)
 Object.assign(e,{id:'rat',hp:1000,maxHp:1000,step:0})
 cast(s,'guard')
 assert.equal(b.block,10)
 end(s)
 assert.equal(b.status.thorns,8)
 assert(!b.status.duplicate)
 end(s)
 assert.equal(b.status.duplicate,1)
})

audit('conch baitBox schoolWhistle tideStone gillBand','Первый Прилив за ход даёт Блок, карту и Волну. Ящик усиливает каждый Прилив',({battle,cast})=>{
 const s=battle('murloc'),b=s.battle
 assert.equal(b.tide,2)
 assert.equal(b.block,5)
 assert.deepEqual(b.hand.map(c=>c.handBuff||0),[2,2,0,0,0])
 cast(s,'murlocGuard')
 assert.deepEqual([b.tides,b.tide,b.block,b.hand.length,b.wave,b.hand[0].handBuff],[1,0,14,6,6,6])
 for(let i=0;i<3;i++)cast(s,'murlocGuard')
 assert.deepEqual([b.tides,b.tide,b.block,b.hand.length,b.wave,b.hand[0].handBuff],[2,0,29,6,6,10])
})

audit('toxicComb brassHook glassFloat shrimpPin reefMask','Усиленная временная карта даёт Блок и травит цель. Крючок и Гребень срабатывают раз за ход',({battle,step})=>{
 const s=battle('murloc'),b=s.battle,energy=b.energy
 assert.ok(b.hand.every(c=>c.handBuff===2))
 assert.equal(b.status.adaptation,4)
 for(let i=0;i<2;i++){
  b.hand.unshift({id:'murlocGuard',uid:b.nextUid++,handBuff:2,temp:true})
  step(s,{type:'play',index:0,target:0})
  assert.equal(b.energy,energy-i)
  assert.equal(b.block,14*(i+1))
  assert.equal(b.enemies[0].status.poison,7+4*i)
 }
})

audit('coralIdol','Идол заряжает Волну и даёт Блок в начале каждого хода',({battle,end})=>{
 const s=battle('murloc'),b=s.battle
 assert.deepEqual([b.block,b.wave],[6,8])
 end(s)
 assert.deepEqual([b.block,b.wave,b.enemies[0].hp],[6,8,992])
})

test('У семи героев из расширения сокровищ две гибридные реликвии для четвёртой и пятой веток',()=>{
 const items=Object.values(treasures).flat().map(([id])=>RELICS[id])
 assert.equal(new Set(items).size,28)
 for(const [hero,builds] of Object.entries(heroBuilds)){
  if(hero==='murloc')continue
  const own=items.filter(r=>r.set===hero)
  assert.deepEqual(own.map(r=>r.build).sort(),builds.slice(3).sort(),hero)
  assert.equal(own.filter(r=>r.tier==='normal').length,1)
  assert.equal(own.filter(r=>['small','large'].includes(r.tier)).length,1)
  for(const item of own)assert.equal(relicBranches(item.id,hero).length,2,item.id)
 }
 for(const [tier,count] of Object.entries({normal:6,small:2,large:2,boss:4})){
  assert.equal(items.filter(r=>!r.set&&r.tier===tier).length,count,tier)
 }
})

test('У всех 158 реликвий есть проверяемый игровой сценарий',()=>{
  assert.equal(checked.size,158)
  assert.deepEqual([...checked].sort(),Object.keys(RELICS).sort())
})
