import test from 'node:test'
import assert from 'node:assert/strict'
import {tutorialPlan,lessons,newLevel} from '../docs/js/tutorial.mjs'
import {heroIds,rank,trials} from '../docs/js/limits.mjs'
import {record} from '../docs/js/records.mjs'
import {createRun} from '../docs/js/engine.mjs'

const ids=items=>items.map(step=>step.id)
const tip={keeper:/Триплет/i,chrono:/молни/i,alchemist:/Кровавый самоцвет/i,mech:/Магнетизм/i,pack:/Хрип/i,pirate:/Дублон/i}
test('Уроки для карты, боя и комнат подсвечивают конкретные элементы экрана',()=>{
 for(const [page,list] of Object.entries({
  map:['map','rooms'],battle:['intent','energy','tags','hero','finish'],reward:['reward'],shop:['shop'],rest:['rest'],
  event:[],home:[],scene:[],result:[],accessory:[]
 })){
  const steps=tutorialPlan(page,'keeper')
  assert.deepEqual(ids(steps),list)
  for(const step of steps){
   assert(step.title.trim()&&step.copy.trim()&&step.target.trim())
   assert(step.copy.length<=190,step.id)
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
 }
 const player={tutorial:{seen:['intent','energy','tags'],skipped:false}}
 assert.deepEqual(ids(lessons(player,'battle','keeper')),['hero','finish'])
 assert.ok(ids(lessons(player,'battle','keeper',false,true)).includes('tags'))
})
test('Каждому герою объясняется его собственный приём',()=>{
 const texts=new Set()
 for(const hero of heroIds){
  const help=tutorialPlan('battle',hero).find(v=>v.id==='hero')
  assert.match(help.copy,tip[hero])
  assert.equal(help.target,hero==='pack'?'.spirit-row':'.mechanic')
  texts.add(help.copy)
 }
 assert.equal(texts.size,heroIds.length)
})
test('Возобновление без повторов, единая подсказка о печати, пропуск и ручной повтор',()=>{
 const profile={tutorial:{seen:['intent','hero','shop','seal'],skipped:false}}
 assert.deepEqual(ids(lessons(profile,'battle','pack')),['energy','tags','finish'])
 assert.deepEqual(ids(lessons(profile,'shop','pack',true)),[])
 assert.deepEqual(ids(lessons(profile,'rest','pack',true)),['rest'])
 assert.deepEqual(ids(lessons(profile,'map','pack',true)),['map','rooms'])
 profile.tutorial.skipped=true
 for(const existing of [profile,{runs:17}]){
  assert.deepEqual(lessons(existing,'battle','pirate'),[])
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
