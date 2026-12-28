import {droneLimit,POISON_LIMIT} from './combat-limits.mjs'
import {CARDS,canTarget,isStrike,isDefense,areaStrike} from './engine.mjs'
import {levelOf,goldBeasts} from './builds.mjs'
import {ageBonus,ageDiscount,retained} from './dragon.mjs'
import {murlocBonus} from './murloc.mjs'
import {fifthBonus} from './fifth.mjs'
import {payment,pirateBonus} from './pirate.mjs'
import {leaps,echoFactor} from './pack.mjs'

const junk=c=>['curse','status'].includes(CARDS[c.id].type)
const completes=(b,c,n)=>!c.temp&&!junk(c)&&(b.triplets?.[c.id]||0)+n>=3

// Считаем текущую карту последней в серии. Порядок Атаки, Навыка и Таланта произвольный.
function turnBonus(s,c,info){
 const b=s.battle,p=b.status,{type,build}=info
 if(info.triplet)return true
 if(s.hero==='keeper'){
  if(completes(b,c,c.gold?2:1))return true
  if(b.orderTurn!==b.turn&&(b.orderBook||p.fullOrder||p.inspiration||build==='regulars')&&
    (b.attacks||type==='attack')&&(b.skills||type==='skill')&&(b.talents||type==='power'))return true
 }
 if(s.hero==='chrono'&&b.chain===2)return true
 if(s.hero==='alchemist'&&b.chain===2&&c.id!=='gem'&&!junk(c))return true
 if(s.hero==='murloc'&&!junk(c)){
  if(b.tide===2||c.handBuff&&(p.adaptation||b.combTurn!==b.turn&&s.relics.includes('toxicComb')))return true
  if(c.temp&&(p.fishMarket||s.relics.includes('glassFloat')||b.hookTurn!==b.turn&&s.relics.includes('brassHook')))return true
 }
 if(s.hero==='dragon'){
  if(ageBonus(c)||ageDiscount(c))return true
  const calls=info.ops.filter(([k])=>k==='battlecry'||k==='rallyCall').length
  if(calls){
   const shifts=info.ops.find(([k])=>k==='shift')?.[c.gold?2:1]||0
   if(p.choirDrake||b.breathMeter+(calls+shifts)*(p.duplicate?2:1)>=3)return true
  }
 }
 if(type==='attack'&&(p.echo||b.attacks===2&&s.relics.includes('pin')))return true
 if(type==='skill'&&b.skills===2&&s.relics.includes('flute'))return true
 if(s.hero==='pirate'&&type==='attack'&&(p.raid&&b.attacks%2===1||b.attacks===1&&s.relics.includes('pirateHook')))return true
 if((info.gold&&!b.golden&&p.hallmark)||(info.cost===0&&p.voltage))return true
 return false
}

// Без наведения достаточно одной допустимой цели. Массовые эффекты достают
// и врагов за защитником, даже когда игрок навёл другую карту на него самого.
function enemyBonus(k,e){
 const st=e.status
 if(isStrike(k)&&(st.blackMark||st.corrosion))return true
 switch(k){
  case 'stripArmor':case 'seize':case 'emp':return e.block>0
  case 'disarm':return st.str>0
  case 'rendWing':return e.block||st.shield||st.str
  case 'corrosion':case 'corrodeAll':return !st.evade&&(e.block||st.shield)
  case 'plank':return st.weak||st.vuln
  case 'feverBurst':return st.weak||st.vuln||st.bleed||st.poison
  case 'multiply':return st.poison>0&&st.poison<POISON_LIMIT
  case 'sting':case 'venomSpine':case 'outbreak':return st.poison
  case 'breath':case 'emberHit':case 'kindle':return st.burn
  case 'diveHit':return e.hp*2<=e.maxHp
 }
 return false
}

