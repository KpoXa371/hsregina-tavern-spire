import assert from 'node:assert/strict'
import {CARDS,HEROES} from '../docs/js/content.mjs'

const rarity={common:'Обычная',rare:'Редкая',epic:'Эпическая',legendary:'Легендарная'}
const line=cells=>'| '+cells.join(' | ')+' |'
const header=(...labels)=>[line(labels),line(labels.map((_,i)=>i?'---:':'---'))]
const number=n=>n.toLocaleString('ru-RU')
const value=x=>x==null?'—':(x>=.05?'+':'')+(Math.abs(x)<.05?0:x).toFixed(1).replace('.',',')
const pct=(x,n)=>n?(x*100/n).toFixed(1).replace('.',','):'—'
const change=(a,b)=>a+' → '+b
const avg=(rows,k)=>rows.length?rows.reduce((n,r)=>n+r[k],0)/rows.length:null
const fields=['offers','picks','runs','wins']
function sum(rows){
 return Object.fromEntries(fields.map(k=>[k,rows.reduce((n,r)=>n+(r?.[k]||0),0)]))
}
const pick=t=>pct(t.picks,t.offers)
const win=t=>pct(t.wins,t.runs)
const ratio=t=>t.offers?t.picks+'/'+t.offers:'—'
const price=c=>c.cost===c.better?c.cost:c.cost+'→'+c.better

// Проба и наблюдения за выбором используют разные знаменатели. Одна
// проверяет первые три хода, другое описывает полные забеги.
function row(sample,plain,id){
 const def=sample.cards[id],{starter,theme}=def
 const stat=key=>starter[key]+theme[key]
 const n=stat('n')
 const observed=key=>sum(Object.values(plain).map(t=>t.choices?.[key]))
 const base=observed('card/'+id),gold=observed('card/'+id+'*')
 return {name:CARDS[id].name,hero:CARDS[id].hero,def,n,base,gold,both:sum([base,gold]),
  regular:stat('regular')/n,upgrade:(stat('star')-stat('regular'))/n,
  start:starter.regular/starter.n,theme:theme.regular/theme.n,
  used:stat('used'),usedStar:stat('usedStar'),better:stat('better'),worse:stat('worse'),
  dead:stat('dead')-stat('deadControl'),deadStar:stat('deadStar')-stat('dead')}
}

function summary(prior,rows,label){
 const metric=k=>change(value(avg(prior,k)),value(avg(rows,k)))
 return line([label,change(prior.length,rows.length),change(pick(sum(prior.map(c=>c.both))),pick(sum(rows.map(c=>c.both)))),
  metric('regular'),metric('upgrade'),value(avg(rows,'start')),value(avg(rows,'theme'))])
}

function extremes(rows){
 const worst=[...rows].sort((a,b)=>a.regular-b.regular).slice(0,6)
 const strongest=[...rows].sort((a,b)=>b.regular-a.regular).slice(0,3)
 const check=rows.filter(c=>c.upgrade<0).sort((a,b)=>a.upgrade-b.upgrade)
 const out=[
  '### Где три хода дают самый необычный результат','',
  'Вверху шесть самых низких оценок обычной версии, затем три самых высоких. Отдельно показан результат в двух колодах. В последнем столбце разница между числом поражений за три хода с обычной картой и с базовой Атакой. Отрицательное число означает, что герой реже погибал.','',
  ...header('Карта','Взяли / видели','Победы, %','Старт, ХП','Ветка, ХП','Сыграли / боёв','Погибли, разница'),
  ...[...worst,...strongest].map(c=>line([c.name,ratio(c.base),win(c.base),value(c.start),
   value(c.theme),c.used+'/'+c.n,c.dead])),
  ''
 ]
 if(check.length){
  out.push('У '+check.length+' карт средний результат ★ за три хода ниже обычной версии. Ниже приведены самые заметные случаи. При удешевлении меняется порядок ходов бота, а дополнительный добор может изменить следующую руку. Результат одной короткой серии сам по себе не доказывает, что ковка ослабляет карту.','',
   ...header('Ковка','Разница, ХП','Лучше','Без изменения','Хуже','Погибли, разница'),
   ...check.slice(0,6).map(c=>line([c.name,value(c.upgrade),c.better,c.n-c.better-c.worse,c.worse,c.deadStar])),'')
 }
 return out
}

