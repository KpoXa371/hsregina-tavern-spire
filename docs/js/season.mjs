import {POISON_LIMIT} from './combat-limits.mjs'
import {CARDS} from './content.mjs'

// Один подарок и одно испытание на весь московский день. Выбор из отдельных
// потоков исключает пары из двух штрафов и не расходует случайность комнаты.
const gifts=[
 ['engrave','Золотой час','Все стартовые карты, кроме базовых атак и защиты, уже улучшены.','star'],
 ['fullHouse','Первый ряд','В начале боя получите Эхо и Божественный щит.','shield'],
 ['orchard','Сад самоцветов','В колоде два Кровавых самоцвета, один из них золотой.','relic'],
 ['mercury','Ртутные часы','В первый ход каждого боя получите 2 дополнительной энергии.','clock'],
 ['spring','Бесконечный чат','На каждом ходу добирайте на одну карту больше.','cards'],
 ['cauldron','Открытый бар','Начните с полным поясом. Шанс зелья за победу удвоен.','potion'],
 ['patron','Щедрый подписчик','На старте ещё 120 монет, в каждой лавке скидка 20%.','gold'],
 ['castle','Каменные стены','В начале каждого вашего хода получайте 5 блока.','block'],
 ['orchid','Заражённые кубики','Каждый враг начинает бой с 5 Яда.','poison'],
 ['antique','Редкий розлив','Первая карта каждой боевой награды становится золотой.','trophy'],
 ['goldenWindow','Золотая витрина','Первая купленная карта в каждой Лавке сразу становится золотой ★.','star'],
 ['freeRoll','За счёт Боба','Первый ролл витрины в каждой Лавке бесплатный. Второй стоит 35 монет.','reroll'],
 ['pocketCharm','Подарок со входа','Начните с дополнительным малым аксессуаром своего героя. Выбор на 7-м этаже остаётся.','relic'],
 ['encore','Чат просит на бис','В начале каждого третьего хода получите Удвоение для следующей карты.','cards'],
 ['thicket','Колючий букет','Начинайте каждый бой с Шипами 2 и Регенерацией 1.','thorns'],
 ['wildTicket','Джокер в рукаве','В первый ход боя получите случайную редкую карту своего класса. До конца хода она стоит 0 энергии. После розыгрыша сгорает.','energy']
]
const trials=[
 ['debts','Записать на счёт','В колоде два проклятия «Долг трактиру».','skull'],
 ['omen','Дурное знамение','Начинайте каждый бой со Слабостью на один ход.','weak'],
 ['camp','Сквозняк','Обычный отдых исцеляет на 10% максимума здоровья меньше.','fire'],
 ['clocks','Гонка со временем','Начиная со второго акта враги получают Ритуал 1.','clock'],
 ['bastion','Стальные двери','Враги начинают бой с 8 блока.','block'],
 ['toll','Касса забирает','Лавка берёт ещё 15 монет за товар или удаление карты.','gold'],
 ['snow','Иней на скатерти','В вашей колоде две карты Инея.','ice'],
 ['drought','Без страховки','Максимум и стартовое здоровье снижены на 8.','hp'],
 ['decree','По указу Короны','В начале боя элита и боссы получают Божественный щит.','crown'],
 ['live','Прямой эфир','В начале боя у вас 1 Уязвимость.','vuln'],
 ['turnTax','Мана по подписке','Каждый третий ход начинайте с одной единицей энергии меньше.','energy'],
 ['deadRoll','Пустая витрина','В начале каждого чётного хода в руку попадает карта «Пустой ролл».','cards'],
 ['openTab','Мелкий шрифт','На старте получите 20 монет и проклятие «Скам» в колоду.','skull'],
 ['wounds','Вход по крови','В начале боя с элитой или боссом у вас Кровотечение 2.','hp'],
 ['smokeScreen','За кулисами','Со второго акта каждый враг начинает бой с Заслоном 1.','evade'],
 ['shortHand','Стол на четверых','В начале чётного хода добирайте на одну карту меньше.','deck']
]
export const rules=Object.fromEntries([...gifts,...trials].map(([id,name,desc,icon])=>[id,{id,name,desc,icon}]))
export function rulesFor(seed){
 let x=0x9e3779b9,y=0x6a09e667
 for(const c of seed){x=Math.imul(x^c.charCodeAt(0),0x01000193);y=Math.imul(y+c.charCodeAt(0),0x85ebca6b)^(y>>>13)}
 return [gifts[(x>>>0)%gifts.length][0],trials[(y>>>0)%trials.length][0]]
}
export const rule=(s,id)=>!!s.rules?.includes(id)
export function applyPacts(s){
 s.rules=rulesFor(s.seed)
 for(const id of s.rules)switch(id){
  case 'engrave':for(const c of s.deck)if(CARDS[c.id]?.basic!==true)c.gold=true;break
  case 'orchard':s.deck.push({id:'gem',gold:false},{id:'gem',gold:true});break
  case 'debts':case 'snow':for(let i=0;i<2;i++)s.deck.push({id:id==='snow'?'frostbite':'debt',gold:false});break
  case 'patron':s.gold+=120;break
  case 'openTab':s.gold+=20;s.deck.push({id:'scam',gold:false});break
  case 'cauldron':s.potions.push('life','mana');break
  case 'drought':s.hp=s.maxHp-=8;break
 }
}
export function enterPacts(s){
 const b=s.battle,p=b.status
 const give=(key,n)=>{p[key]=(p[key]||0)+n}
 for(const id of s.rules||[])switch(id){
  case 'fullHouse':give('shield',1);give('echo',1);break
  case 'mercury':give('nextEnergy',2);break
  case 'spring':give('spring',1);break
  case 'castle':give('armor',5);break
  case 'live':give('vuln',1);break
  case 'omen':give('weak',1);break
  case 'thicket':give('thorns',2);give('regen',1);break
  case 'wounds':if(b.type==='elite'||b.type==='boss')give('bleed',2);break
  default:for(const e of b.enemies){
   if(id==='orchid')e.status.poison=Math.min(POISON_LIMIT,(e.status.poison||0)+5)
   if(id==='bastion')e.block+=8
   if(id==='clocks'&&s.act>1)e.status.ritual=(e.status.ritual||0)+1
   if(id==='smokeScreen'&&s.act>1)e.status.evade=(e.status.evade||0)+1
   if(id==='decree'&&b.type!=='fight')e.status.shield=(e.status.shield||0)+1
  }
 }
}

