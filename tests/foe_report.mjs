import {BIOMES} from '../docs/js/biomes.mjs'
import {ENEMIES} from '../docs/js/content.mjs'

const heroes={
 keeper:'Хранительница',chrono:'Хрономант',alchemist:'Алхимик',mech:'Инженер',
 pack:'Стая',pirate:'Капитан',dragon:'Дракон',murloc:'Вождь'
}
const ids=Object.keys(heroes)
const enemies=Object.values(ENEMIES)
const acts=['','I','II','III','IV']
const num=n=>n.toLocaleString('ru-RU')
const decimal=n=>n.toFixed(1).replace('.',',')
const line=cells=>'| '+cells.join(' | ')+' |'
const header=(...labels)=>[line(labels),line(labels.map((_,i)=>i?'---:':'---'))]
const rate=t=>t.fights?t.losses/t.fights:0
const percent=t=>!t.fights?'—':t.losses&&rate(t)<.0005?'<0,1':decimal(100*rate(t))
const change=(old,current)=>percent(old)+' → '+percent(current)
const fraction=t=>t?.fights?(t.losses||0)+'/'+t.fights:'—'

// Суммируем бои до вычисления долей. Число встреч в позднем акте сильно
// различается и между классами, и между запусками диагностики.
function sample(series,table,key){
 const classes=ids.map(hero=>series?.[hero]?.[table]?.[key])
 const total={fights:0,losses:0,fatal:0,classes}
 for(const t of classes)if(t){
  total.fights+=t.fights
  total.losses+=t.losses||0
  total.fatal+=t.fatal||0
 }
 return total
}

const scopes={fight:'Обычные',elite:'Элита',boss:'Боссы'}
const groupNames=['','один','пара','тройка']
function combatRows(before,after,table,rows,secret=false){
 const active=ids.filter(id=>after.plain[id])
 const out=header(table==='rooms'?'Состав':'Противник',secret?'За Осколок, %':'0, %',
  ...(secret?[]:['XV, %']),...active.map(id=>heroes[id]),...(table==='rooms'?[]:['Добил']))
 for(const [key,name] of rows){
  const normal=secret?'secret':'plain'
  const current=sample(after[normal],table,key)
  const cells=[name,change(sample(before[normal],table,key),current)]
  if(!secret)cells.push(change(sample(before.high,table,key),sample(after.high,table,key)))
  cells.push(...current.classes.filter((_,i)=>after.plain[ids[i]]).map(fraction))
  if(table==='opponents')cells.push(current.fights?current.fatal:'—')
  out.push(line(cells))
 }
 return out
}

function groups(secret=false){
 const rows=[]
 for(const act of [1,2,3]){
  for(const key of secret?['elite']:['fight','elite']){
   for(const size of [1,2,3]){
    const name=secret?'Элита за Осколок':scopes[key]
    rows.push([key+size+(secret?'+':'')+'/'+act,acts[act]+' · '+name+' · '+groupNames[size]])
   }
  }
 }
 return rows
}

function archon(before,after){
 const rows=[]
 for(const hero of ids){
  const route=after.secret?.[hero]
  if(!route)continue
  const old=before.secret?.[hero]?.opponents?.archon
  const boss=route?.opponents?.archon
  const defeat=t=>percent({fights:t?.fights,losses:t?.losses||0})
  const wins=route?.trueWins||0
  rows.push(line([heroes[hero],route?.runs||0,boss?.fights||0,fraction(boss),
   defeat(old)+' → '+defeat(boss),wins,route?.runs?decimal(100*wins/route.runs):'—']))
 }
 return rows
}

function runs(group){
 return num(ids.reduce((n,id)=>n+(group?.[id]?.runs||0),0))
}

// Сопоставляем только одинаковые типы встреч. В одной паре или тройке
// показатели всех её участников совпадут, поэтому берём одного от отряда.
function hotspots(after){
 const out=[]
 for(const [i,hero] of ids.entries()){
  let worst
  for(const enemy of enemies){
   if(enemy.type==='fight'||enemy.act===4)continue
   const all=sample(after.plain,'opponents',enemy.id)
   const own=all.classes[i]
   if(!own||own.fights<50||!own.losses)continue
   const others={fights:all.fights-own.fights,losses:all.losses-own.losses}
   if(others.fights<50)continue
   const diff=rate(own)-rate(others)
   if(diff>0&&(!worst||diff>worst.diff))worst={enemy,own,others,diff}
  }
  if(worst){
   const {enemy,own,others,diff}=worst
   out.push(line([heroes[hero],enemy.name+(enemy.formation?' и отряд':''),fraction(own),
    percent(own),percent(others),'+'+decimal(100*diff)]))
  }
 }
 return out.length?[
  '### Какие бои стоит проверить вручную',
  '',
  'Для каждого героя показана элита или босс с наибольшим превышением доли поражений над остальными героями на ступени 0. Для сравнения нужны хотя бы 50 боёв у героя и ещё 50 у остальных в сумме. Это подсказка для повторной проверки колод и тактики. При выборе максимума случайный разброс особенно заметен.',
  '',
  ...header('Герой','Противник','Поражения / бои','Герой, %','Остальные, %','Разница, п. п.'),
  ...out,''
 ]:[]
}

