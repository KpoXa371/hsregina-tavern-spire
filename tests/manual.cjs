const assert=require('node:assert/strict')

module.exports=async function checkManuals(open,snap){
 const {createRun,act,available,potionSlots,POTIONS,HEROES}=await import('../docs/js/engine.mjs')
 const {heroBuilds}=await import('../docs/js/synergy.mjs')
 const p=await open(390,844)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
 const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&!document.querySelector('#game').inert,selector)
 const load=async(run,selector)=>{
  await p.evaluate(run=>{
   const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
   profile.run=run
   profile.story.current=null
   profile.profile.tutorial={seen:[],skipped:run.phase!=='reward'}
   localStorage[key]=JSON.stringify(profile)
  },run)
  await p.reload()
  await ready(selector)
 }
 const enter=(ascension,type)=>{
  const s=createRun({hero:'keeper',seed:'belt-369',ascension,runId:'belt',date:'2026-12-26'})
  s.potions=['aegis','reforge','catalysis'].slice(0,potionSlots(s))
  const node=available(s)[0]
  node.type=type
  act(s,{type:'node',id:node.id})
  if(type==='fight'||type==='elite'){
   s.battle.enemies[0].hp=1
   s.battle.hand[0]={id:'strike',gold:false,uid:s.battle.hand[0].uid}
   act(s,{type:'play',index:0,target:0})
   assert(s.reward.lostPotion)
  }
  return s
 }
 const fits=async sel=>{
  const clipped=await p.locator(sel).evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>[e.className,e.textContent.slice(0,40)]))
  assert.deepEqual(clipped,[],sel)
 }
 const checkBelt=async n=>{
  await fits('.belt,.potions,.lost-potion,.swap-options,.swap-choice,.swap-inspect,.swap-now,.new-brew,.bag-gift')
  for(const sel of ['.belt .potions','.swap-options']){
   const items=p.locator(sel+'>*')
   assert.equal(await items.count(),n)
   assert(await items.evaluateAll(els=>els.every((el,i)=>{
    const box=el.getBoundingClientRect()
    return box.left>=0&&box.right<=innerWidth&&box.width>=30&&
     Math.abs(box.top-els[0].getBoundingClientRect().top)<1&&
     (!i||box.left>=els[i-1].getBoundingClientRect().right)
   })),sel+' · '+n+' ячейки в один ряд')
  }
 }
 try{
  await ready('.landing')
  for(const hero of Object.keys(HEROES)){
   await tap('hero:'+hero)
   if(hero==='pack')await snap('home-pack',p)
   await tap('heroGuide')
   assert.equal(await p.locator('.manual-banner h3').innerText(),HEROES[hero].name)
   assert.equal(await p.locator('.manual-rule p').count(),3)
   assert.equal(await p.locator('.guide-branch').count(),5)
   assert.equal(await p.locator('.guide-repeat').count(),0)
   await fits('.manual-rule,.guide-branch,.manual-banner')
   await snap('manual-'+hero,p)
   if(hero==='pack'){
    await p.locator('.guide-branch').last().scrollIntoViewIfNeeded()
    await snap('manual-branches',p)
    await tap('build:'+heroBuilds[hero][0])
    assert.match(await p.locator('.sheet h2').first().innerText(),/Коллекция/)
    await tap('back')
    assert.equal(await p.locator('.manual-banner h3').innerText(),HEROES[hero].name)
   }
   await tap('back')
  }
  await tap('help')
  assert.equal(await p.locator('.guide-list button').count(),Object.keys(HEROES).length)
  await snap('manual-help',p)
  for(const hero of Object.keys(HEROES)){
   await p.locator('.guide-list [data-a="helpHero:'+hero+'"]').tap()
   assert.equal(await p.locator('.manual-banner h3').innerText(),HEROES[hero].name)
   await tap('back')
  }
  await tap('back')
  const battle=createRun({hero:'pack',seed:'guide-pause',runId:'manual',date:'2026-12-26'})
  act(battle,{type:'node',id:available(battle)[0].id})
  await load(battle,'.battle')
  await tap('pause')
  await tap('help')
  assert((await p.locator('.my-guide').innerText()).includes(HEROES.pack.name))
  await p.locator('.guide-list [data-a="helpHero:mech"]').tap()
  assert.equal(await p.locator('.guide-repeat').count(),0)
  await tap('back')
  await p.locator('.my-guide').tap()
  assert.equal(await p.locator('.guide-repeat').count(),1)
  await snap('manual-from-pause',p)
  await tap('back')
  await tap('back')
  await tap('back')
  assert.deepEqual(await read(),battle)
  for(const [asc,type] of [[0,'fight'],[11,'fight'],[0,'elite']]){
   const s=enter(asc,type),n=potionSlots(s),found=s.reward.lostPotion
   const swap=type==='elite'?3:1
   await load(s,'.lost-potion')
   assert.equal(await p.locator('.potions.awaiting-swap .bottle').count(),n)
   if(type==='elite'){
    assert.equal(n,4)
    assert.equal(s.reward.relic,'potionBag')
    assert.equal(s.reward.bagPotion,s.potions[3])
    assert.equal(await p.locator('.bag-gift b').innerText(),POTIONS[s.reward.bagPotion].name)
    assert.equal(await p.locator('.bag-gift p').innerText(),POTIONS[s.reward.bagPotion].desc)
   }
   assert(await p.locator('.lost-potion').evaluate(e=>{
    const rect=e.getBoundingClientRect(),view=e.closest('.view').getBoundingClientRect()
    return rect.top>=view.top-1&&rect.bottom<=view.bottom+1
   }),'После обучения игрок должен видеть весь блок замены')
   assert((await p.locator('.lost-potion .belt-warning').innerText()).includes(n+' / '+n))
   assert.equal(await p.locator('.new-brew p').innerText(),POTIONS[found].desc)
   await checkBelt(n)
   await snap('belt-'+n,p)
   if(!asc){
    await p.setViewportSize({width:340,height:640})
    await p.locator('.lost-potion').scrollIntoViewIfNeeded()
    await snap(n===4?'belt-4-small':'belt-small',p)
    await checkBelt(n)
    if(n===4){
     await tap('potion:3')
     assert.equal(await p.locator('.sheet h2').innerText(),POTIONS[s.potions[3]].name)
     await tap('back')
    }
    await p.setViewportSize({width:390,height:844})
   }
   await p.locator('.swap-inspect').nth(swap).tap()
   assert((await p.locator('.sheet-body').innerText()).includes(POTIONS[s.potions[swap]].desc))
   await snap('belt-inspect-'+n,p)
   await tap('back')
   assert.deepEqual((await read()).potions,s.potions)
   if(asc){
    await p.locator('.swap-inspect').nth(1).tap()
    await p.locator('.sheet [data-a="discardPotion:1"]').tap()
   }else await p.locator('.swap-now').nth(swap).tap()
   await ready('.brew-received')
   assert.equal(await p.locator('.awaiting-swap,.lost-potion').count(),0)
   assert((await p.locator('.brew-received').innerText()).includes('Зелье добавлено на пояс'))
   await snap('belt-replaced-'+n,p)
   await p.reload()
   await ready('.brew-received')
   assert.deepEqual((await read()).potions,[...s.potions.filter((_,i)=>i!==swap),found])
   await tap('claim:0')
   await ready('.atlas')
   if(n===4){
    await tap('potion:3')
    assert.equal(await p.locator('.sheet h2').innerText(),POTIONS[found].name)
    await tap('drop:3')
    await tap('discardPotion:3')
    assert.equal(await p.locator('.potions>.empty').count(),1)
    assert.equal(await p.locator('.potions>.bottle').count(),3)
   }
  }
  const shop=enter(0,'shop')
  await load(shop,'.belt-warning')
  await p.locator('.belt-warning').scrollIntoViewIfNeeded()
  await snap('belt-shop',p)
  await tap('item:'+shop.shop.items.findIndex(g=>g.type==='potion'))
  assert.equal(await p.locator('.sheet .belt-warning').count(),1)
  await snap('belt-shop-buy',p)
  await tap('back')
  const event=enter(0,'event')
  event.event.id='coupon'
  await load(event,'.comic-event .belt-warning')
  await snap('belt-event',p)
  await tap('potion:0')
  await tap('drop:0')
  await tap('discardPotion:0')
  assert.equal(await p.locator('.belt-warning').count(),0)
  assert(await p.locator('[data-a="choose:1"]').isEnabled())
 }finally{await p.close()}
}
