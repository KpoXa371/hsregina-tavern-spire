import {stream} from './stream.mjs'
import {biomeFor,biomeId,biomeScale,rotateBiomes} from './biomes.mjs'
import {archonRules,enemyCycle,facetFor,facetIds} from './archon.mjs'
import {biomeBosses,biomeSquadAt,biomeTricks} from './biome-foes.mjs'
import {eventPool} from './events.mjs'
import {draftWeights,removeDeckCard,selectOffers,offerSlots,startingSlots} from './draft.mjs'
export {buildAffinity,draftWeights,weightedPick} from './draft.mjs'
import {discountOne,fifthRules,fifthArea,fifthStrikes,fifthBonus,poisonTick} from './fifth.mjs'
import {handBrief,patternBrief,prompts} from './card-brief.mjs'
import {form} from './words.mjs'
import {murlocRules,murlocStrikes,murlocArea,murlocDefenses,murlocBonus,murlocText,murlocBrief} from './murloc.mjs'
import {dragonRules,dragonText,dragonBrief,dragonStrike,ageBonus,ageDiscount,ageText,retained} from './dragon.mjs'
import {buildEffects,buildText,levelOf,goldBeasts} from './builds.mjs'
import {pirateBrief,pirateRules,pirateText,pirateStrikes,pirateDefenses,pirateArea,pirateBonus,trophyGold,quote,coin} from './pirate.mjs'
import {packRules,needsSpirit,packText,leaps,huntPower} from './pack.mjs'
import {bossPools,squadAt,chargeKey,chargeLimit,readyEnemy,updateClock,tactic,ringing} from './foes.mjs'
import {applyPacts,enterPacts,rule} from './season.mjs'
import {HEROES,CARDS,STATUS,RELICS,POTIONS,ENEMIES,EVENTS} from './content.mjs'
export {HEROES,CARDS,STATUS,RELICS,POTIONS,ENEMIES,EVENTS}
import {statGain,ENERGY_LIMIT,POISON_LIMIT,ENRICH_LIMIT,PULSE_LIMIT,TECH_LIMIT,droneLimit,blockGain,gainEnergy} from './combat-limits.mjs'
const MAX_HAND=10, MAX_PLAYS=60
const fresh=(id,gold=false)=>({id,gold})
const own=(s,id)=>s.relics.includes(id)
const pick=(pool,r)=>pool[Math.floor(r()*pool.length)]
const keys=Object.keys, values=Object.values
export function potionPool(s){
  return keys(POTIONS).filter(id=>POTIONS[id].hero==='all'||POTIONS[id].hero===s.hero)
}
const pp=(s)=>s.battle.status
const count=(st,key)=>st[key]||0
function need(cond,msg='Сейчас это действие недоступно'){if(!cond) throw new Error(msg)}
function rng(s,tag){return stream(s.seed+'/'+s.path.at(-1)+'/'+tag)}
function shuffle(cards,r){
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(r()*(i+1))
    ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  return cards
}
const bad=id=>['curse','status'].includes(CARDS[id].type)
const startCard=c=>CARDS[c.id]?.basic===true&&!c.gold
const asc=(s,l)=>s.ascension>=l
const risen=(s,l)=>s?.version>=3&&asc(s,l)
export const potionSlots=s=>(risen(s,11)?2:3)+(s.relics?.includes('potionBag')?1:0)
export const removable=c=>!!c&&c.id!=='crownBurden'
const shopDiscount=s=>own(s,'coin') ? .75:1
export const shardPrice=s=>Math.floor((risen(s,9)?69:60)*shopDiscount(s))
const lootRelics=keys(RELICS).filter(id=>!RELICS[id].starter&&(!RELICS[id].tier||RELICS[id].tier==='normal'))
export const classLoot=s=>lootRelics.filter(id=>!RELICS[id].set||RELICS[id].set===s.hero)
const cardPools={}
for(const c of values(CARDS))if(!c.token)(cardPools[c.rarity]??=[]).push(c)
const foes=values(ENEMIES)
// Общая базовая шкала. Раскладка боссов независима от пути игрока.
// Сборки выходят на полную мощность в актах II и III. Поправки заданы
// для класса на весь поход. Ни состав колоды, ни серия побед на врагов не влияют.
// Опорные ступени 0, V, X, XV. Между ними поправка к ХП меняется плавно.
export const encounterHealth={
  keeper:[1.021,0.985,0.985,0.943],
  chrono:[0.973,0.914,0.914,0.909],
  alchemist:[1.017,1.017,0.9,0.9],
  mech:[0.9,0.905,1.035,1.041],
  pack:[0.9,0.903,0.905,0.905],
  pirate:[1.1,1.1,0.974,0.974],
  dragon:[1.003,1.026,1.026,1.026],
  murloc:[1.01,0.99,0.9,0.9]
}
export const encounterDamage={
  keeper:[0.98,0.942,0.942,0.924],
  chrono:[0.948,0.912,0.912,0.903],
  alchemist:[0.98,0.98,0.9,0.9],
  mech:[1.008,1.008,1.01,1.032],
  pack:[0.9,0.9,0.901,0.902],
  pirate:[1.1,1.096,0.95,0.95],
  dragon:[1.025,1.025,1.025,0.981],
  murloc:[1.01,0.99,0.9,0.9]
}
// Незавершённые классические походы продолжаются с исходными настройками.
const classicHealth={
  keeper:[0.989,0.94,0.986,1.01],
  chrono:[0.982,0.92,0.952,1],
  alchemist:[1.007,1.035,0.9,0.9],
  mech:[0.989,1.085,1.1,1.1],
  pack:[0.935,0.946,0.97,0.99],
  pirate:[1.093,1.1,0.975,0.997],
  dragon:[1.066,1.093,1.07,1.092]
}
const classicDamage={
  keeper:[0.949,0.914,0.943,0.98],
  chrono:[0.963,0.919,0.951,0.966],
  alchemist:[0.966,0.989,0.9,0.9],
  mech:[1.077,1.044,1.072,1.1],
  pack:[0.926,0.94,0.952,0.969],
  pirate:[1.055,1.1,0.937,0.961],
  dragon:[1.041,1.047,1.015,1.038]
}
export function encounterPace(s){
  if(!(s.version>=3)||(s.act!==2&&s.act!==3))return [1,1]
  const classic=!s.biomes&&s.layout<=5
  const rank=s.ascension||0,curve=(classic?classicHealth:encounterHealth)[s.hero]
  if(!curve)return [1,1]
  const i=Math.floor(rank/5),step=rank%5
  // Повышаем нагрузку равномерно. Смягчение приурочено к новым
  // приёмам врагов на II–IV и VII–IX, чтобы не облегчать I и VI заранее.
  const value=a=>{
    if(!step)return a[i]
    const delta=a[i+1]-a[i],x=(step-1)/3
    return a[i]+delta*(delta<0?x*x*(3-2*x):step/5)
  }
  return [value(curve),value((classic?classicDamage:encounterDamage)[s.hero])]
}
export const enemyTuning={hp:[1.04,1.34,1.52,1.84],damage:[1.07,1.345,1.534,1.31]}
export function endlessRules(act){
  const depth=Math.max(0,act-3)
  return {depth,hp:1+.34*depth+.075*depth**2,damage:1+.2*depth+.025*depth**2,
    block:4*depth,eliteBlock:8*depth,str:Math.floor(depth/2),shop:1+.1*depth,
    heal:Math.max(15,55-5*act),pressure:Math.max(0,act-6)**2,milestone:act>=6&&act%3===0}
}
export function bossFor(s,act=s.act){
  if(s.mode==='endless'&&endlessRules(act).milestone)return 'archon'
  const region=biomeFor(s,act)
  const pool=biomeBosses[region.id]||bossPools[region.homeAct]
  if(!pool)return null
  if(!(s.version>=3))return pool[0]
  // Сохраняем показанного на карте босса даже после расширения пула.
  const node=s.map?.find(n=>n.type==='boss'&&n.bossId&&pool.includes(n.bossId))
  const encore=act===3&&risen(s,15)&&(s.floor===16||node?.y===16)
  if(node&&(!encore||node.y===16))return node.bossId
  const first=node?.bossId||pick(pool,stream(s.seed+'/boss/'+act))
  if(encore)return pick(pool.filter(id=>id!==first),stream(s.seed+'/boss/3/encore'))
  return first
}
export function canTarget(s,i){
  const all=s.battle?.enemies,e=all?.[i]
  return !!(e?.hp>0&&(e.status.taunt||!all.some(t=>t.hp>0&&t.status.taunt)))
}
export function targetIndices(s){
  return s.battle?.enemies.flatMap((e,i)=>canTarget(s,i)?[i]:[])||[]
}
export function pool(s,rarity){
  return cardPools[rarity].filter(c=>(c.hero==='all'||c.hero===s.hero)&&(!c.unlock||s.mode==='daily'||s.unlocks.includes(c.unlock)))
}
export function draft(s,r,n,source='fight'){
  // В старых вызовах true означало повышенную редкость, false — обычный бой.
  if(typeof source==='boolean')source=source?'elite':'fight'
  const groups={}
  const group=tier=>groups[tier]??=pool(s,tier)
  const slots=offerSlots(source,s.act,n,r,group)
  const offers=selectOffers(s,slots,group(source==='boss'?'legendary':'rare'))
  need(offers.length===n,'Не хватило разных карт для награды')
  return offers.map(c=>c.id)
}
function discoverCards(s,r,tier,exclude){
  const poolFor=key=>pool(s,key).filter(c=>c.id!==exclude)
  const group=poolFor(tier)
  const slots=Array.from({length:3},()=>({group,roll:r()}))
  return selectOffers(s,slots,tier==='rare'?group:poolFor('rare'))
}
function dailyRelics(s){
  // Один трофей на каждый возможный элитный этаж. Лавки и события не расходуют этот запас.
  const bag=shuffle(classLoot(s),stream(s.seed+'/artifacts'))
  const trophies={}
  for(let act=1;act<=3;act++){
    const stage={seed:s.seed,act}
    makeMap(stage)
    for(const node of stage.map){
      if(node.type==='elite'||node.type==='boss')trophies[(act-1)*15+node.y]??=bag.pop()
    }
  }
  return {bag,trophies}
}
// Активные эффекты проверяет own(). История запрещает повторную выдачу даже
// после расходования или обмена. В старом сохранении известен только текущий пояс.
const obtained=(s,id)=>own(s,id)||!!s.obtainedRelics?.includes(id)
function rememberRelic(s,id){
  s.obtainedRelics=[...new Set([...(s.obtainedRelics||[]),...s.relics,id])]
}
function removeRelic(s,id){
  rememberRelic(s,id)
  s.relics.splice(s.relics.indexOf(id),1)
}
function newRelic(s,r,source='event'){
  const daily=s.mode==='daily'&&dailyRelics(s)
  if(daily&&source==='battle'){
    const fixed=daily.trophies[s.totalFloor]
    if(fixed&&!obtained(s,fixed))return fixed
  }
  return pick(eventRelics(s,1,false,daily),r)||null
}
function shopRelics(s,refresh){
  const daily=s.mode==='daily'&&dailyRelics(s)
  const seen=refresh?.seen??s.seenShopRelics??[]
  const free=classLoot(s).filter(id=>!obtained(s,id))
  const fresh=free.filter(id=>!seen.includes(id))
  const selected=[]
  for(let i=0;i<(refresh?.count??2)&&i<free.length;i++){
    const unseen=fresh.filter(id=>!selected.includes(id))
    if(!unseen.length){
      // В пределах визита не заменяем реликвии уже показанными.
      if(refresh)break
      // После полного круга возвращаем на прилавок самый давний пропуск.
      selected.push(seen.find(id=>free.includes(id)&&!selected.includes(id)))
      continue
    }
    const roll=refresh?refresh.r():rng(s,'shop-relic'+i)()
    const draw=list=>list[Math.floor(roll*list.length)]
    if(!daily){
      selected.push(draw(unseen))
      continue
    }
    // В Забеге дня исходный кандидат общий. Заменяем только недоступный
    // товар и берём из резерва трофеев лишь при исчерпании свободного запаса.
    const bag=daily.bag.filter(id=>!selected.includes(id))
    const preferred=bag.filter(id=>unseen.includes(id))
    const first=draw(bag)
    selected.push(preferred.includes(first)?first:draw(preferred.length?preferred:unseen))
  }
  return selected
}
export const MAP_LAYOUT=6
export function makeMap(s,layout=s.layout??MAP_LAYOUT){
  if(s.act===3&&risen(s,15)&&(s.floor===16||s.floor===15&&s.phase==='map')){
    s.map=[{id:'a3f16x2',x:2,y:16,type:'boss',next:[],bossId:bossFor({...s,floor:16})}]
    return
  }
  if(s.act===4&&s.mode!=='endless'){
    s.map=[{id:'a4f1x2',x:2,y:1,type:'boss',next:[]}]
    if(s.version>=3)s.map[0].bossId=bossFor(s)
    return
  }
  if(s.mode==='endless'&&endlessRules(s.act).milestone)s.facet=pick(facetIds,stream(s.seed+'/archon/'+s.act))
  const r=stream(s.seed+'/map/'+s.act)
  const map=[]
  let prev=[]
  const first=s.act===1
  for(let y=1;y<=15;y++){
    let columns=y===15?[2]:r()>.63?[0,1,3,4]:[0,2,4]
    if(y===14)columns=[1,3]
    const row=columns.map(x=>{
      let type=pick(['fight','fight','fight','fight','fight','event','event','shop','rest','elite'],r)
      if(y===1||y<=4&&type==='elite')type='fight'
      if(first&&x===0&&y<5)type=['','fight','shop','rest','event'][y]
      if(y===14)type='rest'
      if(y===15)type='boss'
      return {id:'a'+s.act+'f'+y+'x'+x,x,y,type,next:[]}
    })
    if([5,9,12].includes(y))pick(row,r).type='elite'
    if(y===7)pick(row,r).type='shop'
    if(y===6)pick(row,r).type='rest'
    if(y>4&&y<14&&row.every(n=>n.type!=='fight')){
      const fight=pick(row,r)
      fight.type='fight'
      if(layout>=6&&y===6&&!row.some(n=>n.type==='rest'))row.find(n=>n!==fight).type='rest'
    }
    // Сначала гарантируем входы и выходы, затем добавляем развилки без пересечений.
    const closest=(xs,x)=>xs.reduce((a,b)=>Math.abs(a.x-x)<=Math.abs(b.x-x)?a:b)
    if(prev.length){
      for(const a of prev)a.next.push(closest(row,a.x).id)
      for(const b of row)if(!prev.some(n=>n.next.includes(b.id)))closest(prev,b.x).next.push(b.id)
      for(const a of shuffle(prev.slice(),r)){
        for(const b of row){
          if(a.next.includes(b.id)||Math.abs(a.x-b.x)>2||r()>.67)continue
          const crosses=prev.some(n=>n.next.some(id=>(n.x-a.x)*(row.find(t=>t.id===id).x-b.x)<0))
          if(!crosses)a.next.push(b.id)
        }
      }
    }
    prev=row
    map.push(...row)
  }
  // Используем готовую геометрию, чтобы не менять пути и стартовые комнаты этого сида.
  // Карты старых походов сохраняют дополнительную элиту восьмого этажа.
  if(risen(s,1))for(const y of layout>=5&&!(layout>=6&&risen(s,11))?[10,13]:[8,10,13]){
    const row=map.filter(n=>n.y===y)
    const fight=row.find(n=>n.type==='fight')
    const extra=(layout>=4&&y!==10?row.find(n=>n!==fight&&n.type==='fight'):null)||row.find(n=>n!==fight&&n.type!=='elite')
    if(extra)extra.type='elite'
  }
  if(layout>=6&&risen(s,4)){
    // Отдельный поток меняет риск в комнатах, но никогда не меняет связи дорог.
    const risk=stream(s.seed+'/hazards/'+s.act)
    for(const n of map){
      if(n.y<=1||n.y>=14)continue
      if(n.type==='rest'&&n.y!==6&&!(first&&n.x===0&&n.y<5)&&risk()<.39)
        n.type=risk()<.5?'event':'fight'
      if(n.type==='fight'&&n.y>=5&&risen(s,7)&&risk()<(risen(s,11)&&n.y>=8?.42:.22))n.hazard=true
    }
  }
  if(s.version>=3)map.at(-1).bossId=bossFor(s)
  s.map=map
}
export function available(s){
  if(s.phase!=='map')return []
  const current=s.map.find(n=>n.id===s.path.at(-1))
  return s.map.filter(n=>current?current.next.includes(n.id):n.y===1||n.y===16&&s.floor===15)
}
// Отдельный поток не сдвигает карту, начальную руку или предложение первой Лавки.
function roadGifts(s){
  const r=rng(s,'roadGifts')
  const classCard=tier=>pick(pool(s,tier).filter(c=>c.hero===s.hero),r).id
  const n=Math.floor(r()*3)
  const small=n===0?{kind:'gold',amount:20}:n===1?{kind:'health',amount:4}:
    {kind:'potion',id:pick(potionPool(s).filter(id=>POTIONS[id].rarity==='common'&&!s.potions.includes(id)),r)}
  const polish=r()<.5
  const index=pick(s.deck.flatMap((c,i)=>!c.gold&&Boolean(CARDS[c.id].basic)!==polish&&!bad(c.id)?[i]:[]),r)
  const deck=polish?{kind:'polish',index,id:s.deck[index].id}:
    {kind:'trade',index,from:s.deck[index].id,id:classCard('common')}
  const risk=r()<.5?{kind:'rare',id:classCard('rare'),cost:5}:{kind:'credit',amount:50,cost:4}
  return [small,deck,risk]
}
function takeRoadGift(s,index){
  const gift=s.roadGifts?.[index]
  need(s.mode==='normal'&&s.totalFloor===0&&gift)
  switch(gift.kind){
    case 'gold':earn(s,gift.amount);break
    case 'health':s.maxHp+=gift.amount;heal(s,gift.amount);break
    case 'potion':need(s.potions.length<potionSlots(s));s.potions.push(gift.id);break
    case 'polish':s.deck[gift.index].gold=true;break
    case 'trade':s.deck[gift.index]=fresh(gift.id);break
    case 'rare':need(s.hp>gift.cost);s.hp-=gift.cost;s.deck.push(fresh(gift.id));break
    case 'credit':
      s.maxHp-=gift.cost;s.hp=Math.min(s.hp,s.maxHp);earn(s,gift.amount);break
    default:need(false)
  }
  s.roadGift=gift.kind
  delete s.roadGifts
  s.phase='map'
}

export function createRun({runId,seed,date,mode='normal',hero,ascension=0,unlocks=[],roadGift=false}){
  need(Object.hasOwn(HEROES,hero)&&typeof seed==='string'&&Number.isInteger(ascension)&&ascension>=0&&ascension<=15)
  const h=HEROES[hero]
  const s={version:3,layout:MAP_LAYOUT,biomes:rotateBiomes(stream(seed+'/biomes')),rules:[],accessories:[],runId,seed,date,mode,hero,ascension:mode==='daily'?0:ascension,unlocks,
    act:1,floor:0,totalFloor:0,phase:'map',won:false,trueEnding:false,shards:[],hp:h.hp,maxHp:h.hp,gold:100,
    deck:h.deck.map(id=>fresh(id)),relics:[h.relic],potions:[h.potion],path:[],history:[],
    battle:null,shop:null,frozenShopItem:null,event:null,reward:null,removals:0,log:[],
    stats:{fights:0,elites:0,bosses:0,perfect:0,kills:0,cardsPlayed:0,goldEarned:0}}
  if(mode==='endless'){
    s.ascension=15
    s.endless=true
    s.exitedSafely=false
  }
  s.facet=pick(facetIds,stream(seed+'/archon'))
  s.starterSlots=startingSlots(s)
  if(mode==='daily'){
    applyPacts(s)
    if(rule(s,'pocketCharm')){
      // Подарок не занимает место в s.accessories, которое отвечает за выбор на седьмом этаже.
      const options=values(RELICS).filter(v=>v.tier==='small'&&v.set===s.hero)
      getRelic(s,pick(options,stream(s.seed+'/pocketCharm')).id)
    }
  }
  s.obtainedRelics=[...s.relics]
  s.seenShopRelics=[]
  if(risen(s,14))s.maxHp=Math.floor(s.maxHp*.87)
  if(risen(s,6))s.hp=Math.ceil(s.maxHp*.98)
  if(risen(s,10))s.deck.push(fresh('crownBurden'))
  makeMap(s)
  if(roadGift&&mode==='normal'){
    s.phase='gift'
    s.roadGifts=roadGifts(s)
  }
  return s
}
// В III акте две победы над боссами. Награду за Грань даёт победа, а не вход на этаж.
function endlessScore(s,exit){
  const t=s.stats,facets=Math.max(0,Math.floor((t.bosses-1)/3)-1)
  const base=s.totalFloor*50+s.act*100+t.fights*20+t.elites*70+t.bosses*200+t.perfect*30+facets*500
  return exit?Math.floor(base*1.25):base
}
export const exitScore=s=>endlessScore(s,true)
export function score(s){
  if(s.mode==='endless')return endlessScore(s,s.won&&s.exitedSafely)
  const t=s.stats
  const base=s.totalFloor*50+t.fights*20+t.elites*70+t.bosses*200+t.perfect*30+(s.won?1000:0)
  return s.version>=3?Math.floor(base*(100+10*s.ascension)/100):Math.floor(base*(10+s.ascension)/10)
}