export function foeReport(before,after){
 const total=type=>enemies.filter(e=>e.type===type).length
 const out=[
  '## Где бот теряет походы',
  '',
  'В каталоге '+enemies.length+' противников. Из них '+total('fight')+' обычных, '+total('elite')+' элитных и '+total('boss')+' боссов с учётом Архонта. Отдельно учтён спутник Архонта — Призма Вероятности. Диагностика охватывает '+runs(before.plain)+' → '+runs(after.plain)+' обычных походов на ступени 0, '+runs(before.high)+' → '+runs(after.high)+' на XV и '+runs(before.secret)+' → '+runs(after.secret)+' попыток собрать три Осколка на ступени 0.',
  '',
  '**Как читать таблицы.** Стрелка в таблицах показывает долю поражений в процентах до и после правок. Знаменатель — все встречи с этим составом или противником. В столбцах героев указаны **поражения / встречи** после правок на ступени 0. Прочерк означает, что встреч не было. Например, 1/5 и 20/100 дают одинаковые 20%, но в первом случае одного боя достаточно, чтобы заметно изменить результат.',
  '',
  'Бот сам выбирает путь. До поздних комнат доходят разные колоды с разным запасом ХП. Вместе с противниками менялись и герои, поэтому по этим данным нельзя отделить эффект одного приёма от остальных изменений.',
  '',
  ...hotspots(after),
  '### Бои по числу противников',
  '',
  'Каждый бой засчитан один раз независимо от числа участников. Пары элит чередуют атаки, а в тройке на каждом шаге один враг оказывает поддержку. Для ранних отрядов ослаблены открывающие удары и прибавки Силы. В бронепоезде уменьшен залп Паромёта, а в паре на льду обоим врагам добавлено здоровье, чтобы они чаще успевали прикрыть друг друга.',
  '',
  ...combatRows(before,after,'rooms',groups()),
  '',
  '### Усиленная элита на пути к Архонту',
  '',
  'Здесь учтены только схватки с усилением за Осколок. Сравнение с обычной элитой зависит в том числе от того, в каком акте бот решился на этот бой.',
  '',
  ...combatRows(before,after,'rooms',groups(true),true),
  '',
  '### Боссы и их вторые фазы',
  '',
  'Сводка ранних изменений в родных актах. В I акте уменьшен урон серий Хранителя, Адмирала и Счетовода. Бондарь получил более сильную серию, а Матка опаснее после двух подготовительных действий. Во II акте уменьшены залпы Меха-Барона и Дирижёра сразу после смены фазы. В III акте у Архилича Уязвимость длится один ход вместо двух, а Сокольничий сильнее бьёт в начале боя. Его бонус по-прежнему снимает Атака.',
  '',
  'В столбце «Добил» указано, сколько раз движок записал последним источником урона именно этого врага. Герой может погибнуть и от прямого урона, например от помехи в руке. На XV оба боя III акта учитываются отдельно.',
  '',
  ...combatRows(before,after,'opponents',enemies.filter(e=>e.type==='boss'&&e.act<4)
   .sort((a,b)=>a.act-b.act).map(e=>[e.id,BIOMES[e.biome].name+' · '+e.name])),
  '',
  '### '+ENEMIES.archon.name,
  '',
  'Столбец «Поражения, %» относится только к боям с Архонтом. В последнем столбце доля Истинных финалов рассчитана от всех попыток пройти тайный маршрут, включая походы, в которых не удалось собрать три Осколка.',
  '',
  ...header('Герой','Начали','Дошли','Проиграли / бои','Поражения, %','Истинные финалы','От стартов, %'),
  ...archon(before,after),
  '',
  '### Обычные и элитные противники по биомам',
  '',
  'Статистика по именам объединяет все три акта с учётом ротации. Если в комнате было два или три врага, поражение записано каждому участнику встречи. Поэтому складывать эти строки нельзя. «Добил» помогает отличить опасного напарника от того, кому достался последний удар.',
  '',
  'Вышибала наращивает Силу медленнее. У Хорька опаснее вторая попытка кражи. У Осадного колосса ослаблен удар после Блока, у Зеркального голема — серия по Уязвимости. В Цитадели у Костяного стража меньше ХП и слабее первый удар, а Дама зимнего двора сильнее открывает бой. Отсчёт Газового великана и Сердца Котельной теперь ведёт к залпу, даже когда тот стоит в середине или в начале цикла.'
 ]
 for(const [id,biome] of Object.entries(BIOMES)){
  for(const type of ['fight','elite']){
   const list=enemies.filter(e=>e.biome===id&&e.type===type)
    .map(e=>[e.id,e.name,sample(after.plain,'opponents',e.id)])
    .sort((a,b)=>rate(b[2])-rate(a[2]))
   out.push('','#### '+biome.name+' · '+scopes[type],'',...combatRows(before,after,'opponents',list))
  }
 }
 return out.join('\n')+'\n'
}
