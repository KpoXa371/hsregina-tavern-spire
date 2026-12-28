const assert=require('node:assert/strict')
module.exports=async function checkScenes(open,snap){
 const {createRun,act,available,cardInfo,CARDS,EVENTS}=await import('../docs/js/engine.mjs')
 const {buildEffects}=await import('../docs/js/builds.mjs')
 const {builds}=await import('../docs/js/arsenal.mjs')
 const p=await open(390,844)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
 const shot=name=>snap('v36-'+name,p)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const load=async(run,selector='.battle')=>{
  await p.evaluate(run=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=run;profile.story.current=null;localStorage[key]=JSON.stringify(profile)
  },run)
  await p.reload();await p.waitForSelector(selector)
  await p.evaluate(()=>document.fonts.ready)
 }
 await tap('codex');await tap('codextab:builds')
 assert.equal(await p.locator('.build-link').count(),Object.keys(builds).length)
 await shot('builds')
 await tap('build:foundry')
 assert.equal(await p.locator('#branch option').count(),Object.keys(builds).length+1)
 await shot('foundry')
 for(const build in builds){
   await p.selectOption('#branch',build)
   assert.equal(await p.locator('.listcard').count(),Object.values(CARDS).filter(c=>c.build===build).length)
 }
 await p.selectOption('#branch',Object.keys(builds).find(k=>CARDS.twinSpirit.build===k))
 await tap('info:twinSpirit');await shot('upgrade')
 await tap('back');await tap('back');await tap('back')
 const start=hero=>createRun({hero,seed:'scene-36',runId:'03'.repeat(16),date:'2026-07-12'})
 const event=start('keeper');event.phase='event';event.event={id:'auction',outcome:null}
 await load(event,'.comic-event')
 assert.equal(await p.locator('.comic-event :is(image,.comic-counter,.comic-mascot,.balloon,.counter-wood,.counter-item)').count(),0)
 await shot('auction')
 await tap('choose:0');await p.waitForSelector('.event-loot');await p.waitForTimeout(500);await shot('loot')
 assert((await read()).event.loot.length>0)
 for(const id of ['frog','mirrorHall','snowglobe','firebird']){
   const s=start('keeper');s.phase='event';s.act=EVENTS[id].act;s.event={id,outcome:null}
   await load(s,'.comic-event');await shot(id)
 }
 await p.emulateMedia({reducedMotion:'reduce'})
 const {fifthTerms,fifthCards}=await import('../docs/js/fifth.mjs')
 const {expansionCards,expansionCommons}=await import('../docs/js/expansion.mjs')
 const {cards59,commons59}=await import('../docs/js/cards-v59.mjs')
 // У новых веток имена карт и их эффектов различаются. Проверяем и Словарь, и сами карты.
 const direct=Object.keys(buildEffects).filter(id=>CARDS[id])
 const fifth=fifthCards.flatMap(([, ,branch])=>branch.map(([id])=>id))
 const murlocs=Object.keys(CARDS).filter(id=>CARDS[id].hero==='murloc')
 const dragons=Object.keys(CARDS).filter(id=>CARDS[id].hero==='dragon')
 const added=[...expansionCards,...cards59].flatMap(([,,branch])=>branch.map(([id])=>id))
 added.push(...[...expansionCommons,...commons59].map(([id])=>id))
 assert.equal(direct.length,54)
 assert.equal(fifth.length,36)
 assert.equal(dragons.length,66)
 assert.equal(murlocs.length,72)
 assert.equal(new Set(added).size,231)
 assert.deepEqual(Object.keys(buildEffects).filter(id=>!CARDS[id]).sort(),
   ['mixture','overheat','tavernLevel',...fifthTerms.map(([id])=>id)].sort())
 const cards=[...new Set([...direct,...fifth,...dragons,...murlocs,...added])]
 const owner=id=>CARDS[id].hero==='all'?'keeper':CARDS[id].hero
 function fight(hero,ids){
   const s=start(hero)
   act(s,{type:'node',id:available(s)[0].id})
   const b=s.battle
   Object.assign(b,{energy:12,hand:ids.map((id,i)=>({id,uid:45+i,gold:false})),nextUid:60})
   b.enemies[0].hp=b.enemies[0].maxHp=500
   Object.assign(b.status,{str:3,dex:2})
   return s
 }
 const touch=await p.context().newCDPSession(p)
 const point=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 const trail=fight('pack',['leapSpirit','marshTrail','guard'])
 act(trail,{type:'play',index:0})
 trail.battle.enemies.push(structuredClone(trail.battle.enemies[0]))
 const expected=structuredClone(trail)
 act(expected,{type:'play',index:0,spirit:1,target:1})
 for(const gesture of ['tap','drag']){
   await load(trail)
   await tap('select:0');await tap('spirit:1')
   await p.waitForSelector('.spirit-slot.picked[data-slot="1"]')
   assert.match(await p.locator('.targetprompt').innerText(),/духа и врага/i)
   if(gesture==='tap')await tap('target:1')
   else{
     const hand=await p.locator('[data-hand="0"]').boundingBox()
     const foe=await p.locator('[data-a="target:1"]').boundingBox()
     await point('touchStart',hand.x+hand.width/2,hand.y+hand.height/2)
     await point('touchMove',foe.x+foe.width/2,foe.y+foe.height/2)
     await p.waitForSelector('.aim-message[data-focus="1"]')
     assert.match(await p.locator('.aim-message strong').innerText(),/Прыгун/i)
     await point('touchEnd')
   }
   await p.waitForFunction(()=>!document.querySelector('#game').inert)
   const played=await read()
   assert.equal(played.stats.cardsPlayed,expected.stats.cardsPlayed,'Тропа по кочкам · '+gesture)
   assert.deepEqual(played.battle.enemies.map(e=>e.hp),expected.battle.enemies.map(e=>e.hp))
   assert.deepEqual(played.battle.pack.map(d=>d.reborn),[false,true])
 }
 const overflow=[]
 for(const width of [390,340]){
   await p.setViewportSize({width,height:width===390?844:690})
   for(const hero of new Set(cards.map(owner))){
     const group=cards.filter(id=>owner(id)===hero)
     for(let i=0;i<group.length;i+=5){
       const ids=group.slice(i,i+5)
       const run=fight(hero,ids)
       if(width===340)run.battle.hand.forEach(c=>c.gold=true)
       await load(run)
       const layout=await p.locator('.inhand').evaluateAll(all=>all.map(card=>{
         const t=card.querySelector('.card-desc')
         return {width:t.clientWidth,height:t.clientHeight,need:t.scrollHeight,name:card.querySelector('.card-title').textContent,text:t.textContent}
       }))
       assert.equal(layout.length,ids.length)
       overflow.push(...layout.filter(x=>x.need>x.height+1).map(x=>({...x,screen:width})))
       if(width===390&&i===0)await shot('hand-'+hero)
     }
   }
 }
 assert.deepEqual(overflow,[],'Переполнение эффектов '+JSON.stringify(overflow))
 await p.setViewportSize({width:390,height:844})
 const cast=async(i,choice)=>{
   await tap('select:'+i);await tap('cast')
   if(choice!=null)await tap('chooseCard:'+choice+':')
   await p.waitForFunction(()=>!document.querySelector('#game').inert)
 }
 await load(fight('keeper',['signetMark','tapUp','guard','houseDraft','doubleWall']))
 await tap('select:0');await tap('cast');await shot('stamp');await tap('chooseCard:1:')
 assert.equal((await read()).battle.triplets.guard,2)
 await cast(0)
 await tap('select:1');await tap('cast');await shot('house');await tap('chooseCard:1:')
 assert((await read()).battle.hand.some(c=>c.temp&&c.freeTurn===1))
 await load(fight('chrono',['fuelBolt','scam','circuitRun','thunderCoil','dueNow']))
 await cast(0,0);assert((await read()).battle.exhaust.some(c=>c.id==='scam'))
 await load(fight('alchemist',['retort','nightBrew','venomSpine','thornLash','rubySalvo']))
 await tap('select:0');await tap('cast');await shot('mixture');await tap('chooseCard:1:')
 assert((await read()).battle.enemies[0].status.poison>=4)
 await load(fight('mech',['kilnDrone','moduleFusion','gearTracks','scrapJet','flagCarrier']))
 await cast(0);await cast(0)
 assert((await read()).battle.drones[0].mega)
 await tap('dictionary');await shot('dictionary')
 assert((await p.locator('.sheet').textContent()).includes('Перегрев'))
 await tap('back')
 await load(fight('pack',['leapSpirit','twinSpirit','stampede','sunriseFang','secondSpring']))
 await cast(0);await cast(0)
 assert((await read()).battle.pack[0].fused)
 await shot('gold-beast')
 await tap('spirit:0');await shot('spirit-info')
 // Проверяем обе подписи на настоящем экране боя, затем держим палец на поле дольше долгого тапа.
 await p.emulateMedia({reducedMotion:'no-preference'})
 const den=fight('pack',['goldDen','leapSpirit','twinSpirit','stampede','secondSpring'])
 const full=cardInfo(den.battle.hand[0],den).desc
 const checkDenText=async name=>{
   await snap('v4-gold-den-'+name,p)
   const layout=await p.locator('.actionbar .action-text').evaluate(el=>{
     const bar=el.closest('.actionbar').getBoundingClientRect(), r=el.getBoundingClientRect()
     return {text:el.textContent,height:el.clientHeight,need:el.scrollHeight,
       visible:Math.max(0,Math.min(innerHeight,bar.bottom,r.bottom)-Math.max(0,bar.top,r.top)),
       width:el.clientWidth,needWidth:el.scrollWidth}
   })
   assert.equal(layout.text,full)
   assert(layout.height>0&&layout.visible>=layout.need-1&&layout.width>=layout.needWidth-1,name+' '+JSON.stringify(layout))
 }
 await load(den)
 await p.waitForFunction(()=>!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
 await tap('select:0')
 await checkDenText('selected')
 const box=await p.locator('[data-hand="0"]').boundingBox()
 const x=box.x+box.width/2,y=box.y+box.height/2
 await point('touchStart',x,y)
 await point('touchMove',x,y-32)
 await point('touchMove',195,380)
 await p.waitForSelector('.aim-message[data-tip="Отпустите, чтобы сыграть"]')
 await p.waitForTimeout(170)
 await checkDenText('drag')
 assert.equal((await read()).battle.block,den.battle.block)
 await p.evaluate(()=>{
   window.denFlash=new Promise(resolve=>{
     document.addEventListener('animationstart',e=>{
       if(e.target.matches('.spirit-row.den-flash'))resolve(e.animationName)
     })
   })
 })
 await point('touchEnd')
 await touch.detach()
 assert.equal((await read()).battle.block,den.battle.block+14) // 12 Блока и 2 Укрепления в этой руке
 assert.equal(await p.evaluate(()=>Promise.race([window.denFlash,new Promise(r=>setTimeout(()=>r(null),1000))])),'denBloom')
 await p.waitForTimeout(115) // Снимаем пик свечения, а не первый прозрачный кадр.
 await p.screenshot({path:(process.env.SPIRE_SHOTS||'.tmp')+'/v4-gold-den-flash.png'})
 await p.waitForSelector('.spirit-row.den-lit')
 const after=await read()
 assert.equal(Number(await p.locator('.self .barblock').textContent()),after.battle.block)
 assert.equal(after.battle.status.goldDen,2)
 assert.equal(after.stats.cardsPlayed,den.stats.cardsPlayed+1)
 await snap('v4-gold-den-played',p)
 await p.close()
}
