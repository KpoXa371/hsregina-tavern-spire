// Монеты Лавки живут в походе, Дублоны и заряженные орудия — только в бою.
const cargo=['hiddenStash','flareGun','spareDagger','sparePlanks']
export const coin=n=>n+' '+(n%100>=11&&n%100<=14?'Дублонов':n%10===1?'Дублон':n%10>=2&&n%10<=4?'Дублона':'Дублонов')
const caliber=b=>7+(b.status.salvo||0)
export const trophyGold=b=>Math.min(12,Math.floor((b.earnedDoubloons||0)/3))
export const powderDamage=(b,mult=1)=>5*(b.kegs||0)*mult
export const pirateStrikes=['paidShot','scatterShot','spentShot','salvoWave','flurry','plank','twinHooks','kegImpact']
export const pirateArea=['scatterShot','spentShot','salvoWave']
export const pirateDefenses=['flagGuard','paidArmor']

// Число Дублонов, которое реально можно и нужно заплатить за один эффект.
// Покупка не списывает деньги за ящики, которые не поместятся в руку.
export function payment(b,k,n){
 const coins=b.doubloons||0
 switch(k){
  case 'paidShot':case 'scatterShot':case 'paidArmor':return Math.min(coins,3)
  case 'smuggling':case 'goldMarket':return Math.max(0,Math.min(coins,n,10-b.hand.length))
  case 'bribeCrew':case 'buyShield':return coins>=2?2:0
  case 'fireGuns':return Math.min(Math.floor(coins/2),n)*2
  default:return 0
 }
}
export function pirateBonus(b,k){
 switch(k){
  case 'paidShot':case 'paidArmor':return 3*payment(b,k)
  case 'scatterShot':return 2*payment(b,k)
  case 'spentShot':return b.spentDoubloons||0
  case 'salvoWave':return 5*(b.salvos||0)
  case 'flagGuard':return 3*(b.salvos||0)
  case 'twinHooks':return 3*b.attacks
  case 'kegImpact':return 4*(b.kegs||0)
  default:return 0
 }
}
export function pirateText(k,n,b){
 switch(k){
  case 'doubloons':return '+'+coin(n)
  case 'smuggling':return n===1?'Купите Контрабанду за 1 Дублон':'Купите до двух карт Контрабанды по 1 Дублону'
  case 'goldMarket':return 'Купите до '+n+' карт Контрабанды ★ по 1 Дублону'
  case 'bribeCrew':return 'За 2 Дублона ещё +1 энергия'
  case 'cashback':return 'Первая покупка в ход даёт 1 энергию и добор '+n
  case 'plunder':return 'Первая атака хода даёт ещё '+coin(n)
  case 'paidShot':return n+' урона. Потратьте до 3 Дублонов на +3 за каждый'
  case 'stripArmor':return 'Снять до '+n+' блока цели'
  case 'scatterShot':return 'Всем '+n+' урона. Потратьте до 3 Дублонов на +2 всем за каждый'
  case 'fireGuns':return n===1?'Залп за 2 Дублона':'До двух залпов по 2 Дублона'
  case 'salvo':return 'Залпы наносят на '+n+' больше'
  case 'spentShot':return 'Всем '+n+' урона и по 1 за каждый потраченный в бою Дублон'
  case 'paidArmor':return n+' блока. Потратьте до 3 Дублонов на +3 за каждый'
  case 'salvoWave':return 'Всем '+n+' урона и ещё по 5 за каждый залп'
  case 'seize':return 'Украсть до '+n+' блока'
  case 'flurry':return 'Три удара по '+n
  case 'disarm':return 'Украсть до '+n+' Силы'
  case 'raid':return 'Каждая вторая атака хода даёт '+n+' Силы'
  case 'plank':return n+' урона. Вдвое больше по Слабости или Уязвимости'
  case 'twinHooks':return 'Два удара по '+n+'. Каждый на 3 сильнее за атаку этого хода'
  case 'kegs':return (n===1?'1 бочка бьёт':n+' бочки бьют')+' всех на '+5*n+' в конце хода'
  case 'detonate':return b?.kegs?'Взрыв бочек на '+powderDamage(b,n)+' всем':'Взорвите все бочки с уроном ×'+n
  case 'kegFuse':return 'Первый навык хода даёт '+(n===1?'бочку':n+' бочки')
  case 'flagGuard':return n+' блока и ещё 3 за каждый залп'
  case 'buyShield':return 'За 2 Дублона получите Божественный щит'
  case 'flagship':return 'Сразу и в начале хода получите '+n+' бочки'
  case 'kegImpact':return n+' урона и ещё 4 за бочку'
  case 'bulwark':return 'Каждый залп даёт '+n+' блока'
 }
}

