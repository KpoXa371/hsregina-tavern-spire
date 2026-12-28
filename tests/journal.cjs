const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')

module.exports=async function checkJournal(open,snap){
 const {createRun}=await import('../docs/js/engine.mjs')
 const {runLoadout,moscowDay}=await import('../docs/js/records.mjs')
 const ids=['surf','armada','drake','hotStreak']
 const key='spire.game.v2.guest'
 const history=Array.from({length:18},(_,i)=>{
  const hero=i===0?'murloc':i%2?'pirate':'dragon',s=createRun({seed:'past'+i,hero,date:moscowDay(),runId:String(i)})
  s.relics.push('coin','bone')
  return {runId:s.runId,hero,mode:i===1?'daily':'normal',score:12500-i,date:s.date,ascension:i===0?15:0,
   time:Date.now()-i*60000,win:i!==1,crown:i===0,act:i===0?4:3,floor:i===0?47:i===1?32:45,
   streak:i===0?4:0,foe:i===1?'rat':null,name:'Гость',me:true,loadout:i===2?null:runLoadout(s,ids[i%ids.length])}
 })
 for(const [w,h] of [[340,690],[390,844]]){
  const p=await open(w,h)
  const tap=a=>p.locator('[data-a="'+a+'"]:not([inert] *)').first().tap()
  try{
   await tap('stats')
   await tap('journal')
   await p.waitForSelector('.empty-journal')
   await p.evaluate(({key,history})=>{
    const account=JSON.parse(localStorage[key])
    account.history=history
    Object.assign(account.profile,{unlocks:['pirate','dragon','murloc'],runs:18,wins:17,streak:1,bestStreak:4,achievements:[]})
    localStorage[key]=JSON.stringify(account)
   },{key,history})
   await p.addInitScript(()=>{
    const paint=CanvasRenderingContext2D.prototype.fillText
    window.posterText=[]
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
     if(this.canvas.width===1080&&this.canvas.height===1350)window.posterText.push(text)
     return paint.call(this,text,...args)
    }
   })
   await p.reload()
   await tap('stats')
   await tap('wardrobe')
   for(const id of ids){
    const sel='.wardrobe:not(.locked) [data-back="'+id+'"] svg'
    assert(await p.locator(sel).isVisible())
    const box=await p.locator(sel).boundingBox()
    assert(box.width>40&&box.height>55)
   }
   await tap('equip:title:hotStreak')
   await tap('equip:back:drake')
   await snap('journal-wardrobe-'+w,p)
   await tap('back')
   assert.match(await p.locator('.wear').innerText(),/На кураже/)
   await tap('journal')
   assert.equal(await p.locator('.journal-row').count(),15)
   assert.equal(await p.locator('.journal-name').textContent(),'Янтарный Лис')
   await snap('journal-list-'+w,p)
   for(const i of [0,1,2]){
    await tap('loadout:'+i)
    if(i===2)assert(await p.locator('.missing-loadout').isVisible())
    else{
     assert.match(await p.locator('.journal-outcome').innerText(),i===1?/Кладовая крыса/:/Истинный финал/)
     if(i===0){
      await snap('journal-details-'+w,p)
      await tap('recordCard:0')
      await p.locator('.cardinfo .tag').first().tap()
      await p.waitForSelector('.term-copy')
      await tap('back')
      await tap('relic:coin')
      await p.waitForSelector('.sceneicon')
      await tap('back')
     }
    }
    await p.evaluate(()=>{window.posterText=[]})
    const file=p.waitForEvent('download')
    await tap('journalPNG')
    const destination=path.join(process.env.SPIRE_SHOTS||'.tmp','journal-'+w+'-'+i+'.png')
    await (await file).saveAs(destination)
    const png=fs.readFileSync(destination)
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),1080)
    assert.equal(png.readUInt32BE(20),1350)
    const lines=await p.evaluate(()=>window.posterText)
     assert(lines.includes('Янтарный Лис'))
     assert(!lines.includes('Гость'))
    assert(lines.includes(history[i].score.toLocaleString('ru-RU')))
    assert(lines.some(text=>text.includes(history[i].date)))
    assert.equal(lines.includes('СЕРИЯ ПОБЕД · 4'),i===0)
    if(i===0)assert(lines.includes('Вождь Мурлоков и Прибоя')&&lines.includes('Ракушка Вождя'))
    if(i===1)assert(lines.includes('Последний удар · Кладовая крыса'))
    if(i===2)assert(lines.includes('Карты в этом походе не записаны'))
    await tap('back')
   }
   await tap('back')
   await tap('back')
   await tap('top')
   await tap('period:all')
   const title=p.locator('.ranking .record-title').first()
   assert.equal(await title.innerText(),'Голос Прибоя')
   await snap('journal-ranking-'+w,p)
   assert.equal(await p.evaluate(key=>JSON.parse(localStorage[key]).epoch,key),'v5.3-clean')

   // Старый локальный снимок содержит ник. На стриме он не должен мелькнуть даже на один кадр.
   await p.addInitScript(key=>{
    const aliasTest='@Test_Player_42',user={id:5151,username:aliasTest}
    const saved=JSON.parse(localStorage[key])
    saved.profile.name=aliasTest
     delete saved.profile.named
    saved.history.forEach(t=>{t.name=aliasTest})
    localStorage['spire.game.v2.tg.'+user.id]=JSON.stringify(saved)
    window.Telegram={WebApp:{ready(){},expand(){},initData:'test',initDataUnsafe:{user}}}
    window.exposed=false
    new MutationObserver(list=>{
     if(list.some(x=>[...x.addedNodes].some(n=>n.textContent?.includes(aliasTest))))window.exposed=true
    }).observe(document,{subtree:true,childList:true})
   },key)
   await p.reload()
   await p.waitForSelector('#hero-name')
   assert.equal(await p.locator('#hero-name').inputValue(),'')
   await p.locator('#hero-name').fill('Лунный Заяц')
   await p.locator('#hero-name').press('Enter')
   await tap('stats')
   assert.equal(await p.evaluate(async()=>(await import('./js/client.mjs')).account.profile.name),'Лунный Заяц')
   await tap('journal')
   await tap('loadout:0')
   assert.match(await p.locator('.record-summary h3').innerText(),/Лунный Заяц/)
   await tap('back')
   await tap('back')
   await tap('back')
   await p.evaluate(async row=>{
    const {board}=await import('./js/client.mjs')
    board.ready=true
    board.top=async()=>({date:row.date,items:[{...row,name:'Игрок сервера',me:true}],local:false})
   },history[0])
   await tap('top')
   const mine=p.locator('.ranking.me').first()
   for(const period of ['day','week','all']){
    await tap('period:'+period)
    assert.match(await mine.innerText(),/Игрок сервера/)
   }
   await mine.tap()
   assert.match(await p.locator('.record-summary h3').innerText(),/Игрок сервера/)
   await tap('back')
   await tap('scope')
   await p.locator('.ranking.me').first().waitFor()
   assert.match(await mine.innerText(),/Лунный Заяц/)
   assert.equal(await p.evaluate(()=>window.exposed),false)
  }finally{await p.close()}
 }
 console.log('Журнал · гардероб, 15 записей, осмотр, PNG и титулы рейтинга')
}
