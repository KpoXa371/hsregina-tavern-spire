const assert=require('node:assert/strict')

module.exports=async function checkGuide(open,snap){
 const {createRun,makeMap,act,available}=await import('../docs/js/engine.mjs')
 const {tutorialPlan,heroLessons}=await import('../docs/js/tutorial.mjs')
 const {heroGuides}=await import('../docs/js/hero-guide.mjs')
 const {terms}=await import('../docs/js/glossary.mjs')
 const {builds}=await import('../docs/js/arsenal.mjs')
 const {heroIds,trials,rank}=await import('../docs/js/limits.mjs')
 const ids=steps=>steps.map(step=>step.id)
 const personal=new Map()
 for(const hero of heroIds){
  const steps=heroLessons(hero)
  assert.equal(steps.length,3,hero)
  for(const [index,step] of steps.entries()){
   assert.equal(step.id,'hero:'+hero+':'+(index+1))
   const guide=heroGuides[hero].steps[index]
   for(const field of ['title','copy','target'])assert.equal(step[field],guide[field],step.id)
   personal.set(step.id,step)
  }
 }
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
  const step=personal.get(id)
  if(pic)await snap(step?'v412-guide-'+pic.replaceAll(':','-'):'v40-guide-'+pic,p)
  const state=await p.locator('.coach').evaluate((el,selector)=>{
   const box=el.querySelector('article'),r=box.getBoundingClientRect()
   const zones=[...el.querySelectorAll(':scope>svg>g>rect')].map(e=>e.getBoundingClientRect())
   const targets=selector?[...document.getElementById('game').querySelectorAll(selector)].map(e=>e.getBoundingClientRect()):[]
   return {
    heightOK:box.clientHeight+1>=box.scrollHeight,
    aligned:targets.length===zones.length&&targets.every((t,i)=>{
     const z=zones[i]
     return t.width>0&&t.height>0&&z.left>=0&&z.top>=0&&z.right<=innerWidth&&z.bottom<=innerHeight&&
       Math.abs(z.left-Math.max(2,t.left-4))<2&&Math.abs(z.right-Math.min(innerWidth-2,t.right+4))<2&&
       Math.abs(z.top-Math.max(2,t.top-4))<2&&Math.abs(z.bottom-Math.min(innerHeight-2,t.bottom+4))<2
    }),
    inert:document.getElementById('game').inert,
    visible:r.left>=0&&r.right<=window.innerWidth&&r.top>=0&&r.bottom<=window.innerHeight,
    clipped:box.clientWidth+1<box.scrollWidth,
    count:zones.length,
    overlap:zones.some(z=>z.bottom>r.top+1&&z.top<r.bottom-1&&z.left<r.right&&z.right>r.left)
   }
  },step?.target)
  assert(state.inert&&state.visible&&!state.clipped&&!state.overlap&&state.count>0,id+' '+JSON.stringify(state))
  if(['rest','energy','tags'].includes(id))assert.equal(state.count,2,id)
  if(id==='finish')assert.equal(state.count,1)
  if(['map','rooms'].includes(id)){
   assert.equal(state.count,await p.locator('.node.live').count())
   assert.equal(await p.locator('.coach-key svg').count(),id==='rooms'?5:0)
  }
  if(step){
   assert(state.aligned&&state.heightOK,id+' '+JSON.stringify(state))
   assert.equal(await p.locator('.coach #coachTitle').textContent(),step.title)
   assert.equal(await p.locator('.coach p').first().textContent(),step.copy)
  }
  assert.equal(await find('coachSkip').innerText(),step?'Пропустить подсказки героя':'Пропустить обучение')
 }
 const next=()=>tap('coachNext')
 const guided=async id=>{await check(id);await next()}
 const repeatHero=async hero=>{
  const before=await read()
  assert.equal(before.run.hero,hero)
  await p.locator('.battle .mechanic').tap()
  await p.locator('.hero-manual').waitFor()
  await tap('showHeroSteps')
  for(const {id} of heroLessons(hero)){
   await check(id,false)
   await next()
  }
  await ready('.battle')
  const after=await read()
  assert.deepEqual(after.profile.tutorial,before.profile.tutorial)
  assert.deepEqual(after.run,before.run)
 }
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
  await ready('.node.live')
  assert.deepEqual((await read()).profile.tutorial.seen,['map'])
  await tap('node:a1f1x0')
  const keeperIds=ids(heroLessons('keeper'))
  const basic=['intent','energy','finish']
  assert.deepEqual(ids(tutorialPlan('battle','keeper')),basic)
  for(const [index,id] of basic.entries()){
   await check(id)
   assert((await p.locator('.coach small').textContent()).endsWith((index+1)+' / 3'))
   await next()
  }
  await ready('.battle')
  assert.equal((await read()).run.hero,'keeper')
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
  assert.equal(first.epoch,'v5.3-clean')
  assert.deepEqual(first.run,before)
  assert.equal(first.run.stats.cardsPlayed,0)
  assert.equal(first.run.battle.turn,1)
  await finishFight(first)
  await guided('reward')
  await ready('.prize')
  const prize=(await read()).run
  assert.equal(await p.locator('.prize [data-a^="claim:"]').count(),prize.reward.cards.length)
  assert.equal(await p.locator('.prize [data-a^="offer:"]').count(),prize.reward.cards.length)
  await tap('offer:0')
  assert.equal(await find('take:0').innerText(),'Взять в колоду')
  await inspectTags(false,'reward-card')
  assert.deepEqual((await read()).run,prize)
  await p.reload()
  await ready('.prize')
  await tap('claim:0')
  await guided('rooms')
  await ready('.node.live')
  assert.deepEqual((await read()).run.deck.at(-1),prize.reward.cards[0])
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
  assert.deepEqual(visit.profile.tutorial.seen,['map',...basic,'reward','rooms','shop','seal','rest'])
  // После Лавки и Привала номер этажа меняется, число проведённых боёв остаётся прежним.
  const second=structuredClone(visit)
  act(second.run,{type:'rest'})
  const node=available(second.run)[0]
  node.type='fight'
  act(second.run,{type:'node',id:node.id})
  assert.equal(second.run.stats.fights,1)
  second.run.battle.enemies=[{id:'goblin',hp:50,maxHp:50,status:{},step:0,scale:1,phase:1,block:0}]
  await load(second)
  await guided(keeperIds[0])
  await p.reload()
  await ready('.battle')
  await load(visit)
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
  for(const id of ['bounty','broadside','boarding','flagship','blackMark']){
   await p.locator('#branch').selectOption(id)
   const copy=await p.locator('.build-picker + p').innerText()
   assert(copy.length>30&&!copy.includes('undefined'),id)
   plans.add(copy)
   if(id==='bounty')await snap('v401-pirate-collection',p)
  }
  assert.equal(plans.size,5)
  await tap('back')
  await tap('help')
  assert.match(await p.locator('.sheet-body').innerText(),/нажмите на любой тег/i)
  await tap('learn')
  assert.equal(await p.locator('.sheet h2').textContent(),'Обучение включено')
  await tap('back');await tap('resume')
  await check('rooms',false)
  assert.deepEqual((await read()).profile.tutorial,{seen:[],skipped:false})
  await tap('coachSkip')
  await ready('.node.live')
  const saved=await read()
  {
   // Уроки появляются в уже идущем бою после розыгрыша и при следующей раздаче.
   const run=createRun({mode:'normal',hero:'keeper',seed:'guide-411',date:'2026-03-19',runId:'context'})
   act(run,{type:'node',id:'a1f1x0'})
   const b=run.battle,seen=ids(tutorialPlan('battle',run.hero,false,null,true))
   run.stats.fights=4
   b.enemies=[{id:'goblin',hp:50,maxHp:50,status:{},step:0,scale:1,phase:1,block:0}]
   b.hand[0].id='shout'
   b.draw.at(-2).id='scam'
   const tutorial={seen,skipped:false}
   await load({...saved,run,profile:{...saved.profile,tutorial}})
   await ready('.battle')
   await tap('select:0');await tap('target:0')
   await check('debuffs','411-debuffs')
   await next()
   await p.locator('#foe0 [data-a="status:weak"]').tap()
   assert.match(await p.locator('.status-time').innerText(),/2 хода/)
   await tap('back')
   await tap('end')
   await check('curses','411-curses')
   assert.equal((await read()).run.battle.hand[1].id,'scam')
   assert.equal(await p.locator('.hand [data-hand="1"]').evaluate(e=>e.style.zIndex),'30')
   await next()
   await ready('.battle')
   assert.equal(await p.locator('.hand [data-hand="1"]').evaluate(e=>e.style.zIndex),'')
   const after=await read()
   assert.deepEqual(after.profile.tutorial.seen,[...seen,'debuffs','curses'])
   await p.reload()
   await ready('.battle')
   await tap('sound');await tap('learn')
   for(const id of [...seen,'debuffs','curses']){await check(id,false);await next()}
   await ready('.battle')
   assert.deepEqual((await read()).run,after.run)
   // Если эффекты ещё не наложены, подсвечиваем именно опасное намерение.
   run.battle.enemies[0].id='slime'
   await load({...saved,run,profile:{...saved.profile,tutorial}})
   await check('debuffs','411-intent')
   await tap('coachSkip')
   await ready('.battle')
   run.battle.enemies[0].id='goblin'
   await load({...saved,run,profile:{...saved.profile,tutorial:{seen:keeperIds,skipped:true}}})
   await ready('.battle')
   await tap('help');await tap('learn')
   for(const id of seen){await check(id,false);await next()}
   for(const id of ['debuffs','curses']){
    await check(id,'411-manual-'+id)
    assert.match(await p.locator('.coach-example').innerText(),id==='debuffs'?/8 урона.+6/:/Скам/)
    await next()
   }
   await ready('.battle')
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  // Старый общий урок hero не должен блокировать три новых. Пропуск только
  // класса оставляет общие подсказки, включая следующий шаг, включёнными.
  const lessonRun=second.run
  const legacy=[...basic,'tags','hero']
  lessonRun.battle.status.weak=1
  await load({...saved,run:lessonRun,profile:{...saved.profile,tutorial:{seen:legacy,skipped:false}}})
  await check(keeperIds[0],false)
  await tap('coachSkip')
  await check('debuffs',false)
  const skippedClass=(await read()).profile.tutorial
  assert.equal(skippedClass.skipped,false)
  for(const id of [...legacy,...keeperIds])assert(skippedClass.seen.includes(id),id)
  await next()
  await ready('.battle')
  await p.reload()
  await ready('.battle')
  await repeatHero('keeper')

  // Один профиль меняет всех восьмерых героев через меню игры. После
  // пропуска общих подсказок знакомство с новым героем остаётся доступным.
  await load({...saved,run:lessonRun,profile:{...saved.profile,runs:1,tutorial:{seen:['hero'],skipped:true}}})
  const newBattle=async hero=>{
   await tap('pause');await tap('home')
   await tap('hero:'+hero);await tap('new');await tap('normal')
   await p.waitForSelector('.node.live, [data-a="skip"]')
   if(await find('skip').count())await tap('skip')
   await ready('.node.live')
   await tap('node:a1f1x0')
  }
  const watched=[]
  for(const hero of heroIds){
   if(hero!=='keeper')await newBattle(hero)
   const steps=heroLessons(hero)
   for(const [index,step] of steps.entries()){
    await check(step.id,hero==='keeper'?false:step.id)
    assert.equal((await read()).run.hero,hero)
    await next()
    watched.push(step.id)
    await ready('.battle')
    if(index<2){
     await p.reload()
     await ready('.battle')
     assert.equal(await p.locator('.coach').count(),0)
     const data=await read()
     data.run.stats.fights++
     await load(data)
    }
   }
   await ready('.battle')
   const current=await read()
   assert.equal(current.profile.tutorial.skipped,true)
   assert.deepEqual(current.profile.tutorial.seen.filter(id=>id.startsWith('hero:')),watched)
   assert.equal(current.run.stats.cardsPlayed,hero==='keeper'?lessonRun.stats.cardsPlayed:0)
   assert.equal(current.run.battle.turn,1)
   await p.reload()
   await ready('.battle')
   assert.equal(await p.locator('.coach').count(),0)
   await repeatHero(hero)
  }
  assert.equal(watched.length,3*heroIds.length)
  await newBattle('keeper')
  await ready('.battle')
  assert.equal(await p.locator('.coach').count(),0)
  await tap('help');await tap('learn')
  await check('intent',false)
  await tap('coachSkip')
  await check(keeperIds[0],false)
  await tap('coachSkip')
  await ready('.battle')
  assert.deepEqual((await read()).profile.tutorial.seen.filter(id=>id.startsWith('hero:')),watched)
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
