import {HEROES,CARDS,STATUS,RELICS,POTIONS,ENEMIES,EVENTS} from './content.mjs'
export {HEROES,CARDS,STATUS,RELICS,POTIONS,ENEMIES,EVENTS}
const MAX_HAND=10, MAX_PLAYS=60
const fresh=(id,gold=false)=>({id,gold})
const own=(s,id)=>s.relics.includes(id)
const pick=(pool,r)=>pool[Math.floor(r()*pool.length)]
const keys=Object.keys, values=Object.values
const pp=(s)=>s.battle.status
const count=(st,key)=>st[key]||0
function need(cond,msg='Сейчас это действие недоступно'){if(!cond) throw new Error(msg)}
// Изолированные потоки случайных чисел не зависят от действий в других комнатах.
function stream(seed){
  let h=2166136261
  for(const c of seed) h=Math.imul(h^c.charCodeAt(0),16777619)
  return ()=>{
    h=(h+0x6d2b79f5)|0
    let x=Math.imul(h^(h>>>15),1|h)
    x^=x+Math.imul(x^(x>>>7),61|x)
    return ((x^(x>>>14))>>>0)/4294967296
  }
}
function rng(s,tag){return stream(s.seed+'/'+s.path.at(-1)+'/'+tag)}
function shuffle(cards,r){
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(r()*(i+1))
    ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  return cards
}
const bad=id=>['curse','status'].includes(CARDS[id].type)
const startCard=c=>['strike','guard'].includes(c.id)&&!c.gold
const asc=(s,l)=>s.ascension>=l
const lootRelics=keys(RELICS).filter(id=>!RELICS[id].starter)
const cardPools={}
for(const c of values(CARDS))if(!c.token)(cardPools[c.rarity]??=[]).push(c)
const foes=values(ENEMIES)
function pool(s,rarity){
  return cardPools[rarity].filter(c=>(c.hero==='all'||c.hero===s.hero)&&(!c.unlock||s.mode==='daily'||s.unlocks.includes(c.unlock)))
}
function rarity(r,boost){
  const n=r()-(boost?0.17:0)
  return n<.025?'legendary':n<.13?'epic':n<.43?'rare':'common'
}
function draft(s,r,n,boost=false){
  const list=[]
  for(let i=0;i<n;i++){
    let tier=rarity(r,boost)
    const unused=c=>!list.includes(c.id)
    let group=pool(s,tier).filter(unused)
    if(!group.length)group=pool(s,'rare').filter(unused)
    list.push(pick(group,r).id)
  }
  return list
}
function dailyRelics(s){
  // Один трофей на каждый возможный элитный этаж. Лавки и события не расходуют этот запас.
  const bag=shuffle(lootRelics.slice(),stream(s.seed+'/artifacts'))
  const trophies={}
  for(let act=1;act<=3;act++){
    const stage={seed:s.seed,act}
    makeMap(stage)
    for(const node of stage.map){
      if(node.type==='elite'||node.type==='boss')trophies[(act-1)*15+node.y]??=bag.pop()
    }
  }
  return {bag,trophies}
}
function newRelic(s,r,skip=[],source='event'){
  const daily=s.mode==='daily'&&dailyRelics(s)
  if(daily&&source==='battle')return daily.trophies[s.totalFloor]
  const pool=daily?daily.bag:lootRelics
  return pick(pool.filter(id=>(daily&&source==='shop'||!own(s,id))&&!skip.includes(id)),r)||null
}
export function makeMap(s){
  if(s.act===4){s.map=[{id:'a4f1x2',x:2,y:1,type:'boss',next:[]}];return}
  const r=stream(s.seed+'/map/'+s.act)
  const map=[]
  let prev=[]
  const first=s.act===1
  for(let y=1;y<=15;y++){
    let columns=y===15?[2]:r()>.63?[0,1,3,4]:[0,2,4]
    if(y===14)columns=[1,3]
    const row=columns.map(x=>{
      let type=pick(['fight','fight','fight','fight','fight','event','event','shop','rest','elite'],r)
      if(y===1||y<=4&&type==='elite')type='fight'
      if(first&&x===0&&y<5)type=['','fight','shop','rest','event'][y]
      if(y===14)type='rest'
      if(y===15)type='boss'
      return {id:'a'+s.act+'f'+y+'x'+x,x,y,type,next:[]}
    })
    if([5,9,12].includes(y))pick(row,r).type='elite'
    if(y===7)pick(row,r).type='shop'
    if(y===6)pick(row,r).type='rest'
    if(y>4&&y<14&&row.every(n=>n.type!=='fight'))pick(row,r).type='fight'
    // Сначала гарантируем входы и выходы, затем добавляем развилки без пересечений.
    const closest=(xs,x)=>xs.reduce((a,b)=>Math.abs(a.x-x)<=Math.abs(b.x-x)?a:b)
    if(prev.length){
      for(const a of prev)a.next.push(closest(row,a.x).id)
      for(const b of row)if(!prev.some(n=>n.next.includes(b.id)))closest(prev,b.x).next.push(b.id)
      for(const a of shuffle(prev.slice(),r)){
        for(const b of row){
          if(a.next.includes(b.id)||Math.abs(a.x-b.x)>2||r()>.67)continue
          const crosses=prev.some(n=>n.next.some(id=>(n.x-a.x)*(row.find(t=>t.id===id).x-b.x)<0))
          if(!crosses)a.next.push(b.id)
        }
      }
    }
    prev=row
    map.push(...row)
  }
  s.map=map
}
export function available(s){
  if(s.phase!=='map')return []
  const current=s.map.find(n=>n.id===s.path.at(-1))
  return s.map.filter(n=>current?current.next.includes(n.id):n.y===1)
}
export function createRun({runId,seed,date,mode='normal',hero,ascension=0,unlocks=[]}){
  need(Object.hasOwn(HEROES,hero)&&typeof seed==='string'&&Number.isInteger(ascension)&&ascension>=0&&ascension<=5)
  const h=HEROES[hero]
  const s={runId,seed,date,mode,hero,ascension:mode==='daily'?0:ascension,unlocks,
    act:1,floor:0,totalFloor:0,phase:'map',won:false,trueEnding:false,shards:[],hp:h.hp,maxHp:h.hp,gold:100,
    deck:h.deck.map(id=>fresh(id)),relics:[h.relic],potions:['fire'],path:[],history:[],
    battle:null,shop:null,event:null,reward:null,removals:0,log:[],
    stats:{fights:0,elites:0,bosses:0,perfect:0,kills:0,cardsPlayed:0,goldEarned:0}}
  if(asc(s,4))s.deck.push(fresh('debt'))
  makeMap(s)
  return s
}
export function score(s){
  const t=s.stats
  return Math.floor((s.totalFloor*50+t.fights*20+t.elites*70+t.bosses*200+t.perfect*30+(s.won?1000:0))*(10+s.ascension)/10)
}

