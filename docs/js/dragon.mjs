import {gainEnergy} from './combat-limits.mjs'
// Боевые карты и правила Владыки. В бою хранятся только числа, строки и обычные карты.
export const dragonBuilds={roar:'Рёв Калесгоса',forms:'Танец Обликов',cinders:'Пепельный Ожог',hoard:'Сокровищница Гнезда',scarletWing:'Алое Крыло'}
const A='attack', S='skill', P='power', C='common', R='rare', E='epic', L='legendary'
export const dragonBranches={
 roar:[
  ['drakeCall','Оклик с крыши',A,C,1,'hit:7:10 battlecry:4:7','У Фитиля новый голос. У Таверны теперь новая крыша.'],
  ['hushPups','Стройся, мелочь!',S,C,1,'block:7:10 rallyCall:7:10','Пять хвостов в ряд. Шестой в сахарнице.'],
  ['galeNote','Свист в два пальца',S,R,0,'battlecry:2:4 draw:1','Повар свистнул к ужину и собрал целую эскадрилью.'],
  ['twinThroat','Второй голос',P,E,[2,1],'choirDrake:1:2','Из пустого бочонка ответили сразу двое.'],
  ['rumbleHall','Гул под сводами',A,R,1,'roarHit:10:15 rallyCall:3:5','Счёт крикам ведут по трещинам в потолке.'],
  ['peakChoir','Тысяча глоток',A,L,2,'all:17:24 battlecry:4:6 rallyCall:5:7 battlecry:4:6','Когда запел последний ряд, судьи подняли таблички «Тише!».']
 ],
 forms:[
  ['flipWing','Резкий крен',S,C,[1,0],'shift:1 draw:1:2','Пассажиры, закройте кружки ладонью.','x'],
  ['turnTail','Удар с разворота',A,C,1,'hit:9:13 shift:1','Хвост почти вписался в дверной проём. Почти.'],
  ['shedScale','Смена чешуи',S,C,1,'block:5:8 shift:1','Вырос из лат. Заодно из конюшни.'],
  ['tailWind','Попутный ветер',P,R,1,'slipstream:1:2','Два взмаха до дома. Один, если ветер с кухни.'],
  ['loopWing','Вираж над башней',A,E,2,'turnHit:13:18 shift:2','Вчерашняя вмятина на шпиле оказалась удобным ориентиром.'],
  ['auroraWing','Три цвета неба',S,L,[2,1],'shift:3 draw:2:3','На взлёте алый, в облаках синий, на посадке весь в муке.','x']
 ],
 cinders:[
  ['coalShower','Ливень углей',S,C,1,'scorch:8:12 block:12:17','Для карамели просили один уголёк.'],
  ['fireTongue','Язык пламени',A,C,1,'emberHit:10:16 burn:5:8 battlecry:3:5','Чихать в сторону порохового погреба строго запрещено.'],
  ['hotBellows','Кожаные мехи',S,R,0,'kindle:5:9 draw:1','Больше воздуха! Булочки снизу ещё белые.','x'],
  ['smokeRing','Дымное кольцо',S,R,1,'scorch:7:10 breath:1 draw:1:2','Обруч пролетел над баром и прожёг ровный круг в счёте.'],
  ['cherryCoal','Вишнёвый уголь',P,E,1,'smolder:8:12 breath:1','Угли из вишни пахнут вареньем даже в бою.'],
  ['caldera','Кальдера',A,L,2,'all:14:21 scorch:12:16 breath:1','На карте здесь было озеро. Картографу уже сообщили.']
 ],
 hoard:[
  ['nestEgg','Яйцо в золе',A,C,1,'hit:11:16','Тихо. Изнутри опять постучали.'],
  ['oldCoin','Старинная монета',S,C,1,'block:13:18','Каждый год Фитиль добавляет на ребро новую зарубку.'],
  ['agedGold','Залежи золота',S,R,2,'block:24:34 draw:1','Пролежит подольше — заберёте без пошлины.'],
  ['hotVault','Прогреть кладку',S,R,0,'incubate:1:2 draw:1','Курьеры отказались везти посылку, которая растёт в дороге.','x'],
  ['goldNest','Соломенный сейф',P,E,1,'brooding:11:16','На замок денег не хватило. На дракона хватило.'],
  ['vaultFlight','Пробуждение клада',A,L,3,'all:36:50','Когда сокровища расправили крылья, вор вернул даже мелочь.']
 ],
 scarletWing:[
  ['scaleMail','Сомкнуть пластины',S,C,1,'block:10:14 reserve:4:6 shift:1','В щель между латами пролезает ровно одна жалоба.'],
  ['redTalon','Багровый коготь',A,C,1,'stripArmor:10:18 hit:13:19 rallyCall:6:9','Снял с противника доспех. Открывать банку так же удобно.'],
  ['glareWing','Грозный взгляд',A,R,1,'rendWing:2:4 rallyCall:8:12 hit:11:16','Никто не признался, кто первый моргнул.'],
  ['ironFeather','Железное перо',S,R,1,'block:8:12 rallyCall:3:4 rendWing:1:2','Просили автограф. Вышла гравировка.'],
  ['cliffDrop','Камнем вниз',A,E,2,'diveHit:19:27','Спорили, на какой высоте он откроет крылья. Едва успели.'],
  ['crimsonSky','Алый закат',A,L,2,'rendWing:4:6 diveHit:22:30','В журнале полётов одна запись. «В следующий раз выше».'],
  ['firstDragon','Первый из кладки',S,L,[2,1],'shield:1 scorch:7:10 breath:1 shift:1','Фитиль оставил кусочек скорлупы. Теперь в нём варят какао.','ux']
 ]
}
export const dragonGear={
 starter:[['nestHeart','Сердце Гнезда','На каждом третьем переключении Облика вместе с Божественным щитом получите 1 энергию.','Камень тёплый, даже если его забыть на льду.','forms']],
 normal:[
  ['roarPipe','Свисток вожака','Первый Боевой клич каждого хода даёт 4 Блока.','В комплекте две затычки для ушей.','roar'],
  ['coalTong','Щипцы истопника','При первом Дыхании Дракона за ход наложите ещё 3 Ожога на всех до взрыва.','Брать за холодный конец. Если найдёте.','cinders'],
  ['goldStraw','Золотая соломинка','Если в конце хода в руке остаётся карта с Выдержкой, получите 6 Блока.','Один конец в гнезде, другой в кружке с сиропом.','hoard']
 ],
 small:[
  ['skyBell','Колокол дозора','Первая смена Облика за ход даёт 4 Блока.','Пока звон слышен, крыша на месте.','forms'],
  ['rubyClasp','Рубиновая пряжка','Начните бой с 12 Блока и 7 Резерва.','На пряжке отпечатался целый рыцарский герб.','scarletWing']
 ],
 large:[
  ['choirHorn','Горн стаи','Начните бой со Вторым голосом 1. Боевые кличи звучат дважды.','У горниста внезапно нашёлся дуэт.','roar'],
  ['emberCradle','Колыбель из углей','Начните бой с 7 Вишнёвого угля. Каждое Дыхание Дракона оставляет Ожог.','Здесь Фитиль впервые подпалил свою колыбельную.','cinders']
 ]
}
export const dragonBrews=[
 ['fireTea','Чай из углей','Наложите 5 Ожога на всех и смените Облик.','common','dragon'],
 ['nestMilk','Молоко Гнезда','Получите 12 Блока. Все карты с Выдержкой в руке созревают на 2 хода.','rare','dragon'],
 ['echoWine','Горное эхо','Дважды звучит Боевой клич на 5 Блока. Возьмите карту.','rare','dragon'],
 ['sunFlask','Солнце во флаконе','Наложите 10 Ожога на всех и выпустите Дыхание Дракона.','epic','dragon']
]

