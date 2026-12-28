import {TECH_LIMIT,gainEnergy} from './combat-limits.mjs'

export const murlocBuilds={handbuff:'Откорм руки',shoal:'Косяк и Набег',venomReef:'Ядовитый риф',catch:'Рыбалка и Находки',totem:'Тотем Прибоя'}
const A='attack', S='skill', P='power', C='common', R='rare', E='epic', L='legendary'
export const murlocBranches={
 handbuff:[
  ['baitTin','Банка наживки',S,C,1,'block:13:18 feed:4:6','На крышке Шмыг вырезал карту отмелей. По ней артель нашла дорогу в тумане.'],
  ['shrimpSkewer','Шашлык из креветок',A,C,1,'hit:12:17 feed:3:4','На третьем зубце Вождь оставляет самую крупную. Для Леди.'],
  ['saltSlice','Ломтик солонины',S,C,0,'block:4:7 feed:3:4','Сначала Шмыг резал поперёк волокон. Потом повар отобрал у него кошелёк.'],
  ['codOil','Рыбий жир',S,C,1,'block:8:12 feedAll:3:4','Этим жиром Вождь смазывает швы на плаще. Такая ткань не дубеет даже во льдах.'],
  ['splitPearl','Две половинки',S,R,1,'block:12:18 shareMeal:3:5','Братьям досталось по полжемчужины. Обе половины светят по ночам.'],
  ['soupLadle','Полный половник',S,R,1,'block:10:14 draw:2 feed:3:5','Повар отмеряет им порции. Матросы — глубину в трюме.'],
  ['kitchenKnife','Нож кока',A,R,1,'doubleFin:12:17','Кок узнаёт свой нож по тому, как от него шарахается лук.'],
  ['plankton','Планктон',P,R,1,'planktonFeed:2:3','Море зацвело. У мальков сегодня шведский стол.'],
  ['roeBarrel','Бочка икры',S,E,2,'block:19:26 feedAll:5:7','Когда бочку открыли, три икринки успели дать дёру.'],
  ['bigFork','Вилка великана',A,E,2,'doubleFin:24:33 feed:5:7','Из столового прибора портового великана вышел отличный трезубец.'],
  ['secondBowl','Вторая порция',S,E,0,'block:4:6 shareMeal:4:6 draw:1','На пиру Вождь всегда берёт две миски. Одну несёт часовому у ворот.','x'],
  ['feedingTime','Час кормления',A,E,2,'all:13:18 feedAll:2:4','Услышав звон миски, даже щуки выстроились в очередь.'],
  ['banquetTide','Пир на отмели',S,L,2,'block:18:25 draw:3 feedAll:6:8','Стол накрыли на песке. На десерт подали прилив.','x'],
  ['whaleTail','Хвост кита',A,L,3,'whaleSweep:30:42','Одним взмахом он накрыл волной весь причал. Вторым вернул шляпы.']
 ],
 shoal:[
  ['scoutRush','Набег разведчика',A,C,1,'shoalHit:9:14 draw:1','Шмыг всегда возвращается первым. Иногда раньше, чем артель заметит его уход.'],
  ['quickFin','Быстрый плавник',A,C,0,'hit:7:10 tideStep:1','Удрать от акулы просто. Главное, не плыть первым к обеду.'],
  ['silverFry','Стайка мальков',S,C,1,'schoolGuard:11:16 draw:1:2','Издали мальки похожи на огромную рыбу. Вблизи у неё пятьсот глаз.'],
  ['dartShoal','Серебряная стрела',A,C,1,'combo:16:23','У этой стрелы два плавника и очень скверный характер.'],
  ['netMarch','Закидной невод',S,R,1,'block:14:20 tideStep:2','Два ряда тянули сеть, третий выпутывал первые два.'],
  ['gullCry','Крик чайки',S,R,0,'block:6:9 draw:2:3 tideStep:1','Услышав сигнал, артель дружно спрятала бутерброды.','x'],
  ['surgeRide','Верхом на гребне',A,R,1,'tideHit:15:21 tideStep:1','На гребне волны Вождь первым увидел обломки лодки. Через миг за ним нырнул весь косяк.'],
  ['eelTwins','Угри-близнецы',A,R,1,'pair:6:8 draw:1','Один отвлекает, другой крадёт наживку. Кто из них кто, не знает даже мама.'],
  ['bubbleRace','Гонки в пузырях',S,E,1,'schoolGuard:10:15 energy:1 draw:2','Шмыг пришёл к финишу пешком. На последнем повороте лопнул транспорт.','x'],
  ['rallyReef','Сбор на рифе',S,E,2,'block:24:33 tideStep:3 draw:2:3','На перекличке ответили даже те, кто неделю числился в ухе.'],
  ['finDrum','Барабан плавников',P,E,1,'finBeat:9:13','Под этот ритм легко грести. Сложнее перестать.'],
  ['zigzag','Сквозь строй',A,E,2,'shoalAll:19:27 draw:2','На рисунке манёвр занял всю доску и левый рукав адмирала.'],
  ['stormShoal','Девятый косяк',A,L,2,'tideAll:21:29 tideStep:3','Восемь косяков отвлекали стражу. Девятый забрал ключи.'],
  ['raceKing','Чемпион протоки',A,L,3,'combo:39:53 energy:2','На спор обогнал течение. Теперь оно требует реванша.']
 ],
 venomReef:[
  ['urchinThorn','Игла ежа',A,C,1,'hit:10:15 poison:6:9','По просьбе ежа уколы теперь делают по записи.'],
  ['seaNettle','Морская крапива',S,C,1,'block:12:17 poisonAll:5:7','У берега висит табличка «Руками не трогать». Для осьминогов — восемь.'],
  ['acidFin','Едкий плавник',A,C,1,'hit:14:20 adaptVenom:6:9','После первой тренировки на манекене остался один гвоздь.'],
  ['inkVeil','Чернильная завеса',S,C,1,'block:12:16 weakAll:1:2','Каракатица прикрыла отход. Заодно подписала счёт.'],
  ['lionFish','Крылатка',A,R,1,'hit:12:17 vuln:2:3','Пёстрые полосы предупреждают хищника. Зубы убеждают.'],
  ['coralFang','Коралловый клык',A,R,1,'reefPierce:8:12 hit:16:22','Первый клык Вождь отдал Шмыгу. Разведчик перерезал им сеть, в которой бился весь дозор.'],
  ['stoneFish','Бородавчатка',S,R,1,'block:13:18 adaptVenom:7:10','Эту рыбу два года принимали за ступеньку. Потом ступенька обиделась.'],
  ['mantaSkin','Шкура ската',S,R,2,'block:18:24 adaptShield:1','Скат добровольно отдал старый плащ. Всё равно коротковат в крыльях.'],
  ['jellyBloom','Цветение медуз',A,E,2,'all:15:21 poisonAll:8:12','Залив светился до рассвета. Купальщики — ещё три дня.'],
  ['reefDance','Пляска актиний',P,E,1,'adaptation:5:8','На урок пришли шесть пар. К концу танца щупальца распутывал весь порт.'],
  ['shedSpikes','Смена игл',S,E,0,'block:4:7 feedAll:2:3 poisonAll:4:6','Старые иглы пошли на шитьё. Новыми ёж пришил к полу сапог.','x'],
  ['razorClam','Бритвенная ракушка',A,E,2,'reefPierce:10:16 pair:10:14','Брадобрей на причале за один щелчок берёт полцены.'],
  ['abyssCrown','Венец глубин',S,L,2,'block:19:26 shield:1 poisonAll:14:20','Когда три артели принесли клятву Прибою, кузнец спаял их венцы в один.','x'],
  ['cobraEel','Мурена-царица',A,L,3,'sting:28:40 adaptVenom:12:18','Её подданные кланяются издалека. Так велит этикет и длина её шеи.']
 ],
 catch:[
  ['reedRod','Удочка из камыша',S,C,1,'block:4:6 fishing:1:2','С таким удилищем Шмыг поймал первую рыбу и последнюю шляпу боцмана.'],
  ['fishTrap','Верша',S,C,1,'catchGuard:8:11 feed:2','Из верши есть два выхода. На обоих дежурит кот.'],
  ['floatHook','Пляшущий поплавок',A,C,1,'hit:4:6 fishing:1','Поплавок пустился в пляс. На том конце лески играл оркестр.'],
  ['flounder','Камбала в засаде',A,C,1,'catchHit:10:15','Спряталась под ковриком. Теперь знает все новости портовой конторы.'],
  ['sunkenChest','Сундук за бортом',S,R,1,'block:3:5 fishing:3:5','Замок давно проржавел. Внутри сухо, и даже свеча горит.'],
  ['castNet','Бросок сети',A,R,2,'all:12:17 fishing:2','Сеть вернулась с уловом и письменной жалобой русалок.'],
  ['scaleCopy','Зеркальная чешуя',S,R,1,'block:8:12 fishCopy:2:4','Шмыг подмигнул отражению. Оба глаза закрылись с одной стороны.'],
  ['fishingSpear','Острога',A,R,1,'catchHit:11:16 feed:3','Из трёх зубцов левый ловит рыбу, правый — сапоги. Средний ещё учится.'],
  ['hookChain','Цепь крючков',A,E,2,'pair:9:12 fishing:3:5','За первой находкой потянулся целый сервиз. Последним всплыл официант.'],
  ['doubleCatch','Двойной улов',S,E,2,'catchGuard:15:21 fishCopy:4:7','На взвешивании обе рыбы уверяли, что клюнули первыми.'],
  ['pearlDiver','Ныряльщик за жемчугом',S,E,0,'block:2:4 fishing:2:4','Под водой он задерживает дыхание на целую балладу. С припевами.','x'],
  ['marketBell','Колокол рыбного ряда',P,E,1,'fishMarket:5:8','С первым звоном рыбаки открывают лавки, со вторым закрывают носы.'],
  ['greatTrawl','Большой трал',A,L,3,'catchAll:23:32 fishing:5:8','Вместе с якорем подняли мостовую и три фонаря затонувшего города.'],
  ['oldAngler','Старик удильщик',S,L,2,'block:16:23 fishCopy:5:8 fishing:4:6','Он рыбачит без наживки. Рыба сама подплывает послушать байки.','ux']
 ],
 totem:[
  ['driftTotem','Идол из коряги',S,C,1,'block:6:9 wave:4:6','Вождь вырезал идола из обломка мачты. В шторм тот поворачивается лицом к беде.'],
  ['reefWall','Коралловая стена',S,C,1,'reefGuard:6:9','Стена растёт сама. Главное, вовремя подстригать бойницы.'],
  ['crabClaw','Клешня стража',A,C,1,'hit:11:15 wave:4:6','Краб отпустит нарушителя, когда тот предъявит пропуск. Обе руки заняты.'],
  ['kelpKnot','Узел ламинарии',S,C,0,'block:2:4 moor:1:2','Узел развяжут утром. Если к тому времени его не съедят.'],
  ['brineWard','Солёный оберег',S,R,1,'block:7:10 moor:2:4','Пока оберег сухой, шторм нам не страшен. Осталось найти сухой карман.'],
  ['backwash','Обратное течение',A,R,1,'tideHit:9:12 wave:5:7','За бортом исчезло весло. Через минуту оно постучало в корму.'],
  ['shellTower','Башня раковин',S,R,2,'reefGuard:14:21 wave:8:12','С башни видно семь бухт. Сюда Вождь приходит в ледоход встречать первые лодки.'],
  ['seaCave','Подводный грот',S,R,1,'block:7:10 hold:1 feed:2:3','Внутри остался пузырь воздуха с прошлой зимы. Пахнет мандаринами.'],
  ['breakwater','Каменная гряда',S,E,2,'reefGuard:8:11 adaptShield:1','Первый камень положил Вождь. Остальные принесло волной.'],
  ['foamIdol','Пенный истукан',P,E,1,'surfWatch:5:8','На рассвете море смывает часового. К закату он снова стоит на посту.'],
  ['turtleBell','Звон черепахи',A,E,2,'all:15:21 moor:4:6','Черепаха опоздала на бой, зато звон её панциря подоспел вовремя.'],
  ['tidalPond','Заводь под луной',S,E,1,'block:8:12 wave:5:8 tideStep:1','В этой заводи ловили отражение луны. Однажды попалась настоящая звезда.'],
  ['deepPillar','Столп глубин',S,L,3,'reefGuard:30:42 shield:1 wave:20:30','На столпе видны зарубки минувших потопов. Верхнюю сделал дятел.'],
  ['tsunami','Певец цунами',A,L,2,'tideAll:16:23 wave:14:20','Леди попросила спеть потише. За последним столиком уже поднимали паруса.']
 ]
}

