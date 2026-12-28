import {buildEffects} from './builds.mjs'
import {spirits,spiritInfo} from './pack.mjs'
import {STATUS,cardInfo,ENEMIES} from './engine.mjs'
import {planFor} from './forecast.mjs'

import {murlocRefs} from './murloc.mjs'
import {dragonRefs,retained} from './dragon.mjs'
const examples={
 leadAttack:'Начните с Атаки. Даже дешёвый удар сразу снизит урон противника.',
 leadSkill:'Сыграйте Навык первым. Если начать с Таланта, распустить нить уже не выйдет.',
 reserveTax:'Проверьте намерение перед последней картой. Оставьте 1 энергию, чтобы убрать бонус.',
 diveHunt:'Одной Атаки до конца хода хватит, чтобы сорвать налёт.',
 ventSteam:'Сыграйте две карты до залпа. Каждая снизит его урон.',
 shardStorm:'После второй карты сверьтесь с намерением. Третья и четвёртая добавят осколков.',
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
 stolen:'Враг бьёт на 7 и крадёт 10 монет. С 6 Блока вы потеряете 1 ХП и 10 монет. С 7 Блока сохраните и здоровье, и деньги.',
 timer:'Если на значке единица, враг даст залп или сбежит при следующем действии.',
 mirror:'После Атаки сыграйте Навык. Если вместо него сыграть Талант, а затем снова Атаку, враг получит 9 Блока. Стойка помнит последний тип даже между ходами.',
 magnetism:'Если остался один Навык, сначала сыграйте Атаку. Так враг не успеет усилить защиту перед ударом.',
 frostShell:'Если осталась одна Атака, сыграйте самую сильную. Щит появится только после неё.',
 rage:'Можно сыграть три Навыка и одну Атаку. Даже одной Атаки хватит, чтобы враг не получил Силу.',
 bark:'Сыграйте хотя бы одну Атаку. Даже если весь её урон поглотит Блок, кора не усилит защиту врага.',
 revive:'Если у врага было максимум 50 ХП, он вернётся с 10 ХП. Следующий удар той же карты уже может его добить.',
 str:'Удар на 6 при Силе 2 нанесёт 8. Двойной удар получит бонус дважды.',
 dex:'При Ловкости 2 «Крышка бочонка» даст 7 Блока вместо 5. «Иней» по-прежнему даст 2 Блока.',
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
 gem:'С Огранкой 2 обычный Самоцвет даст 7 Блока и +3 Силы. В конце хода останется +1 Силы. Ловкость не изменится.',
 chain:'Сыграйте три карты подряд. Каждый враг получит молнию на 4, следующий платный навык обойдётся в 0.'
}
const extra={
 tillHit:['Кошель','За каждые 20 монет в кошеле удар наносит на 1 урон больше. Монеты остаются у вас.','С 59 монетами удар на 8 нанесёт 10 урона.','sword'],
 discardHit:['Запас в сбросе','Каждая карта в сбросе добавляет 1 урон. После замешивания сброса в колоду бонус пропадает.','Три карты в сбросе усилят удар на 3.','cards'],
 flaskWall:['Пояс зелий','Каждое зелье на поясе даёт ещё 4 Блока. Зелья не расходуются.','С двумя зельями вместо 6 Блока получите 14.','potion'],
 reroll:['Ролл витрины','Заменяет непроданные товары в Лавке. Замороженный товар остаётся на месте. Реликвии меняются, пока есть ещё не показанные. Новая попытка стоит на 15 монет дороже.','Обычные цены за один визит — 20, 35 и 50 монет. С подарком «За счёт Боба» первый ролл стоит 0 вместо 20.','reroll'],
 overclock:['Разгон дронов','Магнетизм усиливает дронов, которые уже на орбите. Перегрев усиливает новых ударных и щитовых дронов при запуске.','При Перегреве 2 щитовой дрон начнёт с 5 Блока. Магнетизм 1 после запуска поднимет его защиту до 6.','energy'],
 surge:['Энергия до оплаты','Для урона важен запас энергии в момент выбора карты. Её стоимость вычитается уже после подсчёта.','У вас 3 энергии. «Разряд небес» за 2 нанесёт каждому врагу 7 × 3 = 21 урона до усилений.','energy'],
 block:['Блок','Поглощает урон от ударов. Остаток обычно исчезает в начале вашего хода.','С 8 блока при ударе на 11 вы потеряете 3 здоровья.','block'],
 hit:['Удар','Урон атаки меняют Сила, Слабость и Уязвимость. Затем срабатывают щит и блок.','При ударе на 10 и блоке цели 3 она потеряет 7 здоровья.','sword'],
 pair:['Двойной удар','Две независимые атаки по одной цели. У каждой свой расчёт защиты.','Первым ударом можно снять щит, а вторым добить врага.','sword'],
 all:['Удар по всем','Бьёт каждого живого врага с учётом его защиты.','При ударе на 7 враг без блока потеряет 7 здоровья, а враг с блоком 5 потеряет 2.','target'],
 gold:['Золотая карта ★','Улучшенная версия карты. Числа или стоимость меняются. Ковка сохраняется до конца похода.','«Удар кружкой» наносит 6 урона, а его версия ★ наносит 10.','star'],
 curse:['Проклятие','Мешает добору полезных карт. Условия штрафа указаны на самой карте. Ловкость не усиливает Блок от проклятий.','Если оставить обычный «Скам» в руке до конца хода, он отнимет 3 здоровья.','skull'],
 status:['Карта статуса','Карта-помеха. Её можно разыграть, чтобы освободить место в руке. Ловкость не усиливает Блок от статусов.','«Иней» при доборе накладывает Слабость, при розыгрыше даёт 2 Блока. «Иней» ★ даёт 6 Блока без Слабости.','cards'],
 seal:['Осколки Печати Таверны','Соберите все три в одном забеге, чтобы открыть тайный акт за троном Архилича.','Купите осколок в лавке, выберите второй на привале и победите усиленную элиту. Обычная цена в лавке — 60 монет, с Монетой Леди HSRegina — 45.','relic'],
 alchemy:['Алхимия','Каждая третья карта Алхимика, кроме самоцветов, статусов и проклятий, создаёт бесплатный Кровавый самоцвет.','Атака, навык и ещё атака дадут самоцвет. Его можно разыграть сразу.','potion'],
 power:['Талант','Даёт постоянный эффект до конца боя и уходит в стопку талантов.','После «На кураже» Ритуал будет добавлять Силу каждый ход.','star'],
 prizeCut:['Выигрыш','После добора билет достаётся случайной карте в руке с ценой выше нуля. До конца хода она стоит на 1 меньше, а с «Розыгрышем» ★ становится бесплатной. Если все карты бесплатны, остаётся только добор.','В руке две карты за 0 и одна за 3. Скидка точно достанется третьей карте. В этот ход она стоит 2, а с золотым билетом — 0.','energy'],
 draw:['Добор','Берите карты из стопки добора. Когда она опустеет, сброс перемешается. В руке максимум 10 карт.','При 9 картах в руке из добора 2 поместится одна.','deck'],
 discard:['Сброс','Сюда попадают сыгранные обычные карты и остаток руки в конце хода.','После пяти ударов их можно снова добрать, когда сброс перемешается.','discard'],
 energy:['Энергия','Оплачивает карты. Можно держать до 15 энергии одновременно. Базовый запас восстанавливается в начале хода.','Из 3 энергии после карты за 2 останется 1.','energy'],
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
terms.accessory={name:'Аксессуары',desc:'После седьмого этажа первого и второго актов выберите одну из четырёх реликвий. Она действует до конца похода. Подарок со входа даёт ещё один малый аксессуар в начале Забега дня.',example:'С Метрономом шестая карта за ход повторно даст 5 блока.',icon:'relic'}
terms.leaps={name:'Прыгающий Хрип',desc:'Прыгун передаёт соседу справа Хрип и даёт ему +'+spirits.frog.power+' ХП за прыжок. От другого духа каждый прыжок даёт +2 ХП. Если справа никого нет, прыгает влево. Прыжки переходят к соседу и исчезают у отправителя. Если соседей нет, они остаются у духа. Эхо повторяет только родной Хрип.',example:'При Эхе ×2 Прыгун передаст Медведю два прыжка. Медведь дважды даст Блок и Шипы, а эти два прыжка передаст соседу один раз.',icon:'rattle'}
for(const [kind,d] of Object.entries(spirits)){
 const info=spiritInfo({status:{}},{kind,bonus:0,jumps:0})
 terms[kind]={name:d.name,desc:d.hp+' ХП. '+info,example:({
   wolf:'При Провокации Волк укусит защитника. Новый Хрип Волка будет на 1 сильнее.',
   frog:'Прыгун даст Фениксу справа +'+d.power+' ХП. Когда Феникс сгорит, он передаст Хрип и +2 ХП следующему духу.',
   phoenix:'Перерождение уже есть. Ложная смерть оставит его нетронутым.',
   bear:'Если враг бьёт на '+(d.hp+d.power)+', Медведь примет '+d.hp+' урона. Его Хрип даст '+d.power+' Блока и поглотит остаток.'
 })[kind],icon:({wolf:'packPower',frog:'rattle',phoenix:'reborn',bear:'thorns'})[kind]}
}
const refs={
 tillHit:['tillHit','hit'],discardHit:['discardHit','hit'],flaskWall:['flaskWall','block'],
 ...dragonRefs,...murlocRefs,
  ...Object.fromEntries(Object.entries(buildEffects).map(([k,v])=>[k,[k,...v.refs]])),
  // Добор, Запас, Удвоение и щитовой дрон у исходных карт идут отдельными операциями.
  silentStorm:['silentStorm','all','chain'],cloudBank:['cloudBank','storm','block'],
  paradoxWave:['paradoxWave','paradox','all'],gearTracks:['gearTracks','overheat','block'],
  callWolf:['wolf','pack','rattle','packPower'],callBear:['bear','pack','rattle','block','thorns'],callFrog:['frog','pack','rattle','leaps'],
  callBird:['phoenix','pack','rattle','reborn'],feign:['rattle','rattleEcho'],chorus:['rattle','rattleEcho'],toll:['rattle'],
  release:['pack','rattle','reborn'],leapGift:['leaps','rattle'],recall:['pack','gold'],mendPack:['pack'],
  swapFront:['pack'],allReborn:['reborn','pack'],devour:['rattle','energy','draw'],claw:['hit','rattle'],
  packBite:['hit','packPower','pack'],leapBite:['hit','leaps'],packLeader:['packLeader','rattle'],packHatch:['packHatch','reborn'],
  soulNet:['soulNet','rattle','block'],packFury:['packFury','packPower'],
  botCell:['botCell','fleet'],botGuard:['botGuard','fleet'],botGun:['botGun','fleet'],magnet:['magnet','fleet','shield'],sift:['sift','exhaust'],ashWard:['ashWard','exhaust'],wisp:['wisp','exhaust'],flux:['flux','exhaust'],flare:['flare','shield'],enrich:['enrich','gem'],prism:['prism','enrich','gem'],crystal:['crystal','enrich','gem'],carrier:['carrier','poison'],salvage:['salvage','energy'],
 bash:['hit','block'],weakAll:['weak'],gilded:['hit','gold'],combo:['hit','combo'],surge:['surge','all','energy'],
 poisonAll:['poison'],multiply:['poison'],pike:['hit','thorns'],sting:['hit','poison'],prime:['gold','gem'],
 prizeCut:['prizeCut','energy'],delayedDraw:['delayedDraw','draw'],polish:['polish','gold'],copy:['copy','exhaust'],rewind:['rewind','energy'],extra:['extra']
}
// Имена для поиска берём прямо из Словаря.
const normal=text=>text.toLowerCase().replaceAll('ё','е')
const irregular={
 'уголь':'уг(?:оль|л(?:я|ю|ем|е|и|ей|ям|ями|ях))',
 'подшерсток':'подшерст(?:ок|к(?:а|у|е|ом))',
 'уровень':'уров(?:ень|н(?:я|ю|ем|е|и|ей|ям|ями|ях))',
 'ливень':'лив(?:ень|н(?:я|ю|ем|е|и|ей|ям|ями|ях))',
 'костер':'кост(?:ер|р(?:а|у|е|ом|ы|ов|ам|ами|ах))',
 'огонь':'ог(?:онь|н(?:я|ю|е|ем))',
 'солнце':'солнц(?:е|а|у|ем|ам|ами|ах)?',
 'стая':'ста(?:я|и|ю|е|ей|ею|й|ям|ями|ях)',
 'осколки':'оскол(?:ок|к(?:а|у|е|ом|и|ов|ам|ами|ах))',
 'флаги':'флаг(?:и|ов|ам|ами|ах)',
 'крюки':'крюк(?:и|ов|ам|ами|ах)',
 'эхо':'эх(?:о|а|у|ом|е)',
 'око':'ок(?:о|а|у|ом|е)','на':'на','три':'тр(?:и|ех|ем|емя)','шесть':'шест(?:ь|и|ью)',
 'разбить':'разбить','эми':'эми','комбо':'комбо','украдено':'украдено'
}
const adjective=/(?:ый|ий|ой|ая|ые|ое|ее)$/
function inflect(word){
 if(irregular[word])return irregular[word]
 if(adjective.test(word))return word.slice(0,-2)+'(?:ый|ий|ой|ая|яя|ое|ее|ые|ие|ую|юю|ого|его|ому|ему|ым|им|ом|ем|ей|ою|ею|ых|их|ыми|ими)'
 if(word.endsWith('ие'))return word.slice(0,-1)+'(?:е|я|ю|ем|и|й|ям|ями|ях)'
 if(word.endsWith('ия'))return word.slice(0,-1)+'(?:я|и|ю|ей|ею|й|ям|ями|ях)'
 if(word.endsWith('а'))return word.slice(0,-1)+'(?:а|ы|и|у|е|ой|ою|ей|ам|ами|ах)?'
 if(word.endsWith('я'))return word.slice(0,-1)+'(?:я|и|ю|е|ей|ею|ям|ями|ях)'
 if(word.endsWith('о'))return word.slice(0,-1)+'(?:о|а|у|е|ом|ам|ами|ах)'
 if(word.endsWith('ь'))return word.slice(0,-1)+'(?:ь|и|ью|я|ю|ем|е|ей|ям|ями|ях)'
 // Включая множественные названия «Шипы», «Дублоны», «Аксессуары».
 return word.replace(/[ыи]$/,'')+'(?:а|у|е|ы|и|ом|ов|ам|ами|ах)?'
}
function namePattern(name){
 const words=normal(name).replace(' ★','').split(' ')
 // «Хором фонарей» меняет только первое слово, «Лунным обрядом» — оба.
 return words.map((w,i)=>!i||i===1&&adjective.test(words[0])?inflect(w):w).join('\\s+')
}

// Дополнительные названия в текстах предметов и описания действия без имени.
const droneSeries='(?:(?:\\s*,\\s*|\\s+(?:и|или)\\s+)(?:ударн|щитов|энергетическ)[а-я]+){0,2}\\s+дрон[а-я]*'
const aliases={
 botGun:'ударн[а-я]+'+droneSeries,
 botGuard:'щитов[а-я]+'+droneSeries,
 botCell:'энергетическ[а-я]+'+droneSeries,
 fleet:'(?:энерго|мега-)?дрон[а-я]*|орбит[а-я]*',
 overclock:inflect('разгон')+'|overclock',
 shield:'(?<=магнетизм(?: \\d+)? )со щитом',
 delayedGuard:'двойн[а-я]+\\s+маятник[а-я]*|отложенн[а-я]+\\s+блок[а-я]*|отложите\\s+\\d+\\s+блока',
 delayedDraw:'в начале следующего хода доберите',
 salvage:'лучш[а-я]+\\s+карт[а-я]*\\s+(?:из\\s+)?сброс[а-я]*',
 duplicate:'сработает\\s+дважды',
 rattleEcho:'повтор[а-я]*\\s+(?:всех\\s+)?хрип[а-я]*',
 rattle:inflect('хрип'),
 pack:inflect('дух')+'|'+inflect('стая'),
 wolf:inflect('волк'),bear:inflect('медведь'),frog:inflect('прыгун'),phoenix:inflect('феникс'),
 leaps:'прыж(?:ок|к[а-я]+)',
 doubloons:inflect('дублон'),
 kegs:'боч(?:ек|к[а-я]+)',
 detonate:'взорвите все бочки',
 sift:'сожгите проклятия и статусы',
 gem:inflect('самоцвет'),triplet:inflect('триплет'),
 nextFree:'платная карта, кроме атак, (?:в этот ход )?бесплатна',
 nextEnergy:'энерги[а-я]+ на следующий ход|(?<=в начале следующего хода [^.]*)получите \\d+ энергии',
 poison:'отрав[а-я]+',
 exhaust:'сгора[а-я]+|сожгите|сожженн[а-я]+|сжечь|сжига[а-я]+',
 curse:'проклят[а-я]+|долг[а-я]*\\s+трактиру|'+inflect('скам'),
 status:inflect('статус')+'|пуст[а-я]+\\s+ролл[а-я]*|ине(?:й|я|ю|ем|е)',
 gold:'станов[а-я]+\\s+золот[а-я]+|станет\\s+золот[а-я]+|улучш[а-я]+\\s+\\S+\\s+случайн[а-я]+|уже улучшены|один из них золотой|★',
 polish:'карты в руке становятся золотыми|улучшите всю руку до ★|первая карта руки без звезды',
 extra:'пропускают\\s+действи[а-я]+',
 clean:'сним(?:ет|ите)\\s+(?:слабость|уязвимость|кровотечение|яд|негативн[а-я]+)',
 heal:'восстан[а-я]+|исцел[а-я]+',
 draw:'возьмите|берите|доберите|добира[а-я]+|\\+\\d+\\s+карт[а-я]*|\\d+\\s+карт(?:у|ы)',
 discard:'сбросьте',
 all:'всем врагам \\d+ урона|урона всем врагам'
}
const termPatterns=Object.entries(terms).map(([id,t])=>{
 const names=t.name.split(' · ').map(namePattern)
 if(aliases[id])names.push(aliases[id])
 return [id,new RegExp('(?<![а-яa-z])(?:'+names.join('|')+')(?![а-яa-z])','gu')]
})
export function textTerms(text){
 if(!text)return []
 const line=normal(text),hits=[]
 for(const [key,rx] of termPatterns){
  for(const match of line.matchAll(rx)){
   const start=match.index,end=start+match[0].length
   // Отделяем имена эффектов от обычной речи и частей составных названий.
   if(key==='str'&&/^\s+стаи/.test(line.slice(end)))continue
   if(key==='echo'&&/^\s+хрип/.test(line.slice(end)))continue
   if(key==='storm'&&/(?:отложенн|безмолвн)[а-я]+\s+$/.test(line.slice(0,start)))continue
   if(key==='flagCarrier'&&/щит[а-я]*\s+$/.test(line.slice(0,start)))continue
   if(key==='vaultRam'&&/^\s+бочкой/.test(line.slice(end)))continue
   if(key==='assembly'&&line!==match[0]){
    const before=line.slice(0,start)
    if(/(?:ваш[а-я]*|текущ[а-я]*|направлени[а-я]*)\s+$/.test(before)||/^\s+(?:колод|геро|билд)/.test(line.slice(end)))continue
    if(text[start]==='с'&&!/(?:\d|получите|дает|даст|дает вам)\s+$/.test(before))continue
   }
   if(key==='nextEnergy'&&/^\s+(?:здоровья|хп|прочности|монет|золота)/.test(line.slice(end)))continue
   hits.push([start,key])
   break
  }
 }
 return hits.sort((a,b)=>a[0]-b[0]).map(v=>v[1])
}
export const mechanics={keeper:'triplet',chrono:'chain',alchemist:'alchemy',mech:'fleet',pack:'pack',pirate:'doubloons',dragon:'forms',murloc:'tide'}
export function cardTerms(c,hero){
 const v=cardInfo(c)
 const keys=new Set(v.ops.flatMap(([k])=>refs[k]||[k]))
 if(['power','curse','status'].includes(v.type))keys.add(v.type)
 if(v.id==='gem'){keys.add('gem');keys.add('enrich')}
 if(v.id==='frostbite'&&!c.gold)keys.add('weak')
 if(v.exhaust||c.temp||v.id==='tapUp')keys.add('exhaust')
 if(c.triplet||(hero==='keeper'&&!c.temp&&!['curse','status'].includes(v.type)))keys.add('triplet')
 if(retained(v.id))keys.add('mature')
 if(hero==='murloc'||v.hero==='murloc'){keys.add('tide');keys.add('handBuff')}
 if(hero==='dragon'||v.hero==='dragon')for(const key of ['forms','shift','battlecry','burn','breath'])keys.add(key)
 if(hero==='chrono')keys.add('chain')
 if(hero==='alchemist')keys.add('alchemy')
 if(hero==='pack')keys.add('pack')
 if(hero==='pirate')for(const key of ['doubloons','salvo','smuggling','kegs'])keys.add(key)
 if(hero==='mech')keys.add('fleet')
 if(c.gold||!c.temp)keys.add('gold')
 return [...keys]
}
// Явные свойства приёма остаются кликабельными даже у врага без
// активных статусов, например до первой успешной кражи.
export function intentTerms(plan,e,b){
 if(plan.type==='skip')return ['extra']
 if(plan.type==='poison')return ['poison','block']
 const keys=new Set()
 if(plan.type==='attack'){
  keys.add('hit')
  if(plan.hits===2)keys.add('pair')
 }
 if(plan.type==='block')keys.add('block')
 if(plan.type==='escape')keys.add('stolen')
 if(plan.status)keys.add(plan.status)
 if(plan.gift)keys.add(plan.gift)
 if(e.id==='prism'||e.facet==='prisms'){
  keys.add('shield')
  keys.add('nextEnergy')
 }
 for(const {effect} of plan.extras)keys.add(effect==='gold'?'stolen':effect)
 if(plan.card){
  keys.add('discard')
  for(const key of cardTerms({id:plan.card}))if(key!=='gold')keys.add(key)
 }
 if(plan.type==='attack'){
  keys.add('block')
  if(b.status.vuln)keys.add('vuln')
 }
 for(const [key,value] of Object.entries(e.status))if(value)keys.add(key)
 return [...keys].filter(key=>terms[key])
}
// В этих двух статусах хранится тип карты. Остальные значения — обычные счётчики.
export function statusValue(id,n){
 if(id==='mirror'||id==='pressDie')return n===1?'Атака':n===2?'Навык':''
 return n
}
// Яд может перевести Архонта во вторую фазу до его действия и перезапустить Часы.
export function enemyStatuses(e,plan){
 return plan.timer&&plan.timer!==e.status.timer?{...e.status,timer:plan.timer}:e.status
}
export function enemyStatusHint(id,n,battle){
 if(id==='timer'&&battle.enemies?.[0]?.facet==='clock'){
  if(n>1)return 'До залпа осталось действий Архонта — '+n+'. В ход залпа потратьте хотя бы 3 энергии.'
  return battle.spent>=3?'Вы ослабили залп.':'Потратьте 3 энергии за ход, чтобы ослабить залп. Уже потрачено '+(battle.spent||0)+'.'
 }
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
 function collect(name,subject,status=subject.status){
  const values=Object.entries(status).filter(([,n])=>n)
  if(subject.block)values.unshift(['block',subject.block])
  if(subject.skip)values.push(['extra',subject.skip])
  if(values.length)statuses.push({name,values})
 }
 collect('Вы',b)
 if(s.hero==='murloc')statuses.push({name:'Прибой',values:[['tide',b.tide],['wave',b.wave]]})
 if(s.hero==='dragon')statuses.push({name:b.form==='fire'?'Облик Пламени':'Облик Чешуи',values:[['breath',b.breathMeter],['shift',b.shifts%3],['battlecry',b.cries]]})
 if(s.hero==='pirate')statuses.push({name:'Золотой флот',values:[['doubloons',b.doubloons],['salvo',b.salvos],['kegs',b.kegs]]})
 if(b.drones?.length)statuses.push({name:'Орбита',values:b.drones.map(d=>[({energy:'botCell',shield:'botGuard',attack:'botGun'})[d.type],d.power])})
 if(b.pack)statuses.push({name:'Стая духов',values:[['pack',b.pack.length],['rattle',b.rattles],...new Set(b.pack.map(d=>d.kind)),['reborn',b.pack.filter(d=>d.reborn).length]]})
 const foes=[]
 for(const e of b.enemies)if(e.hp>0){
  const name=ENEMIES[e.id].name,plan=planFor(s,e)
  collect(name,e,enemyStatuses(e,plan))
  foes.push({name,plan})
 }
 const hand=[...new Set(b.hand.flatMap(c=>cardTerms(c)).filter(k=>k!=='gold'||b.hand.some(c=>c.gold||c.id==='goldleaf'||c.id==='crown'||c.id==='distill')))]
 return {statuses,foes,hand,mechanic:mechanics[s.hero]}
}
