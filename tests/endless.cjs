const assert=require('node:assert/strict')

module.exports=async function checkEndless(open,snap){
 const {score,exitScore,HEROES,endlessRules}=await import('../docs/js/engine.mjs')
 const {biomeFor}=await import('../docs/js/biomes.mjs')
 const p=await open(390,844)
 const find=name=>p.locator('[data-a="'+name+'"]:not([inert] *)').first()
 const tap=name=>find(name).tap()
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
 const load=async state=>{
  await p.evaluate(v=>localStorage['spire.game.v2.guest']=JSON.stringify(v),state)
  await p.reload()
 }
 try{
  const fresh=await read(),profile=fresh.profile
  profile.tutorial={seen:[],skipped:true}
  profile.heroAscension.keeper=profile.selectedAscension.keeper=15
  delete profile.heroPeak
  await load(fresh)
  await tap('levels')
  assert.equal(await find('level:endless').count(),0)
  assert.match(await p.locator('.rank-panel').innerText(),/Победите на XV/)
  await tap('back')
  fresh.history=[{mode:'normal',ascension:15,hero:'keeper',win:true,floor:46,score:4000,runId:'previous'}]
  await load(fresh)
  await tap('levels')
  await tap('level:endless')
  await snap('endless-levels',p)
  await tap('back')
  await find('endless').waitFor()
  await tap('hero:murloc')
  assert.equal(await find('endless').count(),0)
  await tap('hero:keeper')
  await tap('endless')
  await p.locator('.cinema,.atlas,.gifts').first().waitFor()
  const state=await read()
  assert.equal(state.run.mode,'endless')
  assert.equal(state.run.ascension,15)
  assert.equal(state.run.endless,true)
  state.story.current=null

  // Последняя награда III акта получена. Дальше оба решения принимаем кнопками.
  const s=state.run
  Object.assign(s,{phase:'interlude',act:3,floor:16,totalFloor:46,hp:s.maxHp-30})
  Object.assign(s.stats,{fights:29,elites:5,bosses:4,perfect:8})
  await load(state)
  const panel=p.locator('.interlude')
  await panel.waitFor()
  const contents=await panel.innerText()
  assert(contents.includes('Перевал Шпиля')&&contents.includes(biomeFor(s,4).name))
  assert(contents.includes(String(score(s)))&&contents.includes(String(exitScore(s))))
  assert(contents.includes('35%')&&contents.includes('+25%'))
  for(const [width,height] of [[390,844],[360,740],[340,640]]){
   await p.setViewportSize({width,height})
   await snap('endless-interlude-'+width,p)
   assert(await find('exit').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1))
  }
  await tap('climb')
  await p.locator('.atlas').waitFor()
  const next=(await read()).run
  assert.equal(next.act,4)
  assert.equal(next.hp,s.hp+Math.ceil(30*endlessRules(4).heal/100))
  assert.match(await p.locator('.maphead').innerText(),/Акт 4/i)
  assert.equal(await find('seal').count(),0)
  await snap('endless-map-4',p)
  await tap('depth')
  assert.match(await p.locator('.sheet').innerText(),/Испытания Глубины/)
  await tap('back')
  await p.setViewportSize({width:390,height:844})
  state.history.push({mode:'endless',hero:'murloc',act:4,floor:52,win:false,exitedSafely:false,score:4900,runId:'fallen',foe:'poison'})
  await load(state)
  await tap('exit')
  await p.locator('.results').waitFor()
  const result=await read()
  assert(result.run.exitedSafely&&result.run.won)
  assert.equal(result.history[0].score,exitScore(s))
  await snap('endless-result',p)
  await tap('top')
  assert.equal(await find('period:endless').getAttribute('aria-pressed'),'true')
  await p.locator('.ranking').first().waitFor()
  assert.match(await p.locator('#ranking').innerText(),/Вышел с трофеем/)
  assert.match(await p.locator('#ranking').innerText(),/Пал на этаже 52/)
  await snap('endless-top',p)
  await tap('loadout:0')
  await p.locator('.record-build').waitFor()
  assert((await p.locator('.record-summary').innerText()).includes(HEROES[s.hero].name))
  await tap('back')
  await tap('period:all')
  assert.doesNotMatch(await p.locator('#ranking').innerText(),/Вышел с трофеем|Пал на этаже 52/)
  await tap('back')
  await tap('home')
  await tap('stats')
  await tap('journal')
  await tap('loadout:0')
  assert.match(await p.locator('.record-info').innerText(),/Бесконечный/)

  // На VI акте вместо обычного босса ждёт одна из Граней. На IX действует давление.
  for(const n of [6,9]){
   s.act=n-1
   s.biomes=Array.from({length:s.act},(_,i)=>biomeFor(s,i+1).id)
   s.totalFloor=s.act*15+1
   s.floor=15
   s.stats.bosses=s.act+1
   await load(state)
   await panel.waitFor()
   assert.match(await panel.innerText(),/Грань Архонта/)
   if(n===9)assert.match(await panel.innerText(),/С 3-го хода/)
   await snap('endless-depth-'+n,p)
   if(n===9){
    await p.setViewportSize({width:340,height:640})
    await snap('endless-depth-9-340',p)
    assert(await find('exit').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1))
    assert(await p.locator('.pass-content').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
   }
   await tap('climb')
   await p.locator('.atlas').waitFor()
   assert.match(await find('bossPanel').innerText(),/Грань/)
   await tap('bossPanel')
   await p.locator('.facet-rule').waitFor()
   await tap('back')
   const run=(await read()).run
   const rest=run.map.find(v=>v.type==='rest')
   Object.assign(run,{phase:'rest',floor:rest.y,path:[rest.id]})
   await load({...state,run})
   await p.locator('.camp-lines').waitFor()
  }
 }finally{await p.close()}
}