export const murlocGear={
 starter:[['conch','Ракушка Вождя','В первой руке две левые боевые карты получают Усиление +2. Первый Прилив за ход даёт 4 Блока. В начале хода все Атаки и Навыки в руке получают +5 во II акте, +8 в III и +9 в IV. В Бесконечном Шпиле с V акта бонус растёт на 3 за акт.','Внутри до сих пор гудит первый сбор артели.','handbuff']],
 normal:[
  ['baitBox','Ящик прикорма','Прилив даёт ещё +2 к Усилению карты.','Сверху корм для рыб. На самом дне печенье для Шмыга.','handbuff'],
  ['schoolWhistle','Свисток дозорного','При первом Приливе за ход возьмите карту.','Один свист созывает косяк. Два коротких зовут на помощь.','shoal'],
  ['toxicComb','Гребень крылатки','Первая карта с Усилением за ход даёт всем врагам 3 Яда.','Носить на шлеме. Волосы расчёсывать только в перчатках.','venomReef'],
  ['brassHook','Латунный крючок','Первая временная карта за ход даёт 1 энергию.','Крючок блестит так ярко, что на него клюнул ювелир.','catch'],
  ['tideStone','Камень прибоя','Первый Прилив за ход заряжает Волну на 6.','Шесть раз отскочил от воды и вернулся прямо в ладонь.','totem']
 ],
 small:[
  ['shrimpPin','Брошь-креветка','В начале боя все боевые карты в руке получают Усиление +2.','Повар до сих пор ищет пропавшую деталь бутерброда.','handbuff'],
  ['gillBand','Повязка пловца','Начните бой с 2 делениями Прилива и 5 Блока.','Каждый узел на ней отмечает спасённого за бортом кота.','shoal'],
  ['glassFloat','Стеклянный поплавок','Каждая временная карта даёт 7 Блока.','Внутри плавает крохотная лодка с настоящим парусом.','catch']
 ],
 large:[
  ['reefMask','Маска рифа','Начните бой с Адаптацией 4. Карты с Усилением дают всем врагам 4 Яда.','Во тьме под рифом разведчик видит сквозь неё даже след проплывшей рыбы.','venomReef'],
  ['coralIdol','Идол хранителя','В начале каждого хода получите 6 Блока и зарядите Волну на 8.','Враг ступил на берег без единого звука. Идол поднял волну по одной его тени.','totem']
 ]
}
export const murlocBrews=[
 ['tideSoup','Уха Прибоя','Все боевые карты в руке получают Усиление +3 до конца боя. Возьмите карту.','common','murloc'],
 ['pearlRoe','Икра Адаптации','Получите Божественный щит и Адаптацию 2 до конца боя.','rare','murloc'],
 ['foamDraft','Морская пена','Получите 14 Блока и зарядите Волну на 12.','rare','murloc'],
 ['reefSpore','Яд Коралла','Наложите на всех врагов 10 Яда и 2 Уязвимости.','epic','murloc']
]
export const murlocTerms=[
 ['tide','Прилив','Каждая третья карта за бой усиливает на 2 первую Атаку или Навык слева. Статусы, проклятия и повторы не дают делений.','Сыграйте две карты сейчас и одну в следующем ходу. Прилив сработает после третьей.','cards'],
 ['handBuff','Усиление','Каждое очко добавляет 1 урон каждому удару Атаки или 1 Блок Навыку. Бонус остаётся на карте до конца боя.','Удар трезубцем с отметкой +3 нанесёт 9 урона даже после сброса и нового добора.','up'],
 ['shoal','Косяк','Для размера Косяка считайте все остальные карты в руке в момент розыгрыша.','Если осталось 4 карты, Набег разведчика получит ещё 8 урона.','cards'],
 ['adaptation','Адаптация','Каждая карта с Усилением накладывает на всех врагов Яд по числу зарядов Адаптации.','С Адаптацией 3 две усиленные карты дадут каждому врагу 6 Яда.','poison'],
 ['fishing','Рыбалка','Выберите одну из трёх временных карт. К бонусу Рыбалки прибавьте половину лучшего Усиления в руке с округлением вниз. В этот ход находка бесплатна. Если рука полна, находка уходит в сброс.','При Усилении +5 и Рыбалке 1 находка получит +3. После розыгрыша она сгорит.','cards'],
 ['wave','Волна','Следующий удар по вам расходует весь заряд. Волна наносит столько же урона всем врагам, даже если вас защитил щит.','Сложите две Волны по 6. Первый замах врага вызовет ответ на 12.','target'],
 ['moor','Швартовка','Самая усиленная боевая карта получает ещё одно Усиление и остаётся в руке на следующий ход. При равенстве выбирайте левую.','Швартовка 2 оставит карту с +4 в руке с бонусом +6.','cards'],
 ['planktonFeed','Планктон','В начале хода первая боевая карта слева получает Усиление по числу зарядов.','Планктон 2 усилит первый Навык на 2 Блока.','up'],
 ['finBeat','Барабан плавников','Каждый Прилив наносит всем врагам урон по числу зарядов.','При 5 зарядах два Прилива нанесут каждому врагу 10 урона.','sword'],
 ['fishMarket','Колокол рыбного ряда','Каждая сыгранная временная карта наносит всем врагам урон по числу зарядов.','При 5 зарядах три находки нанесут каждому врагу 15 урона.','target'],
 ['surfWatch','Пенный истукан','Каждый Прилив заряжает Волну по числу зарядов истукана.','При 5 зарядах два Прилива подготовят Волну на 10.','block']
]
export const murlocRefs={
 feed:['handBuff'],feedAll:['handBuff'],shareMeal:['handBuff'],tideStep:['tide'],
 doubleFin:['hit','handBuff'],whaleSweep:['all','handBuff'],shoalHit:['hit','shoal'],shoalAll:['all','shoal'],schoolGuard:['block','shoal'],
 tideHit:['hit','tide'],tideAll:['all','tide'],reefGuard:['block','handBuff'],adaptVenom:['poison','handBuff'],adaptShield:['shield','handBuff'],
 reefPierce:['block','handBuff'],fishing:['fishing','exhaust'],fishCopy:['handBuff','exhaust'],catchHit:['hit','fishing'],catchAll:['all','fishing'],catchGuard:['block','fishing']
}
export const murlocArea=['whaleSweep','shoalAll','tideAll','catchAll']
export const murlocStrikes=['doubleFin','shoalHit','tideHit','catchHit',...murlocArea]
export const murlocDefenses=['schoolGuard','catchGuard','reefGuard']
export const buffOf=c=>c?.handBuff||0
export function murlocBonus(b,c,k){
 switch(k){
  case 'doubleFin':case 'whaleSweep':return buffOf(c)
  case 'shoalHit':case 'shoalAll':case 'schoolGuard':return 2*(b.hand.length-Number(b.hand.includes(c)))
  case 'tideHit':case 'tideAll':return 3*b.tides
  case 'catchHit':case 'catchAll':case 'catchGuard':return 4*b.catches
  case 'reefGuard':return Math.floor(b.hand.reduce((v,d)=>v+(d===c?0:buffOf(d)),0)/2)
  case 'adaptVenom':return buffOf(c)
  default:return 0
 }
}
export function murlocRules({CARDS,fx,add,block,draw,trigger,aoe,alive,poison,debuff,give}){
 const eligible=c=>[A,S].includes(CARDS[c.id].type)
 const best=(hand,except)=>hand.reduce((v,d)=>d!==except&&eligible(d)&&(!v||buffOf(d)>buffOf(v))?d:v,null)
 function feed(c,n){
  if(!c||!n)return
  const increase=Math.min(n,TECH_LIMIT-buffOf(c))
  if(increase){
   c.handBuff=buffOf(c)+increase
   fx('tide','hero',increase,c.id).uid=c.uid
  }
 }
 function feedAll(b,n){
  for(const c of b.hand)if(eligible(c))feed(c,n)
 }
 function wave(b,n){b.wave=Math.min(TECH_LIMIT,(b.wave||0)+n)}
 function init(s){
  const b=s.battle
  Object.assign(b,{tide:0,tides:0,catches:0,wave:0})
  if(trigger(s,'gillBand')){b.tide=2;block(s,5)}
  if(trigger(s,'reefMask'))add(b.status,'adaptation',4)
 }
 function open(s){
  const b=s.battle
  if(b.turn===1){
   if(trigger(s,'conch'))for(const c of b.hand.filter(eligible).slice(0,2))feed(c,2)
   if(trigger(s,'shrimpPin'))feedAll(b,2)
  }
  if(s.act>1&&trigger(s,'conch'))feedAll(b,s.mode==='endless'&&s.act>4?9+3*(s.act-4):[0,5,8,9][s.act-1])
  if(trigger(s,'coralIdol')){block(s,6);wave(b,8)}
  if(b.status.planktonFeed)feed(b.hand.find(eligible),b.status.planktonFeed)
 }
 function charge(s,n){
  const b=s.battle,p=b.status
  b.tide=(b.tide||0)+n
  if(b.tide<3)return
  b.tide-=3
  b.tides=(b.tides||0)+1
  fx('tide','hero',2)
  feed(b.hand.find(eligible),trigger(s,'baitBox')?4:2)
  if(p.finBeat)aoe(s,p.finBeat)
  if(p.surfWatch)wave(b,p.surfWatch)
  if(b.tideTurn!==b.turn){
   b.tideTurn=b.turn
   if(trigger(s,'conch'))block(s,4)
   if(trigger(s,'schoolWhistle'))draw(s,1)
   if(trigger(s,'tideStone'))wave(b,6)
  }
 }
 function afterCard(s,c){
  const b=s.battle,p=b.status
  if(buffOf(c)){
   let venom=p.adaptation||0
   if(b.combTurn!==b.turn&&trigger(s,'toxicComb')){b.combTurn=b.turn;venom+=3}
   if(venom)for(const e of alive(s))poison(s,e,venom)
  }
  if(c.temp){
   b.catches++
   if(p.fishMarket)aoe(s,p.fishMarket)
   if(trigger(s,'glassFloat'))block(s,7)
   if(b.hookTurn!==b.turn&&trigger(s,'brassHook')){b.hookTurn=b.turn;gainEnergy(b)}
  }
  charge(s,1)
 }
 function copyBonus(b,c,n){
  const top=!c.temp&&best(b.hand,c)
  return top?Math.min(TECH_LIMIT,buffOf(top)+n):0
 }
 function preview(s,c,steps,passes,line,extra){
  const b=s.battle,p=b.status,has=id=>s.relics.includes(id)
  const stepsAdded=steps.find(([k])=>k==='tideStep')?.[1]||0
  const tides=Math.floor((b.tide+1+stepsAdded*passes)/3)
  const first=tides>0&&b.tideTurn!==b.turn
  if(tides){
   line('Прилив'+(tides>1?' ×'+tides:''))
   if(first&&has('conch'))extra(4,'+',' Блока')
   if(first&&has('schoolWhistle'))line('Свисток даёт карту')
   if(first&&has('tideStone'))extra(6,'Волна +')
   if(p.finBeat)extra(p.finBeat*tides,'Всем ',' урона от Прилива')
   if(p.surfWatch)extra(p.surfWatch*tides,'Истукан заряжает Волну на ')
  }
  if(buffOf(c)){
   extra(p.adaptation,'Адаптация даёт всем ',' Яда')
   if(b.combTurn!==b.turn&&has('toxicComb'))extra(3,'Гребень даёт всем ',' Яда')
  }
  if(c.temp){
   extra(p.fishMarket,'Колокол наносит всем ',' урона')
   if(has('glassFloat'))extra(7,'Поплавок даёт ',' Блока')
   if(b.hookTurn!==b.turn&&has('brassHook'))extra(1,'Крючок даёт +',' энергии')
  }
  return first&&has('conch')
 }
 function keep(b){
  const hand=[]
  for(const c of b.hand){
   if(c.moored){hand.push(c);delete c.moored}
   else b.discard.push(c)
  }
  b.hand=hand
 }
 function find(b,source,n,card){
  const handBuff=Math.min(TECH_LIMIT,n+Math.floor(buffOf(best(b.hand,source))/2))
  return {id:card.id,temp:true,freeTurn:b.turn,handBuff}
 }
 function apply(s,k,n,t,choice,c){
  const b=s.battle
  switch(k){
   case 'feed':feed(b.hand.find(eligible),n);break
   case 'feedAll':feedAll(b,n);break
   case 'shareMeal':{
    const top=best(b.hand)
    feed(b.hand.find(d=>d!==top&&eligible(d)),buffOf(top)+n)
    break
   }
   case 'tideStep':charge(s,n);break
   case 'adaptVenom':poison(s,t,n);break
   case 'adaptShield':if(buffOf(c)){add(b.status,'shield',n);fx('divine','hero',n)}break
   case 'reefPierce':if(buffOf(c)&&t?.block){
    const removed=Math.min(t.block,n)
    t.block-=removed;fx('block',b.enemies.indexOf(t),-removed).block=t.block
   }break
   case 'fishing':
    b.fishing=(b.fishing||0)+1
    if(choice)give(s,{...choice})
    break
   case 'fishCopy':{
    if(c.temp)break
    const top=best(b.hand)
    if(top)give(s,{id:top.id,gold:top.gold,temp:true,handBuff:Math.min(TECH_LIMIT,buffOf(top)+n)})
    break
   }
   case 'moor':{
    const top=best(b.hand)
    if(top){feed(top,n);top.moored=true}
    break
   }
   case 'wave':wave(b,n);break
   default:return false
  }
  return true
 }
 function drink(s,id){
  const b=s.battle
  switch(id){
   case 'tideSoup':feedAll(b,3);draw(s,1);break
   case 'pearlRoe':add(b.status,'shield',1);fx('divine','hero',1);add(b.status,'adaptation',2);break
   case 'foamDraft':block(s,14);wave(b,12);break
   case 'reefSpore':for(const e of alive(s)){poison(s,e,10);debuff(e.status,'vuln',2)}break
  }
 }
 return {init,open,afterCard,keep,find,apply,drink,copyBonus,preview}
}

