const assert=require('node:assert/strict')

// Проверяем результат настоящего выбора в отдельном профиле, в том числе после перезапуска.
module.exports=async function checkDrops(open,snap){
 const {createRun,act,cardInfo,RELICS,POTIONS}=await import('../docs/js/engine.mjs')
 const p=await open(390,844)
 const key='spire.game.v2.guest'
 const state=()=>p.evaluate(k=>JSON.parse(localStorage[k]).run,key)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
 async function enter(run){
  await p.evaluate(([k,run])=>{
   const profile=JSON.parse(localStorage[k])
   profile.run=run
   profile.story.current=null
   localStorage[k]=JSON.stringify(profile)
  },[key,run])
  await p.reload()
  await p.waitForSelector('.comic-event')
 }
 for(const [id,index,width] of [['auction',0,390],['coupon',0,340],['blacksmith',0,390],['library',1,340],['ice',0,390],['chat',1,390]]){
  await p.setViewportSize({width,height:width===340?640:844})
  const run=createRun({hero:'keeper',seed:'event-loot-'+id,runId:id,date:'2026-01-03'})
  run.phase='event'
  run.event={id,outcome:null}
  const expected=structuredClone(run)
  act(expected,{type:'choose',index})
  await enter(run)
  assert.equal(await p.locator('.event-drop,.event-loot,.outcome').count(),0)
  assert.equal((await state()).event.loot,undefined)
  await tap('choose:'+index)
  await p.waitForSelector('.resolved')
  assert.deepEqual((await state()).event,expected.event)
  if(id==='auction'||id==='ice'){
   await p.reload()
   await p.waitForSelector('.resolved')
   assert.deepEqual((await state()).event,expected.event)
  }
  const drops=p.locator('.event-drop')
  if(id==='coupon'){
   const rect=await drops.first().boundingBox(),button=await p.locator('[data-a="continue"]').boundingBox()
   assert(rect.y+rect.height<=button.y,JSON.stringify({rect,button}))
  }
  assert.equal(await drops.count(),expected.event.loot.length)
  await snap('loot-'+id,p)
  for(const [i,item] of expected.event.loot.entries()){
   const row=drops.nth(i),card=item.type==='card'
   const def=card?cardInfo(item):item.type==='relic'?RELICS[item.id]:POTIONS[item.id]
   assert((await row.textContent()).includes(def.name))
   assert((await row.textContent()).includes(def.desc))
   if(card){
    assert.equal(await row.locator('.pip').textContent(),String(def.cost))
    assert.equal(await row.locator('.illustration svg').count(),1)
    assert.equal(await row.locator('.golden').count(),Number(item.gold))
    assert(await row.locator('.card-desc').evaluate(el=>el.clientHeight>=el.scrollHeight-1))
   }else assert.equal(await row.locator('.drop-art svg').count(),1)
   await row.locator('.drop-zoom').tap()
   await p.waitForSelector('.sheet')
   assert((await p.locator('.sheet').textContent()).includes(def.desc))
   assert.equal(await p.locator('.sheet [data-a^="use:"],.sheet [data-a^="drop:"],.sheet [data-a^="take:"]').count(),0)
   if(id==='auction'&&i===1)await snap('loot-potion',p)
   await tap('back')
   assert.deepEqual(await state(),expected)
  }
  await tap('continue')
  assert.equal((await state()).event,null)
 }
 await p.close()
 console.log('Добыча событий, лупа, отсутствие спойлеров и восстановление проверены')
}
