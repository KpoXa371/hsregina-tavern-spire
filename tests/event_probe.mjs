// Проверка развилок отдельно от полных походов. Выбираем настоящий узел на карте,
// восстанавливаем предшествующий путь, затем меняем только условия входа в комнату.
import {act,available,createRun,makeMap,eventAt,eventQuote,eventTargets,canChoose,potionSlots,CARDS,EVENTS,HEROES,POTIONS,RELICS} from '../docs/js/engine.mjs'
import {decide} from './simulate_balance.mjs'

const heroes=Object.keys(HEROES)
const trials=24
const check=(condition,text)=>{if(!condition)throw Error(text)}
const count=(a,fn)=>a.filter(fn).length
const key=c=>c.id+(c.gold?'★':'')
const same=(a,b)=>a.length===b.length&&a.sort().join(',')===b.sort().join(',')

// Одинаковые номера комнат и сиды для всех героев. Подбираются только по
// доступности события на карте, до каких-либо бросков добычи или начала дуэли.
function samples(){
 const sets=Object.fromEntries(Object.keys(EVENTS).map(id=>[id,[]]))
 for(const act of [1,2,3]){
  let needed=Object.values(EVENTS).filter(e=>e.act===act).length*trials
  for(let n=0;needed&&n<5000;n++){
   const seed='event-probe-v53-'+n
   const map=createRun({seed,hero:'keeper',date:'2026-12-27',runId:'probe'})
   if(act!==1){map.act=act;makeMap(map)}
   const used=new Set()
   for(const node of map.map){
    if(node.type!=='event')continue
    const id=eventAt({...map,floor:node.y})
    // Измеряем все события в родном акте на реальных маршрутах, включая ротацию.
    if(EVENTS[id].act!==act||sets[id].length>=trials||used.has(id))continue
    used.add(id)
    sets[id].push({seed,node:node.id})
    needed--
   }
  }
  check(!needed,'Недостаточно доступных событий в акте '+act)
 }
 return sets
}

function enter(event,hero,ticket){
 const s=createRun({hero,seed:ticket.seed,date:'2026-12-27',runId:'probe-'+ticket.node})
 s.act=event.act
 if(s.act!==1)makeMap(s)
 const node=s.map.find(v=>v.id===ticket.node)
 let parent=node
 while(parent.y>1){
  parent=s.map.find(v=>v.next.includes(parent.id))
  s.path.unshift(parent.id)
 }
 s.floor=node.y-1
 s.totalFloor=15*(s.act-1)+s.floor
 s.gold=180
 s.hp=s.maxHp-20
 s.deck[0].gold=true
 s.deck.push({id:'scam',gold:false},{id:'blank',gold:false})
 act(s,{type:'node',id:node.id})
 check(s.phase==='event'&&s.event.id===event.id,'Неверный узел')
 return s
}

// Проигрываем журнал изменений поверх исходной коллекции. Сравнение как
// мультимножеств учитывает одинаковые карты и улучшение до ★.
function validateLoot(before,s){
 const inventory={card:before.deck.map(key),potion:[...before.potions],relic:[...before.relics]}
 for(const item of s.event.loot){
  const list=inventory[item.type]
  const id=item.type==='card'?key(item):item.id
  if(item.change!=='added'){
   const i=list.indexOf(item.change==='upgraded'?item.id:id)
   check(i>=0,'В журнале удалён отсутствующий предмет '+id)
   list.splice(i,1)
  }
  if(item.change!=='removed')list.push(id)
 }
 check(same(inventory.card,s.deck.map(key)),'Журнал не совпал с колодой')
 check(same(inventory.potion,[...s.potions]),'Журнал не совпал с поясом')
 check(same(inventory.relic,[...s.relics]),'Журнал не совпал с реликвиями')
 check(s.potions.length<=potionSlots(s)&&s.potions.every(id=>['all',s.hero].includes(POTIONS[id]?.hero)),'Недопустимый флакон')
 check(new Set(s.relics).size===s.relics.length&&s.relics.every(id=>!RELICS[id].set||RELICS[id].set===s.hero),'Дубликат или чужая реликвия')
 check(s.gold>=0&&s.hp>0&&s.hp<=s.maxHp,'Неверные ресурсы')
}

