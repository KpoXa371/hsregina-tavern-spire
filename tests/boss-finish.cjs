const assert=require('node:assert/strict')

// Проверяем последний взмах в настоящем бою. Обычная длительность розыгрыша
// 320 мс и переход к награде 255 мс уже содержат весь финальный акцент.
module.exports=async function checkBossFinish(open,snap){
 const {createRun,makeMap,act}=await import('../docs/js/engine.mjs')
 for(const w of [340,390]){
  const p=await open(w,w===340?740:844)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
  try{
   const s=createRun({hero:'keeper',seed:'forge-51',date:'2026-03-19',runId:'impact-'+w})
   s.floor=s.totalFloor=14
   makeMap(s)
   s.path=[s.map.find(v=>v.y===14).id]
   const node=s.map.at(-1)
   node.bossId='dealer'
   act(s,{type:'node',id:node.id})
   Object.assign(s.battle.enemies[0],{hp:2,block:0,phase:2,status:{}})
   s.battle.hand[0].id='strike'
   await p.addInitScript(()=>{
    window.finishSigns=[]
    window.Telegram={WebApp:{
     ready(){},expand(){},
     HapticFeedback:{impactOccurred:kind=>finishSigns.push(kind),notificationOccurred:kind=>finishSigns.push(kind)}
    }}
    const notes=AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime=function(n,t){
     if(n===155)window.finishSigns.push('bass')
     return notes.call(this,n,t)
    }
   })
   await p.evaluate(run=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=run
    profile.story.current=null
    profile.profile.tutorial={seen:['hero:keeper:1','hero:keeper:2','hero:keeper:3'],skipped:true}
    localStorage[key]=JSON.stringify(profile)
    localStorage['spire.music']='0'
    localStorage['spire.effects']='80'
    localStorage['spire.muted']='0'
   },s)
   // Отсчёт должен быть общим у первого тапа и финального удара. Иначе при
   // медленной загрузке смена часов после выбора карты откатывает performance.now().
   await p.clock.install({time:new Date()})
   await p.reload()
   await p.waitForSelector('.battle')
   await p.waitForFunction(()=>!document.querySelector('#game').inert&&!document.querySelector('.dealt-back,.coach'))
   await tap('select:0')
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1500)))
   await tap('target:0')
   await p.clock.runFor(222)
   assert.equal(await p.locator('.foe.boss-finish').count(),1)
   const signs=await p.evaluate(()=>finishSigns)
   assert.equal(signs.filter(s=>s==='heavy').length,1)
   assert.equal(signs.filter(s=>s==='bass').length,1)
   await snap('v51-finisher-'+w,p)
   const visible=await p.evaluate(()=>['.hud','.battle','.rowplay','.piles','.bfx-surface'].every(sel=>{
    const rect=document.querySelector(sel).getBoundingClientRect()
    return rect.left>=-1&&rect.right<=innerWidth+1&&rect.top>=-1&&rect.bottom<=innerHeight+1
   }))
   assert(visible,'Панели поля и волна помещаются в экран')
   await p.clock.runFor(390)
   assert.equal(await p.locator('.cinema').count(),1)
   assert.equal(await p.locator('.bfx-surface').count(),0)
   await p.clock.resume()
   await tap('skip')
   await p.waitForSelector('[data-page="reward"]')
  }finally{await p.close()}
 }
}
