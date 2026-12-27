const assert=require('node:assert/strict')

module.exports=async function checkEndTurn(open,snap){
 const {createRun,available,act}=await import('../docs/js/engine.mjs')
 const {heroLessons}=await import('../docs/js/tutorial.mjs')
 for(const [width,height] of [[340,740],[390,844]]){
  const p=await open(width,height)
  try{
   const s=createRun({hero:'keeper',seed:'end-turn',runId:'end-turn',date:'2026-12-27'})
   act(s,{type:'node',id:available(s)[0].id})
   s.battle.enemies=Array.from({length:3},()=>({id:'goblin',step:2,scale:.4,hp:36,maxHp:36,phase:1,block:0,status:{}}))
   for(const c of [...s.battle.hand,...s.battle.draw])c.id='guard'
   s.potions=['divine']
   await p.evaluate(({s,seen})=>{
    const key='spire.game.v2.guest',data=JSON.parse(localStorage[key])
    data.run=s
    data.story.current=null
    data.profile.tutorial={seen,skipped:true}
    localStorage[key]=JSON.stringify(data)
   },{s,seen:heroLessons(s.hero).map(v=>v.id)})
   // Управляем часами страницы, чтобы проверить первые миллисекунды хода
   // и точную границу в 900 мс независимо от загрузки машины.
   await p.clock.install()
   await p.reload()
   await p.waitForFunction(()=>document.querySelector('.endbtn:enabled')&&!document.querySelector('#game').inert)
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+650)))
   const advance=ms=>p.clock.fastForward(ms)
   const status=()=>p.evaluate(()=>({
    turn:Number(document.querySelector('.turnlog').textContent.match(/\d+/)[0]),
    busy:document.querySelector('#game').inert,
    locked:document.querySelector('.endbtn').disabled
   }))
   // locator.tap() сам дождался бы конца блокировки.
   const tap=async a=>{
    const box=await p.locator('[data-a="'+a+'"]').first().boundingBox()
    assert(box,'Нет кнопки '+a)
    await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
   }
   const end=async turn=>{
    await tap('end')
    assert.deepEqual(await status(),{turn,busy:true,locked:true})
   }
   const returned=async turn=>{
    // Три врага в обычном темпе занимают больше двух секунд.
    await advance(800)
    assert.deepEqual(await status(),{turn,busy:false,locked:true},'Касание должно ускорить ход врагов')
   }

   for(const [turn,target] of [[1,'end'],[2,'potion:0']]){
    await end(turn)
    // WebView может прислать click по новой кнопке уже после смены DOM.
    const pointer={pointerType:'touch',pointerId:72,isPrimary:true,bubbles:true,cancelable:true,detail:1}
    const consumed=await p.evaluate(opts=>!document.querySelector('#stage').dispatchEvent(new PointerEvent('pointerdown',opts)),pointer)
    assert(consumed,'Ускоряющее касание перехвачено во время боя')
    await returned(turn+1)
    if(turn===1){
     await p.waitForTimeout(380) // Закончить раздачу карт (CSS), игровые часы стоят.
     await snap('end-locked-'+width,p)
    }
    await advance(899)
    assert((await status()).locked,'Раннее снятие защиты без действия игрока')
    await advance(40)
    assert(!(await status()).locked,'Кнопка осталась заблокированной после таймера')
    const swallowed=await p.evaluate(({target,pointer})=>{
     const el=document.querySelector('[data-a="'+target+'"]')
     el.dispatchEvent(new PointerEvent('pointerup',pointer))
     return !el.dispatchEvent(new PointerEvent('click',pointer))
    },{target,pointer})
    assert(swallowed,'Запоздалый click не должен нажимать '+target)
    assert.deepEqual(await status(),{turn:turn+1,busy:false,locked:false})
    assert.equal(await p.locator('[data-a="use:0"]').count(),0)
   }

   for(const [turn,first,confirm] of [[3,'select:0','cast'],[4,'potion:0','use:0']]){
    await end(turn)
    await tap('end') // реальное касание во время серии ударов
    await returned(turn+1)
    await tap('end') // повторный тап сразу после возвращения управления
    assert.deepEqual(await status(),{turn:turn+1,busy:false,locked:true})
    await tap(first)
    assert((await status()).locked,'Один лишь осмотр не снимает защиту')
    await tap(confirm)
    assert((await status()).busy,'Розыгрыш доступен сразу на новом ходу')
    await advance(650)
    assert.deepEqual(await status(),{turn:turn+1,busy:false,locked:false},'Защита снята после '+confirm)
   }
   console.log('Защита конца хода · '+width+'×'+height+' · ускорение, удержание, карта и зелье')
  }finally{await p.close()}
 }
}
