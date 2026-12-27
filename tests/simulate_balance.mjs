import { pathToFileURL, fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'
import { parentPort, Worker, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import { spawnSync } from 'node:child_process'
import {enemyTuning,encounterPace,targetIndices,potionOptions,createRun,act,available,canShard,canChoose,eventTargets,canPlay,intent,playCost,score,HEROES,CARDS,EVENTS,ENEMIES,RELICS,POTIONS} from '../docs/js/engine.mjs'
import {createHash} from 'node:crypto'
import {potionSlots,removable,shardPrice,cardOptions} from '../docs/js/engine.mjs'
import {echoFactor,huntPower,leaps,spiritPower} from '../docs/js/pack.mjs'
import {goldBeasts,levelOf} from '../docs/js/builds.mjs'
import {builds} from '../docs/js/arsenal.mjs'
import {piratePartners,pirateDraft,pirateRating} from './pirate-bot.mjs'
import assert from 'node:assert/strict'

// Видит только открытые пути, нынешнюю руку и намерения. Не использует будущий порядок добора.
const tier={common:2,rare:4,epic:6,legendary:8}
// Соседние ветки ценны, если в колоде уже есть источник нужного ресурса.
const partners={
  ...piratePartners,
  regulars:['oath','ward','bubble','stamp','barricade'],paradox:['replay','pulse','rift','rewind'],
  mutagen:['briar','mist','distill','catalyst'],micros:['airship','hotLaunch','boiler','kilnDrone'],
  barrow:['ashBird','ghostWolf','toll','leapSpirit'],blackMark:['twinHooks','pirateStrike','grapeshot'],
  roar:['shedScale','ironFeather','flipWing'],forms:['drakeCall','smokeRing','hushPups'],
  cinders:['drakeCall','shedScale','peakChoir'],hoard:['scaleMail','cliffDrop','flipWing'],
  scarletWing:['shedScale','oldCoin','tailWind'],
  bastion:['warden','barricade','bash','highTable'],ward:['bubble','oath','crown','highTable'],
  rush:['goldleaf','signetMark','tapUp'],tavern:['signetMark','burnish','goldleaf'],
  zero:['circuitRun','pulse','fuelBolt'],ether:['fuelBolt','dueNow','circuitRun','rewind'],
  loop:['thinAir','rift','delay','fuelBolt'],tempest:['coil','epoch','discharge','thinAir'],
  plague:['venomSpine','nightBrew','catalyst','mist'],blood:['harvest','syringe','distill'],
  thorn:['venomSpine','retort','briar','pike'],synthesis:['thornLash','broth','briar','sting'],
  drone:['moduleFusion','hotLaunch','lodestone'],magnet:['airship','flagCarrier','gunboat'],
  battery:['reserveCell','powerbank','boiler'],foundry:['assembly','airship','flagCarrier','gunboat'],
  altar:['twinSpirit','moonPact','secondSpring'],leap:['soulChoir','twinSpirit','echoAltar'],
  hunt:['moonPact','spiritRecall','secondSpring'],fusion:['spiritRecall','ashBird','secondSpring','echoAltar']
}
const quality={
  drakeCall:5,shedScale:5,nestEgg:4,peakChoir:9,twinThroat:7,turnTail:5,auroraWing:9,
  caldera:9,fireTongue:6,hotBellows:4,smokeRing:5,vaultFlight:8,cliffDrop:6,scaleMail:5,
  singAlong:6,openMic:6,mirrorPage:6,echoNote:5,rustFog:6,hivePress:6,winterDen:7,deadLetter:7,
  vaultRam:4,doubleWall:6,shardCount:5,ricochetHalo:7,signetMark:6,burnish:5,tapUp:5,houseDraft:6,highTable:5,sixStars:8,
  liveWire:6,fuelBolt:6,ashComet:5,dueNow:5,dejaVu:6,thunderCoil:7,rainCall:5,cloudBank:5,circuitRun:6,supercell:7,
  bileShell:5,feverBurst:5,gemPulse:7,rubySalvo:5,thornLash:5,lastRoot:6,retort:5,elixirKit:6,venomSpine:5,nightBrew:7,
  carpetFly:5,flagCarrier:8,moduleFusion:6,emp:5,reserveCell:5,plasmaCut:5,scrapJet:5,redTurbine:5,hotLaunch:5,kilnDrone:6,gearTracks:6,
  funeralPyre:5,soulChoir:4,longLeap:5,secondSpring:6,stampede:5,twinSpirit:6,goldDen:5,sunriseFang:5,moonPact:8,
  ghostWolf:4,ashBird:7,boneBear:5,leapSpirit:4,feastSpirit:7,soulChime:5,echoAltar:7,tripleToll:8,
  rakingClaw:5,herdGuard:4,wildCall:7,falseDeath:5,soulHorn:7,spiritRecall:6,nightHunt:5,
  magHammer:6,magPlate:6,reverse:6,north:6,windmill:5,fuse:5,discharge:5,lancet:5,pestle:6,carrier:5,capstan:5,flare:5,
  ...Object.fromEntries(Object.values(CARDS).filter(c=>c.basic).map(c=>[c.id,0])),lunge:5,slice:4,haymaker:4,dagger:3,read:4,shout:4,parry:5,supper:6,sprint:9,raffle:6,tongs:6,mantle:6,fervor:7,charm:9,
  tray:6,warden:7,stew:7,bubble:9,bash:4,twins:6,retinue:3,goldleaf:5,applause:7,feast:8,banner:7,
  pulse:7,spark:7,cloak:6,delay:5,jolt:6,rift:9,replay:7,stasis:7,lag:7,coil:7,rewind:9,library:7,supernova:7,hour:9,
  thornshot:6,mist:5,syringe:7,vine:4,harvest:8,catalyst:4,pike:5,sting:6,sap:6,shell:5,briar:9,smog:7,distill:8
}
const recruits=new Set(['ghostWolf','boneBear','ashBird','leapSpirit','wildCall','soulHorn','spiritRecall','moonPact','fangRush'])
function value(c,s){
  const card=CARDS[c.id],build=card.build
  const support=build&&s?Math.min(1.7,s.deck.filter(x=>CARDS[x.id].build===build).length+s.relics.filter(id=>RELICS[id].build===build).length):0
  const links=build&&s?Math.min(1.5,s.deck.filter(x=>x.id!==c.id&&partners[build].includes(x.id)).length*.75):0
  const costOfDuplicate=s&&build?s.deck.filter(x=>x.id===c.id).length*2:0
  let setup=0
  if(s?.hero==='pack'&&build){
    // Не накапливать жертвы без духов. Выбирать усилители, когда есть кому их разгонять.
    const calls=s.deck.filter(d=>recruits.has(d.id)).length
    if(recruits.has(c.id))setup=calls*4<s.deck.length?1.5:.5
    else if(calls*5<s.deck.length)setup=-1
    if(c.id==='soulChoir'&&s.deck.some(d=>['longLeap','echoAltar','leapSpirit'].includes(d.id)))setup+=1.5
    if(c.id==='goldDen'&&s.deck.some(d=>['twinSpirit','moonPact','spiritRecall'].includes(d.id)))setup+=1.5
  }
  if(c.id==='venomSpine'&&s?.deck.some(d=>['nightBrew','elixirKit','retort'].includes(d.id)))setup+=2
  if(c.id==='redTurbine'&&s?.deck.some(d=>['scrapJet','hotLaunch'].includes(d.id)))setup+=2
  return (quality[c.id]??pirateDraft(s,c.id)??(build?3+tier[card.rarity]*.6:tier[card.rarity]))+support+links+setup+(c.gold?3:0)-costOfDuplicate
}
const max=(xs,rate)=>xs.reduce((best,x,i)=>{const v=rate(x,i);return v>best.v?{v,x,i}:best},{v:-Infinity,i:-1})
function pickAction(s){
  const b=s.battle, p=b.status, hp=s.hp
  const living=b.enemies.filter(e=>e.hp)
  const target=b.enemies.indexOf(max(targetIndices(s).map(i=>b.enemies[i]),e=>-e.hp-e.block+(intent(s,e).type==='attack'?6:0)).x)
  const e=b.enemies[target]
  let incoming=0,shield=p.shield||0
  for(const enemy of living){
    const plan=intent(s,enemy)
    if((enemy.status.poison||0)>=enemy.hp)continue
    for(let i=0;i<plan.hits;i++){if(shield)shield--;else incoming+=plan.damage}
  }
  const beasts=b.pack||[],front=beasts[0]
  const danger=Math.max(0,incoming-b.block-(front?.hp||0))
  const drones=b.drones||[],gems=b.hand.filter(c=>c.id==='gem').length
  const firepower=(type,skip=0)=>drones.reduce((v,d,i)=>v+(i>=skip&&(!type||d.type===type)?d.power:0),0)
  const rattle=d=>{
    const power=spiritPower(b,d)
    const base=d.kind==='bear'?Math.min(power,danger)+5:d.kind==='wolf'?power+3:d.kind==='phoenix'?power*living.length:0
    return (base+leaps(d)*(beasts.length>1?2:0))*(d.fused?2:1)
  }
  function recipient(id){
    if(!front)return 0
    return max(beasts,(d,i)=>{
      if(id==='twinSpirit'){
        const other=beasts[i+1]||beasts[i-1]
        return rattle(d)-(d.fused?16:0)-(other?.gold?14:0)-(other?.reborn?4:0)
      }
      if(id==='funeralPyre')return rattle(d)*echoFactor(b)+(d.reborn?9:0)-d.hp*.3
      if(id==='longLeap')return Math.min(8,(leaps(d)+1)*2)-leaps(d)+(d===front?1:0)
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
  const choice=max(b.hand,(c,i)=>{
    if(!canPlay(s,i))return -Infinity
    // Боту нужны только цена и операции. Разметка описания и прогноз для интерфейса здесь не используются.
    const info=CARDS[c.id], cost=playCost(c,s)
    let a=0,def=0,v=0
    const str=p.str||0
    for(const [k,x,y] of c.triplet?[...info.ops,...info.ops]:info.ops){
      const n=c.gold?y:x
      switch(k){
        case 'roarHit':a+=n+str+2*b.cries;break
        case 'turnHit':a+=n+str+3*b.shifts;break
        case 'emberHit':a+=n+str+(e.status.burn||0);break
        case 'diveHit':a+=(n+Math.floor(b.block/2))*(e.hp*2<=e.maxHp?2:1)+str;break
        case 'breath':v+=living.reduce((sum,t)=>sum+8+2*(t.status.burn||0),0);break
        case 'kindle':case 'scorch':case 'burn':v+=n*1.6+(k==='kindle'?(e.status.burn||0):0);break
        case 'battlecry':case 'rallyCall':
          v+=n*(k==='battlecry'?living.length:danger?1.4:.3)*(1+Math.min(p.choirDrake||0,2))
          if((p.choirDrake||0)+b.breathMeter>=2)v+=10+2*(e.status.burn||0)
          break
        case 'shift':
          def+=6*Math.floor((n+(b.form==='fire'?1:0))/2)
          if(n+b.shifts%3>=3)v+=14
          if(n+b.breathMeter>=3)v+=9+2*(e.status.burn||0)
          if(p.slipstream&&b.shiftTurn!==b.turn)v+=9
          break
        case 'incubate':v+=b.hand.some(h=>['nestEgg','vaultFlight','agedGold','oldCoin'].includes(h.id))?9:0;break
        case 'rendWing':v+=e.block+(e.status.shield?14:0)+Math.min(e.status.str||0,n)*2;break
        case 'choirDrake':case 'smolder':case 'brooding':case 'slipstream':v+=b.turn<=2?14:5;break
        case 'paradoxHit':case 'paradoxWave':a+=n+str+2*(p.paradox||0);break
        case 'traceCard':v+=b.previous?12:0;break
        case 'handMarks':case 'handCut':v+=b.hand.length*2;break
        case 'hallHit':case 'banquet':a+=n+str+(p.inspiration||0);break
        case 'corrosion':case 'corrodeAll':v+=3*n+Math.min(6,e.block)+(e.status.shield?8:0);break
        case 'acidBatch':v+=gems*7;break
        case 'microbots':v+=5+n*2;break
        case 'overload':v+=drones.length*4;break
        case 'microCut':case 'microWave':a+=n+str+2*(p.microbots||0);break
        case 'barrowGuard':def+=n+2*(p.barrow||0);break
        case 'barrowHit':case 'barrowWave':a+=n+str+2*(p.barrow||0);break
        case 'callAncestors':case 'returnFallen':v+=10+(p.barrow?6:1);break
        case 'blackMark':v+=e.status.blackMark?1:9;break
        case 'markedShot':a+=n*(e.status.blackMark&&e.hp*2<=e.maxHp?3:1)+str;break
        case 'vaultRam':a+=n+str+(p.reserve||0);def+=Math.floor((p.reserve||0)/2);break
        case 'doubleWall':def+=n+b.block+(p.dex||0);a+=def;break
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
        case 'gemPulse':v+=p.gemPulse?4:9+gems*3;break
        case 'rubySalvo':a+=n+str+5*gems;v+=gems*8;def+=4*gems;break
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
        case 'pair':a+=2*(n+str);break
        case 'all':a+=n+str;v+=(living.length-1)*(n+str);break
        case 'block':def+=n+(p.dex||0);break
        case 'shield':v+=Math.min(17,danger)+n*(p.shield?3:6);break
        case 'poison':v+=n*2;break
        case 'poisonAll':v+=n*2*living.length;break
        case 'multiply':v+=(e.status.poison||0)*(n-1)*1.6;break
        case 'weak':case 'weakAll':v+=danger*.35+n;break
        case 'vuln':v+=4*n;break
        case 'str':case 'dex':case 'thorns':v+=n*(b.turn<=3?4:2);break
        case 'ritual':case 'armor':case 'venom':case 'acid':case 'storm':case 'spring':v+=n*4+4;break
        case 'regen':case 'heal':v+=Math.min(n*2,s.maxHp-hp)*2;break
        case 'draw':v+=n*(b.energy-cost?3:1);break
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
        case 'backflash':case 'resonance':case 'aureole':v+=p.shield?14:6;break
        case 'flare':v+=p.shield?18:0;break
        case 'fortune':case 'hallmark':case 'conductor':case 'bloodshot':a+=n+str+3;break
        case 'botGun':case 'botGuard':case 'botCell':v+=n*(8+(k==='botCell'?0:p.overheat||0));break
        case 'magnet':v+=6+Math.min(10,danger)+3*(b.drones||[]).length;break
        case 'rail':case 'swarmFire':case 'arcWelder':a+=n+str+(b.drones||[]).length*3;break
        case 'sortie':v+=6*(b.drones||[]).length;break
        case 'salvage':v+=b.discard.length?10:0;break
        case 'price':v-=s.hp<=n?500:n*1.5;break
        case 'balmHeal':v+=Math.min(n,p.thorns||0,s.maxHp-hp)*3;break
        case 'balm':v+=s.hp<s.maxHp?8:4;break
        case 'enrich':case 'prism':case 'crystal':v+=8;break
        case 'sift':case 'flux':case 'wisp':case 'ashWard':v+=b.exhaust.length?7:4;break
        default:v+=info.type==='power'?7:4
      }
    }
    // При полной руке с запасом бесплатных навыков выгоднее сначала
    // сыграть атаку. Иначе «Разлом секунд» может бесконечно добирать себя.
    if(c.id==='rift'&&b.hand.length===10&&p.nextFree>=2)v-=32
    // Дирижёр защищается от серии навыков. Сначала расходуем Эхо на атаку.
    if(e.status.magnetism&&p.echo&&info.type==='attack')v+=18
    if(s.hero==='pirate')v+=pirateRating(s,c,e,danger)
    if(s.hero==='dragon'){
      if(c.id==='oldCoin')def+=5*(c.age||0)
      if(c.id==='nestEgg')a+=6*(c.age||0)
      if(c.id==='vaultFlight')a+=10*(c.age||0)
      if(c.id==='agedGold'||c.id==='vaultFlight')v-=cost*4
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
    if(!e.status.shield&&dmg>=e.hp+e.block)v+=60
    if(!cost)v+=3
    if(s.hero==='keeper'){
      const marks=(b.triplets[c.id]||0)+(c.gold?2:1)
      if(marks>=3)v+=b.apex?7:17
      if(marks===2&&!b.apex)v+=2
    }
    if(s.hero==='chrono'&&b.chain===2)v+=4
    if(c.id==='scam'||c.id==='debt')v+=3
    return v/(cost||.65)
  })
  if(choice.v>0){
    const action={type:'play',index:choice.i,target}
    if(front)action.spirit=recipient(b.hand[choice.i].id)
    const selected=chooseItem(choice.i)
    if(selected!==undefined)action.choice=selected
    return action
  }
  return {type:'end'}
}
export function decide(s){
  switch(s.phase){
    case 'battle':return pickAction(s)
    case 'accessory':return {type:'accessory',index:max(s.accessory.options,id=>{
      const r=RELICS[id]
      return s.deck.filter(c=>CARDS[c.id].build===r.build).length+Number(r.set===s.hero)+Number(['trinity','sundial','porcupine','metronome','spores','paladin'].includes(id))
    }).i}
    case 'map':{
      // На усиленной карте избегаем развилок, за которыми остаётся только элита.
      const fragile=s.act===1&&s.ascension>=1
      const weights={boss:10,rest:s.hp<s.maxHp*.73?8:4,event:5,elite:!fragile&&s.hp>s.maxHp*(s.ascension>=3&&s.act===2?.85:.7)?6:1,shop:s.gold>=105?7:2,fight:3}
      const path=max(available(s),node=>{
        const trap=fragile&&node.next.length&&node.next.every(id=>s.map.find(n=>n.id===id)?.type==='elite')
        return weights[node.type]-(trap?4:0)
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
        if(c.type==='card')return value(c,s)-5
        if(c.type==='relic')return ['die','purse','clover','pillow','flute','coin'].includes(c.id)?0:4
        return s.potions.length<2&&s.gold>=55?.5:0
      })
      if(item.v>0)return {type:'buy',index:item.i}
      const i=s.deck.findIndex(c=>CARDS[c.id].basic&&CARDS[c.id].type==='skill'&&!c.gold)
      if(i>=0&&afford)return {type:'remove',index:i}
      return {type:'leave'}
    }
    case 'event':{
      if(s.event.outcome!==null)return {type:'continue'}
      const choice=max(EVENTS[s.event.id].options,(o,i)=>{
        if(!canChoose(s,i))return -Infinity
        if(!o.effect)return 0
        const score={relic:9,forge:5,upgrade:7,specialize:9,epic:6,legendary:8,potion:2,purge:8,trim:4,blank:-3,scam:-4,debt:-4,frostbite:-3,rare:3,
          classloot:10,brew:5,drink:s.potions.length>=2?-1:-3,twin:s.deck.length>=14?11:7,
          challenge:s.hp>=s.maxHp*.64?12:-2,copy:5,goldcopy:9,cull:4,temper:6,convert:6}
        const routes=o.effect.split('|')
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
      const move={type:'choose',index:choice.i}
      const spec=eventTargets(s,choice.i)
      if(spec){
        if(spec.drink)move.potionIndex=max(s.potions,id=>-(tier[POTIONS[id].rarity]+Number(POTIONS[id].hero===s.hero))).i
        if(spec.builds)move.build=max(spec.builds,key=>
          s.deck.filter(c=>CARDS[c.id].build===key).length+2*s.relics.filter(id=>RELICS[id].build===key).length
        ).x
        const keep=['copy','goldcopy','temper','upgrade'].includes(spec.kind)
        const rating=i=>value(s.deck[i],s)*(keep?1:-1)
        if(spec.count)move.targets=spec.indices.sort((a,b)=>rating(b)-rating(a)).slice(0,spec.count)
      }
      return move
    }
    default:throw Error(s.phase)
  }
}
// Режим охоты за осколками. Маршрут и расходы меняются, боевая эвристика та же.
export function decideSecret(s){
  if(s.phase==='shop'&&canShard(s))return {type:'shard'}
  if(s.phase==='rest'&&canShard(s)&&(s.act===3||s.hp>=s.maxHp*.8&&s.floor>=6))return {type:'shard'}
  if(s.phase==='map'&&s.act<=3){
    const paths=available(s)
    const shop=paths.find(n=>n.type==='shop')
    if(shop&&!s.shards.includes('shop')&&s.gold>=shardPrice(s))return {type:'node',id:shop.id}
    const elite=paths.find(n=>n.type==='elite')
    if(elite&&canShard(s,'elite')&&(s.act===3||s.act===2&&s.hp>=s.maxHp*.7||s.floor>=9&&s.hp>=s.maxHp*.85)){
      return {type:'node',id:elite.id,empowered:true}
    }
    const rest=paths.find(n=>n.type==='rest')
    if(rest&&s.act===3&&!s.shards.includes('rest'))return {type:'node',id:rest.id}
  }
  return decide(s)
}

export function simulateSecret(count=200,base=2000){
  const summary={runs:0,reached:0,trueWins:0,regularWins:0,actions:0,fights:0,maxScore:0,seedOffset:base,heroes:{}}
  for(const hero of process.env.SIM_HERO?[process.env.SIM_HERO]:Object.keys(HEROES)){
    const trial={runs:count,reached:0,trueWins:0,regularWins:0,firstTrueSeed:null,maxScore:0}
    for(let i=0;i<count;i++){
      const seed=createHash('sha256').update('tavern-test-'+(base+i)).digest('hex')
      const s=createRun({runId:String(i),seed,date:'2026-01-01',hero,mode:'normal'})
      let n=0
      while(s.phase!=='result'){
        if(++n>5500)assert.fail(JSON.stringify([hero,i,s.phase,s.floor]))
        act(s,decideSecret(s))
        verify(s)
      }
      if(s.act===4){
        trial.reached++
        assert.equal(s.totalFloor,46)
        assert.deepEqual(new Set(s.shards),new Set(['rest','shop','elite']))
        assert.equal(s.won,s.trueEnding)
        assert.equal(s.stats.bosses,s.won?4:3)
        if(s.trueEnding){
          trial.trueWins++
          trial.firstTrueSeed??=base+i
        }
      }else if(s.won){
        assert.equal(s.trueEnding,false)
        assert.equal(s.totalFloor,45)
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
    assert(b.turn<=120&&b.hand.length<=10&&b.energy>=0&&Number.isFinite(b.energy),JSON.stringify({seed:s.seed,hero:s.hero,ascension:s.ascension,act:s.act,floor:s.floor,enemy:b.enemies.map(e=>[e.id,e.hp,e.block]),turn:b.turn,energy:b.energy,hand:b.hand.map(c=>c.id)}))
    for(const n of [b.turn,b.chain,b.plays,b.spent,b.mixtures,b.circuits,b.broken,b.rebirths,b.choirPaid,b.choirCount,b.pulses,b.gems,b.merges]){
      if(n!==undefined)assert(Number.isSafeInteger(n)&&n>=0)
    }
    if(b.drones){
      assert(b.drones.length<=5)
      for(const d of b.drones)assert(Number.isSafeInteger(d.power)&&d.power>0)
    }
    for(const n of Object.values(b.triplets))assert(Number.isInteger(n)&&n>=0&&n<3)
    if(s.hero==='dragon'){
      assert.ok(['fire','scale'].includes(b.form))
      assert.ok([0,1,2].includes(b.breathMeter))
      for(const c of b.hand)if(c.age)assert.ok(Number.isInteger(c.age)&&c.age<=3)
    }
    if(s.hero==='pirate')for(const v of [b.doubloons,b.earnedDoubloons,b.spentDoubloons,b.kegs,b.salvos])assert(Number.isSafeInteger(v)&&v>=0)
    if(s.hero==='pack'){
      assert(b.pack.length<=4&&new Set(b.pack.map(d=>d.sid)).size===b.pack.length)
      assert(Number.isSafeInteger(b.rattles)&&Number.isSafeInteger(b.growth))
      for(const d of b.pack)assert(Number.isSafeInteger(d.hp)&&d.hp>0&&Number.isSafeInteger(d.bonus)&&Number.isSafeInteger(leaps(d))&&leaps(d)>=0&&leaps(d)<=8)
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
const batch={},cards={},bosses={},potions={},relics={},events={},enemies={},played={},archetypes={},branches={}
const count=(obj,id)=>obj[id]=(obj[id]||0)+1
for(const hero of process.env.SIM_HERO?[process.env.SIM_HERO]:Object.keys(HEROES)){
  const t={runs:N,wins:0,fights:0,actions:0,deathAct:[0,0,0],bossLoss:[0,0,0],floor:0,maxScore:0,causes:{},encore:{reached:0,hp:0,wins:0},tools:{}}
  for(let i=0;i<N;i++){
    const seed=createHash('sha256').update('tavern-test-'+(base+i)).digest('hex')
    const s=createRun({runId:String(i),seed,date:'2026-01-01',hero,mode:'normal',ascension,unlocks:i%2?[hero]:[]})
    const used=new Map(),tools=new Set()
    let n=0
    while(s.phase!=='result'){
      if(++n>5500)assert.fail(JSON.stringify([hero,base+i,ascension,s.act,s.floor,s.phase,s.battle?.turn]))
      const action=decide(s)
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
          if(!used.has(build))used.set(build,new Set())
          used.get(build).add(id)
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
      if(!wasFight&&s.battle)for(const e of s.battle.enemies)count(enemies,e.id)
      if(wasBoss&&s.phase!=='battle'){
        const encounter=bosses[enemy]??={fights:0,kills:0}
        encounter.fights++;if(!s.won&&s.phase==='result')encounter.kills++
      }
      if(!s.won&&s.phase==='result')t.causes[enemy]=(t.causes[enemy]||0)+1
    }
    if(ascension===15&&s.won)t.encore.wins++
    for(const [key,distinct] of used)if(distinct.size>=2){
      const metric=branches[key]??={runs:0,wins:0}
      metric.runs++
      if(s.won){metric.wins++;metric.firstWinSeed??=base+i}
    }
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
return {runsPerClass:N,seedOffset:base,heroes:batch,total,cards,bosses,potions,relics,events,enemies,played,archetypes,branches}
}
// Независимые серии считают одни и те же сценарии на каждой ступени.
// Порядок завершения потоков не влияет на таблицы или начальные состояния.
async function series(){
  const tasks=[['primary',0,0],['holdout',0,1000],['secret',0,2000]]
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
      console.log(key,key==='secret'?data.trueWins:Object.values(data.heroes).map(t=>t.winrate).join('  '))
    }
  }
  await Promise.all(Array.from({length:Math.min(10,availableParallelism())},work))
  return result
}
if(workerData?.key&&parentPort){
  const {key,level,offset}=workerData
  const report=key==='secret'?simulateSecret():simulate(500,offset,level)
  if(level>0){
    // Детальный драфт публикуем для 0, для лестницы сохраняем все контрольные счётчики.
    const {heroes,total,seedOffset,runsPerClass,branches}=report
    parentPort.postMessage({heroes,total,seedOffset,runsPerClass,branches})
  }else parentPort.postMessage(report)
}else if(import.meta.url===pathToFileURL(process.argv[1]||'.').href){
if(process.argv[2]&&process.env.TUNE)Object.assign(enemyTuning,JSON.parse(process.env.TUNE))
if(process.argv[2]){
  const pilot=simulate(+process.argv[2],+(process.argv[3]||0),+(process.env.A||0));if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(pilot));
}else{
const checks=spawnSync(process.execPath,['--test',...['engine','arsenal','season','foes','smart-draft','rarity','legends'].map(name=>fileURLToPath(new URL('./'+name+'.test.mjs',import.meta.url)))],{encoding:'utf8'})
if(checks.status!==0)throw new Error(checks.error?.message||checks.stdout+checks.stderr)
// Не более одного боя в комнате и пяти боссов даже с двойной вершиной и Архонтом.
// Для верхней оценки считаем каждый этаж одновременно элитным и безупречным.
const scoreBound=score({version:3,ascension:15,totalFloor:47,won:true,stats:{fights:47,elites:47,bosses:5,perfect:47}})
assert(scoreBound<=32500)
delete process.env.SIM_HERO
const all=await series()
const report={
  version:'5.0',draft:'Smart Synergy Draft',
  pace:Object.fromEntries(Object.keys(HEROES).map(hero=>[hero,[0,5,10,15].map(ascension=>encounterPace({hero,ascension,act:2,version:4}))])),
  mode:'normal',ascension:0,seed:'SHA256(tavern-test-<integer index>)',
  policy:'Scripted heuristic. No hidden information or search of future outcomes.',
  engineTests:'passed',coverage:{cards:Object.keys(CARDS).length,variants:Object.keys(CARDS).length*2,enemies:Object.keys(ENEMIES).length,relics:Object.keys(RELICS).length,potions:Object.keys(POTIONS).length,events:Object.keys(EVENTS).length},
  primary:all.primary,holdout:all.holdout,secret:all.secret,ladder:Object.fromEntries(Array.from({length:15},(_,i)=>[i+1,all[i+1]]))
}
{
  const ladder=Object.values(report.ladder)
  const records=[report.primary,report.holdout]
  report.coverage.builds=Object.keys(builds).length
  report.coverage.scoreBound=scoreBound
  report.coverage.maxScore=Math.max(...[...records,...ladder].map(r=>r.total.maxScore),report.secret.maxScore)
  if(process.env.SPIRE_REPORT_DIAGNOSTIC)writeFileSync(process.env.SPIRE_REPORT_DIAGNOSTIC,JSON.stringify(report))
  assert(report.coverage.maxScore<=scoreBound)
  assert.deepEqual(Object.keys(partners).sort(),Object.keys(builds).sort())
  for(const id of Object.keys(builds))assert(records.some(r=>r.archetypes[id]>0),id)
  for(const c of Object.values(CARDS))if(c.build)assert(records.some(r=>r.played[c.id]>0),c.id)
  for(const kind of ['relics','potions','enemies','events']){
    const seen=new Set(records.flatMap(r=>Object.keys(r[kind])))
    if(kind==='enemies'&&report.secret.reached)seen.add('archon')
    report.coverage[kind+'Seen']=seen.size
    assert.equal(seen.size,report.coverage[kind],kind)
  }
  for(const hero in HEROES){
    const t=records.map(r=>r.heroes[hero])
    const average=t.reduce((n,v)=>n+v.wins,0)/t.reduce((n,v)=>n+v.runs,0)
    assert(average>=.44&&average<=.47,hero+' '+average)
    for(const row of ladder)assert(row.heroes[hero].wins>0,hero)
    for(const [level,min,max] of [[5,34,38],[10,25,29],[15,18,22]]){
      const row=report.ladder[level].heroes[hero],rate=row.wins*100/row.runs
      assert(rate>=min&&rate<=max,hero+' '+level+' '+rate)
    }
    assert.equal(report.ladder[15].heroes[hero].encore.wins,report.ladder[15].heroes[hero].wins)
  }
  for(const key in builds){
    assert(report.ladder[15].branches[key]?.wins>0,key)

  }
  for(const t of Object.values(report.secret.heroes))assert(t.trueWins>0)
  assert(report.secret.trueWins/report.secret.reached>=.75&&report.secret.trueWins/report.secret.reached<=.85)
  console.log('Archon',JSON.stringify(report.secret))
  writeFileSync(new URL('./balance.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
}
}

}
