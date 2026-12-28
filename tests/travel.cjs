const assert=require('node:assert/strict')

// Браузер сохраняет журналы появившихся эффектов: даже медленный CI увидит краткую вспышку.
module.exports=async function checkTravel(open,snap){
 const {createRun,act,makeMap,RELICS}=await import('../docs/js/engine.mjs')
 const p=await open(390,844)
 const key='spire.game.v2.guest'
 const fresh=()=>createRun({hero:'keeper',seed:'travel-test',runId:'travel',date:'2026-03-20'})
 const tap=a=>p.locator('[data-a="'+a+'"]').first().tap()
 const read=()=>p.evaluate(k=>JSON.parse(localStorage[k]).run,key)
 const scene=name=>p.locator('#stage[data-page="'+name+'"]').waitFor()
 const effect=cls=>p.waitForFunction(cls=>window.sawEffect.has(cls),cls)
 async function enter(s){
  await p.evaluate(([k,run])=>{
   const profile=JSON.parse(localStorage[k])
   profile.run=run
   profile.story.current=null
   localStorage[k]=JSON.stringify(profile)
  },[key,s])
  await p.reload()
  await scene(s.phase)
  await p.evaluate(()=>{
   window.sawEffect=new Set()
   const watch=new MutationObserver(records=>{
    for(const entry of records)for(const el of entry.addedNodes)
     if(el.classList)for(const part of [el,...el.querySelectorAll('[class*="way-"]')])
      for(const name of part.classList)if(name.startsWith('way-'))window.sawEffect.add(name)
   })
   watch.observe(document.getElementById('stage'),{childList:true,subtree:true})
  })
 }
 try{
  await p.emulateMedia({reducedMotion:'no-preference'})
  const route=fresh()
  route.path=['a1f1x0'];route.floor=route.totalFloor=1
  await enter(route)
  const node=p.locator('[data-a="node:a1f2x0"]')
  assert.equal(await node.evaluate(n=>getComputedStyle(n,'::before').animationName),'way-pulse')
  assert.equal(await p.locator('.node.rest').first().evaluate(n=>getComputedStyle(n,'::after').animationName),'none')
  await node.tap()
  await effect('way-glow')
  await scene('shop')
  assert.equal(await p.locator('#stage').getAttribute('data-climate'),'0')
  const shop=await read()
  shop.gold=1500
  shop.potions=['fire']
  const forSale=shop.shop.items.filter(i=>i.type==='relic').map(i=>i.id)
  shop.relics=Object.keys(RELICS).filter(id=>!forSale.includes(id)).slice(0,12)
  await enter(shop)
  for(const type of ['relic','potion']){
   const i=shop.shop.items.findIndex(n=>n.type===type)
   assert.ok(i>=0)
   await p.evaluate(()=>window.sawEffect.clear())
   await tap('item:'+i)
   await tap('buy:'+i)
   await effect('way-loot');await effect('way-coin');await effect('way-ring')
   const saved=await read()
   assert.ok(saved[type==='relic'?'relics':'potions'].includes(shop.shop.items[i].id))
   if(type==='relic'){
    const rail=p.locator('.belt .relics')
    assert.ok(await rail.evaluate(el=>el.scrollLeft>0&&el.lastElementChild.getBoundingClientRect().right<=el.getBoundingClientRect().right+1))
    await snap('motion-relic',p)
   }
  }
  await tap('remove');await tap('forget:deck:0');await tap('erase:0')
  await effect('way-flake')
  await p.waitForFunction(k=>JSON.parse(localStorage[k]).run.removals===1,key)
  assert.equal((await read()).deck.length,shop.deck.length-1)
  await p.setViewportSize({width:340,height:640})
  const camp=fresh()
  camp.phase='rest';camp.hp-=20
  await enter(camp)
  assert.equal(await p.locator('.sceneicon>svg>g>g').first().evaluate(el=>getComputedStyle(el).animationName),'way-fire')
  await tap('forge');await tap('smith:deck:0');await tap('improve:0')
  await effect('way-hammer');await effect('way-star')
  await snap('motion-forge',p)
  await p.locator('.forge-stage.forged .forge-continue').tap()
  await scene('map')
  assert.equal((await read()).deck[0].gold,true)
  await enter(camp)
  await tap('rest')
  await effect('way-heal')
  await scene('map')
  assert.ok((await read()).hp>camp.hp)
  const elite=fresh()
  elite.map[0].type='elite'
  act(elite,{type:'node',id:elite.map[0].id})
  const foe=elite.battle.enemies[0]
  Object.assign(foe,{hp:1,block:0,status:{}})
  elite.battle.hand[0]={id:'strike',uid:elite.battle.hand[0].uid}
  await enter(elite)
  await tap('select:0');await tap('target:0')
  await scene('reward')
  await effect('way-coin');await effect('way-loot');await effect('way-ring')
  assert.equal((await read()).relics.length,elite.relics.length+1)
  await snap('motion-reward',p)
  for(const chapter of [1,2,3,4]){
   const s=fresh()
   s.act=chapter;makeMap(s)
   act(s,{type:'node',id:s.map[0].id})
   s.hp=2
   Object.assign(s.battle.enemies[0],{id:'drone',step:0,hp:3,maxHp:100,scale:5})
   await enter(s)
   assert.equal(await p.locator('#stage').getAttribute('data-climate'),String(({cellar:1,forge:2,citadel:3,harbor:5,greenhouse:6,hearth:7,library:8})[s.biomes[chapter-1]]||chapter))
   assert.equal(await p.locator('#fighter.idle-hurt').count(),1)
   const edge=await p.locator('.battle.critical').evaluate(el=>{
    const style=getComputedStyle(el,'::after')
    return [style.backgroundImage,style.animationName,style.pointerEvents]
   })
   assert.match(edge[0],/radial-gradient/)
   assert.deepEqual(edge.slice(1),['none','none'])
   assert.equal(await p.locator('.foe.idle-hurt.idle-air.idle-windup').count(),1)
   const first=await p.locator('#atmosphere').evaluate(el=>el.toDataURL())
   assert.notEqual(first,'data:,')
   await p.waitForFunction(value=>document.querySelector('#atmosphere').toDataURL()!==value,first)
   if(chapter===2)await snap('motion-forge-floor',p)
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await enter(camp)
  await tap('rest');await scene('map')
  assert.deepEqual(await p.evaluate(()=>[...window.sawEffect]),[])
  const still=()=>p.locator('#atmosphere').evaluate(el=>el.toDataURL())
  const frozen=await still()
  assert.notEqual(frozen,'data:,')
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  assert.equal(await still(),frozen)
 }finally{
  await p.close()
 }
}
