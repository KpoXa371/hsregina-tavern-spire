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
 const saved=async()=>{
  const after=await read()
  assert.equal(after.phase,'map')
  const expected=structuredClone(run.deck)
  expected[i].gold=true
  assert.deepEqual(after.deck,expected)
  assert.equal(after.path.at(-1),node.id)
 }
 const checkGold=async()=>{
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
    ready(){},expand(){},
    HapticFeedback:{
     impactOccurred:kind=>pulses.push(kind),
     notificationOccurred:kind=>pulses.push(kind)
    }
   }}
   const notes=AudioParam.prototype.setValueAtTime
   AudioParam.prototype.setValueAtTime=function(n,t){
    if(n===1162||n===659.26)window.anvilNotes.push([n,t])
    return notes.call(this,n,t)
   }
  })
  // Здесь используется обычный Web Audio, а часы фиксируют отдельные кадры.
  await openSmith()
  await snap('v426-preview',p)
  const now=Date.now()
  await p.clock.install({time:new Date(now)})
  await p.clock.pauseAt(new Date(now+1000))
  await tap('improve:'+i)
  await p.clock.runFor(276)
  assert.deepEqual(await p.evaluate(()=>pulses),['heavy'])
  await saved()
  assert.equal(await scene.locator('.forge-raw .card:not(.golden) .card-desc').innerText(),base.desc)
  assert(await scene.locator('.way-hammer').isVisible())
  await snap('v426-impact',p)
  await p.clock.runFor(139)
  assert.match(await scene.locator('.forge-raw').evaluate(e=>e.style.clipPath),/^polygon/)
  assert.equal(await scene.locator('.forge-result').evaluate(e=>e.style.opacity),'0')
  await snap('v426-sparks',p)
  await p.clock.runFor(510)
  await checkGold()
  await snap('v426-gold',p)
  assert.deepEqual(await p.evaluate(()=>pulses),['heavy','success'])
  await p.clock.runFor(500)
  await checkGold()
  await p.clock.runFor(120)
  await p.clock.resume()
  await p.waitForSelector('.node.live')
  const notes=await p.evaluate(()=>window.anvilNotes)
  assert.deepEqual(notes.map(n=>n[0]),[1162,659.26])
  assert(Math.abs(notes[1][1]-notes[0][1]-.43)<.04)
  await saved()

  // Ещё один проход в реальном времени. Нажатие по слою ускоряет ковку.
  await openSmith()
  await tap('improve:'+i)
  await scene.tap()
  await p.waitForSelector('.node.live',{timeout:1100})
  await saved()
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
  await checkGold()
  await p.waitForSelector('.node.live')
  assert.deepEqual(await p.evaluate(()=>anvilNotes.map(n=>n[0])),[1162,659.26])
  assert.deepEqual(await p.evaluate(()=>pulses),[])
  await saved()

  await p.setViewportSize({width:390,height:844})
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
}