// Обещания проверяем по фактическим изменениям. Не читаем состояние генератора
// и не подменяем случайный исход. Учитываем побочные эффекты трёх реликвий.
function identify(before,s,action,paths,d){
 const quote=eventQuote(before,action.index,action.targets)
 const loot=s.event.loot
 const cards=loot.filter(x=>x.type==='card'&&x.change==='added')
 const gained=id=>loot.some(x=>x.change==='added'&&x.id===id)
 const top=cards[0],entry=CARDS[top?.id]
 const ruby=gained('ruby')?10:0
 for(const [i,path] of paths.entries()){
  let hp=ruby,max=ruby,gold=0,polish=gained('anvil')?2:0
  let added=0,removed=0,flasks=gained('potionBag')?1:0,artifacts=0,match=true
  for(const token of path.split(' ')){
   if(!token)continue
   const [,k,qty]=token.match(/^([A-Za-z]+)(\d*)$/),n=Number(qty)||1
   switch(k){
    case 'pay':gold-=n;break
    case 'cash':gold+=n;break
    case 'hurt':hp-=n;break
    case 'heal':hp+=n;break
    case 'max':max+=n;hp+=n;break
    case 'upgrade':case 'temper':case 'forge':polish+=n;break
    case 'cull':case 'trim':case 'purge':case 'cleanse':case 'cleanbad':removed+=n;break
    case 'specialize':
     added++;removed++
     match&&=entry?.build===action.build&&top.gold===before.deck[action.targets[0]].gold
     break
    case 'copy':case 'goldcopy':{
     added++
     const source=before.deck[action.targets[0]]
     match&&=top?.id===source.id&&top.gold===(k==='goldcopy'||source.gold)
     break
    }
    case 'convert':
     added+=n;removed+=n
     match&&=cards.every(c=>!c.gold&&CARDS[c.id].rarity==='rare')&&new Set(cards.map(c=>c.id)).size===n
     break
    case 'drink':flasks--;break
    case 'brew':case 'potion':
     flasks++
     if(k==='brew')match&&=loot.some(c=>c.type==='potion'&&c.change==='added'&&POTIONS[c.id].hero===s.hero&&POTIONS[c.id].rarity!=='common')
     break
    case 'bossgift':
     match&&=!s.relics.includes(HEROES[s.hero].relic)&&s.relics.some(id=>RELICS[id].tier==='boss')
     break
    case 'classloot':case 'relic':
     artifacts++
     if(k==='classloot')match&&=s.relics.some(id=>RELICS[id].set===s.hero)
     break
    case 'twin':
     artifacts+=2;added++
     match&&=entry?.type==='curse'
     break
    case 'attack':case 'skill':
     added++
     match&&=entry?.type===k&&entry.rarity===(quote.rarity||'rare')&&!!top.gold===!!quote.gold
     break
    default:
     added++
     if(CARDS[k])match&&=gained(k)
     else match&&=CARDS[cards[added-1]?.id]?.rarity===k.replace(/^gild/,'')&&cards[added-1].gold===k.startsWith('gild')
   }
  }
  if(match&&d.hp===Math.min(hp,before.maxHp+max-before.hp)&&d.max===max&&d.gold===gold&&d.up===polish&&d.got===added&&d.lost===removed&&d.potion===flasks&&d.relic===artifacts)return i
 }
 throw Error('Награда не соответствует ни одному исходу')
}

function attempt(before,index,j){
 const s=structuredClone(before),o=EVENTS[s.event.id].options[index]
 const spec=eventTargets(s,index)
 const action={type:'choose',index}
 if(spec){
  const offset=j%Math.max(1,spec.indices.length)
  action.targets=[...spec.indices.slice(offset),...spec.indices.slice(0,offset)].slice(0,spec.count)
  if(spec.builds)action.build=spec.builds[j%spec.builds.length]
 }
 act(s,action)
 const duel=s.phase==='battle'
 check(duel===/challenge|duel/.test(o.effect),'Неверный переход в испытание')
 if(duel){
  check(s.battle.gladiator&&s.battle.enemies.length===1,'Нет дуэли один на один')
  let turns=0
  while(s.phase==='battle'){
   check(++turns<1000,'Дуэль затянулась')
   act(s,decide(s))
  }
 }
 const defeat=s.phase==='result'&&!s.won
 const loot=s.event?.loot||[]
 const d={
  hp:s.hp-before.hp,max:s.maxHp-before.maxHp,gold:s.gold-before.gold,
  got:count(loot,c=>c.type==='card'&&c.change==='added'),
  lost:count(loot,c=>c.type==='card'&&c.change==='removed'),
  up:count(loot,c=>c.type==='card'&&c.change==='upgraded'),
  bad:count(loot,c=>c.type==='card'&&c.change==='added'&&['curse','status'].includes(CARDS[c.id].type)),
  relic:s.relics.length-before.relics.length,potion:s.potions.length-before.potions.length,
  duel:Number(duel),won:Number(duel&&s.phase==='event')
 }
 if(duel&&defeat)return {d,branch:0}
 check(s.phase==='event'&&!!s.event.outcome,'Нет итогов после выбора ('+s.phase+')')
 validateLoot(before,s)
 check(s.deck.length===before.deck.length+d.got-d.lost,'Неверный размер колоды')
 if(duel){
  const cards=loot.filter(x=>x.type==='card'&&x.change==='added')
  check(cards.every(c=>CARDS[c.id].rarity==='rare'),'Карта за дуэль не редкая')
  const wager=o.effect.includes('duel')
  const paid=Number(o.effect.match(/\bpay(\d+)/)?.[1]||0)
  check(d.gold+paid>=32,'Не выдано двойное золото')
  if(wager)check(cards.length===2&&cards[0].id!==cards[1].id,'Не выданы две разные карты за ставку')
  else check(cards.length===1&&CARDS[cards[0].id].hero===s.hero&&loot.some(c=>c.type==='relic'&&c.change==='added'),'Нет классовой карты или реликвии')
  return {d,branch:0}
 }
 return {d,branch:identify(before,s,action,eventQuote(before,index,action.targets).effect.split('|'),d)}
}

