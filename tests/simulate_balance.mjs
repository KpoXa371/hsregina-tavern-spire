import { pathToFileURL, fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import { parentPort, Worker, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import {cardBlock,salvoBlock,wallBase,enemyTuning,encounterPace,targetIndices,potionOptions,createRun,act,available,canShard,canChoose,eventQuote,eventTargets,canPlay,intent,playCost,score,HEROES,CARDS,EVENTS,ENEMIES,RELICS,POTIONS} from '../docs/js/engine.mjs'
import {createHash} from 'node:crypto'
import {potionSlots,removable,shardPrice,cardOptions,areaStrike,canReroll,rerollPrice,goldenWindow} from '../docs/js/engine.mjs'
import {echoFactor,huntPower,leaps,spiritPower} from '../docs/js/pack.mjs'
import {goldBeasts,levelOf} from '../docs/js/builds.mjs'
import {retained,ageBonus} from '../docs/js/dragon.mjs'
import {cardBranches,relicBranches,heroBuilds} from '../docs/js/synergy.mjs'
import {expansionCards,expansionCommons} from '../docs/js/expansion.mjs'
import {cards59,commons59} from '../docs/js/cards-v59.mjs'
import {fifthBonus,poisonTick} from '../docs/js/fifth.mjs'
import {facets,facetFor} from '../docs/js/archon.mjs'
import {builds} from '../docs/js/arsenal.mjs'
import {murlocPartners,murlocDraft,murlocPotion,murlocRating} from './murloc-bot.mjs'
import {piratePartners,pirateDraft,pirateRating} from './pirate-bot.mjs'
import assert from 'node:assert/strict'

// Видит только открытые пути, нынешнюю руку и намерения. Не использует будущий порядок добора.
const tier={common:2,rare:4,epic:6,legendary:8}
// Соседние ветки ценны, если в колоде уже есть источник нужного ресурса.
const partners={
  ...piratePartners,...murlocPartners,
  regulars:['oath','ward','bubble','stamp','barricade'],paradox:['replay','pulse','rift','rewind'],
  mutagen:['briar','mist','distill','catalyst'],micros:['airship','hotLaunch','boiler','kilnDrone'],
  barrow:['ashBird','ghostWolf','toll','leapSpirit'],blackMark:['twinHooks','pirateStrike','grapeshot'],
  roar:['shedScale','ironFeather','flipWing'],forms:['drakeCall','smokeRing','hushPups'],
  cinders:['drakeCall','shedScale','peakChoir'],hoard:['scaleMail','cliffDrop','flipWing'],
  scarletWing:['shedScale','oldCoin','tailWind'],
  bastion:['warden','barricade','bash','highTable'],ward:['bubble','oath','crown','highTable'],
  rush:['goldleaf','signetMark','tapUp'],tavern:['signetMark','burnish','goldleaf'],
  zero:['circuitRun','pulse','fuelBolt'],ether:['fuelBolt','dueNow','circuitRun','rewind'],
  loop:['thinAir','rift','delay','fuelBolt','cloak'],tempest:['coil','epoch','discharge','thinAir'],
  plague:['venomSpine','nightBrew','catalyst','mist'],blood:['harvest','syringe','distill'],
  thorn:['venomSpine','retort','briar','pike'],synthesis:['thornLash','broth','briar','sting'],
  drone:['moduleFusion','hotLaunch','lodestone'],magnet:['airship','flagCarrier','gunboat'],
  battery:['reserveCell','powerbank','boiler'],foundry:['assembly','airship','flagCarrier','gunboat'],
  altar:['twinSpirit','moonPact','secondSpring'],leap:['soulChoir','twinSpirit','echoAltar'],
  hunt:['moonPact','spiritRecall','secondSpring'],fusion:['spiritRecall','ashBird','secondSpring','echoAltar']
}
const quality={
  drakeCall:5,shedScale:5,nestEgg:4,peakChoir:9,twinThroat:7,turnTail:5,auroraWing:9,
  caldera:9,fireTongue:6,hotBellows:4,smokeRing:6,vaultFlight:8,cliffDrop:6,scaleMail:5,ironFeather:6,
  singAlong:6,openMic:6,mirrorPage:6,echoNote:5,acidApron:5,rustFog:6,copperCloud:5,hivePress:6,winterDen:7,deadLetter:7,
  vaultRam:4,doubleWall:6,shardCount:5,ricochetHalo:7,signetMark:6,burnish:5,tapUp:5,houseDraft:6,highTable:5,sixStars:8,
  liveWire:6,fuelBolt:6,ashComet:5,dueNow:5,dejaVu:6,thunderCoil:7,rainCall:5,cloudBank:5,circuitRun:6,supercell:7,
  bileShell:5,feverBurst:5,gemPulse:7,rubySalvo:5,thornLash:5,lastRoot:6,retort:5,elixirKit:6,venomSpine:5,nightBrew:7,
  carpetFly:5,flagCarrier:8,moduleFusion:6,emp:5,reserveCell:5,plasmaCut:5,scrapJet:5,redTurbine:5,hotLaunch:5,kilnDrone:6,gearTracks:6,
  funeralPyre:5,soulChoir:4,longLeap:5,secondSpring:6,stampede:5,twinSpirit:6,goldDen:5,sunriseFang:5,moonPact:8,
  ghostWolf:4,ashBird:7,boneBear:5,leapSpirit:4,feastSpirit:7,soulChime:5,echoAltar:7,tripleToll:8,
  rakingClaw:5,herdGuard:4,wildCall:7,falseDeath:5,soulHorn:7,spiritRecall:6,nightHunt:5,
  magHammer:6,magPlate:6,reverse:6,north:6,windmill:5,fuse:5,discharge:5,lancet:5,pestle:6,carrier:5,capstan:5,flare:5,
  ...Object.fromEntries(Object.values(CARDS).filter(c=>c.basic).map(c=>[c.id,0])),lunge:5,slice:4,haymaker:4,dagger:3,read:4,shout:4,parry:5,supper:6,sprint:9,raffle:7,tongs:6,mantle:6,fervor:7,charm:9,
  tray:6,warden:6,stew:7,bubble:9,bash:4,twins:6,retinue:5,goldleaf:6,applause:7,feast:8,banner:7,
  pulse:7,spark:7,cloak:5,delay:5,jolt:6,rift:9,replay:7,stasis:7,lag:7,coil:7,rewind:9,library:7,supernova:7,hour:9,
  thornshot:6,mist:5,syringe:7,vine:4,harvest:8,catalyst:4,pike:5,sting:6,sap:6,shell:5,briar:9,smog:7,distill:8
}
// Для гибридов учитываем и вторую ветку. Редкость задаёт базовый вес,
// а польза от условий карты зависит от доступных в колоде ресурсов.
const expansion=new Set([...expansionCards,...cards59].flatMap(([,,rows])=>rows.map(([id])=>id)))
for(const [id] of [...expansionCommons,...commons59])expansion.add(id)
for(const id of expansion){
  const c=CARDS[id]
  if(c.hero!=='pirate')quality[id]=({common:4,rare:5,epic:6,legendary:8})[c.rarity]+Number(c.cost===0&&(c.exhaust||c.type==='skill'))
  for(const key of cardBranches(id,c.hero))if(key!==c.build)partners[key].push(id)
}
const recruits=new Set(['ghostWolf','boneBear','ashBird','leapSpirit','wildCall','soulHorn','spiritRecall','moonPact','fangRush','shadeNest','oakWhistle','wolfStone','honeyHive','funeralSong','dawnHowl'])
for(const [hero,,rows] of cards59)if(hero==='pack'){
  for(const [id] of rows)if(CARDS[id].ops.some(([op])=>op.startsWith('call')||op==='returnFallen'))recruits.add(id)
}
export function value(c,s){
  const card=CARDS[c.id],build=card.build
  const support=build&&s?Math.min(1.7,s.deck.filter(x=>CARDS[x.id].build===build).length+s.relics.filter(id=>RELICS[id].build===build).length):0
  const links=build&&s?Math.min(1.5,s.deck.filter(x=>x.id!==c.id&&partners[build].includes(x.id)).length*.75):0
  const costOfDuplicate=s&&build?s.deck.filter(x=>x.id===c.id).length*2:0
  let setup=s?.hero==='murloc'?murlocDraft(s,card):0
  if(s&&expansion.has(c.id)){
    const secondary=cardBranches(c.id,s.hero).find(k=>k!==build)
    if(secondary&&s.deck.some(d=>CARDS[d.id].build===secondary))setup+=1
    if(['splinterCrown','latchBell','sunLadle','hearthBrace','shardFan','sunWindow','steelFork'].includes(c.id)&&s.deck.some(d=>CARDS[d.id].ops.some(([op])=>op==='shield')))setup+=1
    if(['rainWheel','boltPocket','echoStorm','blueFuse','flashDance'].includes(c.id)&&s.deck.some(d=>CARDS[d.id].cost===0))setup+=1
    if(['moldArrow','sporeCap','heartDrill','ivyDart','bogQueen','rustVial'].includes(c.id)&&s.deck.some(d=>CARDS[d.id].ops.some(([op])=>op==='poisonAll'||op==='poison')))setup+=1
    if(c.id==='coinLadle'&&s.deck.some(d=>d.gold))setup+=1
    if(['potionHolster','deepPockets'].includes(c.id))setup+=s.potions.length-1
    if(['looseChange','grandAuction'].includes(c.id))setup+=Math.min(2,Math.floor(s.gold/60))-1
    if(c.id==='luckyStar'&&s.deck.some(d=>CARDS[d.id].exhaust))setup+=1
    if(c.id==='sealedVault'&&s.deck.some(d=>d.id==='nestEgg'||d.id==='vaultFlight'))setup+=1
  }
  if(s?.hero==='pack'&&build){
    // Не накапливать жертвы без духов. Выбирать усилители, когда есть кому их разгонять.
    const calls=s.deck.filter(d=>recruits.has(d.id)).length
    if(recruits.has(c.id))setup+=calls*4<s.deck.length?1.5:.5
    else if(calls*5<s.deck.length)setup-=1
    if(c.id==='soulChoir'&&s.deck.some(d=>['longLeap','echoAltar','leapSpirit'].includes(d.id)))setup+=1.5
    if(c.id==='goldDen'&&s.deck.some(d=>['twinSpirit','moonPact','spiritRecall'].includes(d.id)))setup+=1.5
  }
  if(c.id==='warden'&&s?.deck.some(d=>['bash','rampart','doubleWall'].includes(d.id)))setup+=1
  if(c.id==='cloak'&&s?.deck.some(d=>d.id==='dueNow'))setup+=1.5
  if(c.id==='echoNote'&&s?.deck.some(d=>d.id==='rewoundDart'||d.id==='timeReverb'))setup+=1.5
  if(c.id==='copperCloud'&&s?.deck.some(d=>d.id==='scrapJet'||d.id==='orbitDump'))setup+=1
  if(c.id==='raffle'&&c.gold&&s?.deck.some(d=>(d.gold?CARDS[d.id].better:CARDS[d.id].cost)>=2))setup+=1
  if(c.id==='venomSpine'&&s?.deck.some(d=>['nightBrew','elixirKit','retort','lilyVial','brewerMoon'].includes(d.id)))setup+=2
  if(c.id==='redTurbine'&&s?.deck.some(d=>['scrapJet','hotLaunch'].includes(d.id)))setup+=2
  return (quality[c.id]??pirateDraft(s,c.id)??(build?3+tier[card.rarity]*.6:tier[card.rarity]))+support+links+setup+(c.gold?3:0)-costOfDuplicate
}
const max=(xs,rate)=>xs.reduce((best,x,i)=>{const v=rate(x,i);return v>best.v?{v,x,i}:best},{v:-Infinity,i:-1})
function pickAction(s){
  const b=s.battle, p=b.status, hp=s.hp
  const living=b.enemies.filter(e=>e.hp)
  const targets=targetIndices(s)
  const archon=b.enemies[0].id==='archon'?b.enemies[0]:null
  const facet=archon&&facetFor(s)
  const plan=archon&&!b.skip&&intent(s,archon)
  const clock=plan?.timer===1
  const squad=living.length===3||living.length===2&&b.type==='elite'
  const target=max(targets,index=>{
    const f=b.enemies[index],plan=intent(s,f)
    if(f.id==='prism'){
      if(poisonTick(f.status)>=f.hp)return -Infinity
      if(archon.status.shield||archon.hp+archon.block>18)return 60-f.hp-f.block
    }
    if(!squad)return -f.hp-f.block+(plan.type==='attack'?6:0)
    if((f.status.poison||0)>=f.hp)return -1000
    const threat=plan.type==='attack'?plan.damage*plan.hits:plan.type==='aid'?9:0
    return threat*1.35+4*(f.status.ritual||0)-f.hp-f.block-(f.status.shield?6:0)
  }).x
  const e=b.enemies[target]
  let incoming=0,shield=p.shield||0
  for(const enemy of living){
    const plan=intent(s,enemy)
    if(poisonTick(enemy.status)>=enemy.hp&&!(enemy===archon&&enemy.phase===1))continue
    for(let i=0;i<plan.hits;i++){if(shield)shield--;else incoming+=plan.damage}
  }
  const beasts=b.pack||[],front=beasts[0]
  const drones=b.drones||[],gems=b.hand.filter(c=>c.id==='gem').length
  const firepower=(type,skip=0)=>drones.reduce((v,d,i)=>v+(i>=skip&&(!type||d.type===type)?d.power:0),0)
  // Щитовые дроны дадут Блок до удара. Залпом можно завершить бой без лишнего расхода карт.
  const danger=Math.max(0,incoming-b.block-(front?.hp||0)-firepower('shield'))
  const breathValue=()=>living.reduce((v,t)=>v+Math.min(t.hp+t.block,8+7*(s.act-1)+(b.form==='fire'?3:0)+2*(t.status.burn||0)),0)
  const charged=b.hand.some(c=>['fireTongue','coalShower','hotBellows'].includes(c.id)&&playCost(c,s)<b.energy)
  const rattle=d=>{
    const power=spiritPower(b,d)
    const base=d.kind==='bear'?Math.min(power,danger)+5:d.kind==='wolf'?power+3:d.kind==='phoenix'?power*living.length:0
    return (base+leaps(d)*(beasts.length>1?2:0))*(d.fused?2:1)
  }
  function recipient(id){
    if(!front)return 0
    const action=CARDS[id].ops.find(([op])=>op==='twinSpirit'||op==='secondSpring')
    if(action)id=action[0]
    return max(beasts,(d,i)=>{
      if(id==='twinSpirit'){
        const other=beasts[i+1]||beasts[i-1]
        return rattle(d)-(d.fused?16:0)-(other?.gold?14:0)-(other?.reborn?4:0)
      }
      if(id==='funeralPyre')return rattle(d)*echoFactor(b)+(d.reborn?9:0)-d.hp*.3
      if(id==='longLeap')return (beasts[i+1]||beasts[i-1]?2:0)+(d===front?1:0)
      if(id==='secondSpring')return (d.reborn?0:10)+rattle(d)*.5+(d===front?5:0)
      if(id==='rebirth')return d.reborn?-100:d.kind==='wolf'?10:d.kind==='bear'?9:5
      if(id==='doubleLeap')return d===front?10:4
      return (d.kind==='phoenix'?8*living.length:d.kind==='wolf'?7:d.kind==='bear'?Math.min(10,danger)+2:beasts.length>1?4:0)+d.jumps+(d.reborn?2:0)
    }).i
  }
  const critical=danger>=hp*.45||hp<s.maxHp*.28
  // Раскопка видна только после решения сыграть карту. До этого её содержимое не учитываем.
  function chooseItem(index){
    const options=cardOptions(s,index)
    if(!options?.items.length)return
    const {id,kind,items}=options
    return max(items,item=>{
      if(kind==='house')return value(item,s)+CARDS[item.id].cost*.8
      if(kind==='hand'){
        if(id==='fuelBolt')return ['curse','status'].includes(CARDS[item.id].type)?30:-value(item,s)
        const marks=(b.triplets[item.id]||0)+(b.hand[index].gold?3:2)
        return value(item,s)+Math.min(3,marks)*2+(marks>=3?10:0)
      }
      switch(item.key){
        case 'str':return b.turn<3?10:6
        case 'dex':return danger>=hp||b.type==='boss'?12:5
        case 'poisonAll':return item.n*living.length*1.6+(p.carrier?3:0)
        case 'block':return Math.min(item.n,danger)*1.6
        case 'energy':return b.hand.length>=3&&b.energy<3?12:5
        case 'draw':return b.hand.length<=2||b.energy>=3?12:4
        default:throw Error('Неизвестная микстура '+item.key)
      }
    }).i
  }
  const pot=s.potions.findIndex(id=>{
    if(id==='discover'&&b.hand.length===10||id==='reforge'&&!b.hand.length)return false
    const pressure=b.type!=='fight'||critical||s.potions.length===potionSlots(s)
    const crowded=living.length>1
    if(POTIONS[id].hero==='murloc')return murlocPotion(id,b,danger,pressure,crowded)
    if(id==='fireTea')return critical||pressure&&(danger>=6||b.breathMeter===2)
    if(id==='nestMilk')return danger>=10||pressure&&b.hand.some(c=>c.id==='vaultFlight')
    if(id==='echoWine')return critical||pressure&&b.breathMeter>0
    if(id==='sunFlask')return pressure||crowded
    if(id==='seaRum')return pressure||danger>=10
    if(id==='blackPowder')return critical||crowded||b.kegs>=2||pressure
    if(id==='liquidGold')return b.hand.length<=7&&(pressure||!b.energy)
    if(id==='foamAle')return danger>=Math.min(hp,11)||danger>=7&&pressure
    if(id==='liquidSecond')return b.hand.length<10&&(crowded||critical||pressure&&(b.chain===2||b.hand.length<=2))
    if(id==='caustic')return b.hand.length<10&&(crowded||pressure||danger>=13)
    if(id==='ignition')return pressure||danger>=12
    if(id==='packBrew')return critical||pressure&&(!front||beasts.length>=2||b.turn>1)
    if(id==='emberFeather')return pressure||crowded&&beasts.length<4
    if(id==='crownDew')return pressure&&b.hand.length>=3||danger>=15
    if(id==='stormHeart')return pressure||crowded
    if(id==='nightshade')return critical||pressure||crowded&&hp<=s.maxHp-6
    if(id==='dynamoBrew')return pressure&&(drones.length>=2||b.energy===0)||danger>=18
    if(id==='granite')return danger>=11||critical
    if(id==='continuum')return pressure&&b.hand.some(c=>CARDS[c.id].type!=='attack'&&CARDS[c.id].cost)
    if(id==='rubyWine')return pressure&&b.hand.length<=8
    if(id==='oil'||id==='rivender')return pressure||danger>=15
    if(id==='life')return hp<=s.maxHp-16
    if(id==='frost'||id==='divine')return danger>10||danger>=hp
    if(id==='fire'||id==='thunder')return critical||s.potions.length===potionSlots(s)&&e.hp>=16||b.type==='boss'||id==='thunder'&&living.length>1
    return (b.type!=='fight'||critical||s.potions.length===potionSlots(s))&&b.turn===1||critical&&e.hp>=18
  })
  if(pot>=0){
    const cards=potionOptions(s,pot)
    const choice=!cards?undefined:s.potions[pot]==='discover'?max(cards,c=>value(c,s)).i:cards.flatMap((c,i)=>!canPlay(s,i)||value(c,s)<3?[i]:[])
    if(!Array.isArray(choice)||choice.length)return {type:'potion',index:pot,target,choice}
  }
  // Защитным навыком выгодно снять щит или ослабить сильного врага до первой атаки.
  // При равном эффекте сохраняем обычную цель, а провокацию учитывает targetIndices.
  const aim=[]
  function openDefense(i,k,n){
    const rate=j=>{
      const t=b.enemies[j],st=t.status
      if(k==='corrosion'){
        if(st.evade)return 0
        return (st.shield?8:0)+Math.min(4*n,t.block)+Math.min(n,8-(st.corrosion||0))*(st.poison?5:3)
      }
      return (st.shield?14:0)+Math.min(16,t.block)+Math.min(st.str||0,n)*(1+(intent(s,t).hits||0))
    }
    const best=max(targets,rate)
    aim[i]=best.v>rate(target)?best.x:target
    return best.v
  }
  const choice=max(b.hand,(c,i)=>{
    if(!canPlay(s,i))return -Infinity
    // Боту нужны только цена и операции. Разметка описания и прогноз для интерфейса здесь не используются.
    const info=CARDS[c.id], cost=playCost(c,s)
    let a=0,def=0,v=0
    const str=p.str||0
    for(const [k,x,y] of c.triplet?[...info.ops,...info.ops]:info.ops){
      const n=(c.gold?y:x)+(c.id==='gem'?(p.enrich||0):0)
      if((c.id==='acidApron'||c.id==='rustVial')&&k==='corrosion'||c.id==='ironFeather'&&k==='rendWing'){
        v+=openDefense(i,k,n)
        continue
      }
      switch(k){
        case 'clean':v+=['poison','weak','vuln','bleed'].some(k=>p[k])?8:0;break
        case 'outbreak':v+=living.reduce((sum,t)=>sum+(t.status.poison||0),0)*n;break
        case 'inspiration':v+=n*(b.turn<3?4:2);break
        case 'fullOrder':v+=n*(b.turn<3?2:1);break
        case 'delayedBolt':v+=6*n*living.length;break
        case 'delayedGuard':v+=5*n*(b.type==='boss'?1:.72);break
        case 'nextEnergy':v+=n*(b.hand.length>1?5:3);break
        case 'assembly':v+=n*(b.turn<3?12:5);break
        case 'chipOff':v+=drones.length?Math.max(0,5-(drones[0].mega?5:0)):0;break
        case 'leapGift':v+=front?n+5:0;break
        case 'packWard':v+=n*(b.turn<3?5:2);break
        case 'markedGuard':v+=n*(e.status.blackMark?7:3);break
        case 'stripArmor':v+=s.hero==='pirate'?4:Math.min(n,e.block);break
        case 'roarHit':a+=n+str+2*b.cries;break
        case 'turnHit':a+=n+str+3*b.shifts;break
        case 'emberHit':a+=n+str+(e.status.burn||0);break
        case 'diveHit':a+=(n+Math.floor(b.block/2))*(e.hp*2<=e.maxHp?2:1)+str;break
        case 'breath':v+=breathValue()*(charged?.45:1);break
        case 'kindle':case 'scorch':case 'burn':v+=n*1.6+(k==='kindle'?Math.max(0,(e.status.burn||0)-(e.copiedBurn||0)):0);break
        case 'battlecry':case 'rallyCall':
          if(k==='battlecry')v+=n*living.length*(1+Math.min(p.choirDrake||0,2))
          else def+=n*(1+Math.min(p.choirDrake||0,2))
          if((p.choirDrake||0)+b.breathMeter>=2)v+=breathValue()*(charged?.5:1)
          break
        case 'shift':
          def+=6*Math.floor((n+(b.form==='fire'?1:0))/2)
          if(n+b.shifts%3>=3)v+=14
          if(n+b.breathMeter>=3)v+=breathValue()*(charged?.5:1)
          if(p.slipstream&&b.shiftTurn!==b.turn)v+=9
          break
        case 'incubate':v+=b.hand.some(h=>h!==c&&retained(h.id))?9:0;break
        case 'rendWing':v+=e.block+(e.status.shield?14:0)+Math.min(e.status.str||0,n)*2;break
        case 'choirDrake':case 'smolder':case 'brooding':case 'slipstream':v+=b.turn<=2?14:5;break
        case 'paradox':
          v+=c.id==='echoNote'&&b.hand.some(d=>(d.id==='rewoundDart'||d.id==='timeReverb')&&playCost(d,s)<=b.energy-cost)?6*n:4
          break
        case 'paradoxHit':case 'paradoxWave':case 'hallHit':case 'banquet':
        case 'microCut':case 'microWave':case 'barrowHit':case 'barrowWave':case 'markedShot':
          a+=n+str+fifthBonus(p,k,n,e)
          if(k==='microWave')v+=(living.length-1)*a
          break
        case 'traceCard':v+=b.previous?12:0;break
        case 'handMarks':case 'handCut':v+=b.hand.length*2;break
        case 'corrosion':case 'corrodeAll':v+=3*n+Math.min(6,e.block)+(e.status.shield?8:0);break
        case 'acidBatch':v+=gems*7;break
        case 'microbots':
          v+=5+n*2
          if(c.id==='copperCloud'&&drones.length===5)v+=living.length*Math.min(999,(p.microbots||0)+n)
          break
        case 'overload':{
          const sand=c.id==='sandEngine',extra=sand?info.ops[0][c.gold?2:1]:0
          v+=Math.min(n,drones.length+(sand?2:0))*Math.max(1,(p.microbots||0)+extra)*living.length
          break
        }
        case 'barrowGuard':def+=n+2*(p.barrow||0);break
        case 'callAncestors':case 'returnFallen':v+=10+(p.barrow?6:1);break
        case 'blackMark':v+=e.status.blackMark?1:9;break
        case 'vaultRam':a+=n+str+(p.reserve||0);def+=Math.floor((p.reserve||0)/2);break
        case 'doubleWall':def+=n+wallBase(b)+(p.dex||0);a+=def;break
        case 'shardCount':a+=n+str+4*(b.broken||0);break
        case 'ricochetHalo':v+=n*living.length*Math.min(3,1+(b.broken||0))+4;break
        case 'signetMark':v+=b.hand.some(d=>d!==c&&!d.temp&&n+(b.triplets[d.id]||0)>=3)?15:b.hand.length>1?4:-12;break
        case 'burnish':v+=Math.min(3,b.hand.filter(d=>d!==c&&d.gold).length+n)*4;break
        case 'tapUp':v+=Math.min(n,6-levelOf(b))*3;break
        case 'houseDraft':v+=7+levelOf(b)*1.5;break
        case 'highTable':def+=n+2*levelOf(b)+(p.dex||0);v+=(levelOf(b)>=3?3:0)+(levelOf(b)>=5?9:0);break
        case 'sixStars':a+=n+str+4*levelOf(b);v+=(living.length-1)*a;break
        case 'liveWire':v+=p.liveWire?1:b.turn<3?12:6;break
        case 'fuelBolt':v+=b.hand.length>1?n*living.length+8+(p.ashWard||0):-10;break
        case 'ashComet':a+=n+str+4*b.exhaust.length;break
        case 'dueNow':v+=6*living.length*((p.delayedBolt||0)+1)+3*(p.delayedDraw||0);def+=5*(p.delayedGuard||0);break
        case 'dejaVu':v+=b.previous?value(b.previous,s)*1.4+CARDS[b.previous.id].cost*4:b.hand.length===1?2:0;break
        case 'thunderCoil':v+=n*(b.turn<=2?7:4);break
        case 'rainCall':v+=living.length*(p.storm||0);break
        case 'cloudBank':def+=n+(p.storm||0)+(p.dex||0);break
        case 'circuitRun':v+=(b.chain+n+1>=3?(p.storm||0)+6:3)*living.length;break
        case 'supercell':a+=n+str+3*(b.circuits||0);v+=a*(living.length-1);break
        case 'bileShell':def+=n+(p.dex||0)+Math.floor(living.reduce((v,t)=>v+(t.status.poison||0),0)/2);break
        case 'feverBurst':a+=n+str+5*['weak','vuln','poison','bleed'].filter(key=>e.status[key]).length;break
        case 'gemPulse':v+=p.gemPulse?(n>p.gemPulse?4:1):9+Math.min(n,gems)*3;break
        case 'rubySalvo':a+=n+str+5*gems;v+=gems*(8+(p.enrich||0)*2);def+=salvoBlock(s);break
        case 'thornLash':a+=n+str;v+=(p.thorns||0)*(s.hp*2<=s.maxHp?2:1);break
        case 'lastRoot':v+=n*(s.hp*2<=s.maxHp?6:3);break
        case 'nightBrew':v+=n*(living.length+2);break
        case 'retort':v+=n*2+Math.max(7,6*living.length)+(p.nightBrew||0);break
        case 'elixirKit':v+=Math.max(7,Math.min(12,danger)*1.6)+(p.nightBrew||0);break
        case 'venomSpine':a+=n+str+(p.thorns||0)+(e.status.poison||0)+4*(b.mixtures||0);break
        case 'goldRain':a+=n+str+2*s.deck.filter(d=>d.gold).length+5*(b.merges||0);v+=(living.length-1)*a;break
        case 'silentStorm':a+=n+str+4*(b.zero||0);v+=(living.length-1)*a;break
        case 'ironSun':a+=n+str+5*(p.overheat||0);v+=(living.length-1)*a;break
        case 'arcBank':def+=n+4*((p.nextEnergy||0)+firepower('energy'))+(p.dex||0);break
        case 'carpetFly':a+=n+str+firepower('attack')+(p.overheat||0);v+=(living.length-1)*a;break
        case 'flagCarrier':v+=(5-drones.length)*(6+(p.overheat||0));break
        case 'moduleFusion':{
          const parts=drones.slice(0,2),power=parts.reduce((sum,d)=>sum+d.power,0)+3*(2-parts.length)
          v+=7+Math.min(15,danger)+power*(parts.some(d=>d.type==='energy')||parts.length<2?1.5:.6)
          break
        }
        case 'emp':v+=danger*.33+living.reduce((v,t)=>v+t.block,0)+2*n;break
        case 'reserveCell':v+=p.nextEnergy?Math.min(15,danger)+6+n*3:b.hand.length>2?1:6;break
        case 'plasmaCut':a+=n+str+3*((b.spent||0)+cost);break
        case 'scrapJet':a+=n+str+2*(drones[0]?.power||0)+(p.overheat||0);v+=(p.redTurbine?firepower(null,1):0)-(drones[0]?.mega?7:0);break
        case 'redTurbine':v+=s.deck.some(d=>['scrapJet','hotLaunch'].includes(d.id))?10:1;break
        case 'hotLaunch':v+=drones.length?firepower(null,1)*(p.redTurbine?2:1)+4:1;break
        case 'overheat':v+=4*n;break
        case 'gearTracks':def+=n+2*(p.overheat||0)+(p.dex||0);break
        case 'funeralPyre':if(front)v+=rattle(beasts[recipient(c.id)])*(echoFactor(b)+n);break
        case 'soulChoir':v+=4+beasts.reduce((sum,d)=>sum+leaps(d)+2,0)*echoFactor(b);break
        case 'longLeap':v+=beasts.length>=2?8+3*n+(p.soulChoir?6:0):3;break
        case 'secondSpring':v+=n+5+(beasts.some(d=>!d.reborn)?5:0);break
        case 'stampede':v+=beasts.reduce((sum,d)=>sum+huntPower(b,d),0);break
        case 'twinSpirit':v+=front?9+rattle(beasts[recipient(c.id)])+(p.goldDen||0)*beasts.length:0;break
        case 'goldDen':v+=n*(2+goldBeasts(b)*beasts.length)+beasts.filter(d=>d.reborn).length*2;break
        case 'sunriseFang':a+=n+str+7*goldBeasts(b)+3*(b.rebirths||0);break
        case 'moonPact':v+=20+echoFactor(b)*4;break
        case 'callWolf':v+=8+(p.packPower||0)+b.huntBase*.5;break
        case 'callBird':v+=12*living.length+(p.packPower||0);break
        case 'callBear':v+=danger?14:7;break
        case 'callFrog':v+=beasts.length?5:3;break
        case 'claw':a+=n+2*b.rattles+str;break
        case 'packBite':a+=n+str+(p.packPower||0)+2*beasts.length;break
        case 'leapBite':a+=n+str+3*beasts.reduce((sum,d)=>sum+d.jumps+Number(d.kind==='frog'),0);break
        case 'rattleEcho':v+=Math.min(n,2-(p.rattleEcho||0))*14;break
        case 'feign':v+=n*8*(1+(p.rattleEcho||0));break
        case 'chorus':v+=beasts.length*9;break
        case 'release':v+=beasts.reduce((sum,d)=>sum+rattle(d)*echoFactor(b)-(d.reborn?0:d.hp*.6+huntPower(b,d)),0);break
        case 'devour':v+=22;break
        case 'reborn':v+=beasts.some(d=>!d.reborn)?10:-5;break
        case 'allReborn':v+=beasts.length*6;break
        case 'recall':v+=b.lastSpirit?14:5;break
        case 'mendPack':v+=beasts.length*n;break
        case 'toll':v+=front?6:0;break
        case 'packLeader':case 'packHatch':case 'packFury':v+=b.turn<=2?12:5;break
        case 'hit':a+=n+str;break
        case 'tillHit':a+=n+str+Math.floor(s.gold/20);break
        case 'discardHit':a+=n+str+b.discard.length;break
        case 'flaskWall':def+=cardBlock(s,n+4*s.potions.length,c);break
        case 'pair':a+=2*(n+str);break
        case 'all':a+=n+str;v+=(living.length-1)*(n+str);break
        case 'block':def+=cardBlock(s,n,c);break
        case 'shield':v+=Math.min(17,danger)+n*(p.shield?3:6);break
        case 'poison':v+=n*2;break
        case 'poisonAll':v+=n*2*living.length;break
        case 'multiply':v+=Math.max(0,(e.status.poison||0)-(e.multiplyTurn===b.turn?e.copiedPoison:0))*(n-1)*1.6;break
        case 'weak':case 'weakAll':v+=danger*.35+n;break
        case 'vuln':v+=4*n;break
        case 'str':{
          // Временная Сила пригодится, только если в руке осталась доступная атака.
          const bonus=c.id==='gem'?p.enrich||0:0
          v+=(n-bonus)*(b.turn<=3?4:2)
          if(bonus&&b.hand.some(d=>CARDS[d.id].type==='attack'&&playCost(d,s)<=b.energy-cost))v+=bonus*2
          break
        }
        case 'dex':case 'thorns':v+=n*(b.turn<=3?4:2);break
        case 'ritual':case 'armor':case 'venom':case 'acid':case 'storm':case 'spring':v+=n*4+4;break
        case 'regen':case 'heal':v+=Math.min(n*2,s.maxHp-hp)*2;break
        case 'draw':v+=n*(b.energy-cost?3:1);break
        case 'delayedDraw':v+=Math.min(n,Math.max(0,5-(p.delayedDraw||0)))*(b.hand.some(d=>d.id==='dueNow')?3:2);break
        case 'prizeCut':{
          // Добор уже оценён. Среднюю скидку считаем по видимым платным картам.
          const paid=b.hand.filter(d=>d!==c).map(d=>playCost(d,s)).filter(price=>price>0)
          if(paid.length)v+=5*paid.reduce((sum,price)=>sum+(n===1?Number(price-1<=b.energy-cost):price),0)/paid.length
          break
        }
        case 'lightning':a+=n;v+=n*(living.length-1);break
        case 'bash':a+=n+b.block+str+(c.id==='gateCrash'?def:0);break
        case 'combo':a+=n+b.plays*3+str;break
        case 'pike':a+=n+2*((p.thorns||0)+(c.id==='roseQueen'?info.ops[0][c.gold?2:1]:0))+str;break
        case 'sting':a+=n+(e.status.poison||0)+str;break
        case 'surge':a+=n*b.energy+str;v+=a*(living.length-1);break
        case 'gilded':a+=n+3*s.deck.filter(c=>c.gold).length+str;break
        case 'gem':case 'prime':v+=n*9;break
        case 'rewind':v=b.energy===0||b.hand.length===1?25:-50;break
        case 'extra':v+=n*14+danger;break
        case 'copy':case 'polish':v+=b.hand.length>1?4*n:0;break
        case 'echo':case 'energy':case 'nextFree':v+=n*8;break
        case 'reserve':case 'hold':v+=Math.min(n,b.block||4);break
        case 'rampart':a+=n+b.block;break
        case 'backflash':case 'resonance':v+=p.shield?14:6;break
        case 'flare':v+=p.shield?18:0;break
        case 'fortune':a+=n+str;break
        case 'prospect':a+=n+str+3*b.hand.filter(d=>d!==c&&d.gold).length+5*(b.merges||0);break
        case 'aureole':a+=n+str+6*(p.shield||0);break
        case 'conductor':a+=n+str+3*(b.zero||0);break
        case 'bloodshot':a+=n+str+4*(b.gems||0);break
        case 'hallmark':v+=b.hand.some(d=>d.gold)?12:6;break
        case 'voltage':v+=n*living.length*(2+b.hand.filter(d=>d!==c&&!playCost(d,s)).length);break
        case 'duplicate':v+=b.hand.length>1?12:5;break
        case 'paradoxWall':v+=n*(p.duplicate||p.echo?2:1);break
        case 'carrier':v+=living.length>1?n+5:1;break
        case 'acidBristle':v+=n*(p.thorns?5:3);break
        case 'turbine':v+=n*(b.turn<=2?12:6);break
        case 'soulNet':case 'pawPrint':v+=n*(1+beasts.length);break
        case 'packPower':v+=n*(1+beasts.length);break
        case 'evade':v+=living.some(f=>intent(s,f).type==='debuff')?10:4;break
        case 'botGun':case 'botGuard':case 'botCell':{
          const launchedPower=k==='botCell'?1:3+Math.floor(s.act/2)+(p.overheat||0)
          if(k==='botGuard')def+=n*launchedPower
          v+=n*(k==='botCell'?(b.energy>4?1:6):8+(p.overheat||0))
          // На полной орбите старый дрон вылетит. Нельзя бесконечно менять Флагман на слабые модули.
          if(drones.length+n>5)v+=living.length*(p.microbots||0)-Math.max(0,drones[0].power-launchedPower)*2
          break
        }
        case 'magnet':v+=6+Math.min(13,danger)+n*drones.length*2;break
        case 'rail':a+=n+str+firepower();break
        case 'swarmFire':a+=n+str+drones.length*3;break
        case 'arcWelder':a+=n+str+3*(firepower('energy')+(p.nextEnergy||0));break
        case 'fuse':v+=n*5+4*firepower('energy');break
        case 'sortie':v+=n*(firepower('attack')+Math.min(danger,firepower('shield')));break
        case 'salvage':v+=b.discard.length?10:0;break
        case 'price':v-=s.hp<=n?500:n*1.5;break
        case 'balmHeal':v+=Math.min(n,p.thorns||0,s.maxHp-hp)*3;break
        case 'balm':v+=s.hp<s.maxHp?8:4;break
        case 'enrich':case 'prism':case 'crystal':v+=8;break
        case 'sift':case 'flux':case 'wisp':case 'ashWard':v+=b.exhaust.length?7:4;break
        default:if(info.hero!=='murloc')v+=info.type==='power'?7:4
      }
    }
    // При полной руке с запасом бесплатных навыков выгоднее сначала
    // сыграть атаку. Иначе «Разлом секунд» может бесконечно добирать себя.
    if(c.id==='rift'&&b.hand.length===10&&p.nextFree>=2)v-=32
    // Дирижёр защищается от серии навыков. Сначала расходуем Эхо на атаку.
    if(e.status.magnetism&&p.echo&&info.type==='attack')v+=18
    // У Зеркала важна пара соседних карт. Часам мешают реальные траты, без скидок.
    if(plan?.mirrorShield&&(info.type==='attack'||info.type==='skill')){
      const other=info.type==='attack'?'skill':'attack'
      if(b.mirrorLast===other)v+=18
      else if(b.hand.some((d,j)=>CARDS[d.id].type===other&&canPlay(s,j)&&playCost(d,s)<=b.energy-cost))v+=6
    }
    if(clock&&b.spent<3&&cost)v+=Math.min(cost,3-b.spent)*6
    if(s.hero==='murloc'){
      const sea=murlocRating(s,c,e,cost,danger,living.length)
      a+=sea.a;def+=sea.def;v+=sea.v
    }
    if(s.hero==='pirate')v+=pirateRating(s,c,e,danger)
    if(s.hero==='mech'){
      if(c.id==='reserveCell'&&!p.nextEnergy&&firepower('energy')&&b.hand.some(d=>d.id==='sortie'))v-=8
      if(c.id==='sortie'&&b.hand.some(d=>d.id==='lodestone'&&playCost(d,s)+cost<=b.energy))v*=.55
      if(c.id==='riveter'&&drones.length<4&&b.hand.some(d=>d.id==='lodestone'&&playCost(d,s)+cost<=b.energy))v+=12
    }
    if(s.hero==='dragon'){
      // Выдержка растёт только у оставшихся карт. Придерживаем их, пока есть чем закрыться.
      if(c.id==='nestEgg'&&!c.age&&b.hand.length>1&&e.hp>12)v-=10
      if(c.id==='oldCoin'||c.id==='nestMantle'||c.id==='rubyShell')def+=ageBonus(c)
      else if(c.age){
        a+=ageBonus(c)
        if(c.id==='hatchChorus')v+=(living.length-1)*ageBonus(c)
      }
      if(c.id==='agedGold'||c.id==='vaultFlight')v-=cost*5
      if(c.id==='cliffDrop'&&b.hand.some(d=>d.id!==c.id&&CARDS[d.id].ops.some(([k])=>k==='block')&&playCost(d,s)+cost<=b.energy))v-=9
      if(b.form==='fire'&&a)a+=2
      if(b.form==='scale'&&def)def+=2
    }
    if(s.hero==='keeper'&&b.orderBook&&((info.type==='skill'&&!b.skills)||(info.type==='attack'&&!b.attacks)||(info.type==='power'&&!b.talents)))v+=4
    for(const enemy of living){
      const st=enemy.status
      if(!b.plays&&(st.leadAttack&&info.type==='attack'||st.leadSkill&&info.type==='skill'))v+=10
      if(st.reserveTax&&cost&&cost===b.energy&&danger)v-=st.reserveTax
      if(st.ventSteam&&b.plays<2)v+=4
      if(st.diveHunt&&!b.attacks&&info.type==='attack')v+=8
      if(st.shardStorm&&[2,3].includes(b.plays)&&danger)v-=st.shardStorm
    }
    if(e.status.wager&&cost>=2)v-=Math.min(6,a)
    if(e.status.pressDie===(info.type==='attack'?1:info.type==='skill'?2:-1))v-=e.phase===2?9:4
    if(['bellringer','bellBat'].includes(e.id)&&((b.attacks&&!b.skills&&info.type==='skill')||(b.skills&&!b.attacks&&info.type==='attack')))v+=7
    if(s.hero==='pack'&&['feastSpirit','funeralPyre'].includes(c.id)&&front){
      const d=beasts[recipient(c.id)]
      if(!d.reborn&&e.hp+e.block>rattle(d)*(1+echoFactor(b)))v-=Math.min(16,d.hp+huntPower(b,d))
    }
    if(s.hero==='alchemist'&&c.id==='gem'&&b.hand.some((d,j)=>d.id==='rubySalvo'&&canPlay(s,j)))v-=10
    const dmg=Math.floor(a*(p.weak?.75:1)*(e.status.vuln?1.5:1))
    v+=dmg+Math.min(danger,def)*1.6
    assert(Number.isFinite(v),c.id)
    if(e.id==='prism'&&archon.phase===2&&!archon.status.shield&&info.type==='attack'&&
       Math.floor(a*(p.weak?.75:1)*(archon.status.vuln?1.5:1))>=archon.hp+archon.block){
      aim[i]=0
      v+=200
    }else if(!e.status.shield&&dmg>=e.hp+e.block)v+=60
    if(squad&&info.ops.some(([k])=>areaStrike(k)||['battlecry','lightning','poisonAll','corrodeAll'].includes(k))){
      // Учитываем цели, которых залп добьёт, даже если перед ними есть защитник.
      for(const f of living)if(f!==e)v+=!f.status.shield&&a>=f.hp+f.block?18:4
    }
    // Затяжная прокрутка Навыков кормит броню Дирижёра. Дожимаем Атаками,
    // а пустой цикл прерываем, чтобы получить новую руку.
    if(b.plays>=12&&e.id==='conductor'){
      if(info.type==='attack')v+=35
      else if(info.type==='skill'&&b.block>=incoming)return -Infinity
    }
    if(!cost)v+=3
    if(s.hero==='keeper'){
      const marks=(b.triplets[c.id]||0)+(c.gold?2:1)
      if(marks>=3)v+=b.apex?7:17
      if(marks===2&&!b.apex)v+=2
    }
    if(s.hero==='chrono'&&b.chain===2)v+=4
    if(c.id==='scam'||c.id==='debt')v+=3
    if(p.duplicate&&s.relics.includes('borrowedBell')&&cost>=2)v+=a+Math.min(danger,def)
    if(b.ribbonTarget!=null&&b.ribbonTurn!==b.turn&&target!==b.ribbonTarget&&info.type==='attack')v+=Math.min(4,danger)
    return v/(cost||.65)
  })
  if(choice.v>0){
    const action={type:'play',index:choice.i,target:aim[choice.i]??target}
    if(front)action.spirit=recipient(b.hand[choice.i].id)
    const selected=chooseItem(choice.i)
    if(selected!==undefined)action.choice=selected
    return action
  }
  return {type:'end'}
}
// Стоимость новых предметов зависит от оставшегося пути и доступных источников эффекта.
function treasureValue(s,id){
  const count=fn=>s.deck.filter(c=>fn(CARDS[c.id])).length
  const support=()=>count(c=>relicBranches(id,s.hero).includes(c.build))
  switch(id){
    case 'brassHook':case 'glassFloat':return 1+count(c=>c.ops.some(([k])=>k==='fishing'||k==='fishCopy'))
    case 'reefMask':case 'toxicComb':return 3+count(c=>c.ops.some(([k])=>k==='feedAll'))
    case 'coralIdol':case 'tideStone':return 4+support()
    case 'baitBox':case 'schoolWhistle':case 'shrimpPin':case 'gillBand':return 3+support()
    case 'quenchCup':return 2+s.potions.length
    case 'trailRibbon':return count(c=>c.type==='attack')>=6?2:1
    case 'trailTent':case 'cashTag':return s.act===1&&s.gold>185?1:0
    case 'laurel':return s.act===3?0:s.hp<s.maxHp*.55?1:3
    case 'snowshoe':return s.hp<s.maxHp*.5?4:3
    case 'brassLadle':case 'skyPrism':case 'etchedSpoon':case 'ingotMould':
    case 'memoryKnot':case 'signalRocket':case 'eggPouch':return Math.min(5,1+support())
    case 'spareWheel':return s.deck.length<=14?2:1
    case 'ashTinder':return count(c=>c.exhaust)*.6
    case 'glassSpur':return s.hp>s.maxHp*.65&&count(c=>c.type==='attack')>=6?2:0
    case 'pageTab':return count(c=>c.cost>=2)>=4?1:2
    case 'houseTray':return count(c=>c.type==='power')?1+support():0
    case 'acidSpur':return support()+(s.relics.includes('etchedSpoon')?2:0)
    case 'stormJar':case 'carbonBrush':case 'graveLantern':case 'powderHorn':case 'scaleWall':return 1+support()
  }
}
export function decide(s){
  switch(s.phase){
    case 'gift':return {type:'gift',index:max(s.roadGifts,g=>{
      switch(g.kind){
        case 'gold':return 3
        case 'health':return 6.5
        case 'potion':return ['mana','dupe','fire','draw'].includes(g.id)?5:3.5
        case 'credit':return s.maxHp>=70?4.5:2
        case 'trade':return value(g,s)+.25
        case 'polish':return value(g,s)*.6+1
        case 'rare':return value(g,s)-2.5
      }
    }).i}
    case 'battle':return pickAction(s)
    case 'accessory':return {type:'accessory',index:max(s.accessory.options,id=>{
      const r=RELICS[id]
      return treasureValue(s,id)??(s.deck.filter(c=>CARDS[c.id].build===r.build).length+Number(r.set===s.hero)+Number(['trinity','sundial','porcupine','metronome','spores','paladin'].includes(id)))
    }).i}
    case 'map':{
      // На усиленной карте избегаем развилок, за которыми остаётся только элита.
      const fragile=s.act===1&&s.hp<s.maxHp*.85
      const weights={boss:10,rest:s.hp<s.maxHp*.73?8:4,event:5,elite:!fragile&&s.hp>s.maxHp*(s.act===2?[.7,.75,.80,.85][Math.min(3,s.ascension||0)]:.7)?6:1,shop:s.gold>=105?7:2,fight:3}
      const path=max(available(s),node=>{
        const trap=s.act===1&&node.next.length&&node.next.every(id=>s.map.find(n=>n.id===id)?.type==='elite')
        return weights[node.type]-(trap?4:0)+(node.hazard?(s.hp>s.maxHp*.85?.2:-.5):0)
      })
      return {type:'node',id:path.x.id}
    }
    case 'reward':{
      const c=max(s.reward.cards,c=>value(c,s))
      return c.v>=Math.min(9,4+Math.floor(Math.max(0,s.deck.length-10)/3))?{type:'take',index:c.i}:{type:'leave'}
    }
    case 'rest':{
      const c=max(s.deck,c=>c.gold?-Infinity:value(c,s))
      return s.hp<s.maxHp*.66||c.i<0?{type:'rest'}:{type:'forge',index:c.i}
    }
    case 'shop':{
      const bad=s.deck.findIndex(c=>removable(c)&&['status','curse'].includes(CARDS[c.id].type)&&!c.gold)
      const afford=s.shop.removal!==null&&s.gold>=s.shop.removal&&s.deck.length>7
      if(afford&&bad>=0)return {type:'remove',index:bad}
      const item=max(s.shop.items,c=>{
        if(c.price>s.gold||c.sold)return -Infinity
        if(c.type==='card')return value(goldenWindow(s)?{...c,gold:true}:c,s)-5
        if(c.type==='relic')return treasureValue(s,c.id)??(['die','purse','clover','pillow','flute','coin'].includes(c.id)?0:4)
        return s.potions.length<2&&s.gold>=55?.5:0
      })
      // Оставляем деньги на покупку после ролла. Сильную карту или реликвию берём сразу.
      const fee=rerollPrice(s)
      if(item.v<3&&s.gold>=fee+115&&canReroll(s)&&!s.shop.rerolls)return {type:'reroll'}
      if(item.v>0)return {type:'buy',index:item.i}
      const i=s.deck.findIndex(c=>CARDS[c.id].basic&&CARDS[c.id].type==='skill'&&!c.gold)
      if(i>=0&&afford)return {type:'remove',index:i}
      if(canReroll(s)&&(!fee||s.gold-fee>=65&&
        s.shop.items.filter(g=>!g.sold&&g.type!=='potion').length>=3))return {type:'reroll'}
      return {type:'leave'}
    }
    case 'event':{
      if(s.event.outcome!==null)return {type:'continue'}
      // Оцениваем доплату, фактическое лечение, качество награды и потерю
      // конкретных карт. Не смотрим на будущий случайный результат.
      const offered=[]
      const choice=max(EVENTS[s.event.id].options,(o,i)=>{
        if(!canChoose(s,i))return -Infinity
        if(!o.effect)return 0
        const score={relic:9,forge:5,upgrade:7,specialize:9,epic:6,legendary:8,potion:2,purge:8,trim:4,blank:-3,scam:-4,debt:-4,frostbite:-3,rare:3,
          classloot:10,brew:5,drink:s.potions.length>=2?-1:-3,twin:s.deck.length>=14?11:7,
          challenge:s.hp>=s.maxHp*.64?12:-2,copy:5,goldcopy:9,cull:4,temper:6,convert:6}
        const spec=eventTargets(s,i)
        const move=offered[i]={type:'choose',index:i}
        if(spec?.drink){
          move.potionIndex=max(spec.potionIndices,j=>{
            const p=POTIONS[s.potions[j]],fee=eventQuote(s,i,[],j).fee
            return -tier[p.rarity]-Number(p.hero===s.hero)-fee/(s.gold>90?20:10)
          }).x
        }
        if(spec?.kind==='cull'||spec?.kind==='convert'){
          const prices=spec.indices.map(j=>({j,loss:Math.max(0,value(s.deck[j],s))+(s.deck[j].triplet?6:0)}))
          let best=-Infinity
          function consider(picks,loss){
            const q=eventQuote(s,i,picks)
            const prize=(q.cash||0)/(s.gold<90?10:15)+(q.hp||0)*(s.hp<s.maxHp*.55?1.2:.5)+(q.maxHp||0)*.7+
              (q.rarity==='epic'?6:q.rarity==='rare'?3:0)+(q.gold?3:0)
            const pay=Number(o.effect.match(/pay(\d+)/)?.[1]||0)/(s.gold>90?25:14)
            const v=prize-loss-pay+(spec.kind==='convert'?6:4)
            if(v>best){best=v;move.targets=picks}
          }
          for(const [a,first] of prices.entries()){
            if(spec.count===1)consider([first.j],first.loss)
            else for(const second of prices.slice(a+1))consider([first.j,second.j],first.loss+second.loss)
          }
          return best+(o.hero?1:0)
        }
        const routes=eventQuote(s,i,[],move.potionIndex).effect.split('|')
        let rating=0
        for(const route of routes)for(const step of route.split(' ')){
          const key=step.replace(/\d/g,''),amount=Number(step.slice(key.length))
          if(key==='hurt'&&s.hp<=amount+4)return -Infinity
          if(key==='pay')rating-=amount/(s.gold>90?25:14)
          else if(key==='cash')rating+=Math.min(7,amount/12)
          else if(key==='max')rating+=amount*1.25
          else if(key==='heal')rating+=Math.min(amount,s.maxHp-s.hp)*(s.hp<s.maxHp*.55?1.3:.55)
          else if(key==='hurt')rating-=amount*(s.hp<s.maxHp*.5?1:.4)
          else rating+=score[key]??(CARDS[key]?value({id:key},s)*.6:0)
        }
        return rating/routes.length+(o.hero?1:0)
      })
      const move=offered[choice.i]||{type:'choose',index:choice.i}
      const spec=eventTargets(s,choice.i)
      if(spec){
        if(spec.builds)move.build=max(spec.builds,key=>
          s.deck.filter(c=>CARDS[c.id].build===key).length+2*s.relics.filter(id=>RELICS[id].build===key).length
        ).x
        const keep=['copy','goldcopy','temper','upgrade'].includes(spec.kind)
        const rating=i=>value(s.deck[i],s)*(keep?1:-1)
        if(spec.count&&!move.targets)move.targets=spec.indices.sort((a,b)=>rating(b)-rating(a)).slice(0,spec.count)
      }
      return move
    }
    default:throw Error(s.phase)
  }
}
// Режим охоты за осколками. Маршрут и расходы меняются, боевая эвристика та же.
export function decideSecret(s){
  if(s.phase==='shop'&&canShard(s)&&(s.act>=2||s.gold>=shardPrice(s)+100))return {type:'shard'}
  if(s.phase==='rest'&&canShard(s)&&(s.act===3||s.hp>=s.maxHp*.8&&s.floor>=6))return {type:'shard'}
  if(s.phase==='map'&&s.act<=3){
    const paths=available(s)
    const shop=paths.find(n=>n.type==='shop')
    if(shop&&!s.shards.includes('shop')&&s.gold>=shardPrice(s)+(s.act===1?100:0))return {type:'node',id:shop.id}
    const elite=paths.find(n=>n.type==='elite')
    if(elite&&canShard(s,'elite')&&(s.act===3||s.act===2&&s.hp>=s.maxHp*.75||s.act===1&&s.hp>=s.maxHp*.7&&
        (!['chrono','pirate','dragon'].includes(s.hero)||s.floor>=9&&s.hp>=s.maxHp*.9))){
      return {type:'node',id:elite.id,empowered:true}
    }
    const rest=paths.find(n=>n.type==='rest')
    if(rest&&s.act===3&&!s.shards.includes('rest'))return {type:'node',id:rest.id}
  }
  return decide(s)
}

// Ветка засчитывается после розыгрыша двух разных именных карт.
// Гибридные связи влияют на драфт, но не удваивают статистику розыгрышей.
function recordBranch(used,id){
  const key=CARDS[id].build
  if(!key)return
  if(!used.has(key))used.set(key,new Set())
  used.get(key).add(id)
}
function finishBranches(branches,used,won,seed){
  for(const [key,distinct] of used)if(distinct.size>=2){
    const metric=branches[key]??={runs:0,wins:0}
    metric.runs++
    if(won){metric.wins++;metric.firstWinSeed??=seed}
  }
}
const count=(obj,id)=>obj[id]=(obj[id]||0)+1
export function simulateSecret(runs=200,base=2000,ascension=0){
  const summit=ascension===15?1:0
  const summary={ascension,runs:0,reached:0,trueWins:0,regularWins:0,actions:0,fights:0,maxScore:0,seedOffset:base,heroes:{},branches:{},enemies:{},
    facets:Object.fromEntries(Object.keys(facets).map(id=>[id,{runs:0,reached:0,wins:0,pairedWins:0}]))}
  for(const hero of process.env.SIM_HERO?[process.env.SIM_HERO]:Object.keys(HEROES)){
    const trial={runs,reached:0,trueWins:0,regularWins:0,firstTrueSeed:null,maxScore:0,byAct:[0,0,0,0],empowered:0,eliteWins:0}
    for(let i=0;i<runs;i++){
      const seed=createHash('sha256').update('tavern-test-'+(base+i)).digest('hex')
      const s=createRun({runId:String(i),seed,date:'2026-01-01',hero,mode:'normal',ascension,roadGift:i%4>=2,unlocks:summit?[hero]:[]})
      const key=facetFor(s),facet=summary.facets[key]
      facet.runs++
      const used=new Map()
      let n=0
      while(s.phase!=='result'){
        if(++n>5500)assert.fail(JSON.stringify([hero,i,s.phase,s.floor]))
        const action=decideSecret(s)
        if(s.act===4&&action.type==='node'){
          // На копиях меняем только Грань. В основной итог входит исходный поход один раз.
          for(const [id,row] of Object.entries(summary.facets))if(id!==key){
            const copy=structuredClone(s)
            copy.facet=id
            act(copy,action)
            assert.equal(copy.battle.enemies[0].facet,id)
            for(let step=0;copy.phase!=='result';step++){
              assert(step<5500)
              act(copy,decideSecret(copy))
            }
            if(copy.trueEnding)row.pairedWins++
          }
        }
        if(action.type==='play')recordBranch(used,s.battle.hand[action.index].id)
        if(action.empowered)trial.empowered++
        act(s,action)
        if(s.act===4&&action.type==='node'){
          assert.equal(s.battle.enemies[0].facet,key)
          for(const e of s.battle.enemies)count(summary.enemies,e.id)
        }
        verify(s)
      }
      finishBranches(summary.branches,used,s.trueEnding&&s.won,base+i)
      if(!s.won)trial.byAct[s.act-1]++
      if(s.shards.includes('elite'))trial.eliteWins++
      if(s.act===4){
        facet.reached++
        trial.reached++
        assert.equal(s.totalFloor,46+summit)
        assert.deepEqual(new Set(s.shards),new Set(['rest','shop','elite']))
        assert.equal(s.won,s.trueEnding)
        assert.equal(s.stats.bosses,(s.won?4:3)+summit)
        if(s.trueEnding){
          facet.wins++
          facet.pairedWins++
          trial.trueWins++
          trial.firstTrueSeed??=base+i
        }
      }else if(s.won){
        assert.equal(s.trueEnding,false)
        assert.equal(s.totalFloor,45+summit)
        trial.regularWins++
      }
      trial.maxScore=Math.max(trial.maxScore,score(s))
      summary.maxScore=Math.max(summary.maxScore,trial.maxScore)
      summary.actions+=n
      summary.fights+=s.stats.fights
    }
    for(const key of ['runs','reached','trueWins','regularWins'])summary[key]+=trial[key]
    summary.heroes[hero]=trial
  }
  return summary
}

function verify(s){
  assert(Number.isInteger(s.hp)&&s.hp>=0&&s.hp<=s.maxHp)
  assert(Number.isInteger(s.gold)&&s.gold>=0&&s.potions.length<=potionSlots(s))
  const points=score(s)
  assert(Number.isSafeInteger(points)&&points>=0&&points<=32500&&s.totalFloor<=47)
  if(s.battle){
    const b=s.battle
    if(!(b.turn<=120&&b.hand.length<=10&&b.energy>=0&&Number.isFinite(b.energy)))assert.fail(JSON.stringify({seed:s.seed,hero:s.hero,ascension:s.ascension,act:s.act,floor:s.floor,enemy:b.enemies.map(e=>[e.id,e.hp,e.block]),turn:b.turn,energy:b.energy,hand:b.hand.map(c=>c.id)}))
    for(const n of [b.turn,b.chain,b.plays,b.spent,b.mixtures,b.circuits,b.broken,b.rebirths,b.choirPaid,b.choirCount,b.pulses,b.gems,b.merges]){
      if(n!==undefined)assert(Number.isSafeInteger(n)&&n>=0)
    }
    if(b.drones){
      assert(b.drones.length<=5)
      for(const d of b.drones)assert(Number.isSafeInteger(d.power)&&d.power>0)
    }
    for(const n of Object.values(b.triplets))assert(Number.isInteger(n)&&n>=0&&n<3)
    if(s.hero==='murloc'){
      assert.ok([0,1,2].includes(b.tide))
      for(const c of b.hand)if(c.handBuff)assert(Number.isInteger(c.handBuff)&&c.handBuff>0&&c.handBuff<=999)
    }
    if(s.hero==='dragon'){
      assert.ok(['fire','scale'].includes(b.form))
      assert.ok([0,1,2].includes(b.breathMeter))
      for(const c of b.hand)if(c.age)assert.ok(Number.isInteger(c.age)&&c.age<=3)
    }
    if(s.hero==='pirate')for(const v of [b.doubloons,b.earnedDoubloons,b.spentDoubloons,b.kegs,b.salvos])assert(Number.isSafeInteger(v)&&v>=0)
    if(s.hero==='pack'){
      assert(b.pack.length<=4&&new Set(b.pack.map(d=>d.sid)).size===b.pack.length)
      assert(Number.isSafeInteger(b.rattles)&&Number.isSafeInteger(b.growth))
      for(const d of b.pack)assert(Number.isSafeInteger(d.hp)&&d.hp>0&&Number.isSafeInteger(d.bonus)&&Number.isSafeInteger(leaps(d))&&leaps(d)>=0&&leaps(d)<=999)
    }
    assert(Number.isInteger(b.block)&&b.block>=0)
    for(const v of Object.values(b.status))assert(Number.isFinite(v))
    for(const e of b.enemies){
      assert(Number.isInteger(e.hp)&&e.hp>=0&&e.hp<=e.maxHp)
      assert(Number.isInteger(e.block)&&e.block>=0)
      for(const v of Object.values(e.status))assert(Number.isFinite(v))
    }
  }
}
export function simulate(N,base,ascension=0){
assert(Number.isInteger(N)&&N>0&&Number.isInteger(base))
const biomes=[{},{},{}],batch={},cards={},bosses={},potions={},relics={},events={},enemies={},played={},archetypes={},branches={}
for(const hero of process.env.SIM_HERO?[process.env.SIM_HERO]:Object.keys(HEROES)){
  const t={runs:N,wins:0,fights:0,actions:0,gifts:{},rerolls:0,groups:{},deathAct:[0,0,0],bossLoss:[0,0,0],floor:0,maxScore:0,causes:{},encore:{reached:0,hp:0,wins:0},tools:{}}
  for(let i=0;i<N;i++){
    const seed=createHash('sha256').update('tavern-test-'+(base+i)).digest('hex')
    const s=createRun({runId:String(i),seed,date:'2026-01-01',hero,mode:'normal',ascension,roadGift:i%4>=2,unlocks:i%2?[hero]:[]})
    const used=new Map(),tools=new Set()
    let n=0
    while(s.phase!=='result'){
      if(++n>5500)assert.fail(JSON.stringify([hero,base+i,ascension,s.act,s.floor,s.phase,s.battle?.turn]))
      const action=decide(s)
      if(action.type==='gift')count(t.gifts,s.roadGifts[action.index].kind)
      if(action.type==='reroll')t.rerolls++
      if(s.battle){
        const b=s.battle
        if(levelOf(b)===6)tools.add('tavern6')
        if(b.pack?.some(d=>d.gold))tools.add('goldSpirit')
        if(b.drones?.some(d=>d.mega))tools.add('mega')
        if(b.status.storm&&b.circuits)tools.add('storm')
        if(b.mixtures)tools.add('mixture')
        if(b.salvos)tools.add('salvo')
      }
      if(action.type==='play'){
        const id=s.battle.hand[action.index].id, build=CARDS[id].build
        count(played,id)
        if(build){
          count(archetypes,build)
          recordBranch(used,id)
        }
      }
      if(s.phase==='reward')for(const [idx,c] of s.reward.cards.entries()){
        const stat=cards[c.id]??={offered:0,picked:0,runs:0,wins:0}
        stat.offered++;if(idx===action.index&&action.type==='take')stat.picked++
      }
      if(action.type==='potion')count(potions,s.potions[action.index])
      if(action.type==='choose'){
        count(events,s.event.id)
        const pact=EVENTS[s.event.id].options.findIndex(o=>o.effect?.includes('bossgift'))
        if(pact>=0&&canChoose(s,pact)){action.index=pact;delete action.targets}
      }
      const wasFight=s.phase==='battle',wasBoss=s.battle?.type==='boss'
      const enemy=s.battle?.enemies[0].id
      act(s,action)
      verify(s)
      if(!wasFight&&s.battle&&s.act===3&&s.floor===16){
        assert.equal(ascension,15)
        assert.equal(s.stats.bosses,3)
        t.encore.reached++;t.encore.hp+=s.hp
      }
      if(!wasFight&&s.battle){
        for(const e of s.battle.enemies)count(enemies,e.id)
        count(t.groups,s.battle.type+s.battle.enemies.length)
      }
      if(wasBoss&&s.phase!=='battle'){
        const encounter=bosses[enemy]??={fights:0,kills:0}
        encounter.fights++;if(!s.won&&s.phase==='result')encounter.kills++
      }
      if(!s.won&&s.phase==='result')t.causes[enemy]=(t.causes[enemy]||0)+1
    }
    for(let j=0;j<Math.min(s.act,3);j++){
      const stat=biomes[j][s.biomes[j]]??={entered:0,cleared:0,wins:0,bossLoss:0}
      stat.entered++
      if(s.won||s.act>j+1)stat.cleared++
      else if(s.floor>=15)stat.bossLoss++
      if(s.won)stat.wins++
    }
    if(ascension===15&&s.won)t.encore.wins++
    finishBranches(branches,used,s.won,base+i)
    for(const id of tools){
      const used=t.tools[id]??={runs:0,wins:0}
      used.runs++
      if(s.won)used.wins++
    }
    for(const id of s.relics)count(relics,id)
    for(const id of new Set(s.deck.map(c=>c.id))){
      const stat=cards[id]??={offered:0,picked:0,runs:0,wins:0}
      stat.runs++;if(s.won)stat.wins++
    }
    if(s.won){t.firstWinSeed??=base+i;t.wins++;assert.equal(s.totalFloor,ascension===15?46:45);assert.equal(s.stats.bosses,ascension===15?4:3)}
    else{t.deathAct[s.act-1]++;if(s.floor>=15)t.bossLoss[s.act-1]++}
    t.actions+=n;t.floor+=s.totalFloor;t.fights+=s.stats.fights;t.maxScore=Math.max(t.maxScore,score(s))
  }
  t.avgFloor=(t.floor/N).toFixed(2)
  t.winrate=(t.wins*100/N).toFixed(2)+'%'
  batch[hero]=t
  if(!parentPort)console.log(hero,JSON.stringify(t))
}
const total=Object.values(batch).reduce((out,t)=>{for(const k of Object.keys(out))out[k]+=t[k];return out},{runs:0,wins:0,fights:0,actions:0})
total.winrate=(100*total.wins/total.runs).toFixed(2)+'%'
total.maxScore=Math.max(...Object.values(batch).map(t=>t.maxScore))
if(!parentPort)console.log(JSON.stringify(total))
for(const v of Object.values(cards)){
  v.pickRate=v.offered?+(100*v.picked/v.offered).toFixed(2):null
  v.winRate=v.runs?+(100*v.wins/v.runs).toFixed(2):null
}
return {runsPerClass:N,seedOffset:base,heroes:batch,total,biomes,cards,bosses,potions,relics,events,enemies,played,archetypes,branches}
}
// Независимые серии считают одни и те же сценарии на каждой ступени.
// Порядок завершения потоков не влияет на таблицы или начальные состояния.
async function series(){
  const tasks=[['primary',0,0],['holdout',0,1000],['secret',0,2000],['secretXV',15,2000]]
  for(let rank=1;rank<=15;rank++)tasks.push([String(rank),rank,0])
  const result={}
  async function work(){
    while(tasks.length){
      const [key,level,offset]=tasks.shift()
      const data=await new Promise((resolve,reject)=>{
        const job=new Worker(new URL(import.meta.url),{workerData:{key,level,offset}})
        job.once('message',resolve)
        job.once('error',reject)
        job.once('exit',code=>{if(code)reject(new Error('Ошибка серии '+key+' · '+code))})
      })
      result[key]=data
      console.log(key,key.startsWith('secret')?data.trueWins:Object.values(data.heroes).map(t=>t.winrate).join('  '))
    }
  }
  await Promise.all(Array.from({length:Math.min(10,availableParallelism())},work))
  return result
}
if(workerData?.key&&parentPort){
  const {key,level,offset}=workerData
  const shards=key.startsWith('secret')
  const report=shards?simulateSecret(level===0?500:200,offset,level):simulate(500,offset,level)
  if(!shards&&level>0){
    // Детальный драфт публикуем для 0, для лестницы сохраняем все контрольные счётчики.
    const {heroes,total,seedOffset,runsPerClass,branches,biomes}=report
    parentPort.postMessage({heroes,total,seedOffset,runsPerClass,branches,biomes})
  }else parentPort.postMessage(report)
}else if(import.meta.url===pathToFileURL(process.argv[1]||'.').href){
if(process.argv[2]&&process.env.TUNE)Object.assign(enemyTuning,JSON.parse(process.env.TUNE))
if(process.argv[2]){
  const pilot=simulate(+process.argv[2],+(process.argv[3]||0),+(process.env.A||0));if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(pilot));
}else{
// Модули диагностики импортируют решения бота. Запускаем их после инициализации модуля.
runFullReport().catch(error=>{console.error(error);process.exitCode=1})
}
}
async function runFullReport(){
const checks=promisify(execFile)(process.execPath,['--test',...['engine','arsenal','season','foes','smart-draft','rarity','legends'].map(name=>fileURLToPath(new URL('./'+name+'.test.mjs',import.meta.url)))],{encoding:'utf8'})

// Не более одного боя в комнате и пяти боссов даже с двойной вершиной и Архонтом.
// Для верхней оценки считаем каждый этаж одновременно элитным и безупречным.
const scoreBound=score({version:3,ascension:15,totalFloor:47,won:true,stats:{fights:47,elites:47,bosses:5,perfect:47}})
assert(scoreBound<=32500)
delete process.env.SIM_HERO
const [all]=await Promise.all([series(),checks])
const report={
  version:'6.0',tuning:enemyTuning,draft:'Smart Synergy Draft',
  pace:Object.fromEntries(Object.keys(HEROES).map(hero=>[hero,[0,5,10,15].map(ascension=>encounterPace({hero,ascension,act:2,version:4}))])),
  mode:'normal',ascension:0,seed:'SHA256(tavern-test-<integer index>)',
  policy:'Scripted heuristic. No hidden information or search of future outcomes.',
  engineTests:'passed',coverage:{cards:Object.keys(CARDS).length,variants:Object.keys(CARDS).length*2,enemies:Object.keys(ENEMIES).length,relics:Object.keys(RELICS).length,potions:Object.keys(POTIONS).length,events:Object.keys(EVENTS).length},
  primary:all.primary,holdout:all.holdout,secret:all.secret,secretXV:all.secretXV,ladder:Object.fromEntries(Array.from({length:15},(_,i)=>[i+1,all[i+1]]))
}
{
  const ladder=Object.values(report.ladder)
  const records=[report.primary,report.holdout]
  report.coverage.builds=Object.keys(builds).length
  report.coverage.scoreBound=scoreBound
  report.coverage.maxScore=Math.max(...[...records,...ladder].map(r=>r.total.maxScore),report.secret.maxScore,report.secretXV.maxScore)
  if(process.env.SPIRE_REPORT_DIAGNOSTIC)writeFileSync(process.env.SPIRE_REPORT_DIAGNOSTIC,JSON.stringify(report))
  assert(report.coverage.maxScore<=scoreBound)
  assert.deepEqual(Object.keys(partners).sort(),Object.keys(builds).sort())
  for(const id of Object.keys(builds))assert(records.some(r=>r.archetypes[id]>0),id)
  for(const c of Object.values(CARDS))if(c.build)assert(records.some(r=>r.played[c.id]>0),c.id)
  for(const kind of ['relics','potions','enemies','events']){
    const seen=new Set(records.flatMap(r=>Object.keys(r[kind])))
    if(kind==='enemies')for(const id in report.secret.enemies)seen.add(id)
    report.coverage[kind+'Seen']=seen.size
    assert.equal(seen.size,report.coverage[kind],kind)
  }
  for(const hero in HEROES){
    const t=records.map(r=>r.heroes[hero])
    const average=t.reduce((n,v)=>n+v.wins,0)/t.reduce((n,v)=>n+v.runs,0)
    assert(average>=.44&&average<=.47,hero+' '+average)
    for(const row of ladder)assert(row.heroes[hero].wins>0,hero)
    for(const [level,min,max] of [[5,34,39],[10,25,30],[15,18,22]]){
      const row=report.ladder[level].heroes[hero],rate=row.wins*100/row.runs
      assert(rate>=min&&rate<=max,hero+' '+level+' '+rate)
    }
    assert.equal(report.ladder[15].heroes[hero].encore.wins,report.ladder[15].heroes[hero].wins)
  }
  for(const key in builds){
    assert(report.ladder[15].branches[key]?.wins>0,key)

  }
  for(const route of [report.secret,report.secretXV]){
    const rows=Object.values(route.facets)
    assert.equal(rows.length,4)
    assert.equal(rows.reduce((n,r)=>n+r.wins,0),route.trueWins)
    assert.equal(rows.reduce((n,r)=>n+r.reached,0),route.reached)
    assert.equal(rows.reduce((n,r)=>n+r.runs,0),route.runs)
    assert(rows.every(r=>r.reached&&r.wins&&r.pairedWins<=route.reached))
    for(const t of Object.values(route.heroes))assert(t.trueWins>0&&t.eliteWins>=t.trueWins)
  }
  const {measurements}=await import('./measure_balance.mjs')
  report.telemetry=await measurements()
  if(process.env.SPIRE_REPORT_DIAGNOSTIC)writeFileSync(process.env.SPIRE_REPORT_DIAGNOSTIC,JSON.stringify(report))
  const {branch,summit}=report.telemetry.after.audit
  assert.equal(Object.keys(branch).length,40)
  const seaRates=[]
  for(const [id,b] of Object.entries(branch)){
    assert(b.runs===350&&b.twoPlus>0&&b.wins>0,'0 · '+id)
    for(const kind of ['fifth','tenth','summit','shards']){
      const row=report.telemetry.after.audit[kind][id]
      assert(row.runs===350&&row.twoPlus>0&&(kind==='shards'?row.trueWins:row.wins)>0,kind+' · '+id)
    }
    const base=b.wins/b.runs,top=summit[id].wins/summit[id].runs
    assert(base>=.36&&base<=.52,'0 · '+id+' · '+base)
    assert(top>=.13&&top<=.24,'XV · '+id+' · '+top)
    if(heroBuilds.murloc.includes(id))seaRates.push(base)
  }
  assert.equal(seaRates.length,5)
  assert(Math.max(...seaRates)-Math.min(...seaRates)<=.11,'Разрыв между ветками Вождя')
  for(const [id,t] of Object.entries(report.secret.heroes)){
    assert(report.telemetry.after.audit.daily[id].wins>0,'Аномалии · '+id)
    const rate=t.trueWins/t.runs
    assert(rate>=.24&&rate<=.30,'Маршрут Печати · '+id+' · '+t.trueWins+'/'+t.runs)
  }
  console.log('Archon',Object.fromEntries(Object.entries(report.secret.heroes).map(([id,t])=>[id,t.trueWins+'/'+t.runs])))
  writeFileSync(new URL('./balance.json',import.meta.url),JSON.stringify(report)+'\n')
}
}