// Цвета, герб, название и титул открываются вместе. Использовать их можно независимо.
export const styles={
 classic:['Печать Таверны','Странник Таверны','relic','#773da1','#271a48','#ffc866'],
 first:['Первый огонь','Свой в Таверне','fire','#a44432','#381531','#ffcf81'],
 elite:['Клык химеры','Охотник за элитой','skull','#80224f','#261029','#ffae99'],
 clean:['Сияющий лёд','Неприкасаемый','shield','#1678a3','#0e193d','#afffff'],
 boss:['Красная сталь','Гроза Шпиля','sword','#922030','#290e27','#ffd497'],
 gold:['Сусальное золото','Кузнец легенд','star','#b87213','#49240d','#fff6a6'],
 collector:['Кунсткамера','Хранитель редкостей','collection','#245b70','#0f193c','#55eddb'],
 daily:['Часы полуночи','Дежурный по чату','clock','#5d3aaf','#100f30','#ddb2ff'],
 win:['Венец Топ-1','Чемпион Таверны','trophy','#8e471c','#371036','#ffeb7a'],
 trio:['Тройная удача','Мастер триплетов','deck','#903d9f','#30133c','#ffbdff'],
 squad:['Магнитное поле','Легенда четырёх столов','settings','#0f6375','#2a2543','#ffcc7b'],
 seven:['Перо Фитиля','Хозяин огня','dragon','#9f2732','#241035','#ffe88c'],
 fellowship:['След духа','Друг Стаи','pack','#106c59','#102736','#ffe396'],
 summit:['За облаками','Покоритель высот','floor','#433097','#12092a','#69e4ff'],
 peak:['Вершина Шпиля','Легенда XV','fire','#f35624','#310c29','#ffe396'],
 armada:['Полночный фрегат','Гроза семи морей','armada','#106787','#07182f','#ffdf90'],
 drake:['Рубиновая чешуя','Дыхание Гнезда','drake','#bc2149','#300d36','#ffe29b'],
 surf:['Коралловый гребень','Голос Прибоя','surf','#0f9b9b','#092450','#ffa987'],
 hotStreak:['Третий огонь','На кураже','hotStreak','#ce4125','#3c112e','#fff092'],
 trueEnd:['Шанс 1,6%','Архитектор судьбы','crown','#8027cb','#1f0a3b','#ffe35b']
}
export const owned=(profile,id)=>Object.hasOwn(styles,id)&&(id==='classic'||profile.achievements.includes(id))
export const look=(profile,kind)=>owned(profile,profile[kind])?profile[kind]:'classic'

