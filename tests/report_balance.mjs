import {readFileSync,writeFileSync} from 'node:fs'
import {HEROES,ENEMIES} from '../docs/js/content.mjs'
import {arsenal,builds} from '../docs/js/arsenal.mjs'

const data=JSON.parse(readFileSync(new URL('./balance.json',import.meta.url)))
const groups=[data.primary,data.holdout],s=data.secret
const sum=(values,key)=>values.reduce((n,r)=>n+(r?.[key]||0),0)
const percent=(n,d)=>!d?'—':(100*n/d).toFixed(1).replace('.',',')+'%'
const numbers=n=>n.toLocaleString('ru-RU')
const lines=['# Шпиль Таверны · Баланс v3.0','',
 '## Обычный поход','',
 'Две серии по 500 забегов каждым героем без Возвышения. В каждой серии половина колод имеет доступ к разблокируемым картам своего класса. Бот видит руку, намерения, доступные покупки и варианты пути. Порядок будущего добора скрыт. Бонусы за сюжетные реплики не учитываются. В событии обмена стартовой реликвии бот соглашается, чтобы опробовать все восемь замен.','',
 '| Герой | Победы в серии 1 | Победы в серии 2 | Общий винрейт | Средний этаж |',
 '| --- | ---: | ---: | ---: | ---: |']
for(const hero in HEROES){
 const g=groups.map(t=>t.heroes[hero]),n=sum(g,'runs')
 lines.push('| '+[HEROES[hero].name,...g.map(t=>t.wins+' / '+t.runs),percent(sum(g,'wins'),n),(sum(g,'floor')/n).toFixed(1).replace('.',',')].join(' | ')+' |')
}
const totals=groups.map(g=>g.total)
lines.push('','На обычном маршруте '+numbers(sum(totals,'wins'))+' побед в '+numbers(sum(totals,'runs'))+' забегах ('+percent(sum(totals,'wins'),sum(totals,'runs'))+'). На обоих маршрутах вместе с охотой за осколками бот выполнил '+numbers(sum(totals,'actions')+s.actions)+' действий и выиграл '+numbers(sum(totals,'fights')+s.fights)+' боёв.',
 '','## Что изменилось после пробных серий','',
 'В первом прототипе Инженер редко собирал Магнетизм. После повышения приоритета связок и добавления второго стартового дрона побед стало слишком много. В финальной версии реактор даёт одного ударного дрона. «Полюсный молот» наносит 9 / 15 урона, «Полярная обшивка» даёт 5 / 9 блока. Оба эффекта дополняет Магнетизм.',
 '',
 'У Хранительницы золотой «Божественный щит» стоит 2 энергии за два щита. «Нерушимая клятва» даёт 1 / 2 щита, сохраняя Ритуал. Алхимик получает 4 блока за самоцвет. У «Переносчика» увеличена прибавка Яда до 4 / 7, у «Питательного бульона» до 5 / 8 перед умножением. Хрономант начинает с 68 здоровья. После изменения лечения между актами повторно проверены урон и здоровье врагов во всех актах.',
 '','## Маршрут Печати','',
 'Охота за осколками вынуждает отказываться от отдыха, реликвии и части золота. В этой серии '+s.runs+' походов, '+s.reached+' встреч с Архонтом и '+s.trueWins+' истинных побед. Ещё '+s.regularWins+' походов закончились обычной победой.',
 '','| Герой | Походы | Архонт | Истинных побед |','| --- | ---: | ---: | ---: |')
for(const [id,t] of Object.entries(s.heroes))lines.push('| '+[HEROES[id].name,t.runs,t.reached,t.trueWins].join(' | ')+' |')
lines.push('','## Боссы обычного маршрута','','| Босс | Встречи | Поражения героя | Победы героя |','| --- | ---: | ---: | ---: |')
for(const id of Object.keys(data.primary.bosses)){
 const v=groups.map(g=>g.bosses[id]),n=sum(v,'fights'),kills=sum(v,'kills')
 lines.push('| '+[ENEMIES[id].name,n,kills,percent(n-kills,n)].join(' | ')+' |')
}
lines.push('','## Новые классовые карты','','Частота выбора учитывает только предложения боевых наград. Винрейт колод считается по уникальным забегам, где карта была в финальной колоде, включая покупки и события. Поздние находки чаще встречаются в победных походах. Эти доли полезны для поиска перекосов, но сами по себе не доказывают силу карты. У стартовых карт нет доли выбора.','')
for(const h of Object.values(HEROES)){
 lines.push('### '+h.name,'','| Ветка | Карта | Взято / предложено | Выбор | Колод | Победы колод |','| --- | --- | ---: | ---: | ---: | ---: |')
 for(const c of Object.values(arsenal).filter(c=>c.hero===h.id)){
  const v=groups.map(g=>g.cards[c.id]),picked=sum(v,'picked'),offered=sum(v,'offered'),n=sum(v,'runs')
  lines.push('| '+[builds[c.build],c.name,offered?picked+' / '+offered:'Старт',percent(picked,offered),n,percent(sum(v,'wins'),n)].join(' | ')+' |')
 }
 lines.push('')
}
lines.push('## Как повторить','','В каталоге проекта выполните `node tests/simulate_balance.mjs`, затем `node tests/report_balance.mjs`. Начальные значения генератора берутся из SHA-256 строки `tavern-test-N`. В обычных сериях N равно 0–499 и 1000–1499, в тайной серии 2000–2199.',
 '','[Данные симуляции](tests/balance.json) включают '+data.coverage.enemiesSeen+' противников, '+data.coverage.relicsSeen+' реликвий, '+data.coverage.potionsSeen+' зелий и '+data.coverage.eventsSeen+' событий. Розыгрыш всех '+data.coverage.variants+' вариантов карт, отдельные комбинации и прохождение XV проверяются дополнительно командой `node --test tests/*.test.mjs`. Результаты бота не предсказывают долю побед у реальных игроков.','')
writeFileSync(new URL('../BALANCE_RU.md',import.meta.url),lines.join('\n'))

