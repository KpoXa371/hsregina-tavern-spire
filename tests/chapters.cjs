const assert=require('node:assert/strict')

// Проверяем и сам переход с седьмого этажа, и возврат из лупы в ту же развилку.
module.exports=async function chapters(open,snap){
 const {createRun,makeMap,CARDS,POTIONS}=await import('../docs/js/engine.mjs')
 const {script,storyState,storyPerk,invite}=await import('../docs/js/story.mjs')
 for(const [w,h] of [[340,740],[390,844],[1280,920]]){
  const mobile=w<500,p=await open(w,h,mobile,true)
  const click=async cmd=>{
   const button=p.locator('[data-a="'+cmd+'"]:not([inert] *)').first()
   await button[mobile?'tap':'click']()
  }
  const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
  const fixture=part=>{
   const s=createRun({hero:'dragon',seed:'post-'+part,mode:'normal',date:'2026-12-27',runId:'test-post-'+part})
   s.act=part;s.floor=7;s.totalFloor=7+15*(part-1);s.phase='rest';s.hp-=10
   makeMap(s)
   s.path=[s.map.find(n=>n.y===7).id]
   return s
  }
  const load=async(run,story,sel)=>{
   await p.evaluate(([run,story])=>{
    const key='spire.game.v2.guest',data=JSON.parse(localStorage[key])
    data.run=run
    data.story=story
    data.profile.tutorial={seen:[],skipped:true}
    localStorage[key]=JSON.stringify(data)
   },[run,story])
   await p.reload()
   await p.waitForSelector(sel)
  }
  const page=async(key,i,name)=>{
   const scene=script(key,'dragon')[i]
   assert.equal(await p.locator('.cinema h2').textContent(),scene.title)
   assert.equal(await p.locator('.manga.shot-'+scene.shot).count(),1)
   assert.deepEqual(await p.locator('.comic-mascot .comic-balloon-body b').allTextContents(),
    scene.lines.filter(line=>line.who==='mascot').map(()=>'Леди HSRegina'))
   const lines=p.locator('.comic-words')
   assert.deepEqual(await lines.evaluateAll(els=>els.map(e=>e.getAttribute('aria-label'))),scene.lines.map(l=>l.text))
   await p.locator('.manga').click()
   const overflow=await p.locator('.comic-balloon-body b,.comic-words,.sceneactions button,.comic-choice,.comic-gifts').evaluateAll(els=>els.filter(e=>{
    const r=e.getBoundingClientRect(),frame=e.closest('.comic-balloon')?.getBoundingClientRect()
    if(frame&&(r.left<frame.left||r.right>frame.right))return true
    return e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1||r.right>innerWidth+1||r.left< -1||
     (frame&&(r.top<frame.top||r.bottom>frame.bottom))
   }).map(e=>[e.className,e.textContent.slice(0,40)]))
   assert.deepEqual(overflow,[],[w,key,i].join(' · '))
   if(name)await snap('chapters-'+w+'-'+name,p)
  }
  const tale=storyState()
  tale.seen.push('prologue')
  try{
   for(let i=0;i<4;i++){
    await page('prologue',i,i===3?'gifts':i===2&&w===390?'flour':'')
    if(i===3){
     const rects=await p.locator('.comic-gifts > svg').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()))
     assert.equal(rects.length,7)
     assert(rects.every(r=>r.height>=39&&r.width>=39))
    }
    await click('advance')
   }
   for(let part=1;part<=3;part++){
    const run=fixture(part),key='mid'+part
    await load(run,tale,'.campfire')
    await click('rest')
    if(part<3){await click('study:0');await click('accessory:0')}
    await p.waitForSelector('.cinema')
    for(let i=0;i<3;i++){
     await page(key,i,i===2?key:w===390?key+'-'+i:'')
     if(i!==2)await click('advance')
    }
    const idx=part===1?1:0
    const perk=storyPerk(run,key,idx)
    const preview=p.locator('.sceneactions .choice-zoom')
    assert.equal(await preview.count(),1)
    await preview.click()
    assert((await p.locator('.sheet').innerText()).includes((perk.type==='card'?CARDS:POTIONS)[perk.id].name))
    await click('back')
    assert.equal((await read()).story.current.reply,null)
    await click('reply:'+idx)
    assert.equal((await read()).story.choices[key+'-dragon'],idx)
    await page(key,2,w===390?key+'-reply':'')
    await click('advance')
    await p.waitForSelector('.node.live')
   }
   for(const key of ['ending','secret']){
    const story=structuredClone(tale),run=fixture(3)
    run.phase='result';run.won=true;run.trueEnding=key==='secret'
    invite(story,key,'dragon',run)
    await load(run,story,'.cinema')
    for(let i=0;i<4;i++){
     await page(key,i,i===3?key:'')
     if(i!==3)await click('advance')
    }
    await click('reply:0')
    assert.equal((await read()).story.current.page,3)
    assert.equal((await read()).story.current.reply,0)
   }
   if(w===390)for(const [i,id] of ['tornStub','chute','brassTube','cheerReel','cocoaFinal','oddsDesk'].entries()){
    const run=fixture(1+Math.floor(i/2))
    run.phase='event';run.event={id,outcome:null}
    await load(run,tale,'.event-scene')
    await snap('chapters-'+id,p)
    const preview=p.locator('.comic-event .event-zoom').first()
    await preview.click()
    await p.waitForSelector('.sheet .card.full')
    await click('back')
    assert.equal((await read()).run.event.outcome,null)
   }
  }finally{await p.close()}
 }
}
