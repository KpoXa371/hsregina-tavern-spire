import {rank,trials} from './limits.mjs'
import {CARDS} from './content.mjs'
import {planFor} from './forecast.mjs'
import {heroGuides} from './hero-guide.mjs'

const lesson=(id,target,title,copy)=>({id,target,title,copy})
const classStep=id=>typeof id==='string'&&id.startsWith('hero:')
export function heroLessons(hero){
 return (heroGuides[hero]?.steps||[]).map((step,i)=>({...step,id:'hero:'+hero+':'+(i+1)}))
}
export function restartTutorial(profile){
 const seen=profile.tutorial?.seen||[]
 profile.tutorial={...profile.tutorial,seen:seen.filter(classStep),skipped:false}
}
export function rememberLesson(profile,id,skip=false){
 // У старых профилей без tutorial не включаем общий курс при первом уроке героя.
 const state=profile.tutorial??={skipped:true,seen:[]}
 state.seen??=[]
 const remember=key=>{if(!state.seen.includes(key))state.seen.push(key)}
 if(!skip)remember(id)
 else if(classStep(id))heroLessons(id.split(':')[1]).forEach(step=>remember(step.id))
 else state.skipped=true
}
const shard=lesson('seal','.shardshop, .node.live.elite, .shards','Осколок Печати','Три осколка открывают тайного босса. За один поход соберите их на Привале, в Лавке и в бою с усиленной элитой.')
const harmful=['weak','vuln','poison','bleed']
function debuffTarget(s){
 const b=s.battle
 const active=st=>harmful.find(key=>st[key]>0)
 const mine=active(b.status)
 if(mine)return '.player .status[data-a="status:'+mine+'"]'
 const living=b.enemies.map((e,i)=>({e,i})).filter(({e})=>e.hp>0)
 for(const {e,i} of living){
  const key=active(e.status)
  if(key)return '#foe'+i+' .status[data-a="status:'+key+'"]'
 }
 for(const {e,i} of living){
  // Смотрим именно показанное намерение. При пропуске хода враг не наложит эффект.
  const plan=planFor(s,e)
  if(harmful.includes(plan.status)||plan.rider?.againstHero&&harmful.includes(plan.rider.status))
   return '#foe'+i+' .intent'
 }
}
function contextLessons(s,repeat){
 if(!s?.battle)return []
 const list=[],target=debuffTarget(s)
 if(target||repeat){
  const step=lesson('debuffs',target||'.player .statuses','Баффы и дебаффы','Слабость снижает урон атак на 25%. Уязвимость усиливает удар в 1,5 раза. Яд и Кровотечение обходят Блок. Нажмите любой значок под полоской ХП героя или врага и узнайте эффект и длительность.')
  if(!target)step.example='Здесь появятся эффекты. Например, под Слабостью вместо 8 урона вы нанесёте 6.'
  list.push(step)
 }
 const slot=s.battle.hand.findIndex(c=>['curse','status'].includes(CARDS[c.id]?.type))
 if(slot>=0||repeat){
  const step=lesson('curses',slot>=0?'.hand [data-hand="'+slot+'"]':'.hand','Проклятия и карты-помехи','Помехи от врагов и событий занимают место в руке. В конце хода «Скам» без ★ отнимет 3 ХП, «Долг трактиру» без ★ — 2. Сыграйте их, сожгите или удалите из колоды в Лавке.')
  if(slot<0)step.example='Сейчас рука чиста. Если попадётся «Скам», разыграйте его до конца хода, чтобы не потерять ХП.'
  list.push(step)
 }
 return list
}
export function tutorialPlan(page,hero,seal=false,run=null,repeat=false){
 let list=[]
 if(page==='map')list.push(
   lesson('map','.node.live','Путь по Шпилю','Нажмите на сияющий узел и двигайтесь вверх. Мечи означают бой, знак вопроса — случайную встречу.'),
   lesson('rooms','.node.live','Что взять в дорогу','В Лавке покупают карты, на Привале лечатся или улучшают карту до ★. За победу над элитой вы получите реликвию.'))
 if(page==='battle')list.push(
   lesson('intent','.foe .intent','Что сделает враг','Значок над врагом показывает его следующий ход. Увидите меч — наберите Блок на указанное число или добейте врага первым.'),
   lesson('energy','.mana, .hand','Карты и энергия','Молния показывает запас энергии, а кристалл на карте — её цену. Коснитесь карты и выберите цель или потяните карту вверх.'),
   lesson('tags','.hand, .dictionary-btn','Как работают карты и теги','Выберите карту и нажмите на лупу 🔍 или удерживайте её в руке. В Награде нажмите 🔍, в Лавке и Колоде коснитесь карты. Нажмите на тег под ней, чтобы увидеть описание и пример расчёта.'),
   ...heroLessons(hero),
   lesson('finish','.potions, .endbtn','Как закончить ход','Зелья с пояса не требуют энергии. Нажмите «Конец хода», когда готовы к атаке врагов — обычный Блок держится один раунд.'),
   ...contextLessons(run,repeat))
 if(page==='reward')list.push(lesson('reward','.reward-row','Брать ли карту?','Нажмите на карту, чтобы сразу взять её. Для осмотра нажмите 🔍 справа. Вы увидите карту крупно. Нажмите на тег под ней, чтобы узнать свойство. Можно взять одну карту или пропустить награду.'))
 if(page==='shop')list.push(lesson('shop','.store-row, [data-a^="item:"]','Первая покупка','Коснитесь карты, чтобы увидеть её крупно и сравнить с версией ★. Нажмите на тег под картой, чтобы узнать свойство. Над списком товаров можно удалить карту за монеты.'))
 if(page==='rest')list.push(lesson('rest','[data-a="rest"], [data-a="forge"]','Что выбрать у огня','Отдых вернёт здоровье, а ковка улучшит одну карту до конца похода. На этом Привале можно сделать только одно.'))
 if(seal)list.push(shard)
 return list
}
export function lessons(profile,page,hero,seal,repeat=false,run=null){
 const state=profile.tutorial,seen=state?.seen||[]
 if(!repeat&&(!state||state.skipped)){
  return page==='battle'?heroLessons(hero).filter(step=>!seen.includes(step.id)):[]
 }
 const needContext=repeat||!seen.includes('debuffs')||!seen.includes('curses')
 return tutorialPlan(page,hero,seal,needContext?run:null,repeat).filter(l=>repeat||!seen.includes(l.id))
}
export function newLevel(s){
 const n=s?.openedAscension
 if(!s?.won||s.mode!=='normal'||!n||n!==s.ascension+1||n>15)return null
 return {name:n===1?'Ознакомительный поход пройден!':'Новая вершина!',level:'Открыто Возвышение '+rank[n]+' из XV',text:trials[n]}
}