export const dragonTerms=[
 ['forms','Облики','В Пламени удары карт сильнее на 2 и оставляют 1 Ожог. В Чешуе карты дают на 2 Блока больше. Вход в Чешую даёт 6 Блока.','Начинаете в Пламени. Смените Облик перед защитой.','fire'],
 ['shift','Жар Гнезда','Смена Облика даёт по делению Жара и Дыхания. Каждые три смены дают Божественный щит. С Сердцем Гнезда получите ещё 1 энергию.','Если Жара уже 2, одного поворота хватит для щита.','shield'],
 ['battlecry','Боевой клич','Бьёт всех или даёт Блок сразу. Каждый клич и каждый его повтор заряжают Дыхание Дракона на одно деление.','Два голоса и одна смена Облика запустят Дыхание.','sword'],
 ['burn','Ожог','Усиливает Язык пламени на величину Ожога. Мехи не удваивают копии Ожогов повторно. Первый раз за ход при сжигании хотя бы 4 Ожогов на одной цели вы получаете 3 Блока в I акте, 6 во II, 9 в III и 12 в IV. За каждые два прошедших хода добавьте ещё 2 Блока, максимум 10. Дыхание Дракона расходует весь Ожог цели, нанося за каждую единицу ещё 2 урона.','С 6 Ожога враг получит на 12 урона больше от Дыхания.','fire'],
 ['breath','Дыхание Дракона','За каждые три клича или смены Облика волна огня бьёт всех на 8 плюс 7 за каждый пройденный акт и 2 за каждый Ожог. В Пламени ещё +3. Прямой вызов с карты не сбрасывает счётчик.','В I акте в Пламени при 4 Ожога волна ударит на 19. Щит и Блок могут её остановить.','fire'],
 ['mature','Выдержка','В конце хода карта остаётся в руке и растёт до трёх раз. Розыгрыш сбрасывает рост. Лимит руки действует и при доборе.','После двух ходов Яйцо в золе бьёт на 12 сильнее.','cards'],
 ['choirDrake','Второй голос','Каждый заряд даёт ещё один повтор Боевого клича, до трёх кличей вместо одного.','При двух голосах и одном кличе получите сразу полную шкалу Дыхания.','sword'],
 ['slipstream','Попутный ветер','Первая смена Облика в каждом ходу даёт 1 энергию и карты по числу зарядов.','Ветер 2 даёт 1 энергию и две карты.','energy'],
 ['smolder','Вишнёвый уголь','После каждого Дыхания Дракона накладывает новый Ожог на живых врагов.','Уголь 3 оставляет 3 Ожога для следующей волны.','fire'],
 ['brooding','Соломенный сейф','В конце хода за каждую оставшуюся в руке карту с Выдержкой получите Блок.','Сейф 3 и две карты дают 6 Блока.','block'],
 ['rendWing','Срыв защиты','Убирает Блок и Божественные щиты врага. Снижает его Силу на указанное число, но не ниже нуля.','У противника 5 Силы. Срыв защиты 2 оставит 3.','vuln'],
 ['diveHit','Пикирование','Добавьте половину вашего Блока к удару. Если у врага осталось не больше половины ХП, удвойте сумму перед учётом Силы.','12 урона при 10 Блока превратятся в 34 по раненой цели.','sword']
]
export const dragonRefs={rendWing:['rendWing','block','shield','str'],rallyCall:['battlecry','block'],battlecry:['battlecry','breath'],roarHit:['battlecry'],emberHit:['burn'],incubate:['mature'],scorch:['burn'],kindle:['burn'],shift:['shift','forms','shield'],turnHit:['shift'],diveHit:['diveHit','block']}
const growth={nestEgg:6,oldCoin:5,agedGold:0,vaultFlight:10,copperEgg:4,nestMantle:4,hatchChorus:6,rubyShell:4,goldSpur:5}
export const retained=id=>Object.hasOwn(growth,id)
export const ageBonus=c=>c.age?(growth[c.id]||0)*c.age:0
export const ageDiscount=c=>c.age&&['agedGold','vaultFlight'].includes(c.id)?c.age:0
export function ageText(id){
 if(id==='nestMantle'||id==='rubyShell')return 'Выдержка даёт +4 Блока за ход'
 if(id==='copperEgg'||id==='hatchChorus'||id==='goldSpur')return 'Выдержка даёт +'+growth[id]+' урона за ход'
 return {nestEgg:'Выдержка даёт +6 урона за ход',oldCoin:'Выдержка даёт +5 Блока за ход',agedGold:'С Выдержкой дешевеет на 1 за ход',vaultFlight:'С Выдержкой за ход дешевеет на 1 и наносит на 10 урона больше'}[id]
}
const phrases={
 shift:n=>n===1?'Меняет Облик':'Меняет Облик '+n+' раза',
 battlecry:n=>'Боевой клич бьёт всех на '+n,rallyCall:n=>'Боевой клич даёт '+n+' Блока',
 choirDrake:n=>'Каждый Боевой клич звучит '+(n===1?'дважды':'трижды'),
 roarHit:n=>n+' урона и ещё по 2 за каждый Боевой клич в бою',
 turnHit:n=>n+' урона и ещё по 3 за каждую смену Облика в бою',
 slipstream:n=>'При первой смене Облика за ход получите 1 энергию и '+(n===1?'карту':'две карты'),
 scorch:n=>'Всем врагам +'+n+' Ожога',burn:n=>'Цели +'+n+' Ожога',
 emberHit:n=>n+' урона плюс Ожог цели',kindle:n=>'Удваивает исходный Ожог всех врагов и добавляет ещё '+n,
 breath:()=>'Выпускает Дыхание Дракона',smolder:n=>'После Дыхания на врагах остаётся '+n+' Ожога',
 incubate:n=>'Выдержка всех карт в руке растёт на '+(n===1?'один ход':'два хода'),
 brooding:n=>'В конце хода +'+n+' Блока за каждую карту с Выдержкой в руке',
 rendWing:n=>'Снимает весь Блок и все Божественные щиты цели. Снижает её Силу на '+n,
 diveHit:n=>n+' урона плюс половина Блока. Вдвое сильнее против цели с половиной ХП или меньше'
}
export const dragonText=(k,n)=>phrases[k]?.(n)
export function dragonStrike(b,k,n,e){
 if(k==='roarHit')n+=2*(b.cries||0)
 if(k==='turnHit')n+=3*(b.shifts||0)
 if(k==='emberHit')n+=e?.status?.burn||0
 if(k==='diveHit')n=(n+Math.floor(b.block/2))*(e?.hp*2<=e?.maxHp?2:1)
 return n+(b.form==='fire'?2:0)
}
export function dragonRules({block,draw,trigger,add,fx,hit,aoe,alive}){
 function init(s){
  const b=s.battle
  Object.assign(b,{form:'fire',cries:0,shifts:0,breathMeter:0})
  if(trigger(s,'choirHorn'))add(b.status,'choirDrake',1)
  if(trigger(s,'emberCradle'))add(b.status,'smolder',7)
  if(trigger(s,'rubyClasp')){block(s,12);add(b.status,'reserve',7)}
 }
 function scorch(s,n){for(const e of alive(s))add(e.status,'burn',n)}
 function breathe(s){
  const b=s.battle
  if(b.tongTurn!==b.turn&&trigger(s,'coalTong')){b.tongTurn=b.turn;scorch(s,3)}
  fx('breath')
  for(const e of alive(s)){
   const amount=(b.form==='fire'?11:8)+7*(s.act-1)+2*(e.status.burn||0)
   if(e.status.burn>=4&&b.cinderTurn!==b.turn){
     b.cinderTurn=b.turn
     block(s,3*s.act+Math.min(10,Math.floor((b.turn-1)/2)*2))
   }
   delete e.status.burn
   delete e.copiedBurn
   hit(s,e,amount)
  }
  if(b.status.smolder)scorch(s,b.status.smolder)
 }
 function charge(s){
  const b=s.battle
  b.breathMeter=((b.breathMeter||0)+1)%3
  if(!b.breathMeter)breathe(s)
 }
 function shift(s){
  const b=s.battle,p=b.status
  b.form=b.form==='fire'?'scale':'fire'
  b.shifts=(b.shifts||0)+1
  fx('aspect','hero',1,b.form)
  if(b.form==='scale')block(s,6)
  if(b.shiftTurn!==b.turn){
   b.shiftTurn=b.turn
   if(trigger(s,'skyBell'))block(s,4)
   if(b.hand.some(c=>retained(c.id)&&!(c.age>=3))&&trigger(s,'eggPouch'))grow(b,1)
   if(p.slipstream){gainEnergy(b);draw(s,p.slipstream)}
  }
  if(!(b.shifts%3)){
   add(p,'shield',1);fx('divine','hero',1)
   if(trigger(s,'nestHeart'))gainEnergy(b)
  }
  charge(s)
 }
 function grow(b,n){
  const cards=b.hand.filter(c=>retained(c.id))
  for(const c of cards)c.age=Math.min(3,(c.age||0)+n)
  return cards
 }
 function keep(s){
  const b=s.battle,kept=grow(b,1)
  if(kept.length){
   block(s,(b.status.brooding||0)*kept.length+(trigger(s,'goldStraw')?6:0))
   if(trigger(s,'scaleWall'))add(b.status,'reserve',2*kept.length)
  }
  for(const c of b.hand)if(!retained(c.id))b.discard.push(c)
  b.hand=kept
 }
 function apply(s,k,n,t){
  const b=s.battle,p=b.status
  switch(k){
   case 'shift':for(let i=0;i<n;i++)shift(s);break
   case 'battlecry':case 'rallyCall':
    for(let i=0;i<Math.min(3,1+(p.choirDrake||0));i++){
     b.cries=(b.cries||0)+1
     if(b.pipeTurn!==b.turn&&trigger(s,'roarPipe')){b.pipeTurn=b.turn;block(s,4)}
     if(k==='battlecry')aoe(s,n)
     else block(s,n)
     charge(s)
    }
    break
   case 'burn':if(t.hp)add(t.status,'burn',n);break
   case 'scorch':scorch(s,n);break
   case 'kindle':for(const e of alive(s)){
     const copied=Math.max(0,(e.status.burn||0)-(e.copiedBurn||0))
     add(e.status,'burn',n+copied)
     e.copiedBurn=(e.copiedBurn||0)+copied
    }break
   case 'breath':breathe(s);break
   case 'incubate':grow(b,n);break
   case 'rendWing':
    if(t.block){fx('block',b.enemies.indexOf(t),-t.block).block=0;t.block=0}
    if(t.status.shield){delete t.status.shield;fx('shield',b.enemies.indexOf(t))}
    if(t.status.str)t.status.str=Math.max(0,t.status.str-n)
    break
   default:return false
  }
  return true
 }
 function drink(s,id){
  if(id==='fireTea'){scorch(s,5);shift(s)}
  if(id==='nestMilk'){block(s,12);grow(s.battle,2)}
  if(id==='echoWine'){apply(s,'rallyCall',5);apply(s,'rallyCall',5);draw(s,1)}
  if(id==='sunFlask'){scorch(s,10);breathe(s)}
 }
 return {init,apply,keep,drink}
}