// Вторая проверка мини-боёв. Бот собирает настоящую колоду к шестому этажу
// каждого акта. На седьмом подставляем нужное событие, сохраняя инвентарь и ХП.
function evolved(result,note){
 const fights=result.rows.filter(v=>v.sum.duel)
 for(const row of fights)row.evolved={n:0,won:0,hp:0}
 for(const hero of heroes){
  const n=[0,0,0,0]
  for(let i=0;i<200&&n.some((v,a)=>a&&v<trials);i++){
   const seed='duel-audit-'+i
   const s=createRun({hero,seed,date:'2026-12-27',runId:seed})
   let steps=0
   while(s.phase!=='result'&&s.act<=3){
    check(++steps<6000,'Долгий контрольный поход')
    if(s.phase==='map'&&s.floor===6&&n[s.act]<trials){
     const t=structuredClone(s),node=available(t)[0]
     node.type='event'
     act(t,{type:'node',id:node.id})
     for(const row of fights.filter(v=>EVENTS[v.id].act===t.act)){
      t.event.id=row.id
      if(!canChoose(t,row.index))continue
      try{
       const {d}=attempt(t,row.index,i)
       row.evolved.n++
       row.evolved.won+=d.won
       row.evolved.hp+=d.hp
      }catch(e){note(row,hero,e.message,seed)}
     }
     n[s.act]++
     if(s.act===3)break
    }
    act(s,decide(s))
   }
  }
 }
}

export function probeEvents(){
 const tickets=samples()
 const result={events:0,heroes:heroes.length,seeds:trials,options:0,pairs:0,attempts:0,rows:[],issues:[]}
 const note=(row,hero,reason,seed)=>{
  const old=result.issues.find(v=>v.id===row.id&&v.index===row.index&&v.reason===reason)
  if(old){old.n++;return}
  result.issues.push({id:row.id,index:row.index,hero,reason,seed,n:1})
 }
 for(const event of Object.values(EVENTS)){
  result.events++
  const rows=event.options.map((o,index)=>({
   id:event.id,index,heroes:0,n:0,branches:o.effect.split('|').map(()=>0),sum:{},byHero:{}
  }))
  for(const hero of heroes){
   for(const [j,ticket] of tickets[event.id].entries()){
    const s=enter(event,hero,ticket)
    for(const [index,opt] of event.options.entries()){
     const row=rows[index],open=canChoose(s,index)
     if(opt.hero&&opt.hero!==hero){
      if(open)note(row,hero,'Чужой классовый ответ',ticket.seed)
      continue
     }
     if(!j){row.heroes++;result.pairs++}
     if(!open){note(row,hero,'Доступный ответ заблокирован',ticket.seed);continue}
     result.attempts++
     try{
      const {d,branch}=attempt(s,index,j)
      row.n++
      row.branches[branch]++
      const own=row.byHero[hero]??={n:0,branches:row.branches.map(()=>0),sum:{}}
      own.n++;own.branches[branch]++
      for(const dst of [row.sum,own.sum])for(const [k,v] of Object.entries(d))dst[k]=(dst[k]||0)+v
     }catch(e){note(row,hero,e.message,ticket.seed)}
    }
   }
  }
  result.rows.push(...rows)
  result.options+=rows.length
 }
 evolved(result,note)
 return result
}

