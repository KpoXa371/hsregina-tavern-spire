const assert=require('node:assert/strict')

module.exports=async function checkGuestBook(open,snap){
 const {normalizeHeroName}=await import('../docs/js/records.mjs')
 for(const [width,height] of [[340,740],[390,844]]){
  const p=await open(width,height,true,false,false,()=>{
   const user={id:5885,username:'tg_private_hidden',first_name:'HiddenFirstname'}
   window.Telegram={WebApp:{
    ready(){},expand(){},initData:'test',initDataUnsafe:{user},isVersionAtLeast:v=>v==='6.1',
    setHeaderColor(){},setBackgroundColor(){},
    BackButton:{onClick:cb=>window.pressBack=cb,show(){},hide(){}}
   }}
   const privateText=s=>s?.includes(user.username)||s?.includes(user.first_name)
   window.exposed=false
   new MutationObserver(list=>{
    if(list.some(x=>[...x.addedNodes].some(n=>privateText(n.textContent)||privateText(n.outerHTML)))||
       [...document.querySelectorAll('input')].some(el=>privateText(el.value)))window.exposed=true
   }).observe(document,{subtree:true,childList:true})
  })
  const input=p.locator('#hero-name'),submit=p.locator('.book-form [type="submit"]')
  const profile=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.tg.5885']).profile)
  const tap=a=>p.locator('[data-a="'+a+'"]:not([inert] *)').first().tap()
  const checkFit=async()=>{
   const ok=await p.evaluate(()=>{
    const elements=['.guestbook','input','.book-dice','.book-form [type="submit"]'].map(q=>document.querySelector(q))
    return elements.every(el=>{
     const b=el.getBoundingClientRect()
     return b.left>=0&&b.top>=0&&b.bottom<=innerHeight+1&&b.right<=innerWidth+1&&b.height>=38
    })&&!elements.slice(1).some((el,i,arr)=>i&&el.getBoundingClientRect().top<arr[i-1].getBoundingClientRect().bottom&&el.getBoundingClientRect().bottom>arr[i-1].getBoundingClientRect().top)
   })
   assert(ok,'Все элементы ввода должны помещаться на экране')
  }
  try{
   await p.waitForSelector('.guestbook')
   assert.equal(await p.locator('.guestbook h2').innerText(),'Книга гостей Таверны')
   assert.equal(await input.inputValue(),'')
   assert.equal(await p.locator('.guestbook [data-a="back"]').count(),0)
   await p.keyboard.press('Escape')
   await p.evaluate(()=>window.pressBack())
   await p.touchscreen.tap(6,140)
   assert(await input.isVisible())
   await snap('guestbook-'+width,p)
   await checkFit()
   for(const text of ['Я','__','httpLink','t.me/xyz','Привет!','a'.repeat(25)]){
    await input.fill(text)
    await submit.tap()
    assert.equal(await input.getAttribute('aria-invalid'),'true')
    assert((await p.locator('#name-error').innerText()).length>0)
    assert(!(await profile()).named)
   }
   await p.locator('.book-dice').tap()
   const dice=await input.inputValue()
   assert(dice&&normalizeHeroName(dice)===dice)
   await input.tap()
   await p.setViewportSize({width,height:310})
   await input.fill(' @Ёжик    Два_3-Т  ')
   await snap('guestbook-keyboard-'+width,p)
   await checkFit()
   if(width===340)await input.press('Enter')
   else await submit.tap()
   await p.setViewportSize({width,height})
   await tap('skip')
   assert((await profile()).named)
   assert.equal((await profile()).name,'Ёжик Два_3-Т')
   await tap('stats')
   assert.equal(await p.locator('.profile-name b').innerText(),'Ёжик Два_3-Т')
   await tap('editName')
   assert.equal(await input.inputValue(),'Ёжик Два_3-Т')
   await input.fill('Не сохранять')
   await p.keyboard.press('Escape')
   assert.equal((await profile()).name,'Ёжик Два_3-Т')
   await tap('editName')
   const long='Ш'.repeat(24)
   await input.fill(long)
   await submit.tap()
   assert.equal(await p.locator('.profile-name b').innerText(),long)
   await snap('guestbook-profile-'+width,p)
   await tap('journal')
   assert.equal(await p.locator('.journal-name').textContent(),long)
   await p.reload()
   await tap('stats')
   assert.equal(await p.locator('.profile-name b').innerText(),long)
   assert.equal(await p.evaluate(()=>window.exposed),false)
   assert.equal(await p.locator('.guestbook').count(),0)
  }finally{await p.close()}
 }
 console.log('Книга гостей · приватность, переименование и клавиатура на 340 и 390 px')
}
