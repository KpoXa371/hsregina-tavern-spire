const assert=require('node:assert/strict')

// Измеряем только атмосферу. Анимации боя и карточные перелёты должны продолжить работу отдельно.
module.exports=async function checkPower(open,snap){
 const {createRun,act,available}=await import('../docs/js/engine.mjs')
 const p=await open(390,844)
 const tap=key=>p.locator('[data-a="'+key+'"]').first().tap()
 const screen=()=>p.evaluate(()=>window.activity)
 const state=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
 const count=()=>p.evaluate(()=>document.getAnimations().filter(a=>a.effect?.getTiming().iterations===Infinity).map(a=>a.animationName))
 const size=()=>p.locator('#atmosphere').evaluate(c=>[c.width,c.height])
 try{
  await p.clock.install()
  await p.addInitScript(()=>{
   Object.defineProperty(window,'devicePixelRatio',{value:3})
   const logs=window.activity={frames:0,sprites:0,gradients:0,deal:0,hits:0}
   const proto=CanvasRenderingContext2D.prototype
   for(const [name,counter] of [['clearRect','frames'],['drawImage','sprites'],['createRadialGradient','gradients']]){
    const method=proto[name]
    proto[name]=function(...args){
     if(this.canvas.id==='atmosphere'||name==='createRadialGradient'&&!this.canvas.isConnected)logs[counter]++
     return method.apply(this,args)
    }
   }
   const animate=Element.prototype.animate
   Element.prototype.animate=function(...args){
    if(this.classList.contains('inhand'))logs.deal++
    return animate.apply(this,args)
   }
   const observer=new MutationObserver(records=>{
    for(const entry of records)for(const el of entry.addedNodes)
     if(el.classList?.contains('bfx-number'))logs.hits++
   })
   observer.observe(document,{subtree:true,childList:true})
  })
  // Старый профиль без поля настройки начинает с обычного режима.
  await p.evaluate(()=>{
   const value=JSON.parse(localStorage['spire.game.v2.guest'])
   delete value.profile.powerSaving
   localStorage['spire.game.v2.guest']=JSON.stringify(value)
  })
  await p.reload();await p.waitForSelector('.landing')
  assert.equal((await state()).profile.powerSaving,false)
  assert.deepEqual(await size(),[390,844])
  assert.equal(await p.locator('#room svg,#walls svg').count(),0)
  assert((await count()).includes('idle-breath'))
  await p.waitForFunction(()=>window.activity.sprites>2)
  const before=await screen(), t=await p.evaluate(()=>performance.now())
  await p.clock.runFor(1000)
  const after=await screen()
  const elapsed=await p.evaluate(()=>performance.now())-t
  const frequency=1000*(after.frames-before.frames)/elapsed
  assert(frequency>=18&&frequency<=25,'Частота фона '+frequency)
  assert(after.sprites>before.sprites)
  assert.equal(after.gradients,before.gradients,'Повторное создание градиентов в цикле частиц')
  await p.clock.fastForward(15300)
  const asleep=await screen()
  await p.clock.runFor(300)
  assert.equal((await screen()).frames,asleep.frames)
  await tap('sound')
  await p.waitForFunction(n=>window.activity.frames>n,asleep.frames)
  await tap('powerSaving')
  assert.equal(await p.getByRole('switch',{name:'Экономия заряда'}).getAttribute('aria-checked'),'true')
  assert.equal((await state()).profile.powerSaving,true)
  await snap('eco-menu',p)
  await tap('mixclose')
  assert.deepEqual(await count(),[])
  const off=await screen()
  await p.clock.runFor(250)
  assert.equal((await screen()).frames,off.frames)
  // Проверка сохранения режима, независимости от боевых анимаций и наличия текстуры легендарных карт.
  const data=await state()
  const run=data.run=createRun({hero:'pack',seed:'battery-test'})
  act(run,{type:'node',id:available(run)[0].id})
  run.battle.hand[0]={id:'strike',gold:true,uid:81}
  run.battle.hand[1]={id:'coreStar',gold:false,uid:82}
  await p.evaluate(a=>{localStorage['spire.game.v2.guest']=JSON.stringify(a)},data)
  await p.reload();await p.waitForSelector('.with-pack')
  await p.waitForFunction(()=>window.activity.deal>=2)
  assert(await p.locator('html[data-power-saving]').count())
  assert.equal(await p.locator('.hand .legendary .card-foil').count(),1)
  await p.waitForTimeout(620)
  assert.deepEqual(await count(),[])
  await tap('select:0');await tap('target:0')
  await p.waitForFunction(()=>window.activity.hits>0&&!document.querySelector('#game').inert)
  assert.equal((await screen()).sprites,0)
  await tap('sound');await tap('powerSaving');await tap('mixclose')
  assert.equal((await state()).profile.powerSaving,false)
  await p.waitForFunction(()=>window.activity.sprites>0)
  assert((await count()).includes('spirit-float'))
  const foil=await p.locator('.legendary .card-foil').first().evaluate(el=>getComputedStyle(el,'::before').animationName)
  assert.equal(foil,'foil')
  await p.setViewportSize({width:980,height:844})
  await p.waitForSelector('#walls>svg')
  await p.waitForFunction(()=>document.querySelector('#atmosphere').width===704)
  assert(await p.evaluate(()=>['#walls','#room','#room>svg'].every(q=>getComputedStyle(document.querySelector(q)).filter==='none')))
  await p.setViewportSize({width:520,height:844})
  await p.waitForFunction(()=>!document.querySelector('#room svg,#walls svg')&&document.querySelector('#atmosphere').width===440)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForTimeout(120)
  const reduced=await screen()
  await p.clock.runFor(200)
  assert.equal((await screen()).frames,reduced.frames)
  console.log('Power saving, mobile DPR, atmosphere sleep, card deal and combat passed')
 }finally{await p.close()}
}
