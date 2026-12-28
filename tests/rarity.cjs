const assert=require('node:assert/strict')

module.exports=async function checkRarity(open,snap){
 const {createRun,makeMap,act,cardInfo}=await import('../docs/js/engine.mjs')
 const p=await open(390,844)
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
 const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&
  !document.querySelector('#game').inert&&!document.querySelector('.dealt-back'),selector)
 const load=async(chapter,type,seed)=>{
  const s=createRun({hero:'keeper',seed:'rarity-ui-'+seed,date:'2026-03-19',runId:'rarity-'+type+chapter})
  s.act=chapter
  makeMap(s)
  const node=s.map.find(v=>v.type===type)
  s.floor=node.y-1
  s.totalFloor=15*(chapter-1)+s.floor
  s.path=[s.map.find(v=>v.next.includes(node.id)).id]
  s.deck.push(...['capstan','doubleWall','rampart','slam'].map(id=>({id,gold:false})))
  if(type==='boss'&&chapter===2)s.relics.push('die')
  act(s,{type:'node',id:node.id})
  // Оставляем игроку добивание. Награду и весь ассортимент формирует сама игра.
  if(s.battle){
   Object.assign(s.battle.enemies[0],{hp:1,phase:type==='boss'?2:1,block:0,status:{}})
   s.battle.hand[0].id='strike'
  }
  await p.evaluate(run=>{
   const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
   profile.run=run
   profile.story.current=null
   profile.profile.tutorial={seen:[],skipped:true}
   localStorage[key]=JSON.stringify(profile)
  },s)
  await p.reload()
  if(s.battle){
   await ready('.battle')
   await tap('select:0')
   await tap('target:0')
   if(type==='boss')await tap('skip')
   await ready('.prize .reward-row')
   await p.waitForSelector('.way-fx',{state:'detached'})
  }else await ready('.shop [data-store]')
  return read()
 }
 // Проверяем видимость последнего предложения, включая кнопку лупы, после прокрутки.
 const checkRows=async(cards,shop=false)=>{
  const rows=p.locator(shop?'.shop [data-store]':'.prize .reward-row')
  assert.equal(await rows.count(),cards.length)
  assert.equal(new Set(cards.map(c=>c.id)).size,cards.length)
  const end=shop?rows.last():p.locator('.prize [data-a="leave"]')
  await end.evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}))
  const shown=await rows.evaluateAll(items=>items.map((row,i)=>{
   const zoom=row.querySelector('.reward-zoom,.store-zoom')
   const caption=row.querySelector('.grow')
   const item=row.querySelector('.listcard')||row
   const box=row.getBoundingClientRect(),glass=zoom.getBoundingClientRect()
   const label=caption.getBoundingClientRect()
   const hit=document.elementFromPoint(glass.left+glass.width/2,glass.top+glass.height/2)
   return {
    name:caption.querySelector('b').textContent,desc:caption.querySelector('small').textContent,
    tier:['common','rare','epic','legendary'].find(k=>item.classList.contains(k)),
    fits:box.left>=0&&box.right<=innerWidth&&caption.scrollWidth<=caption.clientWidth+1&&
     label.right<=glass.left+1&&label.bottom<=box.bottom+1&&glass.bottom<=box.bottom+1&&
     (!i||items[i-1].getBoundingClientRect().bottom<=box.top+1),
    reachable:i!==items.length-1||zoom.contains(hit)
   }
  }))
  for(const [i,c] of cards.entries()){
   const v=cardInfo(c)
   assert.deepEqual(shown[i],{name:v.name+(v.gold?' ★':''),desc:v.desc,tier:v.rarity,fits:true,reachable:true},c.id)
  }
  return shown.map(item=>item.tier)
 }
 try{
  // Две награды с профильной картой и одна без неё. Для проверки
  // одиночного добивания выбран этаж с одним элитным врагом.
  for(const [chapter,type,seed,n] of [[1,'boss',0,3],[2,'boss',0,4],[2,'boss',1,4],[2,'elite',0,3]]){
   const run=await load(chapter,type,seed),cards=run.reward.cards
   assert.equal(cards.length,n)
   const tiers=await checkRows(cards)
   if(type==='boss'){
    assert(tiers.every(t=>t==='legendary'))
    assert.equal(run.relics.includes('die'),n===4)
    const index=cards.findIndex(c=>c.id==='gateCrash')
    assert.equal(index>=0,seed===0)
    if(index>=0)assert.equal(await p.locator('.prize .reward-row').nth(index).locator('.synergy-badge').innerText(),'✦ В ваш билд')
    else assert.equal(await p.locator('.prize .synergy-badge').count(),0)
    if(chapter===1){
     const card=cards[index]
     await snap('v42-boss-3',p)
     await tap('offer:'+index)
     const modal=p.locator('.sheet.cardinfo .card.full.legendary')
     assert.equal(await modal.locator('.card-desc').textContent(),cardInfo(card).desc)
     assert.equal(await modal.locator('.illustration svg').count(),1)
     await snap('v42-legendary-preview',p)
     await p.locator('.cardinfo .tag').first().tap()
     assert(await p.locator('.inline-help .term-copy').innerText())
     await tap('back')
     assert.deepEqual(await read(),run)
    }else await snap(index>=0?'v42-boss-4':'v531-boss-4-mixed',p)
   }else{
    assert(tiers.some(t=>t==='epic'||t==='legendary'))
    await snap('v42-elite',p)
   }
   await tap('claim:'+(n-1))
   await p.waitForFunction(()=>JSON.parse(localStorage['spire.game.v2.guest']).run.phase==='map')
   const after=await read()
   assert.deepEqual(after.deck.at(-1),cards.at(-1))
   assert.equal(after.act,chapter+Number(type==='boss'))
  }
  const shop=await load(3,'shop',4),cards=shop.shop.items.filter(g=>g.type==='card')
  assert.equal(cards.length,5)
  const tiers=await checkRows(cards,true)
  assert(tiers.slice(0,2).every(t=>['common','rare'].includes(t)))
  assert(tiers.slice(2,4).every(t=>['rare','epic'].includes(t)))
  assert(['epic','legendary'].includes(tiers[4]))
  await snap('v42-shop',p)
  await tap('compare:4')
  await tap('version:4:1')
  const upgraded=cardInfo({id:cards[4].id,gold:true})
  assert.equal(await p.locator('.store-info .card.golden .card-desc').textContent(),upgraded.desc)
  await tap('back')
  assert.deepEqual(await read(),shop)
 }finally{await p.close()}
}
