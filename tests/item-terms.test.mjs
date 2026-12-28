import test from 'node:test'
import assert from 'node:assert/strict'
import {buildEffects} from '../docs/js/builds.mjs'
import {newEffects} from '../docs/js/arsenal.mjs'
import {RELICS,POTIONS,CARDS,STATUS,createRun} from '../docs/js/engine.mjs'
import {terms,textTerms} from '../docs/js/glossary.mjs'
import {rules} from '../docs/js/season.mjs'
import {storyPerk} from '../docs/js/story.mjs'

test('Аксессуары, реликвии, зелья и правила дня извлекают кликабельные теги свойств из Словаря',()=>{
  assert.deepEqual(textTerms(RELICS.nettles.desc),['thorns','balm'])
  assert.ok(terms.balm.desc.includes('Шип'))
  assert.ok(textTerms(RELICS.masonry.desc).includes('reserve'))
  assert.ok(textTerms(RELICS.howlStone.desc).includes('packPower'))
  assert.ok(textTerms(POTIONS.aegis.desc).includes('shield'))
  assert.ok(textTerms(POTIONS.aegis.desc).includes('backflash'))
  assert.ok(textTerms(POTIONS.rubyWine.desc).includes('enrich'))

  for(const item of [...Object.values(RELICS),...Object.values(POTIONS),...Object.values(rules)]){
    const keys=textTerms(item.desc)
    assert.equal(keys.length,new Set(keys).size,item.id)
    for(const key of keys){
      assert.ok(terms[key]?.name&&terms[key]?.desc&&terms[key]?.example,`${item.id}:${key}`)
    }
  }
})

test('Сюжетные развилки возвращают карту «Газуем!» и зелья для кнопки осмотра 🔍',()=>{
  const run=createRun({hero:'keeper',seed:'story-perk',date:'2026-12-27',runId:'story-perk-1'})
  assert.equal(storyPerk(run,'enter2',0),null)
  assert.deepEqual(storyPerk(run,'enter2',1),{type:'card',id:'sprint'})
  assert.equal(CARDS.sprint.name,'Газуем!')
  assert.deepEqual(storyPerk(run,'enter3',1),{type:'potion',id:'recovery'})
  assert.deepEqual(storyPerk(run,'enter4',1),{type:'potion',id:'mana'})
  run.potions=['life','mana','fire']
  assert.equal(storyPerk(run,'enter3',1),null)
  assert.deepEqual(storyPerk(run,'enter3',1,true),{type:'potion',id:'recovery'})
})

test('Магнетар, Гранатовый трон, Летающая верфь и Пустая печать раскрывают имена эффектов',()=>{
  assert.deepEqual(textTerms(RELICS.magnetar.desc),['botGun','fleet','inductor'])
  assert.deepEqual(textTerms(RELICS.scarlet.desc),['prism','gem','gold'])
  assert.deepEqual(textTerms(RELICS.carrierDock.desc),['botGun','botGuard','fleet','sortie'])
  assert.deepEqual(textTerms(RELICS.blankSeal.desc),['draw','discard','curse'])
  assert.deepEqual(textTerms(POTIONS.oil.desc),['botGun','botGuard','fleet','magnet'])
  assert.deepEqual(textTerms('Щитовым, ударным и энергетическим дроном.'),['botGuard','botGun','botCell','fleet'])
  assert.deepEqual(textTerms('Индуктор и ещё 2 Индуктора. Призма с Призмой.'),['inductor','prism'])
})

test('У каждого заголовка Словаря и его альтернативных имён есть кликабельный тег',()=>{
  for(const key of Object.keys({...STATUS,...buildEffects,...newEffects})){
    assert.ok(terms[key],key+' отсутствует в Словаре')
  }
  for(const [key,t] of Object.entries(terms)){
    for(const name of t.name.split(' · ')){
      assert.ok(textTerms('Получите «'+name+'».').includes(key),key+' · '+name)
    }
    assert.ok(t.desc&&t.example&&t.icon,key)
  }
  for(const [key,name] of Object.entries({
    assembly:'Сборкой',capacitor:'Конденсатором',turbine:'Турбины',resonance:'Чистого звона',
    hallmark:'Клейма',carrier:'Переносчика',plunder:'Добычи',flagship:'Золотую Армаду',
    packLeader:'Вожака Стаи',packWard:'Подшерстком',packFury:'Рога предков',packHatch:'Гнезда',
    soulNet:'Лунного обряда',ricochetHalo:'Зеркальным нимбом',thunderCoil:'Резонанса',
    gemPulse:'Пульса рубина',goldDen:'Золотого логова',soulChoir:'Хором фонарей',
    overclock:'Разгона дронов',arcBank:'Грозового накопителя',ironSun:'Железным солнцем',
    goldRain:'Золотого ливня',silentStorm:'Безмолвной грозы',delayedBolt:'отложенной грозы'
  }))assert.ok(textTerms(name).includes(key),key+' · '+name)
})

