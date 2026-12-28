import {CARDS,playCost,isStrike,isDefense} from '../docs/js/engine.mjs'
import {buffOf,murlocBonus,murlocArea,murlocStrikes,murlocDefenses} from '../docs/js/murloc.mjs'

export const murlocPartners={
 handbuff:['eelTwins','tidalPond','razorClam','mantaSkin','scaleCopy'],
 shoal:['soupLadle','secondBowl','backwash','gullCry','tsunami'],
 venomReef:['baitTin','codOil','secondBowl','saltSlice'],
 catch:['kelpKnot','codOil','soupLadle','secondBowl'],
 totem:['baitTin','roeBarrel','banquetTide','mantaSkin','rallyReef']
}

export function murlocDraft(s,c){
 if(c.hero!=='murloc'||c.basic)return 0
 const has=op=>s.deck.some(d=>CARDS[d.id].ops.some(([k])=>k===op))
 let v=0
 if(c.ops.some(([k])=>k==='fishing'||k==='fishCopy'))v+=has('fishMarket')||s.relics.includes('brassHook')?2:1
 if(c.ops.some(([k])=>k==='adaptShield'||k==='pair'||k==='reefGuard'))v+=has('feedAll')?1.5:0
 if(c.id==='marketBell'&&!has('fishing'))v-=2
 if(c.id==='cobraEel'&&(has('adaptation')||has('poisonAll')))v+=2
 if(c.cost===0&&has('finBeat'))v++
 return v
}

export function murlocPotion(id,b,danger,pressure,crowded){
 if(id==='tideSoup')return (pressure||danger>=13)&&b.energy>=2&&b.hand.filter(c=>['attack','skill'].includes(CARDS[c.id].type)).length>=3
 if(id==='pearlRoe')return pressure||danger>=14
 if(id==='foamDraft')return danger>=12||crowded&&danger>=8
 if(id==='reefSpore')return pressure||crowded
}

// Учитываем только руку, уже сыгранные находки и видимый заряд. Выбор улова — после решения сыграть карту.
export function murlocRating(s,c,e,cost,danger,enemies){
 const b=s.battle,p=b.status,d=CARDS[c.id],buff=buffOf(c)
 let a=0,def=0,v=0,steps=1
 if(d.type==='status'||d.type==='curse')return {a,def,v}
 const ready=b.hand.filter(x=>x!==c&&['attack','skill'].includes(CARDS[x.id].type))
 const top=ready.reduce((n,x)=>Math.max(n,buffOf(x)),0)
 for(const [k,x,y] of d.ops){
  const n=c.gold?y:x,extra=murlocBonus(b,c,k)
  if(isStrike(k)){
   const strike=extra+buff+(murlocStrikes.includes(k)?n+(p.str||0):0)
   a+=strike*(k==='pair'?2:1)
   if(k==='all'||murlocArea.includes(k))v+=strike*(enemies-1)
  }else if(isDefense(k)){
   def+=extra+buff+(murlocDefenses.includes(k)?n+(p.dex||0):0)
  }else switch(k){
   case 'feed':v+=ready.length?n:0;break
   case 'feedAll':v+=n*ready.reduce((w,x)=>w+(playCost(x,s)<=b.energy-cost?1:.4),0);break
   case 'shareMeal':v+=ready.length>1?top+n:0;break
   case 'tideStep':steps+=n;break
   case 'reefPierce':v+=buff?Math.min(e.block,n):0;break
   case 'adaptVenom':v+=(n+buff)*1.8;break
   case 'adaptShield':v+=buff?6+Math.min(16,danger):0;break
   case 'fishing':v+=11+n+Math.floor(top/2);break
   case 'fishCopy':v+=ready.length?10+n+top:0;break
   case 'wave':v+=n*enemies*(danger?.85:.45);break
   case 'moor':v+=ready.length?n+top*.5:0;break
   case 'finBeat':case 'surfWatch':case 'fishMarket':case 'adaptation':case 'planktonFeed':
    v+=b.turn<=2?12:5;break
  }
 }
 if(buff)v+=(p.adaptation||0)*enemies
 if(c.temp)v+=(p.fishMarket||0)*enemies+(s.relics.includes('glassFloat')?Math.min(7,danger):0)
 if(b.tide+steps>=3){
  if(b.tideTurn!==b.turn&&s.relics.includes('conch'))def+=4
  v+=(p.finBeat||0)*enemies+(ready.length?2:0)
 }
 return {a,def,v}
}