export const areaStrike=k=>murlocArea.includes(k)||fifthArea.includes(k)||pirateArea.includes(k)||['carpetFly','sixStars','supercell','goldRain','silentStorm','ironSun'].includes(k)||k==='all'||k==='surge'||k==='rampart'
function hasTarget(k){return strikes.has(k)&&!areaStrike(k)||['adaptVenom','weak','vuln','poison','multiply','burn','rendWing','blackMark','corrosion'].includes(k)}
function ops(c,s){
  const list=CARDS[c.id].ops
  const bonus=c.id==='gem'&&s?.battle?Math.min(ENRICH_LIMIT,count(pp(s),'enrich')):0
  const steps=list.map(([k,a,b])=>[k,(c.gold?b:a)+bonus])
  if(s?.battle&&s.hero==='murloc'){
    const type=CARDS[c.id].type
    let blocked=false
    for(const step of steps){
      const k=step[0]
      if(type==='skill'&&defenses.has(k))blocked=true
      if(c.handBuff&&(type==='attack'&&strikes.has(k)||type==='skill'&&defenses.has(k)))step[1]+=c.handBuff
      step[1]+=murlocBonus(s.battle,c,k)
    }
    if(c.handBuff&&type==='skill'&&!blocked)steps.push(['block',c.handBuff])
  }
  return steps
}
const cardsToDraw=n=>n+' '+form(n,'карту','карты','карт')
const turns=n=>n+' '+form(n,'ход','хода','ходов')
const times=n=>n+' '+form(n,'раз','раза','раз')
const gemsInHand=(n,gold)=>'Кладёт в руку '+n+' '+form(n,'Кровавый самоцвет','Кровавых самоцвета','Кровавых самоцветов')+(gold?' ★':'')
const nextTurn='В начале следующего хода '
function text(k,n){
  if(buildEffects[k])return buildText(k,n)
  const sea=murlocText(k,n)
  if(sea)return sea
  const drake=dragonText(k,n)
  if(drake)return drake
  switch(k){
    case 'hit':return n+' урона'
    case 'tillHit':return n+' урона и ещё по 1 за каждые 20 монет'
    case 'discardHit':return n+' урона и ещё по 1 за каждую карту в сбросе'
    case 'flaskWall':return n+' Блока и ещё по 4 за каждое зелье на поясе'
    case 'pair':return 'Два удара по '+n+' урона'
    case 'all':return 'Всем '+n+' урона'
    case 'block':return '+'+n+' Блока'
    case 'draw':return 'Возьмите '+cardsToDraw(n)
    case 'prizeCut':return 'До конца хода случайная платная карта в руке '+(n===1?'стоит на 1 меньше':'стоит 0')
    case 'energy':return '+'+n+' энергии'
    case 'heal':return 'Восстанавливает '+n+' ХП'
    case 'clean':return 'Снимает с вас '+(n===1?'один негативный эффект':'до '+n+' негативных эффектов')
    case 'copy':return n===1?'Создаёт временную копию случайной карты из руки':
      'Создаёт '+n+' '+form(n,'временную копию','временные копии','временных копий')+'. Для каждой случайно выбирает карту из руки'
    case 'polish':return 'Улучшает до ★ '+cardsToDraw(n)+' в руке на этот бой'
    case 'bash':return n+' урона плюс весь ваш текущий Блок'
    case 'weakAll':return 'Ослабляет всех врагов на '+turns(n)
    case 'gilded':return n+' урона и ещё по 3 за каждую карту ★ в колоде'
    case 'lightning':return 'Молния наносит всем '+n+' урона'
    case 'combo':return n+' урона и ещё по 3 за каждую карту, уже сыгранную в этот ход'
    case 'rewind':return 'Возвращает руку и энергию к началу этого хода'+(n?' и даёт ещё 1 энергию':'')+'. Урон и усиления сохраняются'
    case 'surge':return 'Каждому врагу по '+n+' урона за каждую единицу энергии, которая у вас есть до оплаты карты'
    case 'extra':return 'Все враги пропускают '+(n===1?'следующий ход':'следующие '+turns(n))
    case 'poisonAll':return 'Накладывает на всех врагов '+n+' Яда'
    case 'gem':case 'prime':return gemsInHand(n,k==='prime')
    case 'multiply':return (n===2?'Удваивает':'Утраивает')+' Яд на цели'
    case 'pike':return n+' урона и ещё по 2 за каждый ваш Шип'
    case 'sting':return n+' урона плюс весь Яд на цели'
    case 'rampart':return 'Всем '+n+' урона плюс половина вашего Блока'
    case 'aureole':return n+' урона и ещё по 6 за каждый Божественный щит'
    case 'flare':return 'Разбивает ваш Божественный щит и наносит всем '+n+' урона. Без щита урона нет'
    case 'fortune':return n+' урона. Стоит на 1 меньше за каждые две карты ★ в колоде и за каждый Триплет в этом бою'
    case 'prospect':return n+' урона, ещё по 3 за каждую другую карту ★ в руке и по 5 за каждый Триплет в этом бою'
    case 'conductor':return n+' урона и ещё по 3 за каждую бесплатную карту, уже сыгранную в этот ход'
    case 'sift':return 'Сжигает до '+n+' проклятий и статусов в руке'
    case 'salvage':return n===1?'Возвращает из сброса самую редкую карту. В этот ход она стоит 0':
      'Возвращает из сброса '+n+' самые редкие карты. В этот ход они стоят 0'
    case 'delayedBolt':return nextTurn+'молния бьёт всех врагов '+times(n)+' по 6 урона'
    case 'delayedGuard':return nextTurn+'даёт '+n+' × 5 Блока'
    case 'delayedDraw':return nextTurn+'вы берёте ещё '+cardsToDraw(n)
    case 'outbreak':return 'Яд на всех врагах сразу срабатывает '+times(n)
    case 'crystal':return 'Повышает Огранку на '+n+' до конца боя'
    case 'bloodshot':return n+' урона и ещё по 4 за каждый сыгранный в бою Самоцвет'
    case 'price':return 'Вы теряете '+n+' ХП, но у вас останется хотя бы 1 ХП'
    case 'balmHeal':return 'Восстанавливает по 1 ХП за каждый ваш Шип, максимум '+n+' ХП'
    case 'swarmFire':return n+' урона и ещё по 3 за каждого вашего дрона'
    case 'rail':return n+' урона плюс общая мощность ваших дронов'
    case 'arcWelder':return n+' урона. Каждая единица Запаса и каждая единица мощности энергодронов добавляют по 3 урона'
    case 'fuse':return 'Сразу забирает всю энергию из энергодронов и даёт ещё '+n+' '+(n===1?'энергию':'энергии')
    case 'magnet':return 'Магнетизм усиливает всех дронов на '+n+' и даёт Божественный щит'
    case 'weak':case 'vuln':return 'Накладывает на цель '+STATUS[k].name+' на '+turns(n)
    case 'poison':return 'Накладывает на цель '+n+' Яда'
    case 'str':return '+'+n+' Силы'
    case 'dex':return '+'+n+' Ловкости'
    case 'thorns':return '+'+n+' '+form(n,'Шип','Шипа','Шипов')
    case 'shield':return n===1?'Даёт Божественный щит':'Даёт '+n+' Божественных щита'
    case 'evade':return 'Отменяет '+(n===1?'следующий негативный эффект':'следующие '+n+' негативных эффекта')
    case 'armor':return 'В начале каждого хода даёт '+n+' Блока'
    case 'ritual':return 'В начале каждого хода даёт +'+n+' Силы'
    case 'hold':return n===1?'Сохраняет весь оставшийся Блок на следующий ход':'Сохраняет остаток Блока ещё '+turns(n)
    case 'regen':return 'В начале хода лечит на '+n+' ХП, затем каждый ход на 1 ХП меньше'
    case 'duplicate':return 'Следующая карта сработает дважды'
    case 'echo':return n===1?'Следующая атака сработает дважды':'Следующие '+n+' атаки сработают дважды'
    case 'nextEnergy':return '+'+n+' энергии на следующий ход'
    case 'nextFree':return n===1?'В этот ход следующая платная карта, кроме атаки, стоит 0':'В этот ход следующие '+n+' платные карты, кроме атак, стоят 0'
    case 'storm':return 'В начале каждого хода Гроза бьёт всех врагов на '+n
    case 'spring':return 'В начале каждого хода вы берёте ещё '+cardsToDraw(n)
    case 'venom':return 'Каждая ваша атака накладывает на цель '+n+' Яда'
    case 'acid':return 'Каждый сыгранный Самоцвет накладывает на всех врагов '+n+' Яда'
    case 'reserve':return 'В начале каждого хода сохраняет до '+n+' Блока'
    case 'resonance':return 'Когда вы теряете Божественный щит, возьмите '+cardsToDraw(n)+' и получите 1 энергию'
    case 'backflash':return 'Когда вы теряете Божественный щит, молния наносит всем '+n+' урона'
    case 'hallmark':return 'Первая карта ★ в каждом ходу даёт вам '+cardsToDraw(n)+' и 1 энергию'
    case 'voltage':return 'Бесплатные карты бьют всех молнией. Первая за ход наносит '+n+' урона, каждая следующая на '+n+' больше'
    case 'ashWard':return 'За каждую сожжённую карту вы получаете '+n+' Блока'
    case 'flux':return 'За каждую сожжённую карту вы получаете '+n+' '+(n===1?'энергию':'энергии')
    case 'wisp':return 'За каждую сожжённую карту вы получаете '+n+' '+form(n,'временный редкий навык','временных редких навыка','временных редких навыков')+'. Сами эти навыки новых не создают'
    case 'carrier':return 'Когда отравленный враг погибает, каждый из оставшихся получает весь его Яд и ещё '+n+' Яда'
    case 'enrich':return '+'+n+' Огранки. За каждый уровень Самоцветы дают ещё 1 Силу до конца хода и 1 Блок'
    case 'prism':return 'Первый Самоцвет каждого хода повышает Огранку на '+n+' до конца боя'
    case 'balm':return 'Каждый ответный удар Шипами лечит вас на '+n+' ХП'
    case 'botGun':return 'Запускает '+(n===1?'ударный дрон':n+' ударных дрона')
    case 'botGuard':return 'Запускает '+(n===1?'щитовой дрон':n+' щитовых дрона')
    case 'botCell':return 'Запускает '+(n===1?'энергодрон':n+' энергодрона')
    case 'assembly':return 'В начале каждого хода запускает '+(n===1?'ударный дрон':n+' ударных дрона')
    case 'turbine':return 'В начале каждого хода запускает '+(n===1?'энергодрон':n+' энергодрона')
    case 'sortie':return 'Все ваши дроны срабатывают '+(n===1?'сразу':'сразу '+times(n))
    case 'inductor':return 'В начале каждого чётного хода Магнетизм усиливает дронов на '+n+' и даёт Божественный щит'
    case 'capacitor':return 'Каждый разряд энергодрона даёт '+n+' Блока'
    default:return pirateText(k,n)??packText(k,n)??STATUS[k].name+' '+n
  }
}
export const playCost=(c,s)=>costOf(c,s.battle,s)
function costOf(c,b,s,pay=false){
  const def=CARDS[c.id]
  let cost=c.triplet?Math.min(3,def.better+1):c.gold?def.better:def.cost
  if(!b)return cost
  if(c.age)cost=Math.max(0,cost-ageDiscount(c))
  if(c.id==='tapUp')cost=Math.max(0,cost-(b.turn-1)-(b.merges||0))
  if(c.cutOn===b.turn&&c.roundCut)cost=Math.max(0,cost-c.roundCut)
  if(c.gold&&c.rebate)cost=Math.max(0,cost-c.rebate)
  if(c.id==='fortune'){
    const stars=s.deck.filter(v=>v.gold).length
    cost=Math.max(0,cost-Math.floor(stars/2)-(b.merges||0))
  }
  if(!cost||c.freeTurn!=null&&c.freeTurn===b.turn)return 0
  if(c.gold&&!b.golden&&own(s,'mintPress')){
    if(pay)trigger(s,'mintPress')
    return 0
  }
  if(b.status.nextFree&&def.type!=='attack'){
    if(pay)dec(b.status,'nextFree')
    return 0
  }
  if(cost>=2&&b.discount){
    if(pay){trigger(s,'ratchet');b.discount=false}
    return cost-1
  }
  return cost
}
const strikes=new Set([...murlocStrikes,'tillHit','discardHit','roarHit','turnHit','emberHit','diveHit',...fifthStrikes,...pirateStrikes,'hit','pair','all','bash','gilded','combo','surge','pike','sting','rampart','aureole',
  'fortune','prospect','conductor','bloodshot','swarmFire','rail','arcWelder','packBite','leapBite','claw',
  'vaultRam','shardCount','sixStars','ashComet','supercell','feverBurst','rubySalvo','thornLash','venomSpine',
  'carpetFly','plasmaCut','scrapJet','sunriseFang','goldRain','silentStorm','ironSun'])
