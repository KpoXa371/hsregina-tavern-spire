import test from 'node:test'
import assert from 'node:assert/strict'
import {CARDS,act,available,createRun,draft,draftWeights,makeMap,pool} from '../docs/js/engine.mjs'
import {heroBuilds,cardBranches} from '../docs/js/synergy.mjs'

const heroes=Object.keys(heroBuilds)
const run=(hero,seed,overrides={})=>createRun({
  hero,seed,runId:'rarity',date:'2026-12-27',unlocks:[],...overrides
})
const saved=s=>JSON.parse(JSON.stringify(s))
const tiers=['common','rare','epic','legendary']
const rarity=id=>CARDS[id].rarity
const distinct=(ids,n)=>{
  assert.equal(ids.length,n)
  assert.equal(new Set(ids).size,n,ids.join(', '))
}

function chooseBranch(s,key){
  const cards=Object.values(CARDS).filter(c=>c.hero===s.hero&&c.build===key&&!c.token&&!c.unlock&&c.rarity!=='legendary').slice(0,2)
  assert.equal(cards.length,2,key)
  for(const c of cards)s.deck.push({id:c.id,gold:false})
}

// Используем назначенный картой узел и настоящий обработчик победы.
// Оставляем врагу 1 ХП во второй фазе, чтобы проверить только последний удар.
function enter(s,chapter,type){
  s.act=chapter
  makeMap(s)
  const node=s.map.find(v=>v.type===type&&(type==='boss'||v.y>4))
  assert.ok(node,chapter+' '+type)
  s.path=[s.map.find(n=>n.next.includes(node.id)).id]
  s.floor=node.y-1
  s.totalFloor=15*(chapter-1)+s.floor
  s.stats.bosses=chapter-1
  act(s,{type:'node',id:node.id})
}
function finishFight(s){
  if(s.battle.type==='elite'){
    const b=s.battle
    assert.ok([1,2,3].includes(b.enemies.length))
    for(const e of b.enemies)Object.assign(e,{hp:1,status:{},block:0})
    b.hand=[{id:'slice',uid:b.nextUid++}]
    act(s,{type:'play',index:0})
    assert.ok(b.enemies.every(e=>e.hp===0))
    return
  }
  assert.equal(s.battle.enemies.length,1)
  Object.assign(s.battle.enemies[0],{hp:1,phase:2,status:{},block:0})
  s.potions=['fire']
  act(s,{type:'potion',index:0,target:0})
}
function checkShop(ids){
  distinct(ids,5)
  for(const id of ids.slice(0,2))assert.ok(['common','rare'].includes(rarity(id)),id)
  for(const id of ids.slice(2,4))assert.ok(['rare','epic'].includes(rarity(id)),id)
  assert.ok(['epic','legendary'].includes(rarity(ids[4])),ids[4])
}

test('В первом походе открыты легендарки всех 40 веток, победа открывает ещё одну для своего героя',()=>{
  for(const hero of heroes){
    const s=run(hero,'first'),initial=pool(s,'legendary')
    const signature=initial.filter(c=>c.hero===hero)
    const common=initial.filter(c=>c.hero==='all')
    assert.ok(signature.length>=5,hero)
    assert.ok(common.length===5&&common.some(c=>c.id==='allin'))
    assert.equal(initial.length,hero==='pirate'?12:['keeper','mech','murloc'].includes(hero)?14:13,hero)
    assert.ok(initial.every(c=>c.rarity==='legendary'&&!c.token&&!c.unlock&&[hero,'all'].includes(c.hero)))
    for(const key of heroBuilds[hero])assert.ok(signature.some(c=>cardBranches(c.id,hero).includes(key)),key)
    const unlocked=pool({...s,unlocks:[hero]},'legendary')
    const extra=unlocked.filter(c=>!initial.some(v=>v.id===c.id))
    assert.equal(unlocked.length,initial.length+1)
    assert.equal(extra.length,1)
    assert.equal(extra[0].hero,hero)
    assert.equal(extra[0].unlock,hero)
    assert.deepEqual(pool({...s,unlocks:heroes.filter(h=>h!==hero)},'legendary'),initial)
    assert.deepEqual(pool(run(hero,'first',{mode:'daily'}),'legendary'),unlocked)
  }
})

