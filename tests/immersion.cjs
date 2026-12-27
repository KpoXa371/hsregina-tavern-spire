const assert=require('node:assert/strict')

module.exports=async function checkImmersion(open){
 const {createRun,score}=await import('../docs/js/engine.mjs')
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
    if(this.matches('.reward-row,.reward-glint,.biome-ribbon,.rest-glow,.results .metrics .yellow,.card-heat,.torn-card'))
     window.effects.push({name:this.classList.contains('rest-glow')?'rest-glow':this.classList[0],delay:timing.delay,duration:timing.duration,keys:Object.keys(Object.assign({},...frames))})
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
  assert.equal(effects.filter(e=>e.name==='reward-glint').length,3)
  await p.locator('.reward-glint').first().waitFor({state:'detached'})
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
  for(const mode of ['normal','saving','reduce']){
   await p.emulateMedia({reducedMotion:mode==='reduce'?'reduce':'no-preference'})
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
