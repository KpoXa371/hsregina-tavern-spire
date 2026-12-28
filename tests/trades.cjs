const assert=require('node:assert/strict')

module.exports=async function checkTrades(open,snap){
 const {createRun,EVENTS,CARDS,eventQuote,eventTargets}=await import('../docs/js/engine.mjs')
 for(const [width,height] of [[340,740],[390,844]]){
  const p=await open(width,height)
  const data=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
  const options=p.locator('.sheet [data-a^="eventCard:"]')
  const visible=async element=>{
   await element.waitFor()
   const box=await element.boundingBox()
   assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1)
   assert(await element.evaluate(el=>el.clientHeight>=el.scrollHeight-1&&el.clientWidth>=el.scrollWidth-1))
  }
  try{
   for(const id of ['stewPot','pawn','salvage','waxPact','silverShears','diceGate','whaleBank','redIndex']){
    const s=createRun({hero:'keeper',seed:'price-'+id,runId:'probe',date:'2026-03-19'})
    const act=EVENTS[id].act
    Object.assign(s,{phase:'event',act,floor:5,totalFloor:15*(act-1)+5,event:{id,outcome:null},hp:20})
    s.deck[0]={id:'allin',gold:true}
    s.deck[1]={id:'raffle',gold:true}
    await p.evaluate(run=>{
     const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
     profile.story.current=null
     profile.run=run
     localStorage[key]=JSON.stringify(profile)
    },s)
    await p.reload()
    await tap('eventPick:0')
    const picked=[]
    if(eventTargets(s,0).count===2){
     await options.first().tap()
     picked.push(0)
    }
    const items=eventTargets(s,0).indices.filter(i=>!picked.includes(i))
    const labels=items.map(i=>eventQuote(s,0,[...picked,i]).label)
    assert(labels.every(Boolean))
    assert.equal(await options.locator('.list-meta .trade-quote').count(),0)
    assert.deepEqual(await options.locator('small + .trade-quote').allTextContents(),labels.map(v=>'→ Получите: '+v))
    await snap('trade-'+id+'-choices-'+width,p)
    await visible(options.first().locator('.trade-quote'))
    await options.first().tap()
    await snap('trade-'+id+'-confirm-'+width,p)
    const result=p.locator('.sheet .trade-quote.final'),confirm=p.locator('.sheet [data-a^="eventApply:"]')
    await visible(result)
    await visible(confirm)
    assert.equal(await result.textContent(),'→ Получите: '+labels[0])
    assert.deepEqual(await data(),s)
    await confirm.tap()
    await p.waitForSelector('.resolved')
    const after=await data()
    const quote=eventQuote(s,0,[...picked,items[0]])
    assert.equal(after.gold,s.gold+(quote.cash||0))
    assert.equal(after.hp,s.hp+(quote.hp||0))
    assert.equal(after.maxHp,s.maxHp+(quote.maxHp||0))
    if(quote.rarity){
     const prize=after.event.loot.find(item=>item.change==='added')
     assert.equal(prize.gold,quote.gold)
     assert.equal(CARDS[prize.id].rarity,quote.rarity)
     if(quote.attack)assert.equal(CARDS[prize.id].type,'attack')
    }
   }
  }finally{await p.close()}
 }
 console.log('Обмен карт · расчёт в выборе, подтверждение и результат на 340 и 390 px')
}
