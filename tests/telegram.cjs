const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')

// Внешний адрес имитируем локально. Запросы к Supabase и Telegram исключены.
module.exports=async function checkTelegram(open,snap,browser){
 const origin='https://tavern.invalid/'
 const endpoint='https://test.supabase.co/functions/v1/verify-telegram-score'
 const config=fs.readFileSync('docs/js/config.js','utf8')
  .replace(/SUPABASE_URL\s*=\s*'[^']*'/,"SUPABASE_URL='https://test.supabase.co'")
  .replace(/SUPABASE_ANON_KEY\s*=\s*'[^']*'/,"SUPABASE_ANON_KEY='sb_publishable_test'")
 let snapshot={found:false},stale=false
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(9000)
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/*',async route=>{
  const req=route.request(),address=req.url()
  if(address===endpoint){
   const headers={'access-control-allow-origin':origin.slice(0,-1),'access-control-allow-headers':'apikey,content-type','access-control-allow-methods':'POST, OPTIONS'}
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
   const body=req.postDataJSON()
   if(body.initData!=='test'||!['load_account','save_account'].includes(body.action))errors.push('Неверный запрос')
   if(body.action==='load_account')return route.fulfill({headers,json:snapshot})
   if(stale)return route.fulfill({headers,json:{ok:false,stale:true,server:snapshot}})
   const {payload,revision,updatedAt}=body
   snapshot={found:true,revision,updatedAt,payload}
   return route.fulfill({headers,json:{ok:true,revision}})
  }
  if(!address.startsWith(origin)){
   errors.push('Неожиданный внешний запрос')
   return route.abort()
  }
  const file=path.resolve('docs',new URL(address).pathname.slice(1)||'index.html')
  assert(file.startsWith(path.resolve('docs')+path.sep))
  if(address===origin+'js/config.js')return route.fulfill({contentType:'text/javascript',body:config})
  return route.fulfill({path:file})
 })
 try{
  await p.goto(origin)
  await p.locator('.telegram-gate,.guestbook').waitFor()
  assert.equal(await p.locator('.guestbook').count(),0)
  assert.equal(await p.locator('.telegram-gate h2').innerText(),'Вход через Telegram')
  const link=p.getByRole('link',{name:/Открыть в Telegram/})
  assert.equal(await link.getAttribute('href'),'https://t.me/hsregina_spire_bot/game')
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('spire.game.'))),false)
  for(const [width,height] of [[390,844],[360,740]]){
   await p.setViewportSize({width,height})
   await snap('telegram-login-'+width,p)
   assert(await link.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  }
  // Одного идентификатора из SDK без подписанного initData недостаточно.
  await p.addInitScript(()=>{
   window.Telegram={WebApp:location.search==='?partial'?{initDataUnsafe:{user:{id:1234}}}:{ready(){},expand(){},initData:'test',initDataUnsafe:{user:{id:1234}},
    onEvent(name,fn){window.addEventListener(name,fn)}}}
  })
  await p.goto(origin+'?partial')
  assert.deepEqual(errors,[])
  await link.waitFor()
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('spire.game.'))),false)

  // После входа игра подтягивает поход с другого устройства без перезагрузки.
  await p.goto(origin)
  await p.locator('#hero-name').fill('Лунный Страж')
  await p.locator('.book-form [type="submit"]').tap()
  const tap=key=>p.locator('[data-a="'+key+'"]').first().tap()
  await tap('skip')
  await tap('stats')
  await p.getByText('Аккаунт Telegram синхронизирован').waitFor()
  assert(snapshot.found)
  const {createRun}=await import('../docs/js/engine.mjs')
  const update=(hero,number)=>{
   const revision=snapshot.revision+2,updatedAt=snapshot.updatedAt+2
   const run=createRun({hero,runId:String(number).repeat(32),seed:'sync',date:'2026-01-03'})
   const payload={...snapshot.payload,revision,updatedAt,run}
   payload.profile.tutorial={seen:[],skipped:true}
   snapshot={found:true,revision,updatedAt,payload}
  }
  update('chrono',1)
  await p.evaluate(()=>window.dispatchEvent(new Event('activated')))
  await p.locator('.atlas').waitFor()
  await tap('pause')
  assert.match(await p.locator('.resumeLine').innerText(),/Хрономант/)
  update('murloc',2)
  stale=true
  await tap('haptics')
  await p.getByRole('dialog',{name:/другом устройстве/}).waitFor()
  await snap('telegram-conflict',p)
  await tap('acceptServer')
  await p.locator('#sync-conflict').waitFor({state:'detached'})
  await p.locator('.atlas').waitFor()
  await tap('pause')
  assert.match(await p.locator('.resumeLine').innerText(),/Вождь Мурлоков/)
  assert.deepEqual(errors,[])
 }finally{await p.unrouteAll({behavior:'wait'});await p.close()}
}
