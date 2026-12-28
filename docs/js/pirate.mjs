import {gainEnergy} from './combat-limits.mjs'
import {form} from './words.mjs'

// Монеты Лавки живут в походе, Дублоны и заряженные орудия — только в бою.
const cargo=['hiddenStash','flareGun','spareDagger','sparePlanks']
export const coin=n=>n+' '+form(n,'Дублон','Дублона','Дублонов')
const cards=n=>n+' '+form(n,'карту','карты','карт')
const barrels=n=>n+' '+form(n,'бочку','бочки','бочек')
const shots=n=>n+' '+form(n,'залп','залпа','залпов')
const caliber=b=>7+(b.status.salvo||0)
const salvoGuard=number=>Math.min(8,2*(number-3))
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
  case 'doubloons':return 'Даёт '+coin(n)
  case 'smuggling':case 'goldMarket':{
   if(b&&!b.doubloons)return 'Для покупки Контрабанды нужен Дублон'
   if(n===1)return 'Тратит 1 Дублон на случайную карту Контрабанды. Её можно сыграть бесплатно'
   return 'Покупает до '+n+' случайных карт Контрабанды'+(k==='goldMarket'?' ★':'')+' по 1 Дублону. Каждую можно сыграть бесплатно'
  }
  case 'bribeCrew':return b&&b.doubloons<2?'Для дополнительной энергии нужно 2 Дублона':'Если есть 2 Дублона, меняет их на 1 энергию'
  case 'cashback':return 'При первой покупке Контрабанды за ход вы получаете 1 энергию и берёте '+cards(n)
  case 'plunder':return 'Первая атака каждого хода приносит ещё '+coin(n)
  case 'paidShot':return n+' урона. Тратит до 3 Дублонов и добавляет по 3 урона за каждый'
  case 'stripArmor':return 'Снимает у врага до '+n+' Блока'
  case 'scatterShot':return 'Всем по '+n+' урона. Тратит до 3 Дублонов. Каждый добавляет по 2 урона всем врагам'
  case 'fireGuns':
   if(b&&b.doubloons<2)return 'Для залпа нужно 2 Дублона'
   return n===1?'Если есть 2 Дублона, тратит их на Бортовой залп':'Даёт до '+n+' Бортовых залпов, тратя по 2 Дублона на каждый'
  case 'salvo':return 'Каждый Бортовой залп наносит на '+n+' урона больше'
  case 'spentShot':return 'Всем по '+n+' урона и ещё по 1 за каждый потраченный в этом бою Дублон'
  case 'paidArmor':return 'Даёт '+n+' Блока. Тратит до 3 Дублонов и добавляет по 3 Блока за каждый'
  case 'salvoWave':return 'Всем по '+n+' урона и ещё по 5 за каждый Бортовой залп с начала боя'
  case 'seize':return 'Крадёт у врага до '+n+' Блока'
  case 'flurry':return 'Наносит три удара по '+n+' урона'
  case 'disarm':return n===1?'Крадёт у врага 1 единицу Силы':'Крадёт у врага до '+n+' единиц Силы'
  case 'raid':return 'Каждая вторая атака за ход повышает вашу Силу на '+n
  case 'plank':return n+' урона. Если у врага есть Слабость или Уязвимость, удар вдвое сильнее'
  case 'twinHooks':return 'Два удара по '+n+' урона. Каждая предыдущая атака в этом ходу усиливает оба удара на 3'
  case 'kegs':return 'Даёт '+barrels(n)+'. В конце хода взрыв наносит всем врагам по 5 урона за бочку'
  case 'detonate':return b?.kegs?'Сразу взрывает все бочки и наносит каждому врагу '+powderDamage(b,n)+' урона':
    'Сразу взрывает все бочки и наносит всем врагам по '+5*n+' урона за бочку'
  case 'kegFuse':return 'Первый навык каждого хода даёт '+barrels(n)
  case 'flagGuard':return 'Даёт '+n+' Блока и ещё 3 за каждый Бортовой залп с начала боя'
  case 'buyShield':return b&&b.doubloons<2?'Для Божественного щита нужно 2 Дублона':'Если есть 2 Дублона, тратит их на Божественный щит'
  case 'flagship':return 'Даёт '+barrels(n)+' сразу и ещё столько же в начале каждого вашего хода'
  case 'kegImpact':return n+' урона и ещё 4 за каждую бочку'
  case 'bulwark':return 'Каждый Бортовой залп даёт вам '+n+' Блока'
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
  aoe(s,n,'salvo')
  if(b.salvos>3)block(s,salvoGuard(b.salvos))
  if(b.status.bulwark)block(s,b.status.bulwark)
  if(trigger(s,'brassFuse'))barrels(b,1)
  log(s,'Бортовой залп · '+n+' урона всем')
 }
 function spend(s,k,n,afterPayment){
  const b=s.battle,paid=payment(b,k,n)
  if(paid){
   b.doubloons-=paid
   fx('doubloons','hero',-paid)
   if(b.compassTurn!==b.turn&&trigger(s,'tideCompass')){
    b.compassTurn=b.turn
    block(s,3)
   }
   afterPayment?.()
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
  if(trigger(s,'anchorChain'))block(s,2*n)
  if(b.hornTurn!==b.turn&&trigger(s,'powderHorn')){
   b.hornTurn=b.turn
   gain(b,2)
  }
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
   gainEnergy(b)
   draw(s,b.status.cashback)
  }
 }
 function init(s){
  const b=s.battle
  Object.assign(b,{doubloons:0,earnedDoubloons:0,spentDoubloons:0,kegs:0,salvos:0})
  if(s.act>1)add(b.status,'salvo',8*(s.act-1))
  if(trigger(s,'tideCompass'))gain(b,2)
  if(trigger(s,'tinSpyglass'))supply(s,1,true)
  if(trigger(s,'admiralHat'))add(b.status,'salvo',8)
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
   case 'bribeCrew':if(spend(s,k,n))gainEnergy(b,n);break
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
  if(id==='liquidGold'){gain(b,4);gainEnergy(b);purchase(s,'goldMarket',3)}
 }
 return {init,apply,afterCard,spend,detonate,drink,barrels,gain}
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
 let block=(cost&&b.compassTurn!==b.turn&&s.relics.includes('tideCompass')?3:0)+shots*(b.status.bulwark||0)
 for(let i=1;i<=shots;i++)if(b.salvos+i>3)block+=salvoGuard(b.salvos+i)
 return {k,cost,market,shield,shots,damage:caliber(b),cards:returnCards,block,
         refund:powers&&refund,energy:k==='bribeCrew'?cost/2:Number(!!(powers&&b.status.cashback))}
}