function hasTarget(k){return ['hit','weak','vuln','poison','bash','pair','gilded','combo','multiply','pike','sting'].includes(k)}
function ops(c){
  const list=CARDS[c.id].ops
  return list.map(([k,a,b])=>[k,c.gold?b:a])
}
function text(k,n){
  switch(k){
    case 'hit':return n+' урона'
    case 'pair':return 'Два удара по '+n
    case 'all':return 'Всем '+n+' урона'
    case 'block':return '+'+n+' блока'
    case 'draw':return 'Добор '+n
    case 'energy':return '+'+n+' энергии'
    case 'heal':return 'Лечение '+n
    case 'clean':return 'Снять эффектов: '+n
    case 'copy':return 'Копий случайной карты руки: '+n+' (на раз)'
    case 'polish':return 'Улучшить карт в руке до конца боя: '+n
    case 'bash':return n+' урона + текущий блок'
    case 'weakAll':return 'Всем Слабость '+n
    case 'gilded':return n+' урона + 3 за каждую ★ в колоде'
    case 'lightning':return 'Молния на '+n+' всем'
    case 'combo':return n+' урона + 3 за каждую предыдущую карту этого хода'
    case 'rewind':return 'Вернуть стартовую энергию и руку хода, сохранив урон и баффы'+(n?'. +1 энергия':'')
    case 'surge':return 'Всем '+n+' урона за каждую единицу энергии до розыгрыша'
    case 'extra':return 'Пропусков хода врагов: '+n
    case 'poisonAll':return 'Яд '+n+' всем'
    case 'gem':return 'Самоцветов в руку: '+n
    case 'multiply':return 'Яд на цели ×'+n
    case 'pike':return n+' урона + двойные Шипы'
    case 'sting':return n+' урона + Яд цели'
    case 'prime':return 'Золотых самоцветов: '+n
    default:return STATUS[k].name+' '+n
  }
}
function costOf(c,b){
  const def=CARDS[c.id]
  const cost=c.triplet?Math.min(3,def.better+1):c.gold?def.better:def.cost
  if(!b)return cost
  if(b.status.nextFree&&cost&&def.type!=='attack')return 0
  return cost>=2&&b.discount?cost-1:cost
}
export function cardInfo(c,s){
  if(typeof c==='string')c=fresh(c)
  const def=CARDS[c.id]
  const parts=ops(c).map(([k,n])=>text(k,n))
  if(c.id==='gem')parts.push('+6 блока у Алхимика')
  if(!c.gold&&c.id==='scam')parts.push('В руке в конце хода: −3 здоровья')
  if(!c.gold&&c.id==='debt')parts.push('В руке в конце хода: −2 здоровья')
  if(!c.gold&&c.id==='frostbite')parts.push('При доборе: Слабость 1')
  if(c.triplet)parts.unshift('Триплет ×2. Срабатывает дважды')
  if(def.exhaust||c.temp)parts.push('Сжигание')
  return {...def,gold:!!c.gold,triplet:!!c.triplet,cost:costOf(c,s?.battle),target:def.ops.some(([k])=>hasTarget(k)),desc:parts.join('. ')+'.'}
}
export function canPlay(s,index){
  const b=s.battle,c=b?.hand[index]
  return s.phase==='battle'&&!!c&&b.plays<MAX_PLAYS&&b.energy>=costOf(c,b)
}

