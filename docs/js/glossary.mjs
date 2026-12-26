import {buildEffects} from './builds.mjs'
import {spirits,spiritInfo} from './pack.mjs'
import {STATUS,cardInfo,ENEMIES} from './engine.mjs'
import {planFor} from './forecast.mjs'

const examples={
 wager:'Карта стоила 2 энергии, но вы заплатили только 1. Враг не получит Блок.',
 pressDie:'После Атаки сыграйте Навык, затем снова Атаку. Пресс не нагреется. Талант тоже прерывает серию. С началом нового хода серия сбрасывается.',
 dieHeat:'Если каждый повтор даёт 3 заряда, две Атаки подряд добавят 3 заряда, а три Атаки — 6.',
 storedHeat:'При 3 зарядах вместо двух ударов по 7 враг нанесёт два по 10.',
 bellTone:'Можно начать с Навыка, а затем сыграть Атаку. Две Атаки подряд звон не остановят.',
 bottleTax:'Если каждый флакон усиливает удар на 2, с двумя зельями на поясе вы получите на 4 урона больше за удар.',
 drainCell:'Допустим, каждая единица энергии усиливает удар на 2. Если оставить 3 энергии, враг ударит на 6 сильнее.',
 shortFuse:'Если одна Атака снижает урон залпа на 5, две снизят его на 10. Карта с двойным ударом снизит урон только на 5.',
 unguarded:'Чтобы закрыть брешь и убрать бонус урона врага, сыграйте любую карту с типом „Навык“ — даже если она не даёт Блок, а просто берёт карты.',
 taunt:'Одиночный удар примет защитник. Удар по всем врагам достанет и союзника за его спиной.',
 stolen:'Если враг украл 12 монет, а за победу положено ещё 8, вы получите 20 монет.',
 timer:'Если на значке единица, враг даст залп или сбежит при следующем действии.',
 mirror:'После Атаки сыграйте Навык. Если вместо него сыграть Талант, а затем снова Атаку, враг получит 9 Блока. Стойка помнит последний тип даже между ходами.',
 magnetism:'Если остался один Навык, сначала сыграйте Атаку. Так враг не успеет усилить защиту перед ударом.',
 frostShell:'Если осталась одна Атака, сыграйте самую сильную. Щит появится только после неё.',
 rage:'Можно сыграть три Навыка и одну Атаку. Даже одной Атаки хватит, чтобы враг не получил Силу.',
 bark:'Сыграйте хотя бы одну Атаку. Даже если весь её урон поглотит Блок, кора не усилит защиту врага.',
 revive:'Если у врага было максимум 50 ХП, он вернётся с 10 ХП. Следующий удар той же карты уже может его добить.',
 str:'Удар на 6 при Силе 2 нанесёт 8. Двойной удар получит бонус дважды.',
 dex:'При Ловкости 2 «Крышка бочонка» даст 7 блока вместо 5.',
 weak:'Удар на 12 превратится в 9. Урон округляется вниз.',
 vuln:'Под Уязвимостью удар на 8 снимет 12 здоровья до учёта блока.',
 poison:'До Возвышения VII Яд 4 снимет 4 здоровья, а на следующем ходу ещё 3, даже если есть блок.',
 shield:'При двух ударах по 9 один щит погасит первый, а второй примет блок.',
 regen:'Регенерация 3 восстановит сначала 3, затем 2 и 1 здоровье.',
 thorns:'При Шипах 3 за два удара враг получит 6 урона, даже если их поглотил блок.',
 ritual:'Ритуал 2 даст за три следующих хода 6 Силы.',
 armor:'Кираса 3 начнёт каждый ход с 3 блока.',
 storm:'Гроза 4 попадёт по каждому из двух врагов на 4.',
 venom:'С Токсином 2 обычный «Удар кружкой» наложит ещё 2 Яда.',
 echo:'С Эхом «Удар кружкой» ударит дважды за 1 энергию.',
 nextFree:'После Остановки можно бесплатно сыграть «За Таверну!». Атака не тратит заряд.',
 nextEnergy:'При Запасе 2 следующий ход начнётся с 5 энергии вместо 3.',
 bleed:'Кровотечение 2 отнимет 2 здоровья сейчас и 1 в конце следующего хода.',
 spring:'Родник 1 даст в начале хода 6 карт вместо 5.',
 acid:'Кислота 3 и два самоцвета дадут каждому врагу 6 Яда.',
 hold:'Если из 10 блока враг пробьёт 6, оставшиеся 4 перейдут на следующий ход.',
 evade:'При Заслоне 1 первая попытка наложить Слабость снимет Заслон.',
 exhaust:'Сожжённый «Ночной перекус» не вернётся при перетасовке. В следующем бою он снова доступен.',
 triplet:'Сыграйте обычную и золотую «Крышку бочонка». 1 + 2 метки дадут копию ★ с двумя срабатываниями.',
 gem:'Самоцвет стоит 0 и даёт по 1 Силы и Ловкости. У Алхимика он также даёт 4 блока.',
 chain:'Сыграйте три карты подряд. Каждый враг получит молнию на 4, следующий платный навык обойдётся в 0.'
}
const extra={
 surge:['Энергия до оплаты','Для урона важен запас энергии в момент выбора карты. Её стоимость вычитается уже после подсчёта.','У вас 3 энергии. «Разряд небес» за 2 нанесёт каждому врагу 7 × 3 = 21 урона до усилений.','energy'],
 block:['Блок','Поглощает урон от ударов. Остаток обычно исчезает в начале вашего хода.','С 8 блока при ударе на 11 вы потеряете 3 здоровья.','block'],
 hit:['Удар','Урон атаки меняют Сила, Слабость и Уязвимость. Затем срабатывают щит и блок.','При ударе на 10 и блоке цели 3 она потеряет 7 здоровья.','sword'],
 pair:['Двойной удар','Две независимые атаки по одной цели. У каждой свой расчёт защиты.','Первым ударом можно снять щит, а вторым добить врага.','sword'],
 all:['Удар по всем','Бьёт каждого живого врага с учётом его защиты.','При ударе на 7 враг без блока потеряет 7 здоровья, а враг с блоком 5 потеряет 2.','target'],
 gold:['Золотая карта ★','Улучшенная версия карты. Числа или стоимость меняются. Ковка сохраняется до конца похода.','«Удар кружкой» наносит 6 урона, а его версия ★ наносит 10.','star'],
 curse:['Проклятие','Мешает добору полезных карт. Условия штрафа указаны на самой карте.','Если оставить обычный «Скам» в руке до конца хода, он отнимет 3 здоровья.','skull'],
 status:['Карта статуса','Особая карта помехи. Её можно разыграть, чтобы расчистить колоду в бою.','«Иней» при доборе накладывает Слабость. Золотой «Иней» её не накладывает.','cards'],
 seal:['Осколки Печати Таверны','Соберите все три в одном забеге, чтобы открыть тайный акт за троном Архилича.','Купите осколок в лавке, выберите второй на привале и победите усиленную элиту. Обычная цена в лавке — 60 монет, с Монетой маскота — 45.','relic'],
 alchemy:['Алхимия','Каждая третья карта Алхимика, кроме самоцветов, статусов и проклятий, создаёт бесплатный Кровавый самоцвет.','Атака, навык и ещё атака дадут самоцвет. Его можно разыграть сразу.','potion'],
 power:['Талант','Даёт постоянный эффект до конца боя и уходит в стопку талантов.','После «На кураже» Ритуал будет добавлять Силу каждый ход.','star'],
 draw:['Добор','Берите карты из стопки добора. Когда она опустеет, сброс перемешается. В руке максимум 10 карт.','При 9 картах в руке из добора 2 поместится одна.','deck'],
 discard:['Сброс','Сюда попадают сыгранные обычные карты и остаток руки в конце хода.','После пяти ударов их можно снова добрать, когда сброс перемешается.','discard'],
 energy:['Энергия','Оплачивает карты. Базовый запас восстанавливается в начале каждого хода.','Из 3 энергии после карты за 2 останется 1.','energy'],
 lightning:['Молния','Урон по всем врагам без бонуса Силы. Щиты поглощают разряд. У Архонта молния сначала снимает блок.','При молнии на 4 обычный противник с 1 блоком потеряет 3 здоровья.','lightning'],
 clean:['Очищение','Снимает отрицательные эффекты в порядке Яд, Слабость, Уязвимость, Кровотечение.','При Яде 6 и Слабости 1 одно очищение уберёт весь Яд.','evade'],
 heal:['Лечение','Верните потерянное здоровье в пределах максимума.','При 70 из 72 лечение на 5 восстановит только 2 здоровья.','hp'],
 copy:['Временная копия','Случайно выбирает в руке карту, кроме временных, и создаёт копию на один розыгрыш. Копии не дают метки Триплета.','Сыгранная копия отправится в сожжённые карты, оригинал останется в руке.','cards'],
 polish:['Позолота','Улучшает карты в руке слева направо до конца боя. Карты со звездой пропускает.','Временная ★ даст две метки Хранительнице. После боя карта вернётся к прежней версии.','star'],
 combo:['Комбо','Удар сильнее за каждую карту, сыгранную на этом ходу до него.','После двух карт «Скачок пинга» нанесёт на 6 больше.','sword'],
 rewind:['Перемотка хода','Возвращает стартовую энергию и доступные карты из начальной руки. Лишние карты уходят в сброс. Сыгранные таланты и сожжённые карты не вернутся.','Урон останется на противнике, а «Удар кружкой» из начальной руки можно будет применить снова.','clock'],
 extra:['Пропуск хода','Враги пропускают действия и срабатывание Яда. Ваш следующий ход начнётся сразу.','Получив один пропуск, можно завершить ход перед опасным ударом и снова атаковать.','clock']
}
export const terms=Object.fromEntries(Object.entries(STATUS).map(([id,t])=>[id,{
 name:({dex:'Ловкость · Укрепление',chain:'Цепь времени · Цепной разряд'})[id]||t.name,
 desc:t.desc,example:t.example||examples[id],icon:t.icon||({triplet:'star',chain:'lightning',exhaust:'fire'})[id]||id
}]))
for(const [id,[name,desc,example,icon]] of Object.entries(extra))terms[id]={name,desc,example,icon}
terms.fleet={name:'Дроны и Магнетизм',desc:'Пять мест на орбите. После вашего хода ударный дрон атакует, щитовой даёт блок, энергетический заряжает следующий ход и исчезает. Шестой дрон активирует и вытесняет самого старого.',example:'Магнетизм 1 делает ударного дрона с уроном 3 сильнее на 1 и даёт Божественный щит.',icon:'energy'}
terms.accessory={name:'Аксессуары',desc:'После седьмого этажа первого и второго актов выберите одну из четырёх реликвий. Она действует до конца похода.',example:'С Метрономом шестая карта за ход повторно даст 5 блока.',icon:'relic'}
terms.leaps={name:'Прыгающий Хрип',desc:'Даёт соседу справа +2 ХП и передаёт ему этот Хрип. Если справа никого нет, прыгает влево. До восьми прыжков на одном духе. Дух без соседа активирует Хрип, но передать его некому.',example:'При Эхе ×2 Прыгун передаст Медведю два Хрипа. Медведь затем совершит четыре прыжка, если останется сосед.',icon:'rattle'}
for(const [kind,d] of Object.entries(spirits)){
 const info=spiritInfo({status:{}},{kind,bonus:0,jumps:0})
 terms[kind]={name:d.name,desc:d.hp+' ХП. '+info,example:({
   wolf:'При Провокации Волк укусит защитника. Новый Хрип Волка будет на 1 сильнее.',
   frog:'Прыгун перед Фениксом отдаст ему 2 ХП. Когда Феникс сгорит, он передаст Хрип дальше.',
   phoenix:'Перерождение уже есть. Ложная смерть оставит его нетронутым.',
   bear:'Если на героя идёт 15 урона, Медведь с 11 ХП примет 11, его Хрип поглотит остаток.'
 })[kind],icon:({wolf:'packPower',frog:'rattle',phoenix:'reborn',bear:'thorns'})[kind]}
}
const refs={
  ...Object.fromEntries(Object.entries(buildEffects).map(([k,v])=>[k,[k,...v.refs]])),
  callWolf:['wolf','pack','rattle','packPower'],callBear:['bear','pack','rattle','block','thorns'],callFrog:['frog','pack','rattle','leaps'],
  callBird:['phoenix','pack','rattle','reborn'],feign:['rattle','rattleEcho'],chorus:['rattle','rattleEcho'],toll:['rattle'],
  release:['pack','rattle','reborn'],leapGift:['leaps','rattle'],recall:['pack','gold'],mendPack:['pack'],
  swapFront:['pack'],allReborn:['reborn','pack'],devour:['rattle','energy','draw'],claw:['hit','rattle'],
  packBite:['hit','packPower','pack'],leapBite:['hit','leaps'],packLeader:['packLeader','rattle'],packHatch:['packHatch','reborn'],
  soulNet:['soulNet','rattle','block'],packFury:['packFury','packPower'],
  botCell:['botCell','fleet'],botGuard:['botGuard','fleet'],botGun:['botGun','fleet'],magnet:['magnet','fleet','shield'],sift:['sift','exhaust'],ashWard:['ashWard','exhaust'],wisp:['wisp','exhaust'],flux:['flux','exhaust'],flare:['flare','shield'],enrich:['enrich','gem'],carrier:['carrier','poison'],salvage:['salvage','energy'],
 bash:['hit','block'],weakAll:['weak'],gilded:['hit','gold'],combo:['hit','combo'],surge:['surge','all','energy'],
 poisonAll:['poison'],multiply:['poison'],pike:['hit','thorns'],sting:['hit','poison'],prime:['gold','gem'],
 polish:['polish','gold'],copy:['copy','exhaust'],rewind:['rewind','energy'],extra:['extra']
}
const BOUND_START='(?<![А-Яа-яЁё])',BOUND_END='(?![А-Яа-яЁё])'
const termRx=p=>new RegExp(BOUND_START+'(?:'+p+')','iu')
const textPatterns=[
 ['shield',termRx('божественн\\S*\\s+щит')],
 ['backflash',termRx('осколк\\S*\\s+солнц')],
 ['delayedBolt',termRx('отложенн\\S*\\s+гроз')],
 ['delayedGuard',termRx('двойн\\S*\\s+маятник|отложенн\\S*\\s+блок')],
 ['delayedDraw',termRx('отложенн\\S*\\s+добор')],
 ['moduleFusion',termRx('слияни\\S*\\s+модул')],
 ['packPower',termRx('сил\\S*\\s+стаи')],
 ['rattleEcho',termRx('повтор\\S*\\s+(?:всех\\s+)?хрип|эх\\S*\\s+хрип')],
 ['tavernLevel',termRx('уров\\S*\\s+таверн')],
 ['salvage',termRx('лучш\\S*\\s+карт\\S*\\s+(?:из\\s+)?сброс')],
 ['duplicate',termRx('удвоени|сработает\\s+дважды')],
 ['gem',termRx('кровав\\S*\\s+самоцвет|самоцвет')],
 ['chain',termRx('цепн\\S*\\s+разряд|цеп\\S*\\s+времен')],
 ['triplet',termRx('триплет')],
 ['balm',termRx('цветени')],
 ['thorns',termRx('шип(?:а|ы|ов|ам|ами)?'+BOUND_END)],
 ['poison',termRx('яд(?:а|ом|у)?'+BOUND_END+'|отрав')],
 ['bleed',termRx('кровотечени')],
 ['weak',termRx('слабост')],
 ['vuln',termRx('уязвимост')],
 ['str',termRx('сил(?:а|ы|у|ой)'+BOUND_END+'(?!\\s+стаи)')],
 ['dex',termRx('ловкост')],
 ['regen',termRx('регенераци')],
 ['ritual',termRx('ритуал')],
 ['armor',termRx('кирас')],
 ['storm',termRx('гроз(?:а|ы|у|ой)'+BOUND_END)],
 ['venom',termRx('токсин')],
 ['echo',termRx('эх(?:о|ом|а)'+BOUND_END+'(?!\\s+хрип)')],
 ['nextFree',termRx('остановк')],
 ['nextEnergy',termRx('запас\\S*\\s+энерги')],
 ['spring',termRx('родник')],
 ['acid',termRx('кислот')],
 ['hold',termRx('стойкост')],
 ['evade',termRx('заслон')],
 ['reserve',termRx('резерв')],
 ['overheat',termRx('перегрев')],
 ['enrich',termRx('огранк')],
 ['voltage',termRx('напряжени')],
 ['magnet',termRx('магнетизм')],
 ['botGun',termRx('ударн\\S*\\s+дрон')],
 ['botGuard',termRx('щитов\\S*\\s+дрон')],
 ['botCell',termRx('энергодрон|энергетическ\\S*\\s+дрон')],
 ['fleet',termRx('дрон|орбит|мега-дрон')],
 ['wolf',termRx('волк(?:а|у|ом|и|ов)?'+BOUND_END)],
 ['bear',termRx('медвед')],
 ['frog',termRx('прыгуч\\S*\\s+дух|прыгун')],
 ['phoenix',termRx('феникс')],
 ['leaps',termRx('прыгающ\\S*\\s+хрип|прыжк')],
 ['reborn',termRx('перерождени')],
 ['rattle',termRx('хрип')],
 ['pack',termRx('дух(?:и|ов|ам|а|ом)?'+BOUND_END+'|ста(?:я|и|ю|ей|е)'+BOUND_END)],
 ['doubloons',termRx('дублон')],
 ['smuggling',termRx('контрабанд')],
 ['salvo',termRx('бортов\\S*\\s+залп')],
 ['kegs',termRx('боч(?:к|ек)')],
 ['mixture',termRx('микстур')],
 ['lightning',termRx('молни')],
 ['exhaust',termRx('сжиган|сгорает|сожгите|сожжённ')],
 ['curse',termRx('проклят|долг\\s+трактиру|скам'+BOUND_END)],
 ['status',termRx('статус|пуст\\S*\\s+ролл|ине(?:й|я)'+BOUND_END)],
 ['power',termRx('талант')],
 ['gold',termRx('золот\\S*\\s+карт|станов\\S*\\s+золот|улучш\\S*\\s+\\S+\\s+случайн|★')],
 ['extra',termRx('пропускают\\s+действи|пропуск\\S*\\s+ход')],
 ['clean',termRx('снимет|снимите')],
 ['block',termRx('блок(?:а|ом|у)?'+BOUND_END)],
 ['heal',termRx('восстанов|исцел|лечени')],
 ['draw',termRx('возьмите|берите|доберите|добор|\\+\\d+\\s+карт|\\d+\\s+карт(?:у|ы)'+BOUND_END)],
 ['discard',termRx('сброс')],
 ['energy',termRx('энерги')]
]
export function textTerms(text){
 if(!text)return []
 const hits=[]
 for(const [key,rx] of textPatterns){
  const m=rx.exec(text)
  if(m&&terms[key])hits.push([m.index,key])
 }
 return [...new Set(hits.sort((a,b)=>a[0]-b[0]).map(v=>v[1]))]
}
export const mechanics={keeper:'triplet',chrono:'chain',alchemist:'alchemy',mech:'fleet',pack:'pack',pirate:'doubloons'}
export function cardTerms(c,hero){
 const v=cardInfo(c)
 const keys=new Set(v.ops.flatMap(([k])=>refs[k]||[k]))
 if(['power','curse','status'].includes(v.type))keys.add(v.type)
 if(v.id==='gem'){keys.add('gem');keys.add('block')}
 if(v.id==='frostbite'&&!c.gold)keys.add('weak')
 if(v.exhaust||c.temp)keys.add('exhaust')
 if(c.triplet||(hero==='keeper'&&!c.temp&&!['curse','status'].includes(v.type)))keys.add('triplet')
 if(hero==='chrono')keys.add('chain')
 if(hero==='alchemist')keys.add('alchemy')
 if(hero==='pack')keys.add('pack')
 if(hero==='pirate')for(const key of ['doubloons','salvo','smuggling','kegs'])keys.add(key)
 if(hero==='mech')keys.add('fleet')
 if(c.gold||!c.temp)keys.add('gold')
 return [...keys]
}
// В этих двух статусах хранится тип карты. Остальные значения — обычные счётчики.
export function statusValue(id,n){
 if(id==='mirror'||id==='pressDie')return n===1?'Атака':n===2?'Навык':''
 return n
}
export function enemyStatusHint(id,n,battle){
 if(id==='unguarded')return battle.skills?'Брешь закрыта до конца хода.':'Брешь открыта. У врага +'+n+' к базовому урону каждого удара.'
 if(id!=='pressDie'&&id!=='mirror')return ''
 const type=statusValue(id,n)
 if(!type)return ''
 const next=type==='Атака'?'Навык':'Атаку'
 const last=id==='mirror'?'В стойке сохранён тип «'+type+'»':'Последняя карта — «'+type+'»'
 return last+'. Сейчас лучше сыграть '+next+'.'
}
export function battleTerms(s){
 const b=s.battle
 const statuses=[]
 function collect(name,subject){
  const values=Object.entries(subject.status).filter(([,n])=>n)
  if(subject.block)values.unshift(['block',subject.block])
  if(subject.skip)values.push(['extra',subject.skip])
  if(values.length)statuses.push({name,values})
 }
 collect('Вы',b)
 if(s.hero==='pirate')statuses.push({name:'Золотой флот',values:[['doubloons',b.doubloons],['salvo',b.salvos],['kegs',b.kegs]]})
 if(b.drones?.length)statuses.push({name:'Орбита',values:b.drones.map(d=>[({energy:'botCell',shield:'botGuard',attack:'botGun'})[d.type],d.power])})
 if(b.pack)statuses.push({name:'Стая духов',values:[['pack',b.pack.length],['rattle',b.rattles],...new Set(b.pack.map(d=>d.kind)),['reborn',b.pack.filter(d=>d.reborn).length]]})
 const foes=[]
 for(const e of b.enemies)if(e.hp>0){
  const name=ENEMIES[e.id].name
  collect(name,e)
  foes.push({name,plan:planFor(s,e)})
 }
 const hand=[...new Set(b.hand.flatMap(c=>cardTerms(c)).filter(k=>k!=='gold'||b.hand.some(c=>c.gold||c.id==='goldleaf'||c.id==='crown'||c.id==='distill')))]
 return {statuses,foes,hand,mechanic:mechanics[s.hero]}
}
