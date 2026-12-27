// Запуск на отдельной тестовой базе. Подробности в README.

const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const url=process.env.APP_URL||'http://localhost:8790'
const mascotScreens={
 prologue:'.comic-mascot',prologue2:'.comic-mascot',prologue3:'.comic-mascot',prologue4:'.comic-mascot',
 map:'.mapfoot',shop:'.counter-shop',shop340:'.counter-shop','shop-after':'.counter-shop','mini-mascot':'.bfx-face',
 reward:'.counter-reward',rest:'.camp-lines',
 result:'.outcome-pose',crowned:'.outcome-pose','summit-win':'.outcome-pose'
}
async function checkMascot(page,name){
 const container=mascotScreens[name]
 if(!container)return
 const data=await page.locator(container+' svg image').evaluateAll(async images=>Promise.all(images.map(async image=>{
  // Проверяем декодирование встроенного спрайта и преобразования всех его предков.
  if(typeof image.decode==='function')await image.decode()
  else{
   const source=new Image()
   source.src=image.href.baseVal
   await source.decode()
  }
  const {a,b,c,d}=image.getScreenCTM()
  const sx=Math.hypot(a,b),sy=Math.hypot(c,d)
  return {src:image.href.baseVal,ratio:sx/sy,skew:(a*c+b*d)/(sx*sy),area:a*d-b*c}
 })))
 assert.equal(data.length,1,'Спрайт Леди HSRegina · '+name)
 const {src,ratio,skew,area}=data[0]
 assert.match(src,/^\.\/assets\/(regina-mascot-v2|pose-[a-z-]+)\.png$/,name)
 assert(area>0&&Math.abs(ratio-1)<.001&&Math.abs(skew)<.001,'Искажён силуэт · '+name+' · '+src)
}
// Для готового к публикации репозитория не отправляем результаты автотеста в реальный топ.
async function isolate(page){
 await page.route('**/*',async route=>{
  const address=route.request().url()
  if(!address.startsWith(url))return route.abort()
  if(address.endsWith('/js/config.js')){
   const response=await route.fetch()
   const config=await response.text()
   assert.match(config,/export const SUPABASE_URL/)
   assert.match(config,/export const SUPABASE_ANON_KEY/)
   return route.fulfill({response,body:config.replace(/(export const SUPABASE_(?:URL|ANON_KEY)\s*=\s*)['"][^'"]*['"]/g,"$1''")})
  }
  return route.continue()
 })
}
const out=process.env.SPIRE_SHOTS||'.tmp'
fs.mkdirSync(out,{recursive:true})
const executablePath=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync)
async function signBook(page,name='Янтарный Лис'){
 await page.locator('#hero-name').fill(name)
 await page.locator('.book-form [type="submit"]').click()
 await page.waitForSelector('.guestbook',{state:'detached'})
}
async function toChoices(p){
  for(let i=0;i<6&&!await p.locator('[data-a^="reply:"]').count();i++)await p.locator('[data-a="advance"]').tap()
  await p.waitForSelector('[data-a^="reply:"]')
}
async function run(){
 const browser=await chromium.launch({executablePath,headless:true})
 const failures=[]
 try{
  const open=async(width,height,touch=true,intro=false,tour=false,register=false)=>{
   const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true})
   p.on('request',req=>{if(!req.url().startsWith(url)&&!req.url().startsWith('blob:')&&!req.url().startsWith('data:'))failures.push('Запрос вне каталога игры '+req.url())})
   p.on('pageerror',err=>failures.push(err.stack))
   p.on('console',m=>{if(['warning','error'].includes(m.type()))failures.push(m.type()+': '+m.text().slice(0,200))})
   p.on('response',async r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url()+' '+(await r.text().catch(()=>'' )).slice(0,120))})
   p.setDefaultTimeout(9000)
   p.setDefaultNavigationTimeout(20000)
   await isolate(p)
   // В остальных маршрутах посетитель сразу пропускает обучение. В том числе перед
   // снимком карты или ожиданием разблокировки боя, где нет нажатия Playwright.
   if(!tour)await p.addInitScript(()=>{
    const skipTour=()=>document.querySelector('.coach [data-a="coachSkip"]')?.click()
    new MutationObserver(records=>{
     if(records.some(r=>r.target.classList?.contains('coach')||[...r.addedNodes].some(n=>n.classList?.contains('coach'))))requestAnimationFrame(skipTour)
    }).observe(document,{subtree:true,childList:true})
   })
   if(intro)await p.addInitScript(()=>{
    const decoded=window.spriteTiming={loaded:{},first:null}
    const decode=HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode=async function(){
     await decode.call(this)
     const src=this.getAttribute('src')
     if(/(regina-mascot-v2|pose-[a-z-]+)\.png$/.test(src))decoded.loaded[src]=performance.now()
    }
    const observer=new MutationObserver(()=>{
     const img=document.querySelector('.comic-mascot svg image')
     if(!img)return
     decoded.first={src:img.href.baseVal,at:performance.now(),text:!!document.querySelector('.comic-balloon')}
     observer.disconnect()
    })
    observer.observe(document,{subtree:true,childList:true})
   })
   if(register)await p.addInitScript(register)
   await p.goto(url)
   if(register)return p
   await signBook(p)
   await p.waitForSelector('[data-a="skip"]')
   if(intro){
    await p.waitForFunction(()=>Object.keys(window.spriteTiming.loaded).length===8)
    const {loaded,first,requests}=await p.evaluate(()=>({...window.spriteTiming,requests:performance.getEntriesByType('resource').filter(r=>/(regina-mascot-v2|pose-[a-z-]+)\.png$/.test(r.name)).length}))
    assert(first?.text&&loaded[first.src]<=first.at,'Комикс должен появиться после декодирования нужной позы')
    assert.equal(requests,8,'Повторная загрузка PNG')
    console.log('Леди HSRegina · холодный старт',JSON.stringify({requests,decoded:loaded[first.src],panel:first.at}))
   }
   if(!intro)await p.locator('[data-a="skip"]').click()
   return p
  }
  let p
  const snap=async(name,page=p)=>{
   await page.waitForTimeout(360)
   await checkMascot(page,name)
   const check=await page.evaluate(()=>({
    text:document.body.innerText.trim().slice(0,120).replace(/\n/g,' '),
    clipped:[...document.querySelectorAll('body,#stage,#game,.landing,.view,.sheet-body,.battle,.atlas,.route,.launch,.enemyrow,.player,.rowplay,.piles,.cinema')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]),
    hidden:[...document.querySelectorAll('.landing,.foe,.rowplay,.battle')].filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>[e.className,e.scrollHeight,e.clientHeight])
   }))
   console.log(name,check.text,JSON.stringify([check.clipped,check.hidden]))
   if(check.clipped.length)failures.push(name+' horizontal overflow')
   await page.screenshot({path:out+'/'+name+'.png'})
  }
  const only=process.argv.slice(2).find(arg=>arg.endsWith('-only'))
  if(!only||only==='--end-turn-only')await require('./end-turn.cjs')(open,snap)
  if(only==='--end-turn-only'){assert.deepEqual(failures,[]);return}
  if(!only||only==='--guestbook-only')await require('./guestbook.cjs')(open,snap)
  if(only==='--guestbook-only'){assert.deepEqual(failures,[]);return}
  if(!only||only==='--trades-only')await require('./trades.cjs')(open,snap)
  if(only==='--trades-only'){assert.deepEqual(failures,[]);return}
  for(const name of ['road','journal','squads']){
   if(!only||only==='--v52-only'||only==='--'+name+'-only')await require('./'+name+'.cjs')(open,snap)
   if(only==='--'+name+'-only'){assert.deepEqual(failures,[]);return}
  }
  if(only==='--v52-only'){assert.deepEqual(failures,[]);return}
  if(!only||only==='--polish-only')await require('./polish.cjs')(open,snap)
  if(only==='--polish-only'){assert.deepEqual(failures,[]);return}
  if(!only||only==='--card-types-only')await require('./card-types.cjs')(open,snap)
  if(only==='--card-types-only'){assert.deepEqual(failures,[]);return}
  if(!only||only==='--dragon-only')await require('./dragon.cjs')(open,snap)
  if(only==='--dragon-only'){assert.deepEqual(failures,[]);return}
  if(!only||only==='--intent-only')await require('./intent.cjs')(open,snap)
  if(only==='--intent-only'){
   assert.deepEqual(failures,[])
   console.log('Intent icons, glossary and mobile layout passed')
   return
  }
  if(!only||only==='--forge-only')await require('./forge.cjs')(open,snap)
  if(only==='--forge-only'){
   assert.deepEqual(failures,[])
   console.log('Campfire forging, reveal, manual dismissal, reduced motion and dictionary tags passed')
   return
  }
  if(!only||only==='--defense-only')await require('./defense.cjs')(open,snap)
  if(only==='--defense-only'){
   assert.deepEqual(failures,[])
   console.log('Attack coverage and direct damage at 390×844 and 340×740 passed')
   return
  }
  if(!only||only==='--build-summary-only')await require('./build-summary.cjs')(open,snap)
  if(only==='--build-summary-only'){
   assert.deepEqual(failures,[])
   console.log('Build hints in specialization, accessories and deck at 390×844 passed')
   return
  }
  if(!only||only==='--manual-only')await require('./manual.cjs')(open,snap)
  if(only==='--manual-only'){
   assert.deepEqual(failures,[])
   console.log('Seven hero manuals, full potion belts, shop and event passed')
   return
  }
  if(!only||only==='--features-only')await require('./features.cjs')(open,snap)
  if(only==='--features-only'){
   assert.deepEqual(failures,[])
   console.log('Revival, haptics, leaderboard and inspection at 390×844 passed')
   return
  }
  if(!only||only==='--rarity-only')await require('./rarity.cjs')(open,snap)
  if(only==='--rarity-only'){
   assert.deepEqual(failures,[])
   console.log('Boss and elite rewards, shop tiers and legendary inspection at 390×844 passed')
   return
  }
  if(!only||only==='--draft-only')await require('./draft.cjs')(open,snap)
  if(only==='--draft-only'){
   assert.deepEqual(failures,[])
   console.log('Synergy draft, reward and shop at 390×844 passed')
   return
  }
  if(!only||only==='--hand-only')await require('./hand.cjs')(open,snap)
  if(only==='--hand-only'){
   assert.deepEqual(failures,[])
   console.log('Hand availability, prices and card inspection passed')
   return
  }
  if(only==='--transfer-only'){
   await transfer(browser,snap,failures)
   assert.deepEqual(failures,[])
   return
  }
  if(!only||only==='--guide-only')await require('./guide.cjs')(open,snap)
  if(!only||only==='--chapters-only')await require('./chapters.cjs')(open,snap)
  if(only==='--chapters-only'){
   assert.deepEqual(failures,[])
   console.log('Story, seven relics, mid-act choices and story event previews passed')
   return
  }
  if(!only||only==='--foes-only')await require('./foes.cjs')(open,snap)
  if(only==='--guide-only'||only==='--foes-only'){
   assert.deepEqual(failures,[])
   console.log(only==='--guide-only'?'Tutorial and ascension unlocks passed':'New enemies and boss dialogues passed')
   return
  }
  const crossroadsOnly=only==='--crossroads-only'
  if(crossroadsOnly||!process.argv.slice(2).some(arg=>arg.endsWith('-only'))){
   await require('./crossroads.cjs')(open,snap)
   if(crossroadsOnly){
    assert.deepEqual(failures,[])
    console.log('Event choices, class options, specialisation and potion exchanges passed')
    return
   }
  }
  if(!['--journey-only','--classic-only'].includes(only)){
  await require('./identity.cjs')(open,snap)
  if(process.argv.includes('--identity-only')){
   assert.deepEqual(failures,[])
   console.log('Class decks, starters and enemy tempo passed')
   return
  }
  await require('./builds.cjs')(open,snap)
  if(process.argv.includes('--builds-only')){
    assert.deepEqual(failures,[])
    console.log('Scenes, build filters, choices and mobile cards passed')
    return
  }
  await require('./pack.cjs')(open,snap)
  if(process.argv.includes('--pack-only')){
   assert.deepEqual(failures,[])
   console.log('Pack combat, touch controls and codex passed')
   return
  }
  }
  p=await open(390,844,true,true)
  const get=cmd=>p.locator('[data-a="'+cmd+'"]').first()
  const click=async cmd=>{await get(cmd).tap()}
  if(only!=='--journey-only'){
  await require('./v3.cjs')(open,snap)
  await require('./power.cjs')(open,snap)
  await require('./travel.cjs')(open,snap)
  await require('./relic-belt.cjs')(open,snap)
  await require('./event-loot.cjs')(open,snap)
  await require('./gestures.cjs')(open,snap)
  if(only==='--classic-only'){assert.deepEqual(failures,[]);return}
  }
  const phase=async page=>page.locator('#stage').getAttribute('data-page')
  const node=async id=>{await click('node:'+id);await p.waitForTimeout(540)}
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('spire.game.')))))
  const saved=async()=>p.waitForFunction(()=>{const v=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('spire.game.'))));return v&&!v.dirty})
  await snap('prologue')
  await click('advance');await snap('prologue2')
  await click('advance');await snap('prologue3')
  await click('advance');await snap('prologue4');await click('advance')
  await snap('home')
  await click('codex');await snap('codex');await click('replay:prologue')
  await click('skip');await click('back')
  await click('hero:alchemist');await snap('alchemist')
  await click('hero:chrono');await snap('chrono')
  await click('hero:keeper')
  await click('sound');await snap('mixer')
  await p.locator('#vol-music').fill('37')
  await p.locator('#vol-effects').fill('55')
  await click('mute');assert.equal(await p.evaluate(()=>localStorage.getItem('spire.muted')),'1')
  await click('mute');await click('mixclose')
  assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('spire.music'),localStorage.getItem('spire.effects')]),['37','55'])
  await click('normal');await snap('enter1');await toChoices(p);await click('reply:0');await click('advance')
  await p.waitForSelector('.node.live')
  await snap('map')
  await node('a1f1x0');await snap('battle')
  await click('dictionary');await snap('dictionary')
  assert(await p.locator('.enemy-plan').count())
  await p.locator('.live-terms .tag').first().tap()
  assert(await p.locator('.live-terms .term-copy').count())
  await p.locator('.lookup input').fill('Божественный щит')
  await p.locator('details[data-key=shield]').tap()
  await snap('dictionary-search')
  await click('back')
  await click('intent:0');await snap('intent');await click('back')
  await click('select:0');await snap('selection')
  await click('zoom');await snap('zoom')
  await p.locator('.cardinfo .tag').first().tap()
  assert(await p.locator('.cardinfo .term-copy').count())
  await snap('zoom-help');await click('back')
  if(await get('cast').count())await click('cast');else await click('target:0')
  await saved()
  const before=(await read()).run
  assert(before.stats.cardsPlayed===1)
  await p.reload();await p.waitForSelector('.battle')
  assert.deepEqual((await read()).run,before)
  await click('potion:0');await snap('potion');await click('use:0');await snap('foam-ale')
  const settle=()=>p.waitForFunction(()=>!document.getElementById('game').inert)
  await settle()
  for(let turn=0;turn<35&&await phase(p)==='battle';turn++){
   const h=p.locator('.handcard:not(.tired)')
   if(!await h.count()){await click('end');await settle();continue}
   await h.first().tap()
   if(await get('cast').count())await click('cast');else await click('target:0')
   await settle()
  }
  await snap('reward')
  assert.equal(await phase(p),'reward')
  await click('offer:0');await click('take:0');await node('a1f2x0')
  await snap('shop')
  await p.setViewportSize({width:340,height:640})
  await snap('shop340')
  await p.setViewportSize({width:390,height:844})
  const m=(await read()).run
  const idx=m.shop.items.findIndex(g=>g.price<=m.gold&&g.type==='card')
  assert(idx>=0)
  const {cardInfo}=await import('../docs/js/engine.mjs')
  assert.equal(await p.locator('[data-store]').count(),m.shop.items.filter(g=>g.type==='card').length)
  for(const [i,g] of m.shop.items.entries()){
   if(g.type!=='card')continue
   const row=p.locator('[data-store="'+i+'"]'),v=cardInfo(g.id)
   const kind={attack:'Атака',skill:'Навык',power:'Талант'}[v.type]
   assert.equal(await row.locator('.mana-medallion').textContent(),String(v.cost))
   assert.equal(await row.locator('.shop-meta').textContent(),kind+v.cost)
   assert.equal(await row.locator('.store-zoom').count(),1)
  }
  const offer=m.shop.items[idx]
  await click('compare:'+idx)
  assert.equal(await p.locator('.store-info .card.full .card-desc').textContent(),cardInfo(offer.id).desc)
  await snap('shop-card')
  await click('version:'+idx+':1')
  await snap('shop-gold')
  assert.equal(await p.locator('.store-info .golden .pip').textContent(),String(cardInfo({id:offer.id,gold:true}).cost))
  assert.equal(await p.locator('.store-info .golden .card-desc').textContent(),cardInfo({id:offer.id,gold:true}).desc)
  await click('version:'+idx+':0')
  await click('back')
  const stock=get('item:'+idx)
  await stock.scrollIntoViewIfNeeded()
  const stockRect=await stock.boundingBox()
  await p.mouse.move(stockRect.x+24,stockRect.y+stockRect.height/2)
  await p.mouse.down();await p.waitForTimeout(540);await p.mouse.up()
  assert(await p.locator('.store-info .card.full').isVisible())
  assert.deepEqual((await read()).run,m,'Просмотр ничего не покупает')
  await click('back')
  await click('item:'+idx);await click('buy:'+idx)
  assert.equal((await read()).run.deck.at(-1).id,offer.id)
  assert(!(await read()).run.deck.at(-1).gold)
  assert((await read()).run.gold<m.gold)
  await p.locator('.shop').evaluate(e=>e.scrollTop=0)
  await snap('shop-after')
  assert.equal(await p.locator('.counter-shop image').getAttribute('href'),'./assets/pose-positive-finish.png')
  await click('leave');await node('a1f3x0');await snap('rest')
  await click('forge');await click('smith:deck:0');await snap('forge');await click('improve:0')
  await p.locator('.forge-stage.forged .forge-continue').tap()
  await p.waitForSelector('.node.live')
  assert((await read()).run.deck[0].gold)
  await node('a1f4x0');await snap('event')
  assert.equal(await p.locator('.comic-event .event-scene').count(),1)
  assert.equal(await p.locator('.comic-event :is(.comic-counter,.comic-mascot,image)').count(),0)
  await p.locator('[data-a^="choose:"]:enabled').first().tap()
  assert.equal(await p.locator('.event-drop').count(),(await read()).run.event.loot.length)
  await click('continue');await saved()
  await click('pause');await click('giveup');await click('surrender');await saved()
  await snap('result')
  const file=p.waitForEvent('download')
  await click('download')
  await (await file).saveAs(out+'/result-card.png')
  await click('top');await snap('top')
  assert.equal(await p.locator('.ranking.me').count(),1)
  await click('back');await click('home')
  await click('stats');await snap('profile');await click('back')
  await click('collection');await snap('collection');await click('back')
  await click('daily');await snap('daily');await click('begin:daily')
  await p.waitForSelector('[data-a="skip"],.node.live')
  if(await get('skip').count())await click('skip')
  await p.waitForSelector('.node.live')
  const daily=await read()
  assert.equal(daily.run.hero,daily.dailyHero)
  assert.equal(daily.run.seed,daily.dailySeed)
  await node('a1f1x0');await click('end');await saved()
  await p.waitForFunction(()=>!document.getElementById('game').inert&&!document.querySelector('.dealt-back,.phase-flash'))
  await snap('daily-battle')
  for(const [w,h] of [[340,640],[440,850],[1280,920]]){
   const q=await open(w,h,w<500)
   await snap('home'+w,q)
   await q.locator('[data-a="normal"]').click()
   await q.locator('[data-a="skip"]').click()
   await q.waitForSelector('.node.live')
   await q.locator('[data-a="node:a1f1x0"]').click()
   await q.waitForSelector('.battle');await snap('battle'+w,q)
   await q.close()
  }

  const q=await open(390,844)
  const tap=cmd=>q.locator('[data-a="'+cmd+'"]').first().tap()
  await tap('normal');await tap('skip')
  await tap('node:a1f1x0')
  await q.waitForTimeout(940)
  const card=q.locator('[data-hand="0"]')
  const box=await card.boundingBox()
  const x=box.x+box.width*.42,y=box.y+box.height*.52
  await q.mouse.move(x,y);await q.mouse.down()
  await q.waitForTimeout(640)
  await q.mouse.up()
  assert(await q.locator('.sheet .card.full').isVisible())
  await q.waitForTimeout(510);await tap('back')
  const foe=await q.locator('.creature').boundingBox()
  await q.mouse.move(x,y);await q.mouse.down()
  await q.mouse.move(foe.x+foe.width/2,foe.y+foe.height/2,{steps:10})
  await q.mouse.up()
  await q.waitForTimeout(500)
  const localRun=()=>q.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('spire.game.')))).run)
  assert.equal((await localRun()).stats.cardsPlayed,1,'Свайп должен разыграть ровно одну карту')
  await q.waitForFunction(()=>!document.getElementById('game').inert)
  await tap('sound');await tap('mixclose');await tap('end')
  await q.waitForTimeout(650)
  assert.equal((await localRun()).battle.turn,2)
  await q.reload()
  await q.waitForSelector('.battle')
  assert.equal((await localRun()).battle.turn,2,'Бой восстановлен из localStorage')
  await q.close()
  await checkFinale(p,snap,click,read)
  await transfer(browser,snap,failures)
  assert.deepEqual(failures,[])

  console.log('Mobile route and PNG export passed')
 }finally{
  if(failures.length)console.error(failures)
  await browser.close()
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})