function effectBonus(s,c,k,n,passes){
 const b=s.battle,p=b.status,drones=b.drones||[],pack=b.pack||[]
 if(s.hero==='dragon'&&(b.form==='fire'&&isStrike(k)||b.form==='scale'&&isDefense(k)))return true
 if(s.hero==='murloc'&&murlocBonus(b,c,k))return true
 if(fifthBonus(p,k,n)||pirateBonus(b,k))return true
 switch(k){
  // Таверна и награды за накопленную защиту.
  case 'bash':case 'doubleWall':return b.block
  case 'rampart':case 'diveHit':return b.block>=2
  case 'vaultRam':return p.reserve
  case 'aureole':case 'flare':return p.shield
  case 'shardCount':return b.broken
  case 'gilded':case 'goldRain':return s.deck.some(x=>x.gold)||k==='goldRain'&&b.merges
  case 'prospect':return b.merges||b.hand.some(x=>x!==c&&x.gold)
  case 'fortune':return b.merges||s.deck.filter(x=>x.gold).length>=2
  case 'signetMark':case 'handMarks':return b.hand.some(x=>x!==c&&completes(b,x,n*passes))
  case 'highTable':return levelOf(b)>=3
  case 'houseDraft':case 'sixStars':return levelOf(b)>1
  // Хронология. Для таймеров и Грозы учитываем только накопленное до розыгрыша.
  case 'combo':return b.plays
  case 'conductor':case 'silentStorm':return b.zero
  case 'circuitRun':return b.chain+n*passes+1>=3
  case 'dueNow':return p.delayedBolt||p.delayedDraw||p.delayedGuard
  case 'rainCall':case 'cloudBank':return p.storm
  case 'supercell':return b.circuits
  case 'tillHit':return s.gold>=20
  case 'discardHit':return b.discard.length
  case 'flaskWall':return s.potions?.length
  case 'ashComet':return b.exhaust.length
  case 'sift':return b.hand.some(junk)
  case 'salvage':return b.discard.some(card=>!junk(card))
  case 'dejaVu':case 'traceCard':return b.previous
  // Алхимия.
  case 'lastRoot':return s.hp*2<=s.maxHp
  case 'pike':case 'thornLash':return p.thorns
  case 'balmHeal':return p.thorns&&s.hp<s.maxHp
  case 'bileShell':return b.enemies.reduce((v,e)=>v+(e.hp>0?e.status.poison||0:0),0)>=2
  case 'venomSpine':return p.thorns||b.mixtures
  case 'bloodshot':return b.gems
  case 'rubySalvo':case 'acidBatch':return b.hand.some(x=>x.id==='gem')
  case 'retort':case 'elixirKit':return p.nightBrew
  // Орбита.
  case 'microbots':return (c.id==='copperCloud'||c.id==='swarmCell')&&drones.length+passes>5
  case 'swarmFire':case 'rail':case 'sortie':case 'hotLaunch':case 'chipOff':case 'overload':return drones.length
  case 'moduleFusion':return drones.length>=2
  case 'magnet':return drones.some(d=>d.power<droneLimit(d))
  case 'carpetFly':return p.overheat||drones.some(d=>d.type==='attack')
  case 'arcBank':case 'arcWelder':return p.nextEnergy||drones.some(d=>d.type==='energy')
  case 'fuse':return drones.some(d=>d.type==='energy')
  case 'scrapJet':return drones.length||p.overheat
  case 'ironSun':case 'gearTracks':return p.overheat
  case 'plasmaCut':return b.spent
  case 'reserveCell':return p.nextEnergy
  // Стая.
  case 'stampede':case 'chorus':case 'toll':case 'release':return pack.length
  case 'feign':case 'funeralPyre':case 'devour':return echoFactor(b)>1||pack.some(d=>d.fused||d.gold||d.reborn&&k!=='feign')
  case 'claw':return b.rattles
  case 'leapBite':return pack.some(d=>leaps(d)>0)
  case 'longLeap':return pack.length>1
  case 'packBite':return p.packPower||pack.length
  case 'barrowGuard':return p.barrow
  case 'recall':return b.lastSpirit
  case 'returnFallen':case 'callAncestors':return b.fallen?.length
  case 'sunriseFang':return goldBeasts(b)||b.rebirths
  // Платёж совершается раньше, чем начисляется награда за первую атаку.
  case 'detonate':return b.kegs
  case 'buyShield':case 'bribeCrew':case 'fireGuns':return payment(b,k,n)
  case 'smuggling':case 'goldMarket':return b.doubloons
  // Кличи и повороты. Прямой вызов Дыхания со счётчика ничего не снимает.
  case 'shift':return b.breathMeter+n*passes>=3||b.shifts%3+n*passes>=3||p.slipstream&&b.shiftTurn!==b.turn
  case 'roarHit':return b.cries
  case 'turnHit':return b.shifts
  case 'incubate':return b.hand.some(x=>x!==c&&retained(x.id)&&(x.age||0)<3)
  // Прилив после розыгрыша даёт одно деление независимо от числа повторов.
  case 'tideStep':return b.tide+n*passes+1>=3
  case 'adaptShield':return c.handBuff
  case 'fishing':return b.hand.some(x=>x!==c&&x.handBuff>=2)
  case 'fishCopy':return !c.temp&&b.hand.some(x=>x!==c&&x.handBuff)
  case 'shareMeal':return b.hand.some(x=>x!==c&&x.handBuff)&&b.hand.filter(x=>x!==c&&['attack','skill'].includes(CARDS[x.id].type)).length>=2
  case 'moor':return b.hand.some(x=>x!==c&&x.handBuff)
 }
 return false
}

// Не воспроизводим бой и не читаем текст описания. Достаточно ключей эффектов
// и уже известных ресурсов. Обычная прибавка от Силы или Ловкости остаётся зелёной.
export function comboReady(s,c,info,target){
 const b=s.battle
 if(turnBonus(s,c,info))return true
 const passes=(b.status.duplicate?2:1)*(b.status.echo&&info.type==='attack'?2:1)
 return info.ops.some(([k,base,star])=>{
  if(effectBonus(s,c,k,c.gold?star:base,passes))return true
  const single=info.target&&!areaStrike(k)
  return b.enemies.some((e,i)=>e.hp>0&&(!single||canTarget(s,i)&&(target==null||target===i||target===e))&&
   (k==='reefPierce'?c.handBuff&&e.block:enemyBonus(k,e)))
 })
}
