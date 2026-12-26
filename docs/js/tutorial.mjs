import {rank,trials} from './limits.mjs'

const lesson=(id,target,title,copy)=>({id,target,title,copy})
const heroes={
 keeper:'Три метки на одноимённых картах дают золотую копию с двойным эффектом. Первый Триплет за бой ещё и защитит от удара.',
 chrono:'Каждая третья карта вызывает молнию. Разыграйте после неё платный навык или талант бесплатно до конца хода.',
 alchemist:'За каждую третью карту, кроме Самоцветов, проклятий и статусов, вы получаете Кровавый самоцвет. Он бесплатно усиливает атаки и защиту до конца боя.',
 mech:'Дроны действуют в конце хода. Магнетизм усиливает всю орбиту и даёт Божественный щит.',
 pack:'Передний дух принимает урон вместо вас, а при гибели срабатывает его Хрип. Нажмите на духа, чтобы узнать подробности.',
 pirate:'Атаки приносят боевые Дублоны. Потратьте четыре на усиления или Контрабанду, и пушки автоматически ударят по всем врагам.'
}
const shard=lesson('seal','.shardshop, .node.live.elite, .shards','Осколок Печати','Три осколка открывают тайного босса. За один поход соберите их на Привале, в Лавке и в бою с усиленной элитой.')
export function tutorialPlan(page,hero,seal=false){
 let list=[]
 if(page==='map')list.push(
   lesson('map','.node.live','Путь по Шпилю','Нажмите на сияющий узел и двигайтесь вверх. Мечи означают бой, знак вопроса — случайную встречу.'),
   lesson('rooms','.node.live','Что взять в дорогу','В Лавке покупают карты, на Привале лечатся или улучшают карту до ★. За победу над элитой вы получите реликвию.'))
 if(page==='battle')list.push(
   lesson('intent','.foe .intent','Что сделает враг','Значок над врагом показывает его следующий ход. Увидите меч — наберите Блок на указанное число или добейте врага первым.'),
   lesson('energy','.mana, .hand','Карты и энергия','Молния показывает запас энергии, а кристалл на карте — её цену. Коснитесь карты и выберите цель или потяните карту вверх.'),
   lesson('tags','.hand, .dictionary-btn','Как работают карты и теги','Выберите карту и нажмите на лупу 🔍 или удерживайте карту в руке. В Награде, Лавке и Колоде просто коснитесь карты. Нажмите на тег под ней, чтобы увидеть описание и пример расчёта.'),
   lesson('hero',hero==='pack'?'.spirit-row':'.mechanic','Приём героя',heroes[hero]),
   lesson('finish','.potions, .endbtn','Как закончить ход','Зелья с пояса не требуют энергии. Нажмите «Конец хода», когда готовы к атаке врагов — обычный Блок держится один раунд.'))
 if(page==='reward')list.push(lesson('reward','[data-a^="offer:"]','Брать ли карту?','Нажмите на карту, чтобы увеличить её, а на тег под ней — чтобы узнать свойство. Можно взять одну карту или пропустить награду. В небольшой колоде нужные карты приходят чаще.'))
 if(page==='shop')list.push(lesson('shop','.store-row, [data-a^="item:"]','Первая покупка','Коснитесь карты, чтобы увидеть её крупно и сравнить с версией ★. Нажмите на тег под картой, чтобы узнать свойство. Над списком товаров можно удалить карту за монеты.'))
 if(page==='rest')list.push(lesson('rest','[data-a="rest"], [data-a="forge"]','Что выбрать у огня','Отдых вернёт здоровье, а ковка улучшит одну карту до конца похода. На этом Привале можно сделать только одно.'))
 if(seal)list.push(shard)
 return list
}
export function lessons(profile,page,hero,seal,repeat=false){
 const state=profile.tutorial
 if(!repeat&&(!state||state.skipped))return []
 return tutorialPlan(page,hero,seal).filter(l=>repeat||!state.seen.includes(l.id))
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
 let index=0,frame
 const layout=()=>{
  if(!el.isConnected||!items[index])return
  const {left,top,width,height}=stage.getBoundingClientRect(),zones=[]
  let targets=[...root.querySelectorAll(items[index].target)]
  if(items[index].id==='seal')targets=[targets.find(t=>!t.matches('.shards'))||targets[0]]
  if(['shop','reward'].includes(items[index].id))targets=targets.slice(0,1)
  // В коротком WebView, особенно в Лавке, цель может быть за краем области прокрутки.
  for(const node of targets.filter(Boolean)){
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
  box.style.top=Math.max(8,Math.min(height-box.offsetHeight-8,spot-box.offsetHeight/2))+'px'
 }
 function paint(){
  const {id,title,copy}=items[index]
  el.dataset.step=id
  el.innerHTML='<svg aria-hidden="true"></svg><article><small>ШКОЛА ТАВЕРНЫ · '+(index+1)+' / '+items.length+'</small><h3 id="coachTitle">'+title+'</h3><p>'+copy+'</p>'+(['rooms','map'].includes(id)?legend:'')+'<button class="goldBtn" data-a="coachNext">'+(index+1===items.length?'Понятно':'Далее')+'</button><button data-a="coachSkip">Пропустить обучение</button></article>'
  cancelAnimationFrame(frame);layout();frame=requestAnimationFrame(layout)
  el.querySelector('button').focus({preventScroll:true})
 }
 function end(){
  observer.disconnect();cancelAnimationFrame(frame);el.remove()
  root.inert=false
  if(active?.isConnected)active.focus({preventScroll:true})
 }
 const observer=new ResizeObserver(layout)
 observer.observe(stage)
 el.advance=skip=>{
  const state=profile.tutorial
  if(skip)state.skipped=true
  else if(!state.seen.includes(items[index].id))state.seen.push(items[index].id)
  commit()
  if(skip||++index===items.length)end()
  else paint()
 }
 paint()
}
