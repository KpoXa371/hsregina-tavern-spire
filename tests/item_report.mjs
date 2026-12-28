import {EVENTS,HEROES,POTIONS,RELICS} from '../docs/js/engine.mjs'

const gifts={
 gold:'Мелочь на удачу',health:'Крепкий завтрак',potion:'Зелье',
 polish:'Улучшение карты',trade:'Замена базовой карты',rare:'Редкая карта за ХП',credit:'Аванс в долг'
}
const tiers={starter:'Стартовая',normal:'Обычная',boss:'Обмен',small:'Малый аксессуар',large:'Большой аксессуар'}
const rarity={common:'Обычное',rare:'Редкое',epic:'Эпическое'}
const classes={keeper:'Хранительница',chrono:'Хрономант',alchemist:'Алхимик',mech:'Инженер',pack:'Стая',pirate:'Капитан',dragon:'Владыка',murloc:'Вождь'}
const starters=Object.fromEntries(Object.values(HEROES).map(h=>[h.relic,h.id]))
const startingBrew=new Set(Object.values(HEROES).map(h=>h.potion))
const low=30
const empty={offers:0,picks:0,uses:0,runs:0,wins:0}

// Одна строка в choices содержит число применений и отдельно число уникальных
// походов. Суммируем независимые группы героев до деления, без усреднения процентов.
function aggregate(data){
 let starts=0
 const rows=new Map()
 for(const {runs,choices} of Object.values(data.plain)){
  starts+=runs
  for(const [key,value] of Object.entries(choices)){
   if(!/^(?:relic|potion|accessory|gift|event)\//.test(key))continue
   if(!rows.has(key))rows.set(key,{...empty})
   const row=rows.get(key)
   for(const k of Object.keys(row))row[k]+=value[k]??0
  }
 }
 return {starts,get:key=>rows.get(key)}
}
const percent=new Intl.NumberFormat('ru-RU',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1})
const rate=t=>t?.runs?percent.format(t.wins/t.runs)+(t.runs<low?' †':''):'—'
const pick=t=>t?.offers?t.picks+' / '+t.offers:'—'
const named=(type,hero)=>classes[hero]?type+' · '+classes[hero]:type
const line=cells=>'| '+cells.join(' | ')+' |'
const table=(header,rows)=>[line(header),line(header.map((_,i)=>i<2?'---':'---:')),...rows.map(line)].join('\n')
const fold=(title,body)=>'<details>\n<summary>'+title+'</summary>\n\n'+body+'\n\n</details>'
const choiceColumns=['Выбрано / доступно до','Победы до','Выбрано / доступно после','Победы после']

