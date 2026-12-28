const assert=require('node:assert/strict')
module.exports=async function checkDragon(open,snap){
 const {createRun,act,available,HEROES}=await import('../docs/js/engine.mjs')
 const {heroBuilds}=await import('../docs/js/synergy.mjs')
 for(const w of [340,390,1280]){
  const p=await open(w,w===340?740:844,w<600,false,true)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().click()
  const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'),selector)
  const fits=async sel=>assert.deepEqual(await p.locator(sel).evaluateAll(els=>els.filter(e=>!e.matches('.portrait')&&e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left< -1).map(e=>[e.className,e.textContent.slice(0,20)])),[],sel)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
  try{
   await ready('.landing')
   assert.equal(await p.locator('.hero-tabs .portrait').count(),Object.keys(HEROES).length)
   for(const hero in HEROES){
    await tap('hero:'+hero)
    assert((await p.locator('.hero-details h2').textContent()).includes(HEROES[hero].name))
    await fits('.landing,.hero-tabs,.hero-details,.hero-details h2,.starter,.launch')
    await tap('heroGuide')
    assert.deepEqual(await p.locator('.guide-branch').evaluateAll(els=>els.map(e=>e.dataset.a.slice(6))),heroBuilds[hero])
    await fits('.guide-branch,.manual-banner,.manual-rule')
    await tap('back')
   }
   await snap('v5-dragon-home-'+w,p)
   await tap('help')
   assert.equal(await p.locator('.guide-list .portrait').count(),Object.keys(HEROES).length)
   await fits('.guide-list,.guide-list button')
   await tap('back')
   await tap('stats')
   await fits('.level-heroes,.level-heroes b')
   await snap('v5-profile-'+w,p)
   await tap('back')
   await tap('collection')
   await fits('.schools,.build-picker')
   await p.selectOption('#branch','cinders')
   await snap('v5-cinders-'+w,p)
   await tap('back')
   const run=createRun({hero:'dragon',runId:'03'.repeat(16),seed:'dragon-intro',date:'2026-12-27'})
   act(run,{type:'node',id:available(run)[0].id})
   const b=run.battle
   b.enemies=[{id:'rat',status:{},hp:350,maxHp:350,phase:1,step:0,scale:1,block:0}]
   b.hand=['drakeCall','shedScale','hushPups','nestEgg','dragonGuard'].map((id,i)=>({id,gold:false,uid:b.hand[i].uid}))
   await p.evaluate(run=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=run;profile.story.current=null;profile.profile.tutorial={seen:['hero'],skipped:true}
    localStorage[key]=JSON.stringify(profile)
   },run)
   await p.reload()
   await ready('.battle')
   await tap('mechanic')
   await tap('showHeroSteps')
   for(let i=1;i<=3;i++){
    const coach=p.locator('.coach[data-step="hero:dragon:'+i+'"]')
    await coach.waitFor()
    await snap('v5-dragon-lesson-'+w+'-'+i,p)
    assert(await coach.evaluate(el=>{
     const node=el.querySelector('article'),r=node.getBoundingClientRect()
     return node.scrollHeight<=node.clientHeight+1&&r.bottom<=innerHeight+1&&[...el.querySelectorAll(':scope>svg>g>rect')].every(e=>{const box=e.getBoundingClientRect();return r.top>=box.bottom||box.top>=r.bottom})
    }))
    await tap('coachNext')
   }
   await ready('.battle')
   await fits('.mechanic,.lifebar,.player,.rowplay,.turnhead')
   const meters=p.locator('.battle .mechanic')
   assert(await meters.evaluate(el=>el.getBoundingClientRect().right<=el.parentElement.getBoundingClientRect().right+1))
   assert.match(await meters.innerText(),/Дыхание 0\/3 · Жар 0\/3/)
   await snap('v5-dragon-fight-'+w,p)
   for(const [step,cmd] of ['target:0','cast','cast'].entries()){
    await tap('select:0');await tap(cmd)
    await ready('.battle')
    const {battle}=await read()
    assert.equal(battle.breathMeter,(step+1)%3)
    if(step===1)assert.equal(battle.form,'scale')
   }
   const state=await read()
   assert.equal(state.battle.enemies[0].status.burn,undefined)
   assert.match(await meters.innerText(),/Дыхание 0\/3 · Жар 1\/3/)
   await tap('mechanic')
   await p.waitForSelector('.dragon-gauge')
   await p.locator('.dragon-gauge').scrollIntoViewIfNeeded()
   await snap('v5-dragon-gauge-'+w,p)
   await tap('back')
   await tap('end');await ready('.battle')
   assert.equal((await read()).battle.hand[0].age,1)
  }finally{await p.close()}
 }
}