const defenses=new Set([...murlocDefenses,'flaskWall','barrowGuard',...pirateDefenses,'block','doubleWall','highTable','cloudBank','bileShell','gearTracks','arcBank'])
// Подсветка руки использует те же группы эффектов, что и расчёт удара и Блока.
export const isStrike=k=>strikes.has(k)
export const isDefense=k=>defenses.has(k)
// Повтор усиливает вложенную броню. Бонус от прошлой копии не множится снова.
export const wallBase=b=>Math.max(0,b.block-(b.copiedBlock||0))
function rawDefense(s,k,n){
  const b=s.battle
  if(pirateDefenses.includes(k))return n+pirateBonus(b,k)
  switch(k){
    case 'flaskWall':return n+4*(s.potions?.length||0)
    case 'barrowGuard':return n+2*count(b.status,'barrow')
    case 'doubleWall':return n+wallBase(b)
    case 'highTable':return n+2*levelOf(b)
    case 'cloudBank':return n+count(b.status,'storm')
    case 'bileShell':return n+Math.floor(b.enemies.reduce((v,e)=>v+(e.hp>0?count(e.status,'poison'):0),0)/2)
    case 'arcBank':return n+4*(fleetPower(b,'energy')+count(b.status,'nextEnergy'))
    case 'gearTracks':return n+2*count(b.status,'overheat')
    default:return n
  }
}
const measured=k=>defenses.has(k)||strikes.has(k)||k==='flare'||k==='balmHeal'
const fleetPower=(b,type)=>b.drones?.reduce((v,d)=>v+(!type||d.type===type?d.power:0),0)||0
// Величина одного удара до поглощения блоком или щитом. Потеря здоровья
// после поглощения отдельно показывается на шкале цели через forecast().
function strikeValue(s,k,n,e,energy,played,preview){
  const b=s.battle, p=b.status, st=e?.status||{}
  if(s.hero==='dragon')n=dragonStrike(b,k,n,e)
  switch(k){
    case 'paidShot':case 'scatterShot':case 'spentShot':case 'salvoWave':case 'twinHooks':case 'kegImpact':n+=pirateBonus(b,k);break
    case 'plank':if(st.weak||st.vuln)n*=2;break
    case 'tillHit':n+=Math.floor((s.gold||0)/20);break
    case 'discardHit':n+=b.discard.length;break
    case 'goldRain':n+=2*(s.deck||[]).filter(v=>v.gold).length+5*(b.merges||0);break
    case 'silentStorm':n+=4*(b.zero||0);break
    case 'ironSun':n+=5*count(p,'overheat');break
    case 'vaultRam':n+=count(p,'reserve');break
    case 'shardCount':n+=4*(b.broken||0);break
    case 'sixStars':n+=4*levelOf(b);break
    case 'ashComet':n+=4*(b.exhaust?.length||0);break
    case 'supercell':n+=3*(b.circuits||0);break
    case 'feverBurst':n+=5*['poison','weak','bleed','vuln'].filter(key=>st[key]>0).length;break
    case 'rubySalvo':n+=5*b.hand.filter(v=>v.id==='gem').length;break
    case 'thornLash':break
    case 'venomSpine':n+=count(st,'poison')+count(p,'thorns')+4*(b.mixtures||0);break
    case 'carpetFly':n+=fleetPower(b,'attack')+count(p,'overheat');break
    case 'plasmaCut':n+=3*((b.spent||0)+(preview?costOf(preview,b,s):0));break
    case 'scrapJet':n+=2*(b.drones?.[0]?.power||0)+count(p,'overheat');break
    case 'sunriseFang':n+=7*goldBeasts(b)+3*(b.rebirths||0);break
    case 'bash':n+=b.block||0;break
    case 'gilded':n+=3*(s.deck||[]).filter(c=>c.gold).length;break
    case 'combo':n+=3*(played||0);break
    case 'surge':n*=energy??0;break
    case 'pike':n+=2*count(p,'thorns');break
    case 'sting':n+=count(st,'poison');break
    case 'rampart':n+=Math.floor(b.block/2);break
    case 'aureole':n+=6*count(p,'shield');break
    case 'prospect':n+=3*b.hand.filter(c=>c!==preview&&c.gold).length+5*(b.merges||0);break
    case 'conductor':n+=3*(b.zero||0);break
    case 'bloodshot':n+=4*(b.gems||0);break
    case 'swarmFire':n+=3*(b.drones?.length||0);break
    case 'packBite':n+=count(p,'packPower')+2*(b.pack?.length||0);break
    case 'claw':n+=2*(b.rattles||0);break
    case 'leapBite':n+=3*(b.pack?.reduce((sum,d)=>sum+leaps(d),0)||0);break
    case 'rail':n+=fleetPower(b);break
    case 'arcWelder':n+=3*(fleetPower(b,'energy')+count(p,'nextEnergy'));break
  }
  return damage(n+fifthBonus(p,k,n,e),p,st)+count(st,'corrosion')
}
// Карты-помехи сохраняют собственный Блок и эффекты реликвий, но не усиливаются Ловкостью.
export function cardBlock(s,n,card){
  const dex=count(pp(s),'dex')
  const bonus=card&&bad(card.id)?Math.min(0,dex):dex
  return blockGain(s.battle,n+(s.battle.form==='scale'?2:0)+bonus+(!s.battle.bastioned&&own(s,'keep')?4:0))
}
// «Алый залп» берёт только те камни, которые уже были в руке перед залпом.
// Первый может поднять Огранку для всех последующих и потратить бонус Бастиона.
export function salvoBlock(s){
  const b=s.battle,copy={...s,battle:{...b,status:{...b.status}}}
  let first=!(b.gemsThisTurn??b.pulses??0)
  for(const c of b.hand)if(c.id==='gem'){
    const [,base]=ops(c,copy).find(([key])=>key==='block')
    copy.battle.block+=cardBlock(copy,base,c)
    copy.battle.bastioned=true
    if(first&&b.status.prism)add(copy.battle.status,'enrich',b.status.prism)
    first=false
  }
  return copy.battle.block-b.block
}
const repeatCount=(c,echo,duplicate)=>(echo?2:1)*(c.triplet?2:1)*(duplicate?2:1)
function focusEnemy(b,target){
  if(typeof target==='number')target=b.enemies?.[target]
  const guard=b.enemies?.find(e=>e.hp>0&&e.status?.taunt)
  if(guard)return guard
  if(target&&target.hp!==0)return target
  let only
  for(const e of b.enemies||[])if(e.hp>0){
    if(only)return
    only=e
  }
  return only
}
function flameAfterPass(s,def,t){
  if(s.hero!=='dragon'||s.battle.form!=='fire'||def.type!=='attack')return
  for(const enemy of targeted(def,s.battle)?[t]:alive(s))if(enemy?.hp)add(enemy.status,'burn',1)
}
function liveValues(s,c,steps,target,echo,invoice,slot){
  const b=s.battle, passes=repeatCount(c,echo,b.status.duplicate)
  let last=steps.length-1
  while(last>=0&&!measured(steps[last][0]))last--
  // Метка может оплатить повтор. «Гремящая палуба» усиливает залпы до выстрела.
  const armed=invoice?.k==='fireGuns'&&invoice.cost&&steps.some(([k])=>k==='salvo'||k==='bulwark')
  if(last<0&&!armed)return []
  const results=[]
  const liveBill=armed||invoice&&['fireGuns','paidShot','scatterShot'].includes(invoice.k)&&
    b.enemies?.some(e=>e.hp>0&&e.status.blackMark)
  const measure=(state,e,k,n,i)=>{
    if(c.age&&i===0)n+=ageBonus(c)
    const value=defenses.has(k)?cardBlock(state,rawDefense(state,k,n),c):
      k==='flare'?pp(state).shield?n:0:
      k==='balmHeal'?Math.min(n,count(pp(state),'thorns')):
      strikeValue(state,k,n,e,b.energy,b.plays,c)
    ;(results[i]??=[]).push(value)
  }
  // Сила камня не влияет на его Блок. В руке может быть до десяти
  // камней, и для каждого одиночного розыгрыша не нужна копия боя.
  if(c.id==='gem'&&passes===1){
    measure(s,target,...steps[last],last)
    return results
  }
  if(!liveBill&&last===0&&(passes===1||steps.length===1&&!defenses.has(steps[0][0])&&!['paidShot','scatterShot','flare','scrapJet','rubySalvo','feverBurst','venomSpine','sting','markedShot','paradoxHit','paradoxWave','diveHit','emberHit'].includes(steps[0][0]))){
    measure(s,target,...steps[0],0)
    return results
  }
  // При повторе карта может сама изменить следующую цифру (Сила клещей,
  // Уязвимость, добор Инея). Проигрываем префикс через обычный обработчик.
  const enemy={...target,status:{...target?.status}}
  const enemies=b.enemies?.map(e=>e===target?enemy:{...e,status:{...e.status}})||[]
  const copy={...s,relics:[...s.relics],stats:{...s.stats},log:[],battle:{
    ...b,pack:b.pack?.map(d=>({...d})),plays:b.plays+1,energy:b.energy-costOf(c,b,s),status:{...b.status},enemies,triplets:{...b.triplets},
    hand:(b.hand||[]).filter(v=>v!==c).map(v=>({...v})),draw:(b.draw||[]).map(v=>({...v})),
    discard:(b.discard||[]).map(v=>({...v})),drones:(b.drones||[]).map(d=>({...d})),exhaust:[...(b.exhaust||[])]
  }}
  const journal=effects
  effects=[]
  try{
    for(let pass=0;pass<passes;pass++){
      if(pass){fifth.paradox(copy);if(c.id==='dejaVu')fifth.paradox(copy)}
      const current=pass&&s.hero==='murloc'?ops(c,copy):steps
      for(const [i,[k,n]] of current.entries()){
        if(measured(k))measure(copy,enemy,k,n,i)
        if(!liveBill&&pass===passes-1&&i===last)return results
        if(!ENEMIES[enemy.id]&&strikes.has(k)&&!areaStrike(k)&&k!=='paidShot')continue
        // До выбора микстуры прогнозируем первый вариант, как при розыгрыше без choice.
        const mixture=mixtures[k]?.[0]
        apply(copy,k,n+(c.age&&measured(k)?ageBonus(c):0),enemy,b.energy,copy.battle.pack?.[slot],
          mixture&&{key:mixture[0],n:mixture[1]},c)
      }
      flameAfterPass(copy,CARDS[c.id],enemy)
    }
    if(liveBill){
      const paid=copy.battle
      invoice.cost=(paid.spentDoubloons||0)-(b.spentDoubloons||0)
      invoice.shots=(paid.salvos||0)-(b.salvos||0)
      invoice.bounty=(paid.earnedDoubloons||0)-(b.earnedDoubloons||0)
      invoice.block=paid.block-b.block
      if(armed){
        const hits=effects.filter(f=>f.type==='salvo').map(f=>f.value)
        invoice.damage=hits[0]
        if(hits.some(n=>n!==hits[0]))invoice.series=hits
      }
    }
  }finally{effects=journal}
  return results
}
// Дополнительные срабатывания происходят один раз после всех повторов карты.
function playBonuses(s,c,cost,played){
  const b=s.battle, p=b.status, type=CARDS[c.id].type
  const first=(n,id)=>n===0&&s.relics?.includes(id)
  return {
    fang:type==='attack'&&first(b.attacks,'fang')?2:0,
    venom:type==='attack'?count(p,'venom'):0,
    flute:type==='skill'&&b.skills===2&&s.relics?.includes('flute')?9:0,
    leaf:c.gold&&first(b.golden,'leaf')?5:0,
    acid:s.hero==='alchemist'&&c.id==='gem'?count(p,'acid'):0,
    buckle:type==='attack'&&first(b.attacks,'buckle')?3:0,
    metronome:played%3===0&&own(s,'metronome')?5:0,
    trinity:played%3===0&&own(s,'trinity')?1:0,
    magpie:c.gold&&first(b.golden,'magpie')?1:0,
    hallmark:c.gold&&!b.golden?count(p,'hallmark'):0,
    lightning:cost===0?count(p,'voltage')*((b.zero||0)+1):0
  }
}
export function cardInfo(c,s,targetEnemy,slot=0){
  if(typeof c==='string')c=fresh(c)
  const def=CARDS[c.id], steps=ops(c,s), b=s?.battle, cost=costOf(c,b,s)
  const target=targeted(def,b)
  const echo=def.type==='attack'&&b?.status.echo
  const enemy=b&&focusEnemy(b,targetEnemy)
  const invoice=b&&s.hero==='pirate'?quote(s,c,steps,repeatCount(c,echo,b.status.duplicate)):null
  const repeat=b&&c.id==='dejaVu'&&b.previous
  const exhaust=def.exhaust||c.temp||c.id==='tapUp'&&b&&levelOf(b)+steps[0][1]*repeatCount(c,echo,b.status.duplicate)>=6
  if(b&&c.id==='gem')steps[0][1]=statGain(b.status,'str',steps[0][1])
  if(repeat)steps.push(...ops(repeat,s))
  const values=b?liveValues(s,c,repeat?steps.slice(1):steps,enemy,echo,invoice,slot):[]
  if(repeat)values.unshift(null)
  const brief=buildEffects[c.id]?.brief
  const colored=(v,base=0)=>({text:String(v),change:Math.sign(v-base)})
  const dual=(a,first,b,second)=>[a,first,b,second].map(v=>typeof v==='string'?{text:v,change:0}:v)
  const squad=()=>(b.pack||[]).reduce((sum,d)=>sum+huntPower(b,d),0)
  const timerBolt=()=>1+count(b.status,'delayedBolt'),timerBlock=()=>5*count(b.status,'delayedGuard')
  let tideBlock=false,copyBonus=0,miniValue=null,lashDamage=0,gemBlock,firstCoins=0
  function special(k,n){
    const p=b.status
    switch(k){
      case 'adaptVenom':return 'Цели '+n+' Яда'
      case 'adaptShield':return c.handBuff?'Даёт Божественный щит':'Без Усиления щита нет'
      case 'reefPierce':return !c.handBuff?'Без Усиления Блок остаётся':enemy?'Убирает '+Math.min(enemy.block||0,n)+' Блока цели':text(k,n)
      case 'fishCopy':
        copyBonus=murloc.copyBonus(b,c,n)
        if(c.temp)return 'Временная карта не создаёт копий'
        return copyBonus?'Временная копия самой усиленной карты с итоговым бонусом +'+copyBonus+' без скидок':'Нет карты для копии'
      case 'dejaVu':return repeat?'Повторяет карту «'+CARDS[repeat.id].name+'»':'Нет карты для повтора. Возьмите 1 карту'
      case 'traceCard':return b.previous?'Временная копия карты «'+CARDS[b.previous.id].name+'» за 0 на этот ход':'Нет карты для копии. Возьмите 1 карту'
      case 'lastRoot':return text('thorns',n)
      case 'price':return text('price',Math.max(0,Math.min(n,s.hp-1)))
      case 'reserveCell':return p.nextEnergy?
        'Тратит весь Запас и даёт Божественный щит. Возьмите '+cardsToDraw(n+p.nextEnergy):
        'Возьмите '+cardsToDraw(n)+'. Без Запаса щита не будет'
      case 'tapUp':{
        const level=levelOf(b)
        const effect=level<6?'Повышает Уровень Таверны с '+level+' до '+Math.min(6,level+n):'Таверна уже на высшем уровне'
        if(c.id!=='tapUp')return effect
        return effect+'. Дешевеет на 1 каждый ход и за каждый Триплет'+(exhaust?'':'. На 6-м уровне сгорает')
      }
      case 'houseDraft':{
        const level=levelOf(b),tier=level>=4?'легендарных':level>=2?'эпических':'редких'
        return 'Выберите 1 из 3 '+tier+' карт'+(level===6?' ★':'')+'. Она временная и в этот ход стоит 0'
      }
      case 'moduleFusion':{
        const {power,type}=fusionResult(b)
        const pulse=type==='shield'?'Сразу даёт '+power+' Блока':'Сразу наносит '+power+' урона'
        return 'Объединяет первых двух дронов в '+(type==='shield'?'щитовой':'ударный')+' мега-дрон мощностью '+power+' и даёт Божественный щит'+(own(s,'weldMask')?'. '+pulse:'')
      }
    }
  }
  const parts=[]
  function append(text,change=0){
    if(!text)return
    const prev=parts.at(-1)
    if(!change&&prev?.change===0)prev.text+=text
    else parts.push({text,change})
  }
  const line=t=>append((parts.length?'. ':'')+t)
  if(c.triplet)line('Триплет ×2')
  if(echo)line('Эхо ×2')
  if(b?.status.duplicate)line('Удвоение ×2')
  steps.forEach(([k,n],i)=>{
    if(c.id==='moonPact'&&(k==='callWolf'||k==='callFrog'))return
    if(c.id==='goldDen'&&k==='block'&&!b)return line('Сразу +'+n+' Блока')
    if(c.id==='gem'&&k==='str'){
      const base=def.ops[i][c.gold?2:1],fixed=Math.min(base,n)
      line('+');append(String(fixed),Math.sign(fixed-base));append(' Силы до конца боя')
      if(n>fixed){line('+');append(String(n-fixed),1);append(' Силы до конца хода')}
      return
    }
    const amounts=values[i]
    if(!amounts){
      if(k==='delayedBolt'&&steps[i+1]?.[0]==='dueNow')return
      if(b&&k==='chipOff'&&!b.drones?.length)return line('Нет дрона для разборки')
      if(b&&k==='dueNow'){
        line('Молния сразу бьёт всех ');append(String(timerBolt()),Math.sign(timerBolt()-1));append(' '+form(timerBolt(),'раз','раза','раз')+' по 6 урона')
        if(timerBlock()){line('+');append(String(timerBlock()),1);append(' Блока')}
        if(b.status.delayedDraw)line('Возьмите '+cardsToDraw(b.status.delayedDraw))
        return
      }
      if(b&&k==='stampede'){
        line('Атака всей Стаи наносит ');append(String(squad()),Math.sign(squad()));append(' урона')
        append('. В конце хода духи атакуют снова')
        return
      }
      if(b&&k==='lastRoot'&&s.hp*2<=s.maxHp){line('+');append(String(n*2),1);append(' '+form(n*2,'Шип','Шипа','Шипов'));return}
      if(b&&k==='rainCall'){
        const total=count(b.status,'storm')+(steps.find(([op])=>op==='storm')?.[1]||0)
        line('Гроза сразу наносит всем ');append(String(total),Math.sign(count(b.status,'storm')));append(' урона');return
      }
      if(invoice?.k===k){
        if(!invoice.cost)return line(pirateText(k,n,b))
        if(invoice.market)return line('Покупает '+cardsToDraw(invoice.cost)+' Контрабанды'+(k==='goldMarket'?' ★':'')+' за '+coin(invoice.cost)+'. Розыгрыш стоит 0 энергии')
        if(invoice.shield)line('Даёт Божественный щит')
        return
      }
      return line((b&&special(k,n))??pirateText(k,n,b)??packText(k,n,b)??text(k,n))
    }
    miniValue??={text:String(amounts[0]),change:Math.sign(amounts[0]-n)}
    if(k==='doubleWall')line('Копирует '+wallBase(b)+' Блока и добавляет ещё '+n+'. Итого +')
    else if(k==='flare')line(b.status.shield?'Разбивает ваш щит и наносит всем ':'Без щита наносит всем ')
    else if(k==='balmHeal')line('Шипы восстанавливают ')
    else if(c.id==='doubleWall'&&k==='bash')line('Затем наносит ')
    else line(c.id==='goldDen'&&k==='block'?'Сразу +':defenses.has(k)?'+':areaStrike(k)?'Всем ':'')
    const distinct=amounts.some(x=>x!==amounts[0])
    for(let j=0;j<(distinct?amounts.length:1);j++){
      if(j)append(' → ')
      const base=c.id==='gem'||s.hero==='murloc'?def.ops[i]?.[c.gold?2:1]??0:n
      append(String(amounts[j]),Math.sign(amounts[j]-base))
    }
    if(k==='pair'||k==='twinHooks')append(' × 2')
    if(k==='flurry')append(' × 3')
    append(defenses.has(k)?' Блока':k==='balmHeal'?' ХП':' урона')
    if(k==='markedShot')append(enemy?.status.blackMark?(enemy.hp*2<=enemy.maxHp?' (×3 по Метке)':' (×2 по Метке)'):' (×2 по Метке, ×3 при половине ХП или меньше)')
    if(k==='fortune')append('. Скидка на 1 за каждые две карты ★ в колоде и за каждый Триплет в этом бою')
    if(k==='prospect')append(' с учётом других карт ★ в руке и Триплетов в этом бою')
    if(k==='goldRain')append(' с учётом карт ★ и Триплетов')
    if(k==='ironSun')append(' с учётом Перегрева')
    if(k==='conductor'||k==='silentStorm')append(' с учётом уже сыгранных за ход бесплатных карт')
    if(k==='arcWelder'||k==='arcBank')append(' с учётом Запаса и мощности энергодронов')
    if(k==='tillHit')append(' с учётом монет')
    if(k==='discardHit')append(' с учётом карт в сбросе')
    if(k==='flaskWall')append(' с учётом зелий на поясе')
    if(k==='surge')append(' за всю энергию до оплаты карты')
    if(k==='bileShell')append(' с учётом половины всего Яда на врагах')
    if(['sting','venomSpine'].includes(k)&&!enemy)append(' без учёта Яда цели')
    if(k==='feverBurst'&&!enemy)append(' без эффектов цели')
    if(k==='thornLash'){
      const spikes=count(b.status,'thorns'), rust=enemy?.status.corrosion||0
      lashDamage=spikes?spikes+rust:0
      append('. Шипы наносят ещё ');append(String(lashDamage),Math.sign(spikes))
      if(s.hp*2<=s.maxHp){
        if(spikes&&b.status.acidBristle&&enemy&&!enemy.status.evade&&rust<TECH_LIMIT){
          const second=spikes+Math.min(TECH_LIMIT,rust+b.status.acidBristle)
          lashDamage+=second
          append(' → ');append(String(second),1)
        }else{lashDamage*=2;append(' × 2')}
      }
      append(' урона')
    }
    if(k==='vaultRam'){
      const reserve=Math.floor(count(b.status,'reserve')/2)
      append(' и +');append(String(reserve),Math.sign(reserve));append(' Блока. Резерв не тратится')
    }
    if(k==='rubySalvo'){
      const gems=b.hand.filter(v=>v.id==='gem').length
      if(gems){
        gemBlock=salvoBlock(s)
        append('. Разыгрывает все Самоцветы из руки и даёт +');append(String(gemBlock),1);append(' Блока')
      }
      else append('. В руке нет Самоцветов')
    }
    if(k==='scrapJet')append(b.drones?.length?'. Разбирает первого дрона и повышает Перегрев':'. Нет дрона для разборки')
    if(k==='highTable'&&levelOf(b)>=3)append('. Возьмите карту'+(levelOf(b)>=5?' и получите Божественный щит':''))
  })
  if(b){
    const bonus=playBonuses(s,c,cost,b.plays+1)
    const extra=(n,prefix,suffix='')=>{if(n){line(prefix);append(String(n),1);append(suffix)}}
    const bonusDraw=n=>extra(n,'Возьмите ещё ',' '+form(n,'карту','карты','карт'))
    if(s.hero==='murloc'&&!bad(c.id)&&b.hand.includes(c)){
      tideBlock=murloc.preview(s,c,steps,repeatCount(c,echo,b.status.duplicate),line,extra)
    }
    if(invoice?.bounty)line('За Метку +'+coin(invoice.bounty))
    if(invoice?.cost){
      if(!invoice.market)line('Тратит '+coin(invoice.cost))
      if(invoice.shots){
        line('Залп наносит всем ');append(invoice.series?.join(' → ')||String(invoice.damage),Math.sign(invoice.damage-7))
        if(invoice.shots>1&&!invoice.series)append(' × '+invoice.shots)
        append(' урона')
      }
      extra(invoice.block,'+',' Блока')
      extra(invoice.energy,'+',' энергии')
      bonusDraw(invoice.cards)
      if(invoice.refund)extra(1,'Возвращает ',' Дублон')
    }
    if(s.hero==='pirate'&&def.type==='attack'&&!b.attacks){
      firstCoins=1+(b.status.plunder||0)+Number(own(s,'redSash'))
      line('За атаку +');append(coin(firstCoins),1)
    }
    if(s.hero==='pirate'&&def.type==='attack'&&b.attacks===1&&own(s,'pirateHook'))extra(5,'+',' Блока')
    extra(bonus.fang+bonus.venom,'Яд +',target?'':' всем')
    extra(bonus.flute,'Свирель наносит всем ',' урона')
    extra(bonus.leaf,'Лист даёт +',' Блока')
    if(b.ribbonTarget!=null&&b.ribbonTurn!==b.turn&&target&&def.type==='attack'&&enemy&&b.enemies[b.ribbonTarget]!==enemy)extra(4,'Лента даёт +',' Блока')
    const cycle=steps.find(([k])=>k==='circuitRun')?.[1]||0
    const storm=steps.find(([k])=>k==='storm')?.[1]||0
    const prism=s.hero==='chrono'&&b.prismTurn!==b.turn&&own(s,'skyPrism')&&count(b.status,'storm')<TECH_LIMIT&&
      (repeatCount(c,echo,b.status.duplicate)>1||repeat||steps.some(([k])=>k==='traceCard'&&b.previous||k==='copy'&&b.hand.some(d=>d!==c&&!d.temp)))
    if(prism)extra(1,'Гроза +')
    if(s.hero==='chrono'&&b.chain+cycle+1>=3){
      extra(4+count(b.status,'storm')+storm+(prism&&b.chain+cycle<3?1:0),'Цепь наносит всем ',' урона')
      if(b.coilTurn!==b.turn&&own(s,'chainCoil'))extra(3,'+',' Блока')
      if(b.jarTurn!==b.turn&&own(s,'stormJar'))extra(1,'+',' заряд отложенной грозы')
    }
    if(b.drones?.length&&steps.some(([k])=>k==='scrapJet'||k==='hotLaunch'||k==='chipOff')){
      if(own(s,'slagTongs')){extra(1,'Клещи дают +',' Перегрева');extra(3,'+',' Блока')}
      if(b.mouldTurn!==b.turn&&own(s,'ingotMould'))extra(2,'Микроботы +')
    }
    if(own(s,'copperStill')&&steps.some(([k])=>k==='retort'||k==='elixirKit')){
      extra(4,'+',' Блока');bonusDraw(1)
    }
    if(own(s,'etchedSpoon')&&steps.some(([k])=>k==='retort'||k==='elixirKit'))extra(2,'Коррозия +',' всем')
    if(own(s,'brassLadle')&&levelOf(b)<6){
      const rise=steps.find(([k])=>k==='tapUp')?.[1]||0
      extra(Math.min(6-levelOf(b),rise*repeatCount(c,echo,b.status.duplicate)),'Воодушевление +')
    }
    if(own(s,'towerKey')&&steps.some(([k])=>k==='tapUp')&&levelOf(b)<6&&b.towerTurn!==b.turn)extra(5,'+',' Блока')
    if(b.status.shield&&steps.some(([k])=>k==='flare')&&own(s,'haloChime'))extra(4,'+',' Блока')
    extra(bonus.acid,'Яд +',' всем')
    extra(bonus.buckle+bonus.metronome,'+',' Блока')
    extra(bonus.trinity+(bonus.hallmark?1:0),'+',' энергии')
    bonusDraw(bonus.hallmark)
    extra(bonus.magpie,'Сила +')
    extra(bonus.lightning,'Разряд наносит всем ',' урона')
    if(exhaust){
      extra(count(b.status,'ashWard')+(own(s,'incinerator')?4:0),'+',' Блока')
      extra(count(b.status,'flux')+(!b.ignited&&own(s,'match')?1:0),'+',' энергии')
      extra(own(s,'incinerator')?5:0,'Пламя наносит всем ',' урона')
      if(b.tinderTurn!==b.turn&&own(s,'ashTinder'))extra(2,'На следующий ход +',' карты')
    }
  }
  if(!c.gold&&['scam','debt'].includes(c.id))line('Если оставить в руке до конца хода, вы потеряете '+(c.id==='scam'?3:2)+' ХП')
  if(c.id==='crownBurden')line('Из колоды не удалить')
  if(!c.gold&&c.id==='frostbite')line('При доборе накладывает на вас Слабость на 1 ход')
  if(retained(c.id))line(ageText(c.id)+(b?' ('+(c.age||0)+'/3)':''))
  if(exhaust)line('Сжигание')
  append('.')
  const desc=parts.map(p=>p.text).join('')
  let briefParts
  if(brief&&b){
    const [start,end]=brief.split('#')
    const n=steps.find(([k])=>k===c.id)?.[1]??steps[0][1]
    briefParts=[{text:start,change:0}]
    if(end!=null){
      const defaultValue=c.id==='lastRoot'&&s.hp*2<=s.maxHp?n*2:n
      briefParts.push((c.id!=='lastRoot'&&miniValue)||{text:String(defaultValue),change:Math.sign(defaultValue-n)},{text:end,change:0})
    }
    if(c.id==='moduleFusion'&&own(s,'weldMask')){
      const {type,power}=fusionResult(b)
      briefParts=dual('Слияние ',colored(power),type==='shield'?' Блока и щит':' урона и щит','')
    }
    if(c.id==='highTable'&&levelOf(b)>=3)briefParts=dual('+',miniValue,' Блока и карта',levelOf(b)>=5?' и щит':'')
    if(c.id==='goldDen')briefParts=dual('Блок ',colored(values[1][0],steps[1][1]),'. Перерождение +'+n+' Блока. За духа ★ атака +',colored(n,n))
    if(c.id==='twinSpirit')briefParts.push({text:' '+steps[1][1],change:0})
    if(c.id==='stampede')briefParts=dual('Вся Стая бьёт на ',colored(squad()),'','')
    if(c.id==='doubleWall')briefParts=dual('Блок +',miniValue,'. Удар на ',colored(values[1][0],steps[1][1]))
    if(c.id==='vaultRam')briefParts=dual('Удар ',miniValue,' и Блок ',colored(Math.floor(count(b.status,'reserve')/2)))
    if(c.id==='thornLash')briefParts=dual('Удар ',miniValue,'. Укол ',colored(lashDamage)).concat({text:'. '+text('thorns',steps[1][1]),change:0})
    if(c.id==='bileShell')briefParts=dual('+',miniValue,' Блока. Всем ',steps[1][1]+' Яда')
    if(c.id==='feverBurst')briefParts=dual('Удар ',miniValue,' с учётом недугов. Добор ',String(steps[1][1]))
    if(c.id==='scrapJet')briefParts=dual('Удар ',miniValue,b.drones?.length?'. Разборка. Блок ':'. Блок ',colored(values[1][0],steps[1][1]))
    if(c.id==='kilnDrone')briefParts=[{text:'Перегрев +'+n+'. Ударный дрон. Блок ',change:0},colored(values[2][0],steps[2][1])]
    if(c.id==='redTurbine')briefParts=[{text:'Перегрев +'+steps[1][1]+'. Разборка +'+n+' и Вылет',change:0}]
    if(c.id==='lastRoot')briefParts=dual('Шипы ',colored(n*(s.hp*2<=s.maxHp?2:1),n),' и Блок ',miniValue)
    if(c.id==='dueNow'){
      briefParts=dual('Всем ',colored(timerBolt()*6,6),' и Блок ',colored(timerBlock()))
      if(b.status.delayedDraw)briefParts.push({text:'. +'+b.status.delayedDraw+' '+form(b.status.delayedDraw,'карта','карты','карт'),change:0})
    }
    if(c.id==='arcBank')briefParts=dual('+',miniValue,' Блока и ',c.gold?'2 энергодрона':'энергодрон')
    if(c.id==='reserveCell'){
      const stock=count(b.status,'nextEnergy'),total=n+stock
      briefParts=dual('+',colored(total,n),' '+form(total,'карта','карты','карт'),stock?' и щит за Запас':' без щита')
    }
    if(c.id==='supercell')briefParts=dual('Всем ',miniValue,' и Гроза на ',colored(count(b.status,'storm')))
    if(c.id==='rubySalvo')briefParts=dual('Удар ',miniValue,gemBlock==null?'. Нет Самоцветов':'. Играет все Самоцветы. Блок ',gemBlock==null?'':colored(gemBlock))
    if(c.id==='rainCall')briefParts=[{text:'Гроза бьёт всех на ',change:0},{text:String(steps[0][1]+count(b.status,'storm')),change:b.status.storm?1:0}]
    if(c.id==='dejaVu')briefParts=repeat?[{text:'Повтор «'+CARDS[repeat.id].name+'»',change:0}]:[{text:'Нет повтора. +1 карта',change:0}]
  }
  const addedBlock=b&&c.handBuff&&steps.length>def.ops.length&&steps.at(-1)[0]==='block'
  if(b&&prompts[c.id])briefParts=patternBrief(c.id,steps,values,s)
  else if(b&&def.hero==='murloc')briefParts=murlocBrief(c,def,steps,values,copyBonus)
  else if(b&&def.hero==='dragon')briefParts=dragonBrief(c,b,steps,values)
  else if(b&&def.hero==='pirate')briefParts=pirateBrief(c,b,steps,values,invoice)
  else if(b&&!brief&&(desc.length>30||c.triplet||c.id==='gem'))briefParts=handBrief(c,b,addedBlock?steps.slice(0,-1):steps,values)
  if(tideBlock&&briefParts)briefParts.push({text:'. +4 Блока',change:1})
  if(addedBlock&&briefParts)briefParts.push({text:'. Блок ',change:0},colored(values.at(-1)[0]))
  // На миниатюре Сжигание уже отмечено огоньком. Полное описание оставляем для осмотра.
  if(b&&exhaust&&!briefParts)briefParts=parts.map(p=>({...p,text:p.text.replace(/ Сжигание\.$/,'')}))
  if(briefParts&&def.type==='attack'&&(firstCoins||def.hero==='pirate')){
    const earned=firstCoins+(steps.find(([k])=>k==='doubloons')?.[1]||0)
    if(earned)briefParts.push({text:'. +'+coin(earned),change:0})
  }
  if(briefParts&&invoice?.cost&&invoice.block)briefParts.push({text:'. Блок '+invoice.block,change:0})
  return {...def,briefParts,exhaust:!!exhaust,gold:!!c.gold,triplet:!!c.triplet,cost,baseCost:costOf(c),target,spirit:needsSpirit(def),desc,description:desc,parts}
}
export function canPlay(s,index){
  const b=s.battle,c=b?.hand[index]
  if(['signetMark','fuelBolt'].includes(c?.id)&&!cardOptions(s,index).items.length)return false
  return s.phase==='battle'&&!!c&&(!needsSpirit(CARDS[c.id])||!!b.pack?.length)&&b.plays<MAX_PLAYS&&b.energy>=costOf(c,b,s)
}

