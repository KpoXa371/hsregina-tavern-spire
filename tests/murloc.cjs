const assert=require('node:assert/strict')

module.exports=async function checkMurloc(open,snap){
 const {createRun,act,available,cardInfo,cardOptions,HEROES}=await import('../docs/js/engine.mjs')
 const {invite}=await import('../docs/js/story.mjs')
 for(const [w,h] of [[360,740],[390,844]]){
  const p=await open(w,h)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
  const ready=selector=>p.waitForFunction(sel=>document.querySelector(sel)&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'),selector)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
  const load=async data=>{
   await p.evaluate(v=>localStorage['spire.game.v2.guest']=JSON.stringify(v),data)
   await p.reload()
  }
  try{
   await ready('.landing')
   await tap('hero:murloc')
   await p.waitForFunction(()=>{
    const hero=document.querySelector('.fullhero')
    return document.querySelector('[data-a="hero:murloc"].active')&&hero&&getComputedStyle(hero).opacity==='1'
   })
   const outline=sel=>p.locator(sel+' svg path').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('d')))
   assert.deepEqual(await outline('.fullhero'),await outline('.hero-tabs .active'))
   await snap('murloc-home-'+w,p)
   const portraits=p.locator('.hero-tabs .portrait')
   assert.equal(await portraits.count(),8)
   assert(await portraits.evaluateAll(els=>els.every(el=>{
    const r=el.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
     document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')===el
   })))
   assert((await p.locator('.hero-details h2').innerText()).includes(HEROES.murloc.name))
   const data=await read()
   const run=data.run=createRun({hero:'murloc',seed:'murloc-2',date:'2026-12-27',runId:'tide'})
   data.profile.tutorial={seen:[],skipped:true}
   invite(data.story,'enter1','murloc',run)
   await load(data)
   await ready('.comic-murloc')
   await tap('advance')
   await p.locator('.manga').tap()
   await snap('murloc-comic-'+w,p)
   data.story.current=null
   act(run,{type:'node',id:available(run)[0].id})
   await load(data)
   await ready('.battle')
   const buffs=()=>p.locator('.hand .hand-buff').allTextContents()
   const meter=p.locator('.mechanic')
   assert.match(await meter.innerText(),/Прилив 0\/3/)
   assert.deepEqual(await buffs(),['+2','+2'])
   await snap('murloc-battle-'+w,p)
   const bait=run.battle.hand.findIndex(c=>c.id==='baitTin')
   await tap('select:'+bait)
   await p.locator('.hand-preview').waitFor()
   assert.equal(await p.locator('.hand .hand-buff:visible').count(),2)
   await snap('murloc-buff-'+w,p)
   const preview=(await p.locator('.hand-preview').textContent()).slice(1)
   await tap('cast')
   await ready('.battle')
   assert.equal((await buffs())[0],preview)
   assert.match(await meter.innerText(),/Прилив 1\/3/)
   await tap('potion:0');await tap('use:0')
   await ready('.battle')
   assert.equal((await buffs()).length,4)
   for(const count of [2,0]){
    const index=(await read()).run.battle.hand.findIndex(c=>c.id==='murlocGuard')
    await tap('select:'+index);await tap('cast')
    await ready('.battle')
    assert.match(await meter.innerText(),new RegExp('Прилив '+count+'/3'))
    if(count===2){
     const boosted=p.locator('.combo-ready .hand-buff')
     assert.equal(await boosted.count(),3)
     assert(await boosted.evaluateAll(els=>els.every(el=>{
      const spark=getComputedStyle(el.closest('.handcard'),'::after')
      return parseFloat(spark.top)+parseFloat(spark.height)<=el.offsetTop
     })))
     await snap('murloc-combo-'+w,p)
    }
   }
   assert.equal((await read()).run.battle.tides,1)
   await tap('mechanic')
   await p.locator('.tide-gauge').waitFor()
   await tap('back')
   if(w===390){
    await tap('pause');await tap('giveup');await tap('surrender')
    await ready('.results')
    assert((await p.locator('.results').innerText()).includes(HEROES.murloc.name))
    await snap('murloc-result-'+w,p)
    const file=p.waitForEvent('download')
    await tap('download')
    await (await file).saveAs((process.env.SPIRE_SHOTS||'.tmp')+'/murloc-card.png')
    for(const [id,size] of [['reedRod',1],['floatHook',10],['oldAngler',10]]){
     const sample=structuredClone(run),b=sample.battle
     b.hand=Array.from({length:size},(_,i)=>({id:i?'murlocGuard':id,uid:b.nextUid++}))
     b.tide=2
     const target=id==='floatHook'?0:undefined
     if(target===0)Object.assign(b.status,{echo:1,duplicate:1})
     await load({...data,run:sample})
     await ready('.battle')
     await tap('select:0');await tap(target===0?'target:0':'cast')
     const rows=p.locator('.build-choice .listcard')
     await rows.first().waitFor()
     const options=cardOptions(sample,0).items
     assert.equal(await rows.count(),3)
     const choice=options.findIndex(c=>c.id==='acidFin')
     assert(choice>=0)
     const expected=structuredClone(sample)
     act(expected,{type:'play',index:0,choice,target})
     const found=c=>c.temp&&c.freeTurn===b.turn&&c.uid>=b.nextUid
     const hand=expected.battle.hand.filter(found),discard=expected.battle.discard.filter(found)
     const first=hand[0]||discard[0],row=rows.nth(choice)
     assert.equal(await row.locator('.hand-buff').textContent(),'+'+first.handBuff)
     assert((await row.locator('small').textContent()).includes(cardInfo(first,expected).desc))
     const prompt=await p.locator('.build-choice p').first().textContent()
     if(id==='oldAngler')assert.match(prompt,/в сброс/)
     if(id==='floatHook')assert.match(prompt,/В руку — 1, в сброс — 3/)
     assert.deepEqual((await read()).run.battle.hand,b.hand)
     await snap('murloc-fishing-'+id,p)
     await row.tap()
     await ready('.battle')
     const after=(await read()).run.battle
     assert.deepEqual(after.hand.filter(found),hand)
     assert.deepEqual(after.discard.filter(found),discard)
    }
   }
  }finally{await p.close()}
 }
}
