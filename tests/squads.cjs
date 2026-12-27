const assert=require('node:assert/strict')

module.exports=async function checkSquads(open,snap){
 const {squad}=await import('./squad-cases.mjs')
 const {planFor}=await import('../docs/js/forecast.mjs')
 const {heroLessons}=await import('../docs/js/tutorial.mjs')
 const {ENEMIES}=await import('../docs/js/engine.mjs')
 for(const [w,h] of [[340,690],[390,844]]){
  const p=await open(w,h)
  const tap=cmd=>p.locator('[data-a="'+cmd+'"]:not([inert] *)').first().tap()
  async function load(s){
   await p.evaluate(({s,seen})=>{
    const key='spire.game.v2.guest',profile=JSON.parse(localStorage[key])
    profile.run=s
    profile.story.current=null
    profile.profile.tutorial={seen,skipped:true}
    localStorage[key]=JSON.stringify(profile)
   },{s,seen:heroLessons(s.hero).map(v=>v.id)})
   await p.reload()
   await p.waitForFunction(()=>document.querySelector('.battle')&&!document.querySelector('#game').inert&&!document.querySelector('.dealt-back'))
   await p.evaluate(()=>document.fonts.ready.then(()=>true))
  }
  async function inspect(size){
   const slots=p.locator('.enemyrow.many'+size+' .foe')
   assert.equal(await slots.count(),size)
   assert.equal(await slots.locator('.barblock').count(),size)
   assert.equal(await slots.locator('.preview-note').count(),size)
   const errors=await slots.evaluateAll(foes=>{
    const fail=[]
    const first=foes[0].querySelector('.lifebar').getBoundingClientRect()
    for(const node of foes){
     const scope=node.getBoundingClientRect(),box=sel=>node.querySelector(sel).getBoundingClientRect()
     const hp=box('.lifebar'),block=box('.barblock'),intent=box('.intent'),name=box('.foename'),preview=box('.preview-note'),st=box('.statuses')
     if(Math.abs(hp.top-first.top)>1&&foes.length===3)fail.push('Строка брони '+node.id)
     if(block.right>hp.left||block.bottom>st.top+1||block.top<name.bottom-1||hp.bottom>st.top)fail.push('Блок '+node.id)
     if(preview.bottom>name.top+1||preview.top<intent.bottom||name.bottom>hp.top)fail.push('Прогноз '+node.id)
     for(const el of node.querySelectorAll('.foename,.intent,.intent-main,.intent-extra,.lifebar,.lifebar b,.barblock,.preview-note,.status')){
      const r=el.getBoundingClientRect()
      if(r.left<scope.left-1||r.right>scope.right+1||r.top<scope.top-1||r.bottom>scope.bottom+1||
         el.scrollWidth>el.clientWidth+1||(!el.matches('.lifebar')&&el.scrollHeight>el.clientHeight+1))
       fail.push([el.className,el.textContent,r.toJSON(),scope.toJSON(),el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])
     }
    }
    return fail
   })
   assert.deepEqual(errors,[])
  }
  try{
   for(const [chapter,type,size,hero,steps] of [[2,'fight',3,'keeper',1],[1,'elite',3,'pack',1],[3,'elite',3,'chrono',0],[2,'elite',2,'mech',0]]){
    const s=squad(chapter,type,size,{hero,ascension:15,empowered:type==='elite'})
    const b=s.battle
    // Отряд из реального узла. Старшие эффекты на всех трёх дорожках
    // проверяют одновременно прогноз добивания, попадания и поглощения.
    for(const [i,e] of b.enemies.entries()){
     e.step+=steps
     e.status.weak=1
     e.status.vuln=2
     e.block=[4,12,23][i]
     if(i===0)e.hp=1
     if(i===2)e.status.shield=1
    }
    b.hand[0]={id:'slice',gold:true,uid:b.hand[0].uid}
    await load(s)
    await tap('select:0')
    await p.waitForSelector('.preview-note.lethal')
    const name='squad-'+chapter+'-'+type+'-'+size+'-'+w
    await snap(name,p)
    await inspect(size)
    const extras=b.enemies.findIndex(e=>planFor(s,e).extras.length)
    if(chapter===1||type==='fight'){
     assert(extras>=0)
     await tap('intent:'+extras)
     assert.equal(await p.locator('.sheet h2').first().textContent(),ENEMIES[b.enemies[extras].id].name)
     assert((await p.locator('.sheet').textContent()).includes(b.squad))
     await tap('back')
    }
    if(chapter===1){
     await tap('cast')
     await p.waitForSelector('.enemyrow.many2')
     assert.equal(await p.locator('.enemyrow .foe').count(),2)
    }
   }
  }finally{await p.close()}
 }
}