export function itemReport(before,after){
 const a=aggregate(before),b=aggregate(after)
 const compare=key=>[a.get(key),b.get(key)]
 const choices=rows=>rows.flatMap(t=>[pick(t),rate(t)])
 const relics=[],accessories=[],potions=[],parcels=[]
 for(const [tier,title] of Object.entries(tiers)){
  for(const r of Object.values(RELICS)){
   if(r.tier!==tier||r.set&&!after.plain[r.set])continue
   const label=named(title,r.set||starters[r.id])
   const counts=compare('relic/'+r.id).flatMap(t=>[t?.runs??'—',rate(t)])
   if(tier==='small'||tier==='large'){
    // Для аксессуара в той же строке показываем и выбор, и число походов с ним.
    const options=compare('accessory/'+r.id)
    accessories.push([r.name,label,pick(options[0]),...counts.slice(0,2),pick(options[1]),...counts.slice(2)])
   }else relics.push([r.name,label,...counts])
  }
 }
 for(const [tier,title] of Object.entries(rarity)){
  for(const p of Object.values(POTIONS)){
   if(p.rarity!==tier||p.hero!=='all'&&!after.plain[p.hero])continue
   const label=named(title,p.hero)+(startingBrew.has(p.id)?' · старт':'')
   potions.push([p.name,label,...compare('potion/'+p.id).flatMap(t=>[t?.uses??'—',t?.runs??'—',rate(t)])])
  }
 }
 for(const [id,title] of Object.entries(gifts)){
  const slot=['health','gold','potion'].includes(id)?'В дорогу':['trade','polish'].includes(id)?'Для колоды':'Сделка'
  parcels.push([title,slot,...choices(compare('gift/'+id))])
 }

 const events=new Map()
 let seen=0,untried=0,rare=0
 for(const event of Object.values(EVENTS)){
  // Классовый ответ Вождя сдвинул «Пройти мимо» на одну позицию.
  const key='event/'+event.id+'/'
  let prev=0,next=0
  for(const opt of event.options){
   const old=opt.hero&&!before.plain[opt.hero]?null:a.get(key+prev++)
   const now=opt.hero&&!after.plain[opt.hero]?null:b.get(key+next++)
   if(!old?.offers&&!now?.offers)continue
   if(now?.offers){
    seen++
    if(!now.runs)untried++
    else if(now.runs<low)rare++
   }
   if(!events.has(event.act))events.set(event.act,[])
   const label=(event.rare?'◇ ':'')+event.name
   events.get(event.act).push([label,named(opt.label,opt.hero),...choices([old,now])])
  }
 }
 const swaps=Object.values(RELICS).filter(r=>r.tier==='boss')
 const unused=swaps.filter(r=>!b.get('relic/'+r.id)?.runs).length
 const section=[
  '## Предметы и развилки в обычных походах',
  'На Возвышении 0 в контрольной серии участвовали '+Object.keys(before.plain).length+' героев ('+a.starts+' стартов), в новой — '+Object.keys(after.plain).length+' ('+b.starts+' стартов). «Победы» — доля выигранных походов среди тех, где бот получил предмет, выпил зелье или выбрал ответ. Один поход попадает в каждую подходящую строку по одному разу. До поздних наград чаще доходят сильные колоды, поэтому высокая доля побед сама по себе не доказывает пользу предмета.',
  '† — меньше '+low+' походов с выбором. Прочерк означает отсутствие наблюдений в этой серии. Если решение было доступно, но бот не выбрал его, в колонке выбора стоит 0 перед дробной чертой.',
  fold('Гостинцы на дорожку · '+parcels.length,table(['Гостинец','Место',...choiceColumns],parcels)),
  fold('Реликвии без аксессуаров · '+relics.length,
   'Считаются все когда-либо полученные в походе реликвии, включая потраченные и отданные при обмене. Из '+swaps.length+' реликвий обмена в новой серии не получено '+unused+'. Для них отдельно проведена парная проверка в бою.\n\n'+
   table(['Реликвия','Тип','Походы до','Победы до','Походы после','Победы после'],relics)),
  fold('Аксессуары седьмого этажа · '+accessories.length,
   'Малые предлагаются в I акте, большие во II. В каждой версии рядом стоят число выборов из доступных предложений и число походов с аксессуаром.\n\n'+
   table(['Аксессуар','Тип','Выбор до','Походы до','Победы до','Выбор после','Походы после','Победы после'],accessories)),
  fold('Зелья · '+potions.length,
   '«Выпито» учитывает каждое применение. «Старт» отмечает фирменный флакон героя. Та же разновидность может встретиться позже.\n\n'+
   table(['Зелье','Тип','Выпито до','Походы до','Победы до','Выпито после','Походы после','Победы после'],potions)),
  '### Доступные ответы в событиях',
  'Показаны все варианты, доступные хотя бы раз в любой из двух серий. В новой серии доступно '+seen+', из них ни разу не выбрано '+untried+', выбрано в 1–'+(low-1)+' походах — '+rare+'. Учитывались ограничения по классу, колоде, поясу и оплате. ◇ отмечает редкую встречу. Нулевой выбор может отражать предпочтения бота.'
 ]
 for(const [act,rows] of [...events].sort(([x],[y])=>x-y)){
  section.push(fold('Акт '+act+' · '+rows.length+' вариантов',table(['Событие','Вариант',...choiceColumns],rows)))
 }
 return section.join('\n\n')
}
