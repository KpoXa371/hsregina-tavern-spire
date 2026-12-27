const assert=require('node:assert/strict')

module.exports=async function checkIntents(open,snap){
 const {createRun,makeMap,act,available,ENEMIES}=await import('../docs/js/engine.mjs')
 const {CLASSIC}=await import('../docs/js/biomes.mjs')
 const {planFor}=await import('../docs/js/forecast.mjs')
 const {terms}=await import('../docs/js/glossary.mjs')
 const {heroLessons}=await import('../docs/js/tutorial.mjs')
 const p=await open(390,844)
 const names={gold:/краж|золот|монет/i,block:/блок/i,shield:/щит/i,weak:/слабость/i,vuln:/уязвимость/i,str:/сила/i,poison:/яд/i}
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
 function encounter(id){
  const pair=id==='pickpocket'
  const s=createRun({hero:'keeper',seed:'read-intents',runId:'effects-'+id,ascension:pair?7:4,date:'2026-12-27'})
  s.biomes=CLASSIC
  s.act=ENEMIES[id].act
  makeMap(s)
  let node=available(s)[0]
  if(!pair&&s.act<4){
   s.floor=14
   s.path=[s.map.find(n=>n.y===14).id]
   node=s.map.at(-1)
   node.bossId=id
  }
  s.totalFloor=15*(s.act-1)+s.floor
  act(s,{type:'node',id:node.id})
  const b=s.battle
  // Карманник обычно один. Ставим его с Шаманом для проверки двух узких
  // колонок. Урон и все вторичные эффекты рассчитывает сам движок.
  if(pair)b.enemies=['pickpocket','shaman'].map((key,i)=>({
   id:key,step:i?3:1,hp:ENEMIES[key].hp,maxHp:ENEMIES[key].hp,phase:1,scale:1,block:0,status:{}
  }))
  if(id==='bellringer')Object.assign(b.enemies[0],{hp:100,phase:2})
  assert.equal(b.enemies[0].id,id)
  return s
 }
 async function load(s){
  await p.evaluate(({s,seen})=>{
   const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
   profile.run=s
   profile.story.current=null
   profile.profile.tutorial={seen,skipped:true}
   localStorage[key]=JSON.stringify(profile)
  },{s,seen:heroLessons(s.hero).map(v=>v.id)})
  await p.reload()
  await p.waitForFunction(()=>document.querySelector('.battle')&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
  await p.evaluate(()=>document.fonts.ready.then(()=>true))
 }
 async function layout(s){
  const issues=await p.locator('.foe .intent').evaluateAll(nodes=>{
   const errors=[]
   let right=0
   for(const node of nodes){
    const r=node.getBoundingClientRect()
    const foe=node.closest('.foe'),hp=foe.querySelector('.lifebar').getBoundingClientRect()
    if(r.left<right-1||r.right>innerWidth+1||r.top<0||r.bottom>hp.top)errors.push('Границы '+node.innerText)
    if(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)errors.push('Обрезка '+node.innerText)
    right=r.right
    // Проверяем каждую строку текста, даже если переполнение скрыто.
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
    const range=document.createRange()
    let mid
    while(walker.nextNode()){
     const text=walker.currentNode
     if(!text.data.trim()||text.parentElement.closest('svg'))continue
     range.selectNodeContents(text)
     for(const box of range.getClientRects()){
      if(!box.width)continue
      const y=(box.top+box.bottom)/2
      mid??=y
      if(Math.abs(y-mid)>6||box.left<r.left-1||box.right>r.right+1)errors.push('Перенос '+text.data)
     }
    }
   }
   return errors
  })
  assert.deepEqual(issues,[])
  for(const [i,e] of s.battle.enemies.entries()){
   const plan=planFor(s,e),badge=p.locator('#foe'+i+' .intent')
   const text=await badge.innerText()
   assert.doesNotMatch(text,/мон\.|(?:^|[\s·])(?:Бл|Сл|Уяз|Сил|Щит\+)(?=\s|\d)/i)
   assert.equal(await badge.locator('.intent-main').innerText(),plan.mainLabel)
   const extras=plan.rider?[[plan.rider.status,plan.rider.value]]:[]
   if(plan.steal)extras.push(['gold',plan.steal])
   if(plan.bellShield)extras.push(['shield',plan.bellShield])
   assert.equal(await badge.locator('.intent-extra').count(),extras.length)
   for(const [name,n] of extras){
    const chip=badge.locator('.intent-extra[data-effect="'+name+'"]')
    assert(await chip.locator('svg').first().isVisible(),name)
    assert.equal((await chip.innerText()).replace(/\D/g,''),String(n))
    assert.match(await chip.getAttribute('aria-label'),names[name])
   }
  }
 }
 async function explain(id,keys,shot){
  await tap('intent:0')
  const panel=p.locator('.sheet')
  assert.equal(await panel.locator('h2').textContent(),ENEMIES[id].name)
  if(keys.includes('stolen')){
   const text=await panel.innerText()
   assert.match(text,/заблокируйте весь урон/i)
   assert.match(text,/с премией/i)
  }
  for(const key of keys){
   await tap('explain:'+key)
   const detail=await panel.locator('.term-copy').innerText()
   assert(detail.includes(terms[key].desc)&&detail.includes(terms[key].example),key)
  }
  if(shot)await snap(shot,p)
  await tap('back')
 }
 try{
  for(const [id,keys] of [
   ['pickpocket',['stolen','block']],['corsair',['vuln','stolen']],
   ['bellringer',['shield','weak']],['conductor',['str']],['archon',['poison']]
  ]){
   const s=encounter(id)
   await load(s)
   for(const [width,height] of [[340,640],[390,844]]){
    await p.setViewportSize({width,height})
    await layout(s)
    if(id==='pickpocket'||id==='corsair'&&width===390||id==='bellringer'&&width===340)
     await snap('intent-'+id+'-'+width,p)
   }
   await explain(id,keys,id==='corsair'?'intent-steal-help':null)
  }
  // Длинные названия в одной из двух колонок при Возвышении VII.
  const duo=encounter('pickpocket')
  for(const ids of [['imp','boar'],['bombardier','shaman']]){
   const [first,second]=duo.battle.enemies
   Object.assign(first,{id:ids[0],step:ids[0]==='imp'?3:5})
   Object.assign(second,{id:ids[1],step:ids[1]==='boar'?3:5})
   await load(duo)
   for(const [width,height] of [[340,844],[340,640],[390,844]]){
    await p.setViewportSize({width,height})
    await layout(duo)
   }
   if(ids[0]==='imp'){
    await tap('target:0')
    assert.equal(await p.locator('.sheet h2').textContent(),ENEMIES.imp.name)
    await tap('back')
    await explain('imp',['status','discard','exhaust','weak'])
   }
  }
 }finally{await p.close()}
}
