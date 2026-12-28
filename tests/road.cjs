const assert=require('node:assert/strict')
module.exports=async function road(open,snap){
 const {createRun,act,available}=await import('../docs/js/engine.mjs')
 for(const w of [340,390]){
  const p=await open(w,w===340?740:844)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
  const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&!document.querySelector('#game').inert&&!document.querySelector('.coach,.way-fx'),selector)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
  const run=(seed,roadGift=false)=>createRun({hero:'keeper',seed,roadGift,runId:seed.repeat(8),date:'2026-12-27'})
  async function load(s,selector){
   await p.evaluate(s=>{
    const key='spire.game.v2.guest',a=JSON.parse(localStorage[key])
    Object.assign(a,{run:s,history:[{runId:'past',win:false,mode:'normal',floor:15,time:Date.now()-400000,hero:'keeper',score:1200}]})
    delete a.profile.reachedBoss
    a.story.current=null
    a.profile.tutorial={seen:[],skipped:true}
    a.profile.runs=1
    localStorage[key]=JSON.stringify(a)
   },s)
   await p.reload()
   await ready(selector)
  }
  async function feedback(name){
   await p.evaluate(()=>{window.open=(...args)=>{window.feedbackArgs=args}})
   await p.locator('[data-a="feedback"]').scrollIntoViewIfNeeded()
   await snap('road-'+w+'-'+name,p)
   await tap('feedback')
   assert.deepEqual(await p.evaluate(()=>window.feedbackArgs),['https://t.me/hsregina_spire_bot?start=feedback','_blank','noopener,noreferrer'])
  }
  try{
   const settings=p.getByRole('button',{name:'Настройки',exact:true})
   const gear=()=>settings.evaluate(async button=>{
    const {icon}=await import('./js/art.mjs')
    const box=document.createElement('span')
    box.innerHTML=icon('settings')
    return box.firstElementChild.isEqualNode(button.querySelector('svg'))
   })
   assert.equal(await settings.count(),1)
   assert.equal(await settings.getAttribute('title'),'Настройки')
   assert(await gear())
   await tap('sound')
   const menu=p.getByRole('dialog',{name:'Настройки'})
   assert.equal(await menu.locator('h3').innerText(),'Настройки')
   assert.deepEqual(await menu.locator('h4').allTextContents(),['Звук','Устройство','Игра'])
   assert.equal(await menu.locator('[data-a="feedback"]').innerText(),'Обратная связь')
   assert(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight))
   if(w===390)assert(await menu.evaluate(el=>el.scrollHeight<=el.clientHeight+1))
   await tap('mute')
   assert.equal(await menu.locator('[data-a="mute"]').innerText(),'Включить звук')
   assert(await gear())
   await tap('mute')
   assert.equal(await menu.locator('[data-a="mute"]').innerText(),'Выключить звук')
   assert(await gear())
   await feedback('settings')
   await tap('mixclose')
   await load(null,'[data-a="normal"]')
   await tap('normal')
   await ready('.parcels')
   assert.equal((await read()).phase,'gift')
   await load(run('ui0',true),'.parcels')
   await snap('road-'+w+'-gifts',p)
   assert.equal(await p.locator('.parcel-zoom').count(),3)
   assert(await p.locator('.parcel').evaluateAll(nodes=>nodes.every(el=>{
    const a=el.querySelector('.parcel-take').getBoundingClientRect(),b=el.querySelector('.parcel-zoom').getBoundingClientRect()
    return a.right<=b.left+1&&a.bottom<innerHeight&&b.right<=innerWidth
   })))
   const start=await read()
   for(const i of [0,1,2]){
    await p.locator('.parcel-zoom').nth(i).tap()
    await p.locator('.sheet-body .tag').first().tap()
    assert(await p.locator('.sheet-body .term-copy').isVisible())
    await tap('back')
   }
   assert.deepEqual(await read(),start)
   await tap('gift:1')
   assert.equal((await read()).deck[start.roadGifts[1].index].id,start.roadGifts[1].id)
   if(await p.locator('[data-a="skip"]').count())await tap('skip')
   await ready('.atlas')
   await tap('pause')
   await feedback('pause')
   await tap('giveup')
   await tap('surrender')
   await ready('.results')
   const results=p.locator('.results')
   assert.deepEqual(await results.locator('button').evaluateAll(nodes=>nodes.slice(0,7).map(b=>b.dataset.a)),
    ['deck','relics','home','top','challenge','download','share'])
   for(const selector of ['.goldBtn[data-a="home"]','.purpleBtn[data-a="top"]']){
    const button=results.locator(selector)
    assert.equal(await button.locator('svg').count(),1)
    assert(await button.evaluate(el=>{
     const rect=el.getBoundingClientRect(),style=getComputedStyle(el)
     return rect.height>=44&&rect.bottom<=innerHeight&&parseFloat(style.borderTopWidth)>0&&style.backgroundImage!=='none'&&
      rect.bottom<=document.querySelector('[data-a="challenge"]').getBoundingClientRect().top
    }),selector)
   }
   assert.equal(await results.locator('.result-social button').count(),3)
   await feedback('result')
   await load(run('ui1',true),'.parcels')
   await snap('road-'+w+'-upgrade',p)
   await tap('gift:1')
   assert((await read()).deck.some(c=>c.gold))
   const market=run('market')
   market.gold=350
   const node=available(market)[0]
   node.type='shop'
   act(market,{type:'node',id:node.id})
   await load(market,'.shop')
   await tap('freeze:0')
   await tap('reroll')
   await ready('[data-a="reroll"]')
   const rolled=await read()
   assert.equal(rolled.gold,330)
   assert.equal(rolled.shop.rerolls,1)
   assert.equal(rolled.shop.items[0].id,market.shop.items[0].id)
   assert.notDeepEqual(rolled.shop.items.slice(1),market.shop.items.slice(1))
   assert.match(await p.locator('[data-a="reroll"]').innerText(),/35/)
   await p.locator('[data-a="reroll"]').scrollIntoViewIfNeeded()
   await snap('road-'+w+'-reroll',p)
   const day=createRun({mode:'daily',hero:'keeper',seed:'day-ui',runId:'new-anomaly',date:'2026-12-27'})
   day.rules=w===340?['freeRoll','smokeScreen']:['pocketCharm','turnTax']
   await load(day,'.atlas')
   await tap('pause')
   await tap('rules')
   assert.equal(await p.locator('.daily-rule').count(),2)
   await p.locator('.sheet-body .tag').first().tap()
   await p.waitForSelector('.term-copy')
   await snap('road-'+w+'-anomalies',p)
  }finally{await p.close()}
 }
}
