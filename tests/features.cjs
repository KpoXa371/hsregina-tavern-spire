const assert=require('node:assert/strict')
module.exports=async function checkFeatures(open,snap){
 const {createRun,available,act}=await import('../docs/js/engine.mjs')
 const {moscowDay}=await import('../docs/js/records.mjs')
 const p=await open(390,844)
 const find=a=>p.locator('[data-a="'+a+'"]:not([inert] *)').first()
 const tap=a=>find(a).tap()
 const ready=sel=>p.waitForFunction(sel=>!!document.querySelector(sel)&&
  !document.querySelector('#game').inert&&!document.querySelector('.dealt-back'),sel)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
 const calls=()=>p.evaluate(()=>window.pulses)
 const load=async state=>{
  await p.evaluate(state=>localStorage['spire.game.v2.guest']=JSON.stringify(state),state)
  await p.reload()
 }
 try{
  // Имитация только функций SDK. Рука, бой, запись истории и навигация используют реальное приложение.
  await p.addInitScript(()=>{
   const calls=window.pulses=[]
   window.Telegram={WebApp:{
    ready(){},expand(){},disableVerticalSwipes(){},setHeaderColor(){},setBackgroundColor(){},onEvent(){},
    BackButton:{show(){},hide(){},onClick(){}},isVersionAtLeast:()=>true,
    HapticFeedback:{selectionChanged:()=>calls.push('select'),impactOccurred:v=>calls.push(v),notificationOccurred:v=>calls.push(v)}
   }}
  })
  const fresh=await read()
  delete fresh.profile.haptics
  fresh.profile.tutorial={seen:[],skipped:true}
  await load(fresh)
  await ready('.landing')
  await tap('sound')
  assert.equal(await find('haptics').getAttribute('aria-checked'),'true')
  await tap('haptics')
  assert.equal(await find('haptics').getAttribute('aria-checked'),'false')
  await snap('settings-off',p)
  await tap('mixclose')
  await tap('hero:pack')
  assert.deepEqual(await calls(),[])
  const profile=await read()
  assert.equal(profile.profile.haptics,false)
  const s=createRun({mode:'daily',date:moscowDay(),seed:'bone',runId:'411-test',hero:'keeper'})
  s.deck.push(...['capstan','doubleWall','rampart','slam'].map(id=>({id,gold:true})))
  act(s,{type:'node',id:available(s)[0].id})
  s.hp=4
  s.relics.push('bone','coin','anchor','moon','sun','purse')
  Object.assign(s.battle,{status:{},block:0,enemies:[{id:'raven',step:0,hp:60,maxHp:60,status:{},phase:1,scale:5,block:0}]})
  profile.run=s
  await load(profile)
  await ready('.battle')
  await tap('select:0')
  await tap('cancel')
  assert.deepEqual(await calls(),[])
  await tap('pause')
  assert.equal(await find('haptics').getAttribute('aria-checked'),'false')
  await tap('haptics')
  assert.equal(await find('haptics').getAttribute('aria-checked'),'true')
  await snap('pause-on',p)
  await tap('help')
  await p.locator('.effect-guide').scrollIntoViewIfNeeded()
  assert.match(await p.locator('.effect-guide').innerText(),/Кровотечение/)
  await snap('effects',p)
  await tap('back')
  assert.equal(await find('haptics').getAttribute('aria-checked'),'true')
  await tap('back')
  assert.deepEqual(await calls(),['light'])
  assert.equal((await read()).profile.haptics,true)
  await p.reload()
  await ready('.battle')
  assert.match(await find('intent:0').innerText(),/25 × 3/)
  await tap('end')
  await p.waitForFunction(()=>document.querySelector('.bfx-revive'))
  assert.match(await p.locator('.bfx-revive').innerText(),/19 ХП/)
  await snap('revive',p)
  const checkNotice=async()=>assert(await p.locator('.bfx-revive').evaluate(note=>{
   const r=note.getBoundingClientRect()
   return r.left>=0&&r.right<=innerWidth&&r.top>0&&r.bottom<=innerHeight&&
    [...document.querySelectorAll('.lifebar')].every(bar=>{
     const box=bar.getBoundingClientRect()
     return box.bottom<=r.top||box.top>=r.bottom
    })
  }),'Плашка воскрешения не должна заслонять ХП')
  await checkNotice()
  await ready('.battle')
  const after=(await read()).run
  assert.equal(after.battle.turn,2)
  assert.equal(after.hp,19)
  assert(!after.relics.includes('bone'))
  assert((await calls()).includes('success'))
  await tap('log')
  assert.match(await p.locator('.sheet-body').innerText(),/Заговорённая кость спасла от гибели! \+19 ХП/)
  await tap('back')
  await p.emulateMedia({reducedMotion:'reduce'})
  await load({...profile,profile:{...profile.profile,haptics:true}})
  await ready('.battle')
  await tap('end')
  await p.waitForSelector('.bfx-revive')
  await snap('revive-reduced',p)
  await checkNotice()
  assert((await calls()).includes('success'))
  await ready('.battle')
  assert.equal((await read()).run.hp,19)
  await p.emulateMedia({reducedMotion:'no-preference'})
  await tap('pause');await tap('giveup');await tap('surrender')
  await p.waitForFunction(()=>JSON.parse(localStorage['spire.game.v2.guest']).history.length>0)
  const recorded=await read(),item=recorded.history[0]
  assert.equal(item.loadout.build,'bastion')
  assert.equal(item.loadout.deckSize,s.deck.length)
  assert.deepEqual(item.loadout.relics,after.relics)
  assert.equal(item.loadout.cards.length,4)
  const old={...item,name:'Гость',runId:'earlier',score:0,time:item.time+1}
  delete old.loadout
  recorded.history.push(old)
  recorded.run=null;recorded.story.current=null
  await load(recorded)
  await ready('.landing')
  await tap('top')
  for(const period of ['day','week','all']){
   if(period!=='day')await tap('period:'+period)
   await p.waitForSelector('.ranking')
   assert.equal(await p.locator('button.ranking').count(),2)
   if(period==='day')await snap('board',p)
   await tap('loadout:0')
   await p.waitForSelector('.record-info')
   assert.match(await p.locator('.record-build').innerText(),/Бастион/)
   if(period==='day'){
    await snap('loadout',p)
    assert.equal(await p.locator('.record-relics button').count(),after.relics.length)
    await tap('recordCard:0')
    await p.locator('.tags .tag').first().tap()
    await p.waitForSelector('.inline-help .term-copy')
    await tap('back')
    await tap('relic:coin')
    await p.waitForSelector('.sceneicon')
    await tap('back')
   }
   await tap('back')
   await tap('loadout:1')
   assert.match(await p.locator('.missing-loadout').innerText(),/не был сохранён/)
   if(period==='day')await snap('legacy',p)
   await tap('back')
   assert.equal(await p.locator('.ranking').count(),2)
  }
  assert.equal((await read()).epoch,'v5.3-clean')
 }finally{await p.close()}
}
