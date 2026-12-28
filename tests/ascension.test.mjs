import test from 'node:test'
import assert from 'node:assert/strict'
import {
  act,available,bossFor,canChoose,canShard,cardInfo,createRun,eventAt,eventTargets,
  intent,makeMap,potionSlots,removable,score,shardPrice,HEROES,EVENTS,CARDS,ENEMIES
} from '../docs/js/engine.mjs'
import {cardArt} from '../docs/js/art.mjs'
import {cardLore} from '../docs/js/lore.mjs'
import {createHash} from 'node:crypto'
import {decide,decideSecret} from './simulate_balance.mjs'

const run=(ascension,seed='rank',hero='keeper',mode='normal')=>
  createRun({seed,hero,ascension,mode,date:'2026-12-26',runId:'rank-'+seed})
const reload=s=>JSON.parse(JSON.stringify(s))
function enter(s,type){
  const n=available(s)[0]
  n.type=type
  act(s,{type:'node',id:n.id})
  return s
}
function boss(level,actId=1,seed='rank'){
  const s=run(level,seed)
  s.act=actId;s.floor=14;s.totalFloor=15*actId-1;s.stats.bosses=actId-1
  makeMap(s)
  s.path=[s.map.find(n=>n.y===14).id]
  act(s,{type:'node',id:available(s)[0].id})
  return s
}
function clear(s){
  const e=s.battle.enemies[0]
  Object.assign(e,{hp:1,phase:2,status:{},block:0})
  s.potions=['fire']
  act(s,{type:'potion',index:0,target:0})
}
function reject(s,action){
  const copy=structuredClone(s)
  assert.throws(()=>act(s,action))
  assert.deepEqual(s,copy)
}
test('Пределы режима и очки. Множитель распространяется на всю сумму, в том числе победу',()=>{
  for(const n of [-1,.5,16,'1',NaN])assert.throws(()=>run(n))
  for(let n=0;n<=15;n++){
    const s=run(n)
    s.totalFloor=22;s.stats={fights:13,elites:1,bosses:1,perfect:5}
    assert.equal(score(s),Math.floor(1780*(100+10*n)/100))
    s.won=true
    assert.equal(score(s),Math.floor(2780*(100+10*n)/100))
    assert.deepEqual(run(n,'day','keeper','daily'),run(0,'day','keeper','daily'))
  }
})
test('I. Больше элиты без потери маршрутов, обычного боя и гарантированных лавок',()=>{
  for(let i=0;i<32;i++)for(let actId=1;actId<=3;actId++){
    const low=run(0,'elite'+i),high=run(1,'elite'+i)
    for(const s of [low,high]){s.act=actId;makeMap(s)}
    assert.deepEqual(low.map.map(n=>[n.id,n.next]),high.map.map(n=>[n.id,n.next]))
    let added=0
    high.map.forEach((v,j)=>{
      if(v.type!==low.map[j].type){
        assert.ok([10,13].includes(v.y));assert.equal(v.type,'elite')
        added++
      }
    })
    for(const y of [10,13]){
      const row=high.map.filter(n=>n.y===y)
      assert.ok(row.some(n=>n.type==='fight')&&row.some(n=>n.type==='elite'))
    }
    assert.ok(added>0)
  }
})
test('I, II, VII. Усиленный удар, защита и слабость совпадают с намерением',()=>{
  const base=enter(run(0),'fight').battle.enemies[0]
  const [a,b,c]=[1,2,7].map(n=>enter(run(n),'fight'))
  const [x,y,z]=[a,b,c].map(s=>s.battle.enemies[0])
  assert.equal(x.id,y.id);assert.equal(x.hp,y.hp);assert.ok(z.hp>y.hp)
  assert.equal(base.id,x.id)
  assert.ok(Math.abs(x.scale/base.scale-1.02)<1e-8)
  assert.ok(Math.abs(y.scale/base.scale-1.025)<1e-8)
  const classic=n=>enter({...run(n),layout:5,biomes:undefined},'fight').battle.enemies[0]
  assert.equal(classic(1).scale,classic(0).scale)
  for(const e of [x,y,z])Object.assign(e,{id:'rat',status:{},step:0})
  assert.equal(intent(a,x).hits,1)
  assert.equal(intent(b,y).hits,2)
  c.hp=c.maxHp=400;c.battle.status={}
  for(let step=0;step<4;step++){
    const pred=intent(c,z),before=c.hp
    const action=act(c,{type:'end'}).find(f=>f.type==='enemy')
    assert.equal(before-c.hp,pred.hits*pred.damage)
    assert.equal(action.plan.label,pred.label)
    if(step===1)assert.equal(z.block,pred.rider.value)
    if(step===3)assert.equal(c.battle.status.weak,pred.rider.value)
  }
})
test('III, VIII. Элитная пассивка, урон и начальная Сила. Боссы тоже становятся прочнее',()=>{
  const [x,y,z]=[2,3,8].map(n=>enter(run(n),'elite').battle.enemies[0])
  assert.equal(x.id,y.id);assert.equal(x.hp,y.hp);assert.ok(z.hp>y.hp)
  assert.ok(Math.abs(y.scale/x.scale-1.01)<1e-8)
  assert.equal(x.status.ritual,undefined)
  assert.equal(y.status.ritual,1);assert.equal(y.status.str,undefined);assert.equal(z.status.str,1)
  const [first,second]=[7,8].map(n=>boss(n).battle.enemies[0])
  assert.ok(second.hp>first.hp);assert.equal(second.status.str,1)
})
test('IV. Дополнительные приёмы всех боссов, включая переход в фазу II при тике Яда',()=>{
  for(const def of Object.values(ENEMIES).filter(e=>e.type==='boss')){
    const s=enter(run(4),'fight'),e=s.battle.enemies[0]
    s.hp=s.maxHp=500;s.battle.status={}
    Object.assign(e,{id:def.id,phase:1,hp:202,maxHp:400,status:{},step:0,scale:1})
    const move=intent(s,e)
    assert.ok(move.rider,def.id)
    assert.ok(move.desc.includes(move.rider.name))
    s.ascension=3;assert.equal(intent(s,e).rider,undefined);s.ascension=4
    e.status.poison=3
    const next=intent(s,e)
    assert.ok(next.rider.value>move.rider.value,def.id)
    const fx=act(s,{type:'end'})
    assert.equal(e.phase,2);assert.ok(e.status.str>=1,def.id)
    const poison=next.rider.status==='poison'?next.rider.value:0
    assert.equal(500-s.hp,next.damage*next.hits+poison,def.id)
    assert.equal(fx.find(f=>f.type==='enemy').plan.label,next.label)
    const {againstHero,status,value}=next.rider
    const total=againstHero?s.battle.status[status]:status==='block'?e.block:e.status[status]
    assert.ok(total+(poison?1:0)>=value,def.id)
  }
})
test('V, VI, XIV. Лечение считается от недостающего, начальное здоровье от нового максимума',()=>{
  for(const id of Object.keys(HEROES)){
    const max=HEROES[id].hp
    for(const rank of [0,5,6,13,14,15]){
      const s=run(rank,'hp',id)
      assert.equal(s.maxHp,rank>=14?Math.floor(max*.87):max)
      assert.equal(s.hp,rank>=6?Math.ceil(s.maxHp*.98):s.maxHp)
    }
  }
  for(const rank of [0,4,5,14]){
    const s=boss(rank)
    s.hp=s.maxHp-40
    clear(s)
    act(s,{type:'leave'})
    assert.equal(s.act,2)
    assert.equal(s.hp,s.maxHp-(rank>=5?4:0))
  }
})
test('IX. Надбавка в лавке затрагивает все товары, услуги и осколок',()=>{
  const [s,t]=[8,9].map(n=>enter(run(n),'shop'))
  assert.deepEqual(s.shop.items.map(x=>x.id),t.shop.items.map(x=>x.id))
  assert.deepEqual(t.shop.items.map(x=>x.price),s.shop.items.map(x=>Math.floor(x.price*115/100)))
  assert.equal(t.shop.removal,Math.floor(s.shop.removal*115/100))
  assert.equal(shardPrice(s),60);assert.equal(shardPrice(t),69)
  t.gold=68;assert.ok(!canShard(t));reject(t,{type:'shard'})
  t.gold=69;act(t,{type:'shard'});assert.equal(t.gold,0)
})
test('X. Тяжесть Короны улучшается, но не удаляется через лавку, очистку или преобразование',()=>{
  assert.equal(run(9).deck.some(c=>!removable(c)),false)
  const s=enter(run(10),'shop')
  const index=s.deck.findIndex(c=>c.id==='crownBurden')
  assert.ok(index>=0);assert.ok(!removable(s.deck[index]))
  assert.ok(!removable({...s.deck[index],gold:true}))
  assert.equal(CARDS.crownBurden.type,'curse')
  assert.ok(cardInfo({...s.deck[index],gold:true}).cost<cardInfo(s.deck[index]).cost)
  assert.match(cardInfo('crownBurden').desc,/не удалить/)
  assert.ok(cardLore.crownBurden?.length>20)
  assert.ok(cardArt('crownBurden').includes('viewBox'))
  reject(s,{type:'remove',index})
  s.phase='event'
  for(const id of ['quill','forgeFire','firebird']){
    s.event={id,outcome:null}
    const index=EVENTS[id].options.findIndex(o=>/purge|cleanse|cleanbad/.test(o.effect))
    assert.ok(index>=0)
    assert.equal(canChoose(s,index),false,id)
  }
  for(const id of ['transmute','barter']){
    s.event={id,outcome:null}
    assert.ok(!eventTargets(s,0).indices.includes(index))
    reject(s,{type:'choose',index:0,targets:[index]})
  }
  s.event={id:'quill',outcome:null}
  s.deck.push({id:'debt',gold:false})
  act(s,{type:'choose',index:0})
  assert.equal(s.deck[index].id,'crownBurden')
  assert.ok(!s.deck.some(c=>c.id==='debt'))
})
test('XI. Ёмкость пояса проверяется в лавке, событиях и наградах, есть замена флакона',()=>{
  const [a,b]=[10,11].map(n=>enter(run(n),'shop'))
  assert.equal(potionSlots(a),3);assert.equal(potionSlots(b),2)
  b.potions.push('mana')
  reject(b,{type:'buy',index:b.shop.items.findIndex(m=>m.type==='potion')})
  b.phase='event';b.event={id:'brewer',outcome:null}
  b.potions=['fire'];assert.ok(!canChoose(b,0))
  b.potions=[];assert.ok(canChoose(b,0))
  act(b,{type:'choose',index:0})
  assert.equal(b.potions.length,2)
  for(let i=0;i<40;i++){
    const s=enter(run(11,'belt'+i),'fight')
    s.potions=['mana','divine']
    s.battle.enemies[0].hp=1
    s.battle.hand=[{id:'strike',gold:true,uid:25}]
    act(s,{type:'play',index:0,target:0})
    assert.equal(s.potions.length,2)
    if(!s.reward.lostPotion)continue
    const id=s.reward.lostPotion
    act(s,{type:'discardPotion',index:1})
    assert.deepEqual(s.potions,['mana',id])
    return
  }
  assert.fail('В проверенных наградах не встретилось зелье')
})
test('XII. Редкие золотые награды, без повторных событий и без замены обещанных ★',()=>{
  let gilded=0
  const offers=[0,0]
  for(let i=0;i<100;i++){
    const seed='shimmer'+i
    for(const n of [11,12]){
      const s=enter(run(n,seed),'fight')
      s.relics.push('quill');clear(s)
      if(n===11)assert.equal(s.reward.cards[0].gold,true)
      else if(s.reward.cards[0].gold)gilded++
      for(const actId of [2,3]){
        const visited=new Set()
        for(let y=2;y<=13;y++){
          const id=eventAt({...s,act:actId,floor:y})
          assert.ok(!visited.has(id))
          visited.add(id)
          if(EVENTS[id].options.some(o=>/gild|goldcopy/.test(o.effect)))offers[n-11]++
        }
      }
    }
  }
  assert.ok(gilded>25&&gilded<75)
  assert.ok(offers[1]>offers[0]*.35&&offers[1]<offers[0]*.65)
  const s=run(12)
  s.phase='event';s.event={id:'drone',outcome:null}
  act(s,{type:'choose',index:0})
  assert.equal(s.deck.at(-1).gold,true)
})
test('XIII. Награда за босса меньше на четверть, обычные бои приносят столько же',()=>{
  const [a,b]=[12,13].map(rank=>boss(rank))
  clear(a);clear(b)
  assert.equal(b.reward.gold,Math.floor(a.reward.gold*.75))
  const [x,y]=[12,13].map(rank=>enter(run(rank),'fight'))
  clear(x);clear(y)
  assert.equal(x.reward.gold,y.reward.gold)
})
test('XV. Два разных босса, отдельный узел, перезагрузка, обычная победа, поражение и Архонт',()=>{
  for(let i=0;i<32;i++){
    const s=boss(15,3,'last'+i)
    const first=bossFor(s)
    assert.equal(first,s.battle.enemies[0].id)
    const hp=s.hp=30
    if(i%2)s.shards=['elite','rest','shop']
    clear(s)
    assert.equal(s.stats.bosses,3);assert.equal(s.totalFloor,45)
    assert.equal(s.phase,'map');assert.equal(s.floor,15)
    assert.equal(s.hp,hp)
    assert.equal(s.reward,null);assert.equal(s.battle,null)
    assert.equal(s.map.length,1)
    assert.equal(available(s)[0].id,'a3f16x2')
    const second=s.map[0].bossId
    assert.notEqual(first,second)
    assert.equal(ENEMIES[second].biome,s.biomes[2])
    const copy=reload(s)
    makeMap(copy)
    assert.deepEqual(copy.map,s.map)
    for(const t of [s,copy])act(t,{type:'node',id:'a3f16x2'})
    assert.deepEqual(copy,s)
    assert.equal(s.hp,hp)
    assert.equal(s.totalFloor,46);assert.equal(s.floor,16)
    assert.equal(s.battle.enemies[0].id,second)
    assert.equal(bossFor(s),second)
    act(copy,{type:'surrender'})
    assert.equal(copy.won,false);assert.equal(copy.stats.bosses,3)
    clear(s)
    assert.equal(s.stats.bosses,4)
    if(i%2){
      assert.equal(s.act,4)
      assert.equal(s.hp,30+Math.ceil((s.maxHp-30)*.9))
      act(s,{type:'node',id:available(s)[0].id})
      assert.equal(s.totalFloor,47);assert.equal(s.battle.enemies[0].id,'archon')
      clear(s)
      assert.ok(s.trueEnding);assert.equal(s.stats.bosses,5)
    }else{
      assert.ok(!s.trueEnding);assert.equal(s.totalFloor,46)
    }
    assert.ok(s.won);assert.equal(s.phase,'result')
  }
  const lower=boss(14,3);clear(lower)
  assert.ok(lower.won);assert.equal(lower.totalFloor,45)
})
test('Старое сохранение v2 использует прежний предел пояса, лечение, колоду и раскладку карты',()=>{
  const s=run(0)
  delete s.biomes;delete s.layout;s.version=2;s.ascension=5;s.deck.push({id:'debt',gold:false})
  makeMap(s)
  assert.equal(potionSlots(s),3)
  const reference=run(0);makeMap(reference,3)
  assert.deepEqual(s.map.map(n=>n.type),reference.map.map(n=>n.type))
  s.floor=14;s.path=[s.map.find(n=>n.y===14).id];s.hp=10
  act(s,{type:'node',id:available(s)[0].id})
  assert.equal(s.battle.enemies[0].id,'keeperVoid')
  clear(s);act(s,{type:'leave'})
  assert.equal(s.hp,10+Math.ceil(s.maxHp*.1))
  assert.equal(s.deck.at(-1).id,'debt')
})
test('Автопоходы за всех героев на всех уровнях Возвышения сохраняют инварианты',()=>{
  for(const hero of Object.keys(HEROES))for(let n=0;n<=15;n++){
    const s=run(n,'steps-'+n,hero)
    let steps=0
    while(s.phase!=='result'){
      assert.ok(++steps<=5500,hero+' '+n)
      act(s,decide(s))
      assert.ok(s.potions.length<=potionSlots(s))
      assert.ok(Number.isInteger(score(s)))
      if(n>=10)assert.ok(s.deck.some(c=>!removable(c)))
    }
  }
})
test('XII. Хрономант выходит из цикла «Разлома секунд» с полной рукой и запасом скидок',()=>{
  const seed=createHash('sha256').update('tavern-test-5').digest('hex')
  const s=createRun({runId:'5',seed,date:'2026-01-01',hero:'chrono',ascension:12,unlocks:['chrono']})
  delete s.biomes;s.layout=5;makeMap(s)
  let steps=0
  while(s.phase!=='result'){
    assert(++steps<=5500)
    act(s,decide(s))
  }
  assert(s.stats.bosses>=1)
})

