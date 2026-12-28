const assert=require('node:assert/strict')

module.exports=async function checkHand(open,snap){
 const {createRun,act,available,CARDS}=await import('../docs/js/engine.mjs')
 const p=await open(390,844)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
 const ready=()=>p.waitForFunction(()=>!!document.querySelector('.battle')&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const start=async(run,powerSaving=false)=>{
  await p.evaluate(({run,powerSaving})=>{
   const k='spire.game.v2.guest',data=JSON.parse(localStorage[k])
   data.run=run
   data.story.current=null
   data.profile.powerSaving=powerSaving
   data.profile.tutorial={seen:[],skipped:true}
   localStorage[k]=JSON.stringify(data)
  },{run,powerSaving})
  await p.reload()
  await ready()
 }
 const fixture=(hero,ids)=>{
  const s=createRun({hero,seed:'hand-test',date:'2026-03-19',runId:'hand'})
  s.relics.push('ratchet')
  act(s,{type:'node',id:available(s)[0].id})
  s.battle.hand=ids.map(id=>({id,gold:id==='allin',uid:s.battle.nextUid++}))
  s.battle.status={str:4,dex:3}
  Object.assign(s.battle.enemies[0],{hp:120,maxHp:120})
  s.potions=['mana']
  return s
 }
 const measure=()=>p.locator('.hand [data-hand]').evaluateAll(nodes=>nodes.map(el=>{
  const card=el.querySelector('.card'),pip=card.querySelector('.pip'),foil=card.querySelector('.card-foil')
  const description=card.querySelector('.card-desc')
  const bottom=description.offsetTop+description.offsetHeight
  const style=getComputedStyle(pip)
  return {
   tired:el.classList.contains('tired'),red:el.classList.contains('no-mana'),discount:pip.classList.contains('discounted'),
   circle:style.backgroundImage,price:Number(pip.textContent),frame:getComputedStyle(card).borderColor,
   art:getComputedStyle(card.querySelector('.illustration')).filter,
   live:!!description.querySelector('.live-num'),gray:getComputedStyle(card).filter,
   foil:foil&&getComputedStyle(foil).display,
   active:!el.disabled&&getComputedStyle(el).pointerEvents!=='none',
   fits:bottom<=card.clientHeight+1&&description.scrollWidth<=description.clientWidth+1,
   y:el.getBoundingClientRect().top
  }
 }))
 // Перерисовываем тот же бой через меню. Так проверяем живой веер, включая
 // цены, метки и подсветку чисел, без перезагрузки на каждую карту.
 const catalogue=()=>p.evaluate(async()=>{
  const {account}=await import('./js/client.mjs')
  const {CARDS,HEROES,cardInfo,createRun,act,available}=await import('./js/engine.mjs')
  const click=name=>document.querySelector('[data-a="'+name+'"]').click()
  const faults=[],run=account.run
  let count=0
  for(const hero of Object.keys(HEROES)){
   const next=createRun({hero,seed:'hand-test',runId:'hand',date:'2026-03-19'})
   act(next,{type:'node',id:available(next)[0].id})
   Object.assign(run,next)
   const all=Object.values(CARDS).filter(c=>(HEROES[c.hero]?c.hero:'keeper')===hero)
   for(const gold of [false,true])for(let n=0;n<all.length;n+=5){
    click('pause');click('home')
    run.battle.hand=Array.from({length:5},(_,i)=>({id:all[(n+i)%all.length].id,uid:run.battle.nextUid++,gold}))
    click('resume')
    const cards=document.querySelectorAll('.hand.fan .card.inhand')
    if(cards.length!==5)throw new Error('В руке нет пяти карт')
    for(let i=0;i<5&&n+i<all.length;i++){
     const el=cards[i],v=cardInfo(run.battle.hand[i],run)
     const title=el.querySelector('.card-title'),desc=el.querySelector('.card-desc')
     const fire=el.querySelector('[title="Сжигание"][aria-label="Сжигание"]')
     const corner=fire||el.querySelector('.pip')
     if(!desc.textContent||!!fire!==!!v.exhaust||title.offsetTop<corner.offsetTop+corner.offsetHeight-1||
        [title,desc].some(t=>t.scrollWidth>t.clientWidth+1||t.scrollHeight>t.clientHeight+1||t.offsetTop+t.offsetHeight>el.clientHeight+1))
      faults.push([all[n+i].id,gold,title.textContent,desc.textContent,title.offsetTop,corner.offsetTop+corner.offsetHeight,desc.offsetTop+desc.offsetHeight,el.clientHeight])
     count++
    }
   }
  }
  return {count,faults}
 })
 try{
  const s=fixture('keeper',['guard','allin','dagger','fervor','twins'])
  Object.assign(s.battle.hand[0],{gold:true,triplet:true,temp:true})
  s.battle.energy=3
  await start(s)
  await snap('v402-hand-full',p)
  const full=await measure()
  assert.equal(full.length,5)
  assert.equal(await p.locator('.hand .triplet-badge').innerText(),'×2')
  assert(full.every(c=>!c.tired&&!c.red&&c.active&&c.fits),JSON.stringify(full))
  assert(full[1].live&&full[1].discount&&full[1].price===2)
  assert(full[1].circle.includes('16, 189, 119'))
  s.battle.energy=0
  await start(s)
  await snap('v402-hand-empty',p)
  const empty=await measure()
  for(const [i,c] of empty.entries()){
   assert(c.active&&c.fits,JSON.stringify(c))
   assert.equal(c.tired,c.price>0)
   assert.equal(c.red,c.price>0)
   assert.equal(c.circle.includes('164, 12, 49'),c.red)
   if(c.tired){
    assert(c.y>full[i].y)
    assert.equal(c.frame,empty[0].frame)
    assert.match(c.art,/grayscale\(1\)/)
    assert.equal(c.gray,'none')
   }else{
    assert.equal(c.frame,full[i].frame)
    assert.equal(c.art,full[i].art)
   }
  }
  assert(empty[1].live&&empty[1].discount&&empty[1].foil==='none')
  await tap('select:1')
  await snap('v402-hand-focus',p)
  assert(await p.locator('.handcard.chosen.tired.no-mana').isVisible())
  assert.equal(await p.locator('.foe.aim').count(),0)
  assert((await p.locator('.actionbar .action-text').innerText()).length>0)
  await tap('zoom')
  await p.locator('.cardinfo .tag').first().tap()
  assert(await p.locator('.cardinfo .term-copy').isVisible())
  await tap('back')
  await tap('cancel')
  await tap('select:4')
  assert.equal(await p.locator('.targetprompt').innerText(),'Мало энергии')
  assert.equal(await p.locator('.foe.aim').count(),0)
  await tap('target:0')
  await tap('cancel')
  assert.deepEqual((await read()).battle,s.battle)
  await tap('potion:0');await tap('use:0')
  await p.waitForFunction(()=>document.querySelector('.mana').textContent.trim()==='2')
  await ready()
  assert((await measure()).every(c=>!c.red&&!c.tired))
  await tap('select:1');await tap('cast')
  await p.waitForFunction(()=>JSON.parse(localStorage['spire.game.v2.guest']).run.stats.cardsPlayed===1)
  await ready()
  const after=await read()
  assert.equal(after.battle.energy,0)
  assert((await measure()).every(c=>c.red===(c.price>0)))
  // Сохранение старого боя: Ловкость остаётся, но больше не усиливает «Иней».
  const old=fixture('alchemist',['gem','gem','frostbite','crownBurden','guard'])
  old.battle.turn=11
  old.battle.status={str:731,dex:731,enrich:28}
  old.battle.hand[1].gold=true
  old.battle.block=0
  for(const [width,height] of [[340,740],[390,844]]){
   await p.setViewportSize({width,height})
   await start(old,true)
   const cards=await measure()
   assert(cards.every(c=>c.fits))
   const text=await p.locator('.hand [data-hand] .card-desc').allTextContents()
   assert.match(text[0],/\+1 Силы.*\+28 на ход.*\+764 Блока/)
   assert.match(text[1],/\+2 Силы.*\+28 на ход.*\+766 Блока/)
   assert.match(text[2],/\+2 Блока/)
   assert.match(text[3],/\+3 Блока/)
   assert(!cards[2].live&&!cards[3].live)
   await snap('v531-gems-'+width,p)
   await tap('select:0')
   await tap('zoom')
   await tap('explain:enrich')
   assert.match(await p.locator('.cardinfo .term-copy').innerText(),/до конца текущего хода/)
   await tap('back')
   await tap('cast')
   await ready()
   const b=(await read()).battle
   assert.equal(b.status.str,760)
   assert.equal(b.status.dex,731)
   assert.equal(b.block,764)
  }
  // В новом бою Огранка сама по себе не усиливает следующую защитную карту.
  const fresh=fixture('alchemist',['gem','gem','frostbite','crownBurden','guard'])
  fresh.battle.hand[1].gold=true
  fresh.battle.status={enrich:28}
  fresh.battle.block=0
  await start(fresh,true)
  const descriptions=()=>p.locator('.hand [data-hand] .card-desc').allTextContents()
  const before=await descriptions()
  assert.match(before[0],/\+1 Силы.*\+28 на ход.*\+33 Блока/)
  assert.match(before[1],/\+2 Силы.*\+28 на ход.*\+35 Блока/)
  await snap('v531-gems-fresh',p)
  await tap('select:0')
  await tap('cast')
  await ready()
  const played=(await read()).battle
  assert.equal(played.status.str,29)
  assert.equal(played.status.dex??0,0)
  assert.equal(played.block,33)
  await tap('status:str')
  assert.match(await p.locator('.status-time').innerText(),/Сейчас 29 Силы.*останется 1/)
  await tap('back')
  assert.deepEqual((await descriptions()).slice(-3),before.slice(-3))
  const pack=fixture('pack',['falseDeath','blank','scam','packGuard','dagger'])
  pack.battle.pack=[]
  pack.battle.energy=3
  await start(pack,true)
  const locked=await measure()
  assert(locked.every(c=>c.fits),JSON.stringify(locked))
  assert(locked[0].tired&&!locked[0].red&&locked[0].active)
  assert(locked.slice(1).every(c=>!c.tired&&!c.red))
  await tap('select:0')
  assert.equal(await p.locator('[data-a="cast"]').innerText(),'Нет духов')
  assert(await p.locator('[data-a="cast"]').isDisabled())
  await snap('v402-hand-no-spirit',p)
  await tap('zoom')
  assert(await p.locator('.cardinfo .tag').first().isVisible())
  await tap('back')
  pack.battle.energy=0
  await start(pack,true)
  assert(await p.locator('html[data-power-saving]').count())
  assert((await measure()).every(c=>c.tired===(c.price>0)&&c.red===c.tired))
  assert.equal(await p.locator('.handcard.tired .card-foil:visible').count(),0)
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const [width,height] of [[340,740],[390,844]]){
   await p.setViewportSize({width,height})
   const sample=fixture('dragon',['crimsonSky','firstDragon','glareWing','ironFeather','shedScale'])
   sample.battle.hand.forEach(c=>c.gold=true)
   await start(sample)
   await snap('v55-dragon-'+width,p)
   const {count,faults}=await catalogue()
   assert.equal(count,2*Object.keys(CARDS).length)
   assert.deepEqual(faults,[],width+'px '+JSON.stringify(faults.slice(0,8)))
   const crowded=fixture('pack',['goldDen','twinSpirit','moonPact','secondSpring','greenTide','ashBird','scam','crownBurden','doubleLeap','spiritRecall'])
   crowded.battle.status={}
   crowded.battle.hand.forEach(c=>c.gold=c.id!=='scam')
   crowded.battle.enemies=Array.from({length:3},()=>({...crowded.battle.enemies[0],status:{str:2,weak:2}}))
   await start(crowded)
   const visible=selector=>p.locator(selector).evaluateAll(els=>els.length>0&&els.every(el=>{
    const r=el.getBoundingClientRect()
    return r.height>0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
   }))
   assert(await visible('.handcard,.creature,.endbtn,[data-a="hand"]'))
   assert.equal(await p.locator('.hand [title="Сжигание"]').count(),5)
   await snap('v55-pack-'+width,p)
   await tap('select:0')
   assert(await visible('.creature,.endbtn,[data-a="cast"]'))
  }
 }finally{await p.close()}
}
