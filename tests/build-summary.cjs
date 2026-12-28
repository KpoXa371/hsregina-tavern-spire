const assert=require('node:assert/strict')

module.exports=async function checkBuildSummary(open,snap){
 const {createRun,makeMap,act,draftWeights,CARDS,RELICS}=await import('../docs/js/engine.mjs')
 const {builds}=await import('../docs/js/content.mjs')
 const {relicCategory}=await import('../docs/js/build-summary.mjs')
 const {heroBuildTips}=await import('../docs/js/hero-guide.mjs')
 const p=await open(390,844)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
 const load=async(run,selector)=>{
  await p.evaluate(run=>{
   const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
   profile.run=run
   profile.story.current=null
   profile.profile.tutorial={seen:[],skipped:true}
   localStorage[key]=JSON.stringify(profile)
  },run)
  await p.reload()
  await p.waitForFunction(sel=>!!document.querySelector(sel)&&!document.querySelector('#game').inert,selector)
 }
 const fixture=(hybrid=true,seed='wings-2')=>{
  const s=createRun({hero:'keeper',seed,date:'2026-12-27',runId:'wings-2'})
  if(hybrid){
   s.deck.push(...['gilt','goldleaf','signetMark','fortune','tapUp','highTable'].map(id=>({id,gold:false})))
   s.relics.push('tripleStamp')
   s.obtainedRelics.push('tripleStamp')
   assert.deepEqual(draftWeights(s).active,['rush','tavern'])
  }
  return s
 }
 const blueprint=hybrid=>{
  const s=fixture(hybrid)
  Object.assign(s,{act:2,floor:5,totalFloor:20,phase:'event',event:{id:'blueprint',outcome:null}})
  makeMap(s)
  return s
 }
 const fits=async selector=>{
  const cut=await p.locator(selector).evaluateAll(els=>els.filter(e=>
   e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1||e.getBoundingClientRect().right>innerWidth+1
  ).map(e=>[e.className,e.textContent.slice(0,40)]))
  assert.deepEqual(cut,[],selector)
 }
 const sheet=p.locator('.sheet')
 const rows=sheet.locator('.choice-with-zoom')
 const row=key=>rows.filter({has:p.locator('[data-a="previewBuild:'+key+'"]')})
 const openPicker=async()=>{
  await tap('eventPick:0')
  await sheet.locator('[data-a^="eventCard:"]').first().tap()
  await p.waitForSelector('.sheet [data-a^="previewBuild:"]')
  assert.equal(await sheet.locator('h2').textContent(),'Достроить крыло')
  assert.equal(await rows.count(),5)
 }
 const preview=async key=>{
  await tap('previewBuild:'+key)
  assert.equal(await sheet.locator('h2').textContent(),builds[key])
  assert((await sheet.textContent()).includes(heroBuildTips[key]))
  assert(await sheet.locator('[data-a^="info:"]').count()>1)
  await tap('back')
 }
 try{
  const s=blueprint(true)
  await load(s,'.encounter')
  await openPicker()
  const labels=await rows.locator('[data-a^="previewBuild:"]').evaluateAll(els=>els.map(e=>e.dataset.a))
  assert.deepEqual(labels.slice(0,2),['previewBuild:rush','previewBuild:tavern'])
  assert.equal(await rows.locator('.build-match').count(),2)
  assert.match(await row('rush').locator('.build-match').textContent(),/Ваш текущий билд/i)
  assert.match(await row('tavern').locator('.build-match').textContent(),/В ваш билд/i)
  for(const [key,re] of [['rush',/4\s+карты.*1\s+реликвия/],['tavern',/2\s+карты/],['ward',/0\s+карт/],['bastion',/1\s+карта/]]){
   assert.match(await row(key).locator('.build-tally').innerText(),re,key)
  }
  await snap('v424-specialize',p)
  await fits('.sheet .choice-with-zoom,.sheet .build-tally,.sheet .build-match')
  for(const key of ['rush','tavern','ward','bastion']){
   assert(await row(key).evaluate(e=>{
    const a=e.querySelector('[data-a^="eventCard:"]').getBoundingClientRect()
    const b=e.querySelector('[data-a^="previewBuild:"]').getBoundingClientRect()
    return a.right<=b.left+1&&b.width>=32&&b.height>=32
   }),key)
   await preview(key)
  }
  assert.deepEqual(await read(),s,'Просмотр не должен списывать монеты или менять карты')
  await row('rush').locator('[data-a^="eventCard:"]').tap()
  assert((await sheet.textContent()).includes(builds.rush))
  await sheet.locator('[data-a^="eventApply:"]').tap()
  await p.waitForSelector('.event-loot')
  const after=await read()
  assert.equal(after.gold,s.gold-27)
  assert.equal(CARDS[after.deck[0].id].build,'rush')

  const visit=fixture(true,'universal-96')
  Object.assign(visit,{phase:'rest',floor:7,totalFloor:7})
  act(visit,{type:'rest'})
  const i=visit.accessory.options.indexOf('stamp')
  assert(i>=0)
  await load(visit,'.trinkets')
  const items=p.locator('.accessory-item')
  assert.equal(await items.count(),4)
  assert.equal(await items.locator('.build-match').count(),1)
  assert.match(await items.nth(i).locator('.build-match').textContent(),/В ваш билд/i)
  assert.match(await items.nth(i).locator('.build-tally').textContent(),/4\s+карты/)
  await snap('v424-accessory',p)
  await fits('.accessory-item,.accessory-item .build-match,.accessory-item .build-tally')
  for(const id of ['ashTinder','spareWheel']){
   const index=visit.accessory.options.indexOf(id)
   assert.ok(index>=0,id)
   await tap('study:'+index)
   assert.equal(await sheet.locator('.rule').textContent(),'Универсальный аксессуар')
   await snap('v510-'+id,p)
   await tap('back')
  }
  await tap('study:'+i)
  assert.equal(await sheet.locator('h2').textContent(),RELICS.stamp.name)
  assert.match(await sheet.locator('.build-match').textContent(),/В ваш билд/i)
  assert.match(await sheet.locator('.build-tally').textContent(),/4\s+карты/)
  await snap('v424-study',p)
  await sheet.locator('.tag').first().tap()
  assert(await sheet.locator('.inline-help .term-copy').innerText())
  await tap('back')
  assert.deepEqual(await read(),visit)

  await tap('deck')
  const deck=sheet.locator('.deck-build')
  assert.match(await deck.textContent(),/Текущая сборка/i)
  assert.equal(await deck.locator('[data-a^="previewBuild:"]').count(),2)
  assert.match(await deck.textContent(),/4\s+карты.*1\s+реликвия/)
  assert.match(await deck.textContent(),/2\s+карты/)
  await snap('v424-deck',p)
  await fits('.deck-build,.deck-build button,.deck-build .build-tally')
  for(const key of ['rush','tavern']){
   assert((await deck.innerText()).includes(builds[key]))
   await preview(key)
   assert.equal(await deck.count(),1)
  }
  await tap('back')
  assert.deepEqual(await read(),visit)

  const all=Object.values(RELICS)
  const accessories=all.filter(r=>r.tier==='small'||r.tier==='large')
  const gallery=fixture()
  Object.assign(gallery,{phase:'accessory',floor:7,totalFloor:7,relics:all.map(r=>r.id),
   accessory:{tier:'small',options:accessories.map(r=>r.id)}})
  await load(gallery,'.trinkets')
  for(const [selector,entries] of [['.accessory-item',accessories],['.trinket[data-relic]',all]]){
   const rendered=await p.locator(selector).evaluateAll(buttons=>buttons.map(button=>{
    button.click()
    const sheet=document.querySelector('.sheet.iteminfo')
    const name=sheet.querySelector('h2').textContent
    const category=sheet.querySelector('.rule')?.textContent
    const label=button.querySelector('small')?.textContent
    const invalid=/undefined|null/.test(button.outerHTML+sheet.innerHTML)
    const badge=!!(button.querySelector('.build-match')||sheet.querySelector('.build-match'))
    sheet.querySelector('[data-a="back"]').click()
    return {name,category,label,invalid,badge}
   }))
   assert.equal(rendered.length,entries.length)
   for(const [i,r] of entries.entries()){
    const {name,category,label,invalid,badge}=rendered[i]
    assert.equal(name,r.name)
    assert.equal(invalid,false,r.id)
    assert.equal(category,relicCategory(r),r.id)
    if(selector==='.accessory-item')assert.equal(label,category,r.id)
    if(!r.build)assert.equal(badge,false,r.id)
   }
  }

  await load(blueprint(false),'.encounter')
  await tap('deck')
  assert.match(await deck.textContent(),/Сборка пока смешанная/i)
  await tap('back')
  await openPicker()
  assert.match(await sheet.textContent(),/Сборка ещё формируется/i)
  assert.equal(await rows.locator('.build-match').count(),0)
  assert.equal(await rows.locator('.build-tally').count(),5)
  await snap('v424-forming',p)
 }finally{
  await p.close()
 }
}
