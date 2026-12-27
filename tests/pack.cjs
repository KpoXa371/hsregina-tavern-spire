const assert=require('node:assert/strict')

// Этот маршрут запускается и самостоятельно через node tests/mobile.cjs --pack-only.
module.exports=async function checkPack(open,snap){
 const {act,cardInfo,HEROES,createRun}=await import('../docs/js/engine.mjs')
 const {spirits,spiritInfo}=await import('../docs/js/pack.mjs')
 const {spiritLore}=await import('../docs/js/lore.mjs')
 const page=await open(390,844)
 const one=name=>page.locator('[data-a="'+name+'"]').first()
 const tap=name=>one(name).tap()
 const state=()=>page.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
 const run=async()=>(await state()).run
 const shot=name=>snap('pack-'+name,page)
 const settle=selector=>page.locator(selector).evaluate(el=>Promise.all(
  el.getAnimations({subtree:true}).filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime))
   .map(a=>a.finished.then(()=>null,()=>null))
 ))
 const ready=async()=>{
  await page.waitForSelector('.with-pack')
  await page.waitForFunction(()=>!document.querySelector('#game').inert)
 }
 const verifyLayout=async()=>{
  const obscured=await page.evaluate(()=>{
   const selectors='.spirit-row button,.rowplay button,.turnhead button,.intent,.creature,.actionbar button'
   return [...document.querySelectorAll(selectors)].filter(el=>{
    const r=el.getBoundingClientRect()
    return r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
     document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==el
   }).map(el=>el.dataset.a)
  })
  assert.deepEqual(obscured,[],'Перекрыта кнопка боя со Стаей')
 }
 const resolvePlay=async(action,click)=>{
  const expected=await run()
  act(expected,action)
  await click()
  await ready()
  assert.deepEqual(await run(),expected,'Состояние боя после '+JSON.stringify(action))
  return expected.battle
 }

 assert.equal(await page.locator('.hero-tabs button').count(),7)
 await tap('hero:pack')
 assert.equal(await one('hero:pack').getAttribute('aria-pressed'),'true')
 assert.match(await page.locator('.hero-details').innerText(),/Повелитель Хрипов и Стаи/)
 assert.equal(await one('relic:soulLantern').innerText(),'Фонарь Ривендера')
 await settle('.fullhero')
 await shot('home')
 await tap('starter')
 assert.equal(await page.locator('.sheet .listcard').count(),HEROES.pack.deck.length)
 await tap('back')
 await tap('normal')
 await page.waitForSelector('.cinema')
 await settle('.cinema')
 await shot('intro')
 await tap('skip');await tap('node:a1f1x0');await ready()
 const profile=await state(),s=profile.run,b=s.battle
 assert.equal(s.hero,'pack')
 assert.deepEqual(b.pack.map(d=>d.kind),['wolf'])
 assert.equal(await page.locator('.spirit-slot:disabled').count(),3)
 assert.equal(await page.locator('.beast-hp').innerText(),String(spirits.wolf.hp))
 await settle('.hand')
 await shot('first')

 // Готовим один воспроизводимый ход. Самих духов призывают обычные карты интерфейса.
 // Хрип Волка заденет первую цель, а Хрип Феникса добьёт второго противника.
 const card=(id,i)=>({id,uid:i+21,gold:false})
 Object.assign(b,{
  energy:5,nextUid:40,hand:['leapSpirit','ashBird','boneBear','falseDeath','feastSpirit'].map(card),
  // Два прыжка после настойки поднимают ХП Феникса до 9. Удар на 10 проверит ещё и остаток в Блок.
  enemies:['goblin','barrel'].map((id,i)=>({id,hp:i?spirits.phoenix.power+1:190,maxHp:i?38:190,step:0,phase:1,scale:i?1:1.4,block:0,status:{}}))
 })
 b.draw.push(card('echoAltar',8),card('rebirth',7),card('rakingClaw',6))
 s.potions=['rivender']
 await page.evaluate(a=>{localStorage['spire.game.v2.guest']=JSON.stringify(a)},profile)
 await page.reload();await ready()
 for(let i=0;i<3;i++){
  await tap('select:0')
  await resolvePlay({type:'play',index:0},()=>tap('cast'))
 }
 const full=(await run()).battle
 assert.deepEqual(full.pack.map(d=>d.kind),['wolf','frog','phoenix','bear'])
 assert.deepEqual(await page.locator('.beast-hp').allTextContents(),full.pack.map(d=>String(d.hp)))
 assert.equal(await page.locator('.spirit-slot[data-spirit]>svg').count(),4)
 assert.equal(await one('spirit:2').locator('.beast-reborn').count(),1)
 await shot('battle');await verifyLayout()
 for(const [width,height] of [[340,640],[440,850]]){
  await page.setViewportSize({width,height})
  await shot('battle-'+width);await verifyLayout()
 }
 await page.setViewportSize({width:390,height:844})
 await tap('spirit:2')
 assert.equal(await page.locator('.sheet h2').last().innerText(),spirits.phoenix.name)
 assert.match(await page.locator('.spirit-card').innerText(),/Перерождение/)
 assert((await page.locator('.sheet').last().innerText()).includes(spiritInfo(full,full.pack[2])))
 await shot('detail');await tap('back')
 await tap('dictionary')
 assert.match(await page.locator('.live-terms').innerText(),/Стая духов/)
 for(const id of ['pack','rattle','reborn','rattleEcho']){
  assert.equal(await page.locator('details[data-key="'+id+'"]').count(),1)
 }
 await page.locator('.lookup input').fill('Эхо Хрипов')
 await page.locator('details[data-key="rattleEcho"] summary').tap()
 await shot('dictionary');await tap('back')

 // Выбираем Ложную смерть, переключаем цель с Волка на Прыгуна, подтверждаем кнопкой.
 await tap('select:0')
 assert.equal(await page.locator('.spirit-slot.choose').count(),4)
 await tap('spirit:1')
 assert.equal(await page.locator('.spirit-slot.picked').getAttribute('data-slot'),'1')
 assert.match(await page.locator('.actionbar strong').innerText(),/Прыгун/)
 assert.equal(await page.locator('.preview-strip').count(),0)
 await shot('select');await verifyLayout()
 const afterJump=await resolvePlay({type:'play',index:0,spirit:1},()=>tap('cast'))
 assert.equal(afterJump.rattles,1);assert.equal(afterJump.pack[2].jumps,1)
 assert.equal(afterJump.block,4)
 assert.equal(afterJump.pack[2].hp,full.pack[2].hp+spirits.frog.power)

 // Реальное касание CDP. При переносе с Волка на Феникса меняется прогноз по второй цели.
 const cdp=await page.context().newCDPSession(page)
 const center=async name=>{
  const r=await one(name).boundingBox()
  return {x:r.x+r.width/2,y:r.y+r.height/2}
 }
 const touch=(type,pos)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pos?[{...pos,id:1}]:[]})
 const from=await center('select:0')
 await touch('touchStart',from)
 await touch('touchMove',{x:from.x,y:from.y-70})
 await touch('touchMove',await center('spirit:0'))
 await page.waitForSelector('[data-slot="0"].picked')
 assert.equal(await page.locator('#foe1 .lethal').count(),0)
 await touch('touchMove',await center('spirit:2'))
 await page.waitForSelector('[data-slot="2"].picked')
 await page.waitForSelector('#foe1 .lethal')
 assert.match(await page.locator('#foe1 .lethal').innerText(),/ДОБИВАНИЕ/)
 assert.equal(await page.locator('.bfx-guide').count(),1)
 await shot('lethal')
 const reborn=await resolvePlay({type:'play',index:0,spirit:2},()=>touch('touchEnd'))
 assert.equal(reborn.pack[2].sid,full.pack[2].sid)
 assert.equal(reborn.pack[2].hp,1);assert.equal(reborn.pack[2].reborn,false)
 assert.equal(reborn.enemies[1].hp,0)
 assert.equal(await one('spirit:2').locator('.beast-reborn').count(),0)
 assert.equal(await one('spirit:2').locator('.beast-hp').innerText(),'1')
 assert.equal(await page.locator('.foe').count(),1)
 const saved=await run()
 await page.reload();await ready()
 assert.deepEqual(await run(),saved)
 const claw=cardInfo(reborn.hand[0],saved)
 assert.equal(await one('select:0').locator('.card-desc').textContent(),claw.desc)
 assert.equal(await one('select:0').locator('.live-num.up').count(),1)
 await shot('reborn')

 await tap('potion:0')
 const brew=await resolvePlay({type:'potion',index:0},()=>tap('use:0'))
 assert.equal(brew.pack.length,4)
 assert(brew.pack.slice(-2).every(d=>d.reborn))
 assert.equal(brew.status.spiritBrew,1)
 assert.match(await page.locator('.spirit-stats').innerText(),/×2/)
 await shot('brew')
 const next=await resolvePlay({type:'end'},()=>tap('end'))
 assert.equal(next.turn,2)
 assert(!next.status.spiritBrew)
 assert(!next.pack.some(d=>d.sid===reborn.pack[2].sid),'Феникс должен перехватить удар лишь один раз после Перерождения')
 assert.equal((await run()).hp,s.hp)
 assert.deepEqual(new Set((await state()).story.spirits),new Set(Object.keys(spirits)))
 await tap('pause');await tap('codex');await tap('codextab:spirits')
 const book=await page.locator('.sheet').last().innerText()
 assert.match(book,/Открыто 4 из 4/)
 for(const id in spirits){
  assert(book.includes(spirits[id].name))
  assert(book.includes(spiritLore[id]))
 }
 await shot('codex')
 // На реальном маршруте из симулятора останавливаемся за одно действие до победы.
 const {secretSeeds}=await import('./secret-seeds.mjs')
 const {decideSecret}=await import('./simulate_balance.mjs')
 const {storyState,track}=await import('../docs/js/story.mjs')
 const {createHash}=require('node:crypto')
 const data=await state(),story=storyState()
 const seed=createHash('sha256').update('tavern-test-'+secretSeeds.pack).digest('hex')
 const journey=createRun({hero:'pack',date:data.date,mode:'normal',runId:'12'.repeat(16),seed})
 journey.startedAt=Date.now()-840000
 story.seen.push('prologue')
 track(story,journey,null)
 for(let i=0;i<5500;i++){
  assert.notEqual(journey.phase,'result')
  story.current=null
  const previous={act:journey.act,phase:journey.phase,bosses:journey.stats.bosses}
  const move=decideSecret(journey)
  if(journey.act===4&&journey.phase==='battle'){
   const next=structuredClone(journey)
   act(next,move)
   if(next.trueEnding)break
  }
  act(journey,move)
  track(story,journey,previous,move)
 }
 assert.equal(journey.act,4)
 const last=decideSecret(journey)
 assert.ok(['end','play'].includes(last.type))
 data.run=journey
 data.story={...story,spirits:data.story.spirits}
 await page.evaluate(a=>{localStorage['spire.game.v2.guest']=JSON.stringify(a)},data)
 await page.reload();await ready()
 await page.waitForFunction(()=>!document.querySelector('.dealt-back'))
 await shot('archon')
 if(last.type==='end')await tap('end')
 else{
  const v=cardInfo(journey.battle.hand[last.index],journey)
  await tap('select:'+last.index)
  // «Погребальный костёр» должен взорвать того же духа, что и в симуляции.
  if(v.spirit){
   const slot=last.spirit??0
   await tap('spirit:'+slot)
   assert(await one('spirit:'+slot).evaluate(el=>el.classList.contains('picked')))
  }
  await tap(v.target?'target:'+last.target:'cast')
 }
 await page.waitForSelector('.cinema')
 assert.equal((await run()).trueEnding,true)
 await tap('skip');await page.waitForSelector('.cinema')
 await tap('skip');await page.waitForSelector('.outcome-pose')
 await shot('victory')
 const download=page.waitForEvent('download')
 await tap('download')
 const file=await download
 const target=(process.env.SPIRE_SHOTS||'.tmp')+'/pack-card.png'
 await file.saveAs(target)
 const png=require('node:fs').readFileSync(target)
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1080,1350])
 assert.equal((await state()).profile.heroAscension.pack,1)
 await page.close()
}
