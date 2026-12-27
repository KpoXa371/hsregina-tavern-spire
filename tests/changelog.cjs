const assert=require('node:assert/strict')

module.exports=async function checkChangelog(open){
 const {CURRENT_PATCH,PATCH_NOTES}=await import('../docs/js/changelog.mjs')
 const p=await open(360,640,true,false,true,()=>{
  window.Telegram={WebApp:{
   ready(){},expand(){},isVersionAtLeast:v=>v==='6.1',setHeaderColor(){},setBackgroundColor(){},
   BackButton:{onClick:cb=>window.pressBack=cb,show(){},hide(){}}
  }}
 })
 const sheet=p.locator('.patch-notes-sheet')
 const seen=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).profile.seenPatch)
 const tap=a=>p.locator('[data-a="'+a+'"]').tap()
 const beforeUpdate=async()=>{
  await p.evaluate(()=>{
   const key='spire.game.v2.guest',account=JSON.parse(localStorage[key])
   delete account.profile.seenPatch
   localStorage[key]=JSON.stringify(account)
  })
  await p.reload()
 }
 try{
  await p.locator('#hero-name').fill('Янтарный Лис')
  await p.locator('.book-form [type="submit"]').tap()
  await p.locator('.cinema').waitFor()
  assert.equal(await sheet.count(),0)
  assert.equal(await seen(),CURRENT_PATCH)
  await tap('skip')
  await p.locator('.landing').waitFor()
  assert.equal(await sheet.count(),0)

  // Каждый способ закрытия проверяем с профилем до обновления.
  for(const close of [
   ()=>sheet.getByRole('button',{name:'Вперёд в Шпиль!'}).tap(),
   ()=>sheet.getByRole('button',{name:'Закрыть'}).tap(),
   ()=>p.locator('#overlay').tap({position:{x:5,y:5}}),
   ()=>p.keyboard.press('Escape'),
   ()=>p.evaluate(()=>window.pressBack())
  ]){
   await beforeUpdate()
   await sheet.waitFor()
   assert.equal(await seen(),undefined)
   await close()
   await sheet.waitFor({state:'detached'})
   assert.equal(await seen(),CURRENT_PATCH)
  }
  await p.reload()
  await p.locator('.landing').waitFor()
  assert.equal(await sheet.count(),0)
  await tap('sound')
  const menu=p.locator('#mixer [data-a="patchNotes"]')
  assert.equal(await menu.innerText(),PATCH_NOTES[0].title)
  await menu.tap()
  await sheet.waitFor()
  assert.equal(await sheet.locator('h2').innerText(),PATCH_NOTES[0].title)
  const items=sheet.locator('.patch-notes-list li')
  assert.equal(await items.count(),PATCH_NOTES[0].items.length)
  assert(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().height<=innerHeight))
  assert.equal(await p.locator('#overlay').evaluate(el=>getComputedStyle(el).backdropFilter),'none')
  await items.last().scrollIntoViewIfNeeded()
  assert(await items.last().evaluate(el=>el.getBoundingClientRect().bottom<=el.parentElement.getBoundingClientRect().bottom+1))
  await sheet.getByRole('button',{name:'Вперёд в Шпиль!'}).tap()

  // Общий рейтинг без запросов к Supabase. В личном рейтинге подписи не было и раньше.
  await p.evaluate(async()=>{
   const {board}=await import('./js/client.mjs')
   board.ready=true
   board.top=async()=>({date:'2026-03-19',local:false,items:[{
    name:'Страж',verified:false,hero:'keeper',win:false,floor:12,score:740,ascension:5,
    loadout:{deckSize:12,build:'bastion',cards:[],relics:[]}
   }]})
  })
  await tap('top')
  const row=p.locator('#ranking .ranking')
  assert.match(await row.innerText(),/Этаж 12 · V/)
  assert.doesNotMatch(await p.locator('#ranking').innerText(),/Без проверки/)
  await row.tap()
  await p.locator('.record-info .record-build').waitFor()
  assert.doesNotMatch(await p.locator('.record-info').innerText(),/Без проверки/)
  await tap('back')
  await tap('back')

  // Сохранённая глава и обучение имеют приоритет перед новостями.
  await tap('normal')
  await p.locator('.cinema').waitFor()
  await beforeUpdate()
  await p.locator('.cinema').waitFor()
  assert.equal(await sheet.count(),0)
  await tap('skip')
  await p.locator('.coach').waitFor()
  await p.reload()
  await p.locator('.coach').waitFor()
  assert.equal(await sheet.count(),0)
  assert.equal(await seen(),undefined)
 }finally{await p.close()}
}
