const assert=require('node:assert/strict')

module.exports=async function checkGuide(open,snap){
 const {createRun,makeMap,act}=await import('../docs/js/engine.mjs')
 const {tutorialPlan}=await import('../docs/js/tutorial.mjs')
 const {terms}=await import('../docs/js/glossary.mjs')
 const {builds}=await import('../docs/js/arsenal.mjs')
 const {heroIds,trials,rank}=await import('../docs/js/limits.mjs')
 const p=await open(390,844,true,false,true)
 const find=cmd=>p.locator('[data-a="'+cmd+'"]').first()
 const tap=cmd=>find(cmd).tap()
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
 const ready=selector=>p.waitForFunction(selector=>document.querySelector(selector)&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'),selector)
 const load=async data=>{
  await p.evaluate(v=>localStorage['spire.game.v2.guest']=JSON.stringify(v),data)
  await p.reload()
 }
 const check=async(id,pic=id)=>{
  await p.waitForSelector('.coach[data-step="'+id+'"]')
  if(pic)await snap('v40-guide-'+pic,p)
  const state=await p.locator('.coach').evaluate(el=>{
   const box=el.querySelector('article'),r=box.getBoundingClientRect()
   const zones=[...el.querySelectorAll(':scope>svg>g>rect')].map(e=>e.getBoundingClientRect())
   return {
    inert:document.getElementById('game').inert,
    visible:r.left>=0&&r.right<=window.innerWidth&&r.top>=0&&r.bottom<=window.innerHeight,
    clipped:box.clientWidth+1<box.scrollWidth,
    count:zones.length,
    overlap:zones.some(z=>z.bottom>r.top+1&&z.top<r.bottom-1&&z.left<r.right&&z.right>r.left)
   }
  })
  assert(state.inert&&state.visible&&!state.clipped&&!state.overlap&&state.count>0,id+' '+JSON.stringify(state))
  if(['finish','rest','energy','tags'].includes(id))assert.equal(state.count,2,id)
  if(['map','rooms'].includes(id)){
   assert.equal(state.count,await p.locator('.node.live').count())
   assert.equal(await p.locator('.coach-key svg').count(),5)
  }
  assert.equal(await find('coachSkip').innerText(),'Пропустить обучение')
 }
 const next=()=>tap('coachNext')
 const guided=async id=>{await check(id);await next()}
 const inspectTags=async (first=false,picture='')=>{
  const sheet=p.locator('.sheet.cardinfo')
  await sheet.waitFor()
  const caption=sheet.locator('.tag-caption')
  assert.match(await caption.innerText(),/Нажмите на тег/)
  const chips=sheet.locator('.tag-caption + .tags .tag'),tag=chips.first()
  assert.equal(await sheet.locator('.tag-hint').count(),first?1:0)
  if(first)assert(await tag.evaluate(el=>el.classList.contains('tag-hint')))
  const key=(await tag.getAttribute('data-a')).split(':')[1]
  assert.equal(await tag.getAttribute('aria-expanded'),'false')
  if(picture)await snap('v401-'+picture,p)
  await tag.tap()
  const copy=sheet.locator('.inline-help .term-copy')
  assert.equal(await tag.getAttribute('aria-expanded'),'true')
  assert.equal(await sheet.locator('.tag-hint').count(),0)
  assert.equal(await copy.locator('p').textContent(),terms[key].desc)
  assert.equal(await copy.locator('div').textContent(),terms[key].example)
  if(first)await snap('v401-tag-example',p)
  await tag.tap()
  assert.equal(await copy.count(),0)
  assert.equal(await tag.getAttribute('aria-expanded'),'false')
  await tap('back')
 }
 const finishFight=async data=>{
  // Только финальный удар. Состояние, эффекты, экран наград и запись победы обрабатывает игра.
  const b=data.run.battle
  b.enemies.splice(1)
  Object.assign(b.enemies[0],{hp:1,phase:b.type==='boss'?2:1,status:{},block:0})
  b.hand[0].id='strike'
  await load(data)
  await ready('.battle')
  await tap('select:0')
  await tap('target:0')
 }
 try{
  // Новичок начинает настоящий поход. Выход из приложения между уроками.
  await tap('normal')
  await tap('skip')
  await guided('map')
  await p.reload()
  await guided('rooms')
  await ready('.node.live')
  assert.deepEqual((await read()).profile.tutorial.seen,['map','rooms'])
  await tap('node:a1f1x0')
  for(const id of ['intent','energy','tags','hero','finish'])await guided(id)
  await ready('.battle')
  // Словарь и просмотр карты используют одни и те же теги, но подсветка нужна только на карте.
  await tap('dictionary')
  assert.equal(await p.locator('.dictionary .tag-hint').count(),0)
  await tap('back')
  const before=(await read()).run
  await tap('select:0')
  assert.equal(await find('zoom').innerText(),'Осмотр')
  await snap('v401-zoom',p)
  await tap('zoom')
  await inspectTags(true,'first-card')
  assert.equal((await read()).profile.cardTagHintSeen,true)
  await tap('cancel')
  await p.reload()
  await ready('.battle')
  // Реальный долгий контакт в веере не должен разыграть карту.
  const finger=await p.context().newCDPSession(p)
  const box=await p.locator('.hand [data-hand]').last().boundingBox()
  await finger.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]})
  await p.waitForSelector('.cardinfo')
  await finger.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await finger.detach()
  await inspectTags()
  await tap('deck')
  await tap('look:deck:0')
  await inspectTags()
  await tap('back')
  const first=await read()
  assert.equal(first.epoch,'v4.0-clean')
  assert.deepEqual(first.run,before)
  assert.equal(first.run.stats.cardsPlayed,0)
  assert.equal(first.run.battle.turn,1)
  await finishFight(first)
  await guided('reward')
  await ready('.prize')
  await tap('offer:0')
  await inspectTags(false,'reward-card')
  await p.reload()
  await ready('.prize')
  await tap('leave')
  await tap('node:a1f2x0')
  await check('shop')
  await p.setViewportSize({width:340,height:640})
  await check('shop','shop340')
  await p.setViewportSize({width:390,height:844})
  await next()
  await guided('seal')
  await ready('.shop')
  const gold=(await read()).run.gold
  await p.locator('.store-row .store-item').first().tap()
  await inspectTags(false,'shop-card')
  assert.equal((await read()).run.gold,gold)
  await p.reload()
  await ready('.shop')
  await tap('leave')
  await tap('node:a1f3x0')
  await guided('rest')
  await ready('.campfire')
  const visit=await read()
  assert.deepEqual(visit.profile.tutorial.seen,['map','rooms','intent','energy','tags','hero','finish','reward','shop','seal','rest'])
  await p.reload()
  await ready('.campfire')
  // Возврат к обучению через настройки. Пропуск сохраняется и при перезагрузке.
  await tap('sound');await tap('learn')
  await check('rest',false)
  await tap('coachSkip')
  await ready('.campfire')
  assert((await read()).profile.tutorial.skipped)
  await p.reload()
  await ready('.campfire')
  await tap('shard')
  await ready('.node.live')
  await tap('pause');await tap('home')
  await tap('collection')
  assert.equal(await p.locator('#branch option').first().innerText(),'Все сборки · '+Object.keys(builds).length)
  const plans=new Set()
  for(const id of ['bounty','broadside','boarding','flagship']){
   await p.locator('#branch').selectOption(id)
   const copy=await p.locator('.build-picker + p').innerText()
   assert(copy.length>30&&!copy.includes('undefined'),id)
   plans.add(copy)
   if(id==='bounty')await snap('v401-pirate-collection',p)
  }
  assert.equal(plans.size,4)
  await tap('back')
  await tap('help')
  assert.match(await p.locator('.sheet-body').innerText(),/нажмите на любой тег/i)
  await tap('learn')
  assert.equal(await p.locator('.sheet h2').textContent(),'Обучение включено')
  await tap('back');await tap('resume')
  await check('map',false)
  assert.deepEqual((await read()).profile.tutorial,{seen:[],skipped:false})
  await tap('coachSkip')
  await ready('.node.live')
  await p.emulateMedia({reducedMotion:'reduce'})
  const saved=await read()
  // Персональная подсказка и рамка каждого героя, включая отдельный ряд духов.
  for(const hero of heroIds){
   const run=createRun({mode:'normal',hero,seed:'guide-hero',date:'2026-03-19',runId:'guide-'+hero})
   act(run,{type:'node',id:'a1f1x0'})
   const tutorial={seen:['map','rooms','intent','energy','tags'],skipped:false}
   await load({...saved,run,profile:{...saved.profile,tutorial}})
   await check('hero',hero==='keeper'?false:hero)
   assert.equal(await p.locator('.coach p').innerText(),tutorialPlan('battle',hero).find(step=>step.id==='hero').copy)
   await tap('coachSkip')
   await ready('.battle')
   assert((await read()).profile.tutorial.skipped)
  }
  await tap('help');await tap('learn')
  await check('intent',false)
  await tap('coachSkip')
  await ready('.battle')
  // Победы на 0 и XIV открывают I и XV с автопереходом в меню героя.
  for(const n of [1,15]){
   const ascension=n-1
   const run=createRun({mode:'normal',hero:'keeper',seed:'guide-win',date:'2026-03-19',runId:'rise-'+n,ascension})
   run.act=3;run.floor=14;run.totalFloor=44
   makeMap(run)
   run.path=[run.map.find(v=>v.y===14).id]
   act(run,{type:'node',id:run.map.at(-1).id})
   const data=await read()
   data.story.auto=false
   data.profile.heroAscension.keeper=ascension
   data.profile.selectedAscension.keeper=ascension
   await finishFight({...data,run})
   await tap('skip');await tap('skip')
   await ready('.rise-toast')
   assert.equal(await p.locator('.rise-toast b').textContent(),'Открыто Возвышение '+rank[n]+' из XV')
   assert.equal(await p.locator('.rise-toast small').textContent(),trials[n])
   await snap('v40-rise-'+rank[n],p)
   await tap('home')
   assert.equal(await p.locator('.ladder b').innerText(),'Возвышение '+rank[n])
   await tap('levels')
   assert.equal(await p.locator('.level-picker .active').innerText(),rank[n])
   assert.equal(await p.locator('.level-notes .current span').innerText(),trials[n])
   await tap('back')
  }
 }finally{await p.close()}
}