// Прямоугольники повторяют положение элементов при повороте и изменении высоты WebView.
export function coach(stage,root,profile,items,commit,legend=''){
 // Если карманник сбежал, предложений карт нет. Сохраняем урок до настоящей награды.
 items=items.filter(step=>root.querySelector(step.target))
 if(!items.length||stage.querySelector('.coach'))return
 const el=document.createElement('div')
 el.className='coach'
 el.role='dialog';el.setAttribute('aria-modal','true')
 el.setAttribute('aria-labelledby','coachTitle')
 stage.append(el)
 const active=document.activeElement
 root.inert=true
 let index=0,frame,raised
 const layout=()=>{
  if(!el.isConnected||!items[index])return
  const {left,top,width,height}=stage.getBoundingClientRect(),zones=[]
  let targets=[...root.querySelectorAll(items[index].target)]
  if(items[index].id==='seal')targets=[targets.find(t=>!t.matches('.shards'))||targets[0]]
  if(['shop','reward'].includes(items[index].id))targets=targets.slice(0,1)
  // В коротком WebView, особенно в Лавке, цель может быть за краем области прокрутки.
  for(const node of targets.filter(Boolean)){
   const strip=node.closest('.statuses')
   if(strip){
    const r=node.getBoundingClientRect(),view=strip.getBoundingClientRect()
    if(r.left<view.left||r.right>view.right)strip.scrollLeft+=r.left-view.left+(r.width-view.width)/2
   }
   const panel=node.closest('.scroll')
   if(!panel)continue
   const view=panel.getBoundingClientRect(),r=node.getBoundingClientRect()
   const dy=r.bottom>view.bottom?r.bottom-view.bottom+5:r.top<view.top?r.top-view.top-5:0
   if(dy)panel.scrollTo({top:panel.scrollTop+dy,behavior:'instant'})
  }
  for(const node of targets.filter(Boolean)){
   const r=node.getBoundingClientRect()
   const x=Math.max(2,r.left-left-4),y=Math.max(2,r.top-top-4)
   const w=Math.min(r.right-left+4,width-2)-x,h=Math.min(r.bottom-top+4,height-2)-y
   if(w>0&&h>0)zones.push({x,y,w,h})
  }
  const rectangles=zones.map(r=>'<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" rx="10"/>').join('')
  el.querySelector('svg').innerHTML='<defs><mask id="guideLight"><rect width="100%" height="100%" fill="white"/><g fill="black">'+rectangles+'</g></mask></defs><rect width="100%" height="100%" mask="url(#guideLight)" fill="#080418cf"/><g fill="none" stroke="#ffdb61" stroke-width="2">'+rectangles+'</g>'
  const box=el.querySelector('article')
  let edge=10,room=0,spot=height/2
  for(const z of [...zones.sort((a,b)=>a.y-b.y),{y:height-10,h:0}]){
   if(z.y-edge>room){room=z.y-edge;spot=edge+room/2}
   edge=Math.max(edge,z.y+z.h)
  }
  box.style.maxHeight=Math.min(height*.88,Math.max(120,room-4))+'px'
  box.style.top=Math.max(8,Math.min(height-box.offsetHeight-8,spot-box.offsetHeight/2))+'px'
 }
 function paint(){
  const {id,title,copy,example}=items[index]
  if(id==='curses'&&!example){
   // В переполненном веере соседние карты могут закрывать саму помеху.
   raised=root.querySelector(items[index].target)
   if(raised)raised.style.zIndex='30'
  }
  el.dataset.step=id
  const skipLabel=classStep(id)?'Пропустить подсказки героя':'Пропустить обучение'
  el.innerHTML='<svg aria-hidden="true"></svg><article><small>ШКОЛА ТАВЕРНЫ · '+(index+1)+' / '+items.length+'</small><h3 id="coachTitle">'+title+'</h3><p>'+copy+'</p>'+(example?'<p class="coach-example">'+example+'</p>':'')+(['rooms','map'].includes(id)?legend:'')+'<button class="goldBtn" data-a="coachNext">'+(index+1===items.length?'Понятно':'Далее')+'</button><button data-a="coachSkip">'+skipLabel+'</button></article>'
  cancelAnimationFrame(frame);layout();frame=requestAnimationFrame(layout)
  el.querySelector('button').focus({preventScroll:true})
 }
 function end(){
  observer.disconnect();cancelAnimationFrame(frame);el.remove()
  root.inert=false
  if(active?.isConnected)active.focus({preventScroll:true})
  // Урок о картах прокручивает награду вниз. Напомним о флаконе до выбора карты.
  root.querySelector('.lost-potion')?.scrollIntoView({block:'nearest',behavior:'instant'})
 }
 const observer=new ResizeObserver(layout)
 observer.observe(stage)
 el.advance=skip=>{
  if(raised){raised.style.removeProperty('z-index');raised=null}
  const {id}=items[index]
  rememberLesson(profile,id,skip)
  commit()
  index++
  if(skip){
   // Пропуск касается только одного курса, даже если на экране они идут подряд.
   items=items.slice(index).filter(step=>classStep(step.id)!==classStep(id))
   index=0
  }
  if(index===items.length)end()
  else paint()
 }
 paint()
}
