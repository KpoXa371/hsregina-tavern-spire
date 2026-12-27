const assert=require('node:assert/strict')

module.exports=async function checkForge(open,snap){
 const {createRun,cardInfo,available}=await import('../docs/js/engine.mjs')
 const {terms}=await import('../docs/js/glossary.mjs')
 const key='spire.game.v2.guest'
 const p=await open(390,844)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
 const read=()=>p.evaluate(k=>JSON.parse(localStorage[k]).run,key)
 const restore=async s=>{
  await p.evaluate(([key,run])=>{
   const profile=JSON.parse(localStorage[key])
   profile.run=run
   profile.story.current=null
   profile.profile.tutorial={seen:[],skipped:true}
   localStorage[key]=JSON.stringify(profile)
   localStorage['spire.music']='0'
   localStorage['spire.effects']='80'
   localStorage['spire.muted']='0'
  },[key,s])
  await p.reload()
  await p.waitForSelector('#stage[data-page="'+s.phase+'"]')
 }
 const run=createRun({hero:'keeper',seed:'forge',date:'2026-12-27',runId:'forge'})
 run.path=['a1f1x0','a1f2x0']
 run.history=run.path.map(id=>({id,type:run.map.find(n=>n.id===id).type}))
 run.floor=run.totalFloor=2
 const node=available(run).find(n=>n.type==='rest')
 assert(node)
 const i=run.deck.findIndex(c=>c.id==='toast')
 const base=cardInfo(run.deck[i]),gold=cardInfo({...run.deck[i],gold:true})
 const openSmith=async()=>{
  await restore(run)
  await tap('node:'+node.id)
  await p.waitForSelector('.campfire')
  assert.equal(await p.locator('.camp-lines b').first().textContent(),'Леди HSRegina')
  await tap('forge')
  await tap('smith:deck:'+i)
  const panel=p.locator('.smith-preview')
  assert.equal(await panel.locator('.pip').textContent(),String(base.cost))
  assert.equal(await panel.locator('.card-desc').textContent(),base.desc)
  assert.equal(await panel.locator('.smith-change p').textContent(),gold.desc)
  assert.match(await panel.locator('.smith-change').textContent(),/2 → 1 эн/)
  assert.equal((await read()).deck[i].gold,false)
 }
 const scene=p.locator('.forge-stage')
 const proceed=scene.locator('button.goldBtn.forge-continue')
 const checkWaiting=async()=>{
  await checkGold()
  assert.equal(await scene.locator('canvas').count(),0,'После разлёта искр холст освобождён')
  assert(await scene.evaluate(el=>{
   const calm=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.hasAttribute('data-power-saving')
   const glow=getComputedStyle(el.querySelector('.forge-work'),'::before').animationName
   return glow===(calm?'none':'forge-warmth')
  }),'Пульсация свечения отключается при экономии заряда и при ограничении движения')
  assert(await scene.evaluate(el=>{
   const rect=sel=>el.querySelector(sel).getBoundingClientRect()
   const button=rect('.forge-continue'),anvil=rect('.forge-anvil'),card=rect('.forge-result .card')
   return button.top>=anvil.bottom-1&&button.top>=card.bottom&&button.height>=40&&
    button.left>=0&&button.right<=innerWidth&&button.bottom<=innerHeight+1&&
    el.querySelector('.forge-continue').contains(document.elementFromPoint(button.left+button.width/2,button.top+button.height/2))
  }),'Под наковальней видна доступная кнопка в пределах экрана')
  assert(await p.locator('#game').evaluate(el=>el.inert))
 }
 const checkRoute=async()=>{
  await scene.waitFor({state:'detached'})
  await p.waitForSelector('.node.live')
  assert.equal(await p.locator('#game').evaluate(el=>el.inert),false)
  assert.equal(await p.locator('#overlay.open').count(),0)
  await saved()
 }
 const saved=async()=>{
  const after=await read()
  assert.equal(after.phase,'map')
  const expected=structuredClone(run.deck)
  expected[i].gold=true
  assert.deepEqual(after.deck,expected)
  assert.equal(after.path.at(-1),node.id)
 }
 const checkGold=async()=>{
  assert(await proceed.isVisible())
  assert.equal(await proceed.innerText(),'Продолжить')
  assert.equal(await scene.getByText('Коснитесь экрана, чтобы пропустить').isVisible(),false)
  const card=scene.locator('.forge-result .card.full.golden')
  assert.equal(await card.locator('.card-title').textContent(),gold.name+' ★')
  assert.equal(await card.locator('.pip').textContent(),String(gold.cost))
  assert.equal(await card.locator('.card-desc').textContent(),gold.desc)
  assert.equal(await card.locator('.card-foil').count(),1)
  assert.equal(await scene.locator('.forge-title').textContent(),'Улучшено!')
  assert(await card.evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.left>=0&&r.right<=innerWidth&&r.top>0&&r.bottom<innerHeight&&
    getComputedStyle(el.parentElement).opacity==='1'&&el.scrollHeight<=el.clientHeight+1
  }))
 }
 try{
  await p.addInitScript(()=>{
   window.anvilNotes=[]
   window.pulses=[]
   window.Telegram={WebApp:{
    ready(){},expand(){},isVersionAtLeast:v=>v==='6.1',
    setHeaderColor(){},setBackgroundColor(){},
    BackButton:{
     onClick(cb){window.forgeBack=cb},
     show(){window.backShown=true},hide(){window.backShown=false}
    },
    HapticFeedback:{
     impactOccurred:kind=>pulses.push(kind),
     notificationOccurred:kind=>pulses.push(kind)
    }
   }}
   const notes=AudioParam.prototype.setValueAtTime
   AudioParam.prototype.setValueAtTime=function(n,t){
    if([1162*1.18,1162*1.32,1162,659.26].includes(n))window.anvilNotes.push([n,performance.now()])
    return notes.call(this,n,t)
   }
  })
  // Здесь используется обычный Web Audio, а часы фиксируют отдельные кадры.
  for(const w of [390,340]){
   await p.setViewportSize({width:w,height:w===390?844:740})
   await openSmith()
   if(w===340)await p.evaluate(()=>document.documentElement.setAttribute('data-power-saving',''))
   await snap('v51-preview-'+w,p)
   if(w===390)await p.clock.install({time:new Date()})
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1500)))
   await tap('improve:'+i)
   await p.clock.runFor(250)
   assert.equal(await proceed.isVisible(),false)
   assert(await scene.getByText('Коснитесь экрана, чтобы пропустить').isVisible())
   assert.deepEqual(await p.evaluate(()=>pulses),['medium'])
   await saved()
   assert.equal(await scene.locator('.forge-raw .card:not(.golden) .card-desc').innerText(),base.desc)
   const hammer=scene.locator('.way-hammer')
   assert(await hammer.isVisible())
   const x=async()=>hammer.evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m41)
   assert(await x()>0)
   await snap('v51-right-'+w,p)
   await p.clock.runFor(309)
   assert(await x()<0)
   assert.deepEqual(await p.evaluate(()=>pulses),['medium','medium'])
   await snap('v51-left-'+w,p)
   await p.clock.runFor(335)
   assert(await hammer.evaluate(el=>{
    const mid=el.parentElement.getBoundingClientRect()
    const head=el.querySelector('svg path:nth-of-type(3)').getBoundingClientRect()
    return Math.abs(head.x+head.width/2-(mid.x+mid.width/2))<12
   }))
   assert.deepEqual(await p.evaluate(()=>pulses),['medium','medium','heavy'])
   await snap('v51-center-'+w,p)
   await p.clock.runFor(120)
   assert.match(await scene.locator('.forge-raw').evaluate(e=>e.style.clipPath),/^polygon/)
   assert.equal(await scene.locator('.forge-result').evaluate(e=>e.style.opacity),'0')
   await snap('v51-sparks-'+w,p)
   await p.clock.runFor(390)
   await checkGold()
   await snap('v51-gold-'+w,p)
   assert.deepEqual(await p.evaluate(()=>pulses),['medium','medium','heavy','success'])
   // Старый таймер и его резервный обработчик уже давно истекли.
   await p.clock.runFor(8000)
   await checkWaiting()
   await snap('forge-wait-'+w,p)
   await proceed.tap()
   await p.clock.resume()
   await checkRoute()
   const notes=await p.evaluate(()=>window.anvilNotes)
   assert.deepEqual(notes.map(n=>n[0]),[1162*1.18,1162*1.32,1162,659.26])
   for(const [j,gap] of [310,330,385].entries())assert(Math.abs(notes[j+1][1]-notes[j][1]-gap)<18)

   // Пропуск посреди серии гасит звон. Один настоящий тап с последующим
   // синтетическим click раскрывает карту и не закрывает её тем же жестом.
   await openSmith()
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1500)))
   await tap('improve:'+i)
   await p.clock.runFor(266)
   await scene.tap()
   await checkWaiting()
   await p.clock.runFor(5500)
   await checkWaiting()
   assert.deepEqual(await p.evaluate(()=>pulses),['medium'])
   assert.deepEqual(await p.evaluate(()=>anvilNotes.map(n=>n[0])),[1162*1.18])
   await scene.tap({position:{x:16,y:24}})
   await p.clock.resume()
   await checkRoute()
  }
  await p.evaluate(k=>{
   const profile=JSON.parse(localStorage[k])
   profile.profile.haptics=false
   localStorage[k]=JSON.stringify(profile)
  },key)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.setViewportSize({width:340,height:640})
  await openSmith()
  await tap('improve:'+i)
  assert.equal(await scene.locator('canvas,.way-hammer,.forge-flash').count(),0)
  await p.waitForSelector('.forge-stage.forged')
  await p.waitForTimeout(95)
  await checkWaiting()
  await scene.click()
  await checkRoute()
  assert.deepEqual(await p.evaluate(()=>anvilNotes.map(n=>n[0])),[1162*1.18,1162*1.32,1162,659.26])
  assert.deepEqual(await p.evaluate(()=>pulses),[])

  // Проверяем также удержание клавиши и системную кнопку Telegram.
  for(const key of ['Enter','Space','Escape','BackButton']){
   await openSmith()
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1500)))
   await tap('improve:'+i)
   if(key==='Enter'){
    await p.keyboard.down('Enter')
    await p.keyboard.down('Enter')
    await p.keyboard.up('Enter')
   }
   await p.clock.runFor(3000)
   await checkWaiting()
   if(key==='BackButton'){
    assert(await p.evaluate(()=>window.backShown))
    await p.evaluate(()=>window.forgeBack())
   }else await p.keyboard.press(key)
   await p.clock.resume()
   await checkRoute()
  }

  // Читаем длинное описание, пока WebView меняет доступную высоту.
  const legend=structuredClone(run)
  legend.deck[i].id='lastCall'
  await restore(legend)
  await tap('node:'+node.id)
  await tap('forge')
  await tap('smith:deck:'+i)
  await tap('improve:'+i)
  await proceed.waitFor()
  for(const [width,height] of [[340,640],[390,844]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>{
    document.documentElement.style.setProperty('--inset-top','30px')
    document.documentElement.style.setProperty('--inset-bottom','20px')
   })
   await snap('forge-long-'+width,p)
   const card=scene.locator('.forge-result .card')
   assert.equal(await card.locator('.card-desc').textContent(),cardInfo({id:'lastCall',gold:true}).desc)
   assert(await scene.evaluate(el=>{
    const rect=sel=>el.querySelector(sel).getBoundingClientRect()
    const title=rect('.forge-title'),button=rect('.forge-continue')
    const card=el.querySelector('.forge-result .card')
    return title.top>=30&&card.scrollHeight<=card.clientHeight+1&&
     rect('.forge-anvil').bottom<=button.top&&button.bottom<=innerHeight-20&&
     rect('.forge-result .card-desc').bottom<=rect('.forge-result .card').bottom
   }),'Описание, наковальня и кнопка умещаются после изменения размера экрана')
  }
  await proceed.tap()
  await scene.waitFor({state:'detached'})
  assert((await read()).deck[i].gold)

  const gear=createRun({hero:'mech',seed:'magnetar',date:run.date,runId:'magnetar'})
  gear.relics.push('blankSeal')
  Object.assign(gear,{act:2,phase:'accessory',floor:7,totalFloor:22,
    accessory:{tier:'large',options:['magnetar','carrierDock','scarlet','paladin']}})
  await restore(gear)
  for(const [cmd,keys] of [['study:0',['botGun','fleet','inductor']],['study:1',['botGun','botGuard','sortie']],['study:2',['prism']],['relic:blankSeal',['curse']]]){
   await tap(cmd)
   for(const id of keys){
    await tap('explain:'+id)
    const details=await p.locator('.sheet .term-copy').innerText()
    assert(details.includes(terms[id].desc)&&details.includes(terms[id].example),id)
   }
   if(cmd==='study:0')await snap('v426-magnetar',p)
   await tap('back')
  }
 }finally{await p.close()}
 await require('./boss-finish.cjs')(open,snap)
}
