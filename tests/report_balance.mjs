import {readFileSync,writeFileSync} from 'node:fs'
import {HEROES,ENEMIES} from '../docs/js/content.mjs'
import {arsenal,builds} from '../docs/js/arsenal.mjs'
import {buildEffects} from '../docs/js/builds.mjs'

const data=JSON.parse(readFileSync(new URL('./balance.json',import.meta.url)))
const groups=[data.primary,data.holdout],s=data.secret
const sum=(values,key)=>values.reduce((n,r)=>n+(r?.[key]||0),0)
const percent=(n,d)=>!d?'—':(100*n/d).toFixed(1).replace('.',',')+'%'
const numbers=n=>n.toLocaleString('ru-RU')
const lines=['# Шпиль Таверны · Баланс v3.6','',
 '## Обычный поход','',
 'Две серии по 500 забегов каждым героем без Возвышения. В каждой серии половина колод имеет доступ к разблокируемым картам своего класса. Бот видит руку, намерения, доступные покупки и варианты пути. Порядок будущего добора скрыт. Бонусы за сюжетные реплики не учитываются. В событии обмена стартовой реликвии бот соглашается, чтобы опробовать все восемь замен.','',
 '| Герой | Победы в серии 1 | Победы в серии 2 | Общий винрейт | Средний этаж |',
 '| --- | ---: | ---: | ---: | ---: |']
for(const hero in HEROES){
 const g=groups.map(t=>t.heroes[hero]),n=sum(g,'runs')
 lines.push('| '+[HEROES[hero].name,...g.map(t=>t.wins+' / '+t.runs),percent(sum(g,'wins'),n),(sum(g,'floor')/n).toFixed(1).replace('.',',')].join(' | ')+' |')
}
const totals=groups.map(g=>g.total)
lines.push('','В обычном режиме бот выиграл '+numbers(sum(totals,'wins'))+' из '+numbers(sum(totals,'runs'))+' забегов ('+percent(sum(totals,'wins'),sum(totals,'runs'))+'). Вместе с охотой за осколками число действий составило '+numbers(sum(totals,'actions')+s.actions)+', число выигранных боёв — '+numbers(sum(totals,'fights')+s.fights)+'.',
 '','## Что изменилось после пробных серий','',
 'В первой серии по 250 забегов с обновлённым ботом Хрономант выиграл 50%, а Повелитель Стаи — 29,2%. Хрономант слишком быстро зачищал группы врагов. Урон «Дуговой вспышки» снизился с 6 до 5, у золотой — с 10 до 9. У «Катушки грома» теперь один стартовый заряд Грозы. «На растопку» наносит 4 урона, с улучшением — 7.',
 '',
 'Повелитель Стаи чаще всего проигрывал на заводе. В первом акте духи по-прежнему бьют на 3, а во втором, третьем и четвёртом — на 8, 13 и 18. Герой начинает с '+HEROES.pack.hp+' ХП. «Слияние духов» даёт одну карту в обычной версии и две после улучшения. Бот учитывает состав Стаи и количество призывов в колоде. При слиянии он оценивает дар выбранного духа и ценность его соседа.',
 '',
 'Стартовое здоровье Инженера выросло с 64 до '+HEROES.mech.hp+' ХП. Бот смотрит на мощность первых двух дронов перед слиянием и бережёт мега-дрон при разборке. Алхимику увеличили Блок «Колючей изгороди» до 8 или 12 со звездой. Бот выбирает микстуру по величине угрозы, энергии и запасу карт. Играя за Хранительницу, бот отдаёт метки в первую очередь картам, которые сразу образуют Триплет.',
 '','## Проверка очков','',
 'В симуляции без Возвышения наибольшая сумма за забег составила '+numbers(data.coverage.maxScore)+' очков. Действия проверялись на каждом шаге. Даже завышенная оценка для Возвышения XV с Архонтом даёт '+numbers(data.coverage.scoreBound)+' очков при лимите 32 500. В ней все 47 этажей засчитаны как элитные победы без потери здоровья, сверху добавлены бонусы за 5 боссов, победу и сложность ×2,5.',
 '','## Маршрут Печати','',
 'Охота за осколками вынуждает отказываться от отдыха, реликвии и части золота. За '+numbers(s.runs)+' походов бот встретил Архонта '+s.reached+' раз и победил его '+s.trueWins+' раз. Обычных побед на этом маршруте — '+s.regularWins+'.',
 '','| Герой | Походы | Архонт | Истинных побед |','| --- | ---: | ---: | ---: |')
for(const [id,t] of Object.entries(s.heroes))lines.push('| '+[HEROES[id].name,t.runs,t.reached,t.trueWins].join(' | ')+' |')
lines.push('','## Боссы обычного маршрута','','| Босс | Встречи | Поражения героя | Победы героя |','| --- | ---: | ---: | ---: |')
for(const id of Object.keys(data.primary.bosses)){
 const v=groups.map(g=>g.bosses[id]),n=sum(v,'fights'),kills=sum(v,'kills')
 lines.push('| '+[ENEMIES[id].name,n,kills,percent(n-kills,n)].join(' | ')+' |')
}
lines.push('','## '+data.coverage.builds+' веток и карты v3.6','','В таблицах жирным выделены новые карты. Розыгрыши посчитаны во всех боях обычных походов, в том числе для временных копий. Частота выбора учитывает только предложения боевых наград. Доля побед считается среди забегов, где карта была в конечной колоде, включая покупки и события. Поздние находки чаще встречаются в победных походах. Эти доли помогают искать перекосы, но сами по себе не доказывают силу карты.','')
for(const h of Object.values(HEROES)){
 const cards=Object.values(arsenal).filter(c=>c.hero===h.id)
 lines.push('### '+h.name,'','| Ветка | Карта | Взято / предложено | Выбор | Розыгрыши | Колод | Победы колод |','| --- | --- | ---: | ---: | ---: | ---: | ---: |')
 for(const key of new Set(cards.map(c=>c.build))){
  for(const c of cards.filter(c=>c.build===key)){
   const v=groups.map(g=>g.cards[c.id]),picked=sum(v,'picked'),offered=sum(v,'offered'),n=sum(v,'runs')
   const label=buildEffects[c.id]?'**'+c.name+'**':c.name
   lines.push('| '+[builds[key],label,offered?picked+' / '+offered:'—',percent(picked,offered),numbers(sum(groups.map(g=>g.played),c.id)),n,percent(sum(v,'wins'),n)].join(' | ')+' |')
  }
 }
 lines.push('')
}
lines.push('## Как повторить','','В каталоге проекта выполните `node tests/simulate_balance.mjs`, затем `node tests/report_balance.mjs`. Начальные значения генератора берутся из SHA-256 строки `tavern-test-N`. В обычных сериях N равно 0–499 и 1000–1499, в тайной серии 2000–2199.',
 '','[Данные симуляции](tests/balance.json) включают '+data.coverage.enemiesSeen+' противников, '+data.coverage.relicsSeen+' реликвий, '+data.coverage.potionsSeen+' зелий и '+data.coverage.eventsSeen+' событий. Розыгрыш всех '+data.coverage.variants+' вариантов карт, отдельные комбинации и прохождение XV проверяются дополнительно командой `node --test tests/*.test.mjs`. Результаты бота не предсказывают долю побед у реальных игроков.','')
writeFileSync(new URL('../BALANCE_RU.md',import.meta.url),lines.join('\n'))

