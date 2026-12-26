import {buildEffects} from './builds.mjs'
import {spirits,spiritInfo} from './pack.mjs'
import {STATUS,cardInfo,ENEMIES} from './engine.mjs'
import {planFor} from './forecast.mjs'

const examples={
 wager:'Карта за 2 со скидкой до 1 не даст Крупье блока.',
 pressDie:'Сыграли два навыка подряд? Пресс нагреется. Между ними можно сыграть атаку.',
 dieHeat:'Две атаки подряд дают 3 заряда, три — 6.',
 storedHeat:'При заряде 3 двойной удар 7 × 2 вырастет до 10 × 2 до защиты.',
 bellTone:'Сыграйте атаку и навык в любом порядке. Две атаки звон не остановят.',
 bottleTax:'При Запахе 2 и двух зельях враг прибавляет 4 урона за удар.',
 drainCell:'Утечка 2 и три единицы энергии дадут врагу ещё 6 урона за удар.',
 shortFuse:'При запале 5 снизьте урон залпа на 10 двумя атаками. Двойной удар — одна карта.',
 unguarded:'Даже навык добора помешает рыси провести усиленный удар.',
 taunt:'Одиночный удар достанется защитнику, а массовый заденет и шамана.',
 stolen:'Если пропало 12 монет, добейте беглеца и верните 20 с премией.',
 timer:'При отсчёте 1 враг исполнит намерение в этот ход.',
 mirror:'После атаки сыграйте навык, чтобы голем не получил 9 блока.',
 magnetism:'При заряде 1 следующий навык усилит защиту врага.',
 frostShell:'Если остался один удар, разыграйте сильную атаку перед восстановлением щита.',
 rage:'Защитились тремя навыками без атаки? Дуэлянт получит 2 Силы.',
 bark:'Хотя бы один удар в этом раунде остановит рост коры.',
 revive:'Враг с максимумом 50 вернётся в бой с 10 здоровья.',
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
 block:['Блок','Поглощает урон от ударов. Остаток обычно исчезает в начале вашего хода.','С 8 блока при ударе на 11 вы потеряете 3 здоровья.','block'],
 hit:['Удар','Урон атаки меняют Сила, Слабость и Уязвимость. Затем срабатывают щит и блок.','При ударе на 10 и блоке цели 3 она потеряет 7 здоровья.','sword'],
 pair:['Двойной удар','Две независимые атаки по одной цели. У каждой свой расчёт защиты.','Первым ударом можно снять щит, а вторым добить врага.','sword'],
 all:['Удар по всем','Бьёт каждого живого врага с учётом его защиты.','При ударе на 7 враг без блока потеряет 7 здоровья, а враг с блоком 5 потеряет 2.','target'],
 gold:['Золотая карта ★','Улучшенная версия карты. Числа или стоимость меняются. Ковка сохраняется до конца похода.','«Удар кружкой» наносит 6 урона, а его версия ★ наносит 10.','star'],
 curse:['Проклятие','Мешает добору полезных карт. Условия штрафа указаны на самой карте.','Если оставить обычный «Скам» в руке до конца хода, он отнимет 3 здоровья.','skull'],
 status:['Карта статуса','Особая карта помехи. Её можно разыграть, чтобы расчистить колоду в бою.','«Иней» при доборе накладывает Слабость. Золотой «Иней» её не накладывает.','cards'],
 seal:['Осколки Печати Таверны','Соберите все три в одном забеге, чтобы открыть тайный акт за троном Архилича.','Отдайте 60 монет в лавке, выберите осколок на привале и победите усиленную элиту.','relic'],
 alchemy:['Алхимия','Каждая третья карта Алхимика, кроме самоцветов, статусов и проклятий, создаёт бесплатный Кровавый самоцвет.','Атака, навык и ещё атака дадут самоцвет. Его можно разыграть сразу.','potion'],
 power:['Талант','Даёт постоянный эффект до конца боя и уходит в стопку талантов.','После «На кураже» Ритуал будет добавлять Силу каждый ход.','star'],
 draw:['Добор','Берите карты из стопки добора. Когда она опустеет, сброс перемешается. В руке максимум 10 карт.','При 9 картах в руке из добора 2 поместится одна.','deck'],
 discard:['Сброс','Сюда попадают сыгранные обычные карты и остаток руки в конце хода.','После пяти ударов их можно снова добрать, когда сброс перемешается.','discard'],
 energy:['Энергия','Оплачивает карты. Базовый запас восстанавливается в начале каждого хода.','Из 3 энергии после карты за 2 останется 1.','energy'],
 lightning:['Молния','Урон по всем врагам без бонуса Силы. Щиты поглощают разряд. У Архонта молния сначала снимает блок.','При молнии на 4 обычный противник с 1 блоком потеряет 3 здоровья.','lightning'],
 clean:['Очищение','Снимает отрицательные эффекты в порядке Яд, Слабость, Уязвимость, Кровотечение.','При Яде 6 и Слабости 1 одно очищение уберёт весь Яд.','evade'],
 heal:['Лечение','Верните потерянное здоровье в пределах максимума.','При 70 из 72 лечение на 5 восстановит только 2 здоровья.','hp'],
 copy:['Временная копия','Копирует карту из руки на один розыгрыш. Копии не дают метки Триплета.','Сыгранная копия отправится в сожжённые карты, оригинал останется в руке.','cards'],
 polish:['Позолота','Улучшает обычные карты в руке до конца боя.','Временная ★ даст две метки Хранительнице. После боя карта вернётся к прежней версии.','star'],
 combo:['Комбо','Удар сильнее за каждую карту, сыгранную на этом ходу до него.','После двух карт «Скачок пинга» нанесёт на 6 больше.','sword'],
 rewind:['Перемотка хода','Возвращает стартовую энергию и доступные карты из начальной руки. Сыгранные таланты и сожжённые карты не вернутся.','Урон останется на противнике, а «Удар кружкой» из начальной руки можно будет применить снова.','clock'],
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
   wolf:'Волк укусит стража перед шаманом. Новый Хрип Волка будет на 1 сильнее.',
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
 bash:['hit','block'],weakAll:['weak'],gilded:['hit','gold'],combo:['hit','combo'],surge:['all','energy'],
 poisonAll:['poison'],multiply:['poison'],pike:['hit','thorns'],sting:['hit','poison'],prime:['gold','gem'],
 polish:['polish','gold'],copy:['copy','exhaust'],rewind:['rewind','energy'],extra:['extra']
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