async function checkFinale(p,snap,click,read){
 const {createRun,act,cardInfo}=await import('../docs/js/engine.mjs')
 const {secretSeeds}=await import('./secret-seeds.mjs')
 const {decideSecret}=await import('./simulate_balance.mjs')
 const {track,storyState,followUp}=await import('../docs/js/story.mjs')
 const {createHash}=require('node:crypto')
 const data=await read(),st=storyState()
 st.seen.push('prologue')
 const s=createRun({runId:'01'.repeat(16),hero:'keeper',seed:createHash('sha256').update('tavern-test-'+secretSeeds.keeper).digest('hex'),mode:'normal',date:data.date})
 s.startedAt=Date.now()-400000
 let n=0
 track(st,s,null)
 while(s.act<4){
  assert(++n<6000)
  st.current=null
  const prev={bosses:s.stats.bosses,act:s.act,phase:s.phase}
  const a=decideSecret(s)
  act(s,a);track(st,s,prev,a)
  assert.notEqual(s.phase,'result')
 }
 st.current=null;followUp(st,s)
 data.story=st;data.run=s
 await p.evaluate(v=>localStorage.setItem('spire.game.v2.guest',JSON.stringify(v)),data)
 await p.reload()
 await p.waitForSelector('.cinema');await snap('act4')
 await toChoices(p);await click('reply:1');await click('advance');await snap('key')
 await click('node:a4f1x2');await p.waitForSelector('.cinema');await snap('archon-talk');await click('skip')
 await snap('archon')
 await p.emulateMedia({reducedMotion:'reduce'})
 const fast=async a=>{
  await p.evaluate(name=>{
   const button=[...document.querySelectorAll('button')].find(e=>e.dataset.a===name)
   if(!button||button.disabled)throw Error('Missing button '+name)
   button.click()
  },a)
 }
 while(true){
  await p.waitForFunction(()=>!document.getElementById('game').inert)
  const current=(await read()).run
  if(current.phase==='result')break
  assert(++n<6500)
  const a=decideSecret(current)
  if(a.type==='end'){
   await p.waitForSelector('.endbtn:enabled')
   await fast('end')
  }
  if(a.type==='potion'){
   await fast('potion:'+a.index);await fast('use:'+a.index)
   if(current.potions[a.index]==='discover')await fast('unearth:'+a.index+':'+a.choice)
   else if(current.potions[a.index]==='reforge'){
    for(const n of a.choice)await fast('mark:'+a.index+':'+n)
    await fast('recast:'+a.index+':'+a.choice.join(','))
   }else if(await p.locator('.targetprompt').count())await fast('target:'+a.target)
   else if(await p.locator('[data-a=cast]').count())await fast('cast')
  }
  if(a.type==='play'){
   await fast('select:'+a.index)
   await fast(cardInfo(current.battle.hand[a.index],current).target?'target:'+a.target:'cast')
   if(await p.locator('.build-choice').count())await fast('chooseCard:'+(a.choice??0)+':')
  }
 }
 assert.equal((await read()).run.trueEnding,true)
 await p.waitForSelector('.cinema')
 await toChoices(p);await snap('trueEnding');await click('reply:0');await click('advance')
 await snap('crowned')
 const victoryDownload=p.waitForEvent('download')
 await click('download')
 await (await victoryDownload).saveAs(out+'/victory-card.png')
 await click('top')
 assert(await p.locator('.ranking .crown').count())
 await snap('topCrown')
 await click('back');await click('home')
 await click('codex');await click('codextab:bosses');await snap('bosses')
 assert.equal((await read()).story.bosses.length,4)
}


