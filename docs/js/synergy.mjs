import {CARDS,RELICS} from './content.mjs'

// Порядок веток стабилен и может использоваться для разрешения ничьих.
export const heroBuilds=Object.freeze({
  keeper:Object.freeze(['bastion','ward','rush','tavern','regulars']),
  chrono:Object.freeze(['zero','ether','loop','tempest','paradox']),
  alchemist:Object.freeze(['plague','blood','thorn','synthesis','mutagen']),
  mech:Object.freeze(['drone','magnet','battery','foundry','micros']),
  pack:Object.freeze(['altar','leap','hunt','fusion','barrow']),
  pirate:Object.freeze(['bounty','broadside','boarding','flagship','blackMark']),
  dragon:Object.freeze(['roar','forms','cinders','hoard','scarletWing']),
  murloc:Object.freeze(['handbuff','shoal','venomReef','catch','totem'])
})

// Дополнительные связи гибридных карт и карт без собственной ветки.
// Простой добор, защита и универсальные атаки остаются нейтральными.
const themes={
  handbuff:['shedSpikes','kelpKnot','fishTrap','fishingSpear','shellTower','reefWall','seaCave','mantaSkin'],
  shoal:['soupLadle','secondBowl','backwash','tidalPond','tsunami'],
  venomReef:['breakwater','codOil','whaleTail','eelTwins'],
  catch:['splitPearl','secondBowl','gullCry','brineWard'],
  totem:['mantaSkin','abyssCrown','silverFry','fishTrap','bubbleRace'],
  bastion:['toast','warden','barricade','bash','applause','feast','prismGuard','busker','lanternPost'],
  ward:['bubble','oath','crown','latchBell','hearthBrace','hallPatron','emptyMug'],
  rush:['goldleaf','crown','galaFloor','gildedHinge'],
  tavern:['mintHammer','silverBadge'],
  regulars:['goldApron','towerToast','velvetRope'],
  zero:['arc','pulse','delay','rift','lag','rewind','ashSlip','glassSecond'],
  ether:['pulse','delay','stasis','rewind','hour','groundWire','frostSpark'],
  loop:['tick','cloak','delay','replay','stasis','rewind','hour','supernova','mirrorLatch','stormVane','paperComet'],
  tempest:['spark','jolt','coil','epoch','sparkGuard','echoStorm','lostMinute'],
  paradox:['quicksilver','cinderQuill','splitBell','rainGlass'],
  plague:['flask','mist','catalyst','sting','sap','smog','distill','plague','elixir','heartDrill','lilyVial','bitterLime','saltDagger'],
  blood:['syringe','harvest','smog','distill','elixir','moldArrow','briarHook','vitriol','mossRuby'],
  thorn:['hedge','thornshot','pike','shell','briar','garnetLeaf','copperBark','scarletSap','ironMold'],
  synthesis:['sporeCap','burdock','thornCup'],
  mutagen:['redNettle','rustVial'],
  drone:['chargePin','blastKiln','tinWasp'],
  magnet:['rocketRack','wingNut'],
  battery:['ironCompass','swarmCell','dualCore'],
  foundry:['dustDrill','copperWire'],
  micros:['ironComb','coilYoke','hangerDoor','scrapBin'],
  altar:['skyPounce','ravenStone'],
  leap:['pineShroud','shadeNest','lakeBells'],
  hunt:['wolfStone','frogHorn'],
  fusion:['marshTrail','elderBones','goldWhistle'],
  barrow:['funeralSong','hornWall','honeyHive','dawnHowl','buriedRing'],
  bounty:['inkSplash','coinSkull'],
  broadside:['barrelRaft','gallowsBell','powderKing','gunPurse'],
  boarding:['portKnife','ironHook'],
  flagship:['falseBottom','silkCargo','tidalGun','hookSquall','oilSeal','barrelHook'],
  blackMark:['pocketCannon','sailCloak','darkPennant'],
  roar:['wingFlick','coalClaw','hatchChorus','rubyHorn'],
  forms:['flameHood','sealedVault','scarletPike','throatBell'],
  cinders:['sunCircle','coalVeil'],
  hoard:['reedHorn','tailSpiral','amberScale','wingBuckler','ashCradle'],
  scarletWing:['scaleFeint','rubyShell']
}

// Общие реликвии учитываются только у героя с подходящей веткой.
// У ряда предметов есть вторая связь помимо основной ветки из arsenal.
const equipment={
  handbuff:['boots','reefMask'],shoal:['pin','metronome','trinity'],venomReef:['fang','key'],
  catch:['incinerator','match'],totem:['anchor','needle','moon'],
  bastion:['moon','buckler','anchor','needle','ironVeil','snowshoe'],
  regulars:['brassLadle'],
  ward:['houseTray','opalMask'],
  rush:['anvil','quill','leaf','magpie'],
  zero:['flute','spareWheel'],
  tempest:['skyPrism'],
  loop:['stormJar','borrowedBell'],
  ether:['match','ashTinder'],
  mutagen:['etchedSpoon'],
  plague:['fang'],
  thorn:['thorn','sun','bloodOath','acidSpur','siegeRam'],
  foundry:['carbonBrush'],
  micros:['ingotMould'],
  magnet:['glassBell','paladin'],
  leap:['sunFur'],
  fusion:['graveLantern'],
  barrow:['memoryKnot'],
  boarding:['pin','trailRibbon','glassSpur'],
  flagship:['brassFuse','signalRocket'],
  broadside:['powderHorn'],
  forms:['eggPouch'],
  hoard:['scaleWall'],
  scarletWing:['snowshoe']
}

// Индекс строится один раз. Выдача не изменяет build в картотеке и не
// выделяет новый массив для каждого кандидата при каждом броске.
const neutral=Object.freeze([])
function index(catalog,links,allowed){
  const result=Object.create(null)
  for(const [hero,branches] of Object.entries(heroBuilds)){
    const table=result[hero]=Object.create(null)
    for(const [id,entry] of Object.entries(catalog)){
      if(!allowed(entry,hero))continue
      const matches=branches.filter(key=>entry.build===key||links[key]?.includes(id))
      if(matches.length)table[id]=Object.freeze(matches)
    }
  }
  return result
}
const cards=index(CARDS,themes,(c,hero)=>c.hero===hero&&!c.basic)
const relics=index(RELICS,equipment,(r,hero)=>!r.starter&&(!r.set||r.set===hero))
export const cardBranches=(id,hero)=>cards[hero]?.[id]??neutral
export const relicBranches=(id,hero)=>relics[hero]?.[id]??neutral
