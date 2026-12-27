import {readFileSync,writeFileSync} from 'node:fs'
import {dirname,relative,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {HEROES,CARDS,ENEMIES,builds} from '../docs/js/content.mjs'
import {heroBuilds,cardBranches} from '../docs/js/synergy.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const input=resolve(process.argv[2]||resolve(root,'tests/balance.json'))
const output=resolve(process.argv[3]||resolve(root,'BALANCE_RU.md'))
if(input===output)throw Error('Для отчёта нужен отдельный файл')
const data=JSON.parse(readFileSync(input,'utf8'))
const {primary,holdout,secret,coverage}=data
const groups=[primary,holdout]
const steps='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ')
const ladder=steps.slice(1).map((_,i)=>data.ladder[i+1])
const xv=ladder.at(-1)
const all=[primary.total,holdout.total,...ladder.map(t=>t.total),secret]
const ids=Object.keys(HEROES)
const short={
 keeper:'Хранительница',chrono:'Хрономант',alchemist:'Алхимик',
 mech:'Инженер',pack:'Повелитель Стаи',pirate:'Капитан',dragon:'Владыка Драконов'
}
const methods={
 keeper:['tavern6','Таверна 6 ★'],chrono:['storm','Гроза и Цепной разряд'],
 alchemist:['mixture','Микстура'],mech:['mega','Мега-дрон'],
 pack:['goldSpirit','Золотой дух'],pirate:['salvo','Бортовой залп']
}
const sum=(rows,key)=>rows.reduce((n,r)=>n+(r?.[key]??0),0)
const number=n=>n.toLocaleString('ru-RU')
const ratio=(n,d)=>d?(n/d).toLocaleString('ru-RU',{minimumFractionDigits:1,maximumFractionDigits:1}):'—'
const percent=(n,d)=>d?ratio(100*n,d)+'%':'—'
const rate=row=>percent(row?.wins,row?.runs)
const results=rows=>({wins:sum(rows,'wins'),runs:sum(rows,'runs')})
const wins=row=>number(row.wins)+' / '+number(row.runs)
const total=results(groups.map(g=>g.total))
const base=id=>groups.map(g=>g.heroes[id])
const keys=ids.flatMap(id=>heroBuilds[id])
const branchBase=key=>results(groups.map(g=>g.branches[key]))
if(data.version==='5.0'){
 if(ids.length!==7||new Set(keys).size!==35||keys.length!==coverage.builds||ids.some(id=>heroBuilds[id].length!==5))throw Error('Проверьте состав веток в каталоге и отчёте')
 for(const key of keys){
  if(!builds[key]||!branchBase(key).runs||!xv.branches[key]?.runs)throw Error('Нет данных по ветке '+key)
 }
}
const lines=[]
const paragraph=text=>lines.push(text,'')
function table(headers,rows,left=1){
 const line=row=>'| '+row.join(' | ')+' |'
 lines.push(line(headers),line(headers.map((_,i)=>i<left?'---':'---:')),...rows.map(line),'')
}

paragraph('# Шпиль Таверны · HSRegina Edition · Баланс v'+data.version)
const heroRange=rows=>{
 const rates=rows.map(({wins,runs})=>wins/runs)
 return [Math.min(...rates),Math.max(...rates)].map(v=>ratio(100*v,1)).join('–')+'%'
}
paragraph('В симуляции **'+number(sum(all,'runs'))+' походов**. Доля побед отдельных героев на нулевой ступени составила **'+heroRange(ids.map(id=>results(base(id))))+'**, на XV — **'+heroRange(Object.values(xv.heroes))+'**. На XV бот выиграл '+number(xv.total.wins)+' из '+number(xv.total.runs)+' походов ('+rate(xv.total)+'). Ориентир на этой ступени — 18–22% для каждого героя.')
paragraph('## Обычный поход')
paragraph('На Возвышении 0 бот выиграл **'+number(total.wins)+' из '+number(total.runs)+'** походов (**'+rate(total)+'**). Ориентир для каждого героя — 44–47%. Каждая строка объединяет две серии с разными наборами начальных значений генератора.')
table(['Герой','Победы в серии 1','Победы в серии 2','Доля побед','Средний этаж'],ids.map(id=>{
 const g=base(id),t=results(g)
 return [HEROES[id].name,...g.map(wins),rate(t),ratio(sum(g,'floor'),t.runs)]
}))
paragraph('### Как устроена проверка')
paragraph('За все серии бот провёл '+number(sum(all,'runs'))+' походов, сделал '+number(sum(all,'actions'))+' действий и выиграл '+number(sum(all,'fights'))+' боёв. В обычных сериях и на лестнице доступ к открываемым картам героя включается через один поход. Бот выбирает маршрут по видимым развилкам и разыгрывает карты с учётом намерений противников. Будущий добор ему неизвестен.')
paragraph('Подбор карт учитывает состав колоды и реликвии. На старте у веток равные веса. По мере развития сборки игра чаще предлагает карты одной или двух ведущих веток. При одинаковом начальном значении генератора для повторения предложений нужны те же решения игрока. Результат бота зависит от его правил выбора и не предсказывает долю побед у живых игроков.')

