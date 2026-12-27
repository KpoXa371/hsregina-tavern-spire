const assert=require('node:assert/strict')

module.exports=async function checkDraft(open,snap){
 const {createRun,act,cardInfo}=await import('../docs/js/engine.mjs')
 const {cardBranches}=await import('../docs/js/synergy.mjs')
 const p=await open(390,844)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]').first().tap()
 const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&
  !document.querySelector('#game').inert&&!document.querySelector('.dealt-back'),selector)
 const checkOffers=async(selector,cards,n)=>{
  const rows=p.locator(selector)
  assert.equal(cards.length,n)
  assert.equal(new Set(cards.map(c=>c.id)).size,n)
  assert.equal(await rows.count(),n)
  const shown=await rows.evaluateAll(items=>items.map(row=>{
   const box=row.getBoundingClientRect(),caption=row.querySelector('.grow')
   return {
    name:caption.querySelector('b').textContent,
    desc:caption.querySelector('small').textContent,
    cost:row.querySelector('.thumbnail>i,.mana-medallion').textContent,
    fits:box.left>=0&&box.right<=innerWidth&&caption.scrollWidth<=caption.clientWidth+1&&
     caption.getBoundingClientRect().right<=(row.querySelector('.store-tools')?.getBoundingClientRect().left??box.right)+1
   }
  }))
  for(const [i,c] of cards.entries()){
   const v=cardInfo(c)
   assert.deepEqual(shown[i],{name:v.name+(v.gold?' ★':''),desc:v.desc,cost:String(v.cost),fits:true},c.id)
  }
  const index=cards.findIndex(c=>cardBranches(c.id,'keeper').includes('bastion'))
  assert(index>=0,'Ветка «Бастион» отсутствует среди '+cards.map(c=>c.id).join(', '))
  return index
 }
 try{
  // В колоде уже собран Бастион. На этом сиде ветка встречается и в первой
  // награде, и на витрине. В других походах такие совпадения не обязательны.
  // Враги, рука, награда и товары генерируются самой игрой.
  const s=createRun({hero:'keeper',seed:'draft-ui-44',date:'2026-03-19',runId:'draft-ui'})
  s.deck.push(...['capstan','doubleWall','rampart','slam'].map(id=>({id,gold:true})))
  act(s,{type:'node',id:'a1f1x0'})
  await p.evaluate(run=>{
   const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
   profile.run=run
   profile.story.current=null
   profile.profile.tutorial={seen:[],skipped:true}
   localStorage[key]=JSON.stringify(profile)
  },s)
  await p.reload()
  for(const [id,action] of [['capstan','cast'],['doubleWall','target:0']]){
   await ready('.battle')
   const i=(await read()).battle.hand.findIndex(c=>c.id===id)
   assert(i>=0,id)
   await tap('select:'+i)
   await tap(action)
  }
  await ready('.prize .listcard')
  const reward=await read()
  assert.equal(reward.stats.fights,1)
  const pick=await checkOffers('.prize .listcard',reward.reward.cards,3)
  await snap('v41-draft-reward',p)
  assert.equal(await p.locator('.prize .reward-zoom').count(),3)
  assert.equal(await p.locator('.prize .synergy-badge').count(),reward.reward.cards.filter(c=>cardBranches(c.id,'keeper').includes('bastion')).length)
  assert.equal(await p.locator('.reward-row').nth(pick).locator('.synergy-badge').innerText(),'✦ В ваш билд')
  await tap('offer:'+pick)
  const tag=p.locator('.sheet .tags .tag').first()
  await tag.tap()
  assert.equal(await tag.getAttribute('aria-expanded'),'true')
  assert(await p.locator('.inline-help .term-copy').innerText())
  await snap('v411-reward-preview',p)
  await tap('back')
  assert.deepEqual(await read(),reward)
  await tap('claim:'+pick)
  await ready('.node.live')
  const taken=reward.reward.cards[pick]
  assert.equal((await read()).deck.at(-1).id,taken.id)
  await tap('node:a1f2x0')
  await ready('.shop [data-store]')
  const shop=(await read()).shop
  const cards=shop.items.filter(c=>c.type==='card')
  const slot=await checkOffers('.shop [data-store]',cards,5)
  await snap('v41-draft-shop',p)
  await p.reload()
  await ready('.shop [data-store]')
  assert.deepEqual((await read()).shop,shop,'Витрина изменилась после перезагрузки')
  const item=cards[slot],index=shop.items.indexOf(item)
  await p.locator('.shop [data-store]').nth(2).evaluate(row=>row.scrollIntoView({block:'center',behavior:'instant'}))
  assert.equal(await p.locator('.shop .synergy-badge').count(),cards.filter(c=>cardBranches(c.id,'keeper').includes('bastion')).length)
  await snap('v41-draft-cards',p)
  await tap('item:'+index)
  assert.equal(await p.locator('.store-info .card.full .card-desc').textContent(),cardInfo(item.id).desc)
  await tap('buy:'+index)
  await p.waitForFunction(i=>JSON.parse(localStorage['spire.game.v2.guest']).run.shop.items[i].sold,index)
  const bought=await read()
  assert.deepEqual(bought.deck.slice(-2).map(c=>c.id),[taken.id,item.id])
  assert.equal(bought.gold,reward.gold-item.price)
  console.log('Бастион · награда и покупка',taken.id,item.id)
 }finally{await p.close()}
}
