import {readFileSync,writeFileSync} from 'node:fs'
import {HEROES,ENEMIES} from '../docs/js/content.mjs'
import {arsenal,builds} from '../docs/js/arsenal.mjs'
import {buildEffects} from '../docs/js/builds.mjs'

const data=JSON.parse(readFileSync(new URL('./balance.json',import.meta.url)))
const groups=[data.primary,data.holdout],s=data.secret
const sum=(values,key)=>values.reduce((n,r)=>n+(r?.[key]||0),0)
const percent=(n,d)=>!d?'—':(100*n/d).toFixed(1).replace('.',',')+'%'
const numbers=n=>n.toLocaleString('ru-RU')
const lines=['# Шпиль Таверны · Баланс v3.7','',
 '## Обычный поход','',
 'Две серии по 500 забегов каждым героем без Возвышения. В каждой серии половина колод имеет доступ к разблокируемым картам своего класса. Бот видит руку, намерения, доступные покупки и варианты пути. Порядок будущего добора скрыт. Бонусы за сюжетные реплики не учитываются. В событии обмена стартовой реликвии бот соглашается, чтобы опробовать все восемь замен.','',
 '| Герой | Победы в серии 1 | Победы в серии 2 | Общий винрейт | Средний этаж |',
 '| --- | ---: | ---: | ---: | ---: |']
for(const hero in HEROES){
 const g=groups.map(t=>t.heroes[hero]),n=sum(g,'runs')
 lines.push('| '+[HEROES[hero].name,...g.map(t=>t.wins+' / '+t.runs),percent(sum(g,'wins'),n),(sum(g,'floor')/n).toFixed(1).replace('.',',')].join(' | ')+' |')
}
const totals=groups.map(g=>g.total)
const ladder=Object.values(data.ladder)
const series=[...totals,...ladder.map(t=>t.total),s]
const heroIds=Object.keys(HEROES)
const steps='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ')
const names=['Хранительница','Хрономант','Алхимик','Инженер','Повелитель Стаи']
const xv=data.ladder[15]
const fraction=t=>percent(t.wins,t.runs)
const mean=t=>(t.hp/t.reached).toFixed(1).replace('.',',')
lines.push('','Бот выиграл '+numbers(sum(totals,'wins'))+' из '+numbers(sum(totals,'runs'))+' обычных походов ('+percent(sum(totals,'wins'),sum(totals,'runs'))+'). С учётом лестницы и маршрута Печати проверено '+numbers(sum(series,'runs'))+' походов. Во всех сериях выполнено '+numbers(sum(series,'actions'))+' действий и выиграно '+numbers(sum(series,'fights'))+' боёв.',
 '','## Возвышения','',
 'На контрольных ступенях все пять героев уложились в цели. На 0 это 48–52%, на V — 38–43%, на X — 28–34%, на XV — 20–28%. Для каждого героя на каждой ступени I–XV сыграно по 500 походов. На уровне 0 взяты обе серии, всего по 1 000 походов.',
 '','| Герой | 0 | V | X | XV | Победы на XV |','| --- | ---: | ---: | ---: | ---: | ---: |')
