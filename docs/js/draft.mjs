import {CARDS,HEROES} from './content.mjs'
import {cardBranches,heroBuilds,relicBranches} from './synergy.mjs'

// В колоде новые карты добавляются с конца. В старом сохранении без отметок
// первую копию именной карты из начальной колоды считаем стартовой.
export function startingSlots(s){
  if(s.starterSlots)return s.starterSlots
  const slots={}
  for(const id of HEROES[s.hero].deck){
    if(CARDS[id].basic)continue
    const slot=s.deck.findIndex((c,i)=>c.id===id&&!slots[i])
    if(slot>=0)slots[slot]=id
  }
  return slots
}

export function removeDeckCard(s,index){
  const remaining={}
  for(const [key,id] of Object.entries(startingSlots(s))){
    const i=Number(key)
    if(i!==index&&s.deck[i]?.id===id)remaining[i>index?i-1:i]=id
  }
  s.starterSlots=remaining
  s.deck.splice(index,1)
}

function analyze(s){
  const branches=heroBuilds[s.hero],starts=startingSlots(s)
  const score={},picks={},relics=new Set(),copies=new Map()
  for(const k of branches)score[k]=picks[k]=0
  // Считаем в сотых долях, чтобы равные сборки не различались из-за порядка сложения.
  s.deck.forEach((c,i)=>{
    if(CARDS[c.id]?.basic)return
    copies.set(c.id,(copies.get(c.id)||0)+1)
    const starter=starts[i]===c.id
    for(const k of cardBranches(c.id,s.hero)){
      score[k]+=starter?35:c.gold||c.triplet?140:100
      if(!starter)picks[k]++
    }
  })
  for(const id of new Set(s.relics)){
    if(id===HEROES[s.hero].relic)continue
    for(const k of relicBranches(id,s.hero)){
      score[k]+=150
      relics.add(k)
    }
  }
  for(const k of branches)score[k]/=100
  return {score,picks,copies,relics}
}
export const buildAffinity=s=>analyze(s).score

// Коэффициенты применяются к веткам, а не к редкости или шансу золотой карты.
export function draftWeights(s){
  const {score,picks,copies,relics}=analyze(s)
  const active=heroBuilds[s.hero].filter(k=>score[k]>=2)
    .sort((a,b)=>score[b]-score[a]||picks[b]-picks[a]).slice(0,2)
  const supported=active.some(k=>picks[k]>=2)
  const factors={}
  for(const k of heroBuilds[s.hero]){
    factors[k]=active.includes(k)?Math.min(2.8,2+.5*(score[k]-2)):
      active.length&&s.act>=2&&!picks[k]&&!relics.has(k) ? .6 : 1
  }
  const matches=c=>cardBranches(c.id,s.hero).some(k=>active.includes(k))
  function weight(c){
    const keys=cardBranches(c.id,s.hero)
    const base=keys.length?Math.max(...keys.map(k=>factors[k])):1
    return base*(s.hero!=='keeper'&&copies.get(c.id)>=2 ? .55 : 1)
  }
  return {score,active,factors,supported,matches,weight}
}

export function weightedPick(group,weightFn,r){
  const weights=group.map(weightFn)
  let roll=r()*weights.reduce((sum,w)=>sum+w,0)
  for(let i=0;i<group.length;i++){
    roll-=weights[i]
    if(roll<0)return group[i]
  }
  return group.at(-1)
}

// Веткам с разным числом карт одной редкости выделяем одинаковый суммарный
// вес до учёта сборки. Гибрид делит свой исходный голос между ветками.
function withinTier(group,hero,profile){
  const mass={}
  let count=0
  for(const c of group){
    const links=cardBranches(c.id,hero)
    if(links.length)count++
    for(const key of links)mass[key]=(mass[key]||0)+1/links.length
  }
  const share=count/(Object.keys(mass).length||1)
  return c=>{
    const links=cardBranches(c.id,hero)
    let base=0
    for(const key of links)base+=share/mass[key]/links.length
    return (base||1)*profile.weight(c)
  }
}

// Вероятности в промилле. Порядок в строке — обычная, редкая, эпическая, легендарная.
// Отдельно выбираем редкость каждого слота и только затем учитываем колоду.
const fightRates=[[600,315,80,5],[500,360,130,10],[420,395,170,15]]
const affordable=[[670,330,0,0],[580,420,0,0],[480,520,0,0]]
const upgrade=[[0,700,300,0],[0,620,380,0],[0,550,450,0]]
const premium=[0,0,880,120]
function slotRarity(source,act,index,roll){
  if(source==='boss')return 'legendary'
  const a=Math.min(3,act)-1
  const [common,rare,,legendary]=source==='shop'?
    (index<2?affordable[a]:index<4?upgrade[a]:premium):fightRates[a]
  const n=roll*1000
  if(n<legendary)return 'legendary'
  if(n<1000-common-rare)return 'epic'
  return n<1000-common?'rare':'common'
}

export function offerSlots(source,act,n,r,group){
  // Один бросок редкости и один бросок карты на место, включая награду босса.
  if(!n)return []
  const slots=Array.from({length:n},()=>({tier:r(),roll:r()}))
  if(source!=='elite')return slots.map(({tier,roll},i)=>({group:group(slotRarity(source,act,i,tier)),roll}))
  // Гарантированная карта входит в общие 35% старших редкостей.
  // Равномерно выбираем её позицию и оставляем дробную часть для первого броска.
  // Для остальных мест вычитаем гарантию из ожидаемого количества таких карт.
  const pick=slots[0].tier*n,guaranteed=Math.floor(pick)
  slots[0].tier=pick-guaranteed
  return slots.map(({tier,roll},i)=>{
    const high=i===guaranteed?1:Math.max(0,(.35*n-1)/(n-1))
    const legendary=n>=3?high*3/35:high*.03*n
    const rarity=tier<legendary?'legendary':tier<high?'epic':
      tier<high+(1-high)*55/65?'rare':'common'
    return {group:group(rarity),roll}
  })
}

// До первой добавленной карты ветки в Забеге дня предложения общие.
// Ни бесплатный аксессуар, ни порядок стартовой колоды не должны их менять.
function offerProfile(s){
  if(s.mode==='daily'){
    const initial=Object.values(startingSlots(s))
    const invested=s.deck.some(c=>{
      if(!cardBranches(c.id,s.hero).length)return false
      const slot=initial.indexOf(c.id)
      if(slot<0)return true
      initial.splice(slot,1)
      return false
    })
    if(!invested)return {active:[],supported:false,matches:()=>false,weight:()=>1}
  }
  return draftWeights(s)
}

// Слот поддержки резервируется в последней подходящей редкости. Если сборка
// уже попала в предыдущий слот, этот выбор тоже остаётся свободным.
export function selectOffers(s,slots,fallback,guarantee,source='fight'){
  const profile=offerProfile(s),seen=new Set(),offers=[]
  const reserved=guarantee&&(profile.supported||source==='boss'&&profile.active.length)?
    slots.findLastIndex(({group})=>group.some(profile.matches)):-1
  let matched=false
  for(const [i,{group,roll}] of slots.entries()){
    const unused=c=>!seen.has(c.id)
    let choices=group.filter(unused)
    if(!choices.length)choices=fallback.filter(unused)
    if(!choices.length)continue
    const weights=withinTier(choices,s.hero,profile)
    if(i===reserved&&!matched)choices=choices.filter(profile.matches)
    const card=weightedPick(choices,weights,()=>roll)
    offers.push(card)
    seen.add(card.id)
    matched||=profile.matches(card)
  }
  return offers
}