if(['4.2','5.0'].includes(data.version)){
 paragraph('## Откуда берутся легендарные карты')
 paragraph('Победа над боссом I или II акта даёт выбор из трёх разных легендарных карт. С «Шулерским кубиком» их четыре. При активной сборке хотя бы одно предложение соответствует одной из двух ведущих веток, даже если её помогла определить реликвия. После III акта промежуточного выбора нет.')
 table(['Герой','Доступны с первого похода','За победу'],ids.map(id=>{
  const cards=Object.values(CARDS).filter(c=>c.hero===id&&c.rarity==='legendary'&&!c.token)
  return [short[id],cards.filter(c=>!c.unlock).map(c=>c.name).join(' · '),cards.find(c=>c.unlock).name]
 }),3)
 const shared=Object.values(CARDS).filter(c=>c.hero==='all'&&c.rarity==='legendary'&&!c.unlock&&!c.token)
 const initial=id=>shared.length+Object.values(CARDS).filter(c=>c.hero===id&&c.rarity==='legendary'&&!c.unlock&&!c.token).length
 paragraph('Общие легендарные карты — '+shared.map(c=>'«'+c.name+'»').join(' и ')+'. До первой победы Инженеру доступны '+initial('mech')+' легендарных карт, остальным героям — по '+initial('keeper')+'. В Забеге дня все герои получают доступ и к своей открываемой карте.')
 paragraph('### Шансы на одну карту')
 paragraph('В обычных боях редкость каждого предложения определяется отдельно. У элиты один случайный слот обязательно эпический или легендарный. Для остальных слотов шанс старших редкостей уменьшен так, чтобы весь веер сохранял доли из таблицы. Вероятности одинаковы для каждого места, но результаты внутри веера связаны.')
 table(['Источник','Акт','Обычная','Редкая','Эпическая','Легендарная'],[
  ['Бой','I','60%','31,5%','8%','0,5%'],['Бой','II','50%','36%','13%','1%'],['Бой','III','42%','39,5%','17%','1,5%'],
  ['Элита','I–III','10%','55%','32%','3%'],['Босс','I–II','0%','0%','0%','100%']
 ],2)
 paragraph('Лавка предлагает две обычные или редкие карты, затем две редкие или эпические. Только пятая карта может оказаться легендарной. В 88% Лавок она эпическая, в 12% — легендарная. Ветки сборки влияют только на выбор карты внутри редкости. На одно предложение расходуются два числа генератора.')
 paragraph('Реликвии, которые игрок уже получал, исключаются до конца похода. В Лавке пропущенные товары возвращаются после показа всех доступных реликвий. Случайное зелье из Сумки выбирается отдельно от обычных наград.')
}
if(['4.1','4.2','5.0'].includes(data.version)){
 paragraph('### Как игра подбирает карты')
 paragraph('Базовые атаки и защиты не дают очков. Именная карта из стартовой колоды даёт 0,35 очка, новая карта — 1, золотая или Триплет — 1,4, профильная реликвия — 1,5. Стартовая реликвия не учитывается. Для сохранений без отметок о происхождении карт за стартовые принимаются первые совпадающие копии в пределах начальной колоды.')
 paragraph('При 2 очках вес ветки удваивается, затем растёт до ×2,8. Игра поддерживает до двух веток. Со второго акта при наличии активной сборки вес ветки без покупок, находок и профильных реликвий снижается до ×0,6. Внутри редкости учитывается размер каждой ветки, чтобы большое число карт одного направления не давало ему преимущества. У всех героев, кроме Хранительницы, две копии карты в колоде снижают вес следующей до 55% от обычного.')
 paragraph('Две взятые карты одной ведущей ветки обеспечивают хотя бы одно предложение из активных веток в боевой награде и Лавке, если среди выпавших редкостей есть доступная подходящая карта. Раскопки используют те же веса без обязательного слота.')
 paragraph('### Настройка противников во II и III актах')
 paragraph('К общей шкале сложности применяются постоянные для героя и ступени коэффициенты. В каждой паре сначала указано здоровье, затем урон до ограничения силы удара. Состав колоды, история побед и текущие ХП игрока на эти коэффициенты не влияют. В I акте для всех героев оба множителя равны единице.')
 if(data.pace){
  const pair=values=>values.map(n=>n.toFixed(2).replace('.',',')).join(' / ')
  table(['Герой','0','V','X','XV'],ids.map(id=>[short[id],...data.pace[id].map(pair)]))
  paragraph('Между указанными ступенями множитель здоровья меняется равномерно. Множитель урона зависит от героя и уровня Возвышения.')
 }else table(['Герой','0','XV'],[
  ['Хранительница','1,15 / 1,00','1,15 / 1,21'],
  ['Хрономант','1,13 / 1,00','1,15 / 1,15'],
  ['Алхимик','1,04 / 1,00','1,04 / 1,12'],
  ['Инженер','1,00 / 1,00','1,00 / 1,00'],
  ['Повелитель Стаи','1,00 / 1,00','0,94 / 0,96'],
  ['Капитан','0,94 / 1,00','0,90 / 0,98']
 ])
}
paragraph('## Возвышения')
table(['Герой','0','V','X','XV','Победы на XV'],ids.map(id=>[
 HEROES[id].name,rate(results(base(id))),...[5,10,15].map(level=>rate(data.ladder[level].heroes[id])),wins(xv.heroes[id])
]))
paragraph('### Результаты всех 15 ступеней')
table(['Ступень','Походы',...ids.map(id=>short[id]),'Вместе'],ladder.map((g,i)=>[
 steps[i+1],number(g.total.runs),...ids.map(id=>rate(g.heroes[id])),rate(g.total)
]))
paragraph('В таблице приведены результаты каждой серии без сглаживания. На соседних ступенях доля побед может измениться в любую сторону. Число походов в строке учитывает всех героев.')