export function pirateRules({fx,add,dec,block,draw,give,trigger,aoe,log,shuffle,cycleRand}){
 function gain(b,n){
  if(!n)return
  b.doubloons=(b.doubloons||0)+n
  b.earnedDoubloons=(b.earnedDoubloons||0)+n
  fx('doubloons','hero',n)
 }
 function barrels(b,n){
  if(!n)return
  b.kegs=(b.kegs||0)+n
  fx('kegs','hero',n)
 }
 function salvo(s){
  const b=s.battle,n=caliber(b)
  b.salvos=(b.salvos||0)+1
  fx('salvo','hero',n)
  aoe(s,n)
  if(b.status.bulwark)block(s,b.status.bulwark)
  if(trigger(s,'brassFuse'))barrels(b,1)
  log(s,'Бортовой залп · '+n+' урона всем')
 }
 function spend(s,k,n){
  const b=s.battle,paid=payment(b,k,n)
  if(paid){
   b.doubloons-=paid
   fx('doubloons','hero',-paid)
   if(b.compassTurn!==b.turn&&trigger(s,'tideCompass')){
    b.compassTurn=b.turn
    block(s,3)
   }
   const progress=(b.spentDoubloons||0)%4+paid
   b.spentDoubloons=(b.spentDoubloons||0)+paid
   for(let i=4;i<=progress;i+=4)salvo(s)
  }
  return paid
 }
 function detonate(s,mult=1){
  const b=s.battle,damage=powderDamage(b,mult)
  if(!damage)return
  const n=b.kegs
  b.kegs=0
  fx('detonate','hero',damage)
  aoe(s,damage)
  if(trigger(s,'anchorChain'))block(s,3*n)
  log(s,'Взрыв бочек · '+damage+' урона всем')
 }
 function supply(s,n,gold){
  for(const id of shuffle([...cargo],cycleRand(s)).slice(0,n))give(s,{id,gold,temp:true})
 }
 function purchase(s,k,n){
  const count=spend(s,k,n)
  if(!count)return
  const b=s.battle
  supply(s,count,k==='goldMarket')
  if(b.boughtTurn===b.turn)return
  b.boughtTurn=b.turn
  if(trigger(s,'silverScale')){
   gain(b,1)
   draw(s,1)
  }
  if(b.status.cashback){
   b.energy++
   draw(s,b.status.cashback)
  }
 }
 function init(s){
  const b=s.battle
  Object.assign(b,{doubloons:0,earnedDoubloons:0,spentDoubloons:0,kegs:0,salvos:0})
  if(s.act>1)add(b.status,'salvo',6*(s.act-1))
  if(trigger(s,'tideCompass'))gain(b,2)
  if(trigger(s,'tinSpyglass'))supply(s,1,true)
  if(trigger(s,'admiralHat'))add(b.status,'salvo',5)
 }
 function afterCard(s,type){
  const b=s.battle,p=b.status
  if(type==='attack'){
   if(b.attacks===1)gain(b,1+(p.plunder||0)+Number(trigger(s,'redSash')))
   if(b.attacks===2&&trigger(s,'pirateHook'))block(s,5)
   if(p.raid&&b.attacks%2===0)add(p,'str',p.raid)
  }
  if(type==='skill'&&b.skills===1)barrels(b,p.kegFuse)
 }
 function apply(s,k,n,t){
  const b=s.battle
  switch(k){
   case 'doubloons':gain(b,n);break
   case 'smuggling':case 'goldMarket':purchase(s,k,n);break
   case 'bribeCrew':if(spend(s,k,n))b.energy+=n;break
   case 'fireGuns':{
    const shots=spend(s,k,n)/2
    for(let i=0;i<shots;i++)salvo(s)
    break
   }
   case 'seize':case 'stripArmor':{
    const removed=Math.min(t?.block||0,n)
    if(removed){
     t.block-=removed
     fx('block',b.enemies.indexOf(t),-removed).block=t.block
     if(k==='seize')block(s,removed)
    }
    break
   }
   case 'disarm':{
    const stolen=Math.min(t?.status?.str||0,n)
    if(stolen){dec(t.status,'str',stolen);add(b.status,'str',stolen)}
    break
   }
   case 'kegs':barrels(b,n);break
   case 'detonate':detonate(s,n);break
   case 'buyShield':
    if(spend(s,k,n)){add(b.status,'shield',1);fx('divine','hero',1)}
    break
   case 'flagship':barrels(b,n);add(b.status,'flagship',n);break
   default:return false
  }
  return true
 }
 function drink(s,id){
  const b=s.battle
  if(id==='seaRum'){gain(b,4);block(s,8)}
  if(id==='blackPowder'){barrels(b,3);detonate(s,2)}
  if(id==='liquidGold'){gain(b,4);b.energy++;purchase(s,'goldMarket',3)}
 }
 return {init,apply,afterCard,spend,detonate,drink,barrels}
}

