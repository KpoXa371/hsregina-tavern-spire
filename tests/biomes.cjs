const assert=require('node:assert/strict')
module.exports=async function checkBiomes(open,snap){
 const {createRun,act,available}=await import('../docs/js/engine.mjs')
 const {BIOMES,biomeKeys}=await import('../docs/js/biomes.mjs')
 const {heroLessons}=await import('../docs/js/tutorial.mjs')
 // Найдём реальные карты, где можно войти в засаду. Сохраняем путь от первого этажа.
 const maps=new Map()
 for(let n=0;n<200&&maps.size<biomeKeys.length;n++){
  const s=createRun({hero:'keeper',seed:'ambush-'+n,runId:'ambush',ascension:11,date:'2026-12-27'})
  const danger=s.map.find(v=>v.hazard)
  if(!danger||maps.has(s.biomes[0]))continue
  let node=danger
  while(node.y>1){
   node=s.map.find(v=>v.next.includes(node.id))
   s.path.unshift(node.id)
  }
  s.floor=s.totalFloor=s.path.length
  assert.ok(available(s).includes(danger))
  const copy=structuredClone(s)
  act(copy,{type:'node',id:danger.id})
  if(copy.battle.hand.some(c=>c.id==='strike'))maps.set(s.biomes[0],[s,danger.id])
 }
 assert.equal(maps.size,7)
 for(const [width,height] of [[340,740],[390,844]]){
  const p=await open(width,height)
  const click=a=>p.locator('[data-a="'+a+'"]').first().click()
  try{
   await click('codex')
   await click('codextab:biomes')
   assert.equal(await p.locator('.region-row').count(),7)
   await snap('biome-atlas-'+width,p)
   await click('biome:harbor')
   await p.getByText('Обитатели',{exact:true}).first().waitFor()
   await snap('biome-details-'+width,p)
   for(const [id,[s,node]] of maps){
    await p.evaluate(({s,seen})=>{
     const key='spire.game.v2.guest',data=JSON.parse(localStorage[key])
     data.run=s
     data.story.current=null
     data.profile.tutorial={seen,skipped:true}
     localStorage[key]=JSON.stringify(data)
    },{s,seen:heroLessons(s.hero).map(v=>v.id)})
    await p.reload()
    await p.locator('.atlas .hazard.live').first().waitFor()
    assert.equal(await p.locator('html').getAttribute('data-biome'),id)
    assert.equal(await p.locator('.maphead h2').innerText(),BIOMES[id].name)
    await snap('biome-'+id+'-'+width,p)
    if(id!=='harbor')continue
    await click('node:'+node)
    await p.getByText(/на 8 монет больше/).waitFor()
    await snap('biome-ambush-'+width,p)
    await click('regular:'+node)
    await p.waitForFunction(()=>document.querySelector('.battle')&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
    assert.ok([2,3].includes(await p.locator('.foe').count()))
    await p.waitForFunction(()=>!document.querySelector('.battle svg[data-sprite]'))
    await p.evaluate(()=>{
     window.savedNodes=['.enemyrow','.creature img.sprite-baked','.hand','.handcard .illustration img.sprite-baked','#fighter img.sprite-baked'].map(q=>document.querySelector(q))
    })
    await p.locator('.handcard[aria-label^="Удар кружкой"]').first().tap()
    await p.locator('.foe.aim').first().waitFor()
    await p.locator('.preview-note').first().waitFor()
    await snap('biome-fight-'+width,p)
    await click('cancel')
    assert.equal(await p.locator('.foe.aim,.handcard.chosen,.preview-note').count(),0)
    assert.ok(await p.evaluate(()=>savedNodes.every(v=>v?.isConnected)),'Выбор карты не пересоздаёт спрайты и поле боя')
   }
  }finally{await p.close()}
 }
}