paragraph('### Два босса Цитадели подряд')
paragraph('На XV второй бой начинается без привала. Здоровье замеряется при входе во второй бой. Последний столбец показывает, в скольких победных походах бот использовал отмеченную механику. Для Владыки симулятор учитывает розыгрыш двух разных карт «Танца Обликов». Число самих переключений в этих данных не записано.')
table(['Герой','Дошли до второго босса','Среднее ХП на входе','Победили','Механика','Побед с ней'],ids.map(id=>{
 const {encore:t,tools}=xv.heroes[id]
 if(id==='dragon')return [short[id],t.reached,ratio(t.hp,t.reached),t.wins,builds.forms,xv.branches.forms.wins]
 const [key,label]=methods[id]
 return [short[id],t.reached,ratio(t.hp,t.reached),t.wins,label,tools[key]?.wins??0]
}))


paragraph('### Сборки на вершине')
paragraph('На ступени 0 победы зафиксированы у **'+keys.filter(k=>branchBase(k).wins>0).length+' из '+keys.length+'** веток, на XV — у **'+keys.filter(k=>xv.branches[k]?.wins>0).length+' из '+keys.length+'**. Симулятор засчитывает ветку после розыгрыша двух разных карт этой ветки из Коллекции. Гибридная колода может попасть в несколько строк. Дополнительные связи карт и реликвий влияют на выдачу, но сами по себе не засчитывают ветку. N — номер первой победы для воспроизведения.')
paragraph('Эти показатели описывают походы, в которых бот успел сыграть карты ветки. Чем позже такие карты попадают в колоду, тем больше ранних поражений отсеивается. Поэтому по таблице нельзя напрямую сравнивать силу отдельных сборок.')
table(['Герой','Ветка','Походы на 0','Победы на 0','Доля на 0','Походы на XV','Победы на XV','Доля на XV','N на XV'],ids.flatMap(id=>heroBuilds[id].map(key=>{
 const plain=branchBase(key),t=xv.branches[key]
 return [short[id],builds[key],plain.runs,plain.wins,rate(plain),t?.runs??0,t?.wins??0,rate(t),t?.firstWinSeed??'—']
})),2)

paragraph('## Маршрут Печати')
if(data.version==='5.0')paragraph('В IV акте действует одно исключение. Для Владыки Драконов здоровье Архонта умножается на **0,60**, урон — на **0,80**. Поправка учитывает, что Архонт мешает разыгрывать серии Боевых кличей. Для остальных героев оба множителя равны единице.')
paragraph('Это отдельная серия на Возвышении 0. Бот собирает три осколка на привале, в лавке и у усиленной элиты. За '+number(secret.runs)+' походов до Архонта дошли '+secret.reached+' раз, победили его '+secret.trueWins+' раз. Доля побед среди дошедших — **'+percent(secret.trueWins,secret.reached)+'**, среди всех попыток — **'+percent(secret.trueWins,secret.runs)+'**. Обычных побед на этом маршруте — '+secret.regularWins+'.')
table(['Герой','Походы','Встречи с Архонтом','Истинные победы','Среди дошедших','Среди всех попыток','Первый N'],ids.map(id=>{
 const t=secret.heroes[id]
 return [HEROES[id].name,t.runs,t.reached,t.trueWins,percent(t.trueWins,t.reached),percent(t.trueWins,t.runs),t.firstTrueSeed??'—']
}))

