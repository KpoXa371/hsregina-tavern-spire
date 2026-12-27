import test from 'node:test'
import assert from 'node:assert/strict'
import {heroLessons,tutorialPlan,lessons,newLevel,restartTutorial,rememberLesson} from '../docs/js/tutorial.mjs'
import {heroBuilds} from '../docs/js/synergy.mjs'
import {heroGuides,heroBuildTips} from '../docs/js/hero-guide.mjs'
import {heroIds,rank,trials} from '../docs/js/limits.mjs'
import {record} from '../docs/js/records.mjs'
import {act,available,createRun} from '../docs/js/engine.mjs'

const ids=items=>items.map(step=>step.id)
const classSteps=hero=>[1,2,3].map(n=>'hero:'+hero+':'+n)
const tip={keeper:/Триплет/i,chrono:/молни/i,alchemist:/Кровавый самоцвет/i,mech:/Магнетизм/i,pack:/Хрип/i,pirate:/Дублон/i,dragon:/Дыхани/i}
test('Уроки для карты, боя и комнат подсвечивают конкретные элементы экрана',()=>{
 for(const [page,list] of Object.entries({
  map:['map','rooms'],battle:['intent','energy','tags',...classSteps('keeper'),'finish'],reward:['reward'],shop:['shop'],rest:['rest'],
  event:[],home:[],scene:[],result:[],accessory:[]
 })){
  const steps=tutorialPlan(page,'keeper')
  assert.deepEqual(ids(steps),list)
  for(const step of steps){
   assert(step.title.trim()&&step.copy.trim()&&step.target.trim())
   assert(step.copy.length<=(step.id.startsWith('hero:')?235:190),step.id)
  }
  if(['map','rest','shop'].includes(page))assert.deepEqual(ids(tutorialPlan(page,'keeper',true)),[...list,'seal'])
 }
})
test('Осмотр карт и свойства объясняются в бою, при выборе награды и в Лавке',()=>{
 for(const hero of heroIds){
  const step=tutorialPlan('battle',hero).find(v=>v.id==='tags')
  assert.equal(step.title,'Как работают карты и теги')
  assert.equal(step.target,'.hand, .dictionary-btn')
  for(const key of ['лупу','удерживайте','Награде','Лавке','Колоде','тег','пример расчёта'])assert.ok(step.copy.includes(key),key)
 }
 for(const page of ['reward','shop']){
  const [step]=tutorialPlan(page,'keeper')
  assert.match(step.copy,/на карту|Коснитесь карты/i)
  assert.match(step.copy,/увеличить|крупно/)
  assert.match(step.copy,/на тег под/i)
  if(page==='reward'){
   assert.match(step.copy,/сразу взять/)
   assert.match(step.copy,/🔍 справа/)
  }
 }
 const player={tutorial:{seen:['intent','energy','tags'],skipped:false}}
 assert.deepEqual(ids(lessons(player,'battle','keeper')),[...classSteps('keeper'),'finish'])
 assert.ok(ids(lessons(player,'battle','keeper',false,true)).includes('tags'))
})
function teachingFight(){
 const s=createRun({hero:'keeper',seed:'guide-411',runId:'guide',date:'2026-03-19'})
 act(s,{type:'node',id:available(s)[0].id})
 s.battle.status={str:1}
 s.battle.enemies=[{id:'goblin',hp:50,maxHp:50,status:{},step:0,scale:1,phase:1,block:0}]
 return s
}
const taught=()=>({tutorial:{seen:ids(tutorialPlan('battle','keeper')),skipped:false}})
const contextual=(s,profile=taught(),manual=false)=>lessons(profile,'battle',s.hero,false,manual,s)
test('Первый дебафф на герое или живой цели подсвечивает его значок. Усиление не запускает урок',()=>{
 const s=teachingFight()
 assert.deepEqual(contextual(s),[])
 for(const key of ['weak','vuln','poison','bleed']){
  for(const [actor,prefix] of [[s.battle,'.player'],[s.battle.enemies[0],'#foe0']]){
   actor.status[key]=2
   const snapshot=structuredClone(s)
   const [step]=contextual(s)
   assert.deepEqual(s,snapshot)
   assert.equal(step.id,'debuffs')
   assert.equal(step.title,'Баффы и дебаффы')
   assert.equal(step.target,prefix+' .status[data-a="status:'+key+'"]')
   for(const phrase of ['Слабость','25%','Уязвимость','1,5 раза','Яд','Кровотечение','Блок','любой значок под полоской ХП героя или врага','эффект и длительность'])assert(step.copy.includes(phrase),phrase)
   assert(step.copy.length<=190)
   delete actor.status[key]
  }
 }
 Object.assign(s.battle.enemies[0],{hp:0,status:{weak:1}})
 assert.deepEqual(contextual(s),[])
})
test('Урок видит намерение и вторую часть приёма. Пропущенный ход и обычный бафф не считаются',()=>{
 const s=teachingFight()
 const e=s.battle.enemies[0]
 for(const [id,step] of [['slime',0],['boar',0],['rat',2]]){
  Object.assign(e,{id,step})
  assert.equal(contextual(s)[0].target,'#foe0 .intent')
 }
 e.id='keeperVoid';e.step=0
 assert.deepEqual(contextual(s),[])
 s.ascension=4
 assert.equal(contextual(s)[0].target,'#foe0 .intent')
 s.battle.skip=1
 assert.deepEqual(contextual(s),[])
 s.battle.skip=0;e.id='baron'
 assert.deepEqual(contextual(s),[])
})
test('Ручной повтор показывает примеры обоих уроков даже без помех в бою',()=>{
 const s=teachingFight()
 assert.deepEqual(contextual(s),[])
 const [debuff,curse]=contextual(s,taught(),true).slice(-2)
 assert.equal(debuff.target,'.player .statuses')
 assert.equal(curse.target,'.hand')
 assert.match(debuff.example,/8 урона.+6/)
 assert.match(curse.example,/Скам/)
})
test('Проклятия и статусы запускают урок только в руке. Учитываются пропуск, повтор и перезагрузка',()=>{
 const s=teachingFight(),profile=taught()
 s.battle.discard.push({id:'scam'})
 assert.deepEqual(contextual(s),[])
 for(const id of ['scam','debt','blank','frostbite','crownBurden']){
  s.battle.hand[2]={id}
  const [step]=contextual(s)
  assert.equal(step.id,'curses')
  assert.equal(step.title,'Проклятия и карты-помехи')
  assert.equal(step.target,'.hand [data-hand="2"]')
  for(const phrase of ['врагов','событий','руке','3 ХП','Долг трактиру','2','Лавке','сожгите'])assert(step.copy.includes(phrase),phrase)
  assert(step.copy.length<=190)
 }
 s.battle.status.weak=1
 assert.deepEqual(ids(contextual(s,profile)),['debuffs','curses'])
 profile.tutorial.seen.push('debuffs')
 assert.deepEqual(ids(contextual(s,JSON.parse(JSON.stringify(profile)))),['curses'])
 profile.tutorial.seen.push('curses')
 assert.deepEqual(contextual(s,profile),[])
 profile.tutorial.skipped=true
 assert.deepEqual(contextual(s,profile),[])
 assert.deepEqual(ids(contextual(s,profile,true)).slice(-2),['debuffs','curses'])
})
test('У каждого героя три собственных шага и привязка к элементам боевого поля',()=>{
 const texts=new Set()
 for(const hero of heroIds){
  const steps=heroLessons(hero)
  assert.deepEqual(ids(steps),classSteps(hero))
  assert.deepEqual(tutorialPlan('battle',hero).slice(3,6),steps)
  assert.match(steps.map(v=>v.copy).join(' '),tip[hero])
  for(const [index,{id,...step}] of steps.entries()){
   assert.deepEqual(step,heroGuides[hero].steps[index])
   assert(step.target.trim()&&step.title.trim()&&step.copy.trim()&&step.copy.length<=235,id)
   texts.add(step.copy)
  }
 }
 assert.equal(texts.size,heroIds.length*3)
})
test('Памятки семи героев объясняют защиту, ресурс, тактику и все 35 ветки',()=>{
 assert.deepEqual(Object.keys(heroGuides).sort(),[...heroIds].sort())
 const covered=new Set()
 for(const hero of heroIds){
  const guide=heroGuides[hero]
  for(const key of ['defense','resource','tip']){
   assert.ok(guide[key].trim().length>40,hero+' '+key)
   assert.doesNotMatch(guide[key],/undefined|NaN|\.{2}/)
  }
  assert.equal(heroBuilds[hero].length,5)
  for(const key of heroBuilds[hero]){
   assert.ok(heroBuildTips[key].trim().length>20,key)
   covered.add(key)
  }
 }
 assert.equal(covered.size,35)
 assert.deepEqual([...covered].sort(),Object.keys(heroBuildTips).sort())
})
test('Пропуски общего курса и подсказок героя независимы, шаги сохраняются раздельно',()=>{
 const p={tutorial:{seen:['rooms'],skipped:false}}
 rememberLesson(p,'hero:keeper:1')
 const restored=JSON.parse(JSON.stringify(p))
 assert.deepEqual(ids(lessons(restored,'battle','keeper')),['intent','energy','tags',...classSteps('keeper').slice(1),'finish'])
 rememberLesson(restored,'hero:keeper:2',true)
 assert.equal(restored.tutorial.skipped,false)
 assert.deepEqual(ids(lessons(restored,'battle','keeper')),['intent','energy','tags','finish'])
 assert.deepEqual(ids(lessons(restored,'battle','chrono')),ids(tutorialPlan('battle','chrono')))
 rememberLesson(restored,'intent',true)
 assert(restored.tutorial.skipped)
 assert.deepEqual(ids(lessons(restored,'battle','chrono')),classSteps('chrono'))
 for(const key of classSteps('chrono'))rememberLesson(restored,key)
 assert.deepEqual(lessons(restored,'battle','chrono'),[])
 assert.deepEqual(ids(lessons(restored,'battle','pack')),classSteps('pack'))
 const before=structuredClone(restored)
 for(const {id} of heroLessons('chrono'))rememberLesson(restored,id)
 assert.deepEqual(restored,before)
 restartTutorial(restored)
 assert.deepEqual(restored.tutorial,{seen:[...classSteps('keeper'),...classSteps('chrono')],skipped:false})
 assert.deepEqual(ids(lessons(restored,'battle','chrono')),['intent','energy','tags','finish'])
 assert.deepEqual(ids(lessons(restored,'battle','chrono',false,true)),ids(tutorialPlan('battle','chrono')))
})
test('После Хранительницы пять новых классов по очереди показывают только свои уроки',()=>{
 for(const skipped of [false,true]){
  let profile={tutorial:{seen:['hero'],skipped}}
  for(const step of lessons(profile,'battle','keeper'))rememberLesson(profile,step.id)
  for(const hero of ['pack','mech','pirate','chrono','alchemist']){
   profile=JSON.parse(JSON.stringify(profile))
   const pending=lessons(profile,'battle',hero)
   assert.deepEqual(ids(pending),classSteps(hero))
   for(const step of pending)rememberLesson(profile,step.id)
   assert.deepEqual(lessons(profile,'battle',hero),[])
   assert.deepEqual(lessons(profile,'battle','keeper'),[])
  }
 }
})
test('Старый профиль без обучения получает только свой класс и не начинает общий курс',()=>{
 const p={runs:31}
 assert.deepEqual(lessons(p,'map','mech'),[])
 assert.deepEqual(ids(lessons(p,'battle','mech')),classSteps('mech'))
 assert.equal(p.tutorial,undefined)
 rememberLesson(p,'hero:mech:1',true)
 assert.deepEqual(p.tutorial,{seen:classSteps('mech'),skipped:true})
 assert.deepEqual(lessons(p,'battle','mech'),[])
 assert.deepEqual(lessons(p,'reward','mech'),[])
 assert.deepEqual(ids(lessons(p,'battle','pirate')),classSteps('pirate'))
})
test('Возобновление без повторов, единая подсказка о печати, пропуск и ручной повтор',()=>{
 const profile={tutorial:{seen:['intent','hero','shop','seal'],skipped:false}}
 assert.deepEqual(ids(lessons(profile,'battle','pack')),['energy','tags',...classSteps('pack'),'finish'])
 assert.deepEqual(ids(lessons(profile,'shop','pack',true)),[])
 assert.deepEqual(ids(lessons(profile,'rest','pack',true)),['rest'])
 assert.deepEqual(ids(lessons(profile,'map','pack',true)),['map','rooms'])
 profile.tutorial.skipped=true
 for(const existing of [profile,{runs:17}]){
  assert.deepEqual(ids(lessons(existing,'battle','pirate')),classSteps('pirate'))
  assert.deepEqual(lessons(existing,'battle','pirate',false,true),tutorialPlan('battle','pirate'))
 }
})
const profile=()=>({runs:0,wins:0,best:0,cards:[],achievements:[],unlocks:[]})
function victory(hero,ascension,mode='normal'){
 const s=createRun({mode,hero,ascension,seed:'guide-'+hero,date:'2026-03-19',runId:'level-'+ascension})
 return {...s,won:true,phase:'result',totalFloor:45,act:3}
}
test('I–XV показываются при первом открытии с точным правилом и переключают только своего героя',()=>{
 for(const hero of heroIds){
  const p=profile()
  for(let n=1;n<=15;n++){
   const run=victory(hero,n-1)
   record(p,run,1000)
   const notice=newLevel(run)
   assert.equal(notice.name,n===1?'Ознакомительный поход пройден!':'Новая вершина!')
   assert.equal(notice.level,'Открыто Возвышение '+rank[n]+' из XV')
   assert.equal(notice.text,trials[n])
   assert.equal(p.selectedAscension[hero],n)
   assert.equal(p.heroAscension[hero],n)
   for(const other of heroIds.filter(id=>id!==hero))assert.equal(p.heroAscension[other],0)
   const replay=victory(hero,n-1)
   record(p,replay,1500)
   assert.equal(newLevel(replay),null)
  }
  const summit=victory(hero,15)
  record(p,summit,2000)
  assert.equal(newLevel(summit),null)
  assert.equal(p.selectedAscension[hero],15)
 }
})
test('Нет ложного уведомления в старом сохранении, после поражения, в ежедневном забеге или при неверной ступени',()=>{
 const p=profile()
 const daily=victory('keeper',0,'daily')
 const loss={...victory('mech',0),won:false}
 for(const s of [daily,loss]){
  record(p,s,400)
  assert.equal(p.heroAscension[s.hero],0)
  assert.equal(newLevel(s),null)
 }
 for(const s of [null,victory('keeper',0),{...daily,openedAscension:1},{...loss,openedAscension:1},
    {...victory('pack',4),openedAscension:2},{...victory('pack',15),openedAscension:16}])assert.equal(newLevel(s),null)
})
