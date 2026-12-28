import {gainEnergy,TECH_LIMIT} from './combat-limits.mjs'
import {form} from './words.mjs'

// Духи живут в данных боя. У каждого собственный sid, который остаётся прежним при Перерождении.
export const spirits={
  wolf:{name:'Призрачный Волк',hp:7,power:9},
  frog:{name:'Прыгучий Дух',hp:5,power:4},
  phoenix:{name:'Пепельный Феникс',hp:3,power:10},
  bear:{name:'Костяной Медведь',hp:9,power:8}
}
export const spiritNames={wolf:'Волк',frog:'Прыгун',phoenix:'Феникс',bear:'Медведь'}
export const calls={callWolf:'wolf',callBear:'bear',callFrog:'frog',callBird:'phoenix'}
export const needsSpirit=c=>c.ops.some(([k])=>['feign','reborn','leapGift','devour','funeralPyre','longLeap','secondSpring','twinSpirit'].includes(k))
export const echoFactor=b=>1+Math.min(2,b.status.rattleEcho||0)+(b.status.spiritBrew||0)
export const leaps=d=>(d.kind==='frog'?1:0)+d.jumps
export const spiritPower=(b,d)=>spirits[d.kind].power*(d.gold&&!d.fused?2:1)+
  (['wolf','phoenix'].includes(d.kind)?(b.status.packPower||0)+d.bonus:0)
export const spiritHp=(b,kind,n=1,gold=false)=>Math.min(TECH_LIMIT,
  spirits[kind].hp*(gold?2:1)+n-1+(b?.status.packWard||0)+(b?.growth||0))