let effects=[]
function fx(type,target='hero',value=0,id=''){effects.push({type,target,value,id})}
function log(s,msg){s.log.push(msg);if(s.log.length>16)s.log.shift()}
function trigger(s,id){
  if(!own(s,id))return false
  fx('relic','hero',1,id)
  return true
}
function heal(s,n){
  const amount=Math.max(0,Math.min(s.maxHp-s.hp,n))
  s.hp+=amount
  if(amount)fx('heal','hero',amount)
}
function earn(s,n){s.gold+=n;s.stats.goldEarned+=n;fx('gold','hero',n)}
function add(st,key,n){
  if(n<=0)return
  st[key]=Math.min(999,count(st,key)+n)
}
function dec(st,key,n=1){
  if(st[key]>n)st[key]-=n
  else delete st[key]
}
function debuff(st,key,n){
  if(st.evade)dec(st,'evade')
  else add(st,key,n)
}
function getRelic(s,id){
  if(!id||own(s,id))return
  s.relics.push(id)
  if(id==='ruby'){trigger(s,id);s.maxHp+=10;heal(s,10)}
  if(id==='anvil'){trigger(s,id);upgrade(s,2,rng(s,'anvil'))}
}
function upgrade(s,n,r){
  const cards=shuffle(s.deck.filter(c=>!c.gold),r).slice(0,n)
  cards.forEach(c=>c.gold=true)
  return cards.map(c=>CARDS[c.id].name)
}
function block(s,n,dex=false){
  n+=dex?count(pp(s),'dex'):0
  if(n){s.battle.block+=n;fx('block','hero',n)}
}
function damage(base,from,to){
  return Math.max(0,Math.floor((base+count(from,'str'))*(from.weak ? 0.75:1)*(to.vuln?1.5:1)))
}
function hurt(s,n,direct=false){
  const b=s.battle
  if(s.hp<=0||n<=0)return
  if(!direct){
    if(pp(s).shield){dec(pp(s),'shield');fx('shield');return}
    const absorbed=Math.min(b.block,n)
    b.block-=absorbed
    n-=absorbed
    if(absorbed)fx('block','hero',-absorbed)
  }
  if(!n)return
  if(b)b.tookDamage=true
  s.hp=Math.max(0,s.hp-n)
  fx('damage','hero',n)
  if(!s.hp&&trigger(s,'bone')){
    s.relics.splice(s.relics.indexOf('bone'),1)
    heal(s,Math.ceil(s.maxHp*.3))
  }
}
function bossChange(s,e){
  const b=s.battle
  e.phase=2
  e.step=0
  if(e.id==='keeperVoid'){
    b.discard.push(...[1,2].map(()=>({...fresh('blank'),uid:b.nextUid++})))
    add(e.status,'shield',1)
  }else if(e.id==='baron'){
    e.block+=20
    add(e.status,'ritual',2)
  }else if(e.id==='archon'){
    add(e.status,'shield',1)
    add(e.status,'ritual',2)
    e.layers=0
  }else if(e.id==='lich'){
    b.draw.push(...[1,2].map(()=>({...fresh('frostbite'),uid:b.nextUid++})))
    add(e.status,'shield',2)
    add(e.status,'ritual',3)
  }
  log(s,ENEMIES[e.id].name+' · фаза II')
  fx('phase',b.enemies.indexOf(e),2,e.id)
}
function hit(s,e,n,kind='damage'){
  if(!e||!e.hp||n<=0)return
  const i=s.battle.enemies.indexOf(e)
  if(e.id==='archon'&&kind==='lightning'&&e.block){
    fx('block',i,-e.block)
    e.block=0
  }
  if(kind!=='poison'&&kind!=='thorns'){
    if(e.status.shield){dec(e.status,'shield');fx('shield',i);return}
    const used=Math.min(n,e.block)
    e.block-=used;n-=used
    if(used)fx('block',i,-used)
  }
  if(!n)return
  e.hp=Math.max(ENEMIES[e.id].second&&e.phase===1?1:0,e.hp-n)
  fx(kind==='thorns'?'damage':kind,i,n)
  if(!e.hp){
    s.stats.kills++
    fx('death',i,0,e.id)
  }else if(ENEMIES[e.id].second&&e.phase===1&&e.hp*2<=e.maxHp)bossChange(s,e)
}
function aoe(s,n,kind='damage'){for(const e of s.battle.enemies)hit(s,e,n,kind)}
function alive(s){return s.battle.enemies.filter(e=>e.hp>0)}
function poison(s,e,n){
  if(e?.hp&&n){debuff(e.status,'poison',n);fx('poison',s.battle.enemies.indexOf(e),n)}
}
function cycleRand(s){return rng(s,'cycle'+(s.battle.random++))}
function draw(s,n){
  const b=s.battle
  let i=0
  for(;i<n&&b.hand.length<MAX_HAND;i++){
    if(!b.draw.length){
      if(!b.discard.length)break
      b.draw=shuffle(b.discard,cycleRand(s));b.discard=[]
    }
    const c=b.draw.pop()
    if(c.id==='frostbite'&&!c.gold)debuff(b.status,'weak',1)
    b.hand.push(c)
  }
  if(i)fx('draw','hero',i)
}
function give(s,c){
  const b=s.battle
  c.uid=b.nextUid++
  if(b.hand.length<MAX_HAND)b.hand.push(c)
  else b.discard.push(c)
  fx('draw','hero',1,c.id)
}