let effects=[]
// Метки и значения шкал живут только в журнале текущего действия.
// Экран воспроизводит удар в нужный момент, даже когда бой уже завершён в сохранении.
function fx(type,target='hero',value=0,id=''){
  const event={type,target,value,id}
  effects.push(event)
  return event
}
// Сохраняем полную волну эффектов даже при длинном поясе реликвий.
function log(s,msg){s.log.push(msg);if(s.log.length>48)s.log.shift()}
function trigger(s,id){
  if(!own(s,id))return false
  fx('relic','hero',1,id)
  const relic=RELICS[id]
  // У Кости своё сообщение с фактически восстановленными ХП.
  if(id!=='bone')log(s,'Реликвия · '+relic.name)
  return true
}
function heal(s,n){
  const amount=Math.max(0,Math.min(s.maxHp-s.hp,n))
  s.hp+=amount
  if(amount)fx('heal','hero',amount).hp=s.hp
}
function earn(s,n){s.gold+=n;s.stats.goldEarned+=n;fx('gold','hero',n)}
function add(st,key,n){
  if(n<=0)return
  const current=count(st,key)
  if(key==='enrich')st[key]=Math.min(ENRICH_LIMIT,current+n)
  else if(key==='str'||key==='dex')st[key]=current+statGain(st,key,n)
  else st[key]=Math.min(key==='poison'?POISON_LIMIT:TECH_LIMIT,current+n)
}
function dec(st,key,n=1){
  if(st[key]>n)st[key]-=n
  else delete st[key]
}
function debuff(st,key,n){
  if(st.evade)dec(st,'evade')
  else add(st,key,n)
}
function getRelic(s,id,loot){
  if(!id||obtained(s,id))return
  rememberRelic(s,id)
  s.relics.push(id)
  loot?.push({type:'relic',id,change:'added'})
  if(id==='potionBag'){
    trigger(s,id)
    if(s.potions.length<potionSlots(s)){
      const potion=pick(potionPool(s),rng(s,'potionBag'))
      s.potions.push(potion)
      loot?.push({type:'potion',id:potion,change:'added'})
      log(s,'В сумке найдено зелье «'+POTIONS[potion].name+'»')
      return potion
    }
  }
  if(id==='ruby'){trigger(s,id);s.maxHp+=10;heal(s,10)}
  if(id==='anvil'){trigger(s,id);upgrade(s,2,rng(s,'anvil'),loot)}
}
// Фиксируем каждую копию в момент изменения. Наковальня проходит тот же путь, что и кузница.
function cardChange(c,change){
  return {type:'card',id:c.id,gold:!!c.gold,...(c.triplet?{triplet:true}:{}),change}
}
function upgrade(s,n,r,loot){
  const cards=shuffle(s.deck.filter(c=>!c.gold),r).slice(0,n)
  for(const c of cards){
    c.gold=true
    loot?.push(cardChange(c,'upgraded'))
  }
  return cards.map(c=>CARDS[c.id].name)
}
function block(s,n,fromCard=false,source){
  if(fromCard){
    n=cardBlock(s,n,source)
    if(!s.battle.bastioned&&trigger(s,'keep'))s.battle.bastioned=true
  }else n=blockGain(s.battle,n)
  if(n){s.battle.block+=n;fx('block','hero',n).block=s.battle.block}
}
function damage(base,from,to){
  return Math.max(0,Math.floor((base+count(from,'str'))*(from.weak ? 0.75:1)*(to.vuln?1.5:1)))
}
const murloc=murlocRules({CARDS,fx,add,block,draw,trigger,aoe,alive,poison,debuff,give})
const dragon=dragonRules({fx,add,block,draw,trigger,hit,aoe,alive})
const archon=archonRules({fx,dec,add,log,intentEffect})
const pirate=pirateRules({fx,add,dec,block,draw,give,trigger,aoe,log,shuffle,cycleRand})
const pack=packRules({fx,add,block,draw,trigger,hit,aoe,targetIndices})
const fifth=fifthRules({add,dec,trigger,draw,block,fx,aoe,give,hit,log,bad,markCard,burn,melt,alive,pack,pirate})
// Для прогноза сохраняем причину прямой потери ХП. Удары проходят обычную защиту.
function hurt(s,n,direct=''){
  const b=s.battle
  if(s.hp<=0||n<=0)return
  if(!direct){
    if(pp(s).shield){breakShield(s);return}
    if(b.pack?.length)n=pack.intercept(s,n)
    const absorbed=Math.min(b.block,n)
    b.block-=absorbed
    if(b.copiedBlock)b.copiedBlock=Math.max(0,b.copiedBlock-absorbed)
    n-=absorbed
    if(absorbed)fx('block','hero',-absorbed).block=b.block
  }
  // Щит, перехват и Блок разыгрываются как обычно. Кость страхует именно ХП.
  if(!n||b?.boneWard)return
  if(b)b.tookDamage=true
  const before=s.hp
  s.hp=Math.max(0,s.hp-n)
  const impact=fx('damage','hero',n)
  impact.hp=s.hp
  if(direct){impact.direct=direct;impact.lost=before-s.hp}
  if(b&&trigger(s,'porcupine'))add(b.status,'thorns',2)
  if(!s.hp&&trigger(s,'bone')){
    removeRelic(s,'bone')
    const restored=Math.ceil(s.maxHp*.3)
    s.hp=restored
    if(b)b.boneWard=true
    log(s,'Заговорённая кость спасла от гибели! +'+restored+' ХП')
    fx('revive','hero',restored,'bone').hp=restored
    return true
  }
}
function bossChange(s,e){
  const b=s.battle
  e.phase=2
  e.step=0
  if(risen(s,4))add(e.status,'str',1)
  if(e.id==='keeperVoid'){
    b.discard.push(...[1,2].map(()=>({...fresh('blank'),uid:b.nextUid++})))
    add(e.status,'shield',1)
  }else if(e.id==='baron'){
    e.block+=supportValue(e,20)
    add(e.status,'ritual',2)
  }else if(e.id==='archon'){
    add(e.status,'shield',1)
    add(e.status,'ritual',2)
    e.layers=0
    if(e.facet==='prisms')archon.summon(s)
  }else if(e.id==='lich'){
    b.draw.push(...[1,2].map(()=>({...fresh('frostbite'),uid:b.nextUid++})))
    add(e.status,'shield',supportValue(e,2))
    add(e.status,'ritual',3)
  }
  const def=ENEMIES[e.id]
  if(e.id==='dealer'){
    const scam={...fresh('scam'),uid:b.nextUid++}
    b.draw=shuffle([...b.draw,...b.discard,scam],cycleRand(s))
    b.discard=[]
    fx('curse',b.enemies.indexOf(e),1,'scam').pile='draw'
    log(s,'Крупье замешал сброс и «Скам» в колоду')
  }
  if(def.phaseTraits)Object.assign(e.status,def.phaseTraits)
  if(e.id==='queenBee')add(e.status,'shield',1)
  if(e.id==='winterStag')add(e.status,'ritual',2)
  if(e.id==='conductor')e.status.magnetism=chargeLimit(def,e)
  if(e.id==='oracle'){
    b.draw.push({...fresh('frostbite'),uid:b.nextUid++})
    fx('curse',b.enemies.indexOf(e),1,'frostbite').pile='draw'
  }
  updateClock(e,def)
  log(s,def.name+' · фаза II')
  const i=b.enemies.indexOf(e)
  fx('phase',i,2,e.id).block=e.block
  if(e.id==='keeperVoid')fx('curse',i,2,'blank').pile='discard'
  if(e.id==='lich')fx('curse',i,2,'frostbite').pile='draw'
}
function hit(s,e,n,kind='damage'){
  if(!e||!e.hp||n<=0)return
  if(kind==='salvo'){
    if(e.status.blackMark)fifth.bounty(s)
    kind='damage'
  }
  if(kind==='thorns')n+=count(e.status,'corrosion')
  const i=s.battle.enemies.indexOf(e)
  if(e.id==='archon'&&kind==='lightning'&&e.block){
    fx('block',i,-e.block).block=0
    e.block=0
  }
  if(kind!=='poison'&&kind!=='thorns'){
    if(e.status.shield){dec(e.status,'shield');fx('shield',i);return}
    const used=Math.min(n,e.block)
    e.block-=used;n-=used
    if(used)fx('block',i,-used).block=e.block
  }
  if(!n)return
  e.hp=Math.max(ENEMIES[e.id].second&&e.phase===1?1:0,e.hp-n)
  const revived=!e.hp&&e.status.revive
  if(revived){
    delete e.status.revive
    e.hp=Math.ceil(e.maxHp*.2)
    log(s,'Второй тост · страж вернулся в бой')
  }
  const impact=fx(kind==='thorns'?'damage':kind,i,n)
  impact.hp=e.hp
  if(kind==='thorns'){
    impact.thorns=true
    if(pp(s).acidBristle)fifth.corrode(s,e,pp(s).acidBristle)
  }
  if(revived){impact.hp=0;fx('heal',i,e.hp).hp=e.hp}
  if(!e.hp){
    s.stats.kills++
    if(ENEMIES[e.id].steal){
      const stolen=count(e.status,'stolen'),bonus=ENEMIES[e.id].bonus
      delete e.status.stolen
      s.gold+=stolen
      earn(s,bonus)
      if(stolen)fx('gold','hero',stolen)
      s.battle.recovered=stolen+bonus
      log(s,'Возвращено '+stolen+' монет. Премия +'+bonus)
    }
    fx('death',i,0,e.id)
    if(e.id==='archon'||e.id==='prism')archon.death(s,e)
    const spill=pp(s).carrier
    if(spill&&e.status.poison)for(const other of alive(s))poison(s,other,e.status.poison+spill)
  }else if(ENEMIES[e.id].second&&e.phase===1&&e.hp*2<=e.maxHp)bossChange(s,e)
}
// При смене фазы новая Призма не попадает под уже начавшийся удар.
function aoe(s,n,kind='damage'){s.battle.enemies.forEach(e=>hit(s,e,n,kind))}
function alive(s){return s.battle.enemies.filter(e=>e.hp>0)}
function poison(s,e,n){
  if(e?.hp&&n){
    const was=count(e.status,'poison')
    debuff(e.status,'poison',Math.min(n,POISON_LIMIT-was))
    const amount=count(e.status,'poison')-was
    if(amount>0)fx('poison',s.battle.enemies.indexOf(e),amount)
  }
}
function cycleRand(s){return rng(s,'cycle'+(s.battle.random++))}
function draw(s,n){
  const b=s.battle
  let i=0
  for(;i<n&&b.hand.length<MAX_HAND;i++){
    if(!b.draw.length){
      if(!b.discard.length)break
      b.draw=shuffle(b.discard,cycleRand(s));b.discard=[]
      if(b.wheelTurn!==b.turn&&trigger(s,'spareWheel')){
        b.wheelTurn=b.turn
        gainEnergy(b)
      }
    }
    const c=b.draw.pop()
    // Кубок реагирует на добор, даже если Сито сразу сожжёт находку.
    if(CARDS[c.id].type==='curse'&&!b.gobletDraw&&trigger(s,'goblet')){
      b.gobletDraw=true
      n++
      add(b.status,'nextFree',1)
    }
    if(bad(c.id)&&!b.sifted&&trigger(s,'sieve')){
      b.sifted=true
      burn(s,c)
      n+=2
      continue
    }
    if(c.id==='frostbite'&&!c.gold)debuff(b.status,'weak',1)
    b.hand.push(c)
  }
  if(i)fx('draw','hero',i)
}
function give(s,c){
  const b=s.battle
  c.uid=b.nextUid++
  if(b.hand.length<MAX_HAND)b.hand.push(c)
  else b.discard.push(c)
  fx('draw','hero',1,c.id)
}