// Веер показывает текущее значение первого удара. В нижней панели остаются
// отдельные суммы повторов, эффекты реликвий и урон дополнительных залпов.
export function pirateBrief(c,b,steps,values,invoice){
 const n=steps[0][1],m=steps[1]?.[1]
 const live=(i=0)=>{
  const raw=steps[i][1],value=values[i]?.[0]??raw
  return {text:String(value),change:Math.sign(value-raw)}
 }
 const line=(...parts)=>parts.map(v=>typeof v==='object'?v:{text:String(v),change:0})
 const count=invoice?.cost||0
 const guns=invoice?.shots||0
 const price=count?' за '+coin(count):''
 const gunsText=guns===1?'. Залп':guns?'. '+shots(guns):''
 switch(c.id){
  case 'pirateStrike':case 'prizeRaid':return line(live(),' урона')
  case 'pirateGuard':return line(live(),' Блока')
  case 'royalCache':case 'pocketMarket':return line('Блок ',live(),count?'. Контрабанда':'. Нет Дублона на Контрабанду',c.id==='royalCache'?' ★':'',count?price+', 0⚡':'')
  case 'bribe':return line('Добор ',n,count?'. +'+invoice.energy+'⚡'+price:'. Нет 2 Дублонов на +1⚡')
  case 'treasureChart':case 'rumTrade':case 'hiddenStash':return line('+',coin(n),'. Возьмите ',cards(m))
  case 'quartermaster':return line('За первую покупку в ход +1⚡ и ',n,form(n,' карта',' карты',' карт'))
  case 'luckyPurse':return line('За первую атаку хода +',coin(n))
  case 'smugglersCove':return line(count?'Контрабанда ★'+price+', 0⚡':'Нужен Дублон на Контрабанду ★')
  case 'silkCargo':return line('Бочки ×',n,count?'. Карты ★'+price+', 0⚡':'. Контрабанда ★ без Дублонов недоступна')
  case 'shotChain':return line('Удар ',live(),guns?'. '+shots(guns)+price:'. Нет 2 Дублонов на залп')
  case 'pitchTorch':return line('Удар ',live(),b.kegs?'. Взрыв бочек всем на '+powderDamage(b,m):'. Нет бочек для взрыва')
  case 'roundShot':return line('Удар ',live(),price,gunsText?gunsText+' и карта':'. +'+m+' карта')
  case 'chainShot':return line('−',n,' Блока. Удар ',live(1),'. Слабость ',steps[2][1])
  case 'grapeshot':return line('Всем ',live(),price,gunsText)
  case 'powderCharge':return line('Всем ',live(),'. ',guns?shots(guns)+price:'Нет 2 Дублонов на залп')
  case 'guncrew':return line('Залп +',n,'. +',coin(m),'. +',live(2),' Блока')
  case 'mortarVolley':return line('Всем ',live(),' урона. +',live(1),' Блока')
  case 'ironclad':return line(live(),' Блока',price,gunsText,'. +',coin(m))
  case 'paidBoarding':return line('Блок ',live(),price,gunsText,'. Добор ',m)
  case 'seaStorm':return line('Всем ',live(),' урона с учётом залпов')
  case 'flareGun':return line('Всем ',live(),' урона и Слабость ',m)
  case 'hookSwipe':return line('Крадёт до ',n,' Блока. ',live(1),' урона')
  case 'cutlassDance':return line('Три удара по ',live(),'. +',live(1),' Блока')
  case 'ropeSwing':return line(live(),' урона. Возьмите ',cards(m))
  case 'deckDuel':return line('Крадёт ',n===1?'1':'до '+n,' Силы. ',live(1),' урона')
  case 'redFlag':return line('За 2 атаки +',n,' Силы. В ход +',m,' Блока')
  case 'plankWalk':return line(live(),' урона. ×2 по слабым или уязвимым')
  case 'boardingParty':return line('Два удара по ',live(),'. +',live(1),' Блока')
  case 'captainsMark':return line('Слабость ',n,', Уязвимость ',m,'. +2 Дублона')
  case 'spareDagger':return line('Два удара по ',live())
  case 'powderKeg':return line(live(1),' Блока. ',n,' бочки бьют всех на ',5*n)
  case 'fireTrail':return line(live(),' урона. ',b.kegs?'Взрыв бочек всем на '+powderDamage(b,m):'Взрыв бочек ×'+m)
  case 'signalFlags':return line('Первый навык хода даёт ',barrels(n))
  case 'deckArmor':return line(live(),' Блока с учётом залпов')
  case 'repairCrew':return line(live(),' Блока. ',count?'Щит'+price:'Нет 2 Дублонов на щит')
  case 'goldenFleet':return line(n,' бочки сразу и каждый ход')
  case 'barrelRoll':return line('1 бочка. ',live(1),' урона с учётом бочек')
  case 'admiralOrder':return line('Каждый залп даёт ',n,' Блока')
  case 'sparePlanks':return line(live(),' Блока и 1 бочка')
 }
}