function seq(e){
  const def=ENEMIES[e.id]
  const seq=e.phase===2?def.second:def.seq
  return seq[e.step%seq.length]
}
export function intent(s,e,afterPoison=false){
  if(typeof e==='number')e=s.battle.enemies[e]
  const poisoned=e.hp-count(e.status,'poison')
  if(!afterPoison&&poisoned*2<=e.maxHp&&e.phase===1&&ENEMIES[e.id].second){
    const status={...e.status}
    if(['baron','lich','archon'].includes(e.id))add(status,'ritual',e.id==='lich'?3:2)
    e={...e,phase:2,step:0,status}
  }
  const code=seq(e), key=code[0], arg=code.slice(1)
  const [v,hits=1]=arg.split('x').map(Number)
  const value=key==='c'?1:v
  const p={type:'buff',damage:0,hits:0,block:0,value,desc:'',label:'',status:null}
  const st=e.status
  if(!e.hp)return {...p,label:'Побеждён',type:'dead'}
  if(key==='a'){
    const base=Math.round(v*e.scale)
    const atStart={...st,str:count(st,'str')+count(st,'ritual')}
    const n=damage(base,atStart,pp(s))
    const text=hits>1?n+' × '+hits:String(n)
    return {...p,type:'attack',damage:n,hits,label:text,desc:'Атака на '+text+' ('+n*hits+' до блока). Сила, Ритуал, Слабость и Уязвимость уже учтены.'}
  }
  if(key==='b')return {...p,type:'block',block:v,label:'Блок '+v,desc:'Получит '+v+' блока до своего следующего хода.'}
  if(key==='c')return {...p,type:'curse',card:arg,label:CARDS[arg].name,desc:'Добавит в сброс «'+CARDS[arg].name+'». '+cardInfo(arg).desc}
  const status={p:'poison',w:'weak',v:'vuln',r:'ritual',s:'str'}[key]
  const neg='pwv'.includes(key)
  return {...p,type:neg?'debuff':'buff',status,label:STATUS[status].name+' '+v,desc:(neg?'Наложит на героя':'Получит')+' «'+STATUS[status].name+'» ('+v+'). '+STATUS[status].desc}
}
function startTurn(s){
  const b=s.battle, p=b.status
  b.turn++
  b.plays=b.attacks=b.skills=b.talents=b.golden=0
  b.discount=own(s,'ratchet')
  if(b.turn>1){
    if(p.hold)dec(p,'hold')
    else b.block=b.block&&trigger(s,'moon')?Math.min(b.block,8):0
    if(p.poison){hurt(s,p.poison,true);dec(p,'poison')}
    if(!s.hp)return
    if(p.regen){heal(s,p.regen);dec(p,'regen')}
    if(p.ritual)add(p,'str',p.ritual)
    if(p.storm)aoe(s,p.storm,'lightning')
  }
  if(p.armor)block(s,p.armor)
  if(trigger(s,'buckler'))block(s,3)
  if(b.turn%2===0&&trigger(s,'drum'))aoe(s,7)
  b.energy=3+count(p,'nextEnergy')
  delete p.nextEnergy
  if(b.turn===1&&trigger(s,'hourglass'))b.energy++
  if(b.turn%3===0&&trigger(s,'quartz'))b.energy++
  if(b.type!=='fight'&&trigger(s,'compass'))b.energy++
  if(s.hp*2<s.maxHp&&trigger(s,'sun'))b.energy++
  draw(s,5+count(p,'spring')+(b.turn===1&&trigger(s,'boots')?2:0))
  // Отмотка восстанавливает карты с учётом сжигания, не создавая копий талантов.
  b.initial=b.hand.map(c=>c.uid)
  b.initialEnergy=b.energy
}
function startBattle(s,node,empowered){
  const r=rng(s,'foes')
  const candidates=foes.filter(e=>e.act===s.act&&e.type===node.type)
  const easy=node.y<=3
  const duo=node.type==='fight'&&!easy&&r()<.32
  const group=shuffle(candidates,r).slice(0,duo?2:1)
  const enemies=group.map(e=>{
    const hp=Math.round(e.hp*(easy&&s.act===1 ? 0.84:[2,2.4,2.55,1][s.act-1])*(duo ? 0.68:1)*(empowered?1.15:1)*(asc(s,1)?1.1:1)*(asc(s,5)?1.14:1))
    return {id:e.id,phase:1,step:0,hp,maxHp:hp,block:0,status:{},scale:(duo ? 0.72:1)*(e.id==='bouncer' ? 0.85:1)*(easy&&s.act===1 ? 0.6:1)*[2.2,2.65,2.85,1][s.act-1]*(empowered?1.1:1)*(asc(s,2)?1.15:1)*(asc(s,5)?1.1:1)}
  })
  const b=s.battle={enemies,type:node.type,turn:0,energy:0,block:0,status:{},chain:0,triplets:{},
    hand:[],draw:shuffle(s.deck.map((c,i)=>({...c,uid:i})),rng(s,'deck')),discard:[],exhaust:[],powers:[],random:0,nextUid:s.deck.length,tookDamage:false,skip:0}
  if(empowered)b.empowered=true
  if(s.act===4)enemies[0].layers=0
  s.phase='battle'
  s.log=[]
  log(s,'В бой! '+enemies.map(e=>ENEMIES[e.id].name).join(' · '))
  for(const [id,key,n] of [
    ['goblet','evade',1],['feather','regen',3],['ring','str',1],['needle','dex',1],
    ['thorn','thorns',3],['mirror','echo',1],['idol','evade',2]
  ])if(trigger(s,id))add(b.status,key,n)
  if(trigger(s,'mortar'))enemies.forEach(e=>poison(s,e,3))
  if(trigger(s,'torch'))aoe(s,6)
  if(trigger(s,'anchor'))block(s,12)
  if(trigger(s,'salt'))enemies.forEach(e=>add(e.status,'weak',1))
  if(trigger(s,'key'))enemies.forEach(e=>add(e.status,'vuln',2))
  startTurn(s)
}
function endTurn(s){
  const b=s.battle, p=b.status
  for(const c of b.hand){
    if(!c.gold&&(c.id==='debt'||c.id==='scam'))hurt(s,c.id==='debt'?2:3,true)
  }
  b.discard.push(...b.hand);b.hand=[]
  if(p.bleed){hurt(s,p.bleed,true);dec(p,'bleed')}
  if(!s.hp)return
  if(!b.block&&trigger(s,'bell'))block(s,6)
  if(b.energy&&trigger(s,'coal'))aoe(s,b.energy*4)
  delete p.nextFree;dec(p,'weak')
  if(b.skip){
    b.skip--
    log(s,'Ход врагов пропущен')
  }else{
    // Все удары предшествуют новым отрицательным эффектам в той же волне.
    const queued=[]
    for(const e of alive(s)){
      if(!s.hp)break
      const st=e.status
      e.block=0
      if(st.poison){hit(s,e,st.poison,'poison');dec(st,'poison')}
      if(!e.hp)continue
      const plan=intent(s,e,true)
      if(st.ritual)add(st,'str',st.ritual)
      e.step++
      if(plan.type==='attack'){
        for(let i=0;i<plan.hits&&e.hp&&s.hp;i++){
          hurt(s,plan.damage)
          if(p.thorns)hit(s,e,p.thorns,'thorns')
        }
      }else if(plan.type==='block'){e.block+=plan.block;fx('block',b.enemies.indexOf(e),plan.block)}
      else if(plan.type==='curse')b.discard.push({...fresh(plan.card),uid:b.nextUid++})
      else if(plan.type==='buff')add(st,plan.status,plan.value)
      else queued.push(plan)
      dec(st,'weak');dec(st,'vuln')
      log(s,ENEMIES[e.id].name+' · '+plan.label)
    }
    dec(p,'vuln')
    for(const q of queued)debuff(p,q.status,q.value)
  }
  if(s.hp&&alive(s).length)startTurn(s)
}
function rewind(s,n){
  const b=s.battle
  const all=[...b.hand,...b.discard,...b.draw]
  b.discard=[...b.hand,...b.discard].filter(c=>!b.initial.includes(c.uid))
  b.hand=b.initial.map(uid=>all.find(c=>c.uid===uid)).filter(Boolean)
  b.draw=b.draw.filter(c=>!b.initial.includes(c.uid))
  b.energy=b.initialEnergy+n
  fx('draw','hero',b.hand.length)
}
function apply(s,k,n,t,before){
  const b=s.battle, p=b.status
  const strike=(e,v)=>hit(s,e,damage(v,p,e.status))
  switch(k){
    case 'hit':strike(t,n);break
    case 'pair':strike(t,n);strike(t,n);break
    case 'all':for(const e of alive(s))strike(e,n);break
    case 'block':block(s,n,true);break
    case 'draw':draw(s,n);break
    case 'energy':b.energy+=n;break
    case 'heal':heal(s,n);break
    case 'clean':for(const key of ['poison','weak','vuln','bleed'])if(n&&p[key]){delete p[key];n--}break
    case 'copy':{
      const eligible=b.hand.filter(c=>!c.temp)
      for(let i=0;i<n&&eligible.length;i++)give(s,{...pick(eligible,cycleRand(s)),temp:true})
      break
    }
    case 'polish':for(const c of b.hand)if(!c.gold&&n){c.gold=true;n--}break
    case 'bash':strike(t,n+b.block);break
    case 'weakAll':alive(s).forEach(e=>debuff(e.status,'weak',n));break
    case 'gilded':strike(t,n+3*s.deck.filter(c=>c.gold).length);break
    case 'lightning':aoe(s,n,'lightning');break
    case 'combo':strike(t,n+3*(b.plays-1));break
    case 'rewind':rewind(s,n);break
    case 'surge':for(const e of alive(s))strike(e,n*before);break
    case 'extra':b.skip+=n;break
    case 'poisonAll':alive(s).forEach(e=>poison(s,e,n));break
    case 'poison':poison(s,t,n);break
    case 'gem':case 'prime':while(n--)give(s,fresh('gem',k==='prime'));break
    case 'multiply':if(t.status.poison)t.status.poison=Math.min(999,t.status.poison*n);break
    case 'pike':strike(t,n+count(p,'thorns')*2);break
    case 'sting':strike(t,n+count(t.status,'poison'));break
    case 'weak':case 'vuln':debuff(t.status,k,n);break
    default:need(STATUS[k]);add(p,k,n)
  }
}
function archonLayer(s){
  const b=s.battle, e=b.enemies[0]
  if(e.id!=='archon'||!e.hp)return
  const limit=e.phase===1?4:3
  e.layers=(e.layers||0)+1
  if(e.layers<limit)return
  e.layers=0
  const amount=Math.ceil(e.maxHp*0.016)
  e.block+=amount
  fx('block',0,amount)
  let message='Слой рандома · +'+amount+' блока'
  if(e.phase===2){
    b.interference=(b.interference||0)+1
    const id=pick(['blank','scam','frostbite'],rng(s,'archon'+b.interference))
    b.discard.push({...fresh(id),uid:b.nextUid++})
    message+=' · '+CARDS[id].name+' в сбросе'
  }
  log(s,message)
}
function play(s,index,target){
  const b=s.battle
  need(canPlay(s,index),'Карту сейчас нельзя сыграть')
  const c=b.hand[index], def=CARDS[c.id], p=b.status
  const t=b.enemies[target]
  if(def.ops.some(([k])=>hasTarget(k)))need(t?.hp>0,'Выберите живого противника')
  const before=b.energy, cost=costOf(c,b)
  if(costOf(c)>cost){
    if(p.nextFree&&def.type!=='attack')dec(p,'nextFree')
    else{trigger(s,'ratchet');b.discount=false}
  }
  b.energy-=cost
  s.stats.cardsPlayed++
  b.plays++
  b.hand.splice(index,1)
  log(s,def.name+(c.gold?' ★':''))
  const attack=def.type==='attack'
  const repeat=attack&&p.echo
  if(repeat)dec(p,'echo')
  const passes=(repeat?2:1)*(c.triplet?2:1)
  for(let turn=0;turn<passes;turn++){
    for(const [k,n] of ops(c))apply(s,k,n,t,before)
  }
  if(attack){
    b.attacks++
    const amount=count(p,'venom')+(b.attacks===1&&trigger(s,'fang')?2:0)
    if(amount)(def.ops.some(([k])=>hasTarget(k))?[t]:alive(s)).forEach(e=>poison(s,e,amount))
    if(b.attacks===3&&trigger(s,'pin'))add(p,'str',1)
  }
  if(def.type==='skill'&&++b.skills===3&&trigger(s,'flute'))aoe(s,9)
  if(def.type==='power'&&++b.talents===1&&trigger(s,'lens'))draw(s,2)
  if(c.gold&&++b.golden===1&&trigger(s,'leaf'))block(s,5)
  if(def.type==='power'&&!c.temp)b.powers.push(c)
  else if(c.temp||def.exhaust)b.exhaust.push(c)
  else b.discard.push(c)
  if(s.hero==='keeper'&&!c.temp&&!bad(c.id)){
    b.triplets[c.id]=(b.triplets[c.id]||0)+(c.gold?2:1)
    if(b.triplets[c.id]>=3){
      b.triplets[c.id]-=3
      if(!b.apex){add(p,'shield',1);b.apex=true}
      give(s,{...fresh(c.id,true),temp:true,triplet:true})
      log(s,'Золотой триплет · '+def.name)
    }
  }
  if(s.hero==='chrono'&&++b.chain===3){
    b.chain=0
    aoe(s,4,'lightning');add(p,'nextFree',1)
    log(s,'Цепной разряд')
  }
  if(s.hero==='alchemist'){
    if(c.id==='gem'){block(s,6);
      if(p.acid)alive(s).forEach(e=>poison(s,e,p.acid))
    }else if(++b.chain===3){b.chain=0;give(s,fresh('gem'))}
  }
  if(s.act===4)archonLayer(s)
  if(b.plays>=MAX_PLAYS)log(s,'Достигнут предел 60 карт за ход')
}
function potion(s,index,target){
  const b=s.battle, t=b.enemies[target], id=s.potions[index], p=b.status
  need(id&&(!POTIONS[id].target||t?.hp>0),'Выберите цель для зелья')
  s.potions.splice(index,1)
  log(s,POTIONS[id].name)
  switch(id){
    case 'fire':hit(s,t,25);break
    case 'frost':block(s,18);break
    case 'life':heal(s,16);break
    case 'rage':add(p,'str',3);break
    case 'poison':poison(s,t,12);break
    case 'divine':add(p,'shield',2);break
    case 'mana':b.energy+=2;break
    case 'focus':draw(s,4);add(p,'nextFree',1);break
    case 'spikes':add(p,'thorns',7);break
    case 'growth':add(p,'regen',5);add(p,'dex',2);break
    case 'thunder':aoe(s,16,'lightning');break
    case 'stones':add(p,'armor',6);break
  }
}