async function transfer(browser,snap,failures){
 const device=async stash=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await isolate(page)
  page.setDefaultTimeout(5800)
  page.on('pageerror',err=>failures.push(err.stack))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))failures.push(m.text())})
  await page.addInitScript(saved=>{
   const cloud=window.cloud=saved
   const calls=window.calls=[]
   const ok=fn=>async(...args)=>{const done=args.pop();await new Promise(resolve=>setTimeout(resolve,5));done(null,fn(...args))}
   window.Telegram={WebApp:{
    initData:crypto.randomUUID(),initDataUnsafe:{user:{id:1103,username:'spire_guest',first_name:'Test'}},
    isVersionAtLeast:()=>true,ready:()=>calls.push('ready'),expand:()=>calls.push('expand'),
    disableVerticalSwipes:()=>calls.push('noSwipe'),setHeaderColor:()=>{},setBackgroundColor:()=>{},
    onEvent:()=>{},safeAreaInset:{top:19,bottom:13},contentSafeAreaInset:{top:10},
    HapticFeedback:{impactOccurred:l=>calls.push(l)},
    BackButton:{onClick:cb=>{window.pressBack=cb},show:()=>calls.push('show'),hide:()=>calls.push('hide')},
    CloudStorage:{
     setItem:ok((k,v)=>{cloud[k]=v;return true}),getItem:ok(k=>cloud[k]||''),
     getKeys:ok(()=>Object.keys(cloud)),getItems:ok(keys=>Object.fromEntries(keys.map(k=>[k,cloud[k]||'']))),
     removeItems:ok(keys=>{keys.forEach(k=>delete cloud[k]);return true})
    }
   }}
  },stash)
  await page.goto(url)
  return page
 }
 const a=await device({})
 await signBook(a,'Северный Страж')
 const tap=name=>a.locator('[data-a="'+name+'"]').first().tap()
 await tap('skip');await tap('hero:chrono');await tap('normal')
 await toChoices(a);await tap('reply:1');await tap('advance');await tap('coachSkip');await tap('node:a1f1x0')
 await a.waitForSelector('.coach[data-step="hero:chrono:1"]')
 await tap('coachSkip')
 await tap('select:0')
 await a.evaluate(()=>window.pressBack())
 await tap('end')
 await a.waitForFunction(()=>Object.keys(window.cloud).some(k=>k.startsWith('hsp1m_'+JSON.parse(localStorage['spire.game.v2.tg.1103']).revision.toString(36)+'_')))
 const data=await a.evaluate(()=>({calls:window.calls,saved:window.cloud,profile:JSON.parse(localStorage['spire.game.v2.tg.1103'])}))
 assert.equal(data.profile.run.battle.turn,2)
 for(const name of ['ready','expand','light','show','hide','noSwipe'])assert(data.calls.includes(name),name)
 await a.close()
 const b=await device(data.saved)
 await b.waitForSelector('.battle')
 await snap('synced',b)
 const copy=await b.evaluate(()=>JSON.parse(localStorage['spire.game.v2.tg.1103']))
 assert.equal(copy.profile.name,'Северный Страж')
 assert.equal(copy.profile.named,true)
 assert.equal(await b.locator('.guestbook').count(),0)
 assert.equal(copy.profile.tutorial.skipped,true)
 assert.deepEqual(copy.run,data.profile.run)
 assert.deepEqual(copy.story,data.profile.story)
 assert.equal(await b.evaluate(()=>document.documentElement.style.getPropertyValue('--inset-top')),'29px')
 await b.close()
 console.log('Telegram SDK emulation · cloud restore on second device passed')
}