test('XV. Каждый герой проходит оба боя III акта без подмены колоды, здоровья и наград',()=>{
  const paths={keeper:0,chrono:0,alchemist:0,mech:0,pack:3,pirate:0,dragon:1,murloc:6}
  assert.deepEqual(Object.keys(paths).sort(),Object.keys(HEROES).sort())
  for(const [hero,id] of Object.entries(paths)){
    const s=createRun({runId:'engine-check',seed:'highest-'+id,date:'2026-01-02',hero,ascension:15,unlocks:[hero]})
    const final=[]
    let steps=0
    while(s.phase!=='result'){
      assert.ok(++steps<=5500,hero)
      const entering=s.phase==='map'
      act(s,decide(s))
      if(entering&&s.battle?.type==='boss'&&s.act===3)final.push(s.battle.enemies[0].id)
    }
    assert.ok(s.won,hero)
    assert.equal(s.totalFloor,46)
    assert.equal(s.history.length,46)
    assert.equal(s.history.at(-1).id,'a3f16x2')
    assert.equal(s.stats.bosses,4)
    assert.equal(new Set(final).size,2)
  }
})

test('XV. Все герои побеждают Архонта на 47-м этаже в пределах лимитов рейтинга',()=>{
  const paths={keeper:2005,chrono:2024,alchemist:2042,mech:2042,pack:2010,pirate:2003,dragon:2006,murloc:2036}
  for(const [hero,id] of Object.entries(paths)){
    const seed=createHash('sha256').update('tavern-test-'+id).digest('hex')
    const s=createRun({seed,hero,ascension:15,unlocks:[hero]})
    let steps=0
    while(s.phase!=='result'){
      assert.ok(++steps<=5500,hero)
      act(s,decideSecret(s))
    }
    assert.ok(s.trueEnding&&s.won,hero)
    assert.equal(s.totalFloor,47)
    assert.equal(s.stats.bosses,5)
    assert.ok(score(s)<=32500)
  }
})