test('Различаем составные названия, обычную речь и настоящие самостоятельные эффекты',()=>{
  assert.deepEqual(textTerms('Для вашей сборки. Запас здоровья. Сильный ударный механизм, отряд, искры, сборка колоды.'),[])
  assert.deepEqual(textTerms('Безмолвная гроза, отложенная гроза и 1 Гроза.'),['silentStorm','delayedBolt','storm'])
  assert.deepEqual(textTerms('Эхо Хрипов и 1 Эхо.'),['rattleEcho','rattle','echo'])
  assert.deepEqual(textTerms('Два Скама, а не скамейка.'),['curse'])
  assert.deepEqual(textTerms('Уберите всё из отряда. Скамейка, ядовитая краска.'),[])
  assert.deepEqual(textTerms(POTIONS.shockwave.desc),['block','lightning'])
})

// Ручная сверка эффектов по источникам, независимо от алгоритма разбора текста.
// В строке «_» только описания без терминов Словаря. Новый предмет нужно проверить явно.
const relicTags={
  tide:'conch baitBox schoolWhistle gillBand tideStone',handBuff:'conch baitBox toxicComb shrimpPin reefMask',
  wave:'tideStone coralIdol',adaptation:'reefMask',
  inspiration:'menuBell brassLadle',fullOrder:'menuBell houseTray',paradox:'echoLens skyPrism',corrosion:'acidStopper etchedSpoon acidSpur',
  microbots:'hivePin ingotMould carbonBrush',barrow:'boneChime memoryKnot graveLantern',blackMark:'inkMap signalRocket',
  forms:'nestHeart skyBell eggPouch',battlecry:'roarPipe choirHorn',burn:'coalTong emberCradle',
  breath:'coalTong emberCradle',mature:'goldStraw eggPouch scaleWall',choirDrake:'choirHorn',smolder:'emberCradle',
  _:'purse clover die coin potionBag trailTent cashTag',
  evade:'goblet idol',draw:'schoolWhistle goblet boots lens silverScale copperStill bottleRack sieve horseshoe mintPress ironLung blankSeal redBeacon ashTinder pageTab',
  curse:'goblet sieve blankSeal borrowedBell',nextFree:'goblet',duplicate:'borrowedBell',delayedDraw:'ashTinder',
  energy:'brassHook nestHeart hourglass quartz coal compass sun ratchet tripleStamp flywheel match trinity sunDebt ironLung brokenClock ironVeil spareWheel quenchCup pageTab redBeacon',
  poison:'toxicComb reefMask mortar fang viperFang spores evergreen',thorns:'mortar thorn thornHeart nettles porcupine acidSpur siegeRam',
  all:'torch flute coal drum incinerator',
  block:'conch gillBand glassFloat coralIdol boneChime roarPipe goldStraw skyBell rubyClasp buckler anchor leaf bell moon tideCompass soulLantern pirateHook towerKey haloChime chainCoil ashVial copperStill viperFang slagTongs buckle bottleRack masonry metronome horseshoe anchorChain keep incinerator generator ironVeil snowshoe trailRibbon scaleWall',
  heal:'ruby kettle rose bone pillow laurel',gold:'anvil quill leaf magpie tinSpyglass stamp mintPress scarlet',
  regen:'feather',power:'lens',str:'ring pin magpie frozenHeart bloodOath siegeRam glassSpur',dex:'needle frozenHeart',
  weak:'salt sunDebt rainCrown opalMask',echo:'mirror',vuln:'key frozenHeart glassSpur',
  doubloons:'tideCompass silverScale redSash powderHorn',wolf:'soulLantern forestCrown',
  rattle:'soulLantern moonTotem',packPower:'soulLantern howlStone',
  pack:'boneChime soulLantern sunFur boneWhistle greenCollar emberPlume howlStone memoryKnot graveLantern',
  botGun:'reactor carrierDock magnetar',botCell:'flywheel dynamo generator',botGuard:'satellite carrierDock',
  fleet:'reactor slagTongs weldMask flywheel satellite dynamo carrierDock magnetar generator ingotMould',
  smuggling:'silverScale tinSpyglass',salvo:'brassFuse admiralHat',kegs:'brassFuse anchorChain signalRocket powderHorn',
  tavernLevel:'towerKey brassLadle',shield:'nestHeart haloChime glassBell paladin opalMask houseTray',triplet:'tripleStamp mintPress',
  storm:'stormFork skyPrism',chain:'chainCoil stormJar',exhaust:'ashVial match sieve incinerator ashTinder',
  delayedGuard:'ashVial',mixture:'copperStill etchedSpoon',scrapJet:'slagTongs ingotMould',overheat:'slagTongs carbonBrush',
  moduleFusion:'weldMask',nextEnergy:'flywheel',reborn:'sunFur emberPlume memoryKnot graveLantern',frog:'boneWhistle',
  reserve:'masonry keep rubyClasp scaleWall snowshoe',lightning:'glassBell rainCrown',status:'sieve',delayedBolt:'escapement stormJar',
  enrich:'lapidary',gem:'lapidary scarlet',balm:'nettles',magnet:'horseshoe',rattleEcho:'moonTotem',
  salvage:'sundial',discard:'sundial blankSeal borrowedBell spareWheel',prism:'scarlet',sortie:'carrierDock',
  inductor:'magnetar',extra:'brokenClock',ritual:'bloodOath'
}
const potionTags={
  handBuff:'tideSoup',adaptation:'pearlRoe',wave:'foamDraft',
  forms:'fireTea',burn:'fireTea sunFlask',breath:'sunFlask',mature:'nestMilk',battlecry:'echoWine',
  _:'fire discover',block:'foamDraft nestMilk echoWine frost seaRum granite foamAle shockwave purity',heal:'life nightshade',str:'rage',
  poison:'reefSpore poison catalysis purity caustic nightshade',shield:'pearlRoe divine aegis ignition crownDew dynamoBrew',
  energy:'mana liquidGold tinder inertia dynamoBrew recovery',draw:'tideSoup echoWine focus reforge tinder inertia liquidSecond recovery',
  nextFree:'focus continuum',thorns:'spikes nightshade',regen:'growth',dex:'growth',all:'thunder',
  armor:'stones',doubloons:'seaRum liquidGold',kegs:'blackPowder',detonate:'blackPowder',
  smuggling:'liquidGold',gold:'liquidGold gild foamAle crownDew',polish:'gild foamAle crownDew',
  backflash:'aegis',discard:'reforge recovery',duplicate:'double',salvage:'recovery',clean:'purity',
  weak:'purity frailty',vuln:'reefSpore purity frailty',bleed:'purity',evade:'purity',exhaust:'tinder',sift:'tinder',
  curse:'tinder foamAle',status:'tinder foamAle',reserve:'granite',voltage:'continuum',enrich:'rubyWine',
  gem:'rubyWine caustic',botGun:'oil ignition',botGuard:'oil',fleet:'oil ignition dynamoBrew',
  magnet:'oil ignition dynamoBrew',rattleEcho:'rivender',rattle:'rivender packBrew',wolf:'rivender packBrew',
  frog:'rivender',reborn:'rivender emberFeather',delayedDraw:'inertia',nextEnergy:'inertia',
  lightning:'liquidSecond shockwave',chain:'liquidSecond stormHeart',pack:'packBrew emberFeather',
  phoenix:'emberFeather',storm:'stormHeart',sortie:'dynamoBrew'
}
const ruleTags={
  _:'cauldron patron toll drought',gold:'engrave orchard antique goldenWindow',echo:'fullHouse',
  shield:'fullHouse decree',gem:'orchard',energy:'mercury wildTicket turnTax',draw:'spring shortHand',block:'castle bastion',
  poison:'orchid',curse:'debts openTab',weak:'omen',heal:'camp',ritual:'clocks',status:'snow deadRoll',vuln:'live',
  reroll:'freeRoll',accessory:'pocketCharm',duplicate:'encore',thorns:'thicket',regen:'thicket',
  exhaust:'wildTicket',bleed:'wounds',evade:'smokeScreen'
}
test('Сверка всех реликвий, зелий и правил дня на пропуски и ложные срабатывания',()=>{
  for(const [items,tags] of [[RELICS,relicTags],[POTIONS,potionTags],[rules,ruleTags]]){
    const expected={}
    for(const [key,ids] of Object.entries(tags)){
      for(const id of ids.split(' ')){
        expected[id]??=[]
        if(key!=='_')expected[id].push(key)
      }
    }
    assert.deepEqual(Object.keys(expected).sort(),Object.keys(items).sort())
    for(const [id,t] of Object.entries(items)){
      assert.deepEqual(textTerms(t.desc).sort(),expected[id].sort(),id+' · '+t.desc)
    }
  }
})