function finish(s,won){
  s.phase='result';s.won=won;s.trueEnding=won&&s.act===4
  s.battle=s.event=s.shop=s.reward=null
  if(won)fx('victory')
}
function victory(s){
  const b=s.battle, boss=b.type==='boss', elite=b.type==='elite'
  s.stats.fights++
  if(elite)s.stats.elites++
  if(boss)s.stats.bosses++
  if(!b.tookDamage)s.stats.perfect++
  const r=rng(s,'loot')
  const gold=(boss?95:elite?42:16)+Math.floor(r()*14)+(trigger(s,'purse')?12:0)
  earn(s,gold)
  if(trigger(s,'rose'))heal(s,4)
  if(boss&&s.act===4){finish(s,true);return}
  if(b.empowered)collectShard(s,'elite')
  const relic=(boss||elite)&&!b.empowered?newRelic(s,rng(s,'relic'),[],'battle'):null
  if(relic)getRelic(s,relic)
  const potChance=r()
  if(potChance>=.3&&potChance<.6)trigger(s,'clover')
  const pot=potChance<(own(s,'clover') ? 0.6:.3)?pick(keys(POTIONS),r):null
  const potion=s.potions.length<3?pot:null
  if(potion)s.potions.push(potion)
  s.battle=null
  if(boss&&s.act===3){
    if(['rest','shop','elite'].every(kind=>s.shards?.includes(kind))){
      returnMap(s);fx('victory')
    }else finish(s,true)
    return
  }
  const cards=draft(s,rng(s,'offers'),trigger(s,'die')?4:3,boss||elite).map((id,i)=>fresh(id,!i&&trigger(s,'quill')))
  s.reward={cards,gold,relic,potion,lostPotion:pot&&!potion?pot:null}
  if(b.empowered)s.reward.shard='elite'
  s.phase='reward';fx('victory')
}
function returnMap(s){
  s.battle=s.reward=s.event=s.shop=null
  if(s.floor===15){
    s.act++;s.floor=0;s.path=[]
    heal(s,Math.ceil(s.maxHp*(asc(s,3) ? 0.1:.25)))
    makeMap(s)
  }
  s.phase='map'
}
function visitShop(s){
  const items=[], discount=trigger(s,'coin') ? 0.75:1
  const r=rng(s,'market')
  const price=v=>Math.floor(v*discount)
  for(const id of draft(s,r,5))items.push({type:'card',id,price:price({common:38,rare:59,epic:86,legendary:125}[CARDS[id].rarity]),sold:false})
  const picked=[]
  for(let i=0;i<2;i++){
    const id=newRelic(s,rng(s,'shop-relic'+i),picked,'shop')
    if(id){items.push({type:'relic',id,price:price(98+Math.floor(r()*20)),sold:own(s,id)});picked.push(id)}
  }
  for(const id of shuffle(keys(POTIONS),r).slice(0,3))items.push({type:'potion',id,price:price(29),sold:false})
  s.shop={items,removal:price(45+20*s.removals)}
  s.phase='shop'
}
function buy(s,index){
  const item=s.shop.items[index]
  need(item&&!item.sold&&item.price<=s.gold,'Недостаточно монет или товар уже куплен')
  if(item.type==='potion')need(s.potions.length<3,'Все ячейки заняты')
  s.gold-=item.price
  item.sold=true
  fx('gold','hero',-item.price)
  if(item.type==='card')s.deck.push(fresh(item.id))
  else if(item.type==='relic')getRelic(s,item.id)
  else s.potions.push(item.id)
}
function visitEvent(s){
  const id=pick(keys(EVENTS),rng(s,'event'))
  s.event={id,outcome:null}
  s.phase='event'
}
function eventChoice(s,index){
  const def=EVENTS[s.event.id].options[index]
  return def&&pick(def.effect.split('|'),rng(s,'choice'+index)).split(' ').map(e=>[e.replace(/[0-9]/g,''),Number(e.replace(/[^0-9]/g,''))])
}
export function canChoose(s,index){
  if(s.phase!=='event'||s.event.outcome!==null)return false
  const option=EVENTS[s.event.id].options[index]
  if(!option)return false
  // Не раскрываем исход случайного выбора до ставки.
  return option.effect.split(/[ |]/).every(effect=>{
    const f=effect.replace(/[0-9]/g,''), n=Number(effect.replace(/[^0-9]/g,''))
    switch(f){
      case 'pay':return s.gold>=n
      case 'forge':return s.deck.filter(c=>!c.gold).length>=n
      case 'trim':return s.deck.length>1&&s.deck.some(startCard)
      case 'purge':return s.deck.length>1&&s.deck.some(c=>bad(c.id))
      case 'potion':return s.potions.length<3
      case 'relic':return !!newRelic(s,()=>0)
      default:return true
    }
  })
}
function choose(s,index){
  need(canChoose(s,index))
  const r=rng(s,'resolve'+index)
  const notes=[]
  for(const [k,n] of eventChoice(s,index)){
    if(!k){notes.push('Вы продолжили путь.');continue}
    if(k==='pay'){s.gold-=n;notes.push('−'+n+' монет')}
    else if(k==='cash'){earn(s,n);notes.push('+'+n+' монет')}
    else if(k==='hurt'){hurt(s,n,true);notes.push('−'+n+' здоровья');if(!s.hp){finish(s,false);return}}
    else if(k==='heal'){const old=s.hp;heal(s,n);notes.push('Лечение: '+(s.hp-old))}
    else if(k==='max'){s.maxHp+=n;heal(s,n);notes.push('+'+n+' к максимуму здоровья')}
    else if(k==='forge'){notes.push('Улучшено: '+upgrade(s,n,r).join(', '))}
    else if(k==='trim'||k==='purge'){
      const c=pick(s.deck.filter(c=>k==='trim'?startCard(c):bad(c.id)),r)
      s.deck.splice(s.deck.indexOf(c),1)
      notes.push('Удалено: '+CARDS[c.id].name)
    }else if(k==='potion'){
      const id=pick(keys(POTIONS),r)
      s.potions.push(id);notes.push('Зелье: '+POTIONS[id].name)
    }else if(k==='relic'){
      const id=newRelic(s,r)
      getRelic(s,id);notes.push('Реликвия: '+RELICS[id].name)
    }else{
      const id=CARDS[k]?k:pick(pool(s,k),r).id
      s.deck.push(fresh(id));notes.push('Карта: '+CARDS[id].name)
    }
  }
  s.event.outcome=notes.join(' · ')
}
export function canShard(s,kind=s.phase){
  if(s.shards?.includes(kind)||s.act>3)return false
  if(kind==='elite')return s.phase==='map'
  return s.phase===kind&&(kind==='rest'||kind==='shop'&&s.gold>=60)
}
function collectShard(s,kind){
  s.shards??=[]
  s.shards.push(kind)
  fx('shard','hero',1,kind)
}
function claimShard(s){
  need(canShard(s),'Осколок недоступен')
  const kind=s.phase
  if(kind==='shop'){s.gold-=60;fx('gold','hero',-60)}
  collectShard(s,kind)
  if(kind==='rest')returnMap(s)
}
function visit(s,id,empowered=false){
  const n=available(s).find(node=>node.id===id)
  need(n,'Клетка недоступна')
  need(typeof empowered==='boolean'&&(!empowered||n.type==='elite'&&canShard(s,'elite')),'Эта битва не может быть усилена')
  const entry={id,type:n.type}
  if(empowered)entry.empowered=true
  s.path.push(id);s.history.push(entry);s.floor=n.y;s.totalFloor++
  if(n.type==='shop')visitShop(s)
  else if(n.type==='event')visitEvent(s)
  else if(n.type==='rest')s.phase='rest'
  else startBattle(s,n,empowered)
}
function rest(s,index){
  if(index===undefined){
    heal(s,Math.ceil(s.maxHp*(trigger(s,'pillow') ? 0.45:.3)))
  }else{
    const c=s.deck[index]
    need(c&&!c.gold,'Выберите обычную карту')
    c.gold=true
  }
  if(trigger(s,'kettle'))heal(s,6)
  returnMap(s)
}
export function act(s,a){
  effects=[]
  need(s.phase!=='result')
  const i=a.index
  if(i!==undefined)need(Number.isInteger(i)&&i>=0)
  if(a.target!==undefined&&a.target!==null)need(Number.isInteger(a.target)&&a.target>=0)
  if(a.type==='surrender'){finish(s,false);return effects}
  if(a.type==='shard'){claimShard(s);return effects}
  if(a.type==='discardPotion'){
    need(s.potions[i]);s.potions.splice(i,1)
    if(s.reward?.lostPotion){
      s.potions.push(s.reward.lostPotion);s.reward.potion=s.reward.lostPotion;s.reward.lostPotion=null
    }
    return effects
  }
  switch(s.phase){
    case 'map':need(a.type==='node');visit(s,a.id,a.empowered);break
    case 'battle':
      if(a.type==='play')play(s,i,a.target)
      else if(a.type==='potion')potion(s,i,a.target)
      else{need(a.type==='end');endTurn(s)}
      if(!s.hp)finish(s,false)
      else if(!alive(s).length)victory(s)
      break
    case 'reward':
      if(a.type==='take'){
        need(s.reward.cards[i]);s.deck.push(s.reward.cards[i])
      }else need(a.type==='leave')
      returnMap(s);break
    case 'rest':
      need(a.type==='rest'||(a.type==='forge'&&s.deck[i]))
      rest(s,a.type==='rest'?undefined:i);break
    case 'shop':
      if(a.type==='leave')returnMap(s)
      else if(a.type==='buy')buy(s,i)
      else{
        need(a.type==='remove'&&s.shop.removal!==null&&s.gold>=s.shop.removal&&s.deck[i]&&s.deck.length>1)
        s.gold-=s.shop.removal;fx('gold','hero',-s.shop.removal);s.shop.removal=null
        s.removals++;s.deck.splice(i,1)
      }
      break
    case 'event':
      if(a.type==='continue'){need(s.event.outcome!==null);returnMap(s)}
      else{need(a.type==='choose');choose(s,i)}
      break
    default:throw new Error('Неизвестный этап забега')
  }
  return effects
}