for(const id of heroIds){
 const g=groups.map(t=>t.heroes[id])
 lines.push('| '+[HEROES[id].name,percent(sum(g,'wins'),sum(g,'runs')),...[5,10,15].map(n=>fraction(data.ladder[n].heroes[id])),xv.heroes[id].wins+' / '+xv.heroes[id].runs].join(' | ')+' |')
}
lines.push('','### Результаты всех 15 ступеней','','| Ступень | '+names.join(' | ')+' | Вместе |','| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
for(const [i,t] of ladder.entries())lines.push('| '+[steps[i+1],...heroIds.map(id=>fraction(t.heroes[id])),fraction(t.total)].join(' | ')+' |')
lines.push('','Показаны прямые результаты на одних и тех же 500 сидах. Результаты соседних ступеней могут меняться в обе стороны. Самый заметный перепад у Стаи на I. Бот выиграл '+fraction(data.ladder[1].heroes.pack)+', на II — '+fraction(data.ladder[2].heroes.pack)+'. На I появляется больше элиты, а бот избегает ранних элит. Со II ступени часть одиночных ударов разбивается на два, что позволяет двум духам по очереди перехватить урон. На X часть героев выигрывает чаще, чем на IX. «Тяжесть Короны» даёт блок и заменяет себя картой, но расходует энергию.',
 '','### Два босса Цитадели подряд','',
 'Сразу после первой победы начинается второй бой. Между ними нет привала и автоматического лечения. Для второго босса предел урона за серию снижен до 82% обычного. В последнем столбце отмечены победы, в которых бот успел применить указанную механику хотя бы раз.',
 '','| Герой | Дошли до второго босса | Среднее ХП на входе | Победили | Механика | Побед с ней |','| --- | ---: | ---: | ---: | --- | ---: |')
const methods={tavern6:'Таверна 6 ★',storm:'Гроза и Цепной разряд',mixture:'Микстура',mega:'Мега-дрон',goldSpirit:'Золотой дух'}
for(const [i,id] of heroIds.entries()){
 const {encore:t,tools}=xv.heroes[id],key=Object.keys(methods)[i]
 lines.push('| '+[names[i],t.reached,mean(t),t.wins,methods[key],tools[key].wins].join(' | ')+' |')
}
lines.push('','### Сборки на вершине','',
 'Ветку засчитываем, когда за поход сыграны как минимум две разные её карты. Смешанная колода может попасть в несколько строк. У каждой ветки есть победы на XV. В последнем столбце дан номер N для повтора первой победы.',
 '','| Ветка | Походы | Победы | Доля | N |','| --- | ---: | ---: | ---: | ---: |')
for(const [key,name] of Object.entries(builds)){
 const row=xv.branches[key]
 lines.push('| '+[name,row.runs,row.wins,fraction(row),row.firstWinSeed].join(' | ')+' |')
}
lines.push('','## Изменения в боях','',
 'У каждого героя своя пара базовых карт и своё зелье. Алхимик начинает с массового Яда и самоцвета, Инженер может сразу запустить дрона с Магнетизмом. «Последний гон» оставляет Волка после срабатывания Хрипов. Кубок Хранительницы помогает при первом доборе проклятия за бой. Временные статусы врагов этот бонус не запускают.',
 '','Предел урона одного намерения до блока в актах I–IV равен 39, 66, 73 и 66. На VIII и выше в цехе и цитадели действуют пределы 70 и 76. В паре каждый противник получает половину лимита. Серия ударов делит этот запас между всеми замахами. Дополнительно лимит ограничен максимальным здоровьем героя минус один. Яд, кровотечение и другие эффекты считаются отдельно.',
 '','На V между актами герой возвращает 90% недостающего здоровья. На VI начинает с 95% здоровья. На XIV максимум ХП снижается на 6%. С VII обычные враги и с VIII элита и боссы получают 1% к здоровью в первом акте и 15,5% в последующих.',
 '','## Проверка очков','',
 'За все серии максимум составил '+numbers(data.coverage.maxScore)+' очков. Даже завышенная оценка для XV с Архонтом даёт '+numbers(data.coverage.scoreBound)+' очков при лимите 32 500. В ней все 47 этажей засчитаны как элитные победы без потери здоровья, сверху добавлены бонусы за 5 боссов, победу и сложность ×2,5. Отдельный тест проводит каждого героя через обоих боссов Цитадели и Архонта на 47-м этаже.',
 '','## Маршрут Печати','',
 'Охота за осколками вынуждает отказываться от отдыха, реликвии и части золота. За '+numbers(s.runs)+' походов бот встретил Архонта '+s.reached+' раз и победил его '+s.trueWins+' раз. Обычных побед на этом маршруте — '+s.regularWins+'.',
 '','| Герой | Походы | Архонт | Истинных побед |','| --- | ---: | ---: | ---: |')
for(const [id,t] of Object.entries(s.heroes))lines.push('| '+[HEROES[id].name,t.runs,t.reached,t.trueWins].join(' | ')+' |')
lines.push('','## Боссы обычного маршрута','','| Босс | Встречи | Поражения героя | Победы героя |','| --- | ---: | ---: | ---: |')
for(const id of Object.keys(data.primary.bosses)){
 const v=groups.map(g=>g.bosses[id]),n=sum(v,'fights'),kills=sum(v,'kills')
 lines.push('| '+[ENEMIES[id].name,n,kills,percent(n-kills,n)].join(' | ')+' |')
}
lines.push('','## '+data.coverage.builds+' веток и выбор карт','','В таблицах жирным выделены карты расширения v3.6. Розыгрыши посчитаны во всех боях обычных походов, в том числе для временных копий. Частота выбора учитывает только предложения боевых наград. Доля побед считается среди забегов, где карта была в конечной колоде, включая покупки и события. Поздние находки чаще встречаются в победных походах. Эти доли помогают искать перекосы, но сами по себе не доказывают силу карты.','')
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
lines.push('## Как повторить','','В каталоге проекта выполните `node tests/simulate_balance.mjs`, затем `node tests/report_balance.mjs`. Начальные значения генератора берутся из SHA-256 строки `tavern-test-N`. В обычных сериях N равно 0–499 и 1000–1499, на каждой ступени лестницы 0–499, в тайной серии 2000–2199.',
 '','[Данные симуляции](tests/balance.json) включают '+data.coverage.enemiesSeen+' противников, '+data.coverage.relicsSeen+' реликвий, '+data.coverage.potionsSeen+' зелий и '+data.coverage.eventsSeen+' событий. Розыгрыш всех '+data.coverage.variants+' вариантов карт, отдельные комбинации и прохождение XV проверяются дополнительно командой `node --test tests/*.test.mjs`. Результаты бота не предсказывают долю побед у реальных игроков.','')
writeFileSync(new URL('../BALANCE_RU.md',import.meta.url),lines.join('\n'))