// Общая цена всех повторов. Игра и подсказка используют одну проверку кошелька.
export function quote(s,c,steps,passes){
 const b=s.battle
 const item=steps.find(([op])=>['paidShot','paidArmor','scatterShot','smuggling','goldMarket','bribeCrew','buyShield','fireGuns'].includes(op))
 if(!item)return
 const [k,n]=item
 const market=k==='smuggling'||k==='goldMarket'
 const wallet={doubloons:b.doubloons,hand:{length:b.hand.length-Number(b.hand.includes(c))}}
 const first=b.boughtTurn!==b.turn
 const refund=first&&s.relics.includes('silverScale')
 let cost=0
 for(let i=0;i<passes;i++){
  const due=payment(wallet,k,n)
  if(due===0)break
  wallet.doubloons-=due
  cost+=due
  if(market){
   wallet.hand.length+=due
   if(!i&&first){
    if(refund)wallet.doubloons++
    wallet.hand.length+=(refund?1:0)+(b.status.cashback||0)
   }
  }
 }
 const shots=Math.floor(((b.spentDoubloons||0)%4+cost)/4)+(k==='fireGuns'?cost/2:0)
 const shield=k==='buyShield'
 const powers=!!cost&&market&&first
 const returnCards=powers?(refund?1:0)+(b.status.cashback||0):0
 return {k,cost,market,shield,shots,damage:caliber(b),cards:returnCards,
         refund:powers&&refund,energy:k==='bribeCrew'?cost/2:Number(!!(powers&&b.status.cashback)),
         block:(cost&&b.compassTurn!==b.turn&&s.relics.includes('tideCompass')?3:0)+shots*(b.status.bulwark||0)}
}

// Веер показывает текущее значение первого удара. В нижней панели остаются
// отдельные суммы повторов, эффекты реликвий и урон дополнительных залпов.
export function pirateBrief(c,b,steps,values,invoice,sash=false){
 const n=steps[0][1],m=steps[1]?.[1]
 const live=(i=0)=>{
  const raw=steps[i][1],value=values[i]?.[0]??raw
  return {text:String(value),change:Math.sign(value-raw)}
 }
 const line=(...parts)=>parts.map(v=>typeof v==='object'?v:{text:String(v),change:0})
 const count=invoice?.cost||0
 const guns=invoice?.shots||0
 const price=count?' за '+coin(count):''
 const barrels=n===1?'1 бочка':n+' бочки'
 const first=!b.attacks?1+(b.status.plunder||0)+Number(sash):0
 switch(c.id){
  case 'pirateStrike':return line(live(),' урона',first?'. +'+coin(first):'')
  case 'pirateGuard':return line(live(),' блока')
  case 'prizeRaid':return line(live(),' урона. +',coin(m+first))
  case 'pocketMarket':return line(live(),' блока. Контрабанда',price||' за Дублоны')
  case 'bribe':return line('Добор ',n,'. За 2 Дублона +1 энергия')
  case 'treasureChart':case 'rumTrade':case 'hiddenStash':return line('+',coin(n),'. Добор ',m)
  case 'quartermaster':return line('Первая покупка в ход даёт 1⚡ и добор ',n)
  case 'luckyPurse':return line('За первую атаку хода +',coin(n))
  case 'smugglersCove':return line('До ',n,' карт Контрабанды ★ по 1 Дублону')
  case 'roundShot':return line(live(),' урона',price,guns?'. Залп':'')
  case 'chainShot':return line('Снять до ',n,' блока. ',live(1),' урона')
  case 'grapeshot':return line('Всем ',live(),' урона',price,guns?'. Залп':'')
  case 'powderCharge':return line('Всем ',live(),' урона. ',guns>1?guns+(guns>=5?' залпов':' залпа'):'Залп',price||' за 2 Дублона')
  case 'guncrew':return line('Залпы сильнее на ',n,'. +',coin(m))
  case 'mortarVolley':return line('Всем ',live(),' урона с учётом трат')
  case 'ironclad':return line(live(),' блока',price,guns?'. Залп':'')
  case 'seaStorm':return line('Всем ',live(),' урона. +5 за залп')
  case 'flareGun':return line('Всем ',live(),' урона и Слабость ',m)
  case 'hookSwipe':return line('Украсть до ',n,' блока. ',live(1),' урона')
  case 'cutlassDance':return line('Три удара по ',live())
  case 'ropeSwing':return line(live(),' урона. Добор ',m)
  case 'deckDuel':return line('Украсть до ',n,' Силы. ',live(1),' урона')
  case 'redFlag':return line('За каждую 2-ю атаку хода +',n,' Силы')
  case 'plankWalk':return line(live(),' урона. ×2 по слабым или уязвимым')
  case 'boardingParty':return line('Два удара по ',live(),'. +3 за атаку хода')
  case 'captainsMark':return line('Слабость ',n,', Уязвимость ',m,'. +2 Дублона')
  case 'spareDagger':return line('Два удара по ',live())
  case 'powderKeg':return line(live(1),' блока. ',barrels,' на ',5*n,' всем')
  case 'fireTrail':return line(live(),' урона. ',b.kegs?'Взрыв на '+powderDamage(b,m)+' всем':'Взрыв бочек ×'+m)
  case 'signalFlags':return line('За первый навык хода +',barrels)
  case 'deckArmor':return line(live(),' блока. +3 за залп')
  case 'repairCrew':return line(live(),' блока. Щит за 2 Дублона')
  case 'goldenFleet':return line(barrels,' сразу и каждый ход')
  case 'barrelRoll':return line('1 бочка. ',live(1),' урона с учётом бочек')
  case 'admiralOrder':return line('Каждый залп даёт ',n,' блока')
  case 'sparePlanks':return line(live(),' блока и 1 бочка')
 }
}