test('За боссов I и II восемь героев без разблокировок выбирают из трёх легендарок или четырёх с кубиком',()=>{
  for(const hero of heroes)for(const chapter of [1,2])for(const die of [false,true]){
    const s=run(hero,'boss-prize')
    if(die)s.relics.push('die')
    enter(s,chapter,'boss')
    const copy=saved(s)
    finishFight(s)
    finishFight(copy)
    assert.equal(s.phase,'reward')
    assert.equal(s.relics.includes('die'),die,'Тестовый сид должен исключать выпадение кубика в этом же бою')
    assert.deepEqual(s.reward,copy.reward)
    const ids=s.reward.cards.map(c=>c.id)
    distinct(ids,die?4:3)
    const allowed=new Set(pool(s,'legendary').map(c=>c.id))
    for(const id of ids)assert.ok(rarity(id)==='legendary'&&allowed.has(id),hero+' '+id)
    const old=s.deck.length
    act(s,{type:'take',index:ids.length-1})
    assert.equal(s.deck.length,old+1)
    assert.equal(s.deck.at(-1).id,ids.at(-1))
    assert.equal(s.act,chapter+1)
  }
})

test('Для всех 40 веток босс допускает как профильную легендарку, так и награду без неё',()=>{
  for(const hero of heroes)for(const branch of heroBuilds[hero])for(const n of [3,4]){
    const s=run(hero,'signature')
    chooseBranch(s,branch)
    assert(draftWeights(s).active.includes(branch))
    const combinations=new Set()
    let seed=71,hits=0
    const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<256;i++){
      const ids=draft(s,r,n,'boss')
      distinct(ids,n)
      assert.ok(ids.every(id=>rarity(id)==='legendary'&&!CARDS[id].unlock))
      if(ids.some(id=>cardBranches(id,hero).includes(branch)))hits++
      combinations.add([...ids].sort().join(','))
    }
    assert(hits>0&&hits<256,branch+' '+hits)
    assert.ok(combinations.size>10,branch)
  }
})

test('Профильная реликвия увеличивает шанс легендарки. Её копия в колоде снижает шанс повтора',()=>{
  const s=run('keeper','first-legend')
  s.deck.push({id:'tapUp',gold:false})
  const count=()=>{
    let seed=71,hits=0
    const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<1000;i++)if(draft(s,r,3,'boss').includes('sixStars'))hits++
    return hits
  }
  const base=count()
  s.relics.push('towerKey')
  const profile=draftWeights(s)
  assert.deepEqual(profile.active,['tavern'])
  const raised=count()
  assert(raised>base+50&&raised<900)
  s.deck.push({id:'sixStars',gold:true})
  const repeat=count()
  assert(repeat>0&&repeat<base-50)
})

// Сетка из 600 равных интервалов включает по несколько бросков даже при
// вероятности 0,5%. В каждом слоте пробегаем всю сетку без случайного шума.
function sample(source,chapter,n){
  const runs=heroes.map(hero=>({...run(hero,'odds'),act:chapter}))
  const counts=Array.from({length:n},()=>[0,0,0,0])
  for(let i=0;i<600;i++){
    let k=0
    const r=()=>((i*137+113*k++)%600+.5)/600
    const ids=draft(runs[i%heroes.length],r,n,source)
    assert.equal(k,2*n,source)
    distinct(ids,n)
    for(const [j,id] of ids.entries())counts[j][tiers.indexOf(rarity(id))]++
    if(source==='shop')checkShop(ids)
  }
  return counts.map(slot=>slot.map(v=>v/6))
}

test('Обычная победа. От I к III акту каждый слот даёт меньше обычных карт и больше редких, эпических и легендарных',()=>{
  const odds=[[60,31.5,8,.5],[50,36,13,1],[42,39.5,17,1.5]]
  for(const chapter of [1,2,3])for(const slot of sample('fight',chapter,4)){
    assert.deepEqual(slot,odds[chapter-1])
  }
})

