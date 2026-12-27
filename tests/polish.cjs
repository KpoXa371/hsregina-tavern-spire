const assert=require('node:assert/strict')
module.exports=async function polish(open,snap){
 const {createRun,act,makeMap,available,cardInfo}=await import('../docs/js/engine.mjs')
 for(const w of [340,390]){
  const p=await open(w,w===340?740:844)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
  const ready=selector=>p.waitForFunction(sel=>!!document.querySelector(sel)&&!document.querySelector('#game').inert&&!document.querySelector('.coach,.way-fx,.dealt-back'),selector)
  const data=()=>p.evaluate(()=>JSON.parse(localStorage['spire.game.v2.guest']))
  const load=async(run,selector)=>{
   await p.evaluate(run=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=run
    profile.story.current=null
    profile.profile.tutorial={seen:[],skipped:true}
    profile.profile.runs=1
    profile.profile.wins=1
    delete profile.profile.streak
    delete profile.profile.bestStreak
    profile.history=[{runId:'past',win:true,time:Date.now()-400000,hero:'keeper',score:10400,mode:'normal',floor:45}]
    localStorage[key]=JSON.stringify(profile)
   },run)
   await p.reload()
   await ready(selector)
  }
  async function check(name){
   await snap('polish-'+w+'-'+name,p)
   const errors=await p.evaluate(()=>{
    const list=document.querySelectorAll('.market-mark,.store-tools button,.ice-label,.deck-tools button,.stock-row .line,.store-item .grow,.result-brand,.result-actions button,.profile-streak,.win-streak')
    return [...list].filter(el=>{
     const r=el.getBoundingClientRect()
     return el.scrollWidth>el.clientWidth+1||r.left<0||r.right>innerWidth+1||
      [...el.parentElement.children].some(b=>{
       if(el===b||!b.matches('button'))return false
       const q=b.getBoundingClientRect()
       return q.left<r.right-1&&q.right>r.left+1&&q.top<r.bottom-1&&q.bottom>r.top+1
      })
    }).map(el=>el.outerHTML.slice(0,100))
   })
   assert.deepEqual(errors,[])
  }
  const fresh=()=>createRun({hero:'keeper',seed:'winter-market',runId:'a'.repeat(32),date:'2026-12-27'})
  try{
   const s=fresh()
   s.gold=400
   s.deck.push(...['scam','fervor','blank','doubleWall','capstan','toast'].map(id=>({id,gold:id==='toast'})))
   const node=available(s)[0]
   node.type='shop'
   act(s,{type:'node',id:node.id})
   const next=available({...s,phase:'map'})[0]
   next.type='shop'
   await load(s,'.shop')
   await tap('freeze:0')
   await p.locator('.frozen').scrollIntoViewIfNeeded()
   await check('card')
   await tap('freeze:0')
   assert.equal((await data()).run.frozenShopItem,null)
   for(const i of [5,7]){
    await tap('freeze:'+i)
    assert.equal((await data()).run.frozenShopItem.id,s.shop.items[i].id)
    assert.equal(await p.locator('.frozen').count(),1)
   }
   await p.reload()
   await ready('.frozen')
   await p.locator('.frozen').evaluate(el=>el.scrollIntoView({block:'center'}))
   await check('belt')
   await tap('leave')
   await ready('.atlas')
   await tap('node:'+next.id)
   await ready('.shop')
   const current=await data()
   const slot=current.run.shop.items.findIndex(g=>g.reserved)
   assert.equal(current.run.shop.items[slot].id,s.shop.items[7].id)
   assert.equal(current.run.frozenShopItem,null)
   await tap('locate:'+slot)
   await p.waitForFunction(()=>{const r=document.querySelector('.ice-label').getBoundingClientRect();return r.top>document.querySelector('.shop').getBoundingClientRect().top&&r.bottom<document.querySelector('.shop-footer').getBoundingClientRect().top})
   await check('held')
   await tap('freeze:'+slot)
   await tap('item:'+slot)
   await tap('buy:'+slot)
   assert.equal((await data()).run.frozenShopItem,null)
   await tap('deck')
   await p.waitForSelector('.deck-tools')
   assert.equal(await p.locator('.way-fx:visible,#toast.show').count(),0)
   await check('deck')
   assert.equal(await p.locator('.listcard').count(),s.deck.length)
   await tap('deckView:junk:deck')
   assert.equal(await p.locator('.listcard').count(),2)
   await check('junk')
   await tap('deckView:skill:deck')
   await tap('deckView:skill:cost')
   const rows=await p.locator('.deck-sheet .listcard').evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.a.split(':')[2])))
   assert.ok(rows.every(i=>cardInfo(s.deck[i]).type==='skill'))
   const cost=rows.map(i=>cardInfo(s.deck[i]).cost)
   assert.deepEqual(cost,[...cost].sort((a,b)=>a-b))
   await tap('look:deck:'+rows[0])
   await p.waitForSelector('.card.full')
   assert.ok((await p.locator('.full .card-title').textContent()).includes(cardInfo(s.deck[rows[0]]).name))
   await tap('back')
   assert.equal(await p.locator('.deck-sheet .listcard').count(),rows.length)
   await check('sorted')
   await tap('back')

   const fight=fresh()
   act(fight,{type:'node',id:available(fight)[0].id})
   const battle=fight.battle
   Object.assign(battle,{attacks:1,skills:1,talents:0,orderBook:true,energy:2})
   battle.hand=['strike','guard','openMic','strike','allin'].map((id,i)=>({id,uid:battle.nextUid++,...(i===3?{temp:true,gold:true,triplet:true}:{})}))
   await load(fight,'.battle')
   assert.deepEqual(await p.locator('.combo-ready').evaluateAll(els=>els.map(e=>e.dataset.hand)),['2','3'])
   await check('combo')
   await tap('select:3')
   await check('chosen')
   await tap('select:4')
   assert.equal(await p.locator('.no-mana.combo-ready').count(),0)

   const final=fresh()
   Object.assign(final,{act:3,totalFloor:44,floor:14,startedAt:Date.now()-600000})
   final.stats.bosses=2
   final.deck=s.deck
   makeMap(final)
   const boss=final.map.find(n=>n.type==='boss')
   final.path=[final.map.find(n=>n.next.includes(boss.id)).id]
   act(final,{type:'node',id:boss.id})
   final.battle.hand=[{id:'strike',uid:final.battle.nextUid++}]
   Object.assign(final.battle.enemies[0],{hp:1,block:0,phase:2,status:{}})
   await load(final,'.battle')
   await tap('select:0')
   await tap('target:0')
   await ready('.cinema')
   for(let i=0;i<3&&await p.locator('.cinema').count();i++)await tap('skip')
   await ready('.results')
   await check('win')
   assert.equal((await data()).profile.streak,2)
   assert.match(await p.locator('.win-streak').textContent(),/Серия побед: 2/)
   // Перехватываем обе точки отправки, не публикуя результат и не открывая Telegram.
   await p.evaluate(width=>{
    window.open=(url,where)=>{window.inviteLink={url,where}}
    if(width===390)window.Telegram={WebApp:{openTelegramLink(url){window.inviteLink={url,where:'sdk'}}}}
   },w)
   await tap('challenge')
   const invite=await p.evaluate(()=>{delete window.Telegram;return window.inviteLink})
   assert.equal(invite.where,w===390?'sdk':'_blank')
   const link=new URL(invite.url)
   assert.equal(link.searchParams.get('url'),'https://t.me/hsregina_spire_bot/game')
   const text=link.searchParams.get('text')
   assert.equal(text.split('\n').length,2)
   assert.match(text,/Серия побед/)
   const download=p.waitForEvent('download')
   await tap('download')
   await (await download).saveAs((process.env.SPIRE_SHOTS||'.tmp')+'/polish-'+w+'-png.png')
   await tap('home')
   await ready('.landing')
   await check('home')
   await tap('stats')
   assert.deepEqual(await p.locator('.profile-streak b').allTextContents(),['2','2'])
   await check('profile')
  }finally{await p.close()}
 }
}
