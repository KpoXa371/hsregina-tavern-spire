import {readFileSync,writeFileSync} from 'node:fs'
import {dirname,relative,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {BIOMES} from '../docs/js/biomes.mjs'
import {facets} from '../docs/js/archon.mjs'
import {HEROES,CARDS,ENEMIES,builds} from '../docs/js/content.mjs'
import {heroBuilds,cardBranches} from '../docs/js/synergy.mjs'
import {rules} from '../docs/js/season.mjs'
import {perkLabel} from '../docs/js/story.mjs'
import {foeReport} from './foe_report.mjs'
import {itemReport} from './item_report.mjs'
import {eventReport} from './event_probe.mjs'
import {economyReport} from './economy_report.mjs'
import {cardReport} from './card_report.mjs'
import {draftProbe} from './draft_report.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const input=resolve(process.argv[2]||resolve(root,'tests/balance.json'))
const output=resolve(process.argv[3]||resolve(root,'BALANCE_RU.md'))
if(input===output)throw Error('Для отчёта нужен отдельный файл')
const data=JSON.parse(readFileSync(input,'utf8'))
const {primary,holdout,secret,secretXV,coverage}=data
const groups=[primary,holdout]
const steps='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ')
const ladder=steps.slice(1).map((_,i)=>data.ladder[i+1])
const xv=ladder.at(-1)
const all=[primary.total,holdout.total,...ladder.map(t=>t.total),secret,...(secretXV?[secretXV]:[])]
const ids=Object.keys(primary.heroes)
const short={
 keeper:'Хранительница',chrono:'Хрономант',alchemist:'Алхимик',
 mech:'Инженер',pack:'Повелитель Стаи',pirate:'Капитан',dragon:'Владыка Драконов',murloc:'Вождь Мурлоков'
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
const v6=['6.0','6.1'].includes(data.version)
const v54=v6||['5.4','5.8','5.9','5.10'].includes(data.version)
const v531=data.version==='5.3.1'||v54
const v53=data.version==='5.3'||v531
if(v53||['5.0','5.2'].includes(data.version)){
 if(ids.length!==(v6?8:7)||new Set(keys).size!==ids.length*5||keys.length!==coverage.builds||ids.some(id=>heroBuilds[id].length!==5))throw Error('Проверьте состав веток в каталоге и отчёте')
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

const range=(start,n)=>n>1?start+'–'+(start+n-1):String(start)
const decimal=(n,digits=3)=>n.toFixed(digits).replace('.',',')
const pair=values=>values.map(n=>decimal(n)).join(' / ')
const shift=(old,now)=>{
 if(!old)return '—'
 const delta=100*(now.wins/now.runs-old.wins/old.runs)
 return (delta>0?'+':'')+decimal(delta,1)
}
function targets(){
 const control=[
  ['Обычный · 0',44,47,id=>results(base(id))],
  ...[[5,34,39],[10,25,30],[15,18,22]].map(([level,lo,hi])=>['Обычный · '+steps[level],lo,hi,id=>data.ladder[level].heroes[id]]),
  ['Три Осколка · 0',24,30,id=>({wins:secret.heroes[id].trueWins,runs:secret.heroes[id].runs})]
 ]
 paragraph('## Контрольные точки')
 paragraph('Проверка ведётся по каждому герою отдельно, до округления. Для тайного маршрута засчитывается только победа над Архонтом. В число попыток входят и походы, которые закончились до IV акта.')
 table(['Маршрут и ступень','Цель','Походов на героя','Разброс по героям','Все герои','В цели','Вне диапазона'],control.map(([label,lo,hi,read])=>{
  const rows=ids.map(read)
  const misses=ids.filter(id=>{
   const t=read(id),value=100*t.wins/t.runs
   return value<lo||value>hi
  })
  return [label,lo+'–'+hi+'%',number(rows[0].runs),heroRange(rows),rate(results(rows)),(ids.length-misses.length)+' / '+ids.length,misses.map(id=>short[id]+' '+rate(read(id))).join(', ')||'—']
 }))
 if(v6||data.version==='5.10'){
  table(['Герой','0','V','X','XV','Три Осколка'],ids.map(id=>[short[id],...control.map(([,,,read])=>rate(read(id)))]))
 }
 if(secret.branches){
  paragraph('### Разброс по '+keys.length+' веткам')
  paragraph('Поход попадает в строку ветки, когда бот разыграл две разные карты этой ветки. У гибрида может быть несколько строк. Ранние поражения до второго розыгрыша не входят в эти доли. Для сравнения силы сборок ниже есть отдельная серия с выбором ветки до старта.')
  const routes=[branchBase,...[5,10,15].map(level=>key=>data.ladder[level].branches[key]),key=>secret.branches[key]]
  table(['Маршрут и ступень','Диапазон','Веток с победой','Походов на ветку'],routes.map((read,i)=>{
   const rows=keys.map(read),counts=rows.map(t=>t.runs)
   return [control[i][0],heroRange(rows),rows.filter(t=>t.wins).length+' / '+keys.length,Math.min(...counts)+'–'+Math.max(...counts)]
  }))
  paragraph('<details><summary>Доля побед по каждой ветке</summary>')
  table(['Герой','Ветка','0','V','X','XV','Три Осколка'],ids.flatMap(id=>heroBuilds[id].map(key=>[short[id],builds[key],...routes.map(read=>rate(read(key)))])),2)
  paragraph('</details>')
 }
 paragraph('К основному замеру не прибавлены повторные прогоны с приоритетом ветки, Забеги дня, бои с манекеном и опыты с заменой одной карты или предмета. В таблицах без явного номера версии «до» означает контрольную версию 5.2, «после» — '+data.version+'. Одни и те же начальные значения используются для разных проверок. Разброс на других наборах может отличаться.')
}
function draftReport(rows){
 paragraph('### Как часто приходит карта нужной ветки')
 paragraph('У Алхимика во II акте к стартовой колоде добавлены карты из первого столбца. Для каждой колоды использованы одни и те же '+number(rows[0].n)+' сидов. В таблице показана доля предложений, где нашлась хотя бы одна карта ветки «'+builds.blood+'». В бою, у элиты и босса выбор из трёх карт. В Лавке пять карт, затем одно обновление без покупок и заморозки. Открываемые за победу карты выключены.')
 const sources=['fight','elite','boss','shop','reroll']
 table(['Карты сверх стартовых','Бой','Элита','Босс','Лавка','Обновление'],rows.map(t=>[
  t.cards.map(id=>CARDS[id].name).join(' · ')||'Только стартовые',...sources.map(k=>percent(t[k],t.n))
 ]))
 const [initial,,full,heldLegend,heldTwo,hybrid]=rows
 paragraph('Когда в колоде уже есть «Кристаллизация», шанс увидеть её у босса падает с '+percent(full.crystal,full.n)+' до '+percent(heldLegend.crystal,heldLegend.n)+'. В обычном бою шанс увидеть «Огранку» с одной копией в колоде — '+percent(full.cut,full.n)+', с двумя — '+percent(heldTwo.cut,heldTwo.n)+'.')
 paragraph('В последней строке активны две ветки. В бою шанс найти карту ветки «'+builds.plague+'» вырос с '+percent(initial.plague,initial.n)+' до '+percent(hybrid.plague,hybrid.n)+'. Обе ветки могут появиться в одном наборе. Проценты зависят от состава пула и числа мест, поэтому множитель веса не равен изменению шанса в целом наборе.')
}

// Срез релизного tests/balance.json v5.3 до патча. Для каждой ветки сохранены
// победы из telemetry.after.audit.{branch,summit} на 350 сидах с N = 3000.
// dex — сумма боевых пиков, battles — число боёв той же ветки blood.
const alchemist53={
 branch:{wins:{plague:133,blood:184,thorn:139,synthesis:138,mutagen:126},dex:268474,battles:7117},
 summit:{wins:{plague:26,blood:91,thorn:60,synthesis:43,mutagen:23},dex:273003,battles:6124}
}
function alchemistComparison(audit){
 const names=heroBuilds.alchemist
 const levels=[['0','branch'],['XV','summit']]
 const columns=levels.flatMap(([,kind])=>[
  Object.fromEntries(names.map(k=>[k,{wins:alchemist53[kind].wins[k],runs:350}])),audit[kind]
 ])
 const share=(col,k)=>col[k].wins/col[k].runs
 const place=(col,key)=>1+names.filter(k=>share(col,k)>share(col,key)).length
 const spread=col=>{
  const rates=names.map(k=>share(col,k))
  return decimal(100*(Math.max(...rates)-Math.min(...rates)),1)
 }
 paragraph('### Алхимик · сравнение с v5.3')
 const op=(id,key)=>CARDS[id].ops.find(([kind])=>kind===key).slice(1)
 const [str,goldStr]=op('gem','str'),[block,goldBlock]=op('gem','block'),[ice,goldIce]=op('frostbite','block')
 paragraph('Кровавый самоцвет повышает Силу на '+str+' до конца боя и сразу даёт '+block+' Блока. У версии ★ базовые прибавки равны '+goldStr+' и '+goldBlock+' соответственно. Каждый уровень Огранки даёт Самоцвету ещё 1 Блок и повышает Силу на 1 только до конца текущего хода. Самоцветы больше не повышают Ловкость.')
 paragraph('При Огранке 28 один Самоцвет без других усилений даёт следующие прибавки. В Силу текущего хода уже входит базовый бонус. В конце хода исчезают только 28 дополнительных единиц Силы.')
 table(['Самоцвет','Сила в этот ход','Сколько Силы останется до конца боя','Блок при розыгрыше'],[
  ['Обычный','+'+(str+28),'+'+str,'+'+(block+28)],
  ['Золотой ★','+'+(goldStr+28),'+'+goldStr,'+'+(goldBlock+28)]
 ])
 paragraph('Положительная Ловкость не усиливает Блок статусов и проклятий. Даже при 731 Ловкости «Иней» сам по себе даёт '+ice+' Блока, с ★ — '+goldIce+'.')
 paragraph('«Гранатовый трон» по-прежнему даёт Призму в начале боя. Теперь он выдаёт по одному золотому Самоцвету в начале нечётных ходов вместо обычного каждый ход. Чтобы другие ветки могли конкурировать с Самоцветами, у восьми карт изменились базовые значения. В каждой паре сначала указана обычная карта, затем ★.')
 const adjustments=[
  ['pestle','poison','Яд','10 / 15'],
  ['bileShell','bileShell','Блок до прибавки за Яд','10 / 15'],
  ['broth','block','Блок','11 / 16'],
  ['retort','retort','Шипы','8 / 12'],
  ['venomSpine','venomSpine','Базовый урон','18 / 26'],
  ['rustFog','block','Блок','7 / 10'],
  ['rubyAlembic','acidBatch','Урон всем','11 / 17'],
  ['royalWater','poisonAll','Яд всем','6 / 9']
 ]
 table(['Карта','Эффект','v5.3','v'+data.version],adjustments.map(([id,key,what,was])=>[CARDS[id].name,what,was,op(id,key).join(' / ')]))
 paragraph('Обычная «Ядовитая игла» теперь стоит 1 энергию вместо 2. Стоимость золотой версии и прибавки к урону за Яд, Шипы и Микстуры сохранились.')
 paragraph('Для обеих версий в каждой ячейке указаны место среди пяти веток и доля побед. При равной доле ветки делят место. Разрыв между первой и последней рассчитан по неокруглённым значениям. Сравнение учитывает все правки патча, включая выдачу карт и настройку боёв.')
 table(['Ветка','0 · v5.3','0 · v'+data.version,'XV · v5.3','XV · v'+data.version],[
  ...names.map(k=>[builds[k],...columns.map(col=>place(col,k)+' · '+rate(col[k]))]),
  ['**Разрыв, п. п.**',...columns.map(spread)]
 ])
 if(levels.every(([,kind])=>Number.isFinite(audit[kind].blood.permanentStr))){
  paragraph('Для «Кровавых самоцветов» в каждом бою отдельно измерили два максимума Силы. В первой колонке Силы учтены все бонусы, во второй исключена временная прибавка от Огранки. В таблице приведены средние значения боевых максимумов.')
  table(['Ступень','Боёв','Вся Сила','Без временной Силы от Огранки'],levels.map(([label,kind])=>{
   const t=audit[kind].blood
   return [label,number(t.battles),ratio(t.str,t.battles),ratio(t.permanentStr,t.battles)]
  }))
 }
 paragraph('Средний пик Ловкости за бой при выборе ветки «'+builds.blood+'» '+levels.map(([label,kind])=>{
  const old=alchemist53[kind],now=audit[kind].blood
  return 'на '+label+' — '+ratio(old.dex,old.battles)+' → '+ratio(now.dex,now.battles)
 }).join(', ')+'. В показатели попадает Ловкость из всех источников.')
}
function tactics({before:b,after}){
 const result=([w,n])=>w+' / '+n+' · '+percent(w,n)
 paragraph('### Проверка исходной силы героев')
 paragraph('До изменения карт и классовых эффектов в контрольной версии отключили различия между героями в коэффициентах противников II и III актов. Для Инженера и Владыки Драконов отдельно проверили изменённые решения бота на той же версии. Обе колонки относятся к состоянию до усиления этих героев.')
 table(['Герой','Общая шкала противников','С другой тактикой'],Object.keys(b.neutral).map(id=>[short[id],result(b.neutral[id]),b.tactics[id]?result(b.tactics[id]):'—']))
 paragraph('Инженер при смене тактики получил '+shift({wins:b.neutral.mech[0],runs:b.neutral.mech[1]},{wins:b.tactics.mech[0],runs:b.tactics.mech[1]})+' п. п., Владыка Драконов — '+shift({wins:b.neutral.dragon[0],runs:b.neutral.dragon[1]},{wins:b.tactics.dragon[0],runs:b.tactics.dragon[1]})+' п. п. Эти пробы помогли отделить влияние решений бота от проблемы слабого старта. Они не измеряют эффект последующих правок героев.')
 const balanceNotes={
  keeper:[62,'«Зов завсегдатаев» и «Сусальное золото» добавляют Блок при копировании и улучшении карт.'],
  chrono:[62,'У «Дуговой вспышки» меньше урона, «Из воздуха» добирает меньше карт. «Двойник» и «Калька времени» дают больше Блока.'],
  alchemist:[68,'«Горькая примесь» усиливает Яд, «Лихорадка» также даёт карту. Рост Огранки перенесён с умножения бонуса на фиксированные прибавки.'],
  mech:[70,'«Ветряк» защищает при запуске энергодрона, а «Микротурбина» даёт Блок при разряде. Теперь усиления обычных и слитых дронов сохраняют ценность в длинных боях.'],
  pack:[74,'«Скачок из тумана» призывает Прыгуна. «Вторая весна» усиливает Перерождение. Унаследованные прыжки переходят к соседу однократно.'],
  pirate:[64,'«Книппель» ослабляет цель, а «Старший канонир» и «Осадная мортира» помогают защититься перед ответным ударом.'],
  dragon:[76,'«Язык пламени» запускает Боевой клич, «Вишнёвый уголь» сразу выпускает Дыхание, «Багровый коготь» добавляет защиту.'],
  murloc:['—','Прилив усиливает карту в руке до конца боя. Ракушка Вождя даёт Блок при первом Приливе за ход.']
 }
 paragraph('### Изменения у героев')
 paragraph('Базовые ХП указаны до Возвышения и гостинцев. В двух последних столбцах показаны диагностические серии без заранее выбранного направления. Изменились и соперники, и решения бота, поэтому разница в долях побед описывает весь пакет правок.')
 const compare=(k,id)=>rate(b.audit[k][id])+' → '+rate(after.audit[k][id])
 table(['Герой','ХП до → после','Примеры изменений','0 до → после','XV до → после'],ids.map(id=>{
  const [hp,notes]=balanceNotes[id]
  return [short[id],hp+' → '+HEROES[id].hp,notes,compare('plain',id),compare('high',id)]
 }),3)
}
function targetedBranches({before:{audit:before},after:{audit:after}}){
 const runs=after.branch[keys[0]].runs
 const extended=!!after.shards
 const priorXV=!!before.summit
 for(const key of keys){
  const prior=before.plain[after.branch[key]?.hero]?[before.branch,...(priorXV?[before.summit]:[])]:[]
  for(const series of [...prior,after.branch,after.summit,...(extended?[after.fifth,after.tenth,after.shards]:[])]){
   if(series[key]?.runs!==runs||!series[key].battles)throw Error('Неполная проверка ветки '+key)
  }
 }
 const branchRows=render=>ids.flatMap(id=>heroBuilds[id].map(key=>[short[id],builds[key],...render(key)]))
 paragraph('## '+keys.length+' веток с выбором направления на старте')
 const routes=extended?'на ступенях 0, V, X, XV и по маршруту Трёх Осколков на 0':'на ступенях 0 и XV'
 paragraph('Для каждой ветки бот провёл по '+number(runs)+' походов '+routes+'. Всего в новой версии '+number(keys.length*runs*(extended?5:2))+' таких проверок. Направление задаётся до первого узла. Бот собирает три разные профильные карты из доступных наград и Лавки и предпочитает профильный аксессуар. Если нужного предложения нет, он продолжает поход. Ранние поражения остаются в знаменателе, даже если не удалось найти ни одной подходящей карты.')
 paragraph('Сиды '+range(3000,runs)+' одинаковы для всех веток. Принадлежность карты учитывает дополнительные связи с ветками. В столбцах «2+» указана доля походов с двумя разными подходящими картами в конечной колоде. Δ — изменение доли побед в процентных пунктах. '+(priorXV?'Данные обеих версий есть для обеих ступеней.':'Для XV в исходной версии отдельных серий с заданной веткой не было. Поэтому сравнение до и после дано только для ступени 0.'))
 if(v6)paragraph('В контрольной версии 5.2 было семь героев и 35 веток. У Вождя нет исходных значений для сравнения. В этих ячейках стоит прочерк.')
 const rangeFor=(group,id)=>group[heroBuilds[id][0]]?heroRange(heroBuilds[id].map(k=>group[k])):'—'
 if(extended){
  paragraph('На тайном маршруте бот отдаёт приоритет покупке Осколка. В зачёт идёт только победа над Архонтом. Целевые доли побед героев относятся к основной серии со свободным выбором карт.')
  const series=[after.branch,after.fifth,after.tenth,after.summit,after.shards]
  const rows=list=>series.map(group=>heroRange(list.map(k=>group===after.shards?{runs:group[k].runs,wins:group[k].trueWins}:group[k])))
  const columns=['0','V','X','XV','Три Осколка']
  table(['Разброс по веткам',...columns],[...ids.map(id=>[short[id],...rows(heroBuilds[id])]),['Все '+keys.length,...rows(keys)]])
  table(['Герой','Ветка',...columns],branchRows(k=>[...series.slice(0,4).map(group=>rate(group[k])),percent(after.shards[k].trueWins,runs)]),2)
 }
 const branchTargets=[['0',after.branch,...(extended?[36,52]:[35,65])]]
 if(v6)branchTargets.push(['XV',after.summit,13,24])
 for(const [label,group,min,max] of branchTargets){
  const tails=keys.filter(k=>100*group[k].wins<min*runs||100*group[k].wins>max*runs)
  paragraph('На '+label+' в диапазон '+min+'–'+max+'% включительно попали **'+(keys.length-tails.length)+' из '+keys.length+'** веток.'+(tails.length?' За его пределами остались '+tails.map(k=>'«'+builds[k]+'» ('+rate(group[k])+')').join(', ')+'.':''))
 }
 if(v6){
  const counts=heroBuilds.murloc.map(k=>after.branch[k].wins)
  const spread=100*(Math.max(...counts)-Math.min(...counts))/runs
  paragraph('Разрыв между пятью ветками Вождя на 0 — **'+decimal(spread,1)+' п. п.** при цели не более 11 п. п. Проверка учитывает доли до округления.')
 }
 table(['Герой','0 до','0 после','XV после','Сильнейшая на 0','Слабейшая на 0','Разрыв, п. п.'],ids.map(id=>{
  const ranking=heroBuilds[id].slice().sort((x,y)=>after.branch[y].wins-after.branch[x].wins)
  const high=ranking[0],low=ranking.at(-1)
  return [short[id],rangeFor(before.branch,id),rangeFor(after.branch,id),rangeFor(after.summit,id),builds[high],builds[low],decimal(100*(after.branch[high].wins-after.branch[low].wins)/runs,1)]
 }))
 paragraph('Ветки одного героя часто приводят бота к пересекающимся колодам. В такой серии один исход меняет долю побед на '+decimal(100/runs,2)+' п. п. Небольшие разрывы между соседними ветками не устанавливают устойчивого превосходства одной из них.')
 if(v531){
  alchemistComparison(after)
  paragraph('### Все направления · сравнение с v5.2')
 }
 table(['Герой','Ветка','0 до','0 после','Δ 0','Побед на 0','2+ на 0',...(priorXV?['XV до']:[]),'XV после','Побед на XV','2+ на XV'],branchRows(k=>{
  const old=before.branch[k],now=after.branch[k],top=after.summit[k]
  return [rate(old),rate(now),shift(old,now),now.wins,percent(now.twoPlus,now.runs),...(priorXV?[rate(before.summit[k])]:[]),rate(top),top.wins,percent(top.twoPlus,top.runs)]
 }),2)
 paragraph('### Средние пики за один бой')
 paragraph('В каждом бою после действий записывается наибольшее значение каждого показателя. В таблицах приведены средние этих максимумов по всем боям, включая проигранные. Для урона суммируются попадания по всем целям за одно действие движка, включая автоматические эффекты. «Карт» — максимум розыгрышей за один ход. Пики разных показателей могут приходиться на разные ходы.')
 for(const [name,series,old] of [['0',after.branch,before.branch],['XV',after.summit,before.summit]]){
  paragraph('<details>\n<summary>Ступень '+name+' · '+number(sum(Object.values(series),'battles'))+' боёв'+(old?' · до → после':' · после правок')+'</summary>')
  table(['Герой','Ветка','Боёв после','Ходов за бой','Урон','Блок','Сила','Ловкость','Энергия','Карт'],branchRows(k=>{
   const row=series[k]
   return [number(row.battles),...['turns','damage','block','str','dex','energy','plays'].map(m=>
    (old?ratio(old[k]?.[m],old[k]?.battles)+' → ':'')+ratio(row[m],row.battles))]
  }),2)
  paragraph('</details>')
 }
}
function stressReport({after:{stress}}){
 const runs=[stress.normal,stress.extraEnergy]
 paragraph('### Проверка затяжных цепочек')
 paragraph('Проверка всех '+stress.builds+' веток проводилась на манекене с большим запасом здоровья. В колоде две копии каждой карты выбранной ветки. Все карты обычные либо все улучшенные. В течение трёх ходов бот играет первую доступную карту. В отдельной серии он начинает каждый ход с 12 энергии. Это искусственная проверка комбинаций. Её результаты не прибавлены к статистике побед.')
 paragraph('Здесь показаны абсолютные максимумы за первые три хода. Запас энергии ограничен 15, эффект энергодрона — 3, а программная защита от бесконечного хода включается на 60 розыгрышах. Низкие пределы Силы, Ловкости, Огранки, прыжков и мощности ударных и щитовых дронов сняты. Для них осталась техническая граница 999. Для Блока и Яда она равна 9 999.')
 const fields=[['plays','Карт за ход'],['energy','Энергия'],['block','Блок'],['str','Сила'],['dex','Ловкость'],['enrich','Огранка'],['pulses','Срабатываний Пульса за ход'],['enemyPoison','Яд'],['dronePower','Мощность обычного дрона'],['megaPower','Мощность мега-дрона'],['microbots','Микроботы'],['jumps','Прыжки на духе'],['growth','Рост Стаи'],['spiritHp','ХП духа'],['doubloons','Боевые Дублоны'],['kegs','Бочки'],['age','Выдержка'],['enemyBurn','Ожог']]
 if(v6)fields.push(['handBuff','Усиление одной карты в руке'],['tides','Приливы за бой'],['catches','Временные карты за бой'],['wave','Заряд Волны'])
 const peak=(run,k)=>{
  const n=run.peak[k]||0
  if(!n)return '—'
  const first=keys.find(key=>run.branch[key][k]===n)
  return number(n)+' · '+builds[first]
 }
 table(['Показатель и одна из веток с максимумом','Обычная энергия · '+number(runs[0].battles)+' боёв','12 энергии · '+number(runs[1].battles)+' боёв'],fields.map(([k,label])=>[label,...runs.map(r=>peak(r,k))]))
 paragraph('У Алхимика «Багровая призма» срабатывает на первый Самоцвет каждого хода. «Кристаллизация» прибавляет 3 Огранки, с ★ — 4. Повтор добавляет столько же. «Пульс рубина» даёт по карте за первые два Самоцвета за ход, с ★ — за три. Только второй даёт энергию. Эти правила действуют и на камни из «Алого залпа».')
 paragraph('У Стаи полученные прыжки переходят к соседу один раз. Эхо повторяет собственный Хрип духа. «Через ручей» добавляет фиксированное число прыжков. У Хрономанта сжигание карты, созданной «Уловителем искр», не создаёт следующую такую карту. У Хранительницы «Новый этаж» сгорает на шестом уровне Таверны. Проверка охватывает выбранные сценарии и порядок карт и не исключает других редких сочетаний.')
}
function dailyReport({before:{audit:before},after:{audit:after}}){
 const days=after.daily
 const n=sum(Object.values(days),'runs')
 const dailyStats=(rows,key)=>results(Object.values(rows).map(row=>row.rules[key]))
 paragraph('## Забеги дня и аномалии')
 paragraph('Бот прошёл '+number(n)+' Забегов дня на ступени 0. Для каждого героя взяты первые '+days[ids[0]].runs+' назначенных ему дат с 1 января 2026 года. На каждой дате действуют один подарок и одно испытание. '+(v6?'С версии 6.0 герой дня выбирается из восьми героев. В версии 5.2 их было семь, поэтому даты для отдельных героев различаются.':'До и после используются одинаковые даты.'))
 table(['Герой','Победы до','Доля до','Победы после','Доля после','Δ, п. п.'],ids.map(id=>{
  const old=before.daily[id],now=days[id]
  return [short[id],old?wins(old):'—',rate(old),wins(now),rate(now),shift(old,now)]
 }))
 paragraph('Каждый поход входит в две строки следующей таблицы. Показатель зависит от второго правила, героя и раскладки карты. Небольшие выборки позволяют найти поводы для проверки, но не измеряют самостоятельную силу каждого правила.')
 table(['Аномалия','Победы до','Доля до','Победы после','Доля после'],Object.keys(rules).map(k=>{
  const old=dailyStats(before.daily,k),now=dailyStats(days,k)
  return [rules[k].name,wins(old),rate(old),wins(now),rate(now)]
 }))
}

paragraph('# Шпиль Таверны · HSRegina Edition · Баланс v'+data.version)
const heroRange=rows=>{
 const rates=rows.map(({wins,runs})=>wins/runs)
 return [Math.min(...rates),Math.max(...rates)].map(v=>ratio(100*v,1)).join('–')+'%'
}
paragraph('В основной проверке **'+number(sum(all,'runs'))+' походов**. Доля побед отдельных героев на нулевой ступени составила **'+heroRange(ids.map(id=>results(base(id))))+'**, на XV — **'+heroRange(Object.values(xv.heroes))+'**. На XV бот выиграл '+number(xv.total.wins)+' из '+number(xv.total.runs)+' походов ('+rate(xv.total)+'). Ориентир на этой ступени — 18–22% для каждого героя.')
if(v53){
 const storyRows=Object.values(data.telemetry.after.story||{})
 if(storyRows.length){
  const n=sum(storyRows,'runs')
  paragraph('Основная серия использует пропуск диалогов. Отдельно проверены **'+number(n)+' пар походов с ручными ответами** на нулевой ступени. С наградами до перебалансировки диалогов бот выиграл '+percent(sum(storyRows,'previous'),n)+', с действующими наградами — '+percent(sum(storyRows,'manual'),n)+'. Эти результаты не входят в контрольный диапазон основной серии.')
 }
 paragraph((v531?'[Выдача карт](#как-часто-приходит-карта-нужной-ветки) · [Алхимик](#алхимик--сравнение-с-v53) · ':'')+'[Лестница](#возвышения) · ['+keys.length+' сборок](#'+keys.length+'-веток-с-выбором-направления-на-старте) · [Тайный маршрут](#маршрут-печати) · [Сюжетные награды](#сюжетные-развилки-и-цены-обмена) · [События](#проверка-всех-вариантов-событий) · [Карты и ковка](#карты-в-наградах-и-ценность-ковки)')
 targets()
}
if(data.version==='6.1'){
 const {runs,heroes}=JSON.parse(readFileSync(resolve(dirname(input),'endless.json'),'utf8'))
 paragraph('## Бесконечный Шпиль')
 paragraph('Бот сыграл ещё '+number(runs*ids.length)+' походов, по '+number(runs)+' за каждого героя. Каждый раз он начинал с первого этажа на XV со всеми открытыми картами и на каждом перевале шёл дальше. В расчёт входят все старты, включая поражения в первом акте. В столбцах IV и VIII указано число походов, в которых герой дошёл до соответствующего акта. Эти серии не входят в показатели обычного режима.')
 table(['Герой','Средний акт','Макс. акт','Средний этаж','Макс. этаж','Дошли до IV','Дошли до VIII'],ids.map(id=>{
  const t=heroes[id]
  const reached=level=>Object.entries(t.depths).reduce((n,[k,v])=>n+(+k>=level?v:0),0)
  return [short[id],ratio(t.acts,runs),t.maxAct,ratio(t.floors,runs),t.maxFloor,reached(4),reached(8)]
 }))
 paragraph('Глубина d = max(0, акт − 3). Множитель ХП врагов равен 1 + 0,34d + 0,075d², множитель урона — 1 + 0,20d + 0,025d². На глубине защита от слишком сильного удара действует в первом ходу. С VII акта в конце хода t ≥ 3 давление отнимает (акт − 6)² × (t − 2) ХП сквозь щиты и Блок.')
 paragraph('Поход приносит 50 очков за этаж, 100 за достигнутый акт, 20 за выигранный бой, ещё 70 за элиту, 200 за босса и 30 за бой без потерь. Победа над Гранью в VI, IX и каждом следующем третьем акте даёт ещё 500. Выход на перевале умножает сумму на 1,25 с округлением вниз. При поражении остаётся базовая сумма.')
 paragraph('Воспроизведение — `node tests/simulate_endless.mjs`, затем `node tests/report_balance.mjs`. Итоги по актам сохранены в [endless.json](tests/endless.json).')
}
if(v6||['5.9','5.10'].includes(data.version)){
 paragraph('## Состав каталога')
 paragraph('Всего '+coverage.cards+' карт, '+coverage.relics+' реликвий, '+coverage.potions+' зелий, '+coverage.events+' событий и '+coverage.enemies+' противника с учётом Призмы. Золотые версии не считаются отдельными картами.')
 paragraph(v6?'Вождь Мурлоков и Прибоя добавил пять веток. В таблице каждая карта входит только в основную ветку. Две базовые карты Вождя указаны отдельно.':'В версии 5.9 в каждой ветке появилось по три карты. Первая связывает две сборки, вторая зависит от ситуации в бою, третья даёт новый способ разыграть основную комбинацию. В таблице каждая карта учтена только по своей основной ветке.')
 const cards=Object.values(CARDS),shared=cards.filter(c=>c.hero==='all')
 table(['Герой','Всего','Без основной ветки','Карты по веткам'],ids.map(id=>{
  const own=cards.filter(c=>c.hero===id)
  return [short[id],own.length,own.filter(c=>!c.build).length,heroBuilds[id].map(key=>builds[key]+' — '+own.filter(c=>c.build===key).length).join(' · ')]
 }))
 paragraph('Общих карт — '+shared.length+'. Из них '+shared.filter(c=>!c.token).length+' можно получить в наградах. Остальные — Самоцвет, статусы и проклятия. В версии 5.9 в число общих карт вошли 14 новых — по четыре обычных, редких и эпических, две легендарные.')
}
paragraph('## Обычный поход')
paragraph('На Возвышении 0 бот выиграл **'+number(total.wins)+' из '+number(total.runs)+'** походов (**'+rate(total)+'**). Ориентир для каждого героя — 44–47%. Каждая строка объединяет две серии с разными наборами начальных значений генератора.')
table(['Герой','Победы в серии 1','Победы в серии 2','Доля побед','Средний этаж'],ids.map(id=>{
 const g=base(id),t=results(g)
 return [HEROES[id].name,...g.map(wins),rate(t),ratio(sum(g,'floor'),t.runs)]
}))
if(v54){
 paragraph('## Семь биомов в актах I–III')
 paragraph('На ступени 0 каждый поход начинается в одном из семи биомов и может посетить ещё два без повторов. В ячейке указаны **победы над боссом / входы в акт**, затем доля прошедших этот акт. Знаменатель учитывает только добравшихся до локации. Колода и остаток здоровья зависят и от предыдущих актов.')
 const stats=(id,i)=>{
  const rows=groups.map(g=>g.biomes[i][id])
  const counts=Object.fromEntries(['entered','cleared','wins','bossLoss'].map(k=>[k,sum(rows,k)]))
  if(!counts.entered||counts.cleared>counts.entered||counts.wins>counts.cleared)throw Error('Проверьте статистику '+id+' · '+i)
  return counts
 }
 const biomes=Object.entries(BIOMES).map(([id,b])=>[b.name,...[0,1,2].map(i=>stats(id,i))])
 const labels=['Биом','I','II','III']
 table(labels,biomes.map(([name,...acts])=>[name,...acts.map(r=>number(r.cleared)+' / '+number(r.entered)+' · '+percent(r.cleared,r.entered))]))
 for(let i=1;i<=3;i++){
  const previous=i===1?total.runs:sum(biomes.map(row=>row[i-1]),'cleared')
  if(previous!==sum(biomes.map(row=>row[i]),'entered'))throw Error('Не сходятся входы в акт '+i)
 }
 if(sum(biomes.map(row=>row[3]),'cleared')!==total.wins)throw Error('Не сходятся победы III акта')
 paragraph('Далее в каждой ячейке две доли от числа вошедших в биом. Первая показывает, сколько игроков **выиграли весь поход**, вторая — сколько **погибли на боссе именно этого акта**. При сравнении локаций учитывайте размер выборки и разное число героев, переживших предыдущий акт.')
 table(labels,biomes.map(([name,...acts])=>[name,...acts.map(r=>percent(r.wins,r.entered)+' / '+percent(r.bossLoss,r.entered))]))
 paragraph('У каждого врага есть родной акт. Для остальных актов отдельно масштабируются здоровье, сила ударов и поддержка. В родном акте все три коэффициента равны единице. Ротация использует отдельный поток сида. Старые сохранения продолжают классический маршрут.')
}
paragraph('### Как устроена проверка')
paragraph('В основной проверке бот провёл '+number(sum(all,'runs'))+' походов, сделал '+number(sum(all,'actions'))+' действий и выиграл '+number(sum(all,'fights'))+' боёв. В обычных сериях и на лестнице доступ к открываемым картам героя включается через один поход. Бот выбирает маршрут по видимым развилкам и разыгрывает карты с учётом намерений противников. Будущий добор ему неизвестен.')
paragraph('Подбор карт учитывает состав колоды и реликвии. На старте у веток равные веса. По мере развития сборки игра чаще предлагает карты одной или двух ведущих веток. При одинаковом начальном значении генератора для повторения предложений нужны те же решения игрока. Результат бота зависит от его правил выбора и не предсказывает долю побед у живых игроков.')

if(v53)tactics(data.telemetry)
if(v53||data.version==='5.2'){
 paragraph('### Отряды, гостинцы и Лавка')
 paragraph('С пятого этажа каждого основного акта в обычном бою шанс встретить тройку равен 14%. В элитных узлах с этого этажа шанс пары составляет 19%, тройки — 16%. У троек шесть обычных составов и три элитных, у парных элит ещё три. Участники элитного отряда начинают с разных шагов цикла. Ритуал за Возвышение получает только командир.')
 paragraph('Здоровье и урон каждого участника относительно одиночного противника того же вида составляют 68% и 72% для обычной пары, 66% и 70% для элитной пары, 45% и 47% для троек. Лимит урона делится на размер отряда. В усиленной комнате здоровье дополнительно растёт на 15%, урон на 10%.')
 paragraph('Таблица учитывает встречи в обеих обычных сериях на ступени 0, включая проигранные бои. Половина стартов в каждой серии моделирует возврат после встречи с боссом, когда доступен один из трёх гостинцев. Бот оценивает цену сделки, выбирает опасную цель, при нескольких врагах чаще играет массовый урон и обновляет витрину, если хватает золота на покупку. Забеги дня в расчёт не входят.')
 const counts=(rows,key)=>sum(rows.map(r=>r.groups),key)
 table(['Герой','Обычные тройки','Элитные пары','Элитные тройки','Гостинцы','Обновления витрины'],ids.map(id=>{
  const rows=base(id)
  return [short[id],...['fight3','elite2','elite3'].map(k=>number(counts(rows,k))),
   number(rows.reduce((n,r)=>n+Object.values(r.gifts).reduce((a,b)=>a+b,0),0)),number(sum(rows,'rerolls'))]
 }))
}
if(v53||['4.2','5.0','5.2'].includes(data.version)){
 paragraph('## Откуда берутся легендарные карты')
 paragraph('Победа над боссом I или II акта даёт выбор из трёх разных легендарных карт. С «Шулерским кубиком» их четыре. После III акта промежуточного выбора нет.')
 table(['Герой','Доступны с первого похода','За победу'],ids.map(id=>{
  const cards=Object.values(CARDS).filter(c=>c.hero===id&&c.rarity==='legendary'&&!c.token)
  return [short[id],cards.filter(c=>!c.unlock).map(c=>c.name).join(' · '),cards.find(c=>c.unlock).name]
 }),3)
 const shared=Object.values(CARDS).filter(c=>c.hero==='all'&&c.rarity==='legendary'&&!c.unlock&&!c.token)
 paragraph('Общие легендарные карты — '+shared.map(c=>'«'+c.name+'»').join(', ')+'. Они доступны всем с первого похода. В Забеге дня каждый герой также получает доступ к своей карте за победу.')
 paragraph('### Шансы на одну карту')
 paragraph('В обычных боях редкость каждого предложения определяется отдельно. У элиты один случайный слот обязательно эпический или легендарный. Для остальных слотов шанс старших редкостей уменьшен так, чтобы весь веер сохранял доли из таблицы. Вероятности одинаковы для каждого места, но результаты внутри веера связаны.')
 table(['Источник','Акт','Обычная','Редкая','Эпическая','Легендарная'],[
  ['Бой','I','60%','31,5%','8%','0,5%'],['Бой','II','50%','36%','13%','1%'],['Бой','III','42%','39,5%','17%','1,5%'],
  ['Элита','I–III','10%','55%','32%','3%'],['Босс','I–II','0%','0%','0%','100%']
 ],2)
 paragraph('Лавка предлагает две обычные или редкие карты, затем две редкие или эпические. Только пятая карта может оказаться легендарной. В 88% Лавок она эпическая, в 12% — легендарная. Ветки сборки влияют только на выбор карты внутри редкости. На одно предложение расходуются два числа генератора.')
 paragraph('Реликвии, которые игрок уже получал, исключаются до конца похода. В Лавке пропущенные товары возвращаются после показа всех доступных реликвий. Случайное зелье из Сумки выбирается отдельно от обычных наград.')
}
if(v53||['4.1','4.2','5.0','5.2'].includes(data.version)){
 paragraph('### Как игра подбирает карты')
 paragraph('Базовые атаки и защиты не дают очков. Именная карта из стартовой колоды даёт 0,35 очка, новая карта — 1, золотая или Триплет — 1,4, профильная реликвия — 1,5. Стартовая реликвия не учитывается. Для сохранений без отметок о происхождении карт за стартовые принимаются первые совпадающие копии в пределах начальной колоды.')
 paragraph('Игра поддерживает до двух ведущих веток. Внутри редкости учитывается размер каждой ветки, чтобы большое число карт одного направления не давало ему преимущества.')
 if(v531){
  paragraph('При 2 очках вес активной ветки равен ×1,45. За каждое следующее очко он растёт на 0,20 и с 4 очков остаётся ×1,85. Со II акта при наличии активной ветки направления без выбранных карт и профильных реликвий получают вес ×0,82. У карт без привязки к ветке исходный вес остаётся ×1. Для гибридной карты берётся наибольший из подходящих множителей.')
  paragraph('Если легендарная карта уже есть в колоде, вес её повтора умножается на 0,35 у всех героев. Для остальных редкостей третья и следующие копии получают множитель 0,40. У Хранительницы в этих редкостях сохраняется полный вес для сбора Триплетов. В наградах, включая боссов, Лавке, её обновлениях и Раскопках ни одна позиция не закреплена за сборкой.')
  draftReport(data.telemetry.after.draft??draftProbe())
 }
 paragraph('### Настройка противников во II и III актах')
 paragraph('К общей шкале сложности применяются постоянные для героя и ступени коэффициенты `encounterPace`. В каждой паре сначала указано здоровье, затем урон до ограничения силы удара. Состав колоды, история побед и текущие ХП игрока на эти коэффициенты не влияют.')
 if(data.version==='5.2')paragraph('До этих поправок на героя множители здоровья по актам I–IV равны 1,04 / 1,22 / 1,38 / 2,25, урона — 1,07 / 1,19 / 1,32 / 1,40. Затем движок учитывает этаж, размер группы и модификаторы боя.')
 if(data.pace){
  if(v53){
   const values=ids.flatMap(id=>data.pace[id].flat())
   paragraph('Для обеих поправок разрешён диапазон 0,900–1,100, включая XV. Фактические значения на опорных ступенях — **'+decimal(Math.min(...values))+'–'+decimal(Math.max(...values))+'**. В I и IV актах обе поправки равны 1,000 для всех героев. У Архонта единые параметры для всех классов.')
   paragraph('Общая шкала до поправки на героя в актах I–IV по порядку. Здоровье — '+pair(data.tuning.hp)+'. Урон — '+pair(data.tuning.damage)+'. Отдельно применяются множители этажа, размера отряда и модификаторов боя.')
  }
  table(['Герой','0','V','X','XV'],ids.map(id=>[short[id],...data.pace[id].map(pair)]))
  paragraph(v531?'Повышение коэффициента распределено поровну между пятью ступенями. Если коэффициент снижается, на первой ступени он сохраняет прежнее значение, на второй и третьей проходит 7/27 и 20/27 пути, на четвёртой достигает следующего опорного значения. Так смягчение совпадает с усилением приёмов врагов на II–IV и VII–IX.':v53?'Между опорными ступенями применяется плавная интерполяция. Для воспроизведения приведены три знака после запятой.':'Между указанными ступенями множитель здоровья меняется равномерно. Множитель урона зависит от героя и уровня Возвышения.')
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
paragraph('### Сравнение ступеней на одинаковых сидах')
const comparison=v53?[primary,...ladder]:ladder
if(v53){
 if(!comparison.every(g=>g.seedOffset===primary.seedOffset&&g.runsPerClass===primary.runsPerClass))throw Error('Для лестницы нужны одинаковые серии')
 paragraph('Чтобы сравнить первые переходы от 0 до IV и дальнейшие ступени без смены сидов, для всей лестницы использован один набор N = '+range(primary.seedOffset,primary.runsPerClass)+'. В строке 0 только первая серия. В итоговом показателе на 0 выше учтены обе серии.')
}
table(['Ступень','Походы',...ids.map(id=>short[id]),'Вместе'],comparison.map((g,i)=>[
 steps[v53?i:i+1],number(g.total.runs),...ids.map(id=>rate(g.heroes[id])),rate(g.total)
]))
if(v531){
 const fraction=t=>t.wins/t.runs
 const changes=comparison.slice(1).map((g,i)=>fraction(g.total)-fraction(comparison[i].total))
 const rises=comparison.slice(1).flatMap((g,i)=>ids.map(id=>({
  id,i,delta:fraction(g.heroes[id])-fraction(comparison[i].heroes[id])
 }))).sort((a,b)=>b.delta-a.delta)
 const peak=rises[0]
 const first=changes.every(delta=>delta<0)?'На одних и тех же сидах общая доля побед снижается на всех 15 переходах.':'На соседних ступенях общая доля побед меняется в обе стороны.'
 const second=peak.delta>0?' Самый большой рост у отдельного героя — '+decimal(100*peak.delta,1)+' п. п. ('+short[peak.id]+', '+steps[peak.i]+' → '+steps[peak.i+1]+').':''
 paragraph(first+second+' В таблице приведены фактические доли побед без сглаживания. На одной ступени один дополнительный выигрыш героя меняет его результат на '+decimal(100/primary.runsPerClass,1)+' п. п.')
}else paragraph('В таблице приведены результаты каждой серии без сглаживания. На соседних ступенях доля побед может измениться в любую сторону. Число походов в строке учитывает всех героев.')

paragraph('### Два босса III акта подряд')
paragraph('На XV второй бой начинается без привала. Здоровье замеряется при входе во второй бой. Последний столбец показывает, в скольких победных походах бот использовал отмеченную механику. Для Владыки'+(v6?' и Вождя':'')+' симулятор учитывает розыгрыш двух разных карт указанной ветки.')
table(['Герой','Дошли до второго босса','Среднее ХП на входе','Победили','Механика','Побед с ней'],ids.map(id=>{
 const {encore:t,tools}=xv.heroes[id]
 const branch={dragon:'forms',murloc:'handbuff'}[id]
 if(branch)return [short[id],t.reached,ratio(t.hp,t.reached),t.wins,builds[branch],xv.branches[branch].wins]
 const [key,label]=methods[id]
 return [short[id],t.reached,ratio(t.hp,t.reached),t.wins,label,tools[key]?.wins??0]
}))


if(v53){
 targetedBranches(data.telemetry)
 stressReport(data.telemetry)
 paragraph('<details>\n<summary>Какие ветки бот собрал без заранее заданного направления</summary>')
}else paragraph('### Сборки на вершине')
paragraph('На ступени 0 победы зафиксированы у **'+keys.filter(k=>branchBase(k).wins>0).length+' из '+keys.length+'** веток, на XV — у **'+keys.filter(k=>xv.branches[k]?.wins>0).length+' из '+keys.length+'**. Симулятор засчитывает ветку после розыгрыша двух разных карт этой ветки из Коллекции. Гибридная колода может попасть в несколько строк. Дополнительные связи карт и реликвий влияют на выдачу, но сами по себе не засчитывают ветку. N — номер первой победы для воспроизведения.')
paragraph('Эти показатели описывают походы, в которых бот успел сыграть карты ветки. Чем позже такие карты попадают в колоду, тем больше ранних поражений отсеивается. Поэтому по таблице нельзя напрямую сравнивать силу отдельных сборок.')
table(['Герой','Ветка','Походы на 0','Победы на 0','Доля на 0','Походы на XV','Победы на XV','Доля на XV','N на XV'],ids.flatMap(id=>heroBuilds[id].map(key=>{
 const plain=branchBase(key),t=xv.branches[key]
 return [short[id],builds[key],plain.runs,plain.wins,rate(plain),t?.runs??0,t?.wins??0,rate(t),t?.firstWinSeed??'—']
})),2)

if(v53)paragraph('</details>')
paragraph('## Маршрут Печати')
paragraph('Это отдельная серия на Возвышении 0. Бот собирает три осколка на привале, в лавке и у усиленной элиты. За '+number(secret.runs)+' походов до Архонта дошли '+secret.reached+' раз, победили его '+secret.trueWins+' раз. Доля побед среди дошедших — **'+percent(secret.trueWins,secret.reached)+'**, среди всех попыток — **'+percent(secret.trueWins,secret.runs)+'**. Обычных побед на этом маршруте — '+secret.regularWins+'.')
table(['Герой','Походы','Встречи с Архонтом','Истинные победы','Среди дошедших','Среди всех попыток','Первый N'],ids.map(id=>{
 const t=secret.heroes[id]
 return [HEROES[id].name,t.runs,t.reached,t.trueWins,percent(t.trueWins,t.reached),percent(t.trueWins,t.runs),t.firstTrueSeed??'—']
}))

if(secret.facets){
 paragraph('### Четыре Грани Архонта')
 paragraph('Сид похода определяет Грань ещё до первого хода. В столбце «Среди всех» учтены ранние поражения. В столбце «В бою» учтены только герои, которые собрали Печать и дошли до Архонта.')
 paragraph('В каждом бою Архонт получает 1,6% максимального здоровья в виде Блока за каждую четвёртую карту, а во второй фазе — за каждую третью. Молния сжигает Блок перед ударом. На половине здоровья Архонт получает щит и два Ритуала.')
 table(['Грань','Особенность боя'],Object.values(facets).map(f=>[f.name,f.rule]),2)
 table(['Ступень','Грань','Походы','Дошли','Доля дошедших','Победы','Среди всех','В бою'],[secret,secretXV].flatMap(route=>
  Object.entries(route.facets).map(([id,t])=>[steps[route.ascension],facets[id].name,number(t.runs),number(t.reached),percent(t.reached,t.runs),number(t.wins),rate(t),percent(t.wins,t.reached)])
 ),2)
 paragraph('**Сравнение при равном старте.** Перед боем в IV акте бот сохранял состояние героя и проходил каждую Грань с одной и той же колодой, здоровьем, реликвиями и зельями. В последнем столбце к каждой серии добавлены одни и те же поражения до IV акта. Так можно оценить долю побед за весь маршрут, если бы всем выпала одна Грань. Дополнительные бои не входят в основной итог.')
 table(['Ступень','Грань','Боёв','Победы','В бою','За весь маршрут'],[secret,secretXV].flatMap(route=>
  Object.entries(route.facets).map(([id,t])=>[steps[route.ascension],facets[id].name,number(route.reached),number(t.pairedWins),percent(t.pairedWins,route.reached),percent(t.pairedWins,route.runs)])
 ),2)
}
if(secretXV){
 paragraph('### Осколки на Возвышении XV')
 paragraph('Целевые диапазоны 44–47% и 18–22% относятся к обычному маршруту. Для Истинного финала на 0 ориентир составляет 24–30% от всех попыток. Для тайного пути на XV отдельно проверяется наличие побед у каждого героя. На ступени 0 он идёт без открываемой карты, на XV с открытой картой и двумя боссами III акта подряд.')
 paragraph('На XV из '+number(secretXV.runs)+' попыток до Архонта дошли '+secretXV.reached+', победили его '+secretXV.trueWins+'. Среди дошедших выиграли **'+percent(secretXV.trueWins,secretXV.reached)+'**, среди всех попыток — **'+percent(secretXV.trueWins,secretXV.runs)+'**. Обычных побед на этом маршруте — '+secretXV.regularWins+'.')
 table(['Герой','Походы','Встречи с Архонтом','Истинные победы','Среди дошедших','Среди всех попыток','Первый N'],ids.map(id=>{
  const t=secretXV.heroes[id]
  return [HEROES[id].name,t.runs,t.reached,t.trueWins,percent(t.trueWins,t.reached),percent(t.trueWins,t.runs),t.firstTrueSeed??'—']
 }))
 paragraph('### Победы над усиленной элитой за Осколок')
 paragraph('В знаменателе только встречи, в которых игрок выбрал усиление. В числителе — походы с полученным Осколком элиты.')
 table(['Герой','Победы на 0','Доля на 0','Победы на XV','Доля на XV'],ids.map(id=>[short[id],...[secret,secretXV].flatMap(route=>{
  const t=route.heroes[id]
  return [t.eliteWins+' / '+t.empowered,percent(t.eliteWins,t.empowered)]
 })]))
}

if(v53)dailyReport(data.telemetry)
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
paragraph('Охват считается по двум обычным сериям. Для противников IV акта учтены встречи на тайном маршруте. У карт обычная и золотая версии считаются вместе. Число вариантов в каталоге с учётом улучшений — '+number(coverage.variants)+'.')
if(!played.has('crownBurden')&&played.size===coverage.cards-1)paragraph('Единственная карта вне этого подсчёта — проклятие «Тяжесть Короны». Оно появляется только с Возвышения X. Все карты с привязкой к веткам в Коллекции бот разыграл в обычных сериях без Возвышения.')
paragraph('Максимальный результат основной проверки — **'+number(coverage.maxScore)+'** очков. Расчётный верхний предел — **'+number(coverage.scoreBound)+'** при серверном лимите 32 500. Для верхней оценки на XV все 47 этажей засчитываются как победы над элитой без потери здоровья, с бонусами за пять боссов, победу и сложность.')

if(v53){
 const {before:b,after:a}=data.telemetry
 paragraph(foeReport(b.audit,a.audit))
 paragraph(itemReport(b.audit,a.audit))
 paragraph('## Сюжетные развилки и цены обмена')
 const free={mode:'normal',relics:[],potions:[]}
 const full={...free,potions:['fire','fire','fire']}
 const labels=['Вход в I акт','Середина I акта','Вход во II акт','Середина II акта','Вход в III акт','Середина III акта','Вход в IV акт']
 table(['Глава','Первый ответ','Второй ответ','Замена при полном поясе'],['enter1','mid1','enter2','mid2','enter3','mid3','enter4'].map((key,i)=>{
  const choices=[0,1].map(n=>perkLabel(free,key,n))
  const alternative=[0,1].map(n=>perkLabel(full,key,n)).find((p,n)=>p!==choices[n])
  return [labels[i],...choices,alternative?.split(' · ')[0]||'—']
 }),4)
 paragraph('Первый повторный бросок витрины стоит 20 монет. Прибавка к максимальному здоровью сразу восстанавливает столько же ХП. Предмет или его замена при заполненном поясе показаны до ответа. В Забеге дня и при чтении Летописи награды за ответы не выдаются.')
 if(a.story){
  const rows=Object.values(a.story)
  paragraph('### Влияние выбора реплик')
  paragraph('Основная серия проходит без наград за диалоги. В отдельном опыте на нулевой ступени каждый из '+rows[0].runs+' сидов на героя проходился трижды. Сначала бот пропускал комиксы. Затем он дважды выбирал одинаковые ответы, получая сперва прежние награды, затем новые. Движок, тактика и цены во всех трёх опытах одинаковы. Каждый из 64 наборов ответов назначался одинаково часто. Оценки по отдельным классам на такой выборке имеют большую погрешность.')
  const pairRow=(label,t)=>[label,percent(t.auto,t.runs),percent(t.previous,t.runs),percent(t.manual,t.runs),ratio(100*(t.manual-t.previous),t.runs)]
  table(['Герой','Пропуск','Прежние награды','Новые награды','Изменение наград, п. п.'],[...ids.map(id=>pairRow(short[id],a.story[id])),pairRow('Все герои',{auto:sum(rows,'auto'),previous:sum(rows,'previous'),manual:sum(rows,'manual'),runs:sum(rows,'runs')})])
  paragraph('Для каждого достигнутого выбора дополнительно разыграны оба ответа из одной и той же позиции. Остальные ответы заданы заранее. В таблице — доля побед среди дошедших до развилки. Сравнивать следует два столбца одной строки. Эту долю нельзя переносить на все начатые походы.')
  const comparisons=['enter1','mid1','enter2','mid2','enter3','mid3'].map((key,i)=>{
   const n=rows.reduce((acc,r)=>acc+r.pairs[key][0]+r.pairs[key][1],0)
   const [first,second]=[0,1].map(side=>rows.reduce((acc,r)=>acc+r.alternatives[key][side],0))
   return [labels[i],n,percent(first,n),percent(second,n),ratio(100*(second-first),n)]
  })
  if(rows.every(t=>t.last)){
   const last=rows.map(t=>t.last),n=sum(last,'reached'),l=sum(last,'first'),r=sum(last,'second')
   paragraph('Для IV акта отдельно проверены первые '+last[0].runs+' сидов тайного маршрута на героя. До встречи с Архонтом предыдущие главы пропускались. Замену при полном поясе получили в '+sum(last,'full')+' из '+n+' случаев выбора маны.')
   comparisons.push([labels[6],n,percent(l,n),percent(r,n),ratio(100*(r-l),n)])
  }
  table(['Глава','Пар','Первый ответ','Второй ответ','Второй минус первый, п. п.'],comparisons)
  paragraph('У конвейера в ящике лежат 30 монет и пирожки, которые увеличивают текущее и максимальное здоровье на 6. Альтернатива — эпическая карта «Газуем!» без штрафа. При розыгрыше она даёт энергию и две карты. Её обычная цена в Лавке — 86 монет. Реальная польза денег зависит от доступной витрины, покупок и маршрута. Равный результат отдельных ответов у бота не гарантирует равную полезность для каждой колоды.')
 }
 paragraph('### Сколько даёт обмен карты')
 table(['Карта','Продажа, монеты','Котелок, ХП','Счёты за троном, макс. ХП'],[
  ['Стартовая базовая','7 + 4','4 + 2','1 + 1'],['Обычная','21 + 6','8 + 3','2 + 1'],['Редкая','38 + 9','14 + 4','4 + 1'],['Эпическая','58 + 12','22 + 6','6 + 1'],['Легендарная','86 + 16','Полное лечение и 3 + 2 к макс. ХП','9 + 1']
 ])
 paragraph('Первая цифра — выплата за обычную версию, вторая — прибавка за ★. Триплет получает двойную прибавку. Котелок учитывает недостающее здоровье. Продать или переработать карту-помеху нельзя. Для очистки нужны специальные варианты событий.')
 paragraph('За две базовые карты пресс выдаёт редкую карту. Небазовая или улучшенная карта поднимает награду до эпической. Если каждая из двух карт улучшена или не ниже редкой, награда получает ★. В театре за базовую карту дают редкую Атаку, за остальные — эпическую. За редкую или более ценную карту либо Триплет дают эпическую Атаку ★. Белое пламя горна отнимает 6 ХП. При обмене обычного зелья на реликвию доплата составляет 12 монет.')
 paragraph(eventReport(a.events))
 paragraph(economyReport(b.economy,a.economy,b.audit.plain,a.audit.plain))
 paragraph(cardReport(b.cards,a.cards,b.audit.plain,a.audit.plain))
}else{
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

}

paragraph('## Как повторить')
const offsets=new Set(ladder.map(g=>range(g.seedOffset,g.runsPerClass)))
paragraph('В каталоге проекта выполните `node tests/simulate_balance.mjs`, затем `node tests/report_balance.mjs`. Начальные значения генератора получены как SHA-256 строки `tavern-test-N`. В обычных сериях N принимает значения '+groups.map(g=>range(g.seedOffset,g.runsPerClass)).join(' и ')+', на лестнице — '+[...offsets].join(', ')+', на тайном маршруте — '+range(secret.seedOffset,secret.heroes[ids[0]].runs)+'.')
if(v53){
 const {before:b,after:a}=data.telemetry
 paragraph('На тайном маршруте на XV использованы N = '+range(secretXV.seedOffset,secretXV.heroes[ids[0]].runs)+'. Для сравнения сюжетных ответов используются сиды SHA-256 строки `story-pair-N` с N от 0 до 127, для выбора в IV акте — первые 200 сидов тайного маршрута. Для диагностики до и после служат серии на ступени 0 ('+number(sum(Object.values(b.audit.plain),'runs'))+' → '+number(sum(Object.values(a.audit.plain),'runs'))+' походов), на XV и с Осколками. Диагностический бот принимает обычные решения в событиях. В основной проверке при доступном обмене стартовой реликвии бот специально выбирает его для проверки охвата.')
 paragraph('Файл `tests/reference-v52.json` хранит измерения исходной версии. Симулятор читает их без перезаписи, заново рассчитывает текущие серии, проверки карт, предметов и событий и сохраняет их в `telemetry.after`. Результаты проверки предельных комбинаций также доступны в `tests/build-stress.json`. Повторить только её можно командой `node tests/stress-builds.mjs`.')
}
const link=relative(dirname(output),input).split(sep).map(encodeURIComponent).join('/')
paragraph('[Данные симуляции]('+link+') содержат результаты отдельных серий. Для проверки правил подбора и игровой логики выполните `node --test tests/*.test.mjs`.')
writeFileSync(output,lines.join('\n'))
