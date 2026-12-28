import {CARDS} from '../docs/js/content.mjs'
import {cards59} from '../docs/js/cards-v59.mjs'
import {pirateBonus,quote,powderDamage} from '../docs/js/pirate.mjs'

export const piratePartners={
 bounty:['quartermaster','pocketMarket','smugglersCove','treasureChart'],
 broadside:['rumTrade','treasureChart','luckyPurse','guncrew'],
 boarding:['captainsMark','redFlag','cutlassDance','ropeSwing'],
 flagship:['powderKeg','fireTrail','goldenFleet','admiralOrder']
}
const ranks={
 falseBottom:4,portKnife:5,silkCargo:6,shotChain:4,pocketCannon:5,tidalGun:6,
 gripRope:4,sailCloak:5,hookSquall:6,barrelRaft:4,pitchTorch:5,powderKing:8,inkSplash:4,oilSeal:5,gallowsBell:6,
 prizeRaid:4,pocketMarket:5,bribe:6,rumTrade:6,treasureChart:5,quartermaster:6,luckyPurse:4,smugglersCove:8,royalCache:8,
 roundShot:6,chainShot:5,grapeshot:6,powderCharge:6,guncrew:6,mortarVolley:6,ironclad:6,seaStorm:8,
 hookSwipe:5,cutlassDance:6,ropeSwing:6,deckDuel:7,redFlag:6,plankWalk:6,boardingParty:8,captainsMark:6,
 powderKeg:6,fireTrail:5,signalFlags:6,deckArmor:6,repairCrew:7,goldenFleet:8,barrelRoll:6,admiralOrder:6
}
for(const [hero,,cards] of cards59)if(hero==='pirate'){
 for(const [id,,,rarity] of cards)ranks[id]=({common:4,rare:5,epic:6,legendary:8})[rarity]
}
export function pirateDraft(s,id){
 const rank=ranks[id]
 if(!s||!rank)return rank
 const has=(...keys)=>s.deck.some(card=>keys.includes(card.id))
 if(id==='squidKnife'&&has('coinSkull','darkPennant','inkSplash'))return rank+2
 if(id==='thunderDeck'&&has('coinSkull','gunPurse','spiceRoute'))return rank+2
 if(id==='kegShield'&&has('ropeBridge','barrelHook','darkPennant'))return rank+1
 if(id==='pitchTorch'&&s.deck.some(d=>CARDS[d.id].build==='flagship'))return rank+1
 if(id==='fireTrail'&&!has('barrelRoll','powderKeg','signalFlags','goldenFleet'))return rank-2
 if((id==='plankWalk'||id==='boardingStep')&&has('captainsMark','shout','squidKnife'))return rank+2
 if(id==='quartermaster'&&has('smugglersCove'))return rank+2
 if(id==='redFlag'&&has('ropeSwing','dagger','cutlassDance'))return rank+1
 if(id==='admiralOrder'&&has('powderCharge','grapeshot','ironclad','roundShot'))return rank+2
 if(id==='luckyPurse'&&has('powderCharge','grapeshot','ironclad','roundShot'))return rank+2
 return rank
}

// Добавка к основной оценке. Учитываем только видимые ресурсы, без знания
// следующей карты Контрабанды, порядка добора и будущих ходов противников.
export function pirateRating(s,c,e,danger=0){
 if(s.hero!=='pirate')return 0
 const b=s.battle,p=b.status,d=CARDS[c.id],attack=d.type==='attack'
 const steps=d.ops.map(([k,a,g])=>[k,c.gold?g:a])
 const repeat=(p.duplicate?2:1)*(attack&&p.echo?2:1)
 // Палуба усиливает залп до оплаты выстрелов.
 let state=s
 if(c.id==='thunderDeck'){
   const status={...p,bulwark:(p.bulwark||0)+steps[0][1],salvo:(p.salvo||0)+steps[1][1]}
   state={...s,battle:{...b,status}}
 }
 const invoice=quote(state,c,steps,repeat)
 const foes=b.enemies.filter(foe=>foe.hp>0).length
 const plan=b.turn<=2?1:.6
 const guard=n=>Math.min(n,danger)*1.6
 const price=b.doubloons<3?2.3:b.doubloons<6?1:.35
 const str=p.str||0
 let rating=0,damage=0,base=0
 if(invoice){
   rating+=guard(invoice.block)+invoice.shots*invoice.damage*foes+invoice.energy*10+invoice.cards*3
   if(invoice.refund)rating+=price
   if(!invoice.cost&&c.id==='smugglersCove')rating-=30
   if(!invoice.cost&&c.id==='bribe'&&b.hand.some(card=>CARDS[card.id].type==='attack')&&!b.attacks)rating-=9
 }
 if(attack){
   if(!b.attacks)rating+=price*(1+(p.plunder||0))
   if(b.attacks===1&&s.relics.includes('pirateHook'))rating+=guard(5)
   if(b.attacks%2===1&&p.raid)rating+=p.raid*4
 }
 if(d.type==='skill'&&!b.skills&&p.kegFuse)rating+=p.kegFuse*5*foes
 for(const [k,n] of steps){
   const bonus=pirateBonus(b,k)
   // Нейтральные эффекты уже считает общая логика. Заменяем только её
   // резервную оценку специальных приёмов Капитана.
   let extra
   switch(k){
    case 'doubloons':extra=price*n;break
    case 'smuggling':case 'goldMarket':extra=invoice.cost*(k==='smuggling'?6:9);break
    case 'bribeCrew':case 'fireGuns':extra=0;break
    case 'cashback':extra=plan*11;break
    case 'plunder':extra=plan*price*n*2;break
    case 'paidShot':damage=n+str+bonus;extra=0;break
    case 'spentShot':case 'scatterShot':case 'salvoWave':damage=n+str+bonus;extra=(foes-1)*damage;break
    case 'salvo':extra=n*(1.5+foes)*plan;break
    case 'seize':extra=Math.min(e.block,n)+guard(Math.min(e.block,n));break
    case 'stripArmor':extra=Math.min(e.block,n);break
    case 'flurry':damage=(n+str)*3;extra=0;break
    case 'disarm':extra=Math.min(e.status.str||0,n)*7;break
    case 'raid':extra=plan*n*8;break
    case 'plank':damage=str+n*(e.status.weak||e.status.vuln?2:1);extra=0;break
    case 'twinHooks':damage=2*(n+str+bonus);extra=0;break
    case 'kegs':extra=n*5*foes;break
    case 'detonate':extra=powderDamage(b,n-1)*foes;break
    case 'kegFuse':extra=plan*n*9*foes;break
    case 'flagGuard':case 'paidArmor':extra=guard(n+bonus+(p.dex||0));break
    case 'buyShield':extra=invoice.cost?(Math.min(16,danger)+5):0;break
    case 'flagship':extra=n*5*foes*(1+plan*1.6);break
    case 'kegImpact':damage=n+str+bonus+4;extra=0;break
    case 'bulwark':extra=plan*n*2;break
    case 'hit':case 'all':base=n+str;continue
    default:continue
   }
   rating+=extra-(d.type==='power'?7:4)
 }
 const scale=(p.weak?.75:1)*(e.status.vuln?1.5:1)
 rating+=damage*scale
 const hp=e.hp+e.block
 if(!e.status.shield&&base*scale<hp&&((damage+base)*scale+(invoice?invoice.shots*invoice.damage:0))>=hp)rating+=60
 return rating
}