function seq(e){
  const def=ENEMIES[e.id]
  const seq=enemyCycle(e,def)
  return seq[e.step%seq.length]
}
// Вторая часть приёма идёт за основным действием, не сдвигая таймер залпа или побега.
const bossTricks={
  ...biomeTricks,
  cooper:['Дубовый обруч','block',7],ledger:['Скрытый сбор','weak',1],
  loom:['Запасная нить','str',1],crucible:['Едкий пар','poison',2],
  falconer:['Когти сокола','vuln',1],glassQueen:['Ледяное стекло','block',15],
  dealer:['Двойная ставка','block',8],smelter:['Подача угля','str',1],bellringer:['Морозный гул','weak',1],
  keeperVoid:['Просроченный заказ','weak',1],queenBee:['Янтарные соты','block',7],
  corsair:['Дымовая завеса','vuln',1],baron:['Запасная обшивка','block',12],
  conductor:['Скачок напряжения','str',1],midnight:['Сонный бой часов','weak',1],
  lich:['Холод могилы','weak',1],oracle:['Печать Инея','block',16],
  winterStag:['Дикий рёв','vuln',1],archon:['Сбой вероятности','poison',2]
}
// Журнал и Словарь читают полную подпись. Плашка берёт основной приём
// и его эффекты раздельно, без разбора текста и повторного расчёта чисел.
function intentEffect(plan,effect,value,label){
  plan.primaryLabel??=plan.label
  plan.extras??=[]
  plan.extras.push({effect,value,label})
  plan.label+=' · '+label
}
function extraIntent(s,e,plan){
  if(plan.type==='dead'||plan.type==='escape')return plan
  const def=ENEMIES[e.id]
  let trick
  if(def.type==='fight'&&risen(s,7)&&e.step%2===1){
    trick=e.step%4===1?['Глухая защита','block',1+s.act]:['Изнурение','weak',1]
  }
  if(def.type==='boss'&&risen(s,4)&&e.step%enemyCycle(e,def).length===0)trick=bossTricks[e.id]
  if(!trick)return plan
  const [name,status,base]=trick
  const raw=e.phase===2?Math.ceil(base*1.5):base
  const value=def.type==='boss'&&status==='block'?supportValue(e,raw):raw
  const againstHero=['weak','vuln','poison'].includes(status)
  const title=status==='block'?'Блок':STATUS[status].name
  plan.rider={name,status,value,againstHero}
  intentEffect(plan,status,value,title+' '+value)
  plan.desc+=' Затем враг применит «'+name+'» и '+(againstHero?'наложит на вас':'получит')+' '+(status==='str'?'Силу':title)+' ('+value+').'
  return plan
}
export function intent(s,e,afterPoison=false){
  if(typeof e==='number')e=s.battle.enemies[e]
  const poisoned=e.hp-poisonTick(e.status)
  if(!afterPoison&&poisoned*2<=e.maxHp&&e.phase===1&&ENEMIES[e.id].second){
    const status={...e.status,...ENEMIES[e.id].phaseTraits}
    if(['baron','lich','archon','winterStag'].includes(e.id))add(status,'ritual',e.id==='lich'?3:2)
    if(e.id==='archon')add(status,'shield',1)
    if(risen(s,4))add(status,'str',1)
    e={...e,phase:2,step:0,status}
  }
  const plan=baseIntent(s,e)
  if(e.id==='archon'&&e.hp)archon.describe(s.battle,e,plan)
  if(plan.steal)intentEffect(plan,'gold',plan.steal,'Кража '+plan.steal+' '+form(plan.steal,'монеты','монет','монет'))
  if(e.id==='bellringer'&&e.phase===2&&ringing(s.battle)&&e.hp&&!e.status.shield){
    plan.bellShield=1
    intentEffect(plan,'shield',plan.bellShield,STATUS.shield.name+' '+plan.bellShield)
    plan.desc+=' После действия Звонарь получит Божественный щит. Сыграйте в этом ходу и Атаку, и Навык, чтобы помешать ему.'
  }
  return risen(s,4)?extraIntent(s,e,plan):plan
}
// В ранее начатых боях поля support нет, численные эффекты остаются прежними.
const supportValue=(e,n)=>e.support?Math.max(1,Math.round(n*e.support)):n
function baseIntent(s,e){
  const code=seq(e), key=code[0], arg=code.slice(1)
  const [baseValue,hits=1]=arg.split('x').map(Number)
  const v='bhpugdsr'.includes(key)?supportValue(e,baseValue):baseValue
  const value=key==='c'?1:v
  const p={type:'buff',damage:0,hits:0,block:0,value,desc:'',label:'',status:null}
  const st=e.status
  if(!e.hp)return {...p,label:'Побеждён',type:'dead'}
  if(key==='x')return {...p,type:'escape',value:0,label:'Побег',desc:'Уйдёт с добычей ('+count(st,'stolen')+' монет). Узел будет пройден без награды.'}
  if(key==='d')return {...p,type:'buff',status:'shield',label:'Щит +'+v,desc:'Получит Божественный щит ('+v+'). Он целиком поглотит следующий удар.'}
  if(key==='k')return {...p,type:'aid',ally:0,gift:'block',label:'Блок +'+v,desc:'Призма даст Архонту '+v+' Блока.'}
  if(key==='h'||key==='u'||key==='g'){
    const all=s.battle.enemies
    const ally=all.find(q=>q!==e&&q.hp>0)
    const recipient=ally||e
    const name=ally?ENEMIES[ally.id].name:'сам противник'
    if(key==='g')return {...p,type:'aid',ally:all.indexOf(recipient),value:v,gift:'shield',
      label:'Щит +'+v,desc:'Цель — '+name+'. Получит Божественный щит ('+v+').'}
    const amount=key==='u'?v:Math.min(v,recipient.maxHp-recipient.hp)
    return {...p,type:'aid',ally:all.indexOf(recipient),value:amount,gift:key==='u'?'str':'heal',
      label:(key==='u'?'Сила +':'Лечение +')+amount,desc:'Цель — '+name+'. '+(key==='u'?'В конце раунда получит '+v+' Силы.':'Восстановит до '+v+' здоровья.')}
  }
  if(key==='a'||key==='t'||key==='q'){
    const def=ENEMIES[e.id]
    // Раскалываем первый обычный одиночный удар цикла. Каждая часть отдельно
    // проверяет Силу, щит и Шипы, как и при штатном многоударном намерении.
    const twin=risen(s,2)&&s.act===1&&def.type==='fight'&&key==='a'&&hits===1&&
      e.step%def.seq.length===def.seq.findIndex(a=>/^a\d+$/.test(a))
    const base=twin?Math.max(1,Math.round(v*e.scale/2)):Math.round(v*e.scale)
    const atStart={...st,str:count(st,'str')+count(st,'ritual')}
    const swings=twin?2:hits
    // Общий предел движения применяется к серии, а не к каждому удару отдельно.
    // В старых сохранённых боях без attackLimit намерение остаётся прежним.
    const mod=tactic(s,e,key)
    const raw=damage(mod?Math.max(0,base+mod[0]):base,atStart,pp(s))
    // Оставляем место для бонуса врага даже при предельной силе серии.
    const threat=st.diveHunt||st.leadAttack||st.leadSkill||st.reserveTax||2*(st.shardStorm||0)
    const margin=threat&&mod?Math.min(3,Math.max(0,threat-mod[0])):0
    const limited=e.attackLimit&&!(s.mode==='endless'&&s.act>3&&s.battle.turn>1)?Math.min(raw,Math.max(1,Math.floor(e.attackLimit/swings)-margin)):raw
    // Условие Часов ослабляет даже залп, который уже достиг предела урона.
    const adjusted=e.facet==='clock'&&key==='q'&&s.battle.spent>=3?Math.floor(limited*.55):limited
    const n=st.blackMark?Math.max(0,adjusted-2):adjusted
    const text=swings>1?n+' × '+swings:String(n)
    const steal=key==='t'?Math.min(s.gold,ENEMIES[e.id].steal):0
    const label=key==='q'?'Залп '+text:text
    const detail=steal?' Если удар отнимет ХП, враг украдёт '+steal+' '+form(steal,'монету','монеты','монет')+'.':''
    const attack=swings===1?'Удар на '+n:'Серия '+text+' — всего '+n*swings
    return {...p,type:'attack',damage:n,hits:swings,steal,label,desc:attack+' урона до Блока. Усиления и ослабления учтены.'+detail+(mod?' '+mod[1]:'')}
  }
  if(key==='b'){
    const block=v+(s.battle.attacks===0?count(st,'bark'):0)
    return {...p,type:'block',block,label:'Блок '+block,desc:'Получит '+block+' блока до своего следующего хода.'}
  }
  if(key==='c')return {...p,type:'curse',card:arg,label:CARDS[arg].name,desc:'Добавит в сброс «'+CARDS[arg].name+'». '+cardInfo(arg).desc}
  const status={p:'poison',w:'weak',v:'vuln',r:'ritual',s:'str'}[key]
  const neg='pwv'.includes(key)
  return {...p,type:neg?'debuff':'buff',status,label:STATUS[status].name+' '+v,desc:(neg?'Наложит на героя':'Получит')+' «'+STATUS[status].name+'» ('+v+'). '+STATUS[status].desc}
}
function breakShield(s){
  const b=s.battle,p=b.status
  dec(p,'shield')
  b.broken=(b.broken||0)+1
  fx('shield')
  if(p.ricochetHalo)for(let i=0;i<Math.min(b.broken,3);i++)aoe(s,p.ricochetHalo,'lightning')
  if(p.backflash)aoe(s,p.backflash,'lightning')
  if(trigger(s,'glassBell'))aoe(s,8,'lightning')
  if(trigger(s,'haloChime'))block(s,4)
  if(!p.resonance)return
  if(b.responding){
    add(p,'delayedDraw',p.resonance)
    add(p,'nextEnergy',1)
  }else{
    draw(s,p.resonance)
    gainEnergy(b)
  }
}
function burn(s,c){
  const b=s.battle,p=b.status
  b.exhaust.push(c)
  fx('exhaust','hero',1,c.id)
  if(p.ashWard)block(s,p.ashWard)
  if(trigger(s,'ashVial'))add(p,'delayedGuard',1)
  if(b.tinderTurn!==b.turn&&trigger(s,'ashTinder')){
    b.tinderTurn=b.turn
    add(p,'delayedDraw',2)
  }
  if(p.flux)gainEnergy(b,p.flux)
  if(!b.ignited&&trigger(s,'match')){b.ignited=true;gainEnergy(b)}
  if(trigger(s,'incinerator')){block(s,4);aoe(s,5)}
  if(p.wisp&&!c.fromWisp){
    const choices=pool(s,'rare').filter(v=>v.type==='skill')
    for(let i=0;i<p.wisp;i++)give(s,{...fresh(pick(choices,cycleRand(s)).id),temp:true,fromWisp:true})
  }
}
function purgeHand(s,limit){
  const b=s.battle
  for(const card of b.hand.filter(c=>bad(c.id)).slice(0,limit)){
    b.hand.splice(b.hand.indexOf(card),1)
    burn(s,card)
  }
}
const rank={common:0,rare:1,epic:2,legendary:3}
function salvage(s,n){
  const b=s.battle
  const value=c=>rank[CARDS[c.id].rarity]*20+(c.gold?5:0)+costOf(c)
  const best=b.discard.filter(c=>!bad(c.id)).sort((a,b)=>value(b)-value(a))
  for(const c of best.slice(0,Math.min(n,MAX_HAND-b.hand.length))){
    b.discard.splice(b.discard.indexOf(c),1)
    c.freeTurn=b.turn
    b.hand.push(c)
    fx('draw','hero',1,c.id)
  }
}
// Первый аппарат уходит с орбиты, когда на ней нет места. Ячейки энергии
// одноразовые. Их срабатывание всегда относится к следующему ходу, кроме Контакта.
function pulseDrone(s,d,instant=false){
  fx('drone','hero',0,d.type)
  const b=s.battle,p=b.status
  if(d.type==='attack'){
    const target=alive(s).sort((a,b)=>a.hp-b.hp)[0]
    if(target)hit(s,target,d.power)
  }else if(d.type==='shield')block(s,d.power)
  else{
    if(instant)gainEnergy(b,d.power)
    else add(p,'nextEnergy',d.power)
    if(p.capacitor)block(s,p.capacitor)
    if(b.flywheelTurn!==b.turn&&trigger(s,'flywheel')){
      b.flywheelTurn=b.turn
      add(p,'nextEnergy',1)
    }
    if(trigger(s,'generator'))block(s,4)
  }
}
function launch(s,type,n=1){
  if(n>0)fx('drone','hero',0,type)
  const fleet=s.battle.drones??=[]
  for(let i=0;i<n;i++){
    if(fleet.length===5){pulseDrone(s,fleet.shift());fifth.wave(s)}
    fleet.push({type,power:type==='energy'?1:Math.min(TECH_LIMIT,(type==='shield'?[3,3,4,5]:[3,4,4,5])[Math.min(4,s.act)-1]+count(pp(s),'overheat'))})
  }
}
function sortie(s){
  const b=s.battle
  if(!b.drones?.length)return
  for(const d of b.drones)pulseDrone(s,d)
  b.drones=b.drones.filter(d=>d.type!=='energy')
}
function magnet(s,n){
  const b=s.battle
  for(const d of b.drones||[])d.power=Math.min(droneLimit(d),d.power+n)
  add(b.status,'shield',1)
  fx('magnet','hero',n)
  fx('divine','hero',1)
  if(!b.magnetized&&trigger(s,'horseshoe')){
    b.magnetized=true
    block(s,3);draw(s,1)
  }
}
function initEquipment(s){
  const b=s.battle,p=b.status
  if(s.hero==='murloc')murloc.init(s)
  if(s.hero==='dragon')dragon.init(s)
  if(s.hero==='mech')b.drones=[]
  fifth.init(s,s.hero==='keeper'&&s.deck.some(c=>CARDS[c.id]?.build==='regulars'))
  if(s.hero==='pack')pack.init(s)
  if(s.hero==='pirate')pirate.init(s)
  if(trigger(s,'carbonBrush')){add(p,'overheat',1);add(p,'microbots',1)}
  if(trigger(s,'reactor'))launch(s,'attack')
  if(trigger(s,'satellite'))launch(s,'shield')
  if(trigger(s,'masonry')){block(s,5);add(p,'reserve',7)}
  if(trigger(s,'keep'))add(p,'reserve',16)
  if(trigger(s,'escapement'))add(p,'delayedBolt',2)
  if(trigger(s,'stormFork'))add(p,'storm',1)
  if(trigger(s,'lapidary'))add(p,'enrich',1)
  if(trigger(s,'nettles')){add(p,'thorns',2);add(p,'balm',1)}
  if(trigger(s,'evergreen'))alive(s).forEach(e=>poison(s,e,8))
  if(trigger(s,'scarlet'))add(p,'prism',1)
  if(trigger(s,'porcupine'))add(p,'thorns',6)
  if(trigger(s,'carrierDock')){launch(s,'attack');launch(s,'shield')}
  if(trigger(s,'magnetar'))add(p,'inductor',1)
  if(trigger(s,'sunDebt'))add(p,'weak',2)
  if(trigger(s,'frozenHeart')){add(p,'str',3);add(p,'dex',3);add(p,'vuln',2)}
  if(trigger(s,'snowshoe')){block(s,5);add(p,'reserve',2)}
  if(trigger(s,'glassSpur')){add(p,'str',3);add(p,'vuln',2)}
  if(trigger(s,'opalMask'))add(p,'weak',2)
  if(trigger(s,'siegeRam'))alive(s).forEach(e=>add(e.status,'str',1))
  for(const [id,curse] of [['blankSeal','scam'],['borrowedBell','debt']])if(trigger(s,id)){
    b.discard.push({...fresh(curse),uid:b.nextUid++})
    fx('curse','hero',1,curse).pile='discard'
  }
  if(trigger(s,'brokenClock'))b.skip++
  if(trigger(s,'bloodOath')){add(p,'ritual',2);add(p,'str',1)}
  if(trigger(s,'rainCrown'))add(p,'weak',1)
}
function openEquipment(s){
  const b=s.battle,p=b.status
  const opening=b.turn===1
  if(trigger(s,'sunDebt'))gainEnergy(b)
  if(trigger(s,'scaleWall'))block(s,3)
  if(trigger(s,'siegeRam'))add(p,'thorns',4)
  if(b.turn<=2&&trigger(s,'opalMask')){add(p,'shield',1);fx('divine','hero',1)}
  if(b.turn%2===1&&trigger(s,'borrowedBell'))add(p,'duplicate',1)
  if(own(s,'signalRocket')&&alive(s).some(e=>e.status.blackMark)&&trigger(s,'signalRocket'))pirate.barrels(b,1)
  if(own(s,'acidSpur')&&alive(s).some(e=>e.status.corrosion)&&trigger(s,'acidSpur'))add(p,'thorns',3)
  if(b.turn===2&&trigger(s,'brokenClock'))b.energy--
  if(trigger(s,'ironVeil')){block(s,8);if(opening)b.energy--}
  if(trigger(s,'rainCrown'))aoe(s,8,'lightning')
  if(trigger(s,'spores'))alive(s).forEach(e=>poison(s,e,7))
  if(own(s,'viperFang')&&alive(s).some(e=>e.status.poison)&&trigger(s,'viperFang'))block(s,4)
  if(s.hp*2<=s.maxHp&&trigger(s,'thornHeart'))add(p,'thorns',2)
  if(b.turn%2===0&&trigger(s,'paladin')){add(p,'shield',1);fx('divine','hero',1)}
  if(b.turn%2===1&&trigger(s,'dynamo'))launch(s,'energy')
  if(trigger(s,'generator'))launch(s,'energy')
  if(!opening){
    resolveTimers(s)
    if(p.assembly)launch(s,'attack',p.assembly)
    if(p.turbine)launch(s,'energy',p.turbine)
    if(b.turn===2&&trigger(s,'magnetar'))launch(s,'attack')
    if(p.inductor&&b.turn%2===0)magnet(s,p.inductor)
    if(b.turn%3===0&&trigger(s,'carrierDock'))sortie(s)
    if(trigger(s,'sundial'))salvage(s,1)
  }
  if(b.turn%2===1&&trigger(s,'scarlet'))give(s,fresh('gem',true))
  if(b.turn===2&&trigger(s,'lapidary'))give(s,fresh('gem'))
  let cards=5+count(p,'spring')+(opening&&trigger(s,'boots')?2:0)
  if(trigger(s,'ironLung')){if(b.turn%2===0)cards--;gainEnergy(b)}
  if(trigger(s,'blankSeal'))cards+=2
  if(b.turn<=2&&trigger(s,'redBeacon')){gainEnergy(b,2);cards--}
  if(s.rules?.length){
    if(opening&&rule(s,'wildTicket')){
      const choices=pool(s,'rare').filter(v=>v.hero===s.hero)
      give(s,{...fresh(pick(choices,rng(s,'wildTicket')).id),temp:true,freeTurn:b.turn})
    }
    if(b.turn%2===0){
      if(rule(s,'deadRoll'))give(s,fresh('blank'))
      if(rule(s,'shortHand'))cards--
    }
    if(b.turn%3===0){
      if(rule(s,'encore'))add(p,'duplicate',1)
      if(rule(s,'turnTax'))b.energy=Math.max(0,b.energy-1)
    }
  }
  cards+=count(p,'delayedDraw')
  delete p.delayedDraw
  draw(s,cards)
  if(s.hero==='murloc')murloc.open(s)
  if(opening&&trigger(s,'stamp'))apply(s,'polish',2)
}
function startTurn(s){
  const b=s.battle, p=b.status
  b.turn++
  if(b.pack)pack.turn(s)
  if(p.flagship)pirate.barrels(b,p.flagship)
  b.responding=b.magnetized=b.bastioned=b.ignited=false
  b.zero=0;b.spent=0;b.pulses=0;b.gemsThisTurn=0
  b.plays=b.attacks=b.skills=b.talents=b.golden=0
  delete b.openingType
  if(b.enemies[0]?.facet==='mirror'){delete b.mirrorLast;delete b.mirrorBroken}
  delete b.ribbonTarget
  for(const e of b.enemies)if(e.status.pressDie)delete e.status.pressDie
  b.discount=own(s,'ratchet')
  if(b.turn>1){
    if(p.hold)dec(p,'hold')
    else b.block=Math.min(b.block,Math.max(count(p,'reserve'),b.block&&trigger(s,'moon')?8:0))
    if(b.copiedBlock)b.copiedBlock=Math.min(b.copiedBlock,b.block)
    if(s.hp>1&&trigger(s,'bloodOath'))hurt(s,1,'bloodOath')
    if(p.poison){hurt(s,p.poison,'poison');dec(p,'poison')}
    if(!s.hp)return
    if(p.regen){heal(s,p.regen);dec(p,'regen')}
    if(p.ritual)add(p,'str',p.ritual)
    if(p.storm)aoe(s,p.storm,'lightning')
  }
  if(p.armor)block(s,p.armor)
  if(trigger(s,'buckler'))block(s,3)
  if(b.turn%2===0&&trigger(s,'drum'))aoe(s,7)
  b.energy=Math.min(ENERGY_LIMIT,3+count(p,'nextEnergy'))
  delete p.nextEnergy
  if(b.turn===1&&trigger(s,'hourglass'))gainEnergy(b)
  if(b.turn%3===0&&trigger(s,'quartz'))gainEnergy(b)
  if(b.type!=='fight'&&trigger(s,'compass'))gainEnergy(b)
  if(s.hp*2<s.maxHp&&trigger(s,'sun'))gainEnergy(b)
  openEquipment(s)
  // Снимаем защиту только после Яда и других эффектов начала хода, перед передачей управления.
  delete b.boneWard
  // Отмотка восстанавливает карты с учётом сжигания, не создавая копий талантов.
  b.initial=b.hand.map(c=>c.uid)
  b.initialEnergy=b.energy
}
function startBattle(s,node,empowered){
  const r=rng(s,'foes')
  const easy=node.y<=3
  const modern=s.version>=3
  // Первые 32% по-прежнему дают пару. Следующие 14% после четвёртого
  // этажа отведены тройкам. Выбор состава не сдвигает поток одиночных элит.
  const roll=node.type==='fight'&&!easy&&!node.gladiator?r():1
  const region=biomeFor(s)
  const duo=roll<(node.hazard?.56:.32)
  const squadRoll=rng(s,'squads')()
  const squad=modern&&node.y>=5&&(node.type==='elite'||!duo&&(node.hazard||roll<.46))
    ?biomeBosses[region.id]?biomeSquadAt(region.id,node.type,squadRoll):squadAt(region.homeAct,node.type,squadRoll)
    :null
  const candidates=foes.filter(e=>e.biome===region.id&&e.type===node.type&&!e.formation&&(modern||!e.v3))
  let group
  if(squad)group=squad.slots.map(([id])=>ENEMIES[id])
  else if(node.type==='boss')group=[ENEMIES[node.bossId||bossFor(s)]]
  else if(modern&&duo&&r()<.52){
    const guard=pick(candidates.filter(e=>e.pair),r)
    group=[guard,ENEMIES[guard.pair]]
  }else{
    group=shuffle(candidates.filter(e=>!e.pair&&!e.support&&(!e.solo||!duo&&!node.gladiator&&!easy)&&!(easy&&e.shield)),r).slice(0,duo?2:1)
  }
  const depth=s.mode==='endless'&&s.act>3?endlessRules(s.act):null
  const baseAct=depth?(group[0].id==='archon'?4:3):s.act
  const [hpRate,damageRate]=encounterPace(depth?{hero:s.hero,version:s.version,ascension:s.ascension,act:baseAct}:s)
  const hpFactor=modern?enemyTuning.hp[baseAct-1]*hpRate*(depth?.hp??1):1
  const damageFactor=modern?enemyTuning.damage[baseAct-1]*damageRate*(depth?.damage??1):1
  const regular=node.type==='fight'
  const ranks=Math.max(0,Math.min(4,(s.ascension||0)-6))
  const toughness=modern?(risen(s,regular?7:8)?(s.act===1?1.01:s.act===2?1.03:1+.17*ranks/4):1):(asc(s,1)?1.1:1)*(asc(s,5)?1.14:1)
  const regularPower=risen(s,2)?1.025:s.layout>=6&&risen(s,1)?1.02:1
  const power=modern?(regular?regularPower:node.type==='elite'&&risen(s,3)?1.01:1):(asc(s,2)?1.15:1)*(asc(s,5)?1.1:1)
  // Комнатный лимит до учёта числа замахов. Усиленная элита получает
  // прибавку к урону, но не второй лимит и не лишние Ритуалы.
  const size=group.length
  const groupHealth=size===3?.45:size===2?(regular?.68:.66):1
  const groupDamage=size===3?.47:size===2?(regular?.72:.70):1
  const encore=s.act===3&&s.floor===16
  const limit=(risen(s,8)?[39,70,76,66]:[39,66,73,66])[baseAct-1]
  const enemies=group.map((e,i)=>{
    const scale=biomeScale(e,baseAct)
    const rawHp=hpFactor*scale.hp*e.hp*(risen(s,1)&&s.act===2?1.011:1)*(easy&&s.act===1 ? 0.84:[2,2.4,2.55,1][baseAct-1])*groupHealth*(empowered?1.15:1)*(encore?1.20:1)
    const hp=Math.max(Math.round(rawHp)+(toughness>1?1:0),Math.round(rawHp*toughness))
    return {id:e.id,phase:1,step:squad?squad.slots[i][1]:0,hp,maxHp:hp,block:0,status:{},
      attackLimit:modern?Math.floor(Math.min(limit,s.maxHp-1)/size*(encore?.90:1)):undefined,
      ...(scale.support!==1?{support:scale.support}:{}),
      scale:damageFactor*scale.damage*groupDamage*(e.id==='bouncer' ? 0.85:1)*(easy&&s.act===1 ? 0.6:1)*[2.2,2.65,2.85,1][baseAct-1]*(empowered?1.1:1)*power}
  })
  const b=s.battle={enemies,type:node.type,turn:0,energy:0,block:0,status:{},chain:0,triplets:{},
    hand:[],draw:shuffle(s.deck.map((c,i)=>({...c,uid:i})),rng(s,'deck')),discard:[],exhaust:[],powers:[],random:0,nextUid:s.deck.length,tookDamage:false,skip:0}
  if(squad)b.squad=squad.name
  if(node.hazard)b.hazard=true
  if(modern)for(const [i,e] of enemies.entries()){
    readyEnemy(e,ENEMIES[e.id])
    if(depth){
      e.block+=regular?depth.block:depth.eliteBlock
      if(!regular)add(e.status,'str',depth.str)
    }
    if(node.type==='elite'&&!i&&risen(s,3))add(e.status,'ritual',1)
    if(regular&&risen(s,7)&&s.act>=2)add(e.status,'evade',Math.min(ranks,size===3?(i?1:2):4))
    if(!regular&&risen(s,8)){
      if(!i)add(e.status,'str',1)
      if(s.act>1&&i<2)add(e.status,'evade',size>1?1:2)
    }
  }
  if(s.rules?.length)enterPacts(s)
  if(empowered)b.empowered=true
  if(enemies[0].id==='archon'){
    const boss=enemies[0]
    boss.layers=0
    boss.facet=facetFor(s)
    updateClock(boss,ENEMIES[boss.id])
    if(boss.facet==='prisms')archon.summon(s)
  }
  s.phase='battle'
  s.log=[]
  log(s,(b.squad?b.squad+' · ':'В бой! ')+enemies.map(e=>ENEMIES[e.id].name).join(' · '))
  for(const [id,key,n] of [
    ['goblet','evade',1],['feather','regen',3],['ring','str',1],['needle','dex',1],
    ['thorn','thorns',3],['mirror','echo',1],['idol','evade',2]
  ])if(trigger(s,id))add(b.status,key,n)
  if(trigger(s,'mortar')){enemies.forEach(e=>poison(s,e,2));add(b.status,'thorns',1)}
  if(trigger(s,'torch'))aoe(s,6)
  if(trigger(s,'anchor'))block(s,12)
  if(trigger(s,'salt'))enemies.forEach(e=>add(e.status,'weak',1))
  if(trigger(s,'key'))enemies.forEach(e=>add(e.status,'vuln',2))
  initEquipment(s)
  startTurn(s)
}
function endTurn(s){
  const b=s.battle, p=b.status
  // Снимаем только полученную в этот ход прибавку от Огранки, даже при пропуске хода врагов.
  if(b.gemStrength){dec(p,'str',b.gemStrength);delete b.gemStrength}
  for(const c of b.hand){
    if(!c.gold&&(c.id==='debt'||c.id==='scam'))hurt(s,c.id==='debt'?2:3,c.id)
  }
  if(s.hero==='dragon')dragon.keep(s)
  else if(s.hero==='murloc')murloc.keep(b)
  else {b.discard.push(...b.hand);b.hand=[]}
  if(p.bleed){hurt(s,p.bleed,'bleed');dec(p,'bleed')}
  if(s.mode==='endless'&&b.turn>2)hurt(s,endlessRules(s.act).pressure*(b.turn-2),'pressure')
  if(!s.hp)return
  b.responding=true
  if(b.pack)pack.hunt(s)
  if(s.hero==='pirate'&&b.attacks&&(b.compassTurn===b.turn||b.doubloons>=2)){
    const crew=()=>{pirate.barrels(b,s.act+1);block(s,4*s.act)}
    if(b.compassTurn===b.turn)crew()
    else pirate.spend(s,'fireGuns',1,crew)
  }
  if(b.kegs)pirate.detonate(s)
  sortie(s)
  if(!b.block&&trigger(s,'bell'))block(s,6)
  if(b.energy&&trigger(s,'coal'))aoe(s,b.energy*4)
  if(!b.energy&&trigger(s,'pageTab'))add(p,'delayedDraw',2)
  delete p.nextFree;dec(p,'weak')
  if(b.skip){
    b.skip--
    fx('skip')
    log(s,'Ход врагов пропущен')
  }else{
    // Все удары предшествуют новым отрицательным эффектам в той же волне.
    const queued=[]
    for(const e of alive(s)){
      if(!s.hp)break
      if(!e.hp)continue
      // Статусы могут сменить фазу или убить врага до действия.
      const turn=fx('enemy',b.enemies.indexOf(e),0,e.id)
      const st=e.status
      e.block=0
      if(st.poison){hit(s,e,poisonTick(st),'poison');if(!trigger(s,'evergreen'))dec(st,'poison',risen(s,9)?3:risen(s,7)?2:1)}
      if(!e.hp)continue
      const plan=turn.plan=intent(s,e,true)
      if(st.ritual)add(st,'str',st.ritual)
      e.step++
      updateClock(e,ENEMIES[e.id])
      if(plan.type==='attack'){
        if(st.storedHeat)delete st.storedHeat
        for(let i=0;i<plan.hits&&e.hp&&s.hp;i++){
          fx('swing',turn.target,i+1)
          const beforeHP=s.hp
          hurt(s,plan.damage)
          if(plan.steal&&s.hp<beforeHP){
            const coins=Math.min(s.gold,plan.steal)
            s.gold-=coins;add(st,'stolen',coins);fx('gold','hero',-coins)
            log(s,'Кража · −'+coins+' монет')
          }
          if(b.wave){
            const wave=b.wave
            b.wave=0
            fx('tide','hero',wave,'wave')
            aoe(s,wave)
          }
          if(p.thorns&&e.hp){
            hit(s,e,p.thorns,'thorns')
            if(p.balm&&s.hp)heal(s,p.balm)
          }
        }
      }else if(plan.type==='block'){e.block+=plan.block;fx('block',turn.target,plan.block).block=e.block}
      else if(plan.type==='curse'){
        b.discard.push({...fresh(plan.card),uid:b.nextUid++})
        fx('curse',turn.target,1,plan.card).pile='discard'
      }
      else if(plan.type==='buff'){
        add(st,plan.status,plan.value)
        if(plan.status==='shield')fx('divine',turn.target,plan.value)
      }else if(plan.type==='escape'){
        e.hp=0
        b.escaped=true
        fx('escape',turn.target,count(st,'stolen'),e.id)
      }else if(plan.type==='aid'&&plan.gift==='shield'){
        add(b.enemies[plan.ally].status,'shield',plan.value)
        fx('divine',plan.ally,plan.value)
      }else if(plan.type==='aid'&&plan.gift==='block'){
        const ally=b.enemies[plan.ally]
        ally.block+=plan.value
        fx('block',plan.ally,plan.value).block=ally.block
      }else if(plan.type==='aid'&&plan.gift==='heal'){
        const ally=b.enemies[plan.ally]
        ally.hp+=plan.value
        if(plan.value)fx('heal',plan.ally,plan.value).hp=ally.hp
      }else queued.push(plan)
      const shield=plan.bellShield||plan.mirrorShield
      if(e.hp&&shield){
        add(st,'shield',shield)
        fx('divine',turn.target,shield)
      }
      if(e.hp&&plan.rider){
        const {status,value,againstHero}=plan.rider
        if(againstHero)queued.push(plan.rider)
        else if(status==='block'){e.block+=value;fx('block',turn.target,value).block=e.block}
        else add(st,status,value)
      }
      if(e.hp&&b.attacks===0){
        if(st.rage)add(st,'str',st.rage)
        if(st.bark&&plan.type!=='block'){e.block+=st.bark;fx('block',turn.target,st.bark).block=e.block}
      }
      dec(st,'weak');dec(st,'vuln')
      log(s,ENEMIES[e.id].name+' · '+plan.label)
    }
    dec(p,'vuln')
    for(const q of queued){
      if(q.type==='aid'){
        const ally=b.enemies[q.ally]
        if(ally?.hp)add(ally.status,'str',q.value)
        continue
      }
      if(p.evade)q.evaded=true
      debuff(p,q.status,q.value)
    }
  }
  if(s.hp&&alive(s).length){fx('nextTurn');startTurn(s)}
}
function rewind(s,n){
  const b=s.battle
  const all=[...b.hand,...b.discard,...b.draw]
  b.discard=[...b.hand,...b.discard].filter(c=>!b.initial.includes(c.uid))
  b.hand=b.initial.map(uid=>all.find(c=>c.uid===uid)).filter(Boolean)
  b.draw=b.draw.filter(c=>!b.initial.includes(c.uid))
  b.energy=Math.min(ENERGY_LIMIT,b.initialEnergy+n)
  fx('draw','hero',b.hand.length)
}
// Ресурсы, доступные до розыгрыша. Варианты выбора не двигают боевой генератор.
const mixtures={
 retort:[['str',2],['poisonAll',4],['dex',2]],
 elixirKit:[['block',12],['energy',1],['draw',3]]
}
export function cardOptions(s,index){
  const b=s.battle,c=b?.hand[index]
  if(!c)return null
  let id=c.id
  if(id==='dejaVu')id=b.previous?.id
  if(id==='signetMark'||id==='fuelBolt'){
    const cards=b.hand.filter(v=>v!==c&&(id==='fuelBolt'||!bad(v.id)&&!v.temp))
    return {kind:'hand',id,items:cards}
  }
  const fishing=CARDS[id]?.ops.find(([key])=>key==='fishing')
  if(fishing){
    const r=rng(s,'fishing/'+(b.fishing||0))
    const group=pool(s,'common').filter(v=>['attack','skill'].includes(v.type)&&!v.ops.some(([op])=>op==='fishing'||op==='fishCopy'))
    const options=selectOffers(s,Array.from({length:3},()=>({group,roll:r()})),group)
    return {kind:'house',id,items:options.map(v=>murloc.find(b,c,fishing[c.gold?2:1],v))}
  }
  if(id==='houseDraft'){
    const level=levelOf(b),r=rng(s,'house/'+(b.houseRoll||0))
    const quality=level>=4?'legendary':level>=2?'epic':'rare'
    const options=discoverCards(s,r,quality,'houseDraft')
    return {kind:'house',id,items:options.map(v=>({id:v.id,gold:level===6,temp:true,freeTurn:b.turn}))}
  }
  const formula=CARDS[id]?.ops.find(([key])=>mixtures[key])?.[0]
  if(mixtures[formula])return {kind:'mixture',id,items:mixtures[formula].map(([key,n])=>({
    key,n,desc:text(key,key==='block'?cardBlock(s,n):n),icon:({poisonAll:'poison',draw:'cards'})[key]||key
  }))}
  return null
}
function tavernUp(s,n){
  const b=s.battle,level=levelOf(b)
  b.status.tavernLevel=Math.min(6,level+n)
  if(levelOf(b)>level&&trigger(s,'brassLadle'))add(b.status,'inspiration',levelOf(b)-level)
  if(levelOf(b)>level&&b.towerTurn!==b.turn&&trigger(s,'towerKey')){
    b.towerTurn=b.turn
    block(s,5)
  }
}
function markCard(s,id,n){
  const b=s.battle,p=b.status
  b.triplets[id]=(b.triplets[id]||0)+n
  while(b.triplets[id]>=3){
    b.triplets[id]-=3
    b.merges=(b.merges||0)+1
    tavernUp(s,1)
    if(b.stampTurn!==b.turn&&trigger(s,'tripleStamp')){
      b.stampTurn=b.turn
      gainEnergy(b)
    }
    fx('triplet','hero',1,id)
    if(!b.apex){add(p,'shield',1);b.apex=true;fx('divine','hero',1)}
    give(s,{...fresh(id,true),temp:true,triplet:true})
    if(trigger(s,'mintPress'))draw(s,1)
    log(s,'Золотой триплет · '+CARDS[id].name)
  }
}
function closeCircuit(s,links){
  const b=s.battle,p=b.status
  b.chain+=links
  while(b.chain>=3){
    b.chain-=3
    b.circuits=(b.circuits||0)+1
    aoe(s,4+count(p,'storm'),'lightning');add(p,'nextFree',1)
    if(p.thunderCoil)add(p,'storm',p.thunderCoil)
    if(b.coilTurn!==b.turn&&trigger(s,'chainCoil')){
      b.coilTurn=b.turn
      block(s,3)
    }
    if(b.jarTurn!==b.turn&&trigger(s,'stormJar')){
      b.jarTurn=b.turn
      add(p,'delayedBolt',1)
    }
    if(p.liveWire&&b.hand.length<MAX_HAND){
      const index=b.discard.findLastIndex(c=>!bad(c.id)&&(costOf(c)===0||c.playedFree))
      if(index!==-1){
        const [c]=b.discard.splice(index,1)
        c.freeTurn=b.turn;b.hand.push(c);fx('draw','hero',1,c.id)
      }
    }
    log(s,'Цепной разряд')
  }
}
function gemBonus(s){
  const b=s.battle,p=b.status
  b.gems=(b.gems||0)+1
  // Считаем и Самоцветы из «Алого залпа». В старом сохранении есть только счётчик Пульса.
  const gem=b.gemsThisTurn=(b.gemsThisTurn??b.pulses??0)+1
  if(p.prism&&gem===1)add(p,'enrich',p.prism)
  if(p.acid)alive(s).forEach(e=>poison(s,e,p.acid))
  if(p.gemPulse&&gem<=Math.min(PULSE_LIMIT,Math.max(2,p.gemPulse))){
    b.pulses=(b.pulses||0)+1
    draw(s,1)
    if(gem===2)gainEnergy(b)
  }
}
function resolveTimers(s){
  const p=pp(s)
  for(let n=p.delayedBolt;n>0;n--)aoe(s,6,'lightning')
  for(let n=p.delayedGuard;n>0;n--)block(s,5)
  delete p.delayedBolt;delete p.delayedGuard
}
function melt(s){
  const b=s.battle,p=b.status
  if(!b.drones?.shift())return
  fifth.wave(s)
  add(p,'overheat',1+count(p,'redTurbine'))
  if(trigger(s,'slagTongs')){add(p,'overheat',1);block(s,3)}
  if(b.mouldTurn!==b.turn&&trigger(s,'ingotMould')){
    b.mouldTurn=b.turn
    add(p,'microbots',2)
  }
  if(p.redTurbine)sortie(s)
}
function fusionResult(b){
  const spare={type:'shield',power:Math.min(TECH_LIMIT,3+count(b.status,'overheat'))}
  const [a=spare,d=spare]=b.drones||[]
  const type=[a.type,d.type].find(t=>t!=='energy')||'attack'
  return {type,power:Math.min(TECH_LIMIT,a.power+d.power),mega:true}
}
function fuseModules(s){
  const b=s.battle
  const drone=fusionResult(b)
  ;(b.drones??=[]).splice(0,2,drone)
  magnet(s,0)
  if(trigger(s,'weldMask'))pulseDrone(s,b.drones[0])
}
function cardChoice(s,k,n,t,before,selected){
  const b=s.battle,p=b.status
  switch(k){
    case 'signetMark':
      if(selected)markCard(s,selected.id,n)
      break
    case 'fuelBolt':
      if(b.hand.includes(selected)){
        b.hand.splice(b.hand.indexOf(selected),1);burn(s,selected)
        gainEnergy(b);aoe(s,n,'lightning')
      }
      break
    case 'houseDraft':
      b.houseRoll=(b.houseRoll||0)+1
      if(selected)give(s,{...selected})
      break
    case 'retort':case 'elixirKit':
      if(k==='retort')add(p,'thorns',n)
      if(selected){
        b.mixtures=(b.mixtures||0)+1
        apply(s,selected.key,selected.n,t,before)
        if(p.nightBrew){add(p,'thorns',p.nightBrew);apply(s,'poisonAll',p.nightBrew)}
        if(trigger(s,'copperStill')){block(s,4);draw(s,1)}
        if(trigger(s,'etchedSpoon'))for(const e of alive(s))fifth.corrode(s,e,2)
        log(s,'Микстура · '+selected.desc)
      }
  }
}
function afterStrike(s,k,t){
  const b=s.battle,p=b.status
  if(k==='vaultRam')block(s,Math.floor(count(p,'reserve')/2))
  if(k==='scrapJet')melt(s)
  if(k==='thornLash'&&p.thorns){
    const repeats=s.hp*2<=s.maxHp?2:1
    for(let i=0;i<repeats&&t?.hp;i++){
      hit(s,t,p.thorns,'thorns')
      if(p.balm)heal(s,p.balm)
    }
  }
  if(k==='rubySalvo')for(const gem of b.hand.filter(c=>c.id==='gem')){
    b.hand.splice(b.hand.indexOf(gem),1)
    for(const [op,x] of ops(gem,s))apply(s,op,x,t,undefined,undefined,undefined,gem)
    gemBonus(s);burn(s,gem)
  }
}

