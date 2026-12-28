const assert=require('node:assert/strict')

module.exports=async function checkImmersion(open){
 const {createRun,score,act,available}=await import('../docs/js/engine.mjs')
 const {biomeFor}=await import('../docs/js/biomes.mjs')
 const p=await open(340,740)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
 const fresh=()=>createRun({hero:'keeper',seed:'immersion',runId:'immersion',date:'2026-03-19'})
 const load=async(run,saving=false)=>{
  await p.evaluate(({run,saving})=>{
   const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
   profile.run=run
   profile.story.current=null
   profile.story.auto=false
   profile.profile.tutorial={seen:[],skipped:true}
   profile.profile.powerSaving=saving
   localStorage[key]=JSON.stringify(profile)
  },{run,saving})
  await p.reload()
  await p.locator('#stage[data-page="'+run.phase+'"]').waitFor()
 }
 const press=()=>p.evaluate(()=>document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true})))
 try{
  await p.addInitScript(()=>{
   const play=Element.prototype.animate
   window.effects=[]
   Element.prototype.animate=function(frames,timing){
    if(this.matches('.reward-row,.foil-flash,.biome-ribbon,.rest-glow,.results .metrics .yellow,.card-heat,.torn-card'))
     window.effects.push({name:this.classList.contains('rest-glow')?'rest-glow':this.classList[0],delay:timing.delay,duration:timing.duration,
      hand:this.closest('[data-hand]')?.dataset.hand,iterations:timing.iterations??1,keys:Object.keys(Object.assign({},...frames))})
    return play.call(this,frames,timing)
   }
  })
  const history=()=>p.evaluate(()=>window.effects)
  const offer=fresh()
  offer.phase='reward';offer.floor=offer.totalFloor=15
  offer.reward={gold:35,cards:['oath','gateCrash','lastCall'].map(id=>({id}))}
  await load(offer)
  const effects=await history()
  assert.deepEqual(effects.filter(e=>e.name==='reward-row').map(e=>e.delay),[0,45,90])
  assert.equal(effects.filter(e=>e.name==='foil-flash').length,3)
  await p.locator('.foil-flash').first().waitFor({state:'detached'})
  await tap('claim:0');await tap('skip')
  const ribbon=p.locator('.biome-ribbon')
  const biome=biomeFor(offer,2)
  assert.equal(await ribbon.locator('strong').innerText(),biome.name)
  assert.equal(await ribbon.locator('span').innerText(),biome.detail.split('.')[0]+'.')
  assert.equal(await ribbon.evaluate(el=>getComputedStyle(el).pointerEvents),'none')
  await tap('pause')
  assert.equal(await ribbon.count(),0)
  await tap('home');await tap('resume')
  assert.equal((await history()).filter(e=>e.name==='biome-ribbon').length,2,'Один вход и один выход ленты')
  await tap('pause');await tap('giveup');await tap('surrender')
  await press()
  const finished=await p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
  assert.equal(await p.locator('.results .metrics .yellow').innerText(),String(score(finished)))
  assert.ok((await history()).some(e=>e.name==='yellow'))
  for(const {duration,keys} of await history()){
   assert.ok(duration>=80&&duration<=550)
   assert.ok(keys.every(k=>['transform','opacity','offset'].includes(k)))
  }
  const camp=fresh()
  camp.phase='rest';camp.hp-=12
  const battle=fresh()
  act(battle,{type:'node',id:available(battle)[0].id})
  battle.battle.hand=['guard','lastCall','strike'].map((id,i)=>({id,gold:i===0,uid:battle.battle.nextUid++}))
  for(const mode of ['normal','saving','reduce']){
   await p.emulateMedia({reducedMotion:mode==='reduce'?'reduce':'no-preference'})
   await load(battle,mode==='saving')
   const flashes=async()=>(await history()).filter(e=>e.name==='foil-flash')
   assert.deepEqual((await flashes()).map(e=>e.hand),mode==='normal'?['0','1']:[])
   await p.locator('.dealt-back').first().waitFor({state:'detached'})
   assert.deepEqual(await p.locator('.hand .card-foil').evaluateAll(nodes=>nodes.map(el=>{
    const style=getComputedStyle(el)
    return style.display!=='none'&&style.maskImage==='none'&&style.backgroundImage.includes('linear-gradient')&&style.boxShadow.includes('inset')
   })),[true,true])
   await tap('select:0')
   const shine=await p.locator('.rowplay .goldBtn').evaluate(el=>{
    const read=()=>['::before','::after'].flatMap(p=>{
     const style=getComputedStyle(el,p)
     return style.animationName==='none'?[]:[{pseudo:p,seconds:parseFloat(style.animationDuration),count:style.animationIterationCount}]
    })
    const first=read()
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true}))
    return [first,read()]
   })
   if(mode==='normal'){
    assert.equal(shine[0].length,1)
    assert.equal(shine[1].length,1)
    assert.notEqual(shine[0][0].pseudo,shine[1][0].pseudo)
    for(const {seconds,count} of shine.flat())assert.ok(seconds>=.55&&seconds<=.65&&count==='1')
   }else assert.deepEqual(shine,[[],[]])
   await tap('select:1')
   await tap('select:2')
   assert.deepEqual((await flashes()).map(e=>e.hand),mode==='normal'?['0','1','0','1']:[])
   for(const effect of await flashes()){
    assert.equal(effect.iterations,1)
    assert.ok(effect.duration>=550&&effect.duration<=650)
    assert.ok(effect.keys.every(k=>['transform','opacity','offset'].includes(k)))
   }
   await load(camp,mode==='saving')
   await tap('rest')
   await p.locator('.atlas').waitFor()
   assert.equal((await history()).some(e=>e.name==='rest-glow'),mode==='normal')
   await press()
   assert.equal(await p.locator('.rest-glow').count(),0)
   assert.equal(await p.locator('.current-hp').innerText(),String(camp.maxHp))
   if(mode!=='normal'){
    await load(offer,mode==='saving')
    assert.deepEqual(await history(),[])
    await tap('leave');await tap('skip')
    await p.locator('.atlas').waitFor()
    assert.deepEqual(await history(),[])
   }
  }
 }finally{await p.close()}
}