export function cardReport(before,after,plainBefore,plainAfter){
 assert.deepEqual(before.scenes,after.scenes,'Для сравнения нужны одни и те же встречи')
 const missing=Object.keys(before.cards).filter(id=>!Object.hasOwn(after.cards,id))
 assert.deepEqual(missing,[],'Из пула наград исчезли карты контрольной серии')
 const byId=new Map(Object.keys(before.cards).map(id=>[id,row(before,plainBefore,id)]))
 const prior=[...byId.values()]
 const rows=Object.keys(after.cards).map(id=>({
  ...row(after,plainAfter,id),prior:byId.get(id)
 }))
 const out=[
  '## Карты в наградах и ценность ковки','',
  'Проверены все карты из возможных наград, включая открываемые. В контрольной серии v5.2 проведено '+number(before.comparisons)+' сравнений для '+prior.length+' карт, в текущей — '+number(after.comparisons)+' для '+rows.length+' карт. Каждое сравнение состоит из трёх боёв. На одном и том же месте в первой руке лежит базовая Атака героя, обычная версия проверяемой карты или её версия ★. Остальные карты, противники, герой и начальное состояние генератора внутри тройки совпадают. Бот сам решает, когда и стоит ли разыграть карту.','',
  'Для сравнения с v5.2 в этом отдельном опыте зафиксированы классические биомы и те же противники. В каждом из трёх актов на ступени 0 есть семь испытаний. Это обычная встреча и элита с одним, двумя и тремя противниками, а также босс. В каждом бою герой начинает с полным здоровьем, стартовой реликвией и без зелий. Сначала используется стартовая колода, затем к ней добавляются три карты одной подходящей ветки, одна из них ★. Для универсальных карт ветки чередуются. Каждая классовая карта проходит '+(after.scenes.length*2)+' сравнения. Для общей карты в v5.2 было '+(before.scenes.length*2*Object.keys(plainBefore).length)+' сравнений, сейчас — '+(after.scenes.length*2*Object.keys(plainAfter).length)+'. Число героев влияет на средний результат общих карт.','',
  '**Показатель в ХП** равен здоровью, отнятому у врагов, за вычетом здоровья, потерянного героем. Замер заканчивается после третьего хода с учётом эффектов в начале четвёртого либо при завершении боя. Лечение после победы не учитывается. Для обычной карты приведена разница с базовой Атакой, для ★ — разница с той же картой до ковки. Положительное число означает улучшение.','',
  'Эта проверка выделяет быстрые эффекты. Ограничение в три хода снижает оценку медленных Талантов и карт на долгий бой. Урон и сохранённые ХП имеют одинаковый вес. Даже гибель после крупного удара может дать хороший результат, поэтому для крайних значений отдельно показана смертность.','',
  '### Редкость и начальная стоимость','',
  'Стрелка разделяет результаты до и после правок. Для каждой версии учтены её состав наград, редкость и цена карт. Изменение состава группы влияет на средние показатели. Частота выбора рассчитана по реальным предложениям обеих версий в обычных походах бота на ступени 0. При подсчёте среднего эффекта в ХП каждая карта имеет одинаковый вес. Два последних столбца показывают результат обычной карты после изменений.','',
  ...header('Редкость и цена','Карт','Выбор, %','Обычная, ХП','Ковка, ХП','Старт, ХП','Ветка, ХП')
 ]
 for(const [key,name] of Object.entries(rarity)){
  const [old,tier]=[prior,rows].map(group=>group.filter(r=>r.def.rarity===key))
  for(const cost of [...new Set([...old,...tier].map(r=>r.def.cost))].sort((a,b)=>a-b)){
   out.push(summary(old.filter(r=>r.def.cost===cost),tier.filter(r=>r.def.cost===cost),name+' · '+cost+' ⚡'))
  }
 }
 out.push('',...extremes(rows),'### Все карты по героям','',
  'В колонке цены стрелка означает изменение стоимости при ковке. В колонках «Взяли» приведено число выборов из числа предложений в наградах после правок. В «Победах» — доля выигранных походов среди тех, где бот хотя бы раз взял карту соответствующего качества в награде. Колонки «Обычная» и «Ковка» сравнивают среднюю разницу в ХП до и после изменений. В конце указано, в скольких испытаниях бот сыграл проверяемую карту хотя бы раз, в процентах.','',
  'Победы при выборе карты зависят и от того, когда она появилась в награде. В частности, до выбора легендарной карты после босса нужно дожить. Прочерк означает отсутствие наблюдений. У карт, которых не было в v5.2, слева от стрелки стоит прочерк. Малые выборки не позволяют уверенно ранжировать карты по победам.','')
 for(const [hero,name] of [['all','Общие карты'],...Object.entries(HEROES).map(([k,h])=>[k,h.name])]){
  const group=rows.filter(r=>r.hero===hero).sort((a,b)=>a.regular-b.regular)
  if(!group.length)continue
  out.push('#### '+name,'',
   ...header('Карта','⚡','Редкость','Взяли','Взяли ★','Победы, %','Победы ★, %','Обычная, ХП','Ковка, ХП','Сыграли, %','Сыграли ★, %'))
  for(const r of group){
   out.push(line([r.name,price(r.def),rarity[r.def.rarity],ratio(r.base),ratio(r.gold),win(r.base),win(r.gold),
    change(value(r.prior?.regular),value(r.regular)),change(value(r.prior?.upgrade),value(r.upgrade)),pct(r.used,r.n),pct(r.usedStar,r.n)]))
  }
  out.push('')
 }
 return out.join('\n')
}
