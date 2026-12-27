const assert=require('node:assert/strict')

// Входим в готовую комнату. Сами развилки, отказ и подтверждение проходим касаниями.
module.exports=async function checkCrossroads(open,snap){
 const {createRun,CARDS,HEROES,POTIONS,RELICS,EVENTS,act}=await import('../docs/js/engine.mjs')
 const {builds}=await import('../docs/js/arsenal.mjs')
 const p=await open(390,844)
 const one=cmd=>p.locator('[data-a="'+cmd+'"]').first()
 const tap=cmd=>one(cmd).tap()
 const read=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']).run)
 const shot=id=>snap('v37-event-'+id,p)
 const sheet=p.locator('.sheet-body')
 const options=sheet.locator('[data-a^="eventCard:"]')
 const confirm=()=>sheet.locator('[data-a^="eventApply:"]').tap()
 const drops=p.locator('.event-drop')
 async function enter(id,hero,{gold=[],potions}={}){
  const e=EVENTS[id]
  const s=createRun({hero,seed:'crossroads-'+id,runId:'test-'+id,date:'2026-03-19'})
  Object.assign(s,{phase:'event',act:e.act,floor:5,totalFloor:15*(e.act-1)+5,event:{id,outcome:null}})
  for(const i of gold)s.deck[i].gold=true
  if(potions)s.potions=potions
  await p.evaluate(run=>{
   const k='spire.game.v2.guest',profile=JSON.parse(localStorage[k])
   profile.run=run
   profile.story.current=null
   localStorage[k]=JSON.stringify(profile)
  },s)
  await p.reload()
  await p.waitForSelector('.comic-event')
  await p.evaluate(()=>document.fonts.ready)
  const buttons=p.locator('.comic-event .option')
  const special=e.options.find(o=>o.hero===hero)
  assert.equal(await buttons.count(),e.options.filter(o=>!o.hero||o.hero===hero).length)
  assert.equal(await p.locator('.class-choice').count(),Number(!!special))
  if(special){
   assert.equal(await buttons.first().locator('.hero-answer').textContent(),HEROES[hero].name)
   assert.equal(await buttons.first().locator('b').textContent(),special.label)
   assert.equal(await buttons.first().locator('small').textContent(),special.desc)
  }
  assert.equal(await drops.count(),0)
  return s
 }
 async function outcome(run,choice){
  act(run,{type:'choose',...choice})
  await p.waitForSelector('.resolved')
  assert.deepEqual(await read(),run)
  assert.equal(await drops.count(),run.event.loot.length)
  for(const [i,item] of run.event.loot.entries()){
   const def=({card:CARDS,relic:RELICS,potion:POTIONS})[item.type][item.id]
   const row=drops.nth(i)
   assert((await row.textContent()).includes(def.name))
   assert.equal(await row.locator('.drop-art svg,.illustration svg').count(),1)
   if(item.type==='card')assert.equal(await row.locator('.golden').count(),Number(item.gold))
   if(item.change==='removed')assert(await row.evaluate(n=>n.classList.contains('removed')))
  }
 }
 async function branches(hero,selected){
  const possible=[...new Set(Object.values(CARDS).filter(c=>c.hero===hero&&c.build).map(c=>c.build))]
  const names=await options.locator('b').allTextContents()
  assert.equal(names.length,5)
  assert.deepEqual(names.sort(),possible.map(id=>builds[id]).sort())
  await options.filter({hasText:builds[selected]}).tap()
  assert((await sheet.textContent()).includes('Направление · '+builds[selected]))
 }
 try{
  // Особый ответ первым в списке. Должны сработать именно его условия, а не цена ответа №0.
  const guild=await enter('guildSign','keeper',{gold:[4]})
  await shot('guild')
  await p.locator('.class-choice').tap()
  assert.equal(await options.count(),8)
  await options.nth(4).tap()
  await shot('branches')
  await branches('keeper','ward')
  await sheet.getByText('Изменить выбор').tap()
  await branches('keeper','tavern')
  assert.deepEqual(await read(),guild)
  await confirm()
  await outcome(guild,{index:3,targets:[4],build:'tavern'})
  assert.equal(guild.gold,100)
  assert.equal(guild.hp,guild.maxHp-3)
  assert.equal(CARDS[guild.deck[4].id].build,'tavern')
  assert(guild.deck[4].gold)
  assert.deepEqual(guild.event.loot.map(x=>x.change),['removed','added'])
  await shot('specialize')
  await p.reload()
  await p.waitForSelector('.resolved')
  assert.deepEqual(await read(),guild)
  assert.equal(await drops.count(),2)
  await tap('continue')
  assert.equal((await read()).phase,'map')

  const paid=await enter('guildSign','chrono')
  await tap('eventPick:0')
  await options.first().tap()
  await branches('chrono','tempest')
  await confirm()
  await outcome(paid,{index:0,targets:[0],build:'tempest'})
  assert.equal(paid.gold,80)
  assert.equal(CARDS[paid.deck[0].id].build,'tempest')

  // Меняем второй флакон при полном поясе. До подтверждения можно поменять и карту, и сборку.
  const garden=await enter('glassOrchard','mech',{potions:['life',HEROES.mech.potion,'mana']})
  await tap('eventPick:1')
  assert.deepEqual(await options.locator('b').allTextContents(),garden.potions.map(id=>POTIONS[id].name))
  await shot('bottles')
  await options.nth(1).tap()
  await options.nth(5).tap()
  await branches('mech','foundry')
  assert.deepEqual(await read(),garden)
  await confirm()
  await outcome(garden,{index:1,targets:[5],potionIndex:1,build:'foundry'})
  assert.deepEqual(garden.potions,['life','mana'])
  assert.deepEqual(garden.event.loot.map(x=>x.type),['potion','card','card'])
  assert.equal(CARDS[garden.deck[5].id].build,'foundry')
  await shot('exchange')
  await drops.first().locator('.drop-zoom').tap()
  assert((await sheet.textContent()).includes(POTIONS[HEROES.mech.potion].desc))
  assert.equal(await sheet.locator('[data-a^="use:"]').count(),0)
  await tap('back')
  assert.deepEqual(await read(),garden)

  await enter('sap','pack',{potions:[]})
  assert(await one('eventPick:0').isDisabled())
  const roots=await enter('sap','pack',{gold:[0]})
  await tap('eventPick:0')
  await options.first().tap()
  assert.equal(await options.count(),9)
  await options.last().tap()
  await confirm()
  await outcome(roots,{index:0,potionIndex:0,targets:[9]})
  assert.equal(roots.potions.length,0)
  assert(roots.deck[9].gold)
  assert.deepEqual(roots.event.loot.map(x=>x.change),['removed','upgraded'])

  for(const [id,hero] of [['cheeseVault','pack'],['lastTrain','mech'],['glassOrchard','alchemist']]){
   const s=await enter(id,hero)
   await p.locator('.class-choice').tap()
   await outcome(s,{index:EVENTS[id].options.findIndex(o=>o.hero===hero)})
   const item=s.event.loot[0]
   if(hero==='alchemist'){
    assert.equal(POTIONS[item.id].hero,hero)
    assert(['rare','epic'].includes(POTIONS[item.id].rarity))
   }else assert.equal(RELICS[item.id].set,hero)
  }
  const post=await enter('batPost','chrono',{gold:[8]})
  await p.locator('.class-choice').tap()
  await options.nth(8).tap()
  await confirm()
  await outcome(post,{index:2,targets:[8]})
  assert.deepEqual(post.deck.at(-1),post.deck[8])
  assert.equal(post.gold,100)
  assert.equal(post.hp,post.maxHp-3)
  const twin=await enter('iceRoses','chrono')
  await tap('choose:0')
  await outcome(twin,{index:0})
  assert.equal(new Set(twin.event.loot.filter(x=>x.type==='relic').map(x=>x.id)).size,2)
  assert.equal(CARDS[twin.event.loot.at(-1).id].type,'curse')
  await shot('twins')
  const duel=await enter('chalk','pack')
  await tap('eventDuel:0')
  await p.waitForSelector('.battle')
  const entered=await read()
  assert.equal(entered.totalFloor,duel.totalFloor)
  assert.equal(entered.battle.enemies.length,1)
  assert(entered.event.challenge)
  await p.reload()
  await p.waitForSelector('.battle')
  assert.deepEqual(await read(),entered)
 }finally{await p.close()}
}
