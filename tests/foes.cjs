const assert=require('node:assert/strict')

// Проверяем и обычное намерение, и вариант Возвышения IV на той же панели.
module.exports=async function checkFoes(open,snap){
 const {createRun,makeMap,act,ENEMIES}=await import('../docs/js/engine.mjs')
 const {CLASSIC}=await import('../docs/js/biomes.mjs')
 const {planFor}=await import('../docs/js/forecast.mjs')
 const p=await open(390,844)
 const one=cmd=>p.locator('[data-a="'+cmd+'"]').first()
 const tap=cmd=>one(cmd).tap()
 const checkIntent=async plan=>{
  const badge=one('intent:0')
  assert.equal(await badge.locator('.intent-main').innerText(),plan.mainLabel)
  assert.deepEqual(await badge.locator('.intent-extra').evaluateAll(nodes=>
   nodes.map(n=>[n.dataset.effect,n.getAttribute('aria-label'),Number(n.textContent.replace(/\D/g,''))])
  ),plan.extras.map(({effect,label,value})=>[effect,label,value]))
 }
 const ready=()=>p.waitForFunction(()=>!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 try{
  // Те же данные читают плашка под ХП, окно статуса, Словарь и намерение.
  for(const [id,key,value] of [['cellarOgre','unguarded','4'],['mirrorGolem','mirror','Навык'],['smelter','pressDie','Атака']]){
   // Выбираем настоящий бой по составу, а не по позиции героя в пуле.
   const cardId=key==='mirror'?'guard':'strike'
   let s
   for(let n=0;n<200;n++){
    const run=createRun({runId:'tactics',seed:'encounter-'+n,date:'2026-03-20',hero:'keeper'})
    run.biomes=CLASSIC
    run.act=ENEMIES[id].act
    makeMap(run)
    const node=run.map.find(v=>v.y===(id==='smelter'?15:8))
    node.type=ENEMIES[id].type
    run.path=[run.map.find(v=>v.next.includes(node.id)).id]
    act(run,{type:'node',id:node.id})
    if(run.battle.enemies[0].id===id&&run.battle.hand.some(c=>c.id===cardId)){s=run;break}
   }
   assert(s,id)
   if(key!=='unguarded')act(s,{type:'play',index:s.battle.hand.findIndex(c=>c.id===cardId),target:0})
   await p.evaluate(run=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=run
    profile.story.current=null
    localStorage[key]=JSON.stringify(profile)
   },s)
   await p.reload()
   await p.waitForSelector('.battle')
   await ready()
   const badge=one('status:'+key)
   assert.equal((await badge.textContent()).trim(),value)
   assert((await badge.getAttribute('aria-label')).endsWith(' '+value))
   await badge.tap()
   const text=await p.locator('.sheet-body').innerText()
   assert(text.includes(key==='unguarded'?'Чтобы закрыть брешь':key==='mirror'?'сыграть Атаку':'сыграть Навык'))
   assert.doesNotMatch(text,/рыси|голему|навык добора/i)
   await snap('status-'+key,p)
   await tap('back')
   await tap('dictionary')
   assert((await one('explain:'+key).textContent()).endsWith(' · '+value))
   await tap('back')
   await tap('intent:0')
   assert((await p.locator('.sheet').innerText()).includes(' · '+value))
   await tap('back')
  }
  const {terms}=await import('../docs/js/glossary.mjs')
  for(const id of ['dealer','smelter','bellringer','cooper','ledger','loom','crucible','falconer','glassQueen']){
   const def=ENEMIES[id]
   const s=createRun({hero:'keeper',seed:'bosses-4',date:'2026-03-19',ascension:4,runId:'enemy-'+id})
   s.biomes=CLASSIC
   s.act=def.act;s.floor=14;s.totalFloor=s.act*15-1
   makeMap(s)
   const start=s.map.find(v=>v.y===14)
   s.path=[start.id]
   const node=s.map.at(-1)
   node.bossId=id
   act(s,{type:'node',id:node.id})
   const b=s.battle,e=b.enemies[0]
   e.hp=Math.floor(e.maxHp/2)+1
   b.hand=[id==='dealer'?'haymaker':'strike',id==='smelter'?'strike':'guard','guard','strike','toast'].map(id=>({id,uid:b.nextUid++}))
   b.initial=b.hand.map(c=>c.uid)
   await p.evaluate(run=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=run
    profile.story.current=null
    localStorage[key]=JSON.stringify(profile)
   },s)
   await p.reload()
   await p.waitForSelector('.battle')
   await ready()
   await checkIntent(planFor(s,e))
   await tap('intent:0')
   assert.equal(await p.locator('.sheet h2').textContent(),def.name)
   assert((await p.locator('.sheet').textContent()).includes(def.desc))
   await snap('v40-'+id+'-info',p)
   await tap('back')
   await tap('select:0')
   await tap('target:0')
   await p.waitForFunction(()=>JSON.parse(localStorage['spire.game.v2.guest']).run.battle.enemies[0].phase===2)
   await ready()
   const now=await saved()
   const boss=now.battle.enemies[0]
   await checkIntent(planFor(now,boss))
   assert.ok((await p.locator('.foename').innerText()).includes('· II'))
   await snap('v40-'+id+'-phase2',p)
   const overflow=await p.locator('.intent').evaluate(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
   assert(!overflow,'Обрезано намерение '+id)
   if(def.phaseTraits){
    const [key,val]=Object.entries(def.phaseTraits)[0]
    assert.equal(boss.status[key],val)
    assert.equal(await one('status:'+key).innerText(),String(val))
    await tap('status:'+key)
    assert((await p.locator('.sheet-body').innerText()).includes(terms[key].desc),id)
    await tap('back')
    for(const width of [340,390,1280]){
     await p.setViewportSize({width,height:844})
     await snap('v50-'+id+'-'+width,p)
     await checkIntent(planFor(now,boss))
     const clipped=await p.locator('.foe .intent, .foe .statuses, .foe .foename').evaluateAll(nodes=>nodes
      .filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
      .map(el=>el.innerText))
     assert.deepEqual(clipped,[],id+' · '+width)
    }
    await p.setViewportSize({width:390,height:844})
   }else if(id==='dealer'){
    assert.equal(boss.block,6)
    assert(now.battle.draw.some(c=>c.id==='scam'))
   }else{
    await tap('select:0')
    await tap(id==='smelter'?'target:0':'cast')
    await p.waitForFunction(()=>JSON.parse(localStorage['spire.game.v2.guest']).run.battle.plays===2)
    await ready()
    const after=await saved()
    const next=after.battle.enemies[0]
    await checkIntent(planFor(after,next))
    if(id==='smelter'){
     assert.equal(next.status.storedHeat,3)
     assert.equal(next.block,8)
    }else{
     assert.equal(planFor(now,boss).bellShield,1)
     assert(!planFor(after,next).bellShield)
    }
   }
  }
  // Пират ведёт все шесть разговоров. Каждую страницу сравниваем со сценарием.
  const {storyState,invite,script,bossChapter}=await import('../docs/js/story.mjs')
  const {rivalTalk}=await import('../docs/js/boss-stories.mjs')
  for(const id of ['dealer','smelter','bellringer'])for(const stage of ['before','after']){
   const key=bossChapter(stage,ENEMIES[id].act,id)
   const run=createRun({hero:'pirate',seed:'pirate-talks',date:'2026-03-19',runId:'pirate-talks-'+id})
   run.biomes=CLASSIC
   makeMap(run)
   const story=storyState()
   story.seen.push('prologue')
   invite(story,key,'pirate',run)
   await p.evaluate(({run,story})=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    localStorage[key]=JSON.stringify({...profile,run,story})
   },{run,story})
   await p.reload()
   await p.waitForSelector('.cinema')
   const pages=script(key,'pirate',undefined,run)
   const words=[]
   for(const [index,slide] of pages.entries()){
    if(index)await tap('advance')
    await p.waitForFunction(text=>document.querySelector('.comic-words')?.getAttribute('aria-label')===text,slide.lines[0].text)
    const panel=await p.locator('.comic-words').evaluateAll(nodes=>nodes.map(el=>({
     text:el.getAttribute('aria-label'),role:el.closest('.comic-panel').className,
     box:el.getBoundingClientRect().toJSON()
    })))
    assert.deepEqual(panel.map(v=>v.text),slide.lines.map(v=>v.text))
    for(const {text,role,box} of panel){
     assert(box.left>=0&&box.right<=390&&box.height>0,key+' · '+text)
     if(role.includes('comic-mascot'))words.push(text)
    }
    if(index===(stage==='before'?1:0))await snap('v40-'+id+'-'+stage,p)
   }
   if(stage==='before')assert(words.includes(rivalTalk[key].tip),key+' · совет Леди HSRegina')
  }
 }finally{await p.close()}
}