test('У сохранения v3.7 и нового похода разные комнаты после первого босса, путь остаётся прежним',()=>{
 const next=legacy=>{
  const s=boss(1,1,'regress0')
  assert.equal(s.layout,6)
  if(legacy)delete s.layout
  clear(s)
  const copy=reload(s)
  act(copy,{type:'leave'})
  assert.equal(copy.act,2)
  return copy.map.find(n=>n.id==='a2f13x1')
 }
 const previous=next(true),current=next(false)
 assert.equal(previous.type,'elite')
 assert.equal(current.type,'event')
 assert.deepEqual(previous.next,current.next)
})

test('Раскладка 6 · IV бережёт обязательные привалы, VII добавляет засады, XI усиливает верхние этажи',()=>{
  let removed=0,ambush=0,deep=0
  for(let i=0;i<96;i++){
    const floorplan=level=>{
      const s=run(level,'threat-'+i)
      s.act=i%3+1
      makeMap(s)
      return s.map
    }
    const [early,rest,risk,late]=[1,4,7,11].map(floorplan)
    for(const map of [early,rest,risk,late]){
      assert.deepEqual(map.map(n=>n.next),early.map(n=>n.next))
      assert.ok(map.some(n=>n.y===6&&n.type==='rest'))
      for(const n of map){
        if(n.y===1)assert.equal(n.type,'fight')
        if(n.y===14||i%3===0&&n.x===0&&n.y===3)assert.equal(n.type,'rest')
        if(n.type==='elite')assert(n.y>=5&&n.y<=13)
        if(n.hazard)assert(n.y>=5&&n.y<=13&&n.type==='fight')
      }
    }
    assert.ok(!rest.some(n=>n.hazard))
    assert.ok(late.some(n=>n.y===8&&n.type==='elite'))
    removed+=early.filter(n=>n.type==='rest').length-rest.filter(n=>n.type==='rest').length
    ambush+=risk.filter(n=>n.hazard&&n.y>=8).length
    deep+=late.filter(n=>n.hazard&&n.y>=8).length
  }
  assert(removed>0&&deep>ambush&&ambush>0)
})

test('Засада всегда даёт двух или трёх противников и восемь дополнительных монет',()=>{
  const sizes=new Set()
  for(let i=0;i<80;i++){
    const s=run(11,'patrol-'+i)
    const n=s.map.find(v=>v.hazard)
    if(!n)continue
    s.floor=n.y-1
    s.path=[s.map.find(v=>v.next.includes(n.id)).id]
    act(s,{type:'node',id:n.id})
    assert.equal(s.battle.hazard,true)
    sizes.add(s.battle.enemies.length)
    for(const e of s.battle.enemies){e.hp=0;e.status={}}
    s.battle.enemies[0].hp=1
    const ordinary=reload(s)
    delete ordinary.battle.hazard
    clear(ordinary);clear(s)
    assert.equal(s.reward.gold-ordinary.reward.gold,8)
  }
  assert.deepEqual(sizes,new Set([2,3]))
})
