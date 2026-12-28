import {calls,spiritHp,spiritNames} from './pack.mjs'
import {form} from './words.mjs'
import {CARDS} from './content.mjs'
import {fifthCards} from './fifth.mjs'
import {expansionCards,expansionCommons} from './expansion.mjs'
import {cards59,commons59} from './cards-v59.mjs'

// Символ указывает место эффекта в описании. Например, у Взвеси
// Яд идёт вторым, а пересчитываемый с Ловкостью Блок — третьим.
const rows=[...fifthCards,...expansionCards,...cards59].flatMap(([, ,cards])=>cards).concat(expansionCommons,commons59)
export const prompts=Object.fromEntries(rows.filter(row=>row[8]).map(row=>[row[0],row[8].split(/([#%@])/).filter(Boolean)]))
export function patternBrief(id,steps,values,s){
  const b=s.battle
  let tokens=prompts[id]
  if(id==='sunLadle'&&!b.status.shield)tokens=['Нет щита. Блок ','%']
  if(id==='twinSundial'&&!b.previous)tokens=['Добор 1. Парадокс +','%']
  if(id==='brassToken'&&steps[0][1]===2)tokens=['Случайная карта за 0⚡. Потом +1⚡']
  return tokens.map(token=>{
    if(b.status.tavernLevel===6)token=token.replace('Таверна +1','Таверна 6')
    if((steps[1]?.[0]==='chipOff'||steps[0][0]==='scrapJet')&&!b.drones?.length)token=token.replace(/Разборка( дрона)?/,'Нет дрона')
    const index='#%@'.indexOf(token)
    if(index<0)return {text:token,change:0}
    const [key,base]=steps[index]
    const amount=key==='price'?Math.max(0,Math.min(base,s.hp-1)):values[index]?.[0]??base
    return {text:String(amount),change:Math.sign(amount-base)}
  })
}

// Веер показывает результат первого срабатывания. Последовательность повторов,
// бонусы от реликвий и условия карты целиком видны при выборе.
export function handBrief(c,b,steps,values){
  const fragments=[]
  const say=(text,change=0)=>fragments.push({text:String(text),change})
  const cards=n=>n+' '+form(n,'карта','карты','карт')
  const spirit=i=>{
    const [key,n]=steps[i],kind=calls[key]
    return spiritNames[kind]+' с '+spiritHp(b,kind,n)+' ХП'
  }
  const [a,d]=steps.map(([,n])=>n)
  const line=t=>{say(t);return fragments}
  const value=i=>{
    const base=steps[i][1],v=values[i]?.[0]??base
    say(v,Math.sign(v-base))
  }
  switch(c.id){
    case 'cloak':say('Блок ');value(0);return line('. На следующий ход +'+cards(d))
    case 'raffle':return line('+'+cards(a)+'. '+(d===1?'Случайной −1 ⚡':'Случайная за 0'))
    case 'scam':return line(c.gold?'Снимает до 2 ослаблений':'Очищение. В руке −3 ХП')
    case 'debt':return line(c.gold?'+'+a+' энергии':'+1 энергия. В руке −2 ХП')
    case 'frostbite':
      say('+');value(0);return line(' Блока'+(c.gold?'':'. При доборе Слабость'))
    case 'crownBurden':
      say('+');value(0);return line(' Блока. +1 карта')
    case 'gem':{
      const variant=c.gold?2:1,block=values[1]?.[0]??d
      const base=CARDS.gem.ops[0][variant],permanent=Math.min(a,base)
      const temporary=Math.min(b.status.enrich||0,a-permanent)
      say('+');say(permanent,Math.sign(permanent-base));say(' Силы')
      if(temporary){say('. +');say(temporary,1);say(' на ход')}
      say('. +');say(block,Math.sign(block-CARDS.gem.ops[1][variant]));say(' Блока')
      return fragments
    }
    case 'lastChorus':
      value(0);return line(' урона. Жертва Стаи и '+spirit(2))
    case 'charm':return line('Щит '+a+' и Заслон '+d)
    case 'gateCrash':say('+');value(0);say(' Блока. Удар ');value(1);return line('. Сохранить Блок')
    case 'roseQueen':say('+'+a+' Шипов. Удар ');value(1);say('. +');value(2);return line(' ХП')
    case 'twinPoles':say('Магнетизм '+a+' и щит. Удар ');value(1);return fragments
    case 'spiritFeast':value(0);return line(' урона. Хрипы Стаи')
    case 'starMap':say('+');value(0);return line(' Блока. Из сброса '+cards(d)+' за 0')
    case 'allin':say('Всем ');value(0);return line(' урона. +'+cards(d))
    case 'goldleaf':say('Даёт ★ '+(a===1?'карте':'двум картам')+'. +'+cards(d)+'. Блок ');value(2);return fragments
    case 'crystal':return line('Огранка +'+a+'. +'+d+' '+(d===1?'Самоцвет':'Самоцвета')+' ★')
    case 'harvest':return line('+'+a+' Самоцвета. +'+cards(d))
    case 'elixir':return line('+'+a+' Самоцвета. За каждый всем '+d+' Яда')
    case 'resonance':return line('Щит. При потере +'+cards(a)+' и ⚡1')
    case 'broth':say('+'+a+' Яда. Яд ×'+d+'. Блок ');value(2);return fragments
    case 'carrier':return line('Всем Яд '+d+'. Перенос Яда +'+a+'. +1 карта')
    case 'airship':return line(a+' щитовых, '+d+' ударных. Вылет')
    case 'coreStar':say('Магнетизм '+a+' и щит. ');value(1);return line(' урона. Вылет')
    case 'magPlate':say('Щитовой дрон. Магнетизм '+d+', щит, +');value(2);return line(' Блока')
    case 'redline':return line('−'+a+' ХП. +'+d+' энергии. +'+cards(steps[2][1]))
    case 'lancet':say('−1 ХП. +'+d+' Шипа. ');value(2);return line(' урона')
    case 'plague':say('Всем ');value(0);return line(' урона, Яд '+d+' и Слабость '+steps[2][1])
    case 'turbine':return line('В ход +'+a+' '+form(a,'энергодрон','энергодрона','энергодронов')+'. За дрон +'+d+' Блока')
    case 'gong':say('Всем ');value(0);return line(' урона и Слабость '+d)
    case 'outbreak':return line('Всем '+a+' Яда. Яд сработает '+(d===1?'сразу':'дважды'))
    case 'ashBird':return line('Феникс с '+spiritHp(b,'phoenix',a)+' ХП и Перерождением')
    case 'tripleToll':return line('Хрипы трижды и '+spirit(1))
    case 'spiritRecall':return line(b.lastSpirit?'Вернётся '+spiritNames[b.lastSpirit]+' ★ с '+spiritHp(b,b.lastSpirit,1,true)+' ХП':'Призыв Волка с '+spiritHp(b,'wolf')+' ХП')
    case 'soulChime':return line('Хрип первого духа. +'+cards(d))
    case 'soulHorn':return line(spirit(1)+'. Каждый ход +'+a+' Силы Стаи')
    case 'greenTide':return line(spirit(0)+', '+spirit(1)+'. Перерождение Стае')
    case 'doubleLeap':return line(spirit(0)+'. Духу +'+d+' ХП и прыгающий Хрип')
    case 'ashNest':return line(spirit(1)+'. Перерождение ×'+a+' в ход')
    case 'mistTrail':return line('Прыгун с '+spiritHp(b,'frog',a)+' ХП впереди')
    case 'feastSpirit':return line('Жертва. +2 энергии. +'+cards(a))
    case 'wildCall':return line(spirit(0)+' и '+spirit(1))
  }
  for(const [i,[k,n]] of steps.entries()){
    if(i)say('. ')
    if(calls[k]){say(spirit(i));continue}
    switch(k){
      case 'block':say('+');value(i);say(' Блока');break
      case 'pair':value(i);say('×2 урона');break
      case 'all':case 'rampart':say('Всем ');value(i);say(' урона');break
      case 'surge':say('Всем ');value(i);say(' урона за всю ⚡');break
      case 'flare':say(b.status.shield?'−щит. Всем ':'Нет щита. Урон ');value(i);break
      case 'balmHeal':say('Шипы лечат на ');value(i);say(' ХП');break
      case 'heal':say('+'+n+' ХП');break
      case 'draw':say('+'+cards(n));break
      case 'energy':say('+'+n+' энергии');break
      case 'str':say('+'+n+' Силы');break
      case 'dex':say('+'+n+' Ловкости');break
      case 'thorns':say('+'+n+' '+form(n,'Шип','Шипа','Шипов'));break
      case 'hold':say('Сохранить Блок на '+n+' '+(n===1?'ход':'хода'));break
      case 'armor':say('Каждый ход +'+n+' Блока');break
      case 'ritual':say('Каждый ход +'+n+' Силы');break
      case 'weak':say('Слабость '+n);break
      case 'vuln':say('Уязвимость '+n);break
      case 'regen':say('Регенерация '+n+' ХП');break
      case 'shield':say('Щит '+n);break
      case 'echo':say('Эхо на '+n+' '+(n===1?'атаку':'атаки'));break
      case 'poison':say('+'+n+' Яда');break
      case 'multiply':say('Яд ×'+n);break
      case 'poisonAll':say('Всем '+n+' Яда');break
      case 'venom':say('Атаки дают цели '+n+' Яда');break
      case 'acid':say('За Самоцвет всем '+n+' Яда');break
      case 'prime':case 'gem':say('+'+n+' '+(n===1?'Самоцвет':'Самоцвета')+(k==='prime'?' ★':''));break
      case 'enrich':say('Огранка +'+n+' (Сила и Блок)');break
      case 'prism':say('1-й Самоцвет за ход даёт +'+n+' Огранки');break
      case 'balm':say('Шипы лечат на '+n);break
      case 'carrier':say('При гибели всем Яд цели +'+n);break
      case 'polish':say(n===1?'Даёт карте ★':'Даёт двум картам ★');break
      case 'copy':say('+'+n+' '+(n===1?'временная копия':'временные копии'));break
      case 'reserve':say('Резерв до '+n+' Блока');break
      case 'backflash':say('Потеря щита бьёт всех на '+n);break
      case 'hallmark':say('За первую ★ +'+cards(n)+' и энергия');break
      case 'lightning':say('Молния всем на '+n);break
      case 'nextEnergy':say('На следующий ход +'+n+'⚡');break
      case 'nextFree':say(n+' '+(n===1?'карта':'карты')+' за 0, кроме атак');break
      case 'spring':say('Каждый ход +'+cards(n));break
      case 'storm':say('Гроза '+n);break
      case 'rewind':say('Вернуть руку и энергию'+(n?'. +1 энергия':''));break
      case 'extra':say('Враги пропустят '+n+' '+(n===1?'ход':'хода'));break
      case 'sift':say('Сжечь до '+n+' помех');break
      case 'salvage':say('Из сброса '+cards(n)+' за 0');break
      case 'delayedBolt':say('В начале хода всем '+n+'×6 молнией');break
      case 'delayedGuard':say('В начале хода +'+5*n+' Блока');break
      case 'delayedDraw':say('В начале хода +'+cards(n));break
      case 'voltage':say('Карта за 0 усиливает разряд на '+n);break
      case 'ashWard':say('За сжигание +'+n+' Блока');break
      case 'flux':say('За сжигание +'+n+' энергии');break
      case 'wisp':say('За сжигание +'+n+' '+(n===1?'редкий навык':'редких навыка'));break
      case 'botGun':say(n===1?'Ударный дрон':n+' ударных дрона');break
      case 'botCell':say(n===1?'Энергодрон':n+' энергодрона');break
      case 'botGuard':say(n===1?'Щитовой дрон':n+' щитовых дрона');break
      case 'magnet':say('Магнетизм '+n+' и щит');break
      case 'sortie':say('Вылет всех дронов'+(n>1?' дважды':''));break
      case 'assembly':say('Каждый ход +'+n+' '+(n===1?'ударный дрон':'ударных дрона'));break
      case 'turbine':say('Каждый ход +'+n+' '+(n===1?'энергодрон':'энергодрона'));break
      case 'capacitor':say('За энергодрон +'+n+' Блока');break
      case 'inductor':say('В чётный ход Магнетизм '+n+' и щит');break
      case 'fuse':say('Разряд дронов и +'+n+' энергии');break
      case 'rattleEcho':say('Ещё один повтор Хрипа');break
      case 'soulNet':say('За Хрип +'+n+' Блока');break
      case 'feign':say((n===1?'Хрип':'Два Хрипа')+' без гибели духа');break
      case 'chorus':say('Все Хрипы без гибели духов');break
      case 'reborn':say('Перерождение духу');break
      case 'leapGift':say('Духу +'+n+' ХП и прыгающий Хрип');break
      case 'packHatch':say('Каждый ход Перерождение '+(n===1?'духу':'2 духам'));break
      case 'mendPack':say('Всем духам +'+n+' ХП');break
      case 'packWard':say('Новым духам +'+n+' ХП');break
      case 'packLeader':say('За Хрип новым духам +'+n+' ХП и +'+n+' к атаке');break
      default:
        if(!values[i])return
        value(i);say(' урона')
    }
  }
  return fragments
}
