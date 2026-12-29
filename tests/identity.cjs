const assert=require('node:assert/strict')

// Реальная стартовая колода и пояс. Меняем порядок добора и соперников,
// чтобы на каждом кадре были видны обе карты и все восемь героев прошли одну сцену.
module.exports=async function checkIdentity(open,snap){
 const {createRun,act,available,HEROES,POTIONS}=await import('../docs/js/engine.mjs')
 const {basics}=await import('../docs/js/arsenal.mjs')
 const p=await open(390,844)
 const one=cmd=>p.locator('[data-a="'+cmd+'"]').first()
 const tap=cmd=>one(cmd).tap()
 const ready=()=>p.waitForFunction(()=>!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
 const cues=()=>p.evaluate(()=>window.battleCues)
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 async function load(run){
  await p.evaluate(run=>{
   const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
   profile.run=run
   profile.story.current=null
   localStorage[key]=JSON.stringify(profile)
  },run)
  await p.reload();await p.waitForSelector('.battle')
  await ready()
 }
 const checkUI=async selector=>{
  const covered=await p.locator(selector).evaluateAll(els=>els.filter(el=>{
   const r=el.getBoundingClientRect()
   return r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
    document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==el
  }).map(e=>e.dataset.a))
  assert.deepEqual(covered,[],'Перекрыта кнопка')
 }
 const checkBrew=async brew=>{
  assert.equal(await p.locator('.sheet h2').textContent(),brew.name)
  assert.equal(await p.locator('.sheet .sceneicon svg').count(),1)
  assert.equal(await p.locator('.sheet p').first().textContent(),brew.desc)
 }
 try{
  await p.addInitScript(()=>{
   window.battleCues=[]
   new MutationObserver(records=>{
    for(const entry of records)for(const el of entry.addedNodes){
     if(el.classList?.contains('bfx-resource'))window.battleCues.push(el.textContent)
    }
   }).observe(document,{subtree:true,childList:true})
  })
  for(const [hero,h] of Object.entries(HEROES)){
   const brew=POTIONS[h.potion],cards=basics[hero]
   await tap('hero:'+hero)
   await checkUI('.starter button,.launch button')
   if(hero==='pirate')await snap('v40-captain',p)
   assert((await one('startBrew').getAttribute('aria-label')).includes(brew.name))
   await tap('startBrew');await checkBrew(brew)
   await snap('v37-brew-'+hero,p)
   await tap('back');await tap('starter')
   const names=await p.locator('.sheet .listcard b').allTextContents()
   assert.equal(names.filter(n=>n===cards.weapon).length,4)
   assert.equal(names.filter(n=>n===cards.armor).length,['pack','dragon'].includes(hero)?3:4)
   await tap('back')
  }
  for(const [hero,h] of Object.entries(HEROES)){
   const brew=POTIONS[h.potion],cards=basics[hero]
   const run=createRun({hero,seed:'identity-37',date:'2026-03-19',runId:'identity-'+hero})
   assert.deepEqual(run.potions,[h.potion])
   act(run,{type:'node',id:available(run)[0].id})
   const b=run.battle,all=[...b.hand,...b.draw]
   const take=id=>{
    const i=all.findIndex(c=>c.id===id)
    assert(i>=0,'В колоде нет '+id)
    return all.splice(i,1)[0]
   }
   b.hand=[take(cards.attack),take(cards.defense),...all.splice(0,3)]
   b.draw=all;b.initial=b.hand.map(c=>c.uid)
   b.enemies=['engineer','goblin'].map((id,i)=>({
    id,hp:200,maxHp:200,status:{},scale:1,step:i?0:1,phase:1,block:0
   }))
   await load(run)
   for(const [i,name] of [cards.weapon,cards.armor].entries()){
    const btn=one('select:'+i)
    assert.equal(await btn.getAttribute('aria-label'),name)
    assert.equal(await btn.locator('.card-title').textContent(),name)
    assert.equal(await btn.locator('.illustration > :is(svg,img.sprite-baked)').count(),1)
    assert(await btn.locator('.card').evaluate(c=>c.scrollHeight<=c.clientHeight+1))
   }
   await checkUI('.rowplay button,.bottle,.creature,.intent,.turnhead button')
   await snap('v37-'+hero,p)
   await tap('select:0');await tap('target:0');await ready()
   act(run,{type:'play',index:0,target:0})
   assert.deepEqual(await saved(),run)
   await tap('select:0');await tap('cast');await ready()
   act(run,{type:'play',index:0})
   assert.deepEqual(await saved(),run)
   await tap('potion:0');await checkBrew(brew)
   await tap('use:0')
   if(await one('cast').count()){
    assert.equal(await p.locator('.actionbar strong').textContent(),brew.name)
    await tap('cast')
   }
   await ready()
   act(run,{type:'potion',index:0})
   assert.deepEqual(await saved(),run)
   assert.equal(await p.locator('.bottle').count(),0)
   if(hero==='mech')assert((await cues()).includes('Магнит +1'))
   if(hero==='pirate'){
    await tap('mechanic')
    assert.match(await p.locator('.salvo-dial').textContent(),/До залпа осталось потратить 4/)
    await snap('v40-doubloons',p)
    await tap('back')
    await tap('end');await ready()
    const actions=act(run,{type:'end'})
    assert(actions.some(e=>e.type==='detonate'))
    assert.equal(b.spentDoubloons,2)
    const labels=await cues()
    assert(labels.some(label=>/^\+\d+ Дубл\./.test(label)))
    assert.deepEqual(labels.slice(-3),['−2 Дубл.','+2 боч.','Взрыв бочек!'])
    assert.deepEqual(await saved(),run)
    b.hand=[{id:'prizeRaid',uid:b.nextUid++},{id:'pocketMarket',uid:b.nextUid++,gold:true}]
    b.energy=3
    await load(run)
    await tap('select:0');await tap('target:0');await ready()
    act(run,{type:'play',index:0,target:0})
    await tap('select:0')
    assert.match(await p.locator('.action-text').textContent(),/Залп/)
    await snap('v40-contraband',p)
    await tap('cast');await ready()
    const volley=act(run,{type:'play',index:0})
    assert.equal(volley.filter(e=>e.type==='salvo').length,1)
    assert((await cues()).includes('Залп!'))
    assert.equal(b.hand.filter(c=>c.temp).length,2)
    assert.deepEqual(await saved(),run)
    await snap('v40-salvo',p)
   }
   if(hero==='pack'){
    // Вернувшийся Волк должен перехватить удар уже второго врага.
    Object.assign(b.pack[0],{hp:13,reborn:true})
    b.status.thorns=3
    await load(run)
    const original=structuredClone(run)
    const normal=await enemyTurn(p,tap,false)
    await ready()
    const fx=act(run,{type:'end'})
    assert(fx.some(e=>e.type==='rebirth'))
    assert.equal(fx.filter(e=>e.thorns).length,4)
    assert.equal(fx.filter(e=>e.type==='intercept').length,4)
    assert.deepEqual(await saved(),run)
    assert.deepEqual(normal.ids,['foe0','foe1'])
    assert(!normal.overlap)
    // Точные интервалы — в choreo.test.mjs. В браузере проверяем видимую паузу с допуском на кадр.
    assert(normal.ends[0]-normal.starts[0]>700,JSON.stringify(normal))
    assert(normal.starts[1]-normal.ends[0]>=50,JSON.stringify(normal))
    assert(normal.ends[1]-normal.starts[1]>470,JSON.stringify(normal))
    await load(original)
    const fast=await enemyTurn(p,tap,true)
    await ready()
    assert(fast.total<normal.total)
    assert.deepEqual(await saved(),run)
    console.log('Ход Стаи и двух противников, обычный и по тапу',JSON.stringify({normal,fast}))
   }
  }
 }finally{await p.close()}
}

async function enemyTurn(p,tap,fast){
 await p.evaluate(()=>{
  const stage=document.getElementById('stage')
  const times=window.enemyTimes={starts:[],ends:[],ids:[],overlap:false,total:null}
  let start,active=null
  const observer=new MutationObserver(()=>{
   if(!stage.classList.contains('bfx-running')){
    if(start==null)return
    times.total=performance.now()-start
    if(active)times.ends.push(times.total)
    observer.disconnect()
    return
   }
   start??=performance.now()
   const now=performance.now()-start
   const list=stage.querySelectorAll('.foe.bfx-active')
   if(list.length>1)times.overlap=true
   const id=list[0]?.id||null
   if(active===id)return
   if(active)times.ends.push(now)
   if(id){times.ids.push(id);times.starts.push(now)}
   active=id
  })
  observer.observe(stage,{subtree:true,attributes:true,attributeFilter:['class']})
 })
 await tap('end')
 if(fast){
  await p.waitForFunction(()=>window.enemyTimes.ids.length>0)
  await p.touchscreen.tap(188,418)
 }
 await p.waitForFunction(()=>window.enemyTimes.total!==null)
 return p.evaluate(()=>window.enemyTimes)
}
