const assert=require('node:assert/strict')

// Независимый профиль с воспроизводимыми состояниями боя для проверки жестов и таймингов.
module.exports=async function gestures(open,snap){
 const {createRun,act}=await import('../docs/js/engine.mjs')
 const p=await open(390,844)
 const client=await p.context().newCDPSession(p)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
 const ready=()=>p.waitForFunction(()=>!!document.querySelector('.battle')&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const start=async s=>{
  await p.evaluate(run=>{
   const k='spire.game.v2.guest',profile=JSON.parse(localStorage[k])
   profile.run=run
   profile.story.current=null
   profile.profile.tutorial={seen:[],skipped:true}
   localStorage[k]=JSON.stringify(profile)
  },s)
  await p.reload();await ready()
 }
 const s=createRun({seed:'gesture-2',runId:'ui-2',hero:'keeper',date:'2026-01-03'})
 act(s,{type:'node',id:'a1f1x0'})
 const b=s.battle
 const foe=(id,hp,status={},block=0)=>({id,hp,maxHp:40,phase:1,step:0,status,block,scale:1})
 b.enemies=[foe('rat',27,{shield:1}),foe('goblin',8,{vuln:1},3)]
 b.hand=['strike','guard','twins','goldleaf','barricade'].map((id,i)=>({id,uid:i+21,gold:false}))
 b.nextUid=30;b.status={str:4,weak:2}
 s.potions=['fire','thunder','divine']
 const value=selector=>p.locator(selector).first().textContent()
 const buff='[data-hand="0"] .card-desc .live-num.up'
 const state=structuredClone(s)
 state.battle.status={weak:2,dex:3,nextFree:1}
 await start(state)
 assert.equal(await value('[data-hand="0"] .live-num.down'),'4')
 assert.equal(await value('[data-hand="1"] .live-num.up'),'8')
 assert.equal(await value('[data-hand="1"] .pip.discounted'),'0')
 await tap('select:1')
 assert.equal(await value('.actionbar .live-num.up'),'8')
 await tap('zoom')
 assert.equal(await value('.card.full .live-num.up'),'8')
 assert.equal(await value('.card.full .discounted'),'0')
 await tap('back')
 await snap('buff-debuff',p)
 await start(s)
 await tap('select:0')
 assert.equal(await value(buff),'7')
 assert.equal(await value('.actionbar .live-num.up'),'7')
 await p.locator('#foe1 .creature').hover()
 await p.waitForFunction(()=>document.querySelector('.actionbar .live-num.up').textContent==='11')
 assert.equal(await value(buff),'11')
 assert.equal(await value('[data-hand="2"] .live-num.up'),'10')
 await p.locator('#foe0 .creature').hover()
 await p.waitForFunction(()=>document.querySelector('.actionbar .live-num.up').textContent==='7')
 assert.equal(await p.locator('#foe1 .lethal').count(),1)
 assert.equal(await p.locator('#foe0 .preview-note').textContent(),'Щит −1')
 assert.equal(await p.locator('#foe1 .preview-strip').evaluate(el=>el.style.width),'20%')
 await snap('lethal',p)
 await tap('cancel')
 await tap('potion:1');await tap('use:1')
 assert.equal(await p.locator('#foe1 .lethal').count(),1)
 await tap('cancel')
 await tap('dictionary')
 assert.equal(await p.locator('.enemy-plan').count(),2)
 await tap('back')
 const center=async selector=>{
  const r=await p.locator(selector).boundingBox()
  return {x:r.x+r.width*.45,y:r.y+r.height*.54}
 }
 const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:1}]:[]})
 const origin=await center('[data-hand="0"]')
 const left=await center('#foe0 .creature'),right=await center('#foe1 .creature')
 await touch('touchStart',origin)
 await touch('touchMove',{x:origin.x+12,y:origin.y-55})
 await touch('touchMove',left)
 await p.waitForSelector('#foe0.aim')
 await touch('touchMove',right)
 await p.waitForSelector('#foe1.aim')
 assert.equal(await p.locator('#foe0 .preview-note').count(),0)
 assert.equal(await p.locator('.bfx-guide').count(),1)
 assert.equal(await value(buff),'11')
 assert.equal(await value('.actionbar .live-num.up'),'11')
 await snap('touch-aim',p)
 await touch('touchEnd')
 await p.waitForFunction(()=>JSON.parse(localStorage['spire.game.v2.guest']).run.stats.cardsPlayed===1)
 await ready()
 const played=await read()
 assert.equal(played.battle.enemies[0].hp,27)
 assert.equal(played.battle.enemies[1].hp,0)
 assert.equal(await p.locator('.bfx-guide').count(),0)
 assert.equal(await p.locator('.foe').count(),1)
 await tap('select:0');await tap('cast');await ready()
 assert.equal((await read()).battle.block,5)

 b.enemies=[foe('goblin',40),foe('barrel',40)]
 b.status={};b.block=2
 await start(s)
 const timing=async fast=>{
  await p.evaluate(()=>{
   const root=document.getElementById('stage')
   const record=window.timeline={active:[],elapsed:null,overlap:false}
   let startTime
   const observer=new MutationObserver(()=>{
    if(root.classList.contains('bfx-running')){
     startTime??=performance.now()
     const list=document.querySelectorAll('.foe.bfx-active')
     if(list.length>1)record.overlap=true
     if(list.length&&record.active.at(-1)?.id!==list[0].id)record.active.push({id:list[0].id,at:performance.now()-startTime})
    }else if(startTime!==undefined){
     record.elapsed=performance.now()-startTime
     observer.disconnect()
    }
   })
   observer.observe(root,{subtree:true,attributes:true,attributeFilter:['class']})
  })
  await tap('end')
  if(fast)await p.touchscreen.tap(188,418)
  await p.waitForFunction(()=>window.timeline.elapsed!==null)
  await ready()
  return p.evaluate(()=>window.timeline)
 }
 const normal=await timing(false)
 assert.deepEqual(normal.active.map(v=>v.id),['foe0','foe1'])
 assert.equal(normal.overlap,false)
 assert(normal.elapsed>=710,JSON.stringify(normal))
 const outcome=await read()
 assert.equal(outcome.hp,s.hp-5)
 assert.equal(outcome.battle.enemies[1].block,7)
 await start(s)
 const fast=await timing(true)
 assert(fast.elapsed<normal.elapsed,JSON.stringify({normal,fast}))
 assert.deepEqual(await read(),outcome)
 console.log('Два врага, по очереди',JSON.stringify({normal,fast}))

 b.triplets={strike:2}
 await start(s);await tap('select:0');await tap('target:0')
 await p.waitForSelector('.bfx-comment')
 assert.match(await p.locator('.bfx-comment').textContent(),/триплет/i)
 await ready()
 assert.equal(await p.locator('.bfx-face svg').count(),1)
 await snap('mini-mascot',p)
 await p.waitForSelector('.bfx-comment',{state:'detached',timeout:3300})

 await p.setViewportSize({width:340,height:640})
 await start(s);await tap('select:1')
 await snap('duo-small',p)
 const overlaps=await p.evaluate(()=>{
  const box=el=>el.getBoundingClientRect()
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
  const tested=[...document.querySelectorAll('.turnhead button,.rowplay button,.actionbar button,.piles button,.hud header button,.bottle,.intent,.creature,.status,.handcard.chosen')]
  return tested.filter((el,i)=>tested.slice(i+1).some(other=>overlap(box(el),box(other)))).map(el=>el.dataset.a)
 })
 assert.deepEqual(overlaps,[])
 const herbs=createRun({seed:'gesture-2',runId:'ui-3',hero:'alchemist',date:'2026-01-03'})
 act(herbs,{type:'node',id:'a1f1x0'})
 herbs.battle.hand=['slice','guard','gem','jolt','strike'].map((id,i)=>({id,uid:i+21,gold:false}))
 herbs.battle.enemies=[foe('rat',40,{vuln:2})]
 // Огранка даёт Силу только до конца хода и Блок самому камню, не Ловкость.
 herbs.battle.status.enrich=1
 await start(herbs)
 assert.equal(await value(buff),'10')
 assert.deepEqual(await p.locator('[data-hand="2"] .live-num.up').allTextContents(),['1','6'])
 await tap('select:2')
 assert.match(await value('.actionbar .action-text'),/1 Силы до конца хода.*6 Блока/)
 await snap('gem-small',p)
 await tap('cast');await ready()
 assert.equal((await read()).battle.block,6)
 assert.equal(await p.locator('[data-hand="1"] .live-num.up').count(),0)
 assert.equal(await value('[data-hand="1"] .card-desc'),'+5 Блока.')
 assert.equal(await value(buff),'13')
 assert.equal(await value('[data-hand="3"] .live-num.up'),'12')
 await p.close()
}
