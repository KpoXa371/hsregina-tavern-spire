const assert=require('node:assert/strict')

module.exports=async function checkTypes(open,snap){
 const {createRun,act,CARDS}=await import('../docs/js/engine.mjs')
 const names={attack:'Атака',skill:'Навык',power:'Талант',curse:'Проклятие',status:'Статус'}
 for(const w of [340,390]){
  const p=await open(w,w===340?740:844)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
  const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back,.way-fx'),selector)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
  async function load(s){
   await p.evaluate(s=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=s
    profile.story.current=null
    profile.profile.tutorial={seen:[],skipped:true}
    localStorage[key]=JSON.stringify(profile)
   },s)
   await p.reload()
   await ready('.battle')
  }
  async function chips(selector,cards){
   const data=await p.locator(selector).evaluateAll(rows=>rows.map(row=>{
    const chip=row.querySelector('.kind-chip'),caption=row.querySelector('.grow')
    const r=chip.getBoundingClientRect(),lbl=caption.getBoundingClientRect(),badge=row.querySelector('.synergy-badge')?.getBoundingClientRect()
    return [chip.dataset.kind,chip.textContent,!!chip.querySelector('svg'),r.right<=lbl.right+1&&r.left>=lbl.left-1&&caption.scrollWidth<=caption.clientWidth+1&&(!badge||badge.left>=r.right||badge.top>=r.bottom)]
   }))
   assert.deepEqual(data,cards.map(c=>[CARDS[c.id].type,names[CARDS[c.id].type],true,true]))
  }
  try{
   const run=createRun({hero:'keeper',seed:'draft-ui-47',date:'2026-03-19',runId:'types'})
   run.deck.push(...['capstan','doubleWall','rampart','slam'].map(id=>({id,gold:true})))
   act(run,{type:'node',id:'a1f1x0'})
   for(const count of [6,7,8,9,10]){
    const s=structuredClone(run)
    const b=s.battle
    b.energy=2
    b.hand=['strike','guard','fervor','allin','blank','scam','twins','goldleaf','dagger','feast'].slice(0,count)
      .map((id,i)=>({id,gold:i===1,uid:b.nextUid++,...(i===1?{temp:true,triplet:true}:{})}))
    await load(s)
    if(count===8||count===10)await snap('types-'+w+'-fan-'+count,p)
    const overlaps=()=>p.locator('.handcard').evaluateAll(nodes=>nodes.flatMap(node=>{
     const desc=node.querySelector('.card-desc')
     const rect=desc.getBoundingClientRect()
     const test=(x,y)=>document.elementFromPoint(x,y)?.closest('.handcard')===node
     return [rect.top+2,rect.bottom-2].every(y=>test(rect.left+2,y)&&test(rect.right-2,y))?[]:[node.dataset.hand]
    }))
    assert.deepEqual(await overlaps(),[],w+'px · '+count+' карт')
    assert.ok(await p.locator('.direct-loss').evaluate(el=>
     el.getBoundingClientRect().bottom<=document.querySelector('.actionbar').getBoundingClientRect().top))
    const result=await p.locator('.handcard').evaluateAll(nodes=>nodes.map(el=>{
     const mark=el.querySelector('.kind-medallion'),pill=el.querySelector('.kind-chip')
     const visible=e=>{
      const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
      return document.elementFromPoint(x,y)?.closest('.handcard')===el&&r.left>=0&&r.right<=innerWidth
     }
     const triplet=el.querySelector('.triplet-badge')
     return [mark.dataset.kind,pill.textContent,!!mark.querySelector('svg'),visible(mark),visible(el.querySelector('.pip')),
      !triplet||visible(triplet)&&triplet.getBoundingClientRect().top>=mark.getBoundingClientRect().bottom-1,
      pill.offsetHeight>0]
    }))
    assert.deepEqual(result,b.hand.map(c=>[CARDS[c.id].type,names[CARDS[c.id].type],true,true,true,true,w===390]))
    assert.equal(await p.locator('.handcard.no-mana .kind-medallion[data-kind="attack"]').count(),1)
    const colors=await p.locator('.kind-medallion').evaluateAll(list=>list.map(mark=>getComputedStyle(mark).color))
    assert.deepEqual(colors.slice(0,3),['rgb(255, 107, 122)','rgb(69, 227, 195)','rgb(227, 155, 255)'])
    assert.notEqual(colors[3],colors[0])
    await p.locator('[data-hand="1"] .kind-medallion').tap()
    await ready('.actionbar .kind-action[data-kind="skill"]')
    if(count===8||count===10)await snap('types-'+w+'-action-'+count,p)
    assert.deepEqual(await overlaps(),[],w+'px после выбора')
    assert.deepEqual(await p.locator('.inhand .pip,.inhand .kind-medallion,.inhand .triplet-badge').evaluateAll(nodes=>nodes.filter(el=>{
     const r=el.getBoundingClientRect()
     return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('.handcard')!==el.closest('.handcard')
    }).map(el=>el.closest('.handcard').dataset.hand+' '+el.className)),[])
    if(count===8){
     await tap('zoom')
     await p.waitForSelector('.sheet .full .kind-medallion[data-kind="skill"]')
     await snap('types-'+w+'-inspect',p)
     assert.equal(await p.locator('.sheet .full .kind-chip').innerText(),'НАВЫК')
     assert.equal(await p.locator('.sheet .full .triplet-badge').innerText(),'×2')
     await tap('back')
     await tap('deck')
     await p.waitForSelector('.sheet .listcard')
     await chips('.sheet .listcard',s.deck)
     await snap('types-'+w+'-deck',p)
    }
   }
   await load(run)
   for(const [id,cmd] of [['capstan','cast'],['doubleWall','target:0']]){
    await ready('.battle')
    const b=(await read()).battle
    await tap('select:'+b.hand.findIndex(c=>c.id===id));await tap(cmd)
   }
   await ready('.prize .reward-row')
   assert.equal(await p.locator('.counter-reward .comic-balloon-body b').textContent(),'Леди HSRegina')
   await chips('.prize .listcard',(await read()).reward.cards)
   await snap('types-'+w+'-reward',p)
   await tap('claim:2')
   await ready('.node.live')
   await tap('node:a1f2x0')
   await ready('.shop [data-store]')
   assert.equal(await p.locator('.counter-shop .comic-balloon-body b').textContent(),'Леди HSRegina')
   assert.equal(await p.locator('.counter-shop h2').textContent(),'Лавка Леди HSRegina')
   await snap('types-'+w+'-counter',p)
   await chips('.shop [data-store]',(await read()).shop.items.filter(c=>c.type==='card'))
   await p.locator('.store-row[data-store]').nth(2).evaluate(row=>row.scrollIntoView({block:'center',behavior:'instant'}))
   await snap('types-'+w+'-shop',p)
  }finally{await p.close()}
 }
}
