const assert=require('node:assert/strict')

module.exports=async function checkDefense(open,snap){
 const {createRun,available,act}=await import('../docs/js/engine.mjs')
 const {heroLessons}=await import('../docs/js/tutorial.mjs')
 const p=await open(390,844)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
 const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&
  !document.querySelector('#game').inert&&!document.querySelector('.dealt-back'),selector)
 const load=async({shield=false,powerSaving=false,fatal=false}={})=>{
  const s=createRun({hero:'keeper',seed:'combat-defense',date:'2026-12-27',runId:'combat-defense'})
  act(s,{type:'node',id:available(s)[0].id})
  const b=s.battle
  b.enemies=[{id:'goblin',step:2,scale:2,hp:36,maxHp:36,phase:1,block:0,status:{}}]
  b.block=shield?0:15
  s.potions=['divine']
  if(fatal){s.hp=2;b.status.poison=3}
  b.hand[0].id='guard'
  if(shield){b.status.shield=1;if(!fatal)b.hand[1].id='scam'}
  await p.evaluate(({s,seen,powerSaving})=>{
   const key='spire.game.v2.guest',data=JSON.parse(localStorage[key])
   data.run=s
   data.story.current=null
   data.profile.powerSaving=powerSaving
   data.profile.tutorial={seen,skipped:true}
   localStorage[key]=JSON.stringify(data)
  },{s,powerSaving,seen:heroLessons(s.hero).map(v=>v.id)})
  await p.reload()
  await ready('.battle')
  assert.equal(await p.locator('.foe .intent.danger').innerText(),'20')
 }
 const style=()=>p.locator('.foe .intent.danger').evaluate(el=>{
  const st=getComputedStyle(el)
  return {color:st.color,animation:st.animationName}
 })
 const cover=p.locator('.battle.defended .self .lifebar .attack-cover[data-a="defense"]')
 const checkBar=async()=>{
  assert(await cover.isVisible())
  const errors=await p.locator('.self').evaluate(el=>{
   const problems=[]
   const measures=[...el.querySelectorAll('.lifebar b,.barblock,.attack-cover,.direct-loss')].map(e=>{
    const r=e.getBoundingClientRect()
    if(r.left<0||r.right>innerWidth||e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)
     problems.push(e.outerHTML.slice(0,90))
    return r
   })
   measures.forEach((a,i)=>measures.slice(i+1).forEach(b=>{
    if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)
     problems.push([a.toJSON(),b.toJSON()])
   }))
   return problems
  })
  assert.deepEqual(errors,[],'Пересечение или обрезка элементов защиты')
  assert.equal((await style()).animation,'none')
 }
 const playGuard=async()=>{
  assert.equal(await p.locator('.battle.defended,.attack-cover').count(),0)
  const danger=await style()
  await tap('select:0')
  assert.equal(await cover.count(),0,'Выбор карты ещё не даёт Блок')
  await tap('cast')
  await ready('.battle.defended')
  assert.equal(await p.locator('.self .barblock').innerText(),'20')
  assert.notEqual((await style()).color,danger.color)
  await checkBar()
 }
 const pulses=()=>p.evaluate(()=>window.coverPulses)
 try{
  await p.addInitScript(()=>{
   window.coverPulses=0
   document.addEventListener('animationstart',e=>{
    if(e.animationName==='cover-pulse')window.coverPulses++
   })
  })
  await load()
  await snap('v425-before',p)
  await playGuard()
  await p.waitForFunction(()=>window.coverPulses>0)
  await snap('v425-block',p)
  assert.equal(await pulses(),1)
  await tap('select:0')
  await ready('.handcard.chosen')
  // При выборе карты полоса ХП остаётся тем же DOM-узлом. Первый импульс
  // может ещё заканчиваться, но второй не должен запускаться.
  await p.waitForFunction(()=>!document.getAnimations().some(a=>a.animationName==='cover-pulse'))
  assert.equal(await p.locator('.self .lifebar').evaluate(el=>getComputedStyle(el,'::after').opacity),'0')
  await tap('cancel')
  await cover.tap()
  assert.equal(await p.locator('.sheet h2').innerText(),'Защита от атак')
  await tap('back')
  assert.equal(await pulses(),1,'Повторный выбор карты не должен запускать импульс')

  await load({shield:true})
  await checkBar()
  assert(await p.locator('.self [data-a="status:shield"]').isVisible())
  assert.match(await p.locator('.self .direct-loss').innerText(),/3/)
  await snap('v425-shield',p)
  assert.equal(await pulses(),0,'Загрузка сохранения не должна запускать импульс')
  await p.locator('.direct-loss').tap()
  assert.match(await p.locator('.sheet-body').innerText(),/Скам · −3 ХП/)
  assert.match(await p.locator('.sheet-body').innerText(),/Божественный щит отразит 1 удар/)
  await snap('v425-details',p)
  await tap('back')
  await tap('end')
  await ready('.battle:not(.defended)')
  assert.equal(await p.locator('.self .lifebar b').innerText(),'59 / 62','Щит спас от удара, но не от Скама')

  await load()
  await tap('potion:0')
  await tap('use:0')
  await ready('.battle.defended')
  await p.waitForFunction(()=>window.coverPulses>0)
  assert.equal(await pulses(),1)
  await checkBar()
  await p.setViewportSize({width:340,height:740})
  await load({shield:true,fatal:true})
  await checkBar()
  assert.match(await p.locator('.direct-loss.lethal').innerText(),/Гибель/)
  await snap('v425-lethal',p)
  await load({powerSaving:true})
  await playGuard()
  await snap('v425-narrow',p)
  assert.equal(await pulses(),0)
  await p.emulateMedia({reducedMotion:'reduce'})
  await load()
  await playGuard()
  assert.equal(await p.locator('.cover-pulse').count(),0)
 }finally{await p.close()}
}