paragraph('## Боссы обычного маршрута')
const bossIds=[...new Set(groups.flatMap(g=>Object.keys(g.bosses)))].sort((a,b)=>ENEMIES[a].act-ENEMIES[b].act||a.localeCompare(b))
table(['Акт','Босс','Встречи','Поражения героя','Доля побед героя'],bossIds.map(id=>{
 const rows=groups.map(g=>g.bosses[id]),n=sum(rows,'fights'),kills=sum(rows,'kills')
 return [steps[ENEMIES[id].act],ENEMIES[id].name,n,kills,percent(n-kills,n)]
}),2)

paragraph('## Проверка очков и охват')
const played=new Set(groups.flatMap(g=>Object.keys(g.played)))
table(['Показатель','Зафиксировано','Всего'],[
 ['Разыграно разных карт',played.size,coverage.cards],
 ['Ветки с розыгрышами',keys.filter(k=>groups.some(g=>g.archetypes[k]>0)).length,coverage.builds],
 ['Противники',coverage.enemiesSeen,coverage.enemies],
 ['Реликвии',coverage.relicsSeen,coverage.relics],
 ['Зелья',coverage.potionsSeen,coverage.potions],
 ['События',coverage.eventsSeen,coverage.events]
])
paragraph('Охват считается по двум обычным сериям. В список противников также входит Архонт, если бот встретил его в тайной серии. У карт обычная и золотая версии считаются вместе. Число вариантов в каталоге с учётом улучшений — '+number(coverage.variants)+'.')
if(!played.has('crownBurden')&&played.size===coverage.cards-1)paragraph('Единственная карта вне этого подсчёта — проклятие «Тяжесть Короны». Оно появляется только с Возвышения X. Все карты с привязкой к веткам в Коллекции бот разыграл в обычных сериях без Возвышения.')
paragraph('Максимальный результат среди всех серий — **'+number(coverage.maxScore)+'** очков. Расчётный верхний предел — **'+number(coverage.scoreBound)+'** при серверном лимите 32 500. Для верхней оценки на XV все 47 этажей засчитываются как победы над элитой без потери здоровья, с бонусами за пять боссов, победу и сложность.')

paragraph('## '+keys.length+' веток и выбор карт')
paragraph('Данные взяты из двух обычных серий. В столбце «Выбор» учитываются только боевые награды. Розыгрыши включают временные копии. «Колод» показывает число походов, в которых карта осталась в колоде к концу игры, включая покупки и находки. Доля побед таких колод зависит в том числе от этажа получения карты. Прочерк означает, что для расчёта не было наблюдений.')
for(const hero of [...ids,'all']){
 paragraph('### '+(hero==='all'?'Общие и особые карты':HEROES[hero].name))
 const rows=[]
 const cards=Object.values(CARDS).filter(c=>c.hero===hero)
 for(const branch of [...(heroBuilds[hero]||[]),undefined]){
  for(const c of cards.filter(c=>c.build===branch)){
   const v=groups.map(g=>g.cards[c.id]),picked=sum(v,'picked'),offered=sum(v,'offered'),n=sum(v,'runs')
   const tags=cardBranches(c.id,hero).map(key=>builds[key]).join(' · ')
   const label=c.basic?'Стартовая':tags||'—'
   rows.push([label,c.name,offered?picked+' / '+offered:'—',percent(picked,offered),number(sum(groups.map(g=>g.played),c.id)),number(n),percent(sum(v,'wins'),n)])
  }
 }
 table(['Связь с веткой','Карта','Взято / предложено','Выбор','Розыгрыши','Колод','Победы колод'],rows,2)
}

paragraph('## Как повторить')
const range=(start,n)=>n>1?start+'–'+(start+n-1):String(start)
const offsets=new Set(ladder.map(g=>range(g.seedOffset,g.runsPerClass)))
paragraph('В каталоге проекта выполните `node tests/simulate_balance.mjs`, затем `node tests/report_balance.mjs`. Начальные значения генератора получены как SHA-256 строки `tavern-test-N`. В обычных сериях N принимает значения '+groups.map(g=>range(g.seedOffset,g.runsPerClass)).join(' и ')+', на лестнице — '+[...offsets].join(', ')+', на тайном маршруте — '+range(secret.seedOffset,secret.heroes[ids[0]].runs)+'.')
const link=relative(dirname(output),input).split(sep).map(encodeURIComponent).join('/')
paragraph('[Данные симуляции]('+link+') содержат результаты отдельных серий. Для проверки правил подбора и игровой логики выполните `node --test tests/*.test.mjs`.')
writeFileSync(output,lines.join('\n'))