const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2,signDisplay:'exceptZero'})
const avg=(t,n)=>n?fmt.format(t/n):'—'
const name=row=>EVENTS[row.id].name+' · '+EVENTS[row.id].options[row.index].label
const table=(head,lines)=>[
 '| '+head.join(' | ')+' |','| --- |'+' ---: |'.repeat(head.length-1),
 ...lines.map(cells=>'| '+cells.join(' | ')+' |')
].join('\n')

export function eventReport(result){
 const {rows,issues,events,options,pairs,heroes,seeds,attempts}=result
 const duels=rows.filter(v=>v.evolved)
 const risky=rows.filter(v=>v.branches.length>1)
 const missing=risky.flatMap(row=>Object.values(row.byHero).filter(t=>t.branches.includes(0)))
 const out=[
  '## Проверка всех вариантов событий',
  'Чтобы проверить и ответы, которых бот избегал, каждый допустимый выбор выполнялся отдельно через движок игры. В проверку вошли все герои ('+heroes+'), события ('+events+') и ответы ('+options+'). Для каждой допустимой пары «герой и ответ» использовались разные сиды. Число пар — '+pairs+', сидов на пару — '+seeds+'. Всего выполнено '+attempts.toLocaleString('ru-RU')+' выборов.',
  'Для каждого события подобраны реальные маршруты в его родном акте с учётом ротации биомов. У каждого героя была стартовая колода с одной картой ★, дополнительно «Скам» и «Пустой ролл», стартовое зелье, 180 монет и на 20 ХП меньше максимума. Это даёт условия для очистки, лечения, сделок и преобразований. У '+risky.length+' вариантов несколько случайных исходов. Пар с непроверенным исходом — '+missing.length+'. Сиды одинаковы для героев, поэтому частоты бросков не являются независимыми.',
  'После выбора сверялись изменения ресурсов, качество наград и журнал добычи с фактическим содержимым колоды, пояса и списка реликвий. Отдельно проверялись доступность классовых ответов и запуск испытаний. Выявлено расхождений — '+issues.reduce((n,x)=>n+x.n,0)+'.'
 ]
 if(issues.length)out.push(table(['Вариант','Герой первой пробы','Сид','Расхождение','Число'],issues.map(i=>[name(i),HEROES[i.hero].name,i.seed,i.reason.replaceAll('|','/'),i.n])))
 out.push('### Насколько опасны дуэли',
  'В первом опыте даже на поздних этажах герой вступал в дуэль с начальным набором. Для сопоставления бот отдельно доигрывал до седьмого этажа каждого акта. На седьмом этаже подставлялась та же встреча с сохранением накопленных ХП, предметов и колоды. Если денег на ставку не хватало, вариант в этот опыт не включался. В таблице приведены победы из числа начатых дуэлей. Эти пробы не прибавляются к числу полных походов.',
  table(['Событие','Акт','Начальный набор','После развития','Δ ХП после развития'],duels.map(r=>[
   EVENTS[r.id].name,EVENTS[r.id].act,r.sum.won+' / '+r.sum.duel,r.evolved.won+' / '+r.evolved.n,avg(r.evolved.hp,r.evolved.n)
  ])),
  'В поздних актах исход испытания особенно зависит от подготовки. Даже у собранных колод средняя потеря здоровья важна перед следующей комнатой. В опытах различались и другие условия входа, в том числе расходники.',
  '### Изменения после каждого ответа',
  'Значения ниже усреднены по изолированным пробам, в дуэлях включены поражения. В колонке карт по порядку показаны полученные, удалённые и улучшенные. Помехи уже входят в полученные. Для реликвий и зелий показана разница в количестве. Ноль при обмене стартовой реликвии означает замену один к одному. В последней колонке указаны числа реализаций случайных исходов в порядке их перечисления в описании.'
 )
 for(const act of [1,2,3]){
  const list=rows.filter(r=>EVENTS[r.id].act===act)
  const data=list.map(row=>{
   const {sum,n,branches}=row
   const val=k=>avg(sum[k],n)
   return [name(row),n,val('hp'),val('max'),val('gold'),[sum.got,sum.lost,sum.up].map(v=>n?(v/n).toLocaleString('ru-RU',{maximumFractionDigits:2}):'—').join(' / '),
    val('bad'),val('relic'),val('potion'),branches.length===1?'—':branches.join(' / ')]
  })
  out.push('<details>\n<summary>Акт '+act+' · '+data.length+' вариантов</summary>\n\n'+
   table(['Событие · ответ','Проб','Δ ХП','Δ макс.','Δ монет','Карты','Помехи','Δ реликвий','Δ зелий','Исходы'],data)+'\n\n</details>')
 }
 return out.join('\n\n')
}