export function murlocText(k,n){
 switch(k){
  case 'feed':return 'Усиление первой боевой карты слева +'+n
  case 'feedAll':return 'Усиление всех боевых карт в руке +'+n
  case 'shareMeal':return 'Переносит копию лучшего Усиления на первую другую боевую карту слева и добавляет '+n
  case 'doubleFin':case 'whaleSweep':return (k==='whaleSweep'?'Всем ':'')+n+' урона. Усиление этой карты считается дважды'
  case 'shoalHit':case 'shoalAll':case 'schoolGuard':return (k==='shoalAll'?'Всем ':'')+n+(k==='schoolGuard'?' Блока':' урона')+' и ещё по 2 за каждую другую карту в руке'
  case 'tideHit':case 'tideAll':return (k==='tideAll'?'Всем ':'')+n+' урона и ещё по 3 за каждый Прилив в бою'
  case 'tideStep':return 'Прилив +'+n+' сверх обычного деления'
  case 'adaptVenom':return 'Цели '+n+' Яда плюс Усиление карты'
  case 'adaptShield':return 'С Усилением даёт Божественный щит'
  case 'reefPierce':return 'С Усилением убирает до '+n+' Блока цели'
  case 'fishing':return 'Рыбалка +'+n+'. Выберите 1 из 3 обычных временных карт за 0 на этот ход. Она получит ещё половину лучшего Усиления в руке'
  case 'fishCopy':return 'Временная копия самой усиленной боевой карты в руке с прибавкой +'+n+'. Копия стоит как исходная карта без скидок. Временная карта не создаёт копий'
  case 'catchHit':case 'catchAll':case 'catchGuard':return (k==='catchAll'?'Всем ':'')+n+(k==='catchGuard'?' Блока':' урона')+' и ещё по 4 за каждую сыгранную в бою временную карту'
  case 'reefGuard':return n+' Блока плюс половина суммы Усилений на других картах в руке'
  case 'moor':return 'Швартовка +'+n+'. Самая усиленная боевая карта останется на следующий ход'
  case 'wave':return 'Волна +'+n+'. После следующего удара врага бьёт всех'
  case 'planktonFeed':return 'В начале хода первая боевая карта в руке получает Усиление +'+n
  case 'finBeat':return 'Каждый Прилив наносит всем '+n+' урона'
  case 'adaptation':return 'Каждая сыгранная карта с Усилением даёт всем врагам '+n+' Яда'
  case 'fishMarket':return 'Каждая сыгранная временная карта наносит всем '+n+' урона'
  case 'surfWatch':return 'При каждом Приливе Волна +'+n
 }
}
export function murlocBrief(c,def,steps,values,copy){
 const parts=[]
 const add=text=>parts.push({text,change:0})
 for(const [i,[k,n]] of steps.entries()){
  if(i)add('. ')
  if(values[i]){
   const amount=values[i][0]
   add(murlocArea.includes(k)||k==='all'?'Всем ':murlocDefenses.includes(k)||k==='block'?'Блок ':'Удар ')
   parts.push({text:String(amount),change:Math.sign(amount-def.ops[i][c.gold?2:1])})
   if(k==='pair')add('×2')
  }else add(({
   feed:'Слева +'+n,feedAll:'Руке +'+n,shareMeal:'Копия бонуса +'+n,tideStep:'Прилив +'+n,
   draw:'Добор '+n,energy:'+'+n+'⚡',weakAll:'Всем Слабость '+n,vuln:'Уязвимость '+n,
   poison:'Яд '+n,adaptVenom:'Яд '+n,poisonAll:'Всем Яд '+n,shield:'Щит',adaptShield:c.handBuff?'Щит':'Щит при усилении',
   reefPierce:'Снять до '+n+' Блока'+(c.handBuff?'':' при усилении'),wave:'Волна +'+n,hold:'Сохранить Блок',
   fishing:'Рыбалка +'+n,fishCopy:copy?'Копия с +'+copy:'Без копии',moor:'Швартовка +'+n,
   planktonFeed:'Слева +'+n+' каждый ход',finBeat:'Прилив бьёт всех на '+n,adaptation:'За усиленную карту всем Яд '+n,
   fishMarket:'За временную карту всем '+n,surfWatch:'Прилив даёт Волну +'+n
  })[k])
 }
 return parts
}
