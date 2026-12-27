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
 async function idle(){
  await p.clock.fastForward(4100)
  await p.clock.runFor(250)
  assert.deepEqual(await count(),[],'Через 4 секунды на телефоне фон замирает')
  const asleep=await screen()
  await p.clock.runFor(500)
  const after=await screen()
  assert.equal(after.raf,asleep.raf)
  assert.equal(after.pending,0)
  assert.equal(after.blur,0)
  assert.equal(after.frames,0)
  const heavy=await p.evaluate(()=>{
   const faults=[]
   for(const el of document.querySelectorAll('#stage,#stage *'))for(const pseudo of [null,'::before','::after']){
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
   localStorage.setItem('spire.music','0')
   window.AudioContext=class extends window.AudioContext{
    constructor(options){super(options);window.audio=this}
   }
   const logs=window.activity={raf:0,frames:0,sprites:0,gradients:0,deal:0,hits:0,blur:0,widths:[],layers:0}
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
  assert.deepEqual(await size(),[0,0])
  assert.equal(await p.locator('#room svg,#walls svg').count(),0)
  assert((await count()).includes('idle-breath'))
  assert.deepEqual(await p.evaluate(()=>document.getAnimations()
   .filter(a=>a.effect?.getTiming().iterations===Infinity&&a.effect.getKeyframes().some(k=>k.boxShadow))
   .map(a=>a.animationName)),[])
  await idle()
  await tap('sound')
  await p.waitForSelector('#mixer')
  assert.deepEqual(await count(),[])
  assert.equal(await p.locator('#overlay').evaluate(e=>getComputedStyle(e).backdropFilter),'none')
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
  run.battle.hand[2]={id:'strike',gold:false,uid:83}
  run.battle.enemies[0].hp=run.battle.enemies[0].maxHp=60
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
  assert.deepEqual((await screen()).widths,[390])
  assert((await count()).includes('spirit-float'))
  const foil=await p.locator('.legendary .card-foil').first().evaluate(el=>getComputedStyle(el,'::before').animationName)
  assert.equal(foil,'none')
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.creature,.trinket svg,.stone,.crest')]
   .filter(el=>getComputedStyle(el).filter!=='none').map(el=>el.tagName)),[])
  assert.deepEqual(await p.evaluate(()=>document.getAnimations()
   .filter(a=>a.effect?.getTiming().iterations===Infinity&&a.effect.getKeyframes().some(k=>k.boxShadow))
   .map(a=>a.animationName)),[])
  await tap('select:1');await tap('target:0')
  await p.waitForFunction(()=>window.activity.widths.length===2&&!document.querySelector('#game').inert)
  const stats=await screen()
  assert.equal(stats.blur,0)
  assert.deepEqual(stats.widths,[390,585])
  assert.equal(stats.layers,1,'Бой повторно использует холст')
  assert.equal(stats.frames,0)
  await p.waitForFunction(()=>!document.querySelector('#particles[data-active],.bfx-surface'))
  await idle()
  await p.waitForFunction(()=>window.audio?.state==='suspended')
  await tap('deck')
  await p.waitForSelector('#overlay.open')
  assert.deepEqual(await count(),[])
  await p.setViewportSize({width:980,height:844})
  assert.deepEqual(await size(),[0,0],'Сенсорный планшет тоже экономит заряд')
  assert.equal(await p.locator('#walls>svg').count(),0)
 }finally{await p.close()}
 // На десктопе сохраняем атмосферу, но не рисуем за открытым окном или в фоне.
 const wide=await open(980,844,false)
 try{
  await wide.waitForSelector('#walls>svg')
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
  await wide.waitForTimeout(200)
  assert.equal(await frames(),before)
  await wide.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await wide.waitForFunction(n=>window.frameCount>n,before)
  await wide.setViewportSize({width:520,height:844})
  await wide.waitForFunction(()=>!document.querySelector('#room svg,#walls svg')&&document.querySelector('#atmosphere').width===0)
  console.log('Mobile sleep, no animated filters, pooled combat canvas, DPR, desktop pause and card deal passed')
 }finally{await wide.close()}
}
