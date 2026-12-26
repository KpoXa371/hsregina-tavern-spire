// Запуск на отдельной тестовой базе. Подробности в README.

const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const url=process.env.APP_URL||'http://localhost:8790'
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
async function run(){
 const browser=await chromium.launch({executablePath,headless:true})
 const failures=[]
 try{
  const open=async(width,height,touch=true,intro=false)=>{
   const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true})
   p.on('request',req=>{if(!req.url().startsWith(url)&&!req.url().startsWith('blob:')&&!req.url().startsWith('data:'))failures.push('Запрос вне каталога игры '+req.url())})
   p.on('pageerror',err=>failures.push(err.stack))
   p.on('console',m=>{if(['warning','error'].includes(m.type()))failures.push(m.type()+': '+m.text().slice(0,200))})
   p.on('response',async r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url()+' '+(await r.text().catch(()=>'' )).slice(0,120))})
   p.setDefaultTimeout(4800)
   await isolate(p)
   await p.goto(url)
   await p.waitForSelector('[data-a="skip"]')
   if(!intro)await p.locator('[data-a="skip"]').click()
   return p
  }
  const p=await open(390,844,true,true)
  const get=cmd=>p.locator('[data-a="'+cmd+'"]').first()
  const click=async cmd=>{await get(cmd).tap()}
  const snap=async(name,page=p)=>{
   await page.waitForTimeout(360)
   const check=await page.evaluate(()=>({
    text:document.body.innerText.trim().slice(0,120).replace(/\n/g,' '),
    clipped:[...document.querySelectorAll('body,#stage,#game,.landing,.view,.sheet-body,.battle,.atlas,.route,.launch,.enemyrow,.player,.rowplay,.piles,.cinema')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]),
    hidden:[...document.querySelectorAll('.landing,.foe,.rowplay,.battle')].filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>[e.className,e.scrollHeight,e.clientHeight])
   }))
   console.log(name,check.text,JSON.stringify([check.clipped,check.hidden]))
   if(check.clipped.length)failures.push(name+' horizontal overflow')
   await page.screenshot({path:out+'/'+name+'.png'})
  }
  const phase=async page=>page.locator('#stage').getAttribute('data-page')
  const node=async id=>{await click('node:'+id);await p.waitForTimeout(120)}
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('spire.game.')))))
  const saved=async()=>p.waitForFunction(()=>{const v=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('spire.game.'))));return v&&!v.dirty})
  await snap('prologue')
  await click('advance');await snap('prologue2')
  await click('advance');await snap('prologue3');await click('advance')
  await snap('home')
  await click('codex');await snap('codex');await click('replay:prologue')
  await click('skip');await click('back')
  await click('hero:alchemist');await snap('alchemist')
  await click('hero:chrono');await snap('chrono')
  await click('hero:keeper')
  await click('sound');await click('normal');await snap('enter1');await click('reply:0');await click('advance')
  await p.waitForSelector('.node.live')
  await snap('map')
  await node('a1f1x0');await snap('battle')
  await click('intent:0');await snap('intent');await click('back')
  await click('select:0');await snap('selection')
  await click('zoom');await snap('zoom');await click('back')
  if(await get('cast').count())await click('cast');else await click('target:0')
  await saved()
  const before=(await read()).run
  assert(before.stats.cardsPlayed===1)
  await p.reload();await p.waitForSelector('.battle')
  assert.deepEqual((await read()).run,before)
  await click('potion:0');await snap('potion');await click('use:0');await click('target:0')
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
  const m=(await read()).run
  const idx=m.shop.items.findIndex(g=>g.price<=m.gold&&g.type==='card')
  assert(idx>=0)
  await click('item:'+idx);await click('buy:'+idx)
  assert((await read()).run.gold<m.gold)
  await click('leave');await node('a1f3x0');await snap('rest')
  await click('forge');await click('smith:deck:0');await snap('forge');await click('improve:0')
  assert((await read()).run.deck[0].gold)
  await node('a1f4x0');await snap('event')
  await p.locator('[data-a^="choose:"]:enabled').first().tap()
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
  await snap('daily-battle')
  for(const [w,h] of [[340,640],[440,850],[1280,920]]){
   const q=await open(w,h,w<500)
   await snap('home'+w,q)
   await q.locator('[data-a="normal"]').click()
   await q.locator('[data-a="skip"]').click()
   await q.waitForSelector('.node.live')
   await q.locator('[data-a="node:a1f1x0"]').click()
   await snap('battle'+w,q)
   await q.close()
  }

  const q=await open(390,844)
  const tap=cmd=>q.locator('[data-a="'+cmd+'"]').first().tap()
  await tap('normal');await tap('skip')
  await tap('node:a1f1x0')
  await q.waitForTimeout(510)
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
  await tap('sound');await tap('end')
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
 const {decideSecret}=await import('./simulate_balance.mjs')
 const {track,storyState,followUp}=await import('../docs/js/story.mjs')
 const {createHash}=require('node:crypto')
 const data=await read(),st=storyState()
 st.seen.push('prologue')
 const s=createRun({runId:'01'.repeat(16),hero:'keeper',seed:createHash('sha256').update('tavern-test-2000').digest('hex'),mode:'normal',date:data.date})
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
 await click('reply:1');await click('advance');await snap('key')
 await click('node:a4f1x2');await snap('archon-talk');await click('skip')
 await snap('archon')
 const fast=async a=>{
  await p.evaluate(name=>{
   const button=[...document.querySelectorAll('button')].find(e=>e.dataset.a===name)
   if(!button||button.disabled)throw Error('Missing button '+name)
   button.click()
  },a)
 }
 while(true){
  const current=(await read()).run
  if(current.phase==='result')break
  assert(++n<6500)
  const a=decideSecret(current)
  if(a.type==='end')await fast('end')
  if(a.type==='potion'){
   await fast('potion:'+a.index);await fast('use:'+a.index)
   if(await p.locator('.targetprompt').count())await fast('target:'+a.target)
  }
  if(a.type==='play'){
   await fast('select:'+a.index)
   await fast(cardInfo(current.battle.hand[a.index],current).target?'target:'+a.target:'cast')
  }
 }
 assert.equal((await read()).run.trueEnding,true)
 await p.waitForSelector('.cinema')
 await click('advance');await snap('trueEnding');await click('reply:0');await click('advance')
 await snap('crowned')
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
    initData:crypto.randomUUID(),initDataUnsafe:{user:{id:1103}},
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
 const tap=name=>a.locator('[data-a="'+name+'"]').first().tap()
 await tap('skip');await tap('hero:chrono');await tap('normal')
 await tap('reply:1');await tap('advance');await tap('node:a1f1x0')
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
 assert.deepEqual(copy.run,data.profile.run)
 assert.deepEqual(copy.story,data.profile.story)
 assert.equal(await b.evaluate(()=>document.documentElement.style.getPropertyValue('--inset-top')),'29px')
 await b.close()
 console.log('Telegram SDK emulation · cloud restore on second device passed')
}