function fortifySpirit(d,n){
  const gain=Math.max(0,Math.min(n,TECH_LIMIT-d.hp))
  d.hp+=gain
  return gain
}
export const huntPower=(b,d)=>b.huntBase+(b.status.packPower||0)+d.bonus+(d.gold?5:0)+(b.status.goldDen||0)*(b.pack?.filter(x=>x.gold).length||0)
const summonNames={wolf:'Призрачного Волка',frog:'Прыгучего Духа',phoenix:'Пепельного Феникса',bear:'Костяного Медведя'}
export function spiritInfo(b,d){
  const n=spiritPower(b,d), times=leaps(d)
  const base={
    wolf:'Наносит первому доступному врагу '+n+' урона и повышает Силу Стаи на 1.',
    phoenix:'Наносит каждому врагу '+n+' урона.',
    bear:'Даёт вам '+n+' Блока и '+(d.gold&&!d.fused?4:2)+' Шипа.',
    frog:''
  }
  const details=[]
  if(d.fused)details.push('Слияние удваивает Хрип. Эхо повторяет уже двойной Хрип.')
  if(base[d.kind])details.push(base[d.kind])
  if(times){
    const hp=d.kind==='frog'?n:2
    details.push(times===1?'Передаёт соседу прыгающий Хрип и даёт ему '+hp+' ХП.':
      'Передаёт соседу '+times+' '+form(times,'прыгающий Хрип','прыгающих Хрипа','прыгающих Хрипов')+' и даёт ему по '+hp+' ХП за каждый.')
  }
  if(d.jumps)details.push('Полученные прыжки переходят к соседу один раз, даже с Эхом.')
  if(d.spring)details.push('При Перерождении дух получит ещё '+d.spring+' ХП и +'+d.spring+' к атаке.')
  return details.join(' ')
}
export function packText(k,n,b){
  if(calls[k]){
    const kind=calls[k]
    return 'Призывает '+summonNames[kind]+' с '+spiritHp(b,kind,n)+' ХП'+(k==='callBird'?' и Перерождением':'')
  }
  switch(k){
    case 'feign':return 'Вызывает Хрип выбранного духа'+(n===1?'':' дважды')+'. Дух остаётся в строю'
    case 'chorus':return 'Вызывает Хрипы всей Стаи. Все духи остаются в строю'
    case 'toll':return 'Вызывает Хрип первого духа, не жертвуя им'
    case 'release':return 'Приносит в жертву всех духов и вызывает их Хрипы'
    case 'leapGift':return 'Даёт выбранному духу +'+n+' ХП и прыгающий Хрип'
    case 'recall':
      if(!b)return 'Возвращает последнего погибшего духа в золотом виде ★. Если никто не погиб, призывает обычного Волка'
      if(!b.lastSpirit)return 'Пока никто не погиб. Призывает Волка с '+spiritHp(b,'wolf')+' ХП'
      return 'Возвращает '+summonNames[b.lastSpirit]+' ★ с '+spiritHp(b,b.lastSpirit,1,true)+' ХП'
    case 'mendPack':return 'Каждый дух получает +'+n+' ХП'
    case 'swapFront':return 'Ставит его первым в строю'
    case 'allReborn':return 'Даёт Перерождение всем духам'
    case 'devour':return 'Приносит выбранного духа в жертву. Вы получаете 2 энергии и берёте '+n+' '+form(n,'карту','карты','карт')
    case 'leapBite':return n+' урона и ещё 3 за каждый прыгающий Хрип в Стае'
    case 'claw':return n+' урона и ещё 2 за каждый Хрип, сработавший в этом бою'
    case 'packBite':return n+' урона. Добавляет к удару Силу Стаи и по 2 урона за каждого духа'
    case 'reborn':return 'Даёт выбранному духу Перерождение'
    case 'rattleEcho':return 'Каждый Хрип срабатывает ещё '+n+' '+form(n,'раз','раза','раз')+' (всего до трёх раз)'
    case 'packLeader':return 'Каждый Хрип даёт будущим духам +'+n+' ХП и +'+n+' к атаке'
    case 'packFury':return 'В начале каждого вашего хода Сила Стаи растёт на '+n
    case 'packHatch':return 'В начале каждого вашего хода даёт Перерождение '+(n===1?'первому духу':'первым двум духам')+' без этой метки'
    case 'packWard':return 'Все новые духи получают +'+n+' ХП'
    case 'soulNet':return 'Каждый Хрип даёт вам '+n+' Блока'
  }
}
export function packRules({fx,add,block,draw,trigger,hit,aoe,targetIndices}){
  const flash=(b,type,d,n=0)=>Object.assign(fx(type,'pack',n,d.kind),{sid:d.sid,slot:b.pack.indexOf(d),gold:d.gold,hp:d.hp,reborn:d.reborn})
  function jump(b,d,times,hp){
    const i=b.pack.indexOf(d),next=b.pack[i+1]||b.pack[i-1]
    if(!next)return
    const gain=fortifySpirit(next,hp*times)
    next.jumps+=Math.min(times,TECH_LIMIT-leaps(next))
    Object.assign(flash(b,'jump',d,gain),{to:next.sid,end:b.pack.indexOf(next),after:next.hp})
    return true
  }
  function rattle(s,d,extra=0){
    const b=s.battle,p=b.status,repeat=echoFactor(b)*(d.fused?2:1)+extra
    // Эхо повторяет родной Хрип. Унаследованные прыжки передаём всего раз.
    const inherited=d.jumps,innate=Number(d.kind==='frog')
    const mark=flash(b,'rattle',d,repeat)
    for(let i=0;i<repeat;i++){
      const n=spiritPower(b,d)
      if(d.kind==='wolf'){
        hit(s,b.enemies[targetIndices(s)[0]],n)
        add(p,'packPower',1)
      }else if(d.kind==='phoenix')aoe(s,n)
      else if(d.kind==='bear'){block(s,n);add(p,'thorns',d.gold&&!d.fused?4:2)}
      const count=1+(i===0?inherited:0)
      b.rattles+=count
      if(b.firstCry!==b.turn){
        b.firstCry=b.turn
        if(trigger(s,'soulLantern')){block(s,4);add(p,'packPower',1)}
      }
      if(p.soulNet)block(s,p.soulNet*count)
      if(p.soulChoir){
        b.choirCount=(b.choirCount||0)+count
        const pulses=Math.min(2-(b.choirPaid||0),Math.floor(b.choirCount/4))
        b.choirCount%=4
        if(pulses){
          b.choirPaid=(b.choirPaid||0)+pulses
          if(b.responding){add(p,'nextEnergy',pulses);add(p,'delayedDraw',pulses*p.soulChoir)}
          else {gainEnergy(b,pulses);draw(s,pulses*p.soulChoir)}
        }
      }
      if(p.packLeader)b.growth=Math.min(TECH_LIMIT,b.growth+count*p.packLeader)
    }
    mark.count=b.rattles
    const hops=inherited+repeat*innate
    if(hops&&jump(b,d,hops,innate?spiritPower(b,d):2))d.jumps=0
  }
  function die(s,d,extra=0){
    const b=s.battle
    d.hp=0
    rattle(s,d,extra)
    b.lastSpirit=d.kind
    // Отдельная запись на каждую гибель. Перерождение не стирает первый след.
    b.fallen=[...(b.fallen||[]),{kind:d.kind,gold:!!d.gold}]
    add(b.status,'barrow',1)
    if(b.status.pawPrint)block(s,b.status.pawPrint)
    if(b.chimeTurn!==b.turn&&trigger(s,'boneChime')){
      b.chimeTurn=b.turn
      block(s,5)
    }
    if(d.reborn){
      d.reborn=false
      d.hp=Math.min(TECH_LIMIT,1+(d.spring||0))
      if(trigger(s,'memoryKnot'))add(b.status,'barrow',2)
      if(trigger(s,'sunFur'))fortifySpirit(d,d.gold?5:2)
      d.bonus=Math.min(TECH_LIMIT,d.bonus+(d.spring||0))
      delete d.spring
      b.rebirths=(b.rebirths||0)+1
      if(b.status.goldDen)block(s,b.status.goldDen)
      flash(b,'rebirth',d,d.hp)
    }else{
      flash(b,'depart',d)
      b.pack.splice(b.pack.indexOf(d),1)
    }
  }
  function summon(s,kind,n=1,gold=false,reborn=false){
    const b=s.battle
    if(b.pack.length===4){
      const front=b.pack[0]
      die(s,front)
      if(front.hp)die(s,front)
    }
    const d={sid:b.nextSpirit++,kind,gold,reborn:reborn||kind==='phoenix',hp:spiritHp(b,kind,n,gold),bonus:b.growth,jumps:0}
    if(!d.reborn&&!b.plume&&trigger(s,'emberPlume'))b.plume=d.reborn=true
    if(!d.reborn&&b.status.barrow>=3&&b.lanternTurn!==b.turn&&trigger(s,'graveLantern')){
      b.lanternTurn=b.turn
      d.reborn=true
    }
    b.pack.push(d)
    flash(b,'summon',d)
    return d
  }
  function init(s){
    const b=s.battle
    Object.assign(b,{pack:[],rattles:0,growth:0,nextSpirit:1,huntBase:2*s.act+1})
    if(trigger(s,'greenCollar'))add(b.status,'packWard',2)
    if(trigger(s,'howlStone'))add(b.status,'packPower',2)
    if(trigger(s,'moonTotem'))add(b.status,'rattleEcho',1)
    if(trigger(s,'soulLantern'))summon(s,'wolf')
    if(trigger(s,'boneWhistle'))summon(s,'frog',5)
  }
  function turn(s){
    const b=s.battle,p=b.status
    delete p.spiritBrew
    b.choirPaid=0
    if(b.turn%2===1&&trigger(s,'forestCrown'))summon(s,'wolf')
    if(b.turn>1){
      if(p.packFury)add(p,'packPower',p.packFury)
      if(p.packHatch)for(const d of b.pack.filter(d=>!d.reborn).slice(0,p.packHatch))d.reborn=true
    }
  }
  function intercept(s,n){
    const b=s.battle,d=b.pack[0],taken=Math.min(n,d.hp)
    d.hp-=taken
    flash(b,'intercept',d,taken)
    if(!d.hp)die(s,d)
    return n-taken
  }
  function merge(s,d){
    const b=s.battle
    if(!b.pack.includes(d))return
    if(b.pack.length===1)summon(s,'frog')
    const i=b.pack.indexOf(d),other=b.pack[i+1]||b.pack[i-1]
    const gain=fortifySpirit(d,other.hp)
    d.jumps=Math.min(TECH_LIMIT,leaps(d)+leaps(other))-Number(d.kind==='frog')
    d.bonus=Math.min(TECH_LIMIT,d.bonus+other.bonus)
    if(other.spring)d.spring=Math.min(TECH_LIMIT,(d.spring||0)+other.spring)
    d.gold=d.fused=d.reborn=true
    flash(b,'depart',other)
    b.pack.splice(b.pack.indexOf(other),1)
    flash(b,'bless',d,gain)
    fx('triplet','hero',1,'twinSpirit')
  }
  function apply(s,k,n,d){
    const b=s.battle
    if(calls[k]){summon(s,calls[k],n);return true}
    switch(k){
      case 'stampede':hunt(s);break
      case 'moonPact':merge(s,b.pack.at(-2));break
      case 'twinSpirit':merge(s,d);break
      case 'funeralPyre':if(b.pack.includes(d))die(s,d,n);break
      case 'longLeap':
        if(d){
          d.jumps+=Math.min(n,TECH_LIMIT-leaps(d))
          jump(b,d,n,2);flash(b,'bless',d)
        }
        break
      case 'secondSpring':
        if(d){d.reborn=true;d.spring=Math.min(TECH_LIMIT,(d.spring||0)+n);flash(b,'bless',d,n)}
        break
      case 'rattleEcho':b.status[k]=Math.min(2,(b.status[k]||0)+n);break
      case 'toll':if(b.pack[0])rattle(s,b.pack[0]);break
      case 'feign':if(d)for(let i=0;i<n;i++)rattle(s,d);break
      case 'chorus':for(const beast of b.pack)rattle(s,beast);break
      case 'release':for(const beast of b.pack.slice())die(s,beast);break
      case 'reborn':if(d){d.reborn=true;flash(b,'bless',d)}break
      case 'allReborn':for(const beast of b.pack){beast.reborn=true;flash(b,'bless',beast)}break
      case 'leapGift':
        if(d){if(leaps(d)<TECH_LIMIT)d.jumps++;flash(b,'bless',d,fortifySpirit(d,n))}
        break
      case 'recall':summon(s,b.lastSpirit||'wolf',1,!!b.lastSpirit);break
      case 'swapFront':b.pack.unshift(b.pack.pop());break
      case 'mendPack':for(const beast of b.pack)flash(b,'bless',beast,fortifySpirit(beast,n));break
      case 'devour':
        if(d&&b.pack.includes(d)){die(s,d);gainEnergy(b,2);draw(s,n)}
        break
      default:return false
    }
    return true
  }
  function brew(s){
    add(s.battle.status,'spiritBrew',1)
    summon(s,'wolf',1,false,true)
    summon(s,'frog',1,false,true)
  }
  function hunt(s){
    const b=s.battle
    for(const d of b.pack){
      const index=targetIndices(s)[0]
      if(index==null)break
      const amount=huntPower(b,d)
      flash(b,'hunt',d,amount).enemy=index
      hit(s,b.enemies[index],amount)
    }
  }
  return {init,turn,intercept,apply,brew,hunt,summon}
}
