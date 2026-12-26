// Духи живут в данных боя. У каждого собственный sid, который остаётся прежним при Перерождении.
export const spirits={
  wolf:{name:'Призрачный Волк',hp:9,power:12},
  frog:{name:'Прыгучий Дух',hp:3,power:2},
  phoenix:{name:'Пепельный Феникс',hp:3,power:10},
  bear:{name:'Костяной Медведь',hp:11,power:10}
}
export const spiritNames={wolf:'Волк',frog:'Прыгун',phoenix:'Феникс',bear:'Медведь'}
export const calls={callWolf:'wolf',callBear:'bear',callFrog:'frog',callBird:'phoenix'}
export const needsSpirit=c=>c.ops.some(([k])=>['feign','reborn','leapGift','devour','funeralPyre','longLeap','secondSpring','twinSpirit'].includes(k))
export const echoFactor=b=>1+Math.min(2,b.status.rattleEcho||0)+(b.status.spiritBrew||0)
export const leaps=d=>(d.kind==='frog'?1:0)+d.jumps
export const spiritPower=(b,d)=>spirits[d.kind].power*(d.gold&&!d.fused?2:1)+
  (['wolf','phoenix'].includes(d.kind)?(b.status.packPower||0)+d.bonus:0)
export const spiritHp=(b,kind,n=1,gold=false)=>spirits[kind].hp*(gold?2:1)+n-1+(b?.status.packWard||0)+(b?.growth||0)
export const huntPower=(b,d)=>b.huntBase+(b.status.packPower||0)+d.bonus+(d.gold?5:0)+(b.status.goldDen||0)*(b.pack?.filter(x=>x.gold).length||0)
export function spiritInfo(b,d){
  const n=spiritPower(b,d), times=leaps(d)
  const base={
    wolf:'Бьёт первую доступную цель на '+n+', затем +1 к Силе Стаи.',
    phoenix:'Наносит всем врагам '+n+' урона.',
    bear:'Даёт '+n+' Блока и '+(d.gold&&!d.fused?4:2)+' Шипа.',
    frog:''
  }
  return [d.fused?'Хрип ×2 до Эха.':'',d.spring?'При возврате +'+d.spring+' ХП и атаки.':'',base[d.kind],times?'Прыжки ×'+times+'. Каждый даёт соседу +'+(d.kind==='frog'?n:2)+' ХП и передаёт прыгающий Хрип (до 8).':''].filter(Boolean).join(' ')
}
export function packText(k,n,b){
  if(calls[k])return spirits[calls[k]].name+' · '+spiritHp(b,calls[k],n)+' ХП'+(k==='callBird'?' и Перерождение':'')
  switch(k){
    case 'feign':return 'Хрип ×'+n+' без гибели'
    case 'chorus':return 'Все Хрипы без гибели'
    case 'toll':return 'Хрип первого духа без гибели'
    case 'release':return 'Принести в жертву всю Стаю'
    case 'leapGift':return 'Духу +'+n+' ХП и прыгающий Хрип'
    case 'recall':return b?(b.lastSpirit?'Вернуть духа ★ · '+spiritNames[b.lastSpirit]+' · '+spiritHp(b,b.lastSpirit,1,true)+' ХП':'Пока никто не погиб. Призыв Волка · '+spiritHp(b,'wolf')+' ХП'):'Вернуть последнего погибшего духа ★. Если таких нет, призвать Волка'
    case 'mendPack':return 'Стае +'+n+' ХП'
    case 'swapFront':return 'В начало строя'
    case 'allReborn':return 'Перерождение всей Стае'
    case 'devour':return 'Жертва духа. +2 энергии и добор '+n
    case 'leapBite':return n+' урона + 3 за каждый прыгающий Хрип'
    case 'claw':return n+' урона + 2 за каждый Хрип за бой'
    case 'packBite':return n+' урона + Сила Стаи и 2 за духа'
    case 'reborn':return 'Дать духу Перерождение'
    case 'rattleEcho':return 'Эхо Хрипов +'+n+' (до ×3)'
    case 'packLeader':return 'За Хрип будущим духам +'+n+' ХП и урона'
    case 'packFury':return 'Каждый ход +'+n+' Силы Стаи'
    case 'packHatch':return 'Перерождение для '+n+(n===1?' духа':' духов')+' в начале хода'
    case 'packWard':return 'Будущим духам +'+n+' ХП'
    case 'soulNet':return 'За Хрип +'+n+' блока'
  }
}
export function packRules({fx,add,block,draw,trigger,hit,aoe,targetIndices}){
  const flash=(b,type,d,n=0)=>Object.assign(fx(type,'pack',n,d.kind),{sid:d.sid,slot:b.pack.indexOf(d),gold:d.gold,hp:d.hp,reborn:d.reborn})
  function jump(b,d,times,hp){
    const i=b.pack.indexOf(d),next=b.pack[i+1]||b.pack[i-1]
    if(!next)return
    next.hp+=hp*times
    next.jumps=Math.min(next.kind==='frog'?7:8,next.jumps+times)
    Object.assign(flash(b,'jump',d,hp*times),{to:next.sid,end:b.pack.indexOf(next),after:next.hp})
  }
  function rattle(s,d,extra=0){
    const b=s.battle,p=b.status,repeat=echoFactor(b)*(d.fused?2:1)+extra
    // Наследуемые прыжки считаем пачкой. Сосед сработает лишь в свой черёд.
    const hops=leaps(d)
    const mark=flash(b,'rattle',d,repeat)
    for(let i=0;i<repeat;i++){
      const n=spiritPower(b,d)
      if(d.kind==='wolf'){
        hit(s,b.enemies[targetIndices(s)[0]],n)
        add(p,'packPower',1)
      }else if(d.kind==='phoenix')aoe(s,n)
      else if(d.kind==='bear'){block(s,n);add(p,'thorns',d.gold&&!d.fused?4:2)}
      const count=(d.kind==='frog'?0:1)+hops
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
          else {b.energy+=pulses;draw(s,pulses*p.soulChoir)}
        }
      }
      if(p.packLeader)b.growth+=count*p.packLeader
    }
    mark.count=b.rattles
    if(hops)jump(b,d,repeat*hops,d.kind==='frog'?spiritPower(b,d):2)
  }
  function die(s,d,extra=0){
    const b=s.battle
    d.hp=0
    rattle(s,d,extra)
    b.lastSpirit=d.kind
    if(d.reborn){
      d.reborn=false
      d.hp=1+(d.spring||0)
      if(trigger(s,'sunFur'))d.hp+=d.gold?5:2
      d.bonus+=d.spring||0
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
    b.pack.push(d)
    flash(b,'summon',d)
    return d
  }
  function init(s){
    const b=s.battle
    Object.assign(b,{pack:[],rattles:0,growth:0,nextSpirit:1,huntBase:4+4*(s.act-1)})
    if(trigger(s,'greenCollar'))add(b.status,'packWard',2)
    if(trigger(s,'howlStone'))add(b.status,'packPower',2)
    if(trigger(s,'moonTotem'))add(b.status,'rattleEcho',1)
    if(trigger(s,'soulLantern'))summon(s,'wolf')
    if(trigger(s,'boneWhistle'))summon(s,'frog')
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
    d.hp+=other.hp
    d.jumps=Math.min(8,leaps(d)+leaps(other))-Number(d.kind==='frog')
    d.bonus+=other.bonus
    if(other.spring)d.spring=(d.spring||0)+other.spring
    d.gold=d.fused=d.reborn=true
    flash(b,'depart',other)
    b.pack.splice(b.pack.indexOf(other),1)
    flash(b,'bless',d,other.hp)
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
          const hops=Math.min(8,(leaps(d)+n)*2)
          d.jumps=hops-Number(d.kind==='frog')
          jump(b,d,hops,2);flash(b,'bless',d)
        }
        break
      case 'secondSpring':
        if(d){d.reborn=true;d.spring=(d.spring||0)+n;flash(b,'bless',d,n)}
        break
      case 'rattleEcho':b.status[k]=Math.min(2,(b.status[k]||0)+n);break
      case 'toll':if(b.pack[0])rattle(s,b.pack[0]);break
      case 'feign':if(d)for(let i=0;i<n;i++)rattle(s,d);break
      case 'chorus':for(const beast of b.pack)rattle(s,beast);break
      case 'release':for(const beast of b.pack.slice())die(s,beast);break
      case 'reborn':if(d){d.reborn=true;flash(b,'bless',d)}break
      case 'allReborn':for(const beast of b.pack){beast.reborn=true;flash(b,'bless',beast)}break
      case 'leapGift':
        if(d){d.hp+=n;if(leaps(d)<8)d.jumps++;flash(b,'bless',d,n)}
        break
      case 'recall':summon(s,b.lastSpirit||'wolf',1,!!b.lastSpirit);break
      case 'swapFront':b.pack.unshift(b.pack.pop());break
      case 'mendPack':for(const beast of b.pack){beast.hp+=n;flash(b,'bless',beast,n)}break
      case 'devour':
        if(d&&b.pack.includes(d)){die(s,d);b.energy+=2;draw(s,n)}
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
  return {init,turn,intercept,apply,brew,hunt}
}
