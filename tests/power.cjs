const assert=require('node:assert/strict')

// Проверяем покой на главной и после настоящего боевого действия.
module.exports=async function checkPower(open,snap){
 const {createRun,act,available}=await import('../docs/js/engine.mjs')
 const p=await open(390,844)
 const tap=key=>p.locator('[data-a="'+key+'"]').first().tap()
 const screen=()=>p.evaluate(()=>window.activity)
 const state=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
 const count=()=>p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.getTiming().iterations===Infinity).map(a=>a.animationName))
 const size=()=>p.locator('#atmosphere').evaluate(c=>[c.width,c.height])
 const room=p.locator('#room>canvas.scenery-baked')
 async function checkRoom(scale){
  await p.waitForFunction(scale=>{
   const c=document.querySelector('#room>canvas.scenery-baked')
   return c&&c.width===390*scale&&c.height===844*scale
  },scale)
  assert.equal(await room.count(),1)
  assert(await room.isVisible())
  return room.evaluate(c=>{
   const rgba=c.getContext('2d').getImageData(c.width/2,c.height*.26,1,1).data
   return [...rgba]
  })
 }
 async function paused(){
  assert.deepEqual(await count(),[])
  const asleep=await screen()
  assert.equal(asleep.pending,0)
  await p.clock.runFor(500)
  const after=await screen()
  assert.equal(after.raf,asleep.raf)
  assert.equal(after.pending,0)
  assert.equal(after.blur,0)
  assert.equal(after.frames,asleep.frames)
 }
 async function idle(){
  await p.keyboard.press('Shift')
  await p.clock.fastForward(4000)
  assert((await count()).length>0,'Пока игрок читает карты, дыхание продолжается')
  const active=await screen()
  await p.clock.runFor(1000)
  const after=await screen(),fps=after.frames-active.frames
  assert(fps>0&&fps<=12,'Частота атмосферы · '+fps)
  assert(after.sprites>active.sprites)
  assert.equal(after.gradients,active.gradients)
  await p.clock.fastForward(1000)
  assert(await p.locator('html[data-idle-paused]').count())
  await paused()
  console.log('Mobile atmosphere FPS',fps,'gradients per second',after.gradients-active.gradients)
 }
 async function lightEffects(){
  const heavy=await p.evaluate(()=>{
   const faults=[]
   for(const a of document.getAnimations()){
    if(a.effect?.getTiming().iterations!==Infinity)continue
    if(a.effect.target.closest('.card-foil,.goldBtn')||a.effect.getKeyframes().some(k=>k.boxShadow))
     faults.push(a.animationName)
   }
   for(const el of document.querySelectorAll('html,body,body *'))for(const pseudo of [null,'::before','::after']){
    const style=getComputedStyle(el,pseudo)
    if(style.backdropFilter!=='none'||/blur\(|drop-shadow\(/.test(style.filter))
     faults.push([el.tagName,el.getAttribute('class'),pseudo,style.filter,style.backdropFilter])
   }
   return faults
  })
  assert.deepEqual(heavy,[])
 }
 try{
  await p.clock.install()
  await p.addInitScript(()=>{
   Object.defineProperty(window,'devicePixelRatio',{value:3})
   window.Telegram={WebApp:{ready(){},expand(){},onEvent(name,fn){window.addEventListener(name,fn)}}}
   localStorage.setItem('spire.music','0')
   window.AudioContext=class extends window.AudioContext{
    constructor(options){super(options);window.audio=this}
   }
   const logs=window.activity={raf:0,frames:0,sprites:0,gradients:0,bakes:0,deal:0,hits:0,blur:0,widths:[],layers:0}
   const request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame,pending=new Set()
   logs.pending=0
   function release(id){pending.delete(id);logs.pending=pending.size}
   window.requestAnimationFrame=function(fn){
    logs.raf++
    const id=request.call(window,t=>{release(id);fn(t)})
    pending.add(id);logs.pending=pending.size
    return id
   }
   window.cancelAnimationFrame=function(id){release(id);cancel.call(window,id)}
   const proto=CanvasRenderingContext2D.prototype
   for(const [name,counter] of [['clearRect','frames'],['drawImage','sprites'],['createRadialGradient','gradients']]){
    const method=proto[name]
    proto[name]=function(...args){
     if(name==='drawImage'&&this.canvas.classList.contains('scenery-baked'))logs.bakes++
     if(this.canvas.id==='atmosphere'||name==='createRadialGradient'&&!this.canvas.isConnected)logs[counter]++
     return method.apply(this,args)
    }
   }
   const desc=Object.getOwnPropertyDescriptor(proto,'shadowBlur')
   Object.defineProperty(proto,'shadowBlur',{...desc,set(n){if(n>0)logs.blur++;desc.set.call(this,n)}})
   const surfaces=new Set()
   const animate=Element.prototype.animate
   Element.prototype.animate=function(...args){
    if(this.classList.contains('inhand'))logs.deal++
    return animate.apply(this,args)
   }
   const observer=new MutationObserver(records=>{
    for(const entry of records)for(const el of entry.addedNodes)
     if(el.classList?.contains('bfx-number'))logs.hits++
     else if(el.classList?.contains('bfx-surface')){
      surfaces.add(el);logs.layers=surfaces.size;logs.widths.push(el.width)
     }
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
  const home=await checkRoom(1.5)
  assert.equal(home[3],255)
  assert.deepEqual(await size(),[215,464])
  assert(await p.locator('#atmosphere').evaluate(c=>Math.abs(c.getContext('2d').getTransform().a-.55)<1e-6))
  assert.deepEqual(await p.evaluate(()=>{
   const faults=[]
   function inspect(rules){
    for(const rule of rules){
     if(rule instanceof CSSKeyframesRule&&[...rule.cssRules].some(k=>k.style.boxShadow))faults.push(rule.name)
     else if(rule.cssRules)inspect(rule.cssRules)
    }
   }
   for(const sheet of document.styleSheets)inspect(sheet.cssRules)
   return faults
  }),[])
  assert.equal(await p.locator('#room svg,#walls svg').count(),0)
  assert((await count()).includes('idle-breath'))
  assert(!(await count()).includes('idle-halo'))
  await lightEffects()
  await tap('next')
  assert.equal((await screen()).bakes,1)
  // Все палитры меняем в одной WebView, без перезагрузки страницы.
  const {biomeKeys}=await import('../docs/js/biomes.mjs')
  const sky=new Set([String(home)])
  for(const id of [...biomeKeys,'vault',null]){
   const prev=await screen()
   await p.evaluate(async id=>{
    const {ambient}=await import('./js/idle.mjs')
    if(id)document.documentElement.dataset.biome=id
    else delete document.documentElement.dataset.biome
    ambient(id?'battle':'home',{act:id==='vault'?4:1,biomes:[id]})
   },id)
   await p.waitForFunction(n=>window.activity.bakes>n,prev.bakes)
   const pixels=await checkRoom(1.5)
   if(id)sky.add(String(pixels))
   else assert.deepEqual(pixels,home)
   await p.waitForFunction(n=>window.activity.frames>n,prev.frames)
   assert.equal((await screen()).bakes,prev.bakes+1)
   assert.equal((await screen()).gradients,prev.gradients)
  }
  assert.equal(sky.size,biomeKeys.length+2)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.locator('html[data-idle-paused]').waitFor()
  assert.deepEqual(await size(),[215,464])
  const still=await screen()
  await p.evaluate(async()=>{
   const {ambient}=await import('./js/idle.mjs')
   ambient('map',{act:1})
  })
  assert.equal((await screen()).frames,still.frames,'Скрытая атмосфера не рисует даже статичный кадр')
  await p.evaluate(async()=>{
   const {ambient}=await import('./js/idle.mjs')
   ambient('battle',{act:1})
   ambient('battle',{act:1})
  })
  assert.equal((await screen()).frames,still.frames+1,'Для новой сцены достаточно одного статичного кадра')
  await paused()
  await tap('next')
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.locator('html:not([data-idle-paused])').waitFor()
  for(const [stop,start] of [['blur','focus'],['deactivated','activated'],['hidden','visible']]){
   const dispatch=name=>p.evaluate(name=>{
    if(['hidden','visible'].includes(name)){
     Object.defineProperty(document,'hidden',{value:name==='hidden',configurable:true})
     document.dispatchEvent(new Event('visibilitychange'))
    }else window.dispatchEvent(new Event(name))
   },name)
   await dispatch(stop)
   await paused()
   const prev=await screen()
   await dispatch(start)
   await p.waitForFunction(n=>window.activity.frames>n,prev.frames)
  }
  await idle()
  await tap('sound')
  await p.waitForSelector('#mixer')
  await paused()
  assert.equal(await p.locator('#overlay').evaluate(e=>getComputedStyle(e).backdropFilter),'none')
  await tap('powerSaving')
  assert.equal(await p.getByRole('switch',{name:'Экономия заряда'}).getAttribute('aria-checked'),'true')
  assert.equal((await state()).profile.powerSaving,true)
  await checkRoom(1)
  assert.deepEqual(await size(),[0,0])
  await snap('eco-menu',p)
  await tap('mixclose')
  await paused()
  // Проверка сохранения режима, независимости от боевых анимаций и наличия текстуры легендарных карт.
  const data=await state()
  const run=data.run=createRun({hero:'pack',seed:'battery-test'})
  act(run,{type:'node',id:available(run)[0].id})
  run.battle.hand[0]={id:'strike',gold:true,uid:81}
  run.battle.hand[1]={id:'coreStar',gold:false,uid:82}
  run.battle.hand[2]={id:'strike',gold:false,uid:83}
  run.battle.enemies[0].hp=run.battle.enemies[0].maxHp=60
  await p.evaluate(a=>{localStorage['spire.game.v2.guest']=JSON.stringify(a)},data)
  await p.reload();await p.waitForSelector('.with-pack')
  await p.waitForFunction(()=>window.activity.deal>=2)
  assert(await p.locator('html[data-power-saving]').count())
  assert.equal(await p.locator('.hand .legendary .card-foil').count(),1)
  await p.locator('.dealt-back').first().waitFor({state:'detached'})
  await p.waitForFunction(()=>!document.querySelector('.battle svg[data-sprite]'))
  const pictures=await p.locator('.hand .illustration img.sprite-baked').evaluateAll(imgs=>imgs.map(img=>img.src))
  assert.equal(pictures.length,run.battle.hand.length)
  assert.equal(pictures[0],pictures[2],'Две копии одной карты используют одну иллюстрацию')
  await checkRoom(1)
  assert.deepEqual(await size(),[0,0])
  assert.deepEqual(await count(),[])
  await tap('select:0');await tap('target:0')
  await p.waitForFunction(()=>window.activity.hits>0&&!document.querySelector('#game').inert)
  assert.equal((await screen()).sprites,0)
  await tap('sound');await tap('powerSaving');await tap('mixclose')
  assert.equal((await state()).profile.powerSaving,false)
  assert.deepEqual((await screen()).widths,[390])
  assert((await count()).includes('spirit-float'))
  assert(!(await count()).some(name=>['idle-halo','winter-glow'].includes(name)))
  await p.waitForFunction(()=>document.querySelector('#fighter>img.sprite-baked')?.naturalHeight===450)
  await checkRoom(1.5)
  assert.deepEqual(await size(),[215,464])
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.creature,.trinket :is(svg,img.sprite-baked),.stone,.crest')]
   .filter(el=>getComputedStyle(el).filter!=='none').map(el=>el.tagName)),[])
  await lightEffects()
  const {bakes}=await screen()
  await tap('select:1');await tap('target:0')
  await p.waitForFunction(()=>window.activity.widths.length===2&&!document.querySelector('#game').inert)
  const stats=await screen()
  assert.equal(stats.blur,0)
  assert.deepEqual(stats.widths,[390,488])
  assert.equal(stats.layers,1,'Бой повторно использует холст')
  assert.equal(stats.bakes,bakes,'Розыгрыш карты сохраняет фон')
  assert(stats.frames>0)
  await p.waitForFunction(()=>!document.querySelector('#particles[data-active],.bfx-surface'))
  await idle()
  await p.waitForFunction(()=>window.audio?.state==='suspended')
  await tap('deck')
  await p.waitForSelector('#overlay.open')
  await paused()
  await lightEffects()
  await p.setViewportSize({width:980,height:844})
  await p.waitForFunction(()=>document.querySelector('#atmosphere').width===242)
  const stage=await p.locator('#stage').boundingBox()
  assert.deepEqual(await size(),[242,Math.round(stage.height*.55)],'Сенсорный планшет использует мобильное разрешение')
  await paused()
  assert.equal(await p.locator('#walls>svg').count(),0)
  const map=await state()
  map.run=createRun({hero:'pack',seed:'battery-test'})
  await p.evaluate(a=>{localStorage['spire.game.v2.guest']=JSON.stringify(a)},map)
  await p.reload()
  await p.locator('.atlas .map-scenery').waitFor()
  assert.equal(await p.locator('#room').evaluate(el=>getComputedStyle(el).visibility),'hidden')
  assert(!(await count()).includes('way-fire'))
  assert.equal((await screen()).frames,0)
  for(const page of ['map','shop','event','rest','reward','result','scene','accessory','login']){
   await p.evaluate(async page=>{
    const {ambient}=await import('./js/idle.mjs')
    ambient(page,{act:1})
   },page)
   await p.keyboard.press('Shift')
   await p.clock.runFor(250)
   assert(await p.locator('#atmosphere').isHidden())
   assert.equal((await screen()).frames,0,page)
   assert.equal(await p.locator('html[data-idle-paused]').count(),0,'Анимации интерфейса остаются активны')
  }
 }finally{await p.close()}
 // На десктопе сохраняем атмосферу, но не рисуем за открытым окном или в фоне.
 const wide=await open(980,844,false)
 try{
  await wide.waitForSelector('#walls>svg')
  await wide.locator('.fullhero>svg').waitFor()
  const frames=()=>wide.evaluate(()=>window.frameCount)
  await wide.evaluate(()=>{
   const c=document.querySelector('#atmosphere').getContext('2d'),clear=c.clearRect
   window.frameCount=0
   c.clearRect=(...args)=>{window.frameCount++;clear.apply(c,args)}
  })
  await wide.waitForFunction(()=>window.frameCount>2)
  assert(await wide.evaluate(()=>['#walls','#room','#room>svg'].every(q=>getComputedStyle(document.querySelector(q)).filter==='none')))
  await wide.evaluate(()=>window.dispatchEvent(new Event('blur')))
  const before=await frames()
  await wide.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  assert.equal(await frames(),before)
  await wide.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await wide.waitForFunction(n=>window.frameCount>n,before)
  await wide.setViewportSize({width:520,height:844})
  await wide.waitForSelector('#room>canvas.scenery-baked')
  await wide.locator('.fullhero>img.sprite-baked').waitFor()
  assert.equal(await wide.locator('#room svg,#walls svg').count(),0)
  await wide.waitForFunction(()=>document.querySelector('#atmosphere').width===242)
  console.log('Mobile sleep, no animated filters, pooled combat canvas, DPR, desktop pause and card deal passed')
 }finally{await wide.close()}
}