export function dragonBrief(c,b,steps,values){
 const num=(i=0)=>({text:String(values[i]?.[0]??steps[i][1]),change:Math.sign((values[i]?.[0]??steps[i][1])-steps[i][1])})
 const t=(...xs)=>xs.map(x=>typeof x==='string'?{text:x,change:0}:x)
 const age=' · '+(c.age||0)+'/3'
 const n=steps[0][1],m=steps[1]?.[1]
 const strip=loss=>'−щит, −Блок, −'+loss+' Силы'
 const dive=' с ½ Блока. ×2 ≤50% ХП врага'
 switch(c.id){
  case 'dragonStrike':return t(num(),' урона')
  case 'dragonGuard':return t(num(),' Блока')
  case 'drakeCall':return t(num(),' урона. Клич на '+m)
  case 'hushPups':return t(num(),' Блока. Клич +'+m)
  case 'ironFeather':return t('Блок ',num(),'. Клич +'+m+' Блока. '+strip(steps[2][1]))
  case 'galeNote':return t('Всем '+n+'. Добор '+m)
  case 'twinThroat':return t('Кличи ×'+(n+1))
  case 'rumbleHall':return t(num(),' урона. Клич +'+m+' Блока')
  case 'cliffDrop':return t(num(),' урона'+dive)
  case 'peakChoir':return t('Всем ',num(),'. Кличи '+m+'×2 и +'+steps[2][1]+' Блока')
  case 'flipWing':case 'auroraWing':return t('Облик ×'+n+'. Добор '+m)
  case 'turnTail':case 'loopWing':return t(num(),' урона. Облик ×'+m)
  case 'shedScale':return t(num(),' Блока и смена Облика')
  case 'tailWind':return t('За 1-ю смену Облика в ход +1⚡, добор '+n)
  case 'coalShower':return t('Всем Ожог '+n+'. Блок ',num(1))
  case 'fireTongue':return t(num(),' урона. Ожог '+m+'. Клич на '+steps[2][1])
  case 'hotBellows':return t('Всем Ожог ×2 и +'+n+'. +1 карта')
  case 'smokeRing':return t('Всем Ожог '+n+'. Дыхание. Добор '+steps[2][1])
  case 'cherryCoal':return t('Дыхание. После каждого Ожог '+n)
  case 'caldera':return t('Всем ',num(),' урона и '+m+' Ожога. Дыхание')
  case 'nestEgg':return t(num(),' урона'+age)
  case 'oldCoin':case 'agedGold':return t(num(),' Блока'+(m?' и добор':'')+age)
  case 'hotVault':return t('Выдержка +'+n+'. Добор')
  case 'goldNest':return t('За Выдержку +'+n+' Блока')
  case 'vaultFlight':return t('Всем ',num(),age)
  case 'scaleMail':return t(num(),' Блока. Резерв '+m+'. Смена Облика')
  case 'redTalon':return t('−'+n+' Блока. Удар ',num(1),'. Клич +'+steps[2][1]+' Блока')
  case 'glareWing':return t(strip(n)+'. Клич +'+m+' Блока. Удар ',num(2))
  case 'crimsonSky':return t(strip(n)+'. ',num(1),dive)
  case 'firstDragon':return t('Щит, всем Ожог '+m+', Дыхание и Облик')
 }
}