function apply(s,k,n,t,before,spirit,choice,source){
  const b=s.battle, p=b.status
  if(!b.pack&&(packText(k,n)!==undefined||CARDS[k]?.hero==='pack'))pack.init(s)
  if(strikes.has(k)){
    let bounties=0
    const strike=e=>{
      if(e?.hp&&e.status.blackMark)bounties++
      hit(s,e,strikeValue(s,k,n,e,before,b.plays-1))
    }
    if(areaStrike(k))for(const e of alive(s))strike(e)
    else{
      strike(t)
      if(k==='pair'||k==='twinHooks')strike(t)
      if(k==='flurry'){strike(t);strike(t)}
    }
    if(k==='paidShot'||k==='scatterShot')pirate.spend(s,k,n)
    // Сначала оплачиваем сам выстрел. Премия за попадание пойдёт на следующий.
    while(bounties-->0)fifth.bounty(s)
    afterStrike(s,k,t)
    return
  }
  if(defenses.has(k)){
    const copied=k==='doubleWall'?wallBase(b):0
    block(s,rawDefense(s,k,n),true,source)
    if(copied)b.copiedBlock=(b.copiedBlock||0)+copied
    if(k==='paidArmor')pirate.spend(s,k,n)
    if(k==='highTable'){
      if(levelOf(b)>=3)draw(s,1)
      if(levelOf(b)>=5)apply(s,'shield',1)
    }
    return
  }
  switch(k){
    case 'signetMark':case 'fuelBolt':case 'houseDraft':case 'retort':case 'elixirKit':
      cardChoice(s,k,n,t,before,choice);break
    case 'burnish':for(const c of b.hand)if(c.gold)c.rebate=(c.rebate||0)+n;break
    case 'tapUp':tavernUp(s,n);break
    case 'dueNow':{
      const later=count(p,'delayedDraw')
      resolveTimers(s);delete p.delayedDraw;draw(s,later);break
    }
    case 'dejaVu':
      if(b.previous&&b.previous.id!=='dejaVu'){
        for(const [key,x] of ops(b.previous,s))apply(s,key,x,t,before,spirit,choice,b.previous)
        fifth.paradox(s)
      }else draw(s,1)
      break
    case 'circuitRun':closeCircuit(s,n);break
    case 'rainCall':if(p.storm)aoe(s,p.storm,'lightning');break
    case 'lastRoot':add(p,'thorns',s.hp*2<=s.maxHp?n*2:n);break
    case 'flagCarrier':{
      const count=5-(b.drones?.length||0)
      for(let i=0;i<count;i++)launch(s,['attack','shield','energy'][i%3])
      break
    }
    case 'moduleFusion':fuseModules(s);break
    case 'emp':
      for(const e of alive(s)){
        if(e.block){fx('block',b.enemies.indexOf(e),-e.block).block=0;e.block=0}
        debuff(e.status,'weak',n)
      }
      break
    case 'reserveCell':
      if(p.nextEnergy){n+=p.nextEnergy;delete p.nextEnergy;apply(s,'shield',1)}
      draw(s,n);break
    case 'hotLaunch':melt(s);sortie(s);draw(s,1);break
    case 'draw':draw(s,n);break
    case 'prizeCut':{
      const eligible=b.hand.filter(c=>costOf(c,b,s)>0)
      if(!eligible.length)break
      const winner=pick(eligible,cycleRand(s))
      const price=costOf(winner,b,s)
      // Если «Заводная рукоять» уже снизила цену с 2 до 1, обычный вычет до неё оставил бы цену 1.
      if(n>1||price===1)winner.freeTurn=b.turn
      else discountOne(winner,b.turn)
      log(s,'Выиграла карта «'+CARDS[winner.id].name+'» · '+price+' → '+costOf(winner,b,s)+' эн. до конца хода')
      break
    }
    case 'energy':gainEnergy(b,n);break
    case 'heal':heal(s,n);break
    case 'clean':for(const key of ['poison','weak','vuln','bleed'])if(n&&p[key]){delete p[key];n--}break
    case 'copy':{
      const eligible=b.hand.filter(c=>!c.temp)
      for(let i=0;i<n&&eligible.length;i++){
        give(s,{...pick(eligible,cycleRand(s)),temp:true});fifth.paradox(s)
      }
      break
    }
    case 'polish':for(const c of b.hand)if(!c.gold&&n){c.gold=true;n--}break
    case 'flare':if(p.shield){breakShield(s);aoe(s,n)}break
    case 'sift':purgeHand(s,n);break
    case 'salvage':salvage(s,n);break
    case 'outbreak':
      while(n-->0)for(const e of alive(s))if(e.status.poison)hit(s,e,poisonTick(e.status),'poison')
      break
    case 'crystal':add(p,'enrich',n);break
    case 'gemPulse':p.gemPulse=Math.max(count(p,k),n);break
    case 'price':hurt(s,Math.min(s.hp-1,n),'price');break
    case 'balmHeal':heal(s,Math.min(n,count(p,'thorns')));break
    case 'botGun':launch(s,'attack',n);break
    case 'botGuard':launch(s,'shield',n);break
    case 'botCell':launch(s,'energy',n);break
    case 'sortie':while(n-->0)sortie(s);break
    case 'magnet':magnet(s,n);break
    case 'fuse':
      for(const d of b.drones||[])if(d.type==='energy')pulseDrone(s,d,true)
      b.drones=b.drones?.filter(d=>d.type!=='energy')||[]
      gainEnergy(b,n)
      break
    case 'weakAll':alive(s).forEach(e=>debuff(e.status,'weak',n));break
    case 'lightning':aoe(s,n,'lightning');break
    case 'rewind':rewind(s,n);break
    case 'extra':b.skip+=n;break
    case 'poisonAll':alive(s).forEach(e=>poison(s,e,n));break
    case 'poison':poison(s,t,n);break
    case 'gem':case 'prime':while(n--)give(s,fresh('gem',k==='prime'));break
    case 'multiply':if(t.status.poison){
      const old=t.status.poison
      const copied=t.multiplyTurn===b.turn?t.copiedPoison:0
      t.status.poison=Math.min(POISON_LIMIT,old+Math.max(0,old-copied)*(n-1))
      t.multiplyTurn=b.turn
      t.copiedPoison=copied+t.status.poison-old
      if(t.status.poison>old)fx('poison',b.enemies.indexOf(t),t.status.poison-old)
    }break
    case 'weak':case 'vuln':debuff(t.status,k,n);break
    case 'str':{
      if(source?.id!=='gem'){add(p,k,n);break}
      // Общая Сила остаётся в status.str для атак, прогнозов и старых сохранений.
      // При заполнении разрядности интерфейса приоритет у постоянной части.
      const fixed=count(p,'str')-(b.gemStrength||0)+CARDS.gem.ops[0][source.gold?2:1]
      add(p,k,n)
      if(p.str>fixed)b.gemStrength=p.str-fixed
      else delete b.gemStrength
      break
    }
    case 'shield':add(p,k,n);fx('divine','hero',n);break
    default:
      if(murloc.apply(s,k,n,t,choice,source))return
      if(dragon.apply(s,k,n,t))return
      if(fifth.apply(s,k,n,t,source))return
      if(pirate.apply(s,k,n,t))return
      if(b.pack&&pack.apply(s,k,n,spirit))return
      need(STATUS[k]);add(p,k,n)
  }
}
function afterHeroCard(s,type,cost){
  if(!(s.version>=3))return
  const b=s.battle
  if(b.plays===1)b.openingType=type
  if(b.enemies[0]?.facet==='mirror')archon.rhythm(b,type)
  for(const [i,e] of b.enemies.entries()){
    if(!e.hp)continue
    const def=ENEMIES[e.id],st=e.status
    let amount=0
    if(st.wager&&cost>=2)amount=st.wager
    if(st.dieHeat){
      const shape=type==='attack'?1:type==='skill'?2:0
      if(shape&&shape===st.pressDie){
        st.storedHeat=Math.min(9,(st.storedHeat||0)+st.dieHeat)
        if(e.phase===2)amount=8
        log(s,'Пресс нагрелся · урон +'+st.storedHeat)
      }
      if(shape)st.pressDie=shape
      else delete st.pressDie
    }
    if(def.mirror&&(type==='attack'||type==='skill')){
      const stance=type==='attack'?1:2
      if(st.mirror===stance){
        if(stance===1)amount=9
        else add(st,'str',2)
      }
      st.mirror=stance
    }
    if(e.id==='mimic'&&type==='skill'&&!e.awake){
      e.awake=true
      add(st,'str',2)
      log(s,'Мимик проснулся · Сила +2')
    }
    if(def.charge===type){
      const key=chargeKey(def)
      st[key]=(st[key]||chargeLimit(def,e))-1
      if(!st[key]){
        st[key]=chargeLimit(def,e)
        if(key==='frostShell'){add(st,'shield',1);fx('divine',i,1)}
        else amount=e.phase===2?18:def.plating
      }
    }
    if(amount){amount=supportValue(e,amount);e.block+=amount;fx('block',i,amount).block=e.block}
  }
}
function archonLayer(s){
  const b=s.battle, e=b.enemies[0]
  if(e.id!=='archon'||!e.hp)return
  const limit=e.phase===1?4:3
  e.layers=(e.layers||0)+1
  if(e.layers<limit)return
  e.layers=0
  const amount=Math.ceil(e.maxHp*0.016)
  e.block+=amount
  fx('block',0,amount).block=e.block
  let message='Слой рандома · +'+amount+' блока'
  if(e.phase===2){
    b.interference=(b.interference||0)+1
    const id=pick(['blank','scam','frostbite'],rng(s,'archon'+b.interference))
    b.discard.push({...fresh(id),uid:b.nextUid++})
    fx('curse',0,1,id).pile='discard'
    message+=' · '+CARDS[id].name+' в сбросе'
  }
  log(s,message)
}
function targeted(def,b){
  const copy=def.id==='dejaVu'?CARDS[b?.previous?.id]:null
  return (copy||def).ops.some(([k])=>hasTarget(k))
}
function play(s,index,target,slot=0,choice){
  const b=s.battle
  need(canPlay(s,index),'Карту сейчас нельзя сыграть')
  const c=b.hand[index], def=CARDS[c.id], p=b.status
  const t=b.enemies[target]
  const spirit=b.pack?.[slot]
  if(needsSpirit(def))need(Number.isInteger(slot)&&spirit,'Выберите духа Стаи')
  const options=cardOptions(s,index)
  if(choice!==undefined)need(Number.isInteger(choice)&&options?.items[choice],'Выберите доступный вариант')
  const chosen=options?.items[choice??0]
  if(targeted(def,b))need(canTarget(s,target),t?.hp?'Сначала одолейте телохранителя':'Выберите живого противника')
  const before=b.energy, cost=costOf(c,b,s,true)
  b.energy-=cost
  b.spent=(b.spent||0)+cost
  s.stats.cardsPlayed++
  b.plays++
  b.hand.splice(index,1)
  if(c.moored)delete c.moored
  log(s,def.name+(c.gold?' ★':''))
  const attack=def.type==='attack'
  const repeat=attack&&p.echo
  if(repeat)dec(p,'echo')
  const passes=repeatCount(c,repeat,p.duplicate)
  if(p.duplicate)dec(p,'duplicate')
  const bonus=playBonuses(s,c,cost,b.plays)
  for(let turn=0;turn<passes;turn++){
    if(turn)fifth.paradox(s)
    for(const [k,n] of ops(c,s))apply(s,k,n+(c.age&&measured(k)?ageBonus(c):0),t,before,spirit,chosen,c)
    flameAfterPass(s,def,t)
  }
  if(c.age)delete c.age
  if(def.id!=='dejaVu'&&def.id!=='mirrorPage'&&def.id!=='twinSundial'&&['attack','skill'].includes(def.type)){
    b.previous=fresh(c.id,c.gold)
    if(c.fromWisp)b.previous.fromWisp=true
  }
  if(s.hero==='chrono')c.playedFree=cost===0
  if(cost===0)b.zero=(b.zero||0)+1
  if(bonus.lightning)aoe(s,bonus.lightning,'lightning')
  if(bonus.buckle){trigger(s,'buckle');block(s,bonus.buckle)}
  if(bonus.metronome){trigger(s,'metronome');block(s,bonus.metronome)}
  if(bonus.trinity){trigger(s,'trinity');gainEnergy(b,bonus.trinity)}
  if(bonus.magpie){trigger(s,'magpie');add(p,'str',bonus.magpie)}
  if(bonus.hallmark){gainEnergy(b);draw(s,bonus.hallmark)}
  if(attack){
    b.attacks++
    if(own(s,'trailRibbon')&&b.ribbonTurn!==b.turn&&targeted(def,b)){
      if(b.ribbonTarget!=null&&b.ribbonTarget!==target){
        b.ribbonTurn=b.turn
        trigger(s,'trailRibbon');block(s,4)
      }
      b.ribbonTarget=target
    }
    if(bonus.fang)trigger(s,'fang')
    const amount=bonus.venom+bonus.fang
    if(amount)(def.ops.some(([k])=>hasTarget(k))?[t]:alive(s)).forEach(e=>poison(s,e,amount))
    if(b.attacks===3&&trigger(s,'pin'))add(p,'str',1)
  }
  if(def.type==='skill')b.skills++
  if(s.hero==='pirate')pirate.afterCard(s,def.type)
  if(bonus.flute){trigger(s,'flute');aoe(s,bonus.flute)}
  if(def.type==='power'&&++b.talents===1&&trigger(s,'lens'))draw(s,2)
  if(c.gold)b.golden++
  if(bonus.leaf){trigger(s,'leaf');block(s,bonus.leaf)}
  if(def.type==='power'&&!c.temp)b.powers.push(c)
  else if(c.temp||def.exhaust||c.id==='tapUp'&&levelOf(b)>=6)burn(s,c)
  else b.discard.push(c)
  if(s.hero==='keeper'){
    if(!c.temp&&!bad(c.id))markCard(s,c.id,c.gold?2:1)
    if(def.build==='regulars')b.orderBook=true
    fifth.order(s)
  }
  if(s.hero==='murloc'&&!bad(c.id))murloc.afterCard(s,c)
  if(s.hero==='chrono')closeCircuit(s,1)
  if(s.hero==='alchemist'){
    if(c.id==='gem')gemBonus(s)
    else if(!bad(c.id)&&++b.chain===3){b.chain=0;give(s,fresh('gem'))}
  }
  afterHeroCard(s,def.type,cost)
  if(b.enemies[0].id==='archon')archonLayer(s)
  if(b.plays>=MAX_PLAYS)log(s,'Достигнут предел 60 карт за ход')
}
export function potionOptions(s,index){
  if(!s.battle)return null
  const id=s.potions[index]
  if(id==='discover'){
    const r=rng(s,'discover/'+(s.battle.discoveries||0))
    return discoverCards(s,r,'rare').map(c=>({...fresh(c.id),freeTurn:s.battle.turn}))
  }
  if(id==='reforge')return s.battle.hand.map(c=>({...c}))
  return null
}
function potion(s,index,target,choice){
  const b=s.battle, t=b.enemies[target], id=s.potions[index], p=b.status
  need(id&&(!POTIONS[id].target||canTarget(s,target)),t?.hp?'Сначала одолейте телохранителя':'Выберите цель для зелья')
  const options=potionOptions(s,index)
  if(id==='discover'){
    if(choice===undefined)choice=0
    need(Number.isInteger(choice)&&!!options[choice],'Выберите одну из трёх карт')
    need(b.hand.length<MAX_HAND,'Сначала освободите место в руке')
  }
  if(id==='reforge'){
    if(choice===undefined)choice=options.map((_,i)=>i)
    need(Array.isArray(choice)&&choice.every(i=>Number.isInteger(i)&&!!options[i])&&new Set(choice).size===choice.length,'Выберите разные карты в руке')
  }
  s.potions.splice(index,1)
  log(s,POTIONS[id].name)
  switch(id){
    case 'tideSoup':case 'pearlRoe':case 'foamDraft':case 'reefSpore':murloc.drink(s,id);break
    case 'fireTea':case 'nestMilk':case 'echoWine':case 'sunFlask':dragon.drink(s,id);break
    case 'seaRum':case 'blackPowder':case 'liquidGold':pirate.drink(s,id);break
    case 'fire':hit(s,t,25);break
    case 'frost':block(s,18);break
    case 'life':heal(s,16);break
    case 'rage':add(p,'str',3);break
    case 'poison':poison(s,t,12);break
    case 'divine':add(p,'shield',2);fx('divine','hero',2);break
    case 'mana':gainEnergy(b,2);break
    case 'focus':draw(s,4);add(p,'nextFree',1);break
    case 'spikes':add(p,'thorns',7);break
    case 'growth':add(p,'regen',4);add(p,'dex',2);break
    case 'thunder':aoe(s,16,'lightning');break
    case 'stones':add(p,'armor',6);break
    case 'discover':b.discoveries=(b.discoveries||0)+1;give(s,options[choice]);break
    case 'gild':apply(s,'polish',MAX_HAND);break
    case 'catalysis':poison(s,t,Math.ceil(count(t.status,'poison')/2)||5);break
    case 'aegis':apply(s,'shield',1);add(p,'backflash',10);break
    case 'reforge':{
      const selected=new Set(choice)
      b.discard.push(...b.hand.filter((_,i)=>selected.has(i)))
      b.hand=b.hand.filter((_,i)=>!selected.has(i))
      draw(s,choice.length)
      break
    }
    case 'double':add(p,'duplicate',1);break
    case 'recovery':
      if(b.hand.length<MAX_HAND&&b.discard.some(c=>!bad(c.id)))salvage(s,1)
      else {gainEnergy(b);draw(s,1)}
      break
    case 'purity':apply(s,'clean',4);add(p,'evade',2);block(s,4);break
    case 'tinder':purgeHand(s,MAX_HAND);gainEnergy(b);draw(s,2);break
    case 'frailty':debuff(t.status,'vuln',2);debuff(t.status,'weak',2);break
    case 'foamAle':{
      block(s,10)
      const card=b.hand.find(c=>!c.gold&&!bad(c.id))
      if(card)card.gold=true
      break
    }
    case 'liquidSecond':aoe(s,8,'lightning');closeCircuit(s,1);draw(s,1);break
    case 'caustic':apply(s,'poisonAll',9);apply(s,'gem',1);break
    case 'ignition':launch(s,'attack');magnet(s,1);break
    case 'packBrew':
      if(!b.pack?.length)apply(s,'callWolf',1)
      apply(s,'mendPack',4);apply(s,'toll',1);break
    case 'emberFeather':apply(s,'callBird',1);apply(s,'mendPack',5);break
    case 'crownDew':apply(s,'shield',2);apply(s,'polish',MAX_HAND);break
    case 'stormHeart':add(p,'storm',4);closeCircuit(s,3);break
    case 'nightshade':apply(s,'poisonAll',10);add(p,'thorns',5);heal(s,6);break
    case 'dynamoBrew':gainEnergy(b,2);magnet(s,2);sortie(s);break
    case 'granite':block(s,14);add(p,'reserve',10);break
    case 'continuum':add(p,'nextFree',2);add(p,'voltage',2);break
    case 'rubyWine':add(p,'enrich',1);apply(s,'gem',2);break
    case 'rivender':if(!b.pack)pack.init(s);pack.brew(s);break
    case 'oil':launch(s,'attack');launch(s,'shield');magnet(s,2);break
    case 'inertia':add(p,'delayedDraw',3);add(p,'nextEnergy',2);break
    case 'shockwave':
      if(t.block){fx('block',target,-t.block).block=0;t.block=0}
      hit(s,t,24,'lightning');break
  }
  if(trigger(s,'bottleRack')){block(s,5);draw(s,1)}
  if(trigger(s,'quenchCup'))gainEnergy(b)
}

