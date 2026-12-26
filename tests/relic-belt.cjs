const assert=require('node:assert/strict')

module.exports=async function checkRelics(open,snap){
 const {createRun,act,RELICS}=await import('../docs/js/engine.mjs')
 for(const [w,h] of [[340,640],[390,844]]){
  const p=await open(w,h)
  try{
   const client=await p.context().newCDPSession(p)
   const belt=p.locator('.belt .relics')
   const run=createRun({seed:'belt-12',runId:'ui-belt',hero:'keeper',date:'2026-01-03'})
   act(run,{type:'node',id:'a1f1x0'})
   run.potions=['fire','thunder','divine']
   const load=async()=>{
    await p.evaluate(s=>{
     const k='spire.game.v2.guest',profile=JSON.parse(localStorage[k])
     profile.story.current=null
     profile.run=s
     localStorage[k]=JSON.stringify(profile)
    },run)
    await p.reload()
    await belt.waitFor()
    await p.waitForFunction(n=>document.querySelectorAll('.belt [data-relic]').length===n,run.relics.length)
   }
   const layout=async()=>{
    const issues=await p.locator('.belt').evaluate(el=>{
     const area=el.getBoundingClientRect(),errors=[]
     const parts=['.shards','.relics','[data-a="relics"]','.potions']
     const boxes=parts.map(key=>el.querySelector(key)?.getBoundingClientRect())
     for(const [i,box] of boxes.entries()){
      if(!box||box.width<1||box.height<1||box.left<area.left-1||box.right>area.right+1){
       errors.push(parts[i]);continue
      }
      for(let j=0;j<i;j++){
       const other=boxes[j]
       if(other&&Math.min(box.right,other.right)-Math.max(box.left,other.left)>1&&
         Math.min(box.bottom,other.bottom)-Math.max(box.top,other.top)>1)errors.push([parts[i],parts[j]])
      }
     }
     return errors
    })
    assert.deepEqual(issues,[],'Пояс при ширине '+w)
    assert.equal(await p.locator('.belt .potions button').count(),3)
   }
   const fades=(left,right)=>p.waitForFunction(([l,r])=>{
    const bar=document.querySelector('.belt .relics')
    return bar.classList.contains('fade-left')===l&&bar.classList.contains('fade-right')===r
   },[left,right])
   await load()
   assert(await belt.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   await fades(false,false)

   run.relics.push(...Object.keys(RELICS).filter(id=>!RELICS[id].starter).slice(0,11))
   await load()
   await fades(false,true)
   await layout()
   const r=await belt.boundingBox()
   const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:r.y+r.height/2,id:1}]})
   const swipe=async first=>{
    const x=r.x+r.width-8,travel=(r.width-16)*(first ? .72 : 1)
    await touch('touchStart',x)
    for(let i=1;i<=7;i++){
     await touch('touchMove',x-travel*i/7)
     await p.waitForTimeout(17)
    }
    // Удерживаем палец до остановки, чтобы видеть обе подсказки до инерционной прокрутки.
    if(first)await fades(true,true)
    await p.waitForTimeout(95)
    await touch('touchEnd')
   }
   await swipe(true)
   assert(await belt.evaluate(el=>el.scrollLeft>0))
   if(w===340)await snap('relic-belt-small',p)
   for(let i=0;i<10&&await belt.evaluate(el=>el.scrollLeft+el.clientWidth<el.scrollWidth-1);i++)await swipe(false)
   await fades(true,false)
   await layout()
   const last=belt.locator('[data-relic]').last()
   assert(await last.evaluate(el=>{
    const box=el.getBoundingClientRect(),windowBox=el.closest('.relics').getBoundingClientRect()
    return box.left>=windowBox.left-1&&box.right<=windowBox.right+1
   }),'Последняя реликвия видна целиком')
   await last.tap()
   assert.equal(await p.locator('.sheet h2').innerText(),RELICS[run.relics.at(-1)].name)
   await p.locator('.sheet header [data-a="back"]').tap()

   for(const pause of [false,true]){
    if(pause)await p.locator('[data-a="pause"]').tap()
    await p.locator((pause?'.sheet ':'.belt ')+'[data-a="relics"]').tap()
    await p.locator('.relic-sheet').waitFor()
    assert.equal(await p.locator('.sheet h2').innerText(),'Собранные реликвии (12)')
    const entries=p.locator('.relic-sheet .relic-entry')
    const rows=await entries.evaluateAll(nodes=>nodes.map(el=>({text:el.innerText,art:!!el.querySelector('svg')})))
    assert.equal(rows.length,12)
    for(const id of run.relics){
     const relic=RELICS[id]
     assert(rows.some(row=>row.art&&row.text.includes(relic.name)&&row.text.includes(relic.desc)),relic.name)
    }
    if(!pause&&w===390)await snap('relic-sheet',p)
    await entries.last().scrollIntoViewIfNeeded()
    assert(await entries.last().evaluate(el=>{
     const box=el.getBoundingClientRect(),body=el.closest('.sheet-body').getBoundingClientRect()
     return box.top>=body.top-1&&box.bottom<=body.bottom+1
    }),'Последнее описание доступно целиком')
    await p.locator('.sheet header [data-a="back"]').tap()
   }
  }finally{await p.close()}
 }
}