test('Гарантия элиты входит в 32% эпических и 3% легендарных в каждом слоте',()=>{
  let seed=163
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const chapter of [1,2,3]){
    for(const n of [3,4]){
      const runs=heroes.map(hero=>({...run(hero,'odds'),act:chapter}))
      const counts=Array.from({length:n},()=>[0,0,0,0])
      const tries=18000
      for(let i=0;i<tries;i++){
        const ids=draft(runs[i%heroes.length],r,n,'elite')
        const ranks=ids.map(rarity)
        assert(ranks.some(x=>x==='epic'||x==='legendary'))
        assert.equal(new Set(ids).size,n)
        ranks.forEach((value,j)=>counts[j][tiers.indexOf(value)]++)
      }
      for(const row of counts){
        for(const [k,target] of [.10,.55,.32,.03].entries()){
          const actual=row[k]/tries
          assert(Math.abs(actual-target)<(target===.03?.005:.013),tiers[k]+' '+actual)
        }
        assert(row[2]>row[3]*8)
      }
    }
    for(const hero of heroes){
      const s=run(hero,'elite-prize')
      enter(s,chapter,'elite')
      finishFight(s)
      assert.equal(s.phase,'reward')
      const ids=s.reward.cards.map(c=>c.id)
      distinct(ids,s.relics.includes('die')?4:3)
      assert.ok(ids.some(id=>['epic','legendary'].includes(rarity(id))))
    }
  }
})

test('Лавка. Витрина 2 + 2 + 1, только последний слот может дать легендарную карту с шансом 12%',()=>{
  const premium=[]
  for(const chapter of [1,2,3]){
    const slots=sample('shop',chapter,5)
    for(const [i,slot] of slots.entries()){
      assert.equal(slot.filter(v=>v>0).length,2,'Редкости в слоте '+i)
    }
    const [,,epic,legendary]=slots[4]
    assert.deepEqual([epic,legendary],[88,12])
    premium.push(legendary)
  }
  assert.deepEqual(premium,[12,12,12])
})

test('При тех же решениях награды и Лавка повторяются. Специализация не меняет цены, зелья, реликвии и золото',()=>{
  for(const mode of ['normal','daily'])for(const chapter of [1,2,3])for(const hero of heroes){
    const base=run(hero,'market-'+chapter,{mode}),lean=saved(base)
    chooseBranch(lean,heroBuilds[hero][0])
    for(const type of ['shop','elite']){
      const a=saved(base),b=saved(lean),c=saved(lean)
      for(const state of [a,b,c])enter(state,chapter,type)
      if(type==='shop'){
        assert.deepEqual(c.shop,b.shop)
        for(const state of [a,b])checkShop(state.shop.items.filter(g=>g.type==='card').map(g=>g.id))
        const prices=s=>s.shop.items.slice(0,5).map(g=>[rarity(g.id),g.price])
        assert.deepEqual(prices(a),prices(b))
        assert.deepEqual(a.shop.items.slice(5),b.shop.items.slice(5))
        assert.equal(a.shop.removal,b.shop.removal)
      }else{
        for(const state of [a,b,c])finishFight(state)
        assert.deepEqual(b.reward,c.reward)
        assert.deepEqual({...a.reward,cards:a.reward.cards.map(c=>rarity(c.id))},
                         {...b.reward,cards:b.reward.cards.map(c=>rarity(c.id))})
      }
      assert.equal(a.gold,b.gold)
    }
  }
})

test('После III акта нет промежуточного выбора карт, включая двойного босса XV и путь к Архонту',()=>{
  for(const ascension of [0,15])for(const secret of [false,true]){
    const s=run('keeper','archon-reward',{ascension})
    s.relics.push('die')
    if(secret)s.shards=['elite','rest','shop']
    enter(s,3,'boss')
    finishFight(s)
    if(ascension===15){
      assert.equal(s.reward,null)
      assert.equal(available(s)[0].y,16)
      act(s,{type:'node',id:available(s)[0].id})
      finishFight(s)
    }
    assert.equal(s.reward,null)
    if(secret){
      assert.equal(s.act,4)
      act(s,{type:'node',id:available(s)[0].id})
      assert.equal(s.battle.enemies[0].id,'archon')
      finishFight(s)
      assert.equal(s.reward,null)
    }
    assert.equal(s.totalFloor,45+Number(ascension===15)+Number(secret))
    assert.ok(s.won&&s.phase==='result')
    assert.equal(s.trueEnding,secret)
  }
})