function finish(s,won){
  // В группе победный удар мог нанести второй или третий враг.
  // Прямые потери ХП и сдачу не приписываем последнему нападавшему.
  if(!won){
    s.foe=s.hp>0?'surrender':null
    for(let i=effects.length-1;i>=0&&!s.foe;i--){
      const e=effects[i]
      if(e.type==='damage'&&e.target==='hero'&&e.hp===0)s.foe=e.direct||null
      if(e.type==='enemy')s.foe=e.id
    }
  }
  s.phase='result';s.won=won;s.trueEnding=won&&s.act===4&&s.mode!=='endless'
  if(s.mode==='endless')s.exitedSafely=won
  s.battle=s.event=s.shop=s.reward=null
  if(won)fx('victory')
}
function victory(s){
  fx('cleared').hp=s.hp
  const b=s.battle, boss=b.type==='boss', elite=b.type==='elite'
  s.stats.fights++
  if(b.escaped){
    s.reward={cards:[],gold:0,escaped:true}
    s.battle=null
    s.phase='reward'
    return
  }
  if(elite)s.stats.elites++
  if(boss)s.stats.bosses++
  if(!b.tookDamage)s.stats.perfect++
  const r=rng(s,'loot')
  const bounty=(boss?95:elite?42:b.hazard?24:16)+Math.floor(r()*14)+(trigger(s,'purse')?12:0)
  const share=s.hero==='pirate'?trophyGold(b):0
  if(share)log(s,'Доля капитана · +'+share+' монет')
  const gold=Math.floor(bounty*(boss&&risen(s,13) ? .75:1))*(b.gladiator?2:1)+share
  earn(s,gold)
  if(trigger(s,'rose'))heal(s,4)
  if(elite&&trigger(s,'laurel'))heal(s,10)
  if(b.gladiator){winDuel(s,gold,r);return}
  if(boss&&s.act===4&&s.mode!=='endless'){finish(s,true);return}
  if(boss&&s.act===3&&s.floor===15&&risen(s,15)){
    s.battle=null
    s.phase='map'
    makeMap(s)
    fx('victory')
    return
  }
  if(b.empowered)collectShard(s,'elite')
  const relic=(boss||elite)&&!b.empowered?newRelic(s,rng(s,'relic'),'battle'):null
  const bagPotion=relic&&getRelic(s,relic)
  const potChance=r()
  if(potChance>=.3&&potChance<.6)trigger(s,'clover')
  const pot=potChance<(own(s,'clover')||rule(s,'cauldron') ? 0.6:.3)?pick(potionPool(s),r):null
  const potion=s.potions.length<potionSlots(s)?pot:null
  if(potion)s.potions.push(potion)
  s.battle=null
  if(boss&&s.act===3&&s.mode!=='endless'){
    if(['rest','shop','elite'].every(kind=>s.shards?.includes(kind))){
      returnMap(s);fx('victory')
    }else finish(s,true)
    return
  }
  const gild=!risen(s,12)||rng(s,'gild')()<.5
  const cards=draft(s,rng(s,'offers'),trigger(s,'die')?4:3,b.type).map((id,i)=>fresh(id,!i&&gild&&(trigger(s,'quill')||rule(s,'antique'))))
  s.reward={cards,gold,relic,potion,lostPotion:pot&&!potion?pot:null}
  if(s.mode==='endless'&&(boss||elite)&&!relic){
    infinityShard(s)
    s.reward.infinityShard=true
  }
  if(bagPotion)s.reward.bagPotion=bagPotion
  if(share)s.reward.trophies=share
  if(b.recovered)s.reward.recovered=b.recovered
  if(b.empowered)s.reward.shard='elite'
  s.phase='reward';fx('victory')
}
function accessoryOffer(s){
  if(s.version!==3||s.floor!==7||s.act>2)return false
  const tier=s.act===1?'small':'large'
  if(s.accessories?.some(id=>RELICS[id]?.tier===tier))return false
  // Своя генерация на акт, независимо от количества потраченных монет и от маршрута.
  const r=stream(s.seed+'/accessories/'+tier)
  const pool=shuffle(values(RELICS).filter(v=>v.tier===tier&&(!v.set||v.set===s.hero)&&!obtained(s,v.id)),r)
  const preferred=pool.filter(v=>v.set===s.hero).slice(0,2)
  const options=[...preferred,...pool.filter(v=>!preferred.includes(v))].slice(0,4)
  if(!options.length)return false
  s.phase='accessory'
  s.accessory={tier,options:shuffle(options.map(v=>v.id),r)}
  return true
}
function takeAccessory(s,index){
  const id=s.accessory.options[index]
  need(id&&!obtained(s,id),'Этот аксессуар недоступен')
  getRelic(s,id)
  s.accessories.push(id)
  s.accessory=null
  s.phase='map'
  fx('relic','hero',1,id)
}
function infinityShard(s){
  s.maxHp+=8
  heal(s,8)
  earn(s,75)
  return 'Осколок Бесконечности · +8 макс. ХП и +75 монет'
}
function returnMap(s){
  if(s.shop&&!s.seenShopRelics)s.seenShopRelics=s.shop.items.filter(g=>g.type==='relic').map(g=>g.id)
  s.battle=s.reward=s.event=s.shop=null
  if(accessoryOffer(s))return
  if(s.floor===15||s.floor===16&&s.act===3&&risen(s,15)){
    if(s.mode==='endless'){s.phase='interlude';return}
    s.act++;s.floor=0;s.path=[]
    const recovery=s.version>=3?(s.maxHp-s.hp)*(asc(s,5) ? .9:1):s.maxHp*(asc(s,3) ? .1:.25)
    heal(s,Math.ceil(recovery))
    // Сохранённые в v3 билеты используют прежнее размещение элит во всех актах.
    makeMap(s,s.layout??3)
  }
  s.phase='map'
}
function climb(s){
  s.act++;s.floor=0;s.path=[]
  const rules=endlessRules(s.act)
  if(s.act>3)s.biomes.push(biomeId(s))
  heal(s,Math.ceil((s.maxHp-s.hp)*rules.heal/100))
  s.phase='map'
  makeMap(s)
}
const depthPrice=(s,v)=>s.mode==='endless'&&s.act>3?v*(10+s.act-3)/10:v
const shopPrice=(s,v)=>Math.floor(depthPrice(s,v)*shopDiscount(s)*(rule(s,'patron')?.8:1)*(risen(s,9)?115:100)/100)+(rule(s,'toll')?15:0)
const cardPrice=id=>({common:38,rare:59,epic:86,legendary:125})[CARDS[id].rarity]
const sameGood=(a,b)=>a?.id===b.id&&a.type===b.type
function freeze(s,index){
  const item=s.shop.items[index]
  need(item&&!item.sold,'Можно отложить только непроданный товар')
  if(sameGood(s.frozenShopItem,item)){s.frozenShopItem=null;return}
  const {id,type}=item
  need(type==='card'||type==='potion'||type==='relic'&&!obtained(s,id))
  // В старых сохранениях у некоторых ценников не было поля base.
  const base=item.base??(type==='card'?cardPrice(id):type==='potion'?29:
    Array.from({length:20},(_,i)=>98+i).find(v=>shopPrice(s,v)===item.price)??98)
  s.frozenShopItem={type,id,base}
  // После повторной заморозки статус «Отложено для вас» больше не нужен.
  delete item.reserved
}
function placeReservation(s,items){
  const held=s.frozenShopItem
  if(!held)return
  s.frozenShopItem=null
  const {type,id,base}=held
  // Трофей мог достаться в промежуточном бою и даже успеть израсходоваться.
  if(type==='relic'&&obtained(s,id))return
  const section=items.filter(g=>g.type===type)
  let slot=section.find(g=>sameGood(held,g))
  if(!slot&&type==='card'){
    // Сохраняем группы цен и по возможности оставляем предложение под сборку.
    const tier=CARDS[id].rarity, matches=draftWeights(s).matches
    const compatible=section.filter((g,i)=>i===4?tier==='legendary'||tier==='epic'&&CARDS[g.id].rarity==='epic':
      i<2?tier==='common'||tier==='rare':tier==='rare'||tier==='epic')
    const priority=g=>(matches(CARDS[g.id])?2:0)+(CARDS[g.id].rarity!==tier?1:0)
    slot=compatible.sort((a,b)=>priority(a)-priority(b))[0]
  }
  slot??=section.at(-1)
  if(slot)Object.assign(slot,{type,id,base,price:shopPrice(s,base),reserved:true})
}
function marketHistory(seen,items){
  const shown=items.filter(g=>g.type==='relic').map(g=>g.id)
  return (seen||[]).filter(id=>!shown.includes(id)).concat(shown)
}
const potionPrice=id=>POTIONS[id].rarity==='common'?24:29
function visitShop(s){
  const items=[],r=rng(s,'market')
  trigger(s,'coin')
  const offer=(type,id,base,sold=false)=>items.push({type,id,base,price:shopPrice(s,base),sold})
  for(const id of draft(s,r,5,'shop'))offer('card',id,cardPrice(id))
  const picked=shopRelics(s)
  for(let i=0;i<2;i++){
    const base=98+Math.floor(r()*20)
    if(picked[i])offer('relic',picked[i],base)
  }
  for(const id of shuffle(potionPool(s),r).slice(0,3))offer('potion',id,potionPrice(id))
  // Не меняем ни одного броска рынка. В историю попадают только видимые реликвии.
  placeReservation(s,items)
  s.seenShopRelics=marketHistory(s.seenShopRelics,items)
  s.shop={items,removal:shopPrice(s,45+20*s.removals),rerolls:0}
  s.phase='shop'
}
export function rerollPrice(s){
  const n=s.shop?.rerolls??0
  return !n&&rule(s,'freeRoll')?0:Math.floor(depthPrice(s,20+n*15))
}
const replaceable=(s,g)=>!g.sold&&!sameGood(s.frozenShopItem,g)
export function canReroll(s){
  if(s.phase!=='shop'||!s.shop||s.gold<rerollPrice(s))return false
  const remaining=s.shop.items.filter(g=>replaceable(s,g))
  if(remaining.some(g=>g.type!=='relic'))return true
  if(!remaining.length)return false
  const seen=marketHistory(s.seenShopRelics,s.shop.items)
  return classLoot(s).some(id=>!obtained(s,id)&&!seen.includes(id))
}
function reroll(s){
  const price=rerollPrice(s)
  need(canReroll(s),s.gold<price?'Не хватает монет':'Обновлять больше нечего')
  const shop=s.shop,items=shop.items,n=shop.rerolls??0
  // Отдельный поток на номер ролла в этой комнате. Сохранять состояние генератора не нужно.
  const r=rng(s,'reroll/'+n)
  const section=kind=>items.filter(g=>g.type===kind)
  const cards=section('card'),potions=section('potion')
  const open=g=>replaceable(s,g)
  const groups={}
  const group=tier=>groups[tier]??=pool(s,tier).filter(c=>!cards.some(g=>g.id===c.id))
  // Каждое место сохраняет категорию редкости. Из выборки исключена вся прежняя витрина.
  const slots=offerSlots('shop',s.act,cards.length,r,group).filter((_,i)=>open(cards[i]))
  const next=selectOffers(s,slots,group('rare'))
  need(next.length===slots.length,'Для обновления не хватает карт')
  const seen=marketHistory(s.seenShopRelics,items)
  const count=section('relic').filter(open).length
  const relics=count?shopRelics(s,{r,seen,count}):[]
  const brews=shuffle(potionPool(s).filter(id=>!potions.some(g=>g.id===id)),r)
  const row=(type,id,base)=>({type,id,base,price:shopPrice(s,base),sold:false})
  shop.items=items.map(g=>{
    if(!open(g))return g
    if(g.type==='card'){
      const id=next.shift().id
      return row('card',id,cardPrice(id))
    }
    if(g.type==='potion'){
      const id=brews.shift()
      return row('potion',id,potionPrice(id))
    }
    return relics.length?row('relic',relics.shift(),98+Math.floor(r()*20)):g
  })
  shop.rerolls=n+1
  s.seenShopRelics=marketHistory(seen,shop.items)
  s.gold-=price
  if(price)fx('gold','hero',-price)
}
export const goldenWindow=s=>!!s.shop&&rule(s,'goldenWindow')&&!s.shop.items.some(g=>g.type==='card'&&g.sold)
function buy(s,index){
  const item=s.shop.items[index]
  need(item&&!item.sold&&item.price<=s.gold,'Недостаточно монет или товар уже куплен')
  if(item.type==='relic')need(!obtained(s,item.id),'Эта реликвия уже была в походе')
  if(item.type==='potion')need(s.potions.length<potionSlots(s),'Все ячейки заняты')
  s.gold-=item.price
  if(item.type==='card'&&goldenWindow(s))item.gold=true
  item.sold=true
  if(sameGood(s.frozenShopItem,item))s.frozenShopItem=null
  delete item.reserved
  fx('gold','hero',-item.price)
  if(item.type==='card')s.deck.push(fresh(item.id,!!item.gold))
  else if(item.type==='relic'){
    getRelic(s,item.id)
    if(item.id==='coin'&&trigger(s,'coin')){
      // Не меняем витрину и уже оплаченные цены. Для старых сохранений
      // без базовой цены применяем скидку к имеющемуся ценнику без сбора.
      const fee=rule(s,'toll')?15:0
      for(const row of s.shop.items)if(!row.sold){
        row.price=row.base===undefined?Math.floor((row.price-fee)*shopDiscount(s))+fee:shopPrice(s,row.base)
      }
      if(s.shop.removal!=null)s.shop.removal=shopPrice(s,45+20*s.removals)
    }
  }else s.potions.push(item.id)
  if(s.shop.items.filter(g=>g.sold).length===1&&trigger(s,'cashTag'))earn(s,20)
}
// Список этажа зависит только от сида, акта и номера комнаты по вертикали.
// Пути, ведущие на один этаж, не меняют будущих встреч дня.
export function eventAt(s){
  const r=stream(s.seed+'/events/'+s.act)
  const list=eventPool(EVENTS,s)
  const common=shuffle(list.filter(e=>!e.rare),r),special=shuffle(list.filter(e=>e.rare),r)
  const index=Math.max(0,s.floor-2),scarce=risen(s,12)
  const schedule=[]
  while(schedule.length<(scarce?list.length:index+1)){
    const rare=special.length&&(r()<.16||!common.length)
    schedule.push((rare?special:common).pop())
  }
  if(scarce){
    // В каждом акте больше событий, чем доступных для них этажей. Отправляем часть предложений ★
    // в резерв, а не изменяем обещанную награду после выбора игрока.
    const scarcity=stream(s.seed+'/scarcity/'+s.act)
    const golden=e=>e.options.some(o=>/gild|goldcopy|upgrade/.test(o.effect))
    for(let i=0;i<12;i++){
      if(!golden(schedule[i])||scarcity()>=.5)continue
      const j=schedule.findIndex((e,n)=>n>=12&&!golden(e))
      if(j>=0)[schedule[i],schedule[j]]=[schedule[j],schedule[i]]
    }
  }
  return schedule[index].id
}
function visitEvent(s){
  s.event={id:eventAt(s),outcome:null}
  s.phase='event'
}
function steps(effect){
  return effect.split(' ').map(e=>[e.replace(/[0-9]/g,''),Number(e.replace(/[^0-9]/g,''))])
}
// Стоимость обмена рассчитывается до броска награды. Просмотр не расходует RNG.
const tradeRank=c=>CARDS[c.id].basic?0:({common:1,rare:2,epic:3,legendary:4})[CARDS[c.id].rarity]
const polish=c=>c.triplet?2:c.gold?1:0
const tradeable=c=>removable(c)&&!bad(c.id)
const flaskTrade=effect=>/\bdrink\b/.test(effect)&&/\b(classloot|relic)\b/.test(effect)
const flaskFee=id=>POTIONS[id]?.rarity==='common'?12:0
export function eventQuote(s,index,indices=[],potionIndex=0){
  const effect=EVENTS[s.event.id].options[index].effect
  const quote={effect,label:'',fee:0}
  if(flaskTrade(effect)){
    const fee=flaskFee(s.potions[potionIndex])
    return {...quote,fee,effect:fee?'pay'+fee+' '+effect:effect,label:fee?'Доплата за обычное зелье · 12 монет':'Обмен без доплаты'}
  }
  const count=Number(effect.match(/\bcull(\d+)/)?.[1])
  if(!count||indices.length!==count)return quote
  const cards=indices.map(i=>s.deck[i])
  if(!cards.every(c=>c&&tradeable(c)))return quote
  const rank=tradeRank(cards[0]),star=polish(cards[0])
  if(effect.endsWith(' sale')){
    const cash=[7,21,38,58,86][rank]+[4,6,9,12,16][rank]*star
    return {...quote,cash,effect:'cull1 cash'+cash,label:'+'+cash+' '+form(cash,'монета','монеты','монет')}
  }
  if(effect.endsWith(' tradeHeal')||effect.endsWith(' vitality')){
    const maxHp=effect.endsWith(' vitality')?[1,2,4,6,9][rank]+star:rank===4?3+2*star:0
    const base=effect.endsWith(' vitality')?0:rank===4?s.maxHp-s.hp:[4,8,14,22][rank]+star*[2,3,4,6][rank]
    const hp=Math.min(s.maxHp-s.hp,base)+maxHp
    const label=(maxHp?'Макс. ХП +'+maxHp+' · ':'')+'Здоровье '+s.hp+' → '+(s.hp+hp)+' ХП'
    return {...quote,maxHp,hp,label,effect:'cull1'+(maxHp?' max'+maxHp:'')+(base?' heal'+base:'')}
  }
  if(effect.endsWith(' press')||effect.endsWith(' solo')){
    const attack=effect.endsWith(' solo')
    const epic=cards.some(c=>tradeRank(c)>0||polish(c))
    const gold=cards.every(c=>tradeRank(c)>=2||polish(c))&&(!attack||rank>=2||star===2)
    const rarity=epic?'epic':'rare'
    const label=(epic?'Эпическая':'Редкая')+(attack?' Атака':' карта')+(gold?' ★':'')
    return {...quote,rarity,gold,attack,label,effect:'cull'+count+' '+(attack?'attack':(gold?'gild':'')+rarity)}
  }
  return quote
}
const targeting={
  specialize:c=>CARDS[c.id]?.basic===true,upgrade:c=>!c.gold,
  copy:()=>true,goldcopy:()=>true,convert:tradeable,cull:tradeable,
  cleanse:c=>removable(c)&&CARDS[c.id].type==='curse',cleanbad:c=>removable(c)&&bad(c.id),temper:c=>!c.gold
}
export function eventTargets(s,index){
  if(s.phase!=='event'||s.event.outcome!==null)return null
  const opt=EVENTS[s.event.id].options[index]
  if(!opt?.effect||opt.hero&&opt.hero!==s.hero)return null
  const effects=steps(opt.effect),drink=effects.some(([k])=>k==='drink')
  const rule=effects.find(([kind])=>Object.hasOwn(targeting,kind))
  if(!rule&&!drink)return null
  const [kind,amount]=rule||['drink',0]
  const indices=rule?s.deck.flatMap((c,i)=>targeting[kind](c)?[i]:[]):[]
  const spec={kind,count:rule?amount||1:0,indices}
  if(drink){
    spec.drink=true
    spec.potionIndices=s.potions.flatMap((id,i)=>!flaskTrade(opt.effect)||s.gold>=flaskFee(id)?[i]:[])
  }
  if(kind==='specialize')spec.builds=[...new Set(branchCards(s).map(c=>c.build))]
  return spec
}
// Варианты веток и сами карты используют одни и те же ограничения открытия.
function branchCards(s){
  return keys(cardPools).flatMap(r=>pool(s,r)).filter(c=>c.hero===s.hero&&c.build)
}
function eventRelics(s,needed=1,personal=false,daily=s.mode==='daily'&&dailyRelics(s)){
  const free=id=>!obtained(s,id)&&(!personal||RELICS[id].set===s.hero)
  const pool=(daily?daily.bag:classLoot(s)).filter(free)
  if(daily&&pool.length<needed){
    // Двойной сундук может потребовать последний предмет из запаса и один из резерва.
    const reserve=Object.values(daily.trophies).filter(free)
    return pool.concat(reserve.slice(0,needed-pool.length))
  }
  return pool
}
const personalLoot=s=>eventRelics(s,1,true)
function heroBrews(s){
  return potionPool(s).filter(id=>POTIONS[id].hero===s.hero&&POTIONS[id].rarity!=='common')
}
const bossGifts=s=>keys(RELICS).filter(id=>RELICS[id].tier==='boss'&&!obtained(s,id))
export function canChoose(s,index){
  if(s.phase!=='event'||s.event.outcome!==null)return false
  const option=EVENTS[s.event.id].options[index]
  if(!option||option.hero&&option.hero!==s.hero)return false
  const targets=eventTargets(s,index)
  if(targets){
    if(targets.indices.length<targets.count||targets.drink&&!targets.potionIndices.length)return false
    if(['cull','cleanse','cleanbad'].includes(targets.kind)&&s.deck.length<=targets.count)return false
  }
  // Никакая из случайных веток не должна приводить к невозможной оплате или переполнению пояса.
  return option.effect.split('|').every(path=>{
    const route=steps(path)
    let slots=s.potions.length
    for(const [k] of route){
      if(k==='drink'&&--slots<0)return false
      if((k==='potion'||k==='brew')&&++slots>potionSlots(s))return false
    }
    return route.every(([k,n])=>{
      switch(k){
        case 'pay':return s.gold>=n
        case 'forge':return s.deck.filter(c=>!c.gold).length>=n
        case 'trim':return s.deck.length>1&&s.deck.some(startCard)
        case 'purge':return s.deck.length>1&&s.deck.some(c=>removable(c)&&bad(c.id))
        case 'specialize':return !!targets?.builds.length
        case 'classloot':return personalLoot(s).length>0||s.mode==='endless'&&!newRelic(s,()=>0)
        case 'twin':return s.mode==='endless'||eventRelics(s,2).length>=2
        case 'challenge':case 'relic':return s.mode==='endless'||!!newRelic(s,()=>0)
        case 'bossgift':return own(s,HEROES[s.hero].relic)&&bossGifts(s).length>0
        default:return true
      }
    })
  })
}
function addEventCard(s,loot,notes,card){
  s.deck.push(card)
  loot.push(cardChange(card,'added'))
  notes.push('Карта: '+CARDS[card.id].name+(card.gold?' ★':''))
}
function enrolGladiator(s,challenge,notes,loot){
  const last=s.history.at(-1)
  if(last?.type==='event')last.gladiator=true
  if(challenge)s.event.challenge={notes,loot}
  s.event.spent={relics:s.relics.slice(),potions:s.potions.slice()}
  startBattle(s,{type:'fight',y:s.floor,gladiator:true},false)
  s.battle.gladiator=true
  const e=s.battle.enemies[0]
  const wounds=e.maxHp-e.hp
  e.maxHp=Math.ceil(e.maxHp*.72)
  e.hp=Math.max(1,e.maxHp-wounds)
}
function winDuel(s,gold,r){
  const challenge=s.event.challenge
  const loot=challenge?.loot||[],notes=challenge?.notes||['Ставка −15 монет']
  notes.push(challenge?'Испытание пройдено':'Победа на арене','+'+gold+' монет за бой')
  for(const type of ['potion','relic']){
    const remaining=s[type+'s'].slice()
    for(const id of s.event.spent[type+'s']){
      const i=remaining.indexOf(id)
      if(i<0)loot.push({type,id,change:'removed'})
      else remaining.splice(i,1)
    }
  }
  delete s.event.spent
  if(challenge){
    delete s.event.challenge
    const card=pick(pool(s,'rare').filter(c=>c.hero===s.hero),r)
    addEventCard(s,loot,notes,fresh(card.id))
    const relic=newRelic(s,r)
    if(relic){getRelic(s,relic,loot);notes.push('Реликвия: '+RELICS[relic].name)}
    else notes.push(infinityShard(s))
  }else for(const c of shuffle(pool(s,'rare'),r).slice(0,2))addEventCard(s,loot,notes,fresh(c.id))
  s.battle=null
  s.event.loot=loot
  s.event.outcome=notes.join(' · ')
  s.phase='event'
  fx('victory')
}
function choose(s,index,{targets:requested,potionIndex,build}){
  need(canChoose(s,index))
  const spec=eventTargets(s,index)
  const indices=requested??(spec?spec.indices.slice(0,spec.count):[])
  need(Array.isArray(indices)&&indices.length===(spec?.count||0)&&new Set(indices).size===indices.length&&
    indices.every(i=>spec.indices.includes(i)),'Выберите подходящие карты')
  // Проверка всего обмена до списания золота или зелья. Старые клиенты
  // без указателя пояса и ветки получают допустимый первый вариант.
  if(spec?.drink){
    if(potionIndex===undefined)potionIndex=spec.potionIndices[0]
    need(spec.potionIndices.includes(potionIndex),'Выберите зелье с доступной доплатой')
  }
  if(spec?.builds){
    build??=spec.builds[0]
    need(spec.builds.includes(build),'Выберите направление своего героя')
  }
  const chosen=indices.map(i=>s.deck[i])
  const r=rng(s,'resolve'+index)
  const notes=[],loot=[]
  const def=eventQuote(s,index,indices,potionIndex)
  let rescued=false
  for(const [k,n] of steps(pick(def.effect.split('|'),rng(s,'choice'+index)))){
    if(!k){notes.push('Вы продолжили путь.');continue}
    if(k==='duel'||k==='challenge'){enrolGladiator(s,k==='challenge',notes,loot);return}
    if(k==='pay'){s.gold-=n;notes.push('−'+n+' монет')}
    else if(k==='cash'){earn(s,n);notes.push('+'+n+' '+form(n,'монета','монеты','монет'))}
    else if(k==='hurt'){
      if(rescued)continue
      notes.push('−'+Math.min(n,s.hp)+' здоровья')
      if(hurt(s,n,'event')){
        rescued=true
        notes.push('Заговорённая кость спасла вас от гибели! +'+s.hp+' ХП')
        loot.push({type:'relic',id:'bone',change:'removed'})
      }
      if(!s.hp){finish(s,false);return}
    }
    else if(k==='heal'){const old=s.hp;heal(s,n);notes.push('Лечение: '+(s.hp-old))}
    else if(k==='max'){s.maxHp+=n;heal(s,n);notes.push('+'+n+' к максимуму здоровья')}
    else if(k==='forge'){notes.push('Улучшено: '+upgrade(s,n,r,loot).join(', '))}
    else if(k==='drink'){
      const [id]=s.potions.splice(potionIndex,1)
      loot.push({type:'potion',id,change:'removed'})
      notes.push('Отдано: '+POTIONS[id].name)
    }else if(k==='specialize'){
      const basic=chosen[0],slot=s.deck.indexOf(basic)
      const next=pick(branchCards(s).filter(c=>c.build===build),r)
      s.deck[slot]=fresh(next.id,basic.gold)
      loot.push(cardChange(basic,'removed'),cardChange(s.deck[slot],'added'))
      notes.push(CARDS[basic.id].name+' → '+next.name+(basic.gold?' ★':''))
    }else if(k==='twin'){
      const pair=shuffle(eventRelics(s,2),r).slice(0,2)
      for(let j=pair.length;j<2;j++)notes.push(infinityShard(s))
      for(const id of pair){
        getRelic(s,id,loot);notes.push('Реликвия: '+RELICS[id].name)
      }
      addEventCard(s,loot,notes,fresh(pick(['scam','debt'],r)))
    }else if(k==='temper'||k==='upgrade'){
      for(const c of chosen){c.gold=true;loot.push(cardChange(c,'upgraded'))}
      notes.push('Улучшено: '+chosen.map(c=>CARDS[c.id].name).join(', '))
    }else if(k==='copy'||k==='goldcopy'){
      for(const c of chosen)addEventCard(s,loot,notes,fresh(c.id,k==='goldcopy'||c.gold))
    }else if(['trim','purge','convert','cleanse','cleanbad','cull'].includes(k)){
      const selected=['trim','purge'].includes(k)?[pick(s.deck.filter(c=>k==='trim'?startCard(c):removable(c)&&bad(c.id)),r)]:chosen
      for(const c of selected){
        removeDeckCard(s,s.deck.indexOf(c))
        loot.push(cardChange(c,'removed'))
        notes.push('Удалено: '+CARDS[c.id].name)
      }
      if(k==='convert'){
        const banned=selected.map(c=>c.id)
        const replacements=shuffle(pool(s,'rare').filter(c=>!banned.includes(c.id)),r).slice(0,n)
        for(const c of replacements)addEventCard(s,loot,notes,fresh(c.id))
      }
    }else if(k==='potion'||k==='brew'){
      const id=pick(k==='brew'?heroBrews(s):potionPool(s),r)
      s.potions.push(id)
      loot.push({type:'potion',id,change:'added'})
      notes.push('Зелье: '+POTIONS[id].name)
    }else if(k==='relic'||k==='bossgift'||k==='classloot'){
      const id=k==='bossgift'?pick(bossGifts(s),r):k==='classloot'?pick(personalLoot(s),r):newRelic(s,r)
      if(!id&&s.mode==='endless'){notes.push(infinityShard(s));continue}
      if(k==='bossgift'){
        const old=HEROES[s.hero].relic
        removeRelic(s,old)
        loot.push({type:'relic',id:old,change:'removed'})
        notes.push('Обмен: '+RELICS[old].name)
      }
      getRelic(s,id,loot);notes.push('Реликвия: '+RELICS[id].name)
    }else{
      const gold=k.startsWith('gild')
      const byType=k==='skill'||k==='attack'
      const picks=CARDS[k]?[]:byType?pool(s,def.rarity||'rare').filter(c=>c.type===k):pool(s,k.replace(/^gild/,''))
      const alternatives=def.rarity?picks.filter(c=>!chosen.some(d=>d.id===c.id)):picks
      const id=CARDS[k]?k:pick(alternatives.length?alternatives:picks,r).id
      addEventCard(s,loot,notes,fresh(id,def.gold??gold))
    }
  }
  s.event.loot=loot
  s.event.outcome=notes.join(' · ')
}
export function canShard(s,kind=s.phase){
  if(s.mode==='endless'||s.shards?.includes(kind)||s.act>3)return false
  if(kind==='elite')return s.phase==='map'
  return s.phase===kind&&(kind==='rest'||kind==='shop'&&s.gold>=shardPrice(s))
}
function collectShard(s,kind){
  s.shards??=[]
  s.shards.push(kind)
  fx('shard','hero',1,kind)
}
function claimShard(s){
  need(canShard(s),'Осколок недоступен')
  const kind=s.phase
  if(kind==='shop'){const price=shardPrice(s);s.gold-=price;fx('gold','hero',-price)}
  collectShard(s,kind)
  if(kind==='rest')returnMap(s)
}
function visit(s,id,empowered=false){
  const n=available(s).find(node=>node.id===id)
  need(n,'Клетка недоступна')
  need(typeof empowered==='boolean'&&(!empowered||n.type==='elite'&&canShard(s,'elite')),'Эта битва не может быть усилена')
  const entry={id,type:n.type}
  if(empowered)entry.empowered=true
  s.path.push(id);s.history.push(entry);s.floor=n.y;s.totalFloor++
  if(n.type==='shop')visitShop(s)
  else if(n.type==='event')visitEvent(s)
  else if(n.type==='rest')s.phase='rest'
  else startBattle(s,n,empowered)
}
export function restAmount(s){
  const percent=(own(s,'pillow')?45:30)-(rule(s,'camp')?10:0)
  return Math.ceil(s.maxHp*percent/100)
}
function rest(s,index){
  if(index===undefined){
    trigger(s,'pillow');heal(s,restAmount(s))
  }else{
    const c=s.deck[index]
    need(c&&!c.gold,'Выберите обычную карту')
    c.gold=true
  }
  if(trigger(s,'kettle'))heal(s,6)
  if(trigger(s,'trailTent'))earn(s,28)
  returnMap(s)
}
export function act(s,a){
  effects=[]
  need(s.phase!=='result')
  const i=a.index
  if(i!==undefined)need(Number.isInteger(i)&&i>=0)
  if(a.target!==undefined&&a.target!==null)need(Number.isInteger(a.target)&&a.target>=0)
  if(a.type==='surrender'){finish(s,false);return effects}
  if(a.type==='shard'){claimShard(s);return effects}
  if(a.type==='discardPotion'){
    need(s.potions[i]);s.potions.splice(i,1)
    if(s.reward?.lostPotion){
      s.potions.push(s.reward.lostPotion);s.reward.potion=s.reward.lostPotion;s.reward.lostPotion=null
    }
    return effects
  }
  switch(s.phase){
    case 'interlude':
      need(s.mode==='endless'&&(a.type==='exit'||a.type==='climb'))
      if(a.type==='exit')finish(s,true)
      else climb(s)
      break
    case 'gift':need(a.type==='gift');takeRoadGift(s,i);break
    case 'accessory':need(a.type==='accessory');takeAccessory(s,i);break
    case 'map':need(a.type==='node');visit(s,a.id,a.empowered);break
    case 'battle':
      if(a.type==='play')play(s,i,a.target,a.spirit,a.choice)
      else if(a.type==='potion')potion(s,i,a.target,a.choice)
      else{need(a.type==='end');endTurn(s)}
      if(!s.hp)finish(s,false)
      else if(!alive(s).length)victory(s)
      break
    case 'reward':
      if(a.type==='take'){
        need(s.reward.cards[i]);s.deck.push(s.reward.cards[i])
      }else need(a.type==='leave')
      returnMap(s);break
    case 'rest':
      need(a.type==='rest'||(a.type==='forge'&&s.deck[i]))
      rest(s,a.type==='rest'?undefined:i);break
    case 'shop':
      if(a.type==='leave')returnMap(s)
      else if(a.type==='freeze')freeze(s,i)
      else if(a.type==='reroll')reroll(s)
      else if(a.type==='buy')buy(s,i)
      else{
        need(a.type==='remove'&&s.shop.removal!==null&&s.gold>=s.shop.removal&&removable(s.deck[i])&&s.deck.length>1)
        s.gold-=s.shop.removal;fx('gold','hero',-s.shop.removal);s.shop.removal=null
        s.removals++;removeDeckCard(s,i)
      }
      break
    case 'event':
      if(a.type==='continue'){need(s.event.outcome!==null);returnMap(s)}
      else{need(a.type==='choose');choose(s,i,a)}
      break
    default:throw new Error('Неизвестный этап забега')
  }
  return effects
}
